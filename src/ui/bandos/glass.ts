// WHAT IS DRAWN IN THE TUBE (round 44): one pixel page redrawn every frame it changes, and the places on it that answer.
// A page draws and names its live places in the same breath (`zone`), so what is drawn is what can be pressed. A place
// springs up under the pointer and sinks when pressed; the arrows walk between places, Enter presses the lit one.
import { Page } from '../kit/px';
import { Spring, snd } from '../kit/feel';
import type { PageKey } from './faces';
import type { Desk } from './desk';

interface Zone { id: string; x: number; y: number; w: number; h: number; fn: (x: number, y: number) => void; drag?: (x: number, y: number) => void; snd: string }
export interface WatchHost { go(k: PageKey, o?: { from?: string }): void; close(): void; amber: boolean; setAmber(on: boolean): void; bright: number; setBright(v: number): void }
export interface WatchPage {
  open?(): void; close?(): void;
  /** inside its window (desk.ts VIEW, its corner at 0, 0) */
  draw(g: Glass, d: Desk, dt: number): void;
  /** a word at the right of the window's bar */
  note?(): string;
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

  /** a place that is dragged along its length, in twentieths; the arrows move it too */
  drag(id: string, x: number, y: number, w: number, h: number, v: number, set: (v: number) => void) {
    let last = Math.round(v * 20); this.val.set(id, v);
    return this.zone(id, x, y, w, h, () => { /* the drag sets it */ }, { snd: '', drag: (px) => { const nv = Math.max(0, Math.min(1, Math.round(((px - x - 5) / (w - 11)) * 20) / 20)); if (Math.round(nv * 20) !== last) { last = Math.round(nv * 20); snd('notch', 0.5); set(nv); this.val.set(id, nv); } } });
  }
}
