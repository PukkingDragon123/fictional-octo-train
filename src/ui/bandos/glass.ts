// WHAT IS DRAWN IN THE TUBE (round 44): one pixel page redrawn every frame it changes, and the places on it that answer.
// A page draws and names its live places in the same breath (`zone`), so what is drawn is what can be pressed. A place
// springs up under the pointer and sinks when pressed; the arrows walk between places, Enter presses the lit one.
import { Page } from '../kit/px';
import { iconFrame, iconSize, iconTurn } from '../kit/icons';
import { Spring, motion, snd } from '../kit/feel';
import type { PageKey } from './faces';

export const INK = { bg: '#0a1215', deep: '#05090b', line: '#1d343c', dim: '#4d7682', mid: '#8fc3cf', text: '#e6f4f2', hot: '#ffc25e', gold: '#f0b04a', red: '#ff5a3c', blue: '#7ac8ff', shade: '#030708' };
interface Zone { id: string; x: number; y: number; w: number; h: number; fn: (x: number, y: number) => void; drag?: (x: number, y: number) => void; snd: string }
export interface WatchHost { go(k: PageKey, o?: { from?: string }): void; close(): void; amber: boolean; setAmber(on: boolean): void; bright: number; setBright(v: number): void }
export interface WatchPage {
  /** drawn for the whole glass; the others keep to their own 252 x 180 in the middle of it */
  full?: boolean;
  open?(): void; close?(): void;
  draw(g: Glass, dt: number): void;
  /** the wheel over the glass; false hands it on to the crown */
  wheel?(d: number, x: number, y: number): boolean;
  drag?(dx: number, dy: number, done: boolean): boolean;
  key?(code: string): boolean;
  /** a press on the glass where nothing stands */
  tap?(x: number, y: number): void;
}
export class Glass {
  t = 0; hot = ''; held = ''; x = -1; y = -1; /** where the page's own corner is on the glass */ ox = 0; oy = 0;
  private zones: Zone[] = []; private spr = new Map<string, Spring>(); private hits = new Map<string, number>(); private byKey = false;
  constructor(public p: Page) {}
  begin(dt: number) {
    this.t += dt; if (this.x >= 0 && !this.byKey) { const z = this.under(this.x, this.y); this.setHot(this.held || (z?.id ?? '')); }
    this.zones = []; for (const [id, s] of this.spr) { s.to = id === this.hot ? 1 : 0; s.step(dt); }
    this.p.clear(INK.bg);
  }
  private setHot(id: string) { if (id === this.hot) return; this.hot = id; if (id) snd('hover', 0.7); }
  private under(x: number, y: number) { for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i]; if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z; } return null; }
  /** name a live place; returns how far up it stands (0..1) and how hard it was just pressed (1..0) */
  zone(id: string, x: number, y: number, w: number, h: number, fn: (x: number, y: number) => void, o: { drag?: (x: number, y: number) => void; snd?: string } = {}): { up: number; hit: number } {
    const X = this.ox, Y = this.oy, d = o.drag; this.zones.push({ id, x: x + X, y: y + Y, w, h, fn, drag: d && ((a, b) => d(a - X, b - Y)), snd: o.snd ?? 'click' });
    let s = this.spr.get(id); if (!s) this.spr.set(id, (s = new Spring(0, 620, 0.45)));
    return { up: s.v, hit: Math.max(0, 1 - (this.t - (this.hits.get(id) ?? -9)) / 0.16) };
  }
  /** the pointer (page pixels); true when something answers there */
  move(x: number, y: number): boolean { this.x = x; this.y = y; this.byKey = false; if (this.held) { this.zones.find((z) => z.id === this.held)?.drag?.(x, y); return true; } return !!this.under(x, y); }
  out() { this.x = this.y = -1; if (!this.held && !this.byKey) this.hot = ''; }
  down(x: number, y: number): boolean {
    this.x = x; this.y = y; this.byKey = false; const z = this.under(x, y); if (!z) return false;
    this.hits.set(z.id, this.t); this.hot = z.id; if (z.snd) snd(z.snd); if (z.drag) { this.held = z.id; z.drag(x, y); } z.fn(x - z.x, y - z.y); return true;
  }
  up() { this.held = ''; }
  enter(): boolean { const z = this.zones.find((q) => q.id === this.hot); if (!z) return this.walk(0, 1); this.hits.set(z.id, this.t); if (z.snd) snd(z.snd); z.fn(z.w / 2, z.h / 2); return true; }
  /** the arrows: the nearest place that way */
  walk(dx: number, dy: number): boolean {
    const a = this.zones.find((z) => z.id === this.hot); this.byKey = true;
    if (!a) { if (!this.zones.length) return false; this.setHot(this.zones[0].id); return true; }
    if (a.drag && dx) { const cur = this.val.get(a.id); if (cur !== undefined) { a.drag(a.x + (Math.max(0, Math.min(1, cur + dx * 0.1))) * a.w, a.y); snd('notch', 0.8); return true; } }
    const ax = a.x + a.w / 2, ay = a.y + a.h / 2; let best: Zone | null = null, bs = 1e9;
    for (const z of this.zones) { if (z === a) continue; const ex = z.x + z.w / 2 - ax, ey = z.y + z.h / 2 - ay, f = ex * dx + ey * dy, s = Math.abs(ex * dy) + Math.abs(ey * dx); if (f > 2 && f + s * 2.2 < bs) { bs = f + s * 2.2; best = z; } }
    if (best) this.setHot(best.id); return !!best;
  }
  /** where a slider stands, for the arrows */
  readonly val = new Map<string, number>();
  /** where the lit or pressed place is, for the hand */
  spotOf(id = this.hot): { x: number; y: number } | null { const z = this.zones.find((q) => q.id === id); return z ? { x: z.x + z.w / 2, y: z.y + z.h / 2 } : null; }
  forget() { this.hot = this.held = ''; this.spr.clear(); this.zones = []; }

  // ---------------------------------------------------------------- the pieces pages share
  /** an object from the icon set, standing at cx, cy; it turns while it is lit */
  ico(kind: string, cx: number, cy: number, size: number, o: { up?: number; hit?: number; dim?: boolean; spin?: boolean } = {}) {
    const w = iconSize(size) + 4, f = o.spin ? iconTurn(this.t) : 0, y = cy - w / 2 - Math.round((o.up ?? 0) * 3) + Math.round((o.hit ?? 0) * 3);
    this.p.c.globalAlpha = o.dim ? 0.32 : 1; iconFrame(this.p.c, kind, size, cx - w / 2, y, f, true); this.p.c.globalAlpha = 1;
  }
  /** a floating icon that does something, its short name under it */
  key(id: string, kind: string, name: string, cx: number, cy: number, fn: () => void, o: { size?: number; on?: boolean; snd?: string; dim?: boolean } = {}) {
    const s = iconSize(o.size ?? 32), w = Math.max(s + 6, 38), a = this.zone(id, cx - w / 2, cy - s / 2 - 2, w, s + (name ? 20 : 4), fn, { snd: o.snd });
    if (a.up > 0.05 || o.on) this.halo(cx, cy + s / 2 - 1, s * 0.62, o.on ? INK.gold : INK.dim, o.on ? 1 : a.up);
    this.ico(kind, cx, cy, s, { up: a.up, hit: a.hit, spin: a.up > 0.5 && motion() > 0.2, dim: o.dim });
    if (name) this.p.text(name, cx, cy + s / 2 + 1, a.up > 0.5 ? INK.hot : o.on ? INK.gold : INK.text, { align: 'c', shade: INK.shade });
  }
  /** a pool of light on the ground under a thing */
  halo(cx: number, cy: number, r: number, col: string, k = 1) { const c = this.p.c; for (let j = -3; j <= 3; j++) { const w = Math.round(r * Math.sqrt(1 - (j * j) / 12)); c.globalAlpha = 0.16 * Math.min(1, k); this.p.box(cx - w, cy + j, w * 2, 1, col); c.globalAlpha = 0.22 * Math.min(1, k); this.p.box(cx - w * 0.6, cy + j * 0.6, w * 1.2, 1, col); } c.globalAlpha = 1; }
  /** a gauge: a cut channel with a lit core */
  bar(x: number, y: number, w: number, v: number, col: string, h = 5) { const p = this.p, n = Math.round(Math.max(0, Math.min(1, v)) * (w - 2)); p.box(x, y, w, h, INK.deep); p.frame(x, y, w, h, INK.line); if (n > 0) { p.box(x + 1, y + 1, n, h - 2, col); p.box(x + 1, y + 1, n, 1, '#ffffff66'); p.box(x + n, y - 1, 1, h + 2, INK.text); } }
  /** a reading in its machined channel: nine cells that burn, a scale under them, a mark where it stands */
  gauge(x: number, y: number, w: number, v: number, col: string, hi: string, lo: string) {
    const p = this.p, n = 9, cw = (w - 3) / n, f = Math.max(0, Math.min(1, v)) * n; p.box(x - 1, y - 1, w + 2, 12, '#26404a'); p.box(x - 1, y + 10, w + 2, 1, '#0c171b'); p.box(x, y, w, 10, INK.deep);
    for (let i = 0; i < n; i++) { const a = Math.round(x + 2 + i * cw), b = Math.round(x + 2 + (i + 1) * cw) - 1, k = Math.max(0, Math.min(1, f - i)); p.box(a, y + 2, b - a, 6, '#13232a'); if (k <= 0) continue; const h = b - a; p.c.globalAlpha = k > 0.98 ? 1 : 0.35 + 0.5 * k; p.box(a, y + 2, h, 6, col); p.box(a, y + 2, h, 2, hi); p.box(a, y + 7, h, 1, lo); p.c.globalAlpha = 1; }
    for (let i = 0; i <= 4; i++) p.box(x + 1 + i * (w - 3) / 4, y + 12, 1, i % 2 ? 1 : 2, INK.dim); const m = x + 1 + Math.round(Math.max(0, Math.min(1, v)) * (w - 4)); p.box(m, y - 2, 2, 13, INK.shade); p.box(m, y - 2, 1, 12, '#ffffff');
  }
  /** a drawn channel with a brass runner: drag it */
  slide(id: string, x: number, y: number, w: number, v: number, set: (v: number) => void) {
    let last = Math.round(v * 20); this.val.set(id, v);
    const a = this.zone(id, x, y - 7, w, 15, () => { /* the drag sets it */ }, { snd: '', drag: (px) => { const nv = Math.max(0, Math.min(1, Math.round(((px - x) / w) * 20) / 20)); if (Math.round(nv * 20) !== last) { last = Math.round(nv * 20); snd('notch', 0.5); set(nv); this.val.set(id, nv); } } }), p = this.p, n = Math.round(v * (w - 8));
    p.box(x, y - 1, w, 3, INK.deep); p.box(x, y + 2, w, 1, INK.line); p.box(x + 1, y, n + 3, 1, INK.gold); for (let i = 0; i <= 10; i++) p.box(x + 4 + i * (w - 8) / 10, y + 5, 1, i % 5 ? 2 : 3, INK.line);
    const up = Math.round(a.up * 1.4), kx = x + n; p.box(kx, y - 6 - up, 8, 12, '#1a1408'); p.box(kx + 1, y - 5 - up, 6, 10, a.up > 0.5 ? '#ffe08a' : '#d9a83c'); p.box(kx + 1, y - 5 - up, 6, 2, '#fff2c0'); p.box(kx + 1, y + 3 - up, 6, 2, '#8a5e18'); p.box(kx + 3, y - 3 - up, 2, 6, '#7a5418');
  }
}
