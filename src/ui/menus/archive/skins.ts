// THE SCENES' SURFACES (round 41): hand-pixelled 128 px surfaces for walls, floors and ceilings: the backrooms' own
// (wallpaper, damp carpet, ceiling tile), each wing's, and the insides of slabs where a wall is broken open. Several
// come straight from the menu rooms' kit (scene/pixtex.ts).
import * as THREE from 'three';
import { PixelCanvas, makeRamp, scaleHex } from '../../../gfx/pixel';
import { Rng, tileFbm } from '../../../core/rng';
import type { FKey, FMats } from '../scene/pixtex';

export const SKINS = ['white', 'wallpaper', 'carpet', 'ceiling', 'tile', 'concrete', 'floor', 'metal', 'paint', 'rust', 'wood', 'hazard', 'brick', 'core', 'damask', 'checker', 'planks', 'corrugated', 'insulation', 'pool', 'duct', 'grille', 'files', 'soil', 'steeldoor', 'panel', 'mesh', 'wallpaper2', 'haze', 'cable'] as const;
export type Skin = typeof SKINS[number];
export const SKIN: Record<Skin, number> = Object.fromEntries(SKINS.map((k, i) => [k, i])) as never;
/** metres one repeat covers */
export const SREP: Partial<Record<Skin, number>> = { wallpaper: 2, wallpaper2: 2, carpet: 2, ceiling: 1.2, tile: 1.2, concrete: 1.8, floor: 1.8, metal: 0.8, paint: 0.8, rust: 0.8, wood: 0.7, hazard: 0.4, brick: 1.6, core: 1.4, damask: 1.8, checker: 1.6, planks: 1.6, corrugated: 1.2, insulation: 0.9, pool: 1, duct: 1, grille: 0.5, files: 1, soil: 0.9, steeldoor: 2.2, panel: 1.6, mesh: 0.5, cable: 0.4, white: 1, haze: 8 };

