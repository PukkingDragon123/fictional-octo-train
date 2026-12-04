import * as THREE from 'three';
import { def, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas, type AtlasRect } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { worldMaterial } from '../../gfx/materials';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { ph, mixHex, type PixelCanvas } from '../../gfx/pixel';
import type { Creature } from '../creature';
import { CS, stop, faceTo, creatureMenu } from '../behaviors_a';
import { net, netOf, playAt } from '../behaviors_b';
import { clamp01 } from '../kit/humanoids';

// =====================================================================================
// THE MANAGER — the Halcyon's manager, and the Halcyon. Not a person any more and not
// built like one: her own body, her own bones (no HumanRig anywhere in her). A grandmother
// the size of the building itself: sixteen metres of her, nine times a unit (fitted
// and hunched under the ceilings in the eye view), wider than the corridor she comes up in. Grey hair set in pink and blue curlers under a
// brown hairnet, a quilted floral housecoat straining over a belly that hangs down over
// her apron strings, a lace collar and a cameo, pearl clip-on earrings, fuzzy slippers
// nobody has ever seen. Sallow skin gone to pimples. The face is not a face any more: smooth
// yellowed wax, no brows, no ears; for a nose a fleshy mound with three big deep holes in a
// triangle, coarse hairs bristling out of them, and in each, wedged in the dark, a little pale
// jointed mannequin that turns its blank face up to you; two real wet eyes, veined and glossy, the lids
// drawn right back off them, that never blink, look in little jumps and never quite at you
// (the right one has come out and hangs on its optic nerve, swinging, still looking); and
// a maw from jowl to jowl, the jaw hanging open, two crooked rows of too many real teeth in
// wet gums, a coated tongue, spit strung between them. Three
// arms: the third has pushed out between her breasts, through a fold of the housecoat, and
// holds the house rules. Under a ceiling she stoops, her head pressed up under it.
// She does not walk. She grows out of the hotel: out of the carpet, out of the wallpaper
// (hands first, gripping the plaster, and leans out over the corridor), out of a bed or a
// sofa, out of the air itself, and goes back into it. Nothing tears: the room round her
// warps and melts like warm wax while she comes through (a dark liquid pool on the surface,
// the walls and floor near her bending, sagging and dripping, the picture round her
// rippling and running down), and sets again after. She
// checks a unit in (a room, a brass key, the rules on her card) and keeps the rules
// (src/game/hotelHouse.ts). Break one and she comes to warn you. Break two and she eats
// you, alive, lifted up to a jaw that drops to her chest.
//   the rig      groups only (rigid parts, no skinning): pelvis > spine > chest > neck >
//                head > jaw; two arms off the shoulders and the third out of the bosom,
//                each shoulder > elbow > wrist > fingers; two eye groups (one on a
//                three-link cord). Every arm is posed by a two-bone reach (ik) at a target
//                in the world: hands on the belly, gripping the wall she comes through, the
//                card held out at the unit's eye, the key at its chest, three hands round it.
//   the body     lofted surfaces (smooth normals, baked crease shade) on her own pixel
//                textures: quilted floral nylon, gingham apron, lace, curled grey hair,
//                hairnet, plastic rollers, pimpled skin, a waxy face, dentures.
//   coming through  her material clips at the surface she comes through (a plane per rig);
//                a liquid pool lies on it, and she drives the renderer's local warp
//                (PixelRenderer.setWarp: materials uWarpAt/uWarpK bend the world's vertices
//                near her, the composite's uWarpSS ripples and drips the picture round her;
//                her own material is exempt: NO_WARP, and BIG_BODY rolls off near lights)
// API (src/game/hotelHouse.ts):
//   manifest(zk, x, z, facing, via, o) -> Creature   via 'floor' | 'wall' | 'furn' | 'air'
//   setMode(c, md, dur?) / sink(c, dur?) / managerIn(zk) / mouthOf(c) (where the eat ends)
// POSTER / VIDEO: buildManager() -> MgrRig, poseManager(rig, drive)
// =====================================================================================

/** her scale over the model (built about 6.3 m to the top of the curlers): 7.2 m of her */
export const MGR_SCALE = 2.6;

// ------------------------------------------------------------------ the textures
const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** tileable value noise on a W x H canvas, cells of c pixels */
function vn(x: number, y: number, c: number, W: number, H: number, s: number) {
  const gx = x / c, gy = y / c, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
  const nx = Math.max(1, Math.round(W / c)), ny = Math.max(1, Math.round(H / c));
  const h = (i: number, j: number) => ph(wrap(i, nx), wrap(j, ny), s);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
}
const wset = (pc: PixelCanvas, x: number, y: number, c: number) => pc.set(wrap(Math.round(x), pc.w), wrap(Math.round(y), pc.h), c);
const wblend = (pc: PixelCanvas, x: number, y: number, c: number, t: number) => pc.blend(wrap(Math.round(x), pc.w), wrap(Math.round(y), pc.h), c, t);
/** a raised pimple or boil: inflamed rim, the yellow head, a highlight on its top left, a shadow under it */
function pimple(pc: PixelCanvas, cx: number, cy: number, r: number, ripe: boolean) {
  for (let dy = -Math.ceil(r * 2); dy <= Math.ceil(r * 2); dy++) for (let dx = -Math.ceil(r * 2); dx <= Math.ceil(r * 2); dx++) {
    const d = Math.hypot(dx, dy);
    if (d < r * 2) wblend(pc, cx + dx, cy + dy, 0xc2584e, 0.55 * (1 - d / (r * 2)));
  }
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
    const d = Math.hypot(dx, dy);
    if (d <= r) wset(pc, cx + dx, cy + dy, d < r * 0.55 && ripe ? 0xf2e290 : dy > 0 && dx > 0 ? 0x9a3a32 : 0xc4544c);
  }
  if (ripe) wset(pc, cx - 1, cy - 1, 0xfffbe0); else wset(pc, cx, cy - 1, 0xe88a7a);
}
addTextureModule(() => {
  const A = atlas();
  // her skin: sallow and waxy, a yellowed ivory gone grey in the folds, a blotchy flush, thin blue veins under the wax,
  // liver spots, pores and pimples (1.4 m a repeat)
  A.add('mg_skin', 64, 64, (pc) => {
    const R = [0x8a7a66, 0x9c8b74, 0xae9c84, 0xbeac92, 0xcbba9f, 0xd6c6ab, 0xe0d2b8];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const n = vn(x, y, 16, 64, 64, 8101) * 0.55 + vn(x, y, 4, 64, 64, 8102) * 0.3 + ph(x, y, 8103) * 0.15;
      let c = R[Math.max(0, Math.min(6, Math.floor(0.4 + n * 6.2)))];
      const f = vn(x, y, 32, 64, 64, 8104);
      if (f > 0.6) c = mixHex(c, 0xc8948a, Math.min(0.45, (f - 0.6) * 1.6));
      const g = vn(x, y, 16, 64, 64, 8105);
      if (g < 0.34) c = mixHex(c, 0x8e8090, (0.34 - g) * 1.1);
      if (ph(x, y, 8106) < 0.03) c = mixHex(c, 0x6a5a44, 0.35);
      if (ph(x, y, 8166) > 0.986) c = mixHex(c, 0xf4ecdc, 0.6);
      pc.set(x, y, c);
    }
    for (let i = 0; i < 6; i++) { const cx = ph(i, 1, 8107) * 64, cy = ph(i, 2, 8107) * 64, r = 1.5 + ph(i, 3, 8107) * 2.2; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.hypot(dx, dy * 1.2); if (d < r) wblend(pc, cx + dx, cy + dy, 0x8a6a46, 0.4 * (1 - d / (r + 0.5))); } }
    for (let i = 0; i < 9; i++) {
      let x = ph(i, 4, 8108) * 64, y = ph(i, 5, 8108) * 64, a = ph(i, 6, 8108) * 6.28;
      for (let s = 0; s < 16; s++) { wblend(pc, x, y, s % 3 ? 0x7c7a9e : 0x8a6a8a, 0.4); a += (ph(i, s, 8109) - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a); }
    }
    for (let i = 0; i < 18; i++) pimple(pc, ph(i, 7, 8110) * 64, ph(i, 8, 8110) * 64, 0.8 + ph(i, 9, 8110) * 1.2, ph(i, 10, 8110) < 0.5);
  }, 1.4, 1.4);
  // her face: wax. A held-still yellowed ivory, smooth, a sheen where the light sits on it, thread veins, a flush
  A.add('mg_face', 64, 64, (pc) => {
    const R = [0xb09c82, 0xbca88e, 0xc7b49a, 0xd1bfa5, 0xdacab0, 0xe3d5bd, 0xebdfc9];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const n = vn(x, y, 16, 64, 64, 8151) * 0.65 + vn(x, y, 5, 64, 64, 8152) * 0.25 + ph(x, y, 8153) * 0.1;
      let c = R[Math.max(0, Math.min(6, Math.floor(n * 7)))];
      const g = vn(x, y, 12, 64, 64, 8154);
      if (g < 0.3) c = mixHex(c, 0xb89088, (0.3 - g) * 1.2);
      if (g > 0.76) c = mixHex(c, 0xf4ead8, (g - 0.76) * 1.8);
      const v = vn(x, y, 8, 64, 64, 8156);
      if (Math.abs(v - 0.5) < 0.012) c = mixHex(c, 0x8a88a8, 0.35);
      pc.set(x, y, c);
    }
    for (let i = 0; i < 5; i++) pimple(pc, ph(i, 7, 8155) * 64, ph(i, 8, 8155) * 64, 0.7 + ph(i, 9, 8155) * 0.6, ph(i, 10, 8155) < 0.4);
  }, 1.4, 1.4);
  // the raw fold the third arm comes out of: inflamed, wet, pus at the creases
  A.add('mg_raw', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const n = vn(x, y, 8, 32, 32, 8121), m = vn(x, y, 4, 32, 32, 8122);
      pc.set(x, y, n < 0.3 ? 0x7a1e26 : n < 0.55 ? 0xa83a3e : m > 0.7 ? 0xe8a08a : 0xc85a54);
    }
    for (let i = 0; i < 10; i++) pimple(pc, ph(i, 1, 8123) * 32, ph(i, 2, 8123) * 32, 0.8 + ph(i, 3, 8123), true);
  }, 0.7, 0.7);
  // the housecoat: quilted floral nylon, a dusty rose, diamond quilting puffed between the stitching, rosebuds, old gravy
  A.add('mg_coat', 64, 64, (pc) => {
    const R = [0x8a4a66, 0xa25c7c, 0xb87092, 0xc884a2, 0xd898b2, 0xe6aec4, 0xf0c6d6];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const u = wrap(x + y, 16), v = wrap(x - y, 16);
      const du = Math.min(u, 16 - u), dv = Math.min(v, 16 - v), d = Math.min(du, dv);
      // the puff: brightest at the middle of a diamond, its upper left lit
      const lit = (8 - Math.abs(u - 6)) / 8 * 0.6 + (8 - Math.abs(v - 9)) / 8 * 0.4;
      let k = d < 0.8 ? 0 : d < 1.6 ? 1 : 2 + Math.round(lit * 3);
      const sheen = vn(x * 0.5 + y, y, 16, 64, 64, 8131);
      if (sheen > 0.72 && k >= 2) k++;
      let c = R[Math.max(0, Math.min(6, k))];
      if (d < 0.8 && (x + y) % 3 === 0) c = 0xf6dce6;       // the stitches along the seam
      if (ph(x, y, 8132) < 0.03) c = mixHex(c, 0x5a3048, 0.4); // pilling
      pc.set(x, y, c);
    }
    // a rosebud in every other diamond, a yellow bud in the rest
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const cx = i * 16 + 8 + (j % 2) * 8, cy = j * 16 + 8, rose = (i + j) % 2 === 0;
      const P = rose ? [0x9a2a44, 0xc8405e, 0xe46e86] : [0xb88a20, 0xe0b440, 0xf4d878];
      for (const [dx, dy, k] of [[0, 0, 0], [-1, 0, 1], [1, 0, 1], [0, -1, 2], [0, 1, 1], [-1, -1, 2], [1, 1, 0], [1, -1, 2], [-1, 1, 1]] as const) wset(pc, cx + dx, cy + dy, P[k]);
      wset(pc, cx - 2, cy + 1, 0x4e7a3e); wset(pc, cx - 3, cy + 2, 0x3a6030); wset(pc, cx + 2, cy + 2, 0x4e7a3e); wset(pc, cx + 3, cy + 1, 0x5e8a4a);
    }
    // gravy and tea, dried into the quilting
    for (let i = 0; i < 3; i++) { const cx = ph(i, 1, 8133) * 64, cy = ph(i, 2, 8133) * 64, r = 3 + ph(i, 3, 8133) * 4; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const dd = Math.hypot(dx, dy) + (vn(cx + dx, cy + dy, 4, 64, 64, 8134) - 0.5) * 2.5; if (dd < r) wblend(pc, cx + dx, cy + dy, dd > r - 1.2 ? 0x6a4430 : 0x8a6a48, dd > r - 1.2 ? 0.5 : 0.3); } }
  }, 1.9, 1.9);
  // the apron: cream cotton in a faded blue gingham, tea rings and a spatter that is not tea
  A.add('mg_apron', 64, 64, (pc) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const a = (x & 7) < 4 ? 1 : 0, b = (y & 7) < 4 ? 1 : 0, k = (a + b) / 2;
      let c = mixHex(0xf2ead4, 0x6a88b4, k * 0.62);
      const w = (x + y) % 2 ? 0.96 : 1.02, n = vn(x, y, 8, 64, 64, 8141);
      c = mixHex(c, w > 1 ? 0xffffff : 0xb8b0a0, 0.12 + (n < 0.3 ? 0.12 : 0));
      pc.set(x, y, c);
    }
    for (let i = 0; i < 3; i++) { const cx = ph(i, 1, 8142) * 64, cy = ph(i, 2, 8142) * 64, r = 4 + ph(i, 3, 8142) * 3; for (let t = 0; t < 40; t++) { const q = (t / 40) * 6.283; wblend(pc, cx + Math.cos(q) * r, cy + Math.sin(q) * r, 0x9a6a3a, 0.5); } }
    for (let i = 0; i < 18; i++) { const cx = 40 + ph(i, 4, 8143) * 20, cy = 10 + ph(i, 5, 8143) * 30, r = ph(i, 6, 8143) * 1.6; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.hypot(dx, dy) <= r) wset(pc, cx + dx, cy + dy, i % 3 ? 0x7a1a20 : 0x9a2a2a); }
  }, 1.6, 1.6);
  // lace: a cream ground, a lattice of little holes (dark through them), a scalloped run of picots
  A.add('mg_lace', 32, 16, (pc) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
      const hole = (x % 4 === 1 && y % 4 === 1) || (x % 4 === 3 && y % 4 === 3);
      const flower = Math.hypot(wrap(x, 8) - 4, y - 8) < 2.2;
      pc.set(x, y, hole && !flower ? 0x6a5a4a : flower ? (Math.hypot(wrap(x, 8) - 4, y - 8) < 1 ? 0xd8c8a8 : 0xfffaee) : (x + y) % 2 ? 0xf6eedc : 0xe8dcc4);
    }
  }, 0.8, 0.4);
  // grey hair in a tight set, a little yellowed, the shadows between the curls
  A.add('mg_hair', 32, 32, (pc) => {
    pc.fill(0x9a968c);
    for (let i = 0; i < 60; i++) {
      const cx = ph(i, 1, 8151) * 32, cy = ph(i, 2, 8151) * 32, r = 1.5 + ph(i, 3, 8151) * 1.6;
      for (let q = 0; q < 10; q++) { const a = -2.6 + q * 0.42; wset(pc, cx + Math.cos(a) * r, cy + Math.sin(a) * r, q < 4 ? 0xece8de : q < 7 ? 0xc8c4b8 : 0x7a766c); }
    }
    for (let i = 0; i < 20; i++) wset(pc, ph(i, 4, 8152) * 32, ph(i, 5, 8152) * 32, 0xd8cfa0);
  }, 0.6, 0.6);
  // the hairnet: brown mesh over flattened grey hair, a knot at every crossing
  A.add('mg_net', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const n = vn(x, y, 4, 32, 32, 8161);
      let c = n < 0.35 ? 0x7a766c : n < 0.7 ? 0xa4a094 : 0xc8c4b8;
      const u = wrap(x + y, 8), v = wrap(x - y, 8);
      if (u === 0 || v === 0) c = u === 0 && v === 0 ? 0x2a1c12 : 0x5a3e28;
      pc.set(x, y, c);
    }
  }, 0.5, 0.5);
  // plastic rollers, pink and blue: a band of light down the curve, rows of bristle holes
  for (const [k, base] of [['mg_roll_p', 0xec86ae], ['mg_roll_b', 0x76aee4]] as const) {
    A.add(k, 16, 16, (pc) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const band = Math.abs(y - 5) < 2 ? 1.18 : y > 11 ? 0.78 : 1;
        let c = mixHex(base, band > 1 ? 0xffffff : 0x000000, band > 1 ? 0.3 : (1 - band) * 1.2);
        if (x % 4 === 1 && y % 4 === 2) c = mixHex(base, 0x2a1020, 0.55);
        pc.set(x, y, c);
      }
    }, 0.32, 0.32);
  }
  // pink slippers, deep pile
  A.add('mg_slip', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = ph(x, y, 8171), m = ph(x >> 1, y, 8172); pc.set(x, y, n < 0.15 ? 0xc06890 : m < 0.5 ? 0xf0a0c4 : n > 0.9 ? 0xffe0ee : 0xe48ab2); } }, 0.4, 0.4);
  // support stockings: tan nylon, a sheen down the shin, a ladder running
  A.add('mg_stock', 32, 32, (pc) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const s = Math.abs(wrap(x, 32) - 10) < 3 ? 1 : 0; pc.set(x, y, x === 20 && y % 3 !== 0 ? 0xe8c8a0 : s ? 0xd8b088 : ph(x, y, 8181) < 0.2 ? 0xa8784e : 0xbc8c60); } }, 0.9, 0.9);
  // her nails: thick, yellow, ridged, dirt under the ends
  A.add('mg_nail', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const chip = ph(x, y >> 1, 8188) < 0.3 && y > 3; pc.set(x, y, y > 6 ? 0x6a4a2e : chip ? (x % 3 ? 0xd8c890 : 0xb8a868) : y < 1 ? 0xf0a0a0 : x === 1 ? 0xe86a70 : 0xc83a4a); } }, 0.12, 0.12);
  // coral lipstick, cracked, gone over the line
  A.add('mg_lip', 16, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const n = ph(x, y, 8191), m = ph(x >> 1, y, 8192); let c = y < 2 ? 0xd8a49a : y > 5 ? 0x8a4a4e : 0xa8605e; if (m < 0.3) c = mixHex(c, 0xc8a090, 0.55); if (n < 0.12) c = 0x6a3038; if (x % 3 === 0 && y > 1 && y < 6) c = mixHex(c, 0x7a3a40, 0.4); pc.set(x, y, c); } }, 0.4, 0.2);
  // her dentures: too white, too even, a grey line between each
  A.add('mg_dent', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) pc.set(x, y, x === 0 || x === 7 ? 0xb8b4a8 : y > 6 ? 0xe8a0a0 : y < 2 ? 0xffffff : 0xf4f0e4); }, 0.07, 0.12);
  // the eyes, real and wet: a yellowed, veined white; a big pale iris (grey-blue fibres round an amber collar, crypts,
  // a dark limbal ring); a slack, off-round pupil; the light on the wet of it
  A.add('mg_eye', 128, 64, (pc) => {
    const CX = 32, CY = 32, IR = 12.5;
    const wdx = (x: number) => { let d = x + 0.5 - CX; d = ((d % 128) + 128 + 64) % 128 - 64; return d; };
    for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
      const dx = wdx(x), dy = y + 0.5 - CY, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      const back = clamp01((d - 16) / 40);
      let c = mixHex(0xebe1cc, 0xd8c49e, clamp01((d - 13) / 16));
      c = mixHex(c, 0xd09084, clamp01((Math.abs(dx) - 15) / 12) * 0.55);
      c = mixHex(c, 0xd89a8c, back * back * 0.85);
      if (ph(x, y, 8115) < 0.07) c = mixHex(c, 0xd8c6a4, 0.5);
      if (d < IR + 1.8) c = mixHex(c, 0x8a7a6a, clamp01((IR + 1.8 - d) / 1.8) * 0.45);
      if (d < IR) {
        const r = d / IR;
        const fib = Math.sin(ang * 29 + ph(Math.round((ang + 4) * 9), 1, 8116) * 4) * 0.5 + 0.5;
        let ic = mixHex(0x667f8a, 0xa2b8ba, fib * 0.6 + ph(x, y, 8117) * 0.25);
        ic = mixHex(ic, 0xb4883e, clamp01((0.56 - r) / 0.24));
        if (r > 0.86) ic = mixHex(ic, 0x22323c, ((r - 0.86) / 0.14) * 0.9);
        if (ph(x >> 1, y >> 1, 8118) < 0.09 && r > 0.45 && r < 0.84) ic = mixHex(ic, 0x34444c, 0.6);
        if (Math.abs(r - 0.57) < 0.045) ic = mixHex(ic, 0xdcc48c, 0.45);
        c = ic;
        const pr = 4.3 + Math.sin(ang * 2 + 1) * 0.2;
        if (d < pr) c = d > pr - 0.9 ? 0x16110e : 0x040304;
      }
      pc.set(x, y, c);
    }
    // the veins: in from the back toward the iris, forking, thinning as they come
    const walk = (x: number, y: number, n: number, w: number, s0: number) => {
      for (let s = 0; s < n; s++) {
        const tx = -wdx(x), ty = CY - y, l = Math.hypot(tx, ty) || 1;
        if (l < IR + 3) break;
        x += tx / l * 0.9 + (ph(s0, s, 8113) - 0.5) * 1.7; y += ty / l * 0.9 + (ph(s, s0, 8114) - 0.5) * 1.7;
        const px = ((Math.round(x) % 128) + 128) % 128, py = Math.round(y);
        if (py < 0 || py > 63) break;
        pc.blend(px, py, s % 5 ? 0xb8403a : 0x8a2424, w * Math.min(1, l / 40 + 0.25));
        if (s % 7 === 5 && w > 0.4 && ph(s0, s, 8119) < 0.55) walk(x, y + (ph(s, 3, s0) < 0.5 ? 1 : -1), 9, w * 0.6, s0 * 7 + s);
      }
    };
    for (let i = 0; i < 24; i++) walk(CX + 64 + (ph(i, 4, 8112) - 0.5) * 74, 4 + ph(i, 5, 8112) * 56, 46, 0.8, i);
    for (let i = 0; i < 4; i++) { const bx = CX + (ph(i, 1, 8120) < 0.5 ? -1 : 1) * (17 + ph(i, 2, 8120) * 10), by = CY + (ph(i, 3, 8120) - 0.5) * 22; for (let j = -2; j <= 2; j++) for (let k = -1; k <= 1; k++) if (Math.abs(j) + Math.abs(k) < 3) pc.blend(((Math.round(bx + j) % 128) + 128) % 128, Math.round(by + k), 0xc0302a, 0.55); }
    pc.set(CX - 4, CY - 5, 0xffffff); pc.set(CX - 3, CY - 5, 0xffffff); pc.set(CX - 4, CY - 4, 0xfff8ec); pc.set(CX + 5, CY + 4, 0xeef0f0);
  });
  // the optic nerve: a pale sinew in its sheath, fibres down its length, a red vessel winding round it, wet down one side
  A.add('mg_nerve', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const f = Math.sin(x * 1.7 + ph(x, 0, 8221) * 3 + Math.sin(y * 0.3) * 0.8) * 0.5 + 0.5;
      let c = mixHex(0xb8877e, 0xe6c6b8, f * 0.6 + vn(x, y, 8, 32, 32, 8222) * 0.3);
      if (ph(x, y, 8223) < 0.06) c = mixHex(c, 0x9a5a5a, 0.5);
      if (x % 16 === 5) c = mixHex(c, 0xfff0ea, 0.35);
      pc.set(x, y, c);
    }
    // the vessels: wandering dark red threads down its length, forking
    for (let i = 0; i < 3; i++) { let x = ph(i, 1, 8224) * 32; for (let y = 0; y < 32; y++) { x += (ph(i, y, 8225) - 0.5) * 1.6; const px = ((Math.round(x) % 32) + 32) % 32; pc.blend(px, y, i ? 0x8a2030 : 0xa42a2e, i ? 0.55 : 0.8); if (!i) pc.blend((px + 1) % 32, y, 0x6a1424, 0.4); } }
  }, 0.22, 0.22);
  // the raw inner rim of lids drawn back off the eye: wet, red, bright where the wet catches
  A.add('mg_lidwet', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = vn(x, y, 4, 16, 16, 8231); let c = n < 0.35 ? 0x9a2a30 : n < 0.7 ? 0xc04a4c : 0xd87068; if (ph(x, y, 8232) > 0.93) c = 0xffe2dc; pc.set(x, y, c); } }, 0.18, 0.18);
  // the roof of the mouth: wet ridges across it, a seam down the middle
  A.add('mg_palate', 32, 32, (pc) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const r = Math.sin(y * 1.25 + Math.sin(x * 0.4) * 1.5); let c = r > 0.6 ? 0xd06a6e : r > -0.2 ? 0xae4652 : 0x86283a; if (x > 13 && x < 18) c = mixHex(c, 0xe08a8a, 0.4); if (ph(x, y, 8241) > 0.95) c = 0xffd4d0; pc.set(x, y, c); } }, 0.5, 0.5);
  // a real tooth: ivory gone yellow, a grey translucence, a brown stain at the neck, the wet light down its face
  A.add('mg_toothr', 8, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { let c = mixHex(0xf2ead2, 0xd8c690, clamp01(Math.abs(y - 7.5) / 9)); if (x === 0 || x === 7) c = mixHex(c, 0x9a8a68, 0.45); if (x === 2) c = mixHex(c, 0xffffff, 0.45); if (ph(x, y, 8251) < 0.08) c = mixHex(c, 0x8a6a3a, 0.5); if (ph(x >> 1, y >> 2, 8252) < 0.12) c = mixHex(c, 0xb0b8b8, 0.3); pc.set(x, y, c); } }, 0.08, 0.14);
  // the inside of her mouth, all of it wet: swollen dark-red gums with the light standing on them in beads, a coated
  // tongue with its groove, a throat that goes down into the black
  A.add('mg_gum', 32, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { const n = vn(x, y, 4, 32, 16, 8121), m = ph(x, y, 8122); let c = n < 0.35 ? 0x8e2232 : n < 0.7 ? 0xb03844 : 0xc4525a; if (y > 12) c = mixHex(c, 0x6a1424, 0.5); if (m > 0.95) c = 0xffd0cc; else if (m > 0.91) c = mixHex(c, 0xf09090, 0.6); pc.set(x, y, c); } }, 0.5, 0.25);
  A.add('mg_tongue', 32, 32, (pc) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vn(x, y, 8, 32, 32, 8201), m = ph(x, y, 8202); let c = mixHex(0xa84858, 0xd88088, n); if (Math.abs(x - 16) < 1.2) c = mixHex(c, 0x7a2a3a, 0.7); if (m < 0.2) c = mixHex(c, 0xf0c8c4, 0.5); if (vn(x, y, 8, 32, 32, 8203) > 0.8) c = mixHex(c, 0xe8d0c0, 0.3); if (m > 0.965) c = 0xfff0ee; pc.set(x, y, c); } }, 0.5, 0.5);
  A.add('mg_throat', 32, 32, (pc) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const n = vn(x, y, 8, 32, 32, 8211), m = ph(x, y, 8212); let c = n < 0.4 ? 0x14040a : n < 0.7 ? 0x3a0c14 : 0x5e1a24; if (m > 0.975) c = 0xd88a90; pc.set(x, y, c); } }, 0.6, 0.6);
  A.add('mg_tooth', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) pc.set(x, y, y > 5 ? 0x7a5a2a : ph(x, y, 8131) < 0.2 ? 0xb8a060 : x < 2 ? 0xf0e4b8 : 0xdccc90); }, 0.1, 0.1);
  // where she comes through: the surface gone to liquid, a dark pool of it turning, ripples standing in it, a sheen
  A.add('mg_hole', 64, 64, (pc) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const dx = x + 0.5 - 32, dy = y + 0.5 - 32, d = Math.hypot(dx, dy) / 32, a = Math.atan2(dy, dx);
      const sw = Math.sin(a * 3 + d * 16) * 0.5 + 0.5, rip = Math.sin(d * 44 - a * 0.6) * 0.5 + 0.5, n = ph(x, y, 8141);
      const sheen = clamp01(Math.cos(a + 2.3) * 1.6 - 0.6);
      let c: number;
      if (d < 0.42) c = d < 0.26 ? 0x040306 : sw > 0.7 ? 0x1a1424 : 0x0a080e;                                   // down into it
      else if (d < 0.86) { c = rip > 0.82 ? 0x4a4258 : rip > 0.5 ? 0x2a2434 : 0x1a1622; if (rip > 0.9 && sheen > 0.2) c = mixHex(c, 0xb8b0c8, sheen * 0.8); }
      else c = n < 0.12 ? 0x5a5266 : rip > 0.6 ? 0x3a3446 : 0x2c2636;                                       // its edge, still running
      pc.set(x, y, c);
    }
  });
});

