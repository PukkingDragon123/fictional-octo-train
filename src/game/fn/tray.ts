// THE SECOND TRAY (round 50, the skill tree's HAGGLER): whoever sells anything down there keeps one rolled sheet under the
// cloth, and it always has a page on it that the book does not have. One a day from each.
//   traySheet(who)    the page on it today, or null        buySheet(who, p)   the sheet is the unit's, with that page on it
import { G } from '../G';
import { bus } from '../../core/events';
import { Rng, hash3, hashStr } from '../../core/rng';
import { hasNode } from '../research';
import { createItem } from '../../items/factory';
import { nextPage } from '../../craft/pages';
import type { Player } from '../../entities/player';

export const TRAY_PRICE = 40, SHEET = 'blueprint_sheet';
const day = () => Math.floor(G.clock.hours / 24), flag = (who: string) => `tray:${who}:${day()}`;
export function traySheet(who: string, p: Player | null = G.local): string | null {
  if (!hasNode('haggler') || !p || G.missions?.flags?.has?.(flag(who))) return null;
  const r = new Rng(hash3(hashStr(who), day(), G.worldSeed)); return nextPage(p, () => r.next());
}
export function buySheet(who: string, p: Player): boolean {
  const page = traySheet(who, p); if (!page) return false;
  const it = createItem(SHEET); it.data = { ...(it.data || {}), page }; p.addItem(it);
  G.missions?.set?.(flag(who)); bus.emit('inventoryChanged', p);
  return true;
}
