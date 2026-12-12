// The Deep's inhabitants (round 35, src/world/gen/z_deep.ts, z_deepend.ts; diving: src/game/diving.ts):
//
// MOLD SPONGE — a colony the size of an armchair: lumpy porous lobes of ochre and bruise-green felt, barrel
//   chimneys standing out of it (the oscula, rimmed with fuzz), a crop of pinhead spore stalks, hyphae creeping
//   out over the tile. It is a mold that has grown into the shape of a sponge. It does not move; it grows, and
//   buds new colonies round itself. Touch it and it eats into you; swim near and the chimneys clench and puff a
//   cloud of spores into the water, which gets in through the mouth and the eyes (a mask keeps some out).
// MUTANT FISH — a school of fourteen pale, deep-bodied fish, translucent fins, three or four eyes each in the
//   wrong places, and a human mouth with human teeth. They mill in a ball and swarm anything swimming, nibbling.
//   Hurt them and they scatter, then come back.
// THE DOLPHIN — three metres of grey dolphin gone wrong: patches of raw pink where the skin has been bitten away
//   (by others of its kind), a flank torn open on its ribs, a notched dorsal fin, a long grin full of crowded
//   human teeth, human eyes with lids, a blowhole that puckers like lips. It is clever. It clicks, counts you,
//   circles out of your lamp, and comes in from behind or when your air is low; one bite and it breaks away to
//   circle again. Shine a light in its eyes and it veers off. It eats the fish, and corpses, and its own kind:
//   its larder of bones is in the grotto in the north-east.
// THE ANGLER — the boss of the Deep: five metres of velvet black-brown globe, warty, pricked with dim
//   photophores, a jutting jaw of glassy needle teeth that opens wider than the body, tiny milky eyes, ragged fins,
//   and the rod arching off its brow with the lure at the end: a bulb of cold blue light trailing filaments.
//   Five little males hang off her flanks and belly, fused to her by their mouths, half absorbed: one still has
//   its eyes, one is only a sac with fins. She sits in the dark bowl with the lure dancing and lunges at whatever
//   comes to the light, sucking it in. Hurt her and the males tear free and come for you.
import * as THREE from 'three';
import { def, newRig, Rig } from '../species';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import type { Creature } from '../creature';
import type { Player } from '../../entities/player';
import type { Zone } from '../../world/zone';
import { Page, OB, V3, bpart, registerPage, applyLook, ramp, clamp01, damp, bodyRing } from '../kit/beasts';
import { eye, flat } from '../kit/oddkit';
import { net, netOf, playersIn, dist, rng, fx, fxPoll, playAt, localIn, thinkOnce } from '../behaviors_b';
import { CS, pulse, attack } from '../behaviors_a';
import { ruleShown } from '../rules';
import { mixHex } from '../../gfx/pixel';
import { bubble, cloud, wornKit } from '../../game/diving';
import '../../game/deepSlide';
import '../../game/deepMarks';
import { dropItem } from '../../items/worldItems';
import { createItem } from '../../items/factory';

const live = () => !!G && !!(G as any).players;
const TAU = Math.PI * 2;
const hsh = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const angTo = (a: { x: number; z: number }, x: number, z: number) => Math.atan2(z - a.z, x - a.x);
const angDiff = (a: number, b: number) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const zoneOf = (c: { zoneKey: string }) => (live() ? (G.zones.get(c.zoneKey) as Zone | undefined) : undefined);
const levelAt = (x: number, z: number): number | null => (live() ? (G as any).water?.levelAt?.(x, z) ?? null : null);
const deepAt = (z: Zone | undefined, x: number, y: number) => !!z && z.floorAt(Math.floor(x), Math.floor(y))?.water === 'deep';
/** the middle of a swimming unit's body */
const bodyY = (p: Player) => p.y + 1.35;
/** a height in the water h metres over the bottom (under the surface where there is one) */
function waterY(z: Zone | undefined, x: number, zz: number, h: number): number {
  if (!z) return h;
  const fl = z.heightAt(Math.floor(x), Math.floor(zz));
  let y = fl + h;
  const lv = levelAt(x, zz);
  if (lv !== null) y = Math.min(y, lv - 0.35);
  return Math.max(fl + 0.25, y);
}
function nearestP(c: Creature, r: number, swimming = true): { p: Player; d: number } | null {
  let best: { p: Player; d: number } | null = null;
  const z = zoneOf(c);
  for (const p of playersIn(c.zoneKey)) {
    if (p.body.dead || (swimming && !deepAt(z, p.x, p.z))) continue;
    const d = dist(p, c);
    if (d < r && (!best || d < best.d)) best = { p, d };
  }
  return best;
}
function waterSpot(z: Zone, x: number, zz: number, r: number): { x: number; z: number } | null {
  for (let t = 0; t < 24; t++) {
    const tx = Math.floor(x + rng.float(-r, r)), ty = Math.floor(zz + rng.float(-r, r));
    if (!z.inb(tx, ty) || z.solid[z.idx(tx, ty)] || !deepAt(z, tx + 0.5, ty + 0.5)) continue;
    return { x: tx + 0.5, z: ty + 0.5 };
  }
  return null;
}
/** the rig rides at a replicated swimming height (the manager pins c.y to the floor) */
function rideY(rig: Rig, c: Creature, dt: number, fallback: number, k = 3): number {
  const n = netOf(c), ud = rig.root.userData as Record<string, any>;
  const want = n.yy ?? fallback;
  ud.ry = ud.ry === undefined ? want : ud.ry + (want - ud.ry) * damp(k, dt);
  rig.root.position.y = ud.ry;
  return ud.ry;
}

