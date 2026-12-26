// What the floor and the clothes answer with (round 42): dust and drops off the foot that really landed, a scuff when a
// foot brakes or takes a turn, the carpet torn up by a slide, the puff of a landing, the pack and the suit moving.
// Everything is read from the animator's own planted feet and the action it is playing, so a remote unit does the same
// from its replicated state. Recorded sounds only; nothing here allocates per frame. Amounts: FEEL.fx.
import { G } from '../game/G';
import { bus } from '../core/events';
import { PK } from '../gore/particles';
import { FEEL } from '../entities/feel';
import type { Player } from '../entities/player';
import type { Particles } from '../gore/particles';

const F = FEEL.fx;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** what comes up off each surface: colour, how much, drops instead of dust, and what a sole dragged over it sounds like */
const FLOOR: Record<string, { c: number; k: number; drops?: boolean; scuff: string }> = {
  carpet: { c: 0x8f8056, k: 1, scuff: 'carpet_rustle' }, wetcarpet: { c: 0xa9b6b0, k: 0.8, drops: true, scuff: 'carpet_rustle' },
  concrete: { c: 0xa9a598, k: 0.8, scuff: 'dmg_scrape_soft' }, tile: { c: 0xcfd2cc, k: 0.25, scuff: 'dmg_scrape_soft' },
  linoleum: { c: 0xc4c4b8, k: 0.2, scuff: 'dmg_scrape_soft' }, wood: { c: 0xb59a72, k: 0.45, scuff: 'dmg_scrape_soft' },
  metal: { c: 0x9a9a98, k: 0.15, scuff: 'dmg_scrape_soft' }, grass: { c: 0x7c8a52, k: 0.6, scuff: 'carpet_rustle' },
  dirt: { c: 0x9a7d54, k: 1.2, scuff: 'carpet_rustle' }, gravel: { c: 0x9d9688, k: 1, scuff: 'dmg_scrape_soft' },
  water: { c: 0xbfe0ea, k: 1.4, drops: true, scuff: 'carpet_rustle' }, deep: { c: 0xbfe0ea, k: 1.4, drops: true, scuff: 'carpet_rustle' },
};
interface Mem { scuffT: number; packT: number; act: string; u: number; slid: number; drip: number; x: number; z: number; steps: number }
const mem = new WeakMap<Player, Mem>();
const memOf = (p: Player) => { let m = mem.get(p); if (!m) mem.set(p, m = { scuffT: 0, packT: 0, act: '', u: 0, slid: 0, drip: 0, x: p.x, z: p.z, steps: 0 }); return m; };
const dustOf = () => (G.destruct as { dust?: Particles } | undefined)?.dust;
const shown = (p: Player) => p.zoneKey === G.local?.zoneKey && !p.body.dead && !(p as { inVehicle?: unknown }).inVehicle;
const floorOf = (p: Player) => FLOOR[G.getZone(p.zoneKey)?.floorAt(p.tileX(), p.tileY())?.sound ?? 'concrete'] ?? FLOOR.concrete;
const say = (k: string, x: number, z: number, v: number) => { try { G.audio?.at?.(k, x, z, v); } catch { /* no audio */ } };

/** n puffs (or drops) thrown up at a point, carried along (dx, dz) at speed s */
function puff(d: Particles, f: { c: number; drops?: boolean }, x: number, y: number, z: number, n: number, dx: number, dz: number, s: number, spread: number, size = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * spread;
    if (f.drops) d.add(PK.Drop, x + Math.cos(a) * r * 0.4, y + 0.03, z + Math.sin(a) * r * 0.4, dx * s + Math.cos(a) * rnd(0.3, 1), rnd(0.8, 1.9), dz * s + Math.sin(a) * rnd(0.3, 1), rnd(0.014, 0.026) * size, rnd(0.35, 0.6), f.c, 0.4);
    else d.add(PK.Dust, x + Math.cos(a) * r, y + rnd(0.02, 0.06), z + Math.sin(a) * r, dx * s + Math.cos(a) * rnd(0.05, 0.3), rnd(0.12, 0.42), dz * s + Math.sin(a) * rnd(0.05, 0.3), rnd(0.014, 0.032) * size, rnd(0.35, 0.8), f.c);
  }
}
const count = (n: number) => Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);

// ---------------------------------------------------------------- a foot came down
bus.on('footstep', (p: Player) => {
  if (!p?.anim || !shown(p)) return;
  const g = p.anim.gait, ft = g.feet[g.lastFoot], d = dustOf(), f = floorOf(p), m = memOf(p);
  // the foot's own spot in the world (the gait keeps its tracks in a drift-free frame)
  const x = ft.px - (g.trkX - p.x), z = ft.pz - (g.trkZ - p.z), y = p.y ?? 0, v = g.v, run = Math.min(1, Math.max(0, (v - F.dustV) / 1.6));
  const wet = p.body.wetness > F.wet ? { c: 0xbfe0ea, drops: true } : null;
  if (d && !p.sneaking) {
    const n = f.drops ? (0.6 + run * 2.4) * f.k : run * F.dust * f.k;
    if (n > 0) puff(d, f, x, y, z, count(n), -g.dirX, -g.dirZ, 0.25 + run * 0.35, 0.06);
    if (wet && !f.drops) puff(d, wet, x, y, z, count(1 + run * 2), g.dirX, g.dirZ, 0.3, 0.05, 0.9);
  }
  // the pack and the suit
  const now = G.time;
  if (v > 1.2 && now > m.packT) {
    const load = Math.min(1.2, p.heavyLoad?.() ?? 0);
    if (run > 0.2 || load > 0.5) {
      m.packT = now + F.packGap * rnd(0.85, 1.5);
      if (load > 0.35 && Math.random() < 0.55) say('bag_shake', p.x, p.z, F.packVol * (0.4 + load * 0.8) * (0.5 + run * 0.5));
      else say('cloth', p.x, p.z, F.rustleVol * (0.5 + run * 0.7));
    }
  }
});

