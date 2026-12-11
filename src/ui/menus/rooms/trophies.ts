// THE TROPHIES (round 34): every Steam achievement (src/platform/achievementDefs.ts) as a small 3D piece built from
// the game's own models: the item itself (the lattice's exhibit of it, research/models.ts), a facility model
// (lab/hubModels.ts), an inhabitant posed still or in its specimen jar, a find in its vitrine
// (front/build/exhibits.ts), set on a turned mount in its category's enamel with a brass rim.
//   trophyModel(def, mats, o)   the piece on its mount (o.mount false: the cabinet merges its own mounts); unit
//                               sized (the mount 1 across, the hero about 0.8 tall); `ready` once every part stands
//   CAT_STYLE                   the mount's enamel, its rim and the light each category is shot in
//   lockTrophy(root, on)        the locked look: every part cast in dull grey iron (the cabinet's empty medals)
// The same pieces are the Steam icons (rooms/trophyStudio.ts renders them to 256 px PNGs and their grey twins) and
// stand in the gate room's trophy cabinet (rooms/gateRoom.ts).
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import { FacetBuilder, at, lathe, cbox, bolt, gem } from '../monitor/props';
import { nodeModel, setExhibitMats } from '../research/models';
import { hubModel } from '../lab/hubModels';
import { caseModel, jarModel, stillInhabitant } from '../front/build/exhibits';
import { itemModel } from '../front/build/props3d';
import { itemGeometry } from '../../../items/itemMeshes';
import type { TreeNode } from '../../../game/unitTree';
import type { SteamAchDef, AchCat } from '../../../platform/achievementDefs';

export interface CatStyle { enamel: number; rim: number; light: number; back: number }
export const CAT_STYLE: Record<AchCat, CatStyle> = {
  first: { enamel: 0x6e7a4a, rim: 0xd8b060, light: 0xffe2a8, back: 0x2a3220 },
  unit: { enamel: 0x9a2e24, rim: 0xd8b060, light: 0xffb090, back: 0x3a1410 },
  inhab: { enamel: 0x3a6a4a, rim: 0xc8b070, light: 0xb8ffc8, back: 0x142a1c },
  lab: { enamel: 0xd8a030, rim: 0x6a6e70, light: 0xfff0b0, back: 0x3a2a0a },
  field: { enamel: 0x3a6a7a, rim: 0xd8b060, light: 0xb0e8ff, back: 0x10262e },
  press: { enamel: 0x6a5a2a, rim: 0xf0c860, light: 0xffd890, back: 0x2e2410 },
  craft: { enamel: 0x7a5a34, rim: 0xb8b0a0, light: 0xffd8a8, back: 0x2a1e10 },
  hotel: { enamel: 0x6a1a2a, rim: 0xf0c860, light: 0xffc0c8, back: 0x2a0a12 },
  gate: { enamel: 0x2a6a8a, rim: 0xd8dce0, light: 0x9ae8ff, back: 0x0a2230 },
  secret: { enamel: 0x1e1e24, rim: 0xb84a3a, light: 0xffb0a0, back: 0x0e0e12 },
};

const HERO = 0.92, SIDE = 0.48, MOUNT_H = 0.1;

/** the turned mount: a stepped base, the enamel top, a brass rim, four screw heads (y = 0 floor, top at MOUNT_H) */
export function addMount(b: FacetBuilder, m0: THREE.Matrix4, cat: AchCat) {
  const s = CAT_STYLE[cat];
  const m = m0.clone().multiply(new THREE.Matrix4().makeScale(0.8, 1, 0.8));
  b.add('metal', lathe([[0, 0], [0.5, 0], [0.5, 0.03], [0.47, 0.045], [0, 0.045]], 20), 0x2a2e30, m.clone().multiply(at(0, 0, 0)));
  b.add('brass', lathe([[0, 0], [0.46, 0], [0.46, 0.022], [0.44, 0.03], [0, 0.03]], 20), s.rim, m.clone().multiply(at(0, 0.045, 0)));
  b.add('enamel', lathe([[0, 0], [0.42, 0], [0.41, 0.022], [0, 0.026]], 20), s.enamel, m.clone().multiply(at(0, 0.074, 0)));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; b.add('chrome', bolt(0.022, 0.01), 0xd8dcd8, m.clone().multiply(at(Math.cos(a) * 0.45, 0.074, Math.sin(a) * 0.45))); }
  b.add('lamp', gem(0.03, 6, 0.02), s.light, m.clone().multiply(at(0, 0.03, 0.49, Math.PI / 2)));
}

