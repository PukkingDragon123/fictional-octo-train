import * as THREE from 'three';
import { def, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { worldMaterial } from '../../gfx/materials';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { ph } from '../../gfx/pixel';
import { HumanRig, type Appearance, type Outfit, type Pose as HPose } from '../../entities/humanRig';
import type { AnimInput } from '../../entities/humanAnim';
import type { Creature } from '../creature';
import type { Player } from '../../entities/player';
import type { Zone } from '../../world/zone';
import { CS, stop, faceTo, zoneOf } from '../behaviors_a';
import { net, netOf, playAt, lineOfSightB } from '../behaviors_b';
import { clamp01 } from '../kit/humanoids';
import { hiddenIn, houseState, devour, stripSay, doorEdge, isNight } from '../../game/hotelHouse';
import type { ChipVoice } from '../../social/chipVoice';
import type { HotelDoor } from '../../world/gen/z_hotel';

// =====================================================================================
// THE LOBBY BOY (round 33) — the Halcyon's night porter. He comes up in the lift when
// the night bell goes and walks the corridor ring till morning: a tall thin boy in a
// red bellhop's jacket and a pillbox hat, white gloves, his head laid over on one
// shoulder and a grin that does not move. He knocks on doors. He never runs, till he
// sees a guest out of its room; then he runs, arms out, and what he catches he holds
// for the Manager (src/game/hotelHouse.ts devour).
//   the hide   be in your own room with the door shut (houseState().rect / door). He
//              comes to that door, knocks, says goodnight through it, and goes on.
//   the hunt   a guest out of its room at night: he sees it down a corridor and runs
//              at it; and after a while the house tells him where it is anyway.
// Spawned and sent home by the house (night / morning); immortal, never culled.
// =====================================================================================

addTextureModule(() => {
  const A = atlas();
  // the pillbox: red felt (a little nap in it), a gold braid band, a black patent strap
  A.add('lb_felt', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = ph(x, y, 9101); pc.set(x, y, n < 0.12 ? 0x6a0e14 : n < 0.6 ? 0x9a1a24 : n < 0.92 ? 0xa8222c : 0xc03440); } });
  A.add('lb_braid', 16, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const k = (x + y * 2) % 4; pc.set(x, y, y === 0 || y === 7 ? 0x8a6418 : k === 0 ? 0xfff0a8 : k === 1 ? 0xe8c050 : k === 2 ? 0xc89a30 : 0xa87c22); } });
  A.add('lb_patent', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) pc.set(x, y, y === 2 ? 0x5a5a66 : 0x101014); });
});

const APP: Appearance = { skin: 0xe8dccc, hair: 0x18120e, hairStyle: 'short', face: 2, build: 'slim', height: 1.07, bodyShape: 0.05, eyeColor: 0x2a2622, facialHair: 'none', freckles: 0, scars: 0, age: 0 };
const OUTFIT: Outfit = {
  torso: { tex: 'c_uniform', color: 0xa01c26, sleeve: 'long' }, legs: { tex: 'c_slacks', color: 0x16161c }, legsKind: 'pants',
  feet: { tex: 'c_shoes_dress', color: 0x0e0e12 }, hands: { tex: 'c_gloves', color: 0xf4f2ea }, cond: { pale: 1, dirt: 0, expr: '' },
};
const VOICE = { base: 210, wave: 'pulse', duty: 0.12, wobble: 0.25, range: 3, bits: 4, vol: 0.6, grain: 'vg_light' } as unknown as ChipVoice;
const say = (c: Creature, text: string) => stripSay(text, 'THE LOBBY BOY', VOICE, c, undefined, 0.75);
const WALK = 1.15, RUN = 3.9;

