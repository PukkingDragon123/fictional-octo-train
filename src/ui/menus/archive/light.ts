// THE ARCHIVE'S LIGHT (round 41): every room is lit by its own tubes and its own practical lamp, any number of rooms at
// once, for the price of one. The rooms' lamps live in a small float texture; a material that joins in (roomLit) finds
// the room its fragment stands in from the floor plan's grid and shades by that room's lamps alone, so a light never
// leaks through a wall, no shader is ever rebuilt while the player flies, and a tube can strike, flicker or fail by
// writing one number.
//   RL = new RoomLights()        set(room, {...}) once; level(room, tube, k), practical(room, ...), upload() each frame
//   roomLit(material)            a twin of a lit material that is lit by the rooms (kept per material)
//   litTree(object)              every mesh under it gets its twin
import * as THREE from 'three';
import { GH, GRID, GRID_AT, GW, HY, ROOMS, type Room } from './plan';

const ROWS = 8;
export interface RoomLook { tube: number; tubeK: number; amb: number; ambK: number; back: number; prac?: { at: [number, number, number]; color: number; k: number; r: number } }
const COL = new THREE.Color();

export class RoomLights {
  readonly n = ROOMS.length;
  readonly data = new Float32Array(ROOMS.length * ROWS * 4);
  readonly tex: THREE.DataTexture;
  readonly grid: THREE.DataTexture;
  /** the rooms' light seen from outside, a texel a grid square: what falls on the slabs' cut faces and the pipes */
  readonly spill: THREE.DataTexture;
  private sp = new Uint8Array(GW * GH * 4);
  /** each room's mean tube level now (0..), and its spill colour */
  readonly lvl = new Float32Array(ROOMS.length);
  private spill3 = new Float32Array(ROOMS.length * 3);
  private dirty = true;
  readonly u: Record<string, { value: unknown }>;
  constructor() {
    this.tex = new THREE.DataTexture(this.data, this.n, ROWS, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    const g = new Float32Array(GW * GH); for (let i = 0; i < g.length; i++) g[i] = GRID[i] + 1;
    this.grid = new THREE.DataTexture(g, GW, GH, THREE.RedFormat, THREE.FloatType);
    this.grid.minFilter = this.grid.magFilter = THREE.NearestFilter; this.grid.needsUpdate = true;
    this.spill = new THREE.DataTexture(this.sp, GW, GH, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.spill.minFilter = this.spill.magFilter = THREE.LinearFilter; this.spill.needsUpdate = true;
    this.u = {
      aTR: { value: this.tex }, aTG: { value: this.grid }, aTS: { value: this.spill },
      aGI: { value: new THREE.Vector4(GRID_AT[0], GRID_AT[1], GW, GH) },
      aTime: { value: 0 },
      /** light added inside rooms that stand close to the eye, so a dark set still reads */
      aKey: { value: -1 },
      aHaze: { value: new THREE.Vector4(0.62, 0.5, 0.24, 1) },
    };
    for (const r of ROOMS) {
      this.w(r.i, 0, r.x0, r.x1, r.y0, r.y1);
      this.w(r.i, 1, r.zb, r.zf, r.tubes, Math.min(1.1, (r.x1 - r.x0) / r.tubes / 2 - 0.5));
    }
  }
  private w(i: number, row: number, a: number, b: number, c: number, d: number) { const o = (row * this.n + i) * 4; this.data[o] = a; this.data[o + 1] = b; this.data[o + 2] = c; this.data[o + 3] = d; this.dirty = true; }
  /** a room's lamps as they burn at full */
  look(r: Room, l: RoomLook) {
    COL.setHex(l.tube); this.w(r.i, 2, COL.r * l.tubeK, COL.g * l.tubeK, COL.b * l.tubeK, 0);
    const p = l.prac;
    if (p) { this.w(r.i, 4, p.at[0], p.at[1], p.at[2], p.r); COL.setHex(p.color); this.w(r.i, 5, COL.r * p.k, COL.g * p.k, COL.b * p.k, 1); }
    COL.setHex(l.amb); this.w(r.i, 6, COL.r * l.ambK, COL.g * l.ambK, COL.b * l.ambK, 1);
    this.w(r.i, 7, l.back, 0, 0, 0);
  }
  /** the tubes' levels now (1 = burning), the practical's and the bounce's */
  level(i: number, a: number, b: number, c: number, prac: number) {
    const o = (3 * this.n + i) * 4, d = this.data;
    if (d[o] === a && d[o + 1] === b && d[o + 2] === c && d[o + 3] === prac) return;
    d[o] = a; d[o + 1] = b; d[o + 2] = c; d[o + 3] = prac;
    const n = ROOMS[i].tubes, m = (a + (n > 1 ? b : 0) + (n > 2 ? c : 0)) / n;
    this.lvl[i] = m;
    const T = (2 * this.n + i) * 4, P = (5 * this.n + i) * 4;
    for (let k = 0; k < 3; k++) this.spill3[i * 3 + k] = d[T + k] * m + d[P + k] * prac * 0.35;
    this.dirty = true;
  }
  /** the glow behind the back wall's openings, and the way in's (the vault door of a quest that is done) */
  glow(i: number, back: number, door: number, flood: number) { const o = (7 * this.n + i) * 4, d = this.data; if (d[o] === back && d[o + 1] === door && d[o + 2] === flood) return; d[o] = back; d[o + 1] = door; d[o + 2] = flood; this.dirty = true; }
  now(i: number): [number, number, number, number] { const o = (3 * this.n + i) * 4, d = this.data; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; }
  pracAt(i: number, x: number, y: number, z: number) { const o = (4 * this.n + i) * 4; this.data[o] = x; this.data[o + 1] = y; this.data[o + 2] = z; this.dirty = true; }
  private acc = 0;
  upload(dt: number, t: number) {
    this.u.aTime.value = t;
    if (!this.dirty) return;
    this.tex.needsUpdate = true; this.dirty = false;
    this.acc += dt;
    if (this.acc < 0.033) return;
    this.acc = 0;
    const s = this.sp, q = this.spill3;
    for (let i = 0; i < GRID.length; i++) {
      const r = GRID[i], o = i * 4;
      if (r < 0) { s[o] = s[o + 1] = s[o + 2] = 0; continue; }
      for (let k = 0; k < 3; k++) s[o + k] = Math.min(255, Math.sqrt(Math.max(0, q[r * 3 + k]) / 16) * 255);
    }
    this.spill.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); this.grid.dispose(); this.spill.dispose(); }
}

export const ROOM_GLSL = /* glsl */`
uniform highp sampler2D aTR; uniform highp sampler2D aTG; uniform sampler2D aTS;
uniform vec4 aGI; uniform float aTime; uniform vec4 aHaze; uniform float aKey;
vec4 aT(int r, int k) { return texelFetch(aTR, ivec2(r, k), 0); }
int aRoomAt(vec2 p) {
  vec2 g = floor((p - aGI.xy) / vec2(1.0, ${HY.toFixed(3)}));
  if (g.x < 0.0 || g.y < 0.0 || g.x >= aGI.z || g.y >= aGI.w) return -1;
  return int(texelFetch(aTG, ivec2(g), 0).r + 0.5) - 1;
}
vec3 aSpill(vec2 p) {
  vec2 e = vec2(1.0, ${HY.toFixed(3)}); vec2 q = (p - aGI.xy) / e / aGI.zw; vec2 d = 0.75 / aGI.zw;
  vec3 s = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec3 c = texture2D(aTS, q + d * vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0)).rgb; s += c * c; }
  return s * 4.0;
}
/** the light of tube i of room r at P: its direction and how strong it is there */
float aTube(int i, vec4 b, vec4 z, vec3 P, out vec3 L) {
  float n = z.z, cx = mix(b.x, b.y, (float(i) + 0.5) / n);
  vec3 q = vec3(clamp(P.x, cx - z.w, cx + z.w), b.w - 0.2, mix(z.x, z.y, 0.52));
  L = q - P; float d2 = dot(L, L); L *= inversesqrt(max(d2, 1e-4));
  return 9.5 / (d2 + 2.4) * (0.35 + 0.65 * smoothstep(-0.1, 0.5, L.y + 0.25));
}
`;
/** in a lit material's fragment shader: the fragment's world point from its view position, then the room's lamps */
const FRAG = /* glsl */`
#if defined( RE_Direct )
{
  vec3 aP = transpose(mat3(viewMatrix)) * (-vViewPosition) + cameraPosition;
  int aR = aRoomAt(aP.xy);
  if (float(aR) != aKey) { reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0); }
  if (aR >= 0) {
    vec4 rb = aT(aR, 0), rz = aT(aR, 1), rc = aT(aR, 2), rl = aT(aR, 3);
    IncidentLight aL; vec3 aD; aL.visible = true;
    for (int i = 0; i < 3; i++) {
      if (float(i) >= rz.z) break;
      float k = aTube(i, rb, rz, aP, aD) * rl[i];
      if (k < 0.002) continue;
      aL.direction = normalize(mat3(viewMatrix) * aD); aL.color = rc.rgb * k * 3.1416;
      RE_Direct(aL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      // a little light from the open front, so a face turned to the eye is never a hole
      aL.direction = normalize(mat3(viewMatrix) * vec3(aD.x * 0.6, 0.25, 0.8)); aL.color *= 0.3;
      RE_Direct(aL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
    vec4 rp = aT(aR, 4), pc = aT(aR, 5);
    if (rl.w > 0.0 && rp.w > 0.0) {
      vec3 l = rp.xyz - aP; float d2 = dot(l, l); float f = max(0.0, 1.0 - d2 / (rp.w * rp.w));
      aL.direction = normalize(mat3(viewMatrix) * l); aL.color = pc.rgb * rl.w * f * f / (d2 + 0.25) * 3.1416;
      RE_Direct(aL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
    vec4 ra = aT(aR, 6), rg = aT(aR, 7);
    float am = (rl.x + (rz.z > 1.5 ? rl.y : 0.0) + (rz.z > 2.5 ? rl.z : 0.0)) / rz.z;
    totalEmissiveRadiance *= clamp(am * 0.8 + rl.w * 0.8, 0.02, 1.15);
    #if defined( RE_IndirectDiffuse )
    vec3 aN = inverseTransformDirection(geometryNormal, viewMatrix);
    irradiance += ra.rgb * (am * (0.72 + 0.28 * aN.y) + 0.035) * 3.1416;
    // the glow from behind it (a dark room's things stand against it) and the flood through an opened door
    irradiance += (vec3(0.9, 0.72, 0.34) * rg.x * 0.5 + vec3(1.0, 0.78, 0.42) * rg.z * 2.2) * max(0.0, 0.25 - aN.z * 0.75) * 3.1416;
    #endif
  }
}
#endif
`;
let LU: Record<string, { value: unknown }> | null = null;
/** whose lamps the twins read (the open Archive's) */
export function setRoomUniforms(u: Record<string, { value: unknown }> | null) { LU = u; }
type Hook = (s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => void;
interface Hooked { onBeforeCompile: Hook; customProgramCacheKey(): string }
function hook(m: THREE.Material, base: Hooked) {
  const prev = base.onBeforeCompile, key = base.customProgramCacheKey;
  const isOwn = Object.prototype.hasOwnProperty.call(base, 'onBeforeCompile');
  m.onBeforeCompile = (sh, r) => {
    if (isOwn) prev.call(base as never, sh, r);
    for (const k in LU) (sh.uniforms as Record<string, unknown>)[k] = LU[k];
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + ROOM_GLSL).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + FRAG);
  };
  m.customProgramCacheKey = () => 'arch:' + key.call(base as never);
  m.userData = { ...m.userData, roomLit: true };
}
const twins = new Map<THREE.Material, THREE.Material>();
const lit = (m: THREE.Material) => (m as THREE.MeshLambertMaterial).isMeshLambertMaterial || (m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshPhongMaterial).isMeshPhongMaterial;
export function roomLit<T extends THREE.Material>(m: T): T {
  if (!lit(m) || m.userData.roomLit) return m;
  let t = twins.get(m);
  if (!t) { t = m.clone(); t.userData = { ...m.userData }; hook(t, m as unknown as Hooked); twins.set(m, t); }
  return t as T;
}
/** patch a material that belongs to one object alone (a rig's own), in place */
export function roomLitOwn(m: THREE.Material) { if (!lit(m) || m.userData.roomLit) return; const b = { onBeforeCompile: m.onBeforeCompile as Hook, customProgramCacheKey: m.customProgramCacheKey.bind(m) } as Hooked; hook(m, b); m.needsUpdate = true; }
export function litTree(o: THREE.Object3D) {
  o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; m.material = Array.isArray(m.material) ? m.material.map(roomLit) : roomLit(m.material); });
}
export function disposeTwins() { for (const t of twins.values()) t.dispose(); twins.clear(); }
