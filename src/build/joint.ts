// PUTTING IT TOGETHER (round 43): a building site that has all its materials is joined by hand, in one to four short
// checks of the piece's own trade, over the piece itself and nowhere else:
//   nail  a hammer rises over a nail and a ring closes on its head: strike as they meet
//   weld  hold, and the torch runs along the seam: stay on it (mouse) and let go on the end mark
//   bolt  hold, and the wrench turns: let go on the mark
//   wire  a cable end swings past its post: catch it as it crosses
// One key (E) or the mouse. A clean hit sparks, rings and drives the parts home at once; a poor one only costs time.
// Good hands leave a tougher piece and now and then a little salvage; no hand ever loses materials. Every blow is heard.
// The site keeps how far it has got (o.state.w, and the marks so far in o.state.q), so it can be left and come back to.
import * as THREE from 'three';
import { G } from '../game/G';
import { bus } from '../core/events';
import { op } from '../game/ops';
import { TimedAction } from '../actions/action';
import { itemDef } from '../items/item';
import { ModelBuilder } from '../gfx/modelBuilder';
import { worldMaterial } from '../gfx/materials';
import { shake, punch } from '../gfx/juice';
import { makeItemObj } from '../craft/fpKit';
import { mrtSafe } from '../scan/sweep';
import { qteAssist } from '../core/assist';
import { talentMul } from '../survival/talents';
import { piece, type Piece } from './pieces';
import { buildSpeed } from './speed';
import { sparks, splinters, type Welder } from './weld';
import { LAYER } from './bp/ink';
import { foot } from './bp/model';
import type { Player } from '../entities/player';
import type { TileObject } from '../world/zone';

export type Trade = 'nail' | 'weld' | 'bolt' | 'wire';
const CUE: Record<string, Trade> = {
  sheet_metal: 'weld', scrap_metal: 'weld', steel_plate: 'weld', steel_frame: 'bolt', pipe: 'bolt', motor: 'bolt', spring: 'bolt', gear: 'bolt', hinge: 'bolt', glass_pane: 'bolt',
  wire: 'wire', wiring_harness: 'wire', electronics_scrap: 'wire', relay_board: 'wire', fluoro_tube: 'wire', lightbulb: 'wire',
};
/** the checks a piece asks for: one or two for something small, up to four for a machine; its main material's trade first, the wiring last */
export function beatsOf(pc: Piece): Trade[] {
  const n = pc.weld <= 2.5 ? 1 : pc.weld <= 5 ? 2 : pc.weld <= 8 ? 3 : 4;
  const kinds = [...new Set(pc.cost.map(([k]) => CUE[k] ?? 'nail'))].sort((a, b) => +(a === 'wire') - +(b === 'wire')), lead = pc.join === 'nail' && kinds.includes('nail') ? 'nail' : kinds[0];
  const rest = kinds.filter((k) => k !== lead).slice(0, n - 1); if (n === 1) return [lead];
  return [...Array<Trade>(n - rest.length).fill(lead), ...rest];
}
/** scripted browsers land every check; ?qte leaves them to the script */
const AUTO = typeof navigator !== 'undefined' && !!navigator.webdriver && typeof location !== 'undefined' && !/[?&]qte/.test(location.search);

