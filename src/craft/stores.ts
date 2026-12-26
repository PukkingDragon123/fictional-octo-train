// CAMP STORES, DISCOVERY AND QUALITY (round 16).
//
// Storage that links to crafting: every crate, locker and other built container in
// the claim you stand in (or within a few metres of you, with no claim) is part of
// your hands when you craft or build. checkRecipe (src/interact/crafting.ts) and
// build mode (src/build/build.ts) read storeItems(); what they use out of a store
// leaves it through one replicated op ('bldStoreTake').
//
// Discovery: a page of the book (src/craft/pages.ts) with a `discover` list is learned from those things, one page at a
// time and always: scanned, stripped, taken apart or brought in from the camp. Machines teach pieces (DISCOVER_BP).
//
// Quality from tools: what you make with sound tools on a good bench comes out
// better (Crude / Sound / Fine / Masterwork); see craftQuality().
import { G } from '../game/G';
import { bus } from '../core/events';
import { defOp, op } from '../game/ops';
import { objDef } from '../world/objects';
import { itemDef, type Item } from '../items/item';
import { allRecipes, type Recipe } from '../items/recipes';
import { resolveContainer } from '../game/worldOps';
import { profMul, profXp } from '../game/professions';
import { homeOf } from './tables/kinds';
import { knowsPage, learnPages } from './pages';
import type { Container } from '../items/container';
import type { Player } from '../entities/player';
import type { TileObject } from '../world/zone';

const NEAR = 4.5;

export interface Store { c: Container; ref: string; o: TileObject }

/** a built container: a piece out of build mode (crate, locker, ...) */
function isStore(o: TileObject): boolean {
  if (!o.inv || o.state?.built !== 1) return false;
  const d = objDef(o.key);
  return !!d?.tags?.includes('build');
}

let cacheT = -1, cacheP: Player | null = null, cache: Store[] = [];
/** the stores linked to this unit's hands right now: the claim it stands in, or anything built within a few metres */
export function stores(p: Player): Store[] {
  if (!p || p.body.dead) return [];
  if (cacheP === p && G.time === cacheT) return cache;
  const out: Store[] = [];
  const z = G.zones.get(p.zoneKey);
  if (z) {
    const claim = G.build?.settle?.claimAt?.(p.zoneKey, p.x, p.z) as TileObject | null;
    const R = claim ? (G.build?.claimRadius?.(claim) ?? 12) : 0;
    for (const o of z.objects.values()) {
      if (!isStore(o)) continue;
      const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.z);
      const inClaim = claim && Math.hypot(o.x + 0.5 - (claim.x + 0.5), o.y + 0.5 - (claim.y + 0.5)) <= R && d <= 16;
      if (inClaim || d <= NEAR) out.push({ c: o.inv!, ref: 'obj:' + o.uid, o });
    }
  }
  cacheT = G.time; cacheP = p; cache = out;
  return out;
}
/** every item in the linked stores */
export function storeItems(p: Player): Item[] {
  const out: Item[] = [];
  for (const s of stores(p)) for (const it of s.c.items) out.push(it);
  return out;
}
export function storeOf(p: Player, it: Item): Store | null {
  for (const s of stores(p)) if (s.c.items.includes(it)) return s;
  return null;
}
/** take an item out of a store (uses = what is left of a drainable, or null to take the whole thing) */
export function takeFromStore(p: Player, it: Item, uses: number | null = null): boolean {
  const s = storeOf(p, it); if (!s) return false;
  op('bldStoreTake', { z: p.zoneKey, ref: s.ref, uid: it.uid, uses });
  return true;
}
defOp('bldStoreTake', (a: { z: string; ref: string; uid: number; uses: number | null }) => {
  const z = G.zones.get(a.z); if (!z) return;
  const c = resolveContainer(z, a.ref); if (!c) return;
  const it = c.items.find((i) => i.uid === a.uid); if (!it) return;
  if (a.uses == null || a.uses <= 0.001) c.remove(it); else it.uses = a.uses;
  bus.emit('containerChanged', c);
});

