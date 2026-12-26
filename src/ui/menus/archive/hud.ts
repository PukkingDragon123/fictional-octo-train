// THE SKILL TREE'S WORDS (round 43): low on the left the chosen node's name, what it does, its numbers and its price; the
// two counters; the branches' names under their emblems; the way out. Nothing is boxed: it is all cut into the picture.
import './archive.css';
import { canOpen, cell, cellState, creatureFile, progressOf, tracked, type CellState } from '../../../game/archive';
import { dollars } from '../../../game/economy/money';
import { researchPoints } from '../../../game/research';
import { hasItemDef } from '../../../items/item';
import { mxIconAnim, type IconKind } from '../../machine/decor';
import { iconRes, itemIcon } from '../../icons';
import { h } from '../common';
import { sample } from '../sfx';
import { gameSound } from '../monitor/props';
import { BRANCHES, type Branch } from './branches';
import { deedIcon, factOf, makesOf, numsOf } from './facts';

export const snd = (k: string, v = 0.5, r = 1) => { if (!sample(k, v, r)) gameSound(k, v, r); };
const ICO = (k: IconKind, s: number) => mxIconAnim(k, s);
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const img = (key: string, css: number) => { const i = h('img') as HTMLImageElement; if (hasItemDef(key)) i.src = itemIcon(key, '', Math.max(18, iconRes(css / 2))); i.width = i.height = css; i.alt = ''; i.draggable = false; return i; };

