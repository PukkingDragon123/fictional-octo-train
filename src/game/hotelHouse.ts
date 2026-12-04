// THE HOUSE (round 33): the Halcyon keeps its own hours and its own rules, and the
// Manager keeps them (src/creatures/species/ht_manager.ts).
//   check-in    the first time a unit walks the third floor she comes up out of the
//               carpet in front of it, gives it a room (a guest room, its door now
//               locked to the brass key she holds out on her third hand) and shows
//               it the house rules on her enamel card (the pictograms are the
//               'ht_rules' plaques on the walls, src/content/furniture/zk_hotel.ts)
//   the hours   day (240 s) -> dusk (30 s, the dinner chime) -> night (110 s, the night
//               bell) -> morning (the lift's ding). The clock runs while the unit is on
//               the floor; a night lived through counts as a night (bus 'hotelNight',
//               and 'nightSurvived' for the contracts)
//   the rules   I    be in your own room, door shut, by night: the Lobby Boy walks the
//                    halls (src/creatures/species/lobby_boy.ts) and what he catches she eats
//               II   never run in the halls (day, dusk, morning)
//               III  never open your door at night
//               IV   the pool hall is shut from the dinner chime to the morning
//               A first offence: she comes up out of the nearest wall (or the floor, or a
//               bed) and warns the unit with her card. A second: she eats it.
//   the eat     she comes up behind the unit, takes it in three hands, lifts it to the
//               jaw that comes down to her chest; the camera goes in close and low
//               (camDirector.devour); then the death cinematic
// API: houseState(), hiddenIn(p), devour(p, why, byId?), bus 'houseRule' { rule, strikes, eaten }
// dev: window.__house (state, checkIn, phase, offend, eat, toRoom)
import * as THREE from 'three';
import { bus } from '../core/events';
import { G } from './G';
import { op } from './ops';
import { manifest, setMode, sink, managerIn, mouthOf, type Via } from '../creatures/species/ht_manager';
import { net } from '../creatures/behaviors_b';
import { lineOfSight } from '../world/collision';
import { sendLobbyBoy, recallLobbyBoy, lobbyBoyIn } from '../creatures/species/lobby_boy';
import { playLine, type ChipVoice } from '../social/chipVoice';
import { createItem } from '../items/factory';
import { GrappleAction } from '../combat/grapple';
import { cineRunning, playCine, cineEnabled, ease as cEase } from './cine/engine';
import { KINDS } from '../gore/kinds';
import { objDef } from '../world/objects';
import type { Zone } from '../world/zone';
import type { Player } from '../entities/player';
import type { Creature } from '../creatures/creature';
import type { HotelDoor } from '../world/gen/z_hotel';
import './hotelWing';

export type Phase = 'day' | 'dusk' | 'night' | 'morning';
export type RuleKey = 'room' | 'run' | 'door' | 'pool';
const LEN: Record<Phase, number> = { day: 240, dusk: 30, night: 110, morning: 10 };
const NEXT: Record<Phase, Phase> = { day: 'dusk', dusk: 'night', night: 'morning', morning: 'day' };
const ZK = 'hotel';

interface Step { at: number; f: () => boolean | void }
interface Busy { kind: 'checkin' | 'warn' | 'eat'; t: number; i: number; steps: Step[]; c: Creature | null; rule?: RuleKey }
interface St {
  checked: boolean; wait: number;
  no: number; rect: [number, number, number, number] | null; door: { x: number; y: number; side: 0 | 1 } | null; out: [number, number] | null;
  phase: Phase; pt: number; strikes: number; lastOff: number; runT: number; poolT: number; doorWas: boolean; nights: number;
  busy: Busy | null; eaten: boolean;
}
const fresh = (): St => ({ checked: false, wait: 0, no: 0, rect: null, door: null, out: null, phase: 'day', pt: 0, strikes: 0, lastOff: -99, runT: 0, poolT: 0, doorWas: false, nights: 0, busy: null, eaten: false });
let st: St = fresh();

/** strikes count for real only for a person playing (automation opts in with ?house) */
const strict = () => { try { return !(navigator as unknown as { webdriver?: boolean }).webdriver || new URLSearchParams(location.search).has('house'); } catch { return true; } };

