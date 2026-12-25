// THE TWO NUMBERS (round 40, docs/CORE_LOOP.md). There are two, and everything that costs or pays is in one of them:
//   DOLLARS          things: the shop, prints, spare bodies, passage out. Earned by selling what a unit hauls (the
//                    press pays at once, at home a quarter more) and by quests. Kept on the profile, so what was sold
//                    is safe when the unit is not.
//   RESEARCH POINTS  upgrades: the Archive (src/game/research.ts, src/game/archive).
// Everything else that looks like money is an ITEM to sell: coins, cash rolls, silver dollars, subway tokens.
// (Credits, the debt, clearance tokens and the $1 per 25 credits are retired: src/game/debt/ledger.ts pays a credit
// as a dollar.) Old profiles: tokens become dollars once, and a purse from the days of small dollars is worth ten
// times as much, once, since everything it buys costs ten times as much.
import { bus } from '../../core/events';
import { stat, addStat } from '../profile';
import { researchPoints } from '../research';
import { file, saveFile } from '../meridian';

const fmtN = (n: number) => Math.round(n).toLocaleString('en-GB');
export const CURRENCY = {
  dollars: { key: 'dollars', name: 'DOLLARS', unit: 'dollars', short: '$', fmt: (n: number) => `$${fmtN(n)}` },
  rp: { key: 'rp', name: 'RESEARCH POINTS', unit: 'RP', short: 'RP', fmt: (n: number) => `${fmtN(n)} RP` },
} as const;

/** what a retired clearance token is worth in dollars */
export const DOLLARS_PER_TOKEN = 20;
const START_PURSE = 150;

export const dollars = () => { migrate(); return Math.max(0, Math.floor(stat('dollars'))); };
export function addDollars(n: number, why = '') {
  migrate();
  if (!(n > 0)) return;
  addStat('dollars', Math.round(n)); addStat('dollars_total', Math.round(n));
  bus.emit('money', { cur: 'dollars', n: Math.round(n), why, total: dollars() });
}
export function spendDollars(n: number, why = ''): boolean {
  n = Math.round(n);
  if (n < 0 || dollars() < n) return false;
  addStat('dollars', -n);
  bus.emit('money', { cur: 'dollars', n: -n, why, total: dollars() });
  return true;
}
/** the purse line for the HUD, the pause screen and the band desktop */
export function purseLine(): string {
  let rp = 0; try { rp = researchPoints(); } catch { /* no profile */ }
  return CURRENCY.dollars.fmt(dollars()) + ' · ' + CURRENCY.rp.fmt(rp);
}

/** once per profile: retired tokens (the press file on the Meridian file) become dollars, and the operator gets a purse */
let migrated = false;
function migrate() {
  if (migrated) return;
  migrated = true;
  try {
    if (stat('money_v40') > 0) return;
    addStat('money_v40', 1);
    if (stat('money_v17') > 0) { addStat('dollars', Math.floor(stat('dollars')) * 9); return; }
    const pf = (file() as { press?: { tok?: number } }).press;
    const tok = Math.max(0, Math.floor(Number(pf?.tok) || 0));
    addStat('money_v17', 1);
    addStat('dollars', START_PURSE + tok * DOLLARS_PER_TOKEN * 10);
    if (pf && tok) { pf.tok = 0; saveFile(); }
  } catch (e) { console.warn('money migration', e); migrated = false; }
}
/** kept for callers: the migration runs on the first read of the purse */
export function migrateMoney(_tokensHeld?: () => number, _clear?: () => void) { migrate(); }
