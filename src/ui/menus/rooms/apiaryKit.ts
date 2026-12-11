// THE APIARY'S KIT (round 36): the pieces the apiary room (./apiary.ts) is built from, in the lab's own faceted kit
// (scene/facet.ts on scene/pixtex.ts) plus a few hand-pixelled canvases of its own:
//   the hive      a box hive on a platform scale: a steel stand, a worn bottom board with its landing board, the brood
//                 box in Institute green and the honey super in machine yellow (a second super with the Honey Super
//                 node), hand holds, a galvanised roof over an inner cover, an entrance feeder (a jar of syrup upside
//                 down on a wooden boot) whose level is the colony's food, the scale's brass dial (the honey in it)
//   a frame       a wooden frame of drawn comb: every cell pixelled (wax walls, open honey that glints, cream caps,
//                 pollen), repainted as it fills and as the knife takes the caps off
//   the swarm     bumble bees: a banded body (gold collar, black, a gold band, a white tail) under a ragged fuzz
//                 shell, legs with orange pollen baskets, smoky veined wings that blur; instanced, steering between
//                 the hive's door, the flowers and the feeder; crawlers on the landing board and on a frame
//   the bed       a galvanised trough of flowers under grow lamps: lavender, clover, foxgloves, poppies, sunflowers
// hiveModel(mats) is the closed hive alone: the lattice's exhibit for the Apiary node (../lab/hubModels.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FMats } from '../scene/pixtex';
import { FacetBuilder, at, cbox, prism, lathe, tube, bolt, C } from '../monitor/props';

export type V3 = [number, number, number];
const L = Math.PI / 2;
const rnd = (s: number) => { const h = Math.sin(s * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); };

// ================================================================== the hive's measurements (hive-local, facing +Z)
export const HV = {
  stand: 0.42, board: 0.045, boxW: 0.5, boxD: 0.52, brood: 0.29, sup: 0.18, cover: 0.025, roof: 0.075,
  /** the super's top (where the frames' top bars sit) for one super */
  get supTop() { return this.stand + this.board + this.brood + this.sup; },
};
/** the frames in the super, front to back: their centre z (warm way: comb faces the front) */
export const FRAME_Z = Array.from({ length: 8 }, (_, i) => 0.19 - i * 0.054);
export const FRAME = { w: 0.47, h: 0.16, cw: 0.43, ch: 0.135 };

// ================================================================== canvases
function canvas(w: number, h: number) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return { cv, ctx, tex };
}
const hex = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

// ---------------------------------------------------------------- the comb
export interface Comb { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; R: number; C: number; honey: Uint8Array; cap: Uint8Array; pollen: Uint8Array; seed: number }
const CW = 7, RH = 6, PW = 154, PH = 50;
export function makeComb(seed: number): Comb {
  const { ctx, tex } = canvas(PW, PH);
  const R = Math.floor(PH / RH), Cn = Math.floor(PW / CW);
  return { tex, ctx, R, C: Cn, honey: new Uint8Array(R * Cn), cap: new Uint8Array(R * Cn), pollen: new Uint8Array(R * Cn), seed };
}
/** lay the honey in from the top (fill of the cells), the caps over the top part of it (caps <= fill) */
export function fillComb(c: Comb, fill: number, caps: number) {
  const n = c.R * c.C, rank: [number, number][] = [];
  for (let r = 0; r < c.R; r++) for (let k = 0; k < c.C; k++) {
    const i = r * c.C + k, edge = Math.min(k, c.C - 1 - k) < 2 ? 0.9 : 0;
    rank.push([i, r / c.R + edge * 0.25 + rnd(c.seed * 13 + i) * 0.22]);
  }
  rank.sort((a, b) => a[1] - b[1]);
  c.honey.fill(0); c.cap.fill(0); c.pollen.fill(0);
  const nh = Math.round(n * fill), nc = Math.round(n * Math.min(caps, fill));
  rank.forEach(([i], j) => { if (j < nh) c.honey[i] = 1; if (j < nc) c.cap[i] = 1; if (j >= nh && rnd(c.seed * 7 + i) < 0.16) c.pollen[i] = 1 + Math.floor(rnd(i * 3 + c.seed) * 4); });
  paintComb(c);
}
const POLLEN = [0xe8a020, 0xf0d040, 0xc85a20, 0x9ac040];
export function paintComb(c: Comb) {
  const img = c.ctx.createImageData(PW, PH), D = img.data;
  const set = (x: number, y: number, col: number) => { const o = (y * PW + x) * 4, [r, g, b] = hex(col); D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255; };
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const r = Math.min(c.R - 1, Math.floor(y / RH)), off = (r % 2) * (CW / 2);
    const kx = Math.floor((x - off) / CW), k = Math.max(0, Math.min(c.C - 1, kx));
    const lx = x - off - kx * CW, ly = y - r * RH;
    const i = r * c.C + k;
    const wall = lx < 1 || ly < 1 || (ly === 1 && (lx < 2 || lx > CW - 2)) || (ly === RH - 1 && (lx < 2 || lx > CW - 2)) || kx < 0 || kx >= c.C;
    const n = rnd(x * 7.3 + y * 13.1 + c.seed);
    let col: number;
    if (wall) col = lx < 1 && ly > 2 ? 0xc8a050 : n < 0.15 ? 0xe2c47a : 0xf2dc96;
    else if (c.cap[i]) col = lx === 3 && ly === 2 ? 0xfffbea : ly >= RH - 2 || lx >= CW - 2 ? 0xd8c088 : n < 0.25 ? 0xe8d6a2 : 0xf4e6ba;
    else if (c.honey[i]) col = lx === 2 && ly === 2 ? 0xfff0b0 : lx === 3 && ly === 2 ? 0xffd070 : ly >= RH - 2 ? 0xa85a08 : lx >= CW - 2 ? 0xc06a0a : n < 0.3 ? 0xd88214 : 0xe8961c;
    else if (c.pollen[i]) col = n < 0.5 ? POLLEN[c.pollen[i] - 1] : 0x8a5a20;
    else col = lx <= 2 && ly <= 2 ? 0x9a6a30 : n < 0.3 ? 0x5a3812 : 0x6e4618;
    set(x, y, col);
  }
  c.ctx.putImageData(img, 0, 0);
  c.tex.needsUpdate = true;
}
/** the knife over the comb at (u, v) (0..1 across, 0 at the top): caps within r (in cells) come off; how many */
export function uncapAt(c: Comb, u: number, v: number, r = 1.4): number {
  const cx = u * c.C, cy = v * c.R;
  let n = 0;
  for (let rr = Math.max(0, Math.floor(cy - r)); rr <= Math.min(c.R - 1, Math.ceil(cy + r)); rr++) for (let k = Math.max(0, Math.floor(cx - r * 1.6)); k <= Math.min(c.C - 1, Math.ceil(cx + r * 1.6)); k++) {
    const i = rr * c.C + k;
    if (c.cap[i] && Math.abs(rr + 0.5 - cy) < r && Math.abs(k + 0.5 - cx) < r * 1.6) { c.cap[i] = 0; n++; }
  }
  if (n) paintComb(c);
  return n;
}
/** the knife's blade across the comb: every cap in the band (u0..u1 across, v +- rv down) comes off; how many */
export function uncapBand(c: Comb, u0: number, u1: number, v: number, rv = 0.09): number {
  let n = 0;
  const k0 = Math.max(0, Math.floor(u0 * c.C)), k1 = Math.min(c.C - 1, Math.floor(u1 * c.C));
  const r0 = Math.max(0, Math.floor((v - rv) * c.R)), r1 = Math.min(c.R - 1, Math.floor((v + rv) * c.R));
  for (let r = r0; r <= r1; r++) for (let k = k0; k <= k1; k++) { const i = r * c.C + k; if (c.cap[i]) { c.cap[i] = 0; n++; } }
  if (n) paintComb(c);
  return n;
}
export const capsLeft = (c: Comb) => { let n = 0; for (let i = 0; i < c.cap.length; i++) n += c.cap[i]; return n; };

