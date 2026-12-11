// THE ACHIEVEMENT MODELS' KIT (round 34): the materials and the parts every bespoke icon model is built from.
// Nothing here reuses the game's item, hub or node meshes: each icon is modelled for itself (craft.ts, inhab.ts,
// gate.ts, hotel.ts, unit.ts) and finished as pixel art by pixel.ts in the studio (studio.ts).
//   mat(kind, color)      a cached material: worn steel, brass and copper with tarnish, chipped enamel and paint,
//                         bakelite, rubber, wood, cloth, paper, glass, a lit liquid, a glow, flesh
//   part(parent, ...)     a mesh placed in one call; box / cyl / tor / ball / lathe / pipe / helix / slab shapes
//   rivets, screw, spark  the small hardware and the bright bits
//   labelTex(seed)        a paper label painted with marks that read as writing without being any
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export interface AchModel {
  /** the model, about a unit across, any orientation (the studio frames it) */
  build(): THREE.Object3D;
  /** the camera: yaw and pitch in degrees (yaw + from the right, pitch - from below), field of view, frame fill */
  view?: { yaw?: number; pitch?: number; fov?: number; fill?: number };
}

// ---------------------------------------------------------------- seeded noise for the painted textures
function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
function canvas(w: number, h = w) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return { cv, c: cv.getContext('2d')! }; }
function tex(cv: HTMLCanvasElement, rep = 1, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const blot = (c: CanvasRenderingContext2D, r: () => number, n: number, col: string, a0: number, a1: number, s0: number, s1: number) => {
  for (let i = 0; i < n; i++) {
    c.globalAlpha = a0 + r() * (a1 - a0); c.fillStyle = col;
    const x = r() * 256, y = r() * 256, s = s0 + r() * (s1 - s0);
    c.beginPath(); c.ellipse(x, y, s, s * (0.4 + r() * 0.8), r() * 3, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
};
const scratch = (c: CanvasRenderingContext2D, r: () => number, n: number, col: string, a: number) => {
  c.strokeStyle = col; c.lineWidth = 1;
  for (let i = 0; i < n; i++) { c.globalAlpha = a * (0.4 + r() * 0.6); const x = r() * 256, y = r() * 256, l = 6 + r() * 30, t = r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); }
  c.globalAlpha = 1;
};
const TEX: Record<string, THREE.Texture> = {};
function wear(kind: 'steel' | 'brass' | 'chips' | 'wood' | 'cloth' | 'rubber'): THREE.Texture {
  if (TEX[kind]) return TEX[kind];
  const { cv, c } = canvas(256), r = rng(kind.length * 977 + 13);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256);
  if (kind === 'steel') { blot(c, r, 70, '#8a6a4a', 0.12, 0.35, 4, 22); blot(c, r, 160, '#505458', 0.1, 0.3, 1, 5); scratch(c, r, 90, '#ffffff', 0.5); scratch(c, r, 40, '#404448', 0.4); }
  if (kind === 'brass') { blot(c, r, 60, '#5a5a2a', 0.15, 0.4, 5, 26); blot(c, r, 90, '#8a6a3a', 0.1, 0.3, 2, 8); scratch(c, r, 70, '#fff8e0', 0.6); }
  if (kind === 'chips') { blot(c, r, 30, '#2a2a2a', 0.85, 1, 1.5, 6); blot(c, r, 50, '#c8c8c8', 0.2, 0.4, 3, 14); scratch(c, r, 30, '#ffffff', 0.35); }
  if (kind === 'wood') { for (let y = 0; y < 256; y += 2) { c.globalAlpha = 0.1 + r() * 0.25; c.fillStyle = r() > 0.5 ? '#6a4a2a' : '#fff0d8'; c.fillRect(0, y + Math.sin(y * 0.3) * 2, 256, 1 + r() * 2); } c.globalAlpha = 1; blot(c, r, 8, '#4a2a14', 0.3, 0.6, 3, 9); }
  if (kind === 'cloth') { for (let i = 0; i < 256; i += 3) { c.globalAlpha = 0.18; c.fillStyle = '#404040'; c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1); } c.globalAlpha = 1; blot(c, r, 40, '#5a4a3a', 0.15, 0.35, 4, 18); }
  if (kind === 'rubber') { blot(c, r, 80, '#9a9a9a', 0.08, 0.2, 2, 10); }
  return (TEX[kind] = tex(cv, kind === 'wood' ? 1 : 2));
}

