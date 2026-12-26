// ONE BUTTON OF A DEVICE (round 45): the wrist terminal's and the field projector's keys, a rubber cap in its well with a
// picture (or a number) printed on it, lit from behind while it is on. The model gives the two caps: key0 and key1.
import * as THREE from 'three';
import type { UiModel } from './uiModel';
import { Spring, clamp } from './feel';
import { ICON_FRAMES, iconFrame } from './icons';
import { inkText } from './px';

const K = 0.001;
/** a soft round pool of light, white: its material gives it a colour */
let poolT: THREE.CanvasTexture | null = null;
export const pool = () => { if (poolT) return poolT; const h = document.createElement('canvas'); h.width = h.height = 32; const c = h.getContext('2d')!, g = c.createRadialGradient(16, 16, 4, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); poolT = new THREE.CanvasTexture(h); poolT.colorSpace = THREE.SRGBColorSpace; return poolT; };
const tint = (o: THREE.Object3D, r: number, g: number, b: number) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const q = (m.material = (m.material as THREE.MeshBasicMaterial).clone()); q.color.setRGB(r, g, b); };

/** one button: its cap, its lit cap, and the picture on it */
export class DeviceKey {
  readonly g = new THREE.Group(); private off: THREE.Object3D; private lit: THREE.Object3D; private s = new Spring(0, 1100, 0.5); private cv = document.createElement('canvas'); private tex: THREE.CanvasTexture; private face: THREE.Mesh; private halo: THREE.Mesh; private was = ''; private t = 0;
  constructor(m: UiModel, private icon: string | number, size = 13.2) {
    this.off = m.part('key0'); this.lit = m.part('key1'); this.g.add(this.off, this.lit); this.lit.visible = false; this.cv.width = this.cv.height = 36; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.LinearFilter; this.tex.generateMipmaps = false;
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(size * K, size * K), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true })); this.face.position.set(0, 0.2 * K, 3.45 * K); this.halo = new THREE.Mesh(new THREE.PlaneGeometry(30 * K, 30 * K), new THREE.MeshBasicMaterial({ map: pool(), color: 0xffa848, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.halo.position.z = 3.7 * K; this.g.add(this.halo, this.face);
    this.lit.traverse((o) => tint(o, 1.18, 0.98, 0.66)); this.off.traverse((o) => tint(o, 0.7, 0.73, 0.78));
  }
  press() { this.s.set(1.5); } shake(k: number) { this.s.kick((Math.random() - 0.5) * k * 10); }
  step(dt: number, on: boolean, hot: boolean, z0: number) {
    this.t += dt; this.s.to = on ? 1 : 0; const d = this.s.step(dt); this.g.position.z = z0 - clamp(d, -0.3, 1.6) * 1.7 * K + (hot && !on ? 0.5 * K : 0); this.lit.visible = this.halo.visible = on; this.off.visible = !on; (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.05 * Math.sin(this.t * 13);
    const f = hot ? Math.floor(this.t * 12) % ICON_FRAMES : 0, k = f + (on ? 'l' : hot ? 'h' : ''); if (k === this.was) return; const c = this.cv.getContext('2d')!; c.clearRect(0, 0, 36, 36); if (typeof this.icon === 'number') { const n = inkText(String(this.icon), on ? '#2a1808' : hot ? '#1a1c1e' : '#33383a', 32); c.drawImage(n, Math.round(18 - n.width / 2), Math.round(18 - n.height / 2)); this.was = k; this.tex.needsUpdate = true; } else if (iconFrame(c, this.icon, 32, 0, 0, f)) { this.was = k; this.tex.needsUpdate = true; }
  }
  dispose() { this.tex.dispose(); this.g.removeFromParent(); }
}
