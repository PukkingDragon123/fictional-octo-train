// Build-mode world ops (replicated, logged, replayed with saves). Handlers are
// deterministic: every id they create comes in the args.
import { G } from '../game/G';
import { bus } from '../core/events';
import { defOp, applyOp } from '../game/ops';
import { objDef } from '../world/objects';
import { wallId } from '../world/defs';
import { objMaxHp } from '../world/debris';
import type { TileObject, Zone } from '../world/zone';
import { piece, type Piece } from './pieces';
import { resolveContainer } from '../game/worldOps';
import { deserializeItem } from '../items/factory';

export const edgeKey = (x: number, y: number, side: number) => `${x},${y},${side}`;
/** walls this crew welded, by edge: piece key (zone meta, rebuilt by replay) */
export const builtWalls = (z: Zone): Record<string, string> => (z.meta.bldWalls ||= {});

function containerFor(key: string, objUid: number, cu: number) {
  const d = objDef(key); const spec = d?.container || d?.containers?.[0];
  if (!spec) return null;
  return { uid: cu, name: spec.name || d!.name, kind: spec.kind, capacity: spec.capacity, reduction: 0, lootDone: true, locked: false, owner: 'obj:' + objUid, items: [] };
}

function setWall(z: Zone, x: number, y: number, side: number, id: number) {
  if (side === 0) z.setWallN(x, y, id); else z.setWallW(x, y, id);
}

/** what a site has been given so far, cost by cost (a frame from before sites had its materials put in when it was laid) */
export const putIn = (o: TileObject, pc: Piece): number[] => (o.state.m as number[] | undefined) ?? pc.cost.map((c) => c[1]);
/** materials carried to a building site: i = which of its costs, n = how many. Whoever overfills it (two hands, one gap) gets the rest back */
defOp('bldPut', (a: { z: string; uid: number; i: number; n: number; by: string }) => {
  const z = G.zones.get(a.z), o = z?.objects.get(a.uid), pc = o ? piece(o.state.piece as string) : null; if (!z || !o || !pc || !pc.cost[a.i]) return;
  const m = [...putIn(o, pc)], got = Math.max(0, Math.min(a.n, pc.cost[a.i][1] - m[a.i])); m[a.i] += got; o.state.m = m;
  bus.emit('bldPut', z, o, a.i, got, a.by, a.n - got);
});
/** built walls put up by good hands take more (src/world/destruction.ts) */
export const toughWalls = (z: Zone): Record<string, number> => (z.meta.bldTough ||= {});
/** how much a steady hand adds to what a piece can take */
export const TOUGH = 1.3;

/** the last joint is home: swap the site for the finished piece (object, wall or wall + hatch); q = how well it was put together, 0..1 */
defOp('bldFinish', (a: { z: string; uid: number; nu: number; cu: number; by?: string; q?: number }, ctx) => {
  const z = G.zones.get(a.z); if (!z) return;
  const o = z.objects.get(a.uid); if (!o) return;
  const pc = piece(o.state.piece as string); if (!pc) return;
  const good = (a.q ?? 0) >= 0.8;
  applyOp('objRemove', { z: a.z, uid: o.uid }, ctx.from, false);
  if (pc.kind === 'obj' && pc.obj) {
    applyOp('objAdd', { z: a.z, obj: { uid: a.nu, key: pc.obj, x: o.x, y: o.y, rot: (o.state.prot ?? o.rot) & 3, state: { built: 1, by: a.by ?? null }, ...(good ? { hp: Math.round(objMaxHp(objDef(pc.obj)!) * TOUGH) } : {}), inv: containerFor(pc.obj, a.nu, a.cu) } }, ctx.from, false);
  } else if (pc.wall) {
    const side = o.state.side === 1 ? 1 : 0;
    setWall(z, o.x, o.y, side, wallId(pc.wall));
    if (pc.kind === 'door') {
      z.setEdge(o.x, o.y, side, { kind: 'door', style: pc.doorStyle ?? 'door_metal', open: false, locked: false, hp: 400, maxHp: 400, barricade: 0, swing: 1, hinge: 0 });
    }
    builtWalls(z)[edgeKey(o.x, o.y, side)] = pc.key; if (good) toughWalls(z)[edgeKey(o.x, o.y, side)] = TOUGH;
  }
  bus.emit('bldWelded', z, pc, o, a.by ?? null, a.nu);
});

/** take a built wall (or hatch) back down */
defOp('bldWallDown', (a: { z: string; x: number; y: number; side: 0 | 1 }) => {
  const z = G.zones.get(a.z); if (!z) return;
  const k = edgeKey(a.x, a.y, a.side);
  const W = builtWalls(z);
  const key = W[k];
  if (!key) return;
  delete W[k]; delete toughWalls(z)[k];
  setWall(z, a.x, a.y, a.side, 0);
  if (z.edge(a.x, a.y, a.side)) z.setEdge(a.x, a.y, a.side, null);
  bus.emit('bldDemolished', z, { ...a, key });
});

/** a built wall (or door) picked up and set down on another edge, as it was */
defOp('bldMove', (a: { z: string; x: number; y: number; side: 0 | 1; tx: number; ty: number; ts: 0 | 1 }) => {
  const z = G.zones.get(a.z); if (!z) return;
  const W = builtWalls(z), k = edgeKey(a.x, a.y, a.side), key = W[k], pc = key ? piece(key) : null; if (!pc?.wall) return;
  const e = z.edge(a.x, a.y, a.side);
  delete W[k]; setWall(z, a.x, a.y, a.side, 0); if (e) z.setEdge(a.x, a.y, a.side, null);
  setWall(z, a.tx, a.ty, a.ts, wallId(pc.wall)); if (e) z.setEdge(a.tx, a.ty, a.ts, { ...e });
  const T = toughWalls(z), nk = edgeKey(a.tx, a.ty, a.ts); W[nk] = key; if (T[k]) { T[nk] = T[k]; delete T[k]; }
});

/** a station turns items in a container into something else (workers at a forge) */
defOp('bldCraft', (a: { z: string; ref: string; take: number[]; give: any }) => {
  const z = G.zones.get(a.z); if (!z) return;
  const c = resolveContainer(z, a.ref); if (!c) return;
  for (const u of a.take) { const it = c.items.find((i) => i.uid === u); if (it) c.remove(it); }
  if (a.give) c.add(deserializeItem(a.give));
  bus.emit('containerChanged', c);
});
