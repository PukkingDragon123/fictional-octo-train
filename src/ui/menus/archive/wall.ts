// THE ARCHIVE'S WALL (round 41): the masonry of the whole place, built once from the floor plan (./plan.ts) in each
// wing's own materials (./wings.ts): every room's walls, floor, ceiling and lamps, the openings behind it with the haze
// in them, the cut faces between, and the ways: doorways with their frames, ladders through the slabs, ducts and pipes
// along the front with lamps that carry the light (GLOW.way). Behind it stands a second wall, seen through the gaps.
//   buildWall(mat) -> { group, far, near(eye) }
import * as THREE from 'three';
import { GLOW, Masonry } from './mesh';
import { CELL_ROOMS, DEEP, FIELD, gridAt, hash, ROOMS, WAYS, waysOf, type Room, type Way } from './plan';
import { WING, type WingLook } from './wings';
import type { Skin } from './skins';
import { dress } from './dress';

type H4 = [number, number, number, number];
/** a doorway in a side wall: where it stands (z), its width, its height */
export const DOOR = { z0: -2.75, z1: -1.55, h: 2.25 };
/** a hatch in a floor */
export const HATCH = { z0: -3.95, z1: -3.05, w: 0.92 };
/** how fast a room's openings behind glow by day and night: a room's own */
export interface BackDoor { x: number; w: number }
export interface Frame { /** the free middle of a room's floor, clear of ladders and stairs */ cx: number; w: number; back: { kind: string; x0: number; x1: number; y0: number; y1: number } }
export const FRAME: Frame[] = [];

function frameOf(r: Room): Frame {
  const ways = r.id ? waysOf(r.id) : [], cut: [number, number][] = [];
  for (const w of ways) {
    if (w.kind === 'ladder' && r.c?.kind !== 'creature') cut.push([w.x - 0.62, w.x + 0.62]);
    if (w.kind === 'door' && w.step && Math.abs(w.y - r.y0 + 0.2) > 0.5) { const left = Math.abs(w.x - r.ox0) < 0.1; cut.push(left ? [r.x0, r.x0 + 1.75] : [r.x1 - 1.75, r.x1]); }
  }
  cut.sort((a, b) => a[0] - b[0]);
  let best: [number, number] = [r.x0, r.x0], at = r.x0 + 0.1;
  for (const [a, b] of [...cut, [r.x1 - 0.1, r.x1] as [number, number]]) { if (a - at > best[1] - best[0]) best = [at, a]; at = Math.max(at, b); }
  const cx = (best[0] + best[1]) / 2, w = best[1] - best[0], L = WING[r.wing], h = r.y1 - r.y0, s = hash(r.seed + 'bk'), s2 = hash(r.seed + 'bw');
  let kind: string = r.c?.kind === 'quest' ? 'vault' : L.back[Math.floor(s * L.back.length)]; if (h < 2.4) kind = s < 0.4 ? 'vent' : 'none';
  // a scene has the middle of the wall: only a wide room has a hall behind it, off to one side; the others a high window
  if (r.c && kind === 'hall' && w < 7.2) kind = 'window'; if (r.c?.kind === 'creature') kind = 'none';
  if (r.dead && h > 2.4) kind = s < 0.42 ? 'hall' : s < 0.8 ? 'window' : 'none';
  let b = { kind, x0: 0, x1: 0, y0: 0, y1: 0 };
  if (kind === 'hall') { const x = r.c ? (s2 < 0.5 ? best[0] + 0.85 : best[1] - 0.85) : best[0] + 0.75 + s2 * Math.max(0, w - 1.5); b = { kind, x0: x - 0.6, x1: x + 0.6, y0: r.y0, y1: r.y0 + 2.25 }; }
  else if (kind === 'window') { const ww = Math.min(w - 0.5, w * (0.38 + s2 * 0.3)), y = r.y0 + (h > 4 ? 2.35 : r.c ? 2.08 : 1.62); b = { kind, x0: cx - ww / 2, x1: cx + ww / 2, y0: y, y1: Math.min(r.y1 - (r.c ? 0.2 : 0.45), y + (h > 4 ? 1.7 : r.c ? 0.62 : 1.05)) }; }
  else if (kind === 'vent') { const x = best[0] + 0.7 + s2 * Math.max(0, w - 1.4); b = { kind, x0: x - 0.42, x1: x + 0.42, y0: r.y1 - 1.0, y1: r.y1 - 0.45 }; }
  else if (kind === 'vault') { b = { kind, x0: cx - 0.95, x1: cx + 0.95, y0: r.y0, y1: r.y0 + 2.4 }; }
  return { cx, w, back: b };
}
for (const r of ROOMS) FRAME.push(frameOf(r));

const inset = (a: number, b: number, k: number) => [a + k, b - k] as const;

