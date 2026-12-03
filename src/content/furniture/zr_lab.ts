// World stream — ROUND 30 FURNITURE, THE INSTITUTE: fourteen pieces in the Meridian Institute's own kit (green enamel,
// yellow machine trim, worn steel, brass, glass): a fume hood, a centrifuge cart, a specimen fridge, a drafting table,
// an oscilloscope cart, a coffee station (night coffee from the grow room), a tea trolley (hush mint), a safety
// shower, a cast-iron radiator, a valve radio, a pipe manifold of brass valves and gauges, a gurney, an aquarium and a
// plan chest. Their first home is the runs: Facility 4, the hospital, the offices, the stations' staff rooms and the
// rest (src/world/gen/zrDecor.ts), found, searched, carried and taken apart like any furniture. In the lab they are
// researched on the lattice's Decor deck (src/game/facilityTree.ts, fd_* nodes) and delivered into a room
// (src/ui/menus/deco/deliver.ts, the world model itself through ../../ui/menus/front/build/props3d.ts world()).
import { defObj } from '../../world/objects';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { ph } from '../../gfx/pixel';
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { WZ, caster, crtGlass } from './a_lib';

type MB = ModelBuilder;
const GREEN = 0x5a8a6a, GREEN_DK = 0x3a6a4e, YELLOW = 0xe8c030;

addTextureModule(() => {
  const A = atlas();
  // an oscilloscope's green trace on its graticule
  A.add('zr_scope', 12, 10, (pc) => {
    pc.wrap = false; pc.fill(0x0a1a12);
    for (let x = 0; x < 12; x += 3) for (let y = 0; y < 10; y++) pc.set(x, y, 0x1a3a26);
    for (let y = 0; y < 10; y += 3) for (let x = 0; x < 12; x++) pc.set(x, y, 0x1a3a26);
    for (let x = 0; x < 12; x++) pc.set(x, Math.round(5 + Math.sin(x * 0.9) * 3), 0x8affa8);
    crtGlass(pc, 0, 0, 12, 10, 0x061008, 0.35, false);
  });
  // a gauge dial: white face, red sector, needle
  A.add('zr_gauge', 10, 10, (pc) => {
    pc.wrap = false; pc.clear();
    pc.each((x, y) => { const d = Math.hypot(x + 0.5 - 5, y + 0.5 - 5); if (d < 5) pc.set(x, y, d > 4.2 ? 0x2a2a2e : 0xf4f0e4); });
    for (let a = 0.6; a < 1.3; a += 0.12) pc.set(Math.round(5 + Math.cos(a) * 3.4 - 0.5), Math.round(5 - Math.sin(a) * 3.4 - 0.5), 0xc8221e);
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1 - k / 6); pc.set(Math.round(5 + Math.cos(a) * 3.6 - 0.5), Math.round(5 - Math.sin(a) * 3.6 - 0.5), 0x2a2a2e); }
    pc.line(5, 5, 3, 2, 0x1a1a1a);
  });
  // a blueprint sheet: white lines on blue
  A.add('zr_blueprint', 24, 16, (pc) => {
    pc.wrap = false; pc.fill(0x1e4a8a);
    for (let x = 0; x < 24; x += 4) for (let y = 0; y < 16; y++) if (y % 2) pc.set(x, y, 0x2e5a9a);
    pc.strokeRect(1, 1, 22, 14, 0xd8e8ff); pc.strokeRect(4, 4, 10, 7, 0xe8f0ff);
    pc.line(14, 7, 20, 7, 0xe8f0ff); pc.line(20, 4, 20, 11, 0xe8f0ff); pc.circle(9, 7, 2, 0xa8c8f0);
    pc.rect(16, 12, 6, 2, 0xe8f0ff);
  });
  // aquarium: water, gravel, weed
  A.add('zr_aqua', 16, 12, (pc) => {
    pc.wrap = false;
    pc.each((x, y) => pc.set(x, y, y > 9 ? (ph(x, y, 9401) < 0.5 ? 0xc8b088 : 0x8a7a5a) : ph(x, y, 9402) < 0.06 ? 0xe8fcff : y < 2 ? 0x8ad8e8 : 0x3aa8c0));
    for (const x of [2, 3, 12]) for (let y = 4; y < 10; y++) if ((x + y) % 2 === 0 || x === 3) pc.set(x + (y % 3 === 0 ? 1 : 0), y, 0x3a9a4a);
  });
  // a radio dial strip, amber lit
  A.add('zr_radio_dial', 16, 4, (pc) => { pc.wrap = false; pc.fill(0xf0c060); for (let x = 1; x < 16; x += 2) pc.set(x, 1, 0x6a3a14); pc.vline(9, 0, 3, 0xc8221e); pc.hline(0, 15, 3, 0xc88a30); });
  // radio grille cloth
  A.add('zr_grille', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y) % 2 ? 0xb89a6a : 0xa8885a)); });
  // a percolator's chalkboard menu is text; instead a tin of night coffee (label, no words)
  A.add('zr_coffee_tin', 12, 8, (pc) => { pc.wrap = true; pc.fill(0x2a1810); pc.rect(0, 2, 12, 4, 0xc8a040); for (let x = 1; x < 12; x += 3) pc.set(x, 3, 0x8a1a14); pc.set(5, 4, 0x6a3a1e); pc.set(6, 4, 0x6a3a1e); });
  // a hazard stripe in the Institute's yellow
  A.add('zr_hazard_y', 16, 4, (pc) => { pc.each((x, y) => pc.set(x, y, ((x + y) >> 1) % 2 ? 0x2a2a2a : 0xe8c030)); });
  // specimen jars through a fridge door
  A.add('zr_specimen', 8, 12, (pc) => { pc.wrap = false; pc.fill(0xd8ecd0); pc.ellipse(4, 6, 2.5, 3.5, 0xb8a888); pc.ellipse(4, 5, 1.5, 2, 0x8a6a5a); pc.set(3, 4, 0xe8d8c8); pc.hline(0, 7, 0, 0xf0f8f0); });
});

