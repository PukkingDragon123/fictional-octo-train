// THE HAMMER (round 47): three nails through a batten into the board. Each is held between two fingers and set down on its
// pencil cross; then the hammer is drawn back while the button is held, and comes down when it is let go. The striker shows
// how far back it is: let go inside the brass clip (a light tap to start the nail, then a proper blow) and the slug rings
// the bell. Too hard or off the middle and the nail bends; struck on the side it leans to, it comes straight again. One bent
// right over is drawn with the claw and another set in its place.
import * as THREE from 'three';
import { Act, type Ctx, type View } from '../act';
import { part } from '../look';
import { V, near, clamp, clamp01, kit, tool, Gauge, Bender, Chips, mark } from './kit';

const TOP = 0.048, LEN = 0.076, HEAD = 0.0006, SPOTS: [number, number][] = [[-0.031, -0.03], [0.029, -0.002], [-0.016, 0.034]], GRIP = V(0, 0.048, 0.215), YAW = 0.7;
interface Nail { g: THREE.Group; b: Bender; d: number; x: number; z: number; bx: number; bz: number }
export class Nailing extends Act {
  private ham!: THREE.Group; private set!: Ctx['set']; private batten!: THREE.Group; private nails: Nail[] = []; private i = 0; private state: 'set' | 'drive' | 'pull' | 'end' = 'set'; private gauge!: Gauge; private ring!: THREE.Mesh; private chips!: Chips;
  private p = 0; private up = 1; private sw = -1; private p0 = 0; private back = 1; private goal = 0.4; private slug = 0; private slugTo = -1; private bellJ = 0; private aim = V(); private hold0 = true; private T = 0; private jolt = 0; private jv = 0; private stop = 0; private at0 = V(); private drop = 0; private mine = false;   // (the press that takes the work over does not set the nail)
  private fine = 0; private wrist = V();
  begin(c: Ctx) {
    const m = kit('cr_wood_kit'); this.set = c.set; this.g.position.copy(c.at); const b = tool(c.set, m, 'stock'); b.position.y = 0.024; this.batten = tool(c.set, m, 'batten'); this.batten.position.y = TOP; this.g.add(b, this.batten);
    for (const [x, z] of SPOTS) for (const r of [0.8, -0.8]) { const q = mark(0.011, 0.0013, 0x2f2a27, 0.9); q.rotation.z = r; q.position.set(x, TOP + 0.0004, z); this.g.add(q); }
    for (const s of [-1, 1]) { const q = mark(0.0012, 0.116, 0x2f2a27, 0.5); q.position.set(s * 0.0575, 0.0244, 0); this.g.add(q); }
    for (let i = 0; i < 3; i++) this.nails.push(this.nail(m)); this.ham = tool(c.set, m, 'hammer'); this.ham.rotation.order = 'YXZ'; this.g.add(this.ham); this.chips = new Chips(m, 'cutend', 60, [0.004, 0.0012, 0.0018]); this.g.add(this.chips.m);
    const rg = new THREE.RingGeometry(0.0112, 0.0138, 22); rg.rotateX(-Math.PI / 2); this.ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xf3e6c4, transparent: true, depthTest: false })); this.ring.renderOrder = 5; this.ring.raycast = () => {}; this.g.add(this.ring);
    this.gauge = new Gauge(c.hud, m, { striker: [0, 0, 0], striker_slug: [-0.012, 0, 0.002], striker_clip: [-0.012, 0.06, 0.002], striker_bell: [-0.012, 0.19, -0.009] }, -0.372, 0.0, 1.0, 0.3); this.at0.set(...SPOTS[0], 0).set(SPOTS[0][0], TOP, SPOTS[0][1]);
  }
  private nail(m = kit('cr_wood_kit')): Nail { const g = tool(this.set, m, 'nail'), b = new Bender(g, LEN); g.visible = false; this.g.add(g); return { g, b, d: 0, x: 0, z: 0, bx: 0, bz: 0 }; }
  private y(n: Nail) { return TOP + LEN * (1 - n.d) + HEAD - Math.hypot(n.bx, n.bz) * 0.35; }
  private put(n: Nail, y = TOP + LEN * (1 - n.d)) { n.g.position.set(n.x, y, n.z); n.b.bend(n.bx, n.bz, clamp01(n.d)); }
  view(): View { const n = this.nails[Math.min(this.i, 2)], h = this.state === 'set' ? 0.05 : Math.max(0.012, LEN * (1 - n.d) * 0.55), at = this.at0; return { at: V(this.g.position.x + at.x, TOP + h, this.g.position.z + at.z), d: (this.state === 'set' ? 0.45 : this.state === 'end' ? 0.62 : 0.4) + this.p * 0.045, pitch: 0.6 + (this.state === 'end' ? 0.15 : 0), yaw: 0.3, sx: -0.012, sy: -0.012 - this.p * 0.02 }; }
  step(c: Ctx) {
    const dt = this.stop > 0 ? 0 : c.dt; this.stop = Math.max(0, this.stop - c.dt); this.t += dt; this.T += dt; this.gauge.step(c.dt); const show = !c.taken, n = this.nails[Math.min(this.i, 2)], O = this.g.position; this.jv += (-this.jolt * 900 - this.jv * 26) * dt; this.jolt += this.jv * dt; this.batten.position.y = TOP + this.jolt; this.sure = null;
    if (this.state === 'end') { this.rest(c, dt); this.hands(c, n, dt); if (this.T > 0.7) this.done = true; return; }
    const sp = SPOTS[this.i]; this.at0.x = near(this.at0.x, sp[0], 5, dt); this.at0.z = near(this.at0.z, sp[1], 5, dt);
    if (this.state === 'set') {
      // the nail hangs from the fingers over the board and goes where the pointer goes; near its cross it is drawn in
      n.g.visible = this.T > -0.16; const q = c.on(TOP).sub(O), ex = clamp(q.x - sp[0], -0.045, 0.045), ez = clamp(q.z - sp[1], -0.04, 0.04), d = Math.hypot(ex, ez), pull = d < 0.011 * c.ease ? 0.45 : 1; const wx = sp[0] + ex * pull + Math.sin(this.t * 7) * 0.0007, wz = sp[1] + ez * pull + Math.cos(this.t * 5.3) * 0.0007;
      const go = this.T < -0.14 ? 0 : this.T < 0.2 ? 11 : 16; n.x = near(n.x, wx, go, dt); n.z = near(n.z, wz, go, dt); this.drop = near(this.drop, this.T < 0 ? 0 : 1, 9, dt); this.put(n, TOP + LEN + 0.012 + (1 - this.drop) * 0.08 + Math.sin(this.t * 2.4) * 0.0015); this.sure = { p: V(O.x + sp[0], TOP, O.z + sp[1]), down: this.T > 0.4 && Math.hypot(n.x - sp[0], n.z - sp[1]) < 0.002 };
      if (c.hit && this.mine && this.T > 0.12) { const e = Math.hypot(n.x - sp[0], n.z - sp[1]); if (e < 0.03) { this.fine = clamp01(1.15 - e / 0.012 / c.ease); this.marks.push(0.4 + 0.6 * this.fine); n.d = 0.07; n.bx = (n.x - sp[0]) * 0.25; n.bz = (n.z - sp[1]) * 0.25; this.state = 'drive'; this.T = 0; this.p = 0; this.hold0 = false; c.snd('vx_tick', 0.4); c.snd('wood_hit', 0.14); this.goal = 0.4; if (this.fine > 0.95) c.flash(V(O.x + n.x, TOP + 0.004, O.z + n.z), 0.6); } }
    } else if (this.state === 'drive') this.drive(c, n, dt, show);
    else { // bent right over: the claw has it out, and a new one comes to the fingers
      const k = clamp01(this.T / 0.5); n.d = Math.max(0, n.d - dt * 2.4); n.g.position.y = TOP + LEN * (1 - n.d) + k * k * 0.12; n.g.position.x = n.x + k * k * 0.12; n.g.rotation.z = -k * 3; this.aim.set(n.x + 0.02, TOP + 0.02 + k * 0.1, n.z);
      if (k >= 1) { n.g.removeFromParent(); this.nails[this.i] = this.nail(); this.state = 'set'; this.T = -0.1; this.drop = 0; this.nails[this.i].x = sp[0] - 0.24; this.nails[this.i].z = sp[1] + 0.05; }
    }
    this.mine = c.taken; this.rest(c, dt); this.hands(c, n, dt); this.k = clamp01((this.i + Math.min(0.99, n.d)) / 3);
  }
  private drive(c: Ctx, n: Nail, dt: number, show: boolean) {
    const O = this.g.position, hx = n.x + n.bx, hz = n.z + n.bz, y = this.y(n), q = c.on(y).sub(O), ax = clamp(q.x - hx, -0.03, 0.03), az = clamp(q.z - hz, -0.03, 0.03); this.back = Math.min(1, this.back + dt / 0.24);
    this.aim.x = near(this.aim.x, hx + (show ? 0 : ax), 22, dt); this.aim.z = near(this.aim.z, hz + (show ? 0 : az), 22, dt); this.aim.y = near(this.aim.y, y, 22, dt); this.sure = { p: V(O.x + hx, y, O.z + hz), down: this.sw < 0 && this.back >= 1 && this.T > 0.15 && this.p < this.goal };
    if (this.sw >= 0) { this.sw += dt / 0.085; if (this.sw >= 1) this.strike(c, n); return; }
    if (this.back < 1) return; if (c.down && !show && (this.hold0 || c.hit)) { this.hold0 = true; this.p += (this.up * dt) / (0.8 * c.ease) * (this.up > 0 ? 1 : 0.6); if (this.p >= 1) { this.p = 1; this.T = 0; this.up = 0; } if (!this.up && this.T > 0.35) this.up = -1; if (this.p <= 0.2 && this.up < 0) this.up = 1; } else if (this.hold0 && !c.down && this.p > 0.06) { this.sw = 0; this.p0 = this.p; this.hold0 = false; c.snd('ct_swing', 0.4); } else { this.p = near(this.p, show ? 0.3 + Math.sin(this.t * 2.2) * 0.25 : 0, 9, dt); this.up = 1; if (!c.down) this.hold0 = false; }
  }
  private strike(c: Ctx, n: Nail) {
    const O = this.g.position, hx = n.x + n.bx, hz = n.z + n.bz, ex = this.aim.x - hx, ez = this.aim.z - hz, e = Math.hypot(ex, ez), pw = this.p0, off = pw - this.goal, tap = this.goal < 0.6, inn = Math.abs(off) < 0.105, side = clamp01((e - 0.0065 * c.ease) / 0.012), W = V(O.x + hx, this.y(n), O.z + hz);
    this.sw = -1; this.back = 0; this.p = 0; this.up = 1; this.slug = pw; this.jv -= 0.25 + pw * 0.35; const lean = Math.hypot(n.bx, n.bz), clean = inn && side < 0.35;
    if (e > 0.024) { this.marks.push(0.15); c.snd('jn_slip', 0.6); c.kick(0.5); c.punch(0.4); this.chips.add(this.aim.x, TOP + 0.001, this.aim.z); c.dust(W, 6, 0xdcb880, 0.5); this.slugTo = pw * 0.5; return; }   // (wide of it: a dent in the wood)
    n.d += clean ? (tap ? 0.26 : 0.68) : (0.1 + 0.3 * clamp01(pw / Math.max(0.3, this.goal))) * (1 - side * 0.6);
    if (lean > 0.003 && clean) { n.bx *= 0.25; n.bz *= 0.25; } const hard = clamp01((off - 0.105) / 0.3), b = Math.min(0.0135, (hard + side) * 0.0145 * (1 - clamp01(n.d) * 0.5)); if (b > 0.0008) { const l = Math.hypot(ex, ez) || 1, a = Math.random() * 6.28, ux = e > 0.002 ? ex / l : Math.cos(a), uz = e > 0.002 ? ez / l : Math.sin(a); n.bx += ux * b; n.bz += uz * b; }
    const g = clean ? 1 : clamp01(0.75 - Math.abs(off) * 1.1 - side * 0.5); this.marks.push(g); this.slugTo = clean ? 1.16 : pw; this.gauge.jolt(clean ? 1.6 : 0.6); this.stop = clean ? 0.055 : 0.025;
    c.snd('jn_nail', 0.45 + pw * 0.45); c.kick(0.3 + pw * 0.6); c.punch(0.5 + pw * 0.8);
    if (clean) { c.flash(W, tap ? 1 : 1.7); c.spark(this.top(c, W), tap ? 14 : 30, 0xffd88a, 0.55 + pw * 0.4); } else { c.spark(this.top(c, W), 6, 0xe8dcc0, 0.4); if (b > 0.004) c.snd('jn_bent', 0.6); }
    for (let i = 0; i < 4; i++) this.chips.add(n.x + (Math.random() - 0.5) * 0.03, TOP + 0.0012, n.z + (Math.random() - 0.5) * 0.03); this.goal = 0.72; this.T = 0;
    if (Math.hypot(n.bx, n.bz) > 0.021) { this.state = 'pull'; c.snd('tc_creak', 0.45); return; }
    if (n.d >= 0.985) { n.d = 1; n.bx *= 0.12; n.bz *= 0.12; this.put(n); c.snd('craft_thud', 0.4); const dk = mark(0.021, 0.021, 0x3a2512, 0.45); dk.geometry.dispose(); dk.geometry = new THREE.CircleGeometry(0.0106, 18); dk.position.set(n.x, TOP + 0.0003, n.z); this.g.add(dk); this.i++; this.T = -0.28; this.drop = 0; this.state = this.i >= 3 ? 'end' : 'set'; if (this.i < 3) { const s = SPOTS[this.i]; this.nails[this.i].x = s[0] - 0.24; this.nails[this.i].z = s[1] + 0.05; } else { this.gauge.out = true; this.T = 0; } }
  }
  private top(c: Ctx, w: THREE.Vector3) { return c.top.localToWorld(w.clone()); }
  /** the gauge, the ring round the point to strike, the hammer on its way */
  private rest(c: Ctx, dt: number) {
    const N = this.gauge.p, n = this.nails[Math.min(this.i, 2)], drv = this.state === 'drive'; if (this.slugTo >= 0) { this.slug = Math.min(this.slugTo, this.slug + dt * 9); if (this.slug >= this.slugTo) { if (this.slugTo > 1.1) { c.snd('mn_ding', 0.32); this.bellJ = 1; c.kick(0.15); } this.slugTo = -1; } } else this.slug = this.sw < 0 && this.back >= 1 ? Math.max(this.p, this.slug - dt * 2.4) : Math.max(0, this.slug - dt * 2.4);
    N.striker_slug.position.y = this.slug * 0.15; N.striker_clip.position.y = near(N.striker_clip.position.y, (drv ? this.goal : 0.4) * 0.15, 9, dt); this.bellJ = Math.max(0, this.bellJ - c.dt * 1.8); N.striker_bell.rotation.set(Math.sin(this.t * 60) * 0.14 * this.bellJ, 0, Math.cos(this.t * 52) * 0.14 * this.bellJ);
    const hy = this.y(n), ok = Math.hypot(this.aim.x - n.x - n.bx, this.aim.z - n.z - n.bz) < 0.0075; this.ring.visible = drv && this.sw < 0 && this.back > 0.6; this.ring.position.set(n.x + n.bx, hy + 0.001, n.z + n.bz); this.ring.scale.setScalar(1 + (1 - this.p) * 0.35 * (0.6 + 0.4 * Math.sin(this.t * 6))); (this.ring.material as THREE.MeshBasicMaterial).color.setHex(ok ? 0xffe39a : 0xd8d2c4); (this.ring.material as THREE.MeshBasicMaterial).opacity = ok ? 1 : 0.65; if (this.state !== 'set' && this.state !== 'pull') this.put(n);
    // the hammer turns about the hand; it waits a little over the head
    let phi: number; if (this.sw >= 0) phi = (0.16 + this.p0 * 0.92) * (1 - this.sw * this.sw); else { const r = this.back; phi = r < 1 ? 0.3 * Math.sin(Math.min(1, r * 1.15) * Math.PI * 0.62) : 0.28 + this.p * 0.8; if (this.p >= 1) phi += Math.sin(this.t * 50) * 0.012; }
    const lift = this.state === 'set' || this.state === 'end' ? 1 : 0; this.wrist.y = near(this.wrist.y, lift, 7, dt); const tgt = this.state === 'set' ? _a.set(this.at0.x + 0.09, TOP + 0.075, this.at0.z + 0.05) : _a.copy(this.aim), H = this.ham; H.rotation.set(phi + this.wrist.y * 0.35, YAW, 0); _b.copy(GRIP).applyAxisAngle(V(0, 1, 0), YAW).add(tgt); _b.y += (this.sw >= 0 ? 0 : 0.004 + this.p * 0.035) + this.wrist.y * 0.02; H.position.lerp(_b.sub(_c.copy(GRIP).applyEuler(H.rotation)), this.sw >= 0 || this.back < 1 ? 1 : 1 - Math.exp(-20 * c.dt));
  }
  private hands(c: Ctx, n: Nail, _dt: number) {
    this.ham.updateMatrix(); const O = this.g.position; c.hold(1, V().copy(GRIP).applyMatrix4(this.ham.matrix).add(O), 'grip', 2.5, [0.36, -0.36, -0.06]);
    const held = this.state === 'set' || (this.state === 'drive' && n.d < 0.2); if (held) c.hold(-1, V(O.x + n.x + n.bx * 0.4, n.g.position.y - 0.03, O.z + n.z), 'pinch', 4.0, [-0.36, -0.2, -0.16]); else c.hold(-1, V(O.x - 0.135, 0.03, O.z + 0.062), 'brace', 3.5, [-0.4, -0.34, -0.12]);
  }
  end() { this.gauge?.gone(); }
}
const _a = V(), _b = V(), _c = V();
