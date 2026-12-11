// Achievement models, the unit (its deaths, its body, its band): each one modelled for its icon (kit.ts).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, ball, tor, lathe, slab, circle, helix, pipe, rivets, screw, nut, spark, arc, screenTex } from './kit';
import { A, gold, tmat, stripes, sheet, flame, smoke, chain, dial, coin, book, leaf, bulb, tag, grip, waves, jewel, band, glassB, fluidB, glints, screen } from './parts';

const PI = Math.PI;

/** a run of band: a curved segment of the cuff (rectangular section) from phi0 to phi1 round Y */
function cuff(r0: number, r1: number, h: number, phi0: number, phi1: number): THREE.BufferGeometry {
  const pts = [[r0, -h / 2], [r1 - 0.01, -h / 2], [r1, -h / 2 + 0.01], [r1, h / 2 - 0.01], [r1 - 0.01, h / 2], [r0, h / 2], [r0, -h / 2]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 40, phi0, phi1 - phi0);
  g.computeVertexNormals();
  return g;
}

/** EARLY TERMINATION: the BAILIFF band going off on the wrist: the cuff blown open at the back, its plates torn,
 *  wires spilling with hot ends, shards and sparks out of the break, the module's screen cracked on a flat line */
function bandBlast(): THREE.Object3D {
  const root = new THREE.Group();
  const b = group(root, [0, 0, 0], [-0.12, 0.38, 0.06]);
  const steel = mat('dark', 0x40464a), plate = mat('steel', 0x7a8286), rubber = mat('rubber', 0x222426);
  // the cuff: two halves pried apart from the break at the back (phi = PI)
  const halves: [number, number, number][] = [[0.25, PI - 0.22, 0.14], [PI + 0.22, PI * 2 - 0.25, -0.14]];
  halves.forEach(([p0, p1, open], hi) => {
    const h = group(b, [0, 0, 0], [0, open, 0]);
    h.position.set(Math.sin(open) * 0.05, 0, -0.02);
    part(h, cuff(0.2, 0.228, 0.1, p0, p1), rubber);
    // armour plates riveted along the cuff, the last ones bent out at the break
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = p0 + ((i + 0.5) / n) * (p1 - p0);
      const torn = (hi === 0 && i === n - 1) || (hi === 1 && i === 0);
      const pl = group(h, [Math.sin(a) * 0.236, 0, Math.cos(a) * 0.236], [0, a, 0]);
      const t = part(pl, box(0.07, 0.085, 0.016, 0.006), plate, [0, 0, 0], torn ? [0.4 * (hi ? 1 : -1), 0.5, 0.3] : [0, 0, 0]);
      if (torn) t.position.set(0.02 * (hi ? -1 : 1), 0.01, 0.03);
      rivets(pl, [[-0.025, 0.03, 0.009], [0.025, 0.03, 0.009], [-0.025, -0.03, 0.009], [0.025, -0.03, 0.009]], 0.006, mat('steel', 0xb8bcc0));
    }
    // the torn end: wires spilling out with glowing tips
    const a = hi === 0 ? p1 : p0, sx = Math.sin(a) * 0.214, sz = Math.cos(a) * 0.214;
    const cols = [0xc8301e, 0xe8b52a, 0xc8301e, 0x1a1a1a, 0xe8b52a];
    cols.forEach((c, k) => {
      const dir = hi === 0 ? 1 : -1;
      const p: V3[] = [[sx, -0.03 + k * 0.015, sz], [sx + dir * 0.04 + k * 0.01, -0.02 + k * 0.03, sz - 0.05], [sx + dir * (0.05 + k * 0.025), 0.04 + k * 0.035, sz - 0.12 - k * 0.01]];
      part(h, pipe(p, 0.0055, 20, 6), mat('rubber', c));
      part(h, cyl(0.004, 0.001, 0.025, 6), mat('glow', 0xffa040), p[2], [0.6, 0, dir * 0.8]);
    });
  });
  // the module on the front of the cuff: a bevelled housing, a cracked screen on a flat line, screws, the red lamp
  const m = group(b, [0, 0, 0.245]);
  part(m, box(0.24, 0.15, 0.07, 0.02), steel, [0, 0, 0]);
  part(m, box(0.2, 0.11, 0.02, 0.008), mat('dark', 0x1a1c1e), [0, 0, 0.035]);
  const scr = screenTex('flat', '#ff3a22');
  const cv = scr.image as HTMLCanvasElement, c = cv.getContext('2d')!;
  c.strokeStyle = 'rgba(255,240,230,0.85)'; c.lineWidth = 2;
  const crack = (x: number, y: number, segs: [number, number][]) => { c.beginPath(); c.moveTo(x, y); for (const [dx, dy] of segs) { x += dx; y += dy; c.lineTo(x, y); } c.stroke(); };
  crack(86, 20, [[-10, 8], [-6, 12], [-14, 6], [-8, 14], [-18, 4]]); crack(76, 28, [[10, 10], [6, 14], [14, 4]]); crack(86, 20, [[12, -8], [10, -10]]); crack(62, 46, [[-20, 10], [-10, 18]]);
  scr.needsUpdate = true;
  part(m, new THREE.PlaneGeometry(0.17, 0.085), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false }), [0, 0, 0.046]);
  part(m, new THREE.PlaneGeometry(0.17, 0.085), mat('glass'), [0, 0, 0.048]);
  for (const [x, y] of [[-0.1, -0.055], [0.1, -0.055], [-0.1, 0.055], [0.1, 0.055]] as [number, number][]) screw(m, [x, y, 0.036], 0.009, x * 20 + y);
  part(m, box(0.25, 0.022, 0.06, 0.006), mat('paint', 0xe8b52a), [0, 0.086, -0.004]);
  for (let i = 0; i < 6; i++) part(m, box(0.014, 0.024, 0.062, 0.002), mat('paint', 0x17150f), [-0.1 + i * 0.04, 0.086, -0.004], [0, 0, 0.6]);
  part(m, cyl(0.016, 0.018, 0.02, 16), mat('chrome'), [0.08, 0.104, 0]);
  part(m, ball(0.014, 14, 10), mat('glow', 0xff3020), [0.08, 0.118, 0]);
  for (let i = 0; i < 5; i++) part(m, box(0.004, 0.03, 0.006, 0.001), mat('dark', 0x0c0c0c), [-0.12 + 0.002, -0.02 + i * 0.01, 0.0], [0, PI / 2, 0]);
  part(m, box(0.03, 0.05, 0.02, 0.004), mat('brass'), [-0.13, 0, 0]);
  // the blast out of the break: shards, a ring of sparks, smoke-dark fragments
  const B = new THREE.Vector3(0, 0, -0.24);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2, d = new THREE.Vector3(Math.cos(a) * 1.1, Math.abs(Math.sin(a)) * 1.4 + 0.3, -0.35 - (i % 3) * 0.15).normalize();
    const l = 0.08 + ((i * 5) % 7) * 0.025;
    const p = B.clone().addScaledVector(d, 0.06 + l * 0.7);
    spark(b, [p.x, p.y, p.z], [d.x, d.y, d.z], l, i % 3 === 0 ? 0xfff4c0 : i % 3 === 1 ? 0xffb040 : 0xff6a20);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, p: V3 = [Math.cos(a) * 0.16, Math.sin(a) * 0.14, -0.32 - (i % 3) * 0.05];
    part(b, box(0.03 + (i % 2) * 0.015, 0.02, 0.006, 0.002), plate, p, [a, a * 1.3, a * 0.7]);
  }
  part(b, ball(0.045, 16, 12), mat('glow', 0xfff0c8), [B.x, B.y, B.z - 0.02]);
  return root;
}


