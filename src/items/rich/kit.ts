// THE RICH ITEM KIT (round 38): what the rebuilt item models are made of.
//   Kit                 a list of parts (any three.js geometry + a look) under a transform stack, baked into the
//                       game's own ModelBuilder: the pixel atlas, the baked face shading, the close-up surfaces
//   looks               the materials: brushed and polished metal, enamel, plastic, knurled rubber, wood grain,
//                       cardboard, paper, gauze, woven tape, crinkled foil, glass, bone, marbled meat, and printed
//                       labels (their own uvs); each part carries its close-up surface class (src/items/itemLook.ts)
//   shapes              lathe / cyl / rbox / torus / tube / slab (bevelled extrusion), and the made shapes: a flow-wrap
//                       pillow with crimped ends, a sealed cushion pouch, a ring with radial uvs, a spiral disc
//   rtex                a texture painted in base pixels at any resolution: the atlas copy at 1x, the close-up at 2x
// Every material is near white and takes its colour from the part's tint, so one painted texture serves every
// colour of steel, plastic or paint; labels and meat carry their own colours.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import type { ModelBuilder } from '../../gfx/modelBuilder';

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;

// ---------------------------------------------------------------- surfaces (src/items/itemLook.ts SURF_NAMES)
export const S = { matte: 0, steel: 1, paint: 2, plastic: 3, rubber: 4, cloth: 5, leather: 6, paper: 7, wood: 8, glass: 9, wet: 10, organic: 11, ceramic: 12, glow: 13, rust: 14, liquid: 15 } as const;

export interface Look { tex: string; color?: number; surf: number; emissive?: number; uv?: 'box' | 'own'; scale?: number; offset?: [number, number]; flat?: boolean }

// ---------------------------------------------------------------- painting
const hash2 = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const hash = hash2;
const sm = (t: number) => t * t * (3 - 2 * t);
const wrapI = (a: number, p: number) => (p > 0 ? ((a % p) + p) % p : a);
/** value noise on a lattice of cx by cy base pixels, wrapping every px by py cells (0 = no wrap) */
function vnoise(x: number, y: number, cx: number, cy: number, px: number, py: number, s: number) {
  const X = x / cx, Y = y / cy, xi = Math.floor(X), yi = Math.floor(Y), fx = sm(X - xi), fy = sm(Y - yi);
  const a = hash2(wrapI(xi, px), wrapI(yi, py), s), b = hash2(wrapI(xi + 1, px), wrapI(yi, py), s);
  const c = hash2(wrapI(xi, px), wrapI(yi + 1, py), s), d = hash2(wrapI(xi + 1, px), wrapI(yi + 1, py), s);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
const hexRGB = (c: number): [number, number, number] => [((c >>> 16) & 255) / 255, ((c >>> 8) & 255) / 255, (c & 255) / 255];
export const mixC = (a: number, b: number, t: number) => {
  const A = hexRGB(a), B = hexRGB(b);
  return (Math.round((A[0] + (B[0] - A[0]) * t) * 255) << 16) | (Math.round((A[1] + (B[1] - A[1]) * t) * 255) << 8) | Math.round((A[2] + (B[2] - A[2]) * t) * 255);
};
export const scaleC = (c: number, f: number) => { const A = hexRGB(c); return (Math.min(255, Math.round(A[0] * f * 255)) << 16) | (Math.min(255, Math.round(A[1] * f * 255)) << 8) | Math.min(255, Math.round(A[2] * f * 255)); };

// a 3x5 pixel font for the numerals and the few letters a label needs
const GLYPH: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001001010010', '8': '111101111101111', '9': '111101111001111',
  '+': '000010111010000', '-': '000000111000000', '.': '000000000000010', 'M': '101111111101101', 'G': '111100101101111',
  'L': '100100100100111', 'm': '000000111111101', 'A': '010101111101101', 'X': '101101010101101', 'V': '101101101101010',
};

/**
 * A texture painted in base pixels (0..W by 0..H, y down) at s device pixels per base pixel, so the atlas copy
 * (s = 1) and the close-up copy (s = 2) are the same drawing; every shape is tested at pixel centres.
 */
