// A PIECE IN PIECES (round 43): splits a finished model into the parts it was put together from, so a frame can be
// built part by part and a demolished one can come apart. Triangles that share a corner are one component; the small
// ones ride with whatever they touch. Parts are ordered as they would be raised: from the ground up.
import * as THREE from 'three';
import { itemGeometry } from '../../items/itemMeshes';
import { itemModelPending } from '../../items/glbModels';

export interface Part { geo: THREE.BufferGeometry; c: THREE.Vector3; r: number }
const cache = new Map<string, Part[]>();

export function partsOf(key: string, make: () => THREE.BufferGeometry | null, want = 12): Part[] {
  const hit = cache.get(key); if (hit) return hit;
  const g = make(); if (!g) return [];
  const out = split(g, want); cache.set(key, out); return out;
}
/** an item's model in pieces (its own model: not the stand-in it shows until that has loaded) */
export const itemParts = (key: string) => partsOf('item:' + key + (itemModelPending(key) ? '~' : ''), () => itemGeometry(key), 11);

function split(g: THREE.BufferGeometry, want: number): Part[] {
  const pos = g.getAttribute('position'), idx = g.getIndex()!, n = pos.count, up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const find = (a: number) => { while (up[a] !== a) { up[a] = up[up[a]]; a = up[a]; } return a; };
  const join = (a: number, b: number) => { a = find(a); b = find(b); if (a !== b) up[a] = b; };
  // corners at the same place are the same corner (faces keep their own vertices)
  const at = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${Math.round(pos.getX(i) * 400)},${Math.round(pos.getY(i) * 400)},${Math.round(pos.getZ(i) * 400)}`; const o = at.get(k); if (o === undefined) at.set(k, i); else join(i, o); }
  for (let i = 0; i < idx.count; i += 3) { join(idx.getX(i), idx.getX(i + 1)); join(idx.getX(i), idx.getX(i + 2)); }
  interface Comp { tris: number[]; box: THREE.Box3 }
  const by = new Map<number, Comp>(), v = new THREE.Vector3();
  for (let i = 0; i < idx.count; i += 3) {
    const r = find(idx.getX(i)); let c = by.get(r); if (!c) by.set(r, (c = { tris: [], box: new THREE.Box3() }));
    for (let k = 0; k < 3; k++) { const j = idx.getX(i + k); c.tris.push(j); c.box.expandByPoint(v.fromBufferAttribute(pos, j)); }
  }
  let cs = [...by.values()]; const size = (c: Comp) => c.box.getSize(v).length();
  cs.sort((a, b) => size(b) - size(a));
  // one solid lump (a sculpted model): cut it into courses, bottom to top, so it still goes up in lifts
  if (cs.length < 3) {
    const all = cs.flatMap((c) => c.tris), bb = cs.reduce((b, c) => b.union(c.box), new THREE.Box3()), h = Math.max(0.01, bb.max.y - bb.min.y), k = Math.max(3, Math.min(6, Math.round(h / 0.3)));
    const rows: Comp[] = Array.from({ length: k }, () => ({ tris: [], box: new THREE.Box3() }));
    for (let i = 0; i < all.length; i += 3) { const y = (pos.getY(all[i]) + pos.getY(all[i + 1]) + pos.getY(all[i + 2])) / 3; const r = rows[Math.min(k - 1, Math.floor(((y - bb.min.y) / h) * k))]; for (let j = 0; j < 3; j++) { r.tris.push(all[i + j]); r.box.expandByPoint(v.fromBufferAttribute(pos, all[i + j])); } }
    cs = rows.filter((r) => r.tris.length);
  }
  // the big ones lead, everything small goes with the lead it is nearest to
  const lead = cs.slice(0, want), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const c of cs.slice(want)) {
    c.box.getCenter(a); let best = lead[0], bd = 1e9;
    for (const l of lead) { const d = l.box.distanceToPoint(a) + l.box.getCenter(b).distanceTo(a) * 0.15; if (d < bd) { bd = d; best = l; } }
    best.tris.push(...c.tris); best.box.union(c.box);
  }
  lead.sort((x, y) => (x.box.min.y - y.box.min.y) || (x.box.getCenter(a).y - y.box.getCenter(b).y));
  return lead.map((c) => {
    const p = new THREE.BufferGeometry(); for (const [k, at2] of Object.entries(g.attributes)) p.setAttribute(k, at2 as THREE.BufferAttribute);
    p.setIndex(c.tris); const ctr = c.box.getCenter(new THREE.Vector3()), r = c.box.getSize(v).length() / 2;
    p.boundingBox = c.box; p.boundingSphere = new THREE.Sphere(ctr.clone(), r);
    return { geo: p, c: ctr, r };
  });
}
