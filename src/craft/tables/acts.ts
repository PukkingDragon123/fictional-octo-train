// THE MOVES (round 43): the short pieces of handwork a recipe is made of. Each is one physical thing done with the mouse:
// draw a saw, bring a hammer down on the beat, turn a screw, run cloth under a needle, tip a flask, touch solder to a
// joint. A move shows itself (the tool goes through its motion until it is taken up); how well it goes is kept as `marks`.
import * as THREE from 'three';
import { makeItemObj, fitItemObj, standUp, fpMat, fpGlow, clamp01, type ItemObj } from '../fpKit';
import { itemGeometry } from '../../items/itemMeshes';
import { itemParts } from '../../build/bp/parts';
import { pixMat } from '../fpTex';
import { ink } from '../fpScene';
import { Shape } from '../shapes';
import type { HandPose } from '../../fp/handRig';
import type { Move } from './kinds';
import type { SetUp } from './sets';
import type { Work } from './work';

export interface Ctx {
  top: THREE.Group; set: SetUp; at: THREE.Vector3; t: number; dt: number; work: Work; main: string; out: string;
  /** the pointer on the plane the work lies in (table space), its speed, the button */
  p: THREE.Vector3; vx: number; vz: number; down: boolean; hit: boolean; up: boolean;
  /** has the player taken the tool up yet? until then it shows its own motion */
  taken: boolean;
  spark(p: THREE.Vector3, n: number, color: number, speed?: number): void; dust(p: THREE.Vector3, n: number, color: number, speed?: number): void;
  snd(k: string, v?: number): void; kick(v: number): void;
  hand(side: 1 | -1, p: THREE.Vector3, pose: HandPose, roll?: number): void;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _e = new THREE.Euler(), Y = V(0, 1, 0), TAU = Math.PI * 2;
const near = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const mesh = (s: Shape, k: Parameters<typeof pixMat>[0], o?: Parameters<typeof pixMat>[1], line = true) => { const m = new THREE.Mesh(s.build(), pixMat(k, o)); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); if (line) ink(g, 0.0022); return g; };

/** a tool of the unit's own kind, its working point at the origin (see the aligned item frame in fpKit: handle at -z) */
class Tool {
  g = new THREE.Group(); private o: ItemObj; grip: THREE.Vector3;
  constructor(key: string, pt: [number, number, number], e: [number, number, number], s = 1, grip = -0.11) {
    this.o = makeItemObj(key); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2], 'YXZ')); this.o.outer.quaternion.copy(q); this.o.outer.scale.setScalar(s); this.o.outer.position.copy(V(...pt).multiplyScalar(-s).applyQuaternion(q));
    this.grip = V(0, 0, grip * s).applyQuaternion(q).add(this.o.outer.position); this.g.add(this.o.outer); this.g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; });
  }
  /** where the hand goes, in table space */
  hold() { this.g.updateMatrix(); return this.grip.clone().applyMatrix4(this.g.matrix); }
}
const TOOLS: Record<string, () => Tool> = {
  saw: () => new Tool('saw', [-0.055, 0, 0.0], [0, -Math.PI / 2, Math.PI / 2], 0.82, -0.3), hammer: () => new Tool('hammer', [-0.07, 0, 0.145], [0, Math.PI, Math.PI / 2], 0.95, -0.138), knife: () => new Tool('knife_hunting', [-0.012, 0, 0.07], [0.12, -Math.PI / 2 + 0.35, Math.PI / 2], 1.05, -0.09),
  scissors: () => new Tool('scissors', [0, 0, 0.085], [0, -Math.PI / 2, 0], 1.25, -0.07), driver: () => new Tool('screwdriver', [0, 0, 0.115], [Math.PI / 2 - 0.22, 0.25, 0], 0.95, -0.06), stone: () => new Tool('whetstone', [0, -0.02, 0], [0, Math.PI / 2, 0], 0.7, 0),
};
/** the piece the first move is made on */
function stock(c: Ctx, size: number, yaw = 0) { const o = makeItemObj(c.main); fitItemObj(o, 0, size, size, size * 0.7, 3); standUp(o); const g = new THREE.Group(); g.add(o.outer); const b = new THREE.Box3().setFromObject(o.outer); o.outer.position.y -= b.min.y; g.rotation.y = yaw; g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true; }); return { g, h: b.max.y - b.min.y, w: b.max.x - b.min.x, d: b.max.z - b.min.z }; }

export abstract class Act {
  k = 0; done = false; marks: number[] = []; g = new THREE.Group(); protected t = 0;
  constructor(public move: Move) {}
  /** how well it went, 0..1 */
  get good() { return this.marks.length ? this.marks.reduce((a, b) => a + b, 0) / this.marks.length : 0.8; }
  abstract begin(c: Ctx): void;
  abstract step(c: Ctx): void;
  /** put the table's own tools back */
  end(_c: Ctx) {}
}

