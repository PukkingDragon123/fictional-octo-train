// The first-person hand: five fingers of three phalanges each (the thumb's three: its metacarpal, which
// opposes across the palm, and two that curl), rigidly skinned to a small bone tree, dressed as the unit's
// own glove (the hazmat suit's black rubber, a rubber or work glove) or its bare skin with nails.
// Ported from Gacha Garage's first-person hands (src/game/FPBody.js: FING / THUMB, the finger solver, the
// grip poses and the eased blend with its re-grip), adapted to this game's arms (src/fp/hands.ts).
//
// Palm space (the wrist joint at the origin): fingers run up +Y, the palm faces +Z, the thumb sits at +X.
// That is a right hand; the left arm's mirrored root makes it a left hand.
// A pose is joint angles (radians): per finger the knuckle, middle and end joints (+ curls toward the
// palm), a fan, and the thumb's [opposition 0 out at the side .. 1 across the palm, base bend, tip bend].
// Grip poses come from wrapping the fingers round the shape they hold (a handle, a can, a ball), so the
// fingers close on the thing instead of through it.
import * as THREE from 'three';

export type F3 = [number, number, number];
export type HandPose =
  | 'relaxed' | 'open' | 'fist' | 'grip' | 'point' | 'pinch' | 'cup' | 'press' | 'claw' | 'flat'
  | 'tongs' | 'ladle' | 'spoon' | 'plate' | 'bowl' | 'can' | 'bottle' | 'mug' | 'apple' | 'swab' | 'button' | 'pull' | 'card' | 'vial' | 'bag'
  // gestures and the hands' other work
  | 'thumbsup' | 'peace' | 'three' | 'four' | 'ok' | 'knock' | 'reach' | 'hook' | 'knob' | 'valve' | 'jar' | 'key' | 'flick'
  | 'scratch' | 'type' | 'brace' | 'torch' | 'torchClick' | 'lens' | 'beckon' | 'stop' | 'drum0' | 'drum1' | 'drum2' | 'drum3' | 'drum4' | 'tense';
export interface PoseDef {
  f: [F3, F3, F3, F3];
  spread: number;
  thumb: F3;
  /** where a held thing sits (palm space): a point, between the thumb and index pads, or a fingertip */
  at?: F3 | 'pinch' | 'tip' | 'thumb';
  /** wrist [flex toward the palm, bend toward the thumb] */
  wrist?: [number, number];
  /** how alive the idle fingers are (a loose hand fidgets, a grip only squeezes) */
  life?: number;
}

// ---------------------------------------------------------------- dimensions (an adult hand, metres)
interface Fing { x: number; y: number; z: number; len: F3; w: number; t: number; fan: number; conv: number }
/** index, middle, ring, little: knuckle position, phalanx lengths, half width (x) and half thickness (z),
 *  how far each fans out with `spread`, and how it turns in toward the thumb as it curls */
const FING: Fing[] = [
  { x: 0.0285, y: 0.088, z: 0.0005, len: [0.041, 0.025, 0.02], w: 0.0098, t: 0.0088, fan: -0.17, conv: 0.03 },
  { x: 0.0095, y: 0.092, z: 0, len: [0.045, 0.028, 0.021], w: 0.0102, t: 0.0091, fan: -0.04, conv: 0 },
  { x: -0.0095, y: 0.089, z: 0, len: [0.042, 0.027, 0.02], w: 0.0096, t: 0.0086, fan: 0.08, conv: -0.05 },
  { x: -0.0275, y: 0.081, z: 0.0005, len: [0.033, 0.02, 0.018], w: 0.0084, t: 0.0077, fan: 0.21, conv: -0.11 },
];
const THUMB = { x: 0.021, y: 0.016, z: 0.008, len: [0.04, 0.032, 0.027] as F3, w: 0.0112, t: 0.0098 };
const T_RELAX = new THREE.Vector3(0.5, 0.82, 0.3).normalize();
const T_OPPOSE = new THREE.Vector3(0.06, 0.78, 0.62).normalize();
// the thumb's pad faces the index finger when it rests, the fingertips when it opposes
const P_RELAX = new THREE.Vector3(-1, 0.05, 0.45), P_OPPOSE = new THREE.Vector3(-0.8, 0.15, -0.55);
/** the glove's rubber over the hand (the solver's allowance) */
const PAD = 0.002;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x: number) => Math.exp(-x * x);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q2 = new THREE.Quaternion();
const _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'ZXY'), _m3 = new THREE.Matrix3();
const X = new THREE.Vector3(1, 0, 0);

/** the knuckle line's height across the hand (the palm's far edge follows it) */
function knY(x: number) {
  const k = FING;
  if (x >= k[0].x) return k[0].y - (x - k[0].x) * 0.25;
  for (let i = 0; i < 3; i++) if (x >= k[i + 1].x) return lerp(k[i + 1].y, k[i].y, (x - k[i + 1].x) / (k[i].x - k[i + 1].x));
  return k[3].y + (x - k[3].x) * 0.4;
}

// ---------------------------------------------------------------- forward kinematics (palm space)
/** the thumb metacarpal's orientation for an opposition */
function thumbQ(opp: number, out: THREE.Quaternion) {
  const c = clamp(T_RELAX.dot(T_OPPOSE), -1, 1), om = Math.acos(c), so = Math.sin(om);
  const d = _v.copy(T_RELAX).multiplyScalar(Math.sin((1 - opp) * om) / so).addScaledVector(T_OPPOSE, Math.sin(opp * om) / so).normalize();
  const pad = _v2.copy(P_RELAX).lerp(P_OPPOSE, clamp(opp, 0, 1.4));
  pad.addScaledVector(d, -pad.dot(d)).normalize();
  const x = _v3.crossVectors(d, pad);
  return out.setFromRotationMatrix(_m.makeBasis(x, d, pad));
}
/** the knuckle's turn about the palm normal: the fan, and the curled fingers turning in toward the thumb */
const fanOf = (fi: number, spread: number, curl: number) => FING[fi].fan * spread + FING[fi].conv * curl;
/** a point on finger fi (local to phalanx j) for joint angles a, in palm space */
function fingerPt(fi: number, a: F3, spread: number, j: number, local: THREE.Vector3, out: THREE.Vector3) {
  const F = FING[fi];
  out.copy(local);
  for (let k = j; k >= 0; k--) {
    if (k < j) out.y += F.len[k];
    out.applyAxisAngle(X, a[k]);
  }
  out.applyAxisAngle(_v3.set(0, 0, 1), fanOf(fi, spread, (a[0] + a[1]) * 0.5));
  return out.add(_v2.set(F.x, F.y, F.z));
}
function thumbPt(opp: number, f1: number, f2: number, j: number, local: THREE.Vector3, out: THREE.Vector3) {
  out.copy(local);
  const ang = [0, f1, f2];
  for (let k = j; k >= 0; k--) {
    if (k < j) out.y += THUMB.len[k];
    if (k > 0) out.applyAxisAngle(X, ang[k]);
  }
  out.applyQuaternion(thumbQ(opp, _q2));
  return out.add(_v2.set(THUMB.x, THUMB.y, THUMB.z));
}
const PADPT = (fi: number) => new THREE.Vector3(0, FING[fi].len[2] * 0.58, FING[fi].t * 0.9 + PAD);
const PAD0 = PADPT(0);
const TIPPT = new THREE.Vector3(0, FING[0].len[2] + FING[0].w * 0.55, FING[0].t * 0.25);
const TPADPT = new THREE.Vector3(0, THUMB.len[2] * 0.55, THUMB.t * 0.9 + PAD);