// ------------------------------------------------------------------ the lofts (smooth, her own geometry)
type V3 = [number, number, number];
type Prof = (t: number) => [number, number];
interface LO {
  /** angle range round the axis (0 = the front, +pi/2 = +x); full ring when omitted */
  a0?: number; a1?: number;
  segs?: number; rings?: number;
  /** radius multiplier at (t, a) */
  disp?: (t: number, a: number) => number;
  /** an offset added at (t, a) (sag, lean) */
  off?: (t: number, a: number) => V3;
  /** vertex tint (crease shade, flush) */
  col?: (t: number, a: number) => number;
  uvS?: number;
  /** facing in (the inside of the mouth) */
  inside?: boolean;
}
type MBX = { vert: (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, c: number, shade: number, r: AtlasRect, emis: number, sway: number) => void; idx: number[]; vertexCount: number };
const G2 = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s));
const angD = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
/**
 * A surface of rings stacked along y: ring i sits at y(t) (t = i / rings) with radii prof(t) (x, z) round the
 * centre cxz(t); the point at angle a is (sin a * rx, cos a * rz). Smooth normals from the grid.
 */
function loft(mb: ModelBuilder, yAt: (t: number) => number, prof: Prof, tex: string, o: LO & { cxz?: (t: number) => [number, number] } = {}) {
  const segs = o.segs ?? 20, rings = o.rings ?? 12;
  const full = o.a0 === undefined && o.a1 === undefined;
  const a0 = o.a0 ?? -Math.PI, a1 = o.a1 ?? Math.PI;
  const r = atlas().get(tex), uvS = o.uvS ?? 1;
  const P: V3[][] = [], UV: number[][][] = [], C: number[][] = [];
  let vacc = 0, yPrev = yAt(0);
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, y = yAt(t), [rx, rz] = prof(t), [cx, cz] = o.cxz ? o.cxz(t) : [0, 0];
    vacc += Math.abs(y - yPrev); yPrev = y;
    const row: V3[] = [], uvr: number[][] = [], cr: number[] = [];
    for (let j = 0; j <= segs; j++) {
      const a = a0 + ((a1 - a0) * j) / segs;
      const k = o.disp ? o.disp(t, a) : 1, f = o.off ? o.off(t, a) : [0, 0, 0];
      row.push([cx + Math.sin(a) * rx * k + f[0], y + f[1], cz + Math.cos(a) * rz * k + f[2]]);
      uvr.push([((a - a0) * (rx + rz) * 0.5 / r.mw) * uvS, (vacc / r.mh) * uvS]);
      cr.push(o.col ? o.col(t, a) : 0xffffff);
    }
    P.push(row); UV.push(uvr); C.push(cr);
  }
  const up = yAt(1) >= yAt(0) ? 1 : -1;
  const N: V3[][] = [];
  for (let i = 0; i <= rings; i++) {
    const nr: V3[] = [];
    for (let j = 0; j <= segs; j++) {
      const jm = j > 0 ? j - 1 : full ? segs - 1 : 0, jp = j < segs ? j + 1 : full ? 1 : segs;
      const im = Math.max(0, i - 1), ip = Math.min(rings, i + 1);
      const du = [P[i][jp][0] - P[i][jm][0], P[i][jp][1] - P[i][jm][1], P[i][jp][2] - P[i][jm][2]];
      const dv = [(P[ip][j][0] - P[im][j][0]) * up, (P[ip][j][1] - P[im][j][1]) * up, (P[ip][j][2] - P[im][j][2]) * up];
      let nx = du[1] * dv[2] - du[2] * dv[1], ny = du[2] * dv[0] - du[0] * dv[2], nz = du[0] * dv[1] - du[1] * dv[0];
      let l = Math.hypot(nx, ny, nz);
      if (l < 1e-6) { nx = 0; ny = (i === rings) === (up > 0) ? 1 : -1; nz = 0; l = 1; }
      const s = o.inside ? -1 : 1;
      nr.push([(nx / l) * s, (ny / l) * s, (nz / l) * s]);
    }
    N.push(nr);
  }
  const X = mb as unknown as MBX;
  const flip = (up < 0) !== !!o.inside;
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const q: [number, number][] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
    if (flip) q.reverse();
    const base = X.vertexCount;
    for (const [ii, jj] of q) { const p = P[ii][jj], n = N[ii][jj], u = UV[ii][jj]; X.vert(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], C[ii][jj], 1, r, 0, 0); }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** a straight tube from y0 to y1 */
const tube = (mb: ModelBuilder, y0: number, y1: number, prof: Prof, tex: string, o: LO & { cxz?: (t: number) => [number, number] } = {}) => loft(mb, (t) => y0 + (y1 - y0) * t, prof, tex, o);
/** a blob (an ellipsoid, rings by latitude) at c with radii r; sag pulls its lower half down and forward */
function blob(mb: ModelBuilder, c: V3, r: V3, tex: string, o: LO & { sag?: number } = {}) {
  const sag = o.sag ?? 0;
  const off0 = o.off;
  loft(mb, (t) => c[1] - r[1] * Math.cos(Math.PI * t), (t) => { const s = Math.sin(Math.PI * t); return [r[0] * s, r[2] * s]; }, tex, {
    segs: 18, rings: 12, ...o,
    cxz: () => [c[0], c[2]],
    off: (t, a) => {
      const b = off0 ? off0(t, a) : [0, 0, 0];
      if (!sag) return b as V3;
      const low = Math.max(0, 0.6 - t) / 0.6;
      return [b[0], b[1] - sag * low * low * r[1] * 0.7, b[2] + sag * low * Math.max(0, Math.cos(a)) * r[2] * 0.35] as V3;
    },
  });
}
/** piecewise-linear keys -> value at t */
function keys(K: number[][], t: number, col: number): number {
  if (t <= K[0][0]) return K[0][col];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), s = u * u * (3 - 2 * u); return K[i - 1][col] + (K[i][col] - K[i - 1][col]) * s; }
  return K[K.length - 1][col];
}
/** crease shade: a tint darker toward the bottom of a part */
const ao = (lo: number, hi = 1) => (t: number) => { const k = lo + (hi - lo) * t; const v = Math.round(255 * Math.min(1, k)); return (v << 16) | (v << 8) | v; };
const tint = (c: number, k: number) => mixHex(0x000000, c, k);

