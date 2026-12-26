// THE SETTINGS MACHINE (round 44): one steel desk on a bench, modelled in tools/blender/ui/bench.py and driven from
// ./controls.ts. Its bank of controls turns over from page to page and the faders run themselves to where they stand; the
// deep tube beside it shows the thing being touched, doing what it does. On the bench in front of it lies the keyboard:
// every key wears the picture of what it does. Press one, then press where it should go. The mouse shows its own buttons.
// A room of the menu stage (src/ui/menus/monitor/stage.ts), so it has the menus' light, post and resolution.
import * as THREE from 'three';
import { MenuStage, type StageRoom } from '../monitor/stage';
import { uiModel, uiLit, type UiModel } from '../../kit/uiModel';
import { Spring, clamp, damp, motion, snd } from '../../kit/feel';
import { Page, inkText } from '../../kit/px';
import { iconCv, iconFrame, ICON_FRAMES } from '../../kit/icons';
import { drawType } from '../../kit/type';
import { makeTube, type Tube } from '../../bandos/tube';
import { uiSettings } from '../settings';
import { sfx } from '../sfx';
import { shopWall } from './shop';
import { Knob } from '../../kit/knob';
import { pages, type BenchPage, type Ctl, type PageId } from './controls';
import { actionName, clearKey, loose, moveTo, useOf, ACTION_ICON } from './binds';
import { keyLabel, type Action } from '../../../core/input';

const K = 0.001, TX = -148, TY = 40, TW = 142, TH = 102, BX = 90, BY = 6, BW = 262, BH = 214, FOV = 30;
/** the drawn keyboard: rows of [code, width in keys] from the back; the arrows beside it */
const ROWS: [string, number][][] = [[['Backquote', 1], ...'1234567890'.split('').map((d): [string, number] => ['Digit' + d, 1]), ['Minus', 1], ['Equal', 1], ['Backspace', 2]], [['Tab', 1.5], ...'QWERTYUIOP'.split('').map((d): [string, number] => ['Key' + d, 1]), ['BracketLeft', 1], ['BracketRight', 1], ['Backslash', 1.5]], [['CapsLock', 1.75], ...'ASDFGHJKL'.split('').map((d): [string, number] => ['Key' + d, 1]), ['Semicolon', 1], ['Quote', 1], ['Enter', 2.25]], [['ShiftLeft', 2.25], ...'ZXCVBNM'.split('').map((d): [string, number] => ['Key' + d, 1]), ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 2.75]], [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['ControlRight', 1.25]]];
const CAP: Record<string, string> = { 1: 'cap1', 1.25: 'cap1h', 1.5: 'cap1q', 1.75: 'cap1x', 2: 'cap2', 2.25: 'cap2q', 2.75: 'cap2x', 6.25: 'cap6' };
interface KeyCap { code: string; u: number; g: THREE.Group; face: THREE.Mesh; tex: THREE.CanvasTexture; pg: Page; dn: Spring; x: number; y: number }
interface Live { c: Ctl; g: THREE.Group; move: THREE.Object3D; s: Spring; x: number; y: number; w: number; h: number; hit: THREE.Mesh; lamp?: THREE.MeshBasicMaterial; push: Spring }
const lampTex = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); };