// ---------------------------------------------------------------- grip solving
type Shape = { kind: 'cyl'; r: number; dy?: number; dz?: number } | { kind: 'ball'; r: number; c: F3 };
const MIN: F3 = [0.04, 0.08, 0.05], MAX: F3 = [1.5, 1.85, 1.3];
/** curl each finger joint by joint until it touches the shape (in the finger's own plane) */
function wrap(s: Shape): [F3, F3, F3, F3] {
  return FING.map((F) => {
    let cy: number, cz: number, R: number;
    if (s.kind === 'cyl') { R = s.r; cy = F.y + (s.dy ?? 0.002); cz = F.z + s.r + F.t + PAD + (s.dz ?? 0); }
    else { const dx = F.x - s.c[0]; R = s.r * s.r > dx * dx ? Math.sqrt(s.r * s.r - dx * dx) : 0; cy = s.c[1]; cz = s.c[2]; }
    let py = F.y, pz = F.z, ang = 0;
    const out: F3 = [0, 0, 0];
    for (let j = 0; j < 3; j++) {
      const L = F.len[j] + (j === 2 ? F.w * 0.55 : 0), tj = F.t * (1 - j * 0.07) + PAD;
      let th = MIN[j];
      if (R > 0) {
        for (; th <= MAX[j]; th += 0.02) {
          const a = ang + th, qy = py + Math.cos(a) * L, qz = pz + Math.sin(a) * L;
          // distance from the circle's centre to the phalanx
          const dy = qy - py, dz = qz - pz, l2 = dy * dy + dz * dz;
          const u = clamp(((cy - py) * dy + (cz - pz) * dz) / l2, 0, 1);
          const ey = py + dy * u - cy, ez = pz + dz * u - cz;
          if (Math.sqrt(ey * ey + ez * ez) < R + tj) break;
        }
        th = clamp(th - 0.02, MIN[j], MAX[j]);
      } else th = [0.9, 1.1, 0.7][j];
      out[j] = th;
      ang += th; py += Math.cos(ang) * F.len[j]; pz += Math.sin(ang) * F.len[j];
    }
    return out;
  }) as [F3, F3, F3, F3];
}
/** bring the thumb's pad to the index pad (gap apart): a search over the thumb's three joints */
function oppose(f: [F3, F3, F3, F3], spread: number, gap: number, prefer: F3, mid = 0): F3 {
  const ip = fingerPt(0, f[0], spread, 2, PADPT(0), new THREE.Vector3());
  if (mid > 0) ip.lerp(fingerPt(1, f[1], spread, 2, PADPT(1), new THREE.Vector3()), mid);
  const tp = new THREE.Vector3();
  let best: F3 = prefer, bs = Infinity;
  const score = (o: number, a: number, b: number) => {
    thumbPt(o, a, b, 2, TPADPT, tp);
    const d = tp.distanceTo(ip);
    return Math.abs(d - gap) * 10 + Math.abs(o - prefer[0]) * 0.02 + Math.abs(a - prefer[1]) * 0.01 + Math.abs(b - prefer[2]) * 0.01;
  };
  for (let o = 0.3; o <= 1.6; o += 0.1) for (let a = -0.1; a <= 1.0; a += 0.1) for (let b = -0.1; b <= 1.1; b += 0.12) {
    const s = score(o, a, b); if (s < bs) { bs = s; best = [o, a, b]; }
  }
  const [o0, a0, b0] = best;
  for (let o = o0 - 0.08; o <= o0 + 0.08; o += 0.02) for (let a = a0 - 0.08; a <= a0 + 0.08; a += 0.02) for (let b = b0 - 0.1; b <= b0 + 0.1; b += 0.025) {
    const s = score(o, a, b); if (s < bs) { bs = s; best = [o, a, b]; }
  }
  return best;
}

