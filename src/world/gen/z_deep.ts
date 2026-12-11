// THE DEEP (round 35): what is under the Throat (the drain at the bottom of the Deep End, z_deepend.ts).
// All of it is under water: there is no surface and nothing to breathe, so nobody comes down without a tank
// (src/game/diving.ts). A pool hall that went on sinking: drowned changing rooms and lockers on their sides,
// lamps still burning in their risers, fields of the mold sponge, schools of the white fish, the Dolphin's
// larder in a grotto full of bones, and the Angler's bowl, dark but for its lure. Past the bowl, a culvert
// whose grille is torn away: the Outfall, which comes up in the tunnels. That is the way out.
//   z.meta.deep = { arena: [cx, cy, r], larder: [x, y], mold: [x0, y0, x1, y1][], outfall: [x, y] }
import { defZone } from '../worldGraph';
import { Zone } from '../zone';
import { ZoneBuilder } from './builder';
import { Furnisher } from './furnish';
import { Rng } from '../../core/rng';
import { type Ctx, type Rot, arrive, put, force, decal, hh } from './weird_kit';

const W = 112, H = 96;
const C_LAMPS = 1;
export const DP_ARENA: [number, number, number] = [84, 68, 15];
const LARDER: [number, number] = [86, 16];
const OUTFALL: [number, number] = [107, 66];

