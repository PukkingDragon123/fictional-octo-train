// The wound record: one per wound, kept on the body (Body.parts[part].injuries), and the only thing anything else reads.
// Where it landed, what made it, how deep and how long it is, how much it has bled over the skin, how dirty it is, how it
// was closed and covered, and how old it is. This file is the medicine: how a wound starts, what a few hours do to it,
// how much it hurts, the scar it leaves, and what of it can be seen (WoundMark, painted by src/entities/gg/wounds.ts).
//
// The order of treatment is the player's: stop the bleeding, clean, close, cover, rest. Nothing here rolls dice for an
// infection: dirt left in a wound grows into one at a rate the wound shows on its own skin a day before it is dangerous.
import type { BodyPart } from '../items/item';
import type { Body, Injury, InjuryType } from './body';
import type { HumanRig, RigCondition } from '../entities/humanRig';

export type WoundCause = 'bite' | 'claw' | 'cut' | 'stab' | 'gunshot' | 'blunt' | 'burn' | 'fall' | 'glass';

/** a healed wound: it stays on the skin for good */
export interface Scar {
  part: BodyPart; cause: WoundCause;
  at: [number, number]; rot: number; size: number; depth: number; seed: number;
  /** 0 a thin clean line .. 1 wide, puckered and shiny */
  bad: number;
  /** it was stitched (the thread leaves its own dots) */
  st: boolean;
  /** hours since it closed: a scar starts pink and pales over a couple of weeks */
  t: number;
}