// ---------------------------------------------------------------- honey, wax, fuzz, wings
let mats2: { honey: THREE.MeshStandardMaterial; syrup: THREE.MeshStandardMaterial; jelly: THREE.MeshStandardMaterial; wax: THREE.MeshStandardMaterial; furCore: THREE.MeshStandardMaterial; fur: THREE.MeshStandardMaterial; wing: THREE.MeshStandardMaterial; petal: THREE.MeshStandardMaterial } | null = null;
export function hiveMats() {
  if (mats2) return mats2;
  // fuzz: ragged noise, alpha-tested on the shell, opaque and mottled on the core
  const fz = canvas(32, 32), fc = canvas(32, 32);
  const fd = fz.ctx.createImageData(32, 32), cd = fc.ctx.createImageData(32, 32);
  for (let i = 0; i < 32 * 32; i++) {
    const x = i % 32, y = Math.floor(i / 32), n = rnd(x * 3.1 + y * 17.3), m = rnd(x * 11.7 + y * 5.9 + 3);
    const v = 170 + Math.floor(n * 70);
    fd.data.set([v, v, v, (n > 0.42 && (y % 3 !== 0 || m > 0.6)) ? 255 : 0], i * 4);
    const w = 150 + Math.floor(m * 105);
    cd.data.set([w, w, w, 255], i * 4);
  }
  fz.ctx.putImageData(fd, 0, 0); fz.tex.needsUpdate = true; fz.tex.wrapS = fz.tex.wrapT = THREE.RepeatWrapping;
  fc.ctx.putImageData(cd, 0, 0); fc.tex.needsUpdate = true; fc.tex.wrapS = fc.tex.wrapT = THREE.RepeatWrapping;
  // a wing: smoky membrane with dark veins and a stigma spot
  const wg = canvas(24, 12), wc = wg.ctx;
  wc.clearRect(0, 0, 24, 12);
  wc.fillStyle = 'rgba(214,226,236,0.55)';
  wc.beginPath(); wc.ellipse(12, 6, 11.5, 5.5, 0, 0, Math.PI * 2); wc.fill();
  wc.fillStyle = 'rgba(40,34,30,0.9)';
  for (const [x0, y0, x1, y1] of [[0, 6, 23, 5], [3, 6, 16, 1], [3, 6, 18, 10], [9, 5, 12, 9], [14, 3, 15, 8]]) { const n = 24; for (let k = 0; k <= n; k++) wc.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1); }
  wc.fillRect(15, 3, 2, 2);
  wg.tex.needsUpdate = true;
  mats2 = {
    honey: new THREE.MeshStandardMaterial({ color: 0xe8961c, roughness: 0.18, metalness: 0.05, emissive: 0x6a2a00, emissiveIntensity: 0.55, transparent: true, opacity: 0.92 }),
    syrup: new THREE.MeshStandardMaterial({ color: 0xf2d68a, roughness: 0.15, metalness: 0.0, emissive: 0x5a4210, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }),
    jelly: new THREE.MeshStandardMaterial({ color: 0xf6efd8, roughness: 0.3, metalness: 0, emissive: 0x3a3428, emissiveIntensity: 0.3 }),
    wax: new THREE.MeshStandardMaterial({ color: 0xf0d890, roughness: 0.55, metalness: 0 }),
    furCore: new THREE.MeshStandardMaterial({ map: fc.tex, vertexColors: true, roughness: 0.9, metalness: 0 }),
    fur: new THREE.MeshStandardMaterial({ map: fz.tex, vertexColors: true, roughness: 1, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide }),
    wing: new THREE.MeshStandardMaterial({ map: wg.tex, transparent: true, roughness: 0.15, metalness: 0.35, side: THREE.DoubleSide, depthWrite: false, emissive: 0x20262c, emissiveIntensity: 0.4 }),
    petal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, flatShading: true, side: THREE.DoubleSide }),
  };
  return mats2;
}

