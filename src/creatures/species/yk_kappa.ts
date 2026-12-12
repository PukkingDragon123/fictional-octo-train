import * as THREE from 'three';
import { def, part, newRig, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { ph } from '../../gfx/pixel';
import { torus, disc, hashf, mixHex, tileFbm } from '../../content/furniture/b_common';
import { sculpt, lathe, limb, strip, pushNormal, tube, eyeball, eyelid, teethRow, rbox } from '../../content/furniture/zm_kisaragi_kit';
import { HumanRig, type Appearance, type Pose as HPose } from '../../entities/humanRig';
import { worldMaterial } from '../../gfx/materials';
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
  // round 37c (rebuilt): drowned skin, grey-green going to yellow-ochre, blue-grey veins under it, darker sodden
  // blotches, a slick wet sheen in pale flecks
  A.add('c_yk_kskin2', 32, 32, (pc) => {
    pc.each((x, y) => {
      const f = tileFbm(x, y, 32, 32, 4, 2, 9721), g = ph(x, y, 9722), v = tileFbm(x, y, 32, 32, 8, 2, 9723);
      let c = mixHex(0x5e6e62, 0x8a9a84, f);
      if (Math.abs(v - 0.5) < 0.025) c = mixHex(c, 0x5a6a7a, 0.55);
      if (tileFbm(x, y, 32, 32, 3, 2, 9724) > 0.7) c = mixHex(c, 0x4a5a3a, 0.45);
      if (g > 0.975) c = mixHex(c, 0xc8d8c0, 0.3); else if (g < 0.04) c = mixHex(c, 0x2a3424, 0.25);
      pc.set(x, y, c);
    });
  }, 0.3, 0.3);
  A.add('c_yk_gum', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 9435) < 0.25 ? 0x5a1a1e : 0x7a2a2a)); });
});

