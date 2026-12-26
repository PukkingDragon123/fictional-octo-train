// THE HALL'S PACK: the control hall as tools/blender/hall leaves it in public/models/hall. things.bin holds every model once
// (corners, picture, a second picture of what glows / its roughness / its metal, and where its tubes sit); hall<n>.bin is one
// floor: its concrete, the slab under it, where each thing stands and where the paper has come through; hall<n>_l / _s / _v
// are the light Cycles left on the walls, on the cut slab and on every corner of every thing: red the ceiling's tubes, green
// the lamps, blue the great screen, so each can be turned up, down or another colour on its own.
import * as THREE from 'three';

export interface Anchor { kind: string; w: number; h: number; m: number[] }
export interface Thing { geo: THREE.BufferGeometry; map: THREE.Texture; mr: THREE.Texture; k: number; n: number; anchors: Anchor[] }
/** a thing's place: name, x, y, z, turns about y, x and z in degrees, scale, its first corner in the light picture */
export type Place = [string, number, number, number, number, number, number, number, number];
export interface FloorPack { room: THREE.BufferGeometry; slab: THREE.BufferGeometry; things: Place[]; under: Place[]; creep: [number, number, number, number][]; roomL: THREE.Texture; slabL: THREE.Texture; cornerL: THREE.Texture }
export interface HallPack { things: Map<string, Thing>; floors: FloorPack[]; tiles: THREE.DataArrayTexture }

const at = (f: string) => `${import.meta.env.BASE_URL}models/hall/${f}`;
const get = async (f: string) => { const r = await fetch(at(f)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.arrayBuffer(); };
const pic = (b: Blob) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'none' });
function tex(i: ImageBitmap, o: { srgb?: boolean; mips?: boolean; near?: boolean }) {
  const t = new THREE.Texture(i as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.magFilter = o.near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = o.mips ? THREE.LinearMipmapLinearFilter : o.near ? THREE.NearestFilter : THREE.LinearFilter; t.generateMipmaps = !!o.mips; t.anisotropy = o.mips ? 4 : 1; t.needsUpdate = true; return t;
}
function open(b: ArrayBuffer) { const n = new DataView(b).getUint32(4, true); return { j: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), at: 8 + n }; }

async function things(): Promise<Map<string, Thing>> {
  const b = await get('things.bin'), { j, at: o } = open(b), out = new Map<string, Thing>();
  await Promise.all(Object.entries(j as Record<string, { k: number; n: number; t: number; w: number; p: number[]; q: number[]; u: number[]; i: number[]; c: number[]; m: number[]; a: Anchor[] }>).map(async ([name, d]) => {
    const g = new THREE.BufferGeometry(); // (its corners stay in their own order: the light picture is read by gl_VertexID)
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(b, o + d.p[0], d.n * 4), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + d.q[0], d.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, o + d.u[0], d.n * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(d.w === 2 ? new Uint16Array(b, o + d.i[0], d.t) : new Uint32Array(b, o + d.i[0], d.t), 1));
    // the positions are packed to -1..1: the true bounds are d.k times that
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), d.k * 1.75); g.boundingBox = new THREE.Box3(new THREE.Vector3(-d.k, -d.k, -d.k), new THREE.Vector3(d.k, d.k, d.k));
    const [c, m] = await Promise.all([d.c, d.m].map((q) => pic(new Blob([new Uint8Array(b, o + q[0], q[1])], { type: 'image/png' }))));
    out.set(name, { geo: g, map: tex(c, { srgb: true, mips: true, near: true }), mr: tex(m, { mips: true, near: true }), k: d.k, n: d.n, anchors: d.a });
  }));
  return out;
}
async function floor(n: number): Promise<FloorPack> {
  const [b, l, s, v] = await Promise.all([get(`hall${n}.bin`), ...['l', 's', 'v'].map(async (k) => pic(new Blob([await get(`hall${n}_${k}.png`)], { type: 'image/png' })))]) as [ArrayBuffer, ImageBitmap, ImageBitmap, ImageBitmap];
  const { j, at: o } = open(b), V = j.views as Record<string, [number, number]>;
  const geo = (k: string) => {
    const g = new THREE.BufferGeometry(), n0 = V[k + '.l'][1], q = (f: string) => o + V[`${k}.${f}`][0];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, q('p'), n0 * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, q('n'), n0 * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, q('u'), n0 * 2), 2, true));
    g.setAttribute('layer', new THREE.BufferAttribute(new Uint8Array(b, q('l'), n0), 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, q('i'), V[k + '.i'][1]), 1)); return g;
  };
  return { room: geo('room'), slab: geo('slab'), things: j.things, under: j.under, creep: j.creep, roomL: tex(l, {}), slabL: tex(s, {}), cornerL: tex(v, { near: true }) };
}
/** the sixteen surfaces (tools/blender/hall/tiles.py), each its own layer; alpha is its polish */
async function tiles(): Promise<THREE.DataArrayTexture> {
  const [c, g] = await Promise.all(['tiles.webp', 'gloss.png'].map(async (f) => pic(new Blob([await get(f)], { type: f.endsWith('p') ? 'image/webp' : 'image/png' })))), S = c.width / 4, W = c.width;
  const read = (i: ImageBitmap) => { const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, W, W); return x.getImageData(0, 0, W, W).data; };
  const a = read(c), b = read(g), out = new Uint8Array(S * S * 16 * 4);
  for (let l = 0; l < 16; l++) for (let y = 0; y < S; y++) for (let x = 0, q = (l * S * S + y * S) * 4, p = (((l >> 2) * S + y) * W + (l & 3) * S) * 4; x < S; x++, q += 4, p += 4) { out[q] = a[p]; out[q + 1] = a[p + 1]; out[q + 2] = a[p + 2]; out[q + 3] = b[p]; }
  const t = new THREE.DataArrayTexture(out, S, S, 16); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
let once: Promise<HallPack> | null = null;
export const loadHall = (floors = 3) => once ??= Promise.all([things(), Promise.all(Array.from({ length: floors }, (_, i) => floor(i))), tiles()]).then(([t, f, s]) => ({ things: t, floors: f, tiles: s })).catch((e) => { once = null; throw e; });
