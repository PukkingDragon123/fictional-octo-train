// THE UNIT ITSELF, LIVE (round 45): its real HumanRig in a small lit booth, in the clothes it has on, bleeding, bandaged and
// limping as it is in the world, drawn a few times a second into a little pixel picture (few colours, hard edge, dark
// outline). `at` tells where a body part is in the picture, so a mark can be put on the very spot that is hurt.
import * as THREE from 'three';
import { G } from '../../game/G';
import { HumanRig, type Outfit } from '../../entities/humanRig';
import type { AnimInput } from '../../entities/humanAnim';
import { worldMaterial } from '../../gfx/materials';
import { GLOWU } from '../../gfx/postfx';

const SS = 2, FPS = 14, FOV = 16;
const LUT = new Uint8Array(4096).map((_, i) => { const l = (i / 1365) * 0.86, x = (l * (2.51 * l + 0.03)) / (l * (2.43 * l + 0.59) + 0.14), s = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(s * 255))); });
const HALF = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, f = i & 1023, v = e === 0 ? f * 2 ** -24 : e === 31 ? 65504 : 2 ** (e - 15) * (1 + f / 1024); HALF[i] = i & 32768 ? 0 : v; }
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

type Unit = NonNullable<typeof G.local>;
export class Figure {
  readonly cv = document.createElement('canvas'); ready = false; yaw = 0; private rig: HumanRig | null = null; private scene = new THREE.Scene(); private cam: THREE.PerspectiveCamera; private rt: THREE.WebGLRenderTarget; private buf: Uint16Array; private acc = 1; private t = 0; private key = ''; private who = ''; private busy = false; private c: CanvasRenderingContext2D; private v = new THREE.Vector3(); private gone = false;
  constructor(readonly w: number, readonly h: number) {
    this.cv.width = w; this.cv.height = h; this.c = this.cv.getContext('2d', { willReadFrequently: true })!; this.cam = new THREE.PerspectiveCamera(FOV, w / h, 0.1, 30); this.rt = new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.buf = new Uint16Array(w * h * SS * SS * 4);
    const sun = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); this.scene.add(l); }; this.scene.add(new THREE.HemisphereLight(0xe6eef6, 0x3a3634, 0.7)); sun(0xfff1dc, 2.3, -1.9, 1.7, 1.5); sun(0xa8c8ff, 0.42, 1.8, 0.4, 1.2); sun(0xffffff, 1.9, 0.9, 1.7, -2.2);
  }
  /** a step of its time; a new picture when one is due */
  step(dt: number, u: Unit) {
    this.t += dt; this.acc += dt * FPS; if (this.acc < 1 || this.busy || this.gone) return; const d = Math.min(0.2, this.acc / FPS); this.acc = 0; const rig = this.make(u); this.pose(rig, u, d); void this.shoot(rig);
  }
  private make(u: Unit): HumanRig {
    const who = JSON.stringify(u.app); if (this.rig && who !== this.who) { this.scene.remove(this.rig.root); this.rig.dispose(); this.rig = null; this.key = ''; }
    if (!this.rig) { this.who = who; this.rig = new HumanRig(u.app, worldMaterial({ noVis: true, noFog: true, noGrid: true }), { secondary: true, hd: true }); this.scene.add(this.rig.root); }
    const o = (u.rig as HumanRig).outfit as Outfit, k = JSON.stringify(o); if (k !== this.key) { this.key = k; this.rig.setOutfit(o); } return this.rig;
  }
  private pose(rig: HumanRig, u: Unit, dt: number) {
    const I = (u as unknown as { animIn?: AnimInput }).animIn; rig.root.position.set(0, 0, 0); rig.root.rotation.y = this.yaw;
    const own: Partial<AnimInput> = { ...(I ?? {}), speed: 0, stance: 'stand', full: '', action: '', actionT: 0, turn: 0, holding: false, heldL: false, holdingLight: false, twoHanded: false, weapon: 'unarmed', kgR: 0, kgL: 0, hangR: false, hangL: false, lookW: 0, touchW: 0, lean: 0, under: 0, lieIn: undefined, wx: undefined, wy: undefined, wz: undefined, wyaw: undefined, ground: undefined, remote: false, lod: 1, unconscious: false, fidget: true } as Partial<AnimInput>; rig.update(dt, own);
  }
  private async shoot(rig: HumanRig) {
    const r = G.pr.renderer, H = 1.88, dist = H / 2 / Math.tan((FOV * Math.PI) / 360), cam = this.cam; cam.position.set(0, 1.08, dist + 0.1); cam.lookAt(0, 0.875, 0); cam.updateMatrixWorld(true); rig.root.updateMatrixWorld(true);
    const rt0 = r.getRenderTarget(), ac = r.autoClear, a0 = r.getClearAlpha(), c0 = r.getClearColor(new THREE.Color()), gl = GLOWU.uGlowN.value, sh = r.shadowMap.enabled; GLOWU.uGlowN.value = 0; r.autoClear = true; r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); this.busy = true;
    try { r.clear(true, true, true); r.render(this.scene, cam); } finally { GLOWU.uGlowN.value = gl; r.setRenderTarget(rt0); r.setClearColor(c0, a0); r.autoClear = ac; r.shadowMap.enabled = sh; }
    this.marks(rig); try { await r.readRenderTargetPixelsAsync(this.rt, 0, 0, this.w * SS, this.h * SS, this.buf); if (!this.gone) this.paint(); } catch { /* the context went away */ } this.busy = false;
  }
  private spot = new Map<string, [number, number]>();
  private marks(rig: HumanRig) { for (const p of PARTS) { const q = rig.partPoint(p, this.v); if (!q) continue; q.project(this.cam); this.spot.set(p, [(q.x * 0.5 + 0.5) * this.w, (0.5 - q.y * 0.5) * this.h]); } }
  /** where a body part is in the picture */
  at(part: string): [number, number] | null { return this.spot.get(part) ?? null; }
  private paint() {
    const { w, h, buf } = this, im = this.c.createImageData(w, h), d = im.data, on = new Uint8Array(w * h), W = w * SS, L = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, g = 0, b = 0, a = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = (((h - 1 - y) * SS + j) * W + x * SS + i) * 4; if (HALF[buf[k + 3]] < 0.5) continue; R += HALF[buf[k]]; g += HALF[buf[k + 1]]; b += HALF[buf[k + 2]]; a++; } if (a < (SS * SS) / 2) continue; const o = y * w + x; on[o] = 1; L[o * 3] = LUT[Math.min(4095, (R / a) * 1365 | 0)]; L[o * 3 + 1] = LUT[Math.min(4095, (g / a) * 1365 | 0)]; L[o * 3 + 2] = LUT[Math.min(4095, (b / a) * 1365 | 0)]; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x, p = o * 4; if (!on[o]) { if ((x && on[o - 1]) || (x < w - 1 && on[o + 1]) || (y && on[o - w]) || (y < h - 1 && on[o + w])) { d[p] = 9; d[p + 1] = 10; d[p + 2] = 12; d[p + 3] = 255; } continue; }
      // a crisper picture: detail up against its neighbours, a few steps of tone, a lit rim at the top left
      const lf = x && on[o - 1] ? o - 1 : o, up = y && on[o - w] ? o - w : o, rim = !(x && on[o - 1]) || !(y && on[o - w]) ? 22 : 0, B = BAY[(y & 3) * 4 + (x & 3)] * 13; for (let c = 0; c < 3; c++) { const v = L[o * 3 + c], s = v + (v - (L[lf * 3 + c] + L[up * 3 + c]) / 2) * 0.55 + rim; d[p + c] = Math.max(0, Math.min(255, Math.round((s + B) / 13) * 13)); } d[p + 3] = 255;
    }
    this.c.putImageData(im, 0, 0); this.ready = true;
  }
  dispose() { this.gone = true; this.rig?.dispose(); this.rig = null; this.rt.dispose(); }
}
const PARTS = ['head', 'neck', 'torso_u', 'torso_l', 'groin', 'uarm_l', 'uarm_r', 'farm_l', 'farm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'shin_l', 'shin_r', 'foot_l', 'foot_r'];
