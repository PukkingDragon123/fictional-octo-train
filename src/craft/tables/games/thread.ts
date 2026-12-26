// THREADING (round 47): the thread runs from its spool, and the end of it is in the unit's fingers. The mouse carries it
// from guide to guide down the machine: over the hook on the arm, between the tension discs, through the eye of the
// take-up, the eye going along; it catches by itself when it comes near. Last the needle: the reading glass swings in and
// shows its eye ten times the size, with the end of the thread wavering before it. Bring the end over the eye and press.
import * as THREE from 'three';
import { Act, type Ctx, type View } from '../act';
import { V, near, clamp, clamp01, wander, kit, Gauge, geoOf } from './kit';

/** the machine's own places, in its millimetres: the spool's edge, the hook on the arm, the discs, the take-up, two small
 *  hooks the thread drops into by itself, the needle's eye */
export const SPOOL: P3 = [131, 268, 6], GUIDES: P3[] = [[55, 258, 12], [14, 150, 50], [-16, 206, 83]], HOOKS: P3[] = [[-19, 121, 50], [-5, 91, 44]], EYE: P3 = [0, 13.4, 2.6];
type P3 = [number, number, number];
/** the thread on the spool */
export const YARN = 0xb23a30;
/** a point of the machine in table space */
export const onMachine = (c: Ctx, p: readonly number[], out = V()) => { const m = c.set.part.machine; return out.set(p[0], p[1], p[2]).multiplyScalar(m.scale.x / 1000).add(m.position); };

/** a thread along points: one tube whose shape is made anew as it moves */
export class Strand {
  readonly m: THREE.Mesh; private n: number;
  constructor(color: number, private r = 0.0011, n = 70) { this.n = n; const g = new THREE.BufferGeometry(), P = new Float32Array((n + 1) * 5 * 3), ix: number[] = []; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * 5 * 3), 3)); for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = i * 5 + k, b = i * 5 + ((k + 1) % 5); ix.push(a, b, a + 5, b, b + 5, a + 5); } g.setIndex(ix); this.m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color })); this.m.frustumCulled = false; this.m.castShadow = true; this.m.raycast = () => {}; }
  set(pts: THREE.Vector3[]) {
    if (pts.length < 2) { this.m.visible = false; return; } this.m.visible = true; const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5), A = this.m.geometry.attributes.position as THREE.BufferAttribute, N = this.m.geometry.attributes.normal as THREE.BufferAttribute, t = V(), u = V(), w = V(), q = V();
    for (let i = 0; i <= this.n; i++) { c.getPoint(i / this.n, q); c.getTangent(i / this.n, t); u.set(0, 0, 1).cross(t); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); w.crossVectors(t, u); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283, x = Math.cos(a), y = Math.sin(a), j = i * 5 + k; N.setXYZ(j, u.x * x + w.x * y, u.y * x + w.y * y, u.z * x + w.z * y); A.setXYZ(j, q.x + N.getX(j) * this.r, q.y + N.getY(j) * this.r, q.z + N.getZ(j) * this.r); } }
    A.needsUpdate = N.needsUpdate = true;
  }
}

