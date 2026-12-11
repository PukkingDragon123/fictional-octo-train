// The Deep End and the Deep (round 35, src/world/gen/z_deepend.ts, src/world/gen/z_deep.ts): the
// materials and the fixtures of the poolrooms' deep water.
//   floors     the Deep End's terraces going down (three blues, darker with every step down: the
//              tile faces glazed, the grout bright where the light still reaches), and the Deep's
//              own bottoms: silt over tile, drowned tile under an algae film, the abyss tile (near
//              black, a few pale glazes still catching the lure light)
//   fixtures   the Throat (the drain at the bottom of the deep pool: a cast-iron grate the size of a
//              room over a dark that goes on), underwater pool lamps, the slide tower (tiled steps,
//              chrome rails, the platform the slide's lips open on), the dive cage (wire-mesh lockers
//              with the kit on hooks), the Outfall (the culvert mouth the Deep drains through), the
//              Dolphin's larder (bones, a ribcage, a tail fluke picked clean)
// Texture prefix: dp_
import { defObj } from '../../world/objects';
import { defFloor } from '../../world/defs';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { FLOOR_GLOSS } from '../../gfx/wetmap';
import { makeRamp, mixHex, ph, bayer } from './b_common';
import type { PixelCanvas } from '../../gfx/pixel';
import type { ModelBuilder } from '../../gfx/modelBuilder';

const T = ['pool', 'deep', 'dp'];
type MB = ModelBuilder;

// ---------------------------------------------------------------- noise
const wrap = (v: number, n: number) => ((v % n) + n) % n;
function vn(x: number, y: number, c: number, W: number, H: number, s: number) {
  const gx = x / c, gy = y / c, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
  const nx = Math.max(1, Math.round(W / c)), ny = Math.max(1, Math.round(H / c));
  const h = (i: number, j: number) => ph(wrap(i, nx), wrap(j, ny), s);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
}

