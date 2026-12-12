// FIELD CONTRACTS (round 32): the game's loop. Every run is a contract the Institute writes for the unit: take one on
// the lattice's contract deck (src/ui/menus/research/lattice.ts, the fourth deck), go out through the airlock, do it
// and live, come back, and the lab pays on the debrief tray (src/ui/menus/lab/debrief.ts): dollars, research points
// and the valuables that fund the lattice's stores (onto the delivery dock, src/game/economy/freight.ts), the trade's
// XP for a profession contract (src/game/professions.ts), a rare node for a hard one. Then research, and the next.
// The contracts are a TREE in tiers. Tier I is one contract, taken for the operator on a new game. Every tier after it
// offers three, one per branch:
//   EASY        safe work, low pay
//   HARD        dangerous work, high pay and a rare research node
//   PROFESSION  work for the unit's trade (the trade with the most XP, fixed when the tier opens): pays the trade's XP
// Taking one bars the other two of its tier for good. Closing it (paid on the tray) opens the next tier, and the
// early tiers open the facility's rooms (src/game/labUnlocks.ts: a room's `quest` is the tier id 'c1'..'c4').
// Progress is counted from the game's own events on the bus while the unit is in the field; a unit that dies with
// the contract still open loses what it had counted (the next unit starts it over). Kept on this browser.
//   CONTRACTS / contract(key) / tierOf(t) / tiersShown()      the tree (authored tiers, then generated ones)
//   cState(key) -> 'done' | 'active' | 'open' | 'barred' | 'hidden'
//   active() / activeView()    accept(key)    settle() -> Payout | null (the hub pays on the tray)
//   bus 'contract'  { key, progress, goal, achieved, step }   (step: 'accepted' | 'count' | 'achieved' | 'lost' | 'paid')
import { bus } from '../core/events';
import { G } from './G';
import { grantResearch, grantNode, hasUnlock, researchNode } from './research';
import { addDollars } from './economy/money';
import { deliver } from './economy/freight';
import { itemDef, hasItemDef } from '../items/item';
import { PROFESSIONS, profXp, profTotal, profDef, type ProfKey } from './professions';
import { unlockRooms, facOpen, FAC, type FacKey } from './labUnlocks';
import { voss } from './debt/voice';
import type { IconKind } from '../ui/machine/decor';

export type Lane = 'start' | 'easy' | 'hard' | 'prof';
/** what a contract asks the field for (each counted off one bus event, below) */
export type Kind = 'haul' | 'scan' | 'sample' | 'nights' | 'retrieve' | 'photo' | 'map' | 'device' | 'freight' | 'trade' | 'errand' | 'stay' | 'rite' | 'obey';
export interface Contract {
  key: string; tier: number; lane: Lane; kind: Kind;
  title: string; goal: number;
  /** danger 1..5 (what the lattice shows beside the node) */
  danger: number;
  /** the pay: dollars, research points, valuables onto the dock, a rare node (hard), the trade's XP (profession) */
  cash: number; rp: number; items: string[]; node?: string; prof?: ProfKey; xp?: number;
  /** the exhibit turning on the node's plinth (an item with a model) and the tracker's icon */
  show: string; icon: IconKind;
  /** the line under the title on the reader (what the field must do, short) */
  ask: string;
}

