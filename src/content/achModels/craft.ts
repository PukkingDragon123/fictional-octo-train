// Achievement models, the bench (craft): each one modelled for its icon (kit.ts), never the game's item meshes.
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, pipe, slab, circle, rivets, screw, nut, spark } from './kit';
import { A, gold, tmat, stripes, blueprint, flame, smoke, dial, leaf, grip, jewel } from './parts';

const PI = Math.PI;

/** BENCH WORK: a scrap-built claw hammer at the moment of the first blow: a rusted head bolted through an ash
 *  handle, lashed with twine, the grip bound in cloth tape and electrical tape, sparks off the striking face */
function hammer(): THREE.Object3D {
  const root = new THREE.Group();
  const h = group(root, [0, 0, 0], [0, 0.3, -0.62]);
  // the handle: turned ash, a swell at the butt, a waist, a flare into the head
  const wood = mat('wood', 0xc08a52);
  part(h, lathe([[0, -0.02], [0.05, -0.015], [0.056, 0.02], [0.044, 0.07], [0.041, 0.2], [0.043, 0.45], [0.037, 0.7], [0.04, 0.83], [0.046, 0.88], [0, 0.88]], 28), wood, [0, 0, 0], [0, 0, 0], [1.18, 1, 1]);
  // the grip: cloth tape wound in overlapping turns, a band of black electrical tape over its end
  const cloth = mat('cloth', 0x5e6e48);
  for (let i = 0; i < 9; i++) part(h, cyl(0.051, 0.05, 0.038, 24, true), cloth, [0, 0.04 + i * 0.033, 0], [0.12 * (i % 2 ? 1 : -1), 0, 0.1], [1.18, 1, 1]);
  part(h, cyl(0.052, 0.052, 0.03, 24), mat('rubber', 0x18181a), [0, 0.345, 0], [0, 0, 0], [1.18, 1, 1]);
  part(h, cyl(0.052, 0.052, 0.022, 24), mat('rubber', 0x18181a), [0, 0.03, 0], [0, 0, 0], [1.18, 1, 1]);
  // the twine lashing under the head, crossed over itself
  const twine = mat('cloth', 0xd8b878);
  for (let i = 0; i < 6; i++) part(h, tor(0.047, 0.0065, 24, 6), twine, [0, 0.72 + i * 0.017, 0], [PI / 2 + 0.08 * (i % 2 ? 1 : -1), 0, 0], [1.18, 1, 1]);
  part(h, pipe([[-0.05, 0.71, 0.04], [0.0, 0.77, 0.06], [0.05, 0.83, 0.04]], 0.006, 16, 6), twine);
  part(h, pipe([[0.05, 0.71, 0.04], [0.0, 0.77, 0.062], [-0.05, 0.83, 0.04]], 0.006, 16, 6), twine);
  // the head: a forged block with a turned striking face one end and a split claw the other
  const steel = mat('steel', 0x9aa0a2), dark = mat('dark', 0x3a3e40);
  const H = group(h, [0, 0.9, 0]);
  part(H, box(0.2, 0.11, 0.105, 0.018), steel, [0.02, 0, 0]);
  part(H, cyl(0.062, 0.058, 0.05, 28), steel, [0.145, 0, 0], [0, 0, PI / 2]);
  part(H, cyl(0.058, 0.064, 0.03, 28), steel, [0.185, 0, 0], [0, 0, PI / 2]);
  part(H, cyl(0.064, 0.06, 0.012, 28), mat('chrome', 0xe0e4e4), [0.205, 0, 0], [0, 0, PI / 2]);
  part(H, tor(0.06, 0.006, 28, 6), dark, [0.12, 0, 0], [0, PI / 2, 0]);
  const claw: [number, number][] = [[-0.07, 0.05], [-0.15, 0.04], [-0.23, 0.0], [-0.29, -0.07], [-0.31, -0.12], [-0.285, -0.115], [-0.25, -0.06], [-0.19, -0.02], [-0.12, -0.012], [-0.07, -0.04]];
  for (const z of [-0.028, 0.028]) part(H, slab(claw, 0.044, 0.008), steel, [0, 0, z]);
  part(H, box(0.07, 0.07, 0.012, 0.004), dark, [-0.1, -0.005, 0]);
  // the eye: the handle's end grain and a brass wedge driven in it, a bolt through the side
  part(H, cyl(0.04, 0.04, 0.012, 24), wood, [0, 0.056, 0], [0, 0, 0], [1.18, 1, 1]);
  part(H, box(0.07, 0.012, 0.016, 0.003), mat('brass'), [0, 0.064, 0], [0, 0, 0.06]);
  nut(H, [0.03, 0, 0.056], 0.02); nut(H, [0.03, 0, -0.056], 0.018);
  part(H, cyl(0.008, 0.008, 0.14, 10), dark, [0.03, 0, 0], [PI / 2, 0, 0]);
  rivets(H, [[-0.045, 0.03, 0.054], [-0.045, -0.03, 0.054], [0.085, 0.03, 0.054], [0.085, -0.03, 0.054]], 0.007, mat('steel', 0x7a8082));
  // a weld bead where the head was built up, a nail driven in to hold the wedge
  for (let i = 0; i < 7; i++) part(H, new THREE.SphereGeometry(0.009, 8, 6), dark, [-0.06 + i * 0.016, -0.055, 0.05 + (i % 2) * 0.003]);
  part(H, pipe([[-0.02, 0.06, 0.02], [-0.03, 0.1, 0.03], [-0.06, 0.12, 0.05]], 0.0045, 12, 6), mat('steel', 0x8a8e90));
  part(H, cyl(0.011, 0.011, 0.004, 12), mat('steel', 0x8a8e90), [-0.062, 0.121, 0.051], [0.5, 0, 0.9]);
  // sparks off the striking face
  const face = new THREE.Vector3(0.22, 0.9, 0);
  for (let i = 0; i < 11; i++) {
    const a = -0.9 + (i / 10) * 1.8 + Math.sin(i * 7.3) * 0.12, l = 0.07 + ((i * 37) % 7) * 0.016;
    const d = new THREE.Vector3(Math.cos(a), Math.sin(a), Math.sin(i * 2.1) * 0.5).normalize();
    const p = face.clone().addScaledVector(d, 0.05 + l * 0.6);
    spark(h, [p.x, p.y, p.z], [d.x, d.y, d.z], l, i % 3 ? 0xffd060 : 0xfff4c0);
  }
  // a hot nail flying off the blow
  const nl = group(h, [0.33, 1.02, 0.05], [0.3, 0.2, -1.1]);
  part(nl, cyl(0.006, 0.006, 0.1, 8), mat('steel', 0x9a9a9a), [0, 0, 0]);
  part(nl, cyl(0.014, 0.014, 0.005, 12), mat('steel', 0x9a9a9a), [0, 0.05, 0]);
  part(nl, cyl(0.004, 0.0005, 0.02, 8), mat('glow', 0xff9040), [0, -0.06, 0]);
  return root;
}

