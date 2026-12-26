// A FULL-SCREEN PAGE OF THE INSTITUTE'S MACHINES (round 45): one canvas of page pixels over the whole window. The page is
// 640 x 360 with its middle at 0, 0 (y up, as the Blender scripts have it) and grows past its edges on wider or taller
// windows, never cut. Two screen pixels to each at 720p, three at 1080p; in between it is drawn at the next whole size and
// brought down, so its pixels stay even.
import { Page } from './px';

export class PanelView {
  readonly cv = document.createElement('canvas'); page: Page = new Page(640, 360); ox = 320; oy = 180; k = 2; private out: CanvasRenderingContext2D; private up = 2; private off = false;
  constructor(private host: HTMLElement, private PW = 640, private PH = 360) { this.cv.className = 'pview'; this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block'; host.append(this.cv); this.out = this.cv.getContext('2d')!; this.fit(); window.addEventListener('resize', this.fit); }
  private fit = () => {
    if (this.off) return; const d = Math.min(3, window.devicePixelRatio || 1), W = Math.max(1, this.host.clientWidth || innerWidth), H = Math.max(1, this.host.clientHeight || innerHeight), k = Math.min(W / this.PW, H / this.PH); this.k = k; const w = Math.ceil(W / k), h = Math.ceil(H / k); this.up = Math.max(1, Math.ceil(k * d - 0.02));
    if (this.page.w !== w || this.page.h !== h) this.page = new Page(w, h); this.ox = Math.round(w / 2); this.oy = Math.round(h / 2); this.cv.width = w * this.up; this.cv.height = h * this.up; this.cv.style.width = w * k + 'px'; this.cv.style.height = h * k + 'px'; this.cv.style.imageRendering = Math.abs(this.up - k * d) < 0.03 ? 'pixelated' : 'auto'; this.onFit?.();
  };
  onFit: (() => void) | null = null;
  /** a place on the page to page pixels from its top left */
  X(x: number) { return Math.round(this.ox + x); } Y(y: number) { return Math.round(this.oy - y); }
  /** the pointer on the page, middle at 0, 0, y up */
  at(clientX: number, clientY: number): [number, number] { const r = this.cv.getBoundingClientRect(); return [((clientX - r.left) / r.width) * this.page.w - this.ox, this.oy - ((clientY - r.top) / r.height) * this.page.h]; }
  /** what is drawn over the page at the window's own fineness (the pictures in its keys): c in screen pixels, u of them to one
   *  of the page's, ox, oy the page's middle there */
  onFine: ((c: CanvasRenderingContext2D, u: number, ox: number, oy: number) => void) | null = null;
  /** what is on the page goes to the window; dx, dy: a knock, in page pixels */
  show(dx = 0, dy = 0) { const c = this.out, u = this.up; c.imageSmoothingEnabled = false; if (dx || dy) { c.fillStyle = '#0a0b0c'; c.fillRect(0, 0, this.cv.width, this.cv.height); } c.drawImage(this.page.cv, Math.round(dx) * u, Math.round(dy) * u, this.page.w * u, this.page.h * u); this.onFine?.(c, u, (this.ox + Math.round(dx)) * u, (this.oy + Math.round(dy)) * u); }
  dispose() { this.off = true; window.removeEventListener('resize', this.fit); this.cv.remove(); }
}
