// THE ROLL (round 44): the credits and licences, printed on a paper roll in a hand reader on the bench (modelled in
// tools/blender/ui/roll.py). It winds itself slowly; the wheel, a drag on the paper, the crank or the arrows pull it along.
//   openRoll({ onClose })
import * as THREE from 'three';
import { MenuStage, type StageRoom } from '../monitor/stage';
import { uiModel, uiLit, type UiModel } from '../../kit/uiModel';
import { Choices } from '../../kit/choices';
import { Spring, clamp, damp, motion, snd } from '../../kit/feel';
import { Page } from '../../kit/px';
import { iconCv, warmIcons } from '../../kit/icons';
import { shopWall } from '../bench/shop';
import { creditLines } from '../credits';
import './roll.css';

const K = 0.001, FOV = 30, PW = 232, MM = 214 / PW, R = 15, MID = PW / 2;
/** the whole strip, printed once */
function print(): Page {
  const L = creditLines(), probe = new Page(4, 4), INK = '#22180e', RED = '#a8331f', SOFT = '#5a4628'; let y = 90; const jobs: ((p: Page) => void)[] = [];
  const put = (h: number, f: (p: Page, y: number) => void) => { const at = y; jobs.push((p) => f(p, at)); y += h; };
  for (const l of L) {
    if ('head' in l) { y += 26; put(74, (p, q) => { p.line(20, q + 24, MID - 34, q + 24, SOFT); p.line(MID + 34, q + 24, PW - 20, q + 24, SOFT); p.img(iconCv(l.icon, 48), MID - 26, q); p.text(l.head, MID, q + 50, RED, { align: 'c' }); }); y += 8; }
    else if ('name' in l) { put(17, (p, q) => p.text(l.name, MID, q, INK, { align: 'c', max: 206 })); if (l.of) { const w = probe.para(l.of, 0, 0, 196, null); put(w.length * 14 + 9, (p, q) => w.forEach((s, i) => p.text(s, MID, q + i * 14, SOFT, { align: 'c' }))); } }
    else { const w = probe.para(l.say, 0, 0, 196, null); put(w.length * 15 + 12, (p, q) => w.forEach((s, i) => p.text(s, MID, q + i * 15, INK, { align: 'c' }))); }
  }
  const p = new Page(PW, y + 150), H = p.h; p.clear('#ecdfbd'); for (let i = 0; i < H * 5; i++) { const n = (i * 2654435761) >>> 0; p.dot(n % PW, (n >>> 9) % H, n & 1 ? '#e2d3ab' : '#f5ebcf'); } for (let i = 0; i < H; i += 3) { p.dot(0, i, '#cbb98c'); p.dot(PW - 1, i + 1, '#cbb98c'); } for (let i = 6; i < H; i += 16) for (const x of [5, PW - 10]) { p.box(x, i, 5, 6, '#3a2a18'); p.box(x, i + 5, 5, 1, '#fff6dc'); }
  for (let i = 0; i < H; i += 190) p.box(0, i, PW, 1, '#dccca0'); for (const f of jobs) f(p); return p;
}

