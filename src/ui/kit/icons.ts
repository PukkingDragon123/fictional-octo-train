// THE UI'S ICONS (round 44): small objects modelled and rendered in Blender (tools/blender/ui/icons.py) at four true sizes,
// already brought down to hard pixels with their outline and rim: this only draws them, whole pixels, never resized.
//   icon(kind, size)        -> a still canvas (filled in as soon as the sheet is there)
//   iconFrame(...)          -> one frame of the turntable into any 2D context (pages, tubes, maps)
//   spinIcon(kind, size)    -> an animated canvas: rocks while idle, turns right round while hot
import ROWS from '../../../public/art/icons/icons.json';
import { UI_ICONS } from './uiManifest';
import { motion } from './feel';

const ICON_FRAMES = ROWS.frames;
const SIZES = ROWS.sizes as number[], ROW = new Map(ROWS.names.map((n, i) => [n, i]));
/** the ones that also exist as light, for a tube (g<size>.png) */
const LIT = new Map(((ROWS as { glow?: string[] }).glow ?? []).map((n, i) => [n, i])), LSZ = [20, 32, 48];
/** names other code uses for the same object */
const ALIAS: Record<string, string> = { eye: 'crt', tree: 'lattice', wrist: 'crt', speech: 'phone', gear: 'psettings', letter: 'pmail' };
/** pictures large enough for a page's own keys at three pixels to one (t108.png) */
const BIG = new Map(((ROWS as { big?: string[] }).big ?? []).map((n, i) => [n, i]));
const sheets = new Map<string, HTMLImageElement>(), waiting = new Map<string, (() => void)[]>();
export const hasIcon = (k: string) => ROW.has(ALIAS[k] ?? k);
function sheet(n: number, set = 'i'): HTMLImageElement {
  const s = set + n; let im = sheets.get(s);
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = `${import.meta.env.BASE_URL}art/icons/${s}.png?v=${UI_ICONS[s] ?? ''}`; sheets.set(s, im); const w: (() => void)[] = []; waiting.set(s, w); im.addEventListener('load', () => { waiting.delete(s); for (const f of w) f(); }); }
  return im;
}
const ready = (n: number, fn: () => void, set = 'i') => { const im = sheet(n, set); if (im.complete && im.naturalWidth) fn(); else waiting.get(set + n)?.push(fn); };
/** load the sheets early (the boot, the title) */
export function warmIcons(): Promise<unknown> { return Promise.all([...SIZES.map((s) => new Promise<void>((r) => ready(s, r))), ...(BIG.size ? [new Promise<void>((r) => ready(108, r, 't'))] : []), ...(LIT.size ? LSZ.map((s) => new Promise<void>((r) => ready(s, r, 'g'))) : [])]); }
/** the true size nearest a wanted one, never larger than it unless it is the smallest */
export function iconSize(want: number): number { let b = SIZES[0]; for (const s of SIZES) if (s <= want + 3) b = s; return b; }
/** the turn of an icon under the finger: from side to side, never edge on (the frames icons.py renders: -1 to 2) */
export const iconTurn = (t: number) => Math.round(0.5 + Math.sin(t * 5.5) * 1.45);
/** one frame of the turntable (0..ICON_FRAMES) with its cell's top left at x, y; false while the sheet is loading.
 *  `light`: as a tube shows it, where there is such a picture */
