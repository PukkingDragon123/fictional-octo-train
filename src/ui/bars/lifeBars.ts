// THE ORGAN MACHINE (top left): the unit's own organs kept going on a steel bench. The brain on its pole, the heart in its cage,
// the lungs in a press, the stomach under its hopper, the kidneys on the water tank, the pack leaning on the end. Under each,
// its name, its number and its bar: nerve, raw muscle, windpipe, gut and vein. Below hangs a tray of six shuttered hatches;
// one opens, lit, for each thing that ails the unit. The pictures are one Blender model (tools/blender/ui/organ.py) put
// through the item icons' own finish: dry, full, and four steps of its moving, one under the other (public/art/bars/organ.png).
// The full one is laid over the dry one up to each level. ONE PICTURE PIXEL IS A WHOLE NUMBER OF SCREEN PIXELS, always.
import { iconCv, warmIcons } from '../kit/icons';
import { inkText } from '../kit/px';
import './bars.css';

type R4 = [number, number, number, number];
export type Tube = 'hp' | 'st' | 'mind' | 'food' | 'water';
export type BarPart = Tube | 'pack' | 'tray';
interface Sheet { w: number; h: number; box: R4; bars: Record<Tube, R4>; plate: Record<Tube, R4>; glass: Record<'mind' | 'hp' | 'food' | 'water', R4>; dial: [number, number, number][]; sock: R4[]; valve: R4[]; organ: Record<Tube | 'pack', R4> }
export interface BarsIn {
  hp: number; st: number; mind: number; food: number; water: number; bpm: number; bleed: number; panic: number; dead: boolean;
  /** air left under water, 0 to 1 */ air?: number;
  pumping: boolean; pumpPos: number; pumpFlash: number; pumpGood: boolean; hover: BarPart | null;
}
export interface Ail { key: string; name: string; level: number; good: boolean; desc: string }
/** what stands for what ails it (the watch's status page says the same) */
const AIL: Record<string, string> = {
  fatigue: 'bunk', panic: 'heart', attack: 'heart', stress: 'brain', unhappy: 'brain', lonely: 'brain', boredom: 'moon', pain: 'bolt', bleeding: 'blood', sick: 'pills', fever: 'fire', cold: 'cold', hot: 'fire', wet: 'drop', heavy: 'pack',
};
const TUBES: Tube[] = ['mind', 'hp', 'st', 'food', 'water'], NAME: Record<Tube, string> = { mind: 'MIND', hp: 'HEART', st: 'AIR', food: 'FOOD', water: 'H2O' };
interface Level { v: number; ghost: number; hold: number }
interface Hatch { a: Ail | null; next: Ail | null; open: number }

let sheet: Sheet | null = null; const pic = new Image();
const load = async () => { const at = `${import.meta.env.BASE_URL}art/bars/`, j = await (await fetch(at + 'organ.json')).json() as Sheet; await new Promise<void>((ok) => { pic.onload = pic.onerror = () => ok(); pic.src = at + 'organ.png'; }); void warmIcons(); sheet = j; };
const type = new Map<string, HTMLCanvasElement>();
/** set type, kept: the small capitals and the numbers */
const print = (s: string, col: string, size: number) => { const k = s + col + size; let c = type.get(k); if (!c) { if (type.size > 260) type.clear(); type.set(k, c = inkText(s, col, size)); } return c; };

export class LifeBars {
  readonly el = document.createElement('div');
  private cv = document.createElement('canvas'); private g = this.cv.getContext('2d')!; private s: Sheet | null = null; private sig = ''; private css = 1;
  private lv = Object.fromEntries(TUBES.map((k) => [k, { v: 1, ghost: 1, hold: 0 } as Level])) as Record<Tube, Level>;
  private hatch: Hatch[] = Array.from({ length: 6 }, () => ({ a: null, next: null, open: 0 })); private ph = 0; private breath = 0; private churn = 0; private t = 0; private needle = 0;
  private x = 0; private y = 0; private vx = 0; private vy = 0; private acc = 0; private fresh = true;
  /** where it stands (CSS px), for whatever keeps clear of it */
  rect = { x: 0, y: 0, w: 0, h: 0 };

  constructor() { this.el.className = 'lb'; this.cv.className = 'lb-cv'; this.el.append(this.cv); document.body.append(this.el); void load().then(() => this.layout(true)); }
  show(k: number) { const o = k < 0.02 ? '0' : k > 0.98 ? '1' : k.toFixed(2); if (this.el.style.opacity !== o) { this.el.style.opacity = o; this.el.style.visibility = k < 0.02 ? 'hidden' : 'visible'; } }
  /** a blow, a cough, a step: the bench jumps on its mounts */
  kick(x: number, y: number) { this.vx += x * 9; this.vy += y * 9; }
  slop(a: number) { this.vx += a * 4; }
  reset() { this.fresh = true; }