// ---------------------------------------------------------------- quality
export const GRADES = ['Crude', 'Sound', 'Fine', 'Masterwork'] as const;
/** 0..3 from the tools used (their condition), the bench and the skill */
export function craftQuality(p: Player, r: Recipe, tools: Item[]): number {
  const tcond = tools.length ? tools.reduce((a, t) => a + (itemDef(t.key).durability ? t.cond : 0.85), 0) / tools.length : 0.55;
  const near = (tag: string) => !!G.interact?.nearTag?.(p, tag);
  const bench = near('bench3') ? 3 : near('bench2') ? 2 : near('craft_' + homeOf(r)) ? 2 : near('workbench') ? 1 : 0;
  const sk = r.xp ? p.body.skill(r.xp[0] as never) : 0;
  const score = tcond * 1.4 + bench * 0.32 + sk * 0.08 - 0.2;
  return score < 0.75 ? 0 : score < 1.35 ? 1 : score < 1.85 ? 2 : 3;
}
/** stamp a made thing with its grade: condition and a word in front of its name (only things that wear) */
export function applyQuality(it: Item, q: number) {
  const d = itemDef(it.key);
  if (!d.durability && !d.weapon && d.cat !== 'tool' && d.cat !== 'weapon') return;
  it.data = { ...(it.data || {}), q };
  it.cond = [0.62, 0.86, 1, 1][q] ?? 1;
  if (q === 0 || q >= 2) it.name = `${GRADES[q]} ${d.name}`;
}

// ---------------------------------------------------------------- discovery
/** building pieces learned by scanning or taking apart (object / item key pattern -> piece) */
const DISCOVER_BP: [RegExp, string][] = [
  [/generator|gen_rig/, 'gen_rig'], [/radio|walkie/, 'radio'], [/alarm|siren|klaxon/, 'siren'], [/trap|spring/, 'jaw_trap'],
  [/hydro|planter_box|grow/, 'hydro'], [/cable|wire|fuse|breaker/, 'pole'], [/compactor|press/, 'compactor'],
];
const pieceIn = (p: Player, key: string) => DISCOVER_BP.find(([re, k]) => re.test(key) && !knowsPage(p, 'bp:' + k))?.[1];
/** would taking this apart teach a piece of the building set? */
export const teachesPiece = (key: string) => !!G.local && !!pieceIn(G.local, key);
/** the pages a find still has for this unit */
export const pagesIn = (p: Player, key: string): Recipe[] => allRecipes().filter((r) => r.learned && r.discover?.includes(key) && !knowsPage(p, r.key));

/**
 * Something was looked at closely, taken apart or brought in from the camp (grown, milked, sheared, collected), or an
 * inhabitant was scanned: it teaches the next page it has, always (a second one with the 'discover' trade stat). Each is
 * a moment on screen (src/ui/discovery.ts: the lens, the thing, what it makes) and trains the Researcher trade.
 */
export function discoverFrom(key: string, how: 'scan' | 'strip' | 'find'): boolean {
  const p = G.local; if (!p || !key) return false;
  const pages = pagesIn(p, key).slice(0, profMul('discover') > 1.25 ? 2 : 1).map((r) => r.key), pc = how !== 'find' && !pages.length ? pieceIn(p, key) : undefined;
  if (pc) pages.push('bp:' + pc);
  if (!learnPages(p, pages, how, key)) return false;
  profXp('researcher', 4 * pages.length, 'discover');
  return true;
}

let wired = false;
export function wireDiscovery() {
  if (wired) return;
  wired = true;
  bus.on('scanEntry', (e: { kind: string; key: string }) => { if (e?.kind === 'item' || e?.kind === 'object' || e?.kind === 'creature') discoverFrom(e.key, 'scan'); });
  bus.on('crafted', (p: Player, r: Recipe) => {
    if (p !== G.local || !r?.key?.startsWith('strip_')) return;
    discoverFrom(r.key.slice(6), 'strip');
  });
  bus.on('disassembled', (p: Player, key: string) => { if (p === G.local) discoverFrom(key, 'strip'); });
}
