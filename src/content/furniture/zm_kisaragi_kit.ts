// Kisaragi kit (round 37c): the small real-3D pieces the street is strewn with, shared by the props, the trees and
// the falling leaves of src/world/kisaragiFx.ts. Nothing here is a card: every leaf and petal is a curled blade
// with a top and an underside, a thickness round its rim, a raised midrib and veins, a stalk, coloured from the
// heart out to the rim as real autumn leaves turn; the ferns, weeds and spider lilies are built frond by frond.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { hashf, mixHex, ph } from './b_common';

type MB = ModelBuilder;
type V3 = number[];

addTextureModule(() => {
  const A = atlas();
  // a leaf's own grain: near white (the tint carries the colour) with faint veinlets and cells, fitted once per leaf
  A.add('c_ks_leaf', 16, 16, (pc) => {
    pc.each((x, y) => {
      const n = ph(x, y, 38001), vein = Math.abs(((x - 8) * 0.9 + Math.abs(y - 8) * 0.7) % 5) < 0.6;
      pc.set(x, y, vein ? 0xfffaee : n < 0.18 ? 0xe2ded6 : n > 0.86 ? 0xffffff : 0xf2f0ea);
    });
  }, 0.5, 0.5);
  // a petal's silk: fine lengthwise striations
  A.add('c_ks_petal3', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x % 3 === 0 ? 0xf6f0f2 : ph(x, y, 38003) < 0.2 ? 0xf0eaec : 0xffffff)); }, 0.25, 0.25);
  // the inhabitants' shared materials. A wet eye-white with red threads of vein running in from the corners
  A.add('c_yk_scl', 16, 16, (pc) => {
    pc.each((x, y) => { const r = Math.hypot(x - 7.5, y - 7.5) / 8; pc.set(x, y, mixHex(0xfcfaf4, 0xeedcd0, Math.min(1, r * r * 0.7 + (ph(x, y, 38011) < 0.1 ? 0.15 : 0)))); });
    for (let v = 0; v < 4; v++) { let x = v % 2 ? 0 : 15, y = 3 + v * 3.1; for (let k = 0; k < 4; k++) { pc.set(Math.round(x) & 15, Math.round(y) & 15, k < 2 ? 0xe0a098 : 0xecc4bc); x += v % 2 ? 0.9 : -0.9; y += (hashf(v, k, 38012) - 0.5) * 1.6; } }
  }, 0.08, 0.08);
  // washi and oiled umbrella paper: near white (tinted), long fibres and the odd fleck of bark
  A.add('c_yk_wpaper', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 38021), f = Math.abs(((x * 0.7 + y * 1.9) % 6) - 3) < 0.4; pc.set(x, y, n < 0.03 ? 0xb8a890 : f ? 0xfffcf4 : n < 0.25 ? 0xeee8dc : 0xf8f4ea); }); }, 0.22, 0.22);
  // the wet inside of a mouth: dark red, glistening ridges
  A.add('c_yk_flesh', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 38031); pc.set(x, y, y % 4 === 0 ? 0x5a1018 : n < 0.15 ? 0x3a0810 : n > 0.9 ? 0xb8505a : 0x781a24); }); }, 0.1, 0.1);
  // a tongue: pink, a pebbling of papillae
  A.add('c_yk_tng', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 38041); pc.set(x, y, n < 0.2 ? 0xc84858 : n > 0.85 ? 0xf8a0a8 : (x + y * 3) % 5 === 0 ? 0xe07884 : 0xe8687a); }); }, 0.08, 0.08);
  // the akaname's hide: raw red, warty, darker in the creases
  A.add('c_yk_aka', 32, 32, (pc) => {
    pc.each((x, y) => { const f = tf(x, y, 32, 38051), n = ph(x, y, 38052); let c = mixHex(0x7a2218, 0x9e3a2a, f); if (f < 0.36) c = mixHex(c, 0x4a140e, (0.36 - f) * 2.2); if (f > 0.68) c = mixHex(c, 0x8a5a3a, (f - 0.68) * 1.6); if (n > 0.97) c = mixHex(c, 0xc8806a, 0.35); pc.set(x, y, c); });
  }, 0.3, 0.3);
  // hand-loomed cotton: an open plain weave, slubs in the thread, near white
  A.add('c_yk_cotton', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 38061), w = (x % 2) ^ (y % 2); pc.set(x, y, n < 0.06 ? 0xd8d0c0 : w ? 0xfcfaf4 : n > 0.8 ? 0xf0ece2 : 0xf4f0e8); }); }, 0.12, 0.12);
  // round 37c (2): a drowned thing's hide. Mottled grey-green going olive and bruise-blue, the blotches big enough
  // to read from across a street; wrinkles in long wavy creases, pale wart-pimples, a wet sheen in pale flecks
  A.add('c_yk_kskin3', 64, 64, (pc) => {
    pc.each((x, y) => {
      const f = tf(x, y, 64, 38101), g = tf(x, y, 64, 38102), w = tf(x * 3, y, 192, 38103), n = ph(x, y, 38104);
      let c = mixHex(0x4a5a4c, 0x8e9e86, f);
      if (g > 0.62) c = mixHex(c, 0x3e4a2c, (g - 0.62) * 1.8);
      if (g < 0.3) c = mixHex(c, 0x6a7a8a, (0.3 - g) * 1.4);
      const cr = Math.abs(Math.sin(y * 0.55 + w * 9 + f * 3));
      if (cr < 0.12) c = mixHex(c, 0x26302a, 0.55 * (1 - cr / 0.12)); else if (cr < 0.24) c = mixHex(c, 0xb8c8b0, 0.18);
      if (n > 0.985) c = mixHex(c, 0xd8e4d0, 0.55); else if (n > 0.965) c = mixHex(c, 0x9aa890, 0.4);
      pc.set(x, y, c);
    });
  }, 0.42, 0.42);
  // old granite weathered for a century by the pond: grey speckle, rain streaks running down, lichen rosettes
  // (pale grey-green and mustard), moss dark in the hollows
  A.add('c_yk_stone', 64, 64, (pc) => {
    pc.each((x, y) => {
      const f = tf(x, y, 64, 38111), g = tf(x * 2, y * 2, 128, 38115), n = ph(x, y, 38112), st = tf(x * 4, y * 0.25, 64, 38113), li = tf(x, y, 64, 38114);
      let c = mixHex(0x8e8a7c, 0xbcb8aa, f * 0.7 + g * 0.3);
      if (n < 0.1) c = mixHex(c, 0x4e4c44, 0.28); else if (n > 0.92) c = mixHex(c, 0xe4e0d4, 0.25);
      if (st > 0.6) c = mixHex(c, 0x56544a, Math.min(0.55, (st - 0.6) * 1.5));
      if (li > 0.74) c = mixHex(c, g > 0.5 ? 0xccccA4 : 0xbcac50, Math.min(0.7, (li - 0.74) * 4));
      if (li < 0.2) c = mixHex(c, 0x4e6e30, Math.min(0.7, (0.2 - li) * 3.5));
      pc.set(x, y, c);
    });
  }, 0.5, 0.5);
  // the filth-licker's skin: raw red going brown, a mesh of fine wrinkles, darker in the folds, scabby patches
  A.add('c_yk_aka2', 48, 48, (pc) => {
    pc.each((x, y) => {
      const f = tf(x, y, 48, 38121), w = tf(x * 2, y * 2, 96, 38122), n = ph(x, y, 38123);
      let c = mixHex(0x7a2418, 0xa83a28, f);
      const cr = Math.min(Math.abs(Math.sin(y * 0.8 + w * 7)), Math.abs(Math.sin(x * 0.7 - w * 6 + y * 0.2)));
      if (cr < 0.1) c = mixHex(c, 0x3a0c08, 0.6 * (1 - cr / 0.1)); else if (cr < 0.2) c = mixHex(c, 0xc86a50, 0.15);
      if (tf(x, y, 48, 38124) > 0.72) c = mixHex(c, 0x6a4028, 0.5);
      if (n > 0.98) c = mixHex(c, 0xe0a088, 0.4);
      pc.set(x, y, c);
    });
  }, 0.3, 0.3);
  // a zōri's sole: rice straw plaited in tight rows, the rows ribbed, a darker worn footprint
  A.add('c_yk_weave', 32, 32, (pc) => {
    pc.each((x, y) => {
      const row = y % 4, sl = ((x + (Math.floor(y / 4) % 2) * 2) % 4), n = ph(x, y, 38131);
      let c = row === 0 ? 0x8a6a30 : sl === 0 ? 0xb08a48 : mixHex(0xd8bc78, 0xe8d090, n);
      if (row === 2) c = mixHex(c, 0xf0dca0, 0.25);
      if (n < 0.04) c = 0x6a4a20;
      pc.set(x, y, c);
    });
  }, 0.12, 0.12);
  // pale human-ish skin for eyelids and sockets: a faint pore grain
  A.add('c_yk_skin', 16, 16, (pc) => { pc.each((x, y) => { const n = ph(x, y, 38071); pc.set(x, y, n < 0.12 ? 0xe8d4c4 : n > 0.9 ? 0xfff0e6 : 0xf6e4d6); }); }, 0.1, 0.1);
});
/** tileable value noise 0..1 over an s x s texture */
function tf(x: number, y: number, s: number, seed: number) {
  let v = 0, a = 0.5, t = 0;
  for (let o = 0, c = 4; o < 3; o++, c *= 2, a *= 0.5) {
    const fx = (x / s) * c, fy = (y / s) * c, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, w = fy - y0;
    const h = (i: number, j: number) => hashf(((i % c) + c) % c, ((j % c) + c) % c, seed + o);
    const sm = (q: number) => q * q * (3 - 2 * q);
    v += a * (h(x0, y0) * (1 - sm(u)) * (1 - sm(w)) + h(x0 + 1, y0) * sm(u) * (1 - sm(w)) + h(x0, y0 + 1) * (1 - sm(u)) * sm(w) + h(x0 + 1, y0 + 1) * sm(u) * sm(w));
    t += a;
  }
  return v / t;
}

