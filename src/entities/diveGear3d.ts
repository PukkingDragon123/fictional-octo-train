// Round 35: the dive kit worn on a HumanRig (src/content/items/zl_deep_items.ts; src/game/diving.ts).
// Player.computeOutfit lists the worn kit in Outfit.dive ('fins,mask,tank'); it shows over the debtor's
// hazmat suit like the backpack does. Built with the cosmetics' faceted kit and hung on the rig's bones:
//   mask  head : a black rubber skirt, one oval tempered-glass pane in a steel band, a nose pocket, a split strap
//   tank  chest: a dented steel cylinder in chipped yellow enamel on a back plate, the K-valve with its hand
//                wheel, the first stage, the regulator hose over the right shoulder to the second stage in
//                the mouth (a second piece on the head), a gauge on its hose
//   fins  feet : blades with three raised ribs between yellow rails, the foot pocket, a vent, a spring heel strap
// The items on the floor (src/content/items/zl_deep_items.ts) are built from the same functions, laid down.
import * as THREE from 'three';
import type { Outfit } from './humanRig';
import type { Dims } from './humanModel';
import { ModelBuilder } from '../gfx/modelBuilder';
import { cosLathe as lathe, cosBox as cbox, cosGem as gem, cosRing as ring, cosRod as rod, cosShell as shell } from './cosmetics3d';

type MB = ModelBuilder;
interface RigLike { bones: Record<string, THREE.Object3D>; dims: Dims }
const YEL = 0xe8c020, CHR = 0xe4e8ec, RUB = 0x222428, GLS = 0xa8e4f8;
const TAU = Math.PI * 2;

// Round 35 send-back: the kit rebuilt as real gear, shared by the worn pieces and the items on the floor
// (src/content/items/zl_deep_items.ts builds its models with these, laid down).
/** a short hose: a thick rubber rod through the points, a collar at each joint */
function hose(mb: MB, pts: number[][], r: number) {
  for (let i = 0; i + 1 < pts.length; i++) {
    rod(mb, pts[i], pts[i + 1], r, 'rubber_black', RUB);
    if (i > 0) gem(mb, pts[i][0], pts[i][1], pts[i][2], r * 1.05, 'rubber_black', RUB);
  }
}
/** the mask in head space (the face at z 0.1, the eyes at y 0.095): a black rubber skirt flaring from the face
 *  to a steel band, one oval pane of tempered glass in the band, a nose pocket, the split strap */