// ------------------------------------------------------------------ her shape (model units, floor y 0, facing +z)
// the head: a pear, widest at the jowls, a heavy brow, sockets, cheeks; t 0 is the mouth line
const HEAD_K = [[0, 0.74, 0.66], [0.2, 0.74, 0.68], [0.45, 0.68, 0.66], [0.64, 0.63, 0.63], [0.78, 0.56, 0.57], [0.88, 0.45, 0.47], [0.95, 0.3, 0.32], [1, 0.03, 0.03]];
const HEAD_H = 1.25;
const EYES: { t: number; a: number; r: number; seed: number; out?: boolean }[] = [
  { t: 0.57, a: 0.5, r: 0.23, seed: 1 }, { t: 0.57, a: -0.5, r: 0.23, seed: 2, out: true },
];
/** the nose: a mound on the face (head-surface units round its centre: u across, v up) with three holes in it */
const NOSE_T = 0.34, NOSE_U = 0.3, NOSE_V = 0.26, PIT_D = 0.2;
const HOLES: { u: number; v: number; r: number; seed: number }[] = [{ u: 0, v: 0.085, r: 0.07, seed: 1 }, { u: -0.092, v: -0.062, r: 0.068, seed: 2 }, { u: 0.092, v: -0.062, r: 0.068, seed: 3 }];
/** the face sinks back behind the nose (the holes go deeper than the face is thick there) */
const noseRecess = (t: number, a: number) => 0.5 * G2(a, 0.15) * G2(t - NOSE_T, 0.08);
function headDisp(t: number, a: number): number { return headDispBase(t, a) - noseRecess(t, a); }
function headDispBase(t: number, a: number): number {
  // no brow, no cheekbones: a smooth wax front, two deep sockets with the lids drawn back into them, the jowls
  let k = 1;
  for (const e of EYES) k -= (e.out ? 0.34 : 0.27) * G2(angD(a, e.a), 0.32) * G2(t - e.t, 0.14);
  k += 0.07 * (G2(a - 1.3, 0.3) + G2(a + 1.3, 0.3)) * G2(t - 0.1, 0.12);
  k += 0.025 * G2(a, 0.5) * G2(t - 0.42, 0.08);
  k += 0.005 * Math.sin(a * 7 + t * 11) * Math.sin(a * 3 - t * 5);
  return k;
}
const headProf: Prof = (t) => [keys(HEAD_K, t, 1), keys(HEAD_K, t, 2)];
/** a point on her head's skin (head local) and its outward normal */
function headPt(t: number, a: number, lift = 0): { p: THREE.Vector3; n: THREE.Vector3 } {
  const P = (tt: number, aa: number) => { const [rx, rz] = headProf(tt), k = headDisp(tt, aa) + lift; return new THREE.Vector3(Math.sin(aa) * rx * k, tt * HEAD_H, Math.cos(aa) * rz * k); };
  const p = P(t, a), du = P(t, a + 0.01).sub(P(t, a - 0.01)), dv = P(t + 0.01, a).sub(P(t - 0.01, a));
  return { p, n: du.cross(dv).normalize() };
}

const GEO = new Map<string, THREE.BufferGeometry>();
function geo(k: string, f: (mb: ModelBuilder) => void): THREE.BufferGeometry { let g = GEO.get(k); if (!g) { const mb = new ModelBuilder(); mb.setFacets(false); f(mb); g = mb.build(); GEO.set(k, g); } return g; }

const SKIN = (t: number) => tint(0xffffff, 0.78 + 0.22 * t);
function buildLower(mb: ModelBuilder) {
  // the housecoat from the hem to the waist, drawn in a little at the hem, a ruffle round it, falling in folds
  const SK = [[0, 1.5, 1.3], [0.4, 1.58, 1.36], [0.75, 1.78, 1.5], [1, 1.7, 1.38]];
  tube(mb, -1.8, 0.75, (t) => [keys(SK, t, 1), keys(SK, t, 2)], 'mg_coat', {
    segs: 32, rings: 14,
    disp: (t, a) => 1 + 0.03 * Math.sin(a * 7 + t * 2) * (1 - t) + (t < 0.06 ? 0.035 * Math.sin(a * 18) : 0),
    col: (t) => tint(0xffffff, 0.72 + 0.28 * Math.min(1, t * 1.6)),
  });
  // under the hem: the dark inside of it
  tube(mb, -1.8, -1.6, (t) => [1.5 * (1 - t * 0.98), 1.3 * (1 - t * 0.98)], 'mg_coat', { inside: false, col: () => 0x3a2a30, rings: 2 });
  // the apron, below the belly: gingham down the front of the skirt, its waistband under the overhang, the bow behind
  tube(mb, -1.45, 0.12, (t) => { const tt = 0.135 + t * 0.61; return [keys(SK, tt, 1) * 1.035, keys(SK, tt, 2) * 1.035]; }, 'mg_apron', { a0: -0.95, a1: 0.95, segs: 16, rings: 10, col: (t) => tint(0xffffff, 0.8 + 0.2 * t), disp: (t, a) => 1 + 0.02 * Math.sin(a * 9) * (1 - t) });
  tube(mb, 0.1, 0.26, (t) => { const tt = 0.74 + t * 0.06; return [keys(SK, tt, 1) * 1.05, keys(SK, tt, 2) * 1.05]; }, 'mg_apron', { segs: 32, rings: 2 });
  blob(mb, [-0.25, 0.16, -1.48], [0.26, 0.16, 0.12], 'mg_apron'); blob(mb, [0.25, 0.16, -1.48], [0.26, 0.16, 0.12], 'mg_apron');
  tube(mb, -0.5, 0.12, () => [0.05, 0.04], 'mg_apron', { cxz: (t) => [-0.08 - t * 0.1, -1.5] }); tube(mb, -0.6, 0.12, () => [0.05, 0.04], 'mg_apron', { cxz: (t) => [0.1 + t * 0.1, -1.5] });
  // the apron pocket, a hanky and the handle of a wooden spoon in it
  mb.push(); mb.translate(0.55, -0.62, 1.47); mb.rotateY(0.32);
  mb.box(0, 0, 0, 0.5, 0.42, 0.04, 'mg_apron', { color: 0xe8e0d0, bevel: false } as never);
  mb.box(0, 0.42, 0.01, 0.5, 0.05, 0.05, 'mg_lace', { bevel: false } as never);
  mb.box(-0.1, 0.36, 0, 0.18, 0.16, 0.06, 'white', { color: 0xf0c8d4 });
  mb.box(0.12, 0.2, 0.02, 0.06, 0.55, 0.05, 'wood_dark', { color: 0xc89058 });
  mb.pop();
  // the legs: swollen, in support stockings rolled to the knee; fuzzy slippers with a pompom
  for (const s of [-1, 1]) {
    tube(mb, -1.85, -1.0, (t) => [0.36 + 0.08 * t, 0.36 + 0.06 * t], 'mg_stock', { cxz: () => [s * 0.62, 0.35], disp: (t) => 1 + 0.08 * G2(t - 0.25, 0.12) });
    blob(mb, [s * 0.64, -1.72, 0.58], [0.38, 0.2, 0.66], 'mg_slip');
    blob(mb, [s * 0.64, -1.58, 1.15], [0.16, 0.14, 0.14], 'mg_slip', { col: () => 0xffeef6 });
  }
}
function buildBelly(mb: ModelBuilder) {
  // hangs over the apron strings: heavy, low, lumpy, the housecoat stretched over it
  blob(mb, [0, 0, 0], [1.62, 1.22, 1.18], 'mg_coat', { sag: 0.9, segs: 28, rings: 16, disp: (t, a) => 1 + 0.035 * Math.sin(a * 3 + 1) * Math.sin(t * 6) + 0.05 * G2(t - 0.62, 0.05), col: (t) => tint(0xffffff, 0.66 + 0.34 * Math.min(1, t * 1.8)) });
  // the housecoat's buttons, strained, one gone (the thread hanging)
  for (const [y, z, gone] of [[0.85, 1.0, 0], [0.35, 1.2, 0], [-0.15, 1.26, 1], [-0.6, 1.18, 0]] as const) {
    if (gone) { mb.box(0, y - 0.1, z, 0.012, 0.12, 0.012, 'white', { color: 0xe8d8c8 }); continue; }
    mb.cylinderZ(0, y, z, 0.08, 0.05, 10, 'white', { color: 0xf2e8d6, caps: true } as never);
  }
}
function buildTorso(mb: ModelBuilder) {
  // chest local: shoulders at y 0.95, the neck at 1.45; a dowager's hump behind, rolls down the back
  const TK = [[0, 1.66, 1.3], [0.35, 1.72, 1.22], [0.68, 1.78, 1.08], [0.85, 1.45, 0.95], [1, 0.72, 0.68]];
  tube(mb, -0.75, 1.45, (t) => [keys(TK, t, 1), keys(TK, t, 2)], 'mg_coat', {
    segs: 32, rings: 16,
    disp: (t, a) => 1 + 0.26 * G2(Math.abs(a) - Math.PI, 0.6) * G2(t - 0.86, 0.09) + 0.03 * Math.sin(t * 22) * clamp01(Math.abs(a) - 1.6),
    col: (t) => tint(0xffffff, 0.75 + 0.25 * t),
  });
  // the bosom: two sacks gone down onto the belly, the cleavage between them
  for (const s of [-1, 1]) blob(mb, [s * 0.62, 0.0, 0.84], [0.7, 0.8, 0.62], 'mg_coat', { sag: 1, segs: 20, rings: 12, col: (t) => tint(0xffffff, 0.62 + 0.38 * t) });
  // the lace collar round the shoulders, open at the back; the cameo at the throat
  loft(mb, (t) => 1.22 + t * 0.2, (t) => [1.1 - t * 0.38, 0.98 - t * 0.3], 'mg_lace', { a0: -2.3, a1: 2.3, segs: 30, rings: 3, disp: (t, a) => 1 + (1 - t) * 0.04 * Math.sin(a * 22) });
  mb.push(); mb.translate(0, 1.18, 0.96); mb.rotateX(-0.25);
  mb.cylinderZ(0, 0, 0, 0.14, 0.04, 14, 'ht_brass', { caps: true } as never);
  mb.cylinderZ(0, 0, 0.025, 0.11, 0.03, 14, 'white', { color: 0xf0dcc8, caps: true } as never);
  mb.box(0.01, -0.06, 0.04, 0.05, 0.1, 0.02, 'white', { color: 0xc08a6a });
  mb.pop();
  // the raw fold the third arm comes out of, its rim of pimples
  blob(mb, [0.06, -0.18, 1.0], [0.34, 0.4, 0.24], 'mg_raw', { col: () => 0xffffff });
  blob(mb, [0.06, -0.18, 0.98], [0.42, 0.48, 0.2], 'mg_skin', { a0: -2.4, a1: 2.4, col: () => 0xe8b8a0 });
}
function buildNeck(mb: ModelBuilder) {
  // the back and sides only: the front of it is the maw's throat, the dropped jaw and the cheeks hang over it
  tube(mb, -0.15, 0.5, (t) => [0.74 - t * 0.12, 0.66 - t * 0.1], 'mg_skin', { a0: 1.45, a1: Math.PI * 2 - 1.45, segs: 20, rings: 10, disp: (t) => 1 + 0.07 * Math.pow(Math.sin(t * Math.PI * 2.5), 2), col: (t) => tint(0xffffff, 0.7 + 0.3 * Math.abs(Math.sin(t * Math.PI * 2.5))) });
}
/** the maw's line round her face: u (rad round the head, 0 the front) to head local, the corners pulled up and back */
const MW = 1.42;
/** the maw is an arch: the upper lip drawn up off the mouth line, highest in the middle */
const arch = (u: number) => (Math.abs(u) < MW ? 0.27 * Math.pow(Math.cos((Math.abs(u) / MW) * Math.PI / 2), 1.4) : 0);
function grinPt(u: number, inset = 0, dy = 0): THREE.Vector3 {
  const [rx, rz] = headProf(0), k = headDisp(0.02, u) - inset, up = 0.1 * Math.pow(Math.abs(u) / MW, 2.2);
  return new THREE.Vector3(Math.sin(u) * rx * k, 0.02 + up + dy, Math.cos(u) * rz * k);
}
/** the upper lip line: the grin line drawn up into the arch */
const upPt = (u: number, inset = 0, dy = 0) => grinPt(u, inset, dy).add(new THREE.Vector3(0, arch(u), 0));
/** the jaw hinges at head local (0, 0.2, -0.12): jaw local = head local minus that */
const JAW0 = new THREE.Vector3(0, 0.2, -0.12);
/** a real tooth (root at the gum, `down` for the upper ones): flattened front to back, tapering to its edge or point */
function tooth(mb: ModelBuilder, q: THREE.Vector3, u: number, w: number, h: number, tip: number, down: boolean, tz: number, tx: number) {
  mb.push(); mb.translate(q.x, q.y, q.z); mb.rotateY(u); mb.rotateZ(tz); mb.rotateX(tx); mb.scale(1, 1, 0.62);
  if (down) mb.cylinder(0, -h, 0, w * 0.5 * tip, h, 7, 'mg_toothr', { rTop: w * 0.5, caps: true, bevel: false } as never);
  else mb.cylinder(0, 0, 0, w * 0.5, h, 7, 'mg_toothr', { rTop: w * 0.5 * tip, caps: true, bevel: false } as never);
  mb.pop();
}
/** one row of too many teeth along the maw: incisors, long canines, broad back teeth, crowded and crooked */
function teethRow(mb: ModelBuilder, n: number, at: (u: number) => THREE.Vector3, down: boolean, k: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const j = (ph(i, 1, seed) - 0.5) * 0.4;
    const u = ((i + 0.5 + j) / n - 0.5) * 2 * (MW - 0.08), au = Math.abs(u);
    let w = 0.1, h = 0.12, tip = 0.84;
    if (au < 0.3) { w = 0.094; h = 0.125; tip = 0.92; }
    else if (au < 0.58) { w = 0.085; h = 0.165; tip = 0.2; }
    else { w = 0.11; h = 0.095 - 0.025 * (au / MW); tip = 0.86; }
    h *= (0.78 + 0.44 * ph(i, 2, seed)) * k; w *= (0.9 + 0.2 * ph(i, 5, seed)) * k;
    tooth(mb, at(u), u, w, h, tip, down, (ph(i, 3, seed) - 0.5) * 0.3, (ph(i, 4, seed) - 0.5) * 0.24 + (down ? 0.1 : -0.1));
  }
}
/** a lip: a rolled band along a line round the maw (at(u) the mouth line, head or jaw local), swelling out and
 *  over it (dir 1 rolls up for the upper lip, -1 down for the lower), thin and stretched toward the corners */
