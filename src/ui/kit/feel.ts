// HOW THE UI MOVES AND SOUNDS (round 44), shared by every screen: springs that overshoot a little, one set of recorded
// sounds by name, and the "Camera motion" setting, which eases all of it down (0 = things arrive without swinging).
// Everything opens and closes inside OPEN seconds and never waits for a tap: the action runs at once, the motion follows.
import { sample } from '../menus/sfx';

export const OPEN = 0.35;
/** 0 (still) .. 1 (full): the player's own motion setting, and the reduced-flash comfort switch */
let mk = 1, mAt = -1e9;
export function motion(): number {
  const now = performance.now();
  if (now - mAt > 1000) {
    mAt = now; mk = 1;
    try { const g = JSON.parse(localStorage.getItem('noclip.gfx') ?? '{}'); if (typeof g.camMotion === 'number') mk = Math.min(1, g.camMotion); } catch { /* defaults */ }
    if (document.documentElement.classList.contains('reduce-flash')) mk = Math.min(mk, 0.15);
  }
  return mk;
}
/** a damped spring toward `to` (stiffness, damping ratio): .v is where it is now */
export class Spring {
  vel = 0; to: number;
  constructor(public v = 0, public k = 420, public d = 0.62) { this.to = v; }
  set(v: number) { this.v = this.to = v; this.vel = 0; }
  kick(vel: number) { this.vel += vel * Math.max(0.2, motion()); }
  step(dt: number): number {
    const w = Math.sqrt(this.k), z = this.d + (1 - this.d) * (1 - motion());
    for (let n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; n > 0; n--) { this.vel += (this.k * (this.to - this.v) - 2 * z * w * this.vel) * h; this.v += this.vel * h; }
    if (Math.abs(this.to - this.v) < 1e-4 && Math.abs(this.vel) < 1e-3) { this.v = this.to; this.vel = 0; }
    return this.v;
  }
  get still() { return this.v === this.to && this.vel === 0; }
}
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** the UI's own noises, by what happens: the recording's key and its level */
const SND: Record<string, [string, number]> = { hover: ['mn_tick', 0.22], press: ['wt_key', 0.7], click: ['wt_click', 0.7], notch: ['wt_notch', 0.7], switch: ['mn_rocker', 0.6], ok: ['mn_confirm', 0.5], back: ['wt_back', 0.7], no: ['mn_error', 0.4], raise: ['wt_raise', 0.8], paper: ['tc_paper', 0.6], unfold: ['map_open', 0.8], fold: ['map_shut', 0.8], heavy: ['mn_clamp', 0.5], drawer: ['mn_slam', 0.5], pin: ['wt_pin', 0.8], coin: ['coins', 0.5], turn: ['mn_gear', 0.35], wake: ['crtOn', 0.4] };
let said = '', saidT = 0;
export function snd(k: string, vol = 1) { const s = SND[k], t = performance.now(); if (!s || (k === said && t - saidT < 40)) return; said = k; saidT = t; sample(s[0], s[1] * vol, 0.96 + Math.random() * 0.08); }
export { sample };
