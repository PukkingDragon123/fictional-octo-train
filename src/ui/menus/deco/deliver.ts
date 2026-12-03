// THE LATTICE'S DECOR, DELIVERED (round 30): a piece of the lattice's decor deck (src/game/facilityTree.ts, the Decor
// and Curios branches, a node with `stock`) is handed over once and set down in a lab room the way a person would:
// in the room it belongs in, as near the place that room keeps for it as the room allows, turned to the room's
// camera. The small things go on desks and shelves (the monitor booth's desk, the archive's shelf, the control
// room's benches). For the floor, "allows" is read off the room itself: the floor under the piece must be bare (an
// occupancy grid rasterised from the room's own meshes: the set dressing, the stations, the upgrades already
// standing), clear of the places the lattice's upgrades (../lab/upgrades.ts) and Dr. Calder stand, of what the room
// shows (the console, the filing cabinets, the containment window) and of the other decor, inside the walls and in
// the camera's sight; the whole piece must sit in the room camera's frame, not against the lens, with the tall ones
// out of the middle of the picture and the bottom middle (where the room's menu floats) left open. A piece with no
// such place stands against a wall of a room the camera sees, its back to it (wallSpot; round 30, so every piece of
// the deck shows); only a piece with no wall left anywhere waits in the decorator's tray (./blueprint.ts).
// Nothing here is bought.
//   installDelivery(furnishers, busy) -> { run, dispose }   run() after a room registers
import * as THREE from 'three';
import { bus } from '../../../core/events';
import { FAC_NODES, facNode, facRank } from '../../../game/facilityTree';
import { facOpen } from '../../../game/labUnlocks';
import { SPOTS as UPGRADE_SPOTS } from '../lab/upgrades';
import type { MenuRoom, MenuRoomId } from '../menuRooms';
import type { Furnisher, Spot } from './furnish';
import { ITEM } from './pieces';
import { owned, addOwned, spare, flag, setFlag, newUid } from './store';

type Home = [room: MenuRoomId, x: number, z: number, surf?: number];
/** where each piece goes: rooms in order of preference, each with the place it keeps for it (room space; surf: a shelf);
 * unit room 4, the biggest, last: it takes what the control room and the archive have no floor for */
