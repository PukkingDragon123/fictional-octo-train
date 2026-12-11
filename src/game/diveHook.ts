// Round 35: the seam between the player's movement (src/game/game.ts) and the dive system
// (src/game/diving.ts), kept free of imports so game.ts does not pull the dive code in itself.
import type { Player } from '../entities/player';
import type { Zone } from '../world/zone';

export const DIVE: {
  /** the unit's height this frame while swimming (null: the default float at the surface) */
  swimY?: (p: Player, z: Zone, deep: boolean, dt: number) => number | null;
  /** a multiplier on swimming speed (fins) */
  swimMul?: (p: Player) => number;
} = {};
