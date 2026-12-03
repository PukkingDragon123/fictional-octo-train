// THE LAB'S DECOR PIECES (round 30: the commissary is gone): every collectible and piece of furniture that can stand
// in the lab's rooms. None is bought: each is researched on the lattice's decor deck (src/game/facilityTree.ts, the
// f_decor and f_curio nodes), which delivers it into its room (./deliver.ts), and the decorator (./blueprint.ts) moves it.
// All originals of the game's own cast and kit:
//   HEADCASES   big-head vinyl                      STANCE   dramatic-pose statuettes
//   DECOR       the lab's small comforts            FURNITURE   the Institute's own furniture, the world's model itself
//               (src/content/furniture/zr_lab.ts through ../front/build/props3d.ts world())
import * as THREE from 'three';
import { decoMats, type DMats } from './kit';
import type { DecoModel } from './parts';
import { buildVinyl, VINYL } from './vinyl';
import { statueDebtor, statueVoss, statueGuard, statueResearcher, statueLintel, statueDoe } from './statues';
import { decoRug, decoPlant, decoPoster, decoLava, decoFridge, decoNeon, decoJar, decoBobble, decoMoth } from './decor';
import { objDef } from '../../../world/objects';
import { world } from '../front/build/props3d';

export type Series = 'vinyl' | 'stance' | 'decor' | 'furniture';
export interface DecoItem {
  id: string;
  name: string;
  series: Series;
  blurb: string;
  /** footprint radius (m) at scale 1, for spacing and the ghost's floor mark */
  r: number;
  /** model height (m) at scale 1 */
  h: number;
  /** round 30: the model's footprint (m: width along x, depth along z), where it is not round (the furniture) */
  w?: number; d?: number;
  /** where it may go: the floor only, or shelves and tables too */
  place: 'floor' | 'any';
  /** lies flat under other things (rugs) */
  under?: boolean;
  /** scale when set on a shelf / table */
  shelf?: number;
  build(m: DMats): DecoModel;
}

/** each figure's paint seed (kept from the old catalogue, so a figure already on a shelf looks the same) */
const SEED: Record<string, number> = { v_debtor: 6, v_hazmat: 8, v_voss: 9, v_guard: 6, v_calder: 0, v_cowerling: 7, v_hush: 10, v_tallyman: 10, v_mirrorling: 11, v_plushkin: 7 };
const V = (id: string, key: string, blurb: string): DecoItem => ({
  id, name: VINYL[key].label, series: 'vinyl', blurb, r: 0.16, h: 0.5, place: 'any', shelf: 0.5,
  build: (m) => buildVinyl(VINYL[key], m, 0.5, id.length * 7 + (SEED[id] ?? 0)),
});

// ---- the Institute's furniture: footprint and height measured off the world's model the first time they are asked
const size = new Map<string, { r: number; h: number; w: number; d: number }>();
function measure(key: string) {
  let s = size.get(key);
  if (!s) {
    const b = new THREE.Box3().setFromObject(world(key)), v = b.getSize(new THREE.Vector3());
    s = b.isEmpty() ? { r: 0.4, h: 1, w: 0.8, d: 0.8 } : { r: Math.max(0.15, Math.max(v.x, v.z) / 2), h: Math.max(0.1, v.y), w: v.x, d: v.z };
    size.set(key, s);
  }
  return s;
}
const firstLine = (desc: string) => { const m = /^(.+?[.!?])(\s|$)/.exec(desc); return (m ? m[1] : desc).trim(); };
const F = (key: string): DecoItem => ({
  id: 'f_' + key.slice(3), series: 'furniture', place: 'floor',
  get name() { return objDef(key)?.name ?? key; },
  get blurb() { return firstLine(objDef(key)?.desc ?? ''); },
  get r() { return measure(key).r; },
  get h() { return measure(key).h; },
  get w() { return measure(key).w; },
  get d() { return measure(key).d; },
  build: () => ({ obj: world(key) as THREE.Group }),
});
/** the Institute's furniture (src/content/furniture/zr_lab.ts): world keys */
export const LAB_FURNITURE = [
  'zr_lab_coffee_station', 'zr_lab_tea_trolley', 'zr_lab_valve_radio', 'zr_lab_aquarium', 'zr_lab_radiator', 'zr_lab_drafting_table', 'zr_lab_plan_chest',
  'zr_lab_scope_cart', 'zr_lab_centrifuge', 'zr_lab_specimen_fridge', 'zr_lab_fume_hood', 'zr_lab_pipe_manifold', 'zr_lab_safety_shower', 'zr_lab_gurney',
];
/** a furniture piece's decor id */
export const furnitureId = (key: string) => 'f_' + key.slice(3);

