// THE ARCHIVE'S STATE AND RULES (round 40): what is open, what can be opened, how far the quests are. No UI: the
// Archive's screen, the quest tracker, the old lattice and the death report all read this. Kept on this browser next
// to the profile (localStorage 'lp.archive.v1'); a profile from before the Archive keeps everything it had bought
// (a cell any of whose old nodes was owned starts open).
//   cellState(id)      'open' | 'claimable' (a quest done) | 'reachable' (a linked cell is open) | 'dark'
//                      (a cell marked `soon` is not built yet: dark for whoever does not own it, and the way past it
//                      stays open: what hangs from it is reached from what it hangs from)
//   openCell(id)       pay an upgrade's research points and open it (false: not reachable, or too dear)
//   claimQuest(id)     take a done quest's pay: money, points, nodes, rooms (null: not claimable)
//   progressOf(id)     { n, goal, done }        activeQuests()  claimable()  tracked()  track(id)
//   deed(kind, n, id)  the field did something (src/game/archive/deeds.ts); id: counted once per id and quest
//   shotsOf(species)   photographs on file (0..3)     knowsWeakness(species)  perkMul(species) (the third one's perk)
//   bus 'archive' { id, step }   step: 'progress' | 'done' | 'claimed' | 'opened' | 'met' | 'print'
import { bus } from '../../core/events';
import { grantNode, grantResearch, researchPoints, spendResearch, setArchive, hasUnlock } from '../research';
import { isUnlocked, unlock } from '../profile';
import { unlockRooms, type FacKey } from '../labUnlocks';
import { addDollars } from '../economy/money';
import { file, isDiscovered } from '../meridian';
import { CELLS, START, cell, cellOfKey, creatureCellOf, questCells, type Cell, type CreatureCell, type Deed, type QuestCell } from './cells';

export type CellState = 'open' | 'claimable' | 'reachable' | 'dark';
export type ArchiveStep = 'progress' | 'done' | 'claimed' | 'opened' | 'met' | 'print';
export interface ArchiveEvent { id: string; step: ArchiveStep; n?: number; goal?: number }
export interface Claim { id: string; title: string; cash: number; rp: number; keys: string[]; rooms: string[] }

const KEY = 'lp.archive.v1';
interface St {
  v: 1;
  /** upgrade cells bought, quest cells claimed */
  open: string[];
  /** quest id -> counted; quest id -> the distinct things already counted */
  prog: Record<string, number>; seen: Record<string, string[]>;
  /** creature cell id -> photographs on file (0..3) */
  shots: Record<string, number>;
  /** the quest the tracker follows (null: the nearest to done) */
  track: string | null;
}
let st: St | null = null;
function load(): St {
  if (st) return st;
  let raw: Partial<St> | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  st = { v: 1, open: raw?.open ?? [], prog: raw?.prog ?? {}, seen: raw?.seen ?? {}, shots: raw?.shots ?? {}, track: raw?.track ?? null };
  if (!raw || raw.v !== 1) migrate(st);
  if (!st.open.includes(START)) st.open.push(START);
  // the open cells' nodes are owned (a node added to a cell later reaches everyone who has the room)
  for (const id of st.open) { const c = cell(id); if (c) for (const k of c.keys) if (!isUnlocked('rp:' + k)) grant(k); }
  save();
  return st;
}
function save() { if (!st) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage blocked: kept for this visit */ } }
const emit = (e: ArchiveEvent) => bus.emit('archive', e);
/** own a node: the ranks under it come with it (the web may reach a third rank before the first), and a suit design goes
 *  into the unit's wardrobe */
function grant(k: string) {
  const [base, r] = k.split('~');
  for (let i = 1; i < Number(r ?? 1); i++) grantNode(i > 1 ? `${base}~${i}` : base);
  grantNode(k);
  if (k.startsWith('dsn_')) unlock('cos:' + k.slice(4));
}

/** a profile from before the Archive: what it owned is open, what its field work had counted still counts, the codex's
 *  finished and half finished files keep their photographs' tiers */
function migrate(s: St) {
  const f = file();
  for (const c of CELLS) {
    if (c.kind === 'upgrade') { if (c.keys.some((k) => isUnlocked('rp:' + k))) s.open.push(c.id); }
    else if (c.kind === 'creature') {
      const keys = [c.species, ...c.also];
      const pct = Math.max(0, ...keys.map((k) => (f.done?.includes(k) ? 100 : f.research?.[k] ?? 0)));
      const n = pct >= 100 ? 3 : pct >= 60 ? 2 : pct > 0 ? 1 : 0;
      if (n) s.shots[c.id] = n;
    }
  }
}