/** what a kind of blow does to flesh: length (cm), depth 0 skin .. 1 bone, the dirt it carries in, the crush round it */
const CAUSE: Record<InjuryType, { cause: WoundCause; cm: [number, number]; depth: [number, number]; dirt: number; crush: number }> = {
  bruise: { cause: 'blunt', cm: [6, 13], depth: [0, 0], dirt: 0, crush: 1 },
  scratch: { cause: 'claw', cm: [5, 9], depth: [0.1, 0.22], dirt: 0.4, crush: 0 },
  laceration: { cause: 'cut', cm: [4.5, 8], depth: [0.28, 0.5], dirt: 0.3, crush: 0.1 },
  deep: { cause: 'cut', cm: [7, 11], depth: [0.6, 0.95], dirt: 0.4, crush: 0.15 },
  bite: { cause: 'bite', cm: [6.5, 9.5], depth: [0.35, 0.8], dirt: 0.8, crush: 0.7 },
  burn: { cause: 'burn', cm: [6, 13], depth: [0.2, 0.7], dirt: 0.2, crush: 0 },
  fracture: { cause: 'fall', cm: [8, 13], depth: [0, 0], dirt: 0, crush: 1 },
  glass: { cause: 'glass', cm: [2.5, 4.5], depth: [0.3, 0.55], dirt: 0.35, crush: 0 },
  bullet: { cause: 'gunshot', cm: [1.1, 1.6], depth: [0.75, 1], dirt: 0.5, crush: 0.4 },
  amputation: { cause: 'cut', cm: [9, 9], depth: [1, 1], dirt: 0.5, crush: 0.3 },
};
/** how much of each part's height a wound may land in, and its height in metres (a 1.75 m body) */
const SPAN: Record<string, { lo: number; hi: number; len: number; r: number }> = {
  head: { lo: 0.45, hi: 0.85, len: 0.22, r: 0.08 }, neck: { lo: 0.35, hi: 0.6, len: 0.09, r: 0.05 },
  torso_u: { lo: 0.25, hi: 0.8, len: 0.32, r: 0.14 }, torso_l: { lo: 0.25, hi: 0.8, len: 0.18, r: 0.13 }, groin: { lo: 0.4, hi: 0.7, len: 0.1, r: 0.12 },
  uarm: { lo: 0.3, hi: 0.68, len: 0.28, r: 0.045 }, farm: { lo: 0.32, hi: 0.72, len: 0.25, r: 0.038 }, hand: { lo: 0.55, hi: 0.75, len: 0.18, r: 0.035 },
  thigh: { lo: 0.36, hi: 0.72, len: 0.4, r: 0.075 }, shin: { lo: 0.4, hi: 0.78, len: 0.4, r: 0.05 }, foot: { lo: 0.5, hi: 0.7, len: 0.09, r: 0.045 },
};
const keyOf = (part: string) => (part.startsWith('torso') ? part : part.replace(/_[lr]$/, ''));
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const wrap180 = (a: number) => ((a + 540) % 360) - 180;
/** a steady random number from the wound's own seed (an old save's wounds land in the same place every time) */
const rnd = (seed: number, k: number) => { let h = Math.imul((seed | 0) ^ (k * 374761393), 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** the side a blow came from, as the body sees it: degrees, 0 in front, + on its left (facing in the game's own angle) */
export function hitAngle(facing: number, x: number, z: number, fx: number, fz: number): number {
  const ax = fx - x, az = fz - z;
  if (Math.hypot(ax, az) < 0.05) return 0;
  const f = ax * Math.cos(facing) + az * Math.sin(facing), l = ax * Math.sin(facing) - az * Math.cos(facing);
  return Math.atan2(l, f) * 180 / Math.PI;
}

/** Where on the part it lands: [degrees round it (0 front; + outward on a limb, + the unit's left on the trunk), height 0..1]. */
function placeOn(part: BodyPart, seed: number, from: number | undefined, others: { at?: [number, number] }[]): [number, number] {
  const k = keyOf(part), S = SPAN[k] ?? SPAN.torso_u, right = part.endsWith('_r'), limb = /^(uarm|farm|hand|thigh|shin|foot)/.test(k);
  let best: [number, number] = [20, 0.5], bestD = -1;
  for (let i = 0; i < 6; i++) {
    let a: number;
    if (from !== undefined) a = (limb && right ? -from : from) + (rnd(seed, i * 3 + 1) - 0.5) * 60;
    else a = limb ? -25 + rnd(seed, i * 3 + 1) * 110 : (rnd(seed, i * 3 + 1) - 0.5) * 100;
    a = wrap180(a);
    // the inside of a limb is shut away behind the other one: what comes from there lands on its front or its back
    if (limb && a < -40 && a > -150) a = a > -95 ? -40 + rnd(seed, i * 3 + 2) * 25 : -150 - rnd(seed, i * 3 + 2) * 20;
    // a hand and a foot take it on the back of them; a head never in the eyes
    if (k === 'hand') a = 90 + (rnd(seed, i * 3 + 2) - 0.5) * 30;
    if (k === 'foot') a = 40 + (rnd(seed, i * 3 + 2) - 0.5) * 50;
    if ((k === 'head' || k === 'neck') && Math.abs(a) < 48) a = (a < 0 ? -1 : 1) * (48 + rnd(seed, i * 3 + 2) * 25);
    const h = S.lo + (S.hi - S.lo) * rnd(seed, i * 3 + 3);
    let d = 9;
    for (const o of others) if (o.at) d = Math.min(d, Math.hypot(wrap180(o.at[0] - a) * Math.PI / 180 * S.r, (o.at[1] - h) * S.len));
    if (d > bestD) { bestD = d; best = [Math.round(a), Math.round(h * 100) / 100]; }
    if (d > 0.09) break;
  }
  return best;
}

/** fill in the record of a new wound (and of one out of an old save, which only had a type and a part) */
export function fillWound(inj: Injury, o: { cause?: WoundCause; from?: number; dirty?: boolean; near?: { at?: [number, number] }[]; old?: boolean } = {}): Injury {
  const C = CAUSE[inj.type], seed = inj.seed ?? (inj.seed = (Math.imul(inj.id, 2654435761) >>> 8) & 0xffff), s = inj.sev;
  inj.cause ??= o.cause ?? C.cause;
  inj.at ??= placeOn(inj.part, seed, o.from, o.near ?? []);
  // a slash runs down and across; a jaw closes square on
  inj.rot ??= Math.round(inj.cause === 'bite' ? (rnd(seed, 21) - 0.5) * 50 : (rnd(seed, 22) < 0.5 ? -1 : 1) * (22 + rnd(seed, 21) * 44));
  inj.depth ??= inj.type === 'bruise' ? 0 : C.depth[0] + (C.depth[1] - C.depth[0]) * s;
  inj.size ??= Math.round((C.cm[0] + (C.cm[1] - C.cm[0]) * clamp(s * 0.8 + rnd(seed, 23) * 0.3, 0, 1)) * 10) / 10;
  if (inj.cause === 'stab') { inj.size = Math.min(inj.size, 3.2); inj.depth = Math.max(inj.depth, 0.8); }
  inj.dirt ??= o.old ? (inj.disinfected > 0 ? 0 : 0.2) : C.dirt * (o.dirty === false ? 0.4 : 1) * (0.8 + rnd(seed, 24) * 0.3);
  inj.clot ??= o.old ? clamp(inj.age * 0.2, 0, 0.8) : 0;
  inj.mess ??= inj.bleed > 0 ? clamp(0.12 + inj.bleed * 0.35, 0, 0.6) : 0;
  inj.swell ??= 0;
  inj.bad ??= 0;
  return inj;
}

/** deep enough that its edges must be brought together (a burn and a bullet's hole fill in from the bottom) */
const gaping = (inj: Injury) => (inj.depth ?? 0) > 0.5 && inj.type !== 'burn' && inj.type !== 'bullet';
/** a hole in the skin (a bruise and a break have none) */
export const isOpen = (inj: Injury) => inj.type !== 'bruise' && inj.type !== 'fracture';

/**
 * How much of a wound is felt, by its age: the shock of it, a dull hour, the throb when it swells (its peak, six to ten
 * hours in), then less every day. 1 at the peak.
 */
export function woundFelt(inj: Injury): number {
  const a = inj.age;
  const shock = 0.35 * Math.exp(-a / 0.12), rise = 0.72 + 0.28 * clamp(a / 6, 0, 1), fade = inj.type === 'fracture' || inj.type === 'amputation' ? 1 : 0.3 + 0.7 * Math.exp(-Math.max(0, a - 9) / 40);
  return (rise + shock) * fade * (1 - inj.heal * 0.9);
}
/** how swollen it is, 0..1: up over the first evening, down again by the third day; an infection keeps it up */
export function woundSwell(inj: Injury): number {
  const C = CAUSE[inj.type], a = inj.age, up = clamp(a / 7, 0, 1), down = Math.exp(-Math.max(0, a - 12) / 30);
  return clamp((0.25 + 0.75 * C.crush) * (0.35 + inj.sev * 0.75) * up * down * (1 - inj.heal) + inj.infection * 0.9, 0, 1);
}

/** what the clot, the stitches, the dressing and a tourniquet leave of the bleeding (Body.injuryBleed) */
export function woundFlow(inj: Injury): number {
  if (inj.heal > 0.8) return 0;
  let b = inj.bleed * (1 - inj.heal) * (1 - (inj.clot ?? 0));
  if (inj.stitched) b *= 0.05;
  if (inj.bandage) b *= inj.bandage.soak > 0.95 ? 0.5 : 0.1;
  if (inj.tq != null) b *= 0.03;
  return b;
}

export interface WoundCare { heal: number; asleep: boolean; resting: boolean; running: boolean; wetFloor: number; antibiotics: boolean; sickly: boolean }

/** some hours in the life of one wound (Body.update). flow: what it bleeds now. */
export function stepWound(inj: Injury, dh: number, flow: number, c: WoundCare) {
  if (inj.cause === undefined || inj.at === undefined) fillWound(inj, { old: true });
  const depth = inj.depth ?? 0, open = isOpen(inj), stump = inj.type === 'amputation', B = inj.bandage;
  inj.age += dh;
  if (inj.tq != null) inj.tq += dh;
  inj.swell = woundSwell(inj);

  // ---- the clot: a shallow cut closes itself in an hour, a deep one never quite does; pressure and rest help it, running tears it
  if (open && inj.bleed > 0 && !stump) {
    // (left gaping it oozes for most of a day before it is really shut)
    const top = inj.stitched || !gaping(inj) ? 1 : 0.86 + 0.14 * clamp((inj.age - 6) / 14, 0, 1);
    let k = 0.15 + 0.75 * Math.pow(1 - Math.min(1, depth), 2);
    if (B) k *= 2.4;
    if (c.resting || c.asleep) k *= 1.6;
    if (inj.foreign) k *= 0.35;
    if (c.running && !inj.stitched) { if (depth > 0.3) inj.clot = Math.max(0, (inj.clot ?? 0) - (B ? 0.35 : 0.7) * dh); k = 0; }
    if ((inj.clot ?? 0) < top) inj.clot = Math.min(top, (inj.clot ?? 0) + k * dh);
  }
  // ---- what has run down the skin, and what the dressing has drunk
  if (B) {
    B.soak = clamp(B.soak + (flow * 3 + 0.006) * dh, 0, 1);
    if (B.soak > 0.6) B.clean = false;
    if (B.soak > 0.9) inj.mess = clamp((inj.mess ?? 0) + flow * 0.8 * dh, 0, 1);
  } else if (open) inj.mess = clamp((inj.mess ?? 0) + flow * 1.1 * dh, 0, 1);

  // ---- dirt and what it turns into. A stitched cut with the dirt still in it is the worst of all
  if (open) {
    const cover = !B ? 1 : B.clean ? 0.4 : 1.7;
    if (inj.heal < 0.6) inj.dirt = clamp((inj.dirt ?? 0) + ((B ? (B.clean ? 0 : 0.008) : 0.003 + c.wetFloor * 0.02)) * dh, 0, 1);
    // a fed, rested body clears a little dirt by itself, never a lot of it
    inj.dirt = Math.max(0, (inj.dirt ?? 0) - 0.01 * clamp(c.heal, 0.3, 1.6) * Math.max(0, 1 - (inj.dirt ?? 0) / 0.4) * dh);
    if (inj.disinfected > 0) { inj.disinfected -= dh; inj.dirt = Math.min(inj.dirt ?? 0, 0.05); inj.infection = Math.max(0, inj.infection - (inj.infection > 0.5 ? 0.006 : 0.03) * dh); }
    let p = (inj.dirt ?? 0) * cover * (inj.foreign ? 1.5 : 1) * (inj.caut ? 0.35 : 1) * (inj.stitched && (inj.dirt ?? 0) > 0.25 ? 1.8 : 1) * (c.sickly ? 1.35 : 1);
    if (inj.tq != null && inj.tq > 3) p *= 2;
    p = (p + inj.infection * 0.36) * (1 - inj.heal * 0.5) - (0.16 + 0.2 * (1 - depth));   // (the shallower, the better a body keeps it clean by itself)
    inj.infection = clamp(inj.infection + (p > 0 ? p * 0.02 : p * 0.12) * dh, 0, 1);
    if (c.antibiotics) inj.infection = Math.max(0, inj.infection - 0.045 * dh);
  }

  // ---- healing: days. Good care keeps it narrow, everything skipped is paid for in time and in the scar
  const shut = inj.stitched || inj.caut || !gaping(inj);
  let rate = c.heal / inj.healTime;
  if (open) {
    rate *= shut ? 1 : 0.6;
    rate *= !B ? 0.85 : B.clean ? 1.15 : 0.6;
    rate *= clamp(1 - inj.infection * 2.2, -0.15, 1);
    if (inj.foreign) rate = 0;
  }
  if (c.running && inj.type !== 'scratch') rate *= 0.4;
  if (inj.type === 'fracture') rate = inj.splinted ? rate * 2.2 : inj.heal > 0.3 ? 0 : rate;
  // a stump only closes once it is sealed (stitched or cauterised) and the tourniquet is off
  if (stump && ((!inj.stitched && !inj.caut && inj.heal > 0.15) || (inj.tq != null && inj.heal > 0.3))) rate = 0;
  inj.heal = clamp(inj.heal + rate * dh, 0, 1);
  if (open) inj.bad = clamp((inj.bad ?? 0) + ((shut ? 0 : 0.42) + (B && !B.clean ? 0.25 : 0) + inj.infection * 2.5) * dh / inj.healTime, 0, 1);
}

/** the scar a healed wound leaves, or null (a bruise, a break and a scratch leave nothing) */
export function scarOf(inj: Injury): Scar | null {
  if (!isOpen(inj) || inj.type === 'amputation' || (inj.depth ?? 0) < 0.25 || !inj.at) return null;
  return { part: inj.part, cause: inj.cause ?? 'cut', at: inj.at, rot: inj.rot ?? 0, size: inj.size ?? 5, depth: inj.depth ?? 0.4, seed: inj.seed ?? 1, bad: Math.round((inj.bad ?? 0) * 100) / 100, st: inj.stitched, t: 0 };
}
export function addScar(b: Body, s: Scar) {
  b.scars.push(s);
  // a much-wounded part keeps its worst; nobody carries more than two dozen
  const here = b.scars.filter((x) => x.part === s.part);
  if (here.length > 4) b.scars.splice(b.scars.indexOf(here.reduce((a, x) => (x.size * (1 + x.bad) < a.size * (1 + a.bad) ? x : a))), 1);
  if (b.scars.length > 24) b.scars.shift();
}

// ---------------------------------------------------------------- treatment
/** washed out with water: most of the dirt goes, and the blood off the skin round it */
export function washWound(inj: Injury) { inj.dirt = (inj.dirt ?? 0) * 0.35; inj.mess = 0; inj.infection = Math.max(0, inj.infection - 0.08); }
/** disinfected: the dirt is dead for a day; a shallow infection dies with it, a deep one needs pills */
export function disinfectWound(inj: Injury) { inj.dirt = 0; inj.mess = 0; inj.disinfected = 24; inj.infection = Math.max(0, inj.infection - (inj.infection > 0.45 ? 0.08 : 0.3)); }
/** closing it: the clot under the thread is let go, the edges meet, and what is in there stays in there */
export function closeWound(inj: Injury) { inj.stitched = true; inj.clot = Math.max(inj.clot ?? 0, 0.6); }

/** what the wound wants next, in the order that works (null: nothing but time) */
export function woundNeeds(inj: Injury, flow: number): 'stop' | 'pull' | 'clean' | 'close' | 'cover' | 'change' | null {
  if (inj.type === 'bruise' || inj.heal > 0.9) return null;
  if (inj.type === 'fracture') return inj.splinted ? null : 'close';
  if (flow > 0.12) return 'stop';
  if (inj.foreign) return 'pull';
  if (inj.disinfected <= 0 && ((inj.dirt ?? 0) > 0.2 || inj.infection > 0.12) && inj.heal < 0.7) return 'clean';
  if (gaping(inj) && !inj.stitched && !inj.caut && inj.heal < 0.5) return 'close';
  if (!inj.bandage) return inj.heal < 0.5 ? 'cover' : null;
  return inj.bandage.soak > 0.6 || !inj.bandage.clean ? 'change' : null;
}

// ---------------------------------------------------------------- what shows
/**
 * What can be seen of one wound: small whole numbers (it travels in a unit's outfit and is the key of its painted page, so
 * it only changes when the picture does).
 */
export interface WoundMark {
  /** part, cause */
  p: string; c: WoundCause;
  /** place: degrees round the part, height along it 0..1; the turn of a slash (deg), its length (mm), its own seed */
  a: number; h: number; r: number; z: number; s: number;
  /** depth 1..3 */
  d: number;
  /** how far it still stands open, 0 shut .. 4 fresh */
  g: number;
  /** blood run over the skin 0..3, and how hard it bleeds now 0..3 (0: what is there has dried) */
  b?: number; w?: number;
  /** crust 1..2 */
  cr?: number;
  /** bruise: colour stage 1..6 (red, purple, blue-black, violet, green, yellow) and strength 1..3 */
  k?: number; ks?: number;
  /** stitches: 1 in, 2 out (their dots) */
  x?: number;
  /** dressing 1 gauze 2 rag, how soaked 0..5, gone dirty */
  t?: number; q?: number; dd?: number;
  /** infection 1..3, swelling 1..3, something still in it */
  i?: number; l?: number; f?: number;
  /** a scar: 1 pink, 2 fading, 3 pale; how badly it healed 0..2 */
  o?: number; bd?: number;
}
const lv = (v: number, ...th: number[]) => { let n = 0; for (const t of th) if (v >= t) n++; return n; };

function markOf(b: Body, inj: Injury): WoundMark | null {
  if (inj.type === 'amputation') return null;
  if (inj.cause === undefined || inj.at === undefined) fillWound(inj, { old: true });
  const open = isOpen(inj), h = inj.heal, C = CAUSE[inj.type], flow = b.injuryBleed(inj);
  const m: WoundMark = { p: inj.part, c: inj.cause!, a: inj.at![0], h: inj.at![1], r: inj.rot!, z: Math.round(inj.size! * 10), s: inj.seed!, d: Math.max(1, lv(inj.depth!, 0, 0.42, 0.72)), g: 0 };
  if (open) {
    // stitched, it only gapes if it festers; open, it fills in from the bottom over days
    m.g = inj.stitched ? (inj.infection > 0.5 ? 2 : h < 0.72 ? 1 : 0) : Math.max(h < 0.88 ? 1 : 0, Math.ceil(4 * (1 - h / 0.8)));
    const mess = lv(inj.mess ?? 0, 0.08, 0.35, 0.7); if (mess && h < 0.75) m.b = mess;
    const w = lv(flow, 0.03, 0.25, 0.7); if (w) m.w = w;
    if (!inj.bandage && !w && inj.age > 6 && h > 0.06 && h < 0.86 && inj.infection < 0.35) m.cr = h > 0.3 ? 2 : 1;
    if (inj.stitched) m.x = h < 0.72 ? 1 : 2;
    const inf = lv(inj.infection, 0.1, 0.35, 0.65); if (inf) m.i = inf;
    if (inj.foreign) m.f = 1;
  }
  if (C.crush > 0.3 || !open) {
    // days: red, purple by the evening, blue-black for two, violet, green, yellow and gone
    m.k = 1 + lv(h, 0.035, 0.14, 0.4, 0.62, 0.82); m.ks = Math.max(1, Math.round((0.6 + inj.sev * 2.2) * C.crush));
  }
  const sw = lv(inj.swell ?? 0, 0.22, 0.45, 0.7); if (sw) m.l = sw;
  if (inj.bandage) { m.t = inj.bandage.sterile ? 1 : 2; m.q = lv(inj.bandage.soak, 0.04, 0.2, 0.42, 0.68, 0.9); if (!inj.bandage.clean) m.dd = 1; }
  return m;
}
function scarMark(s: Scar): WoundMark {
  return { p: s.part, c: s.cause, a: s.at[0], h: s.at[1], r: s.rot, z: Math.round(s.size * 10), s: s.seed, d: Math.max(1, lv(s.depth, 0, 0.42, 0.72)), g: 0, x: s.st ? 2 : 0, o: 1 + lv(s.t, 72, 300), bd: lv(s.bad, 0.3, 0.65) };
}

/** every mark on a body, scars first (Player.computeCondition) */
export function woundMarks(b: Body): WoundMark[] {
  const out: WoundMark[] = [];
  for (const s of b.scars ?? []) if (!b.severed.includes(s.part)) out.push(scarMark(s));
  for (const inj of b.allInjuries()) { if (b.severed.includes(inj.part)) continue; const m = markOf(b, inj); if (m) out.push(m); }
  return out;
}

/** a wound and its place, for a screen that points at them (the watch): HumanRig.spotPoint(part, ...at) is the point on a dressed rig */
export interface ListedWound { id: number; part: BodyPart; cause: WoundCause; type: InjuryType; at: [number, number]; size: number; depth: number; bleeding: number; infection: number; heal: number; needs: ReturnType<typeof woundNeeds>; inj: Injury }
export function listWounds(b: Body): ListedWound[] {
  return b.allInjuries().filter((i) => !b.severed.includes(i.part) || i.type === 'amputation').map((i) => {
    if (i.at === undefined) fillWound(i, { old: true });
    const fl = b.injuryBleed(i);
    return { id: i.id, part: i.part, cause: i.cause!, type: i.type, at: i.at!, size: i.size!, depth: i.depth!, bleeding: fl, infection: i.infection, heal: i.heal, needs: woundNeeds(i, fl), inj: i };
  });
}
/** Dress any rig in a body's wounds: its cuts, bruises, dressings and scars at the spot they landed (the rest of its look stays). */
export function wearWounds(rig: HumanRig, b: Body) {
  const c: RigCondition = { ...(rig.outfit.cond || {}) }, w = woundMarks(b);
  if (w.length) c.wounds = w; else delete c.wounds;
  rig.setCondition(c);
}
