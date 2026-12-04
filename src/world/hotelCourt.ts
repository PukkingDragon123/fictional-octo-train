// THE COURTYARD (round 33): the view the Halcyon is known for. Under the long windows of
// the Courtyard Gallery (src/world/gen/z_hotel.ts, z.meta.court) the floor stops and a
// lightwell drops away: four storeys of cream stucco and windows, deeper than the
// hotel has floors, to a courtyard nobody can get down to. At the bottom, in sunlight
// that has no business reaching that far down, a turquoise pool with its loungers set
// out in rows, striped umbrellas, palms in terracotta pots. Nobody is ever down there.
//   the diorama   real geometry in the void tiles (unlit, baked sun and shade, no fog,
//                 not darkened by the fog of war). The sides facing away from the iso
//                 eye are culled by their own winding; everything above the gallery
//                 floor, the far walls' upper storeys and the sky, shows to the
//                 first-person eye only.
//   "Look out"    on any gallery window (the context menu): the unit steps up to the
//                 glass and looks down into it (a first-person shot, src/game/cine).
import * as THREE from 'three';
import { G } from '../game/G';
import { bus } from '../core/events';
import { atlas } from '../gfx/atlas';
import { addTextureModule } from '../gfx/textures/index';
import { worldMaterial } from '../gfx/materials';
import { ModelBuilder } from '../gfx/modelBuilder';
import { ph } from '../gfx/pixel';
import type { Zone } from './zone';
import type { Player } from '../entities/player';
import type { MenuOption } from '../ui/ui';

export interface Court { x0: number; x1: number; y0: number; y1: number; depth: number; sill: number }

