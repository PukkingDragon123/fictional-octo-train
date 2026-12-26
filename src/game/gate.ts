// THE GATE (round 34): the gate room's machines retune the facility's exit door (and, with the portal cable
// patched in, the first portal a unit walks through in a run) to a destination level. Round 50, the rule: a level can be
// dialled once a unit has come home alive from a run that walked it (file().safe), or once it has been walked into
// MAP_VISITS times (file().places). The lobby is home: always open.
//   levelResearch(key) / gateLevels()   the drum's faces: each level with its counts, and whether it is open
//   gateState() / tuneGate(dest, portals) / clearGate()   what the gate is set to (kept on this browser)
//   gateRunStart()     a run starts: the portal tune is armed again (session.ts)
//   gateStartZone()    where a new run's unit is set down (null: the lobby, the usual way in)
//   gatePortal(to)     a portal used: the tuned destination once per run when the cable is in (game.ts usePortal)
import { bus } from '../core/events';
import { file } from './meridian';
import { hasNode } from './research';
import { allZoneSpecs, zoneSpec } from '../world/worldGraph';

export const MAP_VISITS = 3;
export const HOME_ZONE = 'lobby';

export interface LevelResearch {
  key: string; name: string; depth: number;
  visits: number; needVisits: number;
  /** a unit came home alive from it */
  safe: boolean;
  done: boolean;
}

/** the levels the gate can show (not the opening's rooms, not generated families) */
function levelSpecs() { return allZoneSpecs().filter((z) => !z.key.startsWith('intro') && !z.key.startsWith('__')); }

export function levelResearch(key: string): LevelResearch {
  const spec = zoneSpec(key), f = file(), visits = f.places?.[key] ?? 0, safe = !!f.safe?.includes(key);
  return { key, name: spec?.name ?? key, depth: spec?.depth ?? 0, visits, needVisits: MAP_VISITS, safe, done: key === HOME_ZONE || safe || visits >= MAP_VISITS };
}

/** every level on the drum, home first, then by depth */
export function gateLevels(): LevelResearch[] {
  const out = levelSpecs().map((z) => levelResearch(z.key));
  return out.sort((a, b) => (a.key === HOME_ZONE ? -1 : b.key === HOME_ZONE ? 1 : a.depth - b.depth || a.name.localeCompare(b.name)));
}
export const researchedLevels = () => gateLevels().filter((l) => l.done && l.key !== HOME_ZONE);

// ---------------------------------------------------------------- the setting
const KEY = 'lp.gate.v1';
interface St { v: 1; dest: string | null; portals: boolean; at: number }
let st: St | null = null;
let portalUsed = false;
function load(): St {
  if (st) return st;
  let raw: Partial<St> | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  st = { v: 1, dest: typeof raw?.dest === 'string' ? raw.dest : null, portals: !!raw?.portals, at: Number(raw?.at) || 0 };
  return st;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch { /* storage blocked */ } }
export function gateState(): Readonly<St> { return load(); }
/** set the gate: a destination (only an open level; null or the lobby = home) and the portal cable */
export function tuneGate(dest: string | null, portals = load().portals): boolean {
  const s = load();
  if (dest && dest !== HOME_ZONE && !levelResearch(dest).done) return false;
  s.dest = dest && dest !== HOME_ZONE ? dest : null;
  s.portals = portals;
  s.at = Date.now();
  save();
  bus.emit('gateTuned', { dest: s.dest, portals: s.portals });
  return true;
}
export function clearGate() { tuneGate(null, false); }
/** the destination still holds (a level can fall back below the bar only if the file is reset) */
function liveDest(): string | null { const d = load().dest; return d && hasNode('gate_room') && zoneSpec(d) && levelResearch(d).done ? d : null; }
export function gateRunStart() { portalUsed = false; }
export function gateStartZone(): string | null { return liveDest(); }
export function gatePortal(to: string): string | null {
  const s = load(), d = liveDest();
  if (!s.portals || !d || portalUsed || to === d || to === '__ending__') return null;
  portalUsed = true;
  bus.emit('gatePortal', d);
  return d;
}
