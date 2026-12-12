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
import { defObj } from '../../world/objects';
import { defFloor, defWall, wallpaperId, WALL_H } from '../../world/defs';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { FLOOR_GLOSS } from '../../gfx/wetmap';
import { makeRamp, mixHex, ph, tileFbm, hashf, fillNoise, woodFill, rod, torus, rockBlob, disc, discY } from './b_common';
import type { PixelCanvas } from '../../gfx/pixel';
import type { ModelBuilder, TexSpec } from '../../gfx/modelBuilder';

const T = ['kisaragi', 'jp'];
type MB = ModelBuilder;
const WALL_PX = Math.round(WALL_H * 32);

// ================================================================ painters
function leafBlob(pc: PixelCanvas, base: number, seed: number, holes = 0.06, dots: number[] = [], dotN = 6, spread = 0.55) {
  pc.wrap = false;
  const R = makeRamp(base, 6, { hueShift: 0.06, spread });
  const W = pc.w, H = pc.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x + 0.5 - W / 2) / (W / 2), dy = (y + 0.5 - H / 2) / (H / 2);
    const d = Math.pow(Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dy), 2.6), 1 / 2.6);
    const n = tileFbm(x, y, W, H, 4, 2, seed);
    if (d > 0.97 - n * 0.42) continue;
    if (d < 0.8 && tileFbm(x, y, W, H, 6, 1, seed + 3) > 1 - holes) continue;
    const cx = Math.floor((x + (Math.floor(y / 3) % 2) * 1.5) / 3), cy = Math.floor(y / 3);
    const lv = hashf(cx, cy, seed);
    const lx = (x + (Math.floor(y / 3) % 2) * 1.5) % 3, ly = y % 3;
    let k = 1 + Math.floor(lv * 2.6) + (lx < 1 && ly < 1 ? 1 : 0) - (lx >= 2 && ly >= 2 ? 1 : 0);
    k += Math.round((0.5 - y / H) * 1.6) + (n > 0.55 ? 1 : 0);
    pc.set(x, y, R[Math.max(0, Math.min(5, k))]);
  }
  for (let k = 0; k < dots.length * dotN; k++) {
    const x = Math.floor(hashf(k, 1, seed) * W), y = Math.floor(hashf(k, 2, seed) * H);
    if (pc.alpha(x, y) > 0) { pc.set(x, y, dots[k % dots.length]); if (x + 1 < W && pc.alpha(x + 1, y) > 0) pc.set(x + 1, y, mixHex(dots[k % dots.length], 0x000000, 0.25)); }
  }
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
    // moss creeping out of the gutter seam and a few fallen leaves
    pc.each((x, y) => { const n = tileFbm(x, y, 32, 32, 4, 2, 37013); if (n > 0.74) pc.set(x, y, mixHex(0x4a6a2a, 0x6a8a3a, ph(x, y, 9))); });
    for (let k = 0; k < 7; k++) { const x = Math.floor(hashf(k, 1, 37014) * 30), y = Math.floor(hashf(k, 2, 37014) * 30); const c = [0xc8401e, 0xe06a1a, 0xd8a02a][k % 3]; pc.set(x, y, c); pc.set(x + 1, y, c); pc.set(x, y + 1, mixHex(c, 0, 0.3)); }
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
    for (let k = 0; k < 9; k++) {
      const x = Math.floor(hashf(k, 1, 37033) * 30), y = Math.floor(hashf(k, 2, 37033) * 30);
      const c = [0xd0401e, 0xe8781e, 0xb02a1e, 0xe0b02a][k % 4];
      stamp(pc, x, y, ['.a.', 'aaa', '.b.'], { a: c, b: mixHex(c, 0x000000, 0.35) });
    }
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
    for (let k = 0; k < 6; k++) { const x = Math.floor(hashf(k, 1, 37053) * 30), y = Math.floor(hashf(k, 2, 37053) * 30); pc.set(x, y, 0xc8501e); pc.set(x + 1, y + 1, 0xa83a1a); }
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
  A.add('jp_pondbed', 32, 32, (pc) => {
    const R = makeRamp(0x4e5a3a, 6, { spread: 0.5 });
    fillNoise(pc, R, 0.5, 0.2, 3, 37081, 0.14);
    for (let k = 0; k < 14; k++) { const x = Math.floor(hashf(k, 1, 37082) * 30), y = Math.floor(hashf(k, 2, 37082) * 30); pc.ellipse(x, y, 1.4, 1, 0x8a8a7a); pc.set(x, y, 0xb0aea0); }
  });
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
  A.add('jp_net', 16, 16, (pc) => { pc.wrap = true; pc.each((x, y) => { if ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0) pc.set(x, y, 0x1e5ab8); }); });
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
});

