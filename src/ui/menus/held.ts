// THE STOPWATCH (round 44): what the unit does to pause. Its hand comes up with the Institute's brass watch, the thumb goes
// down on the crown and the world stops with it: the hands stand, the balance shivers in its cut-out, dust hangs where it
// was. The dial reads the run's own hour and day. Letting go lets the seconds sweep and the world with them.
// The model is tools/blender/ui/held.py; the hand is the unit's own (src/fp/hands.ts). It lives in the overlay scene.
import * as THREE from 'three';
import { G } from '../../game/G';
import { fpGroup, fpClaim, fpRelease, fpCamera } from '../../fp/fp';
import { makeArm, poseArm, type Arm } from '../../craft/fpKit';
import { uiModel, uiLit, type UiModel } from '../kit/uiModel';
import { Spring, damp, motion } from '../kit/feel';
import { Page } from '../kit/px';

const K = 0.001, FOV = 30;
export class Stopwatch {
  readonly ready: Promise<void>; private g: THREE.Group; private w = new THREE.Group(); private arm!: Arm; private crown = new THREE.Group(); private hour!: THREE.Group; private min!: THREE.Group; private sec!: THREE.Group; private bal = new THREE.Group(); private spring!: THREE.Group; private wheels: [THREE.Group, number][] = []; private chain: THREE.Group[] = []; private dust!: THREE.Points; private dial!: Page; private dialT!: THREE.CanvasTexture;
  private up = new Spring(0, 120, 0.68); private thumb = new Spring(0, 700, 0.5); private s = 0; private t = 0; private held = true; private raf = 0; private last = 0; private m: UiModel | null = null; private gone = false; private drain = 0; private hook = () => this.grade(); private stopAt = 0; private px = 0; private py = 0; private tremble = 0;
  constructor(private o: { drain: boolean }) {
    this.g = fpGroup('held'); this.g.clear(); this.g.add(this.w); this.ready = uiModel('held').then((m) => { if (!this.gone) { this.m = m; uiLit(m, G.pr.renderer); this.build(m); } }); fpClaim('held', 3, { cinematic: 'none', stage: true }); G.pr.beforeRender.push(this.hook); this.up.to = 1; this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); window.addEventListener('pointermove', this.move);
  }
  private move = (e: PointerEvent) => { this.px = e.clientX / innerWidth - 0.5; this.py = e.clientY / innerHeight - 0.5; };
  /** the world gives its colour up while it is held; the overlay (this) keeps its own */
  private grade() { if (this.o.drain) { G.pr.fx.desat = Math.max(this.drain, 0); } G.pr.overlayLight = Math.max(G.pr.overlayLight, 0.98); }
  private build(m: UiModel) {
    const w = this.w, at = (o: THREE.Object3D, x: number, y: number, z: number) => { o.position.set(x * K, y * K, z * K); w.add(o); return o; }; w.add(m.part('case')); this.crown.add(m.part('crown')); at(this.crown, 0, 35, -2);
    this.dial = new Page(150, 150); this.dialT = new THREE.CanvasTexture(this.dial.cv); this.dialT.colorSpace = THREE.SRGBColorSpace; this.dialT.magFilter = THREE.NearestFilter; this.dialT.minFilter = THREE.LinearMipmapLinearFilter; this.dialT.anisotropy = 8; const d = new THREE.Mesh(new THREE.PlaneGeometry(48.4 * K, 48.4 * K), new THREE.MeshStandardMaterial({ map: this.dialT, transparent: true, roughness: 0.55 })); at(d, 0, 0, 0.15); this.paint();
    this.hour = m.part('hour'); this.min = m.part('minute'); this.sec = m.part('second'); at(this.hour, 0, 0, 1.0); at(this.min, 0, 0, 1.9); at(this.sec, 0, 0, 2.8); this.bal.add(m.part('balance')); at(this.bal, 0, -12.6, -2.6); this.spring = m.part('spring'); at(this.spring, 0, -12.6, -2.2); for (const [x, y, k] of [[-5.6, -8.4, 1], [4.8, -7.0, -1]] as const) { const q = m.part('wheel'); at(q, x, y, -4.8); this.wheels.push([q, k]); }
    const gl = new THREE.Mesh(new THREE.SphereGeometry(60 * K, 32, 8, 0, Math.PI * 2, 0, Math.asin(24.6 / 60)), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.03, envMap: m.mats[0].envMap, envMapIntensity: 5, depthWrite: false })); gl.rotation.x = Math.PI / 2; at(gl, 0, 0, 4 - Math.sqrt(3600 - 24.6 * 24.6));
    for (let i = 0; i < 26; i++) { const l = m.part('link'); this.g.add(l); this.chain.push(l); }
    this.arm = makeArm(1, 0.8); this.arm.want = 'grip'; this.g.add(this.arm.root); const sun = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); l.target.position.set(0, 0, -0.3); this.g.add(l, l.target); }; this.g.add(new THREE.HemisphereLight(0xfff2de, 0x4a3c2c, 1.35)); sun(0xffe8c0, 3.0, -0.6, 0.7, 0.4); sun(0x8fb0e8, 1.3, 0.7, 0.0, 0.1); sun(0xffd9a0, 1.8, 0.2, 0.5, -0.9);
    // dust, hanging where the light catches it
    const n = 130, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const z = -0.22 - Math.random() * 0.5; p[i * 3] = (Math.random() - 0.5) * 1.2 * -z; p[i * 3 + 1] = (Math.random() - 0.5) * 0.7 * -z; p[i * 3 + 2] = z; const b = 0.35 + Math.random() * 0.9; c[i * 3] = b; c[i * 3 + 1] = b * 0.86; c[i * 3 + 2] = b * 0.6; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(p, 3)); dg.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false })); this.dust.frustumCulled = false; this.g.add(this.dust);
  }
  private paint() {
    const p = this.dial, C = 75; p.clear(); for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, big = i % 5 === 0, r = big ? 60 : 66; for (const o of big ? [-0.012, 0, 0.012] : [0]) p.line(C + Math.cos(a + o) * r, C + Math.sin(a + o) * r, C + Math.cos(a + o) * 70, C + Math.sin(a + o) * 70, i < 12 ? '#b8341c' : '#2a2014'); } p.ring(C, C, 72, '#2a2014'); p.ring(C, C, 58, '#b9a878');
    for (const [n, a] of [[12, 0], [2, 60], [3, 90], [9, 270], [10, 300]] as const) { const r = 47, t = (a - 90) * Math.PI / 180; p.text(String(n), C + Math.cos(t) * r, C + Math.sin(t) * r - 9, '#2a2014', { align: 'c' }); }
    const day = Math.floor((G.clock?.hours ?? 0) / 24) + 1; p.box(C + 14, C - 9, 24, 18, '#2a2014'); p.box(C + 15, C - 8, 22, 16, '#fffbe6'); p.box(C + 15, C - 8, 22, 2, '#c9b98c'); p.text(String(day), C + 26, C - 9, '#b8341c', { align: 'c' }); this.dialT.needsUpdate = true;
  }
  /** let the crown up: the seconds run, the colour comes back */
  release() { this.held = false; this.stopAt = this.t; this.up.to = 0; }
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; const m = motion(); this.drain = damp(this.drain, this.held ? 1 : 0, this.held ? 9 : 12, dt); if (!this.m) return; const t = this.t, cam = fpCamera();
    cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true); const r = this.up.step(dt * (this.held ? 1.15 : 1.6)), lo = 1 - r, asp = innerWidth / innerHeight, half = Math.tan((FOV * Math.PI) / 360), tall = asp < 0.95, d = tall ? 0.24 : 0.158;
    const press = this.held && r > 0.6 ? 1 : 0; if (press && !this.thumb.to) { this.tremble = 1; } this.thumb.to = press; const th = this.thumb.step(dt); this.crown.position.y = (35 - th * 2.6) * K; this.tremble = damp(this.tremble, 0.12, 2.2, dt);
    // left of the middle, turned a little to the eyes, leaning after the pointer
    const W = this.w, sw = 0.3 + 0.7 * m; W.position.set((tall ? 0 : -half * asp * d * 0.40) + Math.sin(t * 0.7) * 0.0008 * sw, (tall ? 0.03 : 0.0055) + Math.sin(t * 1.25) * 0.0011 * sw - lo * 0.12, -d - lo * 0.02); W.rotation.set(-0.16 + this.py * 0.24 * m + Math.sin(t * 0.9) * 0.012 * sw - lo * 0.5, 0.26 + this.px * 0.34 * m + Math.sin(t * 0.6) * 0.016 * sw, -0.10 + lo * 0.6 + Math.sin(t * 0.5) * 0.01 * sw); W.visible = r > 0.02; W.updateMatrixWorld(true);
    const h = G.clock?.hours ?? 0; this.hour.rotation.z = -((h % 12) / 12) * Math.PI * 2; this.min.rotation.z = -(h % 1) * Math.PI * 2; if (!this.held) this.s += dt * 16; const q = this.held ? Math.sin(t * 38) * 0.012 * this.tremble : 0; this.sec.rotation.z = -(Math.floor((h * 3600) % 60) / 60 + this.s / 60) * Math.PI * 2 + q; const run = this.held ? Math.sin(t * 15) * 0.22 * this.tremble : Math.sin(t * 15) * 2.4; this.bal.rotation.z = run; this.spring.rotation.z = run * 0.5; this.spring.scale.setScalar(1 + run * 0.025); for (const [w, k] of this.wheels) w.rotation.z = k * (this.s * 0.5 + (this.held ? Math.sin(t * 38) * 0.008 * this.tremble : 0));
    // the hand comes up from under it, the fingers behind the case, the thumb over the crown
    const A = this.arm; A.target.copy(W.localToWorld(new THREE.Vector3(0.021, -0.052, -0.021))); A.elbow.copy(A.target).add(new THREE.Vector3(0.10, -0.24, -0.02)); poseArm(A, 2.75, dt); A.root.visible = r > 0.05;
    // the chain hangs from the bow to the wrist
    const a = W.localToWorld(new THREE.Vector3(-0.004, 0.046, -0.002)), b = new THREE.Vector3(a.x - 0.05, a.y - 0.13, a.z - 0.02), n = this.chain.length, pt = (k: number, o: THREE.Vector3) => { const u = k / (n - 1); o.lerpVectors(a, b, u); o.x -= Math.sin(u * Math.PI) * (0.016 + Math.sin(t * 0.8) * 0.001 * sw); o.y -= Math.sin(u * Math.PI) * 0.006; return o; }, p0 = new THREE.Vector3(), p1 = new THREE.Vector3(); for (let i = 0; i < n; i++) { const l = this.chain[i]; pt(i, p0); pt(Math.min(n - 1, i + 0.5), p1); if (i === n - 1) p1.copy(p0).y -= 0.001; l.position.copy(p0); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), p1.sub(p0).normalize()); l.rotateY(i % 2 ? Math.PI / 2 : 0); l.visible = r > 0.02; }
    const du = this.dust; (du.material as THREE.PointsMaterial).opacity = 0.75 * this.drain; du.position.set(-this.px * 0.012 * m, this.py * 0.008 * m + (this.held ? 0 : (t - this.stopAt) * 0.02), 0);
  };
  dispose() { this.gone = true; cancelAnimationFrame(this.raf); window.removeEventListener('pointermove', this.move); const i = G.pr.beforeRender.indexOf(this.hook); if (i >= 0) G.pr.beforeRender.splice(i, 1); if (this.o.drain) G.pr.fx.desat = 0; fpRelease('held'); this.arm?.fp.dispose(); this.g.clear(); }
}