// ---------------------------------------------------------------- strokes: saw, file, whetstone, knife
class Stroke extends Act {
  private tool!: Tool; private bit!: ReturnType<typeof stock>; private x = 0; private dir = 0; private len = 0; private vmax = 0; private L = 0; private need = 1; private shake = 0; private off: THREE.Group | null = null; private offV = V(); private kerf!: THREE.Mesh; private end0 = 0; private y0 = 0; private snd = 0;
  begin(c: Ctx) {
    const m = this.move, vise = m === 'saw' || m === 'file'; this.need = m === 'saw' ? 1.5 : m === 'carve' ? 1.1 : 1.0;
    this.bit = stock(c, m === 'hone' ? 0.42 : 0.36, m === 'hone' ? -Math.PI / 2 : m === 'saw' ? 0 : m === 'file' ? 0.0 : 0.9); this.g.add(this.bit.g); this.g.position.copy(c.at); if (vise) this.bit.g.position.y = -this.bit.h * 0.4;
    this.tool = m === 'saw' ? TOOLS.saw() : m === 'hone' ? TOOLS.stone() : m === 'file' ? this.file() : TOOLS.knife(); this.y0 = (vise ? this.bit.h * 0.6 : this.bit.h) + 0.004; this.g.add(this.tool.g);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.004), new THREE.MeshBasicMaterial({ color: 0x140c06 })); this.kerf = k; k.visible = false; this.g.add(k);
  }
  private file() { const t = TOOLS.driver(); t.g.clear(); const s = new Shape(9); s.box(-0.04, -0.004, 0, 0.26, 0.008, 0.026, 0xd8d8dc, 0.001); const h = new Shape(9); h.capsule(0.15, 0.002, 0, 0.014, 0.12, 0xffffff, [0, 0, Math.PI / 2]); t.g.add(mesh(s, 'steel'), mesh(h, 'handle')); (t as unknown as { grip: THREE.Vector3 }).grip.set(0.16, 0.004, 0); return t; }
  step(c: Ctx) {
    this.t += c.dt; const m = this.move, z = m === 'saw' ? this.bit.d * 0.18 : 0;
    if (this.off) { this.offV.y -= 2.6 * c.dt; this.off.position.addScaledVector(this.offV, c.dt); this.off.rotation.z += c.dt * 2; this.end0 += c.dt; if (this.end0 > 0.42) this.done = true; return; }
    const show = !c.taken, tx = show ? Math.sin(this.t * 3.4) * 0.09 : THREE.MathUtils.clamp(c.p.x - c.at.x, -0.17, 0.17), px = this.x; this.x = near(this.x, tx, show ? 14 : 26, c.dt); const dx = this.x - px, bite = c.down && !show;
    const lift = bite || show ? 0 : 0.035; const y = this.y0 + lift - (m === 'saw' ? this.k * this.bit.h * 0.8 : 0) + Math.abs(Math.sin(this.t * 60)) * this.shake * 0.01; this.tool.g.position.set(this.x, near(this.tool.g.position.y, y, 22, c.dt), z + (m === 'saw' ? 0 : THREE.MathUtils.clamp(c.p.z - c.at.z, -0.05, 0.05))); this.shake = near(this.shake, 0, 6, c.dt);
    if (m === 'carve') this.tool.g.rotation.y = this.x * 1.2; this.bit.g.rotation.z = Math.sin(this.t * 40) * (bite ? Math.min(0.012, Math.abs(dx) * 0.3) : 0);
    if (bite) {
      const sp = Math.abs(dx) / Math.max(1e-4, c.dt), s = Math.sign(dx); this.vmax = Math.max(this.vmax, sp);
      if (Math.abs(dx) > 5e-4 && s !== this.dir) { if (this.len > 0.04) { const good = clamp01(this.len / 0.15) * (this.vmax > 2.6 ? 0.45 : 1); this.marks.push(good); if (this.vmax > 2.6) { this.shake = 1; c.kick(0.3); c.snd('metal_clank', 0.25); } } this.dir = s; this.len = 0; this.vmax = 0; c.snd(m === 'saw' ? 'craft_saw' : m === 'carve' ? 'ct_carve' : m === 'hone' ? 'ct_hone' : 'ct_file', m === 'saw' ? 0.4 : 0.7); }
      this.len += Math.abs(dx); this.L += Math.abs(dx) * (sp > 2.6 ? 0.4 : 1); this.k = Math.min(1, this.L / this.need); this.snd -= Math.abs(dx);
      if (this.snd < 0) { this.snd = 0.018; const w = this.g.localToWorld(_a.set(m === 'saw' ? 0 : this.x * 0.6, this.y0 - this.k * 0.02, z)); if (m === 'saw') c.dust(w, 3, 0xf2d8a0, 0.5); else if (m === 'carve') c.dust(w, 3, 0xf8e4b8, 0.7); else c.spark(w, 3, 0xffc860, 0.8); }
    }
    if (m === 'saw') { this.kerf.visible = this.k > 0.02; this.kerf.scale.set(1, this.k * this.bit.h * 0.8, 1); this.kerf.position.set(0, this.y0 - this.k * this.bit.h * 0.4, z); this.kerf.scale.x = Math.min(1, this.bit.w / 0.2); }
    c.hand(1, c.top.worldToLocal(this.g.localToWorld(this.tool.hold())), m === 'hone' ? 'flat' : 'grip'); c.hand(-1, _b.copy(c.at).add(V(-0.13, this.y0, -0.02 + 0.06 * (m === 'saw' ? -1 : 1))), m === 'saw' ? 'brace' : 'flat');
    if (this.k >= 1) {
      c.snd(m === 'saw' || m === 'carve' ? 'ct_offcut' : 'ct_lay', 0.7); c.kick(0.25);
      if (m !== 'saw') { this.done = true; return; }
      // the offcut lets go
      const o = stock(c, 0.36, 0); o.g.scale.set(1, 1, 0.32); o.g.position.set(0, this.bit.g.position.y, z + this.bit.d * 0.18); this.g.add(o.g); this.bit.g.scale.z = 0.66; this.bit.g.position.z = -this.bit.d * 0.16; this.kerf.visible = false; this.off = o.g; this.offV.set(0.1, 0.35, 0.3);
    }
  }
}

// ---------------------------------------------------------------- the hammer: on the beat
const HAMMER_YAW = 0.62;
class Hammer extends Act {
  private tool = TOOLS.hammer(); private nails: { g: THREE.Group; d: number }[] = []; private i = 0; private ph = 0; private sw = 0; private hitT = 0; private miss = 0; private glint!: THREE.Mesh; private lean = 0; private at = V(); private from = 0.84; private side = 0; private back = 1;
  begin(c: Ctx) {
    this.g.position.copy(c.at); const n = 3, deep = c.work.d > c.work.w * 1.4, w = Math.min(0.085, (deep ? c.work.d : c.work.w) * 0.3); this.side = deep ? 0 : w;   // the nails go in along the piece
    for (let i = 0; i < n; i++) { const s = new Shape(9); s.cyl(0, -0.045, 0, 0.0028, 0.05, 0xffffff, 6); s.cyl(0, 0.004, 0, 0.0085, 0.004, 0xffffff, 8); const g = mesh(s, 'chrome'); g.position.set(deep ? 0 : (i - 1) * w, c.work.h + 0.035, deep ? (i - 1) * w : Math.min(0.03, c.work.d * 0.2) * (i === 1 ? 1 : -0.5)); this.nails.push({ g, d: 0 }); this.g.add(g); }
    this.g.add(this.tool.g); this.glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), fpGlow()); (this.glint.material as THREE.Material) = new THREE.MeshBasicMaterial({ color: 0xfff6c8, toneMapped: false }); this.g.add(this.glint);
  }
  step(c: Ctx) {
    this.t += c.dt; const nl = this.nails[this.i]; if (!nl) { this.hitT += c.dt; if (this.hitT > 0.25) this.done = true; return; }
    const T = 0.92, was = this.ph; this.ph = (this.ph + c.dt / T) % 1; const lift = 0.5 - 0.5 * Math.cos(this.ph * TAU);  // 0 down .. 1 at the top of the swing
    if (was < 0.5 && this.ph >= 0.5) c.snd('ct_swing', 0.5);
    if (c.hit && this.sw <= 0 && c.taken) { this.sw = 0.13; this.from = Math.max(0.5, 0.22 + lift * 0.62); const a = Math.abs(this.ph - 0.5); this.miss = clamp01((a - 0.07) / 0.3); }
    this.back = Math.min(1, this.back + c.dt / 0.2); const b = this.back * this.back;   // the head sits on the nail for a moment, then bounces off it
    let up = (0.02 + lift * 0.035) * b, tilt = (0.22 + lift * 0.62) * b;   // the wrist hardly rises: the head swings up from it, in plain sight
    if (this.sw > 0) {
      this.sw -= c.dt; const k = clamp01(this.sw / 0.13); up = 0.05 * k; tilt = this.from * k;
      if (this.sw <= 0) {
        const g = 1 - this.miss; this.marks.push(g); nl.d += 0.24 + g * 0.3; this.lean += this.miss * 0.35 * (Math.random() < 0.5 ? -1 : 1); nl.g.position.y = c.work.h + 0.035 * (1 - Math.min(1, nl.d)); nl.g.rotation.z = this.lean;
        const w = this.g.localToWorld(_a.copy(nl.g.position)); c.spark(w, 6 + g * 16, 0xffd070, 0.6 + g * 0.5); c.snd(g > 0.3 ? 'jn_nail' : 'jn_bent', 0.4 + g * 0.4); c.kick(0.25 + g * 0.55); c.work.hit(0.5 + g * 0.6); this.ph = 0.05; this.back = 0;
        if (nl.d >= 1) { this.i++; this.lean = 0; c.snd('wood_hit', 0.4); } this.k = Math.min(1, (this.i + (this.i < 3 ? Math.min(1, nl.d >= 1 ? 0 : nl.d) : 0)) / 3);
      }
    }
    const t = this.nails[Math.min(this.i, 2)].g.position, o = this.at, go = 16 * this.back * this.back; o.set(near(o.x, t.x, go, c.dt), near(o.y, t.y + 0.008, go, c.dt), near(o.z, t.z, go, c.dt));   // off to the next nail only once it has bounced
    // the hand holds the end of the handle, off to the right and nearer, and the head turns about it
    const q = this.tool.g.quaternion, gr = this.tool.grip; _b.copy(gr).applyAxisAngle(Y, HAMMER_YAW).add(o); _b.y += up; q.setFromEuler(_e.set(tilt, HAMMER_YAW, 0, 'YXZ')); this.tool.g.position.copy(_b).sub(_a.copy(gr).applyQuaternion(q));
    // the head catches the light at the top of the swing: now
    const gl = Math.max(0, 1 - Math.abs(this.ph - 0.5) / 0.09) * (this.sw > 0 ? 0 : 1); this.glint.visible = gl > 0.02; this.glint.scale.setScalar(gl * 1.5); this.glint.rotation.set(this.t * 4, this.t * 6, 0); this.glint.position.copy(this.tool.g.position).add(_b.set(-0.02, 0.05, 0.0));
    c.hand(1, c.top.worldToLocal(this.g.localToWorld(this.tool.hold())), 'grip'); c.hand(-1, _b.copy(c.at).add(V(-0.125 - this.side, c.work.h * 0.6, 0.05)), 'brace');
  }
}