// ---------------------------------------------------------------- the textures
addTextureModule(() => {
  const A = atlas();
  // cream stucco: a fine trowelled grain, a few hairline cracks, the odd darker patch where it was made good
  A.add('hc_stucco', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const n = ph(x, y, 7701), m = ph(x >> 2, y >> 3, 7702);
      pc.set(x, y, n < 0.06 ? 0xd2c2a0 : m < 0.18 ? 0xe2d4b4 : n < 0.55 ? 0xece0c4 : n < 0.93 ? 0xf2e8d0 : 0xfaf2e0);
    }
    for (let i = 0; i < 3; i++) { let x = ph(i, 1, 7703) * 32, y = ph(i, 2, 7703) * 32; for (let s = 0; s < 9; s++) { pc.blend(Math.floor(x), Math.floor(y), 0xa89878, 0.6); x += ph(i, s, 7704) - 0.3; y += 1; } }
  });
  // a window bay (sill at the bottom of the picture): moulded surround, the glass, curtains
  const win = (pc: import('../gfx/pixel').PixelCanvas, kind: number) => {
    const W = 24, H = 32;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pc.set(x, y, 0xf6eedc);
    // the surround: a raised frame with a keystone, shadowed on its lower inner edge
    pc.rect(1, 1, W - 2, H - 4, 0xe4d6b6); pc.rect(3, 3, W - 6, H - 8, 0x4a3a2a);
    pc.rect(W / 2 - 2, 0, 4, 3, 0xe8dcc0);
    const gx0 = 4, gy0 = 4, gx1 = W - 5, gy1 = H - 6;
    for (let y = gy0; y <= gy1; y++) for (let x = gx0; x <= gx1; x++) {
      const k = (y - gy0) / (gy1 - gy0);
      let c: number;
      if (kind === 0) c = k < 0.5 ? 0x8ab0c0 : 0x6a92a8;             // dark: the sky in the glass
      else if (kind === 1) c = k < 0.35 ? 0xfff0c0 : 0xf2c878;       // lit: lamps on inside, warm
      else c = 0xd8c8a8;                                             // drawn: net curtains
      pc.set(x, y, c);
    }
    if (kind === 0) { for (let i = 0; i < 6; i++) pc.set(gx0 + 2 + i, gy0 + 1 + i, 0xc8e0ea); for (let i = 0; i < 4; i++) pc.set(gx0 + 7 + i, gy0 + 1 + i, 0xb8d4e0); }
    if (kind === 1) {
      // the curtains tied back either side, a lampshade glowing low in the room
      for (let y = gy0; y <= gy1; y++) { const w = 2 + Math.floor(((y - gy0) / (gy1 - gy0)) * 2); for (let i = 0; i < w; i++) { pc.set(gx0 + i, y, 0xb04a3a); pc.set(gx1 - i, y, 0xb04a3a); } }
      pc.rect(W / 2 - 2, gy1 - 6, 4, 3, 0xfff8e0); pc.rect(W / 2 - 1, gy1 - 3, 2, 3, 0x6a4a2a);
    }
    if (kind === 2) for (let y = gy0; y <= gy1; y++) for (let x = gx0; x <= gx1; x++) if ((x + y) % 3 === 0) pc.blend(x, y, 0xa89878, 0.35);
    // glazing bars
    for (let y = gy0; y <= gy1; y++) pc.set(W / 2 - 1, y, 0xf0e8d8);
    for (let x = gx0; x <= gx1; x++) { pc.set(x, Math.floor((gy0 + gy1) / 2), 0xf0e8d8); }
    // the sill
    pc.rect(1, H - 4, W - 2, 2, 0xfaf4e6); pc.hline(1, W - 2, H - 2, 0xb8a888);
  };
  A.add('hc_win_dark', 24, 32, (pc) => win(pc, 0));
  A.add('hc_win_lit', 24, 32, (pc) => win(pc, 1));
  A.add('hc_win_net', 24, 32, (pc) => win(pc, 2));
  // the pool: deep turquoise with the sun's caustic net on it, lane tiles faint under the water
  A.add('hc_pool', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const u = x / 32, v = y / 32;
      const a = Math.sin((u * 2 + Math.sin(v * 6.283) * 0.18) * 6.283 * 2), b = Math.sin((v * 2 + Math.sin(u * 6.283 * 2) * 0.15) * 6.283 * 2);
      const net = Math.max(0, 1 - Math.abs(a * b) * 6);
      let c = ph(x, y, 7711) < 0.5 ? 0x1aa6b8 : 0x20b0c2;
      if (net > 0.55) c = 0x9af0ee; else if (net > 0.3) c = 0x5ad4dc;
      if (x === 15 || x === 16) c = net > 0.3 ? 0x4ab8c8 : 0x1688a0;
      pc.set(x, y, c);
    }
  });
  // white glazed tile (the coping and the pool's lip)
  A.add('hc_tile', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pc.set(x, y, x % 8 === 0 || y % 8 === 0 ? 0xbcc8c8 : ph(x, y, 7721) < 0.15 ? 0xeef4f2 : 0xfafcfa); });
  // travertine paving in big slabs
  A.add('hc_paving', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const n = ph(x, y, 7731), m = ph(x >> 3, y >> 2, 7732);
      pc.set(x, y, x % 16 === 0 || y % 16 === 0 ? 0xbca888 : n < 0.1 ? 0xd8c8a6 : m < 0.3 ? 0xe6d8b8 : 0xeee2c6);
      if (ph(x, y, 7733) < 0.03) pc.set(x, y, 0xc8b490);
    }
  });
  // a lounger's white slats, a striped umbrella, a terracotta pot, a palm trunk, palm fronds (cut out)
  A.add('hc_slats', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pc.set(x, y, y % 4 === 3 ? 0xb8bcbc : 0xf4f6f4); });
  A.add('hc_stripe', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pc.set(x, y, (x >> 2) % 2 ? 0xf6f0e4 : 0xc83a34); });
  A.add('hc_terracotta', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pc.set(x, y, y < 3 ? 0xd07a4a : ph(x, y, 7741) < 0.2 ? 0xa85a32 : 0xbc6a3c); });
  A.add('hc_trunk', 8, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) pc.set(x, y, y % 3 === 0 ? 0x6a5236 : (x + y) % 4 === 0 ? 0x9a7a52 : 0x846842); });
  A.add('hc_frond', 32, 16, (pc) => {
    pc.clear();
    for (let x = 0; x < 32; x++) {
      const w = Math.sin((x / 31) * Math.PI) * 6.5;
      pc.set(x, 8, 0x5a7a2a);
      for (let d = 1; d <= w; d++) if ((x + d) % 2 === 0 || d < 2) { pc.set(x, 8 - d, d > w - 1.2 ? 0x3a6a24 : 0x4e8a2e); pc.set(x, 8 + d, d > w - 1.2 ? 0x2e5a1e : 0x427a28); }
    }
  });
  A.add('hc_sky', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) pc.set(x, y, 0xf6f2e8); });
  A.add('hc_iron', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) pc.set(x, y, ph(x, y, 7751) < 0.3 ? 0x2a2e30 : 0x3a4044); });
});

