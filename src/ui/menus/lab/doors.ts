// THE LAB'S DOOR WALL (round 29): the hub's two doors, in the control room's front wall (rooms/research.ts, its 'door'
// pose looks at them). Built in a frame whose +z comes out of the wall; title.ts mounts it turned round on the wall.
//   the airlock   the Institute-green plate in its chevron surround, hydraulic rams, a brass wheel, a caged beacon;
//                 a press spins the wheel and the door rises on the cold light outside: the run starts
//   the sealed    the next room, closed: a bulkhead boarded across and taped, its lamp dead red. reveal() is the
//                 opening: the boards come off one by one and fall, the wheel turns, the lamp goes green, the door
//                 rises on the new room's lights stuttering on, Dr. Calder's line, and the door comes down again
//                 (sealed now only by its lamp, on the room after it)
// No words in the scene.
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import type { Hot } from '../monitor/stage';
import { FacetBuilder, at, cbox, prism, tube, bolt, slab, uiSound, gameSound } from '../monitor/props';

const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
interface Board { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; free: boolean; rest: boolean }
interface Tween { t: number; dur: number; f: (k: number) => void; res: () => void }
type Key = Parameters<FacetBuilder['add']>[0];
type Opts = Parameters<FacetBuilder['add']>[4];
/** a frame round an opening w by h at x (sides t wide, the head th tall), d deep at z (the wall is open behind it) */
function frame(b: FacetBuilder, key: Key, x: number, w: number, h: number, t: number, th: number, d: number, z: number, color: number, o?: Opts) {
  for (const s of [-1, 1]) b.add(key, cbox(t, h + th, d, 0.006), color, at(x + s * (w / 2 + t / 2), (h + th) / 2, z), o);
  b.add(key, cbox(w + 2 * t, th, d, 0.006), color, at(x, h + th / 2, z), o);
}

export class LabDoors {
  readonly group = new THREE.Group();
  readonly hots: Hot[] = [];
  onExit?: () => void;
  onSealed?: () => void;
  private exitDoor = new THREE.Group(); private exitWheel = new THREE.Group();
  private exitLamp = new THREE.MeshBasicMaterial({ color: 0x40ff70, toneMapped: false });
  private outside: THREE.PointLight;
  private sky: THREE.MeshBasicMaterial;
  private door = new THREE.Group(); private wheel = new THREE.Group();
  private lamp = new THREE.MeshBasicMaterial({ color: 0x3a0806, toneMapped: false });
  private glow: THREE.PointLight; private glow2: THREE.PointLight;
  private room: THREE.MeshBasicMaterial;
  private boards: Board[] = [];
  private tweens: Tween[] = [];
  private t = 0;
  private lastMs = 0;
  busy = 0;
  /** is there a room still sealed behind it (otherwise the bulkhead stands open, its lamp green) */
  private sealed = true;
  static readonly EXIT_H = 2.15; static readonly SEAL_H = 2.05;

  constructor(private mats: FMats, exitX: number, sealX: number, boarded: boolean) {
    this.outside = new THREE.PointLight(0xdfeeff, 0, 6, 1.6);
    this.glow = new THREE.PointLight(0xffe2b0, 0, 6, 1.4);
    this.glow2 = new THREE.PointLight(0xffeccc, 0, 4, 1.5);
    this.sky = new THREE.MeshBasicMaterial({ color: 0xcfe2ff, toneMapped: false });
    this.room = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    this.group.add(this.airlock(exitX), this.bulkhead(sealX, boarded));
    this.outside.position.set(exitX, 2.0, -1.0);
    this.glow.position.set(sealX, 2.0, -1.0);
    this.glow2.position.set(sealX, 2.0, -2.6);
    this.group.add(this.outside, this.glow, this.glow2);
    // a work lamp over each door, so the wall reads from across the room
    for (const [x, c, k] of [[exitX, 0xeaf2ff, 2.2], [sealX, 0xffe2b8, 2.0]] as [number, number, number][]) {
      const L = new THREE.PointLight(c, k, 3.4, 1.7);
      L.position.set(x, 2.75, 0.9);
      this.group.add(L);
    }
  }