export class Pt {
  readonly w: number; readonly h: number; readonly W: number; readonly H: number;
  readonly c: Float32Array;
  constructor(W: number, H: number, readonly s: number, readonly wrap: boolean) {
    this.W = W; this.H = H; this.w = Math.round(W * s); this.h = Math.round(H * s);
    this.c = new Float32Array(this.w * this.h * 3);
  }
  /** every pixel with its base-pixel centre */
  each(fn: (x: number, y: number, i: number) => void) {
    const s = this.s;
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) fn((i + 0.5) / s, (j + 0.5) / s, (j * this.w + i) * 3);
  }
  fill(c: number) { const [r, g, b] = hexRGB(c); for (let i = 0; i < this.c.length; i += 3) { this.c[i] = r; this.c[i + 1] = g; this.c[i + 2] = b; } return this; }
  /** grey value fill from a function of base coords */
  grey(fn: (x: number, y: number) => number) { this.each((x, y, i) => { const v = fn(x, y); this.c[i] = this.c[i + 1] = this.c[i + 2] = v; }); return this; }
  /** colour from a function of base coords (hex), blended by its alpha */
  paint(fn: (x: number, y: number) => number | null, a = 1) {
    this.each((x, y, i) => { const c = fn(x, y); if (c !== null) this.mix(i, c, a); });
    return this;
  }
  /** multiply by a function of base coords */
  mul(fn: (x: number, y: number) => number) { this.each((x, y, i) => { const f = fn(x, y); this.c[i] *= f; this.c[i + 1] *= f; this.c[i + 2] *= f; }); return this; }
  private mix(i: number, c: number, a: number) {
    const [r, g, b] = hexRGB(c);
    this.c[i] += (r - this.c[i]) * a; this.c[i + 1] += (g - this.c[i + 1]) * a; this.c[i + 2] += (b - this.c[i + 2]) * a;
  }
  /** a shape: inside(x, y) in base coords, tested only over its box */
  shape(x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, c: number, a = 1) {
    const s = this.s;
    const i0 = Math.max(0, Math.floor(x0 * s)), i1 = Math.min(this.w - 1, Math.ceil(x1 * s));
    const j0 = Math.max(0, Math.floor(y0 * s)), j1 = Math.min(this.h - 1, Math.ceil(y1 * s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + 0.5) / s, y = (j + 0.5) / s;
      if (inside(x, y)) this.mix((j * this.w + i) * 3, c, a);
    }
    return this;
  }
  rect(x: number, y: number, w: number, h: number, c: number, a = 1) { return this.shape(x, y, x + w, y + h, (px, py) => px >= x && px < x + w && py >= y && py < y + h, c, a); }
  ell(cx: number, cy: number, rx: number, ry: number, c: number, a = 1) {
    return this.shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c, a);
  }
  ring(cx: number, cy: number, r0: number, r1: number, c: number, a = 1) {
    return this.shape(cx - r1, cy - r1, cx + r1, cy + r1, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d >= r0 && d <= r1; }, c, a);
  }
  line(x0: number, y0: number, x1: number, y1: number, wd: number, c: number, a = 1) {
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9, r = wd / 2;
    return this.shape(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L2));
      return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= r;
    }, c, a);
  }
  poly(pts: [number, number][], c: number, a = 1) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return this.shape(x0, y0, x1, y1, (x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }, c, a);
  }
  /** numerals and a few capitals from the 3x5 font, u px per font pixel */
  text(str: string, x: number, y: number, u: number, c: number, a = 1) {
    let cx = x;
    for (const ch of str) {
      const g = GLYPH[ch];
      if (g) for (let k = 0; k < 15; k++) if (g[k] === '1') this.rect(cx + (k % 3) * u, y + Math.floor(k / 3) * u, u, u, c, a);
      cx += 4 * u;
    }
    return this;
  }
  /** rows of "words" that read as small print without being any */
  print(x: number, y: number, w: number, rows: number, pitch: number, th: number, c: number, seed: number, a = 1) {
    for (let r = 0; r < rows; r++) {
      let cx = x;
      const end = x + w * (r === rows - 1 ? 0.55 : 1);
      let k = 0;
      while (cx < end) {
        const len = 1.5 + hash2(r, k++, seed) * 5;
        this.rect(cx, y + r * pitch, Math.min(len, end - cx), th, c, a);
        cx += len + 1.2;
      }
    }
    return this;
  }
  /** a barcode */
  barcode(x: number, y: number, w: number, h: number, seed: number) {
    this.rect(x - 1, y - 1, w + 2, h + 2, 0xf4f2ea);
    let cx = x, k = 0;
    while (cx < x + w) { const bw = 0.5 + Math.floor(hash2(k, 1, seed) * 3) * 0.5; if (k % 2 === 0) this.rect(cx, y, bw, h, 0x18181a); cx += bw; k++; }
    return this;
  }
  /** tileable value noise, fractal: cell in base px (wraps the texture when this.wrap) */
  n(x: number, y: number, cell: number, seed = 1, oct = 1, cy = cell) {
    let v = 0, amp = 1, tot = 0, c = cell, d = cy;
    for (let o = 0; o < oct; o++) {
      const px = this.wrap ? Math.max(1, Math.round(this.W / c)) : 0, py = this.wrap ? Math.max(1, Math.round(this.H / d)) : 0;
      v += vnoise(x, y, this.wrap ? this.W / px : c, this.wrap ? this.H / py : d, px, py, seed + o * 31) * amp;
      tot += amp; amp *= 0.5; c /= 2; d /= 2;
    }
    return v / tot;
  }
  bytes(): Uint8ClampedArray {
    const out = new Uint8ClampedArray(this.w * this.h * 4);
    for (let i = 0, j = 0; i < this.c.length; i += 3, j += 4) {
      out[j] = this.c[i] * 255; out[j + 1] = this.c[i + 1] * 255; out[j + 2] = this.c[i + 2] * 255; out[j + 3] = 255;
    }
    return out;
  }
}

