// KISARAGI (round 37): the old country street at the end of the last train keeps its own hour and its
// inhabitants keep their own rules (the map: src/world/gen/z_kisaragi.ts; the people:
// src/creatures/species/yk_hito.ts, yk_kappa.ts, yk_tsukumo.ts).
//   the hour     always ōmagatoki, the hour the light goes: twilight (240 s, a low western sun) -> dusk
//                (120 s; the fox wedding walks in a sunshower) -> dark (180 s; the lantern posts go out one by
//                one, the woman in the mask stands under a lamp, geta follow units on the road) -> twilight
//   the rules    I    bow to the kappa when it bows to you (the bow emote, facing it; yk_kappa.ts)
//                II   a wall across the lane that was not there: tap its foot with a stick (the nurikabe)
//                III  rain out of a clear sky: do not watch the wedding (indoors, crouched, head bowed, turned
//                     away, or behind a fox mask of your own)
//                IV   geta behind you after dark: stand aside, stand still, let it go ahead (betobeto-san)
//                V    never stop under the old camphor by the station (tsurube-otoshi)
//                VI   the woman in the mask is neither pretty nor ugly (kuchisake-onna; or the amber candy)
//                VII  after dark keep to the light: relight the lanterns, carry a flame (chōchin-obake)
//                A first offence is a warning, the second is meant. Automation is never punished (strict()).
//   the rites    offerings (five-yen coins in the box, a cucumber to the kappa, fried tofu to the foxes,
//                incense at the house altar: each a ward), the shrine prayer, the ema board's rules on the
//                strip, omikuji, relighting a lantern post, a salt circle poured on the ground (a ring nothing
//                can lay a hand on you through, three times)
//   the shop     the dagashi-ya: the gachapon (a coin for a capsule), oden from the pot
// API: ksSay, ksOffend, ksWarded, ksPhase, ksDarkFor, KS_HOOKS (the species fill it), bus 'kisaragiRite'
// { kind, ok, at?, n } (src/game/contracts.ts), bus 'kisaragiRule' { kind, strikes }, 'kisaragiPhase'
// dev: window.__ks (state, phase, wedding, wall, kuchisake, betobeto, drop, give, ff)
import { bus } from '../core/events';
import { G } from './G';
import { op } from './ops';
import { uid } from '../core/rng';
import { stripSay } from './hotelHouse';
import { lineOfSight } from '../world/collision';
import { objDef } from '../world/objects';
import { createItem } from '../items/factory';
import { itemDef, hasItemDef } from '../items/item';
import { queueAt } from '../actions/basic';
import { UseObjectAction } from '../actions/world';
import { targetPos } from './picking';
import type { ChipVoice } from '../social/chipVoice';
import type { Zone, TileObject } from '../world/zone';
import type { Player } from '../entities/player';
import type { Creature } from '../creatures/creature';
import type { MenuOption } from '../ui/ui';

export const KS_ZONE = 'kisaragi';
export type KsPhase = 'twilight' | 'dusk' | 'dark';
const LEN: Record<KsPhase, number> = { twilight: 240, dusk: 120, dark: 180 };
const NEXT: Record<KsPhase, KsPhase> = { twilight: 'dusk', dusk: 'dark', dark: 'twilight' };
/** strikes count for real only for a person playing (automation opts in with ?street) */
const strict = () => { try { return !(navigator as unknown as { webdriver?: boolean }).webdriver || new URLSearchParams(location.search).has('street'); } catch { return true; } };

/** the species register what the street calls on them (no import cycle: the street never imports a species) */
export const KS_HOOKS: {
  tsurubeDrop?: (c: Creature, kind: 'warn' | 'bite', p: Player | null) => void;
  spawnFox?: (zk: string, v: number, x: number, z: number) => Creature | null;
  kappaBowed?: (p: Player) => boolean;
  spawnKappa?: (zk: string, x: number, z: number) => Creature | null;
  spawnThing?: (key: string, zk: string, x: number, z: number, facing?: number) => Creature | null;
} = {};

// ---------------------------------------------------------------- voices (the subtitle strip)
const VOICES: Record<string, ChipVoice> = {
  'THE WOMAN IN THE MASK': { base: 210, wave: 'triangle', duty: 0.5, wobble: 0.4, range: 3, bits: 3, vol: 0.7, grain: 'vg_fstd' } as unknown as ChipVoice,
  'THE KAPPA': { base: 300, wave: 'square', duty: 0.3, wobble: 0.8, range: 6, bits: 2, vol: 0.6, grain: 'vg_quick' } as unknown as ChipVoice,
  'EMA': { base: 160, wave: 'triangle', duty: 0.5, wobble: 0.1, range: 2, bits: 4, vol: 0.5, grain: 'vg_light' } as unknown as ChipVoice,
  'THE FOXES': { base: 240, wave: 'pulse', duty: 0.25, wobble: 0.5, range: 4, bits: 3, vol: 0.6, grain: 'vg_light' } as unknown as ChipVoice,
  YOU: { base: 140, wave: 'triangle', duty: 0.5, wobble: 0.2, range: 3, bits: 4, vol: 0.55, grain: 'vg_mstd' } as unknown as ChipVoice,
};
export function ksSay(c: { x: number; z: number } | null, text: string, who: string) { stripSay(text, who, VOICES[who] ?? VOICES.EMA, c); }
const at = (key: string, x: number, z: number, vol = 1, _rate?: number) => { try { G.audio?.at?.(key, x, z, vol); } catch { /* audio optional */ } };
const flat = (key: string, vol = 1, rate = 1) => { try { G.audio?.flat?.(key, 'sfx', vol, rate); } catch { /* audio optional */ } };
const think = (p: Player, t: string) => bus.emit('think', p, t);

