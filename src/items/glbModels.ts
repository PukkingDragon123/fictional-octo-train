// THE CONVERTED ITEM MODELS (round 38). Real-world items whose model comes from a CC0 source are baked offline by
// scripts/itemModels.mjs into small .glb files (public/models/items, listed in ./glbManifest.ts). They are fetched
// once at boot, and each becomes ordinary item geometry: the same ModelBuilder output every procedural item makes,
// textured from the shared pixel atlas, so icons, the ground, hands, the pack, inspect and every other consumer of
// itemGeometry() draw it through the game's own pipeline and lighting with no change.
//   preloadItemModels()   fetch + decode all of them (boot; resolves when done, never rejects)
//   glbBuild(mb, key)     emit a loaded model into a builder (false when it is not loaded: use the procedural one)
//   onItemModels(fn)      called when models arrive after boot (cached geometry / icons should be dropped)
// Each material's texture goes into the atlas at a size fitted to the item (64-256 px) with its close-up version
// (2x, from the full 512 px source) in the hd atlas; the surface class the converter worked out (metal, wood,
// rubber...) is written per vertex for the close-up look. Should the atlas ever be too full the item quietly keeps
// its procedural model.
import { atlas } from '../gfx/atlas';
import type { ModelBuilder } from '../gfx/modelBuilder';
import * as THREE from 'three';
import { GLB_MODELS } from './glbManifest';

interface Prim { geo: THREE.BufferGeometry; tex: string; color: number; surf: number; double: boolean }
interface Model { prims: Prim[]; srcs: (ImageBitmap | null)[] }

const ready = new Map<string, Model>();
const listeners: ((keys: string[]) => void)[] = [];
let booted = false;

export function hasGlbModel(key: string): boolean { return ready.has(key); }
export function glbListed(key: string): boolean { return key in GLB_MODELS; }
export function onItemModels(fn: (keys: string[]) => void) { listeners.push(fn); }

const URL_OF = (key: string) => `${import.meta.env.BASE_URL}models/items/${key}.glb${import.meta.env.VITE_SANDBOXED ? '.txt' : ''}?v=${GLB_MODELS[key].v}`;

// ---------------------------------------------------------------- a small glb reader (the converter's output only)
interface Acc { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }
interface Gltf {
  accessors: Acc[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices?: number; material?: number }[] }[];
  materials?: { name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[]; baseColorTexture?: { index: number } }; doubleSided?: boolean; extras?: { surf?: number } }[];
  textures?: { source: number }[];
  images?: { bufferView: number; mimeType: string }[];
}
const COMP: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const BYTES: Record<number, number> = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 };

function parse(buf: ArrayBuffer): { j: Gltf; bin: number } {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb');
  const jl = dv.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))) as Gltf;
  return { j, bin: 20 + jl + 8 };
}
function read(buf: ArrayBuffer, j: Gltf, bin: number, ai: number): Float32Array | Uint16Array | Uint32Array {
  const a = j.accessors[ai], v = j.bufferViews[a.bufferView], n = COMP[a.type], bs = BYTES[a.componentType];
  const start = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = v.byteStride ?? n * bs;
  const out = a.componentType === 5126 ? new Float32Array(a.count * n) : a.componentType === 5125 ? new Uint32Array(a.count * n) : new Uint16Array(a.count * n);
  const dv = new DataView(buf);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    const o = start + i * stride + k * bs;
    out[i * n + k] = a.componentType === 5126 ? dv.getFloat32(o, true) : a.componentType === 5125 ? dv.getUint32(o, true) : a.componentType === 5123 ? dv.getUint16(o, true) : dv.getUint8(o);
  }
  return out;
}

/** the atlas texture size for an item this long: about 400-600 texels per metre, 64..256 */
function texSizeFor(L: number): number { return L < 0.1 ? 64 : L < 0.36 ? 128 : L < 0.8 ? 192 : 256; }

let scratch: HTMLCanvasElement | null = null;
function pixels(bmp: ImageBitmap, w: number, h: number): Uint8ClampedArray {
  const cv = (scratch ??= document.createElement('canvas'));
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.clearRect(0, 0, w, h);
  c.drawImage(bmp, 0, 0, w, h);
  return c.getImageData(0, 0, w, h).data;
}

