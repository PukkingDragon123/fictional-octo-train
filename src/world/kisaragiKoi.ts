// Kisaragi's koi (round 37): a few old fish in the pond south of the road (src/world/gen/z_kisaragi.ts POND).
// Each is a lofted body tapering from a blunt head to a narrow wrist, painted with real varieties (kohaku,
// sanke, ogon, showa, tancho, platinum) over a scale net, with long translucent fins and a forked tail. The
// whole fish swims: a travelling wave runs nose to tail through the body and fins every frame, the pectorals
// paddle, and two loose schools drift, turn and regroup round the pond. Purely local and visual.
import * as THREE from 'three';
import { Page, OB, V3, bodyRing } from '../creatures/kit/beasts';
import { facetMaterial } from '../creatures/kit/horror';
import { worldMaterial } from '../gfx/materials';
import { mixHex } from '../gfx/pixel';

// ------------------------------------------------------------------ the skins
// body regions: x runs round the girth (0 the belly, the middle the spine, back to the belly), y from the nose
// (top row) to the wrist (bottom row)
const KINDS = ['kohaku', 'sanke', 'ogon', 'showa', 'tancho', 'platinum'] as const;
type Kind = (typeof KINDS)[number];
const PG = new Page('c_koi', 256, 128, [
  ...KINDS.map((k) => ['K_' + k, 48, 40] as [string, number, number]),
  ['F_white', 24, 24], ['F_gold', 24, 24], ['F_moto', 24, 24], ['F_stripe', 24, 24], ['F_plat', 24, 24],
  ['K_eye', 8, 8], ['K_lip', 8, 8],
]);
const RED = 0xd8361a, RED_D = 0xb02414, SUMI = 0x16161c, PEARL = 0xf6f2ea;
PG.paint((P) => {
  for (const kind of KINDS) {
    const r = P.R('K_' + kind);
    const gold = kind === 'ogon', plat = kind === 'platinum';
    // the patches: (along 0 nose..1 wrist, across from the spine 0..1, size along, size across, colour)
    const spots: [number, number, number, number, number][] =
      kind === 'kohaku' ? [[0.1, 0, 0.08, 0.5, RED], [0.32, 0.05, 0.13, 0.62, RED], [0.58, -0.08, 0.1, 0.5, RED], [0.8, 0.04, 0.07, 0.4, RED]]
        : kind === 'sanke' ? [[0.12, 0.05, 0.07, 0.45, RED], [0.38, -0.05, 0.12, 0.6, RED], [0.7, 0.06, 0.08, 0.45, RED], [0.3, 0.35, 0.03, 0.12, SUMI], [0.52, -0.3, 0.035, 0.14, SUMI], [0.62, 0.22, 0.025, 0.1, SUMI], [0.82, -0.12, 0.03, 0.12, SUMI]]
          : kind === 'showa' ? [[0.06, 0, 0.07, 0.6, RED], [0.3, 0.1, 0.1, 0.55, RED], [0.5, -0.25, 0.09, 0.4, PEARL], [0.62, 0.2, 0.08, 0.5, RED], [0.84, 0, 0.07, 0.5, PEARL], [0.2, -0.45, 0.06, 0.25, PEARL]]
            : kind === 'tancho' ? [[0.07, 0, 0.05, 0.32, RED]] : [];
    const base = kind === 'showa' ? SUMI : gold ? 0xe8aa2a : plat ? 0xe8eaec : PEARL;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const u = (x + 0.5) / r.w, along = (y + 0.5) / r.h, across = (u - 0.5) * 2, back = 1 - Math.abs(across);
      const n = P.n(r, x, y, 4, 2, 11);
      let c = base;
      if (gold) c = mixHex(mixHex(0xf8e2a0, 0xf0c040, Math.min(1, back * 1.8)), 0xc88a18, Math.max(0, back - 0.7) * 2.6);
      else if (plat) c = mixHex(0xf8f8f4, 0xc8ccd0, Math.max(0, back - 0.6) * 1.6);
      else if (kind !== 'showa') c = mixHex(0xfffaf2, PEARL, back);
      // the patches: sharp edged (a good koi has a crisp "kiwa"), a little ragged
      for (const [sa, sc, ra, rc, col] of spots) {
        const d = ((along - sa) / ra) ** 2 + ((across - sc) / rc) ** 2 + (n - 0.5) * 0.5;
        if (d < 1) c = col === RED ? (d > 0.82 ? RED_D : mixHex(RED, 0xe85a2a, Math.max(0, back - 0.6))) : col;
      }
      if (kind === 'showa' && back < 0.25) c = mixHex(c, PEARL, 0.7 - back * 2);
      // a paler belly, the face a soft pink-white
      if (back < 0.18) c = mixHex(c, kind === 'showa' ? 0xe8e0d8 : gold ? 0xfaeac0 : 0xffffff, 0.45 - back * 1.5);
      if (along < 0.05 && kind !== 'showa' && !gold) c = mixHex(c, 0xf8d8d0, 0.4);
      // the scale net: each scale a scallop, dark on its trailing rim, catching light at its leading edge
      if (along > 0.12 && back > 0.08) {
        const row = Math.floor(y / 2), sx = (x + (row % 2 ? 1.5 : 0)) % 3, rim = y % 2 === 1 && sx > 0.4 && sx < 2.6;
        const k = gold || plat ? 1.8 : 1;
        if (rim) c = mixHex(c, 0x000000, 0.1 * k);
        else if (y % 2 === 0 && sx < 1) c = mixHex(c, 0xffffff, 0.12 * k);
      }
      // the wet line along the spine
      if (back > 0.93 && along > 0.1 && along < 0.85 && y % 3 !== 0) c = mixHex(c, 0xffffff, 0.22);
      P.set(r, x, y, c);
    }
  }
  // fins: thin rays from the root (top row) to the edge (bottom row), clearer toward the edge
  const fin = (name: string, root: number, edge: number, ray: number, fn?: (x: number, y: number, c: number) => number) => {
    const r = P.R(name);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const t = y / (r.h - 1);
      let c = mixHex(root, edge, t);
      if (x % 3 === 0) c = mixHex(c, ray, 0.45 * (1 - t * 0.6));
      if (fn) c = fn(x, y, c);
      P.set(r, x, y, c);
    }
  };
  fin('F_white', 0xf4e8e0, 0xfaf8f4, 0xe8b8a0);
  fin('F_gold', 0xf0b838, 0xfae8b0, 0xd89020);
  fin('F_plat', 0xe8eaec, 0xfafafa, 0xc8ccd0);
  fin('F_moto', 0x22222a, 0xf6f2ee, 0x16161c, (x, y, c) => (y < 7 ? mixHex(0x1a1a20, c, y / 7) : c));
  fin('F_stripe', 0xf4ece4, 0xfaf8f4, 0xe8c0a8, (x, y, c) => (x % 6 === 0 && y < 16 ? mixHex(c, SUMI, 0.8) : c));
  {
    const r = P.R('K_eye');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5); P.set(r, x, y, d < 1.8 ? 0x0a0806 : d < 2.9 ? 0xb8862a : 0x6a4a2a); }
    P.set(r, 2, 2, 0xffffff);
  }
  { const r = P.R('K_lip'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) P.set(r, x, y, mixHex(0xf0c8b8, 0xd89888, y / 8)); }
});

