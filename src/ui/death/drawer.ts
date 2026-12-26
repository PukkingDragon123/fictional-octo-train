// THE DRAWER (round 44): how a unit's death is reported. A cold wall of steel drawers; one runs out on its rollers with the
// bag on it, and stops hard. A tag swings down on its string with the face, the cause and the time it lived; what was left
// with the body lies on a steel tray; the counter on the drawer's front rolls up the research points, drum by drum.
// The model is tools/blender/ui/drawer.py; the things on the tray are the real item models. It plays in the overlay scene
// (the world behind is not drawn). ./index.ts owns the order of things and the words that float beside it.
import * as THREE from 'three';
import { G } from '../../game/G';
import { fpGroup, fpClaim, fpRelease, fpCamera } from '../../fp/fp';
import { makeItemObj, type ItemObj } from '../../craft/fpKit';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../entities/portrait';
import { uiModel, uiLit, type UiModel } from '../kit/uiModel';
import { Spring, clamp, damp, ease, motion, snd } from '../kit/feel';
import { Page, inkText } from '../kit/px';
import { iconCv } from '../kit/icons';
import { sfx } from '../menus/sfx';
import type { Appearance } from '../../entities/humanRig';

/** the model is in millimetres; the whole scene stands at half its size, inside the overlay's reach */
const K = 0.001, HALF = 0.5, FOV = 34;
export interface DrawerInfo { name: string; app: Appearance; cause: string; hours: number; rp: number; left: string[] }
export class DrawerScene {
  readonly ready: Promise<void>; private g: THREE.Group; private raf = 0; private last = 0; private t = 0; private m: UiModel | null = null; private gone = false;
  private box = new THREE.Group(); private tag = new THREE.Group(); private tray = new THREE.Group(); private drums: THREE.Group[] = []; private bands: THREE.Texture[] = []; private things: { o: ItemObj; s: Spring; at: number; y: number; r: number }[] = [];
  private run = new Spring(0, 26, 0.82); private sw = new Spring(-1.5, 60, 0.22); private drop = new Spring(1, 90, 0.7); private rolled = 0; private lastN = -1; private hit = false; private jolt = new Spring(0, 300, 0.25); private rp = 0; private px = 0; private py = 0; private worldWas = true; private breath!: THREE.Points; private lamp!: THREE.SpotLight; private flick = 0; private fast = false; private spun: number[] = [];
  /** the count so far, for the words beside it */
  onCount: ((n: number) => void) | null = null; onDone: (() => void) | null = null; private told = false;
  constructor(private o: DrawerInfo) {
    this.g = fpGroup('drawer'); this.g.clear(); this.g.scale.setScalar(HALF); this.ready = uiModel('drawer').then((m) => { if (this.gone) return; this.m = m; uiLit(m, G.pr.renderer); this.build(m); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }); fpClaim('drawer', 20, { cinematic: 'none', stage: true }); this.worldWas = G.pr.scene.visible; G.pr.scene.visible = false; G.hudBody?.setHidden?.('death', true); G.pr.beforeRender.push(this.hook); window.addEventListener('pointermove', this.move);
  }
  private hook = () => { G.pr.overlayLight = 1; (G.pr as unknown as { overlayFilm?: number }).overlayFilm = 0; G.pr.overlayEnabled = true; };
  private move = (e: PointerEvent) => { this.px = e.clientX / innerWidth - 0.5; this.py = e.clientY / innerHeight - 0.5; };
  private build(m: UiModel) {
    const at = (o: THREE.Object3D, x: number, y: number, z: number, p: THREE.Object3D) => { o.position.set(x * K, y * K, z * K); p.add(o); return o; }, g = this.g; const wall = m.part('wall'), low = wall.clone(), wb = new THREE.Box3().setFromObject(wall); low.position.y -= wb.max.y - wb.min.y; g.add(wall, low); g.add(this.box); this.box.add(m.part('drawer')); const bag = m.part('bag'); at(bag, 0, -104, 0, this.box);
    // the counter: as many drums as the number needs, right to left
    const n = Math.max(3, String(Math.round(this.o.rp)).length); for (let i = 0; i < n; i++) { const d = new THREE.Group(), tex = drumFace(); d.add(m.part('drum')); this.bands.push(tex); at(new THREE.Mesh(drumGeo(), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })), 24 + (n - 1) * 11.4 - i * 22.8, -58, -7, this.box); at(d, 24 + (n - 1) * 11.4 - i * 22.8, -58, -7, this.box); this.drums.push(d); this.spun.push(0); }
    const cp = new Page(192, 64); cp.box(0, 0, 192, 64, '#f2e6c0'); for (let y = 12; y < 64; y += 17) cp.box(0, y, 192, 1, '#c8b88c'); cp.box(0, 0, 192, 2, '#b8a878'); const nm = this.o.name.split(' ')[0], nw = inkText(nm, '#2a1c10'), z2 = nw.width * 2 < 186 ? 2 : 1; cp.c.drawImage(nw, 96 - (nw.width * z2) / 2, 32 - (nw.height * z2) / 2, nw.width * z2, nw.height * z2); const ct = new THREE.CanvasTexture(cp.cv); ct.colorSpace = THREE.SRGBColorSpace; ct.magFilter = THREE.NearestFilter; ct.minFilter = THREE.LinearMipmapLinearFilter; ct.anisotropy = 8; at(new THREE.Mesh(new THREE.PlaneGeometry(132 * K, 46 * K), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.95 })), -118, -58, 7.2, this.box);
    // the tag, painted: the face, the cause, the time it lasted
    const pg = new Page(236, 132), T = new THREE.CanvasTexture(pg.cv); T.colorSpace = THREE.SRGBColorSpace; T.magFilter = THREE.NearestFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.anisotropy = 8; const paint = () => { this.paint(pg); T.needsUpdate = true; }; paint(); const po = this.mug(); if (!portraitReady(po)) portraitLater(po, paint);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(118 * K, 66 * K), new THREE.MeshStandardMaterial({ map: T, transparent: true, roughness: 0.95 })), tg = new THREE.Group(); const body = m.part('tag'); body.position.set(-58 * K, 0, 0); face.position.set(-62 * K, 0, 1.35 * K); tg.add(body, face); tg.rotation.z = 0; this.tag.add(tg); g.add(this.tag);
    at(this.tray, 118, -30, -150, this.box); this.tray.rotation.set(0.5, -0.16, 0); this.tray.add(m.part('tray')); this.lay();
    const spot = this.lamp = new THREE.SpotLight(0xfff0d0, 3.2, 0, 0.62, 0.55, 0); spot.position.set(-0.2, 1.04, 0.84); spot.target.position.set(0, -0.1, 0.1); const key = new THREE.DirectionalLight(0xffe2b4, 1.7); key.position.set(-0.5, 0.8, 0.7); const cold = new THREE.DirectionalLight(0x86b8ff, 1.25); cold.position.set(0.9, 0.25, 0.5); g.add(spot, spot.target, key, key.target, cold, cold.target, new THREE.HemisphereLight(0xdfeaff, 0x3a3a30, 0.95));
    // the cold runs out of the hole
    const N = 90, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - 0.5) * 480 * K; p[i * 3 + 1] = (-120 + Math.random() * 180) * K; p[i * 3 + 2] = Math.random() * 520 * K; } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.breath = new THREE.Points(bg, new THREE.PointsMaterial({ map: puff(), size: 0.09, transparent: true, opacity: 0, depthWrite: false, color: 0xd6e6f4 })); this.breath.frustumCulled = false; g.add(this.breath);
  }
  private mug(): PortraitOpts { return { app: this.o.app, key: 'tag' + this.o.name, frame: 'bust', light: 'flash', bg: null, ink: true, yaw: 0.0, w: 72, h: 80 }; }
  private paint(p: Page) {
    const o = this.o, I = '#2a1c10', R = '#a8261a'; p.clear(); p.box(6, 6, 80, 92, '#fffbe8'); p.box(8, 8, 76, 84, '#8fa8b0'); for (let y = 12; y < 92; y += 10) p.box(8, y, 76, 1, '#a8c0c6'); const po = this.mug(); if (portraitReady(po)) p.c.drawImage(portraitCanvas(po), 10, 12); for (let i = 0; i < 80; i += 2) p.dot(6 + i, 98, '#8a7648');
    p.text(p.cut(o.name.split(' ')[0], 108), 94, 4, I, { shade: null }); for (let x = 94; x < 204; x += 4) p.box(x, 24, 2, 1, '#8a7648'); p.para(o.cause, 94, 30, 116, R, { lead: 17, lines: 3 }); const clk = iconCv('clock', 20); if (clk) p.img(clk, 93, 84); const d = Math.floor(o.hours / 24), h = Math.floor(o.hours % 24), mi = Math.floor((o.hours % 1) * 60), s = d ? `${d}d ${h}h` : h ? `${h}h ${String(mi).padStart(2, '0')}m` : `${mi}m`; p.text(s, 116, 84, I, { shade: null });
    // a ruled foot, a bar code of its own file
    let k = 7; for (const c of o.name) k = (k * 33 + c.charCodeAt(0)) >>> 0; for (let x = 8, i = 0; x < 200; i++) { const w = 1 + ((k >> (i % 24)) & 1) + ((i * 7) % 3 === 0 ? 1 : 0); p.box(x, 108, w, 16, I); x += w + 1 + ((k >> ((i + 9) % 24)) & 1); }
  }
  /** what was left with it, set down on the tray one by one */
  private lay() { const L = this.o.left.slice(0, 7), P: [number, number][] = [[-50, -26], [0, -30], [50, -24], [-54, 24], [-8, 22], [34, 26], [62, 14]]; L.forEach((k, i) => { try { const o = makeItemObj(k), b = new THREE.Box3().setFromObject(o.outer), z = b.getSize(new THREE.Vector3()), s = (50 * K) / Math.max(z.x, z.y, z.z, 0.001), w = new THREE.Group(); o.outer.scale.multiplyScalar(s); o.outer.rotation.set(-0.5, (i * 2.4) % 6.28, 0); w.add(o.outer); w.position.set(P[i][0] * K, 0, P[i][1] * K); this.tray.add(w); const u = new THREE.Box3().setFromObject(o.outer); this.things.push({ o, s: new Spring(1, 180, 0.5), at: 1.5 + i * 0.12, y: 0, r: (i * 1.7) % 1 }); void u; } catch { /* a thing without a model stays in the bag */ } }); }
  /** straight to the end of it */
  finish() { this.fast = true; }
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame); const dt = Math.min(0.2, (now - this.last) / 1000) * (this.fast ? 2.5 : 1); this.last = now; this.t += dt; const t = this.t, m = motion(), cam = fpCamera(); if (!this.m) return;
    if (t > 0.25 && !this.run.to) { this.run.to = 1; sfx('servo', 0.5); G.audio?.ui?.('drawer', 0.7); } const r = this.run.step(dt); if (r > 0.9 && !this.hit) { this.hit = true; this.jolt.kick(9); this.sw.kick(5); this.drop.to = 0; snd('drawer', 1.2); snd('heavy'); } const j = this.jolt.step(dt);
    const out = r * 410; this.box.position.set(0, j * 1.2 * K, (out + j * 2) * K);
    // the eyes: over the open drawer, coming down to it as it runs out
    const asp = innerWidth / innerHeight, tall = asp < 0.95, c = ease(r), sway = 0.4 + 0.6 * m; cam.fov = tall ? 50 : FOV; cam.position.set((tall ? 0.0 : 0.075) + this.px * 0.03 * m + Math.sin(t * 0.4) * 0.002 * sway, 0.13 + 0.12 * c - this.py * 0.02 * m + j * 0.002, 0.46 + 0.12 * c); cam.lookAt((tall ? 0.0 : 0.075) + this.px * 0.008, -0.012 * c, 0.06 + 0.06 * c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // the tag comes down between the eyes and the bag, and swings itself still
    const D = this.drop.step(dt), s = this.sw; s.to = 0; s.step(dt); const half = Math.tan((cam.fov * Math.PI) / 360), z = tall ? 0.24 : 0.205; this.tag.position.set(half * asp * z * (tall ? 0.36 : -0.24), half * z * (tall ? 0.62 : 0.60) + D * 0.16, -z).applyMatrix4(cam.matrixWorld).divideScalar(HALF); this.tag.quaternion.copy(cam.quaternion); this.tag.rotateZ(s.v * 0.35 * m + Math.sin(t * 0.9) * 0.012 * sway); this.tag.rotateY(0.10 + s.v * 0.5 * m + this.px * 0.25 * m + Math.sin(t * 0.7) * 0.03 * sway); this.tag.rotateX(-0.04 - this.py * 0.15 * m); this.tag.scale.setScalar(0.74); this.tag.visible = this.hit;
    for (const q of this.things) { if (t > q.at && q.s.to) { q.s.to = 0; snd('pin', 0.5); } const v = q.s.step(dt), w = q.o.outer.parent!; w.visible = v < 0.995; w.position.y = (16 + Math.max(-0.05, v) * 130) * K; w.rotation.y = q.r + v * 2; }
    // the points: every drum turns when the one to its right comes round
    if (t > 1.7 && this.rp < this.o.rp) { const k = clamp((t - 1.7) / Math.min(2.4, 0.9 + this.o.rp * 0.02)); this.rp = Math.min(this.o.rp, ease(k) * this.o.rp + (k >= 1 ? 1 : 0)); } const nn = Math.floor(this.rp + 1e-6); if (nn !== this.lastN) { if (this.lastN >= 0 && nn > 0) { sfx('tick', 0.5); if (nn % 10 === 0) snd('notch', 0.8); } this.lastN = nn; this.onCount?.(nn); }
    this.drums.forEach((d, i) => { const v = Math.floor(this.lastN / 10 ** i); this.spun[i] = damp(this.spun[i], v, i ? 16 : 22, dt); d.rotation.x = -this.spun[i] * 1.5; this.bands[i].offset.y = -this.spun[i] / 10; }); if (!this.told && t > 2.0 && this.lastN >= this.o.rp) { this.told = true; snd('heavy'); this.jolt.kick(1.6); this.onDone?.(); }
    this.flick = damp(this.flick, Math.random() < 0.006 ? 1 : 0, 9, dt); this.lamp.intensity = 3.2 * (1 - this.flick * 0.5 * m);
    const q = this.breath.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { let y = q.getY(i) - dt * 0.012, zz = q.getZ(i) + dt * (0.02 + (i % 5) * 0.006); if (zz > 0.3 || y < -0.12) { zz = 0; y = (-60 + Math.random() * 130) * K; } q.setY(i, y); q.setZ(i, zz); } q.needsUpdate = true; (this.breath.material as THREE.PointsMaterial).opacity = 0.05 * clamp(r * 1.4) * (t < 3 ? 1.6 : 1);
  };
  dispose() { this.gone = true; cancelAnimationFrame(this.raf); window.removeEventListener('pointermove', this.move); const i = G.pr.beforeRender.indexOf(this.hook); if (i >= 0) G.pr.beforeRender.splice(i, 1); G.pr.scene.visible = this.worldWas; G.hudBody?.setHidden?.('death', false); this.g.scale.setScalar(1); fpRelease('drawer'); this.g.clear(); }
}
/** ten figures round a drum, cream on black with a worn edge */
function drumFace(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 40; c.height = 500; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; for (let i = 0; i < 10; i++) { const y = i * 50, n = inkText(String(i), '#1c140a', 16); x.fillStyle = '#f6ecca'; x.fillRect(0, y, 40, 50); x.fillStyle = '#c8b27c'; x.fillRect(0, y + 47, 40, 3); x.fillRect(0, y, 2, 50); x.fillRect(38, y, 2, 50); x.drawImage(n, 20 - Math.round(n.width * 1.5), y + 25 - Math.round(n.height * 1.5), n.width * 3, n.height * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; return t;
}
/** the front of a drum: nought to the eyes; its texture runs down as the number runs up */
function drumGeo(): THREE.BufferGeometry { const n = 24, R = 15.9 * K, w = 9.6 * K, p: number[] = [], uv: number[] = [], nn: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * Math.PI; for (const s of [-1, 1]) { p.push(s * w, Math.sin(a) * R, Math.cos(a) * R); nn.push(0, Math.sin(a), Math.cos(a)); uv.push(s < 0 ? 0 : 1, 0.95 + (i / n - 0.5) * 0.205); } if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; }
function puff(): THREE.Texture { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
