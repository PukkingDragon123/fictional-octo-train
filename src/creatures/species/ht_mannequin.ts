import * as THREE from 'three';
import { def, type Rig } from '../species';
import { G } from '../../game/G';
import { worldMaterial } from '../../gfx/materials';
import { HumanRig, type Appearance, type Outfit, type Pose as HPose, type LookPart } from '../../entities/humanRig';
import type { Creature } from '../creature';
import type { Player } from '../../entities/player';
import { CS, stop, creatureMenu } from '../behaviors_a';
import { net, netOf, playAt } from '../behaviors_b';
import { stripSay } from '../../game/hotelHouse';
import { createItem } from '../../items/factory';
import { hasItemDef, itemDef } from '../../items/item';
import { bus } from '../../core/events';
import { defQuest } from '../../game/quests';
import type { QuestX } from '../../missions/questRuntime';
import type { ChipVoice } from '../../social/chipVoice';
import type { Zone } from '../../world/zone';

// =====================================================================================
// THE GUEST (round 33) — a shop mannequin in the Courtyard Gallery of the Halcyon,
// standing at the long windows over the courtyard as if it had a room here. It is
// dressed differently on every run (a new unit, a new set of clothes off whoever left
// them), and it wants things fetched: ice, a towel from the pool, soap, a room key.
// Every errand is a quest on the board (manual, handed out by it); every errand run
// counts for the Halcyon contract (src/game/contracts.ts 'errand': bus 'hotelErrand').
// It does not move while it is watched. It is never quite where it was.
// =====================================================================================

const VOICE = { base: 150, wave: 'square', duty: 0.5, wobble: 0, range: 2, bits: 2, vol: 0.55, grain: 'vg_robot' } as unknown as ChipVoice;
const say = (c: Creature | null, text: string) => stripSay(text, 'THE GUEST', VOICE, c, undefined, 0.7);

