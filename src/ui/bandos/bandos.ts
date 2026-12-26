// THE WRIST UNIT (round 17; remade in round 44): Tab, or the phone's MENU key, and the unit raises its left forearm into
// its own view with the MI-7 strapped on it, a Blender-made machine (./body3d.ts) with a colour tube behind scratched
// glass (./tube.ts). The other hand really works it: it presses the page keys, turns the crown (the wheel), throws the
// lamp's rocker and the phosphor toggle, and taps the glass; a cold unit is knocked awake. The world never stops: the
// screen lights the arm, the tube tears near whatever hunts, beads with wet and cracks with the unit; when something
// starts hunting, the arm drops. Panicking (src/game/panic.ts) the hand fumbles and the tube will not wake.
//   pages    ./pages/*: status, map, tasks, messages, shop, skills, settings (keys 1 to 7, the wheel, [ and ])
//   glass    ./glass.ts: whatever a page draws can be pressed, or walked with the arrows and Enter
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { fpGroup, fpClaim, fpRelease, fpCamera, fpBlend } from '../../fp/fp';
import { eyeActive } from '../../fp/eye';
import { makeArm, poseArm, type Arm } from '../../craft/fpKit';
import { panicLocks, panicFumble, huntedBy } from '../../game/panic';
import { isLoading } from '../loading';
import { warmIcons } from '../kit/icons';
import { Spring, clamp, damp, motion, snd } from '../kit/feel';
import { WatchBody, PW, PH, TILT, type Part } from './body3d';
import { Glass, INK, type WatchHost, type WatchPage } from './glass';
import { PAGES, type PageKey } from './faces';
import { appInstalled, hookAppInstalls } from './installed';
import { hookMail, mailNew } from './mail';
import { statusPage, clockText } from './pages/status';
import { dollars } from '../../game/economy/money';
import { researchPoints } from '../../game/research';
import { mapPage } from './pages/map';
import { tasksPage } from './pages/tasks';
import { mailPage } from './pages/mail';
import { shopPage } from './pages/shop';
import { skillsPage } from './pages/skills';
import { settingsPage } from './pages/settings';

