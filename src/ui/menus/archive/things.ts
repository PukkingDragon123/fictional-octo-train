// THE SET'S THINGS (round 44): what stands in the scenes, as finished models (public/models/tree/set, one mesh and one
// small baked picture each, at its own size in metres): crates, tables, machines, hung meat, the sentry. Poly Haven's
// (scripts/treeModels.list.mjs, SET_MODELS) or made for the game (tools/blender/tree/made.py). Used through Kit.prop.
import * as THREE from 'three';
import { grab, read } from './nodes';

export interface Thing { geo: THREE.BufferGeometry; mat: THREE.Material; /** its size in metres */ size: THREE.Vector3; /** the file's unit in metres */ k: number }
const cache = new Map<string, Promise<Thing>>();
/** fetched and read once, for as long as the screen is up */
export function thing(key: string, low: boolean): Promise<Thing> {
  let p = cache.get(key); if (p) return p;
  p = grab(`set/${key}`).then(read).then((m) => {
    m.mr.dispose(); const g = m.geo, P = g.getAttribute('position'), lo = new THREE.Vector3(9, 9, 9), hi = lo.clone().negate(), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); lo.min(v); hi.max(v); }
    g.boundingBox = new THREE.Box3(lo, hi); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.userData.shared = true;
    const mat = low ? new THREE.MeshLambertMaterial({ map: m.map }) : new THREE.MeshStandardMaterial({ map: m.map, roughness: 0.66, metalness: 0 }); return { geo: g, mat, k: m.k, size: hi.clone().sub(lo).multiplyScalar(m.k) };
  });
  cache.set(key, p); p.catch(() => cache.delete(key)); return p;
}
export function thingsGone() { for (const p of cache.values()) p.then((m) => { m.geo.dispose(); (m.mat as THREE.MeshLambertMaterial).map?.dispose(); m.mat.dispose(); }).catch(() => undefined); cache.clear(); }