// ---------------------------------------------------------------- one-off bodily events of my own unit (motion.ts)
bus.on('unitFeel', (p: Player, what: string, k: number, dx: number, dz: number) => {
  const d = dustOf();
  if (!d || !p || !shown(p)) return;
  const f = floorOf(p), y = p.y ?? 0;
  if (what === 'land') {
    const n = (2 + Math.min(12, k * 8)) * f.k;
    for (let i = 0, N = count(n); i < N; i++) { const a = (i / Math.max(1, N)) * Math.PI * 2 + Math.random(); puff(d, f, p.x + Math.cos(a) * 0.12, y, p.z + Math.sin(a) * 0.12, 1, Math.cos(a), Math.sin(a), 0.4 + Math.min(1, k) * 0.7, 0.03, 1 + Math.min(0.5, k * 0.25)); }
  } else if (what === 'slam' || what === 'bump') puff(d, FLOOR.concrete, p.x + dx * 0.28, y + 1, p.z + dz * 0.28, count(k * (what === 'slam' ? 9 : 1.5)), -dx, -dz, 0.3, 0.2);
});

/** once a frame: scuffs of planted feet, a slide's trail, drips */
export function updateStepFx(dt: number) {
  if (!G.players || dt <= 0) return;
  const d = dustOf();
  for (const p of G.players.values()) {
    if (!p.anim || !shown(p)) continue;
    const m = memOf(p), g = p.anim.gait, act = p.actionAnim as string, now = G.time;
    m.scuffT -= dt;
    const moved = Math.hypot(p.x - m.x, p.z - m.z); m.x = p.x; m.z = p.z;
    if (moved > 1.5) continue;
    // the small steps of a turn on the spot or a caught balance: heard, close by, and nobody else's business
    if (g.steps !== m.steps) {
      if (p.speed <= 0.3 && !act && m.steps && p.stance === 'stand') say('step_' + (G.getZone(p.zoneKey)?.floorAt(p.tileX(), p.tileY())?.sound ?? 'concrete'), p.x, p.z, 0.13);
      m.steps = g.steps;
    }
    // a foot that is down and holding against the run or the turn drags over the floor
    const hard = Math.max((g.brake - F.scuffBrake) / (1 - F.scuffBrake), (Math.abs(g.side) - F.scuffSide) / 10);
    if (hard > 0 && g.v > 1.4 && g.moving && !act.startsWith('mo_') && m.scuffT <= 0) {
      const i = !g.feet[0].sw && !g.feet[1].sw ? g.lastFoot : g.feet[0].sw ? 1 : 0, ft = g.feet[i];
      if (!ft.sw) {
        const f = floorOf(p), k = Math.min(1, hard);
        m.scuffT = F.scuffGap;
        const x = ft.px - (g.trkX - p.x), z = ft.pz - (g.trkZ - p.z);
        if (d) puff(d, f, x, p.y ?? 0, z, count((1 + k * 2.5) * f.k), g.dirX, g.dirZ, 0.5 + g.v * 0.18, 0.05);
        if (now > m.u) { m.u = now + 0.34; say(f.scuff, x, z, F.scuffVol * (0.35 + 0.65 * k) * Math.min(1, g.v / 3.5)); }
      }
    }
    // the slide tears a trail out of the carpet, from the heel and the hip
    if (act === 'mo_slide' && d) {
      const f = floorOf(p), v = moved / dt;
      m.slid += moved * F.slide * f.k * Math.min(1, v / 2);
      const n = Math.floor(m.slid); m.slid -= n;
      if (n > 0) {
        const cx = Math.cos(p.facing), cz = Math.sin(p.facing);
        for (let i = 0; i < n; i++) { const e = Math.random() < 0.6 ? 0.75 : -0.05, s = Math.random() < 0.5 ? 1 : -1; puff(d, f, p.x + cx * e, p.y ?? 0, p.z + cz * e, 1, cx * 0.5 - cz * s, cz * 0.5 + cx * s, 0.35 + v * 0.1, 0.06, 1.25); }
      }
    } else if (act !== m.act && m.act === 'mo_slide') m.slid = 0;
    m.act = act;
    // soaked through: it drips where it stands
    if (d && p.body.wetness > F.wet) {
      m.drip += dt * (p.body.wetness / 100) * 3.2;
      if (m.drip > 1) { m.drip -= rnd(0.7, 1.3); const a = Math.random() * 6.28, r = rnd(0.08, 0.24); d.add(PK.Drop, p.x + Math.cos(a) * r, (p.y ?? 0) + rnd(0.5, 1.1), p.z + Math.sin(a) * r, 0, -0.2, 0, 0.018, 0.6, 0xbfe0ea, 0.5); }
    }
  }
}
