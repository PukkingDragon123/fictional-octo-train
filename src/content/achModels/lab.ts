// Achievement models, the lab: each one modelled for its icon from the kit (kit.ts, parts.ts), never the hub meshes.
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, helix, pipe, rivets, screw, nut, spark, arc } from './kit';
import { PI, A, gold, tmat, stripes, sheet, blueprint, screen, smoke, chain, dial, coin, book, leaf, bulb, tag, grip, jar, waves, jewel, band, glassB, fluidB, glints } from './parts';

/** a gear in the xy plane (teeth on the rim, a hub hole) */
function gear(r: number, teeth: number, depth: number, hole = r * 0.3): THREE.BufferGeometry {
  const pts: [number, number][] = [];
  for (let i = 0; i < teeth * 4; i++) { const a = (i / (teeth * 4)) * PI * 2; const rr = i % 4 < 2 ? r : r * 0.84; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return slab(pts, depth, depth * 0.15, [circle(hole, 20).reverse()], 2);
}
/** a five-point star outline */
const star = (R: number, r: number, n = 5): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + (i / (n * 2)) * PI * 2; const q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });

export const LAB: Record<string, AchModel> = {
  ACH_CUSTODY: A((g) => {
    const b = group(g, [0, 0, 0], [0, -0.35, 0]);
    part(b, box(0.62, 0.42, 0.16, 0.03), mat('cloth', 0x4a2a18));
    part(b, box(0.64, 0.02, 0.17, 0.004), mat('dark', 0x2a1a10), [0, 0.06, 0]);
    for (const x of [-0.2, 0.2]) { part(b, box(0.07, 0.05, 0.03, 0.008), gold(), [x, 0.07, 0.085]); part(b, cyl(0.008, 0.008, 0.02, 8), mat('dark', 0x1a1a1a), [x, 0.07, 0.1], [PI / 2, 0, 0]); }
    part(b, tor(0.08, 0.018, 24, 8, PI), mat('cloth', 0x2a1a10), [0, 0.21, 0]); for (const x of [-0.08, 0.08]) part(b, box(0.04, 0.03, 0.05, 0.008), gold(), [x, 0.215, 0]);
    for (const [x, y] of [[-0.29, -0.19], [0.29, -0.19], [-0.29, 0.19], [0.29, 0.19]] as [number, number][]) part(b, box(0.05, 0.05, 0.17, 0.01), gold(), [x, y, 0]);
    const ch = mat('chrome');
    part(b, tor(0.07, 0.014, 28, 8), ch, [0, 0.29, 0], [0, PI / 2, 0]); part(b, box(0.03, 0.04, 0.03, 0.006), ch, [0, 0.36, 0]);
    chain(g, [[0.0, 0.33, 0.0], [0.18, 0.42, 0.06], [0.34, 0.38, 0.1]], 0.035, ch);
    const cf = group(g, [0.42, 0.32, 0.12], [0.3, 0.5, 0.4]); part(cf, tor(0.08, 0.016, 28, 8), ch); part(cf, box(0.05, 0.05, 0.04, 0.008), ch, [0.08, 0, 0]);
    part(b, box(0.16, 0.1, 0.004, 0.002), mat('paper', 0xf0e6c8), [-0.12, -0.08, 0.082]); part(b, box(0.14, 0.02, 0.005, 0.001), mat('enamel', 0xc8301e), [-0.12, -0.05, 0.083]);
  }, 14, -6),
  ACH_CLONE_REVIVE: A((g) => {
    part(g, cyl(0.26, 0.28, 0.12, 36), mat('steel', 0x8a9296), [0, -0.46, 0]); part(g, cyl(0.26, 0.24, 0.1, 36), mat('steel', 0x8a9296), [0, 0.46, 0]);
    for (const y of [-0.4, 0.4]) part(g, tor(0.24, 0.02, 36, 6), mat('brass'), [0, y, 0], [PI / 2, 0, 0]);
    part(g, new THREE.CylinderGeometry(0.23, 0.23, 0.8, 36, 1, true, PI * 0.25, PI * 1.5), glassB());
    part(g, new THREE.CylinderGeometry(0.22, 0.22, 0.4, 32, 1, false, PI * 0.25, PI * 1.5), fluidB(0x48dc70), [0, -0.2, 0]);
    const d = group(g, [Math.sin(PI * 0.25) * 0.24, 0, Math.cos(PI * 0.25) * 0.24], [0, PI * 0.25 + 1.2, 0]);
    part(d, new THREE.CylinderGeometry(0.24, 0.24, 0.78, 20, 1, true, -0.8, 1.6), glassB(), [-0.24, 0, 0]);
    for (const y of [-0.39, 0.39]) part(d, box(0.32, 0.03, 0.03, 0.008), mat('brass'), [0.0, y, 0.15]);
    part(d, box(0.03, 0.2, 0.04, 0.01), mat('chrome'), [0.18, 0, 0.12]);
    for (let i = 0; i < 6; i++) part(g, ball(0.02 + (i % 3) * 0.01, 10, 8), mat('glow', 0xb8ffc8), [Math.sin(i * 2.1) * 0.1, -0.3 + i * 0.05, Math.cos(i * 1.3) * 0.08]);
    for (let i = 0; i < 5; i++) part(g, ball(0.03 - i * 0.004, 10, 8), mat('glow', 0x7af09a), [0.26 + i * 0.05, -0.47, 0.18 + i * 0.03], [0, 0, 0], [1.6, 0.3, 1.2]);
    smoke(g, [0.12, 0.35, 0.22], 4, 0.05, 0xd8ffe0);
    for (let i = 0; i < 3; i++) part(g, pipe([[-0.22, 0.5, 0], [-0.36, 0.6 - i * 0.1, -0.1], [-0.4, 0.2 - i * 0.1, -0.15]], 0.014, 20, 6), mat('rubber', [0x2a8a3a, 0x1a1a1a, 0xc8301e][i]));
  }, 30, 8),
  ACH_LAB_FIRST: A((g) => {
    const v = group(g, [0, 0, 0], [0, -0.4, 0]);
    const bl = mat('paint', 0x2a5a8a);
    part(v, box(0.5, 0.06, 0.26, 0.015), bl, [0, -0.25, 0]);
    part(v, box(0.18, 0.28, 0.22, 0.03), bl, [-0.12, -0.08, 0]); part(v, box(0.16, 0.26, 0.2, 0.03), bl, [0.17, -0.09, 0]);
    for (const x of [-0.03, 0.07]) part(v, box(0.02, 0.12, 0.24, 0.004), mat('steel', 0x6a7074), [x, 0.08, 0]);
    for (const x of [-0.03, 0.07]) for (let i = 0; i < 5; i++) part(v, box(0.022, 0.006, 0.24, 0.001), mat('dark', 0x222222), [x, 0.03 + i * 0.022, 0]);
    part(v, cyl(0.025, 0.025, 0.4, 14), mat('chrome'), [0.3, -0.06, 0], [0, 0, PI / 2]);
    part(v, cyl(0.014, 0.014, 0.3, 10), mat('chrome'), [0.5, -0.06, 0], [PI / 2, 0, 0]); for (const z of [-0.15, 0.15]) part(v, ball(0.025, 12, 8), mat('chrome'), [0.5, -0.06, z]);
    part(v, box(0.2, 0.12, 0.08, 0.02), mat('wood', 0xc89a62), [0.02, 0.16, 0], [0, 0, 0.1]);
    rivets(v, [[-0.12, -0.1, 0.112], [0.17, -0.1, 0.102]], 0.016);
    for (const x of [-0.2, 0.2]) nut(v, [x, -0.21, 0.08], 0.02);
  }, 18, 14),
  ACH_LAB_ARCHIVE: A((g) => {
    const c = group(g, [0, 0, 0], [0, -0.4, 0]);
    const gr = mat('paint', 0x6a7a6a);
    part(c, box(0.42, 0.86, 0.4, 0.02), gr);
    for (let i = 0; i < 4; i++) { const y = 0.3 - i * 0.2; if (i === 1) continue; part(c, box(0.38, 0.18, 0.02, 0.006), gr, [0, y, 0.205]); part(c, box(0.14, 0.03, 0.03, 0.01), mat('chrome'), [0, y + 0.04, 0.22]); part(c, box(0.08, 0.04, 0.004, 0.001), mat('paper', 0xf0e6c8), [0, y - 0.03, 0.217]); }
    const dr = group(c, [0, 0.1, 0.34]);
    part(dr, box(0.38, 0.18, 0.02, 0.006), gr, [0, 0, 0.14]); part(dr, box(0.14, 0.03, 0.03, 0.01), mat('chrome'), [0, 0.04, 0.16]);
    for (const x of [-0.18, 0.18]) part(dr, box(0.02, 0.14, 0.3, 0.004), gr, [x, -0.01, 0]);
    part(dr, box(0.36, 0.02, 0.3, 0.004), gr, [0, -0.08, 0]);
    for (let i = 0; i < 7; i++) { const f = group(dr, [0, 0.0, -0.11 + i * 0.035], [-0.15 + (i % 3) * 0.06, 0, 0]); part(f, box(0.32, 0.16, 0.008, 0.002), mat('paper', [0xe8c878, 0xd8b868, 0xf0d890][i % 3])); part(f, box(0.08, 0.03, 0.009, 0.002), mat('paper', [0xe8c878, 0xd8b868, 0xf0d890][i % 3]), [-0.1 + (i % 3) * 0.09, 0.09, 0]); }
    leaf(dr, [0.05, 0.12, 0.05], [-0.5, 0.2, 0.1], 0.16, 0.2, sheet(9), 0.003);
  }, 26, 10),
  ACH_LAB_LATTICE: A((g) => {
    const pts: THREE.Vector3[] = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) pts.push(new THREE.Vector3(x * 0.22, y * 0.22, z * 0.22));
    const rod = mat('brass', 0xc8a050);
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = pts[i].distanceTo(pts[j]); if (Math.abs(d - 0.22) > 0.01) continue; const m = pts[i].clone().add(pts[j]).multiplyScalar(0.5); const o = part(g, cyl(0.012, 0.012, 0.22, 8), rod, [m.x, m.y, m.z]); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pts[j].clone().sub(pts[i]).normalize()); }
    const cs = [0x48dc70, 0xe8b52a, 0x48dcf0];
    pts.forEach((q, i) => { const lit = (i * 7) % 4 === 0; part(g, ball(lit ? 0.05 : 0.04, 16, 12), lit ? mat('glow', cs[i % 3]) : mat('chrome'), [q.x, q.y, q.z]); });
    part(g, ball(0.08, 20, 14), mat('glow', 0xfff4c0), [0, 0, 0]);
  }, 30, 24),
  ACH_LAB_FRIDGE: A((g) => {
    const f = group(g, [0.06, 0, 0], [0, -0.2, 0]);
    const wh = mat('enamel', 0xe8ecec), inn = mat('enamel', 0xd0e4ec);
    part(f, box(0.42, 0.8, 0.03, 0.01), wh, [0, 0, -0.165]);
    for (const x of [-0.195, 0.195]) part(f, box(0.03, 0.8, 0.36, 0.01), wh, [x, 0, 0]);
    for (const y of [-0.385, 0.385]) part(f, box(0.42, 0.03, 0.36, 0.01), wh, [0, y, 0]);
    part(f, box(0.36, 0.74, 0.01, 0.002), inn, [0, 0, -0.148]);
    part(f, box(0.42, 0.08, 0.36, 0.01), mat('dark', 0x2a2e32), [0, -0.44, 0]);
    const cs = [0x48dc70, 0x6ac8f0, 0xe85a8a, 0xe8b52a];
    for (let i = 0; i < 3; i++) { part(f, box(0.36, 0.012, 0.3, 0.002), mat('chrome'), [0, -0.27 + i * 0.24, 0.0]); for (let k = 0; k < 3; k++) { const c = cs[(k + i) % 4]; jar(f, [-0.11 + k * 0.11, -0.264 + i * 0.24, 0.02], 0.042, 0.13, c, mat('brass')); part(f, ball(0.022, 10, 8), mat('glow', c), [-0.11 + k * 0.11, -0.2 + i * 0.24, 0.02]); } }
    part(f, box(0.3, 0.02, 0.02, 0.004), mat('glow', 0xe8f8ff), [0, 0.36, -0.12]);
    const d = group(f, [-0.21, 0, 0.18], [0, -2.0, 0]);
    part(d, box(0.42, 0.8, 0.05, 0.03), wh, [0.21, 0, 0.0]); part(d, box(0.36, 0.72, 0.02, 0.01), inn, [0.21, 0, -0.03]);
    for (let i = 0; i < 3; i++) part(d, box(0.34, 0.06, 0.06, 0.006), mat('enamel', 0xc0d8e4), [0.21, -0.22 + i * 0.22, -0.06]);
    part(d, box(0.02, 0.3, 0.04, 0.008), mat('chrome'), [0.38, 0.05, 0.05]);
    smoke(g, [0.0, -0.4, 0.3], 4, 0.05, 0xe8f4ff);
    for (let i = 0; i < 5; i++) part(f, slab([[0, 0], [0.03, 0.01], [0.0, 0.03]], 0.004, 0.001), mat('glow', 0xe8f8ff), [-0.15 + i * 0.07, 0.3 - (i % 2) * 0.5, 0.17], [0, 0, i]);
  }, 20, 6),
  ACH_LAB_TALENT: A((g) => {
    const r = group(g, [0, 0.08, 0]);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2 + k * 0.15; part(r, box(0.06, 0.12 - k * 0.02, 0.01, 0.003), mat('cloth', k ? 0xc8a030 : 0x2a6ab8), [Math.sin(a) * (0.22 - k * 0.05), Math.cos(a) * (0.22 - k * 0.05), -0.02 + k * 0.01], [0, 0, -a]); }
    part(r, cyl(0.15, 0.15, 0.03, 36), mat('cloth', 0xc8301e), [0, 0, 0.01], [PI / 2, 0, 0]);
    part(r, cyl(0.11, 0.11, 0.04, 36), gold(), [0, 0, 0.02], [PI / 2, 0, 0]);
    part(r, slab(star(0.08, 0.034), 0.02, 0.005), mat('brass', 0xfff0a0), [0, 0, 0.045]);
    for (const s of [-1, 1]) part(r, slab([[-0.04, 0], [0.04, 0], [0.05, -0.36], [0.0, -0.3], [-0.05, -0.36]], 0.008, 0.002), mat('cloth', s > 0 ? 0x2a6ab8 : 0xc8301e), [s * 0.06, -0.1, -0.03], [0, 0, s * 0.25]);
  }, 10, -4),
  ACH_LAB_PRINTER: A((g) => {
    const s = group(g, [0, 0, 0], [0.5, -0.55, 0]);
    for (const z of [-0.13, 0.13]) part(s, cyl(0.3, 0.3, 0.025, 40), mat('bakelite', 0x1a1a1c), [0, 0, z], [PI / 2, 0, 0]);
    part(s, cyl(0.08, 0.08, 0.28, 24, true), mat('bakelite', 0x1a1a1c), [0, 0, 0], [PI / 2, 0, 0]);
    for (let k = 0; k < 9; k++) part(s, tor(0.24, 0.016, 48, 6), mat('enamel', 0xff7a20), [0, 0, -0.11 + k * 0.0275]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + 0.4; part(s, cyl(0.04, 0.04, 0.03, 16, true), mat('dark', 0x000000), [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.14], [PI / 2, 0, 0]); }
    part(s, pipe([[0.24, 0.05, 0.08], [0.34, 0.0, 0.1], [0.38, -0.2, 0.12], [0.3, -0.38, 0.1]], 0.016, 30, 6), mat('enamel', 0xff7a20));
    leaf(s, [0, 0, 0.155], [0, 0, 0], 0.12, 0.08, 0xf0e6c8, 0.003);
  }, 14, -6),
  ACH_LAB_CLONE: A((g) => {
    const h = group(g, [0, 0, 0], [0, 0, 0.3]);
    const cs = [0xe8302a, 0x2a8ae8, 0x48dc70, 0xe8b52a];
    for (const ph of [0, PI]) { const p: V3[] = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * PI * 3 + ph; p.push([Math.cos(a) * 0.17, -0.4 + t * 0.8, Math.sin(a) * 0.17]); } part(h, pipe(p, 0.03, 120, 10), mat('enamel', ph ? 0x2a6ab8 : 0xc8301e)); }
    for (let i = 1; i < 12; i++) { const t = i / 12, a = t * PI * 3, y = -0.4 + t * 0.8; const o = part(h, cyl(0.014, 0.014, 0.32, 8), mat('enamel', cs[i % 4]), [0, y, 0], [0, -a, PI / 2]); void o; part(h, ball(0.03, 10, 8), mat('chrome'), [Math.cos(a) * 0.17, y, Math.sin(a) * 0.17]); part(h, ball(0.03, 10, 8), mat('chrome'), [-Math.cos(a) * 0.17, y, -Math.sin(a) * 0.17]); }
    part(g, cyl(0.2, 0.24, 0.06, 32), mat('wood', 0x5a3018), [0, -0.5, 0]); part(g, cyl(0.016, 0.016, 0.95, 10), mat('chrome'), [0, 0, 0]);
  }, 14, -4),
  ACH_LAB_ALL: A((g) => {
    const t = group(g, [0, 0, 0], [0, -0.35, 0]);
    const rd = mat('paint', 0xc8301e);
    part(t, box(0.6, 0.24, 0.3, 0.02), rd, [0, -0.12, 0]);
    for (const s of [-1, 1]) { const tr = group(t, [0, 0.02, s * 0.08], [s * 0.55, 0, 0]); part(tr, box(0.58, 0.06, 0.16, 0.01), rd, [0, 0.05, s * 0.06]); part(tr, box(0.56, 0.01, 0.14, 0.002), mat('dark', 0x2a1a18), [0, 0.081, s * 0.06]); }
    for (const x of [-0.28, 0.28]) part(t, box(0.02, 0.2, 0.03, 0.004), mat('chrome'), [x, 0.06, 0]);
    part(t, box(0.56, 0.02, 0.03, 0.006), mat('chrome'), [0, 0.18, 0]); part(t, box(0.2, 0.04, 0.04, 0.012), mat('rubber'), [0, 0.2, 0]);
    part(t, box(0.08, 0.04, 0.02, 0.006), mat('chrome'), [0, -0.05, 0.155]);
    const w = group(t, [-0.14, 0.13, 0.17], [0.4, 0, 0.3]); part(w, box(0.03, 0.26, 0.012, 0.004), mat('chrome')); part(w, tor(0.04, 0.012, 16, 6, PI * 1.5), mat('chrome'), [0, 0.15, 0], [0, 0, PI * 0.75]);
    const sd = group(t, [0.12, 0.14, 0.2], [0.3, 0, -0.4]); grip(sd, [0, 0, 0], [0, 0, 0], 0.12, 0.025, mat('enamel', 0xe8b52a), 3, mat('dark')); part(sd, cyl(0.008, 0.008, 0.16, 8), mat('chrome'), [0, 0.13, 0]);
    const hm = group(t, [0.04, 0.12, -0.22], [0, 0, 1.2]); part(hm, cyl(0.016, 0.016, 0.3, 10), mat('wood', 0xc89a62)); part(hm, box(0.12, 0.05, 0.05, 0.01), mat('dark', 0x3a3e42), [0, 0.16, 0]);
  }, 20, 22),
  ACH_RESEARCH: A((g) => {
    const m = group(g, [0, 0, 0], [0, -0.6, 0]);
    const bk = mat('enamel', 0x3a6a5a), ch = mat('chrome');
    part(m, box(0.36, 0.05, 0.3, 0.015), bk, [0, -0.45, 0]);
    part(m, pipe([[-0.1, -0.42, 0], [-0.14, -0.2, 0], [-0.1, 0.0, 0], [0.0, 0.1, 0]], 0.05, 30, 10), bk);
    part(m, box(0.22, 0.02, 0.2, 0.006), bk, [0.05, -0.18, 0]); for (const x of [-0.02, 0.12]) part(m, box(0.03, 0.01, 0.12, 0.002), ch, [x, -0.165, 0]);
    leaf(m, [0.05, -0.165, 0], [-PI / 2, 0, 0], 0.18, 0.06, 0xf0e6c8, 0.003);
    const tb = group(m, [0.05, 0.12, 0], [0, 0, -0.45]); part(tb, cyl(0.045, 0.045, 0.36, 20), bk, [0, 0, 0]); part(tb, cyl(0.03, 0.035, 0.08, 16), ch, [0, 0.2, 0]); part(tb, cyl(0.05, 0.05, 0.06, 18), ch, [0, -0.16, 0]);
    for (let i = 0; i < 3; i++) { const a = -0.4 + i * 0.4; part(m, cyl(0.016 + i * 0.004, 0.012, 0.09, 12), ch, [0.05 + Math.sin(a) * 0.04, -0.09, Math.cos(a) * 0.04 - 0.02], [0, 0, a]); }
    for (const z of [-0.06, 0.06]) part(m, cyl(0.05, 0.05, 0.03, 20), ch, [-0.12, -0.12, z], [PI / 2, 0, 0]);
    part(m, ball(0.02, 10, 8), mat('glow', 0xfff4c0), [0.05, -0.2, 0]);
  }, 22, 4),
  ACH_CODEX: A((g) => {
    const d = group(g, [0, 0, 0], [-1.0, 0, 0.2]);
    part(d, box(0.46, 0.58, 0.02, 0.008), mat('paper', 0xd8b868));
    part(d, box(0.14, 0.04, 0.02, 0.006), mat('paper', 0xd8b868), [-0.14, 0.3, 0]);
    for (let i = 0; i < 3; i++) leaf(d, [0.01 + i * 0.008, -0.01, 0.012 + i * 0.004], [0, 0, 0.03 * i], 0.42, 0.54, sheet(60 + i), 0.002);
    part(d, box(0.46, 0.06, 0.004, 0.001), mat('enamel', 0xc8301e), [0, 0.12, 0.03], [0, 0, 0.0]);
    part(d, box(0.06, 0.08, 0.02, 0.004), mat('chrome'), [0.0, 0.28, 0.02]);
    const s = group(d, [0.12, -0.15, 0.03]);
    part(s, slab(circle(0.1, 24).map(([x, y], i) => [x * (1 + (i % 2) * 0.08), y * (1 + (i % 2) * 0.08)] as [number, number]), 0.02, 0.008), gold());
    part(s, slab(star(0.06, 0.026), 0.012, 0.003), mat('brass', 0xfff0a0), [0, 0, 0.012]);
    for (const sg of [-1, 1]) part(s, slab([[-0.03, 0], [0.03, 0], [0.035, -0.16], [0, -0.12], [-0.035, -0.16]], 0.006, 0.002), mat('cloth', 0xc8301e), [sg * 0.04, -0.04, -0.01], [0, 0, sg * 0.3]);
  }, 10, 30),
  ACH_DO_NOT_TAP: A((g) => {
    const j = group(g, [0, -0.3, 0]);
    part(j, lathe([[0.27, 0], [0.3, 0.04], [0.31, 0.3], [0.26, 0.38], [0.2, 0.4]], 40), glassB());
    glints(j, 0.31, 0.06, 0.24);
    part(j, cyl(0.29, 0.29, 0.3, 32), fluidB(0x6a3a8a), [0, 0.16, 0]);
    const c = group(j, [0, 0.16, 0]);
    part(c, ball(0.13, 20, 14), mat('flesh', 0x2a1a2a), [0, 0, 0], [0, 0, 0], [1.2, 0.9, 1]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; part(c, pipe([[Math.cos(a) * 0.1, -0.04, Math.sin(a) * 0.1], [Math.cos(a) * 0.2, -0.1, Math.sin(a) * 0.2], [Math.cos(a + 0.4) * 0.24, -0.04, Math.sin(a + 0.4) * 0.24]], 0.025, 12, 6), mat('flesh', 0x3a2238)); }
    part(c, slab([[-0.24, 0.0], [-0.18, 0.04], [-0.12, -0.02], [-0.08, 0.02]], 0.02, 0.0), mat('glow', 0xffffff));
    part(j, cyl(0.21, 0.21, 0.06, 36), mat('brass'), [0, 0.43, 0]);
    part(j, pipe([[-0.1, 0.32, 0.29], [-0.04, 0.24, 0.3], [-0.08, 0.16, 0.31], [0.0, 0.08, 0.31]], 0.006, 12, 4), mat('glow', 0xffffff));
    part(j, pipe([[-0.04, 0.24, 0.3], [0.06, 0.22, 0.3], [0.1, 0.14, 0.31]], 0.005, 8, 4), mat('glow', 0xffffff));
    for (let i = 0; i < 3; i++) part(g, tor(0.36 + i * 0.07, 0.012, 32, 4, 0.9), mat('glow', 0xffe070), [0, -0.1, 0], [0, 0, 0.12]);
  }, 14, 8),
  ACH_TENURE: A((g) => {
    const br = gold();
    part(g, box(0.5, 0.06, 0.26, 0.025), br, [0, -0.42, 0]); part(g, box(0.46, 0.02, 0.22, 0.008), mat('brass', 0xb88a30), [0, -0.38, 0]);
    part(g, pipe([[0.12, -0.38, 0], [0.14, -0.2, 0], [0.12, -0.02, 0], [0.04, 0.06, 0]], 0.02, 24, 8), br);
    const sh = group(g, [0, 0.1, 0], [0.55, 0, 0]);
    part(sh, new THREE.CylinderGeometry(0.15, 0.15, 0.62, 40, 1, true, -PI / 2, PI), mat('enamel', 0x14804a), [0, 0, 0], [0, 0, PI / 2]);
    part(sh, new THREE.CylinderGeometry(0.143, 0.143, 0.6, 40, 1, true, -PI / 2, PI), new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xfff0b0, emissiveIntensity: 0.8, side: THREE.BackSide }), [0, 0, 0], [0, 0, PI / 2]);
    for (const x of [-0.31, 0.31]) part(sh, new THREE.CylinderGeometry(0.155, 0.155, 0.02, 32, 1, false, -PI / 2, PI), br, [x, 0, 0], [0, 0, PI / 2]);
    part(sh, tor(0.152, 0.01, 32, 6, PI), br, [0, 0, 0], [0, PI / 2, 0]);
    part(sh, box(0.5, 0.02, 0.02, 0.006), mat('glow', 0xfff8d8), [0, -0.04, 0]);
    part(g, cyl(0.004, 0.004, 0.2, 6), br, [0.22, -0.12, 0.12]); part(g, ball(0.02, 10, 8), br, [0.22, -0.23, 0.12]);
    part(g, ball(0.32, 28, 8), mat('glow', 0xfff4c0), [0, -0.385, 0.06], [0, 0, 0], [0.7, 0.01, 0.35]);
  }, 30, 24),
  ACH_BUTTERFINGERS: A((g) => {
    const t = group(g, [-0.06, 0.12, 0], [0, 0, 0.7], 1.7);
    part(t, lathe([[0.0, -0.22], [0.05, -0.2], [0.055, -0.15], [0.055, 0.18], [0.065, 0.2]], 24), glassB());
    glints(t, 0.055, -0.18, 0.3);
    part(t, lathe([[0.0, -0.21], [0.048, -0.19], [0.05, -0.15], [0.05, -0.05]], 20), fluidB(0xe85a8a));
    part(t, slab([[-0.055, 0.18], [-0.02, 0.24], [0.01, 0.2], [0.04, 0.26], [0.055, 0.18]], 0.01, 0.002), glassB());
    for (let i = 0; i < 9; i++) part(g, slab([[0, 0], [0.04 + (i % 3) * 0.015, 0.01], [0.02, 0.05]], 0.006, 0.001), mat('glass', 0xffffff), [Math.sin(i * 2.4) * 0.3, -0.38 + Math.abs(Math.cos(i * 1.7)) * 0.2, Math.cos(i) * 0.1], [i, i * 0.7, i * 1.3]);
    part(g, ball(0.2, 24, 12), mat('glow', 0xe85a8a), [0.04, -0.47, 0], [0, 0, 0], [1.6, 0.06, 0.9]);
    for (let i = 0; i < 7; i++) part(g, ball(0.025 + (i % 3) * 0.008, 10, 8), mat('glow', 0xff8ab0), [Math.sin(i * 0.9 - 2.6) * 0.3, -0.3 + Math.cos(i * 0.9 - 2.6) * 0.06 + (i % 2) * 0.1, 0.05]);
    for (let i = 0; i < 3; i++) part(g, box(0.008, 0.08, 0.008, 0.001), mat('glow', 0xffffff), [-0.32 + i * 0.07, 0.38 + (i % 2) * 0.05, 0], [0, 0, 0.5 - i * 0.4]);
  }, 10, -2),
  ACH_COLD_STORAGE: A((g) => {
    const d = group(g, [0, -0.06, 0]);
    part(d, lathe([[0, -0.4], [0.2, -0.4], [0.24, -0.34], [0.24, 0.24], [0.16, 0.32], [0.1, 0.34], [0.1, 0.4]], 40), mat('steel', 0xd0dce4));
    for (const y of [-0.28, 0.14]) part(d, tor(0.242, 0.012, 40, 6), mat('steel', 0x8aa0b0), [0, y, 0], [PI / 2, 0, 0]);
    band(d, [0, -0.07, 0], 0.243, 0.16, 12, '#2a6ab8', 2.2);
    part(d, cyl(0.12, 0.12, 0.08, 24), mat('rubber', 0x1a3a5a), [0, 0.42, 0]);
    for (let i = 0; i < 18; i++) { const a = i * 2.4; part(d, slab([[0, 0], [0.03, 0.01], [0.0, 0.03]], 0.004, 0.001), mat('glow', 0xe8f8ff), [Math.sin(a) * 0.245, -0.3 + (i / 18) * 0.5, Math.cos(a) * 0.245], [0, a, i]); }
    smoke(g, [0, 0.42, 0], 6, 0.06, 0xe8f4ff);
    for (let i = 0; i < 4; i++) part(d, pipe([[0.1 + i * 0.02, 0.34, 0.0], [0.13 + i * 0.03, 0.2, 0.06], [0.16 + i * 0.02, 0.0, 0.1]], 0.008, 12, 4), mat('glow', 0xd8f0ff));
  }, 18, 6),
  ACH_STEADY_HANDS: A((g) => {
    const p = group(g, [0, 0.06, 0], [0, 0, -0.3]);
    part(p, lathe([[0.0, -0.4], [0.006, -0.38], [0.02, -0.2], [0.028, 0.1], [0.028, 0.2]], 20), glassB());
    glints(p, 0.028, -0.1, 0.25);
    part(p, lathe([[0.0, -0.39], [0.005, -0.37], [0.017, -0.2], [0.024, -0.05]], 16), fluidB(0x2a8ae8));
    part(p, lathe([[0.03, 0.18], [0.05, 0.24], [0.055, 0.34], [0.04, 0.42], [0, 0.45]], 24), mat('rubber', 0xc8301e));
    for (let i = 0; i < 6; i++) part(p, box(0.03, 0.004, 0.004, 0.001), mat('dark', 0x101010), [0.02, -0.15 + i * 0.05, 0.02]);
    part(g, lathe([[0, 0], [0.04, 0.03], [0.046, 0.06], [0.03, 0.09], [0, 0.13]], 18), mat('glow', 0x6ab8ff), [-0.13, -0.42, 0.0], [PI, 0, 0]);
    part(g, ball(0.18, 24, 12), mat('enamel', 0xf0ece0), [-0.13, -0.58, 0], [0, 0, 0], [1, 0.08, 1]);
    for (let k = 0; k < 2; k++) part(g, tor(0.07 + k * 0.06, 0.008, 28, 4), mat('glow', 0x8ad0ff), [-0.13, -0.56, 0], [PI / 2, 0, 0]);
    jewel(g, [0.15, 0.3, 0.0], 0.02, 0x48dc70);
  }, 18, 14),
  ACH_GRANT: A((g) => {
    const f = group(g, [0, 0, 0]);
    part(f, lathe([[0, -0.4], [0.27, -0.4], [0.3, -0.36], [0.12, 0.08], [0.08, 0.12], [0.08, 0.32], [0.1, 0.36]], 40), gold());
    for (let i = 0; i < 4; i++) part(f, tor(0.27 - i * 0.045, 0.006, 40, 4), mat('brass', 0xb88a30), [0, -0.32 + i * 0.09, 0], [PI / 2, 0, 0]);
    part(f, lathe([[0, -0.39], [0.25, -0.39], [0.2, -0.27], [0, -0.27]], 32), mat('glow', 0xfff0a0));
    for (let i = 0; i < 6; i++) part(g, ball(0.03 + (i % 3) * 0.012, 12, 8), mat('glow', 0xfff4c0), [Math.sin(i * 1.7) * 0.05, 0.42 + i * 0.05, Math.cos(i) * 0.03]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; part(g, box(0.012, 0.09, 0.006, 0.001), mat('glow', 0xfff4c0), [Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0], [0, 0, a - PI / 2]); }
  }, 12, -2),
  ACH_FIRE_DRILL: A((g) => {
    const e = group(g, [0, -0.05, 0], [0, -0.3, 0.12]);
    const rd = mat('enamel', 0xd8281a);
    part(e, lathe([[0, -0.42], [0.15, -0.42], [0.16, -0.38], [0.16, 0.22], [0.12, 0.3], [0.05, 0.33], [0, 0.33]], 36), rd);
    band(e, [0, -0.06, 0], 0.162, 0.22, 4, '#f0e6c8', 2.0);
    part(e, cyl(0.04, 0.05, 0.08, 16), mat('chrome'), [0, 0.37, 0]);
    part(e, box(0.24, 0.03, 0.06, 0.01), mat('chrome'), [0.03, 0.43, 0], [0, 0, 0.1]); part(e, box(0.22, 0.03, 0.05, 0.01), mat('chrome'), [0.02, 0.39, 0], [0, 0, -0.2]);
    dial(e, [-0.08, 0.42, 0.03], 0.04, 0.4, { face: 0xf0ece0 });
    part(e, pipe([[0.06, 0.38, 0.0], [0.2, 0.3, 0.05], [0.24, 0.0, 0.12], [0.22, -0.2, 0.18]], 0.022, 30, 8), mat('rubber'));
    part(e, lathe([[0.025, 0], [0.04, 0.1], [0.045, 0.12]], 16), mat('dark', 0x1a1a1a), [0.22, -0.2, 0.18], [PI, 0, 0]);
    part(e, tor(0.03, 0.006, 12, 4), mat('chrome'), [0.0, 0.44, 0.04]);
  }, 22, -6),
  ACH_ROOMS_5: A((g) => {
    part(g, tor(0.14, 0.014, 40, 8), mat('chrome'), [0, 0.28, 0]);
    const cs = [0xffcc50, 0xc8ccd0, 0xe08a50, 0xffcc50, 0xc8ccd0];
    for (let i = 0; i < 5; i++) {
      const a = -0.7 + i * 0.35; const k = group(g, [Math.sin(a) * 0.14, 0.28 - Math.cos(a) * 0.14, i * 0.02], [0, 0, a]);
      const m = cs[i] === 0xe08a50 ? mat('copper') : cs[i] === 0xc8ccd0 ? mat('chrome') : gold();
      part(k, slab(circle(0.06, 20), 0.016, 0.004, [circle(0.018, 12, 0, 0.02).reverse()]), m, [0, -0.06, 0]);
      part(k, box(0.024, 0.34, 0.016, 0.004), m, [0, -0.28, 0]);
      for (let t = 0; t < 3; t++) part(k, box(0.03 + ((i + t) % 2) * 0.02, 0.026, 0.016, 0.003), m, [0.025, -0.36 - t * 0.045, 0]);
    }
  }, 6, -4),
  ACH_ROOMS_ALL: A((g) => {
    const b = group(g, [0, 0, 0], [0, -0.6, 0]);
    const st = mat('paint', 0xd8d0c0), rf = mat('paint', 0x3a5a4a);
    part(b, box(0.5, 0.34, 0.3, 0.01), st, [0, -0.1, 0]);
    for (const x of [-0.38, 0.38]) part(b, box(0.26, 0.26, 0.26, 0.01), st, [x, -0.14, 0]);
    part(b, box(0.56, 0.04, 0.34, 0.006), rf, [0, 0.09, 0]); for (const x of [-0.38, 0.38]) part(b, box(0.3, 0.04, 0.3, 0.006), rf, [x, 0.0, 0]);
    part(b, box(0.16, 0.2, 0.16, 0.01), st, [0, 0.2, 0]); part(b, lathe([[0.1, 0], [0.09, 0.04], [0.06, 0.08], [0, 0.1]], 24), rf, [0, 0.3, 0]); part(b, cyl(0.004, 0.004, 0.12, 6), mat('chrome'), [0, 0.45, 0]);
    for (let i = 0; i < 4; i++) part(b, cyl(0.016, 0.016, 0.22, 10), mat('enamel', 0xf0ece0), [-0.12 + i * 0.08, -0.15, 0.16]);
    part(b, slab([[-0.2, 0], [0.2, 0], [0, 0.07]], 0.04, 0.004), st, [0, 0.04, 0.15]);
    for (const x of [-0.38, 0.38]) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) part(b, box(0.05, 0.06, 0.01, 0.002), mat('glow', 0xfff0b0), [x - 0.06 + c * 0.12, -0.2 + r * 0.1, 0.131]);
    part(b, box(0.08, 0.12, 0.01, 0.003), mat('wood', 0x5a3018), [0, -0.21, 0.152]);
    part(b, box(1.2, 0.04, 0.7, 0.01), mat('paint', 0x4a7a3a), [0, -0.29, 0.05]);
    for (const [x, z] of [[-0.5, 0.25], [0.5, 0.25], [-0.52, -0.2]] as [number, number][]) { part(b, ball(0.07, 12, 8), mat('paint', 0x2a6a2a), [x, -0.17, z]); part(b, cyl(0.012, 0.012, 0.08, 6), mat('wood'), [x, -0.24, z]); }
  }, 24, 18),
  ACH_NODES_10: A((g) => {
    const a = group(g, [0, 0, 0], [0, -0.3, 0]);
    const wd = mat('wood', 0x6a3a1e);
    for (const x of [-0.32, 0.32]) part(a, box(0.05, 0.56, 0.06, 0.012), wd, [x, 0, 0]);
    for (const y of [-0.26, 0.26]) part(a, box(0.7, 0.05, 0.06, 0.012), wd, [0, y, 0]);
    part(a, box(0.62, 0.02, 0.05, 0.004), wd, [0, 0.09, 0]);
    const cs = [0xc8301e, 0xe8b52a, 0x2a8a3a, 0x2a6ab8, 0xc8301e];
    for (let r = 0; r < 5; r++) { const y = -0.18 + r * 0.085 + (r > 2 ? 0.02 : 0); part(a, cyl(0.006, 0.006, 0.62, 6), mat('chrome'), [0, y, 0], [0, 0, PI / 2]); for (let k = 0; k < 6; k++) { const x = r % 2 ? (k < 2 ? -0.26 + k * 0.06 : 0.0 + k * 0.05) : (k < 4 ? -0.26 + k * 0.06 : 0.12 + k * 0.03); part(a, ball(0.032, 14, 10), mat('enamel', cs[r]), [x, y, 0], [0, 0, PI / 2], [0.7, 1, 1]); } }
  }, 16, 6),
  ACH_NODES_50: A((g) => {
    part(g, gear(0.3, 12, 0.06), mat('steel', 0x8a9298), [0, -0.05, -0.04]);
    part(g, gear(0.14, 8, 0.07), mat('brass', 0xc8a050), [0.28, 0.24, -0.02]);
    part(g, cyl(0.06, 0.06, 0.08, 20), mat('dark', 0x2a2e32), [0, -0.05, 0], [PI / 2, 0, 0]);
    const c = group(g, [-0.02, 0.36, 0.1], [0, 0, 0]);
    part(c, cyl(0.04, 0.04, 0.05, 20), mat('chrome'), [0, 0, 0], [PI / 2, 0, 0]); part(c, cyl(0.012, 0.012, 0.1, 10), mat('chrome'), [0, 0.07, 0]);
    for (const s of [-1, 1]) { const l = group(c, [0, 0, 0], [0, 0, s * 0.42]); part(l, box(0.03, 0.56, 0.02, 0.006), mat('chrome'), [0, -0.29, 0]); part(l, cyl(0.004, 0.0, 0.06, 6), mat('chrome'), [0, -0.6, 0], [PI, 0, 0]); }
    const pn = group(c, [0, 0, 0], [0, 0, 0.42]); part(pn, cyl(0.016, 0.016, 0.06, 6), mat('enamel', 0xe8b52a), [0, -0.6, 0.02]);
    part(g, tor(0.34, 0.006, 64, 4, PI * 1.2), mat('glow', 0x48dcf0), [-0.02, 0.36 - 0.5, 0.1], [0, 0, PI * 1.4]);
  }, 10, -4),
  ACH_CONTRACT: A((g) => {
    const s = group(g, [0, 0, 0], [-1.05, 0, 0.12]);
    leaf(s, [0, 0, 0], [0, 0, 0], 0.46, 0.6, sheet(88), 0.004);
    part(s, pipe([[-0.15, -0.18, 0.006], [-0.1, -0.14, 0.006], [-0.06, -0.2, 0.006], [0.0, -0.13, 0.006], [0.05, -0.2, 0.006], [0.12, -0.15, 0.006]], 0.008, 40, 4), mat('dark', 0x1a2a6a));
    part(s, slab(circle(0.05, 16), 0.012, 0.005), mat('enamel', 0xa01810), [0.15, -0.22, 0.006]);
    const p = group(g, [0.14, 0.1, 0.04], [0.2, 0.3, 0.75]);
    part(p, cyl(0.03, 0.03, 0.34, 20), mat('bakelite', 0x1a1a1a)); part(p, cyl(0.032, 0.032, 0.03, 20), gold(), [0, 0.04, 0]);
    part(p, lathe([[0.03, 0], [0.024, 0.06], [0.006, 0.12], [0, 0.13]], 16), gold(), [0, -0.3, 0], [PI, 0, 0], [1, 1, 0.5]);
    part(p, cyl(0.026, 0.03, 0.1, 20), mat('bakelite', 0x1a1a1a), [0, -0.21, 0]); part(p, box(0.01, 0.14, 0.012, 0.003), gold(), [0.034, 0.08, 0]);
    part(p, ball(0.03, 16, 10), mat('bakelite', 0x1a1a1a), [0, 0.17, 0]);
  }, 14, 30),
  ACH_CONTRACT_HARD: A((g) => {
    const b = group(g, [0, 0, 0], [0.12, -0.3, 0.1]);
    part(b, lathe([[0, -0.4], [0.24, -0.4], [0.26, -0.37], [0.26, 0.37], [0.24, 0.4], [0, 0.4]], 40), mat('paint', 0xe8b52a));
    for (const y of [-0.2, 0.2]) part(b, tor(0.265, 0.02, 40, 6), mat('paint', 0xd8a520), [0, y, 0], [PI / 2, 0, 0]);
    for (const y of [-0.38, 0.38]) part(b, tor(0.25, 0.016, 40, 6), mat('dark', 0x3a3a3a), [0, y, 0], [PI / 2, 0, 0]);
    part(b, new THREE.CylinderGeometry(0.262, 0.262, 0.12, 40, 1, true, -1.2, 2.4), tmat(stripes('#e8b52a', '#17150f', 10), 0.6), [0, 0.29, 0]);
    part(b, new THREE.CylinderGeometry(0.262, 0.262, 0.12, 40, 1, true, -1.2, 2.4), tmat(stripes('#e8b52a', '#17150f', 10), 0.6), [0, -0.29, 0]);
    const tr = group(b, [0, 0.0, 0.265]);
    part(tr, slab([[-0.13, -0.08], [0.13, -0.08], [0, 0.14]], 0.012, 0.003), mat('dark', 0x111111));
    part(tr, slab([[-0.1, -0.065], [0.1, -0.065], [0, 0.11]], 0.016, 0.002), mat('enamel', 0xe8b52a));
    part(tr, slab(circle(0.025, 12, 0, -0.01), 0.02, 0.002), mat('dark', 0x111111));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 2; part(tr, slab([[0, 0], [Math.cos(a - 0.4) * 0.06, Math.sin(a - 0.4) * 0.06], [Math.cos(a + 0.4) * 0.06, Math.sin(a + 0.4) * 0.06]], 0.02, 0.002), mat('dark', 0x111111), [0, -0.01, 0]); }
    part(b, cyl(0.04, 0.04, 0.02, 16), mat('dark', 0x3a3a3a), [0.12, 0.4, 0]);
    for (let i = 0; i < 4; i++) part(g, ball(0.035 - i * 0.005, 10, 8), mat('glow', 0x7af09a), [0.2 + i * 0.03, 0.42 - i * 0.12, 0.2], [0, 0, 0], [1, 1.3, 1]);
  }, 18, 8),
  ACH_TIER_5: A((g) => {
    const b = group(g, [0, 0, 0]);
    part(b, slab([[-0.26, 0.38], [0.26, 0.38], [0.26, -0.24], [0, -0.42], [-0.26, -0.24]], 0.04, 0.012), mat('cloth', 0x1e2a4a));
    for (let i = 0; i < 5; i++) { const y = 0.26 - i * 0.12; part(b, slab([[-0.22, y], [0, y - 0.12], [0.22, y], [0.22, y + 0.05], [0, y - 0.07], [-0.22, y + 0.05]], 0.05, 0.008), gold()); }
    part(b, slab(star(0.05, 0.02), 0.06, 0.004), mat('brass', 0xfff0a0), [0, 0.34, 0.0]);
    for (const s of [-1, 1]) part(b, slab([[0, 0.38], [s * 0.26, 0.38], [s * 0.26, 0.3]], 0.05, 0.004), mat('enamel', 0xc8301e));
  }, 14, -4),
  ACH_PRINT: A((g) => {
    const f = group(g, [0, 0, 0], [0, -0.45, 0]);
    const fr = mat('dark', 0x2a2e32);
    part(f, box(0.62, 0.05, 0.5, 0.01), fr, [0, -0.38, 0]);
    for (const x of [-0.29, 0.29]) for (const z of [-0.23, 0.23]) part(f, box(0.03, 0.78, 0.03, 0.006), fr, [x, 0.0, z]);
    for (const z of [-0.23, 0.23]) part(f, box(0.62, 0.03, 0.03, 0.006), fr, [0, 0.38, z]);
    part(f, box(0.44, 0.02, 0.38, 0.004), mat('glass', 0xc8d8e0), [0, -0.33, 0]);
    part(f, cyl(0.01, 0.01, 0.58, 8), mat('chrome'), [0, 0.06, 0.0], [0, 0, PI / 2]);
    const hd = group(f, [0.06, 0.06, 0]); part(hd, box(0.1, 0.1, 0.1, 0.015), mat('enamel', 0xe8b52a)); part(hd, cyl(0.012, 0.004, 0.06, 10), mat('brass'), [0, -0.08, 0]); part(hd, cyl(0.03, 0.03, 0.02, 16), mat('dark', 0x111111), [0, 0, 0.055], [PI / 2, 0, 0]);
    part(hd, ball(0.012, 8, 6), mat('glow', 0xff7a30), [0, -0.115, 0]);
    const car = group(f, [0.02, -0.3, 0], [0, 0.3, 0]);
    part(car, box(0.26, 0.06, 0.12, 0.02), mat('enamel', 0xc8301e), [0, 0.03, 0]); part(car, box(0.13, 0.06, 0.11, 0.02), mat('enamel', 0xc8301e), [-0.02, 0.08, 0]);
    for (let i = 0; i < 6; i++) part(car, box(0.27, 0.004, 0.125, 0.001), mat('enamel', 0x8a1a14), [0, 0.008 + i * 0.012, 0]);
    for (const x of [-0.08, 0.08]) for (const z of [-0.065, 0.065]) part(car, cyl(0.03, 0.03, 0.02, 16), mat('rubber'), [x, 0.0, z], [PI / 2, 0, 0]);
    part(f, pipe([[0.06, 0.12, 0], [0.12, 0.3, -0.1], [0.3, 0.42, -0.2]], 0.008, 20, 5), mat('enamel', 0xff7a20));
  }, 26, 14),
  ACH_DECOR: A((g) => {
    part(g, lathe([[0, -0.42], [0.16, -0.42], [0.2, -0.16], [0.21, -0.14], [0.2, -0.12], [0, -0.12]], 32), mat('enamel', 0xc8683a));
    part(g, tor(0.2, 0.02, 32, 6), mat('enamel', 0xb85a2a), [0, -0.13, 0], [PI / 2, 0, 0]);
    part(g, cyl(0.19, 0.19, 0.02, 28), mat('wood', 0x3a2414), [0, -0.135, 0]);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * PI * 2, tilt = 0.5 + (i % 3) * 0.25, len = 0.42 + (i % 4) * 0.06;
      const fr = group(g, [0, -0.12, 0], [0, -a, 0]);
      const p: V3[] = []; for (let k = 0; k <= 8; k++) { const t = k / 8; p.push([Math.sin(tilt * (0.6 + t)) * len * t, Math.cos(tilt * (0.6 + t)) * len * t * 1.1 - t * t * 0.12, 0]); }
      part(fr, pipe(p, 0.008, 16, 4), mat('paint', 0x2a6a2a));
      for (let k = 1; k < 8; k++) { const [x, y] = p[k]; const s = 0.07 * (1 - k / 10); for (const sg of [-1, 1]) part(fr, ball(s, 8, 4), mat('paint', k % 2 ? 0x3a8a3a : 0x4a9a3a), [x, y + 0.01, sg * s * 0.8], [0, 0, 0], [0.5, 0.12, 1]); }
    }
  }, 20, 10),
  ACH_MUSEUM: A((g) => {
    part(g, cyl(0.3, 0.32, 0.08, 40), mat('wood', 0x3a2414), [0, -0.42, 0]);
    part(g, tor(0.29, 0.015, 40, 6), gold(), [0, -0.38, 0], [PI / 2, 0, 0]);
    part(g, cyl(0.26, 0.26, 0.04, 36), mat('cloth', 0x6a1a2a), [0, -0.37, 0]);
    part(g, new THREE.SphereGeometry(0.28, 36, 18, 0, PI * 2, 0, PI / 2), glassB(), [0, -0.1, 0], [0, 0, 0], [1, 1.5, 1]);
    part(g, cyl(0.28, 0.28, 0.27, 36, true), glassB(), [0, -0.24, 0]);
    glints(g, 0.29, -0.3, 0.45);
    part(g, ball(0.03, 12, 8), gold(), [0, 0.33, 0]);
    part(g, cyl(0.06, 0.08, 0.1, 6), gold(), [0, -0.3, 0]);
    part(g, new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshPhysicalMaterial({ color: 0x40c8ff, metalness: 0.1, roughness: 0.05, emissive: 0x0a4a8a, emissiveIntensity: 0.6, flatShading: true }), [0, -0.12, 0], [0, 0.4, 0], [1, 1.4, 1]);
    for (let i = 0; i < 5; i++) part(g, box(0.008, 0.07, 0.008, 0.001), mat('glow', 0xffffff), [Math.sin(i * 1.3) * 0.12, 0.0 + Math.cos(i * 1.3) * 0.1, 0.1], [0, 0, i * 1.3]);
  }, 14, 4),
  ACH_ZOO: A((g) => {
    const b = group(g, [0, 0, 0], [0.15, 0, -0.1]);
    part(b, lathe([[0, -0.3], [0.2, -0.3], [0.26, 0.2], [0.27, 0.21], [0.25, 0.21]], 36), mat('steel', 0xb8c0c4));
    for (const y of [-0.15, 0.05]) part(b, tor(0.23 + (y + 0.15) * 0.12, 0.012, 36, 6), mat('steel', 0x8a9296), [0, y, 0], [PI / 2, 0, 0]);
    part(b, tor(0.26, 0.012, 36, 6), mat('steel', 0xd0d8dc), [0, 0.21, 0], [PI / 2, 0, 0]);
    part(b, pipe([[-0.26, 0.2, 0], [-0.2, 0.42, 0.0], [0, 0.5, 0], [0.2, 0.42, 0], [0.26, 0.2, 0]], 0.01, 30, 5), mat('steel', 0x8a9296));
    part(b, cyl(0.24, 0.24, 0.02, 32), mat('paint', 0x8a5a3a), [0, 0.16, 0]);
    for (let i = 0; i < 6; i++) part(b, ball(0.06 + (i % 2) * 0.02, 10, 8), mat('flesh', [0xb83a3a, 0xc85a4a][i % 2]), [Math.sin(i * 2.1) * 0.12, 0.19 + (i % 3) * 0.03, Math.cos(i * 1.5) * 0.12], [i, i, 0], [1.2, 0.8, 1]);
    part(b, cyl(0.02, 0.02, 0.5, 10), mat('wood', 0xc89a62), [0.18, 0.38, 0.05], [0.2, 0, -0.5]); part(b, box(0.1, 0.06, 0.12, 0.02), mat('steel', 0xd0d8dc), [0.04, 0.22, 0.02], [0.2, 0, -0.5]);
    part(b, box(0.16, 0.1, 0.006, 0.002), mat('enamel', 0x2a8a3a), [0, -0.05, 0.24], [0.1, 0, 0]);
  }, 20, 18),
};
