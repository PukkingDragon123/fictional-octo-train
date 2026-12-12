// THE APIARY'S KIT (round 36, rebuilt in the fix): the pieces the apiary room (./apiary.ts) is built from. The surfaces
// are fine hand-pixelled canvases (./apiaryTex.ts, several hundred texels a metre) so a close look finds detail:
//   the hive      a Langstroth stack on a platform scale: a pine bottom board with its landing board and an entrance
//                 reducer, a cream brood box and pastel honey supers (painted pine boards: grain under the paint, box
//                 joints at the corners, routed hand holds, chips, propolis), a galvanised telescoping roof over a pine
//                 inner cover, a wooden tray feeder under an upside-down glass jar of amber syrup (its level is the
//                 colony's food), the scale's brass dial (the honey in it) and the colony gauge (health, mood)
//   a frame       pine bars round drawn comb: every hex cell painted (wax walls, open honey that glints, capped honey,
//                 pollen, and on a brood frame capped brood, larvae and eggs), repainted as the knife takes the caps
//   the swarm     bumble bees about two centimetres long: a gold, black and white-tailed pile over the body, jointed
//                 legs with orange pollen baskets, veined glassy wings that blur; instanced, spread between the
//                 door, the flowers, the feeder and the room's air; crawlers on the landing board, the tray, frames
//   the bed       a slatted potting bench of terracotta pots: lavender, red clover and foxgloves
// hiveModel(mats) is the closed hive alone: the lattice's exhibit for the Apiary node (../lab/hubModels.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FMats } from '../scene/pixtex';
import { FacetBuilder, at, cbox, prism, lathe, bolt, C } from '../monitor/props';
import { apiaryMats, boardTex, endTex, pineTex, galvTex, clayTex, soilTex, leafTex, lidTex } from './apiaryTex';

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

// ================================================================== caches (the hive is built for the room and the lattice)
const mats = new Map<string, THREE.Material>();
function std(key: string, tex: () => THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial({ map: tex(), roughness: 0.66, metalness: 0, ...o }); mats.set(key, m); }
  return m;
}
function plain(key: string, o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial(o); mats.set(key, m); }
  return m;
}
const rot90 = (t: THREE.Texture) => { t.center.set(0.5, 0.5); t.rotation = L; return t; };
/** clear glass: a glossy coat, the far wall seen through the near one */
export function glassMat(): THREE.MeshPhysicalMaterial {
  let m = mats.get('glass') as THREE.MeshPhysicalMaterial | undefined;
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false }); mats.set('glass', m); }
  return m;
}
/** thick glass (a base, a lip, threads): greener and less clear */
export function glassRimMat(): THREE.MeshPhysicalMaterial {
  let m = mats.get('glassRim') as THREE.MeshPhysicalMaterial | undefined;
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color: 0xd2ebe2, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, depthWrite: false }); mats.set('glassRim', m); }
  return m;
}
const galvMat = (key: string, w: number, h: number, seed: number, crease = 0) => std('galv:' + key, () => galvTex(w, h, seed, crease), { metalness: 0.5, roughness: 0.34 });

// ================================================================== the comb
/** a frame's comb: one state per hex cell. honey 1 = honey in it; cap 1 = capped; pollen 1..6 = a colour;
 *  brood 1 = capped brood, 2 = a larva, 3 = an egg */
export interface Comb { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; img: ImageData; R: number; C: number; honey: Uint8Array; cap: Uint8Array; pollen: Uint8Array; brood: Uint8Array; seed: number }
const CW = 9, RH = 8, PW = 440, PH = 136;
export function makeComb(seed: number): Comb {
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
  const R = Math.floor(PH / RH), Cn = Math.floor(PW / CW) - 1;
  return { tex, ctx, img: ctx.createImageData(PW, PH), R, C: Cn, honey: new Uint8Array(R * Cn), cap: new Uint8Array(R * Cn), pollen: new Uint8Array(R * Cn), brood: new Uint8Array(R * Cn), seed };
}
/** lay the honey in from the top (fill of the cells), the caps over the top part of it (caps <= fill) */
export function fillComb(c: Comb, fill: number, caps: number) {
  const n = c.R * c.C, rank: [number, number][] = [];
  for (let r = 0; r < c.R; r++) for (let k = 0; k < c.C; k++) {
    const i = r * c.C + k, edge = Math.min(k, c.C - 1 - k) < 2 ? 0.9 : 0;
    rank.push([i, r / c.R + edge * 0.25 + rnd(c.seed * 13 + i) * 0.22]);
  }
  rank.sort((a, b) => a[1] - b[1]);
  c.honey.fill(0); c.cap.fill(0); c.pollen.fill(0); c.brood.fill(0);
  const nh = Math.round(n * fill), nc = Math.round(n * Math.min(caps, fill));
  rank.forEach(([i], j) => { if (j < nh) c.honey[i] = 1; if (j < nc) c.cap[i] = 1; if (j >= nh && rnd(c.seed * 7 + i) < 0.14) c.pollen[i] = 1 + Math.floor(rnd(i * 3 + c.seed) * 6); });
  paintComb(c);
}
/** a brood frame: an oval of capped brood with larvae and eggs round its edge, a band of pollen, honey in the top corners */
export function broodComb(c: Comb) {
  c.honey.fill(0); c.cap.fill(0); c.pollen.fill(0); c.brood.fill(0);
  for (let r = 0; r < c.R; r++) for (let k = 0; k < c.C; k++) {
    const i = r * c.C + k, n = rnd(c.seed * 5 + i * 1.7), n2 = rnd(c.seed * 3 + i * 2.9);
    const e = Math.hypot((k + 0.5 - c.C * 0.5) / (c.C * 0.4), (r + 0.5 - c.R * 0.6) / (c.R * 0.5)) + (n2 - 0.5) * 0.12;
    if (e < 0.72) c.brood[i] = n < 0.9 ? 1 : n < 0.97 ? 2 : 0;
    else if (e < 0.86) c.brood[i] = n < 0.35 ? 1 : n < 0.85 ? 2 : 3;
    else if (e < 0.98) c.brood[i] = n < 0.5 ? 3 : n < 0.7 ? 2 : 0;
    else if (e < 1.22) { if (n < 0.7) c.pollen[i] = 1 + Math.floor(n2 * 6); }
    else { c.honey[i] = n < 0.92 ? 1 : 0; c.cap[i] = c.honey[i] && (r < c.R * 0.3 || n2 < 0.4) ? 1 : 0; }
  }
  paintComb(c);
}
const POLLEN = [0xd8961c, 0xe4c038, 0xb8581c, 0x9aa040, 0xd8c898, 0x7a6a98];
const mixc = (a: number, b: number, t: number): [number, number, number] => [((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t), ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t), (a & 255) + (((b & 255) - (a & 255)) * t)];
/** paint every cell: hex walls lit from the top left, the inside of each cell by what is in it */
export function paintComb(c: Comb) {
  const D = c.img.data;
  const R = c.R, Cn = c.C, half = CW / 2;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    // the nearest cell centre and the second nearest (the wall is where they tie)
    const r0 = Math.floor(y / RH);
    let b1 = 1e9, b2 = 1e9, br = -1, bk = -1, bdx = 0, bdy = 0;
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      const off = (((r % 2) + 2) % 2) * half;
      const k = Math.round((x - off - half - 2) / CW);
      for (let kk = k - 1; kk <= k + 1; kk++) {
        const cx = kk * CW + half + off + 2, cy = r * RH + RH / 2 + 2;
        const dx = x - cx, dy = y - cy, d = dx * dx + dy * dy;
        if (d < b1) { b2 = b1; b1 = d; br = r; bk = kk; bdx = dx; bdy = dy; } else if (d < b2) b2 = d;
      }
    }
    const inside = br >= 0 && br < R && bk >= 0 && bk < Cn;
    const i = br * Cn + bk;
    const wallW = Math.sqrt(b2) - Math.sqrt(b1);
    const rad = Math.sqrt(b1) / (half - 0.5), lit = -(bdx + bdy) / (half * 1.4);
    const n = rnd(x * 7.3 + y * 13.1 + c.seed);
    let col: [number, number, number];
    const capped = inside && (c.cap[i] || c.brood[i] === 1);
    if (!inside) col = mixc(0xf2dc9c, 0xe4c880, n * 0.6);
    else if (wallW < 1.15) {
      // a wall: pale wax, lit on the cell's top-left rim, a shade on the bottom-right; soft between caps
      col = c.brood[i] === 1 ? mixc(0xc8a060, 0xa88044, Math.max(0, -lit) * 0.6) : capped ? mixc(0xdcc07a, 0xbc9c52, Math.max(0, -lit) * 0.6) : lit > 0 ? mixc(0xfbe9b0, 0xfff6d8, n * 0.5) : mixc(0xd8b868, 0xc8a250, n * 0.5);
    } else if (c.brood[i] === 1) {
      // capped brood: a tan, porous, slightly domed cap
      col = mixc(0x9a6a30, 0xc89652, Math.max(0, Math.min(1, 0.5 + lit * 0.7 - rad * 0.2)));
      if (n < 0.18) col = [col[0] * 0.9, col[1] * 0.88, col[2] * 0.84];
    } else if (c.cap[i]) {
      // capped honey: a flat cream wax cap, a little dome of light
      col = mixc(0xe2c886, 0xf8e8b4, Math.max(0, Math.min(1, 0.5 + lit * 0.6 - rad * 0.3)));
      if (n < 0.1) col = [col[0] * 0.97, col[1] * 0.96, col[2] * 0.92];
    } else if (c.honey[i]) {
      // open honey: amber with a darker meniscus at the walls and a sharp glint up and left
      col = mixc(0xf2a626, 0xa45806, Math.min(1, rad * rad * 1.1));
      const gx = bdx + half * 0.32, gy = bdy + half * 0.36;
      if (gx * gx + gy * gy < 1.6) col = [255, 246, 214];
      else if (gx * gx + gy * gy < 3.4) col = mixc(0xffd27a, 0xf2a626, 0.3);
      else if (lit < -0.45 && rad > 0.55) col = mixc(0xffc458, 0xe08a14, 0.4);
    } else if (c.pollen[i]) {
      // packed pollen: a bead of colour, grainy
      const pc = POLLEN[c.pollen[i] - 1];
      col = mixc(pc, 0x5a3410, Math.max(0, rad - 0.55) * 1.6);
      if (n < 0.3) col = [col[0] * 0.88, col[1] * 0.86, col[2] * 0.84];
      if (lit > 0.35 && rad < 0.6 && n > 0.6) col = [Math.min(255, col[0] * 1.15), Math.min(255, col[1] * 1.15), Math.min(255, col[2] * 1.1)];
    } else {
      // an open cell: the wax goes down into shade; a larva or an egg at the bottom of a brood cell
      col = mixc(0x9a6c30, 0xe2c27a, Math.min(1, rad * 0.9 + Math.max(0, lit) * 0.25));
      if (lit < -0.2 && rad > 0.5) col = [col[0] * 1.1, col[1] * 1.08, col[2] * 1.02];
      if (c.brood[i] === 2) {
        const a = Math.atan2(bdy, bdx), rr = Math.sqrt(b1);
        if (rr > half * 0.18 && rr < half * 0.62 && !(a > 0.6 && a < 1.7)) col = mixc(0xfffcf0, 0xe8e0c8, Math.max(0, -lit) * 0.7);
        if (rr < half * 0.25) col = mixc(0xf4ecd0, 0xfff8e0, 0.5);
      } else if (c.brood[i] === 3 && Math.abs(bdx) < 0.8 && Math.abs(bdy) < 1.4) col = [255, 252, 240];
    }
    const o = (y * PW + x) * 4;
    D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
  }
  c.ctx.putImageData(c.img, 0, 0);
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

