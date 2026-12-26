// THE WEB'S OWN LIGHT (round 43). The web hangs before the camera wherever that is, so what is on it is lit apart from
// the scenes: a warm key from the upper left, a cold one low on the right, and a rim in its branch's colour. Every node
// has its own numbers (how lit, how it glows, how far gone in the dark); all share one program.
//   webTree(object, u)      its materials become twins that read the node's numbers
import * as THREE from 'three';
import { hook, isLit, type Hooked } from './lamps';

export interface NodeU { uLit: { value: number }; uGlow: { value: THREE.Color }; uRim: { value: THREE.Color }; uFade: { value: number }; [k: string]: { value: unknown } }
export const nodeU = (): NodeU => ({ uLit: { value: 1 }, uGlow: { value: new THREE.Color(0) }, uRim: { value: new THREE.Color(0) }, uFade: { value: 1 } });
/** drawn before the scene whatever stands nearer: its depth is laid just in front of the lens */
export const NEAR_Z = 'gl_Position.z = (0.70 + (gl_Position.z / gl_Position.w - 0.85) * 0.9) * gl_Position.w;';
export const LIT = /* glsl */`
vec3 wLight(vec3 base, vec3 N, vec3 V, float lit, vec3 rim, float gloss) {
  vec3 K = normalize(vec3(-0.55, 0.72, 0.5)), B = normalize(vec3(0.8, -0.25, 0.35)), R = normalize(vec3(0.62, 0.45, -0.65));
  float k = max(0.0, dot(N, K)), h = dot(N, K) * 0.5 + 0.5, b = max(0.0, dot(N, B)), r = pow(1.0 - max(0.0, dot(N, V)), 2.2) * smoothstep(-0.1, 0.6, dot(N, R) + 0.25);
  float s = pow(max(0.0, dot(N, normalize(K + V))), 26.0) * gloss;
  return (base * (vec3(1.0, 0.93, 0.8) * (k * 1.75 + h * h * 0.42) + vec3(0.42, 0.6, 0.85) * (b * 0.42 + 0.13)) + vec3(1.0, 0.95, 0.85) * s) * lit + rim * r;
}
`;
const patch = (u: NodeU, gloss: number, emis: boolean) => (sh: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(sh.uniforms, u, { uGloss: { value: gloss } });
  sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + NEAR_Z);
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n if (uFade < 0.3) discard;').replace('#include <common>', '#include <common>\nuniform float uLit, uFade, uGloss; uniform vec3 uGlow, uRim;\n' + LIT)
    .replace('#include <opaque_fragment>', (emis ? 'outgoingLight *= 0.06 + 0.94 * min(1.0, uLit) + 0.4 * max(0.0, uLit - 1.0);' : 'outgoingLight = wLight(diffuseColor.rgb, normalize(normal), normalize(vViewPosition), uLit, uRim, uGloss) + diffuseColor.rgb * uGlow + totalEmissiveRadiance * uLit;') + '\n#include <opaque_fragment>\n gl_FragColor.a = uFade;');
};
/** a twin of a material for one node */
export function webMat(m: THREE.Material, u: NodeU): THREE.Material {
  const t = m.clone(); t.userData = { own: true }; t.transparent = true; t.depthWrite = true; t.blending = THREE.CustomBlending; t.blendSrc = THREE.SrcAlphaFactor; t.blendDst = THREE.OneMinusSrcAlphaFactor; const S = m as THREE.MeshStandardMaterial, e = !isLit(m), g = S.isMeshStandardMaterial ? 0.12 + 0.75 * (S.metalness ?? 0) + 0.35 * (1 - (S.roughness ?? 1)) : 0.14; if (e && !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial) return t;
  hook(t, m as unknown as Hooked, e ? 'web:e' : 'web:', patch(u, g, e)); return t;
}
export function webTree(o: THREE.Object3D, u: NodeU) { const done = new Map<THREE.Material, THREE.Material>(), f = (m: THREE.Material) => { let t = done.get(m); if (!t) done.set(m, (t = webMat(m, u))); return t; }; o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh || m.userData.raw) return; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 10; }); }
