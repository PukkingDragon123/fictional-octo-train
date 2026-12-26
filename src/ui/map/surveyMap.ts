// THE FIELD PROJECTOR (round 45; round 44's paper board and round 19's plotter before it): M, and the unit holds up an old
// portable screen that throws the level up over its glass in light: walls, floors and doors as they become known (./holo.ts),
// and standing in it what matters: the unit's own arrow, its fallen bodies by their faces, the bases, the ways out, the
// tracked job, the pins it put in, each with how far it is (./plot.ts). The device is a Blender model (tools/blender/ui/map.py).
//   drag the picture about, turn and tilt it with the other button, wheel or the knob to come closer; it glides and settles
//   press the glass to put a pin in or take it out. The keys in the rail: back to the unit, the levels it has walked, the
//   walls up or laid flat. Keys: arrows, + and -, Q and E, Enter for a pin, C the unit, F flat, 1 to 5 the levels
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { zoneSpec } from '../../world/worldGraph';
import type { Zone } from '../../world/zone';
import type { Outfit } from '../../entities/humanRig';
import { fpGroup, fpClaim, fpRelease, fpCamera, fpBlend } from '../../fp/fp';
import { eyeActive } from '../../fp/eye';
import { makeArm, poseArm, type Arm } from '../../craft/fpKit';
import { LightUnit, HUE, markMat, numMat, overAll, type MarkU } from './marker';
import { uiModel, type UiModel } from '../kit/uiModel';
import { DeviceKey, keyModel, pool } from '../kit/deviceKey';
import { Spring, clamp, damp, motion, snd } from '../kit/feel';
import { Page, inkText } from '../kit/px';
import { Holo, holoU } from './holo';
import { phosphorAmber } from '../kit/phosphor';
import { thread } from '../../game/fn/survey';
import { plotMarks, seenBox, surveyStep, togglePin, zoneNow, type Mark } from './plot';

