// THE HAND, PAINTED CLOSE UP (round 44): one small atlas a look, every texel about 1.8 mm, sampled nearest. Each finger
// has its own strip, the palm and the gauntlet one band each, so wear sits where hands wear: pale over the knuckles, a
// moulded grip on the pads, creases at the joints, dirt in the folds. A suit's glove is black rubber gone olive with use,
// taped in silver to a hem of the unit's own suit; a work glove is stitched canvas over a leather palm. Colours come off a
// short ramp a material (dark and cool to pale and warm) with an ordered dither between its steps, never a smooth blend.
import * as THREE from 'three';

export interface HandLook { kind: 'hazmat' | 'rubber' | 'work' | 'leather' | 'bare'; color: number; /** the unit's suit, for the hem its glove is taped to */ suit?: number }
/** a strip of the atlas: a finger (0 to 3), the thumb (4), the palm (5), the gauntlet (6) */
export type Zone = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const FW = 34, BW = 112, H = 72, TEX = 0.0018, W = FW * 5 + BW * 2;
const Y0 = [-0.014, -0.014, -0.014, -0.014, -0.016, -0.03, -0.111];
const X0 = (z: Zone) => (z < 5 ? z * FW : FW * 5 + (z - 5) * BW), WZ = (z: Zone) => (z < 5 ? FW : BW);
/** corner k (0..8) of a chamfered eight-sided ring: the thumb edge, the palm, the little finger's edge, the back */
const UF = [0, 0.17, 0.25, 0.42, 0.5, 0.67, 0.75, 0.92, 1], UB = [0, 0.09, 0.14, 0.45, 0.5, 0.59, 0.64, 0.95, 1];
/** a texel of the atlas for corner k of a ring y metres along its zone */
export const handUv = (z: Zone, k: number, y: number): [number, number] => {
  const u = (z < 5 ? UF : UB)[k];
  return [(X0(z) + 0.05 + u * (WZ(z) - 0.1)) / W, 1 - Math.min(H - 0.05, Math.max(0.05, (y - Y0[z]) / TEX)) / H];
};