// ================================================================== a frame of comb
export interface FrameObj { g: THREE.Group; comb: Comb; queens: THREE.Group }
export function buildFrame(mats: FMats, seed: number): FrameObj {
  const g = new THREE.Group();
  const b = new FacetBuilder();
  const { w, h, cw, ch } = FRAME;
  // the top bar with its lugs, the side bars, the bottom bar: pale pine, propolis-stained where hands go
  b.add('wood', cbox(w, 0.02, 0.026, 0.003), 0xd8b888, at(0, h / 2 - 0.01, 0), { grain: 'x' });
  for (const s of [-1, 1]) b.add('wood', cbox(0.012, h - 0.02, 0.024, 0.002), 0xc8a878, at(s * (cw / 2 + 0.006), -0.01, 0));
  b.add('wood', cbox(cw + 0.024, 0.01, 0.02, 0.002), 0xc8a878, at(0, -h / 2 + 0.005, 0), { grain: 'x' });
  for (const s of [-1, 1]) b.add('wood', cbox(0.03, 0.022, 0.028, 0.003), 0x9a7448, at(s * (w / 2 - 0.016), h / 2 - 0.009, 0));
  for (const s of [-1, 1]) for (const y of [0.03, -0.03]) b.add('chrome', bolt(0.002, 0.002), 0xc8ccd0, at(s * (cw / 2 + 0.006), y, 0.012, L));
  g.add(b.build(mats));
  const comb = makeComb(seed);
  const m = new THREE.MeshStandardMaterial({ map: comb.tex, roughness: 0.42, metalness: 0.04, emissive: 0xffffff, emissiveMap: comb.tex, emissiveIntensity: 0.12 });
  const side = hiveMats().wax;
  const box = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.024), [side, side, side, side, m, m]);
  box.position.y = -0.006; box.castShadow = true; box.receiveShadow = true;
  g.add(box);
  // queen cells: wax peanuts hanging off the bottom bar (shown when the colony has drawn them)
  const queens = new THREE.Group();
  const qg = new THREE.LatheGeometry([[0, -0.024], [0.006, -0.02], [0.0085, -0.01], [0.008, 0], [0.006, 0.006], [0.004, 0.008]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Mesh(qg, new THREE.MeshStandardMaterial({ color: 0xd8b878, roughness: 0.6, flatShading: true }));
    q.position.set(-0.12 + i * 0.11, -h / 2 - 0.006, 0.004);
    const dab = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 4), hiveMats().jelly);
    dab.position.y = -0.021; q.add(dab);
    q.castShadow = true;
    queens.add(q);
  }
  g.add(queens);
  return { g, comb, queens };
}

