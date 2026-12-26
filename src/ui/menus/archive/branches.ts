// THE BRANCHES (round 43): the skill tree's seven trees (src/game/archive/tree.ts), their names and the light each carries.
import type { Cell } from '../../../game/archive/cells';
import { AT, type Branch } from '../../../game/archive/tree';

export type { Branch };
export const BRANCHES: { key: Branch; name: string }[] = [{ key: 'unit', name: 'Unit' }, { key: 'combat', name: 'Combat' }, { key: 'building', name: 'Building' }, { key: 'crafting', name: 'Crafting' }, { key: 'lab', name: 'Lab' }, { key: 'quests', name: 'Quests' }, { key: 'archive', name: 'Archive' }];
export const branchOf = (c: Cell): Branch => AT.get(c.id)?.b ?? 'unit';
/** the light in each branch's pipes */
export const BRANCH_COL: Record<Branch, number> = { unit: 0xffc050, combat: 0xff6438, building: 0xff9434, crafting: 0x5ab4ff, lab: 0x6af0a0, quests: 0xffd84a, archive: 0x4ad8b0 };
