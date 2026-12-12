import * as THREE from 'three';
import { def, part, newRig, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { ph } from '../../gfx/pixel';
import { torus, disc, hashf, mixHex, tileFbm } from '../../content/furniture/b_common';
import { sculpt, lathe, limb, strip, pushNormal, tube } from '../../content/furniture/zm_kisaragi_kit';
type V3 = number[];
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
  // round 37c: the kappa's wet hide, mottled olive and pond green, darker blotches, pale warts each with a shadowed
  // rim, and the wet sheen picked out in a few near-white flecks
  A.add('c_yk_kskin', 32, 32, (pc) => {
    pc.each((x, y) => {
      const f = tileFbm(x, y, 32, 32, 4, 2, 9421), g = ph(x, y, 9422);
      let c = mixHex(0x3e6a34, 0x6a9a4a, f);
      if (tileFbm(x, y, 32, 32, 6, 2, 9423) > 0.68) c = mixHex(c, 0x24402a, 0.55);
      if (g > 0.97) c = 0xd8f0c8; else if (g < 0.05) c = mixHex(c, 0x1a2a16, 0.4);
      pc.set(x, y, c);
    });
    for (let k = 0; k < 16; k++) { const x = Math.floor(hashf(k, 1, 9424) * 31), y = Math.floor(hashf(k, 2, 9424) * 31); pc.set(x, y, 0x9ac070); pc.set((x + 1) % 32, (y + 1) % 32, 0x2a4a22); }
  }, 0.32, 0.32);
  // the plastron: horn-yellow with fine growth lines across
  A.add('c_yk_plast', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, y % 4 === 0 ? 0xa89040 : ph(x, y, 9425) < 0.18 ? 0xd8c070 : mixHex(0xc8b05a, 0xe0c878, tileFbm(x, y, 16, 16, 3, 2, 9426)))); }, 0.12, 0.12);
  // a scute's horn: dark olive-brown with streaks and lighter flecks
  A.add('c_yk_scute', 16, 16, (pc) => { pc.each((x, y) => { const f = tileFbm(x, y, 16, 16, 3, 2, 9427); pc.set(x, y, (x + y * 3) % 9 === 0 ? 0x3a2a14 : ph(x, y, 9428) < 0.1 ? 0x9a7a42 : mixHex(0x4a3418, 0x7a5a2e, f)); }); }, 0.14, 0.14);
  A.add('c_yk_horn', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, x % 5 === 0 ? 0xb88a28 : ph(x, y, 9429) < 0.2 ? 0xf0c850 : mixHex(0xd8a838, 0xe8c048, tileFbm(x, y, 16, 16, 2, 2, 9430)))); }, 0.1, 0.1);
  A.add('c_yk_bone', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 9431) < 0.08 ? 0xa8a088 : (x * 3 + y) % 11 === 0 ? 0xc8c0a4 : mixHex(0xe4dcc4, 0xf4ecd8, tileFbm(x, y, 16, 16, 3, 2, 9432)))); }, 0.12, 0.12);
  // its eye: a gold iris with dark streaks, the black pupil a wide horizontal bar like a goat's, a dark ring
  A.add('c_yk_kiris', 16, 16, (pc) => {
    pc.wrap = false;
    pc.each((x, y) => {
      const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (r > 7.6) return;
      const pupil = Math.abs(dy) < 1.6 - Math.abs(dx) * 0.06 && Math.abs(dx) < 5.2;
      pc.set(x, y, pupil ? 0x060604 : r > 6.6 ? 0x2a2008 : Math.sin(a * 9) > 0.6 ? 0xa87a10 : r < 3 ? 0xf0d040 : 0xd8a820);
    });
    pc.set(5, 4, 0xffffff); pc.set(6, 4, 0xfffff0);
  });
  A.add('c_yk_web', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x === 3 || (y === 5 && x % 2) ? 0x6a9a58 : ph(x, y, 9433) < 0.3 ? 0xa8c890 : 0x9cc084)); }, 0.08, 0.08);
  A.add('c_yk_belly', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y % 3 === 0 ? 0x9a9a4a : ph(x, y, 9405) < 0.2 ? 0xb8b05a : 0xc8c070)); });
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
  A.add('c_yk_gum', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 9435) < 0.25 ? 0x5a1a1e : 0x7a2a2a)); });
});

