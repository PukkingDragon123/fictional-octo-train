// THE ARCHIVE'S WORDS (round 41): the two numbers, the room in focus, the price over its lever, and the floating icons.
// Everything else on the screen is the wall. Money and points fly to their numbers as the things they are.
import './archive.css';
import { cell, creatureFile, progressOf, tracked, type CellState } from '../../../game/archive';
import { dollars } from '../../../game/economy/money';
import { researchPoints } from '../../../game/research';
import { mxIconAnim, type IconKind } from '../../machine/decor';
import { esc, h } from '../common';
import { sample } from '../sfx';
import { gameSound } from '../monitor/props';

export const snd = (k: string, v = 0.5, r = 1) => { if (!sample(k, v, r)) gameSound(k, v, r); };
const ICO = (k: IconKind, s: number) => mxIconAnim(k, s);
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

export class Hud {
  readonly el = h('div', 'arc'); readonly input = h('div', 'arc-in'); readonly host = h('div', 'arc-cv');
  private n = { cash: this.counter('coin', ''), rp: this.counter('flask', 'rp') }; private v = { cash: dollars(), rp: researchPoints() }; private shown = { ...this.v }; private owed = { cash: 0, rp: 0 };
  private say = h('div', 'arc-say'); private price = h('div', 'arc-price arc-3d'); private priceN = h('b'); private keys = h('div', 'arc-keys');
  readonly next: HTMLButtonElement; readonly pin: HTMLButtonElement; readonly out: HTMLButtonElement; private sig = '';
  constructor(on: { next(): void; pin(): void; out(): void }) {
    this.priceN.style.fontWeight = '400'; const f = ICO('flask', 40); if (f) this.price.append(f.cv); this.price.append(this.priceN);
    this.next = this.key('play', 'Next', on.next); this.pin = this.key('pin', 'Track', on.pin); this.out = this.key('door', 'Leave', on.out); this.pin.hidden = true; this.keys.append(this.out, this.next, this.pin);
    const p = h('div', 'arc-pur'); p.append(this.n.cash.el, this.n.rp.el); this.input.tabIndex = -1;
    this.el.append(this.host, this.input, this.say, this.price, p, this.keys, h('div', 'arc-veil')); this.el.setAttribute('role', 'application'); this.el.setAttribute('aria-label', 'The Archive'); this.put();
  }
  private counter(k: IconKind, cls: string) { const el = h('div', 'arc-n arc-3d ' + cls), i = ICO(k, 44), b = h('b'); b.style.fontWeight = '400'; if (i) el.append(i.cv); el.append(b); return { el, b, i }; }
  private key(k: IconKind, name: string, fn: () => void) { const b = h('button', 'arc-k arc-3d') as HTMLButtonElement, i = ICO(k, 54); if (i) { b.append(i.cv); b.onpointerenter = () => i.hot(true); b.onpointerleave = () => i.hot(false); } b.append(h('span', '', name)); b.setAttribute('aria-label', name); b.onclick = () => { snd('tc_toggle', 0.3); fn(); b.blur(); }; return b; }
  private put() { this.n.cash.b.textContent = fmt(this.shown.cash); this.n.rp.b.textContent = fmt(this.shown.rp); }
  /** what is in flight is not counted until it lands */
  owe(cash: number, rp: number) { this.owed.cash += cash; this.owed.rp += rp; }
  private pop(k: 'cash' | 'rp', cls: string) { const e = this.n[k].el; e.classList.remove('tick', 'no'); void e.offsetWidth; e.classList.add(cls); }
  short() { this.pop('rp', 'no'); }
  /** coins and flasks out of a point on the screen, up to their numbers */
  spill(x: number, y: number, cash: number, rp: number) {
    this.owe(cash, rp);
    for (const [k, amt, ic] of [['cash', cash, 'coin'], ['rp', rp, 'flask']] as ['cash' | 'rp', number, IconKind][]) {
      if (!amt) continue; const n = Math.min(k === 'cash' ? 14 : 9, Math.max(3, Math.round(amt / (k === 'cash' ? 12 : 2)))), to = (this.n[k].i?.cv ?? this.n[k].el).getBoundingClientRect(), me = this.el.getBoundingClientRect(), src = ICO(ic, 40)?.cv; let left = amt;
      for (let i = 0; i < n; i++) {
        const part = i === n - 1 ? left : Math.round(amt / n); left -= part; const c = h('canvas', 'arc-fly') as HTMLCanvasElement; if (src) { c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0); c.style.width = src.style.width; } this.el.append(c);
        const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 150, bx = x + Math.cos(a) * r, by = y - 60 + Math.sin(a) * r * 0.7, tx = to.left - me.left, ty = to.top - me.top, sp = (Math.random() - 0.5) * 60;
        const an = c.animate([{ transform: `translate(${x - 20}px,${y - 20}px) scale(.3) rotate(0deg)`, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: `translate(${bx}px,${by}px) scale(1.25) rotate(${sp}deg)`, offset: 0.42, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: `translate(${tx}px,${ty}px) scale(.9) rotate(0deg)` }], { duration: 950 + i * 75 + (k === 'rp' ? 220 : 0), fill: 'both' });
        an.onfinish = () => { c.remove(); this.owed[k] -= part; this.pop(k, 'tick'); snd(k === 'cash' ? 'coins' : 'mn_ding', 0.28, 0.95 + i * 0.035); };
      }
    }
  }
  tick(dt: number) {
    this.v.cash = dollars(); this.v.rp = researchPoints(); let ch = false;
    for (const k of ['cash', 'rp'] as const) { const to = this.v[k] - this.owed[k]; if (this.shown[k] !== to) { const d = to - this.shown[k], s = Math.max(1, Math.abs(d) * Math.min(1, dt * 9)); this.shown[k] = Math.abs(d) <= s ? to : this.shown[k] + Math.sign(d) * s; ch = true; } } if (ch) this.put();
  }
  /** the room in focus (close: with its line and what it asks; far: its name alone) */
  room(id: string, st: CellState | '', close: boolean, readOnly: boolean) {
    const c = id ? cell(id) : undefined, p = c?.kind === 'quest' ? progressOf(id) : null, tr = c?.kind === 'quest' && tracked()?.id === id; const s = [id, st, close, p?.n, tr, c?.kind === 'creature' ? creatureFile(id)?.shots : ''].join('|');
    this.pin.hidden = !(close && c?.kind === 'quest' && (st === 'reachable')) || readOnly; this.pin.classList.toggle('lit', tr); if (s === this.sig) return; this.sig = s;
    if (!c || (!close && st === 'dark')) { this.say.classList.remove('on'); return; }
    let name = c.title, line = c.line; const row = h('div', 'arc-row arc-3d');
    if (c.kind === 'creature') { const f = creatureFile(id)!; if (!f.name) { name = f.met ? 'Not on file' : 'Unknown'; line = f.met ? 'Bring back a photograph.' : 'Nobody has met what lives here.'; } else line = f.weak ?? f.what ?? line; }
    if (c.kind === 'quest' && close) { if (st !== 'open' && p && p.goal > 1) row.append(h('span', 'cnt', `${Math.min(p.n, p.goal)}/${p.goal}`)); if (st !== 'open') for (const [k, v] of [['coin', c.reward.cash], ['flask', c.reward.rp]] as [IconKind, number][]) if (v) { const q = h('span', k === 'flask' ? 'rp' : ''), i = ICO(k, 40); if (i) q.append(i.cv); q.append(h('b', '', fmt(v))); (q.lastChild as HTMLElement).style.fontWeight = '400'; row.append(q); } }
    this.say.replaceChildren(h('h2', 'arc-3d', esc(name)), h('p', 'arc-3d', esc(line)), row); this.say.className = 'arc-say' + (close ? '' : ' far') + (st === 'dark' ? ' dim' : ''); void this.say.offsetWidth; this.say.classList.add('on');
  }
  /** the price floats over the lever */
  tag(at: { x: number; y: number } | null, rp = 0, ok = true) { this.price.classList.toggle('on', !!at); if (!at) return; this.price.classList.toggle('no', !ok); const s = String(rp); if (this.priceN.textContent !== s) this.priceN.textContent = s; this.price.style.transform = `translate(${Math.round(at.x)}px,${Math.round(at.y)}px) translate(-50%,-100%)`; }
  quiet(on: boolean) { this.el.classList.toggle('quiet', on); }
}
