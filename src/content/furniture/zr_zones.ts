// World stream — ROUND 30 FURNITURE, THE ZONES: thirty-six pieces that dress the run zones by theme, each a real thing
// with the parts a real one has. The Halcyon (a brass luggage cart, a walnut writing desk, a velvet wingback, an
// umbrella stand, a console with a vase of lilies, a room-service trolley, a sand ashtray, a minibar); the station (a
// pretzel cart, a slatted bench on cast-iron legs, a ticket machine, a signal post, a newspaper rack, a platform
// clock); the lobby and the offices (a water cooler, a chrome planter, a bentwood coat stand, a photocopier, a lobby
// sofa, a trophy cabinet, pigeonholes); the pools (a lifeguard chair, a lounger, a towel cart, a float rack, a kiosk
// cooler, a tiled bench); the parking levels (a tyre stack, an oil drum, a pay station, cones and a barrier, an engine
// hoist); the mall (a food-court table, a fry station, a tiered fountain, a photo booth). Set down room by room, by
// theme, by src/world/gen/zrDecor.ts after a zone generates (installed here); the lab's pieces are ./zr_lab.ts.
import { defObj } from '../../world/objects';
import { installZoneDecor } from '../../world/gen/zrDecor';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { ph, mixHex } from '../../gfx/pixel';
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { caster, crtGlass } from './a_lib';

type MB = ModelBuilder;

addTextureModule(() => {
  const A = atlas();
  // green tooled leather for a desk top, a gold fillet round it
  A.add('zr_desk_leather', 24, 16, (pc) => {
    pc.wrap = false;
    pc.each((x, y) => pc.set(x, y, ph(x >> 1, y >> 1, 9301) < 0.25 ? 0x24482e : ph(x, y, 9302) < 0.08 ? 0x3a6a44 : 0x2e5636));
    pc.strokeRect(1, 1, 22, 14, 0xc8a048); pc.strokeRect(2, 2, 20, 12, 0x1e3a24);
  });
  // a deep red velvet, nap shading
  A.add('zr_velvet', 16, 16, (pc) => { pc.each((x, y) => { const v = Math.sin(x * 0.7 + y * 0.3) * 0.5 + 0.5; pc.set(x, y, v > 0.8 ? 0xa8283a : v > 0.4 ? 0x8a1e2e : 0x6a1624); if (ph(x, y, 9303) < 0.05) pc.set(x, y, 0xc84050); }); });
  // lily petals and a leaf
  A.add('zr_lily', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x === 3 || x === 4 ? (y < 3 ? 0xf8e0a0 : 0xfff8f4) : (x + y) % 5 === 0 ? 0xf0d8e0 : 0xfaf4f2)); pc.set(3, 1, 0xc86a2a); pc.set(4, 2, 0xc86a2a); });
  A.add('zr_leaf', 8, 16, (pc) => { pc.each((x, y) => pc.set(x, y, x === 3 || x === 4 ? 0x8ac86a : Math.abs(x - 3.5) * 3 > 8 - (y > 8 ? 16 - y : y) ? 0x2e6a2a : 0x3e8a36)); });
  // the ticket machine's lit screen: a route map in blue and the coin slot glyph
  A.add('zr_ticket_screen', 16, 12, (pc) => {
    pc.wrap = false; pc.fill(0x0e2a4a);
    for (let x = 1; x < 15; x++) pc.set(x, 4, 0xe8c030);
    for (let y = 2; y < 11; y++) pc.set(8, y, 0x3ac0e8);
    for (let x = 3; x < 13; x++) pc.set(x, 8, 0xe85a3a);
    for (const [x, y] of [[3, 4], [8, 4], [13, 4], [8, 8], [3, 8], [12, 8], [8, 2], [8, 10]]) pc.set(x, y, 0xffffff);
    crtGlass(pc, 0, 0, 16, 12, 0x081a2a, 0.3, false);
  });
  // a parking pay station's screen and keypad
  A.add('zr_pay_screen', 12, 8, (pc) => { pc.wrap = false; pc.fill(0x0a2a1a); pc.hline(1, 10, 2, 0x5ae88a); pc.hline(1, 6, 4, 0x3ab86a); pc.hline(1, 8, 6, 0x3ab86a); crtGlass(pc, 0, 0, 12, 8, 0x061a10, 0.3, false); });
  A.add('zr_keypad', 8, 10, (pc) => { pc.wrap = false; pc.fill(0x2a2e32); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) pc.rect(1 + c * 2, 1 + r * 2, 1, 1, r === 3 && c === 2 ? 0x3ad86a : 0xd8dce0); });
  // newspapers folded in a rack: mastheads and columns
  A.add('zr_news', 16, 12, (pc) => {
    pc.wrap = false; pc.fill(0xece6d6);
    pc.rect(1, 1, 14, 2, 0x1e1e22); for (let x = 2; x < 14; x += 2) pc.set(x, 1, 0xece6d6);
    for (let y = 4; y < 11; y++) for (let x = 1; x < 15; x++) if (x !== 5 && x !== 10 && (x + y * 3) % 7 !== 0) pc.set(x, y, y % 2 ? 0x8a8478 : 0xb8b2a4);
    pc.rect(6, 4, 4, 3, 0x6a7a8a);
  });
  // a platform clock face
  A.add('zr_clock_face', 16, 16, (pc) => {
    pc.wrap = false; pc.clear();
    pc.each((x, y) => { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); if (d < 8) pc.set(x, y, d > 7 ? 0x1e1e22 : 0xf8f4e8); });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; pc.set(Math.round(8 + Math.sin(a) * 5.8 - 0.5), Math.round(8 - Math.cos(a) * 5.8 - 0.5), 0x1e1e22); }
    pc.line(8, 8, 8, 3, 0x1e1e22); pc.line(8, 8, 11, 10, 0x1e1e22); pc.line(8, 8, 4, 7, 0xc8221e);
  });
  // a towel stripe, a lounger strap, a pool float
  A.add('zr_towel', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y === 2 || y === 5 ? 0x2a7ad8 : (x + y) % 3 === 0 ? 0xe8ecf0 : 0xf8fafc)); });
  A.add('zr_strap', 4, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x === 0 ? 0xffffff : x === 3 ? 0x1a6a9a : 0x2a8ac8)); });
  // tyre tread
  A.add('zr_tread', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (x + (y >> 1)) % 4 === 0 ? 0x101012 : ph(x, y, 9304) < 0.1 ? 0x3a3a3e : 0x232326)); });
  // hazard chevrons
  A.add('zr_chevron', 16, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ((x + y) >> 2) % 2 ? 0x1a1a1a : 0xf0c020)); });
  // a fountain's water: ripples
  A.add('zr_water', 16, 16, (pc) => { pc.each((x, y) => { const d = Math.hypot(x - 8, y - 8); pc.set(x, y, Math.round(d * 0.9) % 3 === 0 ? 0xb8f0f8 : ph(x, y, 9305) < 0.1 ? 0x6ad0e0 : 0x3aa8c8); }); });
  // a photo booth's curtain and its strip of four photos (blank frames, no faces drawn)
  A.add('zr_booth_curtain', 8, 16, (pc) => { pc.each((x, y) => pc.set(x, y, x % 3 === 0 ? 0x5a1a2a : x % 3 === 1 ? 0x8a2a3a : 0x7a2232)); });
  A.add('zr_photo_strip', 4, 16, (pc) => { pc.wrap = false; pc.fill(0xf4f0e8); for (let k = 0; k < 4; k++) pc.rect(1, 1 + k * 4, 2, 3, mixHex(0x6a7a9a, 0xe8c8a8, k / 4)); });
  // food court tray liner, a menu of fries under a heat lamp
  A.add('zr_fry_well', 12, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 9306) < 0.35 ? 0xf8d860 : (x + y) % 2 ? 0xe8b840 : 0xd8a030)); });
  // a pigeonhole's letters
  A.add('zr_letters', 8, 8, (pc) => { pc.wrap = false; pc.fill(0x3a2a1a); pc.rect(1, 3, 6, 5, 0xf0ead8); pc.rect(1, 3, 6, 1, 0xd8d0b8); pc.set(5, 5, 0xc8221e); pc.rect(2, 5, 3, 1, 0x8a8478); });
  // a cabinet's trophies through glass: a dark back panel with a felt shelf
  A.add('zr_felt', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 9307) < 0.2 ? 0x1a3a5a : 0x22466a)); });
  // a cooler's lid label stripe
  A.add('zr_cooler', 16, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y < 2 ? 0xf4f4f0 : y < 6 ? 0xc8221e : 0xa81a18)); pc.hline(2, 13, 3, 0xf4f4f0); });
});

// ============================================================ helpers
const T = (zone: string) => ['zr', 'deco', zone];
function suitcase(mb: MB, x: number, y: number, z: number, w: number, h: number, d: number, color: number, rot = 0) {
  mb.push().translate(x, y, z).rotateY(rot);
  mb.box(0, 0, 0, w, h, d, 'leather_brown', { color });
  for (const sx of [-1, 1]) mb.box(sx * w * 0.3, -0.002, 0, 0.03, h + 0.004, d + 0.004, 'leather_black', { color: 0x6a4a2a, bevel: false });
  mb.box(0, h, 0, w * 0.28, 0.02, 0.025, 'leather_black');
  for (const sx of [-1, 1]) mb.box(sx * w * 0.38, h * 0.5, d / 2 + 0.003, 0.03, 0.04, 0.008, 'metal_brass');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * (w / 2 - 0.012), h - 0.012, sz * (d / 2 - 0.012), 0.03, 0.03, 0.03, 'metal_brass');
  mb.pop();
}
function lamp(mb: MB, x: number, y: number, z: number, shade = 0x2a6a3a) {
  mb.cylinder(x, y, z, 0.07, 0.02, 10, 'metal_brass');
  mb.cylinder(x, y + 0.02, z, 0.012, 0.3, 6, 'metal_brass');
  mb.box(x, y + 0.31, z + 0.04, 0.012, 0.012, 0.1, 'metal_brass');
  mb.push().translate(x, y + 0.33, z + 0.08).rotateZ(Math.PI / 2); mb.cylinder(0, -0.13, 0, 0.055, 0.26, 10, 'glass', { color: shade, rTop: 0.055 }); mb.pop();
  mb.box(x, y + 0.3, z + 0.08, 0.2, 0.01, 0.06, 'white', { color: 0xfff0c8, emissive: 1.1 });
}
function bottleRow(mb: MB, x0: number, y: number, z: number, n: number, colors: number[]) {
  for (let i = 0; i < n; i++) { const c = colors[i % colors.length]; mb.cylinder(x0 + i * 0.07, y, z, 0.028, 0.13, 7, 'glass', { color: c }); mb.cylinder(x0 + i * 0.07, y + 0.13, z, 0.012, 0.05, 6, 'glass', { color: c }); mb.cylinder(x0 + i * 0.07, y + 0.18, z, 0.013, 0.012, 6, 'plastic_red', { color: i % 2 ? 0xc8221e : 0xf0c020 }); }
}
function leafFan(mb: MB, x: number, y: number, z: number, n: number, h: number, w = 0.06, seed = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ph(i, seed, 9310) * 0.6, lean = 0.12 + ph(i, seed, 9311) * 0.28;
    mb.push().translate(x, y, z).rotateY(a).rotateX(lean);
    mb.cross(0, 0, 0, w, h * (0.7 + ph(i, seed, 9312) * 0.5), 'zr_leaf', { sway: 0.3 });
    mb.pop();
  }
}