// ============================================================ helpers
const T = ['zr', 'deco', 'lab', 'institute'];
function trim(mb: MB, x: number, y: number, z: number, w: number) { mb.box(x, y, z, w, 0.03, 0.012, 'zr_hazard_y', { bevel: false }); }
function gauge(mb: MB, x: number, y: number, z: number, r = 0.06) {
  mb.cylinderZ(x, y, z, r, 0.03, 12, 'metal_brass');
  mb.cylinderZ(x, y, z + 0.016, r * 0.86, 0.004, 12, { sides: 'metal_brass', top: 'zr_gauge', bottom: 'zr_gauge' }, { fit: true });
}
function valveWheel(mb: MB, x: number, y: number, z: number, r = 0.07, col = 0xc8221e) {
  mb.cylinderZ(x, y, z, 0.014, 0.06, 6, 'metal_brass');
  for (let k = 0; k < 5; k++) { mb.push().translate(x, y, z + 0.03).rotateZ(k * 1.2566); mb.box(0, r / 2, 0, 0.01, r, 0.01, 'metal_painted_green', { color: col }); mb.pop(); }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; mb.box(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.03, 0.032, 0.032, 0.018, 'metal_painted_green', { color: col }); }
}

// ============================================================ the pieces
defObj({
  key: 'zr_lab_fume_hood', name: 'Fume Hood', w: 2, d: 1, height: 2.3, block: 'solid', movable: 0, power: true, hum: 'machine',
  sound: 'metal', hp: 220, surface: 0.92, container: { capacity: 10, kind: 'cabinet', loot: 'lab_cabinet' },
  light: { color: 0xf0f8ff, intensity: 0.55, radius: 2.6, y: 1.8, kind: 'fluoro', power: true },
  disassemble: { tools: ['#screwdriver'], time: 45, skill: 'mechanics', yields: [['scrap_metal', 3, 5], ['glass_pane', 1, 2], ['fluoro_tube', 0, 1], ['brass_fittings', 0, 1]] },
  desc: 'An enamel fume hood with its glass sash half up, a fan ticking in the duct, glassware boiling quietly over a burner nobody lit.',
  tags: [...T, 'hood', 'research'],
  model: (mb) => {
    const z0 = -0.12;
    mb.box(0, 0, z0, 1.6, 0.86, 0.66, 'metal_painted_green', { color: GREEN });
    for (const x of [-0.4, 0.4]) { mb.box(x, 0.08, z0 + 0.332, 0.72, 0.7, 0.012, 'metal_painted_green', { color: GREEN_DK }); mb.box(x, 0.7, z0 + 0.345, 0.2, 0.025, 0.02, 'chrome'); }
    mb.box(0, 0.86, z0, 1.66, 0.06, 0.7, 'stone_rough', { color: 0x3a3e40 });
    // the hood: side walls, the back, the top with the duct, the sash
    for (const sx of [-1, 1]) mb.box(sx * 0.79, 0.92, z0, 0.08, 1.06, 0.66, 'metal_painted_green', { color: GREEN });
    mb.box(0, 0.92, z0 - 0.31, 1.5, 1.06, 0.04, 'tile_white', { color: 0xf0f4f0 });
    mb.box(0, 1.98, z0, 1.66, 0.22, 0.7, 'metal_painted_green', { color: GREEN });
    trim(mb, 0, 2.06, z0 + 0.352, 1.6);
    mb.box(0, 1.94, z0 + 0.02, 1.4, 0.02, 0.4, 'white', { color: 0xf4f8ff, emissive: 1.0 });
    mb.cylinder(0.3, 2.2, z0 - 0.1, 0.16, 0.4, 12, 'metal_brushed', { color: 0xb8bcc0 });
    mb.box(0, 1.38, z0 + 0.33, 1.5, 0.56, 0.02, 'glass', { color: 0xe8f4f0 });
    mb.box(0, 1.38, z0 + 0.335, 1.52, 0.04, 0.04, 'chrome');
    for (const sx of [-1, 1]) mb.box(sx * 0.3, 1.4, z0 + 0.36, 0.12, 0.025, 0.03, 'chrome');
    // inside: a ring stand and flask over a burner, beakers, a rack of tubes
    mb.cylinder(-0.35, 0.92, z0 - 0.05, 0.08, 0.02, 10, 'metal_dark');
    mb.cylinder(-0.35, 0.94, z0 - 0.05, 0.02, 0.1, 8, 'chrome');
    mb.cylinder(-0.35, 1.04, z0 - 0.05, 0.022, 0.02, 8, 'white', { color: 0x6ab0ff, emissive: 1.4 });
    mb.cylinder(-0.5, 0.92, z0 - 0.15, 0.008, 0.5, 6, 'chrome');
    mb.cylinderX(-0.42, 1.16, z0 - 0.05, 0.006, 0.18, 6, 'chrome');
    mb.sphere(-0.35, 1.16, z0 - 0.05, 0.07, 10, 6, 'glass', { color: 0xc8f0d0 });
    mb.cylinder(-0.35, 1.21, z0 - 0.05, 0.02, 0.12, 8, 'glass', { color: 0xe8f8f0 });
    for (const [x, c, h] of [[0.0, 0xf0c060, 0.12], [0.12, 0x8ad8a8, 0.09], [0.22, 0xe8f0ff, 0.15]] as [number, number, number][]) mb.cylinder(x, 0.92, z0 + 0.05, 0.04, h, 10, 'glass', { color: c });
    mb.box(0.45, 0.92, z0 - 0.1, 0.3, 0.06, 0.08, 'plastic_white', { color: 0xf4f4f0 });
    for (let i = 0; i < 6; i++) mb.cylinder(0.34 + i * 0.045, 0.94, z0 - 0.1, 0.012, 0.14, 6, 'glass', { color: [0xf0a0a0, 0xa0f0b0, 0xa0c0f0, 0xf0e0a0, 0xe0a0f0, 0xf4f4f4][i] });
  },
});