// ------------------------------------------------------------------ the run's clothes
/** a new set of clothes every run (a death or a new game rolls it) */
let runSeed = (Math.random() * 1e9) | 0;
bus.on('death', (p: unknown) => { if (p && p === G.local) runSeed = (Math.random() * 1e9) | 0; });
bus.on('newGame', () => { runSeed = (Math.random() * 1e9) | 0; });
const rnd = (s: number, i: number) => { const v = Math.sin(s * 0.000731 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
const pick = <T,>(s: number, i: number, a: readonly T[]): T => a[Math.floor(rnd(s, i) * a.length) % a.length];
const PLASTIC = [0xf2eee6, 0xe8dccc, 0xd8c6b0, 0x2c2826, 0xc8c2b8] as const;
const CLOTH = [0x8a1e2a, 0x1e3a5a, 0x2a4a32, 0xd8c8a0, 0x101014, 0xe8e4dc, 0x6a3a7a, 0xc8781e, 0x3a6a8a, 0x7a5a3a, 0xc84a6a, 0x4a4a52] as const;
const TOPS = ['c_blouse', 'c_sweater', 'c_shirt_button', 'c_shirt_stripe', 'c_shirt', 'c_hoodie', 'c_pajama', 'c_uniform'] as const;
const OUTER = ['', '', 'c_coat', 'c_jacket', 'c_jacket_leather', 'c_labcoat'] as const;
const BOTTOMS: [string, Outfit['legsKind']][] = [['c_skirt', 'skirt'], ['c_slacks', 'pants'], ['c_jeans', 'pants'], ['c_shorts', 'shorts'], ['c_sweatpants', 'pants'], ['c_skirt', 'skirt']];
const FEET = ['c_shoes_dress', 'c_shoes_sneaker', 'c_shoes_boot', 'c_shoes_dress', ''] as const;
export interface GuestLook { app: Appearance; outfit: Outfit; plastic: number; fem: number }
export function guestLook(s: number): GuestLook {
  const plastic = pick(s, 1, PLASTIC), fem = rnd(s, 2) < 0.55 ? 0.85 : 0.1;
  const app: Appearance = { skin: plastic, hair: 0x202020, hairStyle: 'bald', face: Math.floor(rnd(s, 3) * 6), build: fem > 0.5 ? 'slim' : 'average', height: 1.03, bodyShape: fem, eyeColor: plastic, facialHair: 'none', age: 0 };
  const col = (i: number) => pick(s, 10 + i, CLOTH);
  const lp = (tex: string, i: number, extra: Partial<LookPart> = {}): LookPart => ({ tex, color: col(i), ...extra });
  const [bt, bk] = pick(s, 5, BOTTOMS);
  const outer = pick(s, 6, OUTER), feet = pick(s, 7, FEET);
  const o: Outfit = {
    torso: lp(pick(s, 4, TOPS), 0, { sleeve: rnd(s, 8) < 0.3 ? 'short' : 'long' }),
    legs: lp(bt, 1), legsKind: bk,
    cond: { dirt: 0, pale: 0, expr: '' },
  };
  if (outer) o.torsoOuter = lp(outer, 2, { sleeve: 'long' });
  if (feet) o.feet = lp(feet, 3);
  if (rnd(s, 9) < 0.35) o.eyes = { tex: 'c_glasses', color: 0x1a1a1a, item: rnd(s, 15) < 0.5 ? 'sunglasses' : 'glasses' };
  return { app, outfit: o, plastic, fem };
}

// ------------------------------------------------------------------ the body
interface GuestRig extends Rig { hr: HumanRig; m: Record<string, number>; seed: number }
const POOL: GuestRig[] = [];
function dress(R: GuestRig, s: number) {
  if (R.seed === s) return;
  R.seed = s;
  const L = guestLook(s);
  R.hr.ggOverrides = { mannequin: true, plastic: L.plastic, hairStyle: 'none', bust: L.fem > 0.5 ? 0.6 : 0 };
  R.hr.setAppearance(L.app);
  R.hr.setOutfit(L.outfit);
  R.hr.setExpression('neutral');
}
function newRig(s: number): GuestRig {
  const L = guestLook(s);
  const hr = new HumanRig(L.app, worldMaterial({}));
  hr.ggOverrides = { mannequin: true, plastic: L.plastic, hairStyle: 'none', bust: L.fem > 0.5 ? 0.6 : 0 };
  hr.setOutfit(L.outfit);
  hr.setExpression('neutral');
  (hr.skin as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group();
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); body.add(hr.root);
  return { root, body, parts: { ...hr.j }, headY: 1.75, hr, m: {}, seed: s };
}
function buildPooled(): Rig {
  for (const r of POOL) if (!r.root.parent) { r.root.userData = {}; r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.body.visible = true; r.m = {}; return r; }
  const r = newRig(runSeed); POOL.push(r); return r;
}
export function buildGuest(seed = runSeed): GuestRig { return newRig(seed); }
export function dressGuest(R: GuestRig, seed: number) { dress(R, seed); }

// three stiff shop-window poses; it changes between them only when nobody is looking
const put = (P: HPose, j: string, x: number, y = 0, z = 0) => { (P as Record<string, number[]>)[j] = [x, y, z]; };
export function poseGuest(R: GuestRig, pose: number, headYaw: number, dt: number) {
  const P: HPose = {};
  put(P, 'hips', 0, 0, 0); put(P, 'spine', 0.02, 0, 0); put(P, 'chest', 0, 0, 0);
  put(P, 'thighL', -0.02, 0, 0.05); put(P, 'thighR', 0.02, 0, -0.05); put(P, 'shinL', 0.03, 0, 0); put(P, 'shinR', 0.03, 0, 0);
  if (pose === 0) {
    // a hand flat on the glass, the other at its side
    put(P, 'uarmR', -1.15, 0, -0.15); put(P, 'farmR', -0.55, 0, 0); put(P, 'handR', -0.9, 0, 0);
    put(P, 'uarmL', 0.05, 0, 0.12); put(P, 'farmL', -0.1, 0, 0);
    put(P, 'neck', 0.12, 0, 0); put(P, 'head', 0.18, 0, 0.05);
  } else if (pose === 1) {
    // a hand on the hip, weight on one leg, chin up
    put(P, 'uarmL', 0.15, 0, 0.62); put(P, 'farmL', -1.6, 0, 0); put(P, 'handL', 0, 0.3, 0);
    put(P, 'uarmR', 0.06, 0, -0.1); put(P, 'farmR', -0.12, 0, 0);
    put(P, 'hips', 0, 0.06, -0.06); put(P, 'thighL', -0.06, 0, 0.12);
    put(P, 'neck', -0.08, 0, -0.06); put(P, 'head', -0.12, 0, 0);
  } else {
    // both hands together at the waist, as if waiting to be served
    put(P, 'uarmL', -0.3, 0, 0.12); put(P, 'farmL', -1.15, 0, 0.1); put(P, 'uarmR', -0.3, 0, -0.12); put(P, 'farmR', -1.15, 0, -0.1);
    put(P, 'neck', 0.06, 0, 0.1); put(P, 'head', 0.04, 0, 0.12);
  }
  // the head turns to the unit: a few hard clicks, not a sweep
  const h = (P as Record<string, number[]>).head;
  (P as Record<string, number[]>).head = [h[0], h[1] + headYaw, h[2]];
  P.rootY = 0; P.blink = 0; P.gripL = 0.15; P.gripR = 0.15;
  R.hr.applyPose(P);
  R.hr.faceTick(dt);
}

function animateGuest(rig: Rig, c: Creature, _t: number, dt: number) {
  const R = rig as GuestRig, n = netOf(c) as { seed?: number; pose?: number };
  dress(R, n.seed ?? runSeed);
  const p = G.local;
  let want = 0;
  if (p && p.zoneKey === c.zoneKey && Math.hypot(p.x - c.x, p.z - c.z) < 4.5) {
    const a = Math.atan2(p.z - c.z, p.x - c.x) - c.facing;
    want = -Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(a), Math.cos(a))));
  }
  // quantised: it clicks round in steps (and every step is a click of plastic)
  const step = Math.round(want / 0.32) * 0.32;
  if (R.m.hy === undefined) R.m.hy = step;
  if (Math.abs(step - R.m.hy) > 0.01) { R.m.clickT = (R.m.clickT ?? 0) - dt; if (R.m.clickT <= 0) { R.m.clickT = 0.16; R.m.hy += Math.sign(step - R.m.hy) * 0.32; playAt('plastic_tap', c, 0.5, 10, 1.4); } }
  poseGuest(R, n.pose ?? 0, R.m.hy, dt);
}