// =====================================================================================
// textures
// =====================================================================================
const PG = registerPage(new Page('c_dpdeep', 256, 256, [
  ['MOLD', 48, 48], ['MOLDIN', 24, 24], ['SPORE', 16, 16], ['HYPHA', 16, 8], ['FUZZ', 32, 16], ['FUZZK', 32, 16], ['PATCH', 48, 48],
  ['FISH', 48, 32], ['FFIN', 24, 24], ['FEYE', 8, 8], ['FTOOTH', 8, 8], ['FTUM', 16, 16],
  ['DSKIN', 64, 48], ['DBELLY', 32, 32], ['DRAW', 32, 32], ['DGUM', 32, 16], ['DTOOTH', 8, 8], ['DEYE', 8, 8], ['DFIN', 32, 24], ['DBONE', 8, 8],
  ['ASKIN', 64, 64], ['ABELLY', 32, 32], ['ATOOTH', 8, 16], ['AEYE', 8, 8], ['AMOUTH', 32, 32], ['AFIN', 32, 24], ['ESCA', 16, 16], ['ILLI', 8, 16],
  ['MSKIN', 32, 32], ['SEAM', 16, 16], ['PHOTO', 8, 8],
], 2));
PG.paint((P, v) => {
  // ---- the mold sponge (round 35 send-back): porous sponge flesh, dirty olive-tan, riddled with deep black pores
  // with pale lips, smothered in grey-green and black mold bloom, wet
  {
    const r = P.R('MOLD');
    const base = v ? 0x7e7444 : 0x86784a;
    P.fill(r, ramp(base, 8, 0x1a180c, 0.35), (u, vv, x, y) => 3.4 + (P.n(r, x, y, 4, 3, 3) - 0.5) * 3 + Math.sin(x * 1.3 + Math.sin(y * 0.9) * 2) * 0.4, 0.5);
    // grey-green bloom and black mold: soft drifts by noise, speckled at their edges
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const g = P.n(r, x, y, 3, 3, 44), k = P.n(r, x, y, 4, 2, 45);
      if (g > 0.56) P.blend(r, x, y, v ? 0x8c9c82 : 0x98a68a, Math.min(0.75, (g - 0.56) * 4));
      if (k > 0.62) P.blend(r, x, y, 0x10140c, Math.min(0.85, (k - 0.62) * 5));
      else if (k > 0.57 && P.rng.chance(0.35)) P.set(r, x, y, 0x1a2014);
    }
    // the pores: many, deep and black, each with a pale lip on the lit side
    for (let i = 0; i < 150; i++) {
      const x = P.rng.int(0, r.w - 1), y = P.rng.int(0, r.h - 1), s = P.rng.float(0.5, 1.7);
      P.spot(r, x - 0.5, y - 0.6, s + 0.9, s + 0.8, 0xd8cc98, 0.55);
      P.spot(r, x, y, s, s * 0.9, 0x0a0804, 1);
    }
    for (let i = 0; i < 40; i++) P.set(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 0xb8c4a8);
    // wet: short bright glints
    for (let y = 2; y < r.h; y += 5) P.glint(r, (y * 13) % r.w, y, 2, 0xfffff0, 0.6);
  }
  {
    // mold bloom cards: tufts of fine upright strands (the rest transparent), grey-green and black
    const tuft = (r: ReturnType<typeof P.R>, lo: number, hi: number, tip: number) => {
      for (let i = 0; i < 46; i++) {
        const x0 = P.rng.float(0, r.w - 1), h = P.rng.float(r.h * 0.35, r.h), lean = P.rng.float(-0.35, 0.35);
        for (let k = 0; k < h; k++) { const y = r.h - 1 - k, x = x0 + lean * k; P.set(r, x, y, mixHex(lo, hi, k / h)); }
        P.set(r, x0 + lean * h, r.h - h, tip);
      }
    };
    tuft(P.R('FUZZ'), 0x46503a, v ? 0xa8b498 : 0xb4bea4, 0xe4ecd8);
    tuft(P.R('FUZZK'), 0x080a06, 0x2e3428, 0x6a7460);
  }
  {
    // the creeping patch on the tiles: black-green mold spreading in rings, a furred grey edge, spore dots, and
    // satellite colonies; outside it the tile shows through (transparent)
    const r = P.R('PATCH');
    const cx = r.w / 2, cy = r.h / 2;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / (r.w / 2), n = P.n(r, x, y, 4, 3, 41);
      const edge = 0.62 + (n - 0.5) * 0.55;
      if (d < edge) {
        const k = d / edge, ring = Math.sin(k * 14 + n * 6);
        let c = mixHex(0x10140c, 0x2e3a22, 0.4 + ring * 0.3);
        if (k > 0.8) c = mixHex(c, 0x9aa888, (k - 0.8) * 4);
        if (P.rng.chance(0.06)) c = 0xc8d0b0;
        P.set(r, x, y, c);
      } else if (d < edge + 0.3 && P.n(r, x * 3, y * 3, 6, 2, 43) > 0.68) P.set(r, x, y, P.rng.chance(0.5) ? 0x1e2618 : 0x6e7a5e);
    }
  }
  {
    const r = P.R('MOLDIN');
    P.fill(r, ramp(0x3a2a18, 6, 0x080604, 0.2), (u, vv, x, y) => 2 + (P.n(r, x, y, 3, 2, 5) - 0.5) * 2 - Math.hypot(u - 0.5, vv - 0.5) * 3, 0.5);
  }
  {
    const r = P.R('SPORE');
    P.fill(r, ramp(v ? 0xd8e0b0 : 0xe8e4c0, 6, 0x6a6a3a, 0.5), (u, vv, x, y) => 3 + (P.n(r, x, y, 3, 2, 7) - 0.5) * 3, 0.8);
    for (let i = 0; i < 20; i++) P.set(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 0x5a7a3a);
  }
  { const r = P.R('HYPHA'); P.fill(r, ramp(0xd8d4b8, 5, 0x6a6448, 0.4), (u, vv, x, y) => 2.4 + Math.sin(x * 1.3 + y) * 0.8, 0.6); }
  // ---- the fish (round 35 send-back): sick colours that read under water. A bruised olive back, jaundiced
  // yellow-green flanks blotched with purple, a sallow belly; scales in rows, raw lesions with pale rims, a red
  // slash at the gills. u runs round the body (0 belly, 0.5 the back), v head (top row) to tail
  {
    const r = P.R('FISH');
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const u = (x + 0.5) / r.w, vv = (y + 0.5) / r.h, back = 1 - Math.min(1, Math.abs(u - 0.5) * 2.2), n = P.n(r, x, y, 3, 2, 9);
      let c = mixHex(v ? 0xd4c47a : 0xd8c070, v ? 0x9c9c34 : 0xa4982e, Math.min(1, back * 1.6));
      c = mixHex(c, 0x3c4418, Math.max(0, back - 0.55) * 2.2);
      if (n > 0.6 && back > 0.2) c = mixHex(c, v ? 0x6a4a74 : 0x7a4a6a, (n - 0.6) * 2.2);
      // scales: a diamond lattice, dark at the edges of each scale, a light catch on its top
      const sx = (x + (y % 4 < 2 ? 0 : 1.5)) % 3, sy = y % 2;
      if (sx < 0.8) c = mixHex(c, 0x20200c, 0.35); else if (sx > 2.2 && sy === 0) c = mixHex(c, 0xfff4c8, 0.25);
      if (vv > 0.2 && vv < 0.3 && Math.abs(u - 0.5) < 0.38) c = mixHex(c, 0x8a1a22, 0.55);
      P.set(r, x, y, c);
    }
    for (let i = 0; i < 9; i++) { const x = P.rng.int(2, r.w - 3), y = P.rng.int(6, r.h - 3); P.spot(r, x, y, 2.2, 1.8, 0xe8b0a0, 0.9); P.spot(r, x, y, 1.1, 0.9, 0x9a1c1c, 1); P.set(r, x, y, 0x4a0808); }
    for (let i = 0; i < 5; i++) P.glint(r, P.rng.int(0, r.w - 3), P.rng.int(2, r.h - 4), 2, 0xfffff0, 0.55);
  }
  {
    // fins: sallow and ragged with fin rot (holes and a torn edge are transparent), red veins
    const r = P.R('FFIN');
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const vv = (y + 0.5) / r.h, n = P.n(r, x, y, 3, 2, 37);
      if (vv > 0.72 + (n - 0.5) * 0.5 || (n > 0.74 && vv > 0.35)) continue;
      let c = mixHex(0xa49a5a, 0x6a6a3a, vv);
      if (x % 3 === 0) c = mixHex(c, 0x4a4420, 0.5);
      if (x % 3 === 1 && n > 0.55) c = mixHex(c, 0xa02a2a, 0.5);
      P.set(r, x, y, c);
    }
  }
  {
    // tumours: lumpy grey-pink growths, veined, with a weeping yellow cap here and there
    const r = P.R('FTUM');
    P.fill(r, ramp(0xc89a96, 7, 0x4a2a2e, 0.4), (u, vv, x, y) => 3.4 + (P.n(r, x, y, 4, 2, 39) - 0.5) * 3.4, 0.5);
    for (let i = 0; i < 4; i++) P.walk(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 7, P.rng.float(-1, 1), 1, 0x7a2a4a, 0.7, 0.6);
    for (let i = 0; i < 3; i++) P.spot(r, P.rng.int(2, r.w - 3), P.rng.int(2, r.h - 3), 1.4, 1.2, 0xd8c060, 0.85);
    P.glint(r, 3, 3, 3, 0xffffff, 0.5);
  }
  {
    // cloudy, dead eyes: a milky film over a grey iris
    const r = P.R('FEYE');
    eye(P, r, 0x8a9494, { pupil: 0x4a5454, sclera: 0xd8dcd0 });
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) P.blend(r, x, y, 0xe4ecec, 0.38);
    P.set(r, 2, 2, 0xffffff);
  }
  flat(P, P.R('FTOOTH'), 0xf0e8d0, 0.08);
  // ---- the dolphin: wet grey with a paler belly line, scarred all over with healed bites (rake marks in
  // parallel rows), sores, the raw flesh where it has been eaten
  {
    const r = P.R('DSKIN');
    const R = ramp(v ? 0x7a8088 : 0x6e7682, 8, 0x1e2228, 0.35);
    P.fill(r, R, (u, vv, x, y) => 3.4 + vv * 2.4 + (P.n(r, x, y, 4, 2, 13) - 0.5) * 1.4 - (Math.min(u, 1 - u) < 0.12 ? -1.6 : 0), 0.4);
    // rake marks: sets of three or four parallel scratches, pale
    for (let i = 0; i < 16; i++) {
      const x = P.rng.int(0, r.w - 1), y = P.rng.int(0, r.h - 1), dx = P.rng.float(-1, 1), dy = P.rng.float(0.4, 1);
      for (let k = 0; k < 4; k++) P.walk(r, x + k * 2, y, 6 + P.rng.int(0, 5), dx, dy, 0xc8c8cc, 0.55, 0.15);
    }
    // round bite scars and sores
    for (let i = 0; i < 10; i++) { const x = P.rng.int(0, r.w - 1), y = P.rng.int(0, r.h - 1); P.spot(r, x, y, 3, 2.4, 0xb87a7a, 0.55); P.spot(r, x, y, 1.4, 1.1, 0x8a2a2a, 0.8); }
    for (let y = 2; y < r.h; y += 5) P.glint(r, (y * 9) % r.w, y, 6, 0xffffff, 0.5);
  }
  {
    const r = P.R('DBELLY');
    P.fill(r, ramp(0xe0c8c8, 7, 0x6a5050, 0.4), (u, vv, x, y) => 3.8 + (P.n(r, x, y, 3, 2, 15) - 0.5) * 1.6, 0.5);
    for (let i = 0; i < 8; i++) P.walk(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 8, 0.3, 1, 0xc88a8a, 0.4, 0.3);
    for (let y = 3; y < r.h; y += 6) P.glint(r, (y * 7) % r.w, y, 4, 0xffffff, 0.45);
  }
  {
    // raw: torn, wet muscle and fat, veined; strings of tissue
    const r = P.R('DRAW');
    P.fill(r, ramp(0xc04048, 8, 0x3a0810, 0.4), (u, vv, x, y) => 3.4 + Math.sin(y * 1.1 + Math.sin(x * 0.5) * 2) * 1.2 + (P.n(r, x, y, 3, 2, 17) - 0.5) * 2, 0.5);
    for (let i = 0; i < 9; i++) P.spot(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 2.5, 1.6, 0xe8c890, 0.6);
    for (let i = 0; i < 7; i++) P.walk(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 12, 1, 0.2, 0x6a1018, 0.6, 0.5, 0.1);
    for (let y = 1; y < r.h; y += 4) P.glint(r, (y * 11) % r.w, y, 3, 0xffe8e8, 0.65);
  }
  {
    const r = P.R('DGUM');
    P.fill(r, ramp(0xb85a6a, 7, 0x2a0a12, 0.35), (u, vv, x, y) => 3 + vv * 1.5 + (P.n(r, x, y, 3, 2, 19) - 0.5) * 1.5, 0.5);
    for (let x = 0; x < r.w; x += 3) P.blend(r, x, 2, 0x4a1a22, 0.6);
  }
  {
    // human teeth: yellowed, a brown line at the gum, a few grey dead ones
    const r = P.R('DTOOTH');
    flat(P, r, v ? 0xe8dcb8 : 0xece2c8, 0.1);
    for (let x = 0; x < r.w; x++) P.blend(r, x, r.h - 1, 0x8a6a3a, 0.7);
  }
  eye(P, P.R('DEYE'), v ? 0x4a6a8a : 0x6a5a3a, { pupil: 0x060606, sclera: 0xe8dcd0 });
  {
    const r = P.R('DFIN');
    P.fill(r, ramp(0x5e6670, 7, 0x1a1e24, 0.35), (u, vv, x, y) => 3 + vv * 2 + (P.n(r, x, y, 3, 2, 21) - 0.5) * 1.2, 0.5);
    for (let i = 0; i < 5; i++) P.walk(r, P.rng.int(0, r.w - 1), 0, 6, 0, 1, 0xb87a7a, 0.6, 0.3);
  }
  flat(P, P.R('DBONE'), 0xe8e0c8, 0.12);
  // ---- the angler: velvet black-brown, warty, dusted with dim blue photophores; a paler blotched belly
  {
    const r = P.R('ASKIN');
    const R = ramp(v ? 0x4a3a34 : 0x3e3430, 8, 0x0a0808, 0.3);
    P.fill(r, R, (u, vv, x, y) => 3.2 + vv * 1.8 + (P.n(r, x, y, 5, 3, 23) - 0.5) * 2.4, 0.5);
    for (let i = 0; i < 80; i++) { const x = P.rng.int(0, r.w - 1), y = P.rng.int(0, r.h - 1); P.spot(r, x + 0.5, y - 0.5, 1.6, 1.6, 0x6a5a50, 0.6); P.set(r, x, y, 0x1a1210); }
    for (let i = 0; i < 26; i++) { const x = P.rng.int(0, r.w - 1), y = P.rng.int(0, r.h - 1); P.spot(r, x, y, 1.4, 1.4, 0x4ac8d8, 0.7); P.set(r, x, y, 0xb8f8ff); }
    for (let i = 0; i < 12; i++) P.walk(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 14, 1, 0.3, 0x5a4a44, 0.4, 0.6);
    for (let y = 4; y < r.h; y += 9) P.glint(r, (y * 13) % r.w, y, 5, 0xd8e0e8, 0.35);
  }
  {
    const r = P.R('ABELLY');
    P.fill(r, ramp(0x6a5a54, 7, 0x1a1412, 0.4), (u, vv, x, y) => 3.4 + (P.n(r, x, y, 3, 2, 25) - 0.5) * 2.4, 0.5);
    for (let i = 0; i < 14; i++) P.spot(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 2.4, 2, 0x8a7a70, 0.5);
  }
  {
    // glassy needle teeth: clear at the tip, milky at the root
    const r = P.R('ATOOTH');
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) P.set(r, x, y, mixHex(0xf4fcff, 0xb8b0a0, y / r.h) );
    for (let y = 0; y < r.h; y += 3) P.set(r, 2, y, 0xffffff);
  }
  eye(P, P.R('AEYE'), 0xb8c0c0, { pupil: 0x8a9090, sclera: 0xd8dcd8 });
  {
    // the gullet: black-red, ridged, wet
    const r = P.R('AMOUTH');
    P.fill(r, ramp(0x5a1a22, 7, 0x050102, 0.3), (u, vv, x, y) => 2.4 + Math.sin(y * 1.2) * 1 + (P.n(r, x, y, 3, 2, 27) - 0.5) * 1.5 - Math.abs(u - 0.5) * 2, 0.5);
    for (let y = 2; y < r.h; y += 5) P.glint(r, (y * 7) % r.w, y, 3, 0xe8a0a8, 0.55);
  }
  {
    const r = P.R('AFIN');
    P.fill(r, ramp(0x3a302c, 6, 0x0a0808, 0.35), (u, vv, x, y) => 2.8 + vv * 1.4 + (x % 4 === 0 ? 1 : 0) + (P.n(r, x, y, 3, 2, 29) - 0.5), 0.6);
    for (let x = 0; x < r.w; x++) if (P.rng.chance(0.3)) P.set(r, x, r.h - 1 - P.rng.int(0, 2), 0x000000);
  }
  {
    // the lure: a white-hot core, ice-blue glow, darker veins through it
    const r = P.R('ESCA');
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const d = Math.hypot(x + 0.5 - r.w / 2, y + 0.5 - r.h / 2) / (r.w / 2); P.set(r, x, y, d < 0.35 ? 0xffffff : d < 0.7 ? 0xbef8ff : 0x5ae0f0); }
    for (let i = 0; i < 4; i++) P.walk(r, r.w / 2, r.h / 2, 7, P.rng.float(-1, 1), P.rng.float(-1, 1), 0x2a8a9a, 0.6, 0.4);
  }
  { const r = P.R('ILLI'); P.fill(r, ramp(0x4a3a34, 5, 0x100c0a, 0.4), (u, vv, x, y) => 2.2 + (y % 3 === 0 ? 1 : 0) + Math.abs(u - 0.5) * -2, 0.6); }
  {
    // the males: paler, greyer, slack skin
    const r = P.R('MSKIN');
    P.fill(r, ramp(0x7a6e66, 7, 0x1e1a18, 0.4), (u, vv, x, y) => 3.4 + vv * 1.2 + (P.n(r, x, y, 3, 2, 31) - 0.5) * 2, 0.5);
    for (let i = 0; i < 20; i++) P.spot(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 1.2, 1.2, 0x4a3e38, 0.6);
  }
  {
    // where a male grows into her: a raw pink seam, puckered, veined
    const r = P.R('SEAM');
    P.fill(r, ramp(0xc87a7a, 6, 0x3a1010, 0.4), (u, vv, x, y) => 3 + Math.sin(Math.atan2(y - r.h / 2, x - r.w / 2) * 7) * 1.2 + (P.n(r, x, y, 2, 2, 33) - 0.5), 0.5);
  }
  { const r = P.R('PHOTO'); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) P.set(r, x, y, Math.hypot(x - 3.5, y - 3.5) < 2 ? 0xd8fcff : 0x3ab8c8); }
});

// =====================================================================================
// MOLD SPONGE
// =====================================================================================
const LOBES: [number, number, number, number][] = [[0, 0, 0.55, 0.6], [0.42, 0.2, 0.36, 0.42], [-0.38, 0.28, 0.4, 0.5], [0.1, -0.45, 0.38, 0.38], [-0.3, -0.36, 0.3, 0.3], [0.5, -0.28, 0.26, 0.28]];
const CHIMS: [number, number, number, number, number][] = [[0.05, 0.05, 0.17, 0.82, 0.1], [0.42, 0.22, 0.12, 0.52, 0.2], [-0.36, 0.3, 0.13, 0.62, -0.16], [0.12, -0.42, 0.1, 0.42, 0.12], [-0.3, -0.34, 0.09, 0.34, -0.2]];
type Reg = ReturnType<Page['reg']>;
/** a sponge lobe: a lumpy ball riddled with pores (deep dimples, near-black vertex colour in each, a pale lip
 *  round it), the underside flat on the tile */
