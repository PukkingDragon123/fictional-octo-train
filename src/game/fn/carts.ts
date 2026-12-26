// LOADED CARTS (round 50, the skill tree's TROLLEY): any cart in the levels takes 80 kg and rolls with it, squealing, and
// comes through a door with whoever was pushing it, as far as home, where what is worth money on it is sold with the
// rest (src/game/economy/homecoming.ts). One can be welded together, too (piece 'trolley').
//   isCart(o)   loadOf(o)     what it adds to the shove (src/world/pushDrag.ts)     cartBy(p)   the one at hand
import { G } from '../G';
import { bus } from '../../core/events';
import { uid } from '../../core/rng';
import { defOp, op } from '../ops';
import { serializeObj } from '../worldOps';
import { hasNode } from '../research';
import { objDef } from '../../world/objects';
import { CART_KEY } from '../../world/destruction';
import type { Zone, TileObject } from '../../world/zone';
import type { Player } from '../../entities/player';

export const CART_KG = 80;
const FAR = 2.8;
export const isCart = (o: TileObject | null | undefined): o is TileObject => !!o?.inv && CART_KEY.test(o.key);
export const loadOf = (o: TileObject): number => (isCart(o) ? o.inv!.contentWeight() * 0.35 : 0);
defOp('cartLoad', (a: { z: string; uid: number }) => { const o = G.zones.get(a.z)?.objects.get(a.uid); if (isCart(o)) o.inv!.capacity = CART_KG; });

let last: { z: string; uid: number; t: number } | null = null, rolled = 0, tick = 0, comes: { z: string; uid: number } | null = null;
const push = () => (G.destruct as { push?: { st: { o: TileObject; mode: string; vx: number; vz: number; cx: number; cz: number; z: Zone } | null } } | null)?.push?.st ?? null;
/** the cart this unit was just pushing, within reach of it */
export function cartBy(p: Player): TileObject | null {
  const o = last && last.z === p.zoneKey ? G.zones.get(last.z)?.objects.get(last.uid) : null; if (!isCart(o)) return null;
  const d = objDef(o.key)!, st = push(), [x, y] = st?.o === o ? [st.cx, st.cz] : [o.x + (d.w ?? 1) / 2, o.y + (d.d ?? 1) / 2]; // (in hand: where it has rolled to)
  return Math.hypot(x - p.x, y - p.z) < FAR ? o : null;
}
/** a free spot for its footprint beside the unit */
function spot(z: Zone, p: Player, w: number, d: number): [number, number] | null {
  const px = Math.floor(p.x), py = Math.floor(p.z), free = (x: number, y: number) => z.inb(x, y) && !!z.floor[z.idx(x, y)] && !z.solid[z.idx(x, y)] && !z.objectsAt(x, y).length && !(x === px && y === py);
  for (let r = 1; r <= 4; r++) for (let y = py - r; y <= py + r; y++) for (let x = px - r; x <= px + r; x++) {
    if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== r) continue;
    let ok = true; for (let a = 0; a < w && ok; a++) for (let b = 0; b < d && ok; b++) ok = free(x + a, y + b);
    if (ok) return [x, y];
  }
  return null;
}
export function bringCart(p: Player, from: string, cu: number): TileObject | null {
  const a = G.zones.get(from), o = a?.objects.get(cu), z = G.getZone(p.zoneKey); if (!a || !isCart(o) || a === z) return null;
  const d = objDef(o.key)!, w = o.rot % 2 ? d.d ?? 1 : d.w ?? 1, dd = o.rot % 2 ? d.w ?? 1 : d.d ?? 1, at = spot(z, p, w, dd); if (!at) return null;
  const s = serializeObj(o), nu = uid(); s.uid = nu; s.x = at[0]; s.y = at[1]; delete s.ox; delete s.oz; s.state = { ...s.state }; for (const k of ['held', 'heldBy', 'yaw', 'tq']) delete s.state[k];
  if (s.inv) s.inv.owner = 'obj:' + nu;
  op('objRemove', { z: a.key, uid: cu }); op('objAdd', { z: z.key, obj: s }); last = { z: z.key, uid: nu, t: G.time };
  return z.objects.get(nu) ?? null;
}
bus.on('travelStart', (p: Player) => { if (p !== G.local) return; const o = hasNode('deep_pockets') && last && G.time - last.t < 30 ? cartBy(p) : null; comes = o ? { z: p.zoneKey, uid: o.uid } : null; });
bus.on('travelEnd', (p: Player) => { if (p !== G.local || !comes) return; const c = comes; comes = null; bringCart(p, c.z, c.uid); });

export function cartStep(p: Player, dt: number) {
  if (!hasNode('deep_pockets')) return;
  const st = push();
  if (st && st.mode === 'push' && isCart(st.o)) {
    last = { z: st.z.key, uid: st.o.uid, t: G.time };
    rolled += Math.hypot(st.vx, st.vz) * dt;
    if (rolled > 2.2) { rolled = 0; const k = Math.min(1, st.o.inv!.contentWeight() / CART_KG); G.audio?.at?.('cy_squeal', p.x, p.z, 0.25 + k * 0.4); bus.emit('noise', { x: p.x, z: p.z, radius: 7 + k * 13, kind: 'metal', zone: p.zoneKey, by: p.id }); }
  }
  if ((tick += dt) < 0.5) return; tick = 0;
  const z = G.getZone(p.zoneKey), x = Math.floor(p.x), y = Math.floor(p.z);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (z.inb(x + a, y + b)) for (const o of z.objectsAt(x + a, y + b)) if (isCart(o) && o.inv!.capacity < CART_KG) op('cartLoad', { z: z.key, uid: o.uid });
}