// ---------------------------------------------------------------- leaves
export type LeafKind = 'maple' | 'maple_y' | 'ginkgo' | 'petal' | 'persim' | 'camphor' | 'bamboo' | 'green' | 'dry';
/** heart and rim colours per kind (several palettes each; the seed picks one) */
const PAL: Record<LeafKind, [number, number][]> = {
  maple: [[0xf09a22, 0xc8261a], [0xe8601e, 0xa81c12], [0xd8341a, 0x8a1810], [0xf4b030, 0xd84a1a]],
  maple_y: [[0xf8c840, 0xe8781e], [0xf0a828, 0xd85a1a], [0xf8d860, 0xe89a28]],
  ginkgo: [[0xf8e070, 0xe0b024], [0xf4d448, 0xc8981c], [0xf0e488, 0xd8b030]],
  petal: [[0xf2a0b8, 0xfff2f6], [0xf6b4c6, 0xfffafc], [0xe88aa6, 0xffe8f0]],
  persim: [[0xe8921e, 0xb44214], [0xd8a82a, 0x9a5a18], [0xc8781e, 0x8a3412], [0xa8a030, 0x7a6a1e]],
  camphor: [[0x6a9a3e, 0x3a6030], [0x5a8a36, 0x2e5228], [0xd8a030, 0xb84a1e]],
  bamboo: [[0xa8b460, 0x6e7e3a], [0xd0c888, 0xa89a58], [0x98a850, 0x5e7034]],
  green: [[0x7aaa42, 0x3e6a2a], [0x6a9a3a, 0x345e26], [0x8ab84e, 0x4a7a30]],
  dry: [[0x9a7038, 0x5e3a1c], [0x8a6030, 0x4a2e16], [0xb08848, 0x6a4422]],
};
interface Shape { pts: [number, number][]; hub: [number, number]; veins: [number, number][][]; stem: number; th: number; cup: number }
const tri01 = (x: number) => { const f = x - Math.floor(x); return f < 0.5 ? f * 2 : 2 - f * 2; };
/** the blade's outline in unit leaf space: x across, z from the stalk (0) to the tip (1) */
function shapeOf(kind: LeafKind, lod: number, seed: number): Shape {
  if (kind === 'maple' || kind === 'maple_y') {
    // palmate, seven lobes: the long tip lobe, two big side pairs and a small pair by the stalk; serrated sides
    const hub: [number, number] = [0, 0.42], N = lod > 1 ? 44 : lod > 0 ? 32 : 22;
    const lobes = [[0, 0.58], [0.82, 0.53], [-0.82, 0.53], [1.6, 0.42], [-1.6, 0.42], [2.35, 0.2], [-2.35, 0.2]];
    const rs = 0.15 + hashf(1, 2, seed) * 0.05, w = 0.4;
    const pts: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const th = -Math.PI + (i / N) * Math.PI * 2;
      let r = rs * 0.75, best = 0;
      for (const [a, l] of lobes) {
        const d = Math.abs(Math.atan2(Math.sin(th - a), Math.cos(th - a)));
        const f = Math.max(0, 1 - d / w);
        if (f > best) { best = f; r = rs + (l * (0.92 + hashf(Math.round(a * 10), 3, seed) * 0.16) - rs) * Math.pow(f, 1.25); }
      }
      if (lod > 0) r += 0.03 * tri01(th * 7) * best * (best < 0.9 ? 1 : 0.3);
      if (Math.abs(th) > 2.75) r = rs * 0.55;
      pts.push([hub[0] + Math.sin(th) * r, hub[1] + Math.cos(th) * r]);
    }
    const veins = lobes.slice(0, lod > 0 ? 7 : 5).map(([a, l]) => [hub, [hub[0] + Math.sin(a) * l * 0.9, hub[1] + Math.cos(a) * l * 0.9]] as [number, number][]);
    return { pts, hub, veins, stem: 0.38, th: 0.028, cup: 0.5 };
  }
  if (kind === 'ginkgo') {
    // a fan on a long stalk, the outer edge wavy and notched in the middle
    const pts: [number, number][] = [[0, 0.02]], A = 1.0, M = lod > 0 ? 18 : 12;
    for (let k = 1; k <= 3; k++) { const r = 0.95 * k / 3.4; pts.push([Math.sin(-A) * r * 0.96, 0.02 + Math.cos(-A) * r]); }
    for (let k = 0; k <= M; k++) {
      const th = -A + (k / M) * A * 2;
      const r = 0.95 + 0.04 * Math.sin(th * 14 + seed) - 0.3 * Math.max(0, 1 - Math.abs(th) / 0.13);
      pts.push([Math.sin(th) * r, 0.02 + Math.cos(th) * r]);
    }
    for (let k = 3; k >= 1; k--) { const r = 0.95 * k / 3.4; pts.push([Math.sin(A) * r * 0.96, 0.02 + Math.cos(A) * r]); }
    const veins = [-0.6, -0.2, 0.2, 0.6].map((a) => [[0, 0.04], [Math.sin(a) * 0.82, Math.cos(a) * 0.82]] as [number, number][]);
    return { pts: pts.reverse(), hub: [0, 0.48], veins, stem: 0.5, th: 0.024, cup: 0.35 };
  }
  // the bladed ones: a half-width along the length, then the outline down one side and back up the other
  const M = lod > 1 ? 14 : lod > 0 ? 10 : 7;
  let wf: (t: number) => number, notch = 0, serr = 0, stem = 0.12, cup = 0.4, th = 0.03;
  if (kind === 'petal') { wf = (t) => 0.45 * Math.pow(t, 0.6) * (1 - 0.55 * t * t * t); notch = 0.13; stem = 0; cup = 0.9; th = 0.035; }
  else if (kind === 'bamboo') { wf = (t) => 0.075 * Math.sin(Math.PI * Math.pow(t, 0.55)); stem = 0.05; cup = 0.25; th = 0.012; }
  else if (kind === 'persim') wf = (t) => 0.31 * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 + 0.2 * (0.5 - t));
  else if (kind === 'camphor') { wf = (t) => 0.24 * Math.pow(Math.sin(Math.PI * t), 0.85) * (1 + 0.25 * (0.45 - t)); stem = 0.16; }
  else { wf = (t) => 0.27 * Math.pow(Math.sin(Math.PI * t), 0.8); serr = kind === 'green' ? 0.02 : 0.012; }
  const side: [number, number][] = [];
  for (let k = 1; k < M; k++) { const t = k / M; side.push([wf(t) + (serr && lod > 0 ? serr * tri01(t * 9) : 0), t]); }
  const pts: [number, number][] = [[0, 0]];
  for (const [x, z] of side) pts.push([x, z]);
  if (notch) { const tw = wf(1); pts.push([tw * 0.6, 1.0]); pts.push([0, 1 - notch]); pts.push([-tw * 0.6, 1.0]); } else pts.push([0, 1]);
  for (let k = side.length - 1; k >= 0; k--) pts.push([-side[k][0], side[k][1]]);
  const veins: [number, number][][] = [[[0, 0], [0, notch ? 0.8 : 0.96]]];
  if (kind !== 'petal' && lod > 0) for (let k = 1; k <= (kind === 'bamboo' ? 0 : 3); k++) { const z0 = 0.15 + k * 0.18; for (const s of [-1, 1]) veins.push([[0, z0], [s * wf(z0 + 0.14) * 0.85, z0 + 0.16]]); }
  return { pts, hub: [0, 0.45], veins, stem, th, cup };
}

