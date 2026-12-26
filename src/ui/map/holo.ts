// THE LEVEL IN LIGHT (round 45): what the unit has seen, thrown up over the projector's glass. The floor is a plan painted
// in light, the walls stand up out of it with a bright edge along their tops, doors in amber, what stands in the rooms as
// low blocks; every piece shoots up the moment it is known, and a sweep runs out from the unit over all of it.
// Local units are tiles: x right, y away, z up. It is only drawn inside the glass (uBox, the device's millimetres).
import * as THREE from 'three';
import type { Zone } from '../../world/zone';
import { Page } from '../kit/px';

const MAX = 9000, T = 8;
const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** what every part of the picture shares: the time, the window, the sweep, how far the picture is up */
export interface HoloU { uT: { value: number }; uInv: { value: THREE.Matrix4 }; uBox: { value: THREE.Vector4 }; uMe: { value: THREE.Vector3 }; uOn: { value: number }; uFlat: { value: number }; uHue: { value: number }; [k: string]: THREE.IUniform }
export const holoU = (): HoloU => ({ uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uBox: { value: new THREE.Vector4() }, uMe: { value: new THREE.Vector3() }, uOn: { value: 0 }, uFlat: { value: 1 }, uHue: { value: 0 } });
const VARY = 'uniform float uT, uOn, uHue; uniform vec4 uBox; uniform vec3 uMe; varying vec3 vB; varying vec2 vTile;\n', HEAD = VARY + /* glsl */`
float edge() { vec2 d = min(vB.xy - uBox.xy, uBox.zw - vB.xy); float e = min(d.x, d.y); if (e < 0.0) discard; return smoothstep(0.0, 9.0, e); }
float sweep() { float d = distance(vTile, uMe.xy), r = mod(uT * 9.0, 52.0); return smoothstep(3.6, 0.0, abs(d - r + 1.8)) * step(d, r) * smoothstep(50.0, 20.0, r); }
vec3 hue(vec3 c) { return mix(c, vec3(max(c.r, max(c.g, c.b))) * vec3(1.0, 0.66, 0.26), uHue); }
float film() { return (0.93 + 0.07 * sin(vB.y * 5.2 - uT * 7.0)) * (0.985 + 0.015 * sin(uT * 61.0)); }
`;
const POS = 'vec4 wp = modelMatrix * P; vB = (uInv * wp).xyz * 1000.0; gl_Position = projectionMatrix * viewMatrix * wp;';

