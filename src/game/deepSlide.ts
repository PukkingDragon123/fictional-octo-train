// The Deep End's slide (src/world/gen/z_deepend.ts, z.meta.deepend.slide): a long yellow fibreglass flume that has
// become a mouth. The tower by the corner holds its lips, open south to the deck: a giant human mouth with a palate for an upper jaw and
// incisors the size of hands. Past the lips the flume is a gullet: palate ridges, a tongue down the middle, gums
// along both rims with teeth leaning over the channel, the old fibreglass still on the outside, cracked where the
// flesh pushes through, and steel posts with roots grown down them. Water runs down it. It breathes, and slow
// swallows roll down it all the time.
//
// The ride (local player): climb the tower ('Slide' on the tower), the lips open, the unit goes in on its back
// (the 'dp_slide' pose below) and the lips snap shut behind. A swallow starts behind the rider and
// chases it down; if it catches up it grips and crushes until the unit wriggles free (Space). Three tooth gates
// lower across the channel as the rider comes: kick them open (Space) or they bite. Shift paddles faster. The
// throat at the end spits the unit deep into the pool, near the drain that leads down to the Deep.
import * as THREE from 'three';
import { G } from './G';
import { bus } from '../core/events';
import { shake, punch } from '../gfx/juice';
import { registerPose } from '../entities/humanAnim';
import type { Pose, JointName } from '../entities/humanRig';
import { setDiveDepth, bubble } from './diving';
import { queueAt } from '../actions/basic';
import { TimedAction } from '../actions/action';
import { applyHitToPlayer } from '../creatures/manager';
import type { Player } from '../entities/player';
import type { MenuOption } from '../ui/ui';
import type { Zone, TileObject } from '../world/zone';
import { atlas } from '../gfx/atlas';
import { addTextureModule } from '../gfx/textures/index';
import { worldMaterial } from '../gfx/materials';

const R = 0.86;            // trough radius
const A = 1.78;            // half-angle of the trough wall from the bottom (rad): open over the top
const NA = 16;             // segments across
const STEP = 0.3;          // ring spacing along the path (m)
const GATE_AT = [0.3, 0.55, 0.8];
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const sstep = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- textures (pixel art, tiled)
const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x: number, y: number, P: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const m = (a: number) => ((a % P) + P) % P;
  const a = hash(m(xi), m(yi)), b = hash(m(xi + 1), m(yi)), c = hash(m(xi), m(yi + 1)), d = hash(m(xi + 1), m(yi + 1));
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number, P: number) => vnoise(x, y, P) * 0.55 + vnoise(x * 2, y * 2, P * 2) * 0.3 + vnoise(x * 4, y * 4, P * 4) * 0.15;
type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
type Paint = (x: number, y: number, u: number, v: number) => RGB | [number, number, number, number];
const PAINTS: [string, number, number, Paint][] = [];
/** a texture in the world atlas (drawn by the pixel pipeline like every other surface) */
function tex(name: string, w: number, h: number, fn: Paint) { PAINTS.push([name, w, h, fn]); }
{
  const PAL = hex(0xc8545e), PAL_HI = hex(0xee8c90), PAL_LO = hex(0x8c2c3a), VEIN = hex(0x6c2448), TONG = hex(0xdc8c8e), PAP_HI = hex(0xf6b8b6), PAP_LO = hex(0xae5c68), GUMC = hex(0xa8405a);
  // the gullet, across (u: rim .. tongue .. rim) and along (v: four palate ridges a tile)
  tex('dp_sl_flesh', 64, 64, (x, y, u, v) => {
    const n = fbm(u * 8, v * 8, 8);
    let c = mix(PAL_LO, PAL, 0.55 + n * 0.6);
    const ridge = Math.sin((v * 4 + Math.sin(u * 19) * 0.06) * Math.PI * 2);
    const side = 1 - sstep(0.3, 0.38, u) + sstep(0.62, 0.7, u);
    if (side > 0.5) { if (ridge > 0.62) c = mix(c, PAL_HI, 0.75); else if (ridge < -0.55 && ridge > -0.85) c = mix(c, PAL_LO, 0.6); }
    // the tongue down the middle: papillae and a groove
    if (u > 0.34 && u < 0.66) {
      c = mix(TONG, PAL, n * 0.35);
      const hpx = hash(x, y);
      if (hpx > 0.86) c = PAP_HI; else if (hpx < 0.1) c = PAP_LO;
      if (Math.abs(u - 0.5) < 0.022) c = mix(c, PAL_LO, 0.6);
    }
    // veins
    const vn = Math.abs(fbm(u * 5 + 3.1, v * 5, 5) - 0.5);
    if (vn < 0.018 && side > 0.5) c = mix(c, VEIN, 0.8);
    // the rims are gum
    if (u < 0.05 || u > 0.95) c = mix(c, GUMC, 0.8);
    // wet speckle
    if (hash(x * 3 + 1, y * 7) > 0.985) c = mix(c, [255, 226, 226], 0.7);
    return c;
  });
  tex('dp_sl_gum', 32, 32, (x, y, u, v) => {
    const n = fbm(u * 6, v * 6, 6);
    let c = mix(hex(0x84304a), hex(0xbc5068), n);
    if (Math.abs(fbm(u * 4 + 7, v * 4, 4) - 0.5) < 0.03) c = mix(c, hex(0x5c1c3a), 0.7);
    if (hash(x, y) > 0.9) c = mix(c, hex(0xe0808c), 0.6);
    return c;
  });
  // a tooth along its length: root (v 0, yellow-brown, a gum stain) to tip (v 1, ivory, worn)
  tex('dp_sl_tooth', 16, 32, (x, y, u, v0) => {
    const v = 1 - v0;
    let c = mix(hex(0xa88a52), hex(0xf2ead2), sstep(0.05, 0.55, v));
    if (v < 0.12) c = mix(c, hex(0x9c3c4c), 0.6);
    if (Math.abs(vnoise(u * 6, v * 10, 6) - 0.5) < 0.04 && v > 0.2) c = mix(c, hex(0x6e5a3c), 0.6);
    if (hash(x, y) > 0.92) c = mix(c, hex(0xfffaf0), 0.6);
    if (v > 0.9) c = mix(c, hex(0xd8cca8), 0.4);
    return c;
  });
  // the fibreglass shell: faded slide yellow, scuffs, seams every tile, green bloom along the bottom
  tex('dp_sl_glass', 64, 64, (x, y, u, v) => {
    const n = fbm(u * 6, v * 6, 6);
    let c = mix(hex(0xc9a238), hex(0xeccb5c), n);
    if (Math.abs(u - 0.5) < 0.12 + n * 0.05) c = mix(c, hex(0x7f9a54), 0.35 + n * 0.25);
    if (y === 0 || y === 1) c = mix(c, hex(0x5a4a26), 0.65);
    if (y === 2) c = mix(c, hex(0xfff0b0), 0.4);
    if ((y === 4 || y === 60) && x % 8 === 3) c = hex(0xb8b6ac);
    if (hash(x, y * 3) > 0.94) c = mix(c, hex(0xfaf2d8), 0.55);
    if (Math.abs(fbm(u * 3 + 9, v * 9, 3) - 0.5) < 0.02) c = mix(c, hex(0x6a5a34), 0.5);
    return c;
  });
  tex('dp_sl_steel', 16, 64, (x, y, u, v) => {
    const n = fbm(u * 4, v * 8, 4);
    let c = mix(hex(0x7c8790), hex(0xb2bcc2), n);
    if (Math.abs(u - 0.3) < 0.08) c = mix(c, hex(0xd8e0e4), 0.35);
    const rust = fbm(u * 3 + 4, v * 12, 3);
    if (rust > 0.62) c = mix(c, hex(0x8a5430), (rust - 0.62) * 2.4);
    if (y % 16 === 0) c = mix(c, hex(0x4c545a), 0.6);
    return c;
  });
  tex('dp_sl_water', 16, 64, (x, y, u, v) => {
    const st = Math.pow(vnoise(u * 8, v * 3, 8), 3);
    const a = 50 + st * 170 + (hash(x, y) > 0.95 ? 60 : 0);
    return [220 + st * 35, 246, 255, a];
  });
  tex('dp_sl_lip', 32, 32, (x, y, u, v) => {
    const n = fbm(u * 6, v * 6, 6);
    let c = mix(hex(0xa8485a), hex(0xd87884), n);
    if (Math.sin(u * Math.PI * 22 + n * 3) > 0.8) c = mix(c, hex(0x8a3044), 0.5);
    if (hash(x, y) > 0.93) c = mix(c, hex(0xf8c0c0), 0.6);
    return c;
  });
}
{
  // (round 35 send-back: the mouth)
  // wet lips: u along the lip (fine vertical wrinkles), v round the lip's roll: a hard glossy band on the
  // outside, a darker inner roll and a near-black crease where it meets the mouth
  tex('dp_sl_lipw', 32, 32, (x, y, u, v) => {
    // torus v: 0 the outer side, 0.25 toward the throat, 0.5 the inner side (the crease), 0.75 the face
    const n = fbm(u * 8, v * 4, 8), n2 = fbm(u * 3 + 9, v * 3, 3);
    let c = mix(hex(0xa01e34), hex(0xd8485e), 0.3 + n * 0.6);
    // vertical lip wrinkles, broken up
    const wr = Math.sin(u * Math.PI * 2 * 16 + n * 5);
    if (wr > 0.8 && n2 > 0.35) c = mix(c, hex(0x6a1022), 0.5); else if (wr < -0.8) c = mix(c, hex(0xf0808e), 0.25);
    const dv = (a: number) => Math.min(Math.abs(v - a), Math.abs(v - a + 1), Math.abs(v - a - 1));
    // the wet sheen: a soft broad light across the face, broken into droplets and streaks, a few hard glints
    const g = dv(0.66), sh = Math.max(0, 1 - g / 0.1) * (0.45 + 0.55 * n2);
    c = mix(c, hex(0xffc4cc), sh * 0.75);
    if (g < 0.025 && hash(x, 7) > 0.55 && hash(x * 3, y) > 0.4) c = mix(c, hex(0xfff6f6), 0.8);
    if (hash(x * 5, y * 3) > 0.988 && dv(0.5) > 0.1) c = mix(c, hex(0xffeef0), 0.7);
    // the inner roll: darker, wetter, the crease almost black
    const di = dv(0.5);
    if (di < 0.12) c = mix(c, hex(0x4a0814), 0.3 + (0.12 - di) * 4);
    if (di < 0.03) c = hex(0x24040c);
    // the outer side fades toward skin
    c = mix(c, hex(0xc4706c), sstep(0.12, 0.0, dv(0.02)) * 0.35);
    return c;
  });
  // the palate: rugae (ridges) across the front, the raphe down the middle, darker toward the throat
  tex('dp_sl_palate', 32, 32, (x, y, u, v) => {
    const n = fbm(u * 6, v * 6, 6);
    let c = mix(hex(0xa83a4e), hex(0xe07888), 0.3 + n * 0.6);
    const rg = Math.sin((v * 7 + Math.sin(u * 9) * 0.25) * Math.PI * 2);
    if (v < 0.6 && Math.abs(u - 0.5) > 0.05 && Math.abs(u - 0.5) < 0.38) { if (rg > 0.55) c = mix(c, hex(0xf6b0b4), 0.7); else if (rg < -0.6) c = mix(c, hex(0x6a1828), 0.6); }
    if (Math.abs(u - 0.5) < 0.02) c = mix(c, hex(0x701c30), 0.7);
    c = mix(c, hex(0x2a0812), sstep(0.55, 1.0, v) * 0.75);
    if (hash(x * 3, y * 5) > 0.97) c = mix(c, hex(0xffe0e4), 0.75);
    return c;
  });
  // the skin over the upper jaw: pale flesh, pores and a few coarse hairs, veins
  tex('dp_sl_skin', 32, 32, (x, y, u, v) => {
    const n = fbm(u * 5, v * 5, 5);
    let c = mix(hex(0xc87870), hex(0xecaa9c), 0.3 + n * 0.6);
    if (hash(x, y) > 0.92) c = mix(c, hex(0x8a4a48), 0.55);
    if (Math.abs(fbm(u * 3 + 5, v * 3, 3) - 0.5) < 0.012) c = mix(c, hex(0x8a3a50), 0.45);
    if (hash(x * 7 + 3, y) > 0.993) c = mix(c, hex(0x5a3430), 0.6);
    c = mix(c, hex(0xf4c0b0), Math.max(0, fbm(u * 2 + 1, v * 2, 2) - 0.6) * 0.8);
    return c;
  });
  tex('dp_sl_uvula', 16, 16, (x, y, u, v) => {
    const n = fbm(u * 4, v * 4, 4);
    let c = mix(hex(0x6a1426), hex(0xc0485c), 0.3 + n * 0.6);
    if (hash(x, y) > 0.9) c = mix(c, hex(0xffc8d0), 0.6);
    return c;
  });
  // big enamel: ivory crown, a translucent grey-blue edge at the top, a yellow neck, hairline cracks, stains
  tex('dp_sl_enamel', 16, 16, (x, y, u, v0) => {
    const v = 1 - v0;
    let c = mix(hex(0xd8c8a0), hex(0xfbf8ee), sstep(0.0, 0.4, v));
    if (v > 0.88) c = mix(c, hex(0xd2dce4), 0.45);
    if (v < 0.08) c = mix(c, hex(0xb89060), 0.55);
    if (Math.abs(u - 0.3) < 0.08 && v > 0.25 && v < 0.85) c = mix(c, hex(0xffffff), 0.6);
    if (u > 0.8) c = mix(c, hex(0xc8bca0), 0.35);
    if (Math.abs(vnoise(u * 4, v * 7, 4) - 0.5) < 0.015 && v > 0.3) c = mix(c, hex(0x9a8a68), 0.45);
    return c;
  });
  // the tongue: papillae, a groove down the middle, wet glints
  tex('dp_sl_tongue', 32, 32, (x, y, u, v) => {
    const n = fbm(u * 6, v * 6, 6);
    let c = mix(hex(0xc05868), hex(0xe8909a), 0.3 + n * 0.6);
    const h = hash(x, y);
    if (h > 0.86) c = mix(c, hex(0xf8c0c4), 0.8); else if (h < 0.08) c = mix(c, hex(0x8a3040), 0.6);
    if (Math.abs(u - 0.5) < 0.04) c = mix(c, hex(0x7a2232), 0.55);
    if (u < 0.08 || u > 0.92) c = mix(c, hex(0x9a3a4a), 0.5);
    if (hash(x * 3, y * 7) > 0.985) c = hex(0xfff0f0);
    return c;
  });
  tex('dp_sl_spit', 8, 16, (x, y, u, v) => {
    const st = vnoise(u * 4, v * 6, 4);
    return [228 + st * 27, 240, 236, 120 + st * 110];
  });
}
addTextureModule(() => {
  const A = atlas();
  for (const [name, w, h, fn] of PAINTS) A.add(name, w, h, (pc) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x, y, x / w, y / h) as number[];
      pc.setRGBA(x, y, clamp(Math.round(c[0]), 0, 255), clamp(Math.round(c[1]), 0, 255), clamp(Math.round(c[2]), 0, 255), c.length > 3 ? clamp(Math.round(c[3]), 0, 255) : 255);
    }
  });
});
type Kind = 'flesh' | 'gum' | 'tooth' | 'glass' | 'steel' | 'water' | 'lip' | 'lipw' | 'palate' | 'skin' | 'uvula' | 'enamel' | 'tongue' | 'spit';
/** give a geometry the world pipeline's attributes: its atlas tile, white vertex colour, a uv repeat */
function skin(g: THREE.BufferGeometry, kind: Kind, su = 1, sv = 1) {
  if (g.getAttribute('aAtlas')) return g;
  const r = atlas().get('dp_sl_' + kind), n = g.attributes.position.count;
  const at = new Float32Array(n * 4), col = new Float32Array(n * 3).fill(1);
  for (let i = 0; i < n; i++) { at[i * 4] = r.u0; at[i * 4 + 1] = r.v0; at[i * 4 + 2] = r.du; at[i * 4 + 3] = r.dv; }
  g.setAttribute('aAtlas', new THREE.BufferAttribute(at, 4));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
  if (uv && (su !== 1 || sv !== 1)) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}