// ---------------------------------------------------------------- the trades' own work (the profession branch)
interface TradeWork { titles: string[]; verb: string; show: string; icon: IconKind; base: number; ev: string }
const TRADE: Record<ProfKey, TradeWork> = {
  combat: { titles: ['Cull', 'Pest Control', 'Hard Line', 'Exterminator', 'Purge'], verb: 'put down {n} inhabitants', show: 'bat_nailed', icon: 'skull', base: 2, ev: 'kill' },
  medic: { titles: ['Field Dressing', 'Triage', 'Suture Drill', 'Ward Round', 'Surgeon'], verb: 'stitch {n} wounds', show: 'first_aid_kit', icon: 'medkit', base: 2, ev: 'stitch' },
  engineer: { titles: ['Field Repairs', 'Rig Build', 'Workshop', 'Fabricator', 'Chief Engineer'], verb: 'craft {n} things', show: 'pipe_wrench', icon: 'wrench', base: 3, ev: 'craft' },
  scavenger: { titles: ['Pickings', 'Salvage', 'Strip Job', 'Treasure Hunt', 'Fence'], verb: 'pick up {n} valuables', show: 'crowbar', icon: 'crate', base: 2, ev: 'loot' },
  cook: { titles: ['Field Kitchen', 'Mess Duty', 'Banquet', 'Head Chef', 'Feast'], verb: 'cook {n} dishes', show: 'pickle_jar', icon: 'pot', base: 2, ev: 'cook' },
  botanist: { titles: ['Harvest', 'Green Thumb', 'Seed Bank', 'Grower', 'Orchard'], verb: 'harvest {n} crops', show: 'hoe', icon: 'sprout', base: 2, ev: 'harvest' },
  handler: { titles: ['Wrangler', 'Herd Duty', 'Beast Keeper', 'Tamer', 'Ringmaster'], verb: 'tame or butcher {n} beasts', show: 'feed_sack', icon: 'pail', base: 1, ev: 'beast' },
  researcher: { titles: ['Field Notes', 'Survey Notes', 'Lab Rat', 'Grant Work', 'Fellowship'], verb: 'file {n} scans', show: 'chem_reagent', icon: 'flask', base: 3, ev: 'file' },
};
/** the valuables a trade's contract pays in (the class its dearer lattice nodes want: src/game/nodeCost.ts) */
const TRADE_PAY: Record<ProfKey, string[]> = {
  combat: ['gold_chain', 'medal_case'], medic: ['antique_figurine', 'crystal_decanter'], engineer: ['circuit_board', 'copper_bundle'],
  scavenger: ['silver_dollars', 'pocket_watch'], cook: ['porcelain_doll', 'antique_figurine'], botanist: ['antique_figurine', 'porcelain_doll'],
  handler: ['gold_chain', 'cash_roll'], researcher: ['hard_drive_old', 'circuit_board'],
};

