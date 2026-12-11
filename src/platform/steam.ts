// Steam achievements, earned from game events on the bus. Every unlock is recorded locally first
// (localStorage 'noclip.steamach', mirrored to the save folder on desktop) and then sent to Steam
// through the desktop wrapper (steamworks.js) when Steam is running. Unlocks made offline, in a browser
// build or before Steam was up are sent again at the next start (steamSync), so nothing is lost.
// Without Steam the band shows the unlock as a commendation line, the same as the Meridian commendations.
// Round 34: 137 achievements across every system (src/platform/achievementDefs.ts); the counts behind the
// "do it N times" ones are kept here too ('noclip.steamach.n'); rich presence follows the unit's level and the
// Steam join requests are wired (src/net/lobby.ts).
import { bus } from '../core/events';
import { G } from '../game/G';
import { STEAM_ACHIEVEMENTS, type SteamAchDef } from './achievementDefs';
import { steamAchieve, steamStatus, steamSync, steamPresence, type SteamStatus } from './desktop';

const KEY = 'noclip.steamach', NKEY = 'noclip.steamach.n';
const DEF = new Map(STEAM_ACHIEVEMENTS.map((a) => [a.api, a]));
/** Meridian commendations (src/game/achievements.ts) that are also Steam achievements */
const FROM_COMMENDATION: Record<string, string> = {
  custody: 'ACH_CUSTODY', peer_review: 'ACH_CODEX', noise: 'ACH_NOISE', hr_compliant: 'ACH_HR',
  probation: 'ACH_PROBATION', sole: 'ACH_SOLE', do_not_tap: 'ACH_DO_NOT_TAP', compound: 'ACH_COMPOUND', loyalty: 'ACH_LOYALTY',
  humbled: 'ACH_HUMBLED', flattened: 'ACH_FLATTENED', terminated: 'ACH_TERMINATED', hydration: 'ACH_HYDRATION', fasting: 'ACH_FASTING',
  quiet_quit: 'ACH_QUIET_QUIT', wage_slave: 'ACH_WAGE_SLAVE', open_floor: 'ACH_OPEN_FLOOR', shock: 'ACH_SHOCK', fieldwork: 'ACH_FIELDWORK',
  tenure: 'ACH_TENURE', unethical: 'ACH_UNETHICAL', butterfingers: 'ACH_BUTTERFINGERS', cold_storage: 'ACH_COLD_STORAGE',
  steady_hands: 'ACH_STEADY_HANDS', field_kit: 'ACH_FIELD_KIT', repeat: 'ACH_REPEAT', frequent: 'ACH_FREQUENT', grant: 'ACH_GRANT', fire_drill: 'ACH_FIRE_DRILL',
};
const STATION_ACH: Record<string, string> = { archive: 'ACH_LAB_ARCHIVE', lattice: 'ACH_LAB_LATTICE', fridge: 'ACH_LAB_FRIDGE', talent: 'ACH_LAB_TALENT', clone: 'ACH_LAB_CLONE' };

function load(): Record<string, number> { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
function store(o: Record<string, number>) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* storage blocked */ } }
export function steamUnlocked(api: string): boolean { return !!load()[api]; }
export function steamAchList(): (SteamAchDef & { at: number })[] { const o = load(); return STEAM_ACHIEVEMENTS.map((a) => ({ ...a, at: o[a.api] || 0 })); }
export function steamEarnedCount(): number { const o = load(); return STEAM_ACHIEVEMENTS.filter((a) => o[a.api]).length; }

