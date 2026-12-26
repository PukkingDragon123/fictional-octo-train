// WHAT THE NODES DO (round 50, docs/CORE_LOOP.md "Progression"): each file here is one function a node of the skill tree
// hands over. This is the frame that runs the ones that need one.
import { G } from '../G';
import { cartStep } from './carts';
import { opticStep } from './optic';
import { leashStep } from './leash';
import { swallowPanic } from './nerve';
import { saltStep } from './salt';
import type { Player } from '../../entities/player';

export function nodeFnSystem() {
  return { name: 'nodeFns', update(dt: number) {
    const p = G.local as Player | null; leashStep(); if (!p) return;
    opticStep(p, dt); if (p.body.dead) return;
    cartStep(p, dt); swallowPanic(p); saltStep(p, dt);
  } };
}