const HOME: Record<string, Home[]> = {
  // the bench kit: the control room's corners, the archive's sides
  f_lab_fume_hood: [['research', -2.3, -1.7], ['archive', -2.0, -1.6], ['subject', -2.2, -1.6]],
  f_lab_centrifuge: [['research', 2.5, -1.2], ['archive', 1.8, -1.6], ['subject', 2.3, -1.4]],
  f_lab_scope_cart: [['research', -1.2, 1.2], ['archive', -1.6, 1.4], ['subject', -2.0, 1.2]],
  f_lab_specimen_fridge: [['archive', -2.0, -2.0], ['research', 2.4, 0.4], ['subject', 2.4, -0.6]],
  f_lab_plan_chest: [['archive', 1.7, -2.0], ['research', -1.2, 1.6], ['subject', 2.3, 0.4]],
  f_lab_drafting_table: [['archive', -1.4, 1.6], ['research', 2.2, 1.6], ['subject', -2.0, 2.6]],
  f_lab_pipe_manifold: [['research', -2.3, 2.2], ['archive', 1.6, 1.8], ['subject', -2.2, -1.2]],
  // comforts: the night shift's corner
  f_lab_coffee_station: [['research', 2.2, 1.6], ['archive', -1.4, 1.2], ['subject', 2.4, 1.2]],
  f_lab_tea_trolley: [['archive', 1.2, 2.2], ['research', 2.2, 2.0], ['subject', 2.2, 2.0]],
  f_lab_valve_radio: [['research', 2.3, 0.9], ['archive', 1.6, 1.4], ['subject', -1.6, 1.8]],
  f_lab_radiator: [['research', -2.3, 2.0], ['archive', -1.8, 2.4], ['subject', 2.6, -1.0]],
  f_lab_aquarium: [['archive', -1.6, 2.2], ['research', 2.2, 2.2], ['subject', 2.2, 0.0]],
  f_lab_safety_shower: [['subject', -2.3, -0.3], ['research', 2.4, -0.2]],
  f_lab_gurney: [['research', -1.2, 1.8], ['archive', -1.2, 2.2], ['subject', 2.0, 2.6]],
  // homely
  d_rug: [['research', -0.3, 1.5], ['archive', -0.2, 2.0], ['subject', 0.0, 2.4]],
  d_poster: [['archive', -1.9, -1.2], ['research', -2.3, -1.2], ['subject', -2.2, 0.4]],
  d_fridge: [['research', -2.2, 2.3], ['archive', 1.6, 2.4], ['subject', 2.5, -1.8]],
  d_lava: [['monitor', -1.55, -0.6, 0], ['archive', -2.6, 1.6, 0]],
  // the collection: the staff headcases along the monitor desk's back edge, the inhabitants on the archive's shelf
  v_debtor: [['monitor', -1.2, -0.75, 0], ['archive', -2.85, 1.55, 0]], v_hazmat: [['monitor', -0.85, -0.75, 0], ['archive', -2.5, 1.55, 0]],
  v_voss: [['monitor', 1.2, -0.75, 0], ['archive', -2.85, 1.85, 0]], v_guard: [['monitor', 0.85, -0.75, 0], ['archive', -2.5, 1.85, 0]],
  v_cowerling: [['archive', -2.85, 1.55, 0], ['monitor', -0.4, -0.75, 0]], v_hush: [['archive', -2.5, 1.55, 0], ['monitor', 0.4, -0.75, 0]],
  v_tallyman: [['archive', -2.85, 1.85, 0], ['monitor', -0.1, -0.75, 0]], v_mirrorling: [['archive', -2.5, 1.85, 0], ['monitor', 0.15, -0.75, 0]],
  v_plushkin: [['monitor', 1.55, -0.75, 0], ['archive', -2.3, 1.7, 0]],
  // the statuettes: plinths at the archive's sides and the control room's front corners
  s_calder: [['research', 1.4, 2.0], ['archive', 1.4, 1.8], ['subject', 1.6, 0.2]], s_debtor: [['archive', -1.5, 0.8], ['research', -1.4, 2.0], ['subject', -1.6, 0.2]],
  s_guard: [['archive', 1.5, 0.8], ['research', 2.0, 2.2], ['subject', -1.4, 2.8]], s_voss: [['research', -1.6, 2.2], ['archive', -1.2, 2.0], ['subject', 1.4, 2.8]],
  s_lintel: [['archive', 1.2, 1.4], ['research', 1.8, 1.8], ['subject', -2.2, 3.2]], s_doe: [['archive', -1.2, 1.4], ['research', -1.8, 1.8], ['subject', 2.2, 3.2]],
  // the curios: the control room's scope bench and centrifuge bench, the monitor desk
  d_jar: [['research', -3.2, -1.4, 0], ['monitor', 0.0, -0.75, 0]],
  d_moth: [['research', 3.18, -1.2, 1], ['monitor', -0.45, -0.75, 0]],
  d_bobble: [['monitor', 0.45, -0.75, 0], ['archive', -2.4, 1.4, 0]],
};
/** where people stand (Dr. Calder's marks for each of the room's cameras): nothing is set down on them */
const STANDS: Partial<Record<MenuRoomId, [number, number][]>> = {
  research: [[1.35, 0.95], [1.2, 0.6], [-1.0, -0.6], [-0.95, 2.75], [-1.75, 1.45]],
  archive: [[1.55, 1.75]],
  subject: [[1.7, 1.5]],
};
/** what each room shows and must keep in sight: nothing is set down in front of it */
const KEEP: Partial<Record<MenuRoomId, [x0: number, z0: number, x1: number, z1: number][]>> = {
  // the console and the dissection table's aisle; the containment window and its cupboard
  research: [[-1.4, -2.9, 1.4, -0.4], [1.6, -2.6, 3.5, 0.3]],
  // the chair, the unit in it and the floor before it
  subject: [[-1.0, -2.3, 1.0, 1.4]],
  // the five filing cabinets and the walk to them; the display case beside them
  archive: [[-1.6, -3.5, 1.6, 1.3], [1.5, -3.5, 2.8, 0.6]],
};
/** each room's floor inside its walls (room space; ../title.ts gives the hub's upgrades the same) */
const BOUNDS: Partial<Record<MenuRoomId, [x0: number, z0: number, x1: number, z1: number]>> = {
  research: [-3.5, -2.9, 3.5, 3.2], archive: [-3.8, -3.5, 3.8, 3.3], subject: [-3.3, -2.3, 3.3, 4.0],
};
/** a menu room the operator can see: the control room and unit room 4 from the first day, the rest once opened */
const open = (id: MenuRoomId) => id === 'research' || id === 'subject' || (id === 'archive' ? facOpen('archive') : id === 'monitor' ? facOpen('monitors') : false);

