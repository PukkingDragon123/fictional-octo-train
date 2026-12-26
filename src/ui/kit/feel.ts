// HOW THE UI MOVES AND SOUNDS (round 44), shared by every screen: springs that overshoot a little, one set of recorded
// sounds by name, and the "Camera motion" setting, which eases all of it down (0 = things arrive without swinging).
// Everything opens and closes inside OPEN seconds and never waits for a tap: the action runs at once, the motion follows.
import { sfx, sample, type Sfx } from '../menus/sfx';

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
/** the UI's own noises, by what happens */
const SND: Record<string, [Sfx, number]> = { hover: ['tick', 0.22], press: ['key', 0.5], click: ['relay', 0.5], notch: ['ratchet', 0.4], switch: ['rocker', 0.6], ok: ['confirm', 0.5], back: ['back', 0.45], no: ['error', 0.4], raise: ['servo', 0.4], paper: ['swap', 0.4], heavy: ['clamp', 0.5], drawer: ['slam', 0.5], pin: ['thunk', 0.5], coin: ['ding', 0.4], turn: ['gear', 0.35] };
export function snd(k: string, vol = 1) { const s = SND[k]; if (s) sfx(s[0], s[1] * vol); }
export { sample };