export class Holo {
  readonly root = new THREE.Group(); private plan: Page; private planT: THREE.CanvasTexture; private walls: THREE.InstancedMesh; private born: THREE.InstancedBufferAttribute; private n = 0; private done: Uint8Array; private edge: Uint8Array; private m4 = new THREE.Matrix4(); private col = new THREE.Color(); private mats: THREE.Material[] = [];
  constructor(readonly z: Zone, private u: HoloU) {
    const { W, H } = z; this.done = new Uint8Array(W * H); this.edge = new Uint8Array(W * H); this.plan = new Page(W * T, H * T); this.plan.clear();
    const t = (this.planT = new THREE.CanvasTexture(this.plan.cv)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
    // the bed: a survey grid that goes on for ever, faint in the glass
    const R = 200, bed = new THREE.Mesh(new THREE.PlaneGeometry(W + R, H + R), this.mat({ vertexShader: `uniform mat4 uInv; ${VARY} void main() { vec4 P = vec4(position, 1.0); vTile = position.xy + vec2(${(W / 2).toFixed(1)}, ${(H / 2).toFixed(1)}); vTile.y = ${H.toFixed(1)} - vTile.y; ${POS} }`, fragmentShader: `${HEAD}
      void main() { float e = edge(); vec2 g = abs(fract(vTile + 0.5) - 0.5) / fwidth(vTile); float a = 1.0 - min(min(g.x, g.y), 1.0); vec2 h = abs(fract(vTile / 8.0 + 0.5) - 0.5) * 8.0 / fwidth(vTile); float b = 1.0 - min(min(h.x, h.y), 1.0); float c = a * 0.05 * smoothstep(0.5, 0.12, fwidth(vTile.x)) + b * 0.14 + sweep() * 0.05; vec2 q = (vB.xy - uBox.xy) / (uBox.zw - uBox.xy) - 0.5; vec3 glass = vec3(0.004, 0.0065, 0.008) + vec3(0.012, 0.022, 0.028) * smoothstep(0.62, 0.0, length(q)) * uOn; gl_FragColor = vec4(glass + hue(vec3(0.30, 0.74, 0.92)) * c * uOn * film(), 1.0); }`, transparent: false })); bed.position.set(W / 2, -H / 2, 0); bed.renderOrder = 1; this.root.add(bed);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.mat({ uniforms: { ...u, tPlan: { value: t } }, vertexShader: `uniform mat4 uInv; varying vec2 vUv; ${VARY} void main() { vUv = uv; vec4 P = vec4(position, 1.0); vTile = vec2(uv.x * ${W.toFixed(1)}, (1.0 - uv.y) * ${H.toFixed(1)}); ${POS} }`, fragmentShader: `uniform sampler2D tPlan; varying vec2 vUv; ${HEAD}
      void main() { vec4 c = texture2D(tPlan, vUv); if (c.a < 0.02) discard; float e = edge(); gl_FragColor = vec4(hue(c.rgb) * (1.0 + sweep() * 1.6) * film() * e * uOn, c.a * 0.94 * uOn); }`, depthWrite: false })); top.position.set(W / 2, -H / 2, 0.01); top.renderOrder = 2; this.root.add(top);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0, 0.5); this.born = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); this.born.setUsage(THREE.DynamicDrawUsage); box.setAttribute('aBorn', this.born);
    const vs = `uniform mat4 uInv; uniform float uFlat; attribute float aBorn; varying vec3 vN, vC, vL; ${VARY} void main() { float k = clamp((uT - aBorn) / 0.42, 0.0, 1.0); k = k >= 1.0 ? 1.0 : 1.0 - exp(-6.0 * k) * cos(k * 11.0); vec3 p = position; p.z *= max(0.001, k) * uFlat; vN = normal; vL = position; vC = instanceColor; vec4 P = instanceMatrix * vec4(p, 1.0); vTile = vec2(P.x, -P.y); ${POS} }`;
    const fs = `varying vec3 vN, vC, vL; ${HEAD} void main() { float e = edge(); float top = step(0.5, vN.z), up = vL.z; vec3 c = vC * (top > 0.5 ? 1.12 : (0.13 + 0.34 * up * up + 0.62 * smoothstep(0.86, 0.94, up)) * (abs(vN.x) > 0.5 ? 0.72 : 1.0)); c *= 1.0 + sweep() * 1.3; gl_FragColor = vec4(hue(c) * film(), (top > 0.5 ? 0.98 : 0.5 + 0.4 * up) * e * uOn); }`;
    const pre = this.mat({ vertexShader: vs, fragmentShader: `varying vec3 vN, vC, vL; ${HEAD} void main() { edge(); gl_FragColor = vec4(0.0); }`, colorWrite: false }), wm = this.mat({ vertexShader: vs, fragmentShader: fs, depthWrite: false });
    // the walls' depth first, so that only the nearest face of each shines
    this.walls = new THREE.InstancedMesh(box, wm, MAX); this.walls.count = 0; this.walls.frustumCulled = false; this.walls.renderOrder = 4; this.walls.setColorAt(0, this.col); this.first = new THREE.InstancedMesh(box, pre, 1); this.first.instanceMatrix = this.walls.instanceMatrix; this.first.instanceColor = this.walls.instanceColor; this.first.count = 0; this.first.frustumCulled = false; this.first.renderOrder = 3; this.root.add(this.first, this.walls);
  }
  private first: THREE.InstancedMesh;
  private mat(o: THREE.ShaderMaterialParameters) { const m = new THREE.ShaderMaterial({ transparent: true, ...o, uniforms: { ...(o.uniforms ?? this.u) } }); this.mats.push(m); return m; }
  private raise(x: number, y: number, w: number, d: number, h: number, c: number, at: number) {
    if (this.n >= MAX) return; const i = this.n++; this.m4.makeScale(w, d, h); this.m4.setPosition(x, -y, 0); this.walls.setMatrixAt(i, this.m4); this.walls.setColorAt(i, this.col.setHex(c)); this.born.setX(i, at);
  }
  /** take in whatever has been seen since last time; `from` is where it spreads out from when the picture first comes up */
  take(t: number, from: { x: number; y: number }, first: boolean): boolean {
    const { W, H, explored: ex, floor, solid, wallN, wallW } = this.z, p = this.plan; let any = false; const n0 = this.n, when = (x: number, y: number) => (first ? t + 0.25 + Math.hypot(x - from.x, y - from.y) * 0.013 : t);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, seen = ex[i];
      if (seen && !this.done[i] && floor[i]) {
        this.done[i] = 1; any = true; const X = x * T, Y = y * T, r = hash(x, y); p.box(X, Y, T, T, (x + y) & 1 ? '#0f3a4a' : '#0c3140'); p.box(X, Y, T, 1, '#1b5468'); p.box(X, Y, 1, T, '#1b5468'); if (r > 0.7) p.box(X + 3, Y + 3, 2, 2, '#1b5468');
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || !floor[ny * W + nx]) p.box(dx > 0 ? X + T - 1 : X, dy > 0 ? Y + T - 1 : Y, dx ? 1 : T, dy ? 1 : T, '#5fc4e0'); }
        if (wallN[i]) p.box(X, Y + 1, T, 2, '#2f8aa6'); if (wallW[i]) p.box(X + 1, Y, 2, T, '#2f8aa6');
        const s = solid[i]; if (s) { const hh = s === 1 ? 0.5 : 0.28, k = 0.66 + r * 0.16; this.raise(x + 0.5, y + 0.5, k, k, hh, s === 1 ? 0x2f86a4 : 0x27708c, when(x, y)); }
      }
      for (const side of [0, 1] as const) {
        const has = side ? wallW[i] : wallN[i], e = this.z.edges.get((i << 1) | side), bit = 1 << side; if (this.edge[i] & bit || !(has || e) || !(seen || (side ? x > 0 && ex[i - 1] : y > 0 && ex[i - W]))) continue; this.edge[i] |= bit; any = true;
        const at = when(x, y), door = e && e.kind !== 'window' && e.kind !== 'arch', c = door ? (e.portal ? 0xffd070 : 0xffa23c) : e?.kind === 'window' ? 0x6fb8d8 : 0xa6ecff, h = door ? 0.8 : e?.kind === 'window' ? 0.45 : 1.0 + hash(x + side * 7, y + 7) * 0.04; if (e?.kind === 'arch') continue;
        if (side) this.raise(x, y + 0.5, door ? 0.22 : 0.15, door ? 0.9 : 1.13, h, c, at); else this.raise(x + 0.5, y, door ? 0.9 : 1.13, door ? 0.22 : 0.15, h, c, at);
      }
    }
    if (any) { this.planT.needsUpdate = true; if (this.n !== n0) { this.walls.count = this.first.count = this.n; this.walls.instanceMatrix.needsUpdate = true; this.born.needsUpdate = true; if (this.walls.instanceColor) this.walls.instanceColor.needsUpdate = true; } }
    return any;
  }
  dispose() { this.root.removeFromParent(); this.planT.dispose(); this.walls.geometry.dispose(); this.walls.dispose(); for (const m of this.mats) m.dispose(); }
}