// ---------------------------------------------------------------- her voice: the subtitle strip, her name on it
const VOICE = { base: 86, wave: 'pulse', duty: 0.2, wobble: 0.7, range: 5, bits: 3, vol: 0.85, grain: 'vg_deep' } as unknown as ChipVoice;
// (the strip's modules are loaded on her first line: they need a page, and this module also loads in the zone checker)
type StripMods = [typeof import('../ui/holo/subs'), typeof import('../social/floatText')];
let strip: StripMods | null = null;
const stripP = (): Promise<StripMods> => Promise.all([import('../ui/holo/subs'), import('../social/floatText')]).then((m) => (strip = m));
/** a line on the subtitle strip under a speaker's name, voiced at the speaker (the Lobby Boy and the Guest use it too) */
export function stripSay(text: string, who: string, voice: ChipVoice, c: { x: number; z: number } | null, secs = Math.max(2.4, 1.4 + text.length * 0.06), vol = 0.9) {
  const show = (m: StripMods) => { try { m[0].offscreen(m[1].floatText(text, { kind: 'say', name: who, tint: who.toLowerCase(), life: secs }), secs); } catch { /* no DOM */ } };
  if (strip) show(strip); else stripP().then(show).catch(() => { /* no page */ });
  try { playLine(text, voice, c ? { x: c.x, z: c.z } : null, { vol }); } catch { /* audio optional */ }
}
function say(text: string, c: Creature | null, secs?: number) { stripSay(text, 'THE MANAGER', VOICE, c, secs); }
const at = (key: string, x: number, z: number, vol = 1) => { try { G.audio?.at?.(key, x, z, vol); } catch { /* audio optional */ } };
const flat = (key: string, vol = 1, rate = 1) => { try { G.audio?.flat?.(key, 'sfx', vol, rate); } catch { /* audio optional */ } };

// ---------------------------------------------------------------- the floor
const zone = (): Zone | undefined => G.zones?.get(ZK) as Zone | undefined;
const doorsOf = (z: Zone | undefined): HotelDoor[] => ((z?.meta?.hotel as { doors?: HotelDoor[] } | undefined)?.doors ?? []);
/** the edge a ring door sits on: between the corridor tile and the step into the room */
export function doorEdge(d: HotelDoor): { x: number; y: number; side: 0 | 1 } {
  return d.iy !== 0 ? { x: d.x, y: Math.max(d.y, d.y + d.iy), side: 0 } : { x: Math.max(d.x, d.x + d.ix), y: d.y, side: 1 };
}
/** where the lift lets out on the ring (the east arm, by the Lift Lobby) */
const liftOf = (z: Zone | undefined): [number, number] | null => {
  const b = (z?.meta?.hotel as { bounds?: number[] } | undefined)?.bounds;
  return b ? [b[2] - 0.5, Math.round((b[1] + b[3]) / 2) - 0.5] : null;
};
const roomType = (z: Zone, x: number, y: number) => z.roomAt(Math.floor(x), Math.floor(y))?.type ?? '';

/** the unit is in its own room with the door shut */
export function hiddenIn(p: Player | null | undefined): boolean {
  const z = zone();
  if (!p || !z || p.zoneKey !== ZK || !st.rect || !st.door) return false;
  const [x0, y0, x1, y1] = st.rect, tx = Math.floor(p.x), ty = Math.floor(p.z);
  if (tx < x0 || tx > x1 || ty < y0 || ty > y1) return false;
  const e = z.edge(st.door.x, st.door.y, st.door.side);
  return !!e && !e.open;
}
export function houseState() {
  return { checked: st.checked, room: st.no, rect: st.rect, door: st.door, out: st.out, phase: st.phase, t: +st.pt.toFixed(1), left: +(LEN[st.phase] - st.pt).toFixed(1), strikes: st.strikes, nights: st.nights, busy: st.busy?.kind ?? null, eaten: st.eaten };
}
export const housePhase = (): Phase => st.phase;
export const isNight = () => st.checked && st.phase === 'night';