/** the band whole: the cuff round X, its module facing the viewer */
function bandWhole(g: THREE.Object3D, scr: THREE.Texture, lamp = 0x48dc70) {
  const b = group(g, [0, 0, 0], [0, 0, PI / 2]);
  part(b, cuff(0.2, 0.228, 0.11, 0, PI * 2), mat('rubber', 0x26282a));
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI * 2 + PI; const pl = group(b, [Math.sin(a) * 0.236, 0, Math.cos(a) * 0.236], [0, a, 0]); part(pl, box(0.07, 0.09, 0.014, 0.005), mat('steel', 0x8a9296)); rivets(pl, [[-0.025, 0.03, 0.008], [0.025, -0.03, 0.008]], 0.006); }
  const m = group(g, [0, 0, 0.25]);
  part(m, box(0.16, 0.24, 0.07, 0.02), mat('dark', 0x40464a));
  part(m, new THREE.PlaneGeometry(0.11, 0.15), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false }), [0, 0.01, 0.037], [0, 0, PI / 2]);
  for (const [x, y] of [[-0.06, -0.1], [0.06, -0.1], [-0.06, 0.1], [0.06, 0.1]] as [number, number][]) screw(m, [x, y, 0.036], 0.009, x * 20);
  jewel(m, [0, -0.095, 0.03], 0.013, lamp);
  return m;
}
const U = {
  ACH_FIRST_LINK: A((g) => {
    const m = bandWhole(g, screenTex('pulse', '#48dc70'));
    part(g, pipe([[0.09, 0.0, 0.25], [0.2, 0.02, 0.3], [0.32, -0.12, 0.26], [0.42, -0.3, 0.18]], 0.016, 30, 8), mat('rubber', 0x1c3a20));
    const pl = group(m, [0.1, 0, 0], [0, 0, -PI / 2]);
    part(pl, cyl(0.03, 0.034, 0.08, 16), mat('bakelite', 0x2a8a3a)); part(pl, cyl(0.012, 0.012, 0.04, 10), mat('brass'), [0, 0.06, 0]);
    waves(g, [0, 0.02, 0.3], PI / 2, 3, 0.18, 0.07, [0x96ffb0, 0x48dc70, 0x24b04c]);
  }, 34, -8),
  ACH_DEAD_AIR: A((g) => {
    const w = group(g, [0, 0, 0], [0, 0.3, 0.12]);
    part(w, box(0.22, 0.42, 0.1, 0.03), mat('paint', 0x3a4a30));
    part(w, box(0.18, 0.16, 0.02, 0.01), mat('dark', 0x14161a), [0, 0.08, 0.05]);
    for (let i = 0; i < 6; i++) part(w, box(0.15, 0.012, 0.01, 0.002), mat('dark', 0x050505), [0, 0.03 + i * 0.022, 0.062]);
    part(w, new THREE.PlaneGeometry(0.12, 0.05), tmat(screen('#0a2010', '#48dc70', 'bars'), 0, 0, true), [0, -0.07, 0.052]);
    part(w, box(0.05, 0.08, 0.03, 0.01), mat('rubber'), [-0.13, 0.02, 0]);
    part(w, cyl(0.012, 0.016, 0.42, 10), mat('rubber'), [0.06, 0.41, 0]); part(w, ball(0.02, 10, 8), mat('rubber'), [0.06, 0.62, 0]);
    part(w, cyl(0.022, 0.022, 0.04, 12), mat('bakelite', 0x111111), [-0.05, 0.23, 0]);
    jewel(w, [0.06, -0.17, 0.05], 0.014, 0xff4030);
    waves(g, [0.06, 0.55, 0.05], 0, 3, 0.1, 0.07, [0xd8ffe0, 0x96ffb0, 0x48dc70]); waves(g, [0.06, 0.55, 0.05], PI, 3, 0.1, 0.07, [0xd8ffe0, 0x96ffb0, 0x48dc70]);
  }, 18, -10),
  ACH_CAUTERIZE: A((g) => {
    const k = group(g, [0, -0.1, 0], [0, 0.15, -0.75]);
    grip(k, [0, 0, 0], [0, 0, 0], 0.3, 0.04, mat('wood', 0x5a3a22), 4, mat('brass'));
    part(k, box(0.15, 0.035, 0.07, 0.01), mat('brass'), [0, 0.165, 0]);
    part(k, slab([[-0.05, 0], [0.05, 0], [0.05, 0.12], [0.045, 0.36], [0, 0.5], [-0.05, 0.38]], 0.014, 0.004), mat('steel', 0xc8ccd0), [0, 0.18, 0]);
    part(k, slab([[-0.048, 0.13], [0.048, 0.15], [0.044, 0.36], [0, 0.495], [-0.048, 0.38]], 0.017, 0.004), mat('glow', 0xff5a1e), [0, 0.18, 0]);
    part(k, slab([[-0.04, 0.27], [0.036, 0.3], [0.03, 0.38], [0, 0.47], [-0.04, 0.38]], 0.02, 0.004), mat('glow', 0xffb040), [0, 0.18, 0]);
    part(k, slab([[-0.02, 0.36], [0.015, 0.38], [0, 0.44], [-0.02, 0.4]], 0.022, 0.003), mat('glow', 0xfff0c0), [0, 0.18, 0]);
    smoke(g, [-0.22, 0.3, -0.05], 5, 0.045, 0xc8c0b8);
    for (let i = 0; i < 6; i++) spark(g, [-0.12 + Math.sin(i * 2) * 0.08, 0.18 + Math.cos(i * 1.7) * 0.08, 0.05], [Math.sin(i * 2.3), Math.cos(i * 1.1) + 0.6, 0.2], 0.07, 0xffc060);
  }, 20, -12),
  ACH_CYBER: A((g) => {
    const a = group(g, [0, -0.1, 0], [0, -0.3, -0.5]);
    const ch = mat('chrome'), dk = mat('dark', 0x24282c);
    part(a, lathe([[0.1, -0.3], [0.12, -0.2], [0.13, 0.05], [0.115, 0.22], [0.1, 0.3]], 32), mat('steel', 0x9aa4aa));
    for (const y of [-0.22, -0.04, 0.14]) part(a, tor(0.128, 0.014, 32, 6), dk, [0, y, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) part(a, box(0.012, 0.1, 0.01, 0.002), mat('glow', 0x48dcf0), [Math.sin(i * 0.35 - 0.5) * 0.128, 0.05 + (i % 2) * 0.02, Math.cos(i * 0.35 - 0.5) * 0.128], [0, i * 0.35 - 0.5, 0]);
    part(a, box(0.06, 0.18, 0.08, 0.015), dk, [0.13, 0.12, 0]); part(a, cyl(0.035, 0.035, 0.1, 16), ch, [0.15, 0.25, 0], [PI / 2, 0, 0]);
    const bl = group(a, [0.15, 0.25, 0], [0, 0, -0.35]);
    part(bl, slab([[0, -0.03], [0.05, 0.0], [0.1, 0.18], [0.1, 0.4], [0.04, 0.6], [-0.06, 0.72], [0.0, 0.5], [0.02, 0.2], [-0.03, 0.02]], 0.022, 0.006), ch);
    part(bl, slab([[0.07, 0.16], [0.1, 0.18], [0.1, 0.4], [0.04, 0.6], [-0.06, 0.72], [0.02, 0.58], [0.065, 0.4]], 0.026, 0.004), mat('glow', 0x8af0ff));
    jewel(a, [0.0, 0.05, 0.13], 0.022, 0x48dcf0);
    for (const [c, o] of [[0xc8301e, -0.04], [0x2a6ab8, 0.0]] as [number, number][]) part(a, pipe([[-0.1, -0.28, o], [-0.2, -0.38, o + 0.05], [-0.3, -0.35, o]], 0.014, 16, 6), mat('rubber', c));
  }, 16, -8),
  ACH_FASTING: A((g) => {
    const c = group(g, [0, 0, 0], [0.15, 0, 0.12]);
    part(c, cyl(0.14, 0.14, 0.24, 32, true), mat('steel', 0xc0c4c8)); band(c, [0, 0, 0], 0.142, 0.15, 5, '#c8301e', 3.2);
    for (const y of [-0.11, 0.11]) part(c, tor(0.14, 0.008, 32, 6), mat('steel', 0xd0d4d8), [0, y, 0], [PI / 2, 0, 0]);
    part(c, cyl(0.135, 0.135, 0.01, 32), mat('dark', 0x3a3a3a), [0, -0.1, 0]);
    const lid = group(c, [0, 0.12, -0.13], [-1.9, 0, 0]); part(lid, cyl(0.14, 0.14, 0.01, 32), mat('steel', 0xd8dcdc), [0, 0, 0.14]);
    const fk = group(g, [0.08, 0.2, 0.02], [0.2, 0, -0.4]); part(fk, box(0.03, 0.3, 0.012, 0.004), mat('chrome'));
    for (let i = 0; i < 4; i++) part(fk, box(0.006, 0.1, 0.008, 0.002), mat('chrome'), [-0.02 + i * 0.013, 0.19, 0]);
  }, 22, 10),
  ACH_FREQUENT: A((g) => {
    const c = group(g, [0, 0, 0], [0, -0.25, 0.12]);
    part(c, box(0.6, 0.34, 0.012, 0.03), mat('enamel', 0xc8301e));
    leaf(c, [0, 0.11, 0.008], [0, 0, 0], 0.54, 0.07, 0xf0e6c8, 0.003);
    for (let i = 0; i < 10; i++) { const x = -0.24 + (i % 5) * 0.12, y = -0.02 - Math.floor(i / 5) * 0.1; part(c, tor(0.03, 0.006, 20, 6), mat('enamel', 0xf0e6c8), [x, y, 0.007]); if (i < 9) part(c, cyl(0.026, 0.026, 0.016, 18), mat('dark', 0x0a0a0a), [x, y, 0], [PI / 2, 0, 0]); }
    for (let i = 0; i < 3; i++) part(g, cyl(0.026, 0.026, 0.01, 14), mat('enamel', 0xc8301e), [0.1 + i * 0.06, -0.32 - i * 0.02, 0.1 + i * 0.03], [1 + i, i, 0]);
  }, -12, -8),
  ACH_HR: A((g) => {
    const c = group(g, [0, 0, 0], [0.2, -0.3, 0.1]);
    part(c, box(0.36, 0.48, 0.02, 0.01), mat('wood', 0x9a6a3a));
    leaf(c, [0, -0.02, 0.013], [0, 0, 0], 0.32, 0.4, 0xf2ead0);
    for (let i = 0; i < 4; i++) { part(c, box(0.04, 0.04, 0.006, 0.002), mat('dark', 0x2a2a2a), [-0.11, 0.12 - i * 0.09, 0.018]); part(c, box(0.17, 0.01, 0.004, 0.001), mat('dark', 0x6a6458), [0.03, 0.12 - i * 0.09, 0.017]); part(c, slab([[-0.02, 0], [-0.008, -0.015], [0.025, 0.025], [0.018, 0.03], [-0.008, 0.0], [-0.015, 0.01]], 0.008, 0.002), mat('enamel', 0x24b04c), [-0.11, 0.12 - i * 0.09, 0.024]); }
    part(c, box(0.18, 0.06, 0.05, 0.015), mat('steel', 0xc0c4c8), [0, 0.24, 0.02]); part(c, tor(0.03, 0.008, 16, 6, PI), mat('steel', 0xc0c4c8), [0, 0.27, 0.02]);
    const pen = group(g, [0.2, 0.0, 0.1], [0.2, 0, 0.5]); part(pen, cyl(0.016, 0.016, 0.32, 14), mat('bakelite', 0x1a2a5a)); part(pen, lathe([[0.016, 0], [0.004, 0.06], [0, 0.07]], 12), gold(), [0, 0.16, 0]); part(pen, box(0.008, 0.1, 0.01, 0.002), gold(), [0.018, -0.08, 0]);
  }, -18, -6),
  ACH_HUMBLED: A((g) => {
    const y = mat('enamel', 0xffd030);
    part(g, ball(0.2, 28, 18), y, [0, 0.16, 0], [0, 0, 0], [1.25, 0.8, 1]);
    part(g, ball(0.13, 24, 16), y, [0.12, 0.4, 0]);
    part(g, lathe([[0.0, 0], [0.06, 0.0], [0.05, 0.03], [0, 0.04]], 16), mat('enamel', 0xff7a20), [0.25, 0.38, 0], [0, 0, -PI / 2], [1, 1, 0.6]);
    part(g, ball(0.02, 10, 8), mat('bakelite', 0x111111), [0.17, 0.45, 0.09]); part(g, ball(0.02, 10, 8), mat('bakelite', 0x111111), [0.17, 0.45, -0.09]);
    part(g, slab([[0, 0], [0.12, 0.04], [0.04, 0.12]], 0.04, 0.01), y, [-0.26, 0.28, 0], [0, 0, 0.2]);
    part(g, ball(0.06, 12, 8), mat('enamel', 0xffe880), [-0.06, 0.24, 0.16], [0, 0, 0], [1.4, 0.7, 0.5]);
    for (let i = 0; i < 3; i++) part(g, box(0.006, 0.08, 0.006, 0.001), mat('glow', 0xffffff), [0.2 + i * 0.05, 0.62 + (i % 2) * 0.03, 0], [0, 0, -0.4 + i * 0.4]);
  }, 30, -8),
  ACH_HYDRATION: A((g) => {
    const b = group(g, [0, 0, 0], [0.1, 0, -0.35]);
    const pr: [number, number][] = [[0, 0], [0.09, 0], [0.1, 0.02], [0.08, 0.08], [0.1, 0.14], [0.07, 0.2], [0.1, 0.26], [0.09, 0.32], [0.04, 0.38], [0.032, 0.42], [0.032, 0.46]];
    const bot = part(b, lathe(pr, 14), glassB()); bot.scale.set(1, 1, 0.55);
    part(b, lathe(pr.slice(0, 6).map(([r, y]) => [r * 0.92, y] as [number, number]), 14), fluidB(0x6ac8f0), [0, 0, 0], [0, 0, 0], [1, 0.12, 0.5]);
    glints(b, 0.1, 0.03, 0.3);
    part(b, cyl(0.04, 0.04, 0.05, 16), mat('enamel', 0x2a6ab8), [0.16, 0.05, 0.05], [0.4, 0, 1.3]);
    band(b, [0, 0.18, 0], 0.095, 0.08, 8, '#2a6ab8', 2.4);
    part(g, lathe([[0, 0], [0.04, 0.03], [0.045, 0.06], [0.03, 0.09], [0, 0.13]], 16), mat('glow', 0x8ad8ff), [0.25, 0.42, 0.05], [PI, 0, 0]);
  }, 18, -6),
  ACH_LIMB: A((g) => {
    const c = group(g, [0, 0, 0], [0, 0.4, -0.35]);
    const wd = mat('wood', 0xc08a52);
    for (const x of [-0.08, 0.08]) part(c, cyl(0.026, 0.026, 0.72, 12), wd, [x, 0.18, 0], [0, 0, x > 0 ? -0.09 : 0.09]);
    part(c, cyl(0.03, 0.03, 0.3, 12), wd, [0, -0.32, 0]); part(c, cyl(0.036, 0.04, 0.07, 12), mat('rubber'), [0, -0.49, 0]);
    part(c, box(0.08, 0.04, 0.06, 0.01), mat('brass'), [0, -0.17, 0]);
    part(c, box(0.3, 0.07, 0.09, 0.03), mat('rubber', 0x2a2a2a), [0, 0.56, 0]); part(c, box(0.24, 0.05, 0.07, 0.02), wd, [0, 0.2, 0]); part(c, cyl(0.022, 0.022, 0.2, 10), mat('rubber', 0x2a2a2a), [0, 0.2, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 6; i++) part(c, box(0.22, 0.045, 0.06, 0.012), mat('cloth', 0xf0ece0), [0, -0.02 + i * 0.035, 0.0], [0.15 * (i % 2 ? 1 : -1), 0, 0.22]);
    part(c, box(0.08, 0.06, 0.07, 0.01), mat('enamel', 0xc8301e), [0.0, 0.08, 0.035]); part(c, box(0.05, 0.016, 0.004, 0.001), mat('enamel', 0xf8f4ec), [0, 0.08, 0.072]); part(c, box(0.016, 0.05, 0.004, 0.001), mat('enamel', 0xf8f4ec), [0, 0.08, 0.072]);
  }, 25, -8),
  ACH_LOCKPICK: A((g) => {
    const l = group(g, [0, 0, 0], [0, -0.25, 0]);
    part(l, box(0.3, 0.26, 0.11, 0.03), gold(), [0, 0, 0]);
    part(l, tor(0.1, 0.025, 28, 10, PI), mat('chrome'), [0, 0.13, 0]); for (const x of [-0.1, 0.1]) part(l, cyl(0.025, 0.025, 0.06, 12), mat('chrome'), [x, 0.14, 0]);
    part(l, cyl(0.03, 0.03, 0.02, 16), mat('dark', 0x1a1a1a), [0, -0.04, 0.055], [PI / 2, 0, 0]); part(l, box(0.012, 0.05, 0.02, 0.002), mat('dark', 0x0a0a0a), [0, -0.07, 0.055]);
    for (let i = 0; i < 4; i++) part(l, ball(0.012, 8, 6), mat('brass', 0xa87a38), [-0.12 + i * 0.08, -0.11, 0.056]);
    part(l, pipe([[0, -0.05, 0.06], [0.08, -0.08, 0.18], [0.25, -0.1, 0.32]], 0.007, 16, 5), mat('chrome')); part(l, box(0.08, 0.025, 0.006, 0.003), mat('chrome'), [0.28, -0.1, 0.34], [0, -0.6, 0]);
    part(l, pipe([[0.005, -0.06, 0.06], [-0.04, -0.12, 0.2], [-0.12, -0.24, 0.3]], 0.007, 16, 5), mat('steel', 0x9aa0a4)); part(l, slab([[0, 0], [0.04, 0], [0.04, 0.02], [0.02, 0.03]], 0.008, 0.002), mat('steel', 0x9aa0a4), [-0.13, -0.27, 0.3]);
  }, 12, -6),
  ACH_LOCK_PERFECT: A((g) => {
    const l = group(g, [0, 0, 0], [0, -0.3, 0.15]);
    part(l, box(0.3, 0.26, 0.11, 0.03), mat('steel', 0x8a9298));
    const sh = group(l, [-0.1, 0.13, 0], [0, 0.9, 0]); part(sh, tor(0.1, 0.025, 28, 10, PI), mat('chrome'), [0.1, 0.08, 0]); part(sh, cyl(0.025, 0.025, 0.14, 12), mat('chrome'), [0, 0.02, 0]); part(sh, cyl(0.025, 0.025, 0.08, 12), mat('chrome'), [0.2, 0.05, 0]);
    part(l, cyl(0.03, 0.03, 0.02, 16), gold(), [0, -0.04, 0.055], [PI / 2, 0, 0]);
    const fe = group(g, [0.18, 0.18, 0.14], [0.3, 0.2, -0.7]);
    part(fe, cyl(0.006, 0.004, 0.5, 6), mat('bone', 0xf0ece0));
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) part(fe, box(0.09 - Math.abs(i - 7) * 0.008, 0.016, 0.003, 0.001), mat('cloth', 0xf8f4ec), [s * (0.045 - Math.abs(i - 7) * 0.004), -0.12 + i * 0.026, 0], [0, 0, s * 0.5]);
  }, 14, -6),
  ACH_LOYALTY: A((g) => {
    const t = group(g, [0, 0, 0], [0, -0.35, 0]);
    const cs = [0xf0ead8, 0xc8301e, 0xf0ead8, 0xc8301e, 0xf0ead8];
    cs.forEach((c, i) => part(t, cyl(0.3 - i * 0.06, 0.3 - i * 0.06, 0.05 + i * 0.004, 40), mat('enamel', c), [0, 0, 0], [PI / 2, 0, 0]));
    part(t, tor(0.3, 0.015, 40, 6), mat('wood', 0x6a4a2a));
    for (let i = 0; i < 3; i++) { const d = group(t, [-0.01 + i * 0.022, 0.012 - i * 0.02, 0.03], [0.35 + i * 0.08, -0.4 + i * 0.35, 0]); part(d, cyl(0.006, 0.001, 0.06, 8), mat('chrome'), [0, 0, 0.03], [PI / 2, 0, 0]); part(d, cyl(0.014, 0.01, 0.12, 10), mat('brass'), [0, 0, 0.12], [PI / 2, 0, 0]); for (let k = 0; k < 3; k++) part(d, box(0.002, 0.05, 0.06, 0.001), mat('enamel', [0xe8b52a, 0x24b04c, 0x2a6ab8][i]), [0, 0, 0.21], [0, 0, (k / 3) * PI]); }
  }, -22, -6),
  ACH_NIGHT_10: A((g) => {
    const l = group(g, [0, 0, 0]);
    part(l, cyl(0.15, 0.17, 0.06, 24), mat('paint', 0x4e6a48)); part(l, lathe([[0.15, 0], [0.16, 0.03], [0.1, 0.06], [0, 0.065]], 24), mat('paint', 0x4e6a48), [0, 0.34, 0]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + 0.4; part(l, cyl(0.008, 0.008, 0.32, 8), mat('paint', 0x4e6a48), [Math.sin(a) * 0.13, 0.19, Math.cos(a) * 0.13]); }
    part(l, lathe([[0.08, 0.03], [0.12, 0.1], [0.12, 0.24], [0.08, 0.33]], 24), glassB());
    glints(l, 0.12, 0.08, 0.18);
    flame(l, [0, 0.12, 0], 0.9); part(l, ball(0.05, 12, 8), mat('glow', 0xffd070), [0, 0.17, 0]);
    part(l, tor(0.11, 0.008, 24, 6, PI), mat('steel'), [0, 0.42, 0]);
    const pl = new THREE.PointLight(0xffb040, 2, 1.5); pl.position.set(0, 0.18, 0); l.add(pl);
  }, 18, -8),
  ACH_NIGHT_1: A((g) => {
    part(g, lathe([[0, 0], [0.16, 0], [0.17, 0.02], [0.05, 0.04], [0.04, 0.06], [0.07, 0.09], [0.07, 0.1], [0, 0.1]], 28), gold());
    part(g, tor(0.07, 0.012, 20, 6, PI * 1.2), gold(), [0.2, 0.05, 0], [0, 0, -0.6]);
    part(g, lathe([[0, 0], [0.055, 0], [0.055, 0.36], [0.045, 0.38], [0, 0.375]], 24), mat('bone', 0xf4ecd8), [0, 0.1, 0]);
    for (const [x, y, l] of [[0.05, 0.38, 0.12], [-0.04, 0.4, 0.2], [0.02, 0.4, 0.08]] as [number, number, number][]) part(g, cyl(0.012, 0.016, l, 8), mat('bone', 0xf8f0e0), [x, y - l / 2, 0.03]);
    part(g, cyl(0.004, 0.004, 0.04, 6), mat('dark'), [0, 0.5, 0]); flame(g, [0, 0.5, 0], 1.0);
  }, 16, -10),
  ACH_OPEN_FLOOR: A((g) => {
    const m = group(g, [0, 0, 0], [0, 0, -0.35]);
    part(m, lathe([[0.04, 0], [0.06, 0.05], [0.12, 0.25], [0.2, 0.4], [0.21, 0.42], [0.19, 0.42]], 32), mat('enamel', 0xe8e4d8), [0, 0, 0], [0, 0, -PI / 2]);
    part(m, tor(0.205, 0.015, 32, 6), mat('enamel', 0xc8301e), [0.42, 0, 0], [0, PI / 2, 0]);
    part(m, cyl(0.045, 0.045, 0.12, 16), mat('dark', 0x3a3e40), [-0.05, 0, 0], [0, 0, PI / 2]);
    grip(m, [0.04, -0.1, 0], [0, 0, 0.1], 0.16, 0.025, mat('rubber'), 3, mat('dark'));
    part(m, box(0.04, 0.03, 0.03, 0.008), mat('enamel', 0xc8301e), [0.04, -0.03, 0.02]);
    waves(g, [0.42, 0.16, 0], -0.35, 3, 0.18, 0.09, [0xfff4c0, 0xffd060, 0xe8a030]);
  }, 22, -6),
  ACH_PANIC: A((g) => {
    const b = group(g, [0, 0, 0], [0, 0, 0.18]);
    part(b, lathe([[0, 0], [0.24, 0], [0.26, 0.04], [0.22, 0.16], [0.12, 0.2], [0, 0.2]], 36), mat('enamel', 0xd8281a), [0, 0, 0], [PI / 2, 0, 0]);
    part(b, box(0.08, 0.36, 0.04, 0.01), mat('dark', 0x2a2a2a), [0, -0.1, -0.04]);
    part(b, cyl(0.03, 0.03, 0.06, 12), mat('chrome'), [0, 0, 0.22], [PI / 2, 0, 0]);
    part(b, ball(0.035, 12, 10), mat('chrome'), [0.18, 0.05, 0.24]); part(b, box(0.012, 0.2, 0.012, 0.004), mat('chrome'), [0.1, 0.03, 0.24], [0, 0, 1.2]);
    part(b, box(0.12, 0.12, 0.06, 0.02), mat('dark', 0x3a3e40), [0, -0.3, -0.03]);
    waves(g, [0, 0, 0.1], 0.0, 2, 0.32, 0.08); waves(g, [0, 0, 0.1], PI, 2, 0.32, 0.08);
  }, 16, -6),
  ACH_PROBATION: A((g) => {
    const s = group(g, [0, 0, 0], [0.1, -0.25, 0]);
    dial(s, [0, 0, 0], 0.26, 5.8, { face: 0xf4ecd8, red: true, bezel: mat('chrome'), depth: 0.1 });
    part(s, cyl(0.04, 0.04, 0.08, 14), mat('chrome'), [0, 0.32, -0.05]); part(s, cyl(0.06, 0.06, 0.04, 16), mat('chrome'), [0, 0.38, -0.05]);
    part(s, tor(0.07, 0.012, 20, 6), mat('chrome'), [0, 0.45, -0.05]);
    part(s, cyl(0.022, 0.022, 0.05, 12), mat('chrome'), [0.2, 0.24, -0.05], [0, 0, -0.7]);
  }, 14, -6),
  ACH_QUIET_QUIT: A((g) => {
    // a twin-bell wind-up alarm clock in chipped mint enamel, still ringing: the unit never got out of bed
    const c = group(g, [0, 0, 0], [0, 0, 0.12]);
    part(c, cyl(0.3, 0.3, 0.16, 40), mat('enamel', 0x4a9a86), [0, 0, -0.06], [PI / 2, 0, 0]);
    part(c, tor(0.3, 0.025, 40, 10), mat('chrome'), [0, 0, 0.02]); part(c, tor(0.3, 0.02, 40, 8), mat('chrome'), [0, 0, -0.14]);
    dial(c, [0, 0, 0.03], 0.25, 2.4, { face: 0xf4ecd8, bezel: mat('chrome'), depth: 0.02 });
    const hr = group(c, [0, 0, 0.05], [0, 0, -0.9]); part(hr, box(0.03, 0.14, 0.008, 0.002), mat('dark', 0x16181a), [0, 0.06, 0]);
    for (const s2 of [-1, 1]) {
      const bl = group(c, [s2 * 0.2, 0.34, -0.06], [0, 0, s2 * -0.5]);
      part(bl, new THREE.SphereGeometry(0.13, 32, 12, 0, PI * 2, 0, PI / 2), mat('brass', 0xe8b84a), [0, 0, 0], [0, 0, 0], [1, 0.85, 1]);
      part(bl, tor(0.128, 0.012, 32, 6), mat('brass', 0xc89a3a), [0, 0, 0], [PI / 2, 0, 0]);
      part(bl, cyl(0.018, 0.018, 0.1, 10), mat('chrome'), [0, -0.05, 0]);
      part(bl, ball(0.022, 12, 8), mat('chrome'), [0, 0.12, 0]);
      part(c, cyl(0.03, 0.02, 0.1, 12), mat('chrome'), [s2 * 0.22, -0.3, -0.06], [0, 0, s2 * 0.4]);
      part(c, ball(0.035, 12, 8), mat('chrome'), [s2 * 0.25, -0.35, -0.06]);
      for (let k = 0; k < 3; k++) part(c, tor(0.07 + k * 0.05, 0.007, 20, 4, 0.9), mat('glow', 0xfff4c0), [s2 * 0.24, 0.5, -0.06], [0, 0, s2 > 0 ? -0.2 : PI - 0.7]);
    }
    const hm = group(c, [0, 0.36, -0.02], [0, 0, 0.35]); part(hm, cyl(0.008, 0.008, 0.14, 6), mat('chrome'), [0, 0.04, 0]); part(hm, ball(0.024, 10, 8), mat('chrome'), [0, 0.11, 0]);
    part(c, tor(0.05, 0.012, 20, 6), mat('chrome'), [0, 0.32, -0.06]);
    const key = group(c, [0, 0, -0.19], [PI / 2, 0, 0]); part(key, cyl(0.012, 0.012, 0.06, 8), mat('brass'), [0, -0.03, 0]); part(key, box(0.12, 0.012, 0.05, 0.005), mat('brass'), [0, -0.07, 0]);
  }, 18, -6),
  ACH_REPEAT: A((g) => {
    const h = group(g, [0, 0, 0], [0, 0, 0.3]);
    for (const y of [-0.3, 0.3]) part(h, cyl(0.2, 0.2, 0.04, 28), mat('wood', 0x7a4a24), [0, y, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; part(h, cyl(0.016, 0.016, 0.58, 10), mat('wood', 0x7a4a24), [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17]); }
    part(h, lathe([[0, -0.28], [0.13, -0.26], [0.14, -0.15], [0.03, -0.02], [0.02, 0], [0.03, 0.02], [0.14, 0.15], [0.13, 0.26], [0, 0.28]], 28), glassB());
    glints(h, 0.13, -0.2, 0.4);
    part(h, lathe([[0, -0.28], [0.12, -0.26], [0.1, -0.17], [0, -0.12]], 24), mat('enamel', 0xe8c070));
    part(h, lathe([[0, 0.12], [0.06, 0.08], [0.0, 0.03]], 20), mat('enamel', 0xe8c070));
    part(h, cyl(0.006, 0.006, 0.1, 6), mat('enamel', 0xe8c070), [0, -0.06, 0]);
  }, 20, -6),
  ACH_SHOCK: A((g) => {
    const b = group(g, [0, 0, 0], [0, -0.35, 0]);
    part(b, box(0.44, 0.28, 0.22, 0.02), mat('bakelite', 0x1a1a1c));
    part(b, box(0.46, 0.04, 0.24, 0.01), mat('enamel', 0xc8301e), [0, 0.14, 0]);
    for (let i = 0; i < 6; i++) part(b, cyl(0.02, 0.02, 0.02, 10), mat('dark', 0x3a3a3a), [-0.18 + i * 0.072, 0.17, 0]);
    for (const [x, c] of [[-0.14, 0xc8301e], [0.14, 0x1a1a1a]] as [number, number][]) { part(b, cyl(0.028, 0.03, 0.06, 14), mat('steel', 0xc8b088), [x, 0.19, 0.05]); const cl = group(b, [x, 0.25, 0.05], [0, 0, x > 0 ? -0.5 : 0.5]); part(cl, box(0.05, 0.12, 0.04, 0.01), mat('enamel', c)); part(cl, box(0.03, 0.05, 0.05, 0.004), mat('copper'), [0, -0.08, 0]); }
    arc(b, [-0.14, 0.32, 0.05], [0.14, 0.32, 0.05], 21, 0.01, 0xd8f4ff, 8); arc(b, [-0.12, 0.3, 0.06], [0.13, 0.36, 0.04], 5, 0.006, 0xffffff, 9);
    leaf(b, [0, 0, 0.112], [0, 0, 0], 0.3, 0.12, stripes(), 0.004);
  }, 18, -8),
  ACH_SKILL_10: A((g) => {
    book(g, [0, 0, 0], [PI / 2, 0, 0.1], 0.46, 0.34, 0.07, 0x2a4a7a); book(g, [0.02, 0.08, 0], [PI / 2, 0, -0.15], 0.42, 0.3, 0.07, 0x7a2a2a); book(g, [-0.01, 0.15, 0], [PI / 2, 0, 0.05], 0.38, 0.28, 0.06, 0x2a5a3a);
    const c = group(g, [0, 0.27, 0], [0, 0.6, 0]);
    part(c, box(0.4, 0.02, 0.4, 0.006), mat('cloth', 0x141418), [0, 0.06, 0], [0, 0, 0.08]); part(c, cyl(0.11, 0.12, 0.08, 24), mat('cloth', 0x141418));
    part(c, ball(0.02, 10, 8), gold(), [0, 0.08, 0]); part(c, pipe([[0, 0.08, 0], [0.14, 0.08, 0.06], [0.2, 0.0, 0.12], [0.2, -0.1, 0.12]], 0.008, 16, 5), gold());
    for (let i = 0; i < 8; i++) part(c, cyl(0.005, 0.003, 0.08, 5), gold(), [0.2 + Math.sin(i) * 0.012, -0.14, 0.12 + Math.cos(i) * 0.012]);
  }, 22, -10),
  ACH_SKILL: A((g) => {
    const b = group(g, [0, 0, 0], [-0.9, 0, 0.1]);
    for (const s of [-1, 1]) { const h = group(b, [0, 0, 0], [0, s * 0.18, 0]); part(h, box(0.28, 0.36, 0.012, 0.004), mat('cloth', 0x2a4a3a), [s * 0.14, 0, -0.01]); for (let i = 0; i < 5; i++) leaf(h, [s * 0.135, 0, 0.004 + i * 0.005], [0, s * -0.04 * i, 0], 0.26, 0.34, sheet(i + (s > 0 ? 20 : 30)), 0.002); }
    part(b, cyl(0.012, 0.012, 0.36, 10), mat('cloth', 0x2a4a3a), [0, 0, -0.012]);
    part(b, box(0.015, 0.2, 0.002, 0.001), mat('enamel', 0xc8301e), [0.03, -0.24, 0.03]);
    for (let i = 0; i < 6; i++) spark(g, [-0.2 + i * 0.08, 0.3 + (i % 2) * 0.05, 0], [0, 1, 0], 0.05, 0xfff0a0);
  }, 14, 20),
  ACH_SLEEP: A((g) => {
    const r = group(g, [0, 0, 0], [0, -0.75, 0]);
    part(r, cyl(0.2, 0.2, 0.5, 36), mat('cloth', 0x3a5a7a), [0, 0, 0], [0, 0, PI / 2]);
    const sp: V3[] = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = t * PI * 7, rr = 0.03 + t * 0.165; sp.push([0.252, Math.sin(a) * rr, Math.cos(a) * rr]); }
    part(r, pipe(sp, 0.012, 160, 6), mat('cloth', 0xd8a040));
    part(r, cyl(0.19, 0.19, 0.01, 36), mat('cloth', 0x24405a), [0.249, 0, 0], [0, 0, PI / 2]);
    for (const x of [-0.13, 0.13]) { part(r, tor(0.203, 0.02, 36, 6), mat('cloth', 0x6a4a28), [x, 0, 0], [0, PI / 2, 0]); part(r, box(0.05, 0.06, 0.03, 0.006), gold(), [x, 0.2, 0.04]); }
    part(g, slab([...circle(0.1, 28, 0, 0), ...[]], 0.02, 0.006, [circle(0.085, 28, 0.045, 0.025).reverse()]), mat('glow', 0xfff0a8), [0.18, 0.34, -0.1], [0, 0.6, -0.3]);
    for (let i = 0; i < 3; i++) part(g, ball(0.012, 8, 6), mat('glow', 0xfff8d0), [-0.2 + i * 0.12, 0.3 + (i % 2) * 0.08, -0.1]);
  }, 30, -8),
  ACH_SMASH_50: A((g) => {
    const s = group(g, [0, 0, 0], [0, 0.2, 0.75]);
    part(s, cyl(0.03, 0.035, 0.9, 16), mat('wood', 0xb07a48)); grip(s, [0, -0.35, 0], [0, 0, 0], 0.16, 0.037, mat('rubber', 0x1a1a1a), 4, mat('rubber', 0x333333));
    part(s, box(0.34, 0.13, 0.13, 0.025), mat('dark', 0x3a3e42), [0, 0.47, 0]); for (const x of [-0.17, 0.17]) part(s, box(0.02, 0.14, 0.14, 0.006), mat('steel'), [x, 0.47, 0]);
    for (let i = 0; i < 7; i++) part(g, box(0.03 + (i % 3) * 0.02, 0.12 + (i % 2) * 0.08, 0.02, 0.004), mat('wood', 0xc89a62), [-0.35 + Math.sin(i * 2.1) * 0.1, 0.35 + Math.cos(i * 1.3) * 0.15, Math.sin(i) * 0.1], [i, i * 0.7, i * 1.3]);
  }, 18, -10),
  ACH_SURGEON: A((g) => {
    const n = group(g, [0, 0, 0], [0, 0, -0.2]);
    part(n, tor(0.18, 0.012, 28, 8, PI * 1.1), mat('chrome'), [0, 0.1, 0]); part(n, cyl(0.012, 0.001, 0.06, 8), mat('chrome'), [0.18, 0.08, 0], [0, 0, 0.2]);
    part(n, pipe([[-0.18, 0.1, 0], [-0.3, 0.0, 0.05], [-0.25, -0.2, 0.1], [-0.05, -0.25, 0.05], [0.1, -0.35, 0.0], [0.15, -0.5, 0.05]], 0.007, 40, 5), mat('cloth', 0x2a6ab8));
    const h = group(g, [0.1, -0.05, 0.08], [0, 0, 0.6]);
    for (const s of [-1, 1]) { part(h, box(0.02, 0.4, 0.012, 0.004), mat('chrome'), [s * 0.02, -0.1, 0], [0, 0, s * 0.08]); part(h, tor(0.04, 0.008, 16, 6), mat('chrome'), [s * 0.05, -0.32, 0]); }
    part(h, cyl(0.012, 0.012, 0.02, 8), mat('chrome'), [0, 0.02, 0.01], [PI / 2, 0, 0]);
  }, 10, -4),
  ACH_UNIT_LOST: A((g) => {
    const t = group(g, [0, -0.06, 0], [0, -0.35, 0.25]);
    part(t, slab([[-0.17, -0.27], [0.17, -0.27], [0.2, -0.22], [0.2, 0.22], [0.17, 0.27], [-0.17, 0.27], [-0.2, 0.22], [-0.2, -0.22]], 0.026, 0.008, [circle(0.03, 12, 0, 0.2).reverse()]), mat('chrome'));
    for (let i = 0; i < 4; i++) part(t, box(0.24 - i * 0.04, 0.018, 0.006, 0.001), mat('dark', 0x3a3e42), [-0.02 * i, 0.08 - i * 0.055, 0.016]);
    part(t, slab([[0.03, 0.28], [0.07, 0.12], [0.0, 0.05], [0.08, -0.08], [0.0, -0.15], [0.05, -0.28], [0.01, -0.28], [-0.04, -0.15], [0.03, -0.08], [-0.04, 0.05], [0.025, 0.12], [-0.01, 0.28]], 0.03, 0), mat('dark', 0x0a0a0a), [0.01, 0, 0.0]);
    const ball2 = new THREE.SphereGeometry(0.016, 8, 6);
    for (let i = 0; i < 9; i++) part(g, ball2, mat('steel', 0xc8ccd0), [-0.04 - Math.sin(i * 0.25) * 0.12, 0.2 + i * 0.034, 0.02]);
    for (let i = 0; i < 5; i++) part(g, ball2, mat('steel', 0xc8ccd0), [0.12 + i * 0.034, 0.22 + Math.sin(i * 1.3) * 0.02 + i * 0.01, 0.04]);
  }, 14, -4),
  ACH_WALL: A((g) => {
    const w = group(g, [0, 0, 0], [0, -0.3, 0]);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { const x = -0.33 + c * 0.22 + (r % 2) * 0.11, y = -0.3 + r * 0.11; if (Math.hypot(x * 1.1, y - 0.0) < 0.2) continue; part(w, box(0.2, 0.09, 0.14, 0.01), mat('paint', [0xb85a3a, 0xa04a30, 0xc8684a][(r + c) % 3]), [x, y, 0]); }
    part(w, box(0.9, 0.7, 0.1, 0.004), mat('paint', 0x6a6a62), [0, 0, -0.1]);
    for (let i = 0; i < 8; i++) part(g, box(0.07 + (i % 3) * 0.03, 0.05, 0.06, 0.008), mat('paint', [0xb85a3a, 0xd8d0c0][i % 2]), [Math.sin(i * 2.4) * 0.12, Math.cos(i * 1.6) * 0.1, 0.15 + i * 0.03], [i, i * 1.1, i * 0.4]);
    smoke(g, [0, -0.05, 0.1], 4, 0.05, 0xd8d0c0);
  }, -20, -6),
  ACH_WHISTLE: A((g) => {
    const w = group(g, [0, 0, 0], [0, 0.3, -0.25]);
    part(w, cyl(0.07, 0.07, 0.22, 24), gold(), [0, 0, 0], [0, 0, PI / 2]); part(w, ball(0.1, 24, 16), gold(), [0.1, -0.03, 0], [0, 0, 0], [1, 1, 0.75]);
    part(w, box(0.1, 0.05, 0.1, 0.01), gold(), [-0.16, 0, 0]); part(w, box(0.05, 0.02, 0.08, 0.004), mat('dark', 0x111111), [-0.04, 0.07, 0]);
    part(w, tor(0.03, 0.008, 16, 6), gold(), [-0.2, 0.05, 0], [PI / 2, 0, 0]);
    part(g, pipe([[-0.2, 0.08, 0.0], [-0.3, 0.2, -0.05], [-0.2, 0.42, -0.1], [0.05, 0.5, -0.1], [0.25, 0.38, -0.05]], 0.012, 30, 6), mat('cloth', 0xc8301e));
    waves(g, [-0.28, 0.02, 0], PI * 0.95, 3, 0.1, 0.07);
  }, 18, -8),
};
export const UNIT: Record<string, AchModel> = {
  ...U,
  ACH_TERMINATED: { build: bandBlast, view: { yaw: 26, pitch: 24, fov: 30 } },
};