// ---------------------------------------------------------------- materials
export type Kind = 'steel' | 'dark' | 'chrome' | 'brass' | 'copper' | 'paint' | 'enamel' | 'rubber' | 'bakelite' | 'wood' | 'cloth' | 'paper' | 'glass' | 'liquid' | 'glow' | 'flesh' | 'bone';
const MATS = new Map<string, THREE.Material>();
export function mat(kind: Kind, color?: number): THREE.Material {
  const k = kind + ':' + (color ?? '');
  const hit = MATS.get(k);
  if (hit) return hit;
  const S = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  let m: THREE.Material;
  switch (kind) {
    case 'steel': m = S({ color: color ?? 0xa4acb0, metalness: 0.78, roughness: 0.4, map: wear('steel') }); break;
    case 'dark': m = S({ color: color ?? 0x3c4246, metalness: 0.6, roughness: 0.5, map: wear('steel') }); break;
    case 'chrome': m = S({ color: color ?? 0xeef2f4, metalness: 1, roughness: 0.14 }); break;
    case 'brass': m = S({ color: color ?? 0xe0b058, metalness: 0.9, roughness: 0.3, map: wear('brass') }); break;
    case 'copper': m = S({ color: color ?? 0xe08a50, metalness: 0.9, roughness: 0.28, map: wear('brass') }); break;
    case 'paint': m = S({ color: color ?? 0x4e6a48, metalness: 0.25, roughness: 0.55, map: wear('chips') }); break;
    case 'enamel': m = S({ color: color ?? 0xf0ead8, metalness: 0.05, roughness: 0.2, map: wear('chips') }); break;
    case 'rubber': m = S({ color: color ?? 0x1e1e20, metalness: 0, roughness: 0.85, map: wear('rubber') }); break;
    case 'bakelite': m = S({ color: color ?? 0x2a1a12, metalness: 0.05, roughness: 0.26 }); break;
    case 'wood': m = S({ color: color ?? 0xb07a48, metalness: 0, roughness: 0.72, map: wear('wood') }); break;
    case 'cloth': m = S({ color: color ?? 0x5a6a4a, metalness: 0, roughness: 0.95, map: wear('cloth') }); break;
    case 'paper': m = S({ color: color ?? 0xf0e8d0, metalness: 0, roughness: 0.92 }); break;
    case 'glass': m = new THREE.MeshPhysicalMaterial({ color: color ?? 0xe8fff8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, specularIntensity: 1 }); break;
    case 'liquid': m = S({ color: color ?? 0x48dc70, emissive: color ?? 0x48dc70, emissiveIntensity: 0.3, metalness: 0, roughness: 0.15, transparent: true, opacity: 0.34, depthWrite: false }); break;
    case 'glow': m = new THREE.MeshBasicMaterial({ color: color ?? 0xfff0a0, toneMapped: false }); break;
    case 'flesh': m = S({ color: color ?? 0xd8a0a0, metalness: 0, roughness: 0.5 }); break;
    case 'bone': m = S({ color: color ?? 0xe8dcc0, metalness: 0, roughness: 0.6 }); break;
  }
  MATS.set(k, m!);
  return m!;
}

// ---------------------------------------------------------------- shapes
export const box = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.12) => new RoundedBoxGeometry(w, h, d, 2, Math.max(0.0005, Math.min(r, Math.min(w, h, d) * 0.49)));
export const cyl = (rt: number, rb: number, h: number, n = 28, open = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open);
export const tor = (R: number, r: number, n = 40, rn = 12, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rn, n, arc);
export const ball = (r: number, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
/** a turned profile [radius, height][] round Y */
export const lathe = (pts: [number, number][], n = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), n);
/** a tube along points (a cable, a wire, a bent nail) */
export function pipe(pts: V3[], r: number, segs = 48, rn = 10, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), segs, r, rn, closed);
}
/** a coiled cord along +Y from y0 to y1 */
export function helix(R: number, r: number, turns: number, y0: number, y1: number) {
  const pts: V3[] = [];
  const n = Math.round(turns * 16);
  for (let i = 0; i <= n; i++) { const a = (i / 16) * Math.PI * 2; pts.push([Math.cos(a) * R, y0 + (y1 - y0) * (i / n), Math.sin(a) * R]); }
  return pipe(pts, r, n * 3, 8);
}
/** an extruded outline [x, y][] (depth along z, centred), bevelled; holes optional */
export function slab(pts: [number, number][], depth: number, bevel = depth * 0.2, holes: [number, number][][] = [], curve = 6) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -depth / 2 + bevel);
  g.computeVertexNormals();
  return g;
}
/** a circle outline (for slab) */
export const circle = (r: number, n = 32, cx = 0, cy = 0, a0 = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number]; });

