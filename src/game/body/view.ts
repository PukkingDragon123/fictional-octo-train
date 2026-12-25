// THE BODY IN THE WORLD (round 40): the unit as it was, on the one human base (HumanRig: its own face, its own suit and
// its blood), slumped against the nearest wall or back on its pack, its suit lamp still burning low. Kneel at it ([E],
// one press) and everything it carried springs out and into the pack. The longer it has lain there, the likelier that
// an inhabitant is bent over it when the next unit walks up.
//   installBody(g, p)   once a session (src/game/session.ts)      bodyKept()   the save with the body in it is down
import * as THREE from 'three';
import { bus } from '../../core/events';
import { G } from '../G';
import type { Game } from '../game';
import type { Player } from '../../entities/player';
import { HumanRig, type Pose } from '../../entities/humanRig';
import type { Creature } from '../../creatures/creature';
import { species as getSpecies } from '../../creatures/registry';
import type { Zone } from '../../world/zone';
import type { Item } from '../../items/item';
import { worldMaterial } from '../../gfx/materials';
import { makeItemMesh } from '../../items/itemMeshes';
import { queueAt } from '../../actions/basic';
import { TimedAction } from '../../actions/action';
import { lineOfSight } from '../../world/collision';
import { allBodies, bodies, bodyAge, bodyById, dropBody, takeBody, trackSafe, type Fallen } from './fallen';
import { leaveWorld, stayOn } from './world';

let kept: Promise<string | null> = Promise.resolve(null);
/** the world is saved with the body in it: its save id (the report's keys wait for this) */
export const bodyKept = (): Promise<string | null> => kept;

// ================================================================== how it lies
/** sat down where it stopped: the legs out, the chin on the chest, one hand open on the floor */
function slump(hipY: number, seed: number): Pose {
  const m = seed & 1 ? 1 : -1;
  const P: Pose = { rootY: 0.13 - hipY, rootZ: -0.04, gripL: 0.22, gripR: 0.14, blink: 1 };
  const J = (k: string, x: number, y = 0, z = 0) => { (P as Record<string, unknown>)[k] = [x, y, z]; };
  J('hips', -0.3, 0, 0.03 * m); J('spine', 0.12, 0, 0.06 * m); J('chest', 0.14, 0.04 * m, 0.05 * m);
  J('neck', 0.3, 0.06 * m, 0.1 * m); J('head', 0.42, 0.18 * m, 0.16 * m);
  J('thighL', -1.22, 0, 0.2); J('shinL', 0.16, 0, 0); J('footL', -0.05, 0.3, 0);
  J('thighR', -1.34, 0, -0.14); J('shinR', 0.62, 0, 0); J('footR', -0.1, -0.25, 0);
  J('uarmL', 0.2, 0, 0.36); J('farmL', -0.34, 0, 0.1); J('handL', 0.2, 0, 0.2);
  J('uarmR', -0.32, 0, -0.16); J('farmR', -0.62, 0.3, 0); J('handR', 0.25, 0, -0.1);
  return P;
}
/** back to a wall when there is one beside it: where it sits and which way it faces */
function seat(z: Zone, b: Fallen): { x: number; z: number; f: number } {
  const tx = Math.floor(b.x), ty = Math.floor(b.y), W = z.wallW, N = z.wallN, i = (x: number, y: number) => (z.inb(x, y) ? z.idx(x, y) : -1);
  const at = (a: ArrayLike<number>, k: number) => k >= 0 && !!a[k];
  const opts: [boolean, number, number, number][] = [
    [at(N, i(tx, ty)), b.x, ty + 0.3, Math.PI / 2], [at(N, i(tx, ty + 1)), b.x, ty + 0.7, -Math.PI / 2],
    [at(W, i(tx, ty)), tx + 0.3, b.y, 0], [at(W, i(tx + 1, ty)), tx + 0.7, b.y, Math.PI],
  ];
  let best: (typeof opts)[0] | null = null, bd = 9;
  for (const o of opts) if (o[0]) { const d = Math.hypot(o[1] - b.x, o[2] - b.y); if (d < bd) { bd = d; best = o; } }
  return best ? { x: best[1], z: best[2], f: best[3] } : { x: b.x, z: b.y, f: b.f };
}

