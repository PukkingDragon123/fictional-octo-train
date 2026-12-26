// THE FLASHGUN (round 50, the skill tree's GRANT WRITER): it lights fifteen metres, and whatever is looking into it reels
// for two seconds. Then it knows exactly where you are. A minute to charge again; the picture is taken either way.
import { G } from '../G';
import { defOp, op } from '../ops';
import { hasNode } from '../research';
import { stagger } from '../../combat/creatureState';
import { lineOfSight } from '../../world/collision';
import { angleDiff } from '../../core/math';
import type { Creature } from '../../creatures/creature';
import type { Player } from '../../entities/player';

export const GUN_R = 15, GUN_CD = 60;
let ready = -1e9;
/** how far the flash lights (src/photo/shot.ts) */
export const flashReach = (plain: number): number => (hasNode('grant_writer') ? GUN_R : plain);
export const gunCharged = (): boolean => hasNode('grant_writer') && G.time >= ready;
defOp('flashgun', (a: { by: string; ids: string[] }, ctx) => {
  for (const id of a.ids) {
    const c = G.creatures?.creatures?.get?.(id) as Creature | undefined; if (!c || c.dead) continue;
    if (ctx.host) { stagger(c, 2); c.attackPhase = 0; c.awareness.set(a.by, 1.4); }
    c.hitFlash = 0.25;
  }
});
export function fireGun(p: Player): string[] {
  if (!gunCharged()) return [];
  ready = G.time + GUN_CD; const z = G.getZone(p.zoneKey), ids: string[] = [];
  for (const c of G.creatures.creatures.values() as Iterable<Creature>) {
    if (c.dead || c.zoneKey !== p.zoneKey || c.tamedBy || c.sp.flags?.immortal) continue;
    const a = Math.atan2(c.z - p.z, c.x - p.x), d = Math.hypot(c.x - p.x, c.z - p.z);
    if (d > GUN_R || Math.abs(angleDiff(p.facing, a)) > 0.75 || Math.abs(angleDiff(c.facing, a + Math.PI)) > 1.2 || !lineOfSight(z, p.x, p.z, c.x, c.z)) continue;
    ids.push(c.id);
  }
  if (ids.length) op('flashgun', { by: p.id, ids });
  return ids;
}
