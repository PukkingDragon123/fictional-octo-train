// First-person food as real, smooth models (no voxels). Every food is modelled as the real thing it is (its Form, from
// the item's name): an apple with its stem cavity, five soft lobes and a red blush streaked over yellow; an orange's
// pitted peel and its star; a ribbed tomato under a five-pointed calyx; a lumpy potato with its eyes; an onion's papery
// skin drawn up into a neck over its roots; a banana peeled halfway, the peel hanging in three flaps; a ringed, tapering
// carrot; a domed, scored loaf; a slice with its crust; half a sandwich cut on the diagonal showing its layers; a
// burger; a slice of pizza drooping at the tip; a cracked cookie studded with chips; a cracker with its dock holes; a
// glazed, sprinkled donut; a bagel; a layered slice of cake; a muffin in its paper; chocolate in squares, a candy bar
// with its ripples, a granola bar (half still in the wrapper); a wedge of cheese with its eyes and rind; an egg; a
// grilled steak with its fat cap; a sausage; rashers of bacon; jerky; a drumstick on its bone; a fish. One dense mesh
// (a remapped sphere, or a torus for the ring breads) with vertex colours, a physical material per food and the pixel
// atlas as its texture and bump. A bite is a real dent: the vertices inside a bite-shaped ellipsoid are pushed onto its
// far wall with a scalloped tooth edge and take the colour of what is inside at that depth (crumb, flesh, the filling
// layer, a yolk).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mix, hash, shade } from './pix';
import { foodAtlas } from './fpTex';

export type Kind = 'bar' | 'loaf' | 'sandwich' | 'fruit' | 'long' | 'meat' | 'fish' | 'can' | 'bowl' | 'cookie' | 'cheese' | 'egg' | 'weird' | 'blob';
/** the real food it is: picks the model (src/ui/body/eatFp.ts recipe() sets it from the item's key and name) */
export type Form = 'apple' | 'pear' | 'citrus' | 'peach' | 'tomato' | 'potato' | 'onion' | 'banana' | 'carrot' | 'cucumber' | 'corn'
  | 'loaf' | 'slice' | 'bun' | 'baguette' | 'sandwich' | 'burger' | 'pizza' | 'cookie' | 'cracker' | 'donut' | 'bagel' | 'cake' | 'muffin' | 'pastry'
  | 'chocolate' | 'candybar' | 'granola' | 'cheese' | 'egg' | 'scramble' | 'steak' | 'sausage' | 'bacon' | 'jerky' | 'drumstick' | 'organ' | 'fish'
  | 'beans' | 'soup' | 'peaches' | 'corncan' | 'tuna' | 'loafmeat' | 'chunks' | 'mush' | 'weird' | 'blob';
export interface Recipe { kind: Kind; skin: number; flesh: number; wrap: number; extra: number; crunchy: boolean; juicy: boolean; hot: boolean; bad: '' | 'rotten' | 'raw' | 'poison'; label: string;
  /** a served buffet dish (src/content/foodArt.ts kind, or 'cereal'): eaten off its own china plate or bowl */
  served?: string;
  /** the real food it is (defaults from the kind) */
  form?: Form }

/** which real food it is, from the item's key and name (lower case, underscores as spaces) */
export function formFor(s: string, kind: Kind, cooked: boolean): Form {
  if (kind === 'weird') return 'weird';
  if (kind === 'can') return /bean|chili/.test(s) ? 'beans' : /soup|stew|broth/.test(s) ? 'soup' : /peach|fruit|pear/.test(s) ? 'peaches' : /corn/.test(s) ? 'corncan'
    : /tuna|fish|sardine/.test(s) ? 'tuna' : /spam|luncheon/.test(s) ? 'loafmeat' : 'chunks';
  if (kind === 'bowl') return /soup|stew|broth|chili|curry/.test(s) ? 'soup' : 'mush';
  // (made things first: an apple pie is a pie, banana bread a loaf, a fish sandwich a sandwich)
  const T: [RegExp, Form][] = [
    [/burger/, 'burger'], [/sandwich|\bsub\b/, 'sandwich'], [/pizza/, 'pizza'], [/bagel/, 'bagel'], [/donut|doughnut/, 'donut'],
    [/muffin|cupcake/, 'muffin'], [/cake|\bpie\b|\btart\b|crumble|brownie|petit/, 'cake'], [/baguette/, 'baguette'], [/bread|loaf/, 'loaf'],
    [/\bbun\b|\broll\b/, 'bun'], [/cracker|wafer/, 'cracker'], [/cookie|biscuit/, 'cookie'], [/pastry|croissant/, 'pastry'],
    [/chocolate/, 'chocolate'], [/candy bar|nougat|toffee|fudge/, 'candybar'], [/granola|protein|energy bar|ration|\bbar\b/, 'granola'],
    [/banana/, 'banana'], [/carrot/, 'carrot'], [/cucumber|zucchini/, 'cucumber'], [/\bcorn\b/, 'corn'],
    [/pineapple/, 'blob'], [/apple/, 'apple'], [/\bpears?\b/, 'pear'], [/orange|tangerine|mandarin|lemon|lime|grapefruit/, 'citrus'], [/peach|apricot|plum|nectarine/, 'peach'],
    [/tomato/, 'tomato'], [/potato/, 'potato'], [/onion/, 'onion'], [/slice|toast/, 'slice'],
    [/cheese/, 'cheese'], [/\begg/, cooked ? 'scramble' : 'egg'],
    [/sausage|hot ?dog|frank/, 'sausage'], [/bacon/, 'bacon'], [/jerky|strips/, 'jerky'], [/breast|fillet/, 'steak'], [/drumstick|chicken|bird|frog|\bleg\b|\bwing/, 'drumstick'],
    [/heart|liver|kidney|organ|offal|lung/, 'organ'], [/steak|chop|patty|venison|haunch|shank|\bcut\b|\brib|\bham\b|mutton|meat|fat\b/, 'steak'],
    [/fish|salmon|trout|carp|eel/, 'fish'],
  ];
  for (const [re, f] of T) if (re.test(s)) return f;
  return kind === 'meat' ? 'steak' : kind === 'fruit' ? 'apple' : kind === 'loaf' ? 'loaf' : kind === 'cookie' ? 'cookie' : kind === 'cheese' ? 'cheese'
    : kind === 'egg' ? 'egg' : kind === 'fish' ? 'fish' : kind === 'sandwich' ? 'sandwich' : kind === 'long' ? 'carrot' : 'blob';
}

/** size (half extents, m) and how the surface takes the light, per form */
interface Spec { h: [number, number, number]; rough: number; coat: number; sheen: number; bump: number; ring?: [number, number] }
const S = (h: [number, number, number], rough: number, coat: number, sheen: number, bump: number, ring?: [number, number]): Spec => ({ h, rough, coat, sheen, bump, ring });
const SPEC: Record<Form, Spec> = {
  apple: S([0.04, 0.037, 0.04], 0.3, 0.75, 0, 0.5), pear: S([0.036, 0.05, 0.036], 0.42, 0.45, 0, 0.6), citrus: S([0.04, 0.038, 0.04], 0.46, 0.45, 0, 2.6),
  peach: S([0.037, 0.035, 0.037], 0.7, 0.05, 0.9, 0.5), tomato: S([0.036, 0.029, 0.036], 0.2, 0.9, 0, 0.3), potato: S([0.05, 0.029, 0.035], 0.86, 0, 0.2, 1.8),
  onion: S([0.038, 0.04, 0.038], 0.55, 0.3, 0.2, 0.9), banana: S([0.078, 0.017, 0.017], 0.5, 0.3, 0, 0.6), carrot: S([0.076, 0.016, 0.016], 0.55, 0.25, 0, 1.2),
  cucumber: S([0.075, 0.019, 0.019], 0.38, 0.5, 0, 1.4), corn: S([0.07, 0.02, 0.02], 0.4, 0.4, 0, 1.6),
  loaf: S([0.058, 0.045, 0.04], 0.88, 0, 0.5, 2.2), slice: S([0.052, 0.007, 0.048], 0.9, 0, 0.45, 2.4), bun: S([0.04, 0.03, 0.04], 0.6, 0.35, 0.3, 1.6),
  baguette: S([0.08, 0.022, 0.024], 0.82, 0.05, 0.4, 2.2), sandwich: S([0.036, 0.028, 0.071], 0.8, 0.05, 0.4, 1.8), burger: S([0.05, 0.036, 0.05], 0.6, 0.3, 0.3, 1.6),
  pizza: S([0.06, 0.01, 0.04], 0.55, 0.3, 0.2, 1.6), cookie: S([0.035, 0.009, 0.035], 0.85, 0, 0.35, 2.4), cracker: S([0.032, 0.004, 0.032], 0.85, 0, 0.3, 2),
  donut: S([0.041, 0.014, 0.041], 0.5, 0.4, 0.2, 1.2, [0.027, 0.0138]), bagel: S([0.046, 0.016, 0.046], 0.6, 0.35, 0.2, 1.6, [0.03, 0.0158]),
  cake: S([0.045, 0.031, 0.033], 0.55, 0.35, 0.3, 1.2), muffin: S([0.036, 0.034, 0.036], 0.78, 0.05, 0.4, 2), pastry: S([0.06, 0.02, 0.03], 0.55, 0.4, 0.3, 1.8),
  chocolate: S([0.056, 0.006, 0.025], 0.3, 0.55, 0, 0.6), candybar: S([0.062, 0.01, 0.021], 0.32, 0.5, 0, 0.8), granola: S([0.052, 0.01, 0.019], 0.8, 0.1, 0.3, 2.4),
  cheese: S([0.04, 0.023, 0.035], 0.5, 0.2, 0, 1), egg: S([0.022, 0.031, 0.022], 0.55, 0.2, 0, 0.4), scramble: S([0.042, 0.02, 0.036], 0.4, 0.5, 0, 1.6),
  steak: S([0.06, 0.014, 0.042], 0.45, 0.6, 0, 1.8), sausage: S([0.064, 0.013, 0.013], 0.35, 0.7, 0, 1.2), bacon: S([0.072, 0.008, 0.017], 0.45, 0.55, 0, 1.4),
  jerky: S([0.062, 0.004, 0.016], 0.55, 0.45, 0, 2.2), drumstick: S([0.05, 0.025, 0.025], 0.38, 0.75, 0, 1.6), organ: S([0.045, 0.028, 0.036], 0.22, 0.95, 0, 0.8),
  fish: S([0.075, 0.021, 0.012], 0.3, 0.8, 0, 1.2),
  beans: S([0.036, 0.022, 0.036], 0.3, 0.85, 0, 1), soup: S([0.036, 0.022, 0.036], 0.12, 1, 0, 0.4), peaches: S([0.036, 0.022, 0.036], 0.2, 0.9, 0, 0.5),
  corncan: S([0.036, 0.022, 0.036], 0.35, 0.6, 0, 1.4), tuna: S([0.036, 0.022, 0.036], 0.6, 0.3, 0, 1.8), loafmeat: S([0.036, 0.022, 0.036], 0.45, 0.5, 0, 1),
  chunks: S([0.036, 0.022, 0.036], 0.35, 0.75, 0, 1.4), mush: S([0.062, 0.016, 0.062], 0.45, 0.5, 0, 1.2),
  weird: S([0.038, 0.034, 0.036], 0.18, 1, 0, 0.6), blob: S([0.045, 0.028, 0.035], 0.62, 0.2, 0, 1.2),
};
/** forms with a wrapper on their back half (not food) */
const WRAPPED = new Set<Form>(['chocolate', 'candybar', 'granola']);