// ================================================================== the hive
export interface HiveObj {
  g: THREE.Group; lid: THREE.Group; body: THREE.Group; super2: THREE.Group;
  /** the feeder's syrup (scale y = food), the scale's needle, the colony gauge's two needles (health, mood) */
  syrup: THREE.Object3D; needle: THREE.Object3D; health: THREE.Object3D; mood: THREE.Object3D;
  /** hive-local points: the door, the feeder's mouth, the lid's rest */
  door: THREE.Vector3; feeder: THREE.Vector3;
}
export function buildHive(mats: FMats, exhibit = false): HiveObj {
  const g = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(), super2 = new THREE.Group();
  const b = new FacetBuilder();
  const { stand: S, board: B, boxW: W, boxD: D, brood: BR, sup: SU } = HV;
  // ---- the platform scale and the stand: a chequer-plate platform, a steel stand in Institute green, cross braces
  b.add('metal', cbox(0.74, 0.06, 0.72, 0.008), 0x5a6062, at(0, 0.03, 0.02));
  b.add('rubber', cbox(0.76, 0.012, 0.74, 0.004), 0x2a2a2a, at(0, 0.006, 0.02));
  for (let i = -3; i <= 3; i++) b.add('metal', cbox(0.66, 0.004, 0.012, 0.001), 0x7a8082, at(0, 0.062, i * 0.09 + 0.02, 0, i % 2 ? 0.7 : -0.7));
  for (const [x, z] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.24], [0.25, 0.24]]) {
    b.add('paint', cbox(0.04, S - 0.07, 0.04, 0.006), 0x4e6a48, at(x, 0.06 + (S - 0.07) / 2, z));
    b.add('rubber', cbox(0.06, 0.012, 0.06, 0.004), 0x1a1a1a, at(x, 0.066, z));
  }
  for (const z of [-0.24, 0.24]) b.add('paint', cbox(0.5, 0.035, 0.03, 0.005), 0x4e6a48, at(0, S - 0.02, z));
  for (const x of [-0.25, 0.25]) b.add('paint', cbox(0.03, 0.035, 0.5, 0.005), 0x4e6a48, at(x, S - 0.02, 0));
  for (const s of [-1, 1]) b.add('paint', cbox(0.02, 0.02, 0.62, 0.004), 0x3e5438, at(s * 0.25, 0.2, 0, s * 0.55, 0, 0));
  // the scale's dial housing on the front of the platform: a brass bezel round a cream face (the needle is its own part)
  b.add('brass', lathe([[0, 0], [0.075, 0], [0.078, 0.012], [0.07, 0.03], [0, 0.03]], 18), 0xffffff, at(0, 0.21, 0.33, L));
  b.add('enamel', prism(0.064, 0.006, 18), 0xf2ead4, at(0, 0.21, 0.357, L));
  for (let i = 0; i <= 10; i++) { const a = -2.2 + i * 0.44; b.add('rubber', cbox(0.0035, i % 5 ? 0.009 : 0.016, 0.002, 0.0005), 0x1a1612, at(Math.sin(a) * 0.052, 0.21 + Math.cos(a) * 0.052, 0.361, 0, 0, -a)); }
  b.add('paint', cbox(0.03, 0.15, 0.03, 0.004), 0x4e6a48, at(0, 0.13, 0.31));
  // ---- the bottom board and its landing board: weathered pine, a dark entrance slot, propolis at the lip
  b.add('wood', cbox(W + 0.02, B, D + 0.02, 0.004), 0xb08c5c, at(0, S + B / 2, 0), { grain: 'z' });
  b.add('wood', cbox(W - 0.04, 0.02, 0.12, 0.003), 0xa07c4c, at(0, S + 0.01, D / 2 + 0.06), { grain: 'x' });
  b.add('rubber', cbox(0.2, 0.016, 0.02, 0.002), 0x120a04, at(0, S + B + 0.008, D / 2 + 0.001));
  b.add('wood', cbox(0.15, 0.003, 0.03, 0.001), 0x6a4a22, at(0, S + 0.021, D / 2 + 0.03));
  // ---- the brood box: Institute green over pine, the paint chipped at the corners, two hand holds, frame rests
  const box = (y: number, h: number, col: number, hi: number, dk: number, into = b, open = false) => {
    const t = 0.022;
    if (open) {
      // an open box (the supers): four painted walls, bare pine inside, the frames' rests along the side walls
      for (const s of [-1, 1]) {
        into.add('paint', cbox(W, h, t, 0.004), col, at(0, y + h / 2, s * (D / 2 - t / 2)));
        into.add('paint', cbox(t, h, D - 2 * t, 0.004), col, at(s * (W / 2 - t / 2), y + h / 2, 0));
        into.add('wood', cbox(W - 2 * t, h - 0.008, 0.004, 0.001), 0xb89868, at(0, y + h / 2, s * (D / 2 - t - 0.002)), { grain: 'x' });
        into.add('wood', cbox(0.004, h - 0.008, D - 2 * t, 0.001), 0xa88858, at(s * (W / 2 - t - 0.002), y + h / 2, 0), { grain: 'z' });
        into.add('wood', cbox(0.012, 0.012, D - 2 * t, 0.002), 0x8a6a40, at(s * (W / 2 - t - 0.006), y + h - 0.02, 0));
        into.add('paint', cbox(W + 0.004, 0.006, t + 0.004, 0.002), hi, at(0, y + h - 0.003, s * (D / 2 - t / 2)));
        into.add('paint', cbox(t + 0.004, 0.006, D - 2 * t, 0.002), hi, at(s * (W / 2 - t / 2), y + h - 0.003, 0));
      }
    } else {
      into.add('paint', cbox(W, h, D, 0.006), col, at(0, y + h / 2, 0));
      into.add('paint', cbox(W + 0.004, 0.006, D + 0.004, 0.002), hi, at(0, y + h - 0.004, 0));
    }
    for (const s of [-1, 1]) {
      into.add('wood', cbox(0.11, 0.035, 0.012, 0.004), 0x6a4a28, at(0, y + h * 0.66, s * (D / 2 + 0.001)));
      into.add('wood', cbox(0.012, 0.035, 0.11, 0.004), 0x6a4a28, at(s * (W / 2 + 0.001), y + h * 0.66, 0));
    }
    // the paint chipped back to the pine at the corners, a darker band where the boxes meet
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) into.add('wood', cbox(0.016, h * 0.9, 0.016, 0.003), 0xb89a6a, at(sx * (W / 2 - 0.004), y + h / 2, sz * (D / 2 - 0.004)));
    into.add('paint', cbox(W + 0.002, 0.008, D + 0.002, 0.002), dk, at(0, y + 0.004, 0));
  };
  box(S + B, BR, 0x5e7248, 0x7a8c62, 0x3a4a2a);
  // the queen excluder's galvanised rim
  b.add('chrome', cbox(W + 0.008, 0.008, D + 0.008, 0.002), 0xb8bcbc, at(0, S + B + BR + 0.004, 0));
  // the excluder's grid (the floor of the super, seen past the frames)
  for (let i = -5; i <= 5; i++) b.add('chrome', cbox(0.004, 0.003, D - 0.05, 0.001), 0xd0d4d4, at(i * 0.04, S + B + BR + 0.0095, 0));
  box(S + B + BR + 0.008, SU, 0xdcb236, 0xf0cc58, 0xa8862a, b, !exhibit);
  g.add(b.build(mats));
  g.add(body);
  // ---- the second super (the Honey Super node): yellow again, stacked under the lid
  const b2 = new FacetBuilder();
  box(HV.supTop + 0.008, SU, 0xe2bc40, 0xf4d464, 0xae8c2c, b2, true);
  super2.add(b2.build(mats));
  super2.visible = false;
  g.add(super2);
  // ---- the lid: an inner cover with its feeder hole, a galvanised telescoping roof with a brass tag rivet
  const bl = new FacetBuilder();
  bl.add('wood', cbox(W, HV.cover, D, 0.003), 0xc8a878, at(0, HV.cover / 2, 0), { grain: 'x' });
  bl.add('metal', cbox(W + 0.06, HV.roof, D + 0.06, 0.008), 0xb8c0c0, at(0, HV.cover + HV.roof / 2 - 0.02, 0));
  bl.add('chrome', cbox(W + 0.064, 0.012, D + 0.064, 0.003), 0xd8dcdc, at(0, HV.cover + HV.roof - 0.026, 0));
  for (let i = -2; i <= 2; i++) bl.add('metal', cbox(W + 0.04, 0.004, 0.012, 0.001), 0x9aa2a2, at(0, HV.cover + HV.roof - 0.018, i * 0.1));
  bl.add('brass', cbox(0.07, 0.035, 0.004, 0.002), 0xffffff, at(0, HV.cover + 0.02, D / 2 + 0.033));
  for (const s of [-1, 1]) bl.add('chrome', bolt(0.004, 0.003), 0xc8ccd0, at(s * 0.028, HV.cover + 0.02, D / 2 + 0.036, L));
  lid.add(bl.build(mats));
  lid.position.y = HV.supTop + 0.008;
  g.add(lid);
  // ---- the entrance feeder: a wooden boot in the door, a mason jar of syrup upside down on it
  const fb = new FacetBuilder();
  const FX = -0.15, FZ = D / 2 + 0.07;
  fb.add('wood', cbox(0.1, 0.04, 0.12, 0.004), 0x9a7448, at(FX, S + 0.02 + 0.02, FZ - 0.02));
  fb.add('metal', lathe([[0, 0], [0.042, 0], [0.044, 0.018], [0, 0.018]], 14), 0xb8bcbc, at(FX, S + 0.06, FZ - 0.02));
  fb.add('glass', lathe([[0.041, 0], [0.043, 0.01], [0.044, 0.12], [0.035, 0.14], [0.02, 0.15], [0, 0.152]], 14), 0xdfeff2, at(FX, S + 0.078, FZ - 0.02));
  g.add(fb.build(mats));
  const syrup = new THREE.Group();
  const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.12, 14), hiveMats().syrup);
  sm.position.y = 0.06; syrup.add(sm);
  syrup.position.set(FX, S + 0.08, FZ - 0.02);
  g.add(syrup);
  // ---- the needles: the scale (honey), the colony gauge on its post (health green, mood amber)
  const needle = new THREE.Group();
  const nb = new FacetBuilder();
  nb.add('paint', cbox(0.004, 0.05, 0.003, 0.001), 0xa8261c, at(0, 0.022, 0));
  nb.add('brass', prism(0.006, 0.006, 8), 0xffffff, at(0, 0, 0, L));
  needle.add(nb.build(mats, { cast: false }));
  needle.position.set(0, 0.21, 0.364);
  g.add(needle);
  const gauge = new FacetBuilder();
  const GX = 0.36, GY = S + 0.34, GZ = 0.2;
  gauge.add('paint', cbox(0.026, 0.34, 0.026, 0.004), 0x4e6a48, at(GX, S + 0.17, GZ));
  gauge.add('brass', lathe([[0, 0], [0.06, 0], [0.062, 0.01], [0.055, 0.024], [0, 0.024]], 16), 0xffffff, at(GX, GY, GZ + 0.014, L));
  gauge.add('enamel', prism(0.051, 0.004, 16), 0xf0e8d2, at(GX, GY, GZ + 0.036, L));
  // two arcs on the face: green (health) on the left, amber (mood) on the right, red at their low ends
  for (let i = 0; i < 9; i++) {
    const a = -2.0 + i * 0.25;
    gauge.add('paint', cbox(0.008, 0.006, 0.002, 0.001), i < 2 ? 0xc0301e : 0x4a9a3a, at(GX + Math.sin(a) * 0.04, GY + Math.cos(a) * 0.04, GZ + 0.039, 0, 0, -a));
    const a2 = 2.0 - i * 0.25;
    gauge.add('paint', cbox(0.008, 0.006, 0.002, 0.001), i < 2 ? 0xc0301e : 0xe0a020, at(GX + Math.sin(a2) * 0.04, GY + Math.cos(a2) * 0.04, GZ + 0.039, 0, 0, -a2));
  }
  g.add(gauge.build(mats));
  const mkNeedle = (col: number) => {
    const n = new THREE.Group(), q = new FacetBuilder();
    q.add('paint', cbox(0.0035, 0.038, 0.002, 0.001), col, at(0, 0.017, 0));
    q.add('brass', prism(0.005, 0.005, 8), 0xffffff, at(0, 0, 0, L));
    n.add(q.build(mats, { cast: false }));
    n.position.set(GX, GY, GZ + 0.042);
    g.add(n);
    return n;
  };
  const health = mkNeedle(0x2a6a2a), mood = mkNeedle(0x8a5a10);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !exhibit) { m.castShadow = true; m.receiveShadow = true; } });
  return { g, lid, body, super2, syrup, needle, health, mood, door: new THREE.Vector3(0.04, S + B + 0.02, D / 2 + 0.04), feeder: new THREE.Vector3(FX, S + 0.24, FZ - 0.02) };
}
/** the closed hive alone (the lattice's exhibit for the Apiary node, and its preview) */
export function hiveModel(mats: FMats): THREE.Object3D {
  const h = buildHive(mats, true);
  const s = new THREE.Group(); s.add(h.g); s.scale.setScalar(1.3);
  return s;
}

