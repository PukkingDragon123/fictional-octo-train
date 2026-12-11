// Achievement models, the gate and the lines (levels, multiplayer): each one modelled for its icon (kit.ts).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, pipe, helix, rivets, screw, nut, arc, spark, swirlTex } from './kit';
import { A, gold, tmat, grip, waves, jewel, glassB, fluidB, glints } from './parts';

const PI = Math.PI;

/** RETUNED: the gate ring spun up: a copper-wound steel ring in clamps on green yokes over a hazard plinth, its
 *  membrane swirling, arcs jumping the coils, the destination drum on the plinth */
function gateRing(): THREE.Object3D {
  const root = new THREE.Group();
  const g = group(root, [0, 0, 0], [0, 0, 0]);
  const C = new THREE.Vector3(0, 0.56, 0), R = 0.4;
  const steel = mat('dark', 0x4a5458), copper = mat('copper'), paint = mat('paint', 0x4e7a48), yellow = mat('paint', 0xe8b52a);
  const ring = group(g, [C.x, C.y, C.z]);
  part(ring, tor(R, 0.07, 80, 18), steel);
  part(ring, tor(R - 0.075, 0.018, 80, 10), mat('chrome'));
  part(ring, tor(R + 0.07, 0.012, 80, 8), mat('brass'));
  // the windings: 24 coils of three turns each round the ring's tube
  const z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2;
    const t = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
    for (let k = -1; k <= 1; k++) {
      const c = part(ring, tor(0.082, 0.011, 20, 6), copper, [Math.cos(a) * R + t.x * k * 0.022, Math.sin(a) * R + t.y * k * 0.022, 0]);
      c.quaternion.setFromUnitVectors(z, t);
    }
  }
  // the clamps: six green blocks bolted across the ring
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    const cl = group(ring, [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, a - PI / 2]);
    part(cl, box(0.1, 0.2, 0.19, 0.02), paint);
    part(cl, box(0.11, 0.03, 0.2, 0.008), yellow, [0, 0.085, 0]);
    nut(cl, [-0.025, -0.05, 0.1], 0.016); nut(cl, [0.025, -0.05, 0.1], 0.016);
    rivets(cl, [[-0.03, 0.04, 0.097], [0.03, 0.04, 0.097]], 0.008);
  }
  // the membrane and its core
  const sw = new THREE.MeshBasicMaterial({ map: swirlTex(['#0e2a4a', '#1a5a8a', '#2a8ac8', '#5ac8f0', '#a8f0ff', '#f0ffff']), toneMapped: false });
  const mem = part(ring, new THREE.CircleGeometry(R - 0.07, 64), sw, [0, 0, -0.01]); mem.castShadow = false;
  part(ring, ball(0.05, 16, 12), mat('glow', 0xf0ffff), [0, 0, 0.0]);
  // arcs over the coils
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * PI * 2 + 0.3, a1 = a0 + 0.55 + (i % 2) * 0.3;
    arc(ring, [Math.cos(a0) * (R - 0.06), Math.sin(a0) * (R - 0.06), 0.06], [Math.cos(a1) * (R - 0.05), Math.sin(a1) * (R - 0.05), 0.07], 11 + i * 7, 0.007, 0xd8f8ff, 8);
  }
  arc(ring, [Math.cos(2.4) * (R - 0.08), Math.sin(2.4) * (R - 0.08), 0.03], [0, 0, 0.02], 99, 0.006, 0xffffff, 9);
  // the yokes and the plinth
  for (const s of [-1, 1]) {
    const y = group(g, [s * 0.47, 0.28, 0]);
    part(y, box(0.12, 0.56, 0.24, 0.02), paint);
    part(y, box(0.16, 0.06, 0.28, 0.01), yellow, [0, 0.28, 0]);
    rivets(y, [[-0.035, 0.18, 0.122], [0.035, 0.18, 0.122], [-0.035, -0.12, 0.122], [0.035, -0.12, 0.122]], 0.009);
    part(y, cyl(0.035, 0.035, 0.1, 18), mat('steel'), [-s * 0.07, 0.28, 0], [0, 0, PI / 2]);
    part(g, pipe([[s * 0.47, 0.02, 0.14], [s * 0.5, 0.2, 0.2], [s * 0.42, 0.5, 0.16], [s * 0.33, 0.7, 0.1]], 0.02, 30, 8), mat('rubber', s > 0 ? 0x1c1c1e : 0x7a2a1a));
  }
  part(g, box(1.16, 0.12, 0.42, 0.02), steel, [0, -0.04, 0]);
  const haz = document.createElement('canvas'); haz.width = 256; haz.height = 32;
  const hc = haz.getContext('2d')!; hc.fillStyle = '#e8b52a'; hc.fillRect(0, 0, 256, 32); hc.fillStyle = '#17150f';
  for (let x = -32; x < 288; x += 32) { hc.beginPath(); hc.moveTo(x, 32); hc.lineTo(x + 16, 32); hc.lineTo(x + 32, 0); hc.lineTo(x + 16, 0); hc.fill(); }
  const ht = new THREE.CanvasTexture(haz); ht.colorSpace = THREE.SRGBColorSpace;
  part(g, box(1.12, 0.05, 0.01, 0.002), new THREE.MeshStandardMaterial({ map: ht, roughness: 0.6 }), [0, -0.04, 0.212]);
  for (let i = 0; i < 6; i++) screw(g, [-0.5 + i * 0.2, 0.005, 0.212], 0.011, i);
  // the destination drum on the plinth front
  const dr = group(g, [0, 0.06, 0.2]);
  part(dr, box(0.3, 0.1, 0.1, 0.015), paint);
  part(dr, cyl(0.04, 0.04, 0.2, 10), mat('enamel', 0xf0e8d0), [0, 0.01, 0.04], [0, 0, PI / 2]);
  part(dr, box(0.008, 0.03, 0.01, 0.002), mat('glow', 0xff4a30), [0, 0.01, 0.085]);
  for (const s of [-1, 1]) part(dr, cyl(0.046, 0.046, 0.02, 16), mat('brass'), [s * 0.11, 0.01, 0.04], [0, 0, PI / 2]);
  return root;
}

