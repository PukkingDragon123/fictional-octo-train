// WHAT STANDS IN THE ROOMS WHETHER OR NOT THEY ARE LIT (round 41): the fixtures of each wing, kept off the middle of the
// floor where a room's scene plays: high on the walls, along the ceiling, in the ends of the wide rooms. A dark room
// shows nothing else: these are its silhouette against the haze.
import { GLOW, type Masonry } from './mesh';
import { hash, waysOf, type Room } from './plan';
import type { WingLook } from './wings';
import type { Frame } from './wall';

type Put = (m: Masonry, x: number, y: number, z: number, d: 1 | -1, r: () => number, L: WingLook) => number;
/** things that stand on the floor against the back wall, x their left edge; each gives back its width */
const shelf: Put = (m, x, y, z, _d, r) => { const w = 0.95, h = 1.9; m.box(x, x + 0.05, y, y + h, z, z + 0.42, 'metal', 0xa8a898); m.box(x + w - 0.05, x + w, y, y + h, z, z + 0.42, 'metal', 0xa8a898); for (let i = 0; i < 4; i++) { const yy = y + 0.12 + i * 0.52; m.box(x, x + w, yy, yy + 0.035, z, z + 0.42, 'metal', 0xc0c0b0); let q = x + 0.08; while (q < x + w - 0.24) { const bw = 0.14 + r() * 0.2, bh = 0.14 + r() * 0.24; if (r() < 0.82) m.box(q, q + bw, yy + 0.035, yy + 0.035 + bh, z + 0.06, z + 0.3 + r() * 0.08, r() < 0.5 ? 'planks' : 'paint', [0xc89a5a, 0x7a8a5a, 0xa84a38, 0xd8ccaa, 0x5a7a8a][Math.floor(r() * 5)], 'b'); q += bw + 0.03; } } return w; };
const cabinet: Put = (m, x, y, z, _d, r, L) => { const w = 0.5, h = r() < 0.5 ? 1.35 : 0.95; m.box(x, x + w, y, y + h, z, z + 0.5, 'paint', [0x7a8a6a, 0x9aa09a, 0xb8a878][Math.floor(r() * 3)]); for (let i = 0; i < Math.round(h / 0.32); i++) { m.box(x + 0.03, x + w - 0.03, y + 0.05 + i * 0.32, y + 0.33 + i * 0.32, z + 0.5, z + 0.515, 'metal', 0xb8bcae, 'b'); m.box(x + w / 2 - 0.07, x + w / 2 + 0.07, y + 0.2 + i * 0.32, y + 0.225 + i * 0.32, z + 0.515, z + 0.54, 'metal', L.trim, 'b'); } return w; };
const crates: Put = (m, x, y, z, _d, r) => { const a = 0.5 + r() * 0.2; m.box(x, x + a, y, y + a * 0.9, z, z + 0.55, 'planks', 0xd8b080); if (r() < 0.7) m.box(x + 0.05, x + a * 0.8, y + a * 0.9, y + a * 1.6, z + 0.03, z + 0.45, 'planks', 0xc09a68); return a; };
const locker: Put = (m, x, y, z, _d, _r, L) => { const w = 0.8; for (let i = 0; i < 2; i++) { const q = x + i * 0.4; m.box(q, q + 0.39, y, y + 1.95, z, z + 0.45, 'paint', L.trim); m.box(q + 0.1, q + 0.29, y + 1.55, y + 1.72, z + 0.45, z + 0.455, 'grille', 0xffffff, 'b'); m.box(q + 0.31, q + 0.34, y + 0.95, y + 1.1, z + 0.45, z + 0.48, 'metal', 0xf0f0e0, 'b'); } return w; };
const tank: Put = (m, x, y, z) => { m.rod([x + 0.25, y + 0.05, z + 0.28], [x + 0.25, y + 1.35, z + 0.28], 0.22, 'metal', 0x6a9a7a, 10); m.rod([x + 0.25, y + 1.35, z + 0.28], [x + 0.25, y + 1.5, z + 0.28], 0.1, 'metal', 0xc8b060, 8); m.rod([x + 0.25, y + 1.42, z + 0.28], [x + 0.25, y + 1.42, z + 0.48], 0.03, 'metal', 0xd84a30, 6); return 0.52; };
const machine: Put = (m, x, y, z, _d, r, L) => { const w = 0.95; m.box(x, x + w, y, y + 1.15, z, z + 0.6, 'panel', 0xb8c4b0); m.box(x + 0.08, x + w - 0.08, y + 0.66, y + 1.05, z + 0.6, z + 0.62, 'metal', 0x3a4038, 'b'); m.glow = GLOW.led; for (let i = 0; i < 4; i++) { m.p = r(); m.cb(x + 0.18 + i * 0.12, y + 0.95, z + 0.63, 0.045, 0.045, 0.02, 'white', [0xff6a3a, 0x7aff8a, 0xffd04a][i % 3]); } m.glow = 0; m.rod([x + w / 2, y + 1.15, z + 0.2], [x + w / 2, y + 1.9, z + 0.2], 0.09, 'metal', L.trim, 8); m.box(x + 0.1, x + w - 0.1, y + 0.1, y + 0.5, z + 0.6, z + 0.61, 'grille', 0xffffff, 'b'); return w; };
const planter: Put = (m, x, y, z, _d, r) => { const w = 0.85; m.box(x, x + w, y, y + 0.42, z, z + 0.45, 'planks', 0xa87a50); m.box(x + 0.04, x + w - 0.04, y + 0.4, y + 0.44, z + 0.04, z + 0.41, 'soil', 0xffffff, 'd'); for (let i = 0; i < 9; i++) { const px = x + 0.1 + r() * (w - 0.2), pz = z + 0.1 + r() * 0.25, h = 0.25 + r() * 0.7; m.rod([px, y + 0.42, pz], [px + (r() - 0.5) * 0.2, y + 0.42 + h, pz], 0.013, 'wood', 0x5a9a48, 4); for (let k = 0; k < 4; k++) { const ly = y + 0.5 + (h * (k + 1)) / 5, a = r() * 6.3, s = 0.13; m.quad([px, ly, pz], [px + Math.cos(a) * s, ly + 0.05, pz + Math.sin(a) * s * 0.6 + 0.05], [px + Math.cos(a) * s * 1.6, ly + 0.02, pz + Math.sin(a) * s], [px + Math.cos(a + 0.8) * s, ly - 0.03, pz + Math.sin(a + 0.8) * s * 0.6], 'white', [0x6ac04a, 0x4a9a3e, 0x8ad05a][k % 3]); } } return w; };
const tankGlass: Put = (m, x, y, z, _d, r) => { const w = 0.7; m.box(x, x + w, y, y + 0.35, z, z + 0.5, 'metal', 0x7a8a80); m.glow = GLOW.lamp; m.p = 0.32; m.box(x + 0.05, x + w - 0.05, y + 0.36, y + 1.4, z + 0.05, z + 0.42, 'pool', [0x6affc0, 0x8ae0ff, 0xc0ff8a][Math.floor(r() * 3)]); m.glow = 0; m.box(x, x + w, y + 1.4, y + 1.5, z, z + 0.5, 'metal', 0x7a8a80); for (const q of [x, x + w - 0.04]) m.box(q, q + 0.04, y + 0.35, y + 1.4, z + 0.42, z + 0.47, 'metal', 0x9aaaa0); return w; };
const sofa: Put = (m, x, y, z, _d, _r, L) => { m.box(x, x + 1.15, y + 0.1, y + 0.45, z, z + 0.62, 'damask', L.trim); m.box(x, x + 1.15, y + 0.45, y + 0.9, z, z + 0.2, 'damask', L.trim); m.box(x - 0.02, x + 0.14, y + 0.1, y + 0.62, z, z + 0.64, 'damask', 0xffd0b0); m.box(x + 1.01, x + 1.17, y + 0.1, y + 0.62, z, z + 0.64, 'damask', 0xffd0b0); return 1.18; };
const bookcase: Put = (m, x, y, z) => { m.box(x, x + 0.95, y, y + 2.0, z, z + 0.3, 'wood', 0xa8784a); m.quad([x + 0.05, y + 0.08, z + 0.301], [x + 0.9, y + 0.08, z + 0.301], [x + 0.9, y + 1.92, z + 0.301], [x + 0.05, y + 1.92, z + 0.301], 'files', 0xffffff); return 0.95; };
const chairs: Put = (m, x, y, z, _d, r) => { const c = [0xd86a3a, 0x4a7a9a, 0xc8b060][Math.floor(r() * 3)]; for (let i = 0; i < 1 + Math.floor(r() * 3); i++) { m.box(x, x + 0.42, y + 0.42 + i * 0.12, y + 0.46 + i * 0.12, z + 0.05, z + 0.47, 'paint', c); m.box(x, x + 0.42, y + 0.5 + i * 0.12, y + 0.88 + i * 0.12, z + 0.05, z + 0.09, 'paint', c); } for (const [a, b] of [[0.03, 0.08], [0.39, 0.08], [0.03, 0.44], [0.39, 0.44]]) m.rod([x + a, y, z + b], [x + a, y + 0.44, z + b], 0.014, 'metal', 0xb0b0a8, 4); return 0.45; };

