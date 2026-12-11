// THE DEEP END (round 35): through a glass door at the back of the Poolrooms' pump plant, a tiled hall
// round the deepest pool in the Institute. It goes down in tiled terraces, a step every metre, twelve and a
// half metres to a cast-iron grate as wide as a room (the Throat, dp_drain): under the grate the dark does not
// stop. Lamps in tiled risers on the terraces light it all the way down. A locker room with three wire dive
// cages (mask, tank, fins: src/content/items/zl_deep_items.ts) and lockers; a diving board; a slide tower by
// the north-west corner whose slide is a mouth (src/game/deepSlide.ts) running round the hall above the deck and
// spitting into the pool. Diving: src/game/diving.ts. The Throat goes down to the Deep (z_deep.ts).
//   z.meta.deepend = { pool, drain, tower, slide, posts, cages }
import * as THREE from 'three';
import { defZone } from '../worldGraph';
import { Zone } from '../zone';
import { ZoneBuilder } from './builder';
import { Furnisher } from './furnish';
import { Rng } from '../../core/rng';
import { type Ctx, type Rot, arrive, put, force, decal, hh } from './weird_kit';

const W = 100, H = 78;
const DECK = 'tile_pool', WHITE = 'tile_white', WALL = 'tile', PAPER = 'wall_pool';
const C_HALL = 1, C_LOCK = 2, C_DEEP = 3;
type R = { x0: number; y0: number; x1: number; y1: number };
const rect = (x0: number, y0: number, x1: number, y1: number): R => ({ x0, y0, x1, y1 });
const HALL = rect(24, 3, 96, 74), LOCK = rect(3, 3, 23, 34), ENTRY = rect(3, 35, 23, 50), PUMP = rect(3, 51, 23, 74);
export const DE_POOL = rect(36, 14, 86, 66);
/** the terrace ring of a pool tile (0 at the rim) and its depth */
export const deRing = (x: number, y: number) => Math.min(x - DE_POOL.x0, DE_POOL.x1 - x, y - DE_POOL.y0, DE_POOL.y1 - y);
export const deDepth = (d: number) => (d <= 1 ? -1.4 : Math.max(-12.6, -1.4 - (d - 1) * 0.56));
const DRAIN: [number, number] = [61, 40];
// (round 35 send-back) the tower stands out from the north-west corner, so the mouth on its platform opens
// south, to the deck and the camera, and the flume runs north out of its throat before it turns east
const TOWER: [number, number] = [26, 11];

/** the mouth slide: from the tower's platform round the north, east and south decks and down into the pool ([x, z, y]) */
function slidePath(): [number, number, number][] {
  const P: [number, number, number][] = [];
  const add = (x: number, z: number, y: number) => P.push([x, z, y]);
  // out of the mouth north, straight while the jaws are round it, then a turn east along the north wall
  add(TOWER[0] + 1.0, TOWER[1] - 0.2, 6.32);
  add(TOWER[0] + 1.0, TOWER[1] - 1.4, 6.3);
  add(TOWER[0] + 1.0, TOWER[1] - 2.6, 6.27);
  for (let k = 1; k <= 4; k++) { const a = Math.PI - (k / 4) * (Math.PI / 2); add(TOWER[0] + 3.4 + Math.cos(a) * 2.4, TOWER[1] - 3.0 - Math.sin(a) * 2.4, 6.26 - k * 0.03); }
  // the north deck: a long run east with a lazy S in it (eased in from the turn)
  for (let x = 32; x <= 88; x += 2) add(x, 8.6 + Math.sin((x - 30) * 0.11) * 1.6 - 3.0 * Math.max(0, 1 - (x - 30) / 12) ** 2, 6.1 - (x - 30) * 0.026);
  // the north-east corner: a wide turn south
  for (let k = 1; k <= 6; k++) { const a = -Math.PI / 2 + (k / 6) * (Math.PI / 2); add(88 + Math.cos(a) * 4, 13 + Math.sin(a) * 4.4, 4.55 - k * 0.07); }
  // the east deck: down the side in two big S-bends
  for (let z = 15; z <= 66; z += 2) add(92 + Math.sin((z - 15) * 0.16) * 1.8, z, 4.1 - (z - 15) * 0.04);
  // the south-east corner, round to the west
  for (let k = 1; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); add(88 + Math.cos(a) * 4, 66 + Math.sin(a) * 4.2, 2.05 - k * 0.06); }
  // the south deck west, then the throat turns north and plunges into the water
  for (let x = 86; x >= 70; x -= 2) add(x, 70.2 + Math.sin((86 - x) * 0.2) * 0.8, 1.7 - (86 - x) * 0.03);
  add(67.5, 69.4, 1.1); add(65.5, 67.6, 0.65); add(64.4, 65.4, 0.15); add(63.8, 63.2, -0.45);
  return P;
}

