// THE APIARY'S SURFACES (round 36 fix): hand-pixelled canvases at a fine pitch (a few hundred texels a metre, so
// close-ups stay crisp detail rather than blocky mush), painted once at load:
//   apiaryMats(base)  the shared faceted materials with clean, bright versions of the room's surfaces swapped in:
//                     cream glazed tile, satin paint, a warm terrazzo floor, a plaster ceiling, fine pale pine
//   boardTex()        one painted hive board: pine grain under the paint, brush streaks, box-joint fingers at the
//                     corners, chips back to bare wood, propolis at the top edge, a routed hand hold
//   pineTex()         bare pine (inside the boxes, the edges, the frames)
//   galvTex()         galvanised sheet: spangle crystals, a folded crease, light scratches
//   clay / soil / leaves / a perforated lid / a window view, for the pots, the feeder and the window
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';

const hash = (x: number, y: number, s: number) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
/** smooth value noise (period-free) */
function vn(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** tileable value noise on a period (px) */
function tvn(x: number, y: number, p: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const m = (k: number) => ((k % p) + p) % p;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const rgb = (c: number): [number, number, number] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

class Px {
  cv = document.createElement('canvas'); ctx: CanvasRenderingContext2D; img: ImageData; d: Uint8ClampedArray;
  constructor(public w: number, public h: number) {
    this.cv.width = w; this.cv.height = h;
    this.ctx = this.cv.getContext('2d')!;
    this.img = this.ctx.createImageData(w, h); this.d = this.img.data;
  }
  set(x: number, y: number, r: number, g: number, b: number, a = 255) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4; this.d[o] = r; this.d[o + 1] = g; this.d[o + 2] = b; this.d[o + 3] = a;
  }
  setc(x: number, y: number, c: [number, number, number], k = 1, a = 255) { this.set(x, y, c[0] * k, c[1] * k, c[2] * k, a); }
  get(x: number, y: number): [number, number, number] { const o = (Math.min(this.h - 1, Math.max(0, y)) * this.w + Math.min(this.w - 1, Math.max(0, x))) * 4; return [this.d[o], this.d[o + 1], this.d[o + 2]]; }
  mix(x: number, y: number, c: [number, number, number], t: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4; this.d[o] += (c[0] - this.d[o]) * t; this.d[o + 1] += (c[1] - this.d[o + 1]) * t; this.d[o + 2] += (c[2] - this.d[o + 2]) * t;
  }
  tex(repeat = true, nearest = true): THREE.CanvasTexture {
    this.ctx.putImageData(this.img, 0, 0);
    const t = new THREE.CanvasTexture(this.cv);
    t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
}

// ================================================================== the room's surfaces
/** cream glazed wall tile, 8 x 8 tiles a repeat (1.2 m), pale grout, a bevel highlight; almost no wear */
function tilePx(): Px {
  const N = 384, T = 48, p = new Px(N, N);
  const base = rgb(0xf6f1e4), grout = rgb(0xd6d0c2);
  for (let ty = 0; ty < 8; ty++) for (let tx = 0; tx < 8; tx++) {
    const tint = 0.975 + hash(tx, ty, 3) * 0.04, warm = (hash(tx, ty, 9) - 0.5) * 6;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const X = tx * T + x, Y = ty * T + y;
      if (x >= T - 2 || y >= T - 2) { const k = 0.97 + hash(X, Y, 5) * 0.05; p.set(X, Y, grout[0] * k, grout[1] * k, grout[2] * k); continue; }
      let k = tint * (1.0 - (x + y) * 0.0006) + (tvn(X / 9, Y / 9, N / 9, 7) - 0.5) * 0.025;
      if (x === 0 || y === 0) k *= 1.04; else if (x === 1 || y === 1) k *= 1.02;
      if (x === T - 3 || y === T - 3) k *= 0.93;
      p.set(X, Y, base[0] * k + warm, base[1] * k + warm * 0.6, base[2] * k);
    }
    // the glaze's window reflection, top left
    if (hash(tx, ty, 11) < 0.6) for (let i = 0; i < 5; i++) p.mix(tx * T + 4 + i, ty * T + 4, [255, 255, 255], 0.6 - i * 0.1);
    // a hairline craze on the odd tile
    if (hash(tx, ty, 13) < 0.06) { let x = tx * T + 6 + Math.floor(hash(tx, ty, 14) * 30), y = ty * T + 4; for (let i = 0; i < 30; i++) { p.mix(x, y, [150, 140, 120], 0.35); y++; if (hash(i, tx, ty) < 0.5) x += hash(i, ty, tx) < 0.5 ? 1 : -1; if (y >= ty * T + T - 3) break; } }
  }
  return p;
}
/** satin paint: near white with an orange-peel stipple (tinted per part by vertex colour) */
function paintPx(): Px {
  const N = 128, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = 0.95 + (tvn(x / 3, y / 3, N / 3, 21) - 0.5) * 0.04 + (tvn(x / 17, y / 17, N / 17, 22) - 0.5) * 0.03;
    p.set(x, y, 246 * k, 245 * k, 240 * k);
  }
  return p;
}
/** warm terrazzo: 40 cm panels on brass strips, marble chips in a pale binder, polished */
function terrazzoPx(): Px {
  const N = 512, P = 128, p = new Px(N, N);
  const binder = rgb(0xece5d6);
  const chips = [0xd2c8b4, 0xa49c8e, 0xdcccac, 0x86786a, 0xbcc6c0, 0xe4d4ba, 0x6a6258, 0xc8b49a, 0xf4ece0].map(rgb);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = 0.97 + (tvn(x / 40, y / 40, N / 40, 31) - 0.5) * 0.05;
    p.set(x, y, binder[0] * k, binder[1] * k, binder[2] * k);
  }
  // chips: small irregular polygons
  for (let i = 0; i < 2600; i++) {
    const cx = hash(i, 1, 33) * N, cy = hash(i, 2, 33) * N, r = 1 + hash(i, 3, 33) ** 2 * 4.5, c = chips[Math.floor(hash(i, 4, 33) * chips.length)];
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const a = Math.atan2(dy, dx), rr = r * (0.75 + 0.35 * Math.sin(a * 3 + i));
      if (dx * dx + dy * dy > rr * rr) continue;
      const X = ((Math.round(cx + dx) % N) + N) % N, Y = ((Math.round(cy + dy) % N) + N) % N;
      const sh = dy < -rr * 0.5 ? 1.06 : dy > rr * 0.5 ? 0.94 : 1;
      p.setc(X, Y, c, sh);
    }
  }
  // the brass dividers between panels
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x % P === 0 || y % P === 0) p.set(x, y, 196, 168, 108);
  // light scuffs where feet go
  for (let i = 0; i < 18; i++) { const x0 = hash(i, 5, 35) * N, y0 = hash(i, 6, 35) * N, a = hash(i, 7, 35) * 6.28; for (let t = 0; t < 26; t++) p.mix(Math.round(x0 + Math.cos(a) * t) % N, Math.round(y0 + Math.sin(a) * t) % N, [190, 182, 168], 0.15); }
  return p;
}
/** painted plaster ceiling, faint board seams */
function plasterPx(): Px {
  const N = 256, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let k = 0.96 + (tvn(x / 11, y / 11, N / 11, 41) - 0.5) * 0.03;
    if (x % 128 === 0 || y % 128 === 0) k *= 0.93;
    p.set(x, y, 244 * k, 242 * k, 236 * k);
  }
  return p;
}
/** fine pale pine: rings along v (the grain axis), pores, a rare knot; tinted per part */
function pinePx(N = 256, s = 51): Px {
  const p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const warp = (tvn(x / 30, y / 60, N / 30, s) - 0.5) * 14 + (tvn(x / 8, y / 90, N / 8, s + 1) - 0.5) * 3;
    const ring = Math.sin(((x + warp) / N) * Math.PI * 2 * 9);
    let k = 0.93 + 0.05 * ring + (ring > 0.92 ? -0.12 : 0) + (tvn(x / 2, y / 14, N / 2, s + 2) - 0.5) * 0.05;
    if (hash(x, Math.floor(y / 3), s) < 0.012) k -= 0.08;
    p.set(x, y, 248 * k, 232 * k, 200 * k);
  }
  return p;
}
/** clean brushed steel: fine streaks along u, a soft sheen band */
function steelPx(): Px {
  const N = 256, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = 0.9 + (tvn(x / 40, y / 0.7, N / 40, 45) - 0.5) * 0.08 + (tvn(x / 3, y / 60, N / 3, 46) - 0.5) * 0.03;
    p.set(x, y, 222 * k, 226 * k, 228 * k);
  }
  return p;
}
/** polished stainless: a bright satin with long fine brushing and the odd faint wipe */
function stainlessPx(): Px {
  const N = 256, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let k = 0.93 + (tvn(x / 64, y / 0.6, N / 64, 47) - 0.5) * 0.06 + (tvn(x / 5, y / 90, N / 5, 48) - 0.5) * 0.02;
    k += 0.03 * Math.sin((x + y * 0.2) / N * Math.PI * 2);
    p.set(x, y, 236 * k, 238 * k, 240 * k);
  }
  for (let i = 0; i < 6; i++) { const x0 = hash(i, 1, 49) * N, y0 = hash(i, 2, 49) * N; for (let t = 0; t < 40; t++) p.mix(Math.round(x0 + t) % N, Math.round(y0 + Math.sin(t / 7) * 3 + N) % N, [255, 255, 255], 0.18); }
  return p;
}
/** polished brass: warm satin with fine turning marks and a soft tarnish bloom */
function brassPx(): Px {
  const N = 256, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let k = 0.92 + (tvn(x / 80, y / 0.8, N / 80, 51) - 0.5) * 0.07 + (tvn(x / 4, y / 70, N / 4, 52) - 0.5) * 0.025;
    const tar = tvn(x / 36, y / 36, N / 36, 53);
    const t = tar > 0.66 ? (tar - 0.66) * 0.9 : 0;
    k -= t * 0.4;
    p.set(x, y, (238 - t * 60) * k, (204 - t * 40) * k, (128 - t * 10) * k);
  }
  return p;
}
/** vitreous enamel: a near-flat glossy cream with the faintest orange peel */
function enamelPx(): Px {
  const N = 128, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = 0.97 + (tvn(x / 6, y / 6, N / 6, 54) - 0.5) * 0.025; p.set(x, y, 250 * k, 248 * k, 242 * k); }
  return p;
}
let cache: FMats | null = null;
/** the shared faceted materials with the apiary's clean surfaces swapped in */
export function apiaryMats(base: FMats): FMats {
  if (cache) return cache;
  const mk = (px: Px, metal: number, rough: number) => new THREE.MeshStandardMaterial({ map: px.tex(), vertexColors: true, flatShading: true, metalness: metal, roughness: rough });
  cache = { ...base, tile: mk(tilePx(), 0.02, 0.22), paint: mk(paintPx(), 0.04, 0.5), floor: mk(terrazzoPx(), 0, 0.34), concrete: mk(plasterPx(), 0, 0.9), wood: mk(pinePx(), 0, 0.6), metal: mk(steelPx(), 0.55, 0.36), chrome: mk(stainlessPx(), 0.7, 0.22), brass: mk(brassPx(), 0.75, 0.3), enamel: mk(enamelPx(), 0.02, 0.16) };
  return cache;
}