// ---------------------------------------------------------------- tile painters
interface TileO { face: number; grout: number; seed: number; glaze?: number; film?: number; filmC?: number; silt?: number; dark?: number; chips?: number; specks?: number; size?: number }
/** 4 px glazed tiles with real grout lines, each tile its own shade, a highlight on the top-left of the glaze */
function tiles(pc: PixelCanvas, o: TileO) {
  const F = makeRamp(o.face, 6, { spread: 0.34, hueShift: 0.02 });
  const Gr = makeRamp(o.grout, 3, { spread: 0.24 });
  const W = pc.w, H = pc.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const S = o.size ?? 4, lx = x % S, ly = y % S, tx = (x / S) | 0, ty = (y / S) | 0;
    let c: number;
    if (lx === S - 1 || ly === S - 1) c = Gr[(ph(x, y, o.seed + 3) < 0.25 ? 0 : 1)];
    else {
      const tv = ph(tx, ty, o.seed);
      let i = 2 + (tv < 0.12 ? -1 : tv > 0.9 ? 1 : 0);
      if (lx === 0 && ly === 0) i += 2; else if (lx === 0 || ly === 0) i += 1;
      if ((lx === S - 2 && ly === S - 2) || (S > 4 && (lx === S - 2 || ly === S - 2))) i -= 1;
      // the glaze's soft dome on a big tile: a lighter centre
      if (S > 4 && lx > 1 && ly > 1 && lx < S - 3 && ly < S - 3 && ph(x, y, o.seed + 5) < 0.3) i += 1;
      c = F[Math.max(0, Math.min(5, i))];
      if (o.dark && ph(tx, ty, o.seed + 1) < o.dark) c = mixHex(c, 0x0a1620, 0.55);
    }
    // the film: algae, silt
    if (o.film) {
      const n = vn(x, y, 8, W, H, o.seed + 11) * 0.7 + vn(x, y, 3, W, H, o.seed + 12) * 0.3;
      if (n > 1 - o.film) c = mixHex(c, o.filmC ?? 0x4a5a2a, Math.min(0.85, (n - (1 - o.film)) * 3.2));
    }
    if (o.silt) {
      const n = vn(x, y, 6, W, H, o.seed + 21);
      if (n > 1 - o.silt) c = mixHex(c, mixHex(0x7a7a64, 0x5a5c4c, ph(x, y, o.seed + 22)), Math.min(0.92, (n - (1 - o.silt)) * 4));
    }
    pc.set(x, y, c);
  }
  // chipped tiles: the cement grey under the glaze
  for (let k = 0; k < (o.chips ?? 0); k++) {
    const x = (ph(k, 1, o.seed + 31) * W) | 0, y = (ph(k, 2, o.seed + 31) * H) | 0;
    pc.set(x, y, 0x8a8c84); pc.set(x + 1, y, 0x6a6c64); if (k & 1) pc.set(x, y + 1, 0x7a7c74);
  }
  // pale specks still catching light in the dark
  for (let k = 0; k < (o.specks ?? 0); k++) pc.blend((ph(k, 5, o.seed) * W) | 0, (ph(k, 6, o.seed) * H) | 0, 0xbfe8ff, 0.7);
  if (o.glaze) for (let y = 0; y < H; y += o.size ?? 4) pc.blend((y * 7 + 1) % W, y + 1, 0xffffff, o.glaze);
}
/** silt: soft grey-green sediment, ripple marks, a tile corner showing through, worm casts */
function silt(pc: PixelCanvas) {
  const R = makeRamp(0x6c7462, 7, { spread: 0.4, hueShift: 0.02 });
  const W = pc.w, H = pc.h;
  pc.fillRamp(R, (x, y) => {
    const rip = Math.sin((x + Math.sin(y * 0.35) * 2.2) * 0.75) * 0.12;
    return 0.45 + rip + (vn(x, y, 8, W, H, 701) - 0.5) * 0.4 + (ph(x, y, 702) - 0.5) * 0.12;
  }, 0.8);
  // tile showing through where the silt is thin
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = vn(x, y, 12, W, H, 703);
    if (n > 0.72) { const lx = x & 3, ly = y & 3; pc.blend(x, y, lx === 3 || ly === 3 ? 0x8aa4a8 : 0x3e7488, Math.min(0.8, (n - 0.72) * 4)); }
  }
  for (let k = 0; k < 9; k++) { const x = (ph(k, 1, 704) * W) | 0, y = (ph(k, 2, 704) * H) | 0; pc.set(x, y, 0x3a3e30); pc.set(x + 1, y, 0x9a9c84); }
}

