// THE SAW (round 47): a pine board on the bench hook, a pencil line across it, the blade in the unit's hand. Hold and draw
// the mouse to and fro: the saw goes with it. The blade pulls to one side or the other all the while; the hand holds it back
// on the line, and the needle of the saw sight shows how true it runs. Long, true strokes cut fast; hurried or crooked ones
// bind. The end drops off when it is through.
import * as THREE from 'three';
import { Act, type Ctx, type View } from '../act';
import { part } from '../look';
import { V, near, clamp, clamp01, wander, kit, tool, Gauge, split, geoOf, Chips, mark } from './kit';

/** the board: its top, its underside, its far and near edge, where the line is */
const TOP = 0.042, LOW = 0.018, FAR = -0.058, NEAR = 0.058, CX = 0.158, NEED = 1.7;
export class SawCut extends Act {
  private saw!: THREE.Group; private left!: THREE.Mesh; private right!: THREE.Group; private kerf!: THREE.Mesh; private slit!: THREE.Mesh; private path = new Float32Array(25); private gauge!: Gauge; private bits!: Chips; private grit!: Chips;
  private s = 0.5; private off = 0; private dir = 0; private len = 0; private devSum = 0; private devT = 0; private v = 0; private L = 0; private dev = 0; private steer = 0; private bind = 0; private wd = Math.random() * 20; private fall = -1; private fv = V(); private hop = 0; private want = 0.5; private snd = 0; private glow = 0;
  /** k: how far through. The tooth line sinks and levels out as it goes; it reaches the near edge about a third of the way */
  private get y0() { return TOP + 0.0006 - (TOP + 0.004 - LOW) * this.k; }
  private get tilt() { return 0.2 * (1 - this.k) ** 1.5 + 0.02; }
  private get front() { return clamp(FAR + (TOP - this.y0) / Math.tan(this.tilt), FAR, NEAR); }
  begin(c: Ctx) {
    const m = kit('cr_wood_kit'); this.g.position.copy(c.at); this.g.add(tool(c.set, m, 'hook'));
    const b = geoOf(tool(c.set, m, 'stock'))[0], [gl, gr] = split(b.geometry, CX); this.left = new THREE.Mesh(gl, b.material); this.right = new THREE.Group(); const rm = new THREE.Mesh(gr, b.material); this.right.add(rm); for (const q of [this.left, rm]) { q.castShadow = q.receiveShadow = true; q.position.y = TOP; }
    this.g.add(this.left, this.right);
    // the fresh wood on both faces of the cut, shut inside until the end comes off
    const e1 = tool(c.set, m, 'cutend'), e2 = tool(c.set, m, 'cutend'); e1.position.set(CX - 0.0009, TOP, 0); e2.position.set(CX + 0.0009, TOP, 0); this.g.add(e1); this.right.add(e2);
    const ln = mark(0.0016, NEAR - FAR, 0x2a2623); ln.position.set(CX, TOP + 0.0004, 0); this.g.add(ln); const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.0016, TOP - LOW), ln.material); lf.position.set(CX, (TOP + LOW) / 2, NEAR + 0.0004); this.g.add(lf);
    const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 2 * 3), 3)); const ix: number[] = []; for (let i = 0; i < 24; i++) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); kg.setIndex(ix); const dk = new THREE.MeshBasicMaterial({ color: 0x140b05, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }); this.kerf = new THREE.Mesh(kg, dk); this.kerf.frustumCulled = false; this.slit = new THREE.Mesh(new THREE.PlaneGeometry(0.0034, 1), dk); this.slit.visible = false; this.g.add(this.kerf, this.slit);
    this.saw = tool(c.set, m, 'saw'); this.saw.rotation.order = 'YXZ'; this.g.add(this.saw); this.bits = new Chips(m, 'cutend', 170, [0.0028, 0.0016, 0.0022]); this.grit = new Chips(m, 'cutend', 120, [0.0036, 0.002, 0.003], 0xf2dcb8); this.g.add(this.bits.m, this.grit.m);
    this.gauge = new Gauge(c.hud, m, { sight: [0, 0, 0], sight_needle: [0, -0.002, 0.004], sight_cursor: [-0.06, -0.08, 0.004] }, -0.325, 0.125, 1.02, 0.28);
  }
  view(): View { const k = this.fall >= 0 ? 1 : 0; return { at: V(this.g.position.x + 0.105 - k * 0.03, TOP, this.g.position.z + 0.085), d: 0.64 - this.k * 0.05 + k * 0.06, pitch: 0.8, yaw: 0.46, sx: 0, sy: 0 }; }
  step(c: Ctx) {
    this.t += c.dt; this.gauge.step(c.dt); const N = this.gauge.p, show = !c.taken;
    if (this.fall >= 0) { this.drop(c); return; }
    const grab = c.down && !show; if (c.hit) this.off = this.want * 0.24 - c.p.z; else if (grab) this.off -= Math.max(0, c.p.z + this.off - 0.24) + Math.min(0, c.p.z + this.off);   // (past the end of a stroke the hand takes the grip along, so turning back is felt at once)
    // where the hand wants the blade; the sure hand goes to and fro and holds against the pull
    const pull = wander(this.wd) * 0.0095 * (this.k < 0.06 ? 0.3 : 1); this.want = show ? 0.5 + Math.sin(this.t * 2.6) * 0.42 : grab ? clamp01((c.p.z + this.off) / 0.24) : this.want; this.steer = grab ? near(this.steer, clamp(c.p.x - (c.at.x + CX), -0.02, 0.02), 14, c.dt) : near(this.steer, 0, 6, c.dt);
    this.sure = { p: V(c.at.x + CX - pull, 0, c.at.z + 0.12 * Math.sin(this.t * 5.5 / c.ease)), down: true };
    const was = this.s; this.s = near(this.s, this.want, this.bind > 0 ? 3 : show ? 9 : 24, c.dt); const dx = (this.s - was) * 0.24, sp = Math.abs(dx) / Math.max(1e-4, c.dt); this.v = near(this.v, sp, 12, c.dt);
    const cut = grab && Math.abs(dx) > 2e-4; if (cut) this.wd += Math.abs(dx) * 5.2 / c.ease; this.dev = near(this.dev, show ? wander(this.t) * 0.002 : clamp(this.steer + pull, -0.013, 0.013), cut ? 9 : 5, c.dt); this.bind = Math.max(0, this.bind - c.dt * 2.6);
    const ad = Math.abs(this.dev), true_ = 1 - clamp01((ad - 0.0026 * c.ease) / 0.0075);
    if (cut) {
      const s = Math.sign(dx); this.len += Math.abs(dx); this.devSum += ad * Math.abs(dx); this.devT += Math.abs(dx);
      if (s !== this.dir) {
        if (this.devT > 0.03) { const a = this.devSum / this.devT, long = clamp01(this.len / 0.13), g = clamp01(1.12 - a / 0.0088 / c.ease) * (0.5 + 0.5 * long); this.marks.push(g);
          if (a < 0.0032 * c.ease && this.len > 0.095) { this.glow = 1; this.gauge.jolt(0.9); this.L += 0.05; c.flash(this.g.position.clone().add(V(CX + this.dev, TOP + 0.004, Math.min(NEAR - 0.01, this.front))), 0.8); c.snd('mn_tink', 0.22); } else if (a > 0.0078 && this.bind <= 0) { this.bind = 1; c.snd('metal_clank', 0.35); c.snd('jn_slip', 0.35); c.kick(0.35); this.gauge.jolt(-0.7); } }
        this.dir = s; this.len = this.devSum = this.devT = 0; c.snd('craft_saw', 0.3 + Math.min(0.25, this.v * 0.14));
      }
      if (sp > 2.7) { if (this.bind <= 0) { this.bind = 0.8; c.snd('metal_clank', 0.3); c.kick(0.25); } } else this.L += Math.abs(dx) * (0.35 + 0.65 * true_) * (this.bind > 0 ? 0.15 : 1);
      this.k = clamp01(this.L / NEED); this.snd -= Math.abs(dx);
      if (this.snd < 0 && this.bind <= 0) { this.snd = 0.011; const f = this.front, w = V(CX + this.dev, TOP, f); c.dust(this.g.localToWorld(w.clone()), 3, 0xe2bd84, 0.42); if (Math.random() < 0.85) this.bits.add(CX + (Math.random() < 0.5 ? -1 : 1) * (0.004 + Math.random() ** 2 * 0.02), TOP + 0.001 + Math.random() * 0.0015, Math.min(NEAR - 0.003, f + (Math.random() - 0.4) * 0.02), 0.7 + Math.random() * 0.8); if (f >= NEAR - 0.001) this.grit.add(CX + (Math.random() - 0.5) * 0.05, 0.001 + Math.random() * 0.002, NEAR + 0.006 + Math.random() ** 2 * 0.05, 0.8 + Math.random()); }
    } else if (!grab) { this.dir = 0; this.len = this.devSum = this.devT = 0; }
    this.draw(); const up = grab ? 0 : show ? 0.002 + Math.max(0, -Math.cos(this.t * 2.6)) * 0.002 : 0.012; this.hop = near(this.hop, up, 12, c.dt); this.glow = Math.max(0, this.glow - c.dt * 3);
    const zs = 0.105 + this.s * 0.24, a = this.tilt, sh = this.bind * Math.sin(this.t * 70) * 0.0016; this.saw.position.set(CX + this.dev + sh, this.y0 + Math.tan(a) * (zs - FAR) + this.hop, zs); this.saw.rotation.set(-a, -this.dev * 7 + sh * 4, -this.dev * 7);
    N.sight_needle.rotation.z = clamp(-this.dev / 0.013 * 1.15 + sh * 40 + Math.sin(this.t * 31) * 0.012 * Math.min(1, this.v), -1.25, 1.25); N.sight_cursor.position.x = near(N.sight_cursor.position.x, -0.06 + 0.12 * this.k, 10, c.dt);
    this.saw.updateMatrix(); c.hold(1, V(0, 0.05, 0.08).applyMatrix4(this.saw.matrix).add(this.g.position), 'grip', 2.75, [0.3, -0.42, -0.02]); c.hold(-1, this.g.position.clone().add(V(-0.008, TOP + 0.004, 0.004)), 'brace', 3.5, [-0.42, -0.34, -0.2]);
    if (this.k >= 1) { this.fall = 0; this.gauge.out = true; c.snd('ct_offcut', 0.7); c.snd('wood_hit', 0.4); c.kick(0.3); const g = this.good; if (g > 0.8) c.flash(this.g.position.clone().add(V(CX, TOP, 0.03)), 1.6); for (let i = 0; i < 14; i++) c.dust(this.g.localToWorld(V(CX, 0.02 + Math.random() * 0.02, FAR + Math.random() * 0.116)), 2, 0xe8c890, 0.5); this.fv.set(0.12, 0.02, 0.05); this.kerf.visible = this.slit.visible = false; }
  }
  /** the dark line of the cut, as crooked as it was sawn */
  private draw() { const P = this.kerf.geometry.attributes.position as THREE.BufferAttribute, f = this.front; for (let i = 0; i < 25; i++) { const z0 = FAR + (i / 24) * (NEAR - FAR), z = Math.min(z0, f); if (z0 >= f - 0.005) this.path[i] = this.dev; const x = CX + this.path[i], w = 0.0017; P.setXYZ(i * 2, x - w, TOP + 0.0006, z); P.setXYZ(i * 2 + 1, x + w, TOP + 0.0006, z); } P.needsUpdate = true; const h = clamp(TOP - (this.y0 + Math.tan(this.tilt) * (NEAR - FAR)), 0, TOP - LOW); this.slit.visible = h > 0.0008; this.slit.scale.y = Math.max(0.001, h); this.slit.position.set(CX + this.path[24], TOP - h / 2, NEAR + 0.0007); }
  /** through: the end tips, drops and knocks on the boards */
  private drop(c: Ctx) {
    this.fall += c.dt; const r = this.right, f = this.fv; f.y -= 3.2 * c.dt; r.position.addScaledVector(f, c.dt); r.rotation.z = Math.max(-0.24, r.rotation.z - c.dt * 1.6); r.rotation.y += c.dt * -0.35 * Math.exp(-this.fall * 3); const floor = -LOW - Math.sin(r.rotation.z) * -0.0; if (r.position.y < floor) { r.position.y = floor; if (f.y < -0.18) c.snd('wood_hit', 0.4); f.y *= -0.32; f.x *= 0.5; f.z *= 0.5; r.rotation.z *= 0.4; }
    this.saw.position.y += c.dt * 0.12; this.saw.position.z += c.dt * 0.25; this.saw.rotation.x = near(this.saw.rotation.x, -0.5, 5, c.dt); this.saw.updateMatrix(); c.hold(1, V(0, 0.05, 0.08).applyMatrix4(this.saw.matrix).add(this.g.position), 'grip', 2.75, [0.3, -0.42, -0.02]); c.hold(-1, this.g.position.clone().add(V(0.02, TOP + 0.004, 0.0)), 'brace', Math.PI, [-0.42, -0.34, -0.2]);
    if (this.fall > 0.85) this.done = true;
  }
  end() { this.gauge?.gone(); }
}