function matFor(kind: Kind): THREE.Material {
  if (kind === 'water') return worldMaterial({ transparent: true, opacity: 0.6, depthWrite: false, outline: 0, doubleSide: true });
  if (kind === 'spit') return worldMaterial({ transparent: true, opacity: 0.85, depthWrite: false, outline: 0, doubleSide: true });
  if (kind === 'flesh' || kind === 'glass' || kind === 'lip' || kind === 'palate' || kind === 'skin' || kind === 'tongue') return worldMaterial({ doubleSide: true });
  return worldMaterial({});
}
function mk(g: THREE.BufferGeometry, kind: Kind, su = 1, sv = 1) { return new THREE.Mesh(skin(g, kind, su, sv), matFor(kind)); }

// ---------------------------------------------------------------- the path, framed
interface Frames { n: number; L: number; P: Float32Array; Sd: Float32Array; Up: Float32Array; T: Float32Array }
const UPV = new THREE.Vector3(0, 1, 0);
function frame(path: [number, number, number][]): { curve: THREE.CatmullRomCurve3; f: Frames } {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, z, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  curve.arcLengthDivisions = 2400;
  const L = curve.getLength();
  const n = Math.max(2, Math.ceil(L / STEP) + 1);
  const P = new Float32Array(n * 3), Sd = new Float32Array(n * 3), Up = new Float32Array(n * 3), T = new Float32Array(n * 3);
  const p = new THREE.Vector3(), t = new THREE.Vector3(), sd = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion();
  const head = (u: number) => { const tt = curve.getTangentAt(clamp(u, 0, 1)); return Math.atan2(tt.z, tt.x); };
  for (let i = 0; i < n; i++) {
    const u = Math.min(1, (i * STEP) / L);
    curve.getPointAt(u, p); curve.getTangentAt(u, t);
    sd.crossVectors(t, UPV).normalize();
    up.crossVectors(sd, t).normalize();
    // bank into the bends
    const du = 1.5 / L;
    let dh = head(u + du) - head(u - du);
    if (dh > Math.PI) dh -= Math.PI * 2; if (dh < -Math.PI) dh += Math.PI * 2;
    const bank = clamp(dh * 0.9, -0.38, 0.38);
    q.setFromAxisAngle(t, bank); sd.applyQuaternion(q); up.applyQuaternion(q);
    p.toArray(P, i * 3); sd.toArray(Sd, i * 3); up.toArray(Up, i * 3); t.toArray(T, i * 3);
  }
  return { curve, f: { n, L, P, Sd, Up, T } };
}

