// The Halcyon's south wing (src/world/gen/z_hotel.ts): the Lounge, the Buffet and the Kids' Club. Before the horror
// lands it is the warmest place on the floor: a fire in a marble fireplace, Persian rugs on polished oak, a tufted
// chesterfield and wing chairs with cushions and a knitted throw, fringed lamps, the beeswax tin and the duster left
// on a side table. The buffet keeps its dishes hot under heat lamps all night for nobody: rice, eggs, noodles, roast
// beef, sausages, potatoes, soup, curry, salad, fruit, rolls, a carving station, a dessert table, the juice fountain
// and the cereal tubes (the food: src/content/foodArt.ts; serving it: src/game/hotelWing.ts). The Kids' Club is
// bright and tidy and empty: a cartoon test card on the television, the cubbies of toys, the drawings taped up, the
// craft table set for six, and toys that are never quite where they were.
// Texture prefix: ht_ (lounge), bf_ (buffet), kc_ (kids' club)
import * as THREE from 'three';
import { defObj } from '../../world/objects';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { mixHex, ph, type PixelCanvas } from '../../gfx/pixel';
import { rod, torus, disc } from './b_common';
import { WZ } from './a_lib';
import { foodIn, lump, capsule, sheet, openTray, rimFrame, FOOD, type FoodKind } from '../foodArt';

const T = ['hotel', 'ht'];
const wrap = (v: number, n: number) => ((v % n) + n) % n;
function vn(x: number, y: number, c: number, W: number, H: number, s: number) {
  const gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy, nx = Math.max(1, Math.round(W / c)), ny = Math.max(1, Math.round(H / c));
  const h = (i: number, j: number) => ph(wrap(i, nx), wrap(j, ny), s);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(gx, gy) * (1 - sx) + h(gx + 1, gy) * sx) * (1 - sy) + (h(gx, gy + 1) * (1 - sx) + h(gx + 1, gy + 1) * sx) * sy;
}