function lipBand(mb: ModelBuilder, at: (u: number) => THREE.Vector3, dir: number, y0: number, y1: number) {
  const N = 40, M = 6, X = mb as unknown as MBX, T = atlas().get('mg_lip');
  const P: THREE.Vector3[][] = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N - 0.5) * 2 * (MW + 0.03), c = at(u), out = new THREE.Vector3(Math.sin(u), 0, Math.cos(u));
    const th = 1 - 0.55 * Math.pow(Math.abs(u) / MW, 3);
    const row: THREE.Vector3[] = [];
    for (let j = 0; j <= M; j++) {
      const v = j / M, a = Math.PI * v, bulge = Math.sin(a) * 0.04 * th;
      row.push(c.clone().addScaledVector(out, bulge - 0.012).add(new THREE.Vector3(0, (y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(a))) * th * dir, 0)));
    }
    P.push(row);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const base = X.vertexCount;
    const quad = dir > 0 ? [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] : [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]];
    for (const [ii, jj] of quad) {
      const p = P[ii][jj], du = P[Math.min(N, ii + 1)][jj].clone().sub(P[Math.max(0, ii - 1)][jj]), dv = P[ii][Math.min(M, jj + 1)].clone().sub(P[ii][Math.max(0, jj - 1)]);
      const n = (dir > 0 ? du.cross(dv) : dv.cross(du)).normalize();
      X.vert(p.x, p.y, p.z, n.x, n.y, n.z, (ii / N) * 6, (jj / M) * 0.5, 0xffffff, 1, T, 0, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
function buildHead(mb: ModelBuilder) {
  // the skull and face from the mouth line up (the jaw is its own part): smooth wax, the sockets dark, the upper lip
  // drawn up into the maw's arch
  loft(mb, (t) => t * HEAD_H, headProf, 'mg_face', { segs: 44, rings: 28, disp: headDisp,
    off: (t, a) => [0, arch(a) * Math.pow(Math.max(0, 1 - t / 0.6), 1.5), 0],
    col: (t, a) => {
      let k = 0.86 + 0.14 * t;
      for (const e of EYES) k -= (e.out ? 0.5 : 0.36) * G2(angD(a, e.a), 0.3) * G2(t - e.t, 0.12);
      return tint(0xffffff, k);
    } });
  // the hair: grey, set, under the net; the hairline ragged
  loft(mb, (t) => (0.5 + t * 0.5) * HEAD_H, (t) => headProf(0.5 + t * 0.5), 'mg_hair', { segs: 36, rings: 12, disp: (t, a) => {
    const tt = 0.5 + t * 0.5, front = Math.abs(a) < 1.75;
    const line = front ? 0.82 + 0.03 * Math.sin(a * 9) : 0.52 + 0.3 * clamp01((2.3 - Math.abs(a)) / 0.55);
    return tt > line ? headDisp(tt, a) * 1.06 + 0.015 * Math.sin(a * 13 + tt * 20) : headDisp(tt, a) * 0.92;
  } });
  // the snood: a net bag over a bun at the back
  blob(mb, [0, 0.74, -0.6], [0.42, 0.4, 0.3], 'mg_net');
  // the rollers: pink and blue, pinned across the top and down the sides, a band of net over the hairline, its knot
  let k = 0;
  for (let row = 0; row < 4; row++) for (let i = -2; i <= 2; i++) {
    const t = 0.82 + row * 0.05, a = (i + (row % 2) * 0.5) * (0.42 + row * 0.12);
    if (Math.abs(a) > 1.9) continue;
    const { p, n } = headPt(Math.min(0.97, t), a, 0.1);
    const ax = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    mb.push(); mb.translate(p.x + n.x * 0.04, p.y + n.y * 0.04, p.z + n.z * 0.04);
    mb.matrix(new THREE.Matrix4().makeBasis(ax, n.clone().cross(ax).normalize(), n));
    mb.cylinderX(0, 0, 0, 0.095, 0.3, 10, (k++ % 2) ? 'mg_roll_b' : 'mg_roll_p', { caps: true } as never);
    mb.box(0, 0.08, 0, 0.36, 0.012, 0.012, 'ht_brass', { bevel: false } as never);
    mb.pop();
  }
  loft(mb, (t) => (0.775 + t * 0.03) * HEAD_H, (t) => headProf(0.775 + t * 0.03), 'mg_net', { a0: -1.9, a1: 1.9, segs: 24, rings: 2, disp: (t, a) => headDisp(0.78, a) * 1.09 });
  { const { p, n } = headPt(0.84, 0, 0.12); blob(mb, [p.x - 0.07, p.y, p.z + n.z * 0.02], [0.08, 0.05, 0.05], 'mg_net'); blob(mb, [p.x + 0.07, p.y, p.z + n.z * 0.02], [0.08, 0.05, 0.05], 'mg_net'); }
}
/** the wet of her face: the empty socket, the roof of the maw, the lip, the gum and the teeth (the wet material) */
function buildHeadWet(mb: ModelBuilder) {
  // the empty socket: a wet dark hollow where the eye came out
  for (const e of EYES) if (e.out) {
    const { p, n } = headPt(e.t, e.a, -0.12);
    blob(mb, [p.x - n.x * 0.05, p.y - n.y * 0.05, p.z - n.z * 0.05], [e.r * 0.92, e.r * 0.86, e.r * 0.6], 'mg_throat');
  }
  // the roof of the maw: wet ridged palate going dark toward the throat (seen from inside)
  blob(mb, [0, 0.12, 0.12], [0.62, 0.3, 0.52], 'mg_palate', { inside: true, segs: 24, rings: 14, col: (_t, a) => tint(0xffffff, 0.22 + 0.78 * Math.pow(clamp01(Math.cos(a) * 0.5 + 0.5), 1.2)) });
  // the upper lip: thin, stretched round the maw, the coral lipstick past the line and smeared
  lipBand(mb, (u) => upPt(u, 0, 0), 1, -0.025, 0.06);
  // the gum, wet and red, along the arch; two rows of too many teeth in it and more set back in the palate
  loft(mb, (t) => -0.03 + t * 0.13, (t) => { const [rx, rz] = headProf(0); return [rx * 0.9, rz * 0.9 + t * 0.01]; }, 'mg_gum', { a0: -MW, a1: MW, segs: 34, rings: 2, off: (_t, a) => [0, arch(a), 0] });
  teethRow(mb, 32, (u) => upPt(u, 0.05, 0.0), true, 1, 8311);
  teethRow(mb, 26, (u) => upPt(u, 0.16, 0.05), true, 0.78, 8312);
  teethRow(mb, 22, (u) => upPt(u * 0.8, 0.28, 0.1), true, 0.62, 8313);
  for (let i = 0; i < 16; i++) { const u = (ph(i, 1, 8314) - 0.5) * 1.6, q = upPt(u, 0.36 + ph(i, 2, 8314) * 0.16, 0.14); tooth(mb, q, u, 0.07, 0.09 + ph(i, 3, 8314) * 0.06, 0.3, true, (ph(i, 4, 8314) - 0.5) * 0.7, (ph(i, 5, 8314) - 0.5) * 0.7); }
  // the wet on it: beads of light on the gum and the lip
  for (let i = 0; i < 9; i++) { const u = (ph(i, 1, 8321) - 0.5) * 2 * MW * 0.85, q = upPt(u, ph(i, 2, 8321) < 0.5 ? -0.05 : 0.04, 0.03); mb.sphere(q.x, q.y, q.z, 0.012, 5, 4, 'white', { color: 0xfff4f0, emissive: 0.7 } as never); }
  // the throat: a wet cup behind the tongue going black where it goes down into her
  blob(mb, [0, -0.36, 0.3], [0.74, 0.76, 0.5], 'mg_throat', { inside: true, a0: Math.PI / 2 - 0.1, a1: Math.PI * 1.5 + 0.1, segs: 22, rings: 14,
    col: (t, a) => tint(0xffffff, 0.04 + 0.66 * Math.min(1, Math.hypot(angD(a, Math.PI) / 1.5, (t - 0.46) / 0.46) ** 1.5)) });
  // ridges of wet flesh down the throat's walls, catching the light
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.32, y = -0.1 - ph(i, 1, 8322) * 0.5; mb.sphere(Math.sin(a) * 0.62, y, 0.3 + Math.cos(a) * 0.42, 0.012, 5, 4, 'white', { color: 0xf0c8c4, emissive: 0.5 } as never); }
}
// ------------------------------------------------------------------ the nose: three holes
/** the face as it would be without the nose's hollow (head local), at mound coordinates u (across) v (up) */
function noseBase(u: number, v: number): THREE.Vector3 {
  const t = NOSE_T + v / HEAD_H, [rx, rz] = headProf(t), a = u / rz, k = headDispBase(t, a);
  return new THREE.Vector3(Math.sin(a) * rx * k, t * HEAD_H + arch(a) * Math.pow(Math.max(0, 1 - t / 0.6), 1.5), Math.cos(a) * rz * k);
}
/** the mound's height off the face at (u, v), how far down a hole a point is (0..1), and which hole */
function noseH(u: number, v: number): { h: number; pit: number; rim: number } {
  const rho = Math.hypot(u / NOSE_U, (v + 0.01) / NOSE_V), b = rho < 1 ? (1 - rho * rho) ** 2 : 0;
  // fleshy and lumpy, sagging a little
  let h = 0.13 * b - 0.03 + 0.009 * Math.sin(u * 38 + 1) * Math.sin(v * 31 + 2) * b + 0.006 * Math.sin(u * 71 - v * 53) * b;
  let pit = 0, rim = 0;
  for (const H of HOLES) {
    const du = u - H.u, dv = v - H.v, d = Math.hypot(du, dv), phi = Math.atan2(dv, du);
    // a puckered rim, folded like a drawn-up sack
    const lip = G2(d - H.r * 1.1, 0.022);
    h += 0.034 * lip * (0.75 + 0.42 * Math.sin(6 * phi + H.seed * 1.7) + 0.16 * Math.sin(13 * phi + H.seed));
    rim = Math.max(rim, lip);
    if (d < H.r) {
      const q = clamp01((H.r - d) / (H.r * 0.4)), k = q * q * (3 - 2 * q);
      pit = Math.max(pit, k);
      h -= PIT_D * k + 0.04 * k * Math.max(0, 1 - d / (H.r * 0.6)) ** 2;
    }
  }
  return { h, pit, rim };
}
/** a point on the nose (head local) and the face's normal under it */
function nosePt(u: number, v: number, dh = 0): { p: THREE.Vector3; n: THREE.Vector3 } {
  const p = noseBase(u, v), e = 0.004;
  const n = noseBase(u + e, v).sub(noseBase(u - e, v)).cross(noseBase(u, v + e).sub(noseBase(u, v - e))).normalize();
  return { p: p.addScaledVector(n, noseH(u, v).h + dh), n };
}
function buildNose(mb: ModelBuilder) {
  const X = mb as unknown as MBX, T = atlas().get('mg_face');
  const NU = 104, NV = 92, P: THREE.Vector3[][] = [], C: number[][] = [];
  for (let i = 0; i <= NV; i++) {
    const v = -NOSE_V + (2 * NOSE_V * i) / NV, row: THREE.Vector3[] = [], cr: number[] = [];
    for (let j = 0; j <= NU; j++) {
      const u = -NOSE_U + (2 * NOSE_U * j) / NU, { h, pit, rim } = noseH(u, v), b = noseBase(u, v);
      const e = 0.004, n = noseBase(u + e, v).sub(noseBase(u - e, v)).cross(noseBase(u, v + e).sub(noseBase(u, v - e))).normalize();
      row.push(b.addScaledVector(n, h));
      // waxy skin, flushed raw round the holes, going to black down them
      let c = mixHex(0xffffff, 0xd8907c, Math.min(0.7, rim * 0.6 + pit * 0.5));
      c = mixHex(c, 0x6a2a22, Math.min(1, pit * 1.3));
      // (dark down there, not black: what is wedged in a hole shows against its wall)
      cr.push(tint(c, 1 - 0.8 * Math.pow(pit, 0.9)));
    }
    P.push(row); C.push(cr);
  }
  const inE = (i: number, j: number) => Math.hypot((-NOSE_U + (2 * NOSE_U * j) / NU) / NOSE_U, (-NOSE_V + (2 * NOSE_V * i) / NV + 0.01) / NOSE_V) < 1.04;
  const N: THREE.Vector3[][] = P.map((row, i) => row.map((_, j) => {
    const du = P[i][Math.min(NU, j + 1)].clone().sub(P[i][Math.max(0, j - 1)]), dv = P[Math.min(NV, i + 1)][j].clone().sub(P[Math.max(0, i - 1)][j]);
    return du.cross(dv).normalize();
  }));
  for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) {
    if (!inE(i, j) && !inE(i + 1, j) && !inE(i, j + 1) && !inE(i + 1, j + 1)) continue;
    const base = X.vertexCount;
    for (const [ii, jj] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) {
      const p = P[ii][jj], n = N[ii][jj];
      X.vert(p.x, p.y, p.z, n.x, n.y, n.z, (jj / NU) * 0.6 / T.mw * 2, (ii / NV) * 0.52 / T.mh * 2, C[ii][jj], 1, T, 0, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** a coarse nose hair: a tapered bristle up local +y, bent toward +x, dark at the root, grey at the tip */
const hairGeo = (L: number, bend: number) => geo('nhair' + L + bend, (mb) => {
  loft(mb, (t) => t * L, (t) => { const r = 0.0044 * (1 - t * 0.85); return [r, r]; }, 'mg_hair', { segs: 5, rings: 8, cxz: (t) => [bend * t * t, 0.003 * Math.sin(t * 6)], col: (t) => mixHex(0x1e1814, 0x8a8174, t * t) });
});
/** a little shop mannequin (1 unit tall, up +y, its blank face toward +z): pale jointed plastic, the legs (deeper in
 *  the hole) in shadow; its head is its own part (it turns) */
const MANNI = 0xeee6da;
const manniGeo = () => geo('manni', (mb) => {
  const sh = (k: number) => tint(MANNI, k);
  blob(mb, [0, 0.43, 0], [0.085, 0.06, 0.058], 'white', { col: () => sh(0.5) });
  blob(mb, [0, 0.6, 0], [0.105, 0.14, 0.068], 'white', { col: (t) => sh(0.55 + 0.25 * t) });
  blob(mb, [0, 0.62, 0.035], [0.075, 0.05, 0.05], 'white', { col: () => sh(0.72) });
  tube(mb, 0.72, 0.79, () => [0.026, 0.026], 'white', { segs: 8, rings: 2, col: () => sh(0.82) });
  for (const s of [-1, 1]) {
    // ball joints at the shoulder, elbow, hip and knee; the limbs are plain tapered tubes between them
    mb.sphere(s * 0.125, 0.71, 0, 0.032, 8, 6, 'white', { color: sh(0.7) } as never);
    mb.push(); mb.translate(s * 0.135, 0.7, 0); mb.rotateZ(s * 0.18);
    tube(mb, -0.17, -0.02, (t) => [0.024 - t * 0.003, 0.024 - t * 0.003], 'white', { segs: 8, rings: 2, col: () => sh(0.62) });
    mb.sphere(0, -0.18, 0, 0.024, 8, 6, 'white', { color: sh(0.58) } as never);
    tube(mb, -0.34, -0.19, (t) => [0.02 - t * 0.002, 0.019 - t * 0.002], 'white', { segs: 8, rings: 2, col: () => sh(0.5) });
    blob(mb, [0, -0.37, 0.004], [0.02, 0.032, 0.012], 'white', { col: () => sh(0.45) });
    mb.pop();
    mb.sphere(s * 0.05, 0.4, 0, 0.034, 8, 6, 'white', { color: sh(0.42) } as never);
    tube(mb, 0.2, 0.38, (t) => [0.034 - t * 0.008, 0.034 - t * 0.008], 'white', { cxz: () => [s * 0.052, 0], segs: 8, rings: 2, col: () => sh(0.36) });
    mb.sphere(s * 0.052, 0.19, 0, 0.026, 8, 6, 'white', { color: sh(0.3) } as never);
    tube(mb, 0.02, 0.18, (t) => [0.024 - t * 0.004, 0.024 - t * 0.004], 'white', { cxz: () => [s * 0.052, 0], segs: 8, rings: 2, col: () => sh(0.24) });
    blob(mb, [s * 0.052, 0.012, 0.03], [0.022, 0.014, 0.045], 'white', { col: () => sh(0.2) });
  }
});
/** its head: an egg with nothing on it but the ghost of a nose and the line of a brow */
const manniHeadGeo = () => geo('manniHead', (mb) => {
  blob(mb, [0, 0.085, 0.004], [0.066, 0.09, 0.074], 'white', { segs: 16, rings: 12, col: (t) => tint(MANNI, 0.85 + 0.15 * t) });
  blob(mb, [0, 0.082, 0.07], [0.008, 0.018, 0.01], 'white', { segs: 6, rings: 5, col: () => tint(MANNI, 0.92) });
  blob(mb, [0, 0.11, 0.055], [0.05, 0.008, 0.02], 'white', { segs: 8, rings: 4, col: () => tint(MANNI, 0.9) });
});
interface NoseLife { hairs: { g: THREE.Group; q: THREE.Quaternion; ph: number; amp: number }[]; minis: { g: THREE.Group; head: THREE.Group; kind: number; yaw: number; pit: number; next: number }[] }
function buildNoseLife(head: THREE.Group, mesh: (g: THREE.BufferGeometry) => THREE.Mesh): NoseLife {
  const life: NoseLife = { hairs: [], minis: [] };
  const Xa = new THREE.Vector3(), Ya = new THREE.Vector3(), Za = new THREE.Vector3(), m = new THREE.Matrix4();
  HOLES.forEach((H, hi) => {
    const { n } = nosePt(H.u, H.v);
    // the face's own axes at the hole: across and up its surface
    const tu = noseBase(H.u + 0.01, H.v).sub(noseBase(H.u - 0.01, H.v)).normalize(), tv = n.clone().cross(tu).normalize();
    // the hairs: coarse and curled, growing out of the wall inside the rim, bristling up out of the hole (a few
    // across it)
    const NH = 18;
    for (let k = 0; k < NH; k++) {
      const phi = (k / NH) * Math.PI * 2 + ph(k, 1, 7700 + hi) * 0.5, rr = H.r * (0.62 + ph(k, 2, 7700 + hi) * 0.3);
      const u = H.u + Math.cos(phi) * rr, v = H.v + Math.sin(phi) * rr, { p } = nosePt(u, v);
      const out = tu.clone().multiplyScalar(Math.cos(phi)).addScaledVector(tv, Math.sin(phi));
      const dir = n.clone().multiplyScalar(0.9 + ph(k, 3, 7700 + hi) * 0.3).addScaledVector(out, k % 5 === 0 ? -0.35 : 0.08 + ph(k, 4, 7700 + hi) * 0.36).normalize();
      Ya.copy(dir); Xa.copy(out).addScaledVector(dir, -out.dot(dir)).normalize(); Za.crossVectors(Xa, Ya);
      const g = new THREE.Group(); g.position.copy(p).addScaledVector(dir, -0.01);
      g.quaternion.setFromRotationMatrix(m.makeBasis(Xa, Ya, Za));
      const L = [0.06, 0.085, 0.105, 0.075][k % 4] * (0.85 + ph(k, 7, 7700 + hi) * 0.3), bend = [0.025, 0.04, -0.02, 0.012][(k + hi) % 4];
      g.add(mesh(hairGeo(L, bend)));
      head.add(g);
      life.hairs.push({ g, q: g.quaternion.clone(), ph: ph(k, 5, 7700 + hi) * 6.28, amp: 0.08 + ph(k, 6, 7700 + hi) * 0.1 });
    }
    // the mannequin wedged in the hole: on a slant, its back to the wall, its face to the opening, its feet in the dark
    const lean = [0.34, -0.3, 0.28][hi], side = [0.3, -0.6, 0.8][hi];
    const up = n.clone().multiplyScalar(0.62).addScaledVector(tv.clone().multiplyScalar(Math.cos(side)).addScaledVector(tu, Math.sin(side)), lean).normalize();
    const front = n.clone().addScaledVector(up, -n.dot(up)).normalize(), xr = up.clone().cross(front).normalize();
    const g = new THREE.Group();
    const S = 0.14, { p: c } = nosePt(H.u, H.v);
    // its feet down the hole, its head and shoulders up near the rim (the pit's floor is PIT_D + a bowl down)
    const lip = c.clone().addScaledVector(n, PIT_D + 0.03);
    g.position.copy(lip).addScaledVector(n, -0.045).addScaledVector(up, -S * 0.93);
    g.quaternion.setFromRotationMatrix(m.makeBasis(xr, up, front));
    g.scale.setScalar(S);
    g.add(mesh(manniGeo()));
    const hd = new THREE.Group(); hd.position.set(0, 0.78, 0); g.add(hd);
    hd.add(mesh(manniHeadGeo()));
    head.add(g);
    life.minis.push({ g, head: hd, kind: hi, yaw: 0, pit: 0, next: 0 });
  });
  return life;
}
const _nq = new THREE.Quaternion(), _ne = new THREE.Euler(), _nv = new THREE.Vector3();
/** the hairs stir in her breath; the mannequins turn their heads to whoever looks (one smoothly, one in jerks,
 *  one listening, its head cocked the other way) */
function poseNose(R: MgrRig, t: number, dt: number, lookW: THREE.Vector3 | null | undefined) {
  const L = R.nose; if (!L) return;
  const breath = Math.max(0, Math.sin(t * 1.3)) ** 2;
  for (const h of L.hairs) {
    _ne.set(Math.sin(t * 2.3 + h.ph) * h.amp + breath * 0.25, 0, Math.sin(t * 1.7 + h.ph * 1.3) * h.amp * 0.8 - breath * 0.12);
    h.g.quaternion.copy(h.q).multiply(_nq.setFromEuler(_ne));
  }
  for (const m of L.minis) {
    let yaw = Math.sin(t * 0.4 + m.kind) * 0.5, pit = Math.sin(t * 0.3 + m.kind * 2) * 0.15;
    if (lookW && m.kind !== 2) {
      m.g.updateWorldMatrix(true, false);
      const q = m.g.worldToLocal(_nv.copy(lookW)).sub(m.head.position);
      yaw = Math.max(-1.3, Math.min(1.3, Math.atan2(q.x, q.z)));
      pit = Math.max(-0.7, Math.min(0.9, Math.atan2(-q.y, Math.hypot(q.x, q.z))));
    }
    if (m.kind === 2) { yaw = 1.1 + Math.sin(t * 0.21) * 0.15; pit = -0.25; }
    if (m.kind === 1) {
      // stop-motion: it holds still, then snaps a step closer
      m.next -= dt;
      if (m.next <= 0) { m.next = 0.35 + ph(Math.floor(t * 10), 1, 7791) * 0.9; m.yaw += (yaw - m.yaw) * 0.6; m.pit += (pit - m.pit) * 0.6; }
    } else { const k = Math.min(1, dt * 1.6); m.yaw += (yaw - m.yaw) * k; m.pit += (pit - m.pit) * k; }
    m.head.rotation.set(m.pit, m.yaw, m.kind === 2 ? 0.45 : Math.sin(t * 0.7 + m.kind) * 0.06, 'YXZ');
    // wedged, it shifts a little, as if settling
    m.g.position.addScaledVector(_nv.set(0, 1, 0).applyQuaternion(m.g.quaternion), Math.sin(t * 0.9 + m.kind * 2) * 0.0004);
  }
}
/** the cheeks (moved every frame): skin webbed from her face's mouth line down to the dropped jaw's, so the maw is
 *  one gaping hole with its corners webbed, the web's free edge bowed in; a grid per side, the outer skin or (inside)
 *  its wet lining */
const WEB_N = 10, WEB_M = 8;
function webGeo(inside: boolean): THREE.BufferGeometry {
  const mb = new ModelBuilder(); mb.setFacets(false);
  const X = mb as unknown as MBX, T = atlas().get(inside ? 'mg_gum' : 'mg_face');
  for (const s of [-1, 1]) {
    const base = X.vertexCount;
    for (let i = 0; i <= WEB_N; i++) for (let j = 0; j <= WEB_M; j++) {
      const w = i / WEB_N, v = j / WEB_M;
      const c = inside ? tint(0xffffff, 0.28 + 0.5 * (1 - v) * (0.5 + 0.5 * Math.sin(Math.PI * w))) : tint(0xffffff, 0.8 + 0.14 * Math.sin(Math.PI * w) * (1 - v) + 0.06 * v);
      X.vert(0, 0, 0, 0, 0, 1, (v * 0.7) / T.mw, (w * 0.7) / T.mh, c, 1, T, 0, 0);
    }
    const flip = (s > 0) !== inside;
    for (let i = 0; i < WEB_N; i++) for (let j = 0; j < WEB_M; j++) {
      const a = base + i * (WEB_M + 1) + j, b = a + 1, c = a + WEB_M + 1, d = c + 1;
      if (flip) X.idx.push(a, c, b, b, c, d); else X.idx.push(a, b, c, b, d, c);
    }
  }
  const g = mb.build(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0.4), 2);
  return g;
}
/** where the mouth line runs past the corners (closed there): the lips' rise falls back to the line */
const lineY = (u: number) => 0.02 + 0.1 * (Math.abs(u) <= MW ? Math.pow(Math.abs(u) / MW, 2.2) : Math.max(0, 1 - (Math.abs(u) - MW) / 0.3));
const _wt = new THREE.Vector3(), _wb = new THREE.Vector3();
function poseWebs(R: MgrRig) {
  for (const m of R.webs) {
    const inside = m.material === R.wet, P = m.geometry.getAttribute('position') as THREE.BufferAttribute, ins = inside ? 0.05 : 0;
    let k = 0;
    for (const s of [-1, 1]) for (let i = 0; i <= WEB_N; i++) for (let j = 0; j <= WEB_M; j++) {
      const w = i / WEB_N, v = j / WEB_M, uin = 1.28 - 0.16 * Math.sin(Math.PI * w), u = s * (uin + v * (1.95 - uin));
      const [rx, rz] = headProf(0), kk = headDisp(0.02, u) - ins;
      // the top: her upper lip (the arch) or the mouth line past it; the bottom: the same line on the jaw, where it is now
      _wt.set(Math.sin(u) * rx * kk, lineY(u) + (Math.abs(u) < MW ? arch(u) : 0), Math.cos(u) * rz * kk);
      _wb.set(Math.sin(u) * rx * kk, lineY(u), Math.cos(u) * rz * kk).sub(JAW0).applyMatrix4(R.jaw.matrix);
      const p = _wt.lerp(_wb, w), out = Math.sin(Math.PI * w) * (0.06 + 0.05 * (1 - v)) * (inside ? 0.7 : 1);
      P.setXYZ(k++, p.x + Math.sin(u) * out, p.y, p.z + Math.cos(u) * out);
    }
    P.needsUpdate = true; m.geometry.computeVertexNormals();
  }
}
function buildJaw(mb: ModelBuilder) {
  // jaw local = head local - JAW0. The lower face from the maw down to the jowls, open behind; the chins hang under it;
  // the gum, two rows of lower teeth, the tongue lolling in a wet floor
  const JK = [[0, 0.42, 0.36], [0.45, 0.68, 0.6], [1, 0.74, 0.66]];
  loft(mb, (t) => -0.66 + t * 0.48, (t) => [keys(JK, t, 1), keys(JK, t, 2)], 'mg_face', { a0: -1.9, a1: 1.9, segs: 28, rings: 10, cxz: () => [0, 0.12],
    disp: (t, a) => 1 + 0.08 * (G2(a - 1.25, 0.3) + G2(a + 1.25, 0.3)) * G2(t - 0.25, 0.2) + 0.006 * Math.sin(a * 9 + t * 7),
    col: (t) => tint(0xffffff, 0.76 + 0.24 * t) });
  blob(mb, [0, -0.66, 0.38], [0.54, 0.3, 0.36], 'mg_face', { sag: 0.6, col: (t) => tint(0xffffff, 0.74 + 0.26 * t) });
  blob(mb, [0, -0.82, 0.2], [0.6, 0.26, 0.34], 'mg_face', { sag: 0.8, col: (t) => tint(0xffffff, 0.66 + 0.3 * t) });
}
/** the wet of the jaw: the lower lip, gum, two rows of teeth, the floor of the mouth and the tongue */
function buildJawWet(mb: ModelBuilder) {
  const J = (q: THREE.Vector3) => q.sub(JAW0);
  lipBand(mb, (u) => J(grinPt(u, 0, 0)), -1, -0.07, 0.035);
  loft(mb, (t) => -0.3 + t * 0.11, (t) => { const [rx, rz] = headProf(0); return [rx * 0.9, rz * 0.9 + t * 0.01]; }, 'mg_gum', { a0: -MW, a1: MW, segs: 30, rings: 2, cxz: () => [0, 0.12] });
  teethRow(mb, 30, (u) => J(grinPt(u, 0.05, -0.06)), false, 0.95, 8331);
  teethRow(mb, 24, (u) => J(grinPt(u, 0.16, -0.08)), false, 0.75, 8332);
  // the floor of the mouth, and the tongue on it: fat, wet, grooved, the tip curled up over the teeth
  blob(mb, [0, -0.38, 0.16], [0.6, 0.15, 0.46], 'mg_throat');
  blob(mb, [0, -0.27, 0.3], [0.44, 0.1, 0.46], 'mg_tongue', { sag: 0.3, segs: 20, rings: 12 });
  blob(mb, [0.03, -0.21, 0.68], [0.28, 0.08, 0.2], 'mg_tongue', { segs: 14, rings: 8 });
  blob(mb, [0.06, -0.27, 0.9], [0.24, 0.07, 0.16], 'mg_tongue', { segs: 14, rings: 8, sag: 0.6 });
  blob(mb, [0.08, -0.4, 1.0], [0.2, 0.13, 0.07], 'mg_tongue', { segs: 12, rings: 8 });
  for (let i = 0; i < 8; i++) { const x = (ph(i, 1, 8341) - 0.5) * 0.6, z = 0.12 + ph(i, 2, 8341) * 0.55; mb.sphere(x, -0.17 - ph(i, 3, 8341) * 0.02, z, 0.011, 5, 4, 'white', { color: 0xfff0ee, emissive: 0.6 } as never); }
}
/** an upper arm in its sleeve (shoulder local, hanging down -y): fat, the flab hanging off the back of it, a lace cuff */
function buildUpper(mb: ModelBuilder, L: number) {
  tube(mb, 0.3, -L + 0.12, (t) => [keys([[0, 0.62], [0.15, 0.6], [0.6, 0.56], [1, 0.46]], t, 1), keys([[0, 0.6], [0.15, 0.55], [0.6, 0.5], [1, 0.42]], t, 1)], 'mg_coat', {
    segs: 20, rings: 10, disp: (t, a) => 1 + 0.2 * G2(Math.abs(a) - Math.PI, 0.7) * Math.sin(Math.PI * Math.min(1, t * 1.2)), col: (t) => tint(0xffffff, 0.95 - 0.2 * t) });
  loft(mb, (t) => -L + 0.24 - t * 0.2, (t) => [0.5 + t * 0.06, 0.46 + t * 0.06], 'mg_lace', { segs: 20, rings: 2, disp: (t, a) => 1 + t * 0.05 * Math.sin(a * 14) });
  blob(mb, [0, -L, 0], [0.44, 0.44, 0.42], 'mg_skin', { col: () => 0xe8c4a8 });
}
/** a forearm (elbow local): bare, pimpled, a boil or two, a gold bangle at the wrist */
function buildFore(mb: ModelBuilder, L: number, r0: number, r1: number, seed: number) {
  tube(mb, 0, -L, (t) => [r0 + (r1 - r0) * t + 0.04 * G2(t - 0.25, 0.2), r0 * 0.94 + (r1 - r0) * 0.94 * t], 'mg_skin', { segs: 18, rings: 10, col: SKIN });
  for (let i = 0; i < 4; i++) {
    const t = 0.15 + ph(i, seed, 8401) * 0.7, a = (ph(i, seed + 1, 8401) - 0.5) * 6, r = r0 + (r1 - r0) * t;
    blob(mb, [Math.sin(a) * r * 0.98, -L * t, Math.cos(a) * r * 0.94], [0.05, 0.05, 0.05], 'mg_skin', { col: () => 0xe89080 });
    mb.sphere(Math.sin(a) * r * 1.04, -L * t, Math.cos(a) * r * 1.0, 0.022, 6, 4, 'white', { color: 0xf2e08a });
  }
  if (seed < 3) loft(mb, (t) => -L * 0.9 - t * 0.06, () => [r1 * 1.12, r1 * 1.08], 'ht_brass', { segs: 16, rings: 1 });
}
interface Hand { root: THREE.Group; fingers: THREE.Group[][]; thumb: THREE.Group[] }
/** a hand (wrist local): fat palm facing +z, four sausage fingers and a thumb in jointed groups, long yellow nails */
function buildHand(mat: THREE.Material, mesh: (g: THREE.BufferGeometry) => THREE.Mesh, side: number, sz: number, key: string): Hand {
  const root = new THREE.Group();
  root.add(mesh(geo('palm' + key, (mb) => {
    blob(mb, [0, -0.25 * sz, 0.02 * sz], [0.3 * sz, 0.3 * sz, 0.14 * sz], 'mg_skin', { col: (t) => tint(0xffffff, 0.82 + 0.18 * t) });
    blob(mb, [-side * 0.16 * sz, -0.18 * sz, 0.07 * sz], [0.12 * sz, 0.16 * sz, 0.1 * sz], 'mg_skin');
  })));
  const fingers: THREE.Group[][] = [];
  const seg = (len: number, r: number, nail: boolean, k: string) => geo('fseg' + k, (mb) => {
    tube(mb, 0.02, -len, (t) => [r * (1 + 0.12 * Math.sin(t * Math.PI) - t * 0.1), r * 0.9 * (1 + 0.1 * Math.sin(t * Math.PI) - t * 0.1)], 'mg_skin', { segs: 10, rings: 6, col: (t) => tint(0xffffff, t < 0.12 ? 0.74 : 0.9) });
    blob(mb, [0, -len, 0], [r * 0.95, r * 0.6, r * 0.9], 'mg_skin');
    if (nail) { mb.push(); mb.translate(0, -len - 0.02 * sz, -r * 0.55); mb.rotateX(-0.35); mb.box(0, -0.12 * sz, 0, r * 1.4, 0.16 * sz, 0.03 * sz, 'mg_nail', { fit: true, bevel: false } as never); mb.pop(); }
  });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.15 * sz * side, ln = [0.24, 0.27, 0.26, 0.2][i] * sz;
    const g1 = new THREE.Group(); g1.position.set(x, -0.5 * sz, 0.02 * sz); g1.rotation.z = (i - 1.5) * 0.08 * side;
    g1.add(mesh(seg(ln, 0.075 * sz, false, key + 'a' + i)));
    const g2 = new THREE.Group(); g2.position.set(0, -ln, 0); g2.add(mesh(seg(ln * 0.8, 0.066 * sz, true, key + 'b' + i)));
    g1.add(g2); root.add(g1);
    fingers.push([g1, g2]);
    if (i === 2 && sz > 0.9) g1.add(mesh(geo('ring' + key, (mb) => { loft(mb, (t) => -0.08 * sz - t * 0.05, () => [0.09 * sz, 0.085 * sz], 'ht_brass', { segs: 12, rings: 1 }); mb.sphere(0, -0.1 * sz, 0.085 * sz, 0.04 * sz, 8, 5, 'white', { color: 0xc8202c }); })));
  }
  const t1 = new THREE.Group(); t1.position.set(-side * 0.26 * sz, -0.12 * sz, 0.08 * sz); t1.rotation.set(0.5, 0, side * 0.75);
  t1.add(mesh(seg(0.2 * sz, 0.085 * sz, false, key + 'ta')));
  const t2 = new THREE.Group(); t2.position.set(0, -0.2 * sz, 0); t2.add(mesh(seg(0.17 * sz, 0.075 * sz, true, key + 'tb'))); t1.add(t2);
  root.add(t1);
  void mat;
  return { root, fingers, thumb: [t1, t2] };
}
const cardGeo = () => geo('card', (mb) => {
  // the house rules, held up for the guest: the enamel card (src/content/furniture/zk_hotel.ts 'ht_rules_card') in its brass frame
  const w = 0.9, h = 1.2, f = 0.07;
  mb.box(0, -h / 2, 0, w, h, 0.03, { south: 'ht_rules_card', all: 'white' }, { fit: { south: true }, bevel: false } as never);
  mb.box(0, h / 2, 0.005, w + f * 2, f, 0.05, 'ht_brass'); mb.box(0, -h / 2 - f, 0.005, w + f * 2, f, 0.05, 'ht_brass');
  mb.box(-w / 2 - f / 2, -h / 2, 0.005, f, h, 0.05, 'ht_brass'); mb.box(w / 2 + f / 2, -h / 2, 0.005, f, h, 0.05, 'ht_brass');
  mb.box(0, h / 2 + f, 0, 0.22, 0.1, 0.04, 'ht_brass'); mb.sphere(0, h / 2 + f + 0.06, 0.02, 0.035, 8, 5, 'ht_brass', { color: 0xffe0a0 });
});
const bigKeyGeo = () => geo('bigkey', (mb) => {
  // the room key: long brass, a bow with the number on it, a lozenge fob as big as a hand, a red tassel
  mb.cylinder(0, -0.5, 0, 0.028, 0.5, 8, 'ht_brass');
  mb.box(0.04, -0.5, 0, 0.06, 0.05, 0.03, 'ht_brass'); mb.box(0.03, -0.42, 0, 0.045, 0.035, 0.03, 'ht_brass');
  mb.cylinderZ(0, 0.05, 0, 0.08, 0.03, 14, 'ht_brass', { caps: true } as never);
  mb.cylinder(0, 0.13, 0, 0.012, 0.08, 6, 'ht_brass');
  mb.push(); mb.translate(0, 0.32, 0); mb.rotateZ(Math.PI / 4); mb.box(0, -0.12, 0, 0.17, 0.17, 0.025, 'ht_brass', { color: 0xffe0a0 }); mb.pop();
  mb.cylinder(0, 0.44, 0, 0.03, 0.14, 6, 'plastic_red'); mb.cylinder(0, 0.36, 0, 0.05, 0.1, 6, 'plastic_red', { rTop: 0.025 });
});
/** the pool she comes through: a soft-edged disc of the texture above; on a wall (drip) it runs down in tongues */
const holeGeo = (drip: boolean) => geo(drip ? 'holeW' : 'holeP', (mb) => {
  const N = 40, R = (i: number) => { const a = (i / N) * Math.PI * 2; return 1 + 0.07 * Math.sin(a * 4 + 1) + 0.05 * Math.sin(a * 9 + 2); };
  const uv = (a: number, r: number): [number, number] => [0.5 + Math.cos(a) * r * 0.5, 0.5 + Math.sin(a) * r * 0.5];
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, j0 = R(i), j1 = R(i + 1);
    mb.triRaw([[0, -0.03, 0], [Math.cos(a1) * j1, 0, Math.sin(a1) * j1], [Math.cos(a0) * j0, 0, Math.sin(a0) * j0]], [[0.5, 0.5], uv(a1, 0.98), uv(a0, 0.98)], 'mg_hole');
  }
  if (!drip) return;
  // the drips: tongues of it running down from the lower rim (local +z is down the wall), each with a round end
  for (let k = 0; k < 9; k++) {
    const a = Math.PI / 2 + (k / 8 - 0.5) * 2.2 + (ph(k, 1, 8144) - 0.5) * 0.2, w = 0.05 + ph(k, 2, 8144) * 0.07, L = 0.2 + ph(k, 3, 8144) * 0.6;
    const x0 = Math.cos(a) * 0.9, z0 = Math.sin(a) * 0.9, z1 = z0 + L;
    const e = uv(a, 0.9);
    mb.triRaw([[x0 - w, 0.001, z0], [x0 - w * 0.8, 0.001, z1], [x0 + w, 0.001, z0]], [e, e, e], 'mg_hole');
    mb.triRaw([[x0 + w, 0.001, z0], [x0 - w * 0.8, 0.001, z1], [x0 + w * 0.8, 0.001, z1]], [e, e, e], 'mg_hole');
    for (let i = 0; i < 6; i++) { const b0 = (i / 6) * Math.PI, b1 = ((i + 1) / 6) * Math.PI; mb.triRaw([[x0, 0.001, z1], [x0 + Math.cos(b1) * w * 0.8, 0.001, z1 + Math.sin(b1) * w * 0.9], [x0 + Math.cos(b0) * w * 0.8, 0.001, z1 + Math.sin(b0) * w * 0.9]], [e, e, e], 'mg_hole'); }
  }
});

/** a smooth sphere with the texture fitted once round it (u round from +x toward +z, v pole to pole): the eyeballs */
function ballSphere(mb: ModelBuilder, r: number, tex: string, segs = 30, rings = 20) {
  const X = mb as unknown as MBX, T = atlas().get(tex);
  for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) {
    const base = X.vertexCount;
    for (const [ii, jj] of [[i + 1, j], [i + 1, j + 1], [i, j + 1], [i, j]]) {
      const th = (ii / segs) * Math.PI * 2, phi = (jj / rings) * Math.PI;
      const nx = Math.sin(phi) * Math.cos(th), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(th);
      X.vert(nx * r, ny * r, nz * r, nx, ny, nz, ii / segs, 1 - jj / rings, 0xffffff, 1, T, 0, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** the lids drawn right back off a bulging eye (eye local, +z out of the face): the puffed flesh round it, a heavy
 *  double fold above, a bag below, reddened */
/** the almond the lids are drawn back to (eye local, +z out of the face): for a direction round the +z axis at angle
 *  th, the sine of its angle off the axis at the lid margin (the upper lid drawn up higher than the lower) */
const LID_X = 0.9, LID_UP = 0.66, LID_DN = 0.56;
const lidEdge = (th: number) => { const c = Math.cos(th), s = Math.sin(th); return 1 / Math.sqrt((c / LID_X) ** 2 + (s / (s > 0 ? LID_UP : LID_DN)) ** 2); };
const lidDir = (th: number, sphi: number, out = new THREE.Vector3()) => { const cphi = Math.sqrt(Math.max(0, 1 - sphi * sphi)); return out.set(Math.cos(th) * sphi, Math.sin(th) * sphi, cphi); };
/** the lids as skin over the ball (ball centre at z0), open in a staring almond, puffed and reddened at the margin and
 *  wrapping back round into the socket */
function lidShell(mb: ModelBuilder, r: number, z0: number) {
  const X = mb as unknown as MBX, T = atlas().get('mg_face'), N = 40, M = 9, PMAX = 1.75;
  const P: THREE.Vector3[][] = [], Nn: THREE.Vector3[][] = [], C: number[][] = [];
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2, p0 = Math.asin(Math.min(1, lidEdge(th)));
    const row: THREE.Vector3[] = [], nr: THREE.Vector3[] = [], cr: number[] = [];
    for (let j = 0; j <= M; j++) {
      const v = j / M, phi = p0 + (PMAX - p0) * Math.pow(v, 1.4);
      const d = new THREE.Vector3(Math.cos(th) * Math.sin(phi), Math.sin(th) * Math.sin(phi), Math.cos(phi));
      // the margin rolls over the ball; a puff above (the upper lid drawn up into a fold) and a bag below
      const up = Math.max(0, Math.sin(th)), dn = Math.max(0, -Math.sin(th));
      const rr = r * (1.03 + 0.07 * Math.sin(Math.PI * Math.min(1, v * 2.4)) + up * 0.08 * Math.exp(-((v - 0.45) ** 2) / 0.02) + dn * 0.06 * Math.exp(-((v - 0.5) ** 2) / 0.03));
      row.push(new THREE.Vector3(d.x * rr, d.y * rr, z0 + d.z * rr)); nr.push(d);
      cr.push(mixHex(0xc88478, 0xffffff, clamp01(v * 2.2) * 0.8 + 0.2 * clamp01(v * 5)));
    }
    P.push(row); Nn.push(nr); C.push(cr);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const base = X.vertexCount;
    for (const [ii, jj] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) {
      const p = P[ii][jj], n = Nn[ii][jj];
      X.vert(p.x, p.y, p.z, n.x, n.y, n.z, (ii / N) * 2, (jj / M) * 0.5, C[ii][jj], 1, T, 0, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** the lids drawn right back off a bulging eye (eye local, +z out of the face): for the eye still in its head the
 *  lid skin wrapped over the ball to a staring almond, the heavy fold above, the bag below; the empty socket's lids
 *  are the puffed ring round the hole */
const lidGeo = (e: { r: number; out?: boolean }) => geo('lid' + (e.out ? 'o' : 'i'), (mb) => {
  const r = e.r;
  if (!e.out) {
    lidShell(mb, r, r * 0.05);
    const d = new THREE.Vector3();
    for (let i = 0; i <= 16; i++) { const th = Math.PI * (0.12 + 0.76 * i / 16); lidDir(th, Math.min(0.99, lidEdge(th) + 0.26), d); blob(mb, [d.x * r * 1.12, d.y * r * 1.12, r * 0.05 + d.z * r * 1.12], [r * 0.2, r * 0.1, r * 0.14], 'mg_face', { segs: 8, rings: 6, col: () => 0xe4c6b6 }); }
    for (let i = 0; i <= 12; i++) { const th = -Math.PI * (0.16 + 0.68 * i / 12); lidDir(th, Math.min(0.99, lidEdge(th) + 0.28), d); blob(mb, [d.x * r * 1.1, d.y * r * 1.1, r * 0.05 + d.z * r * 1.1], [r * 0.18, r * 0.09, r * 0.12], 'mg_face', { segs: 8, rings: 6, col: () => 0xd4aa9a }); }
    return;
  }
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), up = Math.max(0, s), dn = Math.max(0, -s);
    const ro = r * (1.0 + up * 0.1 + dn * 0.06);
    blob(mb, [c * ro, s * ro * 0.95 + up * r * 0.05 - dn * r * 0.08, -0.06], [r * (0.24 + up * 0.08), r * (0.22 + up * 0.1 + dn * 0.1), r * 0.3], 'mg_face', { segs: 8, rings: 6, col: () => mixHex(0xe0b4a4, 0xffffff, 0.25 + 0.45 * (1 - Math.abs(s))) });
  }
});
/** the raw wet rim of the drawn-back lids, tight round the ball */
const lidWetGeo = (e: { r: number; out?: boolean }) => geo('lidw' + (e.out ? 'o' : 'i'), (mb) => {
  const r = e.r;
  if (!e.out) {
    // one continuous wet rim along the almond: a thin rolled tube, fatter at the top and bottom of the eye
    const X = mb as unknown as MBX, T = atlas().get('mg_lidwet'), N = 48, K = 8, z0 = r * 0.05;
    const C: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) { const th = (i / N) * Math.PI * 2, d = lidDir(th, Math.min(0.995, lidEdge(th) + 0.01)); C.push(new THREE.Vector3(d.x * r * 1.035, d.y * r * 1.035, z0 + d.z * r * 1.035)); }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) {
      const base = X.vertexCount;
      for (const [ii, kk] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]) {
        const c = C[ii], t = C[(ii + 1) % N].clone().sub(C[(ii + N - 1) % N]).normalize();
        const n1 = c.clone().sub(new THREE.Vector3(0, 0, z0)).normalize(), n2 = new THREE.Vector3().crossVectors(t, n1).normalize();
        const th = (ii / N) * Math.PI * 2, rt = r * (0.045 + 0.025 * Math.abs(Math.sin(th))), a = (kk / K) * Math.PI * 2;
        const n = n1.clone().multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a));
        X.vert(c.x + n.x * rt, c.y + n.y * rt, c.z + n.z * rt, n.x, n.y, n.z, ii / N * 4, kk / K, 0xffffff, 1, T, 0, 0);
      }
      X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return;
  }
  const ri = r * 0.84;
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; blob(mb, [Math.cos(a) * ri, Math.sin(a) * ri * 0.94, -0.03], [r * 0.12, r * 0.12, r * 0.1], 'mg_lidwet', { segs: 8, rings: 6 }); }
});
/** the light standing on the wet of an eye: two bright specks, fixed to the socket (eye centre at z) */
const glintGeo = (r: number, z: number) => geo('glint' + r + '|' + z, (mb) => {
  const g = (x: number, y: number, s: number) => { const l = Math.hypot(x, y, 1), k = r * 1.01 / l; mb.sphere(x * k, y * k, z + k, s, 6, 4, 'white', { color: 0xffffff, emissive: 1.4, bevel: false } as never); };
  g(-0.4, 0.46, r * 0.075); g(0.34, -0.3, r * 0.035);
});
/** the optic nerve's links (each hangs -y from its joint) and the muscle torn off with it */
const nerveGeo = (i: number, L: number) => geo('nerve' + i, (mb) => {
  const r0 = 0.064 - i * 0.005, r1 = r0 - 0.005;
  tube(mb, 0.012, -L - 0.016, (t) => { const q = r0 + (r1 - r0) * t; return [q, q * 0.9]; }, 'mg_nerve', { segs: 10, rings: 3, disp: (t, a) => 1 + 0.06 * Math.sin(a * 3 + t * 5 + i) });
  if (i === 0) for (let k = 0; k < 3; k++) tube(mb, 0.02, -0.15 - k * 0.04, (t) => [0.02 * (1 - t * 0.6), 0.017 * (1 - t * 0.6)], 'mg_lidwet', { segs: 6, rings: 4, cxz: (t) => [Math.cos(k * 2.1 + 0.4) * 0.085 + Math.sin(t * 3 + k) * 0.015, Math.sin(k * 2.1 + 0.4) * 0.06] });
});
/** the nerve where it goes into the back of the loose eye, curving up to the cord */
const stubGeo = (r: number) => geo('stub' + r, (mb) => {
  tube(mb, -r * 0.1, r * 1.3, (t) => [0.05 + 0.01 * (1 - t), 0.046 + 0.01 * (1 - t)], 'mg_nerve', { segs: 10, rings: 6, cxz: (t) => [0, -r * (0.92 - 0.75 * t * t)] });
});
/** a spit string: a unit cylinder up +y, stretched between two points each frame */
const spitGeo = () => geo('spit', (mb) => { mb.cylinder(0, 0, 0, 1, 1, 6, 'white', { color: 0xe6dad6, caps: false, bevel: false } as never); });
const _sd = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
function strand(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const dir = _sd.copy(b).sub(a), l = dir.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_Y, dir.divideScalar(l || 1)); m.scale.set(r, l, r);
}

