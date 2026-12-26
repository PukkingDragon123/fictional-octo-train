import * as THREE from 'three';
import { FEEL } from './feel';

/**
 * Round 42: what is in the hand has weight. A bucket, a fuel can or a lantern hangs by its handle: a real pendulum under
 * the fist, dragged about by the arm and the walk, so it swings, laps ahead when the unit stops and takes its time to
 * settle (a full can slower and wider than an empty bucket). A bat, a torch or a crowbar is gripped: the wrist gives a
 * little to it, by its weight and its length. One per hand; allocation-free.
 */
const H = FEEL.held;
/** things carried by a handle: they hang from the fist whatever the hand does */
const HANG = new Set(['bucket', 'gas_can', 'watering_can', 'kettle', 'lantern', 'toolbox', 'jp_lantern', 'briefcase', 'suitcase', 'basket', 'paint_can', 'propane_tank']);
export const hangs = (key: string) => HANG.has(key);

const _m = new THREE.Matrix4(), _f = new THREE.Vector3(), _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _up = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _t = new THREE.Quaternion();

export class HeldSwing {
  /** hanging things: the weight's place in the world, and where it was */
  private b = new THREE.Vector3(); private o = new THREE.Vector3(); private on = false;
  /** gripped things: wrist give (pitch, yaw) and the fist's last motion */
  private x = 0; private vx = 0; private z = 0; private vz = 0;
  private p = new THREE.Vector3(); private v = new THREE.Vector3(); private yaw = 0;
  constructor(private side: 1 | -1) {}
  reset() { this.on = false; this.x = this.vx = this.z = this.vz = 0; }

  /** g: the held group in the hand; len: handle to the middle of the weight; yaw: the body's */
  update(dt: number, g: THREE.Group, hang: boolean, kg: number, len: number, yaw: number) {
    if (!g.children.length || dt <= 0) { if (this.on || this.x || this.z) { this.reset(); g.quaternion.identity(); } return; }
    g.parent!.updateWorldMatrix(true, false);
    _m.copy(g.parent!.matrixWorld);
    _f.copy(g.position).applyMatrix4(_m);
    if (!this.on || _f.distanceToSquared(this.p) > 1) {
      this.on = true; this.p.copy(_f); this.v.set(0, 0, 0); this.yaw = yaw;
      this.b.set(_f.x, _f.y - len, _f.z); this.o.copy(this.b); this.x = this.z = this.vx = this.vz = 0;
    }
    const h = Math.min(dt, 0.05);
    _w.setFromRotationMatrix(_m);
    if (hang) {
      // a weight on a string (verlet, small steps), slowed by the fist's grip on the handle
      const n = Math.max(1, Math.ceil(h * 120)), s = h / n, L = Math.max(0.12, len) * H.hangLen, keep = Math.exp(-(H.hangDamp / Math.sqrt(1 + kg * 0.25)) * s);
      for (let i = 1; i <= n; i++) {
        const k = i / n, fx = this.p.x + (_f.x - this.p.x) * k, fy = this.p.y + (_f.y - this.p.y) * k, fz = this.p.z + (_f.z - this.p.z) * k;
        const nx = this.b.x + (this.b.x - this.o.x) * keep, ny = this.b.y + (this.b.y - this.o.y) * keep - 9.8 * s * s, nz = this.b.z + (this.b.z - this.o.z) * keep;
        this.o.copy(this.b);
        let dx = nx - fx, dy = ny - fy, dz = nz - fz; const d = Math.hypot(dx, dy, dz) || 1;
        dx *= L / d; dy *= L / d; dz *= L / d;
        // never higher than its limit, and the leg is in the way on the inside
        const c = Math.cos(yaw), sn = Math.sin(yaw), max = H.hangMax * L;
        let lx = c * dx - sn * dz, lz = sn * dx + c * dz;
        const inn = lx * -this.side; if (inn > H.hangLeg * L) lx = -this.side * H.hangLeg * L;
        const hd = Math.hypot(lx, lz); if (hd > max) { lx *= max / hd; lz *= max / hd; }
        dx = c * lx + sn * lz; dz = -sn * lx + c * lz; dy = -Math.sqrt(Math.max(0.01, L * L - lx * lx - lz * lz));
        this.b.set(fx + dx, fy + dy, fz + dz);
      }
      this.p.copy(_f);
      // it turns with the body a beat late
      let dy = yaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * (1 - Math.exp(-7 * h));
      _up.copy(_f).sub(this.b).normalize();
      _q.setFromUnitVectors(_y, _up).multiply(_t.setFromAxisAngle(_y, this.yaw));
      g.quaternion.copy(_w.invert().multiply(_q));
      return;
    }
    // gripped: the end of it wants to stay where it was
    const vx = (_f.x - this.p.x) / h, vy = (_f.y - this.p.y) / h, vz = (_f.z - this.p.z) / h;
    _up.set((vx - this.v.x) / h, (vy - this.v.y) / h, (vz - this.v.z) / h).clampLength(0, 60).applyQuaternion(_w.invert());
    this.v.set(vx, vy, vz); this.p.copy(_f);
    const heavy = Math.min(1, kg * len / 0.9), w = H.gripW * (1 - 0.45 * heavy), give = H.grip * (0.25 + heavy);
    this.vx += (-this.x * w * w - 2 * H.gripZ * w * this.vx + _up.y * give) * h; this.x += this.vx * h;
    this.vz += (-this.z * w * w - 2 * H.gripZ * w * this.vz + _up.x * give * 0.7) * h; this.z += this.vz * h;
    const mx = H.gripMax * (0.3 + 0.7 * heavy);
    this.x = Math.max(-mx, Math.min(mx, this.x)); this.z = Math.max(-mx, Math.min(mx, this.z));
    g.rotation.set(this.x, this.z, 0);
  }
}
