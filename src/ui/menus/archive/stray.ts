// WHAT ELSE IS IN THERE (round 41): now and then, in a dead room in view, the tubes cut out; when they catch again
// something dark is crossing it, against the back wall; they cut out once more, and the room is empty.
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import { CELL_ROOMS, ROOMS } from './plan';
import { Kit } from './kit';
import type { Fx } from './fx';
import type { Fly } from './fly';
import type { Power } from './power';
import { snd } from './hud';

export class Stray {
  group = new THREE.Group(); private k: Kit | null = null; private i = -1; private u = 0; private at = 9; private dir = 1; private x0 = 0; private span = 1; private n = 0;
  constructor(readonly mats: FMats, readonly fx: Fx, readonly power: Power, readonly low: boolean) {}
  private figure(): Kit {
    if (this.k) return this.k; const k = (this.k = new Kit(this.mats, this.fx, 40, 4, this.low, [0, 0, 0])); const a = k.unit(['hoodie', 'jeans'], { seed: 90210, at: [0, 0] }); a.fidget = false;
    (a.rig.material as THREE.MeshLambertMaterial).color?.setScalar(0.03); a.g.scale.set(0.94, 1.2, 0.94); this.group.add(k.g); return k;
  }
  tick(dt: number, fly: Fly) {
    if (this.i < 0) {
      this.at -= dt; if (this.at > 0 || fly.d > 46 || fly.d < 8 || fly.speed > fly.d * 0.4) return; const vh = fly.viewH() * 0.42, vw = vh * fly.aspect;
      const l = ROOMS.filter((r) => r.i >= CELL_ROOMS && r.x1 - r.x0 > 4.5 && r.y1 - r.y0 > 2.4 && r.y1 - r.y0 < 6 && Math.abs((r.x0 + r.x1) / 2 - fly.x) < vw && Math.abs((r.y0 + r.y1) / 2 - fly.y) < vh); this.at = 6; if (!l.length) return;
      const r = l[Math.floor(Math.random() * l.length)], k = this.figure(); this.i = r.i; this.u = 0; this.dir = this.n++ % 2 ? -1 : 1; this.span = r.x1 - r.x0 - 0.9; this.x0 = (r.x0 + r.x1) / 2 - (this.dir * this.span) / 2; k.g.position.set(this.x0, r.y0, r.zb + 1.0); k.actors[0].at(0, 0, (this.dir * Math.PI) / 2); k.actors[0].play([{ to: [this.dir * this.span, 0], v: 0.85 }, { wait: 9 }]); k.g.visible = false; snd('flicker_buzz', 0.12 * Math.min(1, 12 / fly.d), 0.8);
    }
    this.u += dt; const k = this.k!, u = this.u, T = this.span / 0.85 - 0.2, on = u > 0.7 && u < 0.7 + T; k.g.visible = on; if (on) k.update(dt, 1);
    const s = Math.sin(Math.floor(u * 17) * 91.7) * 0.5 + 0.5; this.power.mul[this.i] = u < 0.5 ? (s > 0.5 ? 1 : 0.1) : u < 0.8 ? 0 : u < 0.6 + T ? 1.5 + (s > 0.93 ? -1.2 : 0) : u < 1.7 + T ? 0 : s > 0.4 ? 1 : 0.2;
    if (u > 2.4 + T) { this.power.mul[this.i] = 1; this.i = -1; this.at = 16 + Math.random() * 18; }
  }
  dispose() { this.k?.dispose(); this.group.clear(); }
}
