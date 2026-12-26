import * as THREE from 'three';
import { PixelCanvas } from './pixel';
import { Rng, hashStr } from '../core/rng';
import { HD_RULE, paintHd } from './textures/hd';

/** Pixels of texture per metre of world surface. All surfaces are authored at this density. */
export const PX_PER_M = 32;
/**
 * Side of the world atlas and of the close-up atlas in pixels (round 38: 4096, up from 2048, to hold the
 * item models' own textures, src/items/glbModels.ts). The shaders read it through U.uAtlasSize / uHdSize.
 */
export const ATLAS_SIZE = 4096;
export const HD_ATLAS_SIZE = 4096;

export interface AtlasRect {
  name: string;
  x: number; y: number; w: number; h: number;
  /** uv rect in atlas space: u0, v0 (top row), du, dv */
  u0: number; v0: number; du: number; dv: number;
  /** size in metres covered by one repeat of the texture */
  mw: number; mh: number;
  /** average colour, handy for particles / minimap */
  avg: number;
  /** close-up version in the hd atlas (undefined: not looked at yet, null: none) */
  hd?: HdRect | null;
}

/** where a texture's close-up version sits in the hd atlas (uv rect, top row first) and its density factor */
export interface HdRect { u0: number; v0: number; du: number; dv: number; s: number }

/**
 * Second atlas holding close-up (2x / 4x density) versions of surface textures, made on demand the
 * first time geometry uses a texture (src/gfx/textures/hd.ts). Only the first-person eye reads it.
 * Uploads are partial (just the new rows), so filling it never stalls a frame for long.
 */
class HdAtlas {
  readonly size = HD_ATLAS_SIZE;
  readonly data: Uint8Array;
  readonly texture: THREE.DataTexture;
  private shelves: { y: number; h: number; x: number }[] = [];
  private nextShelfY = 0;
  private uploaded = false;
  full = false;
  constructor() {
    this.data = new Uint8Array(this.size * this.size * 4);
    const t = new THREE.DataTexture(this.data, this.size, this.size, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false; t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    this.texture = t;
  }
  alloc(w: number, h: number): [number, number] | null {
    const pw = w + 2, ph = h + 2;
    for (const s of this.shelves) if (ph <= s.h && ph >= s.h * 0.6 && s.x + pw <= this.size) { const x = s.x; s.x += pw; return [x + 1, s.y + 1]; }
    if (this.nextShelfY + ph > this.size) { this.full = true; return null; }
    const shelf = { y: this.nextShelfY, h: ph, x: pw };
    this.shelves.push(shelf);
    this.nextShelfY += ph;
    return [1, shelf.y + 1];
  }
  /** copy W x H RGBA into (x, y) with a replicated 1px gutter and queue just those rows for upload */
  write(px: Uint8Array, W: number, H: number, x: number, y: number) {
    const S = this.size, D = this.data, row = W * 4;
    for (let j = 0; j < H; j++) D.set(px.subarray(j * row, j * row + row), ((y + j) * S + x) * 4);
    D.copyWithin(((y - 1) * S + x) * 4, (y * S + x) * 4, (y * S + x) * 4 + row);
    D.copyWithin(((y + H) * S + x) * 4, ((y + H - 1) * S + x) * 4, ((y + H - 1) * S + x) * 4 + row);
    for (let j = -1; j <= H; j++) {
      const r = (y + j) * S;
      D.copyWithin((r + x - 1) * 4, (r + x) * 4, (r + x) * 4 + 4);
      D.copyWithin((r + x + W) * 4, (r + x + W - 1) * 4, (r + x + W - 1) * 4 + 4);
    }
    if (this.uploaded) for (let j = -1; j <= H; j++) this.texture.addUpdateRange(((y + j) * S + x - 1) * 4, (W + 2) * 4);
    this.texture.needsUpdate = true;
    // the first upload sends the whole texture; after that only the queued rows go up
    this.uploaded = true;
  }
}

export type TexDraw = (pc: PixelCanvas, rng: Rng) => void;

interface Pending { name: string; w: number; h: number; draw: TexDraw; mw?: number; mh?: number; }

/**
 * One big atlas holding every world texture. Geometry carries per-vertex
 * atlas rects and the shader wraps UVs inside the rect, so textures still
 * tile seamlessly while the whole world draws with a single material.
 */
export class TextureAtlas {
  readonly size: number;
  /** RGBA pixels, row 0 = top (uploaded as one DataTexture, flipY off) */
  readonly data: Uint8Array;
  readonly texture: THREE.DataTexture;
  private rects = new Map<string, AtlasRect>();
  /** the space left, as rectangles (round 43: textures come in small lots, and a shelf a lot left half the sheet empty) */
  private free: { x: number; y: number; w: number; h: number }[] = [];
  private used = 0;
  private pending: Pending[] = [];
  private defs = new Map<string, Pending>();
  private dbgCanvas: HTMLCanvasElement | null = null;
  dirty = false;
  /** make close-up versions of surface textures for the first-person eye (off on low quality / phones) */
  hdEnabled = true;
  private hdAtlas: HdAtlas | null = null;
  /** the close-up atlas texture (created on first use) */
  get hdTexture(): THREE.DataTexture { return (this.hdAtlas ??= new HdAtlas()).texture; }
  /** pixels per uv of the hd atlas */
  get hdSize(): number { return HD_ATLAS_SIZE; }