function shell(m: Masonry, r: Room, L: WingLook, f: Frame) {
  const { x0, x1, y0, y1, zf, zb } = r, D: { lx: H4[]; rx: H4[]; up: H4[]; dn: H4[] } = { lx: [], rx: [], up: [], dn: [] };
  if (r.id) for (const w of waysOf(r.id)) {
    if (w.kind === 'door') { const base = w.step ? Math.max(ROOMS[w.ra].y0, ROOMS[w.rb].y0) : y0; (Math.abs(w.x - r.ox0) < 0.1 ? D.lx : D.rx).push([DOOR.z0, DOOR.z1, base, base + DOOR.h]); }
    else if (w.kind === 'ladder') { const up = Math.abs(w.y - r.oy0) < 0.1; (up ? D.dn : D.up).push([w.x - HATCH.w / 2, w.x + HATCH.w / 2, HATCH.z0, HATCH.z1]); }
  }
  const b = f.back, hole: H4[] = b.kind === 'none' ? [] : [[b.x0, b.x1, b.y0, b.y1]];
  const tint = r.dead ? 0.86 + r.seed * 0.14 : 1, T = (c: number) => { if (tint === 1) return c; const k = (v: number) => Math.round(v * tint); return (k((c >> 16) & 255) << 16) | (k((c >> 8) & 255) << 8) | k(c & 255); };
  const bands = L.wall.map(([h, s, c]) => [h, s, T(c)] as [number, Skin, number]);
  m.room = r.i; m.glow = 0;
  m.wall('z', zb, 1, x0, x1, y0, y1, bands, hole);
  m.wall('x', x0, 1, zb, zf, y0, y1, bands, D.lx);
  m.wall('x', x1, -1, zb, zf, y0, y1, bands, D.rx);
  m.deck(y0, 1, x0, x1, zb, zf, L.floor[0], T(L.floor[1]), D.dn);
  m.deck(y1, -1, x0, x1, zb, zf, L.ceil[0], T(L.ceil[1]), D.up);
  // skirting and a rail where the wall changes, broken at the openings
  const rails: [number, number, number, Skin, number][] = [[0, 0.12, 0.03, 'wood', T(0x9a7a50)]];
  for (const w of L.wall) if (w[0] > 0.3 && y0 + w[0] < y1 - 0.3) rails.push([w[0] - 0.03, 0.06, 0.035, 'wood', T(L.trim)]);
  for (const [ry, h, d, s, c] of rails) {
    const y = y0 + ry, spans = (a: number, e: number, hs: H4[]) => { let l: [number, number][] = [[a, e]]; for (const q of hs) if (y + h > q[2] && y < q[3]) l = l.flatMap(([p, o]) => (q[1] <= p || q[0] >= o ? [[p, o]] : [[p, q[0]], [q[1], o]]) as [number, number][]).filter(([p, o]) => o - p > 0.02); return l; };
    for (const [a, e] of spans(x0, x1, hole)) m.box(a, e, y, y + h, zb, zb + d, s, c, 'blr');
    for (const [a, e] of spans(zb, zf, D.lx)) m.box(x0, x0 + d, y, y + h, a, e, s, c, 'lb');
    for (const [a, e] of spans(zb, zf, D.rx)) m.box(x1 - d, x1, y, y + h, a, e, s, c, 'rb');
  }
  // the lamps: each tube its own
  const n = r.tubes, zt = zb + (zf - zb) * 0.52;
  for (let i = 0; i < n; i++) {
    const cx = x0 + ((i + 0.5) / n) * (x1 - x0), hl = Math.min(1.1, (x1 - x0) / n / 2 - 0.5);
    m.room = r.i; m.p = i;
    if (L.lamp === 'troffer') { m.box(cx - hl - 0.06, cx + hl + 0.06, y1 - 0.07, y1, zt - 0.36, zt + 0.36, 'metal', 0xe8e4d0, 'u'); m.glow = GLOW.tube; m.box(cx - hl, cx + hl, y1 - 0.085, y1 - 0.07, zt - 0.3, zt + 0.3, 'white', 0xffffff, 'ub'); m.glow = 0; for (let k = -1; k <= 1; k++) m.box(cx + (k * hl) / 2 - 0.012, cx + (k * hl) / 2 + 0.012, y1 - 0.11, y1 - 0.07, zt - 0.3, zt + 0.3, 'metal', 0xc8c4b0, 'u'); }
    else if (L.lamp === 'strip') { const y = y1 - (r.c?.kind === 'creature' ? 0.09 : Math.min(0.42, (y1 - y0) * 0.12)); for (const q of [-1, 1]) m.rod([cx + q * hl * 0.8, y, zt], [cx + q * hl * 0.8, y1, zt], 0.008, 'cable', 0x9a9a90, 4); m.box(cx - hl, cx + hl, y, y + 0.07, zt - 0.14, zt + 0.14, 'metal', 0xf0f0e8); m.glow = GLOW.tube; for (const q of [-0.07, 0.07]) m.rod([cx - hl + 0.04, y - 0.025, zt + q], [cx + hl - 0.04, y - 0.025, zt + q], 0.024, 'white', 0xffffff, 6); m.glow = 0; }
    else if (L.lamp === 'pendant') { const k = Math.max(1, Math.round(hl * 1.4)); for (let q = 0; q < k; q++) { const px = cx + (q - (k - 1) / 2) * 1.1, y = y1 - Math.min(0.75, (y1 - y0) * 0.24); m.rod([px, y + 0.16, zt], [px, y1, zt], 0.01, 'cable', 0x3a362e, 4); m.cb(px, y + 0.15, zt, 0.12, 0.08, 0.12, 'metal', L.trim); for (let a = 0; a < 8; a++) { const t0 = (a / 8) * Math.PI * 2, t1 = ((a + 1) / 8) * Math.PI * 2, R = 0.24, q0 = 0.06; m.quad([px + Math.cos(t1) * R, y, zt + Math.sin(t1) * R], [px + Math.cos(t0) * R, y, zt + Math.sin(t0) * R], [px + Math.cos(t0) * q0, y + 0.14, zt + Math.sin(t0) * q0], [px + Math.cos(t1) * q0, y + 0.14, zt + Math.sin(t1) * q0], 'metal', L.trim); } m.glow = GLOW.tube; m.cb(px, y - 0.005, zt, 0.26, 0.05, 0.26, 'white', 0xffffff, 'u'); m.glow = 0; } }
    else { const y = y1 - 0.3; for (const q of [-0.6, 0.6]) { const px = cx + q * hl; m.cb(px, y1 - 0.06, zt, 0.16, 0.12, 0.16, 'metal', 0x8a8a80, 'u'); m.glow = GLOW.tube; m.cb(px, y, zt, 0.15, 0.22, 0.15, 'white', 0xffffff); m.glow = 0; for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.rod([px + ax * 0.1, y1 - 0.12, zt + az * 0.1], [px + ax * 0.08, y - 0.16, zt + az * 0.08], 0.009, 'metal', 0x5a5a52, 4); m.cb(px, y - 0.16, zt, 0.18, 0.015, 0.18, 'metal', 0x5a5a52); } m.rod([cx - hl, y1 - 0.05, zt], [cx + hl, y1 - 0.05, zt], 0.018, 'cable', 0x4a463c, 5); }
  }
  // behind it: a hall going back into the haze, a high window, a vent, or the vault door's dark
  if (b.kind === 'hall') {
    const z = zb - 6.5; m.glow = 0; m.room = r.i;
    m.glow = GLOW.back;
    const strip = (a: number, e: number, k0: number, k1: number, q: Skin, c: number, y = b.y1 + 0.2) => {
      m.p = (k0 + k1) / 2; m.quad([b.x0 - 0.2, b.y0, e], [b.x0 - 0.2, b.y0, a], [b.x0 - 0.2, y, a], [b.x0 - 0.2, y, e], q, c); m.quad([b.x1 + 0.2, b.y0, a], [b.x1 + 0.2, b.y0, e], [b.x1 + 0.2, y, e], [b.x1 + 0.2, y, a], q, c);
      m.quad([b.x0 - 0.2, b.y0, e], [b.x1 + 0.2, b.y0, e], [b.x1 + 0.2, b.y0, a], [b.x0 - 0.2, b.y0, a], L.floor[0], c); m.quad([b.x0 - 0.2, y, a], [b.x1 + 0.2, y, a], [b.x1 + 0.2, y, e], [b.x0 - 0.2, y, e], 'ceiling', c);
    };
    for (let i = 0; i < 4; i++) strip(zb - 0.12 - (i + 1) * 1.6, zb - 0.12 - i * 1.6, 0.15 + i * 0.3, 0.35 + i * 0.3, 'wallpaper', 0xffffff);
    m.p = 1.7; m.quad([b.x0 - 0.2, b.y0, z], [b.x1 + 0.2, b.y0, z], [b.x1 + 0.2, b.y1 + 0.2, z], [b.x0 - 0.2, b.y1 + 0.2, z], 'haze', 0xffffff);
    m.p = 2.6; for (const q of [1.4, 3.6]) m.box((b.x0 + b.x1) / 2 - 0.35, (b.x0 + b.x1) / 2 + 0.35, b.y1 + 0.14, b.y1 + 0.18, zb - q - 0.3, zb - q, 'white', 0xffffff, 'u');
    m.glow = 0;
    for (const x of [b.x0 - 0.07, b.x1]) m.box(x, x + 0.07, b.y0, b.y1 + 0.07, zb - 0.12, zb + 0.045, 'wood', L.trim);
    m.box(b.x0, b.x1, b.y1, b.y1 + 0.07, zb - 0.12, zb + 0.045, 'wood', L.trim);
  } else if (b.kind === 'window') {
    m.glow = GLOW.back; m.p = 1.5; const z = zb - 1.4; m.quad([b.x0 - 1.2, b.y0 - 0.5, z], [b.x1 + 1.2, b.y0 - 0.5, z], [b.x1 + 1.2, b.y1 + 0.6, z], [b.x0 - 1.2, b.y1 + 0.6, z], 'haze', 0xffffff);
    m.p = 0.5; m.box(b.x0, b.x1, b.y0 - 0.02, b.y0, zb - 1.3, zb, 'concrete', 0xffffff, 'dlr');
    m.glow = 0; const n2 = Math.max(2, Math.round((b.x1 - b.x0) / 0.62));
    for (let i = 0; i <= n2; i++) { const x = b.x0 + (i / n2) * (b.x1 - b.x0); m.box(x - 0.022, x + 0.022, b.y0, b.y1, zb - 0.08, zb + 0.02, 'metal', 0x6a6a5e); }
    for (const y of [b.y0, (b.y0 + b.y1) / 2, b.y1]) m.box(b.x0 - 0.04, b.x1 + 0.04, y - 0.025, y + 0.025, zb - 0.08, zb + (y === b.y0 ? 0.09 : 0.03), 'metal', L.trim);
  } else if (b.kind === 'vent') {
    m.glow = 0; m.quad([b.x0, b.y0, zb - 0.02], [b.x1, b.y0, zb - 0.02], [b.x1, b.y1, zb - 0.02], [b.x0, b.y1, zb - 0.02], 'grille', 0xffffff);
    for (const [a, e, c, g] of [[b.x0 - 0.05, b.x1 + 0.05, b.y0 - 0.05, b.y0], [b.x0 - 0.05, b.x1 + 0.05, b.y1, b.y1 + 0.05], [b.x0 - 0.05, b.x0, b.y0, b.y1], [b.x1, b.x1 + 0.05, b.y0, b.y1]]) m.box(a, e, c, g, zb - 0.02, zb + 0.04, 'metal', 0xc0c4b8);
  } else if (b.kind === 'vault') {
    // the vault behind a quest's door: a short lit throat, its light the reward's
    m.glow = GLOW.door; m.p = 0.62; const z = zb - 1.5; m.quad([b.x0 - 0.1, b.y0, z], [b.x1 + 0.1, b.y0, z], [b.x1 + 0.1, b.y1 + 0.1, z], [b.x0 - 0.1, b.y1 + 0.1, z], 'panel', 0xffffff);
    m.p = 0.4; m.quad([b.x0, b.y0, zb], [b.x0, b.y0, z], [b.x0, b.y1, z], [b.x0, b.y1, zb], 'panel', 0xe0d8c0); m.quad([b.x1, b.y0, z], [b.x1, b.y0, zb], [b.x1, b.y1, zb], [b.x1, b.y1, z], 'panel', 0xe0d8c0);
    m.quad([b.x0, b.y0, zb], [b.x1, b.y0, zb], [b.x1, b.y0, z], [b.x0, b.y0, z], 'floor', 0xffffff); m.quad([b.x0, b.y1, z], [b.x1, b.y1, z], [b.x1, b.y1, zb], [b.x0, b.y1, zb], 'panel', 0xffffff);
    // what is kept in it: racks of tins, ledgers and boxes under a lamp of its own
    m.p = 3.2; const vx = (b.x0 + b.x1) / 2; m.box(vx - 0.5, vx + 0.5, b.y1 - 0.09, b.y1 - 0.05, z + 0.5, z + 0.62, 'white', 0xffffff);
    for (let q = 0; q < 4; q++) { const y = b.y0 + 0.2 + q * 0.52; m.p = 0.7; m.box(b.x0 + 0.02, b.x1 - 0.02, y, y + 0.035, z + 0.02, z + 0.42, 'metal', 0xc8b890); let x = b.x0 + 0.08, i = 0; while (x < b.x1 - 0.2) { const k = hash(r.seed + 'v' + q + '.' + i++), ww = 0.09 + k * 0.2, hh = 0.12 + hash(r.seed + 'h' + q + '.' + i) * 0.26; if (k > 0.16) { m.p = 0.8 + k * 0.4; m.box(x, Math.min(x + ww, b.x1 - 0.04), y + 0.035, y + 0.035 + hh, z + 0.08, z + 0.34, k > 0.75 ? 'metal' : k > 0.45 ? 'wood' : 'paint', [0xffd060, 0xc87a4a, 0x8ab07a, 0xe8d8b0, 0x6a9ab0][Math.floor(k * 37) % 5]); } x += ww + 0.02; } }
    m.glow = 0; for (const x of [b.x0 - 0.2, b.x1]) m.box(x, x + 0.2, b.y0, b.y1 + 0.2, zb - 0.1, zb + 0.12, 'steeldoor', 0xc8d0c0); m.box(b.x0, b.x1, b.y1, b.y1 + 0.2, zb - 0.1, zb + 0.12, 'steeldoor', 0xc8d0c0); m.box(b.x0 - 0.2, b.x1 + 0.2, b.y1 + 0.2, b.y1 + 0.27, zb, zb + 0.14, 'hazard', 0xffffff);
  }
}