interface RTex { name: string; W: number; H: number; draw: (p: Pt) => void; mw?: number; mh?: number; wrap: boolean }
const TEXQ: RTex[] = [];
const SEEN = new Set<string>();
let live = false;
function register(t: RTex) {
  const A = atlas();
  A.add(t.name, t.W, t.H, (pc) => {
    try { const p = new Pt(t.W, t.H, 1, t.wrap); t.draw(p); pc.data.set(p.bytes()); } catch (e) { console.error('rich texture failed', t.name, e); pc.fill(0xff00ff); }
  }, t.mw, t.mh);
  // the close-up copy is the same drawing at twice the pixels (not an upscale)
  A.hdSource(t.name, (w, h) => { const p = new Pt(t.W, t.H, w / t.W, t.wrap); t.draw(p); return p.w === w && p.h === h ? new Uint8Array(p.bytes().buffer) : null; }, 2);
}
/**
 * A texture for the rich models. W x H base pixels; mw x mh metres when it tiles across a part (box uvs);
 * labels leave them out and are fitted with the part's own uvs.
 */
export function rtex(name: string, W: number, H: number, draw: (p: Pt) => void, mw?: number, mh?: number): string {
  if (SEEN.has(name)) return name;
  SEEN.add(name);
  const t = { name, W, H, draw, mw, mh, wrap: mw !== undefined };
  TEXQ.push(t);
  if (live) register(t);
  return name;
}
addTextureModule(() => { live = true; for (const t of TEXQ) register(t); });

