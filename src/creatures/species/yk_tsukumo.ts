import * as THREE from 'three';
import { def, part, newRig, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { worldMaterial } from '../../gfx/materials';
import { ph } from '../../gfx/pixel';
import { rod, torus, hashf, mixHex } from '../../content/furniture/b_common';
import { tube, coil, lathe, limb, sculpt, strip, ribbon, rbox, eyeball, eyelid, geta, teethRow } from '../../content/furniture/zm_kisaragi_kit';
import type { ModelBuilder } from '../../gfx/modelBuilder';
type V3 = number[];
import type { Creature } from '../creature';
import type { Player } from '../../entities/player';
import { CS, zoneOf, stop, faceTo, partMat } from '../behaviors_a';
import { net, netOf, playAt, walkable } from '../behaviors_b';
import { hitPlayer } from '../kit/oddkit';
import { bus } from '../../core/events';
import { ksOffend, ksPhase, ksDarkFor, ksSay, KS_HOOKS, KS_ZONE } from '../../game/kisaragi';
import '../../world/kisaragiFx';

// =====================================================================================
// KISARAGI'S THINGS (round 37): the street's smaller inhabitants. Old objects that turned (tsukumogami) and the
// niche ones that live in the corners of a country town.
//   yk_kasa       kasa-obake: an old paper umbrella hopping on its one wooden leg in a geta, one great eye, a
//                 long tongue. Harmless and curious. DO NOT STRIKE IT: struck, it splits in two and both bite
//   yk_chochin    chōchin-obake: a paper lantern torn open into a grin along one rib, glowing, tongue out. It
//                 drifts the road. After dark, a unit that stands too long in the dark is licked by it: keep
//                 to the light, or relight the street's lanterns (src/game/kisaragi.ts)
//   yk_betobeto   betobeto-san: almost nothing to see, a pair of geta clacking along behind a unit on the road
//                 after dark. Step aside and stand still; it passes. Run, and it treads on your heels
//   yk_zori       bake-zōri: a worn straw sandal with an eye and spindly limbs, running and singing round the
//                 houses. Ambient
//   yk_akaname    akaname: a small red thing licking the filth off the trash station and the well. Ambient;
//                 disturbed, it licks you and runs
//   yk_momen      ittan-momen: a bolt of white cotton flying over the roofs at dusk. Ambient; now and then it
//                 drops on a unit's face
//   yk_mokumoku   mokumokuren: eyes in the paper of a shut house's shōji, open when you are not looking
// =====================================================================================

addTextureModule(() => {
  const A = atlas();
  // a great round eye: veined white, a yellow iris, a black slit
  A.add('c_yk_eye', 8, 8, (pc) => {
    pc.each((x, y) => {
      const r = Math.hypot(x - 3.5, y - 3.5);
      pc.set(x, y, r < 1 && Math.abs(x - 3.5) < 0.8 ? 0x080808 : r < 2.4 ? (ph(x, y, 9501) < 0.3 ? 0xc89018 : 0xe8b020) : ph(x, y, 9503) < 0.12 ? 0xc84a4a : 0xf4f0e8);
    });
    pc.set(2, 2, 0xffffff);
  });
  A.add('c_yk_tongue', 8, 4, (pc) => { pc.each((x, y) => pc.set(x, y, y === 2 && x > 0 ? 0xa82a3a : ph(x, y, 9505) < 0.3 ? 0xd85a6a : 0xe86a7a)); });
  A.add('c_yk_mouth', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, y === 0 ? 0xf0f0e0 : 0x3a0a0e)); });
  A.add('c_yk_red', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 9507); pc.set(x, y, n < 0.15 ? 0x8a1a12 : n > 0.85 ? 0xe8584a : 0xc83a2a); }); });
  A.add('c_yk_cloth', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (x % 2) ^ (y % 2) ? 0xf4f2ec : ph(x, y, 9509) < 0.15 ? 0xdcd8d0 : 0xfcfbf8)); });
  A.add('c_yk_hairb', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x % 2 ? 0x0c0a0a : 0x1a1614)); });
  A.add('c_yk_lid', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, y === 3 ? 0x2a1a14 : 0xd8c8a8)); });
  // betobeto-san's smoke-grey hide: mottled, a soft darker grain
  A.add('c_yk_beto', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 9511), m = ph(x >> 2, y >> 2, 9513); pc.set(x, y, m < 0.3 ? (n < 0.4 ? 0x46424e : 0x524e5a) : n < 0.12 ? 0x3e3a46 : n > 0.88 ? 0x726e7a : 0x5e5a66); }); });
});

const ghost = () => worldMaterial({ transparent: true, opacity: 0.16, depthWrite: false });
const glowM = () => worldMaterial({ unlit: true });
interface TRig extends Rig { m: Record<string, number> }
const rot = (r: Rig, n: string, x: number, y = 0, z = 0) => { const o = r.parts[n]; if (o) o.rotation.set(x, y, z); };
const pl = () => G.local as Player | undefined;
const near = (c: Creature) => { const p = pl(); return p && p.zoneKey === c.zoneKey && !p.body.dead ? { p, d: Math.hypot(p.x - c.x, p.z - c.z) } : null; };
function wanderStep(c: Creature, dt: number, speed: number, r = 6) {
  const z = zoneOf(c), m = c.mem;
  if (!m.g || Math.hypot(m.g.x - c.x, m.g.z - c.z) < 0.6 || (m.gt = (m.gt ?? 0) + dt) > 10) {
    m.gt = 0;
    for (let k = 0; k < 8; k++) {
      const x = c.home.x + (Math.random() - 0.5) * r * 2, zz = c.home.z + (Math.random() - 0.5) * r * 2;
      if (walkable(z, Math.floor(x), Math.floor(zz))) { m.g = { x, z: zz }; break; }
    }
  }
  if (m.g) CS().moveTo(c, z, m.g.x, m.g.z, speed, dt, 0.5);
}