// ---------------------------------------------------------------- the room's floor, read off its meshes
const G = 0.1, X0 = -6, Z0 = -6, NX = 120, NZ = 130;
const solid = (mat: THREE.Material | THREE.Material[]) => {
  const m = Array.isArray(mat) ? mat[0] : mat;
  return !!m && m.blending !== THREE.AdditiveBlending && !(m.transparent && !m.depthWrite && m.opacity < 0.5);
};
/** the cells (G metres, room space) under anything solid between ankle and head height, and the upgrades' and people's places */
function occupancy(room: MenuRoom): Uint8Array {
  const cells = new Uint8Array(NX * NZ);
  const fill = (x0: number, z0: number, x1: number, z1: number) => {
    const i0 = Math.max(0, Math.floor((x0 - X0) / G)), i1 = Math.min(NX - 1, Math.floor((x1 - X0) / G));
    const k0 = Math.max(0, Math.floor((z0 - Z0) / G)), k1 = Math.min(NZ - 1, Math.floor((z1 - Z0) / G));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) cells[k * NX + i] = 1;
  };
  const disc = (x: number, z: number, r: number) => {
    for (let dz = -r; dz <= r; dz += G) for (let dx = -r; dx <= r; dx += G) if (dx * dx + dz * dz <= r * r) fill(x + dx, z + dz, x + dx, z + dz);
  };
  room.scene.updateMatrixWorld(true);
  const toLocal = room.deco.matrixWorld.clone().invert();
  const mw = new THREE.Matrix4(), im = new THREE.Matrix4(), box = new THREE.Box3();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const lo = room.floor.y + 0.06, hi = room.floor.y + 2.0;
  const mesh = (m: THREE.Mesh) => {
    const g = m.geometry, pos = g.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh) : null;
    const idx = g.index, n = idx ? idx.count : pos.count;
    if (!g.boundingBox) g.computeBoundingBox();
    for (let k = 0; k < (inst ? inst.count : 1); k++) {
      if (inst) { inst.getMatrixAt(k, im); mw.multiplyMatrices(toLocal, m.matrixWorld).multiply(im); } else mw.multiplyMatrices(toLocal, m.matrixWorld);
      box.copy(g.boundingBox!).applyMatrix4(mw);
      if (box.max.y < lo || box.min.y > hi) continue;
      for (let i = 0; i + 2 < n; i += 3) {
        A.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(mw);
        B.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(mw);
        C.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(mw);
        if (Math.max(A.y, B.y, C.y) < lo || Math.min(A.y, B.y, C.y) > hi) continue;
        fill(Math.min(A.x, B.x, C.x), Math.min(A.z, B.z, C.z), Math.max(A.x, B.x, C.x), Math.max(A.z, B.z, C.z));
      }
    }
  };
  const walk = (o: THREE.Object3D) => {
    if (!o.visible || o === room.deco || o.userData.ghost) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && solid(m.material)) mesh(m);
    for (const c of o.children) walk(c);
  };
  walk(room.scene);
  // the lattice's upgrades for this room stand where ../lab/upgrades.ts keeps them, researched yet or not
  for (const d of FAC_NODES) if (d.room === room.id) for (const [x, z] of UPGRADE_SPOTS[d.key] ?? []) disc(x, z, 0.6);
  for (const [x, z] of STANDS[room.id] ?? []) disc(x, z, 0.45);
  for (const [x0, z0, x1, z1] of KEEP[room.id] ?? []) fill(x0, z0, x1, z1);
  if (room.guideSpot) disc(room.guideSpot.pos.x, room.guideSpot.pos.z, 0.45);
  return cells;
}
/** is the disc of radius r round x, z bare? */
function bare(cells: Uint8Array, x: number, z: number, r: number): boolean {
  const i0 = Math.floor((x - r - X0) / G), i1 = Math.floor((x + r - X0) / G), k0 = Math.floor((z - r - Z0) / G), k1 = Math.floor((z + r - Z0) / G);
  if (i0 < 0 || k0 < 0 || i1 >= NX || k1 >= NZ) return false;
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
    const cx = X0 + (i + 0.5) * G - x, cz = Z0 + (k + 0.5) * G - z;
    if (cx * cx + cz * cz <= (r + G * 0.5) * (r + G * 0.5) && cells[k * NX + i]) return false;
  }
  return true;
}
/** the whole piece in the camera's frame, not against the lens; a tall one out of the picture's middle, the bottom middle open */
const _p = new THREE.Vector3();
function framed(room: MenuRoom, cam: THREE.PerspectiveCamera, x: number, y: number, z: number, r: number, h: number): boolean {
  const W = room.deco.matrixWorld;
  _p.set(x, y, z).applyMatrix4(W);
  if (Math.hypot(cam.position.x - _p.x, cam.position.z - _p.z) < 2.0) return false;
  for (const dx of [-r, r]) for (const dz of [-r, r]) for (const dy of [0, h]) {
    _p.set(x + dx, y + dy, z + dz).applyMatrix4(W).project(cam);
    if (_p.z > 1 || _p.z < -1 || Math.abs(_p.x) > 0.96 || _p.y > 0.94 || _p.y < -0.98) return false;
  }
  _p.set(x, y + h, z).applyMatrix4(W).project(cam);
  if (_p.y < -0.5) return false;
  _p.set(x, y, z).applyMatrix4(W).project(cam);
  if (h > 1.05 && Math.abs(_p.x) < 0.36) return false;
  return !(_p.y < -0.15 && Math.abs(_p.x) < 0.42);
}
/** nothing solid between the camera and the piece's top (a wall, a cabinet, another piece) */
const _ray = new THREE.Raycaster(), _t = new THREE.Vector3();
function seen(room: MenuRoom, cam: THREE.PerspectiveCamera, x: number, y: number, z: number): boolean {
  _t.set(x, y, z).applyMatrix4(room.deco.matrixWorld);
  const d = _t.distanceTo(cam.position);
  _ray.set(cam.position, _t.sub(cam.position).normalize());
  _ray.far = d - 0.12;
  _ray.camera = cam;
  for (const h of _ray.intersectObject(room.scene, true)) {
    const m = h.object as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.Sprite).isSprite || !solid(m.material)) continue;
    let o: THREE.Object3D | null = m, vis = true;
    while (o) { if (!o.visible) { vis = false; break; } o = o.parent; }
    if (vis) return false;
  }
  return true;
}
/** the room's camera where it rests (taken the first time the room is seen: later it flies to benches and boards).
 *  Unit room 4's is the hub's held shot of it (../room3d.ts titleHold, title.ts HUB_HOLD: the push stopped at 0.6), not
 *  the camera feed: what is set down there is seen round the unit when the operator is in the room */