// ------------------------------------------------------------------ the shape
// the body profile nose (t 0) to wrist (t 1): half width, back height, belly depth (as fractions)
const PT = [0, 0.04, 0.1, 0.2, 0.32, 0.45, 0.58, 0.7, 0.82, 0.92, 1];
const PW = [0.08, 0.42, 0.66, 0.88, 0.99, 1, 0.9, 0.7, 0.48, 0.32, 0.25];
const PU = [0.08, 0.4, 0.64, 0.87, 1, 1, 0.86, 0.66, 0.46, 0.33, 0.27];
const PD = [0.08, 0.36, 0.62, 0.86, 0.98, 1, 0.84, 0.6, 0.4, 0.28, 0.24];
interface Shape { L: number; z0: number; zw: number; ztip: number; W: number; H: number; D: number }
const lerpProf = (T: number[], t: number) => { for (let i = 1; i < PT.length; i++) if (t <= PT[i]) { const k = (t - PT[i - 1]) / (PT[i] - PT[i - 1]); return T[i - 1] + (T[i] - T[i - 1]) * k; } return T[T.length - 1]; };
function shape(L: number): Shape { return { L, z0: L * 0.5, zw: -L * 0.34, ztip: -L * 0.34 - L * 0.42, W: L * 0.1, H: L * 0.12, D: L * 0.105 }; }
const zAt = (S: Shape, t: number) => S.z0 + (S.zw - S.z0) * t;