// ---------------------------------------------------------------- the slide-mouth and fixture textures (world density)
function grate(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const bar = (x % 4) < 2;
    const n = vn(x, y, 4, W, H, 711);
    let c = bar ? mixHex(0x3a3634, 0x5a524a, n) : 0x050708;
    if (bar && (x % 4) === 0) c = mixHex(c, 0x8a7a64, 0.35);
    if (bar && n > 0.7) c = mixHex(c, 0x8a4a22, (n - 0.7) * 2.4);
    pc.set(x, y, c);
  }
}
function lamp(pc: PixelCanvas) {
  const W = pc.w, H = pc.h, cx = W / 2 - 0.5, cy = H / 2 - 0.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, y - cy) / (W / 2);
    let c = d > 0.92 ? 0xc8d0d4 : d > 0.8 ? 0x8a9298 : mixHex(0xffffff, 0x7fe6ff, Math.min(1, d * 1.3));
    if (d < 0.8 && ((x + y) % 5 === 0)) c = mixHex(c, 0xdaf8ff, 0.5);
    pc.set(x, y, c);
  }
}
function bone(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  pc.fillRamp(makeRamp(0xd8ceb4, 6, { spread: 0.36 }), (x, y) => 0.55 + (vn(x, y, 4, W, H, 721) - 0.5) * 0.5 + (y === 0 ? 0.2 : 0), 0.7);
  for (let k = 0; k < 6; k++) pc.blend((ph(k, 1, 722) * W) | 0, (ph(k, 2, 722) * H) | 0, 0x5a6a3a, 0.5);
}
function culvert(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  pc.fillRamp(makeRamp(0x7a7e78, 7, { spread: 0.4 }), (x, y) => 0.5 + (vn(x, y, 6, W, H, 731) - 0.5) * 0.45 + (ph(x, y, 732) - 0.5) * 0.15 - (y % 16 === 0 ? 0.3 : 0), 0.8);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = vn(x, y, 8, W, H, 733); if (n > 0.6) pc.blend(x, y, 0x3a4a22, (n - 0.6) * 1.8); }
  // rust weeping from the reinforcing, streaks of lime
  for (let k = 0; k < 8; k++) { const x = (ph(k, 1, 734) * W) | 0; for (let y = (ph(k, 2, 734) * H) | 0, n = 0; n < 10 && y < H; y++, n++) pc.blend(x, y, k & 1 ? 0x8a5a2a : 0xd8d8c8, 0.4 - n * 0.03); }
}
function mesh(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wire = (x + y) % 4 === 0 || (x - y + 64) % 4 === 0;
    pc.set(x, y, wire ? (ph(x, y, 741) < 0.2 ? 0x7a8a6a : 0xa8b4a0) : 0, wire ? 255 : 0);
  }
}
/** a stripe of dark navy enamel tile on the pool's tile: a 4 x 4 mosaic, worn at the grout, a few chips */
function markPaint(pc: PixelCanvas) {
  const W = pc.w, H = pc.h;
  const R = makeRamp(0x1a3a6a, 5, { spread: 0.36, hueShift: 0.02 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lx = x & 3, ly = y & 3;
    let c = lx === 3 || ly === 3 ? 0x2c4a62 : R[Math.max(0, Math.min(4, 2 + (ph(x >> 2, y >> 2, 7101) < 0.2 ? -1 : 0) + (lx === 0 || ly === 0 ? 1 : 0)))];
    if (ph(x, y, 7102) < 0.03) c = 0x8aa4b4;
    pc.set(x, y, c);
  }
}
/** the depth in metres in dark tile on a riser: chunky 4 x 7 numerals on a transparent ground */
const DIGITS: Record<string, string[]> = {
  '0': ['0110', '1001', '1001', '1001', '1001', '1001', '0110'], '1': ['0010', '0110', '0010', '0010', '0010', '0010', '0111'],
  '2': ['0110', '1001', '0001', '0010', '0100', '1000', '1111'], '4': ['0010', '0110', '1010', '1010', '1111', '0010', '0010'],
  '6': ['0110', '1000', '1000', '1110', '1001', '1001', '0110'], '8': ['0110', '1001', '1001', '0110', '1001', '1001', '0110'],
};
export const DEPTH_MARKS = [2, 4, 6, 8, 10, 12];
function numPaint(pc: PixelCanvas, txt: string) {
  const W = pc.w, H = pc.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pc.set(x, y, 0, 0);
  const cw = 4 * 2 + 2, x0 = Math.round((W - (txt.length * cw - 2)) / 2), y0 = Math.round((H - 7 * 1.4) / 2);
  for (let k = 0; k < txt.length; k++) {
    const g = DIGITS[txt[k]]; if (!g) continue;
    for (let r = 0; r < 7; r++) for (let q = 0; q < 4; q++) if (g[r][q] === '1') {
      for (let dx = 0; dx < 2; dx++) {
        const x = x0 + k * cw + q * 2 + dx, y = y0 + Math.round(r * 1.4);
        const c = mixHex(0x1a3a6a, 0x0e2440, ph(x, y, 7111) * 0.6);
        pc.set(x, y, c, 255); if (r * 1.4 + 1 < 7 * 1.4) pc.set(x, y + 1, c, 255);
      }
    }
  }
}
function signPict(pc: PixelCanvas) {
  // the dive cage's enamel plate: a diver's mask pictogram on yellow, the Institute's green border
  const W = pc.w, H = pc.h;
  pc.fill(0xe8c840);
  for (let x = 0; x < W; x++) { pc.set(x, 0, 0x2e5a2a); pc.set(x, H - 1, 0x2e5a2a); }
  for (let y = 0; y < H; y++) { pc.set(0, y, 0x2e5a2a); pc.set(W - 1, y, 0x2e5a2a); }
  const cx = W / 2 - 0.5, cy = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / (W * 0.32), dy = (y - cy) / (H * 0.24);
    const r = dx * dx + dy * dy;
    if (r < 1 && r > 0.45) pc.set(x, y, 0x1a1a18);
    if (r <= 0.45) pc.set(x, y, mixHex(0x6ad0e8, 0xffffff, bayer(x, y) * 0.4));
  }
  pc.set(Math.round(cx), Math.round(cy + H * 0.24), 0x1a1a18);
}

