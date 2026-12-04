// THE CONTRACT DECK (round 32): the field contracts (src/game/contracts.ts) as the lattice's fourth deck. The same rig,
// the same plinths and conduits as the trades: a column per tier (tier I's one contract in the middle lane), the
// EASY lane on top, the unit's PROFESSION in the middle, HARD at the foot. A taken contract bars the other two of its
// tier (their cages drop); a paid one goes green and the next tier's column lights; the tier after that stands dim
// at the right edge, a promise. This file only adapts the contracts to the lattice's node shape (src/game/unitTree.ts
// TreeNode): the lattice (lattice.ts) asks it for the nodes, the lanes, each node's state and its feed scene.
import { extraBranch, type TreeNode, type Lane } from '../../../game/unitTree';
import { tierOf, currentTier, cState, contract, tradeOfTier, roman, type Contract, type CState } from '../../../game/contracts';
import { hasItemDef } from '../../../items/item';
import { shotFor, type Shot } from './preview';

export const K_BRANCH = 'k_field';
extraBranch({ key: K_BRANCH, name: 'Field contracts', sub: 'quest, survive, get paid', code: 'FLD' });
export const isK = (br: string) => br === K_BRANCH;

/** the lanes' rows (the trades' grid spacing: a lane every other row) */
const ROW = { easy: 0, prof: 2, start: 2, hard: 4 } as const;
/** tiers on the glass at once: the last few closed, the open one, the next one dim */
const SPAN = 5;
const NODE = new WeakMap<Contract, TreeNode>();
function nodeOf(c: Contract, col: number): TreeNode {
  const old = NODE.get(c);
  if (old && old.col === col) return old;
  const prev = c.tier > 1 ? tierOf(c.tier - 1) : [];
  // a conduit from the same lane of the tier before (from tier I's one contract to all three)
  const from = prev.length === 1 ? prev[0] : prev.find((p) => p.lane === c.lane);
  const n: TreeNode = {
    key: c.key, branch: K_BRANCH, row: ROW[c.lane], col, title: c.title, ranks: 1, rn: [c.key], costs: [0],
    req: from ? [from.key] : [], icon: { kind: 'item', key: hasItemDef(c.show) ? c.show : 'notebook' }, gives: [c.ask], desc: c.ask,
  };
  NODE.set(c, n);
  return n;
}
/** the tiers on the glass now */
export function kTiers(): number[] {
  const cur = currentTier(), last = cur + 1, first = Math.max(1, last - SPAN + 1);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}
/** the deck's nodes (the same objects while nothing changes: the lattice rebuilds when they do) */
export function kNodes(): TreeNode[] {
  const ts = kTiers(), out: TreeNode[] = [];
  ts.forEach((t, i) => { for (const c of tierOf(t)) out.push(nodeOf(c, i)); });
  return out;
}
export function kLanes(): Lane[] {
  const t = Math.max(2, currentTier());
  return [{ branch: K_BRANCH, row: 0, label: 'Easy' }, { branch: K_BRANCH, row: 2, label: tradeOfTier(t).name }, { branch: K_BRANCH, row: 4, label: 'Hard' }];
}
export const kOf = (n: TreeNode): Contract | null => (isK(n.branch) ? contract(n.key) : null);
/** a node's state ('hidden' is the next tier, standing dim) */
export const kState = (n: TreeNode): CState => cState(n.key);
/** the tier's label for the reader (II, III ...) */
export const kTier = (c: Contract) => roman(c.tier);
/** the action feed's scene for a contract: the work it asks for */
export function kShot(n: TreeNode): Shot {
  const c = kOf(n);
  const as = (key: string, branch: string) => shotFor({ ...n, key, branch, row: 0 });
  if (!c) return as('', 'device');
  switch (c.kind) {
    case 'scan': return as('pf_rs_specimen', 'p_researcher');
    case 'sample': return as('', 'p_medic');
    case 'nights': return as('', 'p_combat');
    case 'photo': case 'map': case 'device': return as('', 'device');
    case 'trade': return as('', 'p_' + c.prof);
    default: return as('', 'p_scavenger');
  }
}
