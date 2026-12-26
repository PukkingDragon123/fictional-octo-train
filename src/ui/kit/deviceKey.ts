// ONE BUTTON OF A DEVICE (round 50): the wrist terminal's and the field projector's keys: a steel and brass bezel round a
// deep well of black glass (public/models/ui/lkey.glb), the picture standing large in it with a coloured lamp behind. The
// chosen one burns, the others wait half lit; it gives under the finger and rattles when the device is knocked.
import * as THREE from 'three';
import { uiModel, type UiModel } from './uiModel';
import { Spring, clamp } from './feel';
import { iconFrame, iconTurn } from './icons';
import { inkText } from './px';
import { LAMP, well } from './socket';

const K = 0.001, N = 56, FACE = 14.4;
/** a soft round pool of light, white: its material gives it a colour */
let poolT: THREE.CanvasTexture | null = null;
export const pool = () => { if (poolT) return poolT; const h = document.createElement('canvas'); h.width = h.height = 64; const c = h.getContext('2d')!, g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); poolT = new THREE.CanvasTexture(h); poolT.colorSpace = THREE.SRGBColorSpace; return poolT; };
/** a key's own glow: it spills round the bezel and leaves the picture clear, its black outline still black */
let ringT: THREE.CanvasTexture | null = null;
const ring = () => { if (ringT) return ringT; const h = document.createElement('canvas'); h.width = h.height = 64; const c = h.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.03)'); g.addColorStop(0.42, 'rgba(255,255,255,.06)'); g.addColorStop(0.56, 'rgba(255,255,255,.8)'); g.addColorStop(0.75, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); ringT = new THREE.CanvasTexture(h); ringT.colorSpace = THREE.SRGBColorSpace; return ringT; };
/** the model every key is made from */
export const keyModel = () => uiModel('lkey');
const scratch = document.createElement('canvas');

export class DeviceKey {
  readonly g = new THREE.Group(); private s = new Spring(0, 1100, 0.5); private lum = 0.3; private cv = document.createElement('canvas'); private tex: THREE.CanvasTexture; private halo: THREE.Mesh; private was = ''; private t = Math.random() * 9; private lamp: number;
  /** `m` is keyModel()'s; the picture is an icon or a number, `lamp` the colour of the light behind it */
  constructor(m: UiModel, private icon: string | number, lamp?: number) {
    this.lamp = lamp ?? (typeof icon === 'string' ? LAMP[icon] : undefined) ?? 0x1c9cbc; this.g.add(m.part('key')); this.cv.width = this.cv.height = N; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE * K, FACE * K), new THREE.MeshBasicMaterial({ map: this.tex })); face.position.z = 1.25 * K; this.halo = new THREE.Mesh(new THREE.PlaneGeometry(34 * K, 34 * K), new THREE.MeshBasicMaterial({ map: ring(), color: new THREE.Color(this.lamp).lerp(new THREE.Color(0xffffff), 0.15), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.halo.position.z = 4.4 * K; this.g.add(face, this.halo);
  }
  press() { this.s.set(1.5); } shake(k: number) { this.s.kick((Math.random() - 0.5) * k * 10); }
  step(dt: number, on: boolean, hot: boolean, z0: number) {
    this.t += dt; this.s.to = on ? 1 : 0; const d = this.s.step(dt); this.g.position.z = z0 - clamp(d, -0.3, 1.6) * 1.5 * K + (hot && !on ? 0.4 * K : 0); this.lum += ((on ? 1.25 : hot ? 1.05 : 0.85) - this.lum) * Math.min(1, dt * 14); const h = this.halo.material as THREE.MeshBasicMaterial; this.halo.visible = this.lum > 0.88; h.opacity = clamp((this.lum - 0.88) * 0.6) * (0.96 + 0.04 * Math.sin(this.t * 13));
    const f = hot ? iconTurn(this.t) : on ? Math.round(Math.sin(this.t * 0.9) * 0.9) : 0, L = Math.round(this.lum * 8), k = f + ':' + L; if (k === this.was) return; const c = this.cv.getContext('2d')!, dark = clamp((0.92 - this.lum) * 0.5), im = scratch; im.width = im.height = N; const q = im.getContext('2d')!; q.imageSmoothingEnabled = false;
    if (typeof this.icon === 'number') { const n = inkText(String(this.icon), on || hot ? '#fff6dc' : '#c8d4d6', 32), s = inkText(String(this.icon), '#05080a', 32), x = Math.round((N - n.width) / 2), y = Math.round((N - n.height) / 2); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2]]) q.drawImage(s, x + a, y + b); q.drawImage(n, x, y); } else if (!iconFrame(q, this.icon, 48, 2, 2, f)) return;
    if (dark > 0.02) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(6,9,12,${dark.toFixed(2)})`; q.fillRect(0, 0, N, N); q.globalCompositeOperation = 'source-over'; } c.drawImage(well(N, N, this.lamp, this.lum), 0, 0); c.drawImage(im, 0, 0); this.was = k; this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); this.g.removeFromParent(); }
}
