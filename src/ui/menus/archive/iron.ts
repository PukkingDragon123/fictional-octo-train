// THE SKILL TREE'S IRONWORK (round 49): the Blender-made parts of the tree and its viewer (tools/blender/ui/tree.py, viewer.py)
// and the light on them. They are all lit alike: a warm lamp over the left shoulder, a cool one low on the right, a bright
// window for the metal to show (./nodes.ts room). `iA` tints a part by the light that comes out of its own socket.
//   const I = await iron();  I.one('medal')  a Group    I.many('frame', 40)  the same part many times over (Many)
import * as THREE from 'three';
import { uiModel, type UiModel } from '../../kit/uiModel';
import { ROOM } from './nodes';

export interface IronU { [k: string]: { value: unknown }; uLit: { value: number } }
const V = /* glsl */`
#ifdef USE_INSTANCING
attribute vec4 iA;
#else
uniform vec4 iA;
#endif
varying vec3 vN, vV, vP; varying vec2 vU; varying vec4 vA;
void main() { vU = uv; vA = iA; vP = position * 1000.0; mat4 M = modelViewMatrix;
#ifdef USE_INSTANCING
  M = M * instanceMatrix;
#endif
  vec4 q = M * vec4(position, 1.0); vV = -q.xyz; vN = mat3(M) * normal; gl_Position = projectionMatrix * q; }`;
const F = ROOM + /* glsl */`
uniform sampler2D map; uniform float uLit, uR, uM, uHeat; varying vec3 vN, vV, vP; varying vec2 vU; varying vec4 vA;
void main() {
  vec3 b = texture2D(map, vU).rgb, N = normalize(vN), W = normalize(vV); if (!gl_FrontFacing) N = -N; float k = max(0.0, dot(N, normalize(vec3(-0.5, 0.68, 0.62)))), h = N.y * 0.5 + 0.5, c2 = max(0.0, dot(N, normalize(vec3(0.85, -0.2, 0.42)))), ft = max(0.0, N.z); vec3 R = reflect(-W, N), E = room(R, uR);
  vec3 D = vec3(1.0, 0.93, 0.82) * k * 1.5 + vec3(0.40, 0.41, 0.44) * h + vec3(0.28, 0.40, 0.60) * c2 + vec3(0.12) * ft; float fr = pow(1.0 - max(0.0, dot(N, W)), 4.0), r = length(vP.xy) ;
  vec3 c = b * D * (1.0 - uM * 0.5) + b * E * uM * 1.25 + E * (0.03 + 0.25 * fr) * (1.0 - uR * 0.75) * step(0.05, 1.0 - uR); c *= uLit * vA.a;
  // the socket's own light falls on the inside of its frame and on the lamp's rim
  c += (1.0 - uHeat) * b * vA.rgb * (1.9 * exp(-max(0.0, r - 27.0) / 7.0) + 1.5 * exp(-length(vP.xy - vec2(0.0, 56.0)) / 9.0)) * (0.35 + 0.65 * ft);
  float g = step(1.0, vA.a) * 0.0; c += uHeat * vA.rgb * (0.35 + 0.65 * ft); gl_FragColor = vec4(c, 1.0 - 0.6 * uHeat * min(1.0, vA.r) - g);
}`;
const proto = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, side: THREE.DoubleSide });
const mats = new Map<THREE.Material, THREE.ShaderMaterial>(), LIT = { value: 1 };
function twin(m: THREE.MeshStandardMaterial): THREE.ShaderMaterial { let t = mats.get(m); if (!t) { t = proto.clone(); t.uniforms = { map: { value: m.map }, uLit: LIT, uR: { value: m.roughness }, uM: { value: m.metalness }, uHeat: { value: 0 }, iA: { value: new THREE.Vector4(0, 0, 0, 1) } }; mats.set(m, t); } return t; }
/** one part many times over: at(i, matrix), light(i, r, g, b, lit) */
export class Many {
  readonly g = new THREE.Group(); private ms: THREE.InstancedMesh[] = []; private a: THREE.InstancedBufferAttribute; n = 0;
  constructor(part: THREE.Object3D | { geo: THREE.BufferGeometry; mat: THREE.Material }[], readonly max: number) {
    const l = Array.isArray(part) ? part : (part.children as THREE.Mesh[]).map((q) => ({ geo: q.geometry, mat: twin(q.material as THREE.MeshStandardMaterial) as THREE.Material })); this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4).fill(0), 4); this.a.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < max; i++) (this.a.array as Float32Array)[i * 4 + 3] = 1;
    let mx: THREE.InstancedBufferAttribute | null = null; for (const q of l) { const g = new THREE.BufferGeometry(); for (const k of Object.keys(q.geo.attributes)) g.setAttribute(k, q.geo.attributes[k]); g.setIndex(q.geo.index); g.setAttribute('iA', this.a); const m = new THREE.InstancedMesh(g, q.mat, max); if (mx) m.instanceMatrix = mx; else { mx = m.instanceMatrix; mx.setUsage(THREE.DynamicDrawUsage); } m.frustumCulled = false; m.count = 0; this.ms.push(m); this.g.add(m); }
  }
  at(i: number, m: THREE.Matrix4) { this.ms[0].setMatrixAt(i, m); }
  light(i: number, r: number, g: number, b: number, lit = 1) { this.a.setXYZW(i, r, g, b, lit); }
  done(n: number) { this.n = n; for (const m of this.ms) { m.count = n; m.visible = n > 0; } this.ms[0].instanceMatrix.needsUpdate = true; this.a.needsUpdate = true; }
  dispose() { for (const m of this.ms) { m.geometry.dispose(); m.dispose(); } this.g.removeFromParent(); }
}
export interface Iron { one(part: string): THREE.Group; many(part: string, max: number): Many; geo(part: string): THREE.BufferGeometry; /** all of it brighter or darker */ lit: { value: number } }
/** the parts, in units of a pixel */
export async function iron(): Promise<Iron> {
  const M: UiModel[] = await Promise.all([uiModel('tree'), uiModel('viewer')]), raw = (p: string) => { const m = M.find((q) => q.has(p)); if (!m) throw new Error('[tree] no part ' + p); return m.part(p); };
  return { lit: LIT, geo: (p) => (raw(p).children[0] as THREE.Mesh).geometry, many(p, n) { const l = (raw(p).children as THREE.Mesh[]).map((q) => { let m = twin(q.material as THREE.MeshStandardMaterial); if (p === 'link') { m = m.clone(); m.uniforms = { ...twin(q.material as THREE.MeshStandardMaterial).uniforms, uHeat: { value: 1 } }; } return { geo: q.geometry, mat: m as THREE.Material }; }); return new Many(l, n); }, one(p) { const g = raw(p), o = new THREE.Group(); for (const q of [...g.children] as THREE.Mesh[]) { const m = twin(q.material as THREE.MeshStandardMaterial).clone(); m.uniforms = { ...twin(q.material as THREE.MeshStandardMaterial).uniforms, iA: { value: new THREE.Vector4(0, 0, 0, 1) } }; q.material = m; q.frustumCulled = false; q.scale.setScalar(1000); o.add(q); } o.name = p; return o; } };
}
export function ironGone() { for (const m of mats.values()) m.dispose(); mats.clear(); }