// ================================================================== the hive's boards
export const PPM = 640;
/** bare pine for the boxes' insides, edges and the frames: grain across the board (u), propolis where bees go */
export function pineTex(wM: number, hM: number, seed: number, propolis = 0): THREE.CanvasTexture {
  const W = Math.max(8, Math.round(wM * PPM)), H = Math.max(8, Math.round(hM * PPM)), p = new Px(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const warp = (vn(x / 60, y / 14, seed) - 0.5) * 16;
    const ring = Math.sin((y + warp) * 0.42 + seed);
    let k = 0.9 + 0.05 * ring + (ring > 0.93 ? -0.1 : 0) + (vn(x / 18, y / 2, seed + 3) - 0.5) * 0.06;
    let c: [number, number, number] = [236 * k, 206 * k, 158 * k];
    if (propolis) { const pn = vn(x / 22, y / 5, seed + 7) * 0.7 + vn(x / 5, y / 3, seed + 8) * 0.3; if (pn < propolis) { const t = Math.min(1, (propolis - pn) * 6) * 0.5; c = [c[0] + (150 - c[0]) * t, c[1] + (96 - c[1]) * t, c[2] + (44 - c[2]) * t]; } }
    p.setc(x, y, c);
  }
  return p.tex(false);
}
export interface BoardOpts { w: number; h: number; paint: number; seed: number; joints?: 'both' | 'none'; jointPhase?: number; hand?: boolean; chips?: number }
/** one painted face of a hive box (w x h metres, the boards run horizontally) */
export function boardTex(o: BoardOpts): THREE.CanvasTexture {
  const W = Math.round(o.w * PPM), H = Math.round(o.h * PPM), p = new Px(W, H), s = o.seed;
  const paint = rgb(o.paint), wood: [number, number, number] = [204, 160, 104];
  const JW = Math.round(0.022 * PPM), FH = Math.round(0.024 * PPM);
  const fingerOther = (x: number, y: number) => {
    if (o.joints === 'none') return -1;
    const side = x < JW ? 0 : x >= W - JW ? 1 : -1;
    if (side < 0) return -1;
    return (Math.floor(y / FH) + (o.jointPhase ?? 0)) % 2;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // pine under the paint: the grain telegraphs through as faint streaks; brush strokes along the board
    const warp = (vn(x / 70, y / 12, s) - 0.5) * 18;
    const grain = Math.sin((y + warp) * 0.5 + s);
    let k = 1 - 0.05 * Math.max(0, grain) - (grain > 0.95 ? 0.045 : 0) + (vn(x / 40, y / 1.5, s + 1) - 0.5) * 0.05 + (vn(x / 6, y / 6, s + 2) - 0.5) * 0.02;
    // finger joints: the other board's end grain, under the paint, shows as rings; a seam round each finger
    const f = fingerOther(x, y);
    if (f === 1) {
      const cx = x < JW ? -JW * 2 : W + JW * 2, cy = (Math.floor(y / FH) + 0.5) * FH;
      const rr = Math.hypot(x - cx, (y - cy) * 2.2);
      k *= 0.965 + 0.025 * Math.sin(rr * 0.9 + s);
    }
    if (f >= 0) {
      const ly = y % FH, inner = x < JW ? x === JW - 1 : x === W - JW;
      if (ly === 0) k *= 0.8; else if (ly === 1) k *= 1.04;
      if (inner && f === 1) k *= 0.82;
    }
    // soft shading: a touch darker at the foot, lighter at the top edge
    k *= 0.97 + 0.04 * (1 - y / H);
    if (y < 2) k *= 1.05;
    p.setc(x, y, paint, k);
  }
  // propolis and a little wax where the boxes meet (the top edge), a faint tidemark at the foot
  for (let x = 0; x < W; x++) {
    const n = vn(x / 7, 0, s + 5);
    const len = n > 0.6 ? Math.floor((n - 0.6) * 18) : 0;
    for (let y = 0; y < len; y++) p.mix(x, y, [150, 92, 30], 0.55 - y * 0.06);
    if (vn(x / 25, 3, s + 6) > 0.62) for (let y = H - 5; y < H; y++) p.mix(x, y, [120, 104, 84], 0.12);
  }
  // the hand hold: a routed scoop, dark under its top lip, a lit bottom edge
  if (o.hand) {
    const hw = Math.round(0.12 * PPM), hh = Math.round(0.034 * PPM), cx = W / 2, cy = Math.round(H * 0.36);
    for (let y = -hh / 2; y < hh / 2; y++) for (let x = -hw / 2; x < hw / 2; x++) {
      const ex = Math.abs(x) / (hw / 2), ey = Math.abs(y) / (hh / 2);
      if (ex ** 4 + ey ** 2 > 1) continue;
      const t = (y + hh / 2) / hh;
      const X = Math.round(cx + x), Y = Math.round(cy + y);
      const g = 0.38 + 0.55 * t * t;
      const edge = ex ** 4 + ey ** 2 > 0.82;
      p.setc(X, Y, edge && t > 0.6 ? paint : wood, edge && t > 0.6 ? 1.08 : g);
    }
    for (let x = -hw / 2 + 4; x < hw / 2 - 4; x++) { p.mix(Math.round(cx + x), Math.round(cy - hh / 2) - 1, [40, 30, 20], 0.35); }
  }
  // chips: the paint gone back to bare pine at the edges and corners, a lit lip of paint round each
  const nC = o.chips ?? 6;
  for (let i = 0; i < nC; i++) {
    const edge = Math.floor(hash(i, 1, s) * 4);
    const cx = edge === 0 ? hash(i, 2, s) * W : edge === 1 ? hash(i, 2, s) * W : edge === 2 ? 2 : W - 3;
    const cy = edge === 0 ? 1 : edge === 1 ? H - 2 : hash(i, 3, s) * H;
    const r = 3 + hash(i, 4, s) * 8;
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) {
      const a = Math.atan2(dy, dx), rr = r * (0.6 + 0.6 * vn(Math.cos(a) * 2 + i, Math.sin(a) * 2, s + 9));
      const d = Math.hypot(dx, dy);
      const X = Math.round(cx + dx), Y = Math.round(cy + dy);
      if (d < rr) { const g = 0.92 + 0.08 * Math.sin((Y + vn(X / 30, Y / 10, s) * 10) * 0.5); p.setc(X, Y, wood, g); }
      else if (d < rr + 1.2) p.mix(X, Y, [255, 255, 250], 0.25);
    }
  }
  return p.tex(false);
}
/** a board's end: the box-joint fingers seen edge on (painted fingers and end grain alternating) */
export function endTex(h: number, paint: number, seed: number, phase = 0): THREE.CanvasTexture {
  const W = Math.round(0.022 * PPM), H = Math.round(h * PPM), FH = Math.round(0.024 * PPM), p = new Px(W, H), c = rgb(paint);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = Math.floor(y / FH), ly = y % FH;
    let col = c, g = 0.98;
    if ((k + phase) % 2) { const rr = Math.hypot(x - W * 1.6, (ly - FH / 2) * 1.6); g = 0.94 + 0.04 * Math.sin(rr * 1.1 + seed); }
    if (ly === 0) g *= 0.8;
    p.setc(x, y, col, g);
  }
  return p.tex(false);
}
/** galvanised sheet: spangles (crystal cells with their own sheen), a crease line inset, light scratches, a few rivets */
export function galvTex(wM: number, hM: number, seed: number, crease = 0): THREE.CanvasTexture {
  const W = Math.round(wM * 560), H = Math.round(hM * 560), p = new Px(W, H);
  const n = Math.round(W * H / 900), seeds: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) seeds.push([hash(i, 1, seed) * W, hash(i, 2, seed) * H, 0.84 + hash(i, 3, seed) * 0.12, hash(i, 4, seed) * Math.PI]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let b = 1e9, b2 = 1e9, bi = 0;
    for (let i = 0; i < n; i++) { const dx = x - seeds[i][0], dy = y - seeds[i][1], d = dx * dx + dy * dy; if (d < b) { b2 = b; b = d; bi = i; } else if (d < b2) b2 = d; }
    const S = seeds[bi];
    const along = (x - S[0]) * Math.cos(S[3]) + (y - S[1]) * Math.sin(S[3]);
    let k = S[2] + 0.025 * Math.sin(along * 0.9) * Math.sin(along * 0.23);
    if (Math.sqrt(b2) - Math.sqrt(b) < 1.2) k *= 0.96;
    k += (vn(x / 3, y / 3, seed + 5) - 0.5) * 0.02;
    if (crease && (Math.abs(x - crease) < 1 || Math.abs(y - crease) < 1 || Math.abs(x - (W - crease)) < 1 || Math.abs(y - (H - crease)) < 1)) k *= 0.82;
    p.set(x, y, 214 * k, 220 * k, 222 * k);
  }
  for (let i = 0; i < 9; i++) { const x0 = hash(i, 7, seed) * W, y0 = hash(i, 8, seed) * H, a = hash(i, 9, seed) * 6.28, l = 20 + hash(i, 10, seed) * 60; for (let t = 0; t < l; t++) p.mix(Math.round(x0 + Math.cos(a) * t), Math.round(y0 + Math.sin(a) * t), [250, 252, 252], 0.3); }
  return p.tex(false);
}