addTextureModule(() => {
  const A = atlas();
  // the terraces of the deep pool: three blues, darker by the step
  // (round 35 send-back: pale glazed tile in big squares with dark grout, the way a real deep pool is tiled; the
  // depth colour is the water's (src/gfx/materials.ts uDeepW), so the tile and grout read on every terrace)
  A.add('dp_tile_a', 32, 32, (pc) => tiles(pc, { face: 0xb2e2ea, grout: 0x4e7e8e, seed: 7001, glaze: 0.5, chips: 3, size: 8 }));
  A.add('dp_tile_b', 32, 32, (pc) => tiles(pc, { face: 0xa6dae4, grout: 0x487684, seed: 7002, glaze: 0.45, chips: 4, film: 0.08, filmC: 0x6a8a6a, size: 8 }));
  A.add('dp_tile_c', 32, 32, (pc) => tiles(pc, { face: 0x9cd2de, grout: 0x42707e, seed: 7003, glaze: 0.4, chips: 5, film: 0.14, filmC: 0x5a7a5a, dark: 0.04, size: 8 }));
  // the painted markings on the terraces: lane stripes, step nosings, depth numbers (src/game/deepMarks.ts)
  A.add('dp_mark', 16, 16, markPaint);
  for (const n of DEPTH_MARKS) A.add('dp_num_' + n, 24, 12, (pc) => numPaint(pc, String(n)));
  // the Deep's bottoms
  A.add('dp_silt', 32, 32, silt);
  A.add('dp_drowned', 32, 32, (pc) => tiles(pc, { face: 0x2e6e7c, grout: 0x8ab8b8, seed: 7011, glaze: 0.12, chips: 7, film: 0.55, filmC: 0x4e6a2a, silt: 0.25 }));
  A.add('dp_abyss', 32, 32, (pc) => tiles(pc, { face: 0x10283a, grout: 0x2a4a5c, seed: 7012, chips: 3, film: 0.3, filmC: 0x0c1a1c, dark: 0.25, specks: 6 }));
  // fixtures
  A.add('dp_grate', 16, 16, grate);
  A.add('dp_lamp', 12, 12, lamp);
  A.add('dp_bone', 16, 16, bone);
  A.add('dp_culvert', 32, 32, culvert);
  A.add('dp_mesh', 16, 16, mesh);
  A.add('dp_plate', 12, 12, signPict);
});

// ---------------------------------------------------------------- floors (all of them deep water: you swim them)
defFloor({ key: 'dp_deep_a', name: 'Deep Water', tex: ['dp_tile_a'], sound: 'deep', water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -6, side: 'dp_tile_a' });
defFloor({ key: 'dp_deep_b', name: 'Deep Water', tex: ['dp_tile_b'], sound: 'deep', water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -7, side: 'dp_tile_b' });
defFloor({ key: 'dp_deep_c', name: 'Deep Water', tex: ['dp_tile_c'], sound: 'deep', water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -8, side: 'dp_tile_c' });
defFloor({ key: 'dp_silt', name: 'Silt', tex: ['dp_silt'], sound: 'deep', water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -9, side: 'dp_drowned', rotate: true });
defFloor({ key: 'dp_drowned', name: 'Drowned Tile', tex: ['dp_drowned'], sound: 'deep', water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -9, side: 'dp_drowned' });
defFloor({ key: 'dp_abyss', name: 'Abyss Tile', tex: ['dp_abyss'], sound: 'deep', water: 'deep', tainted: true, slow: 0.45, wet: 0.2, cold: -11, side: 'dp_abyss' });
Object.assign(FLOOR_GLOSS, { dp_deep_a: 0.45, dp_deep_b: 0.45, dp_deep_c: 0.45, dp_silt: 0.6, dp_drowned: 0.8, dp_abyss: 0.9 });

