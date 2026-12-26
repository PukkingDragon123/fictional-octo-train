// THE BRANCHES (round 43): what a player looks for, and which of the wings (src/game/archive/cells.ts) hang there.
import type { Cell, Wing } from '../../../game/archive/cells';

export type Branch = 'unit' | 'combat' | 'building' | 'crafting' | 'lab' | 'quests' | 'archive';
export const BRANCHES: { key: Branch; name: string }[] = [{ key: 'unit', name: 'Unit' }, { key: 'combat', name: 'Combat' }, { key: 'building', name: 'Building' }, { key: 'crafting', name: 'Crafting' }, { key: 'lab', name: 'Lab' }, { key: 'quests', name: 'Quests' }, { key: 'archive', name: 'Archive' }];
const OF: Record<Wing, Branch> = { core: 'unit', field: 'unit', ward: 'unit', mind: 'unit', hardware: 'unit', yard: 'combat', leash: 'combat', camp: 'building', garden: 'building', works: 'crafting', kitchen: 'crafting', house: 'lab', vault: 'lab', menagerie: 'archive' };
export const branchOf = (c: Cell): Branch => (c.kind === 'quest' ? 'quests' : c.kind === 'creature' ? 'archive' : OF[c.wing]);
/** the light each branch's nodes carry on their edges */
export const BRANCH_COL: Record<Branch, number> = { unit: 0xffc860, combat: 0xff6a3a, building: 0xff9a40, crafting: 0x8ac0ff, lab: 0xc8ffd0, quests: 0xffe070, archive: 0x5ae0b0 };