// ---------------------------------------------------------------- the build
interface Gate { s: number; ring: number; g: THREE.Group; L: THREE.Group; Rh: THREE.Group; ang: number; want: number; state: number; idleT: number; holdT: number }
interface Band { s: number; amp: number; v: number; mesh: THREE.Mesh; chase: boolean }
interface Built {
  zone: string; root: THREE.Group; f: Frames; curve: THREE.CatmullRomCurve3;
  inner: THREE.BufferGeometry; film: THREE.BufferGeometry; gums: THREE.BufferGeometry;
  teeth: THREE.InstancedMesh; tooth: { ring: number; side: number; len: number; tilt: number; twist: number; w: number }[];
  jaw: THREE.Group; jawAng: number; jawWant: number; gates: Gate[]; bands: Band[]; sq: Float32Array; br: Float32Array; t: number; snoreT: number;
  mouth: THREE.Group; lid: THREE.Group; spit: { geo: THREE.BufferGeometry; A: THREE.Vector3[]; B: THREE.Vector3[]; M: number; K: number; snap: number[] };
}
let B: Built | null = null;

const _p = new THREE.Vector3(), _sd = new THREE.Vector3(), _up = new THREE.Vector3(), _t = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s3 = new THREE.Vector3(), _mb = new THREE.Matrix4();
// (sd, up, t) is left-handed (sd = t x up): a rotation basis takes -sd as its x, or setFromRotationMatrix turns
// the reflection into a wrong rotation
const _nx = new THREE.Vector3();
const frameBasis = (m: THREE.Matrix4) => m.makeBasis(_nx.copy(_sd).negate(), _up, _t);
function ringAt(f: Frames, i: number) { _p.fromArray(f.P, i * 3); _sd.fromArray(f.Sd, i * 3); _up.fromArray(f.Up, i * 3); _t.fromArray(f.T, i * 3); }
/** a point on the trough wall: ring i, angle th from the bottom, radius r, side pinch k (0..1) */
function wall(out: THREE.Vector3, i: number, th: number, r: number, pinch: number, f: Frames) {
  const o = i * 3;
  const sx = Math.sin(th) * r * (1 - pinch), uy = R - Math.cos(th) * r;
  out.set(f.P[o] + f.Sd[o] * sx + f.Up[o] * uy, f.P[o + 1] + f.Sd[o + 1] * sx + f.Up[o + 1] * uy, f.P[o + 2] + f.Sd[o + 2] * sx + f.Up[o + 2] * uy);
  return out;
}
const tongue = (th: number) => 0.075 * Math.max(0, 1 - (th / 0.55) ** 2);
const rugae = (s: number, th: number) => 0.028 * Math.pow(Math.max(0, Math.sin((s / 0.4) * Math.PI * 2)), 3) * sstep(0.55, 0.95, Math.abs(th));

function strip(nRings: number, nAcross: number, uv: (i: number, j: number) => [number, number], holes?: (i: number, j: number) => boolean, inward = false) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(nRings * (nAcross + 1) * 3), uvs = new Float32Array(nRings * (nAcross + 1) * 2);
  for (let i = 0; i < nRings; i++) for (let j = 0; j <= nAcross; j++) { const k = i * (nAcross + 1) + j; const [u, v] = uv(i, j); uvs[k * 2] = u; uvs[k * 2 + 1] = v; }
  const idx: number[] = [];
  for (let i = 0; i < nRings - 1; i++) for (let j = 0; j < nAcross; j++) {
    if (holes?.(i, j)) continue;
    const a = i * (nAcross + 1) + j, b = a + 1, c = a + nAcross + 1, d = c + 1;
    // (inward: the faces look into the channel, so the light grid lights the inside of the gullet)
    if (inward) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}
function toothGeo(): THREE.BufferGeometry {
  // a curved conical fang, root at y 0, tip at y 1, a little hooked
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= 7; k++) { const v = k / 7; pts.push(new THREE.Vector2(Math.max(0.004, 0.17 * Math.pow(1 - v, 0.8) * (v < 0.15 ? 0.85 + v : 1)), v)); }
  const g = new THREE.LatheGeometry(pts, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, p.getZ(k) + y * y * 0.18); }
  g.computeVertexNormals();
  return g;
}
function incisorGeo(): THREE.BufferGeometry {
  // a flat human incisor: wide spade crown, a narrow neck, a ridge down the front
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 4, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k) + 0.5, z = p.getZ(k);
    const w = 0.62 + 0.38 * Math.sin(Math.min(1, y * 1.3) * Math.PI * 0.55);
    p.setXYZ(k, x * w * (y > 0.95 ? 0.96 : 1), y, z * (0.5 + 0.5 * (1 - y)) - (Math.abs(x) < 0.2 ? 0.04 : 0));
  }
  g.computeVertexNormals();
  return g;
}

