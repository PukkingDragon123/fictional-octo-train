import * as THREE from 'three';
import { def, part, newRig, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { ph } from '../../gfx/pixel';
import { rod } from '../../content/furniture/b_common';
import type { Creature } from '../creature';
import type { Player } from '../../entities/player';
import { CS, zoneOf, stop, faceTo, creatureMenu } from '../behaviors_a';
import { net, netOf, playAt, dropGift, walkable } from '../behaviors_b';
import { hitPlayer } from '../kit/oddkit';
import { bus } from '../../core/events';
import { ksSay, ksOffend, ksWarded, KS_HOOKS, KS_ZONE } from '../../game/kisaragi';

// =====================================================================================
// THE KAPPA (round 37): the pond's inhabitant at the south end of Kisaragi. Child-sized, green and wet, a
// tortoise's shell on its back, a yellow beak, and on its crown the dish (sara) of water that is its strength.
// It comes up out of the shallows to anyone who walks the pond's bank and bows. Bow back (the bow emote, or
// "Bow" on it): it bows deeper, the water runs out of its dish, and it is weak and polite for the rest of
// the visit, and gives back something it took from somebody else. Do not bow, or turn your back on it, and
// it is insulted: the first time it spits pond water and warns; the second time it takes the unit by the
// ankle into the deep water (src/game/kisaragi.ts ksOffend 'kappa'). A cucumber left in its shrine on the
// north bank keeps it friendly (the ward).
// =====================================================================================

addTextureModule(() => {
  const A = atlas();
  A.add('c_yk_kappa', 16, 16, (pc) => {
    pc.each((x, y) => {
      const n = ph(x, y, 9401), sp = ph(x >> 1, y >> 1, 9403);
      pc.set(x, y, sp < 0.12 ? 0x2a4a22 : n < 0.25 ? 0x4a7a3a : n > 0.85 ? 0x7aa858 : 0x5a8a44);
    });
  });
  A.add('c_yk_belly', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y % 3 === 0 ? 0x9a9a4a : ph(x, y, 9405) < 0.2 ? 0xb8b05a : 0xc8c070)); });
  // the shell: brown scutes with dark seams and moss at the rims
  A.add('c_yk_shell', 16, 16, (pc) => {
    pc.each((x, y) => {
      const hx = (x + ((y >> 2) % 2) * 2) % 4, hy = y % 4;
      const seam = hx === 0 || hy === 0;
      const n = ph(x, y, 9407);
      pc.set(x, y, seam ? 0x2a1a10 : n < 0.15 ? 0x4a6a2a : n < 0.4 ? 0x5a3a1e : 0x6a4626);
    });
  });
  A.add('c_yk_beak', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y === 4 ? 0x5a3a10 : ph(x, y, 9409) < 0.2 ? 0xc89a28 : 0xe0b438)); });
  A.add('c_yk_dish', 8, 8, (pc) => { pc.each((x, y) => { const r = Math.hypot(x - 3.5, y - 3.5); pc.set(x, y, r > 3.2 ? 0xd8d0b0 : r > 2.4 ? 0xf0ead0 : 0xe8e0c4); }); });
  A.add('c_yk_water', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y * 2) % 7 === 0 ? 0xe8fcff : ph(x, y, 9411) < 0.3 ? 0x6ac8e0 : 0x8ad8ec)); });
  A.add('c_yk_kpeye', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, (x === 1 || x === 2) && y >= 1 && y <= 2 ? 0x101008 : 0xf0d040)); pc.set(1, 1, 0xffffff); });
  A.add('c_yk_hair', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x % 2 === 0 ? 0x101810 : ph(x, y, 9413) < 0.5 ? 0x1a2a18 : 0x243a20)); });
});