function spongeLobe(ob: OB, c: V3, r: V3, M: Reg, seed: number) {
  const SEG = 32, RING = 20, g = ob.newGroup();
  const pits: [number, number, number, number][] = [];
  for (let i = 0; i < 15; i++) { const u = hsh(seed, i) * 1.6 - 0.6, a = hsh(i, seed + 1) * TAU, sq = Math.sqrt(1 - u * u); pits.push([sq * Math.cos(a), u, sq * Math.sin(a), 0.3 + hsh(i, seed + 2) * 0.22]); }
  const rows: number[][] = [];
  for (let j = 0; j <= RING; j++) {
    const phi = (j / RING) * Math.PI, row: number[] = [];
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * TAU;
      const dx = Math.sin(phi) * Math.cos(th), dy = Math.cos(phi), dz = Math.sin(phi) * Math.sin(th);
      let k = 1 + 0.1 * Math.sin(dx * 5 + seed) * Math.sin(dz * 4 + seed * 2) + 0.06 * Math.sin(dy * 7 + dx * 3 + seed);
      let pit = 1, lip = false;
      for (const [px, py, pz, pr] of pits) {
        const ang = Math.acos(Math.max(-1, Math.min(1, dx * px + dy * py + dz * pz)));
        if (ang < pr) { const t = ang / pr; k -= 0.32 * (1 - t * t); pit = Math.min(pit, 0.03 + 0.97 * Math.pow(t, 4)); }
        else if (ang < pr * 1.3) lip = true;
      }
      const col = pit < 1 ? pit : lip ? 1.3 : 1;
      if (lip && pit >= 1) k += 0.03;
      const y = c[1] + dy * r[1] * k;
      row.push(ob.vert([c[0] + dx * r[0] * k, Math.max(0, y), c[2] + dz * r[2] * k], M, i / SEG, 1 - j / RING, g, col));
    }
    rows.push(row);
  }
  for (let j = 0; j < RING; j++) for (let i = 0; i < SEG; i++) {
    const a = rows[j][i], b = rows[j][i + 1], cc = rows[j + 1][i + 1], d = rows[j + 1][i];
    if (j > 0) ob.triOut(a, b, cc, c);
    if (j < RING - 1) ob.triOut(a, cc, d, c);
  }
}
/** a tuft of mold bloom: two crossed alpha cards standing out of the surface along n */
function fuzzCard(ob: OB, p: V3, n: V3, w: number, h: number, reg: Reg, rot: number) {
  const up: V3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let t1: V3 = [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]];
  const l1 = Math.hypot(...t1) || 1; t1 = [t1[0] / l1, t1[1] / l1, t1[2] / l1];
  const t2: V3 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]];
  const ca = Math.cos(rot), sa = Math.sin(rot);
  for (const [a, b] of [[ca, sa], [-sa, ca]]) {
    const t: V3 = [t1[0] * a + t2[0] * b, t1[1] * a + t2[1] * b, t1[2] * a + t2[2] * b];
    const b0: V3 = [p[0] - n[0] * 0.015, p[1] - n[1] * 0.015, p[2] - n[2] * 0.015];
    const q = (s: number, hh: number): V3 => [b0[0] + t[0] * s * w / 2 + n[0] * hh, b0[1] + t[1] * s * w / 2 + n[1] * hh, b0[2] + t[2] * s * w / 2 + n[2] * hh];
    ob.quad([q(-1, 0), q(1, 0), q(1, h), q(-1, h)], reg, [[0, 0], [1, 0], [1, 1], [0, 1]], { double: true });
  }
}
function buildMold(): Rig {
  const rig = newRig(0.8);
  const M = PG.reg('MOLD'), Mi = PG.reg('MOLDIN'), Sp = PG.reg('SPORE'), Hy = PG.reg('HYPHA'), Fz = PG.reg('FUZZ'), Fk = PG.reg('FUZZK');
  const base = bpart(rig, 'mbase', rig.body, [0, 0, 0], PG, 'mbase', (ob) => {
    LOBES.forEach(([x, z, r, h], i) => spongeLobe(ob, [x, h * 0.42, z], [r, h * 0.55, r * 0.92], M, i * 7 + 3));
    // the bloom: clusters of grey-green and black tufts over the upper surface
    for (let k = 0; k < 18; k++) {
      const [lx, lz, lr, lh] = LOBES[k % LOBES.length];
      const a0 = hsh(k, 11) * TAU, u0 = 0.15 + hsh(k, 12) * 0.75;
      const reg = k % 3 === 1 ? Fk : Fz;
      for (let m = 0; m < 9; m++) {
        const a = a0 + (hsh(k * 9 + m, 13) - 0.5) * 0.9, u = Math.min(0.98, Math.max(0, u0 + (hsh(k * 9 + m, 14) - 0.5) * 0.4));
        const sq = Math.sqrt(1 - u * u), n: V3 = [sq * Math.cos(a), u, sq * Math.sin(a)];
        const c: V3 = [lx, lh * 0.42, lz], rr: V3 = [lr, lh * 0.55, lr * 0.92];
        const p: V3 = [c[0] + n[0] * rr[0] * 0.97, c[1] + n[1] * rr[1] * 0.97, c[2] + n[2] * rr[2] * 0.97];
        fuzzCard(ob, p, n, 0.08 + hsh(k, m) * 0.08, 0.05 + hsh(m, k) * 0.07, reg, hsh(k + m, 15) * TAU);
      }
    }
    // hyphae creeping out over the floor: flat pale threads fanning from the foot
    for (let i = 0; i < 14; i++) {
      const a = i * 0.47 + hsh(i, 1), L = 0.7 + hsh(i, 2) * 1.0, w = 0.03;
      const p0: V3 = [Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5], p1: V3 = [Math.cos(a + 0.2) * (0.5 + L * 0.5), 0.015, Math.sin(a + 0.2) * (0.5 + L * 0.5)], p2: V3 = [Math.cos(a - 0.1) * (0.5 + L), 0.01, Math.sin(a - 0.1) * (0.5 + L)];
      const n: V3 = [-Math.sin(a) * w, 0, Math.cos(a) * w];
      ob.strip([p0, p1, p2], [[p0[0] + n[0], 0.02, p0[2] + n[2]], [p1[0] + n[0] * 0.7, 0.015, p1[2] + n[2] * 0.7], [p2[0], 0.01, p2[2]]], Hy, { double: true });
    }
    // the spore heads: a crop of pinhead stalks
    for (let i = 0; i < 20; i++) {
      const [lx, lz, lr, lh] = LOBES[i % LOBES.length], a = hsh(i, 3) * TAU, rr = lr * (0.3 + hsh(i, 4) * 0.55);
      const x = lx + Math.cos(a) * rr, z = lz + Math.sin(a) * rr, y = lh * 0.42 + lh * 0.5 * Math.sqrt(Math.max(0, 1 - (rr / lr) ** 2)) - 0.02, h = 0.06 + hsh(i, 5) * 0.12;
      ob.tube([[x, y, z], [x + (hsh(i, 6) - 0.5) * 0.04, y + h, z]], [0.006, 0.005], 4, Hy, { end: 'flat' });
      ob.blob([x, y + h + 0.015, z], [0.024, 0.022, 0.024], 6, 4, Sp, {});
    }
  });
  // the creeping mold on the tiles round it (its own part: it spreads)
  bpart(rig, 'mpatch', rig.body, [0, 0.014, 0], PG, 'mpatch', (ob) => {
    const Pt = PG.reg('PATCH');
    const sq = (x: number, z: number, s: number, a: number) => {
      const c = Math.cos(a) * s, si = Math.sin(a) * s;
      ob.quad([[x - c + si, 0, z - si - c], [x + c + si, 0, z + si - c], [x + c - si, 0, z + si + c], [x - c - si, 0, z - si + c]], Pt, [[0, 0], [1, 0], [1, 1], [0, 1]], { double: true });
    };
    sq(0, 0, 1.45, 0.3);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + hsh(i, 21) * 0.6, d = 1.3 + hsh(i, 22) * 1.0; sq(Math.cos(a) * d, Math.sin(a) * d, 0.22 + hsh(i, 23) * 0.35, hsh(i, 24) * TAU); }
  });
  CHIMS.forEach(([x, z, r, h, lean], i) => {
    bpart(rig, 'ch' + i, base, [x, 0.22, z], PG, 'ch' + i, (ob) => {
      // a porous chimney (osculum): a squat lumpy flue, swollen at the foot, ragged at the lip, its sides
      // pocked with pores (dark vertex colour), sunk into the body
      const NR = 9, NA = 16, rings: { pts: V3[]; v: number; col: (j: number) => number }[] = [];
      for (let k = 0; k < NR; k++) {
        const t = k / (NR - 1), y = -0.12 + (h * 0.78 + 0.12) * t, cx = lean * 0.78 * t * t;
        const rr = r * (1.5 - 0.62 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5) + (t > 0.85 ? (t - 0.85) * 1.6 : 0));
        const pts: V3[] = [], cols: number[] = [];
        for (let j = 0; j <= NA; j++) {
          const a = (j % NA) / NA * TAU, jj = j % NA;
          const lump = 1 + 0.13 * Math.sin(a * 3 + i * 2 + t * 4) + 0.08 * Math.sin(a * 5 - t * 7 + i) + (t > 0.9 ? (hsh(jj, i + 50) - 0.5) * 0.25 : 0);
          const pit = hsh(jj * 3 + k * 17, i + 9) > 0.8 && t > 0.1 && t < 0.88;
          pts.push([cx + Math.cos(a) * rr * lump * (pit ? 0.88 : 1), y, Math.sin(a) * rr * lump * (pit ? 0.88 : 1)]);
          cols.push(pit ? 0.12 : hsh(jj + k * 5, i + 3) > 0.7 ? 1.18 : 1);
        }
        rings.push({ pts, v: t, col: (j: number) => cols[j] });
      }
      ob.loft(rings, M, { start: 'pole' });
      // the dark throat, the fuzzy rim
      const top = h * 0.78 - 0.12 + 0.12, lx = lean * 0.78;
      ob.blob([lx, top - 0.05, 0], [r * 0.95, 0.045, r * 0.95], 12, 3, Mi, {});
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + i; fuzzCard(ob, [lx + Math.cos(a) * r * 1.0, top - 0.01, Math.sin(a) * r * 1.0], [Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5], 0.09, 0.07, k % 2 ? Fk : Fz, a * 1.7); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.4; ob.blob([lx + Math.cos(a) * r * 1.05, top + 0.005, Math.sin(a) * r * 1.05], [0.028, 0.024, 0.028], 5, 3, Sp, {}); }
    });
  });
  rig.eyes = [];
  return rig;
}
function animateMold(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.15);
  const n = netOf(c), ud = rig.root.userData as Record<string, any>, P = rig.parts;
  const z = zoneOf(c);
  const fl = z ? z.heightAt(Math.floor(c.x), Math.floor(c.z)) : 0;
  rig.root.position.y = fl - (c.dead ? 0.15 : 0);
  const sz = n.sz ?? 0.8;
  rig.body.scale.setScalar(sz * (ud.size ?? 1));
  const f = fxPoll(rig, c);
  if (f?.key === 'puff') {
    ud.puff = 1;
    playAt('lumen_puff', c, 0.9, 14); playAt('gloam_hiss', c, 0.5, 10);
    if (live()) for (let i = 0; i < CHIMS.length; i++) { const ch = P['ch' + i]; if (!ch) continue; const v = ch.getWorldPosition(new THREE.Vector3()); cloud(v.x, v.y + CHIMS[i][3] * 0.78 * sz, v.z, 14, i % 2 ? 0x9aa83a : 0xc8c07a, 1.1, 1.3); }
  }
  ud.puff = Math.max(0, (ud.puff ?? 0) - dt * 1.6);
  // the patch on the tiles creeps outward as it grows; now and then a chimney lets go a small puff of spores
  const mp = P['mpatch'];
  if (mp) { ud.creep = Math.min(1, (ud.creep ?? 0.55) + dt * 0.004); mp.scale.setScalar(0.75 + ud.creep * 0.45); }
  if (live() && !c.dead && c.visibleToLocal && Math.random() < dt * 0.3) {
    const i = Math.floor(Math.random() * CHIMS.length), ch = P['ch' + i];
    if (ch) { const v = ch.getWorldPosition(new THREE.Vector3()); cloud(v.x + CHIMS[i][4] * 0.78 * sz, v.y + CHIMS[i][3] * 0.78 * sz, v.z, 3, 0xb4bc8a, 0.25, 0.6); }
  }
  // the chimneys breathe slowly, and clench to puff
  for (let i = 0; i < CHIMS.length; i++) {
    const ch = P['ch' + i]; if (!ch) continue;
    const br = Math.sin(t * 0.9 + i * 1.3) * 0.05;
    const cl = ud.puff > 0.6 ? (1 - ud.puff) * 2.5 : ud.puff;
    ch.scale.set(1 + br - cl * 0.25, 1 - br * 0.5 + cl * 0.15, 1 + br - cl * 0.25);
    ch.rotation.z = Math.sin(t * 0.4 + i) * 0.03;
  }
  if (c.dead) { rig.body.scale.y = sz * 0.6; return; }
  if (!live()) return;
  // spores in the water round it: in through the mouth and the eyes
  const p = localIn(c);
  if (!p || p.body.dead) return;
  const d = dist(p, c);
  if ((n.cl ?? 0) > G.time && d < 2.9 * sz + 0.4) {
    const b = p.body as any, mask = wornKit(p).mask;
    b.health = Math.max(0, b.health - dt * (mask ? 1.3 : 2.8));
    if (typeof b.sickness === 'number') b.sickness = Math.min(100, b.sickness + dt * 2.2);
    b.panic = Math.min(100, (b.panic ?? 0) + dt * 6);
    G.pr.fx.hurt = Math.max(G.pr.fx.hurt, 0.18);
    if (rng.chance(dt * 0.8)) G.audio?.at?.('cough', p.x, p.z, 0.6);
    thinkOnce(p, 'dp_spores', mask ? 'Spores. A green fog of them. Some get past the mask.' : 'It is in my mouth. My eyes. A green taste.', 30);
  } else if (c.visibleToLocal && d < 7) thinkOnce(p, 'dp_mold', 'That is not a sponge. It is furred. It is breathing.', 90);
}
function thinkMold(c: Creature, dt: number): boolean {
  const z = zoneOf(c); if (!z) return true;
  const m = c.mem, n = net(c), now = G.time;
  c.speed = 0; c.vx = 0; c.vz = 0;
  n.sz = Math.min(1.45, (n.sz ?? 0.65 + rng.float(0, 0.3)) + dt * 0.0016);
  const reach = 0.55 * n.sz + 0.45;
  for (const p of playersIn(c.zoneKey)) {
    if (p.body.dead) continue;
    const d = dist(p, c);
    // contact: it eats into whatever touches it
    if (d < reach + p.radius && p.y < c.y + 0.6 + 1.6 * n.sz && c.attackT <= 0) { c.targetFacing = angTo(c, p.x, p.z); attack(c, p); ruleShown(c); }
    // close: the chimneys clench and puff
    if (d < 3.2 * n.sz + 0.8 && now > (m.puffT ?? 0)) { m.puffT = now + rng.float(3.5, 6.5); n.cl = now + 3.2; fx(c, 'puff'); }
  }
  // it spreads: a bud takes on a deep tile a few metres off, now and then, up to a colony's worth
  if (now > (m.budT ?? (m.budT = now + rng.float(80, 140)))) {
    m.budT = now + rng.float(90, 160);
    const cs = CS();
    const kin = [...cs.creatures.values()].filter((o) => o.zoneKey === c.zoneKey && o.sp.key === 'mold_sponge' && !o.dead).length;
    if (kin < 9 && n.sz > 0.9) {
      const s = waterSpot(z, c.x, c.z, 4);
      if (s && dist(s, c) > 1.6) { const b = cs.spawn('mold_sponge', c.zoneKey, s.x, s.z); if (b) net(b).sz = 0.5; }
    }
  }
  c.setState('idle');
  return true;
}
const MOLD = def({
  key: 'mold_sponge', name: 'Mold Sponge', code: 'MS-31 // FUNGAL, COLONIAL (PORIFERAN HABIT)', temperament: 'hazard', threat: 3,
  rule: { name: 'DO NOT SWIM CLOSE', text: 'It never moves. Touch it and it eats into you; swim within a few metres and its chimneys clench and puff spores into the water, which hurt and sicken you while you stay in the cloud. A mask keeps some out. Give it a wide berth, or burn it, and watch for new colonies budding round it.', tell: 'A lumpy furred sponge with chimneys, breathing slowly.' },
  hp: 60, walk: 0, run: 0, turn: 0, radius: 0.55, height: 0.9, sight: 4, fov: 3.1, hearing: 0.4,
  attack: { dmg: [6, 10], range: 0.9, cooldown: 1.1, kinds: ['burn', 'scratch'], corrupt: 0.02, knock: 0.5 },
  zones: ['deep', 'deepend'], weight: 1, group: [1, 3], maxPerZone: 9, diet: 'none',
  flags: { swimmer: true },
  sounds: { idle: 'gloam_breath', hurt: 'bh_squelch', death: 'arv_squelch' },
  scan: { cls: 'Fungus / colonial mold (sponge habit)', notes: ['A mold grown into the shape of a sponge.', 'Contact burns: it digests what touches it.', 'Puffs spores from its chimneys at anything that swims close.', 'It buds new colonies round itself.'] },
  remains: 'none',
  gore: { blood: 'dark', tint: 0x6a7a3a, flesh: 0xa08a42, gib: true },
  disposition: { mood: 'territorial', self: true },
  build: buildMold, animate: animateMold, think: thinkMold,
});

