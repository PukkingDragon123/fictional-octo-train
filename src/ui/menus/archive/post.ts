// THE POST THE PHOTOGRAPHS HANG ON (round 43): an old timber at the picture's edge, before an inhabitant's scene. It
// slides in from the side when the camera has arrived.
import * as THREE from 'three';
import { slid } from './frame';
import { FacetBuilder, at, cbox, prism } from '../monitor/props';
import type { FMats } from '../scene/pixtex';
import { nodeU, webTree } from './webmat';

export class Post {
  readonly g = new THREE.Group(); private u = nodeU(); private s = 0; on = false;
  constructor(mats: FMats) {
    const b = new FacetBuilder(); b.add('wood', cbox(0.15, 2.4, 0.09, 0.012), 0xa0744a, at(0, 0, 0), { rep: 0.35 }); for (const [y, h] of [[0.86, 0.03], [-0.72, 0.03]]) { b.add('metal', cbox(0.17, h * 2, 0.11, 0.006), 0x8a8478, at(0, y, 0)); for (const x of [-0.05, 0.05]) b.add('metal', prism(0.012, 0.014, 6), 0xc8c0a8, at(x, y, 0.06, Math.PI / 2)); } b.add('wood', cbox(0.02, 0.5, 0.012, 0.003), 0x5a3a22, at(0.03, 0.3, 0.043)); b.add('wood', cbox(0.014, 0.34, 0.012, 0.003), 0x5a3a22, at(-0.04, -0.3, 0.043)); this.g.add(b.build(mats)); webTree(this.g, this.u); this.g.visible = false; this.u.uRim.value.setHex(0x806040).multiplyScalar(0.3);
  }
  tick(dt: number, cam: THREE.PerspectiveCamera, on: boolean) { this.s += ((on ? 1 : 0) - this.s) * (1 - Math.exp(-(on ? 7 : 12) * dt)); this.g.visible = this.s > 0.02; if (!this.g.visible) return; const h = Math.tan((cam.fov * Math.PI) / 360) * 3, k = h / 1.0; this.g.position.set(-h * cam.aspect + (107 / 360) * h - (1 - this.s) * 0.7 * h, (0.44 - slid(cam)) * h, -3).applyQuaternion(cam.quaternion).add(cam.position); this.g.quaternion.copy(cam.quaternion); this.g.scale.setScalar(k); this.u.uLit.value = 0.9; this.u.uFade.value = 1; }
  dispose() { this.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }
}
