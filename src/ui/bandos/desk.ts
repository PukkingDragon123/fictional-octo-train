// THE WRIST UNIT'S DESKTOP (round 53): an office computer of the Institute's, from about 1993, still doing its job. Grey
// bevelled windows on wallpaper everybody down here knows, programs down the left, a bar along the bottom with the hour in
// it, an arrow that follows the finger. Whatever is measured is shown in green light on black glass, sunk into the grey.
import { G } from '../../game/G';
import { iconFrame, iconSize, iconTurn } from '../kit/icons';
import { clamp, motion } from '../kit/feel';
import { dollars } from '../../game/economy/money';
import { researchPoints } from '../../game/research';
import type { Glass } from './glass';
import { PAGES, type PageKey } from './faces';
import { PH, W } from './look';
import { mailNew } from './mail';
import { textWidth as measure } from '../kit/px';

const BAR = 24;

export class Desk {
  menu = false; private from = 9; private last: PageKey = 'status'; private wall: HTMLCanvasElement | null = null;
  constructor(private g: Glass, private os: { go(k: PageKey): void; close(): void; big(): void; pack(): void; check(): void }) {}
  // ---------------------------------------------------------------- pieces
  /** a raised slab, or a sunken one */
  slab(x: number, y: number, w: number, h: number, down = false, face: string | null = W.face) {
    const p = this.g.p; if (face) p.box(x, y, w, h, face); const [a, b, c, d] = down ? [W.sh, W.dk, W.lt, W.hi] : [W.hi, W.lt, W.sh, W.dk];
    p.box(x, y, w - 1, 1, a); p.box(x, y, 1, h - 1, a); p.box(x + 1, y + 1, w - 3, 1, b); p.box(x + 1, y + 1, 1, h - 3, b); p.box(x + 1, y + h - 2, w - 2, 1, c); p.box(x + w - 2, y + 1, 1, h - 2, c); p.box(x, y + h - 1, w, 1, d); p.box(x + w - 1, y, 1, h, d);
  }
  /** black glass sunk into the grey, ruled faintly */
  well(x: number, y: number, w: number, h: number, step = 12) { const p = this.g.p; this.slab(x, y, w, h, true, PH.bg); if (step) { for (let i = step; i < w - 4; i += step) p.box(x + 2 + i, y + 2, 1, h - 4, PH.grid); for (let i = step; i < h - 4; i += step) p.box(x + 2, y + 2 + i, w - 4, 1, PH.grid); } }
  /** paper in a sunken frame, for lists and letters */
  sheet(x: number, y: number, w: number, h: number) { this.slab(x, y, w, h, true, W.paper); }
  /** an etched frame with its name let into the top */
  group(name: string, x: number, y: number, w: number, h: number) { const p = this.g.p; p.frame(x + 1, y + 8, w - 1, h - 8, W.hi); p.frame(x, y + 7, w - 1, h - 8, W.sh); const n = p.c, tw = Math.ceil(textW(this.g, name)); n.fillStyle = W.face; n.fillRect(x + 7, y + 6, tw + 6, 4); p.text(name, x + 10, y - 1, W.ink); }
  /** a button with a word on it, a picture before it if it has one */
  btn(id: string, name: string, x: number, y: number, w: number, h: number, fn: () => void, o: { icon?: string; on?: boolean; snd?: string; dim?: boolean } = {}) {
    const g = this.g, p = g.p, a = g.zone(id, x, y, w, h, fn, { snd: o.snd ?? 'press' }), down = o.on || a.hit > 0.05, k = down ? 1 : 0, hot = a.up > 0.4; p.frame(x - 1, y - 1, w + 2, h + 2, hot ? W.ink : W.dk); this.slab(x, y, w, h, down, hot && !down ? '#a29f8e' : W.face);
    if (o.on) { for (let j = 2; j < h - 2; j++) for (let i = 2 + (j & 1); i < w - 2; i += 2) p.dot(x + i, y + j, W.lt); }
    const tw = name ? textW(g, name) : 0, iw = o.icon ? 22 : 0, x0 = x + Math.round((w - tw - iw - (name && o.icon ? 3 : 0)) / 2) + k; if (o.icon) this.pic(o.icon, x0 + 10, y + Math.round(h / 2) + k, 20, { spin: hot, dim: o.dim });
    if (name) { const tx = x0 + iw + (o.icon ? 3 : 0), ty = y + Math.round(h / 2) - 10 + k; if (o.dim) { p.text(name, tx + 1, ty + 1, W.hi); p.text(name, tx, ty, W.sh); } else p.text(name, tx, ty, W.ink); }
    if (hot && !down && name) for (let i = 4; i < w - 4; i += 2) { p.dot(x + i, y + 3, W.sh); p.dot(x + i, y + h - 4, W.sh); }
  }
  /** a thing from the icon set, its middle at cx, cy */
  pic(kind: string, cx: number, cy: number, size: number, o: { spin?: boolean; dim?: boolean; up?: number } = {}) { const s = iconSize(size) + 4, p = this.g.p; p.c.globalAlpha = o.dim ? 0.4 : 1; iconFrame(p.c, kind, size, Math.round(cx - s / 2), Math.round(cy - s / 2 - (o.up ?? 0) * 2), o.spin && motion() > 0.2 ? iconTurn(this.g.t) : 0); p.c.globalAlpha = 1; }
  /** a reading: blocks of light in a sunken channel */
  meter(x: number, y: number, w: number, h: number, v: number, col: string, hi: string) {
    const p = this.g.p; this.slab(x, y, w, h, true, PH.bg); const n = Math.floor((w - 5) / 6), f = clamp(v) * n; for (let i = 0; i < n; i++) { const X = x + 3 + i * 6, k = clamp(f - i); p.box(X, y + 3, 5, h - 6, '#10201a'); if (k <= 0) continue; p.c.globalAlpha = k > 0.97 ? 1 : 0.35 + k * 0.5; p.box(X, y + 3, 5, h - 6, col); p.box(X, y + 3, 5, 1, hi); p.box(X, y + 3, 1, h - 6, hi); p.c.globalAlpha = 1; }
  }
  /** the slider of a volume: a channel, its marks, a knob one can take hold of */
  slide(id: string, x: number, y: number, w: number, v: number, set: (v: number) => void) {
    const g = this.g, p = g.p, a = g.drag(id, x, y - 9, w, 20, v, set), kx = x + Math.round(v * (w - 11)); this.slab(x, y - 2, w, 5, true, W.dk); p.box(x + 2, y, Math.max(0, kx - x), 1, PH.mid); for (let i = 0; i <= 10; i++) p.box(x + 5 + i * (w - 11) / 10, y + 11, 1, i % 5 ? 3 : 5, W.dim);
    this.slab(kx, y - 9, 11, 19, false, a.up > 0.4 || g.held === id ? W.lt : W.face); p.box(kx + 5, y - 6, 1, 13, W.sh); p.box(kx + 6, y - 6, 1, 13, W.hi);
  }
  /** a round choice */
  radio(id: string, name: string, x: number, y: number, on: boolean, fn: () => void) { const g = this.g, p = g.p, a = g.zone(id, x - 2, y - 2, 22 + textW(g, name), 18, fn, { snd: 'switch' }); p.disc(x + 6, y + 7, 6, W.sh); p.disc(x + 7, y + 8, 5, W.hi); p.disc(x + 6, y + 7, 5, W.paper); if (on) p.disc(x + 6, y + 7, 2, W.ink); p.text(name, x + 18, y - 2, W.ink); if (a.up > 0.4) for (let i = 0; i < textW(g, name); i += 2) p.dot(x + 18 + i, y + 16, W.sh); }
  /** how far down a list one is */
  scroll(x: number, y: number, h: number, at: number, seen: number, all: number, move: (d: number) => void) {
    const p = this.g.p; p.box(x, y, 14, h, W.lt); for (let j = 0; j < h; j++) for (let i = j & 1; i < 14; i += 2) p.dot(x + i, y + j, W.hi); const go = (id: string, Y: number, d: number) => { const a = this.g.zone(id, x, Y, 14, 14, () => move(d), { snd: 'notch' }); this.slab(x, Y, 14, 14, a.hit > 0.05); for (let i = 0; i < 4; i++) p.box(x + 6 - i, Y + (d < 0 ? 5 + i : 8 - i), i * 2 + 1, 1, all > seen ? W.ink : W.sh); };
    go('up' + x, y, -1); go('dn' + x, y + h - 14, 1); if (all > seen) { const T = h - 28, k = Math.max(12, Math.round(T * seen / all)), Y = y + 14 + Math.round((T - k) * at / Math.max(1, all - seen)); this.slab(x, Y, 14, k); }
  }
  /** a row that can be picked, on paper */
  row(id: string, x: number, y: number, w: number, h: number, on: boolean, fn: () => void) { const a = this.g.zone(id, x, y, w, h, fn, { snd: 'click' }), p = this.g.p; if (on) { p.box(x, y, w, h, W.pick); for (let i = 0; i < w; i += 2) { p.dot(x + i, y, PH.mid); p.dot(x + i, y + h - 1, PH.mid); } } else if (a.up > 0.3) p.box(x, y, w, h, '#aeaa8c'); return { ink: on ? W.pickInk : W.ink, up: a.up }; }

