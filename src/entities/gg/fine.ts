// THE ARMS CLOSE UP (round 44): the first-person sleeves carry the paint of the world's, four times as fine; at that size
// it wants its own detail. Every 2 mm: pulled creases with a lit lip, a double-stitched seam down the inside, pale rubbed
// cloth, dirt toward the cuff, all in a few steps of the sleeve's own colour with an ordered dither, never a smooth blend.
import type { Ctx } from './paint';

const CELL = 0.0021, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const h2 = (x: number, y: number, s: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const sm = (t: number) => t * t * (3 - 2 * t);
const noise = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v; };
/** the paint of an arm's texel, worked over (wristY, elbowY: body metres) */
export function fineArm(c: Ctx, o: Float32Array, wristY: number, elbowY: number) {
  const face = Math.round(Math.atan2(c.nz, c.nx) * 1.28), X = Math.round((c.x * -c.nz + c.z * c.nx) / CELL), Y = Math.round(c.y / CELL), d = B4[(Y & 3) * 4 + (X & 3)] / 16 - 0.47;
  const n = noise(X * 0.09 + face * 7, Y * 0.09, 3), m = noise(X * 0.3 + face * 3, Y * 0.3, 7), near = Math.max(0, 1 - Math.abs(c.y - elbowY) / 0.06), low = Math.max(0, 1 - (c.y - wristY) / 0.13);
  let v = (c.nz > 0.3 ? 0.3 : c.nz < -0.3 ? -0.2 : 0);
  // creases across it: a dark fold with a lit lip under it, thick at the elbow and bunched over the cuff
  const g = noise(X * 0.045 + face * 5, Y * 0.06, 15), r = noise(X * 0.035 + face * 9 + 3, Y * (0.13 + low * 0.07) + X * 0.05, 5) - 0.5, w = 0.045 + near * 0.05 + low * 0.03, fold = Math.abs(r) < w && g > 0.5;
  if (fold) v = r < 0 ? -0.8 : -1.5; else if (r > 0 && r < w * 2 && g > 0.5) v = 0.9;
  // the seam: two rows of thread either side of a groove, on the face turned to the body
  if (Math.abs(c.nx) > 0.72) { const s = Math.round(c.z / CELL); if (s === 0) v = -2.8; else if (Math.abs(s) === 2) v = ((Y % 4) + 4) % 4 < 2 ? 2.8 : -1; }
  // one even coat: the suit, its silver tape and its rubber each in one tone, whatever the world's paint has worn into them (blood stays)
  const hi = Math.max(o[0], o[1], o[2]), lo = Math.min(o[0], o[1], o[2]), red = o[0] > o[1] * 1.9, to = red ? 0 : hi < 105 ? 48 : hi - lo < hi * 0.24 ? 172 : o[0] > 140 && o[1] > o[2] * 1.4 ? 204 : 0, tape = to === 172 || to === 48;
  if (to) for (let i = 0; i < 3; i++) o[i] *= to / Math.max(1, hi);
  if (tape) v = 0; else if (to && v > -2.5 && v < 2.5) v = Math.abs(r) < w * 0.3 && g > 0.56 ? -1 : c.nz > 0.3 ? 0.3 : c.nz < -0.3 ? -0.2 : 0; // (the seam stays, and a few thin creases)
  // a glove's rubber is black in the world: here it is lifted till its form shows
  if (o[0] + o[1] + o[2] < 170) { o[0] = o[0] * 0.8 + 44; o[1] = o[1] * 0.8 + 51; o[2] = o[2] * 0.8 + 56; }
  const step = Math.max(-3, Math.min(3, Math.round(v + d * 0.22))), k = [0.42, 0.6, 0.79, 1, 1.08, 1.15, 1.22][step + 3], up = Math.max(0, step) * 0.05;
  for (let i = 0; i < 3; i++) o[i] = Math.min(255, (o[i] * k) * (1 - up) + [255, 246, 210][i] * up);
  const soil = low * 0.25 + (fold ? 0.12 : 0); if (!to && soil > 0.33 + d * 0.06) { o[0] = o[0] * 0.66 + 20; o[1] = o[1] * 0.62 + 13; o[2] = o[2] * 0.62 + 8; }
}
