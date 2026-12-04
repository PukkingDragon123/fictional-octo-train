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
/** round 32: hand-set places, tried before the search, for the pieces the rooms' free floor could not take: each one
 *  art-directed (a corner of the monitor booth beside the CRT wall, the archive's back corner, a wall run) and checked
 *  against the doors, Dr. Calder's marks and the upgrades' places like any other (room space; rot: the way it faces) */
const SLOT: Record<string, [room: MenuRoomId, x: number, z: number, rot: number][]> = {
  // the monitor booth's back corner, beside the CRT wall: the tank's glow next to the feeds
  f_lab_aquarium: [['monitor', -2.25, -1.5, Math.PI / 2]],
  // round 32b: the archive's projection table flanked: the Lintel on its plinth to the left, the drawing office's
  // table to the right (the walk to the cabinets and the projection's orbit stay open; NaN: turned to the camera)
  s_lintel: [['archive', -0.95, -0.3, NaN]],
  f_lab_drafting_table: [['archive', 1.6, -0.45, NaN]],
  // round 32b: unit room 4: a spare gurney parked in the front corner, the sheet turned down for the next unit (the
  // establishing shot's left foreground); on the right wall, past the room's own N2 line, the copper manifold with the
  // radiator at its back end, where the opening shot sees it (the chair, the hatch, the crew's places and Dr. Calder's
  // mark stay clear)
  f_lab_gurney: [['subject', -1.25, 2.35, 0.95]],
  f_lab_pipe_manifold: [['subject', 3.21, 1.5, -Math.PI / 2]],
  f_lab_radiator: [['subject', 3.03, 0.95, -Math.PI / 2]],
  // round 32b: unit room 4's left side: the specimen fridge and the food fridge side by side in the back corner (the
  // hub's shot sees them past the technician), the scope cart, the drawing office's plan chest with its drawers to the
  // chair, the anatomy chart by the gurney; the valve radio at the manifold's front end
  f_lab_specimen_fridge: [['subject', -2.6, -1.85, 0.35]],
  d_fridge: [['subject', -2.05, -1.95, 0.3]],
  f_lab_scope_cart: [['subject', -2.1, -0.75, 0.9]],
  f_lab_plan_chest: [['subject', -1.72, 0.55, Math.PI / 2]],
  d_poster: [['subject', -1.9, 1.75, NaN]],
  f_lab_valve_radio: [['subject', 3.05, 2.05, -Math.PI / 2]],
  // round 32b: the night shift's coffee in the monitor booth's other back corner, across from the aquarium; the tea
  // trolley by the control room's airlock, at the talent bench's end; the eye-wash shower by the cold store (out of
  // the sample fridge's view); the centrifuge in the archive beside the drawing office's table, clear of the cabinets
  f_lab_coffee_station: [['monitor', 2.25, -1.5, -Math.PI / 2]],
  f_lab_tea_trolley: [['research', -2.35, 1.05, NaN]],
  f_lab_safety_shower: [['research', -1.85, -1.9, 0.4]],
  f_lab_centrifuge: [['archive', 2.85, -0.25, NaN]],
};
/** round 32b: the stations' sight lines (the control room's camera at each station, ../rooms/research.ts POSES, to what
 *  it looks at): nothing is set down between the two, nor where the camera stands (room space, floor x z to x z) */
