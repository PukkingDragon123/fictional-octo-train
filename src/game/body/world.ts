// THE WORLD THAT STAYS (round 40, docs/CORE_LOOP.md). A death does not end the world: it is saved as it stands, with
// nobody in it ("vacant"), and the next unit goes down into the same place: the same seed, the same bases, the bodies
// where they fell. It wakes at the bed a unit made its own, else at the last checkpoint held, else at the way in. A run
// that ends alive leaves its world the same way while it still holds a body or a base.
//   leaveWorld(how)      save it with nobody in it
//   leftWorld()          its save id once left, while there is something in it to go back for
//   stayOn()             the fallen unit is up again (co-op)
//   goBackIn(id?)        a new unit into it (reloads)
//   wakeSpot()           where that unit wakes: { z, x, y, why }
//   nextUnit(vacant)     another person, the same trade
// The hub's exit door goes into the last file, so a world left like this is where the next run starts by itself; an
// empty one gives way to a fresh world (src/ui/menus/title.ts goOut), and New Game is always a fresh world.
import { G } from '../G';
import type { Player } from '../../entities/player';
import { randomAppearance, type Appearance } from '../../entities/humanRig';
import { randomName } from '../../entities/names';
import { snapshotGame, vacate, writeSave, type SaveData } from '../save';
import { baseBed, worldHolds } from './fallen';

export interface NextUnit { name: string; app: Appearance; occupation: string; traits: string[] }
/** what a vacant world remembers of the unit that left it (SaveData.vacant) */
export interface Vacant { how: 'died' | 'home'; bodies: number; bases: number; last: { occupation: string; traits: string[] } }

let left: string | null = null;
/** the world this session has left standing for the next unit (its save id), or null */
export const leftWorld = (): string | null => left;

export async function leaveWorld(how: 'died' | 'home'): Promise<string | null> {
  const p = G.local as Player | undefined;
  if (!p || G.role === 'client') return null;
  const holds = worldHolds();
  try {
    const d: SaveData = snapshotGame(how === 'died' ? `${p.name} was lost here` : `${p.name} got out`);
    d.vacant = { how, ...holds, last: { occupation: p.occupation, traits: [...(p.body.traits ?? [])] } } satisfies Vacant;
    // nothing of the unit itself is needed again: what it carried is in its body
    d.player = { ...d.player, inv: { ...d.player.inv, items: [] }, worn: [], handR: null, handL: null, light: null, lightOn: false };
    G.saveId = d.id;
    // whoever is still walking about in this session (an ending, a crew) no longer writes over it
    vacate();
    await writeSave(d);
    if (how === 'died' || holds.bodies || holds.bases) left = d.id;
    return d.id;
  } catch (e) { console.error('the world could not be kept', e); return null; }
}

/** the unit is up again after all (a crew got to it): the world is its own once more */
export function stayOn() { left = null; vacate(false); }

export function nextUnit(v: Vacant | undefined): NextUnit {
  const last = v?.last;
  return { name: randomName(), app: randomAppearance(Math.random), occupation: last?.occupation || 'unemployed', traits: last?.traits ?? [] };
}

export function goBackIn(id: string | null | undefined = left ?? G?.saveId) {
  if (!id) { location.reload(); return; }
  void import('../launch').then((m) => m.setLaunch({ mode: 'load', id })).catch(() => location.reload());
}

/** where the next unit wakes: its own bed, the last checkpoint, the way in */
export function wakeSpot(): { z: string; x: number; y: number; why: 'bed' | 'checkpoint' | 'entrance' } {
  const b = baseBed();
  if (b) return { z: b.z, x: b.x, y: b.y, why: 'bed' };
  const cp = (G as unknown as { checkpoint?: { zone: string; x: number; y: number } | null }).checkpoint;
  if (cp) return { z: cp.zone, x: cp.x, y: cp.y, why: 'checkpoint' };
  const z = G.getZone('lobby'), sp = (z.meta.spawn as [number, number] | undefined) ?? [10, 10];
  return { z: z.key, x: sp[0], y: sp[1], why: 'entrance' };
}
/** nothing stands over the bed when it wakes: whatever was near is somewhere else in the level by now */
export function clearWake(zk: string, x: number, y: number) {
  const z = G.getZone(zk);
  for (const c of G.creatures?.creatures.values() ?? []) {
    if (c.zoneKey !== zk || c.dead || c.tamedBy || Math.hypot(c.x - x, c.z - y) > 9) continue;
    for (let i = 0; i < 24; i++) {
      const t = z.randomFloor(G.creatures.rng);
      if (t && Math.hypot(t[0] - x, t[1] - y) > 14) { c.x = t[0] + 0.5; c.z = t[1] + 0.5; c.awareness.clear(); break; }
    }
  }
}