// ============================================================ the Halcyon
defObj({
  key: 'zr_ht_luggage_cart', name: 'Luggage Cart', w: 2, d: 1, height: 1.9, block: 'low', movable: 40,
  sound: 'metal', hp: 120, container: { capacity: 14, kind: 'trunk', loot: 'ht_luggage' },
  disassemble: { tools: ['#wrench'], time: 20, skill: 'mechanics', yields: [['ht_stair_rod', 1, 2], ['scrap_metal', 2, 3], ['cloth', 0, 1]] },
  desc: 'A bellhop\'s brass birdcage cart on red carpet, four cases still strapped to it. Nobody came down to claim them.',
  tags: [...T('hotel'), 'cart', 'luggage'],
  model: (mb) => {
    mb.box(0, 0.14, 0, 1.5, 0.05, 0.7, 'carpet_red', { color: 0xc8303a });
    mb.box(0, 0.1, 0, 1.54, 0.04, 0.74, 'metal_brass');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) caster(mb, sx * 0.66, sz * 0.28, 0.05);
    // the brass birdcage: two arches over the deck, a hanging rail along the top
    for (const sx of [-1, 1]) {
      const p: [number, number][] = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); p.push([Math.cos(a) * 0.33, 1.25 + Math.sin(a) * 0.38]); }
      mb.cylinder(sx * 0.72, 0.19, -0.33, 0.016, 1.06, 6, 'metal_brass'); mb.cylinder(sx * 0.72, 0.19, 0.33, 0.016, 1.06, 6, 'metal_brass');
      for (let i = 0; i < p.length - 1; i++) { const [z0, y0] = p[i], [z1, y1] = p[i + 1]; const L = Math.hypot(z1 - z0, y1 - y0); mb.push().translate(sx * 0.72, y0, z0).rotateX(-Math.atan2(z1 - z0, y1 - y0)); mb.cylinder(0, 0, 0, 0.016, L, 6, 'metal_brass'); mb.pop(); }
      mb.sphere(sx * 0.72, 1.66, 0, 0.035, 8, 5, 'metal_brass');
    }
    mb.cylinderX(0, 1.6, 0, 0.018, 1.44, 8, 'metal_brass');
    // the cases: a trunk, two suitcases, a hat box, a garment bag on the rail
    suitcase(mb, -0.32, 0.19, 0, 0.7, 0.34, 0.5, 0x6a3a22);
    suitcase(mb, 0.36, 0.19, -0.02, 0.6, 0.24, 0.44, 0x2a3a5a, 0.1);
    suitcase(mb, 0.3, 0.43, 0.0, 0.5, 0.2, 0.38, 0xc8a070, -0.15);
    suitcase(mb, -0.28, 0.53, 0.04, 0.46, 0.18, 0.34, 0x8a2a2a, 0.2);
    mb.cylinder(-0.3, 0.71, 0.02, 0.15, 0.2, 12, 'leather_brown', { color: 0xe8d8c0 });
    mb.cylinder(-0.3, 0.9, 0.02, 0.155, 0.02, 12, 'leather_black', { color: 0x3a2a2a });
    mb.box(0.25, 0.7, 0.18, 0.06, 0.88, 0.02, 'fabric_grey', { color: 0x3a3a48 });
    mb.box(0.25, 1.55, 0.18, 0.012, 0.06, 0.012, 'chrome');
  },
});

defObj({
  key: 'zr_ht_writing_desk', name: 'Writing Desk', w: 2, d: 1, height: 1.15, block: 'table', surface: 0.76, movable: 45,
  sound: 'wood', hp: 120, flammable: 0.7, container: { capacity: 8, kind: 'desk', loot: 'office_desk' },
  disassemble: { tools: ['#hammer'], time: 18, skill: 'carpentry', yields: [['plank', 2, 4], ['nails', 1, 3], ['leather_strips', 0, 1]] },
  desc: 'A walnut writing desk with a tooled green leather top, a brass lamp and a blotter with someone\'s reversed handwriting on it.',
  tags: [...T('hotel'), 'desk', 'table'],
  model: (mb) => {
    const W = 'wood_dark', C = { color: 0xb8784a };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mb.cylinder(sx * 0.66, 0, sz * 0.25, 0.022, 0.62, 8, W, { ...C, rTop: 0.03 }); mb.sphere(sx * 0.66, 0.0, sz * 0.25, 0.026, 6, 4, 'metal_brass'); }
    mb.box(0, 0.6, 0, 1.44, 0.12, 0.6, W, C);
    for (const x of [-0.42, 0, 0.42]) { mb.box(x, 0.615, 0.302, 0.36, 0.09, 0.012, W, { color: 0xc88a5a }); mb.sphere(x, 0.66, 0.315, 0.012, 6, 4, 'metal_brass'); }
    mb.box(0, 0.72, 0, 1.5, 0.035, 0.64, W, { color: 0xa86a3e });
    mb.box(0, 0.755, 0, 1.3, 0.006, 0.48, 'zr_desk_leather', { fit: true, bevel: false });
    // the gallery at the back: pigeonholes with letters
    mb.box(0, 0.755, -0.27, 1.3, 0.32, 0.1, W, C);
    for (let i = 0; i < 6; i++) mb.box(-0.5 + i * 0.2, 0.79, -0.214, 0.16, 0.12, 0.004, 'zr_letters', { fit: true, bevel: false });
    mb.box(0, 1.075, -0.27, 1.34, 0.03, 0.12, W, { color: 0xc88a5a });
    lamp(mb, -0.5, 0.76, -0.08);
    // blotter, an inkwell and a pen, a stack of hotel paper
    mb.box(0.1, 0.762, 0.06, 0.5, 0.01, 0.34, 'paper', { color: 0xe8e0cc });
    for (const sx of [-1, 1]) mb.box(0.1 + sx * 0.25, 0.766, 0.06, 0.04, 0.012, 0.35, 'leather_black', { color: 0x2a4a32 });
    mb.cylinder(0.48, 0.762, -0.08, 0.035, 0.05, 8, 'glass', { color: 0x2a2a4a }); mb.cylinder(0.48, 0.812, -0.08, 0.02, 0.015, 8, 'metal_brass');
    mb.push().translate(0.22, 0.775, 0.1).rotateY(0.6); mb.cylinderX(0, 0, 0, 0.006, 0.14, 6, 'plastic_black'); mb.pop();
    mb.box(0.5, 0.762, 0.12, 0.2, 0.03, 0.28, 'paper', { color: 0xf4eee0 });
  },
});

defObj({
  key: 'zr_ht_wingback', name: 'Wingback Chair', height: 1.2, block: 'low', sit: true, movable: 22,
  sound: 'fabric', hp: 60, flammable: 0.9,
  disassemble: { tools: ['#hammer'], time: 12, skill: 'carpentry', yields: [['plank', 1, 2], ['cloth', 2, 3], ['nails', 1, 2]] },
  desc: 'A high-backed chair in oxblood velvet, the nap worn pale where a head rested. It faces the door.',
  tags: [...T('hotel'), 'chair', 'seat'],
  model: (mb) => {
    const V = 'zr_velvet';
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.cylinder(sx * 0.3, 0, sz * 0.27, 0.025, 0.14, 6, 'wood_dark', { rTop: 0.03, color: 0x6a3a22 });
    mb.box(0, 0.14, 0.02, 0.72, 0.2, 0.66, V);
    mb.box(0, 0.34, 0.06, 0.6, 0.12, 0.56, V, { color: 0xffd8d8 });
    mb.box(0, 0.34, -0.29, 0.72, 0.84, 0.14, V);
    mb.box(0, 1.14, -0.29, 0.62, 0.06, 0.12, V);
    // the wings and the rolled arms
    for (const sx of [-1, 1]) {
      mb.push().translate(sx * 0.33, 0.62, -0.18).rotateY(sx * -0.35); mb.box(0, 0, 0, 0.08, 0.5, 0.26, V); mb.pop();
      mb.box(sx * 0.33, 0.34, 0.04, 0.1, 0.28, 0.58, V);
      mb.cylinderZ(sx * 0.33, 0.64, 0.05, 0.065, 0.56, 10, V, { color: 0xf0c8c8 });
    }
    for (let i = 0; i < 11; i++) mb.sphere(-0.3 + i * 0.06, 0.18, 0.355, 0.008, 5, 3, 'metal_brass');
  },
});

defObj({
  key: 'zr_ht_umbrella_stand', name: 'Umbrella Stand', height: 0.95, block: 'low', movable: 6,
  sound: 'metal', hp: 50,
  desc: 'A brass stand by the door with three black umbrellas in it, all of them dry, all of them furled tight.',
  tags: [...T('hotel'), 'stand'],
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.13, 0.03, 12, 'metal_brass', { color: 0xa88a40 });
    mb.cylinder(0, 0.03, 0, 0.11, 0.52, 12, 'metal_brass', { rTop: 0.12 });
    for (const y of [0.1, 0.5]) mb.cylinder(0, y, 0, 0.124, 0.03, 12, 'metal_brass', { color: 0xd8b860 });
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1, x = Math.cos(a) * 0.04, z = Math.sin(a) * 0.04;
      mb.push().translate(x, 0.05, z).rotateZ((k - 1) * 0.1).rotateX(0.06 * (k - 1));
      mb.cylinder(0, 0, 0, 0.01, 0.12, 5, 'chrome');
      mb.cylinder(0, 0.12, 0, 0.012, 0.5, 8, 'fabric_grey', { color: 0x1e1e24, rTop: 0.04 });
      mb.cylinder(0, 0.62, 0, 0.04, 0.12, 8, 'fabric_grey', { color: 0x1e1e24, rTop: 0.012 });
      mb.cylinder(0, 0.74, 0, 0.007, 0.08, 5, 'chrome');
      mb.push().translate(0, 0.82, 0); mb.cylinder(0, 0, 0, 0.012, 0.06, 6, 'wood_dark', { color: 0x6a3a22 }); mb.push().translate(0.03, 0.06, 0).rotateZ(Math.PI / 2); mb.cylinder(0, 0, 0, 0.012, 0.06, 6, 'wood_dark', { color: 0x6a3a22 }); mb.pop(); mb.pop();
      mb.pop();
    }
  },
});

