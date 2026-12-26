// HOME ALIVE (round 40): a unit that gets out brings what it carries with it. The valuables still in its pockets and
// its pack are sold at the Institute's door, a quarter over what a press pays: carrying them out is the risk, and this
// is what it is for. Runs before the run's report is written (bus 'runEnded': src/ui/death/summary.ts), which counts
// the money. The old delivery dock's leftovers are sold the same way, once.
//   bus 'soldHome' { n, cash }
import { bus } from '../../core/events';
import { G } from '../G';
import { addDollars } from './money';
import { itemValue } from '../debt/values';
import { createItem } from '../../items/factory';
import { hasItemDef, itemDef, type Item } from '../../items/item';
import { file, saveFile } from '../meridian';
import { cartBy } from '../fn/carts';

/** what the way home pays over the press */
export const HOME_BONUS = 1.25;
const valuable = (k: string) => hasItemDef(k) && (itemDef(k).tags || []).includes('valuable');
/** the valuables on a unit, whoever is carrying them */
export const valuablesOn = (items: Item[]): Item[] => items.filter((it) => valuable(it.key));

bus.on('runEnded', () => {
  const p = G?.local;
  if (!p || p.body?.dead) return;
  // (and what stands on the cart it pushed all the way: src/game/fn/carts.ts)
  const cart = cartBy(p)?.inv, vals = [...valuablesOn(p.allItems()), ...valuablesOn(cart?.items ?? [])];
  if (!vals.length) return;
  const cash = Math.round(vals.reduce((s, it) => s + itemValue(it), 0) * HOME_BONUS);
  for (const it of vals) if (cart?.items.includes(it)) cart.remove(it); else p.removeItem(it);
  addDollars(cash, 'home');
  bus.emit('soldHome', { n: vals.length, cash });
});

/** once: what stood on the delivery dock (the lattice's old price in valuables) is sold */
export function sellOldDock() {
  const pr = (file() as unknown as { press?: { fr?: { dock?: { k: string }[] } } }).press, fr = pr?.fr;
  if (!fr?.dock?.length) return;
  let cash = 0;
  for (const d of fr.dock) try { if (hasItemDef(d.k)) cash += itemValue(createItem(d.k)); } catch { /* an item that is gone */ }
  fr.dock = [];
  saveFile();
  if (cash > 0) addDollars(Math.round(cash), 'dock');
}
