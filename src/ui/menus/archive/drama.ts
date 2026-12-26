// THE HOLD AND WHAT COMES AFTER IT (round 43). While the player holds, current runs along the cable into the thing on the
// tree, its chain draws tight and glows, and the scene's lamps strike one after another; at the top the chain bursts, the
// scene erupts into life, and the current races on to the neighbours, whose padlocks spring. Let go early and it all falls back. Without the points it
// catches once and dies. A quest that is done is claimed the same way, and its money and points fly out of it.
//   drama.press(id) / release()     drama.tick(dt, t)     drama.busy     onOpen(id, claim)
import { canOpen, cell, cellState, claimQuest, openCell, type Claim } from '../../../game/archive';
import type { TreeRoom } from './room';
import { snd } from './hud';

const HOLD = 1.55, AT = [0.14, 0.36, 0.56, 0.7, 0.8];
export class Drama {
  id = ''; p = 0; held = false; busy = false; private jam = 0; private flood = 0; private hum = 0; private step = 0; private seq: { at: number; fn: () => void }[] = []; private st = 0;
  /** since it was opened */ get age() { return this.st; }
  onJam?: () => void; onBurst?: () => void; onOpen?: (id: string, c: Claim | null) => void; onDone?: (id: string) => void;
  constructor(readonly r: TreeRoom) {}
  can(id: string) { const c = cell(id), s = cellState(id); return (c?.kind === 'upgrade' && s === 'reachable') || (c?.kind === 'quest' && s === 'claimable'); }
  press(id: string): boolean { if (this.busy || this.r.flight || this.r.cur?.c.id !== id || !this.can(id)) return false; if (cell(id)!.kind === 'upgrade') snd('mn_chain', 0.22, 0.9); this.id = id; this.held = true; this.step = 0; snd(cell(id)!.kind === 'quest' ? 'mn_ratchet' : 'sg_lever', 0.45, 0.85); return true; }
  release() { this.held = false; }
  private after(at: number, fn: () => void) { this.seq.push({ at, fn }); }
  tick(dt: number, _t: number) {
    const R = this.r, w = R.web, s = R.cur; this.st += dt; for (let i = this.seq.length - 1; i >= 0; i--) if (this.st >= this.seq[i].at) { const q = this.seq.splice(i, 1)[0]; q.fn(); }
    this.flood *= Math.exp(-dt * 1.7); if (!this.id || !s) return; const id = this.id, q = cell(id)!.kind === 'quest', ok = q || canOpen(id) || this.busy;
    if (!this.busy) {
      const was = this.p; if (this.held && this.jam <= 0) this.p = Math.min(1, this.p + dt / HOLD); else this.p = Math.max(0, this.p - dt * (this.jam > 0 ? 1.5 : 2.6)); this.jam = Math.max(0, this.jam - dt * 1.4);
      // a sad fizzle: it takes a third of the way, spits, and dies
      if (!ok && this.p > 0.32) { this.p = 0.32; this.jam = 1; this.held = false; R.shake = Math.max(R.shake, 0.35); snd('mn_buzz', 0.45, 0.8); snd('dmg_light_pop', 0.35); snd('mn_relay', 0.4, 0.5); w.jolt(id, 0.35); this.sparks(12); this.onJam?.(); }
      AT.forEach((a, i) => { if (was < a && this.p >= a && this.step <= i) { this.step = i + 1; snd('fluoro_tick', 0.6, 0.9 + i * 0.09); snd(q ? 'mn_ratchet' : 'mn_relay', 0.35, 0.9 + i * 0.12); R.shake = Math.max(R.shake, 0.12 + i * 0.05); w.kick(0.06, 0.12); } });
      this.hum -= dt; if (this.p > 0.04 && this.hum <= 0) { this.hum = 0.4 - this.p * 0.2; snd('hum_fluoro', 0.16 + this.p * 0.5, 0.8 + this.p * 0.8); } const e = this.p * this.p * (3 - 2 * this.p); w.charge = e; R.push = e; if (this.p > 0.55) R.shake = Math.max(R.shake, (this.p - 0.5) * 0.4);
      s.over = this.p > 0 || this.jam > 0 ? { p: this.p, flood: 0, jam: this.jam } : null; if (this.p >= 1) this.go(); else if (this.p <= 0 && !this.held && this.jam <= 0) this.clear();
    } else { s.over = { p: 1, flood: this.flood, jam: 0 }; const k = Math.exp(-this.st * 2.2); w.charge = k; R.push = k * 1.6; }
  }
  private clear() { if (this.r.cur) this.r.cur.over = null; this.r.web.charge = 0; this.r.push = 0; this.id = ''; this.p = 0; }
  private sparks(n: number) { const s = this.r.cur; if (!s) return; const l = s.lamps.filter((q) => q.tag === 'tube' || q.tag === 'prac'); for (const q of l.slice(0, 3)) this.r.fx.spark(q.at[0], q.at[1], q.at[2], n, 1.3, 0xffc060, s.o.y); }
  /** the top of it */
  private go() {
    const id = this.id, c = cell(id)!, R = this.r, w = R.web, s = R.cur!, n = w.get(id)!, before = new Map(n.links.map((m) => [m.id, m.st])); const cl = c.kind === 'quest' ? claimQuest(id) : null; if (c.kind === 'quest' ? !cl : !openCell(id)) { this.held = false; this.p = 0.9; this.jam = 1; return; }
    this.busy = true; this.held = false; this.st = 0; this.seq = []; this.flood = 1; s.state = 'open'; w.break(id, true); w.sync(); for (const m of n.links) m.st = before.get(m.id)!; w.jolt(id, 1.6); R.shake = 1; this.onBurst?.(); snd('st_slam', 0.9, 0.9); snd('slam_hydraulic', 0.6); snd('power_on', 0.75); snd('mn_chain', 0.7, 1.1); snd('mn_spark', 0.45, 0.9);
    this.sparks(26); const o = s.o, fx = R.fx; fx.fall(o.x - 3.4, o.x + 2.2, o.y + 3.2, o.z - 1.4, o.z + 1.6, 30, o.y); for (let i = 0; i < 10; i++) fx.puff(o.x - 3 + Math.random() * 5, o.y + 0.1 + Math.random() * 0.4, o.z - 1.2 + Math.random() * 2, 0xd8c8a8, 1.6, 0.35, 0.25); s.kit.cheer?.();
    this.after(0.12, () => { snd('dmg_debris_soft', 0.45); this.onOpen?.(id, cl); }); this.after(0.36, () => snd('dmg_light_pop', 0.2, 1.4));
    let last = 1.6; n.links.filter((m) => before.get(m.id) !== 'open').forEach((m, i) => { const d = Math.min(1.1, 0.3 + w.way(id, m.id) / 520), at = 0.55 + i * 0.13; last = Math.max(last, at + d + 0.5); this.after(at, () => { snd('mn_relay', 0.26, 0.8 + i * 0.07); snd('mn_zap', 0.2, 0.8 + i * 0.06); w.run(id, m.id, d, () => { m.st = cellState(m.id); if (before.get(m.id) === 'dark' && m.st !== 'dark') { w.break(m.id, m.st !== 'reachable' || m.c.kind !== 'upgrade'); snd('mn_unlock', 0.6, 0.95 + i * 0.05); snd('mn_chain', 0.35, 1.25); } if (m.st !== before.get(m.id)) { w.jolt(m.id, 0.8); snd('flicker_buzz', 0.3, 0.9 + m.seed * 0.3); snd('fluoro_tick', 0.45); } }); }); });
    this.after(last, () => { w.sync(); this.busy = false; this.clear(); this.onDone?.(id); });
  }
}