/** a molar (or a premolar, k < 1): a squat crown with four cusps and a pit, on two stubby roots */
function molarGeo(k = 1): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i);
    // a bulging crown that narrows to the neck
    const bulge = 1 + 0.14 * Math.sin(Math.min(1, y * 1.25) * Math.PI) - (y < 0.25 ? 0.22 * (1 - y / 0.25) : 0);
    let yy = y;
    if (y > 0.99) {
      const cx = Math.abs(x) > 0.15 ? 1 : 0, cz = Math.abs(z) > 0.15 ? 1 : 0;
      yy += (cx && cz ? 0.13 : cx || cz ? 0.02 : -0.12) * (k < 1 ? (cz ? 1 : 0.3) : 1);
    }
    p.setXYZ(i, x * bulge * (k < 1 ? 0.85 : 1), yy, z * bulge);
  }
  g.computeVertexNormals();
  return g;
}
const _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sc = new THREE.Vector3(), _sn = new THREE.Vector3(), _sx = new THREE.Vector3(), _sy = new THREE.Vector3();
/** strings of saliva between the lips: sag when the jaw is half open, stretch thin and snap when it opens wide */
function stepSpit(b: Built, dt: number) {
  const S = b.spit, pos = S.geo.attributes.position as THREE.BufferAttribute, nor = S.geo.attributes.normal as THREE.BufferAttribute;
  b.mouth.updateMatrixWorld(true);
  for (let n = 0; n < S.A.length; n++) {
    _sa.copy(S.A[n]); b.lid.localToWorld(_sa);
    _sb.copy(S.B[n]); b.mouth.localToWorld(_sb);
    const d = _sa.distanceTo(_sb);
    // snapped strings hang for a moment and re-form once the lips come close again
    if (d > 2.5 + n * 0.15) S.snap[n] = 1; else if (d < 1.6) S.snap[n] = Math.max(0, S.snap[n] - dt * 0.8);
    const alive = S.snap[n] < 0.5;
    const thick = alive ? clamp(0.046 - d * 0.012, 0.014, 0.036) : 0;
    for (let i = 0; i <= S.M; i++) {
      const t = i / S.M;
      _sc.lerpVectors(_sa, _sb, t);
      _sc.y -= Math.sin(t * Math.PI) * (0.12 + 0.05 * Math.sin(b.t * 1.3 + n)) * (1.2 - Math.min(1, d * 0.5));
      // a bead of spit in the middle
      const r = thick * (1 + 1.4 * Math.exp(-((t - 0.55) ** 2) / 0.006)) * (0.5 + 0.5 * Math.sin(t * Math.PI) + 0.5);
      _sn.subVectors(_sb, _sa).normalize();
      _sx.set(-_sn.z, 0, _sn.x).normalize(); if (_sx.lengthSq() < 0.01) _sx.set(1, 0, 0);
      _sy.crossVectors(_sn, _sx).normalize();
      for (let k = 0; k < S.K; k++) {
        const a = (k / S.K) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const v = (n * (S.M + 1) + i) * S.K + k;
        pos.setXYZ(v, _sc.x + (_sx.x * ca + _sy.x * sa) * r, _sc.y + (_sx.y * ca + _sy.y * sa) * r, _sc.z + (_sx.z * ca + _sy.z * sa) * r);
        nor.setXYZ(v, _sx.x * ca + _sy.x * sa, _sx.y * ca + _sy.y * sa, _sx.z * ca + _sy.z * sa);
      }
    }
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  S.geo.computeBoundingSphere();
}

function build(z: Zone): Built | null {
  const meta = (z.meta as any)?.deepend;
  const path = meta?.slide as [number, number, number][] | undefined;
  if (!path || path.length < 4 || !G.pr?.scene) return null;
  const { curve, f } = frame(path);
  const root = new THREE.Group(); root.name = 'deepSlide';

  // the gullet (animated), the water film on it (animated), the fibreglass shell (static, broken)
  const inner = strip(f.n, NA, (i, j) => [j / NA, (i * STEP) / 1.6], undefined, true);
  const film = strip(f.n, 6, (i, j) => [j / 6, (i * STEP) / 3], undefined, true);
  const shell = strip(f.n, NA + 2, (i, j) => [j / (NA + 2), (i * STEP) / 2], (i, j) => fbm(i * STEP * 0.5, j * 0.45, 64) > 0.66 && j > 1 && j < NA);
  {
    const pos = shell.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < f.n; i++) for (let j = 0; j <= NA + 2; j++) { const th = -A - 0.03 + (2 * (A + 0.03) * j) / (NA + 2); wall(_a, i, th, R + 0.1, 0, f); pos.setXYZ(i * (NA + 3) + j, _a.x, _a.y, _a.z); }
    shell.computeVertexNormals();
  }
  // the gums along both rims: a tube of 6 sides each, moved with the rims
  const GS = 6;
  const gums = new THREE.BufferGeometry();
  {
    const nv = 2 * f.n * (GS + 1);
    gums.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    const uv = new Float32Array(nv * 2), idx: number[] = [];
    for (let sdI = 0; sdI < 2; sdI++) for (let i = 0; i < f.n; i++) for (let k = 0; k <= GS; k++) { const v = (sdI * f.n + i) * (GS + 1) + k; uv[v * 2] = k / GS; uv[v * 2 + 1] = i * STEP * 0.8; }
    for (let sdI = 0; sdI < 2; sdI++) for (let i = 0; i < f.n - 1; i++) for (let k = 0; k < GS; k++) {
      const a = (sdI * f.n + i) * (GS + 1) + k, b = a + 1, c = a + GS + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    gums.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gums.setIndex(idx);
  }
  const mIn = mk(inner, 'flesh'), mFilm = mk(film, 'water'), mShell = mk(shell, 'glass'), mGum = mk(gums, 'gum');
  for (const m of [mIn, mFilm, mShell, mGum]) { m.frustumCulled = false; root.add(m); }
  mFilm.renderOrder = 3;

  // teeth along both rims, leaning over the channel; a few gaps, a few broken, a few big canines
  const tooth: Built['tooth'] = [];
  for (let i = 9; i < f.n - 4; i++) for (const sd of [-1, 1]) {
    if (((i * 7 + (sd > 0 ? 3 : 0)) % 2) !== 0) continue;
    const h = hash(i * 1.37, sd * 9.1);
    if (h < 0.12) continue;
    const canine = h > 0.93;
    tooth.push({ ring: i, side: sd, len: canine ? 0.42 + h * 0.1 : 0.15 + hash(i, sd) * 0.16 * (h < 0.2 ? 0.4 : 1), tilt: 0.55 + hash(i * 3, 1) * 0.35, twist: (hash(i, 5) - 0.5) * 0.7, w: canine ? 0.9 : 0.55 + hash(i, 7) * 0.3 });
  }
  const teeth = new THREE.InstancedMesh(skin(toothGeo(), 'tooth'), matFor('tooth'), tooth.length);
  teeth.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(tooth.length * 3), 3);
  const col = new THREE.Color();
  tooth.forEach((t, k) => { col.setHex(0xffffff).lerp(new THREE.Color(0xc8a868), hash(k, 2) * 0.55); teeth.setColorAt(k, col); });
  teeth.frustumCulled = false;
  root.add(teeth);

  // THE MOUTH at the tower (round 35 send-back): wet glossy lips, a full set of big human teeth in two arches
  // (incisors, canines, premolars, molars with cusps) set in gums, the tongue lolling out over the lower lip,
  // a ridged palate under the upper jaw with the uvula hanging at the back over a dark throat, and strings of
  // saliva between the lips. All of it strips, lathes and boxes in the world pipeline (no sphere: no pole seam).
  // Mouth frame: x across, y up, z down the flume; the circle of the trough (radius R) is centred on its origin.
  const jaw = new THREE.Group();
  const lid = new THREE.Group();   // the upper jaw, authored in mouth coordinates (jaw is its hinge)
  const spitA: THREE.Vector3[] = [], spitB: THREE.Vector3[] = [];
  let mouth!: THREE.Group;
  {
    ringAt(f, 0);
    const basis = frameBasis(new THREE.Matrix4());
    mouth = new THREE.Group();
    mouth.position.copy(_p).addScaledVector(_up, R);
    mouth.quaternion.setFromRotationMatrix(basis);
    root.add(mouth);
    const HZ = 2.0;                       // the hinge, at the back of the palate
    jaw.position.set(0, R * 0.2, HZ);
    mouth.add(jaw);
    lid.position.set(0, -R * 0.2, -HZ);
    jaw.add(lid);
    const RIM = A - Math.PI / 2;          // the trough's rim as an angle from +x (0.21 rad)
    const at = (ang: number, r: number, z: number) => new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, z);
    // a tooth: geometry with its root at y 0 and tip at y 1, standing at p, tip along dir, face across along tan
    const place = (parent: THREE.Object3D, g: THREE.BufferGeometry, p: THREE.Vector3, dir: THREE.Vector3, tan: THREE.Vector3, sx: number, sy: number, sz: number, kind: Kind = 'enamel') => {
      const m = mk(g, kind);
      const y = dir.clone().normalize(), x = tan.clone().addScaledVector(y, -tan.dot(y)).normalize(), z = new THREE.Vector3().crossVectors(x, y);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      m.position.copy(p); m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    };
    const inc = incisorGeo(), fang = toothGeo(), molar = molarGeo(), premolar = molarGeo(0.6);

    // ---- the lips: fat, wet, a glossy band along each and a dark crease where they meet the mouth
    const lower = mk(new THREE.TorusGeometry(R + 0.3, 0.36, 14, 32, 2 * A), 'lipw', 6, 1);
    lower.rotation.z = -Math.PI / 2 - A;
    lower.scale.set(1, 1, 0.85);
    lower.position.z = -0.04;
    mouth.add(lower);
    const upArc = Math.PI * 2 - 2 * A + 0.4;
    const upper = mk(new THREE.TorusGeometry(R + 0.32, 0.38, 14, 32, upArc), 'lipw', 6, 1);
    upper.rotation.z = RIM - 0.2;
    upper.scale.set(1, 0.92, 0.85);
    upper.position.z = -0.04;
    lid.add(upper);
    // the corners: where the lips fold into the cheeks
    for (const sx of [-1, 1]) {
      const k = mk(new THREE.SphereGeometry(0.37, 14, 10), 'lipw', 2, 1);
      k.position.set(sx * (R + 0.3), R * 0.2, 0.05);
      k.scale.set(0.85, 1.05, 1.3);
      mouth.add(k);
    }

    // ---- the upper jaw: a ridged palate inside, a skin shell outside, closed at the back
    const PA0 = RIM - 0.06, PA1 = Math.PI - RIM + 0.06, PN = 16, PZ = 9;
    const roofR = (z: number) => R * (1 - 0.16 * clamp(z / HZ, 0, 1));
    const mkShell = (rr: (z: number) => number, z0: number, z1: number, kind: Kind, inward: boolean, sv: number) => {
      const g = strip(PZ, PN, (i, j) => [j / PN, (i / (PZ - 1)) * sv], undefined, inward);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PZ; i++) for (let j = 0; j <= PN; j++) {
        const z = z0 + (z1 - z0) * (i / (PZ - 1)), a = PA0 + (PA1 - PA0) * (j / PN), r = rr(z);
        pos.setXYZ(i * (PN + 1) + j, Math.cos(a) * r, Math.sin(a) * r * 0.92, z);
      }
      g.computeVertexNormals();
      return mk(g, kind);
    };
    lid.add(mkShell((z) => roofR(z) + 0.01, -0.02, HZ + 0.02, 'palate', false, 1));
    // the outside of the upper jaw: a fleshy dome that swells over the palate and rounds off at the back
    // (a quarter circle down to the palate's edge, so there is no flat back wall)
    const domeR = (z: number) => {
      const swell = 0.24 + 0.2 * Math.sin(Math.PI * clamp((z + 0.08) / (HZ + 0.1), 0, 1));
      const back = z > HZ - 0.45 ? Math.sqrt(Math.max(0, 1 - ((z - HZ + 0.45) / 0.75) ** 2)) : 1;
      return roofR(Math.min(z, HZ)) + 0.02 + (swell - 0.02) * back;
    };
    {
      const SZ = 14;
      const g = strip(SZ, PN, (i, j) => [j / PN * 1.5, (i / (SZ - 1)) * 2], undefined, true);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SZ; i++) for (let j = 0; j <= PN; j++) {
        const z = -0.08 + (HZ + 0.3 + 0.08) * (i / (SZ - 1)), a = PA0 + (PA1 - PA0) * (j / PN), r = domeR(z);
        pos.setXYZ(i * (PN + 1) + j, Math.cos(a) * r, Math.sin(a) * r * 0.92, z);
      }
      g.computeVertexNormals();
      lid.add(mk(g, 'skin'));
    }
    // the lower jaw's outside: cheeks and chin of the same flesh round the bottom, swelling under the lips
    // and narrowing back into the fibreglass of the flume behind the hinge
    {
      const LZ = 14, LN = 18;
      const g = strip(LZ, LN, (i, j) => [j / LN * 1.6, (i / (LZ - 1)) * 2], undefined, true);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < LZ; i++) for (let j = 0; j <= LN; j++) {
        // (it ends just behind the hinge, where the flume is still straight: its turn begins past the mouth)
        // (behind the hinge the cheek draws in: its top edge curves down the side and it settles flush onto the
        // fibreglass, so it ends in a rounded fold, not a cut edge standing off the flume)
        const z = -0.1 + (HZ + 0.55) * (i / (LZ - 1)), e = sstep(HZ - 0.5, HZ + 0.45, z);
        const th = (-A + 2 * A * (j / LN)) * (1 - 0.55 * e);
        const bell = Math.sin(Math.PI * clamp((z + 0.1) / (HZ + 0.55), 0, 1) ** 0.8);
        const r = R + 0.1 + 0.02 * (1 - e) + 0.24 * bell * (1 - 0.35 * Math.abs(th) / A);
        pos.setXYZ(i * (LN + 1) + j, Math.sin(th) * r, -Math.cos(th) * r, z);
      }
      g.computeVertexNormals();
      mouth.add(mk(g, 'skin'));
    }
    // the uvula: a wet teardrop hanging from the back of the palate over the throat
    {
      const pts: THREE.Vector2[] = [];
      for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push(new THREE.Vector2(Math.max(0.004, 0.05 + 0.035 * Math.sin(t * Math.PI * 0.9) + (t > 0.62 ? 0.05 * Math.sin(((t - 0.62) / 0.38) * Math.PI) : 0)), -t * 0.46)); }
      const g = new THREE.LatheGeometry(pts, 10);
      const uv = mk(g, 'uvula');
      uv.position.set(0, roofR(HZ - 0.3) * 0.92 - 0.02, HZ - 0.3);
      lid.add(uv);
    }

    // ---- the teeth. Upper arch: four incisors and two canines across the front of the upper jaw, premolars
    // and molars back along both sides; lower arch the same on the lower jaw's rims and front, the middle of the
    // lower front left to the tongue
    const upperRoots: THREE.Vector3[] = [], lowerRoots: THREE.Vector3[] = [];
    for (const sd of [-1, 1]) {
      // upper front: angle from straight up, out to the sides
      const front: [number, THREE.BufferGeometry, number, number, number][] = [[0.15, inc, 0.33, 0.46, 0.14], [0.44, inc, 0.29, 0.4, 0.13], [0.76, fang, 1.1, 0.5, 1.1]];
      for (const [da, g, sx, sy, sz] of front) {
        const a = Math.PI / 2 - sd * da, r = R - 0.02;
        const p = at(a, r, 0.16);
        place(lid, g, p, new THREE.Vector3(-Math.cos(a), -Math.sin(a) * 1.15, 0.05), new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), sx, sy, sz);
      }
      // upper side: premolars and molars hanging from the palate's edge, cusps down
      for (const [z, g, w, h] of [[0.5, premolar, 0.24, 0.24], [0.84, premolar, 0.25, 0.25], [1.2, molar, 0.32, 0.27], [1.58, molar, 0.33, 0.27], [1.94, molar, 0.3, 0.25]] as [number, THREE.BufferGeometry, number, number][]) {
        const a = sd > 0 ? PA0 + 0.1 : PA1 - 0.1, r = roofR(z) - 0.03;
        const p = at(a, r, z); p.y *= 0.92;
        place(lid, g, p, new THREE.Vector3(-sd * 0.25, -1, 0), new THREE.Vector3(0, 0, 1), w, h, w * 0.95);
        upperRoots.push(p.clone());
      }
      // lower front: up the sides of the U, leaning in over the channel
      for (const [th, g, sx, sy, sz] of [[0.62, inc, 0.24, 0.33, 0.12], [0.9, inc, 0.25, 0.35, 0.12], [1.2, fang, 0.95, 0.42, 0.95]] as [number, THREE.BufferGeometry, number, number, number][]) {
        const t = sd * th, r = R - 0.02;
        const p = new THREE.Vector3(Math.sin(t) * r, -Math.cos(t) * r, 0.16);
        place(mouth, g, p, new THREE.Vector3(-Math.sin(t), Math.cos(t) * 1.1 + 0.25, 0.05), new THREE.Vector3(Math.cos(t), Math.sin(t), 0), sx, sy, sz);
        lowerRoots.push(p.clone());
      }
      // lower side: premolars and molars on the rims, cusps up
      for (const [z, g, w, h] of [[0.5, premolar, 0.24, 0.24], [0.84, premolar, 0.25, 0.25], [1.2, molar, 0.32, 0.27], [1.58, molar, 0.33, 0.27], [1.94, molar, 0.3, 0.25]] as [number, THREE.BufferGeometry, number, number][]) {
        const p = new THREE.Vector3(sd * Math.sin(A) * (R - 0.04), -Math.cos(A) * (R - 0.04), z);
        place(mouth, g, p, new THREE.Vector3(-sd * 0.25, 1, 0), new THREE.Vector3(0, 0, 1), w, h, w * 0.95);
        lowerRoots.push(p.clone());
      }
    }
    // the gums the teeth stand in: a fat wet band along each arch
    const gumTube = (pts: THREE.Vector3[], r: number) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 7, false), 'gum', 8, 1);
    {
      const up: THREE.Vector3[] = [];
      for (let z = HZ + 0.05; z > 0.35; z -= 0.4) { const p = at(PA0 + 0.1, roofR(z) - 0.01, z); p.y *= 0.92; up.push(p); }
      for (let k = 0; k <= 8; k++) { const a = PA0 + 0.25 + (PA1 - PA0 - 0.5) * (k / 8); const p = at(a, R + 0.02, 0.2); p.y *= 0.92; up.push(p); }
      for (let z = 0.35; z < HZ + 0.1; z += 0.4) { const p = at(PA1 - 0.1, roofR(z) - 0.01, z); p.y *= 0.92; up.push(p); }
      lid.add(gumTube(up, 0.13));
      const lo: THREE.Vector3[] = [];
      for (const sd of [-1, 1]) {
        const side: THREE.Vector3[] = [];
        for (let z = HZ + 0.05; z > 0.35; z -= 0.4) side.push(new THREE.Vector3(sd * Math.sin(A) * (R + 0.01), -Math.cos(A) * (R + 0.01), z));
        for (let k = 0; k <= 4; k++) { const t = sd * (A - 0.15 - k * 0.22); side.push(new THREE.Vector3(Math.sin(t) * (R + 0.02), -Math.cos(t) * (R + 0.02), 0.2)); }
        lo.push(...(sd < 0 ? side : side.reverse()));
      }
      // (two runs: left and right of the tongue)
      mouth.add(gumTube(lo.slice(0, lo.length / 2), 0.12));
      mouth.add(gumTube(lo.slice(lo.length / 2), 0.12));
    }
    // the tongue: lolling out of the lower lip, a groove down it, the flume's tongue band going on behind
    {
      const TN = 10, TA = 8;
      const g = strip(TN, TA, (i, j) => [j / TA, i / (TN - 1)], undefined, false);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < TN; i++) for (let j = 0; j <= TA; j++) {
        const v = i / (TN - 1), z = 0.22 + v * 2.2, tip = Math.sqrt(sstep(0.22, 0.62, z));
        const w = 0.5 * (0.35 + 0.65 * tip) * (1 - 0.12 * v);
        const u = j / TA * 2 - 1, th = u * w / R;
        const lift = (0.12 * (1 - u * u) + 0.03) * (0.4 + 0.6 * tip);
        const r = R - 0.02 - lift;
        pos.setXYZ(i * (TA + 1) + j, Math.sin(th) * r, -Math.cos(th) * r, z);
      }
      g.computeVertexNormals();
      mouth.add(mk(g, 'tongue'));
    }
    // the strings of saliva between the lips: anchors on the upper lip (lid) and the lower lip (mouth)
    for (const [ua, lt] of [[RIM + 0.32, A - 0.32], [RIM + 0.7, A - 0.75], [Math.PI - RIM - 0.4, -(A - 0.42)], [Math.PI - RIM - 0.85, -(A - 0.95)], [Math.PI / 2 + 0.25, -0.35]] as [number, number][]) {
      spitA.push(at(ua, R - 0.05, 0.04).multiply(new THREE.Vector3(1, 0.92, 1)));
      spitB.push(new THREE.Vector3(Math.sin(lt) * (R - 0.02), -Math.cos(lt) * (R - 0.02), 0.04));
    }
  }
  // the strings: SN tubes of SM segments, rebuilt every frame between the lips (src: animate)
  const SN = spitA.length, SM = 10, SK = 4;
  const spitGeo = new THREE.BufferGeometry();
  {
    const nv = SN * (SM + 1) * SK;
    spitGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    spitGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    const uv = new Float32Array(nv * 2), idx: number[] = [];
    for (let n = 0; n < SN; n++) for (let i = 0; i <= SM; i++) for (let k = 0; k < SK; k++) { const v = (n * (SM + 1) + i) * SK + k; uv[v * 2] = k / SK; uv[v * 2 + 1] = i / SM; }
    for (let n = 0; n < SN; n++) for (let i = 0; i < SM; i++) for (let k = 0; k < SK; k++) {
      const a = (n * (SM + 1) + i) * SK + k, b = (n * (SM + 1) + i) * SK + ((k + 1) % SK), c = a + SK, d = b + SK;
      idx.push(a, c, b, b, c, d);
    }
    spitGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); spitGeo.setIndex(idx);
  }
  const spitMesh = mk(spitGeo, 'spit');
  spitMesh.frustumCulled = false; spitMesh.renderOrder = 3;
  root.add(spitMesh);
  // the throat: the gullet under the upper jaw goes dark, so the open mouth shows a dark way down
  {
    const ca = inner.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < f.n; i++) {
      const s = i * STEP, k = 1 - 0.68 * sstep(0.5, 1.5, s) * (1 - sstep(2.2, 3.0, s));
      for (let j = 0; j <= NA; j++) { const v = i * (NA + 1) + j; ca.setXYZ(v, k, k * 0.9, k * 0.92); }
    }
    ca.needsUpdate = true;
  }

  // the posts: galvanised steel, a saddle under the flume, a base plate on the deck, roots grown down from the flesh
  const postGeo = new THREE.CylinderGeometry(0.075, 0.09, 1, 8), plateGeo = new THREE.BoxGeometry(0.42, 0.05, 0.42), saddleGeo = new THREE.BoxGeometry(R * 1.9, 0.08, 0.22);
  // (where the generator stood them: src/world/gen/z_deepend.ts makes their tiles solid)
  const postsAt = (z.meta as any).deepend?.posts as [number, number, number][] | undefined;
  const rings: number[] = [];
  if (postsAt) for (const [px, pz] of postsAt) {
    let i = 0, best = 1e9;
    for (let k = 0; k < f.n; k++) { const d = (f.P[k * 3] - px) ** 2 + (f.P[k * 3 + 2] - pz) ** 2; if (d < best) { best = d; i = k; } }
    rings.push(i);
  } else for (let s = 3.5; s < f.L - 11; s += 6.5) rings.push(Math.round(s / STEP));
  for (const i of rings) {
    ringAt(f, i);
    const gx = Math.floor(_p.x), gz = Math.floor(_p.z);
    if (!z.inb(gx, gz) || !z.floor[z.idx(gx, gz)]) continue;
    const g0 = z.heightAt(gx, gz), top = _p.y - 0.12;
    if (top - g0 < 0.3) continue;
    const post = mk(postGeo, 'steel');
    post.position.set(_p.x, (g0 + top) / 2, _p.z); post.scale.y = top - g0;
    root.add(post);
    const plate = mk(plateGeo, 'steel'); plate.position.set(_p.x, g0 + 0.025, _p.z); root.add(plate);
    const sad = mk(saddleGeo, 'steel', 2, 1);
    sad.position.copy(_p).addScaledVector(_up, -0.08);
    sad.quaternion.setFromRotationMatrix(frameBasis(_mb));
    root.add(sad);
    // roots: two thin spirals of flesh down the top of the post
    for (const ph of [0, Math.PI]) {
      const pts: THREE.Vector3[] = [];
      const drop = Math.min(top - g0 - 0.2, 1.4 + hash(i, ph) * 1.2);
      for (let k = 0; k <= 10; k++) { const a = ph + k * 0.75, y = top - (k / 10) * drop; pts.push(new THREE.Vector3(_p.x + Math.cos(a) * 0.11, y, _p.z + Math.sin(a) * 0.11)); }
      const root2 = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.032, 5, false), 'gum', 4, 1);
      root.add(root2);
    }
  }

  // the tooth gates
  const gates: Gate[] = [];
  const gTooth = toothGeo();
  for (const fr of GATE_AT) {
    const s = fr * f.L, ring = Math.round(s / STEP);
    ringAt(f, ring);
    const g = new THREE.Group();
    g.position.copy(_p).addScaledVector(_up, R);
    g.quaternion.setFromRotationMatrix(frameBasis(_mb));
    root.add(g);
    const half = (sx: number) => {
      const h = new THREE.Group();
      h.position.set(sx * R * Math.sin(A), -R * Math.cos(A), 0);
      g.add(h);
      const bar = mk(new THREE.CylinderGeometry(0.11, 0.13, R * 0.98, 8), 'gum', 1, 2);
      bar.rotation.z = Math.PI / 2; bar.position.x = -sx * R * 0.49;
      h.add(bar);
      const knot = mk(new THREE.SphereGeometry(0.2, 10, 8), 'lip'); knot.scale.set(1, 1.1, 1.3); h.add(knot);
      for (let k = 0; k < 5; k++) {
        const t = mk(gTooth, 'tooth');
        t.position.set(-sx * (0.18 + k * 0.16), -0.06, (k % 2 ? 0.06 : -0.06));
        t.rotation.set(Math.PI + (k % 2 ? 0.12 : -0.12), 0, sx * 0.1);
        const L = 0.3 + hash(k, sx + fr) * 0.16;
        t.scale.set(0.9, L, 0.9);
        h.add(t);
      }
      return h;
    };
    const Lh = half(-1), Rh = half(1);
    gates.push({ s, ring, g, L: Lh, Rh, ang: 1.7, want: 1.7, state: 0, idleT: 4 + Math.random() * 8, holdT: 0 });
  }

  // the swallows: muscle bands round the outside that roll down the flume (the idle breath, and the chase)
  const bandGeo = new THREE.TorusGeometry(R + 0.16, 0.1, 6, 16, 2 * A + 0.1);
  const bands: Band[] = [];
  for (let k = 0; k < 3; k++) {
    const mesh = mk(bandGeo, 'gum', 5, 1); mesh.visible = false; root.add(mesh);
    bands.push({ s: -999, amp: 0, v: 0, mesh, chase: false });
  }
  bands[0].s = 0; bands[0].amp = 0.2; bands[0].v = 2.4;
  bands[1].s = f.L * 0.5; bands[1].amp = 0.16; bands[1].v = 2.1;

  G.pr.scene.add(root);
  const b: Built = { zone: z.key, root, f, curve, inner, film, gums, teeth, tooth, jaw, jawAng: 0.4, jawWant: 0.4, gates, bands, sq: new Float32Array(f.n), br: new Float32Array(f.n), t: 0, snoreT: 3,
    mouth, lid, spit: { geo: spitGeo, A: spitA, B: spitB, M: SM, K: SK, snap: spitA.map(() => 0) } };
  animate(b, 0);
  return b;
}
function dispose(b: Built) {
  b.root.removeFromParent();
  b.root.traverse((o: any) => { if (o.geometry) o.geometry.dispose?.(); });
}

