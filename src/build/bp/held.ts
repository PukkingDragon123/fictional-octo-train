// THE HELD PIECE (round 43): the true model hanging from a coil under the pointer. It lags, swings on what it weighs,
// squashes as it finds a tile and turns past the mark before it settles; the sheet (ink.ts) draws it as blueprint, blue
// where it can stand and red where it cannot. The same springs carry a run of walls or floor being dragged out.
import * as THREE from 'three';
import { G } from '../../game/G';
import { worldMaterial } from '../../gfx/materials';
import { ModelBuilder } from '../../gfx/modelBuilder';
import type { Piece } from '../pieces';
import { LAYER } from './ink';
import { pieceGeo } from './model';

/** a damped spring toward 0 or a target */
export class Spring { v = 0; constructor(public x = 0, public k = 160, public c = 14) {} to(t: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { this.v += ((t - this.x) * this.k - this.v * this.c) * (dt / n); this.x += this.v * (dt / n); } return this.x; } }

export interface Plot { x: number; y: number; z: number; turn: number; ok: boolean }

const coil = () => {
  const mb = new ModelBuilder(), N = 72, R = 0.055; let a = [0, 0, 0];
  for (let i = 0; i <= N; i++) { const t = i / N, r = t < 0.1 || t > 0.9 ? R * Math.max(0, Math.min(t, 1 - t)) * 10 : R, b = [Math.cos(t * Math.PI * 14) * r, t, Math.sin(t * Math.PI * 14) * r]; if (i) { mb.push().translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); mb.box(0, -0.012, 0, Math.abs(a[0] - b[0]) + 0.02, 0.024, Math.abs(a[2] - b[2]) + 0.02, 'white', { ao: false }); mb.pop(); } a = b; }
  return mb.build();
};

export class Held {
  readonly root = new THREE.Group(); private body = new THREE.Group(); private mesh = new THREE.Mesh(); private spring: THREE.Mesh;
  private key = ''; private x = new Spring(0, 150, 15); private y = new Spring(0, 170, 13); private z = new Spring(0, 150, 15); private yaw = new Spring(0, 190, 13);
  private sx = new Spring(0, 90, 6.5); private sz = new Spring(0, 90, 6.5); private sq = new Spring(0, 380, 15); private far = true; private lx = 0; private lz = 0; private turn = 0; private h = 1; private t = 0;
  private run: THREE.Mesh[] = []; private shiver = 0;
  constructor() {
    this.spring = new THREE.Mesh(coil(), worldMaterial({ noVis: true })); this.spring.layers.enable(LAYER.HELD);
    this.mesh.material = worldMaterial({ noVis: true, alphaTest: 0.5, doubleSide: true }); this.body.add(this.mesh); this.root.add(this.body, this.spring); this.root.visible = false; G.pr.scene.add(this.root);
  }
  /** its height over the plot as it is let go */
  get lift() { return Math.max(0.15, this.y.x - this.base); } private base = 0;
  hide() { this.root.visible = false; this.far = true; for (const m of this.run) m.visible = false; }
  /** it found a tile, or was turned */
  kick(k = 1) { this.sq.v -= 3.4 * k; }
  refuse() { this.shiver = 0.4; }

  update(dt: number, pc: Piece, at: Plot | null, runs: Plot[] = []) {
    this.runs(dt, pc, runs); if (!at || runs.length) { if (!at || runs.length) { this.root.visible = false; this.far = true; } return; }
    this.t += dt; if (this.key !== pc.key) { this.key = pc.key; const g = pieceGeo(pc); if (g) this.mesh.geometry = g; this.h = g?.boundingBox?.max.y ?? pc.h; this.sq.v += 5; }
    const up = 0.34 + Math.sin(this.t * 2.6) * 0.035; this.base = at.y;
    if (this.far) { this.far = false; this.x.x = at.x; this.z.x = at.z; this.y.x = at.y + 1.5; this.x.v = this.z.v = this.y.v = 0; this.turn = this.yaw.x = at.turn; this.lx = at.x; this.lz = at.z; }
    if (at.x !== this.lx || at.z !== this.lz) { this.lx = at.x; this.lz = at.z; this.kick(0.8); G.audio?.ui?.('bp_pencil', 0.4); }
    // quarter turns the short way, with a spring that overshoots
    let d = at.turn - this.turn; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(d) > 0.01) { this.turn += d; this.sq.v += 2.5; }
    const vx = this.x.v, vz = this.z.v; this.x.to(at.x, dt); this.z.to(at.z, dt); this.y.to(at.y + up, dt); this.yaw.to(this.turn, dt);
    this.sx.v += (this.z.v - vz) * 0.5; this.sz.v -= (this.x.v - vx) * 0.5; this.sx.to(0, dt); this.sz.to(0, dt); this.sq.to(0, dt);
    this.shiver = Math.max(0, this.shiver - dt); const sh = (at.ok ? 0 : 0.012) + this.shiver * 0.09, jx = Math.sin(this.t * 71) * sh, jz = Math.cos(this.t * 83) * sh;
    const q = THREE.MathUtils.clamp(this.sq.x, -0.28, 0.32), s = 1 / Math.sqrt(1 + q), top = 1.15, lim = 0.42 / Math.max(1, this.h), tx = THREE.MathUtils.clamp(this.sx.x, -lim, lim), tz = THREE.MathUtils.clamp(this.sz.x, -lim, lim);
    // the coil's hook stays under the pointer, the piece swings from it
    this.root.position.set(this.x.x + jx, this.y.x, this.z.x + jz); this.body.position.set(Math.sin(tz) * (this.h + top) * 0.5, 0, -Math.sin(tx) * (this.h + top) * 0.5);
    this.body.rotation.set(tx, this.yaw.x, tz, 'XZY'); this.body.scale.set(s, 1 + q, s);
    const hh = this.h * (1 + q), end = this.h + top - (this.y.x - at.y - up) * 0.6; this.spring.position.set(this.body.position.x * 0.8, hh, this.body.position.z * 0.8); this.spring.rotation.set(tx * 0.7, 0, tz * 0.7); this.spring.scale.set(1, Math.max(0.25, end - hh), 1);
    this.root.visible = true; const l = at.ok ? LAYER.HELD : LAYER.BAD; for (const m of [this.mesh, this.spring]) { m.layers.set(0); m.layers.enable(l); }
  }
  /** a run being laid: one copy a tile, each popping up as the pointer passes it */
  private runs(dt: number, pc: Piece, rs: Plot[]) {
    while (this.run.length < rs.length) { const m = new THREE.Mesh(undefined, worldMaterial({ noVis: true })); m.scale.setScalar(0.01); G.pr.scene.add(m); this.run.push(m); }
    const g = rs.length ? pieceGeo(pc) : null;
    this.run.forEach((m, i) => {
      const r = rs[i]; if (!r || !g) { m.visible = false; m.scale.setScalar(0.01); m.userData.s = null; return; }
      m.geometry = g; m.visible = true; const s: Spring = (m.userData.s ??= new Spring(0.01, 260, 15)); const k = Math.max(0.01, s.to(1, dt)); m.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
      m.position.set(r.x, r.y + 0.05, r.z); m.rotation.y = r.turn; m.layers.set(0); m.layers.enable(r.ok ? LAYER.HELD : LAYER.BAD);
    });
  }
}
