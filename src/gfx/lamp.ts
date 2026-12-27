// ONE LAMP OVER THE WORK: how everything that moves is lit at a table whose room was lit in Blender (tools/blender/bench).
// The room itself carries its light with it (Cycles, baked); a hand, a tool, a board, an item takes the same lamp worked
// out here: a pool that falls off with distance and toward its rim, the lamp's own shadow (soft in proportion to how far
// the thing that throws it stands off, so it is sharp where it touches), the room's light from every side, and the room
// mirrored in steel, brass and lacquer. Everything is reckoned in the table's own space.
import * as THREE from 'three';

export const LAMP = {
  /** the eye's space -> the table's; the table's -> the lamp's shadow picture */
  uLampM: { value: new THREE.Matrix4() }, uLampS: { value: new THREE.Matrix4() },
  uLampAt: { value: new THREE.Vector3(0.45, 0.6, 0) }, uLampDir: { value: new THREE.Vector3(0, -1, 0) }, uLampCol: { value: new THREE.Vector3(1, 1, 1) },
  /** x cosine of the cone's rim, y one over its soft part, z the bulb's radius (m), w the shadow picture's scale (uv per metre at 1 m) */
  uLampCone: { value: new THREE.Vector4(0.5, 4, 0.03, 0.4) }, uLampNF: { value: new THREE.Vector2(0.08, 2) },
  tLampPano: { value: null as THREE.Texture | null }, tLampShadow: { value: null as THREE.Texture | null },
};
/** declarations and functions, for any fragment shader */
export const LAMP_GLSL = /* glsl */`
uniform mat4 uLampM, uLampS; uniform vec3 uLampAt, uLampDir, uLampCol; uniform vec4 uLampCone; uniform vec2 uLampNF; uniform sampler2D tLampPano, tLampShadow;
float lampZ(vec2 q) { float z = texture2D(tLampShadow, q).r * 2.0 - 1.0; return 2.0 * uLampNF.x * uLampNF.y / (uLampNF.y + uLampNF.x - z * (uLampNF.y - uLampNF.x)); }
/** how much of the bulb a point sees past the things that move */
float lampShadow(vec3 p, vec3 n) {
  vec3 L = normalize(uLampAt - p); vec4 c = uLampS * vec4(p + n * 0.0014 + L * 0.0012, 1.0); if (c.w < 0.09) return 1.0;
  vec2 q = c.xy / c.w * 0.5 + 0.5; if (q.x < 0.02 || q.y < 0.02 || q.x > 0.98 || q.y > 0.98) return 1.0;
  float z = c.w, k = uLampCone.w / z, a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, R = clamp(uLampCone.z * (z - 0.26) / 0.26, 0.004, 0.07), b = 0.0, nb = 0.0, tn = 0.6;
  for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, r = sqrt(f) * R, t = a + float(i) * 2.39996; float d = lampZ(q + vec2(cos(t), sin(t)) * r * k); if (d < z - 0.003 - r * tn) { b += d; nb += 1.0; } }
  if (nb < 0.5) return 1.0;
  b /= nb; float w = clamp(uLampCone.z * (z - b) / b, 0.0011, 0.06), o = 0.0;
  for (int i = 0; i < 20; i++) { float f = (float(i) + 0.5) / 20.0, r = sqrt(f) * w, t = a + float(i) * 2.39996; o += step(z - 0.0022 - r * tn, lampZ(q + vec2(cos(t), sin(t)) * r * k)); }
  return o / 20.0;
}
vec3 lampRow(vec2 u, float l) { vec3 c = texture2D(tLampPano, vec2(u.x, (l + clamp(u.y, 0.006, 0.994)) / 5.0)).rgb; return c * c * 16.0; }
/** the room as a surface this rough mirrors it (4: as a dull one gathers it from all round) */
vec3 lampRoom(vec3 d, float l) { vec2 u = vec2(0.5 + atan(d.x, -d.z) / 6.28319, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159); float i = floor(l); return mix(lampRow(u, i), lampRow(u, min(4.0, i + 1.0)), l - i); }
float lampLevel(float ro) { return ro < 0.26 ? ro / 0.26 : ro < 0.49 ? 1.0 + (ro - 0.26) / 0.23 : ro < 0.70 ? 2.0 + (ro - 0.49) / 0.21 : 3.0; }
float lampPool(vec3 L) { return smoothstep(0.0, 1.0, (dot(-L, uLampDir) - uLampCone.x) * uLampCone.y); }
/** the bulb's own glint; E is the light that falls square on the point */
vec3 lampGlint(vec3 n, vec3 v, vec3 L, float d, vec3 E, vec3 F0, float ro) {
  float a = max(0.012, ro * ro), aa = min(1.0, a + uLampCone.z * 0.55 / d), nl = clamp(dot(n, L), 0.0, 1.0), nv = clamp(dot(n, v), 0.02, 1.0); vec3 h = normalize(L + v); float nh = clamp(dot(n, h), 0.0, 1.0), vh = clamp(dot(v, h), 0.0, 1.0);
  float q = nh * nh * (aa * aa - 1.0) + 1.0, D = a * a / (q * q), V = 0.25 / mix(2.0 * nl * nv + 0.001, nl + nv, a); return min(vec3(9.0), D * V * (F0 + (1.0 - F0) * pow(1.0 - vh, 5.0)) * nl * E);
}
vec3 lampSheen(vec3 F0, float ro, float nv) { return F0 + (max(vec3(1.0 - ro), F0) - F0) * pow(1.0 - nv, 5.0); }
/** a thing that moves: its colour, its normal and the way to the eye in the eye's space, how rough, how much metal */
vec3 lampShade(vec3 alb, vec3 nV, vec3 vV, float ro, float mt, float skin) {
  vec3 p = (uLampM * vec4(-vV, 1.0)).xyz, n = normalize(mat3(uLampM) * nV), v = normalize(mat3(uLampM) * vV), L = uLampAt - p; float d = length(L); L /= d;
  float nl = dot(n, L), k = lampPool(L) / (d * d), sh = k > 0.0 && nl > -0.35 * skin ? lampShadow(p, n) : 0.0; vec3 E = uLampCol * k * sh, w = vec3(max(0.0, nl)); if (skin > 0.0) w = max(vec3(0.0), (nl + skin * vec3(0.34, 0.12, 0.07)) / (1.0 + skin * vec3(0.34, 0.12, 0.07)));
  float low = mix(1.0, 0.45 + 0.55 * smoothstep(0.0, 0.09, p.y), clamp(0.55 - n.y * 0.6, 0.0, 1.0)); vec3 am = lampRoom(n, 4.0) * low * 1.6, F0 = mix(vec3(0.04), alb, mt); float nv = clamp(dot(n, v), 0.0, 1.0);
  return alb * (1.0 - mt) * (E * w + am) + lampGlint(n, v, L, d, E, F0, ro) + lampRoom(reflect(-v, n), lampLevel(ro)) * lampSheen(F0, ro, nv) * low * (0.45 + 0.55 * sh * step(0.0, k));
}
`;
/** in a Lambert or Standard fragment shader: what goes in place of the light three worked out */
export const lampTail = (rough: string, metal: string, skin = '0.0') => `outgoingLight = lampShade(diffuseColor.rgb, normal, vViewPosition, ${rough}, ${metal}, ${skin}) + totalEmissiveRadiance;`;
/** how rough and how much of a metal a painted pixel is, when all there is to go by is its colour: greys are steel */
export const LAMP_GUESS = /* glsl */`float lgH = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lgS = (lgH - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(lgH, 0.003), lgM = (1.0 - smoothstep(0.10, 0.26, lgS)) * smoothstep(0.02, 0.07, lgH) * (1.0 - smoothstep(0.55, 0.8, lgH));`;

