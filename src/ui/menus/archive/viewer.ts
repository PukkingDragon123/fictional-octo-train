// THE VIEWER (round 49): an old closed-circuit set (tools/blender/ui/viewer.py) let down on two rods out of the header when
// a skill is chosen. Its tube shows the skill being used (./room.ts, drawn by the menu's stage off the screen); on the
// black glass below stands what is written about it (./hud.ts); the lever on its right is what is held down to open it.
//   v.down = true   v.tick(dt, t, p, ok)   v.out  (what is written: x right, y up from the glass' top left corner)
import * as THREE from 'three';
import type { Board } from './board';
import type { Iron } from './iron';
import { lampMat } from './glow';
import { CLOCK } from './type';

export const TW = 372, TH = 268, GLASS = { x: -192, y: -60, w: 322, h: 212 }; const Z = 60, LV = { x: 171, y: -166, up: 62 };
const TUBE_F = /* glsl */`
precision highp float; uniform sampler2D map; uniform float uTime, uSnow, uOn, uTop; varying vec2 v; varying float vY;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5); }
void main() {
  if (vY > uTop) discard; vec2 p = v * 2.0 - 1.0, q = abs(p) * vec2(${TW / 2}.0, ${TH / 2}.0) - vec2(${TW / 2 - 30}.0, ${TH / 2 - 30}.0); if (length(max(q, 0.0)) > 30.0) discard; float ed = 1.0 - smoothstep(-26.0, 30.0, max(length(max(q, 0.0)), max(q.x, q.y)));
  vec2 u = p * (1.0 + 0.030 * dot(p.yx, p.yx)); u.x += uSnow * 0.05 * (h(vec2(floor(v.y * 90.0), floor(uTime * 24.0))) - 0.5) * step(0.4, h(vec2(floor(v.y * 14.0), floor(uTime * 11.0)))); vec2 w = u * 0.5 + 0.5; float inb = step(max(abs(u.x), abs(u.y)), 1.03);
  vec3 c = vec3(texture2D(map, w + vec2(0.0016, 0.0)).r, texture2D(map, w).g, texture2D(map, w - vec2(0.0016, 0.0)).b) * inb; c = c * 1.14 + 0.012; vec2 g = floor(v * vec2(${TW}.0, ${TH}.0) * 0.5); float n = h(g + floor(uTime * 30.0) * 13.0); c = mix(c, vec3(0.62, 0.68, 0.70) * n * (0.6 + 0.4 * sin(v.y * 9.0 - uTime * 14.0)), clamp(uSnow, 0.0, 1.0) * 0.9);
  float ln = v.y * ${TH}.0; c *= 0.90 + 0.10 * cos(ln * 3.14159); c *= 1.0 + 0.06 * smoothstep(0.08, 0.0, abs(fract(v.y + uTime * 0.09) - 0.5)); c *= 0.45 + 0.55 * smoothstep(0.0, 0.55, ed); c *= uOn; c += vec3(0.016, 0.020, 0.022);
  // the glass itself: a window on its shoulder, the lamps of the hall along its upper edge
  float a = smoothstep(0.02, 0.0, abs(length((p - vec2(-0.2, -1.45)) * vec2(0.62, 1.0)) - 2.30) - 0.035) * smoothstep(0.1, -0.7, p.x) ; c += vec3(0.75, 0.85, 0.9) * a * 0.10; c += vec3(0.5, 0.6, 0.66) * smoothstep(0.35, 1.1, p.y - p.x * 0.35) * 0.055; gl_FragColor = vec4(c, 1.0);
}`;
export class Viewer {
  readonly g = new THREE.Group(); readonly out = new THREE.Group(); down = false; k = 0; private v = 0; private tex: THREE.CanvasTexture | null = null; private m: THREE.ShaderMaterial; private needle: THREE.Group | null = null; private lever: THREE.Group | null = null; private jewels: THREE.ShaderMaterial[] = []; private knobs: THREE.Group[] = []; private arm = 0; private av = 0; private nd = 0; private nv = 0; private on = 0; private turn = 0;
  constructor(readonly bd: Board) {
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, uTime: CLOCK, uSnow: { value: 1 }, uOn: { value: 0 }, uTop: { value: -44 } }, vertexShader: 'varying vec2 v; varying float vY; void main() { v = uv; vY = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: TUBE_F }); const t = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), this.m); t.position.set(0, 132, 6); t.layers.set(1); t.renderOrder = -20; t.frustumCulled = false; this.g.add(t, this.out); this.out.position.set(GLASS.x, GLASS.y, 4); bd.g.add(this.g); this.g.visible = false;
  }
  /** the picture it shows */
  watch(cv: HTMLCanvasElement) { const t = (this.tex = new THREE.CanvasTexture(cv)); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; this.m.uniforms.map.value = t; }
  dress(I: Iron) {
    const put = (p: string, x: number, y: number, z = 0) => { const o = I.one(p); o.position.set(x, y, z); this.g.add(o); return o; }; put('case', 0, 0); for (const s of [-1, 1]) put('rod', s * 120, 295); this.needle = put('needle', -146, -60); this.lever = put('lever', LV.x, LV.y + LV.up); for (const x of [-72, -38, -4]) this.knobs.push(put('knob', x, -38));
    for (const x of [28, 54]) { const m = lampMat(); m.vertexShader = m.vertexShader.replace('attribute vec4 iA;', 'uniform vec4 iA;').replaceAll('* instanceMatrix', ''); m.uniforms = { iA: { value: new THREE.Vector4(0, 0, 0, 0) } }; const o = new THREE.Mesh(I.geo('jewel'), m); o.scale.setScalar(1000); o.position.set(x, -38, 0); o.frustumCulled = false; this.g.add(o); this.jewels.push(m); }
  }
  /** a new channel: its knobs go round */
  click() { this.turn += 1; }
  private get rest() { return { x: this.bd.W - 226, y: -(52 + 290) }; }
  /** where a patch of it is seen, in the board's units from the top left corner */
  rect(x: number, y: number, w: number, h: number) { const r = this.rest; return { x: r.x + x, y: -(r.y + y), w, h }; }
  /** p: how far the lever is held down; ok: whether it would open; snow: how much the picture is lost; the picture is new when `fresh` */
  tick(dt: number, t: number, p: number, ok: boolean, held: boolean, snow: number, fresh: boolean) {
    const to = this.down ? 1 : 0; this.v += ((to - this.k) * 95 - this.v * (this.down ? 15.5 : 19)) * dt; this.k += this.v * dt; if (!this.down && this.k < 0.01) { this.k = 0; this.v = 0; } this.g.visible = this.k > 0.01; if (!this.g.visible) return; const R = this.rest; this.bd.at(R.x, Math.round(R.y + (1 - this.k) * 640), Z, this.g); this.on += ((this.down && this.k > 0.72 ? 1 : 0) - this.on) * (1 - Math.exp(-6 * dt)); const u = this.m.uniforms; u.uOn.value = this.on * (0.97 + 0.03 * Math.sin(t * 50)); u.uSnow.value = snow; if (fresh && this.tex) this.tex.needsUpdate = true;
    this.av += ((p - this.arm) * 520 - this.av * 30) * dt; this.arm += this.av * dt; if (this.lever) { this.lever.position.y = LV.y + LV.up - this.arm * LV.up * 2; this.lever.position.x = LV.x + (p > 0.02 ? Math.sin(t * 95) * p * 0.7 : 0); this.lever.rotation.x = 0.16 - this.arm * 0.32; } this.nv += (((ok ? 0.12 : 0) + p * 0.88 + (held ? Math.sin(t * 37) * 0.03 : Math.sin(t * 1.7) * 0.01) - this.nd) * 160 - this.nv * 11) * dt; this.nd += this.nv * dt; if (this.needle) this.needle.rotation.z = 0.9 - Math.max(-0.05, Math.min(1.08, this.nd)) * 1.72;
    this.knobs.forEach((k, i) => { const a = this.turn * [2.1, -1.3, 0.8][i]; k.rotation.z += (a - k.rotation.z) * (1 - Math.exp(-9 * dt)); }); const j = (i: number, r: number, g: number, b: number, k: number) => { const q = this.jewels[i]?.uniforms.iA.value as THREE.Vector4 | undefined; if (q) { q.x = r; q.y = g; q.z = b; q.w += (k - q.w) * (1 - Math.exp(-10 * dt)); } }; j(0, 0.25, 1, 0.4, ok ? 0.85 + 0.15 * Math.sin(t * 3) + p * 0.5 : 0); j(1, 1, 0.22, 0.1, held && !ok ? 1.2 : p > 0.7 ? 0.9 : 0.06);
  }
  dispose() { this.tex?.dispose(); this.m.dispose(); for (const j of this.jewels) j.dispose(); this.g.removeFromParent(); }
}
