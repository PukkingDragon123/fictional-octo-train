// WHAT THE GAMES SHARE (round 47): the gauges that hang before the eye, a board that can be parted, a nail that bends, the
// glint of a clean hit, sawdust and chips.
import * as THREE from 'three';
import { craftNow, part, craftMat, type CraftModel } from '../look';
import type { UiModel } from '../../../ui/kit/uiModel';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const near = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const clamp = THREE.MathUtils.clamp, clamp01 = (v: number) => clamp(v, 0, 1);
/** smooth wandering noise, -1..1 */
export const wander = (t: number, s = 0) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.9 + s * 2.1) * 0.3 + Math.sin(t * 0.61 + s * 3.7) * 0.4;
export const kit = (n: CraftModel): UiModel => { const m = craftNow(n); if (!m) throw new Error('craft model not here yet: ' + n); return m; };
/** a piece of the wood kit: out of the workshop's pack when the table stands in one, else the old one */
const REAL: Record<string, string[]> = { hook: ['hookstop'], stock: ['stock'], batten: ['batten'], cutend: ['cutend'], nail: ['nail'], hammer: ['hammer'], saw: ['saw_blade', 'saw_grip'] };
export const tool = (set: { shop?: { thing(...n: string[]): THREE.Group } }, m: UiModel, n: string): THREE.Group => (set.shop && REAL[n] ? set.shop.thing(...REAL[n]) : part(m, n));
export const geoOf = (g: THREE.Object3D): THREE.Mesh[] => { const l: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) l.push(o as THREE.Mesh); }); return l; };

/** a gauge: Blender parts in a group before the eye. It swings in, breathes, jumps when struck */
export class Gauge {
  g = new THREE.Group(); p: Record<string, THREE.Group> = {}; private s = 0; private v = 0; private j = 0; private jv = 0; private t = Math.random() * 9; out = false;
  constructor(parent: THREE.Group, m: UiModel, names: Record<string, [number, number, number]>, private x: number, private y: number, private size: number, private yaw = 0) {
    for (const [n, at] of Object.entries(names)) { const q = part(m, n); q.position.set(...at); for (const o of geoOf(q)) o.castShadow = o.receiveShadow = false; this.g.add(q); this.p[n] = q; } parent.add(this.g); this.g.visible = false;
  }
  jolt(k = 1) { this.jv += 9 * k; }
  step(dt: number) {
    this.t += dt; const to = this.out ? 0 : 1; this.v += ((to - this.s) * 130 - this.v * 15) * dt; this.s = Math.max(0, this.s + this.v * dt); this.jv += (-this.j * 420 - this.jv * 13) * dt; this.j += this.jv * dt;
    const g = this.g, k = this.s; g.visible = k > 0.02; g.scale.setScalar(Math.max(0.001, this.size * (0.6 + 0.4 * k) * (1 + this.j * 0.12))); g.position.set(this.x + Math.sign(this.x || 1) * (1 - k) * 0.5, this.y + Math.sin(this.t * 1.5) * 0.0024 + this.j * 0.004, 0); g.rotation.set(Math.sin(this.t * 1.1) * 0.03 + 0.06, this.yaw + Math.sin(this.t * 0.8) * 0.05, this.j * 0.05 * Math.sign(this.x || 1));
  }
  gone() { this.g.removeFromParent(); }
}

/** a mesh parted at x: what is left of it, what is right of it */
export function split(geo: THREE.BufferGeometry, x: number): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const q = geo.index ? geo.toNonIndexed() : geo, P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, out: number[][] = [[], []];
  const get = (i: number) => [P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U.getX(i), U.getY(i)];
  for (let i = 0; i < P.count; i += 3) { const T = [get(i), get(i + 1), get(i + 2)]; for (const s of [0, 1]) {
    const sg = s ? 1 : -1, r: number[][] = []; for (let a = 0; a < 3; a++) { const A = T[a], B = T[(a + 1) % 3], da = (A[0] - x) * sg, db = (B[0] - x) * sg; if (da >= 0) r.push(A); if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); r.push(A.map((v, j) => v + (B[j] - v) * k)); } }
    for (let a = 1; a + 1 < r.length; a++) out[s].push(...r[0], ...r[a], ...r[a + 1]);
  } }
  return out.map((l) => { const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(new Float32Array(l), 8); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3)); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(b, 2, 6)); return g; }) as [THREE.BufferGeometry, THREE.BufferGeometry];
}