// ================================================================ textures
/** a Persian rug: a field with a central medallion, corner spandrels, a border of guards, the pile worn at the middle */
function persian(pc: PixelCanvas, v: number) {
  const W = pc.w, H = pc.h;
  const P = [
    { field: 0x8a1a1e, fieldD: 0x6a1016, med: 0x1c2a4a, medL: 0xe8d4a8, gold: 0xd8a640, border: 0x1c2a4a, ivory: 0xeee0c0, green: 0x3a6a4a },
    { field: 0x1e3058, fieldD: 0x14203e, med: 0x8a1a1e, medL: 0xeee0c0, gold: 0xd8a640, border: 0x8a1a1e, ivory: 0xf0e4c8, green: 0x4a7a5a },
    { field: 0x2a4a3a, fieldD: 0x1a3428, med: 0x7a2a1e, medL: 0xefe2c4, gold: 0xd0a040, border: 0x6a1a1a, ivory: 0xeee0c0, green: 0x8aa860 },
  ][v % 3];
  pc.each((x, y) => {
    const u = (x + 0.5) / W - 0.5, w = (y + 0.5) / H - 0.5, e = Math.min(x, y, W - 1 - x, H - 1 - y);
    let c = (x + y) % 4 === 0 ? P.fieldD : P.field;
    // the field's lattice of small flowers
    if ((x % 8 === 4 && y % 8 === 4) || (x % 8 === 0 && y % 8 === 0)) c = P.gold;
    if (((x % 8 === 3 || x % 8 === 5) && y % 8 === 4) || ((y % 8 === 3 || y % 8 === 5) && x % 8 === 4)) c = P.green;
    // the medallion: a lozenge of rings, the pendants above and below it
    const md = Math.abs(u) * 2.1 + Math.abs(w) * 2.6;
    if (md < 0.62) c = md < 0.14 ? P.gold : md < 0.2 ? P.medL : md < 0.48 ? ((Math.floor(md * 40) % 3) ? P.med : P.medL) : md < 0.54 ? P.gold : P.ivory;
    if (Math.abs(u) < 0.03 && Math.abs(w) > 0.24 && Math.abs(w) < 0.34) c = P.gold;
    // the corner spandrels
    const cu = 0.5 - Math.abs(u), cw = 0.5 - Math.abs(w);
    if (cu + cw < 0.3 && e > 7) c = cu + cw < 0.26 ? P.med : P.gold;
    // the border and its guard stripes
    if (e < 8) c = e === 0 || e === 7 ? P.ivory : e === 1 || e === 6 ? P.gold : (Math.floor((x + y) / 3) % 2 ? P.border : (e === 3 || e === 4) && (x + y) % 6 < 2 ? P.medL : P.border);
    // the pile: knots, worn paler down the middle where everyone walked
    const wear = Math.max(0, 1 - Math.abs(w) * 3.2) * 0.22 * vn(x, y, 8, W, H, 6100 + v);
    if (ph(x, y, 6101) < 0.08) c = mixHex(c, 0x000000, 0.18);
    c = mixHex(c, 0xd8c8a8, wear);
    pc.set(x, y, c);
  });
}
/** the cartoon test card on the kids' TV: colour bars, a grid, a ring, a rainbow over a hill with balloons */
function testCard(pc: PixelCanvas) {
  const W = pc.w, H = pc.h, bars = [0xf0f0f0, 0xf0e030, 0x30e0e0, 0x30d040, 0xe040e0, 0xe03030, 0x3040e0, 0x101010];
  pc.each((x, y) => {
    let c = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 0x8a8a92 : 0x6a6a72;
    if (x % 8 === 0 || y % 8 === 0) c = 0xd8d8dc;
    pc.set(x, y, c);
  });
  const cx = W / 2, cy = H / 2, R = H * 0.44;
  pc.each((x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d < R) {
      let c = 0x7ac8f0;
      if (dy > R * 0.35) c = 0x58b83a;                                                         // the hill
      if (dy > R * 0.35 && Math.sin(dx * 0.6) > 0.7) c = 0x6ac84a;
      const rd = Math.hypot(dx, dy - R * 0.5);                                                  // the rainbow
      const band = Math.floor((R * 0.95 - rd) / 2);
      if (band >= 0 && band < 6 && dy < R * 0.4) c = [0xe83030, 0xf08a20, 0xf0e030, 0x40c040, 0x3070e0, 0x8a40c0][band];
      if (y < cy - R * 0.55) { const b = Math.floor((x - (cx - R)) / (2 * R / 8)); if (b >= 0 && b < 8) c = bars[b]; }
      pc.set(x, y, c);
    } else if (d < R + 1.2) pc.set(x, y, 0xf0f0f0);
  });
  // the balloons on their strings
  for (const [bx, by, col] of [[cx - R * 0.45, cy - R * 0.05, 0xe83040], [cx - R * 0.25, cy - R * 0.2, 0xf0c020], [cx + R * 0.35, cy - R * 0.1, 0x3070e8]] as const) {
    for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx * dx) / 6 + (dy * dy) / 11 < 1) pc.set(Math.round(bx + dx), Math.round(by + dy), col);
    pc.set(Math.round(bx - 1), Math.round(by - 2), 0xffffff);
    for (let k = 4; k < 12; k++) pc.set(Math.round(bx + Math.sin(k * 0.8) * 0.6), Math.round(by + k), 0x303030);
  }
  // the station bug: a little star in the corner
  for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2], [0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) pc.set(W - 6 + dx, 5 + dy, 0xf8e040);
}
/** a child's crayon drawing on cheap paper: v picks the picture (the hotel, a garden, the pool, a very big lady) */
function crayon(pc: PixelCanvas, v: number) {
  const W = pc.w, H = pc.h;
  pc.each((x, y) => pc.set(x, y, mixHex(0xf4f0e6, 0xfffdf6, ph(x, y, 6200 + v) * 0.6)));
  const scr = (x0: number, y0: number, x1: number, y1: number, c: number) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); const x = x0 + (x1 - x0) * t + (ph(i, v, 6201) - 0.5) * 0.9, y = y0 + (y1 - y0) * t + (ph(v, i, 6202) - 0.5) * 0.9; if (ph(i, 3, 6203 + v) < 0.86) pc.set(Math.round(x), Math.round(y), c); } };
  const fill = (x0: number, y0: number, x1: number, y1: number, c: number) => { for (let y = y0; y <= y1; y += 1) scr(x0, y, x1, y + (ph(y, v, 6204) - 0.5) * 2, c); };
  // a green scribble of grass and a yellow sun in every one of them
  fill(1, H - 5, W - 2, H - 2, 0x40a838);
  for (let a = 0; a < 8; a++) scr(W - 6, 5, W - 6 + Math.cos(a * 0.8) * 5, 5 + Math.sin(a * 0.8) * 5, 0xf0c820);
  fill(W - 8, 3, W - 4, 7, 0xf8d830);
  if (v % 4 === 0) {        // the hotel: a big box of windows
    fill(5, 8, W - 12, H - 5, 0xe8a0a8); for (let y = 10; y < H - 6; y += 4) for (let x = 7; x < W - 13; x += 4) fill(x, y, x + 1, y + 1, 0x3060c0);
    scr(5, 8, W - 12, 8, 0x8a2a2a); scr(5, 8, 5, H - 5, 0x8a2a2a); scr(W - 12, 8, W - 12, H - 5, 0x8a2a2a);
  } else if (v % 4 === 1) { // the garden: flowers, a cat
    for (let i = 0; i < 5; i++) { const x = 4 + i * 5; scr(x, H - 5, x, H - 11, 0x2a8a2a); fill(x - 1, H - 13, x + 1, H - 11, [0xe83040, 0xf070b0, 0x8a40c0, 0xf0a020, 0x3070e0][i]); }
    fill(W - 14, H - 10, W - 8, H - 6, 0x404040); scr(W - 14, H - 11, W - 13, H - 13, 0x404040); scr(W - 9, H - 11, W - 8, H - 13, 0x404040); scr(W - 8, H - 8, W - 4, H - 12, 0x404040);
  } else if (v % 4 === 2) { // the pool: blue, a red ring, the ladder
    fill(3, H - 14, W - 4, H - 6, 0x40a0e8); for (let a = 0; a < 12; a++) scr(12 + Math.cos(a * 0.55) * 3, H - 10 + Math.sin(a * 0.55) * 2, 12 + Math.cos(a * 0.55 + 0.55) * 3, H - 10 + Math.sin(a * 0.55 + 0.55) * 2, 0xe83030);
    scr(W - 8, H - 16, W - 8, H - 7, 0x909090); scr(W - 6, H - 16, W - 6, H - 7, 0x909090);
  } else {                  // the very big lady from behind: pink, curlers, taller than the hotel
    fill(4, H - 14, 12, H - 5, 0xe8a0a8); for (let y = 10; y < H - 15; y += 4) fill(5, y, 10, y + 1, 0x3060c0);
    fill(15, 9, W - 9, H - 3, 0xf070b0); fill(17, 4, W - 11, 9, 0xb0b0b0);
    for (let i = 0; i < 4; i++) fill(16 + i * 3, 2, 17 + i * 3, 4, i % 2 ? 0x60a0f0 : 0xf080c0);
  }
}
/** a cubby of toys: wooden blocks, a plush, a ball, a toy car, stacking rings (a picture for the back of a cubby) */
addTextureModule(() => {
  const A = atlas();
  for (let v = 0; v < 3; v++) A.add('ht_rug_' + v, 96, 64, (pc) => persian(pc, v));
  A.add('ht_fringe', 8, 4, (pc) => pc.each((x, y) => pc.set(x, y, x % 2 ? 0xe8dcc0 : 0xcabca0)));
  // the chesterfield's velvet: bottle green, crushed, its nap catching the light in streaks; the deep buttons
  A.add('ht_velvet', 32, 32, (pc) => pc.each((x, y) => { const n = vn(x, y, 8, 32, 32, 6301) * 0.7 + ph(x, y, 6302) * 0.3; pc.set(x, y, mixHex(0x1a3a2a, 0x3a6a4a, n)); if (((x + y * 3) % 23) < 2) pc.blend(x, y, 0x7aa888, 0.35); }), 0.5, 0.5);
  A.add('ht_velvet_r', 32, 32, (pc) => pc.each((x, y) => { const n = vn(x, y, 8, 32, 32, 6303) * 0.7 + ph(x, y, 6304) * 0.3; pc.set(x, y, mixHex(0x5a1418, 0x8a2a2a, n)); if (((x + y * 3) % 23) < 2) pc.blend(x, y, 0xc86a5a, 0.3); }), 0.5, 0.5);
  // the wing chair's chintz: cabbage roses on cream
  A.add('ht_chintz', 32, 32, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xeee2c8, 0xf6ecd8, ph(x, y, 6311) * 0.5)));
    for (const [cx, cy] of [[8, 8], [24, 22], [26, 6], [6, 26]] as const) {
      for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const d = Math.hypot(dx, dy); if (d < 5) pc.set(wrap(cx + dx, 32), wrap(cy + dy, 32), d < 1.5 ? 0x8a2a3a : Math.sin(d * 2.4 + Math.atan2(dy, dx) * 2) > 0 ? 0xc84a5a : 0xe88a8a); }
      for (const [lx, ly] of [[6, 2], [-6, -1], [1, 6]] as const) for (let k = 0; k < 4; k++) pc.set(wrap(cx + lx + (k % 2), 32), wrap(cy + ly + (k >> 1), 32), 0x5a8a4a);
    }
  }, 0.45, 0.45);
  // a knitted throw: cable knit in oatmeal
  A.add('ht_knit', 16, 16, (pc) => pc.each((x, y) => { const c = ((x + (y >> 1)) % 4 < 2) !== ((x - (y >> 1) + 16) % 4 < 2); pc.set(x, y, c ? 0xe0cca8 : 0xc8b08a); if (x % 8 === 0) pc.set(x, y, 0xa8906a); }), 0.12, 0.12);
  // scatter cushions: gold damask, a tapestry, a tartan
  A.add('ht_cushion_0', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, ((x * 3 + y * 5) % 11 < 3) ? 0xf2d07a : (x + y) % 2 ? 0xc89838 : 0xb88a30)), 0.25, 0.25);
  A.add('ht_cushion_1', 16, 16, (pc) => pc.each((x, y) => { const a = x % 8 < 4, b = y % 8 < 4; pc.set(x, y, a && b ? 0x8a2a2a : a || b ? 0x2a4a6a : 0x1a2a1a); if (x % 8 === 0 || y % 8 === 0) pc.set(x, y, 0xe8c050); }), 0.25, 0.25);
  A.add('ht_cushion_2', 16, 16, (pc) => pc.each((x, y) => { let c = 0x6a1a1a; if (x % 6 < 2) c = 0x1a3a2a; if (y % 6 < 2) c = mixHex(c, 0x1a2a4a, 0.6); if (x % 6 === 4 || y % 6 === 4) c = 0xe8c050; pc.set(x, y, c); }), 0.25, 0.25);
  A.add('ht_lace', 16, 16, (pc) => pc.each((x, y) => { const d = Math.hypot((x % 8) - 3.5, (y % 8) - 3.5); pc.set(x, y, d < 1.5 || (d > 2.5 && d < 3.3) ? 0xfffaf0 : 0xd8d0c0, d < 1.5 || (d > 2.5 && d < 3.3) ? 255 : 200); }), 0.1, 0.1);
  // the fireplace: veined white marble, the brass, the flames
  A.add('ht_marble_w', 32, 32, (pc) => pc.each((x, y) => { const v = Math.abs(Math.sin((x + y * 0.6) * 0.18 + vn(x, y, 8, 32, 32, 6321) * 5)); let c = mixHex(0xe8e2d8, 0xfaf6ee, ph(x, y, 6322) * 0.5); if (v < 0.06) c = 0x9a9488; else if (v < 0.14) c = mixHex(c, 0xb8b2a6, 0.5); pc.set(x, y, c); }), 0.6, 0.6);
  A.add('ht_flames', 32, 32, (pc) => pc.each((x, y) => {
    const u = (x + 0.5) / 32, v = 1 - (y + 0.5) / 32;
    const h = 0.55 + 0.35 * Math.sin(u * 19 + 1) * Math.sin(u * 7) + 0.1 * vn(x, y, 4, 32, 32, 6331);
    const k = v < h ? 1 - v / h : 0;
    pc.set(x, y, k <= 0 ? 0x2a1006 : k < 0.25 ? 0xd8401a : k < 0.55 ? 0xf88a20 : k < 0.8 ? 0xffc040 : 0xfff0b0);
  }));
  A.add('ht_embers', 16, 8, (pc) => pc.each((x, y) => pc.set(x, y, ph(x, y, 6341) < 0.4 ? 0xff6a1a : ph(x, y, 6342) < 0.5 ? 0x8a1a08 : 0x2a1006)));
  A.add('ht_lampshade', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, y < 2 || y > 13 ? 0xb88a30 : mixHex(0xf0d8a8, 0xf8e8c8, ph(x, y, 6351) * 0.5))), 0.3, 0.3);
  A.add('ht_polish', 16, 8, (pc) => pc.each((x, y) => pc.set(x, y, y < 2 ? 0xd8b060 : x > 4 && x < 12 && y > 2 && y < 6 ? (x % 2 ? 0x2a2a4a : 0xf0e0b0) : 0xc8202a)));
  A.add('ht_gilt', 16, 16, (pc) => pc.each((x, y) => { const n = vn(x, y, 4, 16, 16, 6361); pc.set(x, y, n > 0.6 ? 0xf8e090 : n > 0.3 ? 0xd0a040 : 0x8a6420); }), 0.15, 0.15);
  A.add('ht_mirror', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0x5a5048, 0x9a9088, (x + y) / 30 + ph(x, y, 6371) * 0.1))));
  A.add('ht_night', 16, 32, (pc) => pc.each((x, y) => { let c = mixHex(0x0c1424, 0x24345a, y / 32); if (ph(x, y, 6381) > 0.985) c = 0xf0f0ff; if (y > 22 && Math.sin(x * 0.9) * 2 + 25 < y) c = 0x0a1408; pc.set(x, y, c); }));
  // the kids' club
  A.add('kc_testcard', 48, 36, testCard);
  for (let v = 0; v < 4; v++) A.add('kc_draw_' + v, 32, 24, (pc) => crayon(pc, v));
  A.add('kc_tape', 4, 4, (pc) => pc.each((x, y) => pc.set(x, y, 0xe8dca0, 200)));
  A.add('kc_wood_r', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xc83a2a, 0xe0583a, ph(x, y >> 2, 6401) * 0.5))), 0.3, 0.3);
  A.add('kc_wood_b', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0x2a5ab8, 0x3a72d0, ph(x, y >> 2, 6402) * 0.5))), 0.3, 0.3);
  A.add('kc_wood_y', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xe8b020, 0xf8cc40, ph(x, y >> 2, 6403) * 0.5))), 0.3, 0.3);
  A.add('kc_wood_g', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0x3a9a3a, 0x52b84a, ph(x, y >> 2, 6404) * 0.5))), 0.3, 0.3);
  A.add('kc_birch', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xe0c8a0, 0xf0dcb8, vn(x, y, 4, 16, 16, 6405)))), 0.4, 0.4);
  A.add('kc_plush', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xe8c8c8, 0xf8e0e0, ph(x, y, 6406)))), 0.1, 0.1);
  A.add('kc_plush_b', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0x8a6a4a, 0xa8845a, ph(x, y, 6407)))), 0.1, 0.1);
  A.add('kc_paper', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, ph(x, y, 6408) < 0.5 ? 0xfaf8f0 : 0xf0ece0)), 0.2, 0.2);
  A.add('kc_bunting', 16, 8, (pc) => pc.each((x, y) => pc.set(x, y, [0xe83040, 0xf0c020, 0x3a8ae8, 0x4ab84a][Math.floor(x / 4)])));
  // the buffet's linen and its walnut
  A.add('bf_linen', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, (x % 4 === 0 || y % 4 === 0) ? 0xe8e4dc : mixHex(0xf4f2ec, 0xfffffa, ph(x, y, 6501)))), 0.3, 0.3);
  A.add('bf_walnut', 32, 32, (pc) => pc.each((x, y) => { const g = Math.sin(y * 0.45 + vn(x, y, 8, 32, 32, 6502) * 6) * 0.5 + 0.5; pc.set(x, y, mixHex(0x3a2012, 0x6a3a1e, g * 0.7 + ph(x, y, 6503) * 0.3)); }), 0.5, 0.5);
  A.add('bf_heat', 8, 8, (pc) => pc.each((x, y) => { const d = Math.hypot(x - 3.5, y - 3.5); pc.set(x, y, d < 1.5 ? 0xfff0c0 : d < 3 ? 0xff9040 : 0xd04010); }));
  A.add('bf_flame', 8, 8, (pc) => pc.each((x, y) => pc.set(x, y, y < 3 ? 0x4a8aff : y < 6 ? 0x8ac8ff : 0xffc860)));
  A.add('bf_glass', 8, 8, (pc) => pc.each((x, y) => pc.set(x, y, x === 1 ? 0xffffff : mixHex(0xc8dce0, 0xe8f4f4, ph(x, y, 6504)))), 0.2, 0.2);
});