// ------------------------------------------------------------------ the parts
const GEO = new Map<string, THREE.BufferGeometry>();
function geo(k: string, f: (mb: ModelBuilder) => void): THREE.BufferGeometry { let g = GEO.get(k); if (!g) { const mb = new ModelBuilder(); f(mb); g = mb.build(); GEO.set(k, g); } return g; }
const hatGeo = () => geo('hat', (mb) => {
  mb.cylinder(0, 0, 0, 0.068, 0.075, 16, 'lb_felt', { rTop: 0.064 });
  mb.cylinder(0, 0.004, 0, 0.0695, 0.024, 16, 'lb_braid', { caps: false });
  mb.cylinder(0, 0.075, 0, 0.064, 0.004, 16, 'lb_felt', { color: 0xd0d0d0 });
  // a gold button on top, the strap down under the chin
  mb.sphere(0, 0.082, 0, 0.011, 6, 4, 'ht_brass');
  mb.box(0.066, -0.05, 0, 0.006, 0.1, 0.012, 'lb_patent');
  mb.box(-0.066, -0.05, 0, 0.006, 0.1, 0.012, 'lb_patent');
});
const buttonsGeo = () => geo('btn', (mb) => { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) mb.sphere(s * 0.034, -i * 0.05, 0, 0.0085, 6, 4, 'ht_brass'); });
const keysGeo = () => geo('keys', (mb) => {
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mb.box(Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0, 0.018, 0.007, 0.007, 'ht_brass'); }
  for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.014; mb.box(x, -0.062 - (k % 2) * 0.01, 0.004, 0.007, 0.06, 0.004, 'ht_brass'); }
});

interface BoyRig extends Rig { hr: HumanRig; m: Record<string, number> }
const POOL: BoyRig[] = [];
function newRig(): BoyRig {
  const hr = new HumanRig(APP, worldMaterial({}));
  // eyes too wide and too round, never quite blinking
  hr.ggOverrides = { eyeW: 1.16, eyeH: 1.42, eyeGap: 1.12 };
  hr.setOutfit(OUTFIT);
  hr.setExpression('grin');
  (hr.skin as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group();
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); body.add(hr.root);
  const mat = worldMaterial({});
  const mesh = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, mat); o.castShadow = true; (o as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group(); return o; };
  // the hat sits cocked on the crown
  const hg = hr.segmentMesh('head').geometry; hg.computeBoundingBox();
  const bb = hg.boundingBox!;
  const hat = mesh(hatGeo()); hat.position.set(0.012, bb.max.y - 0.03, (bb.min.z + bb.max.z) / 2 - 0.004); hat.rotation.set(-0.08, 0, -0.2); hr.j.head.add(hat);
  const cg = hr.segmentMesh('chest').geometry; cg.computeBoundingBox();
  const btn = mesh(buttonsGeo()); btn.position.set(0, (cg.boundingBox!.max.y) * 0.72, cg.boundingBox!.max.z - 0.004); hr.j.chest.add(btn);
  const keys = mesh(keysGeo()); keys.position.set(0.17, -0.03, 0.03); keys.rotation.y = 1.25; hr.j.hips.add(keys);
  return { root, body, parts: { ...hr.j }, headY: 1.9, hr, m: {} };
}
function buildPooled(): Rig {
  for (const r of POOL) if (!r.root.parent) { r.root.userData = {}; r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.body.visible = true; r.m = {}; return r; }
  const r = newRig(); POOL.push(r); return r;
}
export function buildLobbyBoy(): BoyRig { return newRig(); }

// ------------------------------------------------------------------ the pose
export type BoyMode = 'walk' | 'knock' | 'chase' | 'grab' | 'stand';
const sm = (ud: Record<string, number>, k: string, to: number, rate: number, dt: number) => (ud[k] = (ud[k] ?? to) + (to - (ud[k] ?? to)) * Math.min(1, dt * rate));
const add = (P: HPose, j: string, x: number, y = 0, z = 0) => { const a = (P as Record<string, number[] | undefined>)[j] ?? [0, 0, 0]; (P as Record<string, number[]>)[j] = [a[0] + x, a[1] + y, a[2] + z]; };
const put = (P: HPose, j: string, x: number, y = 0, z = 0) => { (P as Record<string, number[]>)[j] = [x, y, z]; };
export interface BoyDrive { t: number; dt: number; md: BoyMode; mt: number; speed: number; lookYaw: number }