// ---------------------------------------------------------------- turns: screws, the pestle, the glass rod, a bandage, thread on a spool
class Turn extends Act {
  private a = 0; private last = 0; private sum = 0; private need = 3; private sp = 0; private n = 0; private spd = 0; private obj: THREE.Object3D | null = null; private tool: Tool | null = null; private bits: THREE.Object3D[] = []; private bowl: THREE.Object3D | null = null; private keep: [THREE.Object3D, THREE.Vector3, THREE.Euler] | null = null; private liq: THREE.Mesh | null = null; private snd = 0; private coil: THREE.Mesh[] = []; private bit: ReturnType<typeof stock> | null = null; private slip = 0;
  begin(c: Ctx) {
    const m = this.move; this.g.position.copy(c.at); this.need = m === 'screw' ? 4 : m === 'grind' ? 4 : m === 'stir' ? 3.5 : m === 'wrap' ? 3 : 4;
    if (m === 'screw') { this.tool = TOOLS.driver(); this.g.add(this.tool.g); const raw = c.work.locked === 0 && !c.work.g.visible; if (raw) { this.bit = stock(c, 0.26); this.g.add(this.bit.g); } const h = raw ? this.bit!.h : c.work.h; for (const x of [-0.06, 0.06]) { const s = new Shape(9); s.cyl(0, -0.02, 0, 0.004, 0.03, 0xe8e8e0, 6); s.cyl(0, 0.006, 0, 0.012, 0.006, 0xffffff, 8); const q = mesh(s, 'brass'); const sl = new Shape(4); sl.box(0, 0.0125, 0, 0.018, 0.0012, 0.003, 0x1a1208, 0.0002); q.add(new THREE.Mesh(sl.build(), pixMat('rubber'))); q.position.set(x, h + 0.02, 0.03); this.bits.push(q); this.g.add(q); } }
    else if (m === 'grind') { const p = c.set.part.pestle; this.keep = [p, p.position.clone(), p.rotation.clone()]; this.obj = p; const s = new Shape(9); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.012 + (i % 4) * 0.01; s.gem(Math.cos(a) * r, 0.052 + (i % 3) * 0.004, Math.sin(a) * r, 0.012, 0xffffff, 0.4, i); } const pm = new THREE.Mesh(s.build(), pixMat('felt', { color: hue(c.out) })); pm.position.y = -c.at.y; this.g.add(pm); this.liq = pm; }
    else if (m === 'stir') { const b = beaker(); this.g.add(b.g); this.liq = b.liq; b.level(0.7); tint(b.liq, hue(c.out), 0.75); const s = new Shape(6); s.capsule(0, 0.1, 0, 0.0045, 0.26, 0xffffff); this.obj = mesh(s, 'chrome'); this.g.add(this.obj); }
    else { // a roll carried round and round the piece
      if (m === 'wind') { const s = new Shape(6); s.cyl(0, 0, 0, 0.012, 0.12, 0xe8c090, 8); s.cyl(0, 0, 0, 0.045, 0.012, 0xf0c898, 12); s.cyl(0, 0.108, 0, 0.045, 0.012, 0xf0c898, 12); this.bowl = mesh(s, 'plank'); this.g.add(this.bowl); }
      const r = new Shape(6); r.cyl(0, 0, 0, 0.026, 0.05, 0xffffff, 10); this.obj = mesh(r, m === 'wind' ? 'burlap' : 'rag'); this.g.add(this.obj);
      const n = 12, y0 = m === 'wind' ? 0.018 : 0.0, h = m === 'wind' ? 0.085 : c.work.h * 0.9; for (let i = 0; i < n; i++) { const s = new Shape(8); s.ring(0, 0, 0, m === 'wind' ? 0.024 + (i % 2) * 0.004 : 0.055, m === 'wind' ? 0.0065 : 0.011, 0xffffff, 12, [Math.PI / 2, 0, 0]); const q = new THREE.Mesh(s.build(), pixMat(m === 'wind' ? 'burlap' : 'rag')); q.position.y = y0 + (h * i) / n; q.visible = false; q.castShadow = true; this.coil.push(q); this.g.add(q); }
    }
  }
  step(c: Ctx) {
    this.t += c.dt; const m = this.move, sx = m === 'screw' ? this.bits[Math.min(1, this.n)].position.x : 0, sz = m === 'screw' ? 0.03 : 0; const dx = c.p.x - c.at.x - sx, dz = c.p.z - c.at.z - sz, r = Math.hypot(dx, dz), show = !c.taken, on = c.down && !show && r > 0.012;
    const a = Math.atan2(dz, dx); if (c.hit || !on) this.last = a; let d = a - this.last; d = Math.atan2(Math.sin(d), Math.cos(d)); this.last = a; if (show) d = c.dt * 2.6; if (!on && !show) d = 0;
    this.sp = near(this.sp, Math.abs(d) / Math.max(1e-4, c.dt), 9, c.dt); this.a += d; this.slip = near(this.slip, 0, 5, c.dt);
    if (on) {
      const wild = this.sp > 19; if (wild && this.slip < 0.2) { this.slip = 1; this.marks.push(0.2); c.kick(0.3); c.snd(m === 'stir' || m === 'grind' ? 'glass_clink' : 'metal_clank', 0.3); if (m === 'stir') c.dust(this.g.localToWorld(_a.set(0, 0.12, 0)), 10, hue(c.out), 0.7); }
      this.sum += (Math.abs(d) / TAU) * (wild ? 0.3 : 1); this.spd += Math.abs(d); if (this.spd > TAU * 0.5) { this.spd = 0; this.marks.push(1); }
      this.k = Math.min(1, this.sum / this.need); this.snd -= Math.abs(d);
      if (this.snd < 0) { this.snd = m === 'screw' ? 1.6 : 2.6; c.snd(m === 'screw' ? 'tc_ratchet' : m === 'grind' ? 'ct_grind' : m === 'stir' ? 'ct_stir' : m === 'wind' ? 'ct_wind' : 'ct_tape', m === 'screw' ? 0.35 : 0.6); if (m === 'grind') c.dust(this.g.localToWorld(_a.set(0, 0.04, 0)), 3, hue(c.out), 0.4); }
    }
    const R = 0.026 + 0.004 * Math.sin(this.t * 9), w = V();
    if (m === 'screw') {
      const i = Math.min(1, Math.floor(this.k * 2)), kk = clamp01(this.k * 2 - i); if (i !== this.n || this.k >= 1) { if (this.n < 2 && i !== this.n) { c.spark(this.g.localToWorld(_a.copy(this.bits[this.n].position)), 8, 0xffe0a0, 0.5); c.snd('jn_bolt', 0.4); } this.n = i; }
      const undo = !!this.bit, s = this.bits[i]; const h = undo ? this.bit!.h : c.work.h; s.position.y = h + (undo ? kk : 1 - kk) * 0.024 - 0.002; s.rotation.y = -this.a; if (undo && i === 1) { const s0 = this.bits[0]; s0.position.y = near(s0.position.y, 0.002, 8, c.dt); s0.position.x = near(s0.position.x, -0.19, 8, c.dt); } this.tool!.g.position.set(near(this.tool!.g.position.x, s.position.x, 14, c.dt), s.position.y + 0.013, s.position.z); this.tool!.g.rotation.set(0, 0, 0); this.tool!.g.children[0].rotateZ(0); this.tool!.g.rotation.y = -this.a * 0.25; w.copy(this.tool!.hold()); c.hand(1, _b.copy(c.at).add(w), 'grip'); c.hand(-1, _b.copy(c.at).add(V(-0.16, 0.03, 0.02)), 'brace');
    } else if (m === 'grind') { this.obj!.position.set(Math.cos(this.a) * 0.02, 0.018, Math.sin(this.a) * 0.02); this.obj!.rotation.set(Math.sin(this.a) * 0.42, 0, -Math.cos(this.a) * 0.42); const p = c.set.part.set_mortar; w.set(Math.cos(this.a) * 0.075, 0.24, Math.sin(this.a) * 0.075).add(p.position); c.hand(1, w, 'fist'); c.hand(-1, _b.copy(p.position).add(V(-0.12, 0.05, 0.03)), 'cup'); this.liq!.scale.set(1, 1 - this.k * 0.25, 1); }
    else if (m === 'stir') { this.obj!.position.set(Math.cos(this.a) * R, 0.0, Math.sin(this.a) * R); this.obj!.rotation.set(Math.sin(this.a) * 0.3, 0, -Math.cos(this.a) * 0.3); w.set(Math.cos(this.a) * 0.07, 0.24, Math.sin(this.a) * 0.07).add(c.at); c.hand(1, w, 'pinch', -Math.PI / 2); c.hand(-1, _b.copy(c.at).add(V(-0.12, 0.05, 0.04)), 'cup'); tint(this.liq!, hue(c.out), 0.75 - this.k * 0.75); this.liq!.rotation.y = -this.a; if (Math.random() < this.sp * c.dt * 0.6) c.dust(this.g.localToWorld(_a.set((Math.random() - 0.5) * 0.05, 0.1, (Math.random() - 0.5) * 0.05)), 1, 0xffffff, 0.25); }
    else { const rr = m === 'wind' ? 0.1 : 0.12, y = this.coil[0].position.y + this.k * (m === 'wind' ? 0.08 : c.work.h * 0.8); this.obj!.position.set(Math.cos(this.a) * rr, y, Math.sin(this.a) * rr); this.obj!.rotation.y = -this.a * 2; this.coil.forEach((q, i) => { const v = i < this.k * this.coil.length; if (v && !q.visible) q.scale.setScalar(1.35); q.visible = v; q.scale.setScalar(near(q.scale.x, 1, 12, c.dt)); }); w.copy(this.obj!.position).add(c.at).add(V(0.02, 0.03, 0.02)); c.hand(1, w, 'pinch'); c.hand(-1, _b.copy(c.at).add(V(-0.13, 0.03, 0.05)), 'cup'); }
    if (this.k >= 1) { this.done = true; c.snd(m === 'stir' || m === 'grind' ? 'glass_clink' : m === 'screw' ? 'jn_bolt' : 'ct_snip', 0.5); }
  }
  end() { if (this.keep) { this.keep[0].position.copy(this.keep[1]); this.keep[0].rotation.copy(this.keep[2]); } }
}

