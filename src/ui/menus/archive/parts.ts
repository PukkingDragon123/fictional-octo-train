// WHAT MOVES IN THE WALL (round 41): the vault doors of the quest rooms with their wheels, the shutters in the doorways,
// and the breaker posts of the upgrade rooms with their throw levers. Six instanced meshes in the wall's own material, so
// every one of them costs a matrix.
//   parts.sync()      where each stands by the rules      parts.lever(id, 0..1) / wheel(id, rad) / door(id, 0..1) by hand
//   parts.knock(id)   something behind a vault door       parts.tick(dt)
import * as THREE from 'three';
import { CELLS, cell, isOpen } from '../../../game/archive';
import { Masonry, GLOW } from './mesh';
import { sceneFor } from './cast';
import { roomOf, ROOMS, WAYS, type Way } from './plan';
import { DOOR, FRAME } from './wall';
import type { Power } from './power';

const LEAF = { w: 1.9, h: 2.4, d: 0.17 };
/** a leaf hung from its right edge, its wheel's hub 0.95 to the left of it */
function leaf(m: Masonry) {
  m.room = 0; m.glow = 0; const { w, h, d } = LEAF;
  m.box(-w + 0.012, -0.012, 0.02, h - 0.012, -d, 0, 'steeldoor', 0xcfd8c2);
  for (const y of [0.1, 1.12, 2.2]) m.box(-w + 0.06, -0.06, y, y + 0.12, 0, 0.035, 'metal', 0xb8c0ae);
  for (const x of [-w + 0.06, -0.2]) m.box(x, x + 0.14, 0.1, 2.32, 0, 0.03, 'metal', 0xa8b09e);
  m.box(-w + 0.08, -0.08, 0.02, 0.1, 0, 0.045, 'hazard', 0xffffff);
  // the bolt housings and the bars they throw
  for (const y of [0.62, 1.74]) { for (const q of [-0.62, 0.62]) m.cb(-w / 2 + q, y, 0.05, 0.3, 0.2, 0.1, 'paint', 0xd8a838); m.rod([-w + 0.1, y, 0.07], [-0.1, y, 0.07], 0.035, 'metal', 0xe0e4d8, 7); }
  m.rod([-w / 2, 1.18, 0], [-w / 2, 1.18, 0.1], 0.15, 'metal', 0x8a9282, 12);
  for (let i = 0; i < 14; i++) { const x = -w + 0.13 + (i % 7) * ((w - 0.26) / 6), y = i < 7 ? 0.16 : 2.26; m.cb(x, y, 0.042, 0.035, 0.035, 0.02, 'metal', 0xe8ecdc); }
  for (const y of [0.5, 1.9]) m.rod([0, y - 0.14, 0.02], [0, y + 0.14, 0.02], 0.06, 'metal', 0x7a8272, 8);
}
function wheel(m: Masonry) {
  m.room = 0; m.glow = 0; const R = 0.36, N = 16;
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1.08) / N) * Math.PI * 2; m.rod([Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], 0.034, 'paint', i % 4 < 2 ? 0xe8c040 : 0xd8a830, 6); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; m.rod([0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.024, 'metal', 0xd8dccc, 6); m.rod([Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1), 0], 0.028, 'metal', 0xe8ecdc, 6); }
  m.rod([0, 0, -0.05], [0, 0, 0.05], 0.085, 'metal', 0xb8b8a8, 10);
}
/** a roller shutter one metre high from its top edge down (scaled to its way) */
function shutter(m: Masonry) {
  m.room = 0; m.glow = 0; const w = DOOR.z1 - DOOR.z0;
  for (let i = 0; i < 9; i++) { const y = -((i + 1) / 9); m.box(-0.03, 0.03, y + 0.012, y + 1 / 9 - 0.006, -w / 2, w / 2, 'metal', i > 7 ? 0xe8c040 : i % 2 ? 0x9aa694 : 0xaab6a2, 'lr'); }
}
function post(m: Masonry) {
  m.room = 0; m.glow = 0;
  m.cb(0, 0.03, 0, 0.42, 0.06, 0.34, 'metal', 0x6a7264); m.rod([0, 0.05, -0.02], [0, 0.82, -0.02], 0.05, 'metal', 0x8a9282, 8); m.rod([0.09, 0.05, -0.05], [0.09, 0.85, -0.05], 0.018, 'cable', 0x2a2a24, 5);
  m.cb(0, 1.08, 0, 0.44, 0.56, 0.2, 'paint', 0x6a9a62); m.cb(0, 1.375, 0, 0.47, 0.035, 0.23, 'metal', 0xc0c8b4); m.cb(0, 0.79, 0, 0.47, 0.035, 0.23, 'metal', 0xc0c8b4); m.cb(0, 0.86, 0.103, 0.4, 0.07, 0.012, 'hazard', 0xffffff);
  // the slot's arc with a stop at either end, the lamp in its cage on top
  for (let i = 0; i < 9; i++) { const a = 0.15 + (i / 8) * 1.9; m.cb(-Math.sin(a) * 0.17, 1.1 + Math.cos(a) * 0.17, 0.104, 0.03, 0.03, 0.012, i === 0 ? 'white' : 'metal', i === 0 ? 0x7aff7a : i === 8 ? 0xff7a50 : 0x3a4034); }
  m.rod([0, 1.1, 0.09], [0, 1.1, 0.16], 0.06, 'metal', 0xb8c0ae, 10);
  for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [0.06, 0.06], [-0.06, 0.06]]) m.rod([x, 1.39, z], [x * 0.7, 1.56, z * 0.7], 0.008, 'metal', 0xc8ccbc, 4); m.cb(0, 1.565, 0, 0.11, 0.015, 0.11, 'metal', 0xc8ccbc);
  m.glow = GLOW.prac; m.p = 1; m.cb(0, 1.47, 0, 0.075, 0.13, 0.075, 'white', 0xffffff); m.glow = 0;
}
function lever(m: Masonry) { m.room = 0; m.glow = 0; m.box(-0.026, 0.026, -0.05, 0.4, -0.012, 0.014, 'metal', 0xe0e4d4); m.rod([0, 0.36, 0], [0, 0.56, 0], 0.042, 'paint', 0xe04a2c, 8); m.rod([0, 0.555, 0], [0, 0.575, 0], 0.048, 'metal', 0xe8ecdc, 8); m.rod([0, 0, -0.02], [0, 0, 0.03], 0.05, 'metal', 0x9aa28e, 10); }