defObj({
  key: 'zr_ht_console_vase', name: 'Console Table', w: 2, d: 1, height: 1.5, block: 'table', surface: 0.82, movable: 25, onWall: false,
  sound: 'wood', hp: 70, flammable: 0.7,
  desc: 'A half-moon console in gilt and marble against the wall, a crystal vase of white lilies on it. They are fresh. They are always fresh.',
  tags: [...T('hotel'), 'table', 'flowers'],
  model: (mb) => {
    const z0 = -0.2;
    for (const sx of [-1, 1]) for (const sz of [0, 1]) { mb.push().translate(sx * (sz ? 0.5 : 0.62), 0, z0 + (sz ? 0.22 : -0.04)); mb.cylinder(0, 0, 0, 0.018, 0.78, 6, 'metal_brass', { rTop: 0.026 }); mb.pop(); }
    mb.box(0, 0.68, z0 + 0.05, 1.3, 0.1, 0.32, 'wood_dark', { color: 0xc8a050 });
    for (let i = 0; i < 9; i++) mb.sphere(-0.56 + i * 0.14, 0.73, z0 + 0.215, 0.012, 6, 4, 'metal_brass');
    mb.box(0, 0.78, z0 + 0.04, 1.4, 0.04, 0.4, 'marble', { color: 0xf0ece4 });
    // the vase, the lilies
    mb.cylinder(0.1, 0.82, z0 + 0.04, 0.07, 0.04, 10, 'glass', { color: 0xe8f4f4 });
    mb.cylinder(0.1, 0.86, z0 + 0.04, 0.05, 0.26, 10, 'glass', { color: 0xe8f4f4, rTop: 0.075 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, r = 0.04 + (i % 3) * 0.04, h = 0.25 + (i % 4) * 0.06;
      const tx = 0.1 + Math.cos(a) * r, tz = z0 + 0.04 + Math.sin(a) * r * 0.6;
      mb.push().translate(0.1, 1.1, z0 + 0.04).rotateY(-a).rotateZ(-(0.15 + (i % 3) * 0.12)); mb.cylinder(0, 0, 0, 0.004, h, 4, 'zr_leaf'); mb.pop();
      mb.push().translate(tx, 1.1 + h * 0.95, tz).rotateX(0.3).rotateY(a);
      for (let p = 0; p < 5; p++) { mb.push().rotateY(p * 1.256).rotateX(-0.9); mb.flat(0, 0, 0.03, 0.025, 0.06, 'zr_lily', { sway: 0.2 }); mb.pop(); }
      mb.pop();
    }
    leafFan(mb, 0.1, 1.08, z0 + 0.04, 6, 0.24, 0.05, 3);
    // a silver salver with a room key on it
    mb.cylinder(-0.42, 0.82, z0 + 0.06, 0.12, 0.012, 12, 'chrome');
    mb.box(-0.42, 0.835, z0 + 0.06, 0.07, 0.01, 0.03, 'metal_brass');
  },
});

defObj({
  key: 'zr_ht_room_service', name: 'Room-Service Trolley', w: 1, d: 1, height: 1.05, block: 'table', surface: 0.78, movable: 20, dynamic: true,
  sound: 'metal', hp: 70, container: { capacity: 8, kind: 'counter', loot: 'ht_tray' },
  desc: 'A linen-draped trolley outside a door: a silver cloche, a pot of coffee, petit fours, a single rose. The order card says your room number.',
  tags: [...T('hotel'), 'cart', 'food', 'pushable'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) caster(mb, sx * 0.36, sz * 0.28, 0.04);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.cylinder(sx * 0.36, 0.08, sz * 0.28, 0.014, 0.68, 6, 'chrome');
    mb.box(0, 0.25, 0, 0.78, 0.02, 0.62, 'chrome', { color: 0xd8dce0 });
    mb.box(0, 0.74, 0, 0.84, 0.03, 0.66, 'plastic_white', { color: 0xf8f6f0 });
    for (const sx of [-1, 1]) mb.box(sx * 0.425, 0.5, 0, 0.012, 0.26, 0.68, 'plastic_white', { color: 0xf0eee8, bevel: false });
    mb.box(0, 0.5, 0.335, 0.86, 0.26, 0.012, 'plastic_white', { color: 0xf0eee8, bevel: false });
    // the cloche, the coffee pot, cups, the cake stand, a bud vase
    mb.cylinder(-0.18, 0.77, 0.02, 0.16, 0.012, 14, 'chrome');
    mb.sphere(-0.18, 0.78, 0.02, 0.14, 14, 7, 'chrome', { sy: 0.7 });
    mb.sphere(-0.18, 0.885, 0.02, 0.02, 6, 4, 'chrome');
    mb.cylinder(0.18, 0.77, -0.15, 0.05, 0.18, 10, 'chrome', { rTop: 0.035 });
    mb.box(0.24, 0.85, -0.15, 0.04, 0.012, 0.012, 'chrome');
    for (const [x, z] of [[0.08, 0.16], [0.26, 0.16]] as [number, number][]) { mb.cylinder(x, 0.77, z, 0.06, 0.008, 10, 'porcelain'); mb.cylinder(x, 0.778, z, 0.035, 0.045, 8, 'porcelain'); }
    mb.cylinder(0.2, 0.77, 0.0, 0.008, 0.08, 6, 'chrome'); mb.cylinder(0.2, 0.85, 0.0, 0.09, 0.008, 12, 'porcelain');
    for (let i = 0; i < 4; i++) { const a = i * 1.57; mb.box(0.2 + Math.cos(a) * 0.05, 0.858, Math.sin(a) * 0.05, 0.03, 0.022, 0.03, 'plastic_white', { color: [0xf4c8d8, 0xfaf6f0, 0x6a3a22, 0xd8e8c8][i] }); }
    mb.cylinder(-0.3, 0.77, -0.2, 0.018, 0.14, 6, 'glass', { color: 0xe8f4f4 });
    mb.sphere(-0.3, 0.94, -0.2, 0.022, 6, 4, 'plastic_red', { color: 0xc8182a });
  },
});

defObj({
  key: 'zr_ht_ashtray', name: 'Sand Ashtray', height: 0.7, block: 'low', movable: 8,
  sound: 'metal', hp: 60,
  desc: 'A brass standing ashtray full of fine white sand, raked smooth, the hotel\'s crest pressed into it. One cigarette, still lit.',
  tags: [...T('hotel'), 'stand'],
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.16, 0.03, 12, 'metal_brass', { color: 0x8a6a30 });
    mb.cylinder(0, 0.03, 0, 0.05, 0.5, 10, 'metal_brass', { rTop: 0.04 });
    for (const y of [0.15, 0.35]) mb.cylinder(0, y, 0, 0.055, 0.02, 10, 'metal_brass', { color: 0xd8b860 });
    mb.cylinder(0, 0.53, 0, 0.06, 0.1, 12, 'metal_brass', { rTop: 0.16 });
    mb.cylinder(0, 0.63, 0, 0.16, 0.03, 14, 'metal_brass', { color: 0xd8b860 });
    mb.cylinder(0, 0.655, 0, 0.145, 0.004, 14, 'plastic_white', { color: 0xf4f0e4 });
    mb.box(0, 0.66, 0, 0.12, 0.002, 0.012, 'plastic_white', { color: 0xc8b890 });
    mb.push().translate(0.06, 0.668, 0.03).rotateY(0.4); mb.cylinderX(0, 0, 0, 0.004, 0.06, 5, 'plastic_white', { color: 0xf8f4ec }); mb.pop();
    mb.box(0.088, 0.668, 0.04, 0.006, 0.006, 0.006, 'white', { color: 0xff6a20, emissive: 1.4 });
  },
});

defObj({
  key: 'zr_ht_minibar', name: 'Minibar', height: 0.95, block: 'solid', movable: 30, power: true, hum: 'fridge',
  sound: 'wood', hp: 90, container: { capacity: 10, kind: 'fridge', loot: 'ht_room', cooling: 'fridge' },
  desc: 'A walnut cabinet with a little fridge in it, glasses on top and the price list on a gold card. Every bottle is full.',
  tags: [...T('hotel'), 'fridge', 'bar'],
  model: (mb) => {
    const z0 = -0.12;
    mb.box(0, 0, z0, 0.62, 0.8, 0.5, 'wood_dark', { color: 0xa86a3e });
    mb.box(0, 0.8, z0, 0.66, 0.035, 0.54, 'wood_dark', { color: 0x8a5432 });
    mb.box(0, 0.06, z0 + 0.252, 0.54, 0.7, 0.01, 'wood_dark', { color: 0xc88a5a });
    mb.box(0, 0.12, z0 + 0.258, 0.42, 0.56, 0.006, 'wood_dark', { color: 0xb87a4a });
    mb.box(0.22, 0.38, z0 + 0.27, 0.02, 0.16, 0.02, 'metal_brass');
    // the door ajar: bottles inside lit
    mb.box(0, 0.83, z0 + 0.05, 0.3, 0.004, 0.16, 'plastic_white', { color: 0xf0e0b0 });
    bottleRow(mb, -0.2, 0.835, z0 - 0.1, 5, [0x2e4a2a, 0x8a4a1a, 0xe8e0d0, 0x5a1a2a]);
    for (const x of [0.08, 0.16, 0.24]) { mb.cylinder(x, 0.835, z0 + 0.12, 0.026, 0.1, 8, 'glass', { color: 0xf4f8f8, rTop: 0.03 }); }
    mb.push().translate(-0.15, 0.835, z0 + 0.12).rotateX(-1.3); mb.box(0, 0, 0, 0.08, 0.002, 0.11, 'paper', { color: 0xe8c860 }); mb.pop();
    mb.box(-0.05, 0.835, z0 + 0.14, 0.05, 0.004, 0.05, 'metal_brass', { color: 0x3a8a4a });
  },
});

// ============================================================ the station
defObj({
  key: 'zr_su_kiosk_cart', name: 'Pretzel Cart', w: 2, d: 1, height: 2.1, block: 'solid', movable: 60,
  sound: 'metal', hp: 140, container: { capacity: 12, kind: 'counter', loot: 'su_floor' },
  light: { color: 0xffd8a0, intensity: 0.5, radius: 3.0, y: 1.2, kind: 'bulb', power: true },
  desc: 'A steel snack cart on spoked wheels under a striped canopy: a warming case of pretzels, canned coffee on ice. The kiosk man has stepped away.',
  tags: [...T('subway'), 'kiosk', 'food', 'cart'],
  model: (mb) => {
    for (const sx of [-1, 1]) {
      mb.cylinderZ(sx * 0.55, 0.22, 0.38, 0.22, 0.05, 14, 'rubber_black');
      mb.cylinderZ(sx * 0.55, 0.22, 0.4, 0.06, 0.06, 8, 'chrome');
      for (let k = 0; k < 6; k++) { mb.push().translate(sx * 0.55, 0.22, 0.4).rotateZ(k * 0.524); mb.box(0, 0, 0, 0.012, 0.36, 0.012, 'chrome'); mb.pop(); }
    }
    mb.box(0, 0.24, 0, 1.4, 0.7, 0.66, 'metal_brushed', { color: 0xd8dce0 });
    mb.box(0, 0.4, 0.332, 1.2, 0.34, 0.01, 'metal_painted_green', { color: 0x2a6a4a });
    mb.box(0, 0.94, 0, 1.48, 0.04, 0.72, 'metal_brushed');
    // the warming case: glass walls, a lamp, pretzels on rods
    mb.box(-0.25, 0.98, -0.02, 0.7, 0.38, 0.5, 'glass', { color: 0xf8f4e0 });
    mb.box(-0.25, 1.36, -0.02, 0.72, 0.04, 0.52, 'metal_brushed');
    mb.box(-0.25, 1.34, -0.02, 0.6, 0.02, 0.4, 'white', { color: 0xffe0a0, emissive: 1.0 });
    for (let r = 0; r < 2; r++) {
      mb.cylinderX(-0.25, 1.06 + r * 0.14, -0.02, 0.006, 0.62, 5, 'chrome');
      for (let i = 0; i < 4; i++) { mb.push().translate(-0.48 + i * 0.15, 1.03 + r * 0.14, -0.02); mb.cylinderZ(0, 0, 0, 0.05, 0.03, 10, 'cardboard', { color: 0xa85a22 }); mb.pop(); }
    }
    // the ice tub of cans, napkins and mustard
    mb.box(0.38, 0.98, -0.02, 0.44, 0.14, 0.42, 'metal_brushed', { color: 0xc8ccd0 });
    mb.box(0.38, 1.1, -0.02, 0.4, 0.01, 0.38, 'glass', { color: 0xe8f8ff });
    for (let i = 0; i < 6; i++) mb.cylinder(0.26 + (i % 3) * 0.12, 1.08, -0.1 + (i >> 1 >= 1 ? 0.14 : 0) + (i > 2 ? 0.02 : 0), 0.026, 0.1, 8, 'metal_brushed', { color: i % 2 ? 0xe8dcc0 : 0x6a3a1e });
    mb.cylinder(0.5, 0.98, 0.22, 0.025, 0.16, 6, 'plastic_yellow', { color: 0xf0c020, rTop: 0.012 });
    // the canopy: poles and a striped awning
    for (const sx of [-1, 1]) mb.cylinder(sx * 0.68, 0.96, -0.3, 0.016, 1.1, 6, 'chrome');
    mb.push().translate(0, 2.06, 0.02).rotateX(0.18);
    for (let i = 0; i < 8; i++) mb.box(-0.7 + i * 0.2, 0, 0, 0.2, 0.02, 0.86, 'plastic_white', { color: i % 2 ? 0xf4f0e8 : 0xc8302a, bevel: false });
    for (let i = 0; i < 8; i++) mb.box(-0.7 + i * 0.2, -0.08, 0.43, 0.2, 0.1, 0.01, 'plastic_white', { color: i % 2 ? 0xf4f0e8 : 0xc8302a, bevel: false });
    mb.pop();
  },
});