interface Shown { b: Fallen; rig: HumanRig; x: number; z: number; y: number; bare: boolean }
class BodyView {
  readonly name = 'bodies';
  private shown = new Map<string, Shown>();
  private pops: { m: THREE.Mesh; v: THREE.Vector3; t: number; wait: number; key: string; big: number; from: THREE.Vector3 }[] = [];
  private rolled = new Set<string>();
  private nosing: { c: Creature; b: Fallen; x: number; z: number; f: number; hp: number; until: number } | null = null;
  private slow = 0; private t = 0;
  constructor(private g: Game, private p: Player) {}

  update(dt: number) {
    this.t += dt;
    if ((this.slow -= dt) <= 0) { this.slow = 0.4; trackSafe(this.p); this.sync(); this.company(); }
    const zk = this.g.view?.zone.key;
    for (const s of this.shown.values()) {
      if (s.b.z !== zk || s.b.taken) continue;
      // the suit lamp: low, dying, a beat of dark now and then
      const fl = Math.sin(this.t * 1.7 + s.x) > 0.96 ? 0.25 : 1;
      this.g.pointLight(s.x, s.y + 0.55, s.z, 0xffdca0, 0.42 * fl, 3.4);
    }
    this.hold(dt);
    this.fly(dt);
  }

  /** a rig for every body in this level, none for the others */
  private sync() {
    const zk = this.g.view?.zone.key;
    // (whoever has just died is still lying there itself)
    const self = (b: Fallen) => { for (const q of this.g.players.values()) if (q.body.dead && allBodies().filter((o) => o.id.startsWith('b' + q.id + '_')).at(-1) === b) return true; return false; };
    for (const [id, s] of this.shown) if (s.b.z !== zk || !bodyById(id)) { this.g.pr.scene.remove(s.rig.root); this.shown.delete(id); }
    for (const b of allBodies()) {
      if (b.z !== zk || self(b)) continue;
      const had = this.shown.get(b.id);
      if (!had) { try { this.show(b); } catch (e) { console.warn('body rig', e); } } else if (b.taken && !had.bare) {
        // stripped: the pack and what was on its shoulders are gone
        had.bare = true;
        had.rig.setOutfit({ ...had.rig.outfit, back: undefined, belt: undefined } as typeof b.outfit);
        had.rig.applyPose(slump(had.rig.dims.hipY + (had.rig as unknown as { sole: number }).sole, b.id.length));
      }
    }
  }
  private show(b: Fallen) {
    const z = this.g.getZone(b.z), s = seat(z, b), rig = new HumanRig(b.app, worldMaterial({}));
    const c = b.outfit.cond ?? {};
    rig.setOutfit({ ...b.outfit, cond: { ...c, bleeding: undefined, pale: 3, dirt: Math.max(2, c.dirt ?? 0), expr: '', blood: { torso_l: 2, head: 1, ...(c.blood ?? {}) } } });
    rig.faceAnim = false;
    rig.applyPose(slump(rig.dims.hipY + (rig as unknown as { sole: number }).sole, b.id.charCodeAt(b.id.length - 1)));
    const y = z.heightAt(Math.floor(s.x), Math.floor(s.z));
    rig.root.position.set(s.x, y, s.z); rig.root.rotation.y = Math.PI / 2 - s.f;
    rig.root.traverse((o) => { o.castShadow = true; });
    this.g.pr.scene.add(rig.root);
    this.shown.set(b.id, { b, rig, x: s.x, z: s.z, y, bare: false });
  }
  /** the body the unit can reach */
  near(r = 1.7): Shown | null {
    let best: Shown | null = null, bd = r;
    for (const s of this.shown.values()) {
      if (s.b.taken || s.b.z !== this.p.zoneKey) continue;
      const d = Math.hypot(s.x - this.p.x, s.z - this.p.z);
      if (d < bd && lineOfSight(this.g.getZone(s.b.z), this.p.x, this.p.z, s.x, s.z)) { bd = d; best = s; }
    }
    return best;
  }

