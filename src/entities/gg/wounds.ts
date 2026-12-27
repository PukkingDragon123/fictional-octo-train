// Wounds painted into a unit's own skin and clothes, at the spot they landed. Each WoundMark (src/survival/wounds.ts) is
// drawn in millimetres on the surface of the body (rest pose), so a cut runs on across the edge of a polygon, blood runs
// down from the thigh to the boot, and the picture is the same at any page size. A wound is drawn as a small relief
// (the light comes from above, as on everything else): lips that catch it, a bed that lies in their shadow, thread that
// sits on the skin, gauze in overlapping turns.
import type { WoundMark } from '../../survival/wounds';
import type { Props, Seg } from './types';
import type { Face } from './mesh';
import type { Ctx } from './paint';
import { h2, vnoise, vnoise3, over, scaleO, mixc, clamp01, sstep, type O4 } from './lib';

const D2R = Math.PI / 180;
const keyOf = (part: string) => (part.startsWith('torso') ? part : part.replace(/_[lr]$/, ''));

// ---------------------------------------------------------------- where a mark sits
/** heights of a part (bottom, top) and the axis it is wound round */
function spanOf(P: Props, part: string): { y0: number; y1: number; ax: number; az: number; sx: number; cyl: boolean } {
  const k = keyOf(part), sx = part.endsWith('_r') && !part.startsWith('torso') ? -1 : 1, H = P.H;
  const arm = (y0: number, y1: number, cyl = true) => ({ y0, y1, ax: sx * P.shX, az: P.armZ + 0.003 * H, sx, cyl });
  const leg = (y0: number, y1: number, cyl = true) => ({ y0, y1, ax: sx * P.hipX, az: 0, sx, cyl });
  const mid = (y0: number, y1: number, az = 0, cyl = false) => ({ y0, y1, ax: 0, az, sx: 1, cyl });
  switch (k) {
    case 'uarm': return arm(P.elbowY, P.shoulderY - 0.02 * H);
    case 'farm': return arm(P.wristY, P.elbowY);
    case 'hand': return arm(P.fing2Y, P.wristY, false);
    case 'thigh': return leg(P.kneeY, P.crotchY);
    case 'shin': return leg(P.ankleY, P.kneeY);
    case 'foot': return { ...leg(0, P.ankleY, false), az: P.footL * 0.2 };
    case 'neck': return mid(P.neckBase, P.chin + 0.05 * P.hu, -0.01 * H, true);
    case 'head': return mid(P.chin, P.crown, P.hcz);
    case 'torso_l': return mid(P.crotchY + 0.06 * H, P.waistY + 0.02 * H);
    case 'groin': return mid(P.crotchY, P.crotchY + 0.06 * H);
    default: return mid(P.waistY + 0.02 * H, P.shoulderY);
  }
}
const groupOf = (part: string) => { const k = keyOf(part); return /^(uarm|farm|hand)$/.test(k) ? 'arm' + part.slice(-2) : /^(thigh|shin|foot)$/.test(k) ? 'leg' + part.slice(-2) : k === 'head' ? 'head' : k === 'neck' ? 'neck' : 'trunk'; };
/** which limb a bone belongs to: blood runs on from one part of it to the next */
export function boneGroup(bone: string): string {
  if (bone === 'head' || bone === 'hair') return 'head';
  if (bone === 'neck') return 'neck';
  const sd = bone.endsWith('R') ? '_r' : '_l';
  if (/^(uarm|farm|hand|fing|thumb)/.test(bone)) return 'arm' + sd;
  if (/^(thigh|shin|foot)/.test(bone)) return 'leg' + sd;
  return 'trunk';
}

export interface Spot { C: number[]; N: number[]; bone: string }
/** the point of the (rest pose) surface under a mark: a ray out from the part's axis to the outermost face it meets */
export function spotOn(P: Props, faces: Face[], part: string, deg: number, h: number): Spot {
  const S = spanOf(P, part), y = S.y0 + (S.y1 - S.y0) * h, a = deg * D2R, D = [Math.sin(a) * S.sx, 0, Math.cos(a)], g = groupOf(part);
  let best = -1, bone = '', N = D;
  for (const f of faces) {
    if (f.kind !== 'side' || boneGroup(f.seg.bone) !== g || f.seg.y0 > y + 0.002 || f.seg.y1 < y - 0.002) continue;
    const m = f.seg.mat;
    if (m === 'hair' || m === 'hat' || m === 'hat2' || m === 'acc') continue;
    const nd = f.N[0] * D[0] + f.N[2] * D[2]; if (nd < 0.05) continue;
    const t = (f.N[0] * (f.o[0] - S.ax) + f.N[1] * (f.o[1] - y) + f.N[2] * (f.o[2] - S.az)) / nd;
    if (t <= best || t > 0.4) continue;
    const q = [S.ax + D[0] * t - f.o[0], y - f.o[1], S.az + D[2] * t - f.o[2]];
    const s = q[0] * f.U[0] + q[1] * f.U[1] + q[2] * f.U[2];
    if (s < f.s0 - 0.001 || s > f.s1 + 0.001) continue;
    best = t; bone = f.seg.bone; N = f.N;
  }
  if (best < 0) { best = g === 'head' ? P.hw + 0.004 : g === 'trunk' ? P.chestZ : g === 'neck' ? P.hu * 0.22 : 0.03; bone = part.startsWith('torso') ? 'chest' : g === 'trunk' ? 'hips' : g === 'head' ? 'head' : keyOf(part) + (S.sx > 0 ? 'L' : 'R'); }
  return { C: [S.ax + D[0] * best, y, S.az + D[2] * best], N: S.cyl ? D : N, bone };
}

