// THE OPENING (round 29): the story's first two minutes, played once on a new game (and again from Options).
//
//   I    FOUND FOOTAGE   a camcorder in a storeroom after hours, November 1994. Whoever is holding it walks the aisle,
//                        finds a seam of yellow light in the east wall, sets the camera on a shelf, prises the panel off;
//                        behind it, carpet and paper and humming tubes that cannot be there. They pick the camera up and
//                        walk in; the tape tears itself apart.
//   II   THE DESCENT     a hard cut to clean cinema (2.39:1, graded, grain): a slow crane down through the levels, one
//                        stacked under the next, each the game's real level drawn by its own renderer, each with one of
//                        its inhabitants: the endless hallway of Level 0 and the Stalker; the Halcyon's corridor and the
//                        Unclaimed; a whip pan into the Poolrooms and the Lifeguard; under the water into Westgate
//                        station, where the Worm Train comes out of the tunnel; down through the track bed into P-infinity
//                        and the Gaunt Wolf; then black, falling.
//   III  THE BOTTOM      the Meridian Institute of Liminality: the unit wakes on a gurney under the lamp, Dr. Calder leans
//                        in and speaks (the subtitle strip), the wide shot of the bay; then the lab (the title's own rooms).
//
// Drawn by the game's renderer through a perspective camera (the first-person eye's path: the pixel grid, the light
// grid, AO, bloom, haze, the grade), with the camcorder, the letterbox and the lids over it (./screen.ts). Each layer
// is generated and meshed while the one before it plays (./world.ts). Everything on screen is a function of the film's
// clock, so it can be sought (dev: window.__opening.seek(t)). Hold Esc / Space / Enter (or a click, a tap, a pad's
// Start) to skip: one ring fills.
import * as THREE from 'three';
import { G } from '../G';
import { U } from '../../gfx/materials';
import { HumanRig, randomAppearance } from '../../entities/humanRig';
import { calderRig } from '../prologue/calder';
import { CALDER_VOICE } from '../prologue/prologue';
import type { Researcher } from '../../entities/researcher';
import { Screen, type TapeState } from './screen';
import { prep, prepNow, pump, show, tick, layer, disposeAll, panel, slab, waterSheet, openSeam, closeSeam, STORE, ENV, SLAB_D, type LayerKey, type Panel, type Slab } from './world';
import { pollPadSkip } from '../introKit/skip';
import { actor, summon, hideCast, disposeCast, castList, type Actor, type CastKey } from './cast';