// ---------------------------------------------------------------- model helpers
function rod(mb: MB, a: [number, number, number], b: [number, number, number], r: number, tex: string, color = 0xffffff) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
  if (L < 1e-4) return;
  mb.push().translate(a[0], a[1], a[2]);
  const yaw = Math.atan2(dx, dz), pitch = Math.acos(Math.max(-1, Math.min(1, dy / L)));
  mb.rotateY(yaw).rotateX(pitch);
  mb.cylinder(0, 0, 0, r, L, 6, tex, { color, bevel: false });
  mb.pop();
}

// ---------------------------------------------------------------- the Throat: the drain at the bottom of the deep pool
defObj({
  key: 'dp_drain', name: 'The Throat', w: 3, d: 3, height: 0.25, block: 'none', movable: 0, sound: 'metal', hp: 99999,
  desc: 'A round cast-iron grate as wide as a room, bolted into a collar of tile at the very bottom of the deep pool. The bars are bent outward from below. The dark under it does not end where the pool does. Water moves through it, slowly, both ways.',
  tags: [...T, 'drain'],
  model: (mb) => {
    // the tiled collar, three rings stepping in
    for (let k = 0; k < 3; k++) mb.cylinder(0, 0, 0, 1.5 - k * 0.12, 0.06 + k * 0.03, 20, 'dp_tile_c', { color: mixHex(0xffffff, 0x9ab0c0, k * 0.2) });
    // the dark below and the rim of the grate
    mb.cylinder(0, 0.01, 0, 1.15, 0.12, 22, 'metal_dark', { color: 0x2a2624, caps: true });
    mb.cylinder(0, 0.12, 0, 1.08, 0.02, 22, 'dp_grate', { color: 0x101214 });
    // radial bars, some bent up out of true
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, bend = ph(i, 3, 751) < 0.3 ? 0.18 + ph(i, 4, 751) * 0.2 : 0;
      rod(mb, [Math.cos(a) * 0.12, 0.16, Math.sin(a) * 0.12], [Math.cos(a) * 1.08, 0.16 + bend, Math.sin(a) * 1.08], 0.03, 'metal_rusty', 0x8a7a6a);
    }
    for (const r of [0.38, 0.72, 1.0]) for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2;
      rod(mb, [Math.cos(a0) * r, 0.17, Math.sin(a0) * r], [Math.cos(a1) * r, 0.17, Math.sin(a1) * r], 0.022, 'metal_rusty', 0x7a6a5a);
    }
    mb.cylinder(0, 0.15, 0, 0.14, 0.06, 10, 'metal_brass', { color: 0xa88a50 });
    // bolts round the collar
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; mb.cylinder(Math.cos(a) * 1.26, 0.12, Math.sin(a) * 1.26, 0.035, 0.04, 6, 'metal_brass', { color: 0x9a7a40 }); }
    // what the current brought here: a finger bone, a goggle strap, a coin
    mb.box(0.42, 0.2, -0.3, 0.12, 0.03, 0.03, 'dp_bone');
    mb.box(-0.5, 0.2, 0.36, 0.2, 0.01, 0.04, 'rubber_black', { color: 0x2a6a9a });
  },
});

