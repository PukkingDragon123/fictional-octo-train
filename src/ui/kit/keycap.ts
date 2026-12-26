// A KEY TO PRESS (round 44): the caps the prompts float over things with. A bone key seen from above, modelled in Blender
// (tools/blender/ui/keys.py) in four widths, up and pressed, with its letter printed in the 5x7 dot font. Two true sizes.
//   const k = keycap('E', 36);  host.append(k.cv);  k.down(true)
import META from '../../../public/art/icons/keys.json';
import { UI_ICONS } from './uiManifest';
import { inkText } from './px';

const W = META.w as unknown as Record<string, number[]>, sheets = new Map<number, HTMLImageElement>();
function sheet(s: number, then: () => void): HTMLImageElement {
  let im = sheets.get(s); if (!im) { im = new Image(); im.src = `${import.meta.env.BASE_URL}art/icons/k${s}.png?v=${UI_ICONS['k' + s] ?? ''}`; sheets.set(s, im); }
  if (!im.complete || !im.naturalWidth) im.addEventListener('load', then, { once: true }); return im;
}
/** arrows and the pad's own buttons that have no letter */
const SAY: Record<string, string> = { ArrowUp: '^', ArrowDown: 'v', ArrowLeft: '<', ArrowRight: '>', Control: 'CTRL', Escape: 'ESC' };
export interface KeyCap { cv: HTMLCanvasElement; down(on: boolean): void; set(label: string): void }
export function keycap(label: string, size: 24 | 36 = 36): KeyCap {
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.className = 'kcap'; cv.style.imageRendering = 'pixelated'; cv.setAttribute('aria-hidden', 'true'); let say = '', dn = false;
  const draw = () => {
    const t = inkText(say, '#33240f', 7), k = size === 36 && say.length <= 4 ? 2 : 1, tw = (say.length * 6 - 1) * k, row = W[size].findIndex((w) => w - (size === 36 ? 15 : 10) >= tw), r = row < 0 ? W[size].length - 1 : row, w = W[size][r], h = size + 4;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const im = sheet(size, draw); c.imageSmoothingEnabled = false; c.clearRect(0, 0, w, h); if (!im.complete || !im.naturalWidth) return;
    c.drawImage(im, 0, (r * 2 + (dn ? 1 : 0)) * h, w, h, 0, 0, w, h); const x = Math.round((w - tw) / 2), y = Math.round(h * (dn ? 0.45 : 0.37) - 3.5 * k); c.globalAlpha = 0.55; c.drawImage(inkText(say, '#fffdf0', 7), 0, 0, t.width - 2, 7, x, y + k, tw, 7 * k); c.globalAlpha = 1; c.drawImage(t, 0, 0, t.width - 2, 7, x, y, tw, 7 * k);
  };
  const set = (l: string) => { const s = SAY[l] ?? l.toUpperCase(); if (s === say) return; say = s; draw(); }; set(label);
  return { cv, set, down: (on) => { if (on !== dn) { dn = on; draw(); } } };
}
