// THE UNIT ITSELF, LIVE (round 45): its real HumanRig in a small lit booth, in the clothes it has on, bleeding, bandaged and
// limping as it is in the world, drawn a few times a second into a little pixel picture (few colours, hard edge, dark
// edge). It stands in a scanner: strong light from the front left, a lamp inside the hood on its face, a bar of light that
// runs down it, and every sore glowing on the body itself. `at` tells where a body part is in the picture; `mid` is the
// height the view is on, `span` how many metres of the unit it holds.
import * as THREE from 'three';
import { G } from '../../game/G';
import { HumanRig, VISOR, type Outfit } from '../../entities/humanRig';
import type { AnimInput } from '../../entities/humanAnim';
import { worldMaterial } from '../../gfx/materials';
import { GLOWU } from '../../gfx/postfx';
import { clamp } from './feel';

const SS = 2, FPS = 14, FOV = 16;
export interface Sore { part: string; k: number; wet: boolean; bad: boolean; hot: boolean }
const LUT = new Uint8Array(4096).map((_, i) => { const l = (i / 1365) * 0.72, x = (l * (2.51 * l + 0.03)) / (l * (2.43 * l + 0.59) + 0.14), s = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(s * 255))); });
const HALF = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, f = i & 1023, v = e === 0 ? f * 2 ** -24 : e === 31 ? 65504 : 2 ** (e - 15) * (1 + f / 1024); HALF[i] = i & 32768 ? 0 : v; }
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

