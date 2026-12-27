// THE UNIT'S HANDS AS THEY ARE MODELLED (tools/blender/hand/hands.py): a scanned glove fitted to the bones of handRig.ts, in
// leather and knit, in hide, in rubber, or slimmer as bare skin; the suit's sleeve and the bare forearm. One pack for every
// first-person picture, fetched once; until it is here the rig's own plain hand stands in.
import * as THREE from 'three';
import type { HandLook } from './glovePaint';

type Pic = 'work' | 'leather' | 'rubber' | 'bare' | 'sleeve' | 'arm';
type Shape = 'glove' | 'bare' | 'sleeve' | 'arm';
export interface HandPack { fan: number[]; thumb: [number, number, number, number]; geo: Record<Shape, THREE.BufferGeometry>; pic: Record<Pic, { c: THREE.Texture; n: THREE.Texture }> }
interface Raw { n: number; t: number; p: number[]; q: number[]; u: number[]; i: number[]; si?: number[]; sw?: number[] }

let pack: HandPack | null = null, wait: Promise<HandPack | null> | null = null;
const tex = async (b: Uint8Array, srgb: boolean) => {
  const t = new THREE.Texture(await createImageBitmap(new Blob([b as BlobPart], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'none' }) as unknown as HTMLImageElement);
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
};
async function load(): Promise<HandPack | null> {
  const r = await fetch(`${import.meta.env.BASE_URL}models/hand/hands.bin`); if (!r.ok) throw new Error('hands.bin: ' + r.status);
  const b = await r.arrayBuffer(), n = new DataView(b).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))) as { fan: number[]; thumb: HandPack['thumb']; meshes: Record<Shape, Raw>; pics: Record<Pic, { c: number[]; n: number[] }> }, o = 8 + n;
  const geo = Object.fromEntries(Object.entries(J.meshes).map(([k, d]) => {
    const g = new THREE.BufferGeometry(), f = (a: number[], s: number) => new THREE.BufferAttribute(new Float32Array(b.slice(o + a[0], o + a[0] + d.n * s * 4)), s);
    g.setAttribute('position', f(d.p, 3)); g.setAttribute('normal', f(d.q, 3)); g.setAttribute('uv', f(d.u, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o + d.i[0], o + d.i[0] + d.t * 2)), 1));
    if (d.si && d.sw) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o + d.si[0], d.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o + d.sw[0], d.n * 4), 4, true)); }
    return [k, g];
  })) as HandPack['geo'];
  const pic = Object.fromEntries(await Promise.all(Object.entries(J.pics).map(async ([k, d]) => [k, { c: await tex(new Uint8Array(b, o + d.c[0], d.c[1]), true), n: await tex(new Uint8Array(b, o + d.n[0], d.n[1]), false) }]))) as HandPack['pic'];
  return { fan: J.fan, thumb: J.thumb, geo, pic };
}
/** the pack if it is here; asks for it if it is not */
export function handPack(): HandPack | null { if (!pack) void whenHands(); return pack; }
export function whenHands(): Promise<HandPack | null> { return (wait ??= load().then((p) => (pack = p), (e) => { console.warn('hands', e); return null; })); }

const mats = new Map<string, THREE.MeshStandardMaterial>();
/** a picture of the pack as a material: `color` goes on where the picture says it is dyed, its own grey taken for white */
export function handMat(p: HandPack, k: Pic, color: number): THREE.MeshStandardMaterial {
  const id = k + color, hit = mats.get(id); if (hit) return hit; const m = new THREE.MeshStandardMaterial({ map: p.pic[k].c, normalMap: p.pic[k].n, roughness: 1, metalness: 0 }); m.normalScale.set(1, -1); m.name = 'hand';
  const c = new THREE.Color(color); if (k === 'work') { const l = Math.max(0.02, c.r * 0.3 + c.g * 0.59 + c.b * 0.11); c.multiplyScalar(1 / l).lerp(new THREE.Color(1, 1, 1), 0.75); } else { if (k === 'sleeve') c.g *= 0.86; c.multiplyScalar(k === 'bare' || k === 'arm' ? 1.28 : 1 / 0.342); }
  m.userData.skin = k === 'bare' || k === 'arm' ? 1 : 0; const dye = { value: c };
  m.onBeforeCompile = (s) => { s.uniforms.uDye = dye; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDye;').replace('#include <map_fragment>', 'vec4 hc = texture2D(map, vMapUv); diffuseColor.rgb *= hc.rgb * mix(vec3(1.0), uDye, hc.a);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(texture2D(normalMap, vNormalMapUv).a, 0.08, 1.0);'); };
  m.customProgramCacheKey = () => 'hand-dye'; mats.set(id, m); return m;
}
export const picOf = (l: HandLook): Pic => (l.kind === 'bare' ? 'bare' : l.kind === 'leather' ? 'leather' : l.kind === 'work' ? 'work' : 'rubber');

/** the inverse of every bone where the mesh was tied to it (palm, four fingers of three, thumb) */
export function handInverses(p: HandPack, fing: readonly { x: number; y: number; z: number; len: readonly number[] }[], thumb: { x: number; y: number; z: number; len: readonly number[] }): THREE.Matrix4[] {
  const out = [new THREE.Matrix4()], one = new THREE.Vector3(1, 1, 1), run = (F: { x: number; y: number; z: number; len: readonly number[] }, q: THREE.Quaternion) => { const at = new THREE.Vector3(F.x, F.y, F.z), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); for (const L of F.len) { out.push(new THREE.Matrix4().compose(at, q, one).invert()); at.addScaledVector(up, L); } };
  fing.forEach((F, i) => run(F, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), p.fan[i]))); run(thumb, new THREE.Quaternion(...p.thumb)); return out;
}