// ================================================================ floors and walls
defFloor({ key: 'jp_road', name: 'Old Asphalt', tex: ['jp_road', 'jp_road_b'], sound: 'concrete', outdoor: true, rotate: true });
defFloor({ key: 'jp_stone', name: 'Granite Setts', tex: ['jp_stone'], sound: 'tile', outdoor: true, side: 'jp_ishigaki' });
defFloor({ key: 'jp_moss', name: 'Moss', tex: ['jp_moss'], sound: 'grass', outdoor: true, rotate: true, forage: 'grass' });
defFloor({ key: 'jp_gravel', name: 'Raked Gravel', tex: ['jp_gravel'], sound: 'gravel', outdoor: true });
defFloor({ key: 'jp_earth', name: 'Packed Earth', tex: ['jp_earth'], sound: 'dirt', outdoor: true, rotate: true, diggable: true });
defFloor({ key: 'jp_tatami', name: 'Tatami', tex: ['jp_tatami'], sound: 'carpet', flammable: 0.5 });
defFloor({ key: 'jp_doma', name: 'Shop Floor', tex: ['jp_doma'], sound: 'concrete' });
defFloor({ key: 'jp_pond', name: 'Pond Shallows', tex: ['jp_pondbed'], sound: 'water', outdoor: true, water: 'shallow', tainted: true, slow: 0.65, wet: 0.02, cold: -3, side: 'jp_ishigaki' });
defFloor({ key: 'jp_pond_deep', name: 'Deep Pond', tex: ['jp_pondbed'], sound: 'deep', outdoor: true, water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -5, side: 'jp_ishigaki' });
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
    mb.box(0, 0, 0, 2, 0.4, 2, 'jp_granite_moss', { bevel: false });
    mb.box(0, 0.4, 0, 1.8, 3.3, 1.8, { sides: 'jp_mushiko', top: 'jp_cedar' }, { color: 0xffffff, bevel: false });
    mb.box(0, 0.4, 0, 1.84, 1.2, 1.84, 'jp_lacquer', { bevel: false });
    // the namako tiles: diagonal grid on the lower walls
    for (let k = -3; k <= 3; k++) { rod(mb, -0.92 + 0.26 * (k + 3), 0.42, 0.93, -0.92 + 0.26 * (k + 3) + 0.26, 1.58, 0.93, 0.012, 4, 'plastic_white'); }
    mb.box(0, 0.4, 0.93, 0.7, 1.8, 0.08, 'metal_rusty', { color: 0x6a5a4a });
    mb.box(0.2, 1.2, 0.98, 0.1, 0.2, 0.03, 'metal_brass');
    mb.box(0, 2.6, 0.92, 0.5, 0.45, 0.05, 'jp_lacquer');
    gable(mb, 0, 1.8, 1.8, 3.7, 4.6, 0.25);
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
    mb.box(0, 0, 0, 0.12, 2.1, 0.12, 'jp_cedar', { color: 0x7a5a40 });
    mb.box(0.2, 1.98, 0, 0.5, 0.07, 0.07, 'jp_cedar', { color: 0x6a4a30 });
    chochin(mb, 0.38, 1.25, 0, 0.15, 0.55, (s.v ?? 0) % 2 ? 'jp_chochin' : 'jp_chochin_w', 0.9);
    mb.box(0, 0, 0, 0.3, 0.1, 0.3, 'jp_granite');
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
    for (const y of [5.4, 6.15]) { mb.box(0, y, 0, 1.7, 0.09, 0.09, 'metal_dark'); for (const x of [-0.7, -0.25, 0.25, 0.7]) { mb.cylinder(x, y + 0.09, 0, 0.035, 0.12, 6, 'porcelain', { color: 0xe8e4d8 }); } }
    for (const s2 of [-1, 1]) rod(mb, 0, 4.9, 0.06, s2 * 0.55, 5.4, 0.06, 0.02, 4, 'metal_dark');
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
    const v = s.v ?? 0, tint = [0xffffff, 0xffe8e0, 0xe0f0ff][v % 3];
    mb.box(0, 0.05, 0, 0.92, 1.8, 0.8, { sides: 'jp_vend_side', top: 'metal_grey', south: 'jp_vend_side', north: 'metal_grey' }, { color: tint });
    mb.box(0, 0.12, 0.41, 0.84, 1.66, 0.02, 'jp_vend', { fit: true, emissive: 0.85 });
    mb.box(0, 1.7, 0.42, 0.9, 0.12, 0.04, 'plastic_white', { emissive: 0.6, color: 0xffd0c8 });
    mb.box(0, 0.05, 0, 0.96, 0.06, 0.84, 'metal_dark');
    // a recycle bin beside it, cans in it
    mb.cylinder(0.62, 0.0, 0.18, 0.15, 0.55, 10, 'plastic_blue', { color: 0x3a6ac8 });
    mb.cylinder(0.62, 0.55, 0.18, 0.16, 0.04, 10, 'plastic_white');
    for (let k = 0; k < 3; k++) mb.cylinder(0.58 + k * 0.04, 0.59, 0.14 + (k % 2) * 0.06, 0.03, 0.08, 6, 'metal_brushed', { color: [0xd83a2a, 0x2a5aa8, 0xe8b830][k] });
  },
});
defObj({
  key: 'jp_postbox', name: 'Post Box', w: 1, d: 1, height: 1.35, block: 'solid', sound: 'metal', hp: 1500,
  tags: [...T, 'street'],
  container: { capacity: 6, kind: 'mailbox', loot: 'jp_letters' },
  desc: 'A round red post box on a short neck. The last collection was at 18:48. It is still 18:48.',
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.12, 0.45, 8, 'metal_dark');
    mb.cylinder(0, 0.45, 0, 0.25, 0.8, 14, 'plastic_red', { color: 0xd8301e });
    mb.sphere(0, 1.25, 0, 0.25, 14, 5, 'plastic_red', { color: 0xd8301e, sy: 0.4 });
    mb.box(0, 1.0, 0.24, 0.26, 0.04, 0.03, 'metal_dark');
    mb.box(0, 0.72, 0.245, 0.18, 0.14, 0.01, 'plastic_white', { color: 0xf4f0e4 });
  },
});
defObj({
  key: 'jp_bicycle', name: 'Bicycle', w: 1, d: 1, height: 1.05, block: 'low', sound: 'metal', movable: 18, variant: STATE_V,
  tags: [...T, 'street', 'vehicle'],
  desc: 'A step-through shopping bicycle with a wire basket and a bell. Its tyres are flat and its seat is warm.',
  model: (mb, s) => {
    const c = [0xc83a2a, 0x2a5a8a, 0xe8e0c8, 0x3a6a3a][(s.v ?? 0) % 4];
    mb.push(); mb.rotateY(0.15);
    // wheels stand vertical: build them in a rotated frame
    for (const x of [-0.5, 0.5]) { mb.push(); mb.translate(x, 0.32, 0); mb.rotateX(Math.PI / 2); torus(mb, 0, 0, 0, 0.29, 0.025, 14, 4, 'rubber_black'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; rod(mb, -Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28, 0.004, 3, 'metal_brushed'); } mb.pop(); }
    rod(mb, -0.5, 0.32, 0, -0.05, 0.38, 0, 0.022, 5, 'metal_painted_green', { color: c });
    rod(mb, -0.05, 0.38, 0, 0.42, 0.85, 0, 0.022, 5, 'metal_painted_green', { color: c });
    rod(mb, -0.12, 0.85, 0, -0.05, 0.38, 0, 0.022, 5, 'metal_painted_green', { color: c });
    rod(mb, 0.5, 0.32, 0, 0.42, 0.95, 0, 0.02, 5, 'metal_brushed');
    rod(mb, 0.42, 0.95, -0.25, 0.42, 0.95, 0.25, 0.015, 5, 'metal_brushed');
    mb.box(-0.14, 0.86, 0, 0.22, 0.06, 0.12, 'leather_black');
    // the basket and the rear carrier
    mb.box(0.58, 0.72, 0, 0.3, 0.22, 0.34, 'jp_net', { color: 0xc8ccd0 });
    mb.box(-0.48, 0.66, 0, 0.32, 0.03, 0.18, 'metal_brushed');
    mb.cylinder(0.38, 0.96, 0.2, 0.025, 0.02, 8, 'metal_brushed');
    mb.pop();
  },
});
defObj({
  key: 'jp_trash_bags', name: 'Trash Bags', w: 1, d: 1, height: 0.7, block: 'low', sound: 'plastic', variant: STATE_V,
  tags: [...T, 'trash'], container: { capacity: 8, kind: 'trash', loot: 'jp_trash' },
  desc: 'Bags put out for collection under a blue crow net, weighted with a brick. Something has been at one of them from the inside.',
  model: (mb, s) => {
    const n = 3 + ((s.v ?? 0) % 3);
    for (let k = 0; k < n; k++) {
      const a = k * 2.1, r = 0.12 + (k % 2) * 0.12;
      rockBlob(mb, Math.cos(a) * r, 0, Math.sin(a) * r, 0.2 + (k % 3) * 0.04, 0.38 + (k % 2) * 0.1, 0.18, 37400 + k, 'jp_bag', 7, 4, { flat: 0.2 });
      mb.cylinder(Math.cos(a) * r, 0.36 + (k % 2) * 0.1, Math.sin(a) * r, 0.03, 0.08, 5, 'jp_bag', { rTop: 0.05 });
    }
    mb.box(0, 0.5, 0, 0.95, 0.02, 0.9, 'jp_net', { skip: ['bottom'] });
    mb.box(0.35, 0.0, 0.35, 0.2, 0.1, 0.1, 'stone_rough', { color: 0xb05a3a });
  },
});
defObj({
  key: 'jp_trash_station', name: 'Garbage Station', w: 2, d: 1, height: 1.15, block: 'solid', sound: 'metal',
  tags: [...T, 'trash'], container: { capacity: 14, kind: 'trash', loot: 'jp_trash' },
  desc: 'A folding wire cage for the neighbourhood\'s bags, a collection calendar wired to it in pictures. The day it shows is the day it always shows.',
  model: (mb) => {
    for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) mb.box(x, 0, z, 0.04, 1.1, 0.04, 'metal_painted_green');
    for (const f of [[0, 0.46, 1.9, 0.02], [0, -0.46, 1.9, 0.02]] as const) mb.box(f[0], 0.05, f[1], f[2], 1.0, f[3], 'jp_net', { color: 0x6a9a6a });
    mb.box(0, 1.1, 0, 1.94, 0.04, 0.96, 'metal_painted_green');
    for (let k = 0; k < 5; k++) rockBlob(mb, -0.7 + k * 0.35, 0, (k % 2) * 0.15 - 0.05, 0.2, 0.42 + (k % 3) * 0.08, 0.2, 37410 + k, 'jp_bag', 7, 4, { flat: 0.2 });
    mb.box(0.5, 0.6, 0.48, 0.32, 0.4, 0.01, 'jp_rule_6', { fit: true, color: 0xe8e8e8 });
  },
});
defObj({
  key: 'jp_beer_crates', name: 'Beer Crates', w: 1, d: 1, height: 1.0, block: 'low', sound: 'plastic', movable: 8, variant: STATE_V,
  tags: [...T, 'crate'], container: { capacity: 6, kind: 'crate', loot: 'jp_crate' },
  desc: 'Yellow plastic crates stacked by a back door, a few brown bottles still in them.',
  model: (mb, s) => {
    const n = 2 + ((s.v ?? 0) % 2);
    for (let k = 0; k < n; k++) {
      const y = k * 0.3, r = (k % 2) * 0.2;
      mb.push(); mb.rotateY(r - 0.1);
      mb.box(0, y, 0, 0.48, 0.3, 0.36, { sides: 'jp_crate', top: 'jp_crate', bottom: 'jp_crate' }, { color: [0xffffff, 0xffe0c0, 0xe0f0c0][k % 3] });
      if (k === n - 1) for (let i = 0; i < 4; i++) mb.cylinder(-0.15 + (i % 2) * 0.3, y + 0.3, -0.08 + Math.floor(i / 2) * 0.16, 0.035, 0.14, 6, 'glass_dark', { color: 0x6a3a1a });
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
    mb.box(-0.1, 0, 0, 0.5, 0.38, 0.42, 'cardboard', { color: 0xd8b888 });
    mb.box(-0.05, 0.38, 0.02, 0.36, 0.3, 0.32, 'cardboard', { color: 0xc8a878 });
    mb.box(-0.05, 0.6, 0.18, 0.37, 0.02, 0.02, 'plastic_white');
    mb.push(); mb.translate(0.3, 0, 0.1); mb.rotateZ(-0.25 - (v % 2) * 0.1); mb.box(0, 0, 0, 0.05, 0.75, 0.6, 'cardboard', { color: 0xb89868 }); mb.pop();
    for (let k = 0; k < 3; k++) mb.box(0.3 + k * 0.02, 0.05 + k * 0.2, 0.1, 0.06, 0.006, 0.62, 'plastic_white', { color: 0xd8c8a0 });
  },
});
defObj({
  key: 'jp_umbrella_broken', name: 'Broken Umbrella', w: 1, d: 1, height: 0.5, block: 'none', sound: 'plastic', movable: 1, variant: STATE_V,
  tags: [...T, 'umbrella', 'trash'],
  desc: 'An umbrella left at the roadside, blown inside out, ribs snapped, its canopy torn. It lies very still. The handle is pointing at you.',
  model: (mb, s) => {
    const v = s.v ?? 0, paper = v % 2 === 1;
    mb.push(); mb.rotateY(v * 1.3); mb.rotateZ(1.2);
    rod(mb, 0, -0.1, 0, 0, 0.85, 0, 0.012, 5, paper ? 'jp_cedar' : 'metal_brushed');
    rod(mb, 0, -0.1, 0, 0.06, -0.18, 0, 0.016, 5, paper ? 'jp_lacquer' : 'plastic_black');
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, bent = (k * 3 + v) % 4 === 0;
      const ex = Math.cos(a) * 0.42, ez = Math.sin(a) * 0.42, ey = bent ? 0.95 : 0.58;
      rod(mb, 0, 0.85, 0, ex * (bent ? 0.4 : 1), ey, ez * (bent ? 0.4 : 1), 0.006, 3, 'metal_dark');
      if (k % 3 !== 1) { const a2 = (k + 1) / 8 * Math.PI * 2; mb.quadRaw([[0, 0.85, 0], [0, 0.85, 0], [Math.cos(a2) * 0.42, 0.58, Math.sin(a2) * 0.42], [ex, ey, ez]], [[0.5, 0], [0.5, 0], [1, 1], [0, 1]], paper ? 'jp_janome' : 'jp_vinyl', 0xffffff, 1, 0); }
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
    const pots: [number, number, number, string, number][] = [[-0.25, -0.15, 0.13, 'jp_leaf_maple', 0.38], [0.18, -0.2, 0.11, 'jp_hydrangea', 0.32], [-0.05, 0.22, 0.15, 'q_leaf_oak_b', 0.36], [0.3, 0.2, 0.09, 'jp_leaf_cherry', 0.24]];
    pots.forEach(([x, z, r, leaf, h], i) => {
      mb.cylinder(x, 0, z, r * 0.8, r * 1.4, 10, 'porcelain', { rTop: r, color: [0xa85a3a, 0x3a5a7a, 0x8a6a4a, 0xd8d0c0][(i + v) % 4] });
      mb.cylinder(x, r * 1.35, z, r * 0.92, 0.02, 10, 'jp_earth');
      mb.push(); mb.translate(x, r * 1.4, z); mb.box(0, 0, 0, h * 1.1, h, h * 1.1, leaf, { fit: true, sway: 0.5 }); mb.pop();
    });
    // the morning glory canes
    for (let k = 0; k < 3; k++) rod(mb, -0.05 + k * 0.04, 0.2, 0.22, -0.1 + k * 0.08, 0.95, 0.18, 0.006, 3, 'straw');
  },
});
defObj({
  key: 'jp_drain', name: 'Gutter Cover', w: 1, d: 1, height: 0.05, block: 'none', sound: 'ceramic', noShadow: true, variant: STATE_V,
  tags: [...T, 'street', 'drain'],
  desc: 'Concrete covers over the roadside gutter, a slotted iron grate every few metres. Water runs underneath, and something that is not water runs along with it.',
  model: (mb, s) => {
    const grate = (s.v ?? 0) % 2 === 1;
    if (grate) { mb.box(0, 0, 0, 0.42, 0.03, 0.9, 'metal_rusty', { color: 0x5a4a3a }); for (let k = -3; k <= 3; k++) mb.box(0, 0.031, k * 0.12, 0.38, 0.002, 0.04, 'q_void'); }
    else mb.box(0, 0, 0, 0.42, 0.04, 0.96, 'jp_granite', { color: 0xc8c4b8 });
    mb.box(0.24, 0, 0, 0.05, 0.05, 1.0, 'jp_granite_moss');
  },
});
defObj({
  key: 'jp_bench', name: 'Wooden Bench', w: 2, d: 1, height: 0.5, block: 'low', sit: true, sound: 'wood', surface: 0.45, movable: 22,
  tags: [...T, 'seat'],
  desc: 'A slatted bench under the eaves, grey with weather. A cushion has been left on it, still dented.',
  model: (mb) => {
    for (let k = 0; k < 4; k++) mb.box(0, 0.4, -0.18 + k * 0.12, 1.8, 0.04, 0.1, 'jp_wood_old');
    for (const x of [-0.75, 0.75]) { mb.box(x, 0, 0, 0.08, 0.4, 0.42, 'jp_cedar', { color: 0x6a5a48 }); }
    mb.box(0.5, 0.44, 0, 0.4, 0.06, 0.38, 'fabric_red', { color: 0xa83a2a });
  },
});
defObj({
  key: 'jp_tanuki', name: 'Tanuki Statue', w: 1, d: 1, height: 1.0, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'statue'],
  desc: 'A glazed earthenware tanuki in a straw hat with a sake flask and an IOU. Its belly is warm. It was facing the other way a moment ago.',
  model: (mb) => {
    rockBlob(mb, 0, 0, 0, 0.3, 0.55, 0.28, 37451, 'porcelain', 9, 5, { color: 0x8a6a4a, jit: 0.02 });
    mb.sphere(0, 0.2, 0.12, 0.2, 10, 6, 'porcelain', { color: 0xd8c8a8 });
    mb.sphere(0, 0.68, 0.02, 0.2, 10, 6, 'porcelain', { color: 0x7a5a3a });
    mb.sphere(0, 0.65, 0.18, 0.06, 6, 4, 'porcelain', { color: 0x2a1a10 });
    for (const x of [-0.08, 0.08]) { mb.sphere(x, 0.73, 0.17, 0.04, 6, 4, 'porcelain', { color: 0xf4ecd8 }); mb.sphere(x, 0.73, 0.2, 0.018, 4, 3, 'porcelain', { color: 0x1a1010 }); }
    mb.cylinder(0, 0.82, 0, 0.28, 0.04, 12, 'straw', { rTop: 0.1 });
    mb.cylinder(0, 0.86, 0, 0.1, 0.1, 10, 'straw', { rTop: 0.04 });
    mb.cylinder(0.26, 0.15, 0.08, 0.07, 0.25, 8, 'porcelain', { color: 0xd8b878, rTop: 0.03 });
    mb.box(-0.22, 0.3, 0.16, 0.12, 0.16, 0.02, 'paper', { color: 0xf4ecd8 });
  },
});
defObj({
  key: 'jp_jizo', name: 'Jizō', w: 1, d: 1, height: 0.9, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'statue', 'shrine'],
  desc: 'A little stone bodhisattva at the roadside in a red bib and a knitted cap, a cup of water and a rice ball at its feet. The guardian of travellers and lost children. Its bib is new. The knitting is still warm.',
  model: (mb, s) => {
    mb.box(0, 0, 0, 0.42, 0.14, 0.38, 'jp_granite_moss');
    mb.cylinder(0, 0.14, 0, 0.14, 0.42, 9, 'jp_granite', { rTop: 0.12 });
    mb.sphere(0, 0.64, 0, 0.12, 9, 6, 'jp_granite');
    mb.cylinder(0, 0.36, 0.01, 0.15, 0.2, 9, 'jp_bib', { rTop: 0.12, caps: false });
    mb.sphere(0, 0.7, 0, 0.115, 8, 4, 'fabric_red', { color: 0xc82a22, sy: 0.75 });
    rod(mb, 0.1, 0.18, 0.08, 0.14, 0.62, 0.1, 0.01, 4, 'jp_cedar');
    mb.cylinder(-0.13, 0.14, 0.13, 0.04, 0.05, 8, 'porcelain', { color: 0xf4f0e4 });
    mb.sphere(0.12, 0.16, 0.13, 0.04, 6, 4, 'porcelain', { color: 0xf8f4ec, sy: 0.9 });
    if ((s.v ?? 0) % 2) mb.box(0.12, 0.13, 0.13, 0.05, 0.03, 0.04, 'jp_lacquer');
  },
});
defObj({
  key: 'jp_rain_barrel', name: 'Water Barrel', w: 1, d: 1, height: 0.9, block: 'solid', sound: 'wood',
  tags: [...T, 'water'], water: { tainted: true, capacity: 60 },
  desc: 'A wooden rain barrel with a long-handled ladle across it. The water is very still, and in it the sky is a little darker than the sky.',
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.3, 0.8, 12, 'jp_wood_old', { rTop: 0.33 });
    for (const y of [0.12, 0.66]) mb.cylinder(0, y, 0, 0.32, 0.04, 12, 'metal_dark', { caps: false });
    mb.cylinder(0, 0.74, 0, 0.3, 0.01, 12, 'glass_dark', { color: 0x3a4a5a });
    rod(mb, -0.35, 0.82, -0.05, 0.35, 0.82, 0.08, 0.01, 4, 'jp_cedar');
    mb.cylinder(-0.25, 0.8, -0.04, 0.05, 0.06, 8, 'jp_cedar');
  },
});
defObj({
  key: 'jp_fire_buckets', name: 'Fire Buckets', w: 1, d: 1, height: 0.9, block: 'low', sound: 'metal',
  tags: [...T, 'street'], container: { capacity: 3, kind: 'bin' },
  desc: 'Red fire buckets stacked in a pyramid on a stand. There is water in the bottom one.',
  model: (mb) => {
    mb.box(0, 0, 0, 0.66, 0.06, 0.36, 'jp_cedar');
    const P: [number, number][] = [[-0.2, 0.06], [0.2, 0.06], [0, 0.34]];
    for (const [x, y] of P) { mb.cylinder(x, y, 0, 0.11, 0.26, 10, 'plastic_red', { rTop: 0.14, color: 0xd8301e }); mb.cylinder(x, y + 0.13, 0.13, 0.04, 0.05, 6, 'plastic_white'); }
    mb.cylinder(0, 0.62, 0, 0.14, 0.02, 10, 'plastic_red', { color: 0xd8301e });
  },
});
defObj({
  key: 'jp_furin', name: 'Wind Chime', w: 1, d: 1, height: 2.4, block: 'none', onWall: true, sound: 'glass', dynamic: true,
  tags: [...T, 'chime'],
  desc: 'A glass wind chime under the eave, a paper strip hanging from its clapper. It rings when there is no wind.',
  model: (mb) => {
    rod(mb, 0, 2.38, -0.45, 0, 2.38, -0.3, 0.008, 3, 'metal_dark');
    mb.sphere(0, 2.18, -0.3, 0.07, 10, 6, 'glass', { color: 0xd8f0ff, sy: 0.9 });
    rod(mb, 0, 2.15, -0.3, 0, 1.98, -0.3, 0.003, 3, 'plastic_white');
    mb.box(0, 1.76, -0.3, 0.05, 0.2, 0.004, 'paper', { color: 0xf0e8d8, sway: 1 });
  },
});
defObj({
  key: 'jp_signboard', name: 'Stand Sign', w: 1, d: 1, height: 1.1, block: 'low', sound: 'wood', movable: 6, variant: STATE_V,
  tags: [...T, 'sign'],
  desc: 'A standing wooden sign on the step, painted with a picture of what is sold inside.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (const z of [-0.12, 0.12]) { mb.push(); mb.translate(0, 0, z); mb.rotateX(z > 0 ? -0.18 : 0.18); mb.box(0, 0, 0, 0.5, 1.0, 0.03, 'jp_wood_old'); mb.box(0, 0.25, z > 0 ? 0.02 : -0.02, 0.36, 0.56, 0.005, ['jp_sign_a', 'jp_sign_b', 'jp_sign_c'][v % 3], { fit: true }); mb.pop(); }
  },
});
defObj({
  key: 'jp_laundry', name: 'Laundry Pole', w: 2, d: 1, height: 1.9, block: 'low', sound: 'fabric', dynamic: true, variant: STATE_V,
  tags: [...T, 'fabric'],
  desc: 'A bamboo pole on two stands with the washing out: a child\'s shirt, towels, a cotton yukata. It has been out all night. It is still damp.',
  model: (mb, s) => {
    for (const x of [-0.9, 0.9]) { mb.box(x, 0, 0, 0.05, 1.8, 0.05, 'metal_brushed'); mb.box(x, 0, 0, 0.4, 0.05, 0.05, 'metal_brushed'); }
    mb.cylinderX(-0.95, 1.78, 0, 0.022, 1.9, 6, 'jp_bamboo');
    const items: [number, number, number, number][] = [[-0.6, 0.5, 0.42, 0xe8e4d8], [-0.08, 0.36, 0.55, 0x3a5a9a], [0.38, 0.4, 0.38, 0xf0c8c8], [0.75, 0.22, 0.3, 0xffffff]];
    items.forEach(([x, w, h, c], i) => { mb.box(x, 1.76 - h, 0, w, h, 0.01, i === 1 ? 'jp_noren' : 'towel', { color: c, sway: 0.8 }); });
    for (let k = 0; k < 6; k++) mb.box(-0.8 + k * 0.32, 1.75, 0, 0.02, 0.05, 0.03, 'plastic_white', { color: [0xe8b830, 0x3a8ac8, 0xd84a6a][k % 3] });
  },
});
defObj({
  key: 'jp_well', name: 'Old Well', w: 1, d: 1, height: 2.2, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'water'], water: { tainted: true, capacity: 400 },
  desc: 'A stone well with a wooden cover and a pulley on a frame, a bucket on its rope. The cover is off. The rope goes down further than the rope is long.',
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.45, 0.7, 12, 'jp_granite_moss', { caps: false });
    mb.cylinder(0, 0.7, 0, 0.47, 0.06, 12, 'jp_granite');
    mb.cylinder(0, 0.4, 0, 0.36, 0.01, 12, 'q_void');
    for (const x of [-0.42, 0.42]) mb.box(x, 0.7, 0, 0.08, 1.4, 0.08, 'jp_cedar', { color: 0x6a5040 });
    mb.box(0, 2.08, 0, 1.0, 0.08, 0.1, 'jp_cedar', { color: 0x5a4030 });
    roof(mb, 0, 1.2, -0.45, 2.3, 0.45, 2.0, true, 'jp_kawara');
    mb.cylinderZ(0, 1.95, -0.04, 0.07, 0.08, 10, 'metal_dark');
    rod(mb, 0.07, 1.95, 0, 0.07, 0.9, 0.12, 0.006, 3, 'jp_straw');
    mb.cylinder(0.05, 0.76, 0.3, 0.1, 0.18, 9, 'jp_wood_old', { rTop: 0.12 });
    mb.box(-0.25, 0.76, -0.15, 0.6, 0.04, 0.5, 'jp_wood_old');
  },
});

