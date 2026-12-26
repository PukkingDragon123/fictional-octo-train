// WHAT A SCENE IS MADE WITH (round 41). A scene (./scenes.ts) is a function that gets a Kit and lays out a room: faceted
// parts (k.b), props by name (k.glb, k.item, k.obj), units who act (k.unit), inhabitants (k.beast), its own lamp
// (k.prac), sparks and puffs, sounds, and one tick. The origin is where the subject stands; the back wall is at
// z = -1.8 (its holes are the place's: ./place.ts), the camera at about (2, 1.35, 4.2), x runs to the right; parts
// that would stand in the passage on the right (x > 1.5) are left out.
//   const a = k.unit(['hoodie', 'jeans'], { at: [0, -0.4], yaw: 0, hold: ['pipe'] });
//   a.play([{ do: 'swing', dur: 0.6, hit: 0.5, on: () => ... }, { to: [1, 0] }, { wait: 0.8 }]);   // loops
//   k.tick((dt, t) => ...)
import * as THREE from 'three';
import { FacetBuilder, Wobble, gameSound } from '../monitor/props';
import type { FMats } from '../scene/pixtex';
import type { AddOpts } from '../scene/facet';
import type { FKey } from '../scene/pixtex';
import { createPreviewRig, randomAppearance, type HumanRig } from '../../../entities/humanRig';
import type { AnimInput } from '../../../entities/humanAnim';
import { randomLooks } from '../../../entities/humanLooks';
import { outfitOf } from '../scene/staff';
import { makeHeldMesh } from '../../../items/itemMeshes';
import { hasItemDef } from '../../../items/item';
import { loadProp } from '../props/glb';
import { species } from '../../../creatures/registry';
import { objDef, objectGeometry } from '../../../world/objects';
import { worldMaterial } from '../../../gfx/materials';
import type { TileObject } from '../../../world/zone';
import { GGSkin } from '../../../entities/gg/skin';
import { litTree, roomLitOwn, type Lamp } from './lamps';
import { thing } from './things';
import type { Fx } from './fx';
import '../../../combat/anims';
import '../../../entities/motionAnims';

const DEG = Math.PI / 180;
const URL_OF = (a: string) => `${import.meta.env.BASE_URL}props/lab/${a}.glb${import.meta.env.VITE_SANDBOXED ? '.txt' : ''}`;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a: number, b: number, k: number, dt: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); };
export const pick = (keys?: string | string[]) => (typeof keys === 'string' ? [keys] : keys)?.find((k) => hasItemDef(k));
type V3 = [number, number, number];