export class Hud {
  readonly el = h('div', 'arc'); readonly input = h('div', 'arc-in'); readonly host = h('div', 'arc-cv');
  private n = { cash: this.counter('coin', ''), rp: this.counter('flask', 'rp') }; private v = { cash: dollars(), rp: researchPoints() }; private shown = { ...this.v }; private owed = { cash: 0, rp: 0 };
  private say = h('div', 'arc-say'); private sig = ''; private ring: HTMLElement | null = null; private names = new Map<Branch, HTMLElement>(); readonly out: HTMLButtonElement;
  constructor(readonly on: { hold(on: boolean): void; pin(): void; out(): void; branch(b: Branch): void }) {
    const b = h('button', 'arc-k arc-3d') as HTMLButtonElement, i = ICO('door', 50); if (i) { b.append(i.cv); b.onpointerenter = () => i.hot(true); b.onpointerleave = () => i.hot(false); } b.append(h('span', '', 'Leave')); b.onclick = on.out; b.setAttribute('aria-label', 'Leave'); this.out = b;
    const p = h('div', 'arc-pur'); p.append(this.n.cash.el, this.n.rp.el); this.input.tabIndex = -1; const br = h('div', 'arc-br');
    for (const q of BRANCHES) { const e = h('button', 'arc-b arc-3d') as HTMLButtonElement; e.append(h('span', '', q.name)); e.onclick = () => on.branch(q.key); e.setAttribute('aria-label', q.name); this.names.set(q.key, e); br.append(e); }
    this.el.append(this.host, this.input, this.say, br, p, b, h('div', 'arc-veil')); this.el.setAttribute('role', 'application'); this.el.setAttribute('aria-label', 'Skill tree'); this.put();
  }
  private counter(k: IconKind, cls: string) { const el = h('div', 'arc-n arc-3d ' + cls), i = ICO(k, 40), b = h('b'); if (i) el.append(i.cv); el.append(b); return { el, b, i }; }
  private put() { this.n.cash.b.textContent = fmt(this.shown.cash); this.n.rp.b.textContent = fmt(this.shown.rp); }
  /** what is in flight is not counted until it lands */
  owe(cash: number, rp: number) { this.owed.cash += cash; this.owed.rp += rp; }
  private pop(k: 'cash' | 'rp', cls: string) { const e = this.n[k].el; e.classList.remove('tick', 'no'); void e.offsetWidth; e.classList.add(cls); }
  short() { this.pop('rp', 'no'); this.say.querySelector('.cost')?.classList.add('no'); }
  /** coins and flasks out of a point on the screen, up to their numbers */
  spill(x: number, y: number, cash: number, rp: number) {
    this.owe(cash, rp);
    for (const [k, amt, ic] of [['cash', cash, 'coin'], ['rp', rp, 'flask']] as ['cash' | 'rp', number, IconKind][]) {
      if (!amt) continue; const n = Math.min(k === 'cash' ? 16 : 10, Math.max(4, Math.round(amt / (k === 'cash' ? 12 : 2)))), to = (this.n[k].i?.cv ?? this.n[k].el).getBoundingClientRect(), me = this.el.getBoundingClientRect(), src = ICO(ic, 40)?.cv; let left = amt;
      for (let i = 0; i < n; i++) {
        const part = i === n - 1 ? left : Math.round(amt / n); left -= part; const c = h('canvas', 'arc-fly') as HTMLCanvasElement; if (src) { c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0); c.style.width = src.style.width || '40px'; c.style.height = src.style.height || '40px'; } this.el.append(c);
        const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 190, bx = x + Math.cos(a) * r - 40, by = y - 40 + Math.sin(a) * r * 0.75, tx = to.left - me.left, ty = to.top - me.top, sp = (Math.random() - 0.5) * 60;
        const an = c.animate([{ transform: `translate(${x - 20}px,${y - 20}px) scale(.3) rotate(0deg)`, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: `translate(${bx}px,${by}px) scale(1.35) rotate(${sp}deg)`, offset: 0.42, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: `translate(${tx}px,${ty}px) scale(1) rotate(0deg)` }], { duration: 900 + i * 55, fill: 'both', delay: i * 14 });
        an.onfinish = () => { c.remove(); this.owed[k] -= part; this.pop(k, 'tick'); snd(k === 'cash' ? 'coins' : 'mn_ding', 0.28, 0.95 + i * 0.035); };
      }
    }
  }
  tick(dt: number) { this.v.cash = dollars(); this.v.rp = researchPoints(); let ch = false; for (const k of ['cash', 'rp'] as const) { const to = this.v[k] - this.owed[k]; if (this.shown[k] !== to) { const d = to - this.shown[k], s = Math.max(1, Math.abs(d) * Math.min(1, dt * 9)); this.shown[k] = Math.abs(d) <= s ? to : this.shown[k] + Math.sign(d) * s; ch = true; } } if (ch) this.put(); }
  /** the emblems' names, where the emblems hang */
  branch(b: Branch, x: number, y: number, on: boolean, call: boolean) { const e = this.names.get(b)!; e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; e.classList.toggle('on', on); e.classList.toggle('call', call); }
  /** the chosen node; empty: nothing (a flight) */
  node(id: string, readOnly: boolean) {
    const c = id ? cell(id) : undefined, st: CellState = c ? cellState(id) : 'dark', p = c?.kind === 'quest' ? progressOf(id) : null, tr = c?.kind === 'quest' && tracked()?.id === id, f = c?.kind === 'creature' ? creatureFile(id) : null, rich = c?.kind === 'upgrade' && canOpen(id); const s = [id, st, p?.n, tr, f?.shots, f?.met, rich, this.v.rp, readOnly].join('|'); if (s === this.sig) return; const again = s.split('|')[0] === this.sig.split('|')[0]; this.sig = s; this.ring = null; if (!c) { this.say.classList.remove('on'); return; }
    let name = c.title, line = c.kind === 'upgrade' ? factOf(c) : c.line; if (f) { if (!f.name) { name = f.met ? 'Not on file' : 'Unknown'; line = f.met ? 'You have seen it. Bring back a photograph.' : 'Nobody has met what lives here.'; } else line = [f.what, f.weak].filter(Boolean).join(' ') || line; }
    const kids: HTMLElement[] = [h('h2', 'arc-3d'), h('p', 'arc-3d')]; kids[0].textContent = name; kids[1].textContent = line; const row = h('div', 'arc-row arc-3d');
    if (c.kind === 'upgrade') { for (const [ic, a, b] of numsOf(c)) { const q = h('span', 'num'); q.append(img(ic, 36)); if (st !== 'open' && a !== b) { const o = h('i'); o.textContent = a; q.append(o, h('u')); } const z = h('b'); z.textContent = b; q.append(z); row.append(q); } const m = makesOf(c)[0]; if (m && m.cost.length) { const q = h('span', 'mats'); for (const [k, n] of m.cost.slice(0, 5)) { const e = h('span'), b = h('b'); b.textContent = String(n); e.append(img(k, 32), b); q.append(e); } row.append(q); } }
    if (c.kind === 'quest' && p) { const q = h('span', 'num'), b = h('b'); q.append(img(deedIcon[c.deed] ?? 'gold_chain', 40)); b.textContent = st === 'open' ? fmt(p.goal) : `${fmt(Math.min(p.n, p.goal))}/${fmt(p.goal)}`; q.append(b); row.append(q); if (st !== 'open') for (const [k, v] of [['coin', c.reward.cash], ['flask', c.reward.rp]] as [IconKind, number][]) if (v) { const e = h('span', k === 'flask' ? 'rp' : 'cash'), b2 = h('b'), i = ICO(k, 34); if (i) e.append(i.cv); b2.textContent = '+' + fmt(v); e.append(b2); row.append(e); } }
    if (row.childNodes.length) kids.push(row); const act = h('div', 'arc-act');
    if (!readOnly && c.kind === 'upgrade' && st !== 'open') { const e = h('button', 'cost arc-3d' + (rich ? '' : ' poor') + (st === 'dark' ? ' far' : '')) as HTMLButtonElement, i = ICO('flask', 52), b = h('b'), o = h('em'); if (i) e.append(i.cv); b.textContent = String(c.rp); o.textContent = '/ ' + fmt(this.v.rp); e.append(b, o); e.setAttribute('aria-label', 'Open'); this.hold(e); act.append(e); }
    if (!readOnly && c.kind === 'quest' && st === 'claimable') { const e = h('button', 'cost claim arc-3d') as HTMLButtonElement, i = ICO('coin', 52), b = h('b'); if (i) e.append(i.cv); b.textContent = 'Claim'; e.append(b); this.hold(e); act.append(e); }
    if (!readOnly && c.kind === 'quest' && st === 'reachable') { const e = h('button', 'pin arc-3d' + (tr ? ' lit' : '')) as HTMLButtonElement, i = ICO('pin', 46), b = h('b'); if (i) e.append(i.cv); b.textContent = tr ? 'Tracked' : 'Track'; e.append(b); e.onclick = () => this.on.pin(); act.append(e); }
    if (act.childNodes.length) kids.push(act); this.say.replaceChildren(...kids); this.say.className = 'arc-say' + (st === 'dark' ? ' dim' : '') + (again ? ' on' : ''); if (!again) { void this.say.offsetWidth; this.say.classList.add('on'); }
  }
  private hold(e: HTMLElement) { this.ring = e; e.addEventListener('pointerdown', (v) => { if (v.button) return; try { e.setPointerCapture(v.pointerId); } catch { /* a synthetic press */ } this.on.hold(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(k, () => this.on.hold(false)); }
  /** the hold: the price fills with light from below */
  charge(p: number) { this.ring?.style.setProperty('--p', String(p)); this.ring?.classList.toggle('go', p > 0); }
  quiet(on: boolean) { this.el.classList.toggle('quiet', on); }
}