// ---------------------------------------------------------------- where she comes up
const FURN: Record<string, number> = { bed_double: 0.55, bed_single: 0.5, armchair: 0.48, sofa: 0.45, dresser: 0.82, reception_desk: 1.0, pool_lounger: 0.4, ht_cart: 0.9, nightstand: 0.6 };
interface Spot { x: number; z: number; facing: number; via: Via; wd: number; h: number }
/** the ways out at about d metres from the unit in direction a: a wall behind that tile, furniture on it, its floor, the air over it */
function spotsAt(z: Zone, p: Player, a: number, d: number): Spot[] {
  const x = p.x + Math.cos(a) * d, y = p.z + Math.sin(a) * d, tx = Math.floor(x), ty = Math.floor(y);
  if (!z.inb(tx, ty) || !z.floor[z.idx(tx, ty)]) return [];
  // only where the unit can see it come (not through a wall into the next room)
  if (!lineOfSight(z, p.x, p.z, tx + 0.5, ty + 0.5)) return [];
  const face = Math.atan2(p.z - y, p.x - x);
  const out: Spot[] = [];
  // a wall at the back of that tile, on its far side from the unit (north and west read best from the iso eye)
  const walls: [boolean, number, number, number][] = [
    [!!z.wallN[z.idx(tx, ty)] && !z.edge(tx, ty, 0), tx + 0.5, ty + 0.42, Math.PI / 2],            // north wall: she faces south
    [!!z.wallW[z.idx(tx, ty)] && !z.edge(tx, ty, 1), tx + 0.42, ty + 0.5, 0],                       // west wall: she faces east
    [z.inb(tx, ty + 1) && !!z.wallN[z.idx(tx, ty + 1)] && !z.edge(tx, ty + 1, 0), tx + 0.5, ty + 0.58, -Math.PI / 2],
    [z.inb(tx + 1, ty) && !!z.wallW[z.idx(tx + 1, ty)] && !z.edge(tx + 1, ty, 1), tx + 0.58, ty + 0.5, Math.PI],
  ];
  for (const [has, wx, wy, f] of walls) {
    if (!has) continue;
    // the wall must be behind her: she faces the unit's side of it
    const toward = Math.cos(f) * (p.x - wx) + Math.sin(f) * (p.z - wy);
    if (toward > 0.3) out.push({ x: wx, z: wy, facing: f, via: 'wall', wd: 0.42, h: 0 });
  }
  for (const o of z.objectsAt(tx, ty)) {
    const h = FURN[o.key];
    if (h !== undefined) { out.push({ x: tx + 0.5, z: ty + 0.5, facing: face, via: 'furn', wd: 0.5, h }); break; }
  }
  if (z.solid[z.idx(tx, ty)] !== 1) { out.push({ x, z: y, facing: face, via: 'floor', wd: 0.5, h: 0 }); out.push({ x, z: y, facing: face, via: 'air', wd: 0.5, h: 0 }); }
  return out;
}
/** how much each way reads, by what she is doing: 'wall' (the check-in: up out of a north or west wall), 'any' (a
 *  warning: any of them, a little at random), 'low' (the eat: up out of the floor or a bed behind the unit) */
type Pref = 'wall' | 'any' | 'low';
const SCORE: Record<Pref, Record<Via | 'wallSE', number>> = {
  wall: { wall: 3, wallSE: 0.2, furn: 2.2, air: 1.6, floor: 1 },
  any: { wall: 2.4, wallSE: 0.2, furn: 2.2, air: 2.0, floor: 1.6 },
  low: { wall: 1.4, wallSE: 0.1, furn: 2.2, air: 0.8, floor: 2 },
};
function spotNear(z: Zone, p: Player, prefer: number, d: number, pref: Pref, only?: Via): Spot {
  let best: Spot | null = null, bs = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = prefer + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4;
    for (const dd of [d, d * 0.8, d * 1.25]) {
      for (const s of spotsAt(z, p, a, dd)) {
        if (only && s.via !== only) continue;
        const nw = s.via === 'wall' && (Math.abs(s.facing - Math.PI / 2) < 0.01 || Math.abs(s.facing) < 0.01);
        let sc = SCORE[pref][s.via === 'wall' && !nw ? 'wallSE' : s.via];
        if (pref === 'any') sc += Math.random() * 1.2;
        sc -= Math.ceil(i / 2) * (pref === 'low' ? 0.3 : 0.12) + Math.abs(dd - d) * 0.3;
        if (sc > bs) { bs = sc; best = s; }
      }
    }
  }
  return best ?? { x: p.x + Math.cos(prefer) * d, z: p.z + Math.sin(prefer) * d, facing: prefer + Math.PI, via: 'air', wd: 0.5, h: 0 };
}
const upAt = (s: Spot, p: Player, dur: number) => {
  const c = manifest(ZK, s.x, s.z, s.via === 'wall' ? s.facing : Math.atan2(p.z - s.z, p.x - s.x), s.via, { wd: s.wd, h: s.h, dur, tg: p.id });
  if (c && s.via === 'wall') c.facing = c.targetFacing = s.facing;
  return c;
};