defObj({
  key: 'zr_lab_centrifuge', name: 'Centrifuge Cart', height: 1.2, block: 'low', movable: 50, power: true, hum: 'machine',
  sound: 'metal', hp: 140,
  disassemble: { tools: ['#screwdriver'], time: 30, skill: 'electrical', yields: [['electronics_scrap', 2, 3], ['scrap_metal', 2, 4], ['wire', 1, 2]] },
  desc: 'A benchtop centrifuge on a steel cart, its lid domed and its timer still turning, a rack of spun samples beside it.',
  tags: [...T, 'centrifuge', 'research'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { caster(mb, sx * 0.3, sz * 0.24, 0.035); mb.cylinder(sx * 0.3, 0.07, sz * 0.24, 0.014, 0.66, 6, 'chrome'); }
    for (const y of [0.2, 0.72]) mb.box(0, y, 0, 0.66, 0.025, 0.54, 'metal_brushed', { color: 0xd0d4d8 });
    mb.box(0, 0.745, 0, 0.5, 0.2, 0.46, 'metal_painted_green', { color: 0xe8e4d8 });
    mb.box(0, 0.745, 0.232, 0.5, 0.06, 0.006, 'zr_hazard_y', { bevel: false });
    mb.cylinder(0, 0.945, -0.02, 0.19, 0.02, 16, 'metal_painted_green', { color: GREEN });
    mb.sphere(0, 0.96, -0.02, 0.17, 16, 6, 'glass', { color: 0xd8f0e8, sy: 0.4 });
    mb.cylinder(0, 0.96, -0.02, 0.12, 0.03, 12, 'chrome');
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; mb.cylinder(Math.cos(a) * 0.09, 0.97, -0.02 + Math.sin(a) * 0.09, 0.014, 0.04, 6, 'glass', { color: 0xf0c0c0 }); }
    mb.box(0.12, 0.8, 0.236, 0.14, 0.08, 0.008, 'glass_dark', { color: 0x2a3a2a });
    mb.box(0.12, 0.82, 0.241, 0.1, 0.04, 0.003, 'led_green', { emissive: 1.1 });
    for (const x of [-0.16, -0.08]) mb.cylinderZ(x, 0.84, 0.24, 0.022, 0.02, 10, 'plastic_black');
    mb.box(0, 0.225, 0, 0.36, 0.08, 0.2, 'plastic_white', { color: 0xf4f4f0 });
    for (let i = 0; i < 8; i++) mb.cylinder(-0.14 + i * 0.04, 0.24, 0, 0.012, 0.12, 6, 'glass', { color: i % 2 ? 0xf0d8a0 : 0xd0e8f8 });
  },
});

defObj({
  key: 'zr_lab_specimen_fridge', name: 'Specimen Fridge', height: 1.9, block: 'solid', movable: 70, power: true, hum: 'fridge',
  sound: 'metal', hp: 160, container: { capacity: 14, kind: 'fridge', loot: 'lab_cabinet', cooling: 'fridge' },
  light: { color: 0xd8f0ff, intensity: 0.4, radius: 2.2, y: 1.2, kind: 'fluoro', power: true },
  disassemble: { tools: ['#screwdriver'], time: 35, skill: 'mechanics', yields: [['scrap_metal', 3, 5], ['glass_pane', 1, 1], ['wire', 1, 2]] },
  desc: 'A glass-door fridge lit from inside: shelves of specimen jars, each labelled in a careful hand, one with its lid unscrewed.',
  tags: [...T, 'fridge', 'specimens'],
  model: (mb) => {
    const z0 = -0.08;
    mb.box(0, 0, z0, 0.76, 1.86, 0.66, 'metal_painted_green', { color: 0xf0eee6 });
    mb.box(0, 0.02, z0 + 0.332, 0.7, 0.18, 0.012, 'p_speaker_cloth', { color: 0x6a6e70 });
    mb.box(0, 0.22, z0 + 0.334, 0.7, 1.56, 0.03, 'chrome', { color: 0xc8ccd0 });
    mb.box(0, 0.25, z0 + 0.35, 0.64, 1.5, 0.006, 'glass', { color: 0xe0f4ff });
    mb.box(0.3, 0.7, z0 + 0.37, 0.03, 0.6, 0.03, 'chrome');
    mb.box(0, 1.8, z0 + 0.33, 0.7, 0.05, 0.012, 'zr_hazard_y', { bevel: false });
    mb.box(0, 1.7, z0, 0.62, 0.02, 0.5, 'white', { color: 0xf0f8ff, emissive: 1.0 });
    for (let r = 0; r < 4; r++) {
      const y = 0.3 + r * 0.36;
      mb.box(0, y, z0, 0.64, 0.015, 0.54, 'glass', { color: 0xe8f4f8 });
      for (let i = 0; i < 4; i++) {
        if (ph(i, r, 9410) < 0.15) continue;
        const x = -0.22 + i * 0.15, h = 0.16 + ph(i, r, 9411) * 0.1;
        mb.cylinder(x, y + 0.015, z0 + 0.05, 0.055, h, 10, 'glass', { color: 0xe8f8ec });
        mb.cylinder(x, y + 0.02, z0 + 0.05, 0.048, h - 0.03, 10, 'zr_specimen', { color: [0xffffff, 0xf0e0ff, 0xe0ffe8, 0xfff0d8][(i + r) % 4], fit: true });
        mb.cylinder(x, y + 0.015 + h, z0 + 0.05, 0.05, 0.02, 10, 'metal_brushed', { color: 0x3a3a40 });
      }
    }
  },
});