// ---------------------------------------------------------------- counts (the N-times ones)
type Counts = Record<string, number | string[]>;
let counts: Counts | null = null;
function cnt(): Counts { if (!counts) { try { counts = JSON.parse(localStorage.getItem(NKEY) || '{}') || {}; } catch { counts = {}; } } return counts!; }
function bumpN(k: string, n = 1): number { const c = cnt(); const v = (Number(c[k]) || 0) + n; c[k] = v; try { localStorage.setItem(NKEY, JSON.stringify(c)); } catch { /* storage blocked */ } return v; }
function addTo(k: string, v: string): number { const c = cnt(); const l = Array.isArray(c[k]) ? (c[k] as string[]) : []; if (!l.includes(v)) { l.push(v); c[k] = l; try { localStorage.setItem(NKEY, JSON.stringify(c)); } catch { /* storage blocked */ } } return l.length; }
/** at n, at m: the first and the bigger one of a pair */
const tiers = (v: number, pairs: [number, string][]) => { for (const [n, api] of pairs) if (v >= n) unlockSteam(api); };

let status: SteamStatus = { on: false, appId: 0 };
export function steamOn() { return status.on; }

/** unlock (once): local record, then Steam; quiet = no band line (the commendation already showed one) */
export function unlockSteam(api: string, quiet = false): boolean {
  const a = DEF.get(api);
  if (!a) return false;
  const o = load();
  if (o[api]) return false;
  o[api] = Date.now();
  store(o);
  void steamAchieve(api);
  bus.emit('steamAchievement', a);
  if (!quiet && !status.on) {
    void import('../game/achievements').then((m) => m.toast({ name: a.name }, 'ACHIEVEMENT')).catch(() => undefined);
  }
  if (api !== 'ACH_EMPLOYEE' && STEAM_ACHIEVEMENTS.filter((d) => o[d.api] && d.api !== 'ACH_EMPLOYEE').length >= 100) unlockSteam('ACH_EMPLOYEE');
  return true;
}

const isLocal = (x: unknown): boolean => {
  const L = G?.local as { id?: string } | undefined;
  if (!L) return false;
  if (x == null) return !G?.net; // solo events without an owner
  if (x === L) return true;
  if (typeof x === 'string') return x === L.id;
  return (x as { id?: string }).id === L.id;
};

async function censusDone(): Promise<boolean> {
  const [{ catalogue }, { isUnlocked }] = await Promise.all([import('../game/meridian'), import('../game/profile')]);
  const all = catalogue();
  return all.length > 0 && all.every((s: { key: string }) => isUnlocked('scan:creature:' + s.key));
}
async function labCheck(quiet = false) {
  const S = await import('../ui/menus/lab/stations');
  let any = false, every = true;
  for (const s of S.STATIONS) {
    const b = S.built(s.key);
    any ||= b; every &&= b;
    if (b && STATION_ACH[s.key]) unlockSteam(STATION_ACH[s.key], quiet);
  }
  if (any) unlockSteam('ACH_LAB_FIRST', quiet);
  if (S.built('filament' as never) && S.built('printer' as never)) unlockSteam('ACH_LAB_PRINTER', quiet);
  if (every) unlockSteam('ACH_LAB_ALL', quiet);
}
/** the facility: rooms open, the gate's levels (also at boot, for what was done before round 34) */
async function facilityCheck(quiet = false) {
  const L = await import('../game/labUnlocks');
  if (L.unlockAll()) return;
  const n = L.openRooms().length;
  if (n >= 5) unlockSteam('ACH_ROOMS_5', quiet);
  if (L.FAC.every((f) => L.facOpen(f.key))) unlockSteam('ACH_ROOMS_ALL', quiet);
  if (L.facOpen('gate')) unlockSteam('ACH_GATE_OPEN', quiet);
}
async function levelCheck(quiet = false) {
  const { researchedLevels } = await import('../game/gate');
  const n = researchedLevels().length;
  tiers(n, [[1, 'ACH_GATE_LEVEL'], [5, 'ACH_GATE_FIVE']]);
  void quiet;
}
async function scanCount() {
  const { unlockedIds } = await import('../game/profile');
  tiers(unlockedIds('scan:creature:').length, [[10, 'ACH_SCAN_10'], [25, 'ACH_SCAN_25']]);
}
async function zoneCheck(key: string) {
  if (!key || key.startsWith('intro')) return;
  tiers(addTo('levels', key), [[5, 'ACH_LEVELS_5'], [15, 'ACH_LEVELS_15']]);
  const { zoneSpec } = await import('../world/worldGraph');
  const sp = zoneSpec(key);
  if ((sp?.depth ?? 0) >= 5) unlockSteam('ACH_DEPTH');
  if (status.on) void steamPresence({ status: sp?.name ? `In ${sp.name}` : 'In the backrooms', steam_display: '#Status' });
}
const later = (p: Promise<unknown>) => { void p.catch(() => undefined); };

