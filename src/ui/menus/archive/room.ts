// WHAT PLAYS ON THE VIEWER (round 43, 49): the acted scenes of the skill tree, their lamps and keys and the camera, as one
// room of the menu's stage (../monitor/stage.ts). The stage draws it off the screen, no larger than the viewer's tube, and
// the tube shows that picture (./viewer.ts). Changing the channel is a burst of snow while the next scene is put up. At
// most the scene that is on, the next one and two that wait are standing.
//   room.open(id)  room.tune(id)      room.off()  nothing is on      room.want([ids])  stand ready
import * as THREE from 'three';
import type { Grade, Hot, StageRoom } from '../monitor/stage';
import { facetMats, disposeFacetMats, type FMats } from '../scene/pixtex';
import { cell, cellState } from '../../../game/archive';
import { disposeTwins, Lamps, setLampUniforms, SLOTS } from './lamps';
import { disposeSkinMats, skinMats, type SMats } from './skins';
import { LiveSet } from './live';
import { Fx } from './fx';
import { pose, type Pose } from './frame';
import type { Tree } from './tree';
import { thingsGone } from './things';

const V = new THREE.Vector3(), SNOW = 0.26;
export class TreeRoom implements StageRoom {
  id = 'skill-tree'; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(38, 1.39, 0.12, 120); hots: Hot[] = []; grade: Grade = {};
  readonly fm: FMats; readonly mats: SMats; readonly lamps = new Lamps(); readonly fx = new Fx(); aspect = 1.39; t = 0; web!: Tree; private keys: THREE.SpotLight[] = []; sets: LiveSet[] = []; cur: LiveSet | null = null; private next: LiveSet | null = null; private nt = 0; private queue: string[] = [];
  onLand?: (s: LiveSet) => void; /** the shake of the building, 0.. */ shake = 0; /** closer to the scene, 0..1 (the hold) */ push = 0; /** how much snow is on the tube */ snow = 1;
  constructor(readonly low: boolean) {
    this.fm = facetMats(low); setLampUniforms(this.lamps.u); const g = skinMats(this.fm, low); let r = g.next(); while (!r.done) r = g.next(); this.mats = r.value; this.scene.background = new THREE.Color(0x050403); this.scene.add(this.fx.group);
    { const k = new THREE.SpotLight(0xffffff, 0, 17, 0.62, 0.75, 1.1); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0007; k.shadow.normalBias = 0.02; k.shadow.camera.near = 0.6; k.shadow.camera.far = 16; k.shadow.radius = 3; k.position.set(0, 500, 0); this.keys.push(k); this.scene.add(k, k.target); }
  }
  /** between two scenes */
  get flight() { return this.next ? { to: this.next } : null; }
  frame(aspect: number) { this.aspect = aspect; this.cam.aspect = aspect; }
  onTick?: (dt: number, t: number) => void;
  set(id: string) { return this.sets.find((s) => s.c.id === id); }
  private make(id: string): LiveSet {
    while (this.sets.length >= SLOTS) { const q = this.sets.filter((s) => s !== this.cur && s !== this.next); this.drop(q.find((s) => !this.queue.includes(s.c.id)) ?? q[0]); }
    const used = new Set(this.sets.map((s) => s.slot.i)); let i = 0; while (used.has(i)) i++; const s = new LiveSet(cell(id)!, this.lamps.slot(i), V.set(0, -400 - i * 60, 0).clone(), this.mats, this.fx, this.low); s.state = cellState(id); s.g.visible = false; this.sets.push(s); this.scene.add(s.g); return s;
  }
  drop(s: LiveSet) { s.dispose(); this.sets = this.sets.filter((q) => q !== s); if (this.cur === s) this.cur = null; }
  /** a scene, at once */
  open(id: string) { const s = this.set(id) ?? this.make(id); s.advance(true); this.next = null; this.land(s); }
  tune(id: string) { if (this.next?.c.id === id || (!this.next && this.cur?.c.id === id)) return; if (this.cur?.c.id === id) { this.next = null; return; } this.next = this.set(id) ?? this.make(id); this.next.state = cellState(id); this.nt = 0; }
  off() { this.next = null; if (this.cur) { this.cur.g.visible = false; this.cur.move(V.set(0, -400 - this.cur.slot.i * 60, 0)); } this.cur = null; this.snow = 1; }
  private land(s: LiveSet) { const o = this.cur; if (o && o !== s) { o.g.visible = false; o.move(V.set(0, -400 - o.slot.i * 60, 0)); } this.cur = s; s.move(V.set(0, 0, 0)); s.state = cellState(s.c.id); s.g.visible = true; s.door = 0; this.idle = 0; this.onLand?.(s); }
  /** what the player may well choose next */
  want(ids: string[]) { this.queue = ids.filter((i) => i !== this.cur?.c.id && i !== this.next?.c.id).slice(0, SLOTS - 2); }
  private P: Pose = { p: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, fov: 38 }; px = 0; py = 0; private ex = 0; private ey = 0; private idle = 0; private warm: LiveSet[] = [];
  update(dt: number, _t: number, full: boolean) {
    if (!full) return; dt = Math.min(dt, 0.05); this.t += dt; const t = this.t, c = this.cam, end = performance.now() + (this.next ? 9 : 5); this.onTick?.(dt, t); for (const q of this.sets) q.kit.pump(end); for (const w of this.warm) if (w !== this.cur) w.g.visible = false; this.warm.length = 0; this.ex += (this.px - this.ex) * (1 - Math.exp(-3 * dt)); this.ey += (this.py - this.ey) * (1 - Math.exp(-3 * dt));
    if (this.next) { const n = this.next; this.nt += dt; do n.advance(); while (!n.stands && performance.now() < end); if (n.stands && this.nt > SNOW) { this.next = null; this.land(n); } } this.snow += ((this.next || !this.cur ? 1 : this.cur.ready ? 0 : 0.35) - this.snow) * (1 - Math.exp(-(this.next ? 26 : 7) * dt));
    const s = this.cur, K = this.keys[0]; if (s) {
      s.update(dt, t); const Pk = s.place.key; K.position.set(...Pk.at).add(s.o); K.target.position.set(...Pk.to).add(s.o); K.color.setHex(Pk.color); K.angle = Pk.angle ?? 0.62; K.intensity = Pk.k * s.key; this.grade = s.grade; this.stand(s, t); this.idle += dt;
      // the scenes that may be next are put up a part at a time, then shown once, unseen, so the card has them
      if (this.idle > 0.35 && this.queue.length && !this.next) { const id = this.queue[0], q = this.set(id) ?? this.make(id); if (!q.stands) { if (q.advance()) { q.g.visible = true; q.g.traverse((o) => { o.frustumCulled = false; }); this.warm.push(q); this.queue.shift(); } } else this.queue.shift(); this.idle = 0.3; }
    } else K.intensity = 0;
    this.shake = Math.max(0, this.shake - dt * 1.6); if (this.shake > 0) { const k = this.shake * this.shake * 0.05; c.position.x += Math.sin(t * 71) * k; c.position.y += Math.sin(t * 93) * k; } this.fx.tick(dt, c); this.lamps.upload();
  }
  /** the shot, held by a hand that is not quite still, leaning a little to the pointer */
  private stand(s: LiveSet, t: number) { const P = pose(s.shot(), s.o, this.aspect, this.P), c = this.cam, dx = Math.sin(t * 0.13) * 0.09 + this.ex * 0.14, dy = Math.sin(t * 0.17 + 1) * 0.04 + this.ey * 0.06, cy = Math.cos(P.yaw), sy = Math.sin(P.yaw); c.position.set(P.p.x + dx * cy - sy * this.push * 0.55, P.p.y + dy, P.p.z - dx * sy - cy * this.push * 0.55); c.rotation.set(P.pitch - dy * 0.17, P.yaw + dx * 0.17, P.roll + Math.sin(t * 0.11) * 0.003, 'YXZ'); c.fov = P.fov - this.push * 2.5; c.near = 0.12; c.updateProjectionMatrix(); }
  dispose() { for (const s of [...this.sets]) this.drop(s); this.fx.dispose(); disposeTwins(); thingsGone(); this.lamps.dispose(); for (const k of this.keys) k.dispose(); this.scene.clear(); setLampUniforms(null); disposeSkinMats(this.mats); disposeFacetMats(); }
}