// ---------------------------------------------------------------- per frame: breathe, swallow, the jaws and gates
function animate(b: Built, dt: number) {
  b.t += dt;
  const f = b.f, n = f.n, t = b.t;
  // squeeze and breath along the flume
  b.sq.fill(0);
  for (const bd of b.bands) {
    if (bd.amp <= 0) { bd.mesh.visible = false; continue; }
    bd.s += bd.v * dt;
    if (!bd.chase && bd.s > f.L + 3) { bd.s = -3; }
    const c = bd.s / STEP, w = 1.4 / STEP;
    for (let i = Math.max(0, Math.floor(c - w * 3)); i < Math.min(n, Math.ceil(c + w * 3)); i++) { const d = (i - c) / w; b.sq[i] = Math.max(b.sq[i], bd.amp * Math.exp(-d * d)); }
    const ri = Math.round(clamp(bd.s, 0, f.L) / STEP);
    bd.mesh.visible = bd.s > 0 && bd.s < f.L;
    if (bd.mesh.visible) {
      ringAt(f, Math.min(n - 1, ri));
      bd.mesh.position.copy(_p).addScaledVector(_up, R);
      bd.mesh.quaternion.setFromRotationMatrix(frameBasis(_mb));
      bd.mesh.rotateZ(-Math.PI / 2 - A - 0.05);
      const k = 1 - bd.amp * 0.55;
      bd.mesh.scale.set(k, 1, 1 + bd.amp * 1.4);
    }
  }
  for (let i = 0; i < n; i++) b.br[i] = 0.022 * Math.sin(i * STEP * 0.45 - t * 1.3);
  // the gullet wall
  const pos = b.inner.attributes.position as THREE.BufferAttribute, pa = pos.array as Float32Array;
  for (let i = 0; i < n; i++) {
    const s = i * STEP, pinch = b.sq[i] * 0.8, br = b.br[i];
    for (let j = 0; j <= NA; j++) {
      const th = -A + (2 * A * j) / NA;
      const r = R * (1 + br * Math.abs(Math.sin(th))) - tongue(th) - rugae(s, th);
      wall(_a, i, th, r, pinch, f);
      const k = (i * (NA + 1) + j) * 3; pa[k] = _a.x; pa[k + 1] = _a.y; pa[k + 2] = _a.z;
    }
  }
  pos.needsUpdate = true; b.inner.computeVertexNormals();
  const fp = b.film.attributes.position as THREE.BufferAttribute, fa = fp.array as Float32Array;
  for (let i = 0; i < n; i++) {
    const pinch = b.sq[i] * 0.8;
    for (let j = 0; j <= 6; j++) {
      const th = -0.62 + (1.24 * j) / 6;
      wall(_a, i, th, R - tongue(th) - 0.018 - (Math.abs(th) > 0.5 ? 0.01 : 0), pinch, f);
      const k = (i * 7 + j) * 3; fa[k] = _a.x; fa[k + 1] = _a.y; fa[k + 2] = _a.z;
    }
  }
  fp.needsUpdate = true; b.film.computeVertexNormals();
  // the water runs down the flume
  const fu = b.film.attributes.uv as THREE.BufferAttribute, fuv = fu.array as Float32Array;
  for (let i = 0; i < n; i++) { const v = (i * STEP) / 3 - t * 0.55; for (let j = 0; j <= 6; j++) fuv[(i * 7 + j) * 2 + 1] = v; }
  fu.needsUpdate = true;
  // gums ride the rims
  const gp = b.gums.attributes.position as THREE.BufferAttribute, ga = gp.array as Float32Array;
  for (let sdI = 0; sdI < 2; sdI++) {
    const th = sdI ? A : -A;
    for (let i = 0; i < n; i++) {
      const pinch = b.sq[i] * 0.8, r = R * (1 + b.br[i]) + 0.04;
      wall(_a, i, th, r, pinch, f);
      const o = i * 3;
      const rx = Math.sin(th), ry = -Math.cos(th);
      for (let k = 0; k <= GS_; k++) {
        const ang = (k / GS_) * Math.PI * 2;
        const ca = Math.cos(ang) * 0.12, sa = Math.sin(ang) * 0.1;
        // a ring round the rim point: out along the wall's normal and along the up axis
        const nx = f.Sd[o] * rx * ca + f.Up[o] * (ry * ca + sa), ny = f.Sd[o + 1] * rx * ca + f.Up[o + 1] * (ry * ca + sa), nz = f.Sd[o + 2] * rx * ca + f.Up[o + 2] * (ry * ca + sa);
        const v = ((sdI * n + i) * (GS_ + 1) + k) * 3; ga[v] = _a.x + nx; ga[v + 1] = _a.y + ny; ga[v + 2] = _a.z + nz;
      }
    }
  }
  gp.needsUpdate = true; b.gums.computeVertexNormals();
  // teeth on the rims, leaning in; they bristle where a swallow passes
  for (let k = 0; k < b.tooth.length; k++) {
    const tt = b.tooth[k], i = tt.ring, th = tt.side * A;
    const pinch = b.sq[i] * 0.8;
    wall(_a, i, th, R * (1 + b.br[i]) + 0.02, pinch, f);
    const o = i * 3;
    const lean = tt.tilt + b.sq[i] * 0.9;
    _b.set(-f.Sd[o] * tt.side * Math.sin(lean) + f.Up[o] * Math.cos(lean), -f.Sd[o + 1] * tt.side * Math.sin(lean) + f.Up[o + 1] * Math.cos(lean), -f.Sd[o + 2] * tt.side * Math.sin(lean) + f.Up[o + 2] * Math.cos(lean)).normalize();
    _q.setFromUnitVectors(UPV, _b);
    _t.fromArray(f.T, o); _q2.setFromAxisAngle(_b, tt.twist); _q.premultiply(_q2);
    _s3.set(tt.w * 0.6, tt.len, tt.w * 0.6);
    b.teeth.setMatrixAt(k, _m.compose(_a, _q, _s3));
  }
  b.teeth.instanceMatrix.needsUpdate = true;
  // the jaw at the tower
  b.jawAng += (b.jawWant + (ride ? 0 : Math.sin(t * 0.55) * 0.12) - b.jawAng) * Math.min(1, dt * (b.jawWant > 0.9 ? 3 : 7));
  b.jaw.rotation.x = b.jawAng;
  stepSpit(b, dt);
  // gates
  for (const g of b.gates) {
    if (!ride) {
      // idle: now and then one snaps shut and opens again
      g.idleT -= dt;
      if (g.idleT <= 0 && g.want > 1) { g.want = -0.1; g.holdT = 0.5; g.idleT = 7 + Math.random() * 9; const p = G.local; if (p && Math.hypot(p.x - g.g.position.x, p.z - g.g.position.z) < 18) G.audio?.at?.('swivel_bite', g.g.position.x, g.g.position.z, 0.5); }
      if (g.want < 1 && (g.holdT -= dt) <= 0) g.want = 1.7;
    }
    const sp = g.want < g.ang ? 9 : 3.2;
    g.ang += clamp(g.want - g.ang, -sp * dt, sp * dt);
    g.Rh.rotation.z = -g.ang; g.L.rotation.z = g.ang;
  }
  // the throat breathes out at the bottom: the water pours on into the pool
  if ((b.snoreT -= dt) <= 0) {
    b.snoreT = 5 + Math.random() * 6;
    const p = G.local;
    ringAt(f, 0);
    if (p && Math.hypot(p.x - _p.x, p.z - _p.z) < 14) G.audio?.at?.('bh_gurgle', _p.x, _p.z, 0.45);
  }
  const end = f.n - 1;
  ringAt(f, end);
  (G as any).water?.pour?.(_p.x, _p.y + 0.25, _p.z, 0.3, 1);
}
const GS_ = 6;

