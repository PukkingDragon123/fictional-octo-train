// WHO PLAYS WHERE (round 41): a cell's own scene, or the creature's habitat, or one made from its wing and its trade.
import type { Cell } from '../../../game/archive';
import { SCENES, type Scene } from './scenes';
import { SCENES2 } from './scenes2';
import { SCENES3 } from './scenes3';
import { SCENES4 } from './scenes4';
import { QUESTS } from './quests';
import { creatureScene } from './creature';
import { autoScene } from './auto';
export type { Scene };
export type { Shot } from './scenes';
export function sceneFor(c: Cell): Scene { if (c.kind === 'creature') return creatureScene(c); return SCENES3[c.id] ?? SCENES4[c.id] ?? SCENES[c.id] ?? SCENES2[c.id] ?? QUESTS[c.id] ?? autoScene(c); }