function bodyGeo(S: Shape, kind: Kind): THREE.BufferGeometry {
  const ob = new OB(PG), K = PG.reg('K_' + kind);
  ob.loft(PT.map((t, i) => ({ pts: bodyRing(zAt(S, t), 0, S.W * PW[i], S.H * PU[i], S.D * PD[i], 17, 2.2), v: 1 - t })), K, { start: 'pole', end: 'pole', startBulge: S.L * 0.02, endBulge: S.L * 0.01 });
  // eyes low on the head, the lips a soft ring at the nose, two pairs of barbels
  const te = 0.1, ze = zAt(S, te), we = S.W * lerpProf(PW, te);
  for (const sx of [-1, 1]) {
    ob.blob([sx * we * 0.92, S.H * 0.05, ze], [S.L * 0.014, S.L * 0.014, S.L * 0.014], 8, 5, PG.reg('K_eye'), {});
    ob.tube([[sx * S.L * 0.02, -S.D * 0.15, S.z0 - S.L * 0.005], [sx * S.L * 0.04, -S.D * 0.35, S.z0 - S.L * 0.03], [sx * S.L * 0.05, -S.D * 0.45, S.z0 - S.L * 0.06]], [S.L * 0.005, S.L * 0.004, S.L * 0.002], 5, PG.reg('K_lip'), { start: null, end: 'pole' });
    ob.tube([[sx * S.L * 0.03, -S.D * 0.1, S.z0 - S.L * 0.03], [sx * S.L * 0.05, -S.D * 0.25, S.z0 - S.L * 0.05]], [S.L * 0.004, S.L * 0.0015], 5, PG.reg('K_lip'), { start: null, end: 'pole' });
  }
  ob.blob([0, -S.D * 0.12, S.z0 + S.L * 0.005], [S.L * 0.028, S.L * 0.018, S.L * 0.014], 9, 4, PG.reg('K_lip'), {});
  return ob.build();
}
const FINS: Record<Kind, string> = { kohaku: 'F_white', sanke: 'F_stripe', ogon: 'F_gold', showa: 'F_moto', tancho: 'F_white', platinum: 'F_plat' };
function finGeo(S: Shape, kind: Kind): THREE.BufferGeometry {
  const ob = new OB(PG), F = PG.reg(FINS[kind]), L = S.L;
  const arc = (n: number, f: (k: number) => V3) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
  // the tail: long and soft, deeply forked, its lobes trailing
  const zw = S.zw + L * 0.02;
  ob.strip(arc(7, (k) => [0, (0.5 - k) * S.H * 0.6, zw - Math.abs(k - 0.5) * L * 0.02]), arc(7, (k) => {
    const s = (k - 0.5) * 2, lobe = Math.abs(s);
    return [0, s * L * (0.13 + 0.06 * lobe), S.ztip + L * (0.12 * (1 - lobe) ** 1.6) + L * 0.02 * Math.sin(lobe * Math.PI)];
  }), F);
  // the pectorals: big rounded paddles spread flat behind the gills (the first thing you see from above)
  const tp = 0.22, zp = zAt(S, tp), wp = S.W * lerpProf(PW, tp) * 0.82;
  for (const sx of [-1, 1]) {
    ob.strip(arc(5, (k) => [sx * wp, -S.D * 0.45, zp + L * 0.03 - k * L * 0.06]), arc(5, (k) => {
      const a = (k - 0.15) * Math.PI * 0.95;
      return [sx * (wp + L * (0.09 + 0.15 * Math.sin(Math.min(Math.PI, k * Math.PI * 1.05)))), -S.D * 0.62, zp + L * 0.02 - L * 0.08 * k - L * 0.07 * Math.sin(a * 0.5 + 0.3)];
    }), F);
    // the pelvics: smaller, under the belly halfway down
    const tv = 0.55, zv = zAt(S, tv), wv = S.W * lerpProf(PW, tv) * 0.45;
    ob.strip(arc(4, (k) => [sx * wv, -S.D * 0.85, zv + L * 0.02 - k * L * 0.04]), arc(4, (k) => [sx * (wv + L * (0.05 + 0.06 * Math.sin(k * Math.PI))), -S.D * 0.95, zv - L * 0.03 - k * L * 0.06]), F);
  }
  // the dorsal: a long low sail down the back; the anal fin under the tail stock
  ob.strip(arc(7, (k) => { const t = 0.34 + k * 0.4; return [0, S.H * lerpProf(PU, t) * 0.92, zAt(S, t)]; }), arc(7, (k) => { const t = 0.34 + k * 0.4; return [0, S.H * lerpProf(PU, t) + L * (0.05 * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.9) + 0.012), zAt(S, t) - L * 0.05]; }), F);
  ob.strip(arc(4, (k) => { const t = 0.74 + k * 0.14; return [0, -S.D * lerpProf(PD, t) * 0.9, zAt(S, t)]; }), arc(4, (k) => { const t = 0.74 + k * 0.14; return [0, -S.D * lerpProf(PD, t) - L * 0.04 * Math.sin(k * Math.PI * 0.9 + 0.2), zAt(S, t) - L * 0.04]; }), F);
  return ob.build();
}