  // ---------------------------------------------------------------- the whole of it
  /** the wall behind everything, the programs on it, the window's frame; the program draws inside VIEW after it */
  back(at: number, note: string, can: (k: PageKey) => boolean) {
    const g = this.g, p = g.p, page = PAGES[at]; if (page.key !== this.last) { this.last = page.key; this.from = 0; }
    p.c.drawImage(this.wall ??= paper(p.w, p.h), 0, 0);
    PAGES.forEach((q, i) => {
      const y = 4 + i * 55, a = g.zone('go' + q.key, 1, y, 60, 53, () => this.os.go(q.key), { snd: '' }), on = i === at, no = !can(q.key); if (on) { p.c.globalAlpha = 0.5; p.box(13, y, 36, 36, '#d8ffd8'); p.c.globalAlpha = 1; for (let k = 0; k < 36; k += 2) { p.dot(13 + k, y, '#fff'); p.dot(13 + k, y + 35, '#fff'); p.dot(13, y + k, '#fff'); p.dot(48, y + k, '#fff'); } }
      this.pic(q.icon, 31, y + 18 + (a.hit > 0.05 ? 1 : 0), 32, { spin: a.up > 0.4, up: a.up, dim: no }); const tw = textW(g, q.name); if (on || a.up > 0.4) p.box(30 - Math.ceil(tw / 2) - 2, y + 37, tw + 4, 15, on ? W.pick : '#2c4a30'); p.text(q.name, 30, y + 34, '#f4ffe8', { align: 'c', shade: on ? null : '#0c1a10' });
      if (q.key === 'mail' && mailNew() && !on && Math.sin(g.t * 6) > -0.3) { p.box(42, y + 2, 9, 9, W.dk); p.box(43, y + 3, 7, 7, PH.red); }
    });
    // the window, its bar, the box that shuts it
    const x = 62, w = p.w - x - 2, h = p.h - BAR - 3; this.slab(x, 1, w, h); for (let i = 0; i < w - 6; i += 4) { const k = i / (w - 6); p.box(x + 3 + i, 4, 4, 18, `rgb(${Math.round(12 + k * 62)},${Math.round(52 + k * 92)},${Math.round(32 + k * 58)})`); }
    this.pic(page.icon, x + 14, 13, 16); p.text(page.name, x + 27, 2, '#f2ffe6', { shade: '#04140a' }); if (note) p.text(note, x + w - 28, 2, '#d2f0c8', { align: 'r', shade: '#04140a' });
    const a = g.zone('shut', x + w - 21, 6, 16, 14, () => this.os.close(), { snd: '' }); this.slab(x + w - 21, 6, 16, 14, a.hit > 0.05, a.up > 0.4 ? W.lt : W.face); for (let i = 0; i < 6; i++) { p.box(x + w - 17 + i, 10 + i, 2, 1, W.ink); p.box(x + w - 12 - i, 10 + i, 2, 1, W.ink); }
  }
  /** the bar along the foot, whatever has opened over it, the arrow */
  front(dt: number, at: number) {
    const g = this.g, p = g.p, y = p.h - BAR; p.box(0, y, p.w, BAR, W.face); p.box(0, y, p.w, 1, W.lt); p.box(0, y + 1, p.w, 1, W.hi);
    const m = g.zone('mi', 3, y + 4, 92, 18, () => { this.menu = !this.menu; }, { snd: 'press' }); this.slab(3, y + 4, 92, 18, this.menu || m.hit > 0.05, m.up > 0.4 ? W.lt : W.face); crest(g, 14, y + 13); p.text('Meridian', 25, y + 2, W.ink);
    this.slab(100, y + 4, 128, 18, true); for (let j = 2; j < 16; j++) for (let i = 2 + (j & 1); i < 126; i += 2) p.dot(100 + i, y + 4 + j, W.lt); this.pic(PAGES[at].icon, 111, y + 13, 16); p.text(PAGES[at].name, 123, y + 2, W.ink);
    // the tray: what the unit is worth, the hour
    const h = G.clock?.hours ?? 0, time = `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`, X = p.w - 206; this.slab(X, y + 4, 203, 18, true); this.pic('coin', X + 13, y + 13, 16); p.text(dollars().toLocaleString('en-GB'), X + 25, y + 2, W.ink); this.pic('flask', X + 84, y + 13, 16); p.text(String(researchPoints()), X + 96, y + 2, W.ink); p.text(`Day ${Math.floor(h / 24) + 1}`, X + 156, y + 2, W.dim, { align: 'r' }); p.text(time, X + 198, y + 2, W.ink, { align: 'r' });
    if (this.menu) this.start(y);
    // the window comes out of its picture
    this.from += dt; if (this.from < 0.13 && motion() > 0.2) { const k = this.from / 0.13, i = at, x0 = 13, y0 = 4 + i * 55; for (const q of [k, Math.max(0, k - 0.25)]) p.frame(x0 + (62 - x0) * q, y0 + (1 - y0) * q, 36 + (p.w - 100) * q, 36 + (p.h - BAR - 39) * q, '#f4ffe8'); }
    if (g.x >= 0) arrow(g);
  }
  private start(y: number) {
    const g = this.g, p = g.p, L: [string, string, () => void][] = [['pack', 'Backpack', () => this.os.pack()], ['medkit', 'Health check', () => this.os.check()], ['pmap', 'Survey map', () => this.os.big()], ['door', 'Put away', () => this.os.close()]], h = L.length * 26 + 6, Y = y - h + 2;
    g.zone('off', 0, 0, p.w, p.h - BAR, () => { this.menu = false; }, { snd: '' }); this.slab(3, Y, 164, h); for (let i = 0; i < h - 6; i++) p.box(6, Y + 3 + i, 20, 1, `rgb(${12 + Math.round(i / h * 40)},${44 + Math.round(i / h * 70)},${28 + Math.round(i / h * 40)})`);
    L.forEach(([ic, name, fn], i) => { const Yi = Y + 3 + i * 26, a = g.zone('s' + i, 28, Yi, 136, 26, () => { this.menu = false; fn(); }, { snd: 'press' }), on = a.up > 0.35; if (on) p.box(28, Yi, 136, 26, W.pick); this.pic(ic, 42, Yi + 13, 20, { spin: on }); p.text(name, 58, Yi + 3, on ? W.pickInk : W.ink); });
  }
}
export const textW = (g: Glass, s: string, size = 16) => { const k = size + s; let w = wide.get(k); if (w === undefined) { if (wide.size > 900) wide.clear(); wide.set(k, (w = measure(s, size))); } return w; };
const wide = new Map<string, number>();
/** the Institute's mark: a door standing open in a ring */
function crest(g: Glass, x: number, y: number) { const p = g.p; p.disc(x, y, 7, W.dk); p.disc(x, y, 6, '#1f7a48'); p.box(x - 3, y - 4, 7, 9, '#04140a'); p.box(x - 2, y - 3, 3, 7, '#f0d060'); p.box(x + 1, y - 3, 2, 7, '#7a6420'); }
/** the pointer everybody knows: an arrow, black round the edge */
function arrow(g: Glass) { const p = g.p, x = Math.round(g.x), y = Math.round(g.y); for (let i = 0; i < 12; i++) { p.box(x, y + i, Math.min(i, 8) + 2, 1, '#08080a'); } p.box(x + 3, y + 10, 5, 5, '#08080a'); p.box(x + 5, y + 14, 4, 3, '#08080a'); for (let i = 1; i < 10; i++) p.box(x + 1, y + i, Math.min(i, 7), 1, '#ffffff'); p.box(x + 4, y + 9, 2, 4, '#ffffff'); p.box(x + 5, y + 12, 2, 3, '#ffffff'); p.box(x + 1, y + 10, 1, 1, '#ffffff'); }
/** the wall: the paper of Level 0, in the green this tube makes of it, darker toward the corners */
function paper(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!, im = c.createImageData(w, h), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const stain = Array.from({ length: 7 }, () => [R() * w, R() * h, 18 + R() * 40]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = x % 24, chev = Math.abs(((y + Math.abs(col - 12) * 0.9) % 16) - 8), stripe = col < 2 ? -0.10 : 0; let v = 0.56 + stripe + (chev < 1.6 ? 0.12 : chev < 3 ? -0.05 : 0); v -= Math.hypot(x / w - 0.5, y / h - 0.5) * 0.42; for (const [a, b, r] of stain) { const d = Math.hypot(x - a, (y - b) * 0.7) / r; if (d < 1) v -= 0.05 + (d > 0.86 ? 0.07 : 0); }
    const q = Math.floor(v * 12 + B[(y & 3) * 4 + (x & 3)] / 16) / 12, i = (y * w + x) * 4; im.data[i] = 26 + q * 92; im.data[i + 1] = 44 + q * 128; im.data[i + 2] = 30 + q * 62; im.data[i + 3] = 255;
  }
  c.putImageData(im, 0, 0); return cv;
}
