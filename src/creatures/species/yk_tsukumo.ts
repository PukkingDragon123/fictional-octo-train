import * as THREE from 'three';
import { def, part, newRig, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { worldMaterial } from '../../gfx/materials';
import { ph } from '../../gfx/pixel';
import { rod, torus } from '../../content/furniture/b_common';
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
function buildKasa(): Rig {
  const R = newRig(1.2) as TRig; R.m = {};
  const body = part(R, 'hop', R.body, [0, 0, 0], () => {});
  part(R, 'leg', body, [0, 0, 0], (mb) => {
    // a geta: the board and its two teeth, the red thong
    mb.box(0, 0.06, 0, 0.11, 0.025, 0.22, 'jp_wood_old'); mb.box(0, 0.025, 0.06, 0.1, 0.05, 0.02, 'jp_wood_old'); mb.box(0, 0.025, -0.06, 0.1, 0.05, 0.02, 'jp_wood_old');
    rod(mb, 0, 0.075, 0.08, 0, 0.12, 0.02, 0.008, 3, 'c_yk_verm');
    // the handle become a leg: bamboo shaft, a knee knot
    rod(mb, 0, 0.07, 0.02, 0, 0.55, 0, 0.022, 6, 'jp_bamboo');
    mb.sphere(0, 0.32, 0.005, 0.03, 6, 4, 'jp_bamboo');
  });
  part(R, 'canopy', body, [0, 0.52, 0], (mb) => {
    // furled paper on its ribs: a tall cone, slightly open at the hem, a lacquered tip
    const N = 12;
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2, rb = 0.3 + (k % 2) * 0.03;
      mb.quadRaw([[Math.cos(a0) * rb, 0, Math.sin(a0) * rb], [Math.cos(a1) * rb, 0, Math.sin(a1) * rb], [Math.cos(a1) * 0.02, 0.86, Math.sin(a1) * 0.02], [Math.cos(a0) * 0.02, 0.86, Math.sin(a0) * 0.02]],
        [[k / N, 0], [(k + 1) / N, 0], [(k + 1) / N, 1], [k / N, 1]], 'jp_janome', 0xffffff, 1);
      mb.quadRaw([[Math.cos(a0) * 0.02, 0.86, Math.sin(a0) * 0.02], [Math.cos(a1) * 0.02, 0.86, Math.sin(a1) * 0.02], [Math.cos(a1) * rb, 0, Math.sin(a1) * rb], [Math.cos(a0) * rb, 0, Math.sin(a0) * rb]],
        [[k / N, 1], [(k + 1) / N, 1], [(k + 1) / N, 0], [k / N, 0]], 'jp_janome', 0x7a6a5a, 0.7);
      rod(mb, Math.cos(a0) * rb, 0, Math.sin(a0) * rb, Math.cos(a0) * 0.02, 0.86, Math.sin(a0) * 0.02, 0.006, 3, 'jp_bamboo');
    }
    mb.cylinder(0, 0.85, 0, 0.022, 0.14, 6, 'jp_lacquer', { rTop: 0.01 });
    mb.cylinder(0, -0.03, 0, 0.04, 0.05, 6, 'jp_lacquer');
    // a tear in the paper flapping on one side
    mb.box(-0.22, 0.25, 0.1, 0.004, 0.16, 0.1, 'jp_janome', { color: 0xd8c8b0 });
  });
  part(R, 'eye', R.parts.canopy, [0, 0.42, 0.21], (mb) => { mb.sphere(0, 0, 0, 0.085, 9, 6, 'c_yk_eye', { sy: 1.1 }); });
  part(R, 'lid', R.parts.eye, [0, 0.02, 0.012], (mb) => { mb.box(0, 0.04, 0, 0.19, 0.09, 0.09, 'jp_janome', { color: 0xe0d0b8 }); });
  part(R, 'tongue', R.parts.canopy, [0, 0.22, 0.2], (mb) => {
    mb.box(0, 0.0, 0.015, 0.12, 0.035, 0.03, 'c_yk_mouth');
    for (let k = 0; k < 5; k++) mb.box(0, -0.02 - k * 0.06, 0.03 + k * 0.012, 0.07 - k * 0.006, 0.065, 0.016, 'c_yk_tongue');
  });
  return R;
}
function animateKasa(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, m = R.m;
  const sp = Math.hypot(c.vx, c.vz);
  m.ph = (m.ph ?? Math.random() * 6) + dt * (3 + sp * 7);
  const hop = Math.max(0, Math.sin(m.ph)) * (0.06 + Math.min(1, sp) * 0.22);
  const hopO = R.parts.hop; if (hopO) hopO.position.y = hop;
  rot(R, 'canopy', Math.sin(m.ph) * 0.08, Math.sin(t * 0.7) * 0.2, Math.cos(m.ph * 0.5) * 0.08);
  rot(R, 'tongue', 0.2 + Math.sin(t * 3.1) * 0.25, 0, Math.sin(t * 2.3) * 0.3);
  const blink = (t * 0.37 + c.id.length) % 3 < 0.12 ? 1 : 0;
  const lid = R.parts.lid; if (lid) lid.scale.y = blink ? 1 : 0.12, lid.position.y = blink ? -0.01 : 0.07;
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
function buildChochin(): Rig {
  const R = newRig(1.8) as TRig; R.m = {};
  const fl = part(R, 'float', R.body, [0, 1.35, 0], () => {});
  partMat(R, 'paper', fl, [0, 0, 0], glowM(), (mb) => {
    // the paper body on its rings, a long split across the middle for the mouth
    const N = 14, H = 0.62, rr = (y: number) => 0.2 + Math.sin((y / H) * Math.PI) * 0.06;
    for (let j = 0; j < 6; j++) {
      const y0 = (j / 6) * H, y1 = ((j + 1) / 6) * H;
      for (let k = 0; k < N; k++) {
        if (j === 2 && k >= 1 && k <= 5) continue;
        const a0 = (k / N) * Math.PI * 2 - Math.PI / 2 + 0.6, a1 = ((k + 1) / N) * Math.PI * 2 - Math.PI / 2 + 0.6;
        const r0 = rr(y0), r1 = rr(y1);
        mb.quadRaw([[Math.cos(a0) * r0, y0, -Math.sin(a0) * r0], [Math.cos(a1) * r0, y0, -Math.sin(a1) * r0], [Math.cos(a1) * r1, y1, -Math.sin(a1) * r1], [Math.cos(a0) * r1, y1, -Math.sin(a0) * r1]],
          [[k / N, j / 6], [(k + 1) / N, j / 6], [(k + 1) / N, (j + 1) / 6], [k / N, (j + 1) / 6]], 'jp_chochin', 0xffffff, 1, 0.95);
      }
    }
  });
  part(R, 'caps', fl, [0, 0, 0], (mb) => {
    mb.cylinder(0, -0.04, 0, 0.13, 0.05, 10, 'jp_lacquer'); mb.cylinder(0, 0.61, 0, 0.13, 0.05, 10, 'jp_lacquer');
    rod(mb, 0, 0.66, 0, 0, 0.9, 0, 0.006, 3, 'jp_straw');
    // the dark inside of the mouth
    mb.box(0, 0.26, 0.17, 0.26, 0.08, 0.02, 'c_yk_mouth');
  });
  part(R, 'eye', fl, [0.06, 0.44, 0.22], (mb) => { mb.sphere(0, 0, 0, 0.065, 8, 6, 'c_yk_eye'); });
  part(R, 'tongue', fl, [0, 0.24, 0.2], (mb) => { for (let k = 0; k < 7; k++) mb.box(0, -k * 0.07, 0.02 + k * 0.02, 0.08 - k * 0.006, 0.075, 0.018, 'c_yk_tongue'); });
  return R;
}
function animateChochin(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, n = netOf(c) as { md?: string };
  const fl = R.parts.float;
  const lick = n.md === 'lick' ? 1 : 0;
  R.m.l = (R.m.l ?? 0) + (lick - (R.m.l ?? 0)) * Math.min(1, dt * 6);
  if (fl) { fl.position.y = 1.35 + Math.sin(t * 1.3 + c.id.length) * 0.1 - R.m.l * 0.3; fl.rotation.set(Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.4) * 0.3, Math.sin(t * 1.1) * 0.06); }
  rot(R, 'tongue', 0.3 + Math.sin(t * 2.6) * 0.3 + R.m.l * Math.sin(t * 14) * 0.4, 0, Math.sin(t * 1.9) * 0.3);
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
      if (i > 0 && i < N - 1) { const t = onS(xm, yT(xm) - 0.016, 0.004); mb.box(t[0], t[1] - 0.016, t[2], (x1 - x0) * 0.82, 0.034, 0.02, 'c_yk_cloth', { color: 0xf4eedc }); }
      if (i > 2 && i < N - 3 && i % 2 === 0) { const t = onS(xm, yB(xm) + 0.012, 0.004); mb.box(t[0], t[1], t[2] - 0.004, (x1 - x0) * 0.7, 0.026, 0.018, 'c_yk_cloth', { color: 0xe8e2d0 }); }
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
      // a geta: a planed paulownia board with rounded ends, two teeth under it, a vermilion hanao with its front knot
      mb.box(0, 0.06, 0, 0.1, 0.024, 0.19, 'jp_wood_old', { color: 0xe8d8b8 });
      for (const z of [-0.095, 0.095]) mb.cylinder(0, 0.06, z, 0.05, 0.024, 8, 'jp_wood_old', { color: 0xe8d8b8 });
      for (const z of [-0.065, 0.065]) mb.box(0, 0.0, z, 0.098, 0.06, 0.022, 'jp_wood_old', { color: 0xc8b090 });
      rod(mb, 0, 0.074, 0.09, -0.042, 0.1, -0.03, 0.008, 4, 'c_yk_verm'); rod(mb, 0, 0.074, 0.09, 0.042, 0.1, -0.03, 0.008, 4, 'c_yk_verm');
      rod(mb, -0.042, 0.1, -0.03, -0.045, 0.074, -0.04, 0.007, 4, 'c_yk_verm'); rod(mb, 0.042, 0.1, -0.03, 0.045, 0.074, -0.04, 0.007, 4, 'c_yk_verm');
      mb.sphere(0, 0.082, 0.088, 0.012, 5, 4, 'c_yk_verm');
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
function buildZori(): Rig {
  const R = newRig(0.5) as TRig; R.m = {};
  const bod = part(R, 'sole', R.body, [0, 0.18, 0], (mb) => {
    // a worn straw sandal stood on its heel: an oval woven sole with a braided rim and inner braid rings,
    // the red velvet thong in a V from the toe knot, one huge eye, and a long tongue out of a slit mouth
    mb.push(); mb.translate(0, 0.13, 0); mb.rotateX(Math.PI / 2); mb.scale(1, 1, 2.2);
    mb.cylinder(0, -0.014, 0, 0.068, 0.028, 16, 'jp_straw', { color: 0xd8c088 });
    torus(mb, 0, 0.0, 0, 0.066, 0.011, 16, 4, 'jp_straw', { color: 0xc8a868 });
    torus(mb, 0, -0.016, 0, 0.044, 0.004, 14, 3, 'jp_straw', { color: 0xb89858 });
    torus(mb, 0, -0.016, 0, 0.022, 0.004, 10, 3, 'jp_straw', { color: 0xb89858 });
    mb.pop();
    mb.sphere(0, 0.25, 0.024, 0.014, 6, 4, 'c_yk_verm');
    rod(mb, 0, 0.25, 0.024, -0.058, 0.12, 0.03, 0.009, 4, 'c_yk_verm'); rod(mb, 0, 0.25, 0.024, 0.058, 0.12, 0.03, 0.009, 4, 'c_yk_verm');
    for (const x of [-0.058, 0.058]) mb.sphere(x, 0.12, 0.022, 0.012, 5, 3, 'c_yk_verm');
    // the eye, with a straw lid and lashes of loose straw
    mb.sphere(0, 0.16, 0.022, 0.05, 9, 6, 'c_yk_eye');
    mb.box(0, 0.2, 0.03, 0.11, 0.022, 0.03, 'jp_straw', { color: 0xc8a868 });
    for (let k = -2; k <= 2; k++) rod(mb, k * 0.02, 0.21, 0.04, k * 0.03, 0.25, 0.05, 0.003, 3, 'jp_straw');
    mb.box(0, 0.07, 0.018, 0.07, 0.016, 0.012, 'c_yk_mouth');
    for (let k = 0; k < 5; k++) mb.box(0, 0.06 - k * 0.028, 0.03 + k * 0.012, 0.034 - k * 0.003, 0.03, 0.008, 'c_yk_tongue');
    // loose straws sticking out of the worn heel
    for (let k = 0; k < 4; k++) rod(mb, -0.03 + k * 0.02, -0.01, 0.0, -0.05 + k * 0.035, -0.045, 0.01, 0.003, 3, 'jp_straw');
  });
  for (const s of [-1, 1]) {
    part(R, s < 0 ? 'armL' : 'armR', bod, [s * 0.07, 0.17, 0], (mb) => {
      rod(mb, 0, 0, 0, s * 0.06, -0.04, 0.02, 0.009, 3, 'jp_straw'); rod(mb, s * 0.06, -0.04, 0.02, s * 0.11, -0.1, 0.03, 0.008, 3, 'jp_straw');
      for (let k = -1; k <= 1; k++) rod(mb, s * 0.11, -0.1, 0.03, s * 0.12 + k * 0.01, -0.13, 0.04, 0.003, 3, 'jp_straw');
    });
    part(R, s < 0 ? 'legL' : 'legR', bod, [s * 0.04, -0.02, 0], (mb) => {
      rod(mb, 0, 0, 0, 0, -0.16, 0.0, 0.009, 3, 'jp_straw'); mb.sphere(0, -0.08, 0, 0.012, 5, 3, 'jp_straw');
      mb.box(0, -0.165, 0.02, 0.035, 0.012, 0.055, 'jp_straw', { color: 0xc8a868 });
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
function buildAkaname(): Rig {
  const R = newRig(0.7) as TRig; R.m = {};
  const hip = part(R, 'hip', R.body, [0, 0.22, 0], (mb) => {
    // a squat red body like a toad stood up, pot-bellied, a loincloth of rag
    mb.sphere(0, 0.12, 0, 0.16, 9, 7, 'c_yk_red', { sy: 1.1 });
    mb.box(0, 0.0, 0.02, 0.24, 0.07, 0.22, 'c_yk_cloth', { color: 0x8a8070 });
  });
  const head = part(R, 'head', hip, [0, 0.27, 0.02], (mb) => {
    // a wide flat head, all mouth: a frog's lipless grin, small yellow eyes high up, black hair standing up
    mb.sphere(0, 0.08, 0, 0.15, 10, 7, 'c_yk_red', { sy: 0.75 });
    mb.box(0, 0.04, 0.12, 0.2, 0.025, 0.04, 'c_yk_mouth');
    for (const s of [-1, 1]) mb.sphere(s * 0.08, 0.15, 0.08, 0.028, 6, 4, 'c_yk_kpeye');
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI - Math.PI; mb.push(); mb.translate(Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.06 - 0.02); mb.rotateZ(Math.cos(a) * 0.5); mb.box(0, 0.05, 0, 0.02, 0.12, 0.02, 'c_yk_hairb'); mb.pop(); }
  });
  part(R, 'tongue', head, [0, 0.04, 0.13], (mb) => { for (let k = 0; k < 6; k++) mb.box(0, -k * 0.012, 0.03 + k * 0.05, 0.06 - k * 0.004, 0.014, 0.06, 'c_yk_tongue'); });
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'L' : 'R';
    part(R, 'arm' + sd, hip, [s * 0.14, 0.18, 0.02], (mb) => { rod(mb, 0, 0, 0, s * 0.06, -0.18, 0.06, 0.025, 5, 'c_yk_red'); for (let k = -1; k <= 1; k++) rod(mb, s * 0.06, -0.18, 0.06, s * 0.06 + k * 0.02, -0.23, 0.09, 0.008, 3, 'c_yk_red'); });
    part(R, 'leg' + sd, hip, [s * 0.08, 0.0, 0], (mb) => {
      rod(mb, 0, 0, 0, s * 0.04, -0.2, 0.02, 0.03, 5, 'c_yk_red');
      // one great claw on each foot
      mb.box(s * 0.04, -0.21, 0.05, 0.07, 0.025, 0.1, 'c_yk_red'); rod(mb, s * 0.04, -0.21, 0.1, s * 0.04, -0.22, 0.16, 0.012, 3, 'c_yk_beak');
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
const SEGS = 14;
function buildMomen(): Rig {
  const R = newRig(4) as TRig; R.m = {};
  for (let k = 0; k < SEGS; k++) part(R, 'seg' + k, R.body, [0, 0, 0], (mb) => {
    // a bolt of bleached cotton: each length hemmed along both edges with a running stitch, a fold crease,
    // the leading end rolled with two slits of eyes in it, the trailing end frayed into threads
    const tint = k % 3 === 1 ? 0xf0ece2 : 0xffffff;
    mb.box(0, 0, 0, 0.36, 0.008, 0.36, 'c_yk_cloth', { sway: 0.4, color: tint, bevel: false });
    for (const x of [-0.175, 0.175]) {
      mb.box(x, 0.003, 0, 0.018, 0.012, 0.36, 'c_yk_cloth', { color: 0xe4ded2, bevel: false });
      for (let j = 0; j < 4; j++) mb.box(x * 0.92, 0.0095, -0.135 + j * 0.09, 0.004, 0.002, 0.04, 'c_yk_cloth', { color: 0xb8b0a0, bevel: false });
    }
    if (k % 4 === 2) mb.box(0, 0.0045, 0.05, 0.34, 0.002, 0.01, 'c_yk_cloth', { color: 0xd8d2c4, bevel: false });
    if (k === 0) {
      mb.cylinderX(0, 0.012, 0.17, 0.02, 0.37, 8, 'c_yk_cloth', { color: 0xf4f0e8 });
      for (const x of [-0.08, 0.08]) { mb.box(x, 0.006, 0.06, 0.07, 0.006, 0.018, 'c_yk_mouth', { bevel: false }); mb.box(x, 0.008, 0.06, 0.02, 0.006, 0.012, 'c_yk_kpeye', { bevel: false }); }
    }
    if (k === SEGS - 1) for (let f = -6; f <= 6; f++) mb.box(f * 0.028, 0, -0.2 - (f * f % 5) * 0.012, 0.006, 0.004, 0.06 + (f * f % 3) * 0.03, 'c_yk_cloth', { sway: 0.8, color: 0xe8e2d6, bevel: false });
  });
  // at rest (and before it first moves) the strip lies trailed out in a loose S, not stacked on itself
  { let x = 0, z = 0; for (let k = 0; k < SEGS; k++) { const a = Math.sin(k * 0.45) * 0.45, s = R.parts['seg' + k]; if (s) { s.position.set(x, 0.02 + k * 0.003, z); s.rotation.set(0, a, 0); } x += Math.sin(a) * -0.32; z += Math.cos(a) * -0.32; } }
  return R;
}
function animateMomen(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as TRig, n = netOf(c) as { md?: string; h?: number };
  R.m.h = (R.m.h ?? 4) + ((n.h ?? 4.2) - (R.m.h ?? 4)) * Math.min(1, dt * 2);
  // the cloth trails back from its leading edge in a travelling wave
  let x = 0, y = 0, zz = 0, a = 0;
  for (let k = 0; k < SEGS; k++) {
    const s = R.parts['seg' + k]; if (!s) continue;
    const w = Math.sin(t * 4 - k * 0.55) * 0.35, w2 = Math.cos(t * 2.4 - k * 0.4) * 0.25;
    s.position.set(x, R.m.h + y, zz);
    s.rotation.set(w * 0.9, a, w2 * 0.5);
    x += Math.sin(a) * -0.32; zz += Math.cos(a) * -0.32; y += w * 0.12;
    a += w2 * 0.15;
  }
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
function buildMoku(): Rig {
  const R = newRig(1.4) as TRig; R.m = {};
  part(R, 'frame', R.body, [0, 0, 0], (mb) => {
    // a run of torn shōji in a dark frame, the paper patched, the lattice broken in places
    mb.box(0, 0.05, 0, 1.9, 0.1, 0.08, 'jp_wood_old'); mb.box(0, 1.75, 0, 1.9, 0.08, 0.08, 'jp_wood_old');
    for (let k = 0; k <= 4; k++) mb.box(-0.9 + k * 0.45, 0.9, 0, 0.05, 1.7, 0.06, 'jp_wood_old');
    mb.box(0, 0.92, -0.01, 1.84, 1.66, 0.01, 'jp_shoji', { fit: true });
  });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const x = -0.68 + j * 0.45, y = 0.45 + i * 0.5;
    part(R, `e${i}${j}`, R.body, [x + ((i + j) % 2) * 0.05, y, 0.012], (mb) => { mb.sphere(0, 0, 0, 0.06, 8, 6, 'c_yk_eye', { sy: 0.75 }); });
    part(R, `l${i}${j}`, R.body, [x + ((i + j) % 2) * 0.05, y, 0.03], (mb) => { mb.box(0, 0, 0, 0.15, 0.1, 0.012, 'jp_shoji', { color: 0xf0e8d8 }); });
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
    if (lid) { lid.scale.y = Math.max(0.05, 1 - own); lid.position.z = 0.03; }
    if (eye && p) { const a = Math.atan2(p.x - c.x, p.z - c.z) - c.facing; eye.rotation.set(0, Math.max(-0.6, Math.min(0.6, a)), 0); }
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
