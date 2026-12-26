// THE BUILDING SITE (round 43): every site near the unit, drawn from its own state (o.state.m what it was given, o.state.w
// how far it is joined; replicated), so the crew all see the same thing go up. A placed piece settles onto its plot as a
// drawing. Each thing carried to it hops out of the giver's pack and into the drawing, and the parts it pays for turn from
// ink to the real material, still loose: a little off their marks, tipped, waiting. Joining them (src/build/joint.ts)
// drives them home with sparks. Taking something down runs the other way: the parts let go, fall and skid.
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { worldMaterial } from '../../gfx/materials';
import { shake, punch } from '../../gfx/juice';
import { piece, pieceForObj, type Piece } from '../pieces';
import { sparks, splinters } from '../weld';
import type { TileObject, Zone } from '../../world/zone';
import { LAYER, type Ink } from './ink';
import { pieceGeo, pieceMatrix, foot } from './model';
import { partsOf, type Part } from './parts';
import { Spring } from './held';
import { fillOf } from '../stock';
import { makeItemMesh } from '../../items/itemMeshes';

/** something on its way from a pack into the drawing; to = how many parts are paid for once it lands */
interface Hop { m: THREE.Mesh; t: number; dur: number; a: THREE.Vector3; b: THREE.Vector3; ax: THREE.Vector3; to: number; s: Site }
interface Site { o: TileObject; pc: Piece; zk: string; g: THREE.Group; parts: Part[]; real: THREE.Mesh[]; ghost: THREE.Mesh[]; /** parts paid for, parts joined */ loose: number; home: number; e: Spring[]; off: THREE.Vector3[]; ax: THREE.Vector3[]; y: number; v: number; sq: number; sqv: number; done: number; next: number }
interface Bit { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; floor: number; r: number; t: number; hit: boolean }
const RANGE = 18;
const real = () => { const m = worldMaterial({ noVis: true, alphaTest: 0.5, bldTag: 'siteReal' } as never) as THREE.MeshLambertMaterial; m.color.setRGB(2, 2.05, 2.2); return m; };
/** an unbuilt part: solid for the drawing (the sheet turns it to ink), a pale blue film without it */
const drawn = () => worldMaterial({ noVis: true });
let filmMat: THREE.MeshLambertMaterial | null = null;
const film = () => (filmMat ??= (() => { const m = worldMaterial({ transparent: true, opacity: 0.34, outline: 0, noGrid: true, bldTag: 'film' } as never) as THREE.MeshLambertMaterial; m.color.setHex(0x9cc8ff); m.depthWrite = false; return m; })());
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

export class Sites {
  private sites = new Map<number, Site>(); private bits: Bit[] = []; private hops: Hop[] = []; private scanT = 0;
  /** where the held piece hung when it was let go (uid -> height above the plot) */
  readonly from = new Map<number, number>();
  constructor(private ink: Ink) {
    bus.on('bldWelded', (z: Zone, _pc: Piece, o: TileObject) => this.finish(z, o));
    bus.on('bldPut', (z: Zone, o: TileObject, i: number, got: number, by: string) => { if (got > 0) this.hop(z, o, i, by); });
    bus.on('objRemoved', (z: Zone, o: TileObject) => this.gone(z, o));
    bus.on('objAdded', (z: Zone, o: TileObject) => { if (o.key.startsWith('bld_frame') && z.key === G.local?.zoneKey) this.add(z, o, true); });
    bus.on('bldDemolished', (z: Zone, a: { x: number; y: number; side: 0 | 1; key?: string }) => { const pc = a.key ? piece(a.key) : null; if (pc) this.collapse(z, pc, a.x, a.y, 0, a.side); });
    // an upgrade swaps the piece under your hands: nothing falls
    bus.on('bldUpgraded', () => { this.clearBits(performance.now() - 60); });
  }

