// Round 35: the dive kit worn on a HumanRig (src/content/items/zl_deep_items.ts; src/game/diving.ts).
// Player.computeOutfit lists the worn kit in Outfit.dive ('fins,mask,tank'); it shows over the debtor's
// hazmat suit like the backpack does. Built with the cosmetics' faceted kit and hung on the rig's bones:
//   mask  head : a chrome frame round two tempered-glass panes, a smoky silicone skirt, a split strap
//   tank  chest: a yellow enamel steel cylinder on a black back plate, the K-valve and first stage,
//                the hose over the right shoulder to the mouthpiece (a second piece on the head)
//   fins  feet : black ribbed blades between yellow rails, the foot pocket, a spring heel strap
import * as THREE from 'three';
import type { Outfit } from './humanRig';
import type { Dims } from './humanModel';
import { ModelBuilder } from '../gfx/modelBuilder';
import { cosLathe as lathe, cosBox as cbox, cosGem as gem, cosRing as ring, cosRod as rod, cosShell as shell } from './cosmetics3d';

type MB = ModelBuilder;
interface RigLike { bones: Record<string, THREE.Object3D>; dims: Dims }
const YEL = 0xe8c020, CHR = 0xd8dce0, RUB = 0x26282c, SIL = 0x7a92a2, GLS = 0x9cd8f0;

const BUILD: Record<string, { bone: string; build: (mb: MB) => void }[]> = {
  mask: [{ bone: 'head', build: (mb) => {
    // the skirt hugs the face from brow to under the nose, the frame sits proud of it, two panes in the frame
    shell(mb, -1.0, 1.0, 0.045, 0.15, 0.012, 8, 4, 'rubber_mat', SIL);
    shell(mb, -0.86, 0.86, 0.06, 0.142, 0.026, 8, 3, 'chrome', CHR, (i, j) => (j === 1 && i !== 0 && i !== 7 && i !== 3 && i !== 4 ? -1 : CHR));
    shell(mb, -0.78, -0.08, 0.072, 0.13, 0.03, 3, 2, 'glass', GLS);
    shell(mb, 0.08, 0.78, 0.072, 0.13, 0.03, 3, 2, 'glass', GLS);
    // glints on the glass (unlit specks so the panes read as glass under any light)
    for (const k of [-1, 1]) cbox(mb, k * 0.045, 0.118, 0.142, 0.012, 0.004, 0.002, 0.001, 'glass', 0xffffff, 0.8);
    // the nose pocket
    cbox(mb, 0, 0.055, 0.128, 0.034, 0.03, 0.02, 0.006, 'rubber_mat', SIL);
    // the strap round the back of the head and its buckles
    ring(mb, 0.105, 0.108, 0.026, 0.008, 11, 'rubber_black', 0x2a4a6a, 0, Math.PI * 0.42, Math.PI * 1.58, 0.84);
    for (const k of [-1, 1]) cbox(mb, k * 0.088, 0.102, 0.075, 0.012, 0.026, 0.02, 0.004, 'plastic_black', 0x1e2024);
  } }],
  tank: [{ bone: 'chest', build: (mb) => {
    // back plate and the cylinder in its cam bands
    cbox(mb, 0, -0.03, -0.01, 0.2, 0.42, 0.024, 0.008, 'plastic_black', 0x1c1e22);
    lathe(mb, [[0, -0.33], [0.05, -0.325], [0.078, -0.3], [0.082, -0.26], [0.082, 0.15], [0.072, 0.2], [0.046, 0.235], [0.024, 0.25], [0.02, 0.262]], 10, 'plastic_yellow', YEL, { cz: -0.105, top: true, bottom: true });
    ring(mb, 0.07, 0.0, 0.03, 0.006, 10, 'plastic_black', 0x1c1e22);
    for (const y of [-0.16, 0.06]) lathe(mb, [[0.085, y - 0.016], [0.088, y - 0.01], [0.088, y + 0.01], [0.085, y + 0.016]], 10, 'rubber_black', 0x2a2c30, { cz: -0.105 });
    // a white test band with chips
    lathe(mb, [[0.0835, -0.06], [0.0835, -0.035]], 10, 'plastic_white', 0xe8e4d8, { cz: -0.105 });
    // the K-valve and first stage on top, the knob, the burst disc
    cbox(mb, 0, 0.28, -0.105, 0.05, 0.03, 0.03, 0.006, 'chrome', CHR);
    lathe(mb, [[0.012, 0.262], [0.014, 0.275]], 7, 'chrome', CHR, { cz: -0.105 });
    rod(mb, [0, 0.29, -0.105], [-0.04, 0.29, -0.105], 0.008, 'chrome', CHR);
    gem(mb, 0.035, 0.282, -0.105, 0.01, 'plastic_red', 0xc83a2a);
    cbox(mb, 0.0, 0.31, -0.11, 0.04, 0.03, 0.036, 0.008, 'chrome', 0xb8bcc0);
    // the hoses: primary over the right shoulder to the mouth, the gauge hose down the left side
    const H = [[-0.02, 0.32, -0.1], [-0.06, 0.36, -0.06], [-0.1, 0.36, 0.02], [-0.1, 0.3, 0.1], [-0.07, 0.25, 0.14]];
    for (let i = 0; i + 1 < H.length; i++) { rod(mb, H[i], H[i + 1], 0.011, 'rubber_black', RUB); gem(mb, H[i + 1][0], H[i + 1][1], H[i + 1][2], 0.012, 'rubber_black', RUB); }
    const Gh = [[0.03, 0.3, -0.1], [0.11, 0.18, -0.08], [0.15, -0.05, -0.02], [0.14, -0.22, 0.06]];
    for (let i = 0; i + 1 < Gh.length; i++) rod(mb, Gh[i], Gh[i + 1], 0.009, 'rubber_black', RUB);
    lathe(mb, [[0.012, -0.24], [0.03, -0.235], [0.032, -0.2], [0.012, -0.195]], 9, 'rubber_black', RUB, { cz: 0.06, sx: 1 });
    cbox(mb, 0.14, -0.218, 0.093, 0.044, 0.044, 0.004, 0.004, 'plastic_white', 0xf4f0e4, 0.3);
    // shoulder straps
    for (const k of [-1, 1]) { rod(mb, [k * 0.08, 0.2, -0.02], [k * 0.1, 0.27, 0.05], 0.014, 'rubber_black', 0x2a4a6a); rod(mb, [k * 0.1, 0.27, 0.05], [k * 0.09, 0.05, 0.12], 0.014, 'rubber_black', 0x2a4a6a); }
    cbox(mb, 0, -0.2, 0.12, 0.2, 0.03, 0.02, 0.006, 'rubber_black', 0x2a4a6a);
    cbox(mb, 0, -0.2, 0.132, 0.05, 0.032, 0.01, 0.004, 'chrome', CHR);
  } }, { bone: 'head', build: (mb) => {
    // the second stage in the mouth: a black case with a chrome purge face and an exhaust tee
    cbox(mb, 0, 0.02, 0.135, 0.05, 0.042, 0.034, 0.008, 'plastic_black', 0x1c1e22);
    cbox(mb, 0, 0.022, 0.154, 0.032, 0.03, 0.004, 0.004, 'chrome', CHR);
    cbox(mb, 0, -0.008, 0.13, 0.064, 0.012, 0.016, 0.004, 'rubber_black', RUB);
    rod(mb, [-0.026, 0.02, 0.13], [-0.07, 0.0, 0.1], 0.01, 'rubber_black', RUB);
  } }],
  fins: (['footL', 'footR'] as const).map((bone) => ({ bone, build: (mb: MB) => {
    // the foot pocket round the shoe and the blade beyond the toes, rails each side, ribs, a vent
    cbox(mb, 0, -0.045, 0.06, 0.1, 0.06, 0.24, 0.016, 'rubber_black', RUB);
    const pts: [number, number][] = [[-0.05, 0.16], [0.05, 0.16], [0.085, 0.5], [0.0, 0.47], [-0.085, 0.5]];
    for (let i = 0; i < 3; i++) {
      const a = pts[i === 0 ? 0 : i === 1 ? 1 : 2], b = pts[i === 0 ? 1 : i === 1 ? 2 : 3], c = pts[i === 0 ? 4 : i === 1 ? 3 : 4];
      for (const [y, up] of [[-0.062, true], [-0.07, false]] as const) mb.triRaw(up ? [[a[0], y, a[1]], [c[0], y, c[1]], [b[0], y, b[1]]] : [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]], [[0, 0], [1, 0], [0.5, 1]], 'rubber_black', RUB, up ? 1 : 0.6, 0);
    }
    for (const k of [-1, 1]) rod(mb, [k * 0.05, -0.062, 0.1], [k * 0.088, -0.066, 0.5], 0.008, 'plastic_yellow', YEL);
    for (let r = 0; r < 4; r++) rod(mb, [-0.05 - r * 0.008, -0.06, 0.22 + r * 0.07], [0.05 + r * 0.008, -0.06, 0.22 + r * 0.07], 0.003, 'rubber_black', 0x3a3c42);
    rod(mb, [-0.05, -0.04, -0.04], [0.0, -0.035, -0.1], 0.008, 'chrome', CHR);
    rod(mb, [0.05, -0.04, -0.04], [0.0, -0.035, -0.1], 0.008, 'chrome', CHR);
  } })),
};

