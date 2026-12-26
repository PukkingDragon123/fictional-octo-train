// THE SHEET (round 44): a level of the survey as paper. The floors the unit has seen are inked onto the sheet, a pixel plan
// with the walls' shadows on it, and the walls stand up out of it as cut paper, each springing up the moment it is known.
// Local units are tiles: x right, y up the sheet, z off the paper. Only what is new is painted or raised.
import * as THREE from 'three';
import type { Zone } from '../../world/zone';
import { Page } from '../kit/px';

const MAX = 9000, T = 8;
const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; };
/** the blank survey sheet, eight tiles square: cream stock, a pale printed grid, fibres */
let blank: THREE.CanvasTexture | null = null;
function sheetTex(): THREE.CanvasTexture {
  if (blank) return blank; const n = 8 * T, p = new Page(n, n); p.clear('#dccf9f');
  for (let i = 0; i < 900; i++) { const x = Math.floor(hash(i, 3) * n), y = Math.floor(hash(i, 9) * n); p.box(x, y, 1 + Math.floor(hash(i, 5) * 3), 1, hash(i, 7) > 0.5 ? '#e6dab0' : '#d2c492'); }
  for (let i = 0; i < 8; i++) { p.box(i * T, 0, 1, n, i ? '#c3c19a' : '#8fae9c'); p.box(0, i * T, n, 1, i ? '#c3c19a' : '#8fae9c'); }
  blank = tex(p.cv); blank.wrapS = blank.wrapT = THREE.RepeatWrapping; return blank;
}
let stock: THREE.CanvasTexture | null = null;
/** a cut edge of card: the ink line along its top */
function cardTex(): THREE.CanvasTexture { if (stock) return stock; const p = new Page(16, 16); p.clear('#f4ead0'); for (let i = 0; i < 40; i++) p.box(hash(i, 1) * 16, hash(i, 2) * 16, 2, 1, hash(i, 4) > 0.5 ? '#fff8e2' : '#e2d5b0'); p.box(0, 0, 16, 3, '#fffdf2'); p.box(0, 13, 16, 3, '#c9b98c'); stock = tex(p.cv); return stock; }

