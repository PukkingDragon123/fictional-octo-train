// THE LIGHT ON A DEVICE (round 50): what tools/blender/ui/lit.py baked, put together. The sheet holds four pictures side by
// side: bare colour | metal, roughness, glow | normal | light (red the lamp overhead with its shadows, green the room all
// round, blue the device's own screen). The lamps are then seen in every metal edge, enamel face and rubber corner, and
// slide over them as the thing is moved, because the room stays where it is.
//   const l = litMat(texture); l.u.uScr.value.setRGB(...)   the light of its screen, each frame
import * as THREE from 'three';

export interface LitU { [k: string]: THREE.IUniform; uKey: { value: THREE.Color }; uAmb: { value: THREE.Color }; uScr: { value: THREE.Color }; uGlow: { value: THREE.Color } }
/** the lights every device shares: a warm tube overhead, the room round it, no screen lit */
export const litU = (): LitU => ({ uKey: { value: new THREE.Color(1.0, 0.93, 0.80).multiplyScalar(1.05) }, uAmb: { value: new THREE.Color(0.30, 0.31, 0.33) }, uScr: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: new THREE.Color(1, 1, 1) } });
const VS = 'varying vec2 vUv; varying vec3 vP; varying mat3 vM; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; vM = normalMatrix; gl_Position = projectionMatrix * p; }';
const FS = /* glsl */`precision highp float;
uniform sampler2D map; uniform vec3 uKey, uAmb, uScr, uGlow; varying vec2 vUv; varying vec3 vP; varying mat3 vM;
// a bar of light seen in a surface: half as wide as w, blurred by b, dimmer the wider it is spread
float bar(float d, float w, float b) { return (1.0 - smoothstep(max(0.0, w - b), w + b, abs(d))) * w / (w + b * 0.75); }
/** the room by direction (x right, y up, z back to the eye): two tubes overhead, the wall behind the unit, a dark floor */
vec3 room(vec3 r, float ro, float sh) {
  float b = 0.03 + ro * 0.9; vec3 c = uAmb * mix(vec3(0.16, 0.13, 0.10), vec3(1.15, 1.05, 0.92), smoothstep(-0.75 - ro * 0.4, 0.45 + ro * 0.4, r.y));
  if (r.y > 0.03) { vec2 p = r.xz / r.y; c += uKey * 4.2 * sh * (bar(p.x + 0.62, 0.15, b) + bar(p.x - 1.05, 0.15, b)) * bar(p.y - 0.4, 1.3, b); }
  // the lamps again in what stands in front of it, low and broad: what a flat face turned to the eye catches
  return c + uKey * sh * (0.55 * bar(r.x + r.y * 0.55 + 0.02, 0.055, b * 0.55) + 0.30 * bar(r.x + r.y * 0.55 - 0.17, 0.02, b * 0.5)) * smoothstep(0.35, 0.8, r.z);
}
void main() {
  vec3 A = pow(texture2D(map, vUv).rgb, vec3(2.2)), S = texture2D(map, vUv + vec2(0.5, 0.0)).rgb, N = texture2D(map, vUv + vec2(0.0, 0.5)).rgb * 2.0 - 1.0, L = texture2D(map, vUv + 0.5).rgb; L = L * L * 2.0;
  vec3 n = normalize(vM * vec3(N.x, N.z, -N.y)), v = normalize(-vP); float m = S.r, ro = clamp(S.g, 0.08, 1.0), nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 li = uKey * L.r * 1.02 + uAmb * L.g + uScr * L.b;
  vec3 F = mix(vec3(0.04), A, m); F += (max(vec3(1.0 - ro), F) - F) * pow(1.0 - nv, 5.0);
  float oc = clamp(L.g * 1.25, 0.0, 1.0);
  vec3 c = A * (1.0 - m) * li + F * (room(reflect(-v, n), ro, smoothstep(0.1, 0.7, L.r)) * oc + uScr * L.b * 0.55 + uKey * L.r * m * 0.30) + A * S.b * uGlow;
  gl_FragColor = vec4(c, 1.0);
}`;
export interface LitMat { mat: THREE.ShaderMaterial; u: LitU }
export function litMat(map: THREE.Texture): LitMat { const u = litU(); return { u, mat: new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...u, map: { value: map } } }) }; }
