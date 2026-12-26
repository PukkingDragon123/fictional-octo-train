// DR. CALDER AT WORK (HumanRig, src/entities/researcher.ts): she has the hall to herself. She sits at her desk and types,
// reads the drives, looks in on the unit, writes, pours herself a coffee, stops in the aisle to look up at the great screen,
// and now and then at you. On the floors further down she does none of it. One body does for every floor: the slab hides her
// while she is moved (hall.ts).
import * as THREE from 'three';
import { createResearcher, type Researcher } from '../../../entities/researcher';
import { GLASS } from './stuff';

interface Post { x: number; z: number; face: number; stay: [number, number]; do: 'sit' | 'read' | 'write' | 'touch' | 'watch' | 'pour'; look?: [number, number, number] }
const POSTS: Record<string, Post> = {
  desk: { x: -1.95, z: -1.80, face: Math.PI, stay: [24, 40], do: 'sit' },
  drives: { x: -3.0, z: -7.28, face: Math.PI, stay: [7, 12], do: 'touch', look: [-3.0, 1.3, -8.2] },
  cpu: { x: 1.35, z: -7.25, face: Math.PI, stay: [8, 13], do: 'write', look: [1.3, 1.4, -8.2] },
  window: { x: -6.75, z: -7.62, face: Math.PI + .35, stay: [9, 15], do: 'write', look: [-7.6, 1.4, -11.2] },
  coffee: { x: -7.35, z: -7.85, face: Math.PI, stay: [7, 9], do: 'pour', look: [-7.4, .95, -8.6] },
  aisle: { x: .12, z: -3.7, face: Math.PI - .2, stay: [9, 14], do: 'watch' },
};
const DAY = ['aisle', 'desk', 'cpu', 'aisle', 'desk', 'window', 'coffee', 'aisle', 'desk', 'drives'];
/** the ways she walks: along the drives, between the rows, and down the aisle that joins them */
const ROWS = [-7.18, -4.05, -1.12];
const ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Calder {
  readonly group = new THREE.Group(); readonly rig: Researcher; private i = 0; private stay = 0; private t = 0; private path: THREE.Vector2[] = []; private speed = 0; private yaw = Math.PI; private lookT = 6; private atYou = 0; private wrote = 0; floor = 0;
  private sun = new THREE.DirectionalLight(0xf4f3ea, 1.7); private sky = new THREE.HemisphereLight(0xe6eae8, 0x5c5548, 1.15); private glow = new THREE.DirectionalLight(0xffdf9a, .9); private warm = new THREE.PointLight(0xffa85c, 0, 7, 1.6);
  constructor() {
    this.rig = createResearcher({ glasses: true, slacks: true, name: 'Dr. Iris Calder', blouse: 0x6d8794 }); this.rig.skin.castShadow = false; this.rig.setExpression('');
    this.sun.position.set(1.5, 9, 2.5); this.glow.position.set(0, 4.4, -9); this.group.add(this.rig.root, this.sun, this.sun.target, this.sky, this.glow, this.glow.target, this.warm); this.sit('aisle');
  }
  private sit(k: string) { const p = POSTS[k]; this.i = DAY.indexOf(k); this.rig.root.position.set(p.x, 0, p.z); this.yaw = p.face; this.stay = p.stay[0]; this.t = 0; this.path = []; }
  /** which floor she is on: on the first she works; on the second she stands and does nothing; on the third she has found a corner */
  on(f: number) {
    if (f === this.floor) return; this.floor = f; const r = this.rig.root.position; this.path = []; this.rig.clearGesture(); this.warm.intensity = 0; this.sky.color.set(0xe6eae8);
    if (f === 0) this.sit('aisle');
    else if (f === 1) { r.set(-.62, 0, -6.1); this.yaw = Math.PI + .12; this.warm.position.set(.05, 1.4, -6.7); this.warm.intensity = 3; }
    else { r.set(-5.02, 0, -8.32); this.yaw = Math.PI; this.warm.position.set(-6.45, 1.4, -7.7); this.warm.intensity = 3.2; this.sky.color.set(0xf0dfae); }
    // her coat has stopped swinging before anybody sees her
    this.rig.root.rotation.y = this.yaw; for (let i = 0; i < 30; i++) this.rig.update(.05, { stance: 'stand', hasPack: false, hasWatch: false, speed: 0, lookYaw: 0, fidget: false } as never);
  }
  /** put her somewhere at once, for a picture */
  pose(k: string) { this.sit(k); }
  private next() {
    const a = this.rig.root.position; this.i = (this.i + 1) % DAY.length; const p = POSTS[DAY[this.i]], row = (z: number) => ROWS.reduce((m, q) => (Math.abs(q - z) < Math.abs(m - z) ? q : m)), ra = row(a.z), rb = row(p.z), P: THREE.Vector2[] = [];
    if (Math.abs(a.z - ra) > .15) P.push(new THREE.Vector2(a.x + (Math.abs(a.x) > .8 ? (a.x > 0 ? -.55 : .72) : 0), ra)); if (ra !== rb) { P.push(new THREE.Vector2(.1, ra)); P.push(new THREE.Vector2(.1, rb)); } P.push(new THREE.Vector2(p.x + (p.do === 'sit' ? .72 : 0), rb)); P.push(new THREE.Vector2(p.x, p.z)); this.path = P; this.t = 0; this.rig.clearGesture();
  }
  /** where her shade falls (stuff.ts uWho): x, z, how tall, how much */
  who(v: THREE.Vector4) { const p = this.rig.root.position, s = this.floor === 0 && !this.path.length && POSTS[DAY[this.i]].do === 'sit'; v.set(p.x, p.z, s ? .95 : 1.35, 1); }
  update(dt: number, eye: THREE.Vector3) {
    const r = this.rig, p = r.root.position; this.t += dt; const base = { stance: 'stand' as const, hasPack: false, hasWatch: false };
    this.sun.target.position.copy(p); this.glow.target.position.copy(p); this.glow.target.position.y = 1; this.sun.position.set(p.x + 1.5, 9, p.z + 3);
    if (this.floor > 0) { r.root.rotation.y = this.yaw; r.lookAt(null); r.update(dt * .3, { ...base, speed: 0, lookYaw: 0, fidget: false } as never); return; }
    if (this.path.length) {
      const q = this.path[0], dx = q.x - p.x, dz = q.y - p.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), turn = ang(want - this.yaw); this.speed += ((Math.abs(turn) > .9 ? .25 : 1.12) - this.speed) * Math.min(1, dt * 4); this.yaw += Math.max(-dt * 4.2, Math.min(dt * 4.2, turn));
      const go = Math.min(d, this.speed * dt); if (d > 1e-3) { p.x += (dx / d) * go; p.z += (dz / d) * go; } if (d < .1) this.path.shift(); r.root.rotation.y = this.yaw; r.lookAt(null); r.update(dt, { ...base, speed: this.speed, fidget: false } as never); if (!this.path.length) { const o = POSTS[DAY[this.i]]; this.stay = o.stay[0] + Math.random() * (o.stay[1] - o.stay[0]); this.t = 0; } return;
    }
    // at a post: turned to it, its work done, a look up at the screen, a look at you
    const o = POSTS[DAY[this.i]]; this.speed = 0; const turned = o.do === 'watch' && this.t > 4.6; this.yaw += ang((turned ? .16 : o.face) - this.yaw) * Math.min(1, dt * 3.4); p.x += (o.x - p.x) * Math.min(1, dt * 5); p.z += (o.z - p.z) * Math.min(1, dt * 5); this.lookT -= dt; this.atYou -= dt; if (this.lookT < 0) { this.lookT = 9 + Math.random() * 12; this.atYou = 2.6; }
    let look: THREE.Vector3 | null = o.look ? new THREE.Vector3(...o.look) : null, act = ''; const up = this.t % 13 > 9.4;
    if (o.do === 'sit') { act = up ? '' : 'type'; if (up) look = new THREE.Vector3(GLASS.x, GLASS.y, GLASS.z); else look = new THREE.Vector3(p.x, .9, p.z - 1.0); }
    else if (o.do === 'touch') act = this.t % 5 < 3 ? 'type' : '';
    else if (o.do === 'pour') act = this.t < 2.4 ? 'type' : this.t % 5 < 1.8 ? 'drink' : '';
    else if (o.do === 'write') { if (this.t - this.wrote > 6 || this.t < this.wrote) { this.wrote = this.t; r.gesture('clipboard', { dur: 4.6 }); } }
    else if (o.do === 'watch') look = turned ? eye : new THREE.Vector3(GLASS.x, GLASS.y, GLASS.z);
    if (this.atYou > 0 && o.do !== 'sit' && o.do !== 'watch') look = eye; r.root.rotation.y = this.yaw; r.lookAt(look); r.update(dt, { ...base, speed: 0, full: o.do === 'sit' ? 'sit' : '', action: act, actionDur: 1.6, fidget: !act } as never);
    if (this.t > this.stay) this.next();
  }
  dispose() { this.rig.dispose(); }
}