// ------------------------------------------------------------------ the body
interface KRig extends Rig { m: Record<string, number> }
function buildKappa(): Rig {
  const R = newRig(1.0) as KRig; R.m = {};
  const hip = part(R, 'hip', R.body, [0, 0.42, 0], () => {});
  // a squat trunk: belly plate in front, shell behind
  part(R, 'trunk', hip, [0, 0, 0], (mb) => {
    mb.sphere(0, 0.2, 0, 0.21, 10, 7, 'c_yk_kappa', { sy: 1.3 });
    mb.sphere(0, 0.18, 0.06, 0.18, 9, 6, 'c_yk_belly', { sy: 1.25 });
    // the shell: a domed carapace with a rim
    mb.push(); mb.translate(0, 0.22, -0.09); mb.rotateX(-0.15); mb.scale(1, 1.25, 0.62);
    mb.sphere(0, 0, 0, 0.27, 12, 7, 'c_yk_shell');
    mb.pop();
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; mb.box(Math.cos(a) * 0.25, 0.22 + Math.sin(a) * 0.3, -0.12, 0.06, 0.06, 0.05, 'c_yk_shell'); }
  });
  const neck = part(R, 'neck', hip, [0, 0.42, 0.03], () => {});
  part(R, 'head', neck, [0, 0.02, 0], (mb) => {
    mb.sphere(0, 0.1, 0, 0.14, 10, 7, 'c_yk_kappa', { sy: 0.95 });
    // the beak: a yellow wedge, the upper bill hooked over
    mb.push(); mb.translate(0, 0.07, 0.12); mb.rotateX(0.2); mb.box(0, 0, 0.03, 0.12, 0.05, 0.1, 'c_yk_beak'); mb.box(0, -0.035, 0.025, 0.1, 0.03, 0.08, 'c_yk_beak', { color: 0xd8c090 }); mb.pop();
    // round staring eyes
    for (const s of [-1, 1]) { mb.sphere(s * 0.065, 0.14, 0.1, 0.035, 7, 5, 'c_yk_kpeye'); mb.box(s * 0.07, 0.185, 0.1, 0.06, 0.012, 0.03, 'c_yk_kappa', { color: 0x4a6a3a }); }
    // the fringe of hair around the dish
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; mb.push(); mb.translate(Math.cos(a) * 0.11, 0.2, Math.sin(a) * 0.11); mb.rotateY(-a); mb.rotateZ(0.6); mb.box(0, -0.05, 0, 0.03, 0.12, 0.012, 'c_yk_hair'); mb.pop(); }
    mb.cylinder(0, 0.2, 0, 0.095, 0.03, 12, 'c_yk_dish');
  });
  part(R, 'water', R.parts.head, [0, 0.232, 0], (mb) => { mb.cylinder(0, -0.006, 0, 0.082, 0.012, 12, 'c_yk_water', { emissive: 0.35 }); });
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'L' : 'R';
    const ua = part(R, 'uarm' + sd, hip, [s * 0.2, 0.33, 0.02], (mb) => { rod(mb, 0, 0, 0, s * 0.04, -0.2, 0.02, 0.035, 6, 'c_yk_kappa'); });
    const fa = part(R, 'farm' + sd, ua, [s * 0.04, -0.2, 0.02], (mb) => { rod(mb, 0, 0, 0, 0, -0.18, 0.04, 0.03, 6, 'c_yk_kappa'); });
    part(R, 'hand' + sd, fa, [0, -0.18, 0.04], (mb) => {
      // webbed fingers
      for (let k = -1; k <= 1; k++) rod(mb, 0, 0, 0, k * 0.03, -0.08, 0.03, 0.012, 4, 'c_yk_kappa');
      mb.box(0, -0.04, 0.012, 0.07, 0.07, 0.01, 'c_yk_kappa', { color: 0x8ab878 });
    });
    const th = part(R, 'thigh' + sd, hip, [s * 0.1, 0.02, 0], (mb) => { rod(mb, 0, 0, 0, s * 0.03, -0.2, 0.05, 0.05, 6, 'c_yk_kappa'); });
    const sh = part(R, 'shin' + sd, th, [s * 0.03, -0.2, 0.05], (mb) => { rod(mb, 0, 0, 0, 0, -0.2, -0.03, 0.04, 6, 'c_yk_kappa'); });
    part(R, 'foot' + sd, sh, [0, -0.2, -0.03], (mb) => { mb.box(0, 0, 0.05, 0.1, 0.025, 0.15, 'c_yk_kappa', { color: 0x6a9a50 }); for (let k = -1; k <= 1; k++) mb.box(k * 0.035, 0, 0.13, 0.02, 0.02, 0.04, 'c_yk_kappa'); });
  }
  return R;
}
const rot = (r: Rig, n: string, x: number, y = 0, z = 0) => { const o = r.parts[n]; if (o) o.rotation.set(x, y, z); };
function animateKappa(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as KRig, n = netOf(c) as { md?: string; full?: number }, m = R.m;
  const md = n.md ?? 'idle';
  const sp = Math.hypot(c.vx, c.vz);
  m.ph = (m.ph ?? 0) + dt * (sp * 7 + 0.4);
  const go = Math.min(1, sp / 0.8);
  const bowT = md === 'bow' ? 0.55 : md === 'spill' ? 1.1 : md === 'sit' ? 0.25 : 0;
  m.bow = (m.bow ?? 0) + (bowT - (m.bow ?? 0)) * Math.min(1, dt * 4);
  const angry = md === 'angry' || md === 'drag' ? 1 : 0;
  m.ang = (m.ang ?? 0) + (angry - (m.ang ?? 0)) * Math.min(1, dt * 6);
  const s = Math.sin(m.ph), cc = Math.cos(m.ph);
  // crouched and bandy: knees out, a wet waddle
  rot(R, 'hip', m.bow * 0.9 + 0.12, Math.sin(t * 0.8) * 0.06, s * 0.08 * go);
  rot(R, 'neck', -m.bow * 0.3 - m.ang * 0.3, Math.sin(t * 0.6 + 1) * 0.3 * (1 - m.bow), 0);
  rot(R, 'head', -0.1 - m.ang * 0.2, 0, Math.sin(t * 1.3) * 0.05);
  for (const [sd, sg] of [['L', -1], ['R', 1]] as const) {
    const sw = sg * s * go;
    rot(R, 'thigh' + sd, -0.5 - m.bow * 0.6 + sw * 0.5, 0, -sg * 0.25);
    rot(R, 'shin' + sd, 0.8 + m.bow * 0.3 + Math.max(0, sg * cc) * 0.5 * go, 0, 0);
    rot(R, 'foot' + sd, -0.3, 0, 0);
    // arms: hanging and swinging; bowing, hands on the thighs; angry, claws up
    rot(R, 'uarm' + sd, -sw * 0.5 - m.bow * 0.4 - m.ang * 1.6, 0, sg * (0.25 + m.ang * 0.3));
    rot(R, 'farm' + sd, -0.4 - m.ang * 0.9, 0, 0);
  }
  // the dish: full until it spills; while it bows the water tilts out
  const full = n.full ?? 1;
  const w = R.parts.water;
  if (w) { w.visible = full > 0.02; w.scale.set(1, Math.max(0.05, full), 1); w.rotation.z = Math.sin(t * 2) * 0.05; }
  R.body.position.y = md === 'sink' ? -Math.min(1.2, (m.sinkT = (m.sinkT ?? 0) + dt) * 0.9) : 0;
  if (md !== 'sink') m.sinkT = 0;
}