// ---------------------------------------------------------------- the poses
const P = (i: F3, m: F3, r: F3, k: F3, spread: number, thumb: F3, o: Partial<PoseDef> = {}): PoseDef => ({ f: [i, m, r, k], spread, thumb, ...o });
const W = (s: Shape, spread: number, thumb: F3, o: Partial<PoseDef> = {}): PoseDef => ({ f: wrap(s), spread, thumb, ...o });
/** the centre of a wrapped cylinder (where the handle runs, across the fingers' roots) */
const cylAt = (r: number, dy = 0.002, dz = 0): F3 => [0.004, 0.088 + dy, r + 0.0091 + PAD + dz];
function pinchPose(f: [F3, F3, F3, F3], spread: number, gap: number, prefer: F3, o: Partial<PoseDef> = {}, mid = 0): PoseDef {
  return { f, spread, thumb: oppose(f, spread, gap, prefer, mid), at: 'pinch', life: 0.2, ...o };
}
export const HAND_POSES: Record<HandPose, PoseDef> = {
  relaxed: P([0.22, 0.32, 0.18], [0.3, 0.4, 0.22], [0.36, 0.46, 0.26], [0.44, 0.52, 0.3], 0.25, [0.3, 0.18, 0.22], { life: 1 }),
  open: P([0.04, 0.05, 0.03], [0.03, 0.05, 0.03], [0.05, 0.06, 0.04], [0.07, 0.08, 0.05], 1, [0.05, 0.02, 0.05], { life: 0.6 }),
  flat: P([0.02, 0.03, 0.01], [0.02, 0.03, 0.01], [0.03, 0.03, 0.02], [0.04, 0.04, 0.02], 0.12, [-0.3, 0.02, 0.05], { at: [0.002, 0.066, 0.016], life: 0.2 }),
  fist: P([1.42, 1.72, 0.95], [1.48, 1.75, 0.95], [1.52, 1.72, 0.95], [1.56, 1.66, 0.95], 0, [1.05, 0.55, 0.55], { at: [0.004, 0.084, 0.026], life: 0.1 }),
  grip: W({ kind: 'cyl', r: 0.016 }, 0.04, [1.02, 0.42, 0.38], { at: cylAt(0.016), life: 0.15 }),
  point: P([0.04, 0.06, 0.04], [1.3, 1.62, 1.0], [1.42, 1.62, 1.0], [1.52, 1.56, 0.95], 0.06, [0.88, 0.42, 0.32], { at: 'tip', life: 0.25 }),
  pinch: pinchPose([[0.55, 0.62, 0.38], [0.72, 0.78, 0.45], [0.92, 0.95, 0.52], [1.08, 1.02, 0.55]], 0.1, 0.008, [1.1, 0.3, 0.25]),
  cup: P([0.36, 0.42, 0.24], [0.36, 0.44, 0.24], [0.4, 0.44, 0.24], [0.46, 0.44, 0.24], 0.1, [0.55, 0.2, 0.15], { at: [0.0, 0.064, 0.034], life: 0.25 }),
  press: W({ kind: 'cyl', r: 0.011 }, 0.04, [0.35, 0.05, 0.05], { at: cylAt(0.011), life: 0.12 }),
  claw: P([0.55, 1.1, 0.9], [0.5, 1.15, 0.95], [0.55, 1.1, 0.9], [0.6, 1.05, 0.85], 1.4, [0.5, 0.6, 0.6], { life: 0.4 }),
  // things held
  tongs: W({ kind: 'cyl', r: 0.013, dy: 0.004 }, 0.05, [0.95, 0.3, 0.2], { at: cylAt(0.013, 0.004), life: 0.15 }),
  ladle: W({ kind: 'cyl', r: 0.009 }, 0.06, [0.62, 0.12, 0.1], { at: cylAt(0.009), life: 0.15 }),
  spoon: pinchPose([[0.5, 0.7, 0.42], [0.66, 0.95, 0.5], [0.98, 1.1, 0.58], [1.15, 1.12, 0.6]], 0.08, 0.009, [1.05, 0.2, 0.2]),
  plate: P([0.03, 0.06, 0.05], [0.02, 0.05, 0.04], [0.04, 0.06, 0.05], [0.06, 0.08, 0.06], 0.5, [-0.3, 0.02, 0.05], { at: [0.0, 0.07, 0.016], life: 0.15, wrist: [-0.12, 0] }),
  bowl: P([0.22, 0.26, 0.14], [0.2, 0.26, 0.14], [0.24, 0.28, 0.15], [0.3, 0.3, 0.16], 0.65, [0.42, 0.12, 0.1], { at: [0.0, 0.07, 0.022], life: 0.15 }),
  can: W({ kind: 'cyl', r: 0.033, dy: -0.008 }, 0.08, [0.82, 0.22, 0.18], { at: cylAt(0.033, -0.008), life: 0.12 }),
  bottle: W({ kind: 'cyl', r: 0.028, dy: -0.006 }, 0.08, [0.86, 0.25, 0.2], { at: cylAt(0.028, -0.006), life: 0.12 }),
  mug: P([0.85, 1.25, 0.6], [0.95, 1.3, 0.62], [1.3, 1.5, 0.8], [1.45, 1.5, 0.8], 0.05, [0.9, 0.35, 0.25], { at: [0.006, 0.112, 0.022], life: 0.15 }),
  apple: W({ kind: 'ball', r: 0.038, c: [0.002, 0.07, 0.0142 + PAD + 0.038] }, 0.55, [0.72, 0.22, 0.2], { at: [0.002, 0.07, 0.0142 + PAD + 0.038], life: 0.15 }),
  swab: pinchPose([[0.58, 0.62, 0.36], [0.64, 0.68, 0.4], [0.95, 1.05, 0.58], [1.1, 1.08, 0.6]], 0.06, 0.006, [1.05, 0.3, 0.25], {}, 0.35),
  button: P([0.06, 0.1, 0.06], [1.3, 1.62, 1.0], [1.42, 1.62, 1.0], [1.52, 1.56, 0.95], 0.06, [0.9, 0.42, 0.32], { at: 'tip', life: 0.2 }),
  pull: P([0.22, 1.42, 0.95], [0.25, 1.45, 0.95], [0.28, 1.45, 0.95], [0.3, 1.42, 0.92], 0.04, [0.55, 0.3, 0.25], { at: [0.004, 0.128, 0.022], life: 0.12 }),
  card: pinchPose([[0.2, 0.24, 0.12], [0.3, 0.3, 0.15], [0.42, 0.4, 0.2], [0.55, 0.5, 0.25]], 0.12, 0.004, [0.9, 0.1, 0.1]),
  vial: W({ kind: 'cyl', r: 0.011 }, 0.04, [0.95, 0.35, 0.3], { at: cylAt(0.011), life: 0.12 }),
  bag: W({ kind: 'cyl', r: 0.006, dy: 0.01 }, 0.02, [1.0, 0.5, 0.45], { at: cylAt(0.006, 0.01), life: 0.12 }),
  // ---- gestures
  thumbsup: P([1.45, 1.7, 0.95], [1.5, 1.74, 0.95], [1.54, 1.7, 0.95], [1.58, 1.64, 0.95], 0, [0.05, -0.12, -0.2], { at: [0.004, 0.084, 0.026], life: 0.15 }),
  peace: P([0.04, 0.05, 0.03], [0.03, 0.04, 0.03], [1.4, 1.65, 0.95], [1.5, 1.6, 0.92], 0.95, [1.08, 0.5, 0.42], { at: 'tip', life: 0.2 }),
  three: P([0.04, 0.05, 0.03], [0.03, 0.04, 0.03], [0.05, 0.05, 0.03], [1.5, 1.62, 0.92], 0.85, [1.2, 0.55, 0.45], { at: 'tip', life: 0.2 }),
  four: P([0.04, 0.05, 0.03], [0.03, 0.04, 0.03], [0.05, 0.05, 0.03], [0.07, 0.07, 0.04], 0.8, [1.3, 0.62, 0.5], { at: 'tip', life: 0.2 }),
  ok: pinchPose([[0.72, 0.92, 0.55], [0.12, 0.14, 0.08], [0.16, 0.18, 0.1], [0.22, 0.22, 0.12]], 0.75, 0.002, [1.0, 0.35, 0.3], { life: 0.2 }),
  knock: P([1.5, 1.75, 0.95], [1.55, 1.78, 0.95], [1.58, 1.74, 0.95], [1.6, 1.68, 0.95], 0, [1.0, 0.5, 0.5], { at: [0.004, 0.096, 0.012], wrist: [0.18, 0], life: 0.05 }),
  reach: P([0.14, 0.18, 0.1], [0.12, 0.16, 0.1], [0.14, 0.18, 0.1], [0.18, 0.2, 0.12], 1.25, [0.15, 0.05, 0.05], { life: 0.35 }),
  hook: W({ kind: 'cyl', r: 0.017 }, 0.02, [0.25, 0.12, 0.1], { at: cylAt(0.017), life: 0.1 }),
  knob: W({ kind: 'ball', r: 0.03, c: [0.002, 0.08, 0.0142 + PAD + 0.026] }, 0.7, [0.85, 0.28, 0.25], { at: [0.002, 0.08, 0.0142 + PAD + 0.026], life: 0.1 }),
  valve: W({ kind: 'cyl', r: 0.011, dy: 0.0 }, 0.12, [0.95, 0.45, 0.4], { at: cylAt(0.011, 0.0), life: 0.1 }),
  jar: W({ kind: 'ball', r: 0.048, c: [0.0, 0.09, 0.0142 + PAD + 0.03] }, 1.1, [0.7, 0.3, 0.3], { at: [0.0, 0.09, 0.0142 + PAD + 0.03], life: 0.1 }),
  key: P([0.95, 1.05, 0.6], [1.2, 1.4, 0.8], [1.35, 1.5, 0.85], [1.45, 1.5, 0.85], 0.05, [0.5, 0.22, 0.18], { at: 'thumb', life: 0.1 }),
  flick: pinchPose([[0.95, 1.3, 0.85], [0.25, 0.35, 0.2], [0.3, 0.4, 0.22], [0.38, 0.44, 0.25]], 0.2, 0.004, [1.0, 0.45, 0.4], { life: 0.1 }),
  scratch: P([0.45, 0.95, 0.75], [0.42, 1.0, 0.8], [0.46, 0.98, 0.78], [0.5, 0.95, 0.75], 0.35, [0.45, 0.2, 0.2], { at: 'tip', life: 0.2 }),
  type: P([0.28, 0.38, 0.22], [1.05, 1.35, 0.8], [1.2, 1.4, 0.82], [1.3, 1.4, 0.8], 0.05, [0.82, 0.38, 0.3], { at: 'tip', life: 0.15 }),
  brace: P([0.06, 0.1, 0.05], [0.05, 0.09, 0.05], [0.07, 0.1, 0.06], [0.1, 0.12, 0.07], 0.95, [0.1, 0.05, 0.05], { at: [0.0, 0.05, 0.012], wrist: [-0.55, 0], life: 0.1 }),
  torch: W({ kind: 'cyl', r: 0.016, dy: -0.004 }, 0.05, [0.55, 0.08, 0.02], { at: cylAt(0.016, -0.004), life: 0.1 }),
  torchClick: W({ kind: 'cyl', r: 0.016, dy: -0.004 }, 0.05, [0.62, 0.32, 0.3], { at: cylAt(0.016, -0.004), life: 0.1 }),
  lens: W({ kind: 'cyl', r: 0.012 }, 0.05, [0.95, 0.35, 0.3], { at: cylAt(0.012), life: 0.1 }),
  beckon: P([0.9, 1.3, 0.8], [1.3, 1.6, 0.95], [1.42, 1.62, 0.95], [1.52, 1.56, 0.92], 0.06, [0.88, 0.42, 0.32], { at: 'tip', life: 0.2 }),
  stop: P([0.0, 0.02, 0.01], [0.0, 0.02, 0.01], [0.02, 0.03, 0.02], [0.04, 0.04, 0.03], 0.35, [0.05, 0.02, 0.02], { at: [0.0, 0.06, 0.012], wrist: [-0.45, 0], life: 0.15 }),
  // finger drumming: the fingers down in turn, little to index (drum0 all up)
  drum0: P([0.2, 0.25, 0.12], [0.22, 0.28, 0.14], [0.25, 0.3, 0.15], [0.3, 0.32, 0.16], 0.3, [0.3, 0.12, 0.1], { life: 0.1 }),
  drum1: P([0.2, 0.25, 0.12], [0.22, 0.28, 0.14], [0.25, 0.3, 0.15], [0.75, 0.42, 0.22], 0.3, [0.3, 0.12, 0.1], { life: 0.1 }),
  drum2: P([0.2, 0.25, 0.12], [0.22, 0.28, 0.14], [0.72, 0.42, 0.2], [0.3, 0.32, 0.16], 0.3, [0.3, 0.12, 0.1], { life: 0.1 }),
  drum3: P([0.2, 0.25, 0.12], [0.7, 0.4, 0.2], [0.25, 0.3, 0.15], [0.3, 0.32, 0.16], 0.3, [0.3, 0.12, 0.1], { life: 0.1 }),
  drum4: P([0.68, 0.38, 0.18], [0.22, 0.28, 0.14], [0.25, 0.3, 0.15], [0.3, 0.32, 0.16], 0.3, [0.3, 0.12, 0.1], { life: 0.1 }),
  tense: P([0.6, 0.95, 0.75], [0.58, 1.0, 0.8], [0.62, 1.0, 0.8], [0.66, 0.98, 0.78], 1.15, [0.4, 0.35, 0.35], { life: 0.05 }),
};
/** a pose from its joints (for clips that need their own) */
export const poseOf = P;
const gripCache = new Map<string, PoseDef>();
/** a grip that fits a thing's size: a handle or can of radius r ('cyl'), a ball of radius r ('ball') */
export function gripFor(kind: 'cyl' | 'ball', r: number): PoseDef {
  const k = kind + ':' + Math.round(r * 500);
  let p = gripCache.get(k);
  if (!p) {
    r = Math.round(r * 500) / 500;
    if (kind === 'cyl') { const dy = r > 0.024 ? -0.008 : 0.002; p = W({ kind: 'cyl', r, dy }, 0.06, [clamp(1.08 - r * 8, 0.62, 1.02), clamp(0.45 - r * 6, 0.15, 0.42), clamp(0.4 - r * 6, 0.12, 0.38)], { at: cylAt(r, dy), life: 0.15 }); }
    else { const c: F3 = [0.002, 0.07, 0.0142 + PAD + r]; p = W({ kind: 'ball', r, c }, clamp(r * 14, 0.2, 0.8), [clamp(0.95 - r * 6, 0.55, 0.9), 0.22, 0.2], { at: c, life: 0.15 }); }
    gripCache.set(k, p);
  }
  return p;
}