// ---------------------------------------------------------------- the ride
// on the back, feet first down the tongue, arms up and out to the gums, head lifted to see the next teeth coming
const ALLJ: JointName[] = ['hips', 'spine', 'chest', 'neck', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const SJ = (P: Pose, j: JointName, x: number, y = 0, z = 0) => { P[j] = [x, y, z]; };
registerPose('dp_slide', (t, _dur, _inp, time) => {
  const P: Pose = {};
  const k = sstep(0, 0.45, t);
  const r = ride, kick = r && r.kickT > 0 ? Math.sin(Math.min(1, r.kickT / 0.35) * Math.PI) : 0, grip = r && r.grip > 0 ? 1 : 0;
  const judder = Math.sin(time * 29) * 0.05 * k, sway = Math.sin(time * 3.7) * 0.14 * k, writhe = grip * Math.sin(time * 17) * 0.35;
  SJ(P, 'thighL', (-1.45 + kick * 0.9 + writhe) * k, 0, 0.14 * k); SJ(P, 'shinL', 0.12 * k + judder + kick * 0.4); SJ(P, 'footL', 0.25 * k);
  SJ(P, 'thighR', (-1.35 + kick * 1.1 - writhe) * k, 0, -0.14 * k); SJ(P, 'shinR', 0.22 * k - judder + kick * 0.3); SJ(P, 'footR', 0.25 * k);
  SJ(P, 'spine', -0.35 * k, sway * 0.4, 0); SJ(P, 'chest', -0.15 * k, 0, sway * 0.3 + writhe * 0.3); SJ(P, 'neck', 0.4 * k); SJ(P, 'head', 0.5 * k + judder, sway * 0.5, 0);
  SJ(P, 'uarmL', -2.2 * k, 0, (0.95 + sway * 0.3) * k); SJ(P, 'farmL', -0.4 * k + judder * 2); SJ(P, 'uarmR', -2.1 * k, 0, (-0.95 + sway * 0.3) * k); SJ(P, 'farmR', -0.5 * k - judder * 2);
  P.bodyPitch = -1.05 * k; P.rootY = -0.62 * k; P.bodyRoll = sway * 0.5 + writhe * 0.2;
  P.gripL = 0.6; P.gripR = 0.6;
  return { pose: P, mask: ALLJ };
}, { noIK: true, dur: 60 });
interface Ride { p: Player; s: number; v: number; t: number; chase: Band | null; grip: number; gripT: number; hold: number; rumT: number; told: Record<string, boolean>; dur: number; kickT: number }
let ride: Ride | null = null;
const TOLD: Record<string, boolean> = {};

function hurt(p: Player, dmg: number, kinds: ('bite' | 'laceration' | 'bruise' | 'fracture')[], parts?: string[]) {
  applyHitToPlayer(p, { dmg, kinds, corrupt: 0, height: 0.4, knock: 0, from: [p.x, p.z], grab: false, parts, by: 'dp_slide' } as any);
}
function think(p: Player, key: string, text: string) { if (TOLD[key]) return; TOLD[key] = true; bus.emit('think', p, text); }

/** start the ride from the top of the tower (also the walkthrough's and the shots' way in) */
export function startMouth(): boolean {
  const p = G.local;
  if (!p || ride || p.zoneKey !== 'deepend' || p.body?.dead) return false;
  const z = G.zones.get(p.zoneKey);
  if (!B && z) B = build(z);
  if (!B) return false;
  const b = B;
  ride = { p, s: 0, v: 3.5, t: 0, chase: null, grip: 0, gripT: 0, hold: 0, rumT: 0, told: {}, dur: b.f.L / 4 + 20, kickT: 0 };
  G.transitioning = true;
  p.actions.clear();
  p.vx = p.vz = 0;
  p.playAnim('dp_slide', ride.dur);
  b.jawWant = 1.25;
  for (const g of b.gates) { g.state = 0; g.want = 1.7; }
  ringAt(b.f, 0);
  G.audio?.at?.('bh_squelch', _p.x, _p.z, 0.9);
  G.audio?.at?.('whoosh', _p.x, _p.z, 0.7);
  bus.emit('noise', { x: p.x, z: p.z, radius: 12, kind: 'thud', zone: p.zoneKey, by: p.id });
  return true;
}

function stepRide(dt: number) {
  const r = ride!, b = B!, p = r.p, f = b.f;
  if (p.body?.dead || p.zoneKey !== b.zone) { endRide(false); return; }
  r.t += dt;
  r.kickT = Math.max(0, r.kickT - dt);
  // the lips close behind once the rider is past them
  if (r.s > 2.6 && b.jawWant > 0.5) {
    b.jawWant = -0.05;
    ringAt(f, 0);
    G.audio?.at?.('swivel_bite', _p.x, _p.z, 1); G.audio?.at?.('bh_gulp', _p.x, _p.z, 0.9);
    shake(0.35, 0.3);
    // and the swallow starts behind
    const bd = b.bands[2];
    bd.s = -2; bd.amp = 0.55; bd.v = 5.2; bd.chase = true; r.chase = bd;
  }
  if (r.t > 4 && b.jawWant < 0.2) b.jawWant = 0.4;
  // speed: gathering down the slope, paddling with Shift, a bite or a grip kills it
  const i = Math.min(f.n - 2, Math.floor(r.s / STEP));
  const slope = -(f.P[(i + 1) * 3 + 1] - f.P[i * 3 + 1]) / STEP;
  const paddle = G.input?.down?.('run') ? 3.4 : 0;
  const vT = clamp(7 + slope * 26 + paddle, 4.5, 15);
  if (r.hold > 0) { r.hold -= dt; r.v = 0.4; }
  else r.v += clamp(vT - r.v, -2 * dt, (paddle ? 5 : 3.5) * dt);
  // the chase: the swallow speeds up; caught, it grips and crushes until the unit wriggles out
  const ch = r.chase;
  if (ch) {
    ch.v = Math.min(10.4, 5.2 + r.t * 0.24);
    if (r.grip > 0) {
      ch.s = r.s - 0.2; r.v = Math.min(r.v, ch.v * 0.35); r.s = Math.max(r.s, ch.s + 0.2);
      r.gripT -= dt;
      if (r.gripT <= 0) { r.gripT = 0.7; hurt(p, 4, ['bruise'], ['torso_u', 'torso_l']); G.audio?.at?.('bh_squelch', p.x, p.z, 0.8); shake(0.25, 0.25); }
      if (G.input?.hit?.('jump') || G.input?.hit?.('run')) {
        r.grip -= 1; G.audio?.at?.('gore_squelch', p.x, p.z, 0.6); punch(0.03, 0.12);
        if (r.grip <= 0) { r.grip = 0; ch.s = r.s - 7; r.v = 10; shake(0.4, 0.3); G.audio?.at?.('whoosh', p.x, p.z, 0.8); }
      }
    } else if (ch.s > r.s - 0.6 && r.s < f.L - 6) {
      r.grip = 4; r.gripT = 0.2;
      G.audio?.at?.('bh_swallow', p.x, p.z, 1); shake(0.5, 0.4);
      think(p, 'grip', 'It is swallowing me. Kick. Kick.');
    }
  }
  r.s = Math.min(f.L, r.s + r.v * dt);
  // the gates: lower as the rider comes; Space kicks them open, else they bite
  for (const g of b.gates) {
    if (g.state) continue;
    const d = g.s - r.s;
    if (d < 11) g.want = clamp(1.7 * ((d - 3) / 8), -0.05, 1.7);
    if (d < 11 && d > 6) think(p, 'gate', 'Teeth. Coming down across the slide.');
    if (d > 0 && d < 3.6 && G.input?.hit?.('jump')) {
      g.state = 1; g.want = 2.1; g.ang = Math.max(g.ang, 1.2); r.kickT = 0.35;
      G.audio?.at?.('gore_wet_hit', p.x, p.z, 1); G.audio?.at?.('bh_squelch', p.x, p.z, 0.7);
      shake(0.3, 0.2); punch(0.05, 0.15); r.v *= 0.92;
    } else if (d <= 0) {
      g.state = 2; g.want = -0.3; g.ang = Math.min(g.ang, 0.2); g.holdT = 0.7;
      G.audio?.at?.('swivel_bite', p.x, p.z, 1.1); G.audio?.at?.('bh_chew', p.x, p.z, 1);
      hurt(p, 13, ['bite', 'laceration'], ['thigh_l', 'thigh_r', 'shin_l', 'shin_r']);
      bus.emit('bloodied', p, 'thigh_l', 0.8); bus.emit('bloodied', p, 'thigh_r', 0.6);
      shake(0.65, 0.35); punch(0.08, 0.2);
      r.v *= 0.3; r.hold = 0.45;
      think(p, 'bit', 'Kick them before they shut.');
    }
  }
  for (const g of b.gates) if (g.state === 2 && g.holdT > 0 && (g.holdT -= dt) <= 0) g.want = 1.7;
  // place the unit on the tongue, feet first down the flume
  const u = r.s / f.L;
  b.curve.getPointAt(u, _a); b.curve.getTangentAt(u, _b);
  const ii = Math.min(f.n - 1, Math.round(r.s / STEP));
  _up.fromArray(f.Up, ii * 3);
  p.x = _a.x + _up.x * 0.1; p.z = _a.z + _up.z * 0.1; p.y = _a.y + _up.y * 0.1 + 0.04;
  p.vx = p.vz = 0;
  p.facing = Math.atan2(_b.z, _b.x);
  if (r.t > r.rumT) {
    r.rumT = r.t + clamp(1.6 / Math.max(1, r.v), 0.12, 0.4);
    G.audio?.at?.(Math.random() < 0.5 ? 'water_lap' : 'bh_squelch', p.x, p.z, 0.25 + Math.min(0.4, r.v * 0.03));
    shake(0.04 + Math.min(0.12, r.v * 0.012), 0.15);
  }
  if (r.s >= f.L - 0.01) endRide(true);
}

function endRide(out: boolean) {
  const r = ride; ride = null;
  G.transitioning = false;
  if (!r) return;
  const p = r.p;
  p.stopAnim?.('dp_slide');
  if (r.chase) { r.chase.amp = 0; r.chase.chase = false; r.chase.mesh.visible = false; }
  if (B) for (const g of B.gates) { g.state = 0; g.want = 1.7; }
  if (!out) return;
  // spat out of the throat, deep into the pool
  const tx = Math.floor(p.x), ty = Math.floor(p.z);
  const z = G.zones.get(p.zoneKey);
  const lv = (G as any).water?.levelAt?.(p.x, p.z) as number | null;
  if (z && lv !== null && lv !== undefined) {
    const fl = z.heightAt(tx, ty);
    const room = Math.max(0, lv - 1.44 - (fl - 1.1));
    setDiveDepth(p, Math.min(room, 2.6));
    p.y = lv - 1.44 - Math.min(room, 2.6);
  }
  const dx = Math.cos(p.facing), dz = Math.sin(p.facing);
  p.vx = dx * 3; p.vz = dz * 3;
  (G as any).water?.splash?.(p.x, p.z, 2.2, false);
  G.audio?.at?.('lifeguard_splash', p.x, p.z, 1.2);
  G.audio?.at?.('bh_gulp', p.x, p.z, 0.8);
  bubble(p.x, p.y + 0.8, p.z, 34, 0.7);
  shake(0.6, 0.45); punch(0.07, 0.25);
  bus.emit('noise', { x: p.x, z: p.z, radius: 14, kind: 'splash', zone: p.zoneKey, by: p.id });
  G.missions?.set?.('deep:slid');
}

// ---------------------------------------------------------------- the menu on the tower, the system
class ClimbAction extends TimedAction {
  constructor(p: Player) { super(p); this.name = 'Climb'; this.duration = 1.1; this.anim = 'loot' as any; this.showBar = false; this.fixedTime = true; }
  update() {}
  perform() { startMouth(); }
}
bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => {
  if (!o || o.key !== 'dp_slide_tower' || !p.isLocal) return;
  out.unshift({ label: 'Slide', action: () => { queueAt(p, o.x + 1, o.y + 1, new ClimbAction(p), 1.9, false); } });
});

