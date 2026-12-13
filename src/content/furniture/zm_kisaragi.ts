// Kisaragi (round 37, src/world/gen/z_kisaragi.ts): the materials and the street furniture of the old
// country street at the end of the last train. Always ōmagatoki here: the hour the light goes.
//   floors     worn asphalt, granite setts, moss with fallen maple leaves, raked shrine gravel, packed
//              earth, tatami, the shop's cement doma, the pond's mud bed, a rice paddy, weathered planks
//   walls      machiya fronts (koshi lattice under ochre plaster), yakisugi board, the shop's plaster
//              over wainscot, a mossy ishigaki stone wall; kawara tile caps
//   street     machiya blocks with tiled roofs, a kura, eaves and noren, red and white chōchin, the
//              power poles, the vending machines, post box, bicycles, trash bags under crow nets, beer
//              crates, boxes, broken umbrellas, potted plants, drains, benches, a tanuki, jizō, a well
//   nature     maple, persimmon, cherry, black pine, the sacred camphor (the drop tree), bamboo,
//              hydrangea, higanbana, reeds, lily pads, mossy rocks
//   shrine     torii great and small, stone lanterns, fox guardians, the hall, the offering box, the
//              water pavilion, the ema board (the street's rules as pictures), omikuji, a hokora, graves,
//              the kappa's shrine at the pond, salt cones, the nurikabe (an inhabitant that is a wall)
//   station    the platform, rails into the fog, the tram, a clock
// Texture prefix: jp_
import * as THREE from 'three';
import { defObj } from '../../world/objects';
import { defFloor, defWall, wallpaperId, WALL_H } from '../../world/defs';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { FLOOR_GLOSS } from '../../gfx/wetmap';
import { makeRamp, mixHex, ph, tileFbm, hashf, fillNoise, woodFill, rod, torus, rockBlob, disc, discY, pushSeg } from './b_common';
import type { PixelCanvas } from '../../gfx/pixel';
import { leafAt, scatterLeaves, fern, weed, mossPad, spiderLily, reeds, pineNeedles, chips, leaf, tube, ttube, pushNormal, coil, lathe, sculpt, limb as klimb, ribbon, rbox, strip, eyeball, eyelid, type LeafKind } from './zm_kisaragi_kit';
import type { ModelBuilder, TexSpec } from '../../gfx/modelBuilder';
import { blBuild } from '../../items/glbModels';

const T = ['kisaragi', 'jp'];
type MB = ModelBuilder;
const WALL_PX = Math.round(WALL_H * 32);

// ================================================================ painters
function leafBlob(pc: PixelCanvas, base: number, seed: number, holes = 0.06, dots: number[] = [], dotN = 6, spread = 0.55, solid = false) {
  pc.wrap = solid;
  const R = makeRamp(base, 6, { hueShift: 0.06, spread });
  const W = pc.w, H = pc.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x + 0.5 - W / 2) / (W / 2), dy = (y + 0.5 - H / 2) / (H / 2);
    const d = Math.pow(Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dy), 2.6), 1 / 2.6);
    const n = tileFbm(x, y, W, H, 4, 2, seed);
    if (!solid && d > 0.97 - n * 0.42) continue;
    if (!solid && d < 0.8 && tileFbm(x, y, W, H, 6, 1, seed + 3) > 1 - holes) continue;
    const cx = Math.floor((x + (Math.floor(y / 3) % 2) * 1.5) / 3), cy = Math.floor(y / 3);
    const lv = hashf(cx, cy, seed);
    const lx = (x + (Math.floor(y / 3) % 2) * 1.5) % 3, ly = y % 3;
    let k = 1 + Math.floor(lv * 2.6) + (lx < 1 && ly < 1 ? 1 : 0) - (lx >= 2 && ly >= 2 ? 1 : 0);
    k += solid ? (n > 0.6 ? 1 : n < 0.4 ? -1 : 0) - (hashf(cx, cy, seed + 9) < 0.18 ? 1 : 0) : Math.round((0.5 - y / H) * 1.6) + (n > 0.55 ? 1 : 0);
    pc.set(x, y, R[Math.max(0, Math.min(5, k))]);
  }
  for (let k = 0; k < dots.length * dotN; k++) {
    const x = Math.floor(hashf(k, 1, seed) * W), y = Math.floor(hashf(k, 2, seed) * H);
    if (pc.alpha(x, y) > 0) { pc.set(x, y, dots[k % dots.length]); if (x + 1 < W && pc.alpha(x + 1, y) > 0) pc.set(x + 1, y, mixHex(dots[k % dots.length], 0x000000, 0.25)); }
  }
}
// ---------------------------------------------------------------- 37c: sprays for cut-out foliage cards
// Each spray is a clump seen from above: separate leaves or flowers on a few twigs, with clear gaps between them
// (the foliage pass cuts the empty pixels away), so a crown built from many of them shows sky and branches.
const inPc = (pc: PixelCanvas, x: number, y: number) => x >= 0 && y >= 0 && x < pc.w && y < pc.h;
/** a seven-lobed maple leaf at (cx, cy), radius R, the tip lobe pointing along a */
function mapleLeaf(pc: PixelCanvas, cx: number, cy: number, R: number, a: number, base: number) {
  const Rm = makeRamp(base, 6, { hueShift: 0.05, spread: 0.55 });
  for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) {
    if (!inPc(pc, x, y)) continue;
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx) - a;
    const f = 0.5 + 0.5 * Math.cos(th * 7), edge = R * (0.38 + 0.62 * Math.pow(f, 0.6));
    if (r > edge) continue;
    let k = 3 + (dx * -0.55 + dy * -0.8 > 0 ? 1 : 0) - (r > edge - 1.1 ? 1 : 0) - (r < R * 0.28 ? 1 : 0);
    if (f > 0.94 && r > 0.7 && r < edge - 0.9) k = 1;
    pc.set(x, y, Rm[Math.max(0, Math.min(5, k))]);
  }
  for (let t = 0; t < R * 0.8; t++) { const X = Math.round(cx - Math.cos(a) * (R * 0.4 + t)), Y = Math.round(cy - Math.sin(a) * (R * 0.4 + t)); if (inPc(pc, X, Y) && pc.alpha(X, Y) === 0) pc.set(X, Y, mixHex(base, 0x2a1408, 0.55)); }
}
/** a pointed oval leaf (persimmon, hydrangea): base at (cx, cy), length L along a, half-width W; serrated edge */
function ovalLeaf(pc: PixelCanvas, cx: number, cy: number, L: number, W: number, a: number, base: number, serr = false) {
  const Rm = makeRamp(base, 6, { hueShift: 0.04, spread: 0.5 }), ca = Math.cos(a), sa = Math.sin(a);
  for (let y = Math.floor(cy - L - 1); y <= Math.ceil(cy + L + 1); y++) for (let x = Math.floor(cx - L - 1); x <= Math.ceil(cx + L + 1); x++) {
    if (!inPc(pc, x, y)) continue;
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, t = u / L;
    if (t < 0 || t > 1) continue;
    const w = W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.75);
    if (Math.abs(v) > w || (serr && Math.abs(v) > w - 0.9 && (Math.floor(u * 1.3) % 2 === 0))) continue;
    let k = 3 + (v < 0 ? 1 : 0) - (Math.abs(v) > w - 1 ? 1 : 0);
    if (Math.abs(v) < 0.55 && t > 0.08) k = 1;
    pc.set(x, y, Rm[Math.max(0, Math.min(5, k))]);
  }
}
/** a five-petalled cherry flower: notched petals round a deep-pink eye with gold stamens */
function blossom(pc: PixelCanvas, cx: number, cy: number, R: number, rot: number, pale: number, deep: number) {
  const P = makeRamp(pale, 4, { spread: 0.25 });
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5, px = cx + Math.cos(a) * R * 0.5, py = cy + Math.sin(a) * R * 0.5, pr = R * 0.56;
    const tx = cx + Math.cos(a) * R * 1.02, ty = cy + Math.sin(a) * R * 1.02;
    for (let y = Math.floor(py - pr - 1); y <= Math.ceil(py + pr + 1); y++) for (let x = Math.floor(px - pr - 1); x <= Math.ceil(px + pr + 1); x++) {
      if (!inPc(pc, x, y)) continue;
      const d = Math.hypot(x + 0.5 - px, y + 0.5 - py); if (d > pr) continue;
      if (Math.hypot(x + 0.5 - tx, y + 0.5 - ty) < R * 0.24) continue;
      const rr = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / R;
      pc.set(x, y, rr < 0.3 ? deep : rr < 0.55 ? mixHex(P[2], deep, 0.4) : P[(x + 0.5 - cx) + (y + 0.5 - cy) < 0 ? 3 : 2]);
    }
  }
  if (inPc(pc, Math.floor(cx), Math.floor(cy))) pc.set(Math.floor(cx), Math.floor(cy), 0xf0c840);
  for (let i = 0; i < 3; i++) { const a = rot + i * 2.1, X = Math.round(cx + Math.cos(a) * R * 0.32), Y = Math.round(cy + Math.sin(a) * R * 0.32); if (inPc(pc, X, Y)) pc.set(X, Y, 0xe8b838); }
}
/** a burst of pine needles from (cx, cy) */
function needleBurst(pc: PixelCanvas, cx: number, cy: number, R: number, n: number, seed: number, cols: number[], squash = 1, a0 = 0, span = Math.PI * 2) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * span + (hashf(i, 1, seed) - 0.5) * 0.35, L = R * (0.6 + hashf(i, 2, seed) * 0.4);
    for (let t = 1; t <= L; t++) {
      const X = Math.round(cx + Math.cos(a) * t), Y = Math.round(cy + Math.sin(a) * t * squash);
      if (inPc(pc, X, Y)) pc.set(X, Y, t < L * 0.35 ? cols[0] : t < L * 0.8 ? cols[1] : cols[2]);
    }
  }
}
/** the spiral layout of a spray: n positions out from the card's centre, each with an outward angle */
function sprayAt(pc: PixelCanvas, n: number, seed: number, fill = 0.4): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const r = Math.sqrt((k + 0.6) / n) * pc.w * fill, a = k * 2.39996 + seed * 0.37 + (hashf(k, 3, seed) - 0.5) * 0.5;
    out.push([pc.w / 2 + Math.cos(a) * r, pc.h / 2 + Math.sin(a) * r, a + (hashf(k, 4, seed) - 0.5) * 0.7]);
  }
  return out;
}
function twigs(pc: PixelCanvas, pts: [number, number, number][], col: number) {
  const cx = pc.w / 2, cy = pc.h / 2;
  for (const [x, y] of pts) { const L = Math.hypot(x - cx, y - cy); for (let t = 0; t < L; t += 0.7) { const X = Math.round(cx + (x - cx) * t / L), Y = Math.round(cy + (y - cy) * t / L); if (inPc(pc, X, Y)) pc.set(X, Y, col); } }
}
/** a pictogram painted from rows of characters */
function stamp(pc: PixelCanvas, x0: number, y0: number, rows: string[], pal: Record<string, number>) {
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c !== undefined) pc.set(x0 + x, y0 + y, c); } });
}
function granite(pc: PixelCanvas, base: number, seed: number, moss = 0) {
  const R = makeRamp(base, 6, { spread: 0.4 });
  fillNoise(pc, R, 0.5, 0.16, 3, seed, 0.12);
  pc.each((x, y) => { const v = ph(x, y, seed + 1); if (v < 0.07) pc.set(x, y, R[0]); else if (v > 0.95) pc.set(x, y, R[5]); });
  if (moss) pc.each((x, y) => { const n = tileFbm(x, y, pc.w, pc.h, 4, 2, seed + 9); if (n > 1 - moss - y / pc.h * 0.25) pc.set(x, y, mixHex(0x5a7a32, 0x8aa848, ph(x, y, seed + 4) * 0.6)); });
}
function plaster(pc: PixelCanvas, base: number, seed: number, x0 = 0, y0 = 0, w = pc.w, h = pc.h) {
  const R = makeRamp(base, 5, { spread: 0.18 });
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const n = tileFbm(x, y, pc.w, pc.h, 4, 2, seed);
    pc.set(x, y, R[Math.max(0, Math.min(4, Math.round(1.6 + (n - 0.5) * 3 + (ph(x, y, seed + 2) - 0.5) * 0.8)))]);
  }
}
function weathered(pc: PixelCanvas, base: number, seed: number, plank = 8, vertical = true) {
  const R = makeRamp(base, 6, { spread: 0.5, hueShift: 0.02 });
  woodFill(pc, R, seed, plank, vertical, true);
}

// ================================================================ textures
/** a pond bed: fine silt with a grain to it (no big blotches), soft ripple lines, small rounded pebbles lit from
 *  the top left, a little green fur of algae (ripple 0..1 how strong the ripples read: shallows show them most) */
function pondBed(pc: PixelCanvas, base: number, sd: number, pebbles: number, cols: number[], ripple: number) {
  pc.wrap = true;
  const R = makeRamp(base, 6, { spread: 0.14 });
  pc.each((x, y) => {
    let v = 2.5 + (tileFbm(x, y, 32, 32, 2, 2, sd) - 0.5) * 1.2 + (ph(x, y, sd + 1) - 0.5) * 1.1;
    const rp = Math.sin((x * 0.5 + y) * 0.9 + Math.sin(x * 0.4) * 1.2);
    if (rp > 0.82) v += ripple; else if (rp < -0.9) v -= ripple * 0.6;
    pc.set(x, y, R[Math.max(0, Math.min(5, Math.round(v)))]);
  });
  for (let k = 0; k < pebbles; k++) {
    const cx = hashf(k, 1, sd + 2) * 32, cy = hashf(k, 2, sd + 2) * 32, r = 0.8 + hashf(k, 3, sd + 2) * 1.2, c = cols[k % cols.length];
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const d = Math.hypot((x + 0.5 - cx) / r, (y + 0.5 - cy) / (r * 0.8));
      const X = (x + 32) % 32, Y = (y + 32) % 32;
      if (d <= 1) pc.set(X, Y, (x - cx) + (y - cy) < -0.6 ? mixHex(c, 0xffffff, 0.22) : d > 0.7 ? mixHex(c, 0x000000, 0.18) : c);
      else if (d <= 1.35 && (x - cx) + (y - cy) > 0) pc.set(X, Y, mixHex(pc.get(X, Y), 0x000000, 0.18));
    }
  }
  pc.each((x, y) => { if (tileFbm(x, y, 32, 32, 3, 2, sd + 3) > 0.68 && ph(x, y, sd + 4) < 0.5) pc.set(x, y, mixHex(pc.get(x, y), 0x5a7a3a, 0.35)); });
}
addTextureModule(() => {
  const A = atlas();
  // ---------------------------------------------------------------- floors
  A.add('jp_road', 32, 32, (pc) => {
    const R = makeRamp(0x4e5058, 6, { spread: 0.42, hueShift: 0.03 });
    fillNoise(pc, R, 0.5, 0.14, 3, 37001, 0.16);
    pc.each((x, y) => { const v = ph(x, y, 37002); if (v < 0.09) pc.set(x, y, R[4]); else if (v > 0.96) pc.set(x, y, 0x9a9a92); });
    // a tar-sealed crack, a patch, worn wheel-polished bands
    for (let i = 0; i < 26; i++) { const x = Math.floor(6 + i * 0.8 + Math.sin(i * 0.9) * 2), y = Math.floor(i * 1.2); pc.set(x % 32, y % 32, 0x1e1e22); pc.set((x + 1) % 32, y % 32, 0x2a2a30); }
    pc.rectBlend(18, 18, 10, 8, 0x3a3c44, 0.6);
    for (let y = 0; y < 32; y++) { pc.blend(3, y, 0x8a8c92, 0.18); pc.blend(4, y, 0x8a8c92, 0.12); }
  });
  A.add('jp_road_b', 32, 32, (pc) => {
    const R = makeRamp(0x50525a, 6, { spread: 0.42, hueShift: 0.03 });
    fillNoise(pc, R, 0.5, 0.14, 3, 37011, 0.16);
    pc.each((x, y) => { const v = ph(x, y, 37012); if (v < 0.08) pc.set(x, y, R[4]); else if (v > 0.965) pc.set(x, y, 0xa4a49a); });
    // moss creeping out of the gutter seam (the fallen leaves are real ones now: src/content/furniture/zm_kisaragi_kit.ts)
    pc.each((x, y) => { const n = tileFbm(x, y, 32, 32, 4, 2, 37013); if (n > 0.74) pc.set(x, y, mixHex(0x4a6a2a, 0x6a8a3a, ph(x, y, 9))); });
  });
  A.add('jp_stone', 32, 32, (pc) => {
    // ishidatami: granite setts in running courses, each its own grey, mortar dark and mossy
    const R = makeRamp(0x8a8a86, 6, { spread: 0.4 });
    pc.fill(0x3a3e32);
    const rows = [0, 7, 15, 23, 32];
    for (let r = 0; r < 4; r++) {
      const y0 = rows[r], y1 = rows[r + 1] - 1, off = (r % 2) * 5;
      let x = -off;
      let k = 0;
      while (x < 32) {
        const w = 7 + Math.floor(hashf(r, k, 37021) * 6);
        const base = 1 + Math.floor(hashf(r, k, 37022) * 3);
        for (let yy = y0; yy < y1; yy++) for (let xx = x; xx < x + w - 1; xx++) {
          let i = base + (ph(xx, yy, 37023) < 0.12 ? -1 : ph(xx, yy, 37024) > 0.92 ? 1 : 0);
          if (yy === y0 || xx === x) i += 1; if (yy === y1 - 1 || xx === x + w - 2) i -= 1;
          pc.set(((xx % 32) + 32) % 32, yy, R[Math.max(0, Math.min(5, i))]);
        }
        x += w; k++;
      }
    }
    pc.each((x, y) => { if (pc.get(x, y) === 0x3a3e32 && ph(x, y, 37025) < 0.5) pc.set(x, y, 0x55702e); });
  });
  A.add('jp_moss', 32, 32, (pc) => {
    const R = makeRamp(0x55743a, 6, { spread: 0.5, hueShift: 0.05 });
    fillNoise(pc, R, 0.5, 0.2, 4, 37031, 0.2);
    pc.each((x, y) => { if (ph(x, y, 37032) < 0.1) pc.set(x, y, R[5]); });
    // a soft grain of moss heads and darker hollows, no painted leaves (the leaves lying on it are 3D)
    pc.each((x, y) => { const n = tileFbm(x, y, 32, 32, 8, 2, 37033); if (n > 0.7 && ph(x, y, 37034) < 0.5) pc.set(x, y, mixHex(R[4], 0xb8c060, 0.25)); else if (n < 0.22) pc.set(x, y, mixHex(R[1], 0x203018, 0.3)); });
  });
  A.add('jp_gravel', 32, 32, (pc) => {
    const R = makeRamp(0xc8c4b8, 6, { spread: 0.3 });
    pc.each((x, y) => {
      const rake = (y % 4 === 0) ? -1 : (y % 4 === 2) ? 1 : 0;
      pc.set(x, y, R[Math.max(0, Math.min(5, 2 + rake + (ph(x, y, 37041) < 0.3 ? -1 : ph(x, y, 37042) > 0.8 ? 1 : 0)))]);
    });
  });
  A.add('jp_earth', 32, 32, (pc) => {
    const R = makeRamp(0x7a6248, 6, { spread: 0.42 });
    fillNoise(pc, R, 0.5, 0.18, 3, 37051, 0.18);
    pc.each((x, y) => { const v = ph(x, y, 37052); if (v < 0.05) pc.set(x, y, 0x5a7a32); else if (v > 0.97) pc.set(x, y, 0xb8a888); });
  });
  A.add('jp_tatami', 32, 32, (pc) => {
    const R = makeRamp(0xc8be7a, 5, { spread: 0.3, hueShift: 0.03 });
    pc.each((x, y) => pc.set(x, y, R[(x % 2 === 0 ? 2 : 1) + (ph(x >> 1, y, 37061) < 0.2 ? 1 : 0)]));
    // the black cloth heri along the mats' long edges, a worn darker patch by the door
    for (let x = 0; x < 32; x++) { pc.set(x, 0, 0x1e2a26); pc.set(x, 15, 0x1e2a26); pc.set(x, 16, 0x283830); }
    pc.each((x, y) => { if (tileFbm(x, y, 32, 32, 4, 2, 37062) > 0.68) pc.blend(x, y, 0x8a7a4a, 0.35); });
  });
  A.add('jp_doma', 32, 32, (pc) => {
    const R = makeRamp(0x8a8478, 6, { spread: 0.36 });
    fillNoise(pc, R, 0.5, 0.12, 3, 37071, 0.1);
    // a band of old green-and-cream tiles in front of the counter, cracked
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      if (y >= 20 && y < 28) { const t = ((x >> 2) + (y >> 2)) % 2; pc.set(x, y, (x % 4 === 3 || y % 4 === 3) ? 0x6a6458 : t ? 0x7aa08a : 0xe0d8c0); }
    }
    pc.line(4, 21, 12, 27, 0x4a463e);
    pc.each((x, y) => { if (ph(x, y, 37072) < 0.04) pc.set(x, y, 0x5a5448); });
  });
  A.add('jp_pondbed', 32, 32, (pc) => pondBed(pc, 0x8e8a6a, 37081, 14, [0x9a968a, 0x7a7466, 0xb0a890, 0x8a6a4a, 0x6a6a62], 0.9));
  A.add('jp_paddy', 32, 32, (pc) => {
    const R = makeRamp(0x5a5a42, 6, { spread: 0.4 });
    fillNoise(pc, R, 0.5, 0.14, 3, 37091, 0.1);
    // rows of young rice
    for (let y = 2; y < 32; y += 6) for (let x = 1; x < 32; x += 5) { pc.set(x, y, 0x8ac04a); pc.set(x + 1, y - 1, 0xa8d85a); pc.set(x - 1, y - 1, 0x6aa03a); pc.set(x, y + 1, 0x4a7a2a); }
  });
  A.add('jp_plank', 32, 32, (pc) => weathered(pc, 0x6a5a4a, 37101, 8, false));
  // ---------------------------------------------------------------- walls
  A.add('jp_wall_machiya', 32, WALL_PX, (pc) => {
    plaster(pc, 0xc8a878, 37111);
    const W = pc.w, H = pc.h;
    const D = makeRamp(0x3a2a20, 5, { spread: 0.45 });
    // koshi lattice up to a metre: dark slats, dark gaps behind, a sill
    for (let y = H - 34; y < H; y++) for (let x = 0; x < W; x++) pc.set(x, y, (x % 4 === 3) ? 0x140e0a : D[(x % 4 === 0 ? 3 : 2) + (ph(x, y >> 2, 37112) < 0.15 ? -1 : 0)]);
    for (let x = 0; x < W; x++) { pc.set(x, H - 35, D[4]); pc.set(x, H - 36, D[1]); pc.set(x, H - 1, D[0]); }
    // posts and a head beam
    for (let y = 0; y < H; y++) { pc.set(0, y, D[2]); pc.set(1, y, D[3]); pc.set(31, y, D[1]); }
    for (let x = 0; x < W; x++) { pc.set(x, 4, D[3]); pc.set(x, 5, D[2]); pc.set(x, 6, D[1]); }
    // rain streaks under the beam, stain at the foot of the plaster
    for (let k = 0; k < 8; k++) { const x = 3 + Math.floor(hashf(k, 1, 37113) * 26); for (let y = 7; y < 7 + 6 + (k * 3) % 12; y++) pc.blend(x, y, 0x7a6a50, 0.25); }
    for (let x = 2; x < 31; x++) for (let y = H - 44; y < H - 36; y++) pc.blend(x, y, 0x6a5a3a, 0.08 + (y - (H - 44)) * 0.03);
  }, 1, WALL_H);
  A.add('jp_wall_board', 32, WALL_PX, (pc) => {
    // yakisugi: charred cedar boards, battens, a plaster band high up
    const R = makeRamp(0x2a2624, 6, { spread: 0.55 });
    woodFill(pc, R, 37121, 8, true, true);
    pc.each((x, y) => { if (ph(x, y >> 1, 37122) < 0.18) pc.set(x, y, 0x161412); if ((y * 7 + x * 3) % 23 === 0) pc.set(x, y, 0x4a4440); });
    for (let y = 0; y < pc.h; y++) for (const x of [7, 15, 23, 31]) { pc.set(x, y, 0x0e0c0a); }
    plaster(pc, 0xe0d8c4, 37123, 0, 0, 32, 18);
    for (let x = 0; x < 32; x++) { pc.set(x, 18, 0x1a1614); pc.set(x, 19, 0x3a322c); }
  }, 1, WALL_H);
  A.add('jp_wall_shop', 32, WALL_PX, (pc) => {
    // the shop inside: cream plaster gone yellow, a wainscot of old varnished boards, a calendar nail
    plaster(pc, 0xe0cfa0, 37131);
    const R = makeRamp(0x7a4a2a, 6, { spread: 0.45 });
    const H = pc.h;
    for (let y = H - 30; y < H; y++) for (let x = 0; x < 32; x++) pc.set(x, y, R[(x % 8 === 0 ? 1 : 3) + (ph(x, y >> 3, 37132) < 0.2 ? -1 : 0) + (y === H - 30 ? 2 : 0)]);
    for (let x = 0; x < 32; x++) { pc.set(x, H - 31, R[5]); pc.set(x, H - 32, R[1]); pc.set(x, 3, R[2]); pc.set(x, 4, R[1]); }
    pc.each((x, y) => { if (y > 6 && y < H - 32 && tileFbm(x, y, 32, H, 4, 2, 37133) > 0.7) pc.blend(x, y, 0xa08a50, 0.25); });
  }, 1, WALL_H);
  A.add('jp_wall_top', 16, 16, (pc) => {
    const R = makeRamp(0x4a525e, 5, { spread: 0.45 });
    pc.each((x, y) => pc.set(x, y, R[(x % 4 === 0 ? 0 : x % 4 === 1 ? 3 : 2) + (y % 8 === 0 ? -1 : 0) + 0]));
  });
  A.add('jp_ishigaki', 32, 32, (pc) => {
    // dry-laid stone wall, moss in the joints
    const R = makeRamp(0x7c7a70, 6, { spread: 0.42 });
    pc.fill(0x2e3a22);
    for (let k = 0; k < 18; k++) {
      const cx = hashf(k, 1, 37141) * 32, cy = hashf(k, 2, 37141) * 32, rx = 3 + hashf(k, 3, 37141) * 4, ry = 2.5 + hashf(k, 4, 37141) * 3;
      const b = 1 + Math.floor(hashf(k, 5, 37141) * 3);
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d > 1) continue;
        const X = ((x % 32) + 32) % 32, Y = ((y % 32) + 32) % 32;
        pc.set(X, Y, R[Math.max(0, Math.min(5, b + (y < cy - ry * 0.4 ? 1 : 0) - (d > 0.75 ? 1 : 0) + (ph(X, Y, 37142) < 0.1 ? -1 : 0)))]);
      }
    }
    pc.each((x, y) => { if (pc.get(x, y) === 0x2e3a22 && ph(x, y, 37143) < 0.6) pc.set(x, y, 0x5a7a30); });
  });
  // ---------------------------------------------------------------- building parts
  A.add('jp_kawara', 32, 32, (pc) => {
    // glazed grey-blue roof tiles: round channels with highlights, course lines, lichen
    const R = makeRamp(0x4a5868, 6, { spread: 0.5, hueShift: 0.02 });
    pc.each((x, y) => {
      const lx = x % 8, ly = y % 8;
      let i = lx < 1 ? 0 : lx < 2 ? 2 : lx < 4 ? 4 : lx < 6 ? 3 : lx < 7 ? 2 : 1;
      if (ly === 7) i = 0; else if (ly === 6) i -= 1; else if (ly === 0) i += 1;
      pc.set(x, y, R[Math.max(0, Math.min(5, i + (ph(x >> 3, y >> 3, 37151) < 0.15 ? -1 : 0)))]);
    });
    pc.each((x, y) => { if (tileFbm(x, y, 32, 32, 4, 2, 37152) > 0.8) pc.blend(x, y, 0x9aa060, 0.45); });
  }, 1, 1);
  A.add('jp_koshi', 16, 32, (pc) => {
    const D = makeRamp(0x4a3424, 5, { spread: 0.45 });
    pc.each((x, y) => pc.set(x, y, x % 3 === 2 ? 0x1a120c : D[(x % 3 === 0 ? 3 : 2) + (ph(x, y >> 2, 37161) < 0.2 ? -1 : 0)]));
    for (let x = 0; x < 16; x++) { pc.set(x, 0, D[4]); pc.set(x, 31, D[0]); pc.set(x, 15, D[3]); }
  }, 0.5, 1);
  A.add('jp_koshi_lit', 16, 32, (pc) => {
    // lattice with a lit shoji behind it: the warm light comes through between the slats
    const D = makeRamp(0x3a2a1c, 5, { spread: 0.45 });
    pc.each((x, y) => pc.set(x, y, x % 3 === 2 ? (y % 8 === 0 ? 0xc89050 : 0xffd890) : D[(x % 3 === 0 ? 3 : 2)]));
    for (let x = 0; x < 16; x++) { pc.set(x, 0, D[4]); pc.set(x, 31, D[0]); }
  }, 0.5, 1);
  A.add('jp_shoji', 16, 16, (pc) => {
    pc.each((x, y) => pc.set(x, y, (x % 4 === 0 || y % 5 === 0) ? 0x8a6a44 : ph(x, y, 37171) < 0.1 ? 0xf0dcb0 : 0xfff0cc));
  }, 0.5, 0.5);
  A.add('jp_mushiko', 16, 16, (pc) => {
    plaster(pc, 0xc8a878, 37181);
    for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) pc.set(x, y, (x % 3 === 1) ? 0xb89868 : 0x1a1410);
    for (let x = 1; x < 15; x++) { pc.set(x, 1, 0x8a7050); pc.set(x, 14, 0xd8c098); }
  });
  A.add('jp_shikkui', 32, 32, (pc) => {
    // white lime plaster: hairline cracks, a damp tide-mark creeping up from the foot
    plaster(pc, 0xe6dac2, 37301);
    for (let k = 0; k < 3; k++) {
      let x = 2 + Math.floor(hashf(k, 1, 37302) * 26), y = 2 + Math.floor(hashf(k, 2, 37302) * 18);
      for (let j = 0; j < 9 && x < 32 && y < 32; j++) { pc.set(x, y, 0x9a8e78); if (hashf(k, j, 37303) < 0.5) x++; y++; }
    }
    for (let y = 25; y < 32; y++) for (let x = 0; x < 32; x++) if (ph(x, y, 37304) < (y - 24) / 9) pc.set(x, y, 0xb4a88c);
  });
  A.add('jp_noren', 32, 32, (pc) => {
    // indigo cotton, three panels, a white mon (a wave in a ring), sun-faded at the hem
    const R = makeRamp(0x1e2e5a, 5, { spread: 0.35 });
    pc.each((x, y) => pc.set(x, y, R[2 + (ph(x, y, 37191) < 0.15 ? -1 : 0) + (y > 26 ? 1 : 0)]));
    for (let y = 6; y < 32; y++) for (const x of [10, 21]) pc.set(x, y, 0x0a1430);
    pc.ellipse(16, 13, 7, 7, 0xe8e4d8); pc.ellipse(16, 13, 5.6, 5.6, R[2]);
    stamp(pc, 12, 10, ['..ww....', '.w..w.w.', 'w....w.w', '.wwwwww.', 'wwwwwwww'], { w: 0xe8e4d8 });
    for (let x = 0; x < 32; x++) { pc.set(x, 0, 0x2a2a30); pc.set(x, 1, 0x0e1428); }
  });
  A.add('jp_chochin', 16, 16, (pc) => {
    const R = makeRamp(0xd03424, 5, { spread: 0.4 });
    pc.each((x, y) => pc.set(x, y, y % 3 === 0 ? R[1] : R[3 + (ph(x, y, 37201) < 0.2 ? 1 : 0)]));
    // a black brushed mon (a circle with a bar), no lettering
    pc.ellipse(8, 8, 3.4, 3.4, 0x1a1010); pc.ellipse(8, 8, 2.2, 2.2, R[3]); pc.rect(7, 4, 2, 9, 0x1a1010);
  });
  A.add('jp_chochin_w', 16, 16, (pc) => {
    pc.each((x, y) => pc.set(x, y, y % 3 === 0 ? 0xd8c8a0 : ph(x, y, 37211) < 0.2 ? 0xfff4d8 : 0xffeec8));
    pc.ellipse(8, 8, 2.6, 2.6, 0xc83a2a); pc.ellipse(8, 8, 1.6, 1.6, 0xffeec8);
  });
  A.add('jp_vend', 32, 48, (pc) => {
    // a vending machine's lit front: three shelves of drink samples on white, the lit price strip of buttons,
    // the coin panel, the dispense flap
    pc.fill(0xf4f6f8);
    const cans = [0xd83a2a, 0x2a5aa8, 0xe8b830, 0x3a9a5a, 0x8a4a2a, 0xe8e8e0, 0x1a1a1a, 0xe87a2a, 0x7ac8e8];
    for (let r = 0; r < 3; r++) {
      const y0 = 3 + r * 9;
      pc.rect(1, y0 - 1, 30, 9, 0xe0e8f0);
      for (let k = 0; k < 6; k++) {
        const x0 = 2 + k * 5, c = cans[(r * 6 + k * 5) % cans.length];
        pc.rect(x0, y0 + 1, 3, 5, c); pc.set(x0, y0 + 1, mixHex(c, 0xffffff, 0.5)); pc.rect(x0, y0, 3, 1, 0xc8ccd0);
        pc.set(x0 + 1, y0 + 3, mixHex(c, 0xffffff, 0.6));
        pc.rect(x0, y0 + 7, 3, 1, k % 3 === 0 ? 0xff4030 : 0x40ff70);
      }
    }
    pc.rect(0, 30, 32, 18, 0xd8dce0);
    pc.rect(20, 32, 8, 6, 0x9aa0a8); pc.rect(22, 33, 4, 1, 0x1a1a1a); pc.rect(21, 35, 6, 2, 0x5a6068); pc.set(24, 36, 0x30ff60);
    pc.rect(3, 40, 18, 6, 0x2a2e34); pc.rect(4, 41, 16, 1, 0x4a4e54);
    for (let y = 0; y < 48; y++) { pc.set(0, y, 0xb8bcc4); pc.set(31, y, 0x9aa0a8); }
  }, 0.8, 1.2);
  A.add('jp_vend_side', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, y > 4 && y < 8 ? 0xc82a2a : y >= 8 && y < 9 ? 0x8a1a1a : ph(x, y, 37221) < 0.06 ? 0xd8dce0 : 0xeef0f2)); });
  A.add('jp_torii', 16, 16, (pc) => {
    const R = makeRamp(0xd83a20, 5, { spread: 0.35 });
    pc.each((x, y) => pc.set(x, y, R[2 + (ph(x, y, 37231) < 0.12 ? -1 : ph(x, y, 37232) > 0.92 ? 1 : 0)]));
    pc.each((x, y) => { if (tileFbm(x, y, 16, 16, 3, 2, 37233) > 0.76) pc.set(x, y, mixHex(0x8a3a2a, 0x6a6a5a, ph(x, y, 4))); });
  });
  A.add('jp_lacquer', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y) % 9 === 0 ? 0x3a3438 : ph(x, y, 37241) < 0.1 ? 0x241e22 : 0x141012)); });
  A.add('jp_granite', 16, 16, (pc) => granite(pc, 0x9a9890, 37251));
  A.add('jp_granite_moss', 16, 16, (pc) => granite(pc, 0x8e8c84, 37261, 0.42));
  A.add('jp_wood_old', 32, 32, (pc) => weathered(pc, 0x8a8070, 37271, 6, true));
  A.add('jp_cedar', 16, 16, (pc) => { const R = makeRamp(0x8a5a3a, 5, { spread: 0.45 }); woodFill(pc, R, 37281, 16, true, false); });
  A.add('jp_ema', 16, 12, (pc) => {
    // a plaque: pale wood, a red fox head brushed on it
    pc.wrap = false;
    const R = makeRamp(0xd8b888, 4, { spread: 0.3 });
    pc.each((x, y) => { if (y < 4 && (x < 4 - y || x > 11 + y)) return; pc.set(x, y, R[1 + (ph(x, y, 37291) < 0.2 ? 1 : 0)]); });
    stamp(pc, 4, 3, ['r......r', 'rr....rr', 'rwwwwwwr', '.wkwwkw.', '..wwww..', '...rr...'], { r: 0xc83a2a, w: 0xf4f0e4, k: 0x1a1010 });
  });
  // the street's rules, a pictogram each (ema on the board, the shrine's notice plaques)
  const pal = { k: 0x1a1612, r: 0xc83a2a, g: 0x4a8a3a, b: 0x3a6ab0, y: 0xf0c040, w: 0xf4f0e4, o: 0xe07a2a, s: 0x8a8a84, c: 0x6ab0c8, p: 0xe8a0b8 };
  const RULES: string[][] = [
    // 0 the kappa: a figure bowing to a kappa (the dish on its head)
    ['..............', '..cc......ggg.', '.kk.......gcg.', '.kkk.......g..', '..kkk.....ggg.', '...kk....g.g.g', '...k.k.....g..', '..k...k...g.g.', '..............', 'bbbbbbbbbbbbbb'],
    // 1 the wall: a stick tapping the foot of a wall
    ['..ssssssssss..', '..ssssssssss..', '..ssssssssss..', '..ssssssssss..', '..ssssssssss..', '..ssssssssss..', 'o.ssssssssss..', '.o.ssssssss...', '..o...........', '...yy.........'],
    // 2 the fox wedding: lanterns in rain, a figure hidden behind a box
    ['.c..r..c..r..c', '...rrr...rrr..', 'c..rrr.c.rrr..', '...rrr...rrr..', '.c..k..c..k...', '..............', 'oooo..........', 'oooo.k........', 'oooo.kk.......', 'kkkkkkkkkkkkkk'],
    // 3 the follower: footprints behind, a figure stepping aside
    ['..........k...', '.........kkk..', '..........k...', '.........k.k..', '...........>>.', 'kk..kk..kk....', '..............', '.kk..kk..kk...', '..............', '..............'],
    // 4 the drop tree: a tree, a head falling, an arrow out from under it
    ['...gggggg.....', '..gggggggg....', '.gggggggggg...', '....kkk.......', '....kok.......', '....kkk..>>>>.', '.....k........', '.....k........', '.....k........', 'kkkkkkkkkkkkkk'],
    // 5 the masked woman: a mask, a sweet held out
    ['....wwwww.....', '...wwwwwww....', '...wkwwwkw....', '...wwwwwww....', '...wwwwwww....', '....wwwww.....', '..........yy..', '.........yooy.', '..........yy..', '..............'],
    // 6 the lanterns and umbrellas: an umbrella and a lit lantern
    ['...rrrrrr.....', '..rrrrrrrr....', '.rrrrrrrrrr...', '......k.......', '......k...y...', '......k..rrr..', '......k..rrr..', '....kk...rrr..', '..........k...', '..............'],
  ];
  RULES.forEach((rows, i) => A.add('jp_rule_' + i, 16, 12, (pc) => {
    pc.wrap = false;
    const R = makeRamp(0xd8b888, 4, { spread: 0.3 });
    pc.each((x, y) => { if (y < 3 && (x < 3 - y || x > 12 + y)) return; pc.set(x, y, R[1 + (ph(x, y, 37300 + i) < 0.2 ? 1 : 0)]); });
    stamp(pc, 1, 1, rows, pal);
  }));
  A.add('jp_shide', 8, 16, (pc) => { pc.wrap = false; for (let y = 0; y < 16; y++) { const o = Math.floor(y / 4) % 2 ? 3 : 0; for (let x = o; x < o + 4; x++) pc.set(x, y, y % 4 === 3 ? 0xd8d8d0 : 0xffffff); } });
  A.add('jp_straw', 16, 8, (pc) => { const R = makeRamp(0xc8b070, 5, { spread: 0.45 }); pc.each((x, y) => pc.set(x, y, R[((x + y * 2) % 6 < 3 ? 3 : 1) + (ph(x, y, 37311) < 0.2 ? 1 : 0)])); });
  // ---------------------------------------------------------------- plants
  A.add('jp_leaf_maple', 32, 32, (pc) => leafBlob(pc, 0xc8401e, 37321, 0.08, [0xf0a020, 0x8a1a12], 8));
  A.add('jp_leaf_maple_b', 32, 32, (pc) => leafBlob(pc, 0xe06a1e, 37322, 0.06, [0xf8c040, 0xa82a12], 8));
  A.add('jp_leaf_cherry', 32, 32, (pc) => leafBlob(pc, 0xf0a8c0, 37323, 0.07, [0xffffff, 0xd87090, 0x6a8a3a], 10, 0.4));
  A.add('jp_leaf_persim', 32, 32, (pc) => leafBlob(pc, 0x8a8a2a, 37324, 0.08, [0xf07a1a, 0xe8601a, 0xc8a030], 9));
  A.add('jp_leaf_pine', 32, 32, (pc) => leafBlob(pc, 0x2e4a2e, 37325, 0.05, [0x5a7a3a], 6));
  A.add('jp_leaf_camphor', 32, 32, (pc) => leafBlob(pc, 0x3a5e30, 37326, 0.04, [0x7a9a3a, 0x2a3a22], 8));
  // opaque leaf masses for the canopy cores (round 37b): the same leaf-scale pattern, tiling, no outline
  A.add('jp_core_maple', 32, 32, (pc) => leafBlob(pc, 0xa8301a, 37341, 0, [0xe88a20, 0x6a120c], 10, 0.6, true));
  A.add('jp_core_cherry', 32, 32, (pc) => leafBlob(pc, 0xe098b0, 37342, 0, [0xfff0f4, 0xb86080, 0x5a7a34], 12, 0.45, true));
  A.add('jp_core_persim', 32, 32, (pc) => leafBlob(pc, 0x6a7424, 37343, 0, [0xa8a838, 0x3a4418], 10, 0.55, true));
  A.add('jp_core_pine', 32, 32, (pc) => leafBlob(pc, 0x24402a, 37344, 0, [0x4a6a34, 0x142418], 10, 0.55, true));
  A.add('jp_core_camphor', 32, 32, (pc) => leafBlob(pc, 0x30542a, 37345, 0, [0x6a8a34, 0x1a2a16], 10, 0.55, true));
  A.add('jp_core_green', 32, 32, (pc) => leafBlob(pc, 0x3a6430, 37346, 0, [0x6a9a3a, 0x203a1a], 10, 0.55, true));
  A.add('jp_leaf_pine_b', 32, 32, (pc) => leafBlob(pc, 0x3a5a32, 37347, 0.1, [0x7a9a48, 0x1a2a18], 12));
  A.add('jp_leaf_green', 32, 32, (pc) => leafBlob(pc, 0x4a7a36, 37348, 0.07, [0x8ab048, 0x2a4a22], 9));
  // ---------------------------------------------------------------- 37c: grown trees, hydrangea, the earthen wall, the pond
  A.add('jp_spray_maple', 32, 32, (pc) => { pc.wrap = false; const P = sprayAt(pc, 7, 1, 0.34); twigs(pc, P, 0x5a2a18); P.forEach(([x, y, a], k) => mapleLeaf(pc, x, y, 5.2 + hashf(k, 5, 1) * 1.6, a, [0xd8341a, 0xe8502a, 0xc02416, 0xf07022][k % 4])); });
  A.add('jp_spray_maple_b', 32, 32, (pc) => { pc.wrap = false; const P = sprayAt(pc, 6, 2, 0.34); twigs(pc, P, 0x5a2a18); P.forEach(([x, y, a], k) => mapleLeaf(pc, x, y, 5.5 + hashf(k, 5, 2) * 1.4, a, [0xf08a28, 0xe85a1e, 0xf8b030, 0xc8301a][k % 4])); });
  A.add('jp_spray_cherry', 32, 32, (pc) => {
    pc.wrap = false; const P = sprayAt(pc, 11, 3, 0.38); twigs(pc, P, 0x4a3028);
    for (let k = 0; k < 3; k++) { const [x, y, a] = P[(k * 4 + 1) % P.length]; ovalLeaf(pc, x, y, 5, 1.6, a + 0.8, 0x8a8a3a); }
    P.forEach(([x, y, a], k) => blossom(pc, x, y, 3.2 + hashf(k, 6, 3) * 1.1, a, k % 3 ? 0xfbe4ec : 0xffffff, 0xd8607e));
    for (let k = 0; k < 4; k++) { const X = Math.floor(hashf(k, 7, 3) * 30), Y = Math.floor(hashf(k, 8, 3) * 30); if (pc.alpha(X, Y) === 0) { pc.set(X, Y, 0xe06a8a); pc.set(X + 1, Y, 0xc84a6a); } }
  });
  A.add('jp_spray_cherry_b', 32, 32, (pc) => {
    pc.wrap = false; const P = sprayAt(pc, 9, 4, 0.36); twigs(pc, P, 0x4a3028);
    P.forEach(([x, y, a], k) => blossom(pc, x, y, 3.4 + hashf(k, 6, 4) * 1.0, a, k % 2 ? 0xf8d4e0 : 0xfdeef2, 0xc84a6e));
  });
  A.add('jp_petal', 8, 8, (pc) => { pc.wrap = false; pc.each((x, y) => { const d = Math.hypot((x - 3.5) / 3.2, (y - 4) / 3.6); if (d > 1 || (y < 1 && Math.abs(x - 3.5) < 1)) return; pc.set(x, y, y > 5 ? 0xe8a8bc : x < 3 ? 0xfff2f6 : 0xf8d0dc); }); });
  A.add('jp_spray_persim', 32, 32, (pc) => { pc.wrap = false; const P = sprayAt(pc, 5, 5, 0.3); twigs(pc, P, 0x3a2a1a); P.forEach(([x, y, a], k) => ovalLeaf(pc, x - Math.cos(a) * 4, y - Math.sin(a) * 4, 10 + hashf(k, 5, 5) * 3, 3.6, a, [0xd8781e, 0xc84a1a, 0xc8a028, 0x9a6a1a, 0xe89a2a][k % 5])); });
  A.add('jp_one_maple', 16, 16, (pc) => { pc.wrap = false; mapleLeaf(pc, 8, 8.5, 6.6, -Math.PI / 2 + 0.3, 0xd83a1a); });
  A.add('jp_one_persim', 16, 16, (pc) => { pc.wrap = false; ovalLeaf(pc, 2, 13, 14, 4, -0.8, 0xc8601a); });
  A.add('jp_pine_tuft', 32, 32, (pc) => {
    pc.wrap = false; const C = [0x1a3220, 0x2c5430, 0x5a8a44];
    for (const [x, y, r] of [[16, 16, 11], [8, 9, 7], [24, 8, 7], [7, 23, 7], [24, 24, 7], [16, 5, 5], [16, 27, 5]] as const) needleBurst(pc, x, y, r, 26, x * 7 + y, C, 0.85);
    for (let k = 0; k < 14; k++) { const X = Math.floor(hashf(k, 1, 6) * 32), Y = Math.floor(hashf(k, 2, 6) * 32); if (pc.alpha(X, Y) > 0) pc.set(X, Y, 0x7aa858); }
  });
  A.add('jp_pine_fan', 32, 32, (pc) => { pc.wrap = false; needleBurst(pc, 16, 31, 30, 40, 7, [0x1a3220, 0x2c5430, 0x5a8a44], 1, -Math.PI * 0.9, Math.PI * 0.8); needleBurst(pc, 9, 31, 18, 16, 8, [0x22402a, 0x386a3a, 0x6a9a4a], 1, -Math.PI * 0.85, Math.PI * 0.6); needleBurst(pc, 23, 31, 18, 16, 9, [0x22402a, 0x386a3a, 0x6a9a4a], 1, -Math.PI * 0.75, Math.PI * 0.6); });
  A.add('jp_spray_camphor', 32, 32, (pc) => { pc.wrap = false; const P = sprayAt(pc, 9, 10, 0.36); twigs(pc, P, 0x4a3a22); P.forEach(([x, y, a], k) => ovalLeaf(pc, x - Math.cos(a) * 3, y - Math.sin(a) * 3, 8 + hashf(k, 5, 10) * 2, 2.6, a, [0x3e6a30, 0x4e7a34, 0x6a9a3a, 0x2e5228][k % 4])); });
  A.add('jp_bark_cherry', 16, 32, (pc) => {
    // cherry bark: dark grey-brown with the horizontal lenticel bands, a coppery sheen in the bands
    const R = makeRamp(0x4e403c, 6, { spread: 0.5 });
    pc.each((x, y) => { const f = tileFbm(x, y, 16, 32, 3, 2, 37951); let k = 2 + Math.floor(f * 2.4); if (y % 6 === 0 && ph(x >> 1, y, 37952) < 0.75) k = 4; if (y % 6 === 1 && ph(x >> 1, y, 37952) < 0.6) k = 1; pc.set(x, y, R[Math.max(0, Math.min(5, k))]); });
  });
  A.add('jp_hyd_leaf', 32, 32, (pc) => { pc.wrap = false; const P = sprayAt(pc, 6, 11, 0.26); P.forEach(([x, y, a], k) => ovalLeaf(pc, x - Math.cos(a) * 5, y - Math.sin(a) * 5, 13 + hashf(k, 5, 11) * 3, 4.4, a, [0x3e6e34, 0x4a7e38, 0x5a8a3a, 0x356030][k % 4], true)); });
  A.add('jp_hyd_ball', 16, 16, (pc) => {
    // a mophead's florets packed tight: four-petalled, each a little different, the gaps between them shadowed
    pc.wrap = true;
    pc.each((x, y) => pc.set(x, y, 0x8a8a9a));
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
      const X = cx * 4 + 2 + (cy % 2), Y = cy * 4 + 2, lv = hashf(cx, cy, 37960), c = lv < 0.3 ? 0xffffff : lv < 0.6 ? 0xe8e8f4 : 0xd0d0e4;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) pc.set((X + dx + 16) % 16, (Y + dy + 16) % 16, c);
      pc.set(X % 16, Y % 16, 0xf8f0c8);
    }
  });
  A.add('jp_tsuchi', 32, 32, (pc) => {
    // rammed earth: ochre clay laid in courses, chopped straw all through it, grit and the odd pebble
    pc.wrap = true;
    const R = makeRamp(0x86664a, 6, { spread: 0.42, hueShift: 0.02 });
    pc.each((x, y) => { const f = tileFbm(x, y, 32, 32, 4, 2, 37970); let k = 2 + Math.floor(f * 2.6); if (y % 8 === 0) k -= 1; if (y % 8 === 1) k += 1; if (ph(x, y, 37971) < 0.05) k -= 2; pc.set(x, y, R[Math.max(0, Math.min(5, k))]); });
    for (let k = 0; k < 34; k++) { const x = Math.floor(hashf(k, 1, 37972) * 32), y = Math.floor(hashf(k, 2, 37972) * 32), a = hashf(k, 3, 37972) * Math.PI, L = 2 + Math.floor(hashf(k, 4, 37972) * 3); for (let t = 0; t < L; t++) pc.set((x + Math.round(Math.cos(a) * t) + 32) % 32, (y + Math.round(Math.sin(a) * t) + 32) % 32, k % 3 ? 0xd8c070 : 0xb89850); }
  });
  A.add('jp_moss_band', 32, 16, (pc) => {
    // moss creeping up the foot of a wall: dense at the bottom, breaking into tufts and specks higher up
    pc.wrap = false; const R = makeRamp(0x56763a, 5, { spread: 0.5 });
    pc.each((x, y) => { const up = (15 - y) / 15, f = tileFbm(x, y, 32, 16, 4, 2, 37998); if (f + (ph(x, y, 37999) - 0.5) * 0.25 < up * 1.15 - 0.05) return; pc.set(x, y, R[Math.max(0, Math.min(4, 1 + Math.floor(f * 3) + (y < 6 ? 1 : 0)))]); });
  });
  for (const [nm, sd] of [['jp_dobei_skin', 37980], ['jp_dobei_skin_b', 37990]] as const) A.add(nm, 32, 32, (pc) => {
    // the lime skin over the earth: grimy cream, water run down from the cap in streaks, a damp band at the foot,
    // hairline cracks, and patches flaked away to the clay (cut out, with the broken edge drawn thick)
    pc.wrap = false;
    const R = makeRamp(0xe2ddd2, 6, { spread: 0.34 });
    const hole = (x: number, y: number) => tileFbm(x, y, 32, 32, 3, 3, sd) > 0.66 && y > 4;
    pc.each((x, y) => {
      if (hole(x, y)) return;
      const f = tileFbm(x, y, 32, 32, 5, 2, sd + 1);
      let k = 3 + Math.floor((f - 0.5) * 2.4);
      const streak = ph(x, 0, sd + 2) < 0.3 ? Math.max(0, 1 - y / (10 + ph(x, 1, sd + 3) * 22)) : 0;
      if (streak > 0.2) k -= streak > 0.6 ? 2 : 1;
      if (y > 26 && ph(x, y, sd + 4) < (y - 24) / 10) k -= 1;
      let edge = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inPc(pc, x + dx, y + dy) && hole(x + dx, y + dy)) edge = true;
      if (edge) k = 1;
      pc.set(x, y, R[Math.max(0, Math.min(5, k))]);
    });
    for (let c = 0; c < 2; c++) { let x = 3 + Math.floor(hashf(c, 1, sd + 5) * 26), y = 1 + Math.floor(hashf(c, 2, sd + 5) * 20); for (let j = 0; j < 12; j++) { if (inPc(pc, x, y) && pc.alpha(x, y) > 0) pc.set(x, y, 0x7a705e); x += hashf(c, j, sd + 6) < 0.45 ? 1 : hashf(c, j, sd + 7) < 0.5 ? -1 : 0; y++; } }
  });
  A.add('jp_komai', 16, 16, (pc) => {
    // the bamboo lath under the clay: split strips woven square, tied at the crossings
    pc.wrap = true;
    for (let y = 0; y < 16; y++) for (const x of [1, 2, 9, 10]) pc.set(x, y, x % 8 === 1 ? 0xc8a868 : 0xa88a50);
    for (let x = 0; x < 16; x++) for (const y of [4, 5, 12, 13]) pc.set(x, y, y % 8 === 4 ? 0xd0b070 : 0xa08448);
    for (const [x, y] of [[1, 4], [9, 12], [1, 12], [9, 4]]) { pc.set(x, y, 0x5a4428); pc.set(x + 1, y + 1, 0x5a4428); }
  });
  A.add('jp_fern', 16, 16, (pc) => {
    pc.wrap = false;
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.42; for (let t = 1; t < 14; t++) { const X = Math.round(8 + Math.cos(a) * t + Math.sin(t * 0.3) * (k - 2) * 0.4), Y = Math.round(15 + Math.sin(a) * t); if (!inPc(pc, X, Y)) continue; pc.set(X, Y, 0x3a6a2a); if (t > 3 && t % 2 === 0) for (const s of [-1, 1]) { const X2 = X + s * Math.round(Math.max(1, (14 - t) * 0.25)); if (inPc(pc, X2, Y)) pc.set(X2, Y, t > 10 ? 0x8ab04a : 0x5a8a3a); } } }
  });
  A.add('jp_moss_patch', 16, 16, (pc) => { pc.wrap = false; const R = makeRamp(0x5a7a34, 5, { spread: 0.5 }); pc.each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5) / 7.5 + (tileFbm(x, y, 16, 16, 3, 2, 37995) - 0.5) * 0.7; if (d > 0.85 || ph(x, y, 37996) < 0.12) return; pc.set(x, y, R[Math.max(0, Math.min(4, 2 + Math.floor((0.6 - d) * 3) + (ph(x, y, 37997) < 0.2 ? 1 : 0)))]); }); });
  A.add('jp_pondbed_mid', 32, 32, (pc) => pondBed(pc, 0x7a8062, 37998, 8, [0x7a7a6a, 0x5e6252, 0x8a8470, 0x6a5a44], 0.5));
  A.add('jp_waterweed', 16, 32, (pc) => { pc.wrap = false; for (let k = 0; k < 6; k++) { const x0 = 2 + k * 2.4, h = 16 + (k * 7) % 14; for (let y = 31; y > 31 - h; y--) { const X = Math.round(x0 + Math.sin((31 - y) * 0.35 + k) * 1.2); if (inPc(pc, X, y)) { pc.set(X, y, (31 - y) > h * 0.7 ? 0x5e8a46 : k % 2 ? 0x2e5a2e : 0x3a6a34); if ((31 - y) % 4 === 2 && inPc(pc, X + 1, y)) pc.set(X + 1, y, 0x6a9a3e); } } } });
  A.add('jp_pondbed_deep', 32, 32, (pc) => pondBed(pc, 0x5e7266, 38001, 4, [0x5a6a62, 0x44544e, 0x6a7268], 0.2));
  A.add('jp_pondbank', 32, 32, (pc) => {
    // the bank under the water line: rounded stones set in mud, green-slimed at the top
    pc.wrap = true;
    pc.each((x, y) => pc.set(x, y, mixHex(0x4a4a38, 0x3a3a2c, ph(x, y, 38003))));
    for (let k = 0; k < 16; k++) { const cx = hashf(k, 1, 38004) * 32, cy = hashf(k, 2, 38004) * 32, r = 2.5 + hashf(k, 3, 38004) * 3.5, c = [0x8a8678, 0x7a7668, 0x9a9484, 0x6a6a5a][k % 4]; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot((x + 0.5 - cx) / r, (y + 0.5 - cy) / (r * 0.8)); if (d > 1) continue; pc.set((x + 32) % 32, (y + 32) % 32, d > 0.8 ? mixHex(c, 0x000000, 0.35) : (x - cx) + (y - cy) < -1 ? mixHex(c, 0xffffff, 0.2) : c); } }
    for (let y = 0; y < 5; y++) for (let x = 0; x < 32; x++) if (ph(x, y, 38005) < 0.7 - y * 0.12) pc.set(x, y, mixHex(0x4a6a2a, 0x6a8a3a, ph(x, y, 38006)));
  });
  A.add('jp_bark_dark', 16, 32, (pc) => {
    const R = makeRamp(0x5a4a3c, 6, { spread: 0.6 });
    pc.each((x, y) => { const f = tileFbm(x, y * 0.25, 16, 8, 3, 2, 37349), crack = ph(x, Math.floor(y / 3), 37350) < 0.18; pc.set(x, y, R[Math.max(0, Math.min(5, 1 + Math.floor(f * 3.4) - (crack ? 1 : 0) + (x % 5 === 0 ? -1 : 0)))]); });
  });
  A.add('jp_hydrangea', 32, 32, (pc) => {
    leafBlob(pc, 0x3e6a34, 37327, 0.03);
    for (let k = 0; k < 9; k++) {
      const cx = 4 + hashf(k, 1, 37328) * 24, cy = 3 + hashf(k, 2, 37328) * 20, c = [0x6a8ae0, 0x9a6ad8, 0xc87ac8, 0x8ab0f0][k % 4];
      const R = makeRamp(c, 4, { spread: 0.4 });
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { if (x * x + y * y > 10) continue; const X = Math.round(cx + x), Y = Math.round(cy + y); if (pc.alpha(X, Y) > 0) pc.set(X, Y, R[((x + y + 9) % 3 === 0 ? 1 : 2) + (y < 0 ? 1 : 0)]); }
    }
  });
  A.add('jp_bamboo', 16, 32, (pc) => {
    const R = makeRamp(0x6a9a3a, 5, { spread: 0.45 });
    pc.each((x, y) => pc.set(x, y, R[(x < 4 ? 3 : x < 10 ? 2 : 1) + (y % 16 === 0 ? -1 : y % 16 === 1 ? 1 : 0)]));
  });
  A.add('jp_bamboo_leaf', 32, 32, (pc) => {
    pc.wrap = false;
    const R = makeRamp(0x5a8a34, 5, { spread: 0.5 });
    for (let k = 0; k < 46; k++) {
      const x0 = hashf(k, 1, 37331) * 32, y0 = hashf(k, 2, 37331) * 32, a = hashf(k, 3, 37331) * 0.8 - 0.4 + (k % 2 ? 0.5 : -0.5);
      for (let t = 0; t < 7; t++) { const X = Math.round(x0 + Math.cos(a) * t), Y = Math.round(y0 + Math.sin(a) * t * 0.6 + t * 0.4); pc.set(X, Y, R[1 + ((t + k) % 4)]); }
    }
  });
  A.add('jp_higanbana', 16, 16, (pc) => {
    pc.wrap = false;
    for (let y = 8; y < 16; y++) pc.set(8, y, 0x4a7a2a);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; for (let t = 1; t < 7; t++) { const X = Math.round(8 + Math.cos(a) * t), Y = Math.round(6 + Math.sin(a) * t * 0.7 - (t > 4 ? 1 : 0)); pc.set(X, Y, t > 4 ? 0xff6a4a : 0xd81e1a); } }
    pc.set(8, 6, 0xffd040);
  });
  A.add('jp_reed', 16, 32, (pc) => {
    pc.wrap = false;
    for (let k = 0; k < 8; k++) { const x0 = 1 + k * 2, h = 18 + (k * 7) % 12; for (let y = 31; y > 31 - h; y--) pc.set(x0 + ((31 - y) > h * 0.6 && k % 2 ? 1 : 0), y, k % 3 ? 0x6a8a3a : 0x8aa04a); if (k % 3 === 1) for (let y = 31 - h; y < 35 - h; y++) { pc.set(x0, y, 0x6a4a2a); pc.set(x0 + 1, y, 0x5a3a1a); } }
  });
  A.add('jp_lily', 16, 16, (pc) => {
    pc.wrap = false;
    const R = makeRamp(0x4a7a34, 4, { spread: 0.4 });
    pc.each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 7.4 || (x > 7 && Math.abs(y - 7.5) < (x - 7) * 0.35)) return; pc.set(x, y, R[(d > 6 ? 0 : 2) + ((x * 3 + y) % 7 === 0 ? 1 : 0)]); });
  });
  // ---------------------------------------------------------------- street clutter
  A.add('jp_bag', 16, 16, (pc) => {
    // a half-clear city trash bag: white film, the shadows of what is inside, a blue tint at the folds
    pc.each((x, y) => { const n = tileFbm(x, y, 16, 16, 3, 2, 37341); pc.set(x, y, n > 0.62 ? 0xb8c8d8 : n > 0.45 ? 0xdde6ee : 0xf2f6f8); if (ph(x, y, 37342) < 0.05) pc.set(x, y, [0xe07a2a, 0x3a8a3a, 0xc83a3a][(x + y) % 3]); });
  });
  A.add('jp_vinyl', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, x % 8 === 0 ? 0xc8ccd0 : ph(x, y, 37351) < 0.06 ? 0xffffff : 0xdce6ec, 210)); });
  A.add('jp_janome', 16, 16, (pc) => {
    const R = makeRamp(0xb82a22, 4, { spread: 0.4 });
    pc.each((x, y) => pc.set(x, y, y > 9 && y < 12 ? 0xf0e8d8 : x % 4 === 0 ? R[0] : R[2 + (ph(x, y, 37361) < 0.2 ? 1 : 0)]));
    // tears in the oiled paper
    for (const [x, y] of [[5, 4], [6, 5], [11, 13], [12, 14]]) pc.set(x, y, 0x2a1a14);
  });
  A.add('jp_crate', 16, 16, (pc) => {
    pc.each((x, y) => pc.set(x, y, (x % 5 > 1 && y % 5 > 1 && y > 3) ? 0x8a6a10 : y < 3 ? 0xf8d040 : 0xe8b820));
  });
  A.add('jp_sign_a', 16, 24, (pc) => {
    // enamel: a ramune bottle on deep blue, chipped at the rim
    pc.fill(0x1e3a7a); pc.strokeRect(0, 0, 16, 24, 0xe8e4d8); pc.strokeRect(1, 1, 14, 22, 0x0e1e4a);
    stamp(pc, 5, 3, ['..cc..', '..cc..', '.cccc.', '.cwcc.', 'cccccc', 'cccccc', 'cwcccc', 'cccccc', 'cccccc', 'cccccc', '.cccc.'], { c: 0x7ad8e8, w: 0xffffff });
    pc.rect(4, 16, 8, 3, 0xe83a2a); for (const [x, y] of [[0, 0], [15, 23], [14, 0], [0, 22]]) pc.set(x, y, 0x3a2a20);
  });
  A.add('jp_sign_b', 16, 24, (pc) => {
    // enamel: a steaming bowl on red
    pc.fill(0xc82a22); pc.strokeRect(0, 0, 16, 24, 0xf4ecd8);
    stamp(pc, 3, 4, ['..w..w..', '.w..w...', '..w..w..', '........', 'wwwwwwwwww', '.wwwwwwww.', '..wwwwww..', '...wwww...'], { w: 0xf4ecd8 });
    pc.rect(3, 17, 10, 2, 0xf4d040); for (const [x, y] of [[15, 0], [0, 23], [8, 23]]) pc.set(x, y, 0x2a1a14);
  });
  A.add('jp_sign_c', 16, 24, (pc) => {
    // enamel: a lit cigarette-free sign is a rice sack: a sack and three grains on cream
    pc.fill(0xeee4c8); pc.strokeRect(0, 0, 16, 24, 0x2a5a3a);
    stamp(pc, 3, 4, ['..gggggg..', '.gggggggg.', 'gggwwwwggg', 'gggwwwwggg', 'gggggggggg', 'gggggggggg', '.gggggggg.'], { g: 0x2a6a3a, w: 0xeee4c8 });
    for (const x of [4, 7, 10]) pc.rect(x, 15, 2, 3, 0xd8c890);
  });
  A.add('jp_poster', 16, 24, (pc) => {
    // a summer festival poster: fireworks over a black hill, a numeral date
    pc.fill(0x1a1e3a);
    for (const [cx, cy, c] of [[5, 6, 0xffc840], [11, 9, 0xff6a8a], [7, 12, 0x8ae0ff]] as [number, number, number][]) for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; pc.set(Math.round(cx + Math.cos(a) * 3), Math.round(cy + Math.sin(a) * 3), c); pc.set(cx, cy, 0xffffff); }
    pc.rect(0, 17, 16, 7, 0x0e0e14); pc.rect(2, 19, 2, 3, 0xe8e0c8); pc.rect(5, 19, 2, 3, 0xe8e0c8); pc.rect(10, 19, 4, 3, 0xc83a2a);
    pc.each((x, y) => { if (ph(x, y, 37371) < 0.06) pc.blend(x, y, 0xc8b890, 0.6); });
  });
  A.add('jp_tram', 32, 32, (pc) => {
    // an old two-tone car: cream over green, a row of lit windows, rivets
    pc.each((x, y) => pc.set(x, y, y < 14 ? 0xe8dcb8 : y < 16 ? 0xb8a880 : 0x3a6a4a));
    for (let k = 0; k < 4; k++) { pc.rect(1 + k * 8, 3, 6, 9, 0x2a2a24); pc.rect(2 + k * 8, 4, 4, 7, 0xffd890); pc.rect(2 + k * 8, 4, 4, 1, 0xfff0c8); pc.set(5 + k * 8, 9, 0xe8b860); }
    for (let x = 0; x < 32; x += 4) { pc.set(x, 15, 0x8a7a5a); pc.set(x + 2, 28, 0x2a4a34); }
    pc.each((x, y) => { if (y > 18 && tileFbm(x, y, 32, 32, 4, 2, 37381) > 0.72) pc.blend(x, y, 0x6a4a2a, 0.5); });
  }, 2, 2);
  A.add('jp_clock', 16, 16, (pc) => {
    pc.wrap = false;
    pc.each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7.6) pc.set(x, y, d > 6.6 ? 0x1a1a1a : 0xf4f0e4); });
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; pc.set(Math.round(7.5 + Math.cos(a) * 5.4), Math.round(7.5 + Math.sin(a) * 5.4), 0x1a1a1a); }
    // twelve minutes to the hour the train never comes
    pc.line(8, 8, 8, 3, 0x1a1a1a); pc.line(8, 8, 4, 6, 0x1a1a1a); pc.set(8, 8, 0xc83a2a);
  });
  A.add('jp_bib', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y) % 5 === 0 ? 0xa81e1a : 0xd8301e)); });
  A.add('jp_salt', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 37391) < 0.3 ? 0xe8ecf0 : 0xfafcff)); });
  // ---------------------------------------------------------------- round 37b: the rebuilt street pieces
  // fine crackle over a glaze: random-walk hairlines a shade darker, a few glints a shade lighter
  const crackle = (pc: PixelCanvas, dark: number, seed: number, n = 9) => {
    for (let k = 0; k < n; k++) {
      let x = Math.floor(hashf(k, 1, seed) * pc.w), y = Math.floor(hashf(k, 2, seed) * pc.h), d = Math.floor(hashf(k, 3, seed) * 4);
      for (let j = 0; j < 14; j++) {
        pc.blend((x + pc.w) % pc.w, (y + pc.h) % pc.h, dark, 0.55);
        if (hashf(k, j, seed + 1) < 0.3) d = (d + (hashf(k, j, seed + 2) < 0.5 ? 1 : 3)) % 4;
        x += [1, 0, -1, 0][d]; y += [0, 1, 0, -1][d];
      }
    }
  };
  A.add('jp_tnk_glaze', 32, 32, (pc) => {
    // shigaraki: a rich brown ash glaze running in streaks, toasted orange where it thinned, glossy pinpoints
    const R = makeRamp(0x6e4a2c, 6, { spread: 0.5, hueShift: 0.03 });
    pc.each((x, y) => { const run = Math.sin(x * 0.9 + hashf(x, 0, 37501) * 3) * 0.5 + 0.5; const v = 0.35 + run * 0.3 + (ph(x, y >> 2, 37502) - 0.5) * 0.3; pc.set(x, y, R[Math.max(0, Math.min(5, Math.floor(v * 6)))]); });
    for (let k = 0; k < 7; k++) { const x = Math.floor(hashf(k, 4, 37503) * 32); for (let y = Math.floor(hashf(k, 5, 37503) * 10); y < 32; y++) if (ph(x, y, 37504) < 0.8) pc.blend(x, y, 0x3a2414, 0.5); }
    for (let k = 0; k < 5; k++) pc.ditherBlob(hashf(k, 6, 37505) * 32, hashf(k, 7, 37505) * 32, 3, 2, 0xb8783a, 0.6);
    crackle(pc, 0x2a180c, 37506, 10);
    for (let k = 0; k < 12; k++) pc.set(Math.floor(hashf(k, 8, 37507) * 32), Math.floor(hashf(k, 9, 37507) * 32), 0xe8c898);
  });
  A.add('jp_tnk_belly', 32, 32, (pc) => {
    const R = makeRamp(0xe2cfa4, 5, { spread: 0.3 });
    fillNoise(pc, R, 0.55, 0.14, 3, 37511, 0.05);
    crackle(pc, 0x9a7a52, 37512, 14);
    for (let k = 0; k < 10; k++) pc.set(Math.floor(hashf(k, 1, 37513) * 32), Math.floor(hashf(k, 2, 37513) * 32), 0xfff8e8);
  });
  A.add('jp_tnk_dark', 16, 16, (pc) => {
    const R = makeRamp(0x2a1c14, 4, { spread: 0.4 });
    fillNoise(pc, R, 0.45, 0.16, 2, 37521, 0.06);
    crackle(pc, 0x120a06, 37522, 4);
    for (let k = 0; k < 5; k++) pc.set(Math.floor(hashf(k, 1, 37523) * 16), Math.floor(hashf(k, 2, 37523) * 16), 0x9a8270);
  });
  A.add('jp_tnk_hat', 32, 32, (pc) => {
    // a woven sedge hat: concentric rings of plait with a darker band, sun-bleached
    const R = makeRamp(0xc8a868, 5, { spread: 0.45 });
    pc.each((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5), a = Math.atan2(y - 15.5, x - 15.5); const ring = Math.floor(d * 0.75); const w = ((Math.floor(a * 9 + ring * 1.7) % 2) + 2) % 2; pc.set(x, y, R[(ring % 2 ? 3 : 2) - w + (d > 13 ? -1 : 0) + (ph(x, y, 37531) < 0.12 ? 1 : 0)]); });
    pc.each((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5); if (d > 5.2 && d < 6.6) pc.blend(x, y, 0x5a3a1e, 0.55); });
  });
  A.add('jp_tnk_ledger', 16, 16, (pc) => {
    // the bar tab: a cream booklet, a black ruled spine and a few columns of brush marks (unreadable)
    pc.fill(0xe8dcc0); pc.rect(0, 0, 2, 16, 0x1a1410);
    for (let r = 0; r < 4; r++) for (let y = 3; y < 14; y++) if (ph(r, y, 37541) < 0.7) pc.set(5 + r * 3, y, y % 3 === 0 ? 0x5a4a3a : 0x2a2018);
    pc.rect(11, 2, 3, 3, 0xb83a2a);
  });
  A.add('jp_post_red', 32, 32, (pc) => {
    // enamel post-box red over cast iron: deep gloss, chipped edges, rust bleeding down from the seams
    const R = makeRamp(0xc82a1c, 6, { spread: 0.34, hueShift: 0.01 });
    fillNoise(pc, R, 0.55, 0.1, 3, 37551, 0.04);
    for (let x = 0; x < 32; x++) { pc.blend(x, 6, 0x8a1a12, 0.5); pc.blend(x, 7, 0xf06a50, 0.25); }
    for (let k = 0; k < 6; k++) { const x = Math.floor(hashf(k, 1, 37552) * 32), y0 = 7 + Math.floor(hashf(k, 2, 37552) * 6), L = 6 + Math.floor(hashf(k, 3, 37552) * 16); for (let y = y0; y < Math.min(32, y0 + L); y++) pc.blend(x, y, 0x6a2a14, 0.6 * (1 - (y - y0) / L)); }
    for (let k = 0; k < 9; k++) { const x = Math.floor(hashf(k, 4, 37553) * 31), y = Math.floor(hashf(k, 5, 37553) * 31); pc.set(x, y, 0x3a2a24); pc.set(x + 1, y, 0x7a3a24); }
    for (let k = 0; k < 14; k++) pc.set(Math.floor(hashf(k, 6, 37554) * 32), Math.floor(hashf(k, 7, 37554) * 32), 0xff9a80);
    for (let y = 26; y < 32; y++) for (let x = 0; x < 32; x++) if (ph(x, y, 37555) < (y - 25) / 7) pc.blend(x, y, 0x4a2418, 0.55);
  });
  A.add('jp_post_plate', 16, 20, (pc) => {
    // the collection plate: white enamel, the post mark, a ruled table of times as pixel marks
    pc.fill(0xf4f2ea); pc.strokeRect(0, 0, 16, 20, 0x2a3a6a);
    pc.rect(6, 2, 4, 1, 0xc82a1c); pc.rect(6, 4, 4, 1, 0xc82a1c); pc.rect(7, 4, 2, 3, 0xc82a1c);
    for (let r = 0; r < 5; r++) { const y = 9 + r * 2; pc.hline(2, 13, y + 1, 0xc8ccd4); for (let x = 3; x < 13; x++) if (x !== 7 && ph(x, r, 37561) < 0.8) pc.set(x, y, x < 7 ? 0x2a3a6a : 0x1a1a1a); }
    pc.blend(1, 18, 0x8a5a3a, 0.5); pc.blend(14, 1, 0x8a5a3a, 0.4);
  });
  A.add('jp_bench_slat', 32, 16, (pc) => {
    // a park-bench slat out in the weather for decades: silver-grey grain, open checks, a knot, lichen at the ends
    const R = makeRamp(0x8e8676, 6, { spread: 0.42, hueShift: 0.02 });
    pc.each((x, y) => { const g = Math.sin(y * 1.7 + Math.sin(x * 0.21 + y * 0.4) * 1.6) * 0.5 + 0.5; pc.set(x, y, R[Math.max(0, Math.min(5, Math.floor(1 + g * 3 + (ph(x >> 1, y, 37571) - 0.5) * 1.6)))]); });
    for (let k = 0; k < 4; k++) { const y = 2 + Math.floor(hashf(k, 1, 37572) * 12), x0 = Math.floor(hashf(k, 2, 37572) * 24), L = 4 + Math.floor(hashf(k, 3, 37572) * 8); for (let x = x0; x < Math.min(32, x0 + L); x++) pc.set(x, y, 0x3a342c); }
    pc.ellipse(20, 8, 2, 1.4, 0x5a4a38); pc.set(20, 8, 0x2a221a);
    for (const x0 of [0, 30]) for (let x = x0; x < x0 + 2; x++) for (let y = 0; y < 16; y++) if (ph(x, y, 37573) < 0.5) pc.set(x, y, ph(x, y, 37574) < 0.5 ? 0x7a8a4a : 0x5a6a3a);
  });
  A.add('jp_bench_concrete', 16, 16, (pc) => {
    // precast concrete legs: aggregate showing, a rust stain under each bolt, moss creeping up from the ground
    const R = makeRamp(0x9a968a, 5, { spread: 0.32 });
    fillNoise(pc, R, 0.5, 0.14, 3, 37581, 0.12);
    for (let k = 0; k < 14; k++) pc.set(Math.floor(hashf(k, 1, 37582) * 16), Math.floor(hashf(k, 2, 37582) * 16), k % 2 ? 0x6a665e : 0xc8c4b8);
    for (let y = 11; y < 16; y++) for (let x = 0; x < 16; x++) if (ph(x, y, 37583) < (y - 10) / 6) pc.set(x, y, ph(x, y, 37584) < 0.5 ? 0x5a7a3a : 0x3e5a2a);
    for (let y = 2; y < 8; y++) pc.blend(4, y, 0x7a4a2a, 0.5 - y * 0.05);
  });
  A.add('jp_lilypad', 32, 32, (pc) => {
    // a water-lily pad from above: radial veins from the stem, darker heart, lighter wet rim, a sheen, a few spots
    const R = makeRamp(0x3e7a34, 6, { spread: 0.45, hueShift: 0.04 });
    pc.each((x, y) => {
      const dx = x - 15.5, dy = y - 15.5, d = Math.hypot(dx, dy) / 16, a = Math.atan2(dy, dx);
      const vein = Math.abs(Math.sin(a * 9)) < 0.12 && d > 0.08;
      let i = 1 + Math.floor(d * 3.2 + (ph(x, y, 37591) - 0.5) * 0.9);
      if (vein) i += 1;
      if (d > 0.9) i -= 1;
      pc.set(x, y, R[Math.max(0, Math.min(5, i))]);
    });
    pc.ditherBlob(10, 9, 5, 3, 0xbce0a0, 0.55);
    for (let k = 0; k < 5; k++) { const a = hashf(k, 1, 37592) * 6.28, r = 9 + hashf(k, 2, 37592) * 5; pc.set(Math.round(15.5 + Math.cos(a) * r), Math.round(15.5 + Math.sin(a) * r), 0x8a5a2a); }
  });
  A.add('jp_lily_petal', 8, 16, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xfff4f8, 0xf08ab0, Math.min(1, (16 - y) / 16 * 0.9 + Math.abs(x - 3.5) * 0.04))));
    for (let y = 2; y < 14; y++) pc.blend(4, y, 0xd86a98, 0.25);
  });
  // the tram's enamel: deep green below the waist, cream above, rivet rows, a grime wash rising from the bogies
  A.add('jp_tram_green', 32, 32, (pc) => {
    const R = makeRamp(0x2e6a48, 5, { spread: 0.4 });
    pc.each((x, y) => pc.set(x, y, R[2 + (tileFbm(x, y, 32, 32, 3, 2, 37801) > 0.62 ? 1 : 0) - (ph(x, y, 37802) < 0.04 ? 1 : 0)]));
    for (let x = 1; x < 32; x += 4) { pc.set(x, 2, R[4]); pc.set(x, 3, R[0]); pc.set(x + 2, 29, R[4]); pc.set(x + 2, 30, R[0]); }
    pc.each((x, y) => { if (y > 18) pc.blend(x, y, 0x3a2a1a, Math.min(0.45, (y - 18) / 30 + (tileFbm(x, y, 32, 32, 4, 2, 37803) - 0.5) * 0.3)); });
    for (let k = 0; k < 4; k++) { const x = Math.floor(hashf(k, 1, 37804) * 30); for (let y = 6; y < 20; y++) if (ph(x, y, 37805) < 0.7) pc.blend(x, y, 0x6a4a2a, 0.35); }
  });
  A.add('jp_tram_cream', 32, 32, (pc) => {
    const R = makeRamp(0xe8dcb8, 5, { spread: 0.3 });
    pc.each((x, y) => pc.set(x, y, R[2 + (tileFbm(x, y, 32, 32, 3, 2, 37806) > 0.6 ? 1 : 0) - (ph(x, y, 37807) < 0.05 ? 1 : 0)]));
    for (let x = 1; x < 32; x += 4) { pc.set(x, 1, R[4]); pc.set(x, 2, R[0]); }
    for (let k = 0; k < 3; k++) { const x = Math.floor(hashf(k, 2, 37808) * 30); for (let y = 0; y < 32; y++) if (ph(x, y, 37809) < 0.6) pc.blend(x, y, 0x8a7a5a, 0.25); }
  });
  // a lit tram window: the frame, the sash bar, seat backs and two hanging straps against warm light
  A.add('jp_tram_win', 16, 20, (pc) => {
    pc.fill(0x2a2620);
    for (let y = 1; y < 19; y++) for (let x = 1; x < 15; x++) pc.set(x, y, mixHex(0xfff0c8, 0xe8a858, y / 19));
    pc.rect(1, 1, 14, 1, 0xfff8e0); pc.rect(1, 9, 14, 1, 0x3a3428);
    for (const x of [4, 11]) { pc.rect(x, 2, 1, 3, 0x6a5a40); pc.rect(x - 1, 5, 3, 2, 0xd8d0b8); pc.set(x, 6, 0x6a5a40); }
    pc.rect(1, 14, 14, 5, 0x5a6a4a); pc.rect(1, 14, 14, 1, 0x7a8a6a); for (let x = 2; x < 15; x += 4) pc.rect(x, 15, 1, 4, 0x4a5a3a);
    pc.blend(2, 3, 0xffffff, 0.5); pc.blend(3, 2, 0xffffff, 0.5); pc.blend(2, 11, 0xffffff, 0.35);
  });
  A.add('jp_tram_roof', 32, 16, (pc) => {
    const R = makeRamp(0x8a8c84, 5, { spread: 0.35 });
    pc.each((x, y) => pc.set(x, y, R[2 + (tileFbm(x, y, 32, 16, 4, 2, 37810) > 0.6 ? 1 : 0) - (y % 8 === 0 ? 1 : 0) - (ph(x, y, 37811) < 0.05 ? 1 : 0)]));
    pc.each((x, y) => { if (tileFbm(x, y, 32, 16, 3, 2, 37812) > 0.66) pc.blend(x, y, 0x4a3a2a, 0.4); });
  });
  // namako-kabe: square dark tiles set on the diagonal with raised white plaster joints between them
  A.add('jp_namako', 32, 32, (pc) => {
    // the tiles behind the joints: dark fired clay, warm black with a dull sheen, pitted (the joints are modelled)
    const R = makeRamp(0x36302c, 5, { spread: 0.3 });
    pc.each((x, y) => pc.set(x, y, R[2 + (tileFbm(x, y, 32, 32, 4, 2, 37815) > 0.6 ? 1 : 0) - (ph(x, y, 37816) < 0.06 ? 1 : 0) + (tileFbm(x, y, 32, 32, 8, 2, 37817) < 0.3 ? -1 : 0)]));
  });
  // corrugated cardboard with its printed side: a tomato crate's red mark, a fragile glass, packing tape
  A.add('jp_cardboard', 32, 32, (pc) => {
    const R = makeRamp(0xc8a070, 5, { spread: 0.35 });
    pc.each((x, y) => pc.set(x, y, R[2 + (x % 3 === 0 ? -1 : 0) + (tileFbm(x, y, 32, 32, 4, 2, 37813) > 0.64 ? 1 : 0)]));
    pc.rect(13, 0, 6, 32, 0xb89a6a); for (let y = 0; y < 32; y += 3) pc.set(14 + (y % 4), y, 0xd8c8a0);
    pc.rect(3, 6, 7, 7, 0xc83a2a); pc.rect(4, 7, 5, 5, 0xe85a3a); pc.set(6, 5, 0x3a7a2a); pc.set(7, 5, 0x3a7a2a);
    pc.rect(22, 20, 6, 1, 0x3a2a1a); pc.rect(22, 22, 4, 1, 0x3a2a1a); pc.rect(24, 8, 3, 5, 0x3a2a1a); pc.rect(23, 13, 5, 1, 0x3a2a1a);
    pc.each((x, y) => { if (y > 24 && tileFbm(x, y, 32, 32, 3, 2, 37814) > 0.6) pc.blend(x, y, 0x5a3a1a, 0.4); });
  });
});

// ================================================================ floors and walls
defFloor({ key: 'jp_road', name: 'Old Asphalt', tex: ['jp_road', 'jp_road_b'], sound: 'concrete', outdoor: true, rotate: true });
defFloor({ key: 'jp_stone', name: 'Granite Setts', tex: ['jp_stone'], sound: 'tile', outdoor: true, side: 'jp_ishigaki' });
defFloor({ key: 'jp_moss', name: 'Moss', tex: ['jp_moss'], sound: 'grass', outdoor: true, rotate: true, forage: 'grass' });
defFloor({ key: 'jp_gravel', name: 'Raked Gravel', tex: ['jp_gravel'], sound: 'gravel', outdoor: true });
defFloor({ key: 'jp_earth', name: 'Packed Earth', tex: ['jp_earth'], sound: 'dirt', outdoor: true, rotate: true, diggable: true });
defFloor({ key: 'jp_tatami', name: 'Tatami', tex: ['jp_tatami'], sound: 'carpet', flammable: 0.5 });
defFloor({ key: 'jp_doma', name: 'Shop Floor', tex: ['jp_doma'], sound: 'concrete' });
defFloor({ key: 'jp_pond', name: 'Pond Shallows', tex: ['jp_pondbed_mid'], sound: 'water', outdoor: true, water: 'shallow', tainted: true, slow: 0.65, wet: 0.02, cold: -3, side: 'jp_pondbank' });
defFloor({ key: 'jp_pond_mid', name: 'Pond', tex: ['jp_pondbed_mid'], sound: 'deep', outdoor: true, water: 'deep', tainted: true, slow: 0.5, wet: 0.2, cold: -4, side: 'jp_pondbank' });
defFloor({ key: 'jp_pond_deep', name: 'Deep Pond', tex: ['jp_pondbed_mid'], sound: 'deep', outdoor: true, water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -5, side: 'jp_pondbank' });
defFloor({ key: 'jp_paddy', name: 'Rice Paddy', tex: ['jp_paddy'], sound: 'water', outdoor: true, water: 'shallow', tainted: true, slow: 0.6, wet: 0.015, side: 'jp_earth' });
defFloor({ key: 'jp_plank', name: 'Weathered Planks', tex: ['jp_plank'], sound: 'wood', outdoor: true, side: 'jp_wood_old' });
FLOOR_GLOSS.jp_road = 0.22; FLOOR_GLOSS.jp_stone = 0.18; FLOOR_GLOSS.jp_doma = 0.12; FLOOR_GLOSS.jp_plank = 0.08;
defWall({ key: 'jp_machiya', name: 'Machiya Front', tex: 'jp_wall_machiya', top: 'jp_wall_top', hp: 260, sound: 'wood', noWallpaper: true });
defWall({ key: 'jp_board', name: 'Charred Boards', tex: 'jp_wall_board', top: 'jp_wall_top', hp: 240, sound: 'wood', noWallpaper: true });
defWall({ key: 'jp_shopwall', name: 'Plaster Wall', tex: 'jp_wall_shop', top: 'jp_wall_top', hp: 200, sound: 'drywall' });
defWall({ key: 'jp_ishigaki', name: 'Stone Wall', tex: 'jp_ishigaki', top: 'jp_granite_moss', height: 0.9, hp: 900, sound: 'concrete', low: true, overTop: true, noWallpaper: true });
wallpaperId('jp_wall_shop');
wallpaperId('jp_wall_machiya');

// ================================================================ model helpers
/** a sloped run of roof tiles: from (zBack, yBack) down to (zFront, yFront), w wide, with a ridge cap and a fascia */
function roof(mb: MB, cx: number, w: number, zBack: number, yBack: number, zFront: number, yFront: number, ridge = true, tex = 'jp_kawara') {
  const L = Math.hypot(zFront - zBack, yBack - yFront), a = Math.atan2(yBack - yFront, zFront - zBack);
  mb.push(); mb.translate(cx, (yBack + yFront) / 2, (zBack + zFront) / 2); mb.rotateX(a);
  mb.box(0, -0.05, 0, w, 0.1, L, { top: tex, bottom: 'jp_cedar', sides: 'jp_lacquer' }, { bevel: false });
  // the eave's round end tiles
  for (let x = -w / 2 + 0.12; x < w / 2; x += 0.25) mb.cylinderZ(x, 0.06, L / 2 - 0.02, 0.06, 0.06, 6, 'jp_kawara', { color: 0x9aa4b0 });
  mb.pop();
  if (ridge) { mb.box(cx, yBack - 0.02, zBack, w + 0.1, 0.16, 0.22, 'jp_kawara', { color: 0x8a96a6, bevel: false }); mb.cylinderX(cx - w / 2 - 0.06, yBack + 0.16, zBack, 0.09, 0.12, 6, 'jp_kawara', { color: 0x6a7686 }); mb.cylinderX(cx + w / 2 - 0.06, yBack + 0.16, zBack, 0.09, 0.12, 6, 'jp_kawara', { color: 0x6a7686 }); }
}
/** a hip-ended gable roof over a block (both slopes): the ridge along x */
function gable(mb: MB, cx: number, w: number, d: number, yEave: number, yRidge: number, over = 0.45) {
  roof(mb, cx, w + over * 2, 0, yRidge, d / 2 + over, yEave, true);
  mb.push(); mb.rotateY(Math.PI); roof(mb, -cx, w + over * 2, 0, yRidge, d / 2 + over, yEave, false); mb.pop();
}
/** a paper lantern: ribbed cylinder, black lacquer caps, glowing */
/** A knotted net as real strands (two diagonal sets of thin ribbons) over a sheet P(s, t), s and t in 0..1, so the
 *  bags and the ground show through the holes instead of a printed checker. `straight` draws each strand as one piece
 *  (flat panels); otherwise one piece per cell so the net drapes. A hem cord runs round the edge. */
function netSheet(mb: MB, P: (s: number, t: number) => number[], ns: number, nt: number, w: number, color: number, o: { straight?: boolean; hem?: number; tex?: string } = {}) {
  const tex = o.tex ?? 'plastic_white', UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const at = (a: number, b: number) => P(a / ns, b / nt);
  const nrm = (a: number, b: number) => {
    const p = at(a, b), pa = at(a + 0.02, b), pb = at(a, b + 0.02);
    const u = [pa[0] - p[0], pa[1] - p[1], pa[2] - p[2]], v = [pb[0] - p[0], pb[1] - p[1], pb[2] - p[2]];
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  };
  const seg = (a0: number, b0: number, a1: number, b1: number, hw = w, col = color) => {
    const p0 = at(a0, b0), p1 = at(a1, b1), n = nrm((a0 + a1) / 2, (b0 + b1) / 2);
    const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    let sx = d[1] * n[2] - d[2] * n[1], sy = d[2] * n[0] - d[0] * n[2], sz = d[0] * n[1] - d[1] * n[0];
    const L = Math.hypot(sx, sy, sz) || 1; sx *= hw / L; sy *= hw / L; sz *= hw / L;
    const q = [[p0[0] - sx, p0[1] - sy, p0[2] - sz], [p1[0] - sx, p1[1] - sy, p1[2] - sz], [p1[0] + sx, p1[1] + sy, p1[2] + sz], [p0[0] + sx, p0[1] + sy, p0[2] + sz]];
    mb.quadRaw(q, UV, tex, col, 1); mb.quadRaw([...q].reverse(), UV, tex, col, 0.8);
  };
  for (let c = 1; c < ns + nt; c++) { // strands along a + b = c
    const a0 = Math.max(0, c - nt), a1 = Math.min(ns, c);
    if (o.straight) seg(a0, c - a0, a1, c - a1); else for (let a = a0; a < a1; a++) seg(a, c - a, a + 1, c - a - 1);
  }
  for (let c = 1 - nt; c < ns; c++) { // strands along a - b = c
    const a0 = Math.max(0, c), a1 = Math.min(ns, c + nt);
    if (o.straight) seg(a0, a0 - c, a1, a1 - c); else for (let a = a0; a < a1; a++) seg(a, a - c, a + 1, a + 1 - c);
  }
  if (o.hem) {
    const hc = mixHex(color, 0x000000, 0.25), st = o.straight ? 1 : 2;
    for (let a = 0; a < ns; a += st) { seg(a, 0, Math.min(ns, a + st), 0, o.hem, hc); seg(a, nt, Math.min(ns, a + st), nt, o.hem, hc); }
    for (let b = 0; b < nt; b += st) { seg(0, b, 0, Math.min(nt, b + st), o.hem, hc); seg(ns, b, ns, Math.min(nt, b + st), o.hem, hc); }
  }
}
function chochin(mb: MB, x: number, y: number, z: number, r: number, h: number, tex = 'jp_chochin', glow = 0.85) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, s0 = Math.sin(Math.PI * (0.18 + t0 * 0.64)), s1 = Math.sin(Math.PI * (0.18 + t1 * 0.64));
    mb.cylinder(x, y + t0 * h, z, r * s0, h / n, 10, tex, { rTop: r * s1, caps: false, emissive: glow, uvScale: 1 });
  }
  mb.cylinder(x, y - 0.02, z, r * 0.6, 0.04, 10, 'jp_lacquer');
  mb.cylinder(x, y + h - 0.02, z, r * 0.6, 0.04, 10, 'jp_lacquer');
  mb.cylinder(x, y + h + 0.02, z, 0.006, 0.12, 4, 'metal_dark');
}
const STATE_V = (s: Record<string, any>) => String(s.v ?? 0);

// ================================================================ buildings
for (const [key, name, shut] of [['jp_machiya', 'Machiya', false], ['jp_machiya_shut', 'Shuttered Machiya', true]] as const) {
  defObj({
    key, name, w: 3, d: 3, height: 5.6, block: 'solid', blocksSight: true, tall: true, sound: 'wood', flammable: 0.6, hp: 4000,
    tags: [...T, 'building'], variant: STATE_V,
    desc: shut ? 'A townhouse with its rain shutters drawn across. There is a light on behind them. There is always a light on behind them.' : 'An old townhouse: a lattice front, a lit paper screen behind it, a roof of grey tiles. Somebody is home; you can hear a radio.',
    model: (mb, s) => {
      const v = s.v ?? 0, W = 3, D = 3;
      const noren = [0x1e2e5a, 0x6a1e1e, 0x2a4a2a, 0x4a3a2a][v % 4];
      // ground floor: a plaster plinth, posts, the lattice front (lit or shuttered), side walls of board
      mb.box(0, 0, 0, W, 0.18, D, 'jp_granite', { bevel: false });
      mb.box(0, 0.18, -0.15, W - 0.1, 2.5, D - 0.4, { sides: 'jp_wall_board', top: 'jp_cedar', south: 'jp_wall_board' }, { bevel: false });
      for (const x of [-1.45, -0.5, 0.5, 1.45]) mb.box(x, 0.18, D / 2 - 0.2, 0.14, 2.6, 0.14, 'jp_cedar', { color: 0x6a4a34 });
      mb.box(0, 2.6, D / 2 - 0.2, W, 0.18, 0.18, 'jp_cedar', { color: 0x5a3a28 });
      if (shut) {
        mb.box(0, 0.25, D / 2 - 0.3, W - 0.3, 2.3, 0.06, 'jp_wood_old', { color: 0x9a8e7a });
        for (let x = -1.3; x < 1.4; x += 0.33) mb.box(x, 0.25, D / 2 - 0.26, 0.03, 2.3, 0.03, 'jp_cedar', { color: 0x4a3a2c });
        mb.box(0.9, 0.9, D / 2 - 0.22, 0.3, 0.02, 0.02, 'metal_brass');
      } else {
        mb.box(-0.97, 0.25, D / 2 - 0.27, 0.92, 2.3, 0.05, 'jp_koshi_lit', { fit: true, emissive: 0.35 });
        mb.box(0.97, 0.25, D / 2 - 0.27, 0.92, 2.3, 0.05, 'jp_koshi', { fit: true });
        // the entry: a sliding door half open, the noren over it, a step stone
        mb.box(0, 0.25, D / 2 - 0.4, 0.86, 2.2, 0.04, 'jp_shoji', { emissive: 0.55 });
        mb.box(0, 2.0, D / 2 - 0.15, 0.9, 0.5, 0.02, 'jp_noren', { fit: true, color: noren | 0x202020 });
        mb.box(0, 0, D / 2 + 0.25, 0.6, 0.12, 0.35, 'jp_granite');
      }
      // the lower eave (hisashi) over the street
      roof(mb, 0, W + 0.3, D / 2 - 0.3, 3.0, D / 2 + 0.55, 2.62, false);
      for (const x of [-1.2, 0, 1.2]) rod(mb, x, 2.66, D / 2 + 0.4, x, 3.0, D / 2 - 0.2, 0.025, 4, 'jp_cedar');
      // upper storey: plaster, mushiko windows, a balcony rail
      mb.box(0, 2.78, -0.25, W - 0.2, 1.65, D - 0.7, { sides: 'jp_wall_board', south: 'jp_wall_machiya', top: 'jp_cedar' }, { bevel: false, fit: { south: true } });
      for (const x of [-0.75, 0.75]) mb.box(x, 3.15, D / 2 - 0.58, 0.9, 0.75, 0.05, 'jp_mushiko', { fit: true });
      if (v % 2) for (let x = -1.3; x <= 1.3; x += 0.13) mb.box(x, 3.0, D / 2 - 0.42, 0.025, 0.55, 0.025, 'jp_cedar');
      // the main roof, gabled, ridge along the street
      gable(mb, 0, W, D - 0.7, 4.35, 5.45, 0.4);
      // a clay-tiled side firewall step (udatsu) on one end
      if (v % 3 === 0) { mb.box(W / 2 - 0.1, 2.8, -0.2, 0.2, 2.0, D - 0.8, 'jp_wall_machiya', { color: 0xf0e8d8 }); mb.box(W / 2 - 0.1, 4.8, -0.2, 0.36, 0.1, D - 0.6, 'jp_kawara'); }
      // a TV aerial and a drain pipe
      rod(mb, -1.1, 5.0, -0.3, -1.1, 6.0, -0.3, 0.015, 4, 'metal_grey');
      for (let k = 0; k < 4; k++) rod(mb, -1.4, 5.8 - k * 0.08, -0.3, -0.8, 5.8 - k * 0.08, -0.3, 0.008, 4, 'metal_grey');
      mb.cylinder(-W / 2 + 0.08, 0.2, D / 2 - 0.1, 0.04, 2.45, 6, 'metal_brushed', { color: 0x8a8a7a });
    },
  });
}
defObj({
  key: 'jp_kura', name: 'Kura Storehouse', w: 2, d: 2, height: 5.0, block: 'solid', blocksSight: true, tall: true, sound: 'wood', hp: 6000,
  tags: [...T, 'building'],
  desc: 'A storehouse with walls of white plaster a hand thick and an iron-bound door. The door is warm.',
  model: (mb) => {
    // a kura: a mossy granite plinth, white shikkui walls a hand thick, the namako tile skirt in a black frame,
    // a deep iron-bound fire door in stepped plaster jambs with its lock, a barred window with a plaster shutter
    // up in the gable, the family crest in relief, a hip roof of kawara with oni tiles, downpipe and rain chain
    mb.box(0, 0, 0, 2, 0.4, 2, 'jp_granite_moss', { bevel: 0.03 });
    mb.box(0, 0.4, 0, 1.8, 3.3, 1.8, { sides: 'jp_shikkui', top: 'jp_cedar', north: 'jp_shikkui', south: 'jp_shikkui' }, { bevel: false });
    mb.box(0, 0.4, 0, 1.86, 1.3, 1.86, 'jp_namako', { bevel: false, uvScale: 1.6 });
    // the namako joints: fat rounded ribs of white lime on the diagonal, both ways, over the dark tiles (not across the door)
    for (const [ax, sgn] of [['z', 1], ['z', -1], ['x', 1], ['x', -1]] as const) {
      const pos = (u: number, y: number) => (ax === 'z' ? [u, y, sgn * 0.938] : [sgn * 0.938, y, u]) as [number, number, number];
      const ya = 0.44, yb = 1.66, ym = (ya + yb) / 2, U = 0.9, gap = ax === 'z' && sgn > 0 ? 0.47 : 0;
      for (const dir of [1, -1]) for (let c = -2.6; c <= 2.6; c += 0.27) {
        // the line u = c + dir * (y - ym), clipped to the skirt and split round the door
        let y0 = Math.max(ya, Math.min(ym + (-U - c) / dir, ym + (U - c) / dir)), y1 = Math.min(yb, Math.max(ym + (-U - c) / dir, ym + (U - c) / dir));
        if (y1 - y0 < 0.02) continue;
        const pieces: [number, number][] = [];
        if (gap) {
          const yg0 = Math.min(ym + (-gap - c) / dir, ym + (gap - c) / dir), yg1 = Math.max(ym + (-gap - c) / dir, ym + (gap - c) / dir);
          if (yg0 > y0) pieces.push([y0, Math.min(y1, yg0)]); if (yg1 < y1) pieces.push([Math.max(y0, yg1), y1]);
        } else pieces.push([y0, y1]);
        for (const [p0, p1] of pieces) { if (p1 - p0 < 0.02) continue; const a = pos(c + dir * (p0 - ym), p0), b = pos(c + dir * (p1 - ym), p1); rod(mb, a[0], a[1], a[2], b[0], b[1], b[2], 0.017, 6, 'jp_shikkui', { color: 0xf2eee4 }); }
      }
    }
    mb.box(0, 1.68, 0, 1.9, 0.08, 1.9, 'jp_shikkui', { color: 0xe8e4d8, bevel: 0.02 });
    for (const [x, z] of [[-0.93, -0.93], [0.93, -0.93], [-0.93, 0.93], [0.93, 0.93]] as const) mb.box(x, 0.4, z, 0.08, 1.3, 0.08, 'jp_lacquer', { bevel: false });
    mb.box(0, 3.62, 0, 1.94, 0.12, 1.94, 'jp_shikkui', { color: 0xe0dcd0, bevel: 0.02 });
    // the fire door: stepped plaster jambs, the thick door ajar, iron straps and studs, a big padlock
    for (let k = 0; k < 3; k++) mb.box(0, 0.4, 0.92 + k * 0.03, 0.9 - k * 0.1, 2.0 - k * 0.08, 0.04, 'jp_shikkui', { color: [0xf0ece0, 0xe4e0d4, 0xd8d4c8][k], bevel: 0.01 });
    mb.box(0, 0.4, 1.02, 0.62, 1.78, 0.06, 'metal_rusty', { color: 0x5a4a3c });
    for (const y of [0.7, 1.3, 1.9]) { mb.box(0, y, 1.055, 0.64, 0.05, 0.012, 'metal_dark', { color: 0x2a2420, bevel: false }); for (let k = 0; k < 5; k++) mb.sphere(-0.24 + k * 0.12, y + 0.025, 1.062, 0.012, 4, 3, 'metal_dark'); }
    mb.box(0.18, 1.18, 1.06, 0.1, 0.16, 0.04, 'metal_brass', { color: 0x9a7a3a });
    torus(mb, 0.18, 1.3, 1.08, 0.035, 0.008, 8, 3, 'metal_dark');
    mb.box(0, 2.42, 1.0, 0.04, 0.04, 0.12, 'metal_dark');
    // the high window: plaster shutter swung open, iron bars, dark inside
    mb.box(0, 2.62, 0.92, 0.56, 0.5, 0.06, 'jp_shikkui', { color: 0xe8e4d8, bevel: 0.01 });
    mb.box(0, 2.68, 0.95, 0.4, 0.36, 0.02, 'q_void', { color: 0x141210, bevel: false });
    for (let k = 0; k < 4; k++) mb.cylinder(-0.15 + k * 0.1, 2.68, 0.965, 0.012, 0.36, 5, 'metal_dark');
    mb.push(); mb.translate(0.3, 2.62, 0.96); mb.rotateY(-1.2); mb.box(0.22, 0, 0, 0.44, 0.48, 0.08, 'jp_shikkui', { color: 0xf0ece0, bevel: 0.01 }); mb.pop();
    // the crest on the gable: a ring and three tomoe swirls in relief
    mb.push(); mb.translate(0, 3.95, 0.93); mb.rotateX(Math.PI / 2);
    torus(mb, 0, 0, 0, 0.17, 0.02, 14, 3, 'jp_shikkui', { color: 0x2a2a2a });
    for (let k = 0; k < 3; k++) { const a = k * 2.094; mb.sphere(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07, 0.045, 7, 4, 'jp_lacquer', { sy: 0.4 }); }
    mb.pop();
    // stains running down from the eaves, a downpipe
    for (const x of [-0.6, 0.45]) mb.box(x, 2.2, 0.902, 0.08, 1.4, 0.004, 'jp_wood_old', { color: 0xb8b0a0, bevel: false });
    mb.cylinder(0.85, 0.4, 0.9, 0.04, 3.3, 8, 'metal_brushed', { color: 0x6a6a5a });
    gable(mb, 0, 1.8, 1.8, 3.72, 4.6, 0.3);
    for (const sx of [-1, 1]) { mb.box(sx * 1.08, 4.62, 0, 0.18, 0.28, 0.24, 'jp_kawara', { color: 0x6a7686 }); mb.sphere(sx * 1.08, 4.92, 0, 0.09, 6, 4, 'jp_kawara', { color: 0x5a6676 }); }
  },
});
defObj({
  key: 'jp_eave', name: 'Tiled Eave', w: 1, d: 1, height: 3.0, block: 'none', onWall: true, sound: 'wood',
  tags: [...T, 'building'], noShadow: false,
  desc: 'A short run of tiled eave over a shopfront.',
  model: (mb) => {
    // mounted on the north edge of its tile: it sticks out south over the street
    roof(mb, 0, 1.02, -0.5, 3.05, 0.25, 2.68, false);
    rod(mb, 0, 2.72, 0.12, 0, 3.0, -0.48, 0.03, 4, 'jp_cedar');
  },
});
defObj({
  key: 'jp_noren', name: 'Noren', w: 1, d: 1, height: 2.3, block: 'none', onWall: true, sound: 'fabric', flammable: 0.8, dynamic: true,
  tags: [...T, 'fabric'], variant: STATE_V,
  desc: 'A split curtain over a doorway: the shop is open.',
  model: (mb, s) => {
    const c = [0xffffff, 0xd88a8a, 0x9ad89a][(s.v ?? 0) % 3];
    rod(mb, -0.6, 2.28, -0.42, 0.6, 2.28, -0.42, 0.015, 5, 'jp_cedar');
    for (let k = 0; k < 3; k++) mb.box(-0.4 + k * 0.4, 1.55, -0.42, 0.38, 0.72, 0.012, 'jp_noren', { color: c, sway: 0.6 + k * 0.1, uvOffset: [k * 0.4, 0], uvScale: 1 });
  },
});
defObj({
  key: 'jp_chochin', name: 'Red Lantern', w: 1, d: 1, height: 2.6, block: 'none', onWall: true, sound: 'paper', flammable: 0.9,
  tags: [...T, 'lantern', 'light'],
  light: { color: 0xff8a4a, intensity: 1.05, radius: 4.6, y: 2.0, kind: 'lamp', flicker: 0.06, power: false },
  desc: 'A red paper lantern on a bracket. It is lit, and it sways a little toward you when you pass.',
  model: (mb) => {
    rod(mb, 0, 2.5, -0.46, 0, 2.5, -0.22, 0.012, 4, 'metal_dark');
    chochin(mb, 0, 1.72, -0.22, 0.17, 0.62, 'jp_chochin', 0.9);
  },
});
defObj({
  key: 'jp_lantern_post', name: 'Lantern Post', w: 1, d: 1, height: 2.2, block: 'low', sound: 'wood', flammable: 0.7,
  tags: [...T, 'lantern', 'light'], variant: STATE_V,
  light: { color: 0xffb070, intensity: 1.0, radius: 5.0, y: 1.6, kind: 'fire', flicker: 0.12, power: false },
  desc: 'A paper lantern hung from a wooden post at the roadside, a candle in it.',
  model: (mb, s) => {
    // a cedar lantern post on a granite footing: iron straps at the foot, a bracket arm with a carved end and
    // a diagonal brace, an iron hook and chain, and the paper chōchin glowing
    mb.box(0, 0, 0, 0.32, 0.12, 0.32, 'jp_granite', { bevel: 0.02 });
    mb.box(0, 0.12, 0, 0.26, 0.04, 0.26, 'jp_granite', { color: 0x9a968c });
    mb.box(0, 0.12, 0, 0.12, 2.0, 0.12, 'jp_cedar', { color: 0x7a5a40, bevel: 0.012 });
    for (const y of [0.22, 0.34]) mb.box(0, y, 0, 0.135, 0.03, 0.135, 'metal_dark', { color: 0x2a2a2a, bevel: false });
    mb.box(0, 2.12, 0, 0.16, 0.06, 0.16, 'jp_cedar', { color: 0x5a3a24 });
    mb.box(0.2, 1.96, 0, 0.56, 0.08, 0.08, 'jp_cedar', { color: 0x6a4a30, bevel: 0.01 });
    mb.box(0.47, 1.94, 0, 0.04, 0.12, 0.09, 'jp_cedar', { color: 0x5a3a24 });
    rod(mb, 0.05, 1.6, 0, 0.3, 1.96, 0, 0.02, 4, 'jp_cedar', { color: 0x6a4a30 });
    rod(mb, 0.38, 1.96, 0, 0.38, 1.87, 0, 0.006, 3, 'metal_dark');
    for (let k = 0; k < 3; k++) torus(mb, 0.38, 1.85 - k * 0.025, 0, 0.01, 0.003, 6, 3, 'metal_dark');
    chochin(mb, 0.38, 1.25, 0, 0.15, 0.55, (s.v ?? 0) % 2 ? 'jp_chochin' : 'jp_chochin_w', 0.9);
    mb.box(0, 1.1, 0.062, 0.08, 0.35, 0.004, 'paper', { color: 0xf0e8d4, bevel: false });
    for (let k = 0; k < 4; k++) mb.box(0, 1.24 - k * 0.07, 0.065, 0.03, 0.03, 0.002, 'q_void', { color: 0x1a1a1a, bevel: false });
  },
});
defObj({
  key: 'jp_pole', name: 'Utility Pole', w: 1, d: 1, height: 7.0, block: 'solid', tall: true, sound: 'metal', hp: 3500,
  tags: [...T, 'street', 'electrical'], variant: STATE_V,
  light: { color: 0xfff0d0, intensity: 0.95, radius: 7.5, y: 4.6, kind: 'sodium', flicker: 0.04, power: false },
  desc: 'A concrete pole with a cat\'s cradle of wires, a transformer can, a little street lamp and an enamel sign. The wires sag all the way to the next pole and then to nowhere.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    mb.cylinder(0, 0, 0, 0.15, 6.9, 10, 'metal_grey', { rTop: 0.1, color: 0xb8b4a8 });
    // cross-arms across the line, the wires running along it (state.span: metres to the next pole, along local x)
    const span = s.span ?? 0;
    for (const y of [5.4, 6.15]) {
      mb.box(0, y, 0, 0.09, 0.09, 1.7, 'metal_dark');
      for (const zz of [-0.7, -0.25, 0.25, 0.7]) {
        mb.cylinder(0, y + 0.09, zz, 0.035, 0.12, 6, 'porcelain', { color: 0xe8e4d8 });
        // three lines on the top arm, one on the lower (the rest of the insulators stand empty): enough to read as a
        // Japanese street without hatching the road
        const strung = y > 6 ? zz !== 0.25 : zz === -0.7;
        if (span && strung) {
          const N = 10, sag = 0.55 + Math.abs(zz) * 0.12;
          for (let k = 0; k < N; k++) {
            const t0 = k / N, t1 = (k + 1) / N, s0 = 4 * t0 * (1 - t0) * sag, s1 = 4 * t1 * (1 - t1) * sag;
            rod(mb, span * t0, y + 0.2 - s0, zz, span * t1, y + 0.2 - s1, zz, 0.012, 4, 'plastic_black');
          }
        }
      }
    }
    if (span) for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8; rod(mb, span * t0, 4.95 - 4 * t0 * (1 - t0) * 0.8, 0.32, span * t1, 4.95 - 4 * t1 * (1 - t1) * 0.8, 0.32, 0.02, 4, 'plastic_black'); }
    for (const s2 of [-1, 1]) rod(mb, 0, 4.9, 0.06, 0.06, 5.4, s2 * 0.55, 0.02, 4, 'metal_dark');
    // transformer can and the cables down to it
    mb.cylinder(0.05, 4.5, 0.32, 0.22, 0.65, 10, 'metal_grey', { color: 0x9aa4a0 });
    mb.cylinder(0.05, 5.15, 0.32, 0.23, 0.05, 10, 'metal_dark');
    rod(mb, 0.0, 5.2, 0.32, -0.25, 5.45, 0.0, 0.01, 4, 'plastic_black');
    rod(mb, 0.1, 5.2, 0.32, 0.25, 5.45, 0.0, 0.01, 4, 'plastic_black');
    // the street lamp on its arm, curved over the road
    rod(mb, 0, 4.4, 0, 0, 4.7, 0.7, 0.03, 5, 'metal_dark');
    mb.box(0, 4.55, 0.85, 0.22, 0.08, 0.36, 'metal_painted_green');
    mb.box(0, 4.5, 0.85, 0.18, 0.05, 0.3, 'plastic_white', { emissive: 1.0, color: 0xfff4dc });
    // the yellow-and-black guard sleeve at the foot, the step bolts, an enamel sign
    mb.cylinder(0, 0, 0, 0.165, 1.6, 10, 'metal_painted_green', { color: 0xf0c020, caps: false });
    for (let y = 0.15; y < 1.6; y += 0.4) mb.cylinder(0, y, 0, 0.168, 0.12, 10, 'jp_lacquer', { caps: false });
    for (let y = 2.0; y < 4.4; y += 0.38) { const a = Math.round(y / 0.38) % 2 ? 1 : -1; mb.box(a * 0.18, y, 0, 0.14, 0.025, 0.025, 'metal_grey'); }
    mb.box(0, 2.2, 0.16, 0.34, 0.5, 0.02, ['jp_sign_a', 'jp_sign_b', 'jp_sign_c'][v % 3], { fit: true });
    if (v % 2) { mb.box(0, 1.75, 0.16, 0.22, 0.28, 0.015, 'jp_poster', { fit: true }); }
  },
});
defObj({
  key: 'jp_vending', name: 'Vending Machine', w: 1, d: 1, height: 1.85, block: 'solid', sound: 'metal', hp: 900,
  tags: [...T, 'vending', 'light'], variant: STATE_V, movable: 260,
  container: { capacity: 12, kind: 'vending', loot: 'jp_vend' },
  light: { color: 0xe8f4ff, intensity: 1.1, radius: 4.2, y: 1.3, kind: 'screen', power: false },
  hum: 'fridge',
  desc: 'A drinks machine glowing white at the roadside, the only bright thing for a long way. Every drink in it is a brand you almost remember. It takes your coins. It does not always give them back.',
  model: (mb, s) => {
    const v = s.v ?? 0, tint = [0xffffff, 0xffe8e0, 0xe0f0ff][v % 3], trim = [0xd83a2a, 0x2a5aa8, 0x3a8a4a][v % 3];
    // the cabinet on levelling feet, a coloured header, the lit display behind a recessed glass door,
    // the button rail, coin and bill slots, the change cup, the take-out flap, side stickers and rust at the foot
    for (const x of [-0.4, 0.4]) for (const z of [-0.32, 0.32]) mb.cylinder(x, 0, z, 0.03, 0.05, 6, 'metal_dark');
    mb.box(0, 0.05, 0, 0.92, 1.8, 0.8, { sides: 'jp_vend_side', top: 'metal_grey', south: 'jp_vend_side', north: 'metal_grey' }, { color: tint, bevel: 0.025 });
    mb.box(0, 1.68, 0.02, 0.94, 0.17, 0.8, 'plastic_white', { color: trim, bevel: 0.02 });
    mb.box(0, 1.71, 0.42, 0.8, 0.1, 0.01, 'plastic_white', { color: 0xfff4e8, emissive: 0.8, bevel: false });
    for (let k = 0; k < 5; k++) mb.box(-0.3 + k * 0.15, 1.73, 0.427, 0.08, 0.05, 0.003, 'q_void', { color: mixHex(trim, 0x000000, 0.3), bevel: false });
    // the display door: a steel frame, the glass, the lit shelves of dummy cans
    mb.box(0, 0.78, 0.4, 0.86, 0.9, 0.03, 'metal_brushed', { color: 0xd8dce0 });
    mb.box(0, 0.82, 0.413, 0.78, 0.82, 0.01, 'jp_vend', { fit: true, emissive: 0.9, bevel: false });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
      const x = -0.31 + k * 0.124, y = 0.88 + r * 0.26, c = [0xd83a2a, 0x2a5aa8, 0xe8b830, 0x3a9a5a, 0x8a4a2a, 0xe8e8e0, 0x1a1a1a, 0xe87a2a][(r * 6 + k * 5 + v) % 8];
      mb.cylinder(x, y, 0.4, 0.03, 0.12, 8, 'metal_brushed', { color: c, emissive: 0.35 });
      mb.box(x, y - 0.04, 0.428, 0.05, 0.02, 0.012, 'plastic_white', { color: (k + r) % 3 ? 0x40ff70 : 0xff4030, emissive: 0.9, bevel: false });
    }
    // the coin panel at the side of the door
    mb.box(0.3, 0.52, 0.41, 0.24, 0.24, 0.03, 'metal_grey', { color: 0xb8bcc0 });
    mb.box(0.3, 0.68, 0.428, 0.07, 0.012, 0.01, 'q_void', { color: 0x0a0a0a, bevel: false });
    mb.box(0.3, 0.58, 0.428, 0.16, 0.012, 0.01, 'q_void', { color: 0x0a0a0a, bevel: false });
    mb.box(0.3, 0.6, 0.426, 0.12, 0.03, 0.006, 'plastic_white', { color: 0x40ff70, emissive: 0.8, bevel: false });
    mb.cylinderZ(0.38, 0.47, 0.43, 0.02, 0.02, 8, 'metal_brushed', { color: 0xd84a3a });
    mb.box(0.24, 0.44, 0.42, 0.08, 0.06, 0.03, 'q_void', { color: 0x141414 });
    // the take-out flap at the bottom, scuffed
    mb.box(-0.06, 0.12, 0.4, 0.62, 0.26, 0.04, 'metal_grey', { color: 0x9aa0a4 });
    mb.box(-0.06, 0.15, 0.422, 0.54, 0.18, 0.01, 'plastic_black', { color: 0x1e2022, bevel: false });
    mb.box(-0.06, 0.32, 0.43, 0.6, 0.02, 0.02, 'metal_brushed');
    // stickers on the side and a rust bloom at the kick plate
    mb.box(-0.465, 0.9, 0.1, 0.005, 0.2, 0.26, 'jp_poster', { fit: true, bevel: false });
    mb.box(0.465, 1.2, -0.12, 0.005, 0.14, 0.14, 'jp_sign_b', { fit: true, bevel: false });
    mb.box(0, 0.05, 0.4, 0.92, 0.06, 0.02, 'metal_rusty', { color: 0x8a5a3a, bevel: false });
    // a recycle bin beside it, cans in it
    mb.cylinder(0.64, 0.0, 0.18, 0.15, 0.55, 12, 'plastic_blue', { color: 0x3a6ac8 });
    mb.cylinder(0.64, 0.55, 0.18, 0.16, 0.04, 12, 'plastic_white');
    for (let k = 0; k < 2; k++) mb.cylinderZ(0.64 - 0.05 + k * 0.1, 0.59, 0.27, 0.03, 0.01, 8, 'q_void', { color: 0x0a0a0a });
    for (let k = 0; k < 3; k++) mb.cylinder(0.6 + k * 0.04, 0.59, 0.14 + (k % 2) * 0.06, 0.03, 0.08, 6, 'metal_brushed', { color: [0xd83a2a, 0x2a5aa8, 0xe8b830][k] });
    mb.push(); mb.translate(0.82, 0.03, 0.42); mb.rotateZ(Math.PI / 2); mb.cylinder(0, 0, 0, 0.03, 0.11, 8, 'metal_brushed', { color: 0x3a9a5a }); mb.pop();
  },
});
defObj({
  key: 'jp_postbox', name: 'Post Box', w: 1, d: 1, height: 1.4, block: 'solid', sound: 'metal', hp: 1500,
  tags: [...T, 'street'],
  container: { capacity: 6, kind: 'mailbox', loot: 'jp_letters' },
  desc: 'A round red post box on a short neck. The last collection was at 18:48. It is still 18:48.',
  model: (mb) => {
    // the old cast-iron pillar box: a concrete footing, a flared iron foot, the enamel drum, a cornice band, the
    // dome and its knob; on the front the hooded slot, the post mark, the collection plate and the collection door
    mb.box(0, 0, 0, 0.62, 0.06, 0.62, 'jp_bench_concrete', { color: 0xc8c4b8 });
    mb.cylinder(0, 0.06, 0, 0.27, 0.07, 18, 'metal_dark', { rTop: 0.245, color: 0x5a2a20 });
    mb.cylinder(0, 0.13, 0, 0.235, 0.03, 18, 'jp_post_red', { color: 0xb8281c });
    mb.cylinder(0, 0.16, 0, 0.225, 0.94, 18, 'jp_post_red', { bevel: false });
    for (const y of [0.42, 0.82]) mb.cylinder(0, y, 0, 0.229, 0.018, 18, 'jp_post_red', { color: 0xa82218, bevel: false });
    mb.cylinder(0, 1.1, 0, 0.245, 0.05, 18, 'jp_post_red', { color: 0xb02418 });
    mb.cylinder(0, 1.15, 0, 0.235, 0.025, 18, 'jp_post_red', { color: 0x9a2016 });
    mb.sphere(0, 1.175, 0, 0.232, 18, 7, 'jp_post_red', { sy: 0.5, bevel: false });
    mb.cylinder(0, 1.27, 0, 0.035, 0.05, 8, 'jp_post_red', { rTop: 0.02, color: 0xa82218 });
    mb.sphere(0, 1.33, 0, 0.03, 8, 4, 'jp_post_red', { color: 0xb02418 });
    // the slot under a cast hood with a lip; the dark throat behind it
    mb.box(0, 0.93, 0.205, 0.22, 0.04, 0.04, 'metal_dark', { color: 0x140c0a, bevel: false });
    mb.box(0, 0.925, 0.228, 0.25, 0.012, 0.02, 'jp_post_red', { color: 0xa82218, bevel: false });
    mb.push(); mb.translate(0, 0.985, 0.235); mb.rotateX(0.5); mb.box(0, 0, 0, 0.27, 0.012, 0.07, 'jp_post_red', { color: 0xc02a1c, bevel: false }); mb.pop();
    for (const x of [-0.13, 0.13]) mb.box(x, 0.93, 0.225, 0.015, 0.07, 0.03, 'jp_post_red', { color: 0x9a2016, bevel: false });
    // the post mark cast proud on the drum
    mb.box(0, 1.03, 0.226, 0.08, 0.012, 0.01, 'plastic_white', { color: 0xf4f0e6, bevel: false });
    mb.box(0, 1.005, 0.226, 0.08, 0.012, 0.01, 'plastic_white', { color: 0xf4f0e6, bevel: false });
    mb.box(0, 0.965, 0.226, 0.014, 0.04, 0.01, 'plastic_white', { color: 0xf4f0e6, bevel: false });
    // the collection-time plate in its frame, four screws
    mb.box(0, 0.62, 0.222, 0.17, 0.21, 0.012, 'metal_dark', { color: 0x8a1a12, bevel: false });
    mb.box(0, 0.63, 0.229, 0.15, 0.19, 0.006, 'jp_post_plate', { fit: true, bevel: false });
    for (const [x, y] of [[-0.065, 0.545], [0.065, 0.545], [-0.065, 0.805], [0.065, 0.805]]) mb.cylinder(x, y, 0.232, 0.006, 0.006, 5, 'metal_brushed');
    // the collection door low on the front: a seam frame, hinges, the keyhole escutcheon
    mb.box(0, 0.2, 0.222, 0.2, 0.012, 0.012, 'jp_post_red', { color: 0x7a160e, bevel: false });
    mb.box(0, 0.47, 0.222, 0.2, 0.012, 0.012, 'jp_post_red', { color: 0x7a160e, bevel: false });
    for (const x of [-0.1, 0.1]) mb.box(x, 0.2, 0.222, 0.012, 0.28, 0.012, 'jp_post_red', { color: 0x7a160e, bevel: false });
    for (const y of [0.25, 0.41]) mb.box(-0.105, y, 0.226, 0.02, 0.035, 0.014, 'metal_dark', { color: 0x4a2a20 });
    mb.cylinder(0.06, 0.33, 0.224, 0.022, 0.008, 10, 'metal_brass', { color: 0xc8a050 });
    mb.box(0.06, 0.322, 0.231, 0.006, 0.016, 0.004, 'metal_dark', { color: 0x0a0806, bevel: false });
  },
});
defObj({
  key: 'jp_bicycle', name: 'Bicycle', w: 1, d: 1, height: 1.05, block: 'low', sound: 'metal', movable: 18, variant: STATE_V,
  tags: [...T, 'street', 'vehicle'],
  desc: 'A step-through shopping bicycle with a wire basket and a bell. Its tyres are flat and its seat is warm.',
  model: (mb, s) => {
    const v = s.v ?? 0, c = [0xc83a2a, 0x2a5a8a, 0xe8e0c8, 0x3a6a3a][v % 4], dk = mixHex(c, 0x000000, 0.35);
    const CH = 'chrome', RB = 'rubber_black', PT = 'metal_painted_green';
    // a mamachari standing on its centre stand: a swooping step-through frame of round tube, spoked wheels on
    // chromed rims with tyres and hubs, a chainring and crank, the chain running back to the sprocket under a
    // half guard, chrome mudguards on stays, a wire carrier over the back wheel, the wire basket, a sprung
    // saddle, swept-back bars with grips and levers, the bell, a headlamp, a ring lock round the back wheel
    mb.push(); mb.rotateY(0.15);
    const RX = -0.52, FX = 0.53, WY = 0.335, BB: V3 = [-0.03, 0.29, 0];
    // ---- the wheels
    for (const wx of [RX, FX]) {
      mb.push(); mb.translate(wx, WY, 0); mb.rotateX(Math.PI / 2);
      torus(mb, 0, 0, 0, 0.307, 0.024, 30, 6, RB, { color: 0x2a2a2c });
      // the tread: a ring of little lugs round the crown
      for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; mb.push(); mb.rotateY(a); mb.box(0.329, -0.009, 0, 0.006, 0.018, 0.012, RB, { color: 0x1e1e20, bevel: false }); mb.pop(); }
      torus(mb, 0, 0, 0, 0.283, 0.009, 30, 4, CH, { color: 0xe8ecf0 });
      torus(mb, 0, 0, 0, 0.276, 0.005, 30, 3, CH, { color: 0xb8bcc4 });
      mb.pop();
      // the hub and its two flanges, the axle nuts; 32 spokes laced three-cross from the flanges to the rim
      mb.cylinderZ(wx, WY, 0, 0.022, 0.1, 10, CH, { color: 0xd0d4d8 });
      for (const sz of [-1, 1]) { mb.cylinderZ(wx, WY, sz * 0.034, 0.034, 0.006, 12, CH, { color: 0xc0c4c8 }); mb.cylinderZ(wx, WY, sz * 0.058, 0.011, 0.014, 6, 'metal_dark'); }
      for (let k = 0; k < 32; k++) {
        const sz = k % 2 ? 1 : -1, a0 = (k / 32) * Math.PI * 2, a1 = a0 + (k % 4 < 2 ? 0.55 : -0.55);
        rod(mb, wx + Math.cos(a0) * 0.03, WY + Math.sin(a0) * 0.03, sz * 0.033, wx + Math.cos(a1) * 0.274, WY + Math.sin(a1) * 0.274, sz * 0.004, 0.0014, 3, CH, { color: 0xd8dce0, bevel: false });
      }
      // the valve
      rod(mb, wx, WY - 0.27, 0, wx, WY - 0.24, 0, 0.004, 5, CH);
    }
    // ---- the frame: the swooping down tube, the seat tube, stays both sides, the head tube with its lugs
    const HT0: V3 = [0.38, 0.64, 0], HT1: V3 = [0.42, 0.8, 0], ST1: V3 = [-0.17, 0.8, 0];
    tube(mb, [HT0, [0.27, 0.5, 0], [0.12, 0.34, 0], BB], 0.021, PT, { color: c, segs: 12, rs: 8 });
    tube(mb, [[0.39, 0.7, 0], [0.24, 0.58, 0], [0.1, 0.4, 0], [0.0, 0.31, 0]], 0.014, PT, { color: c, segs: 10, rs: 6 });
    tube(mb, [BB, ST1], 0.02, PT, { color: c, rs: 8 });
    tube(mb, [HT0, HT1], 0.026, PT, { color: c, rs: 10 });
    for (const y of [HT0[1] - 0.005, HT1[1] + 0.005]) mb.cylinder(HT0[0] + (y - HT0[1]) * 0.25, y - 0.012, 0, 0.03, 0.024, 10, CH);
    for (const sz of [-1, 1]) {
      tube(mb, [[BB[0], BB[1], sz * 0.02], [RX + 0.04, WY, sz * 0.055]], 0.012, PT, { color: c, rs: 6 });
      tube(mb, [[ST1[0] + 0.01, ST1[1] - 0.06, sz * 0.022], [RX + 0.03, WY + 0.01, sz * 0.055]], 0.011, PT, { color: c, rs: 6 });
      mb.box(RX, WY - 0.012, sz * 0.056, 0.05, 0.024, 0.008, 'metal_dark', { bevel: false });
    }
    mb.cylinderZ(BB[0], BB[1], 0, 0.03, 0.09, 10, PT, { color: dk });
    // the registration sticker on the seat tube
    mb.push(); mb.translate(-0.1, 0.52, 0); mb.rotateZ(0.28); mb.cylinder(0, 0, 0, 0.0215, 0.05, 10, 'plastic_white', { color: 0xf0f0e8, caps: false }); mb.pop();
    // ---- the fork: crown, two curved blades to the front axle, the headlamp and the dynamo on it
    mb.cylinder(HT0[0] - 0.01, HT0[1] - 0.035, 0, 0.034, 0.03, 10, CH, { color: 0xc8ccd0 });
    for (const sz of [-1, 1]) tube(mb, [[HT0[0] - 0.01, HT0[1] - 0.03, sz * 0.028], [0.46, 0.48, sz * 0.05], [FX - 0.005, WY + 0.02, sz * 0.055], [FX, WY, sz * 0.056]], 0.012, CH, { color: 0xd8dce0, segs: 10, rs: 6 });
    mb.push(); mb.translate(HT0[0] + 0.05, HT0[1] - 0.06, 0); mb.rotateZ(-Math.PI / 2 - 0.15);
    lathe(mb, 0, 0, 0, [[0.001, -0.02], [0.03, -0.018], [0.042, 0.0], [0.045, 0.03], [0.04, 0.05], [0.001, 0.052]], 12, CH, { color: 0xe0e4e8 });
    mb.pop();
    mb.push(); mb.translate(HT0[0] + 0.1, HT0[1] - 0.075, 0); mb.rotateZ(-Math.PI / 2 - 0.15); mb.cylinder(0, 0, 0, 0.034, 0.006, 12, 'glass', { color: 0xfff4c8, emissive: 0.25 }); mb.pop();
    rod(mb, HT0[0] + 0.01, HT0[1] - 0.04, 0, HT0[0] + 0.05, HT0[1] - 0.06, 0, 0.005, 4, 'metal_dark');
    mb.push(); mb.translate(0.5, 0.5, 0.075); mb.rotateZ(0.35); lathe(mb, 0, 0, 0, [[0.001, 0], [0.018, 0.005], [0.02, 0.06], [0.012, 0.08], [0.006, 0.09], [0.001, 0.095]], 8, CH, { color: 0xc8ccd0 }); mb.pop();
    // ---- stem and the swept-back city bars, grips, brake levers and cables, the bell
    tube(mb, [HT1, [0.425, 0.93, 0]], 0.012, CH, { rs: 8 });
    mb.cylinder(0.425, 0.92, 0, 0.018, 0.03, 8, CH, { color: 0xc0c4c8 });
    for (const sz of [-1, 1]) {
      tube(mb, [[0.43, 0.94, 0], [0.43, 0.945, sz * 0.12], [0.36, 0.96, sz * 0.24], [0.25, 0.97, sz * 0.27]], 0.0095, CH, { segs: 12, rs: 6 });
      mb.push(); mb.translate(0.25, 0.97, sz * 0.27); mb.rotateZ(Math.PI / 2); mb.rotateZ(0.08);
      lathe(mb, 0, -0.06, 0, [[0.001, -0.004], [0.016, 0], [0.015, 0.03], [0.016, 0.075], [0.019, 0.085], [0.001, 0.09]], 10, RB, { color: 0x2a2624 });
      mb.pop();
      // the lever in front of the grip and its cable looping down to the brake
      tube(mb, [[0.31, 0.975, sz * 0.25], [0.29, 0.955, sz * 0.27], [0.24, 0.94, sz * 0.29]], 0.005, CH, { segs: 6, rs: 4 });
      tube(mb, [[0.32, 0.97, sz * 0.24], [0.42, 1.02, sz * 0.1], [0.47, 0.9, sz * 0.03], sz > 0 ? [0.46, 0.66, 0.04] : [0.2, 0.55, -0.03], sz > 0 ? [0.5, 0.42, 0.06] : [-0.2, 0.62, -0.03]], 0.0035, RB, { color: 0x1e1e1e, segs: 16, rs: 4 });
    }
    // the bell: a domed chrome bell on its clamp, the thumb lever
    mb.push(); mb.translate(0.4, 0.955, -0.15);
    lathe(mb, 0, 0, 0, [[0.001, 0.0], [0.026, 0.0], [0.028, 0.006], [0.025, 0.016], [0.016, 0.026], [0.005, 0.029], [0.001, 0.03]], 12, CH, { color: 0xf0f2f4 });
    mb.sphere(0, 0.031, 0, 0.005, 6, 3, CH);
    rod(mb, 0.0, 0.008, 0.02, -0.04, 0.012, 0.034, 0.0035, 4, CH);
    mb.pop();
    // ---- the saddle: a broad sprung seat on a post, the cover pulled over a padded shell, two coil springs
    tube(mb, [ST1, [-0.185, 0.88, 0]], 0.0135, CH, { rs: 8 });
    mb.cylinder(-0.17, 0.79, 0, 0.022, 0.03, 8, 'metal_dark');
    mb.push(); mb.translate(-0.2, 0.935, 0);
    sculpt(mb, 16, 10, (p) => {
      // wide at the back, a narrow nose forward, domed on top, flat under
      const t = (p.x + 1) / 2, w = 0.11 * (1 - Math.pow(t, 1.8) * 0.72), y = p.y > 0 ? p.y * 0.035 : p.y * 0.012;
      p.set(p.x * 0.13, y - Math.max(0, t - 0.75) * 0.03 + (1 - t) * 0.006, p.z * w);
    }, 'leather_black', { color: 0x3a2e28 });
    mb.box(-0.02, -0.022, 0, 0.2, 0.012, 0.16, 'metal_dark', { bevel: false, color: 0x2a2a2c, skip: ['top'] });
    for (const sz of [-1, 1]) coil(mb, -0.08, -0.075, sz * 0.055, 0.06, 0.016, 0.0035, 5, CH);
    tube(mb, [[-0.08, -0.075, -0.055], [0.0, -0.06, 0], [-0.08, -0.075, 0.055]], 0.004, CH, { segs: 6, rs: 4 });
    tube(mb, [[0.1, -0.02, 0], [0.02, -0.06, 0]], 0.005, CH, { rs: 4 });
    mb.pop();
    // ---- drivetrain: the chainring (a toothed ring on a five-armed spider), the cranks and pedals, the sprocket,
    // the chain itself link by link, the half guard over its top run
    const CZ = 0.075, RR = 0.095, SR = 0.04;
    mb.push(); mb.translate(BB[0], BB[1], CZ); mb.rotateX(Math.PI / 2);
    torus(mb, 0, 0, 0, RR - 0.008, 0.006, 32, 4, CH, { color: 0xb8bcc0 });
    for (let k = 0; k < 38; k++) { const a = (k / 38) * Math.PI * 2; mb.push(); mb.rotateY(a); mb.box(RR, -0.003, 0, 0.012, 0.006, 0.007, CH, { color: 0xc8ccd0, bevel: false }); mb.pop(); }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; rod(mb, 0, 0, 0, Math.cos(a) * (RR - 0.01), 0, Math.sin(a) * (RR - 0.01), 0.006, 4, CH, { color: 0xc0c4c8 }); }
    mb.pop();
    mb.cylinderZ(BB[0], BB[1], CZ + 0.006, 0.02, 0.012, 10, CH);
    for (const sz of [-1, 1]) {
      const ca = sz > 0 ? -0.9 : Math.PI - 0.9, px = BB[0] + Math.cos(ca) * 0.165, py = BB[1] + Math.sin(ca) * 0.165, pz = sz * (CZ + 0.02);
      tube(mb, [[BB[0], BB[1], sz * (CZ + 0.012)], [px, py, pz]], 0.009, CH, { rs: 6 });
      mb.cylinderZ(px, py, pz + sz * 0.035, 0.006, 0.07, 6, 'metal_dark');
      // the pedal: a frame with two rubber blocks and a reflector
      mb.push(); mb.translate(px, py, pz + sz * 0.05);
      for (const dy of [-0.012, 0.012]) mb.box(0, dy - 0.006, 0, 0.09, 0.012, 0.075, RB, { color: 0x262626, bevel: 0.003 });
      mb.box(0, -0.004, 0, 0.1, 0.008, 0.08, 'metal_dark', { bevel: false, skip: ['top', 'bottom'] });
      mb.box(0.05, -0.006, 0, 0.004, 0.012, 0.04, 'plastic_red', { color: 0xe8701a, emissive: 0.2, bevel: false });
      mb.pop();
    }
    mb.push(); mb.translate(RX, WY, CZ); mb.rotateX(Math.PI / 2);
    torus(mb, 0, 0, 0, SR - 0.005, 0.005, 18, 4, CH, { color: 0xa8acb0 });
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; mb.push(); mb.rotateY(a); mb.box(SR, -0.003, 0, 0.01, 0.006, 0.007, CH, { color: 0xb0b4b8, bevel: false }); mb.pop(); }
    mb.pop();
    {
      // the chain's loop: the top run, round the sprocket, the bottom run, round the ring
      const L: V3[] = [], P = (x: number, y: number) => L.push([x, y, CZ]);
      const ang = Math.asin((RR - SR) / Math.hypot(BB[0] - RX, BB[1] - WY)), base = Math.atan2(WY - BB[1], RX - BB[0]);
      for (let k = 0; k <= 10; k++) { const a = base + Math.PI / 2 + ang + (k / 10) * (Math.PI - 2 * ang); P(RX + Math.cos(a) * SR, WY + Math.sin(a) * SR); }
      for (let k = 0; k <= 16; k++) { const a = base - Math.PI / 2 - ang + (k / 16) * (Math.PI + 2 * ang) + Math.PI; P(BB[0] + Math.cos(a) * RR, BB[1] + Math.sin(a) * RR); }
      L.push(L[0]);
      let acc = 0;
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], b = L[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = acc; t < d; t += 0.0127) {
          const f = t / d, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, k = Math.round(t / 0.0127);
          const ln = pushSeg(mb, x, y, CZ, x + (b[0] - a[0]) / d, y + (b[1] - a[1]) / d, CZ);
          void ln;
          mb.box(0, -0.004, 0, k % 2 ? 0.012 : 0.009, 0.008, 0.012, 'metal_dark', { color: k % 2 ? 0x6a6a6e : 0x8a8a8e, bevel: false });
          mb.pop();
        }
        acc = 0;
      }
      // the guard over the top run: a pressed half case in the frame colour
      tube(mb, [[BB[0] + 0.02, BB[1] + RR + 0.025, CZ + 0.03], [(BB[0] + RX) / 2, (BB[1] + WY) / 2 + 0.08, CZ + 0.03], [RX + 0.07, WY + SR + 0.03, CZ + 0.03]], 0.012, PT, { color: c, segs: 8, rs: 6 });
      { const ga: V3[] = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * 0.15 + (k / 8) * Math.PI * 0.75; ga.push([BB[0] + Math.cos(a) * (RR + 0.02), BB[1] + Math.sin(a) * (RR + 0.02), CZ + 0.03]); } tube(mb, ga, 0.011, PT, { color: c, segs: 12, rs: 6 }); }
    }
    // ---- mudguards: chromed, a rolled crown along the middle, on wire stays, a red reflector at the back
    for (const [wx, a0, a1] of [[RX, -0.25, Math.PI + 0.55], [FX, -0.55, Math.PI * 0.95]] as const) {
      const R = 0.345, N = 18, pts: V3[] = [];
      for (let k = 0; k <= N; k++) { const a = a0 + (k / N) * (a1 - a0); pts.push([wx + Math.cos(a) * R, WY + Math.sin(a) * R, 0]); }
      for (let k = 0; k < N; k++) {
        const p0 = pts[k], p1 = pts[k + 1], n0 = [(p0[0] - wx) / R, (p0[1] - WY) / R], n1 = [(p1[0] - wx) / R, (p1[1] - WY) / R];
        for (const [za, zb, da, db] of [[-0.036, 0, 0.0, 0.006], [0, 0.036, 0.006, 0.0]]) {
          const q = [[p0[0] + n0[0] * da, p0[1] + n0[1] * da, za], [p1[0] + n1[0] * da, p1[1] + n1[1] * da, za], [p1[0] + n1[0] * db, p1[1] + n1[1] * db, zb], [p0[0] + n0[0] * db, p0[1] + n0[1] * db, zb]];
          mb.quadRaw(q, [[0, 0], [1, 0], [1, 1], [0, 1]], CH, 0xe0e4e8, -1); mb.quadRaw([q[3], q[2], q[1], q[0]], [[0, 0], [1, 0], [1, 1], [0, 1]], CH, 0x8a8e94, -1);
        }
      }
      for (const sz of [-1, 1]) { const a = a0 + (a1 - a0) * (wx < 0 ? 0.12 : 0.15), sx = wx + Math.cos(a) * R, sy = WY + Math.sin(a) * R; rod(mb, sx, sy, sz * 0.035, wx + (wx < 0 ? -0.01 : 0.01), WY, sz * 0.058, 0.0025, 4, CH, { bevel: false }); }
      if (wx < 0) { const e = pts[1]; mb.box(e[0] - 0.006, e[1] + 0.01, 0, 0.01, 0.05, 0.04, 'plastic_red', { color: 0xd8241a, emissive: 0.25, bevel: 0.003 }); }
    }
    // ---- the rear carrier: a wire platform over the back wheel, struts down to the axle, a spring clip
    {
      const y = 0.72, x0 = -0.78, x1 = -0.3, w = 0.075;
      for (const z of [-w, -w / 3, w / 3, w]) tube(mb, [[x0, y, z], [x1, y, z]], 0.0055, CH, { rs: 5 });
      for (const x of [x0, x0 + 0.12, x0 + 0.24, x0 + 0.36, x1]) tube(mb, [[x, y - 0.003, -w - 0.004], [x, y - 0.003, w + 0.004]], 0.005, CH, { rs: 5 });
      tube(mb, [[x0, y, -w], [x0 - 0.02, y - 0.02, 0], [x0, y, w]], 0.006, CH, { segs: 6, rs: 5 });
      for (const sz of [-1, 1]) {
        tube(mb, [[x0 + 0.03, y - 0.004, sz * w], [RX - 0.12, 0.55, sz * 0.068], [RX - 0.01, WY + 0.01, sz * 0.06]], 0.0065, CH, { segs: 8, rs: 5 });
        tube(mb, [[x0 + 0.2, y - 0.004, sz * w], [RX + 0.02, WY + 0.01, sz * 0.06]], 0.006, CH, { rs: 5 });
        tube(mb, [[x1, y, sz * w], [ST1[0] + 0.02, ST1[1] - 0.09, sz * 0.03]], 0.006, CH, { rs: 5 });
      }
      // the sprung clip bar that holds a parcel down, raised on its hinge
      tube(mb, [[x1 - 0.02, y + 0.015, -w + 0.01], [x0 + 0.05, y + 0.03, -w + 0.01], [x0 + 0.04, y + 0.03, w - 0.01], [x1 - 0.02, y + 0.015, w - 0.01]], 0.004, CH, { segs: 12, rs: 4 });
      for (const sz of [-1, 1]) coil(mb, x1 - 0.03, y, sz * (w - 0.01), 0.018, 0.006, 0.0018, 4, CH);
    }
    // ---- the ring lock across the back wheel between the stays, its key in it
    mb.push(); mb.translate(RX + 0.16, WY + 0.17, 0); mb.rotateZ(0.78);
    mb.box(0, 0, 0, 0.11, 0.045, 0.03, PT, { color: 0x9a9ea4, bevel: 0.008 });
    mb.cylinderZ(0.03, 0.015, 0.018, 0.006, 0.006, 8, 'metal_brass');
    mb.box(0.03, 0.015, 0.024, 0.004, 0.02, 0.003, 'metal_brass', { bevel: false });
    mb.pop();
    // ---- the centre stand, down: two legs from the axle to the ground and the foot bar
    for (const sz of [-1, 1]) tube(mb, [[RX + 0.02, WY - 0.01, sz * 0.064], [RX + 0.06, 0.12, sz * 0.13], [RX + 0.075, 0.012, sz * 0.15]], 0.008, CH, { segs: 6, rs: 5 });
    tube(mb, [[RX + 0.075, 0.012, -0.15], [RX + 0.11, 0.02, 0], [RX + 0.075, 0.012, 0.15]], 0.008, CH, { segs: 6, rs: 5 });
    // ---- the basket: diamond wire on the sides and floor, a rolled rim, a frame under it, stays to the axle
    { const bx = 0.6, by = 0.73, hw = 0.15, hd = 0.17, bh = 0.22, wc = 0xc8ccd0, wo = { straight: true, hem: 0.005, tex: CH };
      for (const sz of [-1, 1]) netSheet(mb, (s, t) => [bx - hw + s * hw * 2, by + t * bh, sz * hd], 8, 6, 0.0028, wc, wo);
      for (const sx of [-1, 1]) netSheet(mb, (s, t) => [bx + sx * hw, by + t * bh, -hd + s * hd * 2], 9, 6, 0.0028, wc, wo);
      netSheet(mb, (s, t) => [bx - hw + s * hw * 2, by + 0.004, -hd + t * hd * 2], 8, 9, 0.0028, wc, wo);
      for (const [ax, az, bxx, bz] of [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]]) {
        tube(mb, [[bx + ax, by + bh, az], [bx + bxx, by + bh, bz]], 0.0065, CH, { rs: 6 });
        tube(mb, [[bx + ax, by, az], [bx + bxx, by, bz]], 0.005, CH, { rs: 5 });
      }
      for (const [x, z] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) tube(mb, [[bx + x, by, z], [bx + x, by + bh, z]], 0.005, CH, { rs: 5 });
      for (const sz of [-1, 1]) tube(mb, [[bx + 0.02, by, sz * 0.07], [FX + 0.01, WY + 0.02, sz * 0.058]], 0.005, CH, { rs: 5 });
      tube(mb, [[bx - hw, by + bh * 0.8, 0], [0.43, 0.9, 0]], 0.007, CH, { rs: 5 });
      // something left in it: a folded newspaper
      mb.push(); mb.translate(bx - 0.03, by + 0.01, 0.02); mb.rotateY(0.4); mb.rotateZ(0.5);
      mb.box(0, 0, 0, 0.18, 0.025, 0.12, 'paper', { color: 0xe8e2d0, bevel: 0.004 }); mb.pop(); }
    mb.pop();
  },
});
defObj({
  key: 'jp_trash_bags', name: 'Trash Bags', w: 1, d: 1, height: 0.7, block: 'low', sound: 'plastic', variant: STATE_V,
  tags: [...T, 'trash'], container: { capacity: 8, kind: 'trash', loot: 'jp_trash' },
  desc: 'Bags put out for collection under a green crow net, weighted with a brick. Something has been at one of them from the inside.',
  model: (mb, s) => {
    const n = 3 + ((s.v ?? 0) % 3);
    // bags put out under a green crow net: each bag tied off in a twisted neck with its ears, a printed band,
    // things pressing through the film; the net weighed down with a brick and a stone, one bag torn and spilling
    for (let k = 0; k < n; k++) {
      const a = k * 2.1, r = 0.12 + (k % 2) * 0.12, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.36 + (k % 2) * 0.1;
      rockBlob(mb, x, 0, z, 0.2 + (k % 3) * 0.04, h, 0.18, 37400 + k, 'jp_bag', 8, 5, { flat: 0.2, color: k % 3 === 2 ? 0xe8f0e0 : 0xffffff });
      mb.cylinder(x, h - 0.02, z, 0.03, 0.07, 6, 'jp_bag', { rTop: 0.018 });
      for (const sx of [-1, 1]) { mb.push(); mb.translate(x, h + 0.05, z); mb.rotateZ(sx * 0.9); mb.box(0, 0, 0, 0.025, 0.07, 0.012, 'jp_bag', { bevel: false }); mb.pop(); }
      mb.cylinder(x, h * 0.42, z, 0.2 + (k % 3) * 0.04 - 0.01, 0.03, 9, 'plastic_white', { color: [0xe85a3a, 0x3a8ae8, 0x3ac85a][k % 3], caps: false });
      if (k === 1) { for (let j = 0; j < 4; j++) mb.box(x + 0.15 + j * 0.05, 0, z + 0.1 + (j % 2) * 0.06, 0.06, 0.02, 0.05, ['cardboard', 'plastic_white', 'metal_brushed', 'paper'][j], { color: [0xd8b888, 0xf0f0e8, 0xc83a2a, 0xe8e0d0][j], bevel: false }); mb.cylinderX(x + 0.2, 0.03, z + 0.2, 0.025, 0.08, 6, 'metal_brushed', { color: 0x3a6ac8 }); }
    }
    // the crow net thrown over the heap: it lies on the bags themselves (the max of their humps, a little proud of the
    // film), sags into the gaps between them and slumps out to a hem on the ground, held by a brick and a stone
    const bags = Array.from({ length: n }, (_, k) => { const a = k * 2.1, r = 0.12 + (k % 2) * 0.12; return [Math.cos(a) * r, Math.sin(a) * r, 0.2 + (k % 3) * 0.04 + 0.05, 0.36 + (k % 2) * 0.1 + 0.03]; });
    const netH = (u: number, v: number) => {
      const x = u * 0.49, z = v * 0.47;
      let H = 0;
      for (const [bx, bz, br, bh] of bags) {
        const q = Math.hypot(x - bx, (z - bz) * 1.1) / br;
        const f = q < 0.8 ? Math.sqrt(1 - q * q * 0.9) : q < 1.6 ? 0.53 * Math.pow(1 - (q - 0.8) / 0.8, 1.6) : 0;
        H = Math.max(H, bh * f);
      }
      return 0.012 + H + 0.008 * Math.sin(u * 9 + v * 6);
    };
    netSheet(mb, (s, t) => { const u = s * 2 - 1, v = t * 2 - 1; return [u * 0.49, netH(u, v), v * 0.47]; }, 20, 20, 0.0045, 0x2e8a52, { hem: 0.012 });
    { const u = 0.82, v = 0.86; mb.box(u * 0.49, netH(u, v) - 0.03, v * 0.47, 0.2, 0.1, 0.1, 'stone_rough', { color: 0xb05a3a }); }
    { const u = -0.84, v = -0.84; rockBlob(mb, u * 0.49, netH(u, v) - 0.03, v * 0.47, 0.1, 0.1, 0.09, 37415, 'jp_granite', 6, 3); }
  },
});
defObj({
  key: 'jp_trash_station', name: 'Garbage Station', w: 2, d: 1, height: 1.15, block: 'solid', sound: 'metal',
  tags: [...T, 'trash'], container: { capacity: 14, kind: 'trash', loot: 'jp_trash' },
  desc: 'A folding wire cage for the neighbourhood\'s bags, a collection calendar wired to it in pictures. The day it shows is the day it always shows.',
  model: (mb) => {
    // a folding garbage station: green steel frame with corner posts on feet, crow-proof net panels with a hinged
    // lid, bags heaped inside, the collection calendar wired to the front, a brick holding the lid down
    for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) { mb.box(x, 0, z, 0.05, 1.1, 0.05, 'metal_painted_green', { color: 0x3a7a4a }); mb.box(x, 0, z, 0.09, 0.02, 0.09, 'metal_dark'); }
    for (const z of [-0.45, 0.45]) for (const y of [0.05, 0.55, 1.05]) mb.box(0, y, z, 1.9, 0.035, 0.035, 'metal_painted_green', { color: 0x3a7a4a });
    for (const x of [-0.95, 0.95]) for (const y of [0.05, 1.05]) mb.box(x, y, 0, 0.035, 0.035, 0.9, 'metal_painted_green', { color: 0x3a7a4a });
    const NB = 0x2a6a40, no = { straight: true, hem: 0.008 };
    for (const z of [-0.455, 0.455]) netSheet(mb, (s, t) => [-0.93 + s * 1.86, 0.07 + t * 0.98, z], 22, 12, 0.006, NB, no);
    for (const x of [-0.955, 0.955]) netSheet(mb, (s, t) => [x, 0.07 + t * 0.98, -0.43 + s * 0.86], 10, 12, 0.006, NB, no);
    mb.push(); mb.translate(0, 1.1, -0.45); mb.rotateX(-0.08);
    mb.box(0, 0, 0.45, 1.92, 0.025, 0.92, 'metal_painted_green', { color: 0x2e6a3e, skip: ['top', 'bottom'] });
    netSheet(mb, (s, t) => [-0.94 + s * 1.88, 0.016, 0.01 + t * 0.88], 22, 10, 0.006, NB, no);
    for (const x of [-0.6, 0.6]) mb.cylinderX(x, 0, 0, 0.02, 0.12, 6, 'metal_brushed');
    mb.pop();
    for (let k = 0; k < 6; k++) rockBlob(mb, -0.72 + k * 0.29, 0.02, (k % 2) * 0.16 - 0.08, 0.19, 0.4 + (k % 3) * 0.1, 0.19, 37410 + k, 'jp_bag', 7, 4, { flat: 0.2 });
    for (let k = 0; k < 3; k++) mb.cylinder(-0.58 + k * 0.58, 0.44 + (k % 2) * 0.1, 0.08, 0.03, 0.08, 5, 'jp_bag', { rTop: 0.05 });
    mb.box(0.5, 0.58, 0.47, 0.34, 0.42, 0.006, 'plastic_white', { color: 0xf4f0e4, bevel: false });
    mb.box(0.5, 0.6, 0.474, 0.32, 0.38, 0.003, 'jp_rule_6', { fit: true, color: 0xe8e8e8, bevel: false });
    for (const x of [0.35, 0.65]) rod(mb, x, 0.98, 0.475, x, 1.0, 0.46, 0.003, 3, 'metal_brushed');
    mb.box(-0.6, 1.13, 0.1, 0.2, 0.06, 0.1, 'stone_rough', { color: 0xb05a3a });
  },
});
defObj({
  key: 'jp_beer_crates', name: 'Beer Crates', w: 1, d: 1, height: 1.0, block: 'low', sound: 'plastic', movable: 8, variant: STATE_V,
  tags: [...T, 'crate'], container: { capacity: 6, kind: 'crate', loot: 'jp_crate' },
  desc: 'Yellow plastic crates stacked by a back door, a few brown bottles still in them.',
  model: (mb, s) => {
    const n = 2 + ((s.v ?? 0) % 2);
    // yellow plastic crates with hand holes and lattice sides, brown bottles with caps in the top one
    for (let k = 0; k < n; k++) {
      const y = k * 0.29, col = [0xffffff, 0xffe0c0, 0xe0f0c0][k % 3];
      mb.push(); mb.rotateY((k % 2) * 0.2 - 0.1);
      mb.box(0, y, 0, 0.48, 0.03, 0.36, 'jp_crate', { color: col });
      for (const sx of [-1, 1]) {
        mb.box(sx * 0.23, y, 0, 0.02, 0.29, 0.36, 'jp_crate', { color: col, fit: true });
        mb.box(sx * 0.242, y + 0.2, 0, 0.006, 0.04, 0.12, 'q_void', { color: 0x2a2010, bevel: false });
      }
      for (const sz of [-1, 1]) mb.box(0, y, sz * 0.17, 0.44, 0.29, 0.02, 'jp_crate', { color: col, fit: true });
      mb.box(0, y + 0.27, 0, 0.48, 0.02, 0.36, 'jp_crate', { color: mixHex(col, 0x000000, 0.1), skip: ['top', 'bottom'] });
      for (let i = 1; i < 4; i++) mb.box(-0.24 + i * 0.12, y + 0.03, 0, 0.01, 0.2, 0.34, 'jp_crate', { color: col, bevel: false });
      if (k === n - 1) for (let i = 0; i < 6; i++) {
        const bx = -0.17 + (i % 3) * 0.17, bz = -0.08 + Math.floor(i / 3) * 0.16;
        if (i === 4) continue;
        mb.cylinder(bx, y + 0.03, bz, 0.035, 0.22, 8, 'glass_dark', { color: 0x6a3a1a });
        mb.cylinder(bx, y + 0.25, bz, 0.035, 0.06, 8, 'glass_dark', { color: 0x6a3a1a, rTop: 0.014 });
        mb.cylinder(bx, y + 0.31, bz, 0.015, 0.03, 6, 'glass_dark', { color: 0x6a3a1a });
        if (i % 2 === 0) mb.cylinder(bx, y + 0.34, bz, 0.017, 0.008, 8, 'metal_brushed', { color: 0xd8b040 });
        mb.box(bx, y + 0.1, bz + 0.035, 0.05, 0.06, 0.002, 'plastic_white', { color: 0xe8d8b0, bevel: false });
      }
      mb.pop();
    }
  },
});
defObj({
  key: 'jp_boxes', name: 'Cardboard Boxes', w: 1, d: 1, height: 0.9, block: 'low', sound: 'paper', flammable: 0.9, movable: 6, variant: STATE_V,
  tags: [...T, 'box'], container: { capacity: 6, kind: 'box', loot: 'jp_boxes' },
  desc: 'Flattened and not-flattened boxes tied with string for the paper collection. One of them is taped shut and breathing.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // a stack of corrugated boxes gone soft in the damp: tops sagging, sides bowed, a dent kicked into one, brown tape
    // over the seams and down the ends, an open box with its four flaps splayed; a flattened bundle tied with string
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, r: number, open: boolean, col: number, sd: number) => {
      mb.push(); mb.translate(x, y, z); mb.rotateY(r);
      const f = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.14);
      sculpt(mb, 16, 12, (p) => {
        const ux = f(p.x), uy = f(p.y), uz = f(p.z);
        let X = ux * w / 2, Y = h / 2 + uy * h / 2, Z = uz * d / 2;
        const bow = (1 - uy * uy) * 0.012;
        X *= 1 + bow * Math.abs(ux) * 2; Z *= 1 + bow * Math.abs(uz) * 2;
        if (uy > 0.9 && !open) Y -= (1 - ux * ux) * (1 - uz * uz) * 0.016;
        if (uz > 0.9) Z -= 0.028 * Math.exp(-(((ux - 0.25 + hashf(sd, 1, 37431) * 0.3) ** 2) + ((uy - 0.1) ** 2)) * 9);
        p.set(X, Y, Z);
      }, 'jp_cardboard', { color: col });
      if (!open) {
        rbox(mb, 0, h - 0.004, 0, w + 0.006, 0.004, 0.055, 'plastic_white', { color: 0xc8a060, e: 0.15, seg: 8 });
        for (const sx of [-1, 1]) rbox(mb, sx * (w / 2 + 0.003), h - 0.07, 0, 0.004, 0.13, 0.055, 'plastic_white', { color: 0xc09858, e: 0.15, seg: 8 });
      } else {
        // the open box: four flaps splayed out off the rim, the dark inside, crumpled paper in it
        for (const [ax, sz, L, W] of [[0, 1, d * 0.5, w], [0, -1, d * 0.5, w], [1, 1, w * 0.5, d], [1, -1, w * 0.5, d]] as const) {
          mb.push(); if (ax) { mb.translate(sz * w / 2, h, 0); mb.rotateZ(sz * -2.0); mb.translate(0, L / 2, 0); rbox(mb, 0, 0, 0, 0.006, L, W * 0.96, 'jp_cardboard', { color: mixHex(col, 0x000000, 0.1), e: 0.12, seg: 8 }); }
          else { mb.translate(0, h, sz * d / 2); mb.rotateX(sz * 2.1); mb.translate(0, L / 2, 0); rbox(mb, 0, 0, 0, W * 0.96, L, 0.006, 'jp_cardboard', { color: mixHex(col, 0x000000, 0.12), e: 0.12, seg: 8 }); }
          mb.pop();
        }
        rbox(mb, 0, h - 0.004, 0, w - 0.02, 0.006, d - 0.02, 'jp_cardboard', { color: 0x5a4a38, e: 0.2, seg: 8 });
        rockBlob(mb, 0.04, h - 0.03, -0.02, 0.09, 0.08, 0.07, 37433 + sd, 'paper', 6, 3, { color: 0xe8e4d8, jit: 0.4 });
      }
      mb.pop();
    };
    box(-0.12, 0, 0.02, 0.52, 0.38, 0.42, 0.05, false, 0xffffff, 1);
    box(-0.08, 0.37, 0.04, 0.38, 0.3, 0.32, -0.12 + v * 0.1, v % 2 === 0, 0xe8d8c0, 2);
    if (v % 3 !== 1) box(0.08, 0.66, 0.06, 0.24, 0.18, 0.2, 0.3, false, 0xf4e8d0, 3);
    // the flattened bundle leaning on them, criss-crossed with string and knotted
    mb.push(); mb.translate(0.32, 0, 0.1); mb.rotateZ(-0.25 - (v % 2) * 0.1);
    for (let k = 0; k < 4; k++) rbox(mb, 0.012 * k, (0.74 - k * 0.04) / 2, (k - 1.5) * 0.008, 0.011, 0.74 - k * 0.04, 0.6 - k * 0.03, 'jp_cardboard', { color: [0xd8c0a0, 0xc8b090, 0xe0c8a8, 0xb89c78][k], e: 0.1, seg: 8 });
    for (const y of [0.2, 0.5]) { const pts: V3[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([0.018 + Math.cos(a) * 0.038, y + Math.sin(a * 2) * 0.003, Math.sin(a) * 0.305]); } tube(mb, pts, 0.0028, 'plastic_white', { color: 0xe8dcc0, closed: true, segs: 24, rs: 3 }); }
    { const pts: V3[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([0.018 + Math.cos(a) * 0.038, 0.37 + Math.sin(a) * 0.38, 0]); } tube(mb, pts, 0.0028, 'plastic_white', { color: 0xe8dcc0, closed: true, segs: 24, rs: 3 }); }
    mb.sphere(0.058, 0.5, 0, 0.008, 5, 4, 'plastic_white', { color: 0xe0d4b8 });
    tube(mb, [[0.058, 0.5, 0], [0.066, 0.46, 0.01], [0.064, 0.42, 0.02]], 0.0024, 'plastic_white', { color: 0xe0d4b8, rs: 3 });
    mb.pop();
  },
});
defObj({
  key: 'jp_umbrella_broken', name: 'Broken Umbrella', w: 1, d: 1, height: 0.5, block: 'none', sound: 'plastic', movable: 1, variant: STATE_V,
  tags: [...T, 'umbrella', 'trash'],
  desc: 'An umbrella left at the roadside, blown inside out, ribs snapped, its canopy torn. It lies very still. The handle is pointing at you.',
  model: (mb, s) => {
    const v = s.v ?? 0, paper = v % 2 === 1, tex = paper ? 'jp_janome' : 'jp_vinyl', tint = paper ? 0xffffff : [0xffffff, 0xa8c8e8, 0xffffff, 0xe8c8d0][v % 4];
    const wood = paper ? 'jp_cedar' : 'metal_brushed', grip = paper ? 'jp_lacquer' : 'plastic_black';
    const tri = (a: number[], b: number[], c: number[], col = tint) => {
      mb.triRaw([a, b, c], [[0.5, 0], [0, 1], [1, 1]], tex, col);
      mb.triRaw([a, c, b], [[0.5, 0], [1, 1], [0, 1]], tex, mixHex(col, 0x000000, 0.18));
    };
    // lying in the gutter, handle down, the canopy blown inside out and up off the ground
    mb.push(); mb.rotateY(v * 1.3 + 0.4); mb.translate(-0.42, 0.04, 0); mb.rotateZ(-1.22);
    rod(mb, 0, 0, 0, 0, 0.86, 0, 0.011, 6, wood);
    mb.cylinder(0, 0.5, 0, 0.02, 0.06, 8, grip);
    mb.cylinder(0, 0.78, 0, 0.024, 0.045, 8, grip);
    mb.cylinder(0, 0.86, 0, 0.012, 0.08, 6, 'metal_brushed', { rTop: 0.004 });
    // the J handle, and its loose strap
    const hp: number[][] = [[0, 0.02, 0], [0, -0.12, 0]];
    for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI; hp.push([0.06 - 0.06 * Math.cos(t), -0.12 - 0.06 * Math.sin(t), 0]); }
    for (let i = 0; i < hp.length - 1; i++) rod(mb, hp[i][0], hp[i][1], hp[i][2], hp[i + 1][0], hp[i + 1][1], hp[i + 1][2], 0.017, 6, grip);
    mb.box(0.012, 0.18, 0, 0.004, 0.16, 0.03, 'fabric_grey', { color: 0x3a3a40, sway: 0.4, bevel: false });
    // eight ribs: most bent forward past the tip, two snapped back toward the handle
    const N = 8, ends: number[][] = [], mids: number[][] = [];
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2, snapped = (k * 3 + v) % 5 === 0;
      const m = [Math.cos(a) * 0.2, 0.93, Math.sin(a) * 0.2];
      const e = snapped ? [Math.cos(a) * 0.3, 0.68, Math.sin(a) * 0.3] : [Math.cos(a + 0.08) * 0.37, 1.02 + hashf(k, v, 37750) * 0.06, Math.sin(a + 0.08) * 0.37];
      rod(mb, 0, 0.8, 0, m[0], m[1], m[2], 0.0055, 3, 'metal_dark');
      rod(mb, m[0], m[1], m[2], e[0], e[1], e[2], 0.005, 3, 'metal_dark');
      rod(mb, 0, 0.53, 0, m[0] * 0.85, m[1] - 0.02, m[2] * 0.85, 0.004, 3, 'metal_dark');
      mb.sphere(e[0], e[1], e[2], 0.009, 4, 3, 'metal_brushed');
      ends.push(e); mids.push(m);
    }
    // the canopy in scalloped panels between ribs; one torn out and hanging as a flap
    const top = [0, 0.8, 0];
    for (let k = 0; k < N; k++) {
      const e0 = ends[k], e1 = ends[(k + 1) % N], torn = (k + v) % 4 === 1;
      const mid = [(e0[0] + e1[0]) * 0.43, (e0[1] + e1[1]) * 0.5 - 0.04, (e0[2] + e1[2]) * 0.43];
      if (torn) {
        const f = [e0[0] * 0.8 + e1[0] * 0.2, e0[1] - 0.02, e0[2] * 0.8 + e1[2] * 0.2];
        tri(top, mids[k], f); tri(mids[k], e0, f);
        tri(e0, f, [e0[0] * 1.05, e0[1] - 0.2, e0[2] * 1.05]);
        continue;
      }
      tri(top, e0, mid); tri(top, mid, e1);
    }
    mb.pop();
  },
});
defObj({
  key: 'jp_umbrella_stand', name: 'Umbrella Stand', w: 1, d: 1, height: 1.0, block: 'low', sound: 'ceramic',
  tags: [...T, 'umbrella'], container: { capacity: 4, kind: 'bin', loot: 'jp_umbrellas' },
  desc: 'A glazed urn by a doorway full of umbrellas nobody came back for. There is one more in it every time you look.',
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.18, 0.55, 12, 'porcelain', { rTop: 0.2, color: 0x3a5a7a });
    mb.cylinder(0, 0.5, 0, 0.21, 0.05, 12, 'porcelain', { color: 0x2a3a5a });
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3, x = Math.cos(a) * 0.08, z = Math.sin(a) * 0.08, tex = k % 2 ? 'jp_vinyl' : 'jp_janome';
      rod(mb, x, 0.1, z, x * 2.2, 0.95, z * 2.2, 0.01, 4, 'metal_brushed');
      mb.cylinder(x * 1.6, 0.42, z * 1.6, 0.045, 0.45, 6, tex, { rTop: 0.012, color: k === 4 ? 0x8ab0d8 : 0xffffff });
      mb.cylinder(x * 2.2, 0.95, z * 2.2, 0.018, 0.06, 5, 'jp_lacquer');
    }
  },
});
defObj({
  key: 'jp_potted_plants', name: 'Potted Plants', w: 1, d: 1, height: 0.9, block: 'low', sound: 'ceramic', foliage: true, variant: STATE_V,
  tags: [...T, 'plant'],
  desc: 'A crowd of pots on the step: morning glories on bamboo canes, a dwarf maple, chrysanthemums, a cactus in a cracked bowl.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // a crowd of pots on a plank step: glazed and terracotta pots with rims and drip trays, a dwarf maple,
    // a hydrangea, a fern, morning glories climbing bamboo canes, a cactus in a cracked bowl
    mb.box(0, 0, 0, 0.92, 0.05, 0.36, 'jp_wood_old', { color: 0x9a8a72 });
    const pots: [number, number, number, number][] = [[-0.28, -0.12, 0.13, 0], [0.16, -0.18, 0.11, 1], [-0.04, 0.2, 0.14, 2], [0.32, 0.18, 0.09, 3]];
    const glaze = [0xa85a3a, 0x3a5a7a, 0x8a6a4a, 0xd8d0c0];
    pots.forEach(([x, z, r, kind], i) => {
      const g = glaze[(i + v) % 4], y0 = kind === 2 ? 0 : 0.05;
      mb.cylinder(x, y0, z, r * 1.05, 0.015, 12, 'porcelain', { color: mixHex(g, 0x000000, 0.3) });
      mb.cylinder(x, y0 + 0.015, z, r * 0.72, r * 1.3, 12, 'porcelain', { rTop: r, color: g });
      torus(mb, x, y0 + 0.015 + r * 1.3, z, r * 0.98, 0.014, 12, 3, 'porcelain', { color: mixHex(g, 0xffffff, 0.15) });
      mb.cylinder(x, y0 + r * 1.25, z, r * 0.92, 0.02, 12, 'jp_earth');
      const top = y0 + r * 1.3;
      if (kind === 0) {
        // a dwarf maple: a little trunk that forks and forks again, sprays of red leaves at the twig ends
        const tp: Tip[] = [];
        branch(mb, { tex: 'jp_bark_dark', col: 0x9a8a7a, ang: 0.9, kids: 2, lenK: 0.72, up: 0.1, droop: 0.3, wob: 0.3, seed: 37850 + v }, [x, top, z], [0.1, 1, 0], 0.13, 0.014, 2, 37850 + v, tp);
        leafCards(mb, tp, ['jp_spray_maple', 'jp_spray_maple_b'], { n: 3, size: 0.15, spread: 0.06, tilt: 0.6, up: 1.2, sway: 0.5, seed: 37851 + v, dark: 0.3 });
      } else if (kind === 1) {
        for (let k = 0; k < 4; k++) { const a = k * 1.6 + v; limb(mb, [x, top, z], [x + Math.cos(a) * 0.08, top + 0.12, z + Math.sin(a) * 0.08], 0.008, 0.005, 'q_bark', 0x7a8a4a); }
        leafCloud(mb, x, top + 0.1, z, 0.13, 0.08, 0.12, 12, 0.15, ['jp_hyd_leaf'], 37851 + v, { up: 0.9 });
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + v; mophead(mb, x + Math.cos(a) * 0.07, top + 0.17, z + Math.sin(a) * 0.07, 0.055, [0x7a9ae8, 0xb07ae0, 0x8ab8f0][k]); }
      } else if (kind === 2) {
        for (let k = 0; k < 7; k++) { const a = k * 0.9 + v; mb.push(); mb.translate(x, top, z); mb.rotateY(a); mb.rotateX(0.55); mb.box(0, 0, 0.02, 0.07, 0.3, 0.004, 'jp_bamboo_leaf', { fit: true, sway: 0.6, bevel: false, color: 0x9ac878 }); mb.pop(); }
        for (let k = 0; k < 3; k++) rod(mb, x - 0.05 + k * 0.05, top, z + 0.03, x - 0.08 + k * 0.08, top + 0.7, z + 0.02, 0.006, 3, 'jp_straw', { color: 0xc8b888 });
        for (let k = 0; k < 9; k++) { const t = k / 9, a = t * 9; leafAt(mb, 'green', x + Math.cos(a) * 0.05, top + 0.1 + t * 0.55, z + 0.03 + Math.sin(a) * 0.05, 0.075, a, 37860 + k + v * 9, { tilt: 0.9, sway: 0.5, lod: 0 }); if (k % 3 === 1) mb.sphere(x + Math.cos(a + 1) * 0.06, top + 0.12 + t * 0.55, z + 0.03 + Math.sin(a + 1) * 0.06, 0.025, 6, 4, 'plastic_white', { color: [0x6a7ae0, 0xc86ad8, 0xe8e8ff][k % 3] }); }
      } else {
        mb.cylinder(x, top - 0.02, z, 0.045, 0.12, 8, 'plastic_yellow', { color: 0x4a8a4a, rTop: 0.035 });
        mb.sphere(x, top + 0.1, z, 0.035, 8, 5, 'plastic_yellow', { color: 0x4a8a4a });
        mb.sphere(x + 0.045, top + 0.05, z, 0.022, 6, 4, 'plastic_yellow', { color: 0x5a9a4a });
        mb.sphere(x, top + 0.14, z, 0.012, 5, 3, 'plastic_red', { color: 0xf06a8a });
        mb.box(x + r * 0.7, top - 0.08, z + r * 0.5, 0.004, 0.08, 0.004, 'q_void', { color: 0x2a1a10, bevel: false });
      }
    });
    // a watering can left on the step
    mb.cylinder(0.38, 0.05, -0.05, 0.06, 0.12, 10, 'metal_brushed', { color: 0x8ab0c8 });
    rod(mb, 0.44, 0.08, -0.05, 0.54, 0.2, -0.05, 0.01, 4, 'metal_brushed', { color: 0x8ab0c8 });
    rod(mb, 0.32, 0.17, -0.05, 0.38, 0.22, -0.05, 0.008, 3, 'metal_brushed', { color: 0x8ab0c8 });
  },
});
defObj({
  key: 'jp_drain', name: 'Gutter Cover', w: 1, d: 1, height: 0.05, block: 'none', sound: 'ceramic', noShadow: true, variant: STATE_V,
  tags: [...T, 'street', 'drain'],
  desc: 'Concrete covers over the roadside gutter, a slotted iron grate every few metres. Water runs underneath, and something that is not water runs along with it.',
  model: (mb, s) => {
    const v = s.v ?? 0, grate = v % 2 === 1;
    // the U-channel's granite kerbs either side, moss in the joints, dark water running underneath
    for (const x of [-0.25, 0.25]) {
      mb.box(x, -0.01, 0, 0.07, 0.056, 1.0, 'jp_granite', { color: 0xbcb8ac });
      mb.box(x + (x > 0 ? 0.04 : -0.04), -0.005, 0, 0.014, 0.04, 1.0, 'jp_granite_moss', { color: 0x8aaa62, bevel: false });
      for (let k = 0; k < 3; k++) mossPad(mb, x + (x > 0 ? 0.045 : -0.045), 0.036, -0.4 + k * 0.38 + hashf(k, v, 37771) * 0.1, 0.03, 37772 + k + v * 5);
    }
    mb.box(0, -0.035, 0, 0.43, 0.01, 1.0, 'glass', { color: 0x16242a, emissive: 0.06, bevel: false });
    if (grate) {
      // a cast-iron grating: frame, cross bars over the dark, a maple leaf caught in it, rust bleeding into the kerb
      for (const z of [-0.47, 0.47]) mb.box(0, -0.004, z, 0.44, 0.044, 0.05, 'metal_rusty', { color: 0x5a4a3a });
      for (const x of [-0.2, 0.2]) mb.box(x, -0.004, 0, 0.04, 0.044, 0.9, 'metal_rusty', { color: 0x4a3a2e });
      for (let k = 0; k < 11; k++) mb.box(0, -0.002, -0.4 + k * 0.08, 0.38, 0.04, 0.026, 'metal_rusty', { color: k % 3 ? 0x5a4a3a : 0x6e4c30, bevel: false });
      for (const x of [-0.12, 0.12]) mb.box(x, 0.0, 0, 0.012, 0.036, 0.86, 'metal_rusty', { color: 0x3a2e24, bevel: false });
      leafAt(mb, 'maple', 0.1, 0.04, 0.12, 0.11, 0.7, 37775 + v, { tilt: 0.25 });
      mb.flat(0.27, 0.047, 0.05, 0.03, 0.34, 'metal_rusty', { color: 0x8a5a3a });
    } else {
      // two precast covers, each with its pair of lifting holes, chipped and not quite level
      for (let k = 0; k < 2; k++) {
        const z = -0.245 + k * 0.49;
        mb.push(); mb.translate(0, 0, z); mb.rotateX((hashf(k, v, 37780) - 0.5) * 0.05); mb.rotateY((hashf(k, 2, 37780) - 0.5) * 0.05);
        mb.box(0, 0, 0, 0.42, 0.04, 0.47, 'jp_granite', { color: k ? 0xc4c0b4 : 0xd0ccc0 });
        for (const x of [-0.11, 0.11]) { mb.box(x, 0.034, 0, 0.065, 0.008, 0.04, 'q_void', { color: 0x0a0c0c, bevel: false }); mb.flat(x, 0.0405, 0.026, 0.07, 0.01, 'jp_granite', { color: 0x8a867c }); }
        if ((k + v) % 2) mb.flat(0.16, 0.041, 0.19, 0.09, 0.08, 'jp_granite', { color: 0x7a766c, rot: 0.6 });
        mb.flat(-0.08, 0.041, -0.12, 0.2, 0.012, 'q_void', { color: 0x3a3a36, rot: 0.4 });
        mb.pop();
      }
      // a weed in the crack between them
      weed(mb, 0.05, 0.03, 0, 0.13, 37778 + v, { n: 6, sway: 0.6 });
    }
    // leaves drifted against the kerb
    for (let k = 0; k < 3; k++) leafAt(mb, (['maple', 'maple_y', 'persim'] as LeafKind[])[(k + v) % 3], -0.17 + (k % 3) * 0.14, 0.046 + k * 0.002, -0.38 + hashf(k, v, 37790) * 0.76, 0.085 + hashf(k, 2, 37790) * 0.03, k * 1.7 + v, 37791 + k * 7 + v * 3, { lod: 0, tilt: 0.2 });
  },
});
defObj({
  key: 'jp_bench', name: 'Wooden Bench', w: 2, d: 1, height: 0.8, block: 'low', sit: true, sound: 'wood', surface: 0.45, movable: 22, variant: STATE_V,
  tags: [...T, 'seat'],
  desc: 'A slatted bench, grey with weather, on precast concrete legs gone green at the foot. Someone has carved a name in the back rail and someone else has scratched it out.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // two precast legs: a foot pad, a tapered upright, the seat bearer and the back post in one casting
    for (const x of [-0.72, 0.72]) {
      mb.box(x, 0, -0.01, 0.13, 0.05, 0.46, 'jp_bench_concrete', { color: 0xb8b4a8 });
      mb.push(); mb.translate(x, 0.05, 0.02); mb.rotateX(-0.06); mb.box(0, 0, 0, 0.09, 0.33, 0.3, 'jp_bench_concrete'); mb.pop();
      mb.box(x, 0.36, 0.0, 0.1, 0.05, 0.44, 'jp_bench_concrete', { color: 0xc8c4b8 });
      mb.push(); mb.translate(x, 0.39, -0.19); mb.rotateX(-0.22); mb.box(0, 0, 0, 0.09, 0.42, 0.07, 'jp_bench_concrete', { color: 0xbcb8ac }); mb.pop();
      // moss on the foot, a chipped corner showing the aggregate
      for (let k = 0; k < 4; k++) rockBlob(mb, x + (k - 1.5) * 0.04, 0.03, -0.18 + k * 0.11, 0.035, 0.035, 0.03, 37600 + k + (x > 0 ? 9 : 0), 'jp_moss', 5, 3, { color: 0x6a9a4a, jit: 0.3 });
      mb.box(x + 0.04, 0.33, 0.2, 0.03, 0.03, 0.03, 'jp_granite', { color: 0x8a867a });
      // the iron bracket the slats bolt through
      mb.box(x, 0.405, 0, 0.05, 0.012, 0.42, 'metal_rusty', { color: 0x6a4a3a, bevel: false });
    }
    // four seat slats with gaps, each its own grey; checks, a knot; a dip worn into the middle two
    const SL = [[0.17, 0], [0.06, -0.006], [-0.05, -0.006], [-0.16, 0]] as const;
    SL.forEach(([z, dip], k) => {
      mb.push(); mb.translate(0, 0.418 + dip, z); mb.rotateZ((hashf(k, 1, 37610) - 0.5) * 0.008);
      mb.box(0, 0, 0, 1.86 - (k % 2) * 0.03, 0.036, 0.095, { sides: 'jp_bench_slat', top: 'jp_bench_slat', bottom: 'jp_bench_slat' }, { color: [0xf0eee8, 0xe0dcd2, 0xeae6dc, 0xd8d4ca][k], uvOffset: [k * 0.37, 0], bevel: 0.008 });
      mb.pop();
      // two carriage bolts per leg per slat: domed heads, a rust ring round each
      for (const x of [-0.72, 0.72]) { mb.cylinder(x, 0.453 + dip, z, 0.011, 0.006, 6, 'metal_rusty', { color: 0x5a3a2a }); mb.sphere(x, 0.459 + dip, z, 0.009, 6, 3, 'metal_dark', { sy: 0.5 }); }
    });
    // the back: two rails on the leaning posts, bolted, the top one with initials cut and scratched out
    for (const [y, z, h] of [[0.6, -0.235, 0.085], [0.74, -0.265, 0.075]] as const) {
      mb.push(); mb.translate(0, y, z); mb.rotateX(-0.22);
      mb.box(0, 0, 0, 1.84, h, 0.034, { sides: 'jp_bench_slat', north: 'jp_bench_slat', south: 'jp_bench_slat' }, { color: y > 0.7 ? 0xe4e0d6 : 0xd8d4ca, uvOffset: [y, 0.3], bevel: 0.006 });
      for (const x of [-0.72, 0.72]) mb.sphere(x, h / 2, 0.022, 0.01, 6, 3, 'metal_dark', { sy: 0.5 });
      if (y > 0.7) for (let k = 0; k < 5; k++) mb.box(-0.2 + k * 0.035, h * 0.35, 0.018, 0.022, 0.03, 0.004, 'metal_dark', { color: 0x3a3228, bevel: false });
      mb.pop();
    }
    // what is left on it: a cushion still dented (v0), a can and a folded newspaper (v1), nothing (v2)
    if (v % 3 === 0) { mb.push(); mb.translate(0.45, 0.454, 0.0); mb.rotateY(0.12); mb.box(0, 0, 0, 0.42, 0.055, 0.38, 'fabric_red', { color: 0xa83a2a, bevel: 0.02 }); mb.box(0, 0.05, 0, 0.2, 0.01, 0.18, 'fabric_red', { color: 0x8a2a1e }); mb.pop(); }
    if (v % 3 === 1) { mb.cylinder(-0.55, 0.454, 0.05, 0.033, 0.12, 10, 'metal_brushed', { color: 0xc84a3a }); mb.push(); mb.translate(0.3, 0.456, -0.02); mb.rotateY(-0.3); mb.box(0, 0, 0, 0.3, 0.02, 0.22, 'paper', { color: 0xe8e2d4 }); mb.pop(); }
  },
});
defObj({
  key: 'jp_tanuki', name: 'Tanuki Statue', w: 1, d: 1, height: 1.05, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'statue'],
  desc: 'A glazed Shigaraki tanuki in a sedge hat, a sake flask in one hand and the bar tab in the other, belly out, grinning. Its glaze is crazed all over like old ice. It was facing the other way a moment ago.',
  model: (mb, s) => {
    const v = s.v ?? 0, G = 'jp_tnk_glaze', B = 'jp_tnk_belly', D = 'jp_tnk_dark';
    const lean = (v % 2 ? 1 : -1) * 0.05;
    // a worn stone plinth
    mb.cylinder(0, 0, 0, 0.36, 0.06, 14, 'jp_granite_moss', { rTop: 0.34 });
    mb.push(); mb.translate(0, 0.06, 0); mb.rotateY(lean);
    // feet: round pads with three toes each, peeping out under the belly
    for (const x of [-0.13, 0.13]) {
      mb.push(); mb.translate(x, 0.035, 0.12); mb.scale(1, 0.55, 1.25); mb.sphere(0, 0, 0, 0.09, 12, 6, G); mb.pop();
      for (let t = -1; t <= 1; t++) mb.sphere(x + t * 0.035, 0.03, 0.225, 0.026, 8, 4, G, { sy: 0.8 });
    }
    // the tail: thick, curled round to the right foot at the back
    mb.push(); mb.translate(0.12, 0.08, -0.2); mb.rotateY(0.6); mb.scale(0.8, 0.6, 1.5); mb.sphere(0, 0, 0, 0.11, 12, 6, G); mb.pop();
    mb.push(); mb.translate(0.2, 0.07, -0.08); mb.scale(0.9, 0.7, 1); mb.sphere(0, 0, 0, 0.07, 10, 5, D); mb.pop();
    // the body: a squat pear, the shoulders narrow, the base wide
    mb.push(); mb.translate(0, 0.32, -0.02); mb.scale(1.0, 1.08, 0.92); mb.sphere(0, 0, 0, 0.27, 20, 12, G); mb.pop();
    mb.push(); mb.translate(0, 0.55, -0.03); mb.scale(0.9, 0.7, 0.85); mb.sphere(0, 0, 0, 0.21, 18, 10, G); mb.pop();
    // the famous belly: cream glaze bulging forward, a navel
    mb.push(); mb.translate(0, 0.3, 0.1); mb.scale(1.0, 1.05, 0.85); mb.sphere(0, 0, 0, 0.215, 20, 12, B); mb.pop();
    mb.sphere(0, 0.3, 0.282, 0.016, 8, 4, D);
    // the arms: rounded and short, the right holding the sake flask by its cord, the left the ledger
    for (const sd of [-1, 1]) {
      mb.push(); mb.translate(sd * 0.22, 0.48, 0.02); mb.rotateZ(sd * 0.55); mb.rotateX(0.35); mb.scale(0.8, 1.4, 0.8); mb.sphere(0, -0.05, 0, 0.075, 12, 6, G); mb.pop();
      mb.sphere(sd * 0.27, 0.36, 0.1, 0.055, 10, 5, D);
    }
    // sake flask: the tokkuri, its cord, the character label (brush marks only)
    mb.push(); mb.translate(0.3, 0.08, 0.13); mb.rotateZ(-0.12);
    mb.push(); mb.scale(1, 1.15, 1); mb.sphere(0, 0.1, 0, 0.085, 14, 8, 'porcelain', { color: 0xe8d8b0 }); mb.pop();
    mb.cylinder(0, 0.19, 0, 0.032, 0.09, 10, 'porcelain', { rTop: 0.026, color: 0xe8d8b0 });
    mb.cylinder(0, 0.275, 0, 0.034, 0.015, 10, 'porcelain', { color: 0xd8c8a0 });
    mb.box(0, 0.06, 0.08, 0.06, 0.08, 0.008, 'jp_tnk_ledger', { fit: true, bevel: false });
    torus(mb, 0, 0.22, 0, 0.035, 0.006, 10, 3, 'jp_straw');
    mb.pop();
    rod(mb, 0.28, 0.33, 0.13, 0.3, 0.3, 0.13, 0.007, 4, 'jp_straw');
    // the bar tab, hanging from the left hand on a string
    mb.push(); mb.translate(-0.31, 0.16, 0.12); mb.rotateZ(0.1); mb.rotateY(0.3); mb.box(0, 0, 0, 0.13, 0.17, 0.03, { south: 'jp_tnk_ledger', all: 'paper' }, { fit: { south: true }, color: 0xf4ecd8, bevel: 0.006 }); mb.pop();
    rod(mb, -0.28, 0.33, 0.12, -0.31, 0.33, 0.12, 0.006, 4, 'jp_straw');
    // the head: big and round, the cream muzzle, the dark mask round the eyes, the eyes wide and glossy
    mb.push(); mb.translate(0, 0.76, 0.0);
    mb.push(); mb.scale(1.05, 0.95, 1); mb.sphere(0, 0, 0, 0.17, 20, 12, G); mb.pop();
    mb.push(); mb.translate(0, -0.05, 0.11); mb.scale(1.15, 0.8, 0.9); mb.sphere(0, 0, 0, 0.1, 16, 8, B); mb.pop();
    for (const sd of [-1, 1]) {
      // the mask patch, the eye, its white and pupil and a glint
      mb.push(); mb.translate(sd * 0.065, 0.015, 0.125); mb.rotateZ(sd * -0.35); mb.scale(1.25, 0.9, 0.55); mb.sphere(0, 0, 0, 0.055, 12, 6, D); mb.pop();
      mb.push(); mb.translate(sd * 0.06, 0.025, 0.152); mb.scale(1, 1, 0.5); mb.sphere(0, 0, 0, 0.034, 12, 6, 'porcelain', { color: 0xfaf4e8 }); mb.pop();
      mb.sphere(sd * 0.056, 0.024, 0.167, 0.019, 10, 5, D, { sy: 1.1 });
      mb.sphere(sd * 0.05, 0.034, 0.181, 0.006, 5, 3, 'porcelain', { color: 0xffffff, emissive: 0.4 });
      // eyebrows painted on, cream cheek ruffs
      mb.push(); mb.translate(sd * 0.065, 0.075, 0.135); mb.rotateZ(sd * 0.3); mb.box(0, 0, 0, 0.05, 0.012, 0.02, D, { bevel: false }); mb.pop();
      mb.push(); mb.translate(sd * 0.13, -0.06, 0.06); mb.scale(0.6, 0.9, 0.7); mb.sphere(0, 0, 0, 0.07, 10, 5, B); mb.pop();
      // ears poking out under the brim
      mb.push(); mb.translate(sd * 0.13, 0.12, -0.01); mb.rotateZ(sd * -0.5); mb.scale(1, 0.8, 0.5); mb.sphere(0, 0, 0, 0.045, 8, 4, D); mb.pop();
    }
    mb.sphere(0, -0.025, 0.205, 0.028, 10, 5, D, { sy: 0.8 });
    mb.sphere(-0.008, -0.015, 0.228, 0.007, 5, 3, 'porcelain', { color: 0xffffff, emissive: 0.3 });
    // the grin: a dark curve under the muzzle
    for (let k = -3; k <= 3; k++) mb.box(k * 0.016, -0.085 + Math.abs(k) * 0.006, 0.185 - Math.abs(k) * 0.008, 0.017, 0.008, 0.01, D, { bevel: false });
    // the sedge hat, tipped back: a wide woven cone, a crown, a cord under the chin
    mb.push(); mb.translate(0, 0.13, -0.03); mb.rotateX(-0.28);
    mb.cylinder(0, 0, 0, 0.33, 0.07, 22, 'jp_tnk_hat', { rTop: 0.12, fit: true });
    mb.cylinder(0, -0.012, 0, 0.335, 0.014, 22, 'jp_straw', { color: 0x9a7a48 });
    mb.cylinder(0, 0.07, 0, 0.12, 0.05, 16, 'jp_tnk_hat', { rTop: 0.06 });
    mb.pop();
    for (const sd of [-1, 1]) rod(mb, sd * 0.15, 0.1, 0.0, sd * 0.06, -0.12, 0.08, 0.005, 4, 'fabric_red', { color: 0x8a2a1e });
    mb.pop();
    mb.pop();
  },
});
defObj({
  key: 'jp_jizo', name: 'Jizō', w: 1, d: 1, height: 0.9, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'statue', 'shrine'],
  desc: 'A little stone bodhisattva at the roadside in a red bib and a knitted cap, a cup of water and a rice ball at its feet. The guardian of travellers and lost children. Its bib is new. The knitting is still warm.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // a weathered stone jizō on a two-step lotus plinth: a round shaven head with long earlobes and closed
    // eyes, a robe carved in folds, hands at the chest holding a jewel, the staff, a knitted red cap and a
    // red bib, offerings of a cup of water, rice, a coin and a pinwheel
    mb.box(0, 0, 0, 0.44, 0.08, 0.4, 'jp_granite_moss', { bevel: 0.02 });
    mb.cylinder(0, 0.08, 0, 0.17, 0.05, 12, 'jp_granite', { rTop: 0.15 });
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; mb.sphere(Math.cos(a) * 0.15, 0.13, Math.sin(a) * 0.14, 0.035, 5, 3, 'jp_granite', { color: 0xa8a49a, sy: 0.6 }); }
    mb.cylinder(0, 0.14, 0, 0.13, 0.42, 12, 'jp_granite', { rTop: 0.105, color: 0xb0aca0 });
    for (let k = 0; k < 4; k++) mb.cylinder(0, 0.16 + k * 0.08, 0.005, 0.132 - k * 0.006, 0.012, 12, 'jp_granite', { color: 0x8a867a });
    for (const x of [-0.05, 0.05]) { mb.sphere(x, 0.45, 0.1, 0.035, 6, 4, 'jp_granite', { color: 0xb8b4a8 }); }
    mb.sphere(0, 0.47, 0.13, 0.025, 6, 4, 'jp_granite', { color: 0xc8c4b8 });
    rod(mb, 0.11, 0.14, 0.07, 0.14, 0.8, 0.09, 0.009, 4, 'jp_granite', { color: 0x9a968a });
    for (let k = 0; k < 3; k++) torus(mb, 0.14, 0.78 + k * 0.025, 0.09, 0.022, 0.003, 6, 3, 'jp_granite', { color: 0x9a968a });
    mb.sphere(0, 0.64, 0, 0.115, 12, 8, 'jp_granite', { color: 0xbcb8ac });
    for (const x of [-0.11, 0.11]) mb.cylinder(x, 0.58, 0.0, 0.02, 0.07, 6, 'jp_granite', { color: 0xb0aca0, rTop: 0.026 });
    for (const x of [-0.04, 0.04]) mb.box(x, 0.64, 0.108, 0.04, 0.006, 0.006, 'q_void', { color: 0x4a4a44, bevel: false });
    mb.box(0, 0.6, 0.112, 0.03, 0.004, 0.004, 'q_void', { color: 0x5a5a54, bevel: false });
    mb.sphere(0, 0.73, -0.01, 0.105, 10, 5, 'jp_quilt', { color: 0xc82a22, sy: 0.6 });
    mb.cylinder(0, 0.69, -0.01, 0.118, 0.035, 12, 'jp_quilt', { color: 0xa81e1a });
    mb.sphere(0, 0.8, -0.01, 0.025, 6, 4, 'fabric_red', { color: 0xe83a2a });
    mb.cylinder(0, 0.3, 0.01, 0.15, 0.22, 12, 'jp_bib', { rTop: 0.12, caps: false });
    mb.box(0, 0.47, 0.06, 0.2, 0.025, 0.08, 'jp_bib', { color: 0xc82a22 });
    mb.cylinder(-0.13, 0.08, 0.15, 0.03, 0.04, 8, 'porcelain', { color: 0xf4f0e4, rTop: 0.035 });
    mb.cylinder(-0.13, 0.115, 0.15, 0.03, 0.003, 8, 'glass', { color: 0x9ab8c8, emissive: 0.1 });
    mb.sphere(0.12, 0.1, 0.15, 0.035, 6, 4, 'porcelain', { color: 0xf8f4ec, sy: 0.8 });
    mb.cylinder(0.02, 0.08, 0.17, 0.016, 0.003, 8, 'metal_brass', { color: 0xc8a050 });
    if (v % 2) mb.box(0.12, 0.08, 0.16, 0.05, 0.03, 0.04, 'jp_lacquer');
    // the pinwheel stuck in the plinth
    rod(mb, -0.18, 0.08, -0.12, -0.2, 0.62, -0.12, 0.004, 3, 'jp_straw', { color: 0xc8b888 });
    for (let k = 0; k < 4; k++) { mb.push(); mb.translate(-0.2, 0.62, -0.11); mb.rotateZ(k * Math.PI / 2 + v); mb.triRaw([[0, 0, 0], [0.07, 0.02, 0], [0.05, 0.07, 0]], [[0, 0], [1, 0], [1, 1]], 'paper', [0xe83a2a, 0xf0c030, 0x3a8ae8, 0x3ac85a][k]); mb.triRaw([[0, 0, 0], [0.05, 0.07, 0], [0.07, 0.02, 0]], [[0, 0], [1, 1], [1, 0]], 'paper', [0xe83a2a, 0xf0c030, 0x3a8ae8, 0x3ac85a][k]); mb.pop(); }
  },
});
defObj({
  key: 'jp_rain_barrel', name: 'Water Barrel', w: 1, d: 1, height: 0.9, block: 'solid', sound: 'wood',
  tags: [...T, 'water'], water: { tainted: true, capacity: 60 },
  desc: 'A wooden rain barrel with a long-handled ladle across it. The water is very still, and in it the sky is a little darker than the sky.',
  model: (mb) => {
    // a stave rain barrel on two bricks: staves with gaps and moss at the foot, three iron hoops with rivets,
    // dark water with a floating leaf, a wooden lid half off, the ladle across it, a downpipe chain into it
    for (const x of [-0.14, 0.14]) mb.box(x, 0, 0, 0.18, 0.08, 0.36, 'stone_rough', { color: 0xa85a3a });
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, a1 = (k + 0.92) / 16 * Math.PI * 2;
      const q = [[Math.cos(a) * 0.3, 0.08, Math.sin(a) * 0.3], [Math.cos(a1) * 0.3, 0.08, Math.sin(a1) * 0.3], [Math.cos(a1) * 0.33, 0.86, Math.sin(a1) * 0.33], [Math.cos(a) * 0.33, 0.86, Math.sin(a) * 0.33]];
      mb.quadRaw(q, [[0, 0], [1, 0], [1, 1], [0, 1]], 'jp_wood_old', [0xffffff, 0xe8e0d0, 0xd8d0c0][k % 3], 1);
      mb.quadRaw([...q].reverse(), [[0, 1], [1, 1], [1, 0], [0, 0]], 'jp_wood_old', [0xffffff, 0xe8e0d0, 0xd8d0c0][k % 3], 1);
    }
    mb.cylinder(0, 0.08, 0, 0.295, 0.78, 16, 'jp_wood_old', { rTop: 0.325, color: 0x4a3e30, caps: false });
    mb.cylinder(0, 0.08, 0, 0.3, 0.02, 16, 'jp_wood_old', { color: 0x3a3028 });
    mb.cylinder(0, 0.08, 0, 0.305, 0.1, 16, 'jp_granite_moss', { rTop: 0.31, caps: false, color: 0x8aa070 });
    for (const y of [0.18, 0.5, 0.78]) {
      const r = 0.3 + (y - 0.08) / 0.78 * 0.03 + 0.006;
      mb.cylinder(0, y, 0, r, 0.035, 16, 'metal_rusty', { caps: false, color: 0x4a3a30 });
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.3; mb.sphere(Math.cos(a) * r, y + 0.017, Math.sin(a) * r, 0.008, 4, 3, 'metal_rusty'); }
    }
    mb.cylinder(0, 0.8, 0, 0.32, 0.005, 16, 'glass', { color: 0x1e2a30, emissive: 0.05 });
    leafAt(mb, 'maple', 0.08, 0.803, -0.06, 0.09, 0.6, 37795, { tilt: 0.05 });
    mb.push(); mb.translate(-0.1, 0.87, 0.05); mb.rotateZ(0.12);
    mb.cylinder(0, 0, 0, 0.26, 0.03, 16, 'jp_cedar', { color: 0x9a7a5a });
    mb.box(0, 0.03, 0, 0.32, 0.03, 0.04, 'jp_cedar', { color: 0x7a5a3a });
    mb.pop();
    rod(mb, -0.34, 0.92, -0.04, 0.34, 0.95, 0.12, 0.01, 4, 'jp_cedar');
    mb.cylinder(0.3, 0.88, 0.11, 0.05, 0.06, 8, 'jp_cedar', { rTop: 0.055 });
    for (let k = 0; k < 8; k++) torus(mb, 0.0, 1.0 + k * 0.08, -0.25, 0.018, 0.004, 6, 3, 'metal_brass', { color: 0x8a6a3a });
  },
});
defObj({
  key: 'jp_fire_buckets', name: 'Fire Buckets', w: 1, d: 1, height: 0.9, block: 'low', sound: 'metal',
  tags: [...T, 'street'], container: { capacity: 3, kind: 'bin' },
  desc: 'Red fire buckets stacked in a pyramid on a stand. There is water in the bottom one.',
  model: (mb) => {
    // red fire buckets stacked in a pyramid on a cedar stand with a little tin roof, each with its white
    // painted mark, a wire bail and a rolled lip; a sand pail and a rusty hook beside them
    for (const x of [-0.3, 0.3]) for (const z of [-0.15, 0.15]) mb.box(x, 0, z, 0.04, 0.82, 0.04, 'jp_cedar', { color: 0x7a5a3a });
    mb.box(0, 0.06, 0, 0.66, 0.04, 0.36, 'jp_cedar', { color: 0x8a6a4a });
    mb.push(); mb.translate(0, 0.84, 0); mb.rotateX(0.18); mb.box(0, 0, 0, 0.76, 0.02, 0.46, 'metal_grey', { color: 0x8a8c84 }); mb.pop();
    for (let k = 0; k < 5; k++) mb.box(-0.3 + k * 0.15, 0.86, 0.02, 0.006, 0.015, 0.46, 'metal_grey', { color: 0x6a6c64, bevel: false });
    const P: [number, number][] = [[-0.16, 0.1], [0.16, 0.1], [0, 0.4]];
    for (const [x, y] of P) {
      mb.cylinder(x, y, 0, 0.1, 0.26, 12, 'plastic_red', { rTop: 0.13, color: 0xd8301e });
      torus(mb, x, y + 0.26, 0, 0.13, 0.008, 12, 3, 'plastic_red', { color: 0xb8281a });
      mb.box(x, y + 0.08, 0.115, 0.07, 0.07, 0.004, 'plastic_white', { color: 0xf4f0e4, bevel: false });
      mb.box(x, y + 0.1, 0.118, 0.03, 0.03, 0.003, 'plastic_red', { color: 0xd8301e, bevel: false });
      mb.push(); mb.translate(x, y + 0.26, 0); mb.rotateX(-0.6); torus(mb, 0, 0, 0, 0.125, 0.003, 12, 3, 'metal_dark'); mb.pop();
    }
    mb.cylinder(0.42, 0, 0.1, 0.09, 0.2, 10, 'metal_grey', { rTop: 0.1, color: 0x8a8a84 });
    mb.cylinder(0.42, 0.18, 0.1, 0.09, 0.01, 10, 'jp_earth', { color: 0xc8b890 });
    rod(mb, 0.3, 0.7, 0.17, 0.3, 0.6, 0.2, 0.006, 3, 'metal_rusty');
  },
});
defObj({
  key: 'jp_furin', name: 'Wind Chime', w: 1, d: 1, height: 2.4, block: 'none', onWall: true, sound: 'glass', dynamic: true,
  tags: [...T, 'chime'],
  desc: 'A glass wind chime under the eave, a paper strip hanging from its clapper. It rings when there is no wind.',
  model: (mb) => {
    // a glass wind bell under the eaves: a hook, the bell painted with goldfish, its clapper on a thread, and
    // the paper strip that catches the wind, written on in ink
    rod(mb, 0, 2.38, -0.45, 0, 2.38, -0.3, 0.008, 3, 'metal_dark');
    rod(mb, 0, 2.38, -0.3, 0, 2.3, -0.3, 0.004, 3, 'metal_dark');
    mb.sphere(0, 2.22, -0.3, 0.07, 12, 8, 'glass', { color: 0xd8f0ff, sy: 0.95 });
    mb.cylinder(0, 2.15, -0.3, 0.068, 0.012, 12, 'glass', { color: 0xc8e8f8 });
    for (let k = 0; k < 3; k++) { const a = k * 2.1; mb.sphere(Math.cos(a) * 0.068, 2.22 + (k % 2) * 0.02, -0.3 + Math.sin(a) * 0.068, 0.018, 5, 3, 'plastic_red', { color: 0xe84a2a, sy: 0.6 }); }
    mb.sphere(0, 2.29, -0.3, 0.012, 6, 4, 'metal_brass', { color: 0xc8a050 });
    rod(mb, 0, 2.2, -0.3, 0, 1.98, -0.3, 0.002, 3, 'plastic_white');
    mb.cylinder(0, 2.13, -0.3, 0.006, 0.04, 5, 'glass', { color: 0xe8f8ff });
    mb.box(0, 1.76, -0.3, 0.055, 0.22, 0.003, 'paper', { color: 0xf0e8d8, sway: 1, bevel: false });
    for (let k = 0; k < 4; k++) mb.box(0, 1.92 - k * 0.04, -0.298, 0.022 - (k % 2) * 0.008, 0.012, 0.002, 'q_void', { color: 0x1a1a1a, sway: 1, bevel: false });
  },
});
defObj({
  key: 'jp_signboard', name: 'Stand Sign', w: 1, d: 1, height: 1.1, block: 'low', sound: 'wood', movable: 6, variant: STATE_V,
  tags: [...T, 'sign'],
  desc: 'A standing wooden sign on the step, painted with a picture of what is sold inside.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // a folding A-frame stand sign: framed plank boards on a hinge, chalkboard face with a pinned poster,
    // a chain holding the legs, a weight bag on the foot rail
    for (const z of [-0.13, 0.13]) {
      mb.push(); mb.translate(0, 0, z); mb.rotateX(z > 0 ? -0.18 : 0.18);
      mb.box(0, 0, 0, 0.52, 1.0, 0.03, 'jp_wood_old', { color: 0x9a8670 });
      for (const x of [-0.25, 0.25]) mb.box(x, 0, z > 0 ? 0.008 : -0.008, 0.035, 1.0, 0.04, 'jp_cedar', { color: 0x6a4a30 });
      for (const y of [0.0, 0.96]) mb.box(0, y, z > 0 ? 0.008 : -0.008, 0.52, 0.04, 0.04, 'jp_cedar', { color: 0x6a4a30 });
      mb.box(0, 0.12, z > 0 ? 0.018 : -0.018, 0.42, 0.78, 0.004, 'plastic_black', { color: 0x3a4a40, bevel: false });
      mb.box(0, 0.32, z > 0 ? 0.022 : -0.022, 0.34, 0.5, 0.004, ['jp_sign_a', 'jp_sign_b', 'jp_sign_c'][v % 3], { fit: true, bevel: false });
      for (const [x, y] of [[-0.15, 0.8], [0.15, 0.8]] as const) mb.sphere(x, y, z > 0 ? 0.026 : -0.026, 0.01, 4, 3, 'metal_brass', { color: 0xd84a3a });
      for (let k = 0; k < 3; k++) mb.box(-0.1 + k * 0.1, 0.18, z > 0 ? 0.022 : -0.022, 0.06, 0.012, 0.003, 'plastic_white', { color: 0xf0ece0, bevel: false });
      mb.pop();
    }
    for (const x of [-0.24, 0.24]) mb.cylinderX(x, 1.0, 0, 0.012, 0.04, 6, 'metal_dark');
    for (const x of [-0.22, 0.22]) for (let k = 0; k < 6; k++) torus(mb, x, 0.3, -0.12 + k * 0.048, 0.012, 0.003, 6, 3, 'metal_dark');
    mb.sphere(0.15, 0.04, 0.24, 0.07, 7, 4, 'fabric_brown', { color: 0xb8a070, sy: 0.6 });
  },
});
defObj({
  key: 'jp_laundry', name: 'Laundry Pole', w: 2, d: 1, height: 1.9, block: 'low', sound: 'fabric', dynamic: true, variant: STATE_V,
  tags: [...T, 'fabric'],
  desc: 'A bamboo pole on two stands with the washing out: a child\'s shirt, towels, a cotton yukata. It has been out all night. It is still damp.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // a laundry stand: two weighted tripod feet with cross arms, the bamboo pole, wooden pegs, and a
    // hanging square of socks and towels on a round clip hanger alongside shirts and a yukata
    for (const x of [-0.9, 0.9]) {
      mb.cylinder(x, 0, 0, 0.12, 0.06, 10, 'plastic_white', { color: 0x3a8a5a });
      mb.cylinder(x, 0.06, 0, 0.022, 1.74, 8, 'metal_brushed');
      mb.box(x, 1.74, 0, 0.05, 0.05, 0.36, 'metal_brushed');
      for (const z of [-0.15, 0.15]) mb.box(x, 1.79, z, 0.05, 0.05, 0.04, 'plastic_white', { color: 0x3a8a5a });
    }
    mb.cylinderX(-0.98, 1.8, -0.15, 0.022, 1.96, 8, 'jp_straw', { color: 0xd8c890 });
    mb.cylinderX(-0.98, 1.8, 0.15, 0.022, 1.96, 8, 'jp_straw', { color: 0xd8c890 });
    const items: [number, number, number, number, string][] = [[-0.62, 0.42, 0.46, 0xe8e4d8, 'towel'], [-0.08, 0.5, 0.82, 0x3a5a9a, 'jp_noren'], [0.42, 0.36, 0.44, 0xf0c8c8, 'towel'], [0.78, 0.22, 0.32, 0xffffff, 'towel']];
    items.forEach(([x, w, h, c, tex], i) => {
      mb.box(x, 1.78 - h, -0.15, w, h, 0.01, tex, { color: c, sway: 0.8, bevel: false });
      if (i === 1) for (const sx of [-1, 1]) mb.box(x + sx * (w / 2 + 0.08), 1.6, -0.15, 0.16, 0.2, 0.01, tex, { color: c, sway: 0.8, bevel: false });
      for (const dx of [-w / 2 + 0.03, w / 2 - 0.03]) { mb.box(x + dx, 1.77, -0.15, 0.015, 0.06, 0.02, 'jp_cedar', { color: 0xd8b888 }); }
    });
    // the round clip hanger on the back pole with socks and small things
    rod(mb, 0.1, 1.8, 0.15, 0.1, 1.62, 0.15, 0.003, 3, 'metal_brushed');
    torus(mb, 0.1, 1.6, 0.15, 0.2, 0.006, 16, 3, 'plastic_white', { color: [0xf08ab0, 0x8ac8f0, 0xf0d070][v % 3] });
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, x = 0.1 + Math.cos(a) * 0.2, z = 0.15 + Math.sin(a) * 0.2;
      mb.box(x, 1.57, z, 0.02, 0.04, 0.02, 'plastic_white', { color: [0xe8b830, 0x3a8ac8, 0xd84a6a][k % 3], bevel: false });
      if (k % 2 === 0) mb.box(x, 1.37, z, 0.07, 0.2, 0.01, 'towel', { color: [0xffffff, 0x3a3a3a, 0xc8d8e8, 0xe8c8a8][k / 2 % 4], sway: 0.9, bevel: false });
    }
  },
});
defObj({
  key: 'jp_well', name: 'Old Well', w: 1, d: 1, height: 2.2, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'water'], water: { tainted: true, capacity: 400 },
  desc: 'A stone well with a wooden cover and a pulley on a frame, a bucket on its rope. The cover is off. The rope goes down further than the rope is long.',
  model: (mb) => {
    // an old well: a ring of mortared granite blocks with moss and ferns, a heavy wooden lid half drawn, the two
    // posts with a beam and a little tiled roof, a pulley wheel with the rope down into the dark, a bucket on
    // the rim, a stone step
    for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) {
      const a = (k + (r % 2) * 0.5) / 10 * Math.PI * 2;
      mb.push(); mb.translate(Math.cos(a) * 0.42, r * 0.175, Math.sin(a) * 0.42); mb.rotateY(-a);
      mb.box(0, 0, 0, 0.12, 0.165, 0.27, (k + r) % 3 ? 'jp_granite' : 'jp_granite_moss', { color: [0xc0bcb0, 0xa8a49a, 0xb8b4a8][(k + r * 2) % 3], bevel: 0.015 });
      mb.pop();
    }
    mb.cylinder(0, 0, 0, 0.38, 0.7, 14, 'jp_granite', { caps: false, color: 0x5a5a54 });
    mb.cylinder(0, 0.3, 0, 0.36, 0.01, 14, 'q_void', { color: 0x050606 });
    mb.cylinder(0, 0.7, 0, 0.49, 0.05, 14, 'jp_granite', { color: 0xb0aca0 });
    for (let k = 0; k < 3; k++) { const a = k * 2.2 + 0.4; fern(mb, Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52, 0.3, 37796 + k, { n: 6, sway: 0.5 }); }
    // the lid in planks, half drawn back
    mb.push(); mb.translate(-0.18, 0.75, 0); mb.rotateY(0.1);
    for (let k = 0; k < 5; k++) mb.box(0, 0, -0.32 + k * 0.16, 0.6, 0.04, 0.15, 'jp_wood_old', { color: [0x9a8a72, 0x8a7a62, 0xa89a82][k % 3] });
    for (const x of [-0.2, 0.2]) mb.box(x, 0.04, 0, 0.06, 0.03, 0.78, 'jp_wood_old', { color: 0x6a5a48 });
    mb.pop();
    for (const x of [-0.45, 0.45]) { mb.box(x, 0.7, 0, 0.09, 1.42, 0.09, 'jp_cedar', { color: 0x6a5040, bevel: 0.01 }); mb.box(x, 0.7, 0, 0.11, 0.06, 0.11, 'metal_dark'); }
    mb.box(0, 2.06, 0, 1.06, 0.09, 0.1, 'jp_cedar', { color: 0x5a4030, bevel: 0.01 });
    roof(mb, 0, 1.24, -0.45, 2.3, 0.45, 2.0, true, 'jp_kawara');
    // the pulley in its iron yoke, the rope, the bucket
    mb.box(0, 1.95, 0, 0.12, 0.1, 0.03, 'metal_dark');
    mb.push(); mb.translate(0, 1.9, 0); mb.rotateX(Math.PI / 2); torus(mb, 0, 0, 0, 0.07, 0.014, 12, 4, 'metal_dark'); mb.pop();
    mb.cylinderZ(0, 1.9, 0, 0.03, 0.05, 8, 'metal_brushed');
    rod(mb, 0.07, 1.9, 0, 0.07, 0.62, 0.0, 0.007, 3, 'jp_straw');
    rod(mb, -0.07, 1.9, 0, 0.05, 0.98, 0.3, 0.007, 3, 'jp_straw');
    mb.cylinder(0.05, 0.75, 0.3, 0.1, 0.2, 10, 'jp_wood_old', { rTop: 0.12, color: 0x9a8a70 });
    for (const y of [0.79, 0.9]) mb.cylinder(0.05, y, 0.3, 0.112, 0.02, 10, 'metal_dark', { caps: false });
    rod(mb, -0.07, 0.95, 0.3, 0.17, 0.95, 0.3, 0.006, 3, 'metal_dark');
    mb.box(0.3, 0, 0.55, 0.36, 0.1, 0.22, 'jp_granite', { bevel: 0.02 });
  },
});

// ================================================================ nature
// Round 37b: the trees are grown, not stacked. A trunk is a chain of tapering limbs with a root flare
// and knots; a crown is an opaque lumpy core of leaf puffs with ragged leaf-card tufts over its surface,
// so the silhouette breaks up into clumps instead of reading as boxes.
type V3 = [number, number, number];
function limbs(mb: MB, pts: V3[], r0: number, r1: number, tex = 'jp_bark_dark', color = 0xffffff) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const r = r0 + (r1 - r0) * (i / Math.max(1, n - 1)), [a, b] = [pts[i], pts[i + 1]];
    rod(mb, a[0], a[1], a[2], b[0], b[1], b[2], r, 7, tex, { color });
    if (i > 0) mb.sphere(a[0], a[1], a[2], r * 1.04, 7, 4, tex, { color });
  }
}
function trunk(mb: MB, pts: V3[], r0: number, r1: number, seed: number, tex = 'jp_bark_dark', color = 0xffffff) {
  // root flare: five tapering roots biting into the ground
  mb.cylinder(0, 0, 0, r0 * 1.15, 0.28, 9, tex, { rTop: r0, caps: false, color });
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2 + seed, L = r0 * (1.6 + hashf(k, 1, seed) * 0.8);
    rod(mb, Math.cos(a) * r0 * 0.5, 0.2, Math.sin(a) * r0 * 0.5, Math.cos(a) * L, -0.03, Math.sin(a) * L, r0 * 0.32, 5, tex, { color });
  }
  limbs(mb, pts, r0, r1, tex, color);
  // knots and a dark hollow
  for (let k = 0; k < 3; k++) {
    const i = 1 + (k % Math.max(1, pts.length - 2)), p = pts[i], a = hashf(k, 2, seed) * Math.PI * 2, r = r0 * (1 - i / pts.length * 0.4);
    mb.sphere(p[0] + Math.cos(a) * r * 0.8, p[1] - 0.25 - k * 0.1, p[2] + Math.sin(a) * r * 0.8, r * 0.35, 6, 4, tex, { color: mixHex(color, 0x2a2018, 0.25) });
  }
}
/** a few fallen leaves or petals scattered flat round the foot of a tree */
function litter(mb: MB, kind: LeafKind, n: number, R: number, seed: number) {
  // real leaves (src/content/furniture/zm_kisaragi_kit.ts), curled and veined, some fresh, some gone brown
  const size: [number, number] = kind === 'bamboo' ? [0.13, 0.18] : kind === 'camphor' ? [0.07, 0.1] : [0.08, 0.12];
  scatterLeaves(mb, [kind, kind, 'dry'], n, 0, 0.008, 0, 0.3, 0.3 + R, size, seed, { lod: 1 });
}
// ---------------------------------------------------------------- round 37c: trees grown limb by limb
// A trunk forks into scaffold limbs, those into branches, those into twigs (every piece a tapered cylinder);
// the foliage is many small cut-out cards of leaf or blossom sprays clustered round the twig ends, each card
// lit as if it lay on the crown's rounded surface. Between the clusters the branches and the sky show.
type Tip = { p: V3; d: V3; r: number };
const vn = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const vperp = (d: V3): [V3, V3] => {
  const a: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = vn([a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]);
  return [u, [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]];
};
const QT = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0), DV = new THREE.Vector3(), MT = new THREE.Matrix4();
/** a tapered limb from a (radius r0) to b (radius r1) */
function limb(mb: MB, a: V3, b: V3, r0: number, r1: number, tex: string, color: number) {
  DV.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = DV.length(); if (len < 1e-4) return;
  QT.setFromUnitVectors(UPV, DV.normalize());
  mb.push(); mb.translate(a[0], a[1], a[2]); mb.matrix(MT.makeRotationFromQuaternion(QT));
  mb.cylinder(0, 0, 0, r0, len, r0 > 0.08 ? 8 : r0 > 0.035 ? 6 : r0 > 0.016 ? 4 : 3, tex, { rTop: r1, caps: false, color });
  mb.pop();
}
interface TreeSpec { tex: string; col: number; ang: number; kids: number; lenK: number; up: number; droop: number; wob: number; seed: number }
function branch(mb: MB, S: TreeSpec, p: V3, d: V3, len: number, r: number, lvl: number, sd: number, tips: Tip[], depth = 0) {
  const h = (k: number) => hashf(sd, k, S.seed) - 0.5;
  const sag = S.droop * depth * 0.25;
  const d1 = vn([d[0] + h(1) * S.wob, d[1] + S.up * 0.4 - sag * 0.5, d[2] + h(2) * S.wob]);
  const m: V3 = [p[0] + d1[0] * len * 0.5, p[1] + d1[1] * len * 0.5, p[2] + d1[2] * len * 0.5];
  const d2 = vn([d1[0] + h(3) * S.wob, d1[1] + S.up * 0.4 - sag, d1[2] + h(4) * S.wob]);
  const q: V3 = [m[0] + d2[0] * len * 0.5, m[1] + d2[1] * len * 0.5, m[2] + d2[2] * len * 0.5];
  const rm = r * 0.86, r1 = r * 0.7;
  limb(mb, p, m, r, rm, S.tex, S.col); limb(mb, m, q, rm, r1, S.tex, S.col);
  if (r > 0.04) mb.sphere(m[0], m[1], m[2], rm * 1.03, 6, 4, S.tex, { color: S.col });
  if (lvl <= 0) { tips.push({ p: q, d: d2, r: r1 }); return; }
  const n = S.kids + (hashf(sd, 5, S.seed + 1) < 0.4 ? 1 : 0), [u, w] = vperp(d2);
  for (let i = 0; i < n; i++) {
    const az = (i / n) * Math.PI * 2 + hashf(sd, 6 + i, S.seed + 2) * 1.6;
    const ang = i === 0 ? S.ang * 0.3 : S.ang * (0.8 + hashf(sd, 12 + i, S.seed + 3) * 0.5);
    const ca = Math.cos(ang), sa = Math.sin(ang), cz = Math.cos(az), sz = Math.sin(az);
    const cd = vn([d2[0] * ca + (u[0] * cz + w[0] * sz) * sa, d2[1] * ca + (u[1] * cz + w[1] * sz) * sa, d2[2] * ca + (u[2] * cz + w[2] * sz) * sa]);
    const t = i === 0 ? 1 : 0.35 + hashf(sd, 18 + i, S.seed + 4) * 0.55;
    const at: V3 = t >= 1 ? q : [m[0] + (q[0] - m[0]) * t, m[1] + (q[1] - m[1]) * t, m[2] + (q[2] - m[2]) * t];
    branch(mb, S, at, cd, len * S.lenK * (0.85 + hashf(sd, 24 + i, S.seed + 5) * 0.3), i === 0 ? r1 : r1 * 0.78, lvl - 1, (sd * 31 + i * 7 + 3) % 99991, tips, depth + 1);
  }
}
interface CardOpt { n: number; size: number; spread: number; tilt: number; up: number; sway: number; seed: number; color?: number; keep?: number; dark?: number }
/** clusters of cut-out cards round each twig end, lit as part of the crown's rounded surface */
function leafCards(mb: MB, tips: Tip[], texs: string[], o: CardOpt) {
  const C: V3 = [0, 0, 0]; let R = 0.1;
  for (const t of tips) { C[0] += t.p[0] / tips.length; C[1] += t.p[1] / tips.length; C[2] += t.p[2] / tips.length; }
  for (const t of tips) R = Math.max(R, Math.hypot(t.p[0] - C[0], t.p[1] - C[1], t.p[2] - C[2]));
  const UVQ = [[0, 1], [1, 1], [1, 0], [0, 0]], base = o.color ?? 0xffffff;
  tips.forEach((t, ti) => {
    if (o.keep !== undefined && hashf(ti, 1, o.seed) > o.keep) return;
    for (let k = 0; k < o.n; k++) {
      const hs = (j: number) => hashf(ti * 17 + k, j, o.seed);
      const c: V3 = [t.p[0] + t.d[0] * o.spread * 0.5 + (hs(1) - 0.5) * o.spread * 2, t.p[1] + (hs(2) - 0.35) * o.spread * 1.1, t.p[2] + t.d[2] * o.spread * 0.5 + (hs(3) - 0.5) * o.spread * 2];
      const out = vn([c[0] - C[0], (c[1] - C[1]) * 0.7, c[2] - C[2]]);
      const nrm = vn([out[0] * 0.6 + (hs(4) - 0.5) * o.tilt, o.up, out[2] * 0.6 + (hs(5) - 0.5) * o.tilt]);
      const [u0, w0] = vperp(nrm), rot = hs(6) * Math.PI * 2, cs = Math.cos(rot), sn = Math.sin(rot);
      const u: V3 = [u0[0] * cs + w0[0] * sn, u0[1] * cs + w0[1] * sn, u0[2] * cs + w0[2] * sn], w: V3 = [w0[0] * cs - u0[0] * sn, w0[1] * cs - u0[1] * sn, w0[2] * cs - u0[2] * sn];
      const sz = o.size * (0.75 + hs(7) * 0.5) * 0.5;
      const P = (a: number, b: number) => [c[0] + (u[0] * a + w[0] * b) * sz, c[1] + (u[1] * a + w[1] * b) * sz, c[2] + (u[2] * a + w[2] * b) * sz];
      const lit = vn([out[0] * 0.75, out[1] * 0.75 + 0.45, out[2] * 0.75]);
      const f = Math.min(1, Math.hypot(c[0] - C[0], c[1] - C[1], c[2] - C[2]) / R);
      const col = mixHex(base, 0x000000, (1 - f) * (o.dark ?? 0.35));
      mb.quadRaw([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], UVQ, texs[(ti + k) % texs.length], col, 1, 0, o.sway, lit);
    }
  });
}
/** cut-out cards scattered through an ellipsoid shell (hedges, bamboo sprays, the camphor) */
function leafCloud(mb: MB, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, n: number, size: number, texs: string[], seed: number, o: { sway?: number; color?: number; dark?: number; up?: number } = {}) {
  const tips: Tip[] = [];
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, phi = Math.acos(1 - 2 * t), th = k * 2.39996 + seed, rr = 0.55 + hashf(k, 2, seed) * 0.45;
    const d: V3 = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
    tips.push({ p: [cx + d[0] * rx * rr, cy + d[1] * ry * rr, cz + d[2] * rz * rr], d, r: 0.01 });
  }
  leafCards(mb, tips, texs, { n: 1, size, spread: 0.05, tilt: 1.2, up: o.up ?? 0.5, sway: o.sway ?? 0.4, seed, color: o.color, dark: o.dark });
}
/** a hydrangea mophead: a dome of florets, lighter at the crown, a few florets standing proud round it */
function mophead(mb: MB, x: number, y: number, z: number, r: number, col: number) {
  mb.sphere(x, y, z, r, 9, 6, 'jp_hyd_ball', { color: col, sy: 0.82 });
  mb.sphere(x, y + r * 0.25, z, r * 0.78, 8, 5, 'jp_hyd_ball', { color: mixHex(col, 0xffffff, 0.25), sy: 0.8 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + x * 7; mb.sphere(x + Math.cos(a) * r * 0.85, y + r * 0.1, z + Math.sin(a) * r * 0.85, r * 0.28, 5, 3, 'jp_hyd_ball', { color: mixHex(col, 0xffffff, 0.12) }); }
}
/** a root flare: tapering roots biting into the ground round a trunk foot */
function roots(mb: MB, r0: number, n: number, seed: number, tex: string, col: number) {
  mb.cylinder(0, 0, 0, r0 * 1.25, 0.3, 9, tex, { rTop: r0, caps: false, color: col });
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + seed, L = r0 * (1.7 + hashf(k, 1, seed) * 0.9); limb(mb, [Math.cos(a) * r0 * 0.4, 0.26, Math.sin(a) * r0 * 0.4], [Math.cos(a) * L, -0.02, Math.sin(a) * L], r0 * 0.42, r0 * 0.12, tex, col); }
}
/** a pine's cloud pad: three layers of needle tufts, a ring of needle fans round the rim for its thickness */
function pinePad(mb: MB, c: V3, R: number, H: number, seed: number) {
  const UVQ = [[0, 1], [1, 1], [1, 0], [0, 0]];
  for (let L = 0; L < 3; L++) {
    const y = c[1] + L * H * 0.42, rl = R * (1 - L * 0.3), n = 7 - L * 2;
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2 + seed + L, rr = k === n ? 0 : rl * 0.55, x = c[0] + Math.cos(a) * rr, z = c[2] + Math.sin(a) * rr, s = rl * (0.62 + hashf(k, L, seed) * 0.2);
      const tx = Math.cos(a) * 0.18, tz = Math.sin(a) * 0.18, rot = hashf(k, L + 5, seed) * 6.28, cs = Math.cos(rot) * s, sn = Math.sin(rot) * s;
      const P = (p: number, q: number) => [x + cs * p - sn * q, y + (tx * p + tz * q) * s * 0.3 + (k === n ? 0.03 : -0.02), z + sn * p + cs * q];
      const col = [0x4a5a46, 0x627258, 0x7e8e6c][L];
      mb.quadRaw([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], UVQ, 'jp_pine_tuft', col, 1, 0, 0.25, vn([Math.cos(a) * 0.3 * (k === n ? 0 : 1), 1, Math.sin(a) * 0.3 * (k === n ? 0 : 1)]));
    }
  }
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + seed * 0.5, x = c[0] + Math.cos(a) * R * 0.8, z = c[2] + Math.sin(a) * R * 0.8, w = R * 0.45, hgt = H * 0.75;
    const ox = Math.cos(a), oz = Math.sin(a), px = -oz * w, pz = ox * w;
    const q = [[x - px, c[1] - 0.03, z - pz], [x + px, c[1] - 0.03, z + pz], [x + px + ox * hgt * 0.9, c[1] + hgt * 0.55, z + pz + oz * hgt * 0.9], [x - px + ox * hgt * 0.9, c[1] + hgt * 0.55, z - pz + oz * hgt * 0.9]];
    mb.quadRaw(q, [[0, 0], [1, 0], [1, 1], [0, 1]], 'jp_pine_fan', 0x5a6a52, 1, 0, 0.25, vn([ox, 0.6, oz]));
  }
}
const TREES: [string, string, number, string][] = [
  ['jp_tree_maple', 'Japanese Maple', 4.2, 'A maple gone red to the last leaf. The leaves come down a few at a time, and never seem to land.'],
  ['jp_tree_persimmon', 'Persimmon Tree', 4.6, 'A persimmon heavy with orange fruit that nobody has picked. Leave the last one on the branch for the crows: the house that takes the last one is taken.'],
  ['jp_tree_cherry', 'Cherry Tree', 4.4, 'A cherry in full blossom out of season, petals drifting off it in a wind that is not blowing. They say the blossom is pale because of what is under the roots.'],
  ['jp_tree_pine', 'Black Pine', 4.4, 'A black pine trained for a century into clouds of needles on crooked arms, propped on a crutch of bamboo.'],
];
for (const [key, name, H, desc] of TREES) {
  defObj({
    key, name, w: 1, d: 1, height: H, block: 'solid', foliage: true, tall: true, sound: 'wood', flammable: 0.5, hp: 3000,
    tags: [...T, 'tree', 'nature'], variant: STATE_V, desc,
    model: (mb, s) => {
      const v = s.v ?? 0, sd = 37600 + v * 17 + key.length * 5;
      mb.push(); mb.rotateY(v * 0.9);
      if (key === 'jp_tree_pine') {
        // a trunk that twists as it climbs, arms trained out nearly level from it, kinked and dipping, each
        // ending in a layered pad of needles over a fan of bare twigs; a bamboo crutch under the longest arm
        const BK = 'jp_bark_dark', BC = 0x8a7a70;
        roots(mb, 0.18, 5, sd, BK, BC);
        const tr: V3[] = [[0, 0.25, 0], [0.28, 0.9, 0.12], [0.02, 1.6, 0.24], [0.36, 2.35, 0.05], [0.12, 3.05, -0.14], [0.38, 3.7, 0.0]];
        for (let i = 0; i < tr.length - 1; i++) { const r0 = 0.17 - i * 0.022, r1 = 0.17 - (i + 1) * 0.022; limb(mb, tr[i], tr[i + 1], r0, r1, BK, BC); mb.sphere(tr[i + 1][0], tr[i + 1][1], tr[i + 1][2], r1 * 1.05, 7, 4, BK, { color: BC }); }
        // plates of bark and a scar where an arm was taken off
        for (let k = 0; k < 6; k++) { const i = 1 + (k % 4), p = tr[i], a = k * 2.1; mb.sphere(p[0] + Math.cos(a) * 0.12, p[1] - 0.2, p[2] + Math.sin(a) * 0.12, 0.05, 5, 3, BK, { color: 0x6a5a50, sy: 1.6 }); }
        const arms: [number, V3, V3, number][] = [[1, [1.0, 1.25, 0.55], [1.65, 1.62, 0.6], 0.78], [2, [-0.7, 1.95, -0.2], [-1.15, 2.2, -0.6], 0.7], [3, [0.95, 2.55, -0.55], [1.25, 2.85, -0.95], 0.6], [3, [-0.4, 2.7, 0.55], [-0.75, 3.0, 0.95], 0.55], [4, [-0.2, 3.4, -0.5], [-0.55, 3.5, -0.85], 0.5]];
        const pads: [V3, number][] = [];
        arms.forEach(([i, m, e, R], j) => {
          const st = tr[i];
          limb(mb, st, m, 0.075, 0.055, BK, BC); mb.sphere(m[0], m[1], m[2], 0.057, 6, 4, BK, { color: BC }); limb(mb, m, e, 0.055, 0.035, BK, BC);
          // a fan of twigs under the pad
          for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + j; limb(mb, e, [e[0] + Math.cos(a) * R * 0.6, e[1] + 0.06, e[2] + Math.sin(a) * R * 0.6], 0.02, 0.008, BK, BC); }
          pads.push([[e[0], e[1] + 0.05, e[2]], R]);
          if (j < 3) { const mm: V3 = [(st[0] + m[0]) / 2, (st[1] + m[1]) / 2 + 0.05, (st[2] + m[2]) / 2]; pads.push([[mm[0], mm[1] + 0.12, mm[2]], R * 0.45]); }
        });
        pads.push([[0.4, 3.78, 0.0], 0.62]);
        pads.forEach(([c, R], j) => pinePad(mb, c, R, 0.12 + R * 0.1, sd + j * 3));
        rod(mb, 1.62, 0, 0.6, 1.64, 1.55, 0.6, 0.028, 6, 'jp_straw', { color: 0xc8b888 });
        rod(mb, 1.45, 1.55, 0.6, 1.82, 1.55, 0.6, 0.022, 5, 'jp_straw', { color: 0xc8b888 });
        torus(mb, 1.64, 1.5, 0.6, 0.04, 0.012, 8, 3, 'jp_straw');
        pineNeedles(mb, 0, 0.006, 0, 1.6, 70, sd + 3);
      } else {
        const cherry = key === 'jp_tree_cherry', persim = key === 'jp_tree_persimmon';
        const BK = cherry ? 'jp_bark_cherry' : 'jp_bark_dark', BC = cherry ? 0xffffff : persim ? 0x7a6e66 : 0xa8968a;
        roots(mb, persim ? 0.17 : 0.15, 5, sd, BK, BC);
        // the shape of each: the cherry wide and spreading, the persimmon tall and upright, the maple in layered tiers
        const S: TreeSpec = cherry ? { tex: BK, col: BC, ang: 0.8, kids: 2, lenK: 0.68, up: 0.02, droop: 0.45, wob: 0.35, seed: sd }
          : persim ? { tex: BK, col: BC, ang: 0.6, kids: 2, lenK: 0.72, up: 0.32, droop: 0.12, wob: 0.4, seed: sd }
            : { tex: BK, col: BC, ang: 0.95, kids: 2, lenK: 0.7, up: 0.1, droop: 0.3, wob: 0.3, seed: sd };
        const tips: Tip[] = [];
        const lean: V3 = vn([(cherry ? 0.22 : 0.08) + (v % 3) * 0.04, 1, 0.03]);
        // the trunk to the first fork, then the scaffold limbs
        const fork: V3 = [lean[0] * 1.5, 1.5, lean[2] * 1.5];
        limb(mb, [0, 0.25, 0], [lean[0] * 0.7, 0.85, 0], persim ? 0.17 : 0.15, 0.135, BK, BC);
        limb(mb, [lean[0] * 0.7, 0.85, 0], fork, 0.135, 0.12, BK, BC);
        mb.sphere(fork[0], fork[1], fork[2], 0.125, 7, 5, BK, { color: BC });
        const NS = cherry ? 4 : 3;
        for (let i = 0; i < NS; i++) {
          const az = (i / NS) * Math.PI * 2 + v * 0.7, ang = cherry ? 0.85 : persim ? 0.45 : 0.75;
          const d = vn([Math.cos(az) * Math.sin(ang), Math.cos(ang), Math.sin(az) * Math.sin(ang)]);
          branch(mb, S, fork, d, cherry ? 1.0 : persim ? 1.0 : 0.95, 0.085, 3, sd + i * 101, tips);
        }
        if (cherry) {
          leafCards(mb, tips, ['jp_spray_cherry', 'jp_spray_cherry_b'], { n: 8, size: 0.5, spread: 0.32, tilt: 1.0, up: 0.8, sway: 0.5, seed: sd, dark: 0.3, color: 0xf4ecf0 });
          // petals on the air under the crown, and a pale drift of them on the ground
          for (let k = 0; k < 18; k++) { const t = tips[(k * 5) % tips.length], y = 0.4 + hashf(k, 2, sd) * Math.max(0.5, t.p[1] - 0.8); mb.push(); mb.translate(t.p[0] * 0.8 + (hashf(k, 3, sd) - 0.5) * 0.8, y, t.p[2] * 0.8 + (hashf(k, 4, sd) - 0.5) * 0.8); mb.rotateX(hashf(k, 5, sd) * 3); mb.rotateZ(hashf(k, 6, sd) * 3); leaf(mb, 'petal', 0.036, sd + k, { sway: 1, lod: 0 }); mb.pop(); }
          scatterLeaves(mb, ['petal'], 60, 0, 0.006, 0, 0.1, 1.9, [0.03, 0.04], sd + 50, { lod: 0, tilt: 0.3 });
          // drifts of petals heaped where the wind left them
          for (let k = 0; k < 6; k++) { const a = hashf(k, 9, sd) * 6.28, r = 0.4 + hashf(k, 10, sd) * 1.3; scatterLeaves(mb, ['petal'], 14, Math.cos(a) * r, 0.006, Math.sin(a) * r, 0, 0.12, [0.03, 0.038], sd + 90 + k * 17, { lod: 0, tilt: 0.5, heap: 0.004 }); }
        } else if (persim) {
          // late in the year: few leaves left, the fruit hanging on bare twigs, two fallen and split on the ground
          // round 37c: the last leaves are real ones, a few to a twig, hanging, curled and going brown
          tips.forEach((t, k) => {
            if (hashf(k, 7, sd) > 0.62) return;
            const nL = 2 + Math.floor(hashf(k, 8, sd) * 3);
            for (let j = 0; j < nL; j++) {
              const q = k * 7 + j;
              mb.push(); mb.translate(t.p[0] + (hashf(q, 1, sd) - 0.5) * 0.16, t.p[1] - 0.03 + (hashf(q, 2, sd) - 0.5) * 0.12, t.p[2] + (hashf(q, 3, sd) - 0.5) * 0.16);
              mb.rotateY(hashf(q, 4, sd) * 6.28); mb.rotateX(0.5 + hashf(q, 5, sd) * 1.0);
              leaf(mb, j % 3 === 2 ? 'dry' : 'persim', 0.12 + hashf(q, 6, sd) * 0.05, sd + q, { sway: 0.6, lod: 0 });
              mb.pop();
            }
          });
          tips.forEach((t, k) => {
            if (hashf(k, 3, sd) > 0.72) return;
            const fx = t.p[0] + t.d[0] * 0.04, fz = t.p[2] + t.d[2] * 0.04, fy = t.p[1] - 0.13;
            limb(mb, t.p, [fx, fy + 0.07, fz], 0.008, 0.006, BK, BC);
            mb.sphere(fx, fy, fz, 0.075, 8, 5, 'plastic_yellow', { color: k % 4 ? 0xf0781a : 0xe0501a, sy: 0.85 });
            mb.sphere(fx - 0.025, fy + 0.02, fz + 0.03, 0.02, 4, 3, 'plastic_white', { color: 0xffd8a0, emissive: 0.1 });
            // the calyx: four stiff green-brown sepals curling up off the shoulder of the fruit
            for (let r = 0; r < 4; r++) { mb.push(); mb.translate(fx, fy + 0.058, fz); mb.rotateY(r * Math.PI / 2 + k); mb.rotateX(-0.35); mb.translate(0, 0, 0.024); leaf(mb, 'green', 0.05, sd + k * 4 + r, { lod: 0, tint: 0x5a5a1a }); mb.pop(); }
            mb.cylinder(fx, fy + 0.058, fz, 0.008, 0.016, 6, BK, { color: 0x4a3a28 });
          });
          for (let k = 0; k < 2; k++) { const a = hashf(k, 11, sd) * 6.28, r = 0.6 + k * 0.5; mb.sphere(Math.cos(a) * r, 0.03, Math.sin(a) * r, 0.07, 7, 4, 'plastic_yellow', { color: 0xd8501a, sy: 0.55 }); leafAt(mb, 'persim', Math.cos(a) * r + 0.07, 0.006, Math.sin(a) * r, 0.14, a, sd + 30 + k); }
          scatterLeaves(mb, ['persim', 'persim', 'dry'], 18, 0, 0.006, 0, 0.3, 1.7, [0.12, 0.16], sd + 40);
        } else {
          leafCards(mb, tips, v % 2 ? ['jp_spray_maple_b', 'jp_spray_maple'] : ['jp_spray_maple', 'jp_spray_maple_b'], { n: 5, size: 0.46, spread: 0.26, tilt: 0.55, up: 1.3, sway: 0.5, seed: sd, dark: 0.32 });
          scatterLeaves(mb, ['maple', 'maple', 'maple_y'], 34, 0, 0.006, 0, 0.3, 1.9, [0.09, 0.12], sd + 40);
        }
      }
      mb.pop();
    },
  });
}
defObj({
  key: 'jp_tree_sacred', name: 'The Old Camphor', w: 2, d: 2, height: 7.5, block: 'solid', foliage: true, tall: true, sound: 'wood', hp: 99999,
  tags: [...T, 'tree', 'nature', 'shrine'],
  desc: 'A camphor tree a thousand years old, its trunk girdled with a straw rope and paper streamers to mark a god living in it. Its branches reach over the road. Something up in them creaks like a well rope.',
  model: (mb) => {
    // a buttressed trunk, two people round: ridged flutes, burls and a hollow, then limbs out over the road (south)
    mb.cylinder(0, 0, 0, 0.68, 0.5, 14, 'jp_bark_dark', { rTop: 0.6, caps: false, color: 0x8a7a6a });
    mb.cylinder(0, 0.45, 0, 0.6, 2.2, 14, 'jp_bark_dark', { rTop: 0.48, caps: false, color: 0x8a7a6a });
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2 + 0.2, L = 0.95 + hashf(k, 1, 37660) * 0.3;
      limbs(mb, [[Math.cos(a) * 0.42, 0.85, Math.sin(a) * 0.42], [Math.cos(a) * 0.72, 0.24, Math.sin(a) * 0.72], [Math.cos(a) * L, -0.04, Math.sin(a) * L]], 0.2, 0.09, 'jp_bark_dark', 0x7a6a5a);
      rod(mb, Math.cos(a + 0.35) * 0.56, 0.3, Math.sin(a + 0.35) * 0.56, Math.cos(a + 0.35) * 0.47, 2.5, Math.sin(a + 0.35) * 0.47, 0.06, 5, 'jp_bark_dark', { color: 0x6a5a4a });
    }
    for (const [x, y, z, r] of [[0.45, 1.9, 0.35, 0.2], [-0.5, 1.2, -0.3, 0.24], [0.2, 2.4, -0.48, 0.16]] as const) mb.sphere(x, y, z, r, 7, 5, 'jp_bark_dark', { color: 0x7a6a58 });
    mb.box(0.0, 0.5, 0.56, 0.28, 0.5, 0.08, 'q_void', { color: 0x140c08, bevel: false });
    limbs(mb, [[0, 2.5, 0], [0.15, 3.4, 0.05], [0.3, 4.3, 0.1]], 0.46, 0.36, 'jp_bark_dark', 0x8a7a6a);
    const arms: [V3, V3][] = [[[0.1, 3.3, 0], [1.6, 4.4, 2.2]], [[0.1, 3.5, 0], [-1.8, 4.6, 1.4]], [[0.2, 3.8, 0], [2.0, 5.0, -0.8]], [[0.1, 4.0, 0], [-1.2, 5.6, -1.2]], [[1.6, 4.4, 2.2], [1.9, 4.4, 3.4]]];
    for (const [a, b] of arms) limbs(mb, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.25, (a[2] + b[2]) / 2], b], 0.2, 0.12, 'jp_bark_dark', 0x8a7a6a);
    const crowns: [number, number, number, number, number][] = [[0.2, 5.0, 0.2, 1.9, 1.15], [1.7, 4.8, 2.5, 1.45, 0.9], [-1.8, 5.0, 1.3, 1.35, 0.9], [2.0, 5.4, -0.8, 1.25, 0.85], [-1.2, 5.9, -1.2, 1.3, 0.9], [0.4, 6.5, 0.4, 1.4, 0.8], [1.1, 4.4, 3.4, 1.0, 0.65]];
    // each crown a deep cloud of glossy leaf sprays over darker sprays inside it, twigs reaching into it
    crowns.forEach(([x, y, z, r, h], i) => {
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + i; limb(mb, [x, y - h * 0.4, z], [x + Math.cos(a) * r * 0.8, y + (hashf(k, i, 37671) - 0.3) * h, z + Math.sin(a) * r * 0.8], 0.05, 0.015, 'jp_bark_dark', 0x7a6a5a); }
      leafCloud(mb, x, y, z, r * 0.55, h * 0.55, r * 0.5, Math.round(10 + r * 8), 0.7, ['jp_spray_camphor'], 37672 + i * 7, { color: 0x8a9a80, dark: 0.2, sway: 0.25 });
      leafCloud(mb, x, y, z, r, h, r * 0.9, Math.round(34 + r * 26), 0.68, ['jp_spray_camphor', 'jp_leaf_camphor'], 37670 + i * 7, { dark: 0.3, sway: 0.3 });
    });
    // the shimenawa: a twisted straw rope with tassels, and its zigzag paper shide
    torus(mb, 0, 1.62, 0, 0.66, 0.075, 18, 5, 'jp_straw');
    torus(mb, 0, 1.55, 0, 0.67, 0.05, 18, 4, 'jp_straw', { color: 0xd8c890 });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + 0.3;
      mb.push(); mb.translate(Math.cos(a) * 0.73, 1.16, Math.sin(a) * 0.73); mb.rotateY(-a + Math.PI / 2); mb.box(0, 0, 0, 0.12, 0.36, 0.005, 'jp_shide', { fit: true, sway: 0.5 }); mb.pop();
      const b = a + 0.5; mb.cylinder(Math.cos(b) * 0.72, 1.3, Math.sin(b) * 0.72, 0.025, 0.24, 5, 'jp_straw', { rTop: 0.012, sway: 0.4 });
    }
    // an old well-bucket rope still hanging from the road branch
    rod(mb, 1.85, 4.4, 3.2, 1.85, 2.9, 3.2, 0.012, 3, 'jp_straw');
    litter(mb, 'camphor', 16, 1.8, 37690);
  },
});
defObj({
  key: 'jp_bamboo', name: 'Bamboo', w: 1, d: 1, height: 6.0, block: 'solid', foliage: true, tall: true, sound: 'wood', variant: STATE_V,
  tags: [...T, 'plant', 'nature'],
  desc: 'A clump of tall bamboo, creaking against itself. Inside the grove it is always a little darker and a little greener.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (let k = 0; k < 6; k++) {
      const a = k * 2.3 + v, r = 0.1 + (k % 3) * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 4.4 + ((k * 7 + v) % 5) * 0.3, tx = x * 2.2 + 0.08, tz = z * 2.2;
      const rr = 0.05 - (k % 3) * 0.008;
      // the culm in jointed segments with a swollen node ring at each joint
      const segs = 7;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        rod(mb, x + (tx - x) * t0, h * t0, z + (tz - z) * t0, x + (tx - x) * t1, h * t1, z + (tz - z) * t1, rr * (1 - t0 * 0.35), 6, 'jp_bamboo', { color: k % 2 ? 0xb8c48c : 0xc8d49a, sway: t0 * 0.4 });
        if (i) torus(mb, x + (tx - x) * t0, h * t0, z + (tz - z) * t0, rr * (1 - t0 * 0.35) + 0.004, 0.008, 8, 3, 'jp_bamboo', { color: 0xc8d890, sway: t0 * 0.4 });
      }
      // a papery sheath at the foot, branchlets up the top third, then leaf sprays
      mb.cylinder(x, 0, z, rr * 1.25, 0.32, 6, 'jp_straw', { rTop: rr * 1.05, caps: false, color: 0xb8a070 });
      for (let j = 0; j < 4; j++) { const t = 0.55 + j * 0.11, b = a + j * 1.9, px = x + (tx - x) * t, pz = z + (tz - z) * t; rod(mb, px, h * t, pz, px + Math.cos(b) * 0.45, h * t + 0.3, pz + Math.sin(b) * 0.45, 0.008, 3, 'jp_bamboo', { sway: 0.6 }); }
      leafCloud(mb, tx * 0.95, h - 0.95, tz * 0.95, 0.55, 1.0, 0.55, 18, 0.5, ['jp_bamboo_leaf'], 37700 + k * 9 + v, { sway: 0.9, up: 0.3, dark: 0.25 });
    }
    litter(mb, 'bamboo', 10, 0.7, 37720 + v);
  },
});
defObj({
  key: 'jp_hydrangea', name: 'Hydrangea', w: 1, d: 1, height: 1.1, block: 'low', foliage: true, sound: 'fabric', variant: STATE_V,
  tags: [...T, 'plant', 'nature', 'flower'],
  desc: 'A hydrangea bush in heavy blue and violet heads. Its colour depends on what is in the soil.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // woody stems fanning out of the ground, leaves in pairs up them and round the outside, and the mopheads:
    // big domes of four-petalled florets in blue, violet and rose, heavier at the top so they lean
    for (let k = 0; k < 9; k++) { const a = k * 0.73 + v, r = 0.3 + (k % 3) * 0.06, h = 0.5 + (k % 4) * 0.08; limb(mb, [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], [Math.cos(a) * r * 0.5, h * 0.55, Math.sin(a) * r * 0.5], 0.016, 0.012, 'q_bark', 0x8a7a5a); limb(mb, [Math.cos(a) * r * 0.5, h * 0.55, Math.sin(a) * r * 0.5], [Math.cos(a) * r, h, Math.sin(a) * r], 0.012, 0.008, 'q_bark', 0x7a8a4a); }
    leafCloud(mb, 0, 0.42, 0, 0.44, 0.32, 0.4, 34, 0.32, ['jp_hyd_leaf'], 37730 + v, { up: 0.7, dark: 0.4, sway: 0.35 });
    leafCloud(mb, 0, 0.3, 0, 0.3, 0.2, 0.28, 10, 0.3, ['jp_hyd_leaf'], 37735 + v, { up: 0.5, dark: 0.5, color: 0xb0c0a0 });
    const cols = [0x7a9ae8, 0xa87ae0, 0x8ab0f0, 0xd88ac8];
    for (let k = 0; k < 9; k++) {
      const a = k * 2.39996 + v, e = 0.3 + hashf(k, 1, 37740 + v) * 0.9;
      mophead(mb, Math.cos(a) * Math.cos(e) * 0.42, 0.46 + Math.sin(e) * 0.34, Math.sin(a) * Math.cos(e) * 0.38, 0.1 + hashf(k, 2, 37740 + v) * 0.03, cols[(k + v) % 4]);
    }
  },
});
defObj({
  key: 'jp_higanbana', name: 'Spider Lilies', w: 1, d: 1, height: 0.55, block: 'none', foliage: true, sound: 'fabric', noShadow: true, variant: STATE_V,
  tags: [...T, 'plant', 'nature', 'flower'],
  desc: 'Red spider lilies, the flowers of the equinox and of graves. No leaves, just the stalk and the red. They grow where the dead are.',
  model: (mb, s) => {
    // each a bare green stalk and an umbel of curled red florets with long upswept stamens (src/content/furniture/zm_kisaragi_kit.ts)
    for (let k = 0; k < 6; k++) { const a = k * 2.2 + (s.v ?? 0), r = 0.08 + (k % 3) * 0.12; spiderLily(mb, Math.cos(a) * r, 0, Math.sin(a) * r, 0.42 + (k % 2) * 0.08, 37960 + k + (s.v ?? 0) * 11, { sway: 0.7 }); }
  },
});
defObj({
  key: 'jp_reeds', name: 'Reeds', w: 1, d: 1, height: 1.4, block: 'none', foliage: true, sound: 'fabric', noShadow: true, variant: STATE_V,
  tags: [...T, 'plant', 'nature'],
  desc: 'Reeds and bulrushes at the water\'s edge. They move against the wind.',
  model: (mb, s) => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + (s.v ?? 0); reeds(mb, Math.cos(a) * 0.2, -0.1, Math.sin(a) * 0.2, 1.35 + (k % 2) * 0.2, 37980 + k + (s.v ?? 0) * 7, { n: 10, heads: 1 + (k % 2) }); } },
});
defObj({
  key: 'jp_lilypads', name: 'Lily Pads', w: 1, d: 1, height: 0.05, block: 'none', sound: 'fabric', noShadow: true, variant: STATE_V,
  tags: [...T, 'plant', 'nature', 'water'],
  desc: 'Lily pads on the pond, overlapping, one flower open. Under them the water is very deep, and something is holding the stems.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    mb.translate((hashf(v, 1, 37618) - 0.5) * 0.5, 0, (hashf(v, 2, 37618) - 0.5) * 0.5);
    // a cluster of notched round pads lying flat on the water, overlapping (each a hair higher than the last);
    // a few curl up at the rim and show their red underside. Built flat: nothing here is tilted.
    const n = 3 + (v % 3);
    for (let k = 0; k < n; k++) {
      const a = hashf(k, 1, 37620 + v) * Math.PI * 2, rr = k === 0 ? 0 : 0.22 + hashf(k, 2, 37620 + v) * 0.2;
      const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, R = 0.2 + hashf(k, 3, 37620 + v) * 0.2, y = -0.036 + k * 0.0025;
      const notch = hashf(k, 4, 37620 + v) * Math.PI * 2, N = 16, gap = 0.32;
      const green = [0xffffff, 0xd8f0c8, 0xf0fff0, 0xc8e0b0, 0xe8f8d0][(k + v) % 5];
      const pts: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const t = notch + gap / 2 + (i / N) * (Math.PI * 2 - gap);
        const wob = 1 + (hashf(i, k, 37630 + v) - 0.5) * 0.06;
        pts.push([cx + Math.cos(t) * R * wob, cz + Math.sin(t) * R * wob]);
      }
      // the fan runs from the stem point out to the rim: the notch is the open wedge
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const uv = (x: number, z: number) => [0.5 + (x - cx) / (2 * R), 0.5 - (z - cz) / (2 * R)];
        mb.triRaw([[cx, y, cz], [bx, y, bz], [ax, y, az]], [uv(cx, cz), uv(bx, bz), uv(ax, az)], 'jp_lilypad', green, 1, 0);
      }
      // a curled rim on some: a short band of the edge turned up, the wine-red underside showing
      if ((k + v) % 3 === 1) {
        for (let i = 2; i < 8; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
          const ux = (ax - cx) / R, uz = (az - cz) / R, wx = (bx - cx) / R, wz = (bz - cz) / R, up = 0.025, out = 0.012;
          const q = [[ax, y, az], [bx, y, bz], [bx + wx * out, y + up, bz + wz * out], [ax + ux * out, y + up, az + uz * out]];
          mb.quadRaw(q, [[0, 0], [1, 0], [1, 1], [0, 1]], 'jp_lily_petal', 0x9a2a3a, 0.9, 0);
          mb.quadRaw([q[3], q[2], q[1], q[0]], [[0, 1], [1, 1], [1, 0], [0, 0]], 'jp_lilypad', 0xa8c890, 1, 0);
        }
      }
    }
    // the flower: a water lily open on the pads (pink or white), two rings of pointed petals round a gold heart;
    // on others a closed bud on a short stem
    if (v % 2 === 0) {
      mb.push(); mb.scale(1.7, 1.7, 1.7);
      const fx = 0.04, fz = -0.03, fy = -0.012, white = v % 4 === 2;
      for (const [ring, tilt, L, off] of [[0, 0.35, 0.09, 0], [1, 0.75, 0.075, 0.4], [2, 1.1, 0.055, 0.15]] as const) {
        const N = ring === 2 ? 6 : 9;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2 + off;
          mb.push(); mb.translate(fx, fy + ring * 0.008, fz); mb.rotateY(-a); mb.rotateZ(tilt);
          mb.triRaw([[0, 0, -0.02], [L, 0, 0], [0, 0, 0.02]], [[0, 0], [0.5, 1], [1, 0]], 'jp_lily_petal', white ? 0xfffaf4 : 0xffffff, 1, 0.08);
          mb.triRaw([[0, 0, 0.02], [L, 0, 0], [0, 0, -0.02]], [[1, 0], [0.5, 1], [0, 0]], 'jp_lily_petal', white ? 0xf0ece4 : 0xf0d8e0, 0.85, 0);
          mb.pop();
        }
      }
      mb.cylinder(fx, fy, fz, 0.022, 0.022, 10, 'plastic_white', { color: 0xf0c030, emissive: 0.15 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; rod(mb, fx + Math.cos(a) * 0.012, fy + 0.02, fz + Math.sin(a) * 0.012, fx + Math.cos(a) * 0.02, fy + 0.038, fz + Math.sin(a) * 0.02, 0.003, 3, 'plastic_white', { color: 0xf8d040 }); }
      mb.pop();
    } else {
      const bx = -0.1, bz = 0.08;
      rod(mb, bx, -0.04, bz, bx + 0.02, 0.12, bz, 0.007, 5, 'jp_lilypad', { color: 0x6a9a4a });
      mb.push(); mb.translate(bx + 0.02, 0.12, bz); mb.scale(0.75, 1.3, 0.75); mb.sphere(0, 0.03, 0, 0.035, 10, 6, 'jp_lily_petal', { color: 0xffffff }); mb.pop();
    }
  },
});
defObj({
  key: 'jp_pond_edge', name: 'Pond Edge', w: 1, d: 1, height: 0.6, block: 'none', sound: 'ceramic', variant: (s) => `${s.v ?? 0}_${s.e ?? 0}`,
  tags: [...T, 'rock', 'nature', 'water'],
  desc: 'Rounded stones set along the edge of the pond, green at the water line. They were set by hand, a long time ago.',
  model: (mb, s) => {
    const v = (s.v as number) ?? 0, e = (s.e as number) ?? 0, sd = 38100 + v * 11;
    // set along each side that meets the bank: big rounded stones bedded from the pond floor up past the bank,
    // moss on their crowns and green slime at the water line, smaller stones and a fern between them
    const sides: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    sides.forEach(([dx, dz], i) => {
      if (!(e & (1 << i))) return;
      const n = 3 + ((v + i) % 2);
      for (let k = 0; k < n; k++) {
        const t = -0.42 + (k + 0.5) * (0.84 / n) + (hashf(k, i, sd) - 0.5) * 0.08, off = 0.36 + hashf(k, i + 4, sd) * 0.1;
        const x = dx ? dx * off : t, z = dz ? dz * off : t, r = 0.17 + hashf(k, i + 8, sd) * 0.08, h = 0.42 + hashf(k, i + 12, sd) * 0.2;
        rockBlob(mb, x, 0, z, r, h, r * 0.85, sd + i * 17 + k, 'jp_granite', 8, 5, { flat: 0.3, jit: 0.18, color: [0xc0b8a8, 0xb0a898, 0xa8a49a][(k + v) % 3] });
        rockBlob(mb, x, h * 0.62, z, r * 0.8, h * 0.4, r * 0.7, sd + i * 17 + k + 50, 'jp_granite_moss', 7, 3, { flat: 0.5, color: 0xa8c080 });
        mb.cylinder(x, 0.24, z, r * 1.02, 0.05, 9, 'jp_moss', { color: 0x6a8a4a, caps: false });
        if (k < n - 1) rockBlob(mb, x + (dz ? r * 0.9 : 0) - dx * 0.1, 0, z + (dx ? r * 0.9 : 0) - dz * 0.1, 0.08, 0.2, 0.07, sd + i * 17 + k + 90, 'jp_granite', 5, 3, { color: 0x9a968a });
      }
      // a cushion of moss and a few pebbles tucked into the gap behind the stones, on the bank side
      if ((v + i) % 2 === 0) {
        const mx = dx * 0.46 + (dz ? 0.12 : 0), mz = dz * 0.46 + (dx ? 0.12 : 0);
        rockBlob(mb, mx, 0.28, mz, 0.13, 0.07, 0.1, sd + i * 31, 'jp_moss', 7, 3, { flat: 0.6, color: 0x7a9a52 });
        for (let q = 0; q < 3; q++) rockBlob(mb, mx + (hashf(q, i, sd + 5) - 0.5) * 0.2, 0.3, mz + (hashf(q, i, sd + 6) - 0.5) * 0.2, 0.03, 0.025, 0.03, sd + q + i * 7, 'jp_granite', 5, 2, { color: 0xb8b0a0 });
      }
    });
  },
});
defObj({
  key: 'jp_pond_floor', name: 'Pond Bed', w: 1, d: 1, height: 0.3, block: 'none', sound: 'ceramic', noShadow: true, foliage: true, variant: STATE_V,
  tags: [...T, 'nature', 'water'],
  desc: 'Pebbles and weed on the bottom of the pond, clear through the water. Something has stirred the silt here.',
  model: (mb, s) => {
    const v = (s.v as number) ?? 0, sd = 38200 + v * 7;
    // rounded pebbles in greys and rust bedded in the silt, a clump of waterweed swaying, a sunk leaf
    for (let k = 0; k < 6; k++) {
      const x = (hashf(k, 1, sd) - 0.5) * 0.9, z = (hashf(k, 2, sd) - 0.5) * 0.9, r = 0.02 + hashf(k, 3, sd) * 0.035;
      rockBlob(mb, x, -0.012, z, r, r * 0.55, r * 0.8, sd + k, 'jp_granite', 6, 3, { flat: 0.45, color: [0x9a9a94, 0x7a7a76, 0xa89a88, 0xb8b4aa, 0x6a6c6a][(k + v) % 5] });
    }
    for (let k = 0; k < (v % 3 === 1 ? 0 : 1 + (v % 2)); k++) weed(mb, (hashf(k, 4, sd) - 0.5) * 0.6, 0, (hashf(k, 5, sd) - 0.5) * 0.6, 0.4 + (k % 2) * 0.2, sd + 20 + k, { n: 8, color: 0x4a7a3a, sway: 0.8, spread: 0.2 });
    if (v % 3 === 0) leafAt(mb, 'maple', 0.2, 0.006, -0.2, 0.11, v, sd + 30, { tint: 0x6a5a3a });
  },
});
defObj({
  key: 'jp_rock', name: 'Mossy Rock', w: 1, d: 1, height: 0.7, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'rock', 'nature'],
  desc: 'A garden rock gone green with moss, set where it was set three hundred years ago.',
  model: (mb, s) => {
    const v = s.v ?? 0, h = 0.62 - (v % 3) * 0.12, sd = 37500 + v;
    // weathered granite with a thick moss cap, a split, pebbles and ferns at its foot
    rockBlob(mb, 0, 0, 0, 0.44, h, 0.39, sd, 'jp_granite', 9, 6, { flat: 0.28, jit: 0.22, color: 0xb8b4a8 });
    rockBlob(mb, 0.02, h * 0.5, -0.02, 0.37, h * 0.55, 0.33, sd + 1, 'jp_granite_moss', 8, 4, { flat: 0.55, jit: 0.2, color: 0x9ac078 });
    rockBlob(mb, -0.12, h * 0.82, 0.05, 0.16, h * 0.22, 0.14, sd + 2, 'jp_core_green', 6, 3, { flat: 0.6, color: 0x8ab070 });
    for (let k = 0; k < 4; k++) { const a = k * 1.9 + v, r = 0.42 + (k % 2) * 0.1; rockBlob(mb, Math.cos(a) * r, 0, Math.sin(a) * r, 0.06 + (k % 3) * 0.02, 0.05 + (k % 2) * 0.03, 0.05, sd + 10 + k, 'jp_granite', 5, 3, { color: 0xa8a49a }); }
    for (let k = 0; k < 3; k++) { const a = k * 2.2 + v + 0.6; if (k % 2) weed(mb, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.38, 0.24, sd + 30 + k, { sway: 0.5 }); else fern(mb, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.38, 0.28, sd + 30 + k, { n: 5, sway: 0.5 }); }
    if (v % 2) rockBlob(mb, 0.32, 0, 0.25, 0.18, 0.2, 0.16, 37510 + v, 'jp_granite_moss', 6, 3, { color: 0xb0c090 });
  },
});

// ================================================================ shrine
defObj({
  key: 'jp_torii', name: 'Torii', w: 3, d: 1, height: 4.4, block: 'none', tall: true, sound: 'wood', hp: 99999,
  tags: [...T, 'shrine', 'gate'],
  desc: 'A great vermilion gate, the boundary between the street and the god\'s ground. Bow once before passing through it. Do not walk down the middle; the middle is for the god.',
  model: (mb) => {
    for (const x of [-1.2, 1.2]) { mb.cylinder(x, 0, 0, 0.17, 3.9, 12, 'jp_torii', { rTop: 0.15 }); mb.cylinder(x, 0, 0, 0.21, 0.35, 12, 'jp_lacquer'); mb.cylinder(x, 0.35, 0, 0.19, 0.08, 12, 'jp_lacquer'); }
    mb.box(0, 3.25, 0, 2.9, 0.18, 0.2, 'jp_torii');                         // nuki
    mb.box(0, 3.25, 0, 0.32, 0.6, 0.12, 'jp_lacquer');                       // gakuzuka plaque post
    mb.box(0, 3.9, 0, 3.5, 0.2, 0.32, 'jp_torii');                           // kasagi
    mb.box(0, 4.1, 0, 3.8, 0.16, 0.36, 'jp_lacquer');                        // shimaki, black cap
    for (const s2 of [-1, 1]) { mb.push(); mb.translate(s2 * 1.85, 4.12, 0); mb.rotateZ(s2 * -0.18); mb.box(0, 0, 0, 0.35, 0.16, 0.36, 'jp_lacquer'); mb.pop(); }
    rod(mb, -1.1, 3.0, 0, 1.1, 3.0, 0, 0.07, 7, 'jp_straw');
    for (let k = 0; k < 4; k++) mb.box(-0.75 + k * 0.5, 2.6, 0.08, 0.12, 0.36, 0.005, 'jp_shide', { fit: true, sway: 0.5 });
  },
});
defObj({
  key: 'jp_torii_small', name: 'Small Torii', w: 1, d: 1, height: 2.5, block: 'none', tall: true, sound: 'wood', variant: STATE_V,
  tags: [...T, 'shrine', 'gate'],
  desc: 'One of a tunnel of small vermilion gates up the path, each given by somebody whose prayer was answered. Count them going up. Count them coming down. It is never the same number.',
  model: (mb, s) => {
    const fade = 1 - ((s.v ?? 0) % 3) * 0.08;
    const c = mixHex(0xffffff, 0xc8b8a8, 1 - fade);
    // a small vermilion torii: posts in black-lacquered base sleeves, the nuki tie beam with wedges, the gakuzuka
    // strut, the shimaki and kasagi with up-swept ends, and a donor's plank tied to one post
    for (const x of [-0.46, 0.46]) { mb.cylinder(x, 0, 0, 0.068, 2.3, 10, 'jp_torii', { color: c, rTop: 0.06 }); mb.cylinder(x, 0, 0, 0.085, 0.22, 10, 'jp_lacquer'); mb.cylinder(x, 0.22, 0, 0.09, 0.025, 10, 'jp_lacquer'); }
    mb.box(0, 1.86, 0, 1.18, 0.09, 0.075, 'jp_torii', { color: c, bevel: 0.01 });
    for (const x of [-0.46, 0.46]) mb.box(x + (x > 0 ? 0.08 : -0.08), 1.84, 0, 0.04, 0.12, 0.09, 'jp_lacquer');
    mb.box(0, 1.95, 0, 0.08, 0.28, 0.07, 'jp_torii', { color: c });
    mb.box(0, 2.22, 0, 1.3, 0.1, 0.13, 'jp_torii', { color: c, bevel: 0.01 });
    mb.push(); mb.translate(0, 2.32, 0);
    mb.box(0, 0, 0, 1.24, 0.08, 0.16, 'jp_lacquer', { bevel: 0.01 });
    for (const sx of [-1, 1]) { mb.push(); mb.translate(sx * 0.66, 0.0, 0); mb.rotateZ(sx * 0.18); mb.box(0, 0, 0, 0.2, 0.08, 0.16, 'jp_lacquer', { bevel: 0.01 }); mb.pop(); }
    mb.pop();
    mb.box(0.3, 0.9, 0.07, 0.06, 0.6, 0.004, 'jp_lacquer');
    mb.box(0.535, 0.7, 0.0, 0.004, 0.5, 0.08, 'jp_wood_old', { color: 0xc8b8a0, bevel: false });
    for (const y of [0.78, 1.12]) torus(mb, 0.46, y, 0, 0.075, 0.006, 10, 3, 'jp_straw');
  },
});
defObj({
  key: 'jp_stone_lantern', name: 'Stone Lantern', w: 1, d: 1, height: 1.9, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'shrine', 'lantern', 'light'],
  light: { color: 0xffa860, intensity: 0.95, radius: 4.4, y: 1.15, kind: 'fire', flicker: 0.18, power: false },
  desc: 'A granite tōrō, lichen on its hat, a candle burning in its fire box behind paper. Nobody lights them. They are always lit.',
  model: (mb, s) => {
    const m = (s.v ?? 0) % 2 ? 'jp_granite_moss' : 'jp_granite';
    // a kasuga stone lantern: a hexagonal base with lotus petals, the round pillar with its collar bands, the
    // carved middle platform, the fire box with its paper windows and deer and moon cut-outs, the hexagonal
    // umbrella roof with upturned corners, and the jewel on top; moss in the crevices
    mb.cylinder(0, 0, 0, 0.32, 0.14, 6, m, { rTop: 0.3 });
    mb.cylinder(0, 0.14, 0, 0.24, 0.08, 6, 'jp_granite', { rTop: 0.18 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.52; mb.sphere(Math.cos(a) * 0.18, 0.2, Math.sin(a) * 0.18, 0.05, 6, 4, 'jp_granite', { sy: 0.6, color: 0xa8a49a }); }
    mb.cylinder(0, 0.22, 0, 0.1, 0.62, 10, 'jp_granite', { rTop: 0.09 });
    for (const y of [0.42, 0.5, 0.62]) mb.cylinder(0, y, 0, 0.11, 0.02, 10, 'jp_granite', { color: 0x9a968c });
    mb.cylinder(0, 0.84, 0, 0.14, 0.04, 6, 'jp_granite', { rTop: 0.24 });
    mb.cylinder(0, 0.88, 0, 0.25, 0.08, 6, m, { rTop: 0.22 });
    // the fire box
    mb.cylinder(0, 0.96, 0, 0.19, 0.34, 6, 'jp_granite', { caps: false });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + Math.PI / 6, lit = k === 1 || k === 0;
      mb.push(); mb.translate(Math.cos(a) * 0.168, 0.98, Math.sin(a) * 0.168); mb.rotateY(-a + Math.PI / 2);
      mb.box(0, 0.02, 0, 0.12, 0.24, 0.012, 'jp_shoji', { emissive: lit ? 1.0 : 0.75, color: 0xffd090, bevel: false });
      if (k === 1) { mb.box(0, 0.12, 0.008, 0.07, 0.06, 0.004, 'q_void', { color: 0xffe8a0, emissive: 1.0, bevel: false }); }
      if (k === 3 || k === 0) mb.cylinder(0, 0.14, 0.008, 0.025, 0.004, 10, 'q_void', { color: 0xfff0b0, emissive: 1.0 });
      mb.pop();
    }
    mb.cylinder(0, 1.3, 0, 0.22, 0.03, 6, 'jp_granite');
    // the umbrella roof with upturned warabi corners
    mb.cylinder(0, 1.33, 0, 0.44, 0.08, 6, m, { rTop: 0.36 });
    mb.cylinder(0, 1.41, 0, 0.36, 0.16, 6, m, { rTop: 0.1 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mb.push(); mb.translate(Math.cos(a) * 0.43, 1.39, Math.sin(a) * 0.43); mb.rotateY(-a); mb.rotateZ(0.6); mb.cylinder(0, 0, 0, 0.035, 0.1, 6, 'jp_granite', { rTop: 0.02 }); mb.pop(); }
    mb.cylinder(0, 1.57, 0, 0.08, 0.05, 8, 'jp_granite', { rTop: 0.06 });
    mb.sphere(0, 1.66, 0, 0.075, 8, 6, 'jp_granite', { sy: 1.1 });
    mb.cylinder(0, 1.72, 0, 0.03, 0.08, 6, 'jp_granite', { rTop: 0.004 });
    if (m === 'jp_granite_moss') for (let k = 0; k < 3; k++) rockBlob(mb, Math.cos(k * 2.1) * 0.25, 1.38, Math.sin(k * 2.1) * 0.25, 0.1, 0.05, 0.08, 37910 + k, 'jp_core_green', 5, 2, { flat: 0.6 });
  },
});
defObj({
  key: 'jp_komainu', name: 'Fox Guardian', w: 1, d: 1, height: 1.6, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'shrine', 'statue', 'fox'],
  desc: 'A stone fox on a plinth in a red bib, a key in its mouth (or a jewel: its partner holds the other). The messengers of Inari. Their eyes are wet. Their heads are turned a little further toward the street than yesterday.',
  model: (mb, s) => {
    const v = s.v ?? 0, side = v % 2 ? -1 : 1;
    mb.box(0, 0, 0, 0.6, 0.55, 0.55, 'jp_granite_moss');
    mb.box(0, 0.55, 0, 0.5, 0.06, 0.45, 'jp_granite');
    mb.push(); mb.translate(0, 0.61, 0);
    rockBlob(mb, 0, 0, -0.04, 0.17, 0.42, 0.22, 37600 + v, 'jp_granite', 8, 5);
    mb.cylinder(0, 0.3, 0.06, 0.08, 0.32, 8, 'jp_granite', { rTop: 0.06 });
    mb.push(); mb.translate(0, 0.68, 0.1); mb.rotateY(side * 0.25);
    mb.sphere(0, 0, 0, 0.1, 8, 5, 'jp_granite');
    mb.cylinder(0, -0.02, 0.06, 0.05, 0.16, 7, 'jp_granite', { rTop: 0.015 }); mb.pop();
    for (const x of [-0.06, 0.06]) { mb.push(); mb.translate(x, 0.76, 0.06); mb.cylinder(0, 0, 0, 0.035, 0.12, 4, 'jp_granite', { rTop: 0.005 }); mb.pop(); }
    mb.box(0, 0.62, 0.18, 0.06, 0.03, 0.1, 'metal_brass', { color: v % 2 ? 0xd8b048 : 0xc8d8e0 });
    mb.cylinder(0, 0.38, 0.08, 0.13, 0.14, 8, 'jp_bib', { rTop: 0.1, caps: false });
    rod(mb, 0, 0.05, -0.2, side * 0.2, 0.55, -0.32, 0.06, 6, 'jp_granite');
    mb.pop();
  },
});
defObj({
  key: 'jp_haiden', name: 'Shrine Hall', w: 5, d: 4, height: 5.4, block: 'solid', blocksSight: true, tall: true, sound: 'wood', hp: 99999,
  tags: [...T, 'shrine', 'building'],
  desc: 'The worship hall of the little shrine: a raised floor of old cedar, a great bell on a rope of red and white, a mirror deep inside. The doors behind the offering box are shut. Something inside is breathing in time with you.',
  model: (mb) => {
    mb.box(0, 0, 0, 5, 0.5, 4, 'jp_granite', { bevel: false });
    mb.box(0, 0.5, -0.2, 4.4, 0.18, 3.4, 'jp_plank');
    for (const x of [-2.0, -0.7, 0.7, 2.0]) for (const z of [-1.7, 1.4]) mb.cylinder(x, 0.68, z, 0.12, 2.6, 8, 'jp_torii');
    mb.box(0, 0.68, -1.75, 4.2, 2.6, 0.12, 'jp_wood_old', { color: 0xc8b8a0 });
    for (const x of [-2.1, 2.1]) mb.box(x, 0.68, -0.2, 0.1, 2.6, 3.2, 'jp_wood_old', { color: 0xc8b8a0 });
    // the latticed doors, and the dark inside them, a mirror catching the lantern light
    for (const x of [-1.05, 0, 1.05]) mb.box(x, 0.7, 1.3, 1.0, 2.2, 0.05, 'jp_koshi', { fit: true, color: 0xd8584a });
    mb.cylinder(0, 1.5, 0.4, 0.22, 0.03, 14, 'chrome', { emissive: 0.3 });
    mb.box(0, 3.25, 1.4, 4.4, 0.24, 0.24, 'jp_torii');
    // the steps, the bell and its rope, the shimenawa
    for (let k = 0; k < 3; k++) mb.box(0, k * 0.17, 2.15 - k * 0.22, 1.6, 0.17, 0.3, 'jp_plank');
    mb.sphere(0, 3.0, 1.75, 0.16, 10, 6, 'metal_brass', { color: 0xd8b048 });
    rod(mb, 0, 2.86, 1.75, 0, 1.0, 1.9, 0.035, 6, 'fabric_red', { color: 0xd8301e });
    rod(mb, 0.04, 2.86, 1.75, 0.04, 1.0, 1.9, 0.025, 6, 'plastic_white');
    rod(mb, -2.0, 3.0, 1.55, 2.0, 3.0, 1.55, 0.12, 8, 'jp_straw');
    for (let k = 0; k < 6; k++) mb.box(-1.6 + k * 0.64, 2.55, 1.6, 0.14, 0.4, 0.005, 'jp_shide', { fit: true, sway: 0.5 });
    // the roof: deep eaves sweeping down to the front
    gable(mb, 0, 4.4, 3.4, 3.4, 5.2, 0.7);
    mb.box(0, 5.15, 0, 0.3, 0.35, 0.3, 'jp_lacquer');
    for (const x of [-1.6, -0.6, 0.6, 1.6]) mb.box(x, 5.25, 0, 0.12, 0.12, 0.7, 'metal_brass', { color: 0xc8a040 });
  },
});
defObj({
  key: 'jp_saisen', name: 'Offering Box', w: 1, d: 1, height: 0.9, block: 'solid', sound: 'wood', surface: 0.8,
  tags: [...T, 'shrine', 'ritual'], interact: ['jp_offer'],
  container: { capacity: 10, kind: 'box', loot: 'jp_offerings' },
  desc: 'A slatted wooden offering box before the hall. Throw in a five-yen coin, ring the bell, bow twice, clap twice, bow once. The coins land a long way down.',
  model: (mb) => {
    // a saisen-bako: a cedar chest on short legs, the slatted top of triangular bars that coins drop between,
    // brass corner fittings and a gold crest on the front, a few coins caught on the slats
    for (const x of [-0.4, 0.4]) for (const z of [-0.23, 0.23]) mb.box(x, 0, z, 0.08, 0.08, 0.08, 'jp_cedar', { color: 0x6a4028 });
    mb.box(0, 0.08, 0, 0.9, 0.62, 0.55, 'jp_cedar', { color: 0x8a5a3a, bevel: 0.015 });
    for (const y of [0.2, 0.45]) mb.box(0, y, 0.276, 0.88, 0.012, 0.006, 'q_void', { color: 0x3a2014, bevel: false });
    mb.box(0, 0.68, 0, 0.96, 0.06, 0.61, 'jp_cedar', { color: 0x6a4028, bevel: 0.01 });
    for (let k = -4; k <= 4; k++) { mb.push(); mb.translate(k * 0.095, 0.79, 0); mb.rotateZ(Math.PI / 4); mb.cylinderZ(0, 0, 0, 0.04, 0.54, 4, 'jp_cedar', { color: 0x9a6a44 }); mb.pop(); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mb.box(sx * 0.46, 0.66, sz * 0.29, 0.07, 0.1, 0.07, 'metal_brass', { color: 0xc8a048 }); mb.box(sx * 0.44, 0.08, sz * 0.27, 0.06, 0.08, 0.06, 'metal_brass', { color: 0xb8903a }); }
    mb.box(0, 0.24, 0.28, 0.42, 0.24, 0.012, 'metal_brass', { color: 0xd8b048, emissive: 0.1 });
    mb.cylinderZ(0, 0.36, 0.29, 0.07, 0.01, 12, 'metal_brass', { color: 0xf0c858, emissive: 0.15 });
    for (let k = 0; k < 5; k++) mb.cylinderZ(-0.03 + Math.cos(k * 1.256) * 0.045, 0.36 + Math.sin(k * 1.256) * 0.045, 0.296, 0.02, 0.006, 8, 'metal_brass', { color: 0xc89838 });
    for (let k = 0; k < 3; k++) mb.cylinder(-0.2 + k * 0.19, 0.83, -0.05 + k * 0.06, 0.016, 0.004, 8, 'metal_brass', { color: k % 2 ? 0xc8a050 : 0xc0c0c0 });
  },
});
defObj({
  key: 'jp_chozuya', name: 'Purification Basin', w: 2, d: 1, height: 2.4, block: 'solid', sound: 'ceramic',
  tags: [...T, 'shrine', 'water', 'ritual'], water: { tainted: false, capacity: 200, tap: true },
  desc: 'A stone trough under a little roof, water running into it from a bamboo spout, bamboo ladles laid across. Rinse the left hand, the right, the mouth. The water is cold enough to hurt and it tastes of iron.',
  model: (mb) => {
    for (const x of [-0.85, 0.85]) for (const z of [-0.4, 0.4]) mb.box(x, 0, z, 0.1, 2.0, 0.1, 'jp_cedar', { color: 0x7a5a40 });
    roof(mb, 0, 2.2, -0.6, 2.4, 0.0, 2.2, true); mb.push(); mb.rotateY(Math.PI); roof(mb, 0, 2.2, -0.6, 2.4, 0.0, 2.2, false); mb.pop();
    mb.box(0, 0, 0, 1.3, 0.62, 0.6, 'jp_granite');
    mb.box(0, 0.55, 0, 1.1, 0.06, 0.42, 'glass', { color: 0x6a9ab8, emissive: 0.1 });
    rod(mb, -0.6, 0.8, -0.2, -0.3, 0.75, 0.0, 0.03, 6, 'jp_bamboo');
    rod(mb, -0.3, 0.75, 0.0, -0.3, 0.6, 0.0, 0.01, 4, 'glass', { color: 0xa8d8f0, emissive: 0.3 });
    for (let k = 0; k < 3; k++) { rod(mb, -0.2 + k * 0.25, 0.64, 0.22, 0.05 + k * 0.25, 0.64, -0.18, 0.008, 4, 'jp_bamboo'); mb.cylinder(-0.2 + k * 0.25, 0.62, 0.22, 0.035, 0.06, 6, 'jp_bamboo'); }
  },
});
defObj({
  key: 'jp_ema_board', name: 'Ema Board', w: 2, d: 1, height: 1.9, block: 'solid', sound: 'wood', variant: STATE_V,
  tags: [...T, 'shrine', 'ritual', 'rules'], interact: ['jp_read_ema'],
  desc: 'A rack of wooden prayer plaques under a little roof. The old ones are brushed with wishes; the new ones, all in the same hand, are pictures. They are the street\'s rules.',
  model: (mb, s) => {
    for (const x of [-0.9, 0.9]) mb.box(x, 0, 0, 0.1, 1.75, 0.1, 'jp_cedar', { color: 0x7a5a40 });
    roof(mb, 0, 2.2, -0.3, 1.95, 0.35, 1.7, true);
    for (const y of [0.95, 1.35]) rod(mb, -0.9, y, 0.06, 0.9, y, 0.06, 0.01, 4, 'metal_dark');
    // seven rule plaques front and centre, and a crowd of old wishes round them
    for (let k = 0; k < 14; k++) {
      const row = k < 7 ? 1 : 0, i = k % 7, x = -0.75 + i * 0.25 + (row ? 0 : 0.06), y = row ? 1.08 : 0.68;
      mb.push(); mb.translate(x, y, 0.08 + (k % 3) * 0.004); mb.rotateZ((hashf(k, 1, 37700) - 0.5) * 0.16);
      mb.box(0, 0, 0, 0.22, 0.17, 0.015, k < 7 ? 'jp_rule_' + i : 'jp_ema', { fit: true });
      mb.pop();
    }
    for (let k = 0; k < 8; k++) mb.box(-0.8 + k * 0.23, 1.42, 0.08, 0.2, 0.15, 0.012, 'jp_ema', { fit: true, color: 0xd8c8b0 });
  },
});
defObj({
  key: 'jp_omikuji', name: 'Omikuji Rack', w: 1, d: 1, height: 1.6, block: 'low', sound: 'wood', variant: STATE_V,
  tags: [...T, 'shrine', 'ritual'], interact: ['jp_fortune'],
  desc: 'Wires between two posts knotted white with paper fortunes: the bad ones, tied here to be left behind. One of them is untying itself.',
  model: (mb) => {
    // a cedar omikuji rack under a little gable: three wires thick with fortunes knotted on, a few slips
    // hanging loose, and the hexagonal draw box with its stick and the coin slot
    for (const x of [-0.44, 0.44]) { mb.box(x, 0, 0, 0.08, 1.56, 0.08, 'jp_cedar', { color: 0x7a5a40, bevel: 0.01 }); mb.box(x, 0, 0, 0.14, 0.06, 0.14, 'jp_granite'); }
    mb.box(0, 1.5, 0, 1.04, 0.06, 0.1, 'jp_cedar', { color: 0x6a4a30, bevel: 0.01 });
    mb.push(); mb.translate(0, 1.56, 0);
    for (const sz of [-1, 1]) { mb.push(); mb.rotateX(sz * 0.6); mb.box(0, 0, sz * 0.12, 1.16, 0.025, 0.26, 'jp_cedar', { color: 0x5a3a24 }); mb.pop(); }
    mb.box(0, 0.06, 0, 1.18, 0.04, 0.04, 'jp_cedar', { color: 0x4a2a1a });
    mb.pop();
    for (const y of [0.62, 0.92, 1.22]) {
      rod(mb, -0.42, y, 0, 0.42, y, 0, 0.005, 3, 'metal_dark');
      for (let k = 0; k < 13; k++) {
        const x = -0.38 + k * 0.063 + (hashf(k, Math.round(y * 10), 37900) - 0.5) * 0.02;
        mb.push(); mb.translate(x, y, 0); mb.rotateZ((hashf(k, 2, 37901 + Math.round(y * 10)) - 0.5) * 0.5);
        mb.box(0, -0.02, 0, 0.026, 0.045, 0.026, 'paper', { color: k % 5 === 2 ? 0xf8e8e0 : 0xfaf6ee, bevel: false });
        mb.box(0, -0.075, 0.004, 0.012, 0.05, 0.004, 'paper', { color: 0xeeeae0, sway: 0.4, bevel: false });
        mb.pop();
      }
    }
    for (let k = 0; k < 3; k++) mb.box(-0.2 + k * 0.2, 0.3 - k * 0.05, 0.02, 0.02, 0.14, 0.004, 'paper', { color: 0xf4f0e4, sway: 0.7, bevel: false });
    // the draw box: hexagonal, red, a brass cap with the hole, a numbered stick poking out; a tray of coins
    mb.box(0.0, 0, 0.26, 0.36, 0.5, 0.26, 'jp_cedar', { color: 0x8a5a3a, bevel: 0.01 });
    mb.cylinder(0.0, 0.5, 0.26, 0.08, 0.22, 6, 'jp_lacquer', { color: 0xc83a2a });
    mb.cylinder(0.0, 0.72, 0.26, 0.085, 0.02, 6, 'metal_brass', { color: 0xc8a050 });
    rod(mb, 0, 0.72, 0.26, 0.01, 0.82, 0.27, 0.006, 4, 'jp_cedar', { color: 0xd8b888 });
    mb.box(0.12, 0.5, 0.3, 0.1, 0.02, 0.1, 'jp_lacquer');
    for (let k = 0; k < 4; k++) mb.cylinder(0.1 + (k % 2) * 0.03, 0.52, 0.28 + Math.floor(k / 2) * 0.03, 0.012, 0.003, 8, 'metal_brass', { color: k % 2 ? 0xc8a050 : 0xb8b8b8 });
  },
});
defObj({
  key: 'jp_hokora', name: 'Hokora', w: 1, d: 1, height: 1.5, block: 'solid', sound: 'wood', variant: STATE_V,
  tags: [...T, 'shrine', 'ritual'], interact: ['jp_offer'],
  container: { capacity: 4, kind: 'box', loot: 'jp_offerings' },
  desc: 'A tiny shrine the size of a doll\'s house on a stone post, its doors open a crack, a pair of foxes and a cup of sake in front. Leave something. It notices what you leave.',
  model: (mb, s) => {
    // a wayside hokora: a stacked granite plinth with moss, a cedar shrine house with posts, a lattice of red
    // doors, a little gabled kawara roof with a ridge and crossed chigi, a shimenawa with shide over the doors,
    // a pair of white fox figures, a sake cup and rice
    mb.box(0, 0, 0, 0.5, 0.12, 0.48, 'jp_granite_moss', { bevel: 0.02 });
    mb.box(0, 0.12, 0, 0.38, 0.5, 0.36, 'jp_granite', { bevel: 0.02, color: 0xb0aca0 });
    mb.box(0, 0.62, 0, 0.52, 0.08, 0.48, 'jp_granite', { bevel: 0.02 });
    for (const [x, z] of [[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.12], [0.17, 0.12]] as const) mb.box(x, 0.7, z, 0.04, 0.4, 0.04, 'jp_cedar', { color: 0x7a5a3a });
    mb.box(0, 0.7, -0.03, 0.34, 0.4, 0.28, 'jp_cedar', { color: 0x8a6a4a, skip: ['south'] });
    mb.box(0, 0.7, 0.13, 0.36, 0.03, 0.06, 'jp_cedar', { color: 0x6a4a2a });
    for (const x of [-0.08, 0.08]) { mb.box(x, 0.73, 0.12, 0.15, 0.32, 0.012, 'jp_koshi', { fit: true, color: 0xd8584a }); mb.sphere(x + (x > 0 ? -0.06 : 0.06), 0.88, 0.13, 0.008, 4, 3, 'metal_brass', { color: 0xd8b048 }); }
    roof(mb, 0, 0.6, -0.27, 1.38, 0.3, 1.12, true);
    for (const z of [-0.26, 0.28]) for (const sx of [-1, 1]) { mb.push(); mb.translate(0, 1.4, z); mb.rotateZ(sx * 0.5); mb.box(0, 0, 0, 0.02, 0.18, 0.02, 'jp_cedar', { color: 0x6a4a2a }); mb.pop(); }
    rod(mb, -0.2, 1.08, 0.16, 0.2, 1.08, 0.16, 0.014, 5, 'jp_straw');
    for (const x of [-0.08, 0.08]) mb.box(x, 0.97, 0.165, 0.035, 0.1, 0.003, 'jp_shide', { fit: true, sway: 0.4 });
    for (const x of [-0.19, 0.19]) {
      mb.sphere(x, 0.75, 0.2, 0.035, 7, 5, 'porcelain', { color: 0xf8f4ec, sy: 1.4 });
      mb.sphere(x, 0.82, 0.21, 0.025, 7, 5, 'porcelain', { color: 0xf8f4ec });
      mb.cylinder(x, 0.83, 0.235, 0.008, 0.025, 5, 'porcelain', { color: 0xf8f4ec, rTop: 0.002 });
      for (const ex of [-0.012, 0.012]) mb.cylinder(x + ex, 0.84, 0.21, 0.007, 0.025, 4, 'porcelain', { color: 0xf8f4ec, rTop: 0.001 });
      mb.box(x, 0.79, 0.225, 0.03, 0.01, 0.01, 'fabric_red', { color: 0xc82a22, bevel: false });
    }
    mb.cylinder(0, 0.7, 0.2, 0.025, 0.03, 8, 'porcelain', { color: 0xf8f8f0, rTop: 0.03 });
    mb.cylinder(-0.08, 0.7, 0.22, 0.03, 0.02, 8, 'porcelain', { color: 0xf4f0e4 });
    mb.sphere(-0.08, 0.72, 0.22, 0.025, 6, 4, 'porcelain', { color: 0xffffff, sy: 0.8 });
    if ((s.v ?? 0) % 2) mb.box(0.08, 0.7, 0.22, 0.06, 0.02, 0.04, 'plastic_white', { color: 0xc89a5a });
  },
});
defObj({
  key: 'jp_grave', name: 'Grave Stones', w: 1, d: 1, height: 1.6, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'grave'],
  desc: 'A family grave: a polished granite pillar on a plinth, wooden sotoba boards behind it, an incense holder and a cup. The incense is still smoking. The names on the boards have been worn off.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    mb.box(0, 0, 0, 0.8, 0.16, 0.7, 'jp_granite_moss');
    mb.box(0, 0.16, -0.05, 0.6, 0.2, 0.5, 'jp_granite');
    mb.box(0, 0.36, -0.08, 0.4, 0.15, 0.36, 'jp_granite', { color: 0x9a9890 });
    mb.box(0, 0.51, -0.08, 0.28, 0.75, 0.26, 'jp_granite', { color: v % 2 ? 0x6a6a68 : 0xa8a6a0 });
    for (let k = 0; k < 3 + (v % 3); k++) { mb.push(); mb.translate(-0.24 + k * 0.12, 0, -0.34); mb.rotateZ((k - 1) * 0.06); mb.box(0, 0.1, 0, 0.08, 1.3 + (k % 2) * 0.15, 0.015, 'jp_wood_old'); mb.box(0, 1.35 + (k % 2) * 0.15, 0, 0.08, 0.06, 0.015, 'jp_wood_old', { color: 0xa89878 }); mb.pop(); }
    mb.box(0, 0.36, 0.25, 0.16, 0.06, 0.08, 'jp_granite');
    for (let k = 0; k < 3; k++) rod(mb, -0.03 + k * 0.03, 0.42, 0.25, -0.04 + k * 0.035, 0.6, 0.24, 0.003, 3, 'plastic_white', { color: 0x6a4a2a });
    for (const x of [-0.28, 0.28]) { mb.cylinder(x, 0.16, 0.25, 0.04, 0.2, 6, 'jp_granite'); mb.box(x, 0.36, 0.25, 0.06, 0.18, 0.06, 'jp_higanbana', { fit: true }); }
  },
});
defObj({
  key: 'jp_bridge_rail', name: 'Bridge Rail', w: 1, d: 1, height: 1.1, block: 'low', sound: 'wood', variant: STATE_V,
  tags: [...T, 'bridge'],
  desc: 'The vermilion rail of the little bridge over the stream, a bronze giboshi cap on its post.',
  model: (mb, s) => {
    const post = (s.v ?? 0) % 2 === 0;
    // a vermilion bridge rail: a rounded top rail with a capping strip, a mid rail, balusters with chamfered
    // tops, a kick board along the deck edge, worn paint showing the grey wood, and on the end post a bronze
    // giboshi finial gone green
    mb.box(0, 0.88, 0, 1.02, 0.08, 0.1, 'jp_torii', { bevel: 0.02 });
    mb.cylinderX(0, 0.97, 0, 0.04, 1.02, 8, 'jp_torii', { color: 0xe8e0d8 });
    mb.box(0, 0.45, 0, 1.0, 0.06, 0.06, 'jp_torii', { bevel: 0.01 });
    mb.box(0, 0.0, 0, 1.0, 0.1, 0.08, 'jp_torii', { color: 0xc8b8a8 });
    for (const x of [-0.25, 0.25]) { mb.box(x, 0.1, 0, 0.06, 0.78, 0.06, 'jp_torii', { bevel: 0.008 }); mb.box(x, 0.84, 0, 0.07, 0.04, 0.07, 'jp_lacquer'); }
    for (const [x, y] of [[0.1, 0.92], [-0.35, 0.46], [0.4, 0.05]] as const) mb.box(x, y, 0.052, 0.08, 0.03, 0.004, 'jp_wood_old', { color: 0x9a948a, bevel: false });
    if (post) {
      mb.box(-0.5, 0, 0, 0.15, 1.05, 0.15, 'jp_torii', { bevel: 0.015 });
      mb.box(-0.5, 1.02, 0, 0.17, 0.04, 0.17, 'jp_lacquer');
      mb.cylinder(-0.5, 1.06, 0, 0.07, 0.04, 10, 'metal_brass', { color: 0x6a8a6a });
      torus(mb, -0.5, 1.1, 0, 0.065, 0.01, 10, 3, 'metal_brass', { color: 0x5a7a5a });
      mb.sphere(-0.5, 1.2, 0, 0.085, 10, 6, 'metal_brass', { color: 0x6a8a6a, sy: 1.15 });
      mb.cylinder(-0.5, 1.28, 0, 0.02, 0.06, 6, 'metal_brass', { color: 0x6a8a6a, rTop: 0.004 });
      for (let k = 0; k < 4; k++) mb.box(-0.5 + (k - 1.5) * 0.03, 1.1, 0.07, 0.012, 0.18, 0.004, 'metal_brass', { color: 0x9ab89a, bevel: false });
    }
  },
});
/** the kappa shrine's offerings and the weeds round it (round 38: shared by the Blender statue and the code-built one) */
function kappaOfferings(mb: ModelBuilder) {
  // the offering: a white plate of cucumbers, a cup of sake, and a small red child's sandal lying wet on its side
  lathe(mb, 0, 0, 0.46, [[0.001, 0.004], [0.1, 0.004], [0.14, 0.014], [0.165, 0.026], [0.16, 0.03], [0.13, 0.02], [0.001, 0.016]], 18, 'porcelain', { color: 0xf4f0e4 });
  for (let k = 0; k < 3; k++) {
    mb.push(); mb.translate(-0.07 + k * 0.07, 0.044, 0.46); mb.rotateY(0.25 * k - 0.2);
    ribbon(mb, (t) => [-0.1 + t * 0.2, Math.sin(t * Math.PI) * 0.006, 0], (t) => 0.022 * (0.7 + Math.sin(t * Math.PI) * 0.3), (t) => 0.022 * (0.7 + Math.sin(t * Math.PI) * 0.3), 'plastic_yellow', { color: 0x2e6a22, side: [0, 0, 1], segs: 12, round: 6 });
    for (let j = 0; j < 7; j++) mb.sphere(-0.08 + j * 0.026, 0.018 + (j % 2) * 0.002, (j % 3 - 1) * 0.012, 0.004, 3, 2, 'plastic_yellow', { color: 0x8ab84a });
    if (k === 1) lathe(mb, 0.1, -0.012, 0, [[0.018, 0], [0.019, 0.012], [0.0005, 0.013]], 8, 'plastic_yellow', { color: 0xd8e0a0 });
    mb.pop();
  }
  lathe(mb, 0.25, 0, 0.38, [[0.001, 0], [0.026, 0], [0.03, 0.006], [0.04, 0.04], [0.037, 0.042], [0.001, 0.034]], 12, 'porcelain', { color: 0xf8f4e8 });
  mb.cylinder(0.25, 0.033, 0.38, 0.034, 0.003, 12, 'glass', { color: 0xf0e8c8, emissive: 0.1, bevel: false });
  mb.push(); mb.translate(-0.3, 0.012, 0.3); mb.rotateY(0.7); mb.rotateZ(1.25);
  rbox(mb, 0, 0, 0, 0.05, 0.012, 0.12, 'c_yk_cotton', { color: 0xb02a20, e: 0.45 });
  for (const sx of [-1, 1]) tube(mb, [[0, 0.006, 0.04], [sx * 0.012, 0.018, 0.015], [sx * 0.022, 0.008, -0.015]], 0.0035, 'c_yk_cotton', { color: 0xe8e0d0, rs: 4 });
  mb.pop();
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; if (k % 2) weed(mb, Math.cos(a) * 0.45, 0, -0.1 + Math.sin(a) * 0.4, 0.28, 37990 + k, { sway: 0.6 }); else reeds(mb, Math.cos(a) * 0.45, 0, -0.1 + Math.sin(a) * 0.4, 0.42, 37990 + k, { n: 6, heads: 0, sway: 0.6 }); }
}
defObj({
  key: 'jp_kappa_shrine', name: 'Kappa Shrine', w: 1, d: 1, height: 1.2, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'shrine', 'ritual', 'kappa'], interact: ['jp_offer'],
  container: { capacity: 4, kind: 'box', loot: 'jp_kappa_offer' },
  desc: 'A stone kappa squatting at the pond\'s edge, too thin, arms wound twice round its knees. Its head was broken off once and mortared back on the wrong way round, so it looks behind it. The beak is broken off; under it someone carved teeth. Cucumbers on a plate before it, and a child\'s sandal. Bow to the pond. Be polite.',
  model: (mb) => {
    // round 38: the statue modelled in Blender (tools/blender/kappa_statue.py, public/models/bl/kappa_statue.glb),
    // the stones, figure, mortar, bib, rope and streamers in one piece; the code-built statue below is its fallback.
    // The offerings and the weeds round it are drawn in code either way (kappaOfferings)
    if (blBuild(mb, 'kappa_statue')) { kappaOfferings(mb); return; }
    // round 37c (carved again): one weathered granite kappa squatting on two flat stones, everything in soft worn
    // carved forms, no joins: a pear of a body leaning over drawn-up knees, the shell on its back with the scutes
    // cut in as soft grooves, the arms one long sweep from the shoulders round the outsides of the knees to long
    // fingers knit in front of the shins. Its head was broken off once and mortared back on facing the wrong way:
    // a crooked collar of pale mortar round the neck with drips squeezed out of it, and above it the wide flat
    // skull turned right round, tipped up and over, staring back over the shell out of two deep empty sockets, the
    // beak snapped off, a lipless mouth of small human teeth cut under it. Rain has streaked it, lichen crusts its
    // shoulders, moss fills every crevice. A faded red bib, a straw rope with paper streamers; cucumbers, sake and
    // one small wet child's sandal before it
    const ST = 'c_yk_stone', SC = 0xe4e0d4, SD = 0xc8c4b6;
    const ss = (e0: number, e1: number, x: number) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    const wob = (x: number, y: number, z: number, k: number) => Math.sin(x * 9.1 + y * 3.7 + k) * Math.sin(y * 7.3 - z * 5.1 + k * 2) * Math.sin(z * 6.7 + x * 2.3 + k * 3);
    rockBlob(mb, 0, 0, 0, 0.42, 0.1, 0.38, 37800, ST, 10, 3, { flat: 0.6, color: 0xd4d0c4 });
    rockBlob(mb, 0.02, 0.08, -0.02, 0.33, 0.08, 0.29, 37801, ST, 9, 3, { flat: 0.6, color: 0xc4c4b0 });
    const B = 0.15;
    // the figure itself is carved a little over life size for a child: everything up to the rope is scaled up
    mb.push(); mb.translate(0, B, -0.02); mb.scale(1.22, 1.22, 1.22); mb.translate(0, -B, 0);
    // the body: haunches spreading on the stone, a soft belly, the chest hunched forward, shoulders sloping
    sculpt(mb, 28, 20, (p) => {
      const yn = (p.y + 1) / 2, r = 0.125 + 0.07 * Math.sin(Math.PI * Math.min(1, (1 - yn) * 1.05)) + ss(0.78, 0.92, yn) * 0.03 * (1 - ss(0.92, 1, yn));
      const belly = Math.max(0, p.z) * Math.sin(Math.PI * Math.min(1, yn * 1.6)) * 0.04, w = wob(p.x, p.y, p.z, 1) * 0.006;
      p.set(p.x * (r * (Math.abs(p.x) > 0.5 && yn > 0.75 ? 1.08 : 1) + w), B + yn * 0.44, p.z * (r * 0.86 + belly + w) - yn * 0.05 + yn * yn * 0.1);
    }, ST, { color: SC });
    // the shell, the scutes cut in as worn grooves, the margin scalloped; moss in the grooves low down
    const SX = 0.205, SY = 0.235, SZ = 0.12;
    mb.push(); mb.translate(0, B + 0.25, -0.1); mb.rotateX(-0.35);
    const grooveD = (u: number, v: number) => {
      const r = Math.hypot(u / 1.0, v / 1.0), lines = [Math.abs(r - 0.8), Math.abs(Math.abs(u) - 0.3 - v * v * 0.08) + (r > 0.8 ? 1 : 0)];
      for (const vv of [-0.45, -0.12, 0.2, 0.52]) lines.push(Math.abs(v - vv) + (Math.abs(u) > 0.3 ? 1 : 0));
      for (const vv of [-0.38, 0.0, 0.38]) lines.push(Math.abs(v - vv) + (Math.abs(u) < 0.3 || r > 0.8 ? 1 : 0));
      for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), along = u * ca + v * sa, perp = Math.abs(-u * sa + v * ca); lines.push(perp + (along < 0.8 || along > 1.02 ? 1 : 0)); }
      return Math.min(...lines);
    };
    sculpt(mb, 32, 24, (p) => {
      if (p.z > 0) { p.set(p.x * SX * 0.96, p.y * SY * 0.96, p.z * 0.03); return; }
      const u = p.x, v = p.y, a = Math.atan2(v, u), rim = 1 - ss(0, 0.35, -p.z);
      const g = Math.exp(-((grooveD(u, v) / 0.05) ** 2)) * 0.1, sc = 1 + Math.cos(a * 18) * 0.025 * rim, w = wob(u, v, p.z, 2) * 0.03;
      p.set(u * SX * sc * (1 - g * 0.3), v * SY * sc * (1 - g * 0.3), p.z * SZ * (1 - g + w));
    }, ST, { color: SD });
    for (const [u, v, r] of [[-0.55, -0.62, 0.035], [0.62, -0.5, 0.03], [0.1, -0.83, 0.028], [-0.3, -0.12, 0.022], [0.35, 0.2, 0.02], [-0.82, 0.05, 0.026]] as const) {
      const q = Math.max(0, 1 - u * u - v * v);
      pushNormal(mb, [u * SX, v * SY, -Math.sqrt(q) * SZ + 0.004], [u / SX, v / SY, -Math.sqrt(q) / SZ]); mb.rotateX(Math.PI / 2); mossPad(mb, 0, 0, 0, r, 37812 + Math.round(r * 1000), { color: 0x4e7a2e }); mb.pop();
    }
    mb.pop();
    // the legs: thigh, knee drawn up to the chest, shin, in one worn sweep; long feet gripping the stone's edge
    for (const s of [-1, 1]) {
      ttube(mb, [[s * 0.09, B + 0.07, -0.02], [s * 0.12, B + 0.2, 0.1], [s * 0.13, B + 0.34, 0.21], [s * 0.135, B + 0.2, 0.25], [s * 0.13, B + 0.04, 0.27]], [0.07, 0.062, 0.052, 0.04, 0.042], ST, { color: SC, rs: 14, segs: 40, bulge: (t, a) => (Math.abs(t - 0.5) < 0.12 ? 0.12 * (1 - Math.abs(t - 0.5) / 0.12) : 0) * Math.max(0, Math.sin(a)) });
      sculpt(mb, 14, 10, (p) => { p.set(s * 0.13 + p.x * 0.05, B + 0.015 + p.y * 0.02 + Math.max(0, p.z) * -0.006, 0.3 + p.z * 0.07); }, ST, { color: SC });
      for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.28, x0 = s * 0.13 + Math.sin(a) * 0.03; ttube(mb, [[x0, B + 0.02, 0.33], [x0 + Math.sin(a) * 0.05, B + 0.02, 0.33 + Math.cos(a) * 0.06], [x0 + Math.sin(a) * 0.08, B - 0.0, 0.34 + Math.cos(a) * 0.1], [x0 + Math.sin(a) * 0.09, B - 0.04, 0.35 + Math.cos(a) * 0.11]], [0.014, 0.012, 0.01, 0.007], ST, { color: SC, rs: 7 }); }
      mossPad(mb, s * 0.2, B + 0.01, 0.22, 0.045, 37840 + s);
      mossPad(mb, s * 0.12, B + 0.005, -0.18, 0.05, 37842 + s);
    }
    // the arms: shoulder, round the outside of the knee, the forearm wrapping across the shins, fingers knit
    for (const s of [-1, 1]) {
      ttube(mb, [[s * 0.15, B + 0.42, 0.04], [s * 0.21, B + 0.33, 0.06], [s * 0.23, B + 0.2, 0.12], [s * 0.215, B + 0.12, 0.25], [s * 0.15, B + 0.1, 0.34], [s * 0.04, B + 0.13, 0.36]], [0.045, 0.034, 0.03, 0.026, 0.024, 0.024], ST, { color: SC, rs: 12, segs: 44, bulge: (t, a) => (Math.abs(t - 0.4) < 0.07 ? 0.15 : 0) * Math.max(0, Math.cos(a)) });
      sculpt(mb, 12, 8, (p) => { p.set(s * 0.03 + p.x * 0.03, B + 0.14 + p.y * 0.035, 0.362 + p.z * 0.014); }, ST, { color: SC });
      for (let k = 0; k < 4; k++) {
        const y = B + 0.105 + k * 0.022;
        ttube(mb, [[s * 0.02, y + 0.008, 0.37], [-s * 0.03, y + 0.004, 0.378], [-s * 0.075, y - 0.004, 0.36], [-s * 0.095, y - 0.014, 0.33]], [0.0095, 0.009, 0.008, 0.006], ST, { color: SC, rs: 7 });
      }
    }
    // lichen crusting the shoulders and knees, moss in the crotch of the arms and the shell's edge
    for (const [x, y, z, r, k] of [[0.12, B + 0.44, 0.06, 0.035, 0], [-0.14, B + 0.43, 0.02, 0.028, 1], [0.13, B + 0.37, 0.22, 0.03, 2], [-0.14, B + 0.355, 0.21, 0.024, 3], [0.02, B + 0.17, 0.39, 0.02, 4]] as const) rockBlob(mb, x, y, z, r, 0.008, r * 0.85, 37850 + k, ST, 7, 2, { flat: 0.7, color: k % 2 ? 0xe0dca0 : 0xc8d0a0 });
    for (const s of [-1, 1]) { mossPad(mb, s * 0.19, B + 0.16, -0.06, 0.04, 37856 + s); mossPad(mb, s * 0.17, B + 0.36, 0.05, 0.028, 37858 + s); }
    // the neck stooped forward, the red bib tied round it
    ttube(mb, [[0, B + 0.36, 0.04], [0, B + 0.46, 0.09], [0, B + 0.55, 0.13]], [0.07, 0.054, 0.056], ST, { color: SC, rs: 12 });
    { const pts: V3[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pts.push([Math.cos(a) * 0.06, B + 0.44 + Math.sin(a) * 0.012, 0.085 + Math.sin(a) * 0.06]); } tube(mb, pts, 0.006, 'c_yk_cotton', { color: 0x8a2a20, closed: true, segs: 36, rs: 4 }); }
    strip(mb, [[0, B + 0.44, 0.15], [0, B + 0.37, 0.19], [0.004, B + 0.29, 0.21], [0.01, B + 0.25, 0.215]], [0.08, 0.075, 0.055, 0.012], [0, 0.35, 1], 'c_yk_cotton', [0xa8382a, 0x983024, 0x7a2a20], { sway: [0, 0.15, 0.3] });
    // the mortar: a crooked collar of it round the neck, squeezed out and run down in drips, paler than the stone
    { const pts: V3[] = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push([Math.cos(a) * (0.058 + hashf(i, 1, 37861) * 0.006), B + 0.515 + Math.sin(a + 0.6) * 0.016, 0.125 + Math.sin(a) * (0.058 + hashf(i, 2, 37861) * 0.006)]); } tube(mb, pts, 0.013, ST, { color: 0xfff8e4, closed: true, segs: 56, rs: 6 });
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.4, x = Math.cos(a) * 0.062, z = 0.125 + Math.sin(a) * 0.062, y = B + 0.515 + Math.sin(a + 0.6) * 0.016, L = 0.03 + hashf(k, 3, 37861) * 0.05; ttube(mb, [[x, y, z], [x * 1.05, y - L * 0.5, z + (z - 0.125) * 0.06], [x * 1.04, y - L, z + (z - 0.125) * 0.04]], [0.01, 0.007, 0.005], ST, { color: 0xf4eedc, rs: 6 }); } }
    // the head, turned right round on the neck, tipped over and up: it stares back over the shell
    mb.push(); mb.translate(0, B + 0.53, 0.125); mb.rotateY(-Math.PI * 0.8); mb.rotateZ(-0.3); mb.rotateX(-0.42);
    const HX = 0.145, HY = 0.09, HZ = 0.145;
    sculpt(mb, 28, 20, (p) => {
      // sockets pressed deep under a heavy brow, the cheeks hollow, the back of the skull worn smooth
      let dent = 0;
      for (const sx of [-1, 1]) { const dx = p.x - sx * 0.4, dy = p.y - 0.25, dz = p.z - 0.88; dent += Math.exp(-(dx * dx + dy * dy * 1.6 + dz * dz) / 0.03) * 0.22; }
      const brow = Math.max(0, p.z) * Math.exp(-((p.y - 0.55) ** 2) / 0.02) * 0.08, lo = Math.max(0, -p.y), w = wob(p.x, p.y, p.z, 4) * 0.025;
      const k = 1 - dent + brow + w;
      p.set(p.x * (HX + lo * 0.02) * k, 0.09 + p.y * HY * (p.y > 0 ? 1 : 1.15) * (1 + brow * 0.5), p.z * HZ * (p.z > 0 ? 1.05 : 0.95) * k - lo * 0.02);
    }, ST, { color: SC });
    for (const sx of [-1, 1]) { mb.push(); mb.translate(sx * 0.056, 0.115, 0.115); mb.scale(1, 0.8, 0.5); mb.sphere(0, 0, 0, 0.034, 10, 7, 'c_yk_flesh', { color: 0x100e0c }); mb.pop(); }
    // the snapped stump of the beak, its broken face paler and rough
    sculpt(mb, 14, 10, (p) => { const t = (p.z + 1) / 2, rough = t > 0.82 ? wob(p.x * 3, p.y * 3, 0, 5) * 0.006 : 0; p.set(p.x * 0.05 * (1 - t * 0.3), 0.07 + p.y * 0.03 * (1 - t * 0.2) + rough, 0.12 + t * 0.05 + rough); }, ST, { color: SD });
    // the mouth under it: a lipless cut, too wide, small square human teeth worn round
    mb.push(); mb.translate(0, 0.035, 0.115); mb.scale(1, 0.3, 0.5); mb.sphere(0, 0, 0, 0.075, 14, 6, 'c_yk_flesh', { color: 0x161412 }); mb.pop();
    for (let k = 0; k < 13; k++) {
      const a = Math.PI * 0.16 + (k / 12) * Math.PI * 0.68, x = Math.cos(a) * 0.076, z = Math.sin(a) * 0.06 + 0.087;
      rbox(mb, x, 0.044, z, 0.0105, 0.016, 0.009, ST, { color: 0xfffcf0, e: 0.45, seg: 6 });
      rbox(mb, x * 0.97, 0.024, z - 0.002, 0.01, 0.014, 0.009, ST, { color: 0xf0ece0, e: 0.45, seg: 6 });
    }
    // the dish in the crown, rainwater standing in it, moss round its lip
    lathe(mb, 0, 0.165, -0.01, [[0.001, 0.0], [0.07, 0.0], [0.088, 0.012], [0.094, 0.028], [0.084, 0.034], [0.066, 0.018], [0.001, 0.014]], 20, ST, { color: SD });
    mb.cylinder(0, 0.18, -0.01, 0.068, 0.006, 16, 'glass', { color: 0x5a8a7a, emissive: 0.15, bevel: false });
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; mossPad(mb, Math.cos(a) * 0.09, 0.195, Math.sin(a) * 0.09 - 0.01, 0.022, 37870 + k, { color: 0x5a8a34 }); }
    // the carved hair: thick worn locks from the dish's rim down the back and sides of the skull
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      if (sn > 0.45) continue;
      const pts: V3[] = [], L = 0.02 + hashf(k, 1, 37881) * 0.03;
      for (const yn of [0.92, 0.6, 0.15, -0.3]) { const r = Math.sqrt(Math.max(0.05, 1 - yn * yn)); pts.push([cs * HX * r * 1.0, 0.09 + yn * HY, sn * HZ * r * 1.0 - 0.01]); }
      pts.push([cs * HX * 1.0, 0.09 - HY * 0.6 - L, sn * HZ * 1.0 - 0.01]);
      ttube(mb, pts, [0.013, 0.016, 0.017, 0.013, 0.005], ST, { color: k % 2 ? SD : 0xd4d0c2, rs: 7 });
    }
    rockBlob(mb, -0.06, 0.17, -0.11, 0.03, 0.008, 0.025, 37890, ST, 7, 2, { flat: 0.7, color: 0xe0dca0 });
    mb.pop();
    // the straw rope round its middle, the folded paper streamers hanging off it
    { const pts: V3[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push([Math.cos(a) * 0.23, B + 0.28 + Math.sin(a * 2) * 0.008, -0.02 + Math.sin(a) * 0.23]); } for (let st = 0; st < 2; st++) tube(mb, pts.map((q, i) => [q[0] * (1 + Math.sin(i * 2.2 + st * 3) * 0.04), q[1] + Math.cos(i * 2.2 + st * 3) * 0.008, q[2] * (1 + Math.sin(i * 2.2 + st * 3) * 0.04)]), 0.013, 'jp_straw', { color: 0xc8b078, closed: true, segs: 48, rs: 5 }); }
    for (const a of [0.7, 1.6, 2.5]) {
      const x = Math.cos(a) * 0.235, z = -0.02 + Math.sin(a) * 0.235, tx = -Math.sin(a), tz = Math.cos(a);
      const pts: V3[] = []; for (let j = 0; j < 5; j++) { const o = (j % 2 ? 1 : -1) * 0.015; pts.push([x + tx * o + Math.cos(a) * 0.006 * j, B + 0.26 - j * 0.045, z + tz * o + Math.sin(a) * 0.006 * j]); }
      strip(mb, pts, [0.014, 0.014, 0.014, 0.014, 0.014], [Math.cos(a), 0, Math.sin(a)], 'c_yk_wpaper', [0xfaf8f0, 0xe8e4d4], { sway: [0.2, 0.4, 0.6, 0.8] });
    }
    mb.pop();
    kappaOfferings(mb);
  },
});
defObj({
  key: 'jp_salt_cone', name: 'Salt Cones', w: 1, d: 1, height: 0.2, block: 'none', sound: 'ceramic', noShadow: true,
  tags: [...T, 'ritual', 'salt'],
  desc: 'Two neat cones of white salt on little plates either side of a threshold, set out to keep things from coming in. One of them has been stepped in.',
  model: (mb) => {
    // two morijio cones on glazed dishes either side of the threshold; the right one stepped in and spilled
    for (const x of [-0.3, 0.3]) {
      const hit = x > 0;
      mb.cylinder(x, 0, 0.3, 0.085, 0.014, 14, 'porcelain', { color: 0xf4f0e4, rTop: 0.1 });
      torus(mb, x, 0.014, 0.3, 0.097, 0.006, 14, 3, 'porcelain', { color: 0xe8e0cc });
      mb.cylinder(x, 0.004, 0.3, 0.06, 0.012, 12, 'porcelain', { color: 0x3a5a8a });
      if (!hit) {
        mb.cylinder(x, 0.016, 0.3, 0.058, 0.02, 12, 'jp_salt', { rTop: 0.054 });
        mb.cylinder(x, 0.036, 0.3, 0.054, 0.1, 12, 'jp_salt', { rTop: 0.003 });
      } else {
        rockBlob(mb, x + 0.01, 0.014, 0.3, 0.07, 0.04, 0.06, 37760, 'jp_salt', 7, 3, { flat: 0.5 });
        mb.cylinder(x - 0.02, 0.05, 0.29, 0.03, 0.035, 8, 'jp_salt', { rTop: 0.004 });
        for (let k = 0; k < 14; k++) { const a = hashf(k, 1, 37761) * Math.PI * 2, r = 0.1 + hashf(k, 2, 37761) * 0.16; mb.box(x + Math.cos(a) * r, 0, 0.3 + Math.sin(a) * r, 0.012, 0.006, 0.012, 'jp_salt', { bevel: false }); }
        // the spill trodden flat into a thin drift, grains at its edge
        mb.push(); mb.translate(x + 0.12, 0, 0.36); mb.rotateY(0.3); mb.scale(1, 0.18, 2); rockBlob(mb, 0, 0, 0, 0.05, 0.03, 0.05, 37762, 'jp_salt', 7, 3, { flat: 0.6, color: 0xe0e0dc }); mb.pop();
      }
    }
  },
});
defObj({
  key: 'jp_salt_circle', name: 'Salt Circle', w: 1, d: 1, height: 0.03, block: 'none', sound: 'ceramic', noShadow: true,
  tags: [...T, 'ritual', 'salt'],
  desc: 'A ring of salt poured on the ground, closed. Inside it, nothing may lay a hand on you. Do not step out of it until it is light.',
  model: (mb) => {
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; mb.box(Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46, 0.16, 0.025, 0.07, 'jp_salt', { emissive: 0.15 }); }
  },
});
defObj({
  key: 'jp_nurikabe_wall', name: 'Plaster Wall', w: 1, d: 1, height: 2.6, block: 'solid', blocksSight: true, tall: true, sound: 'ceramic', brokenPassable: true, hp: 99999, foliage: true,
  tags: [...T, 'nurikabe'], variant: (s) => (s.broken ? 'b' : 'a' + ((s.v as number) ?? 0)), interact: ['jp_tap_wall'],
  desc: 'A wall. It was not here before. It is old plaster, warm, faintly damp, the height of a man and a half, and it goes on to either side further than you can walk. Going round does not work.',
  model: (mb, s) => {
    const v = (s.v as number) ?? 0, sd = 37900 + v * 13;
    // round 38: the standing wall modelled in Blender (tools/blender/yk_nurikabe.py): the footing and the tiled cap,
    // the body of this variant (a big piece of the lime gone to the lath on the even ones), the face on v 1
    if (!s.broken && blBuild(mb, 'yk_nurikabe', 'cap')) {
      const bv = ((v % 4) + 4) % 4;
      blBuild(mb, 'yk_nurikabe', bv % 2 === 0 ? 'wallh' + bv : 'wall' + bv);
      if (bv % 2 === 0) blBuild(mb, 'yk_nurikabe', 'lath' + bv);
      if (v % 3 === 1) blBuild(mb, 'yk_nurikabe', 'face');
      for (const sz of [-1, 1]) for (let k = 0; k < 2; k++) fern(mb, -0.3 + k * 0.55 + hashf(k, sz + 10, sd) * 0.1, 0.05, sz * 0.34, 0.26, sd + k + sz * 5, { n: 5, sway: 0.6, lod: 0 });
      return;
    }
    // the footing: a course of rounded field stones bedded in mud, green in the joints
    mb.box(0, 0, 0, 1.0, 0.28, 0.56, 'jp_tsuchi', { color: 0x6a5a44, bevel: false });
    for (const sz of [-1, 1]) for (let k = 0; k < 5; k++) {
      const x = -0.42 + k * 0.21 + (hashf(k, sz + 2, sd) - 0.5) * 0.05;
      rockBlob(mb, x, 0, sz * 0.27, 0.11 + hashf(k, 3, sd) * 0.03, 0.25 + hashf(k, 4, sd) * 0.08, 0.075, sd + k * 3 + (sz + 1), k % 2 ? 'jp_granite_moss' : 'jp_granite', 6, 3, { flat: 0.3, color: [0xb8b0a0, 0xa8a090, 0x9a9484][(k + v) % 3] });
    }
    if (s.broken) {
      // it went down like dust: heaps of clay, flakes of lime, chopped straw, snapped lath, the footing left standing
      for (let k = 0; k < 9; k++) rockBlob(mb, -0.42 + k * 0.105, 0.2, (hashf(k, 1, sd) - 0.5) * 0.7, 0.1 + hashf(k, 2, sd) * 0.08, 0.08 + hashf(k, 3, sd) * 0.1, 0.1, sd + 40 + k, 'jp_tsuchi', 6, 3, { color: [0xd8c0a0, 0xc8b090, 0xe0d0b0][k % 3] });
      chips(mb, 0, 0.02, 0, 0.6, 14, 0.06, 'jp_dobei_skin', sd + 60, 0xf0ece0);
      for (let k = 0; k < 4; k++) { const x = -0.4 + k * 0.25, z = (hashf(k, 8, sd) - 0.5) * 0.6; rod(mb, x, 0.05, z, x + 0.3, 0.12, z + 0.1, 0.008, 4, 'jp_straw', { color: 0xc8a868 }); }
      return;
    }
    const y0 = 0.27, y1 = 2.3, ym = (y0 + y1) / 2, zb = 0.26, zt = 0.215, uo = (v * 0.37) % 1;
    const UV = (u0: number, v0: number, u1: number, v1: number) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const sz of [-1, 1]) {
      // the battered face (wider at the foot): rammed clay in courses, the lime skin over it with its flaked
      // holes, water run down from the cap, cracks; the bamboo lath bared where a big piece has come away
      const F = (x: number, y: number, inset = 0) => [x, y, sz * (zb + ((zt - zb) * (y - y0)) / (y1 - y0) - inset)];
      const N = [0, 0.12, sz];
      mb.quadRaw([F(-0.5, y0, 0.024), F(0.5, y0, 0.024), F(0.5, y1, 0.024), F(-0.5, y1, 0.024)], UV(uo, 0, uo + 1, 2.2), 'jp_tsuchi', 0xc8b8a0, 1, 0, 0, N);
      const sa = (v + (sz > 0 ? 0 : 1)) % 2 ? 'jp_dobei_skin_b' : 'jp_dobei_skin', sb = sa === 'jp_dobei_skin' ? 'jp_dobei_skin_b' : 'jp_dobei_skin';
      // the lime skin, laid as rects with UVs from their position (lower and upper sheets), so a hole can be left
      const skin = (xa: number, xb: number, ya: number, yb: number) => {
        for (const [lo, hi, tex, du, col] of [[y0, ym, sa, 0, 0xf4f0e6], [ym, y1, sb, 0.5, 0xfaf8f0]] as const) {
          const a = Math.max(ya, lo), b = Math.min(yb, hi); if (b <= a) continue;
          const va = (a - lo) / (hi - lo), vb = (b - lo) / (hi - lo), ua = uo + du + xa + 0.5, ub = uo + du + xb + 0.5;
          mb.quadRaw([F(xa, a), F(xb, a), F(xb, b), F(xa, b)], [[ua, va], [ub, va], [ub, vb], [ua, vb]], tex, col, 1, 0, 0, N);
        }
      };
      if ((v + sz + 3) % 2 === 0) {
        // a big piece of the skin has come away: the clay and its straw at the broken rim, the bamboo lath bared
        // in the middle, the lime's own thickness showing round the edge
        const hx0 = -0.3 + (v % 2) * 0.1, hx1 = hx0 + 0.5, hy0 = 0.6, hy1 = 1.24;
        skin(-0.5, hx0, y0, y1); skin(hx1, 0.5, y0, y1); skin(hx0, hx1, y0, hy0); skin(hx0, hx1, hy1, y1);
        mb.quadRaw([F(hx0 + 0.06, hy0 + 0.07, 0.014), F(hx1 - 0.07, hy0 + 0.07, 0.014), F(hx1 - 0.07, hy1 - 0.08, 0.014), F(hx0 + 0.06, hy1 - 0.08, 0.014)], UV(0, 0, 1.4, 2), 'jp_komai', 0xffffff, 1, 0, 0, N);
        const lip = (p0: number[], p1: number[], n: number[]) => mb.quadRaw([p0, p1, [p1[0], p1[1], p1[2] - sz * 0.024], [p0[0], p0[1], p0[2] - sz * 0.024]], UV(0, 0, 1, 0.1), 'jp_shikkui', 0xb8ac94, 1, 0, 0, n);
        lip(F(hx0, hy0), F(hx1, hy0), [0, 1, 0]); lip(F(hx1, hy1), F(hx0, hy1), [0, -1, 0]);
        lip(F(hx0, hy1), F(hx0, hy0), [1, 0, 0]); lip(F(hx1, hy0), F(hx1, hy1), [-1, 0, 0]);
        // straw ends sticking out of the broken clay
        for (let k = 0; k < 7; k++) { const t = hashf(k, sz + 20, sd), side = k % 4, px = side < 2 ? hx0 + t * (hx1 - hx0) : side === 2 ? hx0 + 0.02 : hx1 - 0.02, py = side === 0 ? hy0 + 0.03 : side === 1 ? hy1 - 0.03 : hy0 + t * (hy1 - hy0); const a = F(px, py, 0.016), b = F(px + (hashf(k, 21, sd) - 0.5) * 0.08, py + (hashf(k, 22, sd) - 0.5) * 0.08, -0.004); rod(mb, a[0], a[1], a[2], b[0], b[1], b[2], 0.004, 3, 'jp_straw', { color: 0xd8bc70 }); }
      } else skin(-0.5, 0.5, y0, y1);
      // a deep crack running down from under the cap, jagged
      let cx = -0.3 + hashf(1, sz + 3, sd) * 0.6, cy = y1 - 0.05;
      for (let j = 0; j < 7; j++) {
        const nx = cx + (hashf(j, sz + 5, sd) - 0.45) * 0.14, ny = cy - 0.12 - hashf(j, sz + 6, sd) * 0.1, w = 0.012 - j * 0.0012;
        const a = F(cx, cy, -0.003), b = F(nx, ny, -0.003);
        mb.quadRaw([[a[0] - w, a[1], a[2]], [b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]], [a[0] + w, a[1], a[2]]], UV(0, 0, 1, 1), 'q_void', 0x2a2018, 1, 0, 0, N);
        cx = nx; cy = ny;
      }
      // moss creeping up from the footing, ferns in the joint at the foot
      { const mh = 0.26 + hashf(1, sz + 7, sd) * 0.14, mu = uo + (sz > 0 ? 0 : 0.5); mb.quadRaw([F(-0.5, y0 - 0.01, -0.004), F(0.5, y0 - 0.01, -0.004), F(0.5, y0 + mh, -0.004), F(-0.5, y0 + mh, -0.004)], UV(mu, 0, mu + 1, 1), 'jp_moss_band', 0xffffff, 1, 0, 0, N); }
      for (let k = 0; k < 2; k++) fern(mb, -0.3 + k * 0.55 + hashf(k, sz + 10, sd) * 0.1, 0.05, sz * 0.34, 0.26, sd + k + sz * 5, { n: 5, sway: 0.6, lod: 0 });
    }
    for (const sx of [-0.5, 0.5]) mb.quadRaw([[sx, y0, -zb], [sx, y0, zb], [sx, y1, zt], [sx, y1, -zt]], UV(0, 0, 0.5, 2), 'jp_shikkui', 0xe0dace, 1, 0, 0, [sx * 2, 0, 0]);
    // the cap: a little roof of grey tiles, round tiles in rows down both slopes, discs at the eaves, the ridge
    const ry = y1 + 0.26, ey = y1 + 0.06, ez = 0.42;
    mb.box(0, y1 - 0.02, 0, 1.0, 0.07, 0.48, 'jp_wood_old', { color: 0x5a4a3c, bevel: false });
    for (const sz of [-1, 1]) {
      mb.quadRaw([[-0.5, ry, 0], [0.5, ry, 0], [0.5, ey, sz * ez], [-0.5, ey, sz * ez]], UV(0, 0, 1.5, 0.7), 'jp_kawara', 0x8a8e96, 1, 0, 0, [0, 1, sz * 0.5]);
      for (let i = 0; i < 6; i++) {
        const x = -0.5 + (i + 0.5) / 6;
        rod(mb, x, ry + 0.015, sz * 0.02, x, ey + 0.02, sz * (ez + 0.01), 0.026, 6, 'jp_kawara', { color: 0x7a7e88 });
        mb.cylinderZ(x, ey + 0.015, sz * (ez + 0.012), 0.03, 0.022, 8, 'jp_kawara', { color: 0x5e626c });
      }
    }
    mb.box(0, ry - 0.05, 0, 1.0, 0.08, 0.13, 'jp_kawara', { color: 0x4a4e58, bevel: false });
    mb.cylinderX(0, ry + 0.04, 0, 0.05, 1.0, 8, 'jp_kawara', { color: 0x565a64 });
    // one stretch in three has a face under the lime: two plaster lids, swollen and almost shut, set too far apart
    // and too low, and in the slit of each a wet eye, looking along the wall at whoever is walking it
    if (v % 3 === 1) {
      const sz = 1, ey = 1.22, zf = sz * (zb + ((zt - zb) * (ey - y0)) / (y1 - y0));
      for (const ex of [-0.27, 0.27]) {
        mb.push(); mb.translate(ex, ey, zf - 0.006); mb.rotateX(-0.03);
        mb.push(); mb.scale(1.6, 1, 0.5); mb.sphere(0, 0, 0, 0.075, 12, 8, 'jp_dobei_skin', { color: 0xf0ebe0 }); mb.pop();
        mb.translate(0, 0, 0.022); mb.rotateY(-ex * 0.8);
        eyeball(mb, 0.045, 0x2a1e14, { pupil: 'round', ir: 0.5, white: 0xf0e0d0 });
        mb.push(); mb.rotateX(-0.25); mb.scale(1.25, 1, 1); eyelid(mb, 0.045, 'jp_dobei_skin', 0xf4f0e6); mb.pop();
        mb.push(); mb.rotateX(2.25); mb.scale(1.25, 1, 1); eyelid(mb, 0.045, 'jp_dobei_skin', 0xe8e2d4); mb.pop();
        mb.pop();
        for (let k = 0; k < 4; k++) { const a = k * 1.6 + (ex > 0 ? 0.4 : 0); tube(mb, [[ex + Math.cos(a) * 0.1, ey + Math.sin(a) * 0.06, zf + 0.002], [ex + Math.cos(a) * 0.17, ey + Math.sin(a) * 0.11 - 0.01, zf + 0.001], [ex + Math.cos(a + 0.3) * 0.24, ey + Math.sin(a + 0.3) * 0.16, zf]], 0.003, 'jp_tsuchi', { color: 0x6a5a48, rs: 3 }); }
      }
    }
  },
});
// ================================================================ station
defObj({
  key: 'jp_rails', name: 'Rails', w: 1, d: 1, height: 0.15, block: 'none', sound: 'metal', noShadow: true,
  tags: [...T, 'rail'],
  desc: 'Two rails on wooden sleepers in ballast, running north into the fog. They hum. There is no train.',
  model: (mb) => {
    // ballast with loose stones, two creosoted sleepers with tie plates and spikes, then the rails in true
    // profile (foot, web, head), the running top polished bright, weeds between
    mb.box(0, -0.02, 0, 1.0, 0.07, 1.0, 'jp_gravel', { color: 0x8a8478, bevel: false });
    for (let k = 0; k < 16; k++) { const x = -0.46 + hashf(k, 1, 37820) * 0.92, z = -0.46 + hashf(k, 2, 37820) * 0.92; rockBlob(mb, x, 0.04, z, 0.035 + hashf(k, 3, 37820) * 0.025, 0.03, 0.03, 37821 + k, 'jp_granite', 5, 2, { color: [0x9a968a, 0x7a766a, 0xaaa69a][k % 3] }); }
    for (let k = 0; k < 2; k++) {
      const z = -0.25 + k * 0.5;
      mb.box(0, 0.04, z, 1.0, 0.08, 0.2, 'jp_wood_old', { color: 0x5a4a3a });
      mb.box(-0.3 + k * 0.4, 0.119, z + 0.03, 0.18, 0.004, 0.008, 'q_void', { color: 0x1a140e, bevel: false });
      for (const x of [-0.36, 0.36]) {
        mb.box(x, 0.12, z, 0.16, 0.012, 0.12, 'metal_rusty', { color: 0x6a5040 });
        for (const dx of [-0.065, 0.065]) { mb.box(x + dx, 0.132, z, 0.018, 0.012, 0.018, 'metal_dark', { bevel: false }); mb.box(x + dx * 0.8, 0.144, z, 0.03, 0.006, 0.02, 'metal_rusty', { color: 0x5a4030, bevel: false }); }
      }
    }
    for (const x of [-0.36, 0.36]) {
      mb.box(x, 0.132, 0, 0.1, 0.014, 1.0, 'metal_rusty', { color: 0x7a6050, bevel: false });
      mb.box(x, 0.146, 0, 0.022, 0.05, 1.0, 'metal_rusty', { color: 0x8a6a54, bevel: false });
      mb.box(x, 0.196, 0, 0.056, 0.028, 1.0, 'metal_rusty', { color: 0x9a7a62, bevel: false });
      mb.box(x, 0.224, 0, 0.04, 0.003, 1.0, 'metal_brushed', { color: 0xe8e8ec, bevel: false, emissive: 0.08 });
    }
    for (let k = 0; k < 3; k++) weed(mb, -0.1 + k * 0.12, 0.03, -0.42 + k * 0.4, 0.2 + (k % 2) * 0.08, 38020 + k, { n: 6, color: k % 2 ? 0x5a8a34 : 0x7a8a3a, sway: 0.6 });
  },
});
defObj({
  key: 'jp_tram', name: 'The Last Train', w: 2, d: 6, height: 3.4, block: 'solid', blocksSight: true, tall: true, sound: 'metal', hp: 99999,
  tags: [...T, 'vehicle', 'train'],
  light: { color: 0xffd8a0, intensity: 0.9, radius: 5.5, y: 1.8, kind: 'bulb', power: false },
  desc: 'A single old two-tone car standing at the platform with its doors open and its lights on, the same car you came in. It will go back. It is waiting for you. It will not wait forever.',
  model: (mb) => {
    // a Showa single car: green below the waist, cream above, a canvas roof with ventilators and a pantograph,
    // bogies with spoked wheels and leaf springs, a row of lit windows with straps and seat backs behind,
    // the platform door open on warm light, three-pane ends with a headlamp, a blank destination blind,
    // tail lamps and a lifeguard grille
    const W = 1.15, L = 2.95, sill = 1.3, eave = 2.5;
    // underframe and the two bogies
    mb.box(0, 0.42, 0, 2.0, 0.22, 5.7, 'metal_dark', { color: 0x2a2a28 });
    for (const z of [-1.95, 1.95]) {
      mb.box(0, 0.22, z, 1.7, 0.16, 1.5, 'metal_dark', { color: 0x1e1e1c });
      for (const dz of [-0.5, 0.5]) for (const x of [-0.82, 0.82]) {
        mb.cylinderX(x, 0.3, z + dz, 0.29, 0.07, 14, 'metal_dark', { color: 0x3a3a38 });
        mb.cylinderX(x + Math.sign(x) * 0.04, 0.3, z + dz, 0.12, 0.04, 10, 'metal_brushed', { color: 0x8a8a84 });
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; rod(mb, x + Math.sign(x) * 0.04, 0.3, z + dz, x + Math.sign(x) * 0.04, 0.3 + Math.sin(a) * 0.24, z + dz + Math.cos(a) * 0.24, 0.012, 3, 'metal_dark'); }
      }
      for (const x of [-0.9, 0.9]) {
        mb.box(x, 0.36, z, 0.06, 0.08, 1.3, 'metal_dark', { color: 0x2a2a28 });
        for (let k = 0; k < 4; k++) mb.box(x, 0.24 + k * 0.025, z, 0.08, 0.018, 0.5 - k * 0.08, 'metal_rusty', { color: 0x4a3e34, bevel: false });
        mb.cylinder(x, 0.4, z - 0.25, 0.04, 0.12, 6, 'metal_brushed', { color: 0x6a6a64 }); mb.cylinder(x, 0.4, z + 0.25, 0.04, 0.12, 6, 'metal_brushed', { color: 0x6a6a64 });
      }
    }
    // the body: green lower panels with a belt rail, cream upper, rain gutter, canvas roof
    mb.box(0, 0.53, 0, 2 * W, sill - 0.53, 2 * L, { sides: 'jp_tram_green', top: 'jp_tram_green', north: 'jp_tram_green', south: 'jp_tram_green' }, { bevel: 0.04 });
    mb.box(0, sill - 0.02, 0, 2 * W + 0.04, 0.07, 2 * L + 0.04, 'metal_painted_green', { color: 0xd8c898 });
    mb.box(0, 0.53, 0, 2 * W + 0.03, 0.06, 2 * L + 0.03, 'metal_dark', { color: 0x2a3a2e });
    // window band: posts between panes, panes are lit from inside
    const panes = 8, pz0 = -2.35, pw = 0.5;
    for (const sd of [-1, 1]) {
      for (let k = 0; k <= panes; k++) {
        const z = pz0 + k * 0.6 - 0.05;
        mb.box(sd * W, sill + 0.05, z, 0.06, eave - sill - 0.05, 0.1, 'jp_tram_cream', { bevel: false });
      }
      for (let k = 0; k < panes; k++) {
        const z = pz0 + k * 0.6 + 0.25, door = sd > 0 && (k === 3 || k === 4);
        if (door) continue;
        mb.box(sd * (W - 0.01), sill + 0.06, z, 0.02, 0.86, pw, 'jp_tram_win', { fit: true, emissive: 0.75, bevel: false });
        mb.box(sd * (W + 0.005), sill + 0.5, z, 0.012, 0.025, pw, 'jp_tram_cream', { bevel: false });
      }
      mb.box(sd * W, sill + 0.92, 0, 0.06, eave - sill - 0.92, 2 * L, 'jp_tram_cream', { bevel: false });
      mb.box(sd * (W + 0.03), eave - 0.04, 0, 0.05, 0.04, 2 * L, 'metal_dark', { color: 0x3a3a34, bevel: false });
      // a little number plate as pixel marks, and the rivet line of the belt
      mb.box(sd * (W + 0.012), 0.82, -1.9, 0.01, 0.12, 0.3, 'plastic_white', { color: 0xf0e8d0, bevel: false });
      for (let k = 0; k < 3; k++) mb.box(sd * (W + 0.018), 0.86, -1.98 + k * 0.08, 0.004, 0.05, 0.04, 'q_void', { color: 0x1a2a1e, bevel: false });
    }
    // the open platform door: the warm vestibule, a grab pole, a step
    mb.box(W - 0.02, 0.55, 0.1, 0.03, 1.85, 1.0, 'plastic_white', { color: 0xffd8a0, emissive: 0.85, bevel: false });
    mb.box(W - 0.3, 0.55, 0.1, 0.02, 1.9, 1.0, 'jp_tram_win', { fit: true, emissive: 0.6, bevel: false });
    rod(mb, W - 0.06, 0.6, -0.36, W - 0.06, 2.3, -0.36, 0.018, 6, 'metal_brushed', { color: 0xd8d0b8 });
    mb.box(W + 0.12, 0.4, 0.1, 0.22, 0.05, 0.9, 'metal_dark', { color: 0x4a4a44 });
    for (const dz of [-0.62, 0.82]) mb.box(W + 0.01, 0.55, dz, 0.04, 1.95, 0.42, 'jp_tram_green', { bevel: false });
    // the canvas roof: a low barrel in three bands, ventilators down the ridge, gutters
    mb.box(0, eave, 0, 2 * W + 0.08, 0.1, 2 * L + 0.08, 'jp_tram_roof', { bevel: 0.03 });
    mb.box(0, eave + 0.1, 0, 2 * W - 0.4, 0.12, 2 * L - 0.1, 'jp_tram_roof', { bevel: 0.05 });
    mb.box(0, eave + 0.22, 0, 1.2, 0.08, 2 * L - 0.3, 'jp_tram_roof', { bevel: 0.03 });
    for (let k = 0; k < 5; k++) { const z = -2.0 + k * 1.0; mb.box(0, eave + 0.3, z, 0.36, 0.12, 0.3, 'metal_grey', { color: 0x8a8c84 }); mb.box(0, eave + 0.42, z, 0.42, 0.03, 0.36, 'metal_grey', { color: 0x6a6c64 }); }
    // the pantograph: insulators, the folding diamond frame, the collector shoe, the wire it reaches for
    for (const x of [-0.35, 0.35]) for (const z of [-0.45, 0.45]) { mb.cylinder(x, eave + 0.3, z - 0.6, 0.035, 0.1, 6, 'porcelain', { color: 0x8a5a3a }); mb.cylinder(x, eave + 0.4, z - 0.6, 0.045, 0.02, 6, 'porcelain', { color: 0x8a5a3a }); }
    mb.box(0, eave + 0.42, -0.6, 0.8, 0.04, 0.9, 'metal_dark', { color: 0x2a2a28 });
    const pY = eave + 0.44;
    for (const x of [-0.3, 0.3]) { rod(mb, x, pY, -1.0, x * 0.4, pY + 0.42, -0.6, 0.016, 4, 'metal_dark'); rod(mb, x, pY, -0.2, x * 0.4, pY + 0.42, -0.6, 0.016, 4, 'metal_dark'); rod(mb, x * 0.4, pY + 0.42, -0.6, x * 0.9, pY + 0.82, -0.6, 0.014, 4, 'metal_dark'); }
    mb.box(0, pY + 0.82, -0.6, 1.4, 0.04, 0.06, 'metal_brushed', { color: 0x9a9a94 });
    for (const x of [-0.72, 0.72]) rod(mb, x, pY + 0.84, -0.6, x * 1.12, pY + 0.78, -0.6, 0.012, 3, 'metal_brushed');
    // the two ends: three panes, a lit centre, the headlamp on the roof, a blank blind, tail lamps, coupler, guard
    for (const e of [-1, 1]) {
      const z = e * L;
      for (const x of [-0.72, 0, 0.72]) mb.box(x, sill + 0.06, z + e * 0.005, x ? 0.6 : 0.66, 0.86, 0.02, 'jp_tram_win', { fit: true, emissive: x ? 0.6 : 0.8, bevel: false });
      for (const x of [-1.05, -0.36, 0.36, 1.05]) mb.box(x, sill + 0.04, z + e * 0.01, 0.1, eave - sill - 0.04, 0.03, 'jp_tram_cream', { bevel: false });
      mb.box(0, sill + 0.92, z + e * 0.01, 2 * W, eave - sill - 0.92, 0.03, 'jp_tram_cream', { bevel: false });
      mb.box(0, eave - 0.36, z + e * 0.03, 0.9, 0.24, 0.04, 'metal_dark', { color: 0x1a1a18 });
      mb.box(0, eave - 0.33, z + e * 0.052, 0.82, 0.18, 0.004, 'plastic_white', { emissive: 0.75, color: 0xf8f0e0, bevel: false });
      mb.cylinderZ(0, eave + 0.2, z + e * 0.04, 0.16, 0.16, 12, 'metal_painted_green', { color: 0x2e5a3e });
      mb.cylinderZ(0, eave + 0.2, z + e * 0.125, 0.12, 0.01, 12, 'glass', { emissive: e < 0 ? 1.0 : 0.5, color: 0xfff4d0 });
      for (const x of [-0.85, 0.85]) { mb.cylinderZ(x, 0.95, z + e * 0.02, 0.06, 0.05, 10, 'glass', { emissive: e > 0 ? 0.9 : 0.3, color: e > 0 ? 0xff3020 : 0xffe8b0 }); }
      mb.box(0, 0.5, z + e * 0.12, 0.2, 0.14, 0.24, 'metal_dark', { color: 0x2a2a28 });
      mb.box(0, 0.25, z + e * 0.18, 1.7, 0.06, 0.06, 'metal_rusty', { color: 0x3a3a34 });
      for (let k = 0; k < 7; k++) rod(mb, -0.75 + k * 0.25, 0.12, z + e * 0.24, -0.75 + k * 0.25, 0.42, z + e * 0.14, 0.012, 3, 'metal_dark');
      mb.box(0, 0.12, z + e * 0.24, 1.6, 0.04, 0.04, 'metal_dark', { color: 0xe8c040 });
      // wipers, and grab handles beside the end
      rod(mb, -0.15, sill + 0.15, z + e * 0.03, -0.45, sill + 0.7, z + e * 0.03, 0.006, 3, 'metal_dark');
      for (const x of [-1.12, 1.12]) rod(mb, x, 0.8, z - e * 0.02, x, 1.6, z - e * 0.02, 0.014, 4, 'metal_brushed', { color: 0xd8d0b8 });
    }
  },
});
defObj({
  key: 'jp_station_clock', name: 'Station Clock', w: 1, d: 1, height: 3.2, block: 'solid', sound: 'metal',
  tags: [...T, 'station'],
  desc: 'A round clock on an iron post. Twelve minutes to seven. Its second hand moves and its minute hand does not.',
  model: (mb) => {
    // a cast-iron post on a granite plinth: fluted shaft, collars, a scrolled bracket, and a double-faced
    // clock in a bezel under a little cap and finial
    mb.box(0, 0, 0, 0.42, 0.14, 0.42, 'jp_granite', { color: 0xb8b4a8 });
    mb.cylinder(0, 0.14, 0, 0.13, 0.12, 12, 'metal_painted_green', { rTop: 0.09, color: 0x3a6a4a });
    mb.cylinder(0, 0.26, 0, 0.09, 0.05, 12, 'metal_painted_green', { color: 0x2e5a3e });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; rod(mb, Math.cos(a) * 0.058, 0.3, Math.sin(a) * 0.058, Math.cos(a) * 0.05, 2.5, Math.sin(a) * 0.05, 0.014, 4, 'metal_painted_green', { color: 0x3a6a4a }); }
    mb.cylinder(0, 0.3, 0, 0.055, 2.25, 8, 'metal_painted_green', { color: 0x2a5038 });
    for (const y of [1.2, 2.45]) { mb.cylinder(0, y, 0, 0.08, 0.05, 12, 'metal_painted_green', { color: 0x2e5a3e }); mb.cylinder(0, y + 0.05, 0, 0.065, 0.02, 12, 'metal_brass', { color: 0xc8a050 }); }
    mb.cylinder(0, 2.5, 0, 0.06, 0.24, 10, 'metal_painted_green', { rTop: 0.04, color: 0x3a6a4a });
    // the scroll bracket under the clock
    for (const s of [-1, 1]) {
      const pts: number[][] = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([s * (0.04 + t * 0.2), 2.6 + Math.sin(t * Math.PI) * 0.06 + t * 0.1, 0]); }
      for (let i = 0; i < 6; i++) rod(mb, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], 0.012, 4, 'metal_painted_green', { color: 0x2e5a3e });
      torus(mb, s * 0.24, 2.66, 0, 0.03, 0.008, 8, 3, 'metal_painted_green', { color: 0x2e5a3e });
    }
    mb.cylinderZ(0, 2.97, 0, 0.29, 0.14, 18, 'metal_painted_green', { color: 0x2e5a3e });
    for (const z of [0.07, -0.07]) { mb.push(); mb.translate(0, 2.97, z); mb.rotateX(Math.PI / 2); torus(mb, 0, 0, 0, 0.275, 0.018, 18, 4, 'metal_brass', { color: 0xc8a050 }); mb.pop(); }
    for (const z of [0.0705, -0.0705]) mb.box(0, 2.72, z, 0.5, 0.5, 0.002, 'jp_clock', { fit: true, emissive: 0.55, bevel: false });
    mb.cylinder(0, 3.25, 0, 0.1, 0.06, 10, 'metal_painted_green', { rTop: 0.03, color: 0x2e5a3e });
    mb.sphere(0, 3.33, 0, 0.035, 8, 5, 'metal_brass', { color: 0xd8b060 });
  },
});
