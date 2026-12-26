// THE SKILL TREE ON THE MAIN COMPUTER (round 43): the seven trees in miniature, set into the housing behind glass. Every
// node of it (src/game/archive/tree.ts) hangs where it hangs in the real one, a cut stone in its branch's colour
// on its own wires: opened ones burn, those in reach stutter, one that can be claimed swells, the rest sit dark.
// Press it and the camera goes up to the glass; then the real thing takes the screen (title.ts openArchive).
//   m = new ArchiveModel(mats, { x, y, w, h, z })    m.group, m.board (the pointer's)    m.refresh()    m.update(dt, t)
import * as THREE from 'three';
import { FacetBuilder, at, bolt, cbox, prism, C } from '../monitor/props';
import type { FMats } from '../scene/pixtex';
import { AT as SPOTS } from '../../../game/archive/tree';
import { BRANCHES, BRANCH_COL, branchOf } from '../archive/branches';
import { CELLS, cellState, type CellState } from '../../../game/archive';

type V = [number, number, number];
/** the seven trees side by side */
const AT: Record<string, [number, number]> = Object.fromEntries([...SPOTS].map(([id, s]) => [id, [s.x + BRANCHES.findIndex((b) => b.key === s.b) * 5.8, -s.y * (s.b === 'archive' ? 0.52 : 1.05)]]));
const hash = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
export class ArchiveModel {
  group = new THREE.Group(); board: THREE.Mesh; private col: THREE.BufferAttribute; private base: Float32Array; private span: [number, number][] = []; private wire: [number, number, number, number][] = []; private st: CellState[] = []; private lv: Float32Array; private wl: Float32Array; private next = 0; private flick: number[] = []; private boost = 0;
  constructor(mats: FMats, o: { x: number; y: number; w: number; h: number; z: number }) {
    const { x, y, w, h, z } = o, D = 0.125, P: number[] = [], K: number[] = [], c = new THREE.Color(), geo = new THREE.BufferGeometry(), ids = CELLS.filter((q) => AT[q.id]), xs = ids.map((q) => AT[q.id][0]), ys = ids.map((q) => AT[q.id][1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sx = (w - 0.2) / (x1 - x0), sy = (h - 0.18) / (y1 - y0);
    const pt = (i: number): [number, number] => [(xs[i] - (x0 + x1) / 2) * sx, (ys[i] - (y0 + y1) / 2) * sy];
    const tri = (a: V, b: V, d: V, hex: number, k: number) => { c.setHex(hex).multiplyScalar(k); for (const q of [a, b, d]) { P.push(...q); K.push(c.r, c.g, c.b); } }; const quad = (a: V, b: V, d: V, e: V, hex: number, k: number) => { tri(a, b, d, hex, k); tri(a, d, e, hex, k); };
    // the back of the case: riveted plates, brighter low down where the lamps stand
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const a = -w / 2 + (i * w) / 8, b = -h / 2 + (j * h) / 3, g = 0.004, k = (0.34 - j * 0.08) * (0.8 + 0.4 * hash(i, j)); quad([a + g, b + g, -D], [a + w / 8 - g, b + g, -D], [a + w / 8 - g, b + h / 3 - g, -D], [a + g, b + h / 3 - g, -D], 0x4a5a58, k); for (const [u, v] of [[0.02, 0.02], [w / 8 - 0.02, 0.02], [0.02, h / 3 - 0.02], [w / 8 - 0.02, h / 3 - 0.02]]) quad([a + u - 0.004, b + v - 0.004, -D + 0.002], [a + u + 0.004, b + v - 0.004, -D + 0.002], [a + u + 0.004, b + v + 0.004, -D + 0.002], [a + u - 0.004, b + v + 0.004, -D + 0.002], 0xa8b0a0, k * 1.5); }
    const num = new Map(ids.map((q, i) => [q.id, i]));
    ids.forEach((q, i) => { for (const l of q.links) { const j = num.get(l); if (j === undefined || j < i) continue; const [ax, ay] = pt(i), [bx, by] = pt(j), L = Math.hypot(bx - ax, by - ay) || 1, nx = (-(by - ay) / L) * 0.0028, ny = ((bx - ax) / L) * 0.0028, s0 = P.length / 3, n = 4, sag = L * 0.1; let p: V = [ax, ay, -0.06]; for (let e = 1; e <= n; e++) { const u = e / n, r: V = [ax + (bx - ax) * u, ay + (by - ay) * u - sag * 4 * u * (1 - u), -0.06]; quad([p[0] - nx, p[1] - ny, -0.06], [r[0] - nx, r[1] - ny, -0.06], [r[0] + nx, r[1] + ny, -0.06], [p[0] + nx, p[1] + ny, -0.06], 0xd8a850, 1); p = r; } this.wire.push([s0, P.length / 3 - s0, i, j]); } });
    ids.forEach((q, i) => { const s0 = P.length / 3, [a, b] = pt(i), hex = BRANCH_COL[branchOf(q)], r = (q.kind === 'creature' ? 0.017 : 0.021) * (0.85 + 0.4 * hash(i, 3)), n = q.kind === 'quest' ? 4 : q.kind === 'creature' ? 5 : 6, z1 = -0.02; for (let e = 0; e < n; e++) { const u = (e / n) * 6.2832 + 0.4, v = ((e + 1) / n) * 6.2832 + 0.4, A: V = [a + Math.cos(u) * r, b + Math.sin(u) * r * 1.15, z1 - 0.02], B: V = [a + Math.cos(v) * r, b + Math.sin(v) * r * 1.15, z1 - 0.02], A2: V = [a + Math.cos(u) * r * 0.5, b + Math.sin(u) * r * 0.58, z1], B2: V = [a + Math.cos(v) * r * 0.5, b + Math.sin(v) * r * 0.58, z1], m = 0.55 + 0.55 * Math.sin((u + v) / 2 + 0.5); quad(A, B, B2, A2, hex, m); tri(A2, B2, [a, b, z1 + 0.001], hex, 1.5); } this.span.push([s0, P.length / 3 - s0]); });
    this.base = new Float32Array(K); this.col = new THREE.BufferAttribute(new Float32Array(K), 3); this.lv = new Float32Array(ids.length).fill(-1); this.wl = new Float32Array(this.wire.length).fill(-1); this.ids = ids.map((q) => q.id);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', this.col); this.board = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.board.position.set(x, y, z + D + 0.004); this.board.name = 'archive-model'; this.group.add(this.board);
    // the case: a steel frame bolted to the housing, brass corners, a sheet of glass
    const b = new FacetBuilder(), f = 0.05, zc = z + D / 2; b.add('paint', cbox(w, h, 0.012, 0.002), 0x0c0a08, at(x, y, z - 0.008));
    for (const s of [-1, 1]) { b.add('metal', cbox(w + f * 2, f, D + 0.05, 0.008), 0x6a7064, at(x, y + s * (h / 2 + f / 2 - 0.012), zc + 0.012)); b.add('metal', cbox(f, h + f, D + 0.05, 0.008), 0x6a7064, at(x + s * (w / 2 + f / 2 - 0.012), y, zc + 0.012)); for (const q of [-1, 1]) { b.add('chrome', cbox(0.1, 0.1, 0.012, 0.004), 0xc8a050, at(x + s * (w / 2 + 0.004), y + q * (h / 2 + 0.004), z + D + 0.04)); b.add('chrome', bolt(0.012, 0.01), C.steel, at(x + s * (w / 2 + 0.018), y + q * (h / 2 + 0.018), z + D + 0.048, Math.PI / 2)); } }
    for (let i = 0; i < 7; i++) b.add('chrome', prism(0.006, 0.05, 6), 0xc8a050, at(x - w / 2 + ((i + 0.5) * w) / 7, y - h / 2 - 0.03, z + D + 0.03));
    this.group.add(b.build(mats)); const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xbfe0d8, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(x, y, z + D + 0.02); gl.raycast = () => {}; this.group.add(gl); this.refresh();
  }
  private ids: string[] = [];
  private mul(s: number, n: number, k: number) { const a = this.col.array as Float32Array; for (let q = s * 3; q < (s + n) * 3; q++) a[q] = this.base[q] * k; this.col.needsUpdate = true; }
  private paint(i: number, k: number) { if (Math.abs(this.lv[i] - k) < 0.012) return; this.lv[i] = k; this.mul(this.span[i][0], this.span[i][1], k); }
  /** read every node's state again */
  refresh() { this.flick = []; this.ids.forEach((id, i) => { const s = (this.st[i] = cellState(id)); if (s === 'open') this.paint(i, 1.9); else if (s === 'dark') this.paint(i, 0.1); else this.flick.push(i); }); this.wire.forEach(([s, n, a, b], i) => { const o = (this.st[a] === 'open' ? 1 : 0) + (this.st[b] === 'open' ? 1 : 0), k = o === 2 ? 1.5 : o ? 0.6 : 0.16; if (this.wl[i] !== k) { this.wl[i] = k; this.mul(s, n, k); } }); }
  /** every node at once, for a moment */
  flash() { this.boost = 1; }
  update(dt: number, t: number) {
    this.boost = Math.max(0, this.boost - dt); if ((this.next -= dt) > 0) return; this.next = 0.09;
    for (const i of this.flick) { const s = hash(i, 9), n = Math.sin(Math.floor(t * 9) * 12.9 + s * 300) * 0.5 + 0.5; this.paint(i, this.st[i] === 'claimable' ? 1.3 + 1.1 * Math.sin(t * 2.6 + s * 9) : (n > 0.86 ? 0.2 : 0.55) + this.boost * 0.9); }
  }
}