/** one beat of a unit's acting */
export interface Beat {
  /** a HumanRig clip, how long, where in it (0..1) it lands, and what happens then */
  do?: string; dur?: number; hit?: number; on?: (a: Actor) => void; two?: boolean; weapon?: string;
  /** walk to a spot at a pace; face a way (radians, or a point) */
  to?: [number, number]; v?: number; face?: number | [number, number];
  wait?: number;
  /** a whole-body state kept until another beat changes it ('' stands up); its height off the floor */
  full?: string; y?: number; stance?: string;
  hold?: string[] | null; holdL?: string[] | null; start?: (a: Actor) => void;
  look?: V3 | null;
}
/** a unit: a HumanRig, its spot, and the beats it plays round and round */
export class Actor {
  rig: HumanRig; g: THREE.Group; x = 0; z = 0; y = 0; yaw = 0; full = ''; stance = 'stand'; beats: Beat[] = []; i = 0; st = 0; fired = false; speed = 0;
  look: V3 | null = null; extra: Partial<AnimInput> = {}; fidget = true; shown = true;
  /** after the clip has posed the rig: the last word on its joints */
  pose?: (r: HumanRig, t: number) => void;
  private heldR = false; private heldL = false; private yawT = 0; private yv = 0; private W = new THREE.Vector3();
  constructor(readonly k: Kit, outfit: string[], seed: number, female: boolean) {
    let s = seed; const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
    this.rig = createPreviewRig({ ...randomAppearance(rnd), ...randomLooks(rnd, female) }, outfitOf(outfit), { outline: false });
    this.rig.skin.castShadow = true; this.rig.skin.receiveShadow = true; this.rig.skin.frustumCulled = false;
    roomLitOwn(this.rig.material as THREE.Material);
    this.g = new THREE.Group(); this.g.add(this.rig.root);
  }
  at(x: number, z: number, yaw = 0, y = 0) { this.x = x; this.z = z; this.yaw = this.yawT = yaw; this.y = y; this.g.position.set(x, y, z); this.g.rotation.y = yaw; return this; }
  hold(side: 'R' | 'L', keys: string[] | null | THREE.Object3D) {
    const o = keys && !Array.isArray(keys) ? keys : null, key = Array.isArray(keys) ? pick(keys) : undefined, m = o ?? (key ? makeHeldMesh(key) : null);
    if (m) litTree(m); this.rig.hold(side, m, o ? 'raw' : 'auto'); if (side === 'R') this.heldR = !!m; else this.heldL = !!m; return this;
  }
  play(b: Beat[], at = 0) { this.beats = b; this.i = at % Math.max(1, b.length); this.st = 0; this.begin(); return this; }
  private begin() { const b = this.beats[this.i]; this.fired = false; if (!b) return; if (b.full !== undefined) this.full = b.full; if (b.stance !== undefined) this.stance = b.stance; if (b.hold !== undefined) this.hold('R', b.hold); if (b.holdL !== undefined) this.hold('L', b.holdL); if (b.look !== undefined) this.look = b.look; if (b.face !== undefined && !b.to) this.yawT = typeof b.face === 'number' ? b.face : Math.atan2(b.face[0] - this.x, b.face[1] - this.z); b.start?.(this); }
  /** where a joint is, in the room */
  joint(name: string, out = new THREE.Vector3()): THREE.Vector3 { const j = (this.rig.j as unknown as Record<string, THREE.Object3D>)[name]; j.getWorldPosition(out); return this.k.g.worldToLocal(out); }
  tick(dt: number, t: number) {
    let b = this.beats[this.i]; let name = '', aT = 0, aD = 0;
    if (b) {
      this.st += dt; let done = false;
      if (b.to) {
        const dx = b.to[0] - this.x, dz = b.to[1] - this.z, L = Math.hypot(dx, dz), v = b.v ?? 1.1, want = Math.min(v, L * 3.2 + 0.12); this.speed = damp(this.speed, want, 7, dt);
        if (L < 0.04 || this.st > 14) { done = true; this.speed = 0; if (b.face !== undefined) this.yawT = typeof b.face === 'number' ? b.face : Math.atan2(b.face[0] - this.x, b.face[1] - this.z); }
        else { const s = Math.min(L, this.speed * dt); this.x += (dx / L) * s; this.z += (dz / L) * s; this.yawT = Math.atan2(dx, dz); }
      } else {
        this.speed = 0; const D = b.do ? b.dur ?? 1 : b.wait ?? b.dur ?? 0.5;
        if (b.do) { name = b.do; aT = this.st; aD = D; }
        if (!this.fired && this.st >= (b.hit ?? 0.5) * D) { this.fired = true; if (b.on && this.k.rate > 0.5) b.on(this); }
        done = this.st >= D;
      }
      if (b.y !== undefined) this.y = damp(this.y, b.y, 9, dt);
      const now = b;
      if (done) { this.st = 0; this.i = (this.i + 1) % this.beats.length; this.begin(); }
      b = now;
    }
    const y0 = this.yaw; this.yaw = turn(this.yaw, this.yawT, 9, dt); this.yv = damp(this.yv, (this.yaw - y0) / Math.max(dt, 1e-3), 8, dt);
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.yaw;
    this.W.set(this.x, this.y, this.z); this.k.g.localToWorld(this.W);
    const lk = this.look ? this.k.g.localToWorld(new THREE.Vector3(...this.look)) : null;
    const free = !name && !this.speed && !this.full;
    this.rig.update(dt, { speed: this.speed, stance: this.stance, full: this.full, action: name, actionT: aT, actionDur: aD, twoHanded: !!b?.two, weapon: b?.weapon ?? '', limp: 0, tired: 0, panic: 0, cold: 0, aimPitch: 0, holdingLight: false, lookYaw: 0, fidget: this.fidget && free, holding: this.heldR, heldL: this.heldL, turn: this.yv, wx: this.W.x, wy: this.W.y, wz: this.W.z, wyaw: this.yaw, lookX: lk?.x, lookY: lk?.y, lookZ: lk?.z, lookW: lk ? 0.9 : 0, hasPack: false, ...this.extra } as unknown as AnimInput);
    this.pose?.(this.rig, t);
  }
  dispose() { this.rig.dispose(); }
}
export interface Beast { g: THREE.Group; rig: unknown; size: THREE.Vector3; anim: (t: number) => void; walk: number; /** walking or standing, where its gallery knows the difference: its own pace, m/s */ gait(on: boolean): number }

