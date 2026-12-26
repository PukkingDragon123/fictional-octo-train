// WHAT THE SKILL TREE TELLS THE PLAYER (round 43, 49), all of it things in the round on one board (./board.ts): on the black
// glass of the viewer the chosen skill's name, what it does, its numbers beside the real items, its price; the two counters
// in the header; an inhabitant's prints. The lever beside the glass is held down to pay. Over them lie clear buttons for
// the hand, the keyboard and a reader of screens.
import './archive.css';
import * as THREE from 'three';
import { canOpen, cell, cellState, creatureFile, progressOf, tracked, type CellState } from '../../../game/archive';
import { dollars } from '../../../game/economy/money';
import { researchPoints } from '../../../game/research';
import type { FMats } from '../scene/pixtex';
import { h } from '../common';
import { sample } from '../sfx';
import { gameSound } from '../monitor/props';
import { BRANCHES, type Branch } from './branches';
import { Bars } from './bars';
import { Board, type Piece } from './board';
import { Files, NAIL } from './files';
import type { Iron } from './iron';
import { RAMP, Type, type Ramp } from './type';
import { deedIcon, factOf, makesOf, numsOf } from './facts';
import { GLASS, Viewer } from './viewer';

export const snd = (k: string, v = 0.5, r = 1) => { if (!sample(k, v, r)) gameSound(k, v, r); };
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
type Pay = 'cash' | 'rp';
/** a count whose figures turn over one by one, each on its own spindle */
class Count {
  readonly g = new THREE.Group(); private ds: { t: Type; to: string; u: number }[] = []; private s = ''; w = 0; private no = 0; private bump = 0;
  constructor(readonly px: number, readonly ramp: Ramp) {}
  set(s: string) { if (s === this.s) return; this.s = s; while (this.ds.length > s.length) this.ds.shift()!.t.dispose(); while (this.ds.length < s.length) { const t = new Type({ px: this.px, ramp: this.ramp, align: 'c', deep: 2.6 }); this.g.add(t); this.ds.unshift({ t, to: '', u: 1 }); } let x = 0; this.ds.forEach((d, i) => { const ch = s[i]; if (d.to !== ch) { if (!d.to) d.t.say(ch); d.to = ch; if (d.u >= 1) d.u = 0; } const w = (ch === ',' ? 5 : 9) * this.px; d.t.position.x = x + w / 2; x += w; }); this.w = x; }
  pop() { this.bump = 1; } refuse() { this.no = 1; }
  tick(dt: number, t: number) { this.no = Math.max(0, this.no - dt * 2); this.bump *= Math.exp(-9 * dt); for (const d of this.ds) { if (d.u < 1) { const was = d.u; d.u = Math.min(1, d.u + dt * 9); if (was < 0.5 && d.u >= 0.5) d.t.say(d.to); } else if (d.t.text !== d.to) d.u = 0; d.t.u.uTurn.value = d.u < 0.5 ? d.u * 3 : (d.u - 1) * 3; d.t.u.uHot.value = this.bump * 0.6; d.t.ramp(this.no > 0 ? RAMP.red : this.ramp); } this.g.position.x = Math.sin(t * 48) * 6 * this.no; this.g.scale.setScalar(1 + this.bump * 0.1); }
  dispose() { for (const d of this.ds) d.t.dispose(); this.g.removeFromParent(); }
}
interface Say { g: THREE.Group; types: { t: Type; at: number }[]; ps: { p: Piece; at: number; act: boolean }[]; fill: Type[]; age: number; out: number; name: Type; h: number }
interface Fly { p: THREE.Object3D; t: number; d: number; from: THREE.Vector3; by: THREE.Vector3; k: Pay; part: number; i: number; spin: THREE.Vector3 }
const IN = 14, WIDE = GLASS.w - IN * 2, V = new THREE.Vector3();