// ---------------------------------------------------------------- the authored tiers (then generated ones)
type Row = [kind: Kind, title: string, goal: number, danger: number, cash: number, rp: number, items: string[], show: string, icon: IconKind, ask: string, node?: string];
/** tier -> [easy, hard] (tier I is the one start contract); the profession contract is made per trade */
const TIERS: [Row, Row][] = [
  // (tier I, the start: index 0, only its first row is used)
  [['haul', 'Haul Home', 1, 1, 60, 3, [], 'wallet', 'crate', 'bring a valuable home'], ['haul', '', 0, 0, 0, 0, [], '', 'crate', '']],
  [['scan', 'Census', 2, 1, 50, 4, ['antique_figurine'], 'opera_glasses', 'lens', 'scan {n} inhabitants'],
    ['sample', 'Tissue Run', 2, 3, 140, 9, ['circuit_board', 'gold_chain'], 'specimen_jar', 'jar', 'sample {n} inhabitants', 'tool_beam']],
  [['nights', 'Night Watch', 1, 2, 70, 5, ['film_reel'], 'lantern', 'lamp', 'live through {n} night'],
    ['retrieve', 'Lost Unit', 1, 4, 180, 12, ['gold_watch', 'camcorder'], 'first_aid_kit', 'skull', "bring back {n} lost unit's tag", 'chip_night']],
  [['photo', 'Cold Prints', 2, 1, 80, 6, ['film_reel'], 'camera_polaroid', 'crt', 'catch {n} inhabitants on the cameras'],
    ['scan', 'Deep Census', 5, 4, 220, 16, ['pocket_watch', 'hard_drive_old'], 'opera_glasses', 'lens', 'scan {n} inhabitants', 'scan_deep']],
  [['map', 'Survey', 2, 2, 100, 7, ['copper_bundle'], 'spirit_level', 'map', 'chart {n} levels'],
    ['nights', 'Long Night', 2, 5, 260, 18, ['silver_dollars', 'crystal_decanter'], 'signal_lantern', 'lamp', 'live through {n} nights', 'chip_ear']],
  [['device', 'Field Test', 4, 2, 110, 8, ['circuit_board'], 'battery', 'bolt', 'hold {n} clean scanner locks'],
    ['freight', 'Specimen Haul', 3, 4, 300, 22, ['gold_award', 'camcorder'], 'glow_jar', 'crate', 'freight {n} valuables home', 'tame_mk1']],
  // round 33, the Halcyon: errands for the Guest on the third floor (src/creatures/species/ht_mannequin.ts), or
  // nights kept under the Manager's rules (src/game/hotelHouse.ts)
  [['errand', 'Room Service', 3, 2, 130, 9, ['porcelain_doll'], 'ht_bell', 'key', 'run {n} errands for the Guest'],
    ['stay', 'House Rules', 2, 5, 320, 24, ['gold_award', 'crystal_decanter'], 'ht_house_key', 'lamp', 'keep {n} nights at the Halcyon', 'chip_steady']],
  // round 37, Kisaragi: the street's rites kept (offerings, the bow to the kappa, lanterns relit, salt poured), or
  // its inhabitants' rules obeyed to their faces (src/game/kisaragi.ts: bus 'kisaragiRite')
  [['rite', 'Offerings', 4, 2, 150, 10, ['antique_figurine'], 'jp_ema', 'coin', 'keep {n} of the street\'s rites'],
    ['obey', 'Street Manners', 4, 5, 340, 26, ['gold_award', 'silver_dollars'], 'jp_fox_mask', 'skull', 'obey {n} of the street\'s inhabitants to their faces', 'chip_gut']],
];
/** the rooms each tier's contract opens when it is paid (src/game/labUnlocks.ts FAC quest ids) */
export const TIER_ID = (t: number) => 'c' + t;
/** after the authored tiers, the tree keeps going: the kinds come round again, bigger, better paid */
const CYCLE: [Kind, string, string, IconKind, string][] = [
  ['scan', 'Census', 'opera_glasses', 'lens', 'scan {n} inhabitants'], ['nights', 'Night Watch', 'lantern', 'lamp', 'live through {n} nights'],
  ['photo', 'Cold Prints', 'camera_polaroid', 'crt', 'catch {n} inhabitants on the cameras'], ['map', 'Survey', 'spirit_level', 'map', 'chart {n} levels'],
  ['sample', 'Tissue Run', 'specimen_jar', 'jar', 'sample {n} inhabitants'], ['retrieve', 'Lost Unit', 'first_aid_kit', 'skull', "bring back {n} lost units' tags"],
  ['freight', 'Specimen Haul', 'glow_jar', 'crate', 'freight {n} valuables home'], ['device', 'Field Test', 'battery', 'bolt', 'hold {n} clean scanner locks'],
];
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const roman = (n: number) => ROMAN[n] ?? String(n);
const RARE = ['chip_steady', 'chip_gut', 'tame_station', 'chip_mule', 'chip_recall', 'chip_mend'];
const PAY_POOL = ['gold_chain', 'pocket_watch', 'circuit_board', 'copper_bundle', 'antique_figurine', 'porcelain_doll', 'camcorder', 'silver_dollars', 'film_reel', 'crystal_decanter'];