export function generateDeepEnd(z: Zone, seed: number) {
  const rng = new Rng(seed);
  const b = new ZoneBuilder(z, rng);
  const f = new Furnisher(b, rng);
  const c: Ctx = { z, b, f, rng, seed };
  z.name = 'The Deep End';
  const fill = (r: R, floor: string, h = 0) => b.fillFloor(r.x0, r.y0, r.x1, r.y1, floor, h);

  // ============================================================ shells
  for (const [r, floor, wall] of [[HALL, DECK, WALL], [LOCK, WHITE, WALL], [ENTRY, 'tile_pool_blue', WALL], [PUMP, 'concrete', 'cinder']] as const) { fill(r, floor); b.roomWalls(r.x0, r.y0, r.x1, r.y1, wall); }
  b.paper(0, 0, W - 1, H - 1, PAPER);
  b.paper(PUMP.x0, PUMP.y0, PUMP.x1, PUMP.y1, 'wall_cinder');
  b.addRoom('The Deep End', 'pool_hall', HALL.x0, HALL.y0, HALL.x1, HALL.y1, { circuit: C_HALL, temp: 27 });
  b.addRoom('Dive Lockers', 'changing', LOCK.x0, LOCK.y0, LOCK.x1, LOCK.y1, { circuit: C_LOCK, temp: 24, lootMul: 1.2 });
  b.addRoom('Footbath', 'foyer', ENTRY.x0, ENTRY.y0, ENTRY.x1, ENTRY.y1, { circuit: C_LOCK, temp: 24 });
  b.addRoom('Filter Room', 'pumps', PUMP.x0, PUMP.y0, PUMP.x1, PUMP.y1, { circuit: C_LOCK, temp: 22, lootMul: 1.2 });
  // openings: the poolrooms door, footbath -> lockers, footbath -> hall, lockers -> hall, footbath -> filter room
  b.door(ENTRY.x0, 43, 1, 'door_glass', { portal: 'r_pools_deepend', sign: 'pool' });
  b.portal({ id: 'r_pools_deepend', x: ENTRY.x0, y: 43, kind: 'door', to: 'pools', tx: 122, ty: 81, label: 'Go back through to the Poolrooms' });
  arrive(b, 'p_pools_deepend', ENTRY.x0 + 3, 43, 'e', 3);
  for (const x of [12, 13]) b.arch(x, ENTRY.y0, 0);
  for (const y of [42, 43, 44]) b.gap(HALL.x0, y, 1);
  for (const y of [18, 19]) b.arch(HALL.x0, y, 1);
  b.door(14, PUMP.y0, 0, 'door_metal', { sign: 'staff' });
  // the footbath: a trough of warm shallow water you have to walk through
  b.fillFloor(15, 41, 22, 45, 'water_shallow', -0.15);
  for (const x of [5, 9]) put(c, 'shower_pool', x, ENTRY.y1, 2);
  put(c, 'towel_stack', 20, ENTRY.y0 + 1, 0);
  b.obj('exit_sign', ENTRY.x0 + 1, 42, 1);

  // ============================================================ the dive lockers
  for (let x = LOCK.x0 + 1; x <= LOCK.x1 - 1; x++) if (x !== 12 && x !== 13) put(c, 'locker', x, LOCK.y0, 0, { loot: 'dp_locker' });
  for (let y = LOCK.y0 + 3; y <= LOCK.y1 - 4; y += 1) if (y % 6 !== 0) put(c, 'locker', LOCK.x0, y, 3 as Rot, { loot: 'dp_locker' });
  for (const y of [10, 16, 22, 28]) put(c, 'bench', 9, y, 0);
  // the three dive cages: the kit, one piece in each, against the hall wall
  const cages: [number, number, string][] = [[LOCK.x1, 9, 'dp_kit_mask'], [LOCK.x1, 12, 'dp_kit_tank'], [LOCK.x1, 15, 'dp_kit_fins']];
  for (const [x, y, loot] of cages) force(c, 'dp_dive_cage', x, y, 1 as Rot, { loot });
  put(c, 'towel_rack', LOCK.x0 + 6, LOCK.y1, 2);
  put(c, 'towel_stack', 18, 30, 0);
  for (let i = 0; i < 4; i++) f.floorLoot('dp_locker', rng.int(LOCK.x0 + 2, LOCK.x1 - 3), rng.int(LOCK.y0 + 2, LOCK.y1 - 2));
  for (let x = 5; x <= 21; x += 6) for (const y of [9, 21, 31]) b.light(x + 0.5, y + 0.5, 'fluoro', { color: 0xf2fbff, intensity: 0.85, radius: 8, y: 2.8, circuit: C_LOCK });

  // ============================================================ the filter room: sand filters, a fuse box, wet concrete
  for (const x of [6, 11, 16]) put(c, 'pump_machine', x, PUMP.y0 + 3, 0);
  put(c, 'water_heater', 21, PUMP.y0 + 2, 0); put(c, 'boiler', 20, PUMP.y1 - 3, 2);
  put(c, 'tool_chest', 4, PUMP.y1 - 2, 3 as Rot); put(c, 'shelf_metal', 4, PUMP.y1 - 5, 3 as Rot);
  for (let x = 6; x <= 20; x += 7) b.light(x + 0.5, 64.5, 'fluoro', { color: 0xeef6ff, intensity: 0.7, radius: 8, y: 2.8, circuit: C_LOCK });
  for (let i = 0; i < 6; i++) b.fillFloor(rng.int(5, 19), rng.int(57, 72), rng.int(5, 19), rng.int(57, 72), 'concrete_wet');
  f.floorLoot('pool_storage', 12, 68); f.floorLoot('floor_generic', 8, 60);

  // ============================================================ the pool: tiled terraces down to the Throat
  const P = DE_POOL;
  for (let y = P.y0; y <= P.y1; y++) for (let x = P.x0; x <= P.x1; x++) {
    const d = deRing(x, y);
    b.fillFloor(x, y, x, y, d < 8 ? 'dp_deep_a' : d < 15 ? 'dp_deep_b' : 'dp_deep_c', deDepth(d));
  }
  // the deck's coping: a band of blue tile round the rim
  for (let x = P.x0 - 1; x <= P.x1 + 1; x++) for (const y of [P.y0 - 1, P.y1 + 1]) b.fillFloor(x, y, x, y, 'tile_pool_blue');
  for (let y = P.y0; y <= P.y1; y++) for (const x of [P.x0 - 1, P.x1 + 1]) b.fillFloor(x, y, x, y, 'tile_pool_blue');
  // the Throat at the bottom
  force(c, 'dp_drain', DRAIN[0] - 1, DRAIN[1] - 1, 0);
  b.portal({ id: 'p_deepend_throat', x: DRAIN[0], y: DRAIN[1], kind: 'manhole', to: 'deep', tx: 10, ty: 46, label: 'Go down through the Throat', hidden: true });
  arrive(b, 'r_deep_throat', DRAIN[0], DRAIN[1] - 3, 's', 2);
  // lamps in tiled risers on the terraces, facing in, all the way down
  const lampAt = (x: number, y: number, rot: Rot) => { const o = force(c, 'dp_pool_lamp', x, y, rot); if (o) o.state.circuit = C_DEEP; };
  for (const d of [2, 7, 12, 17]) {
    const x0 = P.x0 + d, x1 = P.x1 - d, y0 = P.y0 + d, y1 = P.y1 - d, step = d < 12 ? 6 : 5;
    for (let x = x0 + 3; x <= x1 - 3; x += step) { lampAt(x, y0, 0); lampAt(x, y1, 2); }
    for (let y = y0 + 3; y <= y1 - 3; y += step) { lampAt(x0, y, 3 as Rot); lampAt(x1, y, 1); }
  }
  for (const [dx, dy, r] of [[-3, 0, 3], [3, 0, 1], [0, -3, 0], [0, 3, 2]] as const) lampAt(DRAIN[0] + dx, DRAIN[1] + dy, r as Rot);
  // the water itself carries light down: a blue fill at each depth so the bottom reads clearly from the deck
  for (const [d, rad, inten] of [[4, 10, 0.4], [10, 9, 0.45], [16, 8, 0.5]] as const) {
    for (const [x, y] of [[P.x0 + d + 4, P.y0 + d + 4], [P.x1 - d - 4, P.y0 + d + 4], [P.x0 + d + 4, P.y1 - d - 4], [P.x1 - d - 4, P.y1 - d - 4]]) b.light(x + 0.5, y + 0.5, 'screen', { color: 0x8ee8ff, intensity: inten, radius: rad, y: deDepth(d) + 1.6, circuit: 0 });
  }
  b.light(DRAIN[0] + 0.5, DRAIN[1] + 0.5, 'screen', { color: 0xaef4ff, intensity: 0.75, radius: 11, y: -10.6, circuit: 0 });
  // ladders at the rim, the diving board over the deep water, lifeguard stands
  for (const x of [44, 78]) { put(c, 'pool_ladder', x, P.y0 - 1, 0); put(c, 'pool_ladder', x, P.y1 + 1, 2); }
  for (const y of [26, 54]) { put(c, 'pool_ladder', P.x0 - 1, y, 3 as Rot); put(c, 'pool_ladder', P.x1 + 1, y, 1); }
  for (const x of [56, 66]) put(c, 'diving_board', x, P.y0 - 3, 0);
  put(c, 'lifeguard_chair', P.x0 - 3, 40, 3 as Rot); put(c, 'lifeguard_chair', P.x1 + 3, 30, 1);
  put(c, 'pl_rescue', 30, HALL.y1, 2); put(c, 'pl_clock', 60, HALL.y0, 0);
  for (const x of [40, 46, 72, 78]) put(c, 'pool_lounger', x, HALL.y1 - 1, 2);
  for (let i = 0; i < 6; i++) f.anywhere('float_ring', P.x0 + 2, P.y0 + 2, P.x1 - 2, P.y1 - 2);

  // ============================================================ the slide tower (the mouth: src/game/deepSlide.ts)
  force(c, 'dp_slide_tower', TOWER[0], TOWER[1], 0);
  const slide = slidePath();
  // its feet (round 35 send-back): a post every 6.5 m along it (deepSlide.ts draws them where these say), and
  // the deck under the run where the tube comes down within two metres of it, are solid (dp_slide_foot)
  const curve = new THREE.CatmullRomCurve3(slide.map(([x, zz, y]) => new THREE.Vector3(x, y, zz)), false, 'centripetal');
  curve.arcLengthDivisions = 2400;
  const L = curve.getLength(), pv = new THREE.Vector3();
  const posts: [number, number, number][] = [];
  const foot = new Set<number>();
  const dry = (x: number, y: number) => z.inb(x, y) && !!z.floor[z.idx(x, y)] && !z.floorAt(x, y)?.water;
  for (let s = 3.5; s < L - 11; s += 6.5) {
    const sr = Math.round(s / 0.3) * 0.3;
    curve.getPointAt(Math.min(1, sr / L), pv);
    const gx = Math.floor(pv.x), gz = Math.floor(pv.z);
    if (!dry(gx, gz) || pv.y - 0.12 - z.heightAt(gx, gz) < 0.6) continue;
    posts.push([+pv.x.toFixed(3), +pv.z.toFixed(3), +pv.y.toFixed(3)]);
    foot.add(gz * W + gx);
  }
  for (let s = 0; s < L; s += 0.25) {
    curve.getPointAt(s / L, pv);
    const gx = Math.floor(pv.x), gz = Math.floor(pv.z);
    if (!z.inb(gx, gz) || pv.y - 0.96 - z.heightAt(gx, gz) >= 2.0) continue;
    for (const [dx, dz] of [[0, 0], [0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75]]) foot.add(Math.floor(pv.z + dz) * W + Math.floor(pv.x + dx));
  }
  for (const i of foot) {
    const x = i % W, y = (i / W) | 0;
    if (!dry(x, y) || (x >= TOWER[0] && x <= TOWER[0] + 1 && y >= TOWER[1] && y <= TOWER[1] + 1)) continue;
    force(c, 'dp_slide_foot', x, y, 0);
  }

  // ============================================================ the hall's light: skylights over the deck and the water
  for (let x = HALL.x0 + 4; x <= HALL.x1 - 2; x += 8) for (let y = HALL.y0 + 4; y <= HALL.y1 - 2; y += 8) {
    const inPool = x >= P.x0 && x <= P.x1 && y >= P.y0 && y <= P.y1;
    b.light(x + 0.5, y + 0.5, 'sky', { color: 0xeaf6ff, intensity: inPool ? 0.5 : 0.62, radius: 9, y: 6.5, circuit: C_HALL });
  }
  // wet deck, a few stains, loot on the deck
  for (let i = 0; i < 40; i++) {
    const x = rng.int(HALL.x0 + 1, HALL.x1 - 1), y = rng.int(HALL.y0 + 1, HALL.y1 - 1);
    if (x >= P.x0 - 1 && x <= P.x1 + 1 && y >= P.y0 - 1 && y <= P.y1 + 1) continue;
    decal(z, hh(x, y, 3) < 0.6 ? 'decal_puddle' : 'decal_stain_dark', x + 0.5, y + 0.5, 0.8 + hh(x, y, 4), 0.8 + hh(x, y, 5), hh(x, y, 6) * 6);
  }
  for (let i = 0; i < 5; i++) { const x = rng.int(HALL.x0 + 1, P.x0 - 3), y = rng.int(HALL.y0 + 8, HALL.y1 - 2); f.floorLoot('pool_storage', x, y); }

  // ============================================================ meta, env, inhabitants
  z.meta.deepend = { pool: [P.x0, P.y0, P.x1, P.y1], drain: DRAIN, tower: TOWER, slide, posts, cages: cages.map(([x, y]) => [x, y]) };
  for (const cc of [C_HALL, C_LOCK, C_DEEP]) z.power.set(cc, true);
  z.env = {
    ...z.env,
    ambient: 0xbcd4da, ambientI: 0.62, fog: 0xd8eef2, fogNear: 24, fogFar: 60, void: 0xa8c8cc, temp: 27,
    sky: false, grade: 'deepend', reverb: 'pool', ambience: 'pool', music: 'pads',
  };
  z.spawnTable = [['dp_fish_school', 3], ['mold_sponge', 1.2], ['frog_piranha', 1]];
  z.creatureCap = 7;
}

defZone({
  key: 'deepend', name: 'The Deep End', W, H, depth: 3,
  blurb: 'A tiled hall round the deepest pool in the Institute: terraces of tile going down and down under lamplight to a grate at the bottom, and a slide in the corner that breathes.',
  gen: (z, s) => { generateDeepEnd(z, s); },
});