// ---------------------------------------------------------------- the materials
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const T = {
  // brushed metal: long streaks, a few hairline scratches
  brushed: rtex('rk_brushed', 64, 64, (p) => p.grey((x, y) => {
    let v = 0.8 + 0.12 * p.n(x, y, 32, 3, 2, 1.5) + 0.05 * p.n(x, y, 8, 5, 1, 0.75);
    const sc = hash2(Math.floor(y), Math.floor(x / 18), 9);
    if (sc > 0.985) v += 0.08;
    return clamp(v, 0.62, 1);
  }), 0.08, 0.08),
  // polished metal (jewellery, coin faces, chrome): broad soft clouds, the odd fine scratch
  polish: rtex('rk_polish', 64, 64, (p) => p.grey((x, y) => {
    let v = 0.86 + 0.12 * p.n(x, y, 32, 11, 2);
    const t = (x * 0.7 + y * 0.3) % 23;
    if (t < 0.4 && p.n(x, y, 16, 12) > 0.6) v += 0.06;
    return clamp(v, 0.7, 1);
  }), 0.05, 0.05),
  // forged / cast steel: mottled, pitted
  steel: rtex('rk_steel', 64, 64, (p) => p.grey((x, y) => {
    let v = 0.78 + 0.16 * p.n(x, y, 16, 21, 3);
    if (hash2(Math.floor(x), Math.floor(y), 22) > 0.992) v -= 0.18;
    return clamp(v, 0.55, 1);
  }), 0.08, 0.08),
  // enamel / paint: orange peel, worn spots
  paint: rtex('rk_paint', 64, 64, (p) => p.grey((x, y) => {
    let v = 0.9 + 0.05 * p.n(x, y, 3, 31) + 0.03 * p.n(x, y, 16, 32);
    const w = p.n(x, y, 8, 33, 2);
    if (w > 0.72) v -= 0.12 * clamp((w - 0.72) * 8);
    return clamp(v, 0.6, 1);
  }), 0.1, 0.1),
  plastic: rtex('rk_plastic', 64, 64, (p) => p.grey((x, y) => clamp(0.88 + 0.05 * p.n(x, y, 4, 41) + 0.04 * p.n(x, y, 24, 42), 0.75, 1)), 0.1, 0.1),
  // diamond knurl
  rubber: rtex('rk_rubber', 32, 32, (p) => p.grey((x, y) => {
    const a = Math.abs(((x + y) / 4) % 1 - 0.5), b = Math.abs(((x - y + 64) / 4) % 1 - 0.5);
    return clamp(0.7 + 0.5 * Math.min(a, b) + 0.06 * p.n(x, y, 8, 51), 0.6, 1);
  }), 0.02, 0.02),
  // wood grain along u
  wood: rtex('rk_wood', 64, 64, (p) => p.grey((x, y) => {
    const ring = Math.sin(((y + 9 * p.n(x, y, 32, 61, 2, 16)) * TAU) / 6);
    return clamp(0.76 + 0.13 * ring * ring + 0.06 * p.n(x, y, 16, 62, 1, 1), 0.6, 1);
  }), 0.12, 0.12),
  card: rtex('rk_card', 64, 64, (p) => p.grey((x, y) => {
    let v = 0.84 + 0.07 * p.n(x, y, 6, 71, 2) + 0.025 * Math.cos((x * TAU) / 4);
    if (hash2(Math.floor(x), Math.floor(y), 72) > 0.985) v -= 0.1;
    return clamp(v, 0.65, 1);
  }), 0.1, 0.1),
  paper: rtex('rk_paper', 64, 64, (p) => p.grey((x, y) => clamp(0.92 + 0.05 * p.n(x, y, 2, 81, 2) + 0.02 * p.n(x, y, 16, 82), 0.8, 1)), 0.08, 0.08),
  // open-weave gauze
  gauze: rtex('rk_gauze', 32, 32, (p) => p.grey((x, y) => {
    const tx = (x % 4) < 2.2, ty = (y % 4) < 2.2;
    if (tx && ty) return ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 0.93 : 1);
    if (tx || ty) return 0.95 - 0.04 * p.n(x, y, 4, 91);
    return 0.62;
  }), 0.012, 0.012),
  // tight cloth weave
  cloth: rtex('rk_cloth', 32, 32, (p) => p.grey((x, y) => {
    const tw = (Math.floor(x) + Math.floor(y / 2)) % 4 < 2 ? 0.95 : 0.84;
    return clamp(tw + 0.06 * p.n(x, y, 8, 101), 0.7, 1);
  }), 0.02, 0.02),
  // duct tape: the scrim's grid pressed through, a dull sheen
  tape: rtex('rk_tape', 32, 32, (p) => p.grey((x, y) => {
    const g = (x % 3 < 0.8 ? -0.05 : 0) + (y % 3 < 0.8 ? -0.04 : 0);
    return clamp(0.9 + g + 0.08 * p.n(x, y, 16, 111, 2), 0.7, 1);
  }), 0.015, 0.015),
  // crinkled foil: facets catching the light differently, bright creases
  foil: rtex('rk_foil', 64, 64, (p) => {
    const C = 8, n = 8;
    p.grey((x, y) => {
      const gx = Math.floor(x / C), gy = Math.floor(y / C);
      let d1 = 1e9, d2 = 1e9, id = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const cx = gx + i, cy = gy + j, wx = wrapI(cx, n), wy = wrapI(cy, n);
        const px = (cx + 0.15 + hash2(wx, wy, 121) * 0.7) * C, py = (cy + 0.15 + hash2(wx, wy, 122) * 0.7) * C;
        const d = Math.hypot(x - px, y - py);
        if (d < d1) { d2 = d1; d1 = d; id = wx * 31 + wy; } else if (d < d2) d2 = d;
      }
      let v = 0.74 + 0.28 * hash2(id, 0, 123) + 0.04 * ((x - gx * C) / C);
      if (d2 - d1 < 0.7) v = hash2(id, 1, 124) > 0.5 ? 1.0 : 0.66;
      return clamp(v, 0.6, 1);
    });
  }, 0.05, 0.05),
  glass: rtex('rk_glass', 32, 32, (p) => p.grey((x, y) => clamp(0.9 + 0.08 * p.n(x, y, 2, 131, 1, 32) + 0.03 * p.n(x, y, 16, 132), 0.8, 1)), 0.06, 0.06),
  // bone: fibres along u, pores
  bone: rtex('rk_bone', 64, 64, (p) => p.grey((x, y) => {
    let v = 0.86 + 0.08 * p.n(x, y, 24, 141, 2, 2) + 0.04 * p.n(x, y, 4, 142);
    if (hash2(Math.floor(x / 2), Math.floor(y), 143) > 0.985) v -= 0.22;
    return clamp(v, 0.55, 1);
  }), 0.06, 0.06),
  // raw muscle: fibres, fat marbling, wet dark pockets (carries its own colour)
  meat: rtex('rk_meat', 64, 64, (p) => {
    p.paint((x, y) => {
      const f = p.n(x, y, 16, 151, 2, 2), g = p.n(x, y, 6, 152, 2);
      return mixC(mixC(0x8e1f22, 0xc8463e, f), 0x6a1418, clamp((g - 0.6) * 2.5));
    });
    p.paint((x, y) => {
      const m = Math.abs(p.n(x, y, 18, 153, 3) - 0.5);
      return m < 0.035 ? 0xf2dccb : m < 0.06 ? 0xd88a7a : null;
    });
    p.paint((x, y) => (hash2(Math.floor(x), Math.floor(y), 154) > 0.993 ? 0xf6c8b8 : null));
  }, 0.07, 0.07),
  // fat cap: creamy, faintly streaked
  fat: rtex('rk_fat', 32, 32, (p) => p.grey((x, y) => clamp(0.9 + 0.08 * p.n(x, y, 8, 161, 2, 3), 0.75, 1)), 0.03, 0.03),
};