type Unit = NonNullable<typeof G.local>;
export class Figure {
  readonly cv = document.createElement('canvas'); ready = false; yaw = 0; mid = 1.2; sores: Sore[] = []; private rig: HumanRig | null = null; private scene = new THREE.Scene(); private cam: THREE.PerspectiveCamera; private rt: THREE.WebGLRenderTarget; private buf: Uint16Array; private acc = 1; private t = 0; private key = ''; private who = ''; private busy = false; private c: CanvasRenderingContext2D; private v = new THREE.Vector3(); private gone = false;
  /** `outfit`: something other than what it has on; `plain`: no bar of light runs down it */
  constructor(readonly w: number, readonly h: number, readonly span = 1.88, private o: { outfit?: (u: Unit) => Outfit; plain?: boolean } = {}) {
    this.cv.width = w; this.cv.height = h; this.c = this.cv.getContext('2d', { willReadFrequently: true })!; this.cam = new THREE.PerspectiveCamera(FOV, w / h, 0.1, 30); this.rt = new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.buf = new Uint16Array(w * h * SS * SS * 4);
    const sun = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); this.scene.add(l); }; this.scene.add(new THREE.HemisphereLight(0xdfeaf6, 0x3a3634, 0.62)); sun(0xfff2e0, 3.3, -2.3, 1.7, 1.5); sun(0xa8ccff, 0.42, 2.0, 0.3, 1.3); sun(0xe6f6ff, 2.6, 1.3, 1.2, -2.2); sun(0xe6f6ff, 1.6, -1.8, 0.8, -1.6);
  }
  /** a step of its time; a new picture when one is due */
  step(dt: number, u: Unit) {
    this.t += dt; this.acc += dt * FPS; if (this.acc < 1 || this.busy || this.gone) return; const d = Math.min(0.2, this.acc / FPS); this.acc = 0; const rig = this.make(u); this.pose(rig, u, d); void this.shoot(rig);
  }
  private make(u: Unit): HumanRig {
    const who = JSON.stringify(u.app); if (this.rig && who !== this.who) { this.scene.remove(this.rig.root); this.rig.dispose(); this.rig = null; this.key = ''; }
    if (!this.rig) { this.who = who; this.rig = new HumanRig(u.app, worldMaterial({ noVis: true, noFog: true, noGrid: true }), { secondary: true }); this.scene.add(this.rig.root); }
    const o = this.o.outfit?.(u) ?? ((u.rig as HumanRig).outfit as Outfit), k = JSON.stringify(o); if (k !== this.key) { this.key = k; this.rig.setOutfit(o); } return this.rig;
  }
  private pose(rig: HumanRig, u: Unit, dt: number) {
    const I = (u as unknown as { animIn?: AnimInput }).animIn; rig.root.position.set(0, 0, 0); rig.root.rotation.y = this.yaw;
    const own: Partial<AnimInput> = { ...(I ?? {}), speed: 0, stance: 'stand', full: '', action: '', actionT: 0, turn: 0, holding: false, heldL: false, holdingLight: false, twoHanded: false, weapon: 'unarmed', kgR: 0, kgL: 0, hangR: false, hangL: false, lookW: 0, touchW: 0, lean: 0, under: 0, lieIn: undefined, wx: undefined, wy: undefined, wz: undefined, wyaw: undefined, ground: undefined, remote: false, lod: 1, unconscious: false, fidget: true } as Partial<AnimInput>; rig.update(dt, own);
  }
  private async shoot(rig: HumanRig) {
    const r = G.pr.renderer, dist = this.span / 2 / Math.tan((FOV * Math.PI) / 360), cam = this.cam; cam.position.set(0, this.mid + 0.06, dist + 0.1); cam.lookAt(0, this.mid, 0); cam.updateMatrixWorld(true); rig.root.updateMatrixWorld(true);
    const rt0 = r.getRenderTarget(), ac = r.autoClear, a0 = r.getClearAlpha(), c0 = r.getClearColor(new THREE.Color()), gl = GLOWU.uGlowN.value, sh = r.shadowMap.enabled; GLOWU.uGlowN.value = 0; VISOR.uVisor.value = 1; r.autoClear = true; r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); this.busy = true;
    try { r.clear(true, true, true); r.render(this.scene, cam); } finally { GLOWU.uGlowN.value = gl; VISOR.uVisor.value = 0; r.setRenderTarget(rt0); r.setClearColor(c0, a0); r.autoClear = ac; r.shadowMap.enabled = sh; }
    this.marks(rig); try { await r.readRenderTargetPixelsAsync(this.rt, 0, 0, this.w * SS, this.h * SS, this.buf); if (!this.gone) this.paint(); } catch { /* the context went away */ } this.busy = false;
  }
  private spot = new Map<string, [number, number]>(); private high = new Map<string, number>();
  /** how high up a body part is (metres) */
  height(part: string): number { return this.high.get(part) ?? TALL[part.split('_')[0]] ?? 1; }
  private marks(rig: HumanRig) { for (const p of PARTS) { const q = rig.partPoint(p, this.v); if (!q) continue; this.high.set(p, q.y); q.project(this.cam); this.spot.set(p, [(q.x * 0.5 + 0.5) * this.w, (0.5 - q.y * 0.5) * this.h]); } }
  /** where a body part is in the picture */
  at(part: string): [number, number] | null { return this.spot.get(part) ?? null; }
  private paint() {
    const { w, h, buf } = this, im = this.c.createImageData(w, h), d = im.data, on = new Uint8Array(w * h), W = w * SS, L = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, g = 0, b = 0, a = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = (((h - 1 - y) * SS + j) * W + x * SS + i) * 4; if (HALF[buf[k + 3]] < 0.5) continue; R += HALF[buf[k]]; g += HALF[buf[k + 1]]; b += HALF[buf[k + 2]]; a++; } if (a < (SS * SS) / 2) continue; const o = y * w + x; on[o] = 1; L[o * 3] = LUT[Math.min(4095, (R / a) * 1365 | 0)]; L[o * 3 + 1] = LUT[Math.min(4095, (g / a) * 1365 | 0)]; L[o * 3 + 2] = LUT[Math.min(4095, (b / a) * 1365 | 0)]; }
    // what is hurt burns on the body, and the bar of light is somewhere on its way down
    const px = h / this.span, T = this.t, sore = this.sores.map((q) => { const at = this.spot.get(q.part); return at ? { x: at[0], y: at[1], r: px * (0.055 + 0.05 * q.k) * (q.hot ? 1.25 : 1), k: (q.hot ? 1.15 : 0.85) * (q.wet ? 0.8 + 0.2 * Math.sin(T * 7) : 0.9), c: q.bad ? [150, 235, 60] : q.wet ? [255, 40, 24] : [255, 120, 40] } : null; }).filter((q) => !!q), bar = this.o.plain ? -99 : ((T * 0.33) % 1.5) * h * 1.1 - 8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x, p = o * 4; if (!on[o]) { if ((x && on[o - 1]) || (x < w - 1 && on[o + 1]) || (y && on[o - w]) || (y < h - 1 && on[o + w])) { d[p] = 8; d[p + 1] = 10; d[p + 2] = 7; d[p + 3] = 255; } continue; }
      // a crisper picture: detail up against its neighbours, a few steps of tone
      const lf = x && on[o - 1] ? o - 1 : o, up = y && on[o - w] ? o - w : o, B = BAY[(y & 3) * 4 + (x & 3)], sc = Math.max(0, 1 - Math.abs(y - bar) / 2.2) * 0.75 + (y < bar ? Math.max(0, 1 - (bar - y) / 26) * 0.18 : 0); let f = 0, fc = sore[0]?.c; for (const q of sore) { const e = clamp(1.25 - Math.hypot(x - q.x, y - q.y) / q.r) * q.k; if (e > f) { f = e; fc = q.c; } } f = Math.floor(clamp(f) * 5 + 0.5 + B * 0.9) / 5 * 0.86;
      for (let c = 0; c < 3; c++) { const v = L[o * 3 + c]; let s = v + (v - (L[lf * 3 + c] + L[up * 3 + c]) / 2) * 0.22; if (f > 0) { const lum = (L[o * 3] + L[o * 3 + 1] + L[o * 3 + 2]) / 3; s += (fc![c] * (0.55 + lum / 255 * 0.75) - s) * f; } s += (c === 1 ? 235 : 130) * sc; d[p + c] = Math.max(0, Math.min(255, Math.round((s + B * 6) / 12) * 12)); } d[p + 3] = 255;
    }
    this.c.putImageData(im, 0, 0); this.ready = true;
  }
  dispose() { this.gone = true; this.rig?.dispose(); this.rig = null; this.rt.dispose(); }
}
const PARTS = ['head', 'neck', 'torso_u', 'torso_l', 'groin', 'uarm_l', 'uarm_r', 'farm_l', 'farm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'shin_l', 'shin_r', 'foot_l', 'foot_r'];
/** about how high each stands, till the rig has said */
const TALL: Record<string, number> = { head: 1.62, neck: 1.48, torso: 1.2, groin: 0.92, uarm: 1.3, farm: 1.08, hand: 0.88, thigh: 0.7, shin: 0.32, foot: 0.06 };