/** the cut round a room: the slab and the walls sawn through, the bright edge of its own finish, its outer sides */
function cutFace(m: Masonry, r: Room, L: WingLook) {
  const { x0, x1, y0, y1, zf, ox0, ox1, oy0, oy1 } = r; m.room = -1; m.glow = 0;
  const [s, c] = L.cut;
  m.quad([ox0, oy0, zf], [ox1, oy0, zf], [ox1, y0, zf], [ox0, y0, zf], 'core', c); m.quad([ox0, y1, zf], [ox1, y1, zf], [ox1, oy1, zf], [ox0, oy1, zf], 'core', c);
  m.quad([ox0, y0, zf], [x0, y0, zf], [x0, y1, zf], [ox0, y1, zf], s, c); m.quad([x1, y0, zf], [ox1, y0, zf], [ox1, y1, zf], [x1, y1, zf], s, c);
  // the finish's edge, bright: what makes a room read as a room from far off
  const t = r.dead ? 0.035 : 0.055, z1 = zf + 0.03, tc = r.dead ? 0x9a8a5a : L.trim;
  m.box(x0 - t, x1 + t, y0 - t, y0, zf - 0.02, z1, L.floor[0], tc, 'b'); m.box(x0 - t, x1 + t, y1, y1 + t, zf - 0.02, z1, 'ceiling', tc, 'b');
  m.box(x0 - t, x0, y0, y1, zf - 0.02, z1, 'wood', tc, 'bud'); m.box(x1, x1 + t, y0, y1, zf - 0.02, z1, 'wood', tc, 'bud');
  // its outside, where nothing stands beside it (or the neighbour stands further back)
  const side = (x: number, y: number) => { const g = gridAt(x, y); return g < 0 ? r.zb - 0.4 : Math.min(zf, ROOMS[g].zf) - 0.05; };
  const zl = side(ox0 - 0.3, (oy0 + oy1) / 2), zr = side(ox1 + 0.3, (oy0 + oy1) / 2), zt = side((ox0 + ox1) / 2, oy1 + 0.3), zd = side((ox0 + ox1) / 2, oy0 - 0.3);
  if (zl < zf - 0.06) m.quad([ox0, oy0, zl], [ox0, oy0, zf], [ox0, oy1, zf], [ox0, oy1, zl], 'brick', 0xb8a890);
  if (zr < zf - 0.06) m.quad([ox1, oy0, zf], [ox1, oy0, zr], [ox1, oy1, zr], [ox1, oy1, zf], 'brick', 0xb8a890);
  if (zt < zf - 0.06) m.quad([ox0, oy1, zf], [ox1, oy1, zf], [ox1, oy1, zt], [ox0, oy1, zt], 'concrete', 0xb0a888);
  if (zd < zf - 0.06) m.quad([ox0, oy0, zd], [ox1, oy0, zd], [ox1, oy0, zf], [ox0, oy0, zf], 'concrete', 0x8a8268);
}

