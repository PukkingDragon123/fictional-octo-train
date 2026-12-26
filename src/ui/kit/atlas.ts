// DRAWN FROM BLENDER (round 45): a sheet of panels, plates and moving parts rendered by tools/blender/ui/platekit.py at
// one page pixel to the unit, already hard-edged and outlined (docs/style/ui-style.png). Each picture knows its anchor, so
// `draw` puts it where the model stood; coordinates are the page's own (whole pixels, y down).
import { UI_ART } from './uiManifest';

type Rect = [x: number, y: number, w: number, h: number, frames: number, ax: number, ay: number];
export class Atlas {
  readonly img = new Image(); readonly ready: Promise<void>; private lit: HTMLCanvasElement | null = null;
  constructor(name: string, private at: Record<string, number[]>) {
    this.img.decoding = 'async'; this.img.src = `${import.meta.env.BASE_URL}art/ui/${name}.png?v=${UI_ART[name] ?? ''}`;
    this.ready = new Promise((ok, no) => { this.img.onload = () => ok(); this.img.onerror = () => no(new Error('art/ui/' + name)); });
  }
  has(k: string) { return k in this.at; }
  size(k: string): [number, number] { const r = this.at[k]; return r ? [r[2], r[3]] : [0, 0]; }
  frames(k: string) { return this.at[k]?.[4] ?? 1; }
  /** a picture with its anchor at x, y; `lit` adds that much of its own light again (a thing under the pointer) */
  draw(c: CanvasRenderingContext2D, k: string, x: number, y: number, f = 0, lit = 0) {
    const r = this.at[k] as Rect | undefined; if (!r) return; const n = r[4], i = Math.max(0, Math.min(n - 1, Math.round(f))), X = Math.round(x - r[5]), Y = Math.round(y - r[6]); c.drawImage(this.img, r[0] + i * r[2], r[1], r[2], r[3], X, Y, r[2], r[3]);
    if (lit > 0.01) { const op = c.globalCompositeOperation, a = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = lit; c.drawImage(this.lighter(), r[0] + i * r[2], r[1], r[2], r[3], X, Y, r[2], r[3]); c.globalCompositeOperation = op; c.globalAlpha = a; }
  }
  /** the sheet without its shadows, for adding light */
  private lighter(): HTMLCanvasElement {
    if (this.lit) return this.lit; const cv = document.createElement('canvas'); cv.width = this.img.naturalWidth; cv.height = this.img.naturalHeight; const c = cv.getContext('2d')!; c.drawImage(this.img, 0, 0); return (this.lit = cv);
  }
}
const open = new Map<string, Atlas>();
/** one sheet, loaded once */
export function atlas(name: string, at: Record<string, number[]>): Atlas { let a = open.get(name); if (!a) open.set(name, (a = new Atlas(name, at))); return a; }
