// Achievement models, the field (the levels of the backrooms): each one modelled for its icon from the kit.
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, pipe, rivets, screw } from './kit';
import { PI, A, gold, sheet, smoke, chain, leaf, jewel } from './parts';

/** a pushpin, point down along -y */
function pin(g: THREE.Object3D, p: V3, rot: V3, col = 0xd8281a, s = 1) {
  const q = group(g, p, rot, s);
  part(q, cyl(0.004, 0.0, 0.06, 6), mat('chrome'), [0, -0.03, 0]);
  part(q, lathe([[0.0, 0], [0.04, 0.0], [0.042, 0.012], [0.02, 0.02], [0.018, 0.06], [0.032, 0.07], [0.032, 0.085], [0, 0.088]], 20), mat('enamel', col));
  return q;
}

export const FIELD: Record<string, AchModel> = {
  ACH_WAY_OUT: A((g) => {
    const s = group(g, [0, -0.05, 0], [0, -0.3, 0]);
    part(s, box(0.7, 0.36, 0.1, 0.02), mat('enamel', 0xe8ecec));
    part(s, box(0.64, 0.3, 0.02, 0.01), mat('glow', 0x2ad85a), [0, 0, 0.05]);
    part(s, slab([[-0.2, 0.03], [0.02, 0.03], [0.02, 0.09], [0.14, 0], [0.02, -0.09], [0.02, -0.03], [-0.2, -0.03]], 0.02, 0.004), mat('glow', 0xf4fff4), [0.06, 0, 0.06]);
    part(s, box(0.08, 0.2, 0.02, 0.004), mat('glow', 0xf4fff4), [-0.23, -0.0, 0.06]); part(s, box(0.06, 0.17, 0.024, 0.004), mat('glow', 0x2ad85a), [-0.23, -0.015, 0.062]);
    for (const x of [-0.25, 0.25]) chain(g, [[x * 0.95, 0.14, 0], [x, 0.3, 0], [x * 1.02, 0.5, 0]], 0.03, mat('steel'));
    part(g, box(0.8, 0.03, 0.14, 0.006), mat('dark', 0x3a3e42), [0, 0.52, 0]);
    part(s, ball(0.5, 24, 8), mat('glow', 0x8affa8), [0, -0.3, 0.2], [0, 0, 0], [0.7, 0.01, 0.3]);
    rivets(s, [[-0.32, 0.15, 0.05], [0.32, 0.15, 0.05], [-0.32, -0.15, 0.05], [0.32, -0.15, 0.05]], 0.01);
  }, 22, -6),
  ACH_HOLE: A((g) => {
    const f = group(g, [0, 0, 0], [0, 0.3, 0]);
    const hole: [number, number][] = circle(0.27, 20).map(([x, y], i) => [x * (1 + Math.sin(i * 2.7) * 0.16), y * (1 + Math.cos(i * 3.1) * 0.16)] as [number, number]);
    part(f, slab([[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]], 0.08, 0.01, [hole.slice().reverse()]), mat('cloth', 0xb8a058), [0, 0, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) part(f, box(0.006, 0.084, 1.1, 0.001), mat('cloth', 0x8a7838), [-0.48 + i * 0.12, 0.0, 0]);
    part(f, slab(hole.map(([x, y]) => [x * 1.06, y * 1.06] as [number, number]), 0.5, 0.0, [hole.slice().reverse()]), mat('paint', 0x5a4a32), [0, -0.27, 0], [PI / 2, 0, 0]);
    part(f, cyl(0.3, 0.3, 0.01, 24), mat('dark', 0x000000), [0, -0.12, 0]);
    for (let i = 0; i < 7; i++) part(f, box(0.06 + (i % 3) * 0.03, 0.03, 0.06, 0.006), mat('paint', 0xd8c890), [Math.sin(i * 0.9) * 0.36, 0.05, Math.cos(i * 0.9) * 0.36], [i, i, 0]);
    const rope = mat('cloth', 0xd8401e);
    part(f, pipe([[0.5, 0.05, -0.42], [0.3, 0.06, -0.24], [0.12, 0.05, -0.12], [0.03, -0.05, -0.03], [0.0, -0.4, 0.0]], 0.026, 40, 8), rope);
    for (let k = 0; k < 4; k++) part(f, tor(0.12 - k * 0.014, 0.024, 28, 8), rope, [0.42, 0.07 + k * 0.042, -0.4], [PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) part(f, pipe([[-0.05 + i * 0.05, -0.1, 0.12], [-0.05 + i * 0.05, -0.3, 0.12]], 0.006, 2, 4), mat('glow', 0xfff4c0));
  }, 24, 46),
  ACH_LEVELS_5: A((g) => {
    const m = group(g, [0, 0, 0], [-0.95, 0, 0.18]);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const c = cv.getContext('2d')!;
    c.fillStyle = '#efe2b8'; c.fillRect(0, 0, 256, 192); c.strokeStyle = '#7a9a5a'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 120); c.bezierCurveTo(60, 60, 120, 160, 256, 80); c.stroke();
    c.strokeStyle = '#5a8ac8'; c.lineWidth = 8; c.beginPath(); c.moveTo(40, 0); c.bezierCurveTo(80, 80, 30, 120, 90, 192); c.stroke();
    c.fillStyle = '#c8b080'; for (let i = 0; i < 7; i++) c.fillRect(120 + (i % 3) * 30, 20 + Math.floor(i / 3) * 26, 22, 18);
    c.strokeStyle = '#c8301e'; c.lineWidth = 4; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(30, 170); c.bezierCurveTo(90, 120, 140, 150, 200, 60); c.stroke();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 4; i++) { const pn = group(m, [-0.27 + i * 0.18, 0, 0], [0, (i % 2 ? -1 : 1) * 0.28, 0]); const t = tex.clone(); t.offset.set(i / 4, 0); t.repeat.set(0.25, 1); t.needsUpdate = true; part(pn, new THREE.PlaneGeometry(0.18, 0.52), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide })); }
    pin(g, [0.1, 0.12, 0.02], [0.3, 0, -0.3], 0xd8281a, 2.2);
  }, 12, 38),
  ACH_LEVELS_15: A((g) => {
    const s = group(g, [0, 0, 0], [0, -0.4, 0]);
    part(s, box(0.66, 0.46, 0.22, 0.04), mat('cloth', 0x8a5a2e));
    for (const y of [-0.23, 0.23]) part(s, box(0.68, 0.02, 0.24, 0.008), mat('dark', 0x3a2414), [0, y, 0]);
    for (const x of [-0.2, 0.2]) { part(s, box(0.05, 0.48, 0.235, 0.008), mat('cloth', 0x5a3a1e), [x, 0, 0]); part(s, box(0.06, 0.05, 0.02, 0.006), gold(), [x, 0.08, 0.12]); }
    for (const [x, y] of [[-0.33, -0.23], [0.33, -0.23], [-0.33, 0.23], [0.33, 0.23]] as [number, number][]) part(s, box(0.05, 0.05, 0.23, 0.012), gold(), [x, y, 0]);
    part(s, tor(0.07, 0.016, 20, 6, PI), mat('cloth', 0x3a2414), [0, 0.25, 0]);
    const st: [number, number, number, number, number][] = [[-0.08, 0.12, 0.1, 0.08, 0xc8301e], [0.1, -0.1, 0.12, 0.09, 0x2a6ab8], [-0.1, -0.12, 0.08, 0.08, 0xe8b52a], [0.0, 0.02, 0.07, 0.07, 0x2a8a3a], [0.09, 0.13, 0.06, 0.06, 0xf0ece0], [-0.02, -0.15, 0.05, 0.05, 0xc06af0]];
    st.forEach(([x, y, w, h, c], i) => { if (i % 2) part(s, slab(circle(w / 2, 20), 0.004, 0.001), mat('paper', c), [x, y, 0.111]); else part(s, box(w, h, 0.004, 0.003), mat('paper', c), [x, y, 0.111], [0, 0, (i - 2) * 0.15]); });
    part(s, box(0.03, 0.03, 0.004, 0.001), mat('paper', 0x2a2a2a), [-0.08, 0.12, 0.114]);
  }, 22, -6),
  ACH_DEPTH: A((g) => {
    const a = group(g, [0, -0.05, 0], [0, 0.3, 0.12]);
    const ir = mat('steel', 0xc0c8d0);
    part(a, cyl(0.035, 0.035, 0.66, 16), ir, [0, 0.0, 0]);
    part(a, box(0.36, 0.05, 0.05, 0.015), ir, [0, 0.22, 0]); for (const x of [-0.18, 0.18]) part(a, ball(0.04, 12, 8), ir, [x, 0.22, 0]);
    part(a, tor(0.06, 0.018, 20, 8), ir, [0, 0.38, 0]);
    part(a, tor(0.28, 0.035, 40, 10, PI), ir, [0, -0.04, 0], [0, 0, PI]);
    for (const s of [-1, 1]) part(a, slab([[0, 0], [0.1, 0.03], [0.02, 0.12]], 0.05, 0.01), ir, [s * 0.27, -0.05, 0], [0, s > 0 ? 0 : PI, s > 0 ? 0.3 : 0.3]);
    chain(g, [[0.0, 0.42, 0], [0.12, 0.55, 0.05], [0.3, 0.58, 0.1]], 0.04, mat('brass'));
    for (let i = 0; i < 7; i++) part(g, ball(0.02 + (i % 3) * 0.01, 10, 8), mat('glass', 0xd8f4ff), [-0.3 + Math.sin(i) * 0.05, -0.1 + i * 0.09, 0.1]);
    for (let i = 0; i < 7; i++) part(g, ball(0.02 + (i % 3) * 0.01, 10, 8), mat('glow', 0xb8e8ff), [-0.3 + Math.sin(i) * 0.05, -0.1 + i * 0.09, 0.08], [0, 0, 0], [0.4, 0.4, 0.4]);
  }, 12, -6),
  ACH_LORE: A((g) => {
    const b = group(g, [0, 0, 0], [0, -0.25, 0]);
    part(b, box(0.7, 0.6, 0.04, 0.01), mat('cloth', 0xa87a48));
    for (const s of [-1, 1]) { part(b, box(0.76, 0.05, 0.06, 0.01), mat('wood', 0x5a3018), [0, s * 0.32, 0]); part(b, box(0.05, 0.68, 0.06, 0.01), mat('wood', 0x5a3018), [s * 0.37, 0, 0]); }
    const n = group(b, [0.02, -0.02, 0.03], [0, 0, -0.12]);
    part(n, new THREE.PlaneGeometry(0.38, 0.44, 6, 6), new THREE.MeshStandardMaterial({ map: sheet(23, '#2a2418', '#f4ecd0'), roughness: 0.9, side: THREE.DoubleSide }));
    part(n, slab([[0.12, -0.22], [0.19, -0.22], [0.19, -0.15]], 0.004, 0.0), mat('paper', 0xd8ccb0), [0, 0, 0.004]);
    pin(n, [0, 0.18, 0.01], [PI / 2 - 0.3, 0, 0], 0xd8281a, 1.6);
    leaf(b, [-0.24, 0.14, 0.03], [0, 0, 0.3], 0.14, 0.12, 0xe8d860, 0.003); pin(b, [-0.24, 0.17, 0.04], [PI / 2 - 0.3, 0, 0], 0x2a6ab8, 1.1);
  }, 8, -4),
  ACH_LORE_25: A((g) => {
    const t = group(g, [0, -0.1, 0], [0.1, -0.35, 0]);
    const bd = mat('enamel', 0x2a3a3a);
    part(t, box(0.66, 0.16, 0.42, 0.05), bd, [0, -0.1, 0]);
    part(t, box(0.56, 0.14, 0.2, 0.04), bd, [0, 0.0, -0.12], [-0.3, 0, 0]);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9 - (r % 2); c++) { const x = -0.24 + c * 0.06 + (r % 2) * 0.03, z = 0.17 - r * 0.06; part(t, cyl(0.004, 0.004, 0.05, 6), mat('chrome'), [x, -0.03, z]); part(t, cyl(0.022, 0.022, 0.016, 14), mat('enamel', 0xf0ece0), [x, 0.0, z]); part(t, tor(0.022, 0.005, 14, 4), mat('chrome'), [x, 0.0, z], [PI / 2, 0, 0]); }
    part(t, box(0.18, 0.02, 0.04, 0.008), mat('enamel', 0xf0ece0), [0, -0.02, 0.24]);
    part(t, cyl(0.05, 0.05, 0.72, 24), mat('rubber'), [0, 0.13, -0.16], [0, 0, PI / 2]);
    for (const x of [-0.38, 0.38]) part(t, cyl(0.06, 0.06, 0.04, 20), mat('chrome'), [x, 0.13, -0.16], [0, 0, PI / 2]);
    part(t, box(0.12, 0.02, 0.02, 0.006), mat('chrome'), [-0.44, 0.15, -0.12], [0, 0, 0.4]);
    leaf(t, [0, 0.3, -0.22], [-0.25, 0, 0], 0.4, 0.34, sheet(5), 0.003);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI - PI; part(t, box(0.006, 0.1, 0.004, 0.001), mat('dark', 0x111111), [Math.cos(a) * 0.08, 0.04 + Math.sin(a) * -0.06, -0.02], [0, 0, a + PI / 2]); }
  }, 22, 22),
  ACH_ANOMALY: A((g) => {
    const cs = [0xff3ac8, 0x3af0ff, 0xf0f0f0, 0x2a2a3a, 0xff3ac8, 0xfff04a];
    let k = 0;
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 2) continue;
      k++; if ((k * 7) % 11 === 0) continue;
      const sh = (y === 1 ? 0.06 : y === -1 ? -0.05 : 0) + ((k * 13) % 17 === 0 ? 0.12 : 0);
      const c = (k * 5) % 9 < 5 ? 0x5a5a6a : cs[k % 6];
      part(g, box(0.1, 0.1, 0.1, 0.004), c === 0x5a5a6a ? mat('dark', 0x4a4e5a) : mat('glow', c), [x * 0.1 + sh, y * 0.1, z * 0.1]);
    }
    for (let i = 0; i < 8; i++) part(g, box(0.05, 0.05, 0.05, 0.002), mat('glow', cs[i % 2]), [0.3 + (i % 3) * 0.07, 0.1 + i * 0.05, -0.05 + (i % 2) * 0.1]);
    for (let i = 0; i < 3; i++) part(g, box(0.7, 0.012, 0.012, 0.001), mat('glow', cs[i % 2]), [-0.05 + i * 0.05, -0.08 + i * 0.12, 0.27]);
  }, 32, 24),
  ACH_TRANSPORT: A((g) => {
    const l = group(g, [0, 0, 0], [0, -0.6, 0]);
    const bk = mat('enamel', 0x1e2a24), rd = mat('enamel', 0xb82a1e);
    part(l, cyl(0.17, 0.17, 0.6, 32), bk, [0.08, 0.0, 0], [0, 0, PI / 2]);
    for (const x of [-0.12, 0.1, 0.3]) part(l, tor(0.172, 0.012, 32, 6), gold(), [x, 0, 0], [0, PI / 2, 0]);
    part(l, cyl(0.172, 0.172, 0.02, 32), mat('dark', 0x2a2e32), [0.39, 0, 0], [0, 0, PI / 2]); jewel(group(l, [0.4, 0.06, 0], [0, PI / 2, 0]), [0, 0, 0], 0.045, 0xfff0a0);
    part(l, lathe([[0.05, 0], [0.04, 0.12], [0.08, 0.2], [0.09, 0.22]], 20), bk, [0.28, 0.15, 0]);
    part(l, box(0.28, 0.4, 0.34, 0.02), bk, [-0.34, 0.08, 0]); part(l, box(0.34, 0.04, 0.4, 0.01), rd, [-0.34, 0.3, 0]);
    for (const z of [-0.171, 0.171]) part(l, box(0.12, 0.12, 0.004, 0.004), mat('glow', 0xfff0b0), [-0.34, 0.14, z]);
    part(l, box(0.86, 0.06, 0.32, 0.01), rd, [-0.04, -0.2, 0]);
    for (const x of [-0.34, -0.1, 0.16]) for (const z of [-0.17, 0.17]) { part(l, cyl(x < -0.2 ? 0.11 : 0.08, x < -0.2 ? 0.11 : 0.08, 0.04, 24), rd, [x, -0.25, z], [PI / 2, 0, 0]); part(l, cyl(0.03, 0.03, 0.05, 12), mat('chrome'), [x, -0.25, z], [PI / 2, 0, 0]); }
    part(l, slab([[0, 0], [0.16, 0], [0, 0.14]], 0.3, 0.01), mat('chrome'), [0.39, -0.33, 0]);
    smoke(g, [-0.05, 0.4, 0.1], 5, 0.06, 0xe8e4dc);
    part(l, pipe([[-0.2, 0.28, 0.17], [0.38, 0.14, 0.17]], 0.008, 4, 4), gold());
  }, 34, 8),
};