const CACHE = new Map<string, { tris: { p: V3[]; c: number }[] }>();
/** a leaf's triangles in unit space (built once per kind / variant / detail) */
function leafTris(kind: LeafKind, v: number, lod: number) {
  const key = `${kind}:${v}:${lod}`;
  const hit = CACHE.get(key); if (hit) return hit;
  const sd = 38100 + v * 31 + kind.length * 7;
  const S = shapeOf(kind, lod, sd);
  const [cC, cE] = PAL[kind][v % PAL[kind].length];
  // the curl: cupped across, curled or drooped along, a twist, a little crinkle when dry
  const cup = S.cup * (0.6 + hashf(v, 1, sd) * 0.8), fold = hashf(v, 2, sd) * 0.12, along = (hashf(v, 3, sd) - 0.45) * 0.6, tw = (hashf(v, 4, sd) - 0.5) * 0.5;
  const crk = kind === 'dry' || kind === 'maple' ? 0.025 : 0.008;
  const zc = S.hub[1];
  const H = (x: number, z: number) => cup * x * x + fold * Math.abs(x) + along * (z - zc) * (z - zc) + tw * x * (z - zc) + crk * Math.sin(x * 23 + z * 17 + v);
  const tris: { p: V3[]; c: number }[] = [];
  const up = (a: V3, b: V3, c: V3, col: number, down = false) => {
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    tris.push({ p: (ny < 0) !== down ? [a, c, b] : [a, b, c], c: col });
  };
  const P3 = (q: [number, number], dy = 0): V3 => [q[0], H(q[0], q[1]) + dy, q[1]];
  const n = S.pts.length, hub = S.hub;
  const mid = S.pts.map((q) => [hub[0] + (q[0] - hub[0]) * 0.5, hub[1] + (q[1] - hub[1]) * 0.5] as [number, number]);
  const cMid = mixHex(cC, cE, 0.45), cRim = cE;
  const th = S.th;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // the top: heart, middle band, rim
    up(P3(hub), P3(mid[i]), P3(mid[j]), cC);
    up(P3(mid[i]), P3(S.pts[i]), P3(S.pts[j]), cRim);
    up(P3(mid[i]), P3(S.pts[j]), P3(mid[j]), cMid);
    // the underside: duller and paler
    up(P3(hub, -th), P3(S.pts[i], -th), P3(S.pts[j], -th), mixHex(mixHex(cC, cE, 0.6), 0x9a9468, 0.3), true);
    // the rim's thickness
    const a = P3(S.pts[i]), b = P3(S.pts[j]), a2 = P3(S.pts[i], -th), b2 = P3(S.pts[j], -th);
    const ex = b[0] - a[0], ez = b[2] - a[2], ox = a[0] - hub[0], oz = a[2] - hub[1];
    const outward = (ez * ox - ex * oz) < 0;
    const rimC = mixHex(cE, 0x000000, 0.3);
    if (outward) { tris.push({ p: [a, a2, b2], c: rimC }); tris.push({ p: [a, b2, b], c: rimC }); } else { tris.push({ p: [a, b2, a2], c: rimC }); tris.push({ p: [a, b, b2], c: rimC }); }
  }
  // the veins: a raised ridge, the midrib widest, lighter than the blade (darker on the green ones)
  const vc = kind === 'green' || kind === 'camphor' || kind === 'bamboo' ? mixHex(cC, 0xe8f0a0, 0.35) : kind === 'petal' ? mixHex(cC, 0xffffff, 0.3) : mixHex(cC, 0xfff0a0, 0.4);
  S.veins.forEach((ln, vi) => {
    const w0 = vi === 0 || kind === 'maple' || kind === 'maple_y' ? 0.022 : 0.013, hgt = kind === 'petal' ? 0.006 : 0.014;
    const [p0, p1] = ln, steps = lod > 0 ? 3 : 2;
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps;
      const q0: [number, number] = [p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0], q1: [number, number] = [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1];
      const dx = q1[0] - q0[0], dz = q1[1] - q0[1], L = Math.hypot(dx, dz) || 1, sx = -dz / L, sz = dx / L;
      const wa = w0 * (1 - t0 * 0.7), wb = w0 * (1 - t1 * 0.7);
      const A0 = P3([q0[0] + sx * wa, q0[1] + sz * wa], 0.002), A1 = P3([q1[0] + sx * wb, q1[1] + sz * wb], 0.002);
      const B0 = P3([q0[0] - sx * wa, q0[1] - sz * wa], 0.002), B1 = P3([q1[0] - sx * wb, q1[1] - sz * wb], 0.002);
      const T0 = P3(q0, hgt * (1 - t0 * 0.6)), T1 = P3(q1, hgt * (1 - t1 * 0.6));
      up(A0, A1, T1, vc); up(A0, T1, T0, vc); up(B0, T0, T1, mixHex(vc, 0x000000, 0.15)); up(B0, T1, B1, mixHex(vc, 0x000000, 0.15));
    }
  });
  // the stalk: a little three-sided stem out of the base, curving up at its end
  if (S.stem > 0) {
    const b0 = P3([0, kind === 'maple' || kind === 'maple_y' ? hub[1] - 0.12 : 0.02]), L = S.stem, r = 0.016;
    const e: V3 = [b0[0] + Math.sin(v) * 0.08, b0[1] + 0.06, b0[2] - L];
    const sc = mixHex(cC, 0x6a4a20, 0.4);
    for (let k = 0; k < 3; k++) {
      const a0 = (k / 3) * Math.PI * 2, a1 = ((k + 1) / 3) * Math.PI * 2;
      const o = (a: number, p: V3, rr: number): V3 => [p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr, p[2]];
      tris.push({ p: [o(a0, b0, r), o(a1, e, r * 0.6), o(a1, b0, r)], c: sc });
      tris.push({ p: [o(a0, b0, r), o(a0, e, r * 0.6), o(a1, e, r * 0.6)], c: sc });
    }
  }
  // rest it on its lowest point, centred on the blade
  let my = 1e9, cx = 0, cz = 0;
  for (const t of tris) for (const p of t.p) my = Math.min(my, p[1]);
  for (const q of S.pts) { cx += q[0] / n; cz += q[1] / n; }
  const done = new Set<V3>();
  for (const t of tris) for (const p of t.p) { if (done.has(p)) continue; done.add(p); p[0] -= cx; p[1] -= my; p[2] -= cz; }
  const out = { tris };
  CACHE.set(key, out);
  return out;
}