// ================================================================== reading
export const isOpen = (id: string): boolean => {
  const c = cell(id);
  if (!c) return false;
  if (c.kind === 'creature') return (load().shots[id] ?? 0) > 0;
  return load().open.includes(id);
};
/** the cell opened last */
export const newest = (): string => { const o = load().open; return o[o.length - 1] ?? START; };
/** an inhabitant met (seen or scanned in any run) */
export const isMet = (c: CreatureCell): boolean => [c.species, ...c.also].some(isDiscovered) || (c.species === 'wild' && Object.keys(file().seen).some((k) => k.startsWith('wild_')));
/** not built yet, and not owned from before */
export const isSoon = (id: string): boolean => { const c = cell(id); return c?.kind === 'upgrade' && !!c.soon && !isOpen(id); };
/** the way on from this cell is open: it is, or it is not built yet and the way to it is */
const leads = (id: string, from: string[]): boolean => isOpen(id) || (isSoon(id) && !from.includes(id) && cell(id)!.links.some((l) => !from.includes(l) && leads(l, [...from, id])));
const linked = (c: Cell): boolean => c.links.some((l) => leads(l, [c.id]));
export const isReachable = (id: string): boolean => { const c = cell(id); return !!c && (isOpen(id) || (!isSoon(id) && linked(c))); };
export function cellState(id: string): CellState {
  const c = cell(id);
  if (!c) return 'dark';
  if (isOpen(id)) return 'open';
  if (c.kind === 'creature') return isMet(c) ? 'reachable' : 'dark';
  if (isSoon(id) || !linked(c)) return 'dark';
  return c.kind === 'quest' && progressOf(id).done ? 'claimable' : 'reachable';
}
export function progressOf(id: string): { n: number; goal: number; done: boolean } {
  const c = cell(id);
  if (!c) return { n: 0, goal: 0, done: false };
  if (c.kind === 'creature') { const n = load().shots[id] ?? 0; return { n, goal: 3, done: n >= 3 }; }
  if (c.kind === 'upgrade') { const o = isOpen(id); return { n: o ? 1 : 0, goal: 1, done: o }; }
  const n = isOpen(id) ? c.goal : Math.min(c.goal, load().prog[id] ?? 0);
  return { n, goal: c.goal, done: n >= c.goal };
}
/** an upgrade that can be opened now */
export const canOpen = (id: string): boolean => { const c = cell(id); return c?.kind === 'upgrade' && cellState(id) === 'reachable' && researchPoints() >= c.rp; };
/** the quests within reach and not done, the nearest to done first */
export const activeQuests = (): QuestCell[] => questCells().filter((c) => cellState(c.id) === 'reachable').sort((a, b) => frac(b) - frac(a));
const frac = (c: QuestCell) => { const p = progressOf(c.id); return p.n / Math.max(1, p.goal); };
export const claimable = (): QuestCell[] => questCells().filter((c) => cellState(c.id) === 'claimable');
/** upgrades within reach, the cheapest first */
export const nextUpgrades = () => CELLS.filter((c) => c.kind === 'upgrade' && cellState(c.id) === 'reachable').sort((a, b) => (a as { rp: number }).rp - (b as { rp: number }).rp);
/** the quest the tracker shows: the one picked, else one done and waiting, else the nearest to done */
export function tracked(): QuestCell | null {
  const t = load().track ? cell(load().track!) : null;
  if (t?.kind === 'quest' && !isOpen(t.id) && isReachable(t.id)) return t;
  return claimable()[0] ?? activeQuests()[0] ?? null;
}
export function track(id: string | null) { load().track = id; save(); }

// ================================================================== opening
function give(c: Cell) {
  for (const k of c.keys) grant(k);
  if (c.rooms.length) unlockRooms(c.rooms as FacKey[]);
}
/** pay for an upgrade and open it */
export function openCell(id: string): boolean {
  const c = cell(id);
  if (c?.kind !== 'upgrade' || !canOpen(id)) return false;
  if (!spendResearch(c.rp, 'node:' + id)) return false;
  load().open.push(id); save();
  give(c);
  emit({ id, step: 'opened' });
  return true;
}
/** take a done quest's pay: its door opens */
export function claimQuest(id: string): Claim | null {
  const c = cell(id);
  if (c?.kind !== 'quest' || cellState(id) !== 'claimable') return null;
  const s = load();
  s.open.push(id); delete s.prog[id]; delete s.seen[id];
  if (s.track === id) s.track = null;
  save();
  if (c.reward.cash) addDollars(c.reward.cash, 'quest:' + id);
  if (c.reward.rp) grantResearch(c.reward.rp, 'quest:' + id);
  give(c);
  emit({ id, step: 'claimed' });
  return { id, title: c.title, cash: c.reward.cash, rp: c.reward.rp, keys: [...c.keys], rooms: [...c.rooms] };
}