/** a colour for what is being mixed: from the thing's own name, always a bright one */
const hue = (key: string) => { let h = 7; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0; return new THREE.Color().setHSL((h % 360) / 360, 0.72, 0.55).getHex(); };
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
const tint = (m: THREE.Mesh, to: number, off: number) => { (m.material as THREE.MeshBasicMaterial).color.copy(_c1.setHex(to)).lerp(_c2.setHex(0xe8f4f8), clamp01(off)); };
function beaker() {
  const g = new THREE.Group(), s = new Shape(6); s.lathe(0, 0, 0, [[0, 0], [0.05, 0], [0.053, 0.004], [0.053, 0.125], [0.058, 0.13], [0.055, 0.131], [0.05, 0.125], [0.05, 0.006], [0, 0.005]], 0xd8f0ff, 12); const gl = new THREE.Mesh(s.build(), pixMat('chrome', { transparent: true, opacity: 0.4, metal: 0, side: THREE.DoubleSide })); gl.userData.noInk = true; gl.renderOrder = 3; g.add(gl);
  const rim = new Shape(6); rim.ring(0, 0.129, 0, 0.055, 0.0022, 0xffffff, 14, [Math.PI / 2, 0, 0]); rim.ring(0, 0.003, 0, 0.051, 0.0022, 0xffffff, 14, [Math.PI / 2, 0, 0]); for (let i = 1; i < 6; i++) rim.box(-0.03, i * 0.02, 0.0445, 0.018, 0.0016, 0.001, 0xffffff, 0.0002, [0, -0.6, 0]); g.add(new THREE.Mesh(rim.build(), pixMat('enamelCream')));
  const l = new Shape(4); l.cyl(0, 0, 0, 0.0488, 1, 0xffffff, 12); const liq = new THREE.Mesh(l.build(), new THREE.MeshBasicMaterial({ color: 0xe8f4f8 })); liq.position.y = 0.006; g.add(liq);
  return { g, liq, level: (k: number) => { liq.scale.y = Math.max(0.001, k * 0.115); } };
}

