// THE PIXEL FINISH (round 34): a 3D render of an achievement model (studio.ts) turned into hand-made-looking pixel
// art in the game's palette. The render (256 px, antialiased) is reduced to 128 px, its silhouette cut hard,
// quantised to the game's ramps (src/ui/hiPixel.ts GUN / AMB / GRN / RED / CYN and a few more) through an ordered
// dither, ringed with a 1 px dark outline and lit along its top-left edge, then set on its category's field: a dark
// ground, a banded glow and the category's emblem shape in it. Upscaled 2x nearest to Steam's 256 x 256.
// The locked twin is the same art, desaturated, darkened and frosted over from the edges in.
import type { AchCat } from '../../platform/achievementDefs';
import { GUN, AMB, GRN, RED, CYN } from '../../ui/hiPixel';

type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lum = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x: number, y: number) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

const EXTRA = {
  wood: [0x2a1608, 0x4e2c14, 0x7a4a24, 0xa8743e, 0xd0a068, 0xf2d8b0],
  pink: [0x3a1420, 0x6e2a3a, 0xa84a5a, 0xd8828a, 0xf8c0c0],
  paper: [0xc8bc9c, 0xe8e0c8, 0xfffaf0],
  violet: [0x2a1446, 0x4a2a7a, 0x7a4ab8, 0xb08ae8],
  copper: [0x5a2a10, 0x9a4a20, 0xd07a40, 0xf0b080],
  wine: [0x2a0610, 0x5a1020, 0x8a1a2e, 0xb83a4e],
  dusk: [0x4a3238, 0x7a5a62, 0xa8848c, 0xd0aab0, 0xf0d0d4],
  moss: [0x1e2a14, 0x3a4a24, 0x5e6e3a, 0x8a9a5a],
};
const PAL: RGB[] = [...GUN, ...AMB, ...GRN, ...RED, ...CYN, ...Object.values(EXTRA).flat(), 0xffffff].map(hex);
const near = new Map<number, RGB>();
function nearest(c: RGB, pal = PAL): RGB {
  const r = Math.max(0, Math.min(255, c[0])), g = Math.max(0, Math.min(255, c[1])), b = Math.max(0, Math.min(255, c[2]));
  const key = pal === PAL ? ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2) : -1;
  if (key >= 0) { const hit = near.get(key); if (hit) return hit; }
  let best = pal[0], bd = 1e9;
  for (const p of pal) { const dr = p[0] - r, dg = p[1] - g, db = p[2] - b; const d = dr * dr * 3 + dg * dg * 4 + db * db * 2 + Math.abs(lum(p) - (r * 0.3 + g * 0.59 + b * 0.11)) * 40; if (d < bd) { bd = d; best = p; } }
  if (key >= 0) near.set(key, best);
  return best;
}

export type Emblem = 'cog' | 'hex' | 'ring' | 'diamond' | 'shield' | 'oct' | 'star' | 'nut' | 'burst' | 'tri';
export interface CatLook { base: number; glow: number; rim: number; emblem: Emblem }
/** each category's field: the ground, the glow, the rim light the model is shot in, the emblem in the glow */
export const CAT_LOOK: Record<AchCat, CatLook> = {
  first: { base: 0x0c0e08, glow: 0xa8c060, rim: 0xffe2a8, emblem: 'burst' },
  unit: { base: 0x120706, glow: 0xc8462a, rim: 0xffa080, emblem: 'shield' },
  inhab: { base: 0x051008, glow: 0x34a858, rim: 0xb8ffc8, emblem: 'hex' },
  lab: { base: 0x100e06, glow: 0xd0a030, rim: 0xfff0b0, emblem: 'oct' },
  field: { base: 0x050e12, glow: 0x3a9ab8, rim: 0xb0e8ff, emblem: 'star' },
  press: { base: 0x100c05, glow: 0xc0943a, rim: 0xffd890, emblem: 'nut' },
  craft: { base: 0x100905, glow: 0xc8743a, rim: 0xffd8a8, emblem: 'cog' },
  hotel: { base: 0x10050c, glow: 0xa83a58, rim: 0xffc0c8, emblem: 'diamond' },
  gate: { base: 0x050b12, glow: 0x3a84d0, rim: 0x9ae8ff, emblem: 'ring' },
  secret: { base: 0x09090b, glow: 0x82283a, rim: 0xffb0a0, emblem: 'tri' },
};