// ---------------------------------------------------------------- the build
const SUN = 0xfff4dc, SHADE = 0x9aa8bc;
const mul = (c: number, k: number) => { const r = Math.min(255, ((c >> 16) & 255) * k), g = Math.min(255, ((c >> 8) & 255) * k), b = Math.min(255, (c & 255) * k); return (r << 16) | (g << 8) | b; };
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** one facade: a plane at `at` (x for 'e'/'w', z for 'n'/'s') running a0..a1, from y0 to y1, its face toward the courtyard */
function facade(lo: ModelBuilder, hi: ModelBuilder, side: 'n' | 's' | 'e' | 'w', at: number, a0: number, a1: number, y0: number, y1: number, lit: boolean, skipStorey: number | null) {
  // the in-plane axis u (so that u x up = the face's normal) and the normal
  const n = side === 'n' ? [0, 0, 1] : side === 's' ? [0, 0, -1] : side === 'w' ? [1, 0, 0] : [-1, 0, 0];
  const P = (u: number, y: number, off = 0): number[] => {
    if (side === 'n') return [u, y, at + off];
    if (side === 's') return [u, y, at - off];
    if (side === 'w') return [at + off, y, u];
    return [at - off, y, u];
  };
  // corners CCW from the front: the u direction runs left to right as seen from the courtyard
  const L = side === 'n' || side === 'e' ? a0 : a1, R = side === 'n' || side === 'e' ? a1 : a0;
  const W = Math.abs(a1 - a0), nb = Math.max(1, Math.round(W / 3)), bw = W / nb;
  const ns = Math.round((y1 - y0) / 3);
  const base = lit ? SUN : SHADE;
  const quad = (mb: ModelBuilder, ua: number, ub: number, ya: number, yb: number, off: number, tex: string, col: number, ur = 1, vr = 1) =>
    mb.quadRaw([P(ua, ya, off), P(ub, ya, off), P(ub, yb, off), P(ua, yb, off)], [[0, 0], [ur, 0], [ur, vr], [0, vr]], tex, col, 1, 0, 0, n);
  const box = (mb: ModelBuilder, ua: number, ub: number, ya: number, h: number, depth: number, col: number, tex = 'hc_stucco') => {
    const c0 = P(Math.min(ua, ub), ya, 0), c1 = P(Math.max(ua, ub), ya, depth);
    const x0 = Math.min(c0[0], c1[0]), x1 = Math.max(c0[0], c1[0]), z0 = Math.min(c0[2], c1[2]), z1 = Math.max(c0[2], c1[2]);
    mb.box((x0 + x1) / 2, ya, (z0 + z1) / 2, Math.max(0.02, x1 - x0), h, Math.max(0.02, z1 - z0), tex, { color: col, bevel: 0 } as never);
  };
  const dir = R > L ? 1 : -1;
  for (let s = 0; s < ns; s++) {
    const ya = y0 + s * 3, yb = ya + 3;
    const mb = yb <= 0.01 ? lo : hi;
    // ambient occlusion down the well: the lower storeys are dimmer, the bottom one dimmest
    const ao = 0.66 + 0.34 * Math.min(1, (ya - y0) / Math.max(3, (Math.min(0, y1) - y0)));
    const col = mul(base, ya >= 0 ? 1 : ao);
    for (let b = 0; b < nb; b++) {
      const ua = L + dir * b * bw, ub = ua + dir * bw;
      quad(mb, ua, ub, ya, yb, 0, 'hc_stucco', col, bw / 2, 1.5);
      if (skipStorey !== null && s === skipStorey) continue;
      // a window in every bay: most dark (the sky in them), some lit, some with the nets drawn
      const h = hash(b * 7 + (side.charCodeAt(0) & 15), s * 13 + at);
      const tex = h < 0.18 ? 'hc_win_lit' : h < 0.42 ? 'hc_win_net' : 'hc_win_dark';
      const cx = ua + dir * bw / 2;
      quad(mb, cx - dir * 0.7, cx + dir * 0.7, ya + 0.55, ya + 2.45, 0.03, tex, mul(col, tex === 'hc_win_lit' ? 1.08 : 1));
      box(mb, cx - 0.82, cx + 0.82, ya + 0.48, 0.08, 0.16, mul(col, 1.02));
    }
    // the floor band (a moulded string course) at each storey line, and the cornice on top
    box(mb, a0, a1, ya - 0.06, 0.16, 0.12, mul(col, 1.05));
  }
  if (y1 > 0.01) { box(hi, a0, a1, y1 - 0.25, 0.25, 0.4, mul(base, 1.06)); box(hi, a0, a1, y1, 0.12, 0.55, mul(base, 0.92)); }
}