// ---------------------------------------------------------------- the props, screen-square over the piece
const lit = () => { const m = worldMaterial({ noVis: true, noFog: true, noGrid: true, unlit: true, bldTag: 'joint' } as never) as THREE.MeshLambertMaterial; m.color.setRGB(1.85, 2.05, 2.5); return m; };
const glows = new Map<number, THREE.MeshBasicMaterial>();
const glow = (c: number) => { let m = glows.get(c); if (!m) glows.set(c, (m = mrtSafe(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false, fog: false })))); return m; };
/** a circle of a steady width, whatever its size */
class Ring {
  m: THREE.Mesh; private p: THREE.BufferAttribute;
  constructor(col: number, private n = 40) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', (this.p = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3))); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * 6).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    const ix: number[] = []; for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); this.m = new THREE.Mesh(g, glow(col)); this.m.frustumCulled = false;
  }
  set(r: number, w: number, a0 = 0, a1 = Math.PI * 2) { for (let i = 0; i <= this.n; i++) { const a = a0 + ((a1 - a0) * i) / this.n, c = Math.cos(a), s = Math.sin(a); this.p.setXYZ(i * 2, c * (r - w / 2), s * (r - w / 2), 0); this.p.setXYZ(i * 2 + 1, c * (r + w / 2), s * (r + w / 2), 0); } this.p.needsUpdate = true; return this; }
}
const INK = 0xf2f8ff, GOLD = 0xffd24a, GREEN = 0x4dff5a;
const mesh = (f: (mb: ModelBuilder) => void) => { const mb = new ModelBuilder(); f(mb); return new THREE.Mesh(mb.build(), lit()); };
/** a tool by its grip: the pivot is the hand, the working end reaches out to the left */
function tool(key: string, len: number, grip = 0.42) {
  const o = makeItemObj(key, lit()), s = len / Math.max(0.01, new THREE.Box3().setFromObject(o.outer).getSize(new THREE.Vector3()).z), g = new THREE.Group(), roll = new THREE.Group();
  o.outer.scale.setScalar(s); o.outer.position.z = len * grip; roll.add(o.outer); roll.rotation.set(0, -Math.PI / 2, 0); g.add(roll); return { g, roll, o };
}

