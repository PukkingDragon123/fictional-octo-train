// The dagashi-ya on Kisaragi street (round 37, src/world/gen/z_kisaragi.ts): a sweet shop a grandmother kept
// for sixty years, front room open to the street, the family's tatami room behind the curtain. Everything in
// it is cheap, bright and a little sticky: candy jars, tiers of ten-yen snacks, a cooler of ramune in ice
// water, an ice-cream chest, the capsule machines, an oden pot steaming on the counter, toys and masks on the
// walls. Behind the curtain: the kotatsu, the television, the fan, the family altar, the step chest.
// Food on the racks is real (src/content/items/zm_kisaragi_items.ts); the gachapon, the oden pot, the altar
// are worked in src/game/kisaragi.ts.
import { defObj } from '../../world/objects';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { makeRamp, mixHex, ph, hashf, rod, torus, rockBlob } from './b_common';
import { sculpt, tube, lathe } from './zm_kisaragi_kit';
type V3 = number[];
import type { PixelCanvas } from '../../gfx/pixel';
import type { ModelBuilder } from '../../gfx/modelBuilder';

const T = ['kisaragi', 'jp', 'shop'];
type MB = ModelBuilder;
const STATE_V = (s: Record<string, any>) => String(s.v ?? 0);
const PACK = [0xe83a3a, 0xf0c030, 0x3a8ae8, 0x4ac05a, 0xf07ab0, 0xf08a2a, 0x8a5ad8, 0xffffff, 0x2ac0c0];

function stamp(pc: PixelCanvas, x0: number, y0: number, rows: string[], pal: Record<string, number>) {
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c !== undefined) pc.set(x0 + x, y0 + y, c); } });
}

addTextureModule(() => {
  const A = atlas();
  A.add('jp_snacks', 32, 32, (pc) => {
    // rows of little bagged snacks: foil gussets, a bright panel, a squiggle of a mascot, a price spot
    pc.fill(0x3a2a1e);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
      const x0 = 1 + k * 6 + (r % 2), y0 = 1 + r * 8, c = PACK[(r * 5 + k * 3) % PACK.length];
      pc.rect(x0, y0, 5, 7, c); pc.rect(x0, y0, 5, 1, mixHex(c, 0xffffff, 0.5)); pc.rect(x0, y0 + 6, 5, 1, mixHex(c, 0x000000, 0.35));
      pc.set(x0 + 1, y0 + 2, 0xffffff); pc.set(x0 + 2, y0 + 3, PACK[(k + 4) % PACK.length]); pc.set(x0 + 3, y0 + 3, PACK[(k + 4) % PACK.length]);
      pc.set(x0 + 3, y0 + 5, 0xf8e040);
    }
  });
  A.add('jp_boxes_front', 32, 16, (pc) => {
    // small card boxes of gum and caramels standing in a row, lids open
    pc.fill(0x2a1e16);
    for (let k = 0; k < 8; k++) { const x0 = k * 4, c = PACK[(k * 2) % PACK.length]; pc.rect(x0, 2, 4, 14, c); pc.rect(x0, 2, 4, 3, mixHex(c, 0xffffff, 0.4)); pc.rect(x0 + 1, 6, 2, 2, PACK[(k + 3) % PACK.length]); pc.set(x0, 10, mixHex(c, 0, 0.3)); }
  });
  A.add('jp_candy', 16, 16, (pc) => {
    const C = [0xff5a5a, 0xffd040, 0x7ae07a, 0x7ab0ff, 0xff9ad8, 0xffffff, 0xff9a3a];
    pc.each((x, y) => { const k = Math.floor(hashf(x >> 1, y >> 1, 37950) * C.length); pc.set(x, y, (x + y) % 2 ? C[k] : mixHex(C[k], 0xffffff, 0.35)); });
  });
  A.add('jp_toys', 32, 32, (pc) => {
    pc.fill(0x4a3424);
    // menko cards, a spinning top, a paper balloon, a pinwheel, a water gun, a sticker sheet
    for (let k = 0; k < 6; k++) { const x0 = 2 + (k % 3) * 10, y0 = 2 + Math.floor(k / 3) * 15; pc.rect(x0, y0, 8, 12, PACK[(k * 2 + 1) % PACK.length]); pc.strokeRect(x0, y0, 8, 12, 0xf4f0e4); }
    stamp(pc, 3, 4, ['.rr.', 'rwwr', 'rwwr', '.rr.'], { r: 0xe83a3a, w: 0xffffff });
    stamp(pc, 13, 4, ['y.y.', '.yyy', 'yyy.', '.y.y'], { y: 0xf8e040 });
    stamp(pc, 23, 5, ['.bb.', 'bbbb', '.kk.', '..k.'], { b: 0x3a8ae8, k: 0x1a1a1a });
    stamp(pc, 3, 19, ['g..g', '.gg.', '.gg.', 'g..g'], { g: 0x4ac05a });
    stamp(pc, 13, 19, ['pppp', 'p..p', 'pppp', '...p'], { p: 0xf07ab0 });
    stamp(pc, 23, 19, ['o.o.', '.o.o', 'o.o.', '.o.o'], { o: 0xf08a2a });
  });
  A.add('jp_ramune_glass', 8, 16, (pc) => {
    pc.each((x, y) => pc.set(x, y, x < 2 ? 0xc8f4ff : x > 5 ? 0x5ab0c8 : y < 5 ? 0x9ae0f0 : 0x7ad0e8));
    pc.rect(2, 3, 3, 2, 0xe8fcff); pc.rect(0, 9, 8, 3, 0x2a6ac8); pc.set(3, 10, 0xffffff);
  });
  A.add('jp_gacha', 16, 24, (pc) => {
    // a capsule machine: the clear dome full of capsules, the red body, the coin dial, a picture card of the prizes
    pc.fill(0xd82a2a);
    pc.ellipse(8, 7, 6.5, 6, 0xd8f0ff);
    for (let k = 0; k < 18; k++) { const x = 3 + Math.floor(hashf(k, 1, 37960) * 10), y = 3 + Math.floor(hashf(k, 2, 37960) * 8); pc.ellipse(x, y, 1.4, 1.4, PACK[k % PACK.length]); pc.set(x, y - 1, 0xffffff); }
    pc.rect(3, 14, 10, 4, 0xf4f0e4); pc.rect(4, 15, 3, 2, 0x3a8ae8); pc.rect(8, 15, 4, 2, 0xf0c030);
    pc.ellipse(8, 20, 2.4, 2.4, 0xc8ccd0); pc.rect(7, 18, 2, 5, 0x8a9098); pc.rect(2, 21, 3, 2, 0x2a1a1a);
  });
  A.add('jp_tv', 16, 16, (pc) => {
    // a warm, snowy picture: a figure in a hat on a stage, the scanlines rolling
    pc.each((x, y) => pc.set(x, y, y % 2 ? 0x6a8aa8 : 0x8aaac8));
    pc.rect(5, 6, 6, 10, 0x2a3a5a); pc.ellipse(8, 4, 2, 2, 0x2a3a5a); pc.rect(4, 1, 8, 2, 0x1a2a4a);
    pc.each((x, y) => { if (ph(x, y, 37970) < 0.12) pc.set(x, y, 0xe8f0ff); });
  });
  A.add('jp_calendar', 16, 24, (pc) => {
    pc.fill(0xf4f0e4);
    pc.rect(0, 0, 16, 9, 0x6ab0d8); pc.ellipse(11, 4, 2.5, 2.5, 0xffd040); pc.rect(0, 6, 16, 3, 0x3a8a4a);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) pc.set(1 + k * 2, 11 + r * 3, k === 0 ? 0xc83a2a : 0x2a2a2a);
    pc.rect(7, 17, 3, 3, 0xc83a2a);
  });
  A.add('jp_quilt', 32, 32, (pc) => {
    // a kotatsu quilt: rust and cream chrysanthemum print on brown
    pc.fill(0x7a3a1e);
    for (let k = 0; k < 9; k++) {
      const cx = 3 + (k % 3) * 11 + (Math.floor(k / 3) % 2) * 5, cy = 4 + Math.floor(k / 3) * 11;
      for (let a = 0; a < 10; a++) { const t = a / 10 * Math.PI * 2; pc.line(cx, cy, Math.round(cx + Math.cos(t) * 3.5), Math.round(cy + Math.sin(t) * 3.5), a % 2 ? 0xe8c890 : 0xd8783a); }
      pc.set(cx, cy, 0xffd060);
    }
    pc.each((x, y) => { if (ph(x, y, 37980) < 0.08) pc.blend(x, y, 0x3a1a0e, 0.4); });
  });
  A.add('jp_oden', 16, 16, (pc) => {
    // the broth: golden, daikon rounds, eggs, triangles of konnyaku, fish cakes on skewers
    pc.fill(0xc89040);
    pc.each((x, y) => { if (ph(x, y, 37990) < 0.2) pc.set(x, y, 0xd8a050); });
    stamp(pc, 1, 1, ['www.', 'wwww', '.ww.'], { w: 0xf0e0b0 }); stamp(pc, 9, 2, ['.ee.', 'eyye', '.ee.'], { e: 0xf4f0e4, y: 0xf0b030 });
    stamp(pc, 2, 9, ['kkk', '.kk', '..k'], { k: 0x4a4440 }); stamp(pc, 10, 9, ['pppp', 'pwwp', 'pppp'], { p: 0xf4d0c0, w: 0xffffff });
    pc.rect(6, 5, 1, 8, 0xc8a070);
  });
  A.add('jp_icecream', 32, 16, (pc) => {
    // the chest freezer seen through frosted glass: popsicles, cups, a cone, frost round the edges
    pc.fill(0xd8e8f0);
    for (let k = 0; k < 10; k++) { const x0 = 1 + k * 3, c = PACK[(k * 4 + 1) % PACK.length]; pc.rect(x0, 3 + (k % 2) * 4, 2, 7, c); pc.set(x0, 3 + (k % 2) * 4, 0xffffff); }
    pc.each((x, y) => { if (x < 2 || y < 2 || x > 29 || y > 13 || ph(x, y, 38000) < 0.15) pc.blend(x, y, 0xffffff, 0.6); });
  });
  A.add('jp_fox_mask', 16, 16, (pc) => {
    pc.wrap = false;
    pc.each((x, y) => { const dx = (x - 7.5) / 7, dy = (y - 6) / 9; if (dx * dx + dy * dy * (y > 6 ? 0.6 : 1) < 1) pc.set(x, y, 0xf8f4ec); });
    stamp(pc, 2, 4, ['rr........rr', '.rr......rr.', '..kk....kk..', '...r....r...'], { r: 0xd83a2a, k: 0x1a1010 });
    stamp(pc, 6, 10, ['.rr.', 'rrrr', '.kk.'], { r: 0xd83a2a, k: 0x1a1010 });
    stamp(pc, 7, 1, ['yy', 'yy'], { y: 0xe8b830 });
  });
  A.add('jp_kanban', 32, 12, (pc) => {
    // the shop board: dark wood, painted in white and red: a ramune bottle, a candy, a pinwheel, a capsule
    const R = makeRamp(0x4a3020, 4, { spread: 0.4 });
    pc.each((x, y) => pc.set(x, y, R[1 + (ph(x >> 2, y, 38010) < 0.25 ? 1 : 0)]));
    pc.strokeRect(0, 0, 32, 12, 0x2a1a10);
    stamp(pc, 3, 2, ['.c.', '.c.', 'ccc', 'cwc', 'ccc', 'ccc', 'ccc'], { c: 0x7ad8e8, w: 0xffffff });
    stamp(pc, 10, 4, ['r.rrr.r', '.rrrrr.', 'r.rrr.r'], { r: 0xe83a3a });
    stamp(pc, 19, 2, ['y...y', '.y.y.', '..k..', '.y.y.', 'y...y', '..k..', '..k..'], { y: 0xf8e040, k: 0xe8e0d0 });
    stamp(pc, 26, 3, ['.pp.', 'pppp', 'wwww', '.ww.'], { p: 0xf07ab0, w: 0xffffff });
  });
});