// ---------------------------------------------------------------- the busy sequences
function run(kind: Busy['kind'], steps: Step[], c: Creature | null = null, rule?: RuleKey) { st.busy = { kind, t: 0, i: 0, steps, c, rule }; }
/** the frame's dt, for steps that hold (return false) and count their own time */
let sdt = 0;
function tickBusy(dt: number) {
  const b = st.busy; if (!b) return;
  b.t += dt; sdt = dt;
  while (b.i < b.steps.length && b.steps[b.i].at <= b.t) {
    const s = b.steps[b.i];
    if (s.f() === false) { b.t = s.at; return; }
    b.i++;
  }
  if (b.i >= b.steps.length) st.busy = null;
}
/** steps laid out one after another: [gap before, action] */
function chain(list: [number, () => boolean | void][]): Step[] { let t = 0; return list.map(([g, f]) => ({ at: (t += g), f })); }

// ---------------------------------------------------------------- check-in
function pickRoom(z: Zone, p: Player): HotelDoor | null {
  const ds = doorsOf(z).filter((d) => d.kind === 'room');
  if (!ds.length) return null;
  // a room not too far from where the unit came in (a short walk round the ring), the same one all run
  const seed = Math.abs(hashS((p.name || '') + p.id)) % 997;
  const near = ds.map((d) => ({ d, k: Math.hypot(d.x - p.x, d.y - p.z) })).sort((a, b) => a.k - b.k).slice(0, 12);
  return near[seed % near.length].d;
}
function hashS(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h; }
function giveKey(p: Player) {
  if (p.allItems().some((i) => i.key === 'ht_house_key' && i.data?.room === st.no)) return;
  const it = createItem('ht_house_key');
  it.data = { ...(it.data || {}), keyId: 'ht_room_' + st.no, room: st.no };
  p.inv.add(it);
  bus.emit('inventoryChanged', p);
  at('tc_key', p.x, p.z, 0.8);
}
function startCheckIn(p: Player, z: Zone) {
  const d = pickRoom(z, p);
  if (!d) { st.checked = true; return; }
  st.no = d.no ?? 300; st.rect = d.room; st.door = doorEdge(d); st.out = [d.x, d.y];
  const s = spotNear(z, p, p.facing, 4.4, 'wall');
  const c = upAt(s, p, 2.4);
  if (!c) { st.checked = true; return; }
  let waitT = 0, given = -1;
  // through the unit's own eyes: up at her face while she comes up, talks, and holds out the key
  if (cineEnabled()) {
    playCine({ name: 'checkin', who: 'THE MANAGER' }, (k) => (function* () {
      yield k.eyeUp();
      const yaw = Math.atan2(c.z - p.z, c.x - p.x);
      k.face(yaw, 0.7);
      k.ease('pitch', 6, 0.6, cEase);
      yield k.sleep(1.0);
      // she comes up: the eye goes up and up with her, and she is still not all in it
      k.ease('pitch', -34, 2.4, cEase); k.ease('fov', 70, 3.5, cEase);
      yield k.sleep(3.2);
      // the key let down on its fob: down to it, back up to her
      yield k.until(() => (net(c).md === 'give'), 8);
      k.ease('pitch', 8, 0.9, cEase); k.ease('fov', 56, 0.9, cEase);
      yield k.until(() => given >= 0, 12);
      // the unit's own hand goes out and takes it
      k.move('reach');
      yield k.sleep(0.8);
      k.ease('pitch', -30, 0.9, cEase); k.ease('fov', 68, 0.9, cEase);
      yield k.sleep(1.6);
      k.ease('pitch', 0, 0.7); k.ease('fov', 62, 0.7);
      yield k.sleep(0.7);
    })());
  }
  run('checkin', chain([
    [2.4, () => { setMode(c, 'talk'); say('Welcome to the Halcyon, dear.', c); }],
    [3.0, () => { setMode(c, 'give'); say(`Room ${st.no}. Take it.`, c); waitT = 0; }],
    // the key on her third hand: the unit takes it (her menu), or she presses it on the unit
    [0.6, () => { waitT += sdt; const taken = !!(c.mem as Record<string, unknown>).keyTaken || waitT > 6 || Math.hypot(p.x - c.x, p.z - c.z) > 7; if (!taken) return false; }],
    [0.1, () => {
      giveKey(p); given = G.time;
      if (st.door) op('edge', { z: ZK, x: st.door.x, y: st.door.y, side: st.door.side, patch: { locked: true, keyId: 'ht_room_' + st.no, open: false } });
      try { G.missions?.quests?.acceptQuest?.('ht_rules'); } catch { /* quests optional */ }
      setMode(c, 'talk');
    }],
    [0.6, () => { say('House rules. In your room by night.', c); }],
    [3.0, () => { say('Walk in my halls. Never run.', c); }],
    [2.6, () => { say('Never open your door after dark.', c); }],
    [2.8, () => { say('And the pool shuts at the bell.', c); }],
    [2.9, () => { setMode(c, 'stand'); say('Break one, I come and see you. Break two...', c); }],
    [3.2, () => { sink(c, 1.8); }],
    [2.0, () => { st.checked = true; st.phase = 'day'; st.pt = 0; bus.emit('houseCheckIn', { room: st.no }); }],
  ]), c);
}