// =====================================================================================
// MUTANT FISH (a school is one creature)
// =====================================================================================
const FISH_N = 14;
// the body profile, head (z 0.17) to the wrist: deep-bodied and narrow like a bream, the head blunt
const FZ = [0.172, 0.158, 0.135, 0.1, 0.06, 0.02, -0.02, -0.058, -0.092, -0.12, -0.14];
const FRX = [0.006, 0.019, 0.028, 0.035, 0.038, 0.036, 0.031, 0.024, 0.016, 0.011, 0.007];
const FUP = [0.01, 0.034, 0.052, 0.067, 0.073, 0.07, 0.06, 0.046, 0.031, 0.02, 0.013];
const FDN = [0.01, 0.031, 0.05, 0.064, 0.067, 0.061, 0.05, 0.036, 0.024, 0.016, 0.011];
/** the joints the swim bends at: the front half pivots into the rear at FJ1, the tail fin at FJ2 */
const FJ1 = -0.02, FJ2 = -0.13;
const fring = (i: number, dz = 0, k = 1) => bodyRing(FZ[i] + dz, 0, FRX[i] * k, FUP[i] * k, FDN[i] * k, 13, 2.1);
const arcPts = (n: number, f: (k: number) => V3) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
// tumours bulging out of the flanks and the head (two kinds of fish in the school)
const FTUMS: [number, number, number, number][][] = [
  [[-0.033, 0.01, 0.06, 0.02], [0.028, 0.035, -0.04, 0.017], [0.02, -0.04, 0.08, 0.012]],
  [[0.03, 0.03, 0.02, 0.022], [-0.026, -0.03, -0.06, 0.016], [0.012, 0.06, 0.12, 0.013]],
];
function tumour(ob: OB, Tu: Reg, x: number, y: number, z: number, r: number) {
  ob.blob([x, y, z], [r, r * 0.9, r * 1.1], 8, 5, Tu, {});
  ob.blob([x * 1.25, y * 1.1 + r * 0.4, z + r * 0.3], [r * 0.55, r * 0.5, r * 0.55], 6, 4, Tu, {});
}
/** the head and the front half of the body, to the first joint (local to the fish's origin) */
function fishFront(ob: OB, kind = 0) {
  const F = PG.reg('FISH'), Fn = PG.reg('FFIN'), E = PG.reg('FEYE'), T = PG.reg('FTOOTH'), Tu = PG.reg('FTUM');
  ob.loft([0, 1, 2, 3, 4, 5, 6].map((i) => ({ pts: fring(i), v: 1 - i / 10 })), F, { start: 'pole', end: 'flat', startBulge: 0.008 });
  // the dorsal: a ragged sail down the back from the shoulder
  ob.strip(arcPts(6, (k) => { const z = 0.085 - k * 0.1; return [0, 0.069 - k * 0.006, z]; }), arcPts(6, (k) => { const z = 0.07 - k * 0.11; return [0, 0.08 + 0.045 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.85), z - 0.01]; }), Fn, { double: true });
  // the pectorals: limp paddles spread behind the gills
  for (const sx of [-1, 1]) {
    ob.strip(arcPts(4, (k) => [sx * 0.03, -0.022, 0.085 - k * 0.03]), arcPts(4, (k) => [sx * (0.05 + 0.045 * Math.sin(k * Math.PI * 0.9 + 0.2)), -0.045 - k * 0.008, 0.07 - k * 0.07]), Fn, { double: true });
    ob.strip(arcPts(3, (k) => [sx * 0.018, -0.058, 0.02 - k * 0.025]), arcPts(3, (k) => [sx * (0.035 + 0.025 * Math.sin(k * Math.PI)), -0.08, -0.0 - k * 0.04]), Fn, { double: true });
  }
  // too many eyes: a pair where they belong, one more high on the left, one low on the right, too far back
  for (const [x, y, z, r] of [[0.024, 0.02, 0.122, 0.012], [-0.024, 0.02, 0.122, 0.012], [-0.03, 0.046, 0.045, 0.009], [0.033, -0.012, 0.02, 0.008]] as const) ob.blob([x, y, z], [r, r, r], 8, 5, E, { emis: 0.1 });
  // a human mouth: soft lips, a row of square teeth
  ob.blob([0, -0.012, 0.165], [0.022, 0.014, 0.012], 8, 4, F, {});
  for (let i = 0; i < 4; i++) ob.blob([(i - 1.5) * 0.008, -0.006, 0.176], [0.0042, 0.006, 0.003], 4, 3, T, {});
  for (const [x, y, z, r] of FTUMS[kind]) if (z > FJ1) tumour(ob, Tu, x, y, z, r);
}
/** the rear half, from the first joint to the wrist (local to that joint) */
function fishRear(ob: OB, kind = 0) {
  const F = PG.reg('FISH'), Fn = PG.reg('FFIN'), Tu = PG.reg('FTUM');
  ob.push(); ob.translate(0, 0, -FJ1);
  // its first ring sits a hair inside the front's last and a touch fuller, so the bend never opens a gap
  ob.loft([{ pts: fring(5, 0, 1.03), v: 0.52 }, ...[6, 7, 8, 9, 10].map((i) => ({ pts: fring(i, 0, i === 6 ? 1.02 : 1), v: 1 - i / 10 }))], F, { start: 'flat', end: 'pole', endBulge: 0.004 });
  // the anal fin, ragged, under the tail stock
  ob.strip(arcPts(4, (k) => [0, -0.04 + k * 0.022, -0.06 - k * 0.05]), arcPts(4, (k) => [0, -0.07 + k * 0.03, -0.075 - k * 0.05]), Fn, { double: true });
  for (const [x, y, z, r] of FTUMS[kind]) if (z <= FJ1) tumour(ob, Tu, x, y, z, r);
  ob.pop();
}
/** the tail: a deep fork with rotted, torn lobes (local to the wrist joint) */
function fishTail(ob: OB) {
  const Fn = PG.reg('FFIN');
  ob.push(); ob.translate(0, 0, -FJ2);
  ob.strip(arcPts(7, (k) => [0, (0.5 - k) * 0.034, -0.128 - Math.abs(k - 0.5) * 0.01]), arcPts(7, (k) => {
    const s = (k - 0.5) * 2, lobe = Math.abs(s);
    return [0, s * (0.06 + 0.035 * lobe), -0.25 + 0.07 * (1 - lobe) ** 1.5 + 0.015 * Math.sin(lobe * Math.PI)];
  }), Fn, { double: true });
  ob.pop();
}