const wp = (w: Way, s: number) => w.i + Math.max(0, Math.min(1, s)) * 0.98;
function doorway(m: Masonry, w: Way) {
  const A = ROOMS[w.ra], B = ROOMS[w.rb], l = A.ox0 < B.ox0 ? A : B, r = l === A ? B : A, y0 = w.step ? Math.max(A.y0, B.y0) : Math.max(A.y0, B.y0), xa = l.x1, xb = r.x0, { z0, z1, h } = DOOR, y1 = y0 + h;
  m.room = -1; m.glow = 0; const c = 0x8a927e;
  m.quad([xa, y0, z1], [xb, y0, z1], [xb, y0, z0], [xa, y0, z0], 'hazard', 0xd8d0b0); m.quad([xa, y1, z0], [xb, y1, z0], [xb, y1, z1], [xa, y1, z1], 'metal', c);
  m.quad([xa, y0, z0], [xb, y0, z0], [xb, y1, z0], [xa, y1, z0], 'steeldoor', c); m.quad([xb, y0, z1], [xa, y0, z1], [xa, y1, z1], [xb, y1, z1], 'steeldoor', c);
  for (const [q, x, d] of [[l, xa, -1], [r, xb, 1]] as [Room, number, number][]) {
    m.room = q.i; const xo = x + d * 0.07, a = Math.min(x, xo), e = Math.max(x, xo);
    m.box(a, e, y0, y1 + 0.1, z0 - 0.12, z0, 'steeldoor', 0xd0d8c4); m.box(a, e, y0, y1 + 0.1, z1, z1 + 0.12, 'steeldoor', 0xd0d8c4); m.box(a, e, y1, y1 + 0.12, z0, z1, 'steeldoor', 0xd0d8c4);
    // the lamp over it: the way's own light
    m.glow = GLOW.way; m.p = wp(w, (q.i === w.ra) ? 0.05 : 0.95); m.box(Math.min(x, x + d * 0.16), Math.max(x, x + d * 0.16), y1 + 0.16, y1 + 0.25, z0 + 0.2, z1 - 0.2, 'white', 0x5a4a2c); m.glow = 0;
    if (w.step && q.y0 < y0 - 0.5) { // steel steps up to a door half a storey higher
      const n = 7, rise = (y0 - q.y0) / n; for (let i = 0; i < n; i++) { const sx = x + d * (0.1 + (n - 1 - i) * 0.21); m.box(Math.min(sx, sx + d * 0.27), Math.max(sx, sx + d * 0.27), q.y0 + rise * (i + 1) - 0.05, q.y0 + rise * (i + 1), z0 + 0.05, z1 - 0.05, 'grille', 0xd8d8c8); }
      for (const z of [z0 + 0.04, z1 - 0.04]) { m.rod([x + d * 1.62, q.y0, z], [x + d * 0.08, y0, z], 0.045, 'metal', 0x8a9280, 4); m.rod([x + d * 1.62, q.y0 + 0.95, z], [x + d * 0.08, y0 + 0.95, z], 0.022, 'metal', 0xd8b040, 6); for (const t of [0, 0.5, 1]) { const px = x + d * (1.62 - 1.54 * t), py = q.y0 + (y0 - q.y0) * t; m.rod([px, py, z], [px, py + 0.95, z], 0.018, 'metal', 0xd8b040, 5); } }
    }
  }
}
function ladder(m: Masonry, w: Way) {
  const A = ROOMS[w.ra], B = ROOMS[w.rb], lo = A.oy0 < B.oy0 ? A : B, hi = lo === A ? B : A, x = w.x, { z0, z1, w: ww } = HATCH, a = x - ww / 2, b = x + ww / 2, y0 = lo.y1, y1 = hi.y0;
  m.room = -1; m.glow = 0; const c = 0x9a9a8a, up = lo.i === w.ra;
  m.quad([a, y0, z1], [a, y0, z0], [a, y1, z0], [a, y1, z1], 'core', c); m.quad([b, y0, z0], [b, y0, z1], [b, y1, z1], [b, y1, z0], 'core', c); m.quad([a, y0, z0], [b, y0, z0], [b, y1, z0], [a, y1, z0], 'core', c); m.quad([b, y0, z1], [a, y0, z1], [a, y1, z1], [b, y1, z1], 'core', c);
  // the ladder: two rails with a lit seam, rungs, hoops over the hole
  const zl = z0 + 0.14, top = y1 + 1.0, H = top - lo.y0;
  for (const [q, s0, s1] of [[lo, lo.y0, y0], [hi, y1, top]] as [Room, number, number][]) {
    m.room = q.i;
    for (const d of [-0.24, 0.24]) { m.rod([x + d, s0, zl], [x + d, s1, zl], 0.03, 'metal', 0xe0b848, 6); m.glow = GLOW.way; const p = (y: number) => wp(w, up ? (y - lo.y0) / H : 1 - (y - lo.y0) / H); m.rod([x + d, s0, zl + 0.036], [x + d, s1, zl + 0.036], 0.012, 'white', 0x4a3c22, 4, p(s0), p(s1)); m.glow = 0; }
    for (let y = Math.ceil((s0 - lo.y0) / 0.29) * 0.29 + lo.y0 + 0.12; y < s1 - 0.02; y += 0.29) m.rod([x - 0.24, y, zl], [x + 0.24, y, zl], 0.018, 'metal', 0xc8c8b8, 5);
  }
  m.room = lo.i; for (const [p, q, e, f] of [[a - 0.08, b + 0.08, z1, z1 + 0.08], [a - 0.08, a, z0, z1], [b, b + 0.08, z0, z1]]) m.box(p, q, y0 - 0.05, y0, e, f, 'hazard', 0xffffff, 'u');
  m.room = hi.i; for (const [p, q, e, f] of [[a - 0.08, b + 0.08, z1, z1 + 0.08], [a - 0.08, a, z0, z1], [b, b + 0.08, z0, z1]]) m.box(p, q, y1, y1 + 0.05, e, f, 'hazard', 0xffffff, 'd');
}
const LANE = [0, 0.27, -0.27, 0.42];
/** the long ways: a crawl duct on the first lane of a slab, pipes and conduit on the others, lamps along each */
function pipe(m: Masonry, w: Way) {
  const duct = w.lane === 0 && w.len < 34, off = LANE[w.lane] ?? 0, R = duct ? 0.19 : [0.1, 0.075, 0.09][w.i % 3], z = 0.32 + (duct ? R : R + 0.06) + (w.lane === 3 ? 0.2 : 0);
  const col = duct ? 0xc8ccc0 : [0xb0503a, 0x4e7a5a, 0xc8a050, 0x6a86a0, 0xb8b8a8][w.i % 5], P = w.pts.map(([x, y]) => [x + (w.pts.length > 2 ? off : 0), y + off] as [number, number]);
  m.room = -1; m.glow = 0; let run = 0;
  const seg = (a: [number, number], b: [number, number]) => {
    const L = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), hz = Math.abs(b[0] - a[0]) > 0.01, at = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], s = (t: number) => wp(w, (run + L * t) / Math.max(0.1, w.len));
    if (L < 0.02) return;
    if (duct) { const e = R; m.box(Math.min(a[0], b[0]) - e, Math.max(a[0], b[0]) + e, Math.min(a[1], b[1]) - e, Math.max(a[1], b[1]) + e, z - e, z + e, 'duct', col); }
    else m.rod([a[0], a[1], z], [b[0], b[1], z], R, 'metal', col, 8);
    // seams, straps
    for (let d = 0.6; d < L; d += duct ? 1.5 : 1.9) { const [x, y] = at(d / L), e = R + 0.022; if (hz) m.box(x - 0.03, x + 0.03, y - e, y + e, z - e, z + e, 'metal', duct ? 0xd8dcd0 : 0x7a7a70); else m.box(x - e, x + e, y - 0.03, y + 0.03, z - e, z + e, 'metal', duct ? 0xd8dcd0 : 0x7a7a70); }
    // the light in it: a duct's slots, a pipe's sight glass and its lamps
    m.glow = GLOW.way;
    for (let d = 0.9; d < L - 0.3; d += duct ? 1.5 : 1.9) { const [x, y] = at(d / L), h = duct ? 0.3 : 0.13, q = duct ? 0.035 : 0.04; m.p = s(d / L); if (hz) m.box(x - h, x + h, y - q, y + q, z + R - 0.03, z + R + 0.012, 'white', 0x4a3c22, 'b'); else m.box(x - q, x + q, y - h, y + h, z + R - 0.03, z + R + 0.012, 'white', 0x4a3c22, 'b'); }
    m.glow = 0; run += L;
  };
  for (let i = 1; i < P.length; i++) { seg(P[i - 1], P[i]); if (i < P.length - 1) { const [x, y] = P[i], e = R + 0.05; m.cb(x, y, z, e * 2, e * 2, e * 2, duct ? 'duct' : 'metal', duct ? 0xe0e4d8 : col); } }
  // where it goes in: a flange and a short stub over the edge of the room, turned to it
  for (const [i, id] of [[0, w.ra], [P.length - 1, w.rb]] as [number, number][]) {
    const [x, y] = P[i], r = ROOMS[id], dn = y > (r.oy0 + r.oy1) / 2 ? -1 : 1, ye = dn < 0 ? r.y1 - 0.12 : r.y0 + 0.12, e = duct ? 0.24 : R + 0.07;
    if (duct) m.box(x - R, x + R, Math.min(y, ye), Math.max(y, ye), z - R, z + R, 'duct', col); else m.rod([x, y, z], [x, ye, z], R, 'metal', col, 8);
    m.box(x - e, x + e, Math.min(ye, ye - dn * 0.07), Math.max(ye, ye - dn * 0.07), z - e, z + e, 'metal', 0xd8d0a8); m.box(x - R, x + R, Math.min(ye, ye + dn * 0.03) - 0.01, Math.max(ye, ye + dn * 0.03) + 0.01, r.zf - 0.35, z - 0.05, duct ? 'duct' : 'metal', col);
    m.glow = GLOW.way; m.p = wp(w, i ? 1 : 0); m.cb(x, ye - dn * 0.1, z + e + 0.01, e * 1.1, 0.05, 0.04, 'white', 0x4a3c22); m.glow = 0;
  }
}