function step(dt: number) {
  const p = G.local;
  if (!p) return;
  const z = G.zones?.get(p.zoneKey) as Zone | undefined;
  if (!z || z.key !== 'deepend') { if (B) { dispose(B); B = null; } if (ride) endRide(false); return; }
  if (!B || B.zone !== z.key) { if (B) dispose(B); B = build(z); }
  if (!B) return;
  if (ride) { try { stepRide(dt); } catch (e) { console.error('deepSlide ride', e); endRide(false); } }
  animate(B, dt);
}
let sys = false;
bus.on('enterZone', () => {
  const g: any = G;
  if (sys || !g?.addSystem) return;
  sys = true;
  g.addSystem({ name: 'deepSlide', update: (dt: number) => { try { step(dt); } catch (e) { console.error('deepSlide', e); } } });
});
(globalThis as any).__deepSlide = {
  start: startMouth,
  get active() { return !!ride; },
  get state() { return ride ? { s: ride.s, L: B?.f.L, v: ride.v, grip: ride.grip, chase: ride.chase?.s } : null; },
  /** jump the rider along the flume (shots, tests) */
  seek(s: number) { if (!ride || !B) return; ride.s = s; ride.v = Math.max(ride.v, 7); for (const g of B.gates) if (g.s < s) g.state = 1; if (ride.chase) { ride.chase.s = s - 9; ride.grip = 0; } },
  gate(k: number, ang: number) { const g = B?.gates[k]; if (g) { g.want = ang; g.ang = ang; } },
  jaw(a: number) { if (B) { B.jawWant = a; B.jawAng = a; } },
  get built() { return B; },
  /** the mouth's world position and the flume's direction out of it (shots) */
  get mouth() { if (!B) return null; ringAt(B.f, 0); return { p: B.mouth.getWorldPosition(new THREE.Vector3()).toArray(), t: _t.toArray() }; },
};