const store = { get(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
/** the case beside the unit's arm; how far down the eyes look; the lens */
const SIZE = 1, PITCH = 0.42, FOV = 30;
/** which install brings a page (src/ui/bandos/installed.ts) */
const NEEDS: Partial<Record<PageKey, string>> = { status: 'status', map: 'map', mail: 'mail', shop: 'status', skills: 'codex' };
const has = (k: PageKey) => !NEEDS[k] || appInstalled(NEEDS[k]!);

export class BandOS implements WatchHost {
  open = false; amber = store.get('band.phos') === 'amber'; bright = clamp(Number(store.get('band.lit') ?? 0.7) || 0.7);
  private at = 0; private el = document.createElement('div'); private body: WatchBody | null = null; private g!: Glass; private pages!: Record<PageKey, WatchPage>;
  private g3: THREE.Group | null = null; private armL!: Arm; private armR!: Arm; private lights: THREE.Light[] = [];
  private up = new Spring(0, 130, 0.72); private fumble = -1; private wake = -1; private lastOff = -1e9; private hurtWas = 100; private surge = 0; private crack = 0;
  private raf = 0; private last = 0; private t = 0; private huntT = 0; private ptr = { x: -1, y: -1, down: false, sx: 0, sy: 0, part: null as Part, moved: false }; private wheelT = 0;
  private hand = { part: null as Part, t: 9, dur: 0.3, wind: 0, dir: 1 }; private handAt = new THREE.Vector3(); private tipOff = new THREE.Vector3(); private roll = 0; private handS = 1; private handH = false;
  private rc = new THREE.Raycaster(); private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3(); private q1 = new THREE.Quaternion(); private Y = new THREE.Vector3(0, 1, 0);

  constructor() {
    (G as unknown as { bandos: BandOS }).bandos = this; hookAppInstalls();
    this.el.className = 'wt'; this.el.style.cssText = 'position:fixed;inset:0;z-index:70;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0;transition:opacity .16s;background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 52%,rgba(0,0,0,.5) 100%)';
    // another close-up takes the eyes (the pack, an inspection): the arm goes down
    bus.on('fpLost', (n: string) => { if (n === 'watch' && this.open) this.hide(true); });
    window.addEventListener('keydown', (e) => this.onKey(e), true); window.addEventListener('keyup', (e) => { if (this.open && e.code !== 'Tab') e.stopPropagation(); });
    const e = this.el; e.addEventListener('pointermove', (x) => this.onMove(x)); e.addEventListener('pointerdown', (x) => this.onDown(x)); e.addEventListener('pointerup', () => this.onUp()); e.addEventListener('pointercancel', () => this.onUp());
    e.addEventListener('contextmenu', (x) => { x.preventDefault(); this.back(); }); e.addEventListener('wheel', (x) => { x.preventDefault(); this.onWheel(x); }, { passive: false });
    // have the model and the pictures in hand before the first raise
    const warm = () => { void this.make(); }; setTimeout(() => { const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: object) => void }).requestIdleCallback; if (ric) ric(warm, { timeout: 3000 }); else warm(); }, 2500);
  }
  private made: Promise<void> | null = null;
  private make(): Promise<void> {
    return this.made ??= (async () => {
      await Promise.all([warmIcons(), document.fonts?.load?.('16px Alagard').catch(() => null)]);
      const b = new WatchBody(PAGES.map((p) => p.icon)); await b.ready; b.root.scale.setScalar(SIZE); this.g = new Glass(b.page);
      this.pages = { status: statusPage(), map: mapPage(() => { this.hide(true); (G as unknown as { surveyMap?: { toggle(on: boolean): void } }).surveyMap?.toggle(true); }), tasks: tasksPage(), mail: mailPage(), shop: shopPage(), skills: skillsPage(() => void this.tree()), settings: settingsPage(this, (p) => void this.bench(p)) };
      const g = (this.g3 = fpGroup('watch')); g.add(b.root); this.armL = makeArm(-1, 0.8); this.armL.want = 'relaxed'; this.armL.fp.reach = null; this.armR = makeArm(1, 0.72); this.armR.want = 'point'; g.add(this.armL.root, this.armR.root);
      const sun = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); l.target.position.set(0, -0.15, -0.35); this.lights.push(l); g.add(l, l.target); return l; };
      g.add(new THREE.HemisphereLight(0xfff0dc, 0x4a4034, 1.7)); sun(0xffecd0, 2.6, -0.45, 0.7, 0.45); sun(0x9ab0d8, 0.8, 0.6, 0.1, 0.25); sun(0xb8d0ff, 1.8, 0.4, 0.4, -0.9);
      this.body = b;
    })();
  }

  // ---------------------------------------------------------------- raise and lower
  toggle(v = !this.open) { if (v) this.show(); else this.hide(); }
  show(page?: PageKey) {
    if (this.open || this.fumble >= 0) return; const p = G.local; if (!p || p.body?.dead || isLoading() || document.body.classList.contains('noclip-cine')) return;
    hookMail(); if (page) this.at = PAGES.findIndex((x) => x.key === page); if (!has(PAGES[this.at].key)) this.at = Math.max(0, PAGES.findIndex((x) => has(x.key) && x.key !== 'settings'));
    if (!this.body) { void this.make().then(() => { if (!this.open) this.show(page); }); return; }
    const scared = panicLocks('watch'); if (scared) { this.fumble = 0; panicFumble('watch'); } else this.open = true;
    if (G.input) G.input.pointerOverUI = true; if (!scared) G.hudBody?.setHidden?.('bandos', true);
    fpClaim('watch', 1.4, { cinematic: 'full', eyePitch: 24 }); this.up.set(0); this.up.to = 1; this.wake = -1; this.body.power = 0; this.hand.part = null; this.hand.t = 9; this.hurtWas = p.body?.health ?? 100;
    document.body.append(this.el); void this.el.offsetWidth; this.el.classList.add('on'); this.el.style.opacity = '1';
    this.duck(true); snd('raise'); this.g.forget(); this.pages[PAGES[this.at].key].open?.(); this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.frame);
  }
  hide(quiet = false) {
    if (!this.open) return; this.open = false; this.pages[PAGES[this.at].key].close?.(); if (!quiet) snd('back'); this.up.to = 0; this.lastOff = performance.now(); this.ptr.down = false; this.g.up();
    if (G.input) G.input.pointerOverUI = false; this.el.style.opacity = '0'; this.el.style.pointerEvents = 'none'; this.duck(false); setTimeout(() => { if (!this.open) this.leave(); }, motion() > 0.2 ? 230 : 60);
  }
  private leave() { fpRelease('watch'); G.pr.overlayTrue = 0; G.hudBody?.setHidden?.('bandos', false); this.el.classList.remove('on'); this.el.remove(); this.el.style.pointerEvents = ''; if (G.input) G.input.pointerOverUI = false; setTimeout(() => { if (!this.open && this.fumble < 0) cancelAnimationFrame(this.raf); }, 260); }
  /** the world plays on under it: the ambience and music a little lower (threats, steps and the heartbeat stay) */
  private duck(on: boolean) { const a = G.audio as unknown as { ctx?: AudioContext; buses?: Record<string, GainNode>; vol?: Record<string, number> } | undefined; if (!a?.ctx || !a.buses || !a.vol) return; for (const k of ['amb', 'music']) a.buses[k]?.gain?.setTargetAtTime((a.vol[k] ?? 1) * (on ? 0.55 : 1), a.ctx.currentTime, 0.15); }

  // ---------------------------------------------------------------- what the hand does
  private reach(part: Part, dur = 0.26, dir = 1) { this.hand.part = part; this.hand.t = 0; this.hand.dur = dur; this.hand.dir = dir; if (part) this.body!.press(part, dir); }
  private get page() { return this.pages[PAGES[this.at].key]; }
  go(k: PageKey, o: { from?: string } = {}) {
    const i = PAGES.findIndex((x) => x.key === k); if (i < 0) return; if (!has(k)) { snd('no'); this.surge = 0.5; this.reach({ k: 'key', i }); return; }
    if (o.from !== 'crown') { this.reach({ k: 'key', i }); snd('press'); } if (i === this.at) return;
    this.page.close?.(); this.at = i; this.g.forget(); this.page.open?.(); this.surge = Math.max(this.surge, 0.7);
  }
  /** the crown: one click, one page */
  private turn(d: number) { let i = this.at; for (let n = 0; n < PAGES.length; n++) { i = (i + d + PAGES.length) % PAGES.length; if (has(PAGES[i].key)) break; } this.reach({ k: 'crown' }, 0.4, d); snd('notch'); this.go(PAGES[i].key, { from: 'crown' }); }
  setAmber(on: boolean) { this.amber = on; store.set('band.phos', on ? 'amber' : 'green'); this.surge = 0.6; }
  setBright(v: number) { this.bright = v; store.set('band.lit', String(v)); }
  /** older callers ask for an app by its name */
  launch(k: string) { const m: Record<string, PageKey> = { codex: 'skills', term: 'status', scanner: 'status' }, to = (m[k] ?? k) as PageKey; if (this.open) this.go(to); else this.show(to); }
  close() { this.hide(); }
  back() { this.hide(); }
  private lamp() { (G as unknown as { suitLamp?: { toggle(): void } }).suitLamp?.toggle(); snd('switch'); this.reach({ k: 'lamp' }); }
  private async tree() { const { openArchive } = await import('../menus/archive'); openArchive({ readOnly: true }); }
  private async bench(p: 'settings' | 'controls') { this.hide(true); const { openBench } = await import('../menus/bench'); openBench(p); }
  private use(p: NonNullable<Part>) {
    if (p.k === 'key') this.go(PAGES[p.i].key); else if (p.k === 'crown') this.turn(1); else if (p.k === 'lamp') this.lamp();
  }

  // ---------------------------------------------------------------- pointer and keys
  private aim(e: { clientX: number; clientY: number }): Part { const c = fpCamera(); this.rc.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), c); return this.body?.pick(this.rc.ray) ?? null; }
  private onMove(e: PointerEvent) {
    if (!this.open) return; const p = this.aim(e), q = this.ptr; q.x = e.clientX; q.y = e.clientY; let live = !!p && p.k !== 'glass';
    if (p?.k === 'glass') { if (q.down && !this.g.held && q.part?.k === 'glass' && this.page.drag?.(p.x - q.sx, p.y - q.sy, false)) { q.moved = true; q.sx = p.x; q.sy = p.y; } live = this.g.move(p.x, p.y); } else if (!this.g.held) this.g.out();
    if (!q.down && (p?.k !== q.part?.k || (p?.k === 'key' && q.part?.k === 'key' && p.i !== q.part.i))) { if (p && p.k !== 'glass') snd('hover'); q.part = p; } this.body!.hover(p); this.el.style.cursor = q.moved ? 'grabbing' : live ? 'pointer' : 'default';
  }
  private onDown(e: PointerEvent) {
    if (!this.open) return; if (e.button === 2) return; try { this.el.setPointerCapture(e.pointerId); } catch { /* gone */ } const p = this.aim(e), q = this.ptr; q.down = true; q.moved = false; q.part = p;
    if (!p) { q.down = false; return; } if (p.k !== 'glass') { this.use(p); return; } q.sx = p.x; q.sy = p.y; if (this.g.down(p.x, p.y)) { this.reach(p, this.g.held ? 9 : 0.24); q.part = null; }
  }
  private onUp() { const q = this.ptr; if (q.down && q.part?.k === 'glass' && !this.g.held) { const was = this.page.drag?.(0, 0, true); if (!was && this.page.tap) { this.page.tap(q.part.x, q.part.y); this.reach(q.part, 0.3); } } q.down = q.moved = false; if (this.g?.held) { this.g.up(); this.hand.t = 0; this.hand.dur = 0.15; } }
  private onWheel(e: WheelEvent) { if (!this.open) return; const now = performance.now(); if (now - this.wheelT < 70) return; this.wheelT = now; const d = Math.sign(e.deltaY || e.deltaX), p = this.aim(e); if (p?.k === 'glass' && this.page.wheel?.(d, p.x, p.y)) return; this.turn(d); }
  private onKey(e: KeyboardEvent) {
    const typing = (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]'), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); }, g = G as unknown as { ui?: { modal?: unknown }; build?: { active?: boolean } };
    if (!this.open) { if (e.code === 'Tab' && !e.repeat && !typing && !G.input?.textFocus && G.local && !g.ui?.modal && !g.build?.active && !document.querySelector('.ipnl, .kd-veil, .uiscene, .mx-over:not(.mx-embed)')) { eat(); this.show(); } return; }
    if (typing || document.querySelector('.kd-veil, .ipnl, .arc')) return; // something over the unit takes the keys
    if (e.code === 'Escape') { eat(); this.back(); return; } if (e.code === 'Tab') { eat(); if (!e.repeat) this.hide(); return; }
    const m = /^(?:Digit|Numpad)([1-7])$/.exec(e.code); if (m) { eat(); if (!e.repeat) this.go(PAGES[Number(m[1]) - 1].key); return; }
    if (e.code === 'BracketLeft' || e.code === 'BracketRight' || e.code === 'KeyQ' || e.code === 'KeyE') { eat(); this.turn(e.code === 'BracketLeft' || e.code === 'KeyQ' ? -1 : 1); return; }
    if (e.code === 'KeyF' && !e.repeat) { eat(); this.lamp(); return; }
    if (this.page.key?.(e.code)) { eat(); return; }
    const a = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.code];
    if (a) { eat(); if (!this.g.walk(a[0], a[1]) && a[1]) this.page.wheel?.(a[1], 0, 0); return; }
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') { eat(); const s = this.g.spotOf(); if (this.g.enter() && s) this.reach({ k: 'glass', ...s }, 0.24); }
  }

  // ---------------------------------------------------------------- every frame
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now; this.t += dt; const b = this.body!; const p = G.local; if (!p) return;
    this.huntT -= dt; if (this.open && this.huntT <= 0) { this.huntT = 0.25; if (p.body?.dead) { this.hide(true); } else if (!navigator.webdriver && huntedBy()) { snd('click'); this.hide(true); } }
    // the eyes
    const cam = fpCamera(); cam.position.set(0, 0, 0); cam.rotation.set(-PITCH, 0, 0); if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true);
    const vis = eyeActive() ? clamp((fpBlend() - 0.45) / 0.4) : 0; if (this.up.to && vis < 0.3 && this.fumble < 0) this.up.v = Math.min(this.up.v, vis);
    if (this.fumble >= 0) { this.fumble += dt; this.up.to = this.fumble < 0.5 ? 0.62 : 0; if (this.fumble > 0.95) { this.fumble = -1; this.leave(); } }
    const r = this.up.step(dt * (this.open ? 1.25 : 1.7)), lo = 1 - r, t = this.t, m = motion(), body = p.body as unknown as Record<string, number>, panic = clamp((body?.panic ?? 0) / 100), th = clamp(((G as unknown as { survival?: { threat?: number } }).survival?.threat ?? 0) as number);
    // awake: a cold tube wants a knock on the glass, a warm one lights by itself
    if (this.open && this.wake < 0 && r > 0.72) { this.wake = 0; if (performance.now() - this.lastOff > 40000 && m > 0.2) { this.reach({ k: 'glass', x: PW * 0.82, y: PH * 0.72 }, 0.2); setTimeout(() => { if (this.open) { b.jolt(1); snd('click', 0.7); } }, 60); } snd('wake'); this.surge = 0.6; }
    if (this.wake >= 0) this.wake += dt; b.power = this.open && this.wake >= 0 ? 1 : 0; const u = b.tube.u; u.uOn.value = clamp((u.uOn.value as number) + (b.power ? dt / 0.16 : -dt / 0.12)); u.uWarm.value = b.power ? damp(u.uWarm.value as number, 1, 5, dt) : 0.25; u.uBright.value = 0.62 + this.bright * 0.62;
    // hurt shows on the glass, and the blow knocks the case
    const hp = body?.health ?? 100; if (hp < this.hurtWas - 2) { b.jolt(1.6); this.surge = 1; snd('click'); } this.hurtWas = hp; this.crack = damp(this.crack, clamp((72 - hp) / 55), 3, dt); this.surge = Math.max(0, this.surge - dt * 5);
    // where it hangs in the view: big and close, a little breath in it
    const asp = innerWidth / innerHeight, half = Math.tan((FOV * Math.PI) / 360), tall = asp < 0.9, d = tall ? 0.15 * SIZE / (2 * half * asp * 0.96) : Math.max(0.146 * SIZE / (2 * half * 0.95), 0.2 * SIZE / (2 * half * asp * 0.96)), sh = (this.fumble >= 0 ? 1 : panic * 0.35 + th * 0.5) * m, sw = 0.35 + m * 0.65;
    const jx = (Math.sin(t * 31) + Math.sin(t * 47)) * 0.0013 * sh, jy = (Math.sin(t * 37) + Math.sin(t * 53)) * 0.0013 * sh, R = b.root, mx = this.open && this.ptr.x >= 0 ? (this.ptr.x / innerWidth - 0.5) * m : 0, my = this.open && this.ptr.y >= 0 ? (this.ptr.y / innerHeight - 0.5) * m : 0;
    this.v3.set(Math.sin(t * 0.9) * 0.0013 * sw + jx, -0.002 + Math.sin(t * 1.55) * 0.0018 * sw - lo * d * 0.72 + jy, -d - lo * d * 0.16); R.position.copy(this.v3).applyQuaternion(cam.quaternion);
    R.rotation.set(TILT + b.sway(dt) + lo * 0.95 + my * 0.05 + Math.sin(t * 1.1) * 0.005 * sw, mx * 0.06 + Math.sin(t * 0.8) * 0.006 * sw + lo * 0.3, -0.004 + Math.sin(t * 0.7) * 0.006 * sw + lo * 0.42 * Math.min(1, m + 0.3)); R.quaternion.premultiply(cam.quaternion); R.visible = r > 0.02; R.updateMatrixWorld(true);
    this.arms(dt, d, r);
    // the page, then the case
    const page = PAGES[this.at]; if (this.open && u.uOn.value > 0.05) { const g = this.g, full = this.page.full; g.begin(dt); g.ox = full ? 0 : (PW - 252) >> 1; g.oy = full ? 0 : 21; g.p.c.save(); g.p.c.translate(g.ox, g.oy); this.page.draw(g, dt); g.p.c.restore(); g.ox = g.oy = 0; this.bar(page.icon, page.name); b.tube.dirty(); } const wrong = clamp((body?.corruption ?? 0) / 130 + (100 - (body?.lucidity ?? 100)) / 260);
    b.step(dt, { page: this.at, lamp: !!p.flashlightOn, msg: mailNew() && page.key !== 'mail', alarm: th, static_: clamp(this.surge * 0.75 + th * 0.34 * (Math.sin(t * 7) > 0.2 ? 1 : 0.25) + (Math.sin(t * 0.7) > 0.9 ? wrong : wrong * 0.25)), crack: this.crack, wet: clamp((body?.wetness ?? 0) / 90), amber: this.amber });
    // never lost in a dark room: the tube and the lamp are light enough to read by
    if (r > 0.1) { G.pr.overlayLight = Math.max(G.pr.overlayLight, 1); G.pr.overlayTrue = 0.85 * clamp(r * 1.4); }
    // and the room gets a little of the tube
    const lit = (u.uOn.value as number) * (u.uWarm.value as number) * r * (0.5 + this.bright * 0.5) * (1 - this.surge * 0.4); if (lit > 0.05) G.pointLight?.(p.x + Math.cos(p.facing) * 0.55, (p.y ?? 0) + 1.25, p.z + Math.sin(p.facing) * 0.55, this.amber ? 0xffb050 : 0xbfe4f0, lit * 0.42, 3.2);
  };
  /** along the top of the glass: the page, the hour */
  private bar(icon: string, name: string) { const p = this.g.p; p.box(0, 0, PW, 17, INK.deep); p.box(0, 17, PW, 1, INK.line); this.g.ico(icon, 13, 9, 20); p.text(name, 26, -1, INK.text, { shade: INK.shade }); p.text(clockText().time, PW - 6, -1, INK.mid, { align: 'r', shade: INK.shade }); this.g.ico('coin', 176, 9, 20); p.text(dollars().toLocaleString('en-GB'), 188, -1, INK.gold, { shade: INK.shade }); this.g.ico('flask', 238, 9, 20); p.text(String(researchPoints()), 250, -1, INK.text, { shade: INK.shade }); }
  /** the forearm under the case, and the hand that works it */
  private arms(dt: number, d: number, r: number) {
    const b = this.body!, R = b.root, L = this.armL, W = this.armR, h = this.hand;
    L.elbow.copy(R.localToWorld(this.v1.set(-0.42, -0.05, -0.12))); L.target.copy(R.localToWorld(this.v2.set(0.14, -0.002, -0.072))); L.root.visible = r > 0.02; this.aimBack(L, dt);
    // off the case till it is wanted, then in from the side the control is on, the rest of the hand always clear of the page
    h.t += dt; const pt = h.part && h.part.k !== 'glass' ? h.part : null, going = !!pt && h.t < h.dur && this.open; this.roll = damp(this.roll, going && pt!.k === 'crown' ? h.dir * 0.5 * Math.sin(Math.min(1, h.t / h.dur) * Math.PI) : 0, 20, dt);
    const hid = !W.root.visible, side = going ? 1 : this.handS, high = false; if (hid || !going) { if (going) { this.handS = side; this.handH = high; } } const S = this.handS;
    const rest = this.v1.set(d * 0.52 * S, this.handH ? d * 0.05 : -d * 0.46, -d * 0.86).applyQuaternion(fpCamera().quaternion); let goal = rest; if (going && S === side && this.handH === high) goal = b.spot(pt!, this.v2).sub(this.tipOff);
    if (hid && going || this.handAt.lengthSq() === 0) this.handAt.copy(rest); else this.handAt.lerp(goal, 1 - Math.exp(-(goal === rest ? 11 : 34) * dt)); W.want = pt?.k === 'crown' && going ? 'pinch' : 'point';
    W.target.copy(this.handAt); W.elbow.copy(this.handAt).add(this.v3.set(this.handH ? 0.27 : S < 0 ? -0.2 : 0.15, this.handH ? -0.1 : -0.24, 0.1).multiplyScalar(0.9).applyQuaternion(fpCamera().quaternion)); W.root.visible = r > 0.3 && (going || this.handAt.distanceTo(rest) > 0.012); poseArm(W, -0.5 * S + this.roll, dt); W.root.updateMatrixWorld(true); W.fp.tip.getWorldPosition(this.v3); if (going || this.tipOff.lengthSq() === 0) this.tipOff.lerp(this.v3.sub(W.target), 0.5);
  }
  /** the back of the forearm to the eyes */
  private aimBack(a: Arm, dt: number) { const dir = this.v3.subVectors(a.target, a.elbow).normalize(); this.q1.setFromUnitVectors(this.Y, dir).invert(); const l = this.v1.copy(a.target).applyQuaternion(this.q1); poseArm(a, Math.atan2(l.x, l.z) * a.side, dt); }
}
let os: BandOS | null = null;
export function installBandOS(): BandOS { return (os ??= new BandOS()); }
