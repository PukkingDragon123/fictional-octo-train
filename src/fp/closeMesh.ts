// A ModelBuilder model as a first-person close-up mesh (the serving and eating close-ups): smooth, its surfaces
// tagged by texture (china, steel, glass, wet and dry food: src/items/itemLook.ts) and lit for real.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/modelBuilder';
import { bakeLook, itemCloseMat } from '../items/itemLook';
import { metalEnv } from '../craft/metal';
import type { Item } from '../items/item';

export function closeMesh(key: string, build: (mb: ModelBuilder) => void): THREE.Mesh {
  const mb = new ModelBuilder(); mb.detail = true; mb.setFaceShading(false);
  build(mb);
  const g = mb.build(); g.computeBoundingBox();
  try { bakeLook(g, key); } catch { /* the look is optional */ }
  const m = new THREE.Mesh(g, itemCloseMat({ key, cond: 1 } as unknown as Item));
  m.frustumCulled = false;
  return m;
}

/** polished steel for serving tools and cutlery (plain three primitives, no vertex colours) */
let steel: THREE.MeshStandardMaterial | null = null;
export function steelMat(): THREE.MeshStandardMaterial {
  if (!steel) steel = new THREE.MeshStandardMaterial({ color: 0xe6eaee, metalness: 0.88, roughness: 0.2, envMap: metalEnv(), envMapIntensity: 1.1 });
  else if (!steel.envMap) { const e = metalEnv(); if (e) { steel.envMap = e; steel.needsUpdate = true; } }
  return steel;
}