// ------------------------------------------------------------------ kasa-obake
// a furled wagasa: oiled paper in deep red folded in pleats between its bamboo ribs, the white janome ring round
// it, a lacquered cap and hanging loop at the tip, a hemp tie wound round the waist with a tassel; the paper is torn
// open for a great lidded eye and a ragged mouth that lolls a long tongue. Below the hem the wooden runner and the
// stays show, and the handle become one bamboo leg stands in a single geta
const KASA_H = 0.86, KASA_N = 24, KASA_J = 10;
const kasaR = (y: number, k: number) => {
  const f = Math.max(0, Math.min(1, y / KASA_H));
  const base = 0.022 + 0.285 * Math.pow(1 - f, 0.85) * (1 + 0.12 * Math.sin(f * Math.PI));
  return base * (k % 2 ? 1 : 0.87 + 0.13 * Math.min(1, f * 1.2) ** 3);
};
function buildKasa(): Rig {
  const R = newRig(1.2) as TRig; R.m = {};
  const body = part(R, 'hop', R.body, [0, 0, 0], () => {});
  part(R, 'leg', body, [0, 0, 0], (mb) => {
    geta(mb, 0, 0, 0, 1.05, { worn: 1 });
    // the handle become a leg, and jointed wrong: from the geta it runs back and up to a knee that bends the wrong
    // way, lashed with straw at the joint, then forward again up to the runner; bamboo nodes along both lengths
    const kn: V3 = [0, 0.27, -0.085];
    limb(mb, [0, 0.07, 0.012], kn, [[0.018, 0], [0.016, 0.5], [0.019, 1]], 9, 'jp_bamboo', { color: 0xc8b070 });
    limb(mb, kn, [0, 0.56, 0], [[0.019, 0], [0.016, 0.4], [0.015, 1]], 9, 'jp_bamboo', { color: 0xbca866 });
    mb.sphere(kn[0], kn[1], kn[2], 0.026, 9, 6, 'jp_bamboo', { color: 0x9a8040 });
    for (const [a, b] of [[[0, 0.07, 0.012], kn], [kn, [0, 0.56, 0]]] as V3[][]) for (const f of [0.35, 0.7]) torus(mb, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, 0.0175, 0.004, 10, 4, 'jp_bamboo', { color: 0xa89050 });
    coil(mb, 0, kn[1] - 0.03, kn[2], 0.06, 0.027, 0.0028, 7, 'jp_straw', 0x7a5a30);
    coil(mb, 0, 0.08, 0.012, 0.045, 0.021, 0.0028, 5, 'jp_straw', 0x9a7a48);
    coil(mb, 0, 0.47, -0.012, 0.08, 0.019, 0.003, 9, 'jp_straw', 0x5a3a20);
    for (const sx of [-1, 1]) tube(mb, [[0, 0.1, 0.012], [sx * 0.03, 0.09, 0.02], [sx * 0.046, 0.075, 0.0]], 0.0025, 'jp_straw', { color: 0x9a7a48, rs: 4 });
  });
  part(R, 'canopy', body, [0, 0.52, 0], (mb) => {
    const N = KASA_N, J = KASA_J, H = KASA_H;
    const holes = new Set<string>();
    for (let k = 4; k <= 7; k++) { holes.add(`2,${k}`); holes.add(`4,${k}`); holes.add(`5,${k}`); }
    holes.add('3,19'); holes.add('3,20'); holes.add('4,19');
    const hemOff = (k: number) => (hashf(k, 7, 9601) - 0.5) * 0.03 + (k === 13 || k === 14 ? 0.05 : 0);
    const V = (j: number, k: number): V3 => {
      const kk = ((k % N) + N) % N, y = (j / J) * H + (j === 0 ? hemOff(kk) : 0), a = (kk / N) * Math.PI * 2, r = kasaR(y, kk);
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    };
    const col = (j: number) => { const f = (j + 0.5) / J; return f > 0.58 && f < 0.7 ? 0xece2c8 : f > 0.92 ? 0x5a1a14 : mixHex(0x8e2a1e, 0x6e1e16, (j % 3) / 3); };
    const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let j = 0; j < J; j++) for (let k = 0; k < N; k++) {
      if (holes.has(`${j},${k}`)) continue;
      const q = [V(j, k), V(j, k + 1), V(j + 1, k + 1), V(j + 1, k)];
      mb.quadRaw(q, UV, 'c_yk_wpaper', col(j), -1);
      mb.quadRaw([...q].reverse(), UV, 'c_yk_wpaper', mixHex(col(j), 0x000000, 0.55), -1);
    }
    // ribs on the inner folds and the stays from the runner, seen up under the hem and through the tears
    for (let k = 0; k < N; k += 2) {
      const a = V(0, k), b = V(J - 1, k), ia = [a[0] * 0.95, 0.01, a[2] * 0.95], ib = [b[0] * 0.9, b[1], b[2] * 0.9];
      tube(mb, [ia, ib], 0.0035, 'jp_bamboo', { color: 0x8a6a3a, rs: 4 });
      const c = V(3, k);
      tube(mb, [[a[0] * 0.12, 0.1, a[2] * 0.12], [c[0] * 0.85, c[1], c[2] * 0.85]], 0.0028, 'jp_bamboo', { color: 0x7a5a30, rs: 4 });
    }
    // the runner (rokuro) where the ribs gather, bound with thread
    lathe(mb, 0, 0, 0, [[0.0001, -0.07], [0.014, -0.07], [0.034, -0.05], [0.04, -0.01], [0.034, 0.08], [0.02, 0.13], [0.0001, 0.14]], 12, 'jp_wood_old', { color: 0x6a4a2a });
    coil(mb, 0, 0.02, 0, 0.05, 0.039, 0.0025, 6, 'c_yk_cotton', 0x3a2a4a);
    // the lacquered cap at the tip, a vermilion band, the cord loop it hangs by
    lathe(mb, 0, 0, 0, [[0.0001, H - 0.08], [0.028, H - 0.08], [0.032, H - 0.03], [0.024, H + 0.04], [0.012, H + 0.1], [0.0001, H + 0.12]], 12, 'jp_lacquer');
    torus(mb, 0, H - 0.035, 0, 0.031, 0.005, 12, 4, 'c_yk_verm');
    { const lp: V3[] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; lp.push([Math.sin(a) * 0.032, H + 0.15 + Math.cos(a) * 0.035, 0]); } tube(mb, lp, 0.004, 'c_yk_cotton', { color: 0x4a3020, closed: true, segs: 16, rs: 4 }); }
    // the tie: hemp cord wound twice round the waist, a loose end and a tassel
    for (const dy of [0, 0.022]) {
      const y = 0.31 + dy, pts: V3[] = [];
      for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; const r = Math.max(kasaR(y, 1), kasaR(y, 0)) + 0.006; pts.push([Math.cos(a) * r, y + Math.sin(a * 2) * 0.004, Math.sin(a) * r]); }
      tube(mb, pts, 0.0045, 'jp_straw', { color: 0xb89a60, closed: true, segs: 64, rs: 4 });
    }
    { const r = kasaR(0.32, 1) + 0.01, a = Math.PI * 1.05, x = Math.cos(a) * r, z = Math.sin(a) * r;
      tube(mb, [[x, 0.32, z], [x * 1.08, 0.24, z * 1.08], [x * 1.12, 0.14, z * 1.06]], 0.004, 'jp_straw', { color: 0xb89a60, rs: 4 });
      lathe(mb, x * 1.12, 0, z * 1.06, [[0.004, 0.14], [0.012, 0.12], [0.016, 0.07], [0.011, 0.05]], 8, 'jp_straw', { color: 0xa88a50 }); }
    // the ragged lips of the torn mouth and the dark of the inside
    mb.sphere(0, 0.215, 0.15, 0.075, 10, 7, 'c_yk_flesh', { sy: 0.55, color: 0x5a1a1a });
    // and in it, a person's teeth: two crowded rows set in gum behind the torn paper
    { const ru = kasaR(0.25, 1) - 0.02, rl = kasaR(0.18, 1) - 0.02;
      teethRow(mb, (t) => { const a = Math.PI / 2 - 0.42 + t * 0.84; return [Math.cos(a) * ru, 0.252, Math.sin(a) * ru]; }, 9, true, 0.024, 1, { gap: [6] });
      teethRow(mb, (t) => { const a = Math.PI / 2 - 0.36 + t * 0.72; return [Math.cos(a) * rl, 0.178, Math.sin(a) * rl]; }, 8, false, 0.018, 2); }
    for (let k = 4; k < 8; k++) for (let s = 0; s < 2; s++) {
      const kk = k + s * 0.5, t0 = V(3, kk), t1 = V(3, kk + 0.5), b0 = V(2, kk), b1 = V(2, kk + 0.5);
      const top = [t0, t1, [(t0[0] + t1[0]) * 0.48, t0[1] - 0.02 - hashf(k, s, 9611) * 0.03, (t0[2] + t1[2]) * 0.48]];
      const bot = [b1, b0, [(b0[0] + b1[0]) * 0.49, b0[1] + 0.012 + hashf(k, s, 9613) * 0.02, (b0[2] + b1[2]) * 0.49]];
      for (const tri of [top, bot]) { mb.triRaw(tri, [[0, 0], [1, 0], [0.5, 1]], 'c_yk_wpaper', 0x8e2a1e, -1); mb.triRaw([...tri].reverse(), [[0, 0], [1, 0], [0.5, 1]], 'c_yk_wpaper', 0x4a1410, -1); }
    }
    // the torn flap on the flank, peeled back off its rib
    { const a = V(4, 19); strip(mb, [a, [a[0] * 1.25, a[1] - 0.04, a[2] * 1.2], [a[0] * 1.35, a[1] - 0.1, a[2] * 1.15]], [0.05, 0.045, 0.02], [a[0], 0, a[2]], 'c_yk_wpaper', [0x8e2a1e, 0x7a2418]); }
    // a patch of newer paper pasted over an old tear, its edges lifting
    { const p0 = V(6, 15), p1 = V(6, 17), p2 = V(7, 17), p3 = V(7, 15), lift = (v: V3, k: number) => [v[0] * (1.02 + k), v[1], v[2] * (1.02 + k)];
      mb.quadRaw([lift(p0, 0.01), lift(p1, 0.0), lift(p2, 0.0), lift(p3, 0.015)], UV, 'c_yk_wpaper', 0xa8402e, -1); }
    // the socket round the eye: a roll of paper skin
    mb.push(); mb.translate(0, 0.42, kasaR(0.42, 1) - 0.02); mb.rotateX(-0.3); mb.scale(1, 1, 0.5);
    torus(mb, 0, 0, 0, 0.084, 0.022, 18, 6, 'c_yk_wpaper', { color: 0x9a3424 });
    mb.pop();
  });
  const eye = part(R, 'eye', R.parts.canopy, [0, 0.42, kasaR(0.42, 1) - 0.035], (mb) => {
    mb.rotateX(-0.3); eyeball(mb, 0.074, 0x4a2a16, { pupil: 'round', ir: 0.42, white: 0xfff0e8 });
    mb.push(); mb.rotateX(2.05); eyelid(mb, 0.074, 'c_yk_wpaper', 0x8e2a1e); mb.pop();
  });
  part(R, 'lid', eye, [0, 0, 0], (mb) => { mb.rotateX(-0.3); eyelid(mb, 0.074, 'c_yk_wpaper', 0x9a2e20, { lash: 9, lashLen: 0.5 }); });
  part(R, 'tongue', R.parts.canopy, [0, 0.205, 0.2], (mb) => {
    const c = (t: number): V3 => [Math.sin(t * 3) * 0.025, -t * 0.36 + t * t * 0.1, 0.02 + t * 0.16 - t * t * 0.08];
    ribbon(mb, c, (t) => 0.046 * (1 - 0.55 * t), (t) => 0.013 * (1 - 0.4 * t), 'c_yk_tng', { color: 0xe06878, segs: 18 });
    tube(mb, [0.08, 0.3, 0.55, 0.8].map((t) => { const q = c(t); return [q[0], q[1], q[2] + 0.011 * (1 - 0.4 * t)]; }), 0.003, 'c_yk_tng', { color: 0xa83848, rs: 3 });
  });
  return R;
}
function animateKasa(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, m = R.m;
  const sp = Math.hypot(c.vx, c.vz);
  m.ph = (m.ph ?? Math.random() * 6) + dt * (3 + sp * 7);
  const hop = Math.max(0, Math.sin(m.ph)) * (0.06 + Math.min(1, sp) * 0.22);
  const hopO = R.parts.hop; if (hopO) hopO.position.y = hop;
  // squash on landing, stretch in the air
  if (hopO) { const sq = 1 - Math.max(0, -Math.sin(m.ph)) * 0.06 * Math.min(1, sp + 0.3); hopO.scale.set(2 - sq, sq, 2 - sq); }
  rot(R, 'canopy', Math.sin(m.ph) * 0.08, Math.sin(t * 0.7) * 0.2, Math.cos(m.ph * 0.5) * 0.08);
  rot(R, 'tongue', 0.2 + Math.sin(t * 3.1) * 0.25, 0, Math.sin(t * 2.3) * 0.3);
  rot(R, 'eye', -0.35 + Math.sin(t * 0.5) * 0.12, Math.sin(t * 0.8 + 1) * 0.35, 0);
  const blink = (t * 0.37 + c.id.length) % 3 < 0.12 ? 1 : 0;
  rot(R, 'lid', blink ? 0.05 : -1.75 + Math.sin(t * 0.6) * 0.1, 0, 0);
}
function thinkKasa(c: Creature, dt: number): boolean {
  const m = c.mem, n = net(c) as { md?: string };
  m.hp0 ??= c.hp;
  const q = near(c);
  // struck: it splits in two, and both bite
  if (c.hp < m.hp0 - 0.5) {
    m.hp0 = c.hp;
    if (!m.split && q) {
      m.split = 1;
      const r = ksOffend('kasa', c);
      playAt('paper', c, 1, 10); playAt('tim_giggle_mad', c, 0.9, 12);
      const k = CS().spawn('yk_kasa', c.zoneKey, c.x + 0.5, c.z + 0.3);
      if (k) { k.mem.split = 1; k.mem.angry = 1; k.home = { x: c.x, z: c.z }; }
      m.angry = r === 'dry' ? 0 : 1;
      if (k && r === 'dry') k.mem.angry = 0;
    }
  }
  if (m.angry && q) {
    n.md = 'bite';
    if (q.d > 0.9) { CS().moveTo(c, zoneOf(c), q.p.x, q.p.z, 2.4, dt, 0.8); return true; }
    stop(c); faceTo(c, q.p.x, q.p.z);
    m.bt = (m.bt ?? 0) - dt;
    if (m.bt <= 0) { m.bt = 1.4; playAt('tim_lick', c, 1, 10); hitPlayer(c, q.p, 6, ['bite'], 0.5); m.bites = (m.bites ?? 0) + 1; if (m.bites >= 3) m.angry = 0; }
    return true;
  }
  n.md = '';
  // curious: hops up to a unit and round it, tongue out
  if (q && q.d < 6) {
    const a = (m.orb = (m.orb ?? Math.random() * 6) + dt * 0.6);
    const tx = q.p.x + Math.cos(a) * 2.2, tz = q.p.z + Math.sin(a) * 2.2;
    if (walkable(zoneOf(c), Math.floor(tx), Math.floor(tz))) CS().moveTo(c, zoneOf(c), tx, tz, 1.1, dt, 0.4); else stop(c);
    if (Math.random() < dt * 0.15) playAt('tim_giggle', c, 0.5, 10, 1.3);
    return true;
  }
  wanderStep(c, dt, 0.7, 7);
  return true;
}

// ------------------------------------------------------------------ chōchin-obake
// a bellows paper lantern on bamboo hoops, the paper bellied out between them, lacquered rims top and bottom and an
// iron bail over the top that hangs from nothing. It has split along one hoop into a mouth: the paper above lifts
// into a lip and below sags into a jaw, ragged shreds along both, the broken ends of the hoop sticking out of the
// corners like teeth. Through it the candle inside shows. One bulging eye has torn its way out above
const CH_H = 0.62, CH_NR = 12, CH_YM = 5 * (CH_H / CH_NR), CH_MW = 1.25;
const chRb = (y: number) => 0.11 + Math.pow(Math.max(0, Math.sin((Math.PI * y) / CH_H)), 0.7) * 0.15;
const chRad = (y: number) => { const b = Math.abs(Math.sin((Math.PI * y * CH_NR) / CH_H)); return chRb(y) * (0.962 + 0.038 * Math.sqrt(b)); };
const chOpen = (a: number) => { const d = a - Math.PI / 2; return Math.abs(d) < CH_MW ? Math.cos((d / CH_MW) * (Math.PI / 2)) : 0; };
/** a point on the lantern's paper at angle a and rest height y0; `up` picks the lip above the split or the jaw below */
function chP(a: number, y0: number, up: boolean): V3 {
  const o = chOpen(a), fall = Math.exp(-Math.abs(y0 - CH_YM) / 0.09);
  const y = y0 + (up ? 0.075 : -0.055) * o * fall, r = chRad(y0) * (1 + (up ? 0.04 : 0.09) * o * fall);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}
