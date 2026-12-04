// The first-person hands' moves: short clips of keyed hand positions, palm facings, forearm directions, poses
// and wrist bends, played on an FpArm (src/fp/hands.ts: arm.play(name)). The arm eases into a clip from wherever
// its owner holds it and back out again at the end; between the keys the hand runs on a smooth curve and a
// spring gives it weight (it lags a fast move and swings a touch past where it stops), the fingers trail the
// moves and grips close with the hand's own anticipation, stagger and settle (src/fp/handRig.ts).
//
// Space: the eye's (the overlay camera's): +X right, +Y up, looking down -Z, metres. Keys are written for a
// right arm; the left mirrors them. h is where the hand's grip point goes, n which way the palm faces, a the
// forearm's direction (elbow to wrist). A `rel` clip's h is an offset from where the hand was, and the hand
// keeps its facing unless a key gives one. Keys without a channel carry the last one on.
import type { F3, HandPose, PoseDef } from './handRig';

export interface ClipKey {
  t: number;
  h?: F3; n?: F3; a?: F3;
  pose?: HandPose | PoseDef;
  /** the pose blend's length (s) */
  pd?: number;
  /** extra wrist [flex toward the palm, bend toward the thumb] */
  w?: [number, number];
  /** how the hand gets here: 'io' (default), 'in' (speeding up into it: a strike), 'out' (slowing into it), 'lin' */
  e?: 'io' | 'in' | 'out' | 'lin';
  /** a recorded sound as the key lands (src/audio: knock, switch, click, cloth, grab, whoosh) */
  sfx?: string; vol?: number;
}
export interface ClipDef {
  dur: number;
  keys: ClipKey[];
  loop?: boolean;
  /** h is an offset from where the hand was (idle fidgets, shaking what it holds) */
  rel?: boolean;
  /** play it on both arms (mirrored); ladder-style clips offset the left by `lag` seconds */
  both?: boolean; lag?: number;
  /** the arm it belongs to when one is asked for (a watch is on the left wrist) */
  side?: 'left' | 'right';
  /** idle fidget: the arms pick these on their own when they rest */
  idle?: boolean;
}

// a few facings and forearm lines (camera space, right arm)
const PALM_AWAY: F3 = [0, 0.05, -1], PALM_ME: F3 = [0, 0.15, 1], PALM_IN: F3 = [-1, 0.02, 0.05], PALM_DOWN: F3 = [-0.2, -1, -0.25];
const FWD: F3 = [-0.25, 0.5, -0.83], UP: F3 = [-0.05, 0.92, -0.38];

/** a run of keys from a function of their index (shakes, strokes, taps) */
function run(n: number, t0: number, dt: number, f: (i: number) => Partial<ClipKey>): ClipKey[] {
  const out: ClipKey[] = [];
  for (let i = 0; i < n; i++) out.push({ t: t0 + i * dt, ...f(i) });
  return out;
}