// ---------------------------------------------------------------- the rules
const WARN: Record<RuleKey, string> = {
  room: 'In your room by night, dear.',
  run: 'We walk in my halls.',
  door: 'Not after dark, love. Shut it.',
  pool: 'The pool is closed.',
};
export function offend(rule: RuleKey) {
  const p = G.local, z = zone();
  if (!p || !z || p.zoneKey !== ZK || p.body.dead || st.busy || !st.checked) return false;
  if (G.time - st.lastOff < 6) return false;
  st.lastOff = G.time;
  if (!strict()) { bus.emit('houseRule', { rule, strikes: st.strikes, dry: true }); return false; }
  st.strikes++;
  bus.emit('houseRule', { rule, strikes: st.strikes, eaten: st.strikes >= 2 });
  if (st.strikes >= 2) devour(p, rule);
  else warn(p, z, rule);
  return true;
}
function warn(p: Player, z: Zone, rule: RuleKey) {
  // out of nowhere: whichever way is nearest the unit's path (a wall, a bed, the carpet, the air itself)
  const s = spotNear(z, p, p.facing, 3.6, 'any');
  const c = upAt(s, p, 0.9);
  if (!c) return;
  at('dread_hit', c.x, c.z, 0.9);
  G.camera?.shake?.(0.25, 0.35);
  run('warn', chain([
    [0.9, () => { setMode(c, 'warn'); say(WARN[rule], c); at('hollow_mutter', c.x, c.z, 0.7); }],
    [3.4, () => { sink(c, 1.2); }],
    [1.4, () => { /* done */ }],
  ]), c, rule);
}

