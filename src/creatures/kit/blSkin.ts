// THE BLENDER SKIN OF A KIT RIG (round 39). A kit rig's body is one skinned mesh lofted in code; this swaps in the
// sculpted Blender body instead (tools/blender/<name>.py, one mesh named 'skin' in the rig's body frame at the rest
// pose) and skins it to the same bones, so every animation, flinch, cut and personalisation keeps working. Each
// vertex is weighted to the bone segments nearest it (a bone's segment runs from its joint to its children's), up to
// four, falling off steeply with distance, so a chain bends smoothly and a limb follows its own bone. The code-built
// skin stays the fallback while the model is not loaded (or with ?nobl), and the gibs and stump caps stay the kit's.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { atlas } from '../../gfx/atlas';
import { blBuild, hasBlModel } from '../../items/glbModels';
import { kitMaterial, type KitRig, type BoneSpec, type V3 } from './humanoids';

export interface BlSkinOpts {
  /** the part of the model (default 'skin') */
  part?: string;
  /** one part per kit variant instead (variant % length): differently coloured coats of the same body */
  parts?: string[];
  /** bones nothing is weighted to (helpers: a sheath, a light, the root) */
  skip?: string[];
  /** how steeply a bone's pull falls off with distance (default 6) */
  sharp?: number;
  /** a leaf bone's segment carries on past its joint, this far along its parent's direction (default 0.6 of it) */
  tip?: number;
  /** parts that ride one bone rigidly (a sheath that bone scales away), modelled in the body frame */
  rigid?: { part: string; bone: string }[];
  /** a vertex-colour tint per variant (the kit's colour variants over the one baked texture) */
  tint?: number[];
}

const GEO = new Map<string, THREE.BufferGeometry>();

/** swap a kit rig's code-built skin for its Blender sculpt; false (the code skin stays) when it is not loaded */
export function kitBlSkin(rig: KitRig, name: string, o: BlSkinOpts = {}): boolean {
  const K = rig.kit, E = K.entry;
  const part = o.parts ? o.parts[E.variant % o.parts.length] : (o.part ?? 'skin');
  if (!hasBlModel(name, part)) { blBuild(new ModelBuilder(), name, part); return false; }
  const key = `${name}/${part}/${E.def.key}/${E.variant}`;
  let geo = GEO.get(key);
  if (!geo) {
    const mb = new ModelBuilder();
    blBuild(mb, name, part);
    geo = mb.build();
    weigh(geo, E.bones, E.rest, new Set(o.skip ?? []), o.sharp ?? 6, o.tip ?? 0.6);
    const tn = o.tint?.[E.variant % (o.tint?.length || 1)];
    if (tn !== undefined && tn !== 0xffffff) {
      const C = geo.getAttribute('color') as THREE.BufferAttribute | undefined, c = new THREE.Color(tn);
      if (C) for (let i = 0; i < C.count; i++) C.setXYZ(i, C.getX(i) * c.r, C.getY(i) * c.g, C.getZ(i) * c.b);
    }
    GEO.set(key, geo);
  }
  const mat = kitMaterial(atlas().texture, K.F);
  mat.flatShading = false;
  K.mesh.geometry = geo;
  K.mesh.material = mat;
  K.bl = true;
  K.blRe = () => { kitBlSkin(rig, name, o); };
  for (const r of o.rigid ?? []) {
    const bi = K.idx.get(r.bone), bone = bi === undefined ? null : K.bones[bi];
    if (!bone || !hasBlModel(name, r.part)) continue;
    bone.getObjectByName('bl:' + r.part)?.removeFromParent();
    // the code-built piece on that bone stays weighted to it; the Blender skin carries none, so it is simply added
    const mb = new ModelBuilder();
    blBuild(mb, name, r.part);
    const m = new THREE.Mesh(mb.build(), mat);
    const at = E.rest[bi!];
    m.position.set(-at[0], -at[1], -at[2]);
    m.castShadow = true; m.receiveShadow = true;
    m.name = 'bl:' + r.part;
    bone.add(m);
  }
  return true;
}

function weigh(geo: THREE.BufferGeometry, bones: BoneSpec[], rest: V3[], skip: Set<string>, sharp: number, tip: number) {
  const idx = new Map(bones.map((b, i) => [b.name, i] as const));
  const kids: number[][] = bones.map(() => []);
  bones.forEach((b, i) => { if (b.parent && idx.has(b.parent)) kids[idx.get(b.parent)!].push(i); });
  // each deforming bone's segment [a, b]
  const segs: { i: number; a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  bones.forEach((bn, i) => {
    if (skip.has(bn.name)) return;
    const a = new THREE.Vector3(...rest[i]);
    const ks = kids[i].filter((k) => !skip.has(bones[k].name));
    let b: THREE.Vector3;
    if (ks.length) { b = new THREE.Vector3(); for (const k of ks) b.add(new THREE.Vector3(...rest[k])); b.divideScalar(ks.length); }
    else if (bn.parent && idx.has(bn.parent)) { const p = new THREE.Vector3(...rest[idx.get(bn.parent)!]); b = a.clone().addScaledVector(a.clone().sub(p), tip); }
    else b = a.clone();
    segs.push({ i, a, b });
  });
  const P = geo.getAttribute('position') as THREE.BufferAttribute, n = P.count;
  const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  const v = new THREE.Vector3(), ab = new THREE.Vector3(), q = new THREE.Vector3();
  const d = new Float32Array(segs.length);
  for (let k = 0; k < n; k++) {
    v.fromBufferAttribute(P, k);
    for (let s = 0; s < segs.length; s++) {
      const S = segs[s];
      ab.subVectors(S.b, S.a);
      const L = ab.lengthSq();
      const t = L > 1e-9 ? Math.min(1, Math.max(0, q.subVectors(v, S.a).dot(ab) / L)) : 0;
      d[s] = q.copy(S.a).addScaledVector(ab, t).distanceTo(v);
    }
    // the four nearest
    const order = [...d.keys()].sort((x, y) => d[x] - d[y]).slice(0, 4);
    const d0 = Math.max(1e-4, d[order[0]]);
    let sum = 0;
    const w = order.map((s) => { const r = Math.pow(d0 / Math.max(1e-4, d[s]), sharp); sum += r; return r; });
    order.forEach((s, j) => { SI[k * 4 + j] = segs[s].i; SW[k * 4 + j] = w[j] / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
}