/** what hangs, runs and drips across the front and down the gaps */
function rigging(m: Masonry, rnd: () => number) {
  m.room = -1; m.glow = 0;
  const X = () => FIELD.x0 - 14 + rnd() * (FIELD.x1 - FIELD.x0 + 28), Y = () => FIELD.y0 - 10 + rnd() * (FIELD.y1 - FIELD.y0 + 20);
  // big risers in the gaps, standing back from the front
  for (let k = 0; k < 420; k++) {
    const x = X(), y = Y(); if (gridAt(x, y) >= 0) continue;
    let a = y, b = y; while (gridAt(x, a - 0.8) < 0 && a > FIELD.y0 - 14) a -= 0.8; while (gridAt(x, b + 0.8) < 0 && b < FIELD.y1 + 14) b += 0.8;
    if (b - a < 3) continue;
    const z = -0.8 - rnd() * 3.4, R = 0.05 + rnd() * rnd() * 0.3, c = [0x8a4a36, 0x6a7a70, 0x9a8a58, 0x5a6a7a, 0x9a9a8a][Math.floor(rnd() * 5)];
    if (rnd() < 0.55) { m.rod([x, a - 0.6, z], [x, b + 0.6, z], R, 'metal', c, 8); for (let q = a + rnd() * 2; q < b; q += 2.4) m.rod([x, q, z], [x, q + 0.12, z], R + 0.035, 'metal', 0x6a6a5e, 8); if (rnd() < 0.5) { m.glow = GLOW.led; m.p = rnd(); m.cb(x, a + rnd() * (b - a), z + R + 0.03, 0.06, 0.06, 0.05, 'white', rnd() < 0.6 ? 0xff5a30 : 0x6aff8a); m.glow = 0; } }
    else for (let q = 0; q < 3; q++) m.rod([x + q * 0.13, a - 0.6, z + rnd() * 0.5], [x + q * 0.13, b + 0.6, z + rnd() * 0.5], 0.02, 'cable', 0x3a362e, 4);
  }
  // catwalks and beams across the wide gaps
  for (let k = 0; k < 260; k++) {
    const x = X(), y = Y(); if (gridAt(x, y) >= 0 || gridAt(x, y + 1.6) >= 0) continue;
    let a = x, b = x; while (gridAt(a - 0.5, y) < 0 && x - a < 14) a -= 0.5; while (gridAt(b + 0.5, y) < 0 && b - x < 14) b += 0.5;
    if (b - a < 2.2 || b - a > 13) continue;
    const z = -1.2 - rnd() * 2, yy = y;
    if (rnd() < 0.5) { m.box(a - 0.5, b + 0.5, yy, yy + 0.07, z - 0.45, z + 0.45, 'grille', 0xb8b8a4); for (const q of [z - 0.45, z + 0.45]) { m.rod([a - 0.5, yy + 0.95, q], [b + 0.5, yy + 0.95, q], 0.022, 'metal', 0xd0a840, 5); for (let p = a; p <= b; p += 1.1) m.rod([p, yy, q], [p, yy + 0.95, q], 0.018, 'metal', 0xb09040, 4); } }
    else { m.box(a - 0.5, b + 0.5, yy, yy + 0.26, z - 0.1, z + 0.1, 'rust', 0xc8a890); m.box(a - 0.5, b + 0.5, yy + 0.22, yy + 0.28, z - 0.18, z + 0.18, 'rust', 0xd8b8a0); }
  }
  // cables slung over the front, tight under a slab, or loose across a gap
  for (let k = 0; k < 330; k++) { const x = X(), y = Math.round(Y() / 1.75) * 1.75 + 0.02, L = 2 + rnd() * 8, gap = gridAt(x + L / 2, y - 0.6) < 0; m.cord([x, y, 0.42], [x + L, y, 0.4], gap ? 0.3 + rnd() * 0.8 : 0.06 + rnd() * 0.1, 0.014 + rnd() * 0.014, rnd() < 0.3 ? 0x6a2a1e : 0x2a2822); }
}

