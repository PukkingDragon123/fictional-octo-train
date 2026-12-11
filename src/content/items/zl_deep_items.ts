// Round 35, the Deep End (src/world/gen/z_deepend.ts, z_deep.ts): the dive kit the Poolrooms'
// lifeguard store kept in wire cages (mask, tank, fins; src/game/diving.ts reads them), the
// Angler's lure (the boss drop, a valuable that still glows), the Dolphin's tooth, the drowned
// rooms' loot tables.
import { defItem } from '../../items/item';
import { defLoot } from '../../items/loot';
import { tex, rp, ph, T as KT, type MB } from './_kit';

const S_TANK = tex('i_dv_tank', 16, 16, (pc) => {
  // yellow enamel over steel: chips to grey metal, a rust bloom at the foot, a white band with a test stamp
  const R = rp(0xe8c020, 6, 0.5);
  pc.each((x, y) => pc.set(x, y, R[2 + (x < 3 ? 1 : 0) - (x > 12 ? 1 : 0) - (ph(x, y, 3501) < 0.12 ? 1 : 0)]));
  for (let x = 0; x < 16; x++) { pc.set(x, 5, 0xf2f0e8); pc.set(x, 6, 0xe2e0d8); }
  for (let i = 0; i < 9; i++) { const x = (ph(i, 1, 3502) * 16) | 0, y = (ph(i, 2, 3502) * 16) | 0; pc.set(x, y, 0x8a8a84); pc.set(x + 1, y, 0x6a6a64); }
  for (let x = 0; x < 16; x++) if (ph(x, 0, 3503) < 0.5) pc.blend(x, 15, 0x8a4a1a, 0.6);
  pc.set(4, 6, 0x3a3a3a); pc.set(6, 6, 0x3a3a3a); pc.set(8, 6, 0x3a3a3a);
  pc.set(2, 2, 0xfff4b0); pc.set(2, 3, 0xfff4b0);
}, true);
const S_RUBBER = tex('i_dv_rubber', 8, 8, (pc) => {
  // moulded black rubber: a ribbed grain and dull talc bloom
  pc.each((x, y) => pc.set(x, y, y % 3 === 0 ? 0x3a3c42 : ph(x, y, 3511) < 0.12 ? 0x4a4c52 : 0x26282c));
  pc.set(1, 1, 0x5a5c64);
}, true);
const S_SKIRT = tex('i_dv_skirt', 8, 8, (pc) => {
  // translucent silicone skirt, smoky blue-grey
  pc.each((x, y) => pc.set(x, y, (x + y) % 5 === 0 ? 0x8aa0b0 : y < 2 ? 0x9ab4c4 : 0x6a7e8c));
}, true);
const S_LENS = tex('i_dv_lens', 8, 8, (pc) => {
  // tempered glass: cool tint, a sky reflection streak, a scratch
  pc.each((x, y) => pc.set(x, y, x + y < 5 ? 0xd8f0ff : x + y < 7 ? 0x9cc8e0 : 0x5a8aa8));
  pc.set(6, 2, 0xffffff); pc.set(5, 3, 0xe8f8ff); pc.set(2, 6, 0x88b8d0);
}, true);
const S_CHROME = tex('i_dv_chrome', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y < 2 ? 0xf8f8f8 : y < 4 ? 0xb8c0c8 : y < 6 ? 0x6a7078 : 0x9aa0a8)); pc.set(3, 0, 0xffffff); }, true);
const S_FIN = tex('i_dv_fin', 16, 16, (pc) => {
  // fin blade: black rubber with yellow rails and ribs, a vent window at the root
  pc.each((x, y) => pc.set(x, y, x < 2 || x > 13 ? 0xe8c020 : (y % 4 === 1 && x > 3 && x < 12) ? 0x3a3c40 : ph(x, y, 3521) < 0.08 ? 0x34363a : 0x222428));
  for (let x = 5; x < 11; x++) { pc.set(x, 13, 0x101012); pc.set(x, 14, 0x101012); }
  pc.set(1, 2, 0xfff0a0); pc.set(14, 2, 0xc8a010);
}, true);
const S_STRAP = tex('i_dv_strap', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y === 0 || y === 7 ? 0x1a1a1e : x % 3 === 0 ? 0x2a4a6a : 0x34587e)); }, true);
const S_GAUGE = tex('i_dv_gauge', 8, 8, (pc) => {
  pc.each((x, y) => { const d = Math.hypot(x - 3.5, y - 3.5); pc.set(x, y, d > 3.4 ? 0x9aa0a8 : d > 2.9 ? 0x2a2a2a : 0xf4f0e4); });
  pc.set(5, 2, 0xc82a2a); pc.set(4, 3, 0x2a2a2a); pc.set(3, 4, 0x2a2a2a); pc.set(2, 5, 0x3aa84a); pc.set(1, 4, 0x3aa84a);
}, true);
const S_ESCA = tex('i_dv_esca', 8, 8, (pc) => {
  pc.each((x, y) => { const d = Math.hypot(x - 3.5, y - 3.5); pc.set(x, y, d < 1.4 ? 0xffffff : d < 2.6 ? 0xb8fff0 : d < 3.4 ? 0x4ae8d0 : 0x1a6a6a); });
  pc.set(2, 2, 0xffffff);
}, true);
const S_STALK = tex('i_dv_stalk', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (y + (x >> 1)) % 4 === 0 ? 0x2a1a22 : ph(x, y, 3531) < 0.2 ? 0x5a3a42 : 0x3e2a30)); }, true);
const S_TOOTH = tex('i_dv_tooth', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y < 2 ? 0xfaf4e4 : y > 5 ? 0xb89a78 : x < 3 ? 0xf0e8d4 : 0xd8ccb4)); pc.set(4, 6, 0x6a2a2a); }, true);