/** the lamp's shadow picture: only what moves is drawn in it (three's layer 0; the room keeps to layer 2) */
export class LampShadow {
  readonly cam = new THREE.PerspectiveCamera(108, 1, 0.08, 2); private rt: THREE.WebGLRenderTarget; private mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); private m = new THREE.Matrix4();
  constructor(size = 1280) { const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); LAMP.tLampShadow.value = d; }
  /** at, to: the lamp in the space of `table` */
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, table: THREE.Object3D, at: THREE.Vector3, to: THREE.Vector3) {
    const c = this.cam; c.position.copy(at).applyMatrix4(table.matrixWorld); c.up.set(0, 0, 1).transformDirection(table.matrixWorld); c.lookAt(this.v.copy(to).applyMatrix4(table.matrixWorld)); c.updateMatrixWorld(true); this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); LAMP.uLampS.value.copy(this.m).multiply(table.matrixWorld); LAMP.uLampCone.value.w = c.projectionMatrix.elements[0] * 0.5; LAMP.uLampNF.value.set(c.near, c.far);
    const prev = r.getRenderTarget(), o = scene.overrideMaterial; r.setRenderTarget(this.rt); r.clear(true, true, true); scene.overrideMaterial = this.mat; r.render(scene, c); scene.overrideMaterial = o; r.setRenderTarget(prev);
  }
  private v = new THREE.Vector3();
}

const made = new WeakMap<THREE.Texture, Map<string, THREE.MeshLambertMaterial>>();
/** a picture under the lamp; `mr` its second picture (g how rough, b how much metal), or fixed numbers for both */
export function lampMat(map: THREE.Texture, mr: THREE.Texture | null, o: { rough?: number; metal?: number; color?: number; side?: THREE.Side; skin?: number } = {}): THREE.MeshLambertMaterial {
  let c = made.get(map); if (!c) made.set(map, (c = new Map())); const k = JSON.stringify(o) + (mr?.uuid ?? ''), hit = c.get(k); if (hit) return hit; const m = new THREE.MeshLambertMaterial({ map, color: o.color ?? 0xffffff, side: o.side ?? THREE.FrontSide }); m.name = 'lamp';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, LAMP, { tLampMr: { value: mr }, uLampRm: { value: new THREE.Vector3(o.rough ?? 0.6, o.metal ?? 0, o.skin ?? 0) } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LAMP_GLSL + (mr ? 'uniform sampler2D tLampMr;' : '') + 'uniform vec3 uLampRm;').replace('#include <envmap_fragment>', mr ? 'vec3 lmr = texture2D(tLampMr, vMapUv).rgb;\n' + lampTail('clamp(lmr.g, 0.06, 1.0)', 'lmr.b') : lampTail('uLampRm.x', 'uLampRm.y', 'uLampRm.z')); };
  m.customProgramCacheKey = () => 'lamp' + (mr ? 1 : 0); c.set(k, m); return m;
}