const GEO = new Map<string, THREE.BufferGeometry>();
function geoOf(k: string, i: number): THREE.BufferGeometry {
  const key = k + ':' + i;
  let g = GEO.get(key);
  if (!g) { const mb = new ModelBuilder(); BUILD[k][i].build(mb); g = mb.build(); GEO.set(key, g); }
  return g;
}
const WORN = new WeakMap<object, { key: string; meshes: THREE.Object3D[] }>();
/** hang the worn dive kit on the rig's bones (cheap when nothing changed) */
export function syncDiveGear(rig: RigLike, o: Outfit, mat: THREE.Material) {
  const d = rig.dims;
  const list = (o.dive || '').split(',').filter((k) => BUILD[k]);
  const key = list.length ? list.join(',') + '|' + d.s.toFixed(3) + '|' + d.headS.toFixed(3) + '|' + d.mass.toFixed(2) : '';
  const cur = WORN.get(rig);
  if ((cur?.key ?? '') === key) return;
  for (const m of cur?.meshes || []) m.removeFromParent();
  const meshes: THREE.Object3D[] = [];
  for (const k of list) BUILD[k].forEach((p, i) => {
    const bone = rig.bones[p.bone];
    if (!bone) return;
    const m = new THREE.Mesh(geoOf(k, i), mat);
    m.castShadow = true;
    // over the hazmat hood the head pieces sit a size up, the tank against the back of the chest
    const sc = p.bone === 'head' ? d.s * d.headS * 1.16 : d.s;
    m.scale.setScalar(sc);
    if (p.bone === 'head') m.position.set(0, 0.006 * d.s, -0.006 * d.s);
    if (p.bone === 'chest') { m.position.set(0, 0, -(0.1 * d.mass + 0.012) * d.s); m.scale.set(sc * (0.88 + 0.12 * d.mass), sc, sc); }
    m.name = 'dive:' + k;
    bone.add(m);
    meshes.push(m);
  });
  WORN.set(rig, { key, meshes });
}