// ---------------------------------------------------------------- state
interface Wedding { ids: string[]; s: number; halt: number; watchT: number; caught: boolean; seen: boolean }
interface Wall { uids: number[]; rect: number[]; far: number; broken: number }
interface St {
  phase: KsPhase; pt: number; strikes: Record<string, number>; wards: Set<string>; visit: number;
  darkT: number; linger: number; underT: number; bowT: number; offT: number; litQ: number;
  wedding: Wedding | null; wall: Wall | null; wallCd: number; beto: number; kuchi: string | null;
  spawned: boolean; enterT: number; prayed: boolean; ladled: number; salt: Record<number, number>;
}
const fresh = (): St => ({ phase: 'twilight', pt: 0, strikes: {}, wards: new Set(), visit: 0, darkT: 0, linger: 0, underT: 0, bowT: -99, offT: 0, litQ: 0, wedding: null, wall: null, wallCd: 20, beto: 40, kuchi: null, spawned: false, enterT: 0, prayed: false, ladled: -99, salt: {} });
let st = fresh();
const zone = (): Zone | undefined => G.zones?.get(KS_ZONE) as Zone | undefined;
const meta = (z: Zone | undefined) => (z?.meta?.kisaragi ?? {}) as {
  tree?: number[]; pond?: { cx: number; cy: number; rx: number; ry: number }; kappaShrine?: number[]; shrine?: number[]; torii?: number[];
  station?: number[]; wedding?: number[][]; nurikabe?: number[][]; lanes?: number[][];
};
const cs = () => G.creatures as unknown as { creatures: Map<string, Creature>; spawn: (k: string, zk: string, x: number, z: number) => Creature | null; remove: (c: Creature) => void };
const netOf = (c: Creature): Record<string, unknown> => { let n = c.mem.net; if (!n || typeof n !== 'object') { n = {}; c.mem.net = n; } c.mem.netMem = n; return n as Record<string, unknown>; };
export const ksPhase = (): KsPhase => st.phase;
export const ksDarkFor = () => st.darkT;
export const ksWarded = (k: string) => st.wards.has(k);
export function ksState() { return { phase: st.phase, t: +st.pt.toFixed(1), left: +(LEN[st.phase] - st.pt).toFixed(1), strikes: { ...st.strikes }, wards: [...st.wards], darkT: +st.darkT.toFixed(1), wedding: st.wedding ? { s: +st.wedding.s.toFixed(1), watchT: +st.wedding.watchT.toFixed(1), n: st.wedding.ids.length } : null, wall: st.wall ? { rect: st.wall.rect, broken: st.wall.broken } : null, kuchi: !!st.kuchi, visit: st.visit }; }
const rite = (kind: string, ok: boolean, extra: Record<string, unknown> = {}) => bus.emit('kisaragiRite', { kind, ok, n: st.visit, ...extra });

/** the unit stands in a closed salt circle */
function inSalt(p: Player, z: Zone): TileObject | null {
  for (const o of z.objectsAt(Math.floor(p.x), Math.floor(p.z))) if (o.key === 'jp_salt_circle') return o;
  return null;
}
/**
 * an inhabitant's rule broken. 'warn' the first time, 'punish' after; 'dry' when the strike does not count (a
 * scripted run, or a salt circle took it). explicit: the unit chose it out loud (an answer), always counts
 */
export function ksOffend(kind: string, c: Creature | null, explicit = false): 'warn' | 'punish' | 'dry' {
  const p = G.local as Player | undefined, z = zone();
  if (!explicit && !strict()) { bus.emit('kisaragiRule', { kind, strikes: st.strikes[kind] ?? 0, dry: true }); return 'dry'; }
  if (p && z && !explicit) {
    const salt = inSalt(p, z);
    if (salt) {
      // the ring takes it; three times and it is broken
      at('sizzle', p.x, p.z, 0.7); at('glass_clink', p.x, p.z, 0.5, 0.7);
      const n = (st.salt[salt.uid] = (st.salt[salt.uid] ?? 0) + 1);
      if (n >= 3) { op('objRemove', { z: z.key, uid: salt.uid }); think(p, 'The salt is scattered.'); }
      return 'dry';
    }
  }
  const s = (st.strikes[kind] = (st.strikes[kind] ?? 0) + 1);
  bus.emit('kisaragiRule', { kind, strikes: s });
  if (c) at(s >= 2 ? 'dread_hit' : 'sting_low', c.x, c.z, 0.9);
  return s >= 2 ? 'punish' : 'warn';
}