/** OPEN LINE: the switchboard's red host plug driven home into a brass jack, the coiled cord behind it, sparks at
 *  the tip, the line lamp lit and the call going out in rings */
function hostPlug(): THREE.Object3D {
  const root = new THREE.Group();
  const p = group(root, [0, 0, 0], [0.15, 0.25, -0.72]);
  p.scale.set(2.1, 1, 2.1);
  const red = mat('bakelite', 0xc02a1c), brass = mat('brass'), black = mat('bakelite', 0x121212);
  // the boot, the handle (ridged grip), the ferrule, the sleeve, the ring and the tip
  part(p, lathe([[0, 0], [0.03, 0], [0.034, 0.02], [0.04, 0.08], [0.05, 0.12], [0, 0.12]], 24), mat('rubber'));
  for (let i = 0; i < 4; i++) part(p, tor(0.035 + i * 0.003, 0.004, 24, 6), mat('rubber', 0x2a2a2a), [0, 0.03 + i * 0.022, 0], [PI / 2, 0, 0]);
  const prof: [number, number][] = [[0, 0.12], [0.056, 0.12]];
  for (let i = 0; i < 6; i++) { const y = 0.13 + i * 0.058; prof.push([0.064, y + 0.01], [0.058, y + 0.03], [0.066, y + 0.05]); }
  prof.push([0.062, 0.5], [0, 0.5]);
  part(p, lathe(prof, 36), red);
  part(p, cyl(0.07, 0.068, 0.012, 36), mat('enamel', 0xf0e8d0), [0, 0.33, 0]);
  part(p, cyl(0.068, 0.068, 0.06, 36), brass, [0, 0.53, 0]);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * PI * 2; part(p, box(0.007, 0.05, 0.008, 0.002), mat('brass', 0xc8984a), [Math.sin(a) * 0.069, 0.53, Math.cos(a) * 0.069], [0, a, 0]); }
  part(p, cyl(0.046, 0.05, 0.04, 28), black, [0, 0.58, 0]);
  part(p, cyl(0.03, 0.03, 0.18, 24), mat('brass', 0xe8c070), [0, 0.69, 0]);
  part(p, cyl(0.026, 0.026, 0.02, 20), black, [0, 0.79, 0]);
  part(p, cyl(0.028, 0.028, 0.04, 20), mat('brass', 0xe8c070), [0, 0.82, 0]);
  part(p, cyl(0.022, 0.022, 0.018, 20), black, [0, 0.849, 0]);
  part(p, lathe([[0, 0.858], [0.027, 0.858], [0.027, 0.88], [0.018, 0.905], [0, 0.912]], 20), mat('chrome'));
  // the coiled cord out of the boot, then loose
  part(p, helix(0.045, 0.012, 4, 0, -0.22), mat('rubber', 0x3a1612));
  part(p, pipe([[0.045, -0.22, 0], [0.0, -0.3, 0.04], [-0.06, -0.33, 0.1]], 0.012, 20, 8), mat('rubber', 0x3a1612));
  // the jack's mouth round the tip: a brass collar, the line lamp lit beside it
  part(p, cyl(0.05, 0.05, 0.05, 28, true), brass, [0, 0.89, 0]);
  part(p, tor(0.05, 0.008, 28, 8), mat('brass', 0xf0c868), [0, 0.915, 0], [PI / 2, 0, 0]);
  part(p, tor(0.05, 0.006, 28, 8), mat('brass', 0xa87a38), [0, 0.865, 0], [PI / 2, 0, 0]);
  const lamp = group(p, [0.075, 0.89, 0], [0, 0, -PI / 2]);
  part(lamp, cyl(0.026, 0.03, 0.02, 20), mat('chrome'));
  part(lamp, ball(0.021, 16, 10), mat('glow', 0x8affa0), [0, 0.014, 0]);
  // sparks round the tip
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2, d: V3 = [Math.cos(a), 0.35, Math.sin(a)];
    spark(p, [Math.cos(a) * 0.055, 0.93, Math.sin(a) * 0.055], d, 0.05 + (i % 3) * 0.02, i % 2 ? 0xfff0a0 : 0xc8ffd8);
  }
  // the call going out: arcs either side of the tip, facing the viewer
  root.updateMatrixWorld(true);
  const tip = p.localToWorld(new THREE.Vector3(0, 0.95, 0));
  const ax = p.localToWorld(new THREE.Vector3(0, 1.4, 0)).sub(tip); const th = Math.atan2(ax.y, ax.x);
  for (let k = 0; k < 3; k++) for (const side of [PI / 2, -PI / 2]) {
    const rr = part(root, tor(0.17 + k * 0.1, 0.02 - k * 0.003, 40, 8, 1.3), mat('glow', [0xc8ffd8, 0x8affa0, 0x48dc70][k]), [tip.x, tip.y, tip.z + 0.05], [0, 0, th + side - 0.65]);
    rr.castShadow = false;
  }
  return root;
}