// ------------------------------------------------------------------ the rig
export type Via = 'floor' | 'wall' | 'furn' | 'air';
export type MgrMode = 'gone' | 'rise' | 'sink' | 'stand' | 'talk' | 'give' | 'warn' | 'glide' | 'eat';
interface Eye { g: THREE.Group; ball: THREE.Mesh; r: number; seed: number; sacT: number; sac: [number, number]; cord: THREE.Group[] | null }
interface Spit { u: number; m: THREE.Mesh[]; r: number }
interface Arm { sh: THREE.Group; el: THREE.Group; wr: THREE.Group; hand: Hand; L1: number; L2: number; side: number; cur: THREE.Vector3 | null }
export interface MgrRig extends Rig {
  ext: THREE.Group; pelvis: THREE.Group; belly: THREE.Group; spine: THREE.Group; chest: THREE.Group; neck: THREE.Group; head: THREE.Group; jaw: THREE.Group;
  armL: Arm; armR: Arm; arm3: Arm;
  orbs: Eye[]; card: THREE.Group; bigKey: THREE.Group; hole: THREE.Mesh; mouth: THREE.Object3D; spit: Spit[]; webs: THREE.Mesh[];
  plane: THREE.Plane; mat: THREE.Material; wet: THREE.Material;
  nose?: NoseLife;
  m: Record<string, any>;
}