// ---------------------------------------------------------------- the hour (the light)
interface Look { sunI: number; amb: number; hemi: number; sun: number; fog: number; sky: number; sunY: number }
const LOOKS: Record<KsPhase, Look> = {
  // a clear evening: a strong low gold sun, a blue sky overhead, light ambient so the colours stay clean
  twilight: { sunI: 0.98, amb: 0.56, hemi: 0.85, sun: 0xffb46e, fog: 0x8a8aa8, sky: 0x92aee0, sunY: 9 },
  dusk: { sunI: 0.74, amb: 0.5, hemi: 0.76, sun: 0xff8c52, fog: 0x6c6c92, sky: 0x7c8ed4, sunY: 6 },
  // night proper: a high cool moon, the lanterns doing the work; kept bright enough to read the street
  dark: { sunI: 0.34, amb: 0.44, hemi: 0.62, sun: 0xaabcf0, fog: 0x3a3e5e, sky: 0x5a6cac, sunY: 18 },
};
const cur = { sunI: 0.98, amb: 0.56, hemi: 0.85, sunY: 9, k: 0 };
const tmpC = { a: 0, b: 0 };
function mixHex(a: number, b: number, t: number) {
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bl = (a & 255) + ((b & 255) - (a & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}
function lightTick(dt: number) {
  const g = G as unknown as { sun?: { intensity: number; color: { setHex: (n: number) => void }; position: { set: (x: number, y: number, z: number) => void } }; ambient?: { intensity: number }; hemi?: { intensity: number; color: { setHex: (n: number) => void } } };
  if (!g.sun || !g.ambient || !g.hemi) return;
  const L = LOOKS[st.phase], N = LOOKS[NEXT[st.phase]];
  // the last fifth of each hour leans into the next
  const lean = Math.max(0, (st.pt - LEN[st.phase] * 0.8) / (LEN[st.phase] * 0.2));
  const k = Math.min(1, dt * 0.6);
  const tgt = (a: number, b: number) => a + (b - a) * lean;
  cur.sunI += (tgt(L.sunI, N.sunI) - cur.sunI) * k; cur.amb += (tgt(L.amb, N.amb) - cur.amb) * k; cur.hemi += (tgt(L.hemi, N.hemi) - cur.hemi) * k; cur.sunY += (tgt(L.sunY, N.sunY) - cur.sunY) * k;
  // the wedding's sunshower: the sun stays out through the rain
  const shower = st.wedding ? 0.08 : 0;
  g.sun.intensity = cur.sunI + shower;
  g.ambient.intensity = cur.amb * Math.PI;
  g.hemi.intensity = cur.hemi;
  tmpC.a = mixHex(L.sun, N.sun, lean); g.sun.color.setHex(tmpC.a);
  g.hemi.color.setHex(mixHex(L.sky, N.sky, lean));
}
/** a low western sun (the clock's sun would stand at noon here) */
function sunPlace() {
  const g = G as unknown as { sun?: { position: { set: (x: number, y: number, z: number) => void }; target: { position: { set: (x: number, y: number, z: number) => void }; updateMatrixWorld: () => void } }; local?: Player };
  const p = g.local; if (!p || !g.sun || p.zoneKey !== KS_ZONE) return;
  const west = st.phase === 'dark' ? -12 : -34;
  g.sun.position.set(p.x + west, cur.sunY, p.z + 12);
  g.sun.target.position.set(p.x, 0, p.z); g.sun.target.updateMatrixWorld();
}
let wrapped = false;
function wrapView() {
  if (wrapped) return;
  const g = G as unknown as { updateWorldView?: (dt: number) => void };
  if (typeof g.updateWorldView !== 'function') return;
  wrapped = true;
  const orig = g.updateWorldView.bind(G);
  g.updateWorldView = (dt: number) => { orig(dt); try { sunPlace(); } catch { /* view optional */ } };
}

// ---------------------------------------------------------------- the lanterns
const LANTERNS = new Set(['jp_lantern_post', 'jp_stone_lantern']);
function lanterns(z: Zone): TileObject[] { const out: TileObject[] = []; for (const o of z.objects.values()) if (LANTERNS.has(o.key)) out.push(o); return out; }
const lightOf = (z: Zone, o: TileObject) => z.lights.find((l) => l.objUid === o.uid);
function setLantern(z: Zone, o: TileObject, on: boolean, byUnit = false) {
  op('objState', { z: z.key, uid: o.uid, patch: { on, byUnit: byUnit || undefined } });
}
function hasFlame(p: Player): boolean {
  const flameKeys = ['jp_lantern', 'candle', 'torch', 'lighter', 'matches', 'oil_lamp', 'lantern'];
  for (const h of [p.handR, p.handL] as ({ key: string } | null | undefined)[]) if (h && (flameKeys.includes(h.key) || (hasItemDef(h.key) && (itemDef(h.key).tags || []).some((t) => t === 'fire' || t === 'flame' || t === 'candle')))) return true;
  return !!(p as unknown as { flashlightOn?: boolean }).flashlightOn;
}
function igniter(p: Player) { return p.findTool('#lighter') || p.findTool('#matches') || p.allItems().find((i) => i.key === 'jp_lantern' || i.key === 'candle' || i.key === 'jp_incense'); }

// ---------------------------------------------------------------- the residents
function residents(z: Zone) {
  if (st.spawned || G.role === 'client') return;
  st.spawned = true;
  const M = meta(z), have = (k: string) => [...cs().creatures.values()].some((c) => c.zoneKey === z.key && c.sp.key === k && !c.dead);
  const P = M.pond ?? { cx: 66.5, cy: 52.5, rx: 10.5, ry: 8.5 };
  if (!have('yk_kappa')) KS_HOOKS.spawnKappa?.(z.key, P.cx + 0.5, P.cy - P.ry * 0.82);
  if (!have('yk_tsurube')) { const c = cs().spawn('yk_tsurube', z.key, 17.85, 18.2); if (c) { c.home = { x: 17.85, z: 18.2 }; c.facing = c.targetFacing = Math.PI / 2; } }
  const objs = [...z.objects.values()];
  if (!have('yk_akaname')) for (const o of objs.filter((o) => o.key === 'jp_trash_station' || o.key === 'jp_well').slice(0, 2)) KS_HOOKS.spawnThing?.('yk_akaname', z.key, o.x + 0.5, o.y + 1.3);
  if (!have('yk_mokumoku')) {
    const shut = objs.filter((o) => o.key === 'jp_machiya_shut');
    for (const o of [shut[1], shut[shut.length - 2]]) if (o) KS_HOOKS.spawnThing?.('yk_mokumoku', z.key, o.x + 1.5, o.y + 3.06, Math.PI / 2);
  }
  if (!have('yk_momen')) KS_HOOKS.spawnThing?.('yk_momen', z.key, 62, 20);
  if (!have('yk_zori')) { KS_HOOKS.spawnThing?.('yk_zori', z.key, 33.5, 4.8); KS_HOOKS.spawnThing?.('yk_zori', z.key, 80.5, 16.5); }
  if (!have('yk_kasa')) { KS_HOOKS.spawnThing?.('yk_kasa', z.key, 46.5, 21.5); KS_HOOKS.spawnThing?.('yk_kasa', z.key, 84.5, 20.5); }
  if (!have('yk_chochin')) { KS_HOOKS.spawnThing?.('yk_chochin', z.key, 70.5, 21.5); KS_HOOKS.spawnThing?.('yk_chochin', z.key, 26.5, 20.5); }
}

// ---------------------------------------------------------------- the fox wedding
function route(z: Zone): number[][] { return meta(z).wedding ?? [[108.5, 20.5], [61.5, 20.5], [61.5, 7.2]]; }
function along(R: number[][], s: number): { x: number; z: number; a: number; done: boolean } {
  let rest = Math.max(0, s);
  for (let i = 0; i < R.length - 1; i++) {
    const [x0, z0] = R[i], [x1, z1] = R[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
    if (rest <= L) { const t = rest / L; return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, a: Math.atan2(z1 - z0, x1 - x0), done: false }; }
    rest -= L;
  }
  const [xe, ze] = R[R.length - 1], [xp, zp] = R[R.length - 2];
  return { x: xe, z: ze, a: Math.atan2(ze - zp, xe - xp), done: true };
}
const routeLen = (R: number[][]) => { let L = 0; for (let i = 0; i < R.length - 1; i++) L += Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); return L; };
const GAP = 1.6;
function startWedding(z: Zone) {
  if (st.wedding || G.role === 'client') return;
  const R = route(z), ids: string[] = [];
  for (let v = 0; v < 6; v++) {
    const q = along(R, -v * GAP);
    const c = KS_HOOKS.spawnFox?.(z.key, [5, 1, 0, 4, 2, 3][v], q.x, q.z);
    if (c) ids.push(c.id);
  }
  st.wedding = { ids, s: 0, halt: 0, watchT: 0, caught: false, seen: false };
  // the sunshower
  op('env', { z: z.key, patch: { weather: 'rain' } });
  flat('tally_thirteen', 0.35, 1.3);
  bus.emit('kisaragiWedding', { phase: 'start' });
}
function endWedding(z: Zone) {
  const W = st.wedding; if (!W) return;
  for (const id of W.ids) { const c = cs().creatures.get(id); if (c) cs().remove(c); }
  st.wedding = null;
  op('env', { z: z.key, patch: { weather: 'none' } });
  const p = G.local as Player | undefined;
  if (p && p.zoneKey === z.key && !W.caught && !p.body.dead) rite('wedding', true);
  bus.emit('kisaragiWedding', { phase: 'end', caught: W.caught });
}
/** the unit is not watching: indoors, crouched, head bowed, or masked (then it may look) */
function hiddenFromWedding(p: Player, z: Zone): boolean {
  const r = z.roomAt(Math.floor(p.x), Math.floor(p.z)) as { outdoor?: boolean } | undefined;
  if (r && !r.outdoor) return true;
  const ps = p as unknown as { stance?: string; sneaking?: boolean };
  if (ps.stance === 'sneak' || ps.sneaking) return true;
  if (G.time - st.bowT < 5) return true;
  return false;
}
const masked = (p: Player) => { try { for (const w of (p as unknown as { worn: Map<string, { key: string }> }).worn.values()) if (w?.key === 'jp_fox_mask') return true; } catch { /* worn optional */ } return false; };
function weddingTick(p: Player, z: Zone, dt: number) {
  const W = st.wedding; if (!W) return;
  const R = route(z), L = routeLen(R);
  if (W.halt > 0) W.halt -= dt; else W.s += dt * 0.75;
  let watched = false, lookAll = W.halt > 0 ? 1 : 0;
  for (let i = 0; i < W.ids.length; i++) {
    const c = cs().creatures.get(W.ids[i]); if (!c) continue;
    const q = along(R, W.s - i * GAP);
    const dx = q.x - c.x, dz = q.z - c.z, moving = Math.hypot(dx, dz) > 0.002 && W.halt <= 0;
    c.x = q.x; c.z = q.z; c.vx = 0; c.vz = 0; c.mem.driven = 1;
    const n = netOf(c);
    if (lookAll) { c.facing = c.targetFacing = q.a; n.look = Math.max(-1.2, Math.min(1.2, angleTo(c, p))); }
    else { c.facing = c.targetFacing = q.a; n.look = 0; }
    n.go = moving ? 1 : 0;
    // is the unit looking at this one?
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d < 16) {
      const a = Math.atan2(c.z - p.z, c.x - p.x) - p.facing;
      if (Math.cos(a) > 0.64 && lineOfSight(z, p.x, p.z, c.x, c.z)) watched = true;
    }
  }
  if (watched && !hiddenFromWedding(p, z)) {
    if (masked(p)) { if (!W.seen) { W.seen = true; ksSay(null, '...', 'THE FOXES'); rite('mask', true); } }
    else W.watchT += dt;
  } else W.watchT = Math.max(0, W.watchT - dt * 0.5);
  if (W.watchT > 2.5 && W.halt <= 0) {
    W.watchT = 0;
    const r = ksOffend('wedding', null);
    // every mask turns to the unit at once; the procession stops
    W.halt = 3.2; flat('sting_low', 0.8); at('glass_clink', p.x, p.z, 0.6, 0.6);
    if (r === 'punish') { W.caught = true; spiritedAway(p, z); }
    else if (r === 'warn') think(p, 'All of them looked at me at once.');
  }
  if (W.s - (W.ids.length - 1) * GAP > L + 0.5) endWedding(z);
}
const angleTo = (c: Creature, p: Player) => { let a = Math.atan2(p.z - c.z, p.x - c.x) - c.facing; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return -a; };
/** the second time: taken into the wedding. The unit comes to in the graveyard, a fox mask in its hands */
function spiritedAway(p: Player, z: Zone) {
  flat('dread_swell', 0.9); flat('tally_thirteen', 0.6, 0.8);
  setTimeout(() => {
    if (p.body.dead || p.zoneKey !== z.key) return;
    try { G.placePlayer(p, z.key, 97, 6, Math.PI / 2); } catch { /* place optional */ }
    try { const b = p.body as unknown as { panic: number; stress: number; health: number }; b.panic = Math.min(100, (b.panic ?? 0) + 70); b.stress = Math.min(100, (b.stress ?? 0) + 40); b.health = Math.max(5, (b.health ?? 100) - 18); } catch { /* body optional */ }
    try { p.inv.add(createItem('jp_fox_mask')); bus.emit('inventoryChanged', p); } catch { /* inventory optional */ }
    think(p, 'Graves. A mask in my hands I did not bring.');
    rite('wedding', false);
  }, 1200);
}