abstract class Check {
  g = new THREE.Group(); t = 0; abstract trade: Trade; mark: 0 | 1 | 2 | null = null;
  constructor(protected ease: number, protected warm: boolean) {}
  abstract step(dt: number, hit: boolean, down: boolean, px: { x: number; y: number } | null): void;
  /** after the mark: the follow through */
  after(dt: number, t: number) { void dt; void t; }
  /** a script's good hand */
  abstract ready(): 'hit' | 'hold' | null;
}
/** the hammer: a ring closes on the nail's head */
class Nail extends Check {
  trade = 'nail' as Trade; private T: number; private ham = tool('hammer', 1.02); private nail = mesh((m) => { m.cylinder(0, -0.42, 0, 0.026, 0.42, 8, 'p_steel'); m.cylinder(0, 0, 0, 0.085, 0.035, 12, 'p_steel'); }); private close = new Ring(INK); private aim = new Ring(GOLD); private y = 0.3; private to = 0.3;
  constructor(e: number, warm: boolean, private n: number) {
    super(e, warm); this.T = warm ? 0.72 : 1.05; const block = mesh((m) => { m.box(0, -0.16, 0, 0.5, 0.16, 0.3, 'wood_light', { uvScale: 2 }); });
    this.nail.rotation.x = block.rotation.x = 0.5; this.g.add(block, this.nail, this.close.m, this.aim.m, this.ham.g); this.ham.roll.rotation.set(0, -Math.PI / 2, 0); this.ham.o.outer.rotation.z = Math.PI / 2; this.ham.g.position.set(0.62, 0.36, 0.25); this.close.m.position.z = this.aim.m.position.z = 0.35; this.pose();
  }
  private pose() { this.nail.position.y = this.y; this.close.m.position.y = this.aim.m.position.y = this.y + 0.02; }
  step(dt: number, hit: boolean) {
    this.t += dt; const k = this.t / this.T, late = (this.t - this.T) / 0.3, up = 0.35 + 0.95 * Math.sin(Math.min(1, k) * Math.PI * 0.5); this.ham.g.rotation.z = -up + Math.max(0, late) * 0.4; this.close.set(Math.max(0.13, 0.13 + 0.78 * (1 - k)), 0.05); this.aim.set(0.13, 0.045 + (Math.abs(k - 1) < 0.16 ? 0.03 : 0)); this.close.m.material = glow(Math.abs(this.t - this.T) < 0.075 * this.ease ? GOLD : INK);
    if (hit) { const d = Math.abs(this.t - this.T); this.mark = d < 0.075 * this.ease ? 2 : d < 0.18 * this.ease ? 1 : 0; } else if (this.t > this.T + 0.3) this.mark = 0;
    if (this.mark !== null) { this.to = this.mark === 2 ? 0.02 : this.mark === 1 ? 0.07 : 0.2; if (!this.mark) this.nail.rotation.z = this.n % 2 ? 0.4 : -0.4; this.close.m.visible = this.aim.m.visible = false; this.t = 0; }
  }
  after(dt: number, t: number) { const s = Math.min(1, t / 0.05), back = Math.max(0, t - 0.09); this.ham.g.rotation.z = -1.3 * (1 - s) - Math.min(this.mark ? 0.5 : 0.75, back * 3); this.ham.g.position.y = 0.36 - (0.3 - this.to) * s; if (t > 0.045) this.y = this.to; this.pose(); void dt; }
  ready() { return this.t >= this.T - 0.02 ? 'hit' as const : null; }
}
/** the torch: hold and it runs, let go on the mark; with the mouse the pointer has to stay with it */
class Seam extends Check {
  trade = 'weld' as Trade; private k = 0; private on = false; private off = 0; private ran = 0; private beads: THREE.Mesh[] = []; private torch = tool('welding_torch', 0.62, 0.5); private tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 8), glow(0xcfeaff)); private end = new Ring(GREEN); private line: THREE.Mesh; private idle = 0;
  private readonly L = 1.25; private at(k: number) { return new THREE.Vector3((k - 0.5) * this.L, (k - 0.5) * 0.34 + Math.sin(k * Math.PI) * 0.1, 0.12); }
  constructor(e: number, warm: boolean) {
    super(e, warm); const pl = mesh((m) => { const n = 9; for (let i = 0; i < n; i++) { const a = this.at(i / n), b = this.at((i + 1) / n), w = Math.hypot(b.x - a.x, b.y - a.y) + 0.012; m.push().translate((a.x + b.x) / 2, (a.y + b.y) / 2, -0.06).rotateZ(Math.atan2(b.y - a.y, b.x - a.x)); m.box(0, 0.022, 0, w, 0.2, 0.05, 'p_steel', { uvScale: 2 }); m.box(0, -0.222, 0, w, 0.2, 0.05, 'p_steel', { uvScale: 2 }); m.pop(); } });
    this.line = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glow(INK)); const dash = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = this.at((i + 0.5) / 12), d = new THREE.Mesh(this.line.geometry, this.line.material); d.scale.set(0.055, 0.03, 0.02); d.position.copy(a); d.position.z = 0; dash.add(d); }
    for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 5), glow(0xfff0b0)); b.position.copy(this.at((i + 0.5) / 18)); b.position.z = 0.02; b.visible = false; this.beads.push(b); }
    this.end.m.position.copy(this.at(0.95)); this.torch.o.outer.rotation.z = Math.PI / 2; this.torch.g.scale.x = -1; this.g.add(pl, dash, ...this.beads, this.end.m, this.torch.g, this.tip); this.pose(0);
  }
  private pose(dt: number) { this.idle += dt; const p = this.at(this.k), sh = this.on ? 0.012 : 0.03; p.x += Math.sin(this.idle * (this.on ? 47 : 2.4)) * sh; p.y += Math.cos(this.idle * (this.on ? 39 : 2.9)) * sh; this.torch.g.position.set(p.x - 0.22, p.y + 0.64, 0.3); this.torch.g.rotation.z = -0.78; this.tip.position.set(p.x + 0.05, p.y + 0.06, 0.2); this.tip.rotation.z = Math.PI - 0.75; this.tip.visible = this.on; this.tip.scale.setScalar(0.8 + Math.random() * 0.5); this.end.set(0.13 + Math.sin(this.idle * 6) * 0.012, 0.045); this.end.m.material = glow(Math.abs(this.k - 0.95) < 0.07 ? GOLD : GREEN); }
  /** where the bead is, for the light and the sparks */
  head() { return this.on ? this.at(this.k) : null; }
  step(dt: number, _hit: boolean, down: boolean, px: { x: number; y: number } | null) {
    this.t += dt; const was = this.on; this.on = down;
    if (down) {
      const p = this.at(this.k), far = px ? Math.hypot(px.x - p.x, px.y - p.y) : 0, away = far > 0.42; this.ran += dt; if (away) this.off += dt; this.k = Math.min(1.12, this.k + (dt * (away ? 0.25 : 1)) / (1.15 * Math.sqrt(this.ease)));
      const i = Math.min(this.beads.length - 1, Math.floor(this.k * this.beads.length)); for (let j = 0; j <= i; j++) this.beads[j].visible = true;
    }
    this.beads.forEach((b, i) => { const cool = this.k * 18 - i; b.material = glow(cool < 1.5 ? 0xffffff : cool < 4 ? 0xffd070 : cool < 8 ? 0xff8a30 : 0xb85a34); }); this.pose(dt);
    if ((was && !down && this.k > 0.12) || this.k >= 1.12) { const d = Math.abs(this.k - 0.95), clean = this.off < this.ran * 0.25; this.mark = d < 0.07 * this.ease && clean ? 2 : d < 0.2 * this.ease && this.off < this.ran * 0.6 ? 1 : 0; this.on = false; this.end.m.visible = false; this.t = 0; } else if (!down && this.k <= 0.12 && this.t > 5) { this.mark = 0; this.t = 0; }
  }
  after(dt: number) { this.pose(dt); this.torch.g.position.y += this.t * 0.6; }
  ready() { return this.t > 0.15 && this.k < 0.95 ? 'hold' as const : null; }
}
/** the wrench: hold and it turns, let go on the mark */
class Bolt extends Check {
  trade = 'bolt' as Trade; private a = 0.35; private v = 0; private go = false; private hex = mesh((m) => { m.cylinderZ(0, 0, -0.05, 0.27, 0.04, 14, 'metal_rusty'); m.cylinderZ(0, 0, 0.04, 0.19, 0.14, 6, 'p_steel'); m.cylinderZ(0, 0, 0.13, 0.08, 0.05, 8, 'metal_brushed'); }); private wr = tool('wrench', 1.0, 0.5); private arc = new Ring(GREEN, 12); private best = new Ring(GOLD, 6); private dial = new Ring(INK); private tick = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.03), glow(INK));
  private readonly M = -2.35;
  constructor(e: number, warm: boolean) { super(e, warm); const w = 0.42 * Math.min(1.5, e), b = 0.17 * Math.min(1.5, e); this.arc.set(0.72, 0.09, this.M - w, this.M + w); this.best.set(0.72, 0.13, this.M - b, this.M + b); this.dial.set(0.72, 0.022, this.M - 0.2, 0.55); for (const r of [this.arc, this.best, this.dial]) r.m.position.z = 0.05; this.best.m.position.z = 0.06; this.wr.roll.rotation.y = Math.PI / 2; this.wr.o.outer.rotation.z = Math.PI / 2; this.wr.o.outer.position.z = 0.5; this.wr.g.position.z = 0.16; this.g.add(this.hex, this.arc.m, this.best.m, this.dial.m, this.wr.g, this.tick); this.pose(); }
  private pose() { this.hex.rotation.z = this.a; this.wr.g.rotation.z = this.a; this.tick.position.set(Math.cos(this.a) * 0.78, Math.sin(this.a) * 0.78, 0.2); this.tick.rotation.z = this.a; this.tick.material = glow(Math.abs(this.a - this.M) < 0.17 * this.ease ? GOLD : INK); }
  step(dt: number, _h: boolean, down: boolean) {
    this.t += dt; if (down) { this.go = true; this.v = Math.min(2.5 / Math.sqrt(this.ease), this.v + dt * 5); this.a -= this.v * dt; }
    if ((this.go && !down && this.a < 0.1) || this.a < this.M - 0.75 || (!this.go && this.t > 5)) { const d = Math.abs(this.a - this.M); this.mark = d < 0.17 * this.ease ? 2 : d < 0.42 * this.ease ? 1 : 0; this.arc.m.visible = this.best.m.visible = this.dial.m.visible = this.tick.visible = false; this.t = 0; } else if (!down) { this.go = false; this.v = 0; }
    this.pose();
  }
  after(_dt: number, t: number) { if (!this.mark) this.wr.g.rotation.z = this.a - Math.sin(Math.min(1, t * 6) * Math.PI) * 0.4; else { this.wr.g.position.x = Math.cos(this.a) * Math.max(0, t - 0.12) * 2; this.wr.g.position.y = Math.sin(this.a) * Math.max(0, t - 0.12) * 2; } }
  ready() { return this.t > 0.15 && this.a > this.M ? 'hold' as const : null; }
}
/** the wire: its lug swings past the post */
class Wire extends Check {
  trade = 'wire' as Trade; private th = 0; private A = 0.62; private post = mesh((m) => { m.box(0, -0.3, 0, 0.62, 0.16, 0.28, 'metal_brushed'); m.box(0, -0.15, 0, 0.44, 0.14, 0.2, 'tile_white'); m.cylinder(0, -0.01, 0, 0.055, 0.16, 8, 'metal_brass'); m.cylinder(0, 0.02, 0, 0.1, 0.035, 6, 'metal_brass'); }); private arm = new THREE.Group(); private lug = new Ring(GOLD, 16); private aim = new Ring(INK); private hit = 0; private readonly Y = 1.25;
  constructor(e: number, warm: boolean, n: number) {
    super(e, warm); this.t = warm ? 0.25 : 0; const w = mesh((m) => { for (let i = 0; i < 9; i++) m.box(Math.sin(i * 0.9) * 0.018, -((i + 1) * 0.125), 0, 0.05, 0.128, 0.05, n % 2 ? 'plastic_red' : 'plastic_yellow'); m.box(0, -1.17, 0, 0.075, 0.1, 0.06, 'metal_brass'); });
    this.arm.add(w, this.lug.m); this.lug.set(0.085, 0.05); this.lug.m.position.y = -1.23; this.arm.position.set(0, this.Y, 0.14); this.aim.m.position.set(0, 0.03, 0.2); this.post.rotation.x = 0.35; this.g.add(this.post, this.arm, this.aim.m);
  }
  private get x() { return Math.sin(this.th) * 1.23; }
  step(dt: number, hit: boolean) {
    this.t += dt; this.th = this.A * Math.cos((this.t * 3.4) / Math.sqrt(this.ease)); this.arm.rotation.z = this.th; const d = Math.abs(this.x), near = d < 0.1 * this.ease; this.aim.set(near ? 0.2 : 0.17, near ? 0.06 : 0.035); this.aim.m.material = glow(near ? GOLD : INK);
    if (hit) this.mark = d < 0.1 * this.ease ? 2 : d < 0.27 * this.ease ? 1 : 0; else if (this.t > 9) this.mark = 0; if (this.mark !== null) { this.hit = this.th; this.aim.m.visible = false; this.t = 0; }
  }
  after(_dt: number, t: number) { const k = Math.min(1, t / 0.08); this.arm.rotation.z = this.mark ? this.hit * (1 - k) : this.hit + Math.sin(t * 22) * 0.12 * Math.exp(-t * 4); this.arm.position.y = this.Y - (this.mark ? 0.03 * k : 0); }
  ready() { return this.t > 0.2 && Math.abs(this.x) < 0.08 ? 'hit' as const : null; }
}
const make = (t: Trade, e: number, warm: boolean, n: number): Check => (t === 'nail' ? new Nail(e, warm, n) : t === 'weld' ? new Seam(e, warm) : t === 'bolt' ? new Bolt(e, warm) : new Wire(e, warm, n));