// ---------------------------------------------------------------- the eat
let lifted: Player | null = null;
/** the eat's hold on the unit: from its spot up to her mouth (k 0..1) and kept there through the bites */
let hold: { c: Creature; p: Player; x0: number; z0: number; k: number; on: boolean } | null = null;
function holdTick(dt: number) {
  const h = hold; if (!h) return;
  if (!h.on) return;
  h.k = Math.min(1, h.k + dt / 0.9);
  const e = h.k * h.k * (3 - 2 * h.k);
  const m = mouthOf(h.c), p = h.p;
  // the unit's chest at her mouth, a little in front of it
  const tx = h.x0 + (m.x - h.x0) * e, tz = h.z0 + (m.z - h.z0) * e;
  const ty = Math.max(0, (m.y - 1.25 - (p.y ?? 0)) * e);
  p.x += (tx - p.x) * Math.min(1, dt * 14); p.z += (tz - p.z) * Math.min(1, dt * 14);
  const u = p as unknown as { heldLift: number };
  u.heldLift = (u.heldLift ?? 0) + (ty - (u.heldLift ?? 0)) * Math.min(1, dt * 14);
  p.facing = p.targetFacing = Math.atan2(h.c.z - p.z, h.c.x - p.x);
}
/** she eats the unit. why: the rule it broke; by: a creature holding it for her (the Lobby Boy) */
export function devour(p: Player, why: RuleKey, by?: string) {
  const z = zone();
  if (!z || p.body.dead || (st.busy && st.busy.kind === 'eat')) return false;
  st.busy = null;
  // behind the unit from the iso eye's side (north-west of it), so her face is over it in the shot: up out of the
  // carpet or a bed (a wall if that is all there is)
  const s = spotNear(z, p, -Math.PI * 0.75, 3.0, 'low');
  const c = upAt(s, p, 0.6);
  if (!c) return false;
  if (s.via !== 'wall') c.facing = c.targetFacing = Math.atan2(p.z - c.z, p.x - c.x);
  // the unit is held: no more walking, no more anything
  p.actions.clear();
  const act = new GrappleAction(p, 'cb_struggle', 30, { x: c.x, z: c.z });
  act.name = 'Eaten';
  p.actions.add(act);
  hold = { c, p, x0: p.x, z0: p.z, k: 0, on: false };
  // the shot: the round-31 knockdown camera, low and turning, held on the unit (and then her mouth) all the way up
  const dir = (G as unknown as { camera?: { dir?: { devour?: (f: () => { x: number; y: number; z: number }, dur: number) => void } } }).camera?.dir;
  dir?.devour?.(() => {
    const u = (p as unknown as { heldLift?: number }).heldLift ?? 0;
    if (!p.rig?.body?.visible || p.body.dead) { const m = mouthOf(c); return { x: m.x * 0.7 + c.x * 0.3, y: m.y - 0.6, z: m.z * 0.7 + c.z * 0.3 }; }
    return { x: p.x * 0.75 + c.x * 0.25, y: (p.y ?? 0) + u + 1.2 + u * 0.25, z: p.z * 0.75 + c.z * 0.25 };
  }, 8.5);
  flat('dread_hit', 1); flat('heartbeat', 0.8);
  G.pr.fx.hurt = Math.min(1, G.pr.fx.hurt + 0.35);
  lifted = p;
  const gore = G.gore as unknown as { jet?: (...a: unknown[]) => void; pool?: (...a: unknown[]) => void; lensNear?: (x: number, z: number, k: number) => void } | undefined;
  const spray = (n: number) => { try { const dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz) || 1; gore?.jet?.(KINDS.red, 0xffffff, p.x, (p as unknown as { heldLift?: number }).heldLift ?? 1.2, p.z, dx / l, dz / l, n, 2.6, 1.1, 1.4); } catch { /* gore optional */ } };
  const chomp = (k: string, v = 1) => { at(k, p.x, p.z, v); G.camera?.shake?.(0.3, 0.25); G.pr.fx.hurt = Math.min(1, G.pr.fx.hurt + 0.25); spray(12); };
  run('eat', chain([
    [0.6, () => { setMode(c, 'eat'); at('occupant_groan', c.x, c.z, 1); }],
    // down onto it: three hands round the unit, off its feet, up to the jaw coming down to her chest
    [0.55, () => { at('dmg_grab', p.x, p.z, 1); flat('limb_scream', 0.8); bus.emit('think', p, 'Her hands. Three of them.'); }],
    [0.1, () => { hold!.on = true; at('sofa_groan', c.x, c.z, 0.8); }],
    [1.0, () => { chomp('bh_crunch'); }],
    [0.6, () => { chomp('bone_crunch'); flat('limb_scream', 0.7, 0.9); }],
    [0.6, () => { chomp('gore_squelch'); try { gore?.pool?.(z, c.x, c.z, 1.6, KINDS.red, 0xffffff, 2); } catch { /* gore optional */ } }],
    [0.55, () => { chomp('bh_chew'); try { gore?.lensNear?.(p.x, p.z, 0.8); } catch { /* gore optional */ } }],
    // the swallow: the unit goes in
    [0.25, () => { at('bh_gulp', c.x, c.z, 1); at('bh_swallow', c.x, c.z, 0.9); try { p.rig.body.visible = false; } catch { /* no rig */ } }],
    [0.5, () => {
      const b = p.body as unknown as { health: number; dead: boolean; downed: boolean; blood: number };
      bus.emit('playerHit', p, 'torso_u', 'bite', { dmg: 999, from: [c.x, c.z], knock: 0, by: 'ht_manager' });
      b.blood = Math.min(b.blood, 5); b.health = 0;
      if (!b.dead) { b.dead = true; b.downed = false; st.eaten = true; bus.emit('houseEaten', { why, by: by ?? null }); bus.emit('death', p); }
    }],
    [1.6, () => { setMode(c, 'stand'); }],
    [1.6, () => { sink(c, 2.4); }],
    [2.5, () => { hold = null; }],
  ]), c, why);
  return true;
}