defObj({
  key: 'zr_su_bench', name: 'Platform Bench', w: 2, d: 1, height: 0.9, block: 'low', sit: true, movable: 50,
  sound: 'wood', hp: 120, flammable: 0.5,
  disassemble: { tools: ['#wrench'], time: 16, skill: 'mechanics', yields: [['plank', 2, 4], ['scrap_metal', 2, 3], ['screws', 1, 2]] },
  desc: 'Oak slats on cast-iron ends with the railway\'s crest in them, worn smooth by a century of waiting.',
  tags: [...T('subway'), 'bench', 'seat'],
  model: (mb) => {
    for (const sx of [-1, 1]) {
      const x = sx * 0.78;
      mb.box(x, 0, 0.05, 0.05, 0.04, 0.5, 'metal_dark', { color: 0x2a3a32 });
      mb.push().translate(x, 0, 0.2).rotateX(-0.12); mb.box(0, 0, 0, 0.05, 0.42, 0.05, 'metal_dark', { color: 0x2a3a32 }); mb.pop();
      mb.push().translate(x, 0, -0.14).rotateX(0.1); mb.box(0, 0, 0, 0.05, 0.86, 0.05, 'metal_dark', { color: 0x2a3a32 }); mb.pop();
      mb.box(x, 0.4, 0.04, 0.05, 0.05, 0.44, 'metal_dark', { color: 0x2a3a32 });
      mb.push().translate(x, 0.6, 0.12); mb.box(0, 0, 0, 0.06, 0.05, 0.28, 'metal_dark', { color: 0x2a3a32 }); mb.pop();
      mb.cylinderX(x + sx * 0.03, 0.25, 0.04, 0.06, 0.02, 10, 'metal_brass', { color: 0xa88a40 });
    }
    for (let i = 0; i < 4; i++) mb.box(0, 0.43, -0.12 + i * 0.1, 1.7, 0.035, 0.08, 'wood_light', { color: 0xc8904a });
    mb.push().translate(0, 0.52, -0.2).rotateX(0.18);
    for (let i = 0; i < 3; i++) mb.box(0, i * 0.11, 0, 1.7, 0.08, 0.035, 'wood_light', { color: 0xc8904a });
    mb.pop();
    mb.box(-0.4, 0.465, 0.0, 0.3, 0.004, 0.22, 'zr_news', { fit: true, bevel: false });
  },
});

defObj({
  key: 'zr_su_ticket_machine', name: 'Ticket Machine', height: 1.8, block: 'solid', movable: 120, power: true, hum: 'vending',
  sound: 'metal', hp: 220,
  light: { color: 0x6ab0ff, intensity: 0.35, radius: 2.4, y: 1.3, kind: 'screen', power: true, flicker: 0.04 },
  disassemble: { tools: ['#screwdriver'], time: 40, skill: 'electrical', yields: [['electronics_scrap', 3, 5], ['scrap_metal', 3, 5], ['coins', 1, 3], ['wire', 1, 3]] },
  desc: 'A blue steel ticket machine with a lit route map that has one more stop on it than the line does. It takes coins. It gives change.',
  tags: [...T('subway'), 'machine', 'electronics'],
  model: (mb) => {
    const z0 = -0.12;
    mb.box(0, 0, z0, 0.7, 1.72, 0.48, 'metal_painted_green', { color: 0x2a5a9a });
    mb.box(0, 1.72, z0, 0.74, 0.06, 0.52, 'metal_dark', { color: 0x1e2a3a });
    mb.box(0, 1.15, z0 + 0.245, 0.56, 0.42, 0.02, 'metal_dark', { color: 0x1a2028 });
    mb.box(0, 1.19, z0 + 0.256, 0.48, 0.34, 0.006, { south: 'zr_ticket_screen', all: 'glass_dark' }, { fit: { south: true }, emissive: 0.9 });
    // the button row, the coin slot, the ticket mouth, the change cup
    for (let i = 0; i < 4; i++) mb.box(-0.21 + i * 0.14, 1.02, z0 + 0.26, 0.1, 0.06, 0.03, 'plastic_white', { color: [0xe8c030, 0x3ac0e8, 0xe85a3a, 0xf4f4f0][i] });
    mb.box(0.18, 0.86, z0 + 0.25, 0.12, 0.12, 0.03, 'chrome');
    mb.box(0.18, 0.88, z0 + 0.268, 0.012, 0.06, 0.004, 'plastic_black');
    mb.box(-0.12, 0.84, z0 + 0.25, 0.26, 0.08, 0.04, 'chrome');
    mb.box(-0.12, 0.86, z0 + 0.272, 0.2, 0.012, 0.004, 'plastic_black');
    mb.box(0, 0.36, z0 + 0.26, 0.24, 0.14, 0.06, 'chrome');
    mb.box(0, 0.38, z0 + 0.292, 0.2, 0.08, 0.004, 'plastic_black');
    mb.box(0, 1.5, z0 + 0.25, 0.5, 0.14, 0.012, 'plastic_white', { color: 0xf4f4f0 });
    mb.box(-0.15, 1.54, z0 + 0.258, 0.08, 0.06, 0.004, 'plastic_red', { color: 0xc8221e });
    mb.box(0.06, 1.55, z0 + 0.258, 0.24, 0.02, 0.004, 'plastic_black');
  },
});

defObj({
  key: 'zr_su_signal_post', name: 'Signal Post', height: 2.6, block: 'low', movable: 0,
  sound: 'metal', hp: 200,
  light: { color: 0xff4a3a, intensity: 0.6, radius: 3.2, y: 2.1, kind: 'emergency', power: false, flicker: 0.02 },
  disassemble: { tools: ['#wrench'], time: 30, skill: 'mechanics', yields: [['scrap_metal', 3, 6], ['glass_shard', 1, 3], ['wire', 1, 2], ['signal_lantern', 0, 1]] },
  desc: 'A trackside signal on a black post: a hooded red lamp lit over a dark green one, a ladder to the lamps, a phone box at its foot.',
  tags: [...T('subway'), 'signal', 'light'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.36, 0.08, 0.36, 'concrete');
    mb.cylinder(0, 0.08, 0, 0.06, 2.3, 10, 'metal_dark', { color: 0x1e1e22 });
    for (let i = 0; i < 9; i++) mb.box(0.1, 0.25 + i * 0.2, 0, 0.12, 0.02, 0.02, 'metal_dark', { color: 0x3a3a3e });
    for (const z of [-0.06, 0.06]) mb.box(0.16, 0.2, z, 0.02, 1.8, 0.02, 'metal_dark', { color: 0x3a3a3e });
    // the head: a black backboard with a white border, two hooded lamps
    mb.box(0, 1.6, 0.08, 0.36, 0.78, 0.04, 'metal_dark', { color: 0x141416 });
    mb.box(0, 1.6, 0.1, 0.38, 0.8, 0.01, 'plastic_white', { color: 0xf0f0ec, skip: ['south'] });
    for (const [y, col, on] of [[2.12, 0xff3a2a, true], [1.82, 0x2ad86a, false]] as [number, number, boolean][]) {
      mb.cylinderZ(0, y, 0.15, 0.09, 0.06, 14, 'metal_dark', { color: 0x1e1e22 });
      mb.cylinderZ(0, y, 0.185, 0.075, 0.012, 14, 'glass', { color: col, emissive: on ? 1.3 : 0.1 });
      mb.push().translate(0, y + 0.06, 0.24).rotateX(0.5); mb.box(0, 0, 0, 0.2, 0.012, 0.12, 'metal_dark', { color: 0x1e1e22 }); mb.pop();
    }
    mb.cylinder(0, 2.38, 0, 0.07, 0.04, 10, 'metal_dark', { color: 0x1e1e22, rTop: 0.02 });
    // the phone box
    mb.box(-0.16, 0.9, 0.06, 0.16, 0.24, 0.12, 'metal_painted_green', { color: 0xc8a020 });
    mb.box(-0.16, 0.94, 0.122, 0.1, 0.14, 0.006, 'plastic_black');
  },
});

defObj({
  key: 'zr_su_news_rack', name: 'Newspaper Rack', height: 1.2, block: 'low', movable: 12,
  sound: 'metal', hp: 50, container: { capacity: 6, kind: 'shelf', loot: 'su_floor' },
  desc: 'A wire rack of today\'s papers. All of them are today\'s. The front pages are the same photograph of the same platform.',
  tags: [...T('subway'), 'rack', 'paper'],
  model: (mb) => {
    for (const sx of [-1, 1]) { mb.box(sx * 0.3, 0, 0, 0.03, 1.15, 0.03, 'chrome'); mb.box(sx * 0.3, 0, 0.12, 0.03, 0.03, 0.36, 'chrome'); }
    for (let r = 0; r < 4; r++) {
      const y = 0.2 + r * 0.26, z = 0.02 + r * 0.0;
      mb.push().translate(0, y, z).rotateX(-0.3);
      mb.box(0, 0, 0.08, 0.6, 0.012, 0.012, 'chrome'); mb.box(0, 0, -0.02, 0.6, 0.012, 0.012, 'chrome');
      for (let i = 0; i < 3; i++) mb.box(-0.2 + i * 0.2, 0.06, 0.03, 0.18, 0.14, 0.02, { south: 'zr_news', all: 'paper' }, { fit: { south: true }, bevel: false });
      mb.pop();
    }
    mb.box(0, 1.1, 0, 0.62, 0.08, 0.03, 'plastic_red', { color: 0xc8221e });
  },
});

defObj({
  key: 'zr_su_clock_post', name: 'Platform Clock', height: 2.9, block: 'low', movable: 0,
  sound: 'metal', hp: 160,
  desc: 'A double-faced clock on a green iron post. Both faces agree with each other. Neither agrees with you.',
  tags: [...T('subway'), 'clock'],
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.16, 0.12, 10, 'metal_painted_green', { color: 0x2a4a32, rTop: 0.1 });
    mb.cylinder(0, 0.12, 0, 0.06, 2.2, 10, 'metal_painted_green', { color: 0x2a4a32 });
    for (const y of [0.5, 1.4, 2.2]) mb.cylinder(0, y, 0, 0.075, 0.04, 10, 'metal_brass', { color: 0xb89038 });
    mb.box(0, 2.3, 0, 0.1, 0.12, 0.1, 'metal_painted_green', { color: 0x2a4a32 });
    mb.cylinderZ(0, 2.6, 0, 0.27, 0.14, 18, 'metal_painted_green', { color: 0x1e3a26 });
    for (const s of [-1, 1]) {
      mb.cylinderZ(0, 2.6, s * 0.075, 0.25, 0.012, 18, { sides: 'metal_brass', top: 'zr_clock_face', bottom: 'zr_clock_face' }, { fit: true });
      mb.cylinderZ(0, 2.6, s * 0.083, 0.25, 0.004, 18, 'glass', { color: 0xf4f8f8 });
    }
    mb.sphere(0, 2.9, 0, 0.04, 8, 5, 'metal_brass');
  },
});

// ============================================================ the lobby and the offices
defObj({
  key: 'zr_lb_water_cooler', name: 'Water Cooler', height: 1.45, block: 'low', movable: 25, power: true, hum: 'fridge',
  sound: 'plastic', hp: 60, water: { capacity: 18, tap: true },
  desc: 'A cream cooler under a blue bottle half full, a stack of paper cones in its holder. It glugs when nobody is near it.',
  tags: [...T('office'), 'water', 'cooler'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.32, 0.96, 0.32, 'plastic_beige', { color: 0xf0e8d8 });
    mb.box(0, 0.96, 0, 0.34, 0.04, 0.34, 'plastic_beige', { color: 0xe0d8c8 });
    mb.box(0, 0.62, 0.162, 0.22, 0.2, 0.006, 'plastic_black', { color: 0x3a3a40 });
    for (const [x, c] of [[-0.05, 0x2a7ad8], [0.05, 0xd8302a]] as [number, number][]) { mb.box(x, 0.74, 0.17, 0.04, 0.04, 0.05, 'plastic_white', { color: c }); mb.box(x, 0.7, 0.2, 0.014, 0.04, 0.014, 'chrome'); }
    mb.box(0, 0.5, 0.17, 0.2, 0.02, 0.1, 'chrome');
    mb.cylinder(0, 1.0, 0, 0.16, 0.36, 14, 'glass', { color: 0x9ad0f8, rTop: 0.16 });
    mb.cylinder(0, 1.36, 0, 0.16, 0.05, 14, 'glass', { color: 0x9ad0f8, rTop: 0.06 });
    mb.cylinder(0, 1.0, 0, 0.152, 0.22, 14, 'glass', { color: 0x3a8ad8, emissive: 0.15 });
    for (const y of [1.08, 1.2, 1.3]) mb.cylinder(0, y, 0, 0.163, 0.012, 14, 'glass', { color: 0x7ab8e8 });
    mb.cylinder(0, 1.41, 0, 0.055, 0.04, 10, 'plastic_blue', { color: 0x2a5ab0 });
    // the cone holder on the side
    mb.cylinder(0.2, 0.5, 0, 0.035, 0.26, 8, 'chrome');
    mb.cylinder(0.2, 0.42, 0, 0.033, 0.08, 8, 'paper', { color: 0xf4f0e8, rTop: 0.01 });
  },
});