// ---------------------------------------------------------------- the nurikabe
function wallTick(p: Player, z: Zone, dt: number) {
  const W = st.wall;
  if (W) {
    const [x, y, w, h] = W.rect, cx = x + w / 2, cy = y + h / 2, d = Math.hypot(p.x - cx, p.z - cy);
    if (W.broken > 0) { W.broken += dt; if (W.broken > 4) clearWall(z); return; }
    W.far = d > 30 ? W.far + dt : 0;
    if (W.far > 15) clearWall(z);
    return;
  }
  st.wallCd -= dt;
  if (st.wallCd > 0 || G.role === 'client') return;
  const v = Math.hypot(p.vx, p.vz); if (v < 0.5) return;
  for (const r of meta(z).nurikabe ?? []) {
    const [x, y, w, h] = r, cx = x + w / 2, cy = y + h / 2, d = Math.hypot(p.x - cx, p.z - cy);
    if (d < 4 || d > 14) continue;
    if ((p.vx * (cx - p.x) + p.vz * (cy - p.z)) / (v * d) < 0.55) continue;
    // never in front of the unit's eyes: it is simply there when you look again
    const vis = (G.view as unknown as { vis?: { isVisible: (x: number, y: number) => boolean } } | undefined)?.vis;
    let seen = false, free = true;
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
      if (vis?.isVisible(tx, ty)) seen = true;
      if (Math.floor(p.x) === tx && Math.floor(p.z) === ty) free = false;
      for (const o of z.objectsAt(tx, ty)) { const dd = objDef(o.key); if (dd && dd.block === 'solid') free = false; }
    }
    if (seen || !free) continue;
    placeWall(z, r);
    return;
  }
}
function placeWall(z: Zone, r: number[]) {
  const [x, y, w, h] = r, uids: number[] = [];
  for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
    const nu = uid();
    op('objAdd', { z: z.key, obj: { uid: nu, key: 'jp_nurikabe_wall', x: tx, y: ty, rot: w >= h ? 0 : 1, state: { v: (tx * 7 + ty * 3) % 4 }, inv: null } });
    uids.push(nu);
  }
  st.wall = { uids, rect: r, far: 0, broken: 0 };
  at('dmg_crumble', x + w / 2, y + h / 2, 0.4, 0.6);
  bus.emit('kisaragiWall', { rect: r });
}
function clearWall(z: Zone) {
  if (!st.wall) return;
  for (const u of st.wall.uids) op('objRemove', { z: z.key, uid: u });
  st.wall = null; st.wallCd = 45;
}
function tapWall(p: Player, z: Zone) {
  const W = st.wall; if (!W || W.broken) return;
  for (const u of W.uids) op('objState', { z: z.key, uid: u, patch: { broken: true } });
  W.broken = 0.01;
  const [x, y, w, h] = W.rect;
  at('knock', x + w / 2, y + h / 2, 0.9); setTimeout(() => at('plaster_crack', x + w / 2, y + h / 2, 1), 250); setTimeout(() => at('dmg_crumble', x + w / 2, y + h / 2, 0.9), 500);
  think(p, 'It went down like dust.');
  rite('nurikabe', true);
}
const STICKS = ['jp_gohei', 'jp_bamboo_stick'];
function stickIn(p: Player) {
  for (const h of [p.handR, p.handL] as ({ key: string } | null | undefined)[]) {
    if (!h) continue;
    if (STICKS.includes(h.key)) return h;
    if (hasItemDef(h.key)) { const d = itemDef(h.key); if ((d.tags || []).includes('stick') || ((d as { weapon?: { kind?: string } }).weapon?.kind === 'blunt' && (d.tags || []).some((t) => t === 'long' || t === 'pole' || t === 'pipe'))) return h; }
  }
  return null;
}