// ------------------------------------------------------------------ what it does
const pondOf = (z: ReturnType<typeof zoneOf>) => (z.meta?.kisaragi as { pond?: { cx: number; cy: number; rx: number; ry: number } } | undefined)?.pond ?? { cx: 66.5, cy: 52.5, rx: 10.5, ry: 8.5 };
/** a spot in the shallows on the pond's rim at angle a */
function rimAt(z: ReturnType<typeof zoneOf>, a: number, k = 0.86) { const P = pondOf(z); return { x: P.cx + Math.cos(a) * P.rx * k, z: P.cy + Math.sin(a) * P.ry * k }; }
function thinkKappa(c: Creature, dt: number): boolean {
  const n = net(c) as { md?: string; full?: number }, m = c.mem;
  m.persistent = true; m.noCap = true;
  const z = zoneOf(c), cs = CS(), p = G.local;
  const md = n.md ?? 'idle';
  m.mt = (m.mt ?? 0) + dt;
  const P = pondOf(z);
  const pd = p && p.zoneKey === c.zoneKey && !p.body.dead ? Math.hypot(p.x - c.x, p.z - c.z) : 99;
  // the unit on the bank: how far it is outside the pond's rim (0 at the water's edge)
  const onBank = p ? Math.hypot((p.x - P.cx) / (P.rx + 3), (p.z - P.cy) / (P.ry + 3)) < 1 : false;
  if (md === 'sink') { stop(c); if (m.mt > 2) { n.md = 'idle'; m.mt = 0; m.cool = 25; const r = rimAt(z, Math.random() * Math.PI * 2); c.x = r.x; c.z = r.z; } return true; }
  if (md === 'sit') { stop(c); if (p && pd < 12) faceTo(c, p.x, p.z); return true; }
  if (md === 'spill') { stop(c); n.full = Math.max(0, (n.full ?? 1) - dt * 0.8); if (m.mt > 2.2) { n.md = 'sit'; m.mt = 0; } return true; }
  if (md === 'angry') { stop(c); if (p) faceTo(c, p.x, p.z); if (m.mt > 2.4) { n.md = 'sink'; m.mt = 0; playAt('lifeguard_splash', c, 0.9, 16); } return true; }
  if (md === 'drag') { stop(c); return true; }
  m.cool = Math.max(0, (m.cool ?? 0) - dt);
  if (md === 'idle') {
    // paddling round the shallows; a unit on the bank brings it up
    if (!m.goal || Math.hypot(m.goal.x - c.x, m.goal.z - c.z) < 0.7 || m.mt > 14) { m.goal = rimAt(z, Math.random() * Math.PI * 2, 0.7 + Math.random() * 0.2); m.mt = 0; }
    cs.moveTo(c, z, m.goal.x, m.goal.z, 0.5, dt, 0.5);
    if (p && onBank && pd < 9 && m.cool <= 0) { n.md = 'come'; m.mt = 0; playAt('lifeguard_bubbles', c, 0.8, 12); }
    return true;
  }
  if (md === 'come') {
    if (!p || pd > 14 || !onBank) { n.md = 'idle'; m.mt = 0; return true; }
    if (pd > 2.3 && m.mt < 10) {
      // up to the edge of the water nearest the unit (it does not leave the pond)
      const a = Math.atan2((p.z - P.cy) / P.ry, (p.x - P.cx) / P.rx);
      const e = rimAt(z, a, 0.98);
      const tx = Math.hypot(p.x - e.x, p.z - e.z) < 2.6 ? p.x : e.x, tz = Math.hypot(p.x - e.x, p.z - e.z) < 2.6 ? p.z : e.z;
      cs.moveTo(c, z, tx, tz, 0.9, dt, 2.1);
      return true;
    }
    stop(c); faceTo(c, p.x, p.z);
    n.md = 'bow'; m.mt = 0; m.bowed = 0;
    playAt('lifeguard_splash', c, 0.4, 10, 1.4);
    ksSay(c, '...', 'THE KAPPA');
    bus.emit('kisaragiKappa', { phase: 'bow' });
    return true;
  }
  if (md === 'bow') {
    stop(c); if (p) faceTo(c, p.x, p.z);
    // it holds its bow, waiting; seven seconds, or the unit walking off, is an insult
    if (m.bowed) { kappaReturnBow(c, p); return true; }
    if (m.mt > 7 || pd > 7) {
      if (ksWarded('kappa')) { n.md = 'sink'; m.mt = 0; playAt('lifeguard_splash', c, 0.6, 12); return true; }
      kappaInsulted(c, p);
    }
    return true;
  }
  return true;
}
function kappaReturnBow(c: Creature, p: Player | null) {
  const n = net(c) as { md?: string; full?: number };
  n.md = 'spill'; c.mem.mt = 0;
  playAt('pour', c, 0.9, 10); setTimeout(() => playAt('lifeguard_splash', c, 0.5, 10, 1.5), 500);
  bus.emit('kisaragiRite', { kind: 'bow', ok: true });
  // a thank-you: something it took from somebody else, set down on the bank
  setTimeout(() => { try { dropGift(c, Math.random() < 0.5 ? 'jp_five_yen' : 'jp_omamori'); } catch { /* host only */ } }, 2400);
  if (p) bus.emit('think', p, 'The water ran out of its head.');
}
function kappaInsulted(c: Creature, p: Player | null) {
  const n = net(c) as { md?: string };
  const r = ksOffend('kappa', c);
  if (r === 'dry') { n.md = 'sink'; c.mem.mt = 0; return; }
  if (r === 'warn' || !p) {
    n.md = 'angry'; c.mem.mt = 0;
    playAt('arv_spit', c, 1, 12); playAt('lifeguard_splash', c, 0.7, 12);
    if (p && Math.hypot(p.x - c.x, p.z - c.z) < 4) { hitPlayer(c, p, 3, ['bruise'], 0.6); try { (p.body as unknown as { wet: number }).wet = Math.min(1, ((p.body as unknown as { wet: number }).wet ?? 0) + 0.5); } catch { /* no wet */ } }
    ksSay(c, 'Kekeke...', 'THE KAPPA');
    return;
  }
  // the second time: by the ankle into the deep water
  n.md = 'drag'; c.mem.mt = 0;
  kappaDrag(c, p);
}
/** the drag: the kappa takes the unit into the deepest water of the pond */
export function kappaDrag(c: Creature, p: Player) {
  const z = zoneOf(c), P = pondOf(z);
  playAt('dmg_grab', c, 1, 14); playAt('lifeguard_splash', c, 1, 18);
  bus.emit('think', p, 'Its hand round my ankle. Cold.');
  setTimeout(() => {
    if (p.body.dead) return;
    const tx = P.cx + (Math.random() - 0.5) * 2, tz = P.cy + (Math.random() - 0.5) * 2;
    try { G.placePlayer(p, c.zoneKey, Math.floor(tx), Math.floor(tz), 0); } catch { p.x = tx; p.z = tz; }
    c.x = tx + 0.6; c.z = tz;
    playAt('lifeguard_splash', c, 1, 20); playAt('lifeguard_bubbles', c, 1, 16);
    hitPlayer(c, p, 26, ['bite', 'bruise'], 0.2, ['foot_l', 'shin_l']);
    try { const b = p.body as unknown as { panic: number; stress: number }; b.panic = Math.min(100, (b.panic ?? 0) + 60); b.stress = Math.min(100, (b.stress ?? 0) + 30); } catch { /* body optional */ }
    bus.emit('kisaragiRite', { kind: 'bow', ok: false });
    const n = net(c) as { md?: string }; n.md = 'sink'; c.mem.mt = 0;
  }, 900);
}
/** the unit bowed (the emote, or the menu): to a kappa waiting on a bow, that is the answer */
export function kappaBowed(p: Player) {
  for (const c of CS()?.creatures?.values?.() ?? []) {
    if (c.sp.key !== 'yk_kappa' || c.zoneKey !== p.zoneKey || c.dead) continue;
    const n = netOf(c) as { md?: string };
    if (Math.hypot(p.x - c.x, p.z - c.z) > 6) continue;
    // facing it roughly: a bow with your back to it is no bow
    const a = Math.atan2(c.z - p.z, c.x - p.x) - p.facing;
    if (Math.cos(a) < 0.2) continue;
    if (n.md === 'bow') { c.mem.bowed = 1; return true; }
    if (n.md === 'come' || n.md === 'idle') { (net(c) as { md?: string }).md = 'bow'; c.mem.mt = 0; c.mem.bowed = 1; return true; }
  }
  return false;
}
creatureMenu('yk_kappa', (p, c, opts) => {
  const md = (netOf(c) as { md?: string }).md ?? '';
  if (md === 'bow' || md === 'come' || md === 'idle') opts.push({ label: 'Bow', action: () => { p.emote?.('bow'); bus.emit('emote', p, 'bow'); } });
  if (md === 'sit' && p.allItems().some((i) => i.key === 'jp_cucumber')) opts.push({ label: 'Give a cucumber', action: () => {
    const it = p.allItems().find((i) => i.key === 'jp_cucumber'); if (!it) return;
    p.removeItem(it); bus.emit('inventoryChanged', p); playAt('eat', c, 0.9, 8);
    bus.emit('kisaragiRite', { kind: 'offering', ok: true, at: 'kappa' });
    try { dropGift(c, 'jp_omamori'); } catch { /* host only */ }
  } });
});

