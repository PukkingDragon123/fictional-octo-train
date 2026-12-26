import * as THREE from 'three';
import { ModelBuilder } from '../gfx/modelBuilder';
import { worldMaterial } from '../gfx/materials';
import { itemDef } from './item';
import { DETAIL } from './detailModels';
import { DETAIL3 } from './detailModels3';
import { DETAIL4 } from './detailModels4';
import { DETAIL5 } from './detailModels5';
// the art pass's models (wave 3) take over from the older entries for the same items; wave 4 is the farm (round 25)
Object.assign(DETAIL, DETAIL3, DETAIL4, DETAIL5);
import { bakeLook } from './itemLook';
import { isSoftItem } from './softItems';
import { glbBuild, glbReleaseSources, onItemModels } from './glbModels';
import { RICH } from './rich/index';

const geo = new Map<string, THREE.BufferGeometry | null>();
const closeGeo = new Map<string, THREE.BufferGeometry | null>();

/**
 * the item's model into a builder: the converted real-world model when it has one (src/items/glbModels.ts,
 * round 38), else its rebuilt high-detail model (src/items/rich), else its hand-detailed version
 * (src/items/detailModels.ts), else the model its definition carries
 */
function buildModel(mb: ModelBuilder, key: string) {
  if (glbBuild(mb, key)) { glbReleaseSources(key); return; }
  const rich = RICH[key];
  if (rich) { rich(mb); return; }
  legacyModel(mb, key);
}
/** the pre-round-38 chain (also the frame the old points of interest were written in) */
function legacyModel(mb: ModelBuilder, key: string) {
  const d = itemDef(key), det = DETAIL[key];
  if (det?.build) det.build(mb);
  else if (d.model) d.model(mb);
  else fallbackModel(mb, d.cat, d.tint ?? 0xb0a890);
  if (det?.add && !mb.isEmpty) {
    const g0 = mb.build(); g0.computeBoundingBox();
    det.add(mb, g0.boundingBox!.clone());
    g0.dispose();
  }
}

// A model that lands later (src/items/glbModels.ts loads them on demand) replaces the stand-in IN PLACE: the cached
// geometry object keeps its identity and takes the new model's buffers, so every mesh already showing the item (the
// floor, hands, machine screens, the pack) shows the real model on its next frame; held meshes are re-posed for it.
onItemModels((keys) => {
  for (const k of keys) {
    poiMap.delete(k);
    swapIn(geo, k, () => itemGeometry(k));
    swapIn(closeGeo, k, () => itemCloseGeometry(k));
    const fl = flutterCache.get(k), g = geo.get(k);
    if (fl && g) { flutter(g, fl); swapped(fl); }
    const hs = held.get(k);
    if (hs) for (const r of [...hs]) { const h = r.deref(); if (h) poseHeld(h, k); else hs.delete(r); }
  }
});
/** rebuild a cached geometry and move the new buffers into the old object (a null entry is simply dropped) */
function swapIn(cache: Map<string, THREE.BufferGeometry | null>, k: string, rebuild: () => THREE.BufferGeometry | null) {
  const old = cache.get(k);
  cache.delete(k);
  if (!old) return;
  const g = rebuild();
  if (!g) { cache.set(k, old); return; }
  old.dispose();                       // the renderer lets go of the old buffers; the object is uploaded afresh
  old.copy(g);
  old.computeBoundingSphere(); // (picking reads it every frame)
  if (!old.boundingBox) old.computeBoundingBox();
  g.dispose();
  cache.set(k, old);
  swapped(old);
}
/** tell whoever fitted something to this geometry's bounds (a fist: src/entities/humanRig.ts) that it changed */
function swapped(g: THREE.BufferGeometry) { (g as unknown as THREE.EventDispatcher<{ swapped: object }>).dispatchEvent({ type: 'swapped' }); }

