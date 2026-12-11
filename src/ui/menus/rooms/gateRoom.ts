// THE GATE ROOM (round 34): hidden at the start, opened by the third contract tier or the lattice's Gate Room node
// (src/game/labUnlocks.ts 'gate'). An eye-level machine hall in the facility's green and yellow kit, bright under
// three troughs, built round three machines, each pressed, pulled, dragged and plugged:
//   back wall    THE GATE: a copper-wound coil ring on a hazard-striped plinth between two green yokes, a membrane
//                in the ring tinted by the level it is tuned to, and over it the DESTINATION DRUM (a ten-faced enamel
//                drum, one level a face). The console in front: drag the hand wheel (or ← →) and the drum turns a level
//                at a time; four nixie counters under their icons (map, lens, flask, dossier) read the level's survey,
//                scans, samples and codex work as n / N, the gauge the whole; the green lamp lights only for a level
//                that is fully researched (src/game/gate.ts: the bar is hard). Pull the ENGAGE lever: the ring spins
//                up, arcs jump the coils and the exit door is retuned (a sealed level throws the lever back). The
//                patch cord: in the DOOR jack the tune is the door's alone, in the PORTAL jack the first portal of a
//                run goes there too.
//   left wall    THE SWITCHBOARD (co-op): eight public lines (a lamp and a player count each, from the relay's list and
//                Steam's lobbies, src/net/lobby.ts), four friends' lines, five code wheels and a DIAL key for a room
//                code, a key switch (public / friends) and the red HOST plug, the magneto crank (ring the exchange
//                again), the telephone (rings for a Steam invite) and the radio on top (call friends through Steam).
//   right wall   THE TROPHY CABINET: a glass-fronted walnut case of 140 cubbies, every Steam achievement standing in
//                one as its 3D trophy (rooms/trophies.ts), iron grey until earned, a lamp over each earned one, a
//                nixie count on the cornice. Press a cubby: the trophy comes off its mount to the glass, turning,
//                its name and line floating beside it (← → ↑ ↓ along the shelves, Esc back).
import * as THREE from 'three';
import type { FMats } from '../scene/pixtex';
import { Dust, shaftMesh, Arcs } from '../scene/fx';
import type { Hot, StageRoom, Grade } from '../monitor/stage';
import { FacetBuilder, at, cbox, prism, lathe, hull, tube, bolt, C, LedBank, blink, slab, glowCard, uiSound, gameSound, Wobble } from '../monitor/props';
import { band } from '../scene/facet';
import { grime } from './research';
import { Dresser } from './dress';
import { Vault } from './vault';
import { mxIcon, type IconKind } from '../../machine/decor';
import { gateLevels, gateState, tuneGate, HOME_ZONE, type LevelResearch } from '../../../game/gate';
import { listLines, inviteFriends, onInvite, takeInvite, relayUrl, type Line } from '../../../net/lobby';
import { steamAchList } from '../../../platform/steam';
import { trophyModel, lockTrophy, addMount } from './trophies';
import type { SteamAchDef } from '../../../platform/achievementDefs';
import { bus } from '../../../core/events';
import './gate.css';

const W = 3.6, BACK = -3.2, FRONT = 3.0, H = 3.4, L = Math.PI / 2;
const RING = new THREE.Vector3(0, 1.64, BACK + 0.5), R = 0.95;
const CON_Z = -1.3, BY = 1.08;
/** the destination drum, set in the middle of the console's instrument bridge */
const DRUM = new THREE.Vector3(0, BY + 0.03, CON_Z - 0.2), FACES = 10, DR = 0.1, STEP = (Math.PI * 2) / FACES;
/** the console's sloped panel: local x along the desk, y up the slope, z out of the panel */
const PM = at(0, 0.76, CON_Z + 0.07, -1.19);
const BOARD_Z = -0.95;
/** the switchboard on the left wall (local +z into the room, +x toward the back wall = screen right) */
const BM = at(-W, 0, BOARD_Z, 0, L);
const COLS = 14, ROWS = 10, CW = 0.15, CH = 0.165, CD = 0.17, CAB_Y = 0.8, CAB_Z = -0.75, TS = 0.112;
/** the trophy cabinet on the right wall (local +z into the room, +x toward the front = screen right) */
const CM = at(W, 0, CAB_Z, 0, -L);
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
const T = (m: THREE.Matrix4, n: THREE.Matrix4) => m.clone().multiply(n);
const P3 = (m: THREE.Matrix4, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m);
type Pose = { pos: THREE.Vector3; look: THREE.Vector3; fov: number };
const P = (p: [number, number, number], l: [number, number, number], fov = 52): Pose => ({ pos: new THREE.Vector3(...p), look: new THREE.Vector3(...l), fov });
type Sec = 'room' | 'dial' | 'board' | 'cabinet';
const POSES: Record<Sec, Pose> = {
  room: P([0, 1.72, 2.55], [0, 1.42, -2.2], 56),
  dial: P([0, 1.98, 0.45], [0, 0.78, -2.4], 52),
  board: P([-0.9, 1.72, BOARD_Z], [-W, 1.62, BOARD_Z], 62),
  cabinet: P([1.0, 1.78, CAB_Z], [W, 1.72, CAB_Z], 58),
};
const HIT = new THREE.MeshBasicMaterial({ visible: false });
/** the invisible hit boxes round merged props (they live in the scene so their matrices stay current) */
let hitRoot: THREE.Group | null = null;
function hitBox(w: number, h: number, d: number, m: THREE.Matrix4): THREE.Mesh { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HIT); o.applyMatrix4(m); o.updateMatrixWorld(true); hitRoot?.add(o); return o; }
function canvasTex(w: number, h: number) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { cv, ctx, tex };
}
const FONT = (px: number) => `${px}px Alagard, serif`;
/** a nixie tube's face: the honeycomb anode, the digits burning orange */
function drawNixie(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, on = true) {
  ctx.fillStyle = '#120a06'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(150,96,48,0.32)'; ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 7) for (let x = (y / 7) % 2 ? 4 : 0; x < w; x += 8) ctx.strokeRect(x + 0.5, y + 0.5, 7, 6);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONT(Math.round(h * 0.62));
  ctx.shadowColor = '#ff5a10'; ctx.shadowBlur = h * 0.2; ctx.fillStyle = on ? '#ff9a3a' : '#3a2214';
  ctx.fillText(text, w / 2, h * 0.56);
  if (on) { ctx.shadowBlur = h * 0.06; ctx.fillStyle = '#fff0c8'; ctx.fillText(text, w / 2, h * 0.56); }
  ctx.shadowBlur = 0;
}
/** a level's colour (the membrane's tint, the drum's stripes) */
function tintOf(key: string): THREE.Color {
  if (key === HOME_ZONE) return new THREE.Color(0x9ad8ff);
  let h = 7; for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return new THREE.Color().setHSL((h % 360) / 360, 0.72, 0.56);
}
const MEM_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const MEM_FS = `uniform float uT; uniform float uK; uniform float uFlash; uniform vec3 uTint; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x);
  float sw = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0 - uT * 2.2);
  float sw2 = 0.5 + 0.5 * sin(a * 5.0 - r * 17.0 + uT * 3.3);
  float core = 1.0 - smoothstep(0.0, 1.0, r);
  float rim = smoothstep(0.8, 0.99, r);
  float v = floor((0.22 + 0.55 * sw * core + 0.4 * sw2 * core * core + 0.55 * rim) * 7.0) / 7.0;
  vec3 c = uTint * v * (0.3 + 1.1 * uK) + vec3(1.0, 0.98, 0.9) * uFlash * (0.4 + core);
  gl_FragColor = vec4(c, 1.0);
}`;

interface Cubby { i: number; def: SteamAchDef & { at: number }; holder: THREE.Group; base: THREE.Vector3; root: THREE.Group | null; led: ReturnType<LedBank['add']>; k: number }
interface Jack { p: THREE.Vector3; led: ReturnType<LedBank['add']>; line: Line | null }
type Led = ReturnType<LedBank['add']>;