const _c = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
const TAU = Math.PI * 2;
const sgnPow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const frac = (v: number) => v - Math.floor(v);
/** smooth 3D value noise 0..1 (trilinear over hashed lattice corners) */
function vnoise(x: number, y: number, z: number, s: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const h = (a: number, b: number, c: number) => hash(a + c * 157, b - c * 61, s);
  const a0 = h(xi, yi, zi), a1 = h(xi + 1, yi, zi), b0 = h(xi, yi + 1, zi), b1 = h(xi + 1, yi + 1, zi);
  const c0 = h(xi, yi, zi + 1), c1 = h(xi + 1, yi, zi + 1), d0 = h(xi, yi + 1, zi + 1), d1 = h(xi + 1, yi + 1, zi + 1);
  const y0 = (a0 + (a1 - a0) * u) + ((b0 + (b1 - b0) * u) - (a0 + (a1 - a0) * u)) * v;
  const y1 = (c0 + (c1 - c0) * u) + ((d0 + (d1 - d0) * u) - (c0 + (c1 - c0) * u)) * v;
  return y0 + (y1 - y0) * w;
}
/** two octaves of it, centred on 0 (about -0.5..0.5) */
const fbm = (x: number, y: number, z: number, s: number) => vnoise(x, y, z, s) * 0.65 + vnoise(x * 2.3 + 11, y * 2.3, z * 2.3, s + 17) * 0.35 - 0.5;
/** smooth normals across the uv seam and the poles: vertices at one spot share one normal */
function weldNormals(g: THREE.BufferGeometry, groups?: number[][]): number[][] {
  const P = g.getAttribute('position') as THREE.BufferAttribute, N = g.getAttribute('normal') as THREE.BufferAttribute;
  if (!groups) {
    const map = new Map<string, number[]>();
    for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`; let l = map.get(k); if (!l) map.set(k, (l = [])); l.push(i); }
    groups = [...map.values()].filter((l) => l.length > 1);
  }
  for (const l of groups) {
    let x = 0, y = 0, z = 0;
    for (const i of l) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); }
    const n = Math.hypot(x, y, z) || 1;
    for (const i of l) N.setXYZ(i, x / n, y / n, z / n);
  }
  N.needsUpdate = true;
  return groups;
}

// ------------------------------------------------------------------ outlines and mappings
type Edge = [number, number, number];
/** a convex outline's edges (outward normal, distance) for points around the origin */
function edges(V: [number, number][]): Edge[] {
  const E: Edge[] = [];
  for (let k = 0; k < V.length; k++) {
    const [ax, az] = V[k], [bx, bz] = V[(k + 1) % V.length];
    let nx = bz - az, nz = -(bx - ax); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    let p = nx * ax + nz * az; if (p < 0) { nx = -nx; nz = -nz; p = -p; }
    E.push([nx, nz, p]);
  }
  return E;
}
let EDGE = 0;
/** distance from the origin to the outline at angle th, its corners rounded (a soft max of the edges, q: sharper) */
function polyR(th: number, E: Edge[], q = 12): number {
  const dx = Math.cos(th), dz = Math.sin(th); let s = 0, best = 0;
  for (let k = 0; k < E.length; k++) { const v = (E[k][0] * dx + E[k][1] * dz) / E[k][2]; if (v > 0) { const t = Math.pow(v, q); s += t; if (t > best) { best = t; EDGE = k; } } }
  return Math.pow(s, -1 / q);
}
/** the slab mapping: the sphere's middle band becomes a rounded side wall (er: the edge radius), its caps flat faces */
const SL = { x: 0, y: 0, z: 0, part: 0, q: 0, s: 0 };
function slab(ux: number, uy: number, uz: number, th: number, R: number, hy: number, er: number, b = 0.42) {
  const a = Math.abs(uy), sg = uy < 0 ? -1 : 1, wall = Math.max(0, hy - er), arc = er * Math.PI / 2, w0 = wall / (wall + arc || 1);
  let y: number, rad: number;
  if (a < b) {
    const s = a / b;
    if (s < w0) { y = (w0 > 0 ? s / w0 : 0) * wall; rad = R; }
    else { const al = ((s - w0) / (1 - w0)) * Math.PI / 2; y = wall + er * Math.sin(al); rad = R - er * (1 - Math.cos(al)); }
    SL.part = 0; SL.q = 1;
  } else {
    SL.q = Math.min(1, Math.hypot(ux, uz) / Math.sqrt(1 - b * b));
    y = hy; rad = (R - er) * SL.q; SL.part = sg;
  }
  SL.x = Math.cos(th) * rad; SL.z = Math.sin(th) * rad; SL.y = sg * y; SL.s = SL.y / hy;
}

// ------------------------------------------------------------------ the model
interface Dent { at: number; r: number; d: number; c: number }

export class FoodModel {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly half: THREE.Vector3;
  readonly form: Form;
  private geo: THREE.BufferGeometry;
  /** each vertex's own uv into one panel (the atlas panels are thirds of it) */
  private uv0: Float32Array;
  private edible: Uint8Array;
  private seed: number;
  private seams: number[][] = [];
  /** what a bite shows at a point (food space): crumb, flesh, the layer it cuts, a yolk */
  private inner: (x: number, y: number, z: number) => number;
  /** bite size (m) */
  readonly biteR: number;

  constructor(readonly r: Recipe, seed: number) {
    this.seed = seed;
    const form = this.form = r.form ?? formFor(r.label.toLowerCase(), r.kind, false);
    const sp = SPEC[form];
    this.half = new THREE.Vector3(...sp.h);
    const [hx, hy, hz] = sp.h;
    const L = r.label.toLowerCase();
    const raw = r.bad === 'raw', cooked = !raw;
    // a dense sphere (or a torus for the ring breads), remapped into the food's own shape
    let g: THREE.BufferGeometry = sp.ring ? new THREE.TorusGeometry(sp.ring[0], sp.ring[1], 30, 64).rotateX(Math.PI / 2) : new THREE.SphereGeometry(1, 64, 44);
    g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-6);
    const P = g.getAttribute('position') as THREE.BufferAttribute;
    const UV = g.getAttribute('uv') as THREE.BufferAttribute;
    const n = P.count;
    const col = new Float32Array(n * 3);
    this.uv0 = new Float32Array(n * 2);
    this.edible = new Uint8Array(n).fill(1);
    const tag = new Uint8Array(n);
    const dents: Dent[] = [];
    let inner: (x: number, y: number, z: number) => number = () => r.flesh;
    // per-model random marks: eyes, chips, sprinkles, beans
    const rnd = (i: number, k: number) => hash(i, k, seed);
    const pts = (count: number, k: number) => Array.from({ length: count }, (_, i) => [rnd(i, k) * 2 - 1, rnd(i, k + 1) * 2 - 1, rnd(i, k + 2)]);
    const near = (L2: number[][], x: number, z: number, sx: number, sz: number, r0: number) => { let best = 9, bi = -1; for (let k = 0; k < L2.length; k++) { const d = Math.hypot(x - L2[k][0] * sx, z - L2[k][1] * sz); if (d < best) { best = d; bi = k; } } return best < r0 ? [best / r0, bi] : null; };
    // outlines
    const rect = (a: number, b: number) => edges([[-a, -b], [a, -b], [a, b], [-a, b]]);
    const tri = (V: [number, number][]) => edges(V);
    const E_SAND = tri([[-0.0236, -0.0707], [-0.0236, 0.0707], [0.0471, 0]]);
    const E_WEDGE = tri([[-0.05, 0], [0.028, -0.034], [0.028, 0.034]]);
    const E_CAKE = tri([[-0.056, 0], [0.03, -0.033], [0.03, 0.033]]);
    const E_PIZZA = tri([[-0.062, 0], [0.034, -0.042], [0.034, 0.042]]);
    const chips = pts(12, 31), sprinkles = pts(70, 41), beans = pts(26, 51), seeds = pts(40, 61), pepperoni = pts(5, 71), berries = pts(7, 81);
    const doughnutChoc = /choc/.test(L) || hash(seed, 3, 5) < 0.3;
    const glaze = doughnutChoc ? 0x4a2412 : hash(seed, 4, 5) < 0.5 ? 0xf4a6c8 : 0xf6f0e6;

    for (let i = 0; i < n; i++) {
      const ux = P.getX(i), uy = P.getY(i), uz = P.getZ(i);
      this.uv0[i * 2] = UV.getX(i); this.uv0[i * 2 + 1] = UV.getY(i);
      // nz: broad, smooth lumps (the shape); fz: finer patches (browning, chips, mottling) (the ring breads are in metres)
      const ns = sp.ring ? 28 : 1;
      const nz = fbm(ux * ns * 2.4 + 3, uy * ns * 2.4 + 5, uz * ns * 2.4 + 7, seed) * 1.5;
      const fz = fbm(ux * ns * 6.5 + 1, uy * ns * 6.5 + 2, uz * ns * 6.5 + 4, seed + 5) * 1.6;
      const th = Math.atan2(uz, ux), rr = Math.hypot(ux, uz);
      let x = ux * hx, y = uy * hy, z = uz * hz, c = r.skin;
      let pu = NaN, pv = NaN;
      switch (form) {
        // ======================================================== fruit and veg
        case 'apple': {
          const lob = 0.018 * Math.cos(5 * th + 0.7) * (1 - Math.abs(uy));
          const kh = (1 + 0.08 * uy - 0.07 * uy * uy) * (1 + nz * 0.035 + lob);
          x = ux * hx * kh; z = uz * hz * kh; y = uy * hy * (1 + nz * 0.02);
          if (uy > 0) y -= 0.013 * Math.exp(-(rr * rr) / 0.05); else y += 0.006 * Math.exp(-(rr * rr) / 0.03);
          const ground = mix(0xe0c850, 0xb8c24a, sstep(0, 1, -uy)), streak = 0.5 + 0.5 * Math.sin(th * 23 + nz * 6 + fz * 3);
          const blush = clamp01(0.55 + 0.35 * Math.cos(th - 0.6) + 0.2 * uy + (streak - 0.5) * 0.55 + fz * 0.4);
          c = mix(ground, r.skin, sstep(0.22, 0.72, blush));
          c = mix(c, shade(r.skin, 0.6), sstep(0.72, 1, blush) * 0.55);
          if (uy > 0.55 && rr < 0.4) c = mix(c, 0x9a8a3a, (0.4 - rr) * 1.8);
          if (uy < -0.9 && rr < 0.2) c = 0x4a3a1e;
          inner = (_x, yy) => mix(0xf2e4b2, 0xf8f0d2, clamp01(yy / hy * 0.5 + 0.5));
          break;
        }
        case 'pear': {
          const neck = sstep(-0.2, 1, uy);
          const kh = (1 - 0.5 * neck * neck) * (1 + nz * 0.04);
          x = ux * hx * kh; z = uz * hz * kh; y = uy * hy * (uy > 0 ? 1.1 : 0.85);
          if (uy > 0) y -= 0.004 * Math.exp(-(rr * rr) / 0.02);
          c = mix(0xb8c848, 0xd8c040, sstep(-0.5, 0.8, Math.cos(th - 0.6) + fz));
          if (hash(Math.round(ux * 40), Math.round(uy * 40) + Math.round(uz * 40) * 97, seed) > 0.9) c = mix(c, 0x8a6a2a, 0.5);
          c = mix(c, 0xc86a3a, sstep(0.6, 1, Math.cos(th - 0.6)) * 0.35);
          inner = () => 0xf4f0cc;
          break;
        }
        case 'peach': {
          const sut = Math.exp(-Math.pow(Math.atan2(Math.sin(th - 1.2), Math.cos(th - 1.2)), 2) / 0.02) * (1 - Math.abs(uy) * 0.6);
          const kh = 1 - 0.05 * sut + nz * 0.02;
          x = ux * hx * kh; z = uz * hz * kh; y = uy * hy;
          if (uy > 0) y -= 0.006 * Math.exp(-(rr * rr) / 0.03);
          const bl = clamp01(0.5 + 0.45 * Math.cos(th - 0.4) + uy * 0.2 + fz * 0.5);
          c = mix(mix(0xf4c050, 0xf09048, sstep(0, 0.5, bl)), 0xc8302a, sstep(0.5, 1, bl));
          inner = (xx, yy, zz) => mix(0xf8b860, 0xc8502a, sstep(0.45, 0.2, Math.hypot(xx / hx, yy / hy, zz / hz)));
          break;
        }
        case 'citrus': {
          const lemon = /lemon|lime/.test(L);
          const k = 1 + nz * 0.012;
          x = ux * hx * k * (lemon ? 1.25 + 0.1 * Math.pow(Math.abs(ux), 6) : 1); z = uz * hz * k * (lemon ? 0.92 : 1); y = uy * hy * k * (lemon ? 0.92 : 0.95);
          if (!lemon && uy < 0) y += 0.003 * Math.exp(-(rr * rr) / 0.01);
          c = mix(r.skin, shade(r.skin, 0.88), clamp01(fz + 0.3));
          if (/lime/.test(L)) c = mix(0x5a9a2a, 0x7ab83a, clamp01(fz + 0.5)); else if (/lemon/.test(L)) c = mix(0xf0d030, 0xf8e050, clamp01(fz + 0.5));
          if (uy > 0.9 && rr < 0.18) c = mix(c, 0x8a9a3a, 0.5);
          inner = (xx, yy, zz) => (Math.hypot(xx / hx, yy / hy, zz / hz) > 0.86 ? 0xfaf0dc : lemon ? 0xf8f0a0 : 0xf8a838);
          break;
        }
        case 'tomato': {
          const rib = Math.pow(Math.abs(Math.cos(2.5 * th + 0.4)), 0.7);
          const k = 1 + 0.05 * (rib - 0.6) * sstep(-0.7, 0.7, uy) + nz * 0.015;
          x = ux * hx * k; z = uz * hz * k; y = uy * hy;
          if (uy > 0) y -= 0.006 * Math.exp(-(rr * rr) / 0.07);
          c = mix(r.skin, 0xe85a20, sstep(0.4, 1, uy) * 0.35 + clamp01(fz) * 0.15);
          if (uy > 0.92 && rr < 0.14) c = 0x7a8a3a;
          inner = (xx, yy, zz) => (hash(Math.round(xx * 900), Math.round(zz * 900) + Math.round(yy * 900) * 31, seed) > 0.8 ? 0xf6c858 : 0xf05a40);
          break;
        }
        case 'potato': {
          const k = 1 + nz * 0.14 + fz * 0.03;
          x = ux * hx * k; y = uy * hy * k; z = uz * hz * k;
          c = mix(raw ? 0xb08a52 : 0x9a6a38, 0x7a5a32, sstep(0.05, 0.45, fz));
          if (hash(Math.round(ux * 60), Math.round(uy * 60) + Math.round(uz * 60) * 131, seed) > 0.94) c = mix(c, 0x5a4020, 0.6);
          tag[i] = 1;
          inner = () => (raw ? 0xf2e6b0 : 0xf8eccc);
          break;
        }
        case 'onion': {
          const kh = uy > 0 ? 1 - 0.62 * Math.pow(uy, 1.6) * sstep(0.2, 1, uy) : 1 - 0.08 * uy * uy;
          x = ux * hx * kh * (1 + nz * 0.02); z = uz * hz * kh * (1 + nz * 0.02); y = uy * hy * (uy > 0 ? 1 + 0.3 * Math.pow(uy, 4) : 0.82);
          const stripe = Math.pow(Math.abs(Math.sin(th * 17 + fz * 2.5 + uy * 1.5)), 10);
          c = mix(mix(0xd0904a, 0xb87036, clamp01(fz + 0.4)), 0x7a4a1c, stripe * 0.55);
          if (uy > 0.7) c = mix(c, 0x9a6a3a, sstep(0.7, 1, uy) * 0.6);
          if (fz > 0.3 && uy < 0.6) c = mix(c, 0xf0dcb8, 0.75);
          if (uy < -0.88 && rr < 0.25) c = 0xb8a078;
          inner = () => 0xf6f0e2;
          break;
        }
        case 'banana': case 'carrot': case 'cucumber': case 'corn': case 'baguette': case 'sausage': case 'drumstick': case 'fish': case 'pastry': {
          // a tube along x: t = 0 at the mouth end (-x), 1 at the held end (+x); the sphere's poles are the two ends
          const t = (uy + 1) / 2, ps = Math.atan2(uz, ux), g = Math.pow(rr, 0.42), cy = rr > 1e-6 ? ux / rr : 0, cz = rr > 1e-6 ? uz / rr : 0;
          let ry = hy, rz = hz, bend = 0;
          if (form === 'banana') {
            const pent = Math.cos(Math.PI / 5) / Math.cos(((((ps % (TAU / 5)) + TAU / 5) % (TAU / 5)) - Math.PI / 5));
            const peel = t > 0.56;
            const prof = (0.5 + 0.5 * Math.pow(Math.sin(Math.min(1, t * 1.02) * Math.PI), 0.55)) * (t > 0.94 ? 1 - (t - 0.94) * 9 : 1);
            const k = prof * (peel ? 1.12 * (1 + 0.5 * (pent - 1)) : 1 + 0.15 * (pent - 1));
            ry *= k; rz *= k; bend = -0.03 * (1 - (2 * t - 1) * (2 * t - 1));
            if (peel) {
              const spot = hash(Math.round(ps * 9), Math.round(t * 70), seed) > 0.9 ? 0.6 : 0;
              c = mix(mix(0xf0cc30, 0xe0b828, clamp01(fz + 0.4)), 0x6a4a1a, spot);
              c = mix(c, 0x9aa83a, sstep(0.85, 1, t) * 0.6);
              if (Math.abs(pent - 1) < 0.004) c = mix(c, 0xa8902a, 0.35);
              if (t < 0.585) c = 0xf2e6be;   // the torn edge: the pale inside of the peel
              if (t > 0.985) c = 0x3a2a14;
              this.edible[i] = 0;
            } else {
              c = mix(0xf4ecc6, 0xe8dcae, Math.pow(Math.abs(Math.sin(ps * 5 + 0.3)), 6) * 0.5 + clamp01(fz) * 0.2);
              if (t < 0.03) c = 0x8a7a50;
            }
            inner = () => 0xf6eecc;
          } else if (form === 'carrot') {
            const groove = 1 - 0.07 * sstep(0.8, 1, Math.abs(Math.sin(t * 47 + 1.3 * Math.sin(t * 13 + seed))));
            const prof = (0.1 + 0.9 * Math.pow(sstep(-0.05, 0.9, t), 0.75)) * (t > 0.96 ? 1 - (t - 0.96) * 6 : 1) * groove;
            ry *= prof; rz *= prof; bend = 0.004 * Math.sin(t * 3 + seed);
            c = mix(0xf28420, 0xc85a10, (1 - groove) * 9 + clamp01(fz) * 0.2);
            if (hash(Math.round(ps * 7), Math.round(t * 80), seed) > 0.975) c = 0xc89058;
            if (t > 0.95) c = mix(c, 0x8a8a30, 0.5);
            inner = (xx, yy, zz) => (Math.hypot(yy, zz) < 0.006 ? 0xf8b050 : 0xf8902e);
          } else if (form === 'cucumber') {
            const prof = 0.75 + 0.25 * Math.pow(Math.sin(Math.min(1, t) * Math.PI), 0.4);
            const wart = hash(Math.round(ps * 6), Math.round(t * 40), seed) > 0.85 ? 1.04 : 1;
            ry *= prof * wart; rz *= prof * wart;
            c = mix(0x2a5a1e, 0x6a9a3a, Math.pow(Math.abs(Math.sin(ps * 4.5 + fz)), 4) * 0.6 + (wart > 1 ? 0.3 : 0));
            inner = (xx, yy, zz) => (Math.hypot(yy, zz) < 0.008 ? 0xe8f0c0 : 0xd0e8a0);
          } else if (form === 'corn') {
            const kern = Math.abs(Math.sin(ps * 7)) * Math.abs(Math.sin(t * 95));
            const prof = (0.8 + 0.2 * Math.sin(Math.min(1, t) * Math.PI)) * (1 + 0.06 * Math.pow(kern, 0.5));
            ry *= prof; rz *= prof;
            c = mix(0xd8a020, 0xf8d860, Math.pow(kern, 0.5));
            inner = () => 0xf8e070;
          } else if (form === 'baguette') {
            const prof = 0.85 + 0.15 * Math.pow(Math.sin(Math.min(1, t) * Math.PI), 0.3);
            ry *= prof * (cy > 0 ? 1.05 : 0.8); rz *= prof;
            const slash = cy > 0.4 && Math.abs(frac(t * 4.5 + cz * 0.25) - 0.5) < 0.07;
            c = cy > 0 ? mix(0xb8742a, 0x8a4a18, clamp01(fz + 0.3)) : 0xd8b070;
            if (slash) { c = 0xe8c484; ry *= 0.96; }
            inner = () => 0xf4e6c6;
          } else if (form === 'sausage') {
            const prof = 1 - 0.28 * sstep(0.86, 1, Math.abs(2 * t - 1));
            ry *= prof; rz *= prof; bend = -0.008 * (1 - (2 * t - 1) * (2 * t - 1));
            c = cooked ? mix(0x9a5226, 0x5a2a12, clamp01(fz + 0.2)) : mix(0xe0a0a0, 0xd08888, clamp01(fz + 0.4));
            if (cooked && cy > 0.2 && Math.abs(frac(t * 5.5) - 0.5) < 0.06) c = 0x2a140a;
            inner = () => 0xd89a80;
          } else if (form === 'drumstick') {
            const prof = 1 - 0.66 * sstep(0.12, 0.86, t);
            ry *= prof * (1 + nz * 0.06); rz *= prof * (1 + nz * 0.06);
            c = raw ? mix(0xf0c8b0, 0xe8b898, clamp01(fz + 0.4)) : mix(0xc07030, 0x7a3a16, clamp01(fz + 0.25));
            if (!raw && hash(Math.round(ps * 12), Math.round(t * 60), seed) > 0.93) c = 0xe0a050;
            if (t > 0.8) c = raw ? 0xe0a090 : 0x8a4a28;
            inner = () => (raw ? 0xf0b8a8 : 0xf2dcc6);
          } else if (form === 'pastry') {
            const roll = 1 + 0.1 * Math.abs(Math.sin(t * Math.PI * 5));
            const prof = (0.35 + 0.65 * Math.sin(Math.min(1, t) * Math.PI)) * roll;
            ry *= prof; rz *= prof; bend = 0;
            c = mix(0xd8902e, 0x9a5418, clamp01(1.2 - roll * 1.1 + fz * 0.4));
            inner = () => 0xf6e2b0;
          } else {
            // fish: head at -x, the body deepest a third along, then the tail's narrow root
            const prof = Math.pow(Math.sin(Math.min(1, t * 1.12) * Math.PI), 0.7) * (1 - 0.3 * sstep(0.7, 0.95, t)) + 0.06;
            ry *= prof; rz *= prof * (0.55 + 0.45 * (1 - Math.abs(cy)));
            c = cooked ? mix(0xc88a42, 0x8a5020, clamp01(fz + 0.3)) : cy > 0.25 ? mix(0x3a4a5a, 0x5a6a7a, clamp01(fz + 0.5)) : cy < -0.3 ? 0xf2f2ee : mix(r.skin, 0xe8eef0, 0.3);
            if (cooked && Math.abs(frac(t * 6 + cy * 0.5) - 0.5) < 0.05) c = 0x3a1e0e;
            inner = () => (raw ? 0xf09080 : 0xf2eade);
          }
          x = hx * uy; y = ry * g * cy + bend; z = rz * g * cz;
          if (form === 'pastry') { const a = (t - 0.5) * 1.8; const R0 = hx * 0.9; const xx = Math.sin(a) * R0, zz = R0 - Math.cos(a) * R0; x = xx + z * Math.sin(a); z = zz - hz * 0.6 + z * Math.cos(a); }
          break;
        }
        // ======================================================== bread, cakes and biscuits
        case 'loaf': case 'bun': {
          const R = form === 'loaf' ? polyR(th, rect(hx, hz), 6) : hx * (1 + nz * 0.03);
          slab(ux, uy, uz, th, R, form === 'loaf' ? 0.022 : 0.012, form === 'loaf' ? 0.012 : 0.01, 0.4);
          x = SL.x; z = SL.z; y = SL.y;
          if (SL.part > 0) y += (form === 'loaf' ? 0.02 : 0.016) * (1 - SL.q * SL.q) + fz * 0.0012;
          if (SL.part === 0 && SL.s > 0.2) { x *= 1.04; z *= 1.04; }
          if (SL.part < 0 || SL.s < -0.5) c = mix(0xd8b078, 0xc89858, clamp01(fz + 0.5));
          else c = SL.part > 0 ? mix(0xa45e22, 0x7a3e14, clamp01(fz + 0.2)) : mix(0xc88a44, 0xa86a2a, clamp01(fz + 0.4));
          if (form === 'bun') c = SL.part < 0 ? 0xd8b078 : mix(0xc8802e, 0xa05a1e, clamp01(fz + 0.3));
          if (form === 'loaf' && SL.part > 0 && Math.abs(frac((x * 0.82 + z * 0.57) / 0.028) - 0.5) < 0.1 && SL.q < 0.85) { c = mix(0xe8c88a, 0xd8a868, clamp01(fz + 0.5)); y -= 0.002; }
          if (SL.part > 0 && hash(Math.round(x * 2000), Math.round(z * 2000), seed) > 0.975) c = 0xf0e6d0;
          if (form === 'bun' && SL.part > 0 && near(seeds, x, z, hx * 0.8, hz * 0.8, 0.0022)) c = 0xf6ecd0;
          inner = () => 0xf4e6c6;
          pu = x / (2 * hx) + 0.5; pv = z / (2 * hz) + 0.5;
          break;
        }
        case 'slice': {
          const toast = /toast/.test(L) || r.hot;
          const R = Math.max(polyR(th, rect(0.044, 0.044), 10), mix(0, 0.054, sstep(0.05, 0.6, Math.cos(th))));
          slab(ux, uy, uz, th, R, hy, 0.004, 0.36);
          x = SL.x; z = SL.z; y = SL.y + fz * 0.0006;
          const crumb = toast ? mix(0xd89a48, 0xb87430, clamp01(fz + 0.4)) : mix(0xf4e6c8, 0xe8d6b0, clamp01(fz + 0.5));
          c = SL.part === 0 ? mix(0xa8682a, 0x7a4418, clamp01(fz + 0.4)) : SL.q > 0.93 ? mix(crumb, 0xa86a2a, sstep(0.93, 1, SL.q)) : crumb;
          inner = () => (toast ? 0xe8c890 : 0xf4e8ca);
          pu = x / 0.11 + 0.5; pv = z / 0.11 + 0.5;
          break;
        }
        case 'sandwich': case 'burger': {
          const sand = form === 'sandwich';
          const R = sand ? polyR(th, E_SAND, 16) : 0.048 * (1 + nz * 0.02);
          const cut = sand && EDGE === 0;
          slab(ux, uy, uz, th, R, hy, sand ? 0.004 : 0.012, 0.42);
          x = SL.x; z = SL.z; y = SL.y;
          // the layers, bottom to top
          const s = SL.s;
          const B = sand ? [-0.5, -0.32, -0.14, 0.0, 0.42] : [-0.5, -0.1, 0.02, 0.14, 0.26];
          const layer = SL.part < 0 ? 0 : SL.part > 0 ? 5 : s < B[0] ? 0 : s < B[1] ? 1 : s < B[2] ? 2 : s < B[3] ? 3 : s < B[4] ? 4 : 5;
          const bread = (top: boolean) => {
            if (!sand) return top && SL.part > 0 ? mix(0xc87a28, 0x9a5418, clamp01(fz + 0.3)) : mix(0xd8a050, 0xb87a30, clamp01(fz + 0.4));
            if (cut && SL.part === 0) return mix(0xf4e8cc, 0xe8d8b4, clamp01(fz + 0.5));
            return SL.part === 0 ? mix(0xb87a38, 0x8a5422, clamp01(fz + 0.4)) : mix(0xd8a860, 0xc08a44, clamp01(fz + 0.5));
          };
          let grow = 1;
          if (sand) {
            if (layer === 0 || layer === 5) c = bread(layer === 5);
            else if (layer === 1) { c = mix(0x6aa83a, 0xb8e070, clamp01(0.5 + 0.5 * Math.sin(th * 17 + seed) + fz * 0.4)); grow = 1.07 + 0.04 * Math.sin(th * 17 + seed); }
            else if (layer === 2) { c = cut && hash(Math.round(x * 1500), Math.round(y * 1500), seed) > 0.75 ? 0xf09050 : 0xd83a28; grow = 1.02; }
            else if (layer === 3) { c = 0xf2c030; grow = 1.045; y -= 0.0015 * sstep(0.6, 1, Math.abs(Math.sin(th * 1.5))); }
            else { c = mix(0xeca0a0, 0xf6d0d0, Math.pow(Math.abs(Math.sin(s * 40 + fz * 3)), 8)); grow = 1.02 + 0.012 * Math.sin(th * 9 + seed); }
          } else {
            if (layer === 0) c = bread(false);
            else if (layer === 1) { c = mix(0x4a2412, 0x2a140a, clamp01(fz + 0.4)); grow = 1.05 + 0.02 * nz; if (hash(Math.round(th * 30), Math.round(s * 30), seed) > 0.85) c = 0x6a3a1e; }
            else if (layer === 2) { c = 0xf0a020; grow = 1.08 + 0.06 * sstep(0.7, 1, Math.abs(Math.sin(th * 2 + seed))); y -= 0.004 * sstep(0.7, 1, Math.abs(Math.sin(th * 2 + seed))); }
            else if (layer === 3) { c = mix(0x5a9a2e, 0xa8d860, clamp01(0.5 + 0.5 * Math.sin(th * 15 + seed))); grow = 1.08 + 0.04 * Math.sin(th * 15 + seed); }
            else if (layer === 4) { c = 0xd8402a; grow = 1.02; }
            else { c = bread(true); if (SL.part > 0) { y += 0.014 * (1 - SL.q * SL.q); if (near(seeds, x, z, 0.042, 0.042, 0.0024)) c = 0xf6ecd0; } }
          }
          if (SL.part === 0) { x *= grow; z *= grow; }
          inner = (_x, yy) => {
            const q = yy / hy;
            if (sand) return q < B[0] || q >= B[4] ? 0xf4e8cc : q < B[1] ? 0xb8e080 : q < B[2] ? 0xf06040 : q < B[3] ? 0xf8d050 : 0xf0a8a8;
            return q < B[0] || q >= B[4] ? 0xf4e0b0 : q < B[1] ? 0x6a3a22 : q < B[2] ? 0xf8c040 : q < B[3] ? 0xa8d870 : 0xf06040;
          };
          pu = x / (2 * hz) + 0.5; pv = z / (2 * hz) + 0.5;
          break;
        }
        case 'pizza': {
          const R = polyR(th, E_PIZZA, 14), crustSide = EDGE === 1;
          slab(ux, uy, uz, th, R, 0.0045, 0.0035, 0.36);
          x = SL.x; z = SL.z; y = SL.y;
          const rim = sstep(0.018, 0.032, x);
          y += rim * (SL.part >= 0 ? 0.0045 : 0) * (crustSide || SL.part > 0 ? 1 : 0);
          y -= 0.012 * Math.pow(clamp01(-x / 0.062), 2);   // the tip droops
          if (SL.part < 0) c = mix(0xd8a860, 0x9a6a30, hash(Math.round(x * 900), Math.round(z * 900), seed) > 0.85 ? 0.8 : 0.1);
          else if (rim > 0.5 || (SL.part === 0 && crustSide)) c = mix(0xd8963e, 0xa86624, clamp01(fz + 0.3));
          else if (SL.part > 0) {
            c = mix(0xf6dc8a, 0xf0c050, clamp01(fz + 0.5));
            if (fz > 0.28) c = 0xc83a20;
            if (hash(Math.round(x * 700), Math.round(z * 700), seed + 1) > 0.93) c = 0xb8742a;
            const pp = near(pepperoni, x, z, 0.04, 0.025, 0.0085); if (pp) { c = pp[0] > 0.85 ? 0x6a1a10 : 0xa8281e; y += 0.0012; }
          } else c = 0xe8d090;
          inner = () => 0xf2e2b8;
          pu = x / 0.12 + 0.5; pv = z / 0.12 + 0.5;
          break;
        }
        case 'cookie': case 'cracker': {
          const ck = form === 'cookie';
          const R = ck ? hx * (1 + 0.05 * fbm(Math.cos(th) * 1.6 + 5, Math.sin(th) * 1.6, 3, seed) * 2) : polyR(th, rect(0.03, 0.03), 18);
          slab(ux, uy, uz, th, R, hy, ck ? hy * 0.92 : 0.003, 0.4);
          x = SL.x; z = SL.z; y = SL.y;
          if (ck) {
            if (SL.part > 0) {
              y += 0.0028 * (1 - SL.q * SL.q);
              const cr = Math.abs(fbm(x * 70 + 3, z * 70, 7, seed + 9));
              if (cr < 0.035 && SL.q < 0.9) { y -= 0.001; c = 0xecc888; } else c = mix(0xd8a050, 0xa8682a, sstep(0.7, 1, SL.q) * 0.7 + clamp01(fz) * 0.3);
              const ch = near(chips, x, z, hx * 0.78, hz * 0.78, 0.0052);
              if (ch && !/biscuit|oat/.test(L)) { y += 0.0024 * (1 - ch[0] * ch[0]); c = ch[0] < 0.5 ? 0x3a1c0c : 0x5a2e16; }
            } else c = SL.part < 0 ? 0xa86a2a : mix(0xc08040, 0x9a5a24, clamp01(fz + 0.4));
            inner = () => 0xe8c890;
          } else {
            c = SL.part === 0 ? 0xc89040 : mix(0xe0b060, 0xc8903c, clamp01(fz + 0.4));
            if (SL.part !== 0 && hash(Math.round(x * 3000), Math.round(z * 3000), seed) > 0.985) c = 0xfaf6ee;
            if (SL.part > 0) tag[i] = 1;
            inner = () => 0xecd098;
          }
          pu = x / (2 * hx) + 0.5; pv = z / (2 * hz) + 0.5;
          break;
        }
        case 'donut': case 'bagel': {
          // the torus: around the ring (a) and round the tube (b: pi/2 on top, 0 the outer equator)
          const [R0] = sp.ring!;
          const a = Math.atan2(uz, ux), rho = Math.hypot(ux, uz) - R0, b = Math.atan2(uy, rho);
          x = ux; y = uy * 1.05; z = uz;
          const lumpk = 1 + 0.03 * fbm(Math.cos(a) * 3, Math.sin(a) * 3, b, seed);
          x = Math.cos(a) * (R0 + rho * lumpk); z = Math.sin(a) * (R0 + rho * lumpk); y *= lumpk;
          if (form === 'donut') {
            const gl = Math.sin(b) + 0.2 + 0.2 * fbm(Math.cos(a) * 2.5 + 7, Math.sin(a) * 2.5, 1, seed) * 2 + 0.18 * Math.pow(Math.max(0, Math.sin(a * 7 + seed)), 6);
            if (gl > 0) {
              c = glaze; y += 0.0011 * Math.min(1, gl * 4) * Math.max(0, Math.sin(b) + 0.3);
              const k = near(sprinkles, Math.cos(a) * (R0 + Math.cos(b) * 0.012), Math.sin(a) * (R0 + Math.cos(b) * 0.012), 0.045, 0.045, 0.0016);
              if (k && Math.sin(b) > -0.1) { c = [0xf8f4ee, 0x58b8f0, 0xf8d848, 0x78d070, 0xe84858, 0xb070e8][k[1] % 6]; y += 0.0006; }
            } else c = Math.abs(b) < 0.3 || Math.abs(Math.abs(b) - Math.PI) < 0.3 ? mix(0xf0d8a0, 0xe8c080, clamp01(fz + 0.5)) : mix(0xc88a42, 0x9a5e26, clamp01(fz + 0.4));
            inner = () => 0xf6e2a8;
          } else {
            c = mix(0xb07030, 0x7a4418, sstep(-0.2, 1, Math.sin(b)) * 0.6 + clamp01(fz) * 0.3);
            if (Math.sin(b) > 0 && near(seeds, Math.cos(a) * R0, Math.sin(a) * R0, 0.032, 0.032, 0.002)) c = 0xf6ecd0;
            inner = () => 0xf0dcb0;
          }
          break;
        }
        case 'cake': {
          const petit = /petit/.test(L);
          const R = petit ? polyR(th, rect(0.018, 0.018), 14) : polyR(th, E_CAKE, 14), outer = !petit && EDGE === 1;
          slab(ux, uy, uz, th, R, petit ? 0.017 : hy, 0.003, 0.42);
          x = SL.x; z = SL.z; y = SL.y;
          const choc = /choc|brownie/.test(L), s = SL.s;
          const sponge = choc ? 0x5a3018 : 0xf0d494, frost = petit ? [0xf4b8cc, 0xc8e8f8, 0xf8f0d0][Math.floor(hash(seed, 9, 2) * 3)] : choc ? 0x3a1a0c : /birthday/.test(L) ? 0xf4a8cc : 0xfaf4ec;
          if (petit) { c = frost; if (SL.part > 0 && SL.q < 0.35) { c = 0xe84a6a; y += 0.002; } }
          else if (SL.part > 0 || s > 0.45 || outer) {
            c = frost; if (SL.part > 0) { y += 0.0015 * Math.sin(x * 400) * Math.sin(z * 300); const k = near(sprinkles, x, z, 0.04, 0.03, 0.0012); if (k) c = [0x58b8f0, 0xf8d848, 0x78d070, 0xe84858][k[1] % 4]; }
          } else if (SL.part < 0) c = shade(sponge, 0.85);
          else c = s > -0.35 && s < -0.2 ? (choc ? 0xf6f0e8 : 0xf0a0b8) : mix(sponge, shade(sponge, 0.9), clamp01(fz + 0.5));
          inner = (_x, yy) => { const q = yy / hy; return q > 0.45 ? frost : q > -0.35 && q < -0.2 ? (choc ? 0xf6f0e8 : 0xf0a0b8) : sponge; };
          pu = x / 0.09 + 0.5; pv = z / 0.09 + 0.5;
          break;
        }
        case 'muffin': {
          slab(ux, uy, uz, th, hx * 0.86, 0.02, 0.01, 0.44);
          x = SL.x; z = SL.z; y = SL.y;
          const cup = SL.part < 0 || (SL.part === 0 && SL.s < 0.1);
          if (cup) {
            const pl = 1 + 0.035 * Math.abs(Math.sin(th * 12)), tap = 0.84 + 0.16 * clamp01((SL.s + 1) / 1.1);
            x *= pl * tap; z *= pl * tap;
            c = mix(0xe8d4b8, 0xd0b898, Math.abs(Math.sin(th * 12)));
            this.edible[i] = 0;
          } else {
            x *= 1.14; z *= 1.14;
            if (SL.part > 0) y += 0.02 * (1 - SL.q * SL.q) + fz * 0.0016;
            c = mix(0xc8843a, 0x9a5a22, clamp01(fz + 0.35));
            const bb = near(berries, x, z, 0.03, 0.03, 0.0042); if (bb) { c = 0x2a2a5a; y += 0.0012; }
          }
          inner = () => 0xf0d8a0;
          pu = x / 0.08 + 0.5; pv = z / 0.08 + 0.5;
          break;
        }
        // ======================================================== bars, cheese, egg
        case 'chocolate': case 'candybar': case 'granola': {
          slab(ux, uy, uz, th, polyR(th, rect(hx, hz), 16), hy, form === 'chocolate' ? 0.0016 : hy * 0.6, 0.4);
          x = SL.x; z = SL.z; y = SL.y;
          if (form === 'chocolate') {
            const gx = frac((x + hx) / (2 * hx / 6)), gz = frac((z + hz) / (2 * hz / 3));
            if (SL.part > 0 && (Math.min(gx, 1 - gx) < 0.09 || Math.min(gz, 1 - gz) < 0.09)) y -= 0.0016 * (1 - Math.min(gx, 1 - gx, gz, 1 - gz) / 0.09);
            c = mix(0x4a2614, 0x5a3018, clamp01(fz + 0.5));
            inner = () => 0x4e2a16;
          } else if (form === 'candybar') {
            if (SL.part > 0) y += 0.0007 * Math.sin((x * 0.9 + z * 0.4) * 700 + fz);
            c = mix(0x5a2e14, 0x6a3a1c, clamp01(fz + 0.5));
            inner = (_x, yy) => (yy / hy > 0.25 ? 0xc87a20 : 0xead2a2);
          } else {
            y += SL.part !== 0 ? fz * 0.0018 * SL.part : 0;
            c = mix(0xc8984a, 0xe8c888, clamp01(fz + 0.4));
            if (hash(Math.round(x * 900), Math.round(z * 900) + Math.round(y * 900) * 17, seed) > 0.92) c = 0x4a2214;
            inner = () => 0xd8b070;
          }
          if (x > hx * 0.1) {
            // the back half still in its crinkled wrapper (it is not food)
            c = x < hx * 0.17 ? 0xdcdcdc : 0xffffff; this.edible[i] = 0; y *= 1.18; z *= 1.08; x *= 1.02;
            UV.setXY(i, 2 / 3 + Math.min(1, Math.max(0, (x / hx - 0.1) / 0.9)) / 3 * 0.98, Math.min(1, Math.max(0, z / hz * 0.5 + 0.5)));
            if (x < hx * 0.17) x += (hash(i, 9, seed) - 0.5) * 0.004;
          }
          pu = x / (2 * hx) + 0.5; pv = z / (2 * hz) + 0.5;
          break;
        }
        case 'cheese': {
          const R = polyR(th, E_WEDGE, 18), rind = EDGE === 1;
          slab(ux, uy, uz, th, R, 0.021, 0.0022, 0.42);
          x = SL.x; z = SL.z; y = SL.y;
          const wax = /block|cheddar|gouda/.test(L) || r.skin === 0xf0c040;
          c = mix(r.skin, mix(r.skin, 0xffffff, 0.12), clamp01(fz + 0.5));
          if (rind && SL.part === 0) c = wax ? 0xc8402a : 0xc89838;
          else if (rind && (SL.part !== 0) && sstep(0.022, 0.028, x) > 0.5) c = wax ? 0xc8402a : 0xc89838;
          else tag[i] = 1;
          inner = () => r.skin;
          pu = x / 0.08 + 0.5; pv = z / 0.08 + 0.5;
          break;
        }
        case 'egg': {
          const kh = 1 - 0.14 * Math.max(0, uy);
          x = ux * hx * kh; z = uz * hz * kh; y = uy * hy * (uy > 0 ? 1.06 : 0.94);
          c = mix(r.skin === 0xf6f2e6 ? 0xe8cfa8 : r.skin, 0xf2e2c8, clamp01(fz + 0.5));
          if (hash(Math.round(ux * 90), Math.round(uy * 90) + Math.round(uz * 90) * 59, seed) > 0.97) c = mix(c, 0x8a5a3a, 0.5);
          inner = (xx, yy, zz) => (Math.hypot(xx / hx, (yy + 0.004) / hy, zz / hz) < 0.58 ? 0xf2b020 : 0xfaf8f2);
          break;
        }
        case 'scramble': {
          const fold = Math.sin(ux * 9 + fz * 4) * Math.sin(uz * 7 + nz * 3);
          const k = 1 + nz * 0.2 + fold * 0.08;
          x = ux * hx * k; z = uz * hz * k; y = (uy > 0 ? uy * hy * (1 + fold * 0.25) : uy * hy * 0.3) * k;
          c = mix(0xf6dc60, 0xfff0a8, clamp01(fold * 0.8 + 0.4));
          if (fz > 0.3) c = mix(c, 0xd8a040, 0.35);
          inner = () => 0xfff0b0;
          break;
        }
        // ======================================================== meat
        case 'steak': {
          const poultry = /chicken|breast|poultry|bird/.test(L);
          const R = (1 / Math.hypot(Math.cos(th) / hx, Math.sin(th) / hz)) * (1 + 0.08 * fbm(Math.cos(th) * 1.4 + 2, Math.sin(th) * 1.4, 4, seed) * 2 + 0.05 * Math.cos(2 * th + 0.7));
          slab(ux, uy, uz, th, R, hy, 0.008, 0.42);
          x = SL.x; z = SL.z; y = SL.y + (SL.part !== 0 ? fz * 0.0014 * SL.part : 0);
          const fat = !poultry && Math.sin(th) < -0.62 && (SL.part === 0 || SL.q > 0.82);
          if (poultry) {
            c = raw ? mix(0xf2cdb8, 0xe8b8a0, clamp01(fz + 0.5)) : mix(0xd8a050, 0xa86a2a, clamp01(fz + 0.3));
            if (!raw && SL.part > 0 && Math.abs(frac((x * 0.82 + z * 0.57) / 0.017) - 0.5) < 0.1) c = 0x5a3014;
            inner = () => (raw ? 0xf0c0b0 : 0xf4e6d6);
          } else if (raw) {
            c = mix(0xb83040, 0x9a2030, clamp01(fz + 0.5));
            if (Math.abs(Math.sin(x * 170 + z * 60 + fz * 8)) > 0.94) c = mix(c, 0xf0d8d0, 0.7);
            if (fat) c = mix(0xf2e6d8, 0xe8d0c0, clamp01(fz + 0.5));
            inner = () => 0xc83848;
          } else {
            c = SL.part !== 0 ? mix(0x6a341a, 0x3a1a0a, clamp01(fz + 0.3)) : mix(0x7a3e1e, 0x5a2a12, clamp01(fz + 0.4));
            if (SL.part !== 0 && Math.abs(frac((x * 0.82 + z * 0.57) / 0.016) - 0.5) < 0.11) { c = 0x1a0c06; y -= 0.0005 * SL.part; }
            if (fat) c = mix(0xd8a868, 0xb8803e, clamp01(fz + 0.5));
            inner = (_x, yy) => (Math.abs(yy) > hy * 0.62 ? 0x8a5238 : 0xd0606a);
          }
          pu = x / (2 * hx) + 0.5; pv = z / (2 * hz) + 0.5;
          break;
        }
        case 'bacon': case 'jerky': {
          const bac = form === 'bacon';
          const R = polyR(th, rect(hx, hz), 14) * (bac ? 1 : 1 + 0.12 * fbm(Math.cos(th) * 3, Math.sin(th) * 3, 1, seed));
          slab(ux, uy, uz, th, R, bac ? 0.0022 : 0.0028, bac ? 0.0018 : 0.0024, 0.38);
          x = SL.x; z = SL.z; y = SL.y + (bac ? 0.006 * Math.sin(x * 85 + seed) : 0.0016 * fbm(x * 120, z * 120, 3, seed) * 2);
          if (bac) {
            const band = Math.sin(z / hz * 6.2 + 0.5 * Math.sin(x * 60) + 1);
            c = band > 0.35 ? (raw ? 0xf2dccc : 0xe8b880) : (raw ? 0xc04a3a : 0x8a3418);
            inner = (_x, _y, zz) => (Math.sin(zz / hz * 6.2 + 1) > 0.35 ? 0xf0d0b0 : 0xa8402a);
          } else {
            c = mix(0x5a2416, 0x7a3a22, Math.pow(Math.abs(Math.sin(z * 900 + fz * 3)), 4) * 0.7);
            if (hash(Math.round(x * 800), Math.round(z * 800), seed) > 0.95) c = 0x8a4a2a;
            inner = () => 0x6a2a1a;
          }
          pu = x / (2 * hx) + 0.5; pv = z / (2 * hz) + 0.5;
          break;
        }
        case 'organ': {
          const k = 1 + nz * 0.16 + Math.sin(ux * 5 + uz * 4) * 0.04;
          x = ux * hx * k; y = uy * hy * k * (uy < 0 ? 0.7 : 1); z = uz * hz * k;
          c = mix(0x6a1018, 0x8a2028, clamp01(fz + 0.5));
          if (Math.abs(Math.sin(ux * 14 + Math.sin(uz * 9) * 2 + fz * 3)) > 0.97) c = 0x4a2a4a;
          inner = () => 0x9a2a30;
          break;
        }
        // ======================================================== what is eaten with the spoon from a tin or a bowl
        case 'beans': case 'soup': case 'peaches': case 'corncan': case 'tuna': case 'loafmeat': case 'chunks': case 'mush': {
          const e = 0.3;
          x = sgnPow(ux, e) * hx; y = sgnPow(uy, e) * hy; z = sgnPow(uz, e) * hz;
          const top = uy > 0.3;
          const sauce = { beans: 0xa8401a, soup: r.skin, peaches: 0xf0b050, corncan: 0xe8c040, tuna: 0xd8c0a0, loafmeat: 0xe8a0a0, chunks: 0x5a3018, mush: r.skin }[form];
          c = mix(sauce, shade(sauce, 0.85), clamp01(fz + 0.5));
          if (top) {
            if (form === 'beans') { const b2 = near(beans, x, z, hx * 0.95, hz * 0.95, 0.0075); if (b2) { y += 0.003 * (1 - b2[0] * b2[0]); c = b2[0] < 0.4 ? 0xe08848 : 0xc0602a; } }
            else if (form === 'peaches') { const b2 = near(beans.slice(0, 4), x, z, hx * 0.6, hz * 0.6, 0.016); if (b2) { y += 0.008 * (1 - b2[0] * b2[0]); c = b2[0] < 0.5 ? 0xf8c060 : 0xf0a040; } }
            else if (form === 'corncan') { const kk = Math.abs(Math.sin(x * 500)) * Math.abs(Math.sin(z * 520)); y += 0.0016 * kk; c = mix(0xd8a020, 0xf8d850, kk); }
            else if (form === 'chunks' || form === 'tuna') { y += 0.004 * Math.max(0, nz + 0.2); c = form === 'tuna' ? mix(0xd8c0a0, 0xc0a080, clamp01(fz + 0.5)) : nz > 0 ? 0x7a4a2a : 0x4a2814; }
            else if (form === 'soup') { y = hy * 0.9 + 0.0005 * Math.sin(x * 300) * Math.sin(z * 260); if (hash(Math.round(x * 900), Math.round(z * 900), seed) > 0.95) c = [0xf09040, 0x6a9a3a, 0xf0e0a0][Math.floor(hash(i, 4, seed) * 3)]; }
          }
          inner = () => r.flesh;
          break;
        }
        // ======================================================== everything else: a soft lump (or something that should not be)
        default: {
          const k = 1 + nz * 0.14 + Math.sin(ux * 7 + uz * 5) * 0.05;
          x = ux * hx * k; y = uy * hy * k; z = uz * hz * k;
          c = form === 'weird' ? mix(r.skin, r.flesh, Math.sin(ux * 6 + uy * 9 + uz * 4) * 0.5 + 0.5) : mix(r.skin, 0x2a160a, Math.max(0, fz) * 0.7);
        }
      }
      if (r.bad === 'rotten' && fz > 0.28) c = fz > 0.4 ? 0x9ab868 : mix(c, 0x5a7a3a, 0.7);
      // a fine, living variation in every surface
      c = mix(c, (hash(i, 9, seed) > 0.5 ? 0xffffff : 0x000000), Math.abs(hash(i, 11, seed) - 0.5) * 0.04);
      P.setXYZ(i, x, y, z);
      // the texture: top-down on the flat foods; round the sphere (or the ring) on the rest; each panel is a third
      if (!Number.isNaN(pu)) { this.uv0[i * 2] = clamp01(pu); this.uv0[i * 2 + 1] = clamp01(pv); }
      if (!(WRAPPED.has(form) && !this.edible[i])) UV.setXY(i, this.uv0[i * 2] / 3, this.uv0[i * 2 + 1]);
      _c.setHex(c); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
    }
    this.inner = inner;
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    // the seam vertices were welded by position before shaping, so they move together: one group list serves every bite
    this.seams = weldNormals(g);
    // pits pressed in after the shape: a cheese's eyes, a potato's eyes, a cracker's dock holes
    {
      const tagged: number[] = []; for (let i = 0; i < n; i++) if (tag[i]) tagged.push(i);
      const pick = (k: number) => tagged[Math.floor(hash(k, 77, seed) * tagged.length)];
      if (tagged.length) {
        if (form === 'cheese') for (let k = 0; k < 11; k++) dents.push({ at: pick(k), r: 0.0035 + hash(k, 78, seed) * 0.005, d: 0.0035, c: mix(r.skin, 0xb88a18, 0.35) });
        if (form === 'potato') for (let k = 0; k < 7; k++) dents.push({ at: pick(k), r: 0.004, d: 0.0018, c: 0x5a3e1e });
        if (form === 'cracker') for (const [ax, az] of [[-0.016, -0.012], [0, -0.016], [0.016, -0.01], [-0.012, 0.004], [0.012, 0.006], [-0.016, 0.018], [0.002, 0.016], [0.018, 0.02]]) {
          let bi = -1, bd = 1e9; for (const i of tagged) { const d = (P.getX(i) - ax) ** 2 + (P.getZ(i) - az) ** 2; if (d < bd) { bd = d; bi = i; } }
          if (bi >= 0) dents.push({ at: bi, r: 0.0016, d: 0.0012, c: 0x9a6a2a });
        }
      }
      if (dents.length) {
        const N = g.getAttribute('normal') as THREE.BufferAttribute, C = g.getAttribute('color') as THREE.BufferAttribute;
        const cc = new THREE.Color();
        for (const dn of dents) {
          const cx = P.getX(dn.at), cy = P.getY(dn.at), cz = P.getZ(dn.at);
          cc.setHex(dn.c);
          for (let i = 0; i < n; i++) {
            const d = Math.hypot(P.getX(i) - cx, P.getY(i) - cy, P.getZ(i) - cz);
            if (d >= dn.r) continue;
            const f = 1 - (d / dn.r) * (d / dn.r);
            P.setXYZ(i, P.getX(i) - N.getX(i) * dn.d * f, P.getY(i) - N.getY(i) * dn.d * f, P.getZ(i) - N.getZ(i) * dn.d * f);
            C.setXYZ(i, C.getX(i) + (cc.r - C.getX(i)) * f * 0.7, C.getY(i) + (cc.g - C.getY(i)) * f * 0.7, C.getZ(i) + (cc.b - C.getZ(i)) * f * 0.7);
          }
        }
        g.computeVertexNormals(); weldNormals(g, this.seams);
      }
    }
    this.geo = g;
    const map = foodAtlas({ ...r, form }, seed);
    // the same paint as a smooth height field (a nearest-filtered bump steps at every texel)
    const bump = map.clone(); bump.magFilter = THREE.LinearFilter; bump.minFilter = THREE.LinearMipmapLinearFilter; bump.generateMipmaps = true; bump.colorSpace = THREE.NoColorSpace; bump.needsUpdate = true;
    const wet = raw && /steak|drumstick|organ|fish|sausage|bacon/.test(form) || form === 'fish' || r.hot;
    this.mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({
      vertexColors: true, map, bumpMap: bump, bumpScale: sp.bump, roughness: sp.rough * (wet ? 0.85 : 1), metalness: 0,
      clearcoat: Math.min(1, sp.coat + (wet ? 0.2 : 0)), clearcoatRoughness: 0.24,
      sheen: sp.sheen, sheenColor: new THREE.Color(0xfff2dc), sheenRoughness: 0.85,
    }));
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this.biteR = Math.max(0.011, Math.min(0.026, Math.max(hx, hy, hz) * 0.42));
    this.extras();
  }

  /** stems, leaves, a calyx, roots, the peel, a bone, fins */
  private extras() {
    const r = this.r, h = this.half, f = this.form;
    const add = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, o: THREE.MeshStandardMaterialParameters = {}) => {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); this.group.add(m); return m;
    };
    /** a small curled leaf blade: tapering, its midrib folded */
    const blade = (len: number, w: number, curl: number) => {
      const g = new THREE.SphereGeometry(1, 18, 8); const pa = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) { const lx = (pa.getX(i) + 1) / 2, lz = pa.getZ(i); pa.setXYZ(i, lx * len, pa.getY(i) * 0.0009 + Math.abs(lz) * w * 0.35 - curl * lx * lx * len, lz * w * Math.sin(Math.PI * Math.min(1, lx * 1.1)) * (1 - lx * 0.4)); }
      g.computeVertexNormals(); return g;
    };
    if (f === 'apple' || f === 'pear' || f === 'peach') {
      const top = h.y * (f === 'pear' ? 1.1 : 1) - (f === 'apple' ? 0.013 : 0.004);
      const stem = new THREE.CylinderGeometry(0.0012, 0.0022, 0.017, 12, 4); { const pa = stem.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pa.count; i++) pa.setX(i, pa.getX(i) + Math.pow((pa.getY(i) + 0.0085) / 0.017, 2) * 0.004); stem.computeVertexNormals(); }
      add(stem, 0x5a3a1a, 0.001, top + 0.007, 0, 0, 0, -0.12);
      if (f !== 'peach' || hash(this.seed, 2, 3) < 0.5) add(blade(0.026, 0.012, 0.25), 0x4a8a2a, 0.003, top + 0.012, 0.001, 0, 0.5, 0.25, { side: THREE.DoubleSide, roughness: 0.45 });
    } else if (f === 'citrus' || f === 'tomato') {
      // the calyx: five sepals (never four), a short stem
      const n = 5, top = f === 'tomato' ? h.y - 0.005 : h.y * 0.95;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.3;
        const m = add(blade(f === 'tomato' ? 0.016 : 0.006, f === 'tomato' ? 0.006 : 0.004, f === 'tomato' ? -0.3 : 0.1), f === 'tomato' ? 0x4a8a2a : 0x5a7a2a, 0, top, 0, 0, -a, 0, { side: THREE.DoubleSide });
        m.rotation.z = f === 'tomato' ? -0.25 : -0.1;
      }
      add(new THREE.CylinderGeometry(0.0013, 0.0018, f === 'tomato' ? 0.01 : 0.004, 10), 0x4a7a2a, 0, top + 0.003, 0);
    } else if (f === 'onion') {
      add(new THREE.CylinderGeometry(0.0008, 0.0045, 0.012, 10), 0xa87838, 0, h.y * 1.3 - 0.002, 0, 0, 0, 0.15);
      for (let k = 0; k < 9; k++) { const a = hash(k, 1, this.seed) * Math.PI * 2, l = 0.006 + hash(k, 2, this.seed) * 0.008; add(new THREE.CylinderGeometry(0.0003, 0.0005, l, 5), 0xc8b088, Math.cos(a) * 0.003, -h.y * 0.82 - l / 2 + 0.001, Math.sin(a) * 0.003, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); }
    } else if (f === 'banana') {
      // the peel, torn back from the bitten end in three flaps hanging down round the hand
      const t0 = 0.56, x0 = -h.x + t0 * 2 * h.x, R0 = h.y * 1.1, y0 = -0.03 * (1 - (2 * t0 - 1) ** 2);
      for (let k = 0; k < 3; k++) {
        const ps = (k / 3) * Math.PI * 2 + 0.5;
        const g = new THREE.PlaneGeometry(1, 1, 3, 10); const pa = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pa.count; i++) {
          const u = pa.getX(i) + 0.5, v = pa.getY(i) + 0.5;
          const a = ps + (u - 0.5) * 1.6 * (1 - v * 0.5), L2 = v * 0.05, rad = R0 * (1 + v * 0.6);
          const droop = v * v * 0.04;
          pa.setXYZ(i, x0 - L2 * 0.55 + droop * 0.3, y0 + Math.cos(a) * rad - droop, Math.sin(a) * rad * (1 + v * 0.4));
        }
        g.computeVertexNormals();
        const outer = add(g, 0xf0cc30, 0, 0, 0, 0, 0, 0, { side: THREE.FrontSide, roughness: 0.5 });
        const innerM = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2e6be, roughness: 0.7, side: THREE.BackSide })); outer.add(innerM);
      }
      add(new THREE.CylinderGeometry(0.003, 0.004, 0.012, 10), 0x5a4a1e, h.x + 0.004, 0.006, 0, 0, 0, Math.PI / 2 + 0.4);
    } else if (f === 'carrot') {
      for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.0012, 0.002, 0.026, 8), 0x4a8a2a, h.x + 0.011, (i - 1.5) * 0.003, (i % 2 - 0.5) * 0.004, 0, 0, -Math.PI / 2 + (i - 1.5) * 0.25);
    } else if (f === 'drumstick' || (r.kind === 'meat' && /bone|rib|chop/i.test(r.label) && f !== 'steak')) {
      add(new THREE.CapsuleGeometry(0.0045, 0.03, 6, 14), 0xf2ecd8, h.x + 0.012, 0, 0, 0, 0, Math.PI / 2, { roughness: 0.4 });
      add(new THREE.SphereGeometry(0.0072, 16, 10).scale(1, 0.85, 1.25), 0xe8e0c8, h.x + 0.03, 0, 0, 0, 0, 0, { roughness: 0.4 });
    } else if (f === 'fish') {
      const tail = new THREE.ConeGeometry(0.016, 0.03, 16); tail.scale(1, 1, 0.22);
      add(tail, r.bad === 'raw' ? 0x8a949c : 0xa86a30, h.x + 0.01, 0, 0, 0, 0, Math.PI / 2);
      const fin = new THREE.ConeGeometry(0.012, 0.016, 12); fin.scale(1.8, 1, 0.15);
      add(fin, r.bad === 'raw' ? 0x6a7480 : 0x9a5a28, 0.004, h.y * 0.9, 0);
      add(new THREE.SphereGeometry(0.0032, 12, 8), 0x101010, -h.x * 0.74, h.y * 0.3, h.z * 0.5, 0, 0, 0, { roughness: 0.1 });
    }
  }

  /** the edible vertex nearest a point (food space), or -1 when nothing edible is left */
  nearest(p: THREE.Vector3): number {
    const P = this.geo.getAttribute('position') as THREE.BufferAttribute;
    let best = -1, bd = 1e9;
    for (let i = 0; i < P.count; i++) {
      if (!this.edible[i]) continue;
      const d = (P.getX(i) - p.x) ** 2 + (P.getY(i) - p.y) ** 2 + (P.getZ(i) - p.z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /**
   * take a bite toward `from` (food space: the mouth, or the spoon above a can): the vertices inside
   * a bite ellipsoid go in onto its far wall, scalloped by teeth, and show what is inside at that depth.
   * Calls crumb() for some of the bitten points. Returns how many vertices moved.
   */
  bite(from: THREE.Vector3, scale: number, crumb: (x: number, y: number, z: number, c: number) => void): number {
    const i0 = this.nearest(from);
    if (i0 < 0) return 0;
    const P = this.geo.getAttribute('position') as THREE.BufferAttribute;
    const C = this.geo.getAttribute('color') as THREE.BufferAttribute;
    const UV = this.geo.getAttribute('uv') as THREE.BufferAttribute;
    const R = this.biteR * scale;
    const v = _a.set(P.getX(i0), P.getY(i0), P.getZ(i0));
    const dir = _b.copy(from).sub(v).normalize();
    const ctr = v.addScaledVector(dir, R * 0.42);
    // two axes across the bite for the tooth scallop
    _u.set(0, 1, 0); if (Math.abs(dir.y) > 0.9) _u.set(1, 0, 0);
    _u.addScaledVector(dir, -_u.dot(dir)).normalize();
    _w.crossVectors(dir, _u);
    const out = new THREE.Color();
    let moved = 0;
    for (let i = 0; i < P.count; i++) {
      if (!this.edible[i]) continue;
      const dx = P.getX(i) - ctr.x, dy = P.getY(i) - ctr.y, dz = P.getZ(i) - ctr.z;
      // the bite is an ellipsoid, a little flatter along the jaw
      const along = dx * dir.x + dy * dir.y + dz * dir.z;
      const a1 = dx * _u.x + dy * _u.y + dz * _u.z, a2 = dx * _w.x + dy * _w.y + dz * _w.z;
      const ang = Math.atan2(a1, a2);
      const rr = R * (1 + 0.09 * Math.sin(ang * 11 + this.seed));
      const d = Math.sqrt(along * along + a1 * a1 * 1.25 + a2 * a2);
      if (d >= rr) continue;
      const k = rr / Math.max(1e-5, d);
      const nx = ctr.x + dx * k, ny = ctr.y + dy * k, nz = ctr.z + dz * k;
      // the inside shows: what is at that depth, a touch of the skin left on the rim where the teeth tore it
      const rim = Math.max(0, 1 - (rr - d) / (rr * 0.35));
      out.setRGB(C.getX(i), C.getY(i), C.getZ(i));
      _c.setHex(this.inner(nx, ny, nz)).lerp(out, rim * 0.3).multiplyScalar(0.92 + hash(i, this.seed, 7) * 0.12);
      // crumbs: the crust or skin and the inside by turns
      if (moved < 26 && (moved & 1) === 0) crumb(P.getX(i), P.getY(i), P.getZ(i), (moved & 2) ? out.getHex() : this.inner(nx, ny, nz));
      P.setXYZ(i, nx, ny, nz);
      C.setXYZ(i, _c.r, _c.g, _c.b);
      // the inside's texture: crumb, fibre, flesh
      UV.setXY(i, 1 / 3 + this.uv0[i * 2] / 3 * 0.98, this.uv0[i * 2 + 1]);
      moved++;
    }
    if (moved) { P.needsUpdate = true; C.needsUpdate = true; UV.needsUpdate = true; this.geo.computeVertexNormals(); weldNormals(this.geo, this.seams); }
    return moved;
  }

  /** for cans and bowls: the contents sink as they are eaten */
  setLevel(k: number) { if (this.r.kind === 'can' || this.r.kind === 'bowl') { this.mesh.scale.y = Math.max(0.08, k); this.mesh.position.y = -this.half.y * (1 - Math.max(0.08, k)); } }

  dispose() { this.geo.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { if (m.geometry !== this.geo) m.geometry.dispose(); (m.material as THREE.MeshStandardMaterial).map?.dispose(); (m.material as THREE.MeshStandardMaterial).bumpMap?.dispose(); (m.material as THREE.Material).dispose(); } }); this.group.removeFromParent(); }
}