// ------------------------------------------------------------------ the pond
interface Koi {
  g: THREE.Group; body: THREE.Mesh; fins: THREE.Mesh; bb: Float32Array; fb: Float32Array; S: Shape;
  x: number; z: number; y: number; vx: number; vz: number; head: number; turn: number; ph: number; sp: number; school: number; d: number;
}
const SCHOOL = [{ x: 0, z: 0, tx: 0, tz: 0, t: 0 }, { x: 0, z: 0, tx: 0, tz: 0, t: 0 }];
let bodyMat: THREE.Material | null = null, finMat: THREE.Material | null = null;
const rnd = Math.random;

export class KoiPond {
  private koi: Koi[] = [];
  constructor(private root: THREE.Group) { if (typeof window !== 'undefined' && import.meta.env?.DEV) (window as unknown as { __koi?: KoiPond }).__koi = this; }

  private build(P: { cx: number; cy: number; rx: number; ry: number }) {
    bodyMat ??= facetMaterial(worldMaterial({ alphaTest: 0.5 }), 0.55);
    finMat ??= worldMaterial({ transparent: true, opacity: 0.8, doubleSide: true, depthWrite: false });
    const kinds: Kind[] = ['kohaku', 'sanke', 'ogon', 'kohaku', 'showa', 'tancho', 'sanke', 'platinum', 'ogon', 'kohaku'];
    kinds.forEach((kind, i) => {
      const S = shape(0.46 + rnd() * 0.2);
      const bg = bodyGeo(S, kind), fg = finGeo(S, kind);
      const body = new THREE.Mesh(bg, bodyMat!), fins = new THREE.Mesh(fg, finMat!);
      fins.renderOrder = 2; body.frustumCulled = false; fins.frustumCulled = false;
      const g = new THREE.Group(); g.add(body); g.add(fins); this.root.add(g);
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.5;
      const x = P.cx + Math.cos(a) * P.rx * r, z = P.cy + Math.sin(a) * P.ry * r;
      this.koi.push({ g, body, fins, S, bb: Float32Array.from(bg.getAttribute('position').array as Float32Array), fb: Float32Array.from(fg.getAttribute('position').array as Float32Array),
        x, z, y: -0.25, vx: 0, vz: 0, head: rnd() * 6.28, turn: 0, ph: rnd() * 6, sp: 0.18 + rnd() * 0.1, school: i % 2, d: 0.14 + rnd() * 0.16 });
    });
    for (const s of SCHOOL) { s.x = s.tx = P.cx; s.z = s.tz = P.cy; s.t = 0; }
  }