const LX = 0.0, LY = 0.012, LS = 1.95, RAD = 0.054;
export class Threading extends Act {
  private i = 0; private line!: Strand; private tip = V(); private tv = V(); private fingers = V(); private got: THREE.Vector3[] = []; private glass: Gauge | null = null; private strand: THREE.Group | null = null; private ex = 0.03; private ey = -0.02; private push = 0; private shy = 0; private th = 0; private look = V(); private T = 0; private fray = 0; private thru = 0; private late = 0;
  begin(c: Ctx) {
    this.g.position.set(0, 0, 0); this.line = new Strand(YARN); this.g.add(this.line.m); this.got = [onMachine(c, SPOOL)]; this.tip.copy(onMachine(c, [100, 262, 30])); this.fingers.copy(this.tip); onMachine(c, GUIDES[0], this.look); c.set.part.lever.position.y = LEVER_Y; c.set.part.bar.position.y = 0.004;
  }
  /** the reading glass, with the needle's eye and the thread's end in its field; what is in it is cut off at its ring */
  private lens(c: Ctx) {
    const m = kit('cr_sew_kit'); this.glass = new Gauge(c.hud, m, { field: [0, 0, 0], bigeye: [0, 0, -0.012], glass: [0, 0, 0], glint: [0, 0, 0] }, LX, LY, LS); const col = YARN, e = (this.strand = new THREE.Group()), mat = new THREE.MeshLambertMaterial({ color: col }), dk = new THREE.MeshLambertMaterial({ color: new THREE.Color(col).multiplyScalar(0.62) });
    // two plies wound round each other, coming in from the lower right, the end of it parted in fine hairs
    for (const s of [0, 1]) { const P: THREE.Vector3[] = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 21 + s * Math.PI, r = 0.0021 * Math.min(1, 0.35 + u * 7); P.push(V(u * 0.085, -u * u * 0.055 + Math.cos(a) * r, Math.sin(a) * r)); } const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 120, 0.0023, 7), s ? dk : mat); e.add(t); }
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.24; const h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.002, 0, 0), V(-0.004, Math.sin(a) * 0.003, 0), V(-0.009, Math.sin(a) * 0.0075, 0.001 * i)]), 8, 0.0006, 5), i % 2 ? dk : mat); h.name = 'hair'; e.add(h); }
    this.glass.g.add(e); const clip = (x: THREE.Material) => clipRound(x as THREE.MeshLambertMaterial, c.hud); for (const n of ['bigeye']) for (const q of geoOf(this.glass.p[n])) q.material = clip((q.material as THREE.Material).clone()); clip(mat); clip(dk); for (const q of geoOf(e)) q.castShadow = q.receiveShadow = false;
  }
  view(c: Ctx): View { const n = this.i >= 3; const at = this.look; return { at, d: n ? 0.43 : this.i ? 0.46 : 0.5, pitch: n ? 0.42 : 0.3, yaw: n ? -0.12 : this.i === 2 ? 0.34 : 0.16, sx: n ? -0.03 : 0.0, sy: n ? -0.05 : 0.0 }; void c; }
  step(c: Ctx) {
    this.t += c.dt; this.T += c.dt; const dt = c.dt, show = !c.taken; this.glass?.step(dt);
    if (this.i < 3) {
      const go = onMachine(c, GUIDES[this.i]); this.look.lerp(go, 1 - Math.exp(-5 * dt)); const q = show ? go.clone().add(V(0.075 + Math.sin(this.t * 1.8) * 0.02, 0.012 + Math.cos(this.t * 2.3) * 0.012, 0.03)) : c.face(V(go.x, go.y, go.z)); this.sure = { p: go.clone(), down: true };
      const dx = q.x - go.x, dy = q.y - go.y, dz = q.z - go.z, L = Math.hypot(dx, dy, dz), m = 0.17; if (L > m) q.copy(go).add(V(dx, dy, dz).multiplyScalar(m / L)); this.fingers.lerp(q.add(V(0.013, 0.006, 0.012)), 1 - Math.exp(-(show ? 5 : 18) * dt));
      // the end trails the fingers on its short length of thread
      const want = V(this.fingers.x - 0.016, this.fingers.y - 0.007 - 0.004 * Math.abs(Math.sin(this.t * 3)), this.fingers.z - 0.006); this.tv.addScaledVector(want.sub(this.tip), 320 * dt).multiplyScalar(Math.exp(-17 * dt)); this.tip.addScaledVector(this.tv, dt); const d = Math.hypot(this.tip.x - go.x, this.tip.y - go.y);
      if (!show && this.T > 0.25 && d < 0.0095 * c.ease) { this.got.push(go.clone()); if (this.i === 2) this.got.push(...HOOKS.map((h) => onMachine(c, h))); this.i++; this.k = this.i * 0.2; this.T = 0; c.snd('ct_pick', 0.5); c.snd('mn_tink', 0.16); c.flash(go, 0.7); c.kick(0.1); if (this.i === 3) { this.lens(c); c.snd('switch', 0.25); } }
      this.draw(this.tip); c.hold(1, this.fingers, 'pinch', 4.0, [0.36, -0.3, -0.1]); c.hold(-1, onMachine(c, [-62, 40, 46]), 'relaxed', Math.PI, [-0.4, -0.34, -0.2]); return;
    }
    const eye = onMachine(c, EYE); this.look.lerp(V(eye.x, eye.y + 0.016, eye.z), 1 - Math.exp(-5 * dt)); const e = this.strand!, S = LS;
    if (this.thru > 0) { // through: the thread runs in after its end
      this.thru += dt; const u = clamp01(this.thru / 0.45); this.ex = near(this.ex, 0, 20, dt); this.ey = near(this.ey, 0, 20, dt); e.position.set(this.ex - u * 0.034, this.ey + u * 0.004, 0.012 - u * 0.03); this.fingers.lerp(V(eye.x - 0.035 * u + 0.02, eye.y + 0.002, eye.z + 0.016), 1 - Math.exp(-9 * dt)); this.got[this.got.length - 1]; this.draw(V(eye.x - 0.03 * u, eye.y - 0.004, eye.z + 0.01), eye);
      if (this.thru > 0.75 && this.glass) this.glass.out = true; this.hands(c, eye); if (this.thru > 1.15) this.done = true; return;
    }
    // the glass: the end goes where the pointer is, and wavers; the press carries it forward
    const h = c.over(), tx = show ? 0.02 + Math.sin(this.t * 1.7) * 0.012 : clamp((h.x - LX) / S, -0.045, 0.045), ty = show ? -0.004 + Math.cos(this.t * 2.2) * 0.012 : clamp((h.y - LY) / S, -0.045, 0.045), w = 0.0042 / c.ease;
    this.th += dt; const wx = wander(this.th * 1.5, 1) * w * 0.8, wy = wander(this.th * 1.2, 4) * w; if (this.push <= 0 && this.shy <= 0) { this.ex = near(this.ex, tx + wx, 11, dt); this.ey = near(this.ey, ty + wy, 11, dt); }
    this.sure = { p: V(LX, LY, 0), over: true, down: this.T > 0.9 && Math.abs(this.ex) < 0.0024 && Math.abs(this.ey) < 0.006 && this.push <= 0 }; this.late += dt;
    if (c.hit && !show && this.push <= 0 && this.shy <= 0 && this.T > 0.35) this.push = 0.001;
    if (this.push > 0) { this.push += dt / 0.12; if (this.push >= 1) { const ax = Math.abs(this.ex), ay = Math.abs(this.ey), R = 0.0064 + 0.0016 * (c.ease - 1) * 3; this.push = 0;
      if (ax < R && ay < 0.017) { const fine = ax < R * 0.55 && ay < 0.012; this.marks.push(fine ? 1 : 0.8); this.thru = 0.001; c.snd('vx_lift', 0.3); c.snd('mn_ding', fine ? 0.3 : 0.12); this.glass!.jolt(1.2); c.flash(c.top.worldToLocal(c.hud.localToWorld(V(LX, LY, 0.05))), fine ? 1.1 : 0.55); this.k = 1; if (fine) c.spark(c.top.localToWorld(eye.clone()), 14, 0xffe0a0, 0.3); }
      else { this.marks.push(clamp01(0.55 - (ax - R) * 14)); this.shy = 1; this.fray = Math.min(1, this.fray + 0.5); c.snd('mn_tink', 0.3); this.glass!.jolt(-0.9); c.kick(0.15); } } }
    if (this.shy > 0) { this.shy -= dt * 2.6; this.ex += Math.sign(this.ex || 1) * dt * 0.03 * Math.max(0, this.shy); this.ey -= dt * 0.02; }
    const z = 0.013 - this.push * 0.012, sx = Math.sign(this.ex || 1) * Math.max(0, this.shy); e.position.set(this.ex, this.ey, z); e.rotation.z = near(e.rotation.z, clamp((tx - this.ex) * 9, -0.35, 0.35) + sx * 0.8 + Math.sin(this.t * 9) * 0.02, 12, dt); e.scale.setScalar(1 + this.push * -0.08); for (const o of e.children) if (o.name === 'hair') o.scale.set(1 + this.fray * 0.7, 1 + this.fray * 1.5, 1);
    // and outside the glass, at their own size, the fingers do the same
    this.fingers.lerp(V(eye.x + 0.021 + this.ex * 0.25, eye.y - 0.002 + this.ey * 0.25, eye.z + 0.022 - this.push * 0.006), 1 - Math.exp(-14 * dt)); this.draw(V(eye.x + 0.002 + this.ex * 0.12, eye.y + this.ey * 0.12, eye.z + 0.008 - this.push * 0.006)); this.hands(c, eye);
  }
  private hands(c: Ctx, eye: THREE.Vector3) { c.hold(1, this.fingers, 'pinch', 4.0, [0.42, -0.3, -0.04]); if (this.glass) c.hold(-1, c.top.worldToLocal(c.hud.localToWorld(V(LX - 0.122 * LS, LY - 0.081 * LS + this.glass.g.position.y - LY, 0.012))), 'pinch', 4.0, [-0.34, -0.4, -0.08]); void eye; }
  private draw(tip: THREE.Vector3, eye?: THREE.Vector3) {
    const p = [...this.got], l = p[p.length - 1], f = this.fingers; if (eye) { p.push(eye, tip); this.line.set(sag(p)); return; } const d = l.distanceTo(f); p.push(V((l.x + f.x) / 2, (l.y + f.y) / 2 - 0.02 - d * 0.12, (l.z + f.z) / 2 + 0.01), f.clone(), V((f.x + tip.x) / 2, (f.y + tip.y) / 2 + 0.002, (f.z + tip.z) / 2), tip); this.line.set(p);
  }
  end(c: Ctx) { this.glass?.gone(); c.set.part.bar.position.y = 0; }
}
export const LEVER_Y = 0.196;
/** points along the thread's fixed way, with a little droop between */
const sag = (p: THREE.Vector3[]) => p.flatMap((a, i) => { const b = p[i + 1]; return b ? [a, a.clone().lerp(b, 0.5).add(V(0, -a.distanceTo(b) * 0.02, 0))] : [a]; });
/** the whole way through the machine to the needle's eye, for the stitching */
export const threaded = (c: Ctx, lever: number, bar: number) => sag([SPOOL, GUIDES[0], GUIDES[1], [GUIDES[2][0], GUIDES[2][1] + lever, GUIDES[2][2]], ...HOOKS, [EYE[0], EYE[1] + bar, EYE[2]]].map((p) => onMachine(c, p)));
/** draw a material only inside the glass's ring (the gauges' plane is one metre before the eye) */
function clipRound(m: THREE.MeshLambertMaterial, hud: THREE.Group) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{ vec3 q = -vViewPosition; vec2 h = q.xy / -q.z; if (length(h - vec2(${LX.toFixed(4)}, ${LY.toFixed(4)})) > ${(RAD * LS).toFixed(4)}) discard; }`); }; const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => key + '|round'; void hud; return m;
}
