// The Halcyon Kids' Club, lived in (round 33): everything a playroom gathers when children really use it. A road-map
// rug with its cars still out on it and the wooden garage, beanbags slumped round the television, the toy chest open
// and spilling, a tower of alphabet blocks, a heap of plush animals, the easel with its paint pots and a splash mat
// spattered every colour, a dress-up rack of capes and tutus with a mirror and a shelf of hats, a play kitchen with
// its pans and plastic food, and a book corner: a rainbow rug, floor cushions, a front-facing rack of picture books
// and a striped play tent. Drawings on every wall (src/content/furniture/zk_hotel_wing.ts has the cubbies, the
// television, the craft table and the drawings; src/world/gen/z_hotel.ts puts it all in the room).
// Texture prefix: kc_
import { defObj } from '../../world/objects';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { mixHex, ph, type PixelCanvas } from '../../gfx/pixel';
import { rod, torus, disc } from './b_common';
import { WZ } from './a_lib';
import { lump, capsule } from '../foodArt';

const T = ['hotel', 'ht', 'kids'];
const wrap = (v: number, n: number) => ((v % n) + n) % n;
function vn(x: number, y: number, c: number, W: number, H: number, s: number) {
  const gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy, nx = Math.max(1, Math.round(W / c)), ny = Math.max(1, Math.round(H / c));
  const h = (i: number, j: number) => ph(wrap(i, nx), wrap(j, ny), s);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(gx, gy) * (1 - sx) + h(gx + 1, gy) * sx) * (1 - sy) + (h(gx, gy + 1) * (1 - sx) + h(gx + 1, gy + 1) * sx) * sy;
}
const CRAY = [0xe83030, 0x3a6ae8, 0x3ab83a, 0xf0c020, 0x9a40c0, 0xf08020, 0xf070b0, 0x40c0d0];

// ================================================================ textures
/** the road-map play rug: grass, a racetrack loop of road with its dashed line, a road off it to a car park and one
 *  down to the edge (T-junctions only), a river under a bridge, a pond, houses and a school, trees, a level crossing */
function roadRug(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  // a rounded-rectangle loop: signed distance to its centre line
  const loop = (x: number, y: number) => { const qx = Math.abs(x - 62) - 36, qy = Math.abs(y - 46) - 12, r = 16; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  const riverX = (y: number) => 104 + Math.sin(y * 0.09) * 5 + y * 0.12;
  pc.each((x, y) => {
    const e = Math.min(x, y, W - 1 - x, H - 1 - y);
    let c = mixHex(0x5aa83a, 0x74c048, vn(x, y, 6, W, H, 7101) * 0.7 + ph(x, y, 7102) * 0.3);
    // the river and the pond
    const rv = Math.abs(x - riverX(y));
    if (rv < 6) c = rv < 4.5 ? mixHex(0x3a8ad8, 0x5aa8e8, vn(x, y, 3, W, H, 7103)) : 0xd8c890;
    if (Math.hypot((x - 22) / 9, (y - 74) / 6) < 1) c = Math.hypot((x - 22) / 9, (y - 74) / 6) < 0.8 ? 0x4a98e0 : 0xd8c890;
    // the loop road, a road to the car park (north) and one to the south edge
    const dl = Math.abs(loop(x, y)), side = (x > 46 && x < 54 && y < 34) || (x > 26 && x < 34 && y > 58);
    if (dl < 4.5 || side) {
      c = mixHex(0x4a4a52, 0x5a5a62, ph(x, y, 7104));
      if (dl < 4.5 && dl > 3.8) c = 0x8a8a90;
      // the dashed centre line, and a zebra crossing on the north straight
      if (dl < 0.6 && Math.floor((x + y) / 3) % 2 === 0) c = 0xf4f4f0;
      if (side && (x === 50 || x === 30) && y % 4 < 2) c = 0xf4f4f0;
      if (y > 30 && y < 38 && x > 70 && x < 78 && x % 2 === 0) c = 0xf8f8f8;
    }
    // the car park: grey with bays
    if (x > 40 && x < 62 && y > 2 && y < 16) { c = 0x6a6a72; if (y > 4 && y < 13 && x % 4 === 0) c = 0xf0f0f0; }
    // a railway along the south: sleepers and rails, a level crossing where the road meets it
    if (y > 84 && y < 91) { c = 0x8a6a4a; if (x % 3 === 0) c = 0x5a3a20; if (y === 86 || y === 89) c = 0xb0b4b8; if (x > 26 && x < 34) c = y === 86 || y === 89 ? 0xb0b4b8 : 0x4a4a52; }
    // the binding round the edge
    if (e < 2) c = e === 0 ? 0x2a4a9a : 0x3a62c0;
    pc.set(x, y, c);
  });
  // the bridge over the river where the loop crosses it
  for (let y = 26; y < 70; y++) { const rx = riverX(y); for (let x = Math.floor(rx - 6); x <= Math.ceil(rx + 6); x++) { const dl = Math.abs(loop(x, y)); if (dl < 5.5) pc.set(x, y, dl > 4.5 ? 0xa86a3a : (Math.floor((x + y) / 3) % 2 === 0 && dl < 0.6 ? 0xf4f4f0 : 0x7a5a3a)); } }
  // houses (roofs seen from above, a ridge line), the school with its yard, trees
  const roof = (x0: number, y0: number, w: number, h: number, col: number) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) pc.set(x, y, y === y0 + (h >> 1) ? mixHex(col, 0x000000, 0.35) : (y < y0 + (h >> 1) ? mixHex(col, 0xffffff, 0.12) : col)); for (let x = x0; x < x0 + w; x++) { pc.set(x, y0 + h, 0x3a6a2a); } };
  for (const [x, y, w, h, c] of [[12, 8, 9, 7, 0xc83a2a], [24, 9, 8, 6, 0x3a5ab0], [70, 6, 10, 7, 0xc8902a], [84, 8, 8, 6, 0xc83a2a], [46, 40, 10, 8, 0xd84a3a], [62, 40, 9, 8, 0x5a8ac8], [76, 52, 8, 6, 0x8a5a9a], [40, 66, 9, 7, 0xc83a2a], [6, 40, 8, 10, 0xc8902a], [114, 74, 9, 7, 0x3a5ab0]] as const) roof(x, y, w, h, c);
  // the school: a long white roof with a red stripe and its yard with a hopscotch
  for (let y = 56; y < 66; y++) for (let x = 52; x < 74; x++) pc.set(x, y, y < 58 ? 0xc8302a : 0xe8e4dc);
  for (let i = 0; i < 4; i++) for (let y = 68 + i * 3; y < 70 + i * 3; y++) for (let x = 60; x < 63; x++) pc.set(x, y, 0xf4f0c0);
  // trees: a dark crown with a light top, their shadow to the south-east
  for (let i = 0; i < 46; i++) {
    const x = Math.round(ph(i, 1, 7111) * (W - 8)) + 4, y = Math.round(ph(i, 2, 7111) * (H - 8)) + 4;
    if (Math.abs(loop(x, y)) < 7 || Math.abs(x - riverX(y)) < 8 || (y > 80 && y < 94) || (x > 38 && x < 64 && y < 18) || (x > 50 && x < 76 && y > 54 && y < 80)) continue;
    pc.ellipseBlend(x + 1, y + 1, 3, 2.4, 0x2a4a1a, 0.5);
    pc.circle(x, y, 2, 0x2a7a2a); pc.set(x - 1, y - 1, 0x5ab84a); pc.set(x, y - 1, 0x4aa83a);
  }
  // ducks on the pond, a boat on the river
  for (const [x, y] of [[19, 73], [24, 75]] as const) { pc.set(x, y, 0xf8f8f8); pc.set(x + 1, y, 0xf0c020); }
  for (let x = -2; x <= 2; x++) pc.set(Math.round(riverX(60)) + x, 60, 0xc83a2a);
}
/** a child's painting on the easel: thick wet strokes of poster paint, a house under a rainbow, a big sun, the grass */
function easelPaint(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  pc.each((x, y) => pc.set(x, y, mixHex(0xf8f4ea, 0xfffcf4, ph(x, y, 7201) * 0.5)));
  const stroke = (x0: number, y0: number, x1: number, y1: number, r: number, c: number) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); pc.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * 9) * 0.4, r, r * 0.8, c); } };
  // the rainbow: arcs of red, orange, yellow, green, blue
  [0xe83030, 0xf08020, 0xf0d020, 0x3ab83a, 0x3a6ae8].forEach((c, k) => { const R = 22 - k * 2.6; for (let a = 0.15; a < Math.PI - 0.15; a += 0.08) stroke(W / 2 + Math.cos(a) * R, H * 0.62 - Math.sin(a) * R * 0.9, W / 2 + Math.cos(a + 0.08) * R, H * 0.62 - Math.sin(a + 0.08) * R * 0.9, 1.2, c); });
  // the sun in the corner with seven rays
  pc.circle(7, 7, 4, 0xf8c820); for (let a = 0; a < 7; a++) stroke(7 + Math.cos(a * 0.9) * 5, 7 + Math.sin(a * 0.9) * 5, 7 + Math.cos(a * 0.9) * 8, 7 + Math.sin(a * 0.9) * 8, 0.7, 0xf0a820);
  // grass and a house: a red box, a brown roof, a blue door
  for (let x = 0; x < W; x += 2) stroke(x, H - 4, x + 1, H - 1, 1.3, 0x3aa838);
  for (let y = H - 18; y < H - 5; y++) stroke(W / 2 - 7, y, W / 2 + 7, y, 0.8, 0xd83a2a);
  for (let k = 0; k < 7; k++) stroke(W / 2 - 9 + k, H - 18 - k, W / 2 + 9 - k, H - 18 - k, 0.8, 0x8a4a20);
  stroke(W / 2, H - 10, W / 2, H - 5, 1.6, 0x2a5ab8);
  // drips where the paint was too wet
  for (let i = 0; i < 6; i++) { const x = 4 + ph(i, 1, 7202) * (W - 8), y = 20 + ph(i, 2, 7202) * 10, c = CRAY[i % 5]; for (let k = 0; k < 4 + (i % 3); k++) pc.set(Math.round(x), Math.round(y + k), c); }
}
/** more crayon drawings for the walls: a rainbow and clouds, holding hands by a house, a dinosaur, a rocket and the
 *  moon, a boat on the waves, a big flower with a bee */
