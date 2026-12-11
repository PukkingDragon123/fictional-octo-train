// Achievement models, the bench (craft): each one modelled for its icon (kit.ts), never the game's item meshes.
import * as THREE from 'three';
import { type AchModel, mat, part, group, box, cyl, tor, lathe, pipe, slab, rivets, nut, spark } from './kit';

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

export const CRAFT: Record<string, AchModel> = {
  ACH_FIRST_CRAFT: { build: hammer, view: { yaw: 22, pitch: -14, fov: 30 } },
};
