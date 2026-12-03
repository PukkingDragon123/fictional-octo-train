// THE MENU REEL (round 29): what plays behind the main menu's floating words. A loop of short in-engine shots cut from
// the opening's world (./world.ts, ./cast.ts), each a few seconds of slow camera on one level and one of its
// inhabitants, crossfaded into the next under a letterbox and the levels' own grade:
//   the Institute's recovery bay, the gurney under the lamp     Level 0's endless hallway and the Stalker in it
//   the Halcyon's corridor and the Unclaimed                    the Poolrooms, low over the water, the Lifeguard
//   Westgate's platform as the Worm Train comes through         P-infinity's columns and the Gaunt Wolf crossing
// Only the shot on screen is drawn and lit; the next shot's level is generated and meshed a few ms a frame while this
// one plays (a shot holds a little longer if it is not in yet). Drawn on the game's own canvas (canvas#view) under
// the title's layer, which is see-through while the menu is up (title.ts, .nx-title.reel).
//   const r = new Reel(); r.pause(true|false); await r.push() (the way in: a push forward into black); r.dispose()
import * as THREE from 'three';
import { G } from '../G';
import { U } from '../../gfx/materials';
import { prep, prepNow, pump, show, tick, layer, disposeAll, waterSheet, ENV, type LayerKey } from './world';
import { actor, summon, hideCast, disposeCast, type CastKey } from './cast';

type V3 = [number, number, number];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lv = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

interface Shot {
  layer: LayerKey; env?: 'bay'; dur: number; cast?: CastKey;
  /** the camera at k (0..1 through the shot) and the shot's own clock; the inhabitant posed by the same clock */
  cam: (k: number, t: number) => { p: V3; l: V3; fov: number };
  act?: (t: number, dt: number) => void;
}
const XF = 1.1;

const SHOTS: Shot[] = [
  { layer: 'store', env: 'bay', dur: 6.5,
    cam: (k) => ({ p: lv([3.0, 1.55, 25.4], [4.3, 1.8, 26.2], sm(k)), l: lv([7.4, 0.9, 22.2], [7.0, 1.0, 22.5], k), fov: lerp(48, 44, k) }) },
  { layer: 'lobby', dur: 7, cast: 'stalker',
    cam: (k) => ({ p: [lerp(23.4, 28.2, sm(k)), lerp(1.62, 1.45, k), 12.25], l: [60, 1.3, 12.3], fov: lerp(46, 38, k) }),
    act: (t, dt) => { const a = actor('stalker'); if (!a) return; a.root.visible = true; a.root.position.set(41, 0, 12.3); a.root.rotation.y = -Math.PI / 2; a.pose(t, dt, 'watch', 0); } },
  { layer: 'hotel', dur: 7, cast: 'unclaimed',
    cam: (k) => ({ p: [lerp(9.0, 15.5, sm(k)), 1.55, 9.5], l: [40, 1.25, 9.5], fov: lerp(46, 36, k) }),
    act: (t, dt) => { const a = actor('unclaimed'); if (!a) return; a.root.visible = true; a.root.position.set(27.5, 0, 9.6); a.root.rotation.y = -Math.PI / 2; a.pose(t, dt, 'ring'); } },
  { layer: 'pools', dur: 7, cast: 'lifeguard',
    cam: (k) => ({ p: lv([5.6, 1.0, 50.4], [12.5, 0.72, 52.6], sm(k)), l: lv([28, 0.5, 54.4], [25, 0.45, 54.8], k), fov: 44 }),
    act: (t) => { const a = actor('lifeguard'); if (!a) return; a.root.visible = true; a.root.position.set(24, lerp(-0.9, -0.15, sm(clamp01(t / 5))), 54.8); a.root.rotation.y = -Math.PI / 2; a.pose(2 + t * 0.12, 0.016); } },
  { layer: 'subway', dur: 7, cast: 'worm',
    cam: (k, t) => {
      const run = clamp01((t - 1.6) / 3.6), hx = lerp(-6, 96, run);
      const follow = sm(clamp01((t - 2.4) / 1.6));
      const shake = Math.max(0, 1 - Math.abs(t - 3.4) / 1.6);
      return { p: [40.2 + Math.sin(t * 31) * 0.02 * shake, 1.32 + Math.sin(t * 27) * 0.02 * shake, 47.4], l: [lerp(18, hx + 5, follow), 1.0, 49.2], fov: 50 - shake * 3 };
    },
    act: (t, dt) => { const a = actor('worm'); if (!a) return; const run = clamp01((t - 1.6) / 3.6); a.root.visible = run > 0 && run < 1; a.pose(t, dt, lerp(-6, 96, run), 49.4, run > 0 && run < 1 ? 102 / 3.6 : 0); } },
  { layer: 'parking', dur: 7, cast: 'wolf',
    cam: (k, t) => { const w = wolfAt(t); return { p: lv([96.2, 1.25, 98.8], [97.6, 1.05, 99.8], sm(k)), l: [lerp(104, w[0], 0.7), 1.0, lerp(107, w[2], 0.7)], fov: lerp(44, 34, k) }; },
    act: (t, dt) => { const a = actor('wolf'); if (!a) return; a.root.visible = true; const w = wolfAt(t); a.root.position.set(w[0], 0, w[2]); a.root.rotation.y = Math.atan2(7, -6.5); a.pose(t, dt, 'walk', 1.6); } },
];
function wolfAt(t: number): V3 { const k = clamp01(t / 7); return [lerp(99.5, 106.5, k), 0, lerp(111, 104.5, k)]; }

