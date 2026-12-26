// A RING OF SALT IN EVERY LEVEL (round 50, the skill tree's CURIOS). Poured where the unit stands, from a bag or half a
// box of the kitchen's. For a night, nothing whose file reads threat 2 or less sets foot in it or lays a hand on whoever
// is inside; worse things step over it. (Kisaragi's own ring, src/game/kisaragi.ts, keeps its own manners.)
import { G } from '../G';
import { op } from '../ops';
import { bus } from '../../core/events';
import { uid } from '../../core/rng';
import { hasNode } from '../research';
import { queueAt } from '../../actions/basic';
import { UseObjectAction } from '../../actions/world';
import { objDef } from '../../world/objects';
import type { Creature } from '../../creatures/creature';
import type { Zone, TileObject } from '../../world/zone';
import type { Player } from '../../entities/player';
import type { MenuOption } from '../../ui/ui';
import type { Item } from '../../items/item';
import { targetPos } from '../picking';

const RING = 'jp_salt_circle', NIGHT_H = 10, WORST = 2, R = 1.45;
/** a bag, or half a box of cooking salt */
const saltOf = (p: Player): Item | undefined => p.findItem((i) => i.key === 'jp_salt') ?? p.findItem((i) => i.key === 'salt' && (i.uses ?? 1) >= 0.45);
const rings = (z: Zone): TileObject[] => { const m = z.meta as { salt?: number[] }; return (m.salt ?? []).map((u) => z.objects.get(u)).filter((o): o is TileObject => !!o && (o.state.until ?? 0) > G.clock.hours); };
/** the ring around a point, if it is still whole tonight */
export const ringAt = (z: Zone, x: number, y: number): TileObject | undefined => rings(z).find((o) => Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) < R);
export const respects = (c: Creature): boolean => (c.sp.threat ?? 0) <= WORST && !c.tamedBy && !c.mem.dom;
export function pour(p: Player, x: number, y: number): boolean {
  const s = saltOf(p), z = G.getZone(p.zoneKey); if (!s) return false;
  if (s.key === 'jp_salt') p.removeItem(s); else { s.uses = (s.uses ?? 1) - 0.5; if (s.uses <= 0.01) p.removeItem(s); }
  op('objAdd', { z: z.key, obj: { uid: uid(), key: RING, x, y, rot: 0, state: { until: +(G.clock.hours + NIGHT_H).toFixed(2) }, inv: null } });
  G.audio?.at?.('crinkle', x + 0.5, y + 0.5, 0.7); bus.emit('inventoryChanged', p); bus.emit('saltPoured', z.key, x, y);
  return true;
}
bus.on('objAdded', (z: Zone, o: TileObject) => { if (o.key === RING && o.state?.until) { const m = z.meta as { salt?: number[] }; (m.salt ??= []).push(o.uid); } });
/** host: a step that would take it over the line stops at the line (src/creatures/manager.ts applyMove) */
export function holdOut(c: Creature, z: Zone) {
  if (!(z.meta as { salt?: number[] }).salt?.length || !respects(c)) return;
  const o = ringAt(z, c.x, c.z); if (!o) return;
  const dx = c.x - o.x - 0.5, dz = c.z - o.y - 0.5, d = Math.hypot(dx, dz) || 0.01;
  c.x = o.x + 0.5 + (dx / d || 1) * R; c.z = o.y + 0.5 + (dz / d) * R; c.path = null; c.attackPhase = 0;
}
/** a hand laid on somebody inside it by one of those lands on nothing (applyHitToPlayer) */
export function saltTakes(p: Player, from: [number, number], sp: string): boolean {
  const z = G.getZone(p.zoneKey); if (!(z.meta as { salt?: number[] }).salt?.length || !ringAt(z, p.x, p.z)) return false;
  const c = [...(G.creatures.creatures.values() as Iterable<Creature>)].find((q) => q.sp.key === sp && q.zoneKey === p.zoneKey && Math.hypot(q.x - from[0], q.z - from[1]) < 3);
  if (!c || !respects(c)) return false;
  G.audio?.at?.('sizzle', p.x, p.z, 0.6); return true;
}
let t = 0;
/** when the night is over the ring is only salt on the floor */
export function saltStep(p: Player, dt: number) {
  if ((t += dt) < 3 || G.role === 'client') return; t = 0;
  const z = G.getZone(p.zoneKey), m = z.meta as { salt?: number[] }; if (!m.salt?.length) return;
  for (const u of [...m.salt]) { const o = z.objects.get(u); if (o && (o.state.until ?? 0) > G.clock.hours) continue; m.salt = m.salt!.filter((q) => q !== u); if (o) op('objRemove', { z: z.key, uid: u }); }
}
bus.on('worldMenu', (p: Player, t: { kind: string }, opts: MenuOption[]) => {
  if (t.kind !== 'tile' || p.zoneKey === 'kisaragi' || !hasNode('curios') || !saltOf(p)) return;
  const q = targetPos(t as Parameters<typeof targetPos>[0]), x = Math.floor(q.x), y = Math.floor(q.z), z = G.getZone(p.zoneKey);
  if (!z.inb(x, y) || z.objectsAt(x, y).some((o) => o.key === RING || objDef(o.key)?.block !== 'none')) return;
  opts.push({ label: 'Pour a salt circle', action: () => queueAt(p, x + 0.5, y + 0.5, new UseObjectAction(p, 'Pour salt', 3.2, 'pour', () => { pour(p, x, y); }), 1) });
});