export interface LeafOpt { lod?: number; sway?: number; tint?: number; v?: number; emissive?: number }
/**
 * One real leaf (or petal) at the builder's origin, lying flat with its lowest point at y = 0 and its blade centred:
 * push / translate / rotate round it. size = the blade's length in metres.
 */
export function leaf(mb: MB, kind: LeafKind, size: number, seed: number, o: LeafOpt = {}) {
  const v = o.v ?? Math.floor(hashf(seed, 7, 38200) * 12), lod = o.lod ?? 1;
  const L = leafTris(kind, v, lod);
  const tex = kind === 'petal' ? 'c_ks_petal3' : 'c_ks_leaf', tint = o.tint ?? 0xffffff;
  for (const t of L.tris) {
    const p = t.p.map((q) => [q[0] * size, q[1] * size, q[2] * size]);
    const uv = t.p.map((q) => [q[0] + 0.5, q[2] + 0.5]);
    mb.triRaw(p, uv, tex, tint === 0xffffff ? t.c : mixHex(t.c, tint, 0.35), -1, o.emissive ?? 0, o.sway ?? 0);
  }
}
/** a leaf lying at (x, y, z), turned yaw, tipped a little (it lies on whatever it fell on) */
export function leafAt(mb: MB, kind: LeafKind, x: number, y: number, z: number, size: number, yaw: number, seed: number, o: LeafOpt & { tilt?: number } = {}) {
  mb.push(); mb.translate(x, y, z); mb.rotateY(yaw);
  const tl = o.tilt ?? 0.12;
  mb.rotateX((hashf(seed, 3, 38300) - 0.5) * tl); mb.rotateZ((hashf(seed, 4, 38300) - 0.5) * tl);
  leaf(mb, kind, size, seed, o);
  mb.pop();
}
/** n leaves scattered round (cx, cz) between radius r0 and r1 at height y, kinds picked in turn */
export function scatterLeaves(mb: MB, kinds: LeafKind[], n: number, cx: number, y: number, cz: number, r0: number, r1: number, size: [number, number], seed: number, o: LeafOpt & { tilt?: number; heap?: number } = {}) {
  for (let k = 0; k < n; k++) {
    const a = hashf(k, 1, seed) * Math.PI * 2, r = r0 + Math.sqrt(hashf(k, 2, seed)) * (r1 - r0);
    const s = size[0] + hashf(k, 3, seed) * (size[1] - size[0]);
    // overlapping leaves stack a little
    leafAt(mb, kinds[k % kinds.length], cx + Math.cos(a) * r, y + (o.heap ?? 0.0015) * (k % 4), cz + Math.sin(a) * r, s, hashf(k, 4, seed) * Math.PI * 2, seed + k * 13, o);
  }
}
/** a real leaf's geometry on its own (the falling leaves): centred on the blade, lying in the xz plane */
export function leafGeometry(MBc: new () => MB, kind: LeafKind, size: number, v: number, lod = 1): THREE.BufferGeometry {
  const mb = new MBc(); leaf(mb, kind, size, v, { v, lod });
  const g = mb.build(); g.computeBoundingBox();
  const bb = g.boundingBox!; g.translate(0, -(bb.min.y + bb.max.y) / 2, 0);
  return g;
}

// ---------------------------------------------------------------- strips (blades, petals, fronds)
/** a double-sided strip along pts, widths per point, its broad face turned toward `face` */
export function strip(mb: MB, pts: V3[], widths: number[], face: V3, tex: string, cols: number[], o: { sway?: number[]; shadeBack?: number } = {}) {
  const side: V3[] = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const s = new THREE.Vector3().crossVectors(t, new THREE.Vector3(face[0], face[1], face[2])).normalize();
    return [s.x, s.y, s.z];
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const L = (k: number, sg: number): V3 => [pts[k][0] + side[k][0] * widths[k] * sg, pts[k][1] + side[k][1] * widths[k] * sg, pts[k][2] + side[k][2] * widths[k] * sg];
    const q = [L(i, -1), L(i, 1), L(i + 1, 1), L(i + 1, -1)];
    const uv = [[0, i / pts.length], [1, i / pts.length], [1, (i + 1) / pts.length], [0, (i + 1) / pts.length]];
    const c = cols[Math.min(cols.length - 1, i)], sw = o.sway?.[i] ?? 0;
    mb.quadRaw(q, uv, tex, c, -1, 0, sw);
    mb.quadRaw([q[3], q[2], q[1], q[0]], uv, tex, mixHex(c, 0x000000, o.shadeBack ?? 0.18), -1, 0, sw);
  }
}