function thinkGuest(c: Creature, dt: number): boolean {
  const n = net(c) as { seed?: number; pose?: number }, m = c.mem;
  m.persistent = true; m.noCap = true;
  stop(c); c.setState('idle');
  if (n.seed !== runSeed) n.seed = runSeed;
  // unwatched for a while: it has moved (a new pose, a step along the windows)
  if (!c.visibleToLocal) {
    m.unseen = (m.unseen ?? 0) + dt;
    if (m.unseen > 5 && !m.moved) {
      m.moved = 1;
      n.pose = ((n.pose ?? 0) + 1 + Math.floor(Math.random() * 2)) % 3;
      const home = c.home;
      const nx = home.x + (Math.random() - 0.5) * 6;
      c.x = Math.max(home.x - 4, Math.min(home.x + 4, nx));
      playAt('mannequin_knock', c, 0.5, 14);
    }
  } else { m.unseen = 0; m.moved = 0; }
  c.facing = c.targetFacing = Math.PI / 2;
  return true;
}

// ------------------------------------------------------------------ the errands
export interface Errand { id: string; item: string; ask: string; thanks: string; title: string }
export const ERRANDS: Errand[] = [
  { id: 'ice', item: 'ht_ice_bag', title: 'A Bucket of Ice', ask: 'Ice. From the machine, if you would.', thanks: 'Cold. Thank you.' },
  { id: 'towel', item: 'towel_item', title: 'A Towel from the Pool', ask: 'A towel. From the pool.', thanks: 'For when I swim.' },
  { id: 'soap', item: 'ht_soap', title: 'Hotel Soap', ask: 'Soap. They took mine.', thanks: 'Now I can wash.' },
  { id: 'key', item: 'ht_room_key', title: 'Any Room Key', ask: 'A key. Any room. I have none.', thanks: 'I will have a room now.' },
];
const nameOf = (k: string) => { try { return hasItemDef(k) ? itemDef(k).name : k; } catch { return k; } };
const QK = (e: Errand) => 'ht_err_' + e.id;
const FLAG = (e: Errand) => 'ht:err:' + e.id;
const flags = (): Set<string> => (G.missions?.flags as Set<string> | undefined) ?? new Set();
const qrt = () => G.missions?.quests as unknown as { questStatus?: (k: string) => string; acceptQuest?: (k: string) => boolean } | undefined;
/** the errand it is waiting on (taken and not done), or the next one to give */
export function guestErrand(): { e: Errand; taken: boolean } | null {
  for (const e of ERRANDS) {
    if (!hasItemDef(e.item) || flags().has(FLAG(e))) continue;
    const s = qrt()?.questStatus?.(QK(e)) ?? '';
    return { e, taken: s === 'active' || s === 'ready' };
  }
  return null;
}
const guestWhere = () => { const c = guestIn('hotel'); return c ? { zone: 'hotel', x: c.x, z: c.z, label: 'GUEST' } : null; };
for (const e of ERRANDS) {
  const q: QuestX = {
    key: QK(e), title: e.title, giver: 'THE GUEST', category: 'side', manual: true, voice: 'radio',
    desc: `The mannequin at the gallery windows over the courtyard wants something fetched: ${e.title.toLowerCase()}.`,
    objectives: [{ id: 'give', text: `Bring the Guest ${e.title.toLowerCase()}`, check: (mm) => mm.flags.has(FLAG(e)) }],
    where: guestWhere,
    reward: { rp: 2 },
  };
  defQuest(q);
}

