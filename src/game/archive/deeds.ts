// THE FIELD'S DEEDS (round 40): the one place that turns the game's own events into quest progress (./state.ts deed()).
// Contracts, requirement quests and trades' jobs were three lists; they are the Archive's quest cells now, and this is
// what counts for all of them. Only the local unit's work counts. deedTick() is polled from the scan system's frame
// (src/scan/scan.ts): a slipped Stalker, a night lived through, a powered camp.
import { bus } from '../../core/events';
import { G } from '../G';
import { itemDef, hasItemDef } from '../../items/item';
import { itemValue } from '../debt/values';
import { learnedRules } from '../../creatures/rules';
import { objDef } from '../../world/objects';
import type { Item } from '../../items/item';
import { deed, lifeLost } from './state';
import type { Deed } from './cells';
import '../economy/homecoming';

const valuable = (k: string) => { try { return hasItemDef(k) && (itemDef(k).tags || []).includes('valuable'); } catch { return false; } };
/** the local unit, by the player object, its id, or nothing said (solo events) */
const mine = (p: unknown) => !!G?.local && (!p || p === G.local || (p as { id?: string }).id === G.local.id || p === G.local.id);

// ---------------------------------------------------------------- money and hauling
bus.on('deposited', (e: { by?: string; keys?: string[]; items?: Item[]; credit?: number }) => {
  if (!e.by || !mine(e.by)) return;
  const keys = e.keys ?? [];
  deed('press', keys.length);
  if (G.local?.zoneKey === 'hotel') deed('checkout', Math.round(e.credit ?? 0));
  const n = keys.filter(valuable).length;
  if (n) { deed('sell', n); deed('cash', Math.round(e.credit ?? 0)); }
});
/** valuables carried home alive are sold there (src/game/economy/homecoming.ts) */
bus.on('soldHome', (e: { n: number; cash: number }) => { deed('sell', e.n); deed('cash', e.cash); });
bus.on('runEnded', () => { if (G?.local && !G.local.body?.dead) deed('home'); });
bus.on('bodyRecovered', (e: { by?: string }) => { if (mine(e?.by)) deed('recover'); });

// ---------------------------------------------------------------- the inhabitants
bus.on('photographed', (e: { species: string; cell: string; risky: boolean }) => {
  deed('photo');
  deed('album', 1, 'p:' + e.cell);
  if (e.risky) deed('risky');
});
const eggs = new Set<string>();
bus.on('scanEntry', (e: { kind: string; key: string; ref?: { id?: string } }) => {
  if (!G?.local || e.kind !== 'creature') return;
  deed('scan', 1, 's:' + e.key);
  if (e.key !== 'worm_egg') return;
  const id = e.ref?.id ?? String(Math.random());
  if (!eggs.has(id)) { eggs.add(id); deed('eggs'); }
});
bus.on('scanLock', (e: { end: string }) => { if (e?.end === 'clean' && G?.local) deed('lock'); });
bus.on('sampleTaken', (e: { p?: unknown; src?: string; kind?: string }) => { if (mine(e?.p)) deed('sample', 1, (e.src ?? '') + ':' + (e.kind ?? '')); });
bus.on('feedSighted', (e: { id?: string; key?: string }) => { if (G?.local) deed('cams', 1, e?.key ?? e?.id ?? ''); });
bus.on('creatureKilled', (c: { sp?: { threat?: number } }, killer: unknown) => { if (killer && mine(killer) && (c?.sp?.threat ?? 1) >= 1) deed('kill'); });
bus.on('tamed', (p: unknown) => { if (mine(p)) deed('tame'); });
bus.on('thrallMade', (r: { owner?: string; id?: string }) => { if (mine(r?.owner)) deed('thrall', 1, 't:' + (r?.id ?? '')); });
// a rule learned; the ones this profile knew from before count too (the poll below)
bus.on('ruleLearned', (e: { key: string }) => { if (G?.local) deed('rules', 1, 'r:' + e.key); });

// ---------------------------------------------------------------- hands' work
bus.on('stitched', (e: { by?: string; clean?: boolean }) => { if (mine(e?.by) && e.clean) deed('stitch'); });
bus.on('lockPicked', (e: { by?: string }) => { if (mine(e?.by)) deed('pick'); });
bus.on('crafted', (p: unknown) => { if (mine(p)) deed('craft'); });
bus.on('handCrafted', (p: unknown) => { if (mine(p)) deed('craft'); });
bus.on('dishPlated', (p: unknown, _dish?: unknown, q?: number) => { if (mine(p)) { deed('cook'); if ((q ?? 0) >= 0.92) deed('perfect'); } });
bus.on('cropHarvested', (p: unknown) => { if (mine(p)) deed('harvest'); });
bus.on('spoolWound', () => deed('spool'));
bus.on('printed', (e: { keys?: string[] }) => deed('print', Math.max(1, e?.keys?.length ?? 1)));
bus.on('bldWelded', (_z: unknown, pc: { obj?: string; key?: string } | null, _o: unknown, by: string | null) => { if (by && mine(by) && pc?.obj && objDef(pc.obj)?.sleep) deed('bed'); });
bus.on('campBedSet', () => deed('bed'));

// ---------------------------------------------------------------- the story's own marks (mission flags: one per world)
const MARKS: Record<string, [Deed, string]> = {
  'craft:crude_axe': ['axe', 'axe'], 'bld#camp:probed': ['probe', 'probe'], pumps_on: ['pumps', 'pumps'], 'vx:checkmate': ['mate', 'mate'], escaped: ['noclip', 'noclip'], 'visit:moon': ['moon', 'moon'],
  'read:journal_camp': ['team', 'j:camp'], 'read:journal_survey_2': ['team', 'j:2'], 'read:journal_survey_3': ['team', 'j:3'], 'read:journal_survey_4': ['team', 'j:4'],
};
bus.on('flag', (k: string, on: boolean) => { const m = MARKS[k]; if (m && on && G?.local) deed(m[0], 1, m[1]); });