const N = 128;
type P = PixelCanvas;
const ramp = (c: number, o: { spread?: number; hueShift?: number } = {}) => makeRamp(c, 7, { spread: 0.5, hueShift: 0.04, ...o });
const PAINT: Partial<Record<Skin, (p: P, r: Rng) => void>> = {
  white(p) { p.fill(0xffffff); },
  wallpaper(p, r) {
    // the backrooms' yellow: pressed stripes with a chevron run between them, damp climbing from the skirting
    const R = ramp(0xd9b64a, { spread: 0.34 });
    p.fillRamp(R, (x, y) => 0.6 + tileFbm(x, y, N, N, 4, 3, 3) * 0.2 - 0.1 + ((x % 16) < 2 ? -0.24 : (x % 16) === 2 ? 0.16 : 0) + ((((x % 16) - 9) ** 2 < 26 && ((y + Math.abs((x % 16) - 9)) % 12) < 2) ? -0.17 : 0), 0.5);
    for (let i = 0; i < 10; i++) p.stain(r.int(0, N), r.int(0, N), r.int(4, 13), 0x8a6a28, 0x6e5220, i);
    p.drips(r, 0x7a5a24, 9, 0, 40, 0.3);
    for (let x = 0; x < N; x++) if (r.chance(0.5)) p.blend(x, r.int(0, N), 0xfff0b0, 0.3);
    p.grime(0x6a4e1e, 0.4, 4, 17, 0.6);
  },
  wallpaper2(p, r) {
    const R = ramp(0xc9a85a, { spread: 0.3 });
    p.fillRamp(R, (x, y) => 0.58 + tileFbm(x, y, N, N, 8, 2, 23) * 0.2 - 0.1 + ((x % 32) < 1 ? -0.3 : 0) + (((x * 3 + y) % 32) < 2 && ((x * 3 - y + 960) % 32) < 14 ? -0.12 : 0), 0.5);
    for (let i = 0; i < 4; i++) { const x = r.int(0, 3) * 32 + r.int(1, 14), y = r.int(0, N), w = r.int(6, 14), h = r.int(16, 46); for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) if (j < h - 4 || (k * 5 + j * 3) % 7 < 4) p.blend(x + k, y + j, 0x9a8a62, 0.55); for (let j = 0; j < h; j++) { p.blend(x + w, y + j, 0x5e4a22, 0.8); p.blend(x - 1, y + j, 0xe8d090, 0.5); } for (let k = 0; k < w; k++) { p.set(x + k, y + h, 0xe0c880); p.blend(x + k, y + h + 1, 0x5e4a22, 0.8); } }
    p.grime(0x5e4a22, 0.5, 4, 5, 0.55);
  },
  carpet(p, r) {
    const R = ramp(0xa8883e, { spread: 0.42 });
    p.fillRamp(R, (x, y) => 0.46 + tileFbm(x, y, N, N, 64, 1, 7) * 0.35 - 0.12 + tileFbm(x, y, N, N, 6, 3, 9) * 0.3 - 0.15, 0.9);
    for (let i = 0; i < 900; i++) { const x = r.int(0, N), y = r.int(0, N); p.set(x, y, R[r.int(1, 6)]); p.blend(x, y + 1, R[0], 0.4); }
    for (let i = 0; i < 5; i++) p.ditherBlob(r.int(0, N), r.int(0, N), r.int(8, 22), r.int(6, 14), 0x5e4a20, 0.8);
  },
  ceiling(p, r) {
    const R = ramp(0xcfc6a4, { spread: 0.3 });
    p.fillRamp(R, (x, y) => 0.62 + tileFbm(x, y, N, N, 16, 2, 5) * 0.14 - 0.07, 0.5);
    for (let i = 0; i < 700; i++) p.blend(r.int(0, N), r.int(0, N), 0x6a6248, 0.55);
    for (let k = 0; k < N; k += 64) for (let i = 0; i < N; i++) { p.set(i, k, 0x8a8468); p.set(i, k + 1, 0xf0ead0); p.set(i, k + 2, 0x7a745a); p.set(k, i, 0x8a8468); p.set(k + 1, i, 0xf0ead0); p.set(k + 2, i, 0x7a745a); }
    for (let i = 0; i < 4; i++) p.stain(r.int(0, N), r.int(0, N), r.int(6, 16), 0x9a7a3a, 0x7a5a28, i + 40);
  },
  brick(p, r) {
    const R = ramp(0x8a4a34, { spread: 0.6 });
    for (let by = 0; by < 16; by++) for (let bx = -1; bx < 8; bx++) {
      const o = (by % 2) * 8, v = r.float(-0.16, 0.14);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const X = bx * 16 + o + x, Y = by * 8 + y; if (x === 15 || y === 7) p.set(X, Y, 0x4a443a); else p.set(X, Y, R[Math.max(0, Math.min(6, Math.round((0.55 + v + (y === 0 ? 0.14 : y > 5 ? -0.14 : 0) + tileFbm(X, Y, N, N, 32, 1, 3) * 0.2 - 0.1) * 6)))]); }
    }
    p.grime(0x3a2a20, 0.3, 4, 9, 0.6); p.drips(r, 0xc8c0a8, 5, 0, 30, 0.25);
  },
  core(p, r) {
    // the slab sawn through: aggregate in grey-brown concrete, the bars' bright ends
    const R = ramp(0x7a7260, { spread: 0.45 });
    p.fillRamp(R, (x, y) => 0.4 + tileFbm(x, y, N, N, 8, 3, 31) * 0.3 - 0.1, 0.7);
    for (let i = 0; i < 210; i++) { const x = r.int(0, N), y = r.int(0, N), a = r.int(1, 4), c = [0x9a8e74, 0x5e5648, 0xb0a488, 0x4e4a42][r.int(0, 4)] ?? 0x9a8e74; p.ellipse(x, y, a, Math.max(1, a - r.int(0, 2)), c); p.blend(x - 1, y - a, 0xd8ccb0, 0.6); }
    for (const [x, y] of [[20, 34], [52, 30], [84, 36], [116, 32], [36, 96], [68, 100], [100, 94]]) { p.circle(x, y, 3, 0x3a2418); p.circle(x, y, 2, 0xb87a4a); p.set(x - 1, y - 1, 0xf0c090); for (let j = 3; j < 14; j++) p.blend(x, y + j, 0x6a3418, 0.5 * (1 - j / 14)); }
  },
  damask(p, r) {
    const A = ramp(0x7a2e34, { spread: 0.4 }), B = 0xb8683e;
    p.fillRamp(A, (x, y) => 0.5 + tileFbm(x, y, N, N, 8, 2, 3) * 0.2 - 0.1 + ((x % 64) < 1 ? -0.2 : 0), 0.5);
    for (let k = 0; k < 8; k++) { const cx = (k % 2) * 64 + 32, cy = Math.floor(k / 2) * 32 + ((k % 2) * 16); for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2, q = 9 + Math.cos(t * 4) * 5; p.blend(cx + Math.cos(t) * q, cy + Math.sin(t) * q * 1.2, B, 0.8); } p.ellipse(cx, cy, 2, 4, B); p.set(cx, cy - 2, 0xf0b070); }
    p.grime(0x2a1014, 0.45, 4, 9, 0.6); p.drips(r, 0x2e1216, 6, 0, 30, 0.3);
  },
  checker(p, r) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = ((x >> 5) + (y >> 5)) % 2, e = (x & 31) === 0 || (y & 31) === 0, n = tileFbm(x, y, N, N, 16, 2, 7); p.set(x, y, e ? 0x3a362e : scaleHex(d ? 0xdcd6c0 : 0x9a4a3a, 0.82 + n * 0.3)); }
    p.grime(0x4a3e2a, 0.3, 4, 3, 0.6);
    for (let i = 0; i < 30; i++) { const x = r.int(0, N), y = r.int(0, N), l = r.int(3, 10); for (let k = 0; k < l; k++) p.blend(x + k, y + (k >> 2), 0x2a2620, 0.35); }
  },
  planks(p, r) {
    for (let b = 0; b < 8; b++) { const R = ramp([0xa8804c, 0x9a7240, 0xb48c58, 0x8e6a3c][r.int(0, 4)] ?? 0xa8804c, { spread: 0.45 }); const sd = r.int(1, 99); for (let y = 0; y < 16; y++) for (let x = 0; x < N; x++) p.set(x, b * 16 + y, y === 15 ? 0x2e2214 : R[Math.max(0, Math.min(6, Math.round((0.5 + (y === 0 ? 0.2 : 0) + (tileFbm(x, y * 6 + sd, N, N, 4, 3, sd) - 0.5) * 0.7) * 6)))]); const j = r.int(10, 118); p.vline(j, b * 16, b * 16 + 14, 0x2e2214); for (const q of [j - 4, j + 4]) { p.set(q, b * 16 + 4, 0x3a3a3a); p.set(q, b * 16 + 11, 0x3a3a3a); } }
  },
  corrugated(p, r) {
    const R = ramp(0x8a9294, { spread: 0.7 });
    p.fillRamp(R, (x, y) => 0.5 + Math.sin(((x % 16) / 16) * Math.PI * 2) * 0.3 + tileFbm(x, y, N, N, 8, 2, 4) * 0.14 - 0.07, 0.4);
    for (let i = 0; i < 12; i++) { const x = r.int(0, 8) * 16 + 4, y = r.int(0, N); p.circle(x, y, 1, 0x3a3e40); for (let j = 1; j < r.int(8, 30); j++) p.blend(x, y + j, 0x8a4a24, 0.45); }
    p.grime(0x4a3420, 0.45, 4, 9, 0.6);
  },
  insulation(p, r) {
    const R = ramp(0xd88a86, { spread: 0.4 });
    p.fillRamp(R, (x, y) => 0.5 + tileFbm(x, y, N, N, 16, 3, 3) * 0.6 - 0.3, 1);
    for (let i = 0; i < 260; i++) { const x = r.int(0, N), y = r.int(0, N); p.set(x, y, 0xf6c0b4); p.blend(x + 1, y + 1, 0x8a4a4a, 0.6); }
  },
  pool(p, r) {
    const R = ramp(0x8ed4d0, { spread: 0.36 });
    for (let ty = 0; ty < 16; ty++) for (let tx = 0; tx < 16; tx++) { const v = r.float(-0.14, 0.14); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) p.set(tx * 8 + x, ty * 8 + y, x === 7 || y === 7 ? 0xd8e4d4 : R[Math.max(0, Math.min(6, Math.round((0.56 + v + (x + y < 2 ? 0.2 : 0) - y * 0.01) * 6)))]); }
    p.grime(0x4a6a50, 0.4, 4, 3, 0.62);
  },
  duct(p, r) {
    const R = ramp(0xa4a8a0, { spread: 0.5 });
    p.fillRamp(R, (x, y) => 0.52 + ((x + y) % 64 < 2 ? 0.2 : (x + y) % 64 < 4 ? -0.16 : 0) + ((x - y + 256) % 64 < 2 ? 0.14 : 0) + tileFbm(x, y, N, N, 8, 3, 13) * 0.26 - 0.13, 0.7);
    for (let i = 0; i < N; i++) { p.set(0, i, 0x33362f); p.set(1, i, 0xdadcd0); p.set(2, i, 0x6a6e66); }
    for (let i = 6; i < N; i += 12) { p.set(5, i, 0x3a3e38); p.set(5, i - 1, 0xe8ead8); }
    p.drips(r, 0x6a4424, 7, 0, 30, 0.4);
  },
  grille(p) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = x < 6 || y < 6 || x > N - 7 || y > N - 7; p.set(x, y, e ? (x < 2 || y < 2 ? 0xb8bcb0 : 0x7a7e76) : (y % 12) < 5 ? ((y % 12) === 0 ? 0xc4c8bc : 0x82867c) : 0x0c0c0a); } },
  files(p, r) {
    p.fill(0x1a1610);
    for (let s = 0; s < 4; s++) { const y0 = s * 32; p.rect(0, y0 + 28, N, 4, 0x6a5232); p.hline(0, N, y0 + 28, 0xa8865a); let x = 0; while (x < N) { const w = r.int(2, 7), h = r.int(15, 26), c = [0xb8a070, 0x8a3a30, 0x3e5e52, 0xd8ccaa, 0x5a4a6a, 0x9a7a3a, 0x2e4a6a, 0xc8b890][r.int(0, 8)] ?? 0xb8a070; if (r.chance(0.9)) { p.rect(x, y0 + 28 - h, w, h, c); p.vline(x, y0 + 28 - h, y0 + 27, scaleHex(c, 1.25)); p.vline(x + w - 1, y0 + 28 - h, y0 + 27, scaleHex(c, 0.6)); if (w > 3) p.rect(x + 1, y0 + 32 - h, w - 2, 3, 0xf0e8d0); } x += w; } }
  },
  soil(p, r) {
    const R = ramp(0x5a3e24, { spread: 0.6 });
    p.fillRamp(R, (x, y) => 0.45 + tileFbm(x, y, N, N, 16, 3, 3) * 0.6 - 0.3, 1);
    for (let i = 0; i < 160; i++) { const x = r.int(0, N), y = r.int(0, N); p.set(x, y, r.chance(0.3) ? 0x9ab05a : 0xa8865a); p.blend(x, y + 1, 0x20140a, 0.7); }
  },
  steeldoor(p, r) {
    const R = ramp(0x6a7a62, { spread: 0.5 });
    p.fillRamp(R, (x, y) => 0.52 + tileFbm(x, y, N, N, 8, 3, 5) * 0.2 - 0.1, 0.6);
    for (const [x, y, w, h] of [[10, 10, 108, 48], [10, 70, 108, 48]]) { p.strokeRect(x, y, w, h, 0x2e362a); p.strokeRect(x + 1, y + 1, w - 2, h - 2, 0xa0ae92); }
    for (let i = 0; i < 128; i += 14) for (const x of [4, 123]) { p.circle(x, i + 5, 1, 0x33392e); p.set(x - 1, i + 4, 0xc0ccb0); }
    for (let i = 0; i < 40; i++) p.ditherBlob(r.int(0, N), r.int(60, N), r.int(1, 5), r.int(1, 4), 0x7a4424, 0.8);
    p.drips(r, 0x6a3a20, 9, 40, 50, 0.45);
  },
  panel(p, r) {
    const R = ramp(0x9aa2a8, { spread: 0.4 });
    p.fillRamp(R, (x, y) => 0.56 + tileFbm(x, y, N, N, 4, 3, 5) * 0.16 - 0.08 - ((y % 64) / 64) * 0.08, 0.5);
    for (let k = 0; k < N; k += 64) for (let i = 0; i < N; i++) { p.set(i, k, 0x3e4448); p.set(i, k + 1, 0xd8e0e4); p.set(k, i, 0x3e4448); p.set(k + 1, i, 0xd8e0e4); }
    for (let y = 6; y < N; y += 52) for (let x = 6; x < N; x += 52) { p.circle(x, y, 1, 0x4a5054); p.set(x, y - 1, 0xeef4f6); }
    for (let i = 0; i < 24; i++) { const x = r.int(0, N), y = r.int(0, N), l = r.int(4, 16); for (let k = 0; k < l; k++) p.blend(x + k, y, 0xd8e0e4, 0.35); }
  },
  mesh(p) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (x + y) % 16, b = (x - y + 256) % 16; p.set(x, y, a < 2 || b < 2 ? (a === 0 || b === 0 ? 0xc0c4b8 : 0x70746a) : 0x14130f); } },
  haze(p) { p.fillRamp(ramp(0xb89a4e, { spread: 0.2 }), (x, y) => 0.5 + tileFbm(x, y, N, N, 3, 4, 77) * 0.6 - 0.3, 0.2); },
  cable(p) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) p.set(x, y, [0x2a2a2c, 0x5a5a5c, 0x8a8a8a, 0x4a4a4c, 0x1e1e20][Math.floor((y % 10) / 2)]); },
};