/** the wall behind the wall: plain rooms in the haze, a few of them lit */
function secondWall(m: Masonry, rnd: () => number) {
  const z = -13.5, X0 = FIELD.x0 - 50, X1 = FIELD.x1 + 50, Y0 = FIELD.y0 - 34, Y1 = FIELD.y1 + 34; m.room = -1;
  for (let y = Y0; y < Y1; ) { const h = rnd() < 0.75 ? 3.5 : 5.25; for (let x = X0 - rnd() * 6; x < X1; ) {
    const w = 4 + rnd() * 9, on = rnd() < 0.34, d = 3.4, x0 = x + 0.25, x1 = x + w - 0.25, y0 = y + 0.3, y1 = y + h - 0.3, k = on ? 0.5 + rnd() * 0.9 : 0.05; if (rnd() < 0.08) { x += w; continue; }
    m.glow = 0; m.quad([x, y, z], [x + w, y, z], [x + w, y0, z], [x, y0, z], 'core', 0xb8a880); m.quad([x, y1, z], [x + w, y1, z], [x + w, y + h, z], [x, y + h, z], 'core', 0xb8a880); m.quad([x, y0, z], [x0, y0, z], [x0, y1, z], [x, y1, z], 'core', 0xb8a880); m.quad([x1, y0, z], [x + w, y0, z], [x + w, y1, z], [x1, y1, z], 'core', 0xb8a880);
    m.glow = GLOW.lamp; m.p = k * 0.5; m.quad([x0, y0, z - d], [x1, y0, z - d], [x1, y1, z - d], [x0, y1, z - d], 'wallpaper', 0xffe8b0);
    m.p = k * 0.36; m.quad([x0, y0, z], [x0, y0, z - d], [x0, y1, z - d], [x0, y1, z], 'wallpaper', 0xffe8b0); m.quad([x1, y0, z - d], [x1, y0, z], [x1, y1, z], [x1, y1, z - d], 'wallpaper', 0xffe8b0); m.quad([x0, y0, z], [x1, y0, z], [x1, y0, z - d], [x0, y0, z - d], 'carpet', 0xffe8b0); m.quad([x0, y1, z - d], [x1, y1, z - d], [x1, y1, z], [x0, y1, z], 'ceiling', 0xffe8b0);
    if (on) { m.p = 3; m.cb((x0 + x1) / 2, y1 - 0.06, z - 1.7, Math.min(2, w * 0.3), 0.06, 0.5, 'white', 0xfff0c0); }
    x += w; } y += h; }
}