export class Hud {
  readonly el = h('div', 'arc'); readonly input = h('div', 'arc-in'); readonly host = h('div', 'arc-cv'); /** where the menu's stage draws the scene, unseen */ readonly tv = h('div', 'arc-tv'); readonly out: HTMLButtonElement; board!: Board; files!: Files; bars!: Bars; view!: Viewer; private live = h('p', 'arc-live');
  private n!: Record<Pay, { c: Count; p: Piece }>; private v = { cash: dollars(), rp: researchPoints() }; private shown = { ...this.v }; private owed = { cash: 0, rp: 0 }; private door!: Piece; private leave!: Type;
  private sig = ''; private say: Say | null = null; private gone: Say[] = []; private act: HTMLButtonElement; private actKind: 'hold' | 'pin' | '' = ''; private hot = false; private p = 0; private ok = false; private tabs = new Map<Branch, HTMLButtonElement>(); private fly: Fly[] = []; private src: Record<Pay, Piece | null> = { cash: null, rp: null }; private shut = false; private hits: HTMLElement[] = []; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private noK = 0;
  constructor(readonly on: { hold(on: boolean): void; pin(): void; out(): void; branch(b: Branch): void }) {
    const btn = (cls: string, label: string) => { const b = h('button', cls) as HTMLButtonElement; b.setAttribute('aria-label', label); return b; }; this.out = btn('arc-k', 'Leave'); this.out.onclick = on.out; this.act = btn('arc-act', 'Open'); this.act.hidden = true; this.act.onpointerenter = () => { this.hot = true; }; this.act.onpointerleave = () => { this.hot = false; };
    this.act.addEventListener('pointerdown', (v) => { if (v.button || this.actKind !== 'hold') return; try { this.act.setPointerCapture(v.pointerId); } catch { /* a synthetic press */ } on.hold(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) this.act.addEventListener(k, () => { if (this.actKind === 'hold') on.hold(false); }); this.act.onclick = () => { if (this.actKind === 'pin') on.pin(); };
    this.input.tabIndex = -1; this.live.setAttribute('aria-live', 'polite'); this.el.append(this.tv, this.host, this.input, this.act, this.out, this.live, h('div', 'arc-veil')); this.el.setAttribute('role', 'application'); this.el.setAttribute('aria-label', 'Skill tree');
    for (const q of BRANCHES) { const e = btn('arc-b', q.name); e.onclick = () => on.branch(q.key); this.el.insertBefore(e, this.live); this.tabs.set(q.key, e); }
  }
  /** the board is hung once there are materials to make it of */
  hang(mats: FMats, low: boolean) {
    const b = (this.board = new Board(this.host, mats, low)); this.bars = new Bars(b); this.view = new Viewer(b); this.files = new Files(b, this.view.out); this.door = b.piece('door', 46); this.leave = new Type({ px: 1.5, ramp: RAMP.cream, align: 'c', deep: 1.4 }).say('Leave'); this.bars.foot.add(this.door.g, this.leave); this.n = { cash: { c: new Count(2, RAMP.gold), p: b.piece('coin', 30) }, rp: { c: new Count(2, RAMP.green), p: b.piece('flask', 34) } }; for (const k of ['cash', 'rp'] as const) this.bars.top.add(this.n[k].c.g, this.n[k].p.g); this.src.cash = b.piece('coin', 30); this.src.rp = b.piece('flask', 34); this.put(); b.onSize = () => { this.lay(); }; b.warm(); this.lay();
  }
  /** the ironwork is in */
  dress(I: Iron) { this.bars.dress(I); this.view.dress(I); this.lay(); }
  private put() { this.n.cash.c.set(fmt(this.shown.cash)); this.n.rp.c.set(fmt(this.shown.rp)); }
  private rect(e: HTMLElement, x: number, y: number, w: number, hh: number) { const k = this.board.k; Object.assign(e.style, { left: Math.round(x * k) + 'px', top: Math.round(y * k) + 'px', width: Math.round(w * k) + 'px', height: Math.round(hh * k) + 'px' }); }
  private lay() { const b = this.board, k = b.k; Object.assign(this.tv.style, { width: Math.round(372 * k) + 'px', height: Math.round(268 * k) + 'px' }); this.bars.lay(); this.rect(this.out, 14, b.H - 74, 84, 74); BRANCHES.forEach((q, i) => { const r = this.bars.tabRect(i); this.rect(this.tabs.get(q.key)!, r.x, r.y, r.w, r.h); }); { const r = this.view.rect(GLASS.x, -60, 396, 212); this.rect(this.act, r.x, r.y, r.w, r.h); } this.zones(); }
  /** clear patches over the prints: the pointer brings one close, and its page opens */
  private zones() { for (const e of this.hits) e.remove(); this.hits = []; this.files.has.forEach((k, i) => { if (k !== 'print') return; const [x, y] = NAIL(i), r = this.view.rect(GLASS.x + x - 46, GLASS.y - y, 92, 88), e = h('div', 'arc-z'); this.rect(e, r.x, r.y, r.w, r.h); e.onpointerenter = (v) => { this.files.hover = i; this.files.stir(i, (v as PointerEvent).movementX * 0.1); snd('mn_cloth', 0.12, 1.4); }; e.onpointerleave = () => { if (this.files.hover === i) this.files.hover = -1; }; this.hits.push(e); this.el.insertBefore(e, this.act); }); }
  /** what is in flight is not counted until it lands */
  owe(cash: number, rp: number) { this.owed.cash += cash; this.owed.rp += rp; }
  short() { this.n.rp.c.refuse(); this.noK = 1; }
  /** where a counter's own coin or flask is, on the board */
  private spot(k: Pay) { this.n[k].p.g.getWorldPosition(V); return V; }
  /** coins and flasks out of a point on the screen, up to their numbers */
  spill(x: number, y: number, cash: number, rp: number) {
    this.owe(cash, rp); const b = this.board; x /= b.k; y /= b.k;
    for (const [k, amt] of [['cash', cash], ['rp', rp]] as [Pay, number][]) { if (!amt) continue; const n = Math.min(k === 'cash' ? 18 : 11, Math.max(5, Math.round(amt / (k === 'cash' ? 12 : 2)))); let left = amt; for (let i = 0; i < n; i++) { const part = i === n - 1 ? left : Math.round(amt / n); left -= part; const p = this.src[k]!.in.clone(true); b.g.add(p); const a = Math.random() * 6.283, r = 80 + Math.random() * 210; p.visible = false; this.fly.push({ p, t: -i * 0.018, d: 0.95 + i * 0.05, from: new THREE.Vector3(x, -y, 40), by: new THREE.Vector3(x + Math.cos(a) * r - 50, -(y - 40 + Math.sin(a) * r * 0.75), 120 + Math.random() * 160), k, part, i, spin: new THREE.Vector3(Math.random() * 9, 6 + Math.random() * 12, Math.random() * 5) }); } }
  }
  tick(dt: number, t: number, o: { on: Branch; hover: Branch | ''; call: Set<Branch>; snow: number; fresh: boolean; held: boolean }) {
    const b = this.board; this.v.cash = dollars(); this.v.rp = researchPoints(); let ch = false; for (const k of ['cash', 'rp'] as const) { const to = this.v[k] - this.owed[k]; if (this.shown[k] !== to) { const d = to - this.shown[k], s = Math.max(1, Math.abs(d) * Math.min(1, dt * 9)); this.shown[k] = Math.abs(d) <= s ? to : this.shown[k] + Math.sign(d) * s; ch = true; } } if (ch) this.put(); this.bars.tick(dt, t, o.on, o.hover, o.call);
    (['rp', 'cash'] as const).forEach((k, i) => { const n = this.n[k], cx = b.W - 90 - i * 172; n.c.tick(dt, t); n.c.g.position.x += cx + 72 - n.c.w; n.c.g.position.y = -17; n.c.g.position.z = 0; n.p.tick(dt, t, false, k === 'rp' ? 3 : 1); n.p.g.position.set(cx - 56, -31, 22); });
    // the money and the points on their way up
    this.fly = this.fly.filter((f) => { f.t += dt; if (f.t < 0) return true; const u = Math.min(1, f.t / f.d), n = this.n[f.k], T = this.spot(f.k); f.p.visible = true; const a = u < 0.42 ? 1 - (1 - u / 0.42) ** 3 : 1, c = u < 0.42 ? 0 : ((u - 0.42) / 0.58) ** 2.4; f.p.position.lerpVectors(f.from, f.by, a); f.p.position.x += (T.x - f.p.position.x) * c; f.p.position.y += (T.y - f.p.position.y) * c - Math.sin(a * 3) * 10; f.p.position.z += (T.z + 6 - f.p.position.z) * c; f.p.rotation.set(f.spin.x * f.t, f.spin.y * f.t, f.spin.z * f.t); f.p.scale.setScalar(0.4 + 0.75 * Math.min(1, u * 4)); if (u < 1) return true; f.p.removeFromParent(); this.owed[f.k] -= f.part; n.c.pop(); n.p.jump(0.5); snd(f.k === 'cash' ? 'coins' : 'mn_ding', 0.28, 0.95 + f.i * 0.035); return false; });
    // the way out
    const lh = this.out.matches(':hover, :focus-visible'); this.door.tick(dt, t, lh, 5); this.door.g.position.set(56, 50, 14); this.leave.position.set(56, 27, 0); this.leave.u.uLit.value = lh ? 1.3 : 1;
    // the words of the chosen node, and those that are leaving
    this.view.tick(dt, t, this.p, this.ok, o.held, o.snow, o.fresh); this.noK = Math.max(0, this.noK - dt * 1.8); const s = this.say; if (s) { if (this.view.k > 0.7) s.age += dt; const p = this.p; for (const q of s.types) q.t.u.uIn.value = this.calm ? 9 : Math.max(0, s.age - q.at); s.name.u.uShake.value = p * p * 0.3; s.name.u.uHot.value *= Math.exp(-3.4 * dt); for (const f of s.fill) { f.u.uFill.value = p; f.u.uShake.value = p * 0.5 + this.noK * 0.8; f.u.uLit.value = this.hot ? 1.25 : 1; } for (const q of s.ps) { const e = Math.max(0, Math.min(1, (s.age - q.at) / 0.28)); q.p.g.scale.setScalar(this.calm ? 1 : Math.max(0.001, 1 - (1 - e) ** 3)); q.p.tick(dt, t, q.act && this.hot, q.at * 9); q.p.u.uLit.value = 1.1 + (q.act ? p * 0.8 : 0); } }
    this.gone = this.gone.filter((q) => { q.out += dt * 5.5; for (const k of q.types) k.t.u.uOut.value = q.out; for (const k of q.ps) k.p.g.scale.setScalar(Math.max(0.001, 1 - q.out * 1.6)); if (q.out < 1.15) return true; this.drop(q); return false; });
    this.files.tick(dt, t, !this.shut && !!this.sig && this.view.k > 0.8);
  }
  private drop(s: Say) { for (const q of s.types) q.t.dispose(); for (const q of s.ps) q.p.dispose(); s.g.removeFromParent(); }
  /** the chosen node; empty: nothing is chosen */
  node(id: string, readOnly: boolean) {
    const c = id ? cell(id) : undefined, st: CellState = c ? cellState(id) : 'dark', pr = c?.kind === 'quest' ? progressOf(id) : null, tr = c?.kind === 'quest' && tracked()?.id === id, f = c?.kind === 'creature' ? creatureFile(id) : null, rich = c?.kind === 'upgrade' && canOpen(id); this.ok = !readOnly && (rich || st === 'claimable'); const sig = c ? [id, st, pr?.n, tr, f?.shots, f?.met, rich, this.v.rp, readOnly].join('|') : ''; if (sig === this.sig) return; const again = !!c && sig.split('|')[0] === this.sig.split('|')[0]; this.sig = sig; if (this.files.set(c?.kind === 'creature' ? c : null)) this.zones(); for (const e of this.hits) e.hidden = !c; this.view.down = !!c;
    const old = this.say; this.say = null; if (old) { if (again) this.drop(old); else this.gone.push(old); } this.act.hidden = true; this.actKind = ''; this.hot = this.hot && again; if (!c) { this.live.textContent = ''; return; }
    let name = c.title, line = c.kind === 'upgrade' ? factOf(c) : c.line; if (f) { if (!f.name) { name = f.met ? 'Not on file' : 'Unknown'; line = f.met ? 'You have seen it. Bring back a photograph.' : 'Nobody has met what lives here.'; } else line = f.cls ?? ''; } this.live.textContent = `${name}. ${line}`;
    const b = this.board, dim = st === 'dark' && c.kind !== 'creature', g = new THREE.Group(), s: Say = { g, types: [], ps: [], fill: [], age: again ? 9 : 0, out: 0, name: null as unknown as Type, h: 0 }; let y = 9, x = IN; this.view.out.add(g);
    const say = (txt: string, px: number, ramp: Ramp, X: number, Y: number, z: number, at: number, max?: number, lead?: number) => { const t = new Type({ px, ramp, max, lead, deep: px > 2.4 ? 2 : 1.3, plate: false }).say(txt); t.position.set(X, -Y, z); g.add(t); s.types.push({ t, at }); return t; }, item = (k: string, size: number, X: number, Y: number, at: number, act = false) => { const p = b.piece(k, size); p.g.position.set(X + size / 2, -Y - size / 2, 16); p.u.uRim.value.setRGB(0.5, 0.45, 0.36); g.add(p.g); s.ps.push({ p, at, act }); if (!again) p.jump(0.6); return p; };
    const probe = new Type({ px: 1, ramp: RAMP.gold }).say(name), big = Math.min(2.6, WIDE / probe.w); probe.dispose(); s.name = say(name, big, dim ? RAMP.steel : RAMP.gold, IN, y, 12, 0.02); y += big * 15 + 1; const L = say(line, 1.5, RAMP.cream, IN, y, 6, 0.1, WIDE, 12.4); y += L.h;
    const FOOT = GLASS.h - 50, room = FOOT - y, R = Math.min(34, Math.max(26, room)); y += Math.max(0, (room - R) / 2); const cy = (px: number) => y + (R - 13 * px) / 2;
    if (c.kind === 'upgrade') { const nums = numsOf(c), m = makesOf(c)[0]; for (const [ic, a, z] of nums) { item(ic, R, x, y, 0.2); x += R + 6; if (st !== 'open' && a !== z) { const q = say(a, 1.6, RAMP.steel, x, cy(1.6), 8, 0.22); x += q.w + 6; const w = say('\u2192', 1.8, RAMP.gold, x, cy(1.8), 8, 0.26); x += w.w + 5; } const q = say(z, 2.1, RAMP.gold, x, cy(2.1), 10, 0.3); x += q.w + 16; } if (m) for (const [k, n] of m.cost.slice(0, nums.length ? 3 : 5)) { if (x + R + 14 > GLASS.w - 6) break; item(k, R * 0.9, x, y + 1, 0.34 + x * 0.0004); const q = say(String(n), 1.6, RAMP.blue, x + R * 0.82, cy(1.6) + 5, 26, 0.36); x += R * 0.82 + q.w + 9; } }
    if (c.kind === 'quest' && pr) { item(deedIcon[c.deed] ?? 'gold_chain', R, x, y, 0.2); x += R + 6; const q = say(st === 'open' ? fmt(pr.goal) : `${fmt(Math.min(pr.n, pr.goal))}/${fmt(pr.goal)}`, 2, RAMP.gold, x, cy(2), 10, 0.24); x += q.w + 16; if (st !== 'open') for (const [k, v, rp] of [['coin', c.reward.cash, RAMP.gold], ['flask', c.reward.rp, RAMP.green]] as [string, number, Ramp][]) if (v) { item(k, R * 0.82, x, y + 3, 0.3); const w = say('+' + fmt(v), 2, rp, x + R * 0.82 + 5, cy(2), 10, 0.32); x += R * 0.82 + 5 + w.w + 12; } }
    y = FOOT; x = IN; const fy = (px: number) => y + (40 - 13 * px) / 2;
    if (!readOnly && c.kind === 'upgrade' && st !== 'open') { item('flask', 40, x - 2, y, 0.34, true); const q = say(String(c.rp), 3, !rich ? RAMP.red : st === 'dark' ? RAMP.steel : RAMP.green, x + 42, fy(3), 12, 0.4); s.fill.push(q); say('/ ' + fmt(this.v.rp), 1.6, RAMP.steel, x + 50 + q.w, fy(1.6) + 7, 8, 0.44); this.actKind = 'hold'; }
    if (!readOnly && c.kind === 'quest' && st === 'claimable') { const q = say('Claim', 3, RAMP.gold, x, fy(3), 12, 0.38); s.fill.push(q); this.actKind = 'hold'; }
    if (!readOnly && c.kind === 'quest' && st === 'reachable') { const p = item('pin', 40, x - 4, y, 0.34, true); if (tr) p.u.uGlow.value.setRGB(0.6, 0.12, 0.05); say(tr ? 'Tracked' : 'Track', 2, tr ? RAMP.gold : RAMP.cream, x + 42, fy(2), 10, 0.38); this.actKind = 'pin'; }
    if (this.actKind) { this.act.hidden = false; this.act.setAttribute('aria-label', this.actKind === 'pin' ? (tr ? 'Stop tracking' : 'Track') : c.kind === 'quest' ? 'Claim' : 'Open'); } s.h = y; this.say = s;
  }
  /** the hold: the price fills with light from the foot, the lever comes down */
  charge(p: number) { this.p = p; }
  /** it is open: the name rings with it */
  quiet(on: boolean) { this.shut = on; if (on && this.say) this.say.name.u.uHot.value = 1.6; }
  dispose() { if (this.say) this.drop(this.say); for (const g of this.gone) this.drop(g); this.files.dispose(); this.bars.dispose(); this.view.dispose(); this.leave.dispose(); this.board.dispose(); }
}
