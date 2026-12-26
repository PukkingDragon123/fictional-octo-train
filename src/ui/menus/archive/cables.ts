// WHAT THE WEB HANGS ON (round 43): cables, pipes and chains between the nodes, laid anew every frame from where their
// ends swing. A live one carries current: bright pulses run along it from the open end. One that ends in the dark fades
// out on the way there.
import * as THREE from 'three';
import { LIT, NEAR_Z } from './webmat';

export interface Line { a: THREE.Vector3; b: THREE.Vector3; kind: 0 | 1 | 2; r: number; col: THREE.Color; /** how lit each end is, how strong the current, how far it has run (0..1) from which end */ la: number; lb: number; cur: number; run: number; from: 0 | 1; fa: number; fb: number; seed: number; sag: number; sway: number }
const SIDES = 6, SEG = 12, MAX = 110, V = MAX * (SEG + 1) * (SIDES + 1), LINKS = 1100;
const P = new THREE.Vector3(), Q = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), M = new THREE.Matrix4(), QT = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), QR = new THREE.Quaternion(), AX = new THREE.Vector3(0, 1, 0), HID = new THREE.Matrix4().makeScale(0, 0, 0);
/** a point along a line, 0..1: a sagging curve, or a pipe's elbow */
export function along(l: Line, u: number, out: THREE.Vector3): THREE.Vector3 {
  if (l.kind === 1) { const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, L1 = Math.abs(dx), L2 = Math.abs(dy), L = L1 + L2 + 1e-5, first = l.seed > 0.5, a = (first ? L1 : L2) / L, r = 0.045 / L; // across then up, or up then across, the corner rounded
    const pt = (w: number, o: THREE.Vector3) => { const z = l.a.z + (l.b.z - l.a.z) * w; if (first) return w < a ? o.set(l.a.x + dx * (a ? w / a : 1), l.a.y, z) : o.set(l.b.x, l.a.y + dy * ((w - a) / Math.max(1e-5, 1 - a)), z); return w < a ? o.set(l.a.x, l.a.y + dy * (a ? w / a : 1), z) : o.set(l.a.x + dx * ((w - a) / Math.max(1e-5, 1 - a)), l.b.y, z); };
    if (Math.abs(u - a) < r) { pt(Math.max(0, a - r), out); const e = pt(Math.min(1, a + r), Q), k = (u - a + r) / (2 * r), c = pt(a, B); return out.set(out.x * (1 - k) ** 2 + 2 * c.x * k * (1 - k) + e.x * k * k, out.y * (1 - k) ** 2 + 2 * c.y * k * (1 - k) + e.y * k * k, out.z + (e.z - out.z) * k); } return pt(u, out); }
  const s = 4 * u * (1 - u); out.lerpVectors(l.a, l.b, u); out.y -= l.sag * s; out.x += l.sway * s; out.z -= 0.05 * s; return out;
}
export class Cables {
  readonly group = new THREE.Group(); private pos = new Float32Array(V * 3); private nor = new Float32Array(V * 3); private col = new Float32Array(V * 3); private dat = new Float32Array(V * 4); private uvs = new Float32Array(V * 2); private geo = new THREE.BufferGeometry(); private mesh: THREE.Mesh; private mat: THREE.ShaderMaterial; private ch: THREE.InstancedMesh; private chC: THREE.InstancedBufferAttribute;
  constructor() {
    const ix: number[] = []; for (let l = 0; l < MAX; l++) for (let i = 0; i < SEG; i++) for (let k = 0; k < SIDES; k++) { const o = l * (SEG + 1) * (SIDES + 1) + i * (SIDES + 1) + k, p = o + SIDES + 1; ix.push(o, p, o + 1, o + 1, p, p + 1); }
    const A = (n: string, a: Float32Array, s: number) => { const t = new THREE.BufferAttribute(a, s); t.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(n, t); }; A('position', this.pos, 3); A('normal', this.nor, 3); A('aCol', this.col, 3); A('aDat', this.dat, 4); A('uv', this.uvs, 2); this.geo.setIndex(ix);
    const V0 = `attribute vec3 aCol; attribute vec4 aDat; varying vec3 vC, vN, vP; varying vec4 vD; varying vec2 vU; void main() { vC = aCol; vD = aDat; vU = uv; vN = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.0); vP = -q.xyz; gl_Position = projectionMatrix * q; ${NEAR_Z} }`;
    const F0 = `varying vec3 vC, vN, vP; varying vec4 vD; varying vec2 vU; uniform float t; ${LIT}
      float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() { if (vD.z < 0.25) discard; vec2 c = floor(vec2(vU.x * 260.0, vU.y * 6.0)); float n = h1(c), pipe = step(0.5, vD.w), tw = step(0.5, fract(vU.x * 38.0 + vU.y * 2.0)); vec3 base = vC * mix(mix(0.72, 1.18, tw), 0.8 + 0.4 * n, pipe) * (0.85 + 0.3 * n);
        vec3 o = wLight(base, normalize(vN), normalize(vP), vD.x, vec3(0.0), mix(0.10, 0.3, pipe));
        // the current: a thin bright skin with pulses running in it
        float cur = max(0.0, vD.y); if (cur > 0.0) { float u = vU.x * 3.2 - t * 1.7, q = fract(u), pu = smoothstep(0.0, 0.08, q) * smoothstep(0.42, 0.08, q), z = 0.5 + 0.5 * h1(vec2(floor(vU.x * 120.0), floor(t * 22.0))); vec3 gl = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.95, 0.7), pu); float core = pow(max(0.0, dot(normalize(vN), normalize(vP))), 1.6); o += gl * cur * (pu * 4.6 * core + 0.10 * core * z); }
        gl_FragColor = vec4(o, min(1.0, vD.z)); }`;
    this.mat = new THREE.ShaderMaterial({ vertexShader: V0, fragmentShader: F0, transparent: true, depthWrite: true, uniforms: { t: { value: 0 } } }); this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.group.add(this.mesh);
    // chain links: a flat ring, every other one turned
    const ring = new THREE.TorusGeometry(0.0145, 0.0052, 5, 8); ring.scale(0.78, 1.45, 1); this.ch = new THREE.InstancedMesh(ring, new THREE.ShaderMaterial({ uniforms: this.mat.uniforms, vertexShader: `attribute vec4 iC; varying vec4 vI; varying vec3 vN, vP; void main() { vI = iC; vN = normalMatrix * (mat3(instanceMatrix) * normal); vec4 q = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vP = -q.xyz; gl_Position = projectionMatrix * q; ${NEAR_Z} }`, fragmentShader: `varying vec4 vI; varying vec3 vN, vP; ${LIT} void main() { if (vI.y < 0.25) discard; vec3 o = wLight(vec3(0.26, 0.24, 0.20), normalize(vN), normalize(vP), vI.x, vec3(0.0), 0.4); o += vec3(1.0, 0.8, 0.4) * max(0.0, vI.z) * 2.6; gl_FragColor = vec4(o, min(1.0, vI.y)); }`, transparent: true, depthWrite: true }), LINKS);
    this.chC = new THREE.InstancedBufferAttribute(new Float32Array(LINKS * 4), 4); this.chC.setUsage(THREE.DynamicDrawUsage); ring.setAttribute('iC', this.chC); this.ch.frustumCulled = false; for (let i = 0; i < LINKS; i++) this.ch.setMatrixAt(i, HID); this.mesh.renderOrder = this.ch.renderOrder = 10; this.group.add(this.ch);
  }
  lay(lines: Line[], t: number) {
    this.mat.uniforms.t.value = t; let n = 0, c = 0; const { pos, nor, col, dat, uvs } = this;
    for (const l of lines) {
      const L = l.a.distanceTo(l.b) + 1e-4, li = (u: number) => l.la + (l.lb - l.la) * u, fa = (u: number) => l.fa + (l.fb - l.fa) * u, cu = (u: number) => { const w = l.from ? 1 - u : u; return w <= l.run ? l.cur * (l.run < 1 ? 1 + 3 * Math.exp(-(l.run - w) * 9) : 1) : 0; };
      if (l.kind === 2) { const m = Math.max(2, Math.round((L * (1 + l.sag)) / 0.032)); for (let i = 0; i <= m && c < LINKS; i++) { const u = i / m; along(l, u, P); along(l, Math.min(1, u + 0.02), Q); T.copy(Q).sub(P); if (u > 0.98) { along(l, u - 0.02, Q); T.copy(P).sub(Q); } T.normalize(); QT.setFromUnitVectors(AX, T); if (i % 2) QT.multiply(QR.setFromAxisAngle(AX, Math.PI / 2)); M.compose(P, QT, S); this.ch.setMatrixAt(c, M); const k = Math.floor((t * 9 - i * 0.6 * (l.from ? -1 : 1)) % 14); this.chC.setXYZW(c, li(u), fa(u), cu(u) > 0 ? cu(u) * (((k % 14) + 14) % 14 < 2 ? 1 : 0.05) : 0, 0); c++; } continue; }
      if (n >= MAX) continue; const o0 = n * (SEG + 1) * (SIDES + 1);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG; along(l, u, P); along(l, Math.min(1, u + 0.012), Q); T.copy(Q).sub(P); if (u > 0.985) { along(l, u - 0.012, Q); T.copy(P).sub(Q); } T.normalize(); N.crossVectors(T, UP).normalize(); if (N.lengthSq() < 0.5) N.set(1, 0, 0); B.crossVectors(N, T);
        const r = l.r, lt = li(u), f = fa(u), q = cu(u), w = l.from ? 1 - u : u; for (let k = 0; k <= SIDES; k++) { const a = (k / SIDES) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), o = o0 + i * (SIDES + 1) + k, x = N.x * cs + B.x * sn, y = N.y * cs + B.y * sn, z = N.z * cs + B.z * sn; pos[o * 3] = P.x + x * r; pos[o * 3 + 1] = P.y + y * r; pos[o * 3 + 2] = P.z + z * r; nor[o * 3] = x; nor[o * 3 + 1] = y; nor[o * 3 + 2] = z; col[o * 3] = l.col.r; col[o * 3 + 1] = l.col.g; col[o * 3 + 2] = l.col.b; dat[o * 4] = lt; dat[o * 4 + 1] = q; dat[o * 4 + 2] = f; dat[o * 4 + 3] = l.kind; uvs[o * 2] = w * L; uvs[o * 2 + 1] = k / SIDES; }
      } n++;
    }
    this.geo.setDrawRange(0, n * SEG * SIDES * 6); for (const k of ['position', 'normal', 'aCol', 'aDat', 'uv']) this.geo.attributes[k].needsUpdate = true;
    for (let i = c; i < this.last; i++) this.ch.setMatrixAt(i, HID); this.last = c; this.ch.count = Math.max(1, c); this.ch.instanceMatrix.needsUpdate = true; this.chC.needsUpdate = true;
  }
  private last = 0;
  dispose() { this.geo.dispose(); this.mat.dispose(); this.ch.geometry.dispose(); (this.ch.material as THREE.Material).dispose(); this.ch.dispose(); }
}