/** fit an object: its largest side `size`, standing on y = 0, centred on x / z */
function fit(o: THREE.Object3D, size: number) {
  const parent = o.parent;
  if (parent) parent.remove(o);
  o.position.set(0, 0, 0); o.scale.setScalar(1);
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  if (!box.isEmpty()) {
    const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = size / Math.max(1e-4, s.x, s.y, s.z);
    o.scale.setScalar(k);
    o.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  }
  if (parent) parent.add(o);
}

/** one part of the composition (item / hub / sp / jar / case), unfitted, and when it is complete */
function part(spec: string, mats: FMats): { o: THREE.Object3D; ready: Promise<unknown> } {
  const [kind, ...rest] = spec.split(':');
  const key = rest.join(':');
  try {
    if (kind === 'item') {
      // a bulky thing (a jar, a bell, a bag) stands as it stands in the world; a flat or a long one is stood up with its
      // broad face to the camera, like the lattice's exhibits, and a long one is laid across the mount
      const geo = itemGeometry(key);
      geo?.computeBoundingBox();
      const d = geo?.boundingBox ? geo.boundingBox.getSize(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
      const dims = [d.x, d.y, d.z].sort((a, b) => a - b);
      const flat = dims[0] < dims[2] * 0.34, long = dims[2] > dims[1] * 2.4;
      const g = new THREE.Group();
      if (flat || long) g.add(nodeModel({ key: 'ach:' + key, icon: { kind: 'item', key } } as unknown as TreeNode).root);
      else { const m = itemModel(key); if (m) g.add(m); }
      if (long) g.rotation.z = -0.72;
      return { o: g, ready: Promise.resolve() };
    }
    if (kind === 'hub') { setExhibitMats(mats); return { o: hubModel(key, mats, true), ready: Promise.resolve() }; }
    if (kind === 'case') return { o: caseModel(key, mats), ready: Promise.resolve() };
    if (kind === 'jar') return { o: jarModel(key, mats), ready: new Promise((r) => setTimeout(r, 1200)) };
    if (kind === 'sp') { const s = stillInhabitant(key, 1); return { o: s.g, ready: s.ready }; }
  } catch (e) { console.warn('[trophy]', spec, e); }
  return { o: new THREE.Group(), ready: Promise.resolve() };
}

export interface Trophy { root: THREE.Group; ready: Promise<void>; def: SteamAchDef }
/** a trophy: the hero part (and a smaller second one beside it) fitted on the mount */
export function trophyModel(def: SteamAchDef, mats: FMats, o: { mount?: boolean } = {}): Trophy {
  const root = new THREE.Group();
  root.name = 'trophy:' + def.api;
  if (o.mount !== false) { const b = new FacetBuilder(); addMount(b, new THREE.Matrix4(), def.cat); root.add(b.build(mats)); }
  const specs = def.icon.split('+').filter(Boolean).slice(0, 2);
  const jobs: Promise<unknown>[] = [];
  specs.forEach((sp, i) => {
    const p = part(sp, mats);
    const holder = new THREE.Group();
    const two = specs.length > 1;
    holder.position.set(i === 0 ? (two ? -0.12 : 0) : 0.3, MOUNT_H - 0.02, i === 0 ? (two ? -0.06 : 0) : 0.2);
    holder.rotation.y = i === 0 ? 0.35 : -0.5;
    holder.add(p.o);
    root.add(holder);
    const size = i === 0 ? (two ? HERO * 0.9 : HERO) : SIDE;
    // an inhabitant (or a jar with one in it) is fitted once it has loaded; the rest at once and again after
    fit(p.o, size);
    jobs.push(p.ready.then(() => fit(p.o, size)));
  });
  root.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
  const ready = Promise.all(jobs).then(() => { root.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); });
  return { root, ready, def };
}

// ---------------------------------------------------------------- the locked look
const IRON = new THREE.MeshStandardMaterial({ color: 0x3a3c3e, roughness: 0.62, metalness: 0.55, flatShading: true });
/** locked: every mesh cast in dull grey iron (the base material kept on userData to come back) */
export function lockTrophy(root: THREE.Object3D, on: boolean) {
  root.traverse((q) => {
    const m = q as THREE.Mesh;
    if (!m.isMesh || m.userData.noLock) return;
    if (on) { if (!m.userData.unlockedMat) m.userData.unlockedMat = m.material; m.material = IRON; }
    else if (m.userData.unlockedMat) { m.material = m.userData.unlockedMat as THREE.Material; }
  });
}