/** the mask: tempered glass lens in a chrome frame, smoky silicone skirt, a wide split strap */
function maskModel(mb: MB) {
  mb.box(0, 0.006, 0, 0.17, 0.012, 0.07, S_SKIRT);
  mb.box(0, 0.016, 0.005, 0.152, 0.01, 0.056, S_CHROME);
  mb.box(-0.037, 0.022, 0.006, 0.066, 0.004, 0.046, S_LENS, { emissive: 0.05 });
  mb.box(0.037, 0.022, 0.006, 0.066, 0.004, 0.046, S_LENS, { emissive: 0.05 });
  mb.box(0, 0.022, 0.006, 0.01, 0.006, 0.05, S_CHROME);
  mb.box(0, 0.012, -0.03, 0.036, 0.02, 0.022, S_SKIRT); // the nose pocket
  for (const k of [-1, 1]) {
    mb.box(k * 0.092, 0.01, 0.004, 0.018, 0.014, 0.022, KT.plastic);
    mb.box(k * 0.13, 0.004, 0.03, 0.08, 0.004, 0.03, S_STRAP);
  }
  mb.box(0, 0.004, 0.07, 0.2, 0.004, 0.03, S_STRAP);
}
/** the tank: a steel cylinder in yellow enamel, a chrome K-valve, the first stage and a hose with its gauge */
function tankModel(mb: MB) {
  mb.push().rotateZ(Math.PI / 2).translate(0.06, 0, 0);
  mb.cylinder(0, 0.0, 0, 0.065, 0.5, 12, { sides: S_TANK, top: S_TANK, bottom: S_TANK }, { fit: true });
  mb.cylinder(0, 0.5, 0, 0.05, 0.03, 12, S_TANK, { rTop: 0.024 });
  mb.cylinder(0, 0.53, 0, 0.016, 0.04, 8, S_CHROME);
  mb.box(0, 0.57, 0, 0.05, 0.026, 0.026, S_CHROME);
  mb.cylinder(0.03, 0.57, 0, 0.012, 0.012, 8, S_CHROME);
  mb.cylinder(-0.035, 0.565, 0, 0.018, 0.016, 8, KT.black);
  mb.cylinder(0, -0.008, 0, 0.07, 0.03, 12, KT.black);
  mb.pop();
  // backpack harness plate and straps under it
  mb.box(0.25, 0.008, -0.06, 0.34, 0.016, 0.03, KT.black);
  for (const x of [0.12, 0.38]) mb.box(x, 0.06, 0.0, 0.03, 0.004, 0.16, S_STRAP);
  // the hose from the first stage to a gauge console
  mb.box(-0.13, 0.05, 0.05, 0.1, 0.016, 0.016, S_RUBBER);
  mb.box(-0.2, 0.05, 0.11, 0.016, 0.016, 0.12, S_RUBBER);
  mb.cylinder(-0.2, 0.038, 0.19, 0.03, 0.024, 10, { sides: S_RUBBER, top: S_GAUGE, bottom: S_RUBBER }, { fit: true });
  // the second stage (mouthpiece)
  mb.box(-0.06, 0.05, 0.13, 0.016, 0.016, 0.1, S_RUBBER);
  mb.cylinder(-0.06, 0.03, 0.2, 0.03, 0.04, 10, { sides: KT.black, top: S_CHROME, bottom: KT.black }, { fit: true });
  mb.box(-0.06, 0.05, 0.235, 0.03, 0.014, 0.02, S_SKIRT);
}
/** the fins: a pair of open-heel blades, yellow rails, black ribbed rubber, a spring strap */
function finsModel(mb: MB) {
  for (const k of [-1, 1]) {
    mb.push().translate(k * 0.075, 0, 0).rotateY(k * 0.06);
    mb.box(0, 0.008, 0.11, 0.13, 0.008, 0.3, S_FIN, { fit: { top: true } });
    mb.box(0, 0.006, 0.29, 0.16, 0.006, 0.09, S_FIN);
    for (const s of [-1, 1]) mb.box(s * 0.067, 0.012, 0.13, 0.012, 0.016, 0.38, KT.plastic);
    mb.box(0, 0.03, -0.06, 0.1, 0.05, 0.1, S_RUBBER);
    mb.box(0, 0.05, -0.11, 0.08, 0.012, 0.02, KT.steel);
    mb.pop();
  }
}