// ---------------------------------------------------------------- the tree, the dark, the footsteps, the woman
function treeTick(p: Player, z: Zone, dt: number) {
  const T = meta(z).tree ?? [17.6, 18.0, 2.8];
  const d = Math.hypot(p.x - T[0], p.z - T[1]);
  if (d > T[2]) { if (st.underT > 0.8 && st.linger < 0.2) rite('tsurube', true); st.underT = 0; st.linger = Math.max(0, st.linger - dt * 2); return; }
  st.underT += dt;
  const still = Math.hypot(p.vx, p.vz) < 0.6;
  st.linger = still ? st.linger + dt : Math.max(0, st.linger - dt * 0.5);
  const lim = st.phase === 'dark' ? 2.6 : 4;
  if (st.linger < lim) return;
  st.linger = 0;
  const c = [...cs().creatures.values()].find((q) => q.zoneKey === z.key && q.sp.key === 'yk_tsurube');
  const r = ksOffend('tsurube', c ?? null);
  if (c) KS_HOOKS.tsurubeDrop?.(c, r === 'punish' ? 'bite' : 'warn', p);
}
function darkTick(p: Player, z: Zone, dt: number) {
  if (st.phase !== 'dark') { st.darkT = 0; return; }
  // the lantern posts go out one at a time (the ones the unit lit stay lit)
  st.offT -= dt;
  if (st.offT <= 0) {
    st.offT = 4.5;
    const lit = lanterns(z).filter((o) => !o.state.byUnit && (lightOf(z, o)?.on ?? true));
    if (lit.length) { lit.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.z) - Math.hypot(b.x - p.x, b.y - p.z)); const o = lit[Math.min(lit.length - 1, Math.floor(Math.random() * 3))]; setLantern(z, o, false); at('breath', o.x + 0.5, o.y + 0.5, 0.2); }
  }
  const lvl = (G as unknown as { lightLevelAt?: (x: number, z: number) => number }).lightLevelAt?.(p.x, p.z) ?? 1;
  const nearLit = lanterns(z).some((o) => (lightOf(z, o)?.on ?? false) && Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.z) < 4.5);
  if (lvl < 0.42 && !nearLit && !hasFlame(p)) st.darkT += dt; else st.darkT = Math.max(0, st.darkT - dt * 2);
}
function betoTick(p: Player, z: Zone, dt: number) {
  if (st.phase !== 'dark' || G.role === 'client') return;
  st.beto -= dt;
  if (st.beto > 0) return;
  if ([...cs().creatures.values()].some((c) => c.zoneKey === z.key && c.sp.key === 'yk_betobeto')) { st.beto = 20; return; }
  // only on the road, walking, alone
  const ty = Math.floor(p.z);
  if (ty < 15 || ty > 24 || Math.hypot(p.vx, p.vz) < 0.6) return;
  const bx = p.x - Math.cos(p.facing) * 6, bz = p.z - Math.sin(p.facing) * 6;
  KS_HOOKS.spawnThing?.('yk_betobeto', z.key, bx, bz);
  st.beto = 100;
}
function kuchiTick(p: Player, z: Zone) {
  if (G.role === 'client') return;
  const c = st.kuchi ? cs().creatures.get(st.kuchi) : null;
  if (st.phase !== 'dark') { if (c) cs().remove(c); st.kuchi = null; return; }
  if (st.kuchi && !c) return; // she has been and gone tonight
  if (c) return;
  // under a pole's lamp up the road, out of sight
  const poles = [...z.objects.values()].filter((o) => o.key === 'jp_pole').sort((a, b) => Math.abs(Math.abs(a.x - p.x) - 22) - Math.abs(Math.abs(b.x - p.x) - 22));
  const o = poles[0]; if (!o) return;
  const k = cs().spawn('yk_kuchisake', z.key, o.x + 0.5, o.y - 1.5);
  if (k) { k.mem.persistent = true; k.mem.noCap = true; st.kuchi = k.id; }
}