export function spawnKappa(zk: string, x: number, z: number): Creature | null {
  const zz = G.zones?.get(zk);
  if (zz) {
    // the nearest open water tile (a rock or the reeds may stand on the spot asked for)
    let best: [number, number] | null = null;
    for (let r = 0; r <= 3 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const tx = Math.floor(x) + dx, ty = Math.floor(z) + dy;
      if (walkable(zz as never, tx, ty, true) && (zz as { floorAt: (x: number, y: number) => { water?: string } | null }).floorAt(tx, ty)?.water) { best = [tx + 0.5, ty + 0.5]; break; }
    }
    if (!best) return null;
    [x, z] = best;
  }
  const c = CS()?.spawn?.('yk_kappa', zk, x, z);
  if (!c) return null;
  c.mem.persistent = true; c.mem.noCap = true;
  (net(c) as { md?: string; full?: number }).md = 'idle'; (net(c) as { full?: number }).full = 1;
  return c;
}

const KAPPA = def({
  key: 'yk_kappa', name: 'The Kappa', code: 'KS-01 // KAPPA', temperament: 'neutral', threat: 4,
  rule: { name: 'BOW TO THE KAPPA', text: 'The pond\'s inhabitant comes up to anyone on the bank and bows. Bow back, facing it: the water runs out of the dish on its head and it is weak and polite after. Do not walk off, do not turn your back. Twice insulted, it takes you into the deep water. A cucumber in its shrine keeps it friendly.', tell: 'Bubbles in the shallows, and something green standing very still in the reeds.' },
  hp: 9999, walk: 0.6, run: 1.4, turn: 5, radius: 0.3, height: 1.1, sight: 9, fov: 2.6, hearing: 1.2,
  zones: [KS_ZONE], weight: 0, maxPerZone: 1, diet: 'none',
  flags: { immortal: true, noCorpse: true, swimmer: true },
  sounds: { idle: 'lifeguard_bubbles', alert: 'lifeguard_splash', attack: 'dmg_grab', hurt: 'lifeguard_splash' },
  scan: {
    cls: 'Amphibian / courteous (Kisaragi)',
    notes: [
      'Child-sized, green, smells of pond. Carapace and plastron like a tortoise\'s; a hooked yellow beak; a ring of hair round a bone dish on the crown that holds water.',
      'Bows to visitors. When the courtesy is returned it bows lower and the dish empties: afterwards it can barely stand and will not hurt anyone.',
      'Two units have been dragged into the deep water by the ankle after turning away from it. One came back up.',
    ],
  },
  gore: { blood: 'none', gib: false },
  build: buildKappa, animate: animateKappa, think: thinkKappa,
});
(KAPPA as unknown as { handlesSevered: boolean }).handlesSevered = true;
KAPPA.animateGallery = (rig: Rig, t: number) => { const R = rig as KRig; R.m = R.m || {}; rot(R, 'hip', 0.5 + Math.sin(t) * 0.4, 0, 0); };
void THREE;
KS_HOOKS.kappaBowed = kappaBowed;
KS_HOOKS.spawnKappa = spawnKappa;