// ---------------------------------------------------------------- placing
export function part(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(...p); o.rotation.set(...r);
  if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
  o.castShadow = true; o.receiveShadow = true;
  parent.add(o);
  return o;
}
export function group(parent: THREE.Object3D, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s = 1): THREE.Group {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); parent.add(g); return g;
}
/** domed rivet heads along a list of points, facing +z of the parent (or `r` rotation) */
export function rivets(parent: THREE.Object3D, pts: V3[], rad = 0.012, m = mat('steel'), r: V3 = [Math.PI / 2, 0, 0]) {
  const g = new THREE.SphereGeometry(rad, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const p of pts) part(parent, g, m, p, r);
}
/** a slotted screw head facing +z */
export function screw(parent: THREE.Object3D, p: V3, rad = 0.016, turn = 0.6, m = mat('chrome')) {
  const g = group(parent, p, [0, 0, 0]);
  part(g, cyl(rad, rad * 1.08, rad * 0.5, 16), m, [0, 0, 0], [Math.PI / 2, 0, 0]);
  part(g, box(rad * 1.7, rad * 0.32, rad * 0.4, 0.001), mat('dark', 0x16181a), [0, 0, rad * 0.2], [0, 0, turn]);
  return g;
}
/** a hex nut facing +z */
export function nut(parent: THREE.Object3D, p: V3, rad = 0.02, m = mat('steel')) {
  part(parent, cyl(rad, rad, rad * 0.7, 6), m, p, [Math.PI / 2, 0, 0]);
  part(parent, cyl(rad * 0.45, rad * 0.45, rad * 0.9, 10), mat('dark'), p, [Math.PI / 2, 0, 0]);
}
/** a hot spark: a stretched glowing shard from p along dir */
export function spark(parent: THREE.Object3D, p: V3, dir: V3, len: number, color = 0xffe070) {
  const o = part(parent, new THREE.OctahedronGeometry(1, 0), mat('glow', color), p);
  const d = new THREE.Vector3(...dir).normalize();
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  o.scale.set(len * 0.09, len, len * 0.09);
  o.castShadow = false;
  return o;
}
/** a lightning arc between a and b: a jagged glowing tube */
export function arc(parent: THREE.Object3D, a: V3, b: V3, seed: number, r = 0.008, color = 0xc8f4ff, kinks = 7) {
  const R = rng(seed), pts: V3[] = [];
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  for (let i = 0; i <= kinks; i++) {
    const t = i / kinks, p = A.clone().lerp(B, t);
    const j = i === 0 || i === kinks ? 0 : L * 0.16;
    p.x += (R() - 0.5) * j; p.y += (R() - 0.5) * j; p.z += (R() - 0.5) * j;
    pts.push([p.x, p.y, p.z]);
  }
  const o = part(parent, pipe(pts, r, kinks * 6, 5), mat('glow', color));
  o.castShadow = false;
  return o;
}

// ---------------------------------------------------------------- painted textures
/** a paper label: a coloured band, rows of handwriting-like marks, a bar block; no readable text */
export function labelTex(seed: number, o: { band?: string; ink?: string; paper?: string } = {}): THREE.CanvasTexture {
  const { cv, c } = canvas(256, 128), r = rng(seed);
  c.fillStyle = o.paper ?? '#efe6cc'; c.fillRect(0, 0, 256, 128);
  blot(c, r, 12, '#b89a60', 0.08, 0.2, 6, 30);
  c.fillStyle = o.band ?? '#b8402a'; c.fillRect(0, 10, 256, 22);
  c.fillStyle = '#1a1612'; c.fillRect(0, 34, 256, 2);
  c.strokeStyle = o.ink ?? '#2a2418'; c.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    let x = 14 + r() * 8;
    const y = 52 + row * 17;
    while (x < 180 - row * 20) {
      const w = 6 + r() * 22;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < w; k += 3) c.lineTo(x + k, y - 3 + Math.sin(k * 1.7 + r() * 3) * 3.5);
      c.stroke();
      x += w + 6;
    }
  }
  for (let i = 0; i < 18; i++) { c.fillStyle = '#1a1612'; c.fillRect(196 + i * 3, 52, r() > 0.4 ? 2 : 1, 50); }
  return tex(cv, 1);
}
/** a swirling membrane (the gate, a portal), bright at the core */
export function swirlTex(hue: string[]): THREE.CanvasTexture {
  const { cv, c } = canvas(256);
  const img = c.createImageData(256, 256);
  const cols = hue.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const dx = (x - 128) / 128, dy = (y - 128) / 128, rr = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const v = 0.5 + 0.5 * Math.sin(a * 3 + rr * 16) * (1 - rr * 0.5);
    const k = Math.min(cols.length - 1, Math.max(0, Math.floor((v * 0.6 + (1 - rr) * 0.7) * (cols.length - 1))));
    const i = (y * 256 + x) * 4;
    img.data[i] = cols[k][0]; img.data[i + 1] = cols[k][1]; img.data[i + 2] = cols[k][2]; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return tex(cv, 1);
}
/** a small screen: a dark glass face with a lit trace on it */
export function screenTex(trace: 'flat' | 'pulse' | 'wave', color = '#ff4a30'): THREE.CanvasTexture {
  const { cv, c } = canvas(128, 80);
  c.fillStyle = '#100606'; c.fillRect(0, 0, 128, 80);
  c.strokeStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < 128; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 80); c.stroke(); }
  c.strokeStyle = color; c.lineWidth = 5; c.beginPath();
  for (let x = 0; x <= 128; x += 2) {
    const y = trace === 'flat' ? 44 : trace === 'pulse' ? 44 - (x > 50 && x < 70 ? Math.sin((x - 50) / 20 * Math.PI * 2) * 26 : 0) : 40 + Math.sin(x * 0.12) * 16;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  return tex(cv, 1);
}