/** a fern: fronds arching out of a crown, each a rachis with pairs of leaflets shrinking to the tip */
export function fern(mb: MB, x: number, y: number, z: number, size: number, seed: number, o: { n?: number; color?: number; sway?: number; lod?: number } = {}) {
  const n = o.n ?? 6, base = o.color ?? 0x4e8a34, sw = o.sway ?? 0.6, P = o.lod === 0 ? 5 : 7;
  for (let f = 0; f < n; f++) {
    const a = (f / n) * Math.PI * 2 + hashf(f, 1, seed) * 0.8, L = size * (0.75 + hashf(f, 2, seed) * 0.4), lift = 0.5 + hashf(f, 3, seed) * 0.35;
    const dx = Math.cos(a), dz = Math.sin(a);
    const at = (t: number): V3 => [x + dx * L * t * 0.9, y + Math.sin(t * Math.PI * 0.62) * L * lift - t * t * L * 0.18, z + dz * L * t * 0.9];
    const col = (t: number) => mixHex(mixHex(base, 0x1e3a14, 0.35), mixHex(base, 0xb8d870, 0.25), t);
    // the rachis
    const rp: V3[] = [0, 0.25, 0.5, 0.75, 1].map(at);
    strip(mb, rp, [0.004, 0.0035, 0.003, 0.002, 0.001].map((w) => w * size / 0.3), [0, 1, 0], 'c_ks_leaf', [0x5a6a2a, 0x5a6a2a, 0x6a7a34, 0x6a7a34], { sway: [0, sw * 0.3, sw * 0.6, sw] });
    // the leaflets: pairs, each a little curved blade angled forward and drooping
    for (let k = 1; k <= P; k++) {
      const t = k / (P + 1), p = at(t), q = at(t + 0.02), tl = L * 0.32 * (1 - t * 0.75);
      const tx = q[0] - p[0], tz = q[2] - p[2], tlz = Math.hypot(tx, tz) || 1;
      for (const s of [-1, 1]) {
        const ox = (-tz / tlz) * s, oz = (tx / tlz) * s;
        const e: V3 = [p[0] + (ox * 0.85 + (tx / tlz) * 0.45) * tl, p[1] - tl * 0.25, p[2] + (oz * 0.85 + (tz / tlz) * 0.45) * tl];
        const m: V3 = [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 + tl * 0.08, (p[2] + e[2]) / 2];
        strip(mb, [p, m, e], [tl * 0.16, tl * 0.18, tl * 0.03], [0, 1, 0], 'c_ks_leaf', [col(t), col(t + 0.1)], { sway: [sw * t, sw * (t + 0.1)] });
      }
    }
  }
}
/** a weed or a tuft of grass: tapered blades bending out of one root */
export function weed(mb: MB, x: number, y: number, z: number, h: number, seed: number, o: { n?: number; color?: number; sway?: number; spread?: number } = {}) {
  const n = o.n ?? 7, base = o.color ?? 0x5a8a34, sw = o.sway ?? 0.7;
  for (let k = 0; k < n; k++) {
    const a = hashf(k, 1, seed) * Math.PI * 2, hh = h * (0.6 + hashf(k, 2, seed) * 0.5), bend = (o.spread ?? 0.35) + hashf(k, 3, seed) * 0.4;
    const dx = Math.cos(a), dz = Math.sin(a);
    const pts: V3[] = [0, 0.33, 0.66, 1].map((t) => [x + dx * hh * bend * t * t, y + hh * t * (1 - bend * t * 0.35), z + dz * hh * bend * t * t]);
    const c0 = mixHex(base, 0x1e3014, 0.3), c1 = mixHex(base, 0xc8d870, 0.2 + hashf(k, 4, seed) * 0.2);
    strip(mb, pts, [h * 0.035, h * 0.03, h * 0.02, h * 0.002], [-dz, 0, dx], 'c_ks_leaf', [c0, mixHex(c0, c1, 0.5), c1], { sway: [0, sw * 0.4, sw] });
  }
}
/** a clump of moss: low soft cushions hugging the ground */
export function mossPad(mb: MB, x: number, y: number, z: number, r: number, seed: number, o: { color?: number } = {}) {
  const c = o.color ?? 0x5e8a36;
  for (let k = 0; k < 4; k++) {
    const a = hashf(k, 1, seed) * 6.28, d = k ? r * 0.6 : 0, rr = r * (k ? 0.55 : 0.75);
    const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d;
    mb.push(); mb.translate(cx, y, cz); mb.scale(1, 0.4, 1);
    mb.sphere(0, 0, 0, rr, 7, 3, 'jp_moss', { color: mixHex(c, k % 2 ? 0x8ab048 : 0x3a5a24, 0.25), sy: 1 });
    mb.pop();
  }
}
/** red spider lilies (higanbana): bare stalks, each crowned by an umbel of florets with narrow recurved petals and
 *  long upswept stamens */
export function spiderLily(mb: MB, x: number, y: number, z: number, h: number, seed: number, o: { n?: number; sway?: number } = {}) {
  const sw = o.sway ?? 0.6;
  const RED = [0xa8141a, 0xc81e22, 0xe03a30];
  const stalks = o.n ?? 1;
  for (let s = 0; s < stalks; s++) {
    const sx = x + (hashf(s, 1, seed) - 0.5) * 0.22 * (stalks > 1 ? 1 : 0), sz = z + (hashf(s, 2, seed) - 0.5) * 0.22 * (stalks > 1 ? 1 : 0);
    const H = h * (0.82 + hashf(s, 3, seed) * 0.3), lean = (hashf(s, 4, seed) - 0.5) * 0.12;
    const top: V3 = [sx + lean, y + H, sz + lean * 0.5];
    strip(mb, [[sx, y, sz], [sx + lean * 0.4, y + H * 0.5, sz + lean * 0.2], top], [0.006, 0.005, 0.004], [1, 0, 0.3], 'c_ks_leaf', [0x3a6a28, 0x4a7a30], { sway: [0, sw * 0.4] });
    strip(mb, [[sx, y, sz], [sx + lean * 0.4, y + H * 0.5, sz + lean * 0.2], top], [0.006, 0.005, 0.004], [-0.3, 0, 1], 'c_ks_leaf', [0x3a6a28, 0x4a7a30], { sway: [0, sw * 0.4] });
    const F = 5 + Math.floor(hashf(s, 5, seed) * 2);
    for (let f = 0; f < F; f++) {
      const fa = (f / F) * Math.PI * 2 + hashf(f, 6, seed + s), dx = Math.cos(fa), dz = Math.sin(fa);
      const c: V3 = [top[0] + dx * 0.025, top[1] + 0.01, top[2] + dz * 0.025];
      // six narrow petals, wavy, curling right back on themselves
      for (let p = 0; p < 6; p++) {
        const pa = fa + (p - 2.5) * 0.42, px = Math.cos(pa), pz = Math.sin(pa);
        const L = 0.06 + hashf(p, f, seed) * 0.015;
        const pts: V3[] = [c, [c[0] + px * L * 0.45, c[1] + L * 0.25, c[2] + pz * L * 0.45], [c[0] + px * L * 0.9, c[1] + L * 0.05, c[2] + pz * L * 0.9], [c[0] + px * L * 0.8, c[1] - L * 0.3, c[2] + pz * L * 0.8]];
        strip(mb, pts, [0.002, 0.007, 0.005, 0.001], [-pz, 0.4, px], 'c_ks_petal3', RED, { sway: [sw, sw, sw] });
      }
      // the stamens: long, thin, arching up and out past the petals, a dark anther on each
      for (let k = 0; k < 6; k++) {
        const ka = fa + (k - 2.5) * 0.3, kx = Math.cos(ka), kz = Math.sin(ka), L = 0.11 + hashf(k, f + 9, seed) * 0.03;
        const e: V3 = [c[0] + kx * L * 0.85, c[1] + L * 0.55, c[2] + kz * L * 0.85];
        strip(mb, [c, [c[0] + kx * L * 0.35, c[1] + L * 0.5, c[2] + kz * L * 0.35], e], [0.0016, 0.0014, 0.0011], [-kz, 0, kx], 'c_ks_petal3', [0xd82a2a, 0xe8403a], { sway: [sw, sw] });
        mb.sphere(e[0], e[1], e[2], 0.004, 4, 3, 'c_ks_leaf', { color: 0x5a1a14, sway: sw });
      }
    }
  }
}
/** reeds: long arching blades and a few brown cat's-tail heads on their stems */
export function reeds(mb: MB, x: number, y: number, z: number, h: number, seed: number, o: { n?: number; sway?: number; heads?: number } = {}) {
  const n = o.n ?? 9, sw = o.sway ?? 0.9;
  for (let k = 0; k < n; k++) {
    const a = hashf(k, 1, seed) * Math.PI * 2, r = hashf(k, 2, seed) * 0.18, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
    const H = h * (0.6 + hashf(k, 3, seed) * 0.45), bend = 0.15 + hashf(k, 4, seed) * 0.35, dx = Math.cos(a + 0.6), dz = Math.sin(a + 0.6);
    const pts: V3[] = [0, 0.3, 0.6, 0.85, 1].map((t) => [bx + dx * H * bend * t * t, y + H * t * (1 - bend * t * t * 0.5), bz + dz * H * bend * t * t]);
    const c0 = 0x4a6a2a, c1 = k % 3 ? 0x8aa048 : 0xb8b060;
    strip(mb, pts, [0.012, 0.011, 0.009, 0.005, 0.001], [-dz, 0, dx], 'c_ks_leaf', [c0, mixHex(c0, c1, 0.4), mixHex(c0, c1, 0.75), c1], { sway: [0, sw * 0.3, sw * 0.7, sw] });
  }
  for (let k = 0; k < (o.heads ?? 3); k++) {
    const a = hashf(k, 5, seed) * Math.PI * 2, r = hashf(k, 6, seed) * 0.12, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, H = h * (0.95 + hashf(k, 7, seed) * 0.25);
    const lx = Math.cos(a) * 0.06, lz = Math.sin(a) * 0.06;
    strip(mb, [[bx, y, bz], [bx + lx * 0.5, y + H * 0.6, bz + lz * 0.5], [bx + lx, y + H, bz + lz]], [0.004, 0.0035, 0.003], [-Math.sin(a), 0, Math.cos(a)], 'c_ks_leaf', [0x5a6a30, 0x7a7a3a], { sway: [0, sw * 0.6] });
    mb.push(); mb.translate(bx + lx, y + H - 0.02, bz + lz); mb.rotateZ(lx * 1.5); mb.rotateX(-lz * 1.5);
    mb.cylinder(0, 0, 0, 0.016, 0.13, 6, 'c_ks_leaf', { color: 0x6a3e1e, rTop: 0.014, sway: sw });
    mb.cylinder(0, 0.13, 0, 0.003, 0.06, 4, 'c_ks_leaf', { color: 0x8a7a4a, sway: sw });
    mb.pop();
  }
}
/** fallen pine needles: little bundles of paired needles lying criss-cross */
export function pineNeedles(mb: MB, cx: number, y: number, cz: number, R: number, n: number, seed: number) {
  for (let k = 0; k < n; k++) {
    const a = hashf(k, 1, seed) * Math.PI * 2, r = Math.sqrt(hashf(k, 2, seed)) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const ya = hashf(k, 3, seed) * Math.PI * 2, L = 0.07 + hashf(k, 4, seed) * 0.04, c = [0x8a6a3a, 0x7a5a30, 0x9a7a44, 0x5a6a34][k % 4];
    for (const s of [-1, 1]) {
      const b = ya + s * 0.16, ex = x + Math.cos(b) * L, ez = z + Math.sin(b) * L;
      strip(mb, [[x, y + 0.003, z], [(x + ex) / 2, y + 0.006, (z + ez) / 2], [ex, y + 0.003, ez]], [0.0022, 0.002, 0.001], [0, 1, 0], 'c_ks_leaf', [c, mixHex(c, 0xc8a868, 0.2)]);
    }
  }
}
/** thin irregular chips (plaster, bark): small slabs with a top, an underside and broken edges */
export function chips(mb: MB, cx: number, y: number, cz: number, R: number, n: number, size: number, tex: string, seed: number, col = 0xffffff) {
  for (let k = 0; k < n; k++) {
    const a = hashf(k, 1, seed) * Math.PI * 2, r = Math.sqrt(hashf(k, 2, seed)) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const s = size * (0.5 + hashf(k, 3, seed)), m = 5 + (k % 3), th = s * 0.18;
    const pts: [number, number][] = [];
    for (let i = 0; i < m; i++) { const b = (i / m) * Math.PI * 2, rr = s * (0.6 + hashf(i, k, seed) * 0.5); pts.push([Math.cos(b) * rr, Math.sin(b) * rr]); }
    mb.push(); mb.translate(x, y, z); mb.rotateY(hashf(k, 4, seed) * 6.28); mb.rotateX((hashf(k, 5, seed) - 0.5) * 0.4);
    const c = mixHex(col, 0x000000, hashf(k, 6, seed) * 0.15);
    for (let i = 0; i < m; i++) {
      const p = pts[i], q = pts[(i + 1) % m];
      mb.triRaw([[0, th, 0], [q[0], th, q[1]], [p[0], th, p[1]]], [[0.5, 0.5], [0.5 + q[0] / s, 0.5 + q[1] / s], [0.5 + p[0] / s, 0.5 + p[1] / s]], tex, c, -1);
      mb.quadRaw([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], th, q[1]], [p[0], th, p[1]]], [[0, 0], [1, 0], [1, 0.2], [0, 0.2]], tex, mixHex(c, 0x000000, 0.25), -1);
    }
    mb.pop();
  }
}

