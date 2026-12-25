// RETIRED as a price (round 40): a room of the Archive costs research points and nothing else (docs/CORE_LOOP.md), so
// nodeCost() is always empty. The stores' own bookkeeping (kilos, valuables on the dock) stays for what still spends it.
// It was: materials on top of every node's RP, out of the operator's STORES:
//   matter     kilos by material out of the press's bank (src/game/economy/matter.ts: what the units fed the press
//              with the dial on SPLIT or KEEP, or broke down at the dock)
//   valuables  delivered valuables waiting on the lab's delivery dock (src/game/economy/freight.ts: freighted home
//              from a press in the runs), by class: gold (jewellery, watches, cash), tech (electronics, film,
//              copper), curios (antiques, porcelain, glass, the strange)
// A node's lines are explicit (setNodeCost: the facility deck, src/game/facilityTree.ts) or derived from its RP
// and its branch (a trade's own materials, a tier of valuables on the dearer nodes), so a node registered anywhere
// costs something without anyone writing it down. Early nodes cost a kilo or two: one run's SPLIT pays for them.
//   nodeCost(key) -> CostLine[]        resHave(r)     costShort(lines, plus?) -> what is missing
//   payCost(lines) -> { kg, vals }     (the matter drawn and the valuable keys taken off the dock, for the hopper)
import { MATS, MAT, press, matterKg, type Mat, type Matter } from './economy/matter';
import { dockCount, takeFromDock, VAL_CLASS, type ValClass } from './economy/freight';
import { bus } from '../core/events';
import { file, saveFile } from './meridian';

export type ResKey = Mat | ValClass;
export interface CostLine { r: ResKey; n: number }
export const isVal = (r: ResKey): r is ValClass => r.startsWith('v_');
/** a resource's display colour and name (the reader draws its icon from it) */
export function resInfo(r: ResKey): { name: string; color: string } {
  if (isVal(r)) return VAL_CLASS[r];
  return { name: MAT[r].name, color: MAT[r].color };
}

/** round 40: nothing asks for stores any more (kept so the old lattice's reader draws an empty row) */
export function setNodeCost(_key: string, _lines: CostLine[]) { /* retired */ }
export function nodeCost(_key: string): CostLine[] { return []; }

/** what the stores hold of one resource (kilos of matter, whole valuables) */
export function resHave(r: ResKey): number { return isVal(r) ? dockCount(r) : press().m[r] ?? 0; }
/** sum lines by resource */
export function sumLines(...ls: CostLine[][]): CostLine[] {
  const m = new Map<ResKey, number>();
  for (const l of ls) for (const q of l) m.set(q.r, (m.get(q.r) ?? 0) + q.n);
  return [...m].map(([r, n]) => ({ r, n }));
}
/** the lines the stores cannot cover (with `plus` already spoken for: a staged plan) */
export function costShort(lines: CostLine[], plus: CostLine[] = []): CostLine[] {
  const need = sumLines(lines, plus);
  return need.filter((l) => lines.some((q) => q.r === l.r) && resHave(l.r) + 1e-6 < l.n);
}
export const costCovered = (lines: CostLine[], plus: CostLine[] = []) => costShort(lines, plus).length === 0;

/** take the lines out of the stores: the matter off the bank, the valuables off the dock (null when short) */
export function payCost(lines: CostLine[]): { kg: Matter; vals: string[] } | null {
  if (!costCovered(lines)) return null;
  const kg: Matter = {}, vals: string[] = [];
  const p = press();
  for (const l of lines) {
    if (isVal(l.r)) { vals.push(...takeFromDock(l.r, l.n)); continue; }
    p.m[l.r] = Math.max(0, Math.round(((p.m[l.r] ?? 0) - l.n) * 1000) / 1000);
    kg[l.r] = l.n;
  }
  if (matterKg(kg) > 0) { p.made += matterKg(kg); saveFile(); bus.emit('matterChanged', p); }
  const f = file() as unknown as { spent?: number };
  f.spent = (f.spent ?? 0) + lines.length;
  return { kg, vals };
}

/** the last payment (the lattice's hopper plays it: the bricks of matter and the valuables, fed in one by one) */
export const lastPaid: { key: string; kg: Matter; vals: string[] } | null = null;
export const MAT_KEYS: Mat[] = MATS.map((m) => m.key);
