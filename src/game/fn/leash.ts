// THE TITAN REMEMBERS (round 50, the skill tree's TITAN LOBE): a brain of the third kind runs anything with a skull, but
// the lead is only as good as the hand on it. Hurt it, or leave it alone a night, and it comes for whoever wired it.
//   hurtThrall(c, by)     somebody struck one of theirs      leashStep(dt)   the nights are counted (host)
import { G } from '../G';
import { bus } from '../../core/events';
import { doing } from '../research';
import { defOp, op } from '../ops';
import type { Creature } from '../../creatures/creature';
import type { DominionSystem, ThrallRec } from '../../dominion/dominion';

export const LEASH_TIER = 3, NIGHT = 8, NEAR = 30;
doing('titan_lobe');
const D = () => G.dominion as DominionSystem | null;
defOp('domSnap', (a: { id: string }) => { D()?.forget(a.id); });
function snaps(r: ThrallRec, c: Creature, why: 'hurt' | 'alone') {
  op('domSnap', { id: r.id });
  c.mem.persistent = true; c.targetId = r.owner; c.awareness.set(r.owner, 1.4); c.path = null; c.setState('chase');
  G.creatures?.call?.(c, 'attack'); G.audio?.at?.('metal_clank', c.x, c.z, 1);
  bus.emit('leashBroke', r, c, why);
}
export function hurtThrall(c: Creature, by: string | undefined) {
  const r = D()?.rec(c); if (r && r.tier === LEASH_TIER && by === r.owner) snaps(r, c, 'hurt');
}
let last = -1;
export function leashStep() {
  if (G.role === 'client') return; const d = D(), h = G.clock.hours, dh = last < 0 ? 0 : Math.min(1, Math.max(0, h - last)); if (dh && dh < 0.02) return; last = h; if (!d || !dh) return;
  for (const r of [...d.thralls.values()]) {
    if (r.tier !== LEASH_TIER) continue; const c = d.creature(r.id), o = G.players.get(r.owner); if (!c || c.dead || !o) continue;
    const by = o.zoneKey === c.zoneKey && !o.body.dead && Math.hypot(o.x - c.x, o.z - c.z) < NEAR;
    c.mem.alone = by ? 0 : (c.mem.alone ?? 0) + dh; if (c.mem.alone >= NIGHT) snaps(r, c, 'alone');
  }
}
