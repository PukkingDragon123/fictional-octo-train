// THE FACILITY, ROOM BY ROOM (round 28): a new operator starts with a small lab (Dr. Calder, the research lattice's
// reader, a bench), unit room 4 and the exit door. Every other room of the Meridian Institute's wing is sealed until
// the runs open it, one system at a time: a chain of ROOM QUESTS (counted in src/game/reqQuests.ts, shown on the quest
// tracker) and FACILITY NODES on the lattice (src/game/facilityTree.ts, paid in RP and stores). A room that opens is
// played in by the hall (src/ui/menus/lab/wing.ts): the camera goes to the sealed door, the boards come off, the
// lights flicker on, Dr. Calder says a line and its key appears. Kept on this browser (localStorage) like the profile.
//   FAC / facDef(k)          the rooms, in the hall's teaching order
//   facOpen(k) / openRooms() what is open (in the order it opened)
//   unlockRooms(keys)        open them now (bus 'facOpened'); pendingReveal() / markShown(k) for the cinematic
//   ROOM_QUESTS / roomQuest(id) / nextRoomQuest() / roomQuestLive(id)   the quest chain
//   ?unlockall               every room open (tools, the walkthrough); nothing is written
import { bus } from '../core/events';
import type { IconKind } from '../ui/machine/decor';
import type { RoomId } from './facility';
import { file } from './meridian';
import { stat, addStat, unlockedIds, isUnlocked } from './profile';
import { hasUnlock } from './research';

export type FacKey = 'unit' | 'lab' | 'dock' | 'press' | 'samples' | 'archive' | 'quarters' | 'talents' | 'stores' | 'workshop' | 'fab' | 'monitors' | 'infirmary' | 'zoo' | 'museum';
export interface FacDef {
  key: FacKey; name: string; icon: IconKind;
  /** the hall builds it as this diorama (src/ui/menus/front/dioramas.ts) with these pieces in it: kind, x, z, turn */
  room: RoomId; furniture?: [string, number, number, number][];
  /** what opens it: a room quest (ROOM_QUESTS) or a facility node on the lattice */
  quest?: string; node?: string;
  /** Dr. Calder, as it opens */
  line: string;
}
export const FAC: FacDef[] = [
  { key: 'unit', name: 'Unit room', icon: 'plug', room: 'unit', line: '' },
  { key: 'lab', name: 'Lab', icon: 'lattice', room: 'lattice', furniture: [['labbench', 1.15, 1.05, -Math.PI / 2]], line: '' },
  { key: 'dock', name: 'Dock', icon: 'crate', room: 'annex1', furniture: [['lift', -0.9, -0.9, 0], ['shelves', 1.45, -1.5, 0], ['cart', -1.3, 1.1, 0.3]], quest: 'haul_home', line: 'The loading dock. Whatever you freight home comes up the seam to here.' },
  { key: 'press', name: 'Press', icon: 'credit', room: 'control', quest: 'haul_home', line: "And the press office. Bank what you haul, watch the debt come down." },
  { key: 'samples', name: 'Samples', icon: 'flask', room: 'clone', furniture: [['fridge', 1.5, -1.55, 0]], quest: 'census', line: 'Specimen lab. Bring samples back and we turn them into research.' },
  { key: 'archive', name: 'Archive', icon: 'cabinet', room: 'archive', quest: 'census', line: 'The archive. Every scan you make gets a file in here.' },
  { key: 'quarters', name: 'Quarters', icon: 'bunk', room: 'bunks', quest: 'night_shift', line: "You lasted a night. You've earned somewhere to sleep." },
  { key: 'talents', name: 'Talents', icon: 'scale', room: 'dress', quest: 'veteran', line: 'The talent bench. Gifts and flaws, weighed for the next unit.' },
  { key: 'stores', name: 'Stores', icon: 'ledger', room: 'annex2', furniture: [['shelves', -1.45, -1.5, 0], ['shelves', -0.55, -1.5, 0], ['toolchest', 1.2, -1.45, 0], ['cart', 0.6, 0.6, -0.3]], node: 'fl_shelves', line: 'Stores. Requisition draws your kit from these shelves now.' },
  { key: 'workshop', name: 'Workshop', icon: 'wrench', room: 'workshop', node: 'fw_tools', line: 'A workshop. Benches, a vice. Build things that last.' },
  { key: 'fab', name: 'Fab bay', icon: 'spool', room: 'fab', node: 'fw_bench', line: 'The fab bay. Matter in, filament out, prints off the bed.' },
  { key: 'monitors', name: 'Monitors', icon: 'crt', room: 'monitors', node: 'fl_crt', line: 'The monitor booth. Every camera in the building, on one desk.' },
  { key: 'infirmary', name: 'Infirmary', icon: 'medkit', room: 'annex3', furniture: [['hospbed', -0.6, -0.6, 0], ['medcab', 1.3, -1.6, 0]], node: 'fq_medcab', line: 'An infirmary. Fewer units bleed out on my floor.' },
  { key: 'zoo', name: 'Containment', icon: 'cage', room: 'vault', furniture: [['jar:spore_rat', 1.3, 0.9, 0]], node: 'fz_jars', line: "Containment. Don't tap the glass." },
  { key: 'museum', name: 'Museum', icon: 'vitrine', room: 'annex4', furniture: [['case:gold_watch', -0.9, -0.8, 0], ['case:porcelain_doll', 0.5, -0.8, 0], ['case:camcorder', 0.5, 0.8, 0]], node: 'fz_case', line: 'The museum hall. Donors love a glass case.' },
];
const BY = new Map(FAC.map((f) => [f.key, f]));
export const facDef = (k: FacKey) => BY.get(k)!;
/** the rooms a new game has */
export const START: FacKey[] = ['unit', 'lab'];