// ================================================================== honey, syrup, wax, the bees' pile and wings
type HM = { honey: THREE.MeshPhysicalMaterial; syrup: THREE.MeshPhysicalMaterial; jelly: THREE.MeshStandardMaterial; wax: THREE.MeshStandardMaterial; furCore: THREE.MeshStandardMaterial; fur: THREE.MeshStandardMaterial; wing: THREE.MeshStandardMaterial; petal: THREE.MeshStandardMaterial };
let mats2: HM | null = null;
function canvasTex(w: number, h: number, paint: (ctx: CanvasRenderingContext2D, img: ImageData) => void, repeat = false): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  paint(ctx, img);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function hiveMats(): HM {
  if (mats2) return mats2;
  // the pile: fine hairs along the body (v), each its own length, tipped paler; alpha-cut on the shell
  const fz = canvasTex(64, 64, (ctx, img) => {
    for (let x = 0; x < 64; x++) {
      for (let s = 0; s < 64; s += 1) {
        const len = 2 + Math.floor(rnd(x * 7.1 + Math.floor(s / 5) * 3.3) * 4), y0 = Math.floor(s / 5) * 5 + Math.floor(rnd(x * 1.9 + s) * 3);
        if (s % 5) continue;
        if (rnd(x * 3.1 + s * 17.3) < 0.28) continue;
        for (let k = 0; k < len; k++) { const y = (y0 + k) % 64, o = (y * 64 + x) * 4, v = 190 + k * 16 + Math.floor(rnd(x + y * 9) * 30); img.data[o] = v; img.data[o + 1] = v; img.data[o + 2] = v; img.data[o + 3] = 255; }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, true);
  const fc = canvasTex(32, 32, (ctx, img) => {
    for (let i = 0; i < 32 * 32; i++) { const x = i % 32, y = Math.floor(i / 32), m = rnd(x * 11.7 + y * 5.9 + 3); const w = 150 + Math.floor(m * 105); img.data.set([w, w, w, 255], i * 4); }
    ctx.putImageData(img, 0, 0);
  }, true);
  // a forewing and the hind wing under it: a clear, faintly smoky membrane, dark veins (the costa, the marginal cell,
  // the submarginal and discal cells), the brown stigma; a soft rainbow sheen near the base
  const wg = canvasTex(96, 48, (ctx) => {
    ctx.clearRect(0, 0, 96, 48);
    const fore = new Path2D(); fore.moveTo(2, 20); fore.bezierCurveTo(20, 6, 60, 4, 90, 12); fore.bezierCurveTo(95, 16, 94, 24, 86, 27); fore.bezierCurveTo(60, 32, 24, 30, 2, 24); fore.closePath();
    const hind = new Path2D(); hind.moveTo(4, 27); hind.bezierCurveTo(22, 28, 50, 30, 64, 34); hind.bezierCurveTo(68, 38, 62, 44, 52, 44); hind.bezierCurveTo(32, 44, 12, 38, 4, 31); hind.closePath();
    const grad = ctx.createLinearGradient(0, 0, 96, 0); grad.addColorStop(0, 'rgba(96,88,80,0.58)'); grad.addColorStop(0.6, 'rgba(118,110,102,0.46)'); grad.addColorStop(1, 'rgba(80,68,58,0.6)');
    ctx.fillStyle = grad; ctx.fill(hind); ctx.fill(fore);
    const sheen = ctx.createLinearGradient(6, 10, 40, 34); sheen.addColorStop(0, 'rgba(255,190,230,0.0)'); sheen.addColorStop(0.4, 'rgba(150,210,255,0.16)'); sheen.addColorStop(0.7, 'rgba(255,220,140,0.12)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fill(fore);
    ctx.strokeStyle = 'rgba(52,38,26,0.95)'; ctx.lineWidth = 1;
    const vein = (pts: number[]) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
    ctx.lineWidth = 1.6; vein([2, 20, 30, 10, 52, 9]); ctx.lineWidth = 1;
    vein([2, 22, 30, 17, 50, 14, 62, 13, 78, 15, 86, 20]);
    vein([30, 17, 34, 26]); vein([42, 15, 46, 24, 60, 22, 62, 13]); vein([50, 14, 52, 23]); vein([60, 22, 74, 22, 78, 15]); vein([34, 26, 46, 24]);
    vein([4, 29, 30, 33, 50, 36]); vein([30, 33, 34, 40]);
    ctx.fillStyle = 'rgba(70,46,26,1)'; ctx.fillRect(51, 9, 7, 3);
    ctx.strokeStyle = 'rgba(40,30,22,0.55)'; ctx.stroke(fore); ctx.stroke(hind);
  });
  mats2 = {
    honey: new THREE.MeshPhysicalMaterial({ color: 0x7a3c02, roughness: 0.1, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.05, emissive: 0xb86008, emissiveIntensity: 0.38, transparent: true, opacity: 0.94, envMapIntensity: 0.5 }),
    syrup: new THREE.MeshPhysicalMaterial({ color: 0x6a3000, roughness: 0.12, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.06, emissive: 0xb85806, emissiveIntensity: 0.42, transparent: true, opacity: 0.94, envMapIntensity: 0.4 }),
    jelly: new THREE.MeshStandardMaterial({ color: 0xf6efd8, roughness: 0.3, metalness: 0, emissive: 0x3a3428, emissiveIntensity: 0.3 }),
    wax: new THREE.MeshStandardMaterial({ color: 0xf0d890, roughness: 0.55, metalness: 0 }),
    furCore: new THREE.MeshStandardMaterial({ map: fc, vertexColors: true, roughness: 0.9, metalness: 0 }),
    fur: new THREE.MeshStandardMaterial({ map: fz, vertexColors: true, roughness: 1, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide }),
    wing: new THREE.MeshStandardMaterial({ map: wg, color: 0xa29c94, transparent: true, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    petal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, flatShading: true, side: THREE.DoubleSide }),
  };
  // liquid in a jar: deep amber where the light goes through the most of it, golden and clear at the thin edges
  for (const m of [mats2.honey, mats2.syrup]) {
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  { float fr = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb *= mix(vec3(1.7, 1.45, 0.8), vec3(0.78, 0.6, 0.46), smoothstep(0.15, 0.85, fr)); }');
    };
    m.customProgramCacheKey = () => 'apiary-liquid';
  }
  return mats2;
}

// ================================================================== a frame of comb
export interface FrameObj { g: THREE.Group; comb: Comb; queens: THREE.Group }
export function buildFrame(base: FMats, seed: number, kind: 'honey' | 'brood' = 'honey'): FrameObj {
  const M = apiaryMats(base);
  const g = new THREE.Group();
  const b = new FacetBuilder();
  const { w, h, cw, ch } = FRAME;
  // the top bar with its lugs, the side bars, the bottom bar: pale pine, darker with propolis where hands go
  b.add('wood', cbox(w, 0.02, 0.026, 0.002), 0xf0d8ae, at(0, h / 2 - 0.01, 0), { grain: 'x' });
  for (const s of [-1, 1]) b.add('wood', cbox(0.012, h - 0.02, 0.024, 0.0015), 0xe8cc9c, at(s * (cw / 2 + 0.006), -0.01, 0));
  b.add('wood', cbox(cw + 0.024, 0.01, 0.02, 0.0015), 0xe8cc9c, at(0, -h / 2 + 0.005, 0), { grain: 'x' });
  for (const s of [-1, 1]) b.add('wood', cbox(0.03, 0.021, 0.027, 0.002), 0xb08a58, at(s * (w / 2 - 0.016), h / 2 - 0.0095, 0));
  for (const s of [-1, 1]) for (const y of [0.03, -0.03]) b.add('chrome', bolt(0.0018, 0.002), 0xd0d4d8, at(s * (cw / 2 + 0.006), y, 0.012, L));
  g.add(b.build(M));
  const comb = makeComb(seed);
  if (kind === 'brood') broodComb(comb);
  const m = new THREE.MeshStandardMaterial({ map: comb.tex, roughness: 0.38, metalness: 0, emissive: 0xffffff, emissiveMap: comb.tex, emissiveIntensity: 0.06 });
  const side = hiveMats().wax;
  const box = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.024), [side, side, side, side, m, m]);
  box.position.y = -0.006; box.castShadow = true; box.receiveShadow = true;
  g.add(box);
  // queen cells: wax peanuts hanging off the bottom bar (shown when the colony has drawn them)
  const queens = new THREE.Group();
  const qg = new THREE.LatheGeometry([[0, -0.024], [0.006, -0.02], [0.0085, -0.01], [0.008, 0], [0.006, 0.006], [0.004, 0.008]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const qm = new THREE.MeshStandardMaterial({ color: 0xd8b878, roughness: 0.6 });
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Mesh(qg, qm);
    q.position.set(-0.12 + i * 0.11, -h / 2 - 0.006, 0.004);
    const dab = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), hiveMats().jelly);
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
  /** the feeder jar's syrup (scale y = food), the scale's needle, the colony gauge's two needles (health, mood) */
  syrup: THREE.Object3D; needle: THREE.Object3D; health: THREE.Object3D; mood: THREE.Object3D;
  /** hive-local points: the door (the reducer's notch), the feeder's tray */
  door: THREE.Vector3; feeder: THREE.Vector3;
  /** hive-local rectangles bees walk on: the landing board, the feeder's tray (origin, edge, edge) */
  landing: [THREE.Vector3, THREE.Vector3, THREE.Vector3]; tray: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
}
const T = 0.022;
/** one hive box: four painted pine boards (the sides run the full depth and carry the box joints and the hand holds) */
function hiveBox(y: number, h: number, paint: number, seed: number, open: boolean): THREE.Group {
  const g = new THREE.Group();
  const { boxW: W, boxD: D } = HV, iw = W - 2 * T, key = `${h}:${paint}:${seed}`;
  const face = (w: number, s: number, hand: boolean, joints: 'both' | 'none') => std(`bf:${key}:${s}`, () => boardTex({ w, h, paint, seed: seed + s * 17, joints, jointPhase: 0, hand, chips: 3 + (s % 3) }), { roughness: 0.58 });
  const end = std(`be:${key}`, () => endTex(h, paint, seed, 1), { roughness: 0.6 });
  const inF = std(`pi:${key}:f`, () => pineTex(iw, h, seed + 5, open ? 0.16 : 0));
  const inS = std(`pi:${key}:s`, () => pineTex(D, h, seed + 6, open ? 0.16 : 0));
  const topF = std(`pt:${key}:f`, () => pineTex(iw, T, seed + 7, 0.3));
  const topS = std(`pt:${key}:s`, () => rot90(pineTex(D, T, seed + 8, 0.3)));
  for (const s of [-1, 1]) {
    const f = face(iw, s > 0 ? 1 : 2, false, 'none');
    const fb = new THREE.Mesh(new THREE.BoxGeometry(iw, h, T), [inF, inF, topF, topF, s > 0 ? f : inF, s > 0 ? inF : f]);
    fb.position.set(0, y + h / 2, s * (D / 2 - T / 2));
    const sf = face(D, s > 0 ? 3 : 4, true, 'both');
    const sb = new THREE.Mesh(new THREE.BoxGeometry(T, h, D), [s > 0 ? sf : inS, s > 0 ? inS : sf, topS, topS, end, end]);
    sb.position.set(s * (W / 2 - T / 2), y + h / 2, 0);
    g.add(fb, sb);
  }
  if (open) {
    // galvanised frame rests along the side walls' top inside edges (the frames' lugs sit on them)
    const rest = galvMat('rest', 0.5, 0.02, 7);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, D - 2 * T), rest); r.position.set(s * (W / 2 - T - 0.004), y + h - 0.014, 0); g.add(r); }
  } else {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(iw, 0.004, D - 2 * T), std('pt:closed', () => pineTex(iw, D - 2 * T, seed + 9, 0.2)));
    lid.position.set(0, y + h - 0.004, 0); g.add(lid);
  }
  return g;
}
export function buildHive(base: FMats, exhibit = false): HiveObj {
  const M = apiaryMats(base);
  const g = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(), super2 = new THREE.Group();
  const b = new FacetBuilder();
  const { stand: S, board: B, boxW: W, boxD: D, brood: BR, sup: SU } = HV;
  // ---- the platform scale and the stand: a brushed steel platform, a steel stand in Institute green, cross braces
  b.add('metal', cbox(0.74, 0.06, 0.72, 0.008), 0xd8dcdc, at(0, 0.03, 0.02));
  b.add('rubber', cbox(0.76, 0.012, 0.74, 0.004), 0x3a3a3a, at(0, 0.006, 0.02));
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) b.add('metal', cbox(0.03, 0.003, 0.008, 0.001), 0xeef0f0, at(i * 0.09, 0.0615, j * 0.09 + 0.02, 0, (i + j) % 2 ? 0.7 : -0.7));
  for (const [x, z] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.24], [0.25, 0.24]]) {
    b.add('paint', cbox(0.04, S - 0.07, 0.04, 0.005), 0x7a9a6a, at(x, 0.06 + (S - 0.07) / 2, z));
    b.add('rubber', cbox(0.06, 0.012, 0.06, 0.004), 0x2a2a2a, at(x, 0.066, z));
  }
  for (const z of [-0.24, 0.24]) b.add('paint', cbox(0.5, 0.035, 0.03, 0.005), 0x7a9a6a, at(0, S - 0.02, z));
  for (const x of [-0.25, 0.25]) b.add('paint', cbox(0.03, 0.035, 0.5, 0.005), 0x7a9a6a, at(x, S - 0.02, 0));
  for (const s of [-1, 1]) b.add('paint', cbox(0.02, 0.02, 0.62, 0.004), 0x6e8c5e, at(s * 0.25, 0.2, 0, s * 0.55, 0, 0));
  // the scale's dial housing on the front of the platform: a brass bezel round a cream face (the needle is its own part)
  b.add('brass', lathe([[0, 0], [0.075, 0], [0.078, 0.012], [0.07, 0.03], [0, 0.03]], 24), 0xffffff, at(0, 0.21, 0.33, L));
  b.add('enamel', prism(0.064, 0.006, 24), 0xfaf4e4, at(0, 0.21, 0.357, L));
  for (let i = 0; i <= 10; i++) { const a = -2.2 + i * 0.44; b.add('rubber', cbox(0.0035, i % 5 ? 0.009 : 0.016, 0.002, 0.0005), 0x1a1612, at(Math.sin(a) * 0.052, 0.21 + Math.cos(a) * 0.052, 0.361, 0, 0, -a)); }
  b.add('paint', cbox(0.03, 0.15, 0.03, 0.004), 0x7a9a6a, at(0, 0.13, 0.31));
  g.add(b.build(M));
  // ---- the bottom board: a pine floor that runs out front as the landing board, rails round three sides, the
  // entrance reducer across the front with its notch (the door), dark inside
  const bb = new THREE.Group();
  const edge = std('pine:edge', () => pineTex(0.6, 0.05, 3, 0.1));
  const floorTop = std('bb:floor', () => rot90(pineTex(D + 0.12, W + 0.02, 91, 0.04)));
  const fl = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.02, D + 0.12), [edge, edge, floorTop, edge, edge, edge]);
  fl.position.set(0, S + 0.01, 0.05); bb.add(fl);
  const rail = std('bb:rail', () => pineTex(0.6, 0.025, 13, 0.15));
  const railS = std('bb:railS', () => pineTex(D, 0.025, 14, 0.15));
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(T, 0.025, D), [railS, railS, edge, edge, edge, edge]); r.position.set(s * (W / 2 + 0.01 - T / 2), S + 0.0325, 0); bb.add(r); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02 - 2 * T, 0.025, T), [edge, edge, edge, edge, rail, rail]); back.position.set(0, S + 0.0325, -D / 2 + T / 2); bb.add(back);
  const DX = 0.04, DW = 0.09, DH = 0.012;
  const red = std('bb:reducer', () => pineTex(0.6, 0.025, 12, 0.2));
  const x0 = -(W / 2 + 0.01 - T), x1 = W / 2 + 0.01 - T;
  for (const [a, c2] of [[x0, DX - DW / 2], [DX + DW / 2, x1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(c2 - a, 0.025, 0.02), [edge, edge, edge, edge, red, red]); p.position.set((a + c2) / 2, S + 0.0325, D / 2 - 0.01); bb.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(DW, 0.025 - DH, 0.02), [edge, edge, edge, edge, red, red]); top.position.set(DX, S + 0.02 + DH + (0.025 - DH) / 2, D / 2 - 0.01); bb.add(top);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), plain('dark', { color: 0x0c0806, roughness: 1 })); dark.position.set(DX, S + 0.02 + DH / 2, D / 2 - 0.021); bb.add(dark);
  g.add(bb);
  // ---- the boxes: the brood box in cream, the honey super in mint, a queen excluder's galvanised rim between
  body.add(hiveBox(S + B, BR, 0xeadcb6, 21, false));
  const ex = galvMat('excluder', W, 0.01, 31);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(W + 0.006, 0.008, 0.016), ex); a.position.set(0, S + B + BR + 0.004, s * (D / 2 - 0.006)); body.add(a);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, D - 0.02), ex); c2.position.set(s * (W / 2 - 0.006), S + B + BR + 0.004, 0); body.add(c2);
  }
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, D - 0.03), std('excluder:grid', () => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const x = cv.getContext('2d')!;
    x.fillStyle = '#20180e'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d4d8d8'; for (let i = 0; i < 128; i += 4) x.fillRect(i, 0, 1, 128); x.fillRect(0, 0, 128, 2); x.fillRect(0, 63, 128, 2);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
  }, { metalness: 0.4, roughness: 0.4 }));
  grid.rotation.x = -L; grid.position.y = S + B + BR + 0.005; body.add(grid);
  body.add(hiveBox(S + B + BR + 0.008, SU, 0xb2d6ba, 41, !exhibit));
  g.add(body);
  // ---- the second super (the Honey Super node): pale blue, stacked under the lid
  super2.add(hiveBox(HV.supTop + 0.008, SU, 0xb8cfe6, 61, true));
  super2.visible = false;
  g.add(super2);
  // ---- the lid: a pine inner cover with its oval feed hole, a galvanised telescoping roof that hangs over the top box
  const RW = W + 0.054, RD = D + 0.054, RT = HV.cover + 0.034, RB = -0.04;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(W, HV.cover, D), [edge, edge, edge, std('lid:under', () => pineTex(W, D, 71, 0.18)), edge, edge]);
  cover.position.y = HV.cover / 2; lid.add(cover);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), plain('dark', { color: 0x0c0806, roughness: 1 })); hole.scale.set(1.8, 1, 1); hole.rotation.x = L; hole.position.y = -0.0005; lid.add(hole);
  const core = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.008, RT - HV.cover, RD - 0.008), std('lid:core', () => pineTex(RW, RD, 72, 0.05)));
  core.position.y = HV.cover + (RT - HV.cover) / 2 - 0.001; lid.add(core);
  const sheet = galvMat('roof', RW, RD, 81, 10), skin = galvMat('skirt', RW, RT - RB, 82, 4), skinS = galvMat('skirtS', RD, RT - RB, 83, 4);
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.003, RD), [skin, skin, sheet, skin, skin, skin]); roofTop.position.y = RT + 0.0015; lid.add(roofTop);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(RW, RT - RB, 0.002), skin); f.position.set(0, (RT + RB) / 2, s * (RD / 2 - 0.001)); lid.add(f);
    const sd = new THREE.Mesh(new THREE.BoxGeometry(0.002, RT - RB, RD), skinS); sd.position.set(s * (RW / 2 - 0.001), (RT + RB) / 2, 0); lid.add(sd);
  }
  const lb = new FacetBuilder();
  // the roof's rolled edge and a little brass tag riveted to its front
  for (const s of [-1, 1]) { lb.add('metal', cbox(RW + 0.004, 0.006, 0.006, 0.002), 0xe8ecec, at(0, RB + 0.003, s * (RD / 2 + 0.001))); lb.add('metal', cbox(0.006, 0.006, RD + 0.004, 0.002), 0xe8ecec, at(s * (RW / 2 + 0.001), RB + 0.003, 0)); }
  lb.add('brass', cbox(0.06, 0.03, 0.003, 0.001), 0xffffff, at(-0.12, (RT + RB) / 2, RD / 2 + 0.002));
  for (const s of [-1, 1]) lb.add('chrome', bolt(0.003, 0.002), 0xd8dcdc, at(-0.12 + s * 0.024, (RT + RB) / 2, RD / 2 + 0.004, L));
  lid.add(lb.build(M));
  lid.position.y = HV.supTop + 0.008;
  g.add(lid);
  // ---- the feeder on the landing board: a pine tray with a film of syrup and floats, a glass jar upside down on two
  // cleats over it (a perforated lid at its mouth, the syrup column in it is the colony's food)
  const FX = -0.15, FZ = D / 2 + 0.056, TY = S + 0.02, TW = 0.12, TD = 0.092, TH = 0.03;
  const tray = new THREE.Group();
  const tw = std('tray:wall', () => pineTex(0.12, 0.03, 101, 0.12));
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, 0.008), [edge, edge, edge, edge, tw, tw]); a.position.set(FX, TY + TH / 2, FZ + s * (TD / 2 - 0.004)); tray.add(a);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.008, TH, TD - 0.016), [tw, tw, edge, edge, edge, edge]); c2.position.set(FX + s * (TW / 2 - 0.004), TY + TH / 2, FZ); tray.add(c2);
  }
  const tfl = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.016, 0.006, TD - 0.016), std('tray:floor', () => pineTex(0.1, 0.08, 102, 0.3))); tfl.position.set(FX, TY + 0.003, FZ); tray.add(tfl);
  const film = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.016, TD - 0.016), hiveMats().syrup); film.rotation.x = -L; film.position.set(FX, TY + 0.009, FZ); film.renderOrder = 2; tray.add(film);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.003, 0.006), edge); f.position.set(FX + (i % 2 ? 0.006 : -0.006), TY + 0.0105, FZ - 0.03 + i * 0.02); f.rotation.y = (rnd(i) - 0.5) * 0.3; tray.add(f); }
  for (const s of [-1, 1]) { const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, TD - 0.016), edge); c2.position.set(FX + s * 0.03, TY + TH + 0.004, FZ); tray.add(c2); }
  g.add(tray);
  const JR = 0.042, JH = 0.13, JY = TY + TH + 0.008;
  const jg = new THREE.Group();
  const lidRing = new THREE.Mesh(new THREE.LatheGeometry([[JR * 0.8, 0], [JR * 0.86, 0], [JR * 0.86, 0.016], [JR * 0.8, 0.018]].map(([r, y]) => new THREE.Vector2(r, y)), 24), plain('galvRing', { color: 0xdfe4e6, metalness: 0.6, roughness: 0.3 }));
  jg.add(lidRing);
  const holes = new THREE.Mesh(new THREE.CircleGeometry(JR * 0.8, 24), std('lid:holes', lidTex, { metalness: 0.5, roughness: 0.38 })); holes.rotation.x = L; holes.position.y = 0.001; jg.add(holes);
  const jbody = new THREE.Mesh(new THREE.LatheGeometry([[JR * 0.8, 0.012], [JR * 0.8, 0.026], [JR * 0.95, 0.034], [JR, 0.044], [JR, JH - 0.008], [JR * 0.94, JH], [0.001, JH + 0.002]].map(([r, y]) => new THREE.Vector2(r, y)), 28), glassMat());
  jbody.renderOrder = 3; jg.add(jbody);
  const jbase = new THREE.Mesh(new THREE.CylinderGeometry(JR * 0.93, JR * 0.96, 0.006, 28), glassRimMat()); jbase.position.y = JH - 0.003; jbase.renderOrder = 3; jg.add(jbase);
  for (const y of [0.018, 0.024]) { const th = new THREE.Mesh(new THREE.TorusGeometry(JR * 0.81, 0.0012, 4, 28), glassRimMat()); th.rotation.x = L; th.position.y = y; jg.add(th); }
  jg.position.set(FX, JY, FZ);
  g.add(jg);
  const syrup = new THREE.Group();
  const sg = new THREE.CylinderGeometry(JR * 0.94, JR * 0.94, JH - 0.05, 28); sg.translate(0, (JH - 0.05) / 2, 0);
  const sm = new THREE.Mesh(sg, hiveMats().syrup); sm.renderOrder = 2; syrup.add(sm);
  syrup.position.set(FX, JY + 0.036, FZ);
  g.add(syrup);
  // ---- the needles: the scale (honey), the colony gauge on its post (health green, mood amber)
  const needle = new THREE.Group();
  const nb = new FacetBuilder();
  nb.add('paint', cbox(0.004, 0.05, 0.003, 0.001), 0xb8261c, at(0, 0.022, 0));
  nb.add('brass', prism(0.006, 0.006, 8), 0xffffff, at(0, 0, 0, L));
  needle.add(nb.build(M, { cast: false }));
  needle.position.set(0, 0.21, 0.364);
  g.add(needle);
  const gauge = new FacetBuilder();
  const GX = 0.36, GY = S + 0.34, GZ = 0.2;
  gauge.add('paint', cbox(0.026, 0.34, 0.026, 0.004), 0x7a9a6a, at(GX, S + 0.17, GZ));
  gauge.add('brass', lathe([[0, 0], [0.06, 0], [0.062, 0.01], [0.055, 0.024], [0, 0.024]], 20), 0xffffff, at(GX, GY, GZ + 0.014, L));
  gauge.add('enamel', prism(0.051, 0.004, 20), 0xfaf4e4, at(GX, GY, GZ + 0.036, L));
  for (let i = 0; i < 9; i++) {
    const a = -2.0 + i * 0.25;
    gauge.add('paint', cbox(0.008, 0.006, 0.002, 0.001), i < 2 ? 0xc0301e : 0x4a9a3a, at(GX + Math.sin(a) * 0.04, GY + Math.cos(a) * 0.04, GZ + 0.039, 0, 0, -a));
    const a2 = 2.0 - i * 0.25;
    gauge.add('paint', cbox(0.008, 0.006, 0.002, 0.001), i < 2 ? 0xc0301e : 0xe0a020, at(GX + Math.sin(a2) * 0.04, GY + Math.cos(a2) * 0.04, GZ + 0.039, 0, 0, -a2));
  }
  g.add(gauge.build(M));
  const mkNeedle = (col: number) => {
    const n = new THREE.Group(), q = new FacetBuilder();
    q.add('paint', cbox(0.0035, 0.038, 0.002, 0.001), col, at(0, 0.017, 0));
    q.add('brass', prism(0.005, 0.005, 8), 0xffffff, at(0, 0, 0, L));
    n.add(q.build(M, { cast: false }));
    n.position.set(GX, GY, GZ + 0.042);
    g.add(n);
    return n;
  };
  const health = mkNeedle(0x2a6a2a), mood = mkNeedle(0x8a5a10);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !exhibit && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
  const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  return {
    g, lid, body, super2, syrup, needle, health, mood,
    door: v3(DX, S + 0.026, D / 2 + 0.02), feeder: v3(FX + 0.03, TY + 0.016, FZ + 0.025),
    landing: [v3(-0.07, S + 0.021, D / 2 + 0.006), v3(0.3, 0, 0), v3(0, 0, 0.1)],
    tray: [v3(FX - 0.05, TY + 0.0105, FZ - 0.036), v3(0.1, 0, 0), v3(0, 0, 0.072)],
  };
}
/** the closed hive alone (the lattice's exhibit for the Apiary node, and its preview) */
export function hiveModel(mats: FMats): THREE.Object3D {
  const h = buildHive(mats, true);
  const s = new THREE.Group(); s.add(h.g); s.scale.setScalar(1.3);
  return s;
}

