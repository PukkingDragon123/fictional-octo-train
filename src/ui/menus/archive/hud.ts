// WHAT THE SKILL TREE TELLS THE PLAYER (round 43), all of it things in the round on one board (./board.ts): low on the
// left the chosen node's name in cut metal, what it does, its numbers beside the real items, its price and the switch
// that is thrown to pay it; the coin and the flask with their counts; the branches' names; the door out; the prints.
// Over them lie clear buttons for the hand, the keyboard and a reader of screens.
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
import { Board, type Piece } from './board';
import { Files, NAIL } from './files';
import { RAMP, Type, type Ramp } from './type';
import { deedIcon, factOf, makesOf, numsOf } from './facts';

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
interface Say { g: THREE.Group; types: { t: Type; at: number }[]; ps: { p: Piece; at: number; act: boolean }[]; fill: Type[]; sw: Piece | null; age: number; out: number; name: Type; act: { x: number; y: number; w: number; h: number } | null; h: number }
interface Fly { p: THREE.Object3D; t: number; d: number; from: THREE.Vector3; by: THREE.Vector3; k: Pay; part: number; i: number; spin: THREE.Vector3 }

export class Hud {
  readonly el = h('div', 'arc'); readonly input = h('div', 'arc-in'); readonly host = h('div', 'arc-cv'); readonly out: HTMLButtonElement; board!: Board; files!: Files; private live = h('p', 'arc-live');
  private n!: Record<Pay, { c: Count; p: Piece; x: number }>; private v = { cash: dollars(), rp: researchPoints() }; private shown = { ...this.v }; private owed = { cash: 0, rp: 0 }; private door!: Piece; private dusk!: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private leave!: Type;
  private sig = ''; private say: Say | null = null; private gone: Say[] = []; private act: HTMLButtonElement; private actKind: 'hold' | 'pin' | '' = ''; private hot = false; private p = 0; private arm = 1; private armV = 0; private tabs = new Map<Branch, HTMLButtonElement>(); private fly: Fly[] = []; private src: Record<Pay, Piece | null> = { cash: null, rp: null }; private shut = false; private seen = 0; private hits: HTMLElement[] = []; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private noK = 0;
  constructor(readonly on: { hold(on: boolean): void; pin(): void; out(): void; branch(b: Branch): void }) {
    const btn = (cls: string, label: string) => { const b = h('button', cls) as HTMLButtonElement; b.setAttribute('aria-label', label); return b; }; this.out = btn('arc-k', 'Leave'); this.out.onclick = on.out; this.act = btn('arc-act', 'Open'); this.act.hidden = true; this.act.onpointerenter = () => { this.hot = true; }; this.act.onpointerleave = () => { this.hot = false; };
    this.act.addEventListener('pointerdown', (v) => { if (v.button || this.actKind !== 'hold') return; try { this.act.setPointerCapture(v.pointerId); } catch { /* a synthetic press */ } on.hold(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) this.act.addEventListener(k, () => { if (this.actKind === 'hold') on.hold(false); }); this.act.onclick = () => { if (this.actKind === 'pin') on.pin(); };
    this.input.tabIndex = -1; this.live.setAttribute('aria-live', 'polite'); this.el.append(this.host, this.input, this.act, this.out, this.live, h('div', 'arc-veil')); this.el.setAttribute('role', 'application'); this.el.setAttribute('aria-label', 'Skill tree');
    for (const q of BRANCHES) { const e = btn('arc-b', q.name); e.onclick = () => on.branch(q.key); this.el.insertBefore(e, this.live); this.tabs.set(q.key, e); }
  }
  /** the board is hung once there are materials to make it of */
  hang(mats: FMats, low: boolean) {
    const b = (this.board = new Board(this.host, mats, low)), g = b.g; this.files = new Files(b); this.door = b.piece('door', 62); this.leave = new Type({ px: 2, ramp: RAMP.cream, align: 'c' }).say('Leave'); g.add(this.door.g, this.leave); this.n = { cash: { c: new Count(3.4, RAMP.gold), p: b.piece('coin', 44), x: 0 }, rp: { c: new Count(3.4, RAMP.green), p: b.piece('flask', 52), x: 0 } }; for (const k of ['cash', 'rp'] as const) g.add(this.n[k].c.g, this.n[k].p.g); this.src.cash = b.piece('coin', 34); this.src.rp = b.piece('flask', 38);
    // a pool of dark under the words, so they read over any scene
    this.dusk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k; varying vec2 v; void main() { float a = smoothstep(1.0, 0.1, length((v - vec2(0.12, 0.0)) * vec2(1.05, 1.12))); gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.72 * k); }' })); this.dusk.renderOrder = -12; g.add(this.dusk); this.put(); b.onSize = () => { this.lay(); }; b.warm(); this.lay();
  }
  private put() { this.n.cash.c.set(fmt(this.shown.cash)); this.n.rp.c.set(fmt(this.shown.rp)); }
  private rect(e: HTMLElement, x: number, y: number, w: number, hh: number) { const k = this.board.k; Object.assign(e.style, { left: Math.round(x * k) + 'px', top: Math.round(y * k) + 'px', width: Math.round(w * k) + 'px', height: Math.round(hh * k) + 'px' }); }
  private lay() { const b = this.board; this.door.g.position.set(64, -50, 20); this.leave.position.set(64, -80, 16); this.rect(this.out, 24, 10, 82, 104); BRANCHES.forEach((q, i) => this.rect(this.tabs.get(q.key)!, b.W - 262 + (i - 3) * 71 - 35, 86, 70, 82)); if (this.say) this.set(this.say); this.zones(); }
  private set(s: Say) { const b = this.board; s.g.position.set(46, -(b.H - 30 - s.h), 0); if (s.act) this.rect(this.act, 40 + s.act.x, b.H - 30 - s.h + s.act.y, s.act.w, s.act.h); }
  /** clear patches over the prints and their pages: the pointer brings one close */
  private zones() { for (const e of this.hits) e.remove(); this.hits = []; this.files.has.forEach((k, i) => { if (k !== 'print') return; const [x, y] = NAIL(i); for (const j of [0, 1]) { const e = h('div', 'arc-z'); if (j) this.rect(e, x + 74, y - 6, 238, 132); else this.rect(e, x - 71, y - 8, 142, 126); e.onpointerenter = (v) => { this.files.hover = [i, j]; this.files.stir(i, (v as PointerEvent).movementX * 0.1); snd('mn_cloth', 0.12, 1.4); }; e.onpointerleave = () => { if (this.files.hover?.[0] === i && this.files.hover[1] === j) this.files.hover = null; }; this.hits.push(e); this.el.insertBefore(e, this.act); } }); }
  /** what is in flight is not counted until it lands */
  owe(cash: number, rp: number) { this.owed.cash += cash; this.owed.rp += rp; }
  short() { this.n.rp.c.refuse(); this.noK = 1; }
  /** coins and flasks out of a point on the screen, up to their numbers */
  spill(x: number, y: number, cash: number, rp: number) {
    this.owe(cash, rp); const b = this.board; x /= b.k; y /= b.k;
    for (const [k, amt] of [['cash', cash], ['rp', rp]] as [Pay, number][]) { if (!amt) continue; const n = Math.min(k === 'cash' ? 18 : 11, Math.max(5, Math.round(amt / (k === 'cash' ? 12 : 2)))); let left = amt; for (let i = 0; i < n; i++) { const part = i === n - 1 ? left : Math.round(amt / n); left -= part; const p = this.src[k]!.in.clone(true); b.g.add(p); const a = Math.random() * 6.283, r = 80 + Math.random() * 210; p.visible = false; this.fly.push({ p, t: -i * 0.018, d: 0.95 + i * 0.05, from: new THREE.Vector3(x, -y, 40), by: new THREE.Vector3(x + Math.cos(a) * r - 50, -(y - 40 + Math.sin(a) * r * 0.75), 120 + Math.random() * 240), k, part, i, spin: new THREE.Vector3(Math.random() * 9, 6 + Math.random() * 12, Math.random() * 5) }); } }
  }
  tick(dt: number, t: number) {
    const b = this.board; this.v.cash = dollars(); this.v.rp = researchPoints(); let ch = false; for (const k of ['cash', 'rp'] as const) { const to = this.v[k] - this.owed[k]; if (this.shown[k] !== to) { const d = to - this.shown[k], s = Math.max(1, Math.abs(d) * Math.min(1, dt * 9)); this.shown[k] = Math.abs(d) <= s ? to : this.shown[k] + Math.sign(d) * s; ch = true; } } if (ch) this.put(); this.seen = Math.min(1, this.seen + dt * 2.2);
    let x = b.W - 26; const drop = (1 - (1 - (1 - this.seen) ** 3)) * 90; for (const k of ['rp', 'cash'] as const) { const n = this.n[k]; x -= n.c.w; const gx = x; n.x += ((n.x ? gx : gx) - n.x) * (n.x ? 1 - Math.exp(-14 * dt) : 1); n.c.tick(dt, t); n.c.g.position.x += n.x; n.c.g.position.y = -20 + drop; n.c.g.position.z = 10; n.p.tick(dt, t, false, k === 'rp' ? 3 : 1); n.p.g.position.set(n.x - 34, -44 + drop, 24); x -= 34 + 58; }
    // the money and the points on their way up
    this.fly = this.fly.filter((f) => { f.t += dt; if (f.t < 0) return true; const u = Math.min(1, f.t / f.d), n = this.n[f.k], tx = n.x - 34, ty = -44; f.p.visible = true; const a = u < 0.42 ? 1 - (1 - u / 0.42) ** 3 : 1, c = u < 0.42 ? 0 : ((u - 0.42) / 0.58) ** 2.4; f.p.position.lerpVectors(f.from, f.by, a); f.p.position.x += (tx - f.p.position.x) * c; f.p.position.y += (ty - f.p.position.y) * c - Math.sin(a * 3) * 10; f.p.position.z += (24 - f.p.position.z) * c; f.p.rotation.set(f.spin.x * f.t, f.spin.y * f.t, f.spin.z * f.t); f.p.scale.setScalar(0.4 + 0.75 * Math.min(1, u * 4)); if (u < 1) return true; f.p.removeFromParent(); this.owed[f.k] -= f.part; n.c.pop(); n.p.jump(0.5); snd(f.k === 'cash' ? 'coins' : 'mn_ding', 0.28, 0.95 + f.i * 0.035); return false; });
    // the way out
    const lh = this.out.matches(':hover, :focus-visible'); this.door.tick(dt, t, lh, 5); const away = this.shut ? 130 : 0; this.door.g.position.y += (-50 + drop + away - this.door.g.position.y) * (1 - Math.exp(-9 * dt)); this.leave.position.y = this.door.g.position.y - 30; this.leave.u.uLit.value = lh ? 1.3 : 1;
    // the words of the chosen node, and those that are leaving
    const D = this.dusk, dk = D.material.uniforms.k; dk.value += ((this.say ? 1 : 0) - dk.value) * (1 - Math.exp(-8 * dt)); D.scale.set(1000, Math.max(330, (this.say?.h ?? 200) + 210), 1); D.position.set(430, -b.H + D.scale.y / 2 - 20, -50);
    this.noK = Math.max(0, this.noK - dt * 1.8); const s = this.say; if (s) { s.age += dt; const p = this.p; for (const q of s.types) q.t.u.uIn.value = this.calm ? 9 : Math.max(0, s.age - q.at); s.name.u.uShake.value = p * p * 0.5; s.name.u.uHot.value *= Math.exp(-3.4 * dt); for (const f of s.fill) { f.u.uFill.value = p; f.u.uShake.value = p * 0.6 + this.noK * 0.8; f.u.uLit.value = this.hot ? 1.25 : 1; } for (const q of s.ps) { const e = Math.max(0, Math.min(1, (s.age - q.at) / 0.28)); q.p.g.scale.setScalar(this.calm ? 1 : 1 - (1 - e) ** 3 * 1); q.p.tick(dt, t, q.act && this.hot, q.at * 9); q.p.u.uLit.value = 1 + (q.act ? p * 0.8 : 0); }
      if (s.sw?.arm) { const to = p > 0 ? 1 - p : 1; this.armV += ((to - this.arm) * 420 - this.armV * 26) * dt; this.arm += this.armV * dt; s.sw.arm.rotation.x = this.arm * 1.12; s.sw.g.position.x += (Math.random() - 0.5) * p * 0.6; } s.g.rotation.y = 0.075 + b.px * 0.03; s.g.rotation.x = b.py * -0.02; }
    this.gone = this.gone.filter((q) => { q.out += dt * 4.2; for (const k of q.types) k.t.u.uOut.value = q.out; for (const k of q.ps) k.p.g.scale.setScalar(Math.max(0.001, 1 - q.out * 1.3)); if (q.out < 1.15) return true; this.drop(q); return false; });
    this.files.tick(dt, t, !this.shut && !!this.sig); b.render(dt);
  }
  private drop(s: Say) { for (const q of s.types) q.t.dispose(); for (const q of s.ps) q.p.dispose(); s.g.removeFromParent(); }
  /** the chosen node; empty: nothing (a flight) */
  node(id: string, readOnly: boolean) {
    const c = id ? cell(id) : undefined, st: CellState = c ? cellState(id) : 'dark', pr = c?.kind === 'quest' ? progressOf(id) : null, tr = c?.kind === 'quest' && tracked()?.id === id, f = c?.kind === 'creature' ? creatureFile(id) : null, rich = c?.kind === 'upgrade' && canOpen(id); const sig = c ? [id, st, pr?.n, tr, f?.shots, f?.met, rich, this.v.rp, readOnly].join('|') : ''; if (sig === this.sig) return; const again = !!c && sig.split('|')[0] === this.sig.split('|')[0]; this.sig = sig; if (c && this.files.set(c.kind === 'creature' ? c : null)) this.zones(); for (const e of this.hits) e.hidden = !c;
    const old = this.say; this.say = null; if (old) { if (again) this.drop(old); else this.gone.push(old); } this.act.hidden = true; this.actKind = ''; this.hot = this.hot && again; if (!c) return;
    let name = c.title, line = c.kind === 'upgrade' ? factOf(c) : c.line; if (f) { if (!f.name) { name = f.met ? 'Not on file' : 'Unknown'; line = f.met ? 'You have seen it. Bring back a photograph.' : 'Nobody has met what lives here.'; } else line = f.cls ?? ''; } this.live.textContent = `${name}. ${line}`;
    const b = this.board, dim = st === 'dark' && c.kind !== 'creature', g = new THREE.Group(), s: Say = { g, types: [], ps: [], fill: [], sw: null, age: again ? 9 : 0, out: 0, name: null as unknown as Type, act: null, h: 0 }; let y = 0, x = 0; b.g.add(g);
    const say = (txt: string, px: number, ramp: Ramp, X: number, Y: number, z: number, at: number, max?: number, lead?: number) => { const t = new Type({ px, ramp, max, lead, deep: px > 3 ? 2.6 : 1.7 }).say(txt); t.position.set(X, -Y, z); g.add(t); s.types.push({ t, at }); return t; }, item = (k: string, size: number, X: number, Y: number, at: number, act = false) => { const p = b.piece(k, size); p.g.position.set(X + size / 2, -Y - size / 2, 26); p.u.uRim.value.setRGB(0.6, 0.55, 0.45); g.add(p.g); s.ps.push({ p, at, act }); if (!again) p.jump(0.6); return p; };
    const probe = new Type({ px: 1, ramp: RAMP.gold }).say(name), big = Math.min(5, 620 / probe.w); probe.dispose(); s.name = say(name, Math.max(3.4, big), dim ? RAMP.dim : RAMP.gold, 0, y, 34, 0.02, 640); y += s.name.h; const L = say(line, 2, dim ? RAMP.steel : RAMP.cream, 2, y, 14, 0.1, c.kind === 'upgrade' && makesOf(c)[0] ? 690 : 670, 13); y += L.h + 9;
    const cx = (hh: number, px: number) => y + (hh - 16 * px) / 2 + 1; let used = false; const R = 44;
    if (c.kind === 'upgrade') { for (const [ic, a, z] of numsOf(c)) { item(ic, 42, x, y + 1, 0.2); x += 52; if (st !== 'open' && a !== z) { const q = say(a, 2, RAMP.steel, x, cx(R, 2), 10, 0.22); x += q.w + 9; const w = say('\u2192', 2.6, RAMP.gold, x, cx(R, 2.6), 16, 0.26); x += w.w + 8; } const q = say(z, 3, RAMP.gold, x, cx(R, 3), 22, 0.3); x += q.w + 30; used = true; } const m = makesOf(c)[0]; if (m) for (const [k, n] of m.cost.slice(0, 5)) { item(k, 38, x, y + 3, 0.34 + x * 0.0002); const q = say(String(n), 2, RAMP.blue, x + 38, cx(R, 2) + 6, 30, 0.36); x += 38 + q.w + 14; used = true; } }
    if (c.kind === 'quest' && pr) { item(deedIcon[c.deed] ?? 'gold_chain', 46, x, y, 0.2); x += 56; const q = say(st === 'open' ? fmt(pr.goal) : `${fmt(Math.min(pr.n, pr.goal))}/${fmt(pr.goal)}`, 3, RAMP.gold, x, cx(R, 3), 22, 0.24); x += q.w + 34; used = true; if (st !== 'open') for (const [k, v, rp] of [['coin', c.reward.cash, RAMP.gold], ['flask', c.reward.rp, RAMP.green]] as [string, number, Ramp][]) if (v) { item(k, 38, x, y + 3, 0.3); const w = say('+' + fmt(v), 3, rp, x + 44, cx(R, 3), 22, 0.32); x += 44 + w.w + 24; } }
    if (used) y += R + 8; x = 0;
    if (!readOnly && c.kind === 'upgrade' && st !== 'open') { const A = 70; s.sw = item('switch', A, 0, y, 0.34, true); item('flask', 56, 62, y + 7, 0.38, true); const q = say(String(c.rp), 4, rich ? RAMP.green : RAMP.red, 126, y + 4, 30, 0.4); s.fill.push(q); const w = say('/ ' + fmt(this.v.rp), 2, RAMP.steel, 134 + q.w, y + 30, 12, 0.44); s.act = { x: 0, y, w: 150 + q.w + w.w, h: A }; this.actKind = 'hold'; if (dim) for (const p of s.ps) if (p.act) p.p.u.uFade.value = 1; }
    if (!readOnly && c.kind === 'quest' && st === 'claimable') { const A = 70; s.sw = item('switch', A, 0, y, 0.34, true); const q = say('Claim', 4, RAMP.gold, 70, y + 4, 30, 0.38); s.fill.push(q); s.act = { x: 0, y, w: 90 + q.w, h: A }; this.actKind = 'hold'; }
    if (!readOnly && c.kind === 'quest' && st === 'reachable') { const A = 54; const p = item('pin', A, 0, y, 0.34, true); if (tr) p.u.uGlow.value.setRGB(0.6, 0.12, 0.05); const q = say(tr ? 'Tracked' : 'Track', 2.6, tr ? RAMP.gold : RAMP.cream, 56, y + 8, 20, 0.38); s.act = { x: 0, y, w: 70 + q.w, h: A }; this.actKind = 'pin'; }
    if (s.act) { y += s.act.h; this.act.hidden = false; this.act.setAttribute('aria-label', this.actKind === 'pin' ? (tr ? 'Stop tracking' : 'Track') : c.kind === 'quest' ? 'Claim' : 'Open'); } s.h = y; this.say = s; this.arm = 1; this.set(s);
  }
  /** how much stands written, 0..1 and a little over (null: nothing now) */
  get tall() { return this.say ? Math.max(0, Math.min(1.35, (this.say.h - 175) / 80)) : null; }
  /** the hold: the price fills with light from the foot, the blade comes down */
  charge(p: number) { this.p = p; }
  /** it is open: the name rings with it, and all that is not the scene keeps out of the way */
  quiet(on: boolean) { this.shut = on; this.el.classList.toggle('quiet', on); if (on && this.say) this.say.name.u.uHot.value = 1.6; }
  dispose() { if (this.say) this.drop(this.say); for (const g of this.gone) this.drop(g); this.files.dispose(); this.dusk.geometry.dispose(); this.dusk.material.dispose(); this.board.dispose(); }
}