const fill = (s: string, n: number) => s.replace('{n}', String(n));
function fromRow(t: number, lane: Lane, r: Row): Contract {
  const [kind, title, goal, danger, cash, rp, items, show, icon, ask, node] = r;
  return { key: `k${t}_${lane}`, tier: t, lane, kind, title, goal, danger, cash, rp, items, show, icon, ask: fill(ask, goal), node };
}
function generated(t: number, lane: 'easy' | 'hard'): Contract {
  const i = (t * 3 + (lane === 'hard' ? 5 : 0)) % CYCLE.length, [kind, base, show, icon, ask] = CYCLE[i];
  const k = t - TIERS.length, hard = lane === 'hard';
  const goal = kind === 'nights' || kind === 'retrieve' ? 1 + Math.floor(k / (hard ? 2 : 3)) + (hard ? 1 : 0) : 2 + Math.floor(k / 2) + (hard ? 2 : 0);
  const cash = Math.round((hard ? 300 : 110) * Math.pow(1.18, k + 1) / 10) * 10, rp = Math.round((hard ? 22 : 8) * Math.pow(1.15, k + 1));
  const items = [PAY_POOL[(t * 7) % PAY_POOL.length], ...(hard ? [PAY_POOL[(t * 3 + 1) % PAY_POOL.length]] : [])];
  return { key: `k${t}_${lane}`, tier: t, lane, kind, title: `${hard ? 'Deep ' : ''}${base} ${roman(t)}`.replace('Deep Deep', 'Deep'), goal, danger: hard ? Math.min(5, 4 + (k > 2 ? 1 : 0)) : Math.min(3, 2 + (k > 3 ? 1 : 0)), cash, rp, items, show, icon, ask: fill(ask, goal), node: hard ? RARE[k % RARE.length] : undefined };
}
function tradeContract(t: number, prof: ProfKey): Contract {
  const w = TRADE[prof], goal = w.base + Math.floor((t - 2) * (w.base >= 3 ? 1 : 0.67));
  const k = Math.max(0, t - 2), cash = Math.round(90 * Math.pow(1.22, k) / 10) * 10, rp = Math.round(6 * Math.pow(1.2, k));
  const pay = TRADE_PAY[prof];
  return {
    key: `k${t}_prof`, tier: t, lane: 'prof', kind: 'trade', title: w.titles[Math.min(w.titles.length - 1, k)] + (k >= w.titles.length ? ' ' + roman(t) : ''),
    goal, danger: Math.min(4, 2 + Math.floor(k / 2)), cash, rp, items: [pay[k % pay.length]], show: w.show, icon: w.icon, ask: fill(w.verb, goal), prof, xp: 120 + k * 80,
  };
}

// ---------------------------------------------------------------- the state
const KEY = 'lp.contracts.v1';
interface St {
  v: 1;
  /** tier -> the key taken there */
  picks: Record<number, string>;
  /** keys paid */
  done: string[];
  /** taken and not yet paid */
  active: string | null;
  /** counted so far (this contract), and what was counted (distinct inhabitants, levels, tags) */
  prog: number; seen: string[];
  /** the field's work is done: the lab pays when the unit is back */
  achieved: boolean;
  /** tier -> the trade its profession contract was written for */
  prof: Record<number, ProfKey>;
  /** a payout made and not yet shown on the tray */
  debrief: Payout | null;
}
export interface Payout { key: string; title: string; tier: number; lane: Lane; cash: number; rp: number; items: string[]; node?: string; prof?: ProfKey; xp?: number; rooms: FacKey[] }
let st: St | null = null;
function load(): St {
  if (st) return st;
  let raw: Partial<St> | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  if (raw && raw.v === 1 && raw.picks) {
    st = { v: 1, picks: raw.picks, done: raw.done ?? [], active: raw.active ?? null, prog: raw.prog ?? 0, seen: raw.seen ?? [], achieved: !!raw.achieved, prof: raw.prof ?? {}, debrief: raw.debrief ?? null };
  } else {
    st = { v: 1, picks: {}, done: [], active: null, prog: 0, seen: [], achieved: false, prof: {}, debrief: null };
    migrate(st);
    save();
  }
  return st;
}
function save() { if (!st) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage blocked: kept for this visit */ } }
/** a returning operator: the tiers their open rooms imply are closed (the easy contract taken), and the first is
 *  taken for a new one */
function migrate(s: St) {
  // (?unlockall opens every room for the tools: the contracts start from the first all the same)
  if (typeof location !== 'undefined' && /[?&]unlockall\b/.test(location.search)) { s.picks[1] = 'k1_start'; s.active = 'k1_start'; return; }
  const doneTo = (FAC.filter((f) => /^c\d+$/.test(f.quest ?? '') && facOpen(f.key) && !['unit', 'lab'].includes(f.key)).map((f) => Number(f.quest!.slice(1))));
  const top = doneTo.length ? Math.max(...doneTo) : 0;
  for (let t = 1; t <= top; t++) { const k = t === 1 ? 'k1_start' : `k${t}_easy`; s.picks[t] = k; s.done.push(k); }
  if (!top) { s.picks[1] = 'k1_start'; s.active = 'k1_start'; }
}