const N = 128, CX = 64, CY = 63;
function emblemMask(e: Emblem): Uint8Array {
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const c = cv.getContext('2d')!;
  c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 7; c.lineJoin = 'miter';
  const poly = (n: number, r: number, ph: number, sx = 1, sy = 1) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = ph + (i / n) * Math.PI * 2; const x = CX + Math.cos(a) * r * sx, y = CY + Math.sin(a) * r * sy; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); };
  if (e === 'ring') { c.beginPath(); c.arc(CX, CY, 50, 0, Math.PI * 2); c.stroke(); c.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.moveTo(CX + Math.cos(a) * 42, CY + Math.sin(a) * 42); c.lineTo(CX + Math.cos(a) * 60, CY + Math.sin(a) * 60); c.stroke(); } }
  if (e === 'cog') { c.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = i % 4 < 2 ? 58 : 48; const x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.lineWidth = 5; c.stroke(); c.beginPath(); c.arc(CX, CY, 24, 0, Math.PI * 2); c.stroke(); }
  if (e === 'hex') { poly(6, 54, -Math.PI / 2); c.stroke(); c.lineWidth = 3; poly(6, 42, -Math.PI / 2); c.stroke(); }
  if (e === 'oct') { poly(8, 54, Math.PI / 8); c.stroke(); c.lineWidth = 3; poly(8, 43, Math.PI / 8); c.stroke(); }
  if (e === 'nut') { poly(6, 55, 0); c.stroke(); c.beginPath(); c.arc(CX, CY, 28, 0, Math.PI * 2); c.stroke(); }
  if (e === 'diamond') { poly(4, 58, -Math.PI / 2, 0.82, 1); c.stroke(); c.lineWidth = 3; poly(4, 46, -Math.PI / 2, 0.82, 1); c.stroke(); }
  if (e === 'tri') { poly(3, 58, -Math.PI / 2); c.stroke(); }
  if (e === 'star') { c.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI * 2, r = i % 2 ? 26 : i % 4 ? 46 : 60; const x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.lineWidth = 5; c.stroke(); }
  if (e === 'burst') { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 50 : 62, w = 0.09; c.beginPath(); c.moveTo(CX + Math.cos(a - w) * 30, CY + Math.sin(a - w) * 30); c.lineTo(CX + Math.cos(a) * r, CY + Math.sin(a) * r); c.lineTo(CX + Math.cos(a + w) * 30, CY + Math.sin(a + w) * 30); c.closePath(); c.fill(); } }
  if (e === 'shield') { c.beginPath(); c.moveTo(CX, 10); c.lineTo(CX + 46, 22); c.lineTo(CX + 42, 70); c.quadraticCurveTo(CX + 34, 102, CX, 118); c.quadraticCurveTo(CX - 34, 102, CX - 42, 70); c.lineTo(CX - 46, 22); c.closePath(); c.stroke(); }
  const d = c.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  return m;
}

/** the category's field: a dark ground, a banded glow in the middle, the emblem standing in it */
function field(cat: AchCat): RGB[] {
  const L = CAT_LOOK[cat], base = hex(L.base), glow = hex(L.glow);
  const ramp = [0, 0.1, 0.2, 0.32, 0.45, 0.58, 0.7].map((t) => nearest(mix(base, glow, t)));
  ramp[0] = base;
  const em = emblemMask(L.emblem), out: RGB[] = new Array(N * N);
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && em[y * N + x] === 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - CX, (y - CY) * 1.05) / 66;
    const g = Math.max(0, 1.02 - d);
    let v = g * g * 4.6;
    if (on(x, y)) v += 1.1 + (!on(x - 1, y) || !on(x, y - 1) ? 0.9 : !on(x + 1, y) || !on(x, y + 1) ? -0.7 : 0);
    const k = Math.max(0, Math.min(ramp.length - 1, Math.floor(v + bay(x, y) * 0.9 - 0.2)));
    out[y * N + x] = ramp[k];
  }
  return out;
}