// ---------------------------------------------------------------- the hours
function setPhase(ph: KsPhase, z: Zone) {
  st.phase = ph; st.pt = 0;
  bus.emit('kisaragiPhase', { phase: ph });
  if (ph === 'dusk') startWedding(z);
  else if (ph === 'dark') { if (st.wedding) endWedding(z); flat('tally_thirteen', 0.3, 0.9); st.beto = 25; st.kuchi = null; }
  else if (ph === 'twilight') {
    for (const o of lanterns(z)) if (!(lightOf(z, o)?.on ?? true)) setLantern(z, o, true);
    const p = G.local as Player | undefined;
    if (p && p.zoneKey === z.key && !p.body.dead) { rite('night', true); bus.emit('nightSurvived'); }
  }
}

let sys = false, here = false;
function update(dt: number) {
  const p = G.local as Player | undefined;
  if (!p || p.zoneKey !== KS_ZONE) return;
  const z = zone(); if (!z) return;
  wrapView();
  lightTick(dt);
  if (p.body.dead) return;
  st.enterT += dt;
  if (st.enterT > 1.5) residents(z);
  st.pt += dt;
  if (st.pt >= LEN[st.phase]) setPhase(NEXT[st.phase], z);
  weddingTick(p, z, dt);
  wallTick(p, z, dt);
  treeTick(p, z, dt);
  darkTick(p, z, dt);
  betoTick(p, z, dt);
  kuchiTick(p, z);
}