function buildFish(): Rig {
  const rig = newRig(0.3);
  for (let i = 0; i < FISH_N; i++) {
    const kind = i % 2;
    const g = bpart(rig, 'f' + i, rig.body, [0, 0, 0], PG, kind ? 'fish2' : 'fish', (ob) => fishFront(ob, kind));
    const r = bpart(rig, 'f' + i + 'r', g, [0, 0, FJ1], PG, kind ? 'fishr2' : 'fishr', (ob) => fishRear(ob, kind));
    bpart(rig, 'f' + i + 't', r, [0, 0, FJ2 - FJ1], PG, 'fisht', (ob) => fishTail(ob));
    const s = 0.8 + hsh(i, 9) * 0.55;
    g.scale.setScalar(s);
  }
  rig.eyes = [];
  return rig;
}
/** the swim: a wave down the body (front yaws a little against it, the rear more, the tail most) */
function swimPose(rig: Rig, i: number, ph: number, amp: number) {
  const r = rig.parts['f' + i + 'r'], tl = rig.parts['f' + i + 't'];
  if (r) r.rotation.y = Math.sin(ph) * 0.32 * amp;
  if (tl) tl.rotation.y = Math.sin(ph - 1.2) * 0.55 * amp;
}
const _v = new THREE.Vector3();
function animateFish(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.05);
  const n = netOf(c), ud = rig.root.userData as Record<string, any>;
  const z = zoneOf(c);
  rideY(rig, c, dt, waterY(z, c.x, c.z, 1.6), 2.5);
  const f = fxPoll(rig, c);
  if (f?.key === 'scatter') { playAt('lifeguard_splash', c, 0.3, 10, 1.6); if (live()) bubble(c.x, rig.root.position.y, c.z, 8, 0.8); }
  else if (f?.key === 'nip') playAt('swivel_bite', c, 0.5, 9, 1.4);
  ud.ph = (ud.ph ?? 0) + dt * (0.7 + c.speed * 0.5);
  const scat = (n.sc ?? 0) > (live() ? G.time : 0) ? 1 : 0;
  ud.sc = (ud.sc ?? 0) + (scat - (ud.sc ?? 0)) * damp(scat ? 8 : 1.2, dt);
  // the swarm centre: the unit they are on (local space), else the school's own heart
  let cx = 0, cy = 0, cz = 0, rad = 1;
  const p = live() ? localIn(c) : null;
  if (n.sw && p && n.tg === p.id && dist(p, c) < 3) {
    rig.root.updateMatrixWorld();
    _v.set(p.x, bodyY(p), p.z); rig.root.worldToLocal(_v);
    cx = _v.x; cy = _v.y; cz = _v.z; rad = 0.55;
  } else if (n.sw) rad = 0.7;
  for (let i = 0; i < FISH_N; i++) {
    const g = rig.parts['f' + i]; if (!g) continue;
    const R = (0.35 + hsh(i, 1) * 0.8) * rad * (1 + ud.sc * 2.2), sp = (0.7 + hsh(i, 2) * 0.6) * (hsh(i, 7) < 0.5 ? 1 : -1);
    const a = ud.ph * sp + hsh(i, 3) * TAU;
    const tx = cx + Math.cos(a) * R, ty = cy + (hsh(i, 4) - 0.5) * 0.7 * rad + Math.sin(a * 1.7) * 0.12, tz = cz + Math.sin(a) * R * 0.75 + (c.speed > 0.3 && !n.sw ? (hsh(i, 5) - 0.5) * 1.6 : 0);
    if (c.dead) {
      // dead: they drift apart and turn belly up
      g.position.y += dt * 0.08; g.rotation.z = damp(4, dt) * (Math.PI - g.rotation.z) + g.rotation.z;
      continue;
    }
    const ox = g.position.x, oz = g.position.z, k = damp(3 + ud.sc * 4, dt);
    g.position.x += (tx - g.position.x) * k; g.position.y += (ty - g.position.y) * k; g.position.z += (tz - g.position.z) * k;
    const vx = g.position.x - ox, vz = g.position.z - oz, v = Math.hypot(vx, vz) / Math.max(dt, 1e-3);
    // turn smoothly onto the direction of travel (no snapping), banking into the turn
    let turn = 0;
    if (v > 0.02) { let da = Math.atan2(vx, vz) - g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); turn = da * damp(6, dt); g.rotation.y += turn; }
    g.rotation.z += (-turn / Math.max(dt, 1e-3) * 0.04 - g.rotation.z) * damp(4, dt);
    g.rotation.x = Math.max(-0.5, Math.min(0.5, -(ty - g.position.y) * 2));
    const fu = g.userData as { ph?: number };
    fu.ph = (fu.ph ?? hsh(i, 6) * TAU) + dt * (7 + Math.min(3, v) * 9 + ud.sc * 10);
    swimPose(rig, i, fu.ph, 0.6 + Math.min(1, v * 0.8));
  }
  if (c.dead || !p) return;
  if (c.visibleToLocal && dist(p, c) < 6) thinkOnce(p, 'dp_fish', ['White fish. Each one has a mouth like mine.', 'They have teeth. People teeth.'][Math.floor(t * 0.2) % 2], 80);
}
function thinkFish(c: Creature, dt: number): boolean {
  const z = zoneOf(c); if (!z) return true;
  const m = c.mem, n = net(c), cs = CS(), now = G.time;
  const ev = pulse(c);
  if (ev.hurt > 0) { m.scatT = now + rng.float(3, 5); n.sc = now + 1.4; fx(c, 'scatter'); n.sw = 0; }
  const tgt = now > (m.scatT ?? 0) ? nearestP(c, 8) : null;
  if (tgt) {
    n.sw = 1; n.tg = tgt.p.id; c.targetId = tgt.p.id;
    n.yy = bodyY(tgt.p);
    if (tgt.d < 1.0) {
      c.speed = 0; c.vx *= 0.8; c.vz *= 0.8;
      if (c.attackT <= 0) { c.targetFacing = angTo(c, tgt.p.x, tgt.p.z); attack(c, tgt.p); fx(c, 'nip'); ruleShown(c); }
      return true;
    }
    c.setState('chase');
    cs.moveTo(c, z, tgt.p.x, tgt.p.z, c.sp.run, dt, 0.6);
    return true;
  }
  n.sw = 0;
  c.setState('wander');
  m.mdT = (m.mdT ?? 0) + dt;
  if (!m.goal || m.mdT > (m.wT ?? 5)) { m.goal = waterSpot(z, c.x, c.z, 8); m.wT = rng.float(4, 8); m.mdT = 0; m.h = rng.float(0.8, 3.2); }
  if (m.goal && cs.moveTo(c, z, m.goal.x, m.goal.z, c.sp.walk, dt, 0.6)) m.goal = null;
  n.yy = waterY(z, c.x, c.z, m.h ?? 1.6);
  return true;
}
const FISH = def({
  key: 'dp_fish_school', name: 'Mutant Fish', code: 'MF-32 // FAUNA, CYPRINID (SCHOOLING, HUMAN DENTITION)', temperament: 'hostile', threat: 2,
  rule: { name: 'HURT ONE, SCATTER ALL', text: 'A school of pale fish with human mouths that swarms anything swimming and nibbles. One hit anywhere in the ball and the whole school scatters for a few seconds; keep swimming through the gap.', tell: 'A milling ball of white fish, all turning at once.' },
  hp: 28, walk: 1.1, run: 3.2, turn: 6, radius: 0.5, height: 0.5, sight: 9, fov: 2.8, hearing: 1.2, vibration: true,
  attack: { dmg: [2, 5], range: 1.1, cooldown: 1.0, kinds: ['bite', 'scratch'], corrupt: 0.005, knock: 0.05, parts: ['hand_l', 'hand_r', 'foot_l', 'foot_r', 'shin_l', 'shin_r', 'head', 'uarm_l', 'uarm_r'] },
  zones: ['deep', 'deepend'], weight: 2, group: [1, 2], maxPerZone: 6, diet: 'meat',
  flags: { swimmer: true },
  sounds: { idle: 'bubble_wob', alert: 'bubble_pop', attack: 'swivel_bite', hurt: 'bh_squelch', death: 'gore_squelch' },
  scan: { cls: 'Fauna / schooling fish (mutant)', notes: ['Fourteen pale fish moving as one.', 'Extra eyes; human mouths and teeth.', 'They swarm swimmers and nibble.', 'Hit the school and it scatters.'] },
  gore: { blood: 'pale', tint: 0xf0c8c8, flesh: 0xe0d8d0, gib: true },
  disposition: { mood: 'predator', self: true },
  build: buildFish, animate: animateFish, think: thinkFish,
});