defObj({
  key: 'zr_lab_drafting_table', name: 'Drafting Table', w: 2, d: 1, height: 1.6, block: 'table', surface: 0.95, movable: 30,
  sound: 'wood', hp: 80, flammable: 0.6, container: { capacity: 6, kind: 'drawer', loot: 'office_drawer' },
  disassemble: { tools: ['#screwdriver'], time: 18, skill: 'carpentry', yields: [['plank', 1, 3], ['scrap_metal', 1, 2], ['paper', 2, 4]] },
  desc: 'A tilted drafting board on a cast stand, a parallel rule across a blueprint of this room, an anglepoise clamped to the corner.',
  tags: [...T, 'drafting', 'desk'],
  model: (mb) => {
    for (const sx of [-1, 1]) { mb.box(sx * 0.6, 0, 0, 0.06, 0.04, 0.6, 'metal_painted_green', { color: GREEN_DK }); mb.box(sx * 0.6, 0.04, 0, 0.05, 0.82, 0.05, 'metal_painted_green', { color: GREEN_DK }); }
    mb.cylinderX(0, 0.2, 0.1, 0.018, 1.2, 8, 'chrome');
    mb.box(0, 0.6, -0.15, 1.1, 0.14, 0.22, 'wood_light', { color: 0xd8b07a });
    for (const x of [-0.25, 0.25]) mb.box(x, 0.63, -0.039, 0.4, 0.08, 0.006, 'wood_light', { color: 0xc8a06a });
    mb.push().translate(0, 0.92, 0).rotateX(0.42);
    mb.box(0, 0, 0, 1.4, 0.04, 0.82, 'wood_light', { color: 0xe8d0a8 });
    mb.box(-0.05, 0.042, 0.0, 0.9, 0.002, 0.6, 'zr_blueprint', { fit: true, bevel: false });
    mb.box(0.32, 0.042, 0.1, 0.42, 0.003, 0.3, 'paper', { color: 0xf4f0e4, bevel: false });
    mb.box(0, 0.05, 0.12, 1.36, 0.012, 0.04, 'plastic_white', { color: 0xe8f0f4 });
    mb.box(0, 0.045, 0.42, 1.4, 0.03, 0.04, 'wood_light', { color: 0xc8a06a });
    for (let i = 0; i < 4; i++) mb.cylinderX(-0.5 + i * 0.06, 0.07, 0.42, 0.005, 0.15, 6, 'plastic_yellow', { color: [YELLOW, 0x2a6ac8, 0xc8221e, 0x2a2a2a][i] });
    mb.pop();
    // the anglepoise
    mb.cylinder(0.66, 1.0, -0.3, 0.04, 0.04, 8, 'metal_painted_green', { color: GREEN });
    mb.push().translate(0.66, 1.04, -0.3).rotateZ(0.5); mb.cylinder(0, 0, 0, 0.01, 0.45, 6, 'metal_painted_green', { color: GREEN }); mb.pop();
    mb.push().translate(0.44, 1.43, -0.3).rotateZ(-1.0); mb.cylinder(0, 0, 0, 0.01, 0.35, 6, 'metal_painted_green', { color: GREEN }); mb.pop();
    mb.push().translate(0.16, 1.24, -0.3).rotateZ(-0.6); mb.cylinder(0, -0.04, 0, 0.09, 0.14, 12, 'metal_painted_green', { color: GREEN, rTop: 0.04 }); mb.pop();
    mb.sphere(0.12, 1.2, -0.3, 0.05, 8, 5, 'white', { color: 0xfff4d8, emissive: 1.2 });
  },
});