export function generateDeep(z: Zone, seed: number) {
  const rng = new Rng(seed);
  const b = new ZoneBuilder(z, rng);
  const f = new Furnisher(b, rng);
  const c: Ctx = { z, b, f, rng, seed };
  z.name = 'The Deep';
  const set = (x: number, y: number, floor: string, h: number) => b.fillFloor(x, y, x, y, floor, Math.round(h * 10) / 10);

  // ============================================================ the seabed: silt over drowned tile, rolling, a little deeper to the east
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const roll = Math.sin(x * 0.13 + Math.sin(y * 0.07) * 2) * 0.7 + Math.sin(y * 0.11 + x * 0.03) * 0.5 + (hh(x >> 2, y >> 2, 11) - 0.5) * 0.5;
    set(x, y, hh(x, y, 12) < 0.18 ? 'dp_drowned' : 'dp_silt', -5.2 - x * 0.012 + roll);
  }
  b.roomWalls(2, 2, W - 3, H - 3, 'tile');
  b.paper(0, 0, W - 1, H - 1, 'wall_pool');
  b.addRoom('The Deep', 'deep', 2, 2, W - 3, H - 3, { circuit: C_LAMPS, temp: 9 });

  // ============================================================ the Throat: the round tiled foot of the shaft you came down
  for (let y = 38; y <= 54; y++) for (let x = 3; x <= 17; x++) {
    const d = Math.hypot(x - 9.5, y - 46);
    if (d < 7.5) set(x, y, d < 2.2 ? 'dp_deep_c' : 'dp_deep_b', -3.6 - Math.max(0, d - 2.2) * 0.12);
  }
  b.portal({ id: 'r_deep_throat', x: 6, y: 46, kind: 'ladder', to: 'deepend', tx: 61, ty: 37, label: 'Swim back up the Throat' });
  arrive(b, 'p_deepend_throat', 10, 46, 'e', 4);
  for (const [x, y, r] of [[13, 41, 0], [13, 51, 2], [16, 46, 1]] as const) force(c, 'dp_pool_lamp', x, y, r as Rot);
  b.light(9.5, 46.5, 'screen', { color: 0xbff6ff, intensity: 0.9, radius: 11, y: -1.2, circuit: 0 });

  // ============================================================ drowned changing rooms: tiled cells, half their walls down
  const ruins: [number, number, number, number][] = [];
  for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 3; gx++) {
    const x0 = 22 + gx * 12, y0 = 14 + gy * 16, x1 = x0 + 9, y1 = y0 + 11;
    if (hh(gx, gy, 21) < 0.12) continue;
    ruins.push([x0, y0, x1, y1]);
    const h = -3.4 - hh(gx, gy, 22) * 1.2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, hh(x, y, 23) < 0.25 ? 'dp_silt' : 'dp_drowned', h + (hh(x, y, 24) < 0.1 ? -0.2 : 0));
    // walls: runs of tile with gaps where they came down (the gaps are what you swim through)
    const run = (a0: number, a1: number, wall: (a: number) => void) => { for (let a = a0; a <= a1; a++) if (hh(a, x0 + y0, 25) > 0.38) wall(a); };
    run(x0, x1, (x) => b.hwall(x, x, y0, 'tile')); run(x0, x1, (x) => b.hwall(x, x, y1 + 1, 'tile'));
    run(y0, y1, (y) => b.vwall(x0, y, y, 'tile')); run(y0, y1, (y) => b.vwall(x1 + 1, y, y, 'tile'));
    // lockers on their backs, a bench, a lamp still burning
    for (let k = 0; k < 3; k++) put(c, 'locker', x0 + 1 + k * 3, y0 + 1 + (k % 2) * 4, (k % 4) as Rot, { loot: 'dp_drowned' });
    put(c, 'bench', x0 + 3, y1 - 2, 0);
    force(c, 'dp_pool_lamp', x0 + 5, y0 + 6, (gx % 4) as Rot);
    if (hh(gx, gy, 26) < 0.5) f.floorLoot('dp_drowned', x0 + 4, y0 + 4);
  }

  // ============================================================ the mold fields (the mold sponge: src/creatures/species/dp_deep.ts)
  const mold: [number, number, number, number][] = [[24, 78, 58, 92], [60, 36, 74, 56], [40, 4, 66, 12]];
  for (const [x0, y0, x1, y1] of mold) for (let i = 0; i < 26; i++) {
    const x = rng.int(x0, x1), y = rng.int(y0, y1);
    decal(z, 'decal_mold', x + 0.5, y + 0.5, 1.2 + hh(x, y, 31) * 2.2, 1.2 + hh(x, y, 32) * 2.2, hh(x, y, 33) * 6, 0x6a8a3a, 0.85);
  }

  // ============================================================ the Dolphin's larder: a grotto of bones in the north-east
  for (let y = 6; y <= 28; y++) for (let x = 72; x <= 104; x++) {
    const d = Math.hypot((x - LARDER[0]) / 1.4, y - LARDER[1]);
    if (d < 10) set(x, y, d < 6 ? 'dp_drowned' : 'dp_silt', -6.2 - (10 - d) * 0.12);
  }
  for (const [dx, dy, r] of [[-4, -2, 0], [2, 1, 1], [-1, 4, 2], [5, -3, 0], [-6, 3, 1]] as const) force(c, 'dp_larder', LARDER[0] + dx, LARDER[1] + dy, r as Rot);
  for (let i = 0; i < 14; i++) decal(z, i % 3 ? 'decal_stain_dark' : 'decal_blood_pool', LARDER[0] + rng.float(-8, 8), LARDER[1] + rng.float(-5, 5), 1 + rng.float(0, 1.4), 1 + rng.float(0, 1.4), rng.float(0, 6), 0x5a3a3a, 0.7);
  f.floorLoot('dp_drowned', LARDER[0] + 1, LARDER[1] - 1); f.floorLoot('dp_drowned', LARDER[0] - 3, LARDER[1] + 2);
  force(c, 'dp_pool_lamp', LARDER[0] - 9, LARDER[1], 3 as Rot);

  // ============================================================ the Angler's bowl: dark, deep, the lure its only light
  const [ax, ay, ar] = DP_ARENA;
  for (let y = ay - ar - 2; y <= ay + ar + 2; y++) for (let x = ax - ar - 2; x <= ax + ar + 2; x++) {
    const d = Math.hypot(x - ax, y - ay);
    if (d > ar + 1.5 || !z.inb(x, y)) continue;
    const k = Math.max(0, 1 - d / ar);
    set(x, y, d < ar * 0.55 ? 'dp_abyss' : d < ar * 0.85 ? 'dp_deep_c' : 'dp_silt', -6.4 - Math.sqrt(k) * 6.0);
  }
  // a ring of dead lamps round the rim, two still lit
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, x = Math.round(ax + Math.cos(a) * (ar + 0.5)), y = Math.round(ay + Math.sin(a) * (ar + 0.5));
    const o = force(c, 'dp_pool_lamp', x, y, 0);
    if (o && i % 5 !== 1) o.state.broken = true;
  }
  for (let i = 0; i < 18; i++) decal(z, 'decal_stain_dark', ax + rng.float(-ar, ar) * 0.7, ay + rng.float(-ar, ar) * 0.7, 1 + rng.float(0, 2), 1 + rng.float(0, 2), rng.float(0, 6), 0x2a3a3a, 0.6);

  // ============================================================ the Outfall: the way out, past the bowl
  for (let y = OUTFALL[1] - 5; y <= OUTFALL[1] + 5; y++) for (let x = OUTFALL[0] - 8; x <= W - 3; x++) set(x, y, 'dp_drowned', -6.0);
  force(c, 'dp_outfall', OUTFALL[0], OUTFALL[1] - 1, 1 as Rot);
  b.portal({ id: 'p_deep_outfall', x: OUTFALL[0] - 1, y: OUTFALL[1], kind: 'walk', to: 'tunnels', tx: 24, ty: 20, label: 'Swim up the Outfall' });
  b.light(OUTFALL[0] - 1.5, OUTFALL[1] + 0.5, 'sky', { color: 0xd8f0ff, intensity: 0.8, radius: 9, y: -3.5, circuit: 0 });
  force(c, 'dp_pool_lamp', OUTFALL[0] - 6, OUTFALL[1] - 4, 0); force(c, 'dp_pool_lamp', OUTFALL[0] - 6, OUTFALL[1] + 4, 2);

  // ============================================================ light: the water carries it a long way (bright, never murky)
  for (let y = 8; y < H - 4; y += 11) for (let x = 8; x < W - 4; x += 11) {
    const inArena = Math.hypot(x - ax, y - ay) < ar + 3;
    if (inArena) continue;
    b.light(x + 0.5, y + 0.5, 'screen', { color: 0x9eeaf4, intensity: 0.55, radius: 12, y: z.heightAt(x, y) + 3.5, circuit: 0 });
  }
  for (let i = 0; i < 10; i++) {
    const x = rng.int(20, 70), y = rng.int(8, 90);
    if (!z.solid[z.idx(x, y)]) { const o = force(c, 'dp_pool_lamp', x, y, (i % 4) as Rot); if (o && i % 4 === 3) o.state.broken = true; }
  }

  // ============================================================ meta, env, inhabitants
  z.meta.deep = { arena: DP_ARENA, larder: LARDER, mold, outfall: OUTFALL, ruins };
  z.power.set(C_LAMPS, true);
  z.env = {
    ...z.env,
    ambient: 0x7ab8c0, ambientI: 0.6, fog: 0x2a7078, fogNear: 14, fogFar: 40, void: 0x1e5a62, temp: 9,
    sky: false, grade: 'deep', reverb: 'pool', ambience: 'pool', music: 'pads',
  };
  z.spawnTable = [['dp_fish_school', 4], ['mold_sponge', 3], ['dp_dolphin', 0.6]];
  z.creatureCap = 12;
}

defZone({
  key: 'deep', name: 'The Deep', W, H, depth: 4,
  blurb: 'Under the Throat the pool goes on sinking: drowned changing rooms, lamps still burning in their risers, mold, fish, bones. No surface. No air.',
  gen: (z, s) => { generateDeep(z, s); },
});
