// PAGES OF THE BOOK (round 50, docs/CORE_LOOP.md "Progression"): which page comes next, and how one is learned. A page is
// a crafting recipe (its key) or a piece of the building set ('bp:<key>'). It comes from a node of the skill tree
// (src/game/archive/gives.ts), from a find taken apart, or from a sheet in the world, and no sheet, tube or third dry
// find ever comes up empty while a page is missing: it goes to the rows already begun first, then to the step after.
import { G } from '../game/G';
import { bus } from '../core/events';
import { Rng } from '../core/rng';
import { addStat, stat } from '../game/profile';
import { hasNode } from '../game/research';
import { allRecipes, recipe } from '../items/recipes';
import { hasItemDef, itemDef } from '../items/item';
import { FIRST_PIECES, FINDS, GIVES, NODE_OF, PIECE_NODE, SHEETS, piecesOf, recOf } from '../game/archive/gives';
import { cell } from '../game/archive/cells';
import { isOpen, isReachable } from '../game/archive/state';
import { PIECES, piece } from '../build/pieces';
import type { Player } from '../entities/player';

/** the end of a row is climbed to, never found */
const isPrize = (id: string) => { const c = cell(id); return c?.kind === 'upgrade' && (!!c.soon || c.rp >= 30); };
export const knowsPage = (p: Player, k: string): boolean => {
  if (k.startsWith('bp:')) { const n = PIECE_NODE.get(k.slice(3)); return FIRST_PIECES.includes(k.slice(3)) || p.knownRecipes.has(k) || (!!n && hasNode(n)); }
  return !recipe(k)?.learned || p.knownRecipes.has(k);
};
/** steps from what is open to a node: 0 within reach now, 1 the one after ... (9: a long way off) */
function away(id: string, n = 0, from = ''): number {
  if (isOpen(id) || isReachable(id)) return n;
  if (n >= 4) return 9;
  return Math.min(9, ...(cell(id)?.links ?? []).filter((l) => l !== from && cell(l)?.kind === 'upgrade').map((l) => away(l, n + 1, id)));
}
/** the pages still missing, the nearest first: [page, how far off] (prizes are not among them) */
export function missingPages(p: Player, want: (k: string) => boolean = () => true): [string, number][] {
  const out: [string, number][] = [];
  const add = (k: string, d: number) => { if (want(k) && !knowsPage(p, k) && (k.startsWith('bp:') ? !!piece(k.slice(3)) : !!recipe(k))) out.push([k, d]); };
  for (const id of Object.keys(GIVES)) {
    if (isPrize(id)) continue;
    const pages = [...recOf(id), ...piecesOf(id).map((k) => 'bp:' + k)]; if (!pages.length) continue;
    const d = away(id); for (const k of pages) add(k, d);
  }
  for (const k of SHEETS) add(k, 0);
  for (const pc of PIECES) if (!PIECE_NODE.has(pc.key)) add('bp:' + pc.key, 0);
  for (const [k] of FINDS) add(k, 2);
  return out.sort((a, b) => a[1] - b[1]);
}
/** one of the nearest missing pages (null: the book is full, but for its prizes) */
export function nextPage(p: Player, rng: () => number = Math.random, want?: (k: string) => boolean): string | null {
  const l = missingPages(p, want); if (!l.length) return null;
  const near = l.filter((x) => x[1] <= l[0][1]);
  return near[Math.floor(rng() * near.length)][0];
}
export const pageName = (k: string): string => (k.startsWith('bp:') ? piece(k.slice(3))?.name : recipe(k)?.name) ?? k;
/** write pages into the book, with the moment it deserves (src/ui/discovery.ts); true if any was new */
export function learnPages(p: Player, pages: string[], how: 'sheet' | 'find' | 'strip' | 'scan' | 'tray', from: string): boolean {
  const got = pages.filter((k) => !knowsPage(p, k)); if (!got.length) return false;
  for (const k of got) p.knownRecipes.add(k);
  const rec = got.filter((k) => !k.startsWith('bp:'));
  if (p === G.local) {
    G.audio?.ui?.('nodeUnlock', 0.5);
    if (rec.length) bus.emit('recipeDiscovered', rec.map(pageName));
    bus.emit('discovery', { from, how, recipes: rec, names: got.map(pageName) });
    G.missions?.set?.('craft:discover');
  }
  for (const k of got) if (k.startsWith('bp:')) { G.missions?.set?.('bp:learned'); bus.emit('blueprintLearned', p, k.slice(3), how); }
  return true;
}

// ---------------------------------------------------------------- the third dry find
const ODD = /^(anomalous|anomaly|specimen|sample)$/;
/** something the research table takes: it is named by a recipe, or it is not of this world */
export const isFind = (key: string): boolean => { if (!hasItemDef(key)) return false; const d = itemDef(key); return d.cat === 'anomaly' || (d.tags || []).some((t) => ODD.test(t)) || allRecipes().some((r) => r.discover?.includes(key)); };
const dryFlag = (key: string) => 'dry:' + key;
/** would it still count as a dry one here (each kind once in a world) */
export const dryLeft = (key: string): boolean => isFind(key) && !G.missions?.flags?.has?.(dryFlag(key));
/** a find that had nothing left to teach was taken apart: every third gives a page the book is missing */
export function dryFind(p: Player, key: string): boolean {
  if (!dryLeft(key)) return false;
  G.missions?.set?.(dryFlag(key)); addStat('dry_finds', 1);
  if (stat('dry_finds') % 3) return false;
  const k = nextPage(p, Math.random, (q) => !q.startsWith('bp:')) ?? nextPage(p);
  return !!k && learnPages(p, [k], 'strip', key);
}
/** what a sheet or a tube has on it for this unit: pieces from its own pool, and a recipe with them */
export function sheetPages(p: Player, uid: number, pool: string[], n: number, forced?: string): string[] {
  const rng = new Rng((uid * 2654435761) >>> 0), got: string[] = [], r = () => rng.next();
  if (forced) { const k = piece(forced) ? 'bp:' + forced : forced; if (!knowsPage(p, k)) got.push(k); }
  const mine = new Set(pool.map((k) => 'bp:' + k));
  while (got.length < n) { const k = nextPage(p, r, (q) => mine.has(q) && !got.includes(q)); if (!k) break; got.push(k); }
  const rec = nextPage(p, r, (q) => !q.startsWith('bp:') && !got.includes(q)); if (rec) got.push(rec);
  while (got.length < n) { const k = nextPage(p, r, (q) => !got.includes(q)); if (!k) break; got.push(k); }
  return got;
}
/** the node a missing page waits behind (the book's outline and the tray) */
export const nodeOfPage = (k: string): string | undefined => (k.startsWith('bp:') ? PIECE_NODE.get(k.slice(3)) : NODE_OF.get(k));
