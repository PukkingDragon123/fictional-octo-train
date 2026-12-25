// THE BODY (round 40, docs/CORE_LOOP.md). A unit that dies stays where it died, with everything it carried: a body in
// the world, in its own face and suit, saved in the world's op log like any wall anybody built. The next unit goes
// down into the same world, walks to it, kneels, and one press takes it all back. Three bodies at most are kept: a
// fourth death loses the oldest.
//   dropBody(p)          the local unit died: what it carried goes into its body ('unitBody')
//   bodies()             the bodies still holding something, oldest first
//   takeBody(id, p)      everything back ('unitBodyTake'; bus 'bodyRecovered' { by, id, n })
//   noteBed(...) / baseBed()   the bed a unit made its own ('baseBed'): where the next one wakes
//   basesIn(zone)        the claims standing in a level (src/build/settlement.ts)
// The drawing is ./view.ts, leaving and re-entering the world is ./world.ts.
import { G } from '../G';
import { bus } from '../../core/events';
import { defOp, op, isReplaying } from '../ops';
import type { Player } from '../../entities/player';
import type { Appearance, Outfit } from '../../entities/humanRig';
import type { Zone, TileObject } from '../../world/zone';
import { zoneSpec } from '../../world/worldGraph';
import { objDef } from '../../world/objects';
import { serializeContainer, deserializeContainer } from '../../items/factory';
import { hasItemDef, type Item } from '../../items/item';
import type { Container } from '../../items/container';

export const KEEP = 3;
export interface Fallen {
  id: string; name: string; app: Appearance; outfit: Outfit;
  /** where it lies, which way it faced, the hour it died */
  z: string; x: number; y: number; f: number; h: number;
  /** what it carried: the container as saved, the uids worn, the uids in hand */
  inv: unknown; worn: number[]; hands: (number | null)[]; n: number;
  taken?: boolean;
}
const list: Fallen[] = [];
export const allBodies = (): readonly Fallen[] => list;
export const bodies = (): Fallen[] => list.filter((b) => !b.taken);
export const bodyById = (id: string): Fallen | undefined => list.find((b) => b.id === id);
/** hours since it died */
export const bodyAge = (b: Fallen): number => Math.max(0, G.clock.hours - b.h);

defOp('unitBody', (a: Fallen) => {
  if (list.some((b) => b.id === a.id)) return;
  list.push({ ...a });
  const open = bodies();
  if (open.length > KEEP) list.splice(list.indexOf(open[0]), 1);
  if (!isReplaying()) bus.emit('bodiesChanged');
});
defOp('unitBodyTake', (a: { id: string; by: string }) => {
  const b = bodyById(a.id);
  if (!b || b.taken) return;
  // a taken body is only still there for whoever saw it: a loaded world leaves it out
  if (isReplaying()) { list.splice(list.indexOf(b), 1); return; }
  b.taken = true;
  bus.emit('bodiesChanged');
});

// ------------------------------------------------------------------ the last place a body can be found again
// (a unit can die in a room that is gone the moment it is left: its body turns up where it stepped in)
let safe: { z: string; x: number; y: number } | null = null;
export function trackSafe(p: Player) { if (!p.body.dead && zoneSpec(p.zoneKey)) safe = { z: p.zoneKey, x: p.x, y: p.z }; }

/** the local unit has died: its body, with all of it */
export function dropBody(p: Player): Fallen | null {
  const items = p.inv.items.length;
  const here = zoneSpec(p.zoneKey) ? { z: p.zoneKey, x: p.x, y: p.z } : safe ?? { z: p.zoneKey, x: p.x, y: p.z };
  const z = G.getZone(here.z), t = G.nearestWalkable(z, Math.floor(here.x), Math.floor(here.y));
  const inTile = t[0] === Math.floor(here.x) && t[1] === Math.floor(here.y);
  const b: Fallen = {
    id: 'b' + p.id + '_' + Date.now().toString(36), name: p.name, app: p.app, outfit: JSON.parse(JSON.stringify(p.rig?.outfit ?? {})),
    z: here.z, x: +(inTile ? here.x : t[0] + 0.5).toFixed(2), y: +(inTile ? here.y : t[1] + 0.5).toFixed(2), f: +p.facing.toFixed(2), h: +G.clock.hours.toFixed(3),
    inv: serializeContainer(p.inv), worn: [...p.worn.values()].map((it) => it.uid), hands: [p.handR?.uid ?? null, p.handL?.uid ?? null], n: Math.max(items, p.allItems().length),
  };
  op('unitBody', b);
  return b;
}

