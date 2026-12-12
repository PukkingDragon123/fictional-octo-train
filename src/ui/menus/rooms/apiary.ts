// THE APIARY (round 36): hidden at the start, opened by the lattice's Apiary node (src/game/facilityTree.ts fz_hive,
// src/game/labUnlocks.ts 'apiary'). An eye-level room in the facility's green and yellow kit, clean and warm: cream
// tile over a sage dado, a terrazzo floor, daylight through a window in the back wall laying its panes across the
// floor, a warm key on the hive; built round the colony (src/game/apiary.ts) and worked with the hands:
//   the hive        middle of the room on its platform scale: the brood box, the honey super (a second with the Honey
//                   Super node), the entrance feeder, the scale's dial (the honey in it), the colony gauge (health,
//                   mood). Go in close and the roof comes off: drag a frame up out of the super (cold, without smoke,
//                   and the bees come up after it) and it goes to the bench. The smoker beside it: press, puff.
//   the bench       right wall: the uncapping tray. Drag the knife down the comb and the caps come off cell by cell
//                   (wax into the chute); bare enough and the frame goes into the extractor: drag its crank round and
//                   round and the honey runs into the jar under the gate (honeycomb into the chute). Queen cells on a
//                   frame's foot: press one for royal jelly (and research). The jars on the shelf are what it has given.
//   the bed         left wall: a potting bench of lavender, clover and foxgloves under grow lamps. Drag a bunch onto the landing board (or press);
//                   the bed takes hours to bloom again. The syrup jar on the bench: drag it to the feeder (or press).
// Everything said is a number floating off the thing it came from; the rest is the room.
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import { Dust, shaftMesh, Puffs } from '../scene/fx';
import type { Hot, StageRoom, Grade } from '../monitor/stage';
import { FacetBuilder, at, cbox, prism, lathe, hull, tube, bolt, C, LedBank, slab, glowCard, uiSound, gameSound, roomAudio } from '../monitor/props';
import { Dresser } from './dress';
import { hive, flying, smoke, disturb, feed, uncap, extract, takeJelly, onHive, FRAMES } from '../../../game/apiary';
import { facRank } from '../../../game/facilityTree';
import { buildHive, buildFrame, buildBed, bunchModel, Swarm, jar, hiveMats, glassMat, fillComb, uncapBand, capsLeft, HV, FRAME_Z, FRAME, type FrameObj, type HiveObj, type Bed, type Surf } from './apiaryKit';
import { apiaryMats, windowTex } from './apiaryTex';
import './apiary.css';

const W = 3.2, BACK = -3.0, FRONT = 3.0, H = 3.3, L = Math.PI / 2;
const HIVE = new THREE.Vector3(0, 0, -1.5);
/** the bench along the right wall (its top), the frame on the uncapping stand (its centre), the syrup jar's spot */
const BENCH_Y = 0.9, BZ0 = -2.35, BZ1 = -0.3;
const STAND = new THREE.Vector3(W - 0.36, BENCH_Y + 0.06 + FRAME.h / 2, -1.55);
const SYRUP = new THREE.Vector3(W - 0.32, BENCH_Y, -0.62);
const KNIFE = new THREE.Vector3(W - 0.2, BENCH_Y + 0.008, -1.12);
/** the extractor on the floor by the bench, the smoker on its crate by the hive */
const EXT = new THREE.Vector3(W - 0.55, 0, 0.3), ER = 0.3;
const SMOKER = new THREE.Vector3(0.7, 0.34, -1.25);
/** the flower bed along the left wall */
const BED_X = -W + 0.33, BED_Z = -0.85, BED_LEN = 2.7;
const SPIN_NEED = 44;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (k: number) => k * k * (3 - 2 * k);
type Pose = { pos: THREE.Vector3; look: THREE.Vector3; fov: number };
const P = (p: [number, number, number], l: [number, number, number], fov = 52): Pose => ({ pos: new THREE.Vector3(...p), look: new THREE.Vector3(...l), fov });
type Sec = 'room' | 'hive' | 'bench' | 'spin' | 'bed';
const POSES: Record<Sec, Pose> = {
  room: P([0, 1.66, 2.45], [0, 1.0, -1.6], 58),
  hive: P([0, 1.58, -0.32], [0, 0.82, -1.58], 50),
  bench: P([0.78, 1.6, -0.9], [W, 0.98, -1.4], 54),
  spin: P([0.95, 1.78, 1.25], [EXT.x - 0.1, 0.62, EXT.z - 0.05], 50),
  bed: P([0.45, 1.72, 0.95], [-1.45, 0.72, -1.3], 60),
};
const HIT = new THREE.MeshBasicMaterial({ visible: false });
let hitRoot: THREE.Group | null = null;
function hitBox(w: number, h: number, d: number, m: THREE.Matrix4, parent?: THREE.Object3D): THREE.Mesh { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIT); o.applyMatrix4(m); (parent ?? hitRoot)?.add(o); o.updateMatrixWorld(true); return o; }
const calmNow = () => Math.max(0, 1 - (Date.now() - hive().smoke) / 60000);

/** a frame's flight: from where it is to a pose, over an arc, then a callback */
interface Flight { p0: THREE.Vector3; q0: THREE.Quaternion; p1: THREE.Vector3; q1: THREE.Quaternion; t: number; dur: number; arc: number; done?: () => void }
type FMode = 'in' | 'lift' | 'fly' | 'stand' | 'spin' | 'home';
interface Frm { i: number; o: FrameObj; mode: FMode; fl: Flight | null; hit: THREE.Mesh }
interface Bit { m: THREE.Mesh; v: THREE.Vector3; floor: number; life: number; stay: boolean }

