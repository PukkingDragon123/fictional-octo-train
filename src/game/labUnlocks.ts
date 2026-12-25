// THE FACILITY, ROOM BY ROOM (round 28): a new operator starts with a small lab (Dr. Calder, the research lattice's
// reader, a bench), unit room 4 and the exit door. Every other room of the Meridian Institute's wing is sealed until
// a CELL OF THE ARCHIVE opens it (round 40, src/game/archive/cells.ts `rooms`: a quest claimed, an upgrade opened); a
// room's `cell` names it. The dock and the press office are gone: what a unit brings home alive is sold on the way in
// (src/game/economy/homecoming.ts), and there is no debt to pay. A room that opens is
// played in by the hall (src/ui/menus/lab/wing.ts): the camera goes to the sealed door, the boards come off, the
// lights flicker on, Dr. Calder says a line and its key appears. Kept on this browser (localStorage) like the profile.
//   FAC / facDef(k)          the rooms, in the hall's teaching order
//   facOpen(k) / openRooms() what is open (in the order it opened)
//   unlockRooms(keys)        open them now (bus 'facOpened'); pendingReveal() / markShown(k) for the cinematic
//   ?unlockall               every room open (tools, the walkthrough); nothing is written
import { bus } from '../core/events';
import type { IconKind } from '../ui/machine/decor';
import type { RoomId } from './facility';
import { file } from './meridian';
import { unlockedIds, isUnlocked } from './profile';
import { hasUnlock } from './research';