// ================================================================== the bees
/** body ~5 cm at 1: a bumble bee ~2.3 cm (worker size, a little over for readability) */
export const BEE_S = 0.46;
function colorize(g: THREE.BufferGeometry, col: number | ((p: THREE.Vector3) => number)): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  const p = ng.attributes.position as THREE.BufferAttribute, out = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.setHex(typeof col === 'number' ? col : col(v)); out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(out, 3));
  if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  if (!ng.attributes.normal) ng.computeVertexNormals();
  for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) ng.deleteAttribute(k);
  return ng;
}
/** a tapered segment from a to b */
function seg(a: V3, b: V3, r0: number, r1: number, sides = 5): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, l, sides, 1);
  g.translate(0, l / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a[0], a[1], a[2]);
  return g;
}
function beeGeos(): { core: THREE.BufferGeometry; fuzz: THREE.BufferGeometry; wing: THREE.BufferGeometry } {
  // Bombus banding by position along the body (the pile shell matches the core under it):
  // thorax: a gold collar, black behind it; abdomen: a gold band, black, a buff-white tail
  const GOLD = 0xd6a020, GOLD2 = 0xc89418, BLACK = 0x15100c, TAIL = 0xdcd0b4;
  const band = (p: THREE.Vector3, part: 'abd' | 'thx'): number => {
    if (part === 'thx') { const t = (p.z - 0.005) / 0.012; return t > 0.25 ? GOLD : BLACK; }
    const t = (p.z + 0.012) / 0.0205;
    return t > 0.4 ? GOLD2 : t > -0.6 ? BLACK : TAIL;
  };
  const sph = (r: V3, p: V3, segs = 12, rings = 9) => { const g = new THREE.SphereGeometry(1, segs, rings); g.scale(...r); g.translate(...p); return g; };
  const abd = (k: number) => sph([0.0125 * k, 0.0112 * k, 0.0175 * k], [0, -0.0015, -0.012]);
  const thx = (k: number) => sph([0.0108 * k, 0.0102 * k, 0.0098 * k], [0, 0.0015, 0.005]);
  const parts: THREE.BufferGeometry[] = [colorize(abd(1), (p) => band(p, 'abd')), colorize(thx(1), (p) => band(p, 'thx')), colorize(sph([0.0068, 0.0064, 0.006], [0, -0.0005, 0.0165], 10, 7), 0x1c1712)];
  const LEG = 0x1a140f, POL = 0xf09018;
  for (const s of [-1, 1]) {
    parts.push(colorize(sph([0.0024, 0.0042, 0.003], [s * 0.0048, 0.0006, 0.0185], 6, 5), 0x060504));
    // antennae: a scape up and forward, an elbow, the flagellum out
    parts.push(colorize(seg([s * 0.0022, 0.002, 0.021], [s * 0.004, 0.0068, 0.0262], 0.0007, 0.0006, 4), LEG));
    parts.push(colorize(seg([s * 0.004, 0.0068, 0.0262], [s * 0.0072, 0.0052, 0.0335], 0.0006, 0.0005, 4), LEG));
    // three legs: femur out and down, tibia back and down, the tarsus; the hind tibia broad with its pollen load
    const legs: [number, number, number][] = [[0.009, 0.004, 0.006], [0.004, -0.001, 0.0], [-0.002, -0.009, -0.006]];
    legs.forEach(([z0, z1, z2], k) => {
      const hip: V3 = [s * 0.0058, -0.0062, z0], knee: V3 = [s * (0.0135 + k * 0.0015), -0.0075, z1], ank: V3 = [s * (0.0158 + k * 0.0018), -0.0138, z2], toe: V3 = [s * (0.0172 + k * 0.002), -0.0158, z2 - 0.0035 - k * 0.002];
      parts.push(colorize(seg(hip, knee, 0.0014, 0.0011), LEG));
      parts.push(colorize(seg(knee, ank, k === 2 ? 0.0022 : 0.0011, k === 2 ? 0.0019 : 0.0008), LEG));
      parts.push(colorize(seg(ank, toe, 0.0007, 0.0005, 4), LEG));
      if (k === 2) parts.push(colorize(sph([0.0032, 0.0034, 0.0042], [(knee[0] + ank[0]) / 2 + s * 0.0008, (knee[1] + ank[1]) / 2, (knee[2] + ank[2]) / 2], 8, 6), (p) => (p.y > -0.011 ? 0xf8a828 : POL)));
    });
  }
  const core = mergeGeometries(parts)!;
  const fuzz = mergeGeometries([colorize(sph([0.0125 * 1.14, 0.0112 * 1.14, 0.0175 * 1.03], [0, -0.0015, -0.012]), (p) => band(p, 'abd')), colorize(thx(1.16), (p) => band(p, 'thx')), colorize(sph([0.0072, 0.007, 0.0058], [0, 0.0012, 0.0158], 10, 7), 0x2a2018)])!;
  // the pile's UVs: the hair texture wrapped round the body several times so each hair is a hair
  const fp = fuzz.attributes.position as THREE.BufferAttribute, fu = fuzz.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i); fu.setXY(i, (Math.atan2(y, x) / (Math.PI * 2) + 0.5) * 4, z * 140); }
  const wing = new THREE.PlaneGeometry(0.031, 0.0155); wing.rotateX(-L); wing.translate(0.0155, 0, -0.0015);
  return { core, fuzz, wing };
}
interface Bee { p: THREE.Vector3; v: THREE.Vector3; tgt: number; mode: 'in' | 'fly' | 'hover'; t: number; ph: number; spd: number; seed: number }
interface Crawler { surf: number; u: number; v: number; a: number; ph: number; on: boolean }
/** a rectangle bees crawl on: origin corner, the two edge vectors, its normal */
export interface Surf { o: THREE.Vector3; u: THREE.Vector3; v: THREE.Vector3; n: THREE.Vector3; on: boolean }
export class Swarm {
  group = new THREE.Group();
  /** the points bees fly between: [0] the door, the rest flowers, the feeder, the room's air, the frame on the stand */
  targets: { p: THREE.Vector3; w: number; r: number }[] = [];
  surfs: Surf[] = [];
  /** how many are out, how calm (smoke: slower, steadier), a point they mob when a frame comes out cold */
  want = 20; calm = 0; mob: THREE.Vector3 | null = null;
  private bees: Bee[] = [];
  private crawlers: Crawler[] = [];
  private core: THREE.InstancedMesh; private fuzz: THREE.InstancedMesh; private wings: THREE.InstancedMesh;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private s = new THREE.Vector3(); private e = new THREE.Euler(); private e2 = new THREE.Euler(0, 0, 0, 'YXZ'); private v = new THREE.Vector3(); private w = new THREE.Vector3();
  private wm = new THREE.Matrix4(); private wr = new THREE.Matrix4(); private flipX = new THREE.Matrix4().makeScale(-1, 1, 1); private mc = new THREE.Matrix4(); private right = new THREE.Vector3(); private fwd = new THREE.Vector3();
  private z = new THREE.Vector3(0, 0, 1);
  /** crawlers by surface: the pattern repeats (0 the landing board, 1 a frame out, 2 the tray, 3 a frame on the perch) */
  constructor(private max = 64, crawlN = 14, pattern = [0, 0, 1]) {
    const G = beeGeos(), M = hiveMats(), N = max + crawlN;
    this.core = new THREE.InstancedMesh(G.core, M.furCore, N);
    this.fuzz = new THREE.InstancedMesh(G.fuzz, M.fur, N);
    this.wings = new THREE.InstancedMesh(G.wing, M.wing, N * 2);
    for (const im of [this.core, this.fuzz, this.wings]) { im.frustumCulled = false; im.count = 0; }
    this.core.castShadow = true;
    this.wings.renderOrder = 4;
    this.group.add(this.core, this.fuzz, this.wings);
    for (let i = 0; i < max; i++) this.bees.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), tgt: 0, mode: 'in', t: rnd(i) * 3, ph: rnd(i * 7) * 6.28, spd: 0.3 + rnd(i * 3) * 0.24, seed: i });
    for (let i = 0; i < crawlN; i++) this.crawlers.push({ surf: pattern[i % pattern.length], u: rnd(i * 5), v: rnd(i * 9), a: rnd(i * 2) * 6.28, ph: rnd(i) * 6, on: true });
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
  /** scatter the flyers over their targets at once (screenshots, the room opening mid-day) */
  scatter() {
    let out = 0;
    for (let i = 0; i < this.bees.length && out < this.want; i++) {
      const b = this.bees[i];
      b.tgt = this.pick({ ...b, tgt: 0 });
      const T = this.targets[b.tgt]; if (!T) continue;
      b.mode = Math.random() < 0.55 ? 'hover' : 'fly'; b.t = 0.5 + Math.random() * 3;
      b.p.copy(T.p).add(this.jitter(i, T.r * (0.6 + Math.random()), Math.random() * 20, this.v));
      if (b.mode === 'fly') b.p.lerp(this.targets[0].p, Math.random() * 0.6);
      b.v.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(0.3);
      out++;
    }
  }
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
        if (b.t <= 0 && out < this.want && i < this.want + 6) { b.mode = 'fly'; b.p.copy(door).add(this.v.set((Math.random() - 0.5) * 0.06, 0, 0.01)); b.v.set((Math.random() - 0.5) * 0.2, 0.25, 0.3); b.tgt = this.pick({ ...b, tgt: 0 }); }
        else continue;
      }
      const T = this.mob && i % 3 === 0 ? { p: this.mob, r: 0.18 } : this.targets[b.tgt] ?? this.targets[0];
      const goal = this.w.copy(T.p).add(this.jitter(i, b.mode === 'hover' ? T.r * 0.7 : T.r, t * (0.6 + this.calm * -0.3) + b.seed, this.v));
      const d = goal.sub(b.p), dl = d.length();
      if (b.mode === 'fly') {
        d.normalize().multiplyScalar(b.spd * sp * Math.min(1, 0.4 + dl * 2));
        // a bumbling wobble across the line
        d.x += Math.sin(t * 5.3 + b.ph) * 0.08 * sp; d.y += Math.sin(t * 4.1 + b.ph * 2) * 0.06 * sp; d.z += Math.cos(t * 4.7 + b.ph) * 0.08 * sp;
        b.v.lerp(d, 1 - Math.exp(-dt * 3.2));
        // at the door a bee lands and walks straight in (no queue in the air); at a flower or the feeder it lingers
        if (dl < Math.max(0.04, T.r * 0.5)) { b.mode = 'hover'; b.t = b.tgt === 0 ? 0.15 + Math.random() * 0.25 : 0.8 + Math.random() * 3.5; }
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
      this.q.multiply(this.q2.setFromEuler(this.e.set(-0.25, 0, Math.sin(t * 3 + b.ph) * 0.25)));
      this.m.compose(b.p, this.q, this.s.setScalar(BEE_S));
      this.core.setMatrixAt(n, this.m); this.fuzz.setMatrixAt(n, this.m);
      const flap = Math.sin(t * 95 + b.ph) * 0.9;
      for (const s of [-1, 1]) {
        this.wm.makeTranslation(s * 0.003, 0.0122, 0.004).multiply(this.wr.makeRotationFromEuler(this.e.set(0, s * -0.35, s * (0.35 + flap))));
        if (s < 0) this.wm.multiply(this.flipX);
        this.wings.setMatrixAt(n * 2 + (s < 0 ? 0 : 1), this.mc.copy(this.m).multiply(this.wm));
      }
      n++;
    }
    // crawlers: slow walks on the landing board, the tray and the frames out of the hive, wings folded on their backs
    for (const c of this.crawlers) {
      const S = this.surfs[c.surf];
      if (!S || !S.on) continue;
      const go = Math.sin(t * 0.7 + c.ph) > -0.2 ? 1 : 0;
      c.a += (Math.sin(t * 0.9 + c.ph * 3) * 1.4) * dt;
      c.u += Math.cos(c.a) * 0.018 * go * dt / Math.max(0.05, S.u.length()); c.v += Math.sin(c.a) * 0.018 * go * dt / Math.max(0.05, S.v.length());
      if (c.u < 0.04 || c.u > 0.96) { c.a = Math.PI - c.a; c.u = Math.min(0.96, Math.max(0.04, c.u)); }
      if (c.v < 0.04 || c.v > 0.96) { c.a = -c.a; c.v = Math.min(0.96, Math.max(0.04, c.v)); }
      const p = this.w.copy(S.o).addScaledVector(S.u, c.u).addScaledVector(S.v, c.v).addScaledVector(S.n, 0.0156 * BEE_S);
      const fwd = this.fwd.copy(S.u).normalize().multiplyScalar(Math.cos(c.a)).addScaledVector(this.v.copy(S.v).normalize(), Math.sin(c.a)).normalize();
      const right = this.right.crossVectors(S.n, fwd).normalize();
      this.m.makeBasis(right, S.n, fwd).setPosition(p);
      this.m.scale(this.s.setScalar(BEE_S));
      this.core.setMatrixAt(n, this.m); this.fuzz.setMatrixAt(n, this.m);
      for (const s of [-1, 1]) {
        this.wm.makeTranslation(s * 0.0018, 0.0136, 0.003).multiply(this.wr.makeRotationFromEuler(this.e2.set(s * 0.32, L - s * (0.2 + Math.sin(t * 2 + c.ph) * 0.04), -0.15)));
        this.wings.setMatrixAt(n * 2 + (s < 0 ? 0 : 1), this.mc.copy(this.m).multiply(this.wm));
      }
      n++;
    }
    this.core.count = n; this.fuzz.count = n; this.wings.count = n * 2;
    this.core.instanceMatrix.needsUpdate = true; this.fuzz.instanceMatrix.needsUpdate = true; this.wings.instanceMatrix.needsUpdate = true;
  }
  /** how many are flying right now (for the hum's loudness) */
  get out() { let n = 0; for (const b of this.bees) if (b.mode !== 'in') n++; return n; }
}