// ---------------------------------------------------------------- the hours
function setPhase(ph: Phase, p: Player | null) {
  st.phase = ph; st.pt = 0;
  bus.emit('housePhase', { phase: ph });
  const c = managerIn(ZK);
  if (ph === 'dusk') { flat('pa_chime', 0.9); setTimeout(() => flat('elevator_ding', 0.7), 900); say('Dinner is over. Guests to their rooms, please.', c); }
  else if (ph === 'night') {
    flat('school_bell', 0.9, 0.7); flat('dread_swell', 0.7); say('Goodnight.', c);
    // the lift comes up: the night porter (src/creatures/species/lobby_boy.ts)
    const z = zone();
    const L = liftOf(z);
    if (z && L) setTimeout(() => { if (st.phase === 'night' && G.local?.zoneKey === ZK) sendLobbyBoy(ZK, L[0], L[1], 30); }, 2500);
  } else if (ph === 'morning') {
    flat('elevator_ding', 0.9);
    const L = liftOf(zone());
    if (L) recallLobbyBoy(ZK, L[0], L[1]);
    if (p && p.zoneKey === ZK && !p.body.dead) {
      st.nights++;
      say('Good morning. Breakfast is not served.', c);
      try { G.missions?.set?.('ht:night'); } catch { /* missions optional */ }
      bus.emit('hotelNight', { n: st.nights, hidden: hiddenIn(p) });
      bus.emit('nightSurvived');
    }
  }
}
function rules(p: Player, z: Zone, dt: number) {
  const ph = st.phase;
  const rt = roomType(z, p.x, p.z);
  // II: running in the halls
  const sp = Math.hypot(p.vx, p.vz);
  if (ph !== 'night' && rt === 'corridor' && (p as unknown as { running?: boolean }).running && sp > 2.3) st.runT += dt; else st.runT = Math.max(0, st.runT - dt * 2);
  if (st.runT > 0.9) { st.runT = 0; offend('run'); }
  // III: the door at night
  if (st.door) {
    const e = z.edge(st.door.x, st.door.y, st.door.side);
    const open = !!e?.open;
    if (ph === 'night' && open && !st.doorWas && Math.hypot(p.x - st.door.x - 0.5, p.z - st.door.y - 0.5) < 3) offend('door');
    st.doorWas = open;
  }
  // IV: the pool after the bell
  if ((ph === 'dusk' || ph === 'night') && rt === 'pool_hall') st.poolT += dt; else st.poolT = 0;
  if (st.poolT > 1.2) { st.poolT = 0; offend('pool'); }
  // the room is the unit's: the quest's first step
  if (hiddenIn(p) || (st.rect && p.x >= st.rect[0] && p.x < st.rect[2] + 1 && p.z >= st.rect[1] && p.z < st.rect[3] + 1)) { try { G.missions?.set?.('ht:inroom'); } catch { /* missions optional */ } }
}

let sys = false;
function update(dt: number) {
  const p = G.local;
  if (!p) return;
  // a lifted unit sets back down if anything ends the eat early; while it lasts the hold keeps it at her mouth
  if (lifted && (!st.busy || st.busy.kind !== 'eat') && !(hold && lifted.body.dead)) { (lifted as unknown as { heldLift: number }).heldLift = 0; lifted = null; hold = null; }
  holdTick(dt);
  if (p.zoneKey !== ZK) return;
  if (p.body.dead) { tickBusy(dt); return; }
  const z = zone(); if (!z) return;
  if (!st.checked) {
    if (!st.busy) {
      st.wait += dt;
      const blocked = !!cineRunning() || !!G.transitioning || !z.meta?.hotel;
      if (st.wait > 2.5 && !blocked) startCheckIn(p, z);
    }
    tickBusy(dt);
    return;
  }
  st.pt += dt;
  if (st.pt >= LEN[st.phase]) setPhase(NEXT[st.phase], p);
  tickBusy(dt);
  if (!st.busy) rules(p, z, dt);
}

// a new unit (or a death): a new guest
bus.on('death', (p: Player) => { if (p && p === G.local) { const e = st.eaten; st = fresh(); st.eaten = e; } });
bus.on('enterZone', (z: Zone, p: Player) => {
  const me = !p || p === G.local;
  if (me && G.local) { try { if (G.local.rig?.body && !G.local.body.dead) G.local.rig.body.visible = true; } catch { /* no rig */ } }
  if (me && z?.key === ZK) st.wait = 0;
  const g = G as unknown as { addSystem?: (s: { name: string; update: (dt: number) => void }) => void };
  if (sys || !g?.addSystem) return;
  sys = true;
  g.addSystem({ name: 'hotelHouse', update: (dt: number) => { try { update(dt); } catch (e) { console.error('hotelHouse', e); } } });
});
bus.on('newGame', () => { st = fresh(); });

