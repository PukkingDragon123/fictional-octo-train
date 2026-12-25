// THE ARCHIVE ON THE MAIN COMPUTER (round 41, the lattice's place): the Archive itself in miniature, set into the
// housing behind glass. Every room of the wall (src/ui/menus/archive/plan.ts) at a fortieth of its size, in its wing's
// colours, lit as it stands: open rooms burn, rooms in reach stutter, one that can be claimed swells, the rest sit dark.
// Press it and the camera goes up to the glass; then the real thing takes the screen (title.ts openArchive).
//   m = new ArchiveModel(mats, { x, y, w, h, z })    m.group, m.board (the pointer's)    m.refresh()    m.update(dt, t)
import * as THREE from 'three';
import { FacetBuilder, at, bolt, cbox, prism, C } from '../monitor/props';
import type { FMats } from '../scene/pixtex';
import { CELL_ROOMS, hash, ROOMS } from '../archive/plan';
import { WING } from '../archive/wings';
import type { Skin } from '../archive/skins';
import { cellState, type CellState } from '../../../game/archive';

type V = [number, number, number];
/** what each surface comes to from across a room (its picture is far too fine at this size) */
const TONE: Partial<Record<Skin, number>> = { wallpaper: 0xd8a828, wallpaper2: 0xc89030, carpet: 0xa07828, ceiling: 0xd0c090, core: 0x8a7a5a, brick: 0xb05a38, paint: 0xd0d0c0, tile: 0xd0e8dc, planks: 0xb07a40, insulation: 0xe09a88, corrugated: 0xa0b0c0, panel: 0xa0b8cc, concrete: 0xa8a8a0, floor: 0x8a8a84, wood: 0x9a6038, damask: 0xb82820, checker: 0xd08068, soil: 0x7a5430, mesh: 0x788070, pool: 0x58c0a8, metal: 0x90988c };
const A = new THREE.Color(), B = new THREE.Color(); const tone = (q: [Skin, number]) => A.setHex(TONE[q[0]] ?? 0xb0b0a0).multiply(B.setHex(q[1])).getHex();
export class ArchiveModel {
  group = new THREE.Group(); board: THREE.Mesh;
  private geo = new THREE.BufferGeometry(); private col: THREE.BufferAttribute; private base: Float32Array; private span: [number, number][] = []; private st: (CellState | '')[] = []; private lv: Float32Array; private next = 0; private flick: number[] = []; private boost = 0;
  constructor(mats: FMats, o: { x: number; y: number; w: number; h: number; z: number }) {
    const { x, y, w, h, z } = o, S = w / 116, cx = 1.5, cy = 1.6, D = 0.125, P: number[] = [], K: number[] = [], c = new THREE.Color(), hw = w / 2 - 0.03, hh = h / 2 - 0.03;
    const px = (v: number) => Math.max(-hw, Math.min(hw, (v - cx) * S)), py = (v: number) => Math.max(-hh, Math.min(hh, (v - cy) * S));
    const quad = (a: V, b: V, d: V, e: V, cols: [number, number, number, number], hex: number) => { c.setHex(hex); const p = [a, b, d, a, d, e], k = [cols[0], cols[1], cols[2], cols[0], cols[2], cols[3]]; p.forEach((q, i) => { P.push(q[0], q[1], q[2]); K.push(c.r * k[i], c.g * k[i], c.b * k[i]); }); };
    for (const r of ROOMS) {
      const s0 = P.length / 3, W = WING[r.wing], X0 = px(r.x0), X1 = px(r.x1), Y0 = py(r.y0), Y1 = py(r.y1); if (X1 - X0 < 0.012 || Y1 - Y0 < 0.012) { this.span.push([s0, 0]); continue; }
      const lb = W.wall[0], hb = W.wall[W.wall.length - 1], lo = tone([lb[1], lb[2]]), hi = tone([hb[1], hb[2]]), m = Y0 + (Y1 - Y0) * (W.wall.length > 1 ? 0.4 : 0.32), zb = -D, dk = (h2: number, k: number) => c.setHex(h2).multiplyScalar(k).getHex();
      quad([X0, m, zb], [X1, m, zb], [X1, Y1, zb], [X0, Y1, zb], [0.75, 0.75, 1.25, 1.25], hi); quad([X0, Y0, zb], [X1, Y0, zb], [X1, m, zb], [X0, m, zb], [0.5, 0.5, 0.75, 0.75], W.wall.length > 1 ? lo : dk(lo, 0.9));
      quad([X0, Y0, 0], [X1, Y0, 0], [X1, Y0, zb], [X0, Y0, zb], [0.85, 0.85, 0.5, 0.5], tone(W.floor)); quad([X0, Y1, zb], [X1, Y1, zb], [X1, Y1, 0], [X0, Y1, 0], [0.8, 0.8, 0.4, 0.4], tone(W.ceil));
      quad([X0, Y0, 0], [X0, Y0, zb], [X0, Y1, zb], [X0, Y1, 0], [0.35, 0.5, 0.95, 0.6], hi); quad([X1, Y0, zb], [X1, Y0, 0], [X1, Y1, 0], [X1, Y1, zb], [0.5, 0.35, 0.6, 0.95], hi);
      // its tubes, a window at the back, something standing in it
      const n = Math.max(1, Math.min(3, r.tubes)), L = (X1 - X0) / (n + 0.6); for (let i = 0; i < n; i++) { const a = X0 + (X1 - X0) * ((i + 0.5) / n) - L * 0.32; quad([a, Y1 - 0.006, -D * 0.5], [a + L * 0.64, Y1 - 0.006, -D * 0.5], [a + L * 0.64, Y1 - 0.001, -D * 0.44], [a, Y1 - 0.001, -D * 0.44], [3.4, 3.4, 3.4, 3.4], W.light.tube); }
      if (hash(r.seed + 'w') > 0.5) { const a = X0 + (X1 - X0) * (0.25 + 0.4 * hash(r.seed + 'x')), g = Math.min(0.035, (X1 - X0) * 0.3); quad([a, m + 0.006, zb + 0.001], [a + g, m + 0.006, zb + 0.001], [a + g, Math.min(Y1 - 0.006, m + 0.03), zb + 0.001], [a, Math.min(Y1 - 0.006, m + 0.03), zb + 0.001], [2, 2, 2.4, 2.4], 0xf4e4b0); }
      for (let i = 0; i < 2; i++) { const a = X0 + (X1 - X0) * (0.12 + 0.7 * hash(r.seed + 'p' + i)), g = 0.008 + 0.018 * hash(r.seed + 'q' + i), t = 0.012 + 0.024 * hash(r.seed + 'r' + i); if (a + g < X1 && Y0 + t < Y1) { quad([a, Y0, zb + 0.03], [a + g, Y0, zb + 0.03], [a + g, Y0 + t, zb + 0.03], [a, Y0 + t, zb + 0.03], [0.25, 0.25, 0.5, 0.5], i ? 0x5a4634 : W.trim); } }
      this.span.push([s0, P.length / 3 - s0]);
      // the cut of its walls and slabs, seen from the front (never lit)
      const A0 = px(r.ox0), A1 = px(r.ox1), B0 = py(r.oy0), B1 = py(r.oy1), cu = 0x2c261c; for (const [a, b, d, e] of [[A0, B0, A1, Y0], [A0, Y1, A1, B1], [A0, Y0, X0, Y1], [X1, Y0, A1, Y1]]) if (d - a > 0.0005 && e - b > 0.0005) quad([a, b, 0.001], [d, b, 0.001], [d, e, 0.001], [a, e, 0.001], [0.5, 0.5, 0.8, 0.8], cu);
    }
    this.base = new Float32Array(K); this.col = new THREE.BufferAttribute(new Float32Array(K), 3); this.lv = new Float32Array(ROOMS.length).fill(-1);
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.geo.setAttribute('color', this.col);
    this.board = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.board.position.set(x, y, z + D + 0.004); this.board.name = 'archive-model'; this.group.add(this.board);
    // the case: a steel frame bolted to the housing, brass corners, a sheet of glass
    const b = new FacetBuilder(), f = 0.05, zc = z + D / 2; b.add('paint', cbox(w, h, 0.012, 0.002), 0x0c0a08, at(x, y, z - 0.008));
    for (const s of [-1, 1]) { b.add('metal', cbox(w + f * 2, f, D + 0.05, 0.008), 0x6a7064, at(x, y + s * (h / 2 + f / 2 - 0.012), zc + 0.012)); b.add('metal', cbox(f, h + f, D + 0.05, 0.008), 0x6a7064, at(x + s * (w / 2 + f / 2 - 0.012), y, zc + 0.012)); for (const q of [-1, 1]) { b.add('chrome', cbox(0.1, 0.1, 0.012, 0.004), 0xc8a050, at(x + s * (w / 2 + 0.004), y + q * (h / 2 + 0.004), z + D + 0.04)); b.add('chrome', bolt(0.012, 0.01), C.steel, at(x + s * (w / 2 + 0.018), y + q * (h / 2 + 0.018), z + D + 0.048, Math.PI / 2)); } }
    for (let i = 0; i < 7; i++) b.add('chrome', prism(0.006, 0.05, 6), 0xc8a050, at(x - w / 2 + ((i + 0.5) * w) / 7, y - h / 2 - 0.03, z + D + 0.03));
    this.group.add(b.build(mats)); const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xbfe0d8, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(x, y, z + D + 0.02); gl.raycast = () => {}; this.group.add(gl); this.refresh();
  }
  private paint(i: number, k: number) { if (Math.abs(this.lv[i] - k) < 0.012) return; this.lv[i] = k; const [s, n] = this.span[i], a = this.col.array as Float32Array; for (let q = s * 3; q < (s + n) * 3; q++) a[q] = this.base[q] * k; this.col.needsUpdate = true; }
  /** read every room's state again */
  refresh() { this.flick = []; for (const r of ROOMS) { if (r.i >= CELL_ROOMS) { const s = hash(r.seed + 'on'); this.paint(r.i, s < 0.16 ? 0.02 : 0.05 + s * s * 0.2); continue; } const st = (this.st[r.i] = r.id ? cellState(r.id) : ''); if (st === 'open') this.paint(r.i, 1.3); else if (st === 'dark' || !st) this.paint(r.i, 0.04); else this.flick.push(r.i); } }
  /** every tube in it at once, for a moment */
  flash() { this.boost = 1; }
  update(dt: number, t: number) {
    this.boost = Math.max(0, this.boost - dt); if ((this.next -= dt) > 0) return; this.next = 0.09;
    for (const i of this.flick) { const s = ROOMS[i].seed, n = Math.sin(Math.floor(t * 9) * 12.9 + s * 300) * 0.5 + 0.5; this.paint(i, this.st[i] === 'claimable' ? 0.75 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.6 + s * 9)) : (n > 0.82 ? 0.14 : 0.42) + this.boost * 0.7); }
  }
}
