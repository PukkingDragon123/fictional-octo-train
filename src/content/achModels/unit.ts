// Achievement models, the unit (its deaths, its body, its band): each one modelled for its icon (kit.ts).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, ball, pipe, rivets, screw, spark, screenTex } from './kit';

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

export const UNIT: Record<string, AchModel> = {
  ACH_TERMINATED: { build: bandBlast, view: { yaw: 26, pitch: 24, fov: 30 } },
};