function crayon2(pc: PixelCanvas, v: number) {
  const W = pc.w, H = pc.h, s = 7300 + v * 11;
  pc.each((x, y) => pc.set(x, y, v % 3 === 1 ? mixHex(0xf8e8c8, 0xfff4dc, ph(x, y, s) * 0.6) : v % 3 === 2 ? mixHex(0xe0ecf8, 0xf0f6ff, ph(x, y, s) * 0.6) : mixHex(0xf4f0e6, 0xfffdf6, ph(x, y, s) * 0.6)));
  const scr = (x0: number, y0: number, x1: number, y1: number, c: number) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); const x = x0 + (x1 - x0) * t + (ph(i, v, s + 1) - 0.5) * 0.9, y = y0 + (y1 - y0) * t + (ph(v, i, s + 2) - 0.5) * 0.9; if (ph(i, 3, s + 3) < 0.86) pc.set(Math.round(x), Math.round(y), c); } };
  const fill = (x0: number, y0: number, x1: number, y1: number, c: number) => { for (let y = y0; y <= y1; y += 1) scr(x0, y, x1, y + (ph(y, v, s + 4) - 0.5) * 2, c); };
  const ring = (cx: number, cy: number, rx: number, ry: number, c: number) => { for (let a = 0; a < 13; a++) scr(cx + Math.cos(a * 0.5) * rx, cy + Math.sin(a * 0.5) * ry, cx + Math.cos(a * 0.5 + 0.5) * rx, cy + Math.sin(a * 0.5 + 0.5) * ry, c); };
  if (v === 0) {        // a rainbow and two clouds
    [0xe83030, 0xf08020, 0xf0c020, 0x3ab83a, 0x3a6ae8, 0x9a40c0].forEach((c, k) => { const R = 13 - k * 1.4; for (let a = 0; a < 10; a++) scr(W / 2 + Math.cos(Math.PI + a * 0.314) * R, H - 4 + Math.sin(Math.PI + a * 0.314) * R, W / 2 + Math.cos(Math.PI + (a + 1) * 0.314) * R, H - 4 + Math.sin(Math.PI + (a + 1) * 0.314) * R, c); });
    for (const cx of [6, W - 7]) { ring(cx, H - 6, 4, 2.5, 0x8ab0e0); fill(cx - 3, H - 7, cx + 3, H - 5, 0xf8f8ff); }
  } else if (v === 1) { // holding hands by the house: three of them, the tall one in the middle
    fill(2, 8, 11, H - 3, 0xe85a3a); for (let k = 0; k < 6; k++) scr(1 + k, 8 - k, 12 - k, 8 - k, 0x6a3a1a);
    for (const [x, h, c] of [[16, 9, 0x3a6ae8], [21, 13, 0xe83030], [26, 8, 0x3ab83a]] as const) { ring(x, H - 3 - h, 1.6, 1.6, 0x8a5a3a); scr(x, H - 1 - h, x, H - 6, c); scr(x, H - 6, x - 2, H - 2, c); scr(x, H - 6, x + 2, H - 2, c); scr(x - 3, H - h + 1, x + 3, H - h + 1, c); }
    for (let a = 0; a < 7; a++) scr(W - 4, 4, W - 4 + Math.cos(a * 0.9) * 3.5, 4 + Math.sin(a * 0.9) * 3.5, 0xf0c020);
  } else if (v === 2) { // a dinosaur: a long green neck, spikes down its back, a volcano
    fill(6, H - 11, 20, H - 6, 0x3ab83a); scr(18, H - 10, 24, H - 18, 0x3ab83a); scr(19, H - 10, 25, H - 18, 0x3ab83a); fill(23, H - 20, 27, H - 17, 0x3ab83a);
    scr(6, H - 9, 1, H - 12, 0x3ab83a); for (let i = 0; i < 5; i++) scr(8 + i * 2.5, H - 11, 9 + i * 2.5, H - 14, 0xf08020);
    for (const x of [8, 11, 15, 18]) scr(x, H - 6, x, H - 2, 0x2a8a2a); pc.set(26, H - 19, 0x101010);
    for (let k = 0; k < 7; k++) scr(W - 12 + k, H - 2 - k * 1.3, W - k, H - 2 - k * 1.3, 0x8a5a3a); fill(W - 8, 2, W - 4, 5, 0xf04020);
  } else if (v === 3) { // a rocket to the moon among the stars
    for (let i = 0; i < 9; i++) pc.set(Math.round(ph(i, 1, s) * (W - 2)) + 1, Math.round(ph(i, 2, s) * (H - 2)) + 1, 0xf0c020);
    fill(10, 6, 15, H - 7, 0xd8d8e0); for (let k = 0; k < 4; k++) scr(10 + k * 0.6, 6 - k, 15 - k * 0.6, 6 - k, 0xe83030);
    scr(9, H - 7, 7, H - 3, 0xe83030); scr(16, H - 7, 18, H - 3, 0xe83030); fill(11, H - 6, 14, H - 3, 0xf08020); ring(12.5, 11, 1.4, 1.4, 0x3a6ae8);
    ring(W - 7, 7, 4.5, 4.5, 0xc8c8a0); fill(W - 10, 5, W - 5, 9, 0xf0f0c8);
  } else if (v === 4) { // a boat on the waves, a gull
    for (let x = 0; x < W; x += 3) { scr(x, H - 4, x + 1.5, H - 6, 0x3a6ae8); scr(x + 1.5, H - 6, x + 3, H - 4, 0x3a6ae8); }
    fill(8, H - 9, 22, H - 6, 0x8a4a20); scr(15, H - 9, 15, 3, 0x5a3a1a); for (let k = 0; k < 9; k++) scr(15, 4 + k, 15 + k * 0.8, 4 + k, 0xe83030);
    scr(W - 9, 6, W - 7, 4, 0x404040); scr(W - 7, 4, W - 5, 6, 0x404040);
  } else {              // a flower taller than the house, a bee
    scr(W / 2, H - 2, W / 2, 10, 0x2a8a2a); scr(W / 2, H - 8, W / 2 + 4, H - 11, 0x2a8a2a);
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; ring(W / 2 + Math.cos(a) * 4, 8 + Math.sin(a) * 4, 2.4, 2.4, 0xf070b0); }
    fill(W / 2 - 1, 7, W / 2 + 1, 9, 0xf0c020); fill(4, 6, 7, 8, 0xf0c020); scr(4, 7, 7, 7, 0x202020);
  }
}
/** a picture book's cover, front on: a band of colour, a big simple picture, the title strip */
function bookCover(pc: PixelCanvas, v: number) {
  const W = pc.w, H = pc.h;
  const bg = [0xf0c830, 0x3a8ad8, 0xe8584a, 0x5ab85a, 0xa868c8, 0xf09040][v % 6], fg = [0xe83030, 0xf8f0d0, 0x2a2a6a, 0xf8e040, 0xf8d0e8, 0x3a3a8a][v % 6];
  pc.each((x, y) => pc.set(x, y, mixHex(bg, 0xffffff, ph(x, y, 7400 + v) * 0.12)));
  for (let x = 0; x < W; x++) { pc.set(x, 0, mixHex(bg, 0x000000, 0.3)); pc.set(x, H - 1, mixHex(bg, 0x000000, 0.3)); }
  for (let y = 0; y < H; y++) pc.set(0, y, mixHex(bg, 0x000000, 0.4));
  for (let x = 2; x < W - 2; x++) for (let y = 2; y < 5; y++) pc.set(x, y, 0xf8f4e8);
  for (let x = 3; x < W - 3; x += 2) pc.set(x, 3, 0x3a3a3a);
  const cx = W / 2, cy = H * 0.62;
  if (v % 6 === 0) { pc.ellipse(cx, cy, 4, 3.5, 0xe8a040); pc.circle(cx - 2, cy - 3.5, 1.4, 0xe8a040); pc.circle(cx + 2, cy - 3.5, 1.4, 0xe8a040); pc.set(cx - 1, cy - 1, 0x202020); pc.set(cx + 1, cy - 1, 0x202020); }          // a bear
  else if (v % 6 === 1) { pc.ellipse(cx, cy + 2, 5, 1.5, 0xc83a2a); pc.vline(cx, cy - 4, cy + 1, 0x5a3a20); for (let k = 0; k < 4; k++) pc.hline(cx + 1, cx + 4 - k, cy - 3 + k, 0xf8f8f8); }                     // a boat
  else if (v % 6 === 2) { pc.circle(cx, cy, 4, 0xf8e8a0); pc.circle(cx + 2, cy - 1, 3.4, bg); for (let i = 0; i < 4; i++) pc.set(2 + i * 2, 7 + (i % 2) * 2, 0xf8f8d0); }                                       // the moon
  else if (v % 6 === 3) { pc.ellipse(cx, cy + 1, 4.5, 3, 0x2a8a2a); pc.vline(cx + 3, cy - 4, cy, 0x2a8a2a); pc.circle(cx + 3, cy - 4, 1.4, 0x2a8a2a); for (let k = 0; k < 3; k++) pc.set(cx - 3 + k * 2, cy - 2, 0xe8a020); } // a dinosaur
  else if (v % 6 === 4) { pc.ellipse(cx, cy, 4.5, 3.6, 0x9a9aa8); pc.vline(cx - 4, cy, cy + 4, 0x9a9aa8); pc.set(cx - 5, cy + 4, 0x9a9aa8); pc.circle(cx + 3, cy - 2, 2.2, 0xb0b0c0); }                   // an elephant
  else { pc.circle(cx, cy, 3, 0xf8d020); for (let a = 0; a < 7; a++) pc.set(Math.round(cx + Math.cos(a * 0.9) * 5), Math.round(cy + Math.sin(a * 0.9) * 5), 0xf8a020); }                                       // the sun
}
addTextureModule(() => {
  const A = atlas();
  A.add('kc_road', 128, 96, roadRug);
  A.add('kc_bind', 8, 8, (pc) => pc.each((x, y) => pc.set(x, y, (x + y) % 3 ? 0x3a62c0 : 0x2a4a9a)), 0.1, 0.1);
  // the rainbow reading rug: rings of soft wool, worn at the middle
  A.add('kc_rainbow', 64, 64, (pc) => pc.each((x, y) => {
    const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32, k = Math.floor(d * 7), C = [0xf8f0e0, 0x9a60c8, 0x3a6ae8, 0x3ab8a8, 0x5ab84a, 0xf0c830, 0xf08a30, 0xe8484a];
    let c = C[Math.min(7, k)]; if (d > 1) { pc.set(x, y, 0x000000, 0); return; }
    c = mixHex(c, 0xffffff, ph(x, y, 7501) * 0.15); if (ph(x >> 1, y >> 1, 7502) < 0.1) c = mixHex(c, 0x000000, 0.12);
    pc.set(x, y, c);
  }));
  // beanbags: a heavy corded cotton in five colours, the stitched seams darker
  for (const [k, a, b] of [['r', 0xb82a26, 0xd8443a], ['b', 0x2a52a8, 0x3a6ec8], ['y', 0xd8a01a, 0xf0bc3a], ['g', 0x358035, 0x4c9e44], ['p', 0xb85090, 0xd870ac]] as const) {
    A.add('kc_bean_' + k, 16, 16, (pc) => pc.each((x, y) => { const cord = (x % 3 === 0 ? 0.25 : 0.6) + ph(x, y, 7510) * 0.4; pc.set(x, y, mixHex(a, b, cord)); }), 0.08, 0.08);
  }
  // cushion covers: polka dots, stripes, little stars, gingham
  A.add('kc_cush_0', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, ((x + 2) % 8 < 3 && (y + 2) % 8 < 3) || ((x + 6) % 8 < 3 && (y + 6) % 8 < 3) ? 0xfaf6ec : 0xe86a8a)), 0.16, 0.16);
  A.add('kc_cush_1', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, [0xf0c830, 0xfaf6ec, 0x3a8ad8, 0xfaf6ec][(x >> 2) % 4])), 0.16, 0.16);
  A.add('kc_cush_2', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, 0x2a3a7a)); for (const [cx, cy] of [[4, 4], [12, 10], [7, 13]] as const) { pc.set(cx, cy, 0xf8e070); pc.set(cx - 1, cy, 0xf8e070); pc.set(cx + 1, cy, 0xf8e070); pc.set(cx, cy - 1, 0xf8e070); } }, 0.16, 0.16);
  A.add('kc_cush_3', 16, 16, (pc) => pc.each((x, y) => { const a = (x >> 2) % 2, b = (y >> 2) % 2; pc.set(x, y, a && b ? 0x3a9a5a : a || b ? 0x9ad0a8 : 0xf4f8f0); }), 0.16, 0.16);
  // picture books, faces out
  for (let v = 0; v < 6; v++) A.add('kc_book_' + v, 12, 16, (pc) => bookCover(pc, v));
  A.add('kc_pages', 4, 8, (pc) => pc.each((x, y) => pc.set(x, y, y % 2 ? 0xf0ead8 : 0xfaf6ea)));
  // the easel's painting, and the splash mat under it, spattered every colour
  A.add('kc_easelpaint', 40, 48, easelPaint);
  A.add('kc_splat', 32, 32, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xe8e4dc, 0xf4f0e8, ph(x, y, 7601) * 0.5)));
    for (let i = 0; i < 26; i++) { const x = ph(i, 1, 7602) * 32, y = ph(i, 2, 7602) * 32, r = 0.8 + ph(i, 3, 7602) * 2.4, c = CRAY[i % 8]; pc.ellipse(x, y, r, r * 0.8, c); for (let k = 0; k < 3; k++) pc.set(Math.round(x + (ph(i, k + 4, 7602) - 0.5) * r * 4), Math.round(y + (ph(i, k + 7, 7602) - 0.5) * r * 4), c); }
  }, 0.6, 0.6);
  // costumes: a superhero's red satin cape, a tutu's pink tulle, the pirate's blue coat, a fireman's jacket, a purple
  // princess dress with sparkles, a green dinosaur suit
  A.add('kc_satin', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xa81a1e, 0xe0403a, Math.pow(Math.sin(x * 0.4 + y * 0.05) * 0.5 + 0.5, 2)))), 0.2, 0.2);
  A.add('kc_tulle', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, (x + y) % 2 ? 0xf8b8d0 : mixHex(0xf090b4, 0xffd8e8, ph(x, y, 7611)))), 0.1, 0.1);
  A.add('kc_pirate', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, x === 7 || x === 8 ? (y % 4 === 1 ? 0xf0c040 : 0x1a2048) : mixHex(0x1e2a5a, 0x2a3a70, ph(x, y, 7612)))), 0.25, 0.25);
  A.add('kc_fire', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, y === 9 || y === 10 ? 0xd8dcd0 : y === 8 || y === 11 ? 0xf0e040 : mixHex(0xd8a018, 0xecc030, ph(x, y, 7613)))), 0.25, 0.25);
  A.add('kc_princess', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, ph(x, y, 7614) > 0.93 ? 0xfff4ff : mixHex(0x8a40b0, 0xb060d0, Math.sin(y * 0.5) * 0.5 + 0.5))), 0.2, 0.2);
  A.add('kc_dinosuit', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, ((x * 3 + y * 5) % 11) < 2 ? 0x2a7a2a : mixHex(0x4aa83a, 0x62c04a, ph(x, y, 7615)))), 0.2, 0.2);
  A.add('kc_mirror', 16, 24, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xa8c0c8, 0xe0ecf0, Math.max(0, 1 - Math.abs(x - y * 0.5 - 2) / 5) * 0.8 + ph(x, y, 7616) * 0.1))));
  // the play kitchen: cream enamel, a mint door, the black hob, the oven window, a steel sink
  A.add('kc_cream', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xf4ecd8, 0xfcf6e8, ph(x, y, 7621) * 0.5))), 0.3, 0.3);
  A.add('kc_mint', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0x8ad0b8, 0xa0e0c8, ph(x, y, 7622) * 0.5))), 0.3, 0.3);
  A.add('kc_hob', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0x18181c, 0x2a2a30, ph(x, y, 7623) * 0.5))), 0.3, 0.3);
  A.add('kc_ovenwin', 16, 12, (pc) => pc.each((x, y) => { const e = Math.min(x, y, 15 - x, 11 - y); pc.set(x, y, e < 1 ? 0xd8d0c0 : (x - y > 3 && x - y < 6) ? 0x6a7078 : mixHex(0x2a2a32, 0x3a3a44, y / 12)); }));
  // alphabet blocks: a raised letter or number on each face, the edges sanded pale
  for (let v = 0; v < 6; v++) A.add('kc_abc_' + v, 8, 8, (pc) => {
    const bg = [0xe8484a, 0x3a72d8, 0xf0c030, 0x4ab84a, 0xf08a30, 0xa860c8][v], fg = 0xfaf6ea;
    pc.each((x, y) => pc.set(x, y, x === 0 || y === 0 || x === 7 || y === 7 ? 0xf0dcb0 : bg));
    const G: string[][] = [['.##.', '#..#', '####', '#..#', '#..#'], ['###.', '#..#', '###.', '#..#', '###.'], ['.###', '#...', '#...', '#...', '.###'], ['.#..', '##..', '.#..', '.#..', '###.'], ['###.', '...#', '.##.', '#...', '####'], ['#..#', '#..#', '####', '#..#', '#..#']];
    G[v].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') pc.set(2 + i, 1 + j, fg); }));
  });
  // more drawings for the walls
  for (let v = 0; v < 6; v++) A.add('kc_draw2_' + v, 32, 24, (pc) => crayon2(pc, v));
  A.add('kc_canvas', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, Math.floor(x / 4) % 2 ? 0xf4ecd8 : (Math.floor(x / 4) % 4 === 1 ? 0xe85a5a : 0x5a8ad8))), 0.6, 0.6);
});

