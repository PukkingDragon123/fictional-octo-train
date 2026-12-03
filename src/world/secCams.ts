// SECURITY CAMERAS (round 31): every level with rooms gets a few CCTV cameras, mounted high in room corners and
// looking down the room's diagonal. They are real models in the world (a steel corner plate, a knuckle arm, a sun-
// hooded cream housing with a glass lens in a chrome ring, a red tally lamp that blinks, the cable taped down the
// wall), placed the same way every time from the level's own layout (no save data: the rooms decide), panning
// slowly. Each is numbered (CAM 01, 02...) for the feed desk (src/game/feeds.ts), which renders what its lens sees.
//
//   camSpots(zone)          the mounts for a level (pure: rooms, walls, floor; deterministic)
//   installSecCams(game)    builds and animates them for the level in view; G.secCams.list() the live ones
import * as THREE from 'three';
import { G } from '../game/G';
import { bus } from '../core/events';
import { ModelBuilder } from '../gfx/modelBuilder';
import { worldMaterial, U } from '../gfx/materials';
import { wallDef, WALL_H } from './defs';
import type { Zone } from './zone';
import type { Game } from '../game/game';

export interface CamSpot {
  /** CAM number (1-based, stable for the level) */
  num: number;
  /** the corner tile and the diagonal the lens looks along (into the room) */
  tx: number; ty: number; dx: number; dz: number;
  /** the lens in world metres */
  x: number; y: number; z: number;
  /** the room's name (the feed's own caption is only its number) */
  room: string;
}
export interface SecCam extends CamSpot {
  root: THREE.Group;
  head: THREE.Group;
  led: THREE.Mesh;
  /** the base yaw (world, rad, three's rotation.y) and the pan sweep */
  baseYaw: number; sweep: number; phase: number;
  /** current pan (rad) */
  pan: number;
}

/** how far the lens sits out from the room's corner along the diagonal (m), and how far down from the wall top */
const OUT = 0.4, DROP = 0.42;
/** model scale: a touch over life size so it reads from the iso camera */
const SC = 1.4;
const NO_CAMS = new Set(['exit', 'corrupt', 'lobby_void']);
const spotCache = new WeakMap<Zone, CamSpot[]>();
/** the tilt of the head (down from level) */
export const CAM_TILT = 0.42;

function hash(a: number, b: number, c: number) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/** wall height of a wall id (0 = none) */
function wallH(id: number): number { if (!id) return 0; try { const w = wallDef(id); return w.seeThrough || w.low ? 0 : (w.height ?? WALL_H); } catch { return 0; } }

/** the camera mounts of a level: a corner of each sizeable room, spread out, the longest view first */
export function camSpots(z: Zone): CamSpot[] {
  const hit = spotCache.get(z);
  if (hit) return hit;
  const out: CamSpot[] = [];
  spotCache.set(z, out);
  // the exit, the void and the unrendered level carry no wiring
  if (NO_CAMS.has(z.key)) return out;
  const cands: (CamSpot & { score: number })[] = [];
  const ok = (x: number, y: number) => z.inb(x, y) && z.floor[z.idx(x, y)] !== 0;
  for (const r of z.rooms) {
    if (!r.id || r.type === 'none' || r.type === 'outside') continue;
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    if (w < 4 || h < 4 || w * h < 20) continue;
    let best: (CamSpot & { score: number }) | null = null;
    for (const [cx, cy, sx, sy] of [[r.x0, r.y0, 1, 1], [r.x1, r.y0, -1, 1], [r.x0, r.y1, 1, -1], [r.x1, r.y1, -1, -1]] as const) {
      if (!ok(cx, cy) || z.room[z.idx(cx, cy)] !== r.id) continue;
      // the two walls that make the corner (north / south and west / east of the tile)
      const wy = sy > 0 ? z.wallN[z.idx(cx, cy)] : z.inb(cx, cy + 1) ? z.wallN[z.idx(cx, cy + 1)] : 0;
      const wx = sx > 0 ? z.wallW[z.idx(cx, cy)] : z.inb(cx + 1, cy) ? z.wallW[z.idx(cx + 1, cy)] : 0;
      const hh = Math.min(wallH(wy), wallH(wx));
      if (hh < 2.3) continue;
      // the view down the diagonal: how many tiles of this room's floor before it stops
      let run = 0;
      for (let s = 1; s < 40; s++) {
        const x = cx + sx * s, y = cy + sy * s;
        if (!ok(x, y) || z.room[z.idx(x, y)] !== r.id) break;
        run = s;
      }
      if (run < 3) continue;
      const kx = sx > 0 ? cx : cx + 1, ky = sy > 0 ? cy : cy + 1;
      const l = Math.SQRT1_2;
      const spot = {
        num: 0, tx: cx, ty: cy, dx: sx * l, dz: sy * l,
        x: kx + sx * l * OUT * SC, z: ky + sy * l * OUT * SC, y: z.heightAt(cx, cy) + hh - DROP * SC,
        room: r.name, score: run * 2 + Math.sqrt(w * h) + hash(cx, cy, z.seed) * 3,
      };
      if (!best || spot.score > best.score) best = spot;
    }
    if (best) cands.push(best);
  }
  cands.sort((a, b) => b.score - a.score);
  const max = Math.max(3, Math.min(9, Math.round((z.W * z.H) / 2400)));
  for (const c of cands) {
    if (out.length >= max) break;
    if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 13)) continue;
    const { score: _s, ...spot } = c;
    out.push(spot);
  }
  // numbered in reading order across the level (west to east, north to south in bands)
  out.sort((a, b) => (Math.floor(a.z / 24) - Math.floor(b.z / 24)) || (a.x - b.x));
  out.forEach((o, i) => { o.num = i + 1; });
  return out;
}