/** the light on her: a soft broad sheen on all of her (wax, the nylon of the housecoat) and, on the wet material, a
 *  sharp highlight over the viewer's shoulder and a wet rim (eyes, mouth, spit). Scaled by the light she stands in */
const SHEEN = (wet: boolean) => /* glsl */`
{
  vec3 sN = normalize(vWNormal);
  vec3 sV = isOrthographic ? normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) : normalize(cameraPosition - vWPos);
  vec3 sL = normalize(sV + vec3(0.0, 0.95, 0.0) + normalize(cross(sV, vec3(0.0, 1.0, 0.0)) + 1e-4) * 0.4);
  float sNH = max(dot(sN, normalize(sL + sV)), 0.0);
  float sLit = clamp(dot(irradiance, vec3(0.3, 0.5, 0.2)) / PI, 0.2, 1.5);
  float sFr = pow(1.0 - max(dot(sN, sV), 0.0), 4.0);
  ${wet ? 'outgoingLight += vec3(1.0, 0.97, 0.93) * (pow(sNH, 70.0) * 1.7 + pow(sNH, 14.0) * 0.12 + sFr * 0.16) * sLit;' : 'outgoingLight += vec3(1.0, 0.96, 0.9) * (pow(sNH, 10.0) * 0.1 + sFr * 0.05) * sLit * diffuseColor.rgb;'}
}
`;
/** a copy of the shared world material that can be clipped on its own (wet: the eyes, the mouth, the spit) */
function clipMat(base: THREE.Material, plane: THREE.Plane, wet = false): THREE.Material {
  const m = base.clone() as THREE.MeshLambertMaterial;
  const b = base as unknown as { onBeforeCompile: THREE.Material['onBeforeCompile']; customProgramCacheKey: () => string };
  // she is not bent by her own warp (src/gfx/materials.ts uWarpK): the room round her is
  m.onBeforeCompile = (sh, r) => {
    b.onBeforeCompile.call(m, sh, r);
    sh.defines = { ...(sh.defines || {}), NO_WARP: 1, BIG_BODY: 1 };
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', SHEEN(wet) + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => b.customProgramCacheKey.call(base) + '|clip|nowarp' + (wet ? '|wet' : '|wax');
  m.clippingPlanes = [plane]; m.clipShadows = true;
  return m;
}

const POOL: MgrRig[] = [];
function newRig(): MgrRig {
  try { G.pr.renderer.localClippingEnabled = true; } catch { /* no renderer (stand-alone) */ }
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1000);
  const base = worldMaterial({ noVis: true });
  const mat = clipMat(base, plane);
  const mesh = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, mat); o.castShadow = true; o.receiveShadow = true; (o as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group(); return o; };
  const grp = (parent: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const root = new THREE.Group(), body = grp(root, 0, 0, 0);
  body.scale.setScalar(MGR_SCALE);
  const ext = grp(body, 0, 0, 0);
  const pelvis = grp(ext, 0, 1.85, 0);
  pelvis.add(mesh(geo('lower', buildLower)));
  const belly = grp(pelvis, 0, 0.5, 0.62); belly.add(mesh(geo('belly', buildBelly)));
  const spine = grp(pelvis, 0, 0.75, -0.1);
  const chest = grp(spine, 0, 0.45, 0.1); chest.add(mesh(geo('torso', buildTorso)));
  const neck = grp(chest, 0, 1.4, 0.1); neck.add(mesh(geo('neck', buildNeck)));
  const wet = clipMat(base, plane, true);
  const wmesh = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, wet); o.receiveShadow = true; (o as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group(); return o; };
  const head = grp(neck, 0, 0.42, 0.08); head.add(mesh(geo('head', buildHead))); head.add(wmesh(geo('headWet', buildHeadWet)));
  head.name = 'mgr_head'; head.add(mesh(geo('nose', buildNose)));
  const nose = buildNoseLife(head, mesh);
  const jaw = grp(head, JAW0.x, JAW0.y, JAW0.z); jaw.add(mesh(geo('jaw', buildJaw))); jaw.add(wmesh(geo('jawWet', buildJawWet)));
  const mouth = grp(head, 0, -0.24, 0.78);
  // the two eyes, too big for her face, wet and real, the lids drawn right back off them; her right one has come out
  // and hangs on its nerve
  const eyes: Eye[] = [];
  for (const e of EYES) {
    const { p, n } = headPt(e.t, e.a, e.out ? -0.12 : -0.05);
    const g = grp(head, p.x, p.y, p.z);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    g.add(mesh(lidGeo(e))); g.add(wmesh(lidWetGeo(e)));
    const ball = wmesh(geo('ball' + e.r, (mb) => ballSphere(mb, e.r, 'mg_eye')));
    let cord: THREE.Group[] | null = null;
    if (!e.out) { ball.position.z = e.r * 0.05; g.add(ball); g.add(wmesh(glintGeo(e.r, e.r * 0.05))); }
    else {
      // the optic nerve: five links that swing under gravity, the eye on the end of it, still looking
      cord = [];
      let par: THREE.Object3D = g;
      const L = 0.12;
      for (let i = 0; i < 5; i++) {
        const lk = grp(par, 0, i ? -L : 0, i ? 0 : e.r * 0.1);
        lk.add(wmesh(nerveGeo(i, L)));
        cord.push(lk); par = lk;
      }
      ball.position.y = -L - e.r * 0.96; par.add(ball);
      ball.add(wmesh(stubGeo(e.r))); ball.add(wmesh(glintGeo(e.r, 0)));
    }
    eyes.push({ g, ball, r: e.r, seed: e.seed, sacT: 0, sac: [0, 0], cord });
  }
  // the arms: her own two off the shoulders, the third out of the bosom
  const mkArm = (parent: THREE.Group, x: number, y: number, z: number, side: number, L1: number, L2: number, r0: number, r1: number, sz: number, key: string, sleeve: boolean): Arm => {
    const sh = grp(parent, x, y, z);
    if (sleeve) sh.add(mesh(geo('up' + key, (mb) => buildUpper(mb, L1))));
    else sh.add(mesh(geo('up' + key, (mb) => { tube(mb, 0.25, -L1, (t) => [r0 * 1.15 - t * 0.06, r0 * 1.05 - t * 0.06], 'mg_skin', { segs: 16, rings: 10, col: (t) => tint(0xf0e4c8, 0.8 + 0.2 * t), disp: (t, a) => 1 + 0.05 * Math.sin(a * 3 + t * 9) }); blob(mb, [0, -L1, 0], [r0, r0, r0 * 0.95], 'mg_skin'); })));
    const el = grp(sh, 0, -L1, 0);
    el.add(mesh(geo('fore' + key, (mb) => buildFore(mb, L2, r0, r1, sleeve ? 1 : 5))));
    const wr = grp(el, 0, -L2, 0);
    const hand = buildHand(mat, mesh, side, sz, key);
    wr.add(hand.root);
    return { sh, el, wr, hand, L1, L2: L2 + 0.3 * sz, side, cur: null };
  };
  const armL = mkArm(chest, 1.48, 0.95, -0.05, 1, 1.62, 1.45, 0.44, 0.3, 1, 'L', true);
  const armR = mkArm(chest, -1.48, 0.95, -0.05, -1, 1.62, 1.45, 0.44, 0.3, 1, 'R', true);
  const arm3 = mkArm(chest, 0.06, -0.12, 1.02, 1, 1.3, 1.25, 0.28, 0.2, 0.82, '3', false);
  // the house rules on the third hand, the room key on her right
  const card = grp(arm3.wr, 0, -0.62, 0.16); card.add(mesh(cardGeo())); card.visible = false;
  const bigKey = grp(armR.wr, 0.05, -0.72, 0.1); bigKey.add(mesh(bigKeyGeo())); bigKey.visible = false;
  // the liquid pool she comes through (on the root: it stays on the surface)
  const hole = new THREE.Mesh(holeGeo(false), base); hole.userData.drip = false; hole.visible = false; hole.renderOrder = 2; root.add(hole);
  // the spit: strings from the upper teeth to the lower, stretched across the maw
  const spit: Spit[] = [];
  for (const u of [-1.0, -0.62, -0.24, 0.18, 0.55, 0.95]) { const m = [0, 1, 2].map(() => wmesh(spitGeo())); head.add(...m); spit.push({ u, m, r: 0.009 + Math.abs(u) * 0.004 }); }
  // the cheeks webbed between the face and the dropped jaw (their vertices follow the jaw every frame)
  const webs = [mesh(webGeo(false)), wmesh(webGeo(true))];
  for (const w of webs) { w.geometry = w.geometry.clone(); w.frustumCulled = false; head.add(w); }
  const R: MgrRig = { root, body, parts: {}, headY: 6.4, ext, pelvis, belly, spine, chest, neck, head, jaw, armL, armR, arm3, orbs: eyes, card, bigKey, hole, mouth, spit, webs, plane, mat, wet, nose, m: {} };
  return R;
}
function buildPooled(): Rig {
  for (const r of POOL) if (!r.root.parent) { r.root.userData = {}; r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.body.visible = true; r.m = {}; for (const a of [r.armL, r.armR, r.arm3]) a.cur = null; return r; }
  const r = newRig(); POOL.push(r); return r;
}
export function buildManager(): MgrRig { return newRig(); }

