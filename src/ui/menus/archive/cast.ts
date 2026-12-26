// WHO PLAYS WHERE (round 41): a cell's own scene, or the creature's habitat, or one made from its wing and its trade.
import type { Cell } from '../../../game/archive';
import { SCENES, type Scene, type Shot } from './scenes';
import { SCENES2 } from './scenes2';
import { SCENES3 } from './scenes3';
import { SCENES4 } from './scenes4';
import { QUESTS } from './quests';
import { creatureScene } from './creature';
import { autoScene } from './auto';
export type { Scene };
export type { Shot };
/** where the camera stands for the scenes whose action is not at their middle, or is wider or smaller than most */
const SHOTS: Record<string, Shot> = {
  containment: { x: -0.35 }, patterns_parts: { x: 0.1, d: 4.8 }, haulage: { x: -0.3 },
  keen_eye: { x: -0.7 }, soft_soles: { x: -0.65 }, thrower: { x: -0.6, d: 4.7 }, light_fingers: { d: 4.1 }, first_room: { x: -0.35 }, haggler: { x: -0.05, d: 4.2 },
  q_print: { x: -0.15, d: 4.4 }, q_home: { x: 0.1, d: 3.7, h: 1.25, y: 0.85 }, q_signal: { x: 0.3, d: 4.3 }, q_census: { x: 0.1, d: 4.3 }, q_cull: { x: 0.95, d: 4.0 }, q_not_caught: { x: -0.9, d: 4.8 }, q_errand: { x: 0.15 }, q_locks: { d: 4.2 }, q_beast: { x: 0.2, d: 3.9, h: 1.2 },
};
export function sceneFor(c: Cell): Scene { const s = pick(c); if (SHOTS[c.id]) s.shot = { ...SHOTS[c.id], ...s.shot }; return s; }
function pick(c: Cell): Scene { if (c.kind === 'creature') return creatureScene(c); return SCENES3[c.id] ?? SCENES4[c.id] ?? SCENES[c.id] ?? SCENES2[c.id] ?? QUESTS[c.id] ?? autoScene(c); }