// ---------------------------------------------------------------- the action
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
export class Assembly extends TimedAction {
  readonly pc: Piece; readonly beats: Trade[]; private zk: string; private i = 0; private sum = 0; private ck: Check | null = null; private rest = 0; private pend = 0; private at = new THREE.Vector3(); private armed = false; private snd = 0; private boxes: Check[] = []; private spent = 0; private byMouse = false;
  constructor(p: Player, public o: TileObject, private tool: Welder, private warm = false) {
    super(p); this.zk = p.zoneKey; this.pc = piece(o.state.piece as string)!; this.beats = beatsOf(this.pc);
    this.i = Math.min(this.beats.length - 1, Math.round(((o.state.w as number) ?? 0) * this.beats.length)); this.sum = (o.state.q as number) ?? 0; if (!o.state.q && this.i) this.sum = this.i * 0.6;
    this.duration = 9999; this.fixedTime = true; this.showBar = false; this.name = 'Build ' + this.pc.name; this.anim = tool.kind === 'hammer' ? 'hammer' : 'craft'; this.face = { x: o.x + 0.5, z: o.y + 0.5 };
  }
  private alive() { const z = G.zones.get(this.zk); return !!z && z.objects.get(this.o.uid) === this.o && this.p.zoneKey === this.zk; }
  isValid() {
    if (!this.alive() || Math.hypot(this.o.x + 0.5 - this.p.x, this.o.y + 0.5 - this.p.z) > 2.9) return false;
    if (this.tool.kind === 'torch' && (!this.p.containerOf(this.tool.it) || (this.tool.it.uses ?? 1) <= 0.002)) { if (this.p.isLocal) bus.emit('think', this.p, 'The torch sputters. Out of gas.'); return false; }
    return true;
  }
  private get ease() { const sk = this.p.body.skill(this.tool.kind === 'hammer' ? 'carpentry' : 'mechanics'); return (1 + Math.min(0.4, sk * 0.05)) * (qteAssist().slow ? 1.5 : 1); }
  start() { this.next(); G.audio?.at?.(this.tool.kind === 'torch' ? 'jn_light' : 'jn_tool', this.o.x + 0.5, this.o.y + 0.5, 0.7); }
  /** the next joint, on the face of the piece the camera sees */
  private next() {
    const z = G.getZone(this.zk), o = this.o, pc = this.pc, n = this.beats.length, k = (this.i + 0.5) / n, [w, d] = pc.kind === 'obj' ? foot(pc, (o.state.prot ?? 0) as number) : [1, 1], cam = G.pr.camera; cam.matrixWorld.extractBasis(_r, _u, _f);
    const cx = pc.kind === 'obj' ? o.x + w / 2 : o.state.side === 1 ? o.x : o.x + 0.5, cz = pc.kind === 'obj' ? o.y + d / 2 : o.state.side === 1 ? o.y + 0.5 : o.y, side = (this.i % 2 ? 1 : -1) * (n > 1 ? 0.24 : 0);
    this.at.set(cx, z.heightAt(o.x, o.y) + Math.min(1.9, 0.25 + pc.h * (0.25 + 0.6 * k)), cz).addScaledVector(_r, side); if (!this.p.isLocal) return;
    const c = (this.ck = make(this.beats[this.i], this.ease, this.warm, this.i)); this.warm = true; this.armed = false; this.boxes.push(c);
    c.g.quaternion.copy(cam.quaternion); c.g.scale.setScalar(1.2); c.g.position.copy(this.at).addScaledVector(_f, 1.6); c.g.traverse((m) => { m.layers.enable(LAYER.LIVE); }); G.pr.scene.add(c.g); this.anim = c.trade === 'nail' ? 'hammer' : 'craft';
  }
  private clearProps(all = true) { for (const c of this.boxes) if (all || c !== this.ck) G.pr.scene.remove(c.g); this.boxes = all ? [] : this.boxes.filter((c) => c === this.ck); }
  /** the pointer on the check's own plane, in its metres */
  private pointer(c: Check) { const a = G.pr.worldToScreen(c.g.position), b = G.pr.worldToScreen(_u.copy(c.g.position).add(_r.set(1, 0, 0).applyQuaternion(c.g.quaternion))), s = Math.max(1, b.x - a.x); return { x: (G.input.mouseX - a.x) / s, y: -(G.input.mouseY - a.y) / s }; }