// ------------------------------------------------------------------ the reach (two bones, a pole for the elbow)
const DOWN = new THREE.Vector3(0, -1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
function reach(A: Arm, target: THREE.Vector3, pole: THREE.Vector3, wrist: [number, number, number] = [0, 0, 0]) {
  const par = A.sh.parent!;
  par.updateWorldMatrix(true, false);
  const inv = _m.copy(par.matrixWorld).invert();
  const T = target.clone().applyMatrix4(inv);
  const S = A.sh.position;
  const d = T.clone().sub(S);
  let dist = d.length();
  const f = dist > 1e-5 ? d.multiplyScalar(1 / dist) : new THREE.Vector3(0, -1, 0);
  dist = Math.max(Math.abs(A.L1 - A.L2) + 0.05, Math.min((A.L1 + A.L2) * 0.995, dist));
  const cosA = (A.L1 * A.L1 + dist * dist - A.L2 * A.L2) / (2 * A.L1 * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const P = pole.clone().transformDirection(inv);
  const u = P.sub(f.clone().multiplyScalar(P.dot(f)));
  if (u.lengthSq() < 1e-6) u.set(0, 0, -1).sub(f.clone().multiplyScalar(-f.z));
  u.normalize();
  const d1 = f.clone().multiplyScalar(cosA).add(u.clone().multiplyScalar(sinA)).normalize();
  const E = S.clone().add(d1.clone().multiplyScalar(A.L1));
  const d2 = S.clone().add(f.clone().multiplyScalar(dist)).sub(E).normalize();
  // the upper arm: its -y down d1, its +z toward the side the forearm folds to
  const Y = d1.clone().negate();
  const Z = u.clone().negate().sub(d1.clone().multiplyScalar(-u.dot(d1))).normalize();
  const X = Y.clone().cross(Z).normalize();
  A.sh.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, Z));
  const bend = Math.acos(Math.max(-1, Math.min(1, d1.dot(d2))));
  A.el.rotation.set(-bend, 0, 0);
  A.wr.rotation.set(wrist[0], wrist[1], wrist[2]);
  void _q; void _v; void _w; void DOWN;
}
function grip(A: Arm, k: number, spread = 0) {
  A.hand.fingers.forEach(([a, b], i) => { const kk = 0.22 + k * 0.78 + 0.05 * i; a.rotation.x = -kk * 1.1; b.rotation.x = -kk * 1.3; a.rotation.z = (i - 1.5) * (0.08 + spread * 0.12) * A.side; });
  A.hand.thumb[0].rotation.set(0.5 - k * 0.4, 0, A.side * (0.75 - k * 0.5)); A.hand.thumb[1].rotation.x = -k * 0.9;
}

// ------------------------------------------------------------------ poses
const sm = (ud: Record<string, number>, k: string, to: number, rate: number, dt: number) => (ud[k] = (ud[k] ?? to) + (to - (ud[k] ?? to)) * Math.min(1, dt * rate));
const ss = (a: number, b: number, x: number) => { const q = clamp01((x - a) / (b - a)); return q * q * (3 - 2 * q); };
export interface MgrDrive {
  t: number; dt: number; md: MgrMode;
  /** the mode's own clock (s since it began) */ mt: number;
  /** rise / sink progress 0..1 */ k: number;
  via: Via; wd: number; h: number;
  /** the ceiling over her (m above her floor): she hunches under it */ ceil?: number;
  /** what she looks at (the unit's eyes), world */ look?: THREE.Vector3 | null;
  /** the unit's body (world): what the key, the card and the eat reach for */ guest?: THREE.Vector3 | null;
}
/** how far back (model units) she stands from where she comes up, so her front (the belly, 2 model units out) stays
 *  clear of the unit at any size */
const backOf = (via: Via, sc: number) => (via === 'wall' ? 0 : Math.max(0, 2.0 - 1.4 / sc));
/** the emerged rest of each way through: how far she stays in it (ext offset, model units) */
function restOf(via: Via, h: number, sc: number): V3 { const b = backOf(via, sc); return via === 'wall' ? [0, -0.95, -1.05] : via === 'floor' ? [0, -1.8, -b] : via === 'furn' ? [0, -1.8 + h / sc, -b] : [0, 0, -b]; }
function startOf(via: Via, h: number, sc: number): V3 { const b = backOf(via, sc); return via === 'wall' ? [0, -1.2, -4.6] : via === 'floor' ? [0, -6.8, -b] : via === 'furn' ? [0, -6.8 + h / sc, -b] : [0, 0, -4.2 - b]; }

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function poseManager(R: MgrRig, d: MgrDrive) {
  const ud = R.m as Record<string, number>, t = d.t, dt = Math.min(0.05, Math.max(0, d.dt));
  const is = (m: MgrMode) => (d.md === m ? 1 : 0);
  const tk = sm(ud, 'tk', is('talk') + is('warn'), 4, dt), gv = sm(ud, 'gv', is('give'), 4, dt), wn = sm(ud, 'wn', is('warn'), 5, dt);
  const em = d.md === 'rise' || d.md === 'sink' ? 1 - d.k : 0;
  const eat = is('eat'), et = d.mt;
  // the eat: down onto it (0..0.6), the grip (0.6), up to the mouth (0.7..1.6), the bites (1.6..3.6), the gulp (3.6..4.2)
  const lunge = eat * ss(0, 0.6, et) * (1 - ss(0.7, 1.5, et)), lift = eat * ss(0.7, 1.6, et), bite = eat * ss(1.5, 1.8, et) * (1 - ss(3.5, 3.8, et)), gulp = eat * ss(3.6, 4.2, et);
  const chomp = bite * (0.5 + 0.5 * Math.sin(et * 9.5));
  const br = Math.sin(t * 1.3) * 0.5 + 0.5;
  if (d.md === 'gone') { R.ext.visible = false; R.hole.visible = false; return; }
  R.ext.visible = true;
  // ---- her size: massive in the iso view (MGR_SCALE, nine times a unit); under an eye-view ceiling she is fitted to the
  // room and hunched in it. S scales the reach targets (tuned at 1.15)
  const sc = d.ceil !== undefined ? Math.min(MGR_SCALE, Math.max(1.2, d.ceil * 0.3)) : MGR_SCALE, S = sc / 1.15;
  R.body.scale.setScalar(sc);
  R.headY = 5.4 * sc;
  // too big for a bed: out of the furniture she comes up through the floor behind it and takes hold of it
  const fv: Via = d.via === 'furn' ? 'floor' : d.via;
  // ---- coming through: the body pushed back into the wall / down into the floor, clipped at its surface
  const k = d.md === 'rise' || d.md === 'sink' ? d.k : 1;
  const e = 1 - (1 - k) * (1 - k);
  const r0 = restOf(fv, d.h, sc), s0 = startOf(fv, d.h, sc);
  const free = d.via === 'air' && k >= 1 && d.md !== 'sink';
  const ex = free ? sm(ud, 'fx', 1, 2, dt) : (ud.fx = 0);
  R.ext.position.set(s0[0] + (r0[0] - s0[0]) * e, s0[1] + (r0[1] - s0[1]) * e, s0[2] + (r0[2] - s0[2]) * e);
  // ---- under a ceiling she hunches: bent over, sunk at the knees, her head pressed under it (the eye sees the ceilings)
  const need = Math.max(0, R.ext.position.y + 6.35 - ((d.ceil ?? 99) / sc - 0.3));
  const stoop = sm(ud, 'stoop', clamp01(need / 1.6), 2.5, dt), crouch = sm(ud, 'crouch', Math.max(0, need - 1.6) * 0.8, 2.5, dt);
  R.ext.position.y -= stoop * 0.55 + crouch;
  // ---- the body: a heavy sway, the breath; out of a wall she leans over the corridor; in the eat down onto the unit and up
  const lean0 = d.via === 'wall' ? 0.3 : 0.14;
  const sway = Math.sin(t * 0.55) * (1 - eat);
  R.body.rotation.z = sway * 0.025;
  R.pelvis.rotation.y = Math.sin(t * 0.4) * 0.05 * (1 - eat);
  R.spine.rotation.set(lean0 + stoop * 0.55 + em * 0.35 + lunge * 0.75 - lift * 0.05 + bite * 0.2 - gulp * 0.25 + wn * 0.12 + br * 0.01, Math.sin(t * 0.3) * 0.05 * (1 - eat), 0);
  R.chest.rotation.set(0.08 + stoop * 0.18 + lunge * 0.25 + br * 0.015, 0, 0);
  R.chest.scale.set(1 + br * 0.012, 1, 1 + br * 0.018);
  R.belly.scale.set(1 + br * 0.015, 1 - br * 0.01, 1 + br * 0.02);
  R.belly.position.y = 0.5 - br * 0.02;
  // ---- the head: tipped over on one side and watching; it bobs on the talk; in the eat it drives down onto the unit
  R.root.updateMatrixWorld(true);
  let yaw = Math.sin(t * 0.3) * 0.2, pitch = 0.15;
  const lookW = d.look ?? null;
  if (lookW) {
    R.neck.updateWorldMatrix(true, false);
    const q = R.neck.worldToLocal(lookW.clone());
    yaw = Math.max(-1.0, Math.min(1.0, Math.atan2(q.x, q.z)));
    pitch = Math.max(-0.5, Math.min(0.7, Math.atan2(-(q.y - 0.8), Math.hypot(q.x, q.z))));
  }
  const yS = sm(ud, 'hy', yaw, 3, dt), pS = sm(ud, 'hp', pitch, 3, dt);
  R.neck.rotation.set(pS * 0.3 * (1 - lift) - lift * 0.12 + bite * 0.1 - gulp * 0.5, yS * 0.5, (0.18 + Math.sin(t * 0.21) * 0.05) * (1 - eat));
  R.head.rotation.set(pS * 0.32 * (1 - lift) - lift * 0.22 + tk * Math.sin(t * 7) * 0.04 + chomp * 0.16 - gulp * 0.35 - em * 0.2, yS * 0.5, (0.12 + wn * 0.08) * (1 - eat));
  // the throat swallows
  R.neck.scale.set(1 + gulp * (1 - ss(4.0, 4.6, et)) * 0.3, 1, 1 + gulp * (1 - ss(4.0, 4.6, et)) * 0.35);
  // ---- the jaw: down to the chest to take the unit, chomping; a snarl on the warning; a mutter on the talk
  const open = Math.max(lunge * 0.4, lift * 1.0) * (1 - gulp) * (0.55 + 0.45 * (1 - chomp)) + wn * 0.3 * (0.6 + 0.4 * Math.sin(t * 5)) + tk * (1 - wn) * 0.1 * Math.max(0, Math.sin(t * 9));
  const o = sm(ud, 'jo', open, 10, dt);
  // it gapes: unhinged and dropped down onto her chest even at rest, a little askew, slowly working as if she were about
  // to say something; wider still on the eat, snapping up shut on each chomp
  // (the jaw drops and juts forward out over her collar, so the lower teeth and the tongue stand in the open)
  const gp = sm(ud, 'gp', 1 - 0.8 * chomp - 0.5 * gulp, 8, dt);
  R.jaw.rotation.set(0.1 + o * 0.26 + 0.04 * Math.sin(t * 0.7) + (1 - gp) * 0.12, 0, 0.06 + 0.03 * Math.sin(t * 0.37));
  R.jaw.position.set(JAW0.x, JAW0.y - 0.05 - gp * 0.4 - o * 0.12, JAW0.z + gp * 0.4 + o * 0.05);
  R.jaw.scale.set(1 + o * 0.05, 1 + o * 0.12, 1 + o * 0.05);
  // the spit strings: from the upper teeth to the lower, sagging, stretched as it hangs; the cheeks webbed to the jaw
  R.jaw.updateMatrix();
  poseWebs(R);
  for (const sp of R.spit) {
    const a = upPt(sp.u, 0.1, -0.1), b = grinPt(sp.u, 0.1, 0.02).sub(JAW0).applyMatrix4(R.jaw.matrix);
    // a hanging string: three links on a sag (a catenary-ish dip that grows with its length), thinning in the middle
    const len = a.distanceTo(b), dip = 0.04 + len * 0.16;
    const q1 = a.clone().lerp(b, 0.33), q2 = a.clone().lerp(b, 0.67); q1.y -= dip * 0.85; q2.y -= dip * 0.85; q1.z += 0.02; q2.z += 0.02;
    strand(sp.m[0], a, q1, sp.r); strand(sp.m[1], q1, q2, sp.r * 0.6); strand(sp.m[2], q2, b, sp.r * 0.85);
  }
  R.root.updateMatrixWorld(true);
  // ---- the arms
  const L = (x: number, y: number, z: number, out = new THREE.Vector3()) => R.root.localToWorld(out.set(x, y, z));
  const P = (x: number, y: number, z: number, out = new THREE.Vector3()) => R.pelvis.localToWorld(out.set(x, y, z));
  const dir = (x: number, y: number, z: number) => _a.set(x, y, z).transformDirection(R.root.matrixWorld).clone();
  const g = d.guest ?? null;
  const tL = new THREE.Vector3(), tR = new THREE.Vector3(), t3 = new THREE.Vector3();
  let wL: [number, number, number] = [0, 0, 0], wR: [number, number, number] = [0, 0, 0], w3: [number, number, number] = [0, 0, 0];
  let gL = 0.35, gR = 0.35, g3 = 0.3;
  // rest: hands folded on top of the belly; the third arm writhing out of the bosom
  P(0.62, 1.2, 1.55, tL); P(-0.62, 1.2, 1.55, tR);
  P(0.45 + Math.sin(t * 0.9) * 0.35, 1.3 + Math.sin(t * 1.3) * 0.25, 2.4 + Math.sin(t * 0.7) * 0.2, t3);
  wL = [0.9, 0, 0.4]; wR = [0.9, 0, -0.4]; w3 = [Math.sin(t * 1.7) * 0.4, 0, 0];
  if (d.md === 'rise' || d.md === 'sink') {
    // hands first: gripping the plaster either side of the hole, planted on the carpet, on the bed, clawing at the tear
    const sp = 2.35 * S;
    if (d.via === 'wall') { L(sp, 3.0 * S, -d.wd + 0.2, tL); L(-sp, 3.3 * S, -d.wd + 0.2, tR); L(0.6 * S, 4.3 * S, -d.wd + 0.25, t3); wL = wR = [1.2, 0, 0]; }
    else if (d.via === 'air') { L(1.7 * S, 3.6 * S, 0.15, tL); L(-1.7 * S, 3.9 * S, 0.15, tR); L(0.4 * S, 4.9 * S, 0.2, t3); wL = wR = [1.0, 0, 0]; }
    else { const hy = d.via === 'furn' ? d.h + 0.05 : 0.08, fz = d.via === 'furn' ? 0.2 : (r0[2] + 2.1) * sc; L(sp, hy, fz, tL); L(-sp, hy, fz + 0.2 * S, tR); L(0.3 * S, hy, fz + 1.2 * S, t3); wL = wR = w3 = [1.35, 0, 0]; }
    gL = gR = g3 = 0.15;
  } else if (eat && g) {
    // three hands round the unit: either side of it, the third over its head
    const toU = _b.set(g.x - R.root.position.x, 0, g.z - R.root.position.z).normalize().clone();
    const side = new THREE.Vector3(-toU.z, 0, toU.x);
    tL.copy(g).addScaledVector(side, 0.55).addScaledVector(toU, -0.1); tR.copy(g).addScaledVector(side, -0.55).addScaledVector(toU, -0.1);
    t3.copy(g).add(_a.set(0, 0.75, 0)).addScaledVector(toU, -0.15);
    const close = ss(0.45, 0.75, et);
    gL = gR = 0.2 + close * 0.75; g3 = 0.2 + close * 0.7;
    wL = [0.3, 0, -0.9]; wR = [0.3, 0, 0.9]; w3 = [1.2, 0, 0];
    if (gulp > 0.3) { P(0.62, 1.4, 1.55, tL); P(-0.62, 1.4, 1.55, tR); P(0.2, 2.6, 2.4, t3); gL = gR = g3 = 0.4; }
  } else if (g) {
    const toU = _b.set(g.x - R.root.position.x, 0, g.z - R.root.position.z);
    const dU = toU.length(); toU.normalize();
    const reachP = (dist: number, y: number, out: THREE.Vector3) => out.set(R.root.position.x + toU.x * dist, y, R.root.position.z + toU.z * dist);
    if (tk > 0.01) {
      // the card held out to the unit's eye; a finger wagged up by her face
      _a.copy(t3); reachP(Math.max(2.2, dU - 1.9), 2.35, t3); t3.lerp(_a, 1 - tk);
      w3 = [-0.25, 0, 0]; g3 = 0.55;
      _a.copy(tR); P(-1.35, 3.6 + Math.sin(t * 4) * 0.08, 1.7, tR); tR.lerp(_a, 1 - tk);
      wR = [0.6 + Math.sin(t * 6) * 0.3, 0, 0]; gR = 0.75;
      if (wn > 0.01) { _a.copy(tL); reachP(Math.max(2.0, dU - 1.8), 2.4, tL); tL.lerp(_a, 1 - wn); gL = 0.1 + wn * 0.3; wL = [0.4, 0, 0]; }
    }
    if (gv > 0.01) {
      // the key let down on its fob to the unit's chest
      _a.copy(tR); reachP(Math.max(2.0, dU - 0.95), 1.55 + 0.72 * sc, tR); tR.lerp(_a, 1 - gv);
      wR = [0.2, 0, 0]; gR = 0.65;
    }
  }
  // the targets ease (no snaps between modes)
  const ease = (A: Arm, T: THREE.Vector3, rate: number) => { if (!A.cur) A.cur = T.clone(); else A.cur.lerp(T, Math.min(1, dt * rate)); return A.cur; };
  const rate = eat ? 9 : d.md === 'rise' ? 6 : 3.5;
  reach(R.armL, ease(R.armL, tL, rate), dir(1, -0.7, -0.5), wL);
  reach(R.armR, ease(R.armR, tR, rate), dir(-1, -0.7, -0.5), wR);
  reach(R.arm3, ease(R.arm3, t3, rate), dir(0.3, -1, 0.1), w3);
  grip(R.armL, gL, d.md === 'rise' ? 1 : 0); grip(R.armR, gR, d.md === 'rise' ? 1 : 0); grip(R.arm3, g3);
  R.card.visible = tk > 0.4 && !eat;
  R.bigKey.visible = gv > 0.4 && !eat;
  // ---- the eyes: they never blink; they look at the unit in little jumps; the loose one swings on its cord
  for (const ey of R.orbs) {
    ey.sacT -= dt;
    if (ey.sacT <= 0) { ey.sacT = 0.25 + ((Math.sin(t * 13.1 + ey.seed * 7) + 1) * 0.45); ey.sac = [Math.sin(t * 31.7 + ey.seed) * 0.12, Math.sin(t * 23.3 + ey.seed * 3) * 0.16]; }
    if (ey.cord) {
      // each link hangs toward the ground from where its parent is now, a beat late, swinging
      for (let i = 0; i < ey.cord.length; i++) {
        const lk = ey.cord[i];
        lk.parent!.updateWorldMatrix(true, false);
        const wq = lk.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
        const sw = Math.sin(t * (1.9 - i * 0.3) + ey.seed + i * 0.7) * (0.22 + eat * 0.4 + wn * 0.2);
        const down = _b.set(Math.sin(sw) * 0.5, -1, Math.cos(t * 1.3 + i) * 0.18 + 0.12).normalize().applyQuaternion(wq);
        const tq = new THREE.Quaternion().setFromUnitVectors(_a.set(0, -1, 0), down);
        lk.quaternion.slerp(tq, Math.min(1, dt * (5 - i)));
      }
    }
    if (lookW) {
      ey.ball.updateWorldMatrix(true, false);
      const q = ey.ball.parent!.worldToLocal(lookW.clone()).sub(ey.ball.position);
      const yw = Math.atan2(q.x, q.z), pt = Math.atan2(-q.y, Math.hypot(q.x, q.z));
      const lim = ey.cord ? 1.6 : 0.7;
      // the eye in her head looks a little past the unit, never quite at it; the loose one stares straight at it
      const off = ey.cord ? 0 : 1;
      ey.ball.rotation.set(Math.max(-lim, Math.min(lim, pt)) + ey.sac[0] - off * (0.06 + 0.04 * Math.sin(t * 0.23)), Math.max(-lim, Math.min(lim, yw)) + ey.sac[1] + off * (0.16 + 0.05 * Math.sin(t * 0.31)), 0);
    } else ey.ball.rotation.set(ey.sac[0] + Math.sin(t * 0.8 + ey.seed) * 0.3, ey.sac[1] + Math.sin(t * 0.5 + ey.seed * 2) * 0.5, 0);
    const bulge = 1 + wn * 0.12 + eat * 0.1;
    ey.ball.scale.setScalar(bulge);
  }

  poseNose(R, t, dt, lookW);
  // ---- the card and the key face whoever she shows them to
  R.root.updateMatrixWorld(true);
  if (lookW && R.card.visible) { R.card.lookAt(lookW); }
  if (lookW && R.bigKey.visible) { R.bigKey.rotation.set(0, 0, 0); R.bigKey.parent!.updateWorldMatrix(true, false); const q = R.bigKey.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(); R.bigKey.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(_a.set(0, 1, 0), Math.atan2(lookW.x - R.root.position.x, lookW.z - R.root.position.z) + Math.sin(t * 2) * 0.3)); }
  // ---- the clip plane and the pool
  const lp = new THREE.Plane();
  const shown = k < 1 || d.md === 'rise' || d.md === 'sink';
  if (d.via === 'wall') {
    lp.set(new THREE.Vector3(0, 0, 1), d.wd - 0.07);
    const hs = shown ? Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.35 + 0.65 + 0.15 * k : 0.8;
    R.hole.position.set(0, 1.4, -d.wd + 0.06); R.hole.rotation.set(Math.PI / 2, 0, 0); R.hole.scale.set(2.2 * hs * S, 1, Math.min(1.3, hs * 1.3)); R.hole.visible = hs > 0.05;
  } else if (d.via === 'air') {
    lp.set(new THREE.Vector3(0, 0, 1), free ? 1000 : 0.02);
    const hs = shown ? Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.0 + (d.md === 'rise' && k < 1 ? 0.25 : 0) : 0;
    R.hole.position.set(0, 3.4 * S, 0); R.hole.rotation.set(Math.PI / 2, 0, 0); R.hole.scale.set(1.5 * hs * S, 1, 3.6 * hs * S); R.hole.visible = hs > 0.05 && ex < 0.99;
  } else {
    const h = 0;
    lp.set(new THREE.Vector3(0, 1, 0), -h);
    const hs = shown ? Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.8 + 0.9 * k : 0.95;
    R.hole.position.set(0, h + 0.014, 0.3 + r0[2] * sc); R.hole.rotation.set(0, 0, 0); R.hole.scale.set(2.5 * hs * S, 1, 2.2 * hs * S); R.hole.visible = hs > 0.05;
  }
  if (d.md === 'glide') { lp.set(new THREE.Vector3(0, 1, 0), 1000); R.hole.visible = false; }
  const drip = d.via === 'wall';
  if (R.hole.userData.drip !== drip) { R.hole.geometry = holeGeo(drip); R.hole.userData.drip = drip; }
  // ---- the warp: while she comes through (or slides through the walls) the room round her bends, sags and runs
  const wTo = d.md === 'glide' ? 0.45 : d.md === 'rise' || d.md === 'sink' ? Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, d.k))), 0.7) * 0.95 + 0.3 * (1 - d.k) : 0;
  const ws = sm(ud, 'warp', wTo, 5, dt);
  R.root.updateMatrixWorld(true);
  const wp = d.md === 'glide' ? R.root.localToWorld(_a.set(0, 3.4 * S, 0)) : R.hole.getWorldPosition(_a);
  R.m.warp = ws > 0.005 ? [wp.x, wp.y, wp.z, (d.md === 'glide' ? 2.6 : d.via === 'wall' ? 3.0 : d.via === 'air' ? 2.8 : 3.2) * Math.pow(S, 0.75), ws] : null;
  R.plane.copy(lp).applyMatrix4(R.root.matrixWorld);
}