// ---------------------------------------------------------------- dev
if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  (window as unknown as { __house: unknown }).__house = {
    get state() { return houseState(); },
    st: () => st,
    checkIn() { const p = G.local, z = zone(); if (!p || !z) return false; st = fresh(); startCheckIn(p, z); return houseState(); },
    /** skip the check-in: a room and its key at once */
    quick() { const p = G.local, z = zone(); if (!p || !z) return false; const d = pickRoom(z, p); if (!d) return false; st.no = d.no ?? 300; st.rect = d.room; st.door = doorEdge(d); st.out = [d.x, d.y]; st.checked = true; giveKey(p); return houseState(); },
    phase(ph: Phase, t = 0) { setPhase(ph, G.local); st.pt = t; return houseState(); },
    offend: (r: RuleKey) => offend(r),
    eat: (r: RuleKey = 'run') => { const p = G.local; return p ? devour(p, r) : false; },
    hidden: () => hiddenIn(G.local),
    /** fast-forward the house (the clock, the busy sequences, the rules) by sec seconds, in dt steps (a slow renderer) */
    ff(sec: number, dt = 0.05, creatures = true) {
      const g = G as unknown as { time: number; creatures?: { update?: (dt: number) => void } };
      for (let t = 0; t < sec; t += dt) { g.time += dt; update(dt); if (creatures) { try { g.creatures?.update?.(dt); } catch { /* sim optional */ } } }
      return houseState();
    },
    /** the night porter now: at (x, z), or at the lift */
    boy(x?: number, z?: number, huntIn = 30) { const L = liftOf(zone()); const c = sendLobbyBoy(ZK, x ?? L![0], z ?? L![1], huntIn); return c ? { id: c.id, x: c.x, z: c.z } : null; },
    boyState() { const c = lobbyBoyIn(ZK); return c ? { x: +c.x.toFixed(2), z: +c.z.toFixed(2), md: (c.mem.netMem ?? c.mem.net ?? {}).md, state: c.state, kd: c.mem.kd ?? null, knockDoor: c.mem.knockDoor ?? null } : null; },
    /** stand the unit in its room (inside: true) or outside its door */
    toRoom(inside = true) {
      const p = G.local; if (!p || !st.rect || !st.out) return false;
      const [x0, y0, x1, y1] = st.rect;
      if (inside) G.placePlayer(p, ZK, Math.floor((x0 + x1) / 2), Math.floor((y0 + y1) / 2), 0);
      else G.placePlayer(p, ZK, st.out[0], st.out[1], 0);
      return true;
    },
    /** a still: she comes up near the unit (via, angle a) and holds mode md at mode-time mt */
    pose(md: string, mt = 1, via?: Via, a = -Math.PI * 0.75, d = 4) {
      const p = G.local, z = zone(); if (!p || !z) return false;
      st.busy = null;
      let s = spotNear(z, p, a, d, via === 'wall' ? 'wall' : 'low', via);
      if (via === 'floor' || via === 'air') s = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, facing: a + Math.PI, via, wd: 0.5, h: 0 };
      const c = upAt(s, p, 2);
      if (!c) return false;
      setMode(c, md as Parameters<typeof setMode>[1], 2, mt);
      return { x: c.x, z: c.z, via: s.via, facing: c.facing };
    },
    /** a still through the unit's eyes (needs ?cine): she is posed (as pose()) and the eye holds on her face */
    closeup(md: string, mt = 1, via?: Via, a = -Math.PI / 2, d = 4, pitch = -24, fov = 66) {
      const r = (this as { pose: (...x: unknown[]) => { x: number; z: number } | false }).pose(md, mt, via, a, d);
      const p = G.local; if (!r || !p) return false;
      (window as unknown as { __closeEnd?: boolean }).__closeEnd = false;
      playCine({ name: 'closeup', who: 'THE MANAGER' }, (k) => (function* () {
        yield k.eyeUp();
        k.face(Math.atan2(r.z - p.z, r.x - p.x), 0.3);
        k.ease('pitch', pitch, 0.4); k.ease('fov', fov, 0.4);
        yield k.until(() => !!(window as unknown as { __closeEnd?: boolean }).__closeEnd, 9999);
      })());
      return r;
    },
    /** a still through the unit's eyes (needs ?cine) at angle a (rad), pitch and fov, held until __closeEnd */
    gaze(a: number, pitch = -6, fov = 60) {
      (window as unknown as { __closeEnd?: boolean }).__closeEnd = false;
      playCine({ name: 'closeup', who: '' }, (k) => (function* () {
        yield k.eyeUp();
        k.face(a, 0.3); k.ease('pitch', pitch, 0.4); k.ease('fov', fov, 0.4);
        yield k.until(() => !!(window as unknown as { __closeEnd?: boolean }).__closeEnd, 9999);
      })());
      return true;
    },
    shut(open = false) { if (!st.door) return false; op('edge', { z: ZK, x: st.door.x, y: st.door.y, side: st.door.side, patch: { open, locked: false } }); return true; },
    V: THREE.Vector3,
    objDef,
  };
}
