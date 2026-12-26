// THE SURVEY BOARD (round 44; round 19's plotter before it): M, and the unit holds up a field board with the level on it. The
// board is a Blender model (tools/blender/ui/map.py); on its sheet the rooms stand as cut paper walls that rise as they
// become known (./relief.ts), and what matters stands on it as small things: the unit's own marker, its fallen bodies by
// their faces, the bases, the ways out, the tracked job, the pins it pressed in, each with how far it is (./plot.ts).
//   drag the sheet about, turn and tilt it with the other button, wheel to come closer; it glides and settles
//   press the paper to push a pin in or pull it out; the compass brings the unit back to the middle; the cards at the side
//   are the levels it has walked. Keys: arrows, + and -, Q and E, Enter for a pin, C the compass, 1 to 5 the cards
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { zoneSpec } from '../../world/worldGraph';
import type { Zone } from '../../world/zone';
import { fpGroup, fpClaim, fpRelease, fpCamera, fpBlend } from '../../fp/fp';
import { eyeActive } from '../../fp/eye';
import { makeArm, poseArm, type Arm } from '../../craft/fpKit';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../entities/portrait';
import { uiModel, uiLit, type UiModel } from '../kit/uiModel';
import { Spring, clamp, damp, motion, snd } from '../kit/feel';
import { Page, inkText } from '../kit/px';
import { Relief, thumb } from './relief';
import { thread } from '../../game/fn/survey';
import { plotMarks, seenBox, surveyStep, togglePin, zoneNow, type Mark } from './plot';

const K = 0.001, FOV = 30, WIN = { x: -10, y: -4, w: 260, h: 176 };
interface Stand { g: THREE.Group; up: Spring; kind: string; label: THREE.Mesh | null; txt: string; seen: number; mark: Mark; face: boolean }
interface Card { g: THREE.Group; z: Zone; out: Spring; y: number }
type Hit = { k: 'card'; c: Card } | { k: 'compass' } | { k: 'lamp' } | { k: 'mark'; m: Mark } | { k: 'sheet'; x: number; y: number } | null;
const texOf = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; };