// ================================================================== the flowers
let leafM: Record<'lav' | 'clover' | 'fox', THREE.MeshStandardMaterial> | null = null;
function leafMats() {
  if (!leafM) {
    const mk = (k: 'lav' | 'clover' | 'fox') => new THREE.MeshStandardMaterial({ map: leafTex(k), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.72, metalness: 0 });
    leafM = { lav: mk('lav'), clover: mk('clover'), fox: mk('fox') };
  }
  return leafM;
}
/** a leaf card: base at the origin, up its length, leant out by tilt and turned by yaw, then moved to p */
function leaf(w: number, l: number, p: V3, yaw: number, tilt: number, tint: number, curl = 0): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, l, 1, 2);
  const pp = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) + l / 2; pp.setY(i, y); pp.setZ(i, curl * (y / l) * (y / l) * l); }
  g.rotateX(tilt); g.rotateY(yaw); g.translate(...p);
  return colorize(g, tint);
}
function stem(pts: V3[], r: number, col: number, radial = 4): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return colorize(new THREE.TubeGeometry(curve, Math.max(2, pts.length * 2), r, radial, false), col);
}
const LAV = [0x7a58b8, 0x8a66c8, 0x6a4aa4, 0x9a7cd4];
/** a lavender spike from the origin up: whorls of tiny florets, smaller toward the tip, the calyces grey-violet */
function lavSpike(len: number, seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [stem([[0, 0, 0], [0, len, 0]], 0.0012, 0x6a6a88, 3)];
  const n = 7;
  for (let j = 0; j < n; j++) {
    const y = len * (j / (n - 1)) * 0.95 + 0.002, k = 1 - j / n * 0.45, m = j === n - 1 ? 3 : 6;
    for (let a = 0; a < m; a++) {
      const ang = a / m * Math.PI * 2 + j * 0.7 + seed, r = 0.0034 * k;
      const f = new THREE.IcosahedronGeometry(0.0024 * k, 0); f.translate(Math.cos(ang) * r, y + (a % 2) * 0.0015, Math.sin(ang) * r);
      parts.push(colorize(f, a % 3 === 0 ? 0x5a4a74 : LAV[Math.floor(rnd(seed * 9 + j * 7 + a) * LAV.length)]));
    }
  }
  return mergeGeometries(parts)!;
}
/** a red clover head: an egg of florets pointing out and up, pink fading pale at the foot; a pair of leaflets under it */
function cloverHead(seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const e = Math.acos(1 - (i + 0.5) / N * 1.7), a = i * 2.39996 + seed;
    const dir = new THREE.Vector3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a));
    const f = new THREE.ConeGeometry(0.0021, 0.0095, 4); f.translate(0, 0.0048, 0);
    f.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    f.translate(dir.x * 0.0068, 0.009 + dir.y * 0.0082, dir.z * 0.0068);
    const low = dir.y < -0.1;
    parts.push(colorize(f, low ? 0xe6b8d0 : rnd(seed + i) < 0.35 ? 0xc4407e : rnd(seed * 3 + i) < 0.5 ? 0xd85a96 : 0xe878ac));
  }
  return mergeGeometries(parts)!;
}
/** a foxglove spike from the origin up: bells down one side, deep pink below to pale above, buds at the tip;
 *  each bell's mouth is pale and freckled */
