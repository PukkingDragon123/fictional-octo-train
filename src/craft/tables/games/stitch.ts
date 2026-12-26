// STITCHING (round 47): the cloth runs under the needle in time, and the tailor's chalk on it says where a stitch goes: a
// short tick is one press as it comes under the needle, two close together are a quick pair, a long bar is held to its end.
// The beat wheel turns with it: every tooth that comes to the red pointer is a beat, and the bobbin in its middle runs out as
// the seam goes on. On the beat the stitch lies straight and tight; off it, it lies crooked.
import * as THREE from 'three';
import { Act, type Ctx, type View } from '../act';
import { part } from '../look';
import { V, near, clamp01, kit, Gauge, mark, geoOf } from './kit';
import { LEVER_Y, Strand, onMachine, threaded, YARN } from './thread';

const STEP = 0.021, BEAT = 0.6;
/** the seam in beats: when it wants the needle, and for how long */
const SEAM: [number, number][] = [[0, 0], [1, 0], [2, 0], [2.5, 0], [3.5, 0], [4.5, 0], [5.5, 1.5], [8, 0], [8.5, 0], [9.5, 0], [10.5, 0], [11, 0], [12, 2], [15, 0]];
interface Tick { at: number; len: number; st: 0 | 1 | 2; m: THREE.Mesh; good: number }
const CLOTH = [0x5f7088, 0xa08c6c, 0x6c7276, 0xc9bda2, 0x76826a];
export class Stitching extends Act {
  private bed = new THREE.Group(); private ticks: Tick[] = []; private gauge!: Gauge; private beat = -3.2; private dip = 0; private held: Tick | null = null; private heldFor = 0; private last = -9; private th!: THREE.InstancedMesh; private n = 0; private line!: Strand; private sway = 0; private run = 0; private over = -1; private wasB = -9; private feed = 0; private y0 = 0; private col = 0; private mtx = new THREE.Matrix4(); private foot = 0; private off = 0;
  begin(c: Ctx) {
    const m = kit('cr_sew_kit'), p = onMachine(c, [0, 5.6, 0]); this.g.position.copy(p); this.y0 = 0.0046; const tint = CLOTH[[...c.out].reduce((a, ch) => a + ch.charCodeAt(0), 0) % CLOTH.length]; this.col = YARN; const cl = part(m, 'cloth', tint), hm = part(m, 'hem', tint); hm.position.y = 0.0034; this.bed.add(cl, hm); for (const o of [...geoOf(cl), ...geoOf(hm)]) o.castShadow = false;
    for (const [z, x] of [[-0.25, 0.02], [0.262, 0.018]]) { const q = part(m, 'pin'); q.position.set(x, 0.007, z); q.rotation.y = 0.3; this.bed.add(q); }
    const ch = ((tint >> 8) & 255) > 0x84 ? 0x35506e : 0xf4efe2, guide = mark(0.0011, SEAM[SEAM.length - 1][0] * STEP + 0.05, ch, 0.5); guide.position.set(0, this.y0 + 0.0006, (SEAM[SEAM.length - 1][0] * STEP) / 2); this.bed.add(guide);
    for (const [at, len] of SEAM) { const q = mark(len ? 0.0042 : 0.013, len ? len * STEP : 0.0024, ch); q.position.set(0, this.y0 + 0.0009, (at + len / 2) * STEP); this.bed.add(q); this.ticks.push({ at, len, st: 0, m: q, good: 0 }); }
    const sg = new THREE.CapsuleGeometry(0.00125, 0.0072, 2, 6); sg.rotateX(Math.PI / 2); this.th = new THREE.InstancedMesh(sg, new THREE.MeshLambertMaterial({ color: this.col }), 90); this.th.count = 0; this.th.frustumCulled = false; this.th.castShadow = true; this.th.raycast = () => {}; this.bed.add(this.th); this.g.add(this.bed); this.line = new Strand(this.col, 0.0009, 90); this.line.m.position.copy(p).negate(); this.g.add(this.line.m); this.feed = this.beat;
    this.gauge = new Gauge(c.hud, m, { beat: [0, 0, 0], beat_wheel: [0, 0, 0.004], beat_yarn: [0, 0, 0.004], beat_hub: [0, 0, 0.004], beat_pointer: [0, 0.066, 0.004] }, -0.33, 0.1, 1.06, 0.26); for (const o of geoOf(this.gauge.p.beat_yarn)) { o.material = (o.material as THREE.MeshLambertMaterial).clone(); const q = o.material as THREE.MeshLambertMaterial; q.color.setHex(this.col); }
    this.place();
  }
  private place() { this.bed.position.set(this.off, 0, -this.feed * STEP); }
  view(c: Ctx): View { const p = onMachine(c, [0, 5, 0]), k = this.over >= 0 ? 1 : 0; return { at: V(p.x + 0.004, p.y + 0.012, p.z + 0.006 + k * 0.05), d: 0.41 + k * 0.12, pitch: 0.72, yaw: 0.2, sx: 0.012, sy: 0.012 }; }
  step(c: Ctx) {
    this.t += c.dt; this.gauge.step(c.dt); const show = !c.taken, dt = c.dt, end = this.ticks[this.ticks.length - 1], G = this.gauge.p, P = c.set.part;
    if (this.over >= 0) { this.over += dt; this.foot = near(this.foot, 1, 8, dt); this.feed += dt * 2.2 * clamp01(this.over * 3); this.place(); this.machine(c, dt); if (this.over > 0.85) this.done = true; return; }
    const T = BEAT * c.ease; this.run = near(this.run, 1, 3, dt); if (!show) this.beat += (dt / T) * this.run; else this.beat = -1.6 + Math.sin(this.t * 1.6) * 0.5;
    // the feed goes by steps, as a machine's does: most of the way in the first half of each half beat
    const b2 = this.beat * 2, f = b2 - Math.floor(b2); this.feed = near(this.feed, (Math.floor(b2) + clamp01(f * 1.7) ** 0.8) / 2, 40, dt); if (!show && Math.floor(this.beat) !== this.wasB) { this.wasB = Math.floor(this.beat); c.snd('tc_tick', this.beat < -0.5 ? 0.3 : 0.14); this.gauge.jolt(0.12); }
    const next = this.ticks.find((q) => q.st === 0), win = 0.17 * c.ease; this.sure = { p: V(this.g.position.x, 0, this.g.position.z), down: this.held ? this.beat < this.held.at + this.held.len : !!next && this.beat >= next.at - 0.03 }; let press = c.hit && !show;
    if (press) {
      this.dip = 1; c.snd('ct_sew', 0.8); c.kick(0.12); const q = next && Math.abs(this.beat - next.at) < win * 2 ? next : null, e = q ? this.beat - q.at : 0, fine = !!q && Math.abs(e) < win * 0.55;
      if (q) { q.good = fine ? 1 : clamp01(1 - (Math.abs(e) - win * 0.55) / (win * 1.6)); if (q.len) { this.held = q; q.st = 1; this.heldFor = 0; this.last = this.beat; } else this.finish(c, q); this.sew(this.beat, fine ? 0 : e, q.good); if (fine) this.hitFine(c, 0.8); }
      else { this.sew(this.beat, 0.6 * (Math.random() < 0.5 ? -1 : 1), 0); if (this.beat > -0.6 && this.beat < end.at) this.marks.push(0.35); this.sway += 0.004 * (Math.random() < 0.5 ? -1 : 1); }
    }
    if (this.held) { const q = this.held, stop = q.at + q.len; if (this.beat - this.last > 0.24) { this.last += 0.24; this.dip = 1; this.sew(this.last, 0, 1); c.snd('ct_sew', 0.55); c.kick(0.05); } if (!c.down && !show && !press) { const e = Math.abs(this.beat - stop); q.good = Math.min(q.good, clamp01(1.25 - e / (win * 2.2))); this.finish(c, q); if (e < win) this.hitFine(c, 1.2); this.held = null; } else if (this.beat > stop + win) { this.finish(c, q); this.held = null; } }
    if (next && !this.held && this.beat > next.at + next.len + win * 1.5 && next.st === 0) { next.st = 2; this.marks.push(0.2); (next.m.material as THREE.MeshBasicMaterial).color.setHex(0x9a8f80); c.snd('cloth', 0.12); }
    this.k = clamp01(this.beat / (end.at + 0.4)); this.sway = near(this.sway, 0, 5, dt); this.off = near(this.off, this.sway + Math.sin(this.beat * 1.3) * 0.0012, 12, dt); this.place(); this.machine(c, dt);
    G.beat_wheel.rotation.z = this.feedAngle(); const r = 1 - this.k * 0.42; G.beat_yarn.scale.set(r, r, 1); G.beat_yarn.rotation.z = G.beat_hub.rotation.z = -this.beat * 1.7;
    if (this.beat > end.at + 0.55) { this.over = 0; this.gauge.out = true; c.snd('ct_seam', 0.7); c.snd('cloth', 0.35); if (this.good > 0.8) c.flash(onMachine(c, [0, 12, 4]), 1.6); }
  }
  /** a tooth stands under the pointer on every beat, and waits there a moment */
  private feedAngle() { const b = this.beat, i = Math.floor(b), f = b - i, e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) ** 2; return ((i + f * 0.55 + e * 0.45) / 8) * Math.PI * 2; }
  private hitFine(c: Ctx, k: number) { const p = this.g.position; c.flash(V(p.x, p.y + 0.006, p.z + 0.004), k); c.spark(c.top.localToWorld(V(p.x, p.y + 0.006, p.z + 0.004)), 7, 0xffe2a8, 0.28); c.snd('mn_tink', 0.16); this.gauge.jolt(0.7); c.punch(0.22); }
  private finish(_c: Ctx, q: Tick) { q.st = 2; this.marks.push(q.good); q.m.visible = q.good < 0.55; }
  /** a stitch in the cloth at this beat: straight when it was in time, askew when it was not */
  private sew(b: number, e: number, good: number) { const x = -this.off + (good > 0.9 ? 0 : Math.sign(e || 1) * (1 - good) * 0.0032), r = good > 0.9 ? 0 : (1 - good) * 0.85 * Math.sign(e || 1); this.mtx.makeRotationY(r).setPosition(x, this.y0 + 0.0016 + (1 - good) * 0.0014, b * STEP - 0.003); if (this.n < 90) { this.th.setMatrixAt(this.n++, this.mtx); this.th.count = this.n; this.th.instanceMatrix.needsUpdate = true; } }
  private machine(c: Ctx, dt: number) {
    const P = c.set.part; this.dip = Math.max(0, this.dip - dt / 0.17); const down = this.dip > 0 ? Math.sin(Math.min(1, (1 - this.dip) * 1.5) * Math.PI) : 0, lift = 0.021 * (1 - down); P.bar.position.y = lift; P.lever.position.y = LEVER_Y + 0.018 * (1 - down) - 0.006; P.foot.position.y = 0.001 + this.foot * 0.012; P.wheel.rotation.x -= dt * (1.6 * this.run + this.dip * 16);
    const w = threaded(c, (P.lever.position.y - LEVER_Y) * 1000, lift * 1000), eye = w[w.length - 1], b = this.n ? V(this.g.position.x + this.off, this.g.position.y + this.y0 + 0.002, this.g.position.z - 0.012) : V(eye.x + 0.004, eye.y - 0.02, eye.z - 0.02); w.push(eye.clone().lerp(b, 0.5).add(V(0.002, -0.001, 0.002)), b); this.line.set(w);
    const O = this.g.position, s = Math.sin(this.beat * Math.PI) * 0.0014; c.hold(1, V(O.x + 0.104 + this.off, O.y + 0.012, O.z + 0.084 - s * 2), 'flat', Math.PI, [0.36, -0.36, -0.06]); c.hold(-1, V(O.x - 0.106 + this.off, O.y + 0.012, O.z + 0.066 + s * 2), 'flat', Math.PI, [-0.36, -0.36, -0.06]);
  }
  end(c: Ctx) { this.gauge?.gone(); c.set.part.bar.position.y = 0; c.set.part.foot.position.y = 0; c.set.part.lever.position.y = LEVER_Y; }
}
