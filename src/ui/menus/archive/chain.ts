// THE CHAINS (round 49): what is out of reach hangs behind two lengths of chain and a padlock; what may be opened keeps one
// slack length across its glass. A chain is its links, each turned a quarter against the last, laid along the curve it
// hangs in; it sways when its socket is struck, draws tight and glows while the hold is on, and when it gives way every
// link goes its own way.
//   chain.set(id, x, y, 'lock' | 'swag' | '')   chain.burst(id)   chain.unlock(id)   chain.tick(dt, t)
import * as THREE from 'three';
import { Many, type Iron } from './iron';
import { sparkMat } from './glow';
import { S } from './rows';

type Kind = 'lock' | 'swag' | '';
interface One { x: number; y: number; k: Kind; a: number; v: number; /** drawn tight 0..1, hot 0..1 */ pull: number; seed: number; on: boolean; lit: number }
interface Bit { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; t: number; hot: number; what: 0 | 1 | 2; s: number }
interface Spark { x: number; y: number; z: number; vx: number; vy: number; t: number; life: number; w: number }
const BAR = new THREE.BoxGeometry(1, 1, 1), SPARKS = 150, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), LS = S * 1.12;
export class Chains {
  readonly g = new THREE.Group(); private one = new Map<string, One>(); private bits: Bit[] = []; private link: Many; private lock: Many; private shackle: Many; private spark = new Many([{ geo: BAR, mat: sparkMat() }], SPARKS); private hot: Spark[] = [];
  constructor(I: Iron, n: number) { this.link = I.many('link', n * 18 + 160); this.lock = I.many('lock', n + 12); this.shackle = I.many('shackle', n + 12); this.g.add(this.link.g, this.lock.g, this.shackle.g, this.spark.g); }
  set(id: string, x: number, y: number, k: Kind) { const o = this.one.get(id); if (o) { o.k = k; o.x = x; o.y = y; } else { let s = 7; for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0; this.one.set(id, { x, y, k, a: 0, v: 0, pull: 0, seed: (s % 97) / 97, on: true, lit: 1 }); } }
  get(id: string) { return this.one.get(id); }
  knock(id: string, v: number) { const o = this.one.get(id); if (o) o.v += v; }
  private fling(x: number, y: number, z: number, k: number, hot: number, what: 0 | 1 | 2, cx: number, cy: number) { const d = Math.hypot(x - cx, y - cy) || 1; this.bits.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(((x - cx) / d) * (90 + Math.random() * 240) * k + (Math.random() - 0.5) * 120, ((y - cy) / d) * 120 * k + 120 + Math.random() * 260 * k, 60 + Math.random() * 260 * k), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: new THREE.Vector3((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24), t: 0, hot, what, s: LS }); }
  /** hot scraps of metal, thrown out from a point */
  private spit(x: number, y: number, n: number, k: number) { for (let i = 0; i < n && this.hot.length < SPARKS; i++) { const a = Math.random() * Math.PI * 2, v = (80 + Math.random() ** 2 * 620) * k; this.hot.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, z: 26 + Math.random() * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 90 * k, t: 0, life: 0.28 + Math.random() * 0.75, w: 1.2 + Math.random() * 1.6 }); } }
  /** all of it gives way */
  burst(id: string, k = 1) { const o = this.one.get(id); if (!o || !o.k) return; this.lay(o, (p) => this.fling(p.x, p.y, p.z, k, o.pull, 0, o.x, o.y)); if (o.k === 'lock') { this.fling(o.x, o.y - 34, 20, k * 0.5, 0, 1, o.x, o.y); this.fling(o.x + 3, o.y - 24, 22, k * 0.8, 0, 2, o.x, o.y); } if (o.pull > 0.5) this.spit(o.x, o.y, 90, 1); else this.spit(o.x, o.y - 30, 14, 0.5); o.k = ''; o.pull = 0; }
  /** its lock springs and drops; a slack length stays */
  unlock(id: string) { const o = this.one.get(id); if (!o || o.k !== 'lock') return; this.burst(id, 0.55); o.k = 'swag'; o.v += 9; }
  /** the places of a chain's links */
  private lay(o: One, f: (p: THREE.Vector3, a: number, i: number) => void) {
    const w = 47 * S; const run = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number, i0: number) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, sw = Math.sin(u * Math.PI) * o.a; P.set(o.x + x0 + (x1 - x0) * u + sw * 5, o.y + y0 + (y1 - y0) * u - sag * 4 * u * (1 - u), 17 + Math.sin(u * Math.PI) * 3); f(P, Math.atan2(y1 - y0 - sag * 4 * (1 - 2 * u), x1 - x0), i0 + i); } };
    if (o.k === 'lock') { const lx = o.a * 7; for (const s of [-1, 1]) run(s * w, 15 * S, lx + s * 5.4 * S, -35 * S, 6 + o.a * s, 8, s < 0 ? 0 : 20); for (const s of [-1, 1]) run(s * w * 0.98, 5 * S, s * w * 0.2 + lx, -19 * S, 3, 0, 40); } else if (o.k === 'swag') { const p = o.pull; run(-w, 3 * S - p * 8, w, 3 * S - p * 8, (25 - p * 21) * S + Math.sin(p * 60) * p * 1.5, Math.round(12 - p * 2), 0); }
  }
  tick(dt: number, t: number) {
    let n = 0, l = 0; for (const o of this.one.values()) {
      o.v += (-o.a * 58 - o.v * 2.6 + Math.sin(t * 0.8 + o.seed * 9) * 0.25) * dt; o.a = Math.max(-1.6, Math.min(1.6, o.a + o.v * dt)); if (!o.k || !o.on) continue; const h = o.pull * o.pull, sh = o.pull > 0.02 ? Math.sin(t * 90 + o.seed) * o.pull * 0.8 : 0; if (o.pull > 0.45 && Math.random() < dt * 60 * (o.pull - 0.35)) this.spit(o.x + (Math.random() < 0.5 ? -1 : 1) * 46 * S, o.y, 2, 0.42);
      this.lay(o, (p, a, i) => { Q.setFromAxisAngle(Z, a); Q2.setFromAxisAngle(X, i % 2 ? 1.25 : 0.12); Q.multiply(Q2); K.setScalar(1000 * LS); p.y += sh * (i % 2 ? 1 : -1); M.compose(p, Q, K); this.link.at(n, M); this.link.light(n++, h * 3.2, h * 0.9, h * 0.12, o.lit); });
      if (o.k === 'lock') { E.set(0.06, o.a * 0.2, o.a * -0.24 + (o.seed - 0.5) * 0.1); Q.setFromEuler(E); K.setScalar(1000 * S * 1.12); P.set(o.x + o.a * 8, o.y - 45 * S, 22); M.compose(P, Q, K); this.lock.at(l, M); this.lock.light(l, 0, 0, 0, o.lit * 1.05); this.shackle.at(l, M); this.shackle.light(l++, 0, 0, 0, o.lit * 1.05); }
    }
    this.bits = this.bits.filter((b) => { b.t += dt; b.v.y -= 1150 * dt; b.p.addScaledVector(b.v, dt); b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; b.p.z = Math.min(b.p.z, 260); return b.t < 1.6; }); let s = l;
    for (const b of this.bits) { Q.setFromEuler(b.r); K.setScalar(1000 * b.s); M.compose(b.p, Q, K); const m = b.what === 0 ? this.link : b.what === 1 ? this.lock : this.shackle, h = b.hot * Math.exp(-b.t * 1.6); if (b.what === 0) { if (n >= m.max) continue; m.at(n, M); m.light(n++, h * 3.2, h * 0.9, h * 0.12, 1.1); } else { if (s >= m.max) continue; m.at(s, M); m.light(s, 0, 0, 0, 1.1); if (b.what === 1) { K.setScalar(0); M.compose(b.p, Q, K); this.shackle.at(s, M); } else { K.setScalar(0); M.compose(b.p, Q, K); this.lock.at(s, M); } s++; } }
    let q = 0; this.hot = this.hot.filter((b) => (b.t += dt) < b.life); for (const b of this.hot) { b.vy -= 900 * dt; const d = Math.exp(-1.7 * dt); b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt; const u = b.t / b.life, v = Math.hypot(b.vx, b.vy); Q.setFromAxisAngle(Z, Math.atan2(b.vy, b.vx)); K.set(b.w + v * 0.028, b.w * (1 - u * 0.5), b.w); P.set(b.x, b.y, b.z); M.compose(P, Q, K); this.spark.at(q, M); this.spark.light(q++, 1, 0.86 - u * 0.5, 0.62 - u * 0.58, 1 - u * u); } this.spark.done(q);
    this.link.done(n); this.lock.done(s); this.shackle.done(s);
  }
  dispose() { this.spark.dispose(); this.link.dispose(); this.lock.dispose(); this.shackle.dispose(); this.g.removeFromParent(); }
}
