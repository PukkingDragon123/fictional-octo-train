// A PIXEL PAGE (round 44): a small canvas drawn in whole pixels, for anything that shows on glass or paper inside a 3D
// object (the wrist unit's tube, the drum, labels, tags, tape spines). Text is Alagard at its own pixel sizes with every
// edge pixel hard, or the 5x7 dot font for numbers; pictures are the Blender-made icons (./icons.ts).
import { glyph5x7 } from '../font5x7';

export type C2 = CanvasRenderingContext2D;
export type Ink = string;
const texts = new Map<string, HTMLCanvasElement>();
let probe: C2 | null = null;
const ctx = () => (probe ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d', { willReadFrequently: true })!);
export const FONT = (size: number) => `${size}px Alagard, monospace`;
export function textWidth(s: string, size = 16): number { if (size <= 7) return [...s].length * 6 - 1; const c = ctx(); c.font = FONT(size); return Math.ceil(c.measureText(s).width); }
/** a line of text as a hard-edged picture (cached). size 7 is the 5x7 font, anything else Alagard (16 is its own size) */
export function inkText(s: string, col: Ink, size = 16): HTMLCanvasElement {
  const key = size + col + s, hit = texts.get(key);
  if (hit) return hit;
  if (texts.size > 700) texts.clear();
  const w = Math.max(1, textWidth(s, size) + 2), h = size <= 7 ? 7 : Math.ceil(size * 1.2), cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!; c.fillStyle = col;
  if (size <= 7) { let x = 0; for (const ch of s) { const b = glyph5x7(ch); for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (b[j * 5 + i]) c.fillRect(x + i, j, 1, 1); x += 6; } }
  else {
    c.font = FONT(size); c.textBaseline = 'alphabetic'; c.fillText(s, 0, Math.round(size * 0.86));
    const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0; c.putImageData(im, 0, 0);
  }
  if (document.fonts?.check?.(FONT(16)) !== false) texts.set(key, cv);
  return cv;
}
export interface TextOpts { size?: number; align?: 'l' | 'c' | 'r'; shade?: Ink | null; max?: number }
export class Page {
  readonly cv: HTMLCanvasElement; readonly c: C2;
  constructor(public readonly w: number, public readonly h: number, cv?: HTMLCanvasElement) { this.cv = cv ?? document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.c = this.cv.getContext('2d', { willReadFrequently: true })!; this.c.imageSmoothingEnabled = false; }
  clear(col?: Ink) { if (col) { this.c.fillStyle = col; this.c.fillRect(0, 0, this.w, this.h); } else this.c.clearRect(0, 0, this.w, this.h); }
  box(x: number, y: number, w: number, h: number, col: Ink) { this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  frame(x: number, y: number, w: number, h: number, col: Ink, cut = 0) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); this.c.fillStyle = col; this.c.fillRect(x + cut, y, w - cut * 2, 1); this.c.fillRect(x + cut, y + h - 1, w - cut * 2, 1); this.c.fillRect(x, y + cut, 1, h - cut * 2); this.c.fillRect(x + w - 1, y + cut, 1, h - cut * 2); for (let i = 1; i < cut; i++) { this.dot(x + i, y + cut - i, col); this.dot(x + w - 1 - i, y + cut - i, col); this.dot(x + i, y + h - 1 - cut + i, col); this.dot(x + w - 1 - i, y + h - 1 - cut + i, col); } }
  dot(x: number, y: number, col: Ink) { this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  line(x0: number, y0: number, x1: number, y1: number, col: Ink, dash = 0) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); this.c.fillStyle = col;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (let n = 0; n < 3000; n++) { if (!dash || n % dash < dash / 2) this.c.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  ring(x: number, y: number, r: number, col: Ink, dash = 0, a0 = 0, a1 = Math.PI * 2) { this.c.fillStyle = col; const n = Math.max(10, Math.floor(r * 6.3 * (a1 - a0) / 6.283)); for (let i = 0; i <= n; i++) { if (dash && i % dash >= dash / 2) continue; const a = a0 + (i / n) * (a1 - a0); this.c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); } }
  disc(x: number, y: number, r: number, col: Ink) { this.c.fillStyle = col; for (let j = -Math.ceil(r); j <= r; j++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - j * j))); this.c.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } }
  text(s: string, x: number, y: number, col: Ink, o: TextOpts = {}): number {
    const size = o.size ?? 16; if (o.max) s = this.cut(s, o.max, size);
    const t = inkText(s, col, size), w = t.width - 2, px = Math.round(o.align === 'c' ? x - w / 2 : o.align === 'r' ? x - w : x);
    if (o.shade) { const k = inkText(s, o.shade, size); this.c.drawImage(k, px + 1, Math.round(y) + 1); }
    this.c.drawImage(t, px, Math.round(y)); return w;
  }
  cut(s: string, max: number, size = 16) { if (textWidth(s, size) <= max) return s; while (s.length > 1 && textWidth(s + '.', size) > max) s = s.slice(0, -1); return s.trimEnd() + '.'; }
  /** wrapped lines (returns them; draws unless col is null) */
  para(s: string, x: number, y: number, w: number, col: Ink | null, o: { size?: number; lead?: number; lines?: number; from?: number } = {}): string[] {
    const size = o.size ?? 16, out: string[] = [];
    for (const p of s.split('\n')) { let l = ''; for (const wd of p.split(/\s+/)) { const t = l ? l + ' ' + wd : wd; if (l && textWidth(t, size) > w) { out.push(l); l = wd; } else l = t; } out.push(l); }
    if (col) out.slice(o.from ?? 0, (o.from ?? 0) + (o.lines ?? 99)).forEach((l, i) => this.text(l, x, y + i * (o.lead ?? size - 2), col, { size }));
    return out;
  }
  img(cv: CanvasImageSource | null, x: number, y: number, k = 1) { if (!cv) return; const w = (cv as HTMLCanvasElement).width, h = (cv as HTMLCanvasElement).height; this.c.drawImage(cv, Math.round(x), Math.round(y), Math.round(w * k), Math.round(h * k)); }
}