/** half the height of a dressing (mm) */
const halfBand = (m: WoundMark) => { const k = keyOf(m.p); return k === 'hand' ? 24 : k === 'foot' ? 22 : k === 'neck' ? 26 : k === 'head' ? 23 : Math.max(36, Math.min(58, m.z * 0.5 * Math.abs(Math.cos(m.r * D2R)) * 0.6 + 27)); };
export interface Wrap { reg: 'ARM' | 'LEG'; side: number; y0: number; y1: number }
/** the turns of a bandage stand off the limb: the stretches of arm and leg the body's builder thickens */
export function wrapsOf(P: Props, marks: WoundMark[] | undefined): Wrap[] {
  const out: Wrap[] = [];
  for (const m of marks ?? []) {
    if (!m.t || !/^(uarm|farm|thigh|shin)/.test(m.p)) continue;
    const S = spanOf(P, m.p), y = S.y0 + (S.y1 - S.y0) * m.h, hb = halfBand(m) / 1000;
    const w: Wrap = { reg: /^(uarm|farm)/.test(m.p) ? 'ARM' : 'LEG', side: S.sx, y0: y - hb, y1: y + hb };
    const o = out.find((x) => x.reg === w.reg && x.side === w.side && x.y0 < w.y1 && w.y0 < x.y1);
    if (o) { o.y0 = Math.min(o.y0, w.y0); o.y1 = Math.max(o.y1, w.y1); } else out.push(w);
  }
  return out;
}
/** thicken the wrapped stretches of the limbs (planBody, after the left side is mirrored) */
export function wrapSegs(segs: Seg[], wraps: Wrap[], split: (s: Seg, y: number) => [Seg, Seg]): Seg[] {
  for (const w of wraps) {
    const out: Seg[] = [];
    for (const s of segs) {
      if (!s.reg.startsWith(w.reg + '_') || s.side !== w.side || s.rot || s.y1 <= w.y0 + 1e-4 || s.y0 >= w.y1 - 1e-4) { out.push(s); continue; }
      let m = s;
      if (m.y0 < w.y0 - 1e-4) { const [lo, hi] = split(m, w.y0); out.push(lo); m = hi; m.caps = m.caps === 'top' ? 'both' : 'bot'; }
      if (m.y1 > w.y1 + 1e-4) { const [lo, hi] = split(m, w.y1); out.push(hi); m = lo; m.caps = m.caps === 'bot' ? 'both' : 'top'; }
      const g = 0.0055;
      out.push({ ...m, b: [m.b[0], m.b[1], m.b[2] + g, m.b[3] + g], t: [m.t[0], m.t[1], m.t[2] + g, m.t[3] + g] });
    }
    segs = out;
  }
  return segs;
}

// ---------------------------------------------------------------- colours
const FRESH = [[84, 6, 10], [122, 10, 14], [158, 20, 20], [206, 62, 52]], DRY = [[88, 30, 24], [114, 42, 30], [138, 60, 42], [158, 86, 64]];
/** gauze and torn cotton, light to dark */
const GAUZE = [[242, 236, 220], [224, 214, 194], [196, 182, 158], [152, 136, 114], [104, 90, 76]], RAG = [[206, 196, 172], [184, 172, 146], [156, 142, 118], [116, 102, 82], [78, 66, 54]];
const PUS = [206, 188, 112], FAT = [226, 184, 126];
/** a bruise by its stage: core, body, edge, rim */
const BRUISE = [
  [[164, 40, 50], [186, 66, 66], [206, 104, 94], [216, 134, 118]],
  [[84, 24, 58], [122, 40, 74], [160, 70, 90], [196, 114, 112]],
  [[42, 28, 66], [70, 42, 96], [112, 66, 112], [160, 104, 118]],
  [[72, 52, 98], [94, 78, 108], [112, 112, 88], [164, 150, 92]],
  [[106, 100, 72], [128, 130, 72], [158, 152, 82], [190, 172, 104]],
  [[168, 146, 84], [184, 162, 96], [198, 174, 112], [210, 184, 130]],
];

interface M { m: WoundMark; g: string; key: string; C: number[]; T: number[]; N: number[]; cyl: boolean; ax: number; az: number; sx: number; a0: number; cs: number; sn: number; L: number; hb: number; down: number; up: number; wide: number; teeth: [number, number, number, number, number][]; runs: { u: number; v: number; len: number; w: number; s: number }[]; cloth: boolean }

export interface WoundPainter { groups: Set<string>; parts: Set<string>; paint(c: Ctx, o: O4, skinNow: boolean): void }

/**
 * The painter for a unit's marks. skin: its skin colour. close: the hood of a sealed suit and the like never tear.
 */