  update(dt: number) {
    if (!this.p.isLocal) return; const inp = G.input, c = this.ck, press = inp.hit('interact') || inp.hit('jump') || inp.mousePressed[0], down = inp.down('interact') || inp.down('jump') || inp.mouseDown[0]; this.spent += dt;
    if (press) this.byMouse = inp.mousePressed[0]; inp.mousePressed[0] = false; if (!down) this.armed = true; if (!c) return;
    if (this.tool.kind === 'torch' && c.trade === 'weld') this.tool.it.uses = Math.max(0, (this.tool.it.uses ?? 1) - dt / (itemDef('welding_torch').uses ?? 60));
    if (c.mark === null) {
      const auto = AUTO ? c.ready() : null, hit = AUTO ? auto === 'hit' : press && this.armed, hold = AUTO ? auto === 'hold' : down && this.armed; c.step(dt, hit, hold, !AUTO && this.byMouse ? this.pointer(c) : null);
      if (c instanceof Seam && (this.snd -= dt) <= 0) { const h = c.head(); if (h) { this.snd = 0.05; h.applyQuaternion(c.g.quaternion).add(c.g.position); sparks(h.x, h.y, h.z, 3, 2.4); G.pointLight(this.at.x, this.at.y + 0.1, this.at.z, 0xb8d8ff, 1.6 + Math.random(), 5); if (Math.random() < 0.4) G.audio?.at?.('weld_crackle', this.at.x, this.at.z, 0.5); if (Math.random() < 0.06) this.noise(14); } }
      if (c instanceof Bolt && hold && (this.snd -= dt) <= 0) { this.snd = 0.09; G.audio?.at?.('tc_ratchet', this.at.x, this.at.z, 0.5); }
      if (c.mark !== null) this.landed(c, c.mark); return;
    }
    // the follow through, then the parts it holds go home
    c.t += dt; c.after(dt, c.t); c.g.scale.setScalar(Math.max(0.001, 1.2 - Math.max(0, c.t - this.rest * 0.55 - 0.12) * 8));
    if (this.pend > 0 && (this.pend -= dt) <= 0) this.home();
    // a slow hand is still at it: dull knocks until the thing sits
    if (c.mark === 0 && c.t > 0.4 && (this.snd -= dt) <= 0) { this.snd = 0.42; G.audio?.at?.(c.trade === 'nail' ? 'wood_hit' : 'dmg_scrape_metal', this.at.x, this.at.z, 0.5); splinters(this.at.x, this.at.y, this.at.z, 2); this.noise(c.trade === 'nail' ? 22 : 14); }
    if (c.t >= this.rest) { this.i++; if (this.i >= this.beats.length) { this.finish(); return; } this.clearProps(); this.next(); }
  }
  private noise(r: number) { bus.emit('noise', { x: this.at.x, z: this.at.z, radius: r, kind: 'build', zone: this.zk, by: this.p.id }); }
  private landed(c: Check, m: 0 | 1 | 2) {
    this.sum += m === 2 ? 1 : m === 1 ? 0.7 : 0; const { x, y, z } = c.g.position, A = G.audio, each = (this.pc.weld * talentMul(this.p.body, 'build')) / this.beats.length / buildSpeed(this.p);
    this.rest = THREE.MathUtils.clamp(each * (m === 2 ? 0.16 : m === 1 ? 0.34 : 0.85), m === 2 ? 0.3 : m === 1 ? 0.45 : 1.1, 3.2); this.pend = m === 2 ? 0.05 : m === 1 ? this.rest * 0.4 : this.rest * 0.75; this.snd = 0.5;
    if (c.trade === 'nail') { A?.at?.(m ? 'jn_nail' : 'jn_bent', x, z, 1); splinters(x, y, z, m ? 6 : 9); } else if (c.trade === 'bolt') A?.at?.(m ? 'jn_bolt' : 'jn_slip', x, z, 1); else if (c.trade === 'wire') A?.at?.(m ? 'jn_wire' : 'dmg_spark', x, z, m ? 1 : 0.8); else A?.at?.(m ? 'sizzle' : 'dmg_spark', x, z, 0.8);
    if (m === 2) { sparks(x, y, z, 20, 4.2); A?.at?.('mn_ding', x, z, 0.8); punch(0.03, 0.18); shake(0.16); G.pointLight(this.at.x, this.at.y + 0.3, this.at.z, 0xffe0a0, 3, 5); this.burst(c); } else if (m === 1) { sparks(x, y, z, 7, 2.6); shake(0.08); } else shake(0.1);
    this.noise(c.trade === 'nail' ? (m ? 20 : 26) : c.trade === 'wire' ? 6 : c.trade === 'bolt' ? 10 : 14); bus.emit('buildHit', this.p, c.trade, m);
  }
  /** a perfect one throws a ring of light off itself */
  private burst(c: Check) { const r = new Ring(GOLD); r.m.position.z = 0.4; r.m.layers.enable(LAYER.LIVE); c.g.add(r.m); const t0 = performance.now(), go = () => { const k = (performance.now() - t0) / 260; if (k >= 1 || !r.m.parent) { r.m.removeFromParent(); r.m.geometry.dispose(); return; } r.set(0.2 + k * 0.75, 0.09 * (1 - k) + 0.01); requestAnimationFrame(go); }; go(); }
  private home() { if (this.alive()) op('objState', { z: this.zk, uid: this.o.uid, patch: { w: Math.round(((this.i + 1) / this.beats.length) * 100) / 100, q: Math.round(this.sum * 100) / 100 } }); }
  private finish() {
    this.clearProps(); this.ck = null; this.done = true; if (!this.alive()) return; const q = this.sum / this.beats.length;
    if (this.p.isLocal) { punch(0.05, 0.25); shake(0.2); } this.p.body.addXp(this.tool.kind === 'hammer' ? 'carpentry' : 'mechanics', 6 + this.pc.weld); G.build?.finishSite?.(this.p, this.o, q);
  }
  stop() { this.clearProps(); this.ck = null; }
  perform() { this.stop(); }
}
