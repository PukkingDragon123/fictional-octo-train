// THE GATE (round 34): the gate room's machines retune the facility's exit door (and, with the portal cable
// patched in, the first portal a unit walks through in a run) to a destination level. Only a level the
// Institute has FULLY RESEARCHED can be dialled, and the bar is hard on purpose:
//   map      the level walked into MAP_VISITS times (the survey: file().places)
//   scans    every inhabitant that lives there scanned            (profile 'scan:creature:<key>')
//   samples  every one of them sampled at least once              (file().sampled)
//   lore     every one of them researched to 100% in the codex    (file().done)
// A level nothing lives in needs the survey walked BARE_VISITS times instead. The lobby is home: always open.
//   levelResearch(key) / gateLevels()   the drum's faces: each level with its four counts, and whether it is open
//   gateState() / tuneGate(dest, portals) / clearGate()   what the gate is set to (kept on this browser)
//   gateRunStart()     a run starts: the portal tune is armed again (session.ts)
//   gateStartZone()    where a new run's unit is set down (null: the lobby, the usual way in)
//   gatePortal(to)     a portal used: the tuned destination once per run when the cable is in (game.ts usePortal)
import { bus } from '../core/events';
import { file, catalogue } from './meridian';
import { isUnlocked } from './profile';
import { allZoneSpecs, zoneSpec } from '../world/worldGraph';

export const MAP_VISITS = 3, BARE_VISITS = 5;
export const HOME_ZONE = 'lobby';

export interface LevelResearch {
  key: string; name: string; depth: number;
  visits: number; needVisits: number;
  /** inhabitants that live there (the codex's catalogue) and how many are scanned, sampled and fully researched */
  n: number; scanned: number; sampled: number; lore: number;
  /** 0..1 over the four counts */
  pct: number;
  done: boolean;
}

/** the levels the gate can show (not the opening's rooms, not generated families) */
function levelSpecs() { return allZoneSpecs().filter((z) => !z.key.startsWith('intro') && !z.key.startsWith('__')); }

let spCache: { at: number; by: Map<string, string[]> } | null = null;
/** the inhabitants of each level (species keys), from their spawn tables */
function residents(): Map<string, string[]> {
  if (spCache && performance.now() - spCache.at < 5000) return spCache.by;
  const by = new Map<string, string[]>();
  for (const s of catalogue() as { key: string; zones?: string[] }[]) for (const z of s.zones ?? []) { const l = by.get(z) ?? []; if (!l.includes(s.key)) l.push(s.key); by.set(z, l); }
  spCache = { at: performance.now(), by };
  return by;
}

export function levelResearch(key: string): LevelResearch {
  const spec = zoneSpec(key);
  const f = file();
  const sp = residents().get(key) ?? [];
  const visits = f.places?.[key] ?? 0;
  const needVisits = sp.length ? MAP_VISITS : BARE_VISITS;
  const scanned = sp.filter((k) => isUnlocked('scan:creature:' + k)).length;
  const sampled = sp.filter((k) => (f.sampled?.[k] ?? 0) > 0).length;
  const lore = sp.filter((k) => f.done?.includes(k)).length;
  const parts = [Math.min(1, visits / needVisits)];
  if (sp.length) parts.push(scanned / sp.length, sampled / sp.length, lore / sp.length);
  const pct = parts.reduce((a, b) => a + b, 0) / parts.length;
  const home = key === HOME_ZONE;
  return { key, name: spec?.name ?? key, depth: spec?.depth ?? 0, visits, needVisits, n: sp.length, scanned, sampled, lore, pct: home ? 1 : pct, done: home || pct >= 0.999 };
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
/** set the gate: a destination (only a fully researched level; null or the lobby = home) and the portal cable */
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
function liveDest(): string | null { const d = load().dest; return d && zoneSpec(d) && levelResearch(d).done ? d : null; }
export function gateRunStart() { portalUsed = false; }
export function gateStartZone(): string | null { return liveDest(); }
export function gatePortal(to: string): string | null {
  const s = load(), d = liveDest();
  if (!s.portals || !d || portalUsed || to === d || to === '__ending__') return null;
  portalUsed = true;
  bus.emit('gatePortal', d);
  return d;
}
