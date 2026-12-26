// THE SKILL TREE'S ICON (round 43): one small tree in its pot, thinned in Blender from a finished model
// (tools/blender/tree/icon.py). `addTree` puts it in a little 3D icon, `r` its half height; TREE_PIX is its pixel sheet.
import * as THREE from 'three';
import { PAINT, type Mold } from '../touch/stage3d';
import { TREE_C, TREE_I, TREE_P, TREE_PAL } from './treeIcon.data';

export { TREE_PIX } from './treeIcon.data';
let geo: THREE.BufferGeometry | null = null, col: number[] = [];
export function addTree(m: Mold, r: number) {
  if (!geo) { const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int8Array(raw(TREE_P).buffer), (v) => v / 127), 3)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(TREE_I).buffer), 1)); geo.computeVertexNormals(); col = Array.from(raw(TREE_C), (v) => TREE_PAL[v]); }
  let n = 0; m.add(geo, new THREE.Matrix4().makeScale(r, r, r), () => col[Math.floor(n++ / 3)] ?? 0x5a8a3a, PAINT);
}