const CSS = `
.rl-root { position: fixed; inset: 0; z-index: 40; pointer-events: none; overflow: hidden; }
.rl-xf { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; image-rendering: pixelated; }
.rl-bar { position: absolute; left: 0; right: 0; height: 0; background: #000; }
.rl-bar.t { top: 0; } .rl-bar.b { bottom: 0; }
.rl-fade { position: absolute; inset: 0; background: #000; opacity: 0; }
.rl-vig { position: absolute; inset: 0; background: radial-gradient(ellipse 85% 80% at 55% 50%, transparent 58%, rgba(0, 0, 0, .5) 100%), linear-gradient(90deg, rgba(0, 0, 0, .38), transparent 44%); }
body.rl-on canvas#view { z-index: 30 !important; position: fixed; }
`;
let cssOn = false;

export class Reel {
  private pr = G.pr;
  private cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.05, 140);
  private root = document.createElement('div');
  private xf = document.createElement('canvas');
  private barT = document.createElement('div');
  private barB = document.createElement('div');
  private fadeEl = document.createElement('div');
  private i = 0;
  private t = 0;
  private hold = 0;
  private raf = 0;
  private last = 0;
  private paused = false;
  private gone = false;
  private xfK = 0;
  private pushT = -1;
  private pushRes: (() => void) | null = null;
  private water: THREE.Mesh | null = null;
  private beds = new Map<string, unknown>();
  private keep = { filter: '' };

  constructor() {
    if (!cssOn) { cssOn = true; const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); }
    this.root.className = 'rl-root';
    this.xf.className = 'rl-xf';
    this.barT.className = 'rl-bar t'; this.barB.className = 'rl-bar b';
    this.fadeEl.className = 'rl-fade';
    const vig = document.createElement('div'); vig.className = 'rl-vig';
    this.root.append(this.xf, vig, this.barT, this.barB, this.fadeEl);
    document.body.append(this.root);
    document.body.classList.add('rl-on');
    this.cam.layers.enable(1);
    // the first shot's set now (small); the second one's starts at once
    prepNow(SHOTS[0].layer);
    this.fadeEl.style.opacity = '1';
    this.fade = 1;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    this.bed('mus_drone', 0.16);
    if (import.meta.env.DEV) (window as unknown as { __reel?: Reel }).__reel = this;
  }
  private fade = 1;
  private shownI = -1;

  private loop = (now: number) => {
    if (this.gone) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.paused || document.hidden) { this.last = now; return; }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.frame(dt);
  };

  private frame(dt: number) {
    const pr = this.pr;
    const S = SHOTS[this.i], next = SHOTS[(this.i + 1) % SHOTS.length];
    this.t += dt;
    // the next set, a little at a time (and its inhabitant)
    const N = prep(next.layer);
    if (!N.ready) pump(N, 4);
    if (next.cast) void summon(next.cast, this.cam);
    if (S.cast) void summon(S.cast, this.cam);
    // a shot whose successor is not in yet holds on (up to a few seconds), then the cut
    if (this.t >= S.dur && (!N.ready || (next.cast && !actor(next.cast))) && this.hold < 4) { this.hold += dt; this.t = S.dur - 0.001; }
    if (this.t >= S.dur) {
      this.i = (this.i + 1) % SHOTS.length;
      this.t = 0; this.hold = 0;
      this.xfK = 1;
      this.ambience(SHOTS[this.i].layer);
    }
    const C = SHOTS[this.i];
    if (this.shownI !== this.i) {
      this.shownI = this.i;
      const L = show(C.layer, C.env === 'bay' ? ENV.bay : C.layer === 'store' ? ENV.store : undefined);
      if (C.layer === 'pools' && !this.water) { this.water = waterSheet(L.z); if (this.water) L.zr.root.add(this.water); }
      // a little more light than the game's own grade: the menu must read
      pr.zoneFxTarget = { ...pr.zoneFxTarget, exposure: pr.zoneFxTarget.exposure * (C.layer === 'store' ? 1.4 : 1.2), dirt: 0.15 };
      pr.zoneFx = { ...pr.zoneFxTarget };
    }
    hideCast();
    C.act?.(this.t, dt);
    const k = clamp01(this.t / C.dur);
    const c = C.cam(k, this.t);
    // the push: forward and narrowing, into black
    let push = 0;
    if (this.pushT >= 0) {
      this.pushT += dt;
      push = clamp01(this.pushT / 1.3);
      const f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize().multiplyScalar(push * push * 3.2);
      c.p = [c.p[0] + f.x, c.p[1] + f.y, c.p[2] + f.z];
      c.fov *= 1 - push * 0.35;
      if (push >= 1 && this.pushRes) { const r = this.pushRes; this.pushRes = null; r(); }
    }
    // a breath of handheld drift
    const tt = performance.now() / 1000;
    const dx = Math.sin(tt * 0.7) * 0.015, dy = Math.sin(tt * 0.9 + 1) * 0.01;
    this.cam.position.set(c.p[0] + dx, c.p[1] + dy, c.p[2]);
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(c.l[0], c.l[1], c.l[2]);
    pr.eyeFov = c.fov;
    U.uTime.value = tt;
    tick(dt, this.cam.position, tt);
    pr.target.copy(this.cam.position);
    pr.updatePlayerView(this.cam.position);
    pr.eyeCamera = this.cam;
    pr.render(dt);
    // the crossfade: the last frame of the shot before, held over the new one and let go
    const end = C.dur - this.t;
    if (end < 0.12 && this.xfK <= 0) this.grab();
    if (this.xfK > 0) { this.xfK = Math.max(0, this.xfK - dt / XF); this.xf.style.opacity = sm(this.xfK).toFixed(3); }
    // the letterbox (a little short of 2.39:1, so the words have room) and the fade in / out
    const H = innerHeight, full = Math.max(0, (H - innerWidth / 2.39) / 2);
    const bh = Math.round(full * 0.62 + push * full * 0.38);
    this.barT.style.height = this.barB.style.height = bh + 'px';
    this.fade = Math.max(this.pushT >= 0 ? sm(push) : 0, this.fade - dt / 1.2);
    this.fadeEl.style.opacity = this.fade.toFixed(3);
  }
  private grab() {
    const src = this.pr.renderer.domElement;
    if (this.xf.width !== src.width || this.xf.height !== src.height) { this.xf.width = src.width; this.xf.height = src.height; }
    try { this.xf.getContext('2d')!.drawImage(src, 0, 0); } catch { /* nothing to hold */ }
  }

  // ---------------------------------------------------------------- sound
  private bed(k: string, vol: number, fade = 1.2) {
    const A = G.audio as unknown as { startLoop?: (k: string, b: string, v: number, o: object) => unknown; stopLoop?: (lv: unknown, f: number) => void } | undefined;
    if (!A?.startLoop) return;
    const cur = this.beds.get(k);
    if (vol <= 0) { if (cur) { A.stopLoop!(cur, fade); this.beds.delete(k); } return; }
    if (!cur) { const lv = A.startLoop(k, 'amb', vol, { fadeIn: fade }); if (lv) this.beds.set(k, lv); }
  }
  private ambience(k: LayerKey) {
    const want: Partial<Record<LayerKey, string>> = { store: 'obs_room_hum', lobby: 'hum_fluoro', hotel: 'hum_fluoro', pools: 'water_lap', subway: 'tunnel_air', parking: 'wind' };
    for (const b of ['obs_room_hum', 'hum_fluoro', 'water_lap', 'tunnel_air', 'wind']) if (b !== want[k]) this.bed(b, 0, 1.4);
    if (want[k]) this.bed(want[k]!, k === 'subway' ? 0.3 : 0.22, 1.4);
  }

  // ---------------------------------------------------------------- the title's handles
  /** stop drawing (the hub is up) / start again (back to the menu) */
  pause(on: boolean) {
    if (this.paused === on) return;
    this.paused = on;
    this.root.style.display = on ? 'none' : '';
    document.body.classList.toggle('rl-on', !on);
    const pr = this.pr;
    if (on) {
      pr.eyeCamera = null;
      this.water = null;
      for (const lv of this.beds.values()) { try { (G.audio as unknown as { stopLoop(l: unknown, f: number): void }).stopLoop(lv, 0.6); } catch { /* */ } }
      this.beds.clear();
    } else {
      this.pushT = -1; this.fade = 1; this.last = performance.now();
      this.shownI = -1;
      this.bed('mus_drone', 0.16); this.ambience(SHOTS[this.i].layer);
    }
  }
  /** the way in: the shot pushes forward into black; resolves when it is dark */
  push(): Promise<void> {
    if (this.paused || this.gone) return Promise.resolve();
    this.pushT = 0;
    return new Promise((r) => { this.pushRes = r; setTimeout(r, 2500); });
  }
  get shot() { return this.i; }
  /** dev: jump to a shot, k of the way through it */
  seek(i: number, k = 0.5) { this.i = ((i % SHOTS.length) + SHOTS.length) % SHOTS.length; this.t = SHOTS[this.i].dur * k; this.xfK = 0; this.fade = 0; this.shownI = -1; for (const s of SHOTS) prepNow(s.layer); for (const s of SHOTS) if (s.cast) void summon(s.cast, this.cam); }
  dispose() {
    if (this.gone) return;
    this.pause(true);
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.root.remove();
    document.body.classList.remove('rl-on');
    if (this.water) this.water.removeFromParent();
    disposeCast();
    disposeAll();
    if (import.meta.env.DEV) delete (window as unknown as { __reel?: Reel }).__reel;
  }
  /** is the set for a shot there (tests) */
  ready(i: number) { return !!layer(SHOTS[i].layer)?.ready; }
}