function homeCam(cam: THREE.Camera, id: MenuRoomId): THREE.PerspectiveCamera {
  if (id === 'subject') {
    const c = new THREE.PerspectiveCamera(35.6, 16 / 9, 0.05, 60);
    c.position.set(1.26, 1.65, 2.53); c.lookAt(0.06, 1.2, -0.35);
    c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    return c;
  }
  const c = (cam as THREE.PerspectiveCamera).clone();
  c.aspect = 16 / 9;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  return c;
}
// ---------------------------------------------------------------- finding the place
/** clear of every piece already standing on that floor or shelf */
function clear(f: Furnisher, id: string, sp: Spot): boolean {
  const it = ITEM.get(id)!;
  for (const p of f.list()) {
    if (p.surf !== sp.surf) continue;
    const o = ITEM.get(p.item);
    if (!o || o.under || it.under) continue;
    if (Math.hypot(p.x - sp.x, p.z - sp.z) < (o.r * p.s + it.r * sp.s) * 0.85) return false;
  }
  return true;
}
/** the kept place, else the free place nearest it: along its shelf, or anywhere on the room's floor */
function findSpot(f: Furnisher, cam: THREE.PerspectiveCamera, cells: () => Uint8Array, id: string, h: Home): Spot | null {
  const it = ITEM.get(id);
  if (!it) return null;
  const [, hx, hz, surf = -1] = h;
  if (surf >= 0) {
    const rc = f.rect(surf), s = it.shelf ?? 0.6;
    const c: Spot[] = [{ x: hx, y: rc.y, z: hz, surf, s }];
    for (let x = rc.minX; x <= rc.maxX + 1e-6; x += 0.1) for (let z = rc.minZ; z <= rc.maxZ + 1e-6; z += 0.1) c.push({ x, y: rc.y, z, surf, s });
    c.sort((a, b) => Math.hypot(a.x - hx, a.z - hz) - Math.hypot(b.x - hx, b.z - hz));
    return c.find((sp) => f.fits(id, sp) && clear(f, id, sp)) ?? null;
  }
  const bd = BOUNDS[f.room.id];
  if (!bd) return null;
  const o = cells(), y = f.room.floor.y, r = it.r + 0.04;
  const c: [Spot, number][] = [];
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) {
    const x = X0 + (i + 0.5) * G, z = Z0 + (k + 0.5) * G, d = Math.hypot(x - hx, z - hz);
    if (d > 3.5 || x - r < bd[0] || x + r > bd[2] || z - r < bd[1] || z + r > bd[3]) continue;
    if (!bare(o, x, z, it.under ? 0.15 : r)) continue;
    const sp: Spot = { x, y, z, surf: -1, s: 1 };
    if (framed(f.room, cam, x, y, z, Math.max(0.12, it.r * 0.85), it.h) && clear(f, id, sp)) c.push([sp, d]);
  }
  c.sort((a, b) => a[1] - b[1]);
  // the nearest the camera can see (a few tries: a ray each)
  for (const [sp] of c.slice(0, 12)) if (seen(f.room, cam, sp.x, y + Math.max(0.05, it.h * 0.9), sp.z)) return sp;
  return null;
}