// ------------------------------------------------------------------ game side
/** the replicated memory: md (mode), t0 (G.time it began), dur, via, wd, h */
const mdOf = (c: Creature) => netOf(c) as { md?: MgrMode; t0?: number; dur?: number; via?: Via; wd?: number; h?: number; tg?: string; hold?: number | null };
/** the eye-view ceiling height of a zone (as src/world/chunkMesher.ts ceilingInfo: tall sky lights lift the slab) */
const CEIL = new WeakMap<object, number>();
function ceilOf(zk: string): number {
  const z = G.zones?.get(zk) as { lights?: { kind: string; y: number }[] } | undefined;
  if (!z) return 99;
  let h = CEIL.get(z);
  if (h == null) { let top = 0; for (const l of z.lights ?? []) if (l.kind === 'sodium' || l.kind === 'sky') top = Math.max(top, l.y); h = top > 2.7 ? Math.min(6, top + 0.2) : 2.7; CEIL.set(z, h); }
  return h;
}
function animateManager(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as MgrRig, n = mdOf(c);
  const md: MgrMode = n.md ?? 'stand';
  // (a dev hold freezes the mode's clock, for stills: window.__house.pose)
  const mt = n.hold != null ? n.hold : Math.max(0, G.time - (n.t0 ?? G.time));
  const dur = n.dur ?? 1.6;
  const k = md === 'rise' ? clamp01(mt / dur) : md === 'sink' ? 1 - clamp01(mt / dur) : 1;
  const p = n.tg ? G.players.get(n.tg) ?? G.local : G.local;
  const here = !!p && p.zoneKey === c.zoneKey;
  const lift = here ? ((p as unknown as { heldLift?: number }).heldLift ?? 0) : 0;
  const look = here ? new THREE.Vector3(p!.x, (p!.y ?? 0) + lift + 1.5, p!.z) : null;
  const guest = here && !p!.body.dead ? new THREE.Vector3(p!.x, (p!.y ?? 0) + lift + 1.0, p!.z) : null;
  if (md === 'eat' && here && p!.body.dead && R.m.lastGuest) guest?.copy(R.m.lastGuest);
  if (guest) R.m.lastGuest = guest.clone();
  poseManager(R, { t, dt, md, mt, k, via: n.via ?? 'floor', wd: n.wd ?? 0.5, h: n.h ?? 0.5, look, guest: guest ?? R.m.lastGuest ?? null, ceil: G.pr?.eyeCamera ? ceilOf(c.zoneKey) : undefined });
  const w = R.m.warp as number[] | null;
  if (w && c.zoneKey === G.local?.zoneKey && R.root.visible && R.body.visible) { try { G.pr.setWarp(w[0], w[1], w[2], w[3], w[4]); } catch { /* no renderer */ } }
}

function thinkManager(c: Creature, dt: number): boolean {
  const n = net(c) as ReturnType<typeof mdOf>, m = c.mem;
  c.mem.persistent = true; c.mem.noCap = true;
  const md = n.md ?? 'stand';
  const mt = G.time - (n.t0 ?? G.time);
  if (md === 'sink' && n.hold == null && mt > (n.dur ?? 1.6) + 0.2) { CS().remove(c); return true; }
  if (md === 'glide' && m.goal) {
    // she does not walk: she slides through the hotel, through the walls, to where she is wanted
    c.setState('idle');
    const dx = m.goal.x - c.x, dz = m.goal.z - c.z, d = Math.hypot(dx, dz);
    if (d < 0.1) { stop(c); n.md = 'stand'; n.t0 = G.time; m.goal = null; return true; }
    const v = Math.min(d, (m.glideV ?? 2.2) * dt);
    c.x += (dx / d) * v; c.z += (dz / d) * v; c.speed = 0; c.vx = 0; c.vz = 0;
    faceTo(c, m.goal.x, m.goal.z);
    return true;
  }
  stop(c);
  c.setState(md === 'eat' ? 'attack' : md === 'warn' ? 'warn' : 'idle');
  const p = n.tg ? G.players.get(n.tg) : G.local;
  if (p && p.zoneKey === c.zoneKey && md !== 'eat' && n.via !== 'wall') faceTo(c, p.x, p.z);
  return true;
}

// ------------------------------------------------------------------ the house module's handles
export function managerIn(zk: string): Creature | null {
  for (const c of CS()?.creatures?.values?.() ?? []) if (c.zoneKey === zk && c.sp.key === 'ht_manager' && !c.dead) return c;
  return null;
}
export function setMode(c: Creature, md: MgrMode, dur?: number, hold: number | null = null) { const n = net(c) as ReturnType<typeof mdOf>; n.md = md; n.t0 = G.time; n.hold = hold; if (dur !== undefined) n.dur = dur; }
/** where the eat ends: just in front of her open mouth (world). From the rig when it is drawn, else from her stance */
export function mouthOf(c: Creature): THREE.Vector3 {
  const R = c.rig as MgrRig | null;
  if (R && R.mouth && R.root.parent) { R.root.updateMatrixWorld(true); return R.mouth.getWorldPosition(new THREE.Vector3()); }
  const n = mdOf(c), r = restOf(n.via === 'furn' ? 'floor' : n.via ?? 'floor', n.h ?? 0.5, MGR_SCALE), f = c.facing;
  const fwd = (r[2] + 2.6) * MGR_SCALE;
  return new THREE.Vector3(c.x + Math.cos(f) * fwd, (5.2 + r[1]) * MGR_SCALE, c.z + Math.sin(f) * fwd);
}
/** she comes up at (x, z) facing `facing` (rad): through the floor, a wall behind her (wd m back), the top of something (h m up), or the air */
export function manifest(zk: string, x: number, z: number, facing: number, via: Via, o: { wd?: number; h?: number; dur?: number; tg?: string } = {}): Creature | null {
  const cs = CS(); if (!cs) return null;
  let c = managerIn(zk);
  if (c) cs.remove(c);
  c = cs.spawn('ht_manager', zk, x, z);
  if (!c) return null;
  c.facing = c.targetFacing = facing;
  c.mem.persistent = true; c.mem.noCap = true;
  const n = net(c) as ReturnType<typeof mdOf>;
  n.via = via; n.wd = o.wd ?? 0.5; n.h = o.h ?? 0.5; n.tg = o.tg ?? G.local?.id;
  setMode(c, 'rise', o.dur ?? 1.8);
  // the sound of it: the plaster splitting, the carpet tearing, the bedframe giving, the air itself
  if (via === 'wall') { playAt('plaster_crack', c, 1, 26); playAt('drywall_wheeze', c, 0.8, 22, 0.7); }
  else if (via === 'furn') { playAt('wood_creak', c, 1, 22, 0.6); playAt('sofa_groan', c, 0.9, 22, 0.7); }
  else if (via === 'air') { playAt('drywall_wheeze', c, 0.9, 24, 0.55); playAt('occupant_groan', c, 0.8, 24, 0.7); }
  else { playAt('occupant_drag', c, 1, 26, 0.8); playAt('carpet_rustle', c, 0.8, 18, 0.6); }
  playAt('dread_swell', c, 0.7, 30);
  return c;
}
export function sink(c: Creature, dur = 1.6) {
  setMode(c, 'sink', dur);
  const n = mdOf(c);
  playAt(n.via === 'wall' ? 'drywall_wheeze' : 'occupant_drag', c, 0.8, 20, 0.6);
}

creatureMenu('ht_manager', (p, c, opts) => {
  // the key on her hand, let down to the unit: take it (the house module hands it over, see src/game/hotelHouse.ts)
  if (mdOf(c).md === 'give') opts.push({ label: 'Take the key', action: () => { (c.mem as Record<string, unknown>).keyTaken = p.id; } });
});

const MANAGER = def({
  key: 'ht_manager', name: 'The Manager', code: 'HT-00 // THE HOUSE', temperament: 'neutral', threat: 5,
  rule: { name: 'THE HOUSE RULES', text: 'She is the hotel. She checks you in, gives you a room and a key, and shows you four rules on her card: be in your room by night; never run in the halls; never open your door at night; the pool shuts when the bell goes. Keep them and she leaves you be. Break one and she comes up out of the nearest wall to warn you. Break another and she eats you.', tell: 'The wallpaper bulges. Something under the carpet is breathing.' },
  hp: 9999, walk: 0, run: 0, turn: 4, radius: 0.55, height: 16, sight: 30, fov: 6.3, hearing: 2,
  zones: ['hotel'], weight: 0, maxPerZone: 1, diet: 'none',
  flags: { ghost: true, immortal: true, noCorpse: true },
  sounds: { idle: 'hollow_mutter', alert: 'dread_hit', hurt: 'sofa_groan' },
  scan: {
    cls: 'Remnant / architectural (the Halcyon)',
    notes: [
      'Formerly the hotel\'s manager. She is not in the building: she is the building. She grows out of floors, walls, furniture and the air, and goes back into them.',
      'Sixteen metres when she stands; nine times a unit. A grandmother: curlers, hairnet, a housecoat, an apron. A face of wax with no nose; two wet eyes with the lids drawn back off them (one out on its nerve); a maw across the whole face, the jaw hanging, too many teeth; three arms.',
      'She keeps four rules and shows them on a card. A first offence brings a warning. A second, she eats the unit, whole and awake.',
      'Nothing hurts her. Do not try.',
    ],
  },
  gore: { blood: 'none', flesh: 0xd6be8c, gib: false },
  build: buildPooled, animate: animateManager, think: thinkManager,
});
(MANAGER as unknown as { handlesSevered: boolean }).handlesSevered = true;
const GAL: MgrMode[] = ['rise', 'stand', 'talk', 'give', 'warn', 'eat'];
MANAGER.animateGallery = (rig: Rig, t: number) => {
  const q = (new URLSearchParams(location.search).get('pose') || GAL[Math.floor(t / 4) % GAL.length]) as MgrMode;
  const mt = t % 4;
  const R = rig as MgrRig;
  poseManager(R, { t, dt: 1 / 60, md: q, mt, k: q === 'rise' ? clamp01(mt / 2) : 1, via: 'floor', wd: 0.5, h: 0, look: R.root.localToWorld(new THREE.Vector3(0, 1.6, 4)), guest: R.root.localToWorld(new THREE.Vector3(0, 1.0, 3.2)) });
};

// the house itself: check-in, the rules, the night (it uses the handles above)
import '../../game/hotelHouse';
import '../../world/hotelCourt';