  // ---------------------------------------------------------------- the airlock
  private airlock(x: number) {
    const g = new THREE.Group(), b = new FacetBuilder();
    const dw = 1.5, dh = LabDoors.EXIT_H;
    frame(b, 'hazard', x, dw, dh, 0.22, 0.24, 0.12, 0.06, 0xffffff, { rep: 0.3 });
    b.add('metal', cbox(dw + 0.5, 0.06, 0.4, 0.01), 0x5a5e5a, at(x, 0.03, 0.22));
    for (const s of [-1, 1]) {
      b.add('chrome', prism(0.035, 1.2, 8), 0xc8ccc8, at(x + s * (dw / 2 + 0.34), 1.4, 0.16));
      b.add('paint', prism(0.06, 0.7, 8), 0x3a4a30, at(x + s * (dw / 2 + 0.34), 0.6, 0.16));
      b.add('metal', cbox(0.16, 0.08, 0.14, 0.01), 0x3a3e3a, at(x + s * (dw / 2 + 0.34), 2.02, 0.12));
    }
    // the beacon over the door and its cage, the conduit feeding it
    b.add('metal', cbox(0.3, 0.06, 0.2, 0.01), 0x2a2c2a, at(x, dh + 0.36, 0.12));
    for (let i = 0; i < 6; i++) b.add('metal', prism(0.006, 0.22, 4), 0x2a2c2a, at(x + Math.cos(i) * 0.09, dh + 0.5, 0.16 + Math.sin(i) * 0.06));
    b.add('metal', tube([[x + 0.15, dh + 0.36, 0.06], [x + 0.9, dh + 0.36, 0.06], [x + 0.9, 3.05, 0.06]], 0.022, 6, 6, false), 0x6a6e66);
    // chevrons on the floor in front
    b.add('hazard', cbox(dw + 0.3, 0.006, 0.22, 0.001), 0xffffff, at(x, 0.004, 0.72), { rep: 0.22 });
    g.add(b.build(this.mats));
    const db = new FacetBuilder();
    db.add('paint', cbox(dw - 0.04, dh - 0.02, 0.1, 0.01), 0x4e6a3a, at(0, 0, 0), { rep: 0.4 });
    for (const y of [-0.7, 0.05, 0.8]) db.add('metal', cbox(dw - 0.1, 0.07, 0.03, 0.006), 0x3a4a30, at(0, y, 0.06));
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) db.add('chrome', bolt(0.018, 0.016), 0xc0c4b8, at(sx * (dw / 2 - 0.1), -0.95 + i * 0.24, 0.06, Math.PI / 2));
    db.add('rubber', cbox(0.5, 0.14, 0.04, 0.01), 0x0a0c0e, at(0, 0.62, 0.05));
    db.add('glass', cbox(0.44, 0.09, 0.02, 0.006), 0x9ac8e8, at(0, 0.62, 0.07));
    db.add('hazard', cbox(dw - 0.1, 0.16, 0.012, 0.001), 0xffffff, at(0, -0.96, 0.056), { rep: 0.25 });
    this.exitDoor.add(db.build(this.mats));
    const wb = new FacetBuilder();
    wb.add('brass', tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2) * 0.26, Math.sin(i / 12 * Math.PI * 2) * 0.26, 0] as [number, number, number]), 0.025, 24, 6, false), 0xc8a050);
    for (let i = 0; i < 3; i++) wb.add('brass', cbox(0.5, 0.035, 0.03, 0.006), 0xb89048, at(0, 0, 0, 0, 0, i * Math.PI / 3));
    wb.add('brass', prism(0.06, 0.08, 10), 0xd8b060, at(0, 0, 0.02, Math.PI / 2));
    this.exitWheel.add(wb.build(this.mats));
    this.exitWheel.position.set(0, -0.12, 0.1);
    this.exitDoor.add(this.exitWheel);
    this.exitDoor.position.set(x, dh / 2, 0.16);
    g.add(this.exitDoor);
    const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), this.exitLamp);
    lampG.position.set(x, dh + 0.48, 0.16); lampG.userData.noGlow = true;
    g.add(lampG);
    // behind it, through the wall: the airlock chamber and its outer door, the cold daylight in its port
    g.add(this.chamber(x, dw, dh));
    this.hots.push({ key: 'exit', objs: [this.exitDoor], label: 'Go out', press: () => this.onExit?.(), hover: (on) => { if (on) uiSound('tick', 0.3); } });
    return g;
  }

  /** the airlock chamber behind the inner door (local z < 0 is beyond the lab's front wall) */
  private chamber(x: number, dw: number, dh: number) {
    const b = new FacetBuilder(), cw = dw + 0.24, ch = dh + 0.3, z0 = -0.2, z1 = -2.1, L = x - cw / 2, R = x + cw / 2;
    slab(b, 'metal', L - 0.06, R + 0.06, -0.06, 0, 0.0, z1 - 0.06, 0x5a5e58, 0.004, 0.5);
    for (const [a, c] of [[L - 0.06, L], [R, R + 0.06]]) {
      slab(b, 'metal', a, c, 0, ch, z0, z1, 0x7c827a, 0.004, 0.5);
      slab(b, 'hazard', a === L - 0.06 ? L : R - 0.012, a === L - 0.06 ? L + 0.012 : R, 0, 0.2, z0, z1, 0xffffff, 0.001, 0.25);
    }
    slab(b, 'metal', L - 0.06, R + 0.06, ch, ch + 0.06, z0, z1, 0x4a4e4a, 0.004, 0.5);
    // ribs round it, the grating underfoot
    for (const z of [-0.75, -1.45]) {
      slab(b, 'metal', L, L + 0.05, 0, ch, z - 0.04, z + 0.04, 0x5a5e58);
      slab(b, 'metal', R - 0.05, R, 0, ch, z - 0.04, z + 0.04, 0x5a5e58);
      slab(b, 'metal', L, R, ch - 0.05, ch, z - 0.04, z + 0.04, 0x5a5e58);
    }
    for (let i = 0; i < 9; i++) slab(b, 'rust', L + 0.08, R - 0.08, 0, 0.01, -0.3 - i * 0.2, -0.33 - i * 0.2, 0x6a6458, 0.002);
    // the outer door: bolted, its rails, its port onto the day
    slab(b, 'paint', L, R, 0, ch, z1, z1 - 0.06, 0x4e6a3a, 0.006, 0.4);
    for (const y of [0.5, 1.1, 1.95]) b.add('metal', cbox(cw - 0.16, 0.07, 0.03, 0.006), 0x3a4a30, at(x, y, z1 + 0.015));
    for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) b.add('chrome', bolt(0.016, 0.014), 0xc0c4b8, at(x + sx * (cw / 2 - 0.1), 0.25 + i * 0.27, z1 + 0.01, Math.PI / 2));
    b.add('rubber', cbox(0.6, 0.4, 0.03, 0.01), 0x0a0c0e, at(x, 1.55, z1 + 0.012));
    b.add('metal', cbox(0.5, 0.06, 0.18, 0.01), 0x2a2c2a, at(x, ch - 0.03, -1.1));
    b.add('copper', tube([[L + 0.1, ch - 0.1, z0], [L + 0.1, ch - 0.1, z1 + 0.05]], 0.03, 6, 6, false), 0x9a6a3a);
    const g = new THREE.Group();
    g.add(b.build(this.mats));
    const port = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32), this.sky);
    port.position.set(x, 1.55, z1 + 0.03); port.userData.noGlow = true;
    const tubeM = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.07), this.sky);
    tubeM.position.set(x, ch - 0.07, -1.1); tubeM.userData.noGlow = true;
    g.add(port, tubeM);
    return g;
  }
  /** the corridor behind the sealed bulkhead: tiled like the lab, two tubes, the next room's door at its end */
  private corridor(x: number, dw: number) {
    const b = new FacetBuilder(), cw = dw + 0.6, ch = 2.45, z0 = -0.2, z1 = -3.4, L = x - cw / 2, R = x + cw / 2;
    slab(b, 'floor', L - 0.08, R + 0.08, -0.1, 0, 0.0, z1 - 0.1, 0x9aa49c, 0.004, 0.6);
    for (const [a, c] of [[L - 0.08, L], [R, R + 0.08]]) {
      slab(b, 'tile', a, c, 0, 1.2, z0, z1, 0xd8e2dc);
      slab(b, 'concrete', a, c, 1.2, ch, z0, z1, 0xa8aaa4);
    }
    for (const [a, c] of [[L, L + 0.03], [R - 0.03, R]]) { slab(b, 'tile', a, c, 1.18, 1.24, z0, z1, 0x3a7a62, 0.01); slab(b, 'tile', a, c, 0, 0.12, z0, z1, 0x2e5a4a, 0.008); }
    slab(b, 'concrete', L - 0.08, R + 0.08, ch, ch + 0.1, z0, z1, 0x5a5c58);
    // the far end: the next room's door, shut, its port lit
    slab(b, 'concrete', L, R, 0, ch, z1, z1 - 0.1, 0xa8aaa4, 0.004, 0.6);
    b.add('metal', cbox(0.98, 2.1, 0.05, 0.01), 0x3a3e3a, at(x, 1.05, z1 + 0.025));
    b.add('paint', cbox(0.86, 2.0, 0.05, 0.01), 0x4a5a52, at(x, 1.0, z1 + 0.05), { rep: 0.4 });
    b.add('metal', cbox(0.3, 0.36, 0.02, 0.005), 0x22282a, at(x, 1.5, z1 + 0.08));
    b.add('brass', cbox(0.12, 0.03, 0.05, 0.008), 0xc8a050, at(x + 0.3, 1.0, z1 + 0.09));
    b.add('hazard', cbox(cw - 0.1, 0.006, 0.2, 0.001), 0xffffff, at(x, 0.004, z1 + 0.35), { rep: 0.22 });
    // its services: a pipe along the ceiling, the fittings for the tubes, crates waiting by the wall
    b.add('paint', tube([[L + 0.12, ch - 0.12, z0], [L + 0.12, ch - 0.12, z1 + 0.05]], 0.035, 8, 6, false), 0x3a6a5a);
    for (const z of [-1.0, -2.4]) b.add('metal', cbox(0.2, 0.05, 1.0, 0.01), 0x6a6e66, at(x, ch - 0.025, z));
    b.add('wood', cbox(0.46, 0.4, 0.46, 0.02), 0x9a7a4a, at(R - 0.3, 0.2, -2.55), { grain: 'x' });
    b.add('wood', cbox(0.38, 0.32, 0.38, 0.02), 0x8a6a3e, at(R - 0.31, 0.56, -2.58), { grain: 'x' });
    const g = new THREE.Group();
    g.add(b.build(this.mats));
    for (const z of [-1.0, -2.4]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.9), this.room); t.position.set(x, ch - 0.065, z); t.userData.noGlow = true; g.add(t); }
    const port = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), this.room);
    port.position.set(x, 1.5, z1 + 0.095); port.userData.noGlow = true;
    g.add(port);
    return g;
  }

  // ---------------------------------------------------------------- the sealed bulkhead
  private bulkhead(x: number, boarded: boolean) {
    const g = new THREE.Group(), b = new FacetBuilder();
    const dw = 0.9, dh = LabDoors.SEAL_H;
    frame(b, 'concrete', x, dw, dh, 0.15, 0.4, 0.1, 0.05, 0x9a9c94, { rep: 0.6 });
    frame(b, 'hazard', x, dw, dh, 0.14, 0.16, 0.05, 0.11, 0xffffff, { rep: 0.3 });
    b.add('metal', cbox(0.24, 0.05, 0.16, 0.01), 0x2a2c2a, at(x, dh + 0.3, 0.18));
    for (let k = 0; k < 3; k++) b.add('rust', cbox(0.06 + (k % 2) * 0.04, 0.3 + k * 0.08, 0.004, 0.002), 0x6a5a40, at(x - 0.4 + k * 0.4, dh + 0.18 - k * 0.04, 0.103));
    g.add(b.build(this.mats));
    // what is behind, through the wall: the corridor to the next room, dark until it opens, then its lights
    g.add(this.corridor(x, dw));
    const db = new FacetBuilder();
    db.add('metal', cbox(dw - 0.06, dh - 0.04, 0.08, 0.01), 0x6a6e66, at(0, 0, 0), { rep: 0.4 });
    for (const y of [-0.6, 0.0, 0.6]) db.add('rust', cbox(dw - 0.14, 0.06, 0.025, 0.006), 0x7a5a3a, at(0, y, 0.05));
    for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) db.add('chrome', bolt(0.016, 0.014), 0xa8aca0, at(sx * (dw / 2 - 0.09), -0.9 + k * 0.3, 0.05, Math.PI / 2));
    this.door.add(db.build(this.mats));
    const wb = new FacetBuilder();
    wb.add('rust', tube(Array.from({ length: 13 }, (_, k) => [Math.cos(k / 12 * Math.PI * 2) * 0.22, Math.sin(k / 12 * Math.PI * 2) * 0.22, 0] as [number, number, number]), 0.022, 24, 6, false), 0x8a5a36);
    for (let k = 0; k < 2; k++) wb.add('rust', cbox(0.42, 0.03, 0.03, 0.006), 0x7a4a2a, at(0, 0, 0, 0, 0, k * Math.PI / 2));
    this.wheel.add(wb.build(this.mats));
    this.wheel.position.set(0, 0.05, 0.08);
    this.door.add(this.wheel);
    this.door.position.set(x, dh / 2, 0.19);
    g.add(this.door);
    const lm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), this.lamp);
    lm.position.set(x, dh + 0.3, 0.3); lm.userData.noGlow = true;
    g.add(lm);
    if (boarded) {
      for (let k = 0; k < 4; k++) {
        const bb = new FacetBuilder();
        bb.add('wood', cbox(dw + 0.36, 0.16, 0.05, 0.01), [0x9a7a4a, 0x8a6a3e, 0xa88a5a, 0x93734a][k], at(0, 0, 0), { grain: 'x' });
        for (const sx of [-1, 1]) bb.add('chrome', prism(0.01, 0.03, 5), 0x6a6a64, at(sx * (dw / 2 + 0.08), 0, 0.03, Math.PI / 2));
        const o = bb.build(this.mats);
        o.position.set(x, 0.35 + k * 0.5, 0.27 + k * 0.012);
        o.rotation.z = [0.12, -0.16, 0.08, -0.1][k];
        g.add(o);
        this.boards.push({ o, v: new THREE.Vector3(), w: new THREE.Vector3(), free: false, rest: false });
      }
      const tb = new FacetBuilder();
      tb.add('hazard', cbox(dw + 0.5, 0.1, 0.01, 0.001), 0xffffff, at(x, 1.05, 0.33, 0, 0, 0.7), { rep: 0.25 });
      tb.add('hazard', cbox(dw + 0.5, 0.1, 0.01, 0.001), 0xffffff, at(x, 1.05, 0.335, 0, 0, -0.7), { rep: 0.25 });
      const tape = tb.build(this.mats);
      g.add(tape);
      this.boards.push({ o: tape, v: new THREE.Vector3(), w: new THREE.Vector3(), free: false, rest: false });
    }
    this.hots.push({ key: 'sealed', objs: [this.door, ...this.boards.map((q) => q.o)], label: 'Sealed', press: () => this.onSealed?.(), hover: (on) => { if (on) uiSound('tick', 0.3); } });
    return g;
  }
  /** the corridor's lights, 0 (dark) to 1 (on): its tubes, its port and the light they throw */
  private lit(f: number) { this.room.color.setRGB(1.05 * f, 0.92 * f, 0.7 * f); this.glow.intensity = 8 * f; this.glow2.intensity = 5 * f; }
  /** nothing left to open: the bulkhead stands open on a lit corridor */
  setSealed(on: boolean) {
    this.sealed = on;
    if (!on) { this.door.position.y = LabDoors.SEAL_H / 2 + 2.0; this.lit(1); this.lamp.color.setRGB(0.3, 2.3, 0.6); }
  }

  // ---------------------------------------------------------------- motion
  update(dt: number) {
    this.t += dt;
    const t = this.t;
    this.exitLamp.color.setRGB(0.25 + 0.35 * (Math.sin(t * 2.4) * 0.5 + 0.5), 2.2, 0.6);
    if (this.sealed && !this.busy) { const on = Math.sin(t * 1.3) > 0.85 ? 2.4 : 0.6; this.lamp.color.setRGB(on, on * 0.1, on * 0.05); }
    for (const q of this.boards) {
      if (!q.free || q.rest) continue;
      q.v.y -= 9.8 * dt;
      q.o.position.addScaledVector(q.v, dt);
      q.o.rotation.x += q.w.x * dt; q.o.rotation.y += q.w.y * dt; q.o.rotation.z += q.w.z * dt;
      if (q.o.position.y < 0.04) { q.o.position.y = 0.04; if (Math.abs(q.v.y) > 1.2) { gameSound('wood_creak', 0.35); q.v.y *= -0.25; q.v.x *= 0.5; q.v.z *= 0.4; q.w.multiplyScalar(0.3); } else { q.rest = true; q.o.rotation.x = Math.PI / 2 * Math.sign(q.o.rotation.x || 1); } }
    }
    // (the tweens run on the wall clock: a slow frame rate must not drag the cinematic out)
    const now = performance.now(), rms = Math.min(250, now - (this.lastMs || now));
    this.lastMs = now;
    for (const tw of [...this.tweens]) {
      tw.t += rms;
      const k = Math.min(1, tw.t / tw.dur);
      tw.f(k);
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.res(); }
    }
  }
  private tween(ms: number, f: (k: number) => void) { return new Promise<void>((res) => this.tweens.push({ t: 0, dur: ms, f, res })); }
  private wait(ms: number) { return new Promise<void>((r) => setTimeout(r, ms)); }

  /** the wheel spins, the lamp holds green, the door rises on the light outside */
  async openExit() {
    this.busy++;
    try {
      uiSound('servo', 0.6); uiSound('ratchet', 0.5);
      await this.tween(700, (k) => { this.exitWheel.rotation.z = -ease(k) * Math.PI * 2.5; });
      uiSound('hiss', 0.8); uiSound('clamp', 0.7);
      const y0 = LabDoors.EXIT_H / 2;
      await this.tween(1100, (k) => { const e = ease(k); this.exitDoor.position.y = y0 + e * 2.1; this.outside.intensity = 9 * e; });
    } finally { this.busy--; }
  }
  /** the way in: the airlock stands open on the camera coming through, then comes down behind it */
  async admit(holdMs = 2200) {
    this.busy++;
    try {
      const y0 = LabDoors.EXIT_H / 2;
      this.exitDoor.position.y = y0 + 2.1; this.outside.intensity = 9;
      await this.wait(holdMs);
      uiSound('hiss', 0.6);
      await this.tween(1100, (k) => { const e = ease(k); this.exitDoor.position.y = y0 + (1 - e) * 2.1; this.outside.intensity = 9 * (1 - e); });
      uiSound('clamp', 0.8); gameSound('metal_clank', 0.5);
    } finally { this.busy--; }
  }
  closeExit() { this.exitDoor.position.y = LabDoors.EXIT_H / 2; this.exitWheel.rotation.z = 0; this.outside.intensity = 0; }

  /** a room opens: the boards, the wheel, the door, its lights; her line; the door comes down on the next one */
  async reveal(line: string, say: (l: string) => void, more: boolean) {
    this.busy++;
    try {
      await this.wait(this.boards.some((q) => !q.free) ? 900 : 300);
      for (const q of this.boards) {
        if (q.free) continue;
        uiSound('creak', 0.6);
        await this.tween(220, (e) => { q.o.position.z += 0.004 * (1 - e); q.o.rotation.z += 0.01; });
        q.free = true;
        q.v.set((Math.random() - 0.5) * 1.4, 1.0 + Math.random() * 0.8, 1.4 + Math.random() * 0.8);
        q.w.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 7);
        await this.wait(240);
      }
      await this.wait(350);
      uiSound('servo', 0.6); uiSound('ratchet', 0.5);
      await this.tween(800, (e) => { this.wheel.rotation.z = -ease(e) * Math.PI * 2; this.lamp.color.setRGB(e < 0.5 ? 2.4 : 0.3, e < 0.5 ? 0.25 : 2.3, e < 0.5 ? 0.1 : 0.6); });
      uiSound('hiss', 0.7); uiSound('clamp', 0.7);
      const y0 = LabDoors.SEAL_H / 2;
      await this.tween(900, (e) => { this.door.position.y = y0 + ease(e) * 2.0; });
      // the room's lights stutter on behind it
      uiSound('breaker', 0.8);
      gameSound('fluoro_tick', 0.7);
      const flick = [0, 1, 0, 0, 0.6, 0, 1, 0.3, 1, 1];
      for (let i = 0; i < flick.length; i++) {
        const f = flick[i];
        this.lit(f);
        if (f > 0.5 && i % 2 === 0) gameSound('flicker_buzz', 0.4);
        await this.wait(90 + (i % 3) * 50);
      }
      uiSound('hum', 0.5);
      say(line);
      await this.wait(1900);
      if (more) {
        // down again: the next room waits behind it
        uiSound('hiss', 0.5);
        await this.tween(1000, (e) => { const q = ease(e); this.door.position.y = y0 + (1 - q) * 2.0; this.lit(1 - q); });
        uiSound('clamp', 0.8); gameSound('metal_clank', 0.5);
        this.wheel.rotation.z = 0;
      } else this.setSealed(false);
    } finally { this.busy--; }
  }
}