// ================================================================ small toys (shared by the props)
type MB = ModelBuilder;
const WOOD = ['kc_wood_r', 'kc_wood_b', 'kc_wood_y', 'kc_wood_g'];
/** a plush animal sitting up (k: 0 bear, 1 rabbit, 2 elephant, 3 lion, 4 frog, 5 dog), s its size */
export function plush(mb: MB, x: number, y: number, z: number, k: number, s = 1, ry = 0) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(ry); mb.scale(s, s, s);
  const tex = ['kc_plush_b', 'kc_plush', 'kc_plush', 'kc_plush', 'kc_plush', 'kc_plush_b'][k % 6];
  const col = [0xffffff, 0xfff4f4, 0xb8bcc8, 0xf0c050, 0x7ac05a, 0xd8b890][k % 6];
  lump(mb, 0, 0.1, 0, 0.09, 0.1, 0.075, tex, { segs: 12, rings: 9, flatBottom: true, color: col });
  lump(mb, 0, 0.25, 0.01, 0.075, 0.068, 0.068, tex, { segs: 12, rings: 9, color: col });
  for (const sx of [-1, 1]) {
    capsule(mb, sx * 0.07, 0.14, 0.02, sx * 0.1, 0.06, 0.06, 0.025, tex, { color: col });
    lump(mb, sx * 0.05, 0.025, 0.07, 0.03, 0.025, 0.045, tex, { segs: 8, rings: 6, color: col });
  }
  if (k === 0 || k === 5) for (const sx of [-1, 1]) lump(mb, sx * 0.055, 0.31, 0, 0.028, 0.028, 0.016, tex, { segs: 8, rings: 6, color: k === 5 ? 0x8a6a4a : col });
  if (k === 1) for (const sx of [-1, 1]) { mb.push(); mb.translate(sx * 0.03, 0.3, 0); mb.rotateZ(sx * 0.2); lump(mb, 0, 0.07, 0, 0.02, 0.08, 0.012, tex, { segs: 8, rings: 6, color: col }); mb.pop(); }
  if (k === 2) { capsule(mb, 0, 0.24, 0.07, 0, 0.14, 0.12, 0.018, tex, { color: col }); for (const sx of [-1, 1]) lump(mb, sx * 0.07, 0.26, -0.01, 0.045, 0.055, 0.012, tex, { segs: 8, rings: 6, color: 0xc8a8b0 }); }
  if (k === 3) lump(mb, 0, 0.255, -0.005, 0.1, 0.095, 0.06, 'kc_plush_b', { segs: 12, rings: 8, color: 0xc87a2a });
  if (k === 3) lump(mb, 0, 0.25, 0.02, 0.07, 0.065, 0.065, tex, { segs: 10, rings: 8, color: col });
  if (k === 4) for (const sx of [-1, 1]) lump(mb, sx * 0.035, 0.31, 0.03, 0.022, 0.022, 0.022, tex, { segs: 8, rings: 6, color: 0xf8f8f0 });
  // the snout and the button eyes
  lump(mb, 0, 0.235, 0.065, 0.03, 0.022, 0.02, tex, { segs: 8, rings: 6, color: k === 4 ? 0x6ab04a : 0xf0e0c8 });
  for (const sx of [-1, 1]) mb.sphere(sx * 0.028, k === 4 ? 0.315 : 0.27, k === 4 ? 0.05 : 0.06, 0.008, 6, 4, 'white', { color: 0x141414 });
  mb.pop();
}
/** a toy car (k: 0 red car, 1 blue van, 2 yellow taxi, 3 fire engine, 4 green tractor, 5 police car) */
export function toyCar(mb: MB, x: number, y: number, z: number, k: number, ry = 0, s = 1) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(ry); mb.scale(s, s, s);
  const body = [0xd83028, 0x2a5ab8, 0xf0c020, 0xd82020, 0x3a9a3a, 0xf4f4f4][k % 6];
  const long = k === 1 || k === 3;
  mb.box(0, 0.025, 0, 0.09, 0.045, long ? 0.2 : 0.15, 'white', { color: body, bevel: 0.012 });
  mb.box(0, 0.07, long ? 0.03 : -0.01, 0.08, 0.04, long ? 0.1 : 0.08, 'white', { color: k === 5 ? 0x2a4aa8 : mixHex(body, 0xffffff, 0.15), bevel: 0.01 });
  for (const sx of [-1, 1]) mb.box(sx * 0.041, 0.077, long ? 0.03 : -0.01, 0.002, 0.025, long ? 0.08 : 0.06, 'white', { color: 0x8ac0e0, bevel: false });
  for (const sx of [-1, 1]) for (const dz of long ? [-0.065, 0.065] : [-0.048, 0.048]) mb.cylinderX(sx * 0.046, 0.022, dz, 0.022, 0.016, 12, 'plastic_black', { caps: true });
  if (k === 3) { rod(mb, 0, 0.11, -0.09, 0, 0.13, 0.08, 0.008, 4, 'white', { color: 0xd0d4d8 }); rod(mb, 0.02, 0.11, -0.09, 0.02, 0.13, 0.08, 0.008, 4, 'white', { color: 0xd0d4d8 }); }
  if (k === 5) mb.box(0, 0.095, -0.01, 0.04, 0.012, 0.02, 'white', { color: 0x3a6ae8, emissive: 0.3 });
  if (k === 2) mb.box(0, 0.095, -0.01, 0.03, 0.012, 0.015, 'white', { color: 0xf8f0a0 });
  if (k === 4) { mb.box(0, 0.06, 0.04, 0.09, 0.06, 0.06, 'white', { color: 0x3a9a3a, bevel: 0.01 }); for (const sx of [-1, 1]) mb.cylinderX(sx * 0.05, 0.04, -0.04, 0.04, 0.02, 12, 'plastic_black', { caps: true }); }
  mb.pop();
}
/** an alphabet block (a cube with a letter on each side) */
function abc(mb: MB, x: number, y: number, z: number, s: number, v: number, ry = 0, rz = 0) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(ry); mb.rotateZ(rz);
  mb.box(0, 0, 0, s, s, s, { south: 'kc_abc_' + (v % 6), north: 'kc_abc_' + ((v + 1) % 6), east: 'kc_abc_' + ((v + 2) % 6), west: 'kc_abc_' + ((v + 3) % 6), top: 'kc_abc_' + ((v + 4) % 6), bottom: 'kc_abc_' + ((v + 5) % 6) } as never, { fit: true, bevel: s * 0.08 } as never);
  mb.pop();
}
/** a ball (beach ball panels, or plain) */
function ball(mb: MB, x: number, y: number, z: number, r: number, c: number) {
  lump(mb, x, y + r, z, r, r, r, 'kc_wood_y', { segs: 16, rings: 10, color: c });
}
/** a stack of picture books lying flat */
function books(mb: MB, x: number, y: number, z: number, n: number, v: number) {
  let h = y;
  for (let i = 0; i < n; i++) {
    const t = 0.012 + (i % 2) * 0.006, a = (ph(i, v, 7701) - 0.5) * 0.4;
    mb.push(); mb.translate(x, h, z); mb.rotateY(a);
    mb.box(0, 0, 0, 0.2, t, 0.16, { top: 'kc_book_' + ((v + i) % 6), all: 'kc_pages' } as never, { fit: { top: true }, bevel: false } as never);
    mb.pop(); h += t;
  }
}
/** stacking rings on their peg */
function rings(mb: MB, x: number, y: number, z: number, s = 1) {
  mb.cylinder(x, y, z, 0.01 * s, 0.22 * s, 6, 'kc_birch');
  mb.cylinder(x, y, z, 0.07 * s, 0.02 * s, 14, 'kc_wood_r');
  for (let i = 0; i < 5; i++) torus(mb, x, y + (0.035 + i * 0.035) * s, z, (0.065 - i * 0.009) * s, 0.017 * s, 14, 6, WOOD[(i + 1) % 4]);
  mb.sphere(x, y + 0.22 * s, z, 0.022 * s, 8, 6, 'kc_wood_y');
}
/** a toy drum with its sticks */
function drum(mb: MB, x: number, y: number, z: number) {
  mb.cylinder(x, y, z, 0.09, 0.1, 16, 'kc_wood_r', { caps: true });
  mb.cylinder(x, y + 0.1, z, 0.092, 0.006, 16, 'kc_paper', { caps: true, color: 0xf8f4ec });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; rod(mb, x + Math.cos(a) * 0.09, y + 0.01, z + Math.sin(a) * 0.09, x + Math.cos(a + 0.45) * 0.09, y + 0.09, z + Math.sin(a + 0.45) * 0.09, 0.003, 3, 'white', { color: 0xf0e0a0 }); }
  for (const s of [-1, 1]) { rod(mb, x + s * 0.03, y + 0.11, z - 0.02, x + s * 0.14, y + 0.05, z + 0.1, 0.006, 5, 'kc_birch'); mb.sphere(x + s * 0.03, y + 0.11, z - 0.02, 0.012, 6, 4, 'kc_wood_y'); }
}
/** a wooden dinosaur on its wheels */
function dino(mb: MB, x: number, y: number, z: number, ry = 0) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(ry);
  lump(mb, 0, 0.09, 0, 0.06, 0.05, 0.1, 'kc_wood_g', { segs: 12, rings: 8 });
  capsule(mb, 0, 0.1, 0.07, 0, 0.2, 0.13, 0.025, 'kc_wood_g'); lump(mb, 0, 0.21, 0.15, 0.03, 0.025, 0.045, 'kc_wood_g', { segs: 10, rings: 6 });
  capsule(mb, 0, 0.09, -0.08, 0, 0.05, -0.2, 0.022, 'kc_wood_g');
  for (let i = 0; i < 4; i++) mb.box(0, 0.13 + Math.sin(i) * 0.01, 0.04 - i * 0.04, 0.012, 0.03, 0.025, 'kc_wood_y', { bevel: false });
  for (const sx of [-1, 1]) for (const dz of [-0.05, 0.05]) mb.cylinderX(sx * 0.055, 0.025, dz, 0.025, 0.014, 10, 'kc_wood_r', { caps: true });
  mb.pop();
}
/** a little xylophone */
function xylo(mb: MB, x: number, y: number, z: number, ry = 0) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(ry);
  for (const sz of [-1, 1]) mb.box(0, 0, sz * 0.06, 0.3, 0.025, 0.02, 'kc_birch');
  for (let i = 0; i < 7; i++) mb.box(-0.13 + i * 0.043, 0.025, 0, 0.036, 0.012, 0.16 - i * 0.012, 'white', { color: [0xe83030, 0xf08020, 0xf0c020, 0x3ab83a, 0x3a9ad8, 0x3a6ae8, 0x9a40c0][i], bevel: false });
  rod(mb, -0.05, 0.05, 0.12, 0.12, 0.04, 0.16, 0.004, 4, 'kc_birch'); mb.sphere(-0.05, 0.05, 0.12, 0.012, 6, 4, 'kc_wood_r');
  mb.pop();
}
/** a toy, picked by k: what fills the cubbies and spills out of the chest */
export function toy(mb: MB, x: number, y: number, z: number, k: number, ry = 0) {
  switch (k % 10) {
    case 0: plush(mb, x, y, z, Math.floor(k / 10) % 6, 0.8, ry); break;
    case 1: toyCar(mb, x, y, z, Math.floor(k / 10) % 6, ry); break;
    case 2: for (let i = 0; i < 3; i++) abc(mb, x - 0.05 + (i % 2) * 0.09, y + 0.04 + Math.floor(i / 2) * 0.08, z, 0.08, k + i, ry + i * 0.3); break;
    case 3: ball(mb, x, y, z, 0.075, [0xe83030, 0x3a8ad8, 0xf0c020, 0x4ab84a][Math.floor(k / 10) % 4]); break;
    case 4: books(mb, x, y, z, 3 + (k % 3), k); break;
    case 5: rings(mb, x, y, z, 0.8); break;
    case 6: drum(mb, x, y, z); break;
    case 7: dino(mb, x, y, z, ry); break;
    case 8: xylo(mb, x, y, z, ry); break;
    default: plush(mb, x, y, z, (Math.floor(k / 10) + 3) % 6, 0.7, ry);
  }
}