// =====================================================================================
// THE DOLPHIN
// =====================================================================================
function buildDolphin(): Rig {
  const rig = newRig(0.6);
  const S = PG.reg('DSKIN'), Bl = PG.reg('DBELLY'), Rw = PG.reg('DRAW'), Gm = PG.reg('DGUM'), T = PG.reg('DTOOTH'), E = PG.reg('DEYE'), Fn = PG.reg('DFIN'), Bn = PG.reg('DBONE');
  // lumps: old bites healed in ridges
  const lump = (th: number) => 0.04 * Math.sin(th * 5) * Math.sin(th * 2 + 1);
  const torso = bpart(rig, 'dtorso', rig.body, [0, 0, 0], PG, 'dtorso', (ob) => {
    const zs = [0.62, 0.38, 0.08, -0.22, -0.52], rx = [0.27, 0.34, 0.36, 0.31, 0.23], up = [0.28, 0.35, 0.37, 0.31, 0.23], dn = [0.26, 0.33, 0.35, 0.29, 0.21];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0, rx[i], up[i], dn[i], 15, 2.1, lump), v: 1 - i / 4 })), S, {});
    // the belly: a paler keel underneath
    ob.loft([0.5, 0.15, -0.2, -0.45].map((z, i) => ({ pts: bodyRing(z, -0.24 + i * 0.02, [0.2, 0.24, 0.2, 0.14][i], 0.1, [0.13, 0.13, 0.11, 0.08][i], 9, 2), v: 1 - i / 3 })), Bl, {});
    // the torn flank: raw muscle, the ribs showing through it
    ob.blob([0.3, 0.02, -0.04], [0.09, 0.22, 0.3], 9, 7, Rw, {});
    for (let k = 0; k < 5; k++) { const z = 0.16 - k * 0.1; ob.tube([[0.27, 0.2, z], [0.375, 0.02, z - 0.02], [0.3, -0.17, z - 0.03]], [0.016, 0.02, 0.016], 5, Bn, { start: 'pole', end: 'pole', up: [0, 0, 1] }); }
    // bite craters on the back, one deep enough to show meat
    ob.blob([-0.18, 0.3, 0.22], [0.09, 0.05, 0.11], 8, 5, Rw, {});
    ob.blob([0.08, 0.33, -0.34], [0.07, 0.04, 0.06], 7, 4, Rw, {});
    // the dorsal fin, hooked, with a bite out of its trailing edge
    ob.strip([[0, 0.35, 0.06], [0, 0.33, -0.12], [0, 0.3, -0.28]], [[0, 0.58, -0.12], [0, 0.66, -0.3], [0, 0.44, -0.36]], Fn, { double: true });
  });
  const head = bpart(rig, 'dhead', torso, [0, 0.02, 0.6], PG, 'dhead', (ob) => {
    // the melon, a long rostrum: the upper jaw
    const zs = [0, 0.16, 0.32, 0.48, 0.64, 0.8], rx = [0.27, 0.26, 0.2, 0.12, 0.085, 0.055], up = [0.28, 0.3, 0.22, 0.1, 0.07, 0.04], dn = [0.06, 0.05, 0.04, 0.03, 0.025, 0.02];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, -0.02, rx[i], up[i], dn[i], 13, 2, lump), v: 1 - i / 5 })), S, { end: 'pole', endBulge: 0.02 });
    // the gum line and the upper teeth: human teeth, crowded, some doubled behind the others, worn flat
    for (const sx of [-1, 1]) {
      ob.strip([[sx * 0.24, -0.05, 0.12], [sx * 0.16, -0.05, 0.42], [sx * 0.07, -0.045, 0.74]], [[sx * 0.23, -0.1, 0.12], [sx * 0.15, -0.09, 0.42], [sx * 0.065, -0.07, 0.74]], Gm, { double: true });
      for (let i = 0; i < 12; i++) {
        const k = i / 11, z = 0.14 + k * 0.62, x = sx * (0.22 - k * 0.15);
        ob.blob([x, -0.095, z], [0.016, 0.026, 0.012 + (i % 3 === 0 ? 0.005 : 0)], 5, 3, T, {});
        if (i % 4 === 1) ob.blob([x - sx * 0.02, -0.088, z + 0.01], [0.012, 0.02, 0.01], 5, 3, T, {});
      }
    }
    // human eyes with lids, set too far forward and too low
    for (const sx of [-1, 1]) {
      ob.blob([sx * 0.235, 0.03, 0.2], [0.034, 0.036, 0.034], 8, 6, E, { emis: 0.12 });
      ob.blob([sx * 0.24, 0.058, 0.2], [0.042, 0.022, 0.044], 7, 4, S, {});
      ob.blob([sx * 0.24, 0.0, 0.2], [0.04, 0.016, 0.042], 7, 4, S, {});
    }
    // the blowhole puckered like a mouth: lips round it
    ob.blob([0, 0.27, -0.02], [0.065, 0.03, 0.05], 9, 4, Rw, {});
    ob.blob([0, 0.29, -0.02], [0.03, 0.012, 0.02], 6, 3, Gm, {});
  });
  bpart(rig, 'djaw', head, [0, -0.08, 0.1], PG, 'djaw', (ob) => {
    const zs = [0, 0.2, 0.42, 0.62, 0.72], rx = [0.22, 0.17, 0.11, 0.07, 0.045];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, -0.03, rx[i], 0.03, [0.12, 0.1, 0.07, 0.04, 0.025][i], 11, 2), v: 1 - i / 4 })), Bl, { end: 'pole', endBulge: 0.015 });
    ob.blob([0, -0.0, 0.3], [0.13, 0.03, 0.28], 9, 4, Rw, {});
    for (const sx of [-1, 1]) {
      ob.strip([[sx * 0.2, -0.0, 0.04], [sx * 0.1, -0.0, 0.42], [sx * 0.05, 0.0, 0.66]], [[sx * 0.19, 0.03, 0.04], [sx * 0.095, 0.03, 0.42], [sx * 0.045, 0.025, 0.66]], Gm, { double: true });
      for (let i = 0; i < 11; i++) { const k = i / 10, z = 0.06 + k * 0.6, x = sx * (0.19 - k * 0.14); ob.blob([x, 0.04, z], [0.015, 0.025, 0.012], 5, 3, T, {}); }
    }
  });
  for (const sx of [-1, 1]) bpart(rig, sx > 0 ? 'dflL' : 'dflR', torso, [sx * 0.3, -0.18, 0.36], PG, 'dflip', (ob) => {
    ob.strip([[0, 0.03, 0.06], [0, -0.02, -0.08]], [[0.36, -0.12, -0.12], [0.3, -0.12, -0.2]], Fn, { double: true });
  });
  // mirror the right flipper
  rig.parts.dflR.scale.x = -1;
  const t1 = bpart(rig, 'dt1', torso, [0, 0.0, -0.5], PG, 'dt1', (ob) => {
    const zs = [0.02, -0.2, -0.42, -0.6], rx = [0.23, 0.18, 0.13, 0.09], up = [0.23, 0.2, 0.16, 0.13], dn = [0.21, 0.18, 0.14, 0.11];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0, rx[i], up[i], dn[i], 13, 2, lump), v: 1 - i / 3 })), S, {});
    ob.blob([-0.14, 0.1, -0.3], [0.05, 0.08, 0.12], 7, 5, Rw, {});
  });
  const t2 = bpart(rig, 'dt2', t1, [0, 0, -0.6], PG, 'dt2', (ob) => {
    const zs = [0.02, -0.18, -0.36, -0.46], rx = [0.09, 0.07, 0.05, 0.04], up = [0.13, 0.12, 0.08, 0.05], dn = [0.11, 0.1, 0.07, 0.04];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0, rx[i], up[i], dn[i], 11, 2.2), v: 1 - i / 3 })), S, { end: 'pole' });
  });
  bpart(rig, 'dfl', t2, [0, 0, -0.44], PG, 'dfluke', (ob) => {
    // the flukes; the left one bitten through
    ob.strip([[0.02, 0, 0.04], [0.04, 0, -0.06]], [[0.42, 0, -0.18], [0.3, 0, -0.26]], Fn, { double: true });
    ob.strip([[-0.02, 0, 0.04], [-0.04, 0, -0.06]], [[-0.26, 0, -0.14], [-0.2, 0, -0.2]], Fn, { double: true });
    ob.blob([-0.24, 0, -0.16], [0.03, 0.02, 0.03], 5, 3, Rw, {});
  });
  rig.eyes = [];
  return rig;
}
function animateDolphin(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.05);
  const n = netOf(c), ud = rig.root.userData as Record<string, any>, P = rig.parts;
  const z = zoneOf(c);
  const y = rideY(rig, c, dt, waterY(z, c.x, c.z, 2.0), 2.2);
  const f = fxPoll(rig, c);
  if (f?.key === 'rush') { playAt('echo_shriek', c, 0.8, 22); playAt('whoosh', c, 0.5, 12); }
  else if (f?.key === 'chomp') { playAt('bh_chew', c, 0.8, 12); playAt('gore_wet_hit', c, 0.5, 10); if (live()) cloud(c.x, y, c.z, 10, 0x8a1a22, 0.5, 1.4); }
  else if (f?.key === 'click') playAt('echo_click', c, 0.6, 24, 0.9 + Math.random() * 0.3);
  // the stroke: the whole body flexes up and down, the flukes driving
  const sp = Math.min(1.4, c.speed / 3);
  ud.ph = (ud.ph ?? 0) + dt * (2.2 + sp * 4.5);
  const a = 0.12 + sp * 0.25;
  P.dtorso.rotation.x = Math.sin(ud.ph) * a * 0.18;
  P.dhead.rotation.x = Math.sin(ud.ph + 0.6) * a * 0.15;
  P.dt1.rotation.x = Math.sin(ud.ph - 0.9) * a * 0.9;
  P.dt2.rotation.x = Math.sin(ud.ph - 1.8) * a * 1.3;
  P.dfl.rotation.x = Math.sin(ud.ph - 2.6) * a * 1.6;
  // turning: the tail swings to the outside of the turn, the body banks into it
  const yaw = c.facing;
  const turn = ud.lf === undefined ? 0 : Math.max(-3, Math.min(3, angDiff(ud.lf, yaw) / Math.max(dt, 1e-3)));
  ud.lf = yaw;
  ud.tn = (ud.tn ?? 0) + (turn - (ud.tn ?? 0)) * damp(4, dt);
  P.dt1.rotation.y = ud.tn * 0.12; P.dt2.rotation.y = ud.tn * 0.16;
  rig.body.rotation.z = c.dead ? Math.PI * 0.9 : ud.tn * 0.18;
  // climbing and diving
  const vy = ud.py === undefined ? 0 : (y - ud.py) / Math.max(dt, 1e-3);
  ud.py = y;
  ud.pt = (ud.pt ?? 0) + (Math.max(-0.6, Math.min(0.6, -vy * 0.35)) - (ud.pt ?? 0)) * damp(3, dt);
  rig.body.rotation.x = ud.pt;
  for (const s of ['L', 'R']) P['dfl' + s].rotation.z = Math.sin(t * 1.3 + (s === 'L' ? 0 : 1)) * 0.15;
  // the grin: open on the rush, chewing when it feeds, a slow working of the jaw otherwise
  const want = c.attackPhase > 0 ? 1 : n.op ? 0.75 : 0.06 + Math.max(0, Math.sin(t * 0.7)) * 0.08;
  ud.jaw = (ud.jaw ?? 0) + (want - (ud.jaw ?? 0)) * damp(want > (ud.jaw ?? 0) ? 14 : 5, dt);
  P.djaw.rotation.x = ud.jaw * 0.85 + (n.ch ? Math.max(0, Math.sin(t * 9)) * 0.4 : 0);
  if (c.dead) { rig.root.position.y = y - Math.min(2.5, (ud.dt = (ud.dt ?? 0) + dt) * 0.25); return; }
  if (!live()) return;
  if (rng.chance(dt * 0.3)) bubble(c.x, y + 0.3, c.z, 2, 0.2);
  const p = localIn(c);
  if (p && c.visibleToLocal) {
    const d = dist(p, c);
    if (d < 12) thinkOnce(p, 'dp_dolphin', ['It is grinning at me. Those are people teeth.', 'It keeps itself just out of the light. It is waiting for me to turn round.', 'Something has been eating it. It has been eating something back.'][Math.floor(t * 0.13) % 3], 70);
  }
}
type DMd = 'patrol' | 'stalk' | 'rush' | 'break' | 'feed' | 'flee';
function thinkDolphin(c: Creature, dt: number): boolean {
  const z = zoneOf(c); if (!z) return true;
  const m = c.mem, n = net(c), cs = CS(), now = G.time;
  const ev = pulse(c);
  const md = (m.md ?? 'patrol') as DMd;
  const go = (x: number, zz: number, sp: number, stop = 0.8) => cs.moveTo(c, z, x, zz, sp, dt, stop);
  const set = (s: DMd) => { m.md = s; m.mdT = now; };
  if (now > (m.clickT ?? 0)) { m.clickT = now + rng.float(3, 7); fx(c, 'click'); }
  n.op = 0; n.ch = 0;
  // badly hurt: back to the larder to lick its wounds
  if (c.hp < c.sp.hp * 0.35 && md !== 'flee' && now > (m.fledT ?? -1e9)) { set('flee'); m.fledT = now + 40; }
  if (ev.hurt > 0 && md === 'rush') set('break');
  const tgt = nearestP(c, 26);
  if (md === 'flee') {
    const L = (z.meta as any)?.deep?.larder as [number, number] | undefined;
    const hx = L ? L[0] + 0.5 : c.home.x, hz = L ? L[1] + 0.5 : c.home.z;
    go(hx, hz, c.sp.run, 1.5);
    n.yy = waterY(z, c.x, c.z, 1.2);
    c.hp = Math.min(c.sp.hp, c.hp + dt * 0.6);
    if (now - m.mdT > 14) set('patrol');
    return true;
  }
  if (tgt) {
    const p = tgt.p, d = tgt.d;
    c.targetId = p.id;
    const toC = angTo(p, c.x, c.z);
    // it sees what you are looking at: a lamp on it, or your back turned to it
    const facingIt = Math.abs(angDiff(p.facing, toC));
    const lit = !!p.flashlightOn && facingIt < 0.5 && d < 10;
    const behind = facingIt > 2.0;
    const air = (p as any).diveAir as number | undefined;
    const weak = (air !== undefined && air < 0.35) || p.body.health < 40;
    if (md !== 'rush' && md !== 'break') set(md === 'stalk' ? 'stalk' : 'stalk');
    if (m.md === 'stalk') {
      c.setState('stalk');
      // circle out of the light, working round to the unit's back
      const want = p.facing + Math.PI + Math.sin(now * 0.3) * 0.9;
      const R = lit ? 10 : 7;
      const ox = p.x + Math.cos(want) * R, oz = p.z + Math.sin(want) * R;
      go(ox, oz, lit ? c.sp.run * 0.8 : c.sp.walk * 1.6, 1);
      n.yy = bodyY(p) + Math.sin(now * 0.5) * 0.8 - 0.4;
      if ((behind || weak) && !lit && d < 11 && now > (m.cool ?? 0)) { set('rush'); fx(c, 'rush'); ruleShown(c); }
    } else if (m.md === 'rush') {
      c.setState('chase');
      n.op = 1;
      n.yy = bodyY(p);
      go(p.x, p.z, c.sp.run, 0.3);
      if (d < c.sp.attack!.range + 0.3 && c.attackT <= 0) { c.targetFacing = angTo(c, p.x, p.z); attack(c, p); m.cool = now + rng.float(5, 9); set('break'); }
      else if ((lit && d > 2.5) || now - m.mdT > 4.5) { m.cool = now + rng.float(2, 4); set('break'); }
    } else if (m.md === 'break') {
      // bite and away: out past the light, then round again
      const a = toC + (m.side ?? (m.side = rng.chance(0.5) ? 0.8 : -0.8));
      go(p.x + Math.cos(a) * 12, p.z + Math.sin(a) * 12, c.sp.run, 1);
      n.yy = bodyY(p) + 1.2;
      if (now - m.mdT > 2.6) { m.side = undefined; set('stalk'); }
    }
    return true;
  }
  // nobody to hunt: it eats. Fish, then anything dead (its own kind too), then the larder
  const food = [...cs.creatures.values()].filter((o) => o !== c && o.zoneKey === c.zoneKey && (o.sp.key === 'dp_fish_school' || (o.dead && !o.mem.eaten)) && dist(o, c) < 18).sort((a, b) => dist(a, c) - dist(b, c))[0];
  if (food) {
    set('feed');
    c.setState('chase');
    n.op = 1;
    n.yy = food.dead ? waterY(z, food.x, food.z, 0.6) : (netOf(food).yy ?? waterY(z, food.x, food.z, 1.6));
    if (dist(food, c) < 1.6) {
      n.ch = 1;
      if (now > (m.biteT ?? 0)) {
        m.biteT = now + 1.3; fx(c, 'chomp');
        if (food.dead) { food.mem.bites = (food.mem.bites ?? 0) + 1; if (food.mem.bites > 5) food.mem.eaten = 1; c.hp = Math.min(c.sp.hp, c.hp + 6); }
        else cs.damage(c.id, food.id, 14, c.x, c.z, 0.3, 'bite');
      }
      c.speed = 0;
    } else go(food.x, food.z, c.sp.walk * 1.8, 1.2);
    return true;
  }
  set('patrol');
  c.setState('wander');
  m.mdT2 = (m.mdT2 ?? 0) + dt;
  if (!m.goal || m.mdT2 > (m.wT ?? 8)) { m.goal = waterSpot(z, c.home.x, c.home.z, 22); m.wT = rng.float(6, 12); m.mdT2 = 0; m.h = rng.float(1.2, 4); }
  if (m.goal && go(m.goal.x, m.goal.z, c.sp.walk, 1)) m.goal = null;
  n.yy = waterY(z, c.x, c.z, m.h ?? 2);
  return true;
}
const DOLPHIN = def({
  key: 'dp_dolphin', name: 'The Dolphin', code: 'DL-33 // FAUNA, DELPHINID (CANNIBAL, TACTICAL)', temperament: 'stalker', threat: 4,
  rule: { name: 'KEEP IT IN YOUR LAMP', text: 'It counts you. It circles out of your light and comes in when your back is turned or your air is low, bites once and breaks away to circle again. Keep turning to face it with a lamp on it and it veers off. Badly hurt, it goes back to its larder. It eats fish and the dead, its own kind included.', tell: 'Clicking in the dark water, and a grin full of human teeth at the edge of the lamp.' },
  hp: 120, walk: 2.4, run: 7.2, turn: 4.5, radius: 0.6, height: 0.8, sight: 18, fov: 2.6, hearing: 2.2, vibration: true,
  attack: { dmg: [12, 20], range: 1.4, cooldown: 2.2, kinds: ['bite', 'laceration'], corrupt: 0.01, knock: 0.9 },
  zones: ['deep'], weight: 0, maxPerZone: 1, diet: 'meat',
  flags: { swimmer: true },
  meat: [['dolphin_tooth', 4]],
  sounds: { idle: 'echo_click', alert: 'doe_click', attack: 'bh_chew', hurt: 'echo_shriek', death: 'hollow_moan' },
  scan: { cls: 'Fauna / delphinid (mutant)', notes: ['A three-metre dolphin scarred by the bites of its own kind.', 'Human teeth, human eyes.', 'Circles out of the light; attacks from behind or when you are low on air.', 'A lamp in its face drives it off.'] },
  gore: { blood: 'red', flesh: 0xc04048, gib: false, sever: ['dfl', 'dflL', 'dflR'], head: 'dhead' },
  disposition: { mood: 'predator', self: true },
  build: buildDolphin, animate: animateDolphin, think: thinkDolphin,
});

