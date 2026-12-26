// THE SURVEY (round 50): what two nodes of the skill tree do to the map (src/ui/map/plot.ts and the two screens that
// draw it only ask here).
//   pinCap()        3 pins of a unit's own, gone with it; with ECHO SOUNDER ('survey_echo') 8, and the next unit finds them
//   heldPins(z)     the pins kept for this level of this world        keepPins(z, pins)   a pin went in or came out
//   thread(z, p)    THE THREAD ('survey_deep'): the walk, over floor already seen, to the nearest way out already seen.
//                   It does not know what is standing on it
import { G } from '../G';
import { hasNode } from '../research';
import { findPath } from '../../world/path';
import type { Zone } from '../../world/zone';
import type { Player } from '../../entities/player';

type Pin = [number, number];
const KEY = 'lp.pins.v1';
export const pinCap = (): number => (hasNode('survey_echo') ? 8 : 3);
type Kept = { seed: number; z: Record<string, Pin[]> };
function read(): Kept {
  let k: Kept | null = null; try { k = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  return k?.seed === G.worldSeed && k.z ? k : { seed: G.worldSeed, z: {} };
}
export const heldPins = (z: Zone): Pin[] => (hasNode('survey_echo') ? (read().z[z.key] ?? []).map(([x, y]) => [x, y] as Pin) : []);
export function keepPins(z: Zone, pins: Pin[]) {
  if (!hasNode('survey_echo')) return;
  const k = read(); if (pins.length) k.z[z.key] = pins; else delete k.z[z.key];
  try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* storage blocked */ }
}

let last: { z: Zone; x: number; y: number; t: number; way: Pin[] | null } | null = null;
export function thread(z: Zone, p: Player): Pin[] | null {
  if (!hasNode('survey_deep') || p.zoneKey !== z.key) return null;
  const x = Math.floor(p.x), y = Math.floor(p.z);
  if (last?.z === z && ((last.x === x && last.y === y) || G.time - last.t < 0.6) && G.time - last.t < 6) return last.way;
  const seen = (px: number, py: number) => z.inb(px, py) && !!z.explored[z.idx(px, py)];
  const outs = z.portals.filter((q) => q.kind !== 'loop' && seen(q.x, q.y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 4);
  let way: Pin[] | null = null, best = 1e9;
  for (const q of outs) {
    if (Math.hypot(q.x - x, q.y - y) >= best) continue;
    const w = findPath(z, x, y, q.x, q.y, { doors: true, maxNodes: 9000 }); if (!w || w.length >= best) continue;
    if (w.some(([a, b]) => !seen(a, b))) continue; // (a stretch nobody has walked is not on the map)
    way = w; best = w.length;
  }
  last = { z, x, y, t: G.time, way };
  return way;
}