const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), EY = new THREE.Vector3(0, 1, 0), EZ = new THREE.Vector3(0, 0, 1);
/** a breaker post stands at the front, on the side of the scene that has the floor for it */
const postX = (cx: number, x0: number, x1: number, own?: number) => { const right = own !== undefined ? own > 0 : x1 - 0.35 >= cx + 1.7 || x1 - cx >= cx - x0, d = Math.abs(own ?? 2); return right ? Math.min(cx + d, x1 - 0.35) : Math.max(cx - d, x0 + 0.35); };
export const LEVER_OFF = 2.0, LEVER_ON = 0.12, DOOR_OPEN = 1.4;
interface DoorSt { id: string; x: number; y: number; z: number; a: number; to: number; w: number; wTo: number; sh: number; v: number; hand: boolean }
interface LevSt { id: string; x: number; y: number; z: number; a: number; to: number; hand: boolean }
export class Parts {
  readonly group = new THREE.Group(); private doors: DoorSt[] = []; private levs: LevSt[] = []; private shut: { w: Way; x: number; y: number; k: number; to: number }[] = [];
  private dm: THREE.InstancedMesh; private wm: THREE.InstancedMesh; private sm: THREE.InstancedMesh; private pm: THREE.InstancedMesh; private lm: THREE.InstancedMesh; private byD = new Map<string, DoorSt>(); private byL = new Map<string, LevSt>(); private all = true;
  constructor(private mat: THREE.Material, private power: Power) {
    for (const c of CELLS) { const r = roomOf(c.id); if (!r) continue; const f = FRAME[r.i];
      if (c.kind === 'quest') { const d: DoorSt = { id: c.id, x: f.back.x1, y: r.y0, z: r.zb - 0.05, a: 0, to: 0, w: 0, wTo: 0, sh: 0, v: 0, hand: false }; this.doors.push(d); this.byD.set(c.id, d); }
      else if (c.kind === 'upgrade') { const l: LevSt = { id: c.id, x: postX(f.cx, r.x0, r.x1, sceneFor(cell(r.id!)!).post), y: r.y0, z: r.zb + 3.05, a: LEVER_OFF, to: LEVER_OFF, hand: false }; this.levs.push(l); this.byL.set(c.id, l); } }
    for (const w of WAYS) if (w.kind === 'door') { const A = ROOMS[w.ra], B = ROOMS[w.rb], l = A.ox0 < B.ox0 ? A : B, r = l === A ? B : A; this.shut.push({ w, x: (l.x1 + r.x0) / 2, y: Math.max(A.y0, B.y0) + DOOR.h, k: 1, to: 1 }); }
    const mk = (f: (m: Masonry) => void, n: number) => { const m = new Masonry(); f(m); const q = new THREE.InstancedMesh(m.geometry(), this.mat, Math.max(1, n)); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(q); return q; };
    this.dm = mk(leaf, this.doors.length); this.wm = mk(wheel, this.doors.length); this.sm = mk(shutter, this.shut.length); this.pm = mk(post, this.levs.length); this.lm = mk(lever, this.levs.length);
    this.levs.forEach((l, i) => this.pm.setMatrixAt(i, M.makeTranslation(l.x, l.y, l.z)));
    this.sync(true);
  }
  sync(now = false) {
    for (const d of this.doors) { d.to = this.power.stateOf(d.id) === 'open' ? 1 : 0; d.hand = false; if (now) { d.a = d.to; d.w = d.wTo = d.to * 7; } }
    for (const l of this.levs) { l.to = this.power.stateOf(l.id) === 'open' ? LEVER_ON : LEVER_OFF; l.hand = false; if (now) l.a = l.to; }
    for (const s of this.shut) { s.to = isOpen(s.w.a) || isOpen(s.w.b) || this.power.stateOf(s.w.a) === 'open' || this.power.stateOf(s.w.b) === 'open' ? 0.1 : 1; if (now) s.k = s.to; }
    this.all = true;
  }
  lever(id: string, k: number | null) { const l = this.byL.get(id); if (!l) return; if (k === null) { l.hand = false; return; } l.hand = true; l.a = LEVER_OFF + (LEVER_ON - LEVER_OFF) * k; }
  wheel(id: string, a: number) { const d = this.byD.get(id); if (d) { d.w = d.wTo = a; } }
  /** let it stand open (it swings there with its own weight) */
  door(id: string, open: boolean) { const d = this.byD.get(id); if (d) { d.to = open ? 1 : 0; d.v = open ? 0.6 : 0; } }
  knock(id: string, k = 1) { const d = this.byD.get(id); if (d) d.sh = Math.max(d.sh, k); }
  /** the handle's top, or the wheel's hub, in the world */
  spot(id: string, out = new THREE.Vector3()): THREE.Vector3 | null { const c = cell(id), l = this.byL.get(id), d = this.byD.get(id); if (c?.kind === 'upgrade' && l) return out.set(l.x, l.y + 1.62, l.z); if (d) return out.set(d.x - 0.95, d.y + 1.18, d.z + 0.2); return null; }
  tick(dt: number, t: number) {
    dt = Math.min(dt, 0.05); let md = this.all, ml = this.all, ms = this.all;
    this.doors.forEach((d, i) => {
      const mv = Math.abs(d.a - d.to) > 0.0005 || Math.abs(d.v) > 0.001 || d.sh > 0.004 || Math.abs(d.wTo - d.w) > 0.001 || d.hand; if (!mv && !this.all) return; md = true;
      // a heavy leaf: it gathers speed and hits its stop
      if (d.to) { d.v += dt * 9; d.a += d.v * dt; if (d.a >= 1) { d.a = 1; d.v = d.v > 1.2 ? -d.v * 0.16 : 0; } } else { d.a += (0 - d.a) * (1 - Math.exp(-6 * dt)); d.v = 0; }
      d.sh *= Math.exp(-dt * 5.5); d.w += (d.wTo - d.w) * (1 - Math.exp(-7 * dt));
      const j = d.sh * 0.03; P.set(d.x + Math.sin(t * 67 + i) * j * 0.6, d.y, d.z + Math.sin(t * 53 + i * 2) * j - (d.a > 0 ? 0 : 0)); Q.setFromAxisAngle(EY, -d.a * DOOR_OPEN + Math.abs(Math.sin(t * 31)) * d.sh * 0.012 * (d.to ? 0 : 1)); M.compose(P, Q, S); this.dm.setMatrixAt(i, M);
      M2.makeTranslation(-LEAF.w / 2, 1.18, 0.12); M.multiply(M2); M2.makeRotationZ(d.w + Math.sin(t * 40) * d.sh * 0.12); M.multiply(M2); this.wm.setMatrixAt(i, M);
    });
    this.levs.forEach((l, i) => { if (!l.hand) { if (Math.abs(l.a - l.to) < 0.001 && !this.all) return; l.a += (l.to - l.a) * (1 - Math.exp(-9 * dt)); } ml = true; P.set(l.x, l.y + 1.1, l.z + 0.15); Q.setFromAxisAngle(EZ, l.a); M.compose(P, Q, S); this.lm.setMatrixAt(i, M); });
    this.shut.forEach((s, i) => { if (Math.abs(s.k - s.to) < 0.001 && !this.all) return; ms = true; s.k += (s.to - s.k) * (1 - Math.exp(-3.2 * dt)); P.set(s.x, s.y, (DOOR.z0 + DOOR.z1) / 2); M.compose(P, Q.identity(), S.set(1, s.k * DOOR.h, 1)); S.set(1, 1, 1); this.sm.setMatrixAt(i, M); });
    if (md) this.dm.instanceMatrix.needsUpdate = this.wm.instanceMatrix.needsUpdate = true; if (ml) this.lm.instanceMatrix.needsUpdate = true; if (ms) this.sm.instanceMatrix.needsUpdate = true; this.all = false;
  }
  dispose() { for (const m of [this.dm, this.wm, this.sm, this.pm, this.lm]) { m.geometry.dispose(); m.dispose(); } this.group.clear(); }
}