defObj({
  key: 'zr_lb_planter', name: 'Chrome Planter', w: 2, d: 1, height: 1.1, block: 'low', movable: 40,
  sound: 'metal', hp: 80, foliage: true,
  desc: 'A long brushed-steel trough of snake plants, the leaves banded and upright, dusted with exactly the same dust as the leather sofas.',
  tags: [...T('office'), 'plant', 'planter'],
  model: (mb) => {
    mb.box(0, 0, 0, 1.6, 0.5, 0.42, 'metal_brushed', { color: 0xd0d4d8 });
    mb.box(0, 0.5, 0, 1.64, 0.03, 0.46, 'chrome');
    mb.box(0, 0.47, 0, 1.54, 0.02, 0.36, 'stone_rough', { color: 0x5a4a3a });
    for (let k = 0; k < 6; k++) {
      const x = -0.65 + k * 0.26;
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + k, h = 0.35 + ph(i, k, 9320) * 0.3;
        mb.push().translate(x + Math.cos(a) * 0.04, 0.49, Math.sin(a) * 0.06).rotateY(a).rotateX((ph(i, k, 9321) - 0.5) * 0.25);
        mb.cross(0, 0, 0, 0.05, h, 'zr_leaf', { color: 0xc8e8a0, sway: 0.15 });
        mb.pop();
      }
    }
  },
});

defObj({
  key: 'zr_lb_coat_stand', name: 'Coat Stand', height: 1.85, block: 'low', movable: 6,
  sound: 'wood', hp: 40, flammable: 0.8, container: { capacity: 4, kind: 'wardrobe', loot: 'zw_coats' },
  desc: 'A bentwood stand with a raincoat and a grey felt hat on its hooks. There is something heavy in the coat\'s pocket.',
  tags: [...T('office'), 'stand', 'coats'],
  model: (mb) => {
    for (let k = 0; k < 4; k++) { mb.push().rotateY(k * Math.PI / 2 + 0.4); mb.push().translate(0.15, 0, 0).rotateZ(0.5); mb.cylinder(0, 0, 0, 0.016, 0.34, 6, 'wood_dark', { color: 0x7a4a2a }); mb.pop(); mb.pop(); }
    mb.cylinder(0, 0.1, 0, 0.028, 1.7, 8, 'wood_dark', { color: 0x7a4a2a, rTop: 0.022 });
    mb.sphere(0, 1.82, 0, 0.04, 8, 5, 'wood_dark', { color: 0x7a4a2a });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; mb.push().translate(0, 1.66, 0).rotateY(a).rotateZ(-0.9); mb.cylinder(0, 0, 0, 0.012, 0.16, 6, 'wood_dark', { color: 0x7a4a2a }); mb.pop(); }
    // the raincoat hanging, the hat on top
    mb.push().translate(0.12, 0.9, 0).rotateZ(0.04);
    mb.box(0, 0, 0, 0.2, 0.72, 0.36, 'fabric_brown', { color: 0xc8a878 });
    mb.box(0.0, 0.7, 0, 0.16, 0.1, 0.3, 'fabric_brown', { color: 0xb89868 });
    mb.box(0.1, 0.2, 0.06, 0.02, 0.14, 0.1, 'fabric_brown', { color: 0xa88858 });
    mb.pop();
    mb.cylinder(-0.02, 1.78, 0.04, 0.15, 0.012, 14, 'fabric_grey', { color: 0x5a5a60 });
    mb.cylinder(-0.02, 1.79, 0.04, 0.09, 0.1, 12, 'fabric_grey', { color: 0x5a5a60, rTop: 0.08 });
    mb.cylinder(-0.02, 1.8, 0.04, 0.092, 0.022, 12, 'fabric_grey', { color: 0x2a2a2e });
  },
});

defObj({
  key: 'zr_lb_copier', name: 'Photocopier', w: 1, d: 1, height: 1.25, block: 'solid', movable: 90, power: true, hum: 'computer',
  sound: 'plastic', hp: 150, container: { capacity: 6, kind: 'cabinet', loot: 'office_drawer' },
  light: { color: 0xa8ffc8, intensity: 0.2, radius: 1.4, y: 1.0, kind: 'screen', power: true },
  disassemble: { tools: ['#screwdriver'], time: 35, skill: 'electrical', yields: [['electronics_scrap', 2, 4], ['plastic_scrap', 3, 5], ['glass_pane', 0, 1], ['wire', 1, 3]] },
  desc: 'A big beige copier, lid up, the glass warm. The tray holds a hundred copies of a hand pressed flat on the glass.',
  tags: [...T('office'), 'copier', 'electronics'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.82, 0.12, 0.62, 'plastic_black', { color: 0x4a4a50 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) caster(mb, sx * 0.34, sz * 0.24, 0.03);
    mb.box(0, 0.12, 0, 0.8, 0.82, 0.6, 'plastic_beige', { color: 0xe8e2d4 });
    for (let i = 0; i < 3; i++) { mb.box(0, 0.18 + i * 0.22, 0.302, 0.74, 0.18, 0.012, 'plastic_beige', { color: 0xd8d2c4 }); mb.box(0, 0.32 + i * 0.22, 0.31, 0.24, 0.025, 0.02, 'plastic_black', { color: 0x5a5a60 }); }
    mb.box(0, 0.94, 0, 0.82, 0.06, 0.62, 'plastic_beige', { color: 0xf0eadc });
    mb.box(-0.06, 1.0, 0.02, 0.6, 0.004, 0.42, 'glass_dark', { color: 0x6a8a8a });
    // the lid up, the panel, the out-tray
    mb.push().translate(-0.06, 1.0, -0.2).rotateX(-1.4); mb.box(0, 0, 0.22, 0.64, 0.04, 0.46, 'plastic_beige', { color: 0xe8e2d4 }); mb.pop();
    mb.box(0.32, 1.0, 0.14, 0.18, 0.06, 0.2, 'plastic_beige', { color: 0xd8d2c4 });
    mb.box(0.32, 1.062, 0.14, 0.14, 0.004, 0.14, 'p_copier_panel', { fit: true, emissive: 0.4, bevel: false });
    mb.box(0.52, 0.62, 0, 0.24, 0.02, 0.34, 'plastic_beige', { color: 0xd8d2c4 });
    mb.box(0.52, 0.64, 0, 0.2, 0.05, 0.28, 'paper', { color: 0xf4f0e8 });
  },
});

defObj({
  key: 'zr_lb_sofa', name: 'Lobby Sofa', w: 2, d: 1, height: 0.85, block: 'low', sit: true, movable: 60,
  sound: 'fabric', hp: 90, flammable: 0.7,
  disassemble: { tools: ['#knife'], time: 15, yields: [['leather_strips', 2, 4], ['scrap_metal', 1, 2], ['cloth', 1, 2]] },
  desc: 'A low black leather sofa on chrome runners, buttoned, cold to sit on. The cushions keep the shape of three people.',
  tags: [...T('office'), 'sofa', 'seat'],
  model: (mb) => {
    for (const sx of [-1, 1]) { mb.box(sx * 0.82, 0, 0, 0.04, 0.04, 0.74, 'chrome'); for (const sz of [-1, 1]) mb.box(sx * 0.82, 0.02, sz * 0.32, 0.04, 0.12, 0.04, 'chrome'); }
    mb.box(0, 0.12, 0, 1.84, 0.16, 0.8, 'leather_black', { color: 0x3a3a40 });
    for (let i = 0; i < 3; i++) mb.box(-0.56 + i * 0.56, 0.28, 0.06, 0.54, 0.14, 0.62, 'leather_black', { color: 0x4a4a52 });
    mb.box(0, 0.28, -0.32, 1.84, 0.5, 0.16, 'leather_black', { color: 0x3a3a40 });
    for (const sx of [-1, 1]) mb.box(sx * 0.86, 0.28, 0.02, 0.14, 0.3, 0.76, 'leather_black', { color: 0x3a3a40 });
    for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) mb.sphere(-0.76 + i * 0.19, 0.5 + r * 0.16, -0.238, 0.01, 5, 3, 'leather_black', { color: 0x1a1a1e });
    // a cushion left at a slant, a magazine
    mb.push().translate(0.55, 0.42, -0.12).rotateZ(0.5).rotateY(0.2); mb.box(0, 0, 0, 0.36, 0.34, 0.1, 'fabric_grey', { color: 0x8a7a5a }); mb.pop();
    mb.push().translate(-0.4, 0.425, 0.1).rotateY(0.4); mb.box(0, 0, 0, 0.21, 0.008, 0.28, { top: 'p_magazine', all: 'paper' }, { fit: { top: true } }); mb.pop();
  },
});

defObj({
  key: 'zr_lb_trophy_case', name: 'Trophy Cabinet', w: 2, d: 1, height: 2.0, block: 'solid', movable: 80,
  sound: 'glass', hp: 90, container: { capacity: 8, kind: 'cabinet', loot: 'floor_lobby' },
  light: { color: 0xfff0d0, intensity: 0.35, radius: 2.2, y: 1.7, kind: 'bulb', power: true },
  disassemble: { tools: ['#screwdriver'], time: 25, skill: 'carpentry', yields: [['plank', 2, 3], ['glass_pane', 1, 2], ['screws', 1, 2]] },
  desc: 'A lit glass cabinet of company trophies on blue felt: gold cups, a crystal obelisk, a framed photograph of a building with no windows.',
  tags: [...T('office'), 'cabinet', 'display'],
  model: (mb) => {
    const z0 = -0.18;
    mb.box(0, 0, z0, 1.5, 0.3, 0.46, 'wood_dark', { color: 0xa86a3e });
    mb.box(0, 0.3, z0 - 0.21, 1.5, 1.6, 0.04, 'zr_felt');
    for (const sx of [-1, 1]) mb.box(sx * 0.74, 0.3, z0, 0.03, 1.6, 0.46, 'wood_dark', { color: 0xa86a3e });
    mb.box(0, 1.9, z0, 1.54, 0.1, 0.5, 'wood_dark', { color: 0x8a5432 });
    mb.box(0, 1.86, z0, 1.4, 0.02, 0.36, 'white', { color: 0xfff4d8, emissive: 1.0 });
    for (const y of [0.72, 1.24]) mb.box(0, y, z0, 1.44, 0.015, 0.42, 'glass', { color: 0xe8f4f4 });
    mb.box(0, 0.3, z0 + 0.225, 1.46, 1.6, 0.008, 'glass', { color: 0xf0f8f8 });
    mb.box(0, 0.3, z0 + 0.225, 0.02, 1.6, 0.012, 'chrome');
    // the trophies
    const cup = (x: number, y: number, s: number) => { mb.box(x, y, z0, 0.1 * s, 0.05 * s, 0.1 * s, 'wood_dark', { color: 0x2a1a14 }); mb.cylinder(x, y + 0.05 * s, z0, 0.015 * s, 0.1 * s, 6, 'metal_brass'); mb.cylinder(x, y + 0.15 * s, z0, 0.03 * s, 0.12 * s, 10, 'metal_brass', { rTop: 0.06 * s }); for (const sx of [-1, 1]) mb.cylinderZ(x + sx * 0.06 * s, y + 0.22 * s, z0, 0.02 * s, 0.01, 8, 'metal_brass'); };
    cup(-0.5, 0.31, 1.4); cup(-0.15, 0.31, 1); cup(0.45, 0.31, 1.2); cup(0.1, 0.735, 0.9); cup(-0.45, 1.255, 1);
    mb.box(0.15, 0.31, z0, 0.08, 0.36, 0.08, 'glass', { color: 0xe0f0ff, rotTop: true });
    mb.box(-0.4, 0.735, z0 - 0.12, 0.3, 0.24, 0.02, 'wood_dark', { color: 0x2a1a14 });
    mb.box(-0.4, 0.755, z0 - 0.108, 0.24, 0.18, 0.004, 'concrete', { color: 0xb8b4a8 });
    mb.cylinder(0.45, 0.735, z0, 0.06, 0.012, 10, 'metal_brass');
    mb.box(0.3, 1.255, z0, 0.36, 0.06, 0.06, 'wood_dark', { color: 0x2a1a14 }); mb.box(0.3, 1.285, z0 + 0.031, 0.3, 0.02, 0.004, 'metal_brass');
  },
});