// ---------------------------------------------------------------- tubes and coils
/** a round tube through pts (a smooth curve when there are more than two), at the builder's transform */
export function tube(mb: MB, pts: V3[], r: number, tex: string, o: { color?: number; segs?: number; rs?: number; emissive?: number; closed?: boolean } = {}) {
  const v = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = v.length > 2 ? new THREE.CatmullRomCurve3(v, !!o.closed, 'centripetal') : new THREE.LineCurve3(v[0], v[1]);
  const g = new THREE.TubeGeometry(curve, o.segs ?? (v.length > 2 ? v.length * 4 : 1), r, o.rs ?? 6, !!o.closed);
  mb.geom(g, tex, { color: o.color, emissive: o.emissive, uv: 'box' });
  g.dispose();
}
/** a tapered limb through pts (a smooth curve), radius varying along it through radii (spread evenly from end to
 *  end), with rounded ends: one continuous welded surface, no joints, no flat caps. bulge(t, a) can push the
 *  radius about (knuckles, tendons, folds); a is the angle round the tube */
export function ttube(mb: MB, pts: V3[], radii: number[], tex: string, o: { color?: number; emissive?: number; segs?: number; rs?: number; bulge?: (t: number, a: number) => number; flat?: number } = {}) {
  const v = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = v.length > 2 ? new THREE.CatmullRomCurve3(v, false, 'centripetal') : new THREE.LineCurve3(v[0], v[1]);
  const N = o.segs ?? Math.max(8, pts.length * 6), RS = o.rs ?? 10, CAP = 4;
  const fr = curve.computeFrenetFrames(N, false);
  const rad = (t: number) => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)), u = f - i; return radii.length === 1 ? radii[0] : radii[i] + (radii[i + 1] - radii[i]) * (u * u * (3 - 2 * u)); };
  const pos: number[] = [], rings: number[][] = [];
  const ring = (c: THREE.Vector3, n: THREE.Vector3, b: THREE.Vector3, r: number, t: number) => {
    const idx: number[] = [];
    for (let j = 0; j < RS; j++) {
      const a = (j / RS) * Math.PI * 2, k = r * (1 + (o.bulge ? o.bulge(t, a) : 0)), ca = Math.cos(a) * k, sa = Math.sin(a) * k * (o.flat ?? 1);
      idx.push(pos.length / 3); pos.push(c.x + n.x * ca + b.x * sa, c.y + n.y * ca + b.y * sa, c.z + n.z * ca + b.z * sa);
    }
    rings.push(idx);
  };
  const T0 = fr.tangents[0], T1 = fr.tangents[N], P0 = curve.getPointAt(0), P1 = curve.getPointAt(1), r0 = rad(0), r1 = rad(1);
  const tip = (p: THREE.Vector3, tg: THREE.Vector3, r: number, sg: number) => { const i = pos.length / 3; pos.push(p.x + tg.x * r * sg, p.y + tg.y * r * sg, p.z + tg.z * r * sg); return i; };
  const startTip = tip(P0, T0, r0, -1);
  for (let k = CAP - 1; k >= 1; k--) { const a = (k / CAP) * Math.PI / 2, c = P0.clone().addScaledVector(T0, -Math.sin(a) * r0); ring(c, fr.normals[0], fr.binormals[0], r0 * Math.cos(a), 0); }
  for (let i = 0; i <= N; i++) { const t = i / N; ring(curve.getPointAt(t), fr.normals[i], fr.binormals[i], rad(t), t); }
  for (let k = 1; k < CAP; k++) { const a = (k / CAP) * Math.PI / 2, c = P1.clone().addScaledVector(T1, Math.sin(a) * r1); ring(c, fr.normals[N], fr.binormals[N], r1 * Math.cos(a), 1); }
  const endTip = tip(P1, T1, r1, 1);
  const ix: number[] = [];
  for (let j = 0; j < RS; j++) ix.push(startTip, rings[0][(j + 1) % RS], rings[0][j]);
  for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < RS; j++) {
    const a = rings[r][j], b = rings[r][(j + 1) % RS], c = rings[r + 1][j], d = rings[r + 1][(j + 1) % RS];
    ix.push(a, b, c, b, d, c);
  }
  const L = rings[rings.length - 1];
  for (let j = 0; j < RS; j++) ix.push(endTip, L[j], L[(j + 1) % RS]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  mb.geom(g, tex, { color: o.color, emissive: o.emissive, uv: 'box' });
  g.dispose();
}
/** a coil spring from a to b along y (at the builder's transform): radius R, wire r, turns n */
export function coil(mb: MB, x: number, y0: number, z: number, h: number, R: number, r: number, n: number, tex: string, color?: number) {
  const pts: V3[] = [];
  const N = Math.round(n * 10);
  for (let i = 0; i <= N; i++) { const a = (i / N) * n * Math.PI * 2; pts.push([x + Math.cos(a) * R, y0 + (i / N) * h, z + Math.sin(a) * R]); }
  tube(mb, pts, r, tex, { color, segs: N, rs: 4 });
}
/** a solid of revolution round y from (radius, y) points, at (x, 0, z) of the builder's transform */
export function lathe(mb: MB, x: number, y: number, z: number, prof: [number, number][], segs: number, tex: string, o: { color?: number; emissive?: number } = {}) {
  const g = new THREE.LatheGeometry(prof.map(([r, yy]) => new THREE.Vector2(Math.max(0.0001, r), yy)), segs);
  g.translate(x, y, z);
  mb.geom(g, tex, { color: o.color, emissive: o.emissive, uv: 'box' });
  g.dispose();
}
/** a sculpted blob: a sphere of radius r pushed about by fn (unit-sphere point in, displaced point out) */
export function sculpt(mb: MB, w: number, h: number, fn: (p: THREE.Vector3) => void, tex: string, o: { color?: number; emissive?: number } = {}) {
  const g0 = new THREE.SphereGeometry(1, w, h);
  g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
  // welded first so the seam and the poles shade smooth after the sculpting
  const g = mergeVertices(g0, 1e-5); g0.dispose();
  const P = g.getAttribute('position') as THREE.BufferAttribute, q = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); fn(q); P.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals();
  mb.geom(g, tex, { color: o.color, emissive: o.emissive, uv: 'box' });
  g.dispose();
}
/** a limb from a to b turned from a profile of (radius, t) points, t 0 at a .. 1 at b */
export function limb(mb: MB, a: V3, b: V3, prof: [number, number][], segs: number, tex: string, o: { color?: number; emissive?: number } = {}) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  if (L < 1e-5) return;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  mb.push(); mb.translate(a[0], a[1], a[2]); mb.matrix(new THREE.Matrix4().makeRotationFromQuaternion(q));
  lathe(mb, 0, 0, 0, prof.map(([r, t]) => [r, t * L] as [number, number]), segs, tex, o);
  mb.pop();
}
/** push a frame at p whose +y is the direction n (for setting plates and scales on a curved surface) */
export function pushNormal(mb: MB, p: V3, n: V3, spin = 0) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], n[1], n[2]).normalize());
  mb.push(); mb.translate(p[0], p[1], p[2]); mb.matrix(new THREE.Matrix4().makeRotationFromQuaternion(q)); if (spin) mb.rotateY(spin);
}