  // ---------------------------------------------------------------- everything springs out of it
  recover(s: Shown) {
    const items = takeBody(s.b.id, this.p);
    this.sync();
    items.slice(0, 22).forEach((it: Item, i) => {
      const m = makeItemMesh(it.key);
      if (!m) return;
      m.position.set(s.x, s.y + 0.4, s.z); m.visible = false; m.rotation.set(Math.random() * 3, Math.random() * 3, 0); 
      // little things are blown up while they fly: every one can be told apart
      const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
      const d = g.boundingBox!.getSize(new THREE.Vector3()), big = Math.max(1, Math.min(4.5, 0.46 / Math.max(0.05, d.x, d.y, d.z)));
      m.scale.setScalar(big);
      const a = i * 2.4 + Math.random() * 0.8, r = 0.8 + Math.random() * 0.9;
      this.pops.push({ m, v: new THREE.Vector3(Math.cos(a) * r, 2.7 + Math.random() * 1.1, Math.sin(a) * r), t: 0, wait: 0.05 + i * 0.065, key: it.key, big, from: new THREE.Vector3() });
      this.g.pr.scene.add(m);
    });
    this.g.audio?.at?.('cloth', s.x, s.z, 0.8);
  }
  private fly(dt: number) {
    if (!this.pops.length) return;
    const p = this.p, dirX = -Math.cos(p.facing) * 0.16, dirZ = -Math.sin(p.facing) * 0.16;
    this.pops = this.pops.filter((q) => {
      if ((q.wait -= dt) > 0) return true;
      const m = q.m;
      if (!q.t) { m.visible = true; }
      q.t += dt;
      m.rotation.x += dt * 9; m.rotation.y += dt * 6;
      if (q.t < 0.55) { q.v.y -= 6.6 * dt; m.position.addScaledVector(q.v, dt); q.from.copy(m.position); return true; }
      // caught by the pack on its back
      const k = Math.min(1, (q.t - 0.55) / 0.28), e = k * k;
      m.position.set(q.from.x + (p.x + dirX - q.from.x) * e, q.from.y + (p.y + 0.95 - q.from.y) * e + Math.sin(k * Math.PI) * 0.12, q.from.z + (p.z + dirZ - q.from.z) * e);
      m.scale.setScalar(q.big * (1 - e * 0.65));
      if (k < 1) return true;
      this.g.pr.scene.remove(m);
      this.g.audio?.itemSound?.(q.key, 'pick', p);
      return false;
    });
  }

  // ---------------------------------------------------------------- something found it first
  /** once a visit, as the unit comes near but cannot see yet: is anything at the body? */
  private company() {
    const p = this.p;
    if (this.g.role === 'client' || p.body.dead || this.nosing) return;
    for (const s of this.shown.values()) {
      if (s.b.taken || this.rolled.has(s.b.id) || s.b.z !== p.zoneKey) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d > 30 || (d < 9 && this.g.view!.vis.isVisible(Math.floor(s.x), Math.floor(s.z)))) { if (d < 9) this.rolled.add(s.b.id); continue; }
      this.rolled.add(s.b.id);
      if (Math.random() < noseChance(s.b)) this.bring(s);
    }
  }
  /** an inhabitant of this level at the body: one that already lives here when there is one, else one of its kind */
  bring(s: Shown): Creature | null {
    const z = this.g.getZone(s.b.z), cs = this.g.creatures!, a0 = Math.random() * 6.28;
    let at: [number, number] | null = null;
    for (let i = 0; i < 12 && !at; i++) { const a = a0 + (i * Math.PI) / 6, x = s.x + Math.cos(a) * 0.95, y = s.z + Math.sin(a) * 0.95; if (z.inb(Math.floor(x), Math.floor(y)) && !z.solid[z.idx(Math.floor(x), Math.floor(y))] && lineOfSight(z, x, y, s.x, s.z)) at = [x, y]; }
    if (!at) return null;
    // something with teeth when the level has it
    const of = (n: number) => z.spawnTable.filter(([k]) => ((getSpecies(k) as { threat?: number } | undefined)?.threat ?? 0) >= n);
    const kinds = of(2).length ? of(2) : of(1), table = kinds.map(([k]) => k);
    let c: Creature | null = null, bd = Infinity;
    for (const q of cs.creatures.values()) {
      if (q.zoneKey !== z.key || q.dead || q.tamedBy || q.visibleToLocal || !table.includes(q.sp.key)) continue;
      const d = Math.hypot(q.x - s.x, q.z - s.z);
      if (d < bd) { bd = d; c = q; }
    }
    if (!c && kinds.length) { const k = cs.rng.weighted(kinds as [string, number][]); if (k) c = cs.spawn(k, z.key, at[0], at[1]); }
    if (!c) return null;
    c.x = at[0]; c.z = at[1]; c.home = { x: at[0], z: at[1] }; c.awareness.clear(); c.targetId = null as never;
    this.nosing = { c, b: s.b, x: at[0], z: at[1], f: Math.atan2(s.z - at[1], s.x - at[0]), hp: c.hp, until: this.t + 600 };
    return c;
  }
  /** it keeps to the body until it notices the unit, is hurt, or the body is empty */
  private hold(dt: number) {
    const n = this.nosing;
    if (!n) return;
    const { c } = n, aware = c.awareness.get(this.p.id) ?? 0;
    if (c.dead || c.hp < n.hp || aware >= 0.95 || this.t > n.until || n.b.taken || c.zoneKey !== this.p.zoneKey) { this.nosing = null; return; }
    c.x += (n.x + Math.sin(this.t * 0.9) * 0.07 - c.x) * Math.min(1, dt * 8); c.z += (n.z - c.z) * Math.min(1, dt * 8);
    c.facing = n.f + Math.sin(this.t * 2.3) * 0.16; c.speed = 0; c.state = 'eat';
  }
  dev() { return { shown: this.shown, bring: (id: string) => { const s = this.shown.get(id); return s ? this.bring(s) : null; }, pops: () => this.pops.length, high: () => this.pops.filter((q) => q.t > 0.12 && q.t < 0.55).length }; }
}
/** a fresh body is mostly alone; after half a day something has nearly always found it */
export const noseChance = (b: Fallen): number => Math.min(0.85, 0.12 + bodyAge(b) * 0.06);

