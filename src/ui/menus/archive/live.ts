// A SCENE THAT IS ON (round 43): one node's room, built where the building puts it: the place round it (./place.ts), its
// acting (./kit.ts), its lamps, and what the power does to them. Open: burning, in full swing. Within reach: stalled, its
// tubes catching and dropping, its people moving in lurches. Done and waiting: the light swells and falls. Beyond reach:
// what little comes through the windows.
import * as THREE from 'three';
import { isMet, shotsOf, type Cell, type CellState } from '../../../game/archive';
import { GGSkin } from '../../../entities/gg/skin';
import type { Grade } from '../monitor/stage';
import { Kit } from './kit';
import type { Fx } from './fx';
import type { Lamp, Slot } from './lamps';
import type { SMats } from './skins';
import { Ctx, type Place } from './place';
type V3 = [number, number, number];
import { placeFor } from './places';
import { sceneFor, type Scene, type Shot } from './cast';

const n1 = (x: number) => { const i = Math.floor(x), f = x - i, h = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
/** a tube that will not catch: long dark, a stutter, a moment of light */
export function stutter(t: number, s: number): number { const u = t * (0.32 + s * 0.2) + s * 40, g = n1(u); if (g < 0.36) return 0.14 + 0.05 * n1(t * 9 + s * 7); const b = n1(t * 17 + s * 91); return g < 0.62 ? (b > 0.55 ? 0.7 : 0.18) : 0.6 + 0.14 * Math.sin(t * 60 + s * 9) * (b > 0.8 ? 1 : 0.2); }
/** a tube catching: dark, three stutters, on */
export const strike = (p: number, at: number, t: number, i: number) => (p < at ? 0 : p < at + 0.09 ? (n1(t * 26 + i * 9) > 0.45 ? 1.3 : 0.12) : 0.94 + 0.06 * Math.sin(t * 60 + i));

export class LiveSet {
  readonly g = new THREE.Group(); readonly kit: Kit; readonly scene: Scene; readonly place: Place; readonly grade: Grade; shafts: THREE.Vector3[] = []; lamps: Lamp[] = []; readonly seed: number;
  private ticks: ((dt: number, t: number) => void)[] = []; t = 0;
  /** the hold's progress (0..1), the flood of the eruption, a fizzle; null: left to its state */
  over: { p: number; flood: number; jam: number } | null = null;
  state: CellState = 'dark'; key = 0;
  private steps: (() => void)[] = []; private doors: { g: THREE.Group; s: number }[] = []; /** the door at the end of its passage, 0 shut .. 1 thrown open */ door = 0; private at0: V3; private base: THREE.Vector3[] = [];
  constructor(readonly c: Cell, readonly slot: Slot, readonly o: THREE.Vector3, readonly mats: SMats, fx: Fx, low: boolean) {
    this.seed = hash(c.id); this.at0 = [o.x, o.y, o.z]; const k = (this.kit = new Kit(mats, fx, low, this.at0)); this.scene = sceneFor(c); this.place = placeFor(c, this.scene); this.g.add(k.g);
    const v = new Ctx(k, mats, this.scene.variant ?? Math.floor(this.seed * 97), hash(c.id + 'p')), run = (f: () => void) => { GGSkin.later = (j) => { k.jobs.push(j); }; try { f(); } catch (e) { console.warn('[archive] scene', c.id, e); } GGSkin.later = null; };
    this.grade = { exposure: 1.12, lift: [0.95, 0.94, 0.98], gain: [1.08, 1, 0.9], vig: 0.42, sat: 0.98, contrast: 1.03, haze: 0, ao: 0.75, aoRad: 0.4, scatter: 0.26, bounce: 0.2, shaftK: 0.5, ...this.place.grade, ...this.scene.grade };
    this.steps = [() => run(() => this.place.make(v)), () => k.addFar(v.m.build(mats)), () => run(() => this.scene.make(k)), () => { k.addFar(v.b.build(mats)); k.close(); this.ticks = v.ticks; this.doors = v.doors; this.base = v.shafts; }, () => {
      this.lamps = [...v.lamps]; if (k.lamp) this.lamps.push(this.prac = { ...k.lamp, lv: 1, tag: 'prac' }); this.lamps.push(...k.lamps); this.lamps = this.lamps.slice(0, 9); k.prime(0.3 + this.seed * 2.4); this.move(o.clone()); this.built = true; }];
  }
  private built = false; ms = 0;
  /** one more part of it, or all that is left; true when it stands */
  advance(all = false): boolean { const t = performance.now(); do { this.steps.shift()?.(); } while (all && this.steps.length); this.ms += performance.now() - t; return this.built; }
  /** the building puts it somewhere else */
  move(to: THREE.Vector3) { const o = this.o.copy(to); this.at0[0] = o.x; this.at0[1] = o.y; this.at0[2] = o.z; this.kit.g.position.copy(o); this.shafts = this.base.slice(0, 3).map((s) => s.clone().add(o)); this.grade.shafts = this.shafts; this.slot.set([o.x - 12, o.y - 6, o.z - 19], [o.x + 9, o.y + 9, o.z + 10], [o.x, o.y, o.z], this.place.air, this.lamps); }
  private prac: Lamp | null = null; /** an inhabitant is alive whether its file is full or not */ get met() { return this.c.kind === 'creature' && isMet(this.c); }
  get stands() { return this.built; }
  get ready() { return this.built && !this.kit.jobs.length && !this.kit.waits; }
  shot(): Shot { return this.scene.shot ?? {}; }
  /** what every lamp does now */
  private power(t: number) {
    const s = this.seed, beast = this.c.kind === 'creature', met = this.met, q = this.over, kit = this.kit, st: CellState = beast ? (met ? 'open' : 'dark') : this.state, dim = beast && met ? 0.78 + 0.075 * shotsOf((this.c as { species: string }).species) : 1; let sum = 0, n = 0, amb = 0, ti = 0; const breath = 0.5 + 0.5 * Math.sin(t * 1.9 + s * 9);
    for (const l of this.lamps) {
      let lv = 1; const i = l.tag === 'tube' ? ti++ : 0;
      if (st === 'open') lv = l.tag === 'tube' ? (0.985 + 0.015 * Math.sin(t * 47 + i * 3)) * (n1(t * 0.6 + s * 90 + i * 7) > 0.985 ? 0.6 : 1) : 1;
      else if (st === 'claimable') lv = l.tag === 'tube' ? 0.42 + 0.55 * breath * breath : 0.55 + 0.45 * breath;
      else if (st === 'reachable') lv = l.tag === 'tube' ? stutter(t + i * 3.1, (s + i * 0.37) % 1) * 0.55 : l.tag === 'prac' ? 0.2 + 0.24 * n1(t * 7 + s * 9) : l.tag === 'back' ? 0.62 : l.tag === 'hall' ? 0.34 + 0.2 * (n1(t * 3 + s * 33) > 0.8 ? 0 : 1) : 0.7;
      else lv = l.tag === 'back' ? (beast ? 0.95 : 0.78) : l.tag === 'glim' ? 0.5 : l.tag === 'hall' ? (beast ? 0.2 : 0.55 + 0.1 * n1(t * 2 + s * 20)) : beast ? 0 : l.tag === 'prac' ? 0.1 : stutter(t + i * 5.3, (s + i * 0.61) % 1) * 0.16;
      if (q) { const at = [0.14, 0.36, 0.56, 0.7, 0.8][Math.min(4, l.tag === 'tube' ? i : l.tag === 'prac' ? 3 : 4)]; lv = Math.max(lv * (1 - q.p * 0.7), strike(q.p, at, t, i)); if (q.jam > 0) lv *= n1(t * 40 + i) > 0.5 ? 1.5 * q.jam : 0.05; lv += q.flood * 0.85; }
      lv *= dim; if (l === this.prac) { const L = kit.lamp!; lv *= kit.lampK(kit.t) * (L.k / l.k); l.at = [L.at[0] + this.o.x, L.at[1] + this.o.y, L.at[2] + this.o.z]; }
      l.lv = lv; if (l.tag === 'tube' || l.tag === 'prac') { sum += lv; n++; }
    }
    const k = n ? sum / n : 0; amb = st === 'open' ? 1.5 : st === 'claimable' ? 0.95 + 0.4 * breath : st === 'reachable' ? 0.85 + k * 0.5 : beast ? 0.34 : 1.15; if (q) amb = Math.max(amb, 0.45 + q.p * 0.5) + q.flood * 0.9;
    this.key = st === 'open' ? 1 : (st === 'dark' ? (beast ? 0 : 0.34) : Math.min(1, k * 1.1) * 0.85); if (q) this.key = Math.max(this.key, q.p > 0.56 ? 0.9 : 0) + q.flood * 0.8; this.slot.amb = amb; this.slot.cold = beast || st === 'open' ? 0 : (st === 'claimable' ? 0.12 : st === 'reachable' ? 0.55 : 0.82) * (q ? Math.max(0, 1 - q.p * 1.1) : 1); this.slot.emis = Math.min(1.25, 0.1 + k); this.kit.lit = Math.min(1.5, k);
  }
  update(dt: number, t: number) {
    if (!this.built) return; this.t += dt; for (const d of this.doors) d.g.rotation.y = d.s * this.door * 1.75; const kit = this.kit, st: CellState = this.c.kind === 'creature' ? 'open' : this.state, q = this.over;
    // stalled, time comes in lurches; the hold winds it up to speed
    let rate = st === 'open' ? 1 : st === 'claimable' ? 0.85 : st === 'reachable' ? (n1(t * 1.3 + this.seed * 50) > 0.68 ? 0.34 : 0.03) : 0; if (q) rate = Math.max(rate, q.p * q.p * 0.9); kit.rate = rate;
    this.power(t); for (const f of this.ticks) f(dt, this.t); kit.update(Math.min(dt, 0.05), kit.lit); this.slot.write();
  }
  dispose() { this.kit.dispose(); this.slot.clear(); this.g.removeFromParent(); }
}