// ---------------------------------------------------------------- the model (built once, shared)
let geo: { base: THREE.BufferGeometry; head: THREE.BufferGeometry; led: THREE.BufferGeometry } | null = null;
function models() {
  if (geo) return geo;
  // the base: a steel plate on the corner, a knuckle arm out to the pan joint, the cable down the wall. Model space:
  // +z looks into the room, the corner is behind at -OUT, the pan joint at the origin.
  const b = new ModelBuilder();
  b.push().translate(0, 0, -OUT + 0.11);
  b.box(0, -0.12, 0, 0.15, 0.2, 0.025, 'metal_grey', { color: 0xc4c6be });
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cylinderZ(sx * 0.055, -0.02 + sy * 0.075 - 0.002, 0.012, 0.009, 0.01, 6, 'chrome');
  b.pop();
  b.cylinderZ(0, -0.035, -OUT + 0.2, 0.017, OUT - 0.2, 8, 'metal_dark');
  b.box(0, -0.06, -0.02, 0.045, 0.05, 0.05, 'metal_dark');
  b.cylinder(0, -0.02, 0, 0.026, 0.03, 8, 'metal_grey');
  // the cable: out of the plate, down the corner, taped
  b.box(0.05, -0.62, -OUT + 0.09, 0.016, 0.52, 0.016, 'rubber_black');
  for (const y of [-0.3, -0.52]) b.box(0.05, y, -OUT + 0.09, 0.026, 0.022, 0.024, 'plastic_white', { color: 0xb8b0a0 });
  // the head (pan, then a fixed tilt): a cream enamel housing under a sun hood, the lens in a chrome ring
  const h = new ModelBuilder();
  h.push().rotateX(CAM_TILT);
  h.box(0, -0.115, 0.11, 0.13, 0.105, 0.3, 'plastic_white', { color: 0xe2dccb });
  h.box(0, -0.122, 0.255, 0.122, 0.09, 0.012, 'metal_grey');
  // the hood: a top plate and two short cheeks, a touch wider than the housing
  h.box(0, -0.008, 0.13, 0.158, 0.012, 0.36, 'plastic_white', { color: 0xcfc9b8 });
  for (const sx of [-1, 1]) h.box(sx * 0.074, -0.06, 0.22, 0.01, 0.05, 0.16, 'plastic_white', { color: 0xcfc9b8 });
  // lens: a chrome ring, dark glass inside, a catch-light speck
  h.cylinderZ(0, -0.069, 0.265, 0.042, 0.03, 10, 'chrome');
  h.cylinderZ(0, -0.069, 0.293, 0.033, 0.006, 10, 'glass_dark', { emissive: 0.06 });
  h.box(-0.012, -0.05, 0.297, 0.01, 0.008, 0.002, 'plastic_white', { emissive: 0.4 });
  // the back: a dark cap, the cable gland, the bracket up to the pan joint
  h.box(0, -0.115, -0.045, 0.12, 0.095, 0.02, 'plastic_black');
  h.cylinderZ(0.03, -0.1, -0.07, 0.01, 0.03, 6, 'rubber_black');
  h.box(0, -0.06, 0.02, 0.03, 0.06, 0.03, 'metal_dark');
  h.pop();
  const l = new ModelBuilder();
  l.push().rotateX(CAM_TILT);
  l.box(0.046, -0.06, 0.259, 0.016, 0.016, 0.01, 'led_red', { emissive: 1 });
  l.pop();
  geo = { base: b.build(), head: h.build(), led: l.build() };
  return geo;
}