export function buildMask(mb: MB, worn: boolean) {
  const cy = 0.095, OX = 1.32, OY = 0.78;
  // axis along +z: lathe y becomes the depth out of the face (rotateX(+90) takes y to z, z to -y)
  mb.push().translate(0, cy, 0.1).rotateX(Math.PI / 2);
  // the skirt: thick black silicone with a rolled edge against the face
  lathe(mb, [[0.066, -0.004], [0.069, 0.004], [0.064, 0.016], [0.058, 0.03], [0.056, 0.034]], 14, 'rubber_mat', 0x2c2e34, { sx: OX, sz: OY, jit: 0.015 });
  // the steel band round the glass: a polished hoop, a lip over the pane's edge
  lathe(mb, [[0.056, 0.03], [0.06, 0.033], [0.06, 0.046], [0.057, 0.049], [0.05, 0.049]], 14, 'chrome', CHR, { sx: OX, sz: OY, emissive: 0.12 });
  // the pane: tempered glass, faintly blue (both faces)
  lathe(mb, [[0.0, 0.0445], [0.051, 0.0445]], 14, 'glass', GLS, { sx: OX, sz: OY, emissive: 0.18 });
  lathe(mb, [[0.051, 0.0445], [0.0, 0.0445]], 14, 'glass', GLS, { sx: OX, sz: OY, emissive: 0.1 });
  mb.pop();
  // the band's clamp screw at the bottom, and its tab
  cbox(mb, 0, cy - 0.06 * OY - 0.004, 0.14, 0.02, 0.01, 0.014, 0.003, 'chrome', CHR, 0.1);
  // glints on the glass
  cbox(mb, -0.034, cy + 0.016, 0.1455, 0.022, 0.004, 0.001, 0.0008, 'glass', 0xffffff, 1);
  cbox(mb, -0.02, cy + 0.008, 0.1455, 0.01, 0.003, 0.001, 0.0008, 'glass', 0xffffff, 1);
  cbox(mb, 0.04, cy - 0.016, 0.1455, 0.008, 0.003, 0.001, 0.0008, 'glass', 0xe8f8ff, 0.8);
  // the nose pocket under the band
  lathe(mb, [[0.022, 0.0], [0.024, 0.01], [0.02, 0.028], [0.008, 0.034]], 8, 'rubber_mat', 0x2c2e34, { cz: 0.118, top: true, cy: cy - 0.07 });
  // buckles at the sides of the skirt, the strap
  for (const k of [-1, 1]) {
    cbox(mb, k * 0.086, cy, 0.112, 0.014, 0.03, 0.026, 0.004, 'plastic_black', 0x1a1c20);
    cbox(mb, k * 0.088, cy, 0.112, 0.006, 0.012, 0.018, 0.002, 'chrome', CHR, 0.1);
  }
  if (worn) {
    // split strap round the back of the head: two bands from each buckle
    ring(mb, cy + 0.018, 0.104, 0.016, 0.007, 11, 'rubber_black', 0x1e2c40, 0, Math.PI * 0.4, Math.PI * 1.6, 0.86);
    ring(mb, cy - 0.022, 0.1, 0.016, 0.007, 11, 'rubber_black', 0x1e2c40, 0, Math.PI * 0.4, Math.PI * 1.6, 0.86);
  } else {
    // on the floor the strap lies in a loop behind the mask
    for (const k of [-1, 1]) {
      const P = [[k * 0.09, cy, 0.1], [k * 0.11, cy, 0.06], [k * 0.1, cy, 0.0], [k * 0.05, cy, -0.04], [0, cy, -0.05]];
      for (let i = 0; i + 1 < P.length; i++) cbox(mb, (P[i][0] + P[i + 1][0]) / 2, cy, (P[i][2] + P[i + 1][2]) / 2, Math.abs(P[i][0] - P[i + 1][0]) + 0.012, 0.032, Math.abs(P[i][2] - P[i + 1][2]) + 0.012, 0.004, 'rubber_black', 0x1e2c40);
    }
  }
}
/** the tank in chest space (the cylinder's axis vertical at z -0.105): dented steel in chipped yellow enamel,
 *  a K-valve with its hand wheel, the first stage, the regulator hose to the second stage, a gauge on its hose */