defObj({
  key: 'zr_lab_scope_cart', name: 'Oscilloscope Cart', height: 1.45, block: 'low', movable: 40, power: true, hum: 'computer',
  sound: 'metal', hp: 120,
  light: { color: 0x8affa8, intensity: 0.3, radius: 1.8, y: 1.1, kind: 'screen', power: true, flicker: 0.04 },
  disassemble: { tools: ['#screwdriver'], time: 30, skill: 'electrical', yields: [['electronics_scrap', 3, 5], ['vacuum_tube', 0, 1], ['wire', 1, 3]] },
  desc: 'A trolley of instruments: an oscilloscope tracing a slow sine, a signal generator, a valve meter, probes coiled on a hook.',
  tags: [...T, 'instrument', 'electronics'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { caster(mb, sx * 0.3, sz * 0.22, 0.035); mb.cylinder(sx * 0.3, 0.07, sz * 0.22, 0.014, 0.8, 6, 'chrome'); }
    for (const y of [0.18, 0.5, 0.86]) mb.box(0, y, 0, 0.66, 0.025, 0.5, 'metal_brushed', { color: 0xd0d4d8 });
    // the scope on top: a grey case, a round-cornered screen, knobs
    mb.box(0, 0.885, -0.02, 0.5, 0.36, 0.42, 'metal_painted_green', { color: 0x8a8e88 });
    mb.box(-0.08, 0.95, 0.192, 0.26, 0.22, 0.012, 'metal_dark', { color: 0x1a1e1c });
    mb.box(-0.08, 0.97, 0.2, 0.22, 0.18, 0.004, { south: 'zr_scope', all: 'glass_dark' }, { fit: { south: true }, emissive: 0.9 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) mb.cylinderZ(0.12 + c * 0.08, 0.96 + r * 0.08, 0.2, 0.018, 0.02, 10, 'plastic_black');
    mb.box(0, 1.245, -0.02, 0.2, 0.02, 0.06, 'chrome');
    // the generator below, the meter, the probes
    mb.box(0, 0.525, -0.02, 0.52, 0.18, 0.4, 'metal_painted_green', { color: GREEN });
    trim(mb, 0, 0.53, 0.182, 0.52);
    for (let c = 0; c < 4; c++) mb.cylinderZ(-0.18 + c * 0.12, 0.62, 0.18, 0.025, 0.02, 10, 'plastic_black');
    mb.box(0.1, 0.205, 0, 0.26, 0.2, 0.2, 'wood_dark', { color: 0x6a4a2a });
    mb.box(0.1, 0.28, 0.102, 0.18, 0.1, 0.004, 'zr_gauge', { fit: true, bevel: false });
    for (const [x, c] of [[-0.18, 0xc8221e], [-0.13, 0x1a1a1a]] as [number, number][]) { mb.push().translate(x, 0.205, 0.05); for (let k = 0; k < 10; k++) { const a = k * 0.7; mb.box(Math.cos(a) * 0.05, k * 0.006, Math.sin(a) * 0.05, 0.02, 0.006, 0.02, 'rubber_black', { color: c, bevel: false }); } mb.pop(); }
  },
});

defObj({
  key: 'zr_lab_coffee_station', name: 'Coffee Station', w: 2, d: 1, height: 1.3, block: 'table', surface: 0.92, movable: 30, power: true,
  sound: 'metal', hp: 90, heat: 'kettle', container: { capacity: 8, kind: 'counter', loot: 'break_room' },
  disassemble: { tools: ['#screwdriver'], time: 20, skill: 'mechanics', yields: [['scrap_metal', 2, 3], ['coffee_beans', 0, 1], ['mug', 1, 2]] },
  desc: 'A steel counter with a chrome percolator on the boil, a row of enamel mugs on hooks and a tin of night coffee from the grow room.',
  tags: [...T, 'coffee', 'kitchen'],
  model: (mb) => {
    const z0 = -0.1;
    mb.box(0, 0, z0, 1.4, 0.88, 0.56, 'metal_painted_green', { color: GREEN });
    for (const x of [-0.35, 0.35]) { mb.box(x, 0.08, z0 + 0.282, 0.64, 0.72, 0.01, 'metal_painted_green', { color: GREEN_DK }); mb.box(x, 0.72, z0 + 0.294, 0.16, 0.02, 0.02, 'chrome'); }
    mb.box(0, 0.88, z0, 1.46, 0.04, 0.6, 'metal_brushed', { color: 0xd8dce0 });
    trim(mb, 0, 0.885, z0 + 0.302, 1.46);
    // the percolator, its hotplate glowing
    mb.cylinder(-0.38, 0.92, z0 - 0.05, 0.12, 0.03, 12, 'metal_dark', { color: 0x2a2a2e });
    mb.cylinder(-0.38, 0.95, z0 - 0.05, 0.1, 0.004, 12, 'white', { color: 0xff6a2a, emissive: 0.8 });
    mb.cylinder(-0.38, 0.955, z0 - 0.05, 0.085, 0.28, 12, 'chrome', { rTop: 0.07 });
    mb.cylinder(-0.38, 1.235, z0 - 0.05, 0.072, 0.04, 12, 'chrome', { rTop: 0.03 });
    mb.sphere(-0.38, 1.28, z0 - 0.05, 0.03, 8, 5, 'glass', { color: 0x8a5a3a });
    mb.push().translate(-0.28, 1.1, z0 - 0.05).rotateZ(-0.4); mb.cylinder(0, 0, 0, 0.012, 0.1, 6, 'chrome'); mb.pop();
    mb.box(-0.48, 1.0, z0 - 0.05, 0.04, 0.14, 0.03, 'plastic_black');
    // the mugs on a rail of hooks
    mb.box(0.2, 1.2, z0 - 0.27, 0.8, 0.025, 0.03, 'wood_dark', { color: 0x8a5a3a });
    for (let i = 0; i < 5; i++) { const x = -0.12 + i * 0.16; mb.cylinder(x, 1.06, z0 - 0.23, 0.04, 0.09, 10, 'porcelain', { color: [0xf4f2ec, YELLOW, 0xf4f2ec, 0x8ac8a8, 0xf4f2ec][i] }); mb.cylinder(x, 1.15, z0 - 0.23, 0.043, 0.01, 10, 'porcelain', { color: 0x2a4a88 }); mb.box(x, 1.17, z0 - 0.25, 0.008, 0.03, 0.008, 'chrome'); }
    // the coffee tin, a sugar jar, a spoon, two mugs on the counter
    mb.cylinder(0.05, 0.92, z0 + 0.05, 0.07, 0.16, 12, 'zr_coffee_tin', { fit: true });
    mb.cylinder(0.05, 1.08, z0 + 0.05, 0.072, 0.02, 12, 'metal_brass');
    mb.cylinder(0.24, 0.92, z0 + 0.06, 0.05, 0.12, 10, 'glass', { color: 0xf8f8f8 });
    mb.cylinder(0.24, 0.92, z0 + 0.06, 0.046, 0.08, 10, 'plastic_white', { color: 0xfafafa });
    mb.cylinder(0.24, 1.04, z0 + 0.06, 0.052, 0.02, 10, 'chrome');
    for (const [x, z] of [[0.45, 0.1], [0.56, 0.0]] as [number, number][]) { mb.cylinder(x, 0.92, z0 + z, 0.04, 0.09, 10, { sides: 'porcelain', top: 'p_coffee_top', bottom: 'porcelain' }, { fit: true }); mb.box(x + 0.048, 0.94, z0 + z, 0.016, 0.045, 0.012, 'porcelain'); }
    mb.box(0.38, 0.925, z0 + 0.16, 0.1, 0.006, 0.012, 'chrome');
  },
});

defObj({
  key: 'zr_lab_tea_trolley', name: 'Tea Trolley', height: 1.0, block: 'low', movable: 18, dynamic: true,
  sound: 'metal', hp: 60, container: { capacity: 6, kind: 'counter', loot: 'break_room' },
  desc: 'A two-tier trolley with a brown teapot of hush mint, cups and saucers, a plate of biscuits and a jar of the mint growing in water.',
  tags: [...T, 'tea', 'cart', 'pushable'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { caster(mb, sx * 0.3, sz * 0.2, 0.035); mb.cylinder(sx * 0.3, 0.07, sz * 0.2, 0.012, 0.74, 6, 'metal_brass', { color: 0xc8a050 }); }
    for (const y of [0.28, 0.76]) { mb.box(0, y, 0, 0.66, 0.02, 0.46, 'wood_dark', { color: 0x8a5a3a }); for (const sz of [-1, 1]) mb.box(0, y + 0.03, sz * 0.22, 0.62, 0.012, 0.012, 'metal_brass'); }
    mb.cylinderX(0, 0.86, -0.26, 0.012, 0.6, 6, 'metal_brass');
    // the teapot, cups, biscuits, the jar of mint
    mb.sphere(-0.12, 0.86, 0.0, 0.1, 12, 7, 'porcelain', { color: 0x6a3a22, sy: 0.85 });
    mb.cylinder(-0.12, 0.94, 0.0, 0.04, 0.03, 10, 'porcelain', { color: 0x6a3a22 }); mb.sphere(-0.12, 0.975, 0, 0.015, 6, 4, 'porcelain', { color: 0x6a3a22 });
    mb.push().translate(-0.02, 0.86, 0).rotateZ(-0.8); mb.cylinder(0, 0, 0, 0.014, 0.1, 6, 'porcelain', { color: 0x6a3a22, rTop: 0.008 }); mb.pop();
    mb.push().translate(-0.22, 0.86, 0).rotateZ(0.0); mb.cylinderZ(0, 0, 0, 0.04, 0.012, 10, 'porcelain', { color: 0x6a3a22 }); mb.pop();
    for (const [x, z] of [[0.12, 0.08], [0.2, -0.08]] as [number, number][]) { mb.cylinder(x, 0.78, z, 0.055, 0.008, 12, 'porcelain', { color: 0xf4f2ec }); mb.cylinder(x, 0.788, z, 0.035, 0.05, 10, 'porcelain', { color: 0xf4f2ec, rTop: 0.042 }); mb.cylinder(x, 0.83, z, 0.038, 0.002, 10, 'glass', { color: 0x9a7a8a }); }
    mb.cylinder(0.05, 0.3, 0.05, 0.12, 0.012, 12, 'porcelain', { color: 0xf4f2ec });
    for (let i = 0; i < 7; i++) { const a = i * 0.9; mb.cylinder(0.05 + Math.cos(a) * 0.06, 0.312 + (i % 2) * 0.008, 0.05 + Math.sin(a) * 0.06, 0.028, 0.008, 10, 'wood_light', { color: 0xd8a050 }); }
    mb.cylinder(-0.18, 0.3, -0.05, 0.05, 0.14, 10, 'glass', { color: 0xe8f8f0 });
    for (let i = 0; i < 6; i++) { mb.push().translate(-0.18 + (i % 3 - 1) * 0.015, 0.42, -0.05).rotateY(i * 1.1).rotateX(0.3); mb.cross(0, 0, 0, 0.04, 0.12, 'zr_leaf', { color: 0xd0ffd0 }); mb.pop(); }
    for (let i = 0; i < 3; i++) mb.sphere(-0.18 + (i - 1) * 0.02, 0.56, -0.05, 0.01, 5, 3, 'plastic_white', { color: 0xb88ae8, emissive: 0.3 });
  },
});

defObj({
  key: 'zr_lab_safety_shower', name: 'Safety Shower', height: 2.5, block: 'low', movable: 0,
  sound: 'metal', hp: 160, water: { capacity: 60, tap: true },
  disassemble: { tools: ['#wrench'], time: 30, skill: 'mechanics', yields: [['copper_pipe', 1, 2], ['brass_fittings', 1, 1], ['scrap_metal', 1, 3]] },
  desc: 'A yellow emergency shower on a galvanised standpipe: a pull ring, a wash bowl with its paddle, a drain grate. Tested weekly. Last tested tomorrow.',
  tags: [...T, 'shower', 'safety', 'water'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.6, 0.012, 0.6, 'metal_brushed', { color: 0x9aa0a4 });
    for (let i = 0; i < 9; i++) mb.box(-0.24 + i * 0.06, 0.012, 0, 0.012, 0.004, 0.56, 'metal_dark', { bevel: false });
    mb.cylinder(-0.24, 0.0, -0.24, 0.07, 0.04, 10, 'metal_brushed');
    mb.cylinder(-0.24, 0.04, -0.24, 0.035, 2.24, 10, 'metal_painted_green', { color: YELLOW });
    mb.box(-0.06, 2.24, -0.24, 0.4, 0.06, 0.06, 'metal_painted_green', { color: YELLOW });
    mb.cylinder(0.12, 2.04, -0.06, 0.2, 0.12, 14, 'metal_painted_green', { color: YELLOW, rTop: 0.05 });
    mb.cylinder(0.12, 2.04, -0.06, 0.19, 0.004, 14, 'metal_dark', { color: 0x3a3a3a });
    mb.box(0.12, 2.16, -0.15, 0.04, 0.1, 0.04, 'metal_painted_green', { color: YELLOW });
    // the pull rod and its ring
    mb.cylinder(0.0, 1.5, -0.24, 0.008, 0.72, 6, 'chrome');
    mb.push().translate(0.0, 1.46, -0.24).rotateX(Math.PI / 2); for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; mb.box(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05, 0.022, 0.012, 0.012, 'metal_painted_green', { color: YELLOW }); } mb.pop();
    // the wash bowl and paddle
    mb.box(-0.12, 1.0, -0.24, 0.24, 0.04, 0.04, 'metal_painted_green', { color: YELLOW });
    mb.cylinder(0.08, 0.98, -0.18, 0.06, 0.06, 12, 'metal_painted_green', { color: YELLOW, rTop: 0.16 });
    mb.cylinder(0.08, 1.04, -0.18, 0.16, 0.012, 14, 'metal_brushed', { color: 0xd8dce0 });
    for (const sx of [-1, 1]) mb.cylinder(0.08 + sx * 0.04, 1.04, -0.18, 0.014, 0.03, 6, 'plastic_white', { color: 0x3a9ae0 });
    mb.push().translate(0.26, 1.02, -0.18).rotateZ(-0.3); mb.box(0, 0, 0, 0.14, 0.03, 0.1, 'metal_painted_green', { color: YELLOW }); mb.pop();
  },
});