export interface Wall { group: THREE.Group; blocks: { near: THREE.Mesh | null; box: THREE.Box3 }[]; lod(eye: THREE.Vector3): void; tris: number; dispose(): void }
export function buildWall(mat: THREE.Material): Wall {
  let s = 90210; const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const group = new THREE.Group(), CW = 26, CH = 21, B = new Map<string, { base: Masonry; near: Masonry }>();
  const blk = (x: number, y: number) => { const k = `${Math.floor(x / CW)},${Math.floor(y / CH)}`; let b = B.get(k); if (!b) B.set(k, (b = { base: new Masonry(), near: new Masonry() })); return b; };
  for (const r of ROOMS) { const L = WING[r.wing], b = blk((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); shell(b.base, r, L, FRAME[r.i]); cutFace(b.base, r, L); if (r.i < CELL_ROOMS || r.far < 0.3) dress(b.near, r, L, FRAME[r.i]); }
  for (const w of WAYS) { const R = ROOMS[w.ra], b = blk(w.kind === 'pipe' ? (w.pts[0][0] + w.pts[w.pts.length - 1][0]) / 2 : w.x || R.x0, w.kind === 'pipe' ? (w.pts[0][1] + w.pts[w.pts.length - 1][1]) / 2 : w.y).base; if (w.kind === 'door') doorway(b, w); else if (w.kind === 'ladder') ladder(b, w); else pipe(b, w); }
  const back = new Masonry(); secondWall(back, rnd); const rig = new Masonry(); rigging(rig, rnd);
  const blocks: Wall['blocks'] = []; let tris = 0;
  const add = (m: Masonry) => { const g = m.geometry(); if (!g) return null; tris += m.m / 3; const q = new THREE.Mesh(g, mat); q.receiveShadow = true; q.matrixAutoUpdate = false; group.add(q); return q; };
  add(back); add(rig);
  for (const b of B.values()) { const q = add(b.base), near = add(b.near); if (q) blocks.push({ near, box: q.geometry.boundingBox!.clone() }); }
  const c = new THREE.Vector3();
  return {
    group, blocks, tris,
    lod(eye) { for (const b of blocks) if (b.near) { b.box.clampPoint(eye, c); const d = c.distanceTo(eye); b.near.visible = d < 60; } },
    dispose() { group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); group.clear(); },
  };
}
void inset; void DEEP; void hash;