const CH_EYE = { a: Math.PI / 2 + 0.38, y: 0.45, r: 0.058 };
function buildChochin(): Rig {
  const R = newRig(1.8) as TRig; R.m = {};
  const fl = part(R, 'float', R.body, [0, 1.35, 0], () => {});
  const N = 36, J1 = 10, J2 = 14;
  const rowY = (j: number) => (j <= J1 ? (j / J1) * CH_YM : CH_YM + ((j - J1) / J2) * (CH_H - CH_YM));
  const ang = (k: number) => (k / N) * Math.PI * 2;
  const eyeHole = (a: number, y: number) => { const da = Math.atan2(Math.sin(a - CH_EYE.a), Math.cos(a - CH_EYE.a)) * chRb(y); return Math.hypot(da, y - CH_EYE.y) < CH_EYE.r * 1.05; };
  partMat(R, 'paper', fl, [0, 0, 0], glowM(), (mb) => {
    for (let j = 0; j < J1 + J2; j++) for (let k = 0; k < N; k++) {
      const a0 = ang(k), a1 = ang(k + 1), y0 = rowY(j), y1 = rowY(j + 1), up = j >= J1;
      if (eyeHole((a0 + a1) / 2, (y0 + y1) / 2)) continue;
      const q = [chP(a0, y0, up), chP(a1, y0, up), chP(a1, y1, up), chP(a0, y1, up)];
      const u0 = (k / N) * 2 + 0.5, u1 = ((k + 1) / N) * 2 + 0.5, v0 = (y0 / CH_H) * 1.5, v1 = (y1 / CH_H) * 1.5;
      const dim = (y: number) => mixHex(0xffffff, 0xa86a50, Math.pow(Math.abs(y - CH_H * 0.45) / (CH_H * 0.55), 2) * 0.8);
      mb.quadRaw(q, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 'jp_chochin', dim((y0 + y1) / 2), 1);
      mb.quadRaw([...q].reverse(), [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], 'jp_chochin_w', 0xffb070, 1);
    }
    // shreds of paper hanging from the lip and standing up off the jaw
    for (let i = 0; i < 16; i++) {
      const a0 = Math.PI / 2 - CH_MW * 0.85 + (i / 16) * CH_MW * 1.7, a1 = a0 + CH_MW * 0.1, am = (a0 + a1) / 2;
      const L = 0.015 + hashf(i, 1, 9621) * 0.03 * chOpen(am);
      const t0 = chP(a0, CH_YM, true), t1 = chP(a1, CH_YM, true), b0 = chP(a0, CH_YM, false), b1 = chP(a1, CH_YM, false);
      const tm = chP(am, CH_YM, true), bm = chP(am, CH_YM, false);
      const tri1 = [t0, t1, [tm[0] * 0.97, tm[1] - L, tm[2] * 0.97]], tri2 = [b1, b0, [bm[0] * 0.98, bm[1] + L * 0.7, bm[2] * 0.98]];
      for (const tri of [tri1, tri2]) { mb.triRaw(tri, [[0, 0], [1, 0], [0.5, 1]], 'jp_chochin', 0xe8d0c0, 1); mb.triRaw([...tri].reverse(), [[0, 0], [1, 0], [0.5, 1]], 'jp_chochin_w', 0xffb070, 1); }
    }
    // a person's teeth along both lips of the split, crowded and yellow, wet gum behind them, lit from inside
    teethRow(mb, (t) => { const a = Math.PI / 2 - CH_MW * 0.7 + t * CH_MW * 1.4, p = chP(a, CH_YM, true); return [p[0] * 0.96, p[1] - 0.004, p[2] * 0.96]; }, 15, true, 0.03, 3, { gap: [3, 11], gum: 0xd87a80 });
    teethRow(mb, (t) => { const a = Math.PI / 2 - CH_MW * 0.62 + t * CH_MW * 1.24, p = chP(a, CH_YM, false); return [p[0] * 0.96, p[1] + 0.004, p[2] * 0.96]; }, 13, false, 0.024, 4, { gum: 0xd87a80 });
    // the candle's flame inside, seen through the mouth
    mb.sphere(0, 0.17, 0, 0.022, 7, 6, 'jp_chochin_w', { sy: 2.2, color: 0xfff0b0 });
    mb.sphere(0, 0.16, 0, 0.012, 5, 4, 'jp_chochin_w', { sy: 1.8, color: 0xffffff });
  });
  part(R, 'caps', fl, [0, 0, 0], (mb) => {
    // the hoops: split bamboo, following the paper's lips where it has torn; the one along the split broken
    for (let i = 1; i < CH_NR; i++) {
      const y0 = (i * CH_H) / CH_NR, up = y0 > CH_YM + 0.001;
      if (Math.abs(y0 - CH_YM) < 0.001) {
        const pts: V3[] = [];
        for (let s = 0; s <= 30; s++) { const a = Math.PI / 2 + CH_MW + (s / 30) * (Math.PI * 2 - CH_MW * 2); const p = chP(a, y0, false); pts.push([p[0] * 1.012, p[1], p[2] * 1.012]); }
        tube(mb, pts, 0.0032, 'jp_bamboo', { color: 0x4a2a14, segs: 60, rs: 4 });
        // the broken ends stick out into the corners of the mouth
        for (const sg of [-1, 1]) { const a = Math.PI / 2 + sg * CH_MW, p = chP(a, y0, false); tube(mb, [[p[0] * 1.01, p[1], p[2] * 1.01], [p[0] * 1.06 - sg * 0.02, p[1] + 0.012, p[2] * 1.1], [p[0] * 1.04 - sg * 0.05, p[1] + 0.03 * (sg > 0 ? 1 : -0.4), p[2] * 1.18]], 0.0028, 'jp_bamboo', { color: 0x6a4a24, rs: 4 }); }
        continue;
      }
      const pts: V3[] = [];
      for (let s = 0; s < 40; s++) { const p = chP((s / 40) * Math.PI * 2, y0, up); pts.push([p[0] * 1.008, p[1], p[2] * 1.008]); }
      tube(mb, pts, 0.0026, 'jp_bamboo', { color: 0x3a2010, closed: true, segs: 80, rs: 4 });
    }
    // lacquered rims, a vermilion line round each, the iron bail and the cord it hangs from nothing by
    lathe(mb, 0, 0, 0, [[0.0001, -0.05], [0.09, -0.052], [0.118, -0.046], [0.126, -0.02], [0.12, 0.012], [0.104, 0.016]], 16, 'jp_lacquer');
    lathe(mb, 0, 0, 0, [[0.104, CH_H - 0.016], [0.12, CH_H - 0.012], [0.126, CH_H + 0.02], [0.118, CH_H + 0.046], [0.07, CH_H + 0.054], [0.0001, CH_H + 0.056]], 16, 'jp_lacquer');
    torus(mb, 0, -0.028, 0, 0.126, 0.004, 18, 3, 'c_yk_verm'); torus(mb, 0, CH_H + 0.028, 0, 0.126, 0.004, 18, 3, 'c_yk_verm');
    tube(mb, [[-0.1, CH_H + 0.05, 0], [-0.08, CH_H + 0.16, 0], [0, CH_H + 0.22, 0], [0.08, CH_H + 0.16, 0], [0.1, CH_H + 0.05, 0]], 0.0045, 'metal_dark', { color: 0x3a3430, rs: 5 });
    for (const sx of [-0.1, 0.1]) mb.sphere(sx, CH_H + 0.05, 0, 0.009, 6, 4, 'metal_dark', { color: 0x2a2420 });
    tube(mb, [[0, CH_H + 0.22, 0], [0.01, CH_H + 0.32, 0.005], [-0.005, CH_H + 0.45, 0]], 0.003, 'jp_straw', { color: 0x8a7048, rs: 4 });
    // the stub of candle in its iron spike, wax run down it
    lathe(mb, 0, 0, 0, [[0.0001, 0.0], [0.02, 0.0], [0.022, 0.03], [0.017, 0.035], [0.016, 0.13], [0.012, 0.142], [0.0001, 0.142]], 10, 'c_yk_wpaper', { color: 0xf4ecd8 });
    for (let k = 0; k < 4; k++) { const a = k * 1.7; tube(mb, [[Math.cos(a) * 0.016, 0.13, Math.sin(a) * 0.016], [Math.cos(a) * 0.018, 0.1 - k * 0.012, Math.sin(a) * 0.018]], 0.004, 'c_yk_wpaper', { color: 0xfff4e0, rs: 4 }); }
    tube(mb, [[0, 0.142, 0], [0.002, 0.155, 0]], 0.0015, 'metal_dark', { color: 0x1a1410, rs: 3 });
    // torn paper curling back round the eye
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r0 = CH_EYE.r * 1.05;
      const ea = CH_EYE.a + (Math.cos(a) * r0) / chRb(CH_EYE.y), ey = CH_EYE.y + Math.sin(a) * r0;
      const p = chP(ea, ey, true), n: V3 = [Math.cos(ea), 0, Math.sin(ea)], L = 0.018 + hashf(i, 2, 9631) * 0.016;
      const tip: V3 = [p[0] + n[0] * L - Math.cos(a) * 0.01 * Math.sin(ea), p[1] - Math.sin(a) * L * 0.4, p[2] + n[2] * L + Math.cos(a) * 0.01 * Math.cos(ea)];
      const q0 = chP(ea - 0.08, ey, true), q1 = chP(ea + 0.08, ey, true);
      mb.triRaw([q0, q1, tip], [[0, 0], [1, 0], [0.5, 1]], 'jp_chochin', 0xb83020, -1); mb.triRaw([tip, q1, q0], [[0, 0], [1, 0], [0.5, 1]], 'jp_chochin', 0x6a1810, -1);
    }
  });
  const er = chRad(CH_EYE.y) - 0.012;
  const eye = part(R, 'eye', fl, [Math.cos(CH_EYE.a) * er, CH_EYE.y, Math.sin(CH_EYE.a) * er], (mb) => {
    mb.rotateY(Math.PI / 2 - CH_EYE.a); eyeball(mb, CH_EYE.r, 0x3a2416, { pupil: 'round', ir: 0.44, white: 0xffeae0 });
    mb.push(); mb.rotateX(2.0); eyelid(mb, CH_EYE.r, 'jp_chochin', 0xc83a28); mb.pop();
  });
  part(R, 'lid', eye, [0, 0, 0], (mb) => { mb.rotateY(Math.PI / 2 - CH_EYE.a); eyelid(mb, CH_EYE.r, 'jp_chochin', 0xd04030, { lash: 7, lashCol: 0x2a1410 }); });
  const mz = chRad(CH_YM) * 1.02;
  part(R, 'tongue', fl, [0, CH_YM - 0.02, mz - 0.04], (mb) => {
    const c = (t: number): V3 => [Math.sin(t * 4) * 0.03, -t * 0.55 + Math.max(0, t - 0.8) * 0.2, 0.03 + Math.sin(t * 2.4) * 0.09];
    ribbon(mb, c, (t) => 0.054 * (1 - 0.5 * t), (t) => 0.014 * (1 - 0.4 * t), 'c_yk_tng', { color: 0xe06070, segs: 22 });
    tube(mb, [0.06, 0.25, 0.5, 0.75, 0.9].map((t) => { const q = c(t); return [q[0], q[1], q[2] + 0.012 * (1 - 0.4 * t)]; }), 0.003, 'c_yk_tng', { color: 0xa83040, rs: 3 });
  });
  return R;
}
function animateChochin(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, n = netOf(c) as { md?: string };
  const fl = R.parts.float;
  const lick = n.md === 'lick' ? 1 : 0;
  R.m.l = (R.m.l ?? 0) + (lick - (R.m.l ?? 0)) * Math.min(1, dt * 6);
  if (fl) { fl.position.y = 1.35 + Math.sin(t * 1.3 + c.id.length) * 0.1 - R.m.l * 0.3; fl.rotation.set(Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.4) * 0.3, Math.sin(t * 1.1) * 0.06); }
  rot(R, 'tongue', 0.3 + Math.sin(t * 2.6) * 0.3 + R.m.l * Math.sin(t * 14) * 0.4, 0, Math.sin(t * 1.9) * 0.3);
  rot(R, 'eye', -0.35 + Math.sin(t * 0.7) * 0.15, Math.sin(t * 0.45 + 2) * 0.3, 0);
  const blink = (t * 0.29 + c.id.length * 0.7) % 3.4 < 0.13 ? 1 : 0;
  rot(R, 'lid', blink ? 0.05 : -1.7 - R.m.l * 0.25, 0, 0);
  if (G.view?.zone?.key === c.zoneKey && fl) G.pointLight(c.x, fl.position.y + 0.3, c.z, 0xffa050, 0.9, 5.5);
}
function thinkChochin(c: Creature, dt: number): boolean {
  const m = c.mem, n = net(c) as { md?: string };
  const q = near(c);
  // after dark a unit that has stood in the dark too long is visited
  if (q && ksPhase() === 'dark' && ksDarkFor() > 6 && q.d < 30) {
    if (q.d > 1.0) { n.md = ''; CS().moveTo(c, zoneOf(c), q.p.x, q.p.z, 2.2, dt, 0.9); return true; }
    stop(c); faceTo(c, q.p.x, q.p.z); n.md = 'lick';
    m.lt = (m.lt ?? 0) - dt;
    if (m.lt <= 0) {
      m.lt = 1.8;
      const r = ksOffend('dark', c);
      playAt('tim_lick', c, 1, 10); playAt('sizzle', c, 0.6, 10);
      if (r !== 'dry') hitPlayer(c, q.p, r === 'warn' ? 3 : 9, ['burn'], 0.2, ['head', 'torso_u']);
      try { const b = q.p.body as unknown as { panic: number }; b.panic = Math.min(100, (b.panic ?? 0) + 12); } catch { /* body optional */ }
    }
    return true;
  }
  n.md = '';
  wanderStep(c, dt, 0.5, 9);
  return true;
}