// ================================================================== the pots, the soil, the leaves
/** terracotta: warm clay, a fine grit, the thrown rings, a pale salt bloom near the rim */
export function clayTex(seed: number): THREE.CanvasTexture {
  const W = 128, H = 128, p = new Px(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let k = 0.92 + 0.04 * Math.sin(y * 0.9 + vn(x / 20, y / 6, seed) * 3) + (hash(x, y, seed) - 0.5) * 0.06;
    let c: [number, number, number] = [206 * k, 112 * k, 72 * k];
    if (y < 16 && vn(x / 10, y / 5, seed + 1) > 0.55) c = [c[0] * 1.12 + 18, c[1] * 1.15 + 22, c[2] * 1.2 + 26];
    p.setc(x, y, c);
  }
  return p.tex(true);
}
export function soilTex(): THREE.CanvasTexture {
  const N = 96, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = 0.7 + tvn(x / 3, y / 3, N / 3, 61) * 0.5 + (hash(x, y, 62) < 0.04 ? 0.5 : 0);
    p.set(x, y, 74 * k, 54 * k, 38 * k);
  }
  return p.tex(true);
}
/** leaves on alpha: lavender's grey-green needles, clover's trefoil with its pale chevrons, foxglove's broad wrinkled leaf */
export function leafTex(kind: 'lav' | 'clover' | 'fox'): THREE.CanvasTexture {
  const W = 64, H = 64, p = new Px(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, 0, 0, 0, 0);
  const put = (x: number, y: number, c: [number, number, number], k: number) => p.set(x, y, c[0] * k, c[1] * k, c[2] * k, 255);
  if (kind === 'lav') {
    const c = rgb(0x8aa48a);
    for (let y = 2; y < 62; y++) { const w = 3.2 * Math.sin((y / 62) * Math.PI) + 0.6; for (let x = Math.round(32 - w); x <= Math.round(32 + w); x++) put(x, y, c, x === 32 ? 0.82 : 0.96 + (x - 32) * 0.02); }
  } else if (kind === 'clover') {
    const c = rgb(0x4e8a3a), chev = rgb(0xc8e0b8);
    const lob = (ang: number) => { const ox = 32 + Math.cos(ang) * 14, oy = 34 + Math.sin(ang) * 14; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - ox, dy = y - oy, rx = dx * Math.cos(-ang) - dy * Math.sin(-ang), ry = dx * Math.sin(-ang) + dy * Math.cos(-ang); const heart = (rx / 15) ** 2 + (ry / 12) ** 2 - (rx > 8 ? Math.max(0, 1 - Math.abs(ry) / 4) * 0.5 : 0); if (heart <= 1) { const ch = Math.abs(Math.abs(ry) - (rx + 4) * 0.5) < 1.3 && rx > -6 && rx < 4; put(x, y, ch ? chev : c, 0.92 + (vn(x / 4, y / 4, 70) - 0.5) * 0.12 + (Math.abs(ry) < 0.8 ? -0.12 : 0)); } } };
    lob(-Math.PI / 2); lob(Math.PI / 6); lob(Math.PI * 5 / 6);
  } else {
    const c = rgb(0x5a8a42);
    for (let y = 2; y < 62; y++) { const t = y / 62, w = 26 * Math.sin(Math.pow(t, 0.8) * Math.PI) * (1 - t * 0.35); for (let x = Math.round(32 - w); x <= Math.round(32 + w); x++) { const vein = x === 32 || Math.abs(Math.abs(x - 32) - (y - 4) * 0.55 % 9) < 0.6; put(x, y, c, (vein ? 1.12 : 0.9) + (vn(x / 3, y / 3, 71) - 0.5) * 0.18); } }
  }
  const t = p.tex(false);
  return t;
}
/** the feeder lid: a galvanised disc punched with a ring of fine holes */
export function lidTex(): THREE.CanvasTexture {
  const N = 96, p = new Px(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot(x - N / 2, y - N / 2);
    let k = 0.86 + 0.06 * Math.sin(r * 0.5) + (hash(x, y, 81) - 0.5) * 0.04;
    if (r > N / 2 - 6) k *= 0.88 + 0.12 * Math.sin(r * 2.2);
    p.set(x, y, 206 * k, 210 * k, 212 * k);
  }
  // punched holes: a dark well, a bright burr on the lower lip where the punch pushed the tin through
  const hole = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d2 = dx * dx + dy * dy, X = Math.round(cx + dx), Y = Math.round(cy + dy);
      if (d2 <= 6) p.set(X, Y, 26 + dy * 3, 20 + dy * 3, 10);
      else if (d2 <= 12) { const lit = dy > 0 ? 1.18 : 0.72; const c = p.get(X, Y); p.set(X, Y, c[0] * lit, c[1] * lit, c[2] * lit); }
    }
  };
  hole(N / 2, N / 2);
  for (let ring = 0; ring < 2; ring++) {
    const rr = 13 + ring * 14, n = 6 + ring * 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + ring * 0.26; hole(N / 2 + Math.cos(a) * rr, N / 2 + Math.sin(a) * rr); }
  }
  return p.tex(false);
}
/** the window's view: a soft summer sky over a hedge and the tops of trees (seen through frosted lower panes) */
export function windowTex(): THREE.CanvasTexture {
  const W = 256, H = 160, p = new Px(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / H;
    let c: [number, number, number] = [196 + t * 50, 222 + t * 26, 246 + t * 6];
    const cloud = vn(x / 26, y / 9, 91) * 0.7 + vn(x / 9, y / 4, 92) * 0.3;
    if (t < 0.5 && cloud > 0.62) { const k = Math.min(1, (cloud - 0.62) * 4); c = [c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k]; }
    const tree = 0.52 + 0.12 * vn(x / 14, 0, 93) + 0.06 * vn(x / 4, 1, 94);
    if (t > tree) { const k = 0.8 + vn(x / 3, y / 3, 95) * 0.3; c = [120 * k, 160 * k, 104 * k]; if (t > 0.8) c = [c[0] * 0.92, c[1] * 0.95, c[2] * 0.9]; }
    // the lower panes are frosted: lift and soften
    if (t > 0.62) c = [c[0] * 0.45 + 140, c[1] * 0.45 + 140, c[2] * 0.45 + 138];
    p.setc(x, y, c);
  }
  return p.tex(false, false);
}
/** the window cookie for the sun's spot: bright panes, dark mullions (2 x 4 lights) */
export function windowCookie(): THREE.CanvasTexture {
  const W = 128, H = 128, p = new Px(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ix = x - 14, iy = y - 30;
    const inWin = ix >= 0 && ix < 100 && iy >= 0 && iy < 68;
    const bar = inWin && ((ix % 25) < 2 || Math.abs(iy - 34) < 1.5);
    const v = inWin && !bar ? 255 : 0;
    p.set(x, y, v, v * 0.97, v * 0.9);
  }
  const t = p.tex(false, false);
  return t;
}