// ---------------------------------------------------------------- the flask: tip it to the mark
class Pour extends Act {
  private b = beaker(); private flask = new THREE.Group(); private tilt = 0; private lv = 0.12; private stream!: THREE.Mesh; private mark = 0.68; private out = 0; private snd = 0; private ring!: THREE.Mesh;
  begin(c: Ctx) {
    this.g.position.copy(c.at); this.g.add(this.b.g); this.b.level(this.lv); tint(this.b.liq, hue(c.out), 1); this.mark = 0.62 + ((c.out.length * 7) % 5) * 0.045;
    // the mark is a rubber ring slipped over the glass, in the colour it should come to
    const r = new Shape(6); r.ring(0, 0, 0, 0.0555, 0.0045, 0xffffff, 14, [Math.PI / 2, 0, 0]); this.ring = new THREE.Mesh(r.build(), new THREE.MeshBasicMaterial({ color: hue(c.out) })); this.ring.position.y = 0.006 + this.mark * 0.115; this.g.add(this.ring);
    const s = new Shape(6); s.lathe(0, 0, 0, [[0, 0], [0.045, 0], [0.05, 0.006], [0.022, 0.075], [0.017, 0.085], [0.017, 0.12], [0.021, 0.124], [0.018, 0.126], [0.014, 0.12], [0.014, 0.085], [0, 0.084]], 0xd8f0ff, 12); const gl = new THREE.Mesh(s.build(), pixMat('chrome', { transparent: true, opacity: 0.45, metal: 0, side: THREE.DoubleSide })); gl.renderOrder = 3;
    const l = new Shape(4); l.lathe(0, 0.003, 0, [[0, 0], [0.043, 0], [0.047, 0.005], [0.029, 0.05], [0, 0.051]], 0xffffff, 12); this.flask.add(gl, new THREE.Mesh(l.build(), new THREE.MeshBasicMaterial({ color: hue(c.out) }))); const rm = new Shape(6); rm.ring(0, 0.123, 0, 0.0185, 0.002, 0xffffff, 12, [Math.PI / 2, 0, 0]); this.flask.add(new THREE.Mesh(rm.build(), pixMat('enamelCream'))); this.g.add(this.flask);
    const st = new Shape(4); st.cyl(0, -1, 0, 0.0042, 1, 0xffffff, 6); this.stream = new THREE.Mesh(st.build(), new THREE.MeshBasicMaterial({ color: hue(c.out) })); this.stream.visible = false; this.g.add(this.stream);
  }
  step(c: Ctx) {
    this.t += c.dt; const show = !c.taken, want = show ? 0.75 + Math.sin(this.t * 2.2) * 0.25 : c.down ? 1.95 : 0.55; this.tilt = near(this.tilt, want, c.down ? 4.5 : 9, c.dt); this.flask.position.set(0.105, 0.17 + (show ? Math.sin(this.t * 2.2) * 0.008 : 0), 0); this.flask.rotation.z = this.tilt;
    const flow = clamp01((this.tilt - 1.35) / 0.5); const lip = _a.set(0, 0.124, 0).applyEuler(this.flask.rotation).add(this.flask.position), top = 0.006 + this.lv * 0.115; this.stream.visible = flow > 0.05 && !this.done; if (this.stream.visible) { this.stream.position.copy(lip); this.stream.position.x = THREE.MathUtils.clamp(lip.x, -0.035, 0.035); this.stream.scale.set(0.6 + flow, Math.max(0.01, lip.y - top), 0.6 + flow); }
    if (flow > 0.05) { this.lv = Math.min(1.02, this.lv + flow * 0.3 * c.dt); this.b.level(this.lv); tint(this.b.liq, hue(c.out), 1 - clamp01((this.lv - 0.12) / (this.mark - 0.12))); this.snd -= c.dt; if (this.snd < 0) { this.snd = 0.35; c.snd('ct_pour', 0.6); } if (Math.random() < 0.5) c.dust(this.g.localToWorld(_b.set(this.stream.position.x, top + 0.004, 0)), 1, hue(c.out), 0.25); }
    this.k = clamp01(this.lv / this.mark); this.ring.scale.setScalar(1 + (this.lv > this.mark - 0.12 && this.lv < this.mark + 0.06 ? 0.04 * Math.sin(this.t * 24) : 0));
    c.hand(1, _b.copy(this.flask.position).add(c.at).add(V(0.05, 0.03, 0.02)), 'bottle'); c.hand(-1, _b.copy(c.at).add(V(-0.12, 0.05, 0.04)), 'cup');
    if ((!c.down && flow < 0.05 && this.lv > this.mark - 0.1) || this.lv >= 1.01) { this.out += c.dt; if (this.out > 0.25) { const off = Math.abs(this.lv - this.mark); this.marks.push(clamp01(1.12 - off * 5)); if (off < 0.05) { c.spark(this.g.localToWorld(_a.set(0, 0.12, 0)), 20, 0xffffff, 0.5); c.snd('glass_clink', 0.4); } else c.snd('bubble_pop', 0.4); this.done = true; } } else this.out = 0;
  }
}