class RollRoom implements StageRoom {
  readonly id = 'roll'; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 8); readonly hots = []; readonly grade = { exposure: 1.0, vig: 0.4, contrast: 1.12, haze: 0, scatter: 0.12, lift: [0.98, 1, 1.02] as [number, number, number], gain: [1.04, 1, 0.94] as [number, number, number], ao: 0.6, aoRad: 0.02, bounce: 0.18 };
  readonly ready: Promise<void>; at = 0; private v = 0; private hold = 0; private H = 1; private tex!: THREE.Texture; private rollers: THREE.Group[] = []; private crank = new THREE.Group(); private up = new Spring(0, 120, 0.8); private asp = 16 / 9; private px = 0; private py = 0; private lx = 0; private ly = 0; private click = 0;
  constructor(stage: MenuStage) { this.ready = Promise.all([uiModel('roll'), document.fonts?.load('16px Alagard') ?? null, warmIcons()]).then(([m]) => { if (stage.renderer) uiLit(m, stage.renderer); this.build(m); }); }
  private build(m: UiModel) {
    const sc = this.scene, at = (o: THREE.Object3D, x: number, y: number, z: number, p: THREE.Object3D = sc) => { o.position.set(x * K, y * K, z * K); p.add(o); return o; }, Y = -14; shopWall(sc); at(m.part('case'), 0, Y, 0);
    for (const y of [84, -84]) { const g = new THREE.Group(); g.add(m.part('roller')); at(g, 0, Y + y, -34); this.rollers.push(g); } const c = new THREE.Group(); c.rotation.y = Math.PI / 2; at(c, 169, Y, -34); this.crank.add(m.part('crank')); this.crank.scale.setScalar(0.85); c.add(this.crank);
    // the paper: round the top roller, down the window, round the foot one
    const pg = print(); this.H = pg.h; const t = (this.tex = new THREE.CanvasTexture(pg.cv)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = 4;
    const pts: [number, number, number][] = [], q = Math.PI / 2, N = 10; for (let i = 0; i <= N; i++) { const a = q + 0.5 - ((q + 0.5) * i) / N; pts.push([84 + Math.sin(a) * R, -34 + Math.cos(a) * R, 0]); } for (let i = 0; i <= N; i++) { const a = -((q + 0.5) * i) / N; pts.push([-84 + Math.sin(a) * R, -34 + Math.cos(a) * R, 0]); } for (let i = 1; i < pts.length; i++) pts[i][2] = pts[i - 1][2] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const len = pts[pts.length - 1][2], pos: number[] = [], uv: number[] = [], ix: number[] = []; pts.forEach(([y, z, d], i) => { for (const x of [-107, 107]) { pos.push(x * K, (Y + y) * K, z * K); uv.push(x < 0 ? 0 : 1, 1 - d / len); } if (i) { const b = i * 2; ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } }); this.span = len / MM; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    t.repeat.y = this.span / this.H; const mt = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide }); sc.add(new THREE.Mesh(g, mt)); const lamp = new THREE.SpotLight(0xfff0c8, 0.09, 0.6, 0.9, 0.7, 1.4); at(lamp, 0, Y + 118, 46); at(lamp.target, 0, Y - 40, -20);
    const amb = new THREE.HemisphereLight(0xf4f2ff, 0x5a4c3c, 0.85), key = new THREE.SpotLight(0xffecd0, 2.4, 0, 0.72, 0.7, 0), rim = new THREE.DirectionalLight(0x9fc0ff, 0.45), fill = new THREE.DirectionalLight(0xffe6c4, 0.34); key.position.set(-0.42, 0.7, 0.86); key.target.position.set(0.02, -0.04, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0006; key.shadow.camera.near = 0.2; key.shadow.camera.far = 2.4; rim.position.set(0.8, 0.3, 0.5); fill.position.set(0.1, 0.1, 1); sc.add(amb, key, key.target, rim, fill);
    sc.traverse((o) => { const w = o as THREE.Mesh; if (w.isMesh) { w.castShadow = true; w.receiveShadow = true; } }); this.up.to = 1;
  }
  private span = 1;
  /** pull the paper by so many of its own pixels */
  pull(d: number, throwIt = 0) { this.hold = 1.6; this.at = clamp(this.at + d, 0, this.H - this.span); this.v = throwIt; }
  push(v: number) { this.hold = 1.6; this.v += v; }
  move(x: number, y: number) { this.px = x / innerWidth - 0.5; this.py = y / innerHeight - 0.5; }
  frame(a: number) { this.asp = a; }
  /** its own pixels to one of the screen */
  get grip() { return 360 / innerHeight * 1.05; }
  update(dt: number) {
    if (!this.tex) return; const mo = motion(), u = this.up.step(dt); this.hold = Math.max(0, this.hold - dt); this.v = damp(this.v, this.hold > 0 ? 0 : 26, this.hold > 0 ? 3.2 : 1.4, dt); const end = this.H - this.span, was = this.at; this.at = clamp(this.at + this.v * dt, 0, end); if (this.at >= end - 0.5 && this.hold <= 0) this.v = 0; const d = this.at - was;
    this.click += Math.abs(d); if (this.click > 60) { this.click = 0; if (this.hold > 0) snd('notch', 0.5); } this.tex.offset.y = 1 - (this.at + this.span) / this.H; const a = (this.at * MM) / R; for (const r of this.rollers) r.rotation.x = -a; this.crank.rotation.z = a * 0.6;
    this.lx = damp(this.lx, this.px, 4, dt); this.ly = damp(this.ly, this.py, 4, dt); const half = Math.tan((FOV * Math.PI) / 360), dd = Math.max(332 / 2, 400 / 2 / this.asp) / half; this.cam.aspect = this.asp; this.cam.position.set(this.lx * 80 * mo * K, (0 - this.ly * 50 * mo + (1 - u) * 30) * K, (dd + (1 - u) * 80) * K); this.cam.lookAt(0, -10 * K, 0); this.cam.updateProjectionMatrix();
  }
  dispose() { this.tex?.dispose(); }
}

export function openRoll(o: { onClose?(): void } = {}) {
  const el = document.createElement('div'); el.className = 'roll uiscene'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Credits'); const host = document.createElement('div'); host.className = 'bench-st'; el.append(host); document.body.append(el); const st = new MenuStage(host), rm = new RollRoom(st); st.add(rm); let menu: Choices | null = null, gone = false;
  const close = () => { if (gone) return; gone = true; window.removeEventListener('keydown', key, true); menu?.dispose(); snd('back'); el.classList.remove('on'); setTimeout(() => { rm.dispose(); st.dispose(); el.remove(); }, 200); o.onClose?.(); };
  const key = (e: KeyboardEvent) => { const d = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : e.key === 'PageDown' ? 4 : e.key === 'PageUp' ? -4 : 0; if (!d || gone) return; e.preventDefault(); e.stopImmediatePropagation(); rm.push(d * 170); }; window.addEventListener('keydown', key, true);
  let y = 0, down = false, vy = 0, last = 0; const cv = st.canvas; cv.style.touchAction = 'none'; cv.style.cursor = 'grab'; cv.addEventListener('pointerdown', (e) => { down = true; y = e.clientY; vy = 0; last = performance.now(); cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId); snd('paper'); });
  cv.addEventListener('pointermove', (e) => { rm.move(e.clientX, e.clientY); if (!down) return; const d = (y - e.clientY) * rm.grip, n = performance.now(); vy = vy * 0.6 + (d / Math.max(8, n - last)) * 1000 * 0.4; y = e.clientY; last = n; rm.pull(d); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { if (!down) return; down = false; cv.style.cursor = 'grab'; rm.pull(0, vy); }); cv.addEventListener('wheel', (e) => { e.preventDefault(); rm.push(clamp(e.deltaY, -160, 160) * 1.6); }, { passive: false });
  void rm.ready.then(() => { if (gone) return; st.show('roll'); menu = new Choices([{ id: 'back', name: 'Back', icon: 'back', run: close, sound: 'back' }], { scale: 2, icon: 32, onBack: close }); el.append(menu.el); void el.offsetWidth; el.classList.add('on'); snd('paper'); }).catch((e) => { console.warn('roll', e); close(); });
  return { close, room: rm };
}