const SIGHT: Partial<Record<MenuRoomId, [x0: number, z0: number, x1: number, z1: number][]>> = {
  research: [
    [-2.0, -0.8, -3.0, -2.4],     // the sample fridge
    [1.75, 1.35, 3.4, 1.55],      // the requisition pegboard
    [0.85, 0.4, 0.85, 2.85],      // the fab bay
    [0.25, -0.05, 2.6, 0.45],     // the clone vat
    [2.75, 0.75, 2.95, 2.9],      // the sealed bulkhead
    [-0.2, 1.55, -1.8, -0.05],    // the delivery dock
    [-1.2, 1.64, -2.9, 2.2],      // the talent bench
  ],
};
/** round 32b: where a statuette goes when no floor is left for it: on a bench, at its shelf size (room x z, surface) */
const SHELF: [room: MenuRoomId, x: number, z: number, surf: number][] = [['research', 3.18, -0.55, 1], ['research', -3.2, -0.75, 0], ['subject', -0.98, -0.42, 0]];
/** a hand-set piece's floor rectangle (room space, axis-aligned: its long side along the wall it is turned from) */
function slotRect(id: string, x: number, z: number, rot: number, pad = 0): [number, number, number, number] {
  const it = ITEM.get(id);
  const w = (it?.w || (it?.r ?? 0.4) * 2) / 2 + pad, d = (it?.d || (it?.r ?? 0.4) * 2) / 2 + pad;
  const side = Number.isFinite(rot) && Math.abs(Math.sin(rot)) > 0.7;
  return side ? [x - d, z - w, x + d, z + w] : [x - w, z - d, x + w, z + d];
}
/** where people stand (Dr. Calder's marks for each of the room's cameras): nothing is set down on them */
const STANDS: Partial<Record<MenuRoomId, [number, number][]>> = {
  research: [[1.35, 0.95], [1.2, 0.6], [-1.0, -0.6], [-0.95, 2.75], [-1.75, 1.45]],
  archive: [[1.55, 1.75]],
  subject: [[1.7, 1.5]],
};
/** round 32b: the airlock's walk into the control room (../rooms/research.ts DOOR_GAPS: the front wall's way out) */
const DOOR_WALK: [number, number, number, number] = [-3.3, 1.85, -1.6, 3.3];
/** what each room shows and must keep in sight: nothing is set down in front of it */
const KEEP: Partial<Record<MenuRoomId, [x0: number, z0: number, x1: number, z1: number][]>> = {
  // the console and the dissection table's aisle; the containment window and its cupboard; the airlock and the sealed
  // bulkhead in the front wall (the door wall's view) and the walk to them
  research: [[-1.4, -2.9, 1.4, -0.4], [1.6, -2.6, 3.5, 0.3], [-1.0, 2.0, 1.6, 3.3], [2.1, 1.8, 3.5, 3.3], DOOR_WALK],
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
/** the cells (G metres, room space) under anything solid between ankle and head height (a low piece: up to a little over
 *  its own top, so a sign or a board on the wall over it is no bar to it, a bench top is), and the upgrades' and people's places */
function occupancy(room: MenuRoom, top = 2.0): Uint8Array {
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
  const lo = room.floor.y + 0.06, hi = room.floor.y + top;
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
  // (the stations' sight lines; the hand-set places, kept for their pieces with a little room in front of them)
  for (const [x0, z0, x1, z1] of SIGHT[room.id] ?? []) {
    disc(x0, z0, 0.5);
    for (let t = 0; t <= 1; t += 0.04) disc(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.3);
  }
  for (const [id, list] of Object.entries(SLOT)) for (const [rm, x, z, rot] of list) if (rm === room.id) fill(...slotRect(id, x, z, rot, 0.15));
  return cells;
}
/** round 32: a hand-set place on a door's walk, a mark where Dr. Calder stands, or an upgrade's place */
function reserved(room: MenuRoom, x: number, z: number, r: number): boolean {
  for (const d of FAC_NODES) if (d.room === room.id) for (const [ux, uz] of UPGRADE_SPOTS[d.key] ?? []) if (Math.hypot(ux - x, uz - z) < 0.6 + r) return true;
  for (const [sx, sz] of STANDS[room.id] ?? []) if (Math.hypot(sx - x, sz - z) < 0.45 + r) return true;
  if (room.guideSpot && Math.hypot(room.guideSpot.pos.x - x, room.guideSpot.pos.z - z) < 0.45 + r) return true;
  return false;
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
/** is the rectangle of half extents hx, hz round x, z bare? (a long piece against a wall) */
function bareRect(cells: Uint8Array, x: number, z: number, hx: number, hz: number): boolean {
  const i0 = Math.floor((x - hx - X0) / G), i1 = Math.floor((x + hx - X0) / G), k0 = Math.floor((z - hz - Z0) / G), k1 = Math.floor((z + hz - Z0) / G);
  if (i0 < 0 || k0 < 0 || i1 >= NX || k1 >= NZ) return false;
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) if (cells[k * NX + i]) return false;
  return true;
}
/** the whole piece in the camera's frame, not against the lens; a tall one out of the picture's middle, the bottom middle open */
const _p = new THREE.Vector3();
function framed(room: MenuRoom, cam: THREE.PerspectiveCamera, x: number, y: number, z: number, r: number, h: number, loose = false, rz = r): boolean {
  const W = room.deco.matrixWorld;
  _p.set(x, y, z).applyMatrix4(W);
  if (Math.hypot(cam.position.x - _p.x, cam.position.z - _p.z) < 2.0) return false;
  for (const dx of [-r, r]) for (const dz of [-rz, rz]) for (const dy of [0, h]) {
    _p.set(x + dx, y + dy, z + dz).applyMatrix4(W).project(cam);
    if (_p.z > 1 || _p.z < -1 || Math.abs(_p.x) > (loose ? 0.99 : 0.96) || _p.y > (loose ? 0.98 : 0.94) || _p.y < -0.98) return false;
  }
  _p.set(x, y + h, z).applyMatrix4(W).project(cam);
  if (_p.y < -0.5) return false;
  _p.set(x, y, z).applyMatrix4(W).project(cam);
  // (round 32b: nor standing behind the room's menu keys, along the bottom of the picture)
  if (_p.y < -0.55 && Math.abs(_p.x) < 0.62) return false;
  if (!loose && h > 1.05 && Math.abs(_p.x) < 0.36) return false;
  return !(_p.y < -0.15 && Math.abs(_p.x) < 0.42);
}
/** is the piece cut by the edge of this camera's picture (some of it in, some out)? */
function cut(room: MenuRoom, cam: THREE.PerspectiveCamera, x: number, y: number, z: number, rx: number, rz: number, h: number): boolean {
  let n = 0;
  for (const dx of [-rx, rx]) for (const dz of [-rz, rz]) for (const dy of [0, h]) {
    _p.set(x + dx, y + dy, z + dz).applyMatrix4(room.deco.matrixWorld).project(cam);
    if (_p.z < 1 && _p.z > -1 && Math.abs(_p.x) < 1 && Math.abs(_p.y) < 1) n++;
  }
  return n > 0 && n < 8;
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
/** each room's camera at rest (../rooms/research.ts and archive.ts POSES.room; unit room 4: the hub's held shot) */
const REST: Partial<Record<MenuRoomId, [pos: [number, number, number], look: [number, number, number], fov: number]>> = {
  research: [[0.05, 1.72, 3.05], [0.4, 1.2, -1.2], 56],
  archive: [[0.35, 2.05, 3.25], [0, 1.15, -1.9], 58],
  subject: [[1.26, 1.65, 2.53], [0.06, 1.2, -0.35], 35.6],
};
/** a room's other views the operator rests on (the control room turned round to its door wall, ../rooms/research.ts
 *  POSES.door; unit room 4's opening wide shot): what the first cannot fit is set down where these see it whole */
const ALSO: Partial<Record<MenuRoomId, [pos: [number, number, number], look: [number, number, number], fov: number][]>> = {
  // (and the views at its stations: the clone vat by the right wall, the talent bench by the door: POSES.clone / talent)
  research: [[[0.27, 1.8, -0.7], [0.27, 1.2, 3.2], 64], [[0.25, 1.62, -0.05], [2.88, 1.3, 0.48], 56], [[-1.3, 1.6, 0.5], [-3.3, 0.95, 2.3], 52],
    // round 32: the delivery dock's view along the left wall, and the sealed bulkhead's (POSES.dock / sealed)
    [[-0.2, 1.75, 1.55], [-2.05, 0.45, -0.25], 58], [[2.75, 1.6, 0.75], [3.0, 1.15, 3.2], 58]],
  // unit room 4 from where every visit starts, the wide end of its shot (../room3d.ts shotTarget 'title' at k = 0)
  subject: [[[2.87, 2.68, 5.39], [0.15, 1.05, -0.05], 44]],
};
function poseCam(r: [pos: [number, number, number], look: [number, number, number], fov: number]): THREE.PerspectiveCamera {
  const c = new THREE.PerspectiveCamera(r[2], 16 / 9, 0.05, 60);
  c.position.set(...r[0]); c.lookAt(...r[1]);
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return c;
}
/** the room's camera where it rests (the room's own rest pose: the live camera flies to benches and boards). Unit room
 *  4's is the hub's held shot of it (../room3d.ts titleHold / prisonerK, title.ts HUB_HOLD), not the camera feed: what
 *  is set down there is seen round the unit when the operator is in the room */
function homeCam(cam: THREE.Camera, id: MenuRoomId): THREE.PerspectiveCamera {
  const r = REST[id];
  if (r) return poseCam(r);
  const c = (cam as THREE.PerspectiveCamera).clone();
  c.aspect = 16 / 9;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  return c;
}
// ---------------------------------------------------------------- finding the place
/** clear of every piece already standing on that floor or shelf */
function clear(f: Furnisher, id: string, sp: Spot, rect?: number[] | null, mates?: Set<string>): boolean {
  const it = ITEM.get(id)!;
  for (const p of f.list()) {
    if (p.surf !== sp.surf || mates?.has(p.uid)) continue;
    const o = ITEM.get(p.item);
    if (!o || o.under || it.under) continue;
    // (a long piece by its rectangle: the gap from the neighbour's centre to the box's edge)
    if (rect) { if (Math.hypot(Math.max(0, Math.abs(p.x - sp.x) - rect[0]), Math.max(0, Math.abs(p.z - sp.z) - rect[1])) < o.r * p.s * 0.85) return false; continue; }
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

/** round 32b: a statuette's place on a bench (a floor piece at its shelf size: the furnisher's own fits() keeps floor
 *  pieces off shelves, so the bench's edges and its neighbours are checked here) */
function shelfSpot(f: Furnisher, id: string, h: [MenuRoomId, number, number, number]): Spot | null {
  const it = ITEM.get(id);
  if (!it) return null;
  const rc = f.rect(h[3]), s = it.shelf ?? 0.42, m = it.r * s * 0.6;
  const c: Spot[] = [];
  for (let x = rc.minX + m; x <= rc.maxX - m + 1e-6; x += 0.05) for (let z = rc.minZ + m; z <= rc.maxZ - m + 1e-6; z += 0.05) c.push({ x, y: rc.y, z, surf: h[3], s });
  c.sort((a, b) => Math.hypot(a.x - h[1], a.z - h[2]) - Math.hypot(b.x - h[1], b.z - h[2]));
  // (the bench top bare under it: a ray down at its middle and round its base meets the bench, not a lamp or a rack)
  f.room.scene.updateMatrixWorld(true);
  const W = f.room.deco.matrixWorld, d = new THREE.Vector3(0, -1, 0), rb = it.r * s * 0.75;
  const free = (x: number, z: number) => {
    _t.set(x, rc.y, z).applyMatrix4(W);
    const top = _t.y;
    _ray.set(_t.setY(top + 0.8), d); _ray.far = 0.83; _ray.camera = f.room.camera;
    for (const q of _ray.intersectObject(f.room.scene, true)) {
      const m = q.object as THREE.Mesh;
      if (!m.isMesh || !solid(m.material)) continue;
      let o: THREE.Object3D | null = m, vis = true;
      while (o) { if (!o.visible) { vis = false; break; } o = o.parent; }
      if (vis) return q.point.y < top + 0.03;
    }
    return true;
  };
  return c.find((sp) => clear(f, id, sp) && [[0, 0], [rb, 0], [-rb, 0], [0, rb], [0, -rb]].every(([dx, dz]) => free(sp.x + dx, sp.z + dz))) ?? null;
}

/** round 30: a piece with no floor near its kept place stands anywhere else in the room the camera sees whole: against
 *  a wall first (the back wall, then the sides; its back to the wall), else out on the floor towards the frame's sides
 *  (the middle stays calm), turned to the camera */
function wallSpot(f: Furnisher, cam: THREE.PerspectiveCamera, cells: () => Uint8Array, id: string, loose = false, main?: THREE.PerspectiveCamera): { sp: Spot; rot: number } | null {
  const it = ITEM.get(id), bd = BOUNDS[f.room.id];
  if (!it || !bd || it.place === 'any' && it.h < 0.7) return null;
  const o = cells(), y = f.room.floor.y, r = it.r + 0.02, reach = r + 0.3, fwd = cam.getWorldDirection(new THREE.Vector3()).z > 0;
  const c: [Spot, number, number][] = [];
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) {
    const x = X0 + (i + 0.5) * G, z = Z0 + (k + 0.5) * G;
    if (x < bd[0] || x > bd[2] || z < bd[1] || z > bd[3]) continue;
    // which wall it backs onto (not the one behind the camera): its inward normal is the way it faces
    // (the far wall is the one the camera faces: the back wall from the room's view, the front from the door wall's)
    const dB = fwd ? bd[3] - z : z - bd[1], dL = x - bd[0], dR = bd[2] - x;
    const m = Math.min(dB, dL, dR), wall = m <= reach;
    _p.set(x, y, z).applyMatrix4(f.room.deco.matrixWorld);
    const rot = !wall ? Math.atan2(cam.position.x - _p.x, cam.position.z - _p.z) : m === dB ? (fwd ? Math.PI : 0) : m === dL ? Math.PI / 2 : -Math.PI / 2;
    // a long piece against a wall: its own rectangle, the long side along the wall (else the disc round it)
    const rect = wall && it.w && it.d ? (m === dB ? [it.w / 2, it.d / 2] : [it.d / 2, it.w / 2]) : null;
    const ex = rect ? rect[0] : r, ez = rect ? rect[1] : r;
    if (x - ex < bd[0] || x + ex > bd[2] || z - ez < bd[1] || z + ez > bd[3]) continue;
    if (rect ? !bareRect(o, x, z, rect[0] * 0.92, rect[1] * 0.92) : !bare(o, x, z, it.under ? 0.15 : r * (loose ? 0.8 : 0.9))) continue;
    if (!framed(f.room, cam, x, y, z, rect ? rect[0] : Math.max(0.12, it.r * 0.8), it.h, loose, rect ? rect[1] : Math.max(0.12, it.r * 0.8))) continue;
    // (set down for another of the room's views: not half in the corner of its main picture)
    if (main && cut(f.room, main, x, y, z, ex, ez, it.h)) continue;
    const sp: Spot = { x, y, z, surf: -1, s: 1 };
    if (!clear(f, id, sp, rect)) continue;
    // the back wall first, the snuggest fit to it, then out towards the frame's sides (the middle stays calm)
    _p.set(x, y, z).applyMatrix4(f.room.deco.matrixWorld).project(cam);
    c.push([sp, rot, (wall ? (m === dB ? 0 : 0.5) : 2) + m * 0.3 - Math.abs(_p.x) * 0.8]);
  }
  c.sort((a, b) => a[2] - b[2]);
  // (in sight: a spot hidden behind something rules out its neighbours too, so the test walks the whole room)
  const hid: Spot[] = [];
  for (const [sp, rot] of c) {
    if (hid.length >= 40) break;
    if (hid.some((q) => Math.hypot(q.x - sp.x, q.z - sp.z) < 0.35)) continue;
    if (seen(f.room, cam, sp.x, y + Math.max(0.05, it.h * 0.9), sp.z)) return { sp, rot };
    hid.push(sp);
  }
  return null;
}

export function installDelivery(furn: Map<MenuRoomId, Furnisher>, busy: () => boolean): { run(): void; dispose(): void } {
  const cams = new WeakMap<Furnisher, THREE.PerspectiveCamera>();
  const run = () => {
    if (busy()) return;
    for (const f of furn.values()) if (!cams.has(f)) cams.set(f, homeCam(f.room.camera, f.room.id));
    // round 32b: the Lintel left the clone vat's corner of the control room (under the floating keys there) for the
    // archive: a statue the delivery set there is lifted back into the tray, and set down again below
    const rf = furn.get('research'), lk = FAC_NODES.find((d) => d.stock === 's_lintel')?.key;
    const old = rf?.list().find((p) => p.item === 's_lintel' && Math.abs(p.x - 2.3) < 0.01 && Math.abs(p.z - 1.35) < 0.01);
    if (rf && old && lk && furn.has('archive') && !flag('mv:lintel', false)) { rf.remove(old.uid); rf.save(); setFlag('set:' + lk, false); setFlag('mv:lintel', true); }
    // (and what the delivery set down across a station's sight line, the sample fridge's above all, or on the airlock's
    // walk goes back to the tray)
    if (rf && !flag('mv:sight', false)) {
      setFlag('mv:sight', true);
      const [ax0, az0, ax1, az1] = DOOR_WALK;
      const near = (p: { x: number; z: number }, r: number) => p.x + r > ax0 && p.x - r < ax1 && p.z + r > az0 && p.z - r < az1 || (SIGHT.research ?? []).some(([x0, z0, x1, z1]) => {
        const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.z - z0) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(p.x - x0 - dx * t, p.z - z0 - dz * t) < 0.3 + r;
      });
      for (const p of rf.list()) {
        const it = ITEM.get(p.item), node = FAC_NODES.find((d) => d.stock === p.item);
        if (p.surf >= 0 || !it || it.under || !node || !near(p, it.r * p.s * 0.8)) continue;
        rf.remove(p.uid); setFlag('set:' + node.key, false);
      }
      rf.save();
    }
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
      // its kept places first; then anywhere else in its rooms a camera sees it whole (against a wall first)
      const homes = HOME[id] ?? [];
      // (the fallback spreads them: the room with the fewest pieces on its floor first)
      const floorN = (rm: MenuRoomId) => furn.get(rm)?.list().filter((q) => q.surf < 0).length ?? 99;
      const rooms = (['research', 'archive', 'subject'] as MenuRoomId[]).sort((a, b) => floorN(a) - floorN(b));
      const onShelf = (h: (typeof SHELF)[number]) => furn.get(h[0])?.list().filter((q) => q.surf === h[3] && ITEM.get(q.item)?.series === 'stance').length ?? 99;
      type Got = { f: Furnisher; sp: Spot; rot?: number; cam: THREE.PerspectiveCamera } | null;
      const tries: (() => Got)[] = [
        ...(SLOT[id] ?? []).map(([rm, x, z, rot]) => () => {
          const f = furn.get(rm); if (!f || !open(rm)) return null;
          const sp: Spot = { x, y: f.room.floor.y, z, surf: -1, s: 1 };
          // (the pieces set by hand side by side, a gurney under its wall's pipes, are meant to stand together)
          // (only where they stand at their own hand-set places: one the operator moved elsewhere is cleared like any other)
          const mates = new Set(f.list().filter((q) => q.item !== id && (SLOT[q.item] ?? []).some((h) => h[0] === rm && Math.abs(h[1] - q.x) < 0.02 && Math.abs(h[2] - q.z) < 0.02)).map((q) => q.uid));
          if (reserved(f.room, x, z, Math.min(0.5, (ITEM.get(id)?.r ?? 0.4) * 0.6)) || !clear(f, id, sp, null, mates)) return null;
          return { f, sp, rot: Number.isFinite(rot) ? rot : undefined, cam: cams.get(f)! };
        }),
        ...homes.map((h) => () => { const f = furn.get(h[0]); if (!f || !open(h[0])) return null; const cam = cams.get(f)!, sp = findSpot(f, cam, () => occOf(f), id, h); return sp ? { f, sp, cam } : null; }),
        ...rooms.flatMap((rm) => [null, ...(ALSO[rm] ?? [])].map((pose) => () => {
          const f = furn.get(rm); if (!f || !open(rm)) return null;
          const cam = pose ? poseCam(pose) : cams.get(f)!, w = wallSpot(f, cam, () => occOf(f), id, !!pose, pose ? cams.get(f) : undefined);
          return w ? { f, sp: w.sp, rot: w.rot, cam } : null;
        })),
        // (a statuette with no floor left: on a bench at its shelf size)
        // (spread along the benches: the one with the fewest on it first)
        ...(ITEM.get(id)?.series === 'stance' ? [...SHELF].sort((a, b) => onShelf(a) - onShelf(b)) : []).map((h) => () => { const f = furn.get(h[0]); if (!f || !open(h[0])) return null; const sp = shelfSpot(f, id, h); return sp ? { f, sp, cam: cams.get(f)! } : null; }),
      ];
      for (const t of tries) {
        let got: Got = null;
        try { got = t(); } catch (e) { console.warn('deco delivery', id, e); }
        if (!got) continue;
        const { f, sp, cam } = got;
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