/** round 30: a piece with no floor near its kept place stands against a wall the camera sees (the back wall first,
 *  then the sides), its back to the wall: anywhere along it the floor is bare, the piece whole in the frame, in sight */
function wallSpot(f: Furnisher, cam: THREE.PerspectiveCamera, cells: () => Uint8Array, id: string): { sp: Spot; rot: number } | null {
  const it = ITEM.get(id), bd = BOUNDS[f.room.id];
  if (!it || !bd || it.place === 'any' && it.h < 0.7) return null;
  const o = cells(), y = f.room.floor.y, r = it.r + 0.02, reach = r + 0.3;
  const c: [Spot, number, number][] = [];
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) {
    const x = X0 + (i + 0.5) * G, z = Z0 + (k + 0.5) * G;
    if (x - r < bd[0] || x + r > bd[2] || z - r < bd[1] || z + r > bd[3]) continue;
    // which wall it backs onto (not the one behind the camera): its inward normal is the way it faces
    const dB = z - bd[1], dL = x - bd[0], dR = bd[2] - x;
    const m = Math.min(dB, dL, dR);
    if (m > reach) continue;
    const rot = m === dB ? 0 : m === dL ? Math.PI / 2 : -Math.PI / 2;
    if (!bare(o, x, z, it.under ? 0.15 : r * 0.9)) continue;
    if (!framed(f.room, cam, x, y, z, Math.max(0.12, it.r * 0.8), it.h)) continue;
    const sp: Spot = { x, y, z, surf: -1, s: 1 };
    if (!clear(f, id, sp)) continue;
    // the back wall first, the snuggest fit to it, then out towards the frame's sides (the middle stays calm)
    _p.set(x, y, z).applyMatrix4(f.room.deco.matrixWorld).project(cam);
    c.push([sp, rot, (m === dB ? 0 : 1) + m * 0.8 - Math.abs(_p.x) * 0.4]);
  }
  c.sort((a, b) => a[2] - b[2]);
  for (const [sp, rot] of c.slice(0, 16)) if (seen(f.room, cam, sp.x, y + Math.max(0.05, it.h * 0.9), sp.z)) return { sp, rot };
  return null;
}

