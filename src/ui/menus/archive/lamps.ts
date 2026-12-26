// THE LAMPS OF THE SCENES (round 43): every scene of the skill tree is lit by its own lamps, up to nine of them, read by
// its materials from one small float texture. The scene a fragment stands in is found from its place in the world, so
// two scenes (the one left and the one flown to) are lit apart, no shader is rebuilt while the camera flies, and a tube
// strikes, stutters or fails by writing one number. The one real, shadowed key of a scene is a spot light (./room.ts).
//   L = new Lamps()      L.slot(i).set(box, look, lamps)      lamp.lv = 0.4 (any time)      L.upload()  once a frame
//   roomLit(material)    a twin of a lit material that is lit by the scenes' lamps (kept per material)
//   litTree(object)      every mesh under it gets its twin
import * as THREE from 'three';

export const SLOTS = 4;
const LAMPS = 9, ROWS = 5 + LAMPS * 3;
type V3 = [number, number, number];
/** a lamp: `h` half its length (a tube), `dir` and `cos` a beam; `lv` how it burns now; `tag` what the power does with it */
export interface Lamp { at: V3; color: number; k: number; r: number; h?: V3; dir?: V3; cos?: number; lv: number; tag: 'tube' | 'prac' | 'back' | 'hall' | 'glim'; at0?: V3 }
/** the air and the bounce of a scene */
export interface Air { up: number; down: number; amb: number; fill: number; haze: number; hazeK: number }
const MOON = new THREE.Color(), COL = new THREE.Color();