export function iconFrame(c: CanvasRenderingContext2D, kind: string, size: number, x: number, y: number, frame = 0, light = false): boolean {
  const s = iconSize(size), k = ALIAS[kind] ?? kind, g = light && s <= 48 && LIT.has(k), im = sheet(s, g ? 'g' : 'i'), row = g ? LIT.get(k) : ROW.get(k), w = s + 4;
  if (row === undefined || !im.complete || !im.naturalWidth) return false;
  const f = ((Math.round(frame) % ICON_FRAMES) + ICON_FRAMES) % ICON_FRAMES, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  c.drawImage(im, f * w, row * w, w, w, Math.round(x), Math.round(y), w, w); c.imageSmoothingEnabled = sm; return true;
}
/** the large picture in the middle of x, y at the fineness wanted: 108 where there is one, else 72 or 48, whole pixels */
export function iconBig(c: CanvasRenderingContext2D, kind: string, want: number, x: number, y: number, frame = 0) {
  const k = ALIAS[kind] ?? kind, row = BIG.get(k); if (want < 100 || row === undefined) { const s = iconSize(want) + 4; iconFrame(c, kind, want, x - s / 2, y - s / 2, frame); return; }
  const im = sheet(108, 't'), w = 112; if (!im.complete || !im.naturalWidth) return; const f = ((Math.round(frame) % ICON_FRAMES) + ICON_FRAMES) % ICON_FRAMES; c.drawImage(im, f * w, row * w, w, w, Math.round(x - w / 2), Math.round(y - w / 2), w, w);
}
const canvasFor = (size: number, cls: string) => { const w = iconSize(size) + 4, cv = document.createElement('canvas'); cv.width = cv.height = w; cv.className = cls; cv.style.width = cv.style.height = w + 'px'; cv.style.imageRendering = 'pixelated'; return cv; };
/** a still icon in its own canvas */
export function icon(kind: string, size = 32, cls = 'uic'): HTMLCanvasElement {
  const cv = canvasFor(size, cls); ready(iconSize(size), () => { const c = cv.getContext('2d')!; c.clearRect(0, 0, cv.width, cv.height); iconFrame(c, kind, size, 0, 0); }); return cv;
}
const painted = new Map<string, HTMLCanvasElement>();
/** a cached still for drawing with (null until the sheet has loaded) */
export function iconCv(kind: string, size: number): HTMLCanvasElement | null {
  const k = kind + iconSize(size), hit = painted.get(k); if (hit) return hit;
  const im = sheet(iconSize(size)); if (!hasIcon(kind) || !im.complete || !im.naturalWidth) return null;
  const cv = canvasFor(size, ''); iconFrame(cv.getContext('2d')!, kind, size, 0, 0); painted.set(k, cv); return cv;
}

export interface SpinIcon { cv: HTMLCanvasElement; hot(on: boolean): void }
interface Spin { cv: HTMLCanvasElement; c: CanvasRenderingContext2D; kind: string; size: number; a: number; t: number; hot: boolean; cur: number; gone: number }
const live = new Set<Spin>(); let raf = 0, last = 0;
function loop(now: number) {
  raf = 0; const dt = Math.min(0.1, (now - last) / 1000 || 0), F = ICON_FRAMES, m = motion(); last = now;
  for (const s of live) {
    if (!s.cv.isConnected) { if (++s.gone > 300) live.delete(s); continue; }
    s.gone = 0; s.t += dt;
    { const on = s.hot && m > 0.2, goal = on ? 0.5 + Math.sin(s.t * 5.5) * 1.45 : Math.sin(s.t * 0.8) * 1.15 * m, r = ((s.a + F / 2) % F + F) % F - F / 2; s.a = r + (goal - r) * Math.min(1, dt * (on ? 14 : 5)); }
    const f = ((Math.round(s.a) % F) + F) % F; if (f === s.cur) continue;
    s.c.clearRect(0, 0, s.cv.width, s.cv.height); if (iconFrame(s.c, s.kind, s.size, 0, 0, f)) s.cur = f;
  }
  if (live.size) raf = requestAnimationFrame(loop);
}
/** an icon on its turntable */
export function spinIcon(kind: string, size = 48, cls = 'uic'): SpinIcon {
  const cv = canvasFor(size, cls), s: Spin = { cv, c: cv.getContext('2d')!, kind, size, a: 0, t: Math.random() * 9, hot: false, cur: -1, gone: 0 };
  ready(iconSize(size), () => { iconFrame(s.c, kind, size, 0, 0); });
  live.add(s); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  return { cv, hot: (on) => { s.hot = on; live.add(s); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } } };
}