function lounger(mb: ModelBuilder, x: number, y: number, z: number, rot: number, col: number, towel: number | null) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(rot);
  for (const [lx, lz] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) mb.box(lx, 0, lz, 0.05, 0.3, 0.05, 'hc_iron', { color: mul(col, 0.9) });
  mb.box(0, 0.3, 0.1, 0.68, 0.06, 1.5, 'hc_slats', { color: col });
  mb.push(); mb.translate(0, 0.33, -0.65); mb.rotateX(-0.85); mb.box(0, 0, -0.32, 0.68, 0.05, 0.66, 'hc_slats', { color: col }); mb.pop();
  if (towel !== null) mb.box(0, 0.36, 0.25, 0.5, 0.03, 0.9, 'hc_stripe', { color: towel });
  mb.pop();
}
function umbrella(mb: ModelBuilder, x: number, y: number, z: number, col: number) {
  mb.cylinder(x, y, z, 0.035, 2.3, 6, 'hc_iron', { color: col });
  mb.cylinder(x, y + 1.95, z, 1.25, 0.45, 12, 'hc_stripe', { rTop: 0.04, color: col });
  mb.cylinder(x, y + 1.88, z, 1.25, 0.08, 12, 'hc_stripe', { color: mul(col, 0.85) });
}
function palm(mb: ModelBuilder, leaves: ModelBuilder, x: number, y: number, z: number, h: number, lean: number, seed: number, col: number) {
  mb.cylinder(x, y, z, 0.42, 0.6, 10, 'hc_terracotta', { rTop: 0.5, color: col });
  mb.cylinder(x, y + 0.6, z, 0.52, 0.08, 10, 'hc_terracotta', { color: mul(col, 1.05) });
  let px = x, pz = z, py = y + 0.6;
  const ang = seed * 6.283;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const k = (i + 1) / segs, nx = x + Math.cos(ang) * lean * k * k, nz = z + Math.sin(ang) * lean * k * k, ny = y + 0.6 + h * k;
    const r = 0.13 - i * 0.012;
    mb.push(); mb.translate(px, py, pz);
    const dx = nx - px, dy = ny - py, dz = nz - pz, l = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l));
    mb.matrix(new THREE.Matrix4().makeRotationFromQuaternion(q));
    mb.cylinder(0, 0, 0, r, l + 0.04, 7, 'hc_trunk', { rTop: r - 0.012, color: col });
    mb.pop();
    px = nx; py = ny; pz = nz;
  }
  // the crown: fronds arching out and down
  for (let i = 0; i < 9; i++) {
    const a = ang + (i / 9) * 6.283 + hash(seed * 9, i) * 0.4, len = 1.9 + hash(i, seed) * 0.5, droop = 0.55 + hash(seed, i * 3) * 0.4;
    const ca = Math.cos(a), sa = Math.sin(a), w = 0.42;
    const tip = [px + ca * len, py - droop, pz + sa * len], mid = [px + ca * len * 0.5, py + 0.18, pz + sa * len * 0.5];
    const sx = -sa * w, sz = ca * w;
    leaves.quadRaw([[px - sx * 0.3, py, pz - sz * 0.3], [mid[0] - sx, mid[1], mid[2] - sz], [mid[0] + sx, mid[1], mid[2] + sz], [px + sx * 0.3, py, pz + sz * 0.3]], [[0, 0], [0.5, 0], [0.5, 1], [0, 1]], 'hc_frond', col);
    leaves.quadRaw([[mid[0] - sx, mid[1], mid[2] - sz], [tip[0], tip[1], tip[2]], [tip[0], tip[1], tip[2]], [mid[0] + sx, mid[1], mid[2] + sz]], [[0.5, 0], [1, 0.5], [1, 0.5], [0.5, 1]], 'hc_frond', col);
  }
}