const C = {
  ACH_BUILD: A((g) => {
    const t = group(g, [-0.1, -0.12, 0], [0, 0.2, -0.6]);
    part(t, cyl(0.06, 0.06, 0.4, 24), mat('brass'), [0, -0.15, 0]);
    for (let i = 0; i < 8; i++) part(t, tor(0.062, 0.01, 20, 5), mat('brass', 0xb88a30), [0, -0.32 + i * 0.03, 0], [PI / 2, 0, 0]);
    for (const [x, c] of [[-0.05, 0x2a8a3a], [0.05, 0xc8301e]] as [number, number][]) { part(t, cyl(0.02, 0.02, 0.06, 10), mat('brass'), [x, -0.38, 0]); part(t, pipe([[x, -0.4, 0], [x * 2, -0.52, 0.02], [x * 2.5, -0.62, 0.06]], 0.024, 12, 6), mat('rubber', c)); part(t, cyl(0.03, 0.03, 0.05, 6), mat('chrome'), [x * 1.5, -0.06, 0.05], [PI / 2, 0, 0]); }
    part(t, cyl(0.022, 0.022, 0.3, 12), mat('chrome'), [0, 0.18, 0]); part(t, pipe([[0, 0.32, 0], [0.0, 0.38, 0.02], [0.07, 0.45, 0.0]], 0.02, 12, 6), mat('chrome'));
    part(t, lathe([[0.022, 0], [0.016, 0.05], [0.012, 0.06]], 12), mat('copper'), [0.08, 0.46, 0], [0, 0, -0.8]);
    const fl = group(t, [0.12, 0.5, 0], [0, 0, -0.8]);
    for (const [r, l, c] of [[0.04, 0.4, 0x2a7aff], [0.026, 0.28, 0x8ad0ff], [0.013, 0.14, 0xffffff]] as [number, number, number][]) part(fl, lathe([[r, 0], [r * 1.3, l * 0.3], [r * 0.6, l * 0.8], [0, l]], 14), mat('glow', c));
    for (let i = 0; i < 14; i++) spark(g, [0.36, 0.26, 0.0], [Math.sin(i * 0.7) * 1.2, Math.cos(i * 0.7) * 0.8, 0.3], 0.1 + (i % 3) * 0.06, i % 2 ? 0xffe070 : 0xff9030);
    part(g, ball(0.05, 12, 8), mat('glow', 0xffffff), [0.36, 0.26, 0]);
  }, 16, -6),
  ACH_BUILD_25: A((g) => {
    const h = group(g, [0, 0, 0], [0, -0.55, 0]);
    const cor = (w: number, l: number, c: number) => { const geo = new THREE.PlaneGeometry(w, l, 40, 1); const p = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 90) * 0.012); geo.computeVertexNormals(); return part(h, geo, new THREE.MeshStandardMaterial({ color: c, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide })); };
    const back = cor(0.7, 0.5, 0x9aa2a8); back.position.set(0, -0.05, -0.25);
    for (const x of [-0.35, 0.35]) { const sd = cor(0.5, 0.5, 0xa86a3a); sd.position.set(x, -0.05, 0); sd.rotation.y = PI / 2; }
    const rf = cor(0.84, 0.66, 0x8a9298); rf.position.set(0, 0.25, 0.02); rf.rotation.x = -PI / 2 + 0.25;
    part(h, box(0.3, 0.4, 0.02, 0.006), mat('wood', 0x7a5a3a), [-0.12, -0.1, 0.25]);
    for (let i = 0; i < 3; i++) part(h, box(0.3, 0.03, 0.025, 0.004), mat('wood', 0x5a3a1e), [-0.12, -0.25 + i * 0.15, 0.262]);
    part(h, box(0.16, 0.12, 0.02, 0.006), mat('glow', 0xffc860), [0.17, 0.0, 0.25]); for (const y of [-0.02, 0.02]) part(h, box(0.17, 0.012, 0.024, 0.002), mat('dark', 0x2a2a2a), [0.17, y, 0.252]);
    part(h, box(1.0, 0.04, 0.8, 0.01), mat('cloth', 0xa89048), [0, -0.32, 0.05]);
    for (let i = 0; i < 6; i++) part(h, box(0.04, 0.04, 0.04, 0.005), mat('dark', 0x3a3e42), [-0.34 + (i % 3) * 0.34, 0.06 + Math.floor(i / 3) * 0.16, -0.24]);
    part(h, cyl(0.02, 0.02, 0.3, 8), mat('dark', 0x3a3e42), [0.25, 0.4, -0.12]); smoke(h, [0.25, 0.58, -0.12], 4, 0.04, 0xc8c4bc);
  }, 28, 18),
  ACH_UPGRADE: A((g) => {
    const w = group(g, [0.0, -0.05, 0], [0, 0.2, -0.75]);
    const ch = mat('chrome');
    part(w, box(0.07, 0.62, 0.03, 0.012), ch, [0, -0.08, 0]);
    part(w, slab([[-0.11, -0.06], [0.11, -0.06], [0.12, 0.1], [0.05, 0.14], [0.04, 0.03], [-0.04, 0.03], [-0.05, 0.14], [-0.12, 0.1]], 0.04, 0.008), ch, [0, 0.26, 0]);
    part(w, slab([[-0.03, -0.04], [0.03, -0.04], [0.03, 0.05], [-0.03, 0.05]], 0.042, 0.006), ch, [0.02, 0.24, 0]);
    part(w, cyl(0.025, 0.025, 0.05, 14), mat('brass'), [0, 0.17, 0], [0, 0, PI / 2]); for (let i = 0; i < 6; i++) part(w, box(0.004, 0.05, 0.052, 0.001), mat('brass', 0x8a6a20), [-0.02 + i * 0.008, 0.17, 0]);
    part(w, box(0.075, 0.28, 0.036, 0.014), mat('rubber', 0xc8301e), [0, -0.25, 0]); part(w, tor(0.022, 0.008, 12, 5), ch, [0, -0.36, 0]);
    const ar = group(g, [0.28, 0.12, 0.1]);
    for (let i = 0; i < 2; i++) part(ar, slab([[-0.14, 0], [0, 0.14], [0.14, 0], [0.14, -0.06], [0, 0.08], [-0.14, -0.06]], 0.05, 0.01), mat('glow', [0x48dc70, 0x96ffb0][i]), [0, i * 0.12, 0]);
  }, 14, -6),
  ACH_HARVEST: A((g) => {
    const b = group(g, [0, -0.1, 0], [0.1, 0, 0]);
    const wk = mat('wood', 0xc89a58);
    part(b, lathe([[0, -0.2], [0.24, -0.2], [0.3, 0.0], [0.33, 0.12], [0.31, 0.13]], 36), wk);
    for (let i = 0; i < 6; i++) part(b, tor(0.25 + i * 0.015, 0.014, 40, 5), mat('wood', i % 2 ? 0xa87a40 : 0xd8aa68), [0, -0.17 + i * 0.05, 0], [PI / 2, 0, 0]);
    part(b, tor(0.32, 0.024, 40, 6), mat('wood', 0x9a6a30), [0, 0.12, 0], [PI / 2, 0, 0]);
    part(b, tor(0.3, 0.022, 40, 6, PI), mat('wood', 0x9a6a30), [0, 0.12, 0], [0, 0.3, 0]);
    for (let i = 0; i < 9; i++) { const a = i * 2.3, r = 0.08 + (i % 3) * 0.07; const p = group(b, [Math.sin(a) * r, 0.12 + (i % 2) * 0.05, Math.cos(a) * r], [Math.sin(i) * 1.2, a, 1.2 + Math.cos(i)]); part(p, lathe([[0, 0], [0.04, 0.03], [0.05, 0.1], [0.04, 0.16], [0.02, 0.18], [0, 0.18]], 14), mat('enamel', [0xd8201a, 0xe8401a, 0xc81a14][i % 3])); part(p, cyl(0.008, 0.012, 0.05, 6), mat('paint', 0x2a7a2a), [0, 0.2, 0]); }
  }, 14, 22),
  ACH_HARVEST_25: A((g) => {
    const w = group(g, [0, -0.06, 0], [0, -0.3, 0]);
    const gr = mat('paint', 0x3a7a4a);
    part(w, lathe([[0, -0.2], [0.2, -0.2], [0.22, -0.18], [0.22, 0.14], [0.2, 0.16], [0, 0.16]], 36), gr);
    for (const y of [-0.1, 0.06]) part(w, tor(0.222, 0.01, 36, 5), mat('paint', 0x2a5a3a), [0, y, 0], [PI / 2, 0, 0]);
    part(w, pipe([[0.18, -0.12, 0], [0.32, 0.0, 0], [0.42, 0.18, 0], [0.48, 0.3, 0]], 0.03, 30, 10), gr);
    part(w, lathe([[0.03, 0], [0.07, 0.06], [0.075, 0.07]], 18), mat('brass'), [0.5, 0.31, 0], [0, 0, -0.6]);
    part(w, cyl(0.07, 0.07, 0.01, 18), mat('brass', 0xb88a30), [0.535, 0.37, 0], [0, 0, -0.6]);
    part(w, pipe([[-0.2, 0.05, 0], [-0.28, 0.26, 0], [-0.05, 0.3, 0], [0.12, 0.16, 0]], 0.022, 30, 8), gr);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 1.2 - 0.6; part(w, pipe([[0.56, 0.38, 0], [0.62 + Math.cos(a) * 0.1, 0.34 + Math.sin(a) * 0.06, Math.sin(a * 3) * 0.05], [0.72 + Math.cos(a) * 0.12, 0.1 + Math.sin(a) * 0.08, Math.sin(a * 3) * 0.08]], 0.006, 10, 4), mat('glow', 0x8ad8ff)); }
    for (let i = 0; i < 4; i++) { const p = group(g, [-0.3 + i * 0.13, -0.32, 0.25], [0, i, 0]); part(p, cyl(0.006, 0.006, 0.1 + i * 0.02, 5), mat('paint', 0x2a8a2a), [0, 0.05, 0]); for (const s of [-1, 1]) part(p, ball(0.04, 8, 4), mat('paint', 0x4aaa3a), [s * 0.03, 0.09 + i * 0.01, 0], [0, 0, s * 0.6], [1, 0.3, 0.6]); }
  }, 18, 10),
  ACH_COOK: A((g) => {
    const p = group(g, [0, 0, 0], [0, -0.3, 0]);
    part(p, lathe([[0, 0], [0.26, 0], [0.3, 0.07], [0.31, 0.08], [0.29, 0.08], [0.25, 0.02], [0, 0.02]], 40), mat('dark', 0x2a2a2e), [-0.1, 0, 0]);
    grip(p, [0.36, 0.06, 0], [0, 0, -PI / 2 + 0.15], 0.34, 0.03, mat('wood', 0x5a3018), 3, mat('chrome'));
    part(p, ball(0.17, 28, 10), mat('enamel', 0xfaf6ee), [-0.1, 0.025, 0], [0, 0, 0], [1, 0.12, 0.9]);
    for (let i = 0; i < 5; i++) part(p, ball(0.04, 8, 6), mat('enamel', 0xfaf6ee), [-0.1 + Math.cos(i * 1.3) * 0.17, 0.025, Math.sin(i * 1.3) * 0.15], [0, 0, 0], [1, 0.12, 1]);
    part(p, ball(0.075, 24, 14), mat('enamel', 0xffb020), [-0.08, 0.04, 0.02], [0, 0, 0], [1, 0.6, 1]);
    part(p, ball(0.03, 10, 8), mat('glow', 0xffffff), [-0.1, 0.07, 0.04], [0, 0, 0], [1, 0.3, 0.6]);
    smoke(g, [-0.1, 0.18, 0], 4, 0.045, 0xf0ece8);
  }, 22, 30),
  ACH_COOK_10: A((g) => {
    const s = group(g, [0, -0.1, 0]);
    part(s, lathe([[0, -0.24], [0.28, -0.24], [0.3, -0.22], [0.3, 0.18], [0.32, 0.2], [0.3, 0.2], [0.28, 0.19]], 40), mat('steel', 0xc8ccd0));
    for (const x of [-0.33, 0.33]) part(s, tor(0.05, 0.016, 16, 6, PI), mat('steel', 0xa8b0b4), [x, 0.1, 0], [0, 0, x > 0 ? -PI / 2 : PI / 2]);
    part(s, cyl(0.28, 0.28, 0.02, 40), mat('enamel', 0xd8901e), [0, 0.12, 0]);
    for (let i = 0; i < 5; i++) part(s, ball(0.04, 10, 8), mat('enamel', [0xe8601e, 0x4a9a3a, 0xf0e0b0][i % 3]), [Math.sin(i * 2.4) * 0.15, 0.13, Math.cos(i * 2.4) * 0.15], [0, 0, 0], [1, 0.4, 1]);
    const l = group(s, [0.08, 0.2, 0.06], [0.2, 0, -0.5]); part(l, cyl(0.016, 0.016, 0.5, 10), mat('chrome'), [0, 0.2, 0]); part(l, new THREE.SphereGeometry(0.06, 16, 8, 0, PI * 2, PI / 2, PI / 2), mat('chrome'), [0, -0.04, 0]);
    smoke(g, [-0.08, 0.2, 0], 6, 0.06, 0xf4f0ec); smoke(g, [0.1, 0.22, -0.05], 4, 0.05, 0xf4f0ec);
    part(s, cyl(0.2, 0.22, 0.06, 24), mat('dark', 0x1a1a1a), [0, -0.28, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; part(s, lathe([[0.015, 0], [0.0, 0.07]], 8), mat('glow', 0x4a8aff), [Math.cos(a) * 0.17, -0.27, Math.sin(a) * 0.17]); }
  }, 18, 14),
  ACH_CRAFT_50: A((g) => {
    const a = group(g, [0, -0.1, 0], [0, -0.3, 0]);
    const ir = mat('dark', 0x3a3e44);
    part(a, slab([[-0.36, 0], [0.18, 0], [0.24, -0.04], [0.34, -0.02], [0.52, 0.06], [0.2, 0.08], [0.2, 0.12], [-0.36, 0.12]], 0.2, 0.012), ir, [0, 0.06, 0]);
    part(a, slab([[-0.2, -0.06], [0.1, -0.06], [0.14, -0.2], [0.24, -0.26], [-0.32, -0.26], [-0.24, -0.2]], 0.16, 0.01), ir, [0, 0.06, 0]);
    part(a, box(0.5, 0.06, 0.3, 0.01), ir, [-0.04, -0.23, 0]);
    part(a, box(0.36, 0.006, 0.18, 0.001), mat('steel', 0x8a9298), [-0.08, 0.183, 0]);
    const iron = group(a, [-0.06, 0.21, 0.0], [0, 0.4, 0]);
    part(iron, box(0.34, 0.04, 0.06, 0.01), mat('glow', 0xff6a1a)); part(iron, box(0.2, 0.042, 0.04, 0.008), mat('glow', 0xffc040), [0.0, 0.002, 0]);
    part(iron, cyl(0.012, 0.012, 0.3, 8), mat('dark', 0x2a2a2a), [-0.3, 0.0, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 12; i++) spark(g, [-0.04, 0.16, 0.02], [Math.sin(i * 0.53) * 1.2, 0.4 + Math.abs(Math.cos(i * 0.53)), 0.3], 0.1 + (i % 3) * 0.05, i % 2 ? 0xffe070 : 0xff9030);
    const hm = group(g, [0.22, 0.32, 0.05], [0, 0, 0.9]); part(hm, cyl(0.016, 0.016, 0.34, 10), mat('wood', 0xc89a62), [0, -0.1, 0]); part(hm, box(0.14, 0.06, 0.06, 0.01), mat('steel', 0x7a8088), [0, 0.08, 0]);
  }, 20, 12),
  ACH_RECIPE: A((g) => {
    const b = group(g, [0, -0.3, 0], [0, 0, 0.12], 1.9);
    part(b, lathe([[0, 0], [0.05, 0], [0.05, 0.08], [0.055, 0.1], [0, 0.1]], 20), mat('brass'));
    for (let i = 0; i < 4; i++) part(b, tor(0.052, 0.006, 20, 5), mat('brass', 0xb88a30), [0, 0.015 + i * 0.018, 0], [PI / 2, 0, 0]);
    part(b, cyl(0.02, 0.02, 0.012, 12), mat('dark', 0x111111), [0, -0.004, 0]);
    part(b, lathe([[0.045, 0.1], [0.06, 0.14], [0.11, 0.22], [0.12, 0.3], [0.09, 0.37], [0, 0.39]], 32), new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xffd870, emissiveIntensity: 0.9, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.BackSide }));
    part(b, ball(0.07, 20, 14), mat('glow', 0xfff8e0), [0, 0.26, 0]);
    for (const x of [-0.025, 0.025]) part(b, cyl(0.003, 0.003, 0.14, 6), mat('copper'), [x, 0.17, 0]);
    part(b, pipe(Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [-0.025 + t * 0.05, 0.24 + Math.sin(t * PI * 8) * 0.012, Math.cos(t * PI * 8) * 0.012] as V3; }), 0.004, 60, 4), mat('glow', 0xffffff));
    part(b, box(0.012, 0.1, 0.004, 0.003), mat('glow', 0xffffff), [-0.07, 0.29, 0.08], [0, 0, 0.35]);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; part(g, box(0.022, 0.1 + (i % 2) * 0.05, 0.006, 0.002), mat('glow', 0xfff0a0), [Math.cos(a) * 0.48, 0.2 + Math.sin(a) * 0.44, 0], [0, 0, a - PI / 2]); }
  }, 14, -4),
  ACH_BLUEPRINT: A((g) => {
    const r = group(g, [0, 0, 0], [0, -0.35, 0.1]);
    const bp = new THREE.MeshStandardMaterial({ map: blueprint(), roughness: 0.85, side: THREE.DoubleSide });
    part(r, cyl(0.1, 0.1, 0.6, 32, true), bp, [-0.18, 0.18, 0], [0, 0, PI / 2]);
    part(r, cyl(0.1, 0.1, 0.004, 32), mat('paper', 0x2a5a9a), [-0.48, 0.18, 0], [0, 0, PI / 2]); for (let k = 1; k < 5; k++) part(r, tor(k * 0.02, 0.003, 24, 3), mat('paper', 0xc8dcf0), [-0.483, 0.18, 0], [0, PI / 2, 0]);
    const sh = new THREE.PlaneGeometry(0.6, 0.5, 1, 6); const p = sh.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(Math.max(0, (p.getY(i) - 0.1) / 0.15), 2) * 0.06); sh.computeVertexNormals();
    part(r, sh, bp, [-0.18, -0.1, 0.09], [-0.3, 0, 0]);
    part(r, cyl(0.016, 0.016, 0.3, 8), mat('enamel', 0xe8b52a), [0.2, -0.2, 0.18], [0, 0, 1.2]);
    const tp = group(r, [0.26, 0.05, 0.12], [0.3, 0, 0]); part(tp, cyl(0.09, 0.09, 0.05, 24), mat('enamel', 0xe8b52a), [0, 0, 0], [PI / 2, 0, 0]); part(tp, cyl(0.03, 0.03, 0.054, 16), mat('chrome'), [0, 0, 0], [PI / 2, 0, 0]); part(tp, box(0.2, 0.024, 0.002, 0.001), mat('enamel', 0xf0e060), [0.12, -0.08, 0.0]);
  }, 14, 20),
  ACH_DISASSEMBLE: A((g) => {
    const e = group(g, [0, 0, 0], [0, -0.4, 0]);
    part(e, box(0.46, 0.28, 0.16, 0.03), mat('wood', 0x7a4a24), [0, -0.16, -0.06]);
    part(e, box(0.44, 0.26, 0.02, 0.02), mat('enamel', 0xe8dcc0), [0, -0.12, 0.12], [-0.2, 0, 0]);
    part(e, cyl(0.07, 0.07, 0.02, 24), mat('cloth', 0x3a2a1e), [-0.1, -0.12, 0.14], [PI / 2 - 0.2, 0, 0]);
    dial(e, [0.12, -0.12, 0.14], 0.05, 1, { face: 0xf0e6c8 });
    part(e, box(0.38, 0.2, 0.02, 0.01), mat('paint', 0x2a6a3a), [0, 0.2, 0.0]);
    for (let i = 0; i < 4; i++) part(e, lathe([[0.02, 0], [0.026, 0.04], [0.02, 0.08], [0.008, 0.1]], 12), mat('glass', 0xffd8a0), [-0.12 + i * 0.08, 0.22, 0.02], [PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) part(e, ball(0.012, 8, 6), mat('glow', 0xffa040), [-0.12 + i * 0.08, 0.22, 0.06]);
    part(e, cyl(0.035, 0.035, 0.05, 16), mat('enamel', 0x2a6ab8), [0.14, 0.18, 0.04], [PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) screw(e, [-0.3 + (i % 3) * 0.3, 0.42 + Math.floor(i / 3) * 0.06, 0.05 + (i % 2) * 0.05], 0.02, i, mat('chrome'));
    const sd = group(g, [0.3, 0.2, 0.15], [0.3, 0, -0.7]); grip(sd, [0, 0, 0], [0, 0, 0], 0.16, 0.03, mat('enamel', 0xc8301e), 3, mat('dark')); part(sd, cyl(0.008, 0.008, 0.22, 8), mat('chrome'), [0, 0.18, 0]); part(sd, box(0.024, 0.02, 0.004, 0.001), mat('chrome'), [0, 0.3, 0]);
    for (let i = 0; i < 4; i++) part(g, box(0.006, 0.06, 0.006, 0.001), mat('glow', 0xffffff), [-0.35 + i * 0.06, 0.32 + (i % 2) * 0.05, 0], [0, 0, 0.4 - i * 0.25]);
  }, 22, 4),
};

export const CRAFT: Record<string, AchModel> = {
  ...C,
  ACH_FIRST_CRAFT: { build: hammer, view: { yaw: 22, pitch: -14, fov: 30 } },
};
