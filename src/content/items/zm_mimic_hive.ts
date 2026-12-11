// Items of round 36: the Mimic's egg (a research sample: src/creatures/species/mimic.ts), and what the apiary's honey
// goes into (src/game/apiary.ts, src/ui/menus/rooms/apiary.ts): sugar water for the feeder and the runs, a honey
// salve for wounds, royal tonic.
import { defItem } from '../../items/item';
import { tex, T, rp, ph, type MB } from './_kit';

/** the egg's shell: grey-pink and translucent, a net of dark veins, a paler pole */
const S_EGG = tex('i_mimic_egg', 12, 12, (pc) => {
  const R = rp(0xc8a8a0, 6, 0.45);
  pc.each((x, y) => pc.set(x, y, R[2 + (ph(x, y, 361) < 0.35 ? 1 : 0) + (y < 3 ? 1 : 0) - (ph(x >> 1, y >> 1, 362) < 0.2 ? 1 : 0)]));
  for (const [x0, y0, dx, dy] of [[1, 2, 1, 1], [9, 1, -1, 1], [5, 0, 0, 1], [2, 8, 1, -1], [10, 9, -1, 0]]) for (let k = 0; k < 7; k++) { const x = x0 + dx * k + (k % 3 === 1 ? 1 : 0), y = y0 + dy * k; if (x >= 0 && x < 12 && y >= 0 && y < 12) pc.set(x, y, k % 2 ? 0x5a1a22 : 0x7a2a30); }
  pc.set(3, 3, 0xfff0ea); pc.set(4, 3, 0xf0d8d0);
}, true);
const S_SLIME = tex('i_mimic_slime', 6, 6, (pc) => pc.each((x, y) => pc.set(x, y, ph(x, y, 363) < 0.3 ? 0xe8f0d8 : 0xb8c8a0)), true);
const S_SYRUP = tex('i_sugar_water', 6, 8, (pc) => pc.each((x, y) => pc.set(x, y, y < 1 ? 0xfff6dc : ph(x, y, 364) < 0.2 ? 0xfaecc0 : 0xf2dea0)), true);
const S_SALVE = tex('i_honey_salve', 8, 8, (pc) => { const R = rp(0xe0a030, 6, 0.5); pc.each((x, y) => pc.set(x, y, R[2 + (ph(x, y, 365) < 0.3 ? 1 : 0) + (ph(x, y, 366) < 0.12 ? 2 : 0)])); pc.set(2, 2, 0xfff4c8); }, true);
const S_TONIC = tex('i_royal_tonic', 6, 8, (pc) => pc.each((x, y) => pc.set(x, y, y < 1 ? 0xfffaf0 : ph(x, y, 367) < 0.25 ? 0xf8f0dc : 0xeee2c4)), true);
const S_LABEL = tex('i_apiary_label', 8, 6, (pc) => { pc.fill(0xf2ecd8); pc.rect(0, 0, 8, 2, 0x56623f); pc.rect(2, 3, 4, 2, 0xd8a020); pc.set(3, 3, 0x2a2a1a); pc.set(5, 4, 0x2a2a1a); });

/** a squat mason jar with a fill, a screw lid, a paper label */
function jar(mb: MB, fill: string, o: { r?: number; h?: number; fillH?: number; lid?: number } = {}) {
  const r = o.r ?? 0.03, h = o.h ?? 0.07;
  mb.cylinder(0, 0.002, 0, r * 0.94, h * (o.fillH ?? 0.8), 10, fill, { fit: true, emissive: 0.12 });
  mb.cylinder(0, 0, 0, r, h, 10, 'i_glass', { color: 0xeef8f6, fit: true });
  mb.cylinder(0, h, 0, r * 0.86, h * 0.14, 10, T.metal, { color: o.lid ?? 0xc8a050 });
  mb.box(0, h * 0.42, r * 1.0, r * 1.2, h * 0.36, 0.001, S_LABEL, { fit: true });
}

defItem({
  key: 'sample_mimic_egg', name: 'Mimic Egg', cat: 'misc', weight: 0.25, value: 8, noStack: true, tags: ['sample', 'research', 'egg', 'weird'],
  desc: 'An egg out of a clutch the Mimic laid in a cabinet, in a specimen jar with a slick of its jelly. It is warm, and now and then something inside turns over. Bank it at the press or carry it out: the lab wants to know what it hatches into. If you die with it, it is lost (and it is not, quite).',
  model: (mb: MB) => {
    mb.cylinder(0, 0, 0, 0.034, 0.012, 10, S_SLIME, { fit: true });
    mb.sphere(0, 0.04, 0, 0.026, 10, 8, S_EGG, { sy: 1.35, emissive: 0.08 });
    mb.cylinder(0, 0, 0, 0.038, 0.1, 10, 'i_glass', { color: 0xeef8f6, fit: true });
    mb.cylinder(0, 0.1, 0, 0.04, 0.014, 10, T.plastic, { color: 0x3a5a3a });
  },
});
defItem({
  key: 'sugar_water', name: 'Sugar Water', cat: 'drink', weight: 0.45, value: 4, tags: ['sweet', 'bee_feed', 'jar'],
  food: { hunger: 2, thirst: 14, calories: 180, unhappy: -3, ingredient: 'sweet', leaves: 'empty_jar' },
  desc: 'Two of sugar to one of water, stirred till it clears, in a mason jar. The apiary\'s feeder runs on it; so do units, in a pinch. Bees find it from across a room.',
  model: (mb: MB) => jar(mb, S_SYRUP, { r: 0.032, h: 0.085, fillH: 0.78, lid: 0xc8ccd0 }),
});
defItem({
  key: 'honey_salve', name: 'Honey Salve', cat: 'medical', weight: 0.08, value: 26, uses: 4, tags: ['salve', 'poultice', 'honey'],
  medical: { type: 'disinfect', power: 1.5 },
  desc: 'Apiary honey worked into beeswax and spread on a gauze pad, in a flat tin. Honey keeps a wound clean better than most things in a bottle, and it does not sting going on.',
  model: (mb: MB) => {
    mb.cylinder(0, 0, 0, 0.034, 0.014, 12, T.tin, { color: 0xd8c890 });
    mb.cylinder(0, 0.014, 0, 0.031, 0.002, 12, S_SALVE, { fit: true, emissive: 0.1 });
    mb.box(0.03, 0.006, 0, 0.004, 0.012, 0.01, T.tin, { color: 0xa89a60 });
  },
});
defItem({
  key: 'royal_tonic', name: 'Royal Tonic', cat: 'drink', weight: 0.2, value: 48, tags: ['weird', 'sweet', 'hive', 'tonic'],
  food: { hunger: 6, thirst: 12, calories: 260, unhappy: -14, stress: -16, ingredient: 'weird', leaves: 'empty_bottle' },
  desc: 'A dose of royal jelly shaken into Bluecap water in a little stoppered bottle: pearly, faintly sweet. Units who drink it before a run come back calmer. Nobody at the Institute will say why.',
  model: (mb: MB) => {
    mb.cylinder(0, 0.002, 0, 0.017, 0.06, 8, S_TONIC, { fit: true, emissive: 0.15 });
    mb.cylinder(0, 0, 0, 0.018, 0.065, 8, 'i_glass', { color: 0xeef8f6, fit: true });
    mb.cylinder(0, 0.065, 0, 0.008, 0.02, 8, 'i_glass', { color: 0xeef8f6, fit: true });
    mb.cylinder(0, 0.083, 0, 0.009, 0.012, 8, T.wood, { color: 0xc89a60 });
  },
});