/** does the item draw a rebuilt model (converted or rich) instead of the one its old points of interest fit? */
const poiMap = new Map<string, ((p: [number, number, number]) => [number, number, number]) | null>();
/**
 * A point written against the item's old model (DETAIL poi), moved onto its rebuilt model: the same place
 * relative to the bounds (both follow the item frame: grip at -x, resting on y = 0).
 */
export function remapPoi(key: string, p: [number, number, number]): [number, number, number] {
  let f = poiMap.get(key);
  if (f === undefined) {
    f = null;
    const g = itemGeometry(key);
    const mb = new ModelBuilder();
    if (g && (RICH[key] || glbBuild(mb, key))) {
      const old = new ModelBuilder();
      try { legacyModel(old, key); } catch { /* none */ }
      if (!old.isEmpty) {
        const og = old.build(); og.computeBoundingBox();
        const a = og.boundingBox!.clone(), b = g.boundingBox!.clone();
        og.dispose();
        const sa = a.getSize(new THREE.Vector3()), sb = b.getSize(new THREE.Vector3());
        f = (q) => [0, 1, 2].map((k) => { const ax = (['x', 'y', 'z'] as const)[k]; return sa[ax] > 1e-5 ? b.min[ax] + ((q[k] - a.min[ax]) / sa[ax]) * sb[ax] : (b.min[ax] + b.max[ax]) / 2; }) as [number, number, number];
      }
    }
    poiMap.set(key, f);
  }
  return f ? f(p) : p;
}

/** Cached geometry for an item's 3D model (real-world scale, resting on y=0) */
export function itemGeometry(key: string): THREE.BufferGeometry | null {
  let g = geo.get(key);
  if (g !== undefined) return g;
  const mb = new ModelBuilder();
  try { buildModel(mb, key); } catch (e) { console.error('item model', key, e); }
  g = mb.isEmpty ? null : mb.build();
  if (g) g.computeBoundingBox();
  geo.set(key, g);
  return g;
}

/**
 * The close-up version of an item's model (hands, pack, inspect): the same model in the same frame,
 * built in detail mode (every small part chamfered, rounder cylinders), without baked face shading
 * (real lights do it), tagged per vertex with its surface (metal, plastic, cloth, glass, paper,
 * organic...) and a baked contact occlusion. Draw it with itemCloseMat (src/items/itemLook.ts).
 */
export function itemCloseGeometry(key: string): THREE.BufferGeometry | null {
  let g = closeGeo.get(key);
  if (g !== undefined) return g;
  const mb = new ModelBuilder();
  mb.detail = true;
  mb.setFaceShading(false);
  try { buildModel(mb, key); } catch (e) { console.error('item close model', key, e); }
  g = mb.isEmpty ? null : mb.build();
  if (g) { g.computeBoundingBox(); try { bakeLook(g, key); } catch (e) { console.warn('item look', key, e); } }
  closeGeo.set(key, g);
  return g;
}

function fallbackModel(mb: ModelBuilder, cat: string, tint: number) {
  if (cat === 'food') mb.box(0, 0, 0, 0.12, 0.08, 0.08, 'cardboard', { color: tint });
  else if (cat === 'clothing') mb.box(0, 0, 0, 0.3, 0.06, 0.25, 'fabric_grey', { color: tint });
  else mb.box(0, 0, 0, 0.15, 0.1, 0.1, 'cardboard', { color: tint });
}

