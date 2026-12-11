// Achievement models, the Remittance Press and the money that leaves the backrooms: each one modelled for its icon.
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, pipe, rivets, screw, nut, spark } from './kit';
import { PI, A, gold, tmat, stripes, sheet, flame, smoke, chain, dial, coin, leaf, crate, grip, jewel } from './parts';

/** a banknote face (canvas): green guilloche, a seal, a portrait oval left blank (no faces) */
function noteTex(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112; const c = cv.getContext('2d')!;
  c.fillStyle = '#b8d8a8'; c.fillRect(0, 0, 256, 112); c.strokeStyle = '#2a5a2a'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 100);
  c.lineWidth = 1.5; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(128, 56, 30 + i * 2, 20 + i * 1.6, 0, 0, PI * 2); c.stroke(); }
  c.fillStyle = '#2a5a2a'; c.beginPath(); c.arc(40, 56, 20, 0, PI * 2); c.fill(); c.beginPath(); c.arc(216, 56, 20, 0, PI * 2); c.fill();
  c.fillStyle = '#e8f0d8'; c.beginPath(); c.ellipse(128, 56, 22, 28, 0, 0, PI * 2); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** a shoe's upper: half-tubes along the foot (heel u = -1, toe u = 1), higher at the ankle, rounded at both ends */