// ---------------------------------------------------------------- the rites (object verbs)
const OFFERINGS = ['jp_five_yen', 'jp_inari', 'jp_aburaage', 'jp_cucumber', 'jp_mikan', 'jp_onigiri', 'jp_dango', 'jp_sakura_mochi', 'jp_azuki', 'jp_incense', 'jp_umaibo', 'jp_konpeito', 'jp_taiyaki', 'jp_ramune'];
const EMA_LINES = [
  'Bow to the kappa.',
  'A new wall: tap its foot.',
  'Rain in sunshine: look away.',
  'Geta behind you: stand aside.',
  'Never stop under the camphor.',
  'She is neither pretty nor ugly.',
  'After dark, keep to the light.',
];
function centre(o: TileObject) { const d = objDef(o.key); const w = d?.w ?? 1, dd = d?.d ?? 1; const rw = o.rot % 2 === 0 ? w : dd, rd = o.rot % 2 === 0 ? dd : w; return { x: o.x + rw / 2, z: o.y + rd / 2 }; }
function give(p: Player, key: string) { try { p.inv.add(createItem(key)); bus.emit('inventoryChanged', p); } catch { /* inventory optional */ } }
function take(p: Player, key: string) { const it = p.allItems().find((i) => i.key === key); if (!it) return false; p.removeItem(it); bus.emit('inventoryChanged', p); return true; }
function offer(p: Player, o: TileObject, key: string) {
  if (!take(p, key)) return;
  const c = centre(o);
  at(key === 'jp_five_yen' ? 'coins' : 'paper', c.x, c.z, 0.8);
  const where = o.key;
  let ward = '';
  if (where === 'jp_kappa_shrine' && key === 'jp_cucumber') ward = 'kappa';
  else if (where === 'jp_hokora' && (key === 'jp_aburaage' || key === 'jp_inari')) ward = 'wedding';
  else if (where === 'jp_butsudan' && key === 'jp_incense') ward = 'dark';
  else if (where === 'jp_saisen' && key === 'jp_five_yen') ward = 'luck';
  if (ward) st.wards.add(ward);
  try { const b = p.body as unknown as { stress: number; unhappy: number }; b.stress = Math.max(0, (b.stress ?? 0) - 6); b.unhappy = Math.max(0, (b.unhappy ?? 0) - 4); } catch { /* body optional */ }
  // the offering is left there: it goes into the box / onto the shelf
  if (o.inv) { try { o.inv.add?.(createItem(key)); } catch { /* container optional */ } }
  think(p, ward === 'kappa' ? 'Something in the reeds clicked its beak.' : ward === 'wedding' ? 'A fox barked, far off, once.' : ward === 'dark' ? 'The incense smoke went straight up.' : ward === 'luck' ? 'The bell rope swung a little.' : 'Left for whoever lives here.');
  rite('offering', true, { at: where });
}
function menu(p: Player, o: TileObject, out: MenuOption[]) {
  if (p.zoneKey !== KS_ZONE) return;
  const z = zone(); if (!z) return;
  const d = objDef(o.key); const ia = d?.interact ?? [];
  const c = centre(o);
  const act = (name: string, secs: number, anim: string, fn: () => void, reach = 1.5) => () => queueAt(p, c.x, c.z, new UseObjectAction(p, name, secs, anim, fn), reach);
  if (ia.includes('jp_offer')) {
    const have = OFFERINGS.filter((k) => p.allItems().some((i) => i.key === k));
    out.unshift({ label: 'Make an offering', disabled: have.length ? false : 'nothing to offer', sub: have.slice(0, 8).map((k) => ({ label: hasItemDef(k) ? itemDef(k).name : k, action: act('Offer', 1.6, 'pray', () => offer(p, o, k)) })) } as MenuOption);
    if (o.key === 'jp_saisen') out.unshift({ label: 'Pray', disabled: st.prayed ? 'you have prayed' : false, action: act('Pray', 4.2, 'pray', () => {
      // two bows, two claps, a bow
      st.prayed = true; at('wood_hit', c.x, c.z, 0.5); setTimeout(() => at('wood_hit', c.x, c.z, 0.5), 300);
      try { const b = p.body as unknown as { stress: number; panic: number }; b.stress = Math.max(0, (b.stress ?? 0) - 15); b.panic = Math.max(0, (b.panic ?? 0) - 15); } catch { /* body optional */ }
      rite('shrine', true, { at: 'saisen' });
    }) });
  }
  if (ia.includes('jp_read_ema')) out.unshift({ label: 'Read the plaques', action: act('Read', 1.2, 'read', () => {
    EMA_LINES.forEach((t, i) => setTimeout(() => ksSay(null, t, 'EMA'), i * 2600));
    rite('ema', true, { at: 'board' });
  }) });
  if (ia.includes('jp_fortune')) out.unshift({ label: 'Draw a fortune', disabled: p.allItems().some((i) => i.key === 'jp_five_yen') ? false : 'needs a five-yen coin', action: act('Draw', 2.2, 'loot', () => {
    if (!take(p, 'jp_five_yen')) return;
    at('wood_hit', c.x, c.z, 0.6); give(p, 'jp_omikuji');
    if (Math.random() < 0.3) { think(p, 'Bad luck. Tie it to the rack.'); try { const b = p.body as unknown as { stress: number }; b.stress = Math.min(100, (b.stress ?? 0) + 5); } catch { /* body optional */ } }
    else { st.wards.add('luck'); think(p, 'Great blessing, it says.'); }
  }) });
  if (ia.includes('jp_gacha')) {
    const coin = p.allItems().find((i) => i.key === 'jp_five_yen' || i.key === 'coin' || i.key === 'coins' || (hasItemDef(i.key) && (itemDef(i.key).tags || []).includes('coin')));
    out.unshift({ label: 'Turn the handle', disabled: coin ? false : 'needs a coin', action: act('Turn', 1.8, 'craft', () => {
      if (!coin) return; p.removeItem(coin); bus.emit('inventoryChanged', p);
      at('vend', c.x, c.z, 0.8); setTimeout(() => at('plastic_tap', c.x, c.z, 0.9), 600);
      give(p, 'jp_capsule');
    }) });
  }
  if (ia.includes('jp_ladle')) out.unshift({ label: 'Ladle out some oden', disabled: G.time - st.ladled < 40 ? 'the pot is simmering' : false, action: act('Ladle', 2.4, 'cook', () => {
    st.ladled = G.time; at('pour', c.x, c.z, 0.8); at('pot_bubble', c.x, c.z, 0.6); give(p, 'jp_oden');
  }) });
  if (o.key === 'jp_nurikabe_wall' && !o.state.broken) {
    const s = stickIn(p);
    out.unshift({ label: 'Tap the foot of the wall', disabled: s ? false : 'needs a stick in hand', action: act('Tap', 1.8, 'hammer', () => tapWall(p, z), 1.6) });
    out.push({ label: 'Push the wall', action: act('Push', 1.2, 'push', () => {
      const r = ksOffend('nurikabe', null);
      at('dmg_wall_hit', c.x, c.z, 0.8);
      if (r !== 'dry') { p.body.panic = Math.min(100, (p.body.panic ?? 0) + 10); think(p, 'It pushed back.'); try { (G.creatures as unknown as { knock?: (p: Player, x: number, z: number, f: number) => void }).knock?.(p, c.x, c.z, 2); } catch { /* knock optional */ } }
    }, 1.6) });
  }
  if (LANTERNS.has(o.key)) {
    const L = lightOf(z, o);
    if (L && !L.on) { const ig = igniter(p); out.unshift({ label: 'Light the lantern', disabled: ig ? false : 'needs a flame', action: act('Light', 2.0, 'craft', () => { setLantern(z, o, true, true); at('fire_crackle', c.x, c.z, 0.6); rite('lantern', true, { at: String(o.uid) }); }) }); }
  }
}
// the salt circle: poured on the ground where the unit stands (or a tile it picks)
function worldMenu(p: Player, t: { kind: string }, opts: MenuOption[]) {
  if (p.zoneKey !== KS_ZONE || t.kind !== 'tile') return;
  // the street's manners: a bow is always to hand here (the wedding passes a bowed head by; the kappa bows back)
  opts.push({ label: 'Bow', action: () => { p.emote?.('bow'); bus.emit('emote', p, 'bow'); } });
  if (!p.allItems().some((i) => i.key === 'jp_salt')) return;
  const pos = targetPos(t as Parameters<typeof targetPos>[0]);
  const tx = Math.floor(pos.x), ty = Math.floor(pos.z), z = zone(); if (!z) return;
  if (z.objectsAt(tx, ty).some((o) => objDef(o.key)?.block !== 'none')) return;
  opts.unshift({ label: 'Pour a salt circle', action: () => queueAt(p, tx + 0.5, ty + 0.5, new UseObjectAction(p, 'Pour salt', 3.2, 'pour', () => {
    if (!take(p, 'jp_salt')) return;
    op('objAdd', { z: z.key, obj: { uid: uid(), key: 'jp_salt_circle', x: tx, y: ty, rot: 0, state: {}, inv: null } });
    at('crinkle', tx + 0.5, ty + 0.5, 0.7);
    rite('salt', true, { at: tx + ',' + ty });
  }), 1.0) });
}