// ------------------------------------------------------------------ the body (round 37c: sculpted)
// A child's size and a frog's hunch: a pear-shaped body under a domed carapace of raised, terraced scutes with a
// flared rim of marginals; the horn plastron in six plates down the belly; a broad flat skull with a heavy brow, a
// hooked horn beak over a lower bill that opens, great gold eyes with a goat's bar pupil under hooded lids; the
// bone dish on the crown in its fringe of wet black hair; long thin arms with knobbed elbows, long webbed fingers
// with claws; bandy legs on long webbed feet. Pond weed hangs off the shell; it drips.
interface KRig extends Rig { m: Record<string, number> }
const SK = 'c_yk_kskin';
function buildKappa(): Rig {
  const R = newRig(1.0) as KRig; R.m = {};
  const hip = part(R, 'hip', R.body, [0, 0.42, 0], () => {});
  // the body's radius at height y (0 at the hip .. 0.46 at the shoulders): a pot belly low, narrow shoulders
  const bodyR = (yn: number) => 0.13 + 0.07 * Math.sin(Math.PI * Math.min(1, (1 - yn) * 0.95 + 0.05));
  part(R, 'trunk', hip, [0, 0, 0], (mb) => {
    sculpt(mb, 18, 12, (p) => {
      const yn = (p.y + 1) / 2, r = bodyR(yn);
      p.set(p.x * r, 0.2 + p.y * 0.24, p.z * (p.z > 0 ? r * 0.98 : r * 0.8));
    }, SK);
    // the plastron: one shallow horn shield hugging the belly, a keel seam down the middle and two cross seams
    const Rb = (yn: number) => bodyR(yn) * Math.sqrt(Math.max(0, 1 - (2 * yn - 1) ** 2));
    const yAt = (yn: number) => 0.2 + (yn * 2 - 1) * 0.24;
    sculpt(mb, 14, 12, (p) => {
      const yn = 0.14 + ((p.y + 1) / 2) * 0.7, r = Rb(yn), x = p.x * r * 0.66;
      const zs = Math.sqrt(Math.max(0, r * r - x * x)) * 0.98;
      const th = Math.sqrt(Math.max(0, 1 - p.x * p.x - p.y * p.y));
      p.set(x, yAt(yn), zs + (p.z > 0 ? 0.004 + th * 0.012 : -0.004));
    }, 'c_yk_plast', { color: 0xc4ae64 });
    const seam = (pts: number[][]) => tube(mb, pts, 0.0035, 'c_yk_horn', { color: 0x5a4a22, segs: 4 });
    seam([0.18, 0.3, 0.45, 0.6, 0.76].map((yn) => [0, yAt(yn), Rb(yn) * 0.98 + 0.014]));
    for (const yn of [0.36, 0.58]) { const r = Rb(yn); seam([-0.55, -0.3, 0, 0.3, 0.55].map((u) => { const x = u * r; return [x, yAt(yn), Math.sqrt(r * r - x * x) * 0.98 + 0.012 * (1 - u * u) + 0.002]; })); }
    // the carapace: a dome on the back, flat where it meets the body, a flared rim
    const SX = 0.25, SY = 0.28, SZ = 0.15, cz = -0.1, cy = 0.25;
    mb.push(); mb.translate(0, cy, cz); mb.rotateX(-0.12);
    sculpt(mb, 20, 14, (p) => {
      const rim = 1 - Math.min(1, Math.abs(p.z) * 4);
      p.set(p.x * SX * (1 + rim * 0.07), p.y * SY * (1 + rim * 0.06), p.z > 0 ? p.z * 0.03 : p.z * SZ - rim * 0.01);
    }, 'c_yk_scute', { color: 0x2e2214 });
    // the scutes, each raised and terraced in its growth rings: five down the spine, four each side, the marginals
    const scute = (u: number, v: number, r: number, col: number, spin: number) => {
      const q = Math.max(0, 1 - u * u - v * v), x = u * SX, y = v * SY, z = -Math.sqrt(q) * SZ;
      const n: V3 = [x / (SX * SX), y / (SY * SY), q > 0.001 ? z / (SZ * SZ) : -0.4];
      pushNormal(mb, [x, y, z - 0.002], n, spin);
      lathe(mb, 0, 0, 0, [[0.001, 0.016], [r * 0.35, 0.016], [r * 0.42, 0.013], [r * 0.62, 0.012], [r * 0.7, 0.008], [r * 0.9, 0.007], [r, 0.0], [r * 0.8, -0.004]], 6, 'c_yk_scute', { color: col });
      mb.pop();
    };
    for (let k = 0; k < 5; k++) scute(0, 0.62 - k * 0.31, 0.072, [0x6a4a26, 0x5e4422, 0x725030][k % 3], Math.PI / 6);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) scute(s * 0.5, 0.46 - k * 0.3, 0.07, [0x5a4020, 0x6e4c2a, 0x4e5a26][(k + (s > 0 ? 1 : 0)) % 3], 0);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; scute(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.038, k % 3 ? 0x5e4422 : 0x4a5222, a); }
    // moss in the seams low on the shell, pond weed hanging off the rim, a freshwater limpet or two
    for (let k = 0; k < 4; k++) { const a = -1.2 - k * 0.5, x = Math.cos(a) * SX * 0.95, y = Math.sin(a) * SY * 0.95; strip(mb, [[x, y, -0.02], [x * 1.05, y - 0.06, -0.03], [x * 1.08, y - 0.13 - k * 0.02, -0.02]], [0.012, 0.009, 0.002], [0, 0, 1], 'c_ks_leaf', [0x2a4a24, 0x3a5a2a], { sway: [0.5, 1] }); }
    for (let k = 0; k < 3; k++) { const u = -0.3 + k * 0.32, v = -0.55 + (k % 2) * 0.2, q = 1 - u * u - v * v; mb.push(); mb.translate(u * SX, v * SY, -Math.sqrt(q) * SZ - 0.012); mb.rotateX(Math.PI / 2); lathe(mb, 0, 0, 0, [[0.012, 0], [0.008, 0.008], [0.001, 0.011]], 7, 'c_yk_bone', { color: 0x9a9070 }); mb.pop(); }
    mb.pop();
  });
  const neck = part(R, 'neck', hip, [0, 0.42, 0.03], (mb) => {
    // a short, thick, wrinkled neck
    lathe(mb, 0, -0.04, 0, [[0.072, 0], [0.066, 0.03], [0.062, 0.06], [0.058, 0.08]], 12, SK);
    for (let k = 0; k < 3; k++) torus(mb, 0, -0.02 + k * 0.025, 0.004, 0.065 - k * 0.003, 0.005, 12, 3, SK, { color: 0x4a6a3a });
  });
  part(R, 'head', neck, [0, 0.02, 0], (mb) => {
    // the skull: broad and flat on top under the dish, a heavy brow, the muzzle running into the beak
    sculpt(mb, 18, 12, (p) => {
      const top = p.y > 0.55 ? 0.55 + (p.y - 0.55) * 0.4 : p.y;
      const brow = p.z > 0.5 && p.y > 0.1 && p.y < 0.55 ? 0.12 * (1 - Math.abs(p.y - 0.32) / 0.23) : 0;
      p.set(p.x * 0.132 * (1 + brow * 0.3), 0.1 + top * 0.115, p.z * 0.128 * (p.z > 0 ? 1.12 + brow : 0.95));
    }, SK);
    // the hooked horn beak: the upper bill curving down over the lower, a ridge along it, two nostril pits
    sculpt(mb, 12, 8, (p) => {
      const t = (p.z + 1) / 2, rr = Math.pow(1 - t * 0.92, 0.9);
      p.set(p.x * 0.06 * rr, 0.065 + p.y * 0.035 * rr - t * t * 0.055 + (p.y > 0 ? 0.004 : 0), 0.07 + t * 0.12);
    }, 'c_yk_horn');
    for (const s of [-1, 1]) mb.sphere(s * 0.016, 0.092, 0.135, 0.006, 5, 3, 'c_yk_gum', { color: 0x1a0c08 });
    // the gape: the dark mouth at the corners of the bill
    mb.push(); mb.translate(0, 0.045, 0.09); mb.scale(1, 0.4, 1); mb.sphere(0, 0, 0, 0.058, 10, 5, 'c_yk_gum'); mb.pop();
    // the eyes: glassy yellowed whites, a gold iris and its bar of a pupil, a wet glint; set wide, staring
    for (const s of [-1, 1]) {
      mb.push(); mb.translate(s * 0.068, 0.135, 0.09); mb.rotateY(s * 0.38);
      mb.sphere(0, 0, 0, 0.044, 12, 8, 'c_yk_bone', { color: 0xe8e0a8 });
      disc(mb, 0, 0, 0.0435, 0.031, 14, 'c_yk_kiris');
      mb.sphere(-0.012, 0.012, 0.046, 0.006, 5, 3, 'c_yk_bone', { color: 0xffffff, emissive: 0.8 });
      torus(mb, 0, 0, 0, 0.046, 0.007, 14, 4, SK, { color: 0x3e5a32 });
      mb.pop();
      // the brow ridge over each eye
      mb.push(); mb.translate(s * 0.07, 0.178, 0.095); mb.rotateZ(-s * 0.25); mb.scale(1, 0.4, 0.6); mb.sphere(0, 0, 0, 0.05, 8, 5, SK, { color: 0x4a7038 }); mb.pop();
    }
    // the dish: a shallow bowl of bone, cracked at the rim, on the crown
    lathe(mb, 0, 0.19, 0, [[0.001, 0.008], [0.05, 0.012], [0.07, 0.018], [0.088, 0.03], [0.096, 0.026], [0.098, 0.016], [0.09, 0.002], [0.001, 0.0]], 18, 'c_yk_bone');
    // the fringe of wet black hair round it, plastered down over the skull, shorter over the brow
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * Math.PI * 2 + hashf(k, 1, 9440) * 0.1, cs = Math.cos(a), sn = Math.sin(a);
      const front = Math.max(0, sn), len = 0.11 - front * 0.06 + hashf(k, 2, 9440) * 0.03;
      const pts: V3[] = [[cs * 0.095, 0.205, sn * 0.095], [cs * 0.128, 0.17, sn * 0.13], [cs * 0.142, 0.2 - len * 0.7, sn * 0.142], [cs * 0.14 + hashf(k, 3, 9440) * 0.01, 0.2 - len, sn * 0.14]];
      strip(mb, pts, [0.012, 0.011, 0.007, 0.002], [cs, 0.3, sn], 'c_yk_hair', [0x1a2618, 0x14201a, 0x24342a], { shadeBack: 0.4 });
    }
    // a drip hanging off the chin
    mb.sphere(0.01, 0.0, 0.13, 0.008, 5, 4, 'c_yk_water', { color: 0xc8f0ff, emissive: 0.3, sy: 1.6 });
  });
  part(R, 'jaw', R.parts.head, [0, 0.06, 0.07], (mb) => {
    // the lower bill, hinged at the gape
    sculpt(mb, 10, 6, (p) => { const t = (p.z + 1) / 2, rr = Math.pow(1 - t * 0.9, 0.8); p.set(p.x * 0.05 * rr, -0.012 + p.y * 0.016 * rr + t * t * 0.012, 0.01 + t * 0.09); }, 'c_yk_horn', { color: 0xd0a840 });
    mb.push(); mb.translate(0, 0.0, 0.045); mb.scale(1, 0.3, 1.4); mb.sphere(0, 0, 0, 0.022, 7, 4, 'c_yk_gum', { color: 0xc86a6a }); mb.pop();
  });
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'L' : 'R';
    part(R, 'lid' + sd, R.parts.head, [s * 0.068, 0.135, 0.09], (mb) => {
      // the hooded upper lid: a skin shell over the top of the eye that drops to blink
      mb.rotateY(s * 0.38);
      sculpt(mb, 12, 8, (p) => { p.set(p.x * 0.05, Math.max(-0.05, p.y) * 0.05 * (p.y < 0 ? 0.1 : 1), p.z * 0.05); }, SK, { color: 0x4e7a3c });
    });
  }
  part(R, 'water', R.parts.head, [0, 0.206, 0], (mb) => {
    mb.cylinder(0, -0.006, 0, 0.074, 0.012, 16, 'c_yk_water', { emissive: 0.35 });
    torus(mb, 0, 0.006, 0, 0.045, 0.003, 14, 3, 'c_yk_water', { color: 0xe8fcff, emissive: 0.5 });
  });
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'L' : 'R';
    // long thin arms, knobbed at the elbow
    const ua = part(R, 'uarm' + sd, hip, [s * 0.2, 0.33, 0.02], (mb) => {
      mb.sphere(0, 0, 0, 0.045, 8, 6, SK);
      limb(mb, [0, 0, 0], [s * 0.04, -0.2, 0.02], [[0.036, 0], [0.04, 0.25], [0.032, 0.6], [0.026, 1]], 9, SK);
    });
    const fa = part(R, 'farm' + sd, ua, [s * 0.04, -0.2, 0.02], (mb) => {
      mb.sphere(0, 0, 0, 0.03, 8, 5, SK, { color: 0x6a9a50 });
      limb(mb, [0, 0, 0], [0, -0.18, 0.04], [[0.026, 0], [0.03, 0.3], [0.022, 0.8], [0.02, 1]], 9, SK);
    });
    part(R, 'hand' + sd, fa, [0, -0.18, 0.04], (mb) => {
      // a palm, four long fingers of three joints each with a hooked claw, the web stretched between them
      mb.push(); mb.translate(0, -0.03, 0.005); mb.scale(1, 1.15, 0.45); mb.sphere(0, 0, 0, 0.035, 9, 6, SK); mb.pop();
      const tips: V3[][] = [];
      for (let k = 0; k < 4; k++) {
        const a = (k - 1.5) * 0.32, L = [0.1, 0.12, 0.115, 0.09][k];
        const b: V3 = [Math.sin(a) * 0.025, -0.05, 0.008], m1: V3 = [Math.sin(a) * (0.025 + L * 0.45), -0.05 - Math.cos(a) * L * 0.45, 0.022], e: V3 = [Math.sin(a) * (0.025 + L), -0.05 - Math.cos(a) * L * 0.95, 0.045];
        limb(mb, b, m1, [[0.009, 0], [0.008, 1]], 6, SK); limb(mb, m1, e, [[0.008, 0], [0.006, 0.9], [0.003, 1]], 6, SK);
        mb.sphere(m1[0], m1[1], m1[2], 0.0095, 5, 4, SK, { color: 0x6a9a50 });
        limb(mb, e, [e[0] + Math.sin(a) * 0.012, e[1] - 0.014, e[2] + 0.012], [[0.005, 0], [0.001, 1]], 5, 'c_yk_horn', { color: 0x3a3020 });
        tips.push([b, m1, [b[0] + (e[0] - b[0]) * 0.72, b[1] + (e[1] - b[1]) * 0.72, b[2] + (e[2] - b[2]) * 0.72]]);
      }
      for (let k = 0; k < 3; k++) {
        const A0 = tips[k], B0 = tips[k + 1], mid: V3 = [(A0[2][0] + B0[2][0]) / 2, (A0[2][1] + B0[2][1]) / 2 + 0.02, (A0[2][2] + B0[2][2]) / 2];
        const tri = (p: V3[]) => { mb.triRaw(p, [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0xb0d098, -1); mb.triRaw([p[0], p[2], p[1]], [[0, 0], [0.5, 1], [1, 0]], 'c_yk_web', 0x8ab070, -1); };
        tri([A0[0], B0[0], A0[1]]); tri([B0[0], B0[1], A0[1]]); tri([A0[1], B0[1], mid]); tri([A0[1], mid, A0[2]]); tri([B0[1], B0[2], mid]);
      }
      mb.sphere(0, -0.15, 0.04, 0.006, 4, 3, 'c_yk_water', { color: 0xc8f0ff, emissive: 0.3, sy: 1.8 });
    });
    const th = part(R, 'thigh' + sd, hip, [s * 0.1, 0.02, 0], (mb) => { limb(mb, [0, 0.02, 0], [s * 0.03, -0.2, 0.05], [[0.055, 0], [0.058, 0.3], [0.045, 0.8], [0.04, 1]], 10, SK); });
    const sh = part(R, 'shin' + sd, th, [s * 0.03, -0.2, 0.05], (mb) => {
      mb.sphere(0, 0, 0.005, 0.044, 8, 6, SK, { color: 0x6a9a50 });
      limb(mb, [0, 0, 0], [0, -0.2, -0.03], [[0.04, 0], [0.042, 0.25], [0.03, 0.8], [0.027, 1]], 9, SK);
    });
    part(R, 'foot' + sd, sh, [0, -0.2, -0.03], (mb) => {
      // a long flat foot, three long toes clawed and webbed, a heel spur
      mb.push(); mb.translate(0, 0.0, 0.03); mb.scale(1, 0.32, 1.6); mb.sphere(0, 0, 0, 0.045, 9, 6, SK, { color: 0x5a8a44 }); mb.pop();
      const tp: V3[] = [];
      for (let k = -1; k <= 1; k++) {
        const a = k * 0.4, e: V3 = [Math.sin(a) * 0.12, -0.008, 0.05 + Math.cos(a) * 0.12];
        limb(mb, [k * 0.022, 0, 0.07], e, [[0.012, 0], [0.01, 0.6], [0.006, 1]], 6, SK);
        limb(mb, e, [e[0] + Math.sin(a) * 0.016, -0.014, e[2] + 0.016], [[0.006, 0], [0.001, 1]], 5, 'c_yk_horn', { color: 0x3a3020 });
        tp.push(e);
      }
      for (let k = 0; k < 2; k++) {
        const a = tp[k], b = tp[k + 1], m: V3 = [(a[0] + b[0]) / 2, -0.004, (a[2] + b[2]) / 2 - 0.03], o: V3 = [(k - 0.5) * 0.044, 0.004, 0.07];
        mb.triRaw([o, a, m], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0xa8c890, -1); mb.triRaw([o, m, b], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0xa8c890, -1);
        mb.triRaw([o, m, a], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x7a9a60, -1); mb.triRaw([o, b, m], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x7a9a60, -1);
      }
      limb(mb, [0, 0.0, -0.02], [0, -0.01, -0.05], [[0.012, 0], [0.002, 1]], 5, 'c_yk_horn', { color: 0x4a4028 });
    });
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
  // the bill: a slow gape while it breathes, wide when it is angry (and clacking), shut when it bows
  rot(R, 'jaw', Math.max(0, Math.sin(t * 0.9)) * 0.08 * (1 - m.bow) + m.ang * (0.55 + Math.max(0, Math.sin(t * 18)) * 0.25), 0, 0);
  // the lids: hooded, a slow blink now and then; screwed nearly shut as the water runs out
  const bl = (t * 0.31 + (c.id.length % 7) * 0.13) % 4 < 0.14 ? 1 : 0;
  const lid = Math.max(bl, 0.18 + (1 - (n.full ?? 1)) * 0.5 - m.ang * 0.15);
  for (const sd of ['L', 'R']) rot(R, 'lid' + sd, lid * 1.5 - 0.2, 0, 0);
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
