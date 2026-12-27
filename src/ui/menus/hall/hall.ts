// THE HALL: the main menu's room (public/models/hall, made by tools/blender/hall). A control hall under the Institute with a
// screen the size of its wall; the menu is what is on the screen. Leave it alone and the view goes down: through the tiles,
// the concrete and its bars and pipes, into the same hall one floor below, where something is not right; and on, and on,
// until the hall it comes to is the first one again. A choice pushes the view into the glass; closing what it opened pulls it out.
//   const H = await Hall.make(); stage.add(H); stage.show('hall'); H.set(words); H.key(e); await H.push(); await H.pull();
import * as THREE from 'three';
import type { StageRoom, Hot, Grade } from '../monitor/stage';
import { ambience, bed, sample, sfx } from '../sfx';
import { calm } from '../settings';
import { all, floorU, thingMat, wallMat, tubeMat, paneMat, GLASS, HALL, type FloorU } from './stuff';
import { loadHall, type HallPack, type Place } from './pack';
import { Feed } from './feed';
import { Glass, type Word } from './glass';
import { Calder } from './calder';

/** how each floor is lit: the ceiling's tubes, the lamps, the screen's spill; how unsteady the tubes are; how thick the air */
const LOOK = [
  { r: [.96, 1.0, 1.03], g: [1.3, .80, .44], b: [1.7, 1.75, 1.8], un: .0, haze: .16, air: [.40, .30, .16, .0] },
  { r: [.95, .97, .92], g: [1.35, .84, .45], b: [1.7, 1.7, 1.7], un: .5, haze: .22, air: [.20, .42, .10, .22] },
  { r: [1.0, .94, .74], g: [1.4, .94, .52], b: [1.7, 1.65, 1.5], un: 1, haze: .30, air: [.05, .62, .0, .50] }];
const GLOWS = new Set(['tape', 'cpu_a', 'cpu_b', 'scope', 'console_a', 'console_b', 'console_c', 'screen', 'airlock']), EMIT: Record<string, number> = { lightbox: 4.2, airlock: 3.0, airdoor: 1.8, floorlamp: 1.9, screen: 2.6, vitals: 1.5 };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), rad = THREE.MathUtils.degToRad;
const seat = (p: Place, o = new THREE.Matrix4()) => o.compose(p3.set(p[1], p[2], p[3]), q4.setFromEuler(e3.set(rad(p[5]), rad(p[4]), rad(p[6]), 'YXZ')), s3.setScalar(p[7]));
const ease = (t: number) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface Unit { g: THREE.Group; u: FloorU; under: THREE.Group; reels: { m: THREE.InstancedMesh; at: THREE.Matrix4[] } | null; tubes: THREE.InstancedMesh | null }

export class Hall implements StageRoom {
  readonly id = 'hall'; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(50, 16 / 9, .08, 46); hots: Hot[] = [];
  grade: Grade = { own: true, drawn: true, exposure: 1.2, lift: [.95, .98, 1.04], gain: [1.03, 1, .96], contrast: 1.05, sat: 1.16, vig: .5, haze: .18, hazeColor: 0x8d9698, ao: .7, aoRad: .32, scatter: .12, bounce: .10, shafts: [new THREE.Vector3(GLASS.x, GLASS.y, GLASS.z)], shaftK: .22, shaftColor: 0xffe9b8 };
  readonly glass: Glass; readonly feed: Feed; readonly calder = new Calder(); private units: Unit[] = []; private dust: THREE.Points;
  /** metres gone down, and how it moves */
  down = 0; private vel = 0; private idle = 0; private mode: 'rest' | 'sink' | 'home' = 'rest'; private went = false;
  /** 0 in the room .. 1 the glass fills the view */
  private inK = 0; private fly: { from: number; to: number; t: number; dur: number; done: () => void } | null = null; private px = 0; private py = 0; private tx = 0; private ty = 0; private t = 0; private hum = 0;
  /** seconds left alone before it goes down; the way down never starts while this is false */
  wait = 14; sinks = true;
  /** pressing the airlock, the unit's window */
  onDoor?: () => void; onUnit?: () => void;