// ================================================================ helpers
function jar(mb: MB, x: number, y: number, z: number, r: number, h: number, fill: number) {
  mb.cylinder(x, y, z, r * 0.92, h * fill, 10, 'jp_candy', { uvScale: 0.5 });
  mb.cylinder(x, y, z, r, h, 10, 'glass', { color: 0xe8f8ff, caps: false });
  mb.cylinder(x, y + h, z, r * 0.7, 0.03, 10, 'glass', { color: 0xe8f8ff });
  mb.cylinder(x, y + h + 0.03, z, r * 0.78, 0.035, 10, 'plastic_red', { color: [0xe83a3a, 0xf0c030, 0x3a8ae8][Math.floor(x * 10 + z * 7) & 1 ? 1 : 0] });
}
function packs(mb: MB, x0: number, x1: number, y: number, z: number, h: number, seed: number) {
  for (let x = x0, k = 0; x < x1; x += 0.07, k++) {
    const c = PACK[Math.floor(hashf(k, 1, seed) * PACK.length)], hh = h * (0.75 + hashf(k, 2, seed) * 0.3);
    mb.push(); mb.translate(x, y, z); mb.rotateX(-0.25);
    mb.box(0, 0, 0, 0.06, hh, 0.02, 'jp_snacks', { color: mixHex(c, 0xffffff, 0.3), uvOffset: [k * 0.19, seed * 0.07] });
    mb.pop();
  }
}

