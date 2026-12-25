// =============================================================================
// THE ECONOMY: one model, four quantities (round 15)
//
//   (round 17: there are three currencies, src/game/economy/money.ts: CREDITS in a run (the old
//   "scrip"), DOLLARS for the researcher between runs (the old clearance tokens became dollars),
//   RESEARCH POINTS. The notes below are the round 15 design, with those names.)
//   CREDITS   the run's money. What a load is WORTH to Meridian. The press credits
//           it to the crew's debt (src/game/debt/ledger.ts); once the debt is
//           cleared, surplus credits buys passage at the depot. Strangers trade in
//           it too. It lives in the save of one world. Shown on the press's
//           nixie tubes and the ledger.
//   TOKENS  clearance tokens: Meridian's permission to make things. The press
//           stamps one for every 250 credits remitted (150 with the Token Stamp)
//           and three for every installment met. Paying the debt is how you
//           earn them. Every creation at the press costs tokens.
//   MATTER  what a load is MADE OF, in kg by material (metal, polymer, fibre,
//           wood, glass & stone, chemical, organic, exotic). The press destroys
//           and creates equally: what the dial keeps goes down the seam into the
//           lab's reservoir, and creating something draws exactly its mass back.
//   RP      research points: knowledge. Scans, samples and quests earn them; the
//           lab's research lattice spends them. A creation PATTERN must be
//           researched before the press can make it.
//
//   the dial on the press:   REMIT  value -> credits (debt) -> tokens
//                            SPLIT  half and half
//                            KEEP   mass  -> matter (bank)
//   to create:               pattern (RP, once) + matter (kg) + tokens  -> the item on the plate
//
// Tokens, matter and RP belong to the operator (the Meridian file, kept
// between runs, read by the lab terminal); credits belongs to the run.
//
// Modules: matter.ts (the bank, materials, tokens), registry.ts (everything
// as data for the lab's lattice: patterns, press upgrades, homestead pieces,
// plants, livestock, recipes), terminal.ts (the press TERMINAL panel, in a
// run and in the lab), homestead.ts (forage, pens, livestock), plantModels.ts.
// =============================================================================
import { G } from '../G';
import { bus } from '../../core/events';
import { hasUnlock } from '../research';
import type { Game, GameSystem } from '../game';
import type { Player } from '../../entities/player';
import type { TileObject, Zone } from '../../world/zone';
import type { MenuOption } from '../../ui/ui';
import type { WorldItem } from '../../items/worldItems';
import {
  itemMatter, objMatter, matterKg, bankMatter, takeDispatch, fmtKg, migratePressTokens, type Matter,
} from './matter';
import { defOp, op } from '../ops';
import { itemDef } from '../../items/item';
import { itemValue } from '../debt/values';
import { wireHomestead, penStep, homesteadUpdate } from './homestead';
import { seedEconomyLoot } from '../../content/items/ze_economy';
import { seedFarmLoot } from '../../content/items/zf_farm';
import { selfThought } from '../debt/voice';
import { wireFabCamp } from './fabCamp';
import './registry';

export * from './matter';
export * from './money';
export { economyCatalogue, PATTERNS, PRESS_UPGRADES, HOMESTEAD, PLANTS, LIVESTOCK, HUSBANDRY, ECON_RECIPES } from './registry';
export * from './fab';

/** the press runs with no contract (free survival, before intake) once Cold Start is researched */
export const pressCold = () => hasUnlock('pr_cold');

/**
 * Host: settle a load the press just took: its whole value is paid to the unit that fed it, in dollars, and its matter
 * goes to the seam's reservoir (the filament maker spins it; nobody is ever asked for it). Returns the dollars paid.
 */
export function settleLoad(value: number, items: WorldItem[], objs: TileObject[], by: string): { credit: number; kg: number } {
  const m: Matter = {};
  for (const wi of items) itemMatter(wi.item, m);
  for (const o of objs) objMatter(o, m);
  const credit = value > 0 ? G.debt?.credit(Math.round(value), 'deposit', by) || 0 : 0;
  const kg = matterKg(m);
  if (kg > 0) bankMatter(m);
  return { credit, kg: 0 };
}
/** the camp's relay (pr_relay): valuables sold from a claim beacon, without the press */
defOp('relaySell', (a: { by: string; v: number; keys: string[] }) => {
  if (G.role !== 'client') G.debt?.credit(a.v, 'deposit', a.by);
  bus.emit('deposited', { hopper: 0, value: a.v, credit: a.v, keys: a.keys, by: a.by });
});
function relaySell(p: Player) {
  const vals = p.allItems().filter((it) => !p.isWorn(it) && (itemDef(it.key).tags || []).includes('valuable'));
  if (!vals.length) return;
  const v = vals.reduce((s, it) => s + itemValue(it), 0);
  for (const it of vals) p.removeItem(it);
  bus.emit('inventoryChanged', p);
  G.audio?.at?.('hopper_tally', p.x, p.z, 0.8);
  op('relaySell', { by: p.id, v, keys: vals.map((i) => i.key) });
}

export class EconomySystem implements GameSystem {
  name = 'economy';
  constructor() { (G as any).econ = this; }
  /** the creature manager's hook: a penned creature wanders its pen */
  penStep(c: any, z: Zone, dt: number) { return penStep(c, z, dt); }
  update(_dt: number, dh: number) { homesteadUpdate(dh); }
}

let wired = false;
/** session start (src/game/debt/index.ts installContract) */
export function installEconomy(g: Game) {
  wireHomestead();
  wireFabCamp();
  try { seedEconomyLoot(); seedFarmLoot(); } catch (e) { console.warn('economy loot', e); }
  g.addSystem(new EconomySystem());
  migratePressTokens();
  if (wired) return;
  wired = true;
  // the Seam Relay: a claim beacon is a press terminal
  bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => {
    if (o.key !== 'bld_beacon' || !hasUnlock('pr_relay')) return;
    const n = p.allItems().filter((it) => !p.isWorn(it) && (itemDef(it.key).tags || []).includes('valuable')).length;
    out.push({ label: 'Sell what I carry', disabled: n ? false : 'nothing worth anything on you', action: () => relaySell(p) });
  });
}

/** the lab's chute: what the lab terminal made goes into the next run (src/game/metaRun.ts) */
export function dispatchedKit(): string[] { return takeDispatch(); }