interface Built { root: THREE.Group; lo: THREE.Group; hi: THREE.Group; glints: THREE.Mesh | null; zone: string }
let built: Built | null = null;

export function buildCourt(c: Court): Built {
  const X0 = c.x0, X1 = c.x1 + 1, Z0 = c.y0, Z1 = c.y1 + 1, D = -c.depth, TOP = 9;
  const lo = new ModelBuilder(), hi = new ModelBuilder(), leaves = new ModelBuilder();
  // ---- the four walls of the well (the north one is the hotel's own face, under the gallery's windows)
  facade(lo, hi, 'n', Z0 + 0.03, X0, X1, D, 0, true, null);
  facade(lo, hi, 'w', X0, Z0, Z1, D, TOP, true, null);
  facade(lo, hi, 's', Z1, X0, X1, D, TOP, false, null);
  facade(lo, hi, 'e', X1, Z0, Z1, D, TOP, false, null);
  // ---- the floor: travertine slabs; the sun comes in high from the south-east, so the south and east walls
  // throw a band of shade along their feet (and nothing else down there throws anything)
  const pool = { x0: X0 + 7, x1: X1 - 7, z0: Z0 + 4, z1: Z0 + 18 };
  const shaded = (x: number, z: number) => z > Z1 - 6.5 + Math.max(0, (x - X1 + 9) * 0.5) || x > X1 - 5.5 + Math.max(0, (z - Z1 + 9) * 0.4);
  for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) {
    const inPool = x >= pool.x0 && x < pool.x1 && z >= pool.z0 && z < pool.z1;
    const sh = shaded(x + 0.5, z + 0.5);
    // contact shade at the foot of the walls
    const edge = Math.min(x - X0, X1 - 1 - x, z - Z0, Z1 - 1 - z);
    const k = (sh ? 1 : 1) * (edge === 0 ? 0.78 : edge === 1 ? 0.9 : 1);
    if (inPool) {
      lo.quadRaw([[x, D - 0.18, z + 1], [x + 1, D - 0.18, z + 1], [x + 1, D - 0.18, z], [x, D - 0.18, z]], [[x / 3, z / 3 + 1 / 3], [x / 3 + 1 / 3, z / 3 + 1 / 3], [x / 3 + 1 / 3, z / 3], [x / 3, z / 3]], 'hc_pool', mul(sh ? 0xb8d0e0 : 0xffffff, k), 1, 0, 0, [0, 1, 0]);
    } else {
      lo.quadRaw([[x, D, z + 1], [x + 1, D, z + 1], [x + 1, D, z], [x, D, z]], [[x / 2, (z + 1) / 2], [(x + 1) / 2, (z + 1) / 2], [(x + 1) / 2, z / 2], [x / 2, z / 2]], 'hc_paving', mul(sh ? SHADE : SUN, k), 1, 0, 0, [0, 1, 0]);
    }
  }
  // the coping round the pool, a step down to the water
  const cope = (x: number, z: number, w: number, d: number) => lo.box(x, D - 0.18, z, w, 0.22, d, 'hc_tile', { color: shaded(x, z) ? SHADE : 0xffffff, bevel: 0 } as never);
  cope((pool.x0 + pool.x1) / 2, pool.z0 - 0.2, pool.x1 - pool.x0 + 0.8, 0.4);
  cope((pool.x0 + pool.x1) / 2, pool.z1 + 0.2, pool.x1 - pool.x0 + 0.8, 0.4);
  cope(pool.x0 - 0.2, (pool.z0 + pool.z1) / 2, 0.4, pool.z1 - pool.z0);
  cope(pool.x1 + 0.2, (pool.z0 + pool.z1) / 2, 0.4, pool.z1 - pool.z0);
  // ladders and the diving board
  for (const [lx, lz, f] of [[pool.x0 + 1.5, pool.z0, 1], [pool.x1 - 1.5, pool.z1, -1]] as const) {
    for (const s of [-0.25, 0.25]) {
      lo.cylinder(lx + s, D - 0.2, lz + f * 0.12, 0.025, 1.05, 6, 'hc_tile', { color: 0xdfe6ea });
      lo.push(); lo.translate(lx + s, D + 0.85, lz - f * 0.1); lo.rotateX(f * 1.2); lo.cylinder(0, 0, 0, 0.025, 0.45, 6, 'hc_tile', { color: 0xdfe6ea }); lo.pop();
    }
  }
  const mid = (pool.x0 + pool.x1) / 2;
  lo.box(mid, D, pool.z1 + 0.6, 0.7, 0.45, 0.8, 'hc_tile', { color: 0xe0e4e4 });
  lo.box(mid, D + 0.45, pool.z1 - 0.6, 0.55, 0.08, 3.2, 'hc_tile', { color: 0xf4f8f8 });
  // the loungers in rows, perfectly spaced, each with its towel folded the same way; striped umbrellas between
  const towels = [0x3a7ac8, 0xf0f0f0, 0xe8b830];
  for (let i = 0; i < 7; i++) {
    const z = pool.z0 + 0.8 + i * 2;
    for (const [x, rot] of [[pool.x0 - 2.2, 0], [pool.x1 + 2.2, 0]] as const) {
      const col = shaded(x, z) ? SHADE : 0xffffff;
      lounger(lo, x, D, z, rot, col, towels[(i + (x > mid ? 1 : 0)) % 3]);
      if (i % 2 === 1) umbrella(lo, x + (x > mid ? 1.1 : -1.1), D, z + 1, col);
    }
  }
  for (let i = 0; i < 6; i++) { const x = pool.x0 + 2 + i * 3.2, z = pool.z1 + 3.2; lounger(lo, x, D, z, Math.PI, shaded(x, z) ? SHADE : 0xffffff, i % 2 ? null : towels[i % 3]); }
  // palms in the four corners of the pool deck
  let sd = 0;
  for (const [x, z] of [[pool.x0 - 3.5, pool.z0 - 2], [pool.x1 + 3.5, pool.z0 - 2], [pool.x0 - 3.5, pool.z1 + 1.5], [pool.x1 + 3.5, pool.z1 + 1.5], [X0 + 2, Z1 - 2.5], [X1 - 2.5, Z1 - 2.5]] as const) {
    palm(lo, leaves, x, D, z, 4.6 + hash(sd, 3) * 1.6, 0.7, hash(sd++, 7), shaded(x, z) ? SHADE : 0xffffff);
  }
  // ---- the sky over the well (the first-person eye only): flat, pale, bright, no sun in it anywhere
  const S = 0xffffff;
  const skyY = TOP + 14;
  hi.quadRaw([[X0 - 30, skyY, Z0 - 20], [X1 + 30, skyY, Z0 - 20], [X1 + 30, skyY, Z1 + 30], [X0 - 30, skyY, Z1 + 30]], [[0, 0], [1, 0], [1, 1], [0, 1]], 'hc_sky', S, 1, 0, 0, [0, -1, 0]);
  for (const [a, b] of [[[X1 + 30, Z1 + 30], [X0 - 30, Z1 + 30]], [[X1 + 30, Z0 - 20], [X1 + 30, Z1 + 30]], [[X0 - 30, Z1 + 30], [X0 - 30, Z0 - 20]]] as const) {
    hi.quadRaw([[a[0], TOP - 2, a[1]], [b[0], TOP - 2, b[1]], [b[0], skyY, b[1]], [a[0], skyY, a[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], 'hc_sky', 0xf0eadc, 1, 0, 0);
  }
  // roofs beyond the far walls: lead flashing and chimney stacks against the sky
  for (let i = 0; i < 9; i++) {
    const x = X0 + 2 + i * 4.1, h = 1.4 + hash(i, 5) * 1.6;
    hi.box(x, TOP + 0.12, Z1 + 1.5 + hash(i, 9) * 2, 0.9, h, 0.7, 'hc_stucco', { color: mul(SHADE, 0.92), bevel: 0 } as never);
  }
  const mat = worldMaterial({ unlit: true, noVis: true, noFog: true, outline: 0 } as never);
  const leafMat = worldMaterial({ unlit: true, noVis: true, noFog: true, outline: 0, alphaTest: 0.5, doubleSide: true } as never);
  const mk = (mb: ModelBuilder, m: THREE.Material) => { const o = new THREE.Mesh(mb.build(), m); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.matrixAutoUpdate = false; o.updateMatrix(); return o; };
  const root = new THREE.Group(), lg = new THREE.Group(), hg = new THREE.Group();
  root.name = 'hotelCourt';
  lg.add(mk(lo, mat), mk(leaves, leafMat)); hg.add(mk(hi, mat));
  root.add(lg, hg);
  // glints on the water: a few sparks of sun that come and go
  const gm = new ModelBuilder();
  for (let i = 0; i < 26; i++) {
    const x = pool.x0 + 0.5 + hash(i, 1) * (pool.x1 - pool.x0 - 1), z = pool.z0 + 0.5 + hash(i, 2) * (pool.z1 - pool.z0 - 1);
    if (shaded(x, z)) continue;
    const s = 0.05 + hash(i, 3) * 0.06;
    gm.quadRaw([[x - s, D - 0.16, z + s], [x + s, D - 0.16, z + s], [x + s, D - 0.16, z - s], [x - s, D - 0.16, z - s]], [[0, 0], [1, 0], [1, 1], [0, 1]], 'hc_sky', 0xffffff, 1, 0, 0, [0, 1, 0]);
  }
  const glints = new THREE.Mesh(gm.build(), worldMaterial({ unlit: true, noVis: true, noFog: true, outline: 0, transparent: true, additive: true } as never));
  glints.frustumCulled = false;
  lg.add(glints);
  return { root, lo: lg, hi: hg, glints, zone: '' };
}

// ---------------------------------------------------------------- the scene side
let installed = false;
let eyeOn: () => boolean = () => false;
function onZone(z: Zone | null | undefined) {
  if (built) { built.root.removeFromParent(); }
  const c = z?.meta?.court as Court | undefined;
  if (!z || !c || !G.pr?.scene) return;
  if (!built) { built = buildCourt(c); built.zone = z.key; }
  G.pr.scene.add(built.root);
}
function install() {
  const g = G as unknown as { addSystem?: (s: { name: string; update: (dt: number) => void; onZoneChange?: (z: Zone) => void }) => void; pr?: { scene?: THREE.Scene }; view?: { zone?: Zone } };
  if (installed || !g?.addSystem || !g.pr?.scene) return;
  installed = true;
  import('../fp/eye').then((m) => { eyeOn = m.eyeActive; }).catch(() => { /* no eye */ });
  let t = 0;
  g.addSystem({
    name: 'hotelCourt',
    update: (dt: number) => {
      if (!built || !built.root.parent) return;
      const here = G.view?.zone?.key === built.zone;
      built.root.visible = here;
      if (!here) return;
      built.hi.visible = eyeOn();
      t += dt;
      if (built.glints) { const m = built.glints.material as THREE.Material & { opacity: number }; m.opacity = 0.55 + 0.45 * Math.sin(t * 3.1) * Math.sin(t * 1.7 + 1); }
    },
    onZoneChange: (z: Zone) => onZone(z),
  });
  onZone(g.view?.zone);
}
bus.on('enterZone', (z: Zone) => { if (!installed) install(); else if (z?.meta?.court && (!built || !built.root.parent)) onZone(z); });

// ---------------------------------------------------------------- "Look out"
const SAY = ['The building has three floors.', 'Count them.', 'Somebody has turned the loungers down.'];
export function lookOut(p: Player, wx: number, court: Court) {
  Promise.all([import('../game/cine/engine'), import('../fp/eye')]).then(([{ playCine, ease: ez }, { eyeCamera }]) => {
    // the far walls and the sky are further off than the eye usually draws
    const cam = eyeCamera(), far0 = cam.far;
    const restore = () => { cam.far = far0; cam.updateProjectionMatrix(); };
    playCine({ name: 'courtyard', pitch: 8, who: 'Dr. Calder', onEnd: restore }, (c) => (function* () {
      cam.far = 160; cam.updateProjectionMatrix();
      yield c.eyeUp();
      // up to the glass, square to it
      c.walk(wx + 0.5, court.sill - 0.42, 0.9);
      c.face(Math.PI / 2, 0.9);
      yield c.sleep(0.9);
      c.sfx('water_lap', 0.35); c.sfx('birds_dream', 0.3);
      // the look down: over the sill, into the well, onto the water
      c.ease('pitch', 44, 2.6, ez); c.ease('fov', 52, 3.2, ez); c.ease('fwd', 0.12, 1.2, ez);
      yield c.sleep(2.4);
      c.ease('yaw', -14, 2.4, ez);
      c.say(SAY[0]);
      yield c.sleep(2.4);
      c.ease('yaw', 16, 3.2, ez);
      c.ease('pitch', 28, 3.2, ez);
      c.say(SAY[1]);
      yield c.sleep(3.0);
      c.sfx('sting_low', 0.35);
      c.ease('pitch', 52, 2.2, ez); c.ease('yaw', 0, 2.2, ez); c.ease('fov', 44, 2.2, ez);
      c.say(SAY[2]);
      yield c.sleep(2.8);
      c.ease('pitch', 0, 0.8); c.ease('fov', 62, 0.8); c.ease('fwd', 0, 0.8);
      yield c.sleep(0.8);
    })());
  }).catch(() => { /* no cine */ });
}

bus.on('worldMenu', (p: Player, t: { kind?: string; x?: number; y?: number; side?: number; edge?: { kind?: string } }, opts: MenuOption[]) => {
  try {
    if (!p?.isLocal || p.zoneKey !== 'hotel' || t?.kind !== 'edge' || t.edge?.kind !== 'window') return;
    const z = G.zones?.get('hotel') as Zone | undefined;
    const c = z?.meta?.court as Court | undefined;
    if (!c || t.y !== c.sill || t.side !== 0 || (t.x ?? -1) < c.x0 || (t.x ?? 99) > c.x1) return;
    opts.unshift({ label: 'Look out', action: () => lookOut(p, t.x!, c) });
  } catch { /* menu optional */ }
});

// dev
if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  (window as unknown as { __court: unknown }).__court = {
    get built() { return !!built && !!built.root.parent; },
    look(x = 27) { const p = G.local, z = G.zones?.get('hotel') as Zone | undefined; const c = z?.meta?.court as Court | undefined; if (p && c) lookOut(p, x, c); return !!c; },
    hi(on?: boolean) { if (built && on !== undefined) built.hi.visible = on; return built?.hi.visible; },
  };
}