// ---------------------------------------------------------------- a line on cloth: scissors, the needle
const curve = (x: number, s: number) => Math.sin(x * 9 + s) * 0.035 + Math.sin(x * 17 + s * 2) * 0.012;
const CL = 0.46, CW = 0.26;
function halfCloth(s: number, far: boolean, kind: 'canvas' | 'rag' | 'leather', color: number) {
  const N = 40, pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], col: number[] = [];
  for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * CL, c = curve(x, s), e = far ? -CW / 2 + Math.sin(i * 1.7) * 0.003 : CW / 2 + Math.sin(i * 2.1) * 0.003; for (const [z, y] of [[c, 0.004], [e, 0.004], [c, 0], [e, 0]]) { pos.push(x, y, z); uv.push(x * 5, z * 5); nor.push(0, 1, 0); col.push(1, 1, 1); } }
  for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; const q = (p: number, r: number, t: number, u: number) => (far ? idx.push(p, t, r, r, t, u) : idx.push(p, r, t, r, u, t)); q(a, b, a + 1, b + 1); q(a + 2, b + 2, a, b); q(a + 1, b + 1, a + 3, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, pixMat(kind, { color, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; m.userData.noInk = true; return m;
}
const CLOTH = [0x6aa0c8, 0xe0b070, 0xd07868, 0x9ab878, 0xe8dcc0, 0xb890c8];
class Cut extends Act {
  private a!: THREE.Mesh; private b!: THREE.Mesh; private s = 0; private tool = TOOLS.scissors(); private chalk: THREE.Mesh[] = []; private gap: THREE.Mesh[] = []; private x = CL / 2; private snip = 0; private out = 0; private dev = 0; private n = 0; private z = 0;
  begin(c: Ctx) {
    this.s = (c.main.length * 1.7) % 6; this.g.position.copy(c.at); const col = CLOTH[c.main.length % CLOTH.length], kind = /leather|belt/.test(c.main) ? 'leather' : /sheet|rag|band|shirt|towel/.test(c.main) ? 'rag' : 'canvas'; this.a = halfCloth(this.s, true, kind, col); this.b = halfCloth(this.s, false, kind, col); this.g.add(this.a, this.b);
    const cm = new THREE.MeshBasicMaterial({ color: 0xffffff }), gm = new THREE.MeshBasicMaterial({ color: 0x1a120c }), box = new THREE.BoxGeometry(0.012, 0.0015, 0.004), gb = new THREE.BoxGeometry(CL / 40 + 0.002, 0.002, 0.005);
    for (let i = 0; i < 24; i++) { const x = CL / 2 - ((i + 0.5) / 24) * CL, m = new THREE.Mesh(box, cm); m.position.set(x, 0.0052, curve(x, this.s)); m.rotation.y = -Math.atan((curve(x + 0.004, this.s) - curve(x - 0.004, this.s)) / 0.008); this.chalk.push(m); this.g.add(m); }
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(gb, gm); m.visible = false; this.gap.push(m); this.g.add(m); } this.g.add(this.tool.g); this.tool.g.position.set(CL / 2 + 0.03, 0.02, curve(CL / 2, this.s));
  }
  step(c: Ctx) {
    this.t += c.dt; const show = !c.taken;
    if (this.out > 0) { this.out += c.dt; this.b.position.z += c.dt * 0.25; this.b.position.x += c.dt * 0.05; this.b.rotation.y -= c.dt * 0.35; for (const m of [...this.chalk, ...this.gap]) m.visible = false; if (this.out > 0.4) this.done = true; return; }
    const px = c.p.x - c.at.x, pz = c.p.z - c.at.z; let open = 0.1 + 0.05 * Math.sin(this.t * 3);
    if (c.down && !show) {
      const want = Math.max(-CL / 2, Math.min(this.x, px)), mv = Math.min(this.x - want, 0.42 * c.dt); if (mv > 1e-5) { this.x -= mv; const cz = curve(this.x, this.s), z = near(this.z, THREE.MathUtils.clamp(pz, cz - 0.05, cz + 0.05), 20, c.dt); this.z = z; this.dev += Math.abs(z - cz) * mv; this.n += mv; this.snip -= mv; const i = Math.floor((CL / 2 - this.x) / (CL / 40)); const m = this.gap[Math.min(39, i)]; if (!m.visible) { m.visible = true; m.position.set(CL / 2 - (i + 0.5) * (CL / 40), 0.0056, z); } if (this.snip < 0) { this.snip = 0.05; c.snd('ct_snip', 0.6); this.marks.push(clamp01(1.15 - (this.dev / Math.max(1e-4, this.n)) * 40)); this.dev = this.n = 0; } open = 0.12 + 0.12 * Math.abs(Math.sin(this.x * 60)); }
      for (const m of this.chalk) if (m.position.x > this.x) m.visible = false;
    } else this.z = near(this.z, curve(this.x, this.s), 10, c.dt);
    const q = show ? Math.sin(this.t * 2.4) * 0.03 : 0; this.tool.g.position.set(this.x + 0.004 - q, 0.012 + open * 0.05, this.z || curve(this.x, this.s)); this.tool.g.rotation.set(open * 0.6 - 0.06, -Math.atan((curve(this.x, this.s) - curve(this.x - 0.01, this.s)) / 0.01) * 0.7, 0); this.k = clamp01((CL / 2 - this.x) / (CL - 0.01));
    c.hand(1, _b.copy(c.at).add(this.tool.hold()), 'pinch'); c.hand(-1, _b.copy(c.at).add(V(-0.16, 0.02, -0.06)), 'flat'); if (this.k >= 1) { this.out = 0.01; c.snd('ct_snipe', 0.7); }
  }
}
class Stitch extends Act {
  private cloth = new THREE.Group(); private s = 0; private f = 0; private z = 0; private feed = 0; private pts!: THREE.InstancedMesh; private n = 0; private dev = 0; private m0 = 0; private ny = 0; private snd = 0; private wob = 0;
  begin(c: Ctx) {
    this.s = (c.out.length * 2.3) % 6; this.g.position.copy(c.at); const col = CLOTH[c.out.length % CLOTH.length]; this.cloth.add(halfCloth(this.s, true, 'canvas', col), halfCloth(this.s, false, 'canvas', col)); const cm = new THREE.MeshBasicMaterial({ color: 0xffffff }), box = new THREE.BoxGeometry(0.011, 0.0015, 0.0035);
    for (let i = 0; i < 26; i++) { const x = CL / 2 - ((i + 0.5) / 26) * CL, m = new THREE.Mesh(box, cm); m.position.set(x, 0.0052, curve(x, this.s)); this.cloth.add(m); }
    this.pts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0075, 0.003, 0.0042), new THREE.MeshBasicMaterial({ color: 0xffd23a }), 60); this.pts.count = 0; this.pts.frustumCulled = false; this.cloth.add(this.pts); this.g.add(this.cloth); this.ny = c.set.part.needle.position.y; this.cloth.position.x = -CL / 2;
  }
  step(c: Ctx) {
    // the cloth runs through from left to right: its right edge starts under the needle
    this.t += c.dt; const show = !c.taken, run = c.down && !show; this.feed = near(this.feed, run ? 1 : 0, run ? 5 : 9, c.dt); this.f += this.feed * 0.17 * c.dt * (this.f < CL ? 1 : 0); this.k = clamp01(this.f / (CL - 0.01));
    const x = CL / 2 - this.f, want = -curve(x, this.s); this.wob = near(this.wob, (Math.sin(this.t * 2.3) + Math.sin(this.t * 3.7)) * 0.006 * this.feed, 4, c.dt); const steer = show ? want + Math.sin(this.t * 2) * 0.01 : THREE.MathUtils.clamp(c.p.z - c.at.z, -0.09, 0.09); this.z = near(this.z, steer + this.wob, 7, c.dt);
    this.cloth.position.set(-x, 0, this.z); const nd = c.set.part.needle, wh = c.set.part.wheel; nd.position.y = this.ny + Math.abs(Math.sin(this.t * 26)) * 0.022 * this.feed + (1 - this.feed) * 0.02; wh.rotation.x -= c.dt * 15 * this.feed; c.set.part.set_sew.position.y = Math.sin(this.t * 52) * 0.0012 * this.feed;
    if (this.feed > 0.2 && run) { const e = Math.abs(this.z - want); this.dev += e * c.dt; this.m0 += c.dt; const i = Math.min(59, Math.floor(this.f / 0.0088)); if (i >= this.n) { this.n = i + 1; this.pts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.0066, -this.z)); this.pts.count = this.n; this.pts.instanceMatrix.needsUpdate = true; } this.snd -= c.dt; if (this.snd < 0) { this.snd = 0.12; c.snd('ct_sew', 0.6); } if (this.m0 > 0.3) { this.marks.push(clamp01(1.2 - (this.dev / this.m0) * 26)); this.dev = this.m0 = 0; } }
    c.hand(1, _b.copy(c.at).add(V(0.13, 0.012, 0.09 + this.z * 0.5)), 'flat'); c.hand(-1, _b.copy(c.at).add(V(-0.13, 0.012, 0.07 + this.z * 0.5)), 'flat');
    if (this.k >= 1) { this.done = true; c.snd('ct_snip', 0.7); }
  }
  end(c: Ctx) { c.set.part.needle.position.y = this.ny; c.set.part.set_sew.position.y = 0; }
}