// ---------------------------------------------------------------- wiring
bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => { try { menu(p, o, out); } catch (e) { console.warn('kisaragi menu', e); } });
bus.on('worldMenu', (p: Player, t: { kind: string }, opts: MenuOption[]) => { try { worldMenu(p, t, opts); } catch (e) { console.warn('kisaragi salt', e); } });
bus.on('emote', (p: Player, name: string) => {
  if (!p || p !== G.local || p.zoneKey !== KS_ZONE || name !== 'bow') return;
  st.bowT = G.time;
  KS_HOOKS.kappaBowed?.(p);
});
bus.on('death', (p: Player) => { if (p && p === G.local) { const v = st.visit; st = fresh(); st.visit = v; } });
bus.on('newGame', () => { st = fresh(); });
bus.on('enterZone', (z: Zone, p: Player) => {
  const me = !p || p === G.local;
  // (placing the unit inside the street also comes through here: only a walk in from elsewhere is a new visit)
  const was = here; if (me) here = z?.key === KS_ZONE;
  if (me && z?.key === KS_ZONE && !was) {
    // a new visit: the hour starts at twilight again, the residents come out, the rules forget
    const v = st.visit + 1; st = fresh(); st.visit = v;
    cur.sunI = LOOKS.twilight.sunI; cur.amb = LOOKS.twilight.amb; cur.hemi = LOOKS.twilight.hemi; cur.sunY = LOOKS.twilight.sunY;
  } else if (me && st.wedding) {
    const zz = zone(); if (zz) endWedding(zz);
  }
  const g = G as unknown as { addSystem?: (s: { name: string; update: (dt: number) => void }) => void };
  if (sys || !g?.addSystem) return;
  sys = true;
  g.addSystem({ name: 'kisaragi', update: (dt: number) => { try { update(dt); } catch (e) { console.error('kisaragi', e); } } });
});

// ---------------------------------------------------------------- dev
if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  (window as unknown as { __ks: unknown }).__ks = {
    get state() { return ksState(); },
    st: () => st,
    phase(ph: KsPhase, t = 0) { const z = zone(); if (!z) return false; setPhase(ph, z); st.pt = t; return ksState(); },
    wedding(s = 0) { const z = zone(); if (!z) return false; if (!st.wedding) startWedding(z); if (st.wedding) st.wedding.s = s; return ksState(); },
    endWedding() { const z = zone(); if (z) endWedding(z); return ksState(); },
    wall(i = 0) { const z = zone(); if (!z) return false; if (st.wall) clearWall(z); const r = meta(z).nurikabe?.[i]; if (r) placeWall(z, r); return ksState(); },
    tap() { const z = zone(), p = G.local as Player; if (z && p) tapWall(p, z); return ksState(); },
    kuchisake(x?: number, zz?: number) { const z = zone(), p = G.local as Player; if (!z || !p) return null; const c = cs().spawn('yk_kuchisake', z.key, x ?? p.x + 3, zz ?? p.z + 1); if (c) { c.mem.persistent = true; st.kuchi = c.id; } return c?.id ?? null; },
    betobeto() { const z = zone(), p = G.local as Player; if (!z || !p) return null; return KS_HOOKS.spawnThing?.('yk_betobeto', z.key, p.x - Math.cos(p.facing) * 3, p.z - Math.sin(p.facing) * 3)?.id ?? null; },
    drop(kind: 'warn' | 'bite' = 'warn') { const z = zone(); const c = [...cs().creatures.values()].find((q) => q.zoneKey === z?.key && q.sp.key === 'yk_tsurube'); if (c) KS_HOOKS.tsurubeDrop?.(c, kind, G.local as Player); return !!c; },
    residents() { const z = zone(); if (!z) return false; st.spawned = false; residents(z); return true; },
    give(k: string, n = 1) { const p = G.local as Player; if (!p) return false; for (let i = 0; i < n; i++) give(p, k); return true; },
    lanternsOff() { const z = zone(); if (!z) return 0; const L = lanterns(z); for (const o of L) setLantern(z, o, false); return L.length; },
    ff(sec: number, dt = 0.05) { for (let t = 0; t < sec; t += dt) { (G as unknown as { time: number }).time += dt; update(dt); } return ksState(); },
  };
}