/** the model of one camera, placed at its spot (also used by the gallery / dev) */
export function buildCam(s: CamSpot): SecCam {
  const g = models();
  const mat = worldMaterial({});
  const root = new THREE.Group();
  root.name = 'secCam:' + s.num;
  const base = new THREE.Mesh(g.base, mat);
  const head = new THREE.Group();
  const hm = new THREE.Mesh(g.head, mat);
  const led = new THREE.Mesh(g.led, mat);
  head.add(hm, led);
  root.add(base, head);
  root.position.set(s.x, s.y, s.z);
  root.scale.setScalar(SC);
  // model +z along the view diagonal
  const baseYaw = Math.atan2(s.dx, s.dz);
  root.rotation.y = baseYaw;
  for (const m of [base, hm, led]) { m.castShadow = false; m.receiveShadow = true; }
  root.userData.secCam = s.num;
  return { ...s, root, head, led, baseYaw, sweep: 0.32 + hash(s.tx, s.ty, 7) * 0.12, phase: hash(s.ty, s.tx, 3) * Math.PI * 2, pan: 0 };
}

/** where a camera's lens is and which way it looks right now (for the feed) */
export function camPose(c: SecCam, pos: THREE.Vector3, dir: THREE.Vector3) {
  const yaw = c.baseYaw + c.pan;
  // the lens: the pan joint plus the tilted housing's nose
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const ct = Math.cos(CAM_TILT), st = Math.sin(CAM_TILT);
  pos.set(c.x + fx * 0.32 * SC * ct, c.y - (0.069 + 0.3 * st) * SC, c.z + fz * 0.32 * SC * ct);
  dir.set(fx * ct, -st, fz * ct).normalize();
}

// ---------------------------------------------------------------- the system
export class SecCams {
  private group = new THREE.Group();
  private cams: SecCam[] = [];
  private zoneKey = '';
  private t = 0;
  /** a feed is watching this camera (it holds still for the picture to read; its lamp stays on) */
  watched = new Set<number>();

  constructor(private g: Game) {
    this.group.name = 'secCams';
    g.pr.scene.add(this.group);
    bus.on('zoneView', (z: Zone) => this.build(z));
    if (g.view?.zone) this.build(g.view.zone);
  }

  list(): SecCam[] { return this.cams; }

  private build(z: Zone) {
    if (z.key === this.zoneKey) return;
    this.zoneKey = z.key;
    this.group.clear();
    this.cams = [];
    let spots: CamSpot[] = [];
    try { spots = camSpots(z); } catch (e) { console.warn('secCams', e); }
    for (const s of spots) { const c = buildCam(s); this.cams.push(c); this.group.add(c.root); }
  }

  update(dt: number) {
    this.t += dt;
    // the iso cutaway saws the walls on the camera's side down to stubs: a camera whose corner has lost both its
    // walls goes with them (it never hangs in the air); one wall still standing holds it up
    const P = U.uPlayerPos.value, F = U.uCamFwd.value, Wd = U.uCutWide.value;
    const cutOn = U.uCutOn.value > 0.5 && !G.pr?.eyeCamera;
    const tcx = -Math.sign(F.x), tcz = -Math.sign(F.y);
    const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const wallCut = (ahead: number, lat: number) => ss(0.1, 0.45, ahead) * ss(Wd + 1.5, Wd - 1, ahead) * ss(Wd + 1.5, Wd - 1.5, lat) > 0.5;
    for (const c of this.cams) {
      if (cutOn) {
        const kx = c.dx > 0 ? c.tx : c.tx + 1, kz = c.dz > 0 ? c.ty : c.ty + 1;
        c.root.visible = !(wallCut((kz - P.z) * tcz, Math.abs(kx - P.x)) && wallCut((kx - P.x) * tcx, Math.abs(kz - P.z)));
      } else c.root.visible = true;
      // a slow pan, a pause at each end (a feed being watched holds still)
      const held = this.watched.has(c.num);
      const u = Math.sin(this.t * 0.16 + c.phase);
      const goal = held ? c.pan : Math.sign(u) * Math.min(1, Math.abs(u) * 1.6) * c.sweep;
      c.pan += (goal - c.pan) * Math.min(1, dt * 1.5);
      c.head.rotation.y = c.pan;
      // the tally lamp: a slow blink, steady while watched
      c.led.visible = held || ((this.t * 0.9 + c.phase) % 1) < 0.55;
    }
  }
}

export function installSecCams(g: Game): SecCams {
  const s = new SecCams(g);
  (g as unknown as { secCams: SecCams }).secCams = s;
  g.addSystem({ name: 'secCams', update: (dt: number) => s.update(dt) });
  return s;
}