export function poseLobbyBoy(R: BoyRig, d: BoyDrive) {
  const ud = R.m, t = d.t, dt = Math.min(0.05, Math.max(0, d.dt)), hr = R.hr;
  const kn = sm(ud, 'kn', d.md === 'knock' ? 1 : 0, 6, dt), ch = sm(ud, 'ch', d.md === 'chase' ? 1 : 0, 5, dt), gb = sm(ud, 'gb', d.md === 'grab' ? 1 : 0, 7, dt);
  const inp = {
    speed: d.speed * (d.md === 'chase' ? 1 : 1.25), stance: 'stand', full: '', action: '', actionT: 0, actionDur: 1,
    twoHanded: false, limp: 0, tired: 0, panic: ch * 0.4, cold: 0, aimPitch: 0, holdingLight: false, holding: false,
    lookYaw: 0, fidget: false, exhausted: 0, hasPack: false,
  } as unknown as AnimInput;
  const P = hr.anim.update(dt, inp) as HPose;
  // he walks bolt upright, arms dead straight at his sides, the gloves flat against the seams of the trousers
  const still = 1 - Math.max(ch, gb, kn);
  for (const [s, k] of [['L', 1], ['R', -1]] as const) {
    const ua = (P as Record<string, number[] | undefined>)['uarm' + s] ?? [0, 0, 0];
    put(P, 'uarm' + s, ua[0] * (1 - still * 0.85), 0, k * 0.06 * still + ua[2] * (1 - still));
    put(P, 'farm' + s, -0.05 * still, 0, 0);
    put(P, 'hand' + s, 0, 0, 0);
  }
  add(P, 'spine', -0.05 * still, 0, 0);
  // the head laid over on his shoulder, always; turned to whoever he is looking at
  const tilt = 0.42 + Math.sin(t * 0.31) * 0.04;
  add(P, 'neck', 0.05, d.lookYaw * 0.45, tilt * 0.6);
  add(P, 'head', -0.06 + ch * 0.12, d.lookYaw * 0.4, tilt * 0.55);
  // the knock: the right hand up at the door, three raps, a pause, three more
  if (kn > 0.01) {
    const ph2 = d.mt % 1.9, rap = ph2 < 0.75 ? Math.max(0, Math.sin((ph2 / 0.25) * Math.PI)) : 0;
    add(P, 'uarmR', -1.25 * kn, 0, -0.2 * kn);
    add(P, 'farmR', (-1.05 - rap * 0.35) * kn, 0, 0);
    add(P, 'handR', -0.25 * kn, 0, 0);
    add(P, 'head', 0.12 * kn, 0, 0.1 * kn);
    P.gripR = 0.9 * kn;
  }
  // running: both arms straight out in front, hands open, the body pitched in
  if (ch > 0.01 || gb > 0.01) {
    const a = Math.max(ch, gb);
    for (const [s, k] of [['L', 1], ['R', -1]] as const) {
      put(P, 'uarm' + s, -1.38 * a + Math.sin(t * 11 + k) * 0.06 * ch, 0, k * (0.08 + gb * 0.26));
      put(P, 'farm' + s, (-0.1 - gb * 0.75) * a, 0, 0);
    }
    add(P, 'chest', 0.1 * ch + 0.08 * gb, 0, 0);
    P.gripL = gb * 0.85; P.gripR = gb * 0.85;
  }
  P.blink = 0;
  hr.applyPose(P);
  hr.faceTick(dt);
}

// ------------------------------------------------------------------ the game side
type BoyNet = { md?: BoyMode; t0?: number; tg?: string | null };
const nOf = (c: Creature) => netOf(c) as BoyNet;
function setMd(c: Creature, md: BoyMode) { const n = net(c) as BoyNet; if (n.md !== md) { n.md = md; n.t0 = G.time; } }