// ---------------------------------------------------------------- places
bus.on('enterZone', (z: { key?: string }, p: unknown) => {
  const k = z?.key ?? '';
  if (!mine(p) || !k || k.startsWith('intro')) return;
  if (k !== 'lobby') deed('map', 1, 'z:' + k);
  if (k === 'deepend' || k === 'deep') deed('dive');
});
bus.on('holeJump', (p: unknown) => { if (mine(p)) deed('fall'); });
bus.on('inventoryChanged', (p: { allItems?: () => { key: string; uid?: number }[] }) => {
  if (!p || p !== (G?.local as unknown) || !p.allItems) return;
  for (const it of p.allItems()) if (it.key === 'meridian_tag') deed('retrieve', 1, 'tag:' + (it.uid ?? 0));
});
bus.on('hotelErrand', (e: { id?: string }) => { if (G?.local) deed('errand', 1, e?.id ?? ''); });
bus.on('hotelNight', () => { if (G?.local) deed('stay'); });
// a rite kept (each kind at each place once), an inhabitant obeyed to its face (each kind once a visit)
bus.on('kisaragiRite', (e: { kind?: string; ok?: boolean; at?: string; n?: number }) => {
  if (!G?.local || !e?.ok) return;
  if (/^(offering|lantern|salt|ema|shrine)$/.test(e.kind ?? '')) deed('rite', 1, e.kind + ':' + (e.at ?? ''));
  else deed('obey', 1, e.kind + ':' + (e.n ?? 0));
});

// ---------------------------------------------------------------- the unit itself
bus.on('nightSurvived', () => { deed('nights'); deed('lifeNights'); });
bus.on('struggle', (e: { win: boolean; cid: string | null }) => { if (e.win) deed('grip'); if (e.cid && enc.has(e.cid)) enc.get(e.cid)!.caught = true; });
bus.on('death', (p: unknown) => { if (p && p === G?.local) lifeLost(); });

// a Stalker encounter: it has the unit (awareness >= 1) and later loses it (or dies, or the unit leaves) without ever
// laying a hand on it. It must have lasted a few seconds.
interface Enc { t0: number; caught: boolean; calm: number }
const enc = new Map<string, Enc>();
bus.on('playerHit', (p: { x: number; z: number }) => {
  if (!p || p !== (G.local as unknown)) return;
  for (const [id, e] of enc) { const c = G.creatures?.creatures?.get?.(id); if (!c || Math.hypot(c.x - p.x, c.z - p.z) < 3.5) e.caught = true; }
});
bus.on('downed', () => { for (const e of enc.values()) e.caught = true; });
bus.on('travelEnd', () => { for (const [id, e] of enc) close(id, e); });
function close(id: string, e: Enc) {
  enc.delete(id);
  const p = G.local;
  if (!e.caught && p && !p.body?.dead && !p.body?.downed && G.time - e.t0 >= 6) deed('uncaught');
}

/** a running generator with camp pieces standing round it */
function poweredCamp(): boolean {
  const z = G.zone as unknown as { objects?: Map<number, { key: string; x: number; y: number; state?: Record<string, number | boolean> }> }, p = G.local;
  if (!z?.objects || !p) return false;
  const gens: { x: number; y: number }[] = [], built: { x: number; y: number }[] = [];
  for (const o of z.objects.values()) {
    if (o.state?.built) built.push(o);
    if (o.state?.on && Number(o.state.fuel ?? 0) > 0 && objDef(o.key)?.tags?.includes('generator')) gens.push(o);
  }
  return gens.some((g) => built.filter((b) => b !== g && Math.hypot(b.x - g.x, b.y - g.y) <= 10).length >= 3);
}

let pollT = 0, campT = 0, nightSeen = false, rulesIn = false;
export function deedTick(dt: number) {
  pollT -= dt; campT -= dt;
  const p = G.local;
  if (!p || p.body?.dead) return;
  if (pollT <= 0) {
    pollT = 0.5;
    const seen = new Set<string>();
    for (const c of G.creatures?.list?.() || []) {
      if (c.sp?.key !== 'stalker' || c.zoneKey !== p.zoneKey) continue;
      seen.add(c.id);
      const a = c.awareness?.get?.(p.id) ?? 0;
      let e = enc.get(c.id);
      if (!e && !c.dead && a >= 1) { e = { t0: G.time, caught: false, calm: 0 }; enc.set(c.id, e); }
      if (!e) continue;
      if (c.dead) { close(c.id, e); continue; }
      e.calm = a < 0.25 ? e.calm + 0.5 : 0;
      if (e.calm >= 3) close(c.id, e);
    }
    for (const [id, e] of enc) if (!seen.has(id)) close(id, e);
  }
  // a night survived: the clock went through the small hours and out the other side with the unit standing
  const hod = (G as unknown as { clock?: { hourOfDay: number } }).clock?.hourOfDay;
  if (hod !== undefined) { if (hod >= 22 || hod < 4) nightSeen = true; else if (nightSeen && hod >= 6 && hod < 10) { nightSeen = false; bus.emit('nightSurvived'); } }
  if (!rulesIn) { rulesIn = true; for (const k of learnedRules()) deed('rules', 1, 'r:' + k); }
  if (campT <= 0) { campT = 3; if (poweredCamp()) deed('camp', 1, 'camp'); }
}
/** what the valuables in a pack are worth (the way home and the report read it) */
export const isValuableKey = valuable;
export const worth = (items: Item[]): number => items.reduce((s, it) => s + (valuable(it.key) ? itemValue(it) : 0), 0);