  update(dt: number, t: number, P: { cx: number; cy: number; rx: number; ry: number } | undefined) {
    if (!P) return;
    if (!this.koi.length) this.build(P);
    // each school drifts toward a spot of its own, picking another when it gets there or gets bored
    for (const s of SCHOOL) {
      s.t -= dt;
      if (s.t <= 0 || Math.hypot(s.tx - s.x, s.tz - s.z) < 0.8) { const a = rnd() * Math.PI * 2, r = 0.25 + Math.sqrt(rnd()) * 0.42; s.tx = P.cx + Math.cos(a) * P.rx * r; s.tz = P.cy + Math.sin(a) * P.ry * r; s.t = 9 + rnd() * 10; }
      const d = Math.hypot(s.tx - s.x, s.tz - s.z) || 1; s.x += ((s.tx - s.x) / d) * 0.22 * dt; s.z += ((s.tz - s.z) / d) * 0.22 * dt;
    }
    for (const k of this.koi) {
      const s = SCHOOL[k.school];
      // steering: toward the school's heart, along with near neighbours, apart from any too close, and back
      // in from the bank; a slow personal wander on top
      let ax = (s.x - k.x) * 0.35, az = (s.z - k.z) * 0.35, nx = 0, nz = 0, nn = 0;
      for (const o of this.koi) {
        if (o === k) continue;
        const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz);
        if (d < 0.7 && d > 0.001) { ax += (dx / d) * (0.7 - d) * 2.2; az += (dz / d) * (0.7 - d) * 2.2; }
        if (o.school === k.school && d < 2) { nx += o.vx; nz += o.vz; nn++; }
      }
      if (nn) { ax += (nx / nn - k.vx) * 0.6; az += (nz / nn - k.vz) * 0.6; }
      const ex = (k.x - P.cx) / P.rx, ez = (k.z - P.cy) / P.ry, e = Math.hypot(ex, ez);
      if (e > 0.7) { ax -= (ex / e) * (e - 0.7) * 6; az -= (ez / e) * (e - 0.7) * 6; }
      ax += Math.cos(t * 0.21 + k.ph * 3) * 0.12; az += Math.sin(t * 0.17 + k.ph * 2) * 0.12;
      k.vx += ax * dt; k.vz += az * dt;
      // a koi never swims backwards or spins: speed held in a band, heading turned at a limited rate
      let sp = Math.hypot(k.vx, k.vz);
      const want = Math.atan2(k.vx, k.vz);
      let da = want - k.head; da = Math.atan2(Math.sin(da), Math.cos(da));
      const turn = Math.max(-0.9, Math.min(0.9, da * 1.6));
      k.turn += (turn - k.turn) * Math.min(1, dt * 3);
      k.head += k.turn * dt;
      sp = Math.max(k.sp * 0.5, Math.min(k.sp * 1.6, sp));
      k.vx = Math.sin(k.head) * sp; k.vz = Math.cos(k.head) * sp;
      k.x += k.vx * dt; k.z += k.vz * dt;
      // depth: cruising, now and then rising to mouth at the surface
      const rise = Math.max(0, Math.sin(t * 0.09 + k.ph * 5)) ** 8;
      k.y += (-0.06 - k.d * (1 - rise) - 0.035 * rise - k.y) * Math.min(1, dt * 0.8);
      k.g.position.set(k.x, k.y, k.z);
      k.g.rotation.set(-rise * 0.15, k.head, -k.turn * 0.25);
      // the swim: a wave travelling down the body, faster and wider when it is speeding or turning
      k.ph += dt * (4 + sp * 14 + Math.abs(k.turn) * 4);
      this.wave(k, k.body, k.bb, false);
      this.wave(k, k.fins, k.fb, true);
    }
  }

  private wave(k: Koi, m: THREE.Mesh, base: Float32Array, fins: boolean) {
    const S = k.S, pos = m.geometry.getAttribute('position') as THREE.BufferAttribute, span = S.z0 - S.ztip;
    const amp = S.L * (0.07 + Math.abs(k.turn) * 0.05), bend = -k.turn * 0.35;
    const wpec = S.W * 0.8;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const s = Math.max(0, Math.min(1.2, (S.z0 - z) / span));
      // lateral wave, plus the whole body bowed into a turn
      const dx = amp * (0.06 + s * s) * Math.sin(k.ph - s * 4.6) + bend * s * s * S.L * 0.5;
      let dy = 0;
      // the pectorals paddle (only the fin vertices well out from the flank)
      if (fins && Math.abs(x) > wpec && s < 0.45) dy = Math.sin(k.ph * 0.5 + (x > 0 ? 0 : 1.4)) * (Math.abs(x) - wpec) * 0.35;
      pos.setXYZ(i, x + dx, y + dy, z);
    }
    pos.needsUpdate = true;
  }
}
