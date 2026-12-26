// FLOATING TYPE (round 44): the words of every choice and prompt, drawn as pixel art, not as text with a shadow. Alagard at
// its own 16 pixels, lit from the top left, a cut edge of four pixels under it and a hard ink outline, then shown at a
// whole multiple of its pixels. floatType() gives the picture; setType() redraws one in place (a new word, a new tone).
import { FONT, textWidth } from './px';

export type Tone = 'bone' | 'gold' | 'red' | 'green' | 'dim' | 'blue';
/** highlight, face, lower face, side, side in shade, ink */
const TONES: Record<Tone, [string, string, string, string, string, string]> = {
  bone: ['#fffdf0', '#f3e6c2', '#dcc894', '#a07c42', '#5e4220', '#140d06'], gold: ['#fffbd8', '#ffd75e', '#f0a92a', '#a4661a', '#5c360c', '#170d04'], red: ['#ffe2d0', '#ff8a62', '#e2482a', '#8e2416', '#4c100a', '#160504'],
  green: ['#f4ffe0', '#b4f07e', '#6cc850', '#357a34', '#1a441e', '#06140a'], dim: ['#d8ccaa', '#b0a27c', '#8f8160', '#5c4e34', '#352b1a', '#120d07'], blue: ['#f0fbff', '#a8dcff', '#62a8e8', '#2f5f9a', '#193662', '#060e1c'],
};
const DEPTH = 3;
export function drawType(cv: HTMLCanvasElement, s: string, tone: Tone = 'bone', size = 16): HTMLCanvasElement {
  const [hi, face, low, side, dark, ink] = TONES[tone], w = textWidth(s, size) + 4, h = Math.ceil(size * 1.25) + DEPTH + 3; cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.font = FONT(size); c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.fillText(s, 2, Math.round(size * 0.9) + 1); const im = c.getImageData(0, 0, w, h), a = new Uint8Array(w * h), out = c.createImageData(w, h); for (let i = 0; i < a.length; i++) a[i] = im.data[i * 4 + 3] > 110 ? 1 : 0;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && a[y * w + x] === 1, rgb = (t: string) => [parseInt(t.slice(1, 3), 16), parseInt(t.slice(3, 5), 16), parseInt(t.slice(5, 7), 16)], C = [hi, face, low, side, dark, ink].map(rgb), mid = size * 0.62;
  const lv = new Int8Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (on(x, y)) lv[y * w + x] = !on(x, y - 1) || !on(x - 1, y) ? 0 : y > mid ? 2 : 1; else for (let d = 1; d <= DEPTH; d++) if (on(x, y - d)) { lv[y * w + x] = d === 1 ? 3 : 4; break; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let l = lv[y * w + x]; if (l < 0) { let n = false; for (let j = -1; j <= 1 && !n; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h && lv[Y * w + X] >= 0) { n = true; break; } } if (!n) continue; l = 5; } const o = (y * w + x) * 4; out.data[o] = C[l][0]; out.data[o + 1] = C[l][1]; out.data[o + 2] = C[l][2]; out.data[o + 3] = 255; }
  c.clearRect(0, 0, w, h); c.putImageData(out, 0, 0); return cv;
}
export interface FloatType { cv: HTMLCanvasElement; set(s: string, tone?: Tone): void }
/** `scale` screen pixels to each of its own */
export function floatType(s: string, tone: Tone = 'bone', scale = 2, size = 16): FloatType {
  const cv = document.createElement('canvas'); cv.className = 'ftype'; let was = '', wt = tone; const set = (t: string, n: Tone = wt) => { if (t === was && n === wt) return; was = t; wt = n; drawType(cv, t, n, size); cv.style.width = cv.width * scale + 'px'; cv.style.height = cv.height * scale + 'px'; };
  cv.style.imageRendering = 'pixelated'; cv.style.display = 'block'; cv.setAttribute('aria-hidden', 'true'); set(s); if (document.fonts && !document.fonts.check(FONT(size))) void document.fonts.load(FONT(size)).then(() => { const k = was; was = '\0'; set(k); }); return { cv, set };
}