  private add(z: Zone, o: TileObject, fresh = false) {
    if (this.sites.has(o.uid)) return; const pc = piece(o.state.piece as string); if (!pc) return;
    const parts = partsOf(pc.key, () => pieceGeo(pc), pc.kind === 'obj' ? 12 : 10); if (!parts.length) return;
    const g = new THREE.Group(); g.matrixAutoUpdate = false;
    const s: Site = { o, pc, zk: z.key, g, parts, real: [], ghost: [], loose: 0, home: 0, e: [], off: [], ax: [], y: fresh ? this.from.get(o.uid) ?? 1 : 0, v: 0, sq: 0, sqv: 0, done: 0, next: 0 };
    this.from.delete(o.uid); s.home = Math.floor(((o.state.w as number) ?? 0) * parts.length + 1e-3); s.loose = Math.max(s.home, Math.floor(fillOf(o, pc) * parts.length + 1e-3));
    const mid = new THREE.Vector3(0, pc.h * 0.4, 0);
    parts.forEach((p, i) => {
      s.e.push(new Spring(i < s.home ? 0 : 1, 260, 14)); s.off.push(p.c.clone().sub(mid).multiplyScalar(0.12).add(new THREE.Vector3((Math.random() - 0.5) * 0.07, 0.03 + Math.random() * 0.05, (Math.random() - 0.5) * 0.09))); s.ax.push(new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.6, Math.random() - 0.5).normalize());
      const a = new THREE.Mesh(p.geo, real()), b = new THREE.Mesh(p.geo, this.ink.on ? drawn() : film());
      a.castShadow = a.receiveShadow = true; a.layers.enable(LAYER.LIVE); b.layers.enable(LAYER.HELD); a.visible = i < s.loose; b.visible = !a.visible;
      s.real.push(a); s.ghost.push(b); g.add(a, b);
    });
    G.pr.scene.add(g); this.sites.set(o.uid, s); this.pose(z, s);
  }
  private pose(z: Zone, s: Site) {
    const o = s.o; s.g.matrix.copy(pieceMatrix(z, s.pc, o.x, o.y, (o.state.prot ?? o.rot) as number, o.state.side ?? 0));
    const k = 1 + s.sq; s.g.matrix.premultiply(_m.makeTranslation(0, s.y, 0)).multiply(_m.makeScale(1 / Math.sqrt(k), k, (1 / Math.sqrt(k)) * (s.done && s.pc.kind !== 'obj' ? 1.08 : 1))); s.g.matrixWorldNeedsUpdate = true;
  }
  private drop(s: Site) { G.pr.scene.remove(s.g); this.sites.delete(s.o.uid); }

  /** the last blow: everything stands in its own colours for a breath before the sheet takes it */
  private finish(z: Zone, o: TileObject) {
    const s = this.sites.get(o.uid); if (!s) return;
    s.done = 1.7; s.sqv += 3.2; s.loose = s.home = s.parts.length; void z;
    s.real.forEach((m) => { m.visible = true; m.scale.setScalar(1); }); s.ghost.forEach((m) => (m.visible = false));
  }
  private gone(z: Zone, o: TileObject) {
    const s = this.sites.get(o.uid);
    if (s) queueMicrotask(() => { if (s.done || !this.sites.has(o.uid)) return; this.fall(z, s.real.filter((m) => m.visible), s.g.matrix); this.drop(s); });
    else if (o.state?.built && z.key === G.local?.zoneKey) { const pc = pieceForObj(o.key); if (pc) this.collapse(z, pc, o.x, o.y, o.rot, 0); }
  }
  /** a piece that was picked up comes down on its new plot */
  thump(z: Zone, pc: Piece, x: number, y: number, rot: number, side: number, lift: number) {
    const o = { uid: -Date.now(), key: 'bld_frame', x, y, rot, state: { piece: pc.key, w: 1, side, prot: rot, by: G.local?.id } } as unknown as TileObject; this.from.set(o.uid, lift); this.add(z, o, true);
    const s = this.sites.get(o.uid); if (s) { s.done = 1.6; s.loose = s.home = s.parts.length; for (const e of s.e) e.x = 0; s.real.forEach((m) => (m.visible = true)); s.ghost.forEach((m) => (m.visible = false)); }
  }
  /** a finished piece comes apart where it stood */
  collapse(z: Zone, pc: Piece, x: number, y: number, rot: number, side: number) {
    const p = G.local; if (!p || z.key !== p.zoneKey || Math.hypot(x - p.x, y - p.z) > RANGE) return;
    const parts = partsOf(pc.key, () => pieceGeo(pc), pc.kind === 'obj' ? 12 : 10);
    this.fall(z, parts.map((q) => new THREE.Mesh(q.geo, real())), pieceMatrix(z, pc, x, y, rot, side));
    const [w, d] = pc.kind === 'obj' ? foot(pc, rot) : [side ? 0 : 1, side ? 1 : 0]; this.dust(x + w / 2, z.heightAt(x, y), y + d / 2, Math.max(w, d, 1), pc.h > 1 ? 16 : 9);
  }
  private fall(z: Zone, ms: THREE.Mesh[], at: THREE.Matrix4) {
    const mid = new THREE.Vector3().setFromMatrixPosition(at);
    for (const m0 of ms) {
      const g = m0.geometry, bs = g.boundingSphere!, m = new THREE.Mesh(g, real()); m.castShadow = true; m.layers.enable(LAYER.LIVE);
      const h = new THREE.Mesh(g, real()); h.position.copy(bs.center).negate(); h.layers.enable(LAYER.LIVE); h.castShadow = true;
      const b = new THREE.Group() as unknown as THREE.Mesh; b.add(h); _v.copy(bs.center).applyMatrix4(at); b.position.copy(_v); b.quaternion.setFromRotationMatrix(at);
      G.pr.scene.add(b); const a = Math.atan2(_v.z - mid.z, _v.x - mid.x) + (Math.random() - 0.5), sp = 0.7 + Math.random() * 1.3;
      const flat = Math.min(...g.boundingBox!.getSize(new THREE.Vector3()).toArray()) / 2;
      this.bits.push({ m: b, v: new THREE.Vector3(Math.cos(a) * sp, 1.2 + Math.random() * 1.6, Math.sin(a) * sp), w: new THREE.Vector3((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 7), floor: z.heightAt(Math.floor(_v.x), Math.floor(_v.z)) + Math.min(0.22, flat + 0.03), r: bs.radius, t: performance.now() + Math.random() * 200, hit: false });
    }
  }
  private clearBits(since: number) { this.bits = this.bits.filter((b) => { if (b.t < since) return true; G.pr.scene.remove(b.m); return false; }); }
  dust(x: number, y: number, z: number, r: number, n: number) { splinters(x, y + 0.08, z, n); void r; }

  /** a material leaves the giver's pack for the drawing */
  private hop(z: Zone, o: TileObject, i: number, by: string) {
    this.add(z, o); const s = this.sites.get(o.uid), p = [...G.players.values()].find((q) => q.id === by); if (!s) return; const to = Math.floor(fillOf(o, s.pc) * s.parts.length + 1e-3), m = makeItemMesh(s.pc.cost[i][0]);
    if (!m || !p || p.zoneKey !== z.key) { this.reveal(s, to); return; }
    const t = s.parts[Math.min(s.parts.length - 1, Math.max(0, to - 1))].c.clone().applyMatrix4(s.g.matrix); m.traverse((q) => q.layers.enable(LAYER.LIVE)); m.castShadow = true; G.pr.scene.add(m);
    this.hops.push({ m, t: 0, dur: 0.34 + t.distanceTo(p.pos) * 0.03, a: new THREE.Vector3(p.x - Math.cos(p.facing) * 0.2, z.heightAt(Math.floor(p.x), Math.floor(p.z)) + 1.25, p.z - Math.sin(p.facing) * 0.2), b: t, ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), to, s });
    G.audio?.at?.('cloth', p.x, p.z, 0.3);
  }
  /** paid for: the parts turn real, one little drop each */
  private reveal(s: Site, to: number) {
    for (let i = s.loose; i < Math.min(to, s.parts.length); i++) { s.real[i].visible = true; s.ghost[i].visible = false; s.e[i].x = 2.6; s.e[i].v = -4; } s.loose = Math.max(s.loose, Math.min(to, s.parts.length)); s.sqv -= 1.1;
  }
  private land(s: Site, i: number) {
    _v.copy(s.parts[i].c).applyMatrix4(s.g.matrix); s.sqv -= 1.2; if (s.pc.join === 'nail') { splinters(_v.x, _v.y, _v.z, 3); sparks(_v.x, _v.y, _v.z, 2, 1.6); } else sparks(_v.x, _v.y, _v.z, 6, 2.4); G.audio?.at?.(s.pc.join === 'nail' ? 'wood_hit' : i % 2 ? 'tc_clack' : 'metal_clank', _v.x, _v.z, 0.4);
  }

  update(dt: number) {
    const p = G.local, z = p ? G.zones.get(p.zoneKey) : null;
    if ((this.scanT -= dt) <= 0) {
      this.scanT = 0.3; if (z && p) for (const o of z.objects.values()) if (o.key.startsWith('bld_frame') && Math.hypot(o.x - p.x, o.y - p.z) < RANGE) this.add(z, o);
      for (const s of [...this.sites.values()]) if (!z || s.zk !== z.key || (!s.done && !z.objects.has(s.o.uid)) || Math.hypot(s.o.x - p!.x, s.o.y - p!.z) > RANGE + 3) this.drop(s);
    }
    if (z) for (const s of [...this.sites.values()]) this.step(z, s, dt);
    this.hops = this.hops.filter((h) => {
      h.t += dt / h.dur; const k = Math.min(1, h.t); h.m.position.lerpVectors(h.a, h.b, k); h.m.position.y += Math.sin(k * Math.PI) * 0.75; h.m.quaternion.setFromAxisAngle(h.ax, h.t * 9); h.m.scale.setScalar(1.5 - 0.5 * k); if (h.t < 1) return true;
      G.pr.scene.remove(h.m); this.reveal(h.s, h.to); G.audio?.at?.(h.s.pc.join === 'nail' ? 'wood_hit' : 'tc_clack', h.b.x, h.b.z, 0.55); splinters(h.b.x, h.b.y, h.b.z, 2); return false;
    });
    const now = performance.now();
    this.bits = this.bits.filter((b) => {
      if (b.t > now) return true; const age = (now - b.t) / 1000; b.v.y -= 13 * dt; b.m.position.addScaledVector(b.v, dt);
      if (b.m.position.y < b.floor) { b.m.position.y = b.floor; if (!b.hit) { b.hit = true; if (b.r > 0.25) G.audio?.at?.(b.r > 0.5 ? 'thud_soft' : 'tc_clack', b.m.position.x, b.m.position.z, 0.4); splinters(b.m.position.x, b.floor, b.m.position.z, 2); } b.v.y = Math.abs(b.v.y) > 1 ? -b.v.y * 0.32 : 0; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.45); }
      const w = b.w.length(); if (w > 0.01) b.m.quaternion.premultiply(_q.setFromAxisAngle(_v.copy(b.w).divideScalar(w), w * dt));
      if (age > 1.5) b.m.scale.setScalar(Math.max(0.001, 1 - (age - 1.5) / 0.35));
      if (age > 1.85) { G.pr.scene.remove(b.m); return false; } return true;
    });
  }
  private step(z: Zone, s: Site, dt: number) {
    const inked = this.ink.r > 6, gm = inked ? drawn() : film(); if (s.ghost[0].material !== gm) for (const m of s.ghost) m.material = gm;
    if (s.y > 0 || s.v) {
      s.v -= 26 * dt; s.y += s.v * dt;
      if (s.y <= 0) {
        const hard = -s.v; s.y = 0; s.v = hard > 2.2 ? hard * 0.22 : 0; s.sqv -= hard * 0.9; const [w, d] = s.pc.kind === 'obj' ? foot(s.pc, (s.o.state.prot ?? 0) as number) : [1, 0.3];
        if (hard > 2.2) { this.dust(s.o.x + w / 2, z.heightAt(s.o.x, s.o.y), s.o.y + d / 2, Math.max(w, d), 10 + w * d * 5); G.audio?.at?.(s.pc.join === 'nail' ? 'wood_hit' : 'thud_soft', s.o.x + 0.5, s.o.y + 0.5, 0.9); if (s.o.state.by === G.local?.id) { shake(0.16); punch(0.015); } }
      }
    }
    s.sqv += (-s.sq * 420 - s.sqv * 17) * dt; s.sq = THREE.MathUtils.clamp(s.sq + s.sqv * dt, -0.3, 0.3);
    // the work so far, part by part: what is joined snaps home, the rest hangs off its marks
    const n = s.parts.length, want = Math.floor(((s.o.state.w as number) ?? 0) * n + 1e-3); if (want > s.loose) this.reveal(s, want);
    if (!s.done && s.home < want && (s.next -= dt) <= 0) { s.next = 0.06; s.e[s.home].v -= 9; this.land(s, s.home++); }
    for (let i = 0; i < s.loose; i++) {
      const m = s.real[i], k = s.e[i].to(i < s.home ? 0 : 1, dt), c = s.parts[i].c; m.quaternion.setFromAxisAngle(s.ax[i], k * 0.16 * Math.min(1, 0.6 / Math.max(0.2, s.parts[i].r))); m.position.copy(c).addScaledVector(s.off[i], k).sub(_v.copy(c).applyQuaternion(m.quaternion));
    }
    if (s.done > 0 && (s.done -= dt) <= 0) { const o = s.o; this.drop(s); if (inked) this.dust(o.x + 0.5, z.heightAt(o.x, o.y), o.y + 0.5, 1, 3); return; }
    this.pose(z, s);
  }
  /** how many frames are standing about (tests) */
  get count() { return this.sites.size; }
  get falling() { return this.bits.length; }
}