export class Slot {
  private hue(hex: number) { COL.setHex(hex); if (this.cold > 0.01) { const y = COL.r * 0.3 + COL.g * 0.55 + COL.b * 0.15; COL.lerp(MOON.setRGB(y * 0.66, y * 0.98, y * 1.62), this.cold); } return COL; }
  lamps: Lamp[] = []; emis = 1; amb = 1; /** a room without its power is lit by the moon: 0 its own colours, 1 cold */ cold = 0; private air: Air = { up: 0, down: 0, amb: 0, fill: 0, haze: 0, hazeK: 0 };
  constructor(private L: Lamps, readonly i: number) {}
  private w(row: number, a: number, b: number, c: number, d: number) { const o = (row * SLOTS + this.i) * 4, q = this.L.data; if (q[o] !== a || q[o + 1] !== b || q[o + 2] !== c || q[o + 3] !== d) { q[o] = a; q[o + 1] = b; q[o + 2] = c; q[o + 3] = d; this.L.dirty = true; } }
  /** a scene moves in: its bounds in the world, its air, its lamps (in the scene's own metres, from `o`) */
  set(min: V3, max: V3, o: V3, air: Air, lamps: Lamp[]) {
    this.w(0, min[0], min[1], min[2], 0); this.w(1, max[0], max[1], max[2], 1); this.air = air; this.lamps = lamps.slice(0, LAMPS);
    if (lamps.length > LAMPS) console.warn('[archive] too many lamps', lamps.length);
    for (const l of this.lamps) { l.at0 ??= l.at; l.at = [l.at0[0] + o[0], l.at0[1] + o[1], l.at0[2] + o[2]]; }
    this.write();
  }
  clear() { this.w(0, 1, 1, 1, 0); this.w(1, 0, 0, 0, 0); this.lamps = []; }
  /** the levels as they are now */
  write() {
    const { air } = this, d = this.L.data, n = this.lamps.length; d[(0 * SLOTS + this.i) * 4 + 3] = n; this.w(1, d[(SLOTS + this.i) * 4], d[(SLOTS + this.i) * 4 + 1], d[(SLOTS + this.i) * 4 + 2], this.emis);
    this.hue(air.up).multiplyScalar(air.amb * this.amb); this.w(2, COL.r, COL.g, COL.b, air.fill * (0.25 + 0.75 * this.amb));
    this.hue(air.down).multiplyScalar(air.amb * this.amb); this.w(3, COL.r, COL.g, COL.b, 0);
    this.hue(air.haze).multiplyScalar(0.12 + 0.88 * this.amb); this.w(4, COL.r, COL.g, COL.b, air.hazeK);
    this.lamps.forEach((l, i) => {
      const r = 5 + i * 3; this.w(r, l.at[0], l.at[1], l.at[2], l.dir ? 1 : 0); this.hue(l.color); const k = l.k * l.lv; this.w(r + 1, COL.r * k, COL.g * k, COL.b * k, l.r);
      const v = l.dir ?? l.h ?? [0, 0, 0]; this.w(r + 2, v[0], v[1], v[2], l.cos ?? 0);
    });
    this.L.dirty = true;
  }
}
export class Lamps {
  readonly data = new Float32Array(SLOTS * ROWS * 4); readonly tex: THREE.DataTexture; dirty = true; readonly u: Record<string, { value: unknown }>; private slots: Slot[] = [];
  constructor() {
    this.tex = new THREE.DataTexture(this.data, SLOTS, ROWS, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.u = { aTL: { value: this.tex } };
    for (let i = 0; i < SLOTS; i++) { this.slots.push(new Slot(this, i)); this.slots[i].clear(); }
  }
  slot(i: number) { return this.slots[i]; }
  upload() { if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; } }
  dispose() { this.tex.dispose(); }
}
const HEAD = /* glsl */`
uniform highp sampler2D aTL;
vec4 aT(int s, int k) { return texelFetch(aTL, ivec2(s, k), 0); }
int aSlot(vec3 p) { for (int i = 0; i < ${SLOTS}; i++) { vec3 a = aT(i, 0).xyz, b = aT(i, 1).xyz; if (all(greaterThanEqual(p, a)) && all(lessThanEqual(p, b))) return i; } return -1; }
vec3 aPos; int aS = -1;
`;
const LIGHT = /* glsl */`
#if defined( RE_Direct )
{
  aPos = transpose(mat3(viewMatrix)) * (-vViewPosition) + cameraPosition; aS = aSlot(aPos);
  if (aS >= 0) {
    IncidentLight aL; aL.visible = true; int n = int(aT(aS, 0).w + 0.5);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (i >= n) break;
      vec4 c = aT(aS, 6 + i * 3); if (c.r + c.g + c.b < 0.004) continue;
      vec4 p = aT(aS, 5 + i * 3), h = aT(aS, 7 + i * 3); vec3 q = p.xyz; float hh = dot(h.xyz, h.xyz), beam = 1.0;
      if (p.w < 0.5 && hh > 0.0) q += h.xyz * clamp(dot(aPos - p.xyz, h.xyz) / hh, -1.0, 1.0);
      vec3 l = q - aPos; float d2 = dot(l, l), f = max(0.0, 1.0 - d2 / (c.w * c.w)); if (f <= 0.0) continue; l *= inversesqrt(max(d2, 1e-5));
      if (p.w > 0.5) beam = smoothstep(h.w, mix(h.w, 1.0, 0.45), dot(-l, h.xyz));
      if (beam <= 0.0) continue;
      vec3 vl = normalize(mat3(viewMatrix) * l);
      aL.direction = vl; aL.color = c.rgb * f * f * beam / (d2 + 1.0) * 3.1416;
      RE_Direct(aL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      // light wraps a little past the edge of a thing, as it does in a room full of dust
      float w = max(0.0, dot(geometryNormal, vl) * 0.5 + 0.5); reflectedLight.indirectDiffuse += aL.color * 0.055 * w * BRDF_Lambert(material.diffuseColor);
    }
    totalEmissiveRadiance *= aT(aS, 1).w;
    #if defined( RE_IndirectDiffuse )
    vec4 au = aT(aS, 2), ad = aT(aS, 3); vec3 aN = inverseTransformDirection(geometryNormal, viewMatrix);
    irradiance += (mix(ad.rgb, au.rgb, aN.y * 0.5 + 0.5) + (au.rgb + ad.rgb) * au.w * max(0.0, geometryNormal.z) * max(0.0, geometryNormal.z)) * 3.1416;
    #endif
  }
}
#endif
`;
/** the eye: strong light is held back before it burns a white coat flat, and the deepest dark keeps a little of its texture */
const eye = (knee: number, toe: number) => /* glsl */`{
  vec3 aD = max(diffuseColor.rgb, vec3(0.02)), aE = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / aD; float e = max(max(aE.r, aE.g), max(aE.b, 1e-4)), o = max(0.0, e - ${knee.toFixed(3)});
  float s = min(1.0, (${knee.toFixed(3)} + o / (1.0 + o / ${(knee * 1.24).toFixed(3)})) / e); reflectedLight.directDiffuse *= s; reflectedLight.indirectDiffuse *= s; reflectedLight.directSpecular *= mix(s, 1.0, 0.3);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.96, 1.0, 1.04) * ${toe.toFixed(3)} * exp(-e / 0.09);
}
`;
const EYE = 'if (aS >= 0) ' + eye(0.42, 0.075);
/** the air: far things sink into the scene's own haze */
const HAZE = /* glsl */`
if (aS >= 0) { vec4 hz = aT(aS, 4); float d = length(aPos - cameraPosition); gl_FragColor.rgb = mix(gl_FragColor.rgb, hz.rgb, 1.0 - exp(-max(0.0, d - 4.5) * hz.w)); }
`;
let LU: Record<string, { value: unknown }> | null = null;
/** whose lamps the twins read (the open skill tree's) */
export function setLampUniforms(u: Record<string, { value: unknown }> | null) { LU = u; }
type Hook = (s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => void;
export interface Hooked { onBeforeCompile: Hook; customProgramCacheKey(): string }
/** the same eye for one thing in another room (a white coat under the lab's tubes) */
export function eased(m: THREE.Material, knee: number) { hook(m, { onBeforeCompile: m.onBeforeCompile as Hook, customProgramCacheKey: m.customProgramCacheKey.bind(m) }, 'eye:' + knee, (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + eye(knee, 0.02)); }); m.needsUpdate = true; }
export function hook(m: THREE.Material, base: Hooked, tag: string, patch: (sh: THREE.WebGLProgramParametersWithUniforms) => void) {
  const prev = base.onBeforeCompile, key = base.customProgramCacheKey, own = Object.prototype.hasOwnProperty.call(base, 'onBeforeCompile');
  m.onBeforeCompile = (sh, r) => { if (own) prev.call(base as never, sh, r); patch(sh); };
  m.customProgramCacheKey = () => tag + key.call(base as never);
}
const patch = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  for (const k in LU) (sh.uniforms as Record<string, unknown>)[k] = LU[k];
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + LIGHT).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + EYE).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + HAZE);
};
const twins = new Map<THREE.Material, THREE.Material>();
export const isLit = (m: THREE.Material) => (m as THREE.MeshLambertMaterial).isMeshLambertMaterial || (m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshPhongMaterial).isMeshPhongMaterial;
export function roomLit<T extends THREE.Material>(m: T): T {
  if (!isLit(m) || m.userData.roomLit) return m;
  let t = twins.get(m);
  if (!t) { t = m.clone(); t.userData = { ...m.userData, roomLit: true }; hook(t, m as unknown as Hooked, 'scn:', patch); twins.set(m, t); }
  return t as T;
}
/** patch a material that belongs to one object alone (a rig's own), in place */
export function roomLitOwn(m: THREE.Material) { if (!isLit(m) || m.userData.roomLit) return; hook(m, { onBeforeCompile: m.onBeforeCompile as Hook, customProgramCacheKey: m.customProgramCacheKey.bind(m) }, 'scn:', patch); m.userData = { ...m.userData, roomLit: true }; m.needsUpdate = true; }
export function litTree(o: THREE.Object3D) { o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; m.material = Array.isArray(m.material) ? m.material.map(roomLit) : roomLit(m.material); }); }
export function disposeTwins() { for (const t of twins.values()) t.dispose(); twins.clear(); }
