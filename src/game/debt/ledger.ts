// THE ACCOUNT (G.debt). Round 40 (docs/CORE_LOOP.md): there are two numbers, dollars and research points. The debt, its
// installments and the separate credits are gone: whatever the press takes is paid in DOLLARS, at once, to the unit
// that fed it (its own profile: src/game/economy/money.ts), and whatever is bought in a run is paid out of the same
// purse. What stays here is the host's side of it, so co-op peers and saves keep working: the host settles a load or a
// fee and publishes it as a 'ledger' op, and the peer whose unit it was moves the money.
//   credit(value, why, by)   pay a unit (host)            spend(v, what, by) / charge(...)   bill one (host; false: short)
//   surplus                  the local purse              state()                            bus 'debtChanged'
// (The class keeps its old name, and `cleared` is always true, for the modules that ask.)
import { bus } from '../../core/events';
import { G } from '../G';
import { defOp, op, isReplaying } from '../ops';
import { addStat } from '../profile';
import { addDollars, dollars, spendDollars } from '../economy/money';
import type { GameSystem } from '../game';
import type { Item } from '../../items/item';
import { itemValue } from './values';

export interface LedgerState {
  /** the Institute is buying (the presses run) */
  on: boolean;
  /** paid out in this world, and in how many loads */
  total: number; deposits: number;
}
export type LedgerEv =
  | { k: 'start' }
  | { k: 'credit'; v: number; by?: string; why?: string }
  | { k: 'spend'; v: number; by?: string; what?: string };

/** what everyone listens to ('debtChanged') */
export interface DebtPublic extends LedgerState { cleared: true; surplus: number }

const blank = (): LedgerState => ({ on: false, total: 0, deposits: 0 });
const tidy = (s: Partial<LedgerState> | null | undefined): LedgerState => ({ on: !!s?.on, total: Number(s?.total) || 0, deposits: Number(s?.deposits) || 0 });

defOp('ledger', (a: { s: LedgerState; ev?: LedgerEv[] }, ctx) => {
  // only the host originates ledger changes; a client request is ignored
  if (ctx.host && !ctx.local && ctx.from !== 'replay') return;
  (G.debt as DebtSystem | null)?.apply(a.s, a.ev || []);
});

export class DebtSystem implements GameSystem {
  name = 'debt';
  s: LedgerState = blank();
  private checkT = 0;
  /** sub-systems (set by src/game/debt/index.ts) */
  hoppers: any = null;
  transport: any = null;

  constructor() { G.debt = this; }

  // ---------------------------------------------------------------- read API
  get on() { return this.s.on; }
  /** the local unit's money */
  get surplus() { return dollars(); }
  get cleared() { return true; }
  valueOf(it: Item) { return itemValue(it); }
  state(): DebtPublic { return { ...this.s, cleared: true, surplus: this.surplus }; }

  // ---------------------------------------------------------------- host API
  private get host() { return G.role !== 'client'; }
  private publish(ev: LedgerEv[]) { op('ledger', { s: { ...this.s }, ev }); }
  /** is it this machine's unit (nobody named: the host's) */
  private mine(by?: string) { return by ? by === G.local?.id : this.host; }

  /** host: the Institute starts buying (once intake is done; at once where there is none) */
  begin() {
    if (!this.host || this.s.on) return;
    this.s = { ...blank(), on: true };
    this.publish([{ k: 'start' }]);
  }

  /** host: pay a unit for something (a load through the press, a quest). Returns the amount paid. */
  credit(value: number, why = 'deposit', by?: string): number {
    value = Math.round(value);
    if (!this.host || !this.s.on || !(value > 0)) return 0;
    this.s.total += value; this.s.deposits++;
    this.publish([{ k: 'credit', v: value, by, why }]);
    return value;
  }

  /** host: bill a unit (passage, a fee, a trade). False when the host's own purse is short (a peer checks its own). */
  spend(v: number, what = '', by?: string): boolean {
    v = Math.round(v);
    if (!this.host || !(v >= 0) || (this.mine(by) && dollars() < v)) return false;
    if (v > 0) this.publish([{ k: 'spend', v, by, what }]);
    return true;
  }
  charge(v: number, what = '', by?: string): boolean { return v > 0 && this.spend(v, what, by); }

  /** dev / pacing helper (host) */
  devCredit(v: number) { return this.credit(v, 'dev'); }

  // ---------------------------------------------------------------- every peer
  apply(s: LedgerState, ev: LedgerEv[]) {
    this.s = tidy(s);
    if (!isReplaying()) for (const e of ev) {
      if (e.k === 'credit') {
        if (this.mine(e.by)) {
          addDollars(e.v, e.why ?? 'deposit');
          if (e.why === 'deposit') { addStat('scrip_deposited', e.v); addStat('loads_sold'); }
        }
        if (this.host && e.why === 'deposit') G.missions?.set?.('contract:first_deposit');
      } else if (e.k === 'spend' && this.mine(e.by)) spendDollars(Math.min(e.v, dollars()), e.what ?? '');
    }
    bus.emit('debtChanged', this.state());
  }

  // ---------------------------------------------------------------- per frame
  update(dt: number) {
    if (!this.host || this.s.on) return;
    this.checkT -= dt;
    if (this.checkT > 0) return;
    this.checkT = 1;
    const m = G.missions;
    if (!m?.enabled || m.flags.has('contract:intake')) this.begin();
  }

  serialize() { return { ...this.s }; }
  /** a save (one from before round 40 may still hold credits over a discharged debt: they are paid out, once) */
  load(s: (Partial<LedgerState> & { surplus?: number }) | null) {
    if (!s || typeof s !== 'object') return;
    this.s = tidy(s);
    if ((s.surplus ?? 0) > 0) addDollars(Math.round(s.surplus!), 'surplus');
    bus.emit('debtChanged', this.state());
  }
}
