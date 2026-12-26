import { G } from '../game/G';
import { bus } from '../core/events';
import { resolve, objFootprint } from '../world/collision';
import { objDef } from '../world/objects';
import type { RagWorld } from './humanRagdoll';
import type { Player } from './player';

/**
 * What a survivor's animation needs to know about the world: the floor
 * height under each foot (steps, ledges, stairs), walls and furniture for a
 * falling ragdoll, and something worth looking at (a creature, the handler,
 * a friend who is talking, the aim point; nervous glances otherwise). All
 * reads are defensive: zones and systems may not exist yet (menus, intro).
 */

/** floor height (world y) at a world point in a zone */
export function floorY(zoneKey: string, x: number, z: number): number {
  const zn = G?.zones?.get?.(zoneKey);
  if (!zn) return NaN;
  const tx = Math.floor(x), ty = Math.floor(z);
  if (!zn.inb(tx, ty) || !zn.floor[zn.idx(tx, ty)]) return NaN;
  return zn.heightAt(tx, ty);
}

/** the per-player ground function the gait queries */
export function groundFn(p: Player): (x: number, z: number) => number {
  return (x, z) => { const y = floorY(p.zoneKey, x, z); return Number.isNaN(y) ? p.y : y; };
}

const ragOpts = { ignoreLow: true };
/** floor + walls for a survivor's ragdoll */
export function ragWorldFor(p: Player): RagWorld {
  return {
    ground: (x, z, py) => {
      const y0 = floorY(p.zoneKey, x, z), y = Number.isNaN(y0) ? p.y : y0;
      // round 24: a body that falls onto a crate, a counter or a bed lies on top of it instead of sinking through
      // (only when the point is already above the top: an arm under a table stays under it)
      return py === undefined ? y : y + propTop(p.zoneKey, x, z, py - y);
    },
    collide: (m) => { const zn = G?.zones?.get?.(p.zoneKey); if (zn) resolve(zn, m, ragOpts); },
  };
}

/** the top of a low solid prop under a world point (0 for none), counted only for a point already above it (h over the floor) */
function propTop(zoneKey: string, x: number, z: number, h: number): number {
  if (h < 0.12) return 0;
  const zn = G?.zones?.get?.(zoneKey);
  if (!zn) return 0;
  const tx = Math.floor(x), ty = Math.floor(z);
  if (!zn.inb(tx, ty)) return 0;
  let top = 0;
  try {
    for (const o of zn.objectsAt(tx, ty)) {
      const d = objDef(o.key);
      if (!d || !d.block || d.block === 'none' || d.height < 0.2 || d.height > 1.2 || d.height < top || h < d.height - 0.2) continue;
      const f = objFootprint(zn, o, d);
      if (x > f.x0 + 0.03 && x < f.x1 - 0.03 && z > f.z0 + 0.03 && z < f.z1 - 0.03) top = d.height;
    }
  } catch { return 0; }
  return top;
}

// round 42: what was just heard. A noise somebody (or something) else made turns the head for a couple of seconds.
const heard = Array.from({ length: 4 }, () => ({ x: 0, z: 0, zone: '', by: '', t: -99, r: 0, n: 0 }));
let heardI = 0, heardN = 0;
bus.on('noise', (n: { x?: number; z?: number; zone?: string; by?: string; radius?: number; kind?: string } | undefined) => {
  if (!n || typeof n.x !== 'number' || typeof n.z !== 'number' || (n.radius ?? 0) < 5) return;
  const q = heard[heardI++ % heard.length];
  q.x = n.x; q.z = n.z; q.zone = n.zone ?? ''; q.by = n.by ?? ''; q.r = n.radius ?? 8; q.t = G?.time ?? 0; q.n = ++heardN;
});

export interface LookTarget { x: number; y: number; z: number; w: number; until: number; kind: string; id: string }

/**
 * Pick something for a survivor to look at (called a few times a second).
 * Writes into `out` and returns it, or null for nothing (idle glances).
 */
export function pickLook(p: Player, out: LookTarget, now: number): LookTarget | null {
  const fx = Math.cos(p.facing), fz = Math.sin(p.facing);
  let best = -1, bx = 0, by = 0, bz = 0, kind = '', id = '';
  const consider = (x: number, y: number, z: number, score: number, k: string, i: string, back = -0.35) => {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 0.01;
    const front = (dx * fx + dz * fz) / d; // 1 straight ahead .. -1 behind
    if (front < back) return;               // would need to turn round
    // hysteresis: keep looking at what we already watch
    const s = score * (0.55 + 0.45 * front) * (i === out.id ? 1.35 : 1);
    if (s > best) { best = s; bx = x; by = y; bz = z; kind = k; id = i; }
  };
  try {
    // creatures in view (the bigger the threat and the closer, the more they hold the eye)
    const cs = G?.creatures?.creatures;
    if (cs) for (const c of cs.values() as Iterable<any>) {
      if (c.dead || c.zoneKey !== p.zoneKey) continue;
      if (c.state === 'disguised' || c.state === 'hide' || c.state === 'travel') continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d > 11) continue;
      const th = (c.sp?.threat ?? 2) + (c.state === 'chase' || c.state === 'attack' ? 3 : 0);
      consider(c.x, (c.y || 0) + (c.sp?.height ?? (c.radius ? c.radius * 2.2 : 1.4)) * 0.8, c.z, (2 + th) / (1 + d * 0.35), 'creature', 'c' + c.id);
    }
    // a noise that was not its own: over there, for a moment (even half behind it)
    for (const q of heard) {
      const age = (G?.time ?? 0) - q.t;
      if (age > 2.4 || age < 0 || q.zone !== p.zoneKey || q.by === p.id) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 0.8 || d > q.r) continue;
      consider(q.x, p.y + 1.3, q.z, (2.6 - age * 0.7) * (1 - 0.5 * d / q.r), 'sound', 's' + q.n, -0.85);
    }
    // the handler hologram
    const h = G?.handler;
    if (h?.visible && typeof h.x === 'number') {
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d < 9) consider(h.x, (h.y ?? p.y) + 1.65, h.z, 3.2 / (1 + d * 0.3), 'handler', 'handler');
    }
    // other survivors, especially the one talking
    for (const o of G?.players?.values?.() ?? []) {
      if (o === p || o.zoneKey !== p.zoneKey || o.body.dead) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d > 6) continue;
      const talking = o.say && o.say.until > (G?.time ?? 0) ? 3 : 0;
      consider(o.x, o.y + 1.55, o.z, (1.2 + talking) / (1 + d * 0.5), 'player', 'p' + o.id);
    }
  } catch { /* systems not ready */ }
  if (best < 0.25) return null;
  out.x = bx; out.y = by; out.z = bz; out.kind = kind; out.id = id;
  out.w = Math.min(1, best * 0.9 + 0.35);
  out.until = now + 0.35;
  return out;
}

/**
 * Animation detail for a survivor: 0 full (foot / hand IK, look-at, secondary
 * motion), 1 cheaper (no IK) for distant survivors, 2 minimal off screen.
 * The local survivor is always full detail.
 */
export function lodFor(p: Player): number {
  if (p.inVehicle) return 2;
  if (p.isLocal) return 0;
  if (!p.rig.root.visible) return 2;
  const me = G?.local;
  if (!me) return 0;
  const q = G?.pr?.quality ?? 'high';
  const far = q === 'low' ? 8 : q === 'medium' ? 14 : 20;
  return Math.hypot(me.x - p.x, me.z - p.z) > far ? 1 : 0;
}

/** game time in seconds (0 outside a running game) */
export const gameTime = () => (G?.time ?? 0);