  layout(force = false) {
    if (!sheet) return; const touch = document.documentElement.classList.contains('nc-touch'), dpr = Math.min(3, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight, sig = [dpr, W, H, touch].join(); if (!force && sig === this.sig) return; this.sig = sig;
    // the largest whole number of screen pixels to a picture pixel that keeps it to its corner
    const s = this.s = sheet, room = (touch ? Math.min(W * 0.6, 320) : Math.min(W * 0.34, H * 0.62)) * dpr, mul = Math.max(1, Math.floor(room / s.box[2] + 0.04)), css = this.css = mul / dpr, [bx, by, bw, bh] = s.box;
    this.cv.width = s.w; this.cv.height = s.h; this.cv.style.width = s.w * css + 'px'; this.cv.style.height = s.h * css + 'px'; const m = touch ? 6 : 10, snap = (v: number) => Math.round(v * dpr) / dpr, L = snap(m - bx * css), T = snap((touch ? m + this.under() : m) - by * css);
    this.el.style.left = L + 'px'; this.el.style.top = T + 'px'; this.rect = { x: L + bx * css, y: T + by * css, w: bw * css, h: bh * css };
  }
  /** a phone's top bar */
  private under() { let y = 0; for (const e of document.querySelectorAll<HTMLElement>('#nc-touch .nc-tl .nc-btn')) { if (e.offsetParent === null) continue; const r = e.getBoundingClientRect(); if (r.width > 1 && r.top < 140) y = Math.max(y, r.bottom); } return y; }

  private spot(cx: number, cy: number): [number, number] { const r = this.cv.getBoundingClientRect(); return [(cx - r.left) / this.css, (cy - r.top) / this.css]; }
  /** the part under a point of the screen, or null; 'case' is the bare steel */
  pick(cx: number, cy: number): BarPart | 'case' | null {
    const s = this.s; if (!s) return null; const [x, y] = this.spot(cx, cy), on = (b: R4, p = 0) => x >= b[0] - p && y >= b[1] - p && x < b[0] + b[2] + p && y < b[1] + b[3] + p;
    const deck = s.organ.hp[3]; for (const k of TUBES) { const o = s.organ[k], top = k === 'hp' ? 2 : 10; if (on([o[0], top, o[2], deck - top]) || on(s.plate[k], 2) || on(s.bars[k], 3)) return k; }
    if (on(s.organ.pack)) return 'pack'; const a = s.sock[0], b = s.sock[5]; if (on([a[0], a[1], b[0] + b[2] - a[0], a[3]], 4)) return 'tray'; return y >= deck && y < a[1] - 4 && x >= 2 && x < s.w - 2 ? 'case' : null;
  }
  /** a part's middle on the screen */
  at(k: BarPart): { x: number; y: number } { const s = this.s; if (!s) return { x: 0, y: 0 }; const b = k === 'tray' ? s.sock[2] : s.organ[k], r = this.cv.getBoundingClientRect(); return { x: r.left + (b[0] + b[2] / 2) * this.css, y: r.top + (b[1] + b[3] * 0.6) * this.css }; }

  /** what ails it: the worst six, each keeping its hatch for as long as it lasts */
  setAils(list: Ail[]) {
    const seen = new Set<string>(), a = list.filter((m) => !m.good && AIL[m.key] && !seen.has(AIL[m.key]) && seen.add(AIL[m.key])).sort((p, q) => q.level - p.level).slice(0, 6), left = new Map(a.map((m) => [m.key, m]));
    for (const h of this.hatch) { const k = (h.next ?? h.a)?.key, m = k ? left.get(k) : undefined; if (m) { h.next = m; if (h.a?.key === m.key) h.a = m; left.delete(m.key); } else h.next = null; }
    for (const m of left.values()) { const h = this.hatch.find((q) => !q.next); if (h) h.next = m; }
  }
  ailAt(cx: number, cy: number): { name: string; desc: string } | null { const s = this.s; if (!s) return null; const [x, y] = this.spot(cx, cy); for (let i = 0; i < 6; i++) { const b = s.sock[i], h = this.hatch[i]; if (h.a && h.open > 0.4 && x >= b[0] - 3 && y >= b[1] - 3 && x < b[0] + b[2] + 3 && y < b[1] + b[3] + 3) return { name: h.a.name, desc: h.a.desc }; } return null; }

  update(dt: number, I: BarsIn) {
    // the bench on its rubber mounts: it moves by whole picture pixels
    this.vx += (-this.x * 320 - this.vx * 15) * dt; this.vy += (-this.y * 320 - this.vy * 15) * dt; this.x += this.vx * dt; this.y += this.vy * dt; const q = (v: number) => (Math.round(v / this.css) * this.css).toFixed(2), t = `translate(${q(this.x)}px, ${q(this.y)}px)`; if (this.el.style.transform !== t) this.el.style.transform = t;
    const want: Record<Tube, number> = { hp: I.hp / 100, st: I.air ?? I.st, mind: I.mind / 100, food: I.food / 100, water: I.water / 100 };
    for (const k of TUBES) { const l = this.lv[k], w = Math.max(0, Math.min(1, want[k])); if (this.fresh) l.v = l.ghost = w; if (w < l.v - 0.02) { l.hold = 0.55; l.ghost = Math.max(l.ghost, l.v); } l.v += (w - l.v) * Math.min(1, dt * 9); l.hold -= dt; if (l.hold <= 0) l.ghost += (l.v - l.ghost) * Math.min(1, dt * 5); if (l.ghost < l.v) l.ghost = l.v; }
    this.fresh = false; this.t += dt; const bpm = I.dead ? 0 : I.bpm; this.ph = (this.ph + dt * bpm / 60) % 1; this.needle += (Math.min(1, bpm / 190) - this.needle) * Math.min(1, dt * 3);
    if (!I.dead) { this.breath += dt * (0.24 + (1 - Math.min(1, I.st)) * 0.75 + I.panic * 0.004); this.churn += dt * (I.food < 25 ? 3.4 : 1.6); }
    // a hatch opens on what is behind it, shuts before it is changed
    for (const h of this.hatch) { const on = h.next && h.next.key === h.a?.key; if (!on && h.open <= 0) h.a = h.next; h.open = Math.max(0, Math.min(1, h.open + (h.a && h.next && h.a.key === h.next.key ? 1 : -1) * dt * 5)); }
    this.acc += dt; if (this.acc < 1 / 30) return; this.acc = 0; this.draw(I);
  }

  private draw(I: BarsIn) {
    const s = this.s, g = this.g; if (!s || !pic.complete || !pic.naturalWidth) return; const { w, h } = s; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.drawImage(pic, 0, 0, w, h, 0, 0, w, h);
    const from = (row: number, x: number, y: number, W: number, H: number) => { if (W > 0 && H > 0) { g.clearRect(x, y, W, H); g.drawImage(pic, x, row * h + y, W, H, x, y, W, H); } };
    // each organ at its own step: the heart clenches early in the beat and swells back, the lungs fill and fall, the stomach churns
    const f = this.ph, rate = Math.max(1, I.bpm / 80), b = I.dead ? 0 : f < 0.07 * rate ? 2 : f < 0.17 * rate ? 3 : f < 0.25 * rate ? 4 : f < 0.4 * rate ? 5 : 0, lu = Math.round((0.5 - 0.5 * Math.cos(this.breath * Math.PI * 2)) * 4), org = (k: Tube, row: number) => { if (row) { const [x, y, W, H] = s.organ[k]; from(row, x, y, W, H - 6); } };
    org('hp', b); org('st', I.pumping ? [0, 2, 3, 4, 5][Math.round(I.pumpPos * 4)] : lu ? lu + 1 : 0); const c = Math.floor(this.churn) % 5; org('food', c ? c + 1 : 0);
    // the glasses, filled to their level
    for (const k of ['mind', 'hp', 'food', 'water'] as const) { const [x, y, W, H] = s.glass[k], n = Math.round(this.lv[k].v * H); if (n > 0) g.drawImage(pic, x, h + y + H - n, W, n, x, y + H - n, W, n); }
    // the valves on the brain go out one by one as the mind goes, and gutter before they do
    s.valve.forEach(([x, y, W, H], i) => { const m = this.lv.mind.v * 3 - i, dark = m <= 0.05 ? 0.72 : m < 0.5 && Math.sin(this.t * 23 + i * 9) * Math.sin(this.t * 7.3 + i) > 0.1 ? 0.5 : 0; if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(10,8,12,${dark})`; g.fillRect(x, y, W, H); g.globalCompositeOperation = 'source-over'; } });
    // the needles: the pulse on the heart's dial, the pressure on the tank's
    s.dial.forEach(([x, y, r], i) => { const v = i ? this.lv.water.v : this.needle + (b === 3 ? 0.04 : 0), a = (0.80 - v * 1.6) * Math.PI / 2 + Math.PI / 2; g.fillStyle = '#8c1410'; for (let q = 0; q <= r; q++) g.fillRect(Math.round(x + Math.cos(a) * q), Math.round(y - Math.sin(a) * q), 1, 1); });
    // the five bars
    for (const k of TUBES) {
      const [x, y, W, H] = s.bars[k], l = this.lv[k], n = Math.round(l.v * W), gh = Math.round(l.ghost * W), low = l.v < 0.25;
      if (gh > n) { g.drawImage(pic, x + n, h + y, gh - n, H, x + n, y, gh - n, H); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(226,206,176,.5)'; g.fillRect(x + n, y + 1, gh - n, H - 2); g.globalCompositeOperation = 'source-over'; }
      if (n > 0) { g.drawImage(pic, x, h + y, n, H, x, y, n, H); if (n < W) { g.fillStyle = 'rgba(8,4,6,.8)'; g.fillRect(x + n, y + 1, 1, H - 2); } }
      if (k === 'st' && I.air !== undefined && n > 0) { g.globalCompositeOperation = 'color'; g.fillStyle = '#3a78a0'; g.fillRect(x, y, n, H); g.globalCompositeOperation = 'source-over'; }
      if (low && !I.dead && Math.sin(this.t * 7) > 0.35) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,60,30,.30)'; g.fillRect(x, y, W, H); g.globalCompositeOperation = 'source-over'; }
      // its name and its number on the plate over it
      const [px, py, pw, ph] = s.plate[k], v = k === 'hp' ? I.hp : k === 'st' ? (I.air ?? I.st) * 100 : k === 'mind' ? I.mind : k === 'food' ? I.food : I.water, on = I.hover === k; if (on) { g.fillStyle = 'rgba(255,214,140,.13)'; g.fillRect(px, py, pw, ph); }
      const name = print(NAME[k], low ? '#e0563c' : on ? '#f0d9a0' : '#a99f88', 7), num = print(String(Math.max(0, Math.round(v))), low ? '#ff7a58' : '#f2e8cc', 16); g.drawImage(name, px + 2, py + Math.round((ph - name.height) / 2)); g.drawImage(num, px + pw - num.width - 1, py + Math.round((ph - num.height) / 2));
    }
    // breathing: a float runs from end to end of the windpipe; press as it meets the lit end
    if (I.pumping) { const [x, y, W, H] = s.bars.st, z = Math.round(W * 0.16), fx = Math.round(x + I.pumpPos * (W - 4)); g.globalAlpha = 0.5 + 0.35 * I.pumpFlash; g.fillStyle = I.pumpFlash > 0.05 && !I.pumpGood ? '#c84028' : '#d8ecec'; g.fillRect(x, y + 1, z, H - 2); g.fillRect(x + W - z, y + 1, z, H - 2); g.globalAlpha = 1; g.fillStyle = '#100c0a'; g.fillRect(fx - 1, y - 2, 6, H + 4); g.fillStyle = '#f0ead8'; g.fillRect(fx, y - 1, 4, H + 2); g.fillStyle = '#a89c80'; g.fillRect(fx + 3, y - 1, 1, H + 2); }
    // the hatches: the shutters part from the middle, a lamp behind them
    s.sock.forEach(([x, y, W, H], i) => {
      const q = this.hatch[i]; if (q.open <= 0) return; const n = Math.max(1, Math.round(q.open * H / 2)), y0 = y + Math.round(H / 2) - n; from(1, x, y0, W, n * 2); if (!q.a) return; g.save(); g.beginPath(); g.rect(x, y0, W, n * 2); g.clip();
      const L = q.a.level, col = L >= 4 ? '#d02a18' : L === 3 ? '#a83418' : L === 2 ? '#8a5a18' : '#4a5248', beat = L >= 3 ? 0.62 + 0.38 * Math.sin(this.t * (L >= 4 ? 10 : 5)) : 0.85; g.globalAlpha = beat * 0.55; g.fillStyle = col; g.fillRect(x, y, W, H); g.globalAlpha = beat * 0.5; g.fillRect(x + 2, y + 2, W - 4, H - 4); g.globalAlpha = 1;
      const im = iconCv(AIL[q.a.key], 20); if (im) g.drawImage(im, Math.round(x + W / 2 - im.width / 2), Math.round(y + H / 2 - im.height / 2)); g.restore();
    });
    if (I.hover === 'tray' || I.hover === 'pack') { const r = I.hover === 'pack' ? s.organ.pack : [s.sock[0][0] - 3, s.sock[0][1] - 3, s.sock[5][0] + s.sock[5][2] - s.sock[0][0] + 6, s.sock[0][3] + 6]; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,224,160,.13)'; g.fillRect(r[0], r[1], r[2], r[3]); g.globalCompositeOperation = 'source-over'; }
  }
}