export class SurveyMap {
  open = false;
  private el = document.createElement('div'); private g3: THREE.Group | null = null; private m: UiModel | null = null; private board = new THREE.Group(); private sheet = new THREE.Group(); private relief: Relief | null = null; private needle = new THREE.Group(); private lampL = new THREE.PointLight(0xffe2a8, 0, 0.9, 1.5); private bulb: THREE.Object3D | null = null;
  private clip = [0, 1, 2, 3].map(() => new THREE.Plane()); private stands = new Map<string, Stand>(); private cards: Card[] = []; private armL!: Arm; private armR!: Arm; private dashes: THREE.Mesh[] = []; private made: Promise<void> | null = null;
  private up = new Spring(0, 130, 0.7); private zoom = new Spring(6, 190, 0.85); private yaw = new Spring(0, 90, 0.9); private tilt = new Spring(0.62, 90, 0.9); private c = { x: 0, y: 0, vx: 0, vy: 0, yv: 0, tv: 0, follow: true }; private view: Zone | null = null; private lampOn = true; private lampK = 1;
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
      const m = await uiModel('map'); uiLit(m, G.pr.renderer); this.m = m; G.pr.renderer.localClippingEnabled = true; const g = (this.g3 = fpGroup('map')), b = this.board; g.add(b); b.add(m.part('board'), (this.bulb = m.part('lamp')), this.sheet);
      this.needle.add(m.part('needle')); this.needle.position.set(-137 * K, -91 * K, 5.4 * K); b.add(this.needle); const cf = new Page(72, 72); for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r = i % 18 ? (i % 6 ? 33 : 30) : 27; cf.line(36 + Math.cos(a) * r, 36 + Math.sin(a) * r, 36 + Math.cos(a) * 35, 36 + Math.sin(a) * 35, i === 54 ? '#c0391f' : '#3a2f1a'); } const dial = new THREE.Mesh(new THREE.PlaneGeometry(33 * K, 33 * K), new THREE.MeshStandardMaterial({ map: texOf(cf.cv), transparent: true, roughness: 0.9 })); dial.position.set(-137 * K, -91 * K, 4.5 * K); b.add(dial);
      this.lampL.position.set(-98 * K, 100 * K, 92 * K); b.add(this.lampL); this.armL = makeArm(-1, 0.95); this.armL.want = 'board'; this.armR = makeArm(1, 0.95); this.armR.want = 'board'; g.add(this.armL.root, this.armR.root);
      const sun = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); l.target.position.set(0, -0.15, -0.35); g.add(l, l.target); }; g.add(new THREE.HemisphereLight(0xf6f4ff, 0x5e564c, 1.55)); sun(0xfff3e2, 2.3, -0.8, 0.75, 0.35); sun(0x9ab0d8, 0.5, 0.6, 0.1, 0.25);
      const dm = new THREE.MeshStandardMaterial({ color: 0xc23a1c, roughness: 1, clippingPlanes: this.clip }), dg = new THREE.BoxGeometry(2.6 * K, 1.1 * K, 0.5 * K); for (let i = 0; i < 46; i++) { const d = new THREE.Mesh(dg, dm); d.visible = false; b.add(d); this.dashes.push(d); }
    })();
  }

  // ---------------------------------------------------------------- up and down
  toggle(on = !this.open) {
    if (on === this.open) return; const p = G.local;
    if (on) {
      if (!p || p.body?.dead || document.body.classList.contains('noclip-cine')) return; if (!this.m) { void this.make().then(() => { if (!this.open) this.toggle(true); }); return; }
      this.open = true; if (G.input) G.input.pointerOverUI = true; G.hudBody?.setHidden?.('map', true); fpClaim('map', 1.3, { cinematic: 'full', eyePitch: 34 }); document.body.append(this.el); void this.el.offsetWidth; this.el.classList.add('on'); this.el.style.opacity = '1'; this.el.style.pointerEvents = '';
      this.up.set(0); this.up.to = 1; this.c.follow = true; this.c.vx = this.c.vy = this.c.yv = this.c.tv = 0; this.yaw.set(0); this.yaw.to = 0.0; this.tilt.set(0.95); this.tilt.to = 0.62; this.show(zoneNow()); this.makeCards(); snd('unfold'); snd('raise', 0.7); this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.frame);
    } else {
      this.open = false; this.up.to = 0; snd('fold'); if (G.input) G.input.pointerOverUI = false; this.el.style.opacity = '0'; this.el.style.pointerEvents = 'none'; this.ptr.down = 0; this.touch.clear();
      setTimeout(() => { if (this.open) return; fpRelease('map'); G.hudBody?.setHidden?.('map', false); this.el.classList.remove('on'); this.el.remove(); cancelAnimationFrame(this.raf); }, motion() > 0.2 ? 230 : 60);
    }
  }
  /** put a level on the board */
  private show(z: Zone | null) {
    if (!z) return; const p = G.local!; this.view = z; this.relief?.dispose(); this.relief = new Relief(z, this.clip); this.sheet.add(this.relief.root); for (const s of this.stands.values()) s.g.removeFromParent(); this.stands.clear();
    const here = z === zoneNow(), b = here ? seenBox(z, p, 2, 7) : boxOf(z), w = Math.max(16, b.x1 - b.x0), h = Math.max(11, b.y1 - b.y0), fit = clamp(Math.min(WIN.w / w, WIN.h / h), 5, 14); this.zoom.set(fit * 0.7); this.zoom.to = fit;
    this.c.x = here ? p.x : (b.x0 + b.x1) / 2; this.c.y = here ? p.z : (b.y0 + b.y1) / 2; this.c.follow = here; this.relief.take(this.t, { x: this.c.x, y: this.c.y }, true);
  }
  private makeCards() {
    for (const c of this.cards) c.g.removeFromParent(); this.cards = []; let zs = [...G.zones.values()].filter((z) => z === zoneNow() || some(z)); const at = zs.indexOf(zoneNow()!); if (zs.length > 5) zs = zs.slice(clamp(at - 2, 0, zs.length - 5), clamp(at - 2, 0, zs.length - 5) + 5);
    zs.forEach((z, i) => {
      const g = new THREE.Group(); g.add(this.m!.part('card')); const f = new Page(80, 60); f.box(0, 9, 80, 1, '#c25a3a'); for (let y = 18; y < 60; y += 8) f.box(0, y, 80, 1, '#b8c4b0'); f.img(thumb(z, 40, 42).cv, 30, 13); const n = /-?\d+/.exec(String(zoneSpec(z.key)?.name ?? ''))?.[0] ?? String(i + 1); f.text(n, 4, 18, '#2a2014', { size: 32 });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(37 * K, 28 * K), new THREE.MeshStandardMaterial({ map: texOf(f.cv), transparent: true, roughness: 0.95 })); face.position.set(-1.2 * K, 0, 0.85 * K); g.add(face); const y = 66 - i * 35; g.position.set(150 * K, y * K, 4.6 * K); this.board.add(g); this.cards.push({ g, z, y, out: new Spring(0, 260, 0.6) });
    });
  }

  // ---------------------------------------------------------------- hands on it
  private ray(x: number, y: number): THREE.Ray { this.rc.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), fpCamera()); return this.rc.ray; }
  /** where a ray meets the board's plane, mm */
  private onBoard(x: number, y: number, z = -3): { x: number; y: number } { const r = this.ray(x, y), m = this.inv.copy(this.board.matrixWorld).invert(), o = this.v1.copy(r.origin).applyMatrix4(m), d = this.v2.copy(r.direction).transformDirection(m), t = (z * K - o.z) / d.z; return { x: (o.x + d.x * t) / K, y: (o.y + d.y * t) / K }; }
  private toTile(bx: number, by: number) { const s = this.zoom.v, a = -this.yaw.v, dx = (bx - WIN.x) / s, dy = (by - WIN.y) / s; return { x: this.c.x + dx * Math.cos(a) - dy * Math.sin(a), y: this.c.y - (dx * Math.sin(a) + dy * Math.cos(a)) }; }
  private toBoard(tx: number, ty: number) { const s = this.zoom.v, a = this.yaw.v, dx = (tx - this.c.x) * s, dy = -(ty - this.c.y) * s; return { x: WIN.x + dx * Math.cos(a) - dy * Math.sin(a), y: WIN.y + dx * Math.sin(a) + dy * Math.cos(a) }; }
  private hit(x: number, y: number): Hit {
    const b = this.onBoard(x, y, 5); if (Math.hypot(b.x + 137, b.y + 91) < 24) return { k: 'compass' }; for (const c of this.cards) if (b.x > 140 && b.x < 178 + c.out.v * 12 && Math.abs(b.y - c.y) < 16) return { k: 'card', c };
    const cam = fpCamera(); this.v1.set(-104 * K, 116 * K, 60 * K); this.board.localToWorld(this.v1).project(cam); if (Math.hypot((this.v1.x + 1) / 2 * innerWidth - x, (1 - this.v1.y) / 2 * innerHeight - y) < innerHeight * 0.07) return { k: 'lamp' };
    let best: Mark | null = null, bd = innerHeight * 0.045; for (const s of this.stands.values()) { if (!s.g.visible || s.kind === 'me') continue; this.v1.set(0, 0, 9 * K); s.g.localToWorld(this.v1).project(cam); const d = Math.hypot((this.v1.x + 1) / 2 * innerWidth - x, (1 - this.v1.y) / 2 * innerHeight - y); if (d < bd) { bd = d; best = s.mark; } } if (best) return { k: 'mark', m: best };
    const s = this.onBoard(x, y); return Math.abs(s.x - WIN.x) < WIN.w / 2 && Math.abs(s.y - WIN.y) < WIN.h / 2 ? { k: 'sheet', x: s.x, y: s.y } : null;
  }
  private onDown(e: PointerEvent) {
    if (!this.open) return; try { this.el.setPointerCapture(e.pointerId); } catch { /* gone */ } this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); const q = this.ptr; if (this.touch.size === 2) { const [a, b] = [...this.touch.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); q.down = 3; return; }
    q.down = e.button === 2 || e.button === 1 ? 2 : 1; q.moved = 0; q.px = q.x = e.clientX; q.py = q.y = e.clientY; q.hit = this.hit(e.clientX, e.clientY); this.c.vx = this.c.vy = 0; if (q.down === 1 && q.hit?.k === 'sheet') this.el.style.cursor = 'grabbing';
  }
  private onMove(e: PointerEvent) {
    if (!this.open) return; const q = this.ptr, dx = e.clientX - q.px, dy = e.clientY - q.py; q.px = e.clientX; q.py = e.clientY; if (this.touch.has(e.pointerId)) this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (q.down === 3 && this.touch.size === 2) { const [a, b] = [...this.touch.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) this.zoomAt(d / this.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2, true); this.pinch = d; return; }
    if (q.down) { q.moved += Math.abs(dx) + Math.abs(dy); if (q.moved < 6) return; if (q.down === 2 || q.hit?.k !== 'sheet') { this.yaw.to -= dx * 0.006; this.tilt.to = clamp(this.tilt.to - dy * 0.004, 0.12, 1.02); this.c.yv = -dx * 0.06; return; }
      const a = this.onBoard(e.clientX - dx, e.clientY - dy), b = this.onBoard(e.clientX, e.clientY), A = this.toTile(a.x, a.y), B = this.toTile(b.x, b.y); this.c.follow = false; this.c.x += A.x - B.x; this.c.y += A.y - B.y; this.c.vx = (A.x - B.x) * 38; this.c.vy = (A.y - B.y) * 38; return; }
    const h = this.hit(e.clientX, e.clientY), id = !h ? '' : h.k === 'mark' ? h.m.key : h.k === 'card' ? 'card' + h.c.y : h.k; if (id !== this.hot) { this.hot = id; if (id && id !== 'sheet') snd('hover'); } this.el.style.cursor = !h ? 'default' : h.k === 'sheet' ? 'crosshair' : 'pointer';
  }
  private onUp(e: PointerEvent) {
    this.touch.delete(e.pointerId); const q = this.ptr, was = q.down; q.down = 0; this.el.style.cursor = 'default'; if (!this.open || was !== 1 || q.moved >= 6) return; const h = q.hit; if (!h) return;
    if (h.k === 'compass') this.home(); else if (h.k === 'card') this.pick(h.c); else if (h.k === 'lamp') { this.lampOn = !this.lampOn; snd('switch'); } else if (h.k === 'mark') { if (h.m.kind === 'pin') this.pin(Math.floor(h.m.x), Math.floor(h.m.y)); else { this.c.follow = false; this.glide(h.m.x, h.m.y); snd('click', 0.6); } } else { const t = this.toTile(h.x, h.y); this.pin(Math.floor(t.x), Math.floor(t.y)); }
  }
  private pin(tx: number, ty: number) { if (!this.view) return; const b = this.toBoard(tx + 0.5, ty + 0.5); if (togglePin(this.view, tx, ty)) { this.press.t = 0; this.press.at.set(b.x, b.y, 12); } }
  private go: { x: number; y: number } | null = null; private glide(x: number, y: number) { this.go = { x, y }; }
  private home() { snd('notch'); this.yaw.to = 0; this.tilt.to = 0.62; if (this.view !== zoneNow()) this.show(zoneNow()); this.c.follow = true; this.c.vx = this.c.vy = 0; }
  private pick(c: Card) { if (c.z === this.view) { this.home(); return; } snd('paper'); c.out.kick(9); this.show(c.z); }
  private zoomAt(f: number, x?: number, y?: number, quiet = false) { const z = clamp(this.zoom.to * f, 2.6, 20); if (Math.abs(z - this.zoom.to) < 1e-3) return; if (x !== undefined && !this.c.follow) { const b = this.onBoard(x, y!), t = this.toTile(b.x, b.y), k = 1 - this.zoom.to / z; this.glide(this.c.x + (t.x - this.c.x) * k, this.c.y + (t.y - this.c.y) * k); } this.zoom.to = z; if (!quiet) snd('notch', 0.6); }
  private onKey(e: KeyboardEvent) {
    const typing = (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]'), g = G as unknown as { ui?: { modal?: unknown }; bandos?: { open: boolean } }, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (typing || e.ctrlKey || e.metaKey) return; if (!this.open) { if (e.code === 'KeyM' && !e.repeat && G.local && !G.input?.textFocus && !g.ui?.modal && !g.bandos?.open && !document.querySelector('.ipnl, .kd-veil, .uiscene, .mx-over:not(.mx-embed)')) { eat(); this.toggle(true); } return; }
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.code], n = /^Digit([1-5])$/.exec(e.code);
    if (e.code === 'KeyM' || e.code === 'Escape') { eat(); if (!e.repeat) this.toggle(false); } else if (e.code === 'Tab') { eat(); this.toggle(false); (G as unknown as { bandos?: { show(): void } }).bandos?.show(); }
    else if (d) { eat(); this.c.follow = false; const a = this.yaw.v; this.c.vx += (d[0] * Math.cos(a) + d[1] * Math.sin(a) * -1) * 60 / this.zoom.v * 1.6; this.c.vy += (d[1] * Math.cos(a) + d[0] * Math.sin(a)) * 60 / this.zoom.v * 1.6; } else if (e.code === 'Equal' || e.code === 'NumpadAdd') { eat(); this.zoomAt(1.22); } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { eat(); this.zoomAt(1 / 1.22); }
    else if (e.code === 'KeyQ' || e.code === 'KeyE') { eat(); this.yaw.to += e.code === 'KeyQ' ? 0.35 : -0.35; } else if (e.code === 'KeyC' || e.code === 'Home') { eat(); this.home(); } else if (e.code === 'Enter' || e.code === 'Space') { eat(); this.pin(Math.floor(this.c.x), Math.floor(this.c.y)); } else if (n) { eat(); const c = this.cards[Number(n[1]) - 1]; if (c) this.pick(c); }
  }

  // ---------------------------------------------------------------- every frame
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)), p = G.local, z = this.view, c = this.c; this.last = now; this.t += dt; if (!p || !z) return;
    const cam = fpCamera(), m = motion(), t = this.t; cam.position.set(0, 0, 0); cam.rotation.set(-0.5, 0, 0); if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true);
    const vis = eyeActive() ? clamp((fpBlend() - 0.45) / 0.4) : 0; if (this.up.to && vis < 0.3) this.up.v = Math.min(this.up.v, vis); const r = this.up.step(dt * (this.open ? 1.2 : 1.7)), lo = 1 - r;
    // the sheet glides, turns and settles
    if (this.ptr.down !== 1 || this.ptr.hit?.k !== 'sheet') { c.x += c.vx * dt; c.y += c.vy * dt; const k = Math.exp(-4.6 * dt); c.vx *= k; c.vy *= k; } if (this.ptr.down !== 2) { this.yaw.to += c.yv * dt; c.yv *= Math.exp(-5 * dt); }
    if (this.go) { c.x = damp(c.x, this.go.x, 9, dt); c.y = damp(c.y, this.go.y, 9, dt); if (Math.hypot(c.x - this.go.x, c.y - this.go.y) < 0.03 || Math.abs(c.vx) + Math.abs(c.vy) > 1) this.go = null; } if (c.follow && z === zoneNow()) { c.x = damp(c.x, p.x, 7, dt); c.y = damp(c.y, p.z, 7, dt); }
    c.x = clamp(c.x, 0, z.W); c.y = clamp(c.y, 0, z.H); const s = this.zoom.step(dt), yaw = this.yaw.step(dt), tilt = this.tilt.step(dt);
    const asp = innerWidth / innerHeight, half = Math.tan((FOV * Math.PI) / 360), d = Math.max(0.246 / (2 * half * 0.96), 0.355 / (2 * half * asp * 0.96)), B = this.board, mx = this.open ? (this.ptr.px / innerWidth - 0.5) * m : 0, sw = 0.3 + 0.7 * m;
    this.v3.set(-0.006 + Math.sin(t * 0.8) * 0.0016 * sw, -0.004 + Math.sin(t * 1.4) * 0.002 * sw - lo * d * 0.8, -d - lo * d * 0.1); B.position.copy(this.v3).applyQuaternion(cam.quaternion); B.rotation.set(-tilt * 0.8 + lo * 0.9 + Math.sin(t * 1.1) * 0.005 * sw, mx * 0.05 + yaw * 0.05, Math.sin(t * 0.7) * 0.004 * sw + lo * 0.25); B.quaternion.premultiply(cam.quaternion); B.visible = r > 0.02; B.updateMatrixWorld(true);
    // the window the sheet shows through
    const e = WIN, pl = (i: number, nx: number, ny: number, x: number, y: number) => { this.v1.set(nx, ny, 0).transformDirection(B.matrixWorld); this.v2.set(x * K, y * K, 0); B.localToWorld(this.v2); this.clip[i].setFromNormalAndCoplanarPoint(this.v1, this.v2); }; pl(0, 1, 0, e.x - e.w / 2, 0); pl(1, -1, 0, e.x + e.w / 2, 0); pl(2, 0, 1, 0, e.y - e.h / 2); pl(3, 0, -1, 0, e.y + e.h / 2);
    const S = this.sheet, k = s * K; S.position.set(e.x * K, e.y * K, -4 * K); S.rotation.z = yaw; if (this.relief) { const R = this.relief.root; R.scale.setScalar(k); R.position.set(-c.x * k, c.y * k, 0); this.relief.time(t); if ((this.sig -= dt) <= 0) { this.sig = 0.25; this.relief.take(t, { x: p.x, y: p.z }, false); } }
    this.needle.rotation.z = yaw + Math.sin(t * 2.3) * 0.03 * m + this.yaw.vel * 0.05; this.lampK = damp(this.lampK, this.lampOn ? 1 : 0, 18, dt); this.lampL.intensity = 0.07 * this.lampK * (1 + Math.sin(t * 31) * 0.015);
    for (const q of this.cards) { q.out.to = q.z === z ? 1 : this.hot === 'card' + q.y ? 0.6 : 0; q.g.position.x = (150 + q.out.step(dt) * 11) * K; q.g.position.z = (4.6 + q.out.v * 0.6) * K; }
    this.marks(z, dt, yaw); this.hands(dt, d, r); if (r > 0.1) G.pr.overlayLight = Math.max(G.pr.overlayLight, 0.95);
  };
  private standFor(m: Mark): Stand {
    const g = new THREE.Group(), body = new THREE.Group(); let face = false; g.add(body); const M = this.m!, model = { pin: 'pin', exit: 'door', base: 'camp', quest: 'flag', ping: 'skull', fac: m.icon }[m.kind as 'pin'] ?? 'pin';
    if (m.kind === 'me') { body.add(M.part('arrow')); body.scale.setScalar(0.85); } else if (m.kind === 'body') { g.add(M.part('stand')); face = true; } else { const o = M.part(M.has(model) ? model : 'coin'); o.rotation.x = Math.PI / 2 - 0.5; o.position.z = 1.4 * K; if (m.kind !== 'pin') g.add(M.part('stand')); body.add(o); body.scale.setScalar(m.kind === 'fac' ? 0.7 : m.kind === 'pin' ? 1.05 : 1.12); }
    this.board.add(g); const s: Stand = { g, up: new Spring(-1, 240, 0.45), kind: m.kind, label: null, txt: '', seen: 0, mark: m, face }; s.up.to = 0; this.stands.set(m.key, s); return s;
  }
  private marks(z: Zone, dt: number, yaw: number) {
    const p = G.local!, t = this.t, here = z === zoneNow(), list = plotMarks(z, p).filter((m) => here || m.kind !== 'me'), e = WIN; for (const s of this.stands.values()) s.seen = 0; let me: { x: number; y: number } | null = null, job: { x: number; y: number } | null = null;
    for (const m of list) {
      const s = this.stands.get(m.key) ?? this.standFor(m); s.seen = 1; s.mark = m; let { x, y } = this.toBoard(m.x, m.y); const hw = e.w / 2 - 5, hh = e.h / 2 - 5, out = Math.abs(x - e.x) > hw || Math.abs(y - e.y) > hh, keep = m.kind !== 'exit' && m.kind !== 'fac' && m.kind !== 'pin' && m.kind !== 'ping'; if (m.kind === 'me') me = { x, y }; if (m.kind === 'quest') job = { x, y }; s.g.visible = !out || keep; if (!s.g.visible) continue;
      x = clamp(x, e.x - hw, e.x + hw); y = clamp(y, e.y - hh, e.y + hh); const hot = this.hot === m.key, bob = m.kind === 'me' ? 3 + Math.sin(t * 3) * 1.1 : 0, drop = Math.max(0, -s.up.step(dt)) * 60; s.up.to = hot ? 0.35 : 0; s.g.position.set(x * K, y * K, (-3.4 + bob + drop + Math.max(0, s.up.v) * 14) * K); const zk = clamp(this.zoom.v / 7, 0.72, 1.25); s.g.scale.setScalar(zk * (1 + Math.max(0, s.up.v) * 0.5) * (m.kind === 'body' ? 1 + 0.05 * Math.max(0, Math.sin(t * 2.6)) ** 6 : 1));
      if (m.kind === 'me') s.g.rotation.z = yaw - (m.turn ?? 0); if (m.kind === 'ping') s.g.visible = Math.sin(t * 7) > -0.5; if (s.face && m.body) this.faceOf(s, m);
      const txt = m.far !== null && m.far > 0 && (keep || hot || m.kind === 'exit') ? String(m.far) : ''; if (txt !== s.txt) { s.txt = txt; this.label(s, txt); } if (s.label) { s.label.rotation.x = 0.5; }
    }
    for (const [k, s] of this.stands) if (!s.seen) { s.g.removeFromParent(); this.stands.delete(k); }
    // red thread to the job
    const n = this.dashes.length; let i = 0; if (me && job) { const L = Math.hypot(job.x - me.x, job.y - me.y), a = Math.atan2(job.y - me.y, job.x - me.x), run = (t * 9) % 5; for (let q = 11 + run; q < L - 7 && i < n; q += 5) { const o = this.dashes[i++]; o.visible = true; o.position.set((me.x + Math.cos(a) * q) * K, (me.y + Math.sin(a) * q) * K, -2.4 * K); o.rotation.z = a; } }
    // the thread to the way out (src/game/fn/survey.ts): laid along the walk, a stitch every other tile
    const way = here ? thread(z, p) : null; if (way) for (let q = 1; q + 1 < way.length && i < n; q += Math.max(1, Math.ceil(way.length / 40))) { const f = this.toBoard(way[q][0] + 0.5, way[q][1] + 0.5), g = this.toBoard(way[q + 1][0] + 0.5, way[q + 1][1] + 0.5); if (Math.abs(f.x - e.x) > e.w / 2 - 4 || Math.abs(f.y - e.y) > e.h / 2 - 4) continue; const o = this.dashes[i++]; o.visible = true; o.position.set(f.x * K, f.y * K, -2.4 * K); o.rotation.z = Math.atan2(g.y - f.y, g.x - f.x); }
    for (; i < n; i++) this.dashes[i].visible = false;
  }
  /** a fallen unit stands there as a card with its own face (HumanRig, src/entities/portrait.ts) */
  private faceOf(s: Stand, m: Mark) {
    s.face = false; const b = m.body!, o: PortraitOpts = { app: b.app, outfit: b.outfit, key: b.id, frame: 'bust', light: 'flash', bg: null, ink: true, yaw: 0.2, w: 46, h: 52 }, put = () => { const f = new Page(54, 62); f.box(0, 0, 54, 62, '#2a1a10'); f.box(1, 1, 52, 60, '#f0e4c0'); f.box(3, 3, 48, 52, '#8a3a26'); f.c.drawImage(portraitCanvas(o), 4, 3); f.box(3, 55, 48, 1, '#2a1a10'); f.line(20, 57, 34, 60, '#c0301c'); f.line(20, 60, 34, 57, '#c0301c'); const q = new THREE.Mesh(new THREE.PlaneGeometry(20 * K, 23 * K), new THREE.MeshStandardMaterial({ map: texOf(f.cv), roughness: 0.8, side: THREE.DoubleSide })); q.rotation.x = Math.PI / 2 - 0.55; q.position.set(0, 0, 11 * K); s.g.add(q); };
    if (portraitReady(o)) put(); else portraitLater(o, () => put());
  }
  private label(s: Stand, txt: string) {
    if (s.label) { s.label.removeFromParent(); s.label.geometry.dispose(); const mm = s.label.material as THREE.MeshBasicMaterial; mm.map?.dispose(); mm.dispose(); s.label = null; } if (!txt) return;
    const a = inkText(txt, '#fff6d8', 16), f = new Page(a.width + 4, a.height + 2); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 2], [0, 2], [2, 0], [1, 3]]) f.c.drawImage(inkText(txt, '#2a1608', 16), x + 1, y); f.c.drawImage(a, 2, 1); const w = f.w * 0.72, h = f.h * 0.72, q = new THREE.Mesh(new THREE.PlaneGeometry(w * K, h * K), new THREE.MeshBasicMaterial({ map: texOf(f.cv), transparent: true, depthTest: false })); q.renderOrder = 5; q.position.set((s.kind === 'body' ? 13 : 9) * K + (w * K) / 2, 0, 6 * K); s.label = q; s.g.add(q);
  }
  private gripOff: Record<number, THREE.Vector3> = { [-1]: new THREE.Vector3(), 1: new THREE.Vector3() };
  private hands(dt: number, d: number, r: number) {
    const B = this.board, L = this.armL, R = this.armR, q = this.press; q.t += dt; const back = (a: Arm, k: number) => { const dir = this.v3.subVectors(a.target, a.elbow).normalize(); this.q1.setFromUnitVectors(this.Y, dir).invert(); const l = this.v1.copy(a.target).applyQuaternion(this.q1); poseArm(a, Math.atan2(l.x, l.z) * a.side + k, dt); };
    // each holds the board by its edge: the fingers behind it, the thumb over the rim, nothing on the sheet
    const hold = (a: Arm, k = 0) => { a.want = 'board'; const o = this.gripOff[a.side]; a.target.copy(B.localToWorld(this.v2.set(a.side * 0.122, -0.03 + k * 0.006, -0.013 - k * 0.005))).sub(o); a.elbow.copy(B.localToWorld(this.v1.set(a.side * 0.4, -0.22, -0.03))); back(a, 2.7); a.root.updateMatrixWorld(true); a.fp.grip.getWorldPosition(this.v3); o.lerp(this.v3.sub(a.target), 0.5); };
    L.root.visible = R.root.visible = r > 0.02; hold(L);
    // a pin going in: the right thumb bears down on the rim and lets go (no hand ever crosses the sheet)
    const go = q.t < 0.3 && this.open ? Math.sin((q.t / 0.3) * Math.PI) : 0; hold(R, go);
    void d;
  }
}
const some = (z: Zone) => { for (let i = 0; i < z.explored.length; i++) if (z.explored[i]) return true; return false; };
function boxOf(z: Zone) { let x0 = z.W, y0 = z.H, x1 = 0, y1 = 0; for (let y = 0; y < z.H; y++) for (let x = 0; x < z.W; x++) if (z.explored[y * z.W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < x0 ? { x0: 0, y0: 0, x1: z.W, y1: z.H } : { x0: x0 - 2, y0: y0 - 2, x1: x1 + 2, y1: y1 + 2 }; }