/** a nail whose shank can be bent: k metres off true at the head, the lean's way in the table plane */
export class Bender {
  readonly m: THREE.Mesh; private base: Float32Array; private last = NaN;
  constructor(g: THREE.Group, private len: number) { const q = geoOf(g)[0]; q.geometry = q.geometry.clone(); this.m = q; this.base = Float32Array.from(q.geometry.attributes.position.array as Float32Array); }
  bend(dx: number, dz: number, foot: number) {
    const sig = Math.round(dx * 1e5) * 7919 + Math.round(dz * 1e5) * 13 + Math.round(foot * 1e4); if (sig === this.last) return; this.last = sig;
    const a = this.m.geometry.attributes.position as THREE.BufferAttribute, b = this.base, f = Math.min(0.98, foot), am = Math.min(1.4, Math.hypot(dx, dz) / this.len * 1.7), ux = dx / (Math.hypot(dx, dz) || 1), uz = dz / (Math.hypot(dx, dz) || 1);
    // the part out of the wood goes round an arc: it leans more the higher it stands
    for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], h = (y + this.len) / this.len, k = Math.max(0, (h - f) / (1 - f)), L = this.len * (1 - f), y0 = -this.len + f * this.len; if (k <= 0 || am < 0.01) { a.setXYZ(i, x, y, z); continue; } const an = am * k, r = L / am, s = x * ux + z * uz, side = -x * uz + z * ux, up = y0 + Math.sin(an) * r - s * Math.sin(an), o = (1 - Math.cos(an)) * r + s * Math.cos(an); a.setXYZ(i, o * ux - side * uz, up, o * uz + side * ux); }
    a.needsUpdate = true; this.m.geometry.computeVertexNormals();
  }
}

// ---------------------------------------------------------------- the glint of a clean hit
let star: THREE.BufferGeometry | null = null;
const starGeo = () => { if (star) return star; const s = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 4 === 0 ? 1 : i % 4 === 2 ? 0.42 : 0.13; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return (star = new THREE.ShapeGeometry(s)); };
export class Glints {
  g = new THREE.Group(); private l: { m: THREE.Mesh; t: number; k: number }[] = [];
  constructor() { for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(starGeo(), new THREE.MeshBasicMaterial({ color: 0xfff3cf, toneMapped: false, transparent: true, depthTest: false })); m.visible = false; m.renderOrder = 9; m.raycast = () => {}; this.g.add(m); this.l.push({ m, t: 9, k: 1 }); } }
  at(w: THREE.Vector3, k: number) { const q = this.l.reduce((a, b) => (b.t > a.t ? b : a)); q.t = 0; q.k = k; q.m.position.copy(w); q.m.rotation.z = Math.random() * 0.4 - 0.2; }
  update(dt: number) { for (const q of this.l) { q.t += dt; const a = q.t / 0.3; q.m.visible = a < 1; if (a < 1) { const s = 0.034 * q.k * (a < 0.25 ? a / 0.25 : 1 - ((a - 0.25) / 0.75) ** 2 * 0.98); q.m.scale.set(s, s, s); q.m.rotation.z += dt * 1.6; } } }
}

/** little chips of a model's own stuff: a part's texture on small bits, shown one after another */
export class Chips {
  readonly m: THREE.InstancedMesh; n = 0; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  constructor(model: UiModel, name: string, max: number, size: [number, number, number], tint = 0xffffff) {
    const src = geoOf(part(model, name))[0], u = src.geometry.attributes.uv, g = new THREE.BoxGeometry(...size), a = g.attributes.uv as THREE.BufferAttribute, i = Math.floor(u.count / 2), x = u.getX(i), y = u.getY(i); for (let k = 0; k < a.count; k++) a.setXY(k, x + (a.getX(k) - 0.5) * 0.002, y + (a.getY(k) - 0.5) * 0.002);
    this.m = new THREE.InstancedMesh(g, craftMat(model.map, 0.05, tint), max); this.m.count = 0; this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.m.raycast = () => {};
  }
  add(x: number, y: number, z: number, s = 1, ry = Math.random() * 6, rx = (Math.random() - 0.5) * 0.8) { if (this.n >= this.m.instanceMatrix.count) return; this.q.setFromEuler(this.e.set(rx, ry, 0)); this.m.setMatrixAt(this.n++, this.M.compose(V(x, y, z), this.q, V(s, s, s))); this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; }
}
/** a flat dark or chalk mark lying on a surface */
export function mark(w: number, d: number, color: number, opacity = 1): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.raycast = () => {}; return m; }