/** down on one knee beside it: the straps undone, then everything comes over while it is still kneeling there */
class RecoverAction extends TimedAction {
  private gave = false;
  constructor(p: Player, private v: BodyView, private s: Shown) { super(p); this.name = 'Take it back'; this.duration = 2.5; this.fixedTime = true; this.showBar = false; this.full = 'kneel'; this.anim = 'loot'; this.face = { x: s.x, z: s.z }; }
  isValid() { return this.gave || !this.s.b.taken; }
  start() { G.audio?.at?.('cloth', this.s.x, this.s.z, 0.6); }
  update() { if (!this.gave && this.t > 0.95) { this.gave = true; this.v.recover(this.s); } }
  perform() { if (!this.gave) this.v.recover(this.s); }
}

export function installBody(g: Game, p: Player) {
  const v = new BodyView(g, p);
  g.addSystem(v);
  const kneel = (s: Shown) => queueAt(p, s.x, s.z, new RecoverAction(p, v, s), 1.25);
  type Hooks = { ctxHooks?: ((p: Player, touch: boolean) => unknown[])[] };
  ((g as unknown as Hooks).ctxHooks ??= []).push((q: Player) => {
    const s = q === p && !p.body.dead ? v.near() : null;
    if (!s || p.actions.current?.name === 'Take it back') return [];
    const at = { x: s.x, y: s.y + 1.25, z: s.z };
    return [{ id: 'body', label: 'Take back', icon: 'pickup', key: 'E', run: () => kneel(s), tgt: 'body:' + s.b.id, name: s.b.name, head: '', anchor: () => at }];
  });
  let down = false;
  bus.on('death', (pl: Player) => {
    if (pl !== p || down) return;
    down = true;
    try { dropBody(p); } catch (e) { console.error('body', e); }
    kept = leaveWorld('died');
  });
  let warm = 12;
  g.addSystem({ name: 'bodyLatch', update: (dt: number) => {
    // a crew's unit that is stood up again can fall again
    if (down && !p.body.dead) { down = false; stayOn(); }
    if (warm > 0 && (warm -= dt) <= 0 && bodies().length) void import('../../ui/map/keepsakes').then((m) => m.warmKeepsakes());
  } });
  if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __body: unknown }).__body = { view: v, bodies, all: allBodies, kept: bodyKept, dev: () => v.dev() };
}