  /**
   * The close-up version of a texture, made the first time it is asked for (null when the texture
   * has none: decals, sprites, screens, creatures, or the hd atlas is full or switched off).
   */
  hdOf(r: AtlasRect): HdRect | null {
    if (r.hd !== undefined) return r.hd;
    r.hd = null;
    const src = this.hdSrc.get(r.name);
    if (!this.hdEnabled || (!src && !HD_RULE.test(r.name))) return null;
    const hdA = (this.hdAtlas ??= new HdAtlas());
    if (hdA.full) return null;
    if (src) {
      // a close-up drawn from its own high-resolution source (a printed photograph, gfx/prints.ts) at 4x;
      // an item model's texture (src/items/glbModels.ts) asks for its own factor
      const k = this.hdScale.get(r.name) ?? 4;
      const W = r.w * k, H = r.h * k, big = src(W, H);
      if (!big) { r.hd = undefined; return null; }
      const pos = hdA.alloc(W, H);
      if (!pos) return null;
      hdA.write(big, W, H, pos[0], pos[1]);
      const N = hdA.size;
      r.hd = { u0: pos[0] / N, v0: pos[1] / N, du: W / N, dv: H / N, s: k };
      return r.hd;
    }
    const px = this.pixelsOf(r);
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return null;      // cut-outs keep the base texture
    const S: 2 | 4 = r.w * r.h > 4096 ? 2 : 4;
    const pos = hdA.alloc(r.w * S, r.h * S);
    if (!pos) return null;
    hdA.write(paintHd(px, r.w, r.h, r.name, S), r.w * S, r.h * S, pos[0], pos[1]);
    const N = hdA.size;
    r.hd = { u0: pos[0] / N, v0: pos[1] / N, du: (r.w * S) / N, dv: (r.h * S) / N, s: S };
    return r.hd;
  }

  /** a copy of one texture's RGBA pixels out of the atlas */
  private pixelsOf(r: AtlasRect): Uint8Array {
    const out = new Uint8Array(r.w * r.h * 4), S = this.size;
    for (let j = 0; j < r.h; j++) out.set(this.data.subarray(((r.y + j) * S + r.x) * 4, ((r.y + j) * S + r.x + r.w) * 4), j * r.w * 4);
    return out;
  }