// ================================================================ the Lounge
defObj({
  key: 'ht_rug', name: 'Persian Rug', w: 3, d: 2, height: 0.015, block: 'none', movable: 18, sound: 'fabric', flammable: 0.6, hp: 60, noShadow: true,
  desc: 'A hand-knotted Persian rug, a medallion in the middle and a border of guards, worn pale down the middle where the guests walked to the fire. Somebody beats it every Tuesday.',
  tags: [...T, 'rug', 'cozy', 'fabric'],
  variant: (s) => String((s.v ?? 0) % 3),
  model: (mb, s) => {
    mb.box(0, 0, 0, 2.86, 0.012, 1.9, { top: 'ht_rug_' + ((s.v ?? 0) % 3), all: 'ht_fringe' }, { fit: { top: true }, bevel: false });
    for (const sx of [-1, 1]) for (let i = 0; i < 26; i++) mb.box(sx * 1.47, 0.001, -0.9 + i * 0.072, 0.09, 0.006, 0.02, 'ht_fringe', { bevel: false, color: i % 2 ? 0xffffff : 0xe8e0d0 });
  },
});
defObj({
  key: 'ht_chesterfield', name: 'Chesterfield', w: 2, d: 1, height: 0.82, block: 'low', sit: true, sleep: 0.55, movable: 70, sound: 'fabric', flammable: 0.6, hp: 160,
  desc: 'A deep-buttoned chesterfield in bottle-green velvet with rolled arms and brass studs, three cushions and a knitted throw over the arm. It smells of beeswax and pipe smoke and is very, very comfortable.',
  tags: [...T, 'seat', 'sofa', 'cozy', 'fabric'],
  variant: (s) => String(s.v ?? 0),
  model: (mb, s) => {
    const vel = s.v === 1 ? 'ht_velvet_r' : 'ht_velvet';
    mb.box(0, 0.1, 0.02, 1.86, 0.3, 0.82, vel, { bevel: 0.05 });                                   // the base
    for (const x of [-0.45, 0.45]) mb.box(x, 0.4, 0.06, 0.86, 0.14, 0.7, vel, { bevel: 0.06 });   // seat cushions
    mb.box(0, 0.4, -0.33, 1.86, 0.44, 0.18, vel, { bevel: 0.06 });                                // the back
    for (const sx of [-1, 1]) { mb.box(sx * 0.86, 0.1, 0.02, 0.16, 0.58, 0.84, vel, { bevel: 0.05 }); mb.cylinderZ(sx * 0.88, 0.66, 0.02, 0.12, 0.86, 12, vel, { caps: true }); }
    // the deep buttons in the back, the brass studs round the arms
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) mb.sphere(-0.72 + i * 0.24 + (r % 2) * 0.12, 0.56 + r * 0.15, -0.235, 0.014, 6, 4, vel, { color: 0x404040 });
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) mb.sphere(sx * 0.95, 0.16 + 0, -0.38 + i * 0.1, 0.008, 5, 3, 'ht_brass', { color: 0xffe8a8 });
    for (const x of [-0.84, -0.3, 0.3, 0.84]) mb.cylinder(x, 0, 0.36, 0.03, 0.1, 8, 'wood_dark', { rTop: 0.04 });
    // the cushions, plumped and leaning; the throw folded over the arm
    for (const [x, k, a] of [[-0.62, 0, 0.2], [-0.2, 1, -0.1], [0.55, 2, 0.15]] as const) { mb.push(); mb.translate(x, 0.62, -0.17); mb.rotateZ(a); mb.rotateX(-0.35); lump(mb, 0, 0, 0, 0.2, 0.17, 0.07, 'ht_cushion_' + k, { segs: 12, rings: 8, disp: (th, phi) => 1 + 0.12 * Math.cos(th * 4) * Math.sin(phi) ** 2 }); mb.pop(); }
    mb.push(); mb.translate(0.86, 0.72, 0.05); lump(mb, 0, 0, 0, 0.14, 0.05, 0.4, 'ht_knit', { segs: 10, rings: 6 }); mb.pop();
    mb.box(0.86, 0.3, 0.38, 0.2, 0.42, 0.03, 'ht_knit', { bevel: 0.01 });
  },
});
defObj({
  key: 'ht_wingchair', name: 'Wing Chair', height: 1.2, block: 'low', sit: true, movable: 26, sound: 'fabric', flammable: 0.6, hp: 90,
  desc: 'A high-backed wing chair in faded cabbage-rose chintz, a lace antimacassar pinned to the back and a cushion in the seat. It is turned to the fire.',
  tags: [...T, 'seat', 'cozy', 'fabric'],
  model: (mb) => {
    const c = 'ht_chintz';
    for (const [x, z] of [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28]] as const) mb.cylinder(x, 0, z, 0.025, 0.16, 8, 'wood_dark', { rTop: 0.035 });
    mb.box(0, 0.16, 0.02, 0.74, 0.24, 0.68, c, { bevel: 0.04 });
    mb.box(0, 0.4, 0.06, 0.6, 0.1, 0.56, c, { bevel: 0.05 });
    mb.box(0, 0.4, -0.3, 0.72, 0.76, 0.12, c, { bevel: 0.05 });
    for (const sx of [-1, 1]) { mb.box(sx * 0.33, 0.4, -0.02, 0.1, 0.24, 0.6, c, { bevel: 0.04 }); mb.cylinderZ(sx * 0.33, 0.64, 0.0, 0.07, 0.58, 10, c, { caps: true }); mb.box(sx * 0.33, 0.66, -0.26, 0.1, 0.46, 0.18, c, { bevel: 0.05 }); }
    mb.box(0, 1.02, -0.24, 0.4, 0.14, 0.02, 'ht_lace', { bevel: false });
    mb.push(); mb.translate(0, 0.52, 0.05); lump(mb, 0, 0, 0, 0.22, 0.06, 0.22, 'ht_cushion_1', { segs: 12, rings: 6 }); mb.pop();
  },
});
defObj({
  key: 'ht_side_table', name: 'Side Table', height: 0.62, block: 'table', surface: 0.6, movable: 9, sound: 'wood', flammable: 0.7, hp: 50, power: true,
  light: { color: 0xffcc88, intensity: 0.75, radius: 3.6, y: 0.95, kind: 'lamp', power: true },
  desc: 'A walnut wine table polished to a deep shine, a fringed silk lamp on it, a tin of beeswax polish and a yellow duster beside the lamp. The whole room smells of it.',
  tags: [...T, 'table', 'lamp', 'cozy'],
  variant: (s) => String(s.v ?? 0),
  model: (mb, s) => {
    mb.cylinder(0, 0.56, 0, 0.26, 0.04, 18, 'bf_walnut', { bevel: 0.01 });
    mb.cylinder(0, 0.08, 0, 0.035, 0.48, 10, 'bf_walnut', { rTop: 0.03 });
    mb.sphere(0, 0.32, 0, 0.055, 10, 6, 'bf_walnut', { sy: 1.4 });
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; rod(mb, 0, 0.12, 0, Math.cos(a) * 0.22, 0.0, Math.sin(a) * 0.22, 0.02, 6, 'bf_walnut'); }
    // the lamp: a brass column and a fringed silk shade, lit
    mb.cylinder(-0.04, 0.6, -0.04, 0.07, 0.03, 12, 'ht_brass');
    mb.cylinder(-0.04, 0.63, -0.04, 0.014, 0.26, 8, 'ht_brass');
    mb.cylinder(-0.04, 0.82, -0.04, 0.17, 0.17, 14, 'ht_lampshade', { rTop: 0.1, caps: false, emissive: 0.55, color: 0xffe0b0 });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; mb.box(-0.04 + Math.cos(a) * 0.17, 0.78, -0.04 + Math.sin(a) * 0.17, 0.012, 0.05, 0.012, 'ht_brass', { bevel: false, color: 0xf0c060 }); }
    if ((s.v ?? 0) % 2 === 0) {
      // the polish tin and the duster
      mb.cylinder(0.13, 0.6, 0.1, 0.045, 0.03, 12, { sides: 'ht_polish', top: 'ht_brass' } as never, { caps: true });
      mb.push(); mb.translate(0.08, 0.61, -0.12); mb.rotateY(0.6); lump(mb, 0, 0, 0, 0.09, 0.015, 0.06, 'fd_china', { color: 0xf8d830, segs: 10, rings: 5, disp: (th) => 1 + 0.2 * Math.sin(th * 5) }); mb.pop();
    } else {
      // a stack of books and reading glasses
      for (let i = 0; i < 3; i++) mb.box(0.1, 0.6 + i * 0.035, 0.08, 0.16 - i * 0.01, 0.034, 0.11, 'wood_dark', { color: [0x6a1a1a, 0x1a3a5a, 0x2a4a2a][i], bevel: 0.004 });
      torus(mb, 0.08, 0.71, 0.08, 0.018, 0.003, 10, 4, 'ht_brass');
    }
  },
});
defObj({
  key: 'ht_fireplace', name: 'Marble Fireplace', w: 3, d: 1, height: 2.6, block: 'solid', heat: 'fire', movable: 0, sound: 'ceramic', flammable: 0, hp: 2000,
  light: { color: 0xff9a48, intensity: 1.25, radius: 6.5, y: 0.6, kind: 'fire', flicker: 0.25, power: false },
  desc: 'A white marble chimneypiece with a log fire burning in the grate behind a brass fender: a gilt mirror over the mantel, a carriage clock, candlesticks and a garland of holly. The fire never needs another log.',
  tags: [...T, 'fire', 'heat', 'cozy', 'marble'],
  model: (mb) => {
    const zc = WZ + 0.26, zf = WZ + 0.52;
    // the hearth and the surround
    mb.box(0, 0, zf + 0.12, 2.5, 0.06, 0.5, 'ht_marble_w', { bevel: 0.01 });
    for (const sx of [-1, 1]) { mb.box(sx * 0.95, 0, zc, 0.42, 1.18, 0.52, 'ht_marble_w', { bevel: 0.02 }); mb.box(sx * 0.95, 0.0, zf + 0.0, 0.3, 1.1, 0.04, 'ht_marble_w', { color: 0xf0ece4, bevel: 0.01 }); }
    mb.box(0, 0.96, zc, 1.5, 0.24, 0.52, 'ht_marble_w', { bevel: 0.02 });
    mb.box(0, 1.2, zc + 0.04, 2.44, 0.07, 0.68, 'ht_marble_w', { bevel: 0.02 });       // the mantel shelf
    mb.box(0, 1.12, zf + 0.06, 2.3, 0.05, 0.05, 'ht_marble_w', { color: 0xe8e2d8 });
    // the firebox: soot-black brick, the grate, the logs, the flames and the embers
    // (a hollow box: back, cheeks and throat, so the logs and the flames sit in the open grate)
    mb.box(0, 0.06, zc - 0.2, 1.5, 0.9, 0.08, 'p_soot');
    for (const sx of [-1, 1]) mb.box(sx * 0.7, 0.06, zc - 0.04, 0.08, 0.9, 0.32, 'p_soot');
    mb.box(0, 0.88, zc - 0.04, 1.5, 0.08, 0.32, 'p_soot');
    mb.box(0, 0.1, zc + 0.04, 0.9, 0.04, 0.3, 'metal_dark');
    for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) mb.box(x, 0.06, zc + 0.18, 0.03, 0.16, 0.03, 'metal_dark');
    mb.box(0, 0.06, zc + 0.02, 0.8, 0.04, 0.24, 'ht_embers', { emissive: 1.2 });
    for (const [x, y, z, r, a] of [[-0.12, 0.17, 0.0, 0.06, 0.2], [0.14, 0.17, 0.08, 0.055, -0.25], [0.0, 0.26, 0.04, 0.05, 0.05]] as const) {
      mb.push(); mb.translate(x, y, zc + z); mb.rotateY(a); mb.cylinderX(0, 0, 0, r, 0.62, 8, { sides: 'wood_dark', top: 'p_log_end', bottom: 'p_log_end' } as never, { color: 0x8a6a50, caps: true }); mb.pop();
    }
    for (const [x, w, h, z, e] of [[0, 0.7, 0.5, 0.06, 1.5], [-0.18, 0.36, 0.4, 0.1, 1.35], [0.2, 0.32, 0.36, 0.0, 1.3]] as const) mb.box(x, 0.18, zc + z, w, h, 0.004, 'ht_flames', { fit: true, emissive: e, bevel: false } as never);
    // the brass fender and the fire irons
    mb.box(0, 0.06, zf + 0.3, 1.6, 0.03, 0.03, 'ht_brass'); for (const sx of [-1, 1]) mb.box(sx * 0.8, 0.06, zf + 0.15, 0.03, 0.03, 0.3, 'ht_brass');
    for (let i = 0; i < 14; i++) mb.box(-0.78 + i * 0.12, 0.06, zf + 0.3, 0.012, 0.1, 0.012, 'ht_brass', { bevel: false });
    mb.box(0, 0.16, zf + 0.3, 1.6, 0.025, 0.025, 'ht_brass');
    mb.cylinder(1.08, 0.06, zf + 0.2, 0.06, 0.03, 10, 'ht_brass'); for (const dx of [-0.02, 0.02]) mb.cylinder(1.08 + dx, 0.08, zf + 0.2, 0.01, 0.72, 6, 'metal_dark');
    // on the mantel: the carriage clock, two brass candlesticks lit, a garland of holly
    mb.box(0, 1.27, zc + 0.02, 0.2, 0.24, 0.12, 'ht_brass', { bevel: 0.008 });
    mb.box(0, 1.31, zc + 0.081, 0.13, 0.13, 0.004, 'p_clock', { fit: true });
    for (const sx of [-0.85, 0.85]) { mb.cylinder(sx, 1.27, zc, 0.06, 0.03, 10, 'ht_brass'); mb.cylinder(sx, 1.3, zc, 0.014, 0.22, 8, 'ht_brass'); mb.cylinder(sx, 1.52, zc, 0.016, 0.12, 8, 'paper', { color: 0xfff4e0 }); mb.sphere(sx, 1.66, zc, 0.012, 6, 4, 'white', { color: 0xffd070, emissive: 1.6, sy: 1.8 }); }
    for (let i = 0; i < 26; i++) { const x = -1.1 + i * 0.088, y = 1.27 + Math.sin(i * 0.9) * 0.01; mb.sphere(x, y, zf + 0.04, 0.04, 6, 4, 'white', { color: i % 3 ? 0x2a5a2a : 0x3a6a32, sy: 0.6 }); if (i % 4 === 1) mb.sphere(x, y + 0.01, zf + 0.07, 0.014, 5, 4, 'white', { color: 0xd81a1a }); }
    // the gilt mirror over it
    mb.box(0, 1.42, WZ + 0.025, 1.5, 1.0, 0.04, 'ht_gilt', { bevel: 0.02 });
    mb.box(0, 1.5, WZ + 0.05, 1.3, 0.84, 0.01, 'ht_mirror', { emissive: 0.08, bevel: false });
    mb.sphere(0, 2.47, WZ + 0.05, 0.08, 8, 6, 'ht_gilt', { sy: 0.7 });
  },
});
defObj({
  key: 'ht_drapes', name: 'Velvet Drapes', w: 2, height: 2.6, block: 'none', onWall: true, movable: 0, sound: 'fabric', flammable: 0.7, hp: 60,
  desc: 'Heavy crimson velvet curtains on a brass pole, held back with gold cords and tassels from a tall window on to the night garden. The garden is very dark and goes on further than it should.',
  tags: [...T, 'curtain', 'window', 'cozy'],
  model: (mb) => {
    // the window: a mullioned sash on to the dark garden
    mb.box(0, 0.7, WZ + 0.01, 1.2, 1.7, 0.02, 'ht_night', { fit: true, emissive: 0.25, bevel: false } as never);
    for (const x of [-0.6, 0, 0.6]) mb.box(x, 0.66, WZ + 0.03, 0.06, 1.78, 0.04, 'wood_trim', { color: 0xf0ece0 });
    for (const y of [0.66, 1.5, 2.42]) mb.box(0, y, WZ + 0.03, 1.26, 0.06, 0.04, 'wood_trim', { color: 0xf0ece0 });
    mb.box(0, 0.6, WZ + 0.1, 1.4, 0.06, 0.2, 'wood_trim', { color: 0xf0ece0 });
    // the pole and the pelmet; the drapes gathered back in heavy folds either side, a swag over the top
    mb.cylinderX(0, 2.52, WZ + 0.14, 0.025, 2.0, 8, 'ht_brass', { caps: true });
    for (const sx of [-1, 1]) { mb.sphere(sx * 1.02, 2.52, WZ + 0.14, 0.045, 8, 6, 'ht_brass'); }
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = sx * (0.62 + i * 0.065), pinch = (y: number) => (y < 1.2 ? 1 - Math.max(0, 1 - Math.abs(y - 1.15) / 0.5) * 0.45 : 1);
      mb.push(); mb.translate(x - sx * (1 - pinch(1.15)) * 0.05, 0, WZ + 0.12 + (i % 2) * 0.03);
      capsule(mb, 0, 0.02, 0, 0, 2.48, 0, 0.045, 'ht_velvet_r', { segs: 8 });
      mb.pop();
    }
    for (let i = 0; i < 9; i++) { const x = -0.8 + i * 0.2; mb.push(); mb.translate(x, 2.34 - Math.sin((i / 8) * Math.PI) * 0.12, WZ + 0.18); lump(mb, 0, 0, 0, 0.13, 0.12, 0.05, 'ht_velvet_r', { segs: 10, rings: 6 }); mb.pop(); }
    for (const sx of [-1, 1]) { torus(mb, sx * 0.88, 1.15, WZ + 0.2, 0.09, 0.012, 12, 5, 'ht_gilt'); mb.cylinder(sx * 0.95, 0.86, WZ + 0.22, 0.03, 0.2, 8, 'ht_gilt', { rTop: 0.012 }); }
  },
});
defObj({
  key: 'ht_longcase', name: 'Longcase Clock', height: 2.3, block: 'solid', movable: 60, sound: 'wood', flammable: 0.6, hp: 140,
  desc: 'A mahogany grandfather clock with a painted moon dial and a brass pendulum swinging behind the glass. It ticks loudly. It is always twenty to midnight.',
  tags: [...T, 'clock', 'cozy', 'antique'],
  model: (mb) => {
    mb.box(0, 0, WZ + 0.18, 0.56, 0.32, 0.34, 'bf_walnut', { bevel: 0.02 });
    mb.box(0, 0.32, WZ + 0.18, 0.44, 1.2, 0.28, 'bf_walnut', { bevel: 0.015 });
    mb.box(0, 0.46, WZ + 0.325, 0.22, 0.86, 0.01, 'bf_glass', { emissive: 0.05, bevel: false });
    mb.cylinder(0, 0.62, WZ + 0.31, 0.06, 0.012, 14, 'ht_brass');
    mb.box(0, 0.68, WZ + 0.31, 0.012, 0.6, 0.008, 'ht_brass', { bevel: false });
    mb.box(0, 1.52, WZ + 0.18, 0.54, 0.6, 0.36, 'bf_walnut', { bevel: 0.02 });
    disc(mb, 0, 1.82, WZ + 0.365, 0.2, 20, 'p_clock');
    mb.box(0, 2.12, WZ + 0.18, 0.6, 0.12, 0.38, 'bf_walnut', { bevel: 0.02 });
    for (const sx of [-0.22, 0, 0.22]) mb.sphere(sx, 2.28, WZ + 0.2, 0.035, 8, 6, 'ht_brass');
  },
});