const K = 0.001, FOV = 30, WIN = { x: 0, y: 14, w: 250, h: 154 }, FLOOR = -8, RAIL = -88, LEV = [-44, -22, 0, 22, 44], HOME = -96, FLAT = 96, KNOB: [number, number] = [133, RAIL], PX = 0.5;
interface Stand { g: THREE.Group; face: THREE.Group; ring: THREE.Mesh | null; up: Spring; kind: string; label: THREE.Mesh | null; txt: string; seen: number; mark: Mark; /** what stands there */ obj: THREE.Group; mat: THREE.ShaderMaterial; unit: LightUnit | null }
type Hit = { k: 'level'; i: number } | { k: 'home' } | { k: 'flat' } | { k: 'knob' } | { k: 'mark'; m: Mark } | { k: 'sheet'; x: number; y: number } | null;
const texOf = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
/** light in the air: it adds to what is behind it */
const glow = (color: number, opacity = 1, map: THREE.Texture | null = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const CYAN = 0x8fe4ff;

export class SurveyMap {
  open = false;
  private el = document.createElement('div'); private g3: THREE.Group | null = null; private m: UiModel | null = null; private km: UiModel | null = null; private hm: UiModel | null = null; private mu: MarkU = { uT: { value: 0 }, uUp: { value: new THREE.Matrix4() } }; private board = new THREE.Group(); private sheet = new THREE.Group(); private holo: Holo | null = null; private U = holoU(); private knob = new THREE.Group(); private keys: DeviceKey[] = []; private homeK!: DeviceKey; private flatK!: DeviceKey; private levels: Zone[] = []; private beams: THREE.Mesh[] = []; private spill!: THREE.Mesh; private aim!: THREE.Mesh; private lit = new THREE.PointLight(CYAN, 0, 0.7, 1.5); private eye = new THREE.Quaternion();
  private stands = new Map<string, Stand>(); private armL!: Arm; private armR!: Arm; private dashes: THREE.Mesh[] = []; private made: Promise<void> | null = null;
  private up = new Spring(0, 130, 0.7); private zoom = new Spring(6, 190, 0.85); private yaw = new Spring(0, 90, 0.9); private tilt = new Spring(0.62, 90, 0.9); private c = { x: 0, y: 0, vx: 0, vy: 0, yv: 0, tv: 0, follow: true }; private view: Zone | null = null; private flat = false; private flatS = new Spring(1.4, 150, 0.55); private wake = 0;
  private ptr = { x: 0, y: 0, down: 0, moved: 0, px: 0, py: 0, hit: null as Hit }; private hot = ''; private raf = 0; private last = 0; private t = 0; private echo = 0; private sig = 0; private touch = new Map<number, { x: number; y: number }>(); private pinch = 0;
  private press = { t: 9, at: new THREE.Vector3() }; private rc = new THREE.Raycaster(); private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3(); private q1 = new THREE.Quaternion(); private inv = new THREE.Matrix4(); private Y = new THREE.Vector3(0, 1, 0);

  constructor() {
    (G as unknown as { surveyMap: SurveyMap }).surveyMap = this; const e = this.el;
    e.className = 'svm'; e.style.cssText = 'position:fixed;inset:0;z-index:60;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0;transition:opacity .16s;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.5) 100%)';
    e.addEventListener('pointerdown', (x) => this.onDown(x)); e.addEventListener('pointermove', (x) => this.onMove(x)); e.addEventListener('pointerup', (x) => this.onUp(x)); e.addEventListener('pointercancel', (x) => this.onUp(x)); e.addEventListener('contextmenu', (x) => x.preventDefault());
    e.addEventListener('wheel', (x) => { x.preventDefault(); this.zoomAt(x.deltaY < 0 ? 1.22 : 1 / 1.22, x.clientX, x.clientY); }, { passive: false });
    window.addEventListener('keydown', (x) => this.onKey(x), true); bus.on('fpLost', (n: string) => { if (n === 'map' && this.open) this.toggle(false); });
    G.addSystem?.({ name: 'surveyMap', update: (dt: number) => { this.echo -= dt; if (this.echo <= 0) { this.echo = 0.5; surveyStep(); } if (this.open && (!G.local || G.local.body?.dead || document.body.classList.contains('noclip-cine'))) this.toggle(false); } });
    setTimeout(() => void this.make(), 4000);
  }
  private make(): Promise<void> {
    return this.made ??= (async () => {
      const [m, km, hm] = await Promise.all([uiModel('map'), keyModel(), uiModel('holo')]); this.m = m; this.km = km; this.hm = hm; this.board.add(overAll(6.5)); const g = (this.g3 = fpGroup('map')), b = this.board; g.add(b); b.add(m.part('case'), this.sheet); this.knob.add(m.part('knob')); this.knob.position.set(KNOB[0] * K, KNOB[1] * K, 0); b.add(this.knob);
      this.homeK = new DeviceKey(km, 'compass'); this.homeK.g.position.set(HOME * K, RAIL * K, 0); this.flatK = new DeviceKey(km, 'blueprint'); this.flatK.g.position.set(FLAT * K, RAIL * K, 0); b.add(this.homeK.g, this.flatK.g);
      // the light it throws: four beams from the lenses, a shine on the steel round the glass, the tile under the pointer
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const q = new THREE.BufferGeometry(), x = sx * 131.5 * K, y = (14 + sy * 83.5) * K, v = [x, y, 11 * K, sx * 40 * K, (14 + sy * 66) * K, 9 * K, sx * 116 * K, (14 + sy * 26) * K, 9 * K]; q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute([0.5, 0.5, 0.5, 0, 0, 0, 0, 0, 0], 3)); const mm = glow(CYAN, 0.5); mm.vertexColors = true; const o = new THREE.Mesh(q, mm); o.renderOrder = 6; b.add(o); this.beams.push(o); const h = new THREE.Mesh(new THREE.PlaneGeometry(30 * K, 30 * K), glow(CYAN, 0.8, pool())); h.position.set(x, y, 12.4 * K); h.renderOrder = 6; b.add(h); this.beams.push(h); }
      const f = new Page(80, 54), im = f.c.createImageData(80, 54); for (let y = 0; y < 54; y++) for (let x = 0; x < 80; x++) { const dx = Math.max(0, Math.abs(x + 0.5 - 40) - 31.5), dy = Math.max(0, Math.abs(y + 0.5 - 27) - 19.5), a = dx + dy <= 0 ? 0 : Math.max(0, 1 - Math.hypot(dx, dy) / 6.5) ** 2; im.data.set([255, 255, 255, a * 255], (y * 80 + x) * 4); } f.c.putImageData(im, 0, 0); this.spill = new THREE.Mesh(new THREE.PlaneGeometry(320 * K, 216 * K), glow(0x59b8d8, 0.3, texOf(f.cv))); this.spill.position.set(0, 14 * K, 5.4 * K); this.spill.renderOrder = 5; b.add(this.spill);
      this.aim = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 4, 1, Math.PI / 4), glow(0xffe9b0, 0.8)); this.aim.renderOrder = 5; b.add(this.aim); this.lit.position.set(0, 14 * K, 60 * K); b.add(this.lit);
      this.armL = makeArm(-1, 0.95); this.armR = makeArm(1, 0.95); for (const a of [this.armL, this.armR]) { a.want = 'board'; a.fp.reach = null; } g.add(this.armL.root, this.armR.root);
      const sun = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); l.target.position.set(0, -0.15, -0.35); g.add(l, l.target); }; g.add(new THREE.HemisphereLight(0xf6f4ff, 0x5e564c, 1.35)); sun(0xfff3e2, 2.1, -0.8, 0.75, 0.35); sun(0x9ab0d8, 0.5, 0.6, 0.1, 0.25);
      const dm = glow(0xffc04a), dg = new THREE.PlaneGeometry(3.4 * K, 1.3 * K); for (let i = 0; i < 60; i++) { const d = new THREE.Mesh(dg, dm); d.visible = false; d.renderOrder = 5; b.add(d); this.dashes.push(d); }
    })();
  }

  // ---------------------------------------------------------------- up and down
  toggle(on = !this.open) {
    if (on === this.open) return; const p = G.local;
    if (on) {
      if (!p || p.body?.dead || document.body.classList.contains('noclip-cine')) return; if (!this.m) { void this.make().then(() => { if (!this.open) this.toggle(true); }); return; }
      this.open = true; if (G.input) G.input.pointerOverUI = true; G.hudBody?.setHidden?.('map', true); G.pr.setOverlayFine(true); G.pr.overlayEdge.w = 0; fpClaim('map', 1.3, { cinematic: 'full', eyePitch: 34 }); document.body.append(this.el); void this.el.offsetWidth; this.el.classList.add('on'); this.el.style.opacity = '1'; this.el.style.pointerEvents = '';
      this.up.set(0); this.up.to = 1; this.c.follow = true; this.c.vx = this.c.vy = this.c.yv = this.c.tv = 0; this.yaw.set(eyeYaw()); this.yaw.to = eyeYaw(); this.tilt.set(0.9); this.tilt.to = LEAN; this.wake = 0; this.show(zoneNow()); this.makeLevels(); snd('raise'); setTimeout(() => { if (this.open) snd('wake'); }, 170); this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.frame);
    } else {
      this.open = false; this.up.to = 0; snd('switch', 0.8); snd('back'); if (G.input) G.input.pointerOverUI = false; this.el.style.opacity = '0'; this.el.style.pointerEvents = 'none'; this.ptr.down = 0; this.touch.clear();
      setTimeout(() => { if (this.open) return; fpRelease('map'); G.pr.overlayTrue = 0; G.pr.overlayEdge.w = 0.85; G.pr.setOverlayFine(false); G.hudBody?.setHidden?.('map', false); this.el.classList.remove('on'); this.el.remove(); cancelAnimationFrame(this.raf); }, motion() > 0.2 ? 230 : 60);
    }
  }
  /** throw a level up */
  private show(z: Zone | null) {
    if (!z) return; const p = G.local!; this.view = z; this.holo?.dispose(); this.holo = new Holo(z, this.U); this.sheet.add(this.holo.root); for (const [k, s] of [...this.stands]) this.fell(k, s);
    const here = z === zoneNow(), b = here ? seenBox(z, p, 2, 7) : boxOf(z), w = Math.max(16, b.x1 - b.x0), h = Math.max(11, b.y1 - b.y0), fit = clamp(Math.min(WIN.w / w, WIN.h / h), 5, 14); this.zoom.set(fit * 0.7); this.zoom.to = fit;
    this.c.x = here ? p.x : (b.x0 + b.x1) / 2; this.c.y = here ? p.z : (b.y0 + b.y1) / 2; this.c.follow = here; this.holo.take(this.t, { x: this.c.x, y: this.c.y }, true);
  }
  /** a key in the rail for each level the unit has walked */
  private makeLevels() {
    for (const k of this.keys) k.dispose(); this.keys = []; let zs = [...G.zones.values()].filter((z) => z === zoneNow() || some(z)); const at = zs.indexOf(zoneNow()!); if (zs.length > 5) zs = zs.slice(clamp(at - 2, 0, zs.length - 5), clamp(at - 2, 0, zs.length - 5) + 5); this.levels = zs;
    LEV.forEach((x, i) => { const z = zs[i], n = z ? Number(/-?\d+/.exec(String(zoneSpec(z.key)?.name ?? ''))?.[0] ?? i + 1) : '', k = new DeviceKey(this.km!, n); k.g.position.set(x * K, RAIL * K, 0); this.board.add(k.g); this.keys.push(k); });
  }

  // ---------------------------------------------------------------- hands on it
  private ray(x: number, y: number): THREE.Ray { this.rc.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), fpCamera()); return this.rc.ray; }
  /** where a ray meets the board's plane, mm */
  private onBoard(x: number, y: number, z = FLOOR): { x: number; y: number } { const r = this.ray(x, y), m = this.inv.copy(this.board.matrixWorld).invert(), o = this.v1.copy(r.origin).applyMatrix4(m), d = this.v2.copy(r.direction).transformDirection(m), t = (z * K - o.z) / d.z; return { x: (o.x + d.x * t) / K, y: (o.y + d.y * t) / K }; }
  private toTile(bx: number, by: number) { const s = this.zoom.v, a = -this.yaw.v, dx = (bx - WIN.x) / s, dy = (by - WIN.y) / s; return { x: this.c.x + dx * Math.cos(a) - dy * Math.sin(a), y: this.c.y - (dx * Math.sin(a) + dy * Math.cos(a)) }; }
  private toBoard(tx: number, ty: number) { const s = this.zoom.v, a = this.yaw.v, dx = (tx - this.c.x) * s, dy = -(ty - this.c.y) * s; return { x: WIN.x + dx * Math.cos(a) - dy * Math.sin(a), y: WIN.y + dx * Math.sin(a) + dy * Math.cos(a) }; }
  private hit(x: number, y: number): Hit {
    const b = this.onBoard(x, y, 3); if (Math.abs(b.y - RAIL) < 12) { if (Math.abs(b.x - HOME) < 12) return { k: 'home' }; if (Math.abs(b.x - FLAT) < 12) return { k: 'flat' }; const i = LEV.findIndex((q) => Math.abs(q - b.x) < 11); if (i >= 0 && i < this.levels.length) return { k: 'level', i }; } if (Math.hypot(b.x - KNOB[0], b.y - KNOB[1]) < 16) return { k: 'knob' }; const cam = fpCamera();
    let best: Mark | null = null, bd = innerHeight * 0.045; for (const s of this.stands.values()) { if (!s.g.visible || s.kind === 'me') continue; s.face.getWorldPosition(this.v1).project(cam); const d = Math.hypot((this.v1.x + 1) / 2 * innerWidth - x, (1 - this.v1.y) / 2 * innerHeight - y); if (d < bd) { bd = d; best = s.mark; } } if (best) return { k: 'mark', m: best };
    const s = this.onBoard(x, y); return Math.abs(s.x - WIN.x) < WIN.w / 2 && Math.abs(s.y - WIN.y) < WIN.h / 2 ? { k: 'sheet', x: s.x, y: s.y } : null;
  }
  private onDown(e: PointerEvent) {
    if (!this.open) return; try { this.el.setPointerCapture(e.pointerId); } catch { /* gone */ } this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); const q = this.ptr; if (this.touch.size === 2) { const [a, b] = [...this.touch.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); q.down = 3; return; }
    q.down = e.button === 2 || e.button === 1 ? 2 : 1; q.moved = 0; q.px = q.x = e.clientX; q.py = q.y = e.clientY; q.hit = this.hit(e.clientX, e.clientY); this.c.vx = this.c.vy = 0; if (q.down === 1 && q.hit?.k === 'sheet') this.el.style.cursor = 'grabbing';
  }
  private onMove(e: PointerEvent) {
    if (!this.open) return; const q = this.ptr, dx = e.clientX - q.px, dy = e.clientY - q.py; q.px = e.clientX; q.py = e.clientY; if (this.touch.has(e.pointerId)) this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (q.down === 3 && this.touch.size === 2) { const [a, b] = [...this.touch.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) this.zoomAt(d / this.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2, true); this.pinch = d; return; }
    if (q.down) { q.moved += Math.abs(dx) + Math.abs(dy); if (q.moved < 6) return; if (q.hit?.k === 'knob') { this.zoomAt(Math.exp((dx - dy) * 0.006), undefined, undefined, true); if (Math.abs((this.notch += dx - dy)) > 14) { this.notch = 0; snd('notch', 0.6); } return; } if (q.down === 2 || q.hit?.k !== 'sheet') { this.yaw.to -= dx * 0.006; this.tilt.to = clamp(this.tilt.to - dy * 0.004, 0.3, 0.9); this.c.yv = -dx * 0.06; return; }
      const a = this.onBoard(e.clientX - dx, e.clientY - dy), b = this.onBoard(e.clientX, e.clientY), A = this.toTile(a.x, a.y), B = this.toTile(b.x, b.y); this.c.follow = false; this.c.x += A.x - B.x; this.c.y += A.y - B.y; this.c.vx = (A.x - B.x) * 38; this.c.vy = (A.y - B.y) * 38; return; }
    const h = this.hit(e.clientX, e.clientY), id = !h ? '' : h.k === 'mark' ? h.m.key : h.k === 'level' ? 'lv' + h.i : h.k; if (id !== this.hot) { this.hot = id; if (id && id !== 'sheet') snd('hover'); } this.over = h?.k === 'sheet' ? this.toTile(h.x, h.y) : null; this.el.style.cursor = !h ? 'default' : h.k === 'sheet' ? 'crosshair' : 'pointer';
  }
  private onUp(e: PointerEvent) {
    this.touch.delete(e.pointerId); const q = this.ptr, was = q.down; q.down = 0; this.el.style.cursor = 'default'; if (!this.open || was !== 1 || q.moved >= 6) return; const h = q.hit; if (!h) return;
    if (h.k === 'home') this.home(); else if (h.k === 'level') this.pick(h.i); else if (h.k === 'flat') this.lay(); else if (h.k === 'knob') this.zoomAt(1.22); else if (h.k === 'mark') { if (h.m.kind === 'pin') this.pin(Math.floor(h.m.x), Math.floor(h.m.y)); else { this.c.follow = false; this.glide(h.m.x, h.m.y); snd('click', 0.6); } } else { const t = this.toTile(h.x, h.y); this.pin(Math.floor(t.x), Math.floor(t.y)); }
  }
  private pin(tx: number, ty: number) { if (!this.view) return; const b = this.toBoard(tx + 0.5, ty + 0.5); if (togglePin(this.view, tx, ty)) { this.press.t = 0; this.press.at.set(b.x, b.y, 12); } }
  private notch = 0; private over: { x: number; y: number } | null = null; private go: { x: number; y: number } | null = null; private glide(x: number, y: number) { this.go = { x, y }; }
  /** the walls down into the floor, or up again */
  private lay() { this.flat = !this.flat; this.flatK.press(); snd('switch'); }
  private home() { this.homeK.press(); snd('press'); { const w = eyeYaw() - this.yaw.v; this.yaw.to = this.yaw.v + Math.atan2(Math.sin(w), Math.cos(w)); } this.tilt.to = LEAN; if (this.view !== zoneNow()) this.show(zoneNow()); this.c.follow = true; this.c.vx = this.c.vy = 0; }
  private pick(i: number) { const z = this.levels[i]; if (!z) return; this.keys[i].press(); if (z === this.view) { this.home(); return; } snd('press'); this.wake = 0; this.show(z); }
  private zoomAt(f: number, x?: number, y?: number, quiet = false) { const z = clamp(this.zoom.to * f, 2.6, 20); if (Math.abs(z - this.zoom.to) < 1e-3) return; if (x !== undefined && !this.c.follow) { const b = this.onBoard(x, y!), t = this.toTile(b.x, b.y), k = 1 - this.zoom.to / z; this.glide(this.c.x + (t.x - this.c.x) * k, this.c.y + (t.y - this.c.y) * k); } this.zoom.to = z; if (!quiet) snd('notch', 0.6); }
  private onKey(e: KeyboardEvent) {
    const typing = (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]'), g = G as unknown as { ui?: { modal?: unknown }; bandos?: { open: boolean } }, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (typing || e.ctrlKey || e.metaKey) return; if (!this.open) { if (e.code === 'KeyM' && !e.repeat && G.local && !G.input?.textFocus && !g.ui?.modal && !g.bandos?.open && !document.querySelector('.ipnl, .kd-veil, .uiscene, .mx-over:not(.mx-embed)')) { eat(); this.toggle(true); } return; }
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.code], n = /^Digit([1-5])$/.exec(e.code);
    if (e.code === 'KeyM' || e.code === 'Escape') { eat(); if (!e.repeat) this.toggle(false); } else if (e.code === 'Tab') { eat(); this.toggle(false); (G as unknown as { bandos?: { show(): void } }).bandos?.show(); }
    else if (d) { eat(); this.c.follow = false; const a = this.yaw.v; this.c.vx += (d[0] * Math.cos(a) + d[1] * Math.sin(a) * -1) * 60 / this.zoom.v * 1.6; this.c.vy += (d[1] * Math.cos(a) + d[0] * Math.sin(a)) * 60 / this.zoom.v * 1.6; } else if (e.code === 'Equal' || e.code === 'NumpadAdd') { eat(); this.zoomAt(1.22); } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { eat(); this.zoomAt(1 / 1.22); }
    else if (e.code === 'KeyQ' || e.code === 'KeyE') { eat(); this.yaw.to += e.code === 'KeyQ' ? 0.35 : -0.35; } else if (e.code === 'KeyC' || e.code === 'Home') { eat(); this.home(); } else if (e.code === 'Enter' || e.code === 'Space') { eat(); this.pin(Math.floor(this.c.x), Math.floor(this.c.y)); } else if (e.code === 'KeyF') { eat(); if (!e.repeat) this.lay(); } else if (n) { eat(); this.pick(Number(n[1]) - 1); }
  }

  // ---------------------------------------------------------------- every frame
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)), p = G.local, z = this.view, c = this.c; this.last = now; this.t += dt; if (!p || !z) return;
    const cam = fpCamera(), m = motion(), t = this.t; cam.position.set(0, 0, 0); cam.rotation.set(-0.5, 0, 0); if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true);
    const vis = eyeActive() ? clamp((fpBlend() - 0.45) / 0.4) : 0; if (this.up.to && vis < 0.3) this.up.v = Math.min(this.up.v, vis); const r = this.up.step(dt * (this.open ? 1.2 : 1.7)), lo = 1 - r;
    // the picture glides, turns and settles
    if (this.ptr.down !== 1 || this.ptr.hit?.k !== 'sheet') { c.x += c.vx * dt; c.y += c.vy * dt; const k = Math.exp(-4.6 * dt); c.vx *= k; c.vy *= k; } if (this.ptr.down !== 2) { this.yaw.to += c.yv * dt; c.yv *= Math.exp(-5 * dt); }
    if (this.go) { c.x = damp(c.x, this.go.x, 9, dt); c.y = damp(c.y, this.go.y, 9, dt); if (Math.hypot(c.x - this.go.x, c.y - this.go.y) < 0.03 || Math.abs(c.vx) + Math.abs(c.vy) > 1) this.go = null; } if (c.follow && z === zoneNow()) { c.x = damp(c.x, p.x, 7, dt); c.y = damp(c.y, p.z, 7, dt); }
    c.x = clamp(c.x, 0, z.W); c.y = clamp(c.y, 0, z.H); const s = this.zoom.step(dt), yaw = this.yaw.step(dt), tilt = this.tilt.step(dt);
    const asp = innerWidth / innerHeight, half = Math.tan((FOV * Math.PI) / 360), d = Math.max(0.218 / (2 * half * 0.96), 0.37 / (2 * half * asp * 0.96)), B = this.board, mx = this.open ? (this.ptr.px / innerWidth - 0.5) * m : 0, sw = 0.3 + 0.7 * m;
    this.v3.set(Math.sin(t * 0.8) * 0.0016 * sw, 0.002 + Math.sin(t * 1.4) * 0.002 * sw - lo * d * 0.8, -d - lo * d * 0.1); B.position.copy(this.v3).applyQuaternion(cam.quaternion); B.rotation.set(-tilt * 0.8 + lo * 0.9 + Math.sin(t * 1.1) * 0.005 * sw, mx * 0.05 + yaw * 0.05, Math.sin(t * 0.7) * 0.004 * sw + lo * 0.25); B.quaternion.premultiply(cam.quaternion); B.visible = r > 0.02; B.updateMatrixWorld(true);
    // the picture: up once the tube is warm, only inside the glass, never quite still
    const e = WIN, U = this.U; if (this.open && r > 0.6) this.wake += dt; const on = this.open ? clamp((this.wake - 0.12) * 5) * (this.wake < 0.5 && Math.sin(this.wake * 90) > 0.4 ? 0.45 : 1) : clamp(r * 2 - 1); U.uT.value = t; U.uOn.value = on * r; U.uInv.value.copy(B.matrixWorld).invert(); this.mu.uT.value = t; this.mu.uUp.value.copy(U.uInv.value); U.uBox.value.set(e.x - e.w / 2, e.y - e.h / 2, e.x + e.w / 2, e.y + e.h / 2); U.uMe.value.set(p.x, p.z, 0); this.flatS.to = this.flat ? 0.06 : 1.4; U.uFlat.value = Math.max(0.02, this.flatS.step(dt)); U.uHue.value = phosphorAmber() ? 1 : 0;
    const S = this.sheet, k = s * K; S.position.set(e.x * K, e.y * K, FLOOR * K); S.rotation.z = yaw; if (this.holo) { const R = this.holo.root; R.scale.setScalar(k); R.position.set(-c.x * k, c.y * k, 0); if ((this.sig -= dt) <= 0) { this.sig = 0.25; this.holo.take(t, { x: p.x, y: p.z }, false); } }
    const fl = on * (0.9 + 0.1 * Math.sin(t * 47) * Math.sin(t * 3.1)); this.beams.forEach((q, i) => { (q.material as THREE.MeshBasicMaterial).opacity = i & 1 ? 0.75 * fl : 0.30 * fl; }); (this.spill.material as THREE.MeshBasicMaterial).opacity = 0.42 * fl; this.lit.intensity = 0.05 * fl;
    this.knob.rotation.z = -Math.log(s / 6) * 1.7; this.homeK.step(dt, c.follow && z === zoneNow(), this.hot === 'home', 0); this.flatK.step(dt, this.flat, this.hot === 'flat', 0); this.keys.forEach((q, i) => q.step(dt, this.levels[i] === z, this.hot === 'lv' + i, 0));
    const o = this.over, A = this.aim; A.visible = !!o && this.hot === 'sheet' && !this.ptr.down && on > 0.9; if (A.visible) { const q = this.toBoard(Math.floor(o!.x) + 0.5, Math.floor(o!.y) + 0.5); A.position.set(q.x * K, q.y * K, (FLOOR + 0.4) * K); A.scale.setScalar(k * (1.05 + 0.06 * Math.sin(t * 6))); A.rotation.z = yaw; }
    B.getWorldQuaternion(this.eye).invert().multiply(cam.quaternion); this.marks(z, dt, yaw, on); this.hands(dt, d, r); if (r > 0.1) { G.pr.overlayLight = Math.max(G.pr.overlayLight, 1); G.pr.overlayTrue = clamp(r * 1.4); }
  };
  private standFor(m: Mark): Stand {
    const g = new THREE.Group(), face = new THREE.Group(), obj = new THREE.Group(), me = m.kind === 'me', col = HUE[m.kind] ?? CYAN, mat = markMat(m.kind, this.mu, me || m.kind === 'body' || m.kind === 'ping'); g.add(face); face.add(obj); let unit: LightUnit | null = null;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 28), glow(col, 0.9)); ring.renderOrder = 5; g.add(ring);
    if (me) {
      // the unit itself, as light, on an arrow, its view opening ahead of it
      const arrow = (r: number) => { const q = new THREE.Shape(); q.moveTo(r * 1.7, 0); q.lineTo(-r * 0.7, r); q.lineTo(-r * 0.2, 0); q.lineTo(-r * 0.7, -r); q.closePath(); return new THREE.ShapeGeometry(q); }, lit = new THREE.Mesh(arrow(6.4 * K), glow(0xffe6a0, 0.55)); (lit.material as THREE.Material).depthTest = false; lit.renderOrder = 6; g.add(lit); g.userData.arrow = lit;
      const n = 12, v = [0, 0, 0], q = [0.5, 0.45, 0.3], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 1.15; v.push(Math.cos(a) * 46 * K, Math.sin(a) * 46 * K, 0); q.push(0, 0, 0); if (i) ix.push(0, i, i + 1); } const fan = new THREE.BufferGeometry(); fan.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); fan.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); fan.setIndex(ix); const mm = glow(0xffe6a0, 0.7); mm.vertexColors = true; mm.depthTest = false; const f = new THREE.Mesh(fan, mm); f.renderOrder = 6; g.add(f); g.userData.fan = f;
      const p = G.local!; unit = new LightUnit(p.app, (p.rig as unknown as { outfit: Outfit }).outfit, mat, 26 * K, false, 7);
    } else if (m.kind !== 'ping') {
      // the beam it stands on, and where that meets the floor
      const st = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * K, 1), glow(col, 0.75)); st.geometry.translate(0, 0.5, 0); st.renderOrder = 5; g.add(st); g.userData.stem = st; const foot = new THREE.Mesh(new THREE.RingGeometry(1.5 * K, 2.3 * K, 24), glow(col, 0.9)); foot.renderOrder = 5; g.add(foot);
      if (m.body) unit = new LightUnit(m.body.app, m.body.outfit, mat, 30 * K, true, 7);
    }
    if (unit) obj.add(unit.g); else if (this.hm!.has(m.icon)) { const o = this.hm!.part(m.icon); o.traverse((q) => { const e = q as THREE.Mesh; if (e.isMesh) { e.material = mat; e.renderOrder = 7; } }); o.scale.setScalar(m.kind === 'base' || m.kind === 'quest' ? 0.68 : m.kind === 'ping' ? 0.4 : m.kind === 'pin' ? 0.78 : 0.56); obj.add(o); }
    { const h = new THREE.Mesh(new THREE.PlaneGeometry(46 * K, 46 * K), glow(col, me ? 0.2 : 0.34, pool())); (h.material as THREE.Material).depthTest = false; h.renderOrder = 6; h.position.y = 11 * K; g.userData.air = h; face.add(h); }
    this.board.add(g); const s: Stand = { g, face, ring, up: new Spring(-1, 240, 0.45), kind: m.kind, label: null, txt: '', seen: 0, mark: m, obj, mat, unit }; s.up.to = 0; this.stands.set(m.key, s); return s;
  }
  private marks(z: Zone, dt: number, yaw: number, on: number) {
    const p = G.local!, t = this.t, here = z === zoneNow(), list = plotMarks(z, p).filter((m) => here || m.kind !== 'me'), e = WIN; for (const s of this.stands.values()) s.seen = 0; let me: { x: number; y: number } | null = null, job: { x: number; y: number } | null = null;
    for (const m of list) {
      const s = this.stands.get(m.key) ?? this.standFor(m); s.seen = 1; s.mark = m; let { x, y } = this.toBoard(m.x, m.y); const hw = e.w / 2 - 8, hh = e.h / 2 - 8, out = Math.abs(x - e.x) > hw || Math.abs(y - e.y) > hh, keep = m.kind !== 'exit' && m.kind !== 'fac' && m.kind !== 'pin' && m.kind !== 'ping'; if (m.kind === 'me') me = { x, y }; if (m.kind === 'quest') job = { x, y }; s.g.visible = (!out || keep) && on > 0.5; if (!s.g.visible) continue;
      x = clamp(x, e.x - hw, e.x + hw); y = clamp(y, e.y - hh, e.y + hh); const hot = this.hot === m.key, me_ = m.kind === 'me', zk = clamp(this.zoom.v / 7, 0.8, 1.15); s.up.step(dt); s.up.to = hot ? 0.35 : 0; s.g.position.set(x * K, y * K, (FLOOR + 0.6) * K);
      const beat = (t * (m.kind === 'body' ? 0.9 : 0.6) + m.x * 0.13) % 1; if (s.ring) { const R = (me_ ? 9 + beat * 15 : 3 + beat * (hot ? 9 : 5)) * K * zk; s.ring.scale.setScalar(R); (s.ring.material as THREE.MeshBasicMaterial).opacity = (1 - beat) * 0.9; }
      (s.mat.uniforms.uLum as THREE.IUniform<number>).value = (hot || me_ ? 1.35 : clamp(1.25 - (m.far ?? 30) / 90, 0.8, 1.15)) * on; const flat = 1 - clamp(this.U.uFlat.value);
      if (me_) { const a = yaw - (m.turn ?? 0), P = G.local!; (s.g.userData.fan as THREE.Mesh).rotation.z = (s.g.userData.arrow as THREE.Mesh).rotation.z = a; s.unit!.step(dt, Math.hypot((P as unknown as { vx?: number }).vx ?? 0, (P as unknown as { vz?: number }).vz ?? 0)); s.face.quaternion.identity().slerp(this.eye, flat * 0.8); s.obj.rotation.z = a + Math.PI / 2; s.face.scale.setScalar(zk); }
      else if (m.kind === 'ping') { if (s.ring) (s.ring.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * 7) > -0.5 ? 1 : 0.2; s.face.position.set(0, 0, 9 * K); s.face.quaternion.copy(this.eye); s.obj.rotation.y = t * 1.4; }
      else {
        const lift = (Math.min(13, this.zoom.v * 1.2) * clamp(this.U.uFlat.value + 0.4) + 3 + Math.sin(t * 1.7 + m.x) * 0.5 + Math.max(0, s.up.v) * 16 - Math.min(0, s.up.v) * 46) * K, st = s.g.userData.stem as THREE.Mesh | undefined; s.face.position.set(0, 0, lift); s.face.quaternion.copy(this.eye); s.face.scale.setScalar(zk * (1 + Math.max(0, s.up.v) * 0.5));
        if (st) { st.scale.y = lift; st.quaternion.setFromAxisAngle(this.v1.set(1, 0, 0), Math.PI / 2); }
        // turning slowly, never edge on; one who fell lies on the light
        if (s.unit) { s.face.quaternion.identity().slerp(this.eye, 0.25 + flat * 0.5); s.obj.rotation.z = t * 0.4 + m.x; } else { s.obj.rotation.set(0.22, Math.sin(t * 0.55 + m.x) * 0.95 + (hot ? Math.sin(t * 2.4) * 0.3 : 0), 0); }
      }
      const txt = m.far !== null && m.far > 0 && (keep || hot || m.kind === 'exit') ? String(m.far) : ''; if (txt !== s.txt) { s.txt = txt; this.label(s, txt); }
    }
    for (const [k, s] of this.stands) if (!s.seen) this.fell(k, s);
    // a line of light runs to the job
    const n = this.dashes.length; let i = 0; if (me && job && on > 0.9) { const L = Math.hypot(job.x - me.x, job.y - me.y), a = Math.atan2(job.y - me.y, job.x - me.x), run = (t * 9) % 5.4; for (let q = 13 + run; q < L - 5 && i < n; q += 5.4) { const x = me.x + Math.cos(a) * q, y = me.y + Math.sin(a) * q; if (Math.abs(x - e.x) > e.w / 2 - 4 || Math.abs(y - e.y) > e.h / 2 - 4) continue; const o = this.dashes[i++]; o.visible = true; o.position.set(x * K, y * K, (FLOOR + 1) * K); o.rotation.z = a; } }
    // the thread to the way out (src/game/fn/survey.ts): light running along the walk
    const way = here && on > 0.9 ? thread(z, p) : null; if (way) { const st = Math.max(1, Math.ceil(way.length / 40)); for (let q = 1 + (t * 1.6) % st; q + 1 < way.length && i < n; q += st) { const j = Math.floor(q), k = q - j, u = way[j], w = way[j + 1], f = this.toBoard(u[0] + 0.5 + (w[0] - u[0]) * k, u[1] + 0.5 + (w[1] - u[1]) * k), g = this.toBoard(w[0] + 0.5, w[1] + 0.5); if (Math.abs(f.x - e.x) > e.w / 2 - 4 || Math.abs(f.y - e.y) > e.h / 2 - 4) continue; const o = this.dashes[i++]; o.visible = true; o.position.set(f.x * K, f.y * K, (FLOOR + 1) * K); o.rotation.z = Math.atan2(g.y - f.y, g.x - f.x); } }
    for (; i < n; i++) this.dashes[i].visible = false;
  }
  private fell(k: string, s: Stand) { s.unit?.dispose(); s.mat.dispose(); this.label(s, ''); s.g.removeFromParent(); this.stands.delete(k); }
  /** how far, in the same light */
  private label(s: Stand, txt: string) {
    if (s.label) { s.label.removeFromParent(); s.label.geometry.dispose(); const mm = s.label.material as THREE.ShaderMaterial; (mm.uniforms.map.value as THREE.Texture).dispose(); mm.dispose(); s.label = null; } if (!txt) return;
    const a = inkText(txt, '#ff0000', 16), f = new Page(a.width + 4, a.height + 4); f.clear(); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 2], [0, 2], [2, 0]]) f.c.drawImage(inkText(txt, '#00ff00', 16), x, y); f.c.drawImage(a, 1, 1); const w = f.w * PX * 1.5, h = f.h * PX * 1.5, tx = texOf(f.cv); tx.colorSpace = THREE.NoColorSpace; const q = new THREE.Mesh(new THREE.PlaneGeometry(w * K, h * K), numMat(tx, s.kind, this.mu)); q.renderOrder = 9; q.position.set((s.unit ? 15 : 12) * K + w * K / 2, 7 * K, 0); s.label = q; s.face.add(q);
  }
  private gripOff: Record<number, THREE.Vector3> = { [-1]: new THREE.Vector3(), 1: new THREE.Vector3() };
  private hands(dt: number, d: number, r: number) {
    const B = this.board, L = this.armL, R = this.armR, q = this.press; q.t += dt; const back = (a: Arm, k: number) => { const dir = this.v3.subVectors(a.target, a.elbow).normalize(); this.q1.setFromUnitVectors(this.Y, dir).invert(); const l = this.v1.copy(a.target).applyQuaternion(this.q1); poseArm(a, Math.atan2(l.x, l.z) * a.side + k, dt); };
    // each holds the board by its edge: the fingers behind it, the thumb over the rim, nothing on the glass
    const hold = (a: Arm, k = 0) => { a.want = 'grip'; const o = this.gripOff[a.side]; a.target.copy(B.localToWorld(this.v2.set(a.side * 0.165, -0.1 + k * 0.006, -0.045 - k * 0.005))).sub(o); a.elbow.copy(B.localToWorld(this.v1.set(a.side * 0.2, -0.5, -0.16))); back(a, 2.7); a.root.updateMatrixWorld(true); a.fp.grip.getWorldPosition(this.v3); o.lerp(this.v3.sub(a.target), 0.5); };
    L.root.visible = R.root.visible = r > 0.02; hold(L);
    // a pin going in: the right thumb bears down on the rim and lets go (no hand ever crosses the glass)
    const go = q.t < 0.3 && this.open ? Math.sin((q.t / 0.3) * Math.PI) : 0; hold(R, go);
    void d;
  }
}
/** turned the way the eyes over the level are (the isometric camera), so that left is left */
const LEAN = 0.74, eyeYaw = () => { const w = -G.pr.yawTarget; return Math.atan2(Math.sin(w), Math.cos(w)); };
const some = (z: Zone) => { for (let i = 0; i < z.explored.length; i++) if (z.explored[i]) return true; return false; };
function boxOf(z: Zone) { let x0 = z.W, y0 = z.H, x1 = 0, y1 = 0; for (let y = 0; y < z.H; y++) for (let x = 0; x < z.W; x++) if (z.explored[y * z.W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < x0 ? { x0: 0, y0: 0, x1: z.W, y1: z.H } : { x0: x0 - 2, y0: y0 - 2, x1: x1 + 2, y1: y1 + 2 }; }