type V3 = [number, number, number];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const sm = (k: number) => k * k * (3 - 2 * k);
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out3 = (k: number) => 1 - Math.pow(1 - k, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lv = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** the film's clock: where each part starts */
export const T = {
  walk: 0, seam: 7.4, set: 10.6, pull: 11.4, lift: 18.7, push: 19.5, cut: 23.0,
  lobby: 23.0, slab1: 36.6, hotel: 38.4, pools: 50.6, subway: 62.6, slab2: 75.6, parking: 77.4, dark: 86.2,
  wake: 88.6, wide: 98.6, end: 104.6,
};
export const LENGTH = T.end;


export interface OpeningOpts {
  /** called once it is over (played out or skipped); the caller puts its own screen back */
  onEnd?: (skipped: boolean) => void;
  /** the hub's own lab, for the wake (the unit comes to on Dr. Calder's table); without it, the recovery bay */
  lab?: WakeLab;
}
/** what the title lends the film for its last act: the control room, its table and its camera */
export interface WakeLab {
  /** bring the lab up behind the film (false: it cannot, and the film keeps its own recovery bay) */
  enter(): boolean;
  scene: THREE.Scene;
  /** the table top's centre: the table runs along z, the head end toward -z */
  table: THREE.Vector3;
  /** the lab's canvas (the waking blur goes on it) */
  canvas: HTMLCanvasElement;
  cam(pos: THREE.Vector3, look: THREE.Vector3, fov: number, roll: number): void;
  leave(): void;
}

export class Opening {
  private pr = G.pr;
  private cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 140);
  private scr = new Screen();
  private t = -1.2;
  private raf = 0;
  private last = 0;
  private done = false;
  private paused = false;
  private resolve: (() => void) | null = null;
  readonly finished: Promise<void>;
  // the props and the people
  private panel: Panel;
  private slab: Slab;
  private unit: HumanRig;
  private calder: Researcher;
  private water: THREE.Mesh | null = null;
  // sound
  private beds = new Map<string, { lv: unknown; vol: number }>();
  private cues: { at: number; fn: () => void; done: boolean }[] = [];
  // skip
  private held = 0;
  private holdSrc = new Set<string>();
  private wakeAt = 0;
  private prevLayer: string = '';
  private seamOpen = false;
  private keepCanvas = { z: '', filter: '' };
  private preWait = 0;
  private inAt = 0;

  constructor(private o: OpeningOpts = {}) {
    this.finished = new Promise((r) => { this.resolve = r; });
    this.cam.layers.enable(1);
    document.body.classList.add('op-on', 'noclip-cine');
    const cv = this.pr.renderer.domElement;
    this.keepCanvas = { z: cv.style.zIndex, filter: cv.style.filter };
    // the layers that must be there for the first frame, then the people and the props
    const st = prepNow('store');
    this.panel = panel();
    this.panel.group.position.set(STORE.gap.x - 0.07, 0, STORE.gap.y);
    st.zr.root.add(this.panel.group);
    this.slab = slab();
    this.pr.scene.add(this.slab.group);
    const app = randomAppearance(mulberry(19941114));
    this.unit = new HumanRig({ ...app, hairStyle: 'short', facialHair: 'stubble' }, undefined, { secondary: true });
    this.unit.setOutfit({
      torso: { tex: 'c_shirt_button', color: 0x7d8c9c, sleeve: 'long' }, torsoOuter: { tex: 'c_jacket', color: 0x4c3c2c, sleeve: 'long' },
      legs: { tex: 'c_jeans', color: 0x3c4a64 }, legsKind: 'pants', feet: { tex: 'c_shoes_sneaker', color: 0xd6d0c0 },
    });
    this.pr.scene.add(this.unit.root);
    this.calder = calderRig();
    this.calder.root.visible = false;
    this.pr.scene.add(this.calder.root);
    this.cueSheet();
    this.bindInput();
    if (import.meta.env.DEV) (window as unknown as { __opening: unknown }).__opening = this;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ================================================================== the loop
  private loop = (now: number) => {
    if (this.done) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (!this.paused) this.t += dt;
    this.step(dt);
  };
  /** one frame at the film's clock */
  private step(dt: number) {
    const t = this.t;
    U.uTime.value = performance.now() / 1000;
    this.input(dt);
    this.preload(t, dt);
    this.fire(t);
    if (t < T.wake - 0.6 && this.labTried) this.dropLab();
    const st = this.frame(t, dt);
    if (!this.labOn) {
      const L = layer(st.layer);
      if (L) { tick(dt, this.cam.position, t); }
      this.pr.target.copy(this.cam.position);
      this.pr.updatePlayerView(st.focus ?? this.cam.position);
      this.pr.eyeCamera = this.cam;
      this.pr.render(dt);
    }
    this.scr.tape(this.pr.renderer.domElement, st.tape, t);
    this.scr.subs.update(dt);
    if (t >= T.end && !this.done) this.finish(false);
  }

  // ================================================================== the shots
  /** where everything is at time t; returns the frame's layer, the camcorder and the focus point */
  private frame(t: number, dt: number): { layer: LayerKey; tape: TapeState; focus?: THREE.Vector3 } {
    const tape: TapeState = { tape: 0, glitch: 0, roll: 0, osd: false, clock: 2 * 3600 + 47 * 60 + 12 + Math.max(0, t), scramble: 0 };
    const s = this.scr;
    let lk: LayerKey = 'store';
    let fadeK = 0, fadeWhite = false;
    s.setLids(0);
    this.pr.renderer.domElement.style.filter = '';
    this.slab.group.visible = false;
    hideCast();
    this.unit.root.visible = false;
    this.calder.root.visible = false;
    if (t < T.cut) {
      // ------------------------------------------------------------ I. found footage
      lk = 'store';
      this.layer('store', ENV.store);
      s.setBars(0);
      tape.tape = 1; tape.osd = true;
      this.pr.renderer.domElement.style.filter = 'saturate(.82) contrast(1.04) sepia(.1) brightness(1.14)';
      if (t < 0) { fadeK = 1; tape.glitch = 0.4; }
      else if (t < 0.5) { fadeK = 1 - t / 0.5; tape.roll = (0.5 - t) * 1.6; tape.glitch = 0.5 * (1 - t / 0.5); }
      this.storeShot(t, dt, tape);
    } else if (t < T.dark) {
      // ------------------------------------------------------------ II. the descent
      s.setBars(sm(seg(t, T.cut, T.cut + 0.9)) * 0.25 + 0.75);
      const g = this.descent(t, dt);
      lk = g.layer;
      fadeK = g.fade ?? 0; fadeWhite = !!g.white;
    } else {
      // ------------------------------------------------------------ III. the bottom
      lk = 'store';
      this.layer('store', ENV.bay);
      s.setBars(1);
      const g = this.bottom(t, dt);
      fadeK = g.fade; fadeWhite = !!g.white;
    }
    s.fade(fadeK, fadeWhite);
    return { layer: lk, tape };
  }

  private layer(k: LayerKey, env?: Record<string, unknown>) {
    const tag = k + (env === ENV.bay ? ':bay' : '');
    if (this.prevLayer === tag) return;
    this.prevLayer = tag;
    show(k, env as never);
    // a little more light than the game's own grade: the film must read
    const pr = this.pr;
    pr.zoneFxTarget = { ...pr.zoneFxTarget, exposure: pr.zoneFxTarget.exposure * (k === 'store' && !env ? 1.42 : 1.18), dirt: 0.2 };
    pr.zoneFx = { ...pr.zoneFxTarget };
  }

  private place(p: V3, l: V3, fov: number, roll = 0) {
    if (this.labOn && this.o.lab) { this.o.lab.cam(new THREE.Vector3(...p), new THREE.Vector3(...l), fov, roll); return; }
    const c = this.cam;
    c.position.set(p[0], p[1], p[2]);
    c.up.set(0, 1, 0);
    c.lookAt(l[0], l[1], l[2]);
    if (roll) c.rotateZ(roll);
    this.pr.eyeFov = fov;
  }
  /** a hand holding the camera: a slow drift and a quicker tremor, the step bob when walking */
  private hand(t: number, amp: number, walk = 0): { p: V3; r: number } {
    const n = (f: number, ph: number) => Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 2.31 + ph * 1.7) * 0.3 + Math.sin(t * f * 5.1 + ph * 0.3) * 0.1;
    const bob = walk ? Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.035 * walk : 0;
    return { p: [n(0.9, 1) * 0.03 * amp, n(1.1, 4) * 0.025 * amp - bob, n(0.8, 7) * 0.03 * amp], r: n(0.7, 2) * 0.025 * amp + (walk ? Math.sin(t * Math.PI * 0.9) * 0.012 * walk : 0) };
  }

  // ------------------------------------------------------------------ I
  private storeShot(t: number, dt: number, tape: TapeState) {
    const G0 = STORE.gap, gz = G0.y + 0.5, wallX = G0.x;
    const u = this.unit;
    // the panel and the seam: closed until the pull, out and over after it
    const pk = seg(t, T.pull + 3.4, T.pull + 4.0), fk = seg(t, T.pull + 4.0, T.pull + 4.65);
    const tug = t > T.pull + 2.4 && t < T.pull + 3.4 ? Math.sin(t * 38) * 0.012 * (1 - seg(t, T.pull + 3.2, T.pull + 3.4)) : 0;
    const leaf = this.panel.leaf;
    leaf.position.set(-0.32 * out3(pk) + tug, 0, 0);
    const fall = fk * fk;
    const bounce = t > T.pull + 4.65 ? Math.max(0, Math.sin((t - T.pull - 4.65) * 14) * 0.06 * Math.exp(-(t - T.pull - 4.65) * 6)) : 0;
    leaf.rotation.set(0, 0, 0.1 * out3(pk) + (Math.PI / 2 - 0.1 - 0.012) * fall - bounce);
    const open = t >= T.pull + 3.4;
    leaf.visible = open;
    const st = layer('store')!;
    if (open !== this.seamOpen) { this.seamOpen = open; if (open) openSeam(st.z); else closeSeam(st.z); }
    this.panel.seam.uniforms.uK.value = open ? 0 : 0.55 + Math.sin(t * 9) * 0.1 + (t > T.pull + 2.4 ? 0.5 : 0);
    this.panel.spill.uniforms.uK.value = open ? 0.55 * (1 - fall * 0.4) : 0.18;
    // ---- the people
    if (t < T.set) {
      // POV: the walk down the aisle, then the seam, a slow zoom into it
      const wk = io(seg(t, T.walk + 0.4, T.seam + 0.6));
      const pos: V3 = lv([3.8, 1.52, 7.3], [10.9, 1.5, 7.55], wk);
      const zk = io(seg(t, T.seam + 0.5, T.set - 0.3));
      const h = this.hand(t, 1, t < T.seam + 0.6 ? 1 : 0.2);
      const look: V3 = lv([pos[0] + 4, 1.36, 7.6 + Math.sin(t * 0.6) * 0.6], [wallX, 1.35, gz], sm(seg(t, T.seam - 1.2, T.seam + 0.6)));
      this.place([pos[0] + h.p[0], pos[1] + h.p[1], pos[2] + h.p[2]], look, lerp(56, 24, zk), h.r);
    } else if (t < T.pull) {
      // the camera is put down on the shelf: a swing down and a clunk, the frame settles a little crooked
      const k = io(seg(t, T.set, T.pull));
      const a: V3 = [10.9, 1.5, 7.55], b: V3 = [9.6, 1.08, 5.35];
      const h = this.hand(t, 1.4 * (1 - k), 0);
      const p = lv(a, b, k); p[1] -= Math.sin(k * Math.PI) * 0.2;
      this.place([p[0] + h.p[0], p[1] + h.p[1], p[2] + h.p[2]], lv([wallX, 1.35, gz], [wallX - 0.4, 1.1, gz + 0.3], k), lerp(24, 54, sm(k)), lerp(h.r, 0.06, k));
    } else if (t < T.lift) {
      // the static shot from the shelf: the unit walks into frame, prises the panel off, it falls; the unit looks back
      const lt = t - T.pull;
      const settle = Math.exp(-lt * 7) * Math.sin(lt * 30) * 0.01;
      this.place([9.6, 1.08 + settle, 5.35], [wallX - 0.4, 1.1, gz + 0.3], 54, 0.06);
      u.root.visible = true;
      // walk in from beside the camera (behind and left of frame) to the seam
      const wIn = seg(lt, 0.1, 2.1);
      let px = lerp(9.9, 13.3, io(wIn)), pz = lerp(6.3, gz, io(wIn)), face = Math.atan2(wallX - px, gz - pz), speed = wIn > 0 && wIn < 1 ? 1.1 : 0;
      let action = '', full = '', lookYaw = 0;
      if (lt > 2.1) { action = 'push'; face = Math.PI / 2; }
      // the panel gives: a stumble back and aside
      const back = seg(lt, 3.5, 4.2);
      if (back > 0) { px = lerp(13.3, 12.75, out3(back)); pz = lerp(gz, gz + 1.35, out3(back)); speed = back < 1 ? 1.6 : 0; action = back < 1 ? 'flinch' : ''; }
      // stands and looks in; then over the shoulder at the camera; then comes for it
      if (lt > 5.6) lookYaw = -1.0 * sm(seg(lt, 5.6, 6.1));
      const come = seg(lt, 6.4, 7.3);
      if (come > 0) { px = lerp(12.75, 10.5, io(come)); pz = lerp(gz + 1.35, 6.3, io(come)); face = Math.atan2(9.6 - px, 5.35 - pz); speed = come < 1 ? 1.3 : 0; lookYaw = 0; }
      u.root.position.set(px, 0, pz);
      u.root.rotation.y = face;
      u.update(dt, { speed, action: action as never, full: full as never, lookYaw, actionDur: 1.2, fidget: false, hasPack: false, hasWatch: false } as never);
      if (lt > 5.6 && come <= 0) u.setExpression('surprised');
    } else {
      // picked up (a whip and a blur), then the push through the gap: the tape gives out
      const lk = seg(t, T.lift, T.push);
      const pk2 = seg(t, T.push, T.cut);
      const h = this.hand(t, 1.3 + pk2 * 2.5, pk2 > 0 ? 1.2 : 0);
      let p: V3, l: V3;
      if (lk < 1) { const k = io(lk); p = lv([9.6, 1.1, 5.35], [12.2, 1.55, gz + 0.1], k); l = lv([10.6, 0.6, 7.6], [wallX + 4, 1.45, gz], k); }
      else { const k = pk2; p = [lerp(12.2, 15.6, k * k * 0.6 + k * 0.4), 1.55 - k * 0.05, gz + Math.sin(k * 3) * 0.06]; l = [p[0] + 6, 1.42, gz + 0.2]; }
      this.place([p[0] + h.p[0], p[1] + h.p[1], p[2] + h.p[2]], l, lk < 1 ? lerp(54, 64, lk) : lerp(64, 74, pk2), h.r + (lk < 1 ? Math.sin(lk * Math.PI) * 0.25 : 0));
      // the breakdown
      const gk = seg(t, T.push + 1.3, T.cut - 0.1);
      tape.glitch = lk < 1 ? Math.sin(lk * Math.PI) * 0.35 : gk * gk;
      tape.scramble = gk * 0.9;
      tape.roll = gk > 0.7 ? (t * 2.3) % 1 * (gk - 0.7) * 2 : 0;
      if (t > T.cut - 0.12) this.scr.fade(1, true);
    }
  }

  // ------------------------------------------------------------------ II
  private descent(t: number, dt: number): { layer: LayerKey; fade?: number; white?: boolean } {
    const pr = this.pr;
    if (t < T.slab1) {
      // LEVEL 0: the Endless Hallway, the crane down from the ceiling, the Stalker standing in the hall
      this.layer('lobby');
      const lt = t - T.lobby;
      const k = io(seg(lt, 0, 9.5));
      const p: V3 = [lerp(23.2, 27.5, k), lerp(2.55, 1.45, k), 11.5];
      let l: V3 = [lerp(40, 60, k), lerp(0.4, 1.35, k), 11.5];
      // the stalker steps into the hall and stands; the camera leans in, then tilts down to the carpet and sinks
      const st = this.actor('stalker');
      if (st) {
        st.root.visible = true;
        const wk = seg(lt, 3.2, 6.8);
        st.root.position.set(lerp(41.5, 41.0, wk), 0, lerp(10.4, 11.5, io(wk)));
        st.root.rotation.y = wk < 1 ? Math.atan2(-0.2, 1.8) : -Math.PI / 2;
        (st as Actor & { pose: (t: number, dt: number, p?: string, sp?: number) => void }).pose(lt, dt, wk > 0 && wk < 1 ? 'walk' : lt > 8.5 ? 'watch' : 'still', wk > 0 && wk < 1 ? 0.6 : 0);
      }
      const push = io(seg(lt, 8.5, 11.2));
      p[0] += push * 3.2;
      const down = io(seg(lt, 11.0, 13.6));
      if (down > 0) { p[1] = lerp(1.45, -0.35, down); l = lv(l, [p[0] + 2.2, -6, 11.5], sm(down)); }
      const h = this.hand(t, 0.25);
      this.place([p[0] + h.p[0], p[1] + h.p[1], p[2] + h.p[2]], l, lerp(46, 34, push) + down * 16, h.r * 0.5);
      return { layer: 'lobby', fade: Math.max(1 - seg(lt, 0, 0.35), 0) };
    }
    if (t < T.hotel) {
      // THE SLAB: down through the dark between the levels
      return this.slabShot(t, T.slab1, T.hotel, 'lobby', 'hotel', [27.5 + 3.2 + 2.2, 11.5], [8.6, 9.5], 2.7);
    }
    if (t < T.pools) {
      // THE HALCYON: out of the ceiling at the end of the north corridor; the long push; the Unclaimed; a whip pan
      this.layer('hotel');
      const lt = t - T.hotel;
      const k = io(seg(lt, 0, 3.4));
      const push = io(seg(lt, 2.8, 10.4));
      const p: V3 = [lerp(8.6, 8.6 + 9, push), lerp(2.45, 1.5, k), 9.5];
      const l: V3 = [lerp(12, 40, k), lerp(-1.5, 1.3, k), 9.5];
      const un = this.actor('unclaimed');
      if (un) {
        un.root.visible = true;
        const wk = seg(lt, 3.8, 8.4);
        un.root.position.set(lerp(30.5, 26.5, sm(wk)), 0, lerp(10.2, 9.5, sm(wk)));
        un.root.rotation.y = -Math.PI / 2;
        (un as Actor & { pose: (t: number, dt: number, p?: string) => void }).pose(lt, dt, lt > 8.4 ? 'ring' : 'idle');
      }
      // the whip: a fast pan right
      const w = seg(lt, T.pools - T.hotel - 0.42, T.pools - T.hotel);
      const yaw = w * w * 1.6;
      const fwd = new THREE.Vector3(l[0] - p[0], l[1] - p[1], l[2] - p[2]);
      fwd.applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
      const h = this.hand(t, 0.22);
      this.place([p[0] + h.p[0], p[1] + h.p[1], p[2] + h.p[2]], [p[0] + fwd.x, p[1] + fwd.y, p[2] + fwd.z], lerp(48, 30, push), h.r * 0.4 - w * 0.08);
      return { layer: 'hotel' };
    }
    if (t < T.subway) {
      // THE POOLROOMS: the whip lands on the long hall, low over the water; the Lifeguard rises; the camera dips in
      this.layer('pools');
      const L = layer('pools');
      if (L && !this.water) { this.water = waterSheet(L.z); if (this.water) L.zr.root.add(this.water); }
      const lt = t - T.pools;
      const w = 1 - seg(lt, 0, 0.45);
      const glide = io(seg(lt, 0, 12));
      const p: V3 = [lerp(5.2, 15, glide), lerp(1.15, 0.6, glide), lerp(50.0, 53.4, glide)];
      let l: V3 = [lerp(30, 26, glide), lerp(0.6, 0.4, glide), lerp(54.0, 54.8, glide)];
      const lg = this.actor('lifeguard');
      if (lg) {
        lg.root.visible = true;
        const rk = sm(seg(lt, 4.2, 7.0));
        lg.root.position.set(24, lerp(-2.2, -0.1, rk), 54.8);
        lg.root.rotation.y = -Math.PI / 2;
        lg.pose(lt > 7 ? 0.5 + (lt - 7) : 2 + lt * 0.1, dt);
      }
      const dip = io(seg(lt, 9.6, 12));
      if (dip > 0) { p[1] = lerp(0.55, -0.4, dip); l = lv(l, [p[0] + 3, -3, 54], sm(dip)); }
      const yaw = w * w * 1.2;
      const fwd = new THREE.Vector3(l[0] - p[0], l[1] - p[1], l[2] - p[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      const h = this.hand(t, 0.2);
      this.place([p[0] + h.p[0], p[1] + h.p[1], p[2] + h.p[2]], [p[0] + fwd.x, p[1] + fwd.y, p[2] + fwd.z], 44 + dip * 10, h.r * 0.4 + w * 0.08);
      pr.fx.blink = 0;
      // under: the picture goes blue-green and dark
      return { layer: 'pools', fade: seg(lt, 11.0, 12) * 0.85 };
    }
    if (t < T.slab2) {
      // WESTGATE: the platform's edge, the tunnel mouth; the rumble; the Worm Train; the track bed, and down
      this.layer('subway');
      const lt = t - T.subway;
      const p: V3 = [40.2, 1.32, 47.4];
      let l: V3 = [20, 0.9, 49.2];
      const wt = this.actor('worm');
      const run = seg(lt, 5.2, 9.6);
      if (wt) {
        wt.root.visible = true;
        (wt as Actor & { pose: (t: number, dt: number, x: number, z: number, sp: number) => void }).pose(lt, dt, lerp(-6, 96, run), 49.4, run > 0 && run < 1 ? 102 / 4.4 : 0);
      }
      // the camera follows the train past, shaking
      const shake = Math.max(0, 1 - Math.abs(lt - 7.4) / 2.2);
      if (run > 0) { const hx = lerp(-6, 96, run); l = [lerp(l[0], hx + 4, sm(seg(lt, 5.6, 7.6))), 1.0, 49.2]; }
      const tilt = io(seg(lt, 9.8, 13));
      if (tilt > 0) { p[1] = lerp(1.32, -0.6, io(seg(lt, 10.6, 13))); p[2] = lerp(47.4, 49.0, tilt); l = lv(l, [44, -4, 49.2], tilt); }
      const h = this.hand(t, 0.25 + shake * 3);
      this.place([p[0] + h.p[0], p[1] + h.p[1], p[2] + h.p[2]], l, 50 - shake * 4, h.r * (0.4 + shake));
      return { layer: 'subway', fade: 1 - seg(lt, 0, 0.8) };
    }
    if (t < T.parking) {
      return this.slabShot(t, T.slab2, T.parking, 'subway', 'parking', [44, 49.2], [96.5, 98.5], 4.0);
    }
    // P-INFINITY: down past the sodium lamps; the Gaunt Wolf crossing between the columns; it turns its head
    this.layer('parking');
    const lt = t - T.parking;
    const k = io(seg(lt, 0, 3.6));
    const p: V3 = [96.5, lerp(3.4, 1.05, k), lerp(98.5, 99.2, k)];
    const wolf = this.actor('wolf');
    const cross = seg(lt, 2.0, 7.0);
    if (wolf) {
      wolf.root.visible = true;
      wolf.root.position.set(lerp(99.5, 106.5, cross), 0, lerp(111, 104.5, cross));
      wolf.root.rotation.y = Math.atan2(7, -6.5) - sm(seg(lt, 7.0, 7.6)) * 2.2;
      (wolf as Actor & { pose: (t: number, dt: number, p?: string, sp?: number) => void }).pose(lt, dt, cross > 0 && cross < 1 ? 'walk' : lt > 7.0 ? 'idle' : 'idle', cross > 0 && cross < 1 ? 2.2 : 0);
    }
    const wx = wolf ? wolf.root.position.x : 108, wz = wolf ? wolf.root.position.z : 108;
    const l: V3 = [lerp(106, wx, sm(seg(lt, 1.5, 3))), lerp(0.2, 1.3, k), lerp(104, wz, sm(seg(lt, 1.5, 3)))];
    const push = io(seg(lt, 6.8, 8.6));
    const h = this.hand(t, 0.25);
    this.place([p[0] + h.p[0] + push * 1.2, p[1] + h.p[1], p[2] + h.p[2] + push * 0.9], l, lerp(42, 22, push), h.r * 0.4);
    return { layer: 'parking', fade: lt > 8.6 ? 1 : 0 };
  }

  /** down through a slab: the old level's floor, the interstitial, the new level's ceiling */
  private slabShot(t: number, t0: number, t1: number, from: LayerKey, to: LayerKey, a: [number, number], b: [number, number], ceil: number): { layer: LayerKey; fade?: number } {
    const k = seg(t, t0, t1);
    const S = this.slab;
    S.group.visible = true;
    S.set(0.8 + Math.sin(t * 23) * 0.2 * (Math.sin(t * 3.1) > 0.6 ? 1 : 0));
    // slab-local depth: 0 (the old floor) .. -SLAB_D (the new ceiling); the camera crosses the middle at k = 0.5
    const y = lerp(0.6, -SLAB_D - 0.7, k);
    const first = k < 0.5;
    const at = first ? a : b;
    const base = first ? 0 : ceil + SLAB_D;
    this.layer(first ? from : to);
    S.group.position.set(at[0], base, at[1]);
    const h = this.hand(t, 0.15);
    this.place([at[0] + h.p[0], base + y, at[1] + h.p[2]], [at[0] + 1.4, base + y - 3, at[1] + 0.3], 70, h.r);
    return { layer: first ? from : to, fade: 0 };
  }

  // ------------------------------------------------------------------ III
  /** the lab up behind the film (once, at the wake); null when the film keeps its own recovery bay */
  private labOn = false; private labTried = false;
  private useLab(): WakeLab | null {
    const lab = this.o.lab;
    if (!lab) return null;
    if (!this.labTried) {
      this.labTried = true;
      try { this.labOn = lab.enter(); } catch (e) { console.warn('opening: the lab wake', e); this.labOn = false; }
      if (this.labOn) lab.scene.add(this.unit.root, this.calder.root);
    }
    return this.labOn ? lab : null;
  }
  /** the lab back to the title (the end, or a dev seek back past the wake) */
  private dropLab() {
    if (!this.labTried) return;
    const on = this.labOn;
    this.labTried = false; this.labOn = false;
    if (!on) return;
    this.o.lab!.canvas.style.filter = '';
    this.pr.scene.add(this.unit.root, this.calder.root);
    try { this.o.lab!.leave(); } catch (e) { console.warn('opening: the lab wake', e); }
  }

  private bottom(t: number, dt: number): { fade: number; white?: boolean } {
    const s = this.scr, u = this.unit, c = this.calder;
    if (t < T.wake - 0.6) { this.dropLab(); s.setLids(1); return { fade: 1 }; }
    // the bed: Dr. Calder's own table in the control room (the hub's lab) when it is lent, else the recovery bay's gurney.
    // W(a, sd, y): a along the bed (+ toward the feet), sd across it (+ the side she stands on), y as on the gurney
    const lab = this.useLab();
    if (t < T.wake) { s.setLids(1); return { fade: 1 }; }
    const gx = STORE.gurney.x + 1.0, gz = STORE.gurney.y + 0.5;
    const B = lab?.table, dy = B ? B.y - 0.84 : 0;
    const W = (a: number, sd: number, y: number): V3 => (B ? [B.x - sd, y + dy, B.z + a] : [gx + a, y, gz + sd]);
    const wv = (a: number, sd: number, y: number) => new THREE.Vector3(...W(a, sd, y));
    const blurOn = lab ? lab.canvas : this.pr.renderer.domElement;
    // the unit on its back (the rig lies from its feet: the head at the pillow end, a - 1.55), Calder at its side by the
    // head; in the POV shots the camera is the unit's eyes, so the body is not drawn
    u.root.visible = t >= T.wide;
    u.root.position.copy(wv(0.85, 0, 0.84));
    u.root.rotation.y = B ? 0 : Math.PI / 2;
    u.update(dt, { full: 'lie', speed: 0, fidget: false, hasPack: false, hasWatch: false } as never);
    c.root.visible = true;
    // she comes to the bedside and stands back a little (a mid-shot: the room behind her reads), then, in the wide, her clipboard
    const lean = sm(seg(t, T.wake + 3.6, T.wake + 5.2)) * (1 - sm(seg(t, T.wide + 0.2, T.wide + 1.4)));
    let at = wv(lerp(0.2, -0.25, lean), lerp(2.1, 1.3, lean), 0);
    if (t >= T.wide) at = B ? wv(-0.3, 0.85, 0) : wv(-1.45, -0.75, 0);
    const head = wv(-0.7, 0, 1.12);
    c.root.position.set(at.x, 0, at.z);
    c.root.rotation.y = Math.atan2(head.x - at.x, head.z - at.z);
    c.lookAt(wv(-0.68, 0, 1.12));
    if (t >= T.wide && !c.root.userData.clip) { c.root.userData.clip = 1; try { c.gesture('clipboard'); } catch { /* */ } }
    c.update(dt);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12 * lean, 0, 0));
    (c.j.spine as THREE.Object3D).quaternion.multiply(q);
    if (t < T.wide) {
      // POV: eyes opening on the lamp, the blur clearing, her face coming in over us
      const lt = t - T.wake;
      const blinks = [[0, 1.3], [1.9, 2.25], [3.1, 3.3]];
      let lid = 1;
      for (const [a, b] of blinks) { if (lt >= a && lt < b) { const m = (a + b) / 2; lid = lt < m ? 1 - sm((lt - a) / (m - a)) * (a === 0 ? 0.95 : 1) : sm((lt - m) / (b - m)) * 0.25 + 0.0; } }
      if (lt >= 1.3 && lt < 1.9) lid = 0.05 + Math.sin((lt - 1.3) / 0.6 * Math.PI) * 0.03;
      if (lt >= 2.25 && lt < 3.1) lid = 0.02;
      if (lt >= 3.3) lid = 0;
      s.setLids(lid);
      const blur = Math.max(0, 6 * (1 - seg(lt, 0.6, 4.6)));
      blurOn.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px) brightness(${(1.15 - blur * 0.02).toFixed(2)})` : '';
      const eye = W(-0.68, 0, 1.1);
      const hp = new THREE.Vector3(); (c.j.head as THREE.Object3D).getWorldPosition(hp);
      const look = lv(W(-0.4, -0.1, 3.4), [hp.x, hp.y - 0.12, hp.z], sm(seg(lt, 3.8, 5.6)));
      const h = this.hand(t, 0.35);
      this.place([eye[0], eye[1] + h.p[1] * 0.4, eye[2]], look, 64, h.r * 0.6 + 0.04);
      return { fade: 1 - seg(lt, 0, 0.6) };
    }
    blurOn.style.filter = '';
    const lt = t - T.wide;
    const k = io(seg(lt, 0, 6));
    const h = this.hand(t, 0.12);
    if (B) {
      // the wide: the control room round the table, a slow crane up and back toward the airlock; then the fade into the hub
      this.place([lerp(B.x + 0.3, B.x - 0.25, k) + h.p[0], lerp(1.5, 1.85, k), lerp(2.2, 2.95, k) + h.p[2]], [B.x - 0.05, 1.05, B.z - 0.15], lerp(52, 56, k), h.r * 0.3);
    } else {
      // the wide: the bay from the corner, a slow pull back; then the fade into the lab
      this.place([lerp(gx - 3.4, gx - 4.0, k) + h.p[0], lerp(1.7, 1.95, k), lerp(gz + 3.1, gz + 3.9, k) + h.p[2]], [gx - 0.2, 0.95, gz - 0.1], lerp(44, 50, k), h.r * 0.3);
    }
    return { fade: seg(lt, 4.6, 6.0) };
  }

  // ================================================================== inhabitants (built while the shot before plays)
  private actor(k: string): Actor | null { return actor(k as CastKey); }
  private build(k: string) { void summon(k as CastKey, this.cam); }

  /** what the next shots need, a little at a time while this one plays */
  private preload(t: number, dt: number) {
    const want: [number, LayerKey | string][] = [
      [-9, 'lobby'], [-9, 'stalker'], [2, 'hotel'], [3, 'unclaimed'], [8, 'pools'], [9, 'lifeguard'],
      [T.lobby + 2, 'subway'], [T.lobby + 3, 'worm'], [T.hotel + 1, 'parking'], [T.hotel + 2, 'wolf'],
    ];
    let budget = t < 0 ? 40 : 5;
    for (const [at, k] of want) {
      if (t < at) continue;
      if (['lobby', 'hotel', 'pools', 'subway', 'parking'].includes(k)) {
        const L = prep(k as LayerKey);
        if (!L.ready && budget > 0) { const t0 = performance.now(); pump(L, budget); budget -= performance.now() - t0; }
      } else void this.build(k);
    }
    // the pre-roll waits in black until the first layers and the stalker are in
    if (t < 0 && this.t > -0.05) {
      this.preWait += dt;
      if (!layer('lobby')?.ready && this.preWait < 2.5) this.t = -0.05;
    }
  }

  // ================================================================== sound
  private sfx(k: string, v = 0.6, r = 1) { try { G.audio?.flat?.(k, 'sfx', v, r); } catch { /* no audio */ } }
  private bed(k: string, vol: number, fade = 0.8) {
    const A = G.audio as unknown as { startLoop?: (k: string, b: string, v: number, o: object) => unknown; stopLoop?: (lv: unknown, f: number) => void; ctx?: AudioContext } | undefined;
    if (!A?.startLoop) return;
    const cur = this.beds.get(k);
    if (vol <= 0) { if (cur) { A.stopLoop!(cur.lv, fade); this.beds.delete(k); } return; }
    if (!cur) { const lv = A.startLoop(k, 'amb', vol, { fadeIn: fade }); if (lv) this.beds.set(k, { lv, vol }); return; }
    const g = (cur.lv as { gain?: GainNode }).gain;
    if (g && A.ctx) g.gain.setTargetAtTime(vol, A.ctx.currentTime, fade / 3);
    cur.vol = vol;
  }
  private cue(at: number, fn: () => void) { this.cues.push({ at, fn, done: false }); }
  private fire(t: number) { for (const c of this.cues) if (!c.done && t >= c.at) { c.done = true; if (t - c.at < 0.5) c.fn(); } }
  private cueSheet() {
    const c = (at: number, fn: () => void) => this.cue(at, fn);
    // I: the tape
    c(-0.6, () => { this.sfx('tape_stop', 0.4, 1.4); this.sfx('static_burst', 0.3); });
    c(0.0, () => { this.bed('hum_fluoro', 0.32); this.bed('computer_hum', 0.08); this.sfx('click', 0.5, 0.8); });
    for (let i = 0; i < 10; i++) c(0.6 + i * 0.72, () => this.sfx('step_linoleum', 0.32, 0.95 + Math.random() * 0.1));
    c(3.5, () => this.sfx('breath', 0.22));
    c(T.seam - 0.4, () => { this.bed('seam_drone', 0.12, 2); this.sfx('fluoro_tick', 0.4); });
    c(T.seam + 1.2, () => this.sfx('flicker_buzz', 0.25));
    c(T.set + 0.55, () => { this.sfx('metal_clank', 0.55); this.sfx('plastic_tap', 0.4); });
    for (let i = 0; i < 4; i++) c(T.pull + 0.4 + i * 0.5, () => this.sfx('step_linoleum', 0.28));
    c(T.pull + 2.3, () => this.sfx('scrape_wall', 0.55));
    c(T.pull + 2.8, () => this.sfx('drywall_wheeze', 0.5));
    c(T.pull + 3.4, () => { this.sfx('wood_creak', 0.6); this.sfx('dmg_crumble', 0.4); this.bed('intro_hum', 0.42, 0.4); this.bed('seam_drone', 0.3, 0.6); });
    c(T.pull + 4.62, () => { this.sfx('body_thud', 0.8); this.sfx('dmg_debris_wood', 0.5); });
    c(T.pull + 5.7, () => this.sfx('breath', 0.35));
    c(T.lift + 0.1, () => { this.sfx('cloth', 0.5); this.sfx('plastic_tap', 0.4); });
    for (let i = 0; i < 5; i++) c(T.push + 0.2 + i * 0.6, () => this.sfx(i < 2 ? 'step_linoleum' : 'step_wetcarpet', 0.34));
    c(T.push + 1.4, () => { this.bed('static', 0.18, 0.5); this.sfx('holo_glitch', 0.4); });
    c(T.push + 2.4, () => { this.sfx('static_burst', 0.6); this.sfx('band_glitch', 0.4); });
    c(T.cut - 0.35, () => { this.sfx('tape_stop', 0.7); this.sfx('seam_through', 0.6); });
    // II: the cut to cinema
    c(T.cut, () => {
      for (const k of ['hum_fluoro', 'computer_hum', 'static', 'seam_drone']) this.bed(k, 0, 0.08);
      this.sfx('intro_sting', 0.6); this.bed('intro_hum', 0.5, 0.3); this.bed('mus_drone', 0.32, 1.5);
    });
    c(T.lobby + 3.2, () => this.sfx('stammer_step', 0.25, 0.8));
    c(T.lobby + 7.0, () => this.sfx('dread_hit', 0.5));
    c(T.lobby + 8.6, () => this.sfx('mimic_call', 0.35, 0.9));
    c(T.slab1, () => { this.bed('intro_hum', 0, 1); this.sfx('vx_fall_wind', 0.45); this.sfx('drip', 0.4); this.bed('drone_bed', 0.25, 0.5); });
    c(T.slab1 + 0.8, () => this.sfx('vent_clank', 0.4, 0.7));
    c(T.hotel, () => { this.bed('mus_muzak', 0.14, 1.2); this.bed('drone_bed', 0.12, 1.5); });
    c(T.hotel + 3.8, () => this.sfx('swivel_skitter', 0.35, 0.8));
    c(T.hotel + 7.4, () => this.sfx('dread_swell', 0.45));
    c(T.hotel + 9.0, () => this.sfx('phone_ring', 0.3, 0.8));
    c(T.pools - 0.4, () => { this.sfx('whoosh', 0.7, 0.8); this.bed('mus_muzak', 0, 0.3); });
    c(T.pools, () => { this.bed('water_lap', 0.45, 0.4); this.bed('mus_pads', 0.22, 2); });
    c(T.pools + 4.4, () => this.sfx('lifeguard_bubbles', 0.5));
    c(T.pools + 6.2, () => { this.sfx('lifeguard_whistle', 0.5, 0.85); this.sfx('sting_low', 0.45); });
    c(T.pools + 10.6, () => this.sfx('lifeguard_splash', 0.6, 0.8));
    c(T.pools + 11.4, () => { this.bed('water_lap', 0, 0.4); this.bed('mus_pads', 0, 1); this.sfx('vx_hole_wind', 0.3); });
    c(T.subway, () => { this.bed('tunnel_air', 0.45, 0.6); this.bed('mus_drone', 0.25, 1); });
    c(T.subway + 2.2, () => { this.sfx('leviathan_rumble', 0.6); });
    c(T.subway + 4.6, () => { this.sfx('coach_horn', 0.5, 0.62); this.sfx('swivel_skitter', 0.5, 0.6); });
    c(T.subway + 6.4, () => { this.sfx('carriage_glide', 0.8, 0.8); this.sfx('dread_chase', 0.5); });
    c(T.subway + 7.2, () => this.sfx('swivel_skitter', 0.6, 0.7));
    c(T.slab2, () => { this.bed('tunnel_air', 0, 0.8); this.sfx('vx_fall_wind', 0.45); this.sfx('vent_clank', 0.4, 0.6); });
    c(T.parking, () => { this.bed('wind', 0.3, 1); this.bed('mus_drone', 0.3, 1); });
    c(T.parking + 2.4, () => this.sfx('pad', 0.35, 0.8));
    c(T.parking + 5.0, () => this.sfx('hound_huff', 0.45, 0.75));
    c(T.parking + 7.4, () => { this.sfx('dog_growl', 0.6, 0.7); this.sfx('dread_hit', 0.5); });
    c(T.dark, () => { for (const k of ['wind', 'mus_drone', 'drone_bed', 'tunnel_air']) this.bed(k, 0, 0.2); this.sfx('intro_fall', 0.55); this.bed('mus_choir', 0.16, 2); });
    c(T.dark + 0.9, () => this.sfx('heartbeat', 0.5));
    // III: the wake
    c(T.wake - 0.3, () => { this.sfx('wake_gasp', 0.6); this.bed('mus_choir', 0, 2); this.bed('obs_room_hum', 0.28, 1); this.bed('beep_loop', 0.06, 1); });
    c(T.wake + 0.4, () => this.sfx('ix_heart', 0.4));
    c(T.wake + 1.6, () => this.sfx('ix_heart', 0.32));
    c(T.wake + 3.8, () => this.sfx('cloth', 0.35));
    c(T.wake + 4.6, () => this.say('Easy. Stay down a moment.'));
    c(T.wake + 7.4, () => this.say("You came a long way down. You're at the Meridian now."));
    c(T.wide + 0.4, () => this.sfx('paper', 0.35));
    c(T.wide + 3.2, () => this.say('Welcome to the Institute, unit.'));
    c(T.wide + 4.5, () => { this.bed('obs_room_hum', 0, 1.2); this.bed('beep_loop', 0, 1.2); });
  }
  private say(line: string) { this.scr.subs.show('Dr. Calder', line, { voice: CALDER_VOICE, style: 'guard' }); try { this.calder.talk(2.2); } catch { /* */ } }

  // ================================================================== hold to skip
  /** when the current hold began (a release after a full hold skips, however few frames a slow machine drew meanwhile) */
  private holdT0 = 0;
  private press(k: string) { if (!this.holdSrc.size) this.holdT0 = performance.now(); this.holdSrc.add(k); }
  private release(k: string) {
    this.holdSrc.delete(k);
    if (!this.holdSrc.size && this.holdT0 && performance.now() - this.holdT0 >= 1100) this.finish(true);
    if (!this.holdSrc.size) this.holdT0 = 0;
  }
  private keyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.press('k:' + e.key); this.wake(e.key === ' ' ? 'Space' : e.key === 'Enter' ? 'Enter' : 'Esc'); }
    else this.wake('Esc');
  };
  private keyUp = (e: KeyboardEvent) => { this.release('k:' + e.key); };
  private ptrDown = (e: PointerEvent) => { this.press('p:' + e.pointerId); this.wake(matchMedia('(pointer: coarse)').matches ? '' : 'Esc'); };
  private ptrUp = (e: PointerEvent) => { this.release('p:' + e.pointerId); };
  private bindInput() {
    addEventListener('keydown', this.keyDown, true);
    addEventListener('keyup', this.keyUp, true);
    addEventListener('pointerdown', this.ptrDown, true);
    addEventListener('pointerup', this.ptrUp, true);
    addEventListener('pointercancel', this.ptrUp, true);
    addEventListener('blur', () => { this.holdSrc.clear(); this.holdT0 = 0; });
  }
  private wake(key: string) { this.wakeAt = performance.now(); this.scr.setHoldKey(key); this.scr.showHold(true); }
  private input(dt: number) {
    const pad = pollPadSkip();
    if (pad) this.wake('Start');
    let pads = false;
    try { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); pads = !!p && (!!p.buttons[9]?.pressed || !!p.buttons[8]?.pressed); } catch { /* none */ }
    const holding = this.holdSrc.size > 0 || pads;
    // (real time, not the film's capped step: a slow machine still skips after the same hold)
    const now = performance.now(), rdt = Math.min(1, (now - (this.inAt || now)) / 1000);
    this.inAt = now;
    this.held = holding ? this.held + rdt / 1.1 : Math.max(0, this.held - rdt * 2.5);
    if (holding) this.wakeAt = performance.now();
    this.scr.drawRing(this.held);
    if (performance.now() - this.wakeAt > 2600 && this.held <= 0) this.scr.showHold(false);
    if (this.held >= 1) this.finish(true);
  }

  // ================================================================== the end
  /** dev: jump to a moment (layers it needs are built now) */
  seek(t: number) {
    this.t = t;
    for (const c of this.cues) c.done = c.at <= t;
    for (const k of ['lobby', 'hotel', 'pools', 'subway', 'parking'] as LayerKey[]) { const L = prep(k); if (!L.ready) prepNow(k); }
    for (const k of ['stalker', 'unclaimed', 'worm', 'wolf', 'lifeguard']) void this.build(k);
    this.prevLayer = '';
  }
  pause(on = true) { this.paused = on; }
  get time() { return this.t; }
  skip() { this.finish(true); }

  private finish(skipped: boolean) {
    if (this.done) return;
    this.done = true;
    cancelAnimationFrame(this.raf);
    removeEventListener('keydown', this.keyDown, true);
    removeEventListener('keyup', this.keyUp, true);
    removeEventListener('pointerdown', this.ptrDown, true);
    removeEventListener('pointerup', this.ptrUp, true);
    removeEventListener('pointercancel', this.ptrUp, true);
    for (const k of [...this.beds.keys()]) this.bed(k, 0, skipped ? 0.3 : 1.2);
    if (skipped) this.sfx('tape_stop', 0.4, 1.3);
    // tidy the renderer back to how the title found it
    const pr = this.pr;
    pr.eyeCamera = null;
    const cv = pr.renderer.domElement;
    cv.style.zIndex = this.keepCanvas.z; cv.style.filter = this.keepCanvas.filter;
    this.dropLab();
    disposeCast();
    this.unit.root.removeFromParent(); this.calder.root.removeFromParent(); pr.scene.remove(this.slab.group);
    try { this.unit.dispose(); this.calder.dispose(); } catch { /* */ }
    disposeAll();
    // one black frame so nothing of the film is left on the canvas
    try { const r = pr.renderer; r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear(true, true, true); } catch { /* */ }
    this.scr.fade(1);
    setTimeout(() => { this.scr.destroy(); document.body.classList.remove('op-on', 'noclip-cine'); }, 60);
    if (import.meta.env.DEV) delete (window as unknown as { __opening?: unknown }).__opening;
    this.o.onEnd?.(skipped);
    this.resolve?.();
  }
}

function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