export const PIECES: DecoItem[] = [
  // ---- HEADCASES: big-head vinyl
  V('v_debtor', 'debtor', 'The jumpsuit, the number, the band. Head sold separately from the debt.'),
  V('v_hazmat', 'hazmat', 'Sealed for your protection. The visor fogs if you breathe on the box.'),
  V('v_voss', 'voss', 'Arms crossed. Unimpressed. Comes pre-disappointed in you.'),
  V('v_guard', 'guard', 'Visor up, baton ready, absolutely not paid enough.'),
  V('v_calder', 'researcher', 'A gift. Do not tell the others I have a figure.'),
  V('v_cowerling', 'cowerling', 'Six eyes, two ears, one bundle of found things. Do not corner it.'),
  V('v_hush', 'hush', 'Finger to where its lips would be. The box is very, very quiet.'),
  V('v_tallyman', 'tallyman', 'Thirteen beads on three wires. It is counting you.'),
  V('v_mirrorling', 'mirrorling', 'Look into it. Something stands behind you in there.'),
  V('v_plushkin', 'plushkin', 'One eye is a shirt button. It only moves when you blink.'),
  // ---- STANCE: dramatic-pose statuettes
  { id: 's_debtor', name: 'Breakthrough', series: 'stance', blurb: 'The moment the wall turned to jelly. Limited cast, the drips glow.', r: 0.3, h: 1.0, place: 'floor', shelf: 0.42, build: (m) => statueDebtor(m, 1.0) },
  { id: 's_voss', name: 'Remit!', series: 'stance', blurb: 'Staff Sergeant Voss, projected at one-third scale, pointing at you specifically.', r: 0.3, h: 1.0, place: 'floor', shelf: 0.42, build: (m) => statueVoss(m, 1.0) },
  { id: 's_guard', name: 'Hold the Line', series: 'stance', blurb: 'Shield up, baton high, knees bent the way the manual says.', r: 0.32, h: 1.0, place: 'floor', shelf: 0.42, build: (m) => statueGuard(m, 1.0) },
  { id: 's_calder', name: 'Eureka', series: 'stance', blurb: 'Dr. Calder and the first stable sample. The vial really glows.', r: 0.3, h: 1.0, place: 'floor', shelf: 0.42, build: (m) => statueResearcher(m, 1.0) },
  { id: 's_lintel', name: 'The Lintel', series: 'stance', blurb: 'A doorway that wants you, caught mid-lunge. Mind the teeth.', r: 0.33, h: 1.0, place: 'floor', shelf: 0.42, build: (m) => statueLintel(m, 1.0) },
  { id: 's_doe', name: 'Stilt Doe', series: 'stance', blurb: 'Two metres of leg, no eyes, perfect posture.', r: 0.3, h: 1.0, place: 'floor', shelf: 0.42, build: (m) => statueDoe(m, 1.0) },
  // ---- decor
  { id: 'd_rug', name: 'Kilim Rug', series: 'decor', blurb: 'Hand-knotted somewhere with windows. Worn where the pacing goes.', r: 0.75, h: 0.02, place: 'floor', under: true, build: (m) => decoRug(m) },
  { id: 'd_plant', name: 'Snake Plant', series: 'decor', blurb: 'Survives fluorescent light, neglect and the night shift.', r: 0.17, h: 0.8, place: 'any', shelf: 0.6, build: (m) => decoPlant(m) },
  { id: 'd_poster', name: 'Anatomy Chart', series: 'decor', blurb: 'Specimen 02, labelled by hand. Coffee ring included.', r: 0.36, h: 0.95, place: 'floor', build: (m) => decoPoster(m) },
  { id: 'd_lava', name: 'Lava Lamp', series: 'decor', blurb: 'Warm wax rising and sinking. The only calm thing on this level.', r: 0.14, h: 0.57, place: 'any', shelf: 0.7, build: (m) => decoLava(m) },
  { id: 'd_fridge', name: 'Mini Fridge', series: 'decor', blurb: 'Hums. Shudders. Absolutely no samples in the food fridge.', r: 0.3, h: 0.82, place: 'floor', build: (m) => decoFridge(m) },
  { id: 'd_neon', name: 'Gas-Tube Eye', series: 'decor', blurb: 'Bent glass and a tired transformer. It blinks when nobody looks.', r: 0.3, h: 0.52, place: 'any', shelf: 0.75, build: (m) => decoNeon(m) },
  { id: 'd_jar', name: 'Specimen Jar', series: 'decor', blurb: 'E-31, curled up and dreaming. Bubbles rise. Do not shake.', r: 0.14, h: 0.49, place: 'any', shelf: 0.8, build: (m) => decoJar(m) },
  { id: 'd_bobble', name: 'Nodding Grinhound', series: 'decor', blurb: 'Yes. Yes. Yes. Good boy. Do not feed.', r: 0.2, h: 0.62, place: 'any', shelf: 0.6, build: (m) => decoBobble(m) },
  { id: 'd_moth', name: 'Pinned Lumenmoth', series: 'decor', blurb: 'Its scales still glow, a little, at night.', r: 0.22, h: 0.58, place: 'any', shelf: 0.7, build: (m) => decoMoth(m) },
  // ---- FURNITURE: the Institute's own
  ...LAB_FURNITURE.map(F),
];

export const ITEM = new Map(PIECES.map((i) => [i.id, i]));
/** the starter gifts (the researcher hands them over) */
export const GIFTS = ['v_calder', 'd_plant'];

/** build a fresh model of an item (materials are shared and ref-counted) */
let MATS: DMats | null = null;
export function makeModel(id: string): DecoModel | null {
  const it = ITEM.get(id);
  if (!it) return null;
  try { return it.build(MATS ??= decoMats()); } catch (e) { console.warn('deco model', id, e); return null; }
}
