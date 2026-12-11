// THE APIARY (round 36): the facility's beehive, livestock for the bumble bees. Opened on the lattice (the Wing's
// Apiary node, src/game/facilityTree.ts fz_hive, which opens the room in src/game/labUnlocks.ts); the room itself is
// src/ui/menus/rooms/apiary.ts. This is the colony as data, kept on this browser like the rooms:
//   food    0..1  what the bees have to eat: syrup in the entrance feeder, flowers carried in. Runs down by the hour
//   health  0..1  follows the food (a starved colony sickens slowly, a fed one recovers)
//   mood    0..1  food, flowers in bloom, a calm hand (the smoker before a frame comes out; a frame pulled cold upsets them)
//   frames  0..1  honey in each frame of the super; caps 0..1 how much of it is sealed under wax
//   jelly   0..3  queen cells with royal jelly in them (a contented, healthy colony draws them)
//   bloom   0..1  the flower bed (cut flowers grow back)
// Health and mood drive every yield: honey (honeycomb), wax (honey wax, scraped caps) and royal jelly. What is harvested
// goes down the chute into the next run (src/game/economy/matter.ts dispatch) for the recipes; royal jelly also pays
// research points. A hive hour is two and a half real minutes (a game hour), capped so a week away does not kill them.
import { bus } from '../core/events';
import { dispatch } from './economy/matter';
import { grantResearch } from './research';
import { facRank } from './facilityTree';

export const FRAMES = 8;
const KEY = 'lp.apiary.v1';
const HOUR = 150000;
export interface HiveSt {
  v: 1; food: number; health: number; mood: number; bloom: number; jelly: number;
  frames: number[]; caps: number[]; at: number; smoke: number;
  wax: number; got: { honey: number; wax: number; jelly: number };
}
let st: HiveSt | null = null;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const fresh = (): HiveSt => ({
  v: 1, food: 0.62, health: 0.82, mood: 0.64, bloom: 0.9, jelly: 1,
  frames: [0.88, 0.72, 0.56, 0.93, 0.42, 0.66, 0.81, 0.34], caps: [0.7, 0.5, 0.3, 0.8, 0.12, 0.42, 0.62, 0.05],
  at: Date.now(), smoke: 0, wax: 0, got: { honey: 0, wax: 0, jelly: 0 },
});
function load(): HiveSt {
  if (st) return st;
  let raw: HiveSt | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  st = raw && raw.v === 1 && Array.isArray(raw.frames) && raw.frames.length === FRAMES ? raw : fresh();
  return st;
}
function save() { if (!st) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage blocked */ } }
const changed = () => { save(); bus.emit('hiveChanged', st); };
/** the honey super's rate: a second super (fz_super) makes room for more */
const superMul = () => 1 + 0.5 * Math.max(0, facRank('fz_super'));

/** bring the colony up to now */
export function hive(): HiveSt {
  const s = load(), now = Date.now();
  const h = clamp((now - s.at) / HOUR, 0, 24);
  if (h > 0.002) {
    s.at = now;
    s.food = clamp(s.food - 0.08 * h);
    s.bloom = clamp(s.bloom + 0.12 * h);
    const hT = s.food > 0.15 ? 1 : 0.35;
    s.health = clamp(s.health + (hT - s.health) * (1 - Math.exp(-0.12 * h)));
    const mT = clamp(0.25 + 0.4 * s.food + 0.3 * s.bloom + 0.15 * s.health - (s.food < 0.05 ? 0.3 : 0));
    s.mood = clamp(s.mood + (mT - s.mood) * (1 - Math.exp(-0.35 * h)));
    const rate = 0.085 * s.health * (0.35 + 0.65 * s.mood) * (s.food > 0.05 ? 1 : 0.15) * superMul();
    for (let i = 0; i < FRAMES; i++) {
      s.frames[i] = clamp(s.frames[i] + rate * (0.7 + 0.6 * ((i * 0.618) % 1)) * h);
      s.caps[i] = clamp(s.caps[i] + (Math.max(0, s.frames[i] - 0.2) - s.caps[i]) * (1 - Math.exp(-0.18 * h)), 0, s.frames[i]);
    }
    if (s.mood > 0.62 && s.health > 0.6) s.jelly = clamp(s.jelly + 0.05 * h, 0, 3);
    save();
  }
  return s;
}
/** how many bees are out: a number for the room's swarm */
export const flying = () => { const s = hive(); return Math.round(14 + 42 * s.mood * (0.4 + 0.6 * s.health)); };
/** the smoker was puffed: the next frames come out calm */
export function smoke() { const s = hive(); s.smoke = Date.now(); s.mood = clamp(s.mood + 0.02); changed(); }
const calm = () => Date.now() - hive().smoke < 60000;
/** a frame lifted out */
export function disturb() { const s = hive(); s.mood = clamp(s.mood - (calm() ? 0.01 : 0.07)); changed(); }
/** feed: 'syrup' (the entrance feeder) or 'flowers' (cut from the bed); false when there is nothing to give */
export function feed(kind: 'syrup' | 'flowers'): boolean {
  const s = hive();
  if (kind === 'flowers') { if (s.bloom < 0.2) return false; s.bloom = clamp(s.bloom - 0.45); s.food = clamp(s.food + 0.15); s.mood = clamp(s.mood + 0.14); }
  else { s.food = clamp(s.food + 0.38); s.mood = clamp(s.mood + 0.04); }
  changed();
  return true;
}
/** wax caps scraped off a frame (a fraction of the frame) */
export function uncap(i: number, k: number): number {
  const s = hive(), d = Math.min(s.caps[i], k);
  if (d <= 0) return 0;
  s.caps[i] -= d;
  s.wax += d * 0.9 * (0.6 + 0.4 * s.health);
  let n = 0;
  while (s.wax >= 1) { s.wax -= 1; n++; }
  if (n) { s.got.wax += n; dispatch(Array(n).fill('honey_wax')); }
  changed();
  return n;
}
/** the frame spun out in the extractor: honeycomb into the chute; the drawn comb goes back nearly empty */
export function extract(i: number): number {
  const s = hive(), f = s.frames[i];
  if (f < 0.12) return 0;
  const n = Math.max(1, Math.round(f * 2.6 * (0.55 + 0.45 * s.health) * (0.7 + 0.3 * s.mood)));
  s.frames[i] = 0.04; s.caps[i] = 0;
  s.got.honey += n;
  dispatch(Array(n).fill('honeycomb'));
  changed();
  return n;
}
/** a queen cell scooped: a dose of royal jelly into the chute and two research points to the lab */
export function takeJelly(): number {
  const s = hive();
  if (s.jelly < 1) return 0;
  s.jelly -= 1; s.got.jelly += 1;
  dispatch(['royal_jelly']);
  grantResearch(2, 'royal jelly');
  changed();
  return 2;
}
export function onHive(fn: (s: HiveSt) => void): () => void { return bus.on('hiveChanged', fn); }
/** dev and tests: a fresh colony */
export function resetHive() { st = fresh(); changed(); }