function animateBoy(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as BoyRig, n = nOf(c);
  const md = n.md ?? 'walk';
  if (R.m.exp !== 1) { R.m.exp = 1; R.hr.setExpression('grin'); }
  const p = G.local;
  let ly = 0;
  if (p && p.zoneKey === c.zoneKey && Math.hypot(p.x - c.x, p.z - c.z) < 12) {
    const a = Math.atan2(p.z - c.z, p.x - c.x) - c.facing;
    ly = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(a), Math.cos(a))));
  }
  // (the rig faces +z; a positive yaw on the head turns it to its left, which is -angle in the world's x/z)
  const sp = md === 'chase' ? RUN : md === 'walk' ? Math.min(WALK, Math.hypot(c.vx, c.vz) || c.speed || 0) : 0;
  poseLobbyBoy(R, { t, dt, md, mt: Math.max(0, G.time - (n.t0 ?? G.time)), speed: sp, lookYaw: -ly * clamp01(1 - Math.abs(ly) / 2.2) });
}

const ringOf = (z: Zone): [number, number][] => ((z.meta?.hotel as { ring?: [number, number][] } | undefined)?.ring ?? []);
const doorsOf = (z: Zone): HotelDoor[] => ((z.meta?.hotel as { doors?: HotelDoor[] } | undefined)?.doors ?? []);
const KNOCK_LINES = ['Turndown service.', 'Is the guest asleep?', 'Goodnight, then.', 'Sleep tight.'];
const CHASE_LINES = ['Out of your room?', 'She will want to see you.', 'Back to bed, guest.'];

