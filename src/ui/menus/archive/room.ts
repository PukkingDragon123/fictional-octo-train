// THE STAGE ROOM OF THE SKILL TREE (round 43): the scenes that stand, their lamps and keys, the camera, its flights and
// the web, as one room of the menu's stage (../monitor/stage.ts), so it is drawn through the same post pass in the lab
// and in a run. At most the scene that is on, the one being flown to and two that wait are standing.
//   room.open(id)       at once            room.fly(id)        by the building's own ways          room.want([ids])  stand ready
import * as THREE from 'three';
import type { Grade, Hot, StageRoom } from '../monitor/stage';
import { facetMats, disposeFacetMats, type FMats } from '../scene/pixtex';
import { cell, cellState } from '../../../game/archive';
import { disposeTwins, Lamps, setLampUniforms, SLOTS } from './lamps';
import { disposeSkinMats, skinMats, type SMats } from './skins';
import { LiveSet } from './live';
import { Fx } from './fx';
import { pose, slide, words, type Pose } from './frame';
import type { Tree } from './tree';
import { Draft } from './draft';
import { Post } from './post';
import { thingsGone } from './things';
import { Flight, placeNext, wayOf } from './flight';
import { LEN, Tunnel, type Kind } from './tunnel';

const O = new THREE.Vector3(), V = new THREE.Vector3();
export class TreeRoom implements StageRoom {
  id = 'skill-tree'; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.12, 120); hots: Hot[] = []; grade: Grade = {};
  readonly fm: FMats; readonly mats: SMats; readonly lamps = new Lamps(); readonly fx = new Fx(); aspect = 16 / 9; t = 0;
  readonly keys: THREE.SpotLight[] = []; private keyOf = 0; cur: LiveSet | null = null; sets: LiveSet[] = []; /** the tree on the right (the screen hangs it on its board) */ web!: Tree; readonly draft = new Draft(); /** how much is written over the picture, 0..1 */ tall = 0; post!: Post; /** (the screen) the drawing keeps out of the way */ bare = false; flight: Flight | null = null; private tun = new Map<Kind, Tunnel>(); private queue: string[] = []; private then = '';
  onLand?: (s: LiveSet) => void; onLeave?: (from: LiveSet, to: LiveSet, far: boolean) => void; /** the shake of the building, 0.. */ shake = 0; /** closer to the scene, 0..1 (the hold) */ push = 0;
  constructor(readonly low: boolean) {
    this.fm = facetMats(low); setLampUniforms(this.lamps.u); const g = skinMats(this.fm, low); let r = g.next(); while (!r.done) r = g.next(); this.mats = r.value; this.scene.background = new THREE.Color(0x050403); this.scene.add(this.fx.group); this.post = new Post(this.mats); this.scene.add(this.draft.g, this.post.g);
    for (let i = 0; i < 2; i++) { const k = new THREE.SpotLight(0xffffff, 0, 17, 0.62, 0.75, 1.1); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0007; k.shadow.normalBias = 0.02; k.shadow.camera.near = 0.6; k.shadow.camera.far = 16; k.shadow.radius = 3; k.position.set(0, 500, 0); this.keys.push(k); this.scene.add(k, k.target); }
    for (const k of ['hall', 'duct', 'void'] as Kind[]) { const n = new Tunnel(k, this.mats); this.tun.set(k, n); this.scene.add(n.g); }
  }
  frame(aspect: number) { this.aspect = aspect; this.cam.aspect = aspect; }
  onTick?: (dt: number, t: number) => void;
  set(id: string) { return this.sets.find((s) => s.c.id === id); }
  private make(id: string, o: THREE.Vector3): LiveSet {
    while (this.sets.length >= SLOTS) { const q = this.sets.filter((s) => s !== this.cur && s !== this.flight?.to && s !== this.flight?.from); this.drop(q.find((s) => !this.queue.includes(s.c.id)) ?? q[0]); }
    const used = new Set(this.sets.map((s) => s.slot.i)); let i = 0; while (used.has(i)) i++; const s = new LiveSet(cell(id)!, this.lamps.slot(i), o.clone(), this.mats, this.fx, this.low); s.state = cellState(id); s.g.visible = false; this.sets.push(s); this.scene.add(s.g); return s;
  }
  drop(s: LiveSet) { s.dispose(); this.sets = this.sets.filter((q) => q !== s); if (this.cur === s) this.cur = null; }
  /** a room as it stands now, made if need be, with the camera in it */
  open(id: string) { this.flight = null; for (const n of this.tun.values()) n.g.visible = false; for (const q of [...this.sets]) if (q.c.id !== id) this.drop(q); let s = this.set(id); if (!s) s = this.make(id, O.set(0, 0, 0)); s.advance(true); s.g.visible = true; s.door = 0; this.cur = s; this.web.focus(id, true); this.onLand?.(s); }
  /** what the player may well choose next */
  want(ids: string[]) { this.queue = ids.filter((i) => i !== this.cur?.c.id && i !== this.flight?.to.c.id).slice(0, SLOTS - 2); }
  fly(id: string): boolean {
    if (this.flight) { if (this.flight.to.c.id === id) { this.then = ''; return false; } this.then = id; this.flight.hurry = 2.6; return true; } const a = this.cur; if (!a) { this.open(id); return true; } if (a.c.id === id) return false; this.then = '';
    const A = this.web.get(a.c.id)!, B = this.web.get(id)!, dx = B.x - A.x, dy = B.y - A.y; let s = this.set(id); if (!s) s = this.make(id, V.set(0, 0, 900)); const kind = wayOf(a, s, Math.hypot(dx, dy)), tn = this.tun.get(kind)!; for (const n of this.tun.values()) n.g.visible = false; placeNext(a, LEN[kind], dx, dy, O); if (s.stands) s.move(O); else s.o.copy(O); s.door = 0; s.state = cellState(id); this.flight = new Flight(a, s, tn, this.cam, this.aspect, dx); this.web.focus(id); this.onLeave?.(a, s, this.flight.far); return true;
  }
  /** its key light, and the other for the room ahead */
  private light(s: LiveSet | null, i: number, k = 1) { const K = this.keys[i]; if (!s || !s.stands) { K.intensity = 0; return; } const P = s.place.key; K.position.set(...P.at).add(s.o); K.target.position.set(...P.to).add(s.o); K.color.setHex(P.color); K.angle = P.angle ?? 0.62; K.intensity = P.k * s.key * k; }
  private P: Pose = { p: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, fov: 38, rise: 0 }; private acc = new THREE.Vector3(); private last = new THREE.Vector3(); private vel = new THREE.Vector3(); /** (shots) a flight stands still from here on */ freeze = 9; px = 0; py = 0; private ex = 0; private ey = 0; private idle = 0; private warm: LiveSet[] = [];
  update(dt: number, _t: number, full: boolean) {
    if (!full) return; const real = dt; dt = Math.min(dt, 0.05); this.t += dt; const t = this.t, c = this.cam; this.onTick?.(dt, t); const s = this.cur, end = performance.now() + (this.flight ? 2.5 : 5); for (const q of this.sets) q.kit.pump(end); for (const w of this.warm) if (w !== this.cur && w !== this.flight?.to) w.g.visible = false; this.warm.length = 0;
    words.k += (this.tall - words.k) * (1 - Math.exp(-3.2 * dt)); this.ex += (this.px - this.ex) * (1 - Math.exp(-3 * dt)); this.ey += (this.py - this.ey) * (1 - Math.exp(-3 * dt)); c.near = 0.12;
    const F = this.flight; if (F) {
      this.idle = 0; const to = F.to; this.tall = to.c.kind === 'creature' || to.state === 'open' ? 0 : to.c.kind === 'upgrade' ? 1 : 0.6; if (!to.stands) { if (F.u > 0.4) to.advance(true); else to.advance(); if (to.stands) to.move(to.o); } to.g.visible = to.stands; if (to.stands) to.update(dt, t); F.from.update(dt, t); const done = F.step(F.u >= this.freeze ? 0 : Math.min(real, 0.034), c); this.light(F.from, this.keyOf, 1 - F.u); this.light(to, 1 - this.keyOf, Math.min(1, F.u * 1.6)); this.grade = { ...(F.u < 0.5 ? F.from : to).grade, rush: [0.5 + this.ex * 0.02, 0.5, F.rush], shafts: undefined }; this.web.dim(1 - 0.75 * Math.sin(F.u * Math.PI));
      if (done) { this.flight = null; this.keyOf = 1 - this.keyOf; F.from.g.visible = false; F.from.door = 0; this.cur = to; this.web.dim(1); if (to.o.lengthSq() > 4e6) this.rebase(); this.onLand?.(to); if (this.then) { const n = this.then; this.then = ''; this.fly(n); } }
    } else if (s) {
      s.update(dt, t); this.light(s, this.keyOf); this.light(null, 1 - this.keyOf); this.grade = s.grade; this.grade.rush = undefined; this.stand(s, t); this.idle += dt;
      // the rooms that may be next are put up a part at a time, then shown once, unseen, so the card has them
      if (this.idle > 0.35 && this.queue.length) { const id = this.queue[0], q = this.set(id) ?? this.make(id, V.set(0, 0, 900)); if (!q.stands) { if (q.advance()) { q.move(V.set(0, -400 - q.slot.i * 60, 0)); q.g.visible = true; q.g.traverse((o) => { o.frustumCulled = false; }); this.warm.push(q); this.queue.shift(); } } else this.queue.shift(); this.idle = 0.3; }
    }
    // what the web feels of all this
    V.copy(c.position).sub(this.last).divideScalar(Math.max(0.004, dt)); if (V.lengthSq() > 9e4) V.set(0, 0, 0); this.acc.copy(V).sub(this.vel).divideScalar(Math.max(0.008, dt)).multiplyScalar(0.022); this.acc.clampLength(0, 9); this.vel.lerp(V, 0.5); this.last.copy(c.position); this.shake = Math.max(0, this.shake - dt * 1.6); if (this.shake > 0) { const k = this.shake * this.shake * 0.05; c.position.x += Math.sin(t * 71) * k; c.position.y += Math.sin(t * 93) * k; }
    this.web.tick(dt, t, c, this.acc, this.px, this.py); this.draft.tick(dt, c, this.aspect < 1.2 ? 0.1 : 0.07, this.aspect < 1.2 ? -0.6 : -0.72, this.aspect < 1.2 ? 0.4 : 0.34, !!F || this.bare); this.post.tick(dt, c, !F && !!s && s.c.kind === 'creature' && s.met); this.fx.tick(dt, c); this.lamps.upload();
  }
  /** the shot, held by a hand that is not quite still, leaning a little to the pointer */
  private stand(s: LiveSet, t: number) { const P = pose(s.shot(), s.o, this.aspect, this.P), c = this.cam, dx = Math.sin(t * 0.13) * 0.09 + this.ex * 0.16, dy = Math.sin(t * 0.17 + 1) * 0.04 + this.ey * 0.07, cy = Math.cos(P.yaw), sy = Math.sin(P.yaw); c.position.set(P.p.x + dx * cy - sy * this.push * 0.55, P.p.y + dy, P.p.z - dx * sy - cy * this.push * 0.55); c.rotation.set(P.pitch - dy * 0.17, P.yaw + dx * 0.17, P.roll + Math.sin(t * 0.11) * 0.003, 'YXZ'); c.fov = P.fov - this.push * 2.5; slide(c, P.rise); c.updateProjectionMatrix(); }
  /** far from the origin the numbers grow coarse: the whole world steps back */
  private rebase() { const s = this.cur!; O.copy(s.o); s.move(V.set(0, 0, 0)); this.cam.position.sub(O); this.last.copy(this.cam.position); }
  dispose() { this.post.dispose(); this.draft.dispose(); for (const s of [...this.sets]) this.drop(s); for (const n of this.tun.values()) n.dispose(); this.fx.dispose(); disposeTwins(); thingsGone(); this.lamps.dispose(); for (const k of this.keys) k.dispose(); this.scene.clear(); setLampUniforms(null); disposeSkinMats(this.mats); disposeFacetMats(); }
}
