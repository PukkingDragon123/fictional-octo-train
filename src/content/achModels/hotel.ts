// Achievement models, the Halcyon (the hotel's rites): each one modelled for its icon (kit.ts).
import * as THREE from 'three';
import { type AchModel, mat, part, group, cyl, tor, lathe, slab, circle, rivets } from './kit';

const PI = Math.PI;

/** CHECKED IN: the Halcyon's room key: a long brass key with a pierced bow, on a split ring with its heavy
 *  enamel fob (a brass crescent and three stars inlaid, chips in the enamel) and a silk tassel */
function roomKey(): THREE.Object3D {
  const root = new THREE.Group();
  const brass = mat('brass'), old = mat('brass', 0xc8984a);
  // the key, leaning
  const k = group(root, [0.06, 0.05, 0.03], [0.1, 0.25, 0.62]);
  const bowHoles = [circle(0.034, 16, -0.052, 0), circle(0.034, 16, 0.052, 0), circle(0.034, 16, 0, -0.052), circle(0.034, 16, 0, 0.052)];
  part(k, slab(circle(0.118, 40), 0.024, 0.006, bowHoles.map((h) => h.slice().reverse())), brass, [0, 0.62, 0]);
  part(k, tor(0.118, 0.014, 48, 8), old, [0, 0.62, 0]);
  part(k, cyl(0.016, 0.016, 0.03, 16), old, [0, 0.62, 0], [PI / 2, 0, 0]);
  part(k, lathe([[0, 0.43], [0.022, 0.43], [0.03, 0.45], [0.022, 0.47], [0.03, 0.49], [0.022, 0.505], [0.016, 0.51], [0, 0.51]], 24), old);
  part(k, cyl(0.016, 0.016, 0.5, 20), brass, [0, 0.18, 0]);
  part(k, lathe([[0, 0.17], [0.022, 0.17], [0.024, 0.19], [0.022, 0.21], [0, 0.21]], 24), old);
  part(k, cyl(0.018, 0.018, 0.02, 16), old, [0, -0.07, 0]);
  const bit: [number, number][] = [[0, 0.0], [0.13, 0.0], [0.13, -0.03], [0.1, -0.03], [0.1, -0.05], [0.13, -0.05], [0.13, -0.085], [0.07, -0.085], [0.07, -0.06], [0.045, -0.06], [0.045, -0.085], [0.0, -0.085]];
  part(k, slab(bit, 0.026, 0.004), brass, [0.006, -0.0, 0]);
  // the split ring through the bow
  const ringP: [number, number, number] = [0, 0.75, 0];
  part(k, tor(0.06, 0.008, 40, 8), mat('steel', 0xc8ccd0), ringP, [0, PI / 2, 0]);
  // the fob, hanging off the ring
  const f = group(k, [0, 0.8, 0], [0, -0.35, -0.95]);
  const out: [number, number][] = [];
  for (let i = 0; i <= 20; i++) { const a = PI * (i / 20); out.push([Math.cos(a) * 0.12, 0.02 + Math.sin(a) * 0.12]); }
  out.push([-0.1, -0.2], [-0.04, -0.4], [0, -0.43], [0.04, -0.4], [0.1, -0.2]);
  const inner: [number, number][] = out.map(([x, y]) => [x * 0.84, y * 0.86 + 0.0]);
  // the order the fob's points run (the rim's hole runs the other way)
  const holeTop = circle(0.022, 16, 0, 0.085);
  const fob = group(f, [0, -0.15, 0]);
  part(fob, slab(inner, 0.05, 0.008, [holeTop.slice().reverse()]), mat('enamel', 0x8a1a2e));
  part(fob, slab(out, 0.056, 0.008, [inner.slice().reverse()]), brass);
  part(fob, tor(0.024, 0.006, 24, 6), old, [0, 0.085, 0.024]);
  part(fob, tor(0.024, 0.006, 24, 6), old, [0, 0.085, -0.024]);
  // the crescent and the stars inlaid
  const cres: [number, number][] = [];
  for (let i = 0; i <= 20; i++) { const a = -2.4 + (i / 20) * 4.8; cres.push([Math.cos(a) * 0.065, Math.sin(a) * 0.065]); }
  for (let i = 20; i >= 0; i--) { const a = -2.0 + (i / 20) * 4.0; cres.push([0.03 + Math.cos(a) * 0.05, Math.sin(a) * 0.052]); }
  part(fob, slab(cres, 0.012, 0.003), mat('brass', 0xf0c868), [-0.005, -0.06, 0.028], [0, 0, 0.5]);
  const star = (n: number, r0: number, r1: number) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * PI * 2 + PI / 2; const r = i % 2 ? r1 : r0; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; });
  for (const [x, y, s] of [[0.045, -0.02, 1], [0.06, -0.12, 0.7], [-0.03, -0.2, 0.85]] as [number, number, number][]) part(fob, slab(star(5, 0.022 * s, 0.009 * s), 0.01, 0.002), mat('brass', 0xf0d080), [x, y, 0.028]);
  rivets(fob, [[0, -0.33, 0.026]], 0.008, old, [PI / 2, 0, 0]);
  // the tassel off the fob's point
  const t = group(fob, [0, -0.43, 0]);
  part(t, lathe([[0, 0], [0.012, 0], [0.026, -0.03], [0.03, -0.06], [0.018, -0.07], [0, -0.07]], 20), old);
  part(t, tor(0.028, 0.006, 20, 6), mat('cloth', 0xd8b040), [0, -0.062, 0], [PI / 2, 0, 0]);
  const silk = mat('cloth', 0xa8202a);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2, r = 0.012 + (i % 3) * 0.006, l = 0.14 + ((i * 7) % 5) * 0.012;
    part(t, cyl(0.0045, 0.003, l, 6), silk, [Math.cos(a) * r, -0.07 - l / 2, Math.sin(a) * r], [Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12]);
  }
  return root;
}

export const HOTEL: Record<string, AchModel> = {
  ACH_HOTEL_CHECKIN: { build: roomKey, view: { yaw: 16, pitch: -10, fov: 30 } },
};
