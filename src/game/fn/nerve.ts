// THE CALM LOOP SWALLOWS ONE (round 50, the skill tree's NERVE KIT): the first time in a run a unit's panic would take
// it, the chip in the neck eats all of it, once. After that it is on its own.
import { G } from '../G';
import { bus } from '../../core/events';
import { file } from '../meridian';
import { hasNode } from '../research';
import { PANIC_AT } from '../panic';
import type { Player } from '../../entities/player';

export const calmLeft = (): boolean => hasNode('iron_nerves') && (file() as { calm?: number }).calm !== file().runs;
export function swallowPanic(p: Player): boolean {
  if (!calmLeft() || p.body.dead || p.body.panic < PANIC_AT) return false;
  (file() as { calm?: number }).calm = file().runs;
  p.body.panic = 6; p.body.stress = Math.max(0, p.body.stress - 15);
  G.audio?.ui?.('watchDown', 0.8); G.audio?.at?.('breath', p.x, p.z, 0.8);
  bus.emit('calmLoop', p);
  return true;
}
