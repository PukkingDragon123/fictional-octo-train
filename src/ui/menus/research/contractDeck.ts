// RETIRED (round 40): the field contracts are quest cells of the Archive now (src/game/archive). The lattice still asks
// for its fourth deck until the Archive's screen replaces the lattice: there are no contracts, so it has no key.
import type { TreeNode, Lane } from '../../../game/unitTree';
import type { Contract, CState } from '../../../game/contracts';
import { shotFor, type Shot } from './preview';

export const K_BRANCH = 'k_field';
export const isK = (br: string) => br === K_BRANCH;
export const kNodes = (): TreeNode[] => [];
export const kLanes = (): Lane[] => [];
export const kOf = (_n: TreeNode): Contract | null => null;
export const kState = (_n: TreeNode): CState => 'hidden';
export const kTier = (_c: Contract) => '';
export const kShot = (n: TreeNode): Shot => shotFor(n);
