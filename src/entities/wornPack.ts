// THE FIELD PACK ON THE UNIT'S BACK: the item's own Blender model (tools/blender/item_iron_cube.py), one geometry shared by every rig that wears it, riding the
// rig's pack bone (so it swings and bounces) or its chest. The other bags are still built with the body (./gg/body.ts).
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/modelBuilder';
import { blBuild, hasBlModel, onItemModels } from '../items/glbModels';

/** how tall the model stands (m) */
const NAME = 'item_iron_cube', TALL = 0.5;
let geo: THREE.BufferGeometry | null = null;
function make() { const mb = new ModelBuilder(); if (!blBuild(mb, NAME)) mb.box(0, 0, 0, 0.002, 0.002, 0.002, 'white'); const g = mb.build(); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
/** the one geometry: a speck until the model is in, then the model, in place */
function shape(): THREE.BufferGeometry {
  if (!geo) { geo = make(); if (!hasBlModel(NAME)) onItemModels(() => { if (geo && hasBlModel(NAME) && !geo.userData.in) { const g = make(); geo.dispose(); geo.copy(g); geo.userData.in = true; g.dispose(); } }); }
  return geo;
}
const WORN = new WeakMap<object, THREE.Mesh>();
/** put it on (or take it off): at = where the back is and how high the pack reaches, in the model's own rest frame; bone rests at `rest` */
export function syncPack(rig: object, bone: THREE.Object3D, rest: readonly number[], at: { top: number; bottom: number; back: number } | null, mat: THREE.Material) {
  let m = WORN.get(rig);
  if (!at) { m?.removeFromParent(); WORN.delete(rig); return; }
  if (!m) { m = new THREE.Mesh(shape(), mat); m.name = 'field pack'; m.castShadow = true; m.receiveShadow = true; WORN.set(rig, m); }
  const k = (at.top - at.bottom) / TALL; m.scale.setScalar(k); m.rotation.y = Math.PI; m.position.set(-rest[0], at.bottom - rest[1], at.back - PAD * k - rest[2]);
  if (m.parent !== bone) bone.add(m);
}
/** from the model's middle to the pad that lies on the back */
const PAD = 0.1;