async function load(key: string): Promise<Model | null> {
  const r = await fetch(URL_OF(key));
  if (!r.ok) throw new Error(r.status + ' ' + key);
  let buf: ArrayBuffer;
  if (import.meta.env.VITE_SANDBOXED) { const t = (await r.text()).trim(), bin = atob(t), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); buf = u.buffer; }
  else buf = await r.arrayBuffer();
  const { j, bin } = parse(buf);
  const L = Math.max(...GLB_MODELS[key].size);
  const T = texSizeFor(L);
  // the images: one atlas texture each
  const A = atlas();
  const srcs: (ImageBitmap | null)[] = [];
  const names: string[] = [];
  for (let i = 0; i < (j.images?.length ?? 0); i++) {
    const im = j.images![i], v = j.bufferViews[im.bufferView];
    const bmp = await createImageBitmap(new Blob([new Uint8Array(buf, bin + (v.byteOffset ?? 0), v.byteLength)], { type: im.mimeType }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as ImageBitmapOptions);
    const w = bmp.width >= bmp.height ? T : Math.max(8, Math.round((T * bmp.width) / bmp.height));
    const h = bmp.width >= bmp.height ? Math.max(8, Math.round((T * bmp.height) / bmp.width)) : T;
    const name = `glb_${key}_${i}`;
    if (!A.has(name)) {
      if (!A.canFit(w, h)) { console.warn('[items] atlas full: keeping the procedural model of', key); return null; }
      const px = pixels(bmp, w, h);
      A.add(name, w, h, (pc) => { pc.data.set(px); }, L, L);
      // the close-up: twice the density, drawn from the full-size source the first time a model asks for it
      A.hdSource(name, (W, H) => { const b = srcs[i]; return b ? new Uint8Array(pixels(b, W, H).buffer) : null; }, 2);
    }
    srcs.push(bmp); names.push(name);
  }
  const prims: Prim[] = [];
  for (const p of j.meshes[0].primitives) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(read(buf, j, bin, p.attributes.POSITION), 3));
    if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', new THREE.BufferAttribute(read(buf, j, bin, p.attributes.NORMAL), 3));
    if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(read(buf, j, bin, p.attributes.TEXCOORD_0), 2));
    if (p.indices !== undefined) g.setIndex(new THREE.BufferAttribute(read(buf, j, bin, p.indices), 1));
    const m = j.materials?.[p.material ?? 0];
    const ti = m?.pbrMetallicRoughness?.baseColorTexture?.index;
    const f = m?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
    const hex = (v: number) => Math.round(Math.min(1, Math.max(0, v)) ** (1 / 2.2) * 255);
    prims.push({ geo: g, tex: ti !== undefined ? names[j.textures![ti].source] : 'white', color: (hex(f[0]) << 16) | (hex(f[1]) << 8) | hex(f[2]), surf: m?.extras?.surf ?? -1, double: !!m?.doubleSided });
  }
  return { prims, srcs };
}

/** fetch and decode every listed model (a few at a time); resolves when all are in or have failed */
export async function preloadItemModels(): Promise<void> {
  const keys = Object.keys(GLB_MODELS).filter((k) => !ready.has(k));
  const got: string[] = [];
  let next = 0;
  const worker = async () => {
    while (next < keys.length) {
      const k = keys[next++];
      try { const m = await load(k); if (m) { ready.set(k, m); got.push(k); } } catch (e) { console.warn('[items] model', k, e); }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  try { atlas().flush(); } catch (e) { console.warn('[items] atlas', e); }
  if (booted && got.length) for (const fn of listeners) try { fn(got); } catch (e) { console.warn(e); }
  booted = true;
}

let pre: Promise<void> | null = null;
/** start the boot preload once (src/main.ts); the same promise afterwards */
export function itemModelsLoading(): Promise<void> { return (pre ??= preloadItemModels()); }
/** wait for the preload, but never longer than `ms` (a slow disk must not hold the game) */
export function itemModelsReady(ms = 12000): Promise<void> {
  return Promise.race([itemModelsLoading(), new Promise<void>((r) => setTimeout(r, ms))]).then(() => { booted = true; });
}

/** emit the loaded model of `key` into the builder; false when it has none (yet) */
export function glbBuild(mb: ModelBuilder, key: string): boolean {
  const m = ready.get(key);
  if (!m) return false;
  const surf0 = mb.surf;
  for (const p of m.prims) {
    mb.surf = p.surf;
    mb.geom(p.geo, p.tex, { color: p.color, uv: 'own', flipV: true });
    if (p.double) {
      // two-sided parts (thin sheets) get their back faces as real triangles: the world material culls
      const b = p.geo.clone();
      const n = b.getAttribute('normal') as THREE.BufferAttribute | undefined;
      if (n) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
      const I = b.getIndex();
      if (I) for (let i = 0; i < I.count; i += 3) { const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t); }
      mb.geom(b, p.tex, { color: p.color, uv: 'own', flipV: true });
    }
  }
  mb.surf = surf0;
  return true;
}

/** the full-size sources are only needed until each texture's close-up is made (the first build) */
export function glbReleaseSources(key: string) {
  const m = ready.get(key);
  if (!m) return;
  const A = atlas();
  if (!A.hdEnabled) { for (const b of m.srcs) b?.close(); m.srcs.fill(null); return; }
  // hdOf has run for every texture once the model was emitted with hd on; keep them otherwise
  setTimeout(() => { for (let i = 0; i < m.srcs.length; i++) { m.srcs[i]?.close(); m.srcs[i] = null; } }, 0);
}
