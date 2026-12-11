// Achievement models, the Halcyon (the hotel's rites): each one modelled for its icon (kit.ts).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, pipe, rivets, spark } from './kit';
import { A, gold, smoke, waves, jewel } from './parts';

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
  const f = group(k, [0, 0.8, 0], [0, 0.3, -0.95]);
  const out: [number, number][] = [];
  for (let i = 0; i <= 20; i++) { const a = PI * (i / 20); out.push([Math.cos(a) * 0.12, 0.02 + Math.sin(a) * 0.12]); }
  out.push([-0.1, -0.2], [-0.04, -0.4], [0, -0.43], [0.04, -0.4], [0.1, -0.2]);
  const inner: [number, number][] = out.map(([x, y]) => [x * 0.84, y * 0.86 + 0.0]);
  // the order the fob's points run (the rim's hole runs the other way)
  const holeTop = circle(0.022, 16, 0, 0.085);
  const fob = group(f, [0, -0.15, 0]);
  part(fob, slab(inner, 0.05, 0.008, [holeTop.slice().reverse()]), mat('enamel', 0x5a0a1e));
  part(fob, slab(out, 0.056, 0.008, [inner.slice().reverse()]), brass);
  part(fob, tor(0.024, 0.006, 24, 6), old, [0, 0.085, 0.024]);
  part(fob, tor(0.024, 0.006, 24, 6), old, [0, 0.085, -0.024]);
  // the crescent and the stars inlaid
  const cres: [number, number][] = [];
  for (let i = 0; i <= 24; i++) { const a = 0.6 + (i / 24) * (PI * 2 - 1.2); cres.push([Math.cos(a) * 0.09, Math.sin(a) * 0.09]); }
  for (let i = 24; i >= 0; i--) { const a = 1.05 + (i / 24) * (PI * 2 - 2.1); cres.push([0.04 + Math.cos(a) * 0.062, Math.sin(a) * 0.062]); }
  part(fob, slab(cres, 0.03, 0.006), mat('brass', 0xffd870), [-0.01, -0.07, 0.03], [0, 0, 0.45]);
  const star = (n: number, r0: number, r1: number) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * PI * 2 + PI / 2; const r = i % 2 ? r1 : r0; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; });
  for (const [x, y, s] of [[0.05, 0.0, 1], [0.0, -0.24, 1.1]] as [number, number, number][]) part(fob, slab(star(5, 0.042 * s, 0.018 * s), 0.026, 0.005), mat('brass', 0xffe080), [x, y, 0.03]);
  rivets(fob, [[0, -0.34, 0.026]], 0.008, old, [PI / 2, 0, 0]);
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