  /** the GPU has the whole texture (after its first upload): later changes go up as just their rows */
  private onGpu = false;
  constructor(size = ATLAS_SIZE) {
    this.size = size;
    this.data = new Uint8Array(size * size * 4);
    this.free.push({ x: 0, y: 0, w: size, h: size });
    const t = new THREE.DataTexture(this.data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.onUpdate = () => { this.onGpu = true; };
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    this.texture = t;
    // reserve a white pixel block for untextured / vertex-coloured geometry
    this.add('white', 4, 4, (pc) => pc.fill(0xffffff));
    this.flush();
  }

  /** debug view of the atlas as a canvas (galleries); built on demand */
  get canvas(): HTMLCanvasElement {
    if (!this.dbgCanvas) { this.dbgCanvas = document.createElement('canvas'); this.dbgCanvas.width = this.dbgCanvas.height = this.size; }
    const ctx = this.dbgCanvas.getContext('2d')!;
    const img = ctx.createImageData(this.size, this.size);
    img.data.set(this.data);
    ctx.putImageData(img, 0, 0);
    return this.dbgCanvas;
  }

  /** close-up sources: textures whose 4x version comes from real high-resolution art, not the upscaler */
  private hdSrc = new Map<string, (w: number, h: number) => Uint8Array | null>();
  private hdScale = new Map<string, number>();
  /** a texture's close-up comes from `src` (asked for w x h = the texture's size times `scale`, default 4) */
  hdSource(name: string, src: (w: number, h: number) => Uint8Array | null, scale?: number) { this.hdSrc.set(name, src); if (scale) this.hdScale.set(name, scale); }

  add(name: string, w: number, h: number, draw: TexDraw, mw?: number, mh?: number) {
    const p = { name, w, h, draw, mw, mh };
    this.defs.set(name, p);
    if (!this.rects.has(name)) this.pending.push(p);
  }

  has(name: string) { return this.rects.has(name) || this.defs.has(name); }

  /** would a w x h texture still fit (counting what is already queued)? */
  canFit(w: number, h: number): boolean {
    // by area, with some slack, and with one hole it goes in
    let left = 0, hole = false;
    for (const f of this.free) { left += f.w * f.h; if (f.w >= w + 2 && f.h >= h + 2) hole = true; }
    let need = (w + 2) * (h + 2);
    for (const p of this.pending) need += (p.w + 2) * (p.h + 2);
    return hole && need * 1.2 < left;
  }

  /** the hole it fits tightest; what is left of the hole is cut in two along the shorter side */
  private alloc(w: number, h: number): [number, number] | null {
    const pw = w + 2, ph = h + 2; let bi = -1, best = 1e9;
    this.free.forEach((f, i) => { if (f.w < pw || f.h < ph) return; const d = Math.min(f.w - pw, f.h - ph) * 4096 + Math.max(f.w - pw, f.h - ph); if (d < best) { best = d; bi = i; } });
    if (bi < 0) return null;
    const f = this.free[bi], rw = f.w - pw, rh = f.h - ph; this.free.splice(bi, 1);
    const right = { x: f.x + pw, y: f.y, w: rw, h: rw < rh ? ph : f.h }, below = { x: f.x, y: f.y + ph, w: rw < rh ? f.w : pw, h: rh };
    for (const r of [right, below]) if (r.w > 5 && r.h > 5) this.free.push(r);
    this.used += pw * ph; return [f.x + 1, f.y + 1];
  }

  /** Draw all pending textures into the atlas buffer. */
  flush() {
    if (!this.pending.length) return;
    // tallest first packs better
    this.pending.sort((a, b) => b.h - a.h);
    for (const p of this.pending) {
      const at = this.alloc(p.w, p.h);
      // no room at all: it wears the plain white block, nothing breaks
      if (!at) { console.warn('[atlas] full: no room for', p.name); const w = this.rects.get('white'); if (w) this.rects.set(p.name, { ...w, name: p.name }); continue; }
      const [x, y] = at;
      this.paint(p, x, y);
      this.queueRows(x, y, p.w, p.h);
    }
    this.pending.length = 0;
    this.texture.needsUpdate = true;
    this.dirty = false;
  }

  /** once the texture is on the GPU, a change uploads only its own rows (with the gutter), not 64 MB */
  private queueRows(x: number, y: number, w: number, h: number) {
    if (!this.onGpu) return;
    const S = this.size;
    for (let j = -1; j <= h; j++) this.texture.addUpdateRange(((y + j) * S + x - 1) * 4, (w + 2) * 4);
  }

  private paint(p: Pending, x: number, y: number) {
    const pc = new PixelCanvas(p.w, p.h);
    p.draw(pc, new Rng(hashStr(p.name)));
    const S = this.size, D = this.data, src = pc.data;
    const row = p.w * 4;
    for (let j = 0; j < p.h; j++) D.set(src.subarray(j * row, j * row + row), ((y + j) * S + x) * 4);
    // replicate border pixels into the 1px gutter (prevents any bleed)
    D.copyWithin(((y - 1) * S + x) * 4, (y * S + x) * 4, (y * S + x) * 4 + row);
    D.copyWithin(((y + p.h) * S + x) * 4, ((y + p.h - 1) * S + x) * 4, ((y + p.h - 1) * S + x) * 4 + row);
    for (let j = -1; j <= p.h; j++) {
      const r = (y + j) * S;
      D.copyWithin((r + x - 1) * 4, (r + x) * 4, (r + x) * 4 + 4);
      D.copyWithin((r + x + p.w) * 4, (r + x + p.w - 1) * 4, (r + x + p.w - 1) * 4 + 4);
    }
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < src.length; i += 16) { if (src[i + 3] > 0) { r += src[i]; g += src[i + 1]; b += src[i + 2]; n++; } }
    n = Math.max(1, n);
    this.rects.set(p.name, {
      name: p.name, x, y, w: p.w, h: p.h,
      u0: x / S, v0: y / S, du: p.w / S, dv: p.h / S,
      mw: p.mw ?? p.w / PX_PER_M, mh: p.mh ?? p.h / PX_PER_M,
      avg: ((r / n) << 16) | ((g / n) << 8) | (b / n),
    });
  }