// ------------------------------------------------------------------ betobeto-san
function buildBetobeto(): Rig {
  const R = newRig(0.9) as TRig; R.m = {};
  // Mizuki's betobeto-san, barely there: a round smoke-grey body like a rice ball, a grin from side to side with a row
  // of teeth and a lolling tongue, small round eyes, stub arms and short legs; only the geta under it are solid
  const cy = 0.4, Rb = 0.36, SY = 0.92;
  const onS = (x: number, y: number, off = 0.006) => { const dy = (y - cy) / (Rb * SY); return [x, y, Rb * Math.sqrt(Math.max(0, 1 - (x / Rb) ** 2 - dy * dy)) + off]; };
  partMat(R, 'blob', R.body, [0, 0.12, 0], ghost(), (mb) => {
    mb.sphere(0, cy, 0, Rb, 16, 11, 'c_yk_beto', { sy: SY });
    mb.sphere(0.02, cy + 0.3, -0.04, 0.09, 8, 5, 'c_yk_beto', { sy: 0.75 });
    // the grin: a smile line with the corners up, a deep lower arc, dark inside
    const W = 0.25, N = 14, yT = (x: number) => cy - 0.03 + 0.06 * (x / W) ** 2, yB = (x: number) => cy - 0.03 - 0.17 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2));
    const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let i = 0; i < N; i++) {
      const x0 = -W + (i / N) * W * 2, x1 = -W + ((i + 1) / N) * W * 2;
      const q = [onS(x0, yT(x0)), onS(x1, yT(x1)), onS(x1, yB(x1)), onS(x0, yB(x0))];
      mb.quadRaw(q, UV, 'c_yk_red', 0x4a0c12, 1); mb.quadRaw([...q].reverse(), UV, 'c_yk_red', 0x4a0c12, 1);
      const xm = (x0 + x1) / 2;
      // a row of blunt, uneven teeth along the top, a few pegs standing in the bottom
      if (i > 0 && i < N - 1) { const t = onS(xm, yT(xm) - 0.016, 0.004), h = 0.03 + hashf(i, 1, 9681) * 0.012; rbox(mb, t[0], t[1] - 0.002, t[2], (x1 - x0) * 0.8, h, 0.02, 'c_yk_bone', { color: 0xf4eedc, e: 0.45, taper: -0.15, seg: 8 }); }
      if (i > 2 && i < N - 3 && i % 2 === 0) { const t = onS(xm, yB(xm) + 0.012, 0.004); rbox(mb, t[0], t[1] + 0.008, t[2] - 0.004, (x1 - x0) * 0.66, 0.026, 0.018, 'c_yk_bone', { color: 0xe8e2d0, e: 0.45, taper: 0.3, seg: 8 }); }
    }
    { const t = onS(0.05, cy - 0.15, -0.01); mb.sphere(t[0], t[1], t[2], 0.075, 8, 5, 'c_yk_tongue', { sy: 0.45 }); }
    // cheeks bunched up at the corners of the grin, small round eyes with a glint, a frowning brow ridge
    for (const sx of [-1, 1]) {
      const c = onS(sx * 0.22, cy + 0.02, -0.03); mb.sphere(c[0], c[1], c[2], 0.055, 7, 5, 'c_yk_beto', { sy: 0.8 });
      const e = onS(sx * 0.1, cy + 0.12, -0.012); mb.sphere(e[0], e[1], e[2], 0.042, 8, 6, 'c_yk_cloth', { color: 0xf0ecdc });
      mb.sphere(e[0] + sx * 0.004, e[1] - 0.004, e[2] + 0.03, 0.022, 6, 4, 'c_yk_hairb');
      mb.sphere(e[0] - sx * 0.006, e[1] + 0.008, e[2] + 0.046, 0.007, 4, 3, 'c_yk_cloth', { color: 0xffffff, emissive: 0.6 });
      const br = onS(sx * 0.1, cy + 0.18, 0.0); rod(mb, br[0] - sx * 0.05, br[1] - 0.012, br[2] - 0.01, br[0] + sx * 0.04, br[1] + 0.01, br[2] - 0.004, 0.012, 4, 'c_yk_beto', { color: 0x9a96a2 });
      // stub arms with three blunt fingers
      mb.push(); mb.translate(sx * 0.35, cy - 0.06, 0.05); mb.rotateZ(sx * 0.5);
      mb.sphere(0, -0.04, 0, 0.065, 7, 5, 'c_yk_beto', { sy: 1.5 });
      for (let f = -1; f <= 1; f++) mb.sphere(f * 0.025, -0.13, 0.015, 0.018, 5, 4, 'c_yk_beto', { sy: 1.3 });
      mb.pop();
    }
  });
  for (const s of [-1, 1]) {
    const g = part(R, s < 0 ? 'getaL' : 'getaR', R.body, [s * 0.12, 0, 0], (mb) => {
      // a geta: a planed paulownia board, a worn footprint, two teeth, a vermilion hanao from its front knot
      geta(mb, 0, 0, 0, 0.95, { wood: 0xe8d8b8, hanao: 0xc8301e, worn: 0.6 });
    });
    // the short smoky leg standing in it, ghostly like the body
    partMat(R, s < 0 ? 'legL' : 'legR', g, [0, 0.074, -0.01], ghost(), (mb) => {
      mb.cylinder(0, 0, 0, 0.04, 0.2, 7, 'c_yk_beto', { rTop: 0.05 });
      mb.sphere(0, 0.015, 0.03, 0.045, 7, 4, 'c_yk_beto', { sy: 0.55 });
    });
  }
  return R;
}
function animateBetobeto(rig: Rig, c: Creature, _t: number, dt: number) {
  const R = rig as TRig, m = R.m;
  const sp = Math.hypot(c.vx, c.vz);
  const ph0 = m.ph ?? 0;
  m.ph = ph0 + dt * sp * 6;
  const L = R.parts.getaL, Rr = R.parts.getaR;
  if (L && Rr) {
    L.position.z = Math.sin(m.ph) * 0.18; Rr.position.z = -Math.sin(m.ph) * 0.18;
    L.position.y = Math.max(0, Math.cos(m.ph)) * 0.06; Rr.position.y = Math.max(0, -Math.cos(m.ph)) * 0.06;
  }
  // a clack every footfall
  if (sp > 0.1 && Math.floor(m.ph / Math.PI) !== Math.floor(ph0 / Math.PI)) playAt('step_wood', c, 0.8, 16, 1.25);
  const vis = (netOf(c) as { show?: number }).show !== 0;
  for (const k of ['blob', 'legL', 'legR']) { const b = R.parts[k]; if (b) b.visible = vis; }
}
function thinkBetobeto(c: Creature, dt: number): boolean {
  const m = c.mem, n = net(c) as { md?: string; show?: number };
  m.persistent = true; m.noCap = true;
  const q = near(c), cs = CS(), z = zoneOf(c);
  if (!q) { stop(c); return true; }
  const md = n.md ?? 'follow';
  m.t = (m.t ?? 0) + dt;
  if (md === 'pass') {
    // past the unit and on up the road, then gone
    const ax = m.dir ?? 1;
    cs.moveTo(c, z, q.p.x + ax * 14, q.p.z, 1.6, dt, 0.5);
    if (m.t > 7) cs.remove(c);
    return true;
  }
  if (md === 'trip') { stop(c); if (m.t > 2) cs.remove(c); return true; }
  // following: three paces behind, wherever the unit goes
  const p = q.p;
  const bx = p.x - Math.cos(p.facing) * 2.6, bz = p.z - Math.sin(p.facing) * 2.6;
  if (Math.hypot(bx - c.x, bz - c.z) > 0.4) cs.moveTo(c, z, bx, bz, Math.max(0.9, Math.hypot(p.vx, p.vz) * 1.05), dt, 0.3); else stop(c);
  const still = Math.hypot(p.vx, p.vz) < 0.15;
  m.still = still ? (m.still ?? 0) + dt : 0;
  m.run = (p as unknown as { running?: boolean }).running && Math.hypot(p.vx, p.vz) > 2 ? (m.run ?? 0) + dt : Math.max(0, (m.run ?? 0) - dt);
  if (m.still > 2.5) {
    n.md = 'pass'; m.t = 0; m.dir = Math.cos(p.facing) >= 0 ? 1 : -1;
    ksSay(null, 'Betobeto-san, please, go on ahead.', 'YOU');
    bus.emit('kisaragiRite', { kind: 'betobeto', ok: true });
    return true;
  }
  if (m.run > 1.4) {
    n.md = 'trip'; m.t = 0;
    const r = ksOffend('betobeto', c);
    playAt('step_wood', c, 1, 10, 0.8); playAt('dmg_grab', c, 0.6, 10);
    if (r !== 'dry') { hitPlayer(c, p, r === 'warn' ? 4 : 14, ['bruise'], 1.6, ['foot_l', 'foot_r']); bus.emit('think', p, 'Something trod on my heel.'); }
    return true;
  }
  if (m.t > 70) cs.remove(c);
  return true;
}

// ------------------------------------------------------------------ bake-zōri
// a worn straw sandal stood up on its heel. The sole is a real coil of twisted straw rope wound round and round
// into an oval, a second course behind it, loose straws fraying off the worn heel; the hanao is two strands of red
// cloth twisted together from a fat toe knot to the sides. One huge eye opens in the weave, under a lid of plaited
// straw, and a slit mouth lolls a tongue. Its arms and legs are bundles of straw bound with cord, splaying into
// fingers and toes of loose straw
function zoriCoil(mb: ModelBuilder, z: number, col: number, turns: number, seed: number) {
  const pts: V3[] = [], n = Math.round(turns * 28);
  for (let i = 0; i <= n; i++) {
    const a = (i / 28) * Math.PI * 2, f = i / n, rx = 0.01 + f * 0.058, ry = rx * 2.05 + 0.025;
    const pinch = 1 - 0.12 * Math.max(0, Math.sin(a)) * f;
    pts.push([Math.cos(a) * rx * pinch, 0.13 + Math.sin(a) * ry, z + (hashf(i, seed, 9641) - 0.5) * 0.002]);
  }
  tube(mb, pts, 0.0062, 'jp_straw', { color: col, segs: n * 2, rs: 5 });
}
function strawBundle(mb: ModelBuilder, a: V3, b: V3, r: number, n: number, seed: number, col = 0xc8a868) {
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2, tw = 1.2;
    const off = (t: number): V3 => [Math.cos(ang + t * tw) * r, Math.sin(ang + t * tw) * r * 0.8, Math.sin(ang + t * tw + 1) * r * 0.6];
    const P = (t: number): V3 => { const o = off(t); return [a[0] + (b[0] - a[0]) * t + o[0], a[1] + (b[1] - a[1]) * t + o[1], a[2] + (b[2] - a[2]) * t + o[2]]; };
    tube(mb, [P(0), P(0.33), P(0.66), P(1)], r * 0.55, 'jp_straw', { color: mixHex(col, 0x7a5a30, hashf(i, seed, 9643) * 0.4), rs: 3, segs: 6 });
  }
}
function buildZori(): Rig {
  const R = newRig(0.5) as TRig; R.m = {};
  const bod = part(R, 'sole', R.body, [0, 0.18, 0], (mb) => {
    zoriCoil(mb, 0.0, 0xd8c088, 5.2, 1);
    zoriCoil(mb, -0.011, 0xb89a60, 5.2, 2);
    // the outer braid binding the edge, and the worn, frayed heel
    { const pts: V3[] = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, rx = 0.071, ry = 0.171, pinch = 1 - 0.12 * Math.max(0, Math.sin(a)); pts.push([Math.cos(a) * rx * pinch, 0.13 + Math.sin(a) * ry, -0.006]); } tube(mb, pts, 0.0085, 'jp_straw', { color: 0xc8a868, closed: true, segs: 80, rs: 5 }); }
    for (let k = 0; k < 9; k++) { const x = -0.05 + k * 0.012, a = -0.6 + hashf(k, 1, 9645) * 1.2; tube(mb, [[x, -0.03, -0.004], [x + Math.sin(a) * 0.02, -0.055, 0.004], [x + Math.sin(a) * 0.035, -0.07 - hashf(k, 2, 9645) * 0.02, 0.012]], 0.0022, 'jp_straw', { color: 0xc0a060, rs: 3 }); }
    // the hanao: two strands of red cloth twisted together, a fat knot at the toe, stoppers at the side holes
    for (const sx of [-1, 1]) for (let st = 0; st < 2; st++) {
      const pts: V3[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, base: V3 = [sx * 0.058 * t, 0.272 - t * 0.15, 0.012 + Math.sin(t * Math.PI) * 0.035], a = t * 9 + st * Math.PI;
        pts.push([base[0] + Math.cos(a) * 0.004, base[1] + Math.sin(a) * 0.004 * 0.5, base[2] + Math.sin(a) * 0.004]);
      }
      tube(mb, pts, 0.0048, 'c_yk_cotton', { color: st ? 0x8a1410 : 0xc02a1e, rs: 5, segs: 28 });
    }
    mb.sphere(0, 0.272, 0.016, 0.016, 8, 6, 'c_yk_cotton', { color: 0xa81e16 });
    for (const x of [-0.058, 0.058]) mb.sphere(x, 0.122, 0.012, 0.009, 6, 4, 'c_yk_cotton', { color: 0x8a1410 });
    // the mouth: a split in the weave, dark inside, the tongue hanging out of it
    mb.sphere(0, 0.07, 0.004, 0.034, 9, 6, 'c_yk_flesh', { sy: 0.4, color: 0x4a1012 });
    for (let k = 0; k < 6; k++) { const x = -0.03 + k * 0.012; tube(mb, [[x, 0.083, 0.008], [x + 0.002, 0.077 - hashf(k, 3, 9647) * 0.008, 0.012]], 0.002, 'jp_straw', { color: 0xc8a868, rs: 3 }); }
    teethRow(mb, (t) => [-0.026 + t * 0.052, 0.082, 0.012 + Math.sin(t * Math.PI) * 0.006], 7, true, 0.012, 5);
    ribbon(mb, (t) => [Math.sin(t * 3) * 0.008, 0.066 - t * 0.09, 0.014 + t * 0.03 - t * t * 0.02], (t) => 0.018 * (1 - 0.5 * t), (t) => 0.006, 'c_yk_tng', { color: 0xe06878, segs: 12 });
    // the eye socket: a roll of plaited straw round it
    mb.push(); mb.translate(0, 0.165, 0.008); mb.scale(1, 1, 0.55); torus(mb, 0, 0, 0, 0.05, 0.011, 16, 5, 'jp_straw', { color: 0xb89858 }); mb.pop();
  });
  const eye = part(R, 'eye', bod, [0, 0.165, 0.004], (mb) => {
    eyeball(mb, 0.042, 0x3a2414, { pupil: 'round', ir: 0.44, white: 0xfff0e6 });
    mb.push(); mb.rotateX(2.05); eyelid(mb, 0.042, 'jp_straw', 0xc8a868); mb.pop();
  });
  part(R, 'lid', eye, [0, 0, 0], (mb) => { eyelid(mb, 0.042, 'jp_straw', 0xd0b070, { lash: 7, lashCol: 0xb89050, lashLen: 0.7 }); });
  for (const s of [-1, 1]) {
    part(R, s < 0 ? 'armL' : 'armR', bod, [s * 0.07, 0.17, 0], (mb) => {
      strawBundle(mb, [0, 0, 0], [s * 0.06, -0.04, 0.02], 0.006, 4, s + 3);
      strawBundle(mb, [s * 0.06, -0.04, 0.02], [s * 0.105, -0.1, 0.03], 0.0055, 4, s + 5);
      for (const [x, y, z] of [[s * 0.06, -0.04, 0.02], [s * 0.105, -0.1, 0.03]]) torus(mb, x, y, z, 0.009, 0.0025, 8, 3, 'c_yk_cotton', { color: 0x6a4a2a });
      for (let k = -2; k <= 2; k++) tube(mb, [[s * 0.105, -0.1, 0.03], [s * (0.115 + Math.abs(k) * 0.004), -0.125, 0.035 + k * 0.008], [s * (0.118 + Math.abs(k) * 0.008), -0.14, 0.04 + k * 0.013]], 0.0022, 'jp_straw', { color: 0xc8a868, rs: 3 });
    });
    part(R, s < 0 ? 'legL' : 'legR', bod, [s * 0.04, -0.02, 0], (mb) => {
      strawBundle(mb, [0, 0, 0], [0, -0.16, 0.0], 0.007, 5, s + 7);
      torus(mb, 0, -0.08, 0, 0.011, 0.003, 8, 3, 'c_yk_cotton', { color: 0x6a4a2a });
      torus(mb, 0, -0.145, 0, 0.011, 0.003, 8, 3, 'c_yk_cotton', { color: 0x6a4a2a });
      for (let k = -2; k <= 2; k++) tube(mb, [[0, -0.15, 0], [k * 0.006, -0.162, 0.02], [k * 0.012, -0.168, 0.05 + (2 - Math.abs(k)) * 0.006]], 0.0026, 'jp_straw', { color: 0xc8a868, rs: 3 });
    });
  }
  return R;
}
function animateZori(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, m = R.m, sp = Math.hypot(c.vx, c.vz);
  m.ph = (m.ph ?? 0) + dt * (2 + sp * 14);
  const s = Math.sin(m.ph);
  rot(R, 'legL', s * 0.7, 0, 0); rot(R, 'legR', -s * 0.7, 0, 0);
  rot(R, 'armL', -s * 0.8, 0, 0.3); rot(R, 'armR', s * 0.8, 0, -0.3);
  rot(R, 'sole', 0.1, Math.sin(t * 2) * 0.2, s * 0.12);
  const so = R.parts.sole; if (so) so.position.y = 0.18 + Math.abs(Math.cos(m.ph)) * 0.04;
  rot(R, 'eye', -0.3 + Math.sin(t * 1.3) * 0.15, Math.sin(t * 0.9) * 0.4, 0);
  const blink = (t * 0.41 + c.id.length * 0.3) % 2.6 < 0.12 ? 1 : 0;
  rot(R, 'lid', blink ? 0.05 : -1.75, 0, 0);
}
function thinkZori(c: Creature, dt: number): boolean {
  const q = near(c);
  if (q && q.d < 3.5) {
    // runs from a unit, giggling
    const a = Math.atan2(c.z - q.p.z, c.x - q.p.x);
    CS().moveTo(c, zoneOf(c), c.x + Math.cos(a) * 4, c.z + Math.sin(a) * 4, 2.0, dt, 0.3);
    if (Math.random() < dt * 0.5) playAt('tim_giggle', c, 0.5, 10, 1.6);
    return true;
  }
  if (Math.random() < dt * 0.05) playAt('hud_squeak', c, 0.4, 9, 1.4);
  wanderStep(c, dt, 1.0, 6);
  return true;
}

