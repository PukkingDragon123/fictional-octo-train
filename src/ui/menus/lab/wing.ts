// THE WING (round 28): the lab hub as the facility itself, a section through the Meridian Institute's wing: a row of
// rooms side by side along one corridor, cut open like an architect's model (the back walls standing, the fronts cut
// low), on a concrete foundation, each room a full-scale diorama (../front/dioramas.ts) dressed for what it is. The
// camera walks the corridor (drag, wheel, arrows); a press on a room walks into it (title.ts opens its screen).
//   left end    THE EXIT: an airlock vestibule, the big green door with its hazard frame, wheel and beacon; a press
//               spins the wheel, the door rises on the cold light outside, and the run starts
//   the rooms   unit room 4 and the small lab from the first day; the rest in the order they opened
//   right end   THE SEALED BAY: the next room's front, closed: a bulkhead door boarded across, taped, dark; the
//               corridor ends at a boarded doorway. Nothing of the room behind exists until it opens.
// reveal(k) is the opening: the camera goes to the bay, the boards come off one by one and fall, the wheel turns, the
// lamp goes green, the door rises, the lights inside stutter on, and the bay's shell sinks away round the new room.
// No words in the scene.
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import type { Hot, StageRoom, Grade } from '../monitor/stage';
import { FacetBuilder, at, cbox, prism, lathe, tube, bolt, uiSound, gameSound } from '../monitor/props';
import { Puffs } from '../scene/fx';
import { buildRoom, HALF, WALL_H, WT, type Diorama } from '../front/dioramas';
import { installFurnitureModels } from '../front/build/models';
import { facDef, openRooms, pendingReveal, nextSealed, type FacKey } from '../../../game/labUnlocks';

/** a room's pitch along the corridor (each room keeps its own walls), the corridor's depth, the exit vestibule's width */
export const SP = (HALF + WT) * 2, CW = 2.3, EW = 2.9;
const CZ0 = HALF + WT, CZ1 = CZ0 + CW;
const XE1 = -(HALF + WT), XE0 = XE1 - EW, XE = (XE0 + XE1) / 2;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
/** the camera's direction from what it looks at: up and toward the corridor, a little from the right */
const DIR = new THREE.Vector3(0.16, 0.6, 1).normalize();

interface Slot { k: FacKey; x: number; g: THREE.Group; d: Diorama; light: THREE.PointLight; base: number; lit: number; hover: number; hot: Hot }
interface Board { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; free: boolean; rest: boolean }
interface Tween { t: number; dur: number; f: (k: number) => void; res: () => void }