function foxSpike(len: number, seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const n = 14;
  const bell = new THREE.LatheGeometry([[0.0035, 0.034], [0.006, 0.028], [0.0085, 0.016], [0.0105, 0.006], [0.0125, 0.0015], [0.0135, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  bell.translate(0, -0.034, 0);
  for (let b = 0; b < n; b++) {
    const t = b / (n - 1), y = len * (0.05 + t * 0.9), a = (b * 2.1 + seed) % 2.4 - 1.2;
    if (t > 0.8) { const bud = new THREE.SphereGeometry(0.004 * (1.3 - t), 6, 5); bud.translate(Math.sin(a) * 0.006, y, Math.cos(a) * 0.006); parts.push(colorize(bud, t > 0.9 ? 0x8ab060 : 0xd890b8)); continue; }
    const s = 1 - t * 0.35, dir = new THREE.Vector3(Math.sin(a) * 0.7, -0.62, Math.cos(a) * 0.7).normalize();
    const g = bell.clone(); g.scale(s, s, s);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir));
    const hang = new THREE.Vector3(Math.sin(a) * 0.006, y, Math.cos(a) * 0.006);
    g.translate(hang.x, hang.y, hang.z);
    const deep = t < 0.35 ? 0xb83c80 : t < 0.6 ? 0xcc5a96 : 0xdc80b0;
    const tip = hang.clone().addScaledVector(dir, 0.034 * s);
    parts.push(colorize(g, (p) => { const d = p.distanceTo(tip); return d < 0.004 * s ? (rnd(p.x * 9e4 + p.y * 7e4) < 0.3 ? 0x7a2a50 : 0xf6e2ee) : deep; }));
    parts.push(stem([[0, y + 0.002, 0], [hang.x * 0.6, y + 0.003, hang.z * 0.6], [hang.x, y, hang.z]], 0.0008, 0x6a9a48, 3));
  }
  return mergeGeometries(parts)!;
}
export interface Bed { g: THREE.Group; heads: { o: THREE.Object3D; k: number }[]; visit: THREE.Vector3[] }
/** a slatted pine potting bench along local X with two rows of terracotta pots: foxgloves and lavender at the back,
 *  clover and lavender at the front; a watering can and stacked pots on the shelf under it */
export function buildBed(base: FMats, len: number): Bed {
  const M = apiaryMats(base), HM = hiveMats(), LM = leafMats();
  const g = new THREE.Group();
  const b = new FacetBuilder();
  const TY = 0.62, TD = 0.5;
  for (const x of [-len / 2 + 0.06, len / 2 - 0.06, 0]) for (const z of [-TD / 2 + 0.04, TD / 2 - 0.04]) b.add('wood', cbox(0.05, TY - 0.03, 0.05, 0.004), 0xe2c69a, at(x, (TY - 0.03) / 2, z));
  for (const z of [-TD / 2 + 0.04, TD / 2 - 0.04]) b.add('wood', cbox(len - 0.04, 0.07, 0.024, 0.003), 0xdcbe90, at(0, TY - 0.07, z + (z > 0 ? 0.012 : -0.012)), { grain: 'x' });
  for (let i = 0; i < 5; i++) b.add('wood', cbox(len, 0.022, 0.088, 0.003), i % 2 ? 0xe8cea4 : 0xe2c498, at(0, TY - 0.011, -TD / 2 + 0.05 + i * 0.1), { grain: 'x' });
  for (let i = 0; i < 4; i++) b.add('wood', cbox(len - 0.1, 0.018, 0.09, 0.003), 0xdcc094, at(0, 0.17, -TD / 2 + 0.07 + i * 0.12), { grain: 'x' });
  for (const x of [-len / 2 + 0.06, len / 2 - 0.06]) b.add('wood', cbox(0.03, 0.05, TD - 0.06, 0.003), 0xd0b080, at(x, 0.15, 0));
  for (const x of [-len / 2 + 0.06, 0, len / 2 - 0.06]) for (const z of [-TD / 2 + 0.06, TD / 2 - 0.06]) b.add('chrome', bolt(0.005, 0.004), 0xc8ccd0, at(x, TY - 0.06, z + (z > 0 ? 0.026 : -0.026), L));
  // a galvanised watering can on the shelf: a drum, a long spout with its rose, a hooped handle
  const wx = len / 2 - 0.32;
  b.add('metal', lathe([[0, 0], [0.085, 0], [0.088, 0.01], [0.088, 0.2], [0.08, 0.215], [0, 0.215]], 18), 0xe6eaea, at(wx, 0.18, 0.02));
  for (const y of [0.2, 0.38]) b.add('metal', lathe([[0.089, 0], [0.091, 0.004], [0.089, 0.008]], 18), 0xc8d0d0, at(wx, y, 0.02));
  b.add('metal', lathe([[0.012, 0], [0.01, 0.34], [0.006, 0.36]], 8), 0xdde2e2, at(wx - 0.07, 0.22, 0.02, 0, 0, 0.95));
  b.add('metal', lathe([[0.006, 0], [0.022, 0.03], [0.024, 0.04], [0, 0.042]], 10), 0xd0d6d6, at(wx - 0.36, 0.43, 0.02, 0, 0, 0.95));
  b.add('metal', lathe([[0.01, 0], [0.01, 0.005]], 8), 0xb8c0c0, at(wx, 0.395, 0.02));
  g.add(b.build(M));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 6, 18, Math.PI * 1.1), M.metal);
  const hcol = new Float32Array((handle.geometry.attributes.position as THREE.BufferAttribute).count * 3).fill(0.88); handle.geometry.setAttribute('color', new THREE.BufferAttribute(hcol, 3));
  handle.position.set(wx + 0.01, 0.4, 0.02); handle.rotation.set(0, 0, -0.3); handle.castShadow = true; g.add(handle);
  // the pots: terracotta, thrown rings and a salt bloom, a lip; dark crumbly soil
  const clay = clayTex(7); clay.repeat.set(3, 1);
  const potM = new THREE.MeshStandardMaterial({ map: clay, roughness: 0.86, metalness: 0 });
  const soil = soilTex(); soil.repeat.set(2, 2);
  const soilM = new THREE.MeshStandardMaterial({ map: soil, roughness: 1, metalness: 0 });
  const pot = (x: number, z: number, r: number, h: number, y = TY): number => {
    const prof: [number, number][] = [[0.001, 0], [r * 0.64, 0], [r * 0.67, 0.005], [r * 0.86, h * 0.78], [r * 0.9, h * 0.8], [r, h * 0.83], [r, h * 0.98], [r * 0.97, h], [r * 0.9, h], [r * 0.88, h * 0.95], [r * 0.86, h * 0.86]];
    const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([a, c2]) => new THREE.Vector2(a, c2)), 18), potM);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const s = new THREE.Mesh(new THREE.CircleGeometry(r * 0.87, 16), soilM); s.rotation.x = -L; s.position.set(x, y + h * 0.88, z); s.receiveShadow = true; g.add(s);
    return y + h * 0.88;
  };
  // the empty pots stacked on the shelf
  for (let i = 0; i < 3; i++) pot(-len / 2 + 0.3, 0.02, 0.08, 0.12, 0.18 + i * 0.03);
  const heads: Bed['heads'] = [], visit: THREE.Vector3[] = [];
  const leafG: Record<'lav' | 'clover' | 'fox', THREE.BufferGeometry[]> = { lav: [], clover: [], fox: [] };
  const stems: THREE.BufferGeometry[] = [];
  const head = (geo: THREE.BufferGeometry, p: THREE.Vector3, k: number, vis: THREE.Vector3 | null, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, HM.petal);
    o.position.copy(p); o.rotation.set(rx, ry, rz); o.userData.rz = rz;
    o.castShadow = true;
    g.add(o); heads.push({ o, k });
    if (vis) visit.push(vis);
  };
  const lavender = (x: number, z: number, i: number) => {
    const y = pot(x, z, 0.085, 0.13);
    for (let l = 0; l < 46; l++) { const a = rnd(i * 31 + l) * Math.PI * 2, r = rnd(i * 17 + l) * 0.05; leafG.lav.push(leaf(0.012, 0.06 + rnd(l + i) * 0.03, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], -a + L, 0.25 + r * 9 + rnd(l * 3) * 0.3, rnd(l * 7) < 0.5 ? 0xffffff : 0xe0e8dc, 0.2)); }
    for (let s = 0; s < 9; s++) {
      const a = s / 9 * Math.PI * 2 + rnd(i * 5) * 2, lean = 0.12 + rnd(i * 13 + s) * 0.16, h = 0.24 + rnd(i * 7 + s) * 0.1;
      const top: V3 = [x + Math.cos(a) * Math.sin(lean) * h, y + Math.cos(lean) * h, z + Math.sin(a) * Math.sin(lean) * h];
      stems.push(stem([[x + Math.cos(a) * 0.01, y, z + Math.sin(a) * 0.01], [x + Math.cos(a) * Math.sin(lean) * h * 0.45, y + h * 0.5, z + Math.sin(a) * Math.sin(lean) * h * 0.45], top], 0.0013, 0x8aa07a, 3));
      const tp = new THREE.Vector3(...top);
      head(lavSpike(0.05 + rnd(s + i) * 0.02, i * 9 + s), tp, rnd(i * 3 + s), s % 2 ? null : tp.clone().add(new THREE.Vector3(0, 0.03, 0)), Math.sin(a) * lean, 0, -Math.cos(a) * lean);
    }
  };
  const clover = (x: number, z: number, i: number) => {
    const y = pot(x, z, 0.075, 0.11);
    for (let l = 0; l < 16; l++) {
      const a = rnd(i * 23 + l) * Math.PI * 2, r = 0.012 + rnd(i * 11 + l) * 0.05, ly = y + 0.03 + rnd(l * 5 + i) * 0.05;
      const tip: V3 = [x + Math.cos(a) * r, ly, z + Math.sin(a) * r];
      stems.push(stem([[x + Math.cos(a) * 0.006, y, z + Math.sin(a) * 0.006], [x + Math.cos(a) * r * 0.6, ly + 0.01, z + Math.sin(a) * r * 0.6], tip], 0.0011, 0x5a8a3a, 3));
      leafG.clover.push(leaf(0.05, 0.05, [tip[0], tip[1] - 0.001, tip[2]], -a + L, 1.25 + rnd(l) * 0.2, rnd(l * 3 + i) < 0.4 ? 0xe8f0e0 : 0xffffff));
    }
    for (let s = 0; s < 6; s++) {
      const a = s / 6 * Math.PI * 2 + rnd(i * 3) * 2, r = 0.015 + rnd(i * 5 + s) * 0.035, h = 0.1 + rnd(i * 9 + s) * 0.08;
      const top: V3 = [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
      stems.push(stem([[x + Math.cos(a) * 0.006, y, z + Math.sin(a) * 0.006], [x + Math.cos(a) * r * 0.5, y + h * 0.6, z + Math.sin(a) * r * 0.5], top], 0.0013, 0x5a8a3a, 3));
      leafG.clover.push(leaf(0.03, 0.03, [top[0], top[1] - 0.004, top[2]], a, 1.1, 0xffffff));
      const tp = new THREE.Vector3(...top);
      head(cloverHead(i * 7 + s), tp, rnd(i * 5 + s), tp.clone().add(new THREE.Vector3(0, 0.03, 0)));
    }
  };
  const foxglove = (x: number, z: number, i: number) => {
    const y = pot(x, z, 0.1, 0.15);
    for (let l = 0; l < 11; l++) { const a = l / 11 * Math.PI * 2 + rnd(i) * 2; leafG.fox.push(leaf(0.075, 0.14 + rnd(l + i * 3) * 0.05, [x + Math.cos(a) * 0.012, y, z + Math.sin(a) * 0.012], -a + L, 0.95 + rnd(l * 3 + i) * 0.35, rnd(l * 5) < 0.5 ? 0xffffff : 0xe4ecd8, 0.3)); }
    const h = 0.56 + rnd(i * 7) * 0.16, lean = (rnd(i * 3) - 0.5) * 0.08;
    stems.push(stem([[x, y, z], [x + lean * 0.3, y + h * 0.5, z], [x + lean, y + h, z]], 0.0042, 0x5a8a3a, 6));
    for (let l = 0; l < 6; l++) { const a = l * 2.4 + i, ly = y + h * (0.12 + l * 0.07); leafG.fox.push(leaf(0.03, 0.06 - l * 0.005, [x + lean * (ly - y) / h, ly, z], a, 0.9, 0xffffff, 0.15)); }
    const sp = new THREE.Vector3(x + lean * 0.42, y + h * 0.42, z);
    head(foxSpike(h * 0.56, i * 3.3), sp, rnd(i * 11), sp.clone().add(new THREE.Vector3(0, h * 0.2, 0.03)), 0, rnd(i) - 0.5);
  };
  // the back row (against the wall): foxgloves and lavender; the front row: clover and lavender
  const back: ['f' | 'l', number][] = [['f', -1.15], ['l', -0.77], ['f', -0.38], ['l', 0.02], ['f', 0.42], ['l', 0.8], ['f', 1.16]];
  const front: ['c' | 'l', number][] = [['c', -0.98], ['l', -0.58], ['c', -0.2], ['c', 0.2], ['l', 0.6], ['c', 0.98]];
  back.forEach(([k, x], i) => { const xx = x * len / 2.7; if (k === 'f') foxglove(xx, -0.11, i); else lavender(xx, -0.11, i); });
  front.forEach(([k, x], i) => { const xx = x * len / 2.7; if (k === 'c') clover(xx, 0.12, i + 20); else lavender(xx, 0.12, i + 20); });
  for (const k of ['lav', 'clover', 'fox'] as const) { const m = new THREE.Mesh(mergeGeometries(leafG[k])!, LM[k]); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  const sm = new THREE.Mesh(mergeGeometries(stems)!, HM.petal); g.add(sm);
  return { g, heads, visit };
}
/** a cut bunch: lavender, clover heads and a foxglove spike tied with twine (its origin is the tie) */
export function bunchModel(): THREE.Group {
  const HM = hiveMats(), g = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.012 + (i % 3) * 0.008; parts.push(stem([[Math.cos(a) * 0.004, -0.11, Math.sin(a) * 0.004], [0, 0, 0], [Math.cos(a) * r, 0.12 + (i % 4) * 0.02, Math.sin(a) * r]], 0.0014, i % 3 ? 0x8aa07a : 0x5a8a3a, 3)); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26, s = lavSpike(0.05, i * 3); s.translate(Math.cos(a) * 0.016, 0.13 + (i % 2) * 0.02, Math.sin(a) * 0.016); parts.push(s); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, s = cloverHead(i * 5); s.translate(Math.cos(a) * 0.02, 0.11 + i * 0.012, Math.sin(a) * 0.02); parts.push(s); }
  const f = foxSpike(0.14, 2); f.translate(0, 0.12, 0); parts.push(f);
  parts.push(colorize(new THREE.TorusGeometry(0.01, 0.0025, 4, 10).rotateX(L), 0xc8a868));
  parts.push(colorize(new THREE.TorusGeometry(0.01, 0.0025, 4, 10).rotateX(L).translate(0, -0.012, 0), 0xb89858));
  const m = new THREE.Mesh(mergeGeometries(parts)!, HM.petal); m.castShadow = true;
  g.add(m);
  return g;
}