function thinkBoy(c: Creature, dt: number): boolean {
  const n = net(c) as BoyNet, m = c.mem;
  m.persistent = true; m.noCap = true;
  const z = zoneOf(c);
  if (!z) return true;
  const ring = ringOf(z);
  const p = G.local as Player | null;
  const md = n.md ?? 'walk';
  const mt = G.time - (n.t0 ?? G.time);
  c.setState(md === 'chase' ? 'chase' : md === 'grab' ? 'attack' : 'wander');
  // morning: he goes back to the lift and is gone
  if (m.leave && md !== 'grab') {
    const L = m.leave as { x: number; z: number };
    if (CS().moveTo(c, z, L.x, L.z, WALK * 1.3, dt, 0.6) || G.time - (m.leaveT ?? G.time) > 40) { playAt('elevator_ding', c, 0.6, 22); CS().remove(c); }
    setMd(c, 'walk');
    return true;
  }
  if (md === 'grab') {
    // he holds it for her, and lets go when she has it
    stop(c);
    if (p) faceTo(c, p.x, p.z);
    if (mt > 9 || !p || p.body.dead) { if (mt > 4) setMd(c, 'walk'); }
    return true;
  }
  const here = !!p && p.zoneKey === c.zoneKey && !p.body.dead;
  const hid = here && hiddenIn(p);
  const d = here ? Math.hypot(p!.x - c.x, p!.z - c.z) : 1e9;
  // ---- seeing the guest out of its room
  const sees = here && !hid && d < 15 && lineOfSightB(z, c.x, c.z, p!.x, p!.z) && (d < 3 || Math.cos(Math.atan2(p!.z - c.z, p!.x - c.x) - c.facing) > -0.2);
  // the house tells him, after a while (a guest that never went to its room)
  const told = here && !hid && isNight() && G.time > (m.huntAt ?? Infinity);
  if (md === 'chase') {
    if (sees || told) { m.lost = 0; m.lx = p!.x; m.lz = p!.z; } else m.lost = (m.lost ?? 0) + dt;
    if (hid) {
      // it got into its room and shut the door: he goes and knocks
      m.knockDoor = houseState().door; setMd(c, 'walk'); m.angry = 1;
      return true;
    }
    if (here && d < 0.95) {
      setMd(c, 'grab'); stop(c);
      playAt('dmg_grab', c, 1, 20); playAt('tim_giggle_mad', c, 0.8, 24);
      say(c, 'Got you.');
      devour(p!, 'room', c.id);
      return true;
    }
    if (m.lost > 5) { setMd(c, 'walk'); return true; }
    const gx = m.lost > 0 ? m.lx : p!.x, gz = m.lost > 0 ? m.lz : p!.z;
    CS().moveTo(c, z, gx, gz, RUN, dt, 0.5);
    if ((m.stepT = (m.stepT ?? 0) - dt) <= 0) { m.stepT = 0.28; playAt('step_carpet', c, 0.9, 26, 1.15); }
    return true;
  }
  if (sees || told) {
    setMd(c, 'chase'); m.lost = 0;
    playAt('tim_giggle', c, 0.85, 30); playAt('dread_hit', c, 0.6, 30);
    say(c, CHASE_LINES[Math.floor(Math.random() * CHASE_LINES.length)]);
    return true;
  }
  // ---- knocking at a door
  if (md === 'knock') {
    stop(c);
    const kd = m.kd as { x: number; z: number; f: number; mine: boolean } | undefined;
    if (kd) c.targetFacing = kd.f;
    const raps = Math.floor(mt / 1.9);
    const ph2 = mt % 1.9;
    if (ph2 < 0.75) { const k = Math.floor(ph2 / 0.25); if (k !== m.lastRap) { m.lastRap = k; playAt(m.angry ? 'door_locked' : 'knock', c, m.angry ? 0.9 : 0.75, 24, 1 + k * 0.03); } } else m.lastRap = -1;
    if (kd?.mine && !m.said && mt > 0.9) { m.said = 1; say(c, m.angry ? 'I know you are in there.' : KNOCK_LINES[Math.floor(Math.random() * KNOCK_LINES.length)]); }
    if (raps >= (kd?.mine ? 2 : 1)) { setMd(c, 'walk'); m.kd = null; m.said = 0; m.angry = 0; m.nextKnock = G.time + 8 + Math.random() * 10; }
    return true;
  }
  // ---- the round: the ring, clockwise, at a slow even walk
  if (!ring.length) { stop(c); return true; }
  if (m.knockDoor) {
    const dd = m.knockDoor as { x: number; y: number; side: 0 | 1 };
    // stand in the corridor in front of the door
    const door = doorsOf(z).find((q) => { const e = doorEdge(q); return e.x === dd.x && e.y === dd.y && e.side === dd.side; });
    const fx = door ? door.x + 0.5 : dd.x + 0.5, fz = door ? door.y + 0.5 : dd.y + 0.5;
    if (CS().moveTo(c, z, fx, fz, WALK * 1.4, dt, 0.35)) {
      const f = door ? Math.atan2(door.iy, door.ix) : c.facing;
      m.kd = { x: fx, z: fz, f, mine: true }; m.knockDoor = null; setMd(c, 'knock');
    }
    return true;
  }
  if (m.ci === undefined) {
    let bi = 0, bd = 1e9;
    for (let i = 0; i < ring.length; i++) { const q = Math.hypot(ring[i][0] - c.x, ring[i][1] - c.z); if (q < bd) { bd = q; bi = i; } }
    m.ci = (bi + 1) % ring.length;
  }
  const [gx, gz] = ring[m.ci];
  if (CS().moveTo(c, z, gx, gz, WALK, dt, 0.5)) m.ci = (m.ci + 1) % ring.length;
  setMd(c, 'walk');
  if ((m.stepT = (m.stepT ?? 0) - dt) <= 0) { m.stepT = 0.55; playAt('step_carpet', c, 0.55, 18, 1.2); if (Math.random() < 0.3) playAt('tc_key', c, 0.35, 14, 1.3); }
  // a door beside him: the guest's own (the guest inside, door shut) always; another now and then
  const st = houseState();
  if (G.time > (m.nextKnock ?? 0)) {
    for (const q of doorsOf(z)) {
      if (q.kind !== 'room' || Math.hypot(q.x + 0.5 - c.x, q.y + 0.5 - c.z) > 0.7) continue;
      const e = doorEdge(q);
      const mine = !!st.door && e.x === st.door.x && e.y === st.door.y && e.side === st.door.side;
      if (mine ? !hid : Math.random() > 0.35) { m.nextKnock = G.time + 3; break; }
      m.kd = { x: q.x + 0.5, z: q.y + 0.5, f: Math.atan2(q.iy, q.ix), mine };
      stop(c); setMd(c, 'knock');
      break;
    }
  }
  // the guest's door, when it is in there: he makes for it
  if (hid && st.door && !m.visited) { m.visited = 1; m.knockDoor = st.door; }
  return true;
}