export class ApiaryRoom implements StageRoom {
  id = 'apiary';
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.03, 40);
  hots: Hot[] = [];
  // warm and open: the lift pushes back against the stage's cold shadow tint (monitor/stage.ts applyGrade), almost no
  // vignette or haze, a generous bounce so the tile and terrazzo carry the light round the room
  grade: Grade = { exposure: 0.95, lift: [1.16, 1.0, 0.8], gain: [1.0, 1.0, 1.0], vig: 0.08, sat: 1.06, contrast: 1.0, haze: 0.015, hazeColor: 0xf4ece0, ao: 0.38, aoRad: 0.12, scatter: 0.04, bounce: 0.07, shafts: [new THREE.Vector3(0, 1.95, BACK - 0.3)], shaftK: 0.16, shaftColor: 0xfff4e0 };
  deco = new THREE.Group();
  floor = { minX: -W + 1.1, maxX: W - 1.2, minZ: 0.4, maxZ: 2.4, y: 0 };
  surfaces: { minX: number; maxX: number; minZ: number; maxZ: number; y: number }[] = [];
  guideSpot = { pos: new THREE.Vector3(-1.85, 0, -2.25), look: new THREE.Vector3(0, 1.0, -1.2) };
  actions: { key: string; label: string; run: () => void }[] = [
    { key: 'hive', label: 'Hive', run: () => this.focus(this.sec === 'hive' ? 'room' : 'hive') },
    { key: 'honey', label: 'Bench', run: () => this.focus(this.out?.mode === 'spin' ? 'spin' : 'bench') },
    { key: 'bloom', label: 'Flowers', run: () => this.focus('bed') },
    { key: 'feed', label: 'Feed', run: () => this.pour() },
  ];
  project?: (p: THREE.Vector3) => { x: number; y: number } | null;
  rayAt?: (x: number, y: number) => THREE.Ray | null;
  layer: HTMLElement = document.createElement('div');
  sec: Sec = 'room';
  private mats: FMats;
  private leds = new LedBank(80);
  private dress!: Dresser;
  private dust: Dust; private pollen: Dust;
  private hemi = new THREE.HemisphereLight(0xfff4e6, 0xb8a890, 1.02);
  private tubes: { light: THREE.SpotLight; mat: THREE.MeshBasicMaterial; base: number; seed: number; flick: number; shaft: ReturnType<typeof shaftMesh> }[] = [];
  private growL: THREE.SpotLight[] = [];
  // ---- the hive and its frames
  private hv!: HiveObj;
  private frames: Frm[] = [];
  private out: Frm | null = null;
  private lidK = 0; private lidWant = 0;
  private topY = HV.supTop;
  private door = new THREE.Vector3(); private feederW = new THREE.Vector3();
  private sup2 = false;
  // ---- the bed and the bees
  private bed!: Bed;
  private swarm = new Swarm(64, 24, [0, 0, 2, 1, 3, 0, 3, 2]);
  private perch!: FrameObj;
  private visit: THREE.Vector3[] = [];
  private bunchProto!: THREE.Group;
  private bunch: { g: THREE.Group; mode: 'drag' | 'fly' | 'lie' | 'back'; fl: Flight | null; t: number } | null = null;
  private bloomK = 1;
  private hum: AudioBufferSourceNode | null = null; private humT = 0; private angryT = 0;
  // ---- the bench
  private knife = new THREE.Group(); private knifeHeld = false; private knifePass = -1; private scrapeT = 0;
  private capsAt = 0; private capsCut = 0; private readyT = -1;
  private bits: Bit[] = []; private bitGeo = { wax: new THREE.BoxGeometry(0.012, 0.004, 0.009), drop: new THREE.SphereGeometry(0.0055, 6, 4) };
  private syrupJar!: { g: THREE.Group; fill: THREE.Mesh };
  private jarMode: 'rest' | 'drag' | 'fly' | 'pour' | 'back' = 'rest'; private jarFl: Flight | null = null; private jarT = 0; private stream!: THREE.Mesh;
  private shelfJars: THREE.Group[] = []; private shelfVials: THREE.Object3D[] = []; private shelfWax: THREE.Object3D[] = [];
  // ---- the extractor
  private basket = new THREE.Group(); private crank = new THREE.Group(); private crankC = new THREE.Vector3();
  private crankA = 0; private crankV = 0; private spinAcc = 0; private spunT = -1; private spinDrag: { a: number } | null = null; private ratchetT = 0;
  private gateJar!: { g: THREE.Group; fill: THREE.Mesh }; private gateFill = 0; private gateStream!: THREE.Mesh;
  // ---- the smoker
  private smoker = new THREE.Group(); private bellows = new THREE.Group(); private puffT = 0; private puffs = new Puffs(60);
  // ---- input, words, camera
  private grip: null | { kind: 'frame'; f: Frm; y0: number; grab: number } | { kind: 'knife' } | { kind: 'jar' } | { kind: 'bunch' } | { kind: 'crank' } = null;
  private moved = 0; private downXY = new THREE.Vector2();
  private nums = document.createElement('div');
  private anchors: { el: HTMLElement; p: THREE.Vector3; t: number }[] = [];
  private pose: Pose = POSES.room; private camP = POSES.room.pos.clone(); private camL = POSES.room.look.clone(); private camF = POSES.room.fov;
  private ptr = new THREE.Vector2(); private ptrS = new THREE.Vector2();
  private v = new THREE.Vector3(); private v2 = new THREE.Vector3();
  private t = 0;
  private hits = new THREE.Group();
  private rc = new THREE.Raycaster();
  private dirty = true;

  constructor(mats: FMats) {
    this.mats = apiaryMats(mats);
    const S = this.scene;
    S.background = new THREE.Color(0xdfe8f0);
    S.environment = this.envMap();
    S.environmentIntensity = 0.22;
    this.dust = new Dust(160, new THREE.Box3(new THREE.Vector3(-W + 0.4, 0.2, BACK + 0.4), new THREE.Vector3(W - 0.4, H - 0.3, FRONT - 0.6)));
    this.pollen = new Dust(90, new THREE.Box3(new THREE.Vector3(-W + 0.1, 0.6, BED_Z - BED_LEN / 2), new THREE.Vector3(-W + 0.7, 2.0, BED_Z + BED_LEN / 2)));
    hitRoot = this.hits; this.hits.name = 'hits';
    S.add(this.shell(), this.fixtures(), this.hiveArea(), this.bench(), this.extractor(), this.bedArea(), this.dressing(), this.leds.mesh, this.dust.points, this.pollen.points, this.puffs.mesh, this.swarm.group, this.deco, this.hemi, this.hits);
    hitRoot = null;
    this.deco.name = 'deco';
    this.cam.position.copy(this.camP); this.cam.lookAt(this.camL);
    this.layer.className = 'ap';
    this.nums.className = 'ap-nums';
    this.layer.append(this.nums);
    onHive(() => { this.dirty = true; });
    this.setupSwarm();
    this.refresh();
    this.swarm.scatter();
  }

  // ================================================================== the shell
  /** what glass and steel reflect: the room painted round a sphere (cream tile, the sage dado, the floor, the window's
   *  daylight behind, the troughs overhead) */
  private envMap(): THREE.Texture {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const x = cv.getContext('2d')!;
    const sky = x.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#fbf8f2'); sky.addColorStop(0.35, '#f2ece0'); sky.addColorStop(0.55, '#e8e0cc'); sky.addColorStop(0.62, '#b8c6a8'); sky.addColorStop(0.75, '#a8b898'); sky.addColorStop(0.78, '#d8d0c0'); sky.addColorStop(1, '#c8bca8');
    x.fillStyle = sky; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#ffffff'; x.fillRect(46, 26, 36, 26);
    x.fillStyle = '#e4f0fa'; x.fillRect(48, 28, 32, 22);
    x.fillStyle = '#fffaf0'; for (const u of [20, 100, 150, 210]) x.fillRect(u, 6, 26, 4);
    const t = new THREE.CanvasTexture(cv);
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  private shell(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const DADO = 0xa4b892, TILE = 0xf4f0e8;
    slab(b, 'floor', -W, W, -0.1, 0, BACK - 0.2, FRONT, 0xe2d8c8, 0.004, 1.6);
    slab(b, 'concrete', -W, W, H, H + 0.12, BACK - 0.2, FRONT, 0xf4f0e8);
    for (const x of [-1.6, 0, 1.6]) b.add('paint', cbox(0.06, 0.1, FRONT - BACK, 0.006), 0xf2eee6, at(x, H - 0.05, (FRONT + BACK) / 2));
    const wall = (x0: number, x1: number, z0: number, z1: number) => { slab(b, 'paint', x0, x1, 0, 1.2, z0, z1, DADO, 0.004, 0.5); slab(b, 'tile', x0, x1, 1.2, H, z0, z1, TILE, 0.004, 1.2); };
    wall(-W - 0.2, -W, BACK, FRONT); wall(W, W + 0.2, BACK, FRONT); wall(-W, W, FRONT, FRONT + 0.2);
    // the back wall round the window's opening (it throws the window's shape across the floor)
    const WY = 1.95, WW = 2.0, WH = 1.15, wy0 = WY - WH / 2, wy1 = WY + WH / 2, Z0 = BACK - 0.2;
    slab(b, 'paint', -W, W, 0, 1.2, Z0, BACK, DADO, 0.004, 0.5);
    slab(b, 'tile', -W, -WW / 2, 1.2, H, Z0, BACK, TILE, 0.004, 1.2); slab(b, 'tile', WW / 2, W, 1.2, H, Z0, BACK, TILE, 0.004, 1.2);
    slab(b, 'tile', -WW / 2, WW / 2, 1.2, wy0, Z0, BACK, TILE, 0.004, 1.2); slab(b, 'tile', -WW / 2, WW / 2, wy1, H, Z0, BACK, TILE, 0.004, 1.2);
    const rail = (x0: number, x1: number, z0: number, z1: number) => { slab(b, 'paint', x0, x1, 1.18, 1.24, z0, z1, 0xe6bc3a, 0.008); slab(b, 'rubber', x0, x1, 0, 0.1, z0, z1, 0x6a645c, 0.006); };
    rail(-W, W, BACK, BACK + 0.03);
    rail(-W, -W + 0.03, BACK, FRONT); rail(W - 0.03, W, BACK, FRONT);
    // the window: painted reveals, a cream steel frame and its glazing bars (two rows of four lights), a stone sill
    for (const s of [-1, 1]) { b.add('paint', cbox(0.02, WH, 0.2, 0.004), 0xf6f2ea, at(s * (WW / 2 - 0.01), WY, BACK - 0.1)); b.add('paint', cbox(WW, 0.02, 0.2, 0.004), 0xf6f2ea, at(0, WY + s * (WH / 2 - 0.01), BACK - 0.1)); }
    for (const s of [-1, 1]) { b.add('paint', cbox(WW - 0.04, 0.05, 0.05, 0.006), 0xece8de, at(0, WY + s * (WH / 2 - 0.045), BACK - 0.12)); b.add('paint', cbox(0.05, WH - 0.04, 0.05, 0.006), 0xece8de, at(s * (WW / 2 - 0.045), WY, BACK - 0.12)); }
    for (let i = 1; i < 4; i++) b.add('paint', cbox(0.026, WH - 0.08, 0.03, 0.004), 0xe8e4da, at(-WW / 2 + (WW / 4) * i, WY, BACK - 0.12));
    b.add('paint', cbox(WW - 0.08, 0.026, 0.03, 0.004), 0xe8e4da, at(0, WY, BACK - 0.12));
    for (let i = 0; i < 4; i++) b.add('brass', cbox(0.012, 0.05, 0.012, 0.003), 0xffffff, at(-WW / 2 + (WW / 4) * (i + 0.5), wy0 + 0.06, BACK - 0.1));
    b.add('floor', cbox(WW + 0.24, 0.045, 0.26, 0.008), 0xf6f0e4, at(0, wy0 - 0.022, BACK + 0.03), { rep: 0.8 });
    // a brass drain in the floor
    b.add('brass', prism(0.1, 0.008, 16), 0xffffff, at(-0.9, 0.004, 0.5));
    for (let i = -3; i <= 3; i++) b.add('rubber', cbox(0.15, 0.01, 0.012, 0.002), 0x2a2420, at(-0.9, 0.006, 0.5 + i * 0.025));
    g.add(b.build(this.mats));
    // the view: sky over trees, the lower panes frosted; a sheet of glass in the frame that takes the room's reflections
    const view = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.6), new THREE.MeshBasicMaterial({ map: windowTex(), toneMapped: false, color: 0xf2f2f2 }));
    view.position.set(0, WY + 0.05, BACK - 0.9); view.userData.noGlow = true; g.add(view);
    const pm = glassMat().clone(); pm.opacity = 0.07; pm.side = THREE.FrontSide;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(WW - 0.06, WH - 0.06), pm); pane.position.set(0, WY, BACK - 0.125); pane.renderOrder = 3; g.add(pane);
    const glow = glowCard(WW * 1.5, WH * 1.6, 0xfff4e4, 0.04); glow.position.set(0, WY, BACK + 0.02); g.add(glow);
    return g;
  }

  // ================================================================== light: troughs, the window's daylight, the grow lamps
  private fixtures(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const rows: [number, number, boolean][] = [[0, -1.2, true], [-1.9, 0.6, false], [1.9, 0.6, false], [0, 1.9, false]];
    rows.forEach(([x, z, shadow], i) => {
      const y = H - 0.5;
      b.add('enamel', hull([[x - 0.75, 0, z - 0.14], [x + 0.75, 0, z - 0.14], [x - 0.75, 0, z + 0.14], [x + 0.75, 0, z + 0.14], [x - 0.78, -0.1, z - 0.19], [x + 0.78, -0.1, z - 0.19], [x - 0.78, -0.1, z + 0.19], [x + 0.78, -0.1, z + 0.19]]), 0xd8d4c4, at(0, y + 0.1, 0));
      for (const dx of [-0.6, 0.6]) b.add('metal', prism(0.005, 0.4, 4), C.dark, at(x + dx, y + 0.3, z));
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff8ec, toneMapped: false });
      for (const dz of [-0.06, 0.06]) { const tg = prism(0.016, 1.42, 6); tg.rotateZ(L); const m = new THREE.Mesh(tg, mat); m.position.set(x, y + 0.035, z + dz); m.userData.noGlow = true; g.add(m); }
      const Ls = new THREE.SpotLight(0xfff2e0, 0, 8.5, 1.05, 0.9, 1.45);
      Ls.position.set(x, y, z); Ls.target.position.set(x, 0, z + 0.05);
      if (shadow) { Ls.castShadow = true; Ls.shadow.mapSize.set(1024, 1024); Ls.shadow.camera.near = 0.2; Ls.shadow.camera.far = 4.5; Ls.shadow.bias = -0.0006; Ls.shadow.normalBias = 0.02; }
      g.add(Ls, Ls.target);
      const sh = shaftMesh(10);
      sh.mesh.position.set(x, y - 0.02, z); sh.mesh.scale.set(1.0, (y - 0.1) * 0.92, 0.7); sh.u.uColor.value.setHex(0xfff0d8); sh.u.uInt.value = 0.016;
      g.add(sh.mesh);
      this.tubes.push({ light: Ls, mat, base: shadow ? 15 : 11, seed: i * 3.7, flick: 0, shaft: sh });
      const pool = glowCard(2.4, 2.8, 0xfff0dc, 0.05); pool.rotation.x = -L; pool.position.set(x, 0.005, z); g.add(pool);
    });
    // the grow lamps over the bed: a long white hood on chains, a magenta-and-white LED panel
    const gz0 = BED_Z - BED_LEN / 2 + 0.15, gz1 = BED_Z + BED_LEN / 2 - 0.15, gy = 2.12, gx = BED_X + 0.04;
    b.add('enamel', hull([[gx - 0.2, 0, gz0], [gx + 0.2, 0, gz0], [gx - 0.2, 0, gz1], [gx + 0.2, 0, gz1], [gx - 0.24, -0.08, gz0 - 0.02], [gx + 0.24, -0.08, gz0 - 0.02], [gx - 0.24, -0.08, gz1 + 0.02], [gx + 0.24, -0.08, gz1 + 0.02]]), 0xeeeae0, at(0, gy + 0.08, 0));
    for (let z = gz0 + 0.05; z < gz1; z += 0.09) for (const dx of [-0.11, -0.04, 0.04, 0.11]) b.add('lamp', cbox(0.03, 0.01, 0.03, 0.003), (Math.round((z - gz0) / 0.09) + Math.round(dx * 30)) % 4 ? 0xfff8fc : 0xff9ad8, at(gx + dx, gy - 0.002, z));
    for (const z of [gz0 + 0.1, gz1 - 0.1]) b.add('chrome', tube([[gx, gy + 0.08, z], [gx, H, z]], 0.004, 4, 3, false), 0xb8bcbc);
    b.add('rubber', tube([[gx + 0.15, gy + 0.08, gz1 - 0.2], [gx + 0.25, gy + 0.6, gz1 - 0.1], [-W + 0.02, gy + 0.7, gz1]], 0.006, 8, 4), 0x1a1a1a);
    g.add(b.build(this.mats, { cast: false }));
    for (const z of [gz0 + (gz1 - gz0) * 0.25, gz0 + (gz1 - gz0) * 0.75]) {
      const s = new THREE.SpotLight(0xfff0f6, 6, 3.2, 0.85, 0.75, 1.5);
      s.position.set(gx, gy - 0.02, z); s.target.position.set(gx + 0.05, 0.6, z);
      g.add(s, s.target); this.growL.push(s);
    }
    const gp = glowCard(0.9, BED_LEN, 0xffe8f2, 0.06); gp.rotation.x = -L; gp.position.set(gx, 0.66, BED_Z); g.add(gp);
    // the sun through the window: a hard warm beam from high outside, its panes laid across the floor by the frame;
    // a soft sky fill from the window, a warm key on the hive, warm fills, a spot on the bench, one in the extractor
    const sun = new THREE.SpotLight(0xfff0d6, 4, 14, 0.32, 0.12, 0);
    sun.position.set(2.6, 4.9, BACK - 3.4); sun.target.position.set(-1.6, 0, -0.9);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 2; sun.shadow.camera.far = 10; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    const day = new THREE.SpotLight(0xe8f0ff, 2.2, 7, 0.9, 1, 1.2);
    day.position.set(0, 2.0, BACK + 0.1); day.target.position.set(0, 0.6, 0.4);
    const key = new THREE.SpotLight(0xffdcb0, 7, 9, 0.62, 0.85, 1.3);
    key.position.set(1.7, 2.95, 0.7); key.target.position.set(0, 0.72, HIVE.z);
    g.add(sun, sun.target, key, key.target);
    const bench = new THREE.SpotLight(0xfff0d8, 5, 3.4, 0.8, 0.6, 1.4);
    bench.position.set(W - 0.9, H - 0.2, -1.35); bench.target.position.set(W - 0.3, BENCH_Y, -1.3);
    const ext = new THREE.PointLight(0xffe8c8, 1.6, 2.2, 1.6); ext.position.set(EXT.x - 0.4, 1.4, EXT.z + 0.3);
    const f0 = new THREE.PointLight(0xffe6c8, 1.2, 6, 1.4); f0.position.set(-1.6, 2.4, 0.4);
    const f1 = new THREE.PointLight(0xffe6c8, 1.1, 6, 1.4); f1.position.set(1.6, 2.4, 0.2);
    const f2 = new THREE.PointLight(0xfff2e0, 0.8, 4.5, 1.5); f2.position.set(0, 1.6, -0.2);
    g.add(day, day.target, bench, bench.target, ext, f0, f1, f2);
    return g;
  }

  // ================================================================== the hive, its frames, the smoker
  private hiveArea(): THREE.Group {
    const g = new THREE.Group();
    const hv = this.hv = buildHive(this.mats);
    hv.g.position.copy(HIVE);
    g.add(hv.g);
    this.door.copy(hv.door).add(HIVE);
    this.feederW.copy(hv.feeder).add(HIVE);
    for (let i = 0; i < FRAMES; i++) {
      const o = buildFrame(this.mats, 11 + i * 7);
      const hit = hitBox(FRAME.w, FRAME.h + 0.02, 0.046, at(0, 0, 0), o.g);
      o.queens.visible = false;
      const f: Frm = { i, o, mode: 'in', fl: null, hit };
      this.frames.push(f);
      g.add(o.g);
      this.hots.push({ key: 'frame:' + i, objs: [hit], glow: [o.g], label: '', sub: '', press: () => this.pull(i) });
    }
    this.hots.push({ key: 'hive', objs: [hitBox(0.62, 0.8, 0.62, at(HIVE.x, 0.72, HIVE.z))], glow: [hv.g], label: 'Hive', sub: '', press: () => this.focus('hive') });
    this.hots.push({ key: 'feeder', objs: [hitBox(0.17, 0.26, 0.14, at(this.feederW.x - 0.045, this.feederW.y + 0.09, this.feederW.z - 0.03))], glow: [hv.syrup], label: '', sub: '', press: () => this.pour() });
    // a frame perch beside the hive: two pine uprights the lugs sit on, a brood frame up to the light (capped brood,
    // larvae and eggs, a ring of pollen, honey in the top corners), bees walking it
    const perch = new THREE.Group(), pb = new FacetBuilder();
    for (const s of [-1, 1]) {
      pb.add('wood', cbox(0.036, 0.8, 0.036, 0.004), 0xe2c69a, at(s * 0.25, 0.4, 0));
      pb.add('wood', cbox(0.05, 0.03, 0.32, 0.004), 0xd8b888, at(s * 0.25, 0.015, 0), { grain: 'z' });
      pb.add('wood', cbox(0.04, 0.012, 0.03, 0.002), 0xb89060, at(s * 0.25, 0.806, 0));
    }
    pb.add('wood', cbox(0.5, 0.024, 0.024, 0.003), 0xdcc094, at(0, 0.22, 0), { grain: 'x' });
    perch.add(pb.build(this.mats));
    const pf = this.perch = buildFrame(this.mats, 97, 'brood');
    pf.queens.visible = false;
    pf.g.position.set(0, 0.812 - FRAME.h / 2 + 0.01, 0);
    perch.add(pf.g);
    perch.position.set(HIVE.x - 0.68, 0, HIVE.z + 0.16); perch.rotation.y = 0.18;
    g.add(perch);
    // ---- the smoker on its crate: a galvanised fire can, a spout, a heat guard, leather bellows on two boards
    const sb = new FacetBuilder();
    sb.add('wood', cbox(0.3, 0.32, 0.3, 0.012), 0xa88452, at(SMOKER.x, 0.16, SMOKER.z), { grain: 'x' });
    for (const s of [-1, 1]) sb.add('wood', cbox(0.31, 0.04, 0.012, 0.004), 0x7a5a32, at(SMOKER.x, 0.24, SMOKER.z + s * 0.152));
    sb.add('wood', cbox(0.012, 0.3, 0.31, 0.004), 0x8a6a3e, at(SMOKER.x - 0.152, 0.16, SMOKER.z));
    for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) sb.add('chrome', bolt(0.006, 0.004), 0xb8bcbc, at(SMOKER.x + x, 0.3, SMOKER.z + z));
    g.add(sb.build(this.mats));
    const sm = this.smoker;
    const k = new FacetBuilder();
    k.add('metal', lathe([[0, 0], [0.052, 0], [0.054, 0.01], [0.054, 0.17], [0.05, 0.18], [0, 0.18]], 14), 0xb8c0c0, at(0, 0, 0));
    k.add('metal', lathe([[0.056, 0], [0.056, 0.022], [0.04, 0.06], [0.016, 0.1], [0.014, 0.115], [0, 0.115]], 14), 0xa8b0b0, at(0, 0.178, 0, 0, 0, -0.2));
    for (let i = 0; i < 6; i++) k.add('metal', cbox(0.004, 0.15, 0.004, 0.001), 0x7a8282, at(Math.cos(i * 1.05) * 0.064, 0.09, Math.sin(i * 1.05) * 0.064));
    for (const y of [0.03, 0.15]) k.add('metal', lathe([[0.064, 0], [0.066, 0], [0.066, 0.006], [0.064, 0.006]], 14), 0x7a8282, at(0, y, 0));
    k.add('rust', prism(0.054, 0.02, 14), 0x8a5a3a, at(0, 0.012, 0));
    sm.add(k.build(this.mats));
    const bl = this.bellows;
    const bb = new FacetBuilder();
    bb.add('wood', cbox(0.012, 0.15, 0.09, 0.003), 0x8a6a3e, at(-0.012, 0, 0));
    bb.add('leather', cbox(0.03, 0.13, 0.08, 0.008, 0.25), 0x8a5a32, at(0.012, 0, 0));
    bb.add('wood', cbox(0.012, 0.15, 0.09, 0.003), 0x8a6a3e, at(0.034, 0, 0));
    bb.add('metal', prism(0.006, 0.02, 6), 0x3a3a3a, at(0.034, -0.05, 0, 0, 0, L));
    bl.add(bb.build(this.mats));
    bl.position.set(0.072, 0.095, 0);
    sm.add(bl);
    sm.position.copy(SMOKER); sm.rotation.y = -0.7;
    g.add(sm);
    this.hots.push({ key: 'smoker', objs: [sm, hitBox(0.22, 0.32, 0.2, at(SMOKER.x, SMOKER.y + 0.14, SMOKER.z))], glow: [sm], label: 'Smoker', sub: '', press: () => this.puff() });
    return g;
  }
  /** where a frame sits in the super (world) */
  private restOf(i: number) { return new THREE.Vector3(HIVE.x, HIVE.y + this.topY - FRAME.h / 2 - 0.004, HIVE.z + FRAME_Z[i]); }

  // ================================================================== the bench: the uncapping tray and its knife, the syrup, the shelf
  private bench(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const bx = W - 0.31, bl = BZ1 - BZ0, bz = (BZ0 + BZ1) / 2;
    // a stainless top on a green steel cabinet: drawers with pulls, a rubber kick, a tiled splash
    b.add('chrome', cbox(0.62, 0.04, bl, 0.006), 0xd8dcdc, at(bx, BENCH_Y - 0.02, bz), { rep: 0.5 });
    b.add('chrome', cbox(0.64, 0.012, bl + 0.02, 0.003), 0xb8bcbc, at(bx, BENCH_Y - 0.046, bz));
    b.add('paint', cbox(0.58, BENCH_Y - 0.14, bl - 0.04, 0.008), 0x8aa67a, at(bx + 0.01, (BENCH_Y - 0.14) / 2 + 0.1, bz));
    b.add('rubber', cbox(0.56, 0.1, bl - 0.06, 0.004), 0x5a5650, at(bx + 0.02, 0.05, bz));
    const n = 4;
    for (let i = 0; i < n; i++) {
      const z = BZ0 + 0.04 + (bl - 0.08) * (i + 0.5) / n;
      for (const y of [0.32, 0.62]) {
        b.add('paint', cbox(0.012, 0.27, (bl - 0.08) / n - 0.02, 0.004), 0x94b084, at(bx - 0.28, y, z));
        b.add('chrome', cbox(0.016, 0.018, 0.12, 0.004), 0xc8ccd0, at(bx - 0.292, y + 0.08, z));
      }
    }
    // the uncapping tray: a stainless pan, a wooden cleat across it with a pin the frame's foot sits on
    const tx = STAND.x, tz = STAND.z;
    b.add('chrome', cbox(0.34, 0.006, 0.56, 0.002), 0xc8ccd0, at(tx, BENCH_Y + 0.003, tz));
    for (const s of [-1, 1]) {
      b.add('chrome', cbox(0.34, 0.07, 0.008, 0.002), 0xd8dcdc, at(tx, BENCH_Y + 0.035, tz + s * 0.276));
      b.add('chrome', cbox(0.008, 0.07, 0.56, 0.002), 0xd8dcdc, at(tx + s * 0.166, BENCH_Y + 0.035, tz));
    }
    b.add('wood', cbox(0.34, 0.03, 0.04, 0.004), 0xb08a5a, at(tx, BENCH_Y + 0.045, tz), { grain: 'x' });
    b.add('chrome', prism(0.004, 0.03, 6), 0xd8dcdc, at(tx, BENCH_Y + 0.07, tz));
    // the cappings already in the pan: a drift of pale wax, a pool of honey
    for (let i = 0; i < 22; i++) b.add('enamel', cbox(0.02 + (i % 3) * 0.006, 0.006, 0.014, 0.002), i % 2 ? 0xf2dc96 : 0xe8cc80, at(tx - 0.1 + (i * 0.37 % 1) * 0.2, BENCH_Y + 0.009, tz - 0.2 + (i * 0.61 % 1) * 0.12, 0, i, 0));
    g.add(b.build(this.mats));
    // a spill, not a disc: a ragged outline, a thin glossy film that takes the light rather than glowing
    const pg = new THREE.CircleGeometry(0.07, 22), pp = pg.attributes.position as THREE.BufferAttribute;
    for (let i = 1; i < pp.count; i++) { const k = 0.7 + 0.3 * Math.abs(Math.sin(i * 2.3)) + 0.12 * Math.sin(i * 5.1); pp.setXY(i, pp.getX(i) * k, pp.getY(i) * k); }
    const pm = hiveMats().honey.clone(); pm.emissiveIntensity = 0.12; pm.opacity = 0.8; pm.roughness = 0.08;
    const pool = new THREE.Mesh(pg, pm);
    pool.rotation.x = -L; pool.position.set(tx + 0.03, BENCH_Y + 0.0072, tz + 0.16); pool.scale.set(1.5, 0.7, 1); g.add(pool);
    // the knife: a long serrated blade, a riveted wooden handle (it rests by the tray)
    const kb = new FacetBuilder();
    kb.add('chrome', cbox(0.2, 0.03, 0.003, 0.001, 0.25), 0xe8ecec, at(0.08, 0, 0));
    for (let i = 0; i < 16; i++) kb.add('chrome', cbox(0.006, 0.006, 0.0032, 0.001), 0xc8cccc, at(-0.014 + i * 0.0125, -0.016, 0, 0, 0, L / 2));
    kb.add('chrome', cbox(0.02, 0.022, 0.012, 0.003), 0xb8bcbc, at(-0.026, 0, 0));
    kb.add('wood', cbox(0.11, 0.024, 0.02, 0.008), 0x6a3e22, at(-0.09, 0, 0));
    for (const x of [-0.07, -0.11]) kb.add('brass', bolt(0.004, 0.022), 0xffffff, at(x, 0, -0.011, L));
    this.knife.add(kb.build(this.mats));
    hitBox(0.34, 0.06, 0.04, at(0, 0, 0), this.knife);
    g.add(this.knife);
    this.restKnife();
    this.hots.push({ key: 'knife', objs: [this.knife], glow: [this.knife], label: 'Knife', sub: '', press: () => this.pass() });
    this.hots.push({ key: 'queen', objs: [], glow: [], label: 'Queen cell', sub: '', off: true, press: (p) => this.queen(p) });
    this.hots.push({ key: 'stand', objs: [hitBox(0.36, 0.3, 0.6, at(tx, BENCH_Y + 0.15, tz))], glow: [], label: '', sub: '', press: () => { if (this.sec !== 'bench') this.focus('bench'); else if (this.out?.mode === 'stand') this.pass(); } });
    // the syrup jar: sugar water in a big mason jar
    const sj = this.syrupJar = jar(this.mats, 0.068, 0.2, hiveMats().syrup, 0xd8dcdc, true);
    sj.g.position.copy(SYRUP);
    g.add(sj.g);
    hitBox(0.16, 0.24, 0.16, at(0, 0.11, 0), sj.g);
    this.hots.push({ key: 'syrup', objs: [sj.g], glow: [sj.g], label: 'Syrup', sub: '', press: () => this.pour() });
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 1, 6, 1, true), hiveMats().syrup);
    this.stream.visible = false; g.add(this.stream);
    // the sugar sack and a crock under the bench end
    const sk = new FacetBuilder();
    sk.add('leather', cbox(0.3, 0.38, 0.24, 0.06, -0.12), 0xd0b888, at(W - 0.75, 0.19, -0.05, 0, 0.3, 0));
    sk.add('leather', cbox(0.22, 0.06, 0.16, 0.03), 0xc0a878, at(W - 0.75, 0.4, -0.05, 0.3, 0.3, 0));
    sk.add('rubber', tube([[W - 0.85, 0.37, -0.1], [W - 0.75, 0.39, -0.02], [W - 0.66, 0.37, 0.02]], 0.006, 6, 3), 0x6a5030);
    sk.add('enamel', lathe([[0, 0], [0.1, 0], [0.11, 0.04], [0.11, 0.2], [0.09, 0.24], [0.06, 0.25], [0, 0.25]], 14), 0xe8e0cc, at(W - 1.1, 0, -0.1));
    sk.add('enamel', lathe([[0.112, 0], [0.114, 0.012], [0, 0.012]], 14), 0x3a5a7a, at(W - 1.1, 0.12, -0.1));
    g.add(sk.build(this.mats));
    // the shelf over the bench: what the colony has given, jar by jar (honey), vial by vial (royal jelly), brick by brick (wax)
    const sh = new FacetBuilder();
    const SY = 1.58;
    sh.add('wood', cbox(0.28, 0.03, bl - 0.1, 0.006), 0xa88452, at(W - 0.14, SY, bz), { grain: 'z' });
    for (const z of [BZ0 + 0.15, bz, BZ1 - 0.15]) { sh.add('paint', cbox(0.02, 0.18, 0.03, 0.004), 0x8aa67a, at(W - 0.02, SY - 0.1, z)); sh.add('paint', tube([[W - 0.02, SY - 0.18, z], [W - 0.22, SY - 0.02, z]], 0.008, 4, 4, false), 0x8aa67a); }
    g.add(sh.build(this.mats));
    for (let i = 0; i < 12; i++) {
      const j = jar(this.mats, 0.04, 0.1, hiveMats().honey);
      j.g.position.set(W - 0.12 - (i % 2) * 0.09, SY + 0.015, BZ0 + 0.18 + Math.floor(i / 2) * 0.1);
      j.g.rotation.y = i * 1.3;
      g.add(j.g); this.shelfJars.push(j.g);
    }
    for (let i = 0; i < 6; i++) {
      const v = new THREE.Group();
      const vg = new THREE.Mesh(new THREE.LatheGeometry([[0.014, 0], [0.016, 0.004], [0.016, 0.06], [0.01, 0.068], [0.01, 0.075]].map(([r, y]) => new THREE.Vector2(r, y)), 18), glassMat()); vg.renderOrder = 3; v.add(vg);
      const vs = new FacetBuilder(); vs.add('rubber', lathe([[0.011, 0], [0.012, 0.012], [0, 0.014]], 12), 0x4a7a4a, at(0, 0.072, 0)); v.add(vs.build(this.mats, { cast: false }));
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.04, 14), hiveMats().jelly); f.position.y = 0.024; v.add(f);
      v.position.set(W - 0.1, SY + 0.015, BZ1 - 0.62 + i * 0.045);
      g.add(v); this.shelfVials.push(v);
    }
    for (let i = 0; i < 6; i++) {
      const wb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.05), hiveMats().wax);
      wb.position.set(W - 0.18 + (i % 2) * 0.0, SY + 0.033 + Math.floor(i / 2) * 0.036, BZ1 - 0.25 + (i % 2) * 0.06);
      wb.rotation.y = (i % 3) * 0.2; wb.castShadow = true;
      g.add(wb); this.shelfWax.push(wb);
    }
    return g;
  }
  private restKnife() { this.knife.position.copy(KNIFE); this.knife.rotation.order = 'YXZ'; this.knife.rotation.set(-L, L, 0); }

  // ================================================================== the extractor: a steel drum, its basket, the crank, the gate
  private extractor(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const X = EXT.x, Z = EXT.z;
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.add('metal', tube([[X + Math.cos(a) * ER * 0.92, 0.34, Z + Math.sin(a) * ER * 0.92], [X + Math.cos(a) * (ER + 0.06), 0, Z + Math.sin(a) * (ER + 0.06)]], 0.014, 4, 6, false), 0x4e6a48); b.add('rubber', prism(0.022, 0.016, 8), 0x1a1a1a, at(X + Math.cos(a) * (ER + 0.06), 0.008, Z + Math.sin(a) * (ER + 0.06))); }
    b.add('chrome', lathe([[0.03, 0.26], [0.08, 0.27], [ER - 0.01, 0.33], [ER, 0.345], [ER, 0.9], [ER + 0.014, 0.915], [ER + 0.014, 0.93], [ER - 0.004, 0.93]], 22), 0xe0e4e4, at(X, 0, Z), { rep: 0.6 });
    b.add('metal', lathe([[ER - 0.006, 0.928], [ER - 0.006, 0.35], [ER - 0.02, 0.335], [0.08, 0.285], [0, 0.28]], 22), 0x9aa0a0, at(X, 0, Z));
    for (const y of [0.45, 0.78]) b.add('chrome', lathe([[ER + 0.002, 0], [ER + 0.006, 0.004], [ER + 0.006, 0.014], [ER + 0.002, 0.018]], 22), 0xb8bcbc, at(X, y, Z));
    // the bridge across the top and the gearbox, the gate at the foot facing the room, a crate with the jar under it
    b.add('paint', cbox(ER * 2 + 0.08, 0.035, 0.07, 0.006), 0x4e6a48, at(X, 0.95, Z));
    b.add('paint', cbox(0.12, 0.09, 0.12, 0.01), 0x56623f, at(X, 0.995, Z));
    b.add('brass', prism(0.05, 0.012, 12), 0xffffff, at(X, 1.046, Z));
    for (const s of [-1, 1]) for (const d of [-0.025, 0.025]) b.add('chrome', bolt(0.006, 0.005), 0xc8ccd0, at(X + s * (ER + 0.01), 0.968, Z + d));
    b.add('chrome', lathe([[0, 0], [0.024, 0], [0.024, 0.07], [0.018, 0.08], [0, 0.08]], 10), 0xd8dcdc, at(X - ER + 0.02, 0.32, Z, 0, 0, L));
    b.add('chrome', cbox(0.02, 0.05, 0.05, 0.004), 0xb8bcbc, at(X - ER - 0.06, 0.32, Z));
    b.add('brass', cbox(0.07, 0.012, 0.016, 0.004), 0xffffff, at(X - ER - 0.06, 0.36, Z, 0, 0, 0.3));
    b.add('wood', cbox(0.24, 0.16, 0.22, 0.01), 0x9a7448, at(X - ER - 0.08, 0.08, Z), { grain: 'x' });
    g.add(b.build(this.mats));
    const gj = this.gateJar = jar(this.mats, 0.068, 0.15, hiveMats().honey);
    gj.g.position.set(X - ER - 0.07, 0.16, Z);
    g.add(gj.g);
    this.gateStream = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.15, 6, 1, true), hiveMats().honey);
    this.gateStream.position.set(X - ER - 0.062, 0.3 - 0.04, Z); this.gateStream.scale.y = 0.4; this.gateStream.visible = false;
    g.add(this.gateStream);
    // the basket: two wire cages either side of the axle, each takes a frame on end
    const bk = this.basket;
    const kb = new FacetBuilder();
    kb.add('chrome', prism(0.012, 0.62, 8), 0xd8dcdc, at(0, 0.02, 0));
    for (const s of [-1, 1]) {
      for (const y of [-0.25, 0.25]) kb.add('chrome', cbox(0.004, 0.004, 0.24, 0.001), 0xc8cccc, at(0, y, s * 0.06));
      for (const x of [-0.095, 0.095]) kb.add('chrome', cbox(0.004, 0.52, 0.004, 0.001), 0xc8cccc, at(x, 0, s * 0.155));
      for (let k = -4; k <= 4; k++) kb.add('chrome', cbox(0.19, 0.002, 0.002, 0.0005), 0xb8bcbc, at(0, k * 0.06, s * 0.157));
      for (const y of [-0.25, 0.25]) kb.add('chrome', cbox(0.2, 0.004, 0.004, 0.001), 0xc8cccc, at(0, y, s * 0.155));
    }
    bk.add(kb.build(this.mats));
    bk.position.set(X, 0.62, Z);
    g.add(bk);
    // the crank: an arm off the gearbox, a turned wooden knob
    const ck = this.crank;
    const cb = new FacetBuilder();
    cb.add('metal', cbox(0.17, 0.016, 0.03, 0.005), 0x3a3e40, at(0.075, 0, 0));
    cb.add('wood', lathe([[0, 0], [0.018, 0], [0.022, 0.03], [0.018, 0.07], [0.012, 0.08], [0, 0.082]], 10), 0x7a4a26, at(0.15, 0.008, 0));
    cb.add('chrome', bolt(0.012, 0.01), 0xc8ccd0, at(0, 0.008, 0));
    ck.add(cb.build(this.mats));
    hitBox(0.22, 0.12, 0.08, at(0.09, 0.04, 0), ck);
    ck.position.set(X, 1.055, Z);
    this.crankC.set(X, 1.06, Z);
    g.add(ck);
    this.hots.push({ key: 'extractor', objs: [hitBox(ER * 2 + 0.1, 1.05, ER * 2 + 0.1, at(X, 0.52, Z)), ck], glow: [ck], label: 'Extractor', sub: '', press: () => { if (this.sec !== 'spin') { this.focus('spin'); return; } if (this.out?.mode === 'spin') { this.crankV += 9; gameSound('tc_ratchet', 0.5, 0.8); } } });
    return g;
  }

  // ================================================================== the bed
  private bedArea(): THREE.Group {
    const g = new THREE.Group();
    const bed = this.bed = buildBed(this.mats, BED_LEN);
    bed.g.position.set(BED_X, 0, BED_Z); bed.g.rotation.y = L;
    g.add(bed.g);
    bed.g.updateMatrixWorld(true);
    this.visit = bed.visit.map((p) => p.clone().applyMatrix4(bed.g.matrixWorld));
    this.hots.push({ key: 'bed', objs: [hitBox(0.6, 0.8, BED_LEN, at(BED_X, 0.85, BED_Z))], glow: [], label: 'Flowers', sub: '', press: () => this.cut() });
    // a cut bunch (cloned when one is taken): lavender, clover heads and a foxglove spike tied with twine
    this.bunchProto = bunchModel();
    return g;
  }

  // ================================================================== dressing
  private dressing(): THREE.Group {
    const d = this.dress = new Dresser(this.mats, this.leds);
    d.clock(at(-1.75, 2.55, BACK + 0.01), 0.15);
    d.extinguisher(at(W - 0.01, 1.05, 1.6, 0, -L));
    d.boxes(at(-2.9, 0, -2.65, 0, 0.3), 2, { seed: 7 });
    d.boxes(at(-2.85, 0, 1.9, 0, L - 0.2), 1, { seed: 23 });
    d.droop([-W + 0.4, H - 0.05, 0.9], [-W + 0.02, 1.7, 0.9], 0.08, 0.008, 0x1a1a1a);
    // the veil hat on its hook by the door: a straw brim, the dark net hanging round
    const hb = new FacetBuilder();
    hb.add('chrome', cbox(0.02, 0.02, 0.07, 0.004), 0xb8bcbc, at(-W + 0.035, 1.72, 2.1, 0.4, 0, 0));
    hb.add('wood', lathe([[0, 0.07], [0.07, 0.07], [0.08, 0.06], [0.08, 0.03], [0.17, 0.012], [0.19, 0], [0, 0]], 16), 0xe0c888, at(-W + 0.16, 1.62, 2.1, 0, 0, -1.25));
    hb.add('rubber', lathe([[0.16, 0], [0.17, -0.12], [0.18, -0.26], [0.17, -0.28]], 16), 0x2a2c2a, at(-W + 0.16, 1.62, 2.1, 0, 0, -1.25));
    d.group.add(hb.build(this.mats));
    return d.done();
  }

  // ================================================================== the swarm's map
  private setupSwarm() {
    const sw = this.swarm, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    sw.targets = [{ p: this.door.clone(), w: 0, r: 0.06 }];
    for (const p of this.visit) sw.targets.push({ p, w: 0.55, r: 0.05 });
    sw.targets.push({ p: this.feederW.clone().add(V(-0.03, 0.05, -0.01)), w: 0.45, r: 0.15 });
    // orientation flights bobbing in front of the door, loose loops through the room's air (under the lights, by the
    // window, over the bench, along the flowers)
    sw.targets.push({ p: this.door.clone().add(V(0, 0.14, 0.4)), w: 1.6, r: 0.26 });
    for (const q of [[0, 1.8, BACK + 0.4], [-1.2, 1.5, -1.6], [1.0, 1.4, -1.9], [-0.7, 1.1, -0.6], [0.8, 1.7, -0.8], [-1.9, 1.3, -0.3], [0.35, 1.25, -2.4], [-2.2, 1.6, -1.8], [1.9, 1.5, -1.2]] as [number, number, number][]) sw.targets.push({ p: V(...q), w: 0.7, r: 0.34 });
    sw.targets.push({ p: STAND.clone().add(V(-0.08, 0, 0)), w: 0, r: 0.12 });
    sw.targets.push({ p: this.door.clone().add(V(0, 0.02, 0.08)), w: 0, r: 0.05 });
    const surf = (q: [THREE.Vector3, THREE.Vector3, THREE.Vector3], on = true): Surf => ({ o: q[0].clone().add(HIVE), u: q[1].clone(), v: q[2].clone(), n: V(0, 1, 0), on });
    // the perch's brood frame: its front face of comb, in the world
    this.scene.updateMatrixWorld(true);
    const pm = this.perch.g.matrixWorld, pq = new THREE.Quaternion().setFromRotationMatrix(pm);
    const po = V(-FRAME.cw / 2, -0.006 - FRAME.ch / 2, 0.0125).applyMatrix4(pm);
    sw.surfs = [
      surf(this.hv.landing),
      { o: V(STAND.x - 0.013, STAND.y - 0.006 - FRAME.ch / 2, STAND.z - FRAME.cw / 2), u: V(0, 0, FRAME.cw), v: V(0, FRAME.ch, 0), n: V(-1, 0, 0), on: false },
      surf(this.hv.tray),
      { o: po, u: V(FRAME.cw, 0, 0).applyQuaternion(pq), v: V(0, FRAME.ch, 0).applyQuaternion(pq), n: V(0, 0, 1).applyQuaternion(pq), on: true },
    ];
  }
  /** the room from the colony: frames' combs, the shelf, the bed, the supers */
  private refresh() {
    const s = hive();
    const two = facRank('fz_super') > 0;
    if (two !== this.sup2) { this.sup2 = two; this.hv.super2.visible = two; }
    this.topY = HV.supTop + (two ? HV.sup + 0.008 : 0);
    this.hv.lid.userData.y = this.topY + 0.008;
    for (const f of this.frames) if (f.mode === 'in') { fillComb(f.o.comb, s.frames[f.i], s.caps[f.i]); f.o.g.position.copy(this.restOf(f.i)); f.o.g.rotation.set(0, 0, 0); }
    this.shelfJars.forEach((j, i) => { j.visible = i < s.got.honey; });
    this.shelfVials.forEach((j, i) => { j.visible = i < s.got.jelly; });
    this.shelfWax.forEach((j, i) => { j.visible = i < s.got.wax; });
    this.bloomK = s.bloom;
    for (const h of this.hots) {
      if (h.key.startsWith('frame:')) { const i = Number(h.key.slice(6)); h.sub = `${Math.round(s.frames[i] * 100)}%`; }
      else if (h.key === 'syrup' || h.key === 'feeder') h.sub = `${Math.round(s.food * 100)}%`;
      else if (h.key === 'bed') h.sub = `${Math.round(s.bloom * 100)}%`;
    }
    this.swarm.want = Math.min(56, flying());
    this.dirty = false;
  }

  // ================================================================== the work
  /** a frame up out of the super (a press: it lifts itself) */
  pull(i: number) {
    const f = this.frames[i];
    if (!f || f.mode !== 'in') return;
    if (this.sec !== 'hive' || this.lidK < 0.8) { this.focus('hive'); return; }
    if (this.out) { gameSound('wood_hit', 0.25, 1.4); return; }
    this.lift(f);
    const p0 = f.o.g.position.clone();
    f.mode = 'lift';
    f.fl = { p0, q0: f.o.g.quaternion.clone(), p1: p0.clone().add(this.v.set(0, FRAME.h + 0.1, 0)), q1: f.o.g.quaternion.clone(), t: 0, dur: 0.7, arc: 0, done: () => this.toStand(f) };
  }
  private lift(f: Frm) {
    const s = hive();
    fillComb(f.o.comb, s.frames[f.i], s.caps[f.i]);
    this.out = f;
    disturb();
    gameSound('wood_creak', 0.45, 1.2); gameSound('tc_creak', 0.3, 1.5);
    if (calmNow() < 0.2) { this.swarm.mob = f.o.g.position.clone().add(this.v.set(0, 0.2, 0)); this.angryT = 6; gameSound('limb_flies', 0.5, 0.9); }
  }
  private toStand(f: Frm) {
    f.mode = 'fly';
    this.focus('bench');
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -L, 0));
    f.fl = { p0: f.o.g.position.clone(), q0: f.o.g.quaternion.clone(), p1: STAND.clone(), q1, t: 0, dur: 1.15, arc: 0.35, done: () => {
      f.mode = 'stand';
      gameSound('wood_hit', 0.4, 1.1);
      this.capsAt = capsLeft(f.o.comb); this.capsCut = 0; this.readyT = -1;
      const s = hive();
      f.o.queens.visible = s.jelly >= 1;
      f.o.queens.children.forEach((q, k) => { q.visible = k < Math.floor(s.jelly); });
      const qh = this.hots.find((h) => h.key === 'queen'); if (qh) qh.objs = [f.o.queens];
      if (this.capsAt === 0) this.readyT = 0.9;
      this.swarm.surfs[1].on = true;
      this.swarm.targets[this.swarm.targets.length - 2].w = 4;
    } };
    this.swarm.mob = null;
  }
  /** a queen cell off a frame's foot: royal jelly into the chute, research to the lab */
  private queen(p: THREE.Vector3) {
    const f = this.out;
    if (!f || f.mode !== 'stand') return;
    let best: THREE.Object3D | null = null, bd = 1e9;
    for (const q of f.o.queens.children) if (q.visible) { const d = q.getWorldPosition(this.v).distanceTo(p); if (d < bd) { bd = d; best = q; } }
    if (!best) return;
    const n = takeJelly();
    if (!n) return;
    best.visible = false;
    gameSound('tc_squish', 0.45, 1.2); gameSound('bh_squelch', 0.15, 1.6);
    this.float(best.getWorldPosition(new THREE.Vector3()).add(this.v.set(-0.05, 0.06, 0)), '+' + n, 'jelly');
  }
  /** the knife down the comb by itself (a press) */
  pass() {
    if (this.out?.mode !== 'stand') { this.focus('bench'); return; }
    if (this.knifePass >= 0 || this.knifeHeld) return;
    this.knifePass = 0;
  }
  private cutAt(p: THREE.Vector3) {
    const f = this.out;
    if (!f || f.mode !== 'stand') return;
    const u = (p.z - (STAND.z - FRAME.cw / 2)) / FRAME.cw, v = (STAND.y - 0.006 + FRAME.ch / 2 - p.y) / FRAME.ch;
    if (u < -0.3 || u > 1.3 || v < -0.1 || v > 1.1) return;
    const n = uncapBand(f.o.comb, u - 0.24, u + 0.24, v, 0.07);
    if (!n) return;
    const C0 = f.o.comb.R * f.o.comb.C;
    this.capsCut += n;
    const got = uncap(f.i, n / C0);
    if (got) this.float(STAND.clone().add(this.v.set(-0.05, 0.14, 0)), '+' + got, 'wax');
    if (this.scrapeT <= 0) { gameSound('scrape_wall', 0.22, 1.5 + Math.random() * 0.3); this.scrapeT = 0.16; }
    for (let k = 0; k < Math.min(4, n); k++) this.bit('wax', this.v2.set(STAND.x - 0.03, p.y, p.z + (Math.random() - 0.5) * 0.18));
    if (Math.random() < 0.4) this.bit('drop', this.v2.set(STAND.x - 0.015, p.y - 0.02, p.z + (Math.random() - 0.5) * 0.15));
    if (this.capsAt > 0 && capsLeft(f.o.comb) <= this.capsAt * 0.12 && this.readyT < 0) this.readyT = 0.7;
  }
  private bit(kind: 'wax' | 'drop', p: THREE.Vector3) {
    if (this.bits.length > 70) { const o = this.bits.shift()!; o.m.removeFromParent(); }
    const m = new THREE.Mesh(this.bitGeo[kind], kind === 'wax' ? hiveMats().wax : hiveMats().honey);
    m.position.copy(p); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    this.scene.add(m);
    this.bits.push({ m, v: new THREE.Vector3(-0.15 - Math.random() * 0.2, 0.1 + Math.random() * 0.15, (Math.random() - 0.5) * 0.2), floor: BENCH_Y + 0.008, life: kind === 'wax' ? 40 : 4, stay: kind === 'wax' });
  }
  private toExtractor(f: Frm) {
    const s = hive();
    f.o.queens.visible = false;
    this.swarm.surfs[1].on = false;
    this.swarm.targets[this.swarm.targets.length - 2].w = 0;
    if (s.frames[f.i] < 0.12) { this.home(f); return; }
    f.mode = 'fly';
    this.focus('spin');
    this.basket.rotation.y = 0; this.basket.updateMatrixWorld(true);
    const slot = new THREE.Object3D(); slot.position.set(0, 0, 0.13); slot.rotation.set(0, 0, L); this.basket.add(slot); slot.updateMatrixWorld(true);
    const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(); slot.matrixWorld.decompose(p1, q1, this.v);
    slot.removeFromParent();
    f.fl = { p0: f.o.g.position.clone(), q0: f.o.g.quaternion.clone(), p1, q1, t: 0, dur: 1.3, arc: 0.45, done: () => {
      f.mode = 'spin';
      this.basket.attach(f.o.g);
      gameSound('metal_clank', 0.35, 1.2);
      this.spinAcc = 0; this.spunT = -1; this.gateFill = 0;
    } };
  }
  private home(f: Frm) {
    if (f.o.g.parent !== this.scene) this.scene.attach(f.o.g);
    f.mode = 'home';
    this.focus('hive');
    f.fl = { p0: f.o.g.position.clone(), q0: f.o.g.quaternion.clone(), p1: this.restOf(f.i), q1: new THREE.Quaternion(), t: 0, dur: 1.4, arc: 0.5, done: () => {
      f.mode = 'in'; this.out = null;
      gameSound('wood_hit', 0.4, 0.9);
      this.dirty = true;
    } };
  }
  /** a puff of the smoker: the bellows close, smoke rolls out of the spout toward the hive */
  puff() {
    this.puffT = 0.45;
    smoke();
    gameSound('press_hiss', 0.35, 0.6); gameSound('cloth', 0.35, 0.8);
    const sp = this.smoker.localToWorld(new THREE.Vector3(-0.02, 0.29, 0));
    for (let i = 0; i < 9; i++) this.puffs.emit(sp, new THREE.Vector3(-0.5 - Math.random() * 0.3, 0.08 + Math.random() * 0.12, -0.12 + Math.random() * 0.2), { life: 2.4 + Math.random(), s0: 0.03, s1: 0.22, color: 0x6a6a60, rise: 0.05 });
  }
  /** the syrup jar to the feeder and back (a press, or the end of a drag over the feeder) */
  pour() {
    if (this.jarMode !== 'rest' && this.jarMode !== 'drag') return;
    if (this.sec === 'bench' || this.sec === 'spin' || this.sec === 'bed') this.focus('room');
    const g = this.syrupJar.g;
    this.jarMode = 'fly';
    const p1 = this.feederW.clone().add(this.v.set(0.21, 0.215, 0.03));
    this.jarFl = { p0: g.position.clone(), q0: g.quaternion.clone(), p1, q1: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.9)), t: 0, dur: 1.1, arc: 0.3, done: () => {
      this.jarMode = 'pour'; this.jarT = 0;
      gameSound('pour', 0.5, 1.0);
      feed('syrup');
    } };
    gameSound('glass_clink', 0.3, 1.2);
  }
  private jarBack() {
    const g = this.syrupJar.g;
    this.jarMode = 'back';
    this.jarFl = { p0: g.position.clone(), q0: g.quaternion.clone(), p1: SYRUP.clone(), q1: new THREE.Quaternion(), t: 0, dur: 1.0, arc: 0.25, done: () => { this.jarMode = 'rest'; gameSound('glass_clink', 0.4, 0.9); } };
  }
  /** a bunch cut from the bed and carried to the landing board (a press) */
  cut() {
    if (this.sec !== 'bed' && this.sec !== 'room') { this.focus('bed'); return; }
    if (this.bunch && this.bunch.mode !== 'lie') return;
    if (hive().bloom < 0.2) { gameSound('cloth', 0.3, 0.6); return; }
    const g = this.newBunch(this.visit[Math.floor(Math.random() * this.visit.length)]);
    this.bunch = { g, mode: 'fly', fl: null, t: 0 };
    this.flyBunch();
  }
  private newBunch(at: THREE.Vector3) {
    if (this.bunch) this.bunch.g.removeFromParent();
    const g = this.bunchProto.clone();
    g.position.copy(at);
    this.scene.add(g);
    gameSound('cloth', 0.45, 1.3); gameSound('craft_crack', 0.15, 1.8);
    return g;
  }
  private flyBunch() {
    const B = this.bunch!;
    B.mode = 'fly';
    const p1 = new THREE.Vector3(HIVE.x + 0.12, HV.stand + 0.035, HIVE.z + HV.boxD / 2 + 0.07);
    B.fl = { p0: B.g.position.clone(), q0: B.g.quaternion.clone(), p1, q1: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.4, L)), t: 0, dur: 1.2, arc: 0.4, done: () => {
      B.mode = 'lie'; B.t = 0;
      gameSound('cloth', 0.3, 1.1);
      if (feed('flowers')) this.swarm.targets[this.swarm.targets.length - 1].w = 6;
    } };
  }

  // ================================================================== floating numbers
  private float(p: THREE.Vector3, text: string, cls = '') {
    const el = document.createElement('div');
    el.className = 'ap-n ' + cls;
    el.innerHTML = `<b>${text}</b>`;
    this.nums.append(el);
    this.anchors.push({ el, p: p.clone(), t: 0 });
  }
  private placeNums(dt: number) {
    for (let i = this.anchors.length - 1; i >= 0; i--) {
      const a = this.anchors[i];
      a.t += dt;
      if (a.t > 2) { a.el.remove(); this.anchors.splice(i, 1); continue; }
      const p = this.project?.(a.p);
      if (!p) { a.el.style.visibility = 'hidden'; continue; }
      a.el.style.visibility = '';
      a.el.style.transform = `translate(${Math.round(p.x - a.el.offsetWidth / 2)}px, ${Math.round(p.y - a.el.offsetHeight)}px)`;
    }
  }

  // ================================================================== sections, keys, pointer
  focus(s: Sec) {
    if (s === this.sec) return;
    this.sec = s;
    this.pose = POSES[s];
    uiSound('servo', 0.4);
  }
  back(): boolean {
    if (this.sec !== 'room') { this.focus('room'); return true; }
    return false;
  }
  key(e: KeyboardEvent): boolean {
    const k = e.key;
    if (this.sec === 'hive') {
      const n = Number(k);
      if (n >= 1 && n <= FRAMES) { this.pull(n - 1); return true; }
      if (k === 's' || k === 'S') { this.puff(); return true; }
    }
    if (this.sec === 'bench' && (k === ' ' || k === 'Enter')) { this.pass(); return true; }
    if (this.sec === 'spin' && (k === ' ' || k === 'Enter' || k === 'ArrowRight')) { if (this.out?.mode === 'spin') { this.crankV += 9; gameSound('tc_ratchet', 0.5, 0.8); } return true; }
    if (this.sec === 'bed' && (k === ' ' || k === 'Enter')) { this.cut(); return true; }
    return false;
  }
  private hit(x: number, y: number, objs: THREE.Object3D[]): THREE.Intersection | null {
    const ray = this.rayAt?.(x, y);
    if (!ray) return null;
    this.rc.set(ray.origin, ray.direction);
    return this.rc.intersectObjects(objs, true)[0] ?? null;
  }
  private planeHit(x: number, y: number, n: THREE.Vector3, p: THREE.Vector3): THREE.Vector3 | null {
    const ray = this.rayAt?.(x, y);
    if (!ray) return null;
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p);
    return ray.intersectPlane(pl, new THREE.Vector3());
  }
  /** pointer drags on the stage canvas: a frame up out of the super, the knife down the comb, the crank round, the
   *  syrup jar to the feeder, a bunch of flowers to the landing board */
  drag(kind: 'down' | 'move' | 'up', x: number, y: number) {
    if (kind === 'down') {
      this.moved = 0; this.downXY.set(x, y);
      if (this.sec === 'hive' && !this.out && this.lidK > 0.8) {
        const h = this.hit(x, y, this.frames.filter((f) => f.mode === 'in').map((f) => f.hit));
        if (h) { const f = this.frames.find((q) => q.hit === h.object)!; this.grip = { kind: 'frame', f, y0: f.o.g.position.y, grab: h.point.y - f.o.g.position.y }; return; }
      }
      if (this.sec === 'bench' && this.out?.mode === 'stand' && this.knifePass < 0) {
        const h = this.hit(x, y, [this.knife, this.out.o.g]);
        if (h && !this.out.o.queens.children.some((q) => q.visible && (h.object === q || h.object.parent === q))) { this.grip = { kind: 'knife' }; this.knifeHeld = true; return; }
      }
      if (this.sec === 'spin' && this.out?.mode === 'spin') {
        const h = this.hit(x, y, [this.crank, this.basket]);
        if (h) { this.grip = { kind: 'crank' }; this.spinDrag = { a: this.screenAngle(x, y) }; return; }
      }
      if (this.jarMode === 'rest' && (this.sec === 'room' || this.sec === 'hive' || this.sec === 'bench')) {
        if (this.hit(x, y, [this.syrupJar.g])) { this.grip = { kind: 'jar' }; return; }
      }
      if ((this.sec === 'bed' || this.sec === 'room') && (!this.bunch || this.bunch.mode === 'lie') && hive().bloom >= 0.2) {
        const h = this.hit(x, y, [this.hots.find((q) => q.key === 'bed')!.objs[0]]);
        if (h) { this.grip = { kind: 'bunch' }; return; }
      }
      return;
    }
    const d = this.grip;
    if (!d) return;
    if (kind === 'move') {
      this.moved = Math.max(this.moved, Math.hypot(x - this.downXY.x, y - this.downXY.y));
      if (d.kind === 'frame') {
        if (this.moved < 6) return;
        const f = d.f;
        if (f.mode === 'in') { this.lift(f); f.mode = 'lift'; f.fl = null; }
        if (f.mode !== 'lift' || f.fl) return;
        const p = this.planeHit(x, y, this.v.set(0, 0, 1), this.restOf(f.i));
        if (!p) return;
        const rest = this.restOf(f.i).y;
        f.o.g.position.y = Math.max(rest, Math.min(rest + 0.42, p.y - d.grab));
        f.o.g.position.x = HIVE.x + Math.max(-0.05, Math.min(0.05, (p.x - HIVE.x) * 0.3)) * Math.min(1, (f.o.g.position.y - rest) / (FRAME.h + 0.02));
        if (f.o.g.position.y - rest > FRAME.h + 0.2) { this.grip = null; this.toStand(f); }
      } else if (d.kind === 'knife') {
        const p = this.planeHit(x, y, this.v.set(-1, 0, 0), new THREE.Vector3(STAND.x - 0.03, 0, 0));
        if (!p) return;
        p.z = Math.max(STAND.z - 0.3, Math.min(STAND.z + 0.3, p.z)); p.y = Math.max(BENCH_Y + 0.08, Math.min(STAND.y + 0.2, p.y));
        this.knife.position.copy(p);
        this.knife.rotation.set(0.15, -L, 0);
        this.cutAt(p);
      } else if (d.kind === 'crank') {
        const a = this.screenAngle(x, y);
        let da = a - this.spinDrag!.a;
        if (da > Math.PI) da -= Math.PI * 2; else if (da < -Math.PI) da += Math.PI * 2;
        this.spinDrag!.a = a;
        this.crankA -= da;
        this.crankV = Math.max(-14, Math.min(14, -da * 40));
        this.spinAcc += Math.abs(da) * 3;
        if (this.ratchetT <= 0 && Math.abs(da) > 0.02) { gameSound('tc_ratchet', 0.25, 0.7 + Math.random() * 0.2); this.ratchetT = 0.22; }
      } else if (d.kind === 'jar') {
        const p = this.planeHit(x, y, this.v.set(0, 1, 0), new THREE.Vector3(0, 0.95, 0));
        if (!p) return;
        if (this.jarMode === 'rest') { this.jarMode = 'drag'; gameSound('glass_clink', 0.25, 1.3); }
        p.x = Math.max(-W + 0.4, Math.min(W - 0.25, p.x)); p.z = Math.max(BACK + 0.4, Math.min(FRONT - 0.5, p.z));
        this.syrupJar.g.position.lerp(p, 0.5);
      } else if (d.kind === 'bunch') {
        if (this.moved < 6) return;
        const p = this.planeHit(x, y, this.v.set(0, 1, 0), new THREE.Vector3(0, 0.95, 0));
        if (!p) return;
        if (!this.bunch || this.bunch.mode === 'lie') { this.bunch = { g: this.newBunch(p), mode: 'drag', fl: null, t: 0 }; }
        p.x = Math.max(-W + 0.3, Math.min(W - 0.3, p.x));
        this.bunch.g.position.lerp(p, 0.6);
      }
      return;
    }
    // up
    this.grip = null;
    if (d.kind === 'frame') {
      const f = d.f;
      if (f.mode === 'lift' && !f.fl) {
        const rest = this.restOf(f.i);
        if (f.o.g.position.y - rest.y > FRAME.h * 0.7) this.toStand(f);
        else { f.fl = { p0: f.o.g.position.clone(), q0: f.o.g.quaternion.clone(), p1: rest, q1: new THREE.Quaternion(), t: 0, dur: 0.35, arc: 0, done: () => { f.mode = 'in'; this.out = null; gameSound('wood_hit', 0.35, 1.2); } }; }
      }
    } else if (d.kind === 'knife') { this.knifeHeld = false; this.restKnife(); gameSound('metal_clank', 0.2, 1.6); }
    else if (d.kind === 'crank') this.spinDrag = null;
    else if (d.kind === 'jar') {
      if (this.jarMode !== 'drag') return;
      const p = this.syrupJar.g.position;
      if (Math.hypot(p.x - this.feederW.x, p.z - this.feederW.z) < 0.45) this.pour(); else this.jarBack();
    } else if (d.kind === 'bunch') {
      const B = this.bunch;
      if (!B || B.mode !== 'drag') return;
      const p = B.g.position;
      if (Math.hypot(p.x - HIVE.x, p.z - (HIVE.z + 0.35)) < 0.55) this.flyBunch();
      else { B.mode = 'back'; B.t = 0; }
    }
  }
  private screenAngle(x: number, y: number) { const c = this.project?.(this.crankC); return c ? Math.atan2(y - c.y, x - c.x) : 0; }
  pointer(nx: number, ny: number) { this.ptr.set(nx, ny); }
  enter() {
    this.dirty = true;
    try {
      this.hum?.stop();
      const h = roomAudio()?.flat?.('limb_flies', 'sfx', 0.16, 0.55) ?? null;
      if (h) { h.loop = true; this.hum = h; }
    } catch { /* no audio yet */ }
  }
  leave() {
    this.sec = 'room'; this.pose = POSES.room; this.grip = null; this.knifeHeld = false; this.spinDrag = null;
    try { this.hum?.stop(); } catch { /* already stopped */ }
    this.hum = null;
    for (const a of this.anchors) a.el.remove();
    this.anchors = [];
  }
  /** dev / screenshots: skip the flights (software GL runs a few frames a second) */
  settle() {
    this.camP.copy(this.pose.pos); this.camL.copy(this.pose.look); this.camF = this.pose.fov;
    for (let n = 0; n < 3; n++) for (const f of this.frames) if (f.fl) { f.fl.t = f.fl.dur; this.flight(f.o.g, f.fl, 0); const d = f.fl.done; f.fl = null; d?.(); }
    this.camP.copy(this.pose.pos); this.camL.copy(this.pose.look); this.camF = this.pose.fov;
    this.lidK = this.lidWant = this.sec === 'hive' || !!this.out ? 1 : 0;
  }
  frame(aspect: number, portrait: boolean) {
    const c = this.cam;
    c.aspect = aspect;
    c.fov = portrait ? Math.min(92, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camF / 2)) / aspect)) * 0.95) : this.camF;
    c.updateProjectionMatrix();
  }
  /** step a flight; true when it has landed */
  private flight(o: THREE.Object3D, fl: Flight, dt: number): boolean {
    fl.t = Math.min(fl.dur, fl.t + dt);
    const k = ease(fl.t / fl.dur);
    o.position.lerpVectors(fl.p0, fl.p1, k);
    o.position.y += Math.sin(Math.PI * k) * fl.arc;
    o.quaternion.slerpQuaternions(fl.q0, fl.q1, k);
    return fl.t >= fl.dur;
  }

  // ================================================================== the frame
  update(dt: number, t: number, full: boolean) {
    this.t = t;
    dt = Math.min(dt, 0.1);
    for (const tb of this.tubes) {
      if (tb.flick <= 0 && Math.random() < dt * 0.02) tb.flick = 0.12 + Math.random() * 0.25;
      tb.flick = Math.max(0, tb.flick - dt);
      const k = tb.flick > 0 ? (Math.sin(t * 60 + tb.seed) > 0 ? 0.3 : 1) : 0.97 + Math.sin(t * 100 + tb.seed) * 0.03;
      tb.light.intensity = tb.base * k;
      tb.mat.color.setRGB(1.0 * (0.3 + 0.9 * k), 0.97 * (0.3 + 0.9 * k), 0.92 * (0.3 + 0.9 * k));
      tb.shaft.u.uInt.value = 0.016 * k;
    }
    this.leds.update(t);
    if (full) this.dress.update(t);
    if (this.dirty) this.refresh();
    const s = hive();
    for (const h of this.hots) {
      if (h.key === 'hive') h.off = this.sec === 'hive';
      else if (h.key.startsWith('frame:')) h.off = this.sec !== 'hive' || this.lidK < 0.8 || !!this.out;
      else if (h.key === 'knife') h.off = this.sec !== 'bench';
      else if (h.key === 'queen') h.off = this.sec !== 'bench' || this.out?.mode !== 'stand' || !this.out.o.queens.visible;
    }
    // ---- the lid: off in close, or while a frame is out
    this.lidWant = this.sec === 'hive' || !!this.out ? 1 : 0;
    const was = this.lidK;
    this.lidK = damp(this.lidK, this.lidWant, 3.2, dt);
    if (was < 0.05 && this.lidK >= 0.05) { gameSound('metal_clank', 0.3, 0.8); gameSound('wood_creak', 0.25, 1.4); }
    if (was > 0.95 && this.lidK <= 0.95) gameSound('wood_creak', 0.2, 1.2);
    if (was < 0.95 && this.lidK >= 0.95 && this.lidWant === 0) gameSound('metal_clank', 0.3, 0.7);
    const lk = ease(Math.min(1, this.lidK * 1.05));
    const ly = (this.hv.lid.userData.y as number) ?? this.topY + 0.008;
    this.hv.lid.position.set(-0.42 * lk, ly + (0.3 - ly) * lk + Math.sin(Math.PI * lk) * 0.3, 0.05 * lk);
    this.hv.lid.rotation.set(0, 0, 1.2 * lk);
    // ---- the colony's instruments
    this.hv.syrup.scale.y = damp(this.hv.syrup.scale.y, Math.max(0.04, s.food), 2, dt);
    const honey = s.frames.reduce((a, b) => a + b, 0) / FRAMES;
    this.hv.needle.rotation.z = damp(this.hv.needle.rotation.z, 2.2 - 4.4 * honey, 3, dt);
    this.hv.health.rotation.z = damp(this.hv.health.rotation.z, 2.0 - 2.0 * s.health + Math.sin(t * 7) * 0.01, 3, dt);
    this.hv.mood.rotation.z = damp(this.hv.mood.rotation.z, -2.0 + 2.0 * s.mood + Math.sin(t * 5) * 0.01, 3, dt);
    // ---- frames in flight, the one on the stand, the one in the extractor
    for (const f of this.frames) if (f.fl && this.flight(f.o.g, f.fl, dt)) { const d = f.fl.done; f.fl = null; d?.(); }
    const o = this.out;
    if (o?.mode === 'stand') {
      if (this.knifePass >= 0) {
        this.knifePass += dt;
        const k = this.knifePass / 2.2, stroke = Math.min(2, Math.floor(k * 3)), kk = (k * 3) % 1;
        const p = new THREE.Vector3(STAND.x - 0.03, STAND.y + FRAME.ch / 2 - 0.006 - kk * FRAME.ch, STAND.z - FRAME.cw / 2 + FRAME.cw * (0.2 + stroke * 0.3));
        this.knife.position.copy(p); this.knife.rotation.set(0.15, -L, 0);
        this.cutAt(p);
        if (k >= 1) { this.knifePass = -1; this.restKnife(); gameSound('metal_clank', 0.2, 1.6); if (this.readyT < 0) this.readyT = 0.6; }
      }
      if (this.readyT >= 0 && !this.knifeHeld && this.knifePass < 0) { this.readyT -= dt; if (this.readyT <= 0) { this.readyT = -1; this.toExtractor(o); } }
    }
    this.scrapeT -= dt; this.ratchetT -= dt;
    // ---- the extractor: the crank drives the basket three to one; enough turns and the honey runs
    if (!this.spinDrag) { this.crankA += this.crankV * dt; if (o?.mode === 'spin') this.spinAcc += Math.abs(this.crankV) * dt * 3; this.crankV = damp(this.crankV, 0, 1.4, dt); }
    this.crank.rotation.y = this.crankA;
    this.basket.rotation.y = this.crankA * 3;
    const spinning = o?.mode === 'spin' && this.spunT < 0;
    if (spinning) {
      const k = Math.min(1, this.spinAcc / SPIN_NEED);
      this.gateFill = damp(this.gateFill, k, 4, dt);
      this.gateStream.visible = k > 0.08;
      if (Math.random() < dt * 3 * k) gameSound('drip', 0.2, 0.8 + Math.random() * 0.4);
      if (k >= 1) {
        const n = extract(o.i);
        fillComb(o.o.comb, 0.04, 0);
        this.float(new THREE.Vector3(EXT.x - ER - 0.07, 0.42, EXT.z), '+' + n);
        gameSound('pour', 0.45, 0.9); gameSound('glass_clink', 0.4, 1.0);
        this.spunT = 1.6;
      }
    } else this.gateStream.visible = false;
    if (this.spunT >= 0) { this.spunT -= dt; if (this.spunT < 0 && o?.mode === 'spin') this.home(o); }
    this.gateJar.fill.scale.y = Math.max(0.02, this.gateFill);
    // ---- the knife held, wax curls and honey drops falling into the pan
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.life -= dt;
      if (b.life <= 0) { b.m.removeFromParent(); this.bits.splice(i, 1); continue; }
      if (b.m.position.y > b.floor) {
        b.v.y -= 2.4 * dt; b.v.multiplyScalar(Math.exp(-dt * 2));
        b.m.position.addScaledVector(b.v, dt);
        b.m.rotation.x += dt * 4;
        if (b.m.position.y <= b.floor) { b.m.position.y = b.floor; b.m.position.x = Math.max(STAND.x - 0.16, Math.min(STAND.x + 0.16, b.m.position.x)); }
      }
    }
    // ---- the syrup jar's trip: to the feeder, tipped, pouring, back
    const jg = this.syrupJar.g;
    if (this.jarFl && this.flight(jg, this.jarFl, dt)) { const d = this.jarFl.done; this.jarFl = null; d?.(); }
    if (this.jarMode === 'pour') {
      this.jarT += dt;
      const mouth = jg.localToWorld(this.v.set(0, 0.2, 0));
      const end = this.feederW.clone().add(this.v2.set(0, 0.02, 0));
      this.stream.visible = true;
      this.stream.position.lerpVectors(mouth, end, 0.5);
      this.stream.scale.set(1, Math.max(0.01, mouth.distanceTo(end)), 1);
      this.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mouth.clone().sub(end).normalize());
      this.syrupJar.fill.scale.y = Math.max(0.25, 1 - this.jarT * 0.25);
      if (this.jarT > 1.6) { this.stream.visible = false; this.jarBack(); }
    } else { this.stream.visible = false; this.syrupJar.fill.scale.y = damp(this.syrupJar.fill.scale.y, 1, 0.3, dt); }
    // ---- the bunch: carried, flying, lying on the board (the bees on it) and wilting away
    const B = this.bunch;
    if (B) {
      if (B.fl && this.flight(B.g, B.fl, dt)) { const d = B.fl.done; B.fl = null; d?.(); }
      if (B.mode === 'lie') { B.t += dt; if (B.t > 24) { const k = Math.max(0, 1 - (B.t - 24) / 2); B.g.scale.setScalar(k); if (k <= 0) { B.g.removeFromParent(); this.bunch = null; this.swarm.targets[this.swarm.targets.length - 1].w = 0; } } }
      else if (B.mode === 'back') { B.t += dt; B.g.scale.setScalar(Math.max(0, 1 - B.t * 2)); if (B.t > 0.5) { B.g.removeFromParent(); this.bunch = null; } }
    }
    // ---- the bed: the heads open with the bloom and nod in the lamps' warmth
    for (const h of this.bed.heads) {
      const k = 0.35 + 0.65 * Math.min(1, this.bloomK * 1.1 + h.k * 0.1);
      h.o.scale.setScalar(damp(h.o.scale.x, k, 1.5, dt));
      h.o.rotation.z = ((h.o.userData.rz as number) ?? 0) + Math.sin(t * 0.6 + h.k * 9) * 0.04 - (1 - this.bloomK) * 0.35;
    }
    // ---- the smoker's bellows
    this.puffT = Math.max(0, this.puffT - dt);
    const pk = this.puffT > 0 ? Math.sin((1 - this.puffT / 0.45) * Math.PI) : 0;
    this.bellows.scale.x = 1 - pk * 0.55;
    if (this.puffT <= 0 && Math.random() < dt * 0.6) { const sp = this.smoker.localToWorld(this.v.set(-0.02, 0.29, 0)); this.puffs.emit(sp, this.v2.set(-0.03, 0.06, 0), { life: 3, s0: 0.01, s1: 0.06, color: 0x3a3a36, rise: 0.04 }); }
    // ---- the bees
    const sw = this.swarm;
    sw.calm = calmNow();
    this.angryT = Math.max(0, this.angryT - dt);
    if (this.angryT <= 0 && sw.mob && o?.mode !== 'lift') sw.mob = null;
    sw.update(dt, t);
    if (!full) return;
    this.puffs.update(dt, this.cam, () => 1);
    const L1 = this.tubes[0].light;
    this.dust.update(t, L1.position, this.v.set(0, -1, 0), Math.cos(1.0), Math.cos(0.4), 3.2, new THREE.Color(0xfff0dc), 0.14);
    const G = this.growL[0];
    this.pollen.update(t, G.position, this.v.set(0, -1, 0), Math.cos(1.1), Math.cos(0.5), 2.4, new THREE.Color(0xffd890), 0.3);
    this.placeNums(dt);
    // ---- camera
    this.ptrS.x = damp(this.ptrS.x, this.ptr.x, 3, dt); this.ptrS.y = damp(this.ptrS.y, this.ptr.y, 3, dt);
    const goal = this.pose;
    const k = 1 - Math.exp(-dt * 4.5);
    this.camP.lerp(goal.pos, k); this.camL.lerp(goal.look, k); this.camF += (goal.fov - this.camF) * k;
    const par = this.grip ? 0 : this.sec === 'room' ? 1 : 0.2;
    this.cam.position.set(this.camP.x - this.ptrS.x * 0.18 * par + Math.sin(t * 0.27) * 0.008, this.camP.y + this.ptrS.y * 0.06 * par + Math.sin(t * 0.39) * 0.005, this.camP.z);
    this.cam.lookAt(this.v.set(this.camL.x + this.ptrS.x * 0.3 * par, this.camL.y - this.ptrS.y * 0.12 * par, this.camL.z));
    this.cam.updateMatrixWorld();
  }
}