export class Relief {
  readonly root = new THREE.Group(); private plan: Page; private planT: THREE.CanvasTexture; private walls: THREE.InstancedMesh; private born: THREE.InstancedBufferAttribute; private n = 0; private done: Uint8Array; private edge: Uint8Array;
  private uT = { value: 0 }; private m4 = new THREE.Matrix4(); private col = new THREE.Color(); private mats: THREE.Material[] = [];
  constructor(readonly z: Zone, clip: THREE.Plane[]) {
    const { W, H } = z; this.done = new Uint8Array(W * H); this.edge = new Uint8Array(W * H); this.plan = new Page(W * T, H * T); this.plan.clear(); this.planT = tex(this.plan.cv);
    const mat = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, clippingPlanes: clip, ...o }); this.mats.push(m); return m; };
    const R = 160, g = new THREE.PlaneGeometry(W + R, H + R), uv = g.attributes.uv as THREE.BufferAttribute, ps = g.attributes.position; for (let i = 0; i < 4; i++) uv.setXY(i, (ps.getX(i) + W / 2) / 8, (ps.getY(i) - H / 2) / 8);
    const base = new THREE.Mesh(g, mat({ map: sheetTex() })); base.position.set(W / 2, -H / 2, 0); this.root.add(base);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat({ map: this.planT, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); top.position.set(W / 2, -H / 2, 0.01); top.renderOrder = 1; this.root.add(top);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0, 0.5); this.born = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); this.born.setUsage(THREE.DynamicDrawUsage); box.setAttribute('aBorn', this.born);
    const wm = mat({ map: cardTex() }); wm.onBeforeCompile = (s) => { s.uniforms.uT = this.uT; s.vertexShader = 'attribute float aBorn; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float k_ = clamp((uT - aBorn) / 0.42, 0.0, 1.0); transformed.z *= k_ >= 1.0 ? 1.0 : 1.0 - exp(-6.0 * k_) * cos(9.0 * k_);'); }; wm.customProgramCacheKey = () => 'relief';
    this.walls = new THREE.InstancedMesh(box, wm, MAX); this.walls.count = 0; this.walls.frustumCulled = false; this.root.add(this.walls);
  }
  private raise(x: number, y: number, w: number, d: number, h: number, c: number, at: number) {
    if (this.n >= MAX) return; const i = this.n++; this.m4.makeScale(w, d, h); this.m4.setPosition(x, -y, 0); this.walls.setMatrixAt(i, this.m4); this.walls.setColorAt(i, this.col.setHex(c)); this.born.setX(i, at);
  }
  /** take in whatever has been seen since last time; `from` is where it spreads out from when the sheet is first unfolded */
  take(t: number, from: { x: number; y: number }, first: boolean): boolean {
    this.uT.value = t; const { W, H, explored: ex, floor, solid, wallN, wallW } = this.z, p = this.plan; let any = false; const n0 = this.n;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, seen = ex[i];
      if (seen && !this.done[i] && floor[i]) {
        this.done[i] = 1; any = true; const X = x * T, Y = y * T, r = hash(x, y), a = (x + y) & 1; p.box(X, Y, T, T, a ? '#e6c678' : '#dcba68'); if (r > 0.6) p.box(X + 1 + r * 4, Y + 2 + hash(y, x) * 4, 2, 1, '#c8a45a'); if (r < 0.18) p.box(X + 2 + r * 20, Y + 5, 1, 1, '#eccb70');
        // the ink where the known floor ends
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || !floor[ny * W + nx]) p.box(dx > 0 ? X + T - 1 : X, dy > 0 ? Y + T - 1 : Y, dx ? 1 : T, dy ? 1 : T, '#7a5a20'); }
        if (wallN[i]) { p.box(X, Y, T, 3, '#97763a'); p.box(X, Y + 3, T, 1, '#b8944e'); } if (wallW[i]) { p.box(X, Y, 3, T, '#97763a'); p.box(X + 3, Y, 1, T, '#b8944e'); }
        const s = solid[i]; if (s) { const hh = s === 1 ? 0.55 : 0.32, k = 0.62 + r * 0.2; p.box(X + 2, Y + 3, T - 2, T - 3, '#97763a'); this.raise(x + 0.5, y + 0.5, k, k, hh, s === 1 ? 0xb98a4a : 0xd8b070, first ? t + Math.hypot(x - from.x, y - from.y) * 0.011 : t); }
      }
      if (!(this.edge[i] & 1) && wallN[i] && (seen || (y > 0 && ex[i - W]))) { this.edge[i] |= 1; any = true; this.raise(x + 0.5, y, 1.12, 0.17, 1.0 + hash(x, y + 7) * 0.06, 0xffffff, first ? t + Math.hypot(x - from.x, y - from.y) * 0.011 : t); }
      if (!(this.edge[i] & 2) && wallW[i] && (seen || (x > 0 && ex[i - 1]))) { this.edge[i] |= 2; any = true; this.raise(x, y + 0.5, 0.17, 1.12, 1.0 + hash(x + 7, y) * 0.06, 0xf0e4c8, first ? t + Math.hypot(x - from.x, y - from.y) * 0.011 : t); }
    }
    if (any) { this.planT.needsUpdate = true; if (this.n !== n0) { this.walls.count = this.n; this.walls.instanceMatrix.needsUpdate = true; this.born.needsUpdate = true; if (this.walls.instanceColor) this.walls.instanceColor.needsUpdate = true; } }
    return any;
  }
  time(t: number) { this.uT.value = t; }
  dispose() { this.root.removeFromParent(); this.planT.dispose(); this.walls.geometry.dispose(); this.walls.dispose(); for (const m of this.mats) m.dispose(); }
}
/** a small picture of a level's survey for its index card */
export function thumb(z: Zone, w: number, h: number): Page {
  const p = new Page(w, h); p.clear(); let x0 = z.W, y0 = z.H, x1 = 0, y1 = 0; const ex = z.explored; for (let y = 0; y < z.H; y++) for (let x = 0; x < z.W; x++) if (ex[y * z.W + x] && z.floor[y * z.W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < x0) return p; const s = Math.min(3, w / (x1 - x0 + 1), h / (y1 - y0 + 1)), ox = (w - (x1 - x0 + 1) * s) / 2, oy = (h - (y1 - y0 + 1) * s) / 2;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * z.W + x; if (!ex[i] || !z.floor[i]) continue; p.box(ox + (x - x0) * s, oy + (y - y0) * s, Math.max(1, s), Math.max(1, s), '#b07c1e'); if (z.wallN[i]) p.box(ox + (x - x0) * s, oy + (y - y0) * s, Math.max(1, s), 1, '#3a2a10'); if (z.wallW[i]) p.box(ox + (x - x0) * s, oy + (y - y0) * s, 1, Math.max(1, s), '#3a2a10'); }
  return p;
}