function shoeGeo(): THREE.BufferGeometry {
  const nu = 48, nt = 24, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const u = -1 + (2 * i) / nu, end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 5)));
    const W = 0.135 * end * (1 - 0.12 * u), H = (0.085 + 0.11 * Math.min(1, Math.max(0, (0.25 - u) / 0.75))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 9)));
    for (let j = 0; j <= nt; j++) { const t = (j / nt) * PI; pos.push(0.42 * u, H * Math.sin(t), W * Math.cos(t)); }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + nt + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export const PRESS: Record<string, AchModel> = {
  ACH_JACKPOT: A((g) => {
    const m = group(g, [0, 0, 0], [0, -0.3, 0]);
    const rd = mat('enamel', 0xc8201a);
    part(m, box(0.5, 0.6, 0.36, 0.06), rd, [0, -0.05, 0]);
    part(m, lathe([[0.25, 0], [0.24, 0.08], [0.18, 0.14], [0, 0.16]], 32), rd, [0, 0.25, 0], [0, 0, 0], [1, 1, 0.72]);
    part(m, box(0.42, 0.18, 0.02, 0.02), mat('chrome'), [0, 0.06, 0.18]);
    for (let i = 0; i < 3; i++) { const x = -0.13 + i * 0.13; part(m, cyl(0.07, 0.07, 0.1, 24), mat('enamel', 0xf4ecd8), [x, 0.06, 0.13], [0, 0, PI / 2]); part(m, ball(0.026, 12, 8), mat('enamel', 0xd8181a), [x - 0.012, 0.05, 0.2]); part(m, ball(0.026, 12, 8), mat('enamel', 0xd8181a), [x + 0.016, 0.055, 0.2]); part(m, cyl(0.004, 0.004, 0.04, 5), mat('paint', 0x2a8a3a), [x, 0.09, 0.2], [0, 0, 0.3]); }
    part(m, box(0.44, 0.05, 0.04, 0.01), gold(), [0, 0.2, 0.17]); for (let i = 0; i < 7; i++) part(m, ball(0.014, 8, 6), mat('glow', i % 2 ? 0xfff0a0 : 0xffb040), [-0.18 + i * 0.06, 0.2, 0.2]);
    part(m, box(0.3, 0.06, 0.1, 0.02), mat('chrome'), [0, -0.3, 0.2]); part(m, box(0.22, 0.03, 0.06, 0.004), mat('dark', 0x111111), [0, -0.29, 0.24]);
    part(m, cyl(0.016, 0.016, 0.36, 12), mat('chrome'), [0.3, 0.12, 0.0], [0, 0, -0.25]); part(m, ball(0.05, 16, 12), mat('enamel', 0xd8181a), [0.345, 0.3, 0.0]); part(m, cyl(0.04, 0.04, 0.06, 16), mat('chrome'), [0.27, -0.06, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 7; i++) coin(g, [-0.06 + Math.sin(i * 2.3) * 0.12, -0.38 - (i % 3) * 0.03, 0.32 + Math.cos(i) * 0.06], 0.045, [1.2 + i * 0.3, i, 0]);
    for (let i = 0; i < 5; i++) spark(g, [0, 0.42, 0], [Math.sin(i * 1.3 - 2.6), 0.6 + Math.cos(i * 1.3 - 2.6), 0.2], 0.1, 0xfff0a0);
  }, 20, -4),
  ACH_PAID: A((g) => {
    const p = group(g, [0, -0.05, 0], [-0.4, 0, 0.15]);
    part(p, new THREE.PlaneGeometry(0.46, 0.56, 8, 8), new THREE.MeshStandardMaterial({ map: sheet(31, '#2a2418', '#f2ead0'), roughness: 0.9, side: THREE.DoubleSide }));
    part(p, box(0.4, 0.05, 0.004, 0.001), mat('enamel', 0x2a8a3a), [0, 0.18, 0.004]);
    part(p, slab([[-0.23, 0.12], [-0.12, 0.18], [0.0, 0.14], [0.1, 0.2], [0.23, 0.16], [0.23, 0.29], [-0.23, 0.29]], 0.008, 0.0), mat('dark', 0x1a120c), [0, 0, 0.002]);
    part(p, slab([[-0.23, 0.1], [-0.12, 0.16], [0.0, 0.12], [0.1, 0.18], [0.23, 0.14], [0.23, 0.17], [0.1, 0.21], [0.0, 0.15], [-0.12, 0.19], [-0.23, 0.13]], 0.009, 0.0), mat('glow', 0xff6a1e), [0, 0, 0.002]);
    for (let i = 0; i < 4; i++) flame(p, [-0.18 + i * 0.12, 0.2 + (i % 2) * 0.03, 0.01], 0.9 + (i % 2) * 0.4);
    smoke(g, [0.05, 0.45, -0.1], 5, 0.05, 0x8a8480);
    for (let i = 0; i < 6; i++) spark(g, [-0.1 + i * 0.05, 0.3, 0.05], [Math.sin(i), 1, 0.2], 0.06, 0xffc060);
    for (let i = 0; i < 4; i++) part(g, box(0.04, 0.03, 0.003, 0.001), mat('dark', 0x2a2420), [0.25 + i * 0.03, 0.35 + i * 0.07, 0], [i, i * 2, i]);
  }, 10, -4),
  ACH_SOLE: A((g) => {
    const s = group(g, [0, -0.08, 0], [0, -0.5, 0]);
    const lt = new THREE.MeshStandardMaterial({ color: 0x8a4220, roughness: 0.22, metalness: 0.08, side: THREE.DoubleSide });
    part(s, shoeGeo(), lt, [0, 0.03, 0]);
    part(s, slab(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * PI * 2; const u = Math.cos(a); return [0.44 * u, 0.15 * Math.sin(a) * (1 - 0.15 * u)] as [number, number]; }), 0.035, 0.008), mat('rubber', 0x24140a), [0, 0.02, 0], [PI / 2, 0, 0]);
    part(s, box(0.15, 0.08, 0.2, 0.02), mat('rubber', 0x24140a), [-0.32, -0.03, 0]);
    part(s, ball(0.1, 24, 12), mat('dark', 0x120604), [-0.22, 0.2, 0], [0, 0, 0.12], [1.4, 0.18, 0.85]);
    part(s, tor(0.1, 0.014, 32, 6), mat('wood', 0x5a2a10), [-0.22, 0.205, 0], [PI / 2, 0.12, 0], [1.4, 0.85, 1]);
    part(s, new THREE.TorusGeometry(0.15, 0.006, 6, 32, PI), mat('wood', 0x4a1e0a), [0.22, 0.03, 0], [0, PI / 2, 0], [1, 0.62, 0.9]);
    for (let i = 0; i < 4; i++) { const x = -0.08 + i * 0.055, y = 0.18 - i * 0.02; part(s, box(0.012, 0.006, 0.16, 0.002), mat('cloth', 0xf0e6d0), [x, y, 0], [0, 0, -0.3]); for (const z of [-0.07, 0.07]) part(s, cyl(0.008, 0.008, 0.01, 8), gold(), [x, y - 0.002, z], [0, 0, -0.3]); }
    part(s, pipe([[-0.1, 0.2, 0.06], [-0.14, 0.24, 0.16], [-0.1, 0.17, 0.24]], 0.007, 10, 4), mat('cloth', 0xf0e6d0)); part(s, pipe([[-0.1, 0.2, 0.06], [-0.04, 0.23, 0.18], [0.02, 0.14, 0.24]], 0.007, 10, 4), mat('cloth', 0xf0e6d0));
    part(s, ball(0.1, 16, 8), mat('glow', 0xffffff), [0.22, 0.1, 0.06], [0.3, 0.4, -0.5], [0.7, 0.03, 0.14]);
  }, 34, 26),
  ACH_COMPOUND: A((g) => {
    part(g, ball(0.26, 36, 24), mat('dark', 0x2a2e32), [-0.1, -0.18, 0]);
    part(g, tor(0.07, 0.022, 20, 8), mat('dark', 0x2a2e32), [-0.1, 0.1, 0]);
    part(g, ball(0.12, 12, 8), mat('glow', 0xffffff), [-0.2, -0.06, 0.2], [0.4, 0, 0.6], [0.6, 0.06, 0.3]);
    chain(g, [[-0.1, 0.14, 0], [0.05, 0.3, 0.08], [0.22, 0.24, 0.12], [0.32, 0.08, 0.1]], 0.05, mat('steel', 0x8a9298));
    const sh = group(g, [0.34, -0.06, 0.1], [0.3, 0.6, 0.2]);
    part(sh, tor(0.12, 0.024, 28, 8, PI * 1.6), mat('steel', 0x8a9298), [0, 0, 0], [0, 0, PI * 0.7]);
    part(sh, box(0.06, 0.1, 0.06, 0.012), mat('steel', 0x8a9298), [0, 0.12, 0]); part(sh, cyl(0.012, 0.012, 0.02, 8), mat('dark', 0x111111), [0, 0.12, 0.03], [PI / 2, 0, 0]);
    const t = group(g, [-0.12, -0.18, 0.26], [0, 0, -0.15]); part(t, box(0.16, 0.08, 0.004, 0.004), mat('enamel', 0xc8301e)); part(t, box(0.08, 0.012, 0.006, 0.001), mat('enamel', 0xf0ece0), [0, 0.012, 0]); part(t, box(0.012, 0.05, 0.006, 0.001), mat('enamel', 0xf0ece0), [-0.0, -0.002, 0]);
  }, 14, 4),
  ACH_FLATTENED: A((g) => {
    const c = group(g, [0, 0, 0], [0.1, 0.5, 0.05]);
    const cs = [0x8a9298, 0xc8301e, 0x5a6268, 0x2a6ab8, 0xb88a52, 0x7a8288, 0xe8b52a, 0x4a5258];
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) { const k = x * 9 + y * 3 + z; part(c, box(0.17, 0.17, 0.17, 0.01), k % 3 ? mat('steel', cs[k % 8]) : mat('paint', cs[(k + 3) % 8]), [(x - 1) * 0.17 + Math.sin(k) * 0.012, (y - 1) * 0.17 + Math.cos(k * 1.3) * 0.01, (z - 1) * 0.17], [Math.sin(k * 2) * 0.12, Math.cos(k) * 0.1, Math.sin(k * 3) * 0.1]); }
    for (let i = 0; i < 6; i++) part(c, pipe([[-0.26 + i * 0.1, 0.26, 0.26], [-0.2 + i * 0.1, 0.1, 0.27], [-0.25 + i * 0.1, -0.1, 0.27]], 0.008, 8, 4), mat('copper'));
    part(c, box(0.56, 0.03, 0.56, 0.006), mat('dark', 0x2a2e32), [0, 0.27, 0]); part(c, box(0.56, 0.03, 0.56, 0.006), mat('dark', 0x2a2e32), [0, -0.27, 0]);
    for (const z of [-0.2, 0.2]) part(c, box(0.58, 0.02, 0.04, 0.004), mat('steel', 0xd0d4d8), [0, 0.0, z * 1.4]);
    for (let i = 0; i < 4; i++) part(g, box(0.05, 0.02, 0.04, 0.004), mat('steel', 0x9aa2a8), [0.35 + (i % 2) * 0.06, -0.33 + i * 0.03, 0.1 * i], [i, i, i]);
  }, 22, 18),
  ACH_WAGE_SLAVE: A((g) => {
    const c = group(g, [0, 0, 0], [0, -0.3, 0]);
    const bd = mat('enamel', 0x5a6a5a);
    part(c, box(0.46, 0.7, 0.22, 0.04), bd);
    dial(c, [0, 0.18, 0.11], 0.15, 2.2, { face: 0xf4ecd8, bezel: mat('chrome') });
    part(c, box(0.24, 0.12, 0.06, 0.02), mat('dark', 0x2a2e32), [0, -0.1, 0.12]); part(c, box(0.18, 0.012, 0.03, 0.002), mat('dark', 0x050505), [0, -0.06, 0.15]);
    part(c, box(0.06, 0.14, 0.04, 0.01), mat('chrome'), [0.18, -0.1, 0.12]); part(c, ball(0.03, 12, 8), mat('enamel', 0xc8301e), [0.18, -0.02, 0.14]);
    const cd = group(c, [0, 0.0, 0.15], [0, 0, 0.0]); part(cd, box(0.14, 0.24, 0.004, 0.001), mat('paper', 0xf0e2b0), [0, -0.02, 0]); for (let i = 0; i < 5; i++) part(cd, box(0.12, 0.004, 0.005, 0.001), mat('enamel', i === 4 ? 0xc8301e : 0x6a6458), [0, -0.12 + i * 0.035, 0]);
    part(c, box(0.4, 0.08, 0.06, 0.02), mat('chrome'), [0, -0.3, 0.12]);
    for (let i = 0; i < 4; i++) { const k = group(c, [-0.26, 0.0 - i * 0.06, 0.04], [0, 0, 0.05 * i]); part(k, box(0.13, 0.18, 0.004, 0.001), mat('paper', 0xf0e2b0), [0, 0, 0]); }
    part(c, box(0.04, 0.32, 0.12, 0.01), mat('dark', 0x3a3e42), [-0.3, -0.02, 0.04]);
  }, 22, -4),
  ACH_PRESS: A((g) => {
    const p = group(g, [0, 0, 0], [0, -0.35, 0]);
    const ye = mat('paint', 0xe8b52a), dk = mat('dark', 0x2a2e32);
    part(p, box(0.6, 0.1, 0.34, 0.02), dk, [0, -0.42, 0]); part(p, box(0.6, 0.12, 0.34, 0.02), ye, [0, 0.42, 0]);
    for (const x of [-0.26, 0.26]) { part(p, box(0.08, 0.86, 0.1, 0.01), ye, [x, 0, 0]); for (let i = 0; i < 6; i++) part(p, box(0.082, 0.04, 0.102, 0.004), mat('paint', 0x17150f), [x, -0.3 + i * 0.12, 0], [0, 0, 0.6]); }
    part(p, cyl(0.07, 0.07, 0.2, 24), mat('chrome'), [0, 0.27, 0]); part(p, cyl(0.1, 0.1, 0.08, 24), dk, [0, 0.38, 0]);
    part(p, box(0.42, 0.06, 0.26, 0.012), dk, [0, 0.14, 0]);
    const cp = group(p, [0, -0.26, 0]);
    for (let i = 0; i < 5; i++) part(cp, cyl(0.022, 0.022, 0.36, 12), mat('copper'), [0, -0.0 + (i % 2) * 0.03, -0.1 + i * 0.05], [0, 0, PI / 2], [1, 0.5, 1]);
    part(cp, box(0.38, 0.1, 0.24, 0.006), mat('copper', 0xc87840), [0, 0.06, 0], [0, 0, 0], [1, 0.3, 1]);
    for (let i = 0; i < 6; i++) spark(p, [Math.sin(i) * 0.2, -0.22, 0.13], [Math.sin(i * 1.7), 0.3, 1], 0.08, 0xffe070);
    dial(p, [0.18, 0.42, 0.18], 0.05, 2.4, { face: 0xf0ece0 });
    part(p, pipe([[0.1, 0.38, 0.0], [0.34, 0.5, 0.06], [0.36, 0.1, 0.1]], 0.016, 20, 6), mat('rubber'));
    for (let i = 0; i < 3; i++) part(p, box(0.012, 0.06, 0.012, 0.002), mat('glow', 0xffffff), [-0.1 + i * 0.1, -0.08, 0.1], [0, 0, 0]);
  }, 22, 4),
  ACH_PRESS_50: A((g) => {
    const c = group(g, [0, 0, 0], [0, -0.55, 0]);
    const dk = mat('dark', 0x2a2e32);
    for (const z of [-0.16, 0.16]) part(c, box(0.96, 0.08, 0.03, 0.01), mat('paint', 0xe8b52a), [0, -0.04, z]);
    part(c, box(0.92, 0.03, 0.3, 0.008), mat('rubber', 0x1a1a1a), [0, 0.0, 0]);
    for (let i = 0; i < 12; i++) part(c, box(0.006, 0.032, 0.3, 0.001), mat('rubber', 0x333333), [-0.44 + i * 0.08, 0.002, 0]);
    for (const x of [-0.46, 0.46]) part(c, cyl(0.045, 0.045, 0.34, 20), mat('chrome'), [x, -0.01, 0], [PI / 2, 0, 0]);
    for (const x of [-0.4, 0.4]) for (const z of [-0.15, 0.15]) part(c, box(0.03, 0.3, 0.03, 0.006), dk, [x, -0.2, z]);
    for (let i = 0; i < 4; i++) { const x = -0.33 + i * 0.22; const ig = group(c, [x, 0.06, 0], [0, 0.2 * (i % 2), 0]); part(ig, slab([[-0.09, 0], [0.09, 0], [0.07, 0.07], [-0.07, 0.07]], 0.14, 0.008), i === 2 ? gold() : mat('copper'), [0, -0.045, 0]); }
    for (let i = 0; i < 4; i++) part(c, box(0.006, 0.03, 0.3, 0.001), mat('glow', 0xffffff), [-0.3 + i * 0.2, 0.15, 0.0], [0, 0, 0.4]);
    part(c, slab([[0, 0], [0.12, 0.08], [0.12, 0.03], [0.26, 0.03], [0.26, -0.03], [0.12, -0.03], [0.12, -0.08]], 0.02, 0.004), mat('glow', 0x48dc70), [-0.06, 0.32, 0.0], [0, 0, PI]);
  }, 26, 20),
  ACH_DOLLARS_1K: A((g) => {
    const nt = new THREE.MeshStandardMaterial({ map: noteTex(), roughness: 0.85 });
    const side = mat('paper', 0xc8dcb8);
    for (let k = 0; k < 3; k++) { const st = group(g, [-0.12 + k * 0.14, -0.2 + k * 0.13, -0.05 + k * 0.05], [0, -0.3 + k * 0.25, 0]); part(st, box(0.5, 0.12, 0.22, 0.006), side); part(st, new THREE.PlaneGeometry(0.5, 0.22), nt, [0, 0.061, 0], [-PI / 2, 0, 0]); part(st, box(0.1, 0.124, 0.224, 0.003), mat('paper', 0xe8c878), [0, 0, 0]); for (let i = 0; i < 6; i++) part(st, box(0.5, 0.002, 0.222, 0.0005), mat('paper', 0x9ab88a), [0, -0.05 + i * 0.02, 0]); }
    for (let i = 0; i < 5; i++) coin(g, [0.3, -0.32 + i * 0.032, 0.18], 0.08, [PI / 2, 0, 0], mat('chrome', 0xd8dce0));
    coin(g, [0.12, -0.3, 0.26], 0.08, [1.0, 0, 0.3], mat('chrome', 0xd8dce0));
  }, 18, 26),
  ACH_DOLLARS_10K: A((g) => {
    const bar = (p: V3, r: number) => { const b = group(g, p, [0, r, 0]); part(b, slab([[-0.15, 0], [0.15, 0], [0.12, 0.09], [-0.12, 0.09]], 0.14, 0.006), gold(), [0, 0, 0]); part(b, slab([[-0.11, 0.0], [0.11, 0.0], [0.11, 0.003], [-0.11, 0.003]], 0.08, 0.001), mat('brass', 0xd8a030), [0, 0.088, 0], [PI / 2, 0, 0]); return b; };
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { bar([-0.32 + r * 0.16 + i * 0.32, -0.3 + r * 0.1, 0.0], 0); bar([-0.32 + r * 0.16 + i * 0.32, -0.3 + r * 0.1, -0.16], 0); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; part(g, box(0.014, 0.1, 0.006, 0.001), mat('glow', 0xfff4c0), [Math.cos(a) * 0.5, 0.05 + Math.sin(a) * 0.3, 0.05], [0, 0, a - PI / 2]); }
    part(g, slab(circle(0.04, 4), 0.01, 0.002), mat('glow', 0xffffff), [0.08, 0.06, 0.1], [0, 0, 0.4]);
  }, 18, 16),
  ACH_FREIGHT: A((g) => {
    crate(g, [0, -0.1, 0], [0, -0.45, 0], 0.5, 0.42, 0.42);
    const rope = mat('cloth', 0xc8a060);
    const r = group(g, [0, -0.1, 0], [0, -0.45, 0]);
    part(r, box(0.52, 0.03, 0.44, 0.004), rope, [0, 0.02, 0], [0, 0, 0], [1, 1, 1]);
    part(r, box(0.03, 0.44, 0.44, 0.004), rope, [0.0, 0, 0]);
    for (const s of [-1, 1]) part(r, pipe([[0, 0.22, s * 0.05], [0, 0.4, s * 0.02], [0, 0.48, 0]], 0.015, 12, 6), rope);
    part(r, tor(0.06, 0.02, 20, 8, PI * 1.6), mat('steel', 0x8a9298), [0, 0.58, 0], [0, 0, PI * 1.2]); part(r, cyl(0.02, 0.02, 0.12, 10), mat('steel', 0x8a9298), [0, 0.66, 0]);
    part(r, cyl(0.006, 0.006, 0.3, 6), mat('steel'), [0, 0.86, 0]);
    part(r, box(0.14, 0.1, 0.004, 0.002), mat('paper', 0xf0e6c8), [0.13, -0.07, 0.215]); part(r, box(0.12, 0.02, 0.005, 0.001), mat('enamel', 0xc8301e), [0.13, -0.04, 0.216]);
  }, 22, 10),
  ACH_FREIGHT_25: A((g) => {
    const pl = group(g, [0, -0.34, 0], [0, -0.5, 0]);
    for (let i = 0; i < 5; i++) part(pl, box(0.7, 0.025, 0.1, 0.004), mat('wood', 0xc8a070), [0, 0.06, -0.24 + i * 0.12]);
    for (const x of [-0.3, 0, 0.3]) part(pl, box(0.08, 0.06, 0.6, 0.006), mat('wood', 0x9a7040), [x, 0.015, 0]);
    crate(pl, [-0.17, 0.25, -0.12], [0, 0, 0], 0.32, 0.36, 0.32); crate(pl, [0.17, 0.25, -0.12], [0, 0, 0], 0.32, 0.36, 0.32, 0x9a7a4a);
    crate(pl, [-0.17, 0.25, 0.18], [0, 0, 0], 0.32, 0.36, 0.28, 0xa88050); crate(pl, [0.17, 0.25, 0.18], [0, 0, 0], 0.32, 0.36, 0.28);
    crate(pl, [0.0, 0.62, 0.02], [0, 0.3, 0], 0.32, 0.36, 0.32, 0xd8a868);
    for (const x of [-0.08, 0.1]) { part(pl, box(0.04, 0.42, 0.68, 0.006), mat('cloth', 0xe8b52a), [x, 0.24, 0.03], [0, 0, 0], [1, 1, 1]); part(pl, box(0.04, 0.008, 0.66, 0.002), mat('cloth', 0xe8b52a), [x, 0.435, 0.03]); part(pl, box(0.06, 0.06, 0.02, 0.006), mat('chrome'), [x, 0.3, 0.37]); }
  }, 26, 14),
  ACH_VAN: A((g) => {
    const v = group(g, [0, 0, 0], [0, -0.6, 0]);
    const bd = mat('paint', 0x5a6a5a), dk = mat('dark', 0x2a2e32);
    part(v, box(0.62, 0.42, 0.4, 0.04), bd, [-0.12, 0.08, 0]);
    part(v, box(0.3, 0.3, 0.38, 0.04), bd, [0.3, 0.02, 0]); part(v, box(0.06, 0.18, 0.38, 0.03), bd, [0.42, 0.0, 0], [0, 0, 0.0]);
    part(v, box(0.02, 0.1, 0.3, 0.01), mat('glass', 0x8ab8d8), [0.31, 0.12, 0], [0, 0, -0.5]);
    part(v, box(0.006, 0.1, 0.3, 0.002), mat('dark', 0x1a2a3a), [0.305, 0.12, 0], [0, 0, -0.5]);
    for (const z of [-0.2, 0.2]) { part(v, box(0.16, 0.08, 0.006, 0.002), mat('dark', 0x1a2a3a), [0.32, 0.1, z]); for (let i = 0; i < 6; i++) part(v, box(0.012, 0.36, 0.008, 0.002), dk, [-0.38 + i * 0.1, 0.08, z]); rivets(v, Array.from({ length: 6 }, (_, i) => [-0.38 + i * 0.1, 0.27, z] as V3), 0.008, mat('steel'), [0, 0, 0]); }
    part(v, box(0.08, 0.1, 0.42, 0.02), dk, [0.46, -0.08, 0]); for (let i = 0; i < 4; i++) part(v, box(0.01, 0.07, 0.3, 0.002), mat('chrome'), [0.505, -0.06, -0.12 + i * 0.08], [0, PI / 2, 0], [1, 1, 0.1]);
    for (const z of [-0.14, 0.14]) jewel(group(v, [0.5, -0.0, z], [0, PI / 2, 0]), [0, 0, 0], 0.03, 0xfff0b0);
    for (const x of [-0.3, 0.28]) for (const z of [-0.2, 0.2]) { part(v, cyl(0.1, 0.1, 0.07, 24), mat('rubber'), [x, -0.16, z], [PI / 2, 0, 0]); part(v, cyl(0.05, 0.05, 0.075, 12), mat('steel'), [x, -0.16, z], [PI / 2, 0, 0]); }
    part(v, box(0.14, 0.1, 0.006, 0.002), gold(), [-0.12, 0.1, 0.205]); part(v, slab(circle(0.03, 6), 0.004, 0.001), mat('dark', 0x2a2e32), [-0.12, 0.1, 0.21]);
    part(v, box(0.08, 0.04, 0.04, 0.01), mat('glow', 0xff8a30), [-0.12, 0.32, 0]);
  }, 34, 12),
};