export const CLIPS: Record<string, ClipDef> = {
  // ---------------------------------------------------------------- gestures
  wave: { dur: 1.85, keys: [
    { t: 0.34, h: [0.09, -0.01, -0.46], a: UP, n: [-0.1, 0.1, -1], pose: 'open', pd: 0.26, e: 'out' },
    ...run(4, 0.58, 0.24, (i) => (i % 2 === 0 ? { h: [0.13, 0.01, -0.46], a: [0.32, 0.9, -0.3], w: [0, 0.22] } : { h: [0.04, 0.01, -0.46], a: [-0.24, 0.92, -0.3], w: [0, -0.22] })),
    { t: 1.55, h: [0.09, 0.0, -0.46], a: UP, w: [0, 0] },
  ] },
  point: { dur: 1.6, keys: [
    { t: 0.3, h: [0.08, -0.06, -0.5], a: [-0.25, 0.45, -0.86], n: [-0.35, -0.9, 0.1], pose: 'point', e: 'out' },
    { t: 0.85, h: [0.08, -0.052, -0.535], e: 'in' }, { t: 1.02, h: [0.08, -0.058, -0.505], e: 'out' },
  ] },
  thumbsup: { dur: 1.5, keys: [
    { t: 0.3, h: [0.1, -0.05, -0.42], a: [-0.35, 0.62, -0.7], n: PALM_IN, pose: 'thumbsup', e: 'out' },
    { t: 0.58, h: [0.1, -0.028, -0.42], e: 'out' }, { t: 0.76, h: [0.1, -0.05, -0.42] },
  ] },
  ok: { dur: 1.4, keys: [{ t: 0.32, h: [0.1, -0.05, -0.43], a: [-0.3, 0.68, -0.67], n: [-0.6, 0, -0.8], pose: 'ok', e: 'out' }] },
  stop: { dur: 1.3, keys: [{ t: 0.26, h: [0.08, -0.04, -0.46], a: [-0.15, 0.7, -0.7], n: PALM_AWAY, pose: 'stop', e: 'out' }] },
  beckon: { dur: 1.55, keys: [
    { t: 0.3, h: [0.08, -0.08, -0.44], a: [-0.2, 0.6, -0.77], n: [0, 0.45, 0.9], pose: 'point', e: 'out' },
    ...run(4, 0.5, 0.2, (i) => ({ pose: i % 2 === 0 ? 'beckon' : 'point', pd: 0.16 })),
  ] },
  /** counting on the fingers, one to five */
  count: { dur: 2.75, keys: [
    { t: 0.3, h: [0.08, -0.035, -0.42], a: [-0.1, 0.85, -0.5], n: PALM_ME, pose: 'point', pd: 0.2, e: 'out' },
    ...(['peace', 'three', 'four', 'open'] as HandPose[]).map((p, i): ClipKey => ({ t: 0.75 + i * 0.45, pose: p, pd: 0.2, h: [0.08, -0.03 - (i % 2) * 0.006, -0.42] })),
  ] },
  /** knuckles on a door, three times */
  knock: { dur: 1.6, keys: [
    { t: 0.3, h: [0.08, -0.03, -0.44], a: [-0.2, 0.7, -0.68], n: [-0.6, -0.1, 0.8], pose: 'knock', pd: 0.22, e: 'out' },
    ...run(3, 0.52, 0.24, () => ({ h: [0.08, -0.03, -0.492], e: 'in', sfx: 'knock', vol: 0.8 })),
    ...run(3, 0.64, 0.24, () => ({ h: [0.08, -0.024, -0.446], e: 'out' })),
  ] },
  // ---------------------------------------------------------------- doors, switches, machines
  push: { dur: 1.75, keys: [
    { t: 0.3, h: [0.1, -0.06, -0.44], a: FWD, n: PALM_AWAY, pose: 'brace', e: 'out' },
    { t: 1.05, h: [0.1, -0.05, -0.56], e: 'io' }, { t: 1.45, h: [0.1, -0.05, -0.6], e: 'out' },
  ] },
  pull: { dur: 1.35, keys: [
    { t: 0.32, h: [0.12, -0.12, -0.52], a: [-0.15, 0.5, -0.85], n: PALM_IN, pose: 'pull', e: 'out' },
    { t: 0.95, h: [0.14, -0.13, -0.38], e: 'io', sfx: 'grab', vol: 0.4 },
  ] },
  /** a doorknob: take it, turn it, draw the door */
  knob: { dur: 1.5, keys: [
    { t: 0.32, h: [0.1, -0.1, -0.46], a: [-0.2, 0.55, -0.8], n: PALM_IN, pose: 'knob', e: 'out' },
    { t: 0.78, n: [-0.55, 0.83, 0.05], w: [0, 0.12], e: 'io', sfx: 'click', vol: 0.5 },
    { t: 1.15, h: [0.11, -0.1, -0.39] },
  ] },
  /** a valve wheel: hand over hand round the rim */
  valve: { dur: 2.0, keys: [
    { t: 0.3, h: [0.01, -0.0, -0.5], a: [-0.3, 0.75, -0.6], n: [0, -0.3, -1], pose: 'valve', e: 'out' },
    { t: 0.7, h: [0.09, -0.02, -0.5], a: [0.05, 0.8, -0.6] }, { t: 1.1, h: [0.12, -0.1, -0.5], a: [0.3, 0.6, -0.7], n: [-0.4, -0.2, -0.9] },
    { t: 1.25, pose: 'open', pd: 0.14 }, { t: 1.7, h: [0.01, -0.0, -0.5], a: [-0.3, 0.75, -0.6], n: [0, -0.3, -1] }, { t: 1.82, pose: 'valve', pd: 0.16 },
  ] },
  /** a keypad: five numbers in */
  keypad: { dur: 2.3, keys: [
    { t: 0.3, h: [0.06, -0.08, -0.46], a: FWD, n: PALM_DOWN, pose: 'type', e: 'out' },
    ...([[0, 0], [0.022, 0], [0.022, -0.022], [-0.022, -0.022], [0, 0.022]] as [number, number][]).flatMap(([dx, dy], i): ClipKey[] => [
      { t: 0.5 + i * 0.32, h: [0.06 + dx, -0.08 + dy, -0.46] },
      { t: 0.58 + i * 0.32, h: [0.06 + dx, -0.08 + dy, -0.475], e: 'in', sfx: 'click', vol: 0.45 },
      { t: 0.68 + i * 0.32, h: [0.06 + dx, -0.08 + dy, -0.46], e: 'out' },
    ]),
  ] },
  /** a wall switch flicked up */
  flip: { dur: 1.1, keys: [
    { t: 0.3, h: [0.09, -0.075, -0.48], a: FWD, n: PALM_DOWN, pose: 'type', e: 'out' },
    { t: 0.42, h: [0.09, -0.072, -0.49] }, { t: 0.5, h: [0.09, -0.035, -0.49], e: 'in', sfx: 'switch', vol: 0.6 },
    { t: 0.75, h: [0.1, -0.05, -0.46], e: 'out' },
  ] },
  /** a lever hauled down */
  lever: { dur: 1.8, keys: [
    { t: 0.32, h: [0.12, 0.04, -0.5], a: [-0.1, 0.8, -0.6], n: [0, -0.5, -0.85], pose: 'grip', e: 'out' },
    { t: 1.2, h: [0.12, -0.16, -0.45], a: [-0.15, 0.4, -0.9], e: 'io', sfx: 'switch', vol: 0.7 },
  ] },
  /** palm down, wiping a surface clean */
  wipe: { dur: 1.9, keys: [
    { t: 0.3, h: [0.08, -0.2, -0.46], a: [-0.3, 0.35, -0.88], n: PALM_DOWN, pose: 'flat', e: 'out' },
    ...run(4, 0.62, 0.3, (i) => ({ h: [i % 2 === 0 ? 0.01 : 0.13, -0.2 - (i % 2) * 0.006, -0.46 - i * 0.008], sfx: 'cloth', vol: 0.35 })),
  ] },
  /** clawing at a wall */
  scratch: { dur: 1.5, keys: [
    { t: 0.3, h: [0.1, 0.0, -0.47], a: UP, n: PALM_AWAY, pose: 'scratch', e: 'out' },
    ...run(3, 0.5, 0.28, () => ({ h: [0.1, -0.07, -0.475], e: 'in', sfx: 'cloth', vol: 0.3 })),
    ...run(3, 0.64, 0.28, () => ({ h: [0.1, 0.0, -0.47], e: 'out' })),
  ] },
  /** fingers laced and pushed out till the knuckles go (both hands) */
  crack: { dur: 2.0, both: true, keys: [
    { t: 0.35, h: [0.04, -0.11, -0.36], a: [-0.6, 0.55, -0.55], n: [-1, 0, 0], pose: 'tense', e: 'out' },
    { t: 0.95, h: [0.045, -0.06, -0.47], a: [-0.35, 0.3, -0.88], n: [-0.2, 0.2, -1], pose: 'open', pd: 0.3, w: [-0.55, 0], e: 'in' },
    { t: 1.35, h: [0.045, -0.06, -0.47], w: [-0.6, 0] },
  ] },
  /** the wrist turned up to look at the watch (left arm) */
  watch: { dur: 1.9, side: 'left', keys: [
    { t: 0.36, h: [-0.03, -0.1, -0.35], a: [-1, 0.22, -0.12], n: [0, -0.72, -0.7], pose: 'relaxed', e: 'out', sfx: 'cloth', vol: 0.3 },
    { t: 1.5, h: [-0.025, -0.104, -0.352] },
  ] },
  /** shaking the hand loose */
  shakeoff: { dur: 1.2, rel: true, keys: [
    ...run(14, 0.08, 0.07, (i) => ({ h: [(i % 2 ? -1 : 1) * 0.008, (i % 2 ? -1 : 1) * 0.03 * (1 - i / 16), 0], pose: i === 0 ? 'relaxed' : undefined, e: 'lin' })),
    { t: 1.1, h: [0, 0, 0] },
  ] },
  // ---------------------------------------------------------------- things
  /** reaching out, taking hold, drawing it back */
  reach: { dur: 1.45, keys: [
    { t: 0.36, h: [0.06, -0.1, -0.56], a: [-0.25, 0.45, -0.86], n: [-0.6, -0.7, 0.1], pose: 'reach', pd: 0.3, e: 'io' },
    { t: 0.56, pose: 'grip', sfx: 'grab', vol: 0.5 },
    { t: 1.15, h: [0.12, -0.16, -0.4], e: 'io' },
  ] },
  drop: { dur: 0.95, rel: true, keys: [
    { t: 0.22, h: [0, 0.02, 0], e: 'out' }, { t: 0.34, h: [0, 0.026, -0.006], pose: 'open', pd: 0.12 },
    { t: 0.75, h: [0, 0, 0], pose: 'relaxed', pd: 0.3 },
  ] },
  throw: { dur: 1.25, keys: [
    { t: 0.36, h: [0.2, 0.02, -0.22], a: [0.1, 0.9, 0.2], n: [-0.6, 0, -0.8], pose: 'grip', e: 'out' },
    { t: 0.56, pose: 'open', pd: 0.1 },
    { t: 0.6, h: [0.04, 0.0, -0.62], a: [-0.3, 0.4, -0.86], e: 'in', sfx: 'whoosh', vol: 0.6 },
    { t: 0.95, h: [0.06, -0.12, -0.5], e: 'out' },
  ] },
  pour: { dur: 2.5, keys: [
    { t: 0.3, h: [0.06, -0.04, -0.42], a: [-0.4, 0.6, -0.7], n: PALM_IN, pose: 'bottle', e: 'out' },
    { t: 0.95, n: [-0.5, -0.86, 0], h: [0.05, -0.03, -0.42] }, { t: 1.8, n: [-0.5, -0.86, 0] }, { t: 2.25, n: PALM_IN },
  ] },
  shakecan: { dur: 1.3, rel: true, keys: [
    { t: 0, pose: 'can', h: [0, 0, 0] },
    ...run(12, 0.12, 0.09, (i) => ({ h: [0, (i % 2 ? -1 : 1) * 0.035, (i % 2 ? 1 : -1) * 0.008], e: 'io' })),
    { t: 1.2, h: [0, 0, 0] },
  ] },
  /** a strip peeled off (a banana, a label) */
  peel: { dur: 1.45, keys: [
    { t: 0.3, h: [0.06, -0.08, -0.4], a: [-0.4, 0.6, -0.7], n: [-0.6, -0.6, 0.5], pose: 'pinch', e: 'out' },
    { t: 1.1, h: [0.13, -0.17, -0.37], e: 'io', sfx: 'cloth', vol: 0.3 },
  ] },
  /** a wrapper torn open (both hands pull apart) */
  tear: { dur: 1.1, both: true, keys: [
    { t: 0.3, h: [0.035, -0.1, -0.4], a: [-0.6, 0.55, -0.55], n: [-0.7, 0, 0.7], pose: 'pinch', e: 'out' },
    { t: 0.55, h: [0.035, -0.1, -0.4] }, { t: 0.66, h: [0.1, -0.09, -0.385], e: 'out', sfx: 'cloth', vol: 0.6 },
  ] },
  /** a jar lid twisted off */
  jar: { dur: 2.1, keys: [
    { t: 0.3, h: [0.06, -0.14, -0.42], a: [-0.3, 0.4, -0.86], n: [0, -1, 0], pose: 'jar', e: 'out' },
    ...run(4, 0.62, 0.32, (i) => ({ a: i % 2 === 0 ? [-0.55, 0.38, -0.74] : [0.05, 0.42, -0.9], w: [0, i % 2 === 0 ? -0.15 : 0.1], pose: i % 2 === 0 ? 'jar' : 'claw', pd: 0.14 })),
    { t: 1.95, h: [0.07, -0.1, -0.42] },
  ] },
  /** the lens raised to the eye and swept */
  lens: { dur: 2.4, keys: [
    { t: 0.36, h: [0.02, -0.05, -0.34], a: [-0.5, 0.7, -0.5], n: [-0.9, 0, 0.3], pose: 'lens', e: 'out' },
    { t: 1.0, h: [0.05, -0.04, -0.36] }, { t: 1.6, h: [-0.01, -0.06, -0.35] }, { t: 2.15, h: [0.02, -0.05, -0.34] },
  ] },
  /** a flashlight: clicked on and swept round */
  flashlight: { dur: 2.7, keys: [
    { t: 0.3, h: [0.1, -0.1, -0.42], a: [-0.15, 0.45, -0.88], n: PALM_IN, pose: 'torch', e: 'out' },
    { t: 0.55, pose: 'torchClick', pd: 0.08, sfx: 'click', vol: 0.6 }, { t: 0.7, pose: 'torch', pd: 0.1 },
    { t: 1.3, h: [0.04, -0.09, -0.44], a: [-0.4, 0.42, -0.8] }, { t: 2.0, h: [0.14, -0.1, -0.42], a: [0.05, 0.45, -0.89] },
    { t: 2.5, h: [0.1, -0.1, -0.42], a: [-0.15, 0.45, -0.88] },
  ] },
  /** inspecting what the hand holds: brought close and turned over */
  inspect: { dur: 2.2, rel: true, keys: [
    { t: 0.3, h: [-0.03, 0.06, 0.05], n: [-1, 0.1, 0.2], e: 'out' },
    { t: 0.9, n: [-0.3, 0.4, 0.85] }, { t: 1.5, n: [-0.9, -0.2, -0.3] }, { t: 2.0, n: [-1, 0.1, 0.2] },
  ] },
  /** hand over hand up a ladder (both arms, the left half a beat behind) */
  ladder: { dur: 1.6, loop: true, both: true, lag: 0.8, keys: [
    { t: 0, h: [0.1, 0.06, -0.42], a: [0, 0.95, -0.3], n: [0, -0.2, -1], pose: 'hook' },
    { t: 0.9, h: [0.1, -0.2, -0.4], a: [-0.05, 0.85, -0.5], e: 'io' },
    { t: 1.0, pose: 'open', pd: 0.15 },
    { t: 1.45, h: [0.1, 0.08, -0.43], a: [0, 0.95, -0.3], e: 'io' },
    { t: 1.5, pose: 'hook', pd: 0.12, sfx: 'grab', vol: 0.35 },
    { t: 1.6, h: [0.1, 0.06, -0.42] },
  ] },
  /** a lift's scissor gate hauled across */
  gate: { dur: 1.3, keys: [
    { t: 0.28, h: [0.2, -0.08, -0.46], a: [0.1, 0.55, -0.83], n: PALM_IN, pose: 'pull', e: 'out' },
    { t: 0.95, h: [-0.02, -0.085, -0.47], a: [-0.45, 0.5, -0.74], e: 'io' },
  ] },
  /** one button pressed (a lift's floor, a buzzer) */
  press: { dur: 1.0, keys: [
    { t: 0.3, h: [0.12, -0.04, -0.46], a: FWD, n: PALM_DOWN, pose: 'button', e: 'out' },
    { t: 0.42, h: [0.12, -0.04, -0.478], e: 'in', sfx: 'click', vol: 0.55 }, { t: 0.56, h: [0.12, -0.04, -0.462], e: 'out' },
  ] },
  /** a hand on the stair rail, sliding and taking hold again */
  rail: { dur: 1.1, loop: true, keys: [
    { t: 0, h: [0.22, -0.22, -0.52], a: [0.1, 0.35, -0.93], n: [-0.3, -0.95, 0], pose: 'hook' },
    { t: 0.75, h: [0.22, -0.24, -0.38], e: 'lin' }, { t: 0.8, pose: 'reach', pd: 0.12 },
    { t: 1.05, h: [0.22, -0.2, -0.52], e: 'io' }, { t: 1.08, pose: 'hook', pd: 0.1 }, { t: 1.1, h: [0.22, -0.22, -0.52] },
  ] },
  /** hands down on the floor of a duct, crawling (both, the left half a beat behind) */
  crawl: { dur: 1.0, loop: true, both: true, lag: 0.5, keys: [
    { t: 0, h: [0.13, -0.3, -0.5], a: [-0.1, 0.25, -0.96], n: [-0.1, -1, 0.1], pose: 'brace', w: [-0.3, 0] },
    { t: 0.55, h: [0.13, -0.33, -0.32], e: 'lin', sfx: 'cloth', vol: 0.25 },
    { t: 0.8, h: [0.13, -0.24, -0.44], e: 'io' }, { t: 1.0, h: [0.13, -0.3, -0.5], e: 'out' },
  ] },
  /** both hands up, palms out, against something coming at the face */
  fend: { dur: 2.2, both: true, keys: [
    { t: 0.3, h: [0.09, -0.02, -0.4], a: [-0.2, 0.75, -0.62], n: PALM_AWAY, pose: 'brace', e: 'out' },
    { t: 1.2, h: [0.08, -0.0, -0.34], pose: 'tense', pd: 0.4 }, { t: 2.0, h: [0.07, 0.02, -0.28] },
  ] },
  /** a hand braced flat on a wall */
  brace: { dur: 2.2, keys: [
    { t: 0.34, h: [0.13, -0.04, -0.42], a: [0, 0.6, -0.8], n: [0.1, 0, -1], pose: 'brace', e: 'out', sfx: 'cloth', vol: 0.4 },
    { t: 0.5, h: [0.13, -0.046, -0.414] }, { t: 1.9, h: [0.13, -0.05, -0.412] },
  ] },
  // ---------------------------------------------------------------- idle fidgets (the arms pick these at rest)
  idle_stretch: { dur: 1.7, rel: true, idle: true, keys: [
    { t: 0.4, pose: 'reach', pd: 0.38, w: [-0.35, 0], h: [0, 0.012, -0.01] }, { t: 0.95, w: [-0.38, 0] },
    { t: 1.35, pose: 'relaxed', pd: 0.42, w: [0, 0], h: [0, 0, 0] },
  ] },
  idle_drum: { dur: 1.5, rel: true, idle: true, keys: [
    { t: 0.15, pose: 'drum0', pd: 0.15 },
    ...run(8, 0.32, 0.085, (i) => ({ pose: (['drum1', 'drum2', 'drum3', 'drum4'] as HandPose[])[i % 4], pd: 0.07 })),
    { t: 1.1, pose: 'drum0', pd: 0.1 }, { t: 1.3, pose: 'relaxed', pd: 0.3 },
  ] },
  idle_fist: { dur: 1.5, rel: true, idle: true, keys: [
    { t: 0.32, pose: 'fist', pd: 0.3, w: [0.12, 0] }, { t: 0.75, w: [0.14, 0.04] },
    { t: 0.85, pose: 'open', pd: 0.18, w: [0, 0] }, { t: 1.2, pose: 'relaxed', pd: 0.35 },
  ] },
  idle_roll: { dur: 1.7, rel: true, idle: true, keys: [
    { t: 0.3, w: [0.32, 0] }, { t: 0.65, w: [0, 0.22] }, { t: 1.0, w: [-0.3, 0] }, { t: 1.3, w: [0, -0.2] }, { t: 1.6, w: [0, 0] },
  ] },
  idle_shake: { dur: 0.9, rel: true, idle: true, keys: [
    ...run(8, 0.06, 0.07, (i) => ({ h: [(i % 2 ? -1 : 1) * 0.005, (i % 2 ? -1 : 1) * 0.018 * (1 - i / 10), 0], e: 'lin' })),
    { t: 0.75, h: [0, 0, 0] },
  ] },
};
CLIPS.count1 = CLIPS.point;
for (const c of Object.values(CLIPS)) c.keys.sort((p, q) => p.t - q.t);

export const IDLE_CLIPS = Object.keys(CLIPS).filter((k) => CLIPS[k].idle);
export type HandClip = keyof typeof CLIPS;
