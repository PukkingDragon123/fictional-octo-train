// Research points (RP): the persistent meta currency. Missions, scans and quests
// grant them; the Archive (src/game/archive, between runs) spends them, a cell at a time.
// Both live in the browser profile, so they carry across runs.
import { bus } from '../core/events';
import { addStat, stat, isUnlocked, unlock } from './profile';

export function researchPoints(): number { return stat('rp'); }

/** round 25: a multiplier on research earned (the researcher's Grant Writer, src/game/professions.ts sets it) */
let rpMul = () => 1;
export function setResearchMul(fn: () => number) { rpMul = fn; }
export function grantResearch(n: number, reason = '') {
  if (!(n > 0)) return;
  n = Math.round(n * rpMul());
  addStat('rp', n); addStat('rp_total', n);
  bus.emit('research', { n, reason, total: researchPoints() });
}

export function spendResearch(n: number, reason = ''): boolean {
  if (n < 0 || researchPoints() < n) return false;
  addStat('rp', -n);
  bus.emit('research', { n: -n, reason, total: researchPoints() });
  return true;
}

/** a node in the research tree: blueprints, recipes, knowledge, cyberware, scanner firmware */
export interface ResearchNode {
  key: string;
  branch: string;
  title: string;
  desc: string;
  cost: number;
  requires?: string[];
  icon?: string;
}

const NODES = new Map<string, ResearchNode>();
export function defNode(n: ResearchNode) { NODES.set(n.key, n); return n; }
export function researchNodes(branch?: string): ResearchNode[] { return [...NODES.values()].filter((n) => !branch || n.branch === branch); }
export function researchNode(key: string) { return NODES.get(key); }

/** owned research (persistent); free nodes (cost 0, no requires) count as owned */
export function hasUnlock(key: string): boolean {
  if (isUnlocked('rp:' + key)) return true;
  const n = NODES.get(key);
  return !!n && n.cost <= 0 && !n.requires?.length;
}

/** a skill tree node's own function (round 50): the cell with this id is open. Its key comes with the cell and has no node */
/** says where a node's function lives when what it hands over is a thing (a brain, a limb) and the thing itself does it */
export const doing = (id: string): string => id;
export const hasNode = (cellId: string): boolean => isUnlocked('rp:nd_' + cellId);

/** round 40: nodes are bought by the cell: a room of the Archive opens a bundle of them for research points and nothing
 *  else (src/game/archive/state.ts registers itself here; price null: the node comes with a quest or a creature) */
export interface ArchiveSide { price: (key: string) => number | null; within: (key: string) => boolean; same: (key: string) => string | null; buy: (key: string) => boolean }
let archive: ArchiveSide | null = null;
export function setArchive(a: ArchiveSide) { archive = a; }
/** what opening a node's cell costs (its own price for a node no cell holds) */
export const nodePrice = (key: string): number => archive?.price(key) ?? NODES.get(key)?.cost ?? 0;
/** the cell a node sits in (null: none) */
export const nodeCell = (key: string): string | null => archive?.same(key) ?? null;
/** its cell can be reached (a linked room is open) */
export function nodeWithin(key: string): boolean {
  if (nodeCell(key)) return archive!.within(key);
  const n = NODES.get(key);
  return !!n && !n.requires?.some((r) => !hasUnlock(r));
}
export function canBuy(key: string): boolean {
  return !!NODES.get(key) && !hasUnlock(key) && nodeWithin(key) && researchPoints() >= nodePrice(key);
}

export function buyNode(key: string): boolean {
  if (!canBuy(key)) return false;
  if (nodeCell(key)) return archive!.buy(key);
  if (!spendResearch(nodePrice(key), 'node:' + key)) return false;
  unlock('rp:' + key);
  bus.emit('researchUnlocked', key);
  return true;
}

/** dev / quest rewards: grant a node without paying */
export function grantNode(key: string) { if (unlock('rp:' + key)) bus.emit('researchUnlocked', key); }
