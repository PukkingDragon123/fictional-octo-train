// A LOOSE CONTROL (round 44): one of the UI's small objects (tools/blender/ui/knobs.py) standing by itself on a machine, on
// a short sprung stem: no frame, no well, the thing is the button. It leans from the finger that touches it, goes down into
// its rubber boot, comes back past its place and shakes itself still. The one in use shines, and throws a little of its
// light on the metal round it.
import * as THREE from 'three';
import { Spring, damp, motion } from './feel';
import type { UiModel } from './uiModel';

const K = 0.001, REST = 4;
let haloT: THREE.CanvasTexture | null = null;
/** its light on the case: rings of whole pixels, not a soft blur */
function halo() {
  if (haloT) return haloT; const N = 22, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!, B = [0, 2, 3, 1];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i - N / 2 + 0.5, j - N / 2 + 0.5) / (N / 2), v = Math.max(0, 1 - d) ** 1.4, q = Math.floor(v * 6 + B[(j & 1) * 2 + (i & 1)] / 4) / 6; x.fillStyle = `rgba(255,255,255,${q})`; x.fillRect(i, j, 1, 1); }
  haloT = new THREE.CanvasTexture(c); haloT.magFilter = THREE.NearestFilter; haloT.minFilter = THREE.LinearFilter; haloT.generateMipmaps = false; return haloT;
}

export class Knob {
  readonly g = new THREE.Group(); private top = new THREE.Group(); private z = new Spring(REST, 620, 0.42); private rx = new Spring(0, 260, 0.16); private ry = new Spring(0, 240, 0.16); private mats: THREE.MeshStandardMaterial[] = []; private lamp: THREE.MeshBasicMaterial; private k = 0; private t = Math.random() * 9;
  /** `size` mm at its longest; `tint` what it shines */
  constructor(m: UiModel, readonly icon: string, readonly size: number, tint = 0xffe2a0) {
    const s = size / 20, own = new Map<THREE.Material, THREE.MeshStandardMaterial>(), o = m.part(icon), stem = m.part('stem'); stem.scale.setScalar(Math.max(1, s * 0.86)); this.g.add(stem, this.top); o.scale.setScalar(s); this.top.add(o);
    o.traverse((q) => { const x = q as THREE.Mesh; if (!x.isMesh) return; let c = own.get(x.material as THREE.Material); if (!c) { c = (x.material as THREE.MeshStandardMaterial).clone(); c.emissive.set(0xffffff); c.emissiveMap = c.map; c.emissiveIntensity = 0; own.set(x.material as THREE.Material, c); this.mats.push(c); } x.material = c; });
    this.lamp = new THREE.MeshBasicMaterial({ map: halo(), color: tint, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(size * 2.6 * K, size * 2.6 * K), this.lamp); q.position.z = 0.35 * K; q.userData.noShadow = true; this.g.add(q);
  }
  tint(c: number) { this.lamp.color.set(c); }
  /** a finger on it, dx and dy from its middle (-1..1) */
  press(dx = 0, dy = 0) { this.z.v = Math.min(this.z.v, REST); this.z.kick(-125); this.ry.kick(5 + dx * 7); this.rx.kick(-3 - dy * 7); }
  /** something shook the machine */
  shake(k: number) { this.rx.kick((Math.random() - 0.5) * k * 9); this.ry.kick((Math.random() - 0.5) * k * 9); }
  /** `power` 0..1: the machine is on */
  step(dt: number, lit: boolean, hot: boolean, power = 1) {
    this.t += dt; this.z.to = REST + (hot ? 1.6 : 0) + (lit ? 0.8 : 0); this.top.position.z = Math.max(0.5, this.z.step(dt)) * K; const m = motion() > 0.2 ? 1 : 0, live = lit ? m : 0;
    this.top.rotation.x = Math.max(-0.4, Math.min(0.4, this.rx.step(dt))); this.top.rotation.y = Math.max(-0.5, Math.min(0.5, this.ry.step(dt))) + Math.sin(this.t * 1.7) * 0.13 * live;
    const v = power * (lit ? 0.95 + 0.12 * Math.sin(this.t * 3.1) * live : hot ? 0.42 : 0.12); this.k = damp(this.k, v, 14, dt); for (const c of this.mats) c.emissiveIntensity = this.k; this.lamp.opacity = Math.max(0, this.k - 0.16) * 1.15;
  }
  dispose() { for (const c of this.mats) c.dispose(); this.lamp.dispose(); }
}
