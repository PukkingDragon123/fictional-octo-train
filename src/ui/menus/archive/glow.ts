// WHAT GIVES LIGHT ON THE TREE (round 49): the lamp on each socket and the glass eyes of the joints, the glass behind each
// thing, and the bright vein in the pipes with what runs along it. All of it glows into the picture (./pix.ts reads the
// alpha of a pixel as how little it glows).
import * as THREE from 'three';
import { ROOM } from './nodes';

const IV = (pre: string, body: string) => `attribute vec4 iA; ${pre} varying vec4 vA; varying vec3 vN, vV, vP; void main() { vA = iA; vP = position; vec4 q = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vV = -q.xyz; vN = mat3(modelViewMatrix * instanceMatrix) * normal; ${body} gl_Position = projectionMatrix * q; }`;
/** a lamp's glass: iA = the light's colour, how bright (0: dead glass) */
export const lampMat = () => new THREE.ShaderMaterial({ vertexShader: IV('', ''), fragmentShader: ROOM + /* glsl */`
varying vec4 vA; varying vec3 vN, vV, vP;
void main() { vec3 N = normalize(vN), W = normalize(vV); float f = max(0.0, dot(N, W)), k = vA.a; vec3 d = vec3(0.16, 0.17, 0.17) * (0.35 + 0.65 * f) + room(reflect(-W, N), 0.1) * (0.10 + 0.5 * pow(1.0 - f, 3.0)); vec3 c = d * (1.0 - 0.6 * min(1.0, k)) + vA.rgb * k * (0.55 + 1.5 * f * f) + vec3(1.0, 0.85, 0.6) * k * pow(f, 14.0) * 1.2; gl_FragColor = vec4(c, 1.0 - 0.8 * min(1.0, k)); }` });
/** the glass behind a thing: iA = its colour, how bright */
export const paneMat = (time: { value: number }) => new THREE.ShaderMaterial({ uniforms: { uTime: time }, vertexShader: IV('', ''), fragmentShader: /* glsl */`
uniform float uTime; varying vec4 vA; varying vec3 vN, vV, vP; float h(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5); }
void main() { vec2 p = vP.xy * 2.0; float r = length(p), k = vA.a, g = abs(fract(p.x * 5.0 + 0.5) - 0.5) < 0.05 || abs(fract(p.y * 5.0 + 0.5) - 0.5) < 0.05 ? 1.0 : 0.0; vec3 c = mix(vec3(0.020, 0.024, 0.027), vec3(0.050, 0.056, 0.060), smoothstep(1.3, 0.1, r)) + 0.012 * g; float b = exp(-r * r * 2.3); vec3 e = vA.rgb * vA.rgb; c += e * k * (0.10 + 0.46 * b + 0.05 * g * (0.4 + b)) + vA.rgb * k * 0.05 * b; c += e * k * 0.05 * h(floor(vP.xy * 30.0)); gl_FragColor = vec4(c, 1.0 - 0.34 * min(1.0, k) * b); }` });
/** the vein: iA = which run, where along it this length begins, how long the length is, how long the run is.  uSt, a texel a run: lit, the head of what runs in it, how far a hold has filled it, its hue's heat */
export const RUNS = 256;
export const veinMat = (time: { value: number }, st: THREE.Texture, col: { value: THREE.Color }) => new THREE.ShaderMaterial({ uniforms: { uTime: time, uSt: { value: st }, uCol: col }, vertexShader: IV('uniform sampler2D uSt; varying vec4 vT;', `vT = texture2D(uSt, vec2((iA.x + 0.5) / ${RUNS}.0, 0.5));`), fragmentShader: ROOM + /* glsl */`
uniform vec3 uCol; uniform float uTime; varying vec4 vT, vA; varying vec3 vN, vV, vP;
void main() {
  vec3 N = normalize(vN), W = normalize(vV); float s = vA.y + (vP.x * 1000.0 / 24.0 + 0.5) * vA.z, f = max(0.0, dot(N, W)), L = vT.r; vec3 d = vec3(0.075, 0.085, 0.09) * (0.4 + 0.6 * f) + room(reflect(-W, N), 0.2) * 0.10;
  float fl = 0.80 + 0.20 * sin(s * 0.13 - uTime * 4.2), pu = smoothstep(0.13, 0.0, abs(fract(s / 118.0 - uTime * 0.42) - 0.5)); vec3 hot = mix(uCol, vec3(1.0, 0.92, 0.78), 0.72); vec3 g = L > 0.75 ? uCol * mix(vec3(1.0), uCol, 0.45) * fl * (0.5 + 1.1 * f * f) + hot * pu * f * 1.5 : uCol * L * 0.42 * (0.55 + 0.45 * sin(uTime * 2.2 - s * 0.05)); float lum = L > 0.75 ? 0.62 + 0.38 * pu : L * 0.3;
  if (vT.b > 0.0 && s < vT.b) { float e = smoothstep(26.0, 0.0, vT.b - s); g = mix(g, vec3(1.0, 0.62, 0.22) * (0.9 + 0.8 * f) * (0.75 + 0.25 * step(0.5, fract(s * 0.06 - uTime * 7.0))) + vec3(1.2, 1.1, 0.8) * e, 1.0); lum = 1.0; } if (vT.g > -90.0) { float q = vT.g - s, e = smoothstep(58.0, 0.0, q) * step(-3.0, q); g += vec3(1.0, 0.93, 0.72) * e * 2.6; lum = max(lum, e); }
  gl_FragColor = vec4(d + g, 1.0 - 0.8 * min(1.0, lum));
}` });
/** a hot scrap of metal: iA = its colour, how hot */
export const sparkMat = () => new THREE.ShaderMaterial({ vertexShader: IV('', ''), fragmentShader: /* glsl */`
varying vec4 vA; varying vec3 vN, vV, vP; void main() { gl_FragColor = vec4(vA.rgb * (0.4 + 1.5 * vA.a), 1.0 - 0.9 * min(1.0, vA.a)); }` });
