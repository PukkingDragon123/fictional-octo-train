// ROOMS SEEN FROM AFAR (round 41): each room's scene, photographed three times over in its own light and hung in it as a
// card that flips through the three, dimmed and lit by the room's lamps like everything else. A card dissolves (an
// ordered dither) as the live scene takes over, and back.
//   cards.capture(r, id, kit)   photograph a scene      cards.want(i, on)   whether the card shows     cards.tick(dt)
import * as THREE from 'three';
import { CELL_ROOMS, ROOMS } from './plan';
import { FRAME } from './wall';
import { ROOM_GLSL, type RoomLights } from './light';
import type { Kit } from './kit';

const TW = 192, TH = 96, COLS = 21, ROWS = 29, F = 3, MW = 6.8, MH = 3.4;
export class Cards {
  mesh: THREE.Mesh; has = new Uint8Array(CELL_ROOMS);
  private rt = new THREE.WebGLRenderTarget(TW * COLS, TH * ROWS, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  private fade = new Float32Array(CELL_ROOMS); private to = new Float32Array(CELL_ROOMS); private at: THREE.InstancedBufferAttribute;
  private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-MW / 2, MW / 2, MH, 0, 0.1, 12); private key = new THREE.SpotLight(0xffffff, 0);
  private cleared = false;
  constructor(private rl: RoomLights) {
    this.key.castShadow = true; this.key.shadow.mapSize.set(16, 16); this.key.shadow.autoUpdate = false; this.key.shadow.needsUpdate = true; this.scene.add(this.key, this.key.target);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const p = new Float32Array(CELL_ROOMS * 4), id = new Float32Array(CELL_ROOMS); for (let i = 0; i < CELL_ROOMS; i++) { const r = ROOMS[i], f = FRAME[i]; p.set([f.cx, r.y0, r.zb + 1.95, r.seed], i * 4); id[i] = i; }
    g.setAttribute('cP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('cI', new THREE.InstancedBufferAttribute(id, 1)); this.at = new THREE.InstancedBufferAttribute(this.fade, 1); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('cF', this.at); g.instanceCount = CELL_ROOMS;
    const m = new THREE.ShaderMaterial({
      uniforms: { ...rl.u, uMap: { value: this.rt.texture } },
      vertexShader: `attribute vec4 cP; attribute float cI, cF; varying vec2 vU; varying float vF, vI; uniform float aTime;
        void main() { vF = cF; vI = cI; float f = floor(mod(aTime * 1.6 + cP.w * 9.0, ${F}.0)); float k = cI * ${F}.0 + f; vec2 c = vec2(mod(k, ${COLS}.0), floor(k / ${COLS}.0)); vU = (c + uv) / vec2(${COLS}.0, ${ROWS}.0);
        vec3 p = cP.xyz + vec3(position.x * ${MW.toFixed(2)}, position.y * ${MH.toFixed(2)}, 0.0); gl_Position = cF < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vU; varying float vF, vI; ${ROOM_GLSL}
        float bay(vec2 p) { vec2 q = floor(mod(p, 4.0)); vec2 a = mod(q, 2.0), b = floor(q / 2.0); return (mod(2.0 * a.x + 3.0 * a.y, 4.0) * 4.0 + mod(2.0 * b.x + 3.0 * b.y, 4.0) + 0.5) / 16.0; }
        void main() { vec4 c = texture2D(uMap, vU); if (c.a < 0.5 || bay(gl_FragCoord.xy) > vF) discard; int r = int(vI + 0.5); vec4 l = aT(r, 3), z = aT(r, 1), g = aT(r, 7); float m = (l.x + (z.z > 1.5 ? l.y : 0.0) + (z.z > 2.5 ? l.z : 0.0)) / z.z; gl_FragColor = vec4(c.rgb / c.a * 2.0 * (m + g.z * 0.6 + 0.02), 1.0); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false;
  }
  capture(r: THREE.WebGLRenderer, i: number, kit: Kit) {
    const room = ROOMS[i], f = FRAME[i], o = kit.g.parent, v = kit.g.visible, l = this.rl, was = [...l.now(i)] as [number, number, number, number];
    l.level(i, 0.5, 0.5, 0.5, 0.5); l.glow(i, 0, 0, 0); l.tex.needsUpdate = true;
    this.scene.add(kit.g); kit.g.visible = true; this.cam.position.set(f.cx, room.y0, room.zb + 7.4); this.cam.updateMatrixWorld();
    const rt0 = r.getRenderTarget(), ac = r.autoClear, col = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(col); r.autoClear = false; r.setClearColor(0, 0);
    if (!this.cleared) { this.cleared = true; this.rt.scissorTest = false; this.rt.viewport.set(0, 0, TW * COLS, TH * ROWS); r.setRenderTarget(this.rt); r.clear(); }
    const a = kit.audible, rate = kit.rate; kit.audible = false; kit.rate = 1;
    for (let q = 0; q < F; q++) { const k = i * F + q, x = (k % COLS) * TW, y = Math.floor(k / COLS) * TH; if (q) for (let s = 0; s < 3; s++) kit.update(0.2, 1); this.rt.viewport.set(x, y, TW, TH); this.rt.scissor.set(x, y, TW, TH); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); }
    kit.audible = a; kit.rate = rate; r.setRenderTarget(rt0); r.autoClear = ac; r.setClearColor(col, al);
    if (o) o.add(kit.g); else kit.g.removeFromParent(); kit.g.visible = v; l.level(i, ...was); this.has[i] = 1;
  }
  want(i: number, on: boolean) { this.to[i] = on && this.has[i] ? 1.05 : 0; }
  tick(dt: number) { let ch = false; for (let i = 0; i < CELL_ROOMS; i++) { const d = this.to[i] - this.fade[i]; if (!d) continue; ch = true; this.fade[i] = Math.abs(d) < 0.02 ? this.to[i] : this.fade[i] + Math.sign(d) * Math.min(Math.abs(d), dt * 3.2); } if (ch) this.at.needsUpdate = true; }
  dispose() { this.rt.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.key.dispose(); }
}