defObj({
  key: 'zr_lab_radiator', name: 'Cast-Iron Radiator', w: 2, d: 1, height: 0.9, block: 'low', onWall: true, movable: 0,
  sound: 'metal', hp: 220, heat: 'fire',
  disassemble: { tools: ['#wrench'], time: 40, skill: 'mechanics', yields: [['scrap_metal', 4, 7], ['brass_fittings', 0, 1], ['copper_pipe', 0, 1]] },
  desc: 'A column radiator under the window line, painted the Institute\'s green over thirty older greens, ticking as it warms. A pair of socks drying on it.',
  tags: [...T, 'radiator', 'heat'],
  model: (mb) => {
    const z = WZ + 0.1;
    for (const sx of [-1, 1]) mb.box(sx * 0.6, 0, z, 0.06, 0.08, 0.16, 'metal_painted_green', { color: GREEN_DK });
    for (let i = 0; i < 14; i++) {
      const x = -0.62 + i * 0.095;
      mb.box(x, 0.08, z, 0.07, 0.66, 0.15, 'metal_painted_green', { color: i % 2 ? GREEN : 0x5e8e6e });
      mb.cylinderX(x, 0.12, z, 0.03, 0.08, 8, 'metal_painted_green', { color: GREEN_DK });
      mb.cylinderX(x, 0.7, z, 0.03, 0.08, 8, 'metal_painted_green', { color: GREEN_DK });
    }
    mb.cylinderX(-0.74, 0.12, z, 0.022, 0.12, 8, 'q_pipe_copper');
    mb.cylinder(0.72, 0.62, z, 0.04, 0.08, 10, 'metal_brass');
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; mb.box(0.72 + Math.cos(a) * 0.045, 0.7, z + Math.sin(a) * 0.045, 0.02, 0.012, 0.02, 'metal_painted_green', { color: 0xc8221e }); }
    for (const [x, c] of [[-0.25, 0xc8a070], [-0.05, 0x8a3a3a]] as [number, number][]) { mb.box(x, 0.56, z + 0.09, 0.1, 0.22, 0.01, 'fabric_grey', { color: c }); mb.box(x, 0.76, z, 0.1, 0.012, 0.18, 'fabric_grey', { color: c }); }
  },
});

