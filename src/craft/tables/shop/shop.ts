// THE WORKSHOP ROUND A TABLE (rounds 48 on): bench, wall, shelf, window and all that stands there, wearing the light Cycles
// worked out for them, and the one lamp that both they and everything that moves are lit by (src/gfx/lamp.ts). Drawn at the
// screen's own size through the control hall's film: no pixel pass and no ink line over it; only the gauges keep theirs.
import * as THREE from 'three';
import { LAMP, LAMP_GLSL, LAMP_GUESS, LampShadow, lampMat } from '../../../gfx/lamp';
import { SHEET } from '../../../gfx/sheet';
import { PostView, type Grade } from '../../../ui/menus/monitor/stage';
import { shopNow, type ShopPack } from './pack';

/** what is only in the picture, not in the lamp's shadow */
export const ROOM_LAYER = 2;
const VERT = /* glsl */`attribute vec2 lit; varying vec3 vP, vN; varying vec2 vUv, vL; void main() { vP = position; vN = normal; vUv = uv; vL = lit; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */`
#include <common>
${LAMP_GLSL}
uniform sampler2D tMap, tMr, tLit, tRest; uniform vec3 uLampTint, uEye; uniform float uGlow; varying vec3 vP, vN; varying vec2 vUv, vL;
void main() {
  vec3 a = texture2D(tMap, vUv).rgb, m = texture2D(tMr, vUv).rgb, n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.0) n = -n;
  float l = texture2D(tLit, vL).r; l *= l * 4.0; vec3 r = texture2D(tRest, vL).rgb; r *= r * 4.0;
  vec3 L = uLampAt - vP; float d = length(L); L /= d; float sh = l > 0.002 ? lampShadow(vP, n) : 1.0, nv = clamp(dot(n, v), 0.0, 1.0), ro = clamp(m.g, 0.07, 1.0), nl = clamp(dot(n, L), 0.12, 1.0);
  vec3 F0 = mix(vec3(0.04), a, m.b), E = uLampTint * (l * sh / nl), c = a * (1.0 - m.b) * (r + uLampTint * l * sh); float open = clamp(dot(r, vec3(0.3, 0.5, 0.2)) * 3.2 + l * sh * 0.5, 0.05, 1.0);
  c += lampGlint(n, v, L, d, E, F0, ro) + lampRoom(reflect(-v, n), lampLevel(ro)) * lampSheen(F0, ro, nv) * open + a * m.r * uGlow; gl_FragColor = vec4(c, 1.0);
}`;
const GLASS = /* glsl */`
#include <common>
${LAMP_GLSL}
uniform vec3 uLampTint, uEye; uniform float uK; varying vec3 vP, vN;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.0) n = -n; vec3 L = uLampAt - vP; float d = length(L), nv = clamp(dot(n, v), 0.0, 1.0), f = 0.05 + 0.95 * pow(1.0 - nv, 5.0); L /= d; gl_FragColor = vec4(lampRoom(reflect(-v, n), 0.15) * f + lampGlint(n, v, L, d, uLampCol * lampPool(L) / (d * d), vec3(0.05), 0.09) + vec3(0.010, 0.013, 0.013), f * 0.5 + 0.05); }`;
const HALL: Grade = { exposure: 1.2, lift: [0.95, 0.98, 1.04], gain: [1.03, 1, 0.96], contrast: 1.05, sat: 1.08, vig: 0.5, haze: 0.05, hazeColor: 0x8a94a0, ao: 0.75, aoRad: 0.05, scatter: 0.12, bounce: 0.1, own: true, outline: 0 };

/** the gauges before the eye: in the picture in their own light, out of the lamp's */
export const HUD_LAYER = 3;
const lit = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** any material as it looks under the lamp: its own colour, worked out by its own shader, in the lamp's light */
function under(a: THREE.MeshStandardMaterial): THREE.Material {
  let b = lit.get(a); if (!b) {
    b = a.clone(); const std = !!a.isMeshStandardMaterial, skin = a.userData.skin ? '1.0' : '0.0'; b.name = 'lamp:' + a.name; b.defines = a.defines;
    b.onBeforeCompile = (s, r) => { a.onBeforeCompile(s, r); Object.assign(s.uniforms, LAMP); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LAMP_GLSL).replace('#include <opaque_fragment>', (std ? `outgoingLight = lampShade(diffuseColor.rgb, normal, vViewPosition, roughnessFactor, metalnessFactor, ${skin}) + totalEmissiveRadiance;` : `${LAMP_GUESS}\noutgoingLight = lampShade(diffuseColor.rgb, normal, vViewPosition, mix(0.66, 0.42, lgM), lgM * 0.22, 0.0);`) + '\n#include <opaque_fragment>'); };
    b.customProgramCacheKey = () => 'lamp' + skin + a.customProgramCacheKey(); lit.set(a, b);
  }
  b.map = a.map; b.color.copy(a.color); b.opacity = a.opacity; return b;
}
let shadow: LampShadow | null = null, view: PostView | null = null; const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 20);
export class Shop {
  readonly g = new THREE.Group(); readonly pack: ShopPack; private tint = new THREE.Vector3(); private eye = { value: new THREE.Vector3() }; private bulb: THREE.Mesh; private at = new THREE.Vector3(); private to = new THREE.Vector3(); private dark = 0; private t = 0; private inv = new THREE.Matrix4();
  constructor(kind: string) {
    const p = (this.pack = shopNow(kind)!), U = { ...LAMP, tLit: { value: p.lampL }, tRest: { value: p.restL }, uLampTint: { value: this.tint }, uEye: this.eye, uGlow: { value: 5 } }, M = new THREE.Matrix4(); this.at.fromArray(p.lamp.at); this.to.fromArray(p.lamp.to);
    for (const [name, m, lx, ly, ls] of p.place) {
      const s = p.things.get(name)!, g = s.geo.clone().applyMatrix4(M.fromArray(m)), uv = s.geo.attributes.uv, L = new Float32Array(uv.count * 2), px = ls * 2048, e = 0.75 / px; for (let i = 0; i < uv.count; i++) { L[i * 2] = lx + (uv.getX(i) * (1 - 2 * e) + e) * ls; L[i * 2 + 1] = ly + (uv.getY(i) * (1 - 2 * e) + e) * ls; }
      g.setAttribute('lit', new THREE.BufferAttribute(L, 2)); const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...U, tMap: { value: s.map }, tMr: { value: s.mr } } })); q.name = name; this.room(q);
    }
    const gl = p.things.get('glass'); if (gl) for (const m of p.glass) { const q = new THREE.Mesh(gl.geo.clone().applyMatrix4(M.fromArray(m)), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GLASS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U } })); q.renderOrder = 2; this.room(q); }
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(p.lamp.r * 0.9, 16, 10), new THREE.MeshBasicMaterial({ toneMapped: false })); this.bulb.position.copy(this.at); this.room(this.bulb);
  }
  private room(o: THREE.Object3D) { o.layers.set(ROOM_LAYER); o.raycast = () => {}; this.g.add(o); }
  /** a thing out of the pack as something that moves */
  thing(...names: string[]): THREE.Group { const g = new THREE.Group(); for (const n of names) { const s = this.pack.things.get(n)!; g.add(new THREE.Mesh(s.geo, lampMat(s.map, s.mr))); } return g; }
  /** the current dips (a noise, a blow) */
  dip(k: number) { this.dark = Math.max(this.dark, k); }
  update(dt: number) { this.t += dt; this.dark = Math.max(0, this.dark - dt * 1.6); }
  /** the finished picture, w by h (what moves is held to the same white as the room, which has the window's cool light over the lamp's), written for the canvas */
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, from: THREE.PerspectiveCamera, table: THREE.Object3D, w: number, h: number): THREE.Texture {
    const p = this.pack, fl = Math.max(0.05, 1 - this.dark * (0.5 + 0.5 * Math.sin(this.t * 47) * Math.sin(this.t * 31)) - 0.012 * Math.sin(this.t * 13) * Math.sin(this.t * 7.3)); this.tint.fromArray(p.lamp.col).multiplyScalar(fl); LAMP.uLampCol.value.copy(this.tint).multiplyScalar(p.lamp.k); { const c = LAMP.uLampCol.value, y = (c.x * 0.3 + c.y * 0.59 + c.z * 0.11) * 0.92; c.multiplyScalar(0.55).addScalar(y * 0.4); } LAMP.tLampPano.value = p.pano; (this.bulb.material as THREE.MeshBasicMaterial).color.setRGB(this.tint.x * 16, this.tint.y * 16, this.tint.z * 16);
    LAMP.uLampAt.value.copy(this.at); LAMP.uLampDir.value.copy(this.to).sub(this.at).normalize(); const ch = Math.cos(p.lamp.half * Math.PI / 180); LAMP.uLampCone.value.set(ch, 1 / ((1 - ch) * p.lamp.blend), p.lamp.r, 0.4);
    cam.fov = from.fov; cam.near = from.near; cam.far = from.far; from.updateMatrixWorld(); cam.position.setFromMatrixPosition(from.matrixWorld); cam.quaternion.setFromRotationMatrix(from.matrixWorld); cam.layers.set(0); cam.layers.enable(ROOM_LAYER); cam.layers.enable(HUD_LAYER); cam.updateMatrixWorld(true); table.updateWorldMatrix(true, true);
    this.inv.copy(table.matrixWorld).invert(); LAMP.uLampM.value.copy(this.inv).multiply(cam.matrixWorld); this.eye.value.copy(cam.position).applyMatrix4(this.inv); const back: (() => void)[] = [];
    scene.traverseVisible((o) => { const q = o as THREE.Mesh; if (!q.isMesh || !q.layers.isEnabled(0)) return; if (q.name === 'ink' || q.name === 'shadow') { q.visible = false; back.push(() => { q.visible = true; }); return; } const a = q.material as THREE.MeshStandardMaterial; if (Array.isArray(a) || a.name === 'lamp' || !(a.isMeshStandardMaterial || (a as unknown as THREE.MeshLambertMaterial).isMeshLambertMaterial)) return; q.material = under(a); back.push(() => { q.material = a; }); });
    shadow ??= new LampShadow(); shadow.draw(r, scene, table, this.at, this.to);
    if (!view || view.w !== w || view.h !== h) { view?.dispose(); view = new PostView(w, h, true); } SHEET.uSheet.value = 1; view.render(r, scene, cam, HALL, this.t, false); SHEET.uSheet.value = 0; for (const f of back) f(); return view.texture;
  }
}
const shops = new Map<string, Shop>();
export function shopFor(kind: string): Shop | null { if (!shopNow(kind)) return null; let s = shops.get(kind); if (!s) shops.set(kind, (s = new Shop(kind))); return s; }