const SETS: Record<string, Put[]> = {
  core: [chairs, cabinet, crates], field: [crates, shelf, cabinet, chairs], yard: [locker, crates, tank], ward: [cabinet, shelf, tank], works: [machine, tank, crates, shelf], camp: [crates, crates, shelf], garden: [planter, planter, crates], kitchen: [cabinet, shelf],
  mind: [machine, bookcase, cabinet], hardware: [machine, locker, shelf], leash: [tank, crates, machine], house: [bookcase, cabinet, sofa], vault: [bookcase, sofa, cabinet], menagerie: [tankGlass, machine, tank],
};
export function dress(m: Masonry, r: Room, L: WingLook, f: Frame) {
  let s = Math.floor(r.seed * 4294967296) >>> 0; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  m.room = r.i; m.glow = 0; m.p = 0;
  const { x0, x1, y0, y1, zb, zf } = r, h = y1 - y0, W = x1 - x0;
  // a viewing cell is all enclosure and record board (./creature.ts): it needs nothing more
  if (r.c?.kind === 'creature') return;
  // along the ceiling: pipes on brackets, a duct, cable trays
  if (h > 2.3) {
    const np = 1 + Math.floor(rnd() * 2.4);
    for (let i = 0; i < np; i++) { const y = y1 - 0.14 - i * 0.17, R = 0.035 + rnd() * 0.04, c = [0xb0563c, 0x8a9a8a, 0xc8a050, 0x6a8a9a][Math.floor(rnd() * 4)]; m.rod([x0, y, zb + 0.1 + R], [x1, y, zb + 0.1 + R], R, 'metal', c, 7); for (let x = x0 + 0.5; x < x1; x += 1.3) m.box(x - 0.02, x + 0.02, y - R - 0.02, y + R + 0.05, zb, zb + 0.1 + R * 2.1, 'metal', 0x6a6a5e, 'b'); }
    if (rnd() < 0.45) { const y = y1 - 0.24, z = zb + 0.95 + rnd() * 0.3; m.box(x0, x1, y - 0.16, y + 0.16, z - 0.18, z + 0.18, 'duct', 0xe0e4d8, 'lr'); const gx = x0 + 0.8 + rnd() * Math.max(0.1, W - 1.6); m.box(gx - 0.25, gx + 0.25, y - 0.175, y - 0.16, z - 0.13, z + 0.13, 'grille', 0xffffff, 'u'); }
    if (rnd() < 0.5) m.cord([x0 + rnd() * W * 0.4, y1 - 0.02, zf - 0.7], [x1 - rnd() * W * 0.4, y1 - 0.02, zf - 0.9], 0.18 + rnd() * 0.3, 0.012);
    // a box on the wall, conduit up from it
    const bx = f.cx + (rnd() < 0.5 ? -1 : 1) * (f.w / 2 - 0.35); if (bx < f.back.x0 - 0.3 || bx > f.back.x1 + 0.3) { m.box(bx - 0.13, bx + 0.13, y0 + 1.35, y0 + 1.75, zb, zb + 0.1, 'metal', 0xa8b098, 'b'); m.rod([bx, y0 + 1.75, zb + 0.04], [bx, y1, zb + 0.04], 0.014, 'metal', 0xb8b8a8, 5); m.glow = GLOW.led; m.p = rnd(); m.cb(bx + 0.06, y0 + 1.68, zb + 0.11, 0.03, 0.03, 0.02, 'white', 0x7aff8a); m.glow = 0; }
  }
  // the ends of a wide room, beyond where the scene plays (a scene is about four and a half metres wide)
  const set = SETS[r.wing] ?? SETS.core, doorL = r.id ? waysOf(r.id).some((w) => w.kind === 'door' && Math.abs(w.x - r.ox0) < 0.1) : false, doorR = r.id ? waysOf(r.id).some((w) => w.kind === 'door' && Math.abs(w.x - r.ox1) < 0.1) : false;
  const bad = (a: number, b: number) => (f.back.kind !== 'none' && f.back.kind !== 'vent' && f.back.kind !== 'window' && b > f.back.x0 - 0.1 && a < f.back.x1 + 0.1) || (r.id ? waysOf(r.id).some((w) => w.kind === 'ladder' && b > w.x - 0.6 && a < w.x + 0.6) : false);
  const stand = (a: number, b: number) => { let x = a; for (let g = 0; g < 12 && x < b - 0.4; g++) { const p = set[Math.floor(rnd() * set.length)], wmax = p === sofa ? 1.2 : p === shelf || p === machine || p === bookcase ? 0.96 : 0.86; if (x + wmax > b) { x += 0.3; continue; } if (bad(x, x + wmax)) { x += 0.3; continue; } if (rnd() < 0.22) { x += 0.35; continue; } x += p(m, x, y0, zb + 0.02, 1, rnd, L) + 0.05; } };
  if (h > 2.3) {
    const half = r.dead ? 0 : 2.35;
    if (r.dead) { if (rnd() < 0.55) { const a = x0 + rnd() * Math.max(0.1, W - 2); stand(a, Math.min(x1, a + 1 + rnd() * 2.5)); } }
    else { stand(x0 + 0.06, f.cx - half); stand(f.cx + half, x1 - 0.06); }
    // near the front in the corners, low things only, where no door opens
    if (!r.dead) for (const [on, x, d] of [[!doorL, x0 + 0.08, 1], [!doorR, x1 - 0.62, -1]] as [boolean, number, 1 | -1][]) if (on && W > 5.4 && rnd() < 0.7) (rnd() < 0.5 ? crates : chairs)(m, x, y0, zf - 1.5 - rnd() * 0.6, d, rnd, L);
  }
}