// ---------------------------------------------------------------- the look
export interface HandLook { kind: 'hazmat' | 'rubber' | 'work' | 'leather' | 'bare'; color: number }
let grainTex: THREE.CanvasTexture | null = null;
/** the rubber's (or skin's) fine grain: dipped-rubber orange peel, a few scuffs, faint streaks along the length */
function grain(): THREE.CanvasTexture | null {
  if (grainTex) return grainTex;
  if (typeof document === 'undefined') return null;
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d')!, img = g.createImageData(S, S), d = img.data;
  let seed = 9071;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const val = new Float32Array(S * S).fill(0.9);
  // orange peel: soft blobs, tiled
  for (let n = 0; n < 900; n++) {
    const cx = rnd() * S, cy = rnd() * S, r = 1 + rnd() * 2.2, a = (rnd() - 0.5) * 0.09;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const k = gauss(Math.hypot(x, y) / r);
      if (k < 0.02) continue;
      const px = ((Math.floor(cx + x) % S) + S) % S, py = ((Math.floor(cy + y) % S) + S) % S;
      val[py * S + px] += a * k;
    }
  }
  // streaks along the fingers (v runs along them) and a few pale scuffs
  for (let n = 0; n < 40; n++) { const x = Math.floor(rnd() * S), y0 = rnd() * S, L = 8 + rnd() * 30, a = (rnd() - 0.4) * 0.05; for (let y = 0; y < L; y++) val[((Math.floor(y0 + y) % S) * S) + x] += a; }
  for (let n = 0; n < 14; n++) { const cx = rnd() * S, cy = rnd() * S, r = 1.5 + rnd() * 3; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const k = gauss(Math.hypot(x * 0.6, y) / r) * 0.08; const px = ((Math.floor(cx + x) % S) + S) % S, py = ((Math.floor(cy + y) % S) + S) % S; val[py * S + px] += k; } }
  for (let i = 0; i < S * S; i++) { const v = clamp(val[i] + (rnd() - 0.5) * 0.03, 0, 1) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  grainTex = new THREE.CanvasTexture(cv);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.colorSpace = THREE.NoColorSpace;
  return grainTex;
}
function material(look: HandLook): THREE.MeshPhysicalMaterial {
  const c = new THREE.Color(look.color);
  const tex = grain();
  if (look.kind === 'bare') return new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.62, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffd8c8), bumpMap: tex, bumpScale: 0.3, emissive: c.clone().multiplyScalar(0.05) });
  if (look.kind === 'work') return new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.9, sheen: 0.6, sheenRoughness: 0.8, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.4), map: tex, bumpMap: tex, bumpScale: 1.2, emissive: c.clone().multiplyScalar(0.06) });
  // rubber: a lifted near-black for the suit's gloves so they read under the lights, a clear sheen on top
  // (the suit's gloves are charcoal butyl rubber: a neutral grey-black, lifted so the form reads under any light)
  // (a cool lift, not the colour's own: warm room light on a near-black turns it to varnished wood, the rubber's
  // cool grazing sheen and broad soft gloss keep it rubber)
  if (look.kind === 'hazmat') c.setHex(0x2b2f35);
  else if (look.kind === 'leather') c.multiplyScalar(1.55);
  const lth = look.kind === 'leather';
  return new THREE.MeshPhysicalMaterial({
    color: c, vertexColors: true, map: tex, roughness: lth ? 0.55 : 0.5, metalness: 0,
    clearcoat: lth ? 0.25 : 0.55, clearcoatRoughness: 0.38, sheen: lth ? 0.45 : 0.95, sheenRoughness: 0.42, sheenColor: new THREE.Color(0xa4b2c6),
    specularIntensity: 0.9, specularColor: new THREE.Color(0xdde6f2), bumpMap: tex, bumpScale: 0.5,
    emissive: lth ? c.clone().multiplyScalar(0.12) : new THREE.Color(0x0b0f15),
  });
}

