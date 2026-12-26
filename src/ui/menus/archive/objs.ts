// WHAT HANGS AT A NODE (round 43): the thing it gives, as a small model: one built for the web in Blender
// (tools/blender/tree_objects.py -> public/models/tree), an item, a lab prop, or the inhabitant itself, frozen, in a jar.
//   nodeObj(cell, low)  -> a group that hangs from its own origin, about one unit high and wide
import * as THREE from 'three';
import type { Cell } from '../../../game/archive';
import { makeItemMesh } from '../../../items/itemMeshes';
import { hasItemDef } from '../../../items/item';
import { itemModelPending, loadItemModel } from '../../../items/glbModels';
import { loadProp } from '../props/glb';
import { OBJ } from './objs.data';

const EXT = import.meta.env.VITE_SANDBOXED ? '.glb.txt' : '.glb', B = import.meta.env.BASE_URL;
/** hang it by its top, at a size; turned to its best side */
function hang(o: THREE.Object3D, rot: [number, number, number], s = 1): THREE.Group {
  const g = new THREE.Group(), i = new THREE.Group(); i.add(o); i.rotation.set(...rot); g.add(i); g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(i), c = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()); const k = s / Math.max(z.x * 0.92, z.y, z.z * 0.7, 1e-3);
  i.scale.setScalar(k); i.position.set(-c.x * k, -bb.max.y * k, -c.z * k); g.userData.h = z.y * k; return g;
}
export async function nodeObj(c: Cell, low: boolean): Promise<THREE.Group> {
  const spec = OBJ[c.id] ?? (c.kind === 'creature' ? 'creature' : 'i:toolbox_item'), [k, name, r = '', sz = ''] = spec.split(':'), rot = (r ? r.split(',').map((v) => (Number(v) * Math.PI) / 180) : [0, 0.5, 0]) as [number, number, number], s = sz ? Number(sz) : 1;
  if (k === 't') return hang(await loadProp(`${B}models/tree/${name}${EXT}`, low), rot, s);
  if (k === 'p') return hang(await loadProp(`${B}props/lab/${name}${EXT}`, low), rot, s);
  if (k === 'i' && hasItemDef(name)) { if (itemModelPending(name)) await loadItemModel(name); const m = makeItemMesh(name); if (m) { m.userData.shared = true; return hang(m, rot, s); } }
  return hang(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x8a7a5a })), rot, s);
}