// ================================================================== the bees
const BEE_S = 1.7;
function beeGeos(): { core: THREE.BufferGeometry; fuzz: THREE.BufferGeometry; wing: THREE.BufferGeometry } {
  // Bombus banding by position along the body (scale-free, so the fuzz shell matches the core under it):
  // thorax: a gold collar, black behind it; abdomen: a gold band, black, a buff-white tail
  const GOLD = 0xc8901a, GOLD2 = 0xbc8616, BLACK = 0x17120e, TAIL = 0xcfc3a2;
  const colorAt = (p: THREE.Vector3, part: 'abd' | 'thx' | 'head' | 'leg' | 'eye' | 'pollen'): number => {
    if (part === 'head') return 0x1e1914;
    if (part === 'eye') return 0x080605;
    if (part === 'leg') return 0x241c16;
    if (part === 'pollen') return 0xf08a1a;
    if (part === 'thx') { const t = (p.z - 0.005) / 0.012; return t > 0.3 ? GOLD : BLACK; }
    const t = (p.z + 0.012) / 0.0205;
    return t > 0.45 ? GOLD2 : t > -0.58 ? BLACK : TAIL;
  };
  const paint = (g: THREE.BufferGeometry, part: Parameters<typeof colorAt>[1]) => {
    const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.setHex(colorAt(v, part)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    return g;
  };
  const sph = (r: [number, number, number], p: V3, segs = 10, rings = 7) => { const g = new THREE.SphereGeometry(1, segs, rings); g.scale(...r); g.translate(...p); return g; };
  const abd = (k: number) => sph([0.0125 * k, 0.0112 * k, 0.0175 * k], [0, -0.0015, -0.012]);
  const thx = (k: number) => sph([0.0108 * k, 0.0102 * k, 0.0098 * k], [0, 0.0015, 0.005]);
  const parts: THREE.BufferGeometry[] = [paint(abd(1), 'abd'), paint(thx(1), 'thx'), paint(sph([0.0068, 0.0064, 0.006], [0, -0.0005, 0.0165], 8, 6), 'head')];
  for (const s of [-1, 1]) {
    parts.push(paint(sph([0.0024, 0.0042, 0.003], [s * 0.0048, 0.0006, 0.0185], 6, 4), 'eye'));
    // antennae: elbowed
    const a = new THREE.CylinderGeometry(0.0006, 0.0006, 0.009, 4); a.rotateX(-0.9); a.rotateZ(s * 0.35); a.translate(s * 0.0025, 0.0045, 0.0235); parts.push(paint(a, 'leg'));
    const a2 = new THREE.CylinderGeometry(0.0006, 0.0005, 0.007, 4); a2.rotateX(0.3); a2.translate(s * 0.0042, 0.0062, 0.029); parts.push(paint(a2, 'leg'));
    for (let k = 0; k < 3; k++) {
      const l = new THREE.CylinderGeometry(0.0011, 0.0007, 0.016 + k * 0.003, 4); l.rotateZ(s * (0.9 + k * 0.15)); l.rotateX(-0.3 + k * 0.35); l.translate(s * 0.0085, -0.0085, 0.008 - k * 0.0065); parts.push(paint(l, 'leg'));
    }
    parts.push(paint(sph([0.0034, 0.003, 0.0042], [s * 0.0135, -0.0125, -0.006], 6, 4), 'pollen'));
  }
  const core = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
  const fuzz = mergeGeometries([paint(abd(1.18), 'abd'), paint(thx(1.22), 'thx')].map((g) => (g.index ? g.toNonIndexed() : g)))!;
  // fuzz UVs: wrap the noise round the body a few times so the tufts are small
  const fp = fuzz.attributes.position as THREE.BufferAttribute, fu = new Float32Array(fp.count * 2);
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i); fu[i * 2] = (Math.atan2(y, x) / (Math.PI * 2) + 0.5) * 3; fu[i * 2 + 1] = z * 90; }
  fuzz.setAttribute('uv', new THREE.BufferAttribute(fu, 2));
  const wing = new THREE.PlaneGeometry(0.019, 0.0095); wing.rotateX(-L); wing.translate(0.0095, 0, -0.002);
  return { core, fuzz, wing };
}
interface Bee { p: THREE.Vector3; v: THREE.Vector3; tgt: number; mode: 'in' | 'fly' | 'hover'; t: number; ph: number; spd: number; seed: number }
interface Crawler { surf: number; u: number; v: number; a: number; ph: number; on: boolean }
/** a rectangle bees crawl on: origin corner, the two edge vectors, its normal */
export interface Surf { o: THREE.Vector3; u: THREE.Vector3; v: THREE.Vector3; n: THREE.Vector3; on: boolean }
export class Swarm {
  group = new THREE.Group();
  /** the points bees fly between: [0] the door, the rest flowers, the feeder, the frame on the stand */
  targets: { p: THREE.Vector3; w: number; r: number }[] = [];
  surfs: Surf[] = [];
  /** how many are out, how calm (smoke: slower, steadier), a point they mob when a frame comes out cold */
  want = 20; calm = 0; mob: THREE.Vector3 | null = null;
  private bees: Bee[] = [];
  private crawlers: Crawler[] = [];
  private core: THREE.InstancedMesh; private fuzz: THREE.InstancedMesh; private wings: THREE.InstancedMesh;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private w = new THREE.Vector3();
  private wm = new THREE.Matrix4();
  private z = new THREE.Vector3(0, 0, 1);
  constructor(private max = 64, private crawlN = 14) {
    const G = beeGeos(), M = hiveMats(), N = max + crawlN;
    this.core = new THREE.InstancedMesh(G.core, M.furCore, N);
    this.fuzz = new THREE.InstancedMesh(G.fuzz, M.fur, N);
    this.wings = new THREE.InstancedMesh(G.wing, M.wing, N * 2);
    for (const im of [this.core, this.fuzz, this.wings]) { im.frustumCulled = false; im.count = 0; }
    this.core.castShadow = true;
    this.wings.renderOrder = 3;
    this.group.add(this.core, this.fuzz, this.wings);
    for (let i = 0; i < max; i++) this.bees.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), tgt: 0, mode: 'in', t: rnd(i) * 3, ph: rnd(i * 7) * 6.28, spd: 0.32 + rnd(i * 3) * 0.22, seed: i });
    for (let i = 0; i < crawlN; i++) this.crawlers.push({ surf: i % 3 === 2 ? 1 : 0, u: rnd(i * 5), v: rnd(i * 9), a: rnd(i * 2) * 6.28, ph: rnd(i) * 6, on: true });
  }
  private pick(b: Bee): number {
    if (b.tgt !== 0) return 0;
    let tot = 0;
    for (let i = 1; i < this.targets.length; i++) tot += this.targets[i].w;
    let r = Math.random() * tot;
    for (let i = 1; i < this.targets.length; i++) { r -= this.targets[i].w; if (r <= 0) return i; }
    return 0;
  }
  private jitter(i: number, r: number, t: number, out: THREE.Vector3) { return out.set(Math.sin(t * 1.3 + i * 2.1) * r, Math.sin(t * 1.7 + i * 1.3) * r * 0.6, Math.cos(t * 1.1 + i * 0.7) * r); }
  update(dt: number, t: number) {
    const door = this.targets[0]?.p;
    if (!door) return;
    let n = 0;
    const out = this.bees.filter((b) => b.mode !== 'in').length;
    const sp = 1 - this.calm * 0.45;
    for (let i = 0; i < this.bees.length; i++) {
      const b = this.bees[i];
      if (b.mode === 'in') {
        b.t -= dt;
        if (b.t <= 0 && out < this.want && i < this.want + 6) { b.mode = 'fly'; b.p.copy(door).add(this.v.set((Math.random() - 0.5) * 0.12, 0, 0.02)); b.v.set((Math.random() - 0.5) * 0.2, 0.25, 0.3); b.tgt = this.pick({ ...b, tgt: 0 }); }
        else continue;
      }
      const T = this.mob && i % 3 === 0 ? { p: this.mob, r: 0.18 } : this.targets[b.tgt] ?? this.targets[0];
      const goal = this.w.copy(T.p).add(this.jitter(i, b.mode === 'hover' ? T.r * 0.6 : T.r, t * (0.6 + this.calm * -0.3) + b.seed, this.v));
      const d = goal.sub(b.p), dl = d.length();
      if (b.mode === 'fly') {
        d.normalize().multiplyScalar(b.spd * sp * Math.min(1, 0.4 + dl * 2));
        // a bumbling wobble across the line
        d.x += Math.sin(t * 5.3 + b.ph) * 0.08 * sp; d.y += Math.sin(t * 4.1 + b.ph * 2) * 0.06 * sp; d.z += Math.cos(t * 4.7 + b.ph) * 0.08 * sp;
        b.v.lerp(d, 1 - Math.exp(-dt * 3.2));
        if (dl < Math.max(0.06, T.r * 0.5)) { b.mode = 'hover'; b.t = 0.8 + Math.random() * (b.tgt === 0 ? 0.6 : 3.5); }
      } else {
        d.multiplyScalar(1.6);
        b.v.lerp(d, 1 - Math.exp(-dt * 5));
        b.t -= dt;
        if (b.t <= 0) {
          if (b.tgt === 0 && !this.mob) { b.mode = 'in'; b.t = 1.5 + Math.random() * 6; continue; }
          b.tgt = this.pick(b); b.mode = 'fly';
        }
      }
      b.p.addScaledVector(b.v, dt);
      // face the way it is going (a hovering bee faces its flower), bank into turns
      const dir = this.v.copy(b.v);
      if (b.mode === 'hover' && T) dir.copy(T.p).sub(b.p).setY(0);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
      dir.normalize();
      this.q.setFromUnitVectors(this.z, dir);
      this.q.multiply(new THREE.Quaternion().setFromEuler(this.e.set(-0.25, 0, Math.sin(t * 3 + b.ph) * 0.25)));
      this.m.compose(b.p, this.q, this.s.setScalar(BEE_S));
      this.core.setMatrixAt(n, this.m); this.fuzz.setMatrixAt(n, this.m);
      const flap = Math.sin(t * 95 + b.ph) * 0.9;
      for (const s of [-1, 1]) {
        this.wm.makeTranslation(s * 0.003, 0.009, 0.004).multiply(new THREE.Matrix4().makeRotationFromEuler(this.e.set(0, s * -0.35, s * (0.35 + flap))));
        if (s < 0) this.wm.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
        this.wings.setMatrixAt(n * 2 + (s < 0 ? 0 : 1), this.m.clone().multiply(this.wm));
      }
      n++;
    }
    // crawlers: slow walks on the landing board and on a frame out of the hive, wings folded flat on their backs
    for (const c of this.crawlers) {
      const S = this.surfs[c.surf];
      if (!S || !S.on) continue;
      const go = Math.sin(t * 0.7 + c.ph) > -0.2 ? 1 : 0;
      c.a += (Math.sin(t * 0.9 + c.ph * 3) * 1.4) * dt;
      c.u += Math.cos(c.a) * 0.035 * go * dt / Math.max(0.05, S.u.length()); c.v += Math.sin(c.a) * 0.035 * go * dt / Math.max(0.05, S.v.length());
      if (c.u < 0.03 || c.u > 0.97) { c.a = Math.PI - c.a; c.u = Math.min(0.97, Math.max(0.03, c.u)); }
      if (c.v < 0.03 || c.v > 0.97) { c.a = -c.a; c.v = Math.min(0.97, Math.max(0.03, c.v)); }
      const p = this.w.copy(S.o).addScaledVector(S.u, c.u).addScaledVector(S.v, c.v).addScaledVector(S.n, 0.009);
      const fwd = this.v.copy(S.u).normalize().multiplyScalar(Math.cos(c.a)).addScaledVector(S.v.clone().normalize(), Math.sin(c.a)).normalize();
      const right = new THREE.Vector3().crossVectors(S.n, fwd).normalize();
      this.m.makeBasis(right, S.n, fwd).setPosition(p);
      this.m.scale(this.s.setScalar(BEE_S));
      this.core.setMatrixAt(n, this.m); this.fuzz.setMatrixAt(n, this.m);
      for (const s of [-1, 1]) {
        this.wm.makeTranslation(s * 0.002, 0.0105, 0.002).multiply(new THREE.Matrix4().makeRotationFromEuler(this.e.set(0, L - s * (0.22 + Math.sin(t * 2 + c.ph) * 0.04), 0)));
        this.wings.setMatrixAt(n * 2 + (s < 0 ? 0 : 1), this.m.clone().multiply(this.wm));
      }
      n++;
    }
    this.core.count = n; this.fuzz.count = n; this.wings.count = n * 2;
    this.core.instanceMatrix.needsUpdate = true; this.fuzz.instanceMatrix.needsUpdate = true; this.wings.instanceMatrix.needsUpdate = true;
  }
  /** how many are flying right now (for the hum's loudness) */
  get out() { let n = 0; for (const b of this.bees) if (b.mode !== 'in') n++; return n; }
}