// ---------------------------------------------------------------- the looks
export const L = {
  steel: (c = 0xc6cacf): Look => ({ tex: T.brushed, color: c, surf: S.steel }),
  forged: (c = 0x9a9ea4): Look => ({ tex: T.steel, color: c, surf: S.steel }),
  chrome: (c = 0xdfe3e8): Look => ({ tex: T.polish, color: c, surf: S.steel }),
  gold: (c = 0xe2b64e): Look => ({ tex: T.polish, color: c, surf: S.steel }),
  brass: (c = 0xc9a24a): Look => ({ tex: T.brushed, color: c, surf: S.steel }),
  copper: (c = 0xc4774c): Look => ({ tex: T.polish, color: c, surf: S.steel }),
  alu: (c = 0xd2d6da): Look => ({ tex: T.brushed, color: c, surf: S.steel }),
  paint: (c: number): Look => ({ tex: T.paint, color: c, surf: S.paint }),
  plastic: (c: number): Look => ({ tex: T.plastic, color: c, surf: S.plastic }),
  rubber: (c = 0x2b2b2d): Look => ({ tex: T.rubber, color: c, surf: S.rubber }),
  wood: (c = 0xa8703e): Look => ({ tex: T.wood, color: c, surf: S.wood }),
  card: (c = 0xb98e5c): Look => ({ tex: T.card, color: c, surf: S.paper }),
  paper: (c = 0xf0ebe0): Look => ({ tex: T.paper, color: c, surf: S.paper }),
  gauze: (c = 0xf3efe6): Look => ({ tex: T.gauze, color: c, surf: S.cloth }),
  cloth: (c: number): Look => ({ tex: T.cloth, color: c, surf: S.cloth }),
  leather: (c = 0x6a4128): Look => ({ tex: T.steel, color: c, surf: S.leather }),
  tape: (c = 0xa9adb0): Look => ({ tex: T.tape, color: c, surf: S.cloth }),
  foil: (c = 0xd4d8dc): Look => ({ tex: T.foil, color: c, surf: S.steel }),
  glass: (c = 0xcfe6ee): Look => ({ tex: T.glass, color: c, surf: S.glass }),
  bone: (c = 0xe8dcc0): Look => ({ tex: T.bone, color: c, surf: S.organic }),
  meat: (): Look => ({ tex: T.meat, color: 0xffffff, surf: S.wet }),
  fat: (c = 0xf2e2cc): Look => ({ tex: T.fat, color: c, surf: S.wet }),
  glow: (c: number, e = 1): Look => ({ tex: T.plastic, color: c, surf: S.glow, emissive: e }),
  /** a printed texture on the part's own uvs */
  label: (tex: string, surf: number = S.paper, color = 0xffffff): Look => ({ tex, color, surf, uv: 'own' }),
};