/** Mesh lying in the world (floor items) */
export function makeItemMesh(key: string): THREE.Mesh | null {
  const g = itemGeometry(key);
  if (!g) return null;
  const m = new THREE.Mesh(g, worldMaterial({}));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/**
 * Mesh oriented for holding in a hand: the item's longest axis is aligned with
 * the hand's -Y (an extension of the forearm) and the grip point placed in the
 * fist.
 */
export function makeHeldMesh(key: string): THREE.Object3D | null {
  const g = itemGeometry(key);
  if (!g) return null;
  const holder = new THREE.Group();
  const inner = new THREE.Group();
  const mesh = new THREE.Mesh(g, worldMaterial({}));
  mesh.castShadow = true;
  inner.add(mesh);
  holder.add(inner);
  poseHeld(holder, key);
  // re-posed when the item's real model lands (src/items/glbModels.ts)
  let hs = held.get(key);
  if (!hs) held.set(key, (hs = new Set()));
  hs.add(new WeakRef(holder));
  return holder;
}
/** the hands holding each item kind (weakly: a dropped holder just goes) */
const held = new Map<string, Set<WeakRef<THREE.Group>>>();
/** fit a held item's inner group and mesh to its current model */
function poseHeld(holder: THREE.Group, key: string) {
  const inner = holder.children[0] as THREE.Group | undefined, mesh = inner?.children[0] as THREE.Mesh | undefined;
  const g = itemGeometry(key);
  if (!inner || !mesh || !g) return;
  mesh.geometry = isSoftItem(key) ? flutterGeo(key, g) : g;
  const fl = mesh.geometry.userData.flutter as { tick(): void } | undefined;
  mesh.onBeforeRender = fl ? () => fl.tick() : () => { /* none */ };
  const bb = g.boundingBox!;
  const size = new THREE.Vector3(); bb.getSize(size);
  const center = new THREE.Vector3(); bb.getCenter(center);
  mesh.position.copy(center).multiplyScalar(-1);
  const long = size.x >= size.y && size.x >= size.z ? 'x' : size.z >= size.y ? 'z' : 'y';
  const L = Math.max(size.x, size.y, size.z);
  inner.rotation.set(0, 0, 0);
  if (L > 0.22) {
    // rotate long axis onto -Y and slide so the grip (25% from one end) sits in the hand
    if (long === 'x') inner.rotation.z = Math.PI / 2;
    else if (long === 'z') inner.rotation.x = -Math.PI / 2;
    else inner.rotation.x = Math.PI;
    inner.position.set(0, -(L * 0.25), 0);
  } else inner.position.set(0, -0.03, 0);
}

/**
 * Paper and cloth in a hand flutter (the art pass, wave 3): a copy of the model whose far edge ripples
 * in the air, more the further it is from the fingers; the wave moves in whole frames, like a sprite.
 */
const flutterCache = new Map<string, THREE.BufferGeometry>();
/** one fluttering copy per item kind (every hand holding one shares it) */
function flutterGeo(key: string, g: THREE.BufferGeometry): THREE.BufferGeometry {
  let f = flutterCache.get(key);
  if (!f) { f = flutter(g); flutterCache.set(key, f); }
  return f;
}
function flutter(g: THREE.BufferGeometry, into?: THREE.BufferGeometry): THREE.BufferGeometry {
  // (into: an existing copy takes the new model in place; the hands already ticking it keep its tick object)
  const prev = into?.userData.flutter as { tick(): void } | undefined;
  const c = into ?? g.clone();
  if (into) { into.dispose(); into.copy(g); into.userData = {}; into.boundingSphere = null; }
  const pos = c.getAttribute('position') as THREE.BufferAttribute;
  const base = Float32Array.from(pos.array as Float32Array);
  const bb = g.boundingBox!;
  const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z;
  const alongX = sx >= sz, L = Math.max(sx, sz, 1e-3);
  let last = -1;
  const holder = { tick: () => {
    const fr = Math.floor(performance.now() / 83);
    if (fr === last) return;
    last = fr;
    const t = fr / 12;
    const a = pos.array as Float32Array;
    for (let i = 0; i < a.length; i += 3) {
      const u = alongX ? (base[i] - bb.min.x) / L : (base[i + 2] - bb.min.z) / L;
      const w = (alongX ? (base[i + 2] - bb.min.z) : (base[i] - bb.min.x)) / L;
      a[i + 1] = base[i + 1] + Math.sin(t * 7 + u * 9 + w * 3) * 0.018 * L * u * u + Math.sin(t * 3.1 + w * 5) * 0.01 * L * u;
    }
    pos.needsUpdate = true;
  } };
  if (prev) { prev.tick = holder.tick; c.userData.flutter = prev; } else c.userData.flutter = holder;
  return c;
}