// ---------------------------------------------------------------- reading the tree
/** the trade the profession branch of a tier is written for (fixed the first time the tier is shown) */
function tierProf(t: number): ProfKey {
  const s = load();
  if (s.prof[t]) return s.prof[t];
  let best: ProfKey = 'researcher', bx = 0;
  for (const p of PROFESSIONS) { const x = profTotal(p.key); if (x > bx) { bx = x; best = p.key; } }
  s.prof[t] = best; save();
  return best;
}
const CACHE = new Map<string, Contract>();
/** a tier's contracts: tier I has one; the rest easy, hard, profession */
export function tierOf(t: number): Contract[] {
  if (t < 1) return [];
  if (t === 1) return [cache(fromRow(1, 'start', TIERS[0][0]))];
  const row = TIERS[t - 1];
  const e = row ? fromRow(t, 'easy', row[0]) : generated(t, 'easy');
  const h = row ? fromRow(t, 'hard', row[1]) : generated(t, 'hard');
  return [cache(e), cache(tradeContract(t, tierProf(t))), cache(h)];
}
/** the same object each time (the lattice keys its sockets on them) */
function cache(c: Contract): Contract {
  const old = CACHE.get(c.key);
  if (old && old.title === c.title && old.goal === c.goal && old.prof === c.prof) return old;
  CACHE.set(c.key, c);
  return c;
}
export function contract(key: string): Contract | null {
  const m = /^k(\d+)_/.exec(key);
  return m ? tierOf(Number(m[1])).find((c) => c.key === key) ?? null : null;
}
/** the tier open for a pick now (every tier before it closed) */
export function currentTier(): number { const s = load(); let t = 1; while (s.picks[t] && s.done.includes(s.picks[t])) t++; return t; }
/** the tiers the deck shows: every one reached (the tree reveals itself as the contracts close) */
export function tiersShown(): number { return currentTier(); }
export type CState = 'done' | 'active' | 'open' | 'barred' | 'hidden';
export function cState(key: string): CState {
  const c = contract(key), s = load();
  if (!c) return 'hidden';
  if (c.tier > currentTier()) return 'hidden';
  if (s.done.includes(key)) return 'done';
  if (s.active === key) return 'active';
  const pick = s.picks[c.tier];
  if (pick && pick !== key) return 'barred';
  return s.active ? 'barred' : 'open';
}
/** a contract may be taken now (its tier is the open one, nothing else is running) */
export const canAccept = (key: string) => cState(key) === 'open' && !load().active;
export const activeKey = () => load().active;
export const active = (): Contract | null => { const k = load().active; return k ? contract(k) : null; };
export const progress = () => { const s = load(), c = active(); return { n: Math.min(c?.goal ?? 0, s.prog), goal: c?.goal ?? 0, achieved: s.achieved }; };
/** what the quest tracker shows: the contract, its count */
export function activeView(): { key: string; title: string; ask: string; progress: number; goal: number; achieved: boolean; icon: IconKind } | null {
  const c = active();
  if (!c) return null;
  const p = progress();
  return { key: c.key, title: c.title, ask: c.ask, progress: p.n, goal: c.goal, achieved: p.achieved, icon: c.icon };
}
/** the next tier's rooms (the sealed door's line) */
export function roomsOfTier(t: number): FacKey[] { return FAC.filter((f) => f.quest === TIER_ID(t)).map((f) => f.key); }
/** what a contract pays, as the tray will show it */
export function payOf(c: Contract): Payout {
  return { key: c.key, title: c.title, tier: c.tier, lane: c.lane, cash: c.cash, rp: c.rp, items: c.items.filter((k) => hasItemDef(k)), node: c.node && researchNode(c.node) && !hasUnlock(c.node) ? c.node : undefined, prof: c.prof, xp: c.xp, rooms: roomsOfTier(c.tier).filter((k) => !facOpen(k)) };
}