// ---------------------------------------------------------------- shapes
export const lathe = (pts: [number, number][], n = 32, phi0 = 0, len = TAU) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), n, phi0, len);
/** a cylinder standing on y = 0 (open: no caps); uv u around from +Z towards +X, v up */
export const cyl = (rt: number, rb: number, h: number, n = 32, open = false, t0 = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open, t0, tl).translate(0, h / 2, 0);
export const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.15, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.max(0.0002, Math.min(r, Math.min(w, h, d) * 0.49)));
export const ball = (r: number, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
export const torus = (R: number, r: number, rs = 12, ts = 48, arc = TAU) => new THREE.TorusGeometry(R, r, rs, ts, arc);
export function tube(pts: V3[], r: number, segs = 48, rn = 10, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), segs, r, rn, closed);
}
/** an extruded outline [x, y][] (depth along z, centred), bevelled; holes optional */
export function slab(pts: [number, number][], depth: number, bevel = depth * 0.2, holes: [number, number][][] = [], curve = 8, bevelSeg = 2) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-5, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: bevelSeg, curveSegments: curve });
  g.translate(0, 0, -depth / 2 + bevel);
  g.computeVertexNormals();
  return g;
}
export const circle = (r: number, n = 32, cx = 0, cy = 0, a0 = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number]; });
/** a closed outline from a smooth curve through the points (Catmull-Rom), n points */
export function smooth2(pts: [number, number][], n = 64, closed = true): [number, number][] {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  if (closed) { const P = pts.map(([x, y]) => new THREE.Vector3(x, y, 0)); const cc = new THREE.CatmullRomCurve3(P, true, 'centripetal'); return cc.getPoints(n).slice(0, n).map((v) => [v.x, v.y]); }
  return c.getPoints(n).map((v) => [v.x, v.y]);
}

/** split an extrusion into its two caps and its walls (ExtrudeGeometry groups 0 and 1) */
export function splitCaps(g: THREE.BufferGeometry): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const out: THREE.BufferGeometry[] = [];
  for (const gr of g.groups.slice(0, 2)) {
    const ng = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
      if (!a) continue;
      ng.setAttribute(name, new THREE.BufferAttribute((a.array as Float32Array).slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize));
    }
    out.push(ng);
  }
  return [out[0], out[1] ?? new THREE.BufferGeometry()];
}
/** uvs projected on a plane of the geometry's own frame, fitted to a rect: (a - a0) / aw, (b - b0) / bh */
export function planarUV(g: THREE.BufferGeometry, axes: 'xy' | 'xz' | 'zy', a0: number, b0: number, aw: number, bh: number, flipB = false) {
  const P = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const a = axes === 'zy' ? z : x, b = axes === 'xz' ? z : y;
    uv[i * 2] = (a - a0) / aw; uv[i * 2 + 1] = flipB ? 1 - (b - b0) / bh : (b - b0) / bh;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** move every vertex (then smooth the normals across shared positions) */
export function deform(g: THREE.BufferGeometry, fn: (v: THREE.Vector3) => void, smoothN = true) {
  let G = g;
  if (smoothN && !G.getIndex()) { G = mergeVertices(G, 1e-6); }
  const P = G.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); fn(v); P.setXYZ(i, v.x, v.y, v.z); }
  P.needsUpdate = true;
  G.computeVertexNormals();
  return G;
}
/** smooth 3D value noise in -1..1 */
export function noise3(x: number, y: number, z: number, seed = 1) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = sm(x - xi), fy = sm(y - yi), fz = sm(z - zi);
  const h = (a: number, b: number, c: number) => hash2(a * 73 + c * 5413, b * 197 - c * 31, seed);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const v = l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), fx), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), fx), fy),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), fx), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), fx), fy), fz);
  return v * 2 - 1;
}

function gridGeom(nu: number, nv: number, at: (i: number, j: number) => [number, number, number, number, number], outward: boolean) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, u, v] = at(i, j); pos.push(x, y, z); uv.push(u, v); }
  const W = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W;
    if (outward) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * A flow-wrapped bar (a ration bar, a chocolate bar): a rounded box along X on y = 0 whose wrapper pinches into
 * flat crimped seals at both ends. uv u runs along the bar, v around it from the bottom seam (v 0.5 = the top).
 */