// ---------------------------------------------------------------- the mesh
const NR = 20;
interface RingSpec {
  y: number; hx: number; hz: number; cz?: number; cx?: number;
  /** two bones and the second's weight (smooth skin across a joint); the tube's own bone when omitted */
  b?: [number, number, number];
  /** which phalanx the ring is on and how far along it (for the tints) */
  seg?: number; ly?: number;
}
class Geo {
  pos: number[] = []; uv: number[] = []; col: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = []; seams: number[][] = [];
  /** a closed tube of superellipse rings round local +Y (bone-local `at`), its ends capped; tint(x, y, z, side, ring) */
  tube(bone: number, at: THREE.Vector3, rings: RingSpec[], p: number, tint: (x: number, y: number, z: number, side: number, r: RingSpec) => F3, warp?: (v: THREE.Vector3, s: number) => void, vOff = 0) {
    const base = this.pos.length / 3, v = new THREE.Vector3();
    const put = (x: number, y: number, z: number, u: number, side: number, r: RingSpec) => {
      v.set(x, y, z); warp?.(v, side);
      this.pos.push(v.x + at.x, v.y + at.y, v.z + at.z);
      this.uv.push(u, v.y * 14 + vOff);
      const c = tint(v.x, v.y, v.z, side, r);
      const n = 1 + (Math.sin(v.x * 913 + v.y * 1371 + v.z * 557) * 0.5) * 0.05;
      this.col.push(c[0] * n, c[1] * n, c[2] * n);
      if (r.b) { this.si.push(r.b[0], r.b[1], 0, 0); this.sw.push(1 - r.b[2], r.b[2], 0, 0); }
      else { this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    };
    rings.forEach((r, k) => {
      const seam: number[] = [];
      for (let i = 0; i <= NR; i++) {
        const th = (i / NR) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
        seam.push(this.pos.length / 3);
        put((r.cx ?? 0) + r.hx * Math.sign(c) * Math.abs(c) ** (2 / p), r.y, (r.cz ?? 0) + r.hz * Math.sign(s) * Math.abs(s) ** (2 / p), i / NR, s, r);
      }
      this.seams.push([seam[0], seam[NR]]);
    });
    const R = NR + 1;
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < NR; i++) {
      const a = base + k * R + i, b = a + 1, c = a + R + 1, d = a + R;
      this.idx.push(a, c, b, a, d, c);
    }
    // the caps: a point just past each end ring
    const r0 = rings[0], r1 = rings[rings.length - 1];
    const s0 = this.pos.length / 3; put(r0.cx ?? 0, r0.y - Math.min(r0.hx, r0.hz) * 0.25, r0.cz ?? 0, 0.5, 0, r0);
    const s1 = this.pos.length / 3; put(r1.cx ?? 0, r1.y + Math.min(r1.hx, r1.hz) * 0.25, r1.cz ?? 0, 0.5, 0, r1);
    for (let i = 0; i < NR; i++) {
      this.idx.push(s0, base + i, base + i + 1);
      const e = base + (rings.length - 1) * R;
      this.idx.push(s1, e + i + 1, e + i);
    }
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    // the uv seam's twin vertices share one normal (no crease down the back of a finger)
    const nr = g.attributes.normal as THREE.BufferAttribute;
    for (const [a, b] of this.seams) {
      const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1;
      nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l);
    }
    return g;
  }
}

/** the rings of a whole finger (or thumb) from inside the palm to its tip: one smooth tube over its three phalanges,
 *  skinned across each joint so it bends like a glove's finger (a bulge of knuckle over the back of the joint), the
 *  tip rounded over from the nail side. bones: [the palm, phalanx 1, 2, 3]; base: blend the root into the palm */
function digit(len: F3, w0: number, t0: number, bones: [number, number, number, number], base: boolean, fat = 0): RingSpec[] {
  const J = [0, len[0], len[0] + len[1]], end = len[0] + len[1] + len[2];
  const wAt = (y: number) => {
    // tapering from the root to the tip, the joints only a touch proud (a finger, not a string of beads)
    let k = y < J[1] ? lerp(1, 0.92, y / J[1]) : y < J[2] ? lerp(0.92, 0.85, (y - J[1]) / len[1]) : lerp(0.85, 0.8, clamp((y - J[2]) / len[2], 0, 1));
    k += 0.026 * (gauss((y - J[1]) / (0.5 * w0)) + gauss((y - J[2]) / (0.45 * w0)));
    // the fingertip's pad: fuller just past the middle of the last phalanx
    k += 0.035 * gauss((y - J[2] - len[2] * 0.62) / (len[2] * 0.35));
    if (fat) k *= 1 + fat * gauss((y - 0.006) / 0.014);
    return k;
  };
  const skin = (y: number): [number, number, number] => {
    const hb0 = 0.55 * w0;
    if (base && y < hb0) return [bones[0], bones[1], smooth((y + hb0) / (2 * hb0))];
    for (let j = 1; j < 3; j++) { const hb = 0.42 * w0 * wAt(J[j]); if (Math.abs(y - J[j]) < hb) return [bones[j], bones[j + 1], smooth((y - J[j] + hb) / (2 * hb))]; }
    const sg = y < J[1] ? 1 : y < J[2] ? 2 : 3;
    return [bones[sg], bones[sg], 0];
  };
  const out: RingSpec[] = [];
  const ring = (y: number, sc: number, czx = 0) => {
    const k = wAt(Math.max(0, Math.min(end, y))) * sc, seg = y < J[1] ? 0 : y < J[2] ? 1 : 2;
    // the back of each joint rides up into a knuckle
    const kn = 0.07 * t0 * (gauss((y - J[1]) / (0.45 * w0)) + gauss((y - J[2]) / (0.4 * w0)));
    // (the pad swells on the palm side, the nail side stays flat)
    const pd = 0.1 * t0 * gauss((y - J[2] - len[2] * 0.6) / (len[2] * 0.38));
    out.push({ y, hx: w0 * k, hz: t0 * k + pd * 0.5, cz: -kn + czx + pd * 0.5, b: skin(y), seg, ly: y - J[seg] });
  };
  const back = w0 * (fat ? 1.3 : 0.62);
  for (const a of [78, 58, 36, 16]) { const r = (a * Math.PI) / 180; ring(-back * Math.sin(r), Math.cos(r)); }
  const ys = new Set<number>();
  const n = Math.ceil(end / 0.0024);
  for (let i = 0; i <= n; i++) ys.add(Math.round((end * i) / n * 1e5) / 1e5);
  for (const j of [J[1], J[2]]) for (const d of [-0.0035, -0.002, -0.0008, 0.0008, 0.002, 0.0035]) ys.add(Math.round((j + d) * 1e5) / 1e5);
  [...ys].sort((p, q) => p - q).forEach((y) => ring(y, 1));
  const cap = w0 * 0.84 * 0.95;
  for (const a of [10, 22, 34, 46, 58, 70, 80]) {
    const r = (a * Math.PI) / 180, last = out[out.length - 1];
    out.push({ ...last, y: end + cap * Math.sin(r), hx: w0 * 0.84 * Math.cos(r) ** 0.85, hz: t0 * 0.84 * Math.cos(r), cz: -t0 * 0.18 * Math.sin(r), ly: end - J[2] + cap * Math.sin(r) });
  }
  return out;
}

const NS = 18; // 12 finger joints, spread, thumb x3, wrist x2
function vecOf(d: PoseDef, out: Float32Array) {
  for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) out[f * 3 + j] = d.f[f][j];
  out[12] = d.spread; out[13] = d.thumb[0]; out[14] = d.thumb[1]; out[15] = d.thumb[2];
  out[16] = d.wrist?.[0] ?? 0; out[17] = d.wrist?.[1] ?? 0;
  return out;
}
const closure = (d: PoseDef) => (d.f[0][1] + d.f[1][1] + d.f[2][1] + d.f[3][1]) / 4;