export function woundPainter(P: Props, faces: Face[], marks: WoundMark[], skin: number[]): WoundPainter {
  const L: M[] = marks.map((m) => {
    const S = spanOf(P, m.p), sp = spotOn(P, faces, m.p, m.a, m.h), key = keyOf(m.p);
    const nl = Math.hypot(sp.N[0], sp.N[2]) || 1, N = [sp.N[0] / nl, 0, sp.N[2] / nl], T = [N[2], 0, -N[0]];
    // (a mirrored limb: + is still outward)
    if (!S.cyl && S.sx < 0) { T[0] = -T[0]; T[2] = -T[2]; }
    const w: M = { m, g: groupOf(m.p), key, C: sp.C, T, N, cyl: S.cyl, ax: S.ax, az: S.az, sx: S.sx, a0: m.a * D2R, cs: Math.cos(m.r * D2R), sn: Math.sin(m.r * D2R), L: m.z / 2, hb: halfBand(m), down: 0, up: 0, wide: 0, teeth: [], runs: [], cloth: false };
    if (m.c === 'bite') w.teeth = teeth(w);
    if (m.b) w.runs = runs(w);
    const low = w.runs.reduce((a, r) => Math.max(a, r.len - r.v), 0);
    w.down = Math.max(low + 6, w.L * 1.35 + 45, m.t ? w.hb + 8 : 0); w.up = Math.max(w.L * 1.35 + 45, m.i === 3 ? 150 : 0); w.wide = w.L * 1.4 + 60;
    return w;
  });
  // scars lie under everything, then bruises, then open wounds
  L.sort((a, b) => (a.m.o ? 0 : a.m.g ? 2 : 1) - (b.m.o ? 0 : b.m.g ? 2 : 1));
  const bands = L.filter((w) => w.m.t);
  const lum = clamp01((skin[0] * 0.3 + skin[1] * 0.59 + skin[2] * 0.11) / 190);
  /** a colour of flesh seen through this skin (a dark skin bruises darker) */
  const onSkin = (c: number[]) => (lum > 0.9 ? c : mixc([c[0] * (0.35 + lum * 0.65), c[1] * (0.35 + lum * 0.65), c[2] * (0.4 + lum * 0.6)], skin, 0.12));
  const uv: number[] = [0, 0];

  /** a texel on a mark's own sheet: mm across (+ outward / left) and up; false when it is out of reach */
  function at(w: M, c: Ctx): boolean {
    const v = (c.y - w.C[1]) * 1000;
    if (v < -w.down || v > w.up) return false;
    let u: number;
    if (w.cyl) {
      const dx = (c.x - w.ax) * w.sx, dz = c.z - w.az;
      let da = Math.atan2(dx, dz) - w.a0; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
      u = da * Math.max(0.018, Math.hypot(dx, dz)) * 1000;
    } else {
      const dx = c.x - w.C[0], dz = c.z - w.C[2], dn = dx * w.N[0] + dz * w.N[2];
      u = (dx * w.T[0] + dz * w.T[2]) * 1000;
      // round the far side of it there is only the bandage
      if (Math.abs(dn) > 0.09 || (c.kind === 'side' && c.nx * w.N[0] + c.nz * w.N[2] < 0.02)) { if (!w.m.t || !isWrap(w)) return false; u = 999; }
    }
    uv[0] = u; uv[1] = v;
    return Math.abs(u) < w.wide || (!!w.m.t && isWrap(w));
  }

  function paint(c: Ctx, o: O4, skinNow: boolean) {
    if (c.mat === 'hair' || c.mat === 'hat' || c.mat === 'hat2') return;
    const g = boneGroup(c.bone), px = c.px * 1000;
    // under a dressing nothing else shows but what soaks through it
    for (const w of bands) if (w.g === g && at(w, c) && dressing(w, uv[0], uv[1], c, o, px)) { soak(w, uv[0], uv[1], c, o, px); return; }
    for (const w of L) {
      if (w.g !== g || !at(w, c)) continue;
      const u = uv[0], v = uv[1];
      let sk = skinNow;
      if (!sk && w.m.g + (w.m.k ?? 0) > 0 && !w.m.o) sk = tear(w, u, v, c, o, px);
      if (sk) {
        if (w.m.o || (w.m.g === 0 && !w.m.k)) scar(w, u, v, c, o, px);
        else flesh(w, u, v, c, o, px);
      } else if (w.m.b || w.m.w) stain(w, u, v, c, o, px);
    }
    for (const w of L) if (w.runs.length && w.g === g && at(w, c)) run(w, uv[0], uv[1], c, o, px, skinNow);
    // the edge of a dressing throws a line of shade on the skin under it
    for (const w of bands) if (w.g === g && at(w, c) && uv[0] < 900) { const e = -uv[1] - w.hb; if (e > 0 && e < Math.max(4, px * 1.4) && isWrap(w)) scaleO(o, 0.72); }
  }

  // ------------------------------------------------------------------ the open wound
  function flesh(w: M, u: number, v: number, c: Ctx, o: O4, px: number) {
    const m = w.m, n1 = vnoise3(c.x * 90, c.y * 90, c.z * 90, m.s & 255), n2 = vnoise3(c.x * 260, c.y * 260, c.z * 260, 31);
    if (m.k) bruise(w, u, v, n1, n2, o, c);
    if (!m.g) { if (m.c !== 'blunt') scar(w, u, v, c, o, px); return; }
    const dry = !m.w;
    // the skin round it: warm and tight when it is swollen, angry when it is infected
    const r = Math.hypot(u, v * 1.05), inf = m.i ?? 0, sw = m.l ?? 0;
    const e = edge(w, u, v, n1, px); // < 0 inside, mm outside the lips
    const reach = 7 + sw * 4 + inf * 10;
    if (e > 0 && e < reach) {
      // it fades outward in blotches, a few flat steps broken up along their edges
      const k = 1 - e / reach + (n1 - 0.5) * 0.9 + (n2 - 0.5) * 0.35, i = k > 0.72 ? 3 : k > 0.4 ? 2 : k > 0.14 ? 1 : 0;
      if (i) over(o, onSkin(inf > 1 ? (i === 3 ? [178, 58, 58] : [206, 92, 80]) : [208, 104, 90]), [0, 0.16, 0.3, 0.44][i] * (0.45 + 0.1 * sw + 0.18 * inf));
    }
    if (sw && r < w.L + 30) scaleO(o, 1 + 0.05 * sw * clamp01(1 - r / (w.L + 30)) * (v > 0 ? 1.2 : -0.9));
    if (inf === 3) streaks(w, u, v, o, px);
    if (m.c === 'bite') { for (const t of w.teeth) tooth(w, t, u, v, c, o, px, dry); if (m.d >= 2) slit(w, u, v, c, o, px, dry, n1, n2); }
    else if (m.c === 'claw') claws(w, u, v, c, o, px, dry, n1, n2);
    else if (m.c === 'burn') burn(w, u, v, n1, n2, o);
    else if (m.c === 'gunshot') hole(w, u, v, n1, o, px, dry);
    else slit(w, u, v, c, o, px, dry, n1, n2);
  }

  /** a slash or a tear: its own axis along and across (mm), curved a little */
  function slitAt(w: M, u: number, v: number): [number, number, number, number] {
    const m = w.m, b = m.c === 'bite';
    // a bite's tear hangs from its biggest tooth, inside the ring
    const uu = b ? u + w.L * 0.3 : u, vv = b ? v - w.L * 0.18 : v, th = b ? -0.95 : 0;
    const cs = b ? Math.cos(th) : w.cs, sn = b ? Math.sin(th) : w.sn, len = b ? w.L * 0.42 : w.L;
    const sa = uu * cs + vv * sn; let ta = -uu * sn + vv * cs;
    const t = sa / len, bow = (h2(m.s, 3) - 0.5) * 0.3;
    ta -= bow * len * (1 - t * t) * 0.5 + (vnoise(sa / 9, 0.5, m.s) - 0.5) * 2.2;
    return [sa, ta, len, t];
  }
  /** half the gape at a point along it */
  function gape(w: M, t: number, sa: number, px: number) {
    const m = w.m; if (Math.abs(t) >= 1) return 0;
    const full = [0, 1.9, 4.6, 8.4][m.d] * (m.c === 'bite' ? 0.8 : 1), k = m.x === 1 ? (m.g >= 2 ? 0.34 : 0.1) : [0, 0.3, 0.5, 0.78, 1][m.g];
    return Math.max(px * 0.52, full * k) * Math.pow(1 - t * t, 0.62) * (0.82 + 0.36 * vnoise(sa / 5, 3.5, m.s + 9));
  }
  function edge(w: M, u: number, v: number, n: number, px: number): number { // mm outside the lips
    const m = w.m;
    if (m.c === 'bite') { const q = Math.hypot(u / w.L, v / (w.L * 0.82)); return (Math.abs(q - 1) < 0.2 ? 0.5 : (q > 1 ? q - 1.1 : 0.5) * w.L * 0.8) + n * 2; }
    if (m.c === 'burn') return Math.max(0.1, (Math.hypot(u / w.L, v / (w.L * 0.75)) - 1) * w.L);
    if (m.c === 'gunshot') return Math.hypot(u, v) - w.L;
    if (m.c === 'claw') { const sa = u * w.cs + v * w.sn, ta = -u * w.sn + v * w.cs; return Math.max(Math.abs(sa) - w.L, Math.abs(ta) - 22, 0.5); }
    const [sa, ta, len, t] = slitAt(w, u, v);
    return Math.abs(t) >= 1 ? Math.hypot(Math.abs(sa) - len, ta) : Math.abs(ta) - gape(w, t, sa, px);
  }
  function slit(w: M, u: number, v: number, c: Ctx, o: O4, px: number, dry: boolean, n1: number, n2: number) {
    const m = w.m, [sa, ta, , t] = slitAt(w, u, v);
    if (Math.abs(t) > 1.12) return;
    const W = gape(w, t, sa, px), a = Math.abs(ta), lip = Math.max(px * 0.9, 2.1 + m.d * 0.4), up = (w.m.c === 'bite' ? ta * 0.6 + (v) * 0.02 : ta * w.cs) >= 0;
    if (m.x === 1 && stitch(w, sa, ta, t, o, px)) return;
    if (a < W) {
      if (m.x === 1) { over(o, m.i ? [150, 60, 44] : m.cr ? (n2 > 0.5 ? [112, 52, 36] : [82, 34, 26]) : [70, 12, 14], 0.95); if ((m.i ?? 0) > 1 && n2 > 0.5) over(o, PUS, 0.75); return; }
      // the bed: the upper wall in the lip's shadow, the lower one lit; fibres across it, a thread of fat under the skin
      const q = (up ? 1 : -1) * a / W, fib = vnoise(sa / 1.7, ta / 6, m.s + 5);
      if (m.cr && m.cr >= 1 && (a > W * 0.45 || m.g <= 2 || m.cr === 2)) { crust(o, n1, n2, q); return; }
      const wet = !dry && m.w! >= 1, R = m.g <= 3 && !wet ? [[92, 24, 26], [138, 40, 40], [176, 66, 58], [204, 102, 86]] : FRESH;
      let i = q > 0.42 ? 0 : q > -0.12 ? 1 : 2;
      if (m.w! >= 2 && q < 0.35) i = 1;                                          // filled with blood
      const col = R[i]; o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
      if (i && fib > 0.62) over(o, R[i + 1], 0.55); else if (fib < 0.3) scaleO(o, 0.8);
      if (m.w! >= 2 && q < -0.05 && q > -0.62 && vnoise(sa / 5, 6.5, m.s) > 0.58) over(o, [214, 78, 66], 0.62);   // the light lies along it
      if (m.d >= 2 && q < -0.6 && !(m.w! >= 2) && W > px * 1.6) over(o, FAT, 0.75);
      if ((m.i ?? 0) > 0 && n2 > 0.62 - 0.1 * m.i!) over(o, PUS, 0.8);
      if (wet && h2(Math.floor(sa / 4), Math.floor(ta / 3), m.s) > 0.86 && q < 0.3) over(o, [240, 172, 160], 0.7);
      return;
    }
    const e = a - W;
    if (e < lip) { // the lips stand proud: the lower one in light, the upper one dark along its underside
      over(o, onSkin(m.x === 1 ? [214, 124, 108] : [200, 92, 80]), m.x === 1 ? (m.cr ? 0.24 : 0.42) : 0.62);
      scaleO(o, up ? 0.9 : 1.1);
      if (!m.x && e < px * 0.9 && up) over(o, FRESH[0], 0.5);
    } else if (e < lip * 2) scaleO(o, up ? 1.04 : 0.88);
  }
  /** dark thread over the closed line: a loop of it every dozen millimetres, the skin drawn up between them */
  function stitch(w: M, sa: number, ta: number, t: number, o: O4, px: number): boolean {
    const gap = Math.max(12.5, px * 4), k = Math.round(sa / gap), d = sa - k * gap, half = Math.max(6.4 + 1.2 * h2(k, 5, w.m.s), px * 1.6), a = Math.abs(ta);
    if (Math.abs(k * gap) > (sa / (t || 1e-6)) * 0.93) return false;
    const th = Math.max(1.05, px * 0.5);
    // the knot, off to one side of the line
    if (px < 3.4 && Math.abs(d) < px * 0.95 && Math.abs(ta - half * 0.62) < px * 0.95) { over(o, d < 0 && ta > half * 0.62 ? [86, 90, 116] : [20, 20, 30], 1); return true; }
    if (Math.abs(d) < th && a < half) { over(o, a > half - px * 0.9 ? [52, 34, 44] : [24, 24, 36], 1); return true; }
    if (Math.abs(d) < th && a < half + Math.max(1.5, px)) { over(o, w.m.i ? [196, 58, 44] : [164, 54, 48], 0.85); return true; }
    // drawn tight: a dent along the thread, a fold standing up between two of them
    if (a < half) { const e = Math.abs(d) - th; if (e < Math.max(1.2, px)) scaleO(o, d > 0 ? 0.86 : 0.94); else if (a > px * 0.8 && a < half * 0.7) scaleO(o, ta * w.cs > 0 ? 1.03 : 1.1); }
    return false;
  }
  function crust(o: O4, n1: number, n2: number, q: number) {
    const i = n1 * 0.6 + n2 * 0.4 + q * -0.12, col = i > 0.62 ? [142, 72, 48] : i > 0.5 ? [104, 46, 32] : i > 0.36 ? [78, 32, 24] : [52, 20, 18];
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
  }
  function tooth(w: M, t: number[], u: number, v: number, c: Ctx, o: O4, px: number, dry: boolean) {
    const [tu, tv, th, ra, rb] = t, du = u - tu, dv = v - tv, cs = Math.cos(th), sn = Math.sin(th), m = w.m;
    const A = Math.max(ra * (0.55 + 0.1125 * m.g), px * 0.75), B = Math.max(rb * (0.5 + 0.125 * m.g), px * 0.6);
    const x = (du * cs + dv * sn) / A, y = (-du * sn + dv * cs) / B, d = Math.hypot(x, y);
    if (d > 2.1) return;
    const n = h2(Math.floor(du / 1.5), Math.floor(dv / 1.5), m.s);
    if (d < 1) {
      if (m.g === 1) { over(o, m.cr ? [96, 42, 32] : [168, 66, 60], 0.85); return; }
      if (m.cr) { crust(o, n, 0.5, dv / B); return; }
      const R = dry ? [[74, 14, 16], [116, 30, 28], [150, 50, 42]] : FRESH, col = dv > B * 0.15 ? R[0] : dv > -B * 0.4 ? R[1] : R[2];
      o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
      if ((m.i ?? 0) > 0 && d < 0.55) over(o, PUS, 0.85);
    } else if (d < 1.55) { over(o, onSkin([190, 72, 66]), 0.6); scaleO(o, dv > 0 ? 0.88 : 1.1); }
    else over(o, onSkin([196, 92, 84]), 0.28);
  }
  function claws(w: M, u: number, v: number, c: Ctx, o: O4, px: number, dry: boolean, n1: number, n2: number) {
    const m = w.m, n = 3 + (m.s & 1);
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 11, sa = u * w.cs + v * w.sn - (h2(k, 1, m.s) - 0.5) * 16, ta0 = -u * w.sn + v * w.cs - off, len = w.L * (0.62 + 0.38 * h2(k, 2, m.s));
      const t = sa / len; if (Math.abs(t) >= 1) continue;
      const ta = ta0 - (vnoise(sa / 14, k, m.s) - 0.5) * 4, W = Math.max(px * 0.5, [0, 1, 2.2, 3.4][m.d] * [0, 0.4, 0.6, 0.85, 1][m.g]) * Math.pow(1 - t * t, 0.5), a = Math.abs(ta);
      if (a < W) { if (m.cr) crust(o, n1, n2, 0); else { const col = (dry ? DRY : FRESH)[ta > W * 0.3 ? 0 : ta > -W * 0.4 ? 1 : 2]; o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; } }
      else if (a < W + Math.max(2.2, px)) { over(o, onSkin([204, 92, 82]), 0.5); scaleO(o, ta > 0 ? 0.92 : 1.08); }
    }
  }
  function hole(w: M, u: number, v: number, n: number, o: O4, px: number, dry: boolean) {
    const r = Math.hypot(u, v), R = Math.max(px * 0.9, w.L * (0.6 + 0.12 * w.m.g));
    if (r < R) { const col = v > R * 0.2 ? [30, 4, 8] : (dry ? DRY : FRESH)[v > -R * 0.4 ? 0 : 1]; o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; }
    else if (r < R + 4 + n * 2) over(o, onSkin([112, 34, 44]), 0.7);
    else if (r < R + 9) over(o, onSkin([180, 80, 80]), 0.35);
  }
  function burn(w: M, u: number, v: number, n1: number, n2: number, o: O4) {
    const d = Math.hypot(u / w.L, v / (w.L * 0.75)) + (n1 - 0.5) * 0.6, k = w.m.g / 4;
    if (d > 1.1) return;
    const deep = d < 0.55 && w.m.d >= 2;
    over(o, onSkin(deep ? (n2 > 0.55 ? [228, 186, 158] : [168, 44, 40]) : [208, 86, 72]), (deep ? 0.85 : d < 0.85 ? 0.62 : 0.32) * (0.4 + 0.6 * k));
    if (!deep && n2 > 0.7 && d < 0.9) over(o, [244, 206, 172], 0.6 * k);         // blisters
  }

  function bruise(w: M, u: number, v: number, n1: number, n2: number, o: O4, c: Ctx) {
    const m = w.m, st = m.k! - 1, R = BRUISE[st], ks = m.ks ?? 1;
    // it sinks as it ages; its edge is never a circle
    const sag = st >= 2 ? (v < 0 ? 0.8 : 1.12) : 1, big = vnoise3(c.x * 34, c.y * 34, c.z * 34, m.s & 63);
    const bite = m.c === 'bite', rr = bite ? w.L * 0.98 : w.L * (st >= 3 ? 1.08 : 1);
    const d = Math.hypot(u / rr, (v * sag) / (rr * (bite ? 0.84 : 0.8))) + (big - 0.5) * (bite ? 0.95 : 0.75) + (n1 - 0.5) * (bite ? 0.5 : 0.28);
    // jaws crush along the rows of teeth; between them the skin is only mottled
    const t = bite ? 0.62 - Math.abs(d - 0.74) * 1.5 + (big > 0.6 ? 0.2 : 0) : 1 - d; if (t < -0.22) return;
    const fade = [0.8, 0.92, 1, 0.9, 0.78, 0.6][st] * (0.62 + 0.14 * ks) * (bite ? 0.8 : 1);
    // four flat steps of colour, broken along their borders
    const q = t + (n2 - 0.5) * 0.16, i = q > 0.5 ? 0 : q > 0.24 ? 1 : q > 0.02 ? 2 : 3;
    over(o, onSkin(R[i]), [0.86, 0.74, 0.54, 0.3][i] * fade);
    if (st <= 2 && i <= 1 && n2 > 0.66) over(o, onSkin(st === 0 ? [126, 16, 34] : [36, 14, 40]), 0.42);  // burst vessels
    if (st >= 1 && st <= 3 && i === 0 && big > 0.62) over(o, onSkin(R[2]), 0.35);
    // swollen: it lifts the skin toward the light
    if (m.l) { const k = Math.exp(-d * d * 1.4) * m.l; scaleO(o, 1 + (v > 0 ? 0.05 : -0.055) * k); if (t > 0.15 && t < 0.6 && v > 0 && n1 > 0.6) over(o, [255, 226, 214], 0.05 * m.l); }
  }
  /** red lines creeping up from an infected wound toward the heart */
  function streaks(w: M, u: number, v: number, o: O4, px: number) {
    if (v < 0) return;
    for (let k = -1; k <= 1; k++) { const x = u - k * 11 - (vnoise(v / 26, k + 5, w.m.s) - 0.5) * 18, top = 95 + 45 * h2(k + 3, 2, w.m.s); if (v < top && Math.abs(x) < Math.max(px * 0.6, 2.4 * (1 - v / top))) over(o, onSkin([196, 50, 48]), 0.5 * (1 - v / top) + 0.12); }
  }

  // ------------------------------------------------------------------ the scar
  function scar(w: M, u: number, v: number, c: Ctx, o: O4, px: number) {
    const m = w.m, age = m.o ?? 1, bad = m.bd ?? 0, pale = mixc(skin, [250, 226, 212], 0.62), pink = onSkin([214, 116, 108]), col = age === 1 ? pink : age === 2 ? mixc(pink, pale, 0.55) : pale;
    const mark = (a: number, hw: number, up: boolean) => {
      if (a < hw) { over(o, col, age === 1 ? 0.78 : 0.74); return true; }
      if (a < hw + Math.max(1.1, px * 0.8)) { scaleO(o, up ? 1.05 : 0.85); over(o, pink, age < 3 ? 0.18 : 0.06); return true; }
      return false;
    };
    if (m.c === 'bite') for (const [tu, tv, th, ra, rb] of w.teeth) {
      const du = u - tu, dv = v - tv, cs = Math.cos(th), sn = Math.sin(th), d = Math.hypot((du * cs + dv * sn) / Math.max(ra * 0.78, px * 0.7), (-du * sn + dv * cs) / Math.max(rb * 0.8, px * 0.6));
      if (d < 1.5 && mark((d - 0.0) * 1.0, 1, dv > 0)) return;
    }
    if (m.c === 'bite' && m.d < 2) return;
    if (m.c === 'claw') { for (let k = 0, n = 3 + (m.s & 1); k < n; k++) { const sa = u * w.cs + v * w.sn - (h2(k, 1, m.s) - 0.5) * 16, len = w.L * (0.62 + 0.38 * h2(k, 2, m.s)), ta = -u * w.sn + v * w.cs - (k - (n - 1) / 2) * 11 - (vnoise(sa / 14, k, m.s) - 0.5) * 4; if (Math.abs(sa) < len && mark(Math.abs(ta), Math.max(px * 0.45, 0.9 + bad), ta > 0)) return; } return; }
    if (m.c === 'burn' || m.c === 'gunshot') { const n = vnoise3(c.x * 110, c.y * 110, c.z * 110, m.s & 63), d = Math.hypot(u, v * 1.3) / (m.c === 'burn' ? w.L : Math.max(6, w.L)) + (n - 0.5) * 0.5; if (d < 0.95) over(o, n > 0.55 ? pale : col, 0.6); else if (d < 1.1) scaleO(o, 0.93); return; }
    const [sa, ta, , t] = slitAt(w, u, v);
    if (Math.abs(t) < 1) {
      // closed well: a thread of pale skin; closed badly: a wide shiny rope with creases pulled into it
      const hw = Math.max(px * 0.5, (1.35 + m.d * 0.15 + bad * 1.5) * Math.sqrt(1 - t * t) * (bad ? 0.75 + 0.6 * vnoise(sa / 7, 1.5, m.s) : 1)), a = Math.abs(ta);
      if (mark(a, hw, ta * w.cs > 0)) { if (bad && a < hw) { if (vnoise(sa / 2.6, 7, m.s) > 0.64) scaleO(o, 0.86); else if (ta * w.cs > hw * 0.2) scaleO(o, 1.06); } return; }
      if (bad && a < hw + 9 && Math.abs(((sa / 8) % 1 + 1) % 1 - 0.5) < Math.max(0.09, px * 0.05)) { scaleO(o, 0.92); return; }
      if (m.x) { const gap = Math.max(12.5, px * 4), k = Math.round(sa / gap); if (Math.abs(sa - k * gap) < Math.max(1.1, px * 0.5) && Math.abs(a - 7) < Math.max(1.1, px * 0.5)) over(o, col, 0.7); }
    }
  }

  // ------------------------------------------------------------------ cloth over it
  /** a wound through cloth: the hole it tore (the skin and the wound show in it). True: this texel is skin now. */
  function tear(w: M, u: number, v: number, c: Ctx, o: O4, px: number): boolean {
    const m = w.m;
    if (!m.g) return false;                                                     // a blow leaves the cloth whole
    let d: number;
    const n = (vnoise3(c.x * 210, c.y * 210, c.z * 210, m.s & 127) - 0.5) * 7;
    if (m.c === 'bite') d = (Math.hypot(u / (w.L * 0.98), v / (w.L * 0.86)) - 1) * w.L + n * 1.5;
    else if (m.c === 'claw') d = Math.max(Math.abs(u * w.cs + v * w.sn) - w.L * 1.02, Math.abs(-u * w.sn + v * w.cs) - 21) + n;
    else if (m.c === 'gunshot') d = Math.hypot(u, v) - 7 + n * 0.4;
    else { const sa = u * w.cs + v * w.sn, ta = -u * w.sn + v * w.cs, t = sa / (w.L * 1.12); d = Math.abs(t) >= 1 ? Math.hypot(Math.abs(sa) - w.L * 1.12, ta) : Math.abs(ta) - (4 + 2.6 * m.d) * 1.5 * Math.pow(1 - t * t, 0.5) + n * 0.5; }
    if (d < 0) {
      const sh = d > -Math.max(3, px) && v > 0 ? 0.62 : 0.94;                    // the cloth's own shadow along the top of the hole
      o[0] = skin[0] * sh; o[1] = skin[1] * sh; o[2] = skin[2] * sh;
      return true;
    }
    const rim = Math.max(2.2, px * 0.95);
    if (d < rim) { if (v > 0) scaleO(o, 0.5); else { scaleO(o, 1.22); over(o, [240, 232, 214], 0.18); } }       // turned-up lip
    else if (d < rim * 2.4) { scaleO(o, v > 0 ? 0.86 : 0.74); if (h2(c.i, c.j, m.s) > 0.8) over(o, [236, 228, 210], 0.35); } // creases, loose thread
    return false;
  }
  /** blood drunk by the cloth round the hole: it wicks out and down, darkest at its edge once it dries */
  function stain(w: M, u: number, v: number, c: Ctx, o: O4, px: number) {
    const m = w.m, b = Math.max(m.b ?? 0, m.w ? 1 : 0), R = w.L * 0.55 + 10 + b * 13, n = vnoise3(c.x * 60, c.y * 60, c.z * 60, m.s & 31), n2 = vnoise3(c.x * 170, c.y * 170, c.z * 170, 77);
    const d = Math.hypot(u * 1.05, v < 0 ? v * 0.62 : v * 1.2) / R + (n - 0.5) * 0.7 + (n2 - 0.5) * 0.14;
    if (d > 1.12) return;
    const wet = !!m.w, k = clamp01((o[0] * 0.4 + o[1] * 0.5 + o[2] * 0.1) / 150), R1 = wet ? [[104, 10, 12], [134, 18, 16], [160, 44, 30]] : [[74, 24, 18], [92, 34, 24], [122, 58, 38]];
    const i = d > 0.98 ? 2 : d > 0.84 ? (wet ? 1 : 0) : d > 0.5 ? 1 : 0, q = R1[i];
    over(o, [q[0] * (0.55 + 0.45 * k), q[1] * (0.55 + 0.45 * k), q[2] * (0.55 + 0.45 * k)], [0.92, 0.86, 0.58][i]);
    if (wet && i === 0 && n2 > 0.72) over(o, [190, 60, 50], 0.35);
    void px;
  }

  // ------------------------------------------------------------------ blood on its way down
  function runs(w: M) {
    const m = w.m, n = 1 + m.b! + (m.w! >= 2 ? 1 : 0), out: M['runs'] = [];
    for (let k = 0; k < n; k++) {
      const t = n === 1 ? 0.1 : (k / (n - 1) - 0.5) * 1.3 + (h2(k, 11, m.s) - 0.5) * 0.25, q = h2(k, 12, m.s);
      let u: number, v: number;
      if (m.c === 'bite') { u = t * w.L * 0.9; v = -Math.sqrt(Math.max(0, 1 - t * t * 0.8)) * w.L * 0.78; }
      else { u = t * w.L * w.cs; v = t * w.L * w.sn; }
      out.push({ u, v, len: (22 + m.b! * 38 + (m.w ?? 0) * 20) * (0.45 + 0.8 * q) * (k === (m.s % n) ? 1.5 : 1), w: 1.7 + 1.5 * h2(k, 13, m.s) + 0.4 * m.b!, s: m.s + k * 17 });
    }
    return out;
  }
  function run(w: M, u: number, v: number, c: Ctx, o: O4, px: number, skinNow: boolean) {
    // a dressing holds it: what had run down before stays on the skin and dries there till it is washed off
    const m = w.m, wet = m.t ? (m.q ?? 0) >= 5 : !!m.w, R = wet ? FRESH : DRY;
    for (const r of w.runs) {
      const d = r.v - v;
      if (d < 0 || d > r.len) continue;
      const x = u - r.u - (vnoise(v / 17, 0.5, r.s) - 0.5) * 13 * Math.min(1, d / 24) - (vnoise(v / 5, 2.5, r.s) - 0.5) * 2;
      const t = d / r.len, bead = Math.exp(-(((r.len - d) - r.w * 1.6) ** 2) / (r.w * r.w * 2.4)), hw = Math.max(px * 0.55, r.w * (1.15 - 0.5 * t) + bead * r.w * 0.9);
      const a = Math.abs(x); if (a > hw) continue;
      if (!wet && vnoise(v / 6, 9.5, r.s) < 0.3 && t > 0.25) continue;             // dried, it flakes away in places
      const col = a > hw * 0.62 && hw > px ? R[0] : bead > 0.5 ? R[0] : R[1];
      over(o, col, skinNow ? 0.94 : 0.86);
      if (wet && x < -hw * 0.1 && x > -hw * 0.75 && (bead > 0.4 || vnoise(v / 9, 4.5, r.s) > 0.6)) over(o, R[3], 0.75);
    }
  }

  // ------------------------------------------------------------------ dressings
  const isWrap = (w: M) => !/^(torso|groin)/.test(w.key);
  /** gauze round a limb in overlapping turns, or a pad taped to the trunk. True: this texel is under it. */
  function dressing(w: M, u: number, v: number, c: Ctx, o: O4, px: number): boolean {
    const m = w.m, rag = m.t === 2, hb = w.hb;
    const R = rag ? RAG : GAUZE, ln = Math.max(1.2, px * 0.62), nz = h2(c.i, c.j, 19);
    const put = (k: number) => { const q = R[k < 0 ? 0 : k > 4 ? 4 : k]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; scaleO(o, 0.975 + 0.05 * nz); };
    if (isWrap(w)) {
      if (w.key === 'head' && c.mat !== 'head' && c.mat !== 'ear' && c.mat !== 'skin') return false;
      const uu = u > 900 ? 60 : u, sag = Math.sin(uu * 0.05 + m.s) * 1.2, vv = v + sag;
      if (Math.abs(vv) > hb) return false;
      // turns of a 5 cm roll, each lying half over the last, a little askew; one crosses them all in front
      const pitch = Math.max(rag ? 27 : 19, px * 3.4), x1 = vv + uu * 0.12 + (vnoise(uu / 30, 1.5, m.s) - 0.5) * 3, x2 = (vv - uu * 0.52 + 2) + (vnoise(uu / 24, 8.5, m.s) - 0.5) * 2, half = Math.max(13, px * 2.1);
      const p = pitch - (((x1 % pitch) + pitch) % pitch), pull = vnoise(uu / 26 + vv / 5, vv / 40 + uu / 90, m.s + 3), soft = vnoise(uu / 9, vv / 7, m.s + 6);
      let k: number;
      const cross = !rag && Math.abs(x2) < half && uu < 900;
      if (cross) { const q = half - x2; k = q < ln * 1.3 ? 0 : 2 * half - q < ln * 1.2 ? 1 : pull > 0.69 ? 2 : soft > 0.52 ? 0 : 1; }
      else {
        k = p < ln ? (soft > 0.6 ? 4 : 3) : p < ln * 2.3 ? (nz > 0.5 ? 3 : 2) : pitch - p < ln * 1.3 ? 0 : p > pitch * 0.62 && soft > 0.4 ? 0 : pull > 0.7 ? 2 : 1;
        if (!rag && x2 < -half && x2 > -half - ln * 1.7) k = Math.max(k, x2 > -half - ln ? 4 : 3);             // the shade under the crossing turn
      }
      if (rag && soft > 0.74) k = Math.min(4, k + 1);
      if (vv > hb - ln * 1.1) k = nz > 0.8 ? 1 : 0; else if (vv < -hb + ln * 1.2) k = 4;
      if (px < 3 && k <= 1 && !rag && ((c.i & 1) ^ (c.j & 1))) { put(k); scaleO(o, 0.965); } else put(k);
      if (rag) { // the knot, and its two tails
        const ku = uu - 14, kv = vv - 4, r = Math.hypot(ku / 8.5, kv / 6.5);
        const tail = (ku > 2 && Math.abs(kv + ku * 0.7) < 4.2 && ku < 24) || (ku > -20 && ku < -2 && Math.abs(kv - ku * 0.9) < 3.6);
        if (r < 1) put(kv > 1 ? 0 : kv < -3 ? 3 : 1); else if (r < 1.4) put(4); else if (tail) put(kv > -ku * 0.7 ? 0 : 2);
      } else if (uu > 20 && uu < 33 && Math.abs(vv - hb * 0.42) < 17) { // the end taped down
        const e = Math.min(uu - 20, 33 - uu, 17 - Math.abs(vv - hb * 0.42));
        o[0] = 224; o[1] = 196; o[2] = 150; if (e < ln) scaleO(o, uu > 30 - ln || vv < hb * 0.42 ? 0.6 : 1.08); else if (h2(c.i, c.j >> 1, 9) > 0.8) scaleO(o, 0.92);
      }
      if (m.dd) grime(c, o);
      return true;
    }
    // the trunk: a folded pad and three strips of tape
    const pw = Math.max(44, w.L * w.cs + 20), ph = Math.max(34, w.L * Math.abs(w.sn) + 20), au = Math.abs(u), av = Math.abs(v);
    let tape = false; let te = 0;
    for (const y of [-ph * 0.72, ph * 0.04, ph * 0.8]) { const d = Math.abs(v - y - u * 0.035); if (d < 8 && au < pw + 22) { tape = true; te = Math.min(8 - d, pw + 22 - au); } }
    if (tape) {
      const on = au < pw && av < ph; o[0] = 222; o[1] = 200; o[2] = 162; if (rag) { o[0] = 150; o[1] = 152; o[2] = 150; }
      if (te < Math.max(1.1, px * 0.6)) scaleO(o, v < 0 ? 0.7 : 0.82); else if (h2(c.i >> 1, c.j, 9) > 0.78) scaleO(o, 0.93); if (on) scaleO(o, 1.04);
      if (m.dd) grime(c, o);
      return true;
    }
    if (au > pw || av > ph) { if (au < pw + 4 && av < ph + 4 && v < 0) { scaleO(o, 0.74); } return false; }
    const e = Math.min(pw - au, ph - av), quilt = vnoise(u / 11, v / 9, m.s + 6);
    put(e < ln ? (v < 0 || u > pw - ln ? 4 : 2) : e < ln * 2.2 ? 0 : Math.abs(u - pw * 0.3) < px * 0.55 ? 2 : quilt > 0.7 ? 2 : quilt > 0.45 ? 1 : 0);
    if (px < 3 && ((c.i & 1) ^ (c.j & 1))) scaleO(o, 0.965);
    if (m.dd) grime(c, o);
    return true;
  }
  function grime(c: Ctx, o: O4) { const n = vnoise3(c.x * 55, c.y * 55, c.z * 55, 41); over(o, [120, 96, 66], n > 0.55 ? 0.34 : 0.14); }
  /** what comes through: first the shape of the wound in spots, then one patch, brown at the rim, then all of it */
  function soak(w: M, u: number, v: number, c: Ctx, o: O4, px: number) {
    const q = w.m.q ?? 0; if (!q || u > 900) return;
    const m = w.m, n = vnoise3(c.x * 75, c.y * 75, c.z * 75, 53), n2 = vnoise3(c.x * 230, c.y * 230, c.z * 230, 59);
    let d: number;
    if (m.c === 'bite') d = q <= 2 ? Math.min(...w.teeth.map(([tu, tv]) => Math.hypot(u - tu, v - tv))) : Math.abs(Math.hypot(u, v / 0.84) - w.L * 0.55) - w.L * 0.35;
    else { const sa = u * w.cs + v * w.sn, ta = -u * w.sn + v * w.cs; d = Math.abs(sa) > w.L * 0.82 ? Math.hypot(Math.abs(sa) - w.L * 0.82, ta) : Math.abs(ta); }
    d += (n - 0.5) * (6 + q * 5) + (n2 - 0.5) * 3 - (v < 0 ? q * 1.2 : 0);
    const R = [0, 5, 10, 17, 27, 44][q], wet = !!m.w || q >= 4;
    if (d > R + 4 + q) return;
    const k = clamp01((o[0] + o[1]) / 440);
    const col = d > R ? [206, 164, 116] : d > R * 0.74 ? (wet ? [150, 40, 32] : [112, 52, 36]) : d > R * 0.35 ? (wet ? [146, 20, 20] : [128, 44, 32]) : wet ? [106, 10, 14] : [102, 30, 24];
    over(o, [col[0] * (0.5 + 0.5 * k), col[1] * (0.5 + 0.5 * k), col[2] * (0.5 + 0.5 * k)], d > R ? 0.42 : d > R * 0.74 ? 0.74 : 0.88);
    if (wet && q >= 4 && d < R * 0.5 && n2 > 0.7) over(o, [196, 66, 58], 0.4);
    void px; void sstep;
  }

  return { groups: new Set(L.map((w) => w.g)), parts: new Set(marks.map((m) => m.p)), paint };
}

/** the marks of a jaw: two facing rows, the long teeth deep, the ones between them nicks. [u, v, turn, half length, half width] */
function teeth(w: M): M['teeth'] {
  const out: M['teeth'] = [], m = w.m, k = 0.8 + 0.12 * m.d;
  const row = (sgn: number, n: number, a: number, b: number) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, th = (0.14 + 0.72 * t) * Math.PI, long = i === 1 || i === n - 2, j = h2(i, sgn + 5, m.s);
      const u = Math.cos(th) * a + (j - 0.5) * 3, v = sgn * Math.sin(th) * b + (h2(i, sgn + 9, m.s) - 0.5) * 3;
      const cu = u * w.cs - v * w.sn, cv = u * w.sn + v * w.cs;
      if (!long && j < 0.12) continue;                                           // one that did not break the skin
      out.push([cu, cv, Math.atan2(cv, cu) + (j - 0.5) * 0.5, (long ? 7 : 4) * k * (0.85 + j * 0.4), (long ? 4.2 : 2.6) * k]);
    }
  };
  row(1, 7, w.L, w.L * 0.84); row(-1, 6, w.L * 0.86, w.L * 0.78);
  return out;
}
