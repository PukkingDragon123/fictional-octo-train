// THE UI'S OBJECTS (round 44): the Blender models the screens are made of (tools/blender/ui, built by scripts/uiModels.mjs:
// the wrist unit, the survey table, the drawer, the bench). Each is one .glb of named parts over one pixel texture, kept out
// of the world's atlas. A part's triangles are split by surface (steel, paint, leather...), and each surface gets its own
// response: steel catches a small painted room (uiEnv), enamel shines a little, cloth not at all.
//   const m = await uiModel('watch');  m.part('case') -> THREE.Group   (shared geometry and materials; dispose nothing)
import * as THREE from 'three';
import { UI_MODELS } from './uiManifest';
import { litMat, type LitU } from './litMat';

const LOOK: Record<string, { r: number; m: number; e: number }> = {
  steel: { r: 0.36, m: 0.62, e: 1.0 }, paint: { r: 0.46, m: 0.12, e: 0.55 }, plastic: { r: 0.5, m: 0, e: 0.4 }, glass: { r: 0.15, m: 0, e: 1 }, rubber: { r: 0.8, m: 0, e: 0.15 },
  leather: { r: 0.7, m: 0, e: 0.22 }, cloth: { r: 1, m: 0, e: 0 }, paper: { r: 0.95, m: 0, e: 0 }, wood: { r: 0.75, m: 0, e: 0.15 }, matte: { r: 0.85, m: 0, e: 0.1 },
};
interface Prim { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }
export interface UiModel { part(name: string): THREE.Group; has(name: string): boolean; readonly parts: string[]; readonly map: THREE.Texture; readonly mats: THREE.MeshStandardMaterial[]; /** the lights on a model baked by lit.py */ readonly lit: LitU | null }

interface Gltf { accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[]; bufferViews: { byteOffset?: number; byteLength: number }[]; meshes: { name?: string; primitives: { attributes: Record<string, number>; indices?: number; material?: number }[] }[]; nodes: { name?: string; mesh?: number }[]; materials?: { name?: string; doubleSided?: boolean }[]; images?: { bufferView: number; mimeType: string }[] }

/** the sandboxed page's host serves no .glb: there each ships as base64 text (scripts/artifact.mjs) */
const SBX = import.meta.env.VITE_SANDBOXED ? '.txt' : '';
async function read(name: string): Promise<UiModel> {
  const r = await fetch(`${import.meta.env.BASE_URL}models/ui/${name}.glb${SBX}?v=${UI_MODELS[name] ?? ''}`);
  if (!r.ok) throw new Error('ui model ' + name + ' ' + r.status);
  const buf = SBX ? Uint8Array.from(atob(await r.text()), (c) => c.charCodeAt(0)).buffer : await r.arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true), at = 20 + jl + 8;
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))) as Gltf;
  const acc = (i: number) => {
    const a = j.accessors[i], n = a.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 } as Record<string, number>)[a.type], o = at + (j.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0);
    const T = a.componentType === 5126 ? Float32Array : a.componentType === 5125 ? Uint32Array : a.componentType === 5123 ? Uint16Array : Uint8Array;
    return new THREE.BufferAttribute(new T(buf.slice(o, o + n * T.BYTES_PER_ELEMENT)), n / a.count);
  };
  const im = j.images![0], iv = j.bufferViews[im.bufferView];
  const bmp = await createImageBitmap(new Blob([new Uint8Array(buf, at + (iv.byteOffset ?? 0), iv.byteLength)], { type: im.mimeType }), { imageOrientation: 'none', premultiplyAlpha: 'none' } as ImageBitmapOptions);
  const map = new THREE.Texture(bmp as unknown as HTMLImageElement);
  // crisp texels up close, clean mips when the object is small on screen
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.anisotropy = 4; map.needsUpdate = true;
  let lit: LitU | null = null;
  const mats = (j.materials ?? [{}]).map((m) => {
    // four pictures of itself under real light (tools/blender/ui/lit.py): not colours but numbers, so read as they are
    if (/_lit$/.test(m.name ?? '')) { map.colorSpace = THREE.NoColorSpace; const l = litMat(map); lit = l.u; return l.mat as unknown as THREE.MeshStandardMaterial; }
    // a part that wears its own picture, light and all (tools/blender/ui/platekit.py: project)
    if (/_baked$/.test(m.name ?? '')) return new THREE.MeshBasicMaterial({ map }) as unknown as THREE.MeshStandardMaterial;
    const s = LOOK[(m.name ?? '').replace(/^.*_/, '').replace(/d$/, '')] ?? LOOK[(m.name ?? '').replace(/^.*_/, '')] ?? LOOK.matte;
    return new THREE.MeshStandardMaterial({ map, roughness: s.r, metalness: s.m, envMapIntensity: s.e, side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide });
  });
  const parts = new Map<string, Prim[]>();
  for (const n of j.nodes) if (n.mesh !== undefined) {
    const me = j.meshes[n.mesh];
    parts.set(n.name ?? me.name ?? '', me.primitives.map((p) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', acc(p.attributes.POSITION)); g.setAttribute('normal', acc(p.attributes.NORMAL)); g.setAttribute('uv', acc(p.attributes.TEXCOORD_0)); if (p.indices !== undefined) g.setIndex(acc(p.indices)); g.computeBoundingSphere();
      return { geo: g, mat: mats[p.material ?? 0] };
    }));
  }
  return { map, mats, lit, parts: [...parts.keys()], has: (n) => parts.has(n), part(n) { const g = new THREE.Group(); g.name = n; for (const p of parts.get(n) ?? []) g.add(new THREE.Mesh(p.geo, p.mat)); if (!g.children.length) console.warn('[ui] no part', name, n); return g; } };
}
const cache = new Map<string, Promise<UiModel>>();
export function uiModel(name: string): Promise<UiModel> {
  let p = cache.get(name);
  if (!p) { p = read(name); p.catch(() => cache.delete(name)); cache.set(name, p); }
  return p;
}

// ---------------------------------------------------------------- what the steel sees
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
/** a small painted room for reflections: two strip lights, a warm wall, a dark floor (one per renderer) */
export function uiEnv(r: THREE.WebGLRenderer): THREE.Texture {
  const hit = envs.get(r); if (hit) return hit;
  const s = new THREE.Scene(), box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number, k: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(20, 20, 20, 0, 0, 0, 0x5a4a30, 0.35); box(20, 0.2, 20, 0, -8, 0, 0x1a1410, 0.5);
  box(9, 0.3, 1.6, -3, 8, 2, 0xfff2d8, 11); box(9, 0.3, 1.6, 3, 8, -4, 0xfff2d8, 7); box(0.3, 5, 4, -9, 3, 4, 0xffd890, 3.5); box(0.3, 4, 3, 9, 0, 3, 0x88a8d8, 1.8); box(5, 0.4, 0.3, 0, 2, 9, 0xffffff, 2.5);
  const pm = new THREE.PMREMGenerator(r), prev = r.getRenderTarget(), ac = r.autoClear; r.autoClear = true;
  const t = pm.fromScene(s, 0.03).texture; pm.dispose(); r.setRenderTarget(prev); r.autoClear = ac;
  s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  envs.set(r, t); return t;
}
/** give a model's steel something to reflect */
export function uiLit(m: UiModel, r: THREE.WebGLRenderer) { const e = uiEnv(r); for (const x of m.mats) if (x.isMeshStandardMaterial && x.envMap !== e) { x.envMap = e; x.needsUpdate = true; } }
