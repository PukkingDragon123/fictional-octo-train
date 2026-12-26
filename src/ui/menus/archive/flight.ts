// THE JOURNEY FROM ONE ROOM TO ANOTHER (round 43): down the passage on the right, through the doors at its end, along the
// building's own way there (./tunnel.ts), and in at the front of the next room, where the camera swings into its shot.
//   new Flight(from, to, tunnels, cam, way)     flight.step(dt, cam) -> true when it has landed
import * as THREE from 'three';
import { END, HX0, HX1 } from './place';
import type { LiveSet } from './live';
import { pose, slid, slide, type Pose } from './frame';
import type { Kind, Tunnel } from './tunnel';
import { WING } from './wings';

const CX = (HX0 + HX1) / 2, H = 1.5, MOUTH = 8.6, IN = 1.9;
const P = new THREE.Vector3(), D = new THREE.Vector3(), Q: Pose = { p: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, fov: 38, rise: 0 };
interface K { p: THREE.Vector3; yaw: number; pitch: number; s: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** which way it goes: a neighbour by a corridor or a duct, a distant wing across the great building */
export const wayOf = (from: LiveSet, to: LiveSet, dist: number): Kind => (dist > 5.2 ? 'void' : from.c.wing === to.c.wing && (from.seed + to.seed) % 1 < 0.42 ? 'duct' : 'hall');
/** where the next room stands: ahead, and to the side and the storey the web has it on */
export function placeNext(from: LiveSet, len: number, dx: number, dy: number, out: THREE.Vector3) { const m = Math.hypot(dx, dy) || 1, k = Math.min(1, len / 30); return out.set(from.o.x + CX - IN + (dx / m) * 9 * k, from.o.y + (dy / m) * 8.5 * k, from.o.z + END - len * 0.93 - MOUTH); }
export class Flight {
  t = 0; readonly dur: number; private keys: K[] = []; private L = 0; readonly far: boolean; /** how fast it is being flown (more when the player has already chosen again) */ hurry = 1; private roll: number; private fov0: number; private rise0: number; private doorAt = 0; rush = 0;
  constructor(readonly from: LiveSet, readonly to: LiveSet, readonly tun: Tunnel, cam: THREE.PerspectiveCamera, private aspect: number, dx: number) {
    this.far = tun.kind === 'void'; this.dur = this.far ? 0.98 : 0.74; this.roll = Math.max(-1, Math.min(1, dx / 3)); this.fov0 = cam.fov; this.rise0 = slid(cam); const a = from.o, b = to.o, z0 = a.z + END + 0.02, B0 = new THREE.Vector3(a.x + CX, a.y, z0), B3 = new THREE.Vector3(b.x + IN, b.y, b.z + MOUTH), k = (z0 - B3.z) * 0.42;
    tun.set(WING[from.c.wing], WING[to.c.wing], [B0, B0.clone().add(new THREE.Vector3(0, 0, -k)), B3.clone().add(new THREE.Vector3(0, 0, k)), B3], this.roll * -0.5); tun.g.visible = true;
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'), add = (p: THREE.Vector3, yaw: number, pitch: number) => { const l = this.keys[this.keys.length - 1]; if (l) this.L += l.p.distanceTo(p); this.keys.push({ p: p.clone(), yaw, pitch, s: this.L }); };
    // out of the shot and into the passage: a curve that keeps clear of the wall's corner
    const c0 = cam.position.clone(), n = 7, c1 = new THREE.Vector3(a.x + CX + 0.12, a.y + H, a.z + 1.2), c2 = new THREE.Vector3(a.x + CX, a.y + H, a.z - 4.2); for (let i = 0; i < n; i++) { const u = i / n, r = 1 - u; P.set(0, 0, 0).addScaledVector(c0, r * r).addScaledVector(c1, 2 * r * u).addScaledVector(c2, u * u); const w = u * u * (3 - 2 * u); add(P, e.y + wrap(-e.y) * Math.min(1, w * 1.5), e.x * (1 - w)); }
    add(c2, 0, 0); this.doorAt = this.L; add(P.set(a.x + CX, a.y + H, z0), 0, 0); const m = this.far ? 26 : 16; for (let i = 1; i <= m; i++) { tun.at(i / m, H, P, D); add(P, Math.atan2(-D.x, -D.z), Math.asin(D.y)); }
    // in at the front, and round into the shot
    pose(to.shot(), b, aspect, Q); const e0 = P.set(b.x + IN, b.y + H, b.z + MOUTH).clone(), e1 = new THREE.Vector3(b.x + IN, b.y + H, (b.z + MOUTH + Q.p.z) / 2 - 0.6), e2 = Q.p.clone(); for (let i = 1; i <= 8; i++) { const u = i / 8, r = 1 - u, w = u * u * (3 - 2 * u); P.set(0, 0, 0).addScaledVector(e0, r * r).addScaledVector(e1, 2 * r * u).addScaledVector(e2, u * u); add(P, Q.yaw * w, Q.pitch * w); }
  }
  /** where along the way at a moment: off with a kick, flat out, and a long glide to a stop */
  private ease(u: number) { const a = 0.3; return u < a ? (0.36 * (u / a) ** 2.2) : 0.36 + 0.64 * (1 - (1 - (u - a) / (1 - a)) ** 2.35); }
  step(dt: number, cam: THREE.PerspectiveCamera): boolean {
    this.t += (dt * this.hurry) / this.dur; const u = Math.min(1, this.t), s = this.ease(u) * this.L, v = (this.ease(Math.min(1, u + 0.01)) - this.ease(Math.max(0, u - 0.01))) * 50; let i = 1; while (i < this.keys.length - 1 && this.keys[i].s < s) i++; const A = this.keys[i - 1], B = this.keys[i], w = B.s > A.s ? (s - A.s) / (B.s - A.s) : 1;
    cam.position.lerpVectors(A.p, B.p, w); const g = Math.sin(Math.min(1, u * 1.06) * Math.PI); cam.position.x += Math.sin(this.t * 41) * 0.018 * g; cam.position.y += Math.sin(this.t * 53) * 0.022 * g; cam.rotation.set(A.pitch + (B.pitch - A.pitch) * w, A.yaw + wrap(B.yaw - A.yaw) * w, -this.roll * 0.3 * g, 'YXZ');
    pose(this.to.shot(), this.to.o, this.aspect, Q); const k = Math.min(1.6, v / 1.6); cam.fov = this.fov0 + (Q.fov - this.fov0) * u + 34 * k * g; slide(cam, this.rise0 + (Q.rise - this.rise0) * u); cam.updateProjectionMatrix(); this.rush = Math.max(0, (k - 0.35) * 0.17 * g); this.from.door = Math.min(1, Math.max(0, (s - this.doorAt * 0.35) / (this.doorAt * 0.75))); if (u >= 1) this.tun.g.visible = false; return u >= 1;
  }
  get u() { return Math.min(1, this.t); }
}
