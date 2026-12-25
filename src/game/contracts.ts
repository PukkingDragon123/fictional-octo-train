// RETIRED (round 40): the field contracts are the Archive's quest cells (src/game/archive). What is left here is the
// shape the old research lattice's contract deck still reads until the Archive's own screen replaces the lattice: no
// contract is ever offered, so the deck has no branch and never shows.
import type { IconKind } from '../ui/machine/decor';

export type Lane = 'start' | 'easy' | 'hard' | 'prof';
export type CState = 'done' | 'active' | 'open' | 'barred' | 'hidden';
export interface Contract { key: string; tier: number; lane: Lane; title: string; goal: number; danger: number; cash: number; rp: number; items: string[]; node?: string; prof?: string; xp?: number; show: string; icon: IconKind; ask: string }
export const canAccept = (_key: string): boolean => false;
export const accept = (_key: string): boolean => false;
export const progress = () => ({ n: 0, goal: 0, achieved: false });