function giveErrand(p: Player, c: Creature) {
  const g = guestErrand(); if (!g) { say(c, 'Nothing more. Thank you.'); return; }
  if (!g.taken) { qrt()?.acceptQuest?.(QK(g.e)); say(c, g.e.ask); playAt('mannequin_knock', c, 0.6, 12); return; }
  const it = p.allItems().find((i) => i.key === g.e.item);
  if (!it) { say(c, g.e.ask); return; }
  p.removeItem(it);
  bus.emit('inventoryChanged', p);
  try { G.missions?.set?.(FLAG(g.e)); } catch { /* missions optional */ }
  bus.emit('hotelErrand', { id: g.e.id, by: p.id });
  say(c, g.e.thanks);
  playAt('plastic_tap', c, 0.7, 12); playAt('mannequin_knock', c, 0.5, 12, 1.2);
}
creatureMenu('ht_mannequin', (p, c, opts) => {
  const g = guestErrand();
  if (!g) return;
  if (!g.taken) opts.push({ label: 'Ask what it wants', action: () => giveErrand(p, c) });
  else if (p.allItems().some((i) => i.key === g.e.item)) opts.push({ label: `Give ${nameOf(g.e.item)}`, action: () => giveErrand(p, c) });
});

// ------------------------------------------------------------------ in the gallery
export function guestIn(zk: string): Creature | null {
  for (const c of CS()?.creatures?.values?.() ?? []) if (c.zoneKey === zk && c.sp.key === 'ht_mannequin' && !c.dead) return c;
  return null;
}
/** the hotel: the Guest is at its window (spawned once per visit) */
export function ensureGuest(z: Zone) {
  const at = z.meta?.hotelGuest as [number, number] | undefined;
  if (!at || G.role === 'client' || guestIn(z.key)) return null;
  const c = CS()?.spawn?.('ht_mannequin', z.key, at[0], at[1]);
  if (!c) return null;
  c.home = { x: at[0], z: at[1] };
  c.facing = c.targetFacing = Math.PI / 2;
  (net(c) as { seed?: number }).seed = runSeed;
  return c;
}
bus.on('enterZone', (z: Zone) => { if (z?.key === 'hotel') setTimeout(() => { try { ensureGuest(z); } catch (e) { console.warn('guest', e); } }, 0); });

const GUEST = def({
  key: 'ht_mannequin', name: 'The Guest', code: 'HT-02 // LONG-STAY GUEST', temperament: 'neutral', threat: 1,
  rule: { name: 'IT WANTS THINGS', text: 'A shop mannequin at the gallery windows, dressed in somebody\'s clothes. It asks for things: ice, a towel, soap, a key. Bring them. It never moves while it is watched.', tell: 'A click of plastic behind you.' },
  hp: 9999, walk: 0, run: 0, turn: 0, radius: 0.3, height: 1.8, sight: 6, fov: 6.3, hearing: 2,
  zones: ['hotel'], weight: 0, maxPerZone: 1, diet: 'none',
  flags: { immortal: true, noCorpse: true },
  sounds: { idle: 'plastic_tap', alert: 'mannequin_knock', hurt: 'plastic_tap' },
  scan: {
    cls: 'Remnant / object (the Halcyon)',
    notes: [
      'A display mannequin, moulded plastic, seams at the joints. Dressed in clothes that do not belong to it; they are different every time.',
      'Stands at the gallery windows over the courtyard. Asks for things to be fetched, and pays in the Institute\'s favour.',
      'Does not move while observed. Has been logged in eleven positions along those windows.',
    ],
  },
  gore: { blood: 'none', flesh: 0xe8dccc, gib: false },
  build: buildPooled, animate: animateGuest, think: thinkGuest,
});
(GUEST as unknown as { handlesSevered: boolean }).handlesSevered = true;
GUEST.animateGallery = (rig: Rig, t: number) => { poseGuest(rig as GuestRig, Math.floor(t / 3) % 3, 0, 1 / 60); };

// dev: a new set of clothes now (the shots: the Guest in two outfits)
if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  (window as unknown as { __guest: unknown }).__guest = {
    reroll(s?: number) { runSeed = s ?? ((Math.random() * 1e9) | 0); const c = guestIn('hotel'); if (c) (net(c) as { seed?: number }).seed = runSeed; return runSeed; },
    spawn() { const z = G.zones?.get('hotel') as Zone | undefined; return z ? !!ensureGuest(z) : false; },
    errand: () => guestErrand(),
    give(p = G.local) { const c = guestIn('hotel'); if (c && p) giveErrand(p, c); return guestErrand(); },
    item(k: string) { const p = G.local; if (!p) return false; p.inv.add(createItem(k)); bus.emit('inventoryChanged', p); return true; },
    look: () => guestLook(runSeed),
  };
}