// ================================================================== the field
/** the deeds that start over when the unit dies */
const LIFE: Deed[] = ['cash', 'lifeNights'];
/** the field did something: every quest that asks for it counts (dark ones too, so a room may already be done when
 *  the player first reaches it) */
export function deed(kind: Deed, n = 1, id?: string) {
  if (!(n > 0)) return;
  const s = load();
  for (const c of questCells()) {
    if (c.deed !== kind || s.open.includes(c.id)) continue;
    const was = s.prog[c.id] ?? 0;
    if (was >= c.goal) continue;
    if (id) { const l = (s.seen[c.id] ??= []); if (l.includes(id)) continue; l.push(id); }
    const now = (s.prog[c.id] = Math.min(c.goal, was + n));
    if (now >= c.goal) { delete s.seen[c.id]; if (c.now) for (const k of c.keys) grant(k); }
    save();
    if (isReachable(c.id)) emit({ id: c.id, step: now >= c.goal ? 'done' : 'progress', n: now, goal: c.goal });
  }
}
/** the unit died: what had to be done in one life starts over (a deed already done stays done) */
export function lifeLost() {
  const s = load();
  for (const c of questCells()) if (LIFE.includes(c.deed) && (s.prog[c.id] ?? 0) < c.goal) delete s.prog[c.id];
  save();
}

// ================================================================== photographs
export const shotsOf = (species: string): number => { const c = creatureCellOf(species); return c ? load().shots[c.id] ?? 0 : 0; };
/** a photograph went on file: the count now (1..3), or 0 when the file was full (src/game/archive/prints.ts) */
export function fileShot(species: string): number {
  const c = creatureCellOf(species), s = load();
  if (!c || (s.shots[c.id] ?? 0) >= 3) return 0;
  const n = (s.shots[c.id] = (s.shots[c.id] ?? 0) + 1);
  save();
  if (n === 3) for (const k of c.keys) grant(k);
  emit({ id: c.id, step: n === 1 ? 'opened' : 'print', n, goal: 3 });
  return n;
}
export const knowsWeakness = (species: string): boolean => shotsOf(species) >= 3;
/** the finished file's perk: a unit hits it harder and is noticed by it later */
export const PERK = { dmg: 1.25, notice: 0.72 };
export const perkMul = (species: string, what: keyof typeof PERK): number => (knowsWeakness(species) ? PERK[what] : 1);

// ================================================================== the old tree's side (src/game/research.ts)
setArchive({
  price: (key) => { const c = cellOfKey(key); return c?.kind === 'upgrade' ? c.rp : null; },
  within: (key) => { const c = cellOfKey(key); return !!c && c.kind === 'upgrade' && cellState(c.id) === 'reachable'; },
  same: (key) => cellOfKey(key)?.id ?? null,
  buy: (key) => { const c = cellOfKey(key); return !!c && openCell(c.id); },
});
// a node handed out in the field (a blueprint found): when it was the last of its cell the room is open
bus.on('researchUnlocked', (key: string) => {
  const c = st && cellOfKey(String(key));
  if (!c || c.kind !== 'upgrade' || st!.open.includes(c.id) || !c.keys.every((k) => hasUnlock(k))) return;
  st!.open.push(c.id); save();
  if (c.rooms.length) unlockRooms(c.rooms as FacKey[]);
  emit({ id: c.id, step: 'opened' });
});
// an inhabitant met for the first time: its dark room flickers on
bus.on('specimenDiscovered', (key: string) => { const c = creatureCellOf(String(key)); if (c && !isOpen(c.id)) emit({ id: c.id, step: 'met' }); });

/** dev and tests: forget the Archive (the nodes owned stay owned until the profile is reset) */
export function resetArchive() { st = { v: 1, open: [START], prog: {}, seen: {}, shots: {}, track: null }; save(); }
void load();