const G = {
  ACH_GATE_OPEN: A((g) => {
    const k = group(g, [0, 0, 0], [0.2, -0.4, 0]);
    part(k, box(0.56, 0.5, 0.05, 0.02), mat('bakelite', 0x1a1a1c));
    rivets(k, [[-0.25, 0.22, 0.03], [0.25, 0.22, 0.03], [-0.25, -0.22, 0.03], [0.25, -0.22, 0.03]], 0.012);
    for (const x of [-0.08, 0.08]) { part(k, box(0.05, 0.08, 0.06, 0.008), mat('dark', 0x2a2e32), [x, -0.14, 0.05]); part(k, box(0.06, 0.1, 0.08, 0.006), mat('copper'), [x, 0.12, 0.06]); for (const s of [-1, 1]) part(k, box(0.008, 0.09, 0.07, 0.002), mat('copper'), [x + s * 0.02, 0.13, 0.08]); }
    const bl = group(k, [0, -0.13, 0.08], [0.95, 0, 0]);
    for (const x of [-0.08, 0.08]) part(bl, box(0.012, 0.36, 0.05, 0.004), mat('copper', 0xe89a60), [x, 0.18, 0]);
    part(bl, box(0.22, 0.03, 0.03, 0.008), mat('dark', 0x2a2e32), [0, 0.34, 0]); grip(bl, [0, 0.36, 0.06], [PI / 2, 0, 0], 0.14, 0.035, mat('bakelite', 0xc8301e), 2, mat('dark'));
    part(bl, cyl(0.016, 0.016, 0.2, 10), mat('chrome'), [0, 0.0, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 4; i++) arc(k, [-0.08 + (i % 2) * 0.16, 0.12, 0.12], [-0.08 + (i % 2) * 0.16 + Math.sin(i) * 0.06, 0.24, 0.24], 30 + i, 0.007, 0xd8f4ff, 5);
    for (let i = 0; i < 10; i++) spark(k, [(i % 2 ? 0.08 : -0.08), 0.14, 0.12], [Math.sin(i * 1.3), Math.cos(i * 1.3) + 0.5, 0.6], 0.08 + (i % 3) * 0.04, i % 2 ? 0xffe070 : 0xd8f4ff);
    jewel(k, [0.2, 0.16, 0.03], 0.022, 0x48dc70); jewel(k, [-0.2, 0.16, 0.03], 0.022, 0xff3020);
  }, 18, 6),
  ACH_GATE_LEVEL: A((g) => {
    const l = group(g, [0, 0, 0], [0, -0.3, -0.12]);
    part(l, box(0.96, 0.12, 0.08, 0.012), mat('paint', 0xe8b52a));
    for (let i = 0; i < 2; i++) part(l, box(0.96, 0.02, 0.082, 0.004), mat('dark', 0x3a3e42), [0, i ? 0.06 : -0.06, 0]);
    for (const x of [-0.42, 0.42]) part(l, box(0.06, 0.13, 0.084, 0.01), mat('rubber', 0x1a1a1a), [x, 0, 0]);
    const v = (x: number, rot: V3) => { const q = group(l, [x, 0, 0.0], rot); part(q, box(0.16, 0.08, 0.086, 0.004), mat('dark', 0x111111)); part(q, cyl(0.026, 0.026, 0.13, 16, true), glassB(), [0, 0, 0.0], [0, 0, PI / 2]); part(q, cyl(0.024, 0.024, 0.12, 16), fluidB(0x8aff4a), [0, 0, 0], [0, 0, PI / 2]); part(q, ball(0.017, 12, 8), mat('glow', 0xf8fff0), [0.01, 0.01, 0], [0, 0, 0], [1.6, 0.8, 0.9]); for (const s of [-1, 1]) part(q, box(0.004, 0.06, 0.088, 0.001), mat('dark', 0x111111), [s * 0.035, 0, 0]); };
    v(0, [0, 0, 0]);
    const q2 = group(l, [-0.25, 0, 0.0]); part(q2, cyl(0.05, 0.05, 0.088, 24), mat('dark', 0x111111), [0, 0, 0], [PI / 2, 0, 0]); part(q2, cyl(0.036, 0.036, 0.092, 20), fluidB(0x8aff4a), [0, 0, 0], [PI / 2, 0, 0]); part(q2, ball(0.012, 10, 8), mat('glow', 0xf8fff0), [0, 0.02, 0.04]);
    for (let i = 0; i < 9; i++) part(l, box(0.004, i % 3 ? 0.02 : 0.035, 0.004, 0.001), mat('dark', 0x111111), [0.15 + i * 0.03, 0.05, 0.041]);
    for (let i = 0; i < 5; i++) part(g, slab([[0, 0], [0.04, 0.06], [-0.04, 0.06]], 0.008, 0.002), mat('glow', 0x96ffb0), [-0.3 + i * 0.15, 0.2 + (i % 2) * 0.04, 0], [0, 0, PI]);
  }, 18, 12),
  ACH_GATE_FIVE: A((g) => {
    const br = gold();
    part(g, lathe([[0, -0.46], [0.16, -0.46], [0.17, -0.43], [0.06, -0.38], [0.04, -0.3], [0, -0.3]], 32), mat('wood', 0x5a3018));
    part(g, cyl(0.02, 0.02, 0.12, 10), br, [0, -0.3, 0]);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d')!;
    c.fillStyle = '#2a6a9a'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#d8c070';
    for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(((i * 61) % 256), 20 + ((i * 37) % 90), 10 + (i % 4) * 8, 6 + (i % 3) * 6, i, 0, PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1; for (let i = 0; i < 256; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke(); } for (let j = 0; j < 128; j += 32) { c.beginPath(); c.moveTo(0, j); c.lineTo(256, j); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const gl = group(g, [0, 0.0, 0], [0, 0, 0.41]);
    part(gl, ball(0.27, 40, 24), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), [0, 0, 0], [0, 1.2, 0]);
    part(gl, tor(0.3, 0.014, 48, 6), br, [0, 0, 0], [0, PI / 2, 0]); part(gl, cyl(0.008, 0.008, 0.68, 8), br, [0, 0, 0]);
    part(g, pipe([[0, -0.26, 0], [-0.1, -0.3, 0], [-0.3, -0.05, 0]], 0.014, 12, 5), br);
    for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.4; const p = group(gl, [Math.sin(a) * 0.27, Math.cos(a) * 0.2, 0.17], [0, 0, 0]); part(p, lathe([[0, 0], [0.014, 0.02], [0.016, 0.03], [0, 0.04]], 10), mat('enamel', 0xd8281a), [0, 0, 0.02], [PI / 2, 0, 0]); part(p, cyl(0.003, 0.003, 0.05, 4), mat('chrome'), [0, 0, -0.01], [PI / 2, 0, 0]); }
  }, 10, 6),
  ACH_GATE_PORTAL: A((g) => {
    const wd = mat('paint', 0x4a5a4a);
    for (const x of [-0.24, 0.24]) part(g, box(0.07, 0.86, 0.1, 0.01), wd, [x, 0, 0]);
    part(g, box(0.56, 0.07, 0.1, 0.01), wd, [0, 0.43, 0]); part(g, box(0.6, 0.04, 0.3, 0.006), mat('dark', 0x3a3e42), [0, -0.45, 0]);
    part(g, new THREE.PlaneGeometry(0.42, 0.8), tmat(swirlTex(['#2a1a5a', '#6a3ae8', '#48dcf0', '#c8f8ff']), 0, 0, true), [0, -0.01, 0.0]);
    for (let k = 0; k < 3; k++) part(g, tor(0.08 + k * 0.06, 0.008, 32, 4, PI * 1.5), mat('glow', [0xffffff, 0xb8f0ff, 0x8a6aff][k]), [0, 0.0, 0.02], [0, 0, k * 1.5]);
    const d = group(g, [-0.21, 0, 0.05], [0, -1.15, 0]);
    part(d, box(0.42, 0.8, 0.035, 0.01), mat('wood', 0x8a5a2e), [0.21, -0.01, 0]); for (const y of [-0.2, 0.2]) part(d, box(0.34, 0.26, 0.01, 0.004), mat('wood', 0x6a4220), [0.21, y, 0.02]);
    part(d, ball(0.025, 12, 8), gold(), [0.37, 0.0, 0.03]);
    for (let i = 0; i < 8; i++) part(g, ball(0.012 + (i % 3) * 0.006, 8, 6), mat('glow', [0x48dcf0, 0xc8a8ff][i % 2]), [0.3 + Math.sin(i * 1.7) * 0.06, -0.3 + i * 0.09, 0.08]);
  }, 32, 4),
  ACH_JOIN: A((g) => {
    const h = group(g, [0, 0, 0], [0, -0.35, 0]);
    part(h, tor(0.28, 0.03, 48, 10, PI), mat('dark', 0x2a2e32), [0, 0.0, 0]);
    part(h, tor(0.28, 0.034, 48, 10, PI * 0.6), mat('cloth', 0x5a3a1e), [0, 0.0, 0], [0, 0, PI * 0.2]);
    for (const s of [-1, 1]) { const c = group(h, [s * 0.3, -0.04, 0], [0, s * 0.0, 0]); part(c, cyl(0.12, 0.12, 0.08, 28), mat('bakelite', 0x1a1a1c), [0, 0, 0], [0, 0, PI / 2]); part(c, cyl(0.11, 0.11, 0.05, 28), mat('cloth', 0x3a2a1e), [-s * 0.06, 0, 0], [0, 0, PI / 2]); part(c, cyl(0.06, 0.06, 0.01, 20), mat('chrome'), [s * 0.045, 0, 0], [0, 0, PI / 2]); part(c, box(0.03, 0.08, 0.03, 0.006), mat('chrome'), [0, 0.12, 0]); }
    part(h, pipe([[-0.34, -0.06, 0.0], [-0.3, -0.2, 0.12], [-0.1, -0.26, 0.2], [0.04, -0.22, 0.22]], 0.014, 24, 6), mat('chrome', 0xd8dcdc));
    part(h, ball(0.04, 14, 10), mat('rubber', 0x1a1a1a), [0.06, -0.21, 0.22]);
    part(g, pipe([[0.34, -0.12, 0.05], [0.36, -0.3, 0.15], [0.2, -0.45, 0.25], [-0.1, -0.48, 0.2]], 0.012, 30, 6), mat('rubber', 0x2a2a2a));
    part(g, cyl(0.02, 0.02, 0.1, 12), mat('chrome'), [-0.16, -0.48, 0.2], [0, 0, PI / 2]);
    waves(g, [0, 0.2, 0.05], PI / 2, 3, 0.1, 0.07, [0xd8ffe0, 0x96ffb0, 0x48dc70]);
  }, 14, -4),
  ACH_CREW: A((g) => {
    const cs = [0xe8b52a, 0xd8601e, 0x2a8a3a, 0xf0ece0];
    const at: [number, number, number, number][] = [[-0.22, 0.12, -0.2, 0.25], [0.24, 0.12, -0.2, -0.2], [-0.24, -0.1, 0.22, 0.1], [0.22, -0.1, 0.22, -0.15]];
    cs.forEach((c, i) => {
      const [x, y, z, r] = at[i];
      const h = group(g, [x, y, z], [0, -PI / 2 + r, 0.1 * (i % 2 ? 1 : -1)]);
      const en = mat('enamel', c);
      part(h, new THREE.SphereGeometry(0.2, 36, 18, 0, PI * 2, 0, PI / 2), en, [0, 0, 0], [0, 0, 0], [1, 1.2, 1.18]);
      part(h, slab([...circle(0.21, 32).map(([a, b]) => [a, b * 1.18] as [number, number])], 0.014, 0.004), en, [0, 0.005, 0], [PI / 2, 0, 0]);
      part(h, slab([[-0.17, 0], [0.17, 0], [0.13, 0.13], [-0.13, 0.13]], 0.014, 0.004), en, [0, 0.005, 0.2], [PI / 2, 0, 0]);
      part(h, box(0.05, 0.035, 0.44, 0.014), en, [0, 0.235, 0], [0, 0, 0]);
      part(h, tor(0.2, 0.008, 36, 4), mat('dark', 0x1a1a1a), [0, 0.02, 0], [PI / 2, 0, 0], [1, 1.18, 1]);
    });
  }, 18, 16),
  ACH_GIVE: A((g) => {
    const d = group(g, [0, -0.05, 0], [0, -0.35, 0.05]);
    part(d, cyl(0.2, 0.2, 0.7, 32), mat('cloth', 0x4a5a3a), [0, 0, 0], [0, 0, PI / 2], [1, 1, 0.9]);
    for (const x of [-0.35, 0.35]) { part(d, ball(0.2, 32, 12), mat('cloth', 0x4a5a3a), [x, 0, 0], [0, 0, 0], [0.12, 1, 0.9]); part(d, tor(0.19, 0.012, 32, 6), mat('cloth', 0x2a3a24), [x * 0.96, 0, 0], [0, PI / 2, 0], [1, 1, 0.9]); }
    part(d, box(0.6, 0.01, 0.01, 0.002), mat('steel', 0xc0c4c8), [0, 0.18, 0.04]); for (let i = 0; i < 20; i++) part(d, box(0.012, 0.016, 0.012, 0.002), mat('steel', 0x8a9298), [-0.29 + i * 0.03, 0.18, 0.045]);
    for (const x of [-0.14, 0.14]) { part(d, pipe([[x, 0.17, -0.06], [x * 0.9, 0.34, -0.02], [x * 0.9, 0.34, 0.06], [x, 0.17, 0.1]], 0.016, 20, 6), mat('cloth', 0x2a2a2a)); part(d, box(0.05, 0.36, 0.005, 0.002), mat('cloth', 0x2a2a2a), [x, -0.02, 0.18]); }
    part(d, box(0.16, 0.12, 0.004, 0.003), mat('enamel', 0xc8301e), [0.0, -0.04, 0.183]); part(d, box(0.08, 0.016, 0.005, 0.001), mat('enamel', 0xf0ece0), [0, -0.04, 0.186]); part(d, box(0.016, 0.08, 0.005, 0.001), mat('enamel', 0xf0ece0), [0, -0.04, 0.186]);
    part(g, slab([[0, 0], [0.14, 0.1], [0.14, 0.04], [0.28, 0.04], [0.28, -0.04], [0.14, -0.04], [0.14, -0.1]], 0.03, 0.006), mat('glow', 0x48dc70), [0.2, 0.36, 0.0], [0, 0, PI]);
  }, 22, 10),
  ACH_INVITE: A((g) => {
    const p = group(g, [0, -0.1, 0], [0, -0.3, 0]);
    const bk = mat('bakelite', 0xe8dcc0);
    part(p, lathe([[0, 0], [0.3, 0], [0.3, 0.04], [0.24, 0.2], [0.2, 0.22], [0, 0.22]], 36), bk, [0, -0.2, 0], [0, 0, 0], [1, 1, 0.8]);
    const dl = group(p, [0, 0.0, 0.12], [-0.75, 0, 0]);
    part(dl, cyl(0.15, 0.15, 0.02, 32), mat('chrome'), [0, 0, 0], [PI / 2, 0, 0]); part(dl, cyl(0.055, 0.055, 0.024, 24), mat('paper', 0xf0e6c8), [0, 0, 0.002], [PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = -0.4 + (i / 10) * PI * 1.6; part(dl, cyl(0.022, 0.022, 0.026, 14), mat('dark', 0x050505), [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.002], [PI / 2, 0, 0]); }
    part(dl, box(0.012, 0.05, 0.02, 0.003), mat('chrome'), [0.12, -0.1, 0.02], [0, 0, 0.7]);
    const r = group(p, [0, 0.12, -0.02], [0.18, 0, 0.12]);
    part(r, pipe([[-0.26, 0.0, 0], [-0.18, 0.08, 0], [0.18, 0.08, 0], [0.26, 0.0, 0]], 0.04, 30, 10), bk);
    for (const s of [-1, 1]) part(r, lathe([[0, 0], [0.08, 0.0], [0.09, 0.03], [0.05, 0.08]], 24), bk, [s * 0.26, -0.03, 0], [PI, 0, 0]);
    for (const x of [-0.3, 0.3]) for (const z of [-0.04, 0.04]) part(p, box(0.03, 0.08, 0.02, 0.006), bk, [x * 0.85, 0.06, z]);
    part(p, pipe([[0.26, -0.16, -0.1], [0.4, -0.24, 0.0], [0.38, -0.32, 0.1]], 0.012, 16, 5), mat('cloth', 0x2a2a2a));
    waves(g, [0, 0.24, 0], 0.0, 3, 0.36, 0.07); waves(g, [0, 0.24, 0], PI, 3, 0.36, 0.07);
  }, 14, 20),
};

export const GATE: Record<string, AchModel> = {
  ...G,
  ACH_GATE_TUNE: { build: gateRing, view: { yaw: -26, pitch: -9, fov: 30 } },
  ACH_HOST: { build: hostPlug, view: { yaw: 18, pitch: -12, fov: 30 } },
};