// ---------------------------------------------------------------- pulling: tear cloth, draw a knot tight, lift a thing's parts off it
class Pull extends Act {
  private L = new THREE.Group(); private R = new THREE.Group(); private i = 0; private x0 = 0; private grab = false; private d = 0; private snap = 0; private parts: { m: THREE.Mesh; home: THREE.Vector3; base: THREE.Vector3; v: THREE.Vector3 | null; r: number }[] = []; private pick = -1; private pz = 0; private v = 0; private glint!: THREE.Mesh;
  begin(c: Ctx) {
    this.g.position.copy(c.at); const m = this.move; this.glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.011), new THREE.MeshBasicMaterial({ color: 0xfff6c8, toneMapped: false }));
    if (m === 'pry') {
      const o = makeItemObj(c.main, fpMat()), g = itemGeometry(c.main); fitItemObj(o, 0, 0.28, 0.28, 0.2, 3); this.g.add(o.outer); const b = new THREE.Box3().setFromObject(o.outer); o.outer.position.y -= b.min.y;
      if (g && o.mesh) { const ps = itemParts(c.main).slice().sort((a, q) => q.c.y - a.c.y); o.mesh.visible = false; for (const p of ps) { const q = new THREE.Mesh(p.geo, fpMat()); q.position.copy(o.mesh.position); q.castShadow = true; o.mesh.parent!.add(q); this.parts.push({ m: q, home: p.c, base: q.position.clone(), v: null, r: p.r }); } }
      if (this.parts.length < 2) { this.move = 'rip'; this.parts = []; this.g.clear(); this.begin(c); return; } this.g.add(this.glint); return;
    }
    if (m === 'knot') { const s = new Shape(9); s.ring(0, 0.02, 0, 0.03, 0.011, 0xffffff, 10, [Math.PI / 2, 0, 0]); s.ring(0.012, 0.03, 0, 0.024, 0.011, 0xf0e0c0, 10, [1.1, 0.4, 0]); s.ring(-0.012, 0.028, 0.004, 0.024, 0.011, 0xf8e8c8, 10, [1.9, -0.5, 0]); this.g.add(mesh(s, 'burlap')); for (const [q, sg] of [[this.L, -1], [this.R, 1]] as const) { const r = new Shape(9); r.capsule(sg * 0.11, 0.014, 0.0, 0.011, 0.2, 0xffffff, [0, 0, Math.PI / 2]); r.capsule(sg * 0.22, 0.013, 0.02 * sg, 0.011, 0.08, 0xffffff, [0, 0.5 * sg, Math.PI / 2]); q.add(mesh(r, 'burlap')); } }
    else { const s = 1.3, kind = /leather/.test(c.main) ? 'leather' : 'rag', col = CLOTH[c.main.length % CLOTH.length]; for (const [q, far] of [[this.L, true], [this.R, false]] as const) { const h = halfCloth(s, far, kind, col); h.rotation.y = Math.PI / 2; h.scale.set(0.75, 1, 1); q.add(h); } }
    this.g.add(this.L, this.R);
  }
  step(c: Ctx) {
    this.t += c.dt; const show = !c.taken, need = this.move === 'pry' ? 3 : 2;
    if (this.move === 'pry') { this.lift(c, show, need); return; }
    const px = c.p.x - c.at.x; if (c.hit && !show) { this.grab = true; this.x0 = px; } if (!c.down) this.grab = false;
    const pull = show ? 0.02 + 0.02 * Math.sin(this.t * 3) : this.grab ? Math.abs(px - this.x0) : 0; this.d = near(this.d, Math.min(pull, 0.2), 16, c.dt); this.snap = near(this.snap, 0, 7, c.dt); this.v = Math.max(this.v, Math.abs(c.vx) * (this.grab ? 1 : 0));
    const base = this.i * 0.018, st = base + this.d * (this.move === 'knot' ? 0.12 : 0.22) + this.snap * 0.05, jit = this.d > 0.07 ? Math.sin(this.t * 70) * 0.0016 : 0; this.L.position.x = -st + jit; this.R.position.x = st - jit; this.L.rotation.y = this.d * 0.5; this.R.rotation.y = -this.d * 0.5;
    if (this.grab && this.d > 0.125) { this.grab = false; this.i++; this.snap = 1; this.marks.push(this.v > 4 ? 0.5 : 1); this.v = 0; c.kick(0.4); c.snd(this.move === 'knot' ? 'ct_knot' : 'ct_rip', 0.8); c.dust(this.g.localToWorld(_a.set(0, 0.02, 0)), 14, 0xf0e8d8, 0.7); c.work.hit(0.6); }
    this.k = clamp01((this.i + this.d) / need); if (this.i >= need && this.snap < 0.15) this.done = true;
    c.hand(1, _b.copy(c.at).add(V(0.15 + st, 0.02, 0.03)), 'pinch'); c.hand(-1, _b.copy(c.at).add(V(-0.15 - st, 0.02, 0.03)), 'pinch');
  }
  /** strip a thing: the loose part glints; take hold and pull it clear */
  private lift(c: Ctx, show: boolean, need: number) {
    need = Math.min(need, this.parts.length - 1); const p = this.parts[this.i], live = this.i < need; const mid = this.parts[0].m.parent!; mid.updateWorldMatrix(true, false); const at = this.g.worldToLocal(mid.localToWorld(_a.copy(p.home).add(p.base))).clone();
    if (live) {
      this.glint.visible = true; this.glint.position.copy(at).add(_b.set(0.02, p.r * 0.6 + 0.03, 0.01)); this.glint.scale.setScalar(0.7 + 0.5 * Math.sin(this.t * 7)); this.glint.rotation.y = this.t * 3; const lx = c.p.x - c.at.x, lz = c.p.z - c.at.z;
      if (c.hit && !show && Math.hypot(lx - at.x, lz - at.z) < 0.13) { this.pick = this.i; this.x0 = lx; this.pz = lz; } if (!c.down) this.pick = -1;
      const pull = this.pick >= 0 ? Math.hypot(lx - this.x0, lz - this.pz) : show ? 0.012 + 0.012 * Math.sin(this.t * 4) : 0; this.d = near(this.d, Math.min(0.2, pull), 18, c.dt); const s = mid.getWorldScale(_b).x || 1; const dir = V(0, 1, 0).applyQuaternion(mid.getWorldQuaternion(new THREE.Quaternion()).invert()); p.m.position.copy(p.base).addScaledVector(dir, (this.d * 0.35) / s); p.m.rotation.z = this.d > 0.05 ? Math.sin(this.t * 60) * 0.02 : 0;
      if (this.pick >= 0 && this.d > 0.11) { p.v = V(0.55 + Math.random() * 0.2, 0.75, 0.1 - Math.random() * 0.3); this.pick = -1; this.d = 0; this.i++; this.marks.push(1); c.kick(0.3); c.snd('ct_pry', 0.8); c.spark(this.g.localToWorld(at.clone()), 12, 0xffe0a0, 0.6); }
    } else this.glint.visible = false;
    let all = true; for (const q of this.parts) if (q.v) { const s = mid.getWorldScale(_b).x || 1; q.v.y -= 2.8 * c.dt; const inv = mid.getWorldQuaternion(new THREE.Quaternion()).invert(); q.m.position.add(q.v.clone().multiplyScalar(c.dt / s).applyQuaternion(inv)); q.m.rotation.x += c.dt * 6; q.m.scale.multiplyScalar(1 - c.dt * 0.9); if (q.v.y > -0.9) all = false; else q.m.visible = false; }
    this.k = clamp01(this.i / need); if (this.i >= need && all) this.done = true; c.hand(1, _b.copy(at).add(c.at).add(V(0.02, 0.05 + this.d * 0.35, 0.02)), 'pinch'); c.hand(-1, _b.copy(c.at).add(V(-0.15, 0.03, 0.03)), 'brace');
  }
}