// ================================================================ nature
function trunk(mb: MB, h: number, r: number, lean = 0.1, tex = 'q_bark', color = 0xffffff) {
  mb.cylinder(0, 0, 0, r, h * 0.5, 8, tex, { rTop: r * 0.82, caps: false, color });
  rod(mb, 0, h * 0.48, 0, lean, h, lean * 0.4, r * 0.8, 7, tex, { color });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.5; mb.push(); mb.translate(Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 0.9); mb.rotateY(-a); mb.rotateZ(0.6); mb.box(0, -0.05, 0, r * 0.7, r * 1.6, r * 0.6, tex, { color }); mb.pop(); }
}
function clump(mb: MB, x: number, y: number, z: number, s: number, h: number, tex: string, sway = 0.6, rot = 0) {
  mb.push(); mb.translate(x, y, z); if (rot) mb.rotateY(rot); mb.box(0, 0, 0, s, h, s, tex, { fit: true, sway }); mb.pop();
}
const TREES: [string, string, number, string, string, string][] = [
  ['jp_tree_maple', 'Japanese Maple', 4.2, 'jp_leaf_maple', 'jp_leaf_maple_b', 'A maple gone red to the last leaf. The leaves come down a few at a time, and never seem to land.'],
  ['jp_tree_persimmon', 'Persimmon Tree', 4.6, 'jp_leaf_persim', 'jp_leaf_persim', 'A persimmon heavy with orange fruit that nobody has picked. Leave the last one on the branch for the crows: the house that takes the last one is taken.'],
  ['jp_tree_cherry', 'Cherry Tree', 4.4, 'jp_leaf_cherry', 'jp_leaf_cherry', 'A cherry in full blossom out of season, petals drifting off it in a wind that is not blowing. They say the blossom is pale because of what is under the roots.'],
  ['jp_tree_pine', 'Black Pine', 4.4, 'jp_leaf_pine', 'jp_leaf_pine', 'A black pine trained for a century into clouds of needles on crooked arms, propped on a crutch of bamboo.'],
];
for (const [key, name, H, la, lb, desc] of TREES) {
  defObj({
    key, name, w: 1, d: 1, height: H, block: 'solid', foliage: true, tall: true, sound: 'wood', flammable: 0.5, hp: 3000,
    tags: [...T, 'tree', 'nature'], variant: STATE_V, desc,
    model: (mb, s) => {
      const v = s.v ?? 0, rt = v * 0.9;
      mb.push(); mb.rotateY(rt);
      if (key === 'jp_tree_pine') {
        trunk(mb, 2.4, 0.14, 0.5, 'q_bark', 0x9a8a7a);
        rod(mb, 0.3, 1.8, 0.1, 1.3, 2.4, 0.2, 0.06, 5, 'q_bark'); rod(mb, 0.2, 2.2, 0, -0.9, 2.9, -0.2, 0.06, 5, 'q_bark');
        for (const [x, y, z, sz] of [[1.35, 2.35, 0.2, 1.1], [-0.95, 2.85, -0.2, 1.0], [0.5, 3.4, 0.05, 1.2], [0.2, 2.1, 0.5, 0.8]] as const) { mb.push(); mb.translate(x, y, z); mb.box(0, 0, 0, sz * 1.3, sz * 0.45, sz, la, { fit: true, sway: 0.35 }); mb.pop(); }
        rod(mb, 1.3, 0, 0.2, 1.3, 2.3, 0.2, 0.025, 4, 'jp_bamboo');
      } else {
        const lean = key === 'jp_tree_cherry' ? 0.4 : 0.15;
        trunk(mb, 2.2, key === 'jp_tree_persimmon' ? 0.17 : 0.15, lean, 'q_bark', key === 'jp_tree_cherry' ? 0x8a6a6a : 0xffffff);
        rod(mb, lean, 1.7, 0, 0.9, 2.5, 0.3, 0.06, 5, 'q_bark'); rod(mb, lean, 1.9, 0, -0.7, 2.7, -0.3, 0.06, 5, 'q_bark'); rod(mb, lean, 2.0, 0, 0.1, 3.0, -0.6, 0.05, 5, 'q_bark');
        clump(mb, lean, 2.35, 0.05, 1.9, 1.25, la, 0.5, 0.2);
        clump(mb, 0.8, 2.25, 0.35, 1.3, 1.0, lb, 0.6, 0.6);
        clump(mb, -0.7, 2.45, -0.35, 1.35, 1.05, lb, 0.6, -0.4);
        clump(mb, -0.25, 2.25, 0.6, 1.1, 0.85, la, 0.7, 0.9);
        clump(mb, 0.2, 3.15, -0.15, 1.35, 1.0, la, 0.8, 0.5);
        if (key === 'jp_tree_persimmon') for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.5 + (k % 3) * 0.3; mb.sphere(Math.cos(a) * r, 2.0 + (k % 4) * 0.35, Math.sin(a) * r + 0.3, 0.07, 6, 4, 'plastic_yellow', { color: 0xf07a1a }); }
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
    // a buttressed trunk, two people round, and branches out over the road (south)
    mb.cylinder(0, 0, 0, 0.62, 2.6, 12, 'q_bark', { rTop: 0.5, caps: false, color: 0x8a7a6a });
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; mb.push(); mb.translate(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); mb.rotateY(-a); mb.rotateZ(0.55); mb.box(0, -0.1, 0, 0.36, 0.9, 0.3, 'q_bark', { color: 0x7a6a5a }); mb.pop(); }
    rod(mb, 0, 2.4, 0, 0.3, 4.2, 0.1, 0.42, 9, 'q_bark', { color: 0x8a7a6a });
    rod(mb, 0.1, 3.4, 0, 1.6, 4.4, 2.2, 0.2, 7, 'q_bark'); rod(mb, 0.1, 3.6, 0, -1.8, 4.6, 1.4, 0.18, 7, 'q_bark');
    rod(mb, 0.2, 3.8, 0, 2.0, 5.0, -0.8, 0.16, 7, 'q_bark'); rod(mb, 0.1, 4.0, 0, -1.2, 5.6, -1.2, 0.15, 7, 'q_bark');
    rod(mb, 1.6, 4.4, 2.2, 1.9, 4.4, 3.4, 0.09, 5, 'q_bark');
    for (const [x, y, z, s2, h] of [[0.2, 4.2, 0.2, 3.4, 2.1], [1.7, 4.2, 2.4, 2.6, 1.6], [-1.8, 4.4, 1.3, 2.4, 1.6], [2.0, 4.8, -0.8, 2.2, 1.5], [-1.2, 5.3, -1.2, 2.3, 1.6], [0.4, 5.8, 0.4, 2.6, 1.5], [1.0, 3.9, 3.3, 1.8, 1.2]] as const) clump(mb, x, y, z, s2, h, 'jp_leaf_camphor', 0.35, x);
    // the shimenawa and its zigzag paper shide
    torus(mb, 0, 1.6, 0, 0.66, 0.07, 16, 5, 'jp_straw');
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; mb.push(); mb.translate(Math.cos(a) * 0.72, 1.18, Math.sin(a) * 0.72); mb.rotateY(-a + Math.PI / 2); mb.box(0, 0, 0, 0.12, 0.36, 0.005, 'jp_shide', { fit: true, sway: 0.5 }); mb.pop(); }
    // an old well-bucket rope still hanging from the road branch
    rod(mb, 1.85, 4.4, 3.2, 1.85, 2.9, 3.2, 0.012, 3, 'jp_straw');
  },
});
defObj({
  key: 'jp_bamboo', name: 'Bamboo', w: 1, d: 1, height: 6.0, block: 'solid', foliage: true, tall: true, sound: 'wood', variant: STATE_V,
  tags: [...T, 'plant', 'nature'],
  desc: 'A clump of tall bamboo, creaking against itself. Inside the grove it is always a little darker and a little greener.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (let k = 0; k < 5; k++) {
      const a = k * 2.3 + v, r = 0.15 + (k % 3) * 0.12, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 4.6 + ((k * 7 + v) % 5) * 0.3;
      rod(mb, x, 0, z, x * 2 + 0.1, h, z * 2, 0.045, 6, 'jp_bamboo');
      clump(mb, x * 2 + 0.1, h - 1.1, z * 2, 1.1, 1.4, 'jp_bamboo_leaf', 0.9, a);
      clump(mb, x * 1.6, h - 2.2, z * 1.6, 0.8, 0.9, 'jp_bamboo_leaf', 0.8, a + 1);
    }
  },
});
defObj({
  key: 'jp_hydrangea', name: 'Hydrangea', w: 1, d: 1, height: 1.1, block: 'low', foliage: true, sound: 'fabric', variant: STATE_V,
  tags: [...T, 'plant', 'nature', 'flower'],
  desc: 'A hydrangea bush in heavy blue and violet heads. Its colour depends on what is in the soil.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    clump(mb, 0, 0, 0, 0.95, 0.85, 'jp_hydrangea', 0.35, v);
    clump(mb, 0.15, 0.35, -0.1, 0.7, 0.7, 'jp_hydrangea', 0.45, v + 1);
    for (let k = 0; k < 6; k++) { const a = k * 1.1 + v; mb.sphere(Math.cos(a) * 0.38, 0.55 + (k % 3) * 0.15, Math.sin(a) * 0.38, 0.11, 7, 5, 'jp_hydrangea', { color: [0x8aa8ff, 0xc88ae8, 0xa8c8ff][k % 3] }); }
  },
});
defObj({
  key: 'jp_higanbana', name: 'Spider Lilies', w: 1, d: 1, height: 0.55, block: 'none', foliage: true, sound: 'fabric', noShadow: true, variant: STATE_V,
  tags: [...T, 'plant', 'nature', 'flower'],
  desc: 'Red spider lilies, the flowers of the equinox and of graves. No leaves, just the stalk and the red. They grow where the dead are.',
  model: (mb, s) => {
    for (let k = 0; k < 7; k++) { const a = k * 2.2 + (s.v ?? 0), r = 0.12 + (k % 3) * 0.12; mb.cross(Math.cos(a) * r, 0, Math.sin(a) * r, 0.34, 0.5 + (k % 2) * 0.08, 'jp_higanbana', { rot: a, sway: 0.7 }); }
  },
});
defObj({
  key: 'jp_reeds', name: 'Reeds', w: 1, d: 1, height: 1.4, block: 'none', foliage: true, sound: 'fabric', noShadow: true, variant: STATE_V,
  tags: [...T, 'plant', 'nature'],
  desc: 'Reeds and bulrushes at the water\'s edge. They move against the wind.',
  model: (mb, s) => { for (let k = 0; k < 4; k++) { const a = k * 1.7 + (s.v ?? 0); mb.cross(Math.cos(a) * 0.2, -0.1, Math.sin(a) * 0.2, 0.55, 1.3 + (k % 2) * 0.2, 'jp_reed', { rot: a, sway: 0.9 }); } },
});
defObj({
  key: 'jp_lilypads', name: 'Lily Pads', w: 1, d: 1, height: 0.05, block: 'none', sound: 'fabric', noShadow: true, variant: STATE_V,
  tags: [...T, 'plant', 'nature', 'water'],
  desc: 'Lily pads on the pond, one pink flower open. Under them the water is very deep, and something is holding the stems.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (let k = 0; k < 5; k++) { const a = k * 2.5 + v, r = 0.1 + (k % 3) * 0.14; mb.flat(Math.cos(a) * r, -0.04, Math.sin(a) * r, 0.34 - (k % 2) * 0.1, 0.34 - (k % 2) * 0.1, 'jp_lily', { rot: a }); }
    if (v % 2 === 0) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mb.push(); mb.translate(0.05, -0.02, 0.05); mb.rotateY(a); mb.rotateX(0.6); mb.box(0, 0, 0.04, 0.05, 0.01, 0.1, 'plastic_white', { color: 0xf8b8d0 }); mb.pop(); }
  },
});
defObj({
  key: 'jp_rock', name: 'Mossy Rock', w: 1, d: 1, height: 0.7, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'rock', 'nature'],
  desc: 'A garden rock gone green with moss, set where it was set three hundred years ago.',
  model: (mb, s) => { const v = s.v ?? 0; rockBlob(mb, 0, 0, 0, 0.42, 0.62 - (v % 3) * 0.12, 0.38, 37500 + v, 'jp_granite_moss', 8, 5, { flat: 0.3 }); if (v % 2) rockBlob(mb, 0.3, 0, 0.25, 0.18, 0.2, 0.16, 37510 + v, 'jp_granite', 6, 3); },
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
    for (const x of [-0.46, 0.46]) { mb.cylinder(x, 0, 0, 0.065, 2.3, 9, 'jp_torii', { color: c }); mb.cylinder(x, 0, 0, 0.08, 0.2, 9, 'jp_lacquer'); }
    mb.box(0, 1.9, 0, 1.1, 0.08, 0.08, 'jp_torii', { color: c });
    mb.box(0, 2.25, 0, 1.3, 0.1, 0.14, 'jp_torii', { color: c });
    mb.box(0, 2.35, 0, 1.4, 0.07, 0.16, 'jp_lacquer');
    mb.box(0.3, 0.9, 0.07, 0.06, 0.6, 0.004, 'jp_lacquer');
  },
});
defObj({
  key: 'jp_stone_lantern', name: 'Stone Lantern', w: 1, d: 1, height: 1.9, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'shrine', 'lantern', 'light'],
  light: { color: 0xffa860, intensity: 0.95, radius: 4.4, y: 1.15, kind: 'fire', flicker: 0.18, power: false },
  desc: 'A granite tōrō, lichen on its hat, a candle burning in its fire box behind paper. Nobody lights them. They are always lit.',
  model: (mb, s) => {
    const m = (s.v ?? 0) % 2 ? 'jp_granite_moss' : 'jp_granite';
    mb.box(0, 0, 0, 0.6, 0.16, 0.6, m);
    mb.cylinder(0, 0.16, 0, 0.11, 0.7, 8, 'jp_granite');
    mb.box(0, 0.86, 0, 0.5, 0.12, 0.5, m);
    mb.box(0, 0.98, 0, 0.4, 0.34, 0.4, 'jp_granite');
    mb.box(0, 1.03, 0.2, 0.22, 0.24, 0.02, 'jp_shoji', { emissive: 1.0, color: 0xffd090 });
    mb.box(0.2, 1.03, 0, 0.02, 0.24, 0.16, 'jp_shoji', { emissive: 0.8, color: 0xffd090 });
    mb.push(); mb.translate(0, 1.32, 0); mb.cylinder(0, 0, 0, 0.42, 0.22, 6, m, { rTop: 0.08 }); mb.pop();
    mb.sphere(0, 1.62, 0, 0.08, 6, 4, 'jp_granite', { sy: 1.3 });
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
    mb.box(0, 0, 0, 0.9, 0.7, 0.55, 'jp_cedar', { color: 0x8a5a3a });
    for (let k = -3; k <= 3; k++) { mb.push(); mb.translate(k * 0.11, 0.78, 0); mb.rotateZ(0); mb.cylinderZ(0, 0, -0.27, 0.035, 0.54, 4, 'jp_cedar', { color: 0x9a6a44 }); mb.pop(); }
    mb.box(0, 0.68, 0, 0.94, 0.06, 0.59, 'metal_brass', { color: 0xa88a40 });
    mb.box(0, 0.3, 0.28, 0.4, 0.18, 0.01, 'metal_brass', { color: 0xd8b048 });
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
    for (const x of [-0.42, 0.42]) mb.box(x, 0, 0, 0.07, 1.5, 0.07, 'jp_cedar', { color: 0x7a5a40 });
    for (const y of [0.7, 1.0, 1.3]) {
      rod(mb, -0.42, y, 0, 0.42, y, 0, 0.006, 3, 'metal_dark');
      for (let k = 0; k < 9; k++) { const x = -0.36 + k * 0.09; mb.box(x, y - 0.03, 0, 0.03, 0.06, 0.03, 'paper', { color: 0xfaf6ee }); mb.box(x, y - 0.1, 0.005, 0.012, 0.06, 0.005, 'paper', { color: 0xeeeae0, sway: 0.4 }); }
    }
    mb.box(0, 0.0, 0.2, 0.3, 0.6, 0.2, 'jp_cedar', { color: 0x8a5a3a });
    mb.cylinder(0, 0.6, 0.2, 0.06, 0.2, 6, 'jp_cedar', { color: 0xc8a070 });
  },
});
defObj({
  key: 'jp_hokora', name: 'Hokora', w: 1, d: 1, height: 1.5, block: 'solid', sound: 'wood', variant: STATE_V,
  tags: [...T, 'shrine', 'ritual'], interact: ['jp_offer'],
  container: { capacity: 4, kind: 'box', loot: 'jp_offerings' },
  desc: 'A tiny shrine the size of a doll\'s house on a stone post, its doors open a crack, a pair of foxes and a cup of sake in front. Leave something. It notices what you leave.',
  model: (mb, s) => {
    mb.box(0, 0, 0, 0.36, 0.7, 0.36, 'jp_granite_moss');
    mb.box(0, 0.7, 0, 0.5, 0.06, 0.45, 'jp_granite');
    mb.box(0, 0.76, -0.03, 0.36, 0.38, 0.3, 'jp_cedar', { color: 0x8a6a4a });
    mb.box(-0.08, 0.78, 0.13, 0.15, 0.3, 0.01, 'jp_koshi', { fit: true, color: 0xd8584a });
    mb.box(0.08, 0.78, 0.13, 0.15, 0.3, 0.01, 'jp_koshi', { fit: true, color: 0xd8584a });
    roof(mb, 0, 0.56, -0.25, 1.36, 0.28, 1.1, true);
    for (const x of [-0.17, 0.17]) { mb.sphere(x, 0.82, 0.18, 0.04, 6, 4, 'porcelain', { color: 0xf4f0e4, sy: 1.3 }); mb.cylinder(x, 0.86, 0.2, 0.015, 0.05, 4, 'porcelain', { color: 0xf4f0e4, rTop: 0.003 }); }
    mb.cylinder(0, 0.76, 0.2, 0.025, 0.04, 6, 'porcelain', { color: 0xf8f8f0 });
    if ((s.v ?? 0) % 2) mb.box(0, 0.76, 0.22, 0.06, 0.02, 0.04, 'plastic_white', { color: 0xc89a5a });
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
    mb.box(0, 0.9, 0, 1.0, 0.08, 0.1, 'jp_torii');
    mb.box(0, 0.45, 0, 1.0, 0.06, 0.06, 'jp_torii');
    for (const x of [-0.25, 0.25]) mb.box(x, 0.06, 0, 0.05, 0.84, 0.05, 'jp_torii');
    if (post) { mb.box(-0.5, 0, 0, 0.14, 1.05, 0.14, 'jp_torii'); mb.sphere(-0.5, 1.15, 0, 0.09, 8, 5, 'metal_brass', { color: 0x6a8a6a, sy: 1.2 }); mb.cylinder(-0.5, 1.25, 0, 0.012, 0.08, 4, 'metal_brass', { color: 0x6a8a6a }); }
  },
});
defObj({
  key: 'jp_kappa_shrine', name: 'Kappa Shrine', w: 1, d: 1, height: 1.2, block: 'solid', sound: 'ceramic', variant: STATE_V,
  tags: [...T, 'shrine', 'ritual', 'kappa'], interact: ['jp_offer'],
  container: { capacity: 4, kind: 'box', loot: 'jp_kappa_offer' },
  desc: 'A mossy stone at the pond\'s edge carved with a beaked face and a dish on its head, cucumbers left on a plate before it. Bow to the pond. It is polite. Be polite back.',
  model: (mb) => {
    rockBlob(mb, 0, 0, 0, 0.34, 0.8, 0.3, 37800, 'jp_granite_moss', 8, 5, { flat: 0.2 });
    mb.cylinder(0, 0.78, 0.02, 0.15, 0.06, 10, 'jp_granite', { rTop: 0.17 });
    mb.cylinder(0, 0.82, 0.02, 0.12, 0.01, 10, 'glass', { color: 0x7ab8c8, emissive: 0.15 });
    mb.cylinder(0, 0.55, 0.26, 0.05, 0.1, 6, 'jp_granite', { rTop: 0.01 });
    mb.box(0, 0.0, 0.42, 0.34, 0.03, 0.2, 'porcelain', { color: 0xf4f0e4 });
    for (let k = 0; k < 3; k++) { mb.push(); mb.translate(-0.08 + k * 0.08, 0.05, 0.42); mb.rotateY(0.2 * k); mb.cylinderX(-0.1, 0, 0, 0.022, 0.2, 6, 'plastic_yellow', { color: 0x3a7a2a }); mb.pop(); }
  },
});
defObj({
  key: 'jp_salt_cone', name: 'Salt Cones', w: 1, d: 1, height: 0.2, block: 'none', sound: 'ceramic', noShadow: true,
  tags: [...T, 'ritual', 'salt'],
  desc: 'Two neat cones of white salt on little plates either side of a threshold, set out to keep things from coming in. One of them has been stepped in.',
  model: (mb) => {
    for (const x of [-0.3, 0.3]) { mb.cylinder(x, 0, 0.3, 0.09, 0.015, 10, 'porcelain', { color: 0xf4f0e4 }); mb.cylinder(x, 0.015, 0.3, 0.05, 0.11, 8, 'jp_salt', { rTop: 0.005 }); }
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
  key: 'jp_nurikabe_wall', name: 'Plaster Wall', w: 1, d: 1, height: 2.6, block: 'solid', blocksSight: true, tall: true, sound: 'ceramic', brokenPassable: true, hp: 99999,
  tags: [...T, 'nurikabe'], variant: (s) => (s.broken ? 'b' : 'a'), interact: ['jp_tap_wall'],
  desc: 'A wall. It was not here before. It is old plaster, warm, faintly damp, the height of a man and a half, and it goes on to either side further than you can walk. Going round does not work.',
  model: (mb, s) => {
    if (s.broken) { for (let k = 0; k < 6; k++) rockBlob(mb, -0.4 + k * 0.16, 0, (k % 2) * 0.2 - 0.1, 0.12, 0.08, 0.1, 37900 + k, 'jp_mushiko', 5, 3, { color: 0xe8dcc0 }); return; }
    mb.box(0, 0, 0, 1.04, 2.55, 0.5, { sides: 'jp_mushiko', top: 'jp_granite_moss', south: 'jp_mushiko', north: 'jp_mushiko' }, { color: 0xf0e4c8, uvScale: 1, bevel: false });
    mb.box(0, 0, 0, 1.06, 0.3, 0.54, 'jp_ishigaki');
    mb.box(0, 2.5, 0, 1.1, 0.12, 0.6, 'jp_kawara');
  },
});
// ================================================================ station
defObj({
  key: 'jp_rails', name: 'Rails', w: 1, d: 1, height: 0.15, block: 'none', sound: 'metal', noShadow: true,
  tags: [...T, 'rail'],
  desc: 'Two rails on wooden sleepers in ballast, running north into the fog. They hum. There is no train.',
  model: (mb) => {
    mb.box(0, 0, 0, 1.0, 0.06, 1.0, 'jp_gravel', { color: 0x8a8478 });
    for (let k = 0; k < 2; k++) mb.box(0, 0.06, -0.25 + k * 0.5, 1.6, 0.06, 0.2, 'jp_wood_old', { color: 0x6a5a4a });
    for (const x of [-0.36, 0.36]) mb.box(x, 0.12, 0, 0.07, 0.07, 1.0, 'metal_rusty', { color: 0x9a8a7a });
  },
});
defObj({
  key: 'jp_tram', name: 'The Last Train', w: 2, d: 6, height: 3.4, block: 'solid', blocksSight: true, tall: true, sound: 'metal', hp: 99999,
  tags: [...T, 'vehicle', 'train'],
  light: { color: 0xffd8a0, intensity: 0.9, radius: 5.5, y: 1.8, kind: 'bulb', power: false },
  desc: 'A single old two-tone car standing at the platform with its doors open and its lights on, the same car you came in. It will go back. It is waiting for you. It will not wait forever.',
  model: (mb) => {
    mb.box(0, 0.5, 0, 2.3, 2.3, 5.9, { sides: 'jp_tram', top: 'metal_grey', north: 'metal_painted_green', south: 'metal_painted_green' }, { emissive: 0.15, bevel: false });
    mb.box(0, 2.8, 0, 2.2, 0.3, 5.8, 'metal_grey', { color: 0x9aa098 });
    mb.box(0, 0.2, 0, 2.0, 0.32, 5.6, 'metal_dark');
    for (const z of [-2.0, 2.0]) for (const x of [-0.7, 0.7]) mb.cylinderX(x - 0.05, 0.3, z, 0.25, 0.1, 10, 'metal_dark');
    // the open door on the platform side, warm light inside
    mb.box(1.16, 0.55, 0.4, 0.04, 1.95, 1.0, 'q_void', { color: 0xffd090, emissive: 0.9 });
    for (const z of [-1.4, 2.2]) mb.box(1.16, 1.6, z, 0.03, 0.6, 1.1, 'plastic_white', { color: 0xffe0a0, emissive: 0.95 });
    // the headlamp and the destination blind (blank)
    mb.cylinderZ(0, 2.2, -3.0, 0.14, 0.06, 10, 'glass', { emissive: 1.0, color: 0xfff4d0 });
    mb.box(0, 2.55, -2.98, 0.9, 0.2, 0.02, 'plastic_white', { emissive: 0.7, color: 0xf8f0e0 });
    rod(mb, 0, 3.1, 0, 0, 3.7, -0.5, 0.025, 4, 'metal_dark'); rod(mb, -0.4, 3.7, -0.5, 0.4, 3.7, -0.5, 0.025, 4, 'metal_dark');
  },
});
defObj({
  key: 'jp_station_clock', name: 'Station Clock', w: 1, d: 1, height: 3.2, block: 'solid', sound: 'metal',
  tags: [...T, 'station'],
  desc: 'A round clock on an iron post. Twelve minutes to seven. Its second hand moves and its minute hand does not.',
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.06, 2.7, 8, 'metal_painted_green');
    mb.box(0, 2.6, 0, 0.5, 0.06, 0.06, 'metal_painted_green');
    mb.cylinderZ(0, 2.95, -0.06, 0.27, 0.12, 14, 'metal_painted_green');
    for (const z of [0.065, -0.065]) mb.box(0, 2.7, z, 0.46, 0.46, 0.005, 'jp_clock', { fit: true, emissive: 0.5 });
  },
});