export function pillow(len: number, w: number, h: number, o: { n?: number; fin?: number; trans?: number; wrinkle?: number; seed?: number; sx?: number; sa?: number } = {}) {
  const n = o.n ?? 5, fin = o.fin ?? len * 0.08, tr = o.trans ?? h * 0.9, SX = o.sx ?? 40, SA = o.sa ?? 48, wr = o.wrinkle ?? h * 0.02, seed = o.seed ?? 1;
  const body = len / 2 - fin - tr;
  const sp = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), 2 / n);
  // x positions denser near the ends
  const xs: number[] = [];
  for (let i = 0; i <= SX; i++) { const t = i / SX * 2 - 1; xs.push(Math.sign(t) * (len / 2) * Math.pow(Math.abs(t), 0.8)); }
  return gridGeom(SA, SX, (j, i) => {
    const x = xs[i], e = Math.abs(x);
    const k = e <= body ? 1 : e >= body + tr ? 0 : sm(1 - (e - body) / tr);
    const crimp = e > body + tr ? 1 : 0;
    const hy = Math.max(h / 2 * k, i === 0 || i === SX ? 0 : 0.00035), wz = w / 2 * (1 + (1 - k) * 0.06);
    const th = -Math.PI / 2 + (j / SA) * TAU;
    let y = h / 2 + sp(Math.sin(th)) * hy, z = sp(Math.cos(th)) * wz;
    // wrinkles over the body, crimp ridges across the seals
    y += noise3(x * 300, j * 0.7, 0, seed) * wr * k + crimp * Math.sin(x * 2400) * 0.00035 * Math.sign(Math.sin(th) + 1e-6);
    z += noise3(x * 260, j * 0.5, 3, seed) * wr * 0.6;
    return [x, y, z, i / SX, j / SA];
  }, false);
}

/**
 * A sealed pouch lying flat: a puffed cushion over w x d on y = 0, its seal a flat fin border. Returns the top
 * (uv 0..1 over the whole pouch, v up the image towards -Z) and the bottom.
 */
export function cushion(w: number, d: number, ht: number, hb: number, border: number, o: { p?: number; seg?: number; wrinkle?: number; seed?: number } = {}): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const p = o.p ?? 2.4, N = o.seg ?? 32, wr = o.wrinkle ?? ht * 0.04, seed = o.seed ?? 1;
  const f = (x: number, z: number) => {
    const ax = Math.max(0, 1 - Math.pow(Math.abs(x) / (w / 2 - border), p)), az = Math.max(0, 1 - Math.pow(Math.abs(z) / (d / 2 - border), p));
    return Math.sqrt(Math.max(0, ax) * Math.max(0, az));
  };
  const make = (top: boolean) => gridGeom(N, N, (i, j) => {
    const x = -w / 2 + (i / N) * w, z = -d / 2 + (j / N) * d, k = f(x, z);
    const y = top ? hb + ht * k + noise3(x * 220, z * 220, 0, seed) * wr * k : hb - hb * Math.min(1, k * 1.6);
    return [x, y, z, i / N, 1 - j / N];
  }, !top);
  return [make(true), make(false)];
}
/** a flat annulus facing +Y; uv u around, v from the inner edge (0) to the outer (1) */
export function annulus(ri: number, ro: number, n = 48, nr = 2) {
  return gridGeom(n, nr, (i, j) => { const a = (i / n) * TAU, r = ri + (ro - ri) * (j / nr); return [Math.sin(a) * r, 0, Math.cos(a) * r, i / n, j / nr]; }, false);
}
/** a disc facing +Y; uv is the square around it (image top towards -Z) */
export const disc = (r: number, n = 40) => new THREE.CircleGeometry(r, n).rotateX(-Math.PI / 2);

// ---------------------------------------------------------------- building
const tmpE = new THREE.Euler(), tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();
function compose(p?: V3, r?: V3, s?: number | V3) {
  tmpP.set(...(p ?? [0, 0, 0]));
  tmpQ.setFromEuler(tmpE.set(...(r ?? [0, 0, 0])));
  if (s === undefined) tmpS.set(1, 1, 1); else if (typeof s === 'number') tmpS.set(s, s, s); else tmpS.set(...s);
  return new THREE.Matrix4().compose(tmpP, tmpQ, tmpS);
}

