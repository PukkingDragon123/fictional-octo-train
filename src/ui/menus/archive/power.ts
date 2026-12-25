// THE POWER (round 41): what every lamp on the wall is doing, which is how a room says what it is. Open: burning, a hum
// in it. Within reach: a tube that cannot catch, half light in bursts. Done and waiting: the light swells and falls and
// something knocks behind the vault door. Dark: nothing but the haze behind it. The dead rooms keep a few tired tubes,
// and now and then one gives out. The ways run lit from every open room.
//   power.sync()   read the rules again        power.hold(id, fn | null)   a scene takes a room's lamps over
//   power.run(from, to)   light goes down a way         power.tick(dt, t)
import * as THREE from 'three';
import { CELLS, cellState, isOpen, type CellState } from '../../../game/archive';
import { CELL_ROOMS, hash, roomOf, ROOMS, WAYS, waysOf, type Way } from './plan';
import { RoomLights, type RoomLook } from './light';
import { WING } from './wings';

export interface Lamps { a: number; b: number; c: number; prac: number; back: number; door: number; flood: number }
export type Hold = (t: number, l: Lamps) => void;
const n1 = (x: number) => { const i = Math.floor(x), f = x - i, h = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
/** a tube that will not catch: long dark, a stutter, a moment of light */
export function stutter(t: number, s: number): number {
  const u = t * (0.32 + s * 0.2) + s * 40, g = n1(u);
  if (g < 0.42) return 0.1 + 0.05 * n1(t * 9 + s * 7);
  const b = n1(t * 17 + s * 91); return g < 0.62 ? (b > 0.55 ? 0.62 : 0.12) : 0.5 + 0.12 * Math.sin(t * 60 + s * 9) * (b > 0.8 ? 1 : 0.2);
}
export class Power {
  state = new Map<string, CellState>();
  private holds = new Map<string, Hold>();
  private l: Lamps = { a: 0, b: 0, c: 0, prac: 0, back: 0, door: 0, flood: 0 };
  readonly wayTex: THREE.DataTexture; private wd = new Float32Array(WAYS.length * 4);
  private runs: { w: Way; t: number; dur: number; done?: () => void }[] = [];
  /** a dead room whose tube is giving out (its index, when) */
  private fail: { i: number; t0: number } | null = null; private nextFail = 6;
  onKnock?: (id: string) => void; private knockAt = 0;
  looks = new Map<number, RoomLook>();
  /** a scene's own say in its lamp, a passer-by's in a dead room's tubes */
  readonly mul = new Float32Array(ROOMS.length).fill(1);
  /** the room under the pointer: its haze comes up a little */
  hover = '';
  /** the wall comes on: tube after tube, outward from a point (the establishing shot) */
  private from: { x: number; y: number; t0: number } | null = null;
  wake(x: number, y: number) { this.from = { x, y, t0: -1 }; }
  private woke(i: number, t: number): number { const f = this.from; if (!f) return 1; if (f.t0 < 0) f.t0 = t; const r = ROOMS[i], u = t - f.t0 - 0.25 - Math.hypot((r.x0 + r.x1) / 2 - f.x, ((r.y0 + r.y1) / 2 - f.y) * 1.3) * 0.026 - r.seed * 0.35; return u < 0 ? 0 : u < 0.4 ? (n1(u * 26 + r.seed * 50) > 0.5 ? 1.25 : 0.1) : 1; }
  constructor(readonly rl: RoomLights) {
    this.wayTex = new THREE.DataTexture(this.wd, WAYS.length, 1, THREE.RGBAFormat, THREE.FloatType);
    this.wayTex.minFilter = this.wayTex.magFilter = THREE.NearestFilter;
    for (const r of ROOMS) this.look(r.i, WING[r.wing].light);
    this.sync();
  }
  /** a room's own light, where its scene has one */
  look(i: number, l: RoomLook) { this.looks.set(i, l); this.rl.look(ROOMS[i], l); }
  sync() {
    for (const c of CELLS) this.state.set(c.id, cellState(c.id));
    for (const w of WAYS) if (!this.runs.some((r) => r.w === w)) this.way(w, this.passable(w) ? 1 : 0, 0);
  }
  passable(w: Way) { return isOpen(w.a) || isOpen(w.b); }
  private way(w: Way, prog: number, head: number) { const o = w.i * 4, both = isOpen(w.a) && isOpen(w.b); this.wd[o] = prog >= 1 ? 1.1 : prog; this.wd[o + 1] = isOpen(w.a) ? 0 : 1; this.wd[o + 2] = head; this.wd[o + 3] = both ? 2.3 : 1.35; this.wayTex.needsUpdate = true; }
  /** the light runs from an open room down a way; done() when it is there */
  run(w: Way, from: string, dur: number, done?: () => void) { this.wd[w.i * 4 + 1] = from === w.a ? 0 : 1; this.wd[w.i * 4] = 0; this.runs.push({ w, t: 0, dur, done }); this.wayTex.needsUpdate = true; }
  hold(id: string, h: Hold | null) { if (h) this.holds.set(id, h); else this.holds.delete(id); }
  stateOf(id: string): CellState { return this.state.get(id) ?? 'dark'; }
  setState(id: string, s: CellState) { this.state.set(id, s); }
  tick(dt: number, t: number) {
    for (let i = this.runs.length - 1; i >= 0; i--) { const r = this.runs[i]; r.t += dt; const u = Math.min(1, r.t / r.dur); const o = r.w.i * 4; this.wd[o] = u * 1.04; this.wd[o + 2] = 1; this.wd[o + 3] = 1.6; this.wayTex.needsUpdate = true; if (u >= 1) { this.runs.splice(i, 1); this.way(r.w, 1, 0); r.done?.(); } }
    const l = this.l; let knock = ''; if (this.from && this.from.t0 >= 0 && t - this.from.t0 > 7) this.from = null;
    for (const c of CELLS) {
      const r = roomOf(c.id); if (!r) continue;
      const s = r.seed, st = this.state.get(c.id)!;
      l.back = 0.62 + 0.16 * Math.sin(t * 0.23 + s * 40); l.door = 0; l.flood = 0; l.prac = 0;
      if (st === 'open') { const hum = 0.985 + 0.015 * Math.sin(t * 47 + s * 60), dip = n1(t * 0.6 + s * 90) > 0.985 ? 0.6 : 1; l.a = hum * dip; l.b = hum; l.c = hum; l.prac = 1; l.back *= 0.8; if (c.kind === 'quest') l.door = 0.35; }
      else if (st === 'claimable') { const k = 0.5 + 0.5 * Math.sin(t * 1.9 + s * 9), p = k * k; l.a = l.b = l.c = 0.34 + 0.5 * p; l.prac = p; l.door = 1.1 + 2.1 * p; l.flood = 0.1 + 0.3 * p; knock = c.id; }
      // met, no picture yet: its keeper left the lamp on
      else if (st === 'reachable' && c.kind === 'creature') { const f = stutter(t * 0.7, s); l.a = 0.3 + f * 0.35; l.b = 0.42; l.c = 0.4; l.prac = 0.55 + 0.25 * f; }
      else if (st === 'reachable') { l.a = Math.max(0.16, stutter(t, s)); l.b = r.tubes > 1 ? stutter(t + 3.1, s * 1.7 + 0.2) * 0.8 : 0; l.c = 0.27; l.prac = 0.42; }
      else { l.a = l.b = l.c = 0.055 + 0.055 * s; l.flood = 0.045; l.back *= 1.15; }
      l.prac *= this.mul[r.i]; const h = this.holds.get(c.id); if (h) h(t, l);
      if (c.id === this.hover && st !== 'dark') l.flood += 0.1;
      const w = this.woke(r.i, t); if (w !== 1) { l.a *= w; l.b *= w; l.c *= w; l.prac *= w; l.back *= Math.min(1, w); l.door *= w; l.flood *= w; }
      this.rl.level(r.i, l.a, l.b, l.c, l.prac); this.rl.glow(r.i, l.back, l.door, l.flood);
    }
    if (knock && t > this.knockAt) { this.knockAt = t + 2.4 + Math.random() * 2.2; this.onKnock?.(knock); }
    // the dead rooms
    if (t > this.nextFail && !this.fail) { const i = CELL_ROOMS + Math.floor(Math.random() * (ROOMS.length - CELL_ROOMS)); if (deadLevel(i) > 0.3) this.fail = { i, t0: t }; else this.nextFail = t + 0.4; }
    for (let i = CELL_ROOMS; i < ROOMS.length; i++) {
      const s = ROOMS[i].seed; let k = deadLevel(i);
      if (k > 0) { const f = hash(s + 'fl'); if (f > 0.9) k *= stutter(t, f) * 1.6; if (this.fail?.i === i) { const u = t - this.fail.t0; k *= u < 2.2 ? (n1(t * 22) > 0.5 ? 1.5 : 0.1) : u < 7 ? 0 : 1; if (u > 9) { this.fail = null; this.nextFail = t + 8 + Math.random() * 14; } } }
      const w = this.woke(i, t); k *= w * this.mul[i]; this.rl.level(i, k, k, k, 0); this.rl.glow(i, (0.5 + 0.5 * hash(s + 'bg')) * Math.min(1, w), 0, 0);
    }
  }
}
const DL = new Float32Array(ROOMS.length).fill(-1);
/** how tired a dead room's tubes are: most are out */
export function deadLevel(i: number): number { if (DL[i] >= 0) return DL[i]; const s = hash(ROOMS[i].seed + 'on'); return (DL[i] = s < 0.16 ? 0.03 : 0.12 + ((s - 0.16) / 0.84) ** 1.7 * 0.62); }
export { waysOf };