export function buildTank(mb: MB, worn: boolean) {
  const cz = -0.105;
  // the cylinder: dented (jittered), more rings so the dents read, the item's chipped enamel paint
  const prof: number[][] = [[0, -0.335], [0.05, -0.33], [0.078, -0.305]];
  for (let k = 0; k <= 8; k++) prof.push([0.082, -0.27 + k * 0.05]);
  prof.push([0.074, 0.18], [0.05, 0.225], [0.026, 0.245], [0.022, 0.26]);
  lathe(mb, prof, 14, 'i_dv_tank', 0xffffff, { cz, jit: 0.035, seed: 5, top: true });
  // a deep dent on the flank
  cbox(mb, 0.07, -0.08, cz + 0.035, 0.03, 0.06, 0.02, 0.008, 'i_dv_tank', 0x9a8a5a);
  // the boot at the foot, the cam bands, the white test band
  lathe(mb, [[0.084, -0.34], [0.086, -0.3], [0.08, -0.29]], 14, 'rubber_black', 0x26282c, { cz, bottom: true });
  for (const y of [-0.16, 0.06]) lathe(mb, [[0.085, y - 0.016], [0.088, y - 0.01], [0.088, y + 0.01], [0.085, y + 0.016]], 14, 'rubber_black', 0x2a2c30, { cz });
  // the K-valve: a chrome body, the hand wheel out to the side (a ribbed black knob), the burst disc
  cbox(mb, 0, 0.285, cz, 0.05, 0.04, 0.036, 0.008, 'chrome', CHR, 0.1);
  mb.push().translate(-0.032, 0.29, cz).rotateZ(Math.PI / 2);
  lathe(mb, [[0.006, 0], [0.006, 0.012]], 6, 'chrome', CHR);
  lathe(mb, [[0.022, 0.012], [0.025, 0.016], [0.025, 0.026], [0.02, 0.03]], 10, 'plastic_black', 0x18181c, { top: true, jit: 0.08 });
  mb.pop();
  gem(mb, 0.03, 0.29, cz, 0.009, 'plastic_red', 0xc83a2a);
  // the first stage: a chrome barrel on the valve with ports and a yoke screw
  mb.push().translate(0, 0.325, cz).rotateX(Math.PI / 2);
  lathe(mb, [[0.022, -0.03], [0.026, -0.024], [0.026, 0.02], [0.02, 0.028]], 10, 'chrome', 0xc8ccd2, { top: true, bottom: true, emissive: 0.08 });
  mb.pop();
  lathe(mb, [[0.008, 0.345], [0.012, 0.35], [0.012, 0.365], [0.006, 0.37]], 7, 'chrome', CHR, { cz, top: true });
  for (const k of [-1, 1]) gem(mb, k * 0.027, 0.325, cz + 0.008, 0.007, 'chrome', 0xa8acb2);
  if (worn) {
    // the back plate, harness straps over the shoulders
    cbox(mb, 0, -0.03, -0.01, 0.2, 0.42, 0.024, 0.008, 'plastic_black', 0x1c1e22);
    for (const k of [-1, 1]) { rod(mb, [k * 0.08, 0.2, -0.02], [k * 0.1, 0.27, 0.05], 0.014, 'rubber_black', 0x2a4a6a); rod(mb, [k * 0.1, 0.27, 0.05], [k * 0.09, 0.05, 0.12], 0.014, 'rubber_black', 0x2a4a6a); }
    cbox(mb, 0, -0.2, 0.12, 0.2, 0.03, 0.02, 0.006, 'rubber_black', 0x2a4a6a);
    cbox(mb, 0, -0.2, 0.132, 0.05, 0.032, 0.01, 0.004, 'chrome', CHR);
    // the regulator hose over the right shoulder to the mouth, the gauge hose down the left side
    hose(mb, [[-0.027, 0.325, cz], [-0.06, 0.37, -0.07], [-0.1, 0.37, 0.0], [-0.105, 0.32, 0.09], [-0.075, 0.26, 0.14]], 0.013);
    hose(mb, [[0.027, 0.325, cz], [0.11, 0.2, -0.08], [0.15, -0.04, -0.02], [0.14, -0.2, 0.06]], 0.01);
    gauge(mb, 0.14, -0.22, 0.07);
  } else {
    // on the floor (the item lies on its side: local x is up) the hoses lie in loops on the tile beside it,
    // the second stage and the gauge (face up) at their ends
    const F = -0.074;
    hose(mb, [[-0.027, 0.33, cz], [-0.055, 0.37, cz + 0.05], [F, 0.4, cz + 0.13], [F, 0.32, cz + 0.2], [F, 0.2, cz + 0.21]], 0.013);
    mb.push().translate(F + 0.02, 0.17, cz + 0.2).rotateZ(-Math.PI / 2); secondStage(mb, 0, 0, 0); mb.pop();
    hose(mb, [[0.0, 0.345, cz + 0.02], [-0.04, 0.42, cz - 0.04], [F, 0.47, cz - 0.12], [F, 0.38, cz - 0.2], [F, 0.28, cz - 0.19]], 0.01);
    gauge(mb, F + 0.012, 0.25, cz - 0.19, true);
  }
}
function gauge(mb: MB, x: number, y: number, z: number, faceX = false) {
  mb.push().translate(x, y, z);
  if (faceX) mb.rotateZ(-Math.PI / 2); else mb.rotateX(Math.PI / 2);
  lathe(mb, [[0.03, -0.012], [0.033, -0.006], [0.033, 0.01], [0.028, 0.014]], 10, 'rubber_black', RUB, { bottom: true });
  lathe(mb, [[0.0, 0.0145], [0.027, 0.0145]], 10, 'i_dv_gauge', 0xffffff, { emissive: 0.2 });
  mb.pop();
}
function secondStage(mb: MB, x: number, y: number, z: number) {
  cbox(mb, x, y, z, 0.05, 0.044, 0.036, 0.009, 'plastic_black', 0x1c1e22);
  cbox(mb, x, y + 0.002, z + 0.019, 0.032, 0.03, 0.004, 0.004, 'chrome', CHR, 0.1);
  cbox(mb, x, y - 0.028, z + 0.004, 0.064, 0.012, 0.016, 0.004, 'rubber_black', RUB);
  cbox(mb, x + 0.03, y + 0.004, z + 0.01, 0.014, 0.02, 0.02, 0.004, 'rubber_mat', 0x3a3c42);
}
/** one fin in foot space (the blade along +z past the toes): the foot pocket, a blade with three raised ribs
 *  between yellow rails, a vent at the root, a spring heel strap */