type C3 = [number, number, number];
const hex = (c: number): C3 => [(c >> 16) & 255, (c >> 8) & 255, c & 255], mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** seven tones of a colour: shadows cooler, lights warmer */
const ramp = (c: number, lo = 0.3, hi = 0.62): C3[] => { const m = hex(c), d: C3 = [m[0] * lo * 0.86, m[1] * lo * 0.88, m[2] * lo + 5], l = mix(m, [255, 246, 214], hi); return [0, 1, 2, 3, 4, 5, 6].map((i) => (i < 4 ? mix(d, m, i / 3) : mix(m, l, (i - 3) / 3))); };
const RUBBER = [0x121416, 0x212629, 0x333a3e, 0x485054, 0x606a6c, 0x8d9894, 0xc8d0c0].map(hex), TAPE = [0x3c4044, 0x5a6064, 0x7c8386, 0x989ea0, 0xb4b9b8, 0xd0d4d0, 0xf0f2ea].map(hex), HIDE = ramp(0x8a5c30), SOIL: C3 = [58, 40, 22];
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dith = (x: number, y: number) => B4[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
const h2 = (x: number, y: number, s: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const smooth = (t: number) => t * t * (3 - 2 * t);
const noise = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v; };
const bump = (d: number, w: number) => Math.max(0, 1 - Math.abs(d) / w);

/** the joints along each finger's strip, in texels: the root, the two knuckles and the tip */
const joints = (len: number[][]) => len.map((l, z) => { const a = -Y0[z] / TEX; return [a, a + l[0] / TEX, a + (l[0] + l[1]) / TEX, a + (l[0] + l[1] + l[2]) / TEX]; });

const cache = new Map<string, THREE.CanvasTexture>();
export function handPaint(look: HandLook, lens: number[][]): THREE.CanvasTexture | null {
  const key = look.kind + look.color + ':' + (look.suit ?? ''), hit = cache.get(key); if (hit) return hit;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, img = g.createImageData(W, H), J = joints(lens), { kind } = look, bare = kind === 'bare', gum = kind === 'hazmat' || kind === 'rubber';
  const main = kind === 'hazmat' ? RUBBER : bare ? ramp(look.color, 0.52, 0.34) : ramp(look.color, 0.26, kind === 'leather' ? 0.3 : 0.5), hem = ramp(look.suit ?? look.color, 0.34, 0.6);
  const pick = (R: C3[], v: number, x: number, y: number): C3 => R[Math.max(0, Math.min(6, Math.round(v + dith(x, y) * 0.3)))];
  for (let z = 0 as Zone; z < 7; z++) for (let x = 0; x < WZ(z); x++) for (let y = 0; y < H; y++) {
    const u = (x + 0.5) / WZ(z), E = z < 5 ? [0.25, 0.5, 0.75] : [0.14, 0.5, 0.64], side = u < E[0] ? 0 : u < E[1] ? 1 : u < E[2] ? 2 : 3, a = side ? E[side - 1] : 0, e = (u - a) / ((side < 3 ? E[side] : 1) - a);
    const palm = side === 1, back = side === 3, j = z < 5 ? J[z] : null, n = noise(x * 0.16 + z * 9, y * 0.16, 3), m = noise(x * 0.42, y * 0.42 + z * 5, 7), wX = X0(z) + x;
    // the light a round thing has: its middle paler than its edges, the back over the palm
    let v = 2.9 + (back ? 0.45 : palm ? -0.1 : -0.35) + (0.5 - Math.abs(e - 0.42)) * 0.9 + (n - 0.5) * 1.3, R = main, soil = 0;
    if (j) {
      for (const [i, q] of j.slice(0, 3).entries()) {
        const d = y - q; if (back) { v += bump(d, 4.5) * (bare ? 0.35 : 1.25) * (0.5 + m); if (i && (Math.abs(d) < 0.7 || Math.abs(Math.abs(d) - 2.4) < 0.6 && e > 0.16 && e < 0.84)) v -= bare ? 0.8 : 1.5; } else if (Math.abs(d) < 0.7) v -= bare ? 0.7 : 1.2; else if (Math.abs(d - 1.4) < 0.6) v += 0.5;
        soil += bump(d, 2.6) * 0.35;
      }
      const tip = j[3] - y;
      if (palm && !bare) { const q = (x + (y >> 1) * 2) % 4; v += y & 1 ? -0.5 : q < 2 ? 0.8 : -0.7; }
      if (!palm && tip < 5) v += 0.7;
      if (bare && back && tip < 7.6 && tip > -1.5 && e > 0.2 && e < 0.8) { v = tip < 0.5 ? 6 : Math.abs(tip - 7) < 0.7 ? 2 : 4.7 + (e < 0.5 ? 0.6 : 0); soil = tip < 0.5 ? 0.35 : 0; }
      if (kind === 'work' && palm) { R = HIDE; v = 3 + (n - 0.5) * 2.4 + (m > 0.72 ? -1 : 0); }
    } else if (z === 5) {
      const y0 = (0.082 - Y0[5]) / TEX, wr = (0 - Y0[5]) / TEX;
      if (back) { const f = ((e * 4) % 1) - 0.5; v += bump(y - y0, 7) * (bare ? 0.3 : 1.5) * bump(f, 0.42) * (0.55 + m * 0.7); if (!bare && Math.abs(f) > 0.4 && y > y0 - 15) v -= 0.8; if (bare) { const t = Math.abs(((e * 4 + (y - y0) * 0.012 * (e - 0.5) * 4) % 1) - 0.5); if (t < 0.07 && y < y0 - 4 && y > wr) v += 0.6; if (noise(x * 0.12 + 40, y * 0.05, 9) > 0.7) v -= 0.4; } }
      if (palm) { const l1 = y - (wr + 27 - 9 * Math.sin(e * 2.6)), l2 = y - (wr + 34 - 5 * Math.cos(e * 3)); if (Math.abs(l1) < 0.8 || Math.abs(l2) < 0.8) v -= 1.3; if (!bare && y > wr + 4) { const q = (x + (y >> 1) * 2) % 4; v += y & 1 ? -0.5 : q < 2 ? 0.8 : -0.7; } if (kind === 'work' && y > wr + 2) { R = HIDE; v = 3 + (n - 0.5) * 2.4 + (Math.abs(y - wr - 3) < 1 ? -1.6 : 0); } }
      soil += bump(y - wr, 7) * 0.5; if (!bare && y < wr + 2) v -= y & 1 ? 1 : 0.1;
    } else {
      // the gauntlet, from its rolled rim (y small) to the wrist
      const r = y - (gum ? 1 : 26);
      if (kind === 'hazmat' && look.suit !== undefined && r > 3 && r < 21) { R = hem; v = 3.2 + (back ? 0.4 : 0) + (n - 0.5) * 2.2 + Math.sin(x * 0.34 + Math.sin(y * 0.5) * 1.4) * 0.7; if (r === 6 || r === 7) v += r === 6 ? (x % 4 < 2 ? 2.4 : -2) : -1.6; soil += bump(r - 4, 5) * 0.8 + (n > 0.64 ? 0.7 : 0); }
      else if (kind === 'hazmat' && look.suit !== undefined && r >= 21 && r < 32 + Math.round(noise(x * 0.3, 2, 5) * 2)) { R = TAPE; v = 3.6 + (back ? 0.6 : -0.3) + Math.sin(x * 0.22 + y * 0.9 + n * 5) * 0.9 + (m > 0.72 ? -1.6 : 0) + (r === 21 ? -2.4 : r === 22 ? 1.2 : 0); soil += n > 0.6 ? 0.5 : 0; }
      else { v += r < 3 ? 1.3 - r * 0.9 : (Math.floor(y / 3) & 1 ? 0.35 : -0.45) + Math.sin(x * 0.3 + n * 6) * 0.5; if (kind === 'work') { v += (x + y) & 1 ? 0.35 : -0.35; if (r > 8 && r < 13) { R = HIDE; v = 3 + (r === 9 || r === 12 ? (x % 4 < 2 ? 2 : -1) : 0); } } if (r > 40) v -= y % 4 < 1 ? 1.4 : 0; }
    }
    if (kind === 'work' && R === main) v += (x + y) & 1 ? 0.45 : -0.45;
    // the seam down both edges: a groove with its lit lip; stitched on cloth
    if (!bare && !(z === 6 && R !== main) && (x === 0 || Math.floor((u - 0.5) * WZ(z)) === 0)) v = kind === 'work' ? (y % 3 < 2 ? 5.4 : 0.6) : 0.8; else if (!bare && gum && (x === 1 || Math.floor((u - 0.5) * WZ(z)) === 1)) v += 1.1;
    // scuffs and cracks
    if (!bare && R === main) { if (noise(x * 0.4 + 20, y * 0.2 + z * 3, 11) > 0.84) v += gum ? 1.6 : 0.8; if (kind === 'leather' && noise(x * 0.6, y * 0.6, 13) > 0.72) v -= 1.3; }
    let c = pick(R, v, x, y); soil += Math.max(0, noise(x * 0.11 + z * 17, y * 0.13, 21) - 0.62) * 1.8;
    const s = Math.min(0.7, soil * (bare ? 0.3 : 0.8)); if (s > 0.3 + dith(x, y) * 0.08) c = mix(c, SOIL, bare ? 0.2 : 0.42);
    const o = ((H - 1 - y) * W + wX) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; cache.set(key, t);
  return t;
}