export class Wing implements StageRoom {
  id = 'wing';
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 120);
  hots: Hot[] = [];
  deco = new THREE.Group();
  grade: Grade = { exposure: 1.22, lift: [0.8, 0.92, 1.08], gain: [1.08, 1.0, 0.9], vig: 0.45, sat: 1.08, contrast: 1.16, haze: 0.18, hazeColor: 0x2a3440, ao: 0.7, aoRad: 0.35, scatter: 0.18, bounce: 0.3 };
  /** a room pressed (or its key), the exit door, the sealed door */
  onRoom?: (k: FacKey) => void;
  onExit?: () => void;
  onSealed?: () => void;
  readonly floor = { minX: XE0, maxX: 10, minZ: -HALF, maxZ: CZ1 - 0.2, y: 0 };
  readonly surfaces: { minX: number; maxX: number; minZ: number; maxZ: number; y: number }[] = [];
  guideSpot = { pos: new THREE.Vector3(SP - 0.6, 0, 1.25), look: new THREE.Vector3(SP, 1.0, -0.4) };

  private mats: FMats;
  private slots: Slot[] = [];
  private base = new THREE.Group();
  private bay: THREE.Group | null = null;
  private bayParts: { door: THREE.Object3D; wheel: THREE.Object3D; lamp: THREE.MeshBasicMaterial; boards: Board[]; shell: THREE.Object3D[]; roof: THREE.Object3D; glow: THREE.PointLight } | null = null;
  private exitDoor = new THREE.Group(); private exitWheel = new THREE.Group();
  private exitLamp = new THREE.MeshBasicMaterial({ color: 0x40ff70, toneMapped: false });
  private outside = new THREE.PointLight(0xdfeeff, 0, 9, 1.6);
  private vestLight = new THREE.PointLight(0xe8f0ff, 9, 7, 1.7);
  private hemi = new THREE.HemisphereLight(0xdce6f0, 0x4a3c2c, 1.25);
  private sun = new THREE.DirectionalLight(0xfff2de, 2.2);
  private puffs = new Puffs(60);
  private tweens: Tween[] = [];
  private camP = new THREE.Vector3(); private camL = new THREE.Vector3();
  private aimX = 2; private vw = 15; private focusK: FacKey | 'exit' | 'sealed' | null = null;
  private aspect = 16 / 9; private portrait = false;
  /** the hub's console stands over the left third (landscape): the picture is framed off-centre to the right of it */
  private frX = 0.28;
  private snapped = false;
  private busyN = 0;
  private t = 0;

  constructor(mats: FMats) {
    this.mats = mats;
    installFurnitureModels();
    const S = this.scene;
    S.background = new THREE.Color(0x0d1014);
    this.sun.position.set(6, 14, 12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 1024);
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    S.add(this.hemi, this.sun, this.sun.target, this.base, this.puffs.mesh, this.deco, this.outside, this.vestLight);
    this.deco.name = 'deco';
    this.vestLight.position.set(XE, WALL_H - 0.4, 0.4);
    this.outside.position.set(XE, 1.4, -HALF - 1.0);
    S.add(this.vestibule());
    const pend = new Set(pendingReveal());
    for (const k of openRooms()) if (!pend.has(k)) this.addSlot(k);
    this.layout();
    // the overview opens on the left end: the door, the unit room, the lab
    this.aimX = this.clampX(-1e3);
  }

  // ================================================================== layout
  /** the open rooms in the hall, left to right */
  rooms(): FacKey[] { return this.slots.map((s) => s.k); }
  has(k: FacKey) { return this.slots.some((s) => s.k === k); }
  get busy() { return this.busyN > 0; }
  private xOf(k: FacKey | 'exit' | 'sealed'): number {
    if (k === 'exit') return XE;
    if (k === 'sealed') return this.slots.length * SP;
    return this.slots.find((s) => s.k === k)?.x ?? 0;
  }
  /** where a room's floating key hangs (world) */
  anchor(k: FacKey | 'exit'): THREE.Vector3 { return new THREE.Vector3(this.xOf(k), WALL_H + 0.55, k === 'exit' ? -0.6 : -0.2); }
  private addSlot(k: FacKey, hidden = false): Slot {
    const def = facDef(k), i = this.slots.length, x = i * SP;
    const furn = (def.furniture ?? []).map(([kind, fx, fz, rot], n) => ({ uid: k + n, kind, x: fx, z: fz, rot }));
    const d = buildRoom(def.room, 3, false, this.mats, i + 3, furn, { built: true });
    const g = d.group;
    g.position.set(x, 0, 0);
    g.visible = !hidden;
    this.scene.add(g);
    const light = new THREE.PointLight(d.color, 0, 7.5, 1.5);
    light.position.copy(d.light).add(new THREE.Vector3(x, 0, 0.6));
    this.scene.add(light);
    const s: Slot = { k, x, g, d, light, base: 10, lit: hidden ? 0 : 1, hover: 0, hot: null as unknown as Hot };
    s.hot = { key: 'fac:' + k, objs: [g], glow: [], label: def.name, press: () => this.onRoom?.(k), hover: (on) => { s.hover = on ? 1 : 0; if (on) uiSound('tick', 0.3); } };
    if (!hidden) this.hots.push(s.hot);
    this.slots.push(s);
    return s;
  }
  /** the corridor, the foundation, the mass behind, the sealed bay at the end */
  private layout() {
    this.base.clear();
    const n = this.slots.length, xR = n * SP + HALF + WT + (this.more() ? 0 : -SP);
    const x0 = XE0 - 0.25, x1 = xR + 0.25;
    const b = new FacetBuilder();
    const L = x1 - x0, cx = (x0 + x1) / 2;
    // the foundation (the section's cut face toward the camera) and the earth behind the back walls
    b.add('concrete', cbox(L, 1.5, CZ1 + HALF + WT + 1.2, 0.02), 0x5a5e5a, at(cx, -0.87, (CZ1 - HALF - WT - 1.2) / 2), { rep: 0.8 });
    b.add('rubber', cbox(L + 0.02, 0.03, 0.03, 0.004), 0x14100c, at(cx, -0.12, CZ1 + 0.01));
    b.add('concrete', cbox(L, WALL_H + 1.6, 1.0, 0.02), 0x4a4c48, at(cx, (WALL_H + 1.6) / 2 - 1.6, -HALF - WT - 0.5), { rep: 0.8 });
    b.add('rubber', cbox(L, 0.03, 1.02, 0.004), 0x14100c, at(cx, WALL_H + 0.015, -HALF - WT - 0.5));
    // the corridor: tiles, a hazard line along the rooms' fronts, a kerb, drains, a cable tray on the rooms' sills
    b.add('tile', cbox(L, 0.12, CW, 0.01), 0xc8ccc2, at(cx, -0.06, (CZ0 + CZ1) / 2), { rep: 0.5 });
    b.add('hazard', cbox(L, 0.006, 0.1, 0.001), 0xffffff, at(cx, 0.003, CZ0 + 0.16), { rep: 0.25 });
    b.add('paint', cbox(L, 0.08, 0.14, 0.01), 0x6a7068, at(cx, 0.04, CZ1 - 0.07));
    for (let x = x0 + 1.6; x < x1 - 0.6; x += SP) {
      b.add('metal', cbox(0.42, 0.012, 0.42, 0.002), 0x3a3e3c, at(x, 0.004, CZ0 + 1.15));
      for (let k = 0; k < 5; k++) b.add('rubber', cbox(0.36, 0.014, 0.02, 0.002), 0x14161a, at(x, 0.006, CZ0 + 0.99 + k * 0.08));
    }
    b.add('metal', cbox(L - 0.4, 0.05, 0.16, 0.006), 0x8a8e86, at(cx, 0.44, CZ0 - 0.02));
    for (const [c, dz] of [[0x1a1a1a, -0.05], [0x2a4a8a, 0], [0xc8a028, 0.05]] as [number, number][]) b.add('rubber', cbox(L - 0.5, 0.025, 0.025, 0.006), c, at(cx, 0.48, CZ0 - 0.02 + dz));
    // bulkhead lamps on the rooms' sills, caged, throwing light down the corridor
    for (let x = XE0 + 1.0; x < x1 - 0.6; x += SP / 2) {
      b.add('metal', cbox(0.2, 0.12, 0.08, 0.02), 0x3a4a34, at(x, 0.3, CZ0 + 0.06));
      b.add('lamp', cbox(0.14, 0.07, 0.03, 0.01), 0xfff0c8, at(x, 0.3, CZ0 + 0.11));
      for (let k = 0; k < 3; k++) b.add('metal', cbox(0.16, 0.008, 0.008, 0.002), 0x2a2c2a, at(x, 0.27 + k * 0.03, CZ0 + 0.13));
    }
    // the corridor's far end: a wall across it with a boarded doorway into the dark
    const ex = xR;
    b.add('concrete', cbox(0.24, WALL_H, CW + 0.1, 0.02), 0x8a8c84, at(ex + 0.12, WALL_H / 2, (CZ0 + CZ1) / 2), { rep: 0.6 });
    b.add('rubber', cbox(0.02, 2.05, 1.05, 0.004), 0x050506, at(ex - 0.005, 1.03, (CZ0 + CZ1) / 2));
    for (let i = 0; i < 4; i++) b.add('wood', cbox(0.05, 0.13, 1.35, 0.01), [0x9a7a4a, 0x8a6a3e, 0xa88a5a][i % 3], at(ex - 0.04, 0.45 + i * 0.46, (CZ0 + CZ1) / 2, (i % 2 ? 0.14 : -0.1), 0, 0), { grain: 'z' });
    b.add('hazard', cbox(0.01, 0.12, 1.6, 0.001), 0xffffff, at(ex - 0.08, 1.2, (CZ0 + CZ1) / 2, 0.62, 0, 0), { rep: 0.25 });
    this.base.add(b.build(this.mats));
    this.floor.maxX = xR; this.floor.minX = XE0;
    // the shadow box follows the hall
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    const half = (x1 - x0) / 2 + 2;
    this.sun.target.position.set(cx, 0, 0);
    this.sun.position.set(cx + 6, 14, 12);
    sc.left = -half; sc.right = half; sc.top = 10; sc.bottom = -10; sc.near = 1; sc.far = 50; sc.updateProjectionMatrix();
    this.buildBay();
  }
  /** the exit vestibule at the left end (built once) */
  private vestibule(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const D = HALF * 2;
    // the deck plate and its chevron border, the walls (the west one runs across the corridor's end)
    b.add('metal', cbox(EW, 0.12, D, 0.01), 0x7a7e78, at(XE, -0.06, 0), { rep: 0.3 });
    b.add('hazard', cbox(EW - 0.3, 0.006, 0.22, 0.001), 0xffffff, at(XE, 0.004, -HALF + 0.75), { rep: 0.22 });
    b.add('hazard', cbox(EW, 0.006, 0.16, 0.001), 0xffffff, at(XE, 0.004, HALF - 0.08), { rep: 0.22 });
    b.add('paint', cbox(WT, WALL_H, D + WT * 2 + CW, 0.01), 0x8a9484, at(XE0 - WT / 2, WALL_H / 2, (CZ1 - HALF - WT) / 2), { rep: 0.5 });
    b.add('rubber', cbox(WT + 0.002, 0.02, D + WT * 2 + CW, 0.002), 0x14100c, at(XE0 - WT / 2, WALL_H, (CZ1 - HALF - WT) / 2));
    b.add('paint', cbox(EW + WT, 1.1, WT, 0.01), 0x5a6650, at(XE - WT / 2, 0.55, -HALF - WT / 2));
    b.add('paint', cbox(EW + WT, WALL_H - 1.1, WT, 0.01), 0x8a9484, at(XE - WT / 2, 1.1 + (WALL_H - 1.1) / 2, -HALF - WT / 2));
    b.add('rubber', cbox(EW + WT, 0.02, WT + 0.002, 0.002), 0x14100c, at(XE - WT / 2, WALL_H, -HALF - WT / 2));
    b.add('paint', cbox(EW, 0.34, WT, 0.01), 0x5a6650, at(XE, 0.17, HALF + WT / 2));
    // the door's frame: a deep steel surround in chevrons, a sill, two hydraulic rams
    const dz = -HALF + 0.02, dw = 1.7, dh = 2.15;
    b.add('hazard', cbox(dw + 0.44, dh + 0.24, 0.12, 0.01), 0xffffff, at(XE, (dh + 0.24) / 2, dz + 0.04), { rep: 0.3 });
    b.add('rubber', cbox(dw, dh, 0.14, 0.004), 0x0a0c0e, at(XE, dh / 2, dz + 0.05));
    b.add('metal', cbox(dw + 0.5, 0.06, 0.4, 0.01), 0x5a5e5a, at(XE, 0.03, dz + 0.22));
    for (const s of [-1, 1]) {
      b.add('chrome', prism(0.035, 1.2, 8), 0xc8ccc8, at(XE + s * (dw / 2 + 0.34), 1.4, dz + 0.16));
      b.add('paint', prism(0.06, 0.7, 8), 0x3a4a30, at(XE + s * (dw / 2 + 0.34), 0.6, dz + 0.16));
    }
    // the beacon over the door and its cage
    b.add('metal', cbox(0.3, 0.06, 0.2, 0.01), 0x2a2c2a, at(XE, dh + 0.36, dz + 0.12));
    for (let i = 0; i < 6; i++) b.add('metal', prism(0.006, 0.22, 4), 0x2a2c2a, at(XE + Math.cos(i) * 0.09, dh + 0.5, dz + 0.16 + Math.sin(i) * 0.06));
    const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), this.exitLamp);
    lampG.position.set(XE, dh + 0.48, dz + 0.16); lampG.userData.noGlow = true;
    g.add(lampG);
    // lockers on the west wall, a bench, the hazmat suit on its hook, an extinguisher
    for (let i = 0; i < 3; i++) {
      const z = -1.2 + i * 0.52;
      b.add('paint', cbox(0.48, 1.85, 0.5, 0.01), [0x4e6a3a, 0x56723f, 0x4a6436][i], at(XE0 + 0.26, 0.93, z), { rep: 0.4 });
      for (let k = 0; k < 4; k++) b.add('rubber', cbox(0.005, 0.02, 0.32, 0.002), 0x1a1e16, at(XE0 + 0.505, 1.5 + k * 0.05, z));
      b.add('chrome', cbox(0.02, 0.12, 0.03, 0.004), 0xd0d0c8, at(XE0 + 0.51, 1.0, z + 0.17));
    }
    b.add('wood', cbox(0.4, 0.05, 1.4, 0.01), 0x8a6a40, at(XE0 + 0.75, 0.45, 0.95), { grain: 'z' });
    for (const z of [0.35, 1.55]) b.add('metal', cbox(0.36, 0.42, 0.04, 0.006), 0x3a3e3c, at(XE0 + 0.75, 0.21, z));
    b.add('chrome', prism(0.012, 0.1, 5), 0xc8c8c0, at(XE1 - 0.35, 1.9, -HALF + 0.12, Math.PI / 2));
    b.add('rubber', cbox(0.5, 0.9, 0.22, 0.08), 0xd8b830, at(XE1 - 0.35, 1.38, -HALF + 0.24));
    b.add('rubber', lathe([[0, 0], [0.15, 0], [0.16, 0.2], [0.1, 0.28], [0, 0.28]], 10), 0xd8b830, at(XE1 - 0.35, 1.84, -HALF + 0.24));
    b.add('glass', cbox(0.2, 0.12, 0.02, 0.01), 0x3a4a50, at(XE1 - 0.35, 1.97, -HALF + 0.35));
    b.add('paint', prism(0.07, 0.42, 10), 0xc8301e, at(XE1 - 0.2, 0.36, 0.9));
    b.add('rubber', tube([[XE1 - 0.2, 0.6, 0.9], [XE1 - 0.12, 0.66, 0.96], [XE1 - 0.1, 0.5, 1.0]], 0.012, 6, 4), 0x1a1a1a);
    // the decontamination rose over the deck
    b.add('chrome', tube([[XE0 + 0.02, 2.3, -0.2], [XE + 0.3, 2.3, -0.2], [XE + 0.3, 2.15, -0.2]], 0.02, 6, 6, false), 0xb8bcb8);
    b.add('chrome', lathe([[0, 0], [0.12, 0], [0.12, -0.03], [0, -0.05]], 10), 0xc8ccc8, at(XE + 0.3, 2.13, -0.2));
    g.add(b.build(this.mats));
    // the door itself: Institute green plate, riveted, a window slit, the wheel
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
    this.exitDoor.position.set(XE, dh / 2, dz + 0.1);
    g.add(this.exitDoor);
    // the cold daylight that comes in when it opens (a lit plane behind the frame)
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshBasicMaterial({ color: 0xcfe2ff, toneMapped: false }));
    sky.position.set(XE, dh / 2, dz - 0.02); sky.userData.noGlow = true;
    g.add(sky);
    this.hots.push({ key: 'exit', objs: [this.exitDoor], label: 'Go out', press: () => this.onExit?.(), hover: (on) => { if (on) uiSound('tick', 0.3); } });
    return g;
  }
  /** the next room's front, sealed (only when something is still to open) */
  private buildBay() {
    if (this.bay) { this.bay.removeFromParent(); this.bay = null; this.bayParts = null; }
    const i = this.hots.findIndex((h) => h.key === 'sealed');
    if (i >= 0) this.hots.splice(i, 1);
    if (!this.more()) return;
    const x = this.slots.length * SP, g = new THREE.Group();
    g.position.set(x, 0, 0);
    const R = HALF + WT, b = new FacetBuilder(), sb = new FacetBuilder();
    // the shell: walls on every side and a slab roof, raw concrete, a dark seam where it meets the hall
    const wall = (bb: FacetBuilder, w: number, d: number, px: number, pz: number) => bb.add('concrete', cbox(w, WALL_H, d, 0.015), 0x8e908a, at(px, WALL_H / 2, pz), { rep: 0.6 });
    wall(sb, WT, R * 2, -R + WT / 2, 0); wall(sb, WT, R * 2, R - WT / 2, 0); wall(sb, R * 2, WT, 0, -R + WT / 2);
    // the front: two piers either side of the bulkhead and a lintel over it
    const dw = 1.3, dh = 2.1;
    sb.add('concrete', cbox(R - dw / 2, WALL_H, WT, 0.015), 0x9a9c94, at(-(R + dw / 2) / 2, WALL_H / 2, R - WT / 2), { rep: 0.6 });
    sb.add('concrete', cbox(R - dw / 2, WALL_H, WT, 0.015), 0x9a9c94, at((R + dw / 2) / 2, WALL_H / 2, R - WT / 2), { rep: 0.6 });
    sb.add('concrete', cbox(dw, WALL_H - dh, WT, 0.015), 0x9a9c94, at(0, dh + (WALL_H - dh) / 2, R - WT / 2), { rep: 0.6 });
    // stains running down, a cracked patch, conduit dead-ending into the wall
    for (let k = 0; k < 5; k++) sb.add('rust', cbox(0.08 + (k % 2) * 0.05, 0.6 + k * 0.1, 0.004, 0.002), 0x6a5a40, at(-1.6 + k * 0.38 + (k > 2 ? 1.6 : 0), WALL_H - 0.4 - k * 0.05, R + 0.003));
    sb.add('metal', tube([[-R, 2.3, R + 0.06], [-0.9, 2.3, R + 0.06], [-0.9, 2.3, R + 0.01]], 0.03, 6, 6, false), 0x6a6e66);
    // the frame of the bulkhead in chevrons, the dead lamp over it
    sb.add('hazard', cbox(dw + 0.28, dh + 0.16, 0.05, 0.006), 0xffffff, at(0, (dh + 0.16) / 2, R + 0.01), { rep: 0.3 });
    sb.add('rubber', cbox(dw, dh, 0.06, 0.004), 0x060708, at(0, dh / 2, R + 0.02));
    sb.add('metal', cbox(0.24, 0.05, 0.16, 0.01), 0x2a2c2a, at(0, dh + 0.3, R + 0.08));
    const shell = sb.build(this.mats);
    g.add(shell);
    // the roof slab (slides back into the mass behind when the room opens)
    const rb = new FacetBuilder();
    rb.add('concrete', cbox(R * 2 + 0.02, 0.16, R * 2 + 0.02, 0.02), 0x6e706a, at(0, WALL_H + 0.08, 0), { rep: 0.7 });
    rb.add('rubber', cbox(R * 2 + 0.03, 0.02, R * 2 + 0.03, 0.002), 0x14100c, at(0, WALL_H + 0.17, 0));
    for (let k = 0; k < 3; k++) rb.add('metal', cbox(0.5, 0.3, 0.5, 0.02), 0x5a5e5a, at(-1.2 + k * 1.2, WALL_H + 0.31, -0.8 + (k % 2) * 0.9));
    const roof = rb.build(this.mats);
    g.add(roof);
    // the bulkhead: steel plate, a wheel, a sign of nothing (no words), bolted shut
    const door = new THREE.Group();
    const db = new FacetBuilder();
    db.add('metal', cbox(dw - 0.06, dh - 0.04, 0.08, 0.01), 0x6a6e66, at(0, 0, 0), { rep: 0.4 });
    for (const y of [-0.6, 0.0, 0.6]) db.add('rust', cbox(dw - 0.14, 0.06, 0.025, 0.006), 0x7a5a3a, at(0, y, 0.05));
    for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) db.add('chrome', bolt(0.016, 0.014), 0xa8aca0, at(sx * (dw / 2 - 0.09), -0.9 + k * 0.3, 0.05, Math.PI / 2));
    door.add(db.build(this.mats));
    const wheel = new THREE.Group();
    const wb = new FacetBuilder();
    wb.add('rust', tube(Array.from({ length: 13 }, (_, k) => [Math.cos(k / 12 * Math.PI * 2) * 0.22, Math.sin(k / 12 * Math.PI * 2) * 0.22, 0] as [number, number, number]), 0.022, 24, 6, false), 0x8a5a36);
    for (let k = 0; k < 2; k++) wb.add('rust', cbox(0.42, 0.03, 0.03, 0.006), 0x7a4a2a, at(0, 0, 0, 0, 0, k * Math.PI / 2));
    wheel.add(wb.build(this.mats));
    wheel.position.set(0, 0.05, 0.08);
    door.add(wheel);
    door.position.set(0, dh / 2, R + 0.03);
    g.add(door);
    const lamp = new THREE.MeshBasicMaterial({ color: 0x3a0806, toneMapped: false });
    const lm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lamp);
    lm.position.set(0, dh + 0.3, R + 0.16); lm.userData.noGlow = true;
    g.add(lm);
    // boards nailed across it and the tape over them
    const boards: Board[] = [];
    for (let k = 0; k < 4; k++) {
      const bb = new FacetBuilder();
      bb.add('wood', cbox(dw + 0.5, 0.16, 0.05, 0.01), [0x9a7a4a, 0x8a6a3e, 0xa88a5a, 0x93734a][k], at(0, 0, 0), { grain: 'x' });
      for (const sx of [-1, 1]) bb.add('chrome', prism(0.01, 0.03, 5), 0x6a6a64, at(sx * (dw / 2 + 0.12), 0, 0.03, Math.PI / 2));
      const o = bb.build(this.mats);
      o.position.set(0, 0.35 + k * 0.5, R + 0.11 + k * 0.012);
      o.rotation.z = [0.12, -0.16, 0.08, -0.1][k];
      g.add(o);
      boards.push({ o, v: new THREE.Vector3(), w: new THREE.Vector3(), free: false, rest: false });
    }
    const tb = new FacetBuilder();
    tb.add('hazard', cbox(dw + 0.7, 0.1, 0.01, 0.001), 0xffffff, at(0, 1.05, R + 0.16, 0, 0, 0.7), { rep: 0.25 });
    tb.add('hazard', cbox(dw + 0.7, 0.1, 0.01, 0.001), 0xffffff, at(0, 1.05, R + 0.165, 0, 0, -0.7), { rep: 0.25 });
    const tape = tb.build(this.mats);
    g.add(tape);
    boards.push({ o: tape, v: new THREE.Vector3(), w: new THREE.Vector3(), free: false, rest: false });
    // what little light leaks out round the bulkhead once it moves
    const glow = new THREE.PointLight(0xe8f0ff, 0, 5, 1.6);
    glow.position.set(0, 1.2, R + 0.6);
    g.add(glow);
    this.scene.add(g);
    this.bay = g;
    this.bayParts = { door, wheel, lamp, boards, shell: [shell], roof, glow };
    this.hots.push({ key: 'sealed', objs: [door, ...boards.map((q) => q.o)], label: '', press: () => this.onSealed?.() });
  }

  // ================================================================== the camera
  /** the overview's centre with everything from the exit to the sealed door in view where it fits */
  /** a room still to come (sealed, or open and waiting for its cinematic) */
  private more() { return !!nextSealed() || openRooms().some((k) => !this.has(k)); }
  private clampX(x: number) {
    const lo = XE0 + 0.2 + this.vw / 2, hi = this.xOf('sealed') + (this.more() ? 1.6 : -SP + 3.2) - this.vw / 2;
    return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, x));
  }
  /** walk the camera to a room (null: back to the overview) */
  look(k: FacKey | 'exit' | 'sealed' | null) { this.focusK = k; if (k === null) this.aimX = this.clampX(this.camL.x); }
  get focused() { return this.focusK; }
  /** drag / wheel along the corridor (screen pixels) */
  pan(dxPx: number) {
    if (this.busy) return;
    if (this.focusK) { this.aimX = this.xOf(this.focusK); this.focusK = null; }
    this.aimX = this.clampX(this.aimX - dxPx * this.vw / Math.max(320, innerWidth));
  }
  step(d: -1 | 1) { if (!this.busy) { this.focusK = null; this.aimX = this.clampX(this.aimX + d * SP); } }
  private pose(out: { p: THREE.Vector3; l: THREE.Vector3 }) {
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) * this.aspect);
    let x: number, w: number, y = 0.55, z = 0.7;
    if (this.focusK) { x = this.xOf(this.focusK); w = this.portrait ? 5.2 : this.focusK === 'sealed' ? 8.2 : 6.8; y = 0.85; z = this.focusK === 'exit' ? -0.2 : 0.35; }
    else { x = this.aimX; w = this.vw; }
    const dist = (w / (1 - this.frX) / 2) / Math.tan(hf / 2) * 1.04;
    out.l.set(x, y, z);
    out.p.copy(DIR).multiplyScalar(dist).add(out.l);
  }
  frame(aspect: number, portrait: boolean) {
    this.aspect = aspect; this.portrait = portrait;
    this.vw = portrait ? 7.5 : Math.min(16, Math.max(11.5, 15 * Math.min(1, aspect / 1.6)));
    this.frX = portrait ? 0 : 0.28;
    const c = this.cam;
    c.aspect = aspect;
    c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] = -this.frX;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  // ================================================================== frame
  private P = { p: new THREE.Vector3(), l: new THREE.Vector3() };
  private lastNow = 0;
  update(dt: number, t: number, full: boolean) {
    this.t = t;
    // the cinematic keeps the wall clock (a slow machine sees fewer frames of it, not a longer one)
    const now = performance.now(), rdt = this.lastNow ? Math.min(0.25, (now - this.lastNow) / 1000) : dt;
    this.lastNow = now;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i];
      w.t = Math.min(w.dur, w.t + rdt);
      w.f(w.t / w.dur);
      if (w.t >= w.dur) { this.tweens.splice(i, 1); w.res(); }
    }
    for (const s of this.slots) {
      s.d.tick(t, dt);
      s.light.intensity = s.base * s.lit * (1 + 0.45 * s.hover);
    }
    if (this.bayParts) for (const q of this.bayParts.boards) this.fall(q, Math.min(rdt, 0.06));
    this.exitLamp.color.setRGB(0.25 + 0.35 * (Math.sin(t * 2.4) * 0.5 + 0.5), 2.2, 0.6);
    this.vestLight.intensity = 9 * (0.97 + Math.random() * 0.03);
    this.puffs.update(dt, this.cam, () => 0.42);
    if (!full) return;
    this.pose(this.P);
    if (!this.snapped) { this.camP.copy(this.P.p); this.camL.copy(this.P.l); this.snapped = true; }
    const k = this.busy ? 2.2 : 3.2;
    this.camP.set(damp(this.camP.x, this.P.p.x, k, dt), damp(this.camP.y, this.P.p.y, k, dt), damp(this.camP.z, this.P.p.z, k, dt));
    this.camL.set(damp(this.camL.x, this.P.l.x, k, dt), damp(this.camL.y, this.P.l.y, k, dt), damp(this.camL.z, this.P.l.z, k, dt));
    this.cam.position.copy(this.camP);
    this.cam.lookAt(this.camL);
  }
  /** jump the camera to its pose now (entering the hall) */
  snap(from?: FacKey | 'exit') { if (from) this.focusK = from; this.pose(this.P); this.camP.copy(this.P.p); this.camL.copy(this.P.l); this.snapped = true; }
  /** a loose board: gravity, a bounce on the corridor floor, it settles */
  private fall(q: Board, dt: number) {
    if (!q.free || q.rest) return;
    q.v.y -= 9.8 * dt;
    q.o.position.addScaledVector(q.v, dt);
    q.o.rotation.x += q.w.x * dt; q.o.rotation.y += q.w.y * dt; q.o.rotation.z += q.w.z * dt;
    if (q.o.position.y < 0.04) {
      q.o.position.y = 0.04;
      if (Math.abs(q.v.y) > 1.2) {
        q.v.y *= -0.28; q.v.x *= 0.5; q.v.z *= 0.5; q.w.multiplyScalar(0.4);
        gameSound('metal_clank', 0.25); uiSound('slam', 0.25);
        const p = q.o.getWorldPosition(new THREE.Vector3());
        for (let i = 0; i < 3; i++) this.puffs.emit(p, new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.25, (Math.random() - 0.5) * 0.6), { life: 1.0, s0: 0.08, s1: 0.28, color: 0x8a8274, rise: 0.15 });
      } else { q.rest = true; q.o.rotation.set(Math.PI / 2, q.o.rotation.y, 0); q.o.position.y = 0.035; }
    }
  }
  private tween(ms: number, f: (k: number) => void): Promise<void> { return new Promise((res) => this.tweens.push({ t: 0, dur: Math.max(0.001, ms / 1000), f, res })); }
  private wait(ms: number) { return this.tween(ms, () => {}); }

  // ================================================================== the exit
  /** the wheel spins, the lamp holds green, the door rises on the light outside */
  async openExit(): Promise<void> {
    this.busyN++;
    try {
      this.look('exit');
      uiSound('servo', 0.6);
      await this.tween(700, (k) => { this.exitWheel.rotation.z = -ease(k) * Math.PI * 2.5; });
      uiSound('hiss', 0.7); uiSound('clamp', 0.6);
      const y0 = this.exitDoor.position.y;
      await this.tween(1100, (k) => { const e = ease(k); this.exitDoor.position.y = y0 + e * 2.1; this.outside.intensity = 40 * e; });
    } finally { this.busyN--; }
  }
  /** shut it again (the run was called off) */
  closeExit() { this.exitDoor.position.y = 2.15 / 2; this.exitWheel.rotation.z = 0; this.outside.intensity = 0; }

  // ================================================================== a room opens
  /** the cinematic: the bay unseals and the room k is there, lit (say: Dr. Calder's line). Resolves when it is done. */
  async reveal(k: FacKey, say?: (line: string) => void): Promise<void> {
    if (this.has(k)) return;
    this.busyN++;
    try {
      const parts = this.bayParts;
      this.look('sealed');
      await this.wait(1100);
      // the boards come off, one after another, with a crack and a fall
      if (parts) for (const q of parts.boards) {
        uiSound('creak', 0.6);
        await this.tween(220, (e) => { q.o.position.z = q.o.position.z + 0.004 * (1 - e); q.o.rotation.z += 0.01; });
        q.free = true;
        q.v.set((Math.random() - 0.5) * 1.4, 1.2 + Math.random() * 0.8, 1.6 + Math.random() * 0.8);
        q.w.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 7);
        await this.wait(260);
      }
      await this.wait(400);
      // the wheel turns, the lamp goes from dead red to green, the door rises
      if (parts) {
        uiSound('servo', 0.6); uiSound('ratchet', 0.5);
        await this.tween(800, (e) => { parts.wheel.rotation.z = -ease(e) * Math.PI * 2; parts.lamp.color.setRGB(e < 0.5 ? 2.4 : 0.3, e < 0.5 ? 0.25 : 2.3, e < 0.5 ? 0.1 : 0.6); });
        uiSound('hiss', 0.7); uiSound('clamp', 0.7);
        const y0 = parts.door.position.y;
        await this.tween(900, (e) => { parts.door.position.y = y0 + ease(e) * 2.05; });
      }
      // the room behind, built now, dark; its lights stutter on (the glow spills out of the doorway first)
      const s = this.addSlot(k, true);
      s.g.visible = true;
      uiSound('breaker', 0.8);
      const flick = [0, 1, 0, 0, 0.6, 0, 1, 0.3, 1, 1];
      gameSound('fluoro_tick', 0.7);
      for (let i = 0; i < flick.length; i++) {
        s.lit = flick[i]; if (parts) parts.glow.intensity = 6 * flick[i];
        if (flick[i] > 0.5 && i % 2 === 0) gameSound('flicker_buzz', 0.4);
        await this.wait(90 + (i % 3) * 50);
      }
      s.lit = 1;
      uiSound('hum', 0.5);
      say?.(facDef(k).line);
      await this.wait(500);
      // the bay's shell sinks away round the room (its roof slides back into the mass), dust off the edges
      if (parts) {
        uiSound('grind', 0.6); uiSound('chain', 0.4);
        const z0 = parts.roof.position.z;
        const p = new THREE.Vector3(s.x, 0.1, CZ0);
        await this.tween(1300, (e) => {
          const q = ease(e);
          for (const o of parts.shell) o.position.y = -q * (WALL_H + 0.1);
          parts.roof.position.z = z0 - q * (HALF * 2 + 1.2); parts.roof.position.y = -q * 0.2;
          parts.glow.intensity = 6 * (1 - q);
          if (Math.random() < 0.5) this.puffs.emit(p.clone().setX(s.x + (Math.random() - 0.5) * 4), new THREE.Vector3(0, 0.4, 0.3), { life: 1.2, s0: 0.12, s1: 0.4, color: 0x8a8a84, rise: 0.25 });
        });
      }
      // the room is the hall's now; the next sealed bay closes the corridor further on
      this.hots.push(s.hot);
      this.layout();
      this.look(k);
      await this.wait(700);
    } finally { this.busyN--; }
  }
}