/** how far to the left and the right the subject's things may stand (the passage and the web begin on the right) */
export const XL = -4.4, XR = 1.5;
export class Kit {
  readonly g = new THREE.Group(); readonly b: FacetBuilder;
  actors: Actor[] = []; beasts: Beast[] = [];
  /** what can be looked at up close (a print, a page): its middle, its size */
  spots: { at: V3; w: number; h: number }[] = [];
  private ticks: ((dt: number, t: number) => void)[] = []; private glows: { m: THREE.MeshBasicMaterial; o: number }[] = [];
  /** the scene's own lamp: where, colour, strength, reach; and how it moves */
  lamp: { at: V3; color: number; k: number; r: number } | null = null; lampK: (t: number) => number = () => 1;
  /** how fast it lives (1 open, a breath of it in reach), whether it is the one listened to, how lit it is */
  rate = 1; audible = false; lit = 1; t = 0; dead = false;
  /** its units' skins, painted a few milliseconds a frame; the room shows when they are done */
  jobs: Generator<void>[] = [];
  /** what the scene does the moment it is opened, if it has something for it */
  cheer?: () => void;
  pump(until: number) { while (this.jobs.length && performance.now() < until) if (this.jobs[0].next().done) this.jobs.shift(); }
  set = { key: '', at: new THREE.Vector3(), yaw: 0, look: new THREE.Vector3(0, 1, 0), cam: new THREE.Vector3(), fov: 38, props: [] as THREE.Object3D[], pracK: (_t: number, _on: number): number => 1, tick: undefined as undefined | ((dt: number, t: number, hit: number, act: number) => void), dummy: undefined as undefined | { g: THREE.Group; w: Wobble; down: THREE.Group; bag: THREE.Group }, patient: undefined as undefined | { at: THREE.Vector3; yaw: number } };
  /** the free floor's width and the height a lamp hangs from */
  readonly w = 6.2; readonly h = 3.5;
  /** lamps of its own beside the first (k.prac) */
  lamps: Lamp[] = [];
  constructor(readonly mats: FMats, readonly fx: Fx, readonly low: boolean, readonly at0: V3) {
    const box = new THREE.Vector3(), h = this.h;
    this.b = new (class extends FacetBuilder {
      add(key: FKey, g: THREE.BufferGeometry, color: number, m?: THREE.Matrix4, o: AddOpts = {}) { g.computeBoundingBox(); g.boundingBox!.getCenter(box); if (m) box.applyMatrix4(m); if (box.x > XR || box.x < XL || box.y > h) { g.dispose(); return this as never; } return super.add(key, g, color, m, o); }
    })();
    this.g.position.set(...at0);
  }
  fits(x: number, r = 0.25) { return x - r > XL && x + r < XR + 0.2; }
  /** the place's own things: anywhere */
  addFar(o: THREE.Object3D) { o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && !m.userData.raw) litTree(m); }); this.g.add(o); return o; }
  /** another lamp of the scene's */
  light(x: number, y: number, z: number, color: number, k = 1, r = 3): Lamp { const l: Lamp = { at: [x, y, z], color, k, r, lv: 1, tag: 'prac' }; this.lamps.push(l); return l; }
  add(o: THREE.Object3D) { if (!this.fits(o.position.x, 0.05)) return o; litTree(o); o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; const mt = m.material as THREE.MeshBasicMaterial; if (mt.isMeshBasicMaterial && mt.transparent) { this.glows.push({ m: mt, o: mt.opacity }); if (mt.blending === THREE.AdditiveBlending) { mt.blending = THREE.CustomBlending; mt.blendSrc = THREE.SrcAlphaFactor; mt.blendDst = THREE.OneFactor; mt.blendSrcAlpha = THREE.ZeroFactor; mt.blendDstAlpha = THREE.OneFactor; } } else { m.castShadow = true; m.receiveShadow = true; } }); this.g.add(o); return o; }
  glb(a: string, p: V3, r = 0, s = 1) {
    if (!this.fits(p[0], 0.18)) return;
    loadProp(URL_OF(a), this.low).then((m) => { if (this.dead) return; m.position.set(...p); m.rotation.y = r * DEG; if (s !== 1) m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; litTree(m); this.g.add(m); }).catch((e) => console.warn('[archive] prop', a, e));
  }
  /** things still on their way */
  waits = 0;
  /** a finished thing of the set (./things.ts) standing at a spot, turned by degrees; its size: times a number, or the
   *  width, height and depth it must fill (0: as the others have it). The group is there at once, to be moved about */
  prop(key: string, p: V3, r = 0, size: number | V3 = 1, tilt?: V3): THREE.Group {
    const g = new THREE.Group(); g.position.set(...p); g.rotation.set(tilt?.[0] ?? 0, r * DEG, tilt?.[2] ?? 0); if (!this.fits(p[0], 0.05)) return g; this.g.add(g); this.waits++;
    thing(key, this.low).then((m) => { this.waits--; if (this.dead) return; const o = new THREE.Mesh(m.geo, m.mat), s = Array.isArray(size) ? size.map((q, i) => q / m.size.getComponent(i)) : [size, size, size], on = s.filter((q) => q > 0), mean = on.reduce((a, q) => a + q, 0) / Math.max(1, on.length); o.name = 'prop:set:' + key; o.scale.set(s[0] || mean, s[1] || mean, s[2] || mean).multiplyScalar(m.k); o.castShadow = o.receiveShadow = true; litTree(o); g.add(o); }).catch((e) => { this.waits--; console.warn('[archive] thing', key, e); }); return g;
  }
  item(keys: string | string[], p: V3, r: V3 = [0, 0, 0], s = 1, stand = false): THREE.Object3D | null {
    if (!this.fits(p[0], 0.05)) return null;
    const k = pick(keys), m = k ? makeHeldMesh(k) : null; if (!m) return null;
    m.position.set(...p); m.rotation.set(...r); if (s !== 1) m.scale.setScalar(s);
    if (stand) { m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m); m.position.y += p[1] - bb.min.y; }
    m.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true; } });
    litTree(m); this.g.add(m); return m;
  }
  /** a world object's own model (planters, the pen, furniture) */
  obj(key: string, state: Record<string, unknown>, x: number, z: number, rot = 0, y = 0): THREE.Mesh | null {
    const d = objDef(key); if (!d || !this.fits(x)) return null;
    const g = objectGeometry(d, { uid: 0, key, x: 0, y: 0, rot, state } as unknown as TileObject); if (!g) return null;
    const m = new THREE.Mesh(g, worldMaterial({})); m.name = 'prop:obj:' + key; m.rotation.y = (-rot * Math.PI) / 2; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    litTree(m); this.g.add(m); return m;
  }
  /** parts that move together: build them apart, then hang them where they turn */
  part(fn: (b: FacetBuilder) => void, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]): THREE.Group { const b = new FacetBuilder(); fn(b); const g = new THREE.Group(); g.add(b.build(this.mats)); g.position.set(...p); g.rotation.set(...r); this.add(g); return g; }
  unit(outfit: string[], o: { at?: [number, number]; yaw?: number; y?: number; seed?: number; female?: boolean; hold?: string[]; holdL?: string[]; full?: string } = {}): Actor {
    const a = new Actor(this, outfit, o.seed ?? 4711 + this.actors.length * 977, o.female ?? this.actors.length % 2 === 1); a.at(o.at?.[0] ?? 0, o.at?.[1] ?? 0, o.yaw ?? 0, o.y ?? 0);
    if (o.full) a.full = o.full; if (o.hold) a.hold('R', o.hold); if (o.holdL) a.hold('L', o.holdL);
    this.actors.push(a); this.g.add(a.g); return a;
  }
  /** a live inhabitant, fitted into a height and a width, standing at a spot */
  beast(key: string, o: { at?: [number, number]; yaw?: number; hmax?: number; wmax?: number; /** its narrower side must fit in this */ dmax?: number; y?: number; scale?: number }, then?: (b: Beast) => void) {
    const sp = species(key) as { build?(): { root: THREE.Object3D; body?: THREE.Object3D }; animateGallery?: (r: unknown, t: number) => void } | undefined;
    // (one that looks like a unit reworks its painted skin as it is made: that one is painted at once)
    const later = GGSkin.later; GGSkin.later = null; let rig: { root: THREE.Object3D } | undefined; try { rig = sp?.build?.(); } catch (e) { console.warn('[archive] inhabitant', key, e); } GGSkin.later = later; if (!rig?.root) return;
    const g = new THREE.Group(), inner = new THREE.Group(); inner.add(rig.root); g.add(inner);
    let home: THREE.Vector3 | null = null; const root = rig.root; root.userData.pose = 'idle';
    // a gallery turn may carry the whole thing off its stand: here it keeps its place, and the scene walks it
    const anim = (t: number) => { try { sp!.animateGallery?.(rig, t); } catch { /* a pose that wants the world */ } if (home) { root.position.x = home.x; root.position.z = home.z; } }; anim(0.4); home = root.position.clone();
    inner.updateMatrixWorld(true); const bb = new THREE.Box3(), v = new THREE.Box3();
    for (const tt of [0.4, 1.6, 3.1]) { anim(tt); inner.updateMatrixWorld(true); rig.root.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh || !m.visible) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; const sk = m as THREE.SkinnedMesh; if (sk.isSkinnedMesh) { sk.skeleton.update(); sk.computeBoundingBox(); v.copy(sk.boundingBox!).applyMatrix4(sk.matrixWorld); } else v.setFromObject(m); if (!v.isEmpty() && Number.isFinite(v.min.x)) bb.union(v); }); }
    const s = bb.getSize(new THREE.Vector3()); let k = o.scale ?? 1; if (o.hmax && s.y * k > o.hmax) k = o.hmax / s.y; const wide = Math.max(s.x, s.z); if (o.wmax && wide * k > o.wmax) k = o.wmax / wide; const thin = Math.min(s.x, s.z); if (o.dmax && thin * k > o.dmax) k = o.dmax / thin; if (o.hmax && Math.max(s.y, wide * 0.6) * k < 0.7) k = 0.7 / Math.max(0.05, Math.max(s.y, wide * 0.6));
    inner.scale.setScalar(k); inner.position.set(-((bb.min.x + bb.max.x) / 2) * k, -bb.min.y * k, -((bb.min.z + bb.max.z) / 2) * k); g.position.set(o.at?.[0] ?? 0, o.y ?? 0, o.at?.[1] ?? 0); g.rotation.y = o.yaw ?? 0; litTree(g); this.g.add(g);
    const b: Beast = { g, rig, size: s.multiplyScalar(k), anim, walk: 0, gait(on) { const u = root.userData, go = (u.poses as string[] | undefined)?.find((q) => /^(walk|slide|hop|stride|prowl|swim|run)$/.test(q)); u.pose = on && go ? go : 'idle'; return on && go ? ((u.fake?.speed as number) || 0) * k : 0; } }; this.beasts.push(b); then?.(b);
  }
  prac(x: number, y: number, z: number, color: number, k = 1, r = 3, f?: (t: number) => number) { this.lamp = { at: [x, y, z], color, k: k * 0.75, r: r * 1.25 }; if (f) this.lampK = f; }
  tick(f: (dt: number, t: number) => void) { this.ticks.push(f); }
  puff(p: THREE.Vector3 | V3, col: number, life = 2, size = 0.12, rise = 0.25) { if (this.rate < 0.5) return; const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z], o = this.g.position; this.fx.puff(o.x + x, o.y + y, o.z + z, col, life, size, rise); }
  sparks(p: THREE.Vector3 | V3, n: number, spread = 1, col = 0xffb050, dir = 0) { if (this.rate < 0.5) return; const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z], o = this.g.position; this.fx.spark(o.x + x, o.y + y, o.z + z, n, spread, col, o.y, dir); }
  snd(key: string, vol = 0.3, rate = 1) { if (this.audible && this.rate > 0.5) gameSound(key, vol, rate); }
  /** the parts laid down so far become meshes */
  close() { const g = this.b.build(this.mats); litTree(g); g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); this.g.add(g); }
  update(dt: number, lit: number) {
    const d = dt * this.rate; this.t += d; this.lit = lit; const t = this.t;
    for (const a of this.actors) a.tick(d, t); for (const b of this.beasts) b.anim(t);
    const a0 = this.actors[0], bt = a0?.beats[a0.i], act = bt?.do ? a0.st / (bt.dur ?? 1) : 0;
    this.set.tick?.(d, t, 0, act);
    const D = this.set.dummy; if (D) { const x = D.w.update(d); D.g.rotation.x = x * 0.35; D.g.rotation.z = x * 0.12; D.bag.rotation.x = x * 0.5; D.down.rotation.z = x * 0.04; }
    const e = Math.min(d, 0.05); for (const f of this.ticks) f(e, t); // (a spring is never given a long step)
    for (const q of this.glows) q.m.opacity = q.o * lit;
  }
  prime(at = 2) { const r = this.rate; this.rate = 1; const f = this.audible; this.audible = false; for (let i = 0; i < 6; i++) this.update(at / 6, 1); this.rate = r; this.audible = f; }
  dispose() {
    this.dead = true; this.jobs.length = 0; for (const a of this.actors) a.dispose();
    const keep = new Set<THREE.Material>(Object.values(this.mats));
    this.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.geometry && !m.name.startsWith('prop:') && !m.geometry.userData.shared) m.geometry.dispose(); const mt = m.material as THREE.MeshBasicMaterial; if (!Array.isArray(m.material) && (mt.isMeshBasicMaterial || mt.userData.own) && !keep.has(mt)) { if (mt.userData.own) mt.map?.dispose(); mt.dispose(); } });
    this.g.removeFromParent(); this.g.clear();
  }
}
/** a picture drawn on a canvas, on a flat card: paper, charts, prints, a trace on a glass */
export function drawn(w: number, h: number, px: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, o: { glow?: number } = {}): { m: THREE.Mesh; cv: HTMLCanvasElement; tex: THREE.CanvasTexture; redraw(f?: (c: CanvasRenderingContext2D, W: number, H: number) => void): void } {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px); const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; draw(c, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
  const mat = o.glow ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshLambertMaterial({ map: tex }); if (o.glow) (mat as THREE.MeshBasicMaterial).color.setScalar(o.glow); mat.userData.own = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return { m, cv, tex, redraw(f) { (f ?? draw)(c, cv.width, cv.height); tex.needsUpdate = true; } };
}
