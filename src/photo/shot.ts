// WHAT THE CAMERA SEES (round 40): the rules of a photograph, with no picture in them. A shot counts as a photograph
// of an inhabitant when it is alive, in the frame, close enough, lit (the flash reaches a few metres) and nothing
// stands between: graded 1 to 3 by how it fills the frame and how centred it is, with a bonus when it was hunting the
// unit or near enough to touch.
//   aim(p, cam) -> Target | null     the best subject in the frame now (the finder's brackets, the shutter)
//   fresh(c)                         one photograph an encounter: this individual has not just been taken
//   taken(c)                         ... it has now
import * as THREE from 'three';
import { G } from '../game/G';
import type { Player } from '../entities/player';
import type { Creature } from '../creatures/creature';
import { concealed } from '../creatures/manager';
import { lineOfSight } from '../world/collision';
import { creatureCellOf, type CreatureCell } from '../game/archive/cells';
import { flashReach } from '../game/fn/flashgun';

/** the picture inside the finder: a 4:3 frame this tall in the view (ndc, 1 = the whole height) */
export const FRAME_H = 0.74;
/** metres: past this nothing is a picture of anything; the flash lights this far; near enough to touch */
const FAR = 15, FLASH = 8, NEAR = 3.4;
/** an individual is one encounter for this long; another of its kind for a little while (a pack is one encounter) */
const AGAIN = 180, KIND_AGAIN = 40;

export interface Target {
  c: Creature; cell: CreatureCell; d: number;
  /** ndc rectangle of the creature (the brackets close round it) */
  box: [x0: number, y0: number, x1: number, y1: number];
  grade: 1 | 2 | 3; risky: boolean; fresh: boolean;
}

const lastOne = new Map<string, number>(), lastKind = new Map<string, number>();
export const fresh = (c: Creature): boolean => !(G.time - (lastOne.get(c.id) ?? -1e9) < AGAIN) && !(G.time - (lastKind.get(c.sp.key) ?? -1e9) < KIND_AGAIN);
export function taken(c: Creature) { lastOne.set(c.id, G.time); lastKind.set(c.sp.key, G.time); }
/** a new session: nobody has been photographed yet */
export function resetShots() { lastOne.clear(); lastKind.clear(); }

const _b = new THREE.Box3(), _v = new THREE.Vector3();
/** how big a creature is about its feet, measured once a little while (a rig moves, but its size hardly does) */
const sizes = new WeakMap<object, { t: number; r: number; h: number }>();
function sizeOf(c: Creature): { r: number; h: number } {
  const root = c.rig!.root, now = performance.now(), had = sizes.get(root);
  if (had && now - had.t < 2500) return had;
  _b.setFromObject(c.rig!.body ?? root);
  const s = _b.isEmpty() ? { t: now, r: 0.4, h: 1.2 } : { t: now, r: Math.min(3, Math.max(0.12, (_b.max.x - _b.min.x + _b.max.z - _b.min.z) / 4)), h: Math.min(5, Math.max(0.15, _b.max.y - c.y)) };
  sizes.set(root, s);
  return s;
}
/** it is after the unit, or could be in a step */
const hunting = (c: Creature, p: Player, d: number) => (c.awareness.get(p.id) ?? 0) >= 1 || /chase|attack|hunt|lunge|charge|pounce/.test(c.state) || d < NEAR;

export function aim(p: Player, cam: THREE.PerspectiveCamera): Target | null {
  const z = G.getZone(p.zoneKey), fh = FRAME_H, fw = Math.min(0.98, (FRAME_H * 4) / 3 / cam.aspect);
  let best: Target | null = null, bs = 0;
  for (const c of G.creatures.creatures.values()) {
    if (c.zoneKey !== p.zoneKey || c.dead || !c.rig || !c.rig.root.visible || concealed(c) || c.state === 'disguised') continue;
    const cell = creatureCellOf(c.sp.key);
    if (!cell) continue;
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    if (d > FAR) continue;
    if (d > flashReach(FLASH) && G.lightLevelAt(c.x, c.z) < 0.12) continue;
    const { r, h } = sizeOf(c);
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9, front = true;
    for (let i = 0; i < 8; i++) {
      _v.set(c.x + (i & 1 ? r : -r) * 0.75, c.y + (i & 2 ? h : 0), c.z + (i & 4 ? r : -r) * 0.75).project(cam);
      if (_v.z > 1) front = false;
      x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y);
    }
    if (!front && d > 1.2) continue;
    const ix = Math.min(x1, fw) - Math.max(x0, -fw), iy = Math.min(y1, fh) - Math.max(y0, -fh);
    if (ix <= 0 || iy <= 0) continue;
    const inside = (ix * iy) / Math.max(1e-4, (x1 - x0) * (y1 - y0)), fill = (ix * iy) / (4 * fw * fh);
    if ((inside < 0.45 && fill < 0.3) || fill < 0.006) continue;
    if (!lineOfSight(z, p.x, p.z, c.x, c.z)) continue;
    const off = Math.hypot((x0 + x1) / 2 / fw, (y0 + y1) / 2 / fh);
    const grade: 1 | 2 | 3 = fill > 0.1 && inside > 0.7 && off < 0.6 ? 3 : fill > 0.03 && inside > 0.55 && off < 0.95 ? 2 : 1;
    const ok = fresh(c), s = (grade + fill * 2 - off * 0.4 + 2) * (ok ? 2 : 1);
    if (s > bs) { bs = s; best = { c, cell, d, box: [x0, y0, x1, y1], grade, risky: hunting(c, p, d), fresh: ok }; }
  }
  return best;
}
