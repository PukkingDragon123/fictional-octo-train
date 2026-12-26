// THE THINGS ON THE TREE (round 43): one finished object a node (tools/blender/tree/node.py -> public/models/tree), and
// for an inhabitant its photograph. All share one shader that lights them like a thing on a photographer's table: a
// warm lamp over the left shoulder, a cool one low on the right, a bright window for its metal to show, an edge of light
// in its branch's colour. How lit, how far gone in the dark and how hot it is are the node's own numbers.
import * as THREE from 'three';
import { isMet, type CreatureCell } from '../../../game/archive';
import { JARS, JN } from './jars.data';
import { SN, SPAN, STILLS } from './stills.data';
import { S } from './rows';

const EXT = import.meta.env.VITE_SANDBOXED ? '.glb.txt' : '.glb', B = import.meta.env.BASE_URL;
export interface Look { [k: string]: { value: unknown }; uLit: { value: number }; uGrey: { value: number }; uFade: { value: number }; uHot: { value: number }; uRim: { value: THREE.Color } }
/** what a polished thing sees: a dark floor, a bright ceiling, a window on the left, a cold strip on the right */
export const ROOM = /* glsl */`
vec3 room(vec3 r, float rough) {
  float s = 0.06 + rough * 0.5; vec3 c = mix(vec3(0.10, 0.075, 0.055), vec3(0.62, 0.6, 0.56), smoothstep(-0.25 - s, 0.95, r.y)); c += vec3(2.1, 1.85, 1.45) * smoothstep(-0.82 - s, -0.62, r.x) * smoothstep(-0.12 + s, -0.32, r.x) * smoothstep(-0.05 - s, 0.2, r.y) * smoothstep(0.95 + s, 0.7, r.y) * (1.0 - rough * 0.72); c += vec3(0.5, 0.75, 1.0) * smoothstep(0.52 - s, 0.72, r.x) * smoothstep(-0.7, 0.1, r.y) * (0.9 - rough * 0.6); return c; }
`;
const V = 'varying vec3 vN, vV; varying vec2 vU; void main() { vU = uv; vec4 q = modelViewMatrix * vec4(position.xyz, 1.0); vV = -q.xyz; vN = normalMatrix * normal.xyz; gl_Position = projectionMatrix * q; }';
const F = ROOM + /* glsl */`
uniform sampler2D map, mr; uniform float uLit, uGrey, uFade, uHot; uniform vec3 uRim; varying vec3 vN, vV; varying vec2 vU;
void main() {
  if (uFade < 0.02) discard; vec4 t = texture2D(map, vU); if (t.a < 0.5) discard; vec3 m = texture2D(mr, vU).rgb, N = normalize(vN), W = normalize(vV), b = t.rgb; if (!gl_FrontFacing) N = -N; float metal = m.b, rough = m.g;
  float k = max(0.0, dot(N, normalize(vec3(-0.5, 0.68, 0.62)))), h = N.y * 0.5 + 0.5, c2 = max(0.0, dot(N, normalize(vec3(0.85, -0.2, 0.42)))), ft = max(0.0, N.z); vec3 R = reflect(-W, N), D = vec3(1.0, 0.93, 0.82) * k * 1.75 + vec3(0.42, 0.43, 0.46) * h + vec3(0.30, 0.42, 0.62) * c2 + vec3(0.14) * ft; float fr = pow(1.0 - max(0.0, dot(N, W)), 4.0);
  vec3 c = b * D * (1.0 - metal * 0.62) + b * room(R, rough) * metal * 1.15 + room(R, rough) * (0.035 + 0.3 * fr) * (1.0 - rough * 0.75); float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(g) * vec3(0.72, 0.84, 1.0), uGrey); c *= uLit; c += uRim * pow(1.0 - max(0.0, dot(N, W)), 2.4) * smoothstep(-0.3, 0.7, N.y + N.x * 0.3); c = mix(c, vec3(1.0, 0.86, 0.5) * (0.6 + 0.8 * k), uHot);
  gl_FragColor = vec4(c, uFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const look = (): Look => ({ uLit: { value: 1 }, uGrey: { value: 0 }, uFade: { value: 1 }, uHot: { value: 0 }, uRim: { value: new THREE.Color(0) } });
const base = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, transparent: true, depthWrite: true });
export function nodeMat(map: THREE.Texture, mr: THREE.Texture, u: Look, two = false) { const m = base.clone(); m.uniforms = { map: { value: map }, mr: { value: mr }, ...u }; if (two) m.side = THREE.DoubleSide; return m; }

export interface Model { /** how far it reaches from its middle, seen from the front */ r: number; /** the file's unit in metres */ k: number; geo: THREE.BufferGeometry; map: THREE.Texture; mr: THREE.Texture }
const tex = async (buf: ArrayBuffer, at: number, n: number, srgb: boolean) => { const bmp = await createImageBitmap(new Blob([new Uint8Array(buf, at, n)], { type: 'image/png' }), { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(bmp as unknown as HTMLImageElement); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = srgb ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
/** the file as node.py writes it: short positions, byte normals, short uvs, indices, two pictures */
export async function read(buf: ArrayBuffer): Promise<Model> {
  const d = new DataView(buf); if (d.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb'); const L = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, L))) as { bufferViews: { byteOffset: number; byteLength: number }[]; accessors: { count: number; componentType: number }[]; nodes: { scale?: number[] }[] }, bin = 28 + L, cut = (i: number) => { const v = j.bufferViews[i]; return buf.slice(bin + v.byteOffset, bin + v.byteOffset + v.byteLength); };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(cut(0)), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(cut(1)), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(cut(2)), 2, true)); g.setIndex(new THREE.BufferAttribute(j.accessors[3].componentType === 5125 ? new Uint32Array(cut(3)) : new Uint16Array(cut(3)), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.9);
  const P = g.getAttribute('position'); let r = 0; for (let i = 0; i < P.count; i += 3) r = Math.max(r, Math.hypot(P.getX(i), P.getY(i))); const [a, b] = [j.bufferViews[4], j.bufferViews[5]]; return { r, k: j.nodes[0].scale?.[0] ?? 1, geo: g, map: await tex(buf, bin + a.byteOffset, a.byteLength, true), mr: await tex(buf, bin + b.byteOffset, b.byteLength, false) };
}
const cache = new Map<string, Promise<Model>>();
/** a file of public/models/tree, however this build carries it */
export const grab = (key: string): Promise<ArrayBuffer> => fetch(`${B}models/tree/${key}${EXT}`).then(async (r) => { if (!r.ok) throw new Error(r.status + ' ' + key); if (!EXT.endsWith('.txt')) return r.arrayBuffer(); const s = atob((await r.text()).trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; });
/** fetched and read once, for as long as the screen is up */
export function nodeModel(key: string): Promise<Model> { let p = cache.get(key); if (!p) { p = grab(key).then(read); cache.set(key, p); p.catch(() => cache.delete(key)); } return p; }
/** how large a thing is to fill its socket's window and reach a little over its rim */
export const fit = (g: THREE.BufferGeometry) => { const p = g.getAttribute('position'); let x = 0, y = 0, r = 0; for (let i = 0; i < p.count; i++) { const a = Math.abs(p.getX(i)), b = Math.abs(p.getY(i)); x = Math.max(x, a); y = Math.max(y, b); r = Math.max(r, Math.hypot(a, b)); } return Math.min((35 * S) / Math.max(x, y), (47 * S) / r); };
let stills: Promise<THREE.Texture> | null = null; const cards: THREE.BufferGeometry[] = [];
/** a node's still, to hang in its ring until the model is in (one picture holds them all) */
export async function still(key: string): Promise<Model | null> {
  const i = STILLS[key]; if (i === undefined) return null; const map = await (stills ??= new THREE.TextureLoader().loadAsync(`${B}models/tree/stills.png`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }));
  const g = new THREE.PlaneGeometry(1, 1), u = g.getAttribute('uv'), x = i % SN, y = Math.floor(i / SN); for (let j = 0; j < 4; j++) u.setXY(j, (x + u.getX(j)) / SN, 1 - (y + 1 - u.getY(j)) / SN); cards.push(g); return { r: 0.5, k: SPAN, geo: g, map, mr: paperMr() };
}
export function nodesGone() { stills?.then((t) => t.dispose()).catch(() => undefined); stills = null; for (const g of cards.splice(0)) g.dispose(); for (const p of cache.values()) p.then((m) => { m.geo.dispose(); m.map.dispose(); m.mr.dispose(); }).catch(() => undefined); cache.clear(); flat?.dispose(); flat = null; sheet = null; }

// ---------------------------------------------------------------- an inhabitant's print
let flat: THREE.DataTexture | null = null, sheet: Promise<HTMLImageElement> | null = null;
/** paper: no metal, hardly a shine */
const paperMr = () => { if (!flat) { flat = new THREE.DataTexture(new Uint8Array([0, 150, 0, 255]), 1, 1); flat.needsUpdate = true; } return flat; };
const atlas = () => (sheet ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `${B}models/tree/jars.png`; }));
const card = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; g = new THREE.PlaneGeometry(0.84, 1, 8, 8); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 0.22 - (y + 0.5) ** 2 * 0.05 + (x > 0.2 && y < -0.2 ? (x - 0.2) * (-0.2 - y) * 0.9 : 0)); } g.computeVertexNormals(); g.userData.keep = true; return g; }; })();
/** an inhabitant's likeness, cut out */
export async function portrait(species: string): Promise<HTMLCanvasElement | null> { const i = JARS[species]; if (i === undefined) return null; try { const im = await atlas(), q = im.width / JN, t = document.createElement('canvas'); t.width = t.height = q; t.getContext('2d')!.drawImage(im, (i % JN) * q, Math.floor(i / JN) * q, q, q, 0, 0, q, q); return t; } catch { return null; } }
/** the picture the file holds of it: itself when it has been met, else a black frame and the shape of something */
export async function printOf(c: CreatureCell): Promise<Model> {
  const met = isMet(c), W = 96, H = 114, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!; let s = 0; for (const q of c.id) s = (s * 31 + q.charCodeAt(0)) >>> 0; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const e = Math.min(x, y, W - 2 - x, H - 2 - y), k = (e < 2 ? 0.74 : 1) * (0.95 + r() * 0.06); g.fillStyle = `rgb(${(246 * k) | 0},${(239 * k) | 0},${(220 * k) | 0})`; g.fillRect(x, y, 2, 2); } const bg = g.createRadialGradient(W / 2, 44, 6, W / 2, 48, 62); bg.addColorStop(0, met ? '#8fa198' : '#5c6a6c'); bg.addColorStop(1, met ? '#27302f' : '#1a1f21'); g.fillStyle = bg; g.fillRect(7, 7, W - 14, H - 32);
  { const t = await portrait(c.species); if (t) { const q = t.width, k = t.getContext('2d')!; if (!met) { k.globalCompositeOperation = 'source-in'; k.fillStyle = '#07080a'; k.fillRect(0, 0, q, q); } g.imageSmoothingEnabled = true; g.drawImage(t, 9, 8, 78, 78); } }
  g.fillStyle = 'rgba(255,244,210,.10)'; g.beginPath(); g.moveTo(7, 7); g.lineTo(60, 7); g.lineTo(26, H - 25); g.lineTo(7, H - 25); g.fill(); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,250,230,${0.1 + r() * 0.25})`; g.fillRect(7 + r() * (W - 14), 7 + r() * (H - 34), 1, 1 + r() * 5); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.magFilter = THREE.LinearFilter; return { r: 0.6, k: 1, geo: card(), map, mr: paperMr() };
}