defObj({
  key: 'zr_lb_pigeonholes', name: 'Pigeonholes', w: 2, d: 1, height: 1.9, block: 'solid', onWall: false, movable: 40,
  sound: 'wood', hp: 70, flammable: 0.8, container: { capacity: 10, kind: 'mailbox', loot: 'mailbox' },
  disassemble: { tools: ['#hammer'], time: 15, skill: 'carpentry', yields: [['plank', 2, 4], ['nails', 1, 3], ['paper', 2, 5]] },
  desc: 'Thirty oak pigeonholes behind the reception desk, a letter in every one, every one addressed to the same room.',
  tags: [...T('office'), 'mail', 'shelf'],
  model: (mb) => {
    const z0 = -0.3, W = 'wood_light', C = { color: 0xc8904a };
    mb.box(0, 0, z0, 1.6, 0.72, 0.38, W, { color: 0xa86a3e });
    mb.box(0, 0.72, z0, 1.66, 0.04, 0.42, W, { color: 0x8a5432 });
    mb.box(0, 0.76, z0 - 0.17, 1.6, 1.1, 0.03, W, C);
    for (let c = 0; c <= 6; c++) mb.box(-0.78 + c * 0.26, 0.76, z0 - 0.05, 0.02, 1.1, 0.24, W, C);
    for (let r = 0; r <= 5; r++) mb.box(0, 0.76 + r * 0.22, z0 - 0.05, 1.58, 0.02, 0.24, W, C);
    for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) if (ph(c, r, 9330) < 0.8) mb.box(-0.65 + c * 0.26, 0.79 + r * 0.22, z0 - 0.03, 0.2, 0.14, 0.004, 'zr_letters', { fit: true, bevel: false, color: ph(c, r, 9331) < 0.2 ? 0xffe0e0 : 0xffffff });
    mb.box(0, 1.86, z0 - 0.05, 1.66, 0.05, 0.28, W, { color: 0x8a5432 });
    mb.cylinder(0.5, 0.76, z0 + 0.06, 0.04, 0.012, 10, 'metal_brass');
    mb.sphere(0.5, 0.79, z0 + 0.06, 0.03, 8, 4, 'metal_brass', { sy: 0.6 });
  },
});

// ============================================================ the pools
defObj({
  key: 'zr_pl_lifeguard_chair', name: 'Lifeguard Chair', w: 1, d: 1, height: 2.6, block: 'low', movable: 0,
  sound: 'wood', hp: 120, flammable: 0.5, container: { capacity: 4, kind: 'box', loot: 'lifeguard' },
  desc: 'A tall white chair on splayed legs, a ladder up the front, a rescue tube hung on its side and a whistle on a cord on the seat.',
  tags: [...T('pools'), 'chair', 'lifeguard'],
  model: (mb) => {
    const W = 'wood_light', C = { color: 0xf4f4f0 };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mb.push().translate(sx * 0.36, 0, sz * 0.36).rotateZ(sx * 0.12).rotateX(-sz * 0.12); mb.box(0, 0, 0, 0.06, 1.72, 0.06, W, C); mb.pop(); }
    for (const y of [0.5, 1.0]) { for (const sz of [-1, 1]) mb.box(0, y, sz * (0.34 - y * 0.06), 0.7 - y * 0.08, 0.05, 0.04, W, C); }
    for (let i = 0; i < 6; i++) mb.box(0, 0.2 + i * 0.26, 0.36 - i * 0.032, 0.5, 0.03, 0.1, W, C);
    mb.box(0, 1.68, 0, 0.6, 0.06, 0.54, W, C);
    mb.box(0, 1.74, -0.24, 0.6, 0.5, 0.05, W, C);
    for (const sx of [-1, 1]) mb.box(sx * 0.28, 1.74, 0, 0.04, 0.26, 0.5, W, C);
    // the umbrella pole, a red rescue tube, the whistle
    mb.cylinder(0.32, 1.7, -0.27, 0.018, 0.8, 6, 'chrome');
    mb.push().translate(0.32, 2.5, -0.27);
    for (let k = 0; k < 8; k++) { mb.push().rotateY(k * 0.785).rotateX(-1.3); mb.box(0, 0, 0.3, 0.24, 0.01, 0.6, 'plastic_white', { color: k % 2 ? 0xf4f0e8 : 0xd8302a, bevel: false }); mb.pop(); }
    mb.pop();
    mb.push().translate(-0.36, 1.1, 0.0).rotateZ(0.08); mb.box(0, 0, 0, 0.08, 0.66, 0.14, 'plastic_red', { color: 0xd8282a }); mb.pop();
    mb.cylinder(0.1, 1.74, 0.1, 0.012, 0.03, 6, 'chrome');
    mb.box(-0.1, 1.745, 0.12, 0.22, 0.004, 0.008, 'plastic_red', { color: 0xd8302a, bevel: false });
  },
});

defObj({
  key: 'zr_pl_lounger', name: 'Pool Lounger', w: 2, d: 1, height: 0.75, block: 'low', sit: true, sleep: 0.25, movable: 8,
  sound: 'plastic', hp: 40,
  desc: 'A white strap lounger with its back up, a striped towel folded at the foot, a pair of sunglasses on it. The sun here is a ceiling.',
  tags: [...T('pools'), 'lounger', 'seat'],
  model: (mb) => {
    for (const sx of [-1, 1]) {
      mb.box(-0.2, 0.3, sx * 0.3, 1.2, 0.04, 0.04, 'plastic_white', { color: 0xf4f4f0 });
      for (const x of [-0.75, 0.3]) mb.box(x, 0, sx * 0.3, 0.04, 0.3, 0.04, 'plastic_white', { color: 0xf4f4f0 });
      mb.cylinderZ(-0.78, 0.06, sx * 0.31, 0.06, 0.03, 10, 'plastic_white', { color: 0xc8c8c4 });
    }
    for (let i = 0; i < 11; i++) mb.box(-0.72 + i * 0.1, 0.32, 0, 0.06, 0.012, 0.6, 'zr_strap', { fit: true, bevel: false });
    mb.push().translate(0.38, 0.32, 0).rotateZ(0.75);
    for (const sx of [-1, 1]) mb.box(0.32, 0, sx * 0.3, 0.68, 0.04, 0.04, 'plastic_white', { color: 0xf4f4f0 });
    for (let i = 0; i < 6; i++) mb.box(0.08 + i * 0.1, 0.0, 0, 0.06, 0.012, 0.6, 'zr_strap', { fit: true, bevel: false });
    mb.pop();
    mb.box(-0.6, 0.34, 0, 0.3, 0.05, 0.5, 'zr_towel', { fit: true });
    mb.push().translate(-0.25, 0.345, 0.05).rotateY(0.4); mb.box(0, 0, 0, 0.14, 0.012, 0.04, 'plastic_black', { color: 0x1a1a1e }); mb.pop();
  },
});

defObj({
  key: 'zr_pl_towel_cart', name: 'Towel Cart', w: 1, d: 1, height: 1.3, block: 'low', movable: 20, dynamic: true,
  sound: 'metal', hp: 60, container: { capacity: 8, kind: 'shelf', loot: 'pl_locker' },
  desc: 'A chrome cart of rolled white towels, still warm and smelling of chlorine. One has a smear of something blue on it.',
  tags: [...T('pools'), 'cart', 'towels', 'pushable'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { caster(mb, sx * 0.34, sz * 0.22, 0.04); mb.cylinder(sx * 0.34, 0.08, sz * 0.22, 0.012, 1.14, 6, 'chrome'); }
    for (const y of [0.18, 0.62, 1.06]) { mb.box(0, y, 0, 0.74, 0.02, 0.5, 'chrome', { color: 0xd8dce0 }); }
    mb.cylinderX(0, 1.22, 0.24, 0.014, 0.74, 6, 'chrome');
    for (const [y, n] of [[0.2, 6], [0.64, 6], [1.08, 4]] as [number, number][]) {
      for (let i = 0; i < n; i++) {
        const x = -0.27 + (i % 3) * 0.27, row = Math.floor(i / 3);
        mb.cylinderZ(x, y + 0.09 + row * 0.15, 0, 0.09, 0.44, 12, 'zr_towel', { color: i === 4 ? 0xe8f0ff : 0xffffff });
      }
    }
    mb.push().translate(0.0, 1.08, 0.18).rotateY(0.2); mb.box(0, 0, 0, 0.3, 0.06, 0.16, 'zr_towel', { fit: true, color: 0xd8e8ff }); mb.pop();
  },
});

defObj({
  key: 'zr_pl_float_rack', name: 'Float Rack', w: 2, d: 1, height: 1.6, block: 'low', movable: 25,
  sound: 'plastic', hp: 50, container: { capacity: 8, kind: 'shelf', loot: 'pool_storage' },
  desc: 'A rack of kickboards, a stack of pool noodles and a rubber ring, all in the colours of a summer that never happened here.',
  tags: [...T('pools'), 'rack', 'floats'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * 0.72, 0, sz * 0.22, 0.04, 1.5, 0.04, 'plastic_white', { color: 0xe8ecf0 });
    for (const y of [0.1, 0.7, 1.3]) for (const sz of [-1, 1]) mb.box(0, y, sz * 0.22, 1.48, 0.04, 0.04, 'plastic_white', { color: 0xe8ecf0 });
    for (const y of [0.1, 0.7]) for (let i = 0; i < 5; i++) mb.box(-0.6 + i * 0.3, y + 0.04, 0, 0.04, 0.02, 0.46, 'plastic_white', { color: 0xd8dce0 });
    // kickboards on the bottom shelf, noodles across the middle, a ring and a ball on top
    for (let i = 0; i < 7; i++) { mb.push().translate(-0.5 + i * 0.16, 0.14, 0).rotateZ(0.2); mb.box(0, 0, 0, 0.04, 0.44, 0.3, 'plastic_blue', { color: [0x2a8ad8, 0xf0c020, 0xd8302a, 0x3ab86a][i % 4] }); mb.pop(); }
    for (let i = 0; i < 6; i++) mb.cylinderX(0, 0.8 + (i >> 1) * 0.1, -0.12 + (i % 2) * 0.24 - ((i >> 1) % 2) * 0.12, 0.05, 1.5, 8, 'plastic_blue', { color: [0xf06aa8, 0x6ad8e8, 0xf0e040, 0x8ae86a, 0xf08a3a, 0xb88ae8][i] });
    mb.push().translate(-0.3, 1.36, 0).rotateZ(0.0);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; mb.sphere(Math.cos(a) * 0.18, 0.08, Math.sin(a) * 0.18, 0.08, 6, 4, 'plastic_red', { color: k % 4 < 2 ? 0xf4f0e8 : 0xd8302a, sy: 0.9 }); }
    mb.pop();
    mb.sphere(0.4, 1.47, 0, 0.14, 12, 7, 'plastic_yellow', { color: 0xf0d040 });
  },
});