/** the parts of one model, under a transform stack */
export class Kit {
  private parts: { g: THREE.BufferGeometry; m: THREE.Matrix4; l: Look }[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private get top() { return this.stack[this.stack.length - 1]; }
  /** enter a frame: position, euler rotation (radians, XYZ), scale */
  push(p?: V3, r?: V3, s?: number | V3) { this.stack.push(this.top.clone().multiply(compose(p, r, s))); return this; }
  pop() { if (this.stack.length > 1) this.stack.pop(); return this; }
  add(g: THREE.BufferGeometry, l: Look, p?: V3, r?: V3, s?: number | V3) { this.parts.push({ g, m: this.top.clone().multiply(compose(p, r, s)), l }); return this; }
  /**
   * Into the builder: resting on y = 0, centred on x and z unless told otherwise.
   */
  bake(mb: ModelBuilder, o: { center?: boolean; floor?: boolean } = {}) {
    const box = new THREE.Box3(), gs: { g: THREE.BufferGeometry; l: Look }[] = [];
    for (const { g, m, l } of this.parts) {
      const G = g.clone().applyMatrix4(m);
      if (m.determinant() < 0) {
        const I = G.getIndex();
        if (I) { const a = I.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } I.needsUpdate = true; }
        else for (const name of ['position', 'normal', 'uv']) {
          const A = G.getAttribute(name) as THREE.BufferAttribute | undefined;
          if (!A) continue;
          const s = A.itemSize, arr = A.array as Float32Array;
          for (let t = 0; t < A.count; t += 3) for (let k = 0; k < s; k++) { const q = arr[(t + 1) * s + k]; arr[(t + 1) * s + k] = arr[(t + 2) * s + k]; arr[(t + 2) * s + k] = q; }
        }
      }
      G.computeBoundingBox();
      box.union(G.boundingBox!);
      gs.push({ g: G, l });
    }
    const dx = o.center === false ? 0 : -(box.min.x + box.max.x) / 2, dz = o.center === false ? 0 : -(box.min.z + box.max.z) / 2, dy = o.floor === false ? 0 : -box.min.y;
    for (const { g, l } of gs) {
      g.translate(dx, dy, dz);
      mb.surf = l.surf;
      const own = l.uv === 'own';
      mb.geom(g, l.tex, { color: l.color, emissive: l.emissive, uv: own ? 'own' : 'box', uvScale: l.scale ?? (own ? 0.998 : 1), uvOffset: l.offset ?? (own ? [0.001, 0.001] : undefined), flat: l.flat });
      g.dispose();
    }
    mb.surf = -1;
    return mb;
  }
}

/**
 * A strip of material swept along a path (a tape's loose end, a bandage tail, a belt), its width across `axis`.
 * Returns the face (normal = tangent x axis) and the back, a hair behind it. uv u across, v along in widths.
 */
export function ribbon(path: V3[], width: number, axis: V3 = [1, 0, 0], o: { closed?: boolean; segs?: number; twist?: (t: number) => number; offset?: number } = {}): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), !!o.closed, 'centripetal');
  const N = o.segs ?? 48, A = new THREE.Vector3(...axis).normalize(), back = o.offset ?? 0.0002;
  const pts = curve.getSpacedPoints(N), len = curve.getLength();
  const make = (side: 1 | -1) => gridGeom(1, N, (i, j) => {
    const t = j / N, P = pts[j], T = curve.getTangentAt(Math.min(t, 0.9999)).normalize();
    let ax = A.clone();
    if (o.twist) ax.applyAxisAngle(T, o.twist(t));
    ax = ax.sub(T.clone().multiplyScalar(ax.dot(T))).normalize();
    const nrm = new THREE.Vector3().crossVectors(T, ax).normalize();
    const q = P.clone().addScaledVector(ax, (i - 0.5) * width).addScaledVector(nrm, side < 0 ? -back : 0);
    return [q.x, q.y, q.z, i, (t * len) / width];
  }, side < 0);
  return [make(1), make(-1)];
}

/** a rolled end seen face on (gauze, banknotes, paper): a spiral of layers on a disc's square uvs */
export function spiralTex(name: string, base: number, line: number, turns: number, hole = 0.08) {
  return rtex(name, 48, 48, (p) => {
    p.paint((x, y) => {
      const dx = (x - 24) / 24, dy = (y - 24) / 24, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / TAU;
      if (r < hole) return scaleC(line, 0.6);
      const f = (((r - hole) / (1 - hole)) * turns - a + 10) % 1;
      return f < 0.22 ? line : mixC(base, scaleC(base, 0.9), (r * 7 + p.n(x, y, 6, 3)) % 1 > 0.5 ? 0.6 : 0);
    });
  });
}

/** a closed outline pushed out (d > 0) or in along its normals, whichever way round it was drawn */
export function offset2(pts: [number, number][], d: number): [number, number][] {
  const n = pts.length, area = pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % n]; return a + x * y2 - x2 * y; }, 0), sg = area > 0 ? 1 : -1;
  return pts.map(([x, y], i) => {
    const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n];
    let nx = by - ay, ny = -(bx - ax); const l = Math.hypot(nx, ny) || 1; nx *= sg / l; ny *= sg / l;
    return [x + nx * d, y + ny * d];
  });
}