export function buildFin(mb: MB) {
  cbox(mb, 0, -0.045, 0.06, 0.104, 0.064, 0.25, 0.018, 'rubber_black', RUB);
  cbox(mb, 0, -0.012, 0.12, 0.08, 0.008, 0.1, 0.004, 'rubber_mat', 0x34363c);
  // the blade: a fan of quads (both faces), slightly cupped, the fin texture laid along it
  const N = 6, L0 = 0.17, L1 = 0.52;
  const at = (u: number, v: number): number[] => {
    const w = 0.052 + v * 0.04, z = L0 + (L1 - L0) * v - (Math.abs(u) > 0.9 ? 0 : 0) - Math.abs(u) * (v > 0.85 ? (v - 0.85) * -0.2 : 0);
    return [u * w, -0.064 + (1 - u * u) * -0.006 + v * 0.012, z - (v > 0.92 && Math.abs(u) < 0.3 ? 0.02 : 0)];
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
    const u0 = -1 + (2 * j) / 4, u1 = -1 + (2 * (j + 1)) / 4, v0 = i / N, v1 = (i + 1) / N;
    const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], uv = [[(u0 + 1) / 2, v0], [(u1 + 1) / 2, v0], [(u1 + 1) / 2, v1], [(u0 + 1) / 2, v1]];
    mb.quadRaw([q[0], q[3], q[2], q[1]], [uv[0], uv[3], uv[2], uv[1]], 'i_dv_fin', 0xffffff, 1, 0);
    mb.quadRaw(q.map((p) => [p[0], p[1] - 0.004, p[2]]), uv, 'i_dv_fin', 0xc8c8c8, 0.6, 0);
  }
  // the rails and three raised ribs along the blade
  for (const k of [-1, 1]) rod(mb, [k * 0.054, -0.062, L0 - 0.02], [k * 0.092, -0.052, L1], 0.011, 'plastic_yellow', YEL);
  for (const u of [-0.5, 0, 0.5]) { const a = at(u, 0.05), b = at(u, 0.9); rod(mb, [a[0], a[1] + 0.004, a[2]], [b[0], b[1] + 0.004, b[2]], 0.0065, 'rubber_black', 0x3c3e46); }
  // the vent at the root: a dark slot
  cbox(mb, 0, -0.06, L0 + 0.03, 0.06, 0.006, 0.02, 0.002, 'rubber_black', 0x0c0c0e);
  // the spring heel strap
  rod(mb, [-0.05, -0.04, -0.04], [0.0, -0.035, -0.1], 0.009, 'chrome', CHR);
  rod(mb, [0.05, -0.04, -0.04], [0.0, -0.035, -0.1], 0.009, 'chrome', CHR);
  cbox(mb, 0, -0.035, -0.1, 0.03, 0.02, 0.012, 0.004, 'rubber_black', RUB);
}

const BUILD: Record<string, { bone: string; build: (mb: MB) => void }[]> = {
  mask: [{ bone: 'head', build: (mb) => buildMask(mb, true) }],
  tank: [{ bone: 'chest', build: (mb) => buildTank(mb, true) }, { bone: 'head', build: (mb) => {
    // the second stage in the mouth
    secondStage(mb, 0, 0.02, 0.135);
    rod(mb, [-0.026, 0.02, 0.13], [-0.07, 0.0, 0.1], 0.012, 'rubber_black', RUB);
  } }],
  fins: (['footL', 'footR'] as const).map((bone) => ({ bone, build: (mb: MB) => buildFin(mb) })),
};
void TAU;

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