export class HandRig {
  readonly group = new THREE.Group();
  /** where a held thing sits, the index fingertip and the thumb's pad (palm space), following the pose */
  readonly at = new THREE.Vector3(0.002, 0.075, 0.032);
  readonly tipPos = new THREE.Vector3();
  readonly thumbPos = new THREE.Vector3();
  wristFlex = 0; wristDev = 0;
  tremor = 0;
  private fb: THREE.Bone[][] = [];
  private tb: THREE.Bone[] = [];
  private mesh: THREE.SkinnedMesh;
  private mat: THREE.MeshPhysicalMaterial;
  private look: HandLook;
  private S = new Float32Array(NS);
  private from = new Float32Array(NS);
  private to = new Float32Array(NS);
  private target: PoseDef = HAND_POSES.relaxed;
  private el = 1; private dur = 0.25; private bump = 0; private closing = false;
  private atFrom = new THREE.Vector3();
  private t = Math.random() * 20;
  private fidget = 3 + Math.random() * 4; private fidT = -1; private fidKind = 0;
  private prevP = new THREE.Vector3(); private vel = new THREE.Vector3(); private acc = new THREE.Vector3(); private seen = false;
  private lag = new THREE.Vector3(); private lagV = new THREE.Vector3();
  /** the fingers open and spread before they close on something (anticipation) */
  private pre = 0;
  /** contact: the pads pressed flat on what the hand holds (a spring: it bites, then settles) */
  private comp = 0; private compV = 0;
  /** extra wrist (flex, deviation) the arm's clips add */
  wristAdd: [number, number] = [0, 0];

  constructor(look: HandLook) {
    this.look = look;
    this.group.name = 'hand';
    const root = new THREE.Bone(); this.group.add(root);
    const bones: THREE.Bone[] = [root];
    for (const F of FING) {
      const row: THREE.Bone[] = [];
      let parent: THREE.Object3D = root;
      F.len.forEach((_, j) => {
        const b = new THREE.Bone(); b.rotation.order = 'ZXY';
        if (j === 0) b.position.set(F.x, F.y, F.z); else b.position.set(0, F.len[j - 1], 0);
        parent.add(b); parent = b; row.push(b); bones.push(b);
      });
      this.fb.push(row);
    }
    let parent: THREE.Object3D = root;
    THUMB.len.forEach((_, j) => {
      const b = new THREE.Bone();
      if (j === 0) b.position.set(THUMB.x, THUMB.y, THUMB.z); else b.position.set(0, THUMB.len[j - 1], 0);
      parent.add(b); parent = b; this.tb.push(b); bones.push(b);
    });
    this.mat = material(look);
    this.mesh = new THREE.SkinnedMesh(this.build(look), this.mat);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = false;
    this.mesh.name = 'handMesh';
    this.group.add(this.mesh);
    this.group.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    vecOf(this.target, this.S); vecOf(this.target, this.to);
    this.apply(this.S, false);
    this.anchors();
  }

  /** the hand's geometry in its bind pose (every joint straight, the thumb along +Y from its root) */
  private build(look: HandLook): THREE.BufferGeometry {
    const G = new Geo(), bare = look.kind === 'bare';
    const pad = bare ? 0 : look.kind === 'hazmat' ? 0.0016 : look.kind === 'work' ? 0.0015 : 0.0008;
    const sc = bare ? 1 : 1.02;
    // tints (multipliers on the material colour): creases dark, worn pads and knuckles pale, the bare hand's nails
    const nail: F3 = [1.18, 1.04, 1.02], edge: F3 = [1.32, 1.26, 1.2], palmSide: F3 = bare ? [1.05, 0.97, 0.95] : [1.02, 1.02, 1.02];
    const fingTint = (len: F3, w: number) => (x: number, y: number, z: number, side: number, r: RingSpec): F3 => {
      let k = 1;
      const dors = side < -0.35, palm = side > 0.35, sg = r.seg ?? 0, ly = r.ly ?? 0, L = len[sg];
      const J1 = len[0], J2 = len[0] + len[1], dj = Math.min(Math.abs(y - J1), Math.abs(y - J2));
      // the joints' folds: wrinkles either side over the back of each joint, a flexion crease across the palm side
      if (dors && (Math.abs(dj - 0.0016) < 0.0007 || Math.abs(dj - 0.0036) < 0.0006)) k *= 0.7;
      if (palm && dj < 0.0011) k *= 0.68;
      if (palm && Math.abs(y - 0.005) < 0.0012) k *= 0.76;
      const tip = sg === 2;
      if (!bare) {
        // rubber worn pale on the fingertip pads and over the knuckles
        if (tip && ly > L * 0.5 && palm) k *= 1.14;
        if (dors && dj < 0.0008) k *= 1.16;
        if (tip && ly > L + w * 0.4) k *= 1.1;
        return [k, k, k];
      }
      if (tip && dors && Math.abs(x) < w * 0.7 && ly > L * 0.3 && ly < L + w * 0.7) {
        if (Math.abs(ly - L * 0.3) < 0.0016) return [0.86 * k, 0.8 * k, 0.8 * k];
        return ly > L + w * 0.3 ? edge : nail;
      }
      if (palm) return [palmSide[0] * k, palmSide[1] * k, palmSide[2] * k];
      return [k, k, k];
    };
    const at = new THREE.Vector3();
    FING.forEach((F, fi) => {
      const w = F.w * sc + pad, t = F.t * sc + pad;
      G.tube(1 + fi * 3, at.set(F.x, F.y, F.z), digit(F.len, w, t, [0, 1 + fi * 3, 2 + fi * 3, 3 + fi * 3], true), 2.3, fingTint(F.len, w), undefined, fi * 0.31);
    });
    // the thumb: a fat root that fills the ball of the thumb, then its two phalanges
    {
      const w = THUMB.w * sc + pad, t = THUMB.t * sc + pad;
      G.tube(13, at.set(THUMB.x, THUMB.y, THUMB.z), digit(THUMB.len, w, t, [13, 13, 14, 15], false, 0.3), 2.2, fingTint(THUMB.len, w), undefined, 2.1);
    }
    // the palm: rounded-rectangle rings from inside the cuff to the knuckle line, with the ball of the thumb,
    // the heel of the hand and the hollow between on the palm side, the knuckles and the tendons on the back
    const PALM: [number, number, number, number][] = [
      [-0.03, 0.0235, 0.0145, -0.001], [-0.016, 0.0245, 0.0146, -0.0005], [-0.004, 0.0262, 0.0148, 0], [0.012, 0.0298, 0.0152, 0.0005],
      [0.03, 0.0345, 0.0155, 0.001], [0.048, 0.0382, 0.015, 0.001], [0.064, 0.0402, 0.014, 0.001], [0.076, 0.0405, 0.0128, 0.0008], [0.083, 0.0395, 0.0118, 0.0006],
    ];
    const prings: RingSpec[] = PALM.map(([y, hw, ht, cz]) => ({ y, hx: hw * sc + pad, hz: ht * sc + pad, cz }));
    prings.push({ y: 0.087, hx: 0.036 * sc + pad, hz: 0.0098 * sc + pad, cz: 0.0004 }, { y: 0.0895, hx: 0.03 * sc, hz: 0.007 * sc, cz: 0 });
    const palmWarp = (v: THREE.Vector3, side: number) => {
      const hw = 0.04, y = v.y, x = v.x;
      // the far edge follows the slant of the knuckles (index high, little finger low)
      const top = smooth((y - 0.05) / 0.04);
      v.y += (knY(x) - 0.088) * top;
      if (side > 0) {
        const wp = side ** 1.5;
        let dz = 0.0065 * gauss((x - 0.62 * hw) / (0.42 * hw)) * gauss((y - 0.02) / 0.024)
          + 0.0038 * gauss((x + 0.68 * hw) / (0.32 * hw)) * gauss((y - 0.038) / 0.028)
          - 0.0024 * gauss(x / (0.45 * hw)) * gauss((y - 0.05) / 0.018);
        for (const F of FING) dz += 0.0016 * gauss((x - F.x) / 0.008) * gauss((y - F.y + 0.01) / 0.008);
        v.z += dz * wp;
      } else if (side < 0) {
        const wd = (-side) ** 1.5;
        let dz = 0;
        for (const F of FING) {
          dz += 0.0026 * gauss((x - F.x) / 0.0058) * gauss((y - F.y + 0.004) / 0.0075);
          dz += 0.0008 * gauss((x - F.x * 0.82) / 0.0038) * smooth((y - 0.02) / 0.04) * (1 - smooth((y - 0.07) / 0.012));
        }
        v.z -= dz * wd;
      }
    };
    const palmTint = (x: number, y: number, z: number, side: number): F3 => {
      let k = 1;
      // the palm's creases: the heart line and head line across, the life line round the ball of the thumb
      if (side > 0.3) {
        if (Math.abs(y - (0.066 + x * 0.12)) < 0.0012 && x < 0.026) k *= 0.76;
        if (Math.abs(y - (0.056 - x * 0.18)) < 0.0011 && x > -0.022) k *= 0.8;
        const lr = Math.hypot((x - 0.03) / 0.03, (y - 0.018) / 0.042);
        if (Math.abs(lr - 1) < 0.045 && y > 0.0) k *= 0.8;
        if (!bare) k *= 1.04;
      }
      // the back: knuckles worn pale (rubber), and the glove's wrist fold
      if (side < -0.3 && !bare && y > 0.078) k *= 1.1;
      if (!bare && Math.abs(y - 0.0) < 0.0016) k *= 0.78;
      if (!bare && Math.abs(y + 0.01) < 0.0013) k *= 0.82;
      if (bare && side > 0.3) return [palmSide[0] * k, palmSide[1] * k, palmSide[2] * k];
      return [k, k, k];
    };
    G.tube(0, at.set(0, 0, 0), prings, 2.8, palmTint, palmWarp, 0);
    // a glove's gauntlet: the rubber flares off the wrist over the sleeve and ends in a rolled rim, rucked in soft
    // folds round the wrist where it bunches
    if (!bare) {
      const long = look.kind === 'hazmat' || look.kind === 'rubber';
      const y1 = long ? -0.1 : -0.055;
      const CUFF: RingSpec[] = [];
      for (let i = 0; i <= 12; i++) {
        const k = i / 12, y = -0.026 + (y1 + 0.026) * k, fl = Math.pow(k, 1.6);
        CUFF.push({ y, hx: (0.0262 + 0.0115 * fl) * sc + pad, hz: (0.0172 + 0.0105 * fl) * sc + pad, cz: -0.0006 * k });
      }
      // the rolled rim: out over the edge and back in under it
      CUFF.push({ y: y1 - 0.003, hx: (0.0392) * sc + pad, hz: (0.0292) * sc + pad }, { y: y1 - 0.0065, hx: 0.0372 * sc + pad, hz: 0.0272 * sc + pad }, { y: y1 - 0.0075, hx: 0.033 * sc, hz: 0.023 * sc });
      const cuffWarp = (v: THREE.Vector3) => {
        // soft lengthwise folds bunched at the wrist, fading down the gauntlet
        const a = Math.atan2(v.z, v.x), k = smooth((-v.y - 0.024) / 0.012) * (1 - 0.6 * smooth((-v.y - 0.05) / 0.04));
        const f = 1 + k * (0.045 * Math.sin(a * 7 + v.y * 60) + 0.025 * Math.sin(a * 11 - v.y * 140 + 1.3));
        v.x *= f; v.z *= f;
      };
      const cuffTint = (x: number, y: number, z: number): F3 => {
        const a = Math.atan2(z, x);
        let k = 0.97 + 0.06 * Math.sin(a * 7 + y * 60);
        if (y < y1 - 0.001) k *= 1.12; // the rim's edge, worn pale
        if (Math.abs(y + 0.032) < 0.0014) k *= 0.8;
        return [k, k, k];
      };
      G.tube(0, at.set(0, 0, 0), CUFF, 2.4, cuffTint, cuffWarp, 0.6);
    }
    return G.geometry();
  }