let wired = false;
/** listen for the events (once per page; called at boot) */
export function wireSteam() {
  if (wired) return;
  wired = true;
  const on = (ev: string, fn: (...a: any[]) => void) => bus.on(ev, fn);
  // ---- the first steps
  on('enterZone', (z: { key?: string } | undefined, p: unknown) => { if (p && isLocal(p)) { unlockSteam('ACH_FIRST_LINK'); later(zoneCheck(String(z?.key ?? ''))); } });
  on('questComplete', (k: string) => { if (k === 'first_signal') unlockSteam('ACH_DEAD_AIR'); });
  const crafted = (p: unknown) => { if (!isLocal(p)) return; unlockSteam('ACH_FIRST_CRAFT'); tiers(bumpN('craft'), [[50, 'ACH_CRAFT_50']]); };
  on('crafted', crafted); on('handCrafted', crafted);
  on('scanEntry', (e: { kind?: string }) => {
    if (e?.kind !== 'creature') return;
    unlockSteam('ACH_FIRST_SCAN');
    later(censusDone().then((ok) => { if (ok) unlockSteam('ACH_CENSUS'); }));
    later(scanCount()); later(levelCheck());
  });
  on('death', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_UNIT_LOST'); });
  on('cloneRevived', (p: unknown) => { if (!p || isLocal(p)) unlockSteam('ACH_CLONE_REVIVE'); });
  on('labBuilt', () => later(labCheck()));
  on('researchUnlocked', (k: string) => {
    unlockSteam('ACH_RESEARCH');
    tiers(bumpN('nodes'), [[10, 'ACH_NODES_10'], [50, 'ACH_NODES_50']]);
    const key = String(k);
    if (key === 'ft_van') unlockSteam('ACH_VAN');
    if (key === 'fz_hall') unlockSteam('ACH_MUSEUM');
    if (key === 'fz_encl') unlockSteam('ACH_ZOO');
    if (/^f[dc]_/.test(key)) unlockSteam('ACH_DECOR');
  });
  on('bldWelded', (_z: unknown, _pc: unknown, _o: unknown, by: unknown) => { if (isLocal(by)) { unlockSteam('ACH_BUILD'); tiers(bumpN('weld'), [[25, 'ACH_BUILD_25']]); } });
  on('bldUpgraded', (_z: unknown, _pc: unknown, by: unknown) => { if (isLocal(by)) unlockSteam('ACH_UPGRADE'); });
  on('cropHarvested', (p: unknown) => { if (isLocal(p)) { unlockSteam('ACH_HARVEST'); tiers(bumpN('harvest'), [[25, 'ACH_HARVEST_25']]); } });
  on('dishPlated', (p: unknown) => { if (isLocal(p)) { unlockSteam('ACH_COOK'); tiers(bumpN('dish'), [[10, 'ACH_COOK_10']]); } });
  on('tamed', (p: unknown) => { if (isLocal(p)) { unlockSteam('ACH_TAME'); tiers(bumpN('tame'), [[5, 'ACH_TAME_5']]); } });
  on('stitched', (e: { by?: string }) => { if (isLocal(e?.by ?? null)) unlockSteam('ACH_SURGEON'); });
  on('pressJackpot', (e: { by?: string }) => { if (isLocal(e?.by ?? null)) unlockSteam('ACH_JACKPOT'); });
  on('debtChanged', (s: { cleared?: boolean }) => { if (s?.cleared && G?.local) unlockSteam('ACH_PAID'); });
  on('runEnded', () => unlockSteam('ACH_WAY_OUT'));
  on('facilityFound', () => unlockSteam('ACH_FACILITY'));
  on('achievement', (a: { key?: string }) => { const s = a?.key && FROM_COMMENDATION[a.key]; if (s) unlockSteam(s, true); });
  // ---- inhabitants
  on('creatureKilled', (_c: unknown, killer: unknown) => { if (killer && isLocal(killer)) tiers(bumpN('kills'), [[1, 'ACH_KILL_1'], [50, 'ACH_KILL_50']]); });
  on('executionStart', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_EXECUTE'); });
  on('corpseButchered', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_BUTCHER'); });
  on('brainRipped', () => { if (G?.local) unlockSteam('ACH_BRAIN'); });
  on('bred', () => unlockSteam('ACH_BREED'));
  on('thrallMade', () => unlockSteam('ACH_THRALL'));
  on('ruleLearned', () => tiers(bumpN('rules'), [[1, 'ACH_RULE'], [10, 'ACH_RULES_10']]));
  on('feedSighted', () => unlockSteam('ACH_FEED'));
  on('tribeRecruited', (_c: unknown, by: unknown) => { if (isLocal(by)) unlockSteam('ACH_RECRUIT'); });
  on('tribeTrade', () => unlockSteam('ACH_TRADE'));
  // ---- the unit
  on('limbLost', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_LIMB'); });
  on('cyberChanged', (p: unknown, l: unknown) => { if (isLocal(p) && l && (Array.isArray(l) ? l.length : Object.values(l as object).some(Boolean))) unlockSteam('ACH_CYBER'); });
  on('cauterized', (t: unknown) => { if (!t || isLocal(t)) unlockSteam('ACH_CAUTERIZE'); });
  on('panicAttack', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_PANIC'); });
  on('sleepEnd', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_SLEEP'); });
  on('nightSurvived', () => { if (G?.local) tiers(bumpN('nights'), [[1, 'ACH_NIGHT_1'], [10, 'ACH_NIGHT_10']]); });
  on('skillUp', (p: unknown) => { if (isLocal(p)) tiers(bumpN('skills'), [[1, 'ACH_SKILL'], [10, 'ACH_SKILL_10']]); });
  on('whistle', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_WHISTLE'); });
  on('holeJump', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_HOLE'); });
  on('lockPicked', (e: { by?: string; perfect?: boolean }) => { if (!isLocal(e?.by ?? null)) return; unlockSteam('ACH_LOCKPICK'); if (e.perfect) unlockSteam('ACH_LOCK_PERFECT'); });
  on('wallBroken', (_z: unknown, _x: unknown, _y: unknown, _s: unknown, by: unknown) => { if (by && isLocal(by)) unlockSteam('ACH_WALL'); });
  on('objBroken', (_z: unknown, _o: unknown, by: unknown) => { if (by && isLocal(by)) tiers(bumpN('smash'), [[50, 'ACH_SMASH_50']]); });
  // ---- the levels
  on('loreRead', (p: unknown) => { if (isLocal(p)) tiers(bumpN('lore'), [[1, 'ACH_LORE'], [25, 'ACH_LORE_25']]); });
  on('anomalyLogged', () => unlockSteam('ACH_ANOMALY'));
  on('transportCalled', () => { if (G?.local) unlockSteam('ACH_TRANSPORT'); });
  // ---- the press and the money
  on('pressPulled', (e: { by?: string }) => { if (isLocal(e?.by ?? null)) tiers(bumpN('press'), [[1, 'ACH_PRESS'], [50, 'ACH_PRESS_50']]); });
  on('money', (e: { cur?: string; n?: number }) => { if (e?.cur === 'dollars' && (e.n ?? 0) > 0) tiers(bumpN('dollars', Math.round(e.n!)), [[1000, 'ACH_DOLLARS_1K'], [10000, 'ACH_DOLLARS_10K']]); });
  on('freighted', (e: { n?: number; by?: string }) => { if (isLocal(e?.by || null)) tiers(bumpN('freight', Math.max(1, e?.n ?? 1)), [[1, 'ACH_FREIGHT'], [25, 'ACH_FREIGHT_25']]); });
  // ---- the facility
  on('facOpened', () => later(facilityCheck()));
  on('contract', (e: { key?: string; achieved?: boolean }) => {
    if (!e?.achieved) return;
    unlockSteam('ACH_CONTRACT');
    if (/_hard$/.test(e.key ?? '')) unlockSteam('ACH_CONTRACT_HARD');
    later(import('../game/contracts').then((C) => { if (C.currentTier() >= 5) unlockSteam('ACH_TIER_5'); }));
  });
  on('printed', () => unlockSteam('ACH_PRINT'));
  // ---- crafting
  on('recipeDiscovered', () => unlockSteam('ACH_RECIPE'));
  on('blueprintLearned', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_BLUEPRINT'); });
  on('disassembled', (p: unknown) => { if (isLocal(p)) unlockSteam('ACH_DISASSEMBLE'); });
  // ---- the Halcyon
  on('houseCheckIn', () => unlockSteam('ACH_HOTEL_CHECKIN'));
  on('hotelNight', (e: { n?: number }) => { unlockSteam('ACH_HOTEL_NIGHT'); if ((e?.n ?? 0) >= 5) unlockSteam('ACH_HOTEL_NIGHTS'); });
  on('hotelErrand', (e: { by?: string }) => { if (isLocal(e?.by ?? null)) unlockSteam('ACH_HOTEL_ERRAND'); });
  on('houseEaten', () => { if (G?.local) unlockSteam('ACH_HOTEL_EATEN'); });
  // ---- the gate and the other teams (src/game/gate.ts, src/net/lobby.ts, the gate room)
  on('gateTuned', (e: { dest?: string | null }) => { if (e?.dest) unlockSteam('ACH_GATE_TUNE'); });
  on('gatePortal', () => unlockSteam('ACH_GATE_PORTAL'));
  on('codexComplete', () => later(levelCheck()));
  on('placeFiled', () => later(levelCheck()));
  on('sampleBanked', () => later(levelCheck()));
  on('mpHosted', () => unlockSteam('ACH_HOST'));
  on('mpJoined', () => unlockSteam('ACH_JOIN'));
  on('mpPeers', (n: number) => { if (n >= 4) unlockSteam('ACH_CREW'); });
  on('mpGave', () => unlockSteam('ACH_GIVE'));
  on('mpInvite', () => unlockSteam('ACH_INVITE'));
  on('trophyCabinet', () => unlockSteam('ACH_TROPHY'));
  // ---- the secrets
  on('flag', (k: string, v: boolean) => { if (v === false) return; if (k === 'escaped') unlockSteam('ACH_ESCAPE'); if (k === 'band:removed') unlockSteam('ACH_FREE_AGENT'); });
}

/** boot: wire the events, find Steam, carry over what was earned before (commendations, lab), resend offline unlocks */
export async function startSteam() {
  wireSteam();
  status = await steamStatus();
  try {
    const { file } = await import('../game/meridian');
    for (const [k, api] of Object.entries(FROM_COMMENDATION)) if (file().ach?.[k]) unlockSteam(api, true);
  } catch { /* no file yet */ }
  try { await labCheck(true); } catch { /* lab not loaded */ }
  try { await facilityCheck(true); await levelCheck(true); await scanCount(); } catch { /* not loaded */ }
  if (status.on) {
    const have = Object.keys(load()).filter((k) => DEF.has(k));
    if (have.length) await steamSync(have);
    void steamPresence({ status: 'At the Meridian Institute', steam_display: '#Status' });
    void import('../net/lobby').then((m) => m.wireInvites()).catch(() => undefined);
  }
}