const H = {
  ACH_HOTEL_NIGHT: A((g) => {
    const p = group(g, [0, -0.06, 0], [0, -0.3, 0]);
    const geo = new THREE.BoxGeometry(0.8, 0.26, 0.52, 32, 6, 20); const ps = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ps.count; i++) { const x = ps.getX(i) / 0.4, y = ps.getY(i) / 0.13, z = ps.getZ(i) / 0.26; const puff = (1 - Math.pow(Math.abs(x), 4)) * (1 - Math.pow(Math.abs(z), 4)); const xs = 1 - 0.1 * (1 - Math.abs(z)) * Math.abs(y), zs = 1 - 0.14 * (1 - Math.abs(x)) * Math.abs(y); ps.setXYZ(i, x * 0.4 * xs, y * 0.13 * (0.15 + 0.85 * puff), z * 0.26 * zs); }
    geo.computeVertexNormals();
    part(p, geo, mat('cloth', 0xf4f0e8));
    part(p, tor(0.32, 0.008, 48, 4), mat('cloth', 0xd8b860), [0, 0.0, 0], [PI / 2, 0, 0], [1.42, 0.92, 1]);
    const m = group(p, [0.04, 0.16, 0.06], [0.12, 0.5, 0], 1.7);
    part(m, box(0.16, 0.035, 0.11, 0.012), mat('paper', 0xe8eef0));
    part(m, box(0.162, 0.036, 0.04, 0.004), mat('enamel', 0x2a8a5a));
    for (const s of [-1, 1]) part(m, slab([[0, -0.03], [0.05, -0.045], [0.04, 0], [0.05, 0.045], [0, 0.03]], 0.012, 0.002), mat('paper', 0xd8e4e8), [s * 0.08, 0, 0], [PI / 2, s > 0 ? 0 : PI, 0]);
    part(m, slab(circle(0.03, 20), 0.004, 0.001), gold(), [0, 0.02, 0], [-PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) part(g, slab([[0, 0], [0.03, 0.06], [-0.03, 0.06]], 0.006, 0.002), mat('glow', 0xfff0a8), [0.3 + i * 0.05, 0.25 + i * 0.07, 0], [0, 0, i * 0.5]);
  }, 22, 22),
  ACH_HOTEL_NIGHTS: A((g) => {
    const br = gold();
    part(g, box(0.6, 0.04, 0.34, 0.01), mat('cloth', 0x8a1a24), [0, -0.36, 0]);
    part(g, box(0.62, 0.03, 0.36, 0.008), br, [0, -0.39, 0]);
    for (const x of [-0.27, 0.27]) { part(g, cyl(0.018, 0.018, 0.82, 12), br, [x, 0.05, -0.14]); }
    part(g, pipe([[-0.27, 0.46, -0.14], [-0.2, 0.6, -0.14], [0.2, 0.6, -0.14], [0.27, 0.46, -0.14]], 0.02, 30, 8), br);
    for (const x of [-0.22, 0.22]) for (const z of [-0.14, 0.14]) { part(g, cyl(0.06, 0.06, 0.03, 18), mat('rubber'), [x, -0.45, z], [PI / 2, 0, 0]); part(g, cyl(0.02, 0.02, 0.035, 10), br, [x, -0.45, z], [PI / 2, 0, 0]); }
    const cases: [V3, V3, V3, number][] = [[[-0.08, -0.2, 0.0], [0.38, 0.26, 0.2], [0, 0.1, 0], 0x6a3418], [[0.14, -0.04, 0.02], [0.24, 0.34, 0.16], [0, -0.1, 0.0], 0x2a4a6a], [[-0.1, 0.12, 0.0], [0.3, 0.2, 0.18], [0, 0.2, 0.05], 0x7a2a2a], [[0.1, 0.26, 0.04], [0.2, 0.12, 0.14], [0, -0.3, -0.06], 0x3a5a3a]];
    for (const [p, s, r, c] of cases) { const cg = group(g, p, r); part(cg, box(s[0], s[1], s[2], 0.025), mat('cloth', c)); part(cg, box(s[0] + 0.01, 0.02, s[2] + 0.01, 0.006), mat('dark', 0x2a1a10)); for (const x of [-s[0] * 0.35, s[0] * 0.35]) part(cg, box(0.03, s[1] + 0.005, s[2] + 0.005, 0.006), mat('cloth', 0x3a2414), [x, 0, 0]); part(cg, tor(0.04, 0.01, 12, 5, PI), mat('dark', 0x2a1a10), [0, s[1] / 2, 0]); part(cg, box(0.04, 0.03, 0.004, 0.002), br, [0, s[1] * 0.25, s[2] / 2 + 0.002]); }
  }, 20, 6),
  ACH_HOTEL_ERRAND: A((g) => {
    const br = gold();
    part(g, cyl(0.3, 0.32, 0.06, 40), mat('wood', 0x3a2414), [0, -0.3, 0]);
    part(g, tor(0.3, 0.012, 40, 6), br, [0, -0.27, 0], [PI / 2, 0, 0]);
    part(g, new THREE.SphereGeometry(0.26, 40, 20, 0, PI * 2, 0, PI / 2), br, [0, -0.27, 0]);
    part(g, tor(0.26, 0.014, 40, 8), br, [0, -0.27, 0], [PI / 2, 0, 0]);
    part(g, cyl(0.022, 0.022, 0.08, 12), mat('chrome'), [0, 0.02, 0]); part(g, ball(0.04, 14, 10), mat('chrome'), [0, 0.08, 0], [0, 0, 0], [1, 0.5, 1]);
    part(g, ball(0.2, 24, 8), mat('glow', 0xffffff), [-0.09, -0.08, 0.14], [0.5, 0, 0.5], [0.4, 0.04, 0.15]);
    waves(g, [0, 0.0, 0], 0.0, 3, 0.34, 0.08); waves(g, [0, 0.0, 0], PI, 3, 0.34, 0.08);
  }, 18, 14),
  ACH_HOTEL_EATEN: A((g) => {
    const ch = mat('chrome');
    part(g, cyl(0.38, 0.32, 0.03, 48), mat('enamel', 0xf4f0e8), [0, -0.38, 0]); part(g, tor(0.36, 0.012, 48, 6), gold(), [0, -0.365, 0], [PI / 2, 0, 0]);
    part(g, cyl(0.26, 0.26, 0.01, 40), mat('glow', 0x8a0a10), [0, -0.36, 0]);
    part(g, cyl(0.17, 0.17, 0.012, 32), mat('glow', 0x1a0204), [0, -0.354, 0]);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; part(g, lathe([[0.025, 0], [0.012, 0.05], [0, 0.08]], 8), mat('bone', 0xf4ecd8), [Math.cos(a) * 0.21, -0.36, Math.sin(a) * 0.21], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); }
    const c = group(g, [-0.18, -0.08, -0.1], [0.2, 0, 0.75]);
    part(c, new THREE.SphereGeometry(0.3, 40, 20, 0, PI * 2, 0, PI / 2), ch, [0, 0, 0], [0, 0, 0], [1, 0.85, 1]);
    part(c, tor(0.3, 0.012, 40, 6), ch, [0, 0, 0], [PI / 2, 0, 0]); part(c, ball(0.04, 14, 10), gold(), [0, 0.27, 0]); part(c, cyl(0.016, 0.016, 0.04, 10), gold(), [0, 0.24, 0]);
    smoke(g, [0.05, -0.28, 0.0], 5, 0.05, 0xc83a3a);
    for (let i = 0; i < 5; i++) spark(g, [Math.sin(i * 1.4) * 0.15, -0.3, Math.cos(i * 1.4) * 0.15], [Math.sin(i * 1.4) * 0.3, 1, 0], 0.1, 0xff5a3a);
  }, 18, 24),
};

export const HOTEL: Record<string, AchModel> = {
  ...H,
  ACH_HOTEL_CHECKIN: { build: roomKey, view: { yaw: 16, pitch: -10, fov: 30 } },
};