export class BenchMachine implements StageRoom {
  readonly id = 'bench'; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 8); readonly hots = []; readonly grade = { exposure: 1.0, vig: 0.4, contrast: 1.15, haze: 0, scatter: 0.12, lift: [0.98, 1, 1.02] as [number, number, number], gain: [1.04, 1, 0.94] as [number, number, number], ao: 0.6, aoRad: 0.02, bounce: 0.18 };
  readonly ready: Promise<void>; readonly pages: BenchPage[]; cur = 0; private m!: UiModel; private bank = new THREE.Group(); private live: Live[] = []; private sel: Live | null = null; private hot: Live | null = null; private plate!: THREE.Mesh; private plateT!: THREE.CanvasTexture; private plateCv = document.createElement('canvas'); private turn = new Spring(0, 190, 0.72); private turning = false; private keys: { b: Knob; hit: THREE.Mesh }[] = [];
  private tube!: Tube; private scr = new Page(213, 153); private caps: KeyCap[] = []; private capHot: KeyCap | null = null; private held: { a: Action; slot: number; from: KeyCap | null } | null = null; private mouse = new THREE.Group(); private mice: THREE.Mesh[] = []; private mouseHot = -1; private t = 0; private up = new Spring(0, 130, 0.78); private look = new Spring(0, 80, 0.86); private px = 0; private py = 0; private lx = 0; private ly = 0; private ray = new THREE.Raycaster(); private drag: { l: Live; x: number; v: number; moved: boolean } | null = null; private ppm = 2; private asp = 16 / 9; private flash = 0; private msg = ''; private msgAt = -9; private glow = lampTex(); private closing = false; private looseAt = 0;
  constructor(private stage: MenuStage, start: PageId) {
    this.pages = pages(() => this.again()); this.cur = Math.max(0, this.pages.findIndex((p) => p.id === start)); this.look.set(this.pages[this.cur].id === 'controls' ? 1 : 0); this.ready = Promise.all([uiModel('bench'), uiModel('knobs')]).then(([m, k]) => { this.m = m; if (stage.renderer) { uiLit(m, stage.renderer); uiLit(k, stage.renderer); } this.build(k); });
  }
  get page() { return this.pages[this.cur]; }
  private build(knobs: UiModel) {
    const m = this.m, sc = this.scene, at = (o: THREE.Object3D, x: number, y: number, z: number, p: THREE.Object3D = sc) => { o.position.set(x * K, y * K, z * K); p.add(o); return o; }; shopWall(sc); sc.add(m.part('desk')); at(this.bank, BX, BY, 0); this.bank.add(m.part('bank'));
    this.plateT = new THREE.CanvasTexture(this.plateCv); this.plateT.colorSpace = THREE.SRGBColorSpace; this.plateT.magFilter = THREE.NearestFilter; this.plateT.minFilter = THREE.LinearFilter; this.plateT.generateMipmaps = false; this.plate = new THREE.Mesh(new THREE.PlaneGeometry((BW - 6) * K, (BH - 6) * K), new THREE.MeshStandardMaterial({ map: this.plateT, transparent: true, roughness: 0.6 })); at(this.plate, 0, 0, 0.25, this.bank);
    this.tube = makeTube(TW * K, TH * K, this.scr.cv); this.tube.u.uOn.value = 1; at(this.tube.mesh, TX, TY, -23); const gl = new THREE.PointLight(uiSettings().theme === 'amber' ? 0xffb040 : 0x8dff9a, 0.03, 0.5, 1.8); at(gl, TX, TY, 60);
    // the pages' own objects, loose on the metal under the tube: three over the rest, middled on it
    const n = this.pages.length; this.pages.forEach((p, i) => { const row = Math.floor(i / 3), len = Math.min(3, n - row * 3), x = TX + ((i % 3) - (len - 1) / 2) * 48, y = -47 - row * 39, b = new Knob(knobs, p.icon, 31); at(b.g, x, y, 0); const hit = this.pad(46, 38); hit.position.set(x * K, y * K, 8 * K); sc.add(hit); this.keys.push({ b, hit }); });
    this.board(); const amb = new THREE.HemisphereLight(0xf4f2ff, 0x5a4c3c, 0.8), key = new THREE.SpotLight(0xffecd0, 2.5, 0, 0.72, 0.7, 0), rim = new THREE.DirectionalLight(0x9fc0ff, 0.45), fill = new THREE.DirectionalLight(0xffe6c4, 0.28); key.position.set(-0.42, 0.78, 0.72); key.target.position.set(0.02, -0.06, 0.04); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0006; key.shadow.camera.near = 0.2; key.shadow.camera.far = 2.4; rim.position.set(0.8, 0.3, 0.5); fill.position.set(0.1, 0.1, 1); sc.add(amb, key, key.target, rim, fill);
    sc.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && q.visible) { q.castShadow = !(q.material as THREE.Material).transparent; q.receiveShadow = true; } }); this.up.to = 1; this.fill(false);
  }
  private pad(w: number, h: number): THREE.Mesh { const q = new THREE.Mesh(new THREE.PlaneGeometry(w * K, h * K), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); q.renderOrder = -5; q.userData.noShadow = true; return q; }
  // ---------------------------------------------------------------- the bank
  private wOf(c: Ctl) { return c.k === 'fader' ? 118 : c.k === 'dial' ? 50 : 43; }
  /** rows as even as they go, never wider than the bank */
  private lay(cs: Ctl[]): Ctl[][] { const max = 252, W = cs.map((c) => this.wOf(c)); for (let n = Math.ceil(W.reduce((a, b) => a + b, 0) / max) || 1; n <= cs.length; n++) { let best: number[] | null = null, bw = Infinity; const cut = (i: number, left: number, at: number[], mx: number) => { if (mx >= bw) return; if (left === 1) { const w = W.slice(i).reduce((a, b) => a + b, 0), q = Math.max(mx, w); if (q <= max && q < bw) { bw = q; best = [...at, cs.length]; } return; } for (let j = i + 1, w = 0; j <= cs.length - left + 1; j++) { w += W[j - 1]; if (w > max) break; cut(j, left - 1, [...at, j], Math.max(mx, w)); } }; cut(0, n, [], 0); if (best) { let a = 0; return (best as number[]).map((b) => { const r = cs.slice(a, b); a = b; return r; }); } } return [cs]; }
  private fill(run: boolean) {
    for (const l of this.live) this.bank.remove(l.g, l.hit); this.live = []; this.sel = this.hot = null; const cs = this.page.ctls(), rows = this.lay(cs), m = this.m, RH = (BH - 18) / Math.max(1, rows.length); rows.forEach((r, j) => { const tot = r.reduce((a, c) => a + this.wOf(c), 0), gap = (BW - 8 - tot) / (r.length + 1); let x = -(BW - 8) / 2 + gap; const y = (BH - 18) / 2 - RH * (j + 0.5) + 1; for (const c of r) { const w = this.wOf(c); this.live.push(this.ctl(c, x + w / 2, y, w, Math.min(RH, 64), run)); x += w + gap; } }); this.paintPlate(); void m; this.tex();
  }
  private ctl(c: Ctl, x: number, y: number, w: number, h: number, run: boolean): Live {
    const m = this.m, g = new THREE.Group(); g.position.set(x * K, (y - 5) * K, 0); this.bank.add(g); let move: THREE.Object3D, lamp: THREE.MeshBasicMaterial | undefined; const at = (n: string, z = 0, dx = 0, dy = 0) => { const p = m.part(n); p.position.set(dx * K, dy * K, z * K); g.add(p); return p; };
    if (c.k === 'fader') { at('slot', 0.2); move = at('cap', 1); } else if (c.k === 'dial') { at('ring', 0.2); move = at('knob', 0.2); } else if (c.k === 'switch') { at('switch', 0.2); move = new THREE.Group(); move.position.z = 3 * K; move.add(m.part('bat')); g.add(move); } else { move = at('push', 0.4); at('jewel', 0.2, 0, 16); }
    if (c.k === 'switch') { at('jewel', 0.2, 16, 0); lamp = new THREE.MeshBasicMaterial({ map: this.glow, transparent: true, color: 0xffb040, blending: THREE.AdditiveBlending, depthWrite: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(15 * K, 15 * K), lamp); q.position.set(16 * K, 0, 3.4 * K); g.add(q); const b = new THREE.Mesh(new THREE.SphereGeometry(3.1 * K, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8902c, emissive: 0xffa030, emissiveIntensity: 0, roughness: 0.25 })); b.position.set(16 * K, 0, 0.8 * K); g.add(b); lamp.userData.b = b.material; }
    g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.castShadow = !(q.material as THREE.Material).transparent; q.receiveShadow = true; } }); const hit = this.pad(w, h); hit.position.set(x * K, y * K, 9 * K); this.bank.add(hit); const s = new Spring(run ? this.zero(c) : this.val(c), c.k === 'fader' ? 90 : 260, c.k === 'fader' ? 0.8 : 0.5); s.to = this.val(c); return { c, g, move, s, x, y, w, h, hit, lamp, push: new Spring(0, 600, 0.45) };
  }
  private zero(c: Ctl) { return c.k === 'fader' ? 0 : c.k === 'dial' ? 0 : 0.5; }
  /** where its moving part stands: 0..1 along the slot, the step of a dial, the side of a switch */
  private val(c: Ctl): number { return c.k === 'fader' ? clamp((c.get() - c.min) / (c.max - c.min)) : c.k === 'dial' ? Math.max(0, c.opts.findIndex(([v]) => v === c.get())) : c.k === 'switch' ? (c.get() ? 1 : 0) : 0; }
  private ang(c: Ctl, i: number) { const n = c.k === 'dial' ? c.opts.length : 1; return n < 2 ? 0 : (0.5 - i / (n - 1)) * Math.min(4.2, (n - 1) * 0.86); }
  /** names, scale marks and pictures, painted at the screen's own pixels so the words stay sharp */
  private paintPlate() {
    const k = Math.max(1.4, this.ppm), n = Math.max(1, Math.round(k / 2)), W = Math.round((BW - 6) * k), H = Math.round((BH - 6) * k), cv = this.plateCv; cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; const X = (x: number) => Math.round(W / 2 + x * k), Y = (y: number) => Math.round(H / 2 - y * k), tmp = document.createElement('canvas');
    for (const l of this.live) {
      const on = l === (this.sel ?? this.hot), dim = !!l.c.off; drawType(tmp, l.c.name, dim ? 'dim' : on ? 'gold' : 'bone', 16); const cy = l.y - 5; if (l.c.k === 'fader') { const ic = iconCv(l.c.icon, n > 1 ? 32 : 20); if (ic) c.drawImage(ic, X(l.x - 52), Y(cy + 25) - (n > 1 ? 8 : 0)); c.drawImage(tmp, X(l.x - 52) + (ic?.width ?? 0) + 4 * n, Y(cy + 24), tmp.width * n, tmp.height * n); }
      else { c.drawImage(tmp, X(l.x) - Math.round((tmp.width * n) / 2), Y(cy - (l.c.k === 'dial' ? 19.5 : 18.5)), tmp.width * n, tmp.height * n); if (l.c.k === 'dial') for (let i = 0; i < l.c.opts.length; i++) { const a = this.ang(l.c, i), sel = i === Math.round(l.s.to), r0 = 18.6, r1 = sel ? 23.4 : 21.6; c.strokeStyle = '#140d06'; c.lineWidth = 4 * n; c.beginPath(); c.moveTo(X(l.x - Math.sin(a) * r0), Y(cy + Math.cos(a) * r0)); c.lineTo(X(l.x - Math.sin(a) * r1), Y(cy + Math.cos(a) * r1)); c.stroke(); c.strokeStyle = sel ? '#ffd75e' : '#e8dcb4'; c.lineWidth = 2 * n; c.stroke(); } }
    }
    this.plateT.dispose(); this.plateT.needsUpdate = true;
  }
  private tex() { this.tube?.dirty(); }
  /** the page as it is now (a preset moved the others) */
  again() { if (!this.m) return; const id = this.sel?.c.id; this.fill(false); const l = this.live.find((q) => q.c.id === id); if (l) this.pick(l); }
  go(i: number, quiet = false) { const n = this.pages.length; i = (i + n) % n; if (this.pages[i].run) i = (i + (i > this.cur ? 1 : -1) + n) % n; if (i === this.cur || !this.m) return; const d = i > this.cur ? 1 : -1; this.cur = i; this.drop(); this.look.to = this.page.id === 'controls' ? 1 : 0; this.turning = true; this.turn.set(0); this.turn.to = d; if (!quiet) { snd('switch'); snd('turn', 1.2); } this.keys[i]?.b.press(); if (this.page.id === 'controls') this.paintCaps(); this.onPage?.(this.page); }
  onPage: ((p: BenchPage) => void) | null = null;
  // ---------------------------------------------------------------- touching things
  private pick(l: Live | null) { if (this.sel === l) return; this.sel = l; this.paintPlate(); }
  /** the next control in reading order */
  step(d: number) { if (this.page.id === 'controls') return; const i = this.sel ? this.live.indexOf(this.sel) : d > 0 ? -1 : 0, n = this.live.length; if (!n) return; this.pick(this.live[(i + d + n) % n]); snd('hover'); }
  /** turn, push or flick what is picked */
  nudge(d: number) { const l = this.sel ?? this.live[0]; if (!l) return; this.pick(l); const c = l.c; if (c.off) { snd('no'); return; } if (c.k === 'fader') this.put(l, clamp(+(c.get() + d * c.step).toFixed(4), c.min, c.max)); else if (c.k === 'dial') this.dial(l, d, false); else if (c.k === 'switch') { if (c.get() !== d > 0) this.flick(l); } }
  use(l = this.sel) { if (!l) return; const c = l.c; if (c.off) { snd('no'); return; } if (c.k === 'dial') this.dial(l, 1, true); else if (c.k === 'switch') this.flick(l); else if (c.k === 'push') { l.push.kick(30); snd('press', 1.3); void Promise.resolve(c.run()); } }
  private put(l: Live, v: number) { const c = l.c; if (c.k !== 'fader') return; v = Math.round(v / c.step) * c.step; v = clamp(+v.toFixed(4), c.min, c.max); if (Math.abs(v - c.get()) < c.step * 0.4) return; c.set(v); l.s.to = this.val(c); snd('notch', 0.6); }
  private dial(l: Live, d: number, wrap: boolean) { const c = l.c; if (c.k !== 'dial') return; const n = c.opts.length, i = this.val(c); let j = i + d; if (wrap) j = (j + n) % n; if (j < 0 || j >= n) { l.push.kick(8); return; } c.set(c.opts[j][0]); if (l.c === c) { l.s.to = j; this.paintPlate(); } snd('notch', 1.4); snd('click', 0.6); }
  private flick(l: Live) { const c = l.c; if (c.k !== 'switch') return; c.set(!c.get()); l.s.to = l.s.to ? 0 : 1; setTimeout(() => { l.s.to = this.val(c); }, 260); snd('switch', 1.3); }
  private at(x: number, y: number): THREE.Raycaster | null { const r = this.stage.rayAt(x, y); if (!r) return null; this.ray.ray.copy(r); return this.ray; }
  private under(x: number, y: number): Live | number | KeyCap | null {
    const r = this.at(x, y); if (!r) return null; for (const [i, k] of this.keys.entries()) if (r.intersectObject(k.hit, false).length) return i; if (this.look.v < 0.5) { let b: Live | null = null; for (const l of this.live) if (r.intersectObject(l.hit, false).length) b = l; return b; }
    let best: KeyCap | null = null, d = 1e9; for (const k of this.caps) { const h = r.intersectObject(k.g, true)[0]; if (h && h.distance < d) { d = h.distance; best = k; } } this.mouseHot = -1; if (!best) this.mice.forEach((q, i) => { if (r.intersectObject(q, false).length) this.mouseHot = i; }); return best;
  }
  move(x: number, y: number) {
    this.px = x / innerWidth - 0.5; this.py = y / innerHeight - 0.5; const d = this.drag; if (d) { const dx = x - d.x; if (Math.abs(dx) > 4) d.moved = true; const c = d.l.c; if (c.k === 'fader') this.put(d.l, d.v + (dx / (94 * this.ppm)) * (c.max - c.min)); else if (c.k === 'dial' && Math.abs(dx) > 26) { this.dial(d.l, dx > 0 ? 1 : -1, false); d.x = x; d.moved = true; } return true; }
    const u = this.under(x, y); this.keyHot = typeof u === 'number' ? u : -1; const l = u && typeof u === 'object' && 'c' in u ? u : null; if (l !== this.hot) { this.hot = l; if (l) { this.pick(l); snd('hover'); } } const k = u && typeof u === 'object' && 'code' in u ? u : null; if (k !== this.capHot) { this.capHot = k; if (k) snd('hover', 0.7); } return u !== null || this.mouseHot >= 0;
  }
  private keyHot = -1;
  down(x: number, y: number): boolean {
    const u = this.under(x, y); if (typeof u === 'number') { this.keys[u].b.press(); const run = this.pages[u].run; if (run) { snd('switch'); run(); } else this.go(u); return true; } if (!u) return this.mouseHot >= 0; if ('code' in u) { this.pressCap(u); return true; } const c = u.c; this.pick(u); u.push.kick(10); if (c.off) { snd('no'); return true; }
    if (c.k === 'fader') { const r = this.at(x, y)!, h = r.intersectObject(u.hit, false)[0], p = this.bank.worldToLocal(h.point.clone()), v = clamp((p.x / K - u.x) / 94 + 0.5); if (Math.abs(v - u.s.v) > 0.09) this.put(u, c.min + v * (c.max - c.min)); this.drag = { l: u, x, v: c.get(), moved: false }; } else this.drag = { l: u, x, v: 0, moved: false }; return true;
  }
  release() { const d = this.drag; this.drag = null; if (d && !d.moved && d.l.c.k !== 'fader') this.use(d.l); }
  wheel(d: number) { if (this.look.to > 0.5) { return; } if (this.hot ?? this.sel) { this.sel = this.hot ?? this.sel; this.nudge(d); } }
  // ---------------------------------------------------------------- the keyboard
  private board() {
    const m = this.m, B = new THREE.Group(), K0 = m.part('keyboard'), flat = (o: THREE.Object3D) => { const g = new THREE.Group(); g.rotation.x = -Math.PI / 2; g.add(o); return g; }; B.add(flat(K0)); B.position.set(-0.052, -0.157 + 0.017, 0.205); B.rotation.x = 0.07; this.scene.add(B); const key = (code: string, u: number, x: number, y: number) => { const g = new THREE.Group(); g.add(flat(m.part(CAP[u] ?? 'cap1'))); g.position.set(x * K, -9 * K, -y * K); const w = u * 19 - 7.6, pg = new Page(Math.round(w * 3.4), 41), tex = new THREE.CanvasTexture(pg.cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 8; const f = new THREE.Mesh(new THREE.PlaneGeometry(w * K, 12.1 * K), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })); f.rotation.x = -Math.PI / 2 + 0.075; f.position.set(0, 8.15 * K, -1.0 * K); g.add(f); B.add(g); this.caps.push({ code, u, g, face: f, tex, pg, dn: new Spring(0, 700, 0.5), x, y }); };
    ROWS.forEach((r, j) => { let x = -31 - 142.5; const y = 35.3 - j * 19 - (j ? 6.65 : 0); for (const [c, u] of r) { key(c, u, x + (u * 19) / 2, y); x += u * 19; } }); key('ArrowUp', 1, 153, -28.3); key('ArrowLeft', 1, 134, -47.3); key('ArrowDown', 1, 153, -47.3); key('ArrowRight', 1, 172, -47.3); this.paintCaps();
    const M = this.mouse; M.add(flat(m.part('mouse'))); const wh = m.part('wheel'); const wg = new THREE.Group(); wg.add(wh); wg.position.set(0, 16.5 * K, -28 * K); M.add(wg); M.position.set(0.215, -0.157 + 0.016, 0.205); M.rotation.y = -0.12; this.scene.add(M); for (const [w, h, x, z, y] of [[22, 44, -13, -28, 16], [22, 44, 13, -28, 16], [7, 20, 0, -28, 25]]) { const q = this.pad(w, h); q.rotation.x = -Math.PI / 2; q.position.set(x * K, y * K, z * K); M.add(q); this.mice.push(q); }
  }
  /** what each key wears: its letter, and the picture of what it does (gold: it can move) */
  private paintCaps() { for (const k of this.caps) { const p = k.pg, u = useOf(k.code), held = this.held && u?.a === this.held.a && u.slot === this.held.slot; p.clear(); if (held) p.box(0, 0, p.w, p.h, 'rgba(255,190,60,0.55)'); const s = k.code === 'Backspace' ? '<' : k.code.startsWith('Meta') || k.code === 'ContextMenu' ? '' : keyLabel(k.code), ar = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[k.code]; if (ar !== undefined) { const c = '#2a1c10', x = 8, y = 9; for (let i = 0; i < 5; i++) for (let j = -i; j <= i; j++) { const [a, b] = ar === 0 ? [j, i - 2] : ar === 2 ? [j, 2 - i] : ar === 1 ? [2 - i, j] : [i - 2, j]; p.dot(x + a, y + b, c); } } else { const q = inkText(s, u && !u.own ? '#2a1c10' : '#7a6a4c'), z = q.width * 2 <= p.w - 2 ? 2 : 1; p.c.drawImage(q, 1, -3, q.width * z, q.height * z); } const ic = u ? iconCv(u.icon, 20) : null; if (ic) { p.c.globalAlpha = u!.own ? 0.6 : 1; p.img(ic, p.w - ic.width - 1, p.h - ic.height - 1); p.c.globalAlpha = 1; } if (u && !u.own) p.box(3, p.h - 5, Math.max(6, p.w - 34), 3, '#d8901c'); k.tex.needsUpdate = true; } }
  private say(s: string) { this.msg = s; this.msgAt = this.t; }
  private pressCap(k: KeyCap) { k.dn.kick(60); snd('press'); if (this.held) { this.land(k.code); return; } const u = useOf(k.code), free = loose(); if (u?.a) { this.held = { a: u.a, slot: u.slot, from: k }; this.paintCaps(); sfx('servo', 0.25); this.onHold?.(true); } else if (!u && free.length) { const a = free[this.looseAt++ % free.length]; this.held = { a, slot: 0, from: null }; this.land(k.code); } else if (u) snd('no', 0.6); }
  /** the held action goes here (a drawn key was pressed, or a real one) */
  land(code: string) { const h = this.held; if (!h) return; this.held = null; this.onHold?.(false); if (code === 'Escape') { snd('back'); this.paintCaps(); return; } if (code === 'Backspace') { clearKey(h.a, h.slot); snd('back'); this.paintCaps(); return; } if (moveTo(h.a, h.slot, code)) { snd('ok', 0.8); snd('pin'); this.flash = 1; } else { snd('no'); this.say(useOf(code)?.name ?? keyLabel(code)); } this.paintCaps(); this.caps.find((k) => k.code === code)?.dn.kick(50); }
  onHold: ((on: boolean) => void) | null = null;
  drop(): boolean { if (!this.held) return false; this.held = null; this.onHold?.(false); this.paintCaps(); snd('back'); return true; }
  /** a real key pressed while nothing is held: the drawn one goes down with it */
  echo(code: string) { const k = this.caps.find((q) => q.code === code); if (k) { k.dn.kick(50); this.capHot = k; } }
  resetDone() { this.paintCaps(); this.flash = 1; for (const k of this.caps) k.dn.kick(20 + Math.random() * 40); }
  /** the words over the keyboard: what is under the finger, or held */
  get word(): { s: string; icon: string; held: boolean } | null { if (this.page.id !== 'controls') return null; if (this.t - this.msgAt < 1.6) return { s: this.msg, icon: 'back', held: false }; const h = this.held; if (h) return { s: actionName(h.a), icon: ACTION_ICON[h.a] ?? 'gear', held: true }; if (this.mouseHot >= 0) return [{ s: 'Use, strike (hold)', icon: 'hammer', held: false }, { s: 'Everything it offers', icon: 'clipboard', held: false }, { s: 'Zoom, orbit (hold)', icon: 'lens', held: false }][this.mouseHot]; const u = this.capHot ? useOf(this.capHot.code) : null; return u ? { s: u.name, icon: u.icon, held: false } : null; }
  // ---------------------------------------------------------------- every frame
  frame(aspect: number) { this.asp = aspect; }
  update(dt: number) {
    if (!this.m) return; this.t += dt; const t = this.t, mo = motion(), u = this.up.step(dt), v = clamp(this.look.step(dt), -0.1, 1.1); this.lx = damp(this.lx, this.px, 5, dt); this.ly = damp(this.ly, this.py, 5, dt);
    // the desk filling the picture, or over the keys: whatever the window's shape, the whole of either is in it
    const half = Math.tan((FOV * Math.PI) / 360), d0 = Math.max(330 / 2, 500 / 2 / this.asp) / half, d1 = Math.max(262 / 2, 520 / 2 / this.asp) / half, a = v * 0.98, cy = -2 * (1 - v) - 118 * v, cz = 190 * v, d = d0 + (d1 - d0) * v, back = (1 - u) * 60; this.cam.position.set((this.lx * 34 * mo + (1 - v) * 0 + v * 6) * K, (cy + Math.sin(a) * d - this.ly * 22 * mo + back * 0.6) * K, (cz + Math.cos(a) * d + back) * K); this.cam.lookAt((this.lx * 6 * mo + v * 6) * K, cy * K, cz * K); this.cam.aspect = this.asp; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(true);
    const pp = this.stage.canvas.clientHeight / (2 * half * d0); if (Math.abs(pp - this.ppm) > 0.02) { this.ppm = pp; this.paintPlate(); }
    // the bank goes edge on, the other page comes round with it
    if (this.turning) { const q = this.turn.step(dt * 1.5), f = Math.abs(q); this.bank.rotation.y = f < 0.5 ? q * Math.PI : (q - Math.sign(q)) * Math.PI; if (f >= 0.5 && this.bankOf !== this.cur) { this.bankOf = this.cur; this.fill(true); } if (this.turn.still) { this.turning = false; this.bank.rotation.y = 0; } } else if (this.bankOf < 0) this.bankOf = this.cur;
    this.keys.forEach((k, i) => k.b.step(dt, i === this.cur, this.keyHot === i));
    for (const l of this.live) { const s = l.s.step(dt), p = l.push.step(dt), lit = l === (this.sel ?? this.hot) ? 1 : 0; if (l.c.k === 'fader') l.move.position.x = (s - 0.5) * 94 * K; else if (l.c.k === 'dial') { l.move.rotation.z = this.ang(l.c, s) + p * 0.02; } else if (l.c.k === 'switch') { l.move.rotation.x = (0.5 - s) * 0.95; if (l.lamp) { l.lamp.opacity = clamp(s) * (0.9 + 0.1 * Math.sin(t * 7)); (l.lamp.userData.b as THREE.MeshStandardMaterial).emissiveIntensity = clamp(s) * 1.6; } } else l.move.position.z = (0.4 + p * 0.2) * K; l.g.position.z = damp(l.g.position.z, lit * 1.6 * K, 18, dt); }
    this.flash = damp(this.flash, 0, 5, dt); for (const k of this.caps) { const held = this.held?.from === k ? 1 : 0, hot = this.capHot === k ? 1 : 0; k.dn.to = held; const q = k.dn.step(dt); k.g.position.y = (-9 - clamp(q, -0.4, 1.3) * 3.4 + hot * (1 - held) * 0.5) * K; } this.mice.forEach((_q, i) => void i);
    this.draw(dt); const tu = this.tube.u; tu.uT.value = t; tu.uWarm.value = 1; tu.uStatic.value = damp(tu.uStatic.value as number, this.turning ? 0.5 : 0.015, 10, dt);
  }
  private bankOf = -1; private hist: number[] = [];
  /** the tube: the page while nothing is touched; the thing itself, showing what it does, while something is */
  private draw(dt: number) {
    const p = this.scr, am = uiSettings().theme === 'amber', A = am ? '#ffb648' : '#8dff9a', D = am ? '#7a4c14' : '#2c7a44', W = '#fff6d8', t = this.t, l = this.sel, mo = motion(); p.clear(am ? '#120a02' : '#04120a'); for (let x = 0; x < p.w; x += 12) p.box(x, 0, 1, p.h, am ? '#20140a' : '#0a2416'); for (let y = 6; y < p.h; y += 12) p.box(0, y, p.w, 1, am ? '#20140a' : '#0a2416');
    const pg = this.page, ctl = pg.id === 'controls', w = this.word; const big = (kind: string, x: number, y: number, k = 1) => { p.c.save(); p.c.translate(Math.round(x), Math.round(y)); p.c.scale(k, k); iconFrame(p.c, kind, 72, -38, -38, Math.round(Math.sin(t * 1.4) * 2.3 + ICON_FRAMES) % ICON_FRAMES); p.c.restore(); };
    if (!l || ctl) {
      const ic = ctl ? w?.icon ?? 'keycap' : pg.icon; big(ic, 106, 62); p.text(ctl ? w?.s ?? 'Controls' : pg.name, 106, 112, W, { align: 'c', max: 196 }); const f = pg.facts?.(); if (f?.length) { p.box(0, 0, p.w, p.h, am ? '#120a02' : '#04120a'); f.slice(0, 8).forEach(([a, b], i) => { p.text(a, 10, 6 + i * 17, A, { max: 150 }); p.text(b, 202, 6 + i * 17, W, { align: 'r' }); }); }
    } else {
      const c = l.c, fx = c.fx ?? '', v = c.k === 'dial' ? l.s.to / Math.max(1, c.opts.length - 1) : c.k === 'push' ? 0 : l.s.to; let x = 52, y = 60; if (fx === 'shake') { x += Math.sin(t * 47) * v * 7 * mo; y += Math.sin(t * 61) * v * 6 * mo; } else if (fx === 'swing') { x += Math.sin(t * 3) * v * 11 * mo; y += Math.abs(Math.cos(t * 3)) * v * 6 * mo; }
      if (fx === 'smear' && v > 0) for (let i = 5; i > 0; i--) { p.c.globalAlpha = 0.16 * v; big(c.icon, x - i * 7 * v * Math.sin(t * 2.4) * (0.4 + mo), y); p.c.globalAlpha = 1; } big(c.icon, x, y);
      if (fx === 'pixels') { const q = Math.max(1, Math.round(c.id === 'pixelHeight' ? (1 - v) * 6 + 1 : c.id === 'rscale' ? (1 - v) * 5 + 1 : v * 7 + 1)); if (q > 1) { const s = 76, m = Math.ceil(s / q), k = this.small; k.width = k.height = m; const o = k.getContext('2d')!; o.imageSmoothingEnabled = false; o.drawImage(p.cv, x - 38, y - 38, s, s, 0, 0, m, m); p.c.drawImage(k, 0, 0, m, m, x - 38, y - 38, m * q, m * q); } } else if (fx === 'grain') for (let i = 0; i < 420 * v; i++) p.dot(x - 38 + Math.random() * 76, y - 38 + Math.random() * 76, Math.random() < 0.5 ? '#fff6d8' : '#000000'); else if (fx === 'flash' && l.s.to < 0.5 && Math.sin(t * 9) > 0.86 && mo > 0.2) p.box(6, 14, 92, 92, 'rgba(255,250,220,0.6)'); else if (fx === 'blood') for (let i = 0; i < v * 26; i++) { const a = i * 2.4, r = 14 + ((i * 13) % 34); p.disc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 1 + (i % 3), '#c22018'); }
      const s = c.k === 'fader' ? c.say(c.min + l.s.to * (c.max - c.min)) : c.k === 'dial' ? c.opts[l.s.to]?.[1] ?? '' : c.k === 'switch' ? (l.s.to ? 'On' : 'Off') : ''; drawType(this.small2, s, c.k === 'switch' && !l.s.to ? 'red' : am ? 'gold' : 'green'); const z = this.small2.width * 2 <= 112 ? 2 : 1; p.img(this.small2, 154 - (this.small2.width * z) / 2, 40, z); p.text(c.name, 106, 126, W, { align: 'c', max: 200 });
      if (c.k === 'fader') { const n = 24; for (let i = 0; i < n; i++) p.box(12 + i * 8, 112, 6, 10, i / n < l.s.v ? A : D); } else if (c.k === 'dial') c.opts.forEach((_o, i) => p.box(12 + (i * 190) / c.opts.length, 114, 186 / c.opts.length - 3, i === l.s.to ? 8 : 3, i === l.s.to ? A : D)); if (fx === 'level') { this.hist.push(l.s.v * (0.35 + 0.65 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)))); if (this.hist.length > 104) this.hist.shift(); this.hist.forEach((h, i) => p.box(104 + i, 96 - h * 18, 1, h * 18, D)); }
    }
    void dt; this.tube.dirty();
  }
  private small = document.createElement('canvas'); private small2 = document.createElement('canvas');
  dispose() { this.closing = true; void this.closing; this.tube?.dispose(); this.plateT?.dispose(); for (const k of this.caps) k.tex.dispose(); for (const k of this.keys) k.b.dispose(); }
}