// =====================================================================================
// THE ANGLER (and her males)
// =====================================================================================
/** where the males hang on her: [x, y, z] on the skin and a size; the outward normal is worked out from it */
const MALES: [number, number, number, number, number][] = [[0.95, -0.15, -0.3, 1, 0], [-0.9, 0.2, -0.7, 0.9, 1], [0.45, -1.02, 0.1, 1.1, 0], [-0.5, -0.95, -0.45, 0.8, 1], [0.6, 0.6, -1.05, 0.85, 0]];
function maleGeo(sac: boolean) {
  return (ob: OB) => {
    const S = PG.reg('MSKIN'), Sm = PG.reg('SEAM'), Fn = PG.reg('AFIN'), E = PG.reg('AEYE'), T = PG.reg('ATOOTH');
    // fused at the mouth (z 0, against her skin), its body out along +z
    ob.blob([0, 0, 0.02], [0.13, 0.11, 0.06], 9, 5, Sm, {});
    if (sac) {
      ob.blob([0, 0, 0.2], [0.11, 0.1, 0.16], 9, 6, S, {});
      ob.strip([[0, 0.02, 0.32], [0, -0.02, 0.32]], [[0, 0.1, 0.42], [0, -0.09, 0.41]], Fn, { double: true });
      return;
    }
    const zs = [0.02, 0.12, 0.24, 0.36, 0.44], rx = [0.09, 0.1, 0.08, 0.05, 0.025], up = [0.08, 0.1, 0.085, 0.05, 0.02], dn = [0.07, 0.09, 0.07, 0.04, 0.02];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0, rx[i], up[i], dn[i], 11, 2), v: i / 4 })), S, { end: 'pole' });
    for (const sx of [-1, 1]) { ob.blob([sx * 0.075, 0.05, 0.1], [0.018, 0.018, 0.018], 6, 4, E, {}); ob.strip([[sx * 0.08, -0.02, 0.16], [sx * 0.08, -0.04, 0.12]], [[sx * 0.18, -0.06, 0.2], [sx * 0.16, -0.08, 0.14]], Fn, { double: true }); }
    ob.strip([[0, 0.02, 0.44], [0, -0.02, 0.44]], [[0, 0.12, 0.56], [0, -0.11, 0.55]], Fn, { double: true });
    // its own little teeth still showing in the seam
    for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.2; ob.cone([Math.sin(a) * 0.08, Math.cos(a) * 0.05, 0.04], [0, 0, -1], 0.008, 0.03, 3, T, {}); }
  };
}
function buildAngler(): Rig {
  const rig = newRig(1.6);
  const S = PG.reg('ASKIN'), Bl = PG.reg('ABELLY'), T = PG.reg('ATOOTH'), E = PG.reg('AEYE'), Mo = PG.reg('AMOUTH'), Fn = PG.reg('AFIN'), Es = PG.reg('ESCA'), Il = PG.reg('ILLI'), Ph = PG.reg('PHOTO');
  const warts = (th: number) => 0.035 * Math.sin(th * 7) * Math.sin(th * 3 + 2) + 0.02 * Math.sin(th * 13);
  const body = bpart(rig, 'abody', rig.body, [0, 0, 0], PG, 'abody', (ob) => {
    // a great globe of a body, the upper jaw its leading edge
    const zs = [1.25, 1.05, 0.7, 0.25, -0.25, -0.75, -1.2, -1.55], rx = [0.55, 0.85, 1.02, 1.08, 1.02, 0.85, 0.55, 0.34], up = [0.28, 0.72, 0.98, 1.06, 1.0, 0.82, 0.55, 0.36], dn = [0.06, 0.4, 0.8, 1.08, 1.12, 0.92, 0.6, 0.36];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0.1, rx[i], up[i], dn[i], 19, 2, warts), v: 1 - i / 7 })), S, { start: 'flat' });
    // the open front is the gullet
    ob.blob([0, -0.05, 1.0], [0.62, 0.42, 0.28], 12, 6, Mo, {});
    // the belly paler
    ob.blob([0, -0.72, -0.1], [0.82, 0.42, 1.0], 12, 6, Bl, {});
    // tiny milky eyes, high and far back from the mouth
    for (const sx of [-1, 1]) ob.blob([sx * 0.66, 0.66, 0.78], [0.055, 0.055, 0.055], 8, 6, E, { emis: 0.2 });
    // photophores: dim blue lights in rows down the flanks
    for (let i = 0; i < 22; i++) {
      const a = (hsh(i, 41) - 0.5) * 2.4, z = 0.9 - (i / 21) * 1.9, sx = i % 2 ? 1 : -1;
      ob.blob([sx * Math.cos(a) * 1.05 * (1 - Math.abs(z) * 0.12), Math.sin(a) * 0.9, z], [0.03, 0.03, 0.03], 5, 3, Ph, { emis: 1.1 });
    }
    // the upper teeth: glassy needles hanging from the rim, the long ones outside
    for (let i = 0; i < 24; i++) {
      const a = (i / 23 - 0.5) * 2.6, L = 0.12 + (i % 4 === 0 ? 0.24 : hsh(i, 43) * 0.12);
      ob.cone([Math.sin(a) * 0.62, 0.22, 1.02 + Math.cos(a) * 0.22], [Math.sin(a) * 0.1, -1, 0.18], 0.022 + L * 0.06, L, 4, T, {});
    }
    // dorsal spines and a ragged crest
    for (let i = 0; i < 6; i++) { const z = 0.2 - i * 0.28; ob.cone([0, 1.08 - i * 0.05, z], [0, 1, -0.4], 0.035, 0.3 - i * 0.02, 4, Fn, {}); }
    ob.strip([[0, 1.1, 0.1], [0, 1.02, -0.6], [0, 0.85, -1.2]], [[0, 1.32, -0.1], [0, 1.22, -0.8], [0, 0.98, -1.35]], Fn, { double: true });
  });
  const jaw = bpart(rig, 'ajaw', body, [0, -0.35, 0.3], PG, 'ajaw', (ob) => {
    // the lower jaw juts well past the upper, a scoop of bone and velvet
    const zs = [0, 0.4, 0.85, 1.2, 1.38], rx = [0.98, 0.95, 0.85, 0.66, 0.42], dn = [0.7, 0.62, 0.45, 0.26, 0.12];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0, rx[i], 0.08, dn[i], 15, 2, warts), v: 1 - i / 4 })), S, { end: 'flat' });
    ob.blob([0, 0.06, 0.7], [0.72, 0.1, 0.6], 11, 4, Mo, {});
    for (let i = 0; i < 28; i++) {
      const a = (i / 27 - 0.5) * 2.9, L = 0.14 + (i % 3 === 0 ? 0.3 : hsh(i, 45) * 0.14);
      ob.cone([Math.sin(a) * 0.68, 0.06, 0.75 + Math.cos(a) * 0.6], [-Math.sin(a) * 0.15, 1, 0.12 - Math.cos(a) * 0.2], 0.024 + L * 0.06, L, 4, T, {});
    }
  });
  void jaw;
  // the rod: two segments arching forward from the brow, the lure at the end
  const ill1 = bpart(rig, 'aill1', body, [0, 1.0, 0.65], PG, 'aill1', (ob) => { ob.tube([[0, 0, 0], [0, 0.4, 0.2], [0, 0.65, 0.55]], [0.045, 0.035, 0.028], 7, Il, { start: 'pole' }); });
  const ill2 = bpart(rig, 'aill2', ill1, [0, 0.65, 0.55], PG, 'aill2', (ob) => { ob.tube([[0, 0, 0], [0, 0.05, 0.4], [0, -0.15, 0.75]], [0.028, 0.022, 0.018], 6, Il, { end: 'pole' }); });
  bpart(rig, 'aesca', ill2, [0, -0.2, 0.8], PG, 'aesca', (ob) => {
    ob.blob([0, 0, 0], [0.12, 0.14, 0.12], 10, 8, Es, { emis: 2.2 });
    ob.blob([0, 0.12, 0], [0.05, 0.05, 0.05], 6, 4, Il, {});
    // filaments trailing off the bulb
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ob.tube([[Math.cos(a) * 0.08, -0.08, Math.sin(a) * 0.08], [Math.cos(a) * 0.14, -0.28, Math.sin(a) * 0.14], [Math.cos(a + 0.4) * 0.12, -0.45, Math.sin(a + 0.4) * 0.12]], [0.008, 0.006, 0.003], 4, Es, { end: 'pole', emis: 1.2 }); }
  });
  // fins: ragged pectorals, the tail
  for (const sx of [-1, 1]) bpart(rig, sx > 0 ? 'apecL' : 'apecR', body, [sx * 0.95, -0.35, -0.2], PG, 'apec', (ob) => {
    ob.strip([[0, 0.15, 0.1], [0, 0, -0.1], [0, -0.15, -0.3]], [[0.55, 0.1, -0.15], [0.62, -0.12, -0.45], [0.4, -0.3, -0.62]], Fn, { double: true });
  });
  rig.parts.apecR.scale.x = -1;
  bpart(rig, 'atail', body, [0, 0.1, -1.5], PG, 'atail', (ob) => {
    const zs = [0.05, -0.35, -0.7], rx = [0.34, 0.22, 0.12], up = [0.36, 0.28, 0.18];
    ob.loft(zs.map((z, i) => ({ pts: bodyRing(z, 0, rx[i], up[i], up[i] * 0.9, 13, 2, warts), v: 1 - i / 2 })), S, {});
    ob.strip([[0, 0.18, -0.68], [0, -0.16, -0.68]], [[0, 0.75, -1.35], [0, -0.7, -1.3]], Fn, { double: true });
  });
  // the males, fused on
  MALES.forEach(([x, y, z, s, sac], i) => {
    const g = bpart(rig, 'm' + i, body, [x, y, z], PG, sac ? 'male_sac' : 'male', maleGeo(!!sac));
    const nx = x, ny = y * 0.9, nz = z * 0.35, L = Math.hypot(nx, ny, nz) || 1;
    g.rotation.set(-Math.asin(ny / L), Math.atan2(nx, nz), 0, 'YXZ');
    g.scale.setScalar(s);
  });
  rig.eyes = [];
  return rig;
}
const _w = new THREE.Vector3();
function animateAngler(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.02);
  const n = netOf(c), ud = rig.root.userData as Record<string, any>, P = rig.parts;
  const z = zoneOf(c);
  const y = rideY(rig, c, dt, waterY(z, c.x, c.z, 1.7), 1.8);
  const f = fxPoll(rig, c);
  if (f?.key === 'lunge') { playAt('dread_swell', c, 1, 30); playAt('whoosh', c, 0.8, 16); }
  else if (f?.key === 'gulp') { playAt('bh_gulp', c, 1, 24); playAt('bone_crunch', c, 0.6, 16); if (live()) cloud(c.x, y, c.z, 16, 0x7a1018, 1, 1.6); }
  else if (f?.key === 'tear') { playAt('gore_squelch', c, 1, 20); playAt('hollow_moan', c, 0.8, 26); if (live()) cloud(c.x, y, c.z, 18, 0x6a1a1a, 1.4, 1.5); }
  else if (f?.key === 'groan') playAt('leviathan_rumble', c, 0.7, 30);
  // the jaw: barely open while she lures, flung wide on the lunge, snapped shut
  const want = c.attackPhase > 0 ? 1 : n.gp ?? 0.08;
  ud.gp = (ud.gp ?? 0) + (want - (ud.gp ?? 0)) * damp(want > (ud.gp ?? 0) ? 16 : 4, dt);
  P.ajaw.rotation.x = 0.05 + ud.gp * 0.95;
  // breathing: the whole globe swells and the gill slits pump
  const br = Math.sin(t * 0.8) * 0.025;
  P.abody.scale.set(1 + br, 1 + br * 0.6, 1);
  // the rod: a slow dance while she lures, drawn back on the lunge
  const lunging = n.md === 'lunge';
  ud.rb = (ud.rb ?? 0) + ((lunging ? -0.6 : 0) - (ud.rb ?? 0)) * damp(5, dt);
  P.aill1.rotation.set(Math.sin(t * 0.9) * 0.12 + ud.rb, Math.sin(t * 0.55) * 0.18, 0);
  P.aill2.rotation.set(Math.sin(t * 1.3 + 1) * 0.25, Math.sin(t * 0.8) * 0.2, 0);
  const pulseE = 0.92 + Math.sin(t * 2.3) * 0.08 + Math.sin(t * 7.1) * 0.03;
  P.aesca.scale.setScalar(c.dead ? 0.7 : pulseE);
  // fins and tail
  const sp = Math.min(1.5, c.speed / 3);
  for (const s of ['L', 'R']) P['apec' + s].rotation.set(0, Math.sin(t * 1.6 + (s === 'L' ? 0 : 1.4)) * (0.2 + sp * 0.3), 0);
  ud.tph = (ud.tph ?? 0) + dt * (1.2 + sp * 4);
  P.atail.rotation.y = Math.sin(ud.tph) * (0.15 + sp * 0.3);
  // the males twitch; the ones torn free are gone, a raw wound where they were
  const rel = n.rel | 0;
  for (let i = 0; i < MALES.length; i++) {
    const g = P['m' + i]; if (!g) continue;
    g.visible = !(rel & (1 << i));
    g.rotation.z = Math.sin(t * (4 + i) + i * 2) * 0.12 * (1 + (n.md === 'lunge' ? 2 : 0));
  }
  if (c.dead) { P.ajaw.rotation.x = 0.7; rig.body.rotation.z = Math.min(2.6, (ud.dd = (ud.dd ?? 0) + dt * 0.4)); return; }
  if (!live()) return;
  // the lure lights the water round it
  P.aesca.getWorldPosition(_w);
  (G as any).pointLight?.(_w.x, _w.y, _w.z, 0x9ff6ff, 2.4 * pulseE * (n.dim ? 0.6 : 1), 9);
  if (rng.chance(dt * 0.4)) bubble(_w.x, _w.y, _w.z, 1, 0.1);
  // the lunge sucks the water, and you, into the mouth
  const p = localIn(c);
  if (!p || p.body.dead) return;
  const d = dist(p, c);
  if (lunging && d < 5 && d > 0.8) {
    const k = Math.min(1, dt * 2.2 * (1 - d / 5) * 2);
    p.x += (c.x - p.x) * k * 0.5; p.z += (c.z - p.z) * k * 0.5;
    thinkOnce(p, 'dp_suck', 'The water is going into it. I am going into it.', 25);
  }
  if (c.visibleToLocal && d < 16) thinkOnce(p, 'dp_angler', d < 8 ? 'The light is on a stalk. Under it, teeth, all the way round.' : 'A light down there in the dark. Just one, bobbing. Do not go to the light.', 70);
}
type AMd = 'lure' | 'lunge' | 'recover' | 'return';
function thinkAngler(c: Creature, dt: number): boolean {
  const z = zoneOf(c); if (!z) return true;
  const m = c.mem, n = net(c), cs = CS(), now = G.time;
  const ev = pulse(c);
  const ar = ((z.meta as any)?.deep?.arena as [number, number, number] | undefined) ?? [c.home.x, c.home.z, 12];
  const hx = ar[0] + 0.5, hz = ar[1] + 0.5;
  const set = (s: AMd) => { m.md = s; n.md = s; m.mdT = now; };
  if (!m.md) set('lure');
  // hurt: the males tear free and come for you (two at half, the rest at a quarter)
  const frac = c.hp / c.sp.hp;
  const want = frac < 0.3 ? 5 : frac < 0.6 ? 2 : 0;
  let rel = n.rel | 0, freed = 0;
  for (let i = 0; i < MALES.length; i++) if (rel & (1 << i)) freed++;
  if (freed < want) {
    for (let i = 0; i < MALES.length && freed < want; i++) {
      if (rel & (1 << i)) continue;
      rel |= 1 << i; freed++;
      const [x, , zz] = MALES[i], a = c.facing;
      const wx = c.x + Math.cos(a) * zz - Math.sin(a) * x, wz = c.z + Math.sin(a) * zz + Math.cos(a) * x;
      const mm = cs.spawn('dp_angler_male', c.zoneKey, wx, wz);
      if (mm) { mm.mem.noCap = 1; net(mm).yy = netOf(c).yy; }
    }
    n.rel = rel; fx(c, 'tear');
  }
  n.dim = frac < 0.4 ? 1 : 0;
  const tgt = nearestP(c, 18);
  const md = m.md as AMd;
  if (md === 'lure') {
    c.setState('idle');
    if (dist({ x: hx, z: hz }, c) > 2) cs.moveTo(c, z, hx, hz, c.sp.walk, dt, 1.5); else c.speed = 0;
    n.gp = 0.08;
    n.yy = waterY(z, c.x, c.z, 1.7);
    if (tgt) {
      c.targetFacing = angTo(c, tgt.p.x, tgt.p.z);
      // drifting slowly round to face whatever is looking at the light
      const near = tgt.d < 7.5 || (ev.hurt > 0 && tgt.d < 11);
      if (near && now - m.mdT > 0.8) { set('lunge'); fx(c, 'lunge'); ruleShown(c); c.targetId = tgt.p.id; }
      else if (now > (m.grT ?? 0)) { m.grT = now + rng.float(6, 12); fx(c, 'groan'); }
    }
    return true;
  }
  if (md === 'lunge') {
    c.setState('chase');
    n.gp = 1;
    const p = tgt?.p;
    if (!p) { set('recover'); return true; }
    n.yy = bodyY(p) - 0.6;
    cs.moveTo(c, z, p.x, p.z, c.sp.run, dt, 0.4);
    if (tgt!.d < c.sp.attack!.range + 0.4 && c.attackT <= 0) { c.targetFacing = angTo(c, p.x, p.z); attack(c, p); fx(c, 'gulp'); set('recover'); }
    else if (now - m.mdT > 1.8) set('recover');
    return true;
  }
  if (md === 'recover') {
    // the jaw shut, slow and heavy for a few seconds: the time to hit her
    c.setState('idle');
    n.gp = 0.02;
    c.speed = 0; c.vx *= 0.9; c.vz *= 0.9;
    if (now - m.mdT > 3.2) set('return');
    return true;
  }
  // return to the middle of the bowl
  c.setState('wander');
  n.gp = 0.06;
  if (cs.moveTo(c, z, hx, hz, c.sp.walk * 1.4, dt, 1.5) || now - m.mdT > 8) set('lure');
  n.yy = waterY(z, c.x, c.z, 1.7);
  return true;
}
const ANGLER = def({
  key: 'dp_angler', name: 'The Angler', code: 'AG-34 // FAUNA, CERATIOID (GIANT FEMALE, PARASITIC MALES)', temperament: 'ambush', threat: 5,
  rule: { name: 'NOT TOWARDS THE LIGHT', text: 'She sits in the dark bowl with the lure dancing in front of her mouth and lunges at anything that comes within a few metres of the light, sucking it in. After a lunge her jaw stays shut and she is slow for a few seconds: that is when to hit her, or to swim past to the Outfall. Hurt her and the little males fused to her tear free and come at you.', tell: 'One cold blue light, bobbing, in the deepest part of the dark.' },
  hp: 460, walk: 0.9, run: 8.5, turn: 2.2, radius: 1.3, height: 2.2, sight: 16, fov: 2.4, hearing: 1.4, vibration: true,
  attack: { dmg: [26, 38], range: 2.0, cooldown: 2.6, kinds: ['bite', 'deep', 'laceration'], corrupt: 0.02, knock: 1.4 },
  zones: ['deep'], weight: 0, maxPerZone: 1, diet: 'meat',
  flags: { swimmer: true },
  meat: [],
  sounds: { idle: 'leviathan_rumble', alert: 'dread_swell', attack: 'bh_gulp', hurt: 'hollow_moan', death: 'lifeguard_sink' },
  scan: { cls: 'Fauna / anglerfish (giant female)', notes: ['Five metres of anglerfish. The jaw opens wider than the body.', 'The lure on her rod is the only light in the bowl.', 'She lunges at whatever comes near the light, then is slow for a moment.', 'Five dwarf males are fused to her. Hurt her and they tear free.'] },
  gore: { blood: 'dark', tint: 0x3a1018, flesh: 0x5a1a22, gib: false, sever: ['aill1', 'apecL', 'apecR'], head: 'ajaw' },
  disposition: { mood: 'territorial', self: true },
  build: buildAngler, animate: animateAngler, think: thinkAngler,
});