// ================================================================ the Buffet
/** a chafing dish (centred at x, z; its rim at y): a steel stand, the burner lit under it, the hotel pan of food at a
 *  level, the roll-top lid half back, the serving tongs / spoon / ladle resting in it */
function chafer(mb: ModelBuilder, x: number, y: number, z: number, kind: FoodKind, level: number, seed: number) {
  const w = 0.52, d = 0.34, dp = 0.07;
  // the stand and the burner
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.cylinder(x + sx * (w / 2 + 0.01), y - 0.16, z + sz * (d / 2 - 0.02), 0.008, 0.16, 6, 'fd_steel');
  rimFrame(mb, x, y - 0.03, z, w + 0.06, d + 0.04, 0.03, 0.02, { bevel: 0.004 });
  mb.cylinder(x, y - 0.155, z, 0.04, 0.04, 10, 'metal_dark');
  mb.cylinder(x, y - 0.115, z, 0.026, 0.035, 8, 'bf_flame', { emissive: 1.4, rTop: 0.008, caps: false });
  // the water pan and the food pan sitting in it: open trays, so the food shows all the way down as it is served
  openTray(mb, x, y - 0.085, z, w + 0.02, 0.07, d + 0.02, {});
  openTray(mb, x, y - dp, z, w, dp, d, { color: 0x8a9098 });
  rimFrame(mb, x, y - 0.004, z, w + 0.03, d + 0.03, 0.022, 0.008, { color: 0xf0f4f8 });
  foodIn(mb, kind, x, y - dp + 0.004, z, w - 0.012, d - 0.012, dp - 0.012, level, seed);
  // the roll-top lid, slid back over its hinge
  mb.push(); mb.translate(x, y + 0.02, z - d / 2 - 0.02); mb.rotateX(-1.1);
  mb.box(0, 0, 0, w + 0.02, 0.006, d * 0.9, 'fd_steel', { color: 0xe8eef4, bevel: false });
  mb.cylinderX(0, 0.0, d * 0.45, 0.012, w * 0.6, 8, 'ht_brass', { caps: true });
  mb.pop();
  // the serving tool resting in it
  const F = FOOD[kind];
  mb.push(); mb.translate(x + w * 0.22, y + 0.01, z + 0.02); mb.rotateY(-0.5); mb.rotateZ(-0.35);
  if (F.tool === 'tongs') { for (const dz of [-0.012, 0.012]) mb.box(0.02, 0, dz, 0.26, 0.006, 0.014, 'fd_steel', { color: 0xf4f6f8, bevel: false }); mb.box(-0.1, 0, 0, 0.04, 0.012, 0.04, 'fd_steel', { bevel: false }); }
  else if (F.tool === 'ladle') { mb.box(0.04, 0.04, 0, 0.26, 0.01, 0.02, 'fd_steel', { color: 0xf4f6f8, bevel: false }); mb.sphere(-0.1, -0.02, 0, 0.045, 10, 6, 'fd_steel', { sy: 0.6, color: 0xf4f6f8 }); }
  else { mb.box(0.04, 0.02, 0, 0.24, 0.008, 0.024, 'fd_steel', { color: 0xf4f6f8, bevel: false }); mb.sphere(-0.1, -0.005, 0, 0.035, 10, 6, 'fd_steel', { sy: 0.4, color: 0xf4f6f8 }); }
  mb.pop();
}
/** a soup kettle on its warmer (the soup and the curry): copper, the lid hinged back, a ladle in it */
function kettle(mb: ModelBuilder, x: number, y: number, z: number, kind: FoodKind, level: number) {
  mb.cylinder(x, y, z, 0.17, 0.05, 16, 'metal_dark');
  mb.cylinder(x, y + 0.05, z, 0.16, 0.26, 18, 'ht_brass', { color: 0xe89060, caps: false });
  torus(mb, x, y + 0.31, z, 0.16, 0.012, 18, 5, 'ht_brass');
  mb.cylinder(x, y + 0.06, z, 0.155, 0.004, 16, 'fd_steel');
  if (level > 0) sheet(mb, x, y + 0.06 + 0.24 * Math.min(1, level), z, 0.15, 0.15, FOOD[kind].bed, { segs: 10 });
  mb.push(); mb.translate(x, y + 0.31, z - 0.16); mb.rotateX(-1.3); mb.cylinder(0, 0, 0.16, 0.16, 0.012, 16, 'ht_brass', { color: 0xe89060 }); mb.pop();
  rod(mb, x + 0.05, y + 0.12, z + 0.02, x + 0.2, y + 0.5, z + 0.08, 0.008, 6, 'fd_steel', { color: 0xf4f6f8 });
}
/** a heat lamp: an arm up from the counter's back, a brass shade, the red-orange bulb in it */
function heatLamp(mb: ModelBuilder, x: number, y: number, z: number) {
  mb.box(x, y, z, 0.03, 0.62, 0.03, 'ht_brass');
  rod(mb, x, y + 0.62, z, x, y + 0.66, z + 0.28, 0.014, 6, 'ht_brass');
  mb.cylinder(x, y + 0.52, z + 0.3, 0.11, 0.14, 14, 'ht_brass', { rTop: 0.05, caps: false });
  mb.sphere(x, y + 0.53, z + 0.3, 0.06, 10, 6, 'bf_heat', { emissive: 1.5, sy: 0.7 });
}
defObj({
  key: 'bf_counter', name: 'Buffet Counter', w: 2, d: 1, height: 1.5, block: 'table', surface: 0.9, movable: 0, sound: 'metal', hp: 900, power: true,
  light: { color: 0xffa868, intensity: 0.7, radius: 3.4, y: 1.45, kind: 'lamp', power: true },
  desc: 'A marble-topped buffet counter in walnut and brass with two chafing dishes kept hot over their burners under the heat lamps, the food steaming, the serving tongs laid ready. Everything is fresh. Nobody has eaten here in years.',
  tags: [...T, 'buffet', 'food', 'counter'],
  interact: ['buffet'],
  variant: (s) => `${s.a ?? 'rice'}|${s.b ?? 'roast'}|${Math.round((s.la ?? 4) * 2)}|${Math.round((s.lb ?? 4) * 2)}`,
  model: (mb, s) => {
    mb.setFacets(false);
    // the counter: a walnut front with fielded panels, a brass kick rail, the marble top
    mb.box(0, 0, 0.02, 1.96, 0.86, 0.84, 'bf_walnut', { bevel: 0.015 });
    for (const x of [-0.5, 0.5]) mb.box(x, 0.14, 0.445, 0.84, 0.6, 0.02, 'bf_walnut', { color: 0xc89878, bevel: 0.01 });
    mb.cylinderX(0, 0.12, 0.5, 0.02, 1.96, 8, 'ht_brass', { caps: true });
    mb.box(0, 0.86, 0.02, 2.0, 0.04, 0.9, 'ht_marble_w', { bevel: 0.012 });
    // the sneeze guard: glass on brass posts
    for (const x of [-0.92, 0, 0.92]) mb.cylinder(x, 0.9, 0.36, 0.012, 0.5, 8, 'ht_brass');
    mb.push(); mb.translate(0, 1.38, 0.3); mb.rotateX(-0.5); mb.box(0, 0, 0, 1.9, 0.006, 0.34, 'bf_glass', { emissive: 0.06, bevel: false }); mb.pop();
    // the two dishes, the heat lamps over them
    const a = (s.a ?? 'rice') as FoodKind, b = (s.b ?? 'roast') as FoodKind;
    const one = (k: FoodKind, x: number, lv: number, seed: number) => { if (k === 'soup' || k === 'curry') kettle(mb, x, 0.9, 0.0, k, lv / 4); else chafer(mb, x, 1.08, 0.0, k, lv / 4, seed); };
    one(a, -0.48, s.la ?? 4, 1); one(b, 0.48, s.lb ?? 4, 2);
    for (const x of [-0.48, 0.48]) heatLamp(mb, x, 0.9, -0.36);
    // the little brass card holders (the dishes are not labelled: you can see what they are)
    for (const x of [-0.48, 0.48]) { mb.box(x, 0.9, 0.38, 0.05, 0.012, 0.03, 'ht_brass'); mb.box(x, 0.91, 0.39, 0.012, 0.05, 0.006, 'ht_brass'); }
  },
});
defObj({
  key: 'bf_carving', name: 'Carving Station', w: 2, d: 1, height: 1.5, block: 'table', surface: 0.9, movable: 0, sound: 'wood', hp: 900, power: true,
  light: { color: 0xffa060, intensity: 0.8, radius: 3.4, y: 1.45, kind: 'lamp', power: true },
  desc: 'A whole rib of beef on a board under the heat lamp, the crust dark and peppered, the cut face pink and running, slices fanned out ready, the carving knife and fork laid across. A boat of gravy, a dish of horseradish.',
  tags: [...T, 'buffet', 'food', 'counter'],
  interact: ['buffet'],
  variant: (s) => String(Math.round((s.la ?? 4) * 2)),
  model: (mb, s) => {
    mb.setFacets(false);
    const lv = (s.la ?? 4) / 4;
    mb.box(0, 0, 0.02, 1.96, 0.86, 0.84, 'bf_walnut', { bevel: 0.015 });
    mb.box(0, 0.86, 0.02, 2.0, 0.04, 0.9, 'ht_marble_w', { bevel: 0.012 });
    mb.cylinderX(0, 0.12, 0.5, 0.02, 1.96, 8, 'ht_brass', { caps: true });
    // the board, its juice groove
    mb.box(-0.1, 0.9, 0.02, 1.0, 0.05, 0.56, 'wood_light', { color: 0xd8a870, bevel: 0.012 });
    mb.box(-0.1, 0.951, 0.02, 0.9, 0.002, 0.46, 'fd_gravy', { bevel: false, color: 0x8a4a2a });
    // the joint: a big crusted roast, the cut face toward the guests, the bones standing out of the back
    const L = 0.2 + 0.32 * lv;
    mb.push(); mb.translate(-0.1 - 0.16 + L / 2 * 0, 1.06, 0.0);
    lump(mb, -L / 2, 0, 0, L / 2 + 0.06, 0.12, 0.17, 'fd_crust', { segs: 16, rings: 10, flatBottom: true, disp: (th, phi) => 1 + 0.06 * Math.sin(th * 5) * Math.sin(phi * 3) });
    mb.push(); mb.translate(0.06 + L * 0.0, 0, 0); mb.rotateZ(Math.PI / 2); disc(mb, 0, 0.0, 0, 0.12, 18, 'fd_slice'); mb.pop();
    for (let i = 0; i < 3; i++) capsule(mb, -L * 0.2 - i * 0.09, 0.06, -0.16, -L * 0.2 - i * 0.09 - 0.02, 0.2, -0.22, 0.016, 'fd_china', { color: 0xf0e8d8 });
    mb.pop();
    // the slices fanned on the board, glazed with juice
    for (let i = 0; i < 5; i++) { mb.push(); mb.translate(0.2 + i * 0.06, 0.96 + i * 0.004, 0.08 - i * 0.02); mb.rotateZ(-0.2); mb.rotateY(0.4); lump(mb, 0, 0, 0, 0.08, 0.008, 0.06, 'fd_slice', { segs: 14, rings: 4, uvs: 0.5 }); mb.pop(); }
    // the knife and the fork across the board
    mb.push(); mb.translate(0.05, 0.955, 0.24); mb.rotateY(0.25);
    mb.box(0.1, 0, 0, 0.3, 0.004, 0.032, 'fd_steel', { color: 0xf4f6f8, bevel: false }); mb.box(-0.12, -0.004, 0, 0.14, 0.022, 0.026, 'bf_walnut', { bevel: 0.006 });
    mb.pop();
    mb.push(); mb.translate(-0.45, 0.955, 0.26); mb.rotateY(-0.2);
    for (const dz of [-0.008, 0.008]) mb.box(0.1, 0, dz, 0.12, 0.004, 0.005, 'fd_steel', { color: 0xf4f6f8, bevel: false });
    mb.box(-0.04, -0.004, 0, 0.18, 0.02, 0.024, 'bf_walnut', { bevel: 0.006 }); mb.pop();
    // the gravy boat and the horseradish
    mb.push(); mb.translate(0.72, 0.9, -0.05); lump(mb, 0, 0.05, 0, 0.12, 0.05, 0.07, 'fd_china', { segs: 14, rings: 6 }); sheet(mb, 0, 0.088, 0, 0.1, 0.055, 'fd_gravy', { segs: 8 }); mb.cylinder(0, 0, 0, 0.05, 0.02, 12, 'fd_china'); mb.pop();
    mb.cylinder(0.72, 0.9, 0.22, 0.07, 0.05, 14, 'fd_china'); sheet(mb, 0.72, 0.945, 0.22, 0.06, 0.06, 'fd_cream', { segs: 8 });
    heatLamp(mb, -0.1, 0.9, -0.36); heatLamp(mb, 0.6, 0.9, -0.36);
  },
});
defObj({
  key: 'bf_dessert', name: 'Dessert Table', w: 2, d: 1, height: 1.2, block: 'table', surface: 0.78, movable: 0, sound: 'ceramic', hp: 400,
  desc: 'A long table under white linen laid with puddings: a three-layer chocolate cake with one slice gone, a glazed fruit tart, a tower of cream puffs, a trifle, cupcakes in their papers. The cream is fresh.',
  tags: [...T, 'buffet', 'food', 'dessert'],
  interact: ['buffet'],
  variant: (s) => String(Math.round((s.la ?? 4) * 2)),
  model: (mb, s) => {
    mb.setFacets(false);
    const lv = (s.la ?? 4) / 4;
    // the table and the cloth to the floor, its folds
    mb.box(0, 0.74, 0, 1.96, 0.04, 0.9, 'bf_linen', { bevel: 0.01 });
    for (let i = 0; i < 14; i++) { const x = -0.95 + i * 0.146; capsule(mb, x, 0.02, 0.46, x, 0.74, 0.46, 0.03, 'bf_linen', { segs: 6 }); }
    mb.box(0, 0.02, 0, 1.94, 0.72, 0.86, 'bf_linen', { bevel: false });
    // the chocolate layer cake on its stand (one slice cut, more gone as it is served)
    mb.cylinder(-0.6, 0.78, 0, 0.06, 0.1, 12, 'fd_china'); mb.cylinder(-0.6, 0.88, 0, 0.2, 0.015, 20, 'fd_china');
    const gone = Math.round((1 - lv) * 5) + 1;
    for (let k = 0; k < 3; k++) {
      const y = 0.895 + k * 0.06;
      mb.push(); mb.translate(-0.6, y, 0);
      for (let i = 0; i < 12; i++) {
        if (i < gone) continue;
        const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
        mb.triRaw([[0, 0.045, 0], [Math.cos(a1) * 0.16, 0.045, Math.sin(a1) * 0.16], [Math.cos(a0) * 0.16, 0.045, Math.sin(a0) * 0.16]], [[0.5, 0.5], [0, 1], [1, 1]], k === 2 ? 'fd_choc' : 'fd_cream');
        mb.quadRaw([[Math.cos(a0) * 0.16, 0, Math.sin(a0) * 0.16], [Math.cos(a0) * 0.16, 0.045, Math.sin(a0) * 0.16], [Math.cos(a1) * 0.16, 0.045, Math.sin(a1) * 0.16], [Math.cos(a1) * 0.16, 0, Math.sin(a1) * 0.16]], [[0, 0], [0, 1], [1, 1], [1, 0]], 'fd_choc');
      }
      // the cut faces: sponge and the cream between
      for (const a of [0, (gone / 12) * Math.PI * 2]) mb.quadRaw([[0, 0, 0], [0, 0.045, 0], [Math.cos(a) * 0.16, 0.045, Math.sin(a) * 0.16], [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16]], [[0, 0], [0, 1], [1, 1], [1, 0]], 'fd_sponge');
      if (k < 2) mb.cylinder(0, 0.045, 0, 0.155, 0.012, 20, 'fd_cream', { caps: false });
      mb.pop();
    }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.9; if (a % (Math.PI * 2) < (gone / 12) * Math.PI * 2 + 0.3) continue; mb.sphere(-0.6 + Math.cos(a) * 0.12, 1.08, Math.sin(a) * 0.12, 0.018, 8, 6, 'fd_cream'); mb.sphere(-0.6 + Math.cos(a) * 0.12, 1.1, Math.sin(a) * 0.12, 0.009, 6, 4, 'fd_berry'); }
    // the fruit tart: pastry shell, glazed berries and kiwi in rings
    mb.cylinder(0.05, 0.78, -0.12, 0.17, 0.04, 22, 'fd_pastry');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6 + r * 5; i++) { const a = (i / (6 + r * 5)) * Math.PI * 2, rr = r * 0.055 + 0.02; lump(mb, 0.05 + Math.cos(a) * rr, 0.825, -0.12 + Math.sin(a) * rr, 0.016, 0.012, 0.016, r === 1 ? 'fd_fruit' : 'fd_berry', { segs: 8, rings: 5, color: r === 1 ? 0xb8e880 : 0xffffff }); }
    // the cream puffs piled in a cone, spun sugar on them
    for (let k = 0; k < 5; k++) { const n = 9 - k * 2, R = 0.13 - k * 0.026; for (let i = 0; i < Math.max(1, n); i++) { const a = (i / Math.max(1, n)) * Math.PI * 2 + k; lump(mb, 0.55 + Math.cos(a) * R, 0.8 + k * 0.05, 0.12 + Math.sin(a) * R, 0.03, 0.026, 0.03, 'fd_pastry', { segs: 8, rings: 6, color: 0xffe8c0 }); } }
    for (let i = 0; i < 8; i++) rod(mb, 0.55 + Math.cos(i) * 0.1, 0.84 + i * 0.03, 0.12 + Math.sin(i) * 0.1, 0.55 + Math.cos(i + 2) * 0.08, 0.86 + i * 0.03, 0.12 + Math.sin(i + 2) * 0.08, 0.003, 4, 'white', { color: 0xf8d880, emissive: 0.2 });
    // the trifle in its glass bowl: layers of sponge, jelly, custard, cream
    for (const [y, h, tex, c] of [[0.8, 0.05, 'fd_sponge', 0xffffff], [0.85, 0.04, 'fd_berry', 0xffffff], [0.89, 0.04, 'fd_egg', 0xffffff], [0.93, 0.03, 'fd_cream', 0xffffff]] as const) mb.cylinder(0.75, y, -0.22, 0.12, h, 18, tex, { color: c });
    mb.cylinder(0.75, 0.78, -0.22, 0.13, 0.19, 18, 'bf_glass', { caps: false, emissive: 0.04 });
    // cupcakes in their papers
    for (let i = 0; i < 6; i++) { const x = -0.2 + (i % 3) * 0.1, z = 0.22 + Math.floor(i / 3) * 0.1; mb.cylinder(x, 0.78, z, 0.028, 0.04, 10, 'fd_china', { color: [0xf0a0c0, 0xa0c8f0, 0xf8e080][i % 3], rTop: 0.034 }); lump(mb, x, 0.83, z, 0.034, 0.026, 0.034, i % 2 ? 'fd_cream' : 'fd_choc', { segs: 10, rings: 6, disp: (th, phi) => 1 + 0.1 * Math.sin(th * 6 + phi * 4) }); mb.sphere(x, 0.86, z, 0.008, 6, 4, 'fd_berry'); }
  },
});
defObj({
  key: 'bf_drinks', name: 'Juice Fountain', height: 1.3, block: 'table', surface: 0.9, movable: 0, sound: 'glass', hp: 200,
  desc: 'Three glass juice dispensers on a brass stand, orange, cranberry and lemon water with ice, each with its tap; a pyramid of glasses beside them. The juice is cold and the ice never melts.',
  tags: [...T, 'buffet', 'drink', 'juice'],
  interact: ['buffet'],
  model: (mb) => {
    mb.setFacets(false);
    mb.box(0, 0, 0, 0.92, 0.86, 0.8, 'bf_walnut', { bevel: 0.015 });
    mb.box(0, 0.86, 0, 0.96, 0.04, 0.84, 'ht_marble_w', { bevel: 0.01 });
    mb.box(0, 0.9, -0.12, 0.88, 0.12, 0.34, 'ht_brass', { bevel: 0.01 });
    for (const [x, tex] of [[-0.29, 'fd_juice_o'], [0, 'fd_juice_r'], [0.29, 'fd_water']] as const) {
      mb.cylinder(x, 1.02, -0.12, 0.12, 0.3, 18, tex, { caps: true, emissive: 0.08 });
      mb.cylinder(x, 1.02, -0.12, 0.125, 0.34, 18, 'bf_glass', { caps: false, emissive: 0.05 });
      mb.cylinder(x, 1.36, -0.12, 0.13, 0.02, 18, 'fd_steel');
      mb.box(x, 1.04, 0.0, 0.03, 0.03, 0.08, 'fd_steel', { color: 0xf4f6f8 }); mb.box(x, 1.06, 0.04, 0.014, 0.05, 0.014, 'fd_steel', { color: 0x202020 });
    }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4 - i; k++) mb.cylinder(-0.3 + k * 0.08 + i * 0.04, 0.9 + i * 0.1, 0.26, 0.032, 0.1, 10, 'bf_glass', { caps: true, emissive: 0.04 });
  },
});
defObj({
  key: 'bf_cereal', name: 'Cereal Dispenser', height: 1.6, block: 'table', surface: 0.9, movable: 0, sound: 'plastic', hp: 200,
  desc: 'Three clear tubes of breakfast cereal on a stand, a turn handle under each: corn flakes, chocolate puffs, fruit rings. Stacked bowls, a jug of milk on ice.',
  tags: [...T, 'buffet', 'food', 'cereal'],
  interact: ['buffet'],
  variant: (s) => String(Math.round((s.la ?? 4) * 2)),
  model: (mb, s) => {
    mb.setFacets(false);
    const lv = (s.la ?? 4) / 4;
    mb.box(0, 0, 0, 0.92, 0.86, 0.8, 'bf_walnut', { bevel: 0.015 });
    mb.box(0, 0.86, 0, 0.96, 0.04, 0.84, 'ht_marble_w', { bevel: 0.01 });
    mb.box(0, 0.9, -0.24, 0.9, 0.7, 0.06, 'fd_steel', { color: 0xd8dce0, bevel: 0.01 });
    for (const [x, tex] of [[-0.28, 'fd_flakes'], [0, 'fd_puffs'], [0.28, 'fd_rings']] as const) {
      mb.cylinder(x, 1.06, -0.14, 0.1, 0.48 * Math.max(0.15, lv), 16, tex, { caps: true });
      mb.cylinder(x, 1.06, -0.14, 0.105, 0.5, 16, 'bf_glass', { caps: false, emissive: 0.05 });
      mb.cylinder(x, 1.56, -0.14, 0.11, 0.03, 16, 'fd_steel');
      mb.cylinder(x, 0.96, -0.14, 0.05, 0.1, 10, 'fd_steel', { rTop: 0.1 });
      mb.cylinderX(x, 1.0, -0.04, 0.03, 0.12, 8, 'plastic_black', { caps: true });
    }
    for (let i = 0; i < 5; i++) mb.cylinder(-0.25, 0.9 + i * 0.03, 0.22, 0.07, 0.03, 14, 'fd_china', { rTop: 0.075 });
    mb.cylinder(0.24, 0.9, 0.2, 0.12, 0.06, 14, 'fd_steel'); mb.cylinder(0.24, 0.92, 0.2, 0.06, 0.18, 12, 'fd_china', { rTop: 0.05 });
  },
});
defObj({
  key: 'bf_plates', name: 'Plate Warmer', height: 0.95, block: 'table', surface: 0.8, movable: 30, sound: 'ceramic', hp: 200, power: true,
  desc: 'A steel plate warmer with a stack of white china plates riding up out of it, warm to the touch. Take one from the top: another rises to take its place.',
  tags: [...T, 'buffet', 'plates'],
  interact: ['buffet'],
  model: (mb) => {
    mb.setFacets(false);
    mb.cylinder(0, 0, 0, 0.2, 0.72, 18, 'fd_steel');
    torus(mb, 0, 0.72, 0, 0.19, 0.012, 18, 5, 'fd_steel');
    for (let i = 0; i < 8; i++) { mb.cylinder(0, 0.72 + i * 0.022, 0, 0.14, 0.012, 22, 'fd_china', { rTop: 0.16 }); torus(mb, 0, 0.734 + i * 0.022, 0, 0.155, 0.006, 22, 4, 'fd_china', { color: 0xc8d8f0 }); }
  },
});
defObj({
  key: 'bf_table', name: 'Dining Table', height: 0.95, block: 'table', surface: 0.76, movable: 30, sound: 'wood', hp: 160,
  desc: 'A round table dressed in white linen to the floor, laid for two: folded napkins, the silver, a salt and pepper, a bud vase with a red carnation, a little brass lamp.',
  tags: [...T, 'table', 'dining'],
  model: (mb) => {
    mb.setFacets(false);
    mb.cylinder(0, 0.72, 0, 0.44, 0.03, 28, 'bf_linen');
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; capsule(mb, Math.cos(a) * 0.43, 0.04, Math.sin(a) * 0.43, Math.cos(a) * 0.44, 0.73, Math.sin(a) * 0.44, 0.035, 'bf_linen', { segs: 6 }); }
    mb.cylinder(0, 0.02, 0, 0.42, 0.7, 20, 'bf_linen', { caps: false });
    for (const a of [0.4, Math.PI + 0.4]) {
      const x = Math.cos(a) * 0.26, z = Math.sin(a) * 0.26;
      mb.cylinder(x, 0.75, z, 0.11, 0.008, 20, 'fd_china', { rTop: 0.12 });
      mb.push(); mb.translate(x, 0.76, z); mb.rotateY(-a); mb.box(0, 0, 0, 0.06, 0.06, 0.05, 'bf_linen', { color: 0xf0e8e0, bevel: 0.01 }); mb.pop();
      for (const s of [-1, 1]) { mb.push(); mb.translate(x, 0.751, z); mb.rotateY(-a + Math.PI / 2); mb.box(s * 0.14, 0, 0, 0.018, 0.004, 0.18, 'fd_steel', { color: 0xf0f2f4, bevel: false }); mb.pop(); }
    }
    mb.cylinder(0.02, 0.75, 0, 0.022, 0.14, 10, 'bf_glass', { rTop: 0.012, emissive: 0.05 });
    rod(mb, 0.02, 0.8, 0, 0.03, 0.95, 0.0, 0.003, 4, 'white', { color: 0x2a6a2a });
    lump(mb, 0.03, 0.96, 0, 0.025, 0.02, 0.025, 'fd_berry', { segs: 10, rings: 6, color: 0xff6060 });
    for (const dx of [-0.08, -0.05]) { mb.cylinder(dx, 0.75, 0.1, 0.012, 0.05, 8, 'fd_china', { color: dx < -0.06 ? 0xf8f8f8 : 0x404040 }); mb.sphere(dx, 0.8, 0.1, 0.012, 6, 4, 'fd_steel'); }
  },
});