// ---------------------------------------------------------------- underwater pool lamp
defObj({
  key: 'dp_pool_lamp', name: 'Pool Lamp', height: 0.5, block: 'none', movable: 0, sound: 'glass', hp: 80, power: true,
  light: { color: 0x8ee8ff, intensity: 1.05, radius: 7.5, y: 0.45, kind: 'screen', power: false },
  desc: 'A round underwater lamp in a chrome bezel, set into a tiled riser. Somebody keeps changing the bulbs.',
  tags: [...T, 'light'],
  model: (mb) => {
    mb.box(0, 0, 0, 0.7, 0.42, 0.5, 'dp_tile_b', { color: 0xdfeef4 });
    mb.push().translate(0, 0.21, 0.26).rotateX(Math.PI / 2);
    mb.cylinder(0, 0, 0, 0.17, 0.05, 14, 'chrome', { caps: true });
    mb.cylinder(0, 0.03, 0, 0.14, 0.02, 14, 'dp_lamp', { caps: true, emissive: 1.6 });
    mb.pop();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mb.cylinder(Math.cos(a) * 0.16, 0.21 + Math.sin(a) * 0.16, 0.3, 0.012, 0.02, 5, 'chrome'); }
  },
});

// ---------------------------------------------------------------- the slide's feet: its posts and the deck under its low run
// (round 35 send-back) solid, so the unit walks round the posts and under the high run but never through the tube;
// drawn with the slide itself (src/game/deepSlide.ts), placed by src/world/gen/z_deepend.ts
defObj({
  key: 'dp_slide_foot', name: 'Slide', height: 2.2, block: 'solid', movable: 0, sound: 'flesh', hp: 99999, noShadow: true,
  desc: 'The slide: a long pink tube on steel posts, warm to the touch, wet in a way water is not.',
  tags: [...T, 'slide'],
  model: () => { /* drawn with the slide (src/game/deepSlide.ts) */ },
});

// ---------------------------------------------------------------- the slide tower (the slide's lips open on the platform: src/game/deepSlide.ts)
defObj({
  key: 'dp_slide_tower', name: 'Slide Tower', w: 2, d: 2, height: 6.6, block: 'solid', movable: 0, sound: 'metal', hp: 99999,
  desc: 'Tiled steps winding up a white column to a platform with chrome rails, six metres over the deck. From the platform the slide starts: a long pink tube that winds out over the hall and comes down into the deep pool. The tube is warm to the touch, and the inside of it is wet in a way water is not.',
  tags: [...T, 'slide', 'ladder'],
  model: (mb) => {
    const H = 6.2;
    // the column: tiled, with a chrome band every two metres
    mb.cylinder(0, 0, 0, 0.55, H, 14, 'tile_white', { color: 0xf4fbff });
    for (let y = 1.8; y < H; y += 2.1) mb.cylinder(0, y, 0, 0.57, 0.06, 14, 'chrome');
    // the stair: tiled treads spiralling round it, a chrome handrail on posts
    const N = 26;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2.6, y = (i / N) * H;
      mb.push().translate(0, y, 0).rotateY(-a);
      mb.box(0.82, 0, 0, 0.56, 0.1, 0.34, 'tile_pool', { color: 0xffffff });
      mb.box(1.12, 0.05, 0, 0.04, 0.9, 0.04, 'chrome');
      mb.pop();
      if (i > 0) {
        const a0 = ((i - 1) / N) * Math.PI * 2.6, y0 = ((i - 1) / N) * H;
        rod(mb, [Math.cos(-a0) * 1.12, y0 + 0.95, -Math.sin(-a0) * 1.12], [Math.cos(-a) * 1.12, y + 0.95, -Math.sin(-a) * 1.12], 0.022, 'chrome');
      }
    }
    // the platform: a tiled deck with a rubber mat, chrome rails, the gap where the slide begins (north: the mouth
    // sits on that side of the platform and opens south, back over it)
    mb.cylinder(0, H, 0, 1.0, 0.16, 16, 'tile_pool_blue', { color: 0xffffff, caps: true });
    mb.cylinder(0, H + 0.16, 0, 0.85, 0.02, 16, 'rubber_mat', { color: 0x4a7a8a, caps: true });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      if (a > 4.15 && a < 5.3) continue;
      const a1 = ((i + 1) / 14) * Math.PI * 2;
      rod(mb, [Math.cos(a) * 0.98, H + 0.16, Math.sin(a) * 0.98], [Math.cos(a) * 0.98, H + 1.1, Math.sin(a) * 0.98], 0.024, 'chrome');
      if (!(a1 > 4.15 && a1 < 5.3)) rod(mb, [Math.cos(a) * 0.98, H + 1.1, Math.sin(a) * 0.98], [Math.cos(a1) * 0.98, H + 1.1, Math.sin(a1) * 0.98], 0.026, 'chrome');
    }
    // a lifeguard's whistle hanging off the rail, and the yellow enamel height plate
    mb.box(-0.9, H + 0.9, 0.2, 0.04, 0.08, 0.02, 'plastic_yellow');
    mb.box(0, 1.2, 0.57, 0.3, 0.3, 0.02, { south: 'dp_plate', all: 'metal_painted_green' }, { fit: { south: true } });
  },
});