// ------------------------------------------------------------------ akaname
// Sekien's filth-licker: a squat child-sized thing of raw red, warty hide. A hunched pot-bellied body, ribs and a
// knobbed spine showing on the back, a rag fundoshi on a cord; a wide flat toad's head that is mostly mouth, a
// lipless gape with small teeth, frog eyes high on top in turrets of skin, long pointed ears, wild black hair. One
// great black claw on each foot, three long fingers to a hand, and a tongue far too long
const AK = 'c_yk_aka';
function buildAkaname(): Rig {
  const R = newRig(0.7) as TRig; R.m = {};
  const hip = part(R, 'hip', R.body, [0, 0.22, 0], (mb) => {
    sculpt(mb, 16, 12, (p) => {
      const yn = (p.y + 1) / 2, belly = Math.max(0, p.z) * Math.max(0, 1 - Math.abs(yn - 0.35) * 2.2) * 0.35;
      const r = 0.12 + 0.05 * Math.sin(Math.PI * Math.min(1, (1 - yn) * 0.9 + 0.1));
      p.set(p.x * r * (1 + belly * 0.5), 0.03 + yn * 0.26 + p.z * 0.03 * yn, p.z * r * (1 + belly) - yn * yn * 0.05);
    }, AK, { color: 0xffffff });
    // ribs and a knobbed spine through the hide of the back
    for (const [y, rr] of [[0.19, 0.142], [0.215, 0.138], [0.24, 0.128]] as const) { const pts: V3[] = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * 1.12 + (i / 10) * Math.PI * 0.76; pts.push([Math.cos(a) * rr, y - Math.abs(i - 5) * 0.004, Math.sin(a) * rr * 0.9 - y * y * 0.05]); } tube(mb, pts, 0.0065, AK, { color: 0xc8402e, rs: 4 }); }
    for (let k = 0; k < 6; k++) { const y = 0.1 + k * 0.035; mb.sphere(0, y, -0.12 - y * 0.07 + k * 0.004, 0.013 - k * 0.0008, 6, 4, AK, { color: 0xd04a34 }); }
    mb.sphere(0, 0.1, 0.165, 0.008, 5, 4, AK, { color: 0x6a1410 });
    // the fundoshi: a twisted cord round the hips, a torn front flap and a strip between the legs
    { const pts: V3[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push([Math.cos(a) * 0.148, 0.055 + Math.sin(a * 3) * 0.004, Math.sin(a) * 0.152]); } tube(mb, pts, 0.008, 'c_yk_cotton', { color: 0x7a6a52, closed: true, segs: 48, rs: 5 }); }
    strip(mb, [[0, 0.055, 0.155], [0, 0.0, 0.165], [0.004, -0.06, 0.16], [0.01, -0.1, 0.15]], [0.05, 0.048, 0.044, 0.03], [0, 0, 1], 'c_yk_cotton', [0x9a8a70, 0x8a7a60, 0x7a6a52], { sway: [0, 0.3, 0.6] });
    strip(mb, [[0, 0.06, -0.15], [0, 0.0, -0.13], [0, -0.03, -0.05], [0, -0.035, 0.05], [0, 0.0, 0.14]], [0.035, 0.032, 0.03, 0.03, 0.035], [0, 1, 0], 'c_yk_cotton', [0x8a7a60]);
  });
  const head = part(R, 'head', hip, [0, 0.27, 0.02], (mb) => {
    // the skull and upper jaw: wide, flat, a broad blunt snout over the gape
    sculpt(mb, 18, 12, (p) => {
      const brow = Math.max(0, p.z) * Math.max(0, p.y) * 0.25, low = p.y < 0 ? 0.55 : 1;
      p.set(p.x * 0.165 * (1 - Math.max(0, p.y) * 0.18), 0.06 + p.y * 0.075 * low + brow * 0.08, p.z * 0.135 + Math.max(0, p.z) * 0.02 - Math.max(0, -p.z) * p.y * 0.03);
    }, AK);
    // the lower jaw hanging open, the gums and small sharp teeth, a thick lip all round the gape
    sculpt(mb, 16, 8, (p) => { p.set(p.x * 0.15, 0.0 + p.y * 0.035 - Math.max(0, p.z) * 0.012, p.z * 0.12 + 0.012); }, AK, { color: 0xe8e0d8 });
    mb.sphere(0, 0.03, 0.04, 0.12, 12, 6, 'c_yk_flesh', { sy: 0.28, color: 0x6a1418 });
    // a person's teeth in a toad's mouth: flat, square, crowded, two of them gone
    teethRow(mb, (t) => { const a = Math.PI * 0.14 + t * Math.PI * 0.72; return [Math.cos(a) * 0.142, 0.046, Math.sin(a) * 0.122 + 0.01]; }, 14, true, 0.02, 6, { gap: [4, 10] });
    teethRow(mb, (t) => { const a = Math.PI * 0.18 + t * Math.PI * 0.64; return [Math.cos(a) * 0.132, 0.008, Math.sin(a) * 0.112 + 0.01]; }, 12, false, 0.016, 7);
    { const pts: V3[] = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * 0.06 + (i / 16) * Math.PI * 0.88; pts.push([Math.cos(a) * 0.158, 0.045 + Math.abs(i - 8) * 0.001, Math.sin(a) * 0.14 + 0.012]); } tube(mb, pts, 0.009, AK, { color: 0xb02a20, rs: 5 }); }
    // nostril pits on the snout
    for (const s of [-1, 1]) mb.sphere(s * 0.025, 0.1, 0.152, 0.007, 5, 4, 'c_yk_flesh', { color: 0x1a0606 });
    // frog eyes up on top in turrets of skin
    for (const s of [-1, 1]) { mb.push(); mb.translate(s * 0.075, 0.13, 0.065); mb.scale(1, 0.75, 1); mb.sphere(0, 0, 0, 0.038, 10, 7, AK, { color: 0xe05a44 }); mb.pop(); }
    // ears: long, pointed, swept back, the inside darker
    for (const s of [-1, 1]) {
      ribbon(mb, (t) => [s * (0.15 + t * 0.12), 0.1 + t * 0.05 + t * t * 0.03, -0.01 - t * 0.06], (t) => 0.035 * (1 - t * 0.9), (t) => 0.008 * (1 - t * 0.6), AK, { color: 0xe05040, side: [0, 1, 0.3], segs: 12 });
      ribbon(mb, (t) => [s * (0.152 + t * 0.1), 0.104 + t * 0.045 + t * t * 0.025, -0.004 - t * 0.05], (t) => 0.02 * (1 - t * 0.9), (t) => 0.004, 'c_yk_flesh', { color: 0x7a2420, side: [0, 1, 0.3], segs: 10 });
    }
    // thin greasy black hair, an old woman's, parted in the middle and hanging long and lank over the skull, down
    // the back and over the shoulders; a few strands stuck across the face
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * Math.PI * 2 + hashf(k, 1, 9651) * 0.1, cs = Math.cos(a), sn = Math.sin(a), front = sn > 0.45;
      if (front && k % 4) continue;
      const L = front ? 0.12 : 0.16 + hashf(k, 3, 9651) * 0.16, rx = 0.168, rz = 0.14;
      const jt = (hashf(k, 6, 9651) - 0.5) * 0.05, jx = -sn * jt, jz = cs * jt;
      const pts: V3[] = [[cs * 0.012, 0.137, sn * 0.012 - 0.02], [cs * rx * 0.55 + jx * 0.6, 0.128 + hashf(k, 7, 9651) * 0.008, sn * rz * 0.55 - 0.02 + jz * 0.6], [cs * (rx * 0.9 + 0.004) + jx, 0.09, sn * (rz * 0.9 + 0.004) - 0.02 + jz], [cs * (rx + 0.008), 0.09 - L * 0.5, sn * (rz + 0.01) - 0.02], [cs * (rx + 0.012) + (hashf(k, 4, 9651) - 0.5) * 0.03, 0.09 - L, sn * (rz + 0.016) - 0.02]];
      strip(mb, pts, [0.002, 0.005, 0.007, 0.006, 0.0012], [cs, 0.3, sn], 'c_yk_hairb', [0x141010, 0x0c0a0a, 0x1e1816], { shadeBack: 0.5, sway: [0, 0, 0.1, 0.4, 0.8] });
    }
  });
  const eyes: [string, number][] = [['eyeL', -1], ['eyeR', 1]];
  for (const [nm, s] of eyes) {
    const e = part(R, nm, head, [s * 0.075, 0.14, 0.08], (mb) => { eyeball(mb, 0.027, 0x9a7a34, { pupil: 'round', ir: 0.5, white: 0xece0b8 }); mb.push(); mb.rotateX(2.1); eyelid(mb, 0.027, AK, 0xd04a36); mb.pop(); });
    part(R, 'lid' + nm.slice(3), e, [0, 0, 0], (mb) => { eyelid(mb, 0.027, AK, 0xd85040); });
  }
  part(R, 'tongue', head, [0, 0.03, 0.13], (mb) => {
    const c = (t: number): V3 => [Math.sin(t * 5) * 0.012, -t * 0.03 - Math.max(0, t - 0.7) * 0.12, t * 0.34];
    ribbon(mb, c, (t) => 0.034 * (1 - 0.55 * t), (t) => 0.01 * (1 - 0.4 * t), 'c_yk_tng', { color: 0xe86878, side: [1, 0, 0], segs: 20 });
    tube(mb, [0.05, 0.3, 0.6, 0.85].map((t) => { const q = c(t); return [q[0], q[1] + 0.009 * (1 - 0.4 * t), q[2]]; }), 0.0025, 'c_yk_tng', { color: 0xb03848, rs: 3 });
  });
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'L' : 'R';
    part(R, 'arm' + sd, hip, [s * 0.14, 0.18, 0.02], (mb) => {
      mb.sphere(0, 0, 0, 0.034, 8, 6, AK, { color: 0xe05040 });
      limb(mb, [0, 0, 0], [s * 0.04, -0.1, 0.03], [[0.026, 0], [0.02, 0.5], [0.017, 1]], 8, AK);
      mb.sphere(s * 0.04, -0.1, 0.03, 0.018, 7, 5, AK, { color: 0xc83a2c });
      limb(mb, [s * 0.04, -0.1, 0.03], [s * 0.06, -0.19, 0.07], [[0.017, 0], [0.013, 0.7], [0.016, 1]], 8, AK);
      for (let k = -1; k <= 1; k++) {
        const a: V3 = [s * 0.06, -0.19, 0.07], m: V3 = [s * (0.065 + k * 0.012), -0.225, 0.09 + Math.abs(k) * -0.01], b: V3 = [s * (0.068 + k * 0.02), -0.255, 0.11 - Math.abs(k) * 0.015];
        limb(mb, a, m, [[0.007, 0], [0.006, 1]], 5, AK); limb(mb, m, b, [[0.006, 0], [0.004, 1]], 5, AK);
        limb(mb, b, [b[0] + s * 0.004, b[1] - 0.018, b[2] + 0.012], [[0.004, 0], [0.0005, 1]], 5, 'c_yk_horn', { color: 0x1a1410 });
      }
    });
    part(R, 'leg' + sd, hip, [s * 0.08, 0.0, 0], (mb) => {
      limb(mb, [0, 0.02, 0], [s * 0.04, -0.09, 0.05], [[0.04, 0], [0.034, 0.6], [0.026, 1]], 8, AK);
      mb.sphere(s * 0.04, -0.09, 0.05, 0.026, 7, 5, AK, { color: 0xc83a2c });
      limb(mb, [s * 0.04, -0.09, 0.05], [s * 0.045, -0.2, 0.0], [[0.024, 0], [0.018, 0.8], [0.022, 1]], 8, AK);
      // the foot: broad, warty, one great hooked black claw
      sculpt(mb, 10, 7, (p) => { p.set(s * 0.045 + p.x * 0.034, -0.205 + p.y * 0.016 + Math.max(0, -p.z) * 0.008, 0.035 + p.z * 0.055); }, AK);
      tube(mb, [[s * 0.045, -0.2, 0.08], [s * 0.046, -0.198, 0.115], [s * 0.047, -0.21, 0.14], [s * 0.048, -0.226, 0.148]], 0.0085, 'c_yk_horn', { color: 0x14100e, rs: 6 });
      lathe(mb, s * 0.048, -0.236, 0.15, [[0.006, 0.012], [0.0005, 0.0]], 6, 'c_yk_horn', { color: 0x14100e });
    });
  }
  return R;
}
function animateAkaname(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, m = R.m, sp = Math.hypot(c.vx, c.vz), n = netOf(c) as { md?: string };
  m.ph = (m.ph ?? 0) + dt * (sp * 10 + 0.5);
  const s = Math.sin(m.ph), lick = n.md === 'lick' ? 1 : 0;
  rot(R, 'legL', s * 0.6 * Math.min(1, sp), 0, 0); rot(R, 'legR', -s * 0.6 * Math.min(1, sp), 0, 0);
  rot(R, 'armL', -s * 0.5, 0, 0.2); rot(R, 'armR', s * 0.5, 0, -0.2);
  rot(R, 'hip', lick * 0.7, 0, 0);
  rot(R, 'head', lick * (0.3 + Math.sin(t * 9) * 0.15), Math.sin(t * 0.8) * 0.3 * (1 - lick), 0);
  const tg = R.parts.tongue; if (tg) { tg.scale.z = lick ? 0.6 + Math.abs(Math.sin(t * 8)) * 0.8 : 0.3; tg.rotation.x = lick ? 0.6 : 0.2; }
  const blink = (t * 0.35 + c.id.length * 0.5) % 2.8 < 0.12 ? 1 : 0;
  for (const sd of ['L', 'R']) { rot(R, 'lid' + sd, blink ? 0.05 : -1.7, 0, 0); rot(R, 'eye' + sd, -0.55, Math.sin(t * 0.7) * 0.3, 0); }
}
function thinkAkaname(c: Creature, dt: number): boolean {
  const m = c.mem, n = net(c) as { md?: string };
  const q = near(c);
  if (m.flee && m.flee > 0) {
    m.flee -= dt; n.md = '';
    if (q) { const a = Math.atan2(c.z - q.p.z, c.x - q.p.x); CS().moveTo(c, zoneOf(c), c.x + Math.cos(a) * 5, c.z + Math.sin(a) * 5, 2.2, dt, 0.3); }
    return true;
  }
  if (q && q.d < 1.6) {
    // disturbed: it licks the unit's hand, and runs
    n.md = 'lick'; stop(c); faceTo(c, q.p.x, q.p.z);
    playAt('tim_lick', c, 1, 8);
    try { const b = q.p.body as unknown as { stress: number; unhappy: number }; b.stress = Math.min(100, (b.stress ?? 0) + 6); b.unhappy = Math.min(100, (b.unhappy ?? 0) + 4); } catch { /* body optional */ }
    bus.emit('think', q.p, 'It licked my hand.');
    m.flee = 3;
    return true;
  }
  // licking at its spot (the trash station, the well): stays near home
  if (Math.hypot(c.home.x - c.x, c.home.z - c.z) > 0.8) { n.md = ''; CS().moveTo(c, zoneOf(c), c.home.x, c.home.z, 0.8, dt, 0.5); return true; }
  stop(c); n.md = 'lick';
  if (Math.random() < dt * 0.25) playAt('tim_lick', c, 0.5, 9, 0.9);
  return true;
}