// ================================================================ the shop front room
defObj({
  key: 'jp_shop_counter', name: 'Shop Counter', w: 2, d: 1, height: 1.0, block: 'table', sound: 'wood', surface: 0.92,
  tags: [...T, 'counter'], container: { capacity: 10, kind: 'counter', loot: 'jp_counter' },
  desc: 'The counter: a glass-fronted case of penny candy, a brass register, an abacus, a dish of ten-yen coins and a cushion where the grandmother sits. The cushion is still warm. Pay before you eat.',
  model: (mb) => {
    mb.box(0, 0, 0, 1.96, 0.88, 0.62, { sides: 'wood_dark', top: 'wood_dark' }, { color: 0x8a5a3a });
    mb.box(0, 0.15, 0.32, 1.7, 0.6, 0.02, 'glass', { color: 0xe8f8ff });
    for (let k = 0; k < 3; k++) packs(mb, -0.78, 0.82, 0.18 + k * 0.2, 0.18, 0.12, 38100 + k);
    mb.box(0, 0.88, 0, 2.0, 0.04, 0.66, 'wood_dark', { color: 0x6a4028 });
    // the register
    mb.box(-0.55, 0.92, -0.05, 0.42, 0.22, 0.32, 'metal_brass', { color: 0xc8a040 });
    mb.wedge(-0.55, 1.14, -0.05, 0.42, 0.32, 0.18, 0.04, 'metal_brass', { color: 0xb89038 });
    for (let k = 0; k < 6; k++) mb.cylinder(-0.7 + k * 0.06, 1.2, 0.04 - (k % 2) * 0.05, 0.016, 0.02, 6, 'porcelain', { color: 0xf4f0e4 });
    mb.box(-0.55, 1.28, -0.18, 0.3, 0.1, 0.03, 'q_void', { color: 0x2a1a10 });
    // abacus, a coin dish, a jar of wrapped candies, a little bell
    mb.box(0.2, 0.92, 0.05, 0.42, 0.03, 0.14, 'wood_dark', { color: 0x3a2418 });
    for (let k = 0; k < 9; k++) for (let j = 0; j < 4; j++) mb.cylinderX(0.02 + k * 0.042, 0.95, 0.0 + j * 0.03, 0.009, 0.02, 6, 'wood_dark', { color: 0x1a1210 });
    mb.cylinder(0.6, 0.92, 0.12, 0.08, 0.02, 10, 'porcelain', { color: 0xf4f0e4 });
    for (let k = 0; k < 5; k++) mb.cylinder(0.56 + (k % 3) * 0.03, 0.94 + Math.floor(k / 3) * 0.005, 0.1 + (k % 2) * 0.04, 0.012, 0.004, 8, 'metal_brass', { color: 0xc89a5a });
    jar(mb, 0.78, 0.92, -0.14, 0.09, 0.22, 0.7);
    mb.sphere(0.45, 0.96, -0.2, 0.035, 8, 5, 'metal_brass', { color: 0xd8b048 });
    // her cushion behind
    mb.box(0.1, 0.0, -0.75, 0.5, 0.08, 0.45, 'jp_quilt', { color: 0xc86a4a });
  },
});
defObj({
  key: 'jp_candy_jars', name: 'Candy Jars', w: 1, d: 1, height: 1.15, block: 'table', sound: 'glass', surface: 0.7, variant: STATE_V,
  tags: [...T, 'food', 'candy'], container: { capacity: 12, kind: 'shelf', loot: 'jp_candy' },
  desc: 'A stepped stand of glass jars with coloured lids: amber candy, star sugar, sour plums, sweet beans, rice crackers, gum balls. The lids are sticky. Somebody has been at the star sugar.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (let k = 0; k < 3; k++) mb.box(0, k * 0.22, -0.22 + k * 0.16, 0.9, 0.22 + 0.0, 0.45 - k * 0.12, 'wood_light', { color: 0xb08050 });
    for (let k = 0; k < 9; k++) { const row = Math.floor(k / 3), col = k % 3; jar(mb, -0.28 + col * 0.28, 0.22 + row * 0.22, 0.12 - row * 0.16, 0.085, 0.2 - row * 0.02, 0.4 + hashf(k, v, 38200) * 0.5); }
  },
});
defObj({
  key: 'jp_snack_rack', name: 'Snack Rack', w: 2, d: 1, height: 1.35, block: 'table', sound: 'wood', variant: STATE_V,
  tags: [...T, 'food', 'snack'], container: { capacity: 16, kind: 'shelf', loot: 'jp_dagashi' },
  desc: 'Tiers of ten-yen snacks: corn puffs in a dozen flavours, cuttlefish strips, fruit gum, chocolate coins, sour powders, little cups of jelly, all in bright bags in open boxes. Everything is a little out of date. Everything is the year you were eight.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (let k = 0; k < 4; k++) {
      const y = 0.25 + k * 0.27, z = 0.25 - k * 0.15;
      mb.box(0, 0, z, 1.9, y, 0.18, 'wood_light', { color: 0xa87848 });
      packs(mb, -0.88, 0.9, y, z, 0.16, 38300 + k + v * 7);
    }
    mb.box(0, 1.15, -0.32, 1.9, 0.18, 0.04, 'jp_boxes_front', { fit: true });
    for (const x of [-0.94, 0.94]) mb.box(x, 0, -0.05, 0.04, 1.35, 0.6, 'wood_dark', { color: 0x6a4028 });
  },
});
defObj({
  key: 'jp_snack_wall', name: 'Snack Wall', w: 1, d: 1, height: 2.1, block: 'solid', sound: 'wood', variant: STATE_V,
  tags: [...T, 'food', 'snack'], container: { capacity: 12, kind: 'shelf', loot: 'jp_dagashi' },
  desc: 'A wall of shelves to the ceiling, strips of snacks hanging off clips down the sides, the top shelf dusty boxes nobody can reach.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    mb.box(0, 0, -0.2, 0.96, 2.05, 0.06, 'wood_dark', { color: 0x6a4028 });
    for (const x of [-0.46, 0.46]) mb.box(x, 0, 0, 0.04, 2.05, 0.46, 'wood_dark', { color: 0x6a4028 });
    for (let k = 0; k < 5; k++) { const y = 0.1 + k * 0.4; mb.box(0, y, 0, 0.9, 0.025, 0.44, 'wood_light', { color: 0xa87848 }); if (k < 4) packs(mb, -0.42, 0.43, y + 0.03, 0.05, 0.22, 38400 + k + v * 5); }
    mb.box(0, 1.73, -0.05, 0.86, 0.26, 0.3, 'cardboard', { color: 0xc8a878 });
    for (let k = 0; k < 6; k++) mb.box(0.5, 1.6 - k * 0.2, 0.18, 0.02, 0.18, 0.08, 'jp_snacks', { color: PACK[k % PACK.length], uvOffset: [k * 0.2, 0] });
  },
});
defObj({
  key: 'jp_ramune_cooler', name: 'Ramune Cooler', w: 1, d: 1, height: 0.85, block: 'table', sound: 'metal', surface: 0.8,
  tags: [...T, 'drink'], container: { capacity: 10, kind: 'cooler', loot: 'jp_ramune', cooling: 'fridge' },
  desc: 'A tin tub of ice water on legs, bottles of ramune bobbing in it, marbles rattling in their necks. The water is cold enough to ache. One of the bottles is a little darker than the others.',
  model: (mb) => {
    for (const x of [-0.38, 0.38]) for (const z of [-0.3, 0.3]) mb.box(x, 0, z, 0.04, 0.5, 0.04, 'metal_painted_green', { color: 0x3a8a6a });
    mb.box(0, 0.5, 0, 0.9, 0.3, 0.72, 'metal_brushed', { color: 0xb8c8d0 });
    mb.box(0, 0.78, 0, 0.82, 0.01, 0.64, 'glass', { color: 0x9ad8f0, emissive: 0.12 });
    for (let k = 0; k < 14; k++) { const x = -0.33 + (k % 5) * 0.16, z = -0.24 + Math.floor(k / 5) * 0.22; mb.push(); mb.translate(x, 0.7, z); mb.rotateX(0.3 * ((k % 3) - 1)); mb.cylinder(0, 0, 0, 0.035, 0.18, 8, 'jp_ramune_glass', { rTop: 0.02 }); mb.cylinder(0, 0.18, 0, 0.02, 0.02, 6, 'plastic_blue', { color: 0x3a8ae8 }); mb.pop(); }
    mb.box(0, 0.5, 0.37, 0.5, 0.2, 0.01, 'jp_sign_a', { fit: true });
  },
});
defObj({
  key: 'jp_ice_freezer', name: 'Ice Cream Chest', w: 2, d: 1, height: 0.9, block: 'table', sound: 'metal', surface: 0.88, power: true, hum: 'fridge',
  tags: [...T, 'food', 'cold'], container: { capacity: 10, kind: 'freezer', loot: 'jp_ice', cooling: 'freezer' },
  light: { color: 0xd8f0ff, intensity: 0.45, radius: 2.2, y: 0.95, kind: 'screen', power: true },
  desc: 'A white chest freezer with sliding glass lids, frost round the inside, ice lollies and cups and a cone in paper. It hums. When the hum stops you can hear something knocking from underneath the lollies.',
  model: (mb) => {
    // a white chest freezer with rounded corners, a maker's stripe, the vent grille at the foot, two sliding
    // glass lids with grip handles, frost round the inside and lollies, cups and cones packed in the baskets
    mb.box(0, 0.06, 0, 1.9, 0.76, 0.74, 'plastic_white', { color: 0xf4f4f0, bevel: 0.05 });
    mb.box(0, 0.5, 0.372, 1.86, 0.06, 0.006, 'plastic_white', { color: 0x2a6ad8, bevel: false });
    mb.box(0, 0.44, 0.372, 1.86, 0.015, 0.006, 'plastic_white', { color: 0xd83a2a, bevel: false });
    mb.box(0.6, 0.1, 0.372, 0.5, 0.12, 0.006, 'metal_grey', { color: 0x9aa0a4, bevel: false });
    for (let k = 0; k < 8; k++) mb.box(0.38 + k * 0.064, 0.12, 0.376, 0.04, 0.08, 0.003, 'q_void', { color: 0x2a2a2a, bevel: false });
    mb.box(-0.4, 0.18, 0.372, 0.9, 0.22, 0.006, 'jp_poster', { fit: true, bevel: false });
    mb.box(0, 0.8, 0, 1.94, 0.05, 0.78, 'metal_brushed', { color: 0xc8ccd0, bevel: 0.015 });
    mb.box(0, 0.78, 0, 1.78, 0.03, 0.64, 'jp_icecream', { fit: true, emissive: 0.5, bevel: false });
    // frost rim and the stock: lollies on sticks, cups, a cone in paper
    for (const z of [-0.31, 0.31]) mb.box(0, 0.81, z, 1.78, 0.02, 0.03, 'jp_salt', { color: 0xe8f4ff, bevel: false });
    for (let k = 0; k < 14; k++) {
      const x = -0.8 + (k % 7) * 0.26, z = k < 7 ? -0.14 : 0.14, c = [0xf06a8a, 0x8ad8f0, 0xf0d040, 0x8ae070, 0xffffff, 0xc87a4a][k % 6];
      if (k % 3 === 0) { mb.cylinder(x, 0.8, z, 0.05, 0.035, 10, 'plastic_white', { color: c, rTop: 0.055 }); mb.cylinder(x, 0.835, z, 0.055, 0.004, 10, 'paper', { color: 0xf4f0e8 }); }
      else { mb.push(); mb.translate(x, 0.82, z); mb.rotateZ(Math.PI / 2 - 0.1); mb.box(0, 0, 0, 0.04, 0.12, 0.06, 'plastic_white', { color: c, bevel: 0.01 }); mb.pop(); }
    }
    // the lids on their runners, each with a grip
    mb.box(-0.42, 0.85, 0.0, 0.94, 0.012, 0.68, 'glass', { color: 0xe8f8ff, bevel: false });
    mb.box(0.42, 0.862, 0.0, 0.94, 0.012, 0.68, 'glass', { color: 0xe8f8ff, bevel: false });
    for (const [x, y] of [[-0.82, 0.862], [0.82, 0.874]] as const) mb.box(x, y, 0, 0.05, 0.02, 0.4, 'plastic_white', { color: 0xd8dce0 });
    for (const z of [-0.36, 0.36]) mb.box(0, 0.84, z, 1.9, 0.03, 0.02, 'metal_brushed', { color: 0xb8bcc0, bevel: false });
    mb.box(0, 0, 0, 1.94, 0.06, 0.76, 'metal_dark');
    for (const x of [-0.88, 0.88]) for (const z of [-0.3, 0.3]) mb.cylinder(x, -0.01, z, 0.03, 0.03, 6, 'rubber_black');
    rod(mb, -0.96, 0.15, -0.3, -1.1, 0.0, -0.45, 0.006, 3, 'plastic_black', { color: 0x3a3a3a });
  },
});
defObj({
  key: 'jp_gachapon', name: 'Gachapon', w: 1, d: 1, height: 1.65, block: 'solid', sound: 'plastic', variant: STATE_V,
  tags: [...T, 'machine', 'toy'], interact: ['jp_gacha'],
  desc: 'Two capsule machines stacked on a stand, clear domes of coloured capsules, a coin dial on each. A hundred yen a turn. The pictures of the prizes are faded. What comes out is not always on the picture.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // two capsule machines stacked on a steel stand: each a coloured cabinet with the prize card behind a
    // window, a chrome coin dial with its turn handle and coin return, the capsule chute flap, a clear dome
    // full of capsules (two-tone halves), a lid with a key lock
    mb.box(0, 0, 0, 0.62, 0.06, 0.5, 'metal_dark', { bevel: 0.01 });
    for (const x of [-0.27, 0.27]) for (const z of [-0.21, 0.21]) mb.box(x, 0.06, z, 0.04, 0.14, 0.04, 'metal_brushed', { color: 0x8a8a8a });
    mb.box(0, 0.16, 0, 0.6, 0.04, 0.48, 'metal_dark', { bevel: 0.01 });
    for (let k = 0; k < 2; k++) {
      const y = 0.2 + k * 0.7, c = [0xd82a2a, 0x2a6ad8, 0xf0b020][(k + v) % 3];
      mb.box(0, y, 0, 0.56, 0.36, 0.46, 'plastic_red', { color: c, bevel: 0.02 });
      mb.box(0, y + 0.34, 0, 0.58, 0.03, 0.48, 'plastic_white', { color: mixHex(c, 0xffffff, 0.4), bevel: 0.01 });
      mb.box(0, y + 0.04, 0.232, 0.38, 0.3, 0.008, 'metal_brushed', { color: 0xd8d8d8, bevel: false });
      mb.box(0, y + 0.055, 0.237, 0.34, 0.27, 0.004, 'jp_gacha', { fit: true, bevel: false });
      mb.box(0, y + 0.055, 0.241, 0.34, 0.27, 0.002, 'glass', { color: 0xf0f8ff, bevel: false });
      // the coin dial and handle
      mb.cylinderZ(0.12, y + 0.16, 0.245, 0.07, 0.03, 14, 'metal_brushed', { color: 0xe8e8ec });
      mb.cylinderZ(0.12, y + 0.16, 0.262, 0.05, 0.008, 12, 'metal_brushed', { color: 0xb8b8bc });
      mb.box(0.12, y + 0.16, 0.275, 0.11, 0.025, 0.025, 'metal_brushed', { color: 0xf0f0f4, bevel: 0.006 });
      for (const dx of [-0.055, 0.055]) mb.sphere(0.12 + dx, y + 0.16, 0.285, 0.016, 6, 4, 'plastic_red', { color: 0x1a1a1a });
      mb.box(0.12, y + 0.24, 0.262, 0.03, 0.006, 0.004, 'q_void', { color: 0x0a0a0a, bevel: false });
      // the chute flap and coin return
      mb.box(-0.12, y + 0.03, 0.235, 0.14, 0.1, 0.02, 'q_void', { color: 0x141414 });
      mb.push(); mb.translate(-0.12, y + 0.13, 0.25); mb.rotateX(0.3); mb.box(0, -0.1, 0, 0.13, 0.1, 0.008, 'plastic_white', { color: 0xe8ecf0, bevel: false }); mb.pop();
      mb.box(0.12, y + 0.04, 0.24, 0.05, 0.03, 0.02, 'q_void', { color: 0x1a1a1a });
      // the dome of capsules
      mb.cylinder(0, y + 0.37, 0, 0.25, 0.04, 16, 'plastic_white', { color: mixHex(c, 0x000000, 0.2) });
      for (let i = 0; i < 20; i++) {
        const a = i * 2.39996, r = 0.06 + (i % 4) * 0.045, yy = y + 0.43 + Math.floor(i / 6) * 0.05;
        const cc = PACK[(i + k * 3 + v) % PACK.length], cx = Math.cos(a) * r, cz = Math.sin(a) * r;
        mb.sphere(cx, yy, cz, 0.038, 7, 4, 'plastic_white', { color: cc, sy: 0.6 });
        mb.sphere(cx, yy + 0.012, cz, 0.036, 7, 3, 'plastic_white', { color: 0xf4f8ff, sy: 0.45 });
      }
      for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.785; rod(mb, Math.cos(a) * 0.245, y + 0.41, Math.sin(a) * 0.245, Math.cos(a) * 0.1, y + 0.6, Math.sin(a) * 0.1, 0.006, 3, 'metal_brushed', { color: 0xd8dce0 }); }
      torus(mb, 0, y + 0.41, 0, 0.25, 0.008, 16, 3, 'metal_brushed', { color: 0xd8dce0 });
      mb.sphere(-0.12, y + 0.5, 0.17, 0.035, 6, 4, 'glass', { color: 0xffffff, emissive: 0.4 });
      mb.cylinder(0, y + 0.6, 0, 0.1, 0.06, 12, 'plastic_red', { color: c, bevel: 0.01 });
      mb.cylinder(0, y + 0.66, 0, 0.03, 0.012, 8, 'metal_brushed', { color: 0xd8b040 });
    }
  },
});
defObj({
  key: 'jp_oden_pot', name: 'Oden Pot', w: 1, d: 1, height: 1.05, block: 'table', sound: 'metal', surface: 0.95, heat: 'stove',
  tags: [...T, 'food', 'hot'], interact: ['jp_ladle'],
  light: { color: 0xffb060, intensity: 0.4, radius: 1.8, y: 0.95, kind: 'fire', flicker: 0.1, power: false },
  desc: 'A square divided pot of oden simmering on a little cart: daikon gone brown with broth, eggs, fish cakes, knots of kelp, triangles of konnyaku. There is a ladle and a stack of paper bowls. The broth has been simmering since before the war.',
  model: (mb) => {
    mb.box(0, 0, 0, 0.8, 0.72, 0.62, 'wood_dark', { color: 0x7a4a2a });
    mb.box(0, 0.72, 0, 0.66, 0.2, 0.5, 'metal_brushed', { color: 0xc8ccd0 });
    mb.box(0, 0.88, 0, 0.62, 0.01, 0.46, 'jp_oden', { fit: true, emissive: 0.2 });
    rod(mb, 0, 0.73, -0.24, 0, 0.92, -0.24, 0.006, 3, 'metal_brushed'); rod(mb, -0.31, 0.92, 0, 0.31, 0.92, 0, 0.006, 3, 'metal_brushed');
    for (let k = 0; k < 4; k++) rod(mb, -0.2 + k * 0.13, 0.88, 0.08, -0.22 + k * 0.13, 1.05, 0.18, 0.004, 3, 'wood_light');
    rod(mb, 0.25, 0.9, -0.1, 0.4, 1.12, -0.25, 0.008, 4, 'metal_brushed'); mb.sphere(0.25, 0.88, -0.1, 0.04, 6, 4, 'metal_brushed', { sy: 0.5 });
    mb.cylinder(-0.42, 0.72, 0.2, 0.06, 0.18, 8, 'paper', { rTop: 0.07, color: 0xf4f0e4 });
    mb.box(0, 0.3, 0.32, 0.5, 0.3, 0.01, 'jp_noren', { fit: true, color: 0xffffff });
  },
});
defObj({
  key: 'jp_toy_shelf', name: 'Toy Shelf', w: 2, d: 1, height: 1.9, block: 'solid', sound: 'wood', variant: STATE_V,
  tags: [...T, 'toy'], container: { capacity: 12, kind: 'shelf', loot: 'jp_toys' },
  desc: 'Shelves of cheap toys: menko cards, spinning tops, paper balloons, kendama, cap guns, pinwheels, water yo-yos. Most of the boxes are faded to blue. One of the tops is spinning.',
  model: (mb, s) => {
    mb.box(0, 0, -0.22, 1.92, 1.85, 0.05, 'wood_dark', { color: 0x6a4028 });
    for (const x of [-0.94, 0.94]) mb.box(x, 0, 0, 0.04, 1.85, 0.48, 'wood_dark', { color: 0x6a4028 });
    for (let k = 0; k < 4; k++) { const y = 0.1 + k * 0.45; mb.box(0, y, 0, 1.86, 0.025, 0.46, 'wood_light', { color: 0xa87848 }); mb.box(0, y + 0.03, -0.12, 1.8, 0.36, 0.15, 'jp_toys', { fit: { south: true }, uvOffset: [k * 0.3, 0] }); }
    // things standing on the shelves
    for (let k = 0; k < 4; k++) { mb.cylinder(-0.7 + k * 0.45, 0.58, 0.12, 0.05, 0.06, 10, 'plastic_red', { color: PACK[k], rTop: 0.01 }); mb.cylinder(-0.6 + k * 0.42, 1.04, 0.12, 0.03, 0.12, 8, 'wood_light'); mb.sphere(-0.6 + k * 0.42, 1.2, 0.12, 0.04, 8, 5, 'plastic_red', { color: PACK[k + 3] }); }
    for (let k = 0; k < 3; k++) { rod(mb, -0.6 + k * 0.6, 1.5, 0.15, -0.6 + k * 0.6, 1.95, 0.18, 0.006, 3, 'wood_light'); for (let j = 0; j < 4; j++) { mb.push(); mb.translate(-0.6 + k * 0.6, 1.95, 0.19); mb.rotateZ(j * Math.PI / 2 + k); mb.box(0.05, 0, 0, 0.1, 0.06, 0.004, 'plastic_white', { color: PACK[(j + k) % PACK.length] }); mb.pop(); } }
  },
});
defObj({
  key: 'jp_mask_wall', name: 'Festival Masks', w: 1, d: 1, height: 2.2, block: 'none', onWall: true, sound: 'plastic', variant: STATE_V,
  tags: [...T, 'mask', 'fox'],
  desc: 'Festival masks hung on nails: white foxes, a cat, a red oni, a hero from a television show nobody else remembers. The fox masks hang a little crooked. When you straighten one, the one beside it tilts.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    // festival masks on nails on a slatted board: white foxes with red and gold markings and pointed muzzles,
    // a red oni with horns, a cat; each on a string with a tassel, hung a little crooked
    mb.box(0, 1.2, -0.47, 0.86, 0.95, 0.03, 'jp_wood_old', { color: 0xb89a78 });
    for (let k = 0; k < 4; k++) mb.box(0, 1.24 + k * 0.24, -0.453, 0.86, 0.012, 0.006, 'q_void', { color: 0x3a2a1a, bevel: false });
    const kinds = ['fox', 'fox', 'oni', 'cat', 'fox'];
    for (let k = 0; k < 5; k++) {
      const x = -0.3 + (k % 3) * 0.3, y = 1.88 - Math.floor(k / 3) * 0.44 - (k % 2) * 0.05, kind = kinds[(k + v) % 5];
      const base = kind === 'oni' ? 0xc83a2a : kind === 'cat' ? 0xf4ece0 : 0xf8f4ec;
      mb.cylinder(x, y + 0.04, -0.43, 0.006, 0.04, 4, 'metal_dark');
      rod(mb, x, y + 0.05, -0.43, x - 0.07, y - 0.08, -0.43, 0.002, 3, 'fabric_red', { color: 0xd83a2a });
      rod(mb, x, y + 0.05, -0.43, x + 0.07, y - 0.08, -0.43, 0.002, 3, 'fabric_red', { color: 0xd83a2a });
      mb.push(); mb.translate(x, y - 0.14, -0.4); mb.rotateZ(((k + v) % 3 - 1) * 0.12);
      mb.sphere(0, 0, 0, 0.11, 12, 7, 'plastic_white', { color: base, sy: 1.15 });
      mb.box(0, -0.0, 0.09, 0.17, 0.2, 0.004, 'jp_fox_mask', { fit: true, color: kind === 'oni' ? 0xffb0a0 : 0xffffff, bevel: false });
      if (kind === 'fox') {
        mb.push(); mb.translate(0, -0.05, 0.08); mb.rotateX(Math.PI / 2 - 0.2); mb.cylinder(0, 0, 0, 0.045, 0.1, 8, 'plastic_white', { color: base, rTop: 0.012 }); mb.pop();
        mb.sphere(0, -0.055, 0.18, 0.012, 5, 3, 'plastic_black', { color: 0x1a1a1a });
        for (const ex of [-0.065, 0.065]) { mb.cylinder(ex, 0.1, 0.0, 0.04, 0.11, 4, 'plastic_white', { color: base, rTop: 0.004 }); mb.cylinder(ex, 0.11, 0.012, 0.022, 0.08, 4, 'plastic_red', { color: 0xd83a2a, rTop: 0.003 }); }
        for (const ex of [-0.045, 0.045]) mb.box(ex, 0.02, 0.105, 0.04, 0.008, 0.004, 'plastic_red', { color: 0xd83a2a, bevel: false });
        mb.box(0, 0.06, 0.104, 0.02, 0.03, 0.004, 'metal_brass', { color: 0xe8b830, bevel: false });
      } else if (kind === 'oni') {
        for (const ex of [-0.06, 0.06]) { mb.push(); mb.translate(ex, 0.1, 0.02); mb.rotateZ(-ex * 4); mb.cylinder(0, 0, 0, 0.022, 0.08, 6, 'porcelain', { color: 0xf0e8c8, rTop: 0.003 }); mb.pop(); }
        mb.box(0, -0.06, 0.1, 0.09, 0.025, 0.006, 'plastic_white', { color: 0xf4f4ec, bevel: false });
        for (const ex of [-0.04, 0.04]) mb.box(ex, -0.075, 0.104, 0.012, 0.02, 0.004, 'plastic_white', { color: 0xf4f4ec, bevel: false });
        for (const ex of [-0.04, 0.04]) mb.box(ex, 0.03, 0.105, 0.035, 0.012, 0.004, 'plastic_black', { color: 0xf0d040, bevel: false });
      } else {
        for (const ex of [-0.07, 0.07]) mb.cylinder(ex, 0.08, 0.0, 0.035, 0.07, 3, 'plastic_white', { color: base, rTop: 0.004 });
        for (const ex of [-0.08, 0.08]) for (let j = 0; j < 3; j++) mb.box(ex, -0.03 + j * 0.015, 0.1, 0.06, 0.003, 0.003, 'plastic_black', { color: 0x2a2a2a, bevel: false });
        mb.sphere(0, -0.02, 0.11, 0.012, 5, 3, 'plastic_red', { color: 0xe86a8a });
      }
      mb.pop();
    }
  },
});
defObj({
  key: 'jp_hanging_snacks', name: 'Hanging Snacks', w: 1, d: 1, height: 2.3, block: 'none', onWall: true, sound: 'plastic', variant: STATE_V, dynamic: true,
  tags: [...T, 'food', 'snack'],
  desc: 'Strips of snacks on clips hanging from a nail: dried squid, sour gummies, fortune candy, each one ten yen.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (let k = 0; k < 3; k++) {
      const x = -0.3 + k * 0.3;
      rod(mb, x, 2.25, -0.45, x, 2.25, -0.42, 0.005, 3, 'metal_dark');
      for (let j = 0; j < 5; j++) mb.box(x, 2.18 - j * 0.16, -0.42, 0.1, 0.14, 0.012, 'jp_snacks', { color: mixHex(PACK[(j + k + v) % PACK.length], 0xffffff, 0.3), uvOffset: [j * 0.19 + k * 0.4, 0], sway: 0.3 });
    }
  },
});
defObj({
  key: 'jp_kanban', name: 'Shop Board', w: 1, d: 1, height: 3.3, block: 'none', onWall: true, sound: 'wood',
  tags: [...T, 'sign'],
  desc: 'The shop\'s signboard over the door, painted in pictures: a bottle, a sweet, a pinwheel, a capsule. The paint is fresh. The wood under it is very old.',
  model: (mb) => {
    // the carved signboard over the door: a thick keyaki plank with the painted face, a lacquered frame,
    // a little tiled hood over it, iron brackets, and two hooks with a paper lantern
    mb.box(0, 2.66, -0.43, 2.6, 0.62, 0.06, 'jp_kanban', { fit: { south: true } });
    for (const [y, h] of [[2.62, 0.05], [3.27, 0.05]] as const) mb.box(0, y, -0.4, 2.68, h, 0.09, 'jp_lacquer', { bevel: 0.01 });
    for (const x of [-1.32, 1.32]) mb.box(x, 2.62, -0.4, 0.05, 0.7, 0.09, 'jp_lacquer', { bevel: 0.01 });
    for (const x of [-1.32, 1.32]) for (const y of [2.645, 3.295]) mb.box(x, y - 0.02, -0.35, 0.07, 0.07, 0.01, 'metal_brass', { color: 0xc8a050, bevel: false });
    // the hood: a narrow tiled roof on rafters
    mb.push(); mb.translate(0, 3.32, -0.38); mb.rotateX(0.35);
    mb.box(0, 0, 0, 2.86, 0.04, 0.36, 'jp_kawara', { bevel: false });
    mb.box(0, 0.035, -0.02, 2.9, 0.07, 0.07, 'jp_kawara', { color: 0x9aa0a8 });
    mb.pop();
    for (let k = 0; k < 7; k++) mb.box(-1.26 + k * 0.42, 3.27, -0.3, 0.035, 0.035, 0.24, 'jp_cedar', { bevel: false });
    for (const x of [-1.1, 1.1]) { rod(mb, x, 2.6, -0.46, x, 2.6, -0.24, 0.012, 4, 'metal_dark'); rod(mb, x, 2.6, -0.24, x, 3.0, -0.46, 0.01, 4, 'metal_dark'); }
  },
});
defObj({
  key: 'jp_calendar', name: 'Wall Calendar', w: 1, d: 1, height: 1.9, block: 'none', onWall: true, sound: 'paper',
  tags: [...T, 'paper'],
  desc: 'A bank\'s calendar on a nail, a photograph of a mountain over the month. Every day is crossed off but one. The one is today.',
  model: (mb) => {
    // a bank's wall calendar on a nail: a stack of month leaves on a twin-wire spine, the top sheet's photo,
    // the corner of last month torn and curling, a pencil on a string
    mb.cylinder(0, 1.78, -0.47, 0.007, 0.03, 5, 'metal_dark');
    rod(mb, 0, 1.79, -0.455, -0.06, 1.74, -0.46, 0.002, 3, 'plastic_white', { color: 0xc8b890 }); rod(mb, 0, 1.79, -0.455, 0.06, 1.74, -0.46, 0.002, 3, 'plastic_white', { color: 0xc8b890 });
    mb.box(0, 0.98, -0.478, 0.36, 0.76, 0.008, 'paper', { color: 0xe8e0cc, bevel: false });
    for (let k = 0; k < 4; k++) mb.box(0, 0.99 + k * 0.002, -0.472 + k * 0.002, 0.34, 0.74 - k * 0.004, 0.002, 'paper', { color: k % 2 ? 0xf4f0e4 : 0xe8e4d4, bevel: false });
    mb.box(0, 1.0, -0.462, 0.34, 0.72, 0.002, 'jp_calendar', { fit: true, bevel: false });
    for (let k = 0; k < 9; k++) mb.cylinderX(-0.16 + k * 0.04, 1.72, -0.462, 0.008, 0.02, 6, 'metal_brushed');
    mb.box(0, 1.73, -0.468, 0.36, 0.035, 0.012, 'paper', { color: 0x2a4a7a, bevel: false });
    mb.push(); mb.translate(0.12, 1.71, -0.46); mb.rotateZ(-0.2); mb.rotateX(-0.5); mb.box(0, -0.12, 0, 0.1, 0.12, 0.002, 'paper', { color: 0xf0e8d8, bevel: false }); mb.pop();
    rod(mb, -0.17, 1.7, -0.46, -0.21, 1.25, -0.455, 0.0015, 3, 'plastic_white', { color: 0xe8e0c8 });
    mb.push(); mb.translate(-0.21, 1.2, -0.452); mb.rotateZ(0.15); mb.cylinder(0, 0, 0, 0.006, 0.12, 6, 'plastic_yellow', { color: 0xe8b830 }); mb.cylinder(0, -0.02, 0, 0.006, 0.02, 6, 'wood_light', { rTop: 0.001 }); mb.pop();
  },
});
defObj({
  key: 'jp_veg_crates', name: 'Vegetable Crates', w: 1, d: 1, height: 0.8, block: 'table', sound: 'wood', variant: STATE_V,
  tags: [...T, 'food', 'produce'], container: { capacity: 8, kind: 'crate', loot: 'jp_veg' },
  desc: 'Wooden crates out front on a stand: daikon with the earth still on, cucumbers, a cabbage, persimmons, a basket of mikan. An honesty box. A note on it is a drawing of a coin.',
  model: (mb, s) => {
    const v = s.v ?? 0;
    for (const x of [-0.25, 0.25]) mb.box(x, 0, 0, 0.42, 0.45, 0.6, 'wood_crate', { color: 0xc8a070 });
    mb.box(0, 0.45, 0, 0.9, 0.02, 0.62, 'wood_light');
    for (let k = 0; k < 3; k++) { mb.push(); mb.translate(-0.25, 0.48, -0.15 + k * 0.14); mb.rotateZ(0.08 * k); mb.cylinderX(-0.18, 0, 0, 0.04, 0.36, 8, 'plastic_white', { color: 0xf4f0e8 }); mb.cylinderX(0.18, 0, 0, 0.03, 0.12, 6, 'leaves', { color: 0x5a8a3a }); mb.pop(); }
    for (let k = 0; k < 7; k++) mb.sphere(0.15 + (k % 3) * 0.1, 0.52 + Math.floor(k / 3) * 0.04, -0.15 + (k % 2) * 0.12 + Math.floor(k / 3) * 0.1, 0.045, 7, 5, 'plastic_yellow', { color: (k + v) % 3 ? 0xf08a1a : 0xe8601a });
    rockBlob(mb, 0.3, 0.47, 0.18, 0.11, 0.18, 0.11, 38500, 'leaves', 7, 4, { color: 0xa8d07a });
    mb.box(0.32, 0.47, -0.22, 0.12, 0.12, 0.1, 'wood_dark', { color: 0x6a4028 });
    mb.box(0.32, 0.585, -0.22, 0.04, 0.005, 0.01, 'q_void');
  },
});
// ================================================================ the back room
defObj({
  key: 'jp_kotatsu', name: 'Kotatsu', w: 1, d: 1, height: 0.55, block: 'table', sound: 'fabric', surface: 0.42, sit: true, flammable: 0.6,
  tags: [...T, 'table', 'warm'],
  light: { color: 0xff7a3a, intensity: 0.25, radius: 1.4, y: 0.15, kind: 'lamp', power: true },
  desc: 'A low table with a heater under it and a thick quilt over the frame, a basket of mikan on top and a teapot. Somebody has their legs under it. You cannot see whose; the quilt is lumped on the far side.',
  model: (mb) => {
    mb.box(0, 0, 0, 1.15, 0.36, 1.15, 'jp_quilt', { uvScale: 1 });
    for (const [x, z] of [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]] as const) mb.box(x, 0, z, Math.abs(x) ? 0.08 : 1.2, 0.18, Math.abs(z) ? 0.08 : 1.2, 'jp_quilt', { color: 0xc89a7a });
    mb.box(0, 0.36, 0, 0.95, 0.05, 0.95, 'wood_light', { color: 0xc8905a });
    mb.cylinder(0.15, 0.41, 0.05, 0.13, 0.05, 10, 'straw');
    for (let k = 0; k < 5; k++) mb.sphere(0.12 + (k % 3) * 0.05, 0.47 + Math.floor(k / 3) * 0.04, 0.02 + (k % 2) * 0.06, 0.04, 7, 5, 'plastic_yellow', { color: 0xf09a1a });
    mb.sphere(-0.22, 0.47, -0.15, 0.07, 9, 6, 'porcelain', { color: 0x3a5a4a, sy: 0.8 }); rod(mb, -0.15, 0.48, -0.15, -0.08, 0.53, -0.15, 0.012, 5, 'porcelain', { color: 0x3a5a4a });
    mb.cylinder(-0.05, 0.41, -0.25, 0.035, 0.07, 8, 'porcelain', { color: 0xe8e0d0 });
    // the lump under the quilt on the far side
    rockBlob(mb, -0.05, 0.3, -0.62, 0.35, 0.22, 0.18, 38600, 'jp_quilt', 7, 4);
  },
});
defObj({
  key: 'jp_showa_tv', name: 'Old Television', w: 1, d: 1, height: 1.1, block: 'low', sound: 'plastic', hum: 'tv',
  tags: [...T, 'electronics'],
  light: { color: 0xa8c8ff, intensity: 0.55, radius: 3.0, y: 0.8, kind: 'screen', flicker: 0.25, power: false },
  desc: 'A wooden-cased television on splayed legs, two dials and a pair of rabbit ears. It is on. It is showing this room, from the corner where it stands, and there is a figure sitting at the kotatsu.',
  model: (mb) => {
    for (const [x, z] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]] as const) rod(mb, x * 0.8, 0.35, z * 0.8, x, 0, z, 0.015, 4, 'wood_dark');
    mb.box(0, 0.35, 0, 0.72, 0.58, 0.52, 'wood_dark', { color: 0x8a5a34 });
    mb.box(-0.08, 0.41, 0.265, 0.46, 0.44, 0.02, 'jp_tv', { fit: true, emissive: 0.9 });
    mb.box(0.27, 0.42, 0.265, 0.14, 0.44, 0.02, 'metal_brushed', { color: 0xb8a888 });
    for (const y of [0.72, 0.58]) mb.cylinderZ(0.27, y, 0.27, 0.035, 0.03, 8, 'plastic_black');
    rod(mb, 0, 0.93, 0, -0.25, 1.35, -0.05, 0.005, 3, 'metal_brushed'); rod(mb, 0, 0.93, 0, 0.22, 1.32, -0.1, 0.005, 3, 'metal_brushed');
    mb.box(0, 0.93, 0, 0.5, 0.01, 0.3, 'fabric_floral', { color: 0xf0e0d0 });
  },
});
defObj({
  key: 'jp_senpuki', name: 'Electric Fan', w: 1, d: 1, height: 1.2, block: 'low', sound: 'plastic', movable: 5,
  tags: [...T, 'electronics'],
  desc: 'A pale-green electric fan on a stand, its cage turned to the kotatsu. It is oscillating. It is not plugged in.',
  model: (mb) => {
    // a pale-green Showa fan: round weighted base with piano-key speed buttons and a timer dial, a telescoping
    // stem with a clamp collar, the motor housing with cooling louvres and the oscillation knob, the wire
    // guard with its spiral front and badge, three translucent blades, and the cord trailing off unplugged
    const G = 0xb8d8c0, G2 = 0x98b8a0;
    mb.cylinder(0, 0, 0, 0.2, 0.04, 16, 'plastic_white', { color: G2, rTop: 0.19 });
    mb.cylinder(0, 0.04, 0, 0.17, 0.035, 16, 'plastic_white', { color: G, rTop: 0.12 });
    for (let k = 0; k < 4; k++) { mb.push(); mb.translate(-0.08 + k * 0.045, 0.06, 0.12); mb.rotateX(-0.5); mb.box(0, 0, 0, 0.036, 0.016, 0.05, 'plastic_white', { color: k === 1 ? 0xe86a4a : 0xf4f4ec, bevel: 0.004 }); mb.pop(); }
    mb.cylinderZ(0.11, 0.07, 0.07, 0.025, 0.02, 10, 'plastic_white', { color: 0xf4f4ec });
    mb.cylinder(0, 0.07, 0, 0.032, 0.42, 8, 'plastic_white', { color: G });
    mb.cylinder(0, 0.49, 0, 0.04, 0.04, 10, 'metal_brushed', { color: 0xd8dcd8 });
    mb.cylinder(0, 0.53, 0, 0.02, 0.3, 8, 'metal_brushed');
    mb.cylinder(0, 0.82, 0, 0.035, 0.04, 8, 'plastic_white', { color: G });
    // the motor housing
    mb.push(); mb.translate(0, 0.92, -0.02); mb.rotateX(-0.12);
    mb.cylinderZ(0, 0, -0.04, 0.075, 0.18, 12, 'plastic_white', { color: G });
    mb.sphere(0, 0, -0.13, 0.075, 10, 6, 'plastic_white', { color: G, sy: 1 });
    for (let k = 0; k < 4; k++) mb.box(0, 0.055 + k * 0.0, -0.08 + k * 0.03, 0.09, 0.022, 0.012, 'plastic_black', { color: 0x4a5a4e, bevel: false });
    mb.cylinder(0, 0.07, -0.12, 0.012, 0.05, 6, 'plastic_white', { color: 0xf4f4ec });
    mb.sphere(0, 0.125, -0.12, 0.018, 6, 4, 'plastic_white', { color: 0xf4f4ec });
    mb.cylinderZ(0, 0, 0.07, 0.03, 0.06, 8, 'metal_brushed');
    // the guard: rear cage, front spiral, rim, badge
    mb.translate(0, 0, 0.12);
    mb.push(); mb.rotateX(Math.PI / 2);
    torus(mb, 0, 0, 0, 0.21, 0.009, 20, 3, 'metal_brushed', { color: 0xe8ece8 });
    torus(mb, 0, -0.04, 0, 0.2, 0.004, 20, 3, 'metal_brushed');
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; rod(mb, Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21, Math.cos(a) * 0.05, 0.07, Math.sin(a) * 0.05, 0.0025, 3, 'metal_brushed'); rod(mb, Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21, Math.cos(a) * 0.06, -0.08, Math.sin(a) * 0.06, 0.0025, 3, 'metal_brushed'); }
    for (let r = 0.07; r < 0.2; r += 0.045) torus(mb, 0, 0.07 - r * 0.25, 0, r, 0.003, 16, 3, 'metal_brushed');
    mb.cylinder(0, 0.07, 0, 0.045, 0.012, 12, 'plastic_white', { color: 0xe86a4a });
    mb.cylinder(0, 0.081, 0, 0.03, 0.002, 10, 'plastic_white', { color: 0xf8f4e8, emissive: 0.1 });
    // three blades on the hub
    mb.cylinder(0, -0.04, 0, 0.035, 0.04, 10, 'plastic_white', { color: G });
    for (let k = 0; k < 3; k++) { mb.push(); mb.rotateY(k * Math.PI * 2 / 3); mb.rotateX(0.35); mb.box(0.1, -0.025, 0, 0.15, 0.004, 0.09, 'glass', { color: 0x9ad0e8, bevel: false }); mb.pop(); }
    mb.pop();
    mb.pop();
    // the cord across the floor, its plug lying loose
    rod(mb, 0, 0.03, -0.18, 0.12, 0.008, -0.38, 0.006, 3, 'plastic_black', { color: 0x3a3a3a });
    rod(mb, 0.12, 0.008, -0.38, 0.36, 0.008, -0.42, 0.006, 3, 'plastic_black', { color: 0x3a3a3a });
    mb.box(0.39, 0, -0.42, 0.04, 0.025, 0.03, 'plastic_white', { color: 0xf0ece0 });
    for (const dz of [-0.007, 0.007]) mb.box(0.42, 0.01, -0.42 + dz, 0.025, 0.004, 0.004, 'metal_brushed', { bevel: false });
  },
});
defObj({
  key: 'jp_pink_phone', name: 'Pink Telephone', w: 1, d: 1, height: 1.05, block: 'table', sound: 'plastic', surface: 0.8,
  tags: [...T, 'electronics', 'phone'],
  desc: 'A pink coin telephone on a doily on a little cabinet, the kind a shop kept for customers. Ten yen a call. It rings, sometimes. If you answer it, the voice knows where you are standing.',
  model: (mb) => {
    // the pink coin telephone on a crocheted doily on a little cabinet: a tall rounded body with the coin slot
    // and return cup, the rotary dial with finger holes, the handset in its cradle on a coiled cord
    const P = 0xf0a0b8, P2 = 0xf8b8c8;
    mb.box(0, 0, 0, 0.6, 0.78, 0.42, 'wood_dark', { color: 0x7a4a2a, bevel: 0.015 });
    mb.box(0, 0.36, 0.212, 0.52, 0.004, 0.004, 'q_void', { color: 0x2a1a10, bevel: false });
    for (const x of [-0.14, 0.14]) { mb.box(x, 0.12, 0.212, 0.24, 0.2, 0.005, 'wood_dark', { color: 0x8a5a34, bevel: false }); mb.cylinderZ(x + (x > 0 ? -0.08 : 0.08), 0.22, 0.22, 0.012, 0.015, 6, 'metal_brass', { color: 0xc8a050 }); }
    mb.cylinder(0, 0.78, 0, 0.27, 0.006, 20, 'fabric_floral', { color: 0xfff8f0 });
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; mb.cylinder(Math.cos(a) * 0.27, 0.778, Math.sin(a) * 0.27 * 0.8, 0.02, 0.006, 6, 'fabric_floral', { color: 0xfff8f0 }); }
    mb.box(0, 0.786, 0, 0.26, 0.2, 0.22, 'plastic_red', { color: P, bevel: 0.03 });
    mb.box(0, 0.986, -0.02, 0.24, 0.08, 0.16, 'plastic_red', { color: P2, bevel: 0.03 });
    mb.box(0, 0.94, -0.115, 0.06, 0.004, 0.02, 'q_void', { color: 0x1a1a1a, bevel: false });
    mb.box(0.08, 0.83, 0.112, 0.06, 0.04, 0.02, 'q_void', { color: 0x2a1a1e });
    // the rotary dial: a clear finger wheel over the number ring, a finger stop
    mb.push(); mb.translate(-0.02, 0.88, 0.112); mb.rotateX(Math.PI / 2 - 0.35);
    mb.cylinder(0, 0, 0, 0.068, 0.012, 16, 'plastic_white', { color: 0xf8f4e8 });
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 1.6 + 0.5; mb.cylinder(Math.cos(a) * 0.048, 0.012, Math.sin(a) * 0.048, 0.011, 0.003, 6, 'q_void', { color: 0x9a6a78 }); }
    mb.cylinder(0, 0.012, 0, 0.022, 0.004, 10, 'plastic_red', { color: 0xe8607a });
    mb.pop();
    // the handset in its cradle, and its coiled cord
    for (const x of [-0.1, 0.1]) mb.box(x, 1.06, -0.02, 0.04, 0.03, 0.06, 'plastic_red', { color: P });
    mb.push(); mb.translate(0, 1.1, -0.02);
    mb.cylinderX(0, 0, 0, 0.02, 0.18, 8, 'plastic_red', { color: P });
    for (const x of [-0.11, 0.11]) { mb.sphere(x, -0.012, 0, 0.034, 8, 5, 'plastic_red', { color: P, sy: 0.75 }); mb.cylinder(x, -0.045, 0, 0.026, 0.004, 8, 'plastic_red', { color: 0xd88098 }); }
    mb.pop();
    for (let k = 0; k < 9; k++) { const t = k / 9; torus(mb, 0.14 + t * 0.06, 0.95 - t * 0.12 + Math.sin(t * 6) * 0.01, 0.06 + t * 0.06, 0.014, 0.004, 6, 3, 'plastic_red', { color: P }); }
  },
});
defObj({
  key: 'jp_tansu', name: 'Step Chest', w: 1, d: 1, height: 1.6, block: 'solid', sound: 'wood', surface: 1.0,
  tags: [...T, 'storage'], container: { capacity: 14, kind: 'drawer', loot: 'jp_house' },
  desc: 'A staircase chest of dark wood and black iron fittings, drawers in every step, a rice cooker and a thermos on the lower landing, photographs on the upper. The photographs are of this shop. In all of them, the door is open and somebody is walking in.',
  model: (mb) => {
    // a kaidan-dansu of dark keyaki: the two stepped carcasses, drawers and a sliding cupboard, black iron
    // corner plates, lock plates and drop-ring pulls, then the rice cooker, the thermos and the photographs
    const D = 0x5a3420, F = 0x7a4a2a;
    mb.box(-0.25, 0, -0.05, 0.5, 1.55, 0.5, 'wood_dark', { color: D, bevel: 0.012 });
    mb.box(0.25, 0, -0.05, 0.5, 0.95, 0.5, 'wood_dark', { color: D, bevel: 0.012 });
    const drawer = (x: number, y: number, w: number, h: number) => {
      mb.box(x, y, 0.205, w, h, 0.012, 'wood_light', { color: F, bevel: 0.004 });
      mb.box(x, y + h / 2 - 0.04, 0.214, 0.09, 0.08, 0.004, 'metal_dark', { color: 0x1a1a1a, bevel: false });
      mb.box(x, y + h / 2 - 0.01, 0.217, 0.012, 0.022, 0.003, 'q_void', { color: 0x0a0a0a, bevel: false });
      torus(mb, x, y + h / 2 - 0.06, 0.222, 0.026, 0.004, 10, 3, 'metal_dark', { color: 0x1a1a1a });
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) mb.box(x + sx * (w / 2 - 0.025), y + h / 2 + sy * (h / 2 - 0.025), 0.213, 0.04, 0.04, 0.003, 'metal_dark', { color: 0x1e1e1e, bevel: false });
    };
    drawer(0.25, 0.06, 0.44, 0.38); drawer(0.25, 0.5, 0.44, 0.38);
    drawer(-0.25, 0.06, 0.44, 0.3); drawer(-0.25, 0.42, 0.44, 0.3); drawer(-0.25, 0.78, 0.44, 0.3);
    // the sliding doors of the top cupboard
    for (const x of [-0.36, -0.14]) { mb.box(x, 1.14, 0.205, 0.22, 0.36, 0.012, 'wood_light', { color: 0x6a3e22, bevel: 0.004 }); mb.box(x + (x < -0.2 ? 0.07 : -0.07), 1.3, 0.213, 0.02, 0.05, 0.004, 'q_void', { color: 0x1a1a1a, bevel: false }); }
    for (const [x, y, w] of [[-0.25, 1.55, 0.5], [0.25, 0.95, 0.5]] as const) for (const sx of [-1, 1]) mb.box(x + sx * (w / 2 - 0.03), y - 0.06, 0.2, 0.06, 0.06, 0.012, 'metal_dark', { color: 0x1a1a1a, bevel: false });
    // the rice cooker and thermos, the photographs leaning on the top
    mb.cylinder(0.22, 0.95, -0.05, 0.13, 0.17, 14, 'plastic_white', { color: 0xf0ece0 });
    mb.sphere(0.22, 1.12, -0.05, 0.13, 14, 4, 'plastic_white', { color: 0xf0ece0, sy: 0.35 });
    mb.box(0.22, 1.13, -0.05, 0.12, 0.03, 0.03, 'plastic_white', { color: 0xc8c4b8 });
    mb.box(0.22, 1.02, 0.08, 0.1, 0.05, 0.01, 'plastic_red', { color: 0xe8701a, emissive: 0.4 });
    for (const x of [0.12, 0.32]) mb.box(x, 1.02, 0.07, 0.03, 0.02, 0.02, 'plastic_white', { color: 0xe8e4d8 });
    mb.cylinder(0.42, 0.95, 0.05, 0.05, 0.25, 10, 'metal_brushed', { color: 0xd8a0a0 });
    mb.cylinder(0.42, 1.2, 0.05, 0.04, 0.04, 10, 'plastic_white', { color: 0xf0ece0 });
    for (let k = 0; k < 3; k++) { mb.push(); mb.translate(-0.4 + k * 0.15, 1.55, 0.0); mb.rotateX(-0.2); mb.box(0, 0, 0, 0.13, 0.16, 0.012, 'wood_dark', { color: 0x3a2a1a }); mb.box(0, 0.015, 0.007, 0.1, 0.13, 0.002, 'jp_poster', { fit: true, color: 0xd8c8b0, bevel: false }); mb.pop(); }
  },
});
defObj({
  key: 'jp_butsudan', name: 'Family Altar', w: 1, d: 1, height: 1.6, block: 'solid', sound: 'wood', surface: 0.7,
  tags: [...T, 'shrine', 'ritual'], interact: ['jp_offer'],
  container: { capacity: 4, kind: 'cabinet', loot: 'jp_altar' },
  light: { color: 0xffb060, intensity: 0.6, radius: 2.6, y: 0.9, kind: 'fire', flicker: 0.2, power: false },
  desc: 'A black-lacquered family altar with gilt doors open, candles lit, a bowl of rice, an orange, incense smoking. The photographs of the dead are turned face down. Ring the bowl-bell before you take anything.',
  model: (mb) => {
    // a black-lacquered family altar: a carved gilt canopy, gilt doors open on hinges, three stepped shelves
    // inside, the Buddha's niche at the top, candles, the rice and the fruit, the bowl-bell on its cushion,
    // the incense burner with ash and a smoking stick, the memorial tablets, the face-down photographs
    mb.box(0, 0, 0, 0.8, 1.55, 0.5, 'jp_lacquer', { bevel: 0.015 });
    mb.box(0, 1.5, 0.02, 0.86, 0.06, 0.52, 'jp_lacquer', { bevel: 0.01 });
    mb.box(0, 0.7, 0.05, 0.66, 0.78, 0.42, 'metal_brass', { color: 0xd8b048, emissive: 0.15 });
    // the gilt canopy fretwork
    for (let k = 0; k < 7; k++) mb.box(-0.27 + k * 0.09, 1.4, 0.24, 0.07, 0.07, 0.02, 'metal_brass', { color: k % 2 ? 0xe8c058 : 0xc89a3a, emissive: 0.2 });
    mb.box(0, 1.36, 0.25, 0.66, 0.02, 0.02, 'metal_brass', { color: 0xc89a3a, emissive: 0.15 });
    for (const x of [-0.31, 0.31]) mb.box(x, 0.7, 0.25, 0.04, 0.72, 0.03, 'metal_brass', { color: 0xc89a3a, emissive: 0.15 });
    // the doors: lacquer outside, gilt lattice inside, hinge pins
    for (const x of [-0.38, 0.38]) {
      mb.push(); mb.translate(x, 0.7, 0.25); mb.rotateY(x > 0 ? -1.1 : 1.1);
      const sx = x > 0 ? 0.16 : -0.16;
      mb.box(sx, 0, 0, 0.32, 0.78, 0.02, 'jp_lacquer');
      mb.box(sx, 0.03, 0.012, 0.28, 0.72, 0.004, 'metal_brass', { color: 0xc89a3a, emissive: 0.15, bevel: false });
      for (let k = 0; k < 4; k++) mb.box(sx, 0.1 + k * 0.17, 0.016, 0.26, 0.012, 0.004, 'jp_lacquer', { bevel: false });
      for (const y of [0.1, 0.65]) mb.cylinder(0, y, 0, 0.012, 0.04, 6, 'metal_brass', { color: 0xe8c058 });
      mb.pop();
    }
    // the niche and the stepped shelves inside
    mb.box(0, 1.08, 0.0, 0.3, 0.32, 0.2, 'metal_brass', { color: 0xa87a2a, emissive: 0.1 });
    mb.sphere(0, 1.2, 0.08, 0.05, 8, 6, 'metal_brass', { color: 0xf0d070, emissive: 0.3, sy: 1.3 });
    mb.cylinder(0, 1.08, 0.08, 0.06, 0.04, 10, 'metal_brass', { color: 0xd8a040 });
    for (const [y, z] of [[0.68, 0.22], [0.88, 0.14], [1.0, 0.08]] as const) mb.box(0, y, z, 0.62, 0.03, 0.12, 'jp_lacquer');
    for (const x of [-0.1, 0.0, 0.1]) { mb.box(x, 0.91, 0.12, 0.05, 0.16, 0.015, 'jp_lacquer'); mb.box(x, 1.07, 0.12, 0.06, 0.02, 0.02, 'metal_brass', { color: 0xd8a848 }); }
    for (const x of [-0.24, 0.24]) { mb.cylinder(x, 0.71, 0.24, 0.025, 0.03, 8, 'metal_brass', { color: 0xc8a040 }); mb.cylinder(x, 0.74, 0.24, 0.013, 0.12, 6, 'plastic_white', { color: 0xf4f0e4 }); mb.sphere(x, 0.885, 0.24, 0.013, 5, 4, 'plastic_yellow', { color: 0xffd080, emissive: 1.0, sy: 1.6 }); }
    mb.cylinder(-0.08, 0.71, 0.24, 0.045, 0.045, 10, 'porcelain', { color: 0xe8e0d0, rTop: 0.035 });
    mb.sphere(-0.08, 0.765, 0.24, 0.04, 8, 5, 'porcelain', { color: 0xffffff, sy: 0.8 });
    mb.sphere(0.09, 0.74, 0.2, 0.035, 8, 5, 'plastic_yellow', { color: 0xf09a1a });
    mb.box(0.09, 0.776, 0.2, 0.012, 0.006, 0.012, 'jp_leaf_persim', { color: 0x4a6a2a, bevel: false });
    mb.cylinder(0.0, 0.71, 0.28, 0.04, 0.04, 10, 'metal_brass', { color: 0xa8803a });
    mb.cylinder(0.0, 0.75, 0.28, 0.035, 0.004, 10, 'jp_salt', { color: 0xb8b0a0 });
    rod(mb, 0.01, 0.75, 0.28, 0.02, 0.92, 0.27, 0.0025, 3, 'plastic_white', { color: 0x6a4a2a });
    mb.sphere(0.02, 0.92, 0.27, 0.004, 3, 2, 'plastic_red', { color: 0xff6020, emissive: 1.0 });
    // the bowl-bell on its cushion on the ledge, the striker beside it
    mb.box(0.22, 0.68, 0.36, 0.14, 0.03, 0.14, 'fabric_red', { color: 0xa81e1a, bevel: 0.01 });
    mb.cylinder(0.22, 0.71, 0.36, 0.045, 0.05, 12, 'metal_brass', { color: 0xc8a040, rTop: 0.055 });
    mb.cylinder(0.22, 0.755, 0.36, 0.045, 0.005, 12, 'q_void', { color: 0x3a2a10 });
    rod(mb, 0.1, 0.7, 0.4, 0.16, 0.7, 0.44, 0.006, 4, 'wood_light');
    mb.box(0, 0.62, 0.3, 0.7, 0.06, 0.12, 'jp_lacquer');
    for (const x of [-0.15, 0.15]) { mb.box(x, 1.1, 0.12, 0.1, 0.012, 0.13, 'wood_dark', { color: 0x2a1a10, bevel: false }); }
    // the drawers below
    for (const y of [0.1, 0.35]) { mb.box(0, y, 0.252, 0.7, 0.2, 0.006, 'jp_lacquer', { color: 0x2a1a14, bevel: false }); mb.box(0, y + 0.08, 0.258, 0.08, 0.025, 0.01, 'metal_brass', { color: 0xc8a040 }); }
  },
});
defObj({
  key: 'jp_kitchen_shelf', name: 'Kitchen Shelf', w: 1, d: 1, height: 1.8, block: 'solid', sound: 'wood',
  tags: [...T, 'storage', 'kitchen'], container: { capacity: 10, kind: 'shelf', loot: 'jp_kitchen' },
  desc: 'An open shelf of a family\'s kitchen things: tins of tea, a radio, rice bowls, a big bag of rice, chopsticks in a cup, a jar of pickled plums older than you.',
  model: (mb) => {
    for (const x of [-0.46, 0.46]) mb.box(x, 0, 0, 0.04, 1.75, 0.42, 'wood_light', { color: 0x9a7048 });
    for (let k = 0; k < 4; k++) mb.box(0, 0.05 + k * 0.45, 0, 0.92, 0.025, 0.42, 'wood_light', { color: 0xa87848 });
    mb.box(-0.15, 0.08, 0, 0.5, 0.36, 0.3, 'fabric_brown', { color: 0xe8e0c8 });
    for (let k = 0; k < 3; k++) mb.cylinder(-0.3 + k * 0.16, 0.53, 0.02, 0.06, 0.15, 10, 'metal_brushed', { color: [0x3a6a4a, 0xc83a2a, 0x2a3a6a][k] });
    mb.box(0.25, 0.53, 0.0, 0.3, 0.18, 0.14, 'wood_dark', { color: 0x6a4028 }); mb.cylinderZ(0.32, 0.62, 0.075, 0.04, 0.01, 10, 'metal_brushed');
    for (let k = 0; k < 4; k++) mb.cylinder(-0.3 + k * 0.12, 0.98, 0.05, 0.06, 0.06, 10, 'porcelain', { color: 0xf4f0e8, rTop: 0.07 });
    mb.cylinder(0.25, 0.98, 0.05, 0.11, 0.22, 10, 'glass', { color: 0xd8b0a0 }); mb.cylinder(0.25, 1.2, 0.05, 0.08, 0.03, 10, 'plastic_red', { color: 0xc83a2a });
    mb.cylinder(-0.2, 1.43, 0.05, 0.04, 0.12, 8, 'porcelain', { color: 0x3a5a7a }); for (let k = 0; k < 4; k++) rod(mb, -0.21 + k * 0.01, 1.5, 0.05, -0.24 + k * 0.02, 1.68, 0.05, 0.004, 3, 'wood_light');
  },
});
defObj({
  key: 'jp_zabuton', name: 'Floor Cushion', w: 1, d: 1, height: 0.12, block: 'none', sit: true, sound: 'fabric', movable: 1, variant: STATE_V,
  tags: [...T, 'seat'],
  desc: 'A flat square cushion on the tatami, the dent of a body still in it.',
  model: (mb, s) => {
    const c = [0xc86a4a, 0x6a8ac8, 0x8ab06a][(s.v ?? 0) % 3], v = s.v ?? 0;
    // a plump square cushion sewn of one cloth: puffed up in the middle, soft square corners, a piped seam all round
    // its edge, the tufted centre stitch with its little tassel, a tassel at each corner, and pressed into it the
    // dent of a body that got up not long ago
    mb.push(); mb.rotateY(v * 0.4 - 0.2);
    const W = 0.56, H = 0.1, f = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.3);
    sculpt(mb, 18, 14, (p) => {
      const ux = f(p.x), uz = f(p.z), uy = p.y, edge = Math.max(Math.abs(ux), Math.abs(uz));
      const puff = (1 - edge ** 4) * (uy > 0 ? 1 : 0.35);
      const dent = uy > 0 ? 0.035 * Math.exp(-(((ux - 0.12) / 0.55) ** 2 + ((uz + 0.06) / 0.45) ** 2) * 2.2) : 0;
      p.set(ux * W / 2, H * 0.5 + uy * H * 0.5 * (0.35 + puff * 0.65) - dent, uz * W / 2);
    }, 'jp_quilt', { color: c });
    const pip: V3[] = [];
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = Math.min(1 / Math.abs(ca || 1e-6), 1 / Math.abs(sa || 1e-6)), sq = Math.pow(k, 0.86); pip.push([ca * sq * W * 0.5, H * 0.5, sa * sq * W * 0.5]); }
    tube(mb, pip, 0.008, 'fabric_grey', { color: mixHex(c, 0x000000, 0.35), closed: true, segs: 64, rs: 5 });
    // the centre tuft: a cross of thread pulling the cloth in, a small tassel on it
    const cy = H * 0.5 + H * 0.5 * 0.94 - 0.035 * Math.exp(-(((0 - 0.12) / 0.55) ** 2 + ((0.06) / 0.45) ** 2) * 2.2);
    for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2 + 0.785; tube(mb, [[-Math.cos(a) * 0.02, cy, -Math.sin(a) * 0.02], [Math.cos(a) * 0.02, cy, Math.sin(a) * 0.02]], 0.003, 'fabric_red', { rs: 3 }); }
    mb.sphere(0, cy + 0.004, 0, 0.012, 6, 4, 'fabric_red');
    lathe(mb, 0.02, cy - 0.01, 0.01, [[0.002, 0.012], [0.007, 0.006], [0.009, -0.01], [0.006, -0.014]], 6, 'fabric_red', { color: 0xc83a2a });
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
      const px = x * W * 0.5, pz = z * W * 0.5;
      mb.sphere(px, H * 0.5, pz, 0.012, 6, 4, 'fabric_red', { color: mixHex(c, 0x000000, 0.3) });
      lathe(mb, px * 1.06, 0, pz * 1.06, [[0.003, 0.048], [0.006, 0.04], [0.011, 0.012], [0.009, 0.002]], 6, 'fabric_red', { color: mixHex(c, 0x000000, 0.3) });
    }
    mb.pop();
  },
});
defObj({
  key: 'jp_shop_lamp', name: 'Pendant Lamp', w: 1, d: 1, height: 2.7, block: 'none', ceiling: true, sound: 'metal',
  tags: [...T, 'light'],
  light: { color: 0xffd8a0, intensity: 0.8, radius: 5.5, y: 2.1, kind: 'bulb', flicker: 0.03, power: false },
  desc: 'A bare bulb under an enamel shade on a cord, a pull string with a little bead on it.',
  model: (mb) => {
    rod(mb, 0, 2.7, 0, 0, 2.25, 0, 0.006, 3, 'plastic_black');
    mb.cylinder(0, 2.12, 0, 0.24, 0.12, 12, 'enamel', { rTop: 0.06, color: 0xf4f4f0, caps: false });
    mb.sphere(0, 2.1, 0, 0.055, 8, 6, 'glass', { emissive: 1.0, color: 0xfff0c8 });
    rod(mb, 0.05, 2.15, 0, 0.05, 1.75, 0, 0.002, 3, 'plastic_white'); mb.sphere(0.05, 1.74, 0, 0.012, 5, 3, 'plastic_red', { color: 0xd83a2a });
  },
});
