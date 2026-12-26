// A WORKSHOP'S PACK, as tools/blender/bench leaves it in public/models/bench: <kind>.bin holds every model once (corners, its
// picture, a second one of what glows / how rough / how much metal) and where each stands with its square of the light;
// <kind>_l.webp is the light the lamp throws on the room, <kind>_r.webp all the other light there is (the bounce, the
// window, the shop's own tubes), <kind>_p.png what steel mirrors: the room seen from over the bench, five times blurred.
import * as THREE from 'three';

export interface ShopThing { geo: THREE.BufferGeometry; map: THREE.Texture; mr: THREE.Texture }
/** name, its matrix, its square in the light pictures (x, y, size: 0..1) */
export type ShopPlace = [string, number[], number, number, number];
export interface ShopPack { things: Map<string, ShopThing>; place: ShopPlace[]; glass: number[][]; lamp: { at: number[]; to: number[]; half: number; blend: number; col: number[]; k: number; r: number }; lampL: THREE.Texture; restL: THREE.Texture; pano: THREE.Texture }

const get = async (f: string) => { const r = await fetch(`${import.meta.env.BASE_URL}models/bench/${f}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.arrayBuffer(); };
const pic = (b: ArrayBuffer | Uint8Array, type: string) => createImageBitmap(new Blob([b as BlobPart], { type }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'none' });
/** texels are kept as texels near to, and blended far off */
export function pixTex(i: ImageBitmap, o: { srgb?: boolean; near?: boolean; mips?: boolean; wrap?: boolean } = {}) {
  const t = new THREE.Texture(i as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (o.wrap) t.wrapS = THREE.RepeatWrapping;
  t.magFilter = o.near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = o.mips ? THREE.LinearMipmapLinearFilter : o.near ? THREE.NearestFilter : THREE.LinearFilter; t.generateMipmaps = !!o.mips; t.anisotropy = o.mips ? 8 : 1; t.needsUpdate = true; return t;
}
interface Raw { k: number; n: number; t: number; p: number[]; q: number[]; u: number[]; i: number[]; c: number[]; m: number[] }
async function load(kind: string): Promise<ShopPack> {
  const [b, l, r, p] = await Promise.all([get(kind + '.bin'), ...[['_l.webp', 'image/webp'], ['_r.webp', 'image/webp'], ['_p.png', 'image/png']].map(async ([f, t]) => pic(await get(kind + f), t))]) as [ArrayBuffer, ImageBitmap, ImageBitmap, ImageBitmap];
  const n = new DataView(b).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))) as { things: Record<string, Raw>; place: ShopPlace[]; glass: number[][]; lamp: ShopPack['lamp'] }, o = 8 + n, things = new Map<string, ShopThing>();
  await Promise.all(Object.entries(J.things).map(async ([name, d]) => {
    const g = new THREE.BufferGeometry(), a = new Int16Array(b, o + d.p[0], d.n * 4), P = new Float32Array(d.n * 3), q = new Int8Array(b, o + d.q[0], d.n * 4), N = new Float32Array(d.n * 3), u = new Uint16Array(b, o + d.u[0], d.n * 2), U = new Float32Array(d.n * 2);
    for (let i = 0; i < d.n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = a[i * 4 + j] / 32767 * d.k; N[i * 3 + j] = q[i * 4 + j] / 127; } U[i * 2] = u[i * 2] / 65535; U[i * 2 + 1] = u[i * 2 + 1] / 65535; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + d.i[0], d.t), 1));
    const [c, m] = await Promise.all([d.c, d.m].map((x) => pic(new Uint8Array(b, o + x[0], x[1]), 'image/png'))); things.set(name, { geo: g, map: pixTex(c, { srgb: true, near: true, mips: true }), mr: pixTex(m, { near: true, mips: true }) });
  }));
  return { things, place: J.place, glass: J.glass, lamp: J.lamp, lampL: pixTex(l), restL: pixTex(r), pano: pixTex(p, { wrap: true }) };
}
const once = new Map<string, Promise<ShopPack>>(), ready = new Map<string, ShopPack>();
export function loadShop(kind: string): Promise<ShopPack> { let p = once.get(kind); if (!p) once.set(kind, (p = load(kind).then((s) => { ready.set(kind, s); return s; }, (e) => { once.delete(kind); throw e; }))); return p; }
/** the pack if it is here already */
export const shopNow = (kind: string) => ready.get(kind);