defObj({
  key: 'zr_lab_valve_radio', name: 'Valve Radio', height: 1.05, block: 'low', movable: 25, power: true, hum: 'tv',
  sound: 'wood', hp: 80, flammable: 0.6,
  light: { color: 0xffc070, intensity: 0.3, radius: 1.6, y: 0.75, kind: 'lamp', power: true },
  disassemble: { tools: ['#screwdriver'], time: 25, skill: 'electrical', yields: [['vacuum_tube', 0, 2], ['electronics_scrap', 1, 3], ['plank', 1, 2], ['wire', 1, 2]] },
  desc: 'A walnut console wireless on tapered legs, its amber dial lit, a cloth grille that hums with a station the Institute does not list.',
  tags: [...T, 'radio', 'electronics'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mb.push().translate(sx * 0.26, 0, sz * 0.14).rotateZ(sx * 0.08).rotateX(-sz * 0.08); mb.cylinder(0, 0, 0, 0.012, 0.3, 6, 'wood_dark', { color: 0x6a3a22, rTop: 0.022 }); mb.pop(); }
    mb.box(0, 0.3, 0, 0.64, 0.62, 0.38, 'wood_dark', { color: 0xb8784a });
    mb.box(0, 0.92, 0, 0.66, 0.03, 0.4, 'wood_dark', { color: 0x8a5432 });
    for (const y of [0.31, 0.88]) mb.box(0, y, 0.192, 0.64, 0.02, 0.008, 'wood_dark', { color: 0xd8a070 });
    mb.box(0, 0.5, 0.194, 0.46, 0.32, 0.006, 'zr_grille', { fit: true });
    for (let i = 0; i < 5; i++) mb.box(-0.18 + i * 0.09, 0.5, 0.2, 0.02, 0.32, 0.01, 'wood_dark', { color: 0x8a5432 });
    mb.box(0, 0.83, 0.196, 0.4, 0.06, 0.006, 'zr_radio_dial', { fit: true, emissive: 0.9 });
    for (const x of [-0.2, 0, 0.2]) { mb.cylinderZ(x, 0.4, 0.2, 0.035, 0.03, 12, 'wood_dark', { color: 0x4a2a1a }); mb.cylinderZ(x, 0.4, 0.215, 0.012, 0.004, 8, 'metal_brass'); }
    // on top: a doily, a valve under a glass dome, a photo frame face down
    mb.cylinder(0.12, 0.95, 0.0, 0.1, 0.002, 12, 'p_lace');
    mb.cylinder(0.12, 0.952, 0.0, 0.035, 0.02, 10, 'plastic_black', { color: 0x1e1612 });
    mb.cylinder(0.12, 0.972, 0.0, 0.022, 0.07, 10, 'glass', { color: 0xf0f8f4 });
    mb.box(0.12, 0.99, 0.0, 0.012, 0.03, 0.004, 'white', { color: 0xffa040, emissive: 1.2 });
    mb.box(-0.16, 0.95, 0.0, 0.16, 0.012, 0.12, 'wood_dark', { color: 0xc8a060 });
  },
});

defObj({
  key: 'zr_lab_pipe_manifold', name: 'Pipe Manifold', w: 2, d: 1, height: 2.2, block: 'none', onWall: true, movable: 0,
  sound: 'metal', hp: 260,
  disassemble: { tools: ['#wrench'], time: 50, skill: 'mechanics', yields: [['copper_pipe', 2, 3], ['brass_fittings', 1, 2], ['scrap_metal', 1, 2]] },
  desc: 'A wall of copper and brass: four risers, red wheel valves, pressure gauges reading something near the red, a tag on every valve in the same hand.',
  tags: [...T, 'pipes', 'valves', 'wall'],
  model: (mb) => {
    const z = WZ + 0.08;
    mb.box(0, 0.4, WZ + 0.012, 1.6, 1.6, 0.02, 'metal_painted_green', { color: 0xd8d8d0 });
    for (let i = 0; i < 4; i++) {
      const x = -0.6 + i * 0.4;
      mb.cylinder(x, 0.0, z, 0.035, 2.2, 10, 'q_pipe_copper');
      for (const y of [0.5, 1.6]) { mb.box(x, y, WZ + 0.04, 0.1, 0.04, 0.06, 'metal_dark'); }
      valveWheel(mb, x, 1.05, z + 0.04, 0.07, i === 2 ? YELLOW : 0xc8221e);
      mb.cylinder(x, 0.98, z, 0.045, 0.14, 8, 'metal_brass');
      gauge(mb, x + 0.12, 1.32, z + 0.02, 0.06);
      mb.cylinderX(x + 0.06, 1.32, z, 0.012, 0.1, 6, 'metal_brass');
      mb.box(x - 0.06, 0.86, z + 0.05, 0.06, 0.04, 0.004, 'paper', { color: 0xe8e0c8, bevel: false });
    }
    mb.cylinderX(0, 1.85, z, 0.04, 1.4, 10, 'q_pipe_copper');
    mb.cylinderX(0, 0.3, z, 0.04, 1.4, 10, 'q_pipe_copper');
    for (let i = 0; i < 4; i++) for (const y of [0.3, 1.85]) mb.sphere(-0.6 + i * 0.4, y, z, 0.05, 8, 5, 'metal_brass');
    mb.box(0.68, 1.4, z + 0.02, 0.14, 0.2, 0.05, 'metal_painted_green', { color: GREEN });
    trim(mb, 0, 2.02, WZ + 0.03, 1.6);
  },
});