// ------------------------------------------------------------------ ittan-momen
// one tan of bleached cotton (about 4.5 m here) as one continuous cloth: a sheet with a rolled hem down both edges
// and a running stitch along each, fold creases, the leading end rolled with two narrow slit eyes and two little
// tabs of hands, the trailing end fraying out into loose threads, yellowed toward the tail. It is built lying flat
// along -z and bent every frame onto a travelling-wave spine (animateMomen), so it ripples as one piece of cloth
const MOMEN_L = 4.48, MOMEN_W = 0.36;
function buildMomen(): Rig {
  const R = newRig(4) as TRig; R.m = {};
  part(R, 'cloth', R.body, [0, 0, 0], (mb) => {
    const NU = 72, NV = 6, hw = MOMEN_W / 2, du = MOMEN_L / NU, UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const face = (q: number[][], up: boolean) => { const a = [q[1][0] - q[0][0], q[1][2] - q[0][2]], b = [q[2][0] - q[0][0], q[2][2] - q[0][2]]; if ((a[1] * b[0] - a[0] * b[1] > 0) !== up) q.reverse(); return q; };
    const tint = (u: number, v: number) => mixHex(0xffffff, 0xd8ccb0, Math.min(1, Math.pow(u / MOMEN_L, 2.2) * 0.8 + (hashf(Math.floor(u * 3), Math.floor(v * 8), 9661) < 0.06 ? 0.3 : 0)));
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u0 = i * du, u1 = u0 + du, v0 = -hw + (j / NV) * MOMEN_W, v1 = v0 + MOMEN_W / NV, c = tint(u0, v0);
      mb.quadRaw(face([[v0, 0.002, -u0], [v1, 0.002, -u0], [v1, 0.002, -u1], [v0, 0.002, -u1]], true), UV, 'c_yk_cotton', c, -1);
      mb.quadRaw(face([[v0, -0.002, -u0], [v1, -0.002, -u0], [v1, -0.002, -u1], [v0, -0.002, -u1]], false), UV, 'c_yk_cotton', mixHex(c, 0x8a8478, 0.2), -1);
    }
    // rolled hems and their running stitch
    for (const sx of [-1, 1]) {
      tube(mb, [[sx * hw, 0, 0.02], [sx * hw, 0, -MOMEN_L / 2], [sx * hw, 0, -MOMEN_L + 0.05]], 0.0065, 'c_yk_cotton', { color: 0xeee8dc, segs: 72, rs: 5 });
      for (let k = 0; k < 60; k++) { const z = -0.08 - k * 0.072; mb.quadRaw(face([[sx * (hw - 0.016), 0.0028, z], [sx * (hw - 0.012), 0.0028, z], [sx * (hw - 0.012), 0.0028, z - 0.03], [sx * (hw - 0.016), 0.0028, z - 0.03]], true), UV, 'c_yk_cotton', 0xa8a090, 1); }
    }
    // fold creases where it lay folded on a shelf
    for (let k = 1; k < 8; k++) { const z = -k * 0.56; mb.quadRaw(face([[-hw, 0.0026, z + 0.006], [hw, 0.0026, z + 0.006], [hw, 0.0026, z - 0.006], [-hw, 0.0026, z - 0.006]], true), UV, 'c_yk_cotton', 0xd8d2c4, 1); }
    // the rolled leading end, the slit eyes with a wet glint of eye in each, the hands
    tube(mb, [[-hw - 0.004, 0.012, 0.012], [hw + 0.004, 0.012, 0.012]], 0.019, 'c_yk_cotton', { color: 0xf4f0e8, rs: 8 });
    for (const sx of [-1, 1]) {
      const cx = sx * 0.075, cz = -0.11;
      const sl: V3[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10, x = cx + (t - 0.5) * 0.08, w = Math.sin(t * Math.PI) * 0.011; sl.push([x, 0.0032, cz - w], [x, 0.0032, cz + w * 0.6]); }
      for (let i = 0; i < 10; i++) mb.quadRaw(face([sl[i * 2], sl[i * 2 + 2], sl[i * 2 + 3], sl[i * 2 + 1]], true), UV, 'c_yk_flesh', 0x1a0e0e, 1);
      mb.push(); mb.translate(cx + sx * 0.004, 0.002, cz); mb.scale(1, 0.35, 0.6); mb.sphere(0, 0, 0, 0.012, 7, 5, 'c_yk_scl', { color: 0xfff4ec }); mb.pop();
      mb.sphere(cx + sx * 0.002, 0.0062, cz, 0.0055, 5, 4, 'c_yk_flesh', { color: 0x3a2214 });
      mb.sphere(cx + sx * 0.002, 0.0072, cz, 0.0028, 4, 3, 'c_yk_flesh', { color: 0x050303 });
      // the hand: a short tab of the same cloth reaching out of the edge, three blunt fingers
      const hz = -0.42;
      mb.quadRaw(face([[sx * hw, 0.0015, hz + 0.05], [sx * (hw + 0.09), 0.0015, hz + 0.03], [sx * (hw + 0.09), 0.0015, hz - 0.03], [sx * hw, 0.0015, hz - 0.05]], true), UV, 'c_yk_cotton', 0xf6f2ea, -1);
      mb.quadRaw(face([[sx * hw, -0.0015, hz - 0.05], [sx * (hw + 0.09), -0.0015, hz - 0.03], [sx * (hw + 0.09), -0.0015, hz + 0.03], [sx * hw, -0.0015, hz + 0.05]], false), UV, 'c_yk_cotton', 0xdcd6ca, -1);
      for (let f = -1; f <= 1; f++) tube(mb, [[sx * (hw + 0.085), 0, hz + f * 0.02], [sx * (hw + 0.115), 0, hz + f * 0.026]], 0.008, 'c_yk_cotton', { color: 0xf0ece2, rs: 5 });
    }
    // a mouth slit across the cloth under the eyes, a person's teeth along both edges of it
    { const z0 = -0.2, z1 = -0.222;
      mb.quadRaw(face([[-0.07, 0.0031, z0], [0.07, 0.0031, z0], [0.07, 0.0031, z1], [-0.07, 0.0031, z1]], true), UV, 'c_yk_flesh', 0x1a0808, 1);
      mb.push(); mb.translate(0, 0.0035, z0 + 0.002); mb.rotateX(Math.PI / 2); teethRow(mb, (t) => [-0.064 + t * 0.128, 0, 0], 11, true, 0.011, 8, { gum: 0xd8a0a0 }); mb.pop();
      mb.push(); mb.translate(0, 0.0035, z1 - 0.002); mb.rotateX(Math.PI / 2); teethRow(mb, (t) => [-0.058 + t * 0.116, 0, 0], 10, false, 0.009, 9, { gum: 0xd8a0a0 }); mb.pop(); }
    // the frayed tail: loose threads of the weft hanging out of the last of the cloth
    for (let f = 0; f < 26; f++) {
      const x = -hw + 0.01 + (f / 25) * (MOMEN_W - 0.02), L = 0.06 + hashf(f, 1, 9663) * 0.16, z0 = -MOMEN_L + 0.01;
      tube(mb, [[x, 0, z0], [x + (hashf(f, 2, 9663) - 0.5) * 0.03, 0, z0 - L * 0.5], [x + (hashf(f, 3, 9663) - 0.5) * 0.06, 0, z0 - L]], 0.0022, 'c_yk_cotton', { color: 0xd8d0bc, rs: 3, segs: 4 });
    }
  });
  return R;
}
/** the cloth's spine at time t: a travelling wave in pitch and heading, sampled every MOMEN_L / 64 */
function animateMomen(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig & { cloth?: { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; rp: Float32Array; rn: Float32Array } }, n = netOf(c) as { md?: string; h?: number };
  R.m.h = (R.m.h ?? 4) + ((n.h ?? 4.2) - (R.m.h ?? 4)) * Math.min(1, dt * 2);
  if (!R.cloth) {
    const mesh = R.parts.cloth?.children[0] as THREE.Mesh | undefined;
    if (!mesh) return;
    mesh.frustumCulled = false;
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute, nor = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    R.cloth = { pos, nor, rp: Float32Array.from(pos.array as Float32Array), rn: Float32Array.from(nor.array as Float32Array) };
  }
  const M = 64, du = MOMEN_L / M;
  const SP = new Float32Array((M + 1) * 3), ST = new Float32Array((M + 1) * 3), SS = new Float32Array((M + 1) * 3), SN = new Float32Array((M + 1) * 3);
  let x = 0, y = R.m.h, z = 0, a = 0;
  for (let s = 0; s <= M; s++) {
    const u = s * du, w = Math.sin(t * 4 - u * 1.72) * 0.35, w2 = Math.cos(t * 2.4 - u * 1.25) * 0.25;
    const dy = w * 0.375, tx = -Math.sin(a), tz = -Math.cos(a), l = Math.hypot(tx, dy, tz);
    const T = [tx / l, dy / l, tz / l];
    // side = T x up, normal = side x T, then rolled about T
    let sx = T[1] * 0 - T[2] * 1, sy = T[2] * 0 - T[0] * 0, sz = T[0] * 1 - T[1] * 0; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const nx = sy * T[2] - sz * T[1], ny = sz * T[0] - sx * T[2], nz = sx * T[1] - sy * T[0];
    const r = w2 * 0.5, cr = Math.cos(r), sr = Math.sin(r);
    SP.set([x, y, z], s * 3); ST.set(T, s * 3);
    SS.set([sx * cr + nx * sr, sy * cr + ny * sr, sz * cr + nz * sr], s * 3);
    SN.set([nx * cr - sx * sr, ny * cr - sy * sr, nz * cr - sz * sr], s * 3);
    x += T[0] * du; y += T[1] * du; z += T[2] * du; a += w2 * 0.47 * du;
  }
  const { pos, nor, rp, rn } = R.cloth, P = pos.array as Float32Array, Nn = nor.array as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    const rx = rp[i * 3], ry = rp[i * 3 + 1], rz = rp[i * 3 + 2], u = -rz;
    const fu = Math.max(0, Math.min(M - 1e-4, u / du)), s0 = Math.floor(fu), f = fu - s0, s1 = s0 + 1, ex = u < 0 ? u : u > MOMEN_L ? u - MOMEN_L : 0;
    const L = (A: Float32Array, k: number) => A[s0 * 3 + k] + (A[s1 * 3 + k] - A[s0 * 3 + k]) * f;
    const T0 = L(ST, 0), T1 = L(ST, 1), T2 = L(ST, 2), S0 = L(SS, 0), S1 = L(SS, 1), S2 = L(SS, 2), N0 = L(SN, 0), N1 = L(SN, 1), N2 = L(SN, 2);
    P[i * 3] = L(SP, 0) + T0 * ex + S0 * rx + N0 * ry;
    P[i * 3 + 1] = L(SP, 1) + T1 * ex + S1 * rx + N1 * ry;
    P[i * 3 + 2] = L(SP, 2) + T2 * ex + S2 * rx + N2 * ry;
    const qx = rn[i * 3], qy = rn[i * 3 + 1], qz = rn[i * 3 + 2];
    Nn[i * 3] = S0 * qx + N0 * qy - T0 * qz; Nn[i * 3 + 1] = S1 * qx + N1 * qy - T1 * qz; Nn[i * 3 + 2] = S2 * qx + N2 * qy - T2 * qz;
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
}
function thinkMomen(c: Creature, dt: number): boolean {
  const m = c.mem, n = net(c) as { md?: string; h?: number };
  m.persistent = true; m.noCap = true;
  const q = near(c);
  // flying loops over the roofs; sometimes a dive onto a unit's head
  m.a = (m.a ?? 0) + dt * 0.35;
  const cx = c.home.x, cz = c.home.z;
  let tx = cx + Math.cos(m.a) * 14, tz = cz + Math.sin(m.a * 1.3) * 5;
  n.h = 4.4;
  m.cd = Math.max(0, (m.cd ?? 8) - dt);
  if (q && q.d < 9 && m.cd <= 0 && (ksPhase() !== 'twilight')) { m.dive = 3; m.cd = 30; }
  if (m.dive > 0 && q) {
    m.dive -= dt; tx = q.p.x; tz = q.p.z; n.h = 1.4;
    if (q.d < 0.9 && !m.wrapped) {
      m.wrapped = 1; playAt('cloth', c, 1, 10); playAt('carpet_rustle', c, 1, 10);
      try { const b = q.p.body as unknown as { panic: number }; b.panic = Math.min(100, (b.panic ?? 0) + 25); } catch { /* body optional */ }
      bus.emit('think', q.p, 'Cloth over my face. Cold and wet.');
    }
  } else m.wrapped = 0;
  // it flies: straight over walls and roofs
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz) || 1, sp = m.dive > 0 ? 4 : 2.2;
  c.x += (dx / d) * Math.min(d, sp * dt); c.z += (dz / d) * Math.min(d, sp * dt);
  c.facing = c.targetFacing = Math.atan2(dz, dx);
  c.vx = 0; c.vz = 0; c.speed = 0;
  return true;
}

