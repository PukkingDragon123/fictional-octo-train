// A MARK ON THE HOLOGRAM (round 50): a small thing made of light, standing over a thin beam that ends in a ring on the floor:
// a cyan body with its own part in the mark's colour, lit along its edges, cut by scan lines, never quite still. Shapes:
// tools/blender/ui/holo.py; the units (you, and those who fell) are the real HumanRig in their own clothes, as light.
import * as THREE from 'three';
import { HumanRig, type Outfit } from '../../entities/humanRig';
import type { AnimInput } from '../../entities/humanAnim';
import { worldMaterial } from '../../gfx/materials';

export const HUE: Record<string, number> = { me: 0xfff0b0, body: 0xff4a30, exit: 0xffa82c, base: 0x74ffb0, quest: 0xffd23c, pin: 0xff5a78, fac: 0xb8f0ff, ping: 0xff4a30 };
const CY = 0x58d8ff;
const VS = /* glsl */`#include <common>
#include <skinning_pars_vertex>
varying vec3 vP; varying vec2 vA; varying float vH; uniform mat4 uUp;
void main() {
  vA = uv;
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vH = (uUp * w).z * 1000.0; vec4 p = viewMatrix * w; vP = p.xyz; gl_Position = projectionMatrix * p;
}`;
const FS = /* glsl */`precision highp float;
varying vec3 vP; varying vec2 vA; varying float vH; uniform vec3 uBody, uOwn; uniform float uT, uLum, uSeed, uAll;
void main() {
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(-vP); float f = pow(1.0 - abs(dot(n, v)), 1.5), l = 0.52 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.45, 0.75, 0.5))));
  float own = max(step(0.5, vA.x), uAll), lu = mix(1.0 - vA.y, 1.0, uAll); vec3 c = mix(uBody, uOwn, own);
  float scan = 0.70 + 0.30 * smoothstep(0.30, 0.50, abs(fract(vH * 0.62 - uT * 0.9) - 0.5) * 2.0), run = smoothstep(1.6, 0.0, abs(mod(vH - uT * 14.0 - uSeed * 30.0, 46.0) - 2.0));
  float fl = 0.95 + 0.05 * sin(uT * 41.0 + uSeed) - 0.22 * step(0.985, fract(sin(floor(uT * 13.0) + uSeed) * 43758.5));
  vec3 rim = mix(uOwn, c, 0.25);
  gl_FragColor = vec4((c * (l * lu * 1.05 + run * 0.4) + rim * f * 1.25) * scan * fl * uLum + vec3(1.0) * f * f * 0.22 * uLum, clamp(0.62 + 0.38 * f + own * 0.15, 0.0, 1.0));
}`;
export interface MarkU { uT: THREE.IUniform<number>; uUp: THREE.IUniform<THREE.Matrix4> }
/** one mark's light: `all` when the whole of it burns in its own colour */
export function markMat(kind: string, shared: MarkU, all = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, side: THREE.DoubleSide, uniforms: { ...shared, uBody: { value: new THREE.Color(CY) }, uOwn: { value: new THREE.Color(HUE[kind] ?? CY) }, uLum: { value: 1 }, uSeed: { value: Math.random() * 60 }, uAll: { value: all ? 1 : 0 } } });
}
/** nothing the marks were drawn over hides them, but they hide each other and themselves */
export function overAll(order: number): THREE.Mesh { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, transparent: true })); m.frustumCulled = false; m.renderOrder = order; m.onAfterRender = (r) => r.clearDepth(); return m; }

const STILL: Partial<AnimInput> = { speed: 0, stance: 'stand', full: '', action: '', actionT: 0, turn: 0, holding: false, weapon: 'unarmed', lod: 1, fidget: false } as Partial<AnimInput>;
/** a unit as light: the real rig, `tall` high (metres on the board), standing with its back to y, or lying where it fell */
export class LightUnit {
  readonly g = new THREE.Group(); private rig: HumanRig; private hull = new THREE.Group();
  constructor(app: ConstructorParameters<typeof HumanRig>[0], outfit: Outfit, mat: THREE.ShaderMaterial, tall: number, private down: boolean, order: number) {
    this.rig = new HumanRig(app, worldMaterial({ noVis: true, noFog: true, noGrid: true }), { secondary: false }); this.rig.setOutfit(outfit); for (let i = 0; i < 8; i++) this.step(0.12);
    this.rig.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = mat; m.renderOrder = order; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; } });
    this.hull.add(this.rig.root); this.hull.rotation.x = Math.PI / 2; this.hull.scale.setScalar(tall / 1.8); this.g.add(this.hull);
  }
  step(dt: number, speed = 0) { this.rig.update(dt, { ...STILL, speed, ...(this.down ? { full: 'dead', unconscious: true } : {}) } as Partial<AnimInput>); }
  dispose() { this.rig.dispose(); this.g.removeFromParent(); }
}
/** the number under a mark, in the same light: `map` holds the figures in red, the dark they stand on in green */
export function numMat(map: THREE.Texture, kind: string, shared: MarkU): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...shared, map: { value: map }, uOwn: { value: new THREE.Color(HUE[kind] ?? CY) }, uLum: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp float; uniform sampler2D map; uniform vec3 uOwn; uniform float uT, uLum; varying vec2 vUv; void main() { vec4 m = texture2D(map, vUv); float s = 0.80 + 0.20 * step(0.35, fract(vUv.y * 9.0 - uT * 0.9)); vec3 c = mix(uOwn, vec3(1.0), 0.35) * m.r * s * 1.15 * uLum; gl_FragColor = vec4(c + vec3(0.004, 0.02, 0.028), max(m.r, m.g * 0.72)); }' });
}