export type FacKey = 'unit' | 'lab' | 'samples' | 'archive' | 'quarters' | 'talents' | 'stores' | 'workshop' | 'fab' | 'monitors' | 'infirmary' | 'zoo' | 'museum' | 'gate' | 'apiary';
export interface FacDef {
  key: FacKey; name: string; icon: IconKind;
  /** the hall builds it as this diorama (src/ui/menus/front/dioramas.ts) with these pieces in it: kind, x, z, turn */
  room: RoomId; furniture?: [string, number, number, number][];
  /** the Archive cell that opens it, and (rooms with a machine of their own) the node that does */
  cell?: string; node?: string;
  /** Dr. Calder, as it opens */
  line: string;
}
export const FAC: FacDef[] = [
  { key: 'unit', name: 'Unit room', icon: 'plug', room: 'unit', line: '' },
  { key: 'lab', name: 'Lab', icon: 'lattice', room: 'lattice', furniture: [['labbench', 1.15, 1.05, -Math.PI / 2]], line: '' },
  { key: 'samples', name: 'Samples', icon: 'flask', room: 'clone', furniture: [['fridge', 1.5, -1.55, 0]], cell: 'q_tissue', line: 'Specimen lab. Bring samples back and we turn them into research.' },
  { key: 'archive', name: 'Archive', icon: 'cabinet', room: 'archive', cell: 'q_print', line: 'The archive. Every scan you make gets a file in here.' },
  { key: 'quarters', name: 'Quarters', icon: 'bunk', room: 'bunks', cell: 'q_night', line: "You lasted a night. You've earned somewhere to sleep." },
  { key: 'talents', name: 'Talents', icon: 'scale', room: 'dress', cell: 'q_out', line: 'The talent bench. Gifts and flaws, weighed for the next unit.' },
  { key: 'stores', name: 'Stores', icon: 'ledger', room: 'annex2', furniture: [['shelves', -1.45, -1.5, 0], ['shelves', -0.55, -1.5, 0], ['toolchest', 1.2, -1.45, 0], ['cart', 0.6, 0.6, -0.3]], cell: 'stores', node: 'fl_shelves', line: 'Stores. Requisition draws your kit from these shelves now.' },
  { key: 'workshop', name: 'Workshop', icon: 'wrench', room: 'workshop', cell: 'bench_craft', node: 'fw_tools', line: 'A workshop. Benches, a vice. Build things that last.' },
  { key: 'fab', name: 'Fab bay', icon: 'spool', room: 'fab', cell: 'fab_bay', node: 'fw_bench', line: 'The fab bay. Filament in, whatever you need off the bed.' },
  { key: 'monitors', name: 'Monitors', icon: 'crt', room: 'monitors', cell: 'crt_bank', node: 'fl_crt', line: 'The monitor booth. Every camera in the building, on one desk.' },
  { key: 'infirmary', name: 'Infirmary', icon: 'medkit', room: 'annex3', furniture: [['hospbed', -0.6, -0.6, 0], ['medcab', 1.3, -1.6, 0]], cell: 'patch_up', node: 'fq_medcab', line: 'An infirmary. Fewer units bleed out on my floor.' },
  { key: 'zoo', name: 'Containment', icon: 'cage', room: 'vault', furniture: [['jar:spore_rat', 1.3, 0.9, 0]], cell: 'containment', node: 'fz_jars', line: "Containment. Don't tap the glass." },
  { key: 'museum', name: 'Museum', icon: 'vitrine', room: 'annex4', furniture: [['case:gold_watch', -0.9, -0.8, 0], ['case:porcelain_doll', 0.5, -0.8, 0], ['case:camcorder', 0.5, 0.8, 0]], cell: 'museum', node: 'fz_case', line: 'The museum hall. Donors love a glass case.' },
  // round 34: the gate room (src/ui/menus/rooms/gateRoom.ts): the machines that retune the exit door and the portals,
  // the switchboard to the other operators' lines, and the trophy cabinet
  { key: 'gate', name: 'Gate', icon: 'pin', room: 'control', cell: 'gate_room', node: 'fl_gate', line: 'The gate room. Tune the door to anywhere we have fully mapped. And the switchboard reaches other teams.' },
  // round 36: the apiary (src/ui/menus/rooms/apiary.ts): the hive, the flower bed and the honey bench. Its node on the
  // Wing deck opens it (src/game/facilityTree.ts fz_hive)
  { key: 'apiary', name: 'Apiary', icon: 'hive', room: 'annex5', cell: 'apiary', node: 'fz_hive', line: 'The apiary. Feed them, keep them calm, and they will keep you in honey.' },
];
const BY = new Map(FAC.map((f) => [f.key, f]));
export const facDef = (k: FacKey) => BY.get(k)!;
/** the rooms a new game has */
export const START: FacKey[] = ['unit', 'lab'];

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
  const open = (...ks: FacKey[]) => { for (const k of ks) if (!s.open.includes(k)) { s.open.push(k); s.shown.push(k); } };
  if (scans >= 3 || lab('archive') || (runs > 0 && scans > 0)) open('samples', 'archive');
  if (runs >= 2) open('quarters');
  if (runs >= 3 || lab('talent')) open('talents');
  if (lab('req')) open('stores');
  if (lab('filament')) open('fab');
  for (const f of FAC) if (f.node && hasUnlock(f.node)) open(f.key);
}
export function facOpen(k: FacKey): boolean { return ALL || load().open.includes(k); }
export function openRooms(): FacKey[] { return ALL ? FAC.map((f) => f.key) : [...load().open]; }
export const unlockAll = () => ALL;
/** open rooms now (a cell opened, a node researched); the hall plays each one in */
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
/** the next room still sealed in the hall's order (what the sealed door hides), and the cell that opens it */
export function nextSealed(): FacDef | null { return FAC.find((f) => !facOpen(f.key)) ?? null; }
/** dev and tests: forget every room (back to the small start) */
export function resetRooms() { st = { v: 1, open: [...START], shown: [...START] }; save(); bus.emit('facOpened', []); }

// a facility node researched on the lattice opens its room
bus.on('researchUnlocked', (key: string) => { const ks = FAC.filter((f) => f.node === key).map((f) => f.key); if (ks.length) unlockRooms(ks); });