// ------------------------------------------------------------------ mokumokuren
// a run of four old shōji between a grooved sill, a lintel and two square posts: each panel a frame of stiles and
// rails with a kumiko lattice, the washi yellowed and water-stained, patched, torn open in places with flaps
// curling off. In twelve of the panes the paper is torn round a human eye: wet, bloodshot, brown-irised, set in a
// socket of pale skin with a lower lid and an upper lid that opens, lashes on it
const MK_W = 0.45, MK_H = 1.62, MK_Y0 = 0.1, MK_COLS = 3, MK_ROWS = 8;
const mkCell = (j: number, col: number, row: number) => {
  const x0 = -0.9 + j * MK_W + 0.035, cw = (MK_W - 0.07) / MK_COLS, ch = (MK_H - 0.07) / MK_ROWS;
  return { x: x0 + (col + 0.5) * cw, y: MK_Y0 + 0.035 + (row + 0.5) * ch, w: cw, h: ch };
};
const mkEye = (i: number, j: number) => mkCell(j, (i + j) % 2 ? 0 : (i % 2 ? 2 : 1), [1, 4, 6][i] - (j % 2));
const MK_ER = 0.034;
function buildMoku(): Rig {
  const R = newRig(1.4) as TRig; R.m = {};
  const eyeAt = new Set<string>();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const e = mkEye(i, j); eyeAt.add(`${e.x.toFixed(3)},${e.y.toFixed(3)}`); }
  part(R, 'frame', R.body, [0, 0, 0], (mb) => {
    // the sill with its two runner grooves, the lintel, the posts
    mb.box(0, 0, 0, 2.02, 0.1, 0.16, 'jp_wood_old', { color: 0x8a6a4a });
    for (const z of [-0.035, 0.035]) mb.box(0, 0.096, z, 1.9, 0.006, 0.022, 'jp_wood_old', { color: 0x3a2a1a });
    mb.box(0, MK_Y0 + MK_H + 0.01, 0, 2.02, 0.1, 0.16, 'jp_wood_old', { color: 0x7a5a3a });
    for (const x of [-0.98, 0.98]) mb.box(x, 0, 0, 0.11, MK_Y0 + MK_H + 0.12, 0.13, 'jp_wood_old', { color: 0x6a4a30 });
    for (let j = 0; j < 4; j++) {
      const z = j % 2 ? -0.035 : 0.035, x0 = -0.9 + j * MK_W, xc = x0 + MK_W / 2;
      // the panel's frame: stiles and rails, a deeper bottom rail
      for (const x of [x0 + 0.0175, x0 + MK_W - 0.0175]) mb.box(x, MK_Y0, z, 0.035, MK_H, 0.03, 'jp_wood_old', { color: 0xa88a62 });
      mb.box(xc, MK_Y0, z, MK_W, 0.06, 0.03, 'jp_wood_old', { color: 0xa08460 }); mb.box(xc, MK_Y0 + MK_H - 0.035, z, MK_W, 0.035, 0.03, 'jp_wood_old', { color: 0xa88a62 });
      // the kumiko lattice
      const c0 = mkCell(j, 0, 0);
      for (let k = 1; k < MK_COLS; k++) { const x = x0 + 0.035 + k * c0.w; if (!(j === 2 && k === 1)) mb.box(x, MK_Y0 + 0.035, z + 0.004, 0.011, MK_H - 0.07, 0.016, 'jp_wood_old', { color: 0xc0a47a }); else { mb.box(x, MK_Y0 + 0.035, z + 0.004, 0.011, 0.62, 0.016, 'jp_wood_old', { color: 0xc0a47a }); mb.box(x, MK_Y0 + 0.86, z + 0.004, 0.011, MK_H - 0.9, 0.016, 'jp_wood_old', { color: 0xc0a47a }); } }
      for (let r = 1; r < MK_ROWS; r++) mb.box(xc, MK_Y0 + 0.035 + r * c0.h - 0.0055, z + 0.004, MK_W - 0.07, 0.011, 0.016, 'jp_wood_old', { color: 0xc0a47a });
      // the washi, pane by pane, on the back of the lattice: some torn round an eye, some torn and flapping
      for (let col = 0; col < MK_COLS; col++) for (let row = 0; row < MK_ROWS; row++) {
        const c = mkCell(j, col, row), zz = z - 0.006, hx = c.w / 2, hy = c.h / 2;
        const stain = hashf(j * 31 + col, row, 9671), tint = mixHex(0xf4ecd8, 0xc8b088, stain < 0.2 ? 0.5 : stain * 0.25);
        const isEye = eyeAt.has(`${c.x.toFixed(3)},${c.y.toFixed(3)}`), isMouth = j === 1 && col === 1 && row === 2, torn = !isEye && !isMouth && hashf(j, col * 9 + row, 9673) < 0.12;
        const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
        if (!isEye && !torn && !isMouth) {
          const q = [[c.x - hx, c.y - hy, zz], [c.x + hx, c.y - hy, zz], [c.x + hx, c.y + hy, zz], [c.x - hx, c.y + hy, zz]];
          mb.quadRaw(q, UV, 'c_yk_wpaper', tint, 1); mb.quadRaw([...q].reverse(), UV, 'c_yk_wpaper', mixHex(tint, 0x6a5a40, 0.3), 1);
          if (hashf(j, col * 7 + row, 9675) < 0.15) { const pw = hx * 0.9, py = hy * 0.7; const p = [[c.x - pw, c.y - py, zz + 0.0015], [c.x + pw, c.y - py, zz + 0.0015], [c.x + pw, c.y + py, zz + 0.0015], [c.x - pw, c.y + py, zz + 0.0015]]; mb.quadRaw(p, UV, 'c_yk_wpaper', 0xfaf6ec, 1); }
          continue;
        }
        // a torn pane: the paper ring round a jagged hole, the hole round an eye or open on the dark inside
        const M = 14, hr = isEye ? MK_ER * 1.45 : isMouth ? hx * 0.78 : Math.min(hx, hy) * (0.45 + hashf(j, row, 9677) * 0.3);
        const edge = (k: number): V3 => { const a = (k / M) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), s = Math.min(hx / Math.abs(ca || 1e-6), hy / Math.abs(sa || 1e-6)); return [c.x + ca * s, c.y + sa * s, zz]; };
        const hole = (k: number): V3 => { const a = (k / M) * Math.PI * 2, rr = hr * (0.8 + hashf(k, j * 13 + row, 9679) * 0.45); return [c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr * (isEye ? 0.8 : isMouth ? 0.4 : 1.1), zz]; };
        for (let k = 0; k < M; k++) {
          const q = [edge(k), edge(k + 1), hole(k + 1), hole(k)];
          mb.quadRaw(q, UV, 'c_yk_wpaper', tint, 1); mb.quadRaw([...q].reverse(), UV, 'c_yk_wpaper', mixHex(tint, 0x6a5a40, 0.3), 1);
        }
        if (isMouth) {
          // one pane holds a mouth: pale lips pressed to the tear from behind, a person's teeth, the dark of a throat
          mb.quadRaw([[c.x - hx, c.y - hy, zz - 0.03], [c.x + hx, c.y - hy, zz - 0.03], [c.x + hx, c.y + hy, zz - 0.03], [c.x - hx, c.y + hy, zz - 0.03]], UV, 'c_yk_flesh', 0x1a0a0a, 1);
          mb.push(); mb.translate(c.x, c.y, zz - 0.004); mb.scale(1, 0.42, 0.5); torus(mb, 0, 0, 0, hx * 0.62, 0.014, 18, 6, 'c_yk_skin', { color: 0xd8a8a0 }); mb.pop();
          teethRow(mb, (t) => [c.x - hx * 0.5 + t * hx, c.y + 0.016, zz - 0.006 - Math.sin(t * Math.PI) * 0.006], 10, true, 0.016, 10);
          teethRow(mb, (t) => [c.x - hx * 0.46 + t * hx * 0.92, c.y - 0.016, zz - 0.006 - Math.sin(t * Math.PI) * 0.006], 9, false, 0.013, 11, { gap: [5] });
        } else if (torn) {
          // a flap of the torn paper curling forward off the hole's edge, the dark of the house behind
          const h0 = hole(3), h1 = hole(5);
          strip(mb, [[(h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2, zz], [(h0[0] + h1[0]) / 2 - 0.01, (h0[1] + h1[1]) / 2 - 0.025, zz + 0.02], [(h0[0] + h1[0]) / 2 - 0.015, (h0[1] + h1[1]) / 2 - 0.035, zz + 0.045]], [0.022, 0.02, 0.012], [0, 0, 1], 'c_yk_wpaper', [tint, mixHex(tint, 0xa89068, 0.3)]);
          mb.quadRaw([[c.x - hx, c.y - hy, zz - 0.03], [c.x + hx, c.y - hy, zz - 0.03], [c.x + hx, c.y + hy, zz - 0.03], [c.x - hx, c.y + hy, zz - 0.03]], UV, 'c_yk_flesh', 0x0e0a0a, 1);
        } else {
          // the skin of the socket filling the hole round the eye, and the lower lid
          mb.push(); mb.translate(c.x, c.y, zz + 0.002); mb.scale(1, 0.8, 0.45);
          torus(mb, 0, 0, 0, MK_ER * 1.25, MK_ER * 0.45, 16, 6, 'c_yk_skin', { color: 0xe0b8a4 });
          mb.pop();
          mb.push(); mb.translate(c.x, c.y, zz + 0.006); mb.rotateX(2.1); eyelid(mb, MK_ER, 'c_yk_skin', 0xe8c4b0, { lash: 6, lashLen: 0.3 }); mb.pop();
        }
      }
    }
  });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const e = mkEye(i, j), z = (j % 2 ? -0.035 : 0.035) - 0.002;
    const iris = [0x4a2a18, 0x3a2414, 0x5a3a20, 0x2a1a10][(i + j) % 4];
    part(R, `e${i}${j}`, R.body, [e.x, e.y, z], (mb) => { eyeball(mb, MK_ER, iris, { white: (i * 4 + j) % 3 === 0 ? 0xffe0d8 : 0xffffff }); });
    part(R, `l${i}${j}`, R.body, [e.x, e.y, z + 0.004], (mb) => { eyelid(mb, MK_ER, 'c_yk_skin', 0xecc8b4, { lash: 10, lashLen: 0.5 }); });
  }
  return R;
}
function animateMoku(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, n = netOf(c) as { open?: number };
  R.m.o = (R.m.o ?? 0) + ((n.open ?? 0) - (R.m.o ?? 0)) * Math.min(1, dt * 7);
  const p = pl();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const lid = R.parts[`l${i}${j}`], eye = R.parts[`e${i}${j}`];
    const own = Math.max(0, Math.min(1, R.m.o * 1.4 - ((i * 4 + j) * 0.37 % 1) * 0.4)) * ((t * 0.3 + i + j * 2) % 5 < 0.1 ? 0 : 1);
    if (lid) lid.rotation.set(-1.8 * own, 0, 0);
    if (eye && p) { const a = Math.atan2(p.x - c.x, p.z - c.z) - c.facing; eye.rotation.set(Math.sin(t * 0.3 + i) * 0.1, Math.max(-0.6, Math.min(0.6, a)), 0); }
  }
}
function thinkMoku(c: Creature, dt: number): boolean {
  const n = net(c) as { open?: number }, m = c.mem;
  m.persistent = true; m.noCap = true; stop(c);
  const q = near(c);
  if (!q || q.d > 12) { n.open = 0; return true; }
  // open while the unit is near and looking elsewhere; shut the moment it turns to them
  const a = Math.atan2(c.z - q.p.z, c.x - q.p.x) - q.p.facing;
  const looking = Math.cos(a) > 0.75;
  if (looking) { if (n.open) playAt('paper', c, 0.4, 8, 1.5); n.open = 0; } else n.open = 1;
  m.st = looking ? (m.st ?? 0) + dt : 0;
  return true;
}

