// THE DRAWING BESIDE THE WORDS (round 43): what a node lets the player build or make, as a small blueprint in the air:
// the thing itself, come apart along its own seams, slowly turning, each part edged in chalk, drifting home and out again.
import * as THREE from 'three';
import { slid } from './frame';
import { objDef, objectGeometry } from '../../../world/objects';
import type { TileObject } from '../../../world/zone';
import { itemGeometry } from '../../../items/itemMeshes';
import { worldMaterial } from '../../../gfx/materials';
import { NEAR_Z, nodeU, webMat } from './webmat';

/** the loose parts of a mesh, by which corners touch */
function parts(src: THREE.BufferGeometry, max: number): THREE.BufferGeometry[] {
  const g = src.index ? src.toNonIndexed() : src.clone(), P = g.attributes.position, n = P.count / 3, ids = new Map<string, number>(), up: number[] = []; const find = (a: number): number => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }; const tri: number[] = [];
  for (let i = 0; i < n; i++) { let r = -1; for (let k = 0; k < 3; k++) { const j = i * 3 + k, key = `${Math.round(P.getX(j) * 400)},${Math.round(P.getY(j) * 400)},${Math.round(P.getZ(j) * 400)}`; let id = ids.get(key); if (id === undefined) { id = up.length; up.push(id); ids.set(key, id); } const f = find(id); if (r < 0) r = f; else if (f !== r) up[f] = r; r = find(r); } tri.push(r); }
  const by = new Map<number, number[]>(); tri.forEach((q, i) => { const f = find(q); let l = by.get(f); if (!l) by.set(f, (l = [])); l.push(i); }); let list = [...by.values()].sort((a, b) => b.length - a.length); if (list.length > max) { const rest = list.slice(max); list = list.slice(0, max); const mid = (l: number[]) => { let x = 0, y = 0, z = 0; for (const t of l) { x += P.getX(t * 3); y += P.getY(t * 3); z += P.getZ(t * 3); } return [x / l.length, y / l.length, z / l.length]; }, ms = list.map(mid); for (const r of rest) { const m = mid(r); let b = 0, bd = 1e9; ms.forEach((q, i) => { const d = (q[0] - m[0]) ** 2 + (q[1] - m[1]) ** 2 + (q[2] - m[2]) ** 2; if (d < bd) { bd = d; b = i; } }); list[b].push(...r); } }
  return list.map((l) => { const o = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) { const a = g.attributes[k] as THREE.BufferAttribute, s = a.itemSize, A = new (a.array.constructor as Float32ArrayConstructor)(l.length * 3 * s); l.forEach((t, i) => { for (let j = 0; j < 3 * s; j++) A[i * 3 * s + j] = a.array[t * 3 * s + j]; }); o.setAttribute(k, new THREE.BufferAttribute(A, s, a.normalized)); } return o; });
}
/** the thing's own mesh: a piece of furniture or an item */
export function meshOf(m: { obj?: string; item?: string }): THREE.BufferGeometry | null {
  if (m.item) return itemGeometry(m.item); if (m.obj) { const d = objDef(m.obj); return d ? objectGeometry(d, { uid: 0, key: m.obj, x: 0, y: 0, rot: 0, state: {} } as unknown as TileObject) : null; } return null;
}
const LINE_V = `varying float vD; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vD = position.y; gl_Position = projectionMatrix * q; ${NEAR_Z} gl_Position.z -= 0.0008 * gl_Position.w; }`;
export class Draft {
  readonly g = new THREE.Group(); private turn = new THREE.Group(); private ps: { o: THREE.Group; d: THREE.Vector3 }[] = []; private u = nodeU(); private t = 0; private line: THREE.ShaderMaterial; private mat: THREE.Material | null = null; show = 0; on = false; key = '';
  constructor() { this.g.add(this.turn); this.g.visible = false; this.u.uRim.value.setHex(0x4a9ae0).multiplyScalar(0.6); this.line = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: LINE_V, fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(vec3(0.55, 0.85, 1.0) * 1.15, 0.6 * k); }' }); }
  set(key: string, geo: () => THREE.BufferGeometry | null) {
    if (key === this.key) return; this.key = key; this.clear(); this.show = 0; const G = key ? geo() : null; this.on = !!G; if (!G) return; G.computeBoundingBox(); const bb = G.boundingBox!, c = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()), s = 1 / Math.max(z.y, Math.hypot(z.x, z.z) * 0.86); this.mat = webMat(worldMaterial({}), this.u);
    for (const p of parts(G, 9)) { p.computeBoundingBox(); const m = p.boundingBox!.getCenter(new THREE.Vector3()), o = new THREE.Group(), me = new THREE.Mesh(p, this.mat), e = new THREE.LineSegments(new THREE.EdgesGeometry(p, 32), this.line); me.frustumCulled = e.frustumCulled = false; me.renderOrder = 10; e.renderOrder = 11; o.add(me, e); const d = m.sub(c); d.y *= 1.15; this.ps.push({ o, d: d.multiplyScalar(0.85) }); o.position.copy(c).negate(); this.turn.add(o); o.userData.h = o.position.clone(); } this.turn.scale.setScalar(s); this.t = 0;
  }
  tick(dt: number, cam: THREE.PerspectiveCamera, x: number, y: number, size: number, hide: boolean) {
    this.show += ((this.on && !hide ? 1 : 0) - this.show) * (1 - Math.exp(-7 * dt)); this.g.visible = this.show > 0.03; if (!this.g.visible) return; this.t += dt; const h = Math.tan((cam.fov * Math.PI) / 360) * 3; this.g.position.set(x * h * cam.aspect, (y - slid(cam)) * h, -3).applyQuaternion(cam.quaternion).add(cam.position); this.g.quaternion.copy(cam.quaternion); this.g.scale.setScalar(size * h * (0.7 + 0.3 * this.show)); this.turn.rotation.set(0.32, this.t * 0.5, 0, 'XYZ');
    const b = 0.5 - 0.5 * Math.cos(this.t * 0.75), k = 0.25 + 0.75 * b * b * (3 - 2 * b); for (const p of this.ps) p.o.position.copy(p.o.userData.h as THREE.Vector3).addScaledVector(p.d, k); this.u.uFade.value = this.show; this.u.uLit.value = 0.95; this.line.uniforms.k.value = this.show;
  }
  private clear() { for (const p of this.ps) { p.o.traverse((q) => { const m = q as THREE.Mesh; m.geometry?.dispose(); }); p.o.removeFromParent(); } this.ps = []; this.mat?.dispose(); this.mat = null; }
  dispose() { this.clear(); this.line.dispose(); this.g.removeFromParent(); }
}