  setLook(look: HandLook) {
    if (look.kind === this.look.kind && look.color === this.look.color) return;
    this.look = look;
    const old = this.mesh.geometry;
    this.mesh.geometry = this.build(look);
    old.dispose();
    this.mat.dispose();
    this.mesh.material = this.mat = material(look);
  }

  /** ease toward a pose (instant snaps; dur overrides the blend's own length) */
  pose(d: PoseDef, instant = false, dur?: number) {
    if (instant) {
      this.target = d; vecOf(d, this.S); vecOf(d, this.to); this.el = this.dur = 1; this.bump = 0;
      this.apply(this.S, false); this.anchors(); this.at.copy(this.liveAt(d));
      return;
    }
    if (d === this.target) return;
    let diff = 0;
    vecOf(d, this.to);
    for (let i = 0; i < 16; i++) diff += Math.abs(this.to[i] - this.S[i]);
    this.from.set(this.S);
    this.atFrom.copy(this.at);
    // closing on something new from a grip: the hand opens a little on the way (a re-grip)
    this.bump = closure(this.target) > 0.45 && closure(d) > 0.45 && diff > 1.2 ? 1 : 0;
    const c0 = (this.from[1] + this.from[4] + this.from[7] + this.from[10]) / 4;
    this.closing = closure(d) > c0;
    // from a loose hand onto a grip: the fingers open and spread on the way in, then close
    this.pre = !this.bump && closure(d) > 0.55 && c0 < 0.6 && (d.life ?? 0.3) < 0.3 ? 1 : 0;
    this.dur = dur ?? clamp(0.16 + diff * 0.035, 0.18, 0.42) + this.bump * 0.08 + this.pre * 0.12;
    this.el = 0;
    this.target = d;
  }

  private liveAt(d: PoseDef): THREE.Vector3 {
    const a = d.at;
    if (a === 'pinch') return _v.copy(this.tipPadW).add(this.thumbPos).multiplyScalar(0.5);
    if (a === 'tip') return _v.copy(this.tipPos);
    if (a === 'thumb') return _v.copy(this.thumbPos);
    if (a) return _v.set(a[0], a[1], a[2]);
    return _v.set(0.002, 0.078, 0.03);
  }
  private tipPadW = new THREE.Vector3();
  /** the anchors from the joints as posed (before the idle life is added on top) */
  private anchors() {
    const S = this.S, a: F3 = [S[0], S[1], S[2]];
    fingerPt(0, a, S[12], 2, TIPPT, this.tipPos);
    fingerPt(0, a, S[12], 2, PAD0, this.tipPadW);
    thumbPt(S[13], S[14], S[15], 2, TPADPT, this.thumbPos);
  }