// ---------------------------------------------------------------- the room quests (counted in reqQuests.ts)
export interface RoomQuest { id: string; title: string; text: string; goal: number }
/** in order: each one starts counting once the one before is done */
export const ROOM_QUESTS: RoomQuest[] = [
  { id: 'haul_home', title: 'Haul Home', text: 'Bring a valuable home', goal: 1 },
  { id: 'census', title: 'Census', text: 'Scan 3 inhabitants', goal: 3 },
  { id: 'night_shift', title: 'Night Shift', text: 'Survive a night', goal: 1 },
  { id: 'veteran', title: 'Veteran', text: 'Send out 3 units', goal: 3 },
];
const QK = (id: string) => 'rq:' + id;
export interface RoomQuestView extends RoomQuest { progress: number; done: boolean; rooms: FacKey[] }
/** 'veteran' counts the runs on the Meridian file; the rest count their own stat */
function progressOf(q: RoomQuest): number { return Math.min(q.goal, q.id === 'veteran' ? file().runs ?? 0 : stat(QK(q.id))); }
export function roomQuest(id: string): RoomQuestView | null {
  const q = ROOM_QUESTS.find((x) => x.id === id);
  if (!q) return null;
  const p = progressOf(q);
  return { ...q, progress: p, done: p >= q.goal, rooms: FAC.filter((f) => f.quest === id).map((f) => f.key) };
}
/** a room quest counts only once every quest before it in the chain is done */
export function roomQuestLive(id: string): boolean {
  for (const q of ROOM_QUESTS) { if (q.id === id) return true; if (progressOf(q) < q.goal) return false; }
  return false;
}
/** the quest the tracker shows when nothing else is tracked (null: the chain is done) */
export function nextRoomQuest(): RoomQuestView | null {
  if (ALL) return null;
  for (const q of ROOM_QUESTS) { const v = roomQuest(q.id)!; if (!v.done) return v; }
  return null;
}

// ---------------------------------------------------------------- the state
const KEY = 'lp.facility.v1';
interface St { v: 1; open: FacKey[]; shown: FacKey[] }
const ALL = typeof location !== 'undefined' && /[?&]unlockall\b/.test(location.search);
let st: St | null = null;
function load(): St {
  if (st) return st;
  let raw: St | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  if (raw && Array.isArray(raw.open)) st = { v: 1, open: raw.open.filter((k) => BY.has(k)), shown: (raw.shown ?? []).filter((k) => BY.has(k)) };
  else { st = { v: 1, open: [...START], shown: [...START] }; migrate(st); save(); }
  for (const k of START) if (!st.open.includes(k)) st.open.unshift(k);
  return st;
}
function save() { if (!st || ALL) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage blocked */ } }
/** a returning player keeps what their progress implies (opened without the cinematic) */
function migrate(s: St) {
  const runs = file().runs ?? 0;
  const lab = (k: string) => isUnlocked('lab:' + k);
  const scans = unlockedIds('scan:').length;
  const done = (id: string) => { const q = ROOM_QUESTS.find((x) => x.id === id)!; const n = stat(QK(id)); if (id !== 'veteran' && n < q.goal) addStat(QK(id), q.goal - n); };
  const open = (...ks: FacKey[]) => { for (const k of ks) if (!s.open.includes(k)) { s.open.push(k); s.shown.push(k); } };
  if (runs > 0 || stat('dollars_total') > 150) { open('dock', 'press'); done('haul_home'); }
  if (scans >= 3 || lab('archive') || (runs > 0 && scans > 0)) { open('samples', 'archive'); done('census'); }
  if (runs >= 2) { open('quarters'); done('night_shift'); }
  if (runs >= 3 || lab('talent')) open('talents');
  if (lab('req')) open('stores');
  if (lab('filament')) open('fab');
  for (const f of FAC) if (f.node && hasUnlock(f.node)) open(f.key);
}
export function facOpen(k: FacKey): boolean { return ALL || load().open.includes(k); }
export function openRooms(): FacKey[] { return ALL ? FAC.map((f) => f.key) : [...load().open]; }
export const unlockAll = () => ALL;
/** open rooms now (a quest done, a node researched); the hall plays each one in */
export function unlockRooms(keys: FacKey[]): FacKey[] {
  const s = load(), fresh = keys.filter((k) => BY.has(k) && !s.open.includes(k));
  if (!fresh.length) return [];
  s.open.push(...fresh);
  save();
  bus.emit('facOpened', fresh);
  return fresh;
}
/** opened but not yet played in by the hall */
export function pendingReveal(): FacKey[] { if (ALL) return []; const s = load(); return s.open.filter((k) => !s.shown.includes(k)); }
export function markShown(k: FacKey) { const s = load(); if (!s.shown.includes(k)) { s.shown.push(k); save(); } }
export function onFac(fn: (keys: FacKey[]) => void): () => void { return bus.on('facOpened', fn); }
/** the next room still sealed in the hall's order (what the sealed door hides), and how it opens */
export function nextSealed(): FacDef | null { return FAC.find((f) => !facOpen(f.key)) ?? null; }
/** dev and tests: forget every room (back to the small start) */
export function resetRooms() { st = { v: 1, open: [...START], shown: [...START] }; save(); bus.emit('facOpened', []); }

// a facility node researched on the lattice opens its room
bus.on('researchUnlocked', (key: string) => { const ks = FAC.filter((f) => f.node === key).map((f) => f.key); if (ks.length) unlockRooms(ks); });
/** a room quest finished (reqQuests.ts): its rooms open */
export function roomQuestDone(id: string): FacKey[] { return unlockRooms(FAC.filter((f) => f.quest === id).map((f) => f.key)); }