// ---------------------------------------------------------------- taking one, closing one
const emit = (step: string) => { const c = active(), s = load(); bus.emit('contract', { key: c?.key ?? '', progress: Math.min(c?.goal ?? 0, s.prog), goal: c?.goal ?? 0, achieved: s.achieved, step }); };
/** take a contract (the lattice's lever): the rest of its tier is barred */
export function accept(key: string): boolean {
  const c = contract(key), s = load();
  if (!c || !canAccept(key)) return false;
  s.picks[c.tier] = key; s.active = key; s.prog = 0; s.seen = []; s.achieved = false;
  save();
  emit('accepted');
  return true;
}
/** count a step of the active contract's work (n more, or one more of something distinct) */
function count(kind: Kind | 'trade', n = 1, id?: string, ev?: string) {
  const s = load(), c = active();
  if (!c || s.achieved || n <= 0) return;
  if (c.kind !== kind) return;
  if (kind === 'trade' && TRADE[c.prof!]?.ev !== ev) return;
  if (id) { if (s.seen.includes(id)) return; s.seen.push(id); }
  s.prog = Math.min(c.goal, s.prog + n);
  if (s.prog >= c.goal) {
    s.achieved = true;
    save();
    emit('achieved');
    G?.audio?.ui?.('questDone', 0.6);
    voss(`${c.title}: that's the job done. Get back to the lab and I'll pay out.`);
  } else { save(); emit('count'); G?.audio?.ui?.('band_tick', 0.25); }
}
/** the unit died in the field: what it counted is lost (the contract stays taken for the next unit) */
function lose() {
  const s = load();
  if (!s.active || (!s.prog && !s.achieved)) return;
  s.prog = 0; s.seen = []; s.achieved = false;
  save();
  emit('lost');
}
/** the hub, the unit back: an achieved contract is paid (the rewards land now; the tray shows them after). Returns
 *  the payout to show, or the one still waiting to be shown */
export function settle(): Payout | null {
  const s = load();
  if (s.debrief) return s.debrief;
  const c = active();
  if (!c || !s.achieved) return null;
  const pay = payOf(c);
  // the pay: dollars to the operator, research points, the valuables onto the delivery dock, a rare node, the trade's XP
  addDollars(pay.cash, 'contract:' + c.key);
  grantResearch(pay.rp, 'contract:' + c.key);
  for (const k of pay.items) deliver(k);
  if (pay.node) grantNode(pay.node);
  if (pay.prof && pay.xp) profXp(pay.prof, pay.xp, 'contract');
  s.done.push(c.key); s.active = null; s.prog = 0; s.seen = []; s.achieved = false;
  s.debrief = pay;
  save();
  bus.emit('contract', { key: c.key, progress: c.goal, goal: c.goal, achieved: true, step: 'paid' });
  // the tier's rooms open (the hall plays them in after the tray)
  unlockRooms(roomsOfTier(c.tier));
  return pay;
}
/** the tray has shown the payout */
export function debriefShown() { const s = load(); if (s.debrief) { s.debrief = null; save(); } }
export const pendingDebrief = () => load().debrief;
/** dev and tests: the active contract's work done at once (the field's events are counted the same way) */
export function devAchieve() { const s = load(), c = active(); if (!c) return false; s.prog = c.goal - 1; save(); count(c.kind, 1, undefined, c.kind === 'trade' ? TRADE[c.prof!].ev : undefined); return load().achieved; }
/** dev and tests: forget the contracts (back to the first) */
export function resetContracts() { st = { v: 1, picks: { 1: 'k1_start' }, done: [], active: 'k1_start', prog: 0, seen: [], achieved: false, prof: {}, debrief: null }; CACHE.clear(); save(); emit('accepted'); }
/** the profession branch's trade name for a tier (the deck's lane label) */
export const tradeOfTier = (t: number) => profDef(tierProf(t))!;
/** contracts paid so far */
export const contractsDone = () => load().done.length;

