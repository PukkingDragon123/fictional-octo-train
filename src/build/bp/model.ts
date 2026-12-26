// What a build piece looks like, for everything that draws one by hand: the held piece, the tray, a frame going up,
// a wall coming down. Objects are the game's own geometry; a wall is raised board by board.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { worldMaterial } from '../../gfx/materials';
import { wallDef, wallId } from '../../world/defs';
import { objDef, objectGeometry } from '../../world/objects';
import { objectMatrix } from '../../world/chunkMesher';
import type { Zone, TileObject } from '../../world/zone';
import type { Piece } from '../pieces';

export const DOOR_COL: Record<string, string> = { door_metal: 'metal_grey', door_house: 'wood_dark' };
const cache = new Map<string, THREE.BufferGeometry | null>();

/** the finished piece, standing on y = 0 round the middle of its footprint (a wall: round the middle of its edge, along x) */
export function pieceGeo(pc: Piece): THREE.BufferGeometry | null {
  const hit = cache.get(pc.key); if (hit) return hit;
  let g: THREE.BufferGeometry | null = null;
  if (pc.kind === 'obj') { const d = objDef(pc.obj!); g = d ? objectGeometry(d, { uid: -1, key: pc.obj!, x: 0, y: 0, rot: 0, state: {} }) : null; } else g = wallGeo(pc);
  if (g) cache.set(pc.key, g); return g;
}
/** forget the shapes (a Blender model arrived) */
export const dropGeos = () => cache.clear();

function wallGeo(pc: Piece): THREE.BufferGeometry {
  const mb = new ModelBuilder(), wd = wallDef(wallId(pc.wall!)), h = pc.kind === 'door' ? 2.7 : wd?.height ?? 2.7, th = wd?.thick ?? 0.12, tex = wd?.tex ?? 'metal_grey';
  if (pc.wall === 'railing') {
    for (const x of [-0.48, 0, 0.48]) mb.box(x, 0, 0, 0.05, 1.0, 0.05, 'metal_rusty');
    for (const y of [0.45, 0.95]) mb.box(0, y, 0, 1, 0.05, 0.06, 'metal_rusty');
    return mb.build();
  }
  if (pc.kind === 'door') {
    for (const x of [-0.45, 0.45]) mb.box(x, 0, 0, 0.1, h, th + 0.04, tex);
    mb.box(0, 2.1, 0, 0.8, 0.12, th + 0.04, 'metal_dark'); mb.box(0, 2.22, 0, 0.8, h - 2.22, th, tex);
    const leaf = DOOR_COL[pc.doorStyle ?? 'door_metal'] ?? 'metal_grey';
    mb.box(0, 0.02, 0, 0.78, 1.04, 0.06, leaf); mb.box(0, 1.06, 0, 0.78, 1.03, 0.06, leaf); mb.box(0.3, 0.98, 0.05, 0.06, 0.1, 0.05, 'metal_dark');
    return mb.build();
  }
  // courses of boards or plates, each its own part, with the posts they are fixed to
  const n = 7, wood = pc.wall === 'wood_built';
  for (const x of [-0.46, 0.46]) mb.box(x, 0, 0, 0.08, h, th * 0.9, wood ? 'wood_dark' : 'metal_dark');
  for (let i = 0; i < n; i++) mb.box(0, (h / n) * i, 0, 1, h / n - 0.012, th, tex, { uvScale: 1 });
  return mb.build();
}

/** leaves are pictures on flat cards: drawn with their holes, and never ruled round */
export const leafy = (pc: Piece) => pc.kind === 'obj' && !!objDef(pc.obj!)?.foliage;
export const leafMat = () => worldMaterial({ noVis: true, noFog: true, noGrid: true, alphaTest: 0.5, doubleSide: true });
/** the same in blue ink */
export const leafInk = () => { const m = worldMaterial({ noVis: true, noFog: true, noGrid: true, alphaTest: 0.5, doubleSide: true, bldTag: 'leafInk' } as never) as THREE.MeshLambertMaterial; m.color.setRGB(0.5, 0.95, 5); return m; };
/** the lines of a shape, its flat cards left out when it has leaves */
export function edgesOf(g: THREE.BufferGeometry, deg: number, leaves = false): THREE.EdgesGeometry {
  if (!leaves) return new THREE.EdgesGeometry(g, deg);
  const p = g.getAttribute('position'), ix = g.index, n = ix ? ix.count : p.count, at = (i: number) => (ix ? ix.getX(i) : i), key = (i: number) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  const up = new Map<string, string>(), find = (k: string): string => { let r = k; while (up.get(r) !== r) r = up.get(r)!; up.set(k, r); return r; }, ks: string[] = [];
  for (let i = 0; i < n; i++) { const k = key(at(i)); ks.push(k); if (!up.has(k)) up.set(k, k); if (i % 3) up.set(find(k), find(ks[i - 1])); }
  const size = new Map<string, number>(); for (const k of up.keys()) size.set(find(k), (size.get(find(k)) ?? 0) + 1);
  const out: number[] = []; for (let i = 0; i < n; i++) if (size.get(find(ks[i]))! > 4) { const v = at(i); out.push(p.getX(v), p.getY(v), p.getZ(v)); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return new THREE.EdgesGeometry(q, deg);
}

const _e = new THREE.Matrix4();
/** where a piece stands: on its tiles, or along its edge (side 0 north, 1 west) */
export function pieceMatrix(z: Zone, pc: Piece, x: number, y: number, rot: number, side: number): THREE.Matrix4 {
  if (pc.kind === 'obj') return objectMatrix(z, { uid: -1, key: pc.obj!, x, y, rot, state: {} } as unknown as TileObject, objDef(pc.obj!)!);
  const h = z.heightAt(x, y);
  return side === 0 ? new THREE.Matrix4().makeTranslation(x + 0.5, h, y) : new THREE.Matrix4().makeTranslation(x, h, y + 0.5).multiply(_e.makeRotationY(Math.PI / 2));
}
/** the footprint in tiles at a rotation */
export const foot = (pc: Piece, rot: number): [number, number] => { const w = pc.w ?? 1, d = pc.d ?? 1; return rot % 2 === 0 ? [w, d] : [d, w]; };