// ------------------------------------------------------------------ the defs
const COMMON = { hp: 9999, turn: 6, sight: 8, fov: 3, hearing: 1, zones: [KS_ZONE], diet: 'none' as const, gore: { blood: 'none' as const, gib: false } };
const defs = [
  def({
    ...COMMON, key: 'yk_kasa', name: 'Kasa-obake', code: 'KS-07 // THE OLD UMBRELLA', temperament: 'curious', threat: 2, walk: 0.9, run: 2.4, radius: 0.28, height: 1.4, weight: 1, maxPerZone: 3,
    rule: { name: 'DO NOT STRIKE THE UMBRELLA', text: 'An old paper umbrella that has grown an eye and a tongue and hops on its one leg. It follows people about, curious. Leave it be. Struck, it tears in two and both halves bite.', tell: 'A clack of a single geta, hopping.' },
    sounds: { idle: 'tim_giggle', alert: 'paper', attack: 'tim_lick', hurt: 'paper' },
    scan: { cls: 'Tsukumogami / object (Kisaragi)', notes: ['A janome-pattern paper umbrella, very old, furled. One eye in the paper, a long tongue, the handle become a leg in a geta.', 'Follows units at a short distance, hopping. Has not been seen to harm anyone who left it alone.', 'Struck with a pipe, it tore along a rib and there were two of them.'] },
    build: buildKasa, animate: animateKasa, think: thinkKasa,
  }),
  def({
    ...COMMON, key: 'yk_chochin', name: 'Chōchin-obake', code: 'KS-07b // THE LANTERN', temperament: 'neutral', threat: 2, walk: 0.6, run: 2.2, radius: 0.25, height: 2.0, weight: 0.7, maxPerZone: 3, flags: { flying: true },
    rule: { name: 'KEEP TO THE LIGHT', text: 'A paper lantern split open into a grin along one rib, floating up the road. After dark the street\'s lanterns go out one by one; it licks whoever stands in the dark too long. Stay in a lantern\'s light, carry a flame, or relight the lanterns.', tell: 'A warm light moving where no one carries one.' },
    sounds: { idle: 'fire_crackle', alert: 'tim_giggle', attack: 'tim_lick' },
    scan: { cls: 'Tsukumogami / lantern (Kisaragi)', notes: ['A red paper chōchin torn open along one rib into a mouth. A single eye, a long tongue. Lit from inside by nothing anyone could find.', 'Drifts at head height. Indifferent to units standing in light.', 'Licks. The burns are the shape of a tongue.'] },
    build: buildChochin, animate: animateChochin, think: thinkChochin,
  }),
  def({
    ...COMMON, key: 'yk_betobeto', name: 'Betobeto-san', code: 'KS-04 // FOOTSTEPS', temperament: 'neutral', threat: 2, walk: 1.2, run: 2.6, radius: 0.3, height: 0.9, weight: 0, maxPerZone: 1, flags: { immortal: true, noCorpse: true, ghost: true },
    rule: { name: 'LET IT GO AHEAD', text: 'After dark, wooden sandals clack along behind you on the road, keeping your pace. Step aside and stand still a moment: it passes. Run from it and it treads on your heels.', tell: 'Geta behind you. When you stop, they stop.' },
    sounds: { idle: 'step_wood', alert: 'step_wood' },
    scan: { cls: 'Invisible / follower (Kisaragi)', notes: ['Nothing on the lens but a faint round shape and a pair of geta. The geta are real; the sound is real.', 'Matches the pace of the unit it follows exactly.', 'Overtakes and is gone when the unit stands aside.'] },
    build: buildBetobeto, animate: animateBetobeto, think: thinkBetobeto,
  }),
  def({
    ...COMMON, key: 'yk_zori', name: 'Bake-zōri', code: 'KS-08 // THE SANDAL', temperament: 'skittish', threat: 0, walk: 1.0, run: 2.2, radius: 0.15, height: 0.5, weight: 0.6, maxPerZone: 2,
    rule: { name: 'AMBIENT', text: 'A worn-out straw sandal with an eye and thin arms and legs, running round the houses singing to itself. It runs from people.', tell: 'A small voice singing under a porch.' },
    sounds: { idle: 'hud_squeak', alert: 'tim_giggle' },
    scan: { cls: 'Tsukumogami / object (Kisaragi)', notes: ['A straw zōri, very worn, red cloth thong. One eye in the sole. Runs on two straw legs.', 'Sings the same three notes.'] },
    build: buildZori, animate: animateZori, think: thinkZori,
  }),
  def({
    ...COMMON, key: 'yk_akaname', name: 'Akaname', code: 'KS-09 // THE FILTH-LICKER', temperament: 'skittish', threat: 0, walk: 0.8, run: 2.2, radius: 0.2, height: 0.7, weight: 0, maxPerZone: 2,
    rule: { name: 'AMBIENT', text: 'A small red thing that licks the filth off the trash station, the well and the bath. Leave it to its work. Come too close and it licks your hand and runs.', tell: 'Licking in the dark by the bins.' },
    sounds: { idle: 'tim_lick', alert: 'tim_giggle' },
    scan: { cls: 'Scavenger / small (Kisaragi)', notes: ['Red skin, a toad\'s mouth, one claw to each foot. Black hair standing up.', 'Cleans. The trash station it works at is the cleanest place on the street.'] },
    build: buildAkaname, animate: animateAkaname, think: thinkAkaname,
  }),
  def({
    ...COMMON, key: 'yk_momen', name: 'Ittan-momen', code: 'KS-10 // THE BOLT OF CLOTH', temperament: 'neutral', threat: 1, walk: 2.2, run: 4, radius: 0.3, height: 4.5, weight: 0, maxPerZone: 1, flags: { flying: true, immortal: true, noCorpse: true },
    rule: { name: 'AMBIENT', text: 'A long bolt of white cotton flying over the roofs. After the sun is down it sometimes comes down on somebody\'s face.', tell: 'Something white going over the roofs against the sky.' },
    sounds: { idle: 'cloth', alert: 'carpet_rustle' },
    scan: { cls: 'Aerial / textile (Kisaragi)', notes: ['About ten metres of plain white cotton (tan), flying in a travelling wave.', 'Has wrapped a unit\'s head once; let go when the unit stopped struggling.'] },
    build: buildMomen, animate: animateMomen, think: thinkMomen,
  }),
  def({
    ...COMMON, key: 'yk_mokumoku', name: 'Mokumokuren', code: 'KS-11 // EYES IN THE SHŌJI', temperament: 'neutral', threat: 0, walk: 0, run: 0, turn: 0, radius: 0.2, height: 1.8, weight: 0, maxPerZone: 2, flags: { immortal: true, noCorpse: true },
    rule: { name: 'AMBIENT', text: 'The torn paper of a shut house\'s shōji is full of eyes. They are open when you look away.', tell: 'The feeling of being looked at from a shut house.' },
    sounds: { idle: 'paper' },
    scan: { cls: 'Structural / watcher (Kisaragi)', notes: ['Twelve eyes in the panes of a paper screen. All close when observed directly.', 'They follow the unit while it is not looking. The lens catches them half-open.'] },
    build: buildMoku, animate: animateMoku, think: thinkMoku,
  }),
];
for (const d of defs) (d as unknown as { handlesSevered: boolean }).handlesSevered = true;

/** spawn one of the street's things at (x, z) with its home there */
export function spawnThing(key: string, zk: string, x: number, z: number, facing?: number): Creature | null {
  const c = CS()?.spawn?.(key, zk, x, z);
  if (!c) return null;
  c.home = { x, z };
  if (facing !== undefined) c.facing = c.targetFacing = facing;
  return c;
}
void THREE;
KS_HOOKS.spawnThing = spawnThing;
