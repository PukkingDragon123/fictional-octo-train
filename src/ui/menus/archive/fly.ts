// FLYING ALONG THE WALL (round 41): the Archive's camera. It looks at the wall square on, from the height of the eye, and
// glides: a drag throws it (with inertia), the wheel goes in at the pointer, WASD and the arrows push it, and a room
// pressed takes it in on one swoop, the lens opening as it arrives. It sways a little, leans with its speed, and the
// pointer turns its head, so the rooms' depth is always felt.
//   fly.drag / wheel / push       the player's hand       fly.to(x, y, d, ms)   a swoop      fly.apply(cam, dt, t)
import type * as THREE from 'three';
import { FIELD } from './plan';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const NEAR = 1.4, FAR = 118;
const inOut = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
/** the lens at a distance: long far out (the wall stands flat and vast), open close in */
export const lens = (d: number) => 50 - 17 * clamp((Math.log(d) - Math.log(5)) / (Math.log(70) - Math.log(5)), 0, 1);

export class Fly {
  x = 0; y = 1.6; d = 60;
  private vx = 0; private vy = 0; private vd = 0;
  private go: { x0: number; y0: number; d0: number; x1: number; y1: number; d1: number; t: number; dur: number; arc: number; done?: () => void } | null = null;
  private keyX = 0; private keyY = 0;
  /** the pointer over the view (-1..1), eased */
  px = 0; py = 0; private ex = 0; private ey = 0;
  /** a turn of the head toward a room's side, radians */
  yaw = 0; private yawE = 0;
  private lean = 0; private kick = 0; private punch = 0;
  aspect = 16 / 9; hPx = 720;
  get moving() { return !!this.go; }
  get speed() { return Math.hypot(this.vx, this.vy); }
  /** metres of wall a pixel covers */
  get mpp() { return (2 * this.d * Math.tan((lens(this.d) * Math.PI) / 360)) / Math.max(1, this.hPx); }
  viewH() { return 2 * this.d * Math.tan((lens(this.d) * Math.PI) / 360); }
  /** how far out to stand so w x h metres of a scene fill the view (a scene plays about two metres and a half inside) */
  fit(w: number, h: number) { let d = 4; for (let i = 0; i < 14; i++) { const t = Math.tan((lens(d) * Math.PI) / 360) * 2; d = Math.max(NEAR, Math.max(h / t, w / t / this.aspect) - 2.4); } return clamp(d, NEAR, FAR); }
  private grip: { x: number; y: number; t: number } | null = null;
  grab(x: number, y: number, t: number) { this.go = null; this.vx = this.vy = 0; this.grip = { x, y, t }; }
  drag(x: number, y: number, t: number) {
    const g = this.grip; if (!g) return;
    const k = this.mpp, dx = -(x - g.x) * k, dy = (y - g.y) * k, dt = Math.max(0.004, (t - g.t) / 1000);
    this.x += dx; this.y += dy;
    this.vx = this.vx * 0.55 + (dx / dt) * 0.45; this.vy = this.vy * 0.55 + (dy / dt) * 0.45;
    this.grip = { x, y, t };
  }
  drop(t: number) { if (this.grip && t - this.grip.t > 90) this.vx = this.vy = 0; this.grip = null; }
  get held() { return !!this.grip; }
  /** the wheel: nx, ny is the pointer in the view (-1..1, up +) */
  private zx = 0; private zy = 0;
  wheel(dy: number, nx: number, ny: number) { this.go = null; this.vd = clamp(this.vd + dy * 0.0042, -4.2, 4.2); this.zx = nx; this.zy = ny; }
  push(x: number, y: number) { this.keyX = x; this.keyY = y; if (x || y) this.go = null; }
  to(x: number, y: number, d: number, ms = 1100, done?: () => void) {
    this.vx = this.vy = this.vd = 0;
    // a long flight pulls back on its way, so the wall streams past instead of smearing
    const L = Math.hypot(x - this.x, y - this.y), mid = Math.max(this.d, d), need = clamp(L * 0.55, 0, 60);
    this.go = { x0: this.x, y0: this.y, d0: this.d, x1: x, y1: y, d1: d, t: 0, dur: ms / 1000, arc: Math.max(0, Math.log(Math.max(mid, need) / mid)), done };
  }
  stop() { this.go = null; this.vx = this.vy = this.vd = 0; }
  /** a jolt (a door slams), a push in (the lights come up) */
  jolt(k: number) { this.kick = Math.max(this.kick, k); }
  lunge(k: number) { this.punch = k; }
  apply(cam: THREE.PerspectiveCamera, dt: number, t: number) {
    const g = this.go;
    if (g) {
      g.t += dt; const u = clamp(g.t / g.dur, 0, 1), e = inOut(u), ox = this.x, oy = this.y;
      this.x = g.x0 + (g.x1 - g.x0) * e; this.y = g.y0 + (g.y1 - g.y0) * e;
      this.d = Math.exp(Math.log(g.d0) + (Math.log(g.d1) - Math.log(g.d0)) * e + Math.sin(u * Math.PI) * g.arc);
      this.vx = (this.x - ox) / Math.max(dt, 0.001); this.vy = (this.y - oy) / Math.max(dt, 0.001);
      if (u >= 1) { this.go = null; this.vx = this.vy = 0; g.done?.(); }
    } else {
      const sp = this.d * 1.35;
      if (this.keyX || this.keyY) { const l = Math.hypot(this.keyX, this.keyY), k = 1 - Math.exp(-dt * 6); this.vx += ((this.keyX / l) * sp - this.vx) * k; this.vy += ((this.keyY / l) * sp - this.vy) * k; }
      if (!this.grip) { const f = Math.exp(-dt * (this.keyX || this.keyY ? 0 : 3.1)); this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= f; this.vy *= f; }
      if (Math.abs(this.vd) > 0.002) {
        const h0 = this.viewH(), d0 = this.d; this.d = clamp(this.d * Math.exp(this.vd * dt), NEAR, FAR); const h1 = this.viewH();
        // the point under the pointer stays under it
        this.x += (this.zx * this.aspect * (h0 - h1)) / 2; this.y += (this.zy * (h0 - h1)) / 2;
        if (this.d === d0) this.vd = 0;
        this.vd *= Math.exp(-dt * 6.5);
      }
    }
    this.x = clamp(this.x, FIELD.x0 - 16, FIELD.x1 + 16); this.y = clamp(this.y, FIELD.y0 - 12, FIELD.y1 + 12);
    const k = 1 - Math.exp(-dt * 4), near = clamp(8 / this.d, 0, 1);
    this.ex += (this.px - this.ex) * k; this.ey += (this.py - this.ey) * k; this.yawE += (this.yaw - this.yawE) * k;
    this.lean += (clamp(-this.vx / Math.max(6, this.d * 1.6), -1, 1) * 0.022 - this.lean) * k;
    this.kick *= Math.exp(-dt * 7); this.punch *= Math.exp(-dt * 2.6);
    const D = this.d * (1 - this.punch * 0.1), sway = 0.018 * Math.min(D, 26);
    const ox = this.ex * D * 0.05 + Math.sin(t * 0.31) * sway * 0.5 - Math.sin(this.yawE) * D * 0.8, oy = this.ey * D * 0.028 + Math.sin(t * 0.43 + 1) * sway * 0.3;
    const jx = Math.sin(t * 71) * this.kick * 0.09, jy = Math.sin(t * 83 + 2) * this.kick * 0.12;
    cam.position.set(this.x + ox + jx, this.y + oy + jy, D * Math.cos(this.yawE));
    cam.lookAt(this.x + ox * 0.12 + jx, this.y + oy * 0.1 + jy * 0.6, -2.2 * near);
    cam.rotation.z += this.lean + jx * 0.05;
    const f = lens(this.d) + this.punch * 7; if (Math.abs(cam.fov - f) > 0.001) cam.fov = f;
    cam.near = Math.max(0.12, D * 0.12 - 0.3); cam.far = D + 60; cam.updateProjectionMatrix();
  }
}