// ---------------------------------------------------------------- the field's events
const valuable = (k: string) => { try { return hasItemDef(k) && (itemDef(k).tags || []).includes('valuable'); } catch { return false; } };
const mine = (p: unknown) => !!G?.local && (!p || p === G.local || (p as { id?: string }).id === G.local.id || p === G.local.id);
// a valuable home: freighted up the seam to the dock, or fed to the press
bus.on('freighted', (e: { n?: number; by?: string }) => { if ((e?.n ?? 0) > 0 && mine(e.by || undefined)) { count('haul'); count('freight', e.n ?? 1); } });
bus.on('deposited', (e: { by?: string; keys?: string[] }) => { if (mine(e.by) && (e.keys ?? []).some(valuable)) count('haul'); });
// inhabitants scanned (each kind once), and the researcher's scans of anything
bus.on('scanEntry', (e: { kind: string; key: string }) => {
  if (!G?.local) return;
  if (e.kind === 'creature') count('scan', 1, 'scan:' + e.key);
  count('trade', 1, 'file:' + e.kind + ':' + e.key, 'file');
});
// samples off inhabitants (each kind once)
bus.on('sampleTaken', (e: { p?: unknown; src?: string; kind?: string }) => { if (mine(e?.p)) count('sample', 1, 'smp:' + (e.src ?? '') + ':' + (e.kind ?? '')); });
// a night lived through (the clock through the small hours and out, the unit standing: src/game/reqQuests.ts reqTick)
bus.on('nightSurvived', () => count('nights'));
// a lost unit's tag in the pack (each tag once)
bus.on('inventoryChanged', (p: { isLocal?: boolean; allItems?: () => { key: string; uid?: number }[] }) => {
  const c = active();
  if (!c || c.kind !== 'retrieve' || !p || p !== G?.local || !p.allItems) return;
  for (const it of p.allItems()) if (it.key === 'meridian_tag') count('retrieve', 1, 'tag:' + (it.uid ?? 0));
});
// an inhabitant caught on a security camera's feed (src/game/feeds.ts marks it)
bus.on('feedSighted', (e: { id?: string; key?: string }) => { if (G?.local) count('photo', 1, 'cam:' + (e?.key ?? e?.id ?? '')); });
// a level charted: each level walked into during the contract (the Lobby and the intake rooms do not count)
bus.on('enterZone', (z: { key?: string }, p: unknown) => { const k = z?.key ?? ''; if (mine(p) && k && k !== 'lobby' && !k.startsWith('intro')) count('map', 1, 'zone:' + k); });
// the scanner beam held clean (the field test)
bus.on('scanLock', (e: { end: string }) => { if (e?.end === 'clean' && G?.local) count('device'); });
// the trades' work
bus.on('creatureKilled', (_c: unknown, killer: unknown) => { if (killer && mine(killer)) count('trade', 1, undefined, 'kill'); });
bus.on('stitched', (e: { by?: string }) => { if (mine(e?.by)) count('trade', 1, undefined, 'stitch'); });
bus.on('crafted', (p: unknown) => { if (mine(p)) count('trade', 1, undefined, 'craft'); });
bus.on('handCrafted', (p: unknown) => { if (mine(p)) count('trade', 1, undefined, 'craft'); });
bus.on('itemPickedUp', (p: unknown, it: { key?: string; uid?: number }) => { if (mine(p) && it?.key && valuable(it.key)) count('trade', 1, 'loot:' + (it.uid ?? it.key), 'loot'); });
bus.on('dishPlated', (p: unknown) => { if (mine(p)) count('trade', 1, undefined, 'cook'); });
bus.on('cropHarvested', (p: unknown) => { if (mine(p)) count('trade', 1, undefined, 'harvest'); });
bus.on('tamed', (p: unknown) => { if (mine(p)) count('trade', 1, undefined, 'beast'); });
bus.on('corpseButchered', (p: unknown) => { if (mine(p)) count('trade', 1, undefined, 'beast'); });
// the Halcyon: the Guest's errands (each once), and the nights kept under the house rules
bus.on('hotelErrand', (e: { id?: string }) => { if (G?.local) count('errand', 1, 'err:' + (e?.id ?? '')); });
bus.on('hotelNight', () => { if (G?.local) count('stay'); });
// Kisaragi: a rite kept (each kind of rite at each place once), an inhabitant obeyed to its face (each kind once a visit)
bus.on('kisaragiRite', (e: { kind?: string; ok?: boolean; at?: string; n?: number }) => {
  if (!G?.local || !e?.ok) return;
  const rite = e.kind === 'offering' || e.kind === 'lantern' || e.kind === 'salt' || e.kind === 'ema' || e.kind === 'shrine';
  if (rite) count('rite', 1, 'ks:' + e.kind + ':' + (e.at ?? ''));
  else count('obey', 1, 'ks:' + e.kind + ':' + (e.n ?? 0));
});
// the unit lost in the field
bus.on('death', (p: unknown) => { if (p && p === G?.local) lose(); });