  /** Redraw an existing texture in place (e.g. animated screens, corruption). */
  repaint(name: string, draw?: TexDraw) {
    const r = this.rects.get(name); const d = this.defs.get(name);
    if (!r || !d) return;
    if (draw) d.draw = draw;
    const hd = r.hd;
    this.paint(d, r.x, r.y);
    this.queueRows(r.x, r.y, r.w, r.h);
    this.texture.needsUpdate = true;
    // animated textures keep their close-up version in step (same place in the hd atlas)
    const nr = this.rects.get(name)!;
    nr.hd = hd;
    const hs = this.hdSrc.get(name);
    if (hd && this.hdAtlas && hs) {
      const N = this.hdAtlas.size, big = hs(nr.w * 4, nr.h * 4);
      if (big) this.hdAtlas.write(big, nr.w * 4, nr.h * 4, Math.round(hd.u0 * N), Math.round(hd.v0 * N));
    } else if (hd && this.hdAtlas) {
      const N = this.hdAtlas.size;
      this.hdAtlas.write(paintHd(this.pixelsOf(nr), nr.w, nr.h, name, hd.s as 2 | 4), nr.w * hd.s, nr.h * hd.s, Math.round(hd.u0 * N), Math.round(hd.v0 * N));
    }
  }

  get(name: string): AtlasRect {
    let r = this.rects.get(name);
    if (!r) {
      if (!this.defs.has(name)) {
        // unknown texture: generate a clearly-marked placeholder so nothing breaks
        console.warn('missing texture', name);
        const h = hashStr(name);
        const base = ((h & 0x7f) + 64) << 16 | (((h >> 8) & 0x7f) + 64) << 8 | (((h >> 16) & 0x7f) + 64);
        this.add(name, 16, 16, (pc, rng) => {
          pc.fill(base);
          pc.speckle(rng, [base & 0xfefefe >> 1, 0xff00ff], 0.1);
        });
      }
      this.flush();
      r = this.rects.get(name)!;
    }
    return r;
  }

  usage(): number { return this.used / (this.size * this.size); }
}

let _atlas: TextureAtlas | null = null;
export function atlas(): TextureAtlas {
  if (!_atlas) _atlas = new TextureAtlas(ATLAS_SIZE);
  return _atlas;
}