export class GateRoom implements StageRoom {
  id = 'gate';
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(56, 16 / 9, 0.03, 40);
  hots: Hot[] = [];
  grade: Grade = { exposure: 1.6, lift: [0.92, 0.97, 1.04], gain: [1.08, 1.03, 0.95], vig: 0.4, sat: 1.14, contrast: 1.12, haze: 0.2, hazeColor: 0x5a7a90, ao: 0.85, scatter: 0.45, bounce: 0.26, shafts: [new THREE.Vector3(0, H - 0.45, 0.5), new THREE.Vector3(-2.3, H - 0.45, -0.9), new THREE.Vector3(2.3, H - 0.45, -0.9)], shaftK: 0.5, shaftColor: 0xdce8ff };
  deco = new THREE.Group();
  floor = { minX: -W + 1.1, maxX: W - 1.1, minZ: 0.6, maxZ: 2.4, y: 0 };
  surfaces: { minX: number; maxX: number; minZ: number; maxZ: number; y: number }[] = [];
  guideSpot = { pos: new THREE.Vector3(2.05, 0, -2.4), look: new THREE.Vector3(0, 1.4, 1.2) };
  actions: { key: string; label: string; run: () => void }[] = [
    { key: 'dial', label: 'Tuner', run: () => this.focus('dial') },
    { key: 'lines', label: 'Lines', run: () => this.focus('board') },
    { key: 'trophies', label: 'Trophies', run: () => this.focus('cabinet') },
  ];
  /** title.ts: the stage's projection and its pointer ray; host / join hand-offs (the intake runs there) */
  project?: (p: THREE.Vector3) => { x: number; y: number } | null;
  rayAt?: (x: number, y: number) => THREE.Ray | null;
  onHost?: (pub: boolean) => void;
  onJoin?: (l: Line) => void;
  layer: HTMLElement = document.createElement('div');
  sec: Sec = 'room';
  private mats: FMats;
  private leds = new LedBank(420);
  private dress!: Dresser;
  private vault!: Vault;
  private arcs = new Arcs(14);
  private dust: Dust;
  private hemi = new THREE.HemisphereLight(0xc8d4e0, 0x4a4038, 1.15);
  private tubes: { light: THREE.SpotLight; mat: THREE.MeshBasicMaterial; base: number; seed: number; flick: number; shaft: ReturnType<typeof shaftMesh> }[] = [];
  // ---- the gate
  private ring = new THREE.Group();
  private ringA = 0; private ringV = 0.08;
  private memU = { uT: { value: 0 }, uK: { value: 0.2 }, uFlash: { value: 0 }, uTint: { value: new THREE.Color(0x9ad8ff) } };
  private gateL = new THREE.PointLight(0x9ad8ff, 3, 6, 1.5);
  private gateSpot = new THREE.SpotLight(0xe8f0ff, 24, 6.5, 0.55, 0.7, 1.4);
  private surge = 0; private deny = 0;
  private drum = new THREE.Group();
  private faces: { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; j: number }[] = [];
  private turns = 0; private drumA = 0;
  private levels: LevelResearch[] = [];
  private sel = 0;
  private nixies: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; cv: HTMLCanvasElement }[] = [];
  private needle = new THREE.Group(); private needleA = 0;
  private wheel = new THREE.Group(); private wheelA = 0; private wheelC = new THREE.Vector3();
  private spin = { on: false, a: 0, acc: 0 };
  private lever = new THREE.Group(); private leverT = -1;
  private plug = new THREE.Group(); private plugCord: THREE.Mesh;
  private jackDoor = new THREE.Vector3(0.1, 0.06, 0); private jackPortal = new THREE.Vector3(0.3, 0.06, 0);
  private plugP = new THREE.Vector3(0.1, 0.06, 0); private plugFrom = new THREE.Vector3(); private plugTo = new THREE.Vector3(); private plugK = 1;
  private lampOpen!: Led; private lampSealed!: Led; private lampTuned!: Led; private lampPortal!: Led;
  private pillarLamps: Led[] = [];
  // ---- the switchboard
  private board = new THREE.Group();
  private pub: Jack[] = []; private fr: Jack[] = [];
  private lines: Line[] = []; private relayOk = false; private steamOk = false; private ringing = false; private linesAt = 0;
  private strip!: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; cv: HTMLCanvasElement };
  private wheels: { g: THREE.Group; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; a: number; want: number }[] = [];
  private code: string[] = ['', '', '', '', '']; private cur = 0;
  private codeJack = new THREE.Vector3(); private hostJack = new THREE.Vector3();
  private op = new THREE.Group(); private opCord: THREE.Mesh; private opRest = new THREE.Vector3(); private opFrom = new THREE.Vector3(); private opTo = new THREE.Vector3(); private opK = 1; private opHold = 0; private opDone: (() => void) | null = null;
  private hostPlug = new THREE.Group();
  private pubMode = true; private keyG = new THREE.Group(); private keyA = 0.6;
  private dialKey = new THREE.Group(); private dialT = 0;
  private crank = new THREE.Group(); private crankV = 0;
  private handset = new THREE.Group(); private handW = new Wobble(260, 7); private ringT = 0;
  private radioBtn = new THREE.Group(); private radioT = 0;
  private lampRelay!: Led; private lampRelayBad!: Led; private lampSteam!: Led; private lampCall!: Led; private lampPub!: Led; private lampFriends!: Led;
  private invite: Line | null = null;
  private boardL = new THREE.SpotLight(0xffe2b8, 5, 3.6, 0.85, 0.6, 1.5);
  // ---- the trophy cabinet
  private cab = new THREE.Group();
  private cubbies: Cubby[] = [];
  private tq: number[] = [];
  private doors: THREE.Group[] = []; private doorK = 0;
  private counter!: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; cv: HTMLCanvasElement };
  private picked = -1; private hovered = 0;
  private pickL = new THREE.SpotLight(0xfff0d8, 0, 2.4, 0.45, 0.5, 1.4);
  private cabL = new THREE.SpotLight(0xffe0b0, 11, 5.0, 0.75, 0.6, 1.4);
  private fills = [new THREE.PointLight(0xffe2c0, 2.4, 5.5, 1.5), new THREE.PointLight(0xffe2c0, 2.4, 5.5, 1.5), new THREE.PointLight(0xd8e4ff, 2.6, 5, 1.5)];
  // ---- words, camera
  private words = document.createElement('div');
  private anchors: { el: HTMLElement; p: THREE.Vector3; dx: number; dy: number; align: 'l' | 'r' | 'c' }[] = [];
  private pose: Pose = POSES.room; private camP = POSES.room.pos.clone(); private camL = POSES.room.look.clone(); private camF = POSES.room.fov;
  private ptr = new THREE.Vector2(); private ptrS = new THREE.Vector2();
  private v = new THREE.Vector3();
  private t = 0;
  private entered = false;
  private hits = new THREE.Group();
  private halo!: THREE.Mesh;

  constructor(mats: FMats) {
    this.mats = mats;
    const S = this.scene;
    S.background = new THREE.Color(0x000000);
    this.dust = new Dust(220, new THREE.Box3(new THREE.Vector3(-W + 0.4, 0.2, BACK + 0.4), new THREE.Vector3(W - 0.4, H - 0.3, FRONT - 0.6)));
    hitRoot = this.hits; this.hits.name = 'hits';
    this.plugCord = new THREE.Mesh(new THREE.BufferGeometry(), mats.rubber);
    this.opCord = new THREE.Mesh(new THREE.BufferGeometry(), mats.rubber);
    S.add(this.shell(), this.fixtures(), this.gate(), this.console(), this.switchboard(), this.cabinet(), this.dressing(), this.leds.mesh, this.arcs.lines, this.dust.points, this.deco, this.hemi, this.hits);
    hitRoot = null;
    this.deco.name = 'deco';
    this.cam.position.copy(this.camP); this.cam.lookAt(this.camL);
    this.layer.className = 'gt';
    this.words.className = 'gt-words';
    this.layer.append(this.words);
    onInvite((l) => { this.invite = l; this.ringT = 0; });
    bus.on('gateTuned', () => this.refreshTune());
    this.levels = gateLevels();
    const d = gateState().dest;
    this.sel = Math.max(0, this.levels.findIndex((q) => q.key === (d ?? HOME_ZONE)));
    this.paintSel();
    this.refreshTune(true);
    this.paintLines();
    this.paintCode();
  }

  // ================================================================== the shell
  private shell(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    slab(b, 'floor', -W, W, -0.1, 0, BACK - 0.2, FRONT, 0x8c9088, 0.004, 0.8);
    slab(b, 'concrete', -W, W, H, H + 0.12, BACK - 0.2, FRONT, 0x4a4c48);
    for (let x = -W + 0.6; x < W; x += 0.6) b.add('metal', cbox(0.05, 0.12, FRONT - BACK, 0.006), 0x3a3c3a, at(x, H - 0.06, (FRONT + BACK) / 2));
    const wall = (x0: number, x1: number, z0: number, z1: number) => { slab(b, 'paint', x0, x1, 0, 1.2, z0, z1, 0x56623f, 0.004, 0.5); slab(b, 'concrete', x0, x1, 1.2, H, z0, z1, 0xaca89c); };
    wall(-W, W, BACK - 0.2, BACK); wall(-W - 0.2, -W, BACK, FRONT); wall(W, W + 0.2, BACK, FRONT); wall(-W, W, FRONT, FRONT + 0.2);
    const rail = (x0: number, x1: number, z0: number, z1: number) => { slab(b, 'paint', x0, x1, 1.18, 1.24, z0, z1, 0xd8b030, 0.008); slab(b, 'rubber', x0, x1, 0, 0.1, z0, z1, 0x222222, 0.006); };
    rail(-W, -1.75, BACK, BACK + 0.03); rail(1.75, W, BACK, BACK + 0.03);
    rail(-W, -W + 0.03, BACK, FRONT); rail(W - 0.03, W, BACK, FRONT);
    // the gate bay: a riveted steel recess in the back wall, chevrons up its sides and over its mouth
    slab(b, 'metal', -1.7, 1.7, 0, 3.32, BACK, BACK + 0.06, 0x4e5658, 0.004, 0.6);
    for (let x = -1.6; x <= 1.61; x += 0.4) b.add('metal', cbox(0.02, 3.28, 0.012, 0.004), 0x3a4042, at(x, 1.66, BACK + 0.065));
    for (let y = 0.5; y < 3.3; y += 0.62) b.add('metal', cbox(3.36, 0.02, 0.012, 0.004), 0x3a4042, at(0, y, BACK + 0.065));
    for (let x = -1.6; x <= 1.61; x += 0.4) for (let y = 0.12; y < 3.3; y += 0.31) b.add('chrome', bolt(0.012, 0.008), 0xb8bcb8, at(x, y, BACK + 0.068, L));
    for (const s of [-1, 1]) b.add('hazard', cbox(0.12, 3.32, 0.03, 0.006), 0xffffff, at(s * 1.78, 1.66, BACK + 0.02), { rep: 0.3 });
    
    // a grated floor plate under the gate, the hazard apron in front of it, a worn path from the door to the console
    b.add('metal', cbox(3.0, 0.02, 1.5, 0.006), 0x6a6e6a, at(0, 0.01, BACK + 0.8), { rep: 0.12 });
    for (let x = -1.4; x <= 1.41; x += 0.1) b.add('metal', cbox(0.012, 0.022, 1.46, 0.003), 0x3a3e3c, at(x, 0.012, BACK + 0.8));
    b.add('hazard', cbox(3.0, 0.006, 0.12, 0.002), 0xffffff, at(0, 0.024, BACK + 1.6), { rep: 0.25 });
    b.add('rust', cbox(0.4, 0.012, 0.4, 0.003), 0x9a8a78, at(-1.9, 0.004, 1.2));
    g.add(b.build(this.mats));
    const gw = grime(3.4, 3.3, 23, 0.35); gw.position.set(0, 1.65, BACK + 0.07); g.add(gw);
    const lw = grime(FRONT - BACK, 1.2, 77, 0.22); lw.rotation.y = L; lw.position.set(-W + 0.012, 0.6, (BACK + FRONT) / 2); g.add(lw);
    const rw = grime(FRONT - BACK, 1.2, 91, 0.22); rw.rotation.y = -L; rw.position.set(W - 0.012, 0.6, (BACK + FRONT) / 2); g.add(rw);
    const fl = grime(6.0, 5.6, 13, 0.38); fl.rotation.x = -L; fl.position.set(0, 0.004, -0.2); g.add(fl);
    return g;
  }

  // ================================================================== light: troughs with cones, the bright work lights
  private fixtures(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const rows: [number, number, boolean][] = [[0, 0.5, true], [-2.3, -0.9, false], [2.3, -0.9, false], [0, 2.3, false]];
    rows.forEach(([x, z, shadow], i) => {
      const y = H - 0.5;
      b.add('enamel', hull([[x - 0.75, 0, z - 0.14], [x + 0.75, 0, z - 0.14], [x - 0.75, 0, z + 0.14], [x + 0.75, 0, z + 0.14], [x - 0.78, -0.1, z - 0.19], [x + 0.78, -0.1, z - 0.19], [x - 0.78, -0.1, z + 0.19], [x + 0.78, -0.1, z + 0.19]]), 0xd8d4c4, at(0, y + 0.1, 0));
      for (const dx of [-0.6, 0.6]) b.add('metal', prism(0.005, 0.4, 4), C.dark, at(x + dx, y + 0.3, z));
      const mat = new THREE.MeshBasicMaterial({ color: 0xf2f6ff, toneMapped: false });
      for (const dz of [-0.06, 0.06]) { const tg = prism(0.016, 1.42, 6); tg.rotateZ(L); const m = new THREE.Mesh(tg, mat); m.position.set(x, y + 0.035, z + dz); m.userData.noGlow = true; g.add(m); }
      const Ls = new THREE.SpotLight(0xe8f0ff, 0, 8.5, 1.05, 0.9, 1.45);
      Ls.position.set(x, y, z); Ls.target.position.set(x, 0, z + 0.05);
      if (shadow) { Ls.castShadow = true; Ls.shadow.mapSize.set(1024, 1024); Ls.shadow.camera.near = 0.2; Ls.shadow.camera.far = 4.5; Ls.shadow.bias = -0.0006; Ls.shadow.normalBias = 0.02; }
      g.add(Ls, Ls.target);
      const sh = shaftMesh(10);
      sh.mesh.position.set(x, y - 0.02, z); sh.mesh.scale.set(1.0, (y - 0.1) * 0.92, 0.7); sh.u.uColor.value.setHex(0xcfe0ff); sh.u.uInt.value = 0.018;
      g.add(sh.mesh);
      this.tubes.push({ light: Ls, mat, base: shadow ? 40 : 26, seed: i * 3.7, flick: 0, shaft: sh });
      const pool = glowCard(2.4, 2.8, 0xdfe8ff, 0.05); pool.rotation.x = -L; pool.position.set(x, 0.005, z); g.add(pool);
    });
    g.add(b.build(this.mats, { cast: false }));
    // a work light raking the gate from the ceiling, the switchboard's gooseneck, the cabinet's wash
    this.gateSpot.position.set(0, H - 0.1, -1.55); this.gateSpot.target.position.set(0, 1.6, BACK);
    this.boardL.position.copy(P3(BM, 0.72, 2.45, 0.55)); this.boardL.target.position.copy(P3(BM, 0, 1.3, 0.3));
    this.cabL.position.set(W - 1.6, H - 0.15, CAB_Z + 0.1); this.cabL.target.position.set(W, 1.5, CAB_Z);
    this.gateL.position.set(0, RING.y, RING.z + 0.85);
    this.fills[0].position.set(-2.0, 2.5, -0.9); this.fills[1].position.set(2.0, 2.5, -0.6); this.fills[0].intensity = 3.0; this.fills[2].position.set(0, 2.6, BACK + 1.3);
    g.add(...this.fills);
    g.add(this.gateSpot, this.gateSpot.target, this.boardL, this.boardL.target, this.cabL, this.cabL.target, this.gateL, this.pickL, this.pickL.target);
    return g;
  }

  // ================================================================== the gate: the coil ring, its yokes, the membrane, the drum
  private gate(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    // the plinth and the yokes (static), green machine paint, yellow caps, bolted feet
    b.add('concrete', cbox(2.9, 0.3, 1.0, 0.02), 0x8a8a84, at(0, 0.15, RING.z + 0.05));
    b.add('hazard', cbox(2.92, 0.1, 0.02, 0.004), 0xffffff, at(0, 0.2, RING.z + 0.56), { rep: 0.24 });
    for (const s of [-1, 1]) {
      const x = s * 1.26;
      b.add('paint', hull([[x - 0.17, 0.3, RING.z - 0.3], [x + 0.17, 0.3, RING.z - 0.3], [x - 0.17, 0.3, RING.z + 0.32], [x + 0.17, 0.3, RING.z + 0.32], [x - 0.12, 2.22, RING.z - 0.22], [x + 0.12, 2.22, RING.z - 0.22], [x - 0.12, 2.22, RING.z + 0.24], [x + 0.12, 2.22, RING.z + 0.24]]), 0x4e6a48, undefined, { rep: 0.6 });
      b.add('paint', cbox(0.3, 0.08, 0.52, 0.012), 0xd8b030, at(x, 2.26, RING.z + 0.01));
      b.add('metal', cbox(0.06, 1.7, 0.5, 0.008), 0x3a3e40, at(x - s * 0.15, 1.2, RING.z + 0.01));
      for (let y = 0.45; y < 2.15; y += 0.25) for (const dz of [-0.2, 0.22]) b.add('chrome', bolt(0.016, 0.01), 0xc8ccc8, at(x - s * 0.18, y, RING.z + dz, 0, 0, s * L));
      // the arm out to the ring, with its clamp
      b.add('metal', cbox(0.3, 0.16, 0.22, 0.02), 0x5a6264, at(s * 1.06, RING.y, RING.z));
      b.add('brass', prism(0.05, 0.26, 8), 0xc89a48, at(s * 1.08, RING.y, RING.z, L));
      // feet bolts and cable glands
      for (const dz of [-0.24, 0.26]) b.add('metal', bolt(0.03, 0.02), 0x8a8e8a, at(x, 0.3, RING.z + dz));
      b.add('rubber', tube([[x, 2.05, RING.z - 0.24], [x + s * 0.1, 2.45, RING.z - 0.3], [x + s * 0.4, 2.85, BACK + 0.12]], 0.035, 10, 6), 0x1a1a1a);
    }
    g.add(b.build(this.mats));
    // the ring itself turns: a steel band, the green housing, a chrome lip, 24 copper coils, insulator stacks
    const rb = new FacetBuilder();
    rb.add('metal', band(R, R, 0.34, 0.15, 48), 0x5a6264, at(0, 0, 0, L), { rep: 0.4 });
    rb.add('paint', band(R + 0.1, R + 0.1, 0.24, 0.05, 48), 0x4e6a48, at(0, 0, 0, L));
    rb.add('chrome', band(R - 0.09, R - 0.09, 0.38, 0.02, 48), 0xc8ccd0, at(0, 0, 0, L));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const m = at(c * R, s * R, 0, 0, 0, a);
      rb.add('copper', prism(0.1, 0.15, 12), 0xd88a4a, m, { rep: 0.06 });
      for (const dy of [-0.05, 0, 0.05]) rb.add('copper', prism(0.106, 0.012, 12), 0xa8602a, T(m, at(0, dy, 0)));
      const a2 = a + Math.PI / 24, c2 = Math.cos(a2), s2 = Math.sin(a2);
      rb.add('metal', cbox(0.045, 0.06, 0.4, 0.008), 0x2e3234, at(c2 * R, s2 * R, 0, 0, 0, a2));
      rb.add('chrome', bolt(0.012, 0.008), 0xc8ccc8, at(c2 * R, s2 * R, 0.2, L));
      if (i % 3 === 0) {
        const om = at(c * (R + 0.13), s * (R + 0.13), 0, 0, 0, a - L);
        rb.add('enamel', lathe([[0.03, 0], [0.05, 0.02], [0.03, 0.04], [0.05, 0.06], [0.03, 0.08], [0.045, 0.1], [0.02, 0.12], [0, 0.12]], 10), 0xe8e4d8, om);
        rb.add('brass', prism(0.012, 0.04, 6), 0xd8b060, T(om, at(0, 0.14, 0)));
      }
    }
    this.ring.add(rb.build(this.mats));
    this.ring.position.copy(RING);
    g.add(this.ring);
    // the membrane in the ring, and a dark throat behind it
    const mem = new THREE.Mesh(new THREE.CircleGeometry(R - 0.08, 48), new THREE.ShaderMaterial({ uniforms: this.memU, vertexShader: MEM_VS, fragmentShader: MEM_FS }));
    mem.position.set(RING.x, RING.y, RING.z - 0.03); mem.userData.noGlow = true;
    g.add(mem);
    const halo = glowCard(3.0, 3.0, 0x9ad8ff, 0.07); halo.position.set(RING.x, RING.y, RING.z + 0.2); this.halo = halo;
    g.add(halo);
    this.hots.push({ key: 'ring', objs: [hitBox(2.2, 2.2, 0.4, at(RING.x, RING.y, RING.z))], glow: [], label: 'Gate', sub: '', press: () => { if (this.sec !== 'dial') { this.focus('dial'); return; } this.ringV += 1.5; gameSound('holo_on', 0.4); } });
    return g;
  }

  // ================================================================== the console: the wheel, the counters, the lever, the patch cord
  private console(): THREE.Group {
    const g = new THREE.Group();
    const b = new FacetBuilder();
    const z = CON_Z;
    // the desk: green body, a yellow nosing, black kick strip; the panel inset on the slope
    const XW = 0.97;
    b.add('paint', hull([[-XW, 0, z + 0.32], [XW, 0, z + 0.32], [-XW, 0.66, z + 0.32], [XW, 0.66, z + 0.32], [-XW, 0.86, z - 0.18], [XW, 0.86, z - 0.18], [-XW, 0.86, z - 0.34], [XW, 0.86, z - 0.34], [-XW, 0, z - 0.34], [XW, 0, z - 0.34]]), 0x4e6a48, undefined, { rep: 0.6 });
    b.add('paint', cbox(XW * 2 + 0.04, 0.05, 0.06, 0.012), 0xd8b030, at(0, 0.66, z + 0.33));
    b.add('rubber', cbox(XW * 2, 0.1, 0.02, 0.004), 0x1e1e1e, at(0, 0.05, z + 0.33));
    for (const s of [-1, 1]) b.add('paint', cbox(0.04, 0.88, 0.7, 0.008), 0x3e5438, at(s * (XW + 0.02), 0.44, z - 0.01));
    b.add('metal', cbox(1.78, 0.5, 0.012, 0.004), 0x3a3e40, T(PM, at(0, 0, 0.004)), { rep: 0.3 });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.add('chrome', bolt(0.012, 0.008), 0xc8ccc8, T(PM, at(sx * 0.86, sy * 0.22, 0.01, L)));
    // the instrument bridge behind the slope
    b.add('paint', cbox(1.72, 0.44, 0.18, 0.014), 0x4e6a48, at(0.0, BY, z - 0.26));
    b.add('paint', cbox(1.76, 0.04, 0.22, 0.01), 0xd8b030, at(0.0, BY + 0.24, z - 0.26));
    b.add('metal', cbox(1.64, 0.36, 0.01, 0.003), 0x2a2e30, at(0, BY, z - 0.168));
    // ---- the destination drum in the middle of the bridge: ten painted enamel faces, toothed brass end wheels, a hood
    {
      const D = DRUM, fz = z - 0.168;
      b.add('paint', cbox(0.62, 0.035, 0.16, 0.008), 0xd8b030, at(D.x, D.y + DR + 0.04, fz + 0.06));
      b.add('metal', cbox(0.6, 0.03, 0.14, 0.008), 0x3a4042, at(D.x, D.y - DR - 0.035, fz + 0.05));
      for (const s of [-1, 1]) { b.add('metal', cbox(0.04, DR * 2 + 0.1, 0.16, 0.008), 0x2e3234, at(D.x + s * 0.29, D.y, fz + 0.05)); b.add('chrome', bolt(0.012, 0.008), 0xc8ccc8, at(D.x + s * 0.29, D.y + DR, fz + 0.132, L)); }
      b.add('enamel', hull([[-0.02, 0, 0], [0.02, 0, 0], [0, -0.03, 0.01], [-0.02, 0, 0.02], [0.02, 0, 0.02]]), 0xc83a2a, at(D.x - 0.25, D.y, fz + 0.13, 0, 0, -L));
      const body = new FacetBuilder();
      body.add('enamel', prism(DR * 0.93, 0.46, 20), 0xcfc4a6, at(0, 0, 0, 0, 0, L));
      for (const s of [-1, 1]) {
        body.add('brass', prism(DR + 0.014, 0.016, 30), 0xd8b060, at(s * 0.24, 0, 0, 0, 0, L));
        for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; body.add('brass', cbox(0.016, 0.014, 0.014, 0.003), 0xb89040, at(s * 0.24, Math.cos(a) * (DR + 0.018), Math.sin(a) * (DR + 0.018), a)); }
      }
      this.drum.add(body.build(this.mats));
      const ap = DR * Math.cos(Math.PI / FACES), sw = 2 * DR * Math.sin(Math.PI / FACES);
      for (let f = 0; f < FACES; f++) {
        const c = canvasTex(512, 72);
        const piv = new THREE.Group(); piv.rotation.x = -f * STEP;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, sw * 1.02), new THREE.MeshStandardMaterial({ map: c.tex, roughness: 0.42, metalness: 0.05 }));
        m.position.z = ap + 0.002;
        piv.add(m); this.drum.add(piv);
        this.faces.push({ tex: c.tex, ctx: c.ctx, j: -1 });
      }
      this.drum.position.copy(D);
      g.add(this.drum);
      this.hots.push({ key: 'drum', objs: [hitBox(0.6, DR * 2 + 0.06, 0.22, at(D.x, D.y, D.z + 0.04))], glow: [], label: 'Destination drum', sub: '', press: () => { if (this.sec !== 'dial') { this.focus('dial'); return; } this.step(1); } });
    }
    // ---- four nixie counters under their icons, two each side of the drum
    const kinds: IconKind[] = ['map', 'lens', 'flask', 'dossier'];
    const NX = [-0.72, -0.47, 0.47, 0.72];
    kinds.forEach((k, i) => {
      const x = NX[i];
      const c = canvasTex(192, 112);
      this.nixies.push(c);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.11), new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false }));
      face.position.set(x, BY + 0.05, z - 0.16); face.userData.noGlow = true; g.add(face);
      b.add('glass', cbox(0.2, 0.12, 0.01, 0.003), 0xffffff, at(x, BY + 0.05, z - 0.152));
      for (const [w, h, dx, dy] of [[0.22, 0.012, 0, 0.066], [0.22, 0.012, 0, -0.066], [0.012, 0.13, 0.106, 0], [0.012, 0.13, -0.106, 0]] as [number, number, number, number][]) b.add('chrome', cbox(w, h, 0.016, 0.003), 0xc8ccd0, at(x + dx, BY + 0.05 + dy, z - 0.15));
      b.add('enamel', prism(0.042, 0.01, 14), 0x1e2624, at(x, BY - 0.12, z - 0.163, L));
      b.add('brass', band(0.043, 0.043, 0.012, 0.006, 14), 0xd8b060, at(x, BY - 0.12, z - 0.162, L));
      const icv = mxIcon(k, 64);
      if (icv) {
        const it = new THREE.CanvasTexture(icv); it.colorSpace = THREE.SRGBColorSpace;
        const ic = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({ map: it, transparent: true, alphaTest: 0.4, toneMapped: false }));
        ic.position.set(x, BY - 0.12, z - 0.155); ic.userData.noGlow = true; g.add(ic);
      }
    });
    // the gauge: a cream face with its red, amber and green arc, a needle, a chrome bezel
    {
      const x = 0, y = BY + 0.36, gz = z - 0.2;
      b.add('metal', cbox(0.08, 0.14, 0.06, 0.008), 0x2e3234, at(x, BY + 0.26, gz - 0.02));
      b.add('metal', prism(0.15, 0.05, 28), 0x2a2e30, at(x, y, gz - 0.03, L));
      const c = canvasTex(128, 128), ctx = c.ctx;
      ctx.fillStyle = '#e8e0c8'; ctx.fillRect(0, 0, 128, 128);
      const arc = (a0: number, a1: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(64, 64, 44, a0, a1); ctx.stroke(); };
      const A = (p: number) => Math.PI * (0.75 + 1.5 * p);
      arc(A(0), A(0.6), '#b8402a'); arc(A(0.6), A(0.97), '#d8a030'); arc(A(0.97), A(1), '#3a9a4a');
      ctx.strokeStyle = '#1a1814'; ctx.lineWidth = 2;
      for (let k = 0; k <= 20; k++) { const a = A(k / 20), r0 = k % 5 ? 50 : 46; ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); ctx.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); ctx.stroke(); }
      c.tex.needsUpdate = true;
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.14, 28), new THREE.MeshStandardMaterial({ map: c.tex, roughness: 0.5 }));
      face.position.set(x, y, gz); g.add(face);
      b.add('chrome', band(0.145, 0.145, 0.03, 0.02, 28), 0xc8ccd0, at(x, y, gz + 0.003, L));
      b.add('glass', prism(0.14, 0.006, 28), 0xffffff, at(x, y, gz + 0.016, L));
      const nb = new FacetBuilder();
      nb.add('enamel', hull([[-0.006, 0, 0], [0.006, 0, 0], [0, 0.11, 0], [-0.006, 0, 0.004], [0.006, 0, 0.004], [0, 0.11, 0.004]]), 0xc8302a);
      nb.add('brass', prism(0.014, 0.01, 8), 0xd8b060, at(0, 0, 0.004, L));
      this.needle.add(nb.build(this.mats)); this.needle.position.set(x, y, gz + 0.008); g.add(this.needle);
    }
    // ---- the hand wheel: a spoked chrome wheel with a red spinner knob, on a brass boss
    {
      const wb = new FacetBuilder();
      wb.add('chrome', band(0.15, 0.15, 0.03, 0.026, 28), 0xd0d4d8, at(0, 0, 0.05, L));
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; wb.add('chrome', cbox(0.016, 0.15, 0.012, 0.003), 0xc0c4c8, at(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.05, 0, 0, a - L)); }
      wb.add('brass', prism(0.035, 0.06, 12), 0xd8b060, at(0, 0, 0.04, L));
      wb.add('bakelite', lathe([[0.012, 0], [0.018, 0.01], [0.02, 0.05], [0.014, 0.07], [0, 0.072]], 10), 0xa82a1e, at(0.135, 0, 0.065, L));
      this.wheel.add(wb.build(this.mats));
      const wm = T(PM, at(-0.66, 0.0, 0.0));
      this.wheel.applyMatrix4(wm);
      this.wheelC.copy(P3(wm, 0, 0, 0.05));
      b.add('metal', prism(0.06, 0.03, 12), 0x2a2e30, T(wm, at(0, 0, 0.015, L)));
      g.add(this.wheel);
      this.hots.push({ key: 'wheel', objs: [this.wheel], label: 'Hand wheel', sub: '', press: () => { if (this.sec !== 'dial') { this.focus('dial'); return; } this.step(1); } });
    }
    // ---- lamps: OPEN (green), SEALED (red), TUNED (amber), PORTAL (blue); chrome bezels
    const lamp = (x: number, y: number, color: number, size = 0.022): Led => {
      const m = T(PM, at(x, y, 0));
      b.add('chrome', lathe([[size + 0.012, 0], [size + 0.014, 0.012], [size + 0.004, 0.018], [0, 0.018]], 12), 0xc8ccd0, T(m, at(0, 0, 0.004, L)));
      return this.leds.add(P3(m, 0, 0, 0.026), color, { size, level: 0.1, facing: new THREE.Euler(-1.19, 0, 0) });
    };
    this.lampOpen = lamp(-0.36, 0.1, 0x3aff6a, 0.028);
    this.lampSealed = lamp(-0.36, -0.08, 0xff3a1a, 0.028);
    this.lampTuned = lamp(-0.16, 0.1, 0xffb02a);
    this.lampPortal = lamp(-0.16, -0.08, 0x5ac8ff);
    // ---- the patch bay: DOOR and PORTAL jacks (icon badges under them), the plug and its cord from the desk
    {
      const pm = (x: number, y: number) => T(PM, at(x, y, 0));
      b.add('bakelite', cbox(0.34, 0.2, 0.012, 0.004), 0x1a1614, T(PM, at(0.2, 0.02, 0.006)));
      for (const j of [this.jackDoor, this.jackPortal]) {
        b.add('brass', lathe([[0.016, 0], [0.024, 0], [0.024, 0.012], [0.016, 0.014]], 12), 0xd8b060, T(pm(j.x, j.y), at(0, 0, 0.01, L)));
        b.add('rubber', prism(0.014, 0.004, 10), 0x050505, T(pm(j.x, j.y), at(0, 0, 0.014, L)));
      }
      b.add('metal', prism(0.02, 0.012, 10), 0x1a1a1a, T(pm(0.2, -0.2), at(0, 0, 0.006, L)));
      for (const [k, j] of [['door', this.jackDoor], ['bolt', this.jackPortal]] as [IconKind, THREE.Vector3][]) {
        const icv = mxIcon(k, 48);
        if (!icv) continue;
        const it = new THREE.CanvasTexture(icv); it.colorSpace = THREE.SRGBColorSpace;
        const ic = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshBasicMaterial({ map: it, transparent: true, alphaTest: 0.4, toneMapped: false }));
        ic.applyMatrix4(T(PM, at(j.x, j.y - 0.07, 0.014))); ic.userData.noGlow = true; g.add(ic);
      }
      const pb = new FacetBuilder();
      pb.add('brass', lathe([[0.006, -0.02], [0.009, -0.018], [0.009, 0.0], [0.012, 0.0], [0.012, 0.02], [0, 0.02]], 10), 0xe8c070, at(0, 0, 0, L));
      pb.add('bakelite', lathe([[0.016, 0.02], [0.02, 0.03], [0.02, 0.07], [0.012, 0.09], [0, 0.09]], 10), 0xb02a1e, at(0, 0, 0, L));
      this.plug.add(pb.build(this.mats));
      g.add(this.plug, this.plugCord);
      this.hots.push({ key: 'patch', objs: [this.plug, hitBox(0.36, 0.22, 0.05, T(PM, at(0.2, 0.02, 0.02)))], glow: [this.plug], label: 'Patch cord', sub: '', press: () => { if (this.sec !== 'dial') { this.focus('dial'); return; } this.patch(); } });
    }
    // ---- the ENGAGE lever: steel cheeks, a chrome arm, a red ball
    {
      const lm = T(PM, at(0.68, -0.02, 0));
      for (const s of [-1, 1]) b.add('metal', hull([[s * 0.04, -0.12, 0], [s * 0.04, 0.12, 0], [s * 0.04, -0.08, 0.09], [s * 0.04, 0.08, 0.09], [s * 0.05, -0.12, 0], [s * 0.05, 0.12, 0], [s * 0.05, -0.08, 0.09], [s * 0.05, 0.08, 0.09]]), 0x3a3e40, lm);
      b.add('hazard', cbox(0.08, 0.26, 0.004, 0.001), 0xffffff, T(lm, at(0, 0, 0.002)), { rep: 0.1 });
      const lb = new FacetBuilder();
      lb.add('chrome', prism(0.012, 0.26, 8), 0xd0d4d8, at(0, 0, 0.13, L));
      lb.add('bakelite', lathe([[0, -0.035], [0.025, -0.028], [0.035, 0], [0.025, 0.028], [0, 0.035]], 12), 0xc02a1e, at(0, 0, 0.28, L));
      lb.add('brass', prism(0.03, 0.1, 10), 0xd8b060, at(0, 0, 0, 0, 0, L));
      this.lever.add(lb.build(this.mats));
      const piv = new THREE.Group(); piv.applyMatrix4(T(lm, at(0, -0.02, 0.07)));
      piv.add(this.lever);
      g.add(piv);
      this.hots.push({ key: 'lever', objs: [this.lever], label: 'Engage', sub: '', press: () => { if (this.sec !== 'dial') { this.focus('dial'); return; } this.engage(); } });
    }
    // toggles and a few small things on the desk
    for (let i = 0; i < 5; i++) {
      const m = T(PM, at(-0.46 + i * 0.06, -0.2, 0));
      b.add('chrome', lathe([[0.012, 0], [0.012, 0.006], [0.006, 0.01], [0, 0.01]], 8), 0xc8ccd0, T(m, at(0, 0, 0.004, L)));
      b.add('chrome', prism(0.004, 0.04, 6), 0xd0d4d8, T(m, at(0, 0.012, 0.02, 0.5)));
    }
    g.add(b.build(this.mats));
    return g;
  }

  // ================================================================== the switchboard (co-op)
  private switchboard(): THREE.Group {
    const g = this.board;
    const b = new FacetBuilder();
    const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => T(BM, at(x, y, z, rx, ry, rz));
    const wood = 0x7a4a2a, woodD = 0x5a321a;
    // the base cupboard, the desk with its leather, the upper case with curved cheeks
    b.add('wood', cbox(1.6, 0.76, 0.6, 0.012), wood, M(0, 0.38, 0.3), { rep: 0.4 });
    for (const s of [-1, 1]) { b.add('wood', cbox(0.68, 0.56, 0.02, 0.006), woodD, M(s * 0.38, 0.38, 0.605)); b.add('brass', lathe([[0.012, 0], [0.016, 0.01], [0, 0.02]], 8), 0xd8b060, M(s * 0.08, 0.42, 0.615, L)); }
    b.add('wood', cbox(1.68, 0.04, 0.82, 0.01), wood, M(0, 0.78, 0.41));
    b.add('leather', cbox(1.5, 0.006, 0.42, 0.002), 0x2a4a34, M(0, 0.802, 0.5));
    b.add('wood', cbox(1.6, 1.24, 0.36, 0.012), wood, M(0, 1.42, 0.18), { rep: 0.4 });
    for (const s of [-1, 1]) b.add('wood', hull([[s * 0.8, 0.8, 0], [s * 0.85, 0.8, 0], [s * 0.8, 0.8, 0.66], [s * 0.85, 0.8, 0.66], [s * 0.8, 2.08, 0], [s * 0.85, 2.08, 0], [s * 0.8, 2.08, 0.4], [s * 0.85, 2.08, 0.4]]), woodD, BM);
    b.add('wood', cbox(1.74, 0.06, 0.46, 0.012), woodD, M(0, 2.08, 0.2));
    // the jack field: black bakelite in a brass frame
    b.add('bakelite', cbox(1.46, 0.96, 0.02, 0.004), 0x1a1614, M(0, 1.42, 0.37));
    for (const [w, h, x, y] of [[1.5, 0.02, 0, 1.91], [1.5, 0.02, 0, 0.93], [0.02, 1.0, -0.74, 1.42], [0.02, 1.0, 0.74, 1.42], [1.46, 0.012, 0, 1.47], [1.46, 0.012, 0, 1.2]] as [number, number, number, number][]) b.add('brass', cbox(w, h, 0.02, 0.004), 0xc89a48, M(x, y, 0.38));
    const jackAt = (x: number, y: number) => { b.add('brass', lathe([[0.012, 0], [0.02, 0], [0.02, 0.012], [0.012, 0.014]], 12), 0xd8b060, M(x, y, 0.38, L)); b.add('rubber', prism(0.011, 0.004, 10), 0x050505, M(x, y, 0.392, L)); return P3(BM, x, y, 0.392); };
    const lampAt = (x: number, y: number, color: number, size = 0.016): Led => {
      b.add('chrome', lathe([[size + 0.01, 0], [size + 0.012, 0.01], [size + 0.003, 0.016], [0, 0.016]], 12), 0xc8ccd0, M(x, y, 0.38, L));
      return this.leds.add(P3(BM, x, y, 0.4), color, { size, level: 0.08, facing: new THREE.Euler(0, L, 0) });
    };
    // row A: eight public lines (lamp, jack); the player counts on a strip under them
    for (let i = 0; i < 8; i++) {
      const x = -0.56 + i * 0.16;
      const led = lampAt(x, 1.8, 0xffb02a);
      const p = jackAt(x, 1.7);
      const jack: Jack = { p, led, line: null };
      this.pub.push(jack);
      this.hots.push({ key: 'line:' + i, objs: [hitBox(0.12, 0.24, 0.06, M(x, 1.7, 0.4))], glow: [], label: '', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.dialLine(jack); } });
    }
    this.strip = canvasTex(512, 32);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.08), new THREE.MeshBasicMaterial({ map: this.strip.tex, toneMapped: false }));
    st.applyMatrix4(M(0, 1.595, 0.382)); st.userData.noGlow = true; g.add(st);
    // row B: four friends' lines (green), then the call lamp, the Steam lamp and the exchange lamps
    for (let i = 0; i < 4; i++) {
      const x = -0.56 + i * 0.16;
      const led = lampAt(x, 1.4, 0x5aff8a);
      const p = jackAt(x, 1.31);
      const jack: Jack = { p, led, line: null };
      this.fr.push(jack);
      this.hots.push({ key: 'friend:' + i, objs: [hitBox(0.12, 0.22, 0.06, M(x, 1.34, 0.4))], glow: [], label: '', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.dialLine(jack); } });
    }
    this.lampCall = lampAt(0.2, 1.35, 0xff3a1a, 0.026);
    this.lampSteam = lampAt(0.4, 1.35, 0x5ab8ff);
    this.lampRelay = lampAt(0.56, 1.4, 0x5aff8a, 0.014);
    this.lampRelayBad = lampAt(0.56, 1.3, 0xffb02a, 0.014);
    // row C: five code wheels behind a brass window, the DIAL key, the host key switch and the host jack
    b.add('brass', cbox(0.6, 0.1, 0.02, 0.004), 0xb88a3a, M(-0.3, 1.075, 0.385));
    b.add('rubber', cbox(0.56, 0.07, 0.01, 0.002), 0x0a0a0a, M(-0.3, 1.075, 0.392));
    for (let i = 0; i < 5; i++) {
      const x = -0.52 + i * 0.11;
      const wg = new THREE.Group();
      const wb = new FacetBuilder();
      wb.add('brass', prism(0.045, 0.07, 10), 0xc89a48, at(0, 0, 0, 0, 0, L));
      for (const s of [-1, 1]) wb.add('brass', prism(0.05, 0.008, 20), 0xd8b060, at(s * 0.038, 0, 0, 0, 0, L));
      wg.add(wb.build(this.mats));
      wg.applyMatrix4(M(x, 1.075, 0.36));
      g.add(wg);
      const c = canvasTex(64, 64);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.066), new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false }));
      face.applyMatrix4(M(x, 1.075, 0.4)); face.userData.noGlow = true; g.add(face);
      this.wheels.push({ g: wg, ctx: c.ctx, tex: c.tex, a: 0, want: 0 });
      this.hots.push({ key: 'code:' + i, objs: [hitBox(0.1, 0.12, 0.06, M(x, 1.075, 0.4))], glow: [], label: '', sub: '', press: (p) => {
        if (this.sec !== 'board') { this.focus('board'); return; }
        const local = p.clone().applyMatrix4(BM.clone().invert());
        this.cur = i; this.roll(i, local.y >= 1.075 ? 1 : -1);
      } });
    }
    this.codeJack.copy(jackAt(0.06, 1.075));
    // the DIAL key: a chrome lever key with a black tip
    {
      const kb = new FacetBuilder();
      kb.add('chrome', cbox(0.016, 0.07, 0.012, 0.003), 0xd0d4d8, at(0, 0.035, 0));
      kb.add('bakelite', lathe([[0, 0], [0.014, 0.01], [0.012, 0.03], [0, 0.036]], 8), 0x1a1614, at(0, 0.07, 0));
      this.dialKey.add(kb.build(this.mats));
      const piv = new THREE.Group(); piv.applyMatrix4(M(0.2, 1.06, 0.4)); piv.add(this.dialKey); g.add(piv);
      b.add('chrome', cbox(0.05, 0.03, 0.02, 0.004), 0xb8bcc0, M(0.2, 1.06, 0.39));
      this.hots.push({ key: 'dialkey', objs: [this.dialKey, hitBox(0.08, 0.14, 0.06, M(0.2, 1.09, 0.42))], glow: [this.dialKey], label: 'Dial', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.dialCode(); } });
    }
    // the key switch: a brass lock, the key turned left (friends) or right (public), a lamp either side
    {
      b.add('brass', prism(0.03, 0.03, 12), 0xd8b060, M(0.38, 1.075, 0.39, L));
      const kb = new FacetBuilder();
      kb.add('chrome', cbox(0.004, 0.012, 0.03, 0.001), 0xd8dcd8, at(0, 0, 0.015));
      kb.add('chrome', cbox(0.005, 0.04, 0.03, 0.002), 0xd8dcd8, at(0, 0, 0.045));
      this.keyG.add(kb.build(this.mats));
      const piv = new THREE.Group(); piv.applyMatrix4(M(0.38, 1.075, 0.41)); piv.add(this.keyG); g.add(piv);
      this.lampFriends = lampAt(0.32, 1.14, 0x5aff8a, 0.01);
      this.lampPub = lampAt(0.44, 1.14, 0xffb02a, 0.01);
      this.hots.push({ key: 'hostkey', objs: [this.keyG, hitBox(0.1, 0.12, 0.06, M(0.38, 1.08, 0.41))], glow: [this.keyG], label: 'Key switch', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.pubMode = !this.pubMode; gameSound('sg_key', 0.7); this.paintLines(); } });
    }
    this.hostJack.copy(jackAt(0.58, 1.075));
    // the red host plug, standing in the desk under the host jack
    {
      const pb = new FacetBuilder();
      pb.add('brass', lathe([[0.006, -0.02], [0.009, -0.018], [0.009, 0.0], [0.012, 0.0], [0.012, 0.02], [0, 0.02]], 10), 0xe8c070);
      pb.add('bakelite', lathe([[0.016, 0.02], [0.022, 0.03], [0.022, 0.08], [0.012, 0.1], [0, 0.1]], 10), 0xc02a1e);
      this.hostPlug.add(pb.build(this.mats));
      this.hostPlug.position.copy(this.hostRest);
      g.add(this.hostPlug);
      b.add('brass', band(0.02, 0.02, 0.01, 0.008, 10), 0xd8b060, M(0.58, 0.805, 0.56));
      this.hots.push({ key: 'host', objs: [this.hostPlug, hitBox(0.08, 0.16, 0.08, M(0.58, 0.88, 0.56))], glow: [this.hostPlug], label: 'Host', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.host(); } });
    }
    // the operator's cords: a row of plugs in the desk, cords down through it to their weights; the red one moves
    for (let i = 0; i < 7; i++) {
      const x = -0.62 + i * 0.13;
      b.add('brass', band(0.018, 0.018, 0.01, 0.008, 10), 0xd8b060, M(x, 0.805, 0.62));
      if (i) {
        b.add('bakelite', lathe([[0.016, 0], [0.02, 0.01], [0.02, 0.06], [0.012, 0.08], [0, 0.08]], 10), 0x1a1614, M(x, 0.81, 0.62));
        b.add('brass', prism(0.008, 0.03, 8), 0xe8c070, M(x, 0.905, 0.62));
      }
      b.add('rubber', tube([[x, 0.8, 0.62], [x, 0.55, 0.62], [x + 0.02, 0.3, 0.55], [x, 0.18, 0.5]], 0.006, 8, 5), 0x1a1a1a);
      b.add('metal', prism(0.02, 0.05, 8), 0x8a8e8a, M(x, 0.16, 0.5));
    }
    {
      const ob = new FacetBuilder();
      ob.add('brass', lathe([[0.006, -0.02], [0.009, -0.018], [0.009, 0.0], [0.012, 0.0], [0.012, 0.02], [0, 0.02]], 10), 0xe8c070, at(0, 0, 0, L));
      ob.add('bakelite', lathe([[0.016, 0.02], [0.02, 0.03], [0.02, 0.07], [0.012, 0.09], [0, 0.09]], 10), 0xb02a1e, at(0, 0, 0, L));
      this.op.add(ob.build(this.mats));
      this.opRest.set(-0.62, 0.83, 0.62);
      g.add(this.op, this.opCord);
    }
    // the magneto crank on the right cheek
    {
      const cb = new FacetBuilder();
      cb.add('brass', prism(0.04, 0.04, 12), 0xd8b060, at(0, 0, 0, 0, 0, L));
      cb.add('chrome', cbox(0.02, 0.16, 0.014, 0.004), 0xd0d4d8, at(0.03, 0.08, 0));
      cb.add('wood', lathe([[0.012, 0], [0.016, 0.02], [0.014, 0.06], [0, 0.065]], 8), 0x3a2214, at(0.04, 0.15, 0, 0, 0, -L));
      this.crank.add(cb.build(this.mats));
      const piv = new THREE.Group(); piv.applyMatrix4(M(0.88, 1.3, 0.24)); piv.add(this.crank); g.add(piv);
      b.add('metal', cbox(0.03, 0.18, 0.12, 0.006), 0x3a3e40, M(0.86, 1.3, 0.24));
      this.hots.push({ key: 'crank', objs: [this.crank], label: 'Magneto', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.crankV = 22; gameSound('tc_ratchet', 0.6); void this.refreshLines(true); } });
    }
    // the telephone on the desk: it rings for a Steam invite
    {
      b.add('bakelite', hull([[-0.11, 0, -0.09], [0.11, 0, -0.09], [-0.11, 0, 0.09], [0.11, 0, 0.09], [-0.08, 0.09, -0.06], [0.08, 0.09, -0.06], [-0.08, 0.07, 0.07], [0.08, 0.07, 0.07]]), 0x141210, M(-0.3, 0.8, 0.5));
      b.add('enamel', prism(0.045, 0.01, 16), 0xe8e0c8, M(-0.3, 0.87, 0.565, 0.9));
      const hb = new FacetBuilder();
      hb.add('bakelite', hull([[-0.13, 0, -0.02], [0.13, 0, -0.02], [-0.13, 0.03, -0.02], [0.13, 0.03, -0.02], [-0.13, 0, 0.02], [0.13, 0, 0.02], [-0.13, 0.03, 0.02], [0.13, 0.03, 0.02]]), 0x141210);
      for (const s of [-1, 1]) hb.add('bakelite', lathe([[0, 0], [0.032, 0.0], [0.036, 0.03], [0, 0.034]], 10), 0x141210, at(s * 0.12, -0.02, 0));
      this.handset.add(hb.build(this.mats));
      const hp = new THREE.Group(); hp.applyMatrix4(M(-0.3, 0.93, 0.48)); hp.add(this.handset); g.add(hp);
      b.add('rubber', tube([[-0.42, 0.85, 0.48], [-0.5, 0.82, 0.55], [-0.46, 0.81, 0.66], [-0.36, 0.82, 0.6]], 0.006, 12, 5), 0x141210);
      this.hots.push({ key: 'phone', objs: [this.handset, hitBox(0.3, 0.16, 0.22, M(-0.3, 0.88, 0.5))], glow: [this.handset], label: 'Telephone', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } this.answer(); } });
    }
    // the radio on top: a bakelite set with its lit dial, two knobs and the big red call button; its aerial
    {
      const rm = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => T(BM, at(x + 0.05, y + 2.11, z + 0.2, rx, ry, rz));
      b.add('bakelite', cbox(0.56, 0.3, 0.28, 0.03), 0x4a2a1a, rm(0, 0.15, 0));
      b.add('metal', cbox(0.2, 0.18, 0.01, 0.003), 0x2a2420, rm(-0.15, 0.15, 0.142));
      for (let k = 0; k < 7; k++) b.add('brass', cbox(0.18, 0.008, 0.006, 0.002), 0xb88a3a, rm(-0.15, 0.08 + k * 0.022, 0.148));
      const dial = canvasTex(128, 64), dc = dial.ctx;
      dc.fillStyle = '#f0d898'; dc.fillRect(0, 0, 128, 64); dc.strokeStyle = '#3a2a14'; dc.lineWidth = 2;
      for (let k = 0; k <= 24; k++) { const x = 8 + k * 4.66; dc.beginPath(); dc.moveTo(x, 14); dc.lineTo(x, k % 4 ? 24 : 32); dc.stroke(); }
      dc.fillStyle = '#c8302a'; dc.fillRect(70, 8, 3, 48); dial.tex.needsUpdate = true;
      const df = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: dial.tex, toneMapped: false }));
      df.applyMatrix4(rm(0.1, 0.2, 0.142)); df.userData.noGlow = true; g.add(df);
      b.add('chrome', cbox(0.18, 0.1, 0.01, 0.003), 0xc8ccd0, rm(0.1, 0.2, 0.138));
      for (const x of [0.04, 0.16]) b.add('bakelite', prism(0.022, 0.03, 10), 0x2a1a10, rm(x, 0.07, 0.15, L));
      const rbb = new FacetBuilder();
      rbb.add('bakelite', lathe([[0.03, 0], [0.032, 0.012], [0.026, 0.024], [0, 0.028]], 14), 0xd02a1e, at(0, 0, 0, L));
      this.radioBtn.add(rbb.build(this.mats));
      this.radioBtn.applyMatrix4(rm(0.23, 0.07, 0.142));
      g.add(this.radioBtn);
      b.add('chrome', band(0.036, 0.036, 0.012, 0.008, 14), 0xc8ccd0, rm(0.23, 0.07, 0.14, L));
      b.add('chrome', tube([[0.2, 0.3, -0.05], [0.26, 0.6, -0.08], [0.34, 0.9, -0.1]], 0.004, 6, 4), 0xd0d4d8, rm(0, 0, 0));
      this.hots.push({ key: 'radio', objs: [this.radioBtn, hitBox(0.58, 0.32, 0.3, rm(0, 0.15, 0))], glow: [this.radioBtn], label: 'Radio', sub: '', press: () => { if (this.sec !== 'board') { this.focus('board'); return; } void this.callFriends(); } });
    }
    // the gooseneck lamp over the board
    b.add('metal', tube([[0.72, 2.11, 0.1], [0.76, 2.4, 0.2], [0.72, 2.55, 0.42], [0.72, 2.5, 0.55]], 0.012, 12, 6), C.dark, BM);
    b.add('enamel', lathe([[0.09, -0.08], [0.07, -0.03], [0.03, 0.0], [0, 0.01]], 12), 0x4e6a48, M(0.72, 2.5, 0.56, 0.6));
    b.add('lamp', lathe([[0, -0.07], [0.05, -0.07], [0.05, -0.065], [0, -0.06]], 10), 0xffe8c0, M(0.72, 2.5, 0.56, 0.6));
    g.add(b.build(this.mats));
    this.hots.push({ key: 'board', objs: [hitBox(1.7, 2.2, 0.7, M(0, 1.1, 0.35))], glow: [], label: 'Switchboard', sub: '', press: () => { if (this.sec !== 'board') this.focus('board'); } });
    return g;
  }

  // ================================================================== the trophy cabinet
  private cabinet(): THREE.Group {
    const g = this.cab;
    const b = new FacetBuilder();
    const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => at(x, y, z, rx, ry, rz);
    const wood = 0x6a3e22, woodD = 0x4a2a16, top = CAB_Y + ROWS * CH;
    // the base: two rows of drawers with brass cup pulls
    b.add('wood', cbox(2.3, CAB_Y, 0.5, 0.012), woodD, M(0, CAB_Y / 2, 0.25), { rep: 0.4 });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const x = -0.84 + c * 0.56, y = 0.2 + r * 0.36;
      b.add('wood', cbox(0.52, 0.32, 0.02, 0.008), wood, M(x, y, 0.505));
      b.add('brass', hull([[-0.05, 0, 0], [0.05, 0, 0], [-0.05, 0.02, 0], [0.05, 0.02, 0], [-0.04, 0, 0.02], [0.04, 0, 0.02]]), 0xd8b060, M(x, y + 0.04, 0.515));
    }
    b.add('wood', cbox(2.36, 0.04, 0.54, 0.01), wood, M(0, CAB_Y, 0.25));
    // the case: back, sides, shelves and dividers, felt backs, brass shelf edges
    b.add('wood', cbox(2.24, ROWS * CH + 0.04, 0.02, 0.004), woodD, M(0, CAB_Y + ROWS * CH / 2, 0.01));
    b.add('leather', cbox(2.12, ROWS * CH, 0.006, 0.002), 0x1e3a2a, M(0, CAB_Y + ROWS * CH / 2, 0.024), { rep: 0.2 });
    for (const s of [-1, 1]) b.add('wood', cbox(0.05, ROWS * CH + 0.06, CD + 0.08, 0.008), wood, M(s * 1.09, CAB_Y + ROWS * CH / 2, (CD + 0.08) / 2));
    for (let r = 0; r <= ROWS; r++) {
      const y = CAB_Y + r * CH;
      b.add('wood', cbox(2.14, 0.012, CD, 0.003), wood, M(0, y, CD / 2 + 0.02));
      b.add('brass', cbox(2.14, 0.008, 0.004, 0.001), 0xd8b060, M(0, y + 0.002, CD + 0.022));
    }
    for (let c = 1; c < COLS; c++) b.add('wood', cbox(0.008, ROWS * CH, CD, 0.002), wood, M(-1.05 + c * CW, CAB_Y + ROWS * CH / 2, CD / 2 + 0.02));
    // the cornice, the lamp bar under it, the counter plate on it
    b.add('wood', cbox(2.36, 0.06, CD + 0.16, 0.01), wood, M(0, top + 0.05, (CD + 0.16) / 2));
    b.add('wood', cbox(2.44, 0.08, CD + 0.22, 0.012), woodD, M(0, top + 0.12, (CD + 0.22) / 2));
    b.add('wood', cbox(2.3, 0.1, 0.04, 0.008), wood, M(0, top + 0.21, 0.08));
    b.add('metal', cbox(2.0, 0.03, 0.05, 0.006), 0x3a3e40, M(0, top + 0.005, CD + 0.06));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.008, 0.02), new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false }));
    bar.position.set(0, top - 0.012, CD + 0.06); bar.userData.noGlow = true; g.add(bar);
    this.counter = canvasTex(256, 64);
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.085), new THREE.MeshBasicMaterial({ map: this.counter.tex, toneMapped: false }));
    cf.position.set(0.1, top + 0.32, 0.12); cf.userData.noGlow = true; g.add(cf);
    b.add('wood', cbox(0.6, 0.14, 0.06, 0.01), woodD, M(0.02, top + 0.32, 0.08));
    for (const [w, h, dx, dy] of [[0.38, 0.012, 0.1, 0.05], [0.38, 0.012, 0.1, -0.05], [0.012, 0.1, -0.09, 0], [0.012, 0.1, 0.29, 0]] as [number, number, number, number][]) b.add('brass', cbox(w, h, 0.014, 0.003), 0xd8b060, M(dx, top + 0.32 + dy, 0.12));
    b.add('enamel', prism(0.05, 0.01, 14), 0x1e2624, M(-0.18, top + 0.32, 0.115, L));
    const icv = mxIcon('laurel', 64);
    if (icv) {
      const it = new THREE.CanvasTexture(icv); it.colorSpace = THREE.SRGBColorSpace;
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({ map: it, transparent: true, alphaTest: 0.4, toneMapped: false }));
      ic.position.set(-0.18, top + 0.32, 0.122); ic.userData.noGlow = true; g.add(ic);
    }
    // ---- the cubbies: a mount merged into the case for every achievement; the trophy itself comes later (tq)
    const list = steamAchList();
    list.forEach((def, i) => {
      if (i >= COLS * ROWS) return;
      const col = i % COLS, row = Math.floor(i / COLS);
      const x = -1.05 + (col + 0.5) * CW, y0 = CAB_Y + (ROWS - 1 - row) * CH + 0.006, z = CD / 2 + 0.03;
      addMount(b, at(x, y0, z, 0, 0, 0, TS), def.cat);
      const holder = new THREE.Group(); holder.position.set(x, y0, z); holder.scale.setScalar(TS);
      g.add(holder);
      const led = this.leds.add(P3(CM, x, y0 + CH - 0.03, CD + 0.03), 0xffc870, { size: 0.006, level: 0 });
      this.cubbies.push({ i, def, holder, base: holder.position.clone(), root: null, led, k: 0 });
      this.tq.push(i);
    });
    g.add(b.build(this.mats));
    // ---- the glass doors, hinged at the case's sides
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * 1.1, CAB_Y, CD + 0.05);
      const db = new FacetBuilder(), w = 1.09, h = ROWS * CH + 0.02;
      db.add('wood', cbox(0.04, h, 0.026, 0.006), wood, at(-s * 0.02, h / 2, 0));
      db.add('wood', cbox(0.04, h, 0.026, 0.006), wood, at(-s * (w - 0.02), h / 2, 0));
      for (const y of [0.02, h - 0.02, h / 2]) db.add('wood', cbox(w, 0.04, 0.026, 0.006), wood, at(-s * w / 2, y, 0));
      db.add('brass', cbox(w - 0.08, 0.006, 0.03, 0.002), 0xd8b060, at(-s * w / 2, h / 2 + 0.024, 0));
      db.add('glass', cbox(w - 0.06, h - 0.06, 0.005, 0.001), 0xffffff, at(-s * w / 2, h / 2, 0));
      db.add('brass', lathe([[0.008, 0], [0.014, 0.01], [0.01, 0.024], [0, 0.026]], 8), 0xd8b060, at(-s * (w - 0.03), h / 2 - 0.12, 0.013, L));
      piv.add(db.build(this.mats));
      g.add(piv);
      this.doors.push(piv);
    }
    g.applyMatrix4(CM);
    g.updateMatrixWorld(true);
    this.hots.push({ key: 'cabinet', objs: [hitBox(2.2, ROWS * CH + 0.1, 0.1, T(CM, at(0, CAB_Y + ROWS * CH / 2, CD + 0.06)))], glow: [], label: 'Trophies', sub: '', press: (p) => {
      if (this.sec !== 'cabinet') { this.focus('cabinet'); return; }
      const lp = this.cab.worldToLocal(p.clone());
      const col = Math.floor((lp.x + 1.05) / CW), row = ROWS - 1 - Math.floor((lp.y - CAB_Y) / CH);
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
      const i = row * COLS + col;
      if (i === this.picked) { this.unpick(); return; }
      this.pick(i);
    } });
    return g;
  }

  // ================================================================== dressing: pipes, cables, gauges, the clock, fog
  private dressing(): THREE.Group {
    const d = this.dress = new Dresser(this.mats, this.leds);
    const v = this.vault = new Vault(d, this.mats);
    d.gauges(at(2.55, 1.95, BACK + 0.01), 2, 2, { color: 0x3a4a3e, seed: 7 });
    d.clock(at(-2.5, 2.55, BACK + 0.01), 0.16);
    d.vent(at(-2.5, 1.7, BACK + 0.01), 0.5, 0.3);
    for (const s of [-1, 1]) {
      const m = at(s * 1.26, 2.33, RING.z + 0.06);
      v.lamp(m, 0xffa020, (t) => (this.surge > 0 ? (Math.sin(t * 18 + s) > 0 ? 1 : 0.1) : this.deny > 0 ? 0 : 0.18));
    }
    v.pipe([[-W + 0.1, 3.05, BACK + 0.12], [W - 0.1, 3.05, BACK + 0.12]], 0.06, 0x3a5a7a, { out: [0, 0, 1], valves: [0], gauges: [1] });
    v.pipe([[W - 0.12, 3.15, BACK + 0.1], [W - 0.12, 3.15, FRONT - 0.2]], 0.045, 0x7a2a22, { out: [-1, 0, 0] });
    v.pipe([[-W + 0.12, 3.15, BACK + 0.1], [-W + 0.12, 3.15, FRONT - 0.2]], 0.04, 0x8a6a3a, { out: [1, 0, 0], valves: [1] });
    v.cables([-1.3, 0.32, RING.z - 0.2], [-2.2, 0.04, BACK + 0.1], 4, 0.12, 0.018);
    v.cables([1.3, 0.32, RING.z - 0.2], [2.2, 0.04, BACK + 0.1], 4, 0.12, 0.018);
    v.cables([0.9, 0.05, CON_Z - 0.3], [0.9, 0.3, RING.z + 0.5], 3, 0.1, 0.014);
    d.tray([-W + 0.5, H - 0.32, -0.3], [W - 0.5, H - 0.32, -0.3], H, { seed: 3, cables: 8, w: 0.32 });
    d.droop([0.4, H - 0.34, -0.3], [0.5, 1.05, CON_Z - 0.3], 0.22, 0.016, 0x1a1a1a);
    d.droop([-W + 0.6, H - 0.34, -0.3], [-W + 0.4, 2.2, BOARD_Z + 0.2], 0.12, 0.012, 0x1a1a1a);
    d.extinguisher(at(W - 0.01, 1.05, 1.5, 0, -L));
    d.boxes(at(-2.95, 0, -2.6, 0, 0.3), 2, { seed: 5 });
    d.boxes(at(3.0, 0, -2.55, 0, -0.2), 2, { seed: 11 });
    d.boxes(at(-2.9, 0, 1.7, 0, L - 0.2), 1, { seed: 19 });
    v.downlight(at(-W + 1.0, H, BOARD_Z));
    v.downlight(at(W - 1.0, H, CAB_Z + 1.2));
    v.stripes(-1.45, RING.z + 0.62, 1.45, RING.z + 0.74);
    v.fog(-2.2, 2.2, BACK + 0.3, BACK + 2.2, { k: 0.26, color: 0x8ac8e8, layers: 2 });
    v.fog(-W + 0.2, W - 0.2, BACK + 0.6, FRONT - 0.3, { k: 0.16, color: 0x7a90b0 });
    d.puddle(1.3, -0.3, 0.8, 0.5);
    d.puddle(-1.1, BACK + 1.6, 0.6, 0.4);
    return d.done();
  }

  // ================================================================== the tuner
  private step(d: number) {
    const n = this.levels.length;
    if (!n) return;
    this.sel = (this.sel + d + n) % n;
    this.turns += d;
    this.wheelA -= d * 0.6;
    gameSound('dial', 0.45, 0.9 + Math.random() * 0.2);
    this.paintSel();
  }
  private paintFace(f: number, j: number) {
    const F = this.faces[f];
    F.j = j;
    const L0 = this.levels[j], ctx = F.ctx;
    ctx.fillStyle = '#e6dcc0'; ctx.fillRect(0, 0, 512, 72);
    let s = j * 97 + 13; const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let k = 0; k < 90; k++) { ctx.fillStyle = `rgba(90,70,40,${0.04 + rnd() * 0.08})`; ctx.fillRect(rnd() * 512, rnd() * 72, 1 + rnd() * 3, 1 + rnd() * 2); }
    if (!L0) { F.tex.needsUpdate = true; return; }
    const tint = '#' + tintOf(L0.key).getHexString();
    ctx.fillStyle = tint; ctx.fillRect(0, 0, 26, 72); ctx.fillRect(486, 0, 26, 72);
    ctx.fillStyle = '#1a1410'; ctx.fillRect(26, 0, 3, 72); ctx.fillRect(483, 0, 3, 72);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONT(56);
    ctx.fillStyle = '#1a1410'; ctx.fillText(String(j).padStart(2, '0'), 256, 40);
    ctx.fillStyle = L0.done ? '#2a9a4a' : '#8a2a1a'; ctx.fillRect(420, 26, 20, 20);
    ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 2; ctx.strokeRect(420, 26, 20, 20);
    F.tex.needsUpdate = true;
  }
  private paintSel() {
    const n = this.levels.length;
    if (!n) return;
    const cur = ((this.turns % FACES) + FACES) % FACES;
    for (let f = 0; f < FACES; f++) {
      const off = ((f - cur + FACES + FACES / 2) % FACES) - FACES / 2;
      const j = (((this.sel + off) % n) + n) % n;
      if (this.faces[f].j !== j) this.paintFace(f, j);
    }
    const L0 = this.levels[this.sel];
    const bare = L0.n === 0;
    const txt = [`${Math.min(L0.visits, L0.needVisits)}/${L0.needVisits}`, bare ? '-' : `${L0.scanned}/${L0.n}`, bare ? '-' : `${L0.sampled}/${L0.n}`, bare ? '-' : `${L0.lore}/${L0.n}`];
    const full = [L0.visits >= L0.needVisits, bare || L0.scanned >= L0.n, bare || L0.sampled >= L0.n, bare || L0.lore >= L0.n];
    this.nixies.forEach((c, i) => { drawNixie(c.ctx, c.cv.width, c.cv.height, L0.key === HOME_ZONE ? '-' : txt[i], true); if (full[i] && L0.key !== HOME_ZONE) { c.ctx.fillStyle = '#5aff8a'; c.ctx.fillRect(c.cv.width - 14, 6, 8, 8); } c.tex.needsUpdate = true; });
    this.lampOpen.level = L0.done ? 1 : 0.06;
    this.lampSealed.level = L0.done ? 0.06 : 1;
    this.memU.uTint.value.copy(tintOf(L0.key));
    (this.halo.material as THREE.MeshBasicMaterial).color.copy(tintOf(L0.key));
    this.gateL.color.copy(tintOf(L0.key));
    this.refreshTune();
    this.paintWords();
  }
  private refreshTune(snap = false) {
    const s = gateState();
    const L0 = this.levels[this.sel];
    const tunedHere = !!L0 && (s.dest ?? HOME_ZONE) === L0.key;
    this.lampTuned.level = s.dest ? (tunedHere ? 1 : 0.35) : 0.06;
    this.lampPortal.level = s.portals ? 1 : 0.06;
    const to = s.portals ? this.jackPortal : this.jackDoor;
    if (snap) { this.plugP.copy(to); this.plugK = 1; this.placePlug(); }
    else if (!this.plugTo.equals(to)) { this.plugFrom.copy(this.plugP); this.plugTo.copy(to); this.plugK = 0; }
    this.plugTo.copy(to);
  }
  private engage() {
    if (this.leverT >= 0) return;
    this.leverT = 0;
    gameSound('sg_lever', 0.7);
    const L0 = this.levels[this.sel];
    setTimeout(() => {
      if (!L0) return;
      const ok = tuneGate(L0.key === HOME_ZONE ? null : L0.key, gateState().portals);
      if (ok) {
        gameSound('seam_ripple', 0.7); setTimeout(() => gameSound('seam_through', 0.45), 520);
        uiSound('confirm', 0.6);
        this.ringV = 9; this.memU.uFlash.value = 1.2; this.surge = 2.4;
      } else {
        uiSound('error', 0.7); gameSound('static_burst', 0.35);
        this.deny = 1.4; this.ringV = -0.6;
      }
      this.refreshTune();
    }, 300);
  }
  private patch() {
    const s = gateState();
    if (!tuneGate(s.dest, !s.portals)) { uiSound('error', 0.5); return; }
    gameSound('tc_cap', 0.6); setTimeout(() => gameSound('tc_clunk', 0.5), 380);
  }
  private placePlug() {
    const p = this.plugP;
    this.plug.matrix.copy(T(PM, at(p.x, p.y, p.z + 0.012)));
    this.plug.matrix.decompose(this.plug.position, this.plug.quaternion, this.plug.scale);
    const hole = new THREE.Vector3(0.2, -0.2, 0.01);
    const end = new THREE.Vector3(p.x, p.y, p.z + 0.1);
    const pts = [hole, new THREE.Vector3(hole.x, hole.y - 0.02, 0.05), new THREE.Vector3((hole.x + end.x) / 2, Math.min(hole.y, end.y) - 0.06, 0.07), new THREE.Vector3(end.x, end.y - 0.02, end.z + 0.03), end].map((q) => q.applyMatrix4(PM));
    this.plugCord.geometry.dispose();
    this.plugCord.geometry = tube(pts.map((q) => [q.x, q.y, q.z] as [number, number, number]), 0.006, 16, 5);
    this.plugCord.geometry.computeVertexNormals();
  }

  // ================================================================== the switchboard
  async refreshLines(ring = false) {
    if (this.ringing) return;
    this.ringing = true; this.linesAt = this.t;
    if (ring) uiSound('relay', 0.5);
    try {
      if (import.meta.env.VITE_SANDBOXED) throw new Error('sandboxed');
      const r = await listLines(3500);
      this.lines = r.lines; this.relayOk = r.relay; this.steamOk = r.steam;
    } catch { this.lines = []; this.relayOk = false; }
    this.ringing = false;
    if (ring) gameSound(this.lines.length ? 'phone_ring' : 'static_burst', 0.3);
    this.paintLines();
  }
  private paintLines() {
    const pub = this.lines.filter((l) => !l.friend).slice(0, 8), fr = this.lines.filter((l) => l.friend).slice(0, 4);
    const ctx = this.strip.ctx;
    ctx.fillStyle = '#0e0c0a'; ctx.fillRect(0, 0, 512, 32);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONT(22);
    this.pub.forEach((j, i) => {
      const l = pub[i] ?? null;
      j.line = l;
      j.led.level = l ? (l.locked ? 0.3 : 1) : 0.05;
      j.led.pattern = l && l.players >= l.max ? blink(1.2, 0.7, i * 0.13) : undefined;
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(i * 64 + 4, 2, 56, 28);
      ctx.fillStyle = '#1a1410'; ctx.fillRect(i * 64 + 6, 4, 52, 24);
      if (l) { ctx.fillStyle = '#f0e6c8'; ctx.fillText(`${l.players}/${l.max}`, i * 64 + 32, 17); }
      const h = this.hots.find((q) => q.key === 'line:' + i);
      if (h) { h.label = l ? l.name : ''; h.sub = l ? `${l.players} / ${l.max}${l.zoneName ? ' · ' + l.zoneName : ''}${l.locked ? ' · locked' : ''}` : ''; }
    });
    this.strip.tex.needsUpdate = true;
    this.fr.forEach((j, i) => {
      const l = fr[i] ?? null;
      j.line = l;
      j.led.level = l ? 1 : 0.05;
      const h = this.hots.find((q) => q.key === 'friend:' + i);
      if (h) { h.label = l ? l.name : ''; h.sub = l ? `${l.players} / ${l.max}${l.zoneName ? ' · ' + l.zoneName : ''}` : ''; }
    });
    this.lampRelay.level = this.relayOk ? 1 : 0.05;
    this.lampRelayBad.level = this.relayOk ? 0.05 : 1;
    this.lampRelayBad.pattern = this.relayOk ? undefined : blink(0.8, 0.5);
    this.lampSteam.level = this.steamOk ? 1 : 0.05;
    this.lampPub.level = this.pubMode ? 1 : 0.05;
    this.lampFriends.level = this.pubMode ? 0.05 : 1;
    const hk = this.hots.find((q) => q.key === 'hostkey'); if (hk) hk.sub = this.pubMode ? 'public' : 'friends';
  }
  private paintCode() {
    this.wheels.forEach((w, i) => {
      const ctx = w.ctx, ch = this.code[i];
      ctx.fillStyle = '#0e0c0a'; ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#f0e6c8'; ctx.fillRect(4, 4, 56, 56);
      ctx.fillStyle = '#141210'; ctx.fillRect(7, 7, 50, 50);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONT(40);
      ctx.fillStyle = ch ? '#f0e6c8' : '#3a3630'; ctx.fillText(ch || '-', 32, 35);
      if (i === this.cur && this.sec === 'board') { ctx.fillStyle = '#ffb02a'; ctx.fillRect(10, 54, 44, 3); }
      w.tex.needsUpdate = true;
    });
  }
  private roll(i: number, d: number) {
    const ch = this.code[i];
    const k = ch ? CHARS.indexOf(ch) : -1;
    const n = (k + d + CHARS.length + 1) % (CHARS.length + 1);
    this.code[i] = n === CHARS.length ? '' : CHARS[n];
    this.wheels[i].want += d * 0.63;
    gameSound('dial', 0.35, 1.2);
    this.paintCode();
  }
  private type(ch: string) {
    if (!CHARS.includes(ch)) { uiSound('error', 0.3); return; }
    this.code[this.cur] = ch;
    this.wheels[this.cur].want += 1.26;
    this.cur = Math.min(4, this.cur + 1);
    gameSound('dial', 0.35, 1.25);
    this.paintCode();
  }
  /** the red cord: up off the desk, over to a jack (board-local positions), in; then `done` */
  private cordTo(to: THREE.Vector3 | null, done?: () => void) {
    this.opFrom.copy(this.opP());
    this.opTo.copy(to ? to.clone().applyMatrix4(BM.clone().invert()) : this.opRest);
    this.opK = 0; this.opHold = to ? 2.6 : 0; this.opDone = done ?? null;
    gameSound('sg_key', 0.5);
  }
  private opPos = new THREE.Vector3(-0.62, 0.83, 0.62);
  private opP() { return this.opPos; }
  private placeOp() {
    const p = this.opPos, rest = this.opK >= 1 && this.opTo.equals(this.opRest);
    const plugged = !rest && this.opK >= 1;
    // standing in the desk it points up; at a jack it points into the board
    const m = plugged || (this.opK > 0.5 && !this.opTo.equals(this.opRest)) ? T(BM, at(p.x, p.y, p.z + 0.004)) : T(BM, at(p.x, p.y, p.z, -L));
    m.decompose(this.op.position, this.op.quaternion, this.op.scale);
    this.opCord.visible = !rest;
    if (rest) return;
    const hole = new THREE.Vector3(-0.62, 0.8, 0.62);
    const end = plugged ? new THREE.Vector3(p.x, p.y, p.z + 0.1) : new THREE.Vector3(p.x, p.y + 0.09, p.z);
    const mid = new THREE.Vector3((hole.x + end.x) / 2, Math.min(hole.y, end.y) - 0.05, Math.max(hole.z, end.z) + 0.04);
    const pts = [new THREE.Vector3(hole.x, hole.y - 0.1, hole.z), hole, mid, end].map((q) => q.applyMatrix4(BM));
    this.opCord.geometry.dispose();
    this.opCord.geometry = tube(pts.map((q) => [q.x, q.y, q.z] as [number, number, number]), 0.006, 18, 5);
  }
  private dialLine(j: Jack) {
    const l = j.line;
    if (!l) { uiSound('click', 0.5); gameSound('static_burst', 0.25); return; }
    if (l.locked || import.meta.env.VITE_SANDBOXED) { uiSound('error', 0.6); gameSound('static_burst', 0.35); return; }
    j.led.pattern = blink(4, 0.5);
    this.cordTo(j.p, () => { gameSound('phone_ring', 0.45); setTimeout(() => this.onJoin?.(l), 700); });
  }
  private dialCode() {
    this.dialT = 1;
    gameSound('sg_rocker', 0.6);
    const code = this.code.join('');
    if (code.length < 4 || this.code.slice(0, code.length).some((c) => !c) || import.meta.env.VITE_SANDBOXED) { setTimeout(() => { uiSound('error', 0.5); gameSound('static_burst', 0.3); }, 200); return; }
    const l: Line = { room: code, server: relayUrl(), name: code, players: 0, max: 8, locked: false };
    this.cordTo(this.codeJack, () => { gameSound('phone_ring', 0.45); setTimeout(() => this.onJoin?.(l), 700); });
  }
  private host() {
    if (import.meta.env.VITE_SANDBOXED) { uiSound('error', 0.6); gameSound('static_burst', 0.35); return; }
    gameSound('sg_lever', 0.6);
    this.hostPlugT = 0;
    setTimeout(() => { gameSound('power_on', 0.4); this.onHost?.(this.pubMode); }, 900);
  }
  private hostPlugT = -1;
  private hostRest = P3(BM, 0.58, 0.84, 0.56);
  private async callFriends() {
    this.radioT = 1;
    gameSound('radio_on', 0.5);
    const ok = await inviteFriends();
    if (!ok) { gameSound('static_burst', 0.45); uiSound('error', 0.4); }
  }
  private answer() {
    const l = takeInvite() ?? this.invite;
    this.invite = null;
    this.handW.kick(-3);
    if (!l) { gameSound('radio_off', 0.35); uiSound('click', 0.5); return; }
    gameSound('sg_key', 0.5);
    this.cordTo(this.fr[0].p, () => setTimeout(() => this.onJoin?.(l), 500));
  }

  // ================================================================== the cabinet
  private buildTrophy(i: number) {
    const c = this.cubbies[i];
    if (!c || c.root) return;
    try {
      const tr = trophyModel(c.def, this.mats, { mount: false });
      tr.root.rotation.y = -0.3;
      c.root = tr.root;
      c.holder.add(tr.root);
      const lock = () => { lockTrophy(tr.root, !c.def.at); tr.root.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); };
      lock();
      void tr.ready.then(lock);
    } catch (e) { console.warn('[gate] trophy', c.def.api, e); }
  }
  /** dev / shots: every trophy now (the room builds them a few a frame otherwise) */
  buildAll() { while (this.tq.length) this.buildTrophy(this.tq.shift()!); }
  private refreshTrophies() {
    const list = steamAchList();
    let n = 0;
    for (const c of this.cubbies) {
      const d = list[c.i];
      if (!d) continue;
      const was = !!c.def.at;
      c.def = d;
      if (d.at) n++;
      c.led.level = d.at ? 1 : 0;
      if (c.root && was !== !!d.at) lockTrophy(c.root, !d.at);
    }
    const ctx = this.counter.ctx, cv = this.counter.cv;
    drawNixie(ctx, cv.width, cv.height, `${n}/${list.length}`);
    this.counter.tex.needsUpdate = true;
    const h = this.hots.find((q) => q.key === 'cabinet'); if (h) h.sub = `${n} / ${list.length}`;
  }
  private pick(i: number) {
    const c = this.cubbies[i];
    if (!c) return;
    if (!c.root) this.buildTrophy(i);
    this.picked = i; this.hovered = i;
    gameSound('glass_clink', 0.4); uiSound('tick', 0.6);
    const sx = c.base.x, sy = c.base.y + 0.07;
    this.pose = { pos: P3(CM, sx + 0.1, sy + 0.07, CD + 1.25), look: P3(CM, sx + 0.12, sy + 0.02, CD + 0.42), fov: 30 };
    this.pickL.position.copy(P3(CM, sx, sy + 0.6, CD + 0.9)); this.pickL.target.position.copy(P3(CM, sx, sy, CD + 0.42));
    this.paintWords();
  }
  private unpick() {
    if (this.picked < 0) return;
    this.picked = -1;
    this.pose = POSES.cabinet;
    uiSound('tick', 0.4);
    this.paintWords();
  }
  /** ← → ↑ ↓ along the shelves */
  private movePick(dx: number, dy: number) {
    const i = this.picked >= 0 ? this.picked : this.hovered;
    let col = i % COLS, row = Math.floor(i / COLS);
    col = (col + dx + COLS) % COLS; row = Math.max(0, Math.min(ROWS - 1, row + dy));
    const j = Math.min(this.cubbies.length - 1, row * COLS + col);
    this.pick(j);
  }

  // ================================================================== the floating words
  private paintWords() {
    const box = this.words;
    box.innerHTML = '';
    this.anchors = [];
    if (this.sec === 'dial') {
      const L0 = this.levels[this.sel];
      if (!L0) return;
      const s = gateState();
      const tuned = (s.dest ?? HOME_ZONE) === L0.key;
      const el = document.createElement('div');
      el.className = 'gt-name' + (L0.done ? ' open' : ' shut');
      el.style.setProperty('--gt-c', '#' + tintOf(L0.key).getHexString());
      el.innerHTML = `<b>${esc(L0.name)}</b>${tuned ? '<i>◆</i>' : ''}`;
      box.append(el);
      this.anchors.push({ el, p: new THREE.Vector3(DRUM.x, BY + 0.5, DRUM.z), dx: 0, dy: -6, align: 'c' });
    } else if (this.sec === 'cabinet' && this.picked >= 0) {
      const c = this.cubbies[this.picked];
      const d = c.def, got = !!d.at, hid = d.hidden && !got;
      const el = document.createElement('div');
      el.className = 'gt-tro' + (got ? ' got' : ' lock');
      const when = got ? new Date(d.at).toLocaleDateString() : '';
      el.innerHTML = `<b>${esc(hid ? '???' : d.name)}</b><i>${esc(hid ? '' : d.desc)}</i>${when ? `<small>${esc(when)}</small>` : ''}`;
      box.append(el);
      const right = c.i % COLS < COLS - 3;
      this.anchors.push({ el, p: P3(CM, c.base.x + (right ? 0.13 : -0.08), c.base.y + 0.1, CD + 0.42), dx: right ? 8 : -8, dy: 0, align: right ? 'l' : 'r' });
    }
    this.placeWords();
  }
  private placeWords() {
    if (!this.project || !this.anchors.length) return;
    for (const a of this.anchors) {
      const p = this.project(a.p);
      if (!p) { a.el.style.visibility = 'hidden'; continue; }
      a.el.style.visibility = '';
      const w = a.el.offsetWidth, h = a.el.offsetHeight, VW = window.innerWidth, VH = window.innerHeight;
      let x = a.align === 'r' ? p.x - w + a.dx : a.align === 'l' ? p.x + a.dx : p.x - w / 2 + a.dx;
      let y = a.align === 'c' ? p.y - h + a.dy : p.y - h / 2 + a.dy;
      x = Math.max(8, Math.min(VW - w - 8, x)); y = Math.max(8, Math.min(VH - h - 8, y));
      a.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }

  // ================================================================== sections, keys, pointer
  focus(s: Sec) {
    if (s === this.sec && this.picked < 0) return;
    const was = this.sec;
    this.sec = s; this.picked = -1;
    this.pose = POSES[s];
    uiSound('servo', 0.4);
    if (s === 'cabinet' && was !== 'cabinet') { gameSound('cabinet', 0.5); this.refreshTrophies(); bus.emit('trophyCabinet'); }
    if (was === 'cabinet' && s !== 'cabinet') gameSound('cabinet', 0.35, 0.9);
    if (s === 'board' && this.t - this.linesAt > 6) void this.refreshLines();
    if (s === 'dial') { this.levels = gateLevels(); for (const f of this.faces) f.j = -1; this.paintSel(); }
    this.paintCode();
    this.paintWords();
  }
  /** Esc: a trophy back on its shelf, a section back to the room; false: title.ts goes back to the lab */
  back(): boolean {
    if (this.picked >= 0) { this.unpick(); return true; }
    if (this.sec !== 'room') { this.focus('room'); return true; }
    return false;
  }
  key(e: KeyboardEvent): boolean {
    const k = e.key;
    if (this.sec === 'dial') {
      if (k === 'ArrowLeft' || k === 'ArrowDown') this.step(-1);
      else if (k === 'ArrowRight' || k === 'ArrowUp') this.step(1);
      else if (k === 'Enter' || k === ' ') this.engage();
      else if (k === 'p' || k === 'P') this.patch();
      else return false;
      return true;
    }
    if (this.sec === 'board') {
      if (/^[a-z0-9]$/i.test(k)) this.type(k.toUpperCase());
      else if (k === 'Backspace') { if (!this.code[this.cur] && this.cur > 0) this.cur--; this.code[this.cur] = ''; this.paintCode(); uiSound('click', 0.4); }
      else if (k === 'ArrowLeft') { this.cur = Math.max(0, this.cur - 1); this.paintCode(); }
      else if (k === 'ArrowRight') { this.cur = Math.min(4, this.cur + 1); this.paintCode(); }
      else if (k === 'ArrowUp') this.roll(this.cur, 1);
      else if (k === 'ArrowDown') this.roll(this.cur, -1);
      else if (k === 'Enter') this.dialCode();
      else return false;
      return true;
    }
    if (this.sec === 'cabinet') {
      if (k === 'ArrowLeft') this.movePick(-1, 0);
      else if (k === 'ArrowRight') this.movePick(1, 0);
      else if (k === 'ArrowUp') this.movePick(0, -1);
      else if (k === 'ArrowDown') this.movePick(0, 1);
      else if (k === 'Enter' && this.picked < 0) this.pick(this.hovered);
      else return false;
      return true;
    }
    return false;
  }
  /** pointer drag on the stage canvas: the hand wheel turns under the pointer */
  drag(kind: 'down' | 'move' | 'up', x: number, y: number) {
    if (kind === 'down') {
      if (this.sec !== 'dial') return;
      const ray = this.rayAt?.(x, y);
      if (!ray) return;
      const rc = new THREE.Raycaster(ray.origin.clone(), ray.direction.clone());
      if (rc.intersectObject(this.wheel, true).length) { this.spin.on = true; this.spin.a = this.screenAngle(x, y); this.spin.acc = 0; }
      return;
    }
    if (kind === 'up') { this.spin.on = false; return; }
    if (!this.spin.on) return;
    const a = this.screenAngle(x, y);
    let d = a - this.spin.a;
    if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    this.spin.a = a;
    this.wheelA -= d;
    this.spin.acc += d;
    const S = 0.6;
    while (this.spin.acc > S) { this.spin.acc -= S; this.step(1); this.wheelA += 0.6; }
    while (this.spin.acc < -S) { this.spin.acc += S; this.step(-1); this.wheelA -= 0.6; }
  }
  private screenAngle(x: number, y: number) { const c = this.project?.(this.wheelC); return c ? Math.atan2(y - c.y, x - c.x) : 0; }
  pointer(nx: number, ny: number) { this.ptr.set(nx, ny); }
  enter() {
    this.entered = true;
    this.levels = gateLevels();
    for (const f of this.faces) f.j = -1;
    this.paintSel();
    this.refreshTrophies();
    void this.refreshLines();
    const inv = takeInvite();
    if (inv) { this.invite = inv; }
  }
  leave() {
    this.sec = 'room'; this.picked = -1; this.pose = POSES.room; this.spin.on = false;
    this.words.innerHTML = ''; this.anchors = [];
  }
  /** dev / screenshots: skip the flights (software GL runs a few frames a second) */
  settle() {
    this.camP.copy(this.pose.pos); this.camL.copy(this.pose.look); this.camF = this.pose.fov;
    this.doorK = this.sec === 'cabinet' ? 1 : 0;
    this.drumA = this.turns * STEP;
    for (const c of this.cubbies) c.k = c.i === this.picked ? 1 : 0;
  }
  frame(aspect: number, portrait: boolean) {
    const c = this.cam;
    c.aspect = aspect;
    c.fov = portrait ? Math.min(92, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camF / 2)) / aspect)) * 0.95) : this.camF;
    c.updateProjectionMatrix();
  }

  // ================================================================== the frame
  update(dt: number, t: number, full: boolean) {
    this.t = t;
    // the troughs hum and stutter
    for (const tb of this.tubes) {
      if (tb.flick <= 0 && Math.random() < dt * 0.025) tb.flick = 0.15 + Math.random() * 0.3;
      tb.flick = Math.max(0, tb.flick - dt);
      const k = tb.flick > 0 ? (Math.sin(t * 60 + tb.seed) > 0 ? 0.25 : 1) : 0.97 + Math.sin(t * 100 + tb.seed) * 0.03;
      tb.light.intensity = tb.base * k;
      tb.mat.color.setRGB(0.95 * (0.3 + 0.9 * k), 0.97 * (0.3 + 0.9 * k), 1.0 * (0.3 + 0.9 * k));
      tb.shaft.u.uInt.value = 0.018 * k;
    }
    this.leds.update(t);
    if (full) this.dress.update(t);
    this.vault.update(t, dt);
    for (const h of this.hots) if (h.key === 'board') h.off = this.sec === 'board';
    // ---- the gate: the ring turns (it spins up on an engage), the membrane swirls, arcs jump the coils in a surge
    const s = gateState();
    const live = !!s.dest;
    const base = live ? 0.35 : 0.08;
    this.ringV = damp(this.ringV, base, this.surge > 0 ? 0.6 : 1.4, dt);
    this.ringA += this.ringV * dt;
    this.ring.rotation.z = this.ringA;
    this.surge = Math.max(0, this.surge - dt);
    this.deny = Math.max(0, this.deny - dt);
    this.memU.uT.value = t;
    const L0 = this.levels[this.sel];
    const tunedHere = !!L0 && (s.dest ?? HOME_ZONE) === L0.key;
    this.memU.uK.value = damp(this.memU.uK.value, this.deny > 0 ? 0.02 : tunedHere ? 1.0 : L0?.done ? 0.45 : 0.12, 3, dt);
    this.memU.uFlash.value = Math.max(0, this.memU.uFlash.value - dt * 1.4);
    this.gateL.intensity = 1.2 + this.memU.uK.value * 5 + this.memU.uFlash.value * 10 + (this.surge > 0 ? Math.random() * 3 : 0);
    if (this.deny > 0) this.lampSealed.level = Math.sin(t * 22) > 0 ? 1 : 0.1;
    if (this.surge > 0 && Math.random() < dt * 22) {
      const a = Math.random() * Math.PI * 2, a2 = a + (Math.random() - 0.5) * 1.2;
      const p0 = new THREE.Vector3(Math.cos(a) * (R + 0.12), Math.sin(a) * (R + 0.12), 0.12).add(RING);
      const p1 = Math.random() < 0.5 ? new THREE.Vector3(Math.cos(a2) * (R - 0.05), Math.sin(a2) * (R - 0.05), 0.15).add(RING) : new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 1.15, 0.6 + Math.random() * 1.4, RING.z + 0.2);
      this.arcs.strike(p0, p1, 0.08 + Math.random() * 0.1, 0.35);
      if (Math.random() < 0.3) gameSound('flicker_buzz', 0.2, 1.4);
    }
    this.arcs.update(dt);
    // ---- the drum turns to its face; the wheel, the needle, the lever, the patch plug
    this.drumA = damp(this.drumA, this.turns * STEP, 9, dt);
    this.drum.rotation.x = this.drumA;
    this.wheel.rotation.z = damp(this.wheel.rotation.z, this.wheelA, 14, dt);
    this.needleA = damp(this.needleA, L0 ? Math.PI * (1.25 - 1.5 * (L0.key === HOME_ZONE ? 1 : L0.pct)) - L : 0, 5, dt);
    this.needle.rotation.z = this.needleA + (this.surge > 0 ? Math.sin(t * 40) * 0.04 : 0);
    if (this.leverT >= 0) {
      this.leverT += dt;
      const k = this.leverT < 0.25 ? this.leverT / 0.25 : this.leverT < 0.6 ? 1 : Math.max(0, 1 - (this.leverT - 0.6) / (this.deny > 0 ? 0.15 : 0.45));
      this.lever.rotation.x = -0.55 + k * 1.5;
      if (this.leverT > 1.1) { this.leverT = -1; this.lever.rotation.x = -0.55; }
    } else this.lever.rotation.x = -0.55;
    if (this.plugK < 1) {
      this.plugK = Math.min(1, this.plugK + dt * 2.2);
      const k = this.plugK, e = k * k * (3 - 2 * k);
      this.plugP.lerpVectors(this.plugFrom, this.plugTo, e);
      this.plugP.z = Math.sin(Math.PI * k) * 0.09;
      this.placePlug();
    }
    // ---- the switchboard: the operator's cord, the wheels, the key, the crank, the phone, the radio, the call lamp
    if (this.opK < 1) {
      this.opK = Math.min(1, this.opK + dt * 1.8);
      const k = this.opK, e = k * k * (3 - 2 * k);
      this.opPos.lerpVectors(this.opFrom, this.opTo, e);
      this.opPos.z += Math.sin(Math.PI * k) * 0.12;
      this.placeOp();
      if (this.opK >= 1) { gameSound('tc_clunk', 0.45); this.opDone?.(); this.opDone = null; }
    } else if (this.opHold > 0) {
      this.opHold -= dt;
      if (this.opHold <= 0) this.cordTo(null);
    } else if (!this.op.userData.placed) { this.op.userData.placed = true; this.placeOp(); }
    for (const w of this.wheels) { w.a = damp(w.a, w.want, 10, dt); w.g.children[0].rotation.x = w.a; }
    this.keyA = damp(this.keyA, this.pubMode ? 0.6 : -0.6, 12, dt);
    this.keyG.rotation.z = -this.keyA;
    this.dialT = Math.max(0, this.dialT - dt * 3);
    this.dialKey.rotation.x = this.dialT * 0.5;
    this.crankV = damp(this.crankV, 0, 1.6, dt);
    this.crank.rotation.x -= this.crankV * dt;
    this.radioT = Math.max(0, this.radioT - dt * 3);
    this.radioBtn.position.copy(P3(BM, 0.28, 2.18, 0.342 - this.radioT * 0.012));
    if (this.hostPlugT >= 0) {
      this.hostPlugT += dt;
      const k = Math.min(1, this.hostPlugT / 0.6), e = k * k * (3 - 2 * k), back = this.hostPlugT > 3 ? Math.min(1, (this.hostPlugT - 3) / 0.6) : 0;
      const to = this.hostJack.clone().add(this.v.set(0.012, 0, 0)), q = this.hostRest.clone().lerp(to, e * (1 - back));
      q.x += Math.sin(Math.PI * k) * 0.08 * (1 - back);
      this.hostPlug.position.copy(q);
      this.hostPlug.rotation.set(0, 0, 0);
      if (e > 0.5 && back < 0.5) this.hostPlug.rotation.z = -L;
      if (this.hostPlugT > 3.6) this.hostPlugT = -1;
    }
    if (this.invite) {
      this.ringT -= dt;
      this.lampCall.level = Math.sin(t * 14) > 0 ? 1 : 0.1;
      if (this.ringT <= 0) { this.ringT = 2.4; gameSound('phone_ring', 0.4); this.handW.kick(4); }
      const h = this.hots.find((q) => q.key === 'phone'); if (h) h.sub = this.invite.name;
    } else this.lampCall.level = 0.06;
    this.handset.position.y = Math.max(0, this.handW.update(dt)) * 0.01;
    this.handset.rotation.z = this.handW.x * 0.05;
    // ---- the cabinet: the doors, the picked trophy coming off its mount, trophies built a few a frame
    this.doorK = damp(this.doorK, this.sec === 'cabinet' ? 1 : 0, 4, dt);
    this.doors.forEach((d, i) => { d.rotation.y = (i === 0 ? -1 : 1) * this.doorK * 2.85; });
    for (const c of this.cubbies) {
      const want = c.i === this.picked ? 1 : 0;
      if (c.k === want && !want) continue;
      c.k = damp(c.k, want, 6, dt);
      if (Math.abs(c.k - want) < 1e-3) c.k = want;
      c.holder.position.set(c.base.x, c.base.y + c.k * 0.02, c.base.z + c.k * (CD + 0.32));
      c.holder.scale.setScalar(TS * (1 + c.k * 1.2));
      if (c.root) c.root.rotation.y = -0.3 + (want ? t * 0.6 : 0) * c.k;
    }
    this.pickL.intensity = damp(this.pickL.intensity, this.picked >= 0 ? 3.2 : 0, 6, dt);
    this.cabL.intensity = damp(this.cabL.intensity, this.picked >= 0 ? 4 : 11, 4, dt);
    if (this.entered && full && this.tq.length) for (let k = 0; k < 3 && this.tq.length; k++) this.buildTrophy(this.tq.shift()!);
    if (!full) return;
    // ---- dust in the middle trough's cone
    const L1 = this.tubes[0].light;
    this.dust.update(t, L1.position, this.v.set(0, -1, 0), Math.cos(1.0), Math.cos(0.4), 3.2, new THREE.Color(0xdfe8ff), 0.15);
    // ---- camera
    this.ptrS.x = damp(this.ptrS.x, this.ptr.x, 3, dt); this.ptrS.y = damp(this.ptrS.y, this.ptr.y, 3, dt);
    const goal = this.pose;
    const k = 1 - Math.exp(-dt * 4.5);
    this.camP.lerp(goal.pos, k); this.camL.lerp(goal.look, k); this.camF += (goal.fov - this.camF) * k;
    const par = this.spin.on ? 0 : this.sec === 'room' ? 1 : this.picked >= 0 ? 0.05 : 0.25;
    this.cam.position.set(this.camP.x - this.ptrS.x * 0.18 * par + Math.sin(t * 0.27) * 0.008, this.camP.y + this.ptrS.y * 0.06 * par + Math.sin(t * 0.39) * 0.005, this.camP.z);
    this.cam.lookAt(this.v.set(this.camL.x + this.ptrS.x * 0.3 * par, this.camL.y - this.ptrS.y * 0.12 * par, this.camL.z));
    this.cam.updateMatrixWorld();
    this.placeWords();
  }
}