defObj({
  key: 'zr_pl_cooler', name: 'Kiosk Cooler', w: 1, d: 1, height: 0.6, block: 'low', movable: 18,
  sound: 'plastic', hp: 60, container: { capacity: 10, kind: 'cooler', loot: 'store_drinks', cooling: 'fridge' },
  desc: 'A red and white chest cooler, lid propped, cans and bottles in meltwater that never quite melts.',
  tags: [...T('pools'), 'cooler', 'drinks'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.7, 0.42, 0.42, { all: 'plastic_white', south: 'zr_cooler', north: 'zr_cooler' }, { color: 0xffffff, fit: { south: true, north: true } });
    mb.box(0, 0.4, 0, 0.66, 0.012, 0.38, 'glass', { color: 0xa8e0f0, emissive: 0.1 });
    for (let i = 0; i < 7; i++) { const x = -0.24 + (i % 4) * 0.16, z = i < 4 ? -0.08 : 0.08; mb.cylinder(x, 0.3, z, 0.03, 0.14, 8, i % 3 ? 'metal_brushed' : 'glass', { color: [0xc8221e, 0x3a9ae0, 0xf0dc70, 0x2a1a14][i % 4] }); }
    mb.push().translate(0, 0.42, -0.21).rotateX(-1.85); mb.box(0, 0, 0.21, 0.72, 0.06, 0.44, 'plastic_white', { color: 0xf4f4f0 }); mb.pop();
    for (const sx of [-1, 1]) mb.box(sx * 0.37, 0.3, 0, 0.04, 0.04, 0.16, 'plastic_white', { color: 0xc8c8c4 });
  },
});

defObj({
  key: 'zr_pl_tile_bench', name: 'Tiled Bench', w: 2, d: 1, height: 0.5, block: 'low', sit: true, movable: 0,
  sound: 'ceramic', hp: 200,
  disassemble: { tools: ['#hammer'], time: 30, yields: [['pool_tiles', 1, 2], ['stone', 1, 3]] },
  desc: 'A built bench clad in turquoise pool tile, a darker stripe along its lip, damp in the grout. Cool to sit on.',
  tags: [...T('pools'), 'bench', 'seat', 'tile'],
  model: (mb) => {
    mb.box(0, 0, 0, 1.7, 0.42, 0.5, 'tile_pool', { color: 0xc8f0f0 });
    mb.box(0, 0.42, 0, 1.76, 0.05, 0.56, 'tile_pool_blue', { color: 0xffffff });
    mb.box(0, 0.0, 0.252, 1.7, 0.06, 0.006, 'tile_pool_deep', { bevel: false });
    mb.push().translate(0.5, 0.47, 0.05).rotateY(0.3); mb.box(0, 0, 0, 0.36, 0.03, 0.24, 'zr_towel', { fit: true, color: 0xffe0e0 }); mb.pop();
  },
});

// ============================================================ the parking levels
defObj({
  key: 'zr_pk_tyre_stack', name: 'Tyre Stack', height: 1.05, block: 'solid', movable: 40,
  sound: 'plastic', hp: 150, flammable: 0.4,
  disassemble: { tools: ['#knife'], time: 20, yields: [['rubber_hose', 0, 1], ['plastic_scrap', 2, 4]] },
  desc: 'Four tyres stacked in the corner of a bay, a fifth leaned against them, a chalked number on each that counts down.',
  tags: [...T('parking'), 'tyres'],
  model: (mb) => {
    for (let i = 0; i < 4; i++) {
      mb.push().translate((i % 2) * 0.02, i * 0.22, (i % 2 ? -0.01 : 0.01)).rotateY(i * 0.4);
      mb.cylinder(0, 0, 0, 0.32, 0.21, 16, 'zr_tread');
      mb.cylinder(0, 0.205, 0, 0.3, 0.01, 16, 'rubber_black', { color: 0x2a2a2e });
      mb.cylinder(0, 0.21, 0, 0.18, 0.004, 14, 'metal_dark', { color: 0x0e0e10 });
      mb.box(0.24, 0.1, 0.18, 0.06, 0.04, 0.004, 'plastic_white', { color: 0xf4f4f0, bevel: false });
      mb.pop();
    }
    mb.push().translate(0.0, 0.31, 0.38).rotateX(-1.35); mb.cylinder(0, 0, 0, 0.3, 0.2, 16, 'zr_tread'); mb.cylinder(0, -0.002, 0, 0.17, 0.204, 12, 'chrome', { color: 0xa8acb0 }); mb.pop();
  },
});

defObj({
  key: 'zr_pk_oil_drum', name: 'Oil Drum', height: 1.0, block: 'solid', movable: 70,
  sound: 'metal', hp: 160, flammable: 0.6, container: { capacity: 6, kind: 'bin', loot: 'garage_shelf' },
  desc: 'A blue steel drum of engine oil on a drip tray, a hand pump in the bung and a funnel hung on it. The tray is full.',
  tags: [...T('parking'), 'drum', 'oil'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.8, 0.08, 0.8, 'metal_dark', { color: 0x3a3a3e });
    mb.box(0, 0.075, 0, 0.72, 0.004, 0.72, 'glass_dark', { color: 0x1a140a });
    mb.cylinder(0, 0.08, 0, 0.29, 0.86, 18, 'metal_painted_green', { color: 0x2a5ab0 });
    for (const y of [0.08, 0.36, 0.64, 0.92]) mb.cylinder(0, y, 0, 0.3, 0.025, 18, 'metal_painted_green', { color: 0x1e4a90 });
    mb.cylinder(0, 0.94, 0, 0.27, 0.01, 18, 'metal_dark', { color: 0x3a4a6a });
    mb.cylinder(0.12, 0.95, 0.06, 0.03, 0.5, 8, 'metal_brushed');
    mb.box(0.12, 1.42, 0.06, 0.18, 0.03, 0.03, 'metal_brushed');
    mb.box(0.2, 1.3, 0.06, 0.02, 0.12, 0.02, 'metal_brushed');
    mb.push().translate(0.25, 1.3, 0.06).rotateZ(-0.8); mb.cylinder(0, 0, 0, 0.012, 0.18, 6, 'rubber_black'); mb.pop();
    mb.cylinder(-0.3, 0.6, 0, 0.012, 0.1, 6, 'metal_brushed', { color: 0xf0c020, rTop: 0.07 });
    mb.box(-0.15, 0.4, 0.27, 0.22, 0.2, 0.004, 'plastic_white', { color: 0xf0c020, bevel: false });
  },
});

defObj({
  key: 'zr_pk_pay_station', name: 'Pay Station', height: 1.7, block: 'solid', movable: 0, power: true,
  sound: 'metal', hp: 220,
  light: { color: 0x6ae88a, intensity: 0.25, radius: 1.8, y: 1.3, kind: 'screen', power: true, flicker: 0.05 },
  disassemble: { tools: ['#screwdriver'], time: 40, skill: 'electrical', yields: [['electronics_scrap', 2, 4], ['coins', 1, 3], ['scrap_metal', 2, 4]] },
  desc: 'A yellow pay station on a concrete plinth: a green screen, a keypad, a ticket slot and a coin chute. The fee is your floor number.',
  tags: [...T('parking'), 'machine', 'electronics'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.5, 0.12, 0.4, 'concrete_garage');
    mb.box(0, 0.12, -0.02, 0.44, 1.4, 0.34, 'metal_painted_green', { color: 0xe8b020 });
    mb.push().translate(0, 1.52, -0.02).rotateX(0.0); mb.box(0, 0, 0, 0.48, 0.1, 0.4, 'metal_painted_green', { color: 0xc8901a }); mb.pop();
    mb.box(0, 1.16, 0.152, 0.34, 0.26, 0.012, 'metal_dark', { color: 0x1a1e22 });
    mb.box(0, 1.2, 0.16, 0.26, 0.18, 0.006, { south: 'zr_pay_screen', all: 'glass_dark' }, { fit: { south: true }, emissive: 0.9 });
    mb.box(-0.08, 0.86, 0.16, 0.14, 0.18, 0.012, 'zr_keypad', { fit: true });
    mb.box(0.11, 0.92, 0.155, 0.12, 0.08, 0.03, 'chrome');
    mb.box(0.11, 0.94, 0.172, 0.08, 0.008, 0.004, 'plastic_black');
    mb.box(0.11, 0.8, 0.155, 0.1, 0.06, 0.03, 'chrome');
    mb.box(0, 0.42, 0.16, 0.24, 0.12, 0.04, 'chrome');
    mb.box(0, 0.44, 0.182, 0.2, 0.06, 0.004, 'plastic_black');
    mb.box(0, 1.42, 0.155, 0.3, 0.06, 0.006, 'plastic_white', { color: 0x1a5ab0, bevel: false });
  },
});

defObj({
  key: 'zr_pk_cones', name: 'Cones and Barrier', w: 2, d: 1, height: 1.1, block: 'low', movable: 10,
  sound: 'plastic', hp: 40,
  desc: 'Three traffic cones and a striped A-frame barrier closing a bay. Whatever was parked here has been towed somewhere further down.',
  tags: [...T('parking'), 'cones', 'barrier'],
  model: (mb) => {
    const cone = (x: number, z: number, tilt = 0) => {
      mb.push().translate(x, 0, z).rotateZ(tilt);
      mb.box(0, 0, 0, 0.34, 0.03, 0.34, 'rubber_black', { color: 0x2a2a2e });
      mb.cylinder(0, 0.03, 0, 0.13, 0.66, 12, 'plastic_red', { color: 0xf06a1a, rTop: 0.02 });
      for (const [y, r] of [[0.25, 0.1], [0.42, 0.072]] as [number, number][]) mb.cylinder(0, y, 0, r + 0.003, 0.08, 12, 'plastic_white', { color: 0xf8f8f4, rTop: r - 0.008 });
      mb.pop();
    };
    cone(-0.75, 0.2); cone(0.75, 0.2); cone(0.0, 0.32);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mb.push().translate(sx * 0.55, 0, sz * 0.1 - 0.15).rotateX(-sz * 0.2); mb.box(0, 0, 0, 0.04, 1.0, 0.04, 'plastic_white', { color: 0xf4f4f0 }); mb.pop(); }
    for (const sz of [-1, 1]) { mb.push().translate(0, 0.72, -0.15 + sz * 0.035).rotateX(-sz * 0.2); mb.box(0, 0, 0, 1.2, 0.2, 0.02, 'zr_chevron', { fit: true }); mb.pop(); }
  },
});

defObj({
  key: 'zr_pk_engine_hoist', name: 'Engine Hoist', w: 2, d: 1, height: 2.0, block: 'low', movable: 60,
  sound: 'metal', hp: 220,
  disassemble: { tools: ['#wrench'], time: 45, skill: 'mechanics', yields: [['scrap_metal', 4, 7], ['wire', 1, 2], ['machine_oil', 0, 1]] },
  desc: 'A red engine crane on casters, its boom out and a chain hanging from the hook, a block of something heavy wrapped in a tarp on the floor beneath.',
  tags: [...T('parking'), 'hoist', 'tool'],
  model: (mb) => {
    const R = 'metal_painted_green', C = { color: 0xc82a22 };
    for (const sz of [-1, 1]) { mb.box(0.05, 0.06, sz * 0.3, 1.4, 0.08, 0.08, R, C); caster(mb, 0.7, sz * 0.3, 0.05); caster(mb, -0.6, sz * 0.3, 0.05); }
    mb.box(-0.6, 0.06, 0, 0.1, 0.08, 0.68, R, C);
    mb.box(-0.55, 0.14, 0, 0.12, 1.5, 0.12, R, C);
    mb.push().translate(-0.55, 1.6, 0).rotateZ(-0.12); mb.box(0.55, 0, 0, 1.3, 0.1, 0.1, R, C); mb.pop();
    // the ram, the hook and chain, the tarp-wrapped block
    mb.push().translate(-0.48, 0.6, 0).rotateZ(-0.55); mb.cylinder(0, 0, 0, 0.04, 0.7, 10, 'metal_dark', { color: 0x2a2a2e }); mb.cylinder(0, 0.7, 0, 0.025, 0.4, 8, 'chrome'); mb.pop();
    mb.box(-0.42, 0.5, 0.08, 0.04, 0.3, 0.04, 'chrome');
    for (let i = 0; i < 9; i++) { mb.push().translate(0.62, 1.42 - i * 0.07, 0).rotateY(i % 2 ? Math.PI / 2 : 0); mb.box(0, 0, 0, 0.04, 0.07, 0.012, 'metal_dark', { color: 0x5a5e62 }); mb.pop(); }
    mb.push().translate(0.62, 0.74, 0); mb.cylinderZ(0, 0, 0, 0.04, 0.02, 8, 'metal_brass', { color: 0xc8a020 }); mb.pop();
    mb.box(0.62, 0, 0, 0.5, 0.32, 0.4, 'fabric_blue', { color: 0x3a5a8a });
    mb.box(0.62, 0.32, 0, 0.42, 0.04, 0.34, 'fabric_blue', { color: 0x2a4a7a });
  },
});

