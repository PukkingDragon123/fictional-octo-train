// FLOATING IN THE ROOM (round 43): small real item models hanging over things in the world with a number under each:
// what a building site still wants, what a crate has of it, the tool a finished heap is waiting for. A caller puts what
// it wants shown every frame between begin() and end(); whatever is not asked for again shrinks away.
import * as THREE from 'three';
import { G } from '../../game/G';
import { makeItemObj, stout } from '../../craft/fpKit';
import { worldMaterial } from '../../gfx/materials';
import { Spring } from './held';
import { LAYER } from './ink';

interface F { g: THREE.Group; el: HTMLDivElement; x: Spring; y: Spring; z: Spring; s: Spring; tx: number; ty: number; tz: number; size: number; on: boolean; text: string; ph: number; spin: number }
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

const floatMat = () => { const m = worldMaterial({ noVis: true, noFog: true, noGrid: true, unlit: true, bldTag: 'float' } as never) as THREE.MeshLambertMaterial; m.color.setScalar(1.7); return m; };

export class Floats {
  private m = new Map<string, F>(); private t = 0; private host: HTMLDivElement | null = null;
  begin() { for (const f of this.m.values()) f.on = false; }
  put(id: string, key: string, x: number, y: number, z: number, size: number, text: string, cls = '') {
    let f = this.m.get(id);
    if (!f) {
      if (!this.host) { this.host = document.createElement('div'); this.host.className = 'bp-world'; document.body.appendChild(this.host); }
      const o = makeItemObj(key, floatMat()), g = new THREE.Group(); stout(o.outer); const b = new THREE.Box3().setFromObject(o.outer), c = b.getCenter(new THREE.Vector3()); o.outer.position.sub(c); g.add(o.outer); g.userData.r = b.getSize(new THREE.Vector3()).length() / 2 || 0.1;
      g.traverse((q) => q.layers.enable(LAYER.LIVE)); G.pr.scene.add(g); const el = document.createElement('div'); el.className = 'bp-n'; this.host.appendChild(el);
      this.m.set(id, (f = { g, el, x: new Spring(x, 140, 14), y: new Spring(y - 0.5, 130, 9), z: new Spring(z, 140, 14), s: new Spring(0, 220, 13), tx: x, ty: y, tz: z, size, on: true, text: '', ph: Math.random() * 7, spin: 0 }));
    }
    f.on = true; f.tx = x; f.ty = y; f.tz = z; f.size = size; const sig = text + cls; if (sig !== f.text) { f.text = sig; f.el.textContent = text; f.el.className = 'bp-n ' + cls; }
  }
  /** something was put in: it hops */
  kick(id: string) { const f = this.m.get(id); if (f) { f.y.v += 3.4; f.s.v += 3; f.spin += Math.PI * 2; } }
  /** not enough: it shakes its head */
  shake(prefix: string) { for (const [k, f] of this.m) if (k.startsWith(prefix)) { f.x.v += 5; f.s.v += 1.5; } }
  end(dt: number) {
    this.t += dt; const cam = G.pr.camera;
    for (const [k, f] of this.m) {
      f.x.to(f.tx, dt); f.y.to(f.ty + Math.sin(this.t * 2.2 + f.ph) * 0.04, dt); f.z.to(f.tz, dt); f.s.to(f.on ? f.size : 0, dt); f.spin *= Math.exp(-dt * 5);
      if (!f.on && f.s.x < 0.03) { G.pr.scene.remove(f.g); f.el.remove(); this.m.delete(k); continue; }
      f.g.position.set(f.x.x, f.y.x, f.z.x); f.g.scale.setScalar(Math.max(0.001, f.s.x / (2 * f.g.userData.r))); f.g.quaternion.copy(cam.quaternion).multiply(_q.setFromEuler(_e.set(0.75, 0.6 + Math.sin(this.t * 0.9 + f.ph) * 0.35 + f.spin, 0, 'XYZ')));
      _v.copy(f.g.position); const s = G.pr.worldToScreen(_v), px = G.pr.worldToScreen(_v.add(_u.setFromMatrixColumn(cam.matrixWorld, 0))).x - s.x; f.el.style.transform = `translate(-50%, 0) translate(${Math.round(s.x)}px, ${Math.round(s.y + px * f.size * 0.42)}px)`; f.el.style.opacity = f.on && f.text ? '1' : '0';
    }
  }
}
const _u = new THREE.Vector3();