// ================================================================== small props
/** a glass jar (mason) with a fill of a material, standing on y = 0: the fill's mesh scales in y. Real glass (the far
 *  wall through the near one, a thick base, threads at the neck), a metal lid (perforated: a feeder's lid of holes) */
export function jar(_mats: FMats, r: number, h: number, fill: THREE.Material, lidCol = 0xc8a050, perforated = false): { g: THREE.Group; fill: THREE.Mesh } {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry([[r * 0.9, 0.001], [r * 0.97, 0], [r, h * 0.05], [r, h * 0.8], [r * 0.94, h * 0.86], [r * 0.82, h * 0.9], [r * 0.82, h * 0.96]].map(([a, c2]) => new THREE.Vector2(a, c2)), 28), glassMat());
  body.renderOrder = 3; g.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.96, h * 0.04, 28), glassRimMat()); base.position.y = h * 0.02; base.renderOrder = 3; g.add(base);
  for (const y of [h * 0.915, h * 0.94]) { const th = new THREE.Mesh(new THREE.TorusGeometry(r * 0.83, Math.max(0.0008, r * 0.02), 4, 28), glassRimMat()); th.rotation.x = L; th.position.y = y; th.renderOrder = 3; g.add(th); }
  const fg = new THREE.CylinderGeometry(r * 0.95, r * 0.95, h * 0.78, 28); fg.translate(0, h * 0.39, 0);
  const f = new THREE.Mesh(fg, fill); f.position.y = h * 0.04; f.renderOrder = 2; g.add(f);
  const lr = r * 0.88, lh = h * 0.1;
  const lm = perforated ? plain('lid:galv', { color: 0xdfe4e6, metalness: 0.6, roughness: 0.3 }) : plain('lid:' + lidCol, { color: lidCol, metalness: 0.65, roughness: 0.32 });
  const band = new THREE.Mesh(new THREE.LatheGeometry([[lr * 0.96, 0], [lr, 0.002], [lr, lh * 0.85], [lr * 0.97, lh]].map(([a, c2]) => new THREE.Vector2(a, c2)), 28), lm);
  band.position.y = h * 0.9; band.castShadow = true; g.add(band);
  for (let i = 0; i < 24; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.0015, lh * 0.6, 0.0012), lm); const a = i / 24 * Math.PI * 2; k.position.set(Math.cos(a) * lr, h * 0.9 + lh * 0.45, Math.sin(a) * lr); k.rotation.y = -a; g.add(k); }
  const top = new THREE.Mesh(new THREE.CircleGeometry(lr * 0.97, 28), perforated ? std('lid:holes', lidTex, { metalness: 0.5, roughness: 0.38 }) : lm);
  top.rotation.x = -L; top.position.y = h * 0.9 + lh; g.add(top);
  return { g, fill: f };
}
export { C };