// ============================================================ the mall
defObj({
  key: 'zr_ml_food_table', name: 'Food Court Table', w: 2, d: 2, height: 0.8, block: 'table', surface: 0.74, movable: 0,
  sound: 'plastic', hp: 120, container: { capacity: 6, kind: 'counter', loot: 'mall_trash' },
  desc: 'A round laminate table with four swivel seats fixed to it, a tray of half-finished fries and a shake. Every table in the court is the same table.',
  tags: [...T('mall'), 'table', 'food'],
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.3, 0.02, 12, 'metal_brushed');
    mb.cylinder(0, 0.02, 0, 0.05, 0.7, 10, 'chrome');
    mb.cylinder(0, 0.72, 0, 0.48, 0.03, 18, 'p_formica', { color: 0xf0e8d8 });
    mb.cylinder(0, 0.715, 0, 0.485, 0.01, 18, 'chrome');
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      mb.push().rotateY(a);
      mb.box(0, 0.06, 0.4, 0.06, 0.04, 0.8, 'chrome');
      mb.cylinder(0, 0.06, 0.78, 0.03, 0.36, 8, 'chrome');
      mb.cylinder(0, 0.42, 0.78, 0.18, 0.05, 14, 'plastic_red', { color: 0xf0a020 });
      mb.pop();
    }
    mb.box(0.08, 0.75, 0.06, 0.4, 0.02, 0.3, 'plastic_red', { color: 0xc8302a });
    mb.cylinder(0.0, 0.77, 0.06, 0.035, 0.1, 6, 'paper', { color: 0xd8282a, rTop: 0.046 });
    for (let i = 0; i < 8; i++) mb.box(-0.01 + (i % 3) * 0.012, 0.86, 0.05 + (i % 2) * 0.01, 0.006, 0.06, 0.006, 'zr_fry_well', { color: 0xffffff, bevel: false });
    mb.cylinder(0.18, 0.77, 0.08, 0.035, 0.14, 8, 'paper', { color: 0xf8b8d0, rTop: 0.042 });
    mb.sphere(0.18, 0.91, 0.08, 0.042, 8, 4, 'glass', { color: 0xf8f8ff, sy: 0.8 });
    mb.push().translate(0.17, 0.92, 0.08).rotateZ(0.2); mb.cylinder(0, 0, 0, 0.004, 0.1, 5, 'plastic_red', { color: 0xf4f4f0 }); mb.pop();
  },
});

defObj({
  key: 'zr_ml_fry_station', name: 'Fry Station', w: 2, d: 1, height: 1.7, block: 'solid', movable: 0, power: true, hum: 'fridge',
  sound: 'metal', hp: 200, heat: 'stove',
  light: { color: 0xffa040, intensity: 0.55, radius: 2.6, y: 1.35, kind: 'bulb', power: true },
  disassemble: { tools: ['#wrench'], time: 40, skill: 'mechanics', yields: [['scrap_metal', 4, 6], ['wire', 1, 3], ['cooking_oil', 0, 1]] },
  desc: 'A stainless fry station: two baskets hung over the oil, a well of fries under an orange heat lamp, a salt shaker the size of a fist.',
  tags: [...T('mall'), 'kitchen', 'stove'],
  model: (mb) => {
    const z0 = -0.1;
    mb.box(0, 0, z0, 1.5, 0.9, 0.6, 'metal_brushed', { color: 0xd8dce0 });
    mb.box(0, 0.9, z0, 1.54, 0.03, 0.64, 'metal_brushed', { color: 0xe8ecf0 });
    for (const x of [-0.5, 0.0]) { mb.box(x, 0.88, z0, 0.42, 0.02, 0.44, 'glass_dark', { color: 0xc8901a, emissive: 0.15 }); }
    for (const x of [-0.55, -0.05]) { mb.push().translate(x, 0.95, z0 + 0.02).rotateX(-0.3); mb.box(0, 0, 0, 0.3, 0.14, 0.26, 'p_cart_wire', { color: 0xc8ccd0 }); mb.box(0, 0.07, 0.22, 0.03, 0.03, 0.24, 'plastic_black'); mb.pop(); }
    // the well of fries under the lamp
    mb.box(0.5, 0.88, z0, 0.44, 0.08, 0.44, 'metal_brushed', { color: 0xc8ccd0 });
    mb.box(0.5, 0.94, z0, 0.4, 0.02, 0.4, 'zr_fry_well', { fit: true });
    mb.box(0.5, 1.4, z0, 0.5, 0.06, 0.4, 'metal_brushed');
    mb.box(0.5, 1.39, z0, 0.42, 0.012, 0.3, 'white', { color: 0xff9a40, emissive: 1.3 });
    for (const sx of [-1, 1]) mb.box(0.5 + sx * 0.23, 0.93, z0 - 0.18, 0.03, 0.47, 0.03, 'chrome');
    mb.cylinder(0.3, 0.93, z0 + 0.24, 0.04, 0.16, 8, 'glass', { color: 0xf4f4f0 }); mb.cylinder(0.3, 1.09, z0 + 0.24, 0.042, 0.04, 8, 'chrome');
    for (let i = 0; i < 3; i++) mb.cylinder(0.65 - i * 0.06, 0.93, z0 + 0.25, 0.03, 0.08, 8, 'paper', { color: 0xd8282a, rTop: 0.04 });
    mb.box(0, 0.2, z0 + 0.302, 1.4, 0.5, 0.008, 'metal_brushed', { color: 0xc8ccd0 });
    for (const x of [-0.45, 0.45]) mb.box(x, 0.46, z0 + 0.31, 0.2, 0.02, 0.02, 'chrome');
  },
});

defObj({
  key: 'zr_ml_fountain', name: 'Tiered Fountain', w: 2, d: 2, height: 1.6, block: 'solid', movable: 0,
  sound: 'ceramic', hp: 300, water: { capacity: 200, tainted: true },
  desc: 'A three-tier fountain in a round basin of blue tile, coins on the bottom. The water runs. Nobody has found where it comes from.',
  tags: [...T('mall'), 'fountain', 'water'],
  model: (mb) => {
    mb.cylinder(0, 0, 0, 0.92, 0.42, 20, 'tile_pool_blue', { color: 0xffffff });
    mb.cylinder(0, 0.42, 0, 0.95, 0.06, 20, 'marble', { color: 0xf0ece4 });
    mb.cylinder(0, 0.38, 0, 0.86, 0.01, 20, 'zr_water', { emissive: 0.15 });
    for (let i = 0; i < 14; i++) { const a = ph(i, 1, 9340) * 6.28, r = 0.2 + ph(i, 2, 9340) * 0.6; mb.cylinder(Math.cos(a) * r, 0.37, Math.sin(a) * r, 0.012, 0.004, 6, i % 3 ? 'metal_brass' : 'chrome'); }
    mb.cylinder(0, 0.38, 0, 0.1, 0.7, 12, 'marble', { color: 0xf0ece4, rTop: 0.07 });
    for (const [y, r] of [[0.9, 0.48], [1.28, 0.28]] as [number, number][]) {
      mb.cylinder(0, y, 0, r * 0.5, 0.08, 16, 'marble', { color: 0xf0ece4, rTop: r });
      mb.cylinder(0, y + 0.08, 0, r, 0.03, 16, 'marble', { color: 0xe8e4dc });
      mb.cylinder(0, y + 0.07, 0, r - 0.03, 0.012, 16, 'zr_water', { emissive: 0.15 });
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; mb.box(Math.cos(a) * (r + 0.01), y - 0.15, Math.sin(a) * (r + 0.01), 0.02, 0.22, 0.02, 'glass', { color: 0xc8f4ff, emissive: 0.3 }); }
    }
    mb.cylinder(0, 1.11, 0, 0.06, 0.18, 10, 'marble', { color: 0xf0ece4 });
    mb.sphere(0, 1.48, 0, 0.07, 10, 6, 'marble', { color: 0xf0ece4 });
    mb.cylinder(0, 1.54, 0, 0.012, 0.08, 6, 'glass', { color: 0xc8f4ff, emissive: 0.4 });
  },
});

defObj({
  key: 'zr_ml_photo_booth', name: 'Photo Booth', w: 1, d: 1, height: 2.1, block: 'solid', movable: 0, power: true, hum: 'vending',
  sound: 'metal', hp: 160,
  light: { color: 0xfff0d8, intensity: 0.4, radius: 2.2, y: 1.5, kind: 'bulb', power: true, flicker: 0.1 },
  disassemble: { tools: ['#screwdriver'], time: 35, skill: 'electrical', yields: [['electronics_scrap', 2, 4], ['scrap_metal', 2, 4], ['glass_shard', 1, 2], ['wire', 1, 2]] },
  desc: 'A photo booth with its curtain half drawn and a strip in the delivery slot: four frames, the booth\'s stool, empty, getting closer.',
  tags: [...T('mall'), 'booth', 'electronics'],
  model: (mb) => {
    mb.box(0, 0, -0.05, 0.9, 1.96, 0.8, 'metal_painted_green', { color: 0x2a4a6a });
    mb.box(0, 1.96, -0.05, 0.94, 0.14, 0.84, 'plastic_white', { color: 0xf4f0e8, emissive: 0.4 });
    for (let i = 0; i < 8; i++) mb.sphere(-0.4 + i * 0.115, 2.03, 0.375, 0.02, 6, 4, 'white', { color: 0xfff0b0, emissive: 1.2 });
    // the doorway, the curtain drawn half across on a rail, the stool inside
    mb.box(0.12, 0.1, 0.352, 0.5, 1.6, 0.004, 'metal_dark', { color: 0x0e0e12 });
    mb.cylinderX(0.12, 1.72, 0.37, 0.01, 0.56, 6, 'chrome');
    for (let i = 0; i < 6; i++) mb.box(0.32 - i * 0.045, 0.2, 0.37 + (i % 2) * 0.02, 0.05, 1.5, 0.012, 'zr_booth_curtain', { fit: true });
    mb.cylinder(0.05, 0.1, 0.1, 0.12, 0.04, 10, 'plastic_red', { color: 0xc8302a });
    mb.cylinder(0.05, 0.1, 0.1, 0.02, 0.44, 6, 'chrome');
    mb.cylinder(0.05, 0.5, 0.1, 0.15, 0.06, 12, 'plastic_red', { color: 0xc8302a });
    // the side panel: sample photo frames (blank), the coin slot and the delivery slot with its strip
    mb.box(-0.3, 0.9, 0.352, 0.24, 0.6, 0.006, 'plastic_white', { color: 0xf4f0e8 });
    for (let k = 0; k < 4; k++) mb.box(-0.3, 0.96 + k * 0.13, 0.356, 0.14, 0.1, 0.004, 'zr_photo_strip', { fit: true });
    mb.box(-0.3, 0.7, 0.36, 0.1, 0.1, 0.03, 'chrome');
    mb.box(-0.3, 0.46, 0.36, 0.14, 0.04, 0.03, 'chrome');
    mb.box(-0.3, 0.38, 0.375, 0.05, 0.16, 0.003, 'zr_photo_strip', { fit: true });
  },
});

installZoneDecor();