const INK: RGB = [7, 6, 10], LIGHT: RGB = [255, 244, 216];
/** the finish: src is the 256 px render (straight RGBA); returns the 128 px art (achieved) and its locked twin */
export function finish(src: ImageData, cat: AchCat): { art: RGB[]; locked: RGB[] } {
  const S = src.width, k = S / N, D = src.data;
  const col: RGB[] = new Array(N * N), alpha = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const o = ((y * k + j) * S + x * k + i) * 4, w = D[o + 3] / 255; r += D[o] * w; g += D[o + 1] * w; b += D[o + 2] * w; a += w; }
    alpha[y * N + x] = a / (k * k);
    col[y * N + x] = a > 0 ? [r / a, g / a, b / a] : [0, 0, 0];
  }
  const bg = field(cat);
  const inn = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) inn[i] = alpha[i] >= 0.22 ? 1 : 0;
  const isIn = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && inn[y * N + x] === 1;
  const art: RGB[] = bg.slice();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (!inn[i]) continue;
    const a = alpha[i], c = a >= 0.85 ? col[i] : mix(bg[i], col[i], a);
    const o = (bay(x, y) - 0.5) * 30;
    art[i] = nearest([c[0] + o, c[1] + o, c[2] + o]);
  }
  // the lit edge (top and left, where the key comes from) and a dark selective outline round the silhouette
  const lit: RGB[] = art.slice();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (inn[i]) {
      if (!isIn(x - 1, y) || !isIn(x, y - 1)) lit[i] = nearest(mix(art[i], LIGHT, lum(art[i]) > 70 ? 0.42 : 0.22));
      continue;
    }
    const nb = isIn(x, y + 1) ? i + N : isIn(x + 1, y) ? i + 1 : isIn(x - 1, y) ? i - 1 : isIn(x, y - 1) ? i - N : -1;
    if (nb >= 0) lit[i] = mix(art[nb], INK, 0.86);
  }
  return { art: lit, locked: lock(lit) };
}

// ---------------------------------------------------------------- the locked twin: grey, dark, frosted
const COLD: RGB[] = [0x07080a, 0x101418, 0x1a2026, 0x262e36, 0x343e48, 0x46525e, 0x5c6a76, 0x7a8894].map(hex);
const FROST: RGB = [170, 190, 206], ICE: RGB = [214, 230, 240];
function vnoise(x: number, y: number, s: number) {
  const h = (i: number, j: number) => { let q = (i * 374761393 + j * 668265263 + s * 1442695) | 0; q = (q ^ (q >>> 13)) * 1274126177; return (((q ^ (q >>> 16)) >>> 0) % 1000) / 1000; };
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function lock(art: RGB[]): RGB[] {
  const out: RGB[] = new Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, v = lum(art[i]) * 0.5 + 8;
    let c = nearest([v * 0.92 + (bay(x, y) - 0.5) * 14, v * 0.98 + (bay(x, y) - 0.5) * 14, v * 1.08 + (bay(x, y) - 0.5) * 14], COLD);
    const e = Math.pow(Math.max(Math.abs(x - CX), Math.abs(y - CY)) / 64, 4);
    const n = vnoise(x / 10, y / 10, 3) * 0.65 + vnoise(x / 4, y / 4, 9) * 0.35;
    const f = Math.max(0, Math.min(0.75, e * 1.1 + (n - 0.5) * 0.5 - 0.12));
    if (bay(x, y) < f) c = mix(c, FROST, 0.4);
    out[i] = c;
  }
  // frost crystals growing in from the edges
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const plot = (x: number, y: number, t: number) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= N || y >= N) return; const i = y * N + x; out[i] = mix(out[i], ICE, t); };
  const grow = (x: number, y: number, a: number, len: number, depth: number) => {
    for (let k = 0; k < len; k++) { x += Math.cos(a); y += Math.sin(a); plot(x, y, 0.55 - (k / len) * 0.3); if (depth > 0 && k % 6 === 5) grow(x, y, a + (k % 12 === 5 ? 0.8 : -0.8), len * 0.3, depth - 1); }
  };
  for (let i = 0; i < 6; i++) {
    const side = i % 4, t = 8 + rnd() * 112;
    const [x, y, a] = side === 0 ? [t, 0, Math.PI / 2] : side === 1 ? [N - 1, t, Math.PI] : side === 2 ? [t, N - 1, -Math.PI / 2] : [0, t, 0];
    grow(x, y, a + (rnd() - 0.5) * 0.9, 8 + rnd() * 10, 1);
  }
  return out;
}

/** 128 px art to a 256 px PNG data URL, nearest-neighbour */
export function toPng(px: RGB[]): string {
  const a = document.createElement('canvas'); a.width = N; a.height = N;
  const c = a.getContext('2d')!, img = c.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const p = px[i]; img.data[i * 4] = p[0]; img.data[i * 4 + 1] = p[1]; img.data[i * 4 + 2] = p[2]; img.data[i * 4 + 3] = 255; }
  c.putImageData(img, 0, 0);
  const b = document.createElement('canvas'); b.width = N * 2; b.height = N * 2;
  const bc = b.getContext('2d')!;
  bc.imageSmoothingEnabled = false;
  bc.drawImage(a, 0, 0, N * 2, N * 2);
  return b.toDataURL('image/png');
}