/** everything on the body goes back to the unit kneeling at it; returns the items that came over (for the popping) */
export function takeBody(id: string, p: Player): Item[] {
  const b = bodyById(id);
  if (!b || b.taken) return [];
  const inv: Container = deserializeContainer(b.inv as Parameters<typeof deserializeContainer>[0]);
  const got: Item[] = [];
  // (one build kit is enough: the new unit was issued its own)
  const spare = (it: Item) => !hasItemDef(it.key) || (it.key === 'build_kit' && p.allItems().some((q) => q.key === 'build_kit'));
  const give = (it: Item) => { if (!spare(it)) { p.inv.add(it); got.push(it); } };
  const carried = inv.items.filter((it) => !b.worn.includes(it.uid));
  for (const it of inv.items.filter((q) => b.worn.includes(q.uid))) {
    const slot = [...p.worn].find(([, w]) => w.key === it.key);
    if (slot) {
      // the same issue piece is on already: the old one's contents come over, the empty copy stays with the body
      if (it.inv) { const into = slot[1].inv ?? p.inv; for (const q of [...it.inv.items]) { it.inv.remove(q); if (!spare(q)) { into.add(q); got.push(q); } } }
      continue;
    }
    give(it);
    if (it.inv) got.push(...it.inv.items);
    p.wear(it);
  }
  for (const it of carried) give(it);
  const by = (uid: number | null) => (uid == null ? null : got.find((it) => it.uid === uid) ?? null);
  const r = by(b.hands[0]), l = by(b.hands[1]);
  if (r && !p.handR) p.equip(r, 'R');
  if (l && l !== r && !p.handL) p.equip(l, 'L');
  p.outfitDirty = true;
  op('unitBodyTake', { id, by: p.id });
  bus.emit('inventoryChanged', p);
  bus.emit('bodyRecovered', { by: p.id, id, n: got.length });
  return got;
}

// ------------------------------------------------------------------ the bed the next unit wakes in
interface Bed { z: string; x: number; y: number; uid: number }
let bed: Bed | null = null;
defOp('baseBed', (a: Bed) => { bed = { z: a.z, x: a.x, y: a.y, uid: a.uid }; });
export function noteBed(z: string, o: TileObject) { if (!bed || bed.z !== z || bed.uid !== o.uid) op('baseBed', { z, x: o.x, y: o.y, uid: o.uid }); }
// the first bed a unit builds is the next one's (sleeping in another makes that one the bed: src/build/camp.ts)
bus.on('bldWelded', (z: Zone, pc: { obj?: string; key?: string } | null, o: TileObject | null, by: string | null) => {
  const k = o?.key ?? pc?.obj;
  if (by && by === G.local?.id && o && z && k && objDef(k)?.tags?.includes('bed') && !baseBed()) noteBed(z.key, o);
});
/** that bed, if it still stands */
export function baseBed(): Bed | null {
  if (!bed) return null;
  const o = G.getZone(bed.z).objects.get(bed.uid);
  return o && objDef(o.key)?.tags?.includes('bed') ? bed : null;
}
export function basesIn(z: Zone): TileObject[] { return (G as unknown as { build?: { settle?: { beacons(z: Zone): TileObject[] } } }).build?.settle?.beacons(z) ?? []; }
/** does this world still hold something of anybody's: a body, a claim, a bed */
export function worldHolds(): { bodies: number; bases: number } {
  let bases = 0;
  for (const z of G.zones.values()) bases += basesIn(z).length;
  return { bodies: bodies().length, bases: bases || (baseBed() ? 1 : 0) };
}

/** the way to another level by the doors known so far: the door to take first (null: no way known) */
export function doorToward(from: Zone, to: string): { x: number; y: number } | null {
  const seen = new Set([from.key]);
  let edge: { key: string; via: { x: number; y: number } }[] = from.portals.filter((q) => q.kind !== 'loop' && !q.hidden).map((q) => ({ key: q.to, via: { x: q.x, y: q.y } }));
  while (edge.length) {
    const next: typeof edge = [];
    for (const e of edge) {
      if (e.key === to) return e.via;
      if (seen.has(e.key)) continue;
      seen.add(e.key);
      for (const q of G.zones.get(e.key)?.portals ?? []) if (q.kind !== 'loop' && !seen.has(q.to)) next.push({ key: q.to, via: e.via });
    }
    edge = next;
  }
  return null;
}
/** a level's short name ('Level 0 — The Lobby' reads 'The Lobby') */
export const placeName = (zk: string): string => String(G.zones.get(zk)?.name || zoneSpec(zk)?.name || zk).replace(/^Level\s+\S+\s+—\s+/, '');