// ------------------------------------------------------------------ the body (round 37c: rebuilt, grotesque)
// Almost a kappa, and wrong in every particular. Child-sized and starved, hunched like an old man under a shell that
// is too small for it: the skin bulges out round the rim and hangs in folds, one scute has come away over raw pink
// flesh, leeches hang off its flank. Its ribs and collarbones press through slick drowned skin; a belly pouch sags
// below a cracked plastron. On the long wrinkled neck, with a wattle of loose skin under it, is a person's face: a
// HumanRig head in the grey-green of a drowned body, eyes set too far apart and milky, a horn beak grown out where
// its nose should be, the bone dish sunk in its scalp and long lank black hair hanging from round it over the face.
// The arms are far too long, an extra knuckle of a joint in each forearm, hands that rest on the ground with long
// fingers, long yellow human nails and grey webs sagging between. It moves slowly, and its head tilts too far.
interface KRig extends Rig { m: Record<string, number>; hr?: HumanRig; ex?: string }
const SK = 'c_yk_kskin2';
const KFACE: Appearance = { skin: 0xa8b4a6, hair: 0x0a0c0a, hairStyle: 'bald', face: 3, build: 'slim', height: 0.94, bodyShape: 0.55, age: 0.55, eyeColor: 0xb4bcae };
function buildKappa(): Rig {
  const R = newRig(1.0) as KRig; R.m = {};
  const hip = part(R, 'hip', R.body, [0, 0.42, 0], () => {});
  // the body's radius at height y (0 at the hip .. 1 at the shoulders): a sagging belly, a narrow starved chest
  const bodyR = (yn: number) => 0.088 + 0.045 * Math.sin(Math.PI * Math.min(1, (1 - yn) * 1.1)) + (yn > 0.8 ? (yn - 0.8) * 0.15 : 0);
  part(R, 'trunk', hip, [0, 0, 0], (mb) => {
    sculpt(mb, 20, 14, (p) => {
      const yn = (p.y + 1) / 2, r = bodyR(yn), sag = Math.max(0, p.z) * Math.max(0, 0.45 - yn) * 0.5;
      p.set(p.x * r, 0.02 + yn * 0.42 - sag * 0.12 + Math.max(0, p.z) * yn * yn * 0.02, p.z * r * (p.z > 0 ? 1.02 + sag : 0.8) + yn * yn * 0.04);
    }, SK);
    // the ribs and the breastbone, collarbones over a hollow throat
    for (let k = 0; k < 5; k++) {
      const yn = 0.5 + k * 0.08, y = 0.02 + yn * 0.42, r = bodyR(yn) * 1.0, pts: V3[] = [];
      for (let i = 0; i <= 8; i++) { const a = 0.35 + (i / 8) * 1.05; pts.push([Math.cos(a) * r, y - Math.abs(i - 4) * 0.006 - (1 - i / 8) * 0.03, Math.sin(a) * r * 1.02 + yn * yn * 0.04]); }
      for (const s of [-1, 1]) tube(mb, pts.map((q) => [q[0] * s, q[1], q[2]]), 0.0055, SK, { color: 0xb4c0a0, rs: 4 });
    }
    tube(mb, [[0, 0.24, bodyR(0.53) * 1.02 + 0.012], [0, 0.32, bodyR(0.71) * 1.03 + 0.026], [0, 0.39, bodyR(0.88) + 0.05]], 0.008, SK, { color: 0xb8c4a4, rs: 5 });
    for (const s of [-1, 1]) tube(mb, [[s * 0.012, 0.43, 0.06], [s * 0.07, 0.425, 0.05], [s * 0.15, 0.43, 0.0]], 0.009, SK, { color: 0xb0bc9a, rs: 5 });
    // the cracked plastron over the lower belly, the skin grown over its edges, and the pouch sagging under it
    sculpt(mb, 12, 10, (p) => {
      const yn = 0.12 + ((p.y + 1) / 2) * 0.36, r = bodyR(yn), x = p.x * r * 0.62, zs = Math.sqrt(Math.max(0, r * r - x * x)) * 1.02;
      p.set(x, 0.02 + yn * 0.42 - Math.max(0, 0.45 - yn) * 0.03, zs + (p.z > 0 ? 0.006 + Math.sqrt(Math.max(0, 1 - p.x * p.x - p.y * p.y)) * 0.01 : -0.004));
    }, 'c_yk_plast', { color: 0x9a8a5a });
    tube(mb, [[-0.02, 0.18, 0.15], [0.01, 0.13, 0.158], [-0.01, 0.09, 0.15], [0.02, 0.05, 0.13]], 0.003, 'c_yk_gum', { color: 0x2a1410, rs: 3 });
    sculpt(mb, 14, 8, (p) => { p.set(p.x * 0.085, 0.045 + p.y * 0.05 - Math.max(0, p.y) * 0.01, 0.1 + p.z * 0.05 + Math.max(0, -p.y) * 0.02); }, SK, { color: 0xa0ac8a });
    // the shell: too small, high on the back, the skin bulging out round its rim
    const SX = 0.165, SY = 0.2, SZ = 0.125, cz = -0.11, cy = 0.28;
    mb.push(); mb.translate(0, cy, cz); mb.rotateX(-0.2);
    sculpt(mb, 20, 14, (p) => { const rim = 1 - Math.min(1, Math.abs(p.z) * 4); p.set(p.x * SX * (1 + rim * 0.06), p.y * SY * (1 + rim * 0.05), p.z > 0 ? p.z * 0.03 : p.z * SZ - rim * 0.01); }, 'c_yk_scute', { color: 0x2a2014 });
    { const pts: V3[] = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push([Math.cos(a) * SX * 1.04, Math.sin(a) * SY * 1.04, 0.012 + Math.sin(a * 5) * 0.004]); } tube(mb, pts, 0.013, SK, { color: 0x7a8a74, closed: true, segs: 56, rs: 6 }); }
    const scute = (u: number, v: number, r: number, col: number, spin: number) => {
      const q = Math.max(0, 1 - u * u - v * v), x = u * SX, y = v * SY, z = -Math.sqrt(q) * SZ;
      const n: V3 = [x / (SX * SX), y / (SY * SY), q > 0.001 ? z / (SZ * SZ) : -0.4];
      pushNormal(mb, [x, y, z - 0.002], n, spin);
      lathe(mb, 0, 0, 0, [[0.001, 0.014], [r * 0.35, 0.014], [r * 0.42, 0.011], [r * 0.62, 0.01], [r * 0.7, 0.007], [r * 0.9, 0.006], [r, 0.0], [r * 0.8, -0.004]], 6, 'c_yk_scute', { color: col });
      mb.pop();
    };
    for (let k = 0; k < 5; k++) if (k === 0 || k === 4) scute((k % 2) * 0.05, 0.62 - k * 0.31, 0.058 + hashf(k, 1, 9701) * 0.02, [0x5a4424, 0x4e3c20, 0x645030][k % 3], Math.PI / 6 + k * 0.2);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) scute(s * 0.6, 0.46 - k * 0.3, 0.042 + hashf(k, s + 3, 9701) * 0.02, [0x4a3a1e, 0x5e4426, 0x3e4a22][(k + (s > 0 ? 1 : 0)) % 3], k * 0.7);
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; if (k !== 7 && k !== 8) scute(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.034, k % 3 ? 0x4e3c20 : 0x3e4420, a); }
    // where the middle scutes came away: a long ragged hole down the back, raw wet flesh in it, the edges of the
    // horn lifting; and pushing out through the flesh, looking back at you, a face (the HumanRig head in 'sface')
    { const z = -SZ * 0.975; pushNormal(mb, [0, 0, z], [0, 0, -1]); mb.scale(1, 0.3, 1.36); mb.sphere(0, 0, 0, 0.07, 14, 8, 'c_yk_flesh', { color: 0x8a3a3a }); mb.pop();
      const rp: V3[] = [];
      for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, k = 0.92 + hashf(i, 5, 9702) * 0.22, u = Math.cos(a) * 0.072 * k / SX, v = Math.sin(a) * 0.098 * k / SY; rp.push([u * SX, v * SY, -Math.sqrt(Math.max(0, 1 - u * u - v * v)) * SZ - 0.004]); }
      tube(mb, rp, 0.0065, 'c_yk_scute', { color: 0x3a2a18, closed: true, segs: 44, rs: 4 });
      // threads of skin stretched from the face's edge to the rim
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + 0.3, q = rp[Math.round((a / (Math.PI * 2)) * 22) % 22]; tube(mb, [[Math.cos(a) * 0.04, Math.sin(a) * 0.056, -SZ - 0.012], [q[0] * 0.8, q[1] * 0.8, q[2] - 0.006], q], 0.0022, 'c_yk_flesh', { color: 0xb8706a, rs: 3 }); }
    }
    tube(mb, [[0.01, -0.1, -SZ * 0.94], [0.02, -0.14, -SZ * 0.82], [0.0, -0.18, -SZ * 0.6], [0.03, -0.2, -SZ * 0.4]], 0.004, 'c_yk_flesh', { color: 0x6a1a1a, rs: 3 });
    // freshwater limpets and a drift of pond weed off the bottom edge
    for (let k = 0; k < 4; k++) { const u = -0.4 + k * 0.28, v = -0.5 + (k % 2) * 0.3, q = 1 - u * u - v * v; mb.push(); mb.translate(u * SX, v * SY, -Math.sqrt(q) * SZ - 0.01); mb.rotateX(Math.PI / 2); lathe(mb, 0, 0, 0, [[0.011, 0], [0.007, 0.007], [0.001, 0.01]], 7, 'c_yk_bone', { color: 0x8a8670 }); mb.pop(); }
    for (let k = 0; k < 5; k++) { const a = -1.1 - k * 0.45, x = Math.cos(a) * SX, y = Math.sin(a) * SY; strip(mb, [[x, y, -0.01], [x * 1.04, y - 0.07, -0.02], [x * 1.06, y - 0.15 - k * 0.025, 0.0]], [0.01, 0.007, 0.0015], [0, 0, 1], 'c_ks_leaf', [0x2a3a1c, 0x3a4a22], { sway: [0.5, 1] }); }
    mb.pop();
    // leeches on its flank: fat, glossy, black-brown
    for (const [x, y, z, a] of [[0.13, 0.2, 0.06, 0.4], [-0.12, 0.28, 0.02, -0.6], [0.1, 0.33, -0.06, 1.2]] as const) {
      mb.push(); mb.translate(x, y, z); mb.rotateY(Math.atan2(x, z)); mb.rotateZ(a);
      sculpt(mb, 8, 6, (p) => { p.set(p.x * 0.012 * (1 + p.y * 0.3), p.y * 0.035, p.z * 0.008 + 0.006); }, 'c_yk_hair', { color: 0x3a2a1c });
      mb.pop();
    }
  });
  const neck = part(R, 'neck', hip, [0, 0.43, 0.05], (mb) => {
    // long, thin, ringed with loose wrinkles, a wattle of skin hanging under the jaw
    limb(mb, [0, -0.04, 0], [0, 0.13, 0.03], [[0.06, 0], [0.042, 0.3], [0.038, 0.7], [0.044, 1]], 12, SK);
    for (let k = 0; k < 5; k++) { const y = -0.01 + k * 0.03; mb.push(); mb.translate(0, y, k * 0.006); mb.rotateX(-0.2); torus(mb, 0, 0, 0, 0.042 - k * 0.001 + (k === 0 ? 0.012 : 0), 0.006, 14, 4, SK, { color: 0x7e8e70 }); mb.pop(); }
    sculpt(mb, 12, 8, (p) => { p.set(p.x * 0.03, 0.06 + p.y * 0.06 - Math.max(0, -p.y) * 0.02, 0.045 + p.z * 0.018 + Math.max(0, -p.y) * 0.012); }, SK, { color: 0x94a284 });
  });
  const head = part(R, 'head', neck, [0, 0.14, 0.035], () => {});
  // the head: not a face. A wide flat skull like a snapping turtle's, small sunk eyes under a heavy brow with goat's
  // bar pupils, a hooked horn beak; and when the beak gapes, rows of small crowded human teeth along both edges
  const skR = (y: number) => (y > 0.04 ? Math.sqrt(Math.max(0, 1 - ((y - 0.04) / 0.05) ** 2)) : 1);
  part(R, 'skull', head, [0, 0, 0], (mb) => {
    sculpt(mb, 20, 14, (p) => {
      const lo = Math.max(0, -p.y), brow = Math.max(0, 1 - Math.abs(p.y - 0.25) * 5) * Math.max(0, p.z - 0.3) * (Math.abs(p.x) > 0.15 ? 1 : 0.4);
      p.set(p.x * (0.074 + lo * 0.016), 0.04 + (p.y > 0 ? p.y * 0.05 : p.y * 0.062) + brow * 0.006, p.z * (p.z > 0 ? 0.078 : 0.07) - lo * 0.012 + brow * 0.01);
    }, SK);
    // sunken temples and the folds of loose skin under the jaw
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) tube(mb, [[sx * 0.06, -0.004 - k * 0.012, 0.035 - k * 0.006], [sx * 0.074, -0.01 - k * 0.013, 0.0], [sx * 0.07, -0.016 - k * 0.012, -0.04]], 0.0045, SK, { color: 0x7e8e72, rs: 4 });
    // the eyes: small, sunk deep, turned a little outward; a bulge of brow over each, a sagging red lower lid
    for (const sx of [-1, 1]) {
      mb.push(); mb.translate(sx * 0.043, 0.05, 0.05); mb.rotateY(sx * 0.42); mb.rotateX(-0.08);
      mb.push(); mb.scale(1, 0.75, 0.5); torus(mb, 0, 0, 0.004, 0.02, 0.0065, 14, 5, SK, { color: 0x6e7e66 }); mb.pop();
      eyeball(mb, 0.0155, 0xb4a868, { pupil: 'bar', ir: 0.72, white: 0xe8e0c8 });
      mb.push(); mb.rotateX(2.1); eyelid(mb, 0.0155, SK, 0xa08070, { rim: 0.2 }); mb.pop();
      mb.pop();
    }
    // the beak's upper half: a hooked bill of dark horn, paler and translucent at the hook, cracked along the ridge
    sculpt(mb, 12, 10, (p) => { const t = (p.z + 1) / 2, rr = 1 - t * 0.86; p.set(p.x * 0.03 * rr, 0.02 + (p.y > 0 ? p.y * 0.022 * (1 - t * 0.55) : p.y * 0.004) - t * t * 0.036, 0.05 + t * 0.086); }, 'c_yk_bone', { color: 0x4e4a3a });
    sculpt(mb, 8, 6, (p) => { const t = (p.z + 1) / 2; p.set(p.x * 0.006 * (1 - t * 0.8), -0.006 + p.y * 0.009 - t * 0.01, 0.128 + t * 0.012); }, 'c_yk_bone', { color: 0x9a9070 });
    tube(mb, [[0.0, 0.044, 0.07], [0.002, 0.04, 0.095], [-0.002, 0.03, 0.115], [0.0, 0.016, 0.128]], 0.0016, 'c_yk_gum', { color: 0x2a2014, rs: 3 });
    for (const sx of [-1, 1]) rbox(mb, sx * 0.008, 0.04, 0.078, 0.003, 0.002, 0.008, 'c_yk_flesh', { color: 0x140c08, e: 0.6 });
    // the puckered skin the beak grows out of
    mb.push(); mb.translate(0, 0.02, 0.052); mb.scale(1.05, 0.8, 0.45); torus(mb, 0, 0, 0, 0.03, 0.009, 16, 5, SK, { color: 0x7a8a70 }); mb.pop();
    // human teeth along the upper bill's cutting edge, crowded, yellow, a gap where two came out
    const ue = (t: number): V3 => { const u = t * 2 - 1, L = 1 - Math.abs(u); return [Math.sign(u) * 0.027 * (1 - L * 0.8), 0.017 - L * L * 0.03, 0.054 + L * 0.07]; };
    teethRow(mb, ue, 18, true, 0.0085, 9731, { gum: 0x9a4a50, gap: [8, 9] });
    // the dish sunk in the crown: cracked bone, a lip of puckered skin, and lank wet black hair round it
    lathe(mb, 0, 0.083, -0.004, [[0.001, 0.0], [0.03, 0.002], [0.044, 0.008], [0.05, 0.014], [0.054, 0.01], [0.051, 0.0], [0.001, -0.006]], 18, 'c_yk_bone', { color: 0xb8b090 });
    torus(mb, 0, 0.09, -0.004, 0.055, 0.0075, 18, 5, SK, { color: 0x7e9084 });
    tube(mb, [[0.03, 0.098, 0.03], [0.04, 0.097, 0.016], [0.052, 0.099, 0.008]], 0.0016, 'c_yk_gum', { color: 0x2a2014, rs: 3 });
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + hashf(k, 1, 9711) * 0.1, cs = Math.cos(a), sn = Math.sin(a), front = sn > 0.5;
      if (front && k % 3) continue;
      const rz = sn > 0 ? 0.078 : 0.07, L = front ? 0.035 : 0.08 + hashf(k, 2, 9711) * 0.1, pts: V3[] = [];
      for (const y of [0.092, 0.08, 0.064, 0.046]) { const r = skR(y); pts.push([cs * (0.074 * r + 0.003), y, sn * (rz * r + 0.003)]); }
      if (!front) pts.push([cs * 0.08, 0.046 - L * 0.5, sn * (rz + 0.008)], [cs * 0.082 + (hashf(k, 3, 9711) - 0.5) * 0.012, 0.046 - L, sn * (rz + 0.012)]);
      else pts.push([cs * 0.06, 0.03, sn * (rz * 0.8 + 0.012)]);
      const wv = pts.map((_, i) => (i === pts.length - 1 ? 0.0012 : 0.0055 - i * 0.0006));
      strip(mb, pts, wv, [cs, 0.05, sn], 'c_yk_hair', [0x060806, 0x040504, 0x0a0c0a], { shadeBack: 0.45, sway: [0, 0, 0.1, 0.3, 0.6] });
    }
    // water running off the beak's hook
    mb.sphere(0.0, -0.022, 0.132, 0.005, 5, 4, 'c_yk_water', { color: 0xc8f0ff, emissive: 0.3, sy: 1.8 });
  });
  // the lower bill, hinged at the corners of the mouth: shorter than the hook, teeth standing up along its edge
  part(R, 'jaw', head, [0, 0.012, 0.048], (mb) => {
    sculpt(mb, 12, 8, (p) => { const t = (p.z + 1) / 2, rr = 1 - t * 0.8; p.set(p.x * 0.026 * rr, (p.y < 0 ? p.y * 0.014 * (1 - t * 0.5) : p.y * 0.003) - t * 0.01, 0.002 + t * 0.068); }, 'c_yk_bone', { color: 0x5a5444 });
    sculpt(mb, 10, 6, (p) => { p.set(p.x * 0.02, -0.002 + p.y * 0.003, 0.03 + p.z * 0.03); }, 'c_yk_flesh', { color: 0x6a2a2e });
    const le = (t: number): V3 => { const u = t * 2 - 1, L = 1 - Math.abs(u); return [Math.sign(u) * 0.023 * (1 - L * 0.78), 0.002 - L * 0.008, 0.006 + L * 0.058]; };
    teethRow(mb, le, 15, false, 0.0075, 9733, { gum: 0x9a4a50, gap: [3] });
  });
  for (const sx of [-1, 1]) { const l = part(R, sx < 0 ? 'lidL' : 'lidR', head, [sx * 0.043, 0.05, 0.05], (mb) => { eyelid(mb, 0.0155, SK, 0x8a9a80, { rim: 0.16 }); }); l.rotation.order = 'YXZ'; l.rotation.set(-0.08, sx * 0.42, 0); }
  part(R, 'water', head, [0, 0.092, -0.004], (mb) => {
    mb.cylinder(0, -0.006, 0, 0.044, 0.01, 16, 'c_yk_water', { emissive: 0.35, color: 0xa8c8b0 });
    torus(mb, 0, 0.004, 0, 0.025, 0.0022, 14, 3, 'c_yk_water', { color: 0xe8fcff, emissive: 0.5 });
  });
  // the face in its back: a person's head (HumanRig), pale with drowning, pushed out through the flesh where the
  // scutes came away, staring back the way it came. It blinks when the kappa doesn't
  const sf = part(R, 'sface', hip, [0, 0.28, -0.11], () => {}); sf.rotation.x = -0.2;
  const hr = new HumanRig(KFACE, worldMaterial({}));
  hr.ggOverrides = { eyeGap: 1.1, eyeH: 0.9, eyeW: 0.96, blush: 0, slit: 0.1 } as HumanRig['ggOverrides'];
  hr.setOutfit({});
  hr.setExpression('surprised');
  (hr.skin as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group();
  hr.j.hips.scale.setScalar(0.001); hr.j.head.scale.setScalar(1000);
  const hs = 0.55;
  hr.root.scale.setScalar(hs); hr.root.rotation.y = Math.PI; hr.root.position.set(0, -hr.j.hips.position.y * hs - 0.042, -0.077);
  sf.add(hr.root); R.hr = hr; R.ex = 'surprised';
  for (const s of [-1, 1]) {
    const sd = s < 0 ? 'L' : 'R';
    // the arms: far too long, a knob of shoulder, an elbow, then an extra joint halfway down the forearm
    const ua = part(R, 'uarm' + sd, hip, [s * 0.16, 0.4, 0.03], (mb) => {
      mb.sphere(0, 0, 0, 0.025, 8, 6, SK, { color: 0x8a9a80 });
      limb(mb, [0, 0, 0], [s * 0.03, -0.27, 0.02], [[0.022, 0], [0.019, 0.3], [0.014, 0.75], [0.017, 1]], 9, SK);
    });
    const fa = part(R, 'farm' + sd, ua, [s * 0.03, -0.27, 0.02], (mb) => {
      mb.sphere(0, 0, 0, 0.024, 8, 5, SK, { color: 0xa8b494 });
      limb(mb, [0, 0, 0], [0, -0.15, 0.05], [[0.019, 0], [0.015, 0.5], [0.017, 1]], 8, SK);
      mb.sphere(0, -0.15, 0.05, 0.02, 8, 5, SK, { color: 0xa8b494 });
      limb(mb, [0, -0.15, 0.05], [0, -0.3, 0.02], [[0.017, 0], [0.013, 0.6], [0.016, 1]], 8, SK);
    });
    part(R, 'hand' + sd, fa, [0, -0.3, 0.02], (mb) => {
      // a narrow palm, four long fingers of three joints, long yellowed human nails, a grey web sagging between
      mb.push(); mb.translate(0, -0.03, 0.006); mb.scale(1, 1.3, 0.42); mb.sphere(0, 0, 0, 0.028, 9, 6, SK); mb.pop();
      const tips: V3[][] = [];
      for (let k = 0; k < 4; k++) {
        const a = (k - 1.5) * 0.22, L = [0.13, 0.155, 0.15, 0.12][k];
        const b: V3 = [Math.sin(a) * 0.02, -0.06, 0.008], m1: V3 = [Math.sin(a) * (0.02 + L * 0.4), -0.06 - Math.cos(a) * L * 0.4, 0.03], m2: V3 = [Math.sin(a) * (0.02 + L * 0.72), -0.06 - Math.cos(a) * L * 0.7, 0.036], e: V3 = [Math.sin(a) * (0.02 + L), -0.06 - Math.cos(a) * L * 0.92, 0.05];
        limb(mb, b, m1, [[0.0075, 0], [0.0065, 1]], 6, SK); limb(mb, m1, m2, [[0.0065, 0], [0.0055, 1]], 6, SK); limb(mb, m2, e, [[0.0055, 0], [0.0045, 1]], 6, SK);
        for (const j of [m1, m2]) mb.sphere(j[0], j[1], j[2], 0.0078, 5, 4, SK, { color: 0xb0bc9c });
        // the nail: a flat curved plate of yellow horn on the back of the tip, too long
        pushNormal(mb, e, [e[0] - m2[0], e[1] - m2[1], e[2] - m2[2]]); mb.translate(0, 0.004, 0.004); mb.scale(1, 1, 0.3); mb.sphere(0, 0, 0, 0.0075, 6, 5, 'c_yk_horn', { color: 0xc8b480, sy: 2.2 }); mb.pop();
        tips.push([b, m1, m2]);
      }
      for (let k = 0; k < 3; k++) {
        const A0 = tips[k], B0 = tips[k + 1], mid: V3 = [(A0[2][0] + B0[2][0]) / 2, (A0[2][1] + B0[2][1]) / 2 + 0.03, (A0[2][2] + B0[2][2]) / 2 - 0.004];
        const tri = (p: V3[]) => { mb.triRaw(p, [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x9aa08c, -1); mb.triRaw([p[0], p[2], p[1]], [[0, 0], [0.5, 1], [1, 0]], 'c_yk_web', 0x7a806c, -1); };
        tri([A0[0], B0[0], A0[1]]); tri([B0[0], B0[1], A0[1]]); tri([A0[1], B0[1], mid]); tri([A0[1], mid, A0[2]]); tri([B0[1], B0[2], mid]);
      }
      mb.sphere(0, -0.2, 0.05, 0.005, 4, 3, 'c_yk_water', { color: 0xc8f0ff, emissive: 0.3, sy: 1.8 });
    });
    const th = part(R, 'thigh' + sd, hip, [s * 0.09, 0.04, 0], (mb) => { limb(mb, [0, 0.02, 0], [s * 0.04, -0.2, 0.06], [[0.042, 0], [0.04, 0.3], [0.03, 0.8], [0.028, 1]], 10, SK); });
    const sh = part(R, 'shin' + sd, th, [s * 0.04, -0.2, 0.06], (mb) => {
      mb.sphere(0, 0, 0.004, 0.032, 8, 6, SK, { color: 0xa8b494 });
      limb(mb, [0, 0, 0], [0, -0.21, -0.03], [[0.028, 0], [0.03, 0.2], [0.02, 0.8], [0.02, 1]], 9, SK);
    });
    part(R, 'foot' + sd, sh, [0, -0.21, -0.03], (mb) => {
      // a long flat foot, four long toes with human nails, grey webs between them
      mb.push(); mb.translate(0, 0.0, 0.04); mb.scale(1, 0.3, 1.8); mb.sphere(0, 0, 0, 0.04, 9, 6, SK); mb.pop();
      const tp: V3[] = [];
      for (let k = 0; k < 4; k++) {
        const a = (k - 1.5) * 0.28, e: V3 = [Math.sin(a) * 0.14, -0.008, 0.06 + Math.cos(a) * 0.13];
        limb(mb, [(k - 1.5) * 0.016, 0, 0.09], e, [[0.01, 0], [0.008, 0.6], [0.006, 1]], 6, SK);
        pushNormal(mb, e, [Math.sin(a), 0, Math.cos(a)]); mb.translate(0, 0.002, 0.005); mb.scale(1, 1, 0.3); mb.sphere(0, 0, 0, 0.007, 6, 4, 'c_yk_horn', { color: 0xc8b480, sy: 1.6 }); mb.pop();
        tp.push(e);
      }
      for (let k = 0; k < 3; k++) {
        const a = tp[k], b = tp[k + 1], m: V3 = [(a[0] + b[0]) / 2, -0.004, (a[2] + b[2]) / 2 - 0.035], o: V3 = [(k - 1) * 0.02, 0.004, 0.09];
        mb.triRaw([o, a, m], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x9aa08c, -1); mb.triRaw([o, m, b], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x9aa08c, -1);
        mb.triRaw([o, m, a], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x7a806c, -1); mb.triRaw([o, b, m], [[0, 0], [1, 0], [0.5, 1]], 'c_yk_web', 0x7a806c, -1);
      }
    });
  }
  return R;
}
const rot = (r: Rig, n: string, x: number, y = 0, z = 0) => { const o = r.parts[n]; if (o) o.rotation.set(x, y, z); };
function animateKappa(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as KRig, n = netOf(c) as { md?: string; full?: number }, m = R.m;
  const md = n.md ?? 'idle';
  const sp = Math.hypot(c.vx, c.vz);
  m.ph = (m.ph ?? 0) + dt * (sp * 6 + 0.25);
  const go = Math.min(1, sp / 0.8);
  const bowT = md === 'bow' ? 0.6 : md === 'spill' ? 1.15 : md === 'sit' ? 0.3 : 0;
  m.bow = (m.bow ?? 0) + (bowT - (m.bow ?? 0)) * Math.min(1, dt * 2.5);
  const angry = md === 'angry' || md === 'drag' ? 1 : 0;
  m.ang = (m.ang ?? 0) + (angry - (m.ang ?? 0)) * Math.min(1, dt * 5);
  const s = Math.sin(m.ph), cc = Math.cos(m.ph);
  // the tilt: now and then, while it stands looking at you, its head rolls slowly over onto its shoulder, much too
  // far, holds there, and comes back up in a jerk
  const cyc = (t * 0.11 + (c.id.length % 5) * 0.2) % 1;
  const tilt = (1 - m.bow) * (1 - go) * (cyc < 0.5 ? 0 : cyc < 0.75 ? Math.sin(((cyc - 0.5) / 0.25) * Math.PI * 0.5) : cyc < 0.92 ? 1 : 1 - (cyc - 0.92) / 0.08);
  rot(R, 'hip', m.bow * 0.9 + 0.5, Math.sin(t * 0.5) * 0.05, s * 0.06 * go);
  rot(R, 'neck', -0.42 - m.bow * 0.2 - m.ang * 0.4 + go * 0.1, Math.sin(t * 0.37 + 1) * 0.2 * (1 - m.bow), 0);
  const twitch = m.ang * Math.sin(t * 23) * 0.06;
  rot(R, 'head', -0.05 - m.ang * 0.25 + m.bow * 0.1 + twitch, Math.sin(t * 0.23) * 0.15, tilt * 1.15 * ((c.id.length % 2) ? 1 : -1) + Math.sin(t * 0.9) * 0.03);
  // the neck stretches a little as the head goes over
  const hd = R.parts.head; if (hd) hd.position.y = 0.14 + tilt * 0.035 + m.ang * 0.02;
  // the beak hangs a little open, breathing; wide when it is angry, shut when it bows
  rot(R, 'jaw', (0.1 + Math.sin(t * 0.8) * 0.04) * (1 - m.bow) + m.ang * (0.45 + Math.sin(t * 9) * 0.08));
  const kb = (t * 0.13 + (c.id.length % 5) * 0.21) % 2.6 < 0.12 ? 1 : 0;
  for (const nm of ['lidL', 'lidR']) { const l = R.parts[nm]?.children[0]; if (l) l.rotation.x = kb ? -0.1 : -1.5 + m.ang * 0.3; }
  for (const [sd, sg] of [['L', -1], ['R', 1]] as const) {
    const sw = sg * s * go;
    rot(R, 'thigh' + sd, -0.73 - m.bow * 0.6 + sw * 0.5, 0, -sg * 0.3);
    rot(R, 'shin' + sd, 0.9 + m.bow * 0.3 + Math.max(0, sg * cc) * 0.5 * go, 0, 0);
    rot(R, 'foot' + sd, -0.35, 0, 0);
    // the arms: knuckles trailing on the ground, the long fingers walking it along; bowing, palms flat on the
    // ground before it; angry, reaching out and up
    rot(R, 'uarm' + sd, -sw * 0.35 + 0.1 - m.bow * 0.5 - m.ang * 1.5, 0, sg * (0.18 + m.ang * 0.25));
    rot(R, 'farm' + sd, -0.15 - m.ang * 0.7 + m.bow * 0.2, 0, -sg * 0.05);
    rot(R, 'hand' + sd, 0.6 - m.ang * 0.5 + Math.sin(t * 1.7 + sg) * 0.08, 0, 0);
  }
  // the face: its expression barely moves; a smile while it bows, the mouth working when it is angry
  const hr = R.hr;
  if (hr) {
    const ex = md === 'bow' || md === 'spill' ? 'smile' : angry ? 'pain' : md === 'sink' ? 'dead' : (n.full ?? 1) < 0.3 ? 'sad' : 'surprised';
    if (ex !== R.ex) { hr.setExpression(ex); R.ex = ex; }
    const bl = (t * 0.17 + (c.id.length % 7) * 0.13) % 3 < 0.09 ? 1 : 0;
    hr.applyPose({ blink: bl } as HPose);
    hr.faceTick(dt);
  }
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