// ================================================================== the flower bed
export interface Bed { g: THREE.Group; heads: { o: THREE.Object3D; k: number }[]; visit: THREE.Vector3[] }
/** a galvanised trough on steel legs, length along local X, flowers in dark soil; bloom scales the heads */
export function buildBed(mats: FMats, len: number): Bed {
  const g = new THREE.Group();
  const b = new FacetBuilder();
  const TY = 0.62, TD = 0.5;
  b.add('metal', cbox(len, 0.3, TD, 0.012, -0.08), 0xa8b0b0, at(0, TY - 0.15, 0));
  b.add('chrome', cbox(len + 0.03, 0.025, TD + 0.03, 0.006), 0xc8ccd0, at(0, TY, 0));
  for (let x = -len / 2 + 0.25; x < len / 2; x += 0.5) b.add('metal', cbox(0.012, 0.28, TD + 0.004, 0.003), 0x8a9292, at(x, TY - 0.15, 0));
  for (const x of [-len / 2 + 0.1, len / 2 - 0.1]) for (const z of [-TD / 2 + 0.06, TD / 2 - 0.06]) b.add('paint', cbox(0.04, TY - 0.3, 0.04, 0.005), 0x4e6a48, at(x, (TY - 0.3) / 2, z));
  b.add('paint', cbox(len - 0.16, 0.03, 0.03, 0.005), 0x4e6a48, at(0, 0.12, TD / 2 - 0.06));
  b.add('concrete', cbox(len - 0.04, 0.05, TD - 0.04, 0.01), 0x3a2a1c, at(0, TY - 0.03, 0), { rep: 0.3 });
  for (let i = 0; i < 26; i++) b.add('concrete', cbox(0.05 + rnd(i) * 0.05, 0.02, 0.04, 0.008), 0x2a1e14, at(-len / 2 + 0.1 + rnd(i * 3) * (len - 0.2), TY + 0.0, -TD / 2 + 0.06 + rnd(i * 7) * (TD - 0.12), 0, rnd(i) * 3, 0));
  g.add(b.build(mats));
  const heads: Bed['heads'] = [], visit: THREE.Vector3[] = [];
  const stemB = new FacetBuilder();
  const head = (x: number, y: number, z: number, k: number, fn: (q: FacetBuilder) => void, visitIt = true) => {
    const o = new THREE.Group(); const q = new FacetBuilder(); fn(q);
    o.add(q.build(mats, { cast: false })); o.position.set(x, y, z);
    g.add(o); heads.push({ o, k });
    if (visitIt) visit.push(new THREE.Vector3(x, y + 0.05, z));
  };
  const leaf = (x: number, y: number, z: number, a: number, s = 1) => stemB.add('paint', cbox(0.05 * s, 0.003, 0.018 * s, 0.001), 0x4a7a32, at(x + Math.cos(a) * 0.025 * s, y, z + Math.sin(a) * 0.025 * s, 0.4, -a, 0.3));
  const plants = Math.round(len / 0.16);
  for (let i = 0; i < plants; i++) {
    const x = -len / 2 + 0.12 + (i + rnd(i) * 0.6) * ((len - 0.24) / plants), z = -TD / 2 + 0.1 + rnd(i * 5) * (TD - 0.2), kind = i % 5, k = rnd(i * 11);
    const top = TY + (kind === 2 ? 0.55 + rnd(i) * 0.2 : kind === 4 ? 0.62 + rnd(i) * 0.15 : kind === 0 ? 0.38 + rnd(i) * 0.12 : 0.22 + rnd(i) * 0.16);
    stemB.add('paint', tube([[x, TY, z], [x + (rnd(i * 2) - 0.5) * 0.04, (TY + top) / 2, z], [x + (rnd(i * 3) - 0.5) * 0.05, top, z + (rnd(i) - 0.5) * 0.03]], kind === 4 ? 0.007 : 0.0035, 4, 4), 0x3e6a2a);
    for (let l = 0; l < 3; l++) leaf(x, TY + 0.05 + l * (top - TY) * 0.25, z, l * 2.1 + i, kind === 4 ? 2.2 : 1);
    const tx = x + (rnd(i * 3) - 0.5) * 0.05, tz = z + (rnd(i) - 0.5) * 0.03;
    if (kind === 0) head(tx, top, tz, k, (q) => { // lavender: a spike of purple whorls
      for (let j = 0; j < 9; j++) for (let a = 0; a < 4; a++) q.add('paint', cbox(0.009, 0.007, 0.009, 0.002), j % 2 ? 0x8a5ad0 : 0x9e72e0, at(Math.cos(a * 1.6 + j) * 0.007, -0.06 + j * 0.0085, Math.sin(a * 1.6 + j) * 0.007));
    });
    else if (kind === 1) head(tx, top, tz, k, (q) => { // clover: a ball of florets, white blushing pink
      for (let j = 0; j < 22; j++) { const a = j * 2.4, e = (j / 22) * Math.PI; q.add('paint', cbox(0.007, 0.012, 0.007, 0.002), j % 3 ? 0xf4e8f0 : 0xe8a0c0, at(Math.cos(a) * Math.sin(e) * 0.016, Math.cos(e) * 0.014, Math.sin(a) * Math.sin(e) * 0.016, Math.cos(e), a, 0)); }
    });
    else if (kind === 2) head(tx, top, tz, k, (q) => { // foxglove: pink bells down one side of a spike, freckled mouths
      for (let j = 0; j < 7; j++) { const y = -0.16 + j * 0.026; q.add('paint', lathe([[0.004, 0.02], [0.009, 0.006], [0.012, -0.012], [0.0135, -0.016]], 6), j % 2 ? 0xd85a9a : 0xe878b0, at(0.012, y, (j % 2 ? 0.006 : -0.006), 0.3, 0, -0.9)); }
      q.add('paint', cbox(0.006, 0.03, 0.006, 0.002), 0x7ab04a, at(0, 0.02, 0));
    });
    else if (kind === 3) head(tx, top, tz, k, (q) => { // poppy: four red crumpled petals, a black heart
      for (let a = 0; a < 4; a++) q.add('paint', cbox(0.03, 0.004, 0.026, 0.002), a % 2 ? 0xd8281c : 0xe8382a, at(Math.cos(a * L) * 0.014, 0.004, Math.sin(a * L) * 0.014, 0.5 * Math.sin(a * L), -a * L, 0.5 * Math.cos(a * L)));
      q.add('paint', cbox(0.012, 0.01, 0.012, 0.003), 0x1a1410, at(0, 0.008, 0));
    });
    else head(tx, top, tz, k, (q) => { // sunflower: a dark seeded disc in a ring of gold petals, turned to the lamps
      q.add('paint', prism(0.032, 0.012, 12), 0x3a2410, at(0, 0, 0.004, 1.2, 0, 0));
      for (let a = 0; a < 16; a++) q.add('paint', cbox(0.016, 0.003, 0.034, 0.001), a % 2 ? 0xf0b820 : 0xf8cc30, at(Math.cos(a * 0.3927) * 0.046, Math.sin(a * 0.3927) * 0.046 * 0.36, Math.sin(a * 0.3927) * 0.046 * -0.93 + 0.004, 1.2, 0, -a * 0.3927 + L));
    });
  }
  const sb = stemB.build(mats);
  sb.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { mm.castShadow = false; } });
  g.add(sb);
  return { g, heads, visit };
}

// ================================================================== small props
/** a glass jar (mason) with a fill of a material, standing on y = 0: the fill's mesh scales in y */
export function jar(mats: FMats, r: number, h: number, fill: THREE.Material, lidCol = 0xc8a050): { g: THREE.Group; fill: THREE.Mesh } {
  const g = new THREE.Group();
  const b = new FacetBuilder();
  b.add('glass', lathe([[r * 0.98, 0], [r, h * 0.06], [r, h * 0.82], [r * 0.8, h * 0.92], [r * 0.8, h], [0, h]], 14), 0xe8f4f6);
  b.add('brass', lathe([[r * 0.84, 0], [r * 0.86, 0.004], [r * 0.86, h * 0.1], [r * 0.6, h * 0.12], [0, h * 0.12]], 14), lidCol, at(0, h * 0.93, 0));
  g.add(b.build(mats));
  const f = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, h * 0.8, 14), fill);
  f.geometry.translate(0, h * 0.4, 0);
  f.position.y = h * 0.03;
  g.add(f);
  return { g, fill: f };
}
export { C };