function buildMale(): Rig {
  const rig = newRig(0.3);
  const g = bpart(rig, 'mbody', rig.body, [0, 0, -0.25], PG, 'male', maleGeo(false));
  g.scale.setScalar(1.15);
  rig.eyes = [];
  return rig;
}
function animateMale(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.1);
  const z = zoneOf(c);
  rideY(rig, c, dt, waterY(z, c.x, c.z, 1.4), 4);
  const g = rig.parts.mbody;
  g.rotation.set(0, Math.sin(t * 12) * 0.25 * Math.min(1, c.speed), c.dead ? Math.PI : Math.sin(t * 7) * 0.1);
  if (c.dead || !live()) return;
  const p = localIn(c);
  if (p && dist(p, c) < 4) thinkOnce(p, 'dp_male', 'The little ones came off her. They want to grow into me instead.', 60);
}
function thinkMale(c: Creature, dt: number): boolean {
  const z = zoneOf(c); if (!z) return true;
  const n = net(c), cs = CS();
  const tgt = nearestP(c, 20);
  if (!tgt) { c.setState('wander'); n.yy = waterY(z, c.x, c.z, 1.4); return false; }
  c.targetId = tgt.p.id;
  n.yy = bodyY(tgt.p);
  if (tgt.d < c.sp.attack!.range + 0.2) { if (c.attackT <= 0) { c.targetFacing = angTo(c, tgt.p.x, tgt.p.z); attack(c, tgt.p); } c.speed = 0; return true; }
  c.setState('chase');
  cs.moveTo(c, z, tgt.p.x, tgt.p.z, c.sp.run, dt, 0.4);
  return true;
}
const MALE = def({
  key: 'dp_angler_male', name: 'Angler Male', code: 'AG-34m // FAUNA, CERATIOID (DWARF MALE)', temperament: 'hostile', threat: 1,
  rule: { name: 'IT BITES TO STAY', text: 'Torn off the Angler, a male swims straight at the nearest unit and bites to hold on. They are small and weak: one or two hits.', tell: 'A little grey anglerfish with a raw pink mouth.' },
  hp: 12, walk: 1.5, run: 4.4, turn: 9, radius: 0.22, height: 0.3, sight: 12, fov: 3, hearing: 1.4, vibration: true,
  attack: { dmg: [3, 6], range: 0.7, cooldown: 0.9, kinds: ['bite'], corrupt: 0.01, knock: 0.05 },
  zones: [], weight: 0, maxPerZone: 6, diet: 'meat',
  flags: { swimmer: true },
  sounds: { attack: 'swivel_bite', hurt: 'bh_squelch', death: 'gore_squelch' },
  scan: { cls: 'Fauna / anglerfish (dwarf male)', notes: ['A dwarf male torn off the Angler.', 'It bites and holds on.'] },
  gore: { blood: 'dark', tint: 0x3a1018, flesh: 0x7a6e66, gib: true },
  disposition: { mood: 'predator', self: true },
  build: buildMale, animate: animateMale, think: thinkMale,
});

// =====================================================================================
// the Angler and the Dolphin are always in the Deep (spawned when a unit arrives); the lure is her drop
// =====================================================================================
function ensureDeep(zk: string) {
  if (G.role === 'client' || !G.creatures || zk !== 'deep') return;
  const z = G.zones.get(zk) as Zone | undefined;
  const dm = (z?.meta as any)?.deep;
  if (!z || !dm) return;
  const all = [...CS().creatures.values()].filter((o) => o.zoneKey === zk);
  if (!z.meta.dp_anglerDead && !all.some((o) => o.sp.key === 'dp_angler')) {
    const c = CS().spawn('dp_angler', zk, dm.arena[0] + 0.5, dm.arena[1] + 0.5);
    if (c) { c.facing = c.targetFacing = Math.PI; c.mem.persistent = true; c.mem.noCap = 1; }
  }
  if (!z.meta.dp_dolphinDead && !all.some((o) => o.sp.key === 'dp_dolphin')) {
    const c = CS().spawn('dp_dolphin', zk, dm.larder[0] + 0.5, dm.larder[1] + 4.5);
    if (c) { c.mem.persistent = true; c.mem.noCap = 1; }
  }
}
bus.on('creatureKilled', (c: Creature) => {
  if (G.role === 'client' || !c?.sp) return;
  const z = G.getZone(c.zoneKey);
  if (c.sp.key === 'dp_angler') {
    z.meta.dp_anglerDead = 1;
    try { dropItem(z, createItem('angler_esca'), c.x, c.z, netOf(c).yy); } catch (e) { console.error('esca', e); }
    G.missions?.set?.('deep:angler');
  } else if (c.sp.key === 'dp_dolphin') z.meta.dp_dolphinDead = 1;
});
let sys = false;
bus.on('enterZone', (z: Zone) => {
  try { if (z?.key) ensureDeep(z.key); } catch (e) { console.error('deep', e); }
  const g: any = G;
  if (sys || !g?.addSystem) return;
  sys = true;
  let acc = 0;
  g.addSystem({ name: 'deepInhabitants', update: (dt: number) => { acc += dt; if (acc < 5) return; acc = 0; for (const p of G.players.values()) if (p.zoneKey === 'deep') { ensureDeep('deep'); break; } } });
});

// =====================================================================================
// galleries
// =====================================================================================
MOLD.animateGallery = (rig: Rig, t: number) => {
  rig.root.position.y = 0;
  for (let i = 0; i < CHIMS.length; i++) { const ch = rig.parts['ch' + i]; if (ch) { const k = Math.max(0, Math.sin(t * 1.4)) ** 6; ch.scale.set(1 - k * 0.2, 1 + k * 0.1, 1 - k * 0.2); } }
};
FISH.animateGallery = (rig: Rig, t: number) => {
  rig.root.position.y = 1;
  for (let i = 0; i < FISH_N; i++) { const g = rig.parts['f' + i]; const R = 0.35 + hsh(i, 1) * 0.8, a = t * (0.7 + hsh(i, 2) * 0.6) + hsh(i, 3) * TAU; g.position.set(Math.cos(a) * R, (hsh(i, 4) - 0.5) * 0.7, Math.sin(a) * R * 0.75); g.rotation.y = a + Math.PI; g.rotation.z = 0; swimPose(rig, i, t * 8 + i, 1); }
};
DOLPHIN.animateGallery = (rig: Rig, t: number) => {
  rig.root.position.y = 1.2;
  const P = rig.parts, ph = t * 4;
  P.dt1.rotation.x = Math.sin(ph - 0.9) * 0.3; P.dt2.rotation.x = Math.sin(ph - 1.8) * 0.4; P.dfl.rotation.x = Math.sin(ph - 2.6) * 0.5;
  P.djaw.rotation.x = 0.3 + Math.max(0, Math.sin(t * 0.9)) * 0.5;
};
ANGLER.animateGallery = (rig: Rig, t: number) => {
  rig.root.position.y = 1.6;
  const P = rig.parts;
  P.ajaw.rotation.x = 0.1 + Math.max(0, Math.sin(t * 0.6)) * 0.8;
  P.aill1.rotation.x = Math.sin(t * 0.9) * 0.12; P.aill2.rotation.x = Math.sin(t * 1.3 + 1) * 0.25;
  P.atail.rotation.y = Math.sin(t * 1.4) * 0.2;
  for (let i = 0; i < MALES.length; i++) rig.parts['m' + i].rotation.z = Math.sin(t * (4 + i) + i * 2) * 0.12;
};
MALE.animateGallery = (rig: Rig, t: number) => { rig.root.position.y = 0.8; rig.parts.mbody.rotation.y = Math.sin(t * 12) * 0.25; };
void clamp01;