// ---------------------------------------------------------------- the dive cage: three wire lockers with the kit on hooks
defObj({
  key: 'dp_dive_cage', name: 'Dive Cage', height: 2.0, block: 'solid', movable: 0, sound: 'metal', hp: 400,
  container: { capacity: 12, kind: 'locker', loot: 'dp_kit_mask' },
  desc: 'A wire-mesh locker painted Institute green, the enamel plate on it a diver\'s mask on yellow. Behind the mesh, on brass hooks: rubber, glass, a steel bottle. The padlock hangs open.',
  tags: [...T, 'locker', 'dive'],
  model: (mb) => {
    const W = 0.94, D = 0.5, H = 1.96;
    mb.box(0, 0, -0.2, W, 0.08, D, 'metal_dark', { color: 0x2a3a2a });
    // the frame
    for (const x of [-W / 2, W / 2]) for (const z of [-0.45, 0.05]) mb.box(x, 0.08, z, 0.05, H - 0.08, 0.05, 'metal_painted_green');
    mb.box(0, H - 0.04, -0.2, W + 0.05, 0.06, D + 0.05, 'metal_painted_green');
    mb.box(0, 0.08, -0.45, W, H - 0.1, 0.02, 'metal_painted_green', { color: 0xc8d8c0 });
    // the mesh front and sides
    mb.box(0, 0.1, 0.05, W - 0.05, H - 0.18, 0.01, 'dp_mesh', { color: 0xffffff });
    for (const x of [-W / 2, W / 2]) mb.box(x, 0.1, -0.2, 0.01, H - 0.18, D - 0.05, 'dp_mesh', { color: 0xffffff });
    // the kit behind the mesh: a yellow tank on a strap, a mask on a hook, a pair of fins standing up
    mb.cylinder(-0.22, 0.25, -0.22, 0.09, 0.62, 12, 'plastic_yellow', { color: 0xf0c020, caps: true, rTop: 0.085 });
    mb.cylinder(-0.22, 0.88, -0.22, 0.035, 0.08, 8, 'chrome', { caps: true });
    mb.box(-0.22, 0.95, -0.22, 0.12, 0.04, 0.05, 'metal_dark');
    mb.cylinder(0.18, 1.42, -0.3, 0.075, 0.05, 12, 'rubber_black', { caps: true });
    mb.cylinder(0.18, 1.45, -0.27, 0.06, 0.02, 12, 'glass', { color: 0x9adcf0, caps: true });
    for (const s of [-1, 1]) mb.box(0.18 + s * 0.06, 0.1, -0.15, 0.09, 0.5, 0.02, 'rubber_black', { color: 0x1a3a6a });
    // the plate and an open padlock
    mb.box(0, 1.62, 0.06, 0.22, 0.22, 0.012, { south: 'dp_plate', all: 'metal_painted_green' }, { fit: { south: true } });
    mb.box(0.4, 1.0, 0.08, 0.05, 0.06, 0.02, 'metal_brass');
  },
});