// ================================================================ the Kids' Club
defObj({
  key: 'kc_tv', name: "Children's Television", height: 1.15, block: 'low', movable: 30, sound: 'plastic', hp: 120, power: true, hum: 'tv',
  light: { color: 0xc0e0ff, intensity: 0.55, radius: 3.2, y: 0.8, kind: 'screen', power: true },
  desc: 'A fat wood-effect television on a low cabinet, the cartoon test card on it day and night: the rainbow, the balloons, the colour bars, a tone too high to hear. A row of beanbags in front of it.',
  tags: [...T, 'kids', 'tv', 'screen'],
  model: (mb) => {
    mb.box(0, 0, WZ + 0.3, 0.9, 0.42, 0.5, 'kc_birch', { bevel: 0.02 });
    mb.box(0, 0.42, WZ + 0.27, 0.74, 0.56, 0.46, 'wood_dark', { color: 0xa87a4a, bevel: 0.03 });
    mb.box(0, 0.47, WZ + 0.5, 0.56, 0.44, 0.01, 'kc_testcard', { fit: true, emissive: 1.1, bevel: false } as never);
    mb.box(0.3, 0.5, WZ + 0.505, 0.06, 0.36, 0.006, 'plastic_black', { bevel: false });
    for (let i = 0; i < 3; i++) mb.cylinderZ(0.3, 0.8 - i * 0.07, WZ + 0.51, 0.015, 0.02, 8, 'ht_brass', { caps: true });
    rod(mb, 0.1, 0.98, WZ + 0.2, -0.12, 1.28, WZ + 0.18, 0.005, 4, 'fd_steel'); rod(mb, 0.1, 0.98, WZ + 0.2, 0.3, 1.26, WZ + 0.24, 0.005, 4, 'fd_steel');
  },
});
defObj({
  key: 'kc_cubby', name: 'Toy Cubbies', w: 2, d: 1, height: 1.05, block: 'solid', movable: 40, sound: 'wood', hp: 220,
  desc: 'Low birch cubbies painted red, blue, yellow and green, a toy in every hole: building blocks, a plush rabbit, a xylophone, stacking rings, a wooden train, a ball. Everything is put away. Nobody put it away.',
  tags: [...T, 'kids', 'shelf', 'toys'],
  container: { name: 'Toy Cubbies', kind: 'shelf', capacity: 12, loot: 'toy_box' },
  model: (mb) => {
    mb.setFacets(false);
    const z = WZ + 0.22, cols = ['kc_wood_r', 'kc_wood_b', 'kc_wood_y', 'kc_wood_g'];
    mb.box(0, 0, z, 1.9, 0.04, 0.42, 'kc_birch'); mb.box(0, 1.0, z, 1.9, 0.04, 0.42, 'kc_birch', { bevel: 0.01 });
    mb.box(0, 0.5, z, 1.86, 0.03, 0.42, 'kc_birch');
    for (let i = 0; i <= 4; i++) mb.box(-0.93 + i * 0.465, 0, z, 0.03, 1.02, 0.42, 'kc_birch');
    mb.box(0, 0, WZ + 0.02, 1.9, 1.02, 0.02, 'kc_birch', { color: 0xe8d8c0 });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const x = -0.7 + c * 0.465, y = 0.04 + r * 0.5, k = r * 4 + c;
      mb.box(x, y, WZ + 0.035, 0.43, 0.45, 0.01, cols[(c + r) % 4], { bevel: false });
      if (k === 0) for (let i = 0; i < 6; i++) mb.box(x - 0.12 + (i % 3) * 0.09, y + Math.floor(i / 3) * 0.08, z + 0.02, 0.08, 0.08, 0.08, cols[i % 4], { bevel: 0.008 });
      else if (k === 1) { lump(mb, x, y + 0.13, z, 0.1, 0.12, 0.08, 'kc_plush', { segs: 10, rings: 8 }); lump(mb, x, y + 0.3, z, 0.07, 0.07, 0.06, 'kc_plush', { segs: 10, rings: 8 }); for (const sx of [-1, 1]) capsule(mb, x + sx * 0.03, y + 0.34, z, x + sx * 0.05, y + 0.45, z - 0.01, 0.022, 'kc_plush'); }
      else if (k === 2) { for (let i = 0; i < 6; i++) mb.box(x - 0.12 + i * 0.05, y + 0.05, z + 0.02, 0.04, 0.01, 0.18 - i * 0.015, cols[i % 4], { bevel: false }); mb.box(x, y, z + 0.02, 0.34, 0.05, 0.22, 'kc_birch'); }
      else if (k === 3) { mb.cylinder(x, y, z, 0.012, 0.32, 6, 'kc_birch'); for (let i = 0; i < 5; i++) torus(mb, x, y + 0.03 + i * 0.05, z, 0.12 - i * 0.018, 0.024, 14, 6, cols[i % 4]); }
      else if (k === 4) { mb.box(x - 0.08, y, z, 0.14, 0.1, 0.08, 'kc_wood_r', { bevel: 0.01 }); mb.box(x - 0.1, y + 0.1, z, 0.06, 0.06, 0.06, 'kc_wood_r'); mb.box(x + 0.09, y, z, 0.12, 0.08, 0.08, 'kc_wood_b', { bevel: 0.01 }); for (const dx of [-0.12, -0.04, 0.05, 0.13]) mb.cylinderZ(x + dx, y + 0.02, z + 0.045, 0.022, 0.01, 10, 'plastic_black', { caps: true }); }
      else if (k === 5) lump(mb, x, y + 0.12, z, 0.12, 0.12, 0.12, 'kc_wood_y', { segs: 14, rings: 10, color: 0xffffff });
      else if (k === 6) { for (let i = 0; i < 3; i++) lump(mb, x - 0.1 + i * 0.1, y + 0.05, z, 0.045, 0.05, 0.045, 'kc_plush_b', { segs: 8, rings: 6 }); }
      else { mb.box(x, y, z, 0.3, 0.18, 0.26, 'kc_wood_g', { bevel: 0.01 }); mb.box(x, y + 0.18, z, 0.32, 0.02, 0.28, 'kc_wood_y'); }
    }
  },
});
defObj({
  key: 'kc_drawings', name: 'Crayon Drawings', height: 1.6, block: 'none', onWall: true, movable: 0, sound: 'paper', flammable: 1, hp: 5,
  desc: 'Children\'s drawings taped to the wall with masking tape: the hotel with all its windows, a garden and a cat, the pool with a red ring, and a very big pink lady in curlers, taller than the hotel, seen from behind.',
  tags: [...T, 'kids', 'paper', 'wall'],
  variant: (s) => String((s.v ?? 0) % 4),
  model: (mb, s) => {
    const v = (s.v ?? 0) % 4;
    for (const [dx, dy, a, k] of [[-0.2, 1.22, 0.06, v], [0.2, 1.3, -0.05, (v + 1) % 4], [0.02, 0.86, 0.03, (v + 2) % 4]] as const) {
      mb.push(); mb.translate(dx, dy, WZ + 0.004); mb.rotateZ(a);
      mb.box(0, 0, 0, 0.34, 0.26, 0.002, { south: 'kc_draw_' + k, all: 'kc_paper' } as never, { fit: { south: true }, bevel: false } as never);
      for (const [tx, ty] of [[-0.16, 0.24], [0.16, 0.24], [-0.16, 0.0], [0.16, 0.0]] as const) mb.box(tx, ty - 0.012, 0.003, 0.05, 0.024, 0.001, 'kc_tape', { bevel: false });
      mb.pop();
    }
  },
});
defObj({
  key: 'kc_craft', name: 'Craft Table', w: 2, d: 1, height: 0.6, block: 'table', surface: 0.5, movable: 14, sound: 'wood', hp: 70,
  desc: 'A low table set for six small chairs, laid for crafts: sugar paper, a tin of crayons, a pot of paste with its brush, blunt scissors, a paper chain half made. The paste is still wet.',
  tags: [...T, 'kids', 'table', 'craft'],
  model: (mb) => {
    mb.setFacets(false);
    mb.box(0, 0.46, 0, 1.6, 0.04, 0.7, 'kc_wood_y', { bevel: 0.015 });
    for (const sx of [-0.72, 0.72]) for (const sz of [-0.28, 0.28]) mb.cylinder(sx, 0, sz, 0.03, 0.46, 8, 'kc_wood_r');
    for (const [x, z, a, c] of [[-0.5, -0.1, 0.1, 0xf0a0b8], [0.1, 0.12, -0.2, 0x90c8f0], [0.45, -0.15, 0.3, 0xf8e080]] as const) { mb.push(); mb.translate(x, 0.501, z); mb.rotateY(a); mb.box(0, 0, 0, 0.3, 0.003, 0.22, 'kc_paper', { color: c, bevel: false }); mb.pop(); }
    mb.box(-0.15, 0.5, -0.2, 0.18, 0.05, 0.1, 'fd_steel', { color: 0xe84040 });
    for (let i = 0; i < 8; i++) { const a = i * 0.7; rod(mb, -0.2 + i * 0.012, 0.53, -0.2, -0.2 + i * 0.012 + Math.cos(a) * 0.02, 0.6, -0.2 + Math.sin(a) * 0.02, 0.005, 4, 'white', { color: [0xe83030, 0x3a6ae8, 0x3ab83a, 0xf0c020, 0x9a40c0, 0xf08020, 0x202020, 0xf070b0][i] }); }
    mb.cylinder(0.3, 0.5, 0.18, 0.04, 0.06, 10, 'fd_china'); rod(mb, 0.3, 0.52, 0.18, 0.34, 0.64, 0.2, 0.005, 4, 'kc_birch');
    for (let i = 0; i < 9; i++) torus(mb, -0.55 + i * 0.05, 0.515, 0.22, 0.03, 0.006, 8, 3, 'kc_paper', { color: [0xe83030, 0x3a6ae8, 0x3ab83a, 0xf0c020][i % 4] });
    mb.push(); mb.translate(0.62, 0.505, 0.05); mb.rotateY(0.5); mb.box(0, 0, 0, 0.1, 0.008, 0.03, 'kc_wood_b', { bevel: false }); mb.box(0.07, 0, 0, 0.06, 0.004, 0.012, 'fd_steel', { bevel: false }); mb.pop();
  },
});
/** the toys that are never quite where they were (src/game/hotelWing.ts moves them when nobody is looking) */
const TOYS = ['horse', 'bunny', 'train', 'duck', 'blocks', 'bear'] as const;
defObj({
  key: 'kc_toy', name: 'Toy', height: 0.7, block: 'none', movable: 3, sound: 'plastic', hp: 30,
  desc: 'A child\'s toy left out on the mat. You are fairly sure it was facing the other way.',
  tags: [...T, 'kids', 'toy'],
  variant: (s) => TOYS[(s.v ?? 0) % TOYS.length],
  model: (mb, s) => {
    mb.setFacets(false);
    const k = TOYS[(s.v ?? 0) % TOYS.length];
    if (k === 'horse') {
      // a dapple-grey rocking horse on red bow rockers, a red saddle, a real-hair mane
      for (const sx of [-1, 1]) { for (let i = 0; i < 10; i++) { const a0 = -0.6 + (i / 10) * 1.2, a1 = -0.6 + ((i + 1) / 10) * 1.2; rod(mb, sx * 0.12, 0.9 - Math.cos(a0) * 0.86, Math.sin(a0) * 0.86 * 0.6, sx * 0.12, 0.9 - Math.cos(a1) * 0.86, Math.sin(a1) * 0.86 * 0.6, 0.02, 6, 'kc_wood_r'); } }
      for (const dz of [-0.18, 0.18]) for (const sx of [-1, 1]) rod(mb, sx * 0.12, 0.06, dz, sx * 0.07, 0.32, dz * 0.8, 0.022, 6, 'kc_birch', { color: 0xf0f0f0 });
      lump(mb, 0, 0.4, 0, 0.1, 0.1, 0.24, 'kc_plush', { segs: 12, rings: 8, color: 0xf4f4f4 });
      capsule(mb, 0, 0.44, 0.18, 0, 0.62, 0.26, 0.055, 'kc_plush', { color: 0xf0f0f0 });
      lump(mb, 0, 0.64, 0.33, 0.05, 0.05, 0.1, 'kc_plush', { segs: 10, rings: 8, color: 0xf0f0f0 });
      for (let i = 0; i < 8; i++) mb.box(0, 0.52 + i * 0.022, 0.14 + i * 0.02, 0.02, 0.05, 0.03, 'kc_plush_b', { color: 0x6a6a6a, bevel: false });
      mb.box(0, 0.48, -0.06, 0.2, 0.04, 0.16, 'kc_wood_r', { bevel: 0.01 });
    } else if (k === 'bunny') {
      lump(mb, 0, 0.16, 0, 0.13, 0.16, 0.11, 'kc_plush', { segs: 12, rings: 10, flatBottom: true });
      lump(mb, 0, 0.38, 0.02, 0.1, 0.09, 0.09, 'kc_plush', { segs: 12, rings: 8 });
      for (const sx of [-1, 1]) { mb.push(); mb.translate(sx * 0.04, 0.44, 0.0); mb.rotateZ(sx * 0.25); lump(mb, 0, 0.1, 0, 0.026, 0.11, 0.014, 'kc_plush', { segs: 8, rings: 6 }); mb.pop(); lump(mb, sx * 0.1, 0.05, 0.05, 0.05, 0.035, 0.07, 'kc_plush', { segs: 8, rings: 6 }); }
      mb.box(0, 0.29, 0.08, 0.1, 0.03, 0.02, 'kc_wood_b', { bevel: false });
    } else if (k === 'train') {
      for (let i = 0; i < 3; i++) { const z = -0.25 + i * 0.22; mb.box(0, 0.05, z, 0.12, 0.1, 0.18, i ? 'kc_wood_b' : 'kc_wood_r', { bevel: 0.01 }); for (const sx of [-1, 1]) for (const dz of [-0.05, 0.05]) mb.cylinderX(sx * 0.065, 0.04, z + dz, 0.03, 0.02, 10, 'kc_wood_y', { caps: true }); }
      mb.box(0, 0.15, 0.17, 0.12, 0.1, 0.08, 'kc_wood_r', { bevel: 0.01 }); mb.cylinder(0, 0.15, 0.25, 0.03, 0.08, 10, 'kc_wood_g');
    } else if (k === 'duck') {
      lump(mb, 0, 0.12, 0, 0.09, 0.07, 0.12, 'kc_wood_y', { segs: 12, rings: 8 });
      lump(mb, 0, 0.22, 0.08, 0.06, 0.06, 0.06, 'kc_wood_y', { segs: 10, rings: 8 });
      lump(mb, 0, 0.21, 0.15, 0.03, 0.012, 0.04, 'kc_wood_r', { segs: 8, rings: 5 });
      for (const sx of [-1, 1]) for (const dz of [-0.06, 0.06]) mb.cylinderX(sx * 0.08, 0.04, dz, 0.04, 0.02, 12, 'kc_wood_r', { caps: true });
      rod(mb, 0, 0.06, 0.12, 0.05, 0.0, 0.4, 0.003, 4, 'white', { color: 0xe83030 });
    } else if (k === 'blocks') {
      const C = ['kc_wood_r', 'kc_wood_b', 'kc_wood_y', 'kc_wood_g'];
      for (let i = 0; i < 6; i++) { const lvl = i < 3 ? 0 : i < 5 ? 1 : 2, j = i < 3 ? i : i < 5 ? i - 3 : 0; mb.push(); mb.translate(-0.1 + j * 0.1 + lvl * 0.05, lvl * 0.09, 0); mb.rotateY((i * 0.37) % 0.3); mb.box(0, 0, 0, 0.09, 0.09, 0.09, C[i % 4], { bevel: 0.008 }); mb.pop(); }
    } else {
      lump(mb, 0, 0.2, 0, 0.17, 0.2, 0.14, 'kc_plush_b', { segs: 12, rings: 10, flatBottom: true });
      lump(mb, 0, 0.48, 0.02, 0.13, 0.12, 0.12, 'kc_plush_b', { segs: 12, rings: 8 });
      for (const sx of [-1, 1]) { lump(mb, sx * 0.1, 0.58, 0.0, 0.045, 0.045, 0.025, 'kc_plush_b', { segs: 8, rings: 6 }); capsule(mb, sx * 0.14, 0.32, 0.04, sx * 0.22, 0.18, 0.12, 0.05, 'kc_plush_b'); lump(mb, sx * 0.1, 0.05, 0.12, 0.06, 0.05, 0.09, 'kc_plush_b', { segs: 8, rings: 6 }); }
      lump(mb, 0, 0.45, 0.12, 0.05, 0.04, 0.03, 'kc_plush', { segs: 8, rings: 6, color: 0xe8d0b0 });
      mb.box(0, 0.36, 0.12, 0.16, 0.03, 0.03, 'kc_wood_r', { bevel: false });
    }
  },
});
defObj({
  key: 'kc_bunting', name: 'Bunting', w: 3, height: 2.4, block: 'none', onWall: true, movable: 1, sound: 'paper', flammable: 1, hp: 5,
  desc: 'Paper bunting in red, yellow, blue and green, strung across the wall for a party that was never held.',
  tags: [...T, 'kids', 'party', 'wall'],
  model: (mb) => {
    for (let i = 0; i < 15; i++) {
      const x = -1.4 + i * 0.2, y = 2.25 - Math.sin((i / 14) * Math.PI) * 0.3, c = [0xe83040, 0xf0c020, 0x3a8ae8, 0x4ab84a][i % 4];
      mb.triRaw([[x - 0.08, y, WZ + 0.03], [x, y - 0.18, WZ + 0.03], [x + 0.08, y, WZ + 0.03]], [[0, 0], [0.5, 1], [1, 0]], 'kc_paper', c);
      if (i < 14) rod(mb, x, y, WZ + 0.03, x + 0.2, 2.25 - Math.sin(((i + 1) / 14) * Math.PI) * 0.3, WZ + 0.03, 0.003, 3, 'white', { color: 0xf0f0e0 });
    }
  },
});
void THREE;