const CALM: Partial<Record<Skin, number>> = { floor: 0.42, concrete: 0.5, metal: 0.55, paint: 0.4, tile: 0.8 };
/** a picture's pixels, its wear laid down softer (the kit's surfaces are made for things the size of a hand) */
function calm(d: Uint8ClampedArray, q: number) { const m = [0, 0, 0]; for (let j = 0; j < d.length; j += 4) for (let e = 0; e < 3; e++) m[e] += d[j + e]; for (let e = 0; e < 3; e++) m[e] /= d.length / 4; for (let j = 0; j < d.length; j += 4) for (let e = 0; e < 3; e++) d[j + e] = m[e] + (d[j + e] - m[e]) * q; }
/** the scenes' materials: the lab kit's own and every surface here, spread over walls and floors as `s_<skin>` */
export type SKey = FKey | `s_${Skin}` | 'decal' | 'light';
export type SMats = FMats & Record<string, THREE.Material>;
const ROUGH: Partial<Record<Skin, [number, number]>> = { tile: [0.05, 0.34], pool: [0.05, 0.28], checker: [0.02, 0.4], duct: [0.55, 0.42], panel: [0.35, 0.5], corrugated: [0.4, 0.52], steeldoor: [0.35, 0.5], concrete: [0, 0.82], floor: [0, 0.5], wood: [0, 0.6], planks: [0, 0.68], metal: [0.45, 0.48], grille: [0.4, 0.5], mesh: [0.4, 0.5] };
export function* skinMats(mats: FMats, low: boolean): Generator<void, SMats> {
  const out = { ...mats } as SMats, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingEnabled = false;
  for (const k of SKINS) {
    const own = PAINT[k]; const to = document.createElement('canvas'); to.width = to.height = N; const g = to.getContext('2d')!;
    if (own) { const p = new PixelCanvas(N, N); own(p, new Rng('arch:' + k)); g.putImageData(p.toImageData(), 0, 0); }
    else { const img = (mats[k as keyof FMats] as THREE.MeshLambertMaterial | undefined)?.map?.image as HTMLCanvasElement | undefined; c.clearRect(0, 0, N, N); if (img) for (let y = 0; y < N; y += img.height) for (let x = 0; x < N; x += img.width) c.drawImage(img, x, y); const d = c.getImageData(0, 0, N, N); if (CALM[k]) calm(d.data, CALM[k]!); g.putImageData(d, 0, 0); }
    const t = new THREE.CanvasTexture(to); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    const [metalness, roughness] = ROUGH[k] ?? [0, 0.85]; out['s_' + k] = low ? new THREE.MeshLambertMaterial({ map: t, vertexColors: true, flatShading: true }) : new THREE.MeshStandardMaterial({ map: t, vertexColors: true, flatShading: true, metalness, roughness }); yield;
  }
  return out;
}
export function disposeSkinMats(m: SMats) { for (const k of Object.keys(m)) if (k.startsWith('s_') || k === 'decal') { (m[k] as THREE.MeshLambertMaterial).map?.dispose(); m[k].dispose(); } }