/** the house: he comes up in the lift (at x, z) */
export function sendLobbyBoy(zk: string, x: number, z: number, huntIn = 30): Creature | null {
  const cs = CS(); if (!cs) return null;
  for (const o of cs.creatures.values()) if (o.zoneKey === zk && o.sp.key === 'lobby_boy') cs.remove(o);
  const c = cs.spawn('lobby_boy', zk, x, z);
  if (!c) return null;
  c.mem.persistent = true; c.mem.noCap = true; c.mem.huntAt = G.time + huntIn;
  setMd(c, 'walk');
  playAt('elevator_ding', c, 0.9, 40);
  return c;
}
/** the house: morning, he goes back to the lift */
export function recallLobbyBoy(zk: string, x: number, z: number) {
  for (const c of CS()?.creatures?.values?.() ?? []) if (c.zoneKey === zk && c.sp.key === 'lobby_boy' && !c.mem.leave) { c.mem.leave = { x, z }; c.mem.leaveT = G.time; }
}
export function lobbyBoyIn(zk: string): Creature | null {
  for (const c of CS()?.creatures?.values?.() ?? []) if (c.zoneKey === zk && c.sp.key === 'lobby_boy' && !c.dead) return c;
  return null;
}

const BOY = def({
  key: 'lobby_boy', name: 'The Lobby Boy', code: 'HT-01 // NIGHT PORTER', temperament: 'neutral', threat: 4,
  rule: { name: 'IN YOUR ROOM BY NIGHT', text: 'He comes up in the lift when the night bell goes and walks the halls till morning, knocking on doors. Be in your own room with the door shut and he knocks, says goodnight and goes on. Be anywhere else and he runs you down and holds you for the Manager.', tell: 'The lift dings after the night bell. Keys jingling, coming round the corner.' },
  hp: 9999, walk: WALK, run: RUN, turn: 7, radius: 0.3, height: 1.9, sight: 15, fov: 3.4, hearing: 8,
  zones: ['hotel'], weight: 0, maxPerZone: 1, diet: 'none',
  flags: { immortal: true, noCorpse: true },
  sounds: { idle: 'tc_key', alert: 'tim_giggle', hurt: 'tim_giggle_mad' },
  scan: {
    cls: 'Remnant / staff (the Halcyon)',
    notes: [
      'Wears the hotel\'s night porter uniform. Has worn it a long time. The grin does not change, whatever the face is doing behind it.',
      'Walks the corridor ring after the night bell, knocking on doors. Does not come into a guest room with the door shut.',
      'Sees a guest outside its room: runs, arms out, and holds it. The Manager comes for what he holds.',
      'Nothing hurts him. Be in your room.',
    ],
  },
  gore: { blood: 'none', flesh: 0xe8dccc, gib: false },
  build: buildPooled, animate: animateBoy, think: thinkBoy,
});
(BOY as unknown as { handlesSevered: boolean }).handlesSevered = true;
const GAL: BoyMode[] = ['walk', 'knock', 'chase', 'grab'];
BOY.animateGallery = (rig: Rig, t: number) => {
  const q = (new URLSearchParams(location.search).get('pose') || GAL[Math.floor(t / 4) % GAL.length]) as BoyMode;
  poseLobbyBoy(rig as BoyRig, { t, dt: 1 / 60, md: q, mt: t % 4, speed: q === 'walk' ? WALK : q === 'chase' ? RUN : 0, lookYaw: 0 });
};