defObj({
  key: 'zr_lab_gurney', name: 'Gurney', w: 2, d: 1, height: 0.95, block: 'table', surface: 0.82, sleep: 0.35, movable: 35,
  sound: 'metal', hp: 100,
  disassemble: { tools: ['#wrench'], time: 25, skill: 'mechanics', yields: [['scrap_metal', 3, 5], ['cloth', 1, 2]] },
  desc: 'A steel trolley stretcher with a thin green mattress, the sheet turned down and a pillow, the side rails up, the brakes off.',
  tags: [...T, 'gurney', 'medical', 'bed'],
  model: (mb) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { caster(mb, sx * 0.78, sz * 0.24, 0.05); mb.cylinder(sx * 0.78, 0.1, sz * 0.24, 0.016, 0.6, 6, 'chrome'); }
    for (const sz of [-1, 1]) mb.box(0, 0.25, sz * 0.24, 1.6, 0.025, 0.025, 'chrome');
    mb.box(0, 0.7, 0, 1.76, 0.04, 0.56, 'metal_brushed', { color: 0xc8ccd0 });
    mb.box(0, 0.74, 0, 1.7, 0.07, 0.52, 'fabric_green', { color: 0x8ab898 });
    mb.box(0.2, 0.81, 0, 1.2, 0.012, 0.54, 'plastic_white', { color: 0xf4f4f0 });
    mb.push().translate(-0.25, 0.82, 0).rotateZ(0.04); mb.box(0, 0, 0, 0.3, 0.02, 0.54, 'plastic_white', { color: 0xe8ecec }); mb.pop();
    mb.box(-0.68, 0.81, 0, 0.3, 0.09, 0.4, 'plastic_white', { color: 0xf8f8f4 });
    for (const sz of [-1, 1]) { mb.box(0, 0.88, sz * 0.3, 1.0, 0.025, 0.025, 'chrome'); for (const x of [-0.45, 0, 0.45]) mb.box(x, 0.74, sz * 0.3, 0.02, 0.15, 0.02, 'chrome'); }
    mb.cylinder(-0.88, 0.74, 0.22, 0.012, 1.0, 6, 'chrome');
    mb.box(-0.88, 1.7, 0.22, 0.2, 0.012, 0.012, 'chrome');
    mb.box(-0.94, 1.45, 0.22, 0.1, 0.18, 0.04, 'p_iv_bag', { fit: true });
  },
});

defObj({
  key: 'zr_lab_aquarium', name: 'Aquarium', w: 2, d: 1, height: 1.5, block: 'solid', movable: 0, power: true, hum: 'fridge',
  sound: 'glass', hp: 70, water: { capacity: 120 },
  light: { color: 0x8ae0f0, intensity: 0.45, radius: 2.4, y: 1.2, kind: 'fluoro', power: true },
  desc: 'A long tank on a steel stand, lit from the lid: weed, gravel, a bubbler and three pale fish that turn to face whoever is in the room.',
  tags: [...T, 'aquarium', 'calm'],
  model: (mb) => {
    const z0 = -0.12;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(sx * 0.68, 0, z0 + sz * 0.2, 0.04, 0.78, 0.04, 'metal_painted_green', { color: GREEN_DK });
    mb.box(0, 0.25, z0, 1.38, 0.025, 0.42, 'metal_painted_green', { color: GREEN_DK });
    mb.box(0, 0.78, z0, 1.44, 0.04, 0.48, 'metal_painted_green', { color: GREEN });
    mb.box(0, 0.82, z0, 1.36, 0.5, 0.4, 'glass', { color: 0xe8fcff });
    mb.box(0, 0.83, z0 + 0.194, 1.3, 0.46, 0.006, 'zr_aqua', { fit: true, emissive: 0.35 });
    mb.box(0, 0.83, z0, 1.3, 0.38, 0.36, 'glass', { color: 0x6ac8d8, emissive: 0.15 });
    mb.box(0, 1.32, z0, 1.4, 0.06, 0.44, 'metal_painted_green', { color: GREEN });
    mb.box(0, 1.315, z0, 1.2, 0.012, 0.3, 'white', { color: 0xd8f8ff, emissive: 1.0 });
    for (let i = 0; i < 3; i++) {
      mb.push().translate(-0.35 + i * 0.32, 0.98 + (i % 2) * 0.1, z0 + 0.02 * i).rotateY(i % 2 ? 0.3 : -0.4);
      mb.sphere(0, 0, 0, 0.035, 8, 5, 'porcelain', { color: 0xf4e8e0, sy: 0.55 });
      mb.push().translate(-0.045, 0, 0).rotateY(Math.PI / 2); mb.flat(0, 0, 0, 0.04, 0.03, 'porcelain', { color: 0xf8d8c8 }); mb.pop();
      mb.pop();
    }
    for (let i = 0; i < 8; i++) mb.sphere(0.5, 0.86 + i * 0.05, z0 - 0.1, 0.008 + (i % 3) * 0.003, 5, 3, 'glass', { color: 0xffffff, emissive: 0.3 });
    mb.box(0.68, 0.3, z0 + 0.1, 0.1, 0.12, 0.08, 'plastic_black', { color: 0x2a2a2e });
  },
});

defObj({
  key: 'zr_lab_plan_chest', name: 'Plan Chest', w: 2, d: 1, height: 0.95, block: 'table', surface: 0.92, movable: 70,
  sound: 'metal', hp: 160, container: { capacity: 16, kind: 'drawer', loot: 'filing' },
  disassemble: { tools: ['#screwdriver'], time: 35, skill: 'mechanics', yields: [['scrap_metal', 4, 6], ['paper', 3, 6], ['screws', 1, 2]] },
  desc: 'A steel plan chest of shallow drawers, one pulled out on a stack of survey sheets. The top is a light table, still lit under a tracing.',
  tags: [...T, 'drawers', 'storage', 'maps'],
  model: (mb) => {
    mb.box(0, 0, 0, 1.6, 0.06, 0.82, 'metal_dark', { color: 0x3a3e40 });
    mb.box(0, 0.06, 0, 1.56, 0.8, 0.8, 'metal_painted_green', { color: GREEN });
    for (let i = 0; i < 8; i++) { const y = 0.09 + i * 0.096, out = i === 5 ? 0.22 : 0; mb.box(0, y, 0.404 + out / 2, 1.48, 0.08, 0.01 + out, 'metal_painted_green', { color: GREEN_DK }); mb.box(0, y + 0.03, 0.416 + out, 0.36, 0.02, 0.02, 'chrome'); mb.box(-0.5, y + 0.03, 0.41 + out, 0.08, 0.04, 0.006, 'paper', { color: 0xe8e0c8, bevel: false }); }
    mb.box(0, 0.58, 0.52, 1.4, 0.012, 0.22, 'zr_blueprint', { fit: true, bevel: false });
    mb.box(0, 0.86, 0, 1.62, 0.04, 0.84, 'metal_painted_green', { color: GREEN_DK });
    mb.box(0, 0.9, 0, 1.4, 0.01, 0.66, 'white', { color: 0xf4f8ff, emissive: 0.8 });
    mb.box(0.1, 0.912, 0.02, 0.9, 0.002, 0.56, 'paper', { color: 0xf8f4e8, emissive: 0.3, bevel: false });
    trim(mb, 0, 0.865, 0.422, 1.6);
    mb.cylinderX(-0.4, 0.93, 0.25, 0.01, 0.4, 6, 'plastic_yellow', { color: YELLOW });
  },
});