// ================================================================ the props
defObj({
  key: 'kc_roadrug', name: 'Road Map Rug', w: 4, d: 3, height: 0.015, block: 'none', movable: 12, sound: 'fabric', flammable: 0.6, hp: 50, noShadow: true,
  desc: 'A play rug printed with a little town: a loop of road with its dashed line, a river under a bridge, a pond with two ducks, a school, a railway with a level crossing. The cars are still out on it, parked where they were left.',
  tags: [...T, 'rug', 'toy', 'fabric', 'cozy'],
  model: (mb) => {
    mb.box(0, 0, 0, 3.9, 0.01, 2.9, { top: 'kc_road', all: 'kc_bind' } as never, { fit: { top: true }, bevel: false } as never);
  },
});
defObj({
  key: 'kc_toycars', name: 'Toy Cars', height: 0.2, block: 'none', movable: 2, sound: 'plastic', hp: 20,
  desc: 'Toy cars lined up along the road on the rug, a fire engine, a taxi, a police car with its light, nose to tail in a traffic jam that never moves. One of them has been turned round.',
  tags: [...T, 'toy'],
  variant: (s) => String((s.v ?? 0) % 3),
  model: (mb, s) => {
    mb.setFacets(false);
    const v = (s.v ?? 0) % 3;
    if (v === 0) for (let i = 0; i < 4; i++) toyCar(mb, -0.3 + i * 0.2, 0.012, (i % 2) * 0.05, i + 1, Math.PI / 2 + (i === 2 ? Math.PI : 0));
    else if (v === 1) { toyCar(mb, -0.15, 0.012, 0.1, 3, 0.4, 1.3); toyCar(mb, 0.2, 0.012, -0.15, 5, -1.2); toyCar(mb, 0.25, 0.012, 0.25, 0, 2.6); }
    else {
      // the wooden garage: two decks, a ramp round it, a lift with its crank, a car up on the top deck
      mb.box(0, 0, 0, 0.6, 0.02, 0.45, 'kc_birch'); mb.box(0, 0.2, 0, 0.56, 0.02, 0.42, 'kc_birch'); mb.box(0.02, 0.4, 0, 0.5, 0.02, 0.4, 'kc_birch');
      for (const [px, pz] of [[-0.26, -0.19], [0.26, -0.19], [-0.26, 0.19], [0.26, 0.19]] as const) mb.box(px, 0, pz, 0.03, 0.42, 0.03, 'kc_wood_r');
      mb.push(); mb.translate(0.38, 0.1, 0); mb.rotateZ(0.45); mb.box(0, 0, 0, 0.36, 0.015, 0.14, 'kc_wood_y'); mb.pop();
      mb.box(-0.36, 0, 0.14, 0.1, 0.42, 0.1, 'kc_wood_b', { bevel: 0.008 }); mb.box(-0.36, 0.42, 0.14, 0.12, 0.06, 0.12, 'kc_wood_r', { bevel: 0.008 });
      toyCar(mb, -0.1, 0.42, 0, 2, Math.PI / 2); toyCar(mb, 0.1, 0.22, 0.05, 0, -Math.PI / 2); toyCar(mb, -0.15, 0.02, -0.05, 4, 0.3);
      for (const [x, c] of [[-0.18, 0xe83030], [0.12, 0x3a6ae8]] as const) mb.box(x, 0.222, 0.21, 0.12, 0.012, 0.006, 'white', { color: c, bevel: false });
    }
  },
});
defObj({
  key: 'kc_beanbag', name: 'Beanbag', height: 0.6, block: 'low', sit: true, sleep: 0.3, movable: 4, sound: 'fabric', flammable: 0.8, hp: 40,
  desc: 'A big corded beanbag, slumped into the shape of whoever sat in it last. The beans hiss and shift when you sit down. It is still warm.',
  tags: [...T, 'seat', 'cozy', 'fabric'],
  variant: (s) => String((s.v ?? 0) % 5),
  model: (mb, s) => {
    mb.setFacets(false);
    const v = (s.v ?? 0) % 5, tex = 'kc_bean_' + 'rbygp'[v];
    // a sagging pear of beans: broad and heavy at the bottom, a hollow pressed into it where a child sat, its top flopped back
    lump(mb, 0, 0.2, 0, 0.42, 0.22, 0.4, tex, { segs: 24, rings: 16, flatBottom: true,
      disp: (th, phi) => 1 + 0.06 * Math.sin(th * 3 + v) * Math.sin(phi) - 0.22 * Math.exp(-((Math.cos(th) - 0.0) ** 2 + (Math.sin(th) - 0.55) ** 2) * 3) * Math.max(0, Math.cos(phi)) });
    mb.push(); mb.translate(0, 0.36, -0.2); mb.rotateX(-0.45);
    lump(mb, 0, 0.08, 0, 0.3, 0.16, 0.2, tex, { segs: 20, rings: 12, disp: (th, phi) => 1 + 0.05 * Math.sin(th * 4 + v * 2) * Math.sin(phi) });
    mb.pop();
    // the stitched seams round it, the zip and its pull
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; mb.sphere(Math.cos(a) * 0.41, 0.16, Math.sin(a) * 0.39, 0.012, 4, 3, tex, { color: 0xb0b0b0 }); }
    mb.box(0.28, 0.06, 0.26, 0.06, 0.02, 0.008, 'fd_steel', { color: 0xc8ccd0, bevel: false });
  },
});
defObj({
  key: 'kc_toychest', name: 'Toy Chest', w: 2, d: 1, height: 0.75, block: 'low', movable: 22, sound: 'wood', flammable: 0.8, hp: 90,
  desc: 'A painted toy chest with stars stencilled on it, the lid propped back on its stay and so full it will not shut: a plush bear\'s arm over the rim, a drum, a dinosaur, balls, blocks and books spilled out on the mat in front of it.',
  tags: [...T, 'toys', 'container', 'cozy'],
  container: { name: 'Toy Chest', kind: 'box', capacity: 20, loot: 'toy_box' },
  model: (mb) => {
    mb.setFacets(false);
    const W = 1.3, D = 0.52, zc = WZ + D / 2 + 0.03, H = 0.5;
    // the chest: a deep box on a plinth, blue with a red rim, the lid open against the wall on its stays
    mb.box(0, 0, zc, W + 0.04, 0.05, D + 0.04, 'kc_wood_r', { bevel: 0.01 });
    mb.box(0, 0.05, zc + D / 2 - 0.015, W, H, 0.03, 'kc_wood_b'); mb.box(0, 0.05, zc - D / 2 + 0.015, W, H, 0.03, 'kc_wood_b');
    for (const sx of [-1, 1]) { mb.box(sx * (W / 2 - 0.015), 0.05, zc, 0.03, H, D - 0.06, 'kc_wood_b'); mb.box(sx * (W / 2 + 0.01), 0.3, zc, 0.03, 0.04, 0.16, 'kc_wood_y', { bevel: 0.008 }); }
    mb.box(0, 0.05 + H, zc, W + 0.03, 0.03, D + 0.03, 'kc_wood_r', { bevel: 0.008 });
    for (let i = 0; i < 5; i++) { const x = -0.5 + i * 0.25, y = 0.18 + (i % 2) * 0.16; mb.push(); mb.translate(x, y, zc + D / 2 + 0.002); mb.rotateZ(i * 0.5); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; mb.triRaw([[0, 0, 0], [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0], [Math.cos(a + 1.2566) * 0.045, Math.sin(a + 1.2566) * 0.045, 0]], [[0, 0], [1, 0], [0, 1]], 'white', 0xf8e060); mb.triRaw([[Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0], [Math.cos(a + 0.628) * 0.09, Math.sin(a + 0.628) * 0.09, 0], [Math.cos(a + 1.2566) * 0.045, Math.sin(a + 1.2566) * 0.045, 0]], [[0, 0], [1, 0], [0, 1]], 'white', 0xf8e060); } mb.pop(); }
    mb.push(); mb.translate(0, 0.08 + H, zc - D / 2); mb.rotateX(-1.45); mb.box(0, 0, D / 2, W + 0.03, 0.035, D + 0.02, 'kc_wood_b', { bevel: 0.01 }); mb.pop();
    for (const sx of [-1, 1]) rod(mb, sx * (W / 2 - 0.05), 0.5, zc - 0.05, sx * (W / 2 - 0.05), 0.86, zc - D / 2 + 0.06, 0.006, 4, 'fd_steel');
    // heaped in it and over the rim
    mb.box(0, 0.05, zc, W - 0.06, 0.36, D - 0.06, 'wood_dark', { color: 0x4a3a30 });
    ball(mb, -0.42, 0.4, zc + 0.02, 0.09, 0xe83030); ball(mb, 0.4, 0.42, zc - 0.08, 0.075, 0x3a8ad8);
    plush(mb, -0.15, 0.4, zc - 0.05, 0, 1, 0.3); plush(mb, 0.15, 0.42, zc + 0.02, 1, 0.9, -0.4);
    drum(mb, 0.42, 0.42, zc + 0.12); dino(mb, -0.05, 0.47, zc + 0.12, 1.2);
    for (let i = 0; i < 4; i++) abc(mb, -0.35 + i * 0.12, 0.45 + (i % 2) * 0.03, zc - 0.12, 0.08, i, i * 0.5, 0.2 * (i % 2));
    // a bear's arm over the rim; spilled on the mat in front: blocks, a ball, books, a car, a xylophone
    capsule(mb, -0.12, 0.56, zc + D / 2 - 0.02, -0.12, 0.46, zc + D / 2 + 0.07, 0.03, 'kc_plush_b');
    for (let i = 0; i < 5; i++) abc(mb, -0.6 + i * 0.13 + (i % 2) * 0.04, 0.04, zc + D / 2 + 0.12 + (i % 3) * 0.06, 0.08, i + 2, i * 0.7);
    ball(mb, 0.55, 0, zc + D / 2 + 0.2, 0.07, 0xf0c020); books(mb, 0.28, 0, zc + D / 2 + 0.2, 3, 2);
    toyCar(mb, -0.25, 0.012, zc + D / 2 + 0.3, 3, 0.8); xylo(mb, 0.0, 0, zc + D / 2 + 0.3, -0.3);
  },
});
defObj({
  key: 'kc_blocks', name: 'Block Tower', height: 0.8, block: 'none', movable: 3, sound: 'wood', flammable: 0.8, hp: 20,
  desc: 'Alphabet blocks built into a tower taller than a child, leaning, the rest of the set around its foot waiting to go up. It has not fallen. It should have fallen.',
  tags: [...T, 'toy'],
  variant: (s) => String((s.v ?? 0) % 3),
  model: (mb, s) => {
    mb.setFacets(false);
    const v = (s.v ?? 0) % 3, S = 0.1;
    if (v === 0) {        // the tower, leaning a little more with every block
      for (let i = 0; i < 8; i++) abc(mb, Math.sin(i * 0.7) * 0.012 + i * 0.004, i * S, 0, S, i, (ph(i, 1, 7801) - 0.5) * 0.5);
      for (let i = 0; i < 7; i++) abc(mb, -0.22 + ph(i, 2, 7801) * 0.44, 0, -0.22 + ph(i, 3, 7801) * 0.44 + (i % 2 ? 0.2 : 0), S, i + 3, ph(i, 4, 7801) * 3);
    } else if (v === 1) { // a pyramid and a bridge
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) abc(mb, -0.15 + i * S + r * S / 2, r * S, -0.1, S, r * 4 + i, (ph(r, i, 7802) - 0.5) * 0.2);
      abc(mb, -0.1, 0, 0.2, S, 1); abc(mb, 0.12, 0, 0.2, S, 2); mb.box(0.01, S, 0.2, 0.36, 0.03, 0.1, 'kc_wood_g', { bevel: 0.005 }); abc(mb, 0.01, S + 0.03, 0.2, S, 5);
    } else {              // a castle: walls of blocks, two towers with cone roofs
      for (let i = 0; i < 5; i++) { abc(mb, -0.2 + i * S, 0, -0.15, S, i); abc(mb, -0.2 + i * S, 0, 0.15, S, i + 2); }
      for (const sx of [-1, 1]) { for (let k = 0; k < 3; k++) abc(mb, sx * 0.25, k * S, 0, S, k + (sx > 0 ? 3 : 0)); mb.cylinder(sx * 0.25, 3 * S, 0, 0.07, 0.12, 10, 'kc_wood_r', { rTop: 0.002, caps: true }); }
    }
  },
});
defObj({
  key: 'kc_plushpile', name: 'Plush Animals', height: 0.7, block: 'low', movable: 6, sound: 'fabric', flammable: 1, hp: 30,
  desc: 'A heap of plush animals piled in the corner: a bear, a rabbit with long ears, a grey elephant, a lion with a wool mane, a frog, a floppy dog. Their button eyes all happen to face the door.',
  tags: [...T, 'toy', 'cozy', 'fabric'],
  model: (mb) => {
    mb.setFacets(false);
    // the bottom row slumped against the wall, the next row on their laps, one on top
    plush(mb, -0.28, 0, WZ + 0.2, 0, 1.6, 0.25); plush(mb, 0.0, 0, WZ + 0.16, 2, 1.5, 0); plush(mb, 0.3, 0, WZ + 0.2, 3, 1.5, -0.3);
    plush(mb, -0.15, 0.13, WZ + 0.36, 1, 1.25, 0.3); plush(mb, 0.18, 0.12, WZ + 0.36, 5, 1.2, -0.2);
    plush(mb, 0.0, 0.36, WZ + 0.28, 4, 1.0, 0.1);
    plush(mb, -0.35, 0, WZ + 0.55, 1, 0.9, 0.8); plush(mb, 0.36, 0, WZ + 0.56, 0, 0.8, -0.6);
  },
});
defObj({
  key: 'kc_easel', name: 'Painting Easel', height: 1.3, block: 'low', movable: 6, sound: 'wood', flammable: 0.8, hp: 40,
  desc: 'A child\'s easel on a spattered splash mat: a poster-paint picture of a house under a rainbow clipped to the board, still wet and running, a tray of paint pots with their brushes stood in them, a smock hung over the corner.',
  tags: [...T, 'toy', 'art', 'cozy'],
  model: (mb) => {
    mb.setFacets(false);
    mb.box(0, 0, 0.05, 0.92, 0.006, 0.9, { top: 'kc_splat', all: 'kc_splat' } as never, { fit: { top: true }, bevel: false } as never);
    // the A-frame: two front legs, the back strut, the board with its clips and the painting
    for (const sx of [-1, 1]) rod(mb, sx * 0.3, 0, 0.18, sx * 0.24, 1.22, -0.05, 0.016, 6, 'kc_birch');
    rod(mb, 0, 0, -0.38, 0, 1.18, -0.07, 0.016, 6, 'kc_birch');
    mb.push(); mb.translate(0, 0.52, 0.11); mb.rotateX(-0.2);
    mb.box(0, 0, 0, 0.62, 0.66, 0.018, 'kc_birch', { bevel: 0.006 });
    mb.box(0, 0.06, 0.012, 0.52, 0.56, 0.003, { south: 'kc_easelpaint', all: 'kc_paper' } as never, { fit: { south: true }, bevel: false } as never);
    for (const sx of [-0.18, 0.18]) mb.box(sx, 0.6, 0.016, 0.05, 0.04, 0.012, 'fd_steel', { color: 0xd8dce0, bevel: false });
    mb.pop();
    // the paint tray across the legs, five pots and their brushes, a jar of water gone muddy
    mb.box(0, 0.48, 0.2, 0.7, 0.025, 0.12, 'kc_wood_y', { bevel: 0.005 });
    [0xe83030, 0xf0c020, 0x3a6ae8, 0x3ab83a, 0xf8f8f0].forEach((c, i) => {
      const x = -0.27 + i * 0.12;
      mb.cylinder(x, 0.505, 0.2, 0.03, 0.065, 12, 'plastic_white', { caps: true, color: 0xf0f0f0 });
      mb.cylinder(x, 0.565, 0.2, 0.026, 0.004, 12, 'white', { caps: true, color: c });
      rod(mb, x, 0.53, 0.2, x + 0.03, 0.68, 0.17, 0.005, 4, 'kc_wood_r');
      mb.cylinder(x + 0.03, 0.665, 0.17, 0.008, 0.025, 6, 'white', { color: c, rTop: 0.002, caps: true });
    });
    mb.cylinder(0.36, 0.505, 0.22, 0.035, 0.08, 12, 'glass_clear', { caps: true, color: 0x9a8a7a });
    // the smock over the corner: a plastic apron, ties hanging
    mb.push(); mb.translate(-0.3, 1.0, 0.1); mb.rotateZ(0.25);
    lump(mb, 0, -0.18, 0, 0.11, 0.2, 0.02, 'kc_cream', { segs: 12, rings: 8, color: 0x8ad0f0 });
    mb.pop();
    // drips down the board and a spilt pot on the mat
    mb.cylinder(0.32, 0.006, 0.38, 0.03, 0.06, 12, 'plastic_white', { caps: true, color: 0xf0f0f0 });
    lump(mb, 0.24, 0.007, 0.42, 0.1, 0.004, 0.07, 'white', { segs: 14, rings: 4, color: 0x3a6ae8 });
  },
});
defObj({
  key: 'kc_dressup', name: 'Dress-up Rack', w: 2, d: 1, height: 1.5, block: 'solid', movable: 15, sound: 'wood', flammable: 0.9, hp: 70,
  desc: 'A low rail of costumes on little hangers: a superhero\'s red cape, a pink tutu, a pirate\'s coat with gold buttons, a fireman\'s jacket, a princess dress, a dinosaur suit with a tail. Hats on the shelf above, a long mirror at the end. Something has been tried on.',
  tags: [...T, 'toy', 'clothes', 'cozy'],
  container: { name: 'Dress-up Rack', kind: 'shelf', capacity: 14, loot: 'store_clothing' },
  model: (mb) => {
    mb.setFacets(false);
    const z = WZ + 0.3;
    // the rail on its two A-frames, a shelf over it, a box for shoes at the foot
    for (const sx of [-0.72, 0.62]) { rod(mb, sx, 0, z - 0.18, sx, 1.2, z, 0.018, 6, 'kc_wood_y'); rod(mb, sx, 0, z + 0.18, sx, 1.2, z, 0.018, 6, 'kc_wood_y'); }
    rod(mb, -0.74, 1.16, z, 0.64, 1.16, z, 0.014, 8, 'kc_wood_r');
    mb.box(-0.05, 1.22, z - 0.05, 1.42, 0.025, 0.28, 'kc_birch', { bevel: 0.005 });
    // the costumes: on hangers, hanging in their folds
    const cos: [string, number, number, number][] = [['kc_satin', 0.3, 0.75, 0.04], ['kc_tulle', 0.32, 0.4, 0.12], ['kc_pirate', 0.3, 0.7, 0.07], ['kc_fire', 0.32, 0.62, 0.09], ['kc_princess', 0.34, 0.86, 0.1], ['kc_dinosuit', 0.32, 0.8, 0.1]];
    cos.forEach(([tex, w, h, t], i) => {
      const x = -0.58 + i * 0.22;
      rod(mb, x - 0.12, 1.08, z, x + 0.12, 1.08, z, 0.005, 4, 'kc_birch'); rod(mb, x, 1.08, z, x, 1.15, z, 0.004, 4, 'fd_steel');
      mb.push(); mb.translate(x, 1.08, z); mb.rotateY(1.35 + (ph(i, 1, 7901) - 0.5) * 0.3);
      if (tex === 'kc_tulle') {
        lump(mb, 0, -0.12, 0, 0.1, 0.1, 0.06, 'kc_pirate', { segs: 10, rings: 8, color: 0xf8c0d8 });
        lump(mb, 0, -0.26, 0, 0.18, 0.07, 0.16, tex, { segs: 20, rings: 6, disp: (th) => 1 + 0.1 * Math.sin(th * 13) });
      } else {
        // a garment: a hanging sheet thickened into folds, wider at the hem
        lump(mb, 0, -h / 2, 0, w / 2, h / 2, t / 2, tex, { segs: 18, rings: 12, warp: (lx, ly, lz) => [lx * (1 + (-ly / h) * 0.5), ly, lz + 0.012 * Math.sin(lx * 60) * (-ly / h + 0.5)] });
        if (tex === 'kc_pirate' || tex === 'kc_fire') for (let b = 0; b < 4; b++) mb.sphere(0, -0.15 - b * 0.12, t / 2 + 0.006, 0.012, 6, 4, 'white', { color: tex === 'kc_fire' ? 0x303030 : 0xf0c040 });
        if (tex === 'kc_dinosuit') { capsule(mb, 0, -h + 0.05, -0.02, 0, -h - 0.15, -0.12, 0.05, tex); for (let k = 0; k < 4; k++) mb.box(0, -0.2 - k * 0.14, -t / 2 - 0.01, 0.012, 0.05, 0.03, 'kc_wood_y', { bevel: false }); }
      }
      mb.pop();
    });
    // hats on the shelf: a crown, a pirate's tricorn, a fireman's helmet, a witch's hat, a top hat
    mb.cylinder(-0.6, 1.245, z - 0.05, 0.08, 0.06, 12, 'ht_brass', { caps: false });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; mb.cylinder(-0.6 + Math.cos(a) * 0.07, 1.3, z - 0.05 + Math.sin(a) * 0.07, 0.014, 0.04, 6, 'ht_brass', { rTop: 0.001, caps: true }); }
    mb.cylinder(-0.3, 1.245, z - 0.05, 0.12, 0.012, 14, 'kc_pirate', { caps: true }); mb.cylinder(-0.3, 1.257, z - 0.05, 0.07, 0.08, 12, 'kc_pirate', { rTop: 0.05, caps: true });
    mb.cylinder(0.0, 1.245, z - 0.05, 0.1, 0.012, 14, 'white', { caps: true, color: 0xd82020 }); lump(mb, 0.0, 1.27, z - 0.05, 0.08, 0.07, 0.09, 'white', { segs: 14, rings: 8, color: 0xe02a2a });
    mb.cylinder(0.3, 1.245, z - 0.05, 0.11, 0.01, 14, 'kc_princess', { caps: true, color: 0x303040 }); mb.cylinder(0.3, 1.255, z - 0.05, 0.06, 0.2, 12, 'kc_princess', { rTop: 0.004, caps: true, color: 0x303040 });
    // the long mirror at the end, in a painted frame
    mb.push(); mb.translate(0.82, 0, z - 0.05); mb.rotateY(-0.35);
    mb.box(0, 0.05, 0, 0.36, 1.3, 0.04, 'kc_wood_g', { bevel: 0.01 });
    mb.box(0, 0.11, 0.021, 0.28, 1.18, 0.004, { south: 'kc_mirror', all: 'kc_wood_g' } as never, { fit: { south: true }, bevel: false } as never);
    for (const sx of [-1, 1]) rod(mb, sx * 0.15, 0, 0.18, sx * 0.15, 0.3, 0.02, 0.012, 5, 'kc_wood_g');
    mb.pop();
    // a cape and a tiara dropped on the floor, a pair of sparkly shoes
    mb.push(); mb.translate(-0.3, 0.01, z + 0.45); mb.rotateY(0.6); lump(mb, 0, 0, 0, 0.26, 0.012, 0.16, 'kc_satin', { segs: 16, rings: 6, warp: (lx, ly, lz) => [lx, ly + 0.012 * Math.sin(lx * 30) * Math.cos(lz * 20), lz] }); mb.pop();
    torus(mb, 0.15, 0.012, z + 0.5, 0.06, 0.008, 14, 4, 'ht_brass');
    for (const sx of [-1, 1]) lump(mb, 0.38 + sx * 0.05, 0.02, z + 0.48, 0.035, 0.025, 0.07, 'kc_princess', { segs: 10, rings: 6, color: 0xf8a0d0 });
  },
});
defObj({
  key: 'kc_kitchen', name: 'Play Kitchen', w: 2, d: 1, height: 1.15, block: 'solid', movable: 25, sound: 'wood', flammable: 0.7, hp: 90,
  desc: 'A play kitchen in cream and mint: a hob with two rings and clicking knobs, an oven with a window and a plastic chicken in it, a sink with a tap that turns, a shelf of cups and pans, plastic eggs, a pepper and a banana laid out ready. The kettle on the ring is warm.',
  tags: [...T, 'toy', 'kitchen', 'cozy'],
  container: { name: 'Play Kitchen', kind: 'cabinet', capacity: 12, loot: 'toy_box' },
  model: (mb) => {
    mb.setFacets(false);
    const z = WZ + 0.24, D = 0.42, top = 0.58;
    // the cabinet: oven on the left, the sink cupboard on the right, a high back with a shelf and a clock
    mb.box(0, 0, z, 1.5, top, D, 'kc_cream', { bevel: 0.015 });
    mb.box(0, top, z, 1.54, 0.03, D + 0.04, 'kc_wood_y', { bevel: 0.008 });
    mb.box(0, top, WZ + 0.02, 1.5, 0.52, 0.04, 'kc_mint', { bevel: 0.01 });
    mb.box(0, top + 0.36, WZ + 0.09, 1.4, 0.025, 0.14, 'kc_wood_y', { bevel: 0.005 });
    // the oven: a mint door with its window, the handle, a chicken inside
    mb.box(-0.4, 0.08, z + D / 2 + 0.005, 0.56, 0.42, 0.02, 'kc_mint', { bevel: 0.01 });
    mb.box(-0.4, 0.16, z + D / 2 + 0.016, 0.4, 0.24, 0.004, 'kc_ovenwin', { fit: true, bevel: false } as never);
    rod(mb, -0.58, 0.45, z + D / 2 + 0.04, -0.22, 0.45, z + D / 2 + 0.04, 0.01, 6, 'fd_steel');
    lump(mb, -0.4, 0.2, z + 0.05, 0.09, 0.06, 0.07, 'white', { segs: 12, rings: 8, color: 0xd8a050 });
    // the hob: black, two rings, four knobs on the fascia
    mb.box(-0.4, top + 0.03, z, 0.56, 0.008, 0.36, 'kc_hob', { bevel: false });
    for (const [dx, dz] of [[-0.12, 0.04], [0.12, -0.04]] as const) { torus(mb, -0.4 + dx, top + 0.042, z + dz, 0.07, 0.008, 16, 4, 'fd_steel', { color: 0x606064 }); torus(mb, -0.4 + dx, top + 0.042, z + dz, 0.035, 0.006, 12, 4, 'fd_steel', { color: 0x606064 }); }
    for (let i = 0; i < 4; i++) mb.cylinderZ(-0.6 + i * 0.13, 0.53, z + D / 2 + 0.01, 0.022, 0.03, 12, 'white', { caps: true, color: [0xe83030, 0x3a6ae8, 0xf0c020, 0x3ab83a][i] });
    // a kettle on the back ring, a frying pan with a plastic egg on the front one
    mb.cylinder(-0.28, top + 0.05, z - 0.04, 0.07, 0.11, 14, 'fd_steel', { rTop: 0.05, caps: true, color: 0xe86a6a }); rod(mb, -0.33, top + 0.17, z - 0.04, -0.23, top + 0.17, z - 0.04, 0.008, 5, 'plastic_black');
    rod(mb, -0.22, top + 0.1, z - 0.04, -0.16, top + 0.14, z - 0.04, 0.008, 5, 'fd_steel', { color: 0xe86a6a });
    mb.cylinder(-0.52, top + 0.045, z + 0.04, 0.08, 0.025, 16, 'plastic_black', { caps: true }); rod(mb, -0.6, top + 0.06, z + 0.04, -0.78, top + 0.07, z + 0.1, 0.01, 5, 'plastic_black');
    lump(mb, -0.52, top + 0.072, z + 0.04, 0.04, 0.006, 0.036, 'white', { segs: 12, rings: 4, color: 0xf8f8f0 }); mb.sphere(-0.51, top + 0.078, z + 0.045, 0.016, 10, 6, 'white', { color: 0xf8b820 });
    // the sink: a steel bowl set in, a tap with two handles, a cupboard door below
    mb.box(0.38, top + 0.02, z, 0.4, 0.012, 0.3, 'fd_steel', { color: 0xb8bcc0, bevel: false });
    mb.box(0.38, top - 0.06, z, 0.32, 0.08, 0.22, 'fd_steel', { color: 0x8a8e94, bevel: 0.01 });
    rod(mb, 0.38, top + 0.03, z - 0.16, 0.38, top + 0.2, z - 0.16, 0.012, 6, 'fd_steel'); rod(mb, 0.38, top + 0.2, z - 0.16, 0.38, top + 0.18, z - 0.04, 0.01, 6, 'fd_steel');
    for (const sx of [-1, 1]) mb.cylinder(0.38 + sx * 0.07, top + 0.03, z - 0.16, 0.02, 0.04, 8, 'white', { caps: true, color: sx < 0 ? 0xe84040 : 0x3a7ae8 });
    mb.box(0.38, 0.08, z + D / 2 + 0.005, 0.56, 0.42, 0.02, 'kc_mint', { bevel: 0.01 }); mb.cylinderZ(0.18, 0.4, z + D / 2 + 0.025, 0.018, 0.02, 10, 'ht_brass', { caps: true });
    // on the counter: a cutting board with a plastic pepper and a banana, eggs in a box
    mb.box(0.05, top + 0.03, z + 0.08, 0.22, 0.015, 0.15, 'kc_birch', { bevel: 0.004 });
    lump(mb, 0.0, top + 0.07, z + 0.08, 0.035, 0.035, 0.035, 'white', { segs: 10, rings: 8, color: 0xe83020 }); mb.cylinder(0.0, top + 0.1, z + 0.08, 0.006, 0.02, 5, 'white', { color: 0x2a8a2a });
    capsule(mb, 0.07, top + 0.055, z + 0.04, 0.14, top + 0.065, z + 0.12, 0.018, 'white', { color: 0xf8d830 });
    mb.box(0.6, top + 0.03, z + 0.08, 0.16, 0.04, 0.1, 'kc_paper', { color: 0xc8b890, bevel: 0.004 });
    for (let i = 0; i < 3; i++) lump(mb, 0.56 + i * 0.04, top + 0.085, z + 0.08, 0.017, 0.022, 0.017, 'white', { segs: 10, rings: 8, color: 0xfaf4e8 });
    // the shelf: cups on hooks, two pans hanging, a clock
    for (let i = 0; i < 4; i++) { const x = -0.55 + i * 0.12; mb.cylinder(x, top + 0.385, WZ + 0.09, 0.03, 0.06, 12, 'white', { caps: true, color: [0xe86a6a, 0x6aa8e8, 0xf0d060, 0x6ac08a][i] }); }
    for (const [x, r] of [[0.25, 0.09], [0.5, 0.07]] as const) { mb.cylinderZ(x, top + 0.2, WZ + 0.05, r, 0.02, 16, 'fd_steel', { caps: true, color: 0xc8a070 }); rod(mb, x, top + 0.2 + r, WZ + 0.05, x, top + 0.2 + r + 0.08, WZ + 0.05, 0.008, 4, 'plastic_black'); }
    mb.push(); mb.translate(0.05, top + 0.25, WZ + 0.045); disc(mb, 0, 0, 0, 0.07, 18, 'kc_paper', { color: 0xfaf6ec }); mb.pop();
    rod(mb, 0.05, top + 0.25, WZ + 0.048, 0.05, top + 0.3, WZ + 0.048, 0.004, 3, 'plastic_black'); rod(mb, 0.05, top + 0.25, WZ + 0.048, 0.085, top + 0.25, WZ + 0.048, 0.004, 3, 'plastic_black');
  },
});
defObj({
  key: 'kc_bookrack', name: 'Picture Book Rack', w: 2, d: 1, height: 1.0, block: 'solid', movable: 18, sound: 'wood', flammable: 0.9, hp: 70,
  desc: 'A low rack of picture books stood face out on four tiers, the covers bright and soft at the corners: a bear, a boat, the moon, a dinosaur, an elephant, the sun. One of them is the hotel. You do not remember a book about the hotel.',
  tags: [...T, 'books', 'shelf', 'cozy'],
  container: { name: 'Picture Books', kind: 'shelf', capacity: 16, loot: 'bookshelf' },
  model: (mb) => {
    mb.setFacets(false);
    const z0 = WZ + 0.06;
    for (const sx of [-1, 1]) mb.box(sx * 0.8, 0, z0 + 0.15, 0.04, 0.96, 0.32, 'kc_wood_g', { bevel: 0.008 });
    mb.box(0, 0, WZ + 0.02, 1.6, 0.96, 0.02, 'kc_birch', { color: 0xf0e4cc });
    for (let r = 0; r < 4; r++) {
      const y = 0.06 + r * 0.23, z = z0 + 0.26 - r * 0.05;
      // the tier: a sloped ledge and its lip, the books leaning back on it, face out, overlapping
      mb.box(0, y, z - 0.04, 1.56, 0.02, 0.12, 'kc_birch', { bevel: 0.004 });
      mb.box(0, y + 0.02, z + 0.02, 1.56, 0.04, 0.015, WOOD[r], { bevel: 0.004 });
      for (let i = 0; i < 6; i++) {
        const x = -0.65 + i * 0.26 + (ph(r, i, 7951) - 0.5) * 0.04, w = 0.18 + (i % 2) * 0.03, h = 0.2 + ((r + i) % 3) * 0.02;
        mb.push(); mb.translate(x, y + 0.02, z - 0.01); mb.rotateX(-0.22); mb.rotateZ((ph(r, i, 7952) - 0.5) * 0.06);
        mb.box(0, 0, 0, w, h, 0.012, { south: 'kc_book_' + ((r * 2 + i) % 6), all: 'kc_pages' } as never, { fit: { south: true }, bevel: false } as never);
        mb.pop();
      }
    }
    // a book left open on the top, a reading lamp shaped like a mushroom
    mb.push(); mb.translate(-0.4, 0.97, z0 + 0.12); mb.rotateY(0.3);
    for (const sx of [-1, 1]) { mb.push(); mb.rotateZ(sx * 0.12); mb.box(sx * 0.1, 0, 0, 0.2, 0.008, 0.16, { top: 'kc_paper', all: 'kc_pages' } as never, { fit: { top: true }, bevel: false } as never); mb.pop(); }
    mb.pop();
    mb.cylinder(0.5, 0.96, z0 + 0.1, 0.03, 0.16, 10, 'kc_cream');
    lump(mb, 0.5, 1.13, z0 + 0.1, 0.11, 0.07, 0.11, 'white', { segs: 16, rings: 8, flatBottom: true, color: 0xe84a4a, emissive: 0.25 });
    for (let i = 0; i < 5; i++) { const a = i * 1.3; mb.sphere(0.5 + Math.cos(a) * 0.07, 1.16 + (i % 2) * 0.02, z0 + 0.1 + Math.sin(a) * 0.07, 0.015, 6, 4, 'white', { color: 0xfaf6ec }); }
  },
  light: { color: 0xffd8a8, intensity: 0.4, radius: 2.4, y: 1.1, kind: 'lamp', power: true },
});
defObj({
  key: 'kc_cushions', name: 'Floor Cushions', height: 0.4, block: 'none', sit: true, sleep: 0.35, movable: 4, sound: 'fabric', flammable: 1, hp: 30,
  desc: 'Big floor cushions in polka dots, stripes, stars and gingham, heaped up for reading on and flattened in the middle by small bottoms. A picture book is open face down on top.',
  tags: [...T, 'seat', 'cozy', 'fabric'],
  variant: (s) => String((s.v ?? 0) % 2),
  model: (mb, s) => {
    mb.setFacets(false);
    const v = (s.v ?? 0) % 2;
    const pil = (x: number, y: number, z: number, w: number, h: number, d: number, k: number, ry: number, rx = 0) => {
      mb.push(); mb.translate(x, y, z); mb.rotateY(ry); mb.rotateX(rx);
      // a plump square cushion: a squared lump, its corners pulled into points, the middle sunk where it was sat on
      lump(mb, 0, h, 0, w, h, d, 'kc_cush_' + (k % 4), { segs: 24, rings: 12, flatBottom: true, warp: (lx, ly, lz) => { const ax = Math.abs(lx) / w, az = Math.abs(lz) / d, sq = Math.pow(Math.max(ax, az), 4); return [lx * (1 + 0.25 * sq), ly * (1 - 0.35 * Math.exp(-(ax * ax + az * az) * 3)), lz * (1 + 0.25 * sq)]; } });
      mb.pop();
    };
    if (v === 0) { pil(-0.15, 0, -0.1, 0.32, 0.09, 0.32, 0, 0.2); pil(0.2, 0, 0.15, 0.3, 0.08, 0.3, 1, -0.4); pil(0.0, 0.14, 0.0, 0.26, 0.07, 0.26, 2, 0.7, 0.08); books(mb, 0.05, 0.3, 0.02, 1, 3); }
    else { pil(-0.1, 0, 0.0, 0.36, 0.1, 0.34, 3, -0.15); pil(0.2, 0.1, -0.18, 0.22, 0.12, 0.08, 1, 0.1, -0.5); plush(mb, -0.2, 0.18, 0.12, 0, 1.1, 0.4); }
  },
});
defObj({
  key: 'kc_rainbowrug', name: 'Rainbow Rug', w: 3, d: 3, height: 0.015, block: 'none', movable: 10, sound: 'fabric', flammable: 0.6, hp: 50, noShadow: true,
  desc: 'A round rug in rings of rainbow wool, for sitting on at story time. The middle is worn flat in a circle the size of a ring of children.',
  tags: [...T, 'rug', 'cozy', 'fabric'],
  model: (mb) => {
    mb.box(0, 0, 0, 2.7, 0.01, 2.7, { top: 'kc_rainbow', all: 'kc_rainbow' } as never, { fit: true, bevel: false, skip: ['north', 'south', 'east', 'west', 'bottom'] } as never);
  },
});
defObj({
  key: 'kc_tent', name: 'Play Tent', w: 2, d: 2, height: 1.7, block: 'solid', movable: 8, sound: 'fabric', flammable: 1, hp: 40,
  desc: 'A striped canvas play tent, its flap tied back, a string of paper stars round the poles where they cross. Inside: a torch, a blanket, a cushion and a plush bear keeping watch. Something has been sleeping in it.',
  tags: [...T, 'toy', 'cozy', 'fabric'],
  model: (mb) => {
    mb.setFacets(false);
    // five poles leaning in to a crossing, the canvas panels between them (one left open, tied back), a ground cloth
    const N = 5, R = 0.82, H = 1.55, ap = (k: number) => (k / N) * Math.PI * 2 + Math.PI / 2;
    mb.box(0, 0, 0, 1.6, 0.008, 1.6, 'kc_cush_3', { bevel: false });
    for (let k = 0; k < N; k++) rod(mb, Math.cos(ap(k)) * R, 0, Math.sin(ap(k)) * R, -Math.cos(ap(k)) * 0.14, H + 0.18, -Math.sin(ap(k)) * 0.14, 0.016, 6, 'kc_birch');
    for (let k = 0; k < N; k++) {
      if (k === 0) continue;   // the doorway (facing south)
      const a0 = ap(k) + 0.04, a1 = ap(k + 1) - 0.04, top = 0.06;
      const P = (a: number, h: number): number[] => { const r = R * (1 - h / H * 0.94); return [Math.cos(a) * r, h, Math.sin(a) * r]; };
      for (let j = 0; j < 6; j++) {
        const h0 = (j / 6) * (H - top), h1 = ((j + 1) / 6) * (H - top);
        mb.quadRaw([P(a0, h0), P(a1, h0), P(a1, h1), P(a0, h1)], [[0, 0], [1, 0], [1, 1], [0, 1]], 'kc_canvas', 0xffffff);
        mb.quadRaw([P(a0, h1), P(a1, h1), P(a1, h0), P(a0, h0)], [[0, 1], [1, 1], [1, 0], [0, 0]], 'kc_canvas', 0xd8d0c0);
      }
    }
    // the tied-back flaps
    for (const s of [-1, 1]) { const a = ap(s > 0 ? 1 : 0) + (s > 0 ? -0.25 : 0.25); lump(mb, Math.cos(a) * R * 0.78, 0.5, Math.sin(a) * R * 0.78 + 0.05, 0.08, 0.48, 0.04, 'kc_canvas', { segs: 10, rings: 10 }); }
    // inside: a blanket, a cushion, a torch and the bear; paper stars on a string round the top
    mb.box(0.1, 0.01, -0.1, 0.8, 0.03, 0.6, 'kc_cush_2', { bevel: 0.01 });
    plush(mb, -0.25, 0.04, -0.2, 0, 1.3, 0.5);
    mb.cylinderX(0.25, 0.08, 0.15, 0.03, 0.16, 10, 'white', { caps: true, color: 0x3a6ae8 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 0.32; mb.push(); mb.translate(Math.cos(a) * r, 1.02 - (i % 2) * 0.05, Math.sin(a) * r); mb.rotateY(-a); mb.box(0, 0, 0, 0.06, 0.06, 0.004, 'white', { color: [0xf8e060, 0xf8a0c0, 0x8ad0f8][i % 3], bevel: false }); mb.pop(); }
  },
});
defObj({
  key: 'kc_drawwall', name: 'Drawing Wall', w: 2, height: 1.9, block: 'none', onWall: true, movable: 0, sound: 'paper', flammable: 1, hp: 5,
  desc: 'A whole wall of children\'s drawings, taped up edge to edge and over each other: rainbows, rockets, dinosaurs, boats, a family holding hands, flowers taller than houses. In the corner of every one, very small, the same pink shape.',
  tags: [...T, 'kids', 'paper', 'wall'],
  variant: (s) => String((s.v ?? 0) % 3),
  model: (mb, s) => {
    const v = (s.v ?? 0) % 3;
    for (let i = 0; i < 9; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = -0.72 + col * 0.46 + (ph(i, v, 7961) - 0.5) * 0.1, y = 0.72 + row * 0.36 + (ph(i, v, 7962) - 0.5) * 0.08, a = (ph(i, v, 7963) - 0.5) * 0.18;
      const tex = i % 3 === 2 ? 'kc_draw_' + ((i + v) % 4) : 'kc_draw2_' + ((i + v * 2) % 6);
      mb.push(); mb.translate(x, y, WZ + 0.004 + i * 0.0006); mb.rotateZ(a);
      mb.box(0, 0, 0, 0.36, 0.27, 0.002, { south: tex, all: 'kc_paper' } as never, { fit: { south: true }, bevel: false } as never);
      for (const [tx, ty] of [[-0.17, 0.255], [0.17, 0.255]] as const) mb.box(tx, ty - 0.012, 0.003, 0.05, 0.024, 0.001, 'kc_tape', { bevel: false });
      mb.pop();
    }
  },
});
defObj({
  key: 'kc_balloons', name: 'Balloons', height: 2.4, block: 'none', movable: 1, sound: 'plastic', hp: 3,
  desc: 'A bunch of party balloons tied to a weight, their ribbons curled, bumping softly against the ceiling. They have not gone down at all.',
  tags: [...T, 'kids', 'party'],
  model: (mb) => {
    mb.setFacets(false);
    mb.box(0, 0, 0, 0.08, 0.06, 0.08, 'kc_wood_r', { bevel: 0.01 });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, r = 0.12 + (i % 2) * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 2.05 + (i % 3) * 0.08, c = [0xe83040, 0xf0c020, 0x3a8ae8, 0x4ab84a, 0xf070b0, 0x9a5ad8][i];
      lump(mb, x, y, z, 0.13, 0.16, 0.13, 'white', { segs: 14, rings: 10, color: c, disp: (_th, phi) => 1 - 0.18 * Math.max(0, -Math.cos(phi)) ** 3 });
      mb.cylinder(x, y - 0.165, z, 0.012, 0.02, 6, 'white', { color: c });
      for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6; rod(mb, x * (1 - t0) + Math.sin(t0 * 9 + i) * 0.02, (y - 0.17) * (1 - t0) + 0.06 * t0, z * (1 - t0), x * (1 - t1) + Math.sin(t1 * 9 + i) * 0.02, (y - 0.17) * (1 - t1) + 0.06 * t1, z * (1 - t1), 0.003, 3, 'white', { color: c }); }
    }
  },
});
defObj({
  key: 'kc_lanterns', name: 'Paper Lanterns', w: 3, height: 2.5, block: 'none', movable: 0, sound: 'paper', flammable: 1, hp: 4,
  desc: 'A string of fairy lights looped across the room under the ceiling, paper lanterns hung off it in sherbet colours, glowing. Somebody stuck a paper star on one with a plaster.',
  tags: [...T, 'kids', 'party', 'cozy', 'light'],
  model: (mb) => {
    mb.setFacets(false);
    // the string: a sagging loop across three tiles, a warm bead of light every hand's width along it
    const L = 1.45, Y = 2.46, sag = 0.2, at = (u: number): [number, number] => [-L + u * 2 * L, Y - sag * (1 - (2 * u - 1) ** 2)];
    for (let i = 0; i < 16; i++) { const [x0, y0] = at(i / 16), [x1, y1] = at((i + 1) / 16); rod(mb, x0, y0, 0, x1, y1, 0, 0.004, 3, 'white', { color: 0x2a2a24 }); }
    for (let i = 1; i < 24; i++) { const [x, y] = at(i / 24); mb.sphere(x, y - 0.012, 0, 0.011, 6, 4, 'white', { color: [0xfff0c0, 0xffd890, 0xffe8b0][i % 3], emissive: 1 } as never); }
    // the lanterns: ribbed paper globes with their wire rims, hung a little lower each on its thread
    const LAN: [number, number, number][] = [[0.16, 0xffb070, 0.13], [0.36, 0xff9aa8, 0.1], [0.62, 0xfff0a8, 0.12], [0.84, 0x9ad8f0, 0.1]];
    LAN.forEach(([u, c, r], i) => {
      const [x, y] = at(u), drop = 0.1 + (i % 2) * 0.08, cy = y - drop - r;
      rod(mb, x, y, 0, x, cy + r * 0.92, 0, 0.003, 3, 'white', { color: 0xf0ece0 });
      lump(mb, x, cy, 0, r, r * 0.9, r, 'white', { segs: 20, rings: 12, color: c, emissive: 0.75, disp: (th) => 1 - 0.05 * Math.abs(Math.sin(th * 7)) ** 0.6 });
      mb.cylinder(x, cy + r * 0.86, 0, r * 0.42, 0.016, 12, 'white', { color: 0x3a3a34, caps: true });
      mb.cylinder(x, cy - r * 0.9, 0, r * 0.36, 0.012, 12, 'white', { color: 0x3a3a34, caps: true });
      if (i === 1) { mb.push(); mb.translate(x + r * 0.7, cy + 0.01, r * 0.7); mb.rotateY(0.78); mb.box(0, 0, 0, 0.05, 0.05, 0.003, 'white', { color: 0xf8e060, bevel: false }); mb.pop(); }
    });
    // paper bunting between the lanterns: little triangles, every colour of crayon
    for (let i = 0; i < 12; i++) {
      const u = 0.04 + i * 0.08; if (LAN.some(([lu]) => Math.abs(lu - u) < 0.05)) continue;
      const [x, y] = at(u);
      mb.quadRaw([[x - 0.045, y - 0.006, 0.002], [x + 0.045, y - 0.006, 0.002], [x, y - 0.1, 0.002], [x, y - 0.1, 0.002]], [[0, 1], [1, 1], [0.5, 0], [0.5, 0]], 'white', CRAY[i % CRAY.length]);
      mb.quadRaw([[x, y - 0.1, -0.002], [x, y - 0.1, -0.002], [x + 0.045, y - 0.006, -0.002], [x - 0.045, y - 0.006, -0.002]], [[0.5, 0], [0.5, 0], [1, 1], [0, 1]], 'white', CRAY[i % CRAY.length]);
    }
  },
  light: { color: 0xffcf98, intensity: 0.45, radius: 3.4, y: 2.1, kind: 'lamp', power: true },
});
defObj({
  key: 'kc_horse', name: 'Rocking Horse', height: 0.95, block: 'low', sit: true, movable: 9, sound: 'wood', flammable: 0.8, hp: 60,
  desc: 'A dapple-grey rocking horse on red rockers, its yarn mane loved thin, a red leather saddle, glass eyes. It rocks a little when nobody is near it.',
  tags: [...T, 'toy', 'kids', 'wood'],
  model: (mb) => {
    mb.setFacets(false);
    // the rockers: two bows of red-painted wood, slats across them
    for (const z of [-0.15, 0.15]) for (let i = 0; i < 10; i++) {
      const x0 = -0.52 + i * 0.104, x1 = x0 + 0.104, y = (x: number) => 0.035 + 0.11 * (x / 0.52) ** 2;
      rod(mb, x0, y(x0), z, x1, y(x1), z, 0.022, 6, 'kc_wood_r');
    }
    for (const x of [-0.36, 0, 0.36]) mb.box(x, 0.04 + 0.11 * (x / 0.52) ** 2 + 0.012, 0, 0.06, 0.02, 0.34, 'kc_birch', { bevel: 0.005 });
    // the legs, splayed, then the dapple body, the neck and the head
    for (const [x, z, bx] of [[-0.3, -0.14, -0.2], [-0.3, 0.14, -0.2], [0.3, -0.14, 0.18], [0.3, 0.14, 0.18]] as const) capsule(mb, x, 0.04 + 0.11 * (x / 0.52) ** 2 + 0.02, z, bx, 0.47, z * 0.45, 0.026, 'white', { color: 0xeae4da });
    const grey = 0xf0ebe2;
    lump(mb, 0, 0.53, 0, 0.3, 0.12, 0.12, 'white', { segs: 22, rings: 12, color: grey });
    for (let i = 0; i < 14; i++) { const a = ph(i, 1, 8901) * Math.PI * 2, x = (ph(i, 2, 8901) - 0.5) * 0.48; mb.sphere(x, 0.53 + Math.sin(a) * 0.11, Math.cos(a) * 0.115, 0.022 + ph(i, 3, 8901) * 0.014, 6, 4, 'white', { color: 0x9a9890 }); }
    capsule(mb, 0.22, 0.58, 0, 0.36, 0.82, 0, 0.075, 'white', { color: grey });
    mb.push(); mb.translate(0.45, 0.82, 0); mb.rotateZ(-0.55);
    lump(mb, 0, 0, 0, 0.13, 0.065, 0.062, 'white', { segs: 16, rings: 10, color: grey });
    mb.sphere(0.12, -0.005, 0, 0.05, 10, 8, 'white', { color: 0x5a5650 });
    mb.pop();
    for (const z of [-0.035, 0.035]) { mb.sphere(0.43, 0.88, z * 1.6, 0.014, 8, 6, 'white', { color: 0x1a1210 }); lump(mb, 0.4, 0.95, z, 0.016, 0.04, 0.012, 'white', { segs: 8, rings: 6, color: grey }); }
    // a yarn mane loved thin, the yarn tail, the saddle and its reins
    for (let i = 0; i < 9; i++) { const k = i / 8, x = 0.2 + k * 0.2, y = 0.66 + k * 0.26; lump(mb, x - 0.025, y, 0, 0.03, 0.035, 0.03, 'white', { segs: 8, rings: 6, color: i % 2 ? 0x6a3a1a : 0x7a4626 }); }
    for (let i = 0; i < 6; i++) rod(mb, -0.3, 0.56, (i - 2.5) * 0.01, -0.42 - (i % 3) * 0.02, 0.3 + (i % 2) * 0.04, (i - 2.5) * 0.02, 0.008, 4, 'white', { color: 0x6a3a1a });
    mb.box(-0.02, 0.655, 0, 0.2, 0.03, 0.27, 'white', { color: 0xb02424, bevel: 0.01 });
    mb.box(0.06, 0.68, 0, 0.03, 0.04, 0.14, 'white', { color: 0x8a1818, bevel: 0.006 });
    for (const z of [-0.14, 0.14]) { rod(mb, -0.02, 0.65, z, -0.02, 0.44, z * 1.05, 0.004, 3, 'white', { color: 0x3a2418 }); mb.box(-0.02, 0.43, z * 1.05, 0.05, 0.01, 0.02, 'white', { color: 0xb8b0a0 }); }
    for (const z of [-0.05, 0.05]) rod(mb, 0.55, 0.78, z, 0.1, 0.69, z * 2, 0.004, 3, 'white', { color: 0x3a2418 });
  },
});