  private apply(S: Float32Array, life: boolean) {
    const t = this.t;
    const L = life ? (this.target.life ?? 0.3) : 0;
    const tr = life ? this.tremor : 0;
    // the fidget: now and then a loose hand rolls its fingers, stretches, or rubs the thumb along the index
    let fk = 0;
    if (life && this.fidT >= 0) fk = this.fidT;
    for (let f = 0; f < 4; f++) {
      const row = this.fb[f];
      let extra = 0;
      if (L > 0) extra += L * (0.035 * Math.sin(t * 1.3 + f * 0.7) + 0.018 * Math.sin(t * 2.9 + f * 1.9 + 1));
      if (fk > 0 && this.fidKind === 0) extra += 0.45 * gauss((fk - 0.22 - (3 - f) * 0.13) / 0.11);
      if (fk > 0 && this.fidKind === 1) extra -= 0.3 * Math.sin(Math.PI * clamp(fk / 0.9, 0, 1));
      if (tr > 0) extra += tr * 0.07 * Math.sin(t * 31 + f * 1.7);
      // the fingers trail the hand's moves (stiffer the tighter they hold)
      extra += this.lag.z * (1 - clamp(closure(this.target) / 1.2, 0, 0.85)) * (0.8 + f * 0.12);
      const curl = (S[f * 3] + S[f * 3 + 1]) * 0.5;
      _e.set(S[f * 3] + extra * 0.6, 0, fanOf(f, S[12] + (L > 0 ? L * 0.04 * Math.sin(t * 1.7) : 0) + this.lag.x * 0.4, curl), 'ZXY');
      row[0].rotation.copy(_e);
      row[1].rotation.set(S[f * 3 + 1] + extra, 0, 0);
      row[2].rotation.set(S[f * 3 + 2] + extra * 0.7, 0, 0);
    }
    let opp = S[13], t1 = S[14], t2 = S[15];
    if (L > 0) { opp += L * 0.03 * Math.sin(t * 1.1 + 2); t1 += L * 0.04 * Math.sin(t * 1.9); }
    if (fk > 0 && this.fidKind === 2) { const k = Math.sin(Math.PI * clamp(fk / 1.0, 0, 1)); opp += 0.35 * k; t1 += 0.25 * k + 0.12 * Math.sin(fk * 18) * k; t2 += 0.2 * k; }
    if (tr > 0) t2 += tr * 0.06 * Math.sin(t * 27);
    thumbQ(opp, this.tb[0].quaternion);
    this.tb[1].rotation.set(t1, 0, 0);
    this.tb[2].rotation.set(t2, 0, 0);
  }

  /** dt; the palm's world matrix (for the fingers' trailing) */
  update(dt: number, palmWorld?: THREE.Matrix4) {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    // blend (each finger a beat behind the one before as the hand closes)
    if (this.el < this.dur + 0.75) {
      this.el += dt;
      const sgn = this.closing ? 1 : -1;
      // the anticipation: open and spread through the first half of the move
      const pa = this.pre ? Math.sin(Math.PI * clamp(this.el / (this.dur * 0.55), 0, 1)) : 0;
      for (let i = 0; i < NS; i++) {
        const f = i < 12 ? Math.floor(i / 3) : -1, j = i % 3;
        // each finger a beat behind the next (the little finger leads a closing hand, the index an opening one)
        const delay = f >= 0 ? (sgn > 0 ? 3 - f : f) * 0.035 : i === 13 ? (sgn > 0 ? 0.06 : 0) : 0;
        const e = smooth((this.el - delay) / this.dur);
        let v = lerp(this.from[i], this.to[i], e);
        if (this.bump) { const b = Math.sin(Math.PI * e); if (i < 12) v -= b * 0.5; else if (i === 13) v -= b * 0.35; else if (i === 12) v += b * 0.2; }
        else if (pa > 0) { if (i < 12) v -= pa * (j === 0 ? 0.32 : 0.22) * (1 - e); else if (i === 12) v += pa * 0.5 * (1 - e); else if (i === 13) v -= pa * 0.3 * (1 - e); else if (i === 14) v -= pa * 0.2 * (1 - e); }
        // past the end the joint overshoots and settles: a closing grip squeezes in and gives back, an opening hand
        // flicks a touch past straight
        const tau = this.el - delay - this.dur;
        if (i < 16 && tau > 0) { const amp = i < 12 ? (sgn > 0 ? 0.075 : 0.05) * (j === 0 ? 1 : 0.7) : 0.04; v += sgn * amp * Math.exp(-6.5 * tau) * Math.sin(15 * tau); }
        else if (i < 12 && sgn > 0) v += 0.05 * Math.sin(Math.PI * e) * e;
        this.S[i] = v;
      }
    } else this.S.set(this.to);
    this.anchors();
    const e = smooth(this.el / this.dur);
    this.at.copy(this.atFrom).lerp(this.liveAt(this.target), e);
    if (e >= 1) this.atFrom.copy(this.at);
    // the hand's own motion: its acceleration (palm space) springs the fingers
    if (palmWorld && dt > 0) {
      _v.setFromMatrixPosition(palmWorld);
      if (!this.seen || dt > 0.09) { this.prevP.copy(_v); this.vel.set(0, 0, 0); this.acc.set(0, 0, 0); this.seen = true; }
      else {
        _v2.copy(_v).sub(this.prevP).divideScalar(dt);
        _v3.copy(_v2).sub(this.vel).divideScalar(dt);
        if (_v3.lengthSq() > 1600) _v3.setLength(40);
        this.acc.lerp(_v3, 1 - Math.exp(-dt * 18));
        this.vel.copy(_v2); this.prevP.copy(_v);
      }
      _m3.setFromMatrix4(palmWorld).invert();
      const aL = _v2.copy(this.acc).applyMatrix3(_m3);
      const tx = clamp(aL.x * 0.004, -0.25, 0.25), tz = clamp(-aL.z * 0.006, -0.35, 0.35);
      const w = 13, z = 0.32, h = Math.min(dt, 1 / 30);
      this.lagV.x += (-(w * w) * (this.lag.x - tx) - 2 * z * w * this.lagV.x) * h;
      this.lagV.z += (-(w * w) * (this.lag.z - tz) - 2 * z * w * this.lagV.z) * h;
      this.lag.x += this.lagV.x * h; this.lag.z += this.lagV.z * h;
    }
    // fidgets, only when the hand is loose
    const life = this.target.life ?? 0.3;
    if (this.fidT >= 0) { this.fidT += dt; if (this.fidT > 1.3) { this.fidT = -1; this.fidget = 4 + Math.random() * 6; } }
    else if (life >= 0.8 && (this.fidget -= dt) <= 0) { this.fidT = 0; this.fidKind = Math.floor(Math.random() * 3); }
    // contact: once a grip has closed the pads press flat on what they hold (a quick bite past, then the hold)
    const cl = closure(this.target), held = this.closing && life < 0.3 && cl > 0.45 && this.el > this.dur * 0.85 ? clamp(cl / 1.3, 0.3, 1) : 0;
    this.compV += (-(22 * 22) * (this.comp - held) - 2 * 0.38 * 22 * this.compV) * Math.min(dt, 1 / 30);
    this.comp = clamp(this.comp + this.compV * Math.min(dt, 1 / 30), -0.2, 1.4);
    // the wrist: a loose hand's breath, and the hand's weight (it trails the arm's moves and swings past when they stop)
    const loose = 1 - clamp(cl / 1.2, 0, 0.7);
    this.wristFlex = this.S[16] + (life > 0.5 ? 0.025 * Math.sin(this.t * 0.9) : 0.008 * Math.sin(this.t * 0.9)) + this.lag.z * 0.55 * loose + this.wristAdd[0];
    this.wristDev = this.S[17] - this.lag.x * 0.4 * loose + this.wristAdd[1];
    this.apply(this.S, true);
    const c = Math.max(0, this.comp);
    for (let f = 0; f < 4; f++) this.fb[f][2].scale.set(1 + 0.05 * c, 1, 1 - 0.12 * c);
    this.tb[2].scale.set(1 + 0.05 * c, 1, 1 - 0.12 * c);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.skeleton.dispose();
    this.group.removeFromParent();
  }
}