// ---------------------------------------------------------------- solder: hold the iron on the joint until it runs bright, not a moment more
class Solder extends Act {
  private js: { g: THREE.Group; blob: THREE.Mesh; ring: THREE.Mesh; h: number; st: number }[] = []; private keep: [THREE.Object3D, THREE.Vector3, THREE.Euler, THREE.Object3D] | null = null; private iron!: THREE.Object3D; private snd = 0; private p = V(0.1, 0.05, 0.05);
  begin(c: Ctx) {
    this.g.position.copy(c.at); const y = c.work.h, s = new Shape(5), tr = new Shape(5), n = 4; s.jbox(0, 0.0, 0.115, 0.34, 0.007, 0.085, 0xffffff, 0.0006, 3); for (let i = 0; i < n; i++) tr.box((i - 1.5) * 0.075 + 0.02, 0.0072, 0.112 + (i % 2 ? -0.016 : 0.014), 0.06, 0.0008, 0.004, 0xffd878, 0.0002, [0, i % 2 ? 0.5 : -0.4, 0]); this.g.add(mesh(s, 'enamelGreen'), new THREE.Mesh(tr.build(), pixMat('brass'))); void y;
    for (let i = 0; i < n; i++) { const g = new THREE.Group(), r = new Shape(6); r.ring(0, 0, 0, 0.0125, 0.003, 0xffffff, 10, [Math.PI / 2, 0, 0]); const ring = new THREE.Mesh(r.build(), pixMat('brass')); const w = new Shape(6); w.rod([0, 0.0, 0], [(i % 2 ? -1 : 1) * 0.004, 0.022, 0], 0.0022, 0xffffff, 5); g.add(new THREE.Mesh(w.build(), pixMat('chrome'))); const b = new Shape(5); b.gem(0, 0.003, 0, 0.0125, 0xffffff, 0.06, i + 2, [1, 0.8, 1]); const blob = new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ color: 0x9aa4b0 })); blob.scale.setScalar(0.01); g.add(ring, blob); g.position.set((i - 1.5) * 0.082, 0.009, 0.112 + (i % 2 ? 0.016 : -0.012)); this.g.add(g); this.js.push({ g, blob, ring, h: 0, st: 0 }); }
    const ir = c.set.part.iron; if (ir) { this.keep = [ir, ir.position.clone(), ir.rotation.clone(), ir.parent!]; const h = new THREE.Group(); h.scale.setScalar(1.35); h.add(ir); ir.position.set(0, 0, 0); ir.rotation.set(0.5, 0, -0.62); this.g.add(h); this.iron = h; } else { this.iron = new THREE.Group(); this.g.add(this.iron); }
  }
  step(c: Ctx) {
    this.t += c.dt; const show = !c.taken, nx = this.js.find((j) => j.st === 0); const want = show ? (nx ? _a.copy(nx.g.position).add(V(0, 0.02 + 0.02 * Math.sin(this.t * 4), 0)) : _a.set(0.1, 0.06, 0.1)) : _a.set(c.p.x - c.at.x, c.down ? 0.012 : 0.034, c.p.z - c.at.z); this.p.lerp(want, 1 - Math.exp(-(show ? 8 : 26) * c.dt)); this.iron.position.copy(this.p);
    let hot = false; for (const j of this.js) {
      if (j.st) continue; const on = c.down && !show && Math.hypot(this.p.x - j.g.position.x, this.p.z - j.g.position.z) < 0.022, m = j.blob.material as THREE.MeshBasicMaterial; j.ring.scale.setScalar(1 + (j === nx ? 0.12 * (0.5 + 0.5 * Math.sin(this.t * 8)) : 0));
      if (on) { hot = true; j.h += c.dt; const k = clamp01(j.h / 0.55); j.blob.scale.setScalar(0.25 + k * 0.85); m.color.setHex(0x8a94a0).lerp(_c1.setHex(0xffffff), k); if (j.h > 0.55 && j.h - c.dt <= 0.55) { c.snd('ct_bead', 0.6); c.spark(this.g.localToWorld(_a.copy(j.g.position)), 9, 0xffffff, 0.35); } if (j.h > 1.15) { m.color.setHex(0x3a2c20); this.lock(j, 0.25, c); c.dust(this.g.localToWorld(_a.copy(j.g.position)), 14, 0x6a6460, 0.5); } }
      else if (j.h > 0.3) { this.lock(j, j.h > 0.5 ? 1 : 0.55, c); }
    }
    if (hot) { this.snd -= c.dt; if (this.snd < 0) { this.snd = 0.3; c.snd('ct_solder', 0.8); } if (Math.random() < 0.5) c.dust(this.g.localToWorld(_a.copy(this.p).add(V(0, 0.01, 0))), 1, 0xe8f0f8, 0.35); }
    this.k = this.js.filter((j) => j.st).length / this.js.length; c.hand(1, _b.copy(this.p).add(c.at).add(V(0.13, 0.19, 0.07)), 'pinch'); c.hand(-1, _b.copy(c.at).add(V(-0.2, 0.02, 0.1)), 'flat'); if (this.k >= 1) this.done = true;
  }
  private lock(j: Solder['js'][number], g: number, c: Ctx) { j.st = 1; this.marks.push(g); j.ring.scale.setScalar(1); if (g > 0.4) (j.blob.material as THREE.MeshBasicMaterial).color.setHex(0xdfe8f0); c.snd(g > 0.6 ? 'ct_bead' : 'jn_slip', g > 0.6 ? 0.8 : 0.3); }
  end() { if (this.keep) { this.keep[3].add(this.keep[0]); this.keep[0].position.copy(this.keep[1]); this.keep[0].rotation.copy(this.keep[2]); } }
}

export function makeAct(m: Move): Act {
  switch (m) { case 'saw': case 'file': case 'hone': case 'carve': return new Stroke(m); case 'hammer': return new Hammer(m); case 'cut': return new Cut(m); case 'stitch': return new Stitch(m); case 'pour': return new Pour(m); case 'solder': return new Solder(m); case 'rip': case 'knot': case 'pry': return new Pull(m); default: return new Turn(m); }
}
/** moves made on the raw stuff, before there is anything of the thing itself to see */
export const isRaw = (m: Move) => m === 'saw' || m === 'file' || m === 'hone' || m === 'cut' || m === 'rip' || m === 'carve' || m === 'grind' || m === 'pour' || m === 'stir' || m === 'wind' || m === 'pry';