export function installDelivery(furn: Map<MenuRoomId, Furnisher>, busy: () => boolean): { run(): void; dispose(): void } {
  const cams = new WeakMap<Furnisher, THREE.PerspectiveCamera>();
  const run = () => {
    if (busy()) return;
    for (const f of furn.values()) if (!cams.has(f)) cams.set(f, homeCam(f.room.camera, f.room.id));
    const occs = new Map<Furnisher, Uint8Array>();
    const occOf = (f: Furnisher) => { let o = occs.get(f); if (!o) { o = occupancy(f.room); occs.set(f, o); } return o; };
    for (const d of FAC_NODES) {
      const id = d.stock;
      if (!id || !ITEM.has(id) || facRank(d.key) < 1) continue;
      // handed over once, on this browser
      if (!flag('fac:' + d.key, false)) { if (owned(id) < 1) addOwned(id, 1); setFlag('fac:' + d.key, true); }
      if (flag('set:' + d.key, false)) continue;
      // the operator already set it down by hand: nothing to do
      if (spare(id) < 1) { setFlag('set:' + d.key, true); continue; }
      // its kept places first; then against a wall of its rooms, then of any room the operator can see
      const homes = HOME[id] ?? [];
      const rooms = [...new Set<MenuRoomId>([...homes.map((h) => h[0]), 'research', 'archive', 'subject'])];
      const tries: (() => { f: Furnisher; sp: Spot; rot?: number } | null)[] = [
        ...homes.map((h) => () => { const f = furn.get(h[0]); if (!f || !open(h[0])) return null; const sp = findSpot(f, cams.get(f)!, () => occOf(f), id, h); return sp ? { f, sp } : null; }),
        ...rooms.map((rm) => () => { const f = furn.get(rm); if (!f || !open(rm)) return null; const w = wallSpot(f, cams.get(f)!, () => occOf(f), id); return w ? { f, sp: w.sp, rot: w.rot } : null; }),
      ];
      for (const t of tries) {
        let got: { f: Furnisher; sp: Spot; rot?: number } | null = null;
        try { got = t(); } catch (e) { console.warn('deco delivery', id, e); }
        if (!got) continue;
        const { f, sp } = got, cam = cams.get(f)!;
        const at = new THREE.Vector3(sp.x, sp.y, sp.z).applyMatrix4(f.room.deco.matrixWorld);
        f.spawn({ uid: newUid(), item: id, x: sp.x, y: sp.y, z: sp.z, rot: got.rot ?? Math.atan2(cam.position.x - at.x, cam.position.z - at.z), surf: sp.surf, s: sp.s });
        f.save();
        setFlag('set:' + d.key, true);
        break;
      }
    }
  };
  const offs = [
    bus.on('researchUnlocked', (k: string) => { if (facNode(String(k))?.stock) run(); }),
    bus.on('facOpened', () => run()),
  ];
  queueMicrotask(run);
  return { run, dispose: () => { for (const o of offs) o(); } };
}
