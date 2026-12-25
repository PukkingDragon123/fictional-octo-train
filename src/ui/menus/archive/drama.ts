// OPENING A ROOM (round 41): the hold and what comes after it. While the player holds, the lever comes round (or the
// vault's wheel), the tubes strike one by one and the hum climbs; at the top the door slams open, the light floods in,
// the scene breaks into motion, dust comes down, and light runs along every way to the rooms it has put in reach, which
// stutter awake one after another. Let go early and it all falls back. Without the points the lever jams and a tube dies.
//   drama.press(id) / release()      drama.tick(dt, t)      drama.busy      onOpen(id, claim)
import { canOpen, cell, cellState, claimQuest, openCell, type Claim } from '../../../game/archive';
import { roomOf, waysOf } from './plan';
import type { ArchiveRoom } from './room';
import { snd } from './hud';

const HOLD = 1.75;
const n = (x: number) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
/** a tube catching: dark, three stutters, on */
const strike = (p: number, at: number, t: number, i: number) => (p < at ? 0 : p < at + 0.1 ? (n(Math.floor(t * 26) + i * 9) > 0.45 ? 1.15 : 0.12) : 0.92 + 0.08 * Math.sin(t * 60 + i));
export class Drama {
  id = ''; p = 0; held = false; busy = false; private jam = 0; private hum = 0; private step = 0; private seq: { at: number; fn: () => void }[] = []; private st = 0;
  onJam?: () => void; onOpen?: (id: string, c: Claim | null) => void; onReach?: (id: string) => void; onDone?: (id: string) => void;
  constructor(readonly r: ArchiveRoom) {}
  can(id: string) { const c = cell(id), s = this.r.power.stateOf(id); return (c?.kind === 'upgrade' && s === 'reachable') || (c?.kind === 'quest' && s === 'claimable'); }
  press(id: string): boolean {
    if (this.busy || !this.can(id)) return false; this.id = id; this.held = true; this.step = 0; const q = cell(id)!.kind === 'quest'; snd(q ? 'mn_ratchet' : 'sg_lever', 0.45, 0.85);
    this.r.power.hold(id, (t, l) => { const p = this.p, f = this.flood; l.a = Math.max(l.a * (1 - p), strike(p, 0.16, t, 1)); l.b = strike(p, 0.42, t, 2); l.c = strike(p, 0.68, t, 3); if (this.jam > 0) { l.a = n(Math.floor(t * 30)) > 0.5 ? this.jam * 1.4 : 0.02; l.b = l.c = 0; } l.prac = Math.max(l.prac, p); l.back = 0.6 + p * 0.6; if (q) l.door = 1.2 + p * 3.2; if (f > 0) { l.a = l.b = l.c = 1 + f * 0.9; l.prac = 1 + f * 0.4; l.flood = f * 1.1; if (q) l.door = 0.5 + f * 4; } }); return true;
  }
  release() { this.held = false; }
  private flood = 0;
  private after(at: number, fn: () => void) { this.seq.push({ at, fn }); }
  tick(dt: number, t: number) {
    this.st += dt; for (let i = this.seq.length - 1; i >= 0; i--) if (this.st >= this.seq[i].at) { const s = this.seq.splice(i, 1)[0]; s.fn(); }
    this.flood *= Math.exp(-dt * 1.9); if (!this.id) return; const { parts, fly } = this.r, id = this.id, c = cell(id)!, q = c.kind === 'quest', ok = q || canOpen(id) || this.busy;
    if (!this.busy) {
      const was = this.p; if (this.held && this.jam <= 0) this.p = Math.min(1, this.p + dt / HOLD); else this.p = Math.max(0, this.p - dt * (this.jam > 0 ? 1.6 : 2.6)); this.jam = Math.max(0, this.jam - dt * 1.5);
      if (!ok && this.p > 0.3) { this.p = 0.3; this.jam = 1; this.held = false; fly.jolt(0.35); snd('door_locked', 0.5, 0.8); snd('mn_buzz', 0.4); snd('dmg_light_pop', 0.35); const s = parts.spot(id); if (s) this.r.live.fx.spark(s.x, s.y - 0.5, s.z + 0.2, 16, 1.1, 0xffc060, roomOf(id)!.y0); this.onJam?.(); }
      const e = this.p * this.p * (3 - 2 * this.p), jx = this.jam > 0 ? Math.sin(t * 70) * this.jam * 0.03 : 0; if (q) { parts.wheel(id, e * 8.5); if (this.p > 0.05) parts.knock(id, 0.25 + this.p * 0.9); } else parts.lever(id, e + jx);
      for (const [i, at] of [0.16, 0.42, 0.68].entries()) if (was < at && this.p >= at && this.step <= i) { this.step = i + 1; snd('fluoro_tick', 0.6, 0.9 + i * 0.12); snd(q ? 'mn_ratchet' : 'mn_relay', 0.35, 0.9 + i * 0.15); fly.jolt(0.1 + i * 0.05); }
      this.hum -= dt; if (this.p > 0.04 && this.hum <= 0) { this.hum = 0.42 - this.p * 0.2; snd('hum_fluoro', 0.18 + this.p * 0.5, 0.8 + this.p * 0.7); } if (this.p > 0) fly.lunge(this.p * 0.35);
      if (this.p >= 1) this.go(); else if (this.p <= 0 && !this.held && this.jam <= 0) this.clear();
    }
  }
  private clear() { this.r.power.hold(this.id, null); if (cell(this.id)?.kind === 'upgrade') this.r.parts.lever(this.id, null); this.id = ''; this.p = 0; }
  /** the top of the throw */
  private go() {
    const id = this.id, c = cell(id)!, { parts, power, fly, live } = this.r, R = roomOf(id)!, before = new Map(waysOf(id).map((w) => { const o = w.a === id ? w.b : w.a; return [o, power.stateOf(o)]; }));
    const cl = c.kind === 'quest' ? claimQuest(id) : null; if (c.kind === 'quest' ? !cl : !openCell(id)) { this.held = false; this.p = 0.9; this.jam = 1; return; }
    this.busy = true; this.held = false; this.st = 0; this.seq = []; this.flood = 1; power.setState(id, 'open'); parts.sync(); if (c.kind === 'quest') parts.door(id, true);
    snd('st_slam', 0.9, 0.9); snd('slam_hydraulic', 0.7); snd('power_on', 0.7); fly.jolt(1); fly.lunge(1);
    const fx = live.fx; fx.fall(R.x0 + 0.2, R.x1 - 0.2, R.y1 - 0.08, R.zb + 0.4, R.zf - 0.3, 34, R.y0); const s = parts.spot(id); if (s) fx.spark(s.x, s.y - 0.4, s.z + 0.2, 26, 1.7, 0xffd070, R.y0); for (let i = 0; i < 9; i++) fx.puff(R.x0 + Math.random() * (R.x1 - R.x0), R.y1 - 0.2, R.zb + 1 + Math.random() * 2.4, 0xe8dcc0, 2.4, 0.22, -0.35);
    this.after(0.1, () => snd('dmg_debris_soft', 0.45)); this.after(0.14, () => this.onOpen?.(id, cl)); this.after(0.34, () => snd('dmg_light_pop', 0.2, 1.4));
    this.after(2.2, () => power.hold(id, null));
    // the light goes down every way it has made passable
    const ws = waysOf(id).filter((w) => { const o = w.a === id ? w.b : w.a; return power.stateOf(o) !== 'open'; }); let last = 2.6;
    ws.forEach((w, i) => { const o = w.a === id ? w.b : w.a, dur = Math.min(2.4, 0.55 + w.len * 0.055), at = 1.0 + i * 0.16; last = Math.max(last, at + dur + 0.9); this.after(at, () => { snd('mn_relay', 0.3, 0.8 + i * 0.07); power.run(w, id, dur, () => { const now = cellState(o); if (now !== before.get(o)) { power.setState(o, now); this.wakeUp(o, now === 'claimable'); this.onReach?.(o); } }); }); });
    this.after(last, () => { power.sync(); parts.sync(); this.busy = false; this.id = ''; this.p = 0; this.onDone?.(id); });
  }
  /** a room put in reach catches, once, brightly, before it settles to its stutter */
  private wakeUp(id: string, claim: boolean) { const t0 = this.r.t; snd('flicker_buzz', 0.35, 0.9 + Math.random() * 0.3); snd('fluoro_tick', 0.45); if (claim) snd('knock', 0.5); this.r.power.hold(id, (t, l) => { const u = t - t0, k = u < 0.5 ? (n(Math.floor(u * 24)) > 0.4 ? 1.2 : 0.1) : Math.max(0, 1 - (u - 0.5) / 0.9); l.a = Math.max(l.a, k); l.b = Math.max(l.b, k * 0.8); l.c = Math.max(l.c, k * 0.7); l.flood = Math.max(l.flood, k * 0.25); if (u > 1.5) queueMicrotask(() => this.r.power.hold(id, null)); }); }
}