/** a soft-cornered block centred at (x, y, z), w x h x d: a superellipsoid (e 0.15 near square .. 1 an ellipsoid),
 *  optionally narrowing toward its top (taper 0..1) */
export function rbox(mb: MB, x: number, y: number, z: number, w: number, h: number, d: number, tex: string, o: { color?: number; emissive?: number; e?: number; taper?: number; seg?: number } = {}) {
  const e = o.e ?? 0.3, tp = o.taper ?? 0, f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
  sculpt(mb, o.seg ?? 12, Math.max(6, Math.round((o.seg ?? 12) * 0.75)), (p) => {
    const k = 1 - tp * (p.y * 0.5 + 0.5);
    p.set(x + f(p.x) * w * 0.5 * k, y + f(p.y) * h * 0.5, z + f(p.z) * d * 0.5 * k);
  }, tex, o);
}
/** a flat tapering strap along a curve c(t), t 0..1 (a tongue, a sash, a fin): width w(t) across `side`, thickness
 *  th(t), an oval section, rounded ends */
export function ribbon(mb: MB, c: (t: number) => V3, w: (t: number) => number, th: (t: number) => number, tex: string, o: { color?: number; emissive?: number; side?: V3; segs?: number; round?: number } = {}) {
  const sd = new THREE.Vector3(...((o.side ?? [1, 0, 0]) as [number, number, number])).normalize();
  const T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3();
  sculpt(mb, 8, o.segs ?? 16, (p) => {
    const t = (p.y + 1) / 2, k = Math.sqrt(Math.max(0, 1 - p.y * p.y));
    const a = c(Math.max(0, t - 0.01)), b = c(Math.min(1, t + 0.01));
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    S.copy(sd).addScaledVector(T, -sd.dot(T)).normalize();
    N.crossVectors(S, T);
    const u = k > 1e-4 ? p.x / k : 0, v = k > 1e-4 ? p.z / k : 0, r = Math.min(1, k * (o.round ?? 3));
    const q = c(t), W = w(t) * r, H = th(t) * r;
    p.set(q[0] + S.x * u * W + N.x * v * H, q[1] + S.y * u * W + N.y * v * H, q[2] + S.z * u * W + N.z * v * H);
  }, tex, o);
}
/** an eyeball of radius r at the origin looking down +z: a veined white, a domed iris, a pupil (round, a slit or
 *  a goat's bar), a wet glint */
export function eyeball(mb: MB, r: number, iris: number, o: { pupil?: 'round' | 'slit' | 'bar'; ir?: number; glint?: boolean; white?: number } = {}) {
  mb.sphere(0, 0, 0, r, 14, 10, 'c_yk_scl', { color: o.white ?? 0xffffff });
  const ri = r * (o.ir ?? 0.56), z0 = Math.sqrt(r * r - ri * ri);
  mb.push(); mb.rotateX(Math.PI / 2);
  lathe(mb, 0, 0, 0, [[ri * 1.04, z0 - 0.0006], [ri, z0 + 0.0004], [ri * 0.7, r * 0.985], [ri * 0.3, r * 1.012], [0, r * 1.02]], 14, 'c_yk_scl', { color: iris });
  lathe(mb, 0, 0, 0, [[ri * 0.86, z0 + r * 0.06], [ri * 0.6, r * 0.99], [0, r * 1.016]], 14, 'c_yk_scl', { color: mixHex(iris, 0xffffff, 0.25) });
  mb.pop();
  const pr = ri * 0.46;
  mb.push(); mb.translate(0, 0, r * 1.0);
  if (o.pupil === 'slit') mb.scale(0.28, 1.05, 1); else if (o.pupil === 'bar') mb.scale(1.25, 0.32, 1);
  mb.scale(1, 1, 0.25); mb.sphere(0, 0, 0, pr, 10, 6, 'c_yk_flesh', { color: 0x0a0606 });
  mb.pop();
  if (o.glint !== false) mb.sphere(-r * 0.3, r * 0.34, r * 0.93, r * 0.09, 5, 4, 'c_yk_scl', { color: 0xffffff, emissive: 0.7 });
}
/** an eyelid round an eyeball of radius r: a cap of skin over the front half with a thick rim and lashes on its
 *  leading edge. Hinged on x: rotation.x 0 is shut, about -1.85 open; a lower lid is the same set at about +2 */