// ---------------------------------------------------------------- the Outfall: the way out of the Deep
defObj({
  key: 'dp_outfall', name: 'The Outfall', w: 3, d: 2, height: 3.2, block: 'solid', movable: 0, sound: 'metal', hp: 99999,
  desc: 'A concrete culvert three metres across, its grille torn away and lying in the silt. The current pulls into it, gently, and far up it there is a grey light that might be a sky.',
  tags: [...T, 'pipe'],
  model: (mb) => {
    // the headwall and the barrel: a ring of concrete with weed hanging from the lip
    mb.box(0, 0, -0.55, 3.0, 3.1, 0.6, 'dp_culvert', { color: 0xc8ccc0 });
    mb.push().translate(0, 1.45, -0.2).rotateX(Math.PI / 2);
    mb.cylinder(0, -0.2, 0, 1.3, 0.75, 22, 'dp_culvert', { color: 0xa8ac9c });
    mb.cylinder(0, -0.21, 0, 1.08, 0.78, 22, 'metal_dark', { color: 0x0a0c0e, caps: true });
    mb.pop();
    // the torn grille leaning in the silt
    for (let i = 0; i < 7; i++) rod(mb, [-0.9 + i * 0.3, 0.02, 0.5], [-0.8 + i * 0.3, 0.6 + (i % 2) * 0.1, 0.9], 0.03, 'metal_rusty');
    rod(mb, [-0.95, 0.3, 0.68], [1.0, 0.36, 0.7], 0.035, 'metal_rusty');
    // weed: long dark ribbons off the lip
    for (let i = 0; i < 9; i++) { const x = -1.2 + i * 0.3; mb.box(x, 2.0 + ph(i, 1, 761) * 0.6, -0.2, 0.06, 0.8 + ph(i, 2, 761) * 0.5, 0.01, 'decal_mold', { color: 0x4a6a2a }); }
  },
});

// ---------------------------------------------------------------- the Dolphin's larder
defObj({
  key: 'dp_larder', name: 'Bones', w: 2, d: 1, height: 0.5, block: 'none', movable: 0, sound: 'wood', hp: 60,
  desc: 'A drift of picked bones against the tile: long jaws with rows of little conical teeth, a ribcage like a basket, a tail fluke with the meat gone from it. Dolphin. All of them dolphin. Some of the bite marks are dolphin too.',
  tags: [...T, 'bones', 'remains'],
  model: (mb) => {
    // a ribcage on its side
    for (let i = 0; i < 7; i++) {
      const x = -0.6 + i * 0.13;
      for (let k = 0; k < 5; k++) {
        const a0 = (k / 5) * Math.PI, a1 = ((k + 1) / 5) * Math.PI, r = 0.28 - Math.abs(i - 3) * 0.03;
        rod(mb, [x, 0.05 + Math.sin(a0) * r, Math.cos(a0) * r * 0.8], [x, 0.05 + Math.sin(a1) * r, Math.cos(a1) * r * 0.8], 0.018, 'dp_bone');
      }
    }
    rod(mb, [-0.75, 0.06, 0], [0.4, 0.06, 0], 0.03, 'dp_bone');
    // the long jaw with its teeth
    rod(mb, [0.45, 0.03, -0.25], [0.95, 0.03, -0.3], 0.025, 'dp_bone'); rod(mb, [0.45, 0.03, -0.15], [0.95, 0.03, -0.3], 0.025, 'dp_bone');
    for (let i = 0; i < 9; i++) mb.cylinder(0.5 + i * 0.05, 0.05, -0.22 - i * 0.008, 0.006, 0.025, 4, 'dp_bone');
    // a skull, the blowhole socket on top
    mb.sphere(0.35, 0.12, -0.2, 0.13, 8, 6, 'dp_bone', { sy: 0.75 });
    // the fluke
    mb.push().translate(-0.85, 0.02, 0.2).rotateY(0.4);
    mb.box(0, 0, 0, 0.12, 0.02, 0.5, 'dp_bone', { color: 0xd8c8b0 });
    mb.pop();
  },
});