defItem({
  key: 'dive_mask', name: 'Dive Mask', cat: 'clothing', weight: 0.35, value: 22, tags: ['clothing', 'dive', 'pool'],
  desc: 'Two panes of tempered glass in a chrome frame, a smoky silicone skirt, a split strap. Underwater the murk stops being murk: you can see.',
  clothing: { slot: 'eyes', covers: ['head'], insulation: 0, wind: 0.2, bite: 2, scratch: 6, water: 0.6, look: { part: 'eyes', tex: 'c_hazmat', color: 0x2a2c30 } },
  model: maskModel,
});
defItem({
  key: 'dive_tank', name: 'Dive Tank', cat: 'clothing', weight: 9.5, value: 60, tags: ['clothing', 'dive', 'pool', 'metal'],
  desc: 'A steel cylinder in chipped yellow enamel on a back plate, a regulator, a gauge on a hose. Full. Ten minutes of air if you do not panic. You will panic.',
  clothing: { slot: 'torso_outer', covers: [], insulation: 0, wind: 0, bite: 4, scratch: 4, water: 0, look: { part: 'back', tex: 'c_hazmat', color: 0xe8c020 } },
  model: tankModel,
});
defItem({
  key: 'dive_fins', name: 'Dive Fins', cat: 'clothing', weight: 1.1, value: 18, tags: ['clothing', 'dive', 'pool'],
  desc: 'Open-heel fins, black ribbed blades between yellow rails, spring straps. In water you are quicker than anything that does not want you. On tile you slap.',
  clothing: { slot: 'shoes', covers: ['foot_l', 'foot_r'], insulation: 0.05, wind: 0, bite: 3, scratch: 6, water: 0.8, look: { part: 'feet', tex: 'c_hazmat', color: 0x1e2024 }, speed: 0.82 },
  model: finsModel,
});

// ---- what the Deep leaves behind
defItem({
  key: 'angler_esca', name: 'Angler Lure', cat: 'misc', weight: 0.6, value: 260, noStack: true, tags: ['valuable', 'shiny', 'organic', 'light', 'pool'],
  desc: 'The glowing bulb from the end of the Angler\'s rod, still on a hand of stalk. It has not stopped glowing. Things in the water turn to look at it.',
  model: (mb: MB) => {
    mb.box(-0.06, 0.012, 0, 0.12, 0.024, 0.024, S_STALK);
    mb.sphere(0.03, 0.04, 0, 0.045, 10, 8, S_ESCA, { emissive: 1.4 });
    for (let i = 0; i < 4; i++) mb.box(0.03 + Math.cos(i * 1.6) * 0.04, 0.03 + Math.sin(i * 1.6) * 0.03, 0.03, 0.03, 0.004, 0.004, S_STALK);
  },
});
defItem({
  key: 'dolphin_tooth', name: 'Dolphin Tooth', cat: 'misc', weight: 0.05, value: 14, tags: ['bone', 'organic', 'pool'],
  desc: 'A conical tooth as long as a finger, worn on one side where it grinds against the others. There are three more pushed in behind it, waiting.',
  model: (mb: MB) => { mb.cylinder(0, 0, 0, 0.012, 0.07, 6, S_TOOTH, { rTop: 0.002 }); mb.cylinder(0.02, 0, 0.01, 0.008, 0.05, 6, S_TOOTH, { rTop: 0.002 }); },
});
// ---- loot: the dive cages each hold one piece of the kit, the lockers a chance at any of it
defLoot('dp_kit_mask', [1, 1], [['dive_mask', 1]], 0);
defLoot('dp_kit_tank', [1, 1], [['dive_tank', 1]], 0);
defLoot('dp_kit_fins', [1, 1], [['dive_fins', 1]], 0);
defLoot('dp_locker', [1, 3], [['dive_mask', 1.2], ['dive_fins', 1.2], ['dive_tank', 0.4], ['whistle', 2], ['towel_item', 2], ['swim_goggles', 1], ['water_bottle', 1.5], ['sunscreen', 1], ['chlorine_tablets', 1]], 0.25);
defLoot('dp_drowned', [1, 2], [['dolphin_tooth', 2], ['whistle', 1], ['dive_mask', 0.4], ['wristwatch', 0.6], ['coins', 1.5]], 0.4);