export function eyelid(mb: MB, r: number, tex: string, color: number, o: { lash?: number; rim?: number; lashCol?: number; lashLen?: number } = {}) {
  const R = r * 1.1, prof: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push([Math.sin(a) * R, Math.cos(a) * R]); }
  mb.push(); mb.rotateX(Math.PI / 2);
  lathe(mb, 0, 0, 0, prof, 16, tex, { color });
  mb.pop();
  // the rim: a soft roll of skin round the edge, a little pinker
  const rim: V3[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; rim.push([Math.cos(a) * R, Math.sin(a) * R, 0]); }
  tube(mb, rim, r * (o.rim ?? 0.13), tex, { color: mixHex(color, 0xc85a5a, 0.18), segs: 24, rs: 5, closed: true });
  // lashes on the half of the rim that sweeps across the eye
  const n = o.lash ?? 0;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 1.15 + (i / Math.max(1, n - 1)) * Math.PI * 0.7, cx = Math.cos(a) * R, cy = Math.sin(a) * R, L = r * (o.lashLen ?? 0.45) * (0.8 + hashf(i, 3, 38081) * 0.4);
    tube(mb, [[cx, cy, 0], [cx * 1.12, cy * 1.12, L * 0.6], [cx * 1.2, cy * 1.25, L]], r * 0.025, 'c_yk_scl', { color: o.lashCol ?? 0x14100e, rs: 3, segs: 3 });
  }
}
/** a geta: a planed paulownia board with soft corners and a worn dished footprint, two teeth under it, a velvet
 *  hanao from its front knot to the two heel holes. Scale s; stands on (x, y, z), toe toward +z */
export function geta(mb: MB, x: number, y: number, z: number, s = 1, o: { wood?: number; hanao?: number; worn?: number } = {}) {
  const wd = o.wood ?? 0xe0cca8, hn = o.hanao ?? 0xb02018;
  mb.push(); mb.translate(x, y, z); mb.scale(s, s, s);
  rbox(mb, 0, 0.062, 0, 0.1, 0.022, 0.21, 'jp_wood_old', { color: wd, e: 0.2 });
  rbox(mb, 0, 0.0735, 0.012, 0.068, 0.003, 0.15, 'jp_wood_old', { color: mixHex(wd, 0x5a3a20, 0.35 + (o.worn ?? 0) * 0.3), e: 0.5 });
  for (const zz of [-0.062, 0.062]) rbox(mb, 0, 0.027, zz, 0.096, 0.054, 0.026, 'jp_wood_old', { color: mixHex(wd, 0x6a4a2a, 0.25), e: 0.18, taper: -0.12 });
  const hp: V3[][] = [[[0, 0.071, 0.07], [0, 0.088, 0.066], [-0.03, 0.098, 0.02], [-0.046, 0.088, -0.022], [-0.047, 0.072, -0.03]], [[0, 0.088, 0.066], [0.03, 0.098, 0.02], [0.046, 0.088, -0.022], [0.047, 0.072, -0.03]]];
  for (const pts of hp) tube(mb, pts, 0.0072, 'c_yk_cotton', { color: hn, rs: 6, segs: 14 });
  mb.sphere(0, 0.087, 0.066, 0.011, 7, 5, 'c_yk_cotton', { color: mixHex(hn, 0x000000, 0.15) });
  for (const xx of [-0.047, 0.047]) mb.sphere(xx, 0.073, -0.03, 0.007, 5, 4, 'c_yk_cotton', { color: mixHex(hn, 0x000000, 0.3) });
  mb.pop();
}
/** a row of human teeth along the curve P(t), t 0..1: crowded, uneven, yellowed, the middle ones longest, set in a
 *  strip of gum. Upper teeth hang down from the curve, lower ones stand up from it */
export function teethRow(mb: MB, P: (t: number) => V3, n: number, upper: boolean, size: number, seed: number, o: { gum?: number; gap?: number[] } = {}) {
  const sg = upper ? -1 : 1;
  for (let i = 0; i < n; i++) {
    if (o.gap?.includes(i)) continue;
    const t = (i + 0.5) / n, p = P(t), a = P(Math.max(0, t - 0.5 / n)), b = P(Math.min(1, t + 0.5 / n));
    const w = Math.max(0.002, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.86), mid = 1 - Math.abs(t - 0.5) * 2;
    const h = size * (0.7 + mid * 0.45) * (0.85 + hashf(i, seed, 38091) * 0.3);
    rbox(mb, p[0], p[1] + sg * h * 0.5, p[2], w, h, w * 0.78, 'c_yk_bone', { color: mixHex(0xf2e8d0, 0xb09868, hashf(i, seed + 1, 38091) * 0.55), e: 0.45, taper: upper ? -0.22 : 0.22, seg: 7 });
  }
  const g: V3[] = [];
  for (let i = 0; i <= 8; i++) { const q = P(i / 8); g.push([q[0], q[1] - sg * size * 0.1, q[2]]); }
  tube(mb, g, size * 0.3, 'c_yk_flesh', { color: o.gum ?? 0xc86070, rs: 5 });
}

/**
 * Landmarks of a HumanRig's head in head-bone space (from the gg skin's own proportions), and a point on its
 * surface: the head is two chamfered segments (jaw, cranium), approximated here as a boxy superellipse per
 * height. Anything worn on the skin (a cut, a maw) is laid along this so it sits on the face, not inside it.
 */
export interface HeadL { hu: number; chin: number; mouth: number; nose: number; eye: number; brow: number; zf: number; hcz: number; hd: number; hw: number; fem: number }
export function headL(hr: object): HeadL {
  const g = hr as unknown as { gg?: { P?: Record<string, number> }; dims?: { rest: { head: number[] } } };
  const P = g.gg?.P, rh = g.dims?.rest.head;
  if (!P || !rh) return { hu: 0.26, chin: -0.052, mouth: -0.005, nose: 0.024, eye: 0.078, brow: 0.104, zf: 0.141, hcz: 0.031, hd: 0.11, hw: 0.085, fem: 0.5 };
  return { hu: P.hu, chin: P.chin - rh[1], mouth: P.mouthY - rh[1], nose: P.noseY - rh[1], eye: P.eyeY - rh[1], brow: P.browY - rh[1], zf: P.zf - rh[2], hcz: P.hcz - rh[2], hd: P.hd, hw: P.hw, fem: P.fem };
}
export function headPt(L: HeadL, y: number, a: number, out = 0): V3 {
  const hu = L.hu, jt = L.nose + 0.02 * hu;
  let cz: number, ax: number, az: number;
  if (y < jt) {
    const t = Math.max(0, Math.min(1, (y - L.chin) / (jt - L.chin)));
    cz = L.zf - (0.17 + 0.16 * t) * hu; az = (0.15 + 0.18 * t) * hu; ax = 0.165 * hu + (L.hw * (0.95 - 0.03 * L.fem) - 0.165 * hu) * t;
  } else {
    const t = Math.max(0, Math.min(1, (y - L.nose) / (L.hu * 0.85)));
    cz = L.hcz - 0.036 * hu * t; az = L.hd - 0.024 * hu * t; ax = L.hw * (1 - 0.1 * t);
  }
  const n = 3.5, sa = Math.sin(a), ca = Math.cos(a);
  const px = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n), pz = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n);
  return [px * (ax + out), y, cz + pz * (az + out)];
}