  /** the air of the place, all recorded: the machines, the tubes, the tape drives' motors, and lower down a tone with no source */
  private air: ReturnType<typeof bed> | null = null;
  enter() { ambience(null); this.air ??= bed(['server_hum', 'hum_fluoro', 'mn_loop_motor', 'obs_room_hum']); }
  leave() { this.air?.stop(); this.air = null; ambience('room'); }

  static async make() { return new Hall(await loadHall()); }
  constructor(private pack: HallPack) {
    all.tTiles.value = pack.tiles; this.feed = new Feed(pack); this.glass = new Glass(this.feed);
    this.units = pack.floors.map((_, i) => this.unit(i)); this.scene.add(this.glass.mesh, this.calder.group); this.dust = this.motes(); this.scene.add(this.dust); this.place(0);
    const hot = (key: string, w: number, h: number, x: number, y: number, z: number, press: () => void) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 })); m.position.set(x, y, z); m.userData.noGlow = true; this.near.add(m); this.hots.push({ key, objs: [m], label: '', press }); };
    this.scene.add(this.near); hot('door', 2.3, 2.7, 7.7, 1.4, -8.4, () => this.onDoor?.()); hot('unit', 3.1, 2, -7.62, 2.2, -8.7, () => this.onUnit?.());
  }
  /** what is pressed goes with the nearest floor */
  private near = new THREE.Group();

  private unit(i: number): Unit {
    const F = this.pack.floors[i], u = floorU(), g = new THREE.Group(), under = new THREE.Group(), L = LOOK[i] ?? LOOK[2]; u.uR.value.setRGB(L.r[0], L.r[1], L.r[2]); u.uG.value.setRGB(L.g[0], L.g[1], L.g[2]); u.uB.value.setRGB(L.b[0], L.b[1], L.b[2]); F.creep.forEach((c, k) => u.uCreep.value[k]?.set(...c));
    const su = { ...floorU(), uY: u.uY }; su.uR.value.setRGB(1.0, .97, .90); if (i) su.uG.value.setRGB(2.1, 1.55, .92); else su.uG.value.setRGB(1.5, .92, .46); su.uB.value.setRGB(.55, .62, .70); (su as { plain?: boolean }).plain = true;
    const room = new THREE.Mesh(F.room, wallMat(u, F.roomL, false)); g.add(room); const cut = new THREE.Mesh(F.slab, wallMat(su, F.slabL, true)); cut.position.set(0, 0, 0); under.add(cut); let reels: Unit['reels'] = null, tubes: Unit['tubes'] = null; const crts: { m: THREE.Matrix4; k: number }[] = [];
    const lay = (P: Place[], to: THREE.Group, fu: FloorU) => {
      const by = new Map<string, Place[]>(); for (const p of P) (by.get(p[0]) ?? by.set(p[0], []).get(p[0])!).push(p);
      for (const [name, ps] of by) {
        const d = this.pack.things.get(name); if (!d) { console.warn('hall: no', name); continue; } const im = new THREE.InstancedMesh(d.geo.clone(), thingMat(fu, d, F.cornerL, EMIT[name] ?? 2.4, GLOWS.has(name)), ps.length); im.geometry.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(ps.map((p) => p[8])), 1));
        ps.forEach((p, k) => { im.setMatrixAt(k, seat(p, m4)); for (const a of d.anchors) if (a.kind !== 'reel') { const A = new THREE.Matrix4().fromArray(a.m).transpose(), B = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), C = new THREE.Matrix4().multiplyMatrices(B, A).multiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1)); crts.push({ m: new THREE.Matrix4().multiplyMatrices(seat(p), C).multiply(new THREE.Matrix4().makeScale(a.w, a.h, 1)), k: crts.length * 3 + (a.kind === 'scope' ? 1 : 0) }); } });
        im.computeBoundingSphere(); to.add(im); if (name === 'reel') reels = { m: im, at: ps.map((p) => seat(p)) };
      }
    };
    lay(F.things, g, u); lay(F.under, under, su);
    if (crts.length) { const q = new THREE.PlaneGeometry(1, 1); q.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(crts.map((c) => c.k)), 1)); tubes = new THREE.InstancedMesh(q, tubeMat(), crts.length); crts.forEach((c, k) => tubes!.setMatrixAt(k, c.m)); tubes.frustumCulled = false; g.add(tubes); }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9), paneMat(u)); pane.position.set(-7.62, 2.2, HALL.zWall + .05); pane.renderOrder = 4; g.add(pane);
    this.scene.add(g, under); return { g, u, under, reels, tubes };
  }
  /** dust in the light of the screen */
  private motes() {
    const n = 220, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(Math.random() - .5) * 12, Math.random() * 6 + .4, -8 + Math.random() * 11], i * 3); k[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 1));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: all.uT, tScreen: all.tScreen }, vertexShader: 'in float aK; uniform float uT; out float vA; void main(){ vec3 p = position; p += vec3(sin(uT * .11 + aK * 40.) * .5, sin(uT * .07 + aK * 71.) * .4, cos(uT * .09 + aK * 23.) * .4); vec4 m = modelViewMatrix * vec4(p, 1.); vA = (.35 + .65 * aK) * smoothstep(.4, 2.2, -m.z) * smoothstep(13., 5., -m.z) * (.5 + .5 * sin(uT * .8 + aK * 90.)); gl_PointSize = 1. + step(.8, aK) + step(-m.z, 3.); gl_Position = projectionMatrix * m; }', fragmentShader: 'precision highp float; uniform sampler2D tScreen; in float vA; out vec4 o; void main(){ o = vec4((vec3(.10) + textureLod(tScreen, vec2(.5), 12.).rgb * .30) * vA, 1.); }' })); o.frustumCulled = false; return o;
  }

  // ---------------------------------------------------------------- the words
  set(items: Word[], keep?: string) { this.glass.set(items, keep); }
  /** the arrows and Enter; anything pressed calls the view back to the nearest floor */
  key(e: KeyboardEvent): boolean {
    if (this.fly || this.inK > .01) return false; const k = e.key; this.wake();
    if (k === 'ArrowDown' || k === 's' || k === 'S') { if (this.glass.step(1)) sfx('hover'); return true; } if (k === 'ArrowUp' || k === 'w' || k === 'W') { if (this.glass.step(-1)) sfx('hover'); return true; }
    if (k === 'Enter' || k === ' ') { const w = this.glass.picked; if (w) { sfx('confirm'); w.act(); } return true; } return false;
  }
  private uv(ray: THREE.Ray | null): [number, number] | null { if (!ray) return null; const p = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -GLASS.z), p3); if (!p) return null; const u = (p.x - GLASS.x) / GLASS.w + .5, v = (p.y - this.glass.mesh.position.y) / GLASS.h + .5; return u < 0 || u > 1 || v < 0 || v > 1 ? null : [u, v]; }
  /** the pointer: -1..1 across and down, and the ray it throws; true when it is over a word */
  pointer(nx: number, ny: number, ray: THREE.Ray | null): boolean {
    if (Math.abs(nx - this.tx) + Math.abs(ny - this.ty) > .012) this.wake(); this.tx = nx; this.ty = ny; if (this.fly || this.inK > .01) return false; const q = this.uv(ray), i = q ? this.glass.at(...q) : -1; if (i >= 0 && this.glass.select(i)) sfx('hover'); return i >= 0;
  }
  /** a press on the glass: the word under it, at once */
  press(ray: THREE.Ray | null): boolean { if (this.fly || this.inK > .01) return false; this.wake(); const q = this.uv(ray), i = q ? this.glass.at(...q) : -1; if (i < 0) return false; this.glass.select(i); sfx('confirm'); this.glass.picked?.act(); return true; }
  /** somebody is there: stop, and settle at the nearest floor */
  private wake() { this.idle = 0; if (this.mode === 'sink') this.mode = 'home'; }
  private floorNear() { return Math.round(this.down / HALL.pitch); }

  // ---------------------------------------------------------------- into the glass and out of it
  /** the view goes into the screen until it is all there is */
  push(ms = 1250): Promise<void> { if (this.mode === 'sink') this.mode = 'home'; sample('whoosh', .3, .7); this.feed.fine(true); return this.flight(1, calm() ? 260 : ms); }
  pull(ms = 1100): Promise<void> { this.idle = 0; return this.flight(0, calm() ? 260 : ms); }
  private flight(to: number, ms: number) { return new Promise<void>((done) => { this.fly?.done(); this.fly = { from: this.inK, to, t: 0, dur: ms / 1000, done }; }); }
  get flying() { return !!this.fly; }

  // ---------------------------------------------------------------- the frame
  /** which floors stand where: the stack has no end, floor k is hall k mod n, and only what the view can reach is drawn */
  private place(eyeY: number) {
    const n = this.units.length, P = HALL.pitch; for (const U of this.units) { U.g.visible = false; U.under.visible = false; } const top = Math.floor(-(eyeY + 6) / P), k0 = Math.max(0, top);
    for (let k = k0; k < k0 + 3; k++) {
      // hall k lies from -kP to -kP + 7.6; its slab under it
      const y = -k * P, U = this.units[((k % n) + n) % n], seen = eyeY < y + HALL.high + 1.2 && eyeY > y - 1.2, cut = eyeY < y + 1.6 && eyeY > y - HALL.slab - 1.7; if (!seen && !cut) continue; U.g.position.y = U.under.position.y = y; U.u.uY.value = y; if (seen) U.g.visible = true; if (cut) U.under.visible = true;
    }
  }
  frame(aspect: number) { this.cam.aspect = aspect; this.cam.fov = aspect >= 1.5 ? 50 : Math.min(74, 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(rad(25)) * (1.5 / aspect) ** .8))); this.cam.updateProjectionMatrix(); }
  update(dt: number, t: number) {
    this.t = t; all.uT.value = t; const P = HALL.pitch; this.idle += dt; const near = this.floorNear() * P;
    // the way down: it never stops of itself, it only slows where a hall is squarely in view
    if (this.mode === 'rest' && this.sinks && this.idle > this.wait && !this.fly && this.inK < .01) { this.mode = 'sink'; if (!this.went) { this.went = true; sample('lintel_creak', .3, .55); } }
    if (this.mode === 'sink') { const f = ((this.down % P) + P) % P, slow = Math.min(f, P - f), v = .055 + .20 * sm(.0, 1.1, slow); this.vel += (v - this.vel) * Math.min(1, dt * .7); this.down += this.vel * dt; }
    else if (this.mode === 'home') { const d = near - this.down; this.vel += (Math.max(-3.4, Math.min(3.4, d * 1.9)) - this.vel) * Math.min(1, dt * 5); this.down += this.vel * dt; if (Math.abs(d) < .004 && Math.abs(this.vel) < .02) { this.down = near; this.vel = 0; this.mode = 'rest'; } }
    if (this.down > P * this.units.length * 40) this.down -= P * this.units.length * 40;
    if (this.fly) { const f = this.fly; f.t += dt; const k = Math.min(1, f.t / f.dur); this.inK = f.from + (f.to - f.from) * ease(k); if (k >= 1) { this.fly = null; this.inK = f.to; if (!f.to) this.feed.fine(false); f.done(); } }
    this.look(dt); this.glass.update(dt); this.feed.update(dt);
    const k = this.floorNear(), n = this.units.length, i = ((k % n) + n) % n; this.near.position.y = -k * P; this.glass.mesh.position.y = GLASS.y - k * P; this.glass.level(i); const own = i === this.units.length - 1 && i ? this.self : null; if (own !== this.feed.own) { this.feed.own = own; this.feed.snow = 1; }
    // she is moved while there is only concrete to see
    this.calder.on(i); this.calder.group.position.y = -k * P; this.calder.update(dt, p3.copy(this.cam.position).sub(this.calder.group.position)); this.units.forEach((U, q) => { if (q === i) this.calder.who(U.u.uWho.value); else U.u.uWho.value.w = 0; });
    this.dust.position.y = -k * P;
    for (const [q, U] of this.units.entries()) { if (!U.g.visible) continue; const un = LOOK[q]?.un ?? 1; const h = Math.sin(t * 31 + q) * Math.sin(t * 7.3) * Math.sin(t * 1.9 + q * 2); U.u.uFlick.value = 1 - un * (h > .62 ? .28 : 0) - un * .03 * Math.sin(t * 50); if (U.reels) { const R = U.reels; R.at.forEach((m, j) => { const run = Math.sin(t * .13 + Math.floor(j / 2) * 2.1) > -.35 && q < 2; const s = run ? t * (j % 2 ? 1.35 : 1.1) * (q ? -1 : 1) : j; R.m.setMatrixAt(j, m4.makeRotationZ(-s).premultiply(m)); }); R.m.instanceMatrix.needsUpdate = true; } }
    const lk = LOOK[i] ?? LOOK[0]; this.grade.haze = lk.haze; const deep = sm(1.4, 3, Math.abs(this.down - k * P)); this.air?.mix(lk.air.map((v) => v * (1 - .7 * deep) * (1 - .35 * this.inK))); this.hum -= dt; if (this.hum < 0) { this.hum = 11 + Math.random() * 16; if (this.inK < .5) sample(['mn_relay', 'vent_clank', 'drip'][Math.floor(Math.random() * 3)], .10, .8 + Math.random() * .3); }
  }
  private look(dt: number) {
    const c = this.cam, P = HALL.pitch, still = calm() ? 0 : 1; this.px += (this.tx - this.px) * Math.min(1, dt * 2.6); this.py += (this.ty - this.py) * Math.min(1, dt * 2.6); const t = this.t;
    const f = ((this.down % P) + P) % P, off = Math.min(f, P - f), slab = sm(1.1, 2.4, f) * (1 - sm(4.4, 6.2, f));
    // the room: a tall man's eye at the back of the hall; through the slab the view leans in on the cut
    const ry = 2.0 - this.down, x = this.px * .34 * still + Math.sin(t * .13) * .05 * still, y = ry - this.py * .16 * still + Math.sin(t * .21) * .02 * still, z = 3.95 - slab * .55, near = -this.floorNear() * P, a = this.inK;
    const fit = Math.min(GLASS.h / 2 / Math.tan(rad(c.fov) / 2), GLASS.w / 2 / (Math.tan(rad(c.fov) / 2) * c.aspect)) * .93, gy = near + GLASS.y, ay = Math.min(1, a * 1.25), w = ay * ay * (3 - 2 * ay);
    c.position.set(x * (1 - a), y + (gy - y) * w, z + (GLASS.z + fit - z) * a); const lift = rad(3.4) * (1 - slab) * (1 - sm(1.2, 3.2, off) * .4), yaw = -this.px * .045 * still, pitch = lift - this.py * .022 * still - (f > 2.6 && f < P - .2 ? sm(6.8, 5.0, f) * .10 * (1 - slab) : 0);
    c.rotation.set(pitch * (1 - a), yaw * (1 - a), 0, 'YXZ'); this.grade.rush = this.fly ? [.5, .5, Math.sin(Math.min(1, this.fly.t / this.fly.dur) * Math.PI) * .30 * still] : undefined; this.place(c.position.y);
  }
  /** the lowest hall's screen is not watching Level 0 any more: it watches this hall, from a corner of it, and the screen in that */
  private eye = new THREE.PerspectiveCamera(64, 560 / 328, .1, 40);
  private self = (r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget) => { const y = this.near.position.y, e = this.eye, d = this.dust.visible; e.position.set(4.9 + Math.sin(this.t * .07) * .5, y + 4.6, 1.15); e.lookAt(-2.6 + Math.sin(this.t * .05) * .8, y + 1.5, -7.2); this.dust.visible = false; this.glass.gain.value = .8; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); r.render(this.scene, e); r.setRenderTarget(null); this.dust.visible = d; this.glass.gain.value = 1.42; };
  preRender(r: THREE.WebGLRenderer) { this.glass.draw(r); }
  /** for the pictures: a floor's depth in metres, at rest there */
  still(down: number) { this.down = down; this.vel = 0; this.mode = 'rest'; this.idle = -1e9; }
  dispose() { this.air?.stop(); this.glass.dispose(); this.feed.dispose(); this.calder.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
