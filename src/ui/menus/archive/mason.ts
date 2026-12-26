// THE MASONRY OF A SCENE (round 43): slabs, walls with holes, pipes, ducts, cables, trusses, written straight into one
// buffer a surface. A scene's surroundings (./places*.ts) are built with it; small things come from the faceted kit.
//   m.box / cb / rod / cord / wall / deck      the raw parts (metres, the scene's own frame)
//   m.build(mats)                               a group, one mesh a surface
import * as THREE from 'three';
import { SREP, type SKey, type SMats, type Skin } from './skins';

type V3 = [number, number, number];
export type Surf = Skin | 'lamp';
const WHITE = 0xffffff;
class Buf { p: number[] = []; u: number[] = []; c: number[] = []; }
export class Mason {
  private bufs = new Map<string, Buf>(); private rnd = 7;
  private r() { this.rnd = (Math.imul(this.rnd, 1103515245) + 12345) >>> 0; return this.rnd / 4294967296; }
  /** how much two parts of one colour differ */
  tone = 0.1;
  private buf(k: string) { let b = this.bufs.get(k); if (!b) this.bufs.set(k, (b = new Buf())); return b; }
  /** a quad, counter-clockwise from its front, its surface laid on by the world; `t` its corners' own shade */
  quad(a: V3, b: V3, c: V3, d: V3, skin: Surf, col = WHITE, t?: [number, number, number, number], rep = skin === 'lamp' ? 1 : SREP[skin] ?? 1) {
    const B = this.buf(skin), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    const cr = ((col >> 16) & 255) / 255, cg = ((col >> 8) & 255) / 255, cb = (col & 255) / 255, lin = (v: number) => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), k = skin === 'lamp' ? 1 : 1 + (this.r() - 0.5) * this.tone * 2, L = [lin(cr) * k, lin(cg) * k, lin(cb) * k];
    const Q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { const q = Q[i], s = t ? t[i] : 1; B.p.push(q[0], q[1], q[2]); B.c.push(L[0] * s, L[1] * s, L[2] * s); if (ny >= nx && ny >= nz) B.u.push(q[0] / rep, q[2] / rep); else if (nx >= nz) B.u.push(q[2] / rep, q[1] / rep); else B.u.push(q[0] / rep, q[1] / rep); }
  }
  /** a box; `skip` leaves faces out: l r (x), d u (y), b f (z) */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skin: Surf, col = WHITE, skip = '') {
    if (!skip.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], skin, col);
    if (!skip.includes('b')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], skin, col);
    if (!skip.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], skin, col);
    if (!skip.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], skin, col);
    if (!skip.includes('u')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], skin, col);
    if (!skip.includes('d')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], skin, col);
  }
  /** its centre and its size */
  cb(x: number, y: number, z: number, w: number, h: number, d: number, skin: Surf, col = WHITE, skip = '') { this.box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, skin, col, skip); }
  /** a round bar from a to b */
  rod(a: V3, b: V3, r: number, skin: Surf, col = WHITE, sides = 6, r1 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, t = d.map((v) => v / l), up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; const el = Math.hypot(e[0], e[1], e[2]); e = e.map((v) => v / el);
    const g = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], P = (k: number, q: V3, R: number): V3 => { const an = (k / sides) * Math.PI * 2, c = Math.cos(an) * R, s = Math.sin(an) * R; return [q[0] + e[0] * c + g[0] * s, q[1] + e[1] * c + g[1] * s, q[2] + e[2] * c + g[2] * s]; };
    for (let k = 0; k < sides; k++) this.quad(P(k + 1, a, r), P(k, a, r), P(k, b, r1), P(k + 1, b, r1), skin, col);
  }
  /** a pipe through points, a collar at every joint */
  pipe(pts: V3[], r: number, skin: Surf = 'metal', col = WHITE, sides = 8, collar = 1.28) {
    for (let i = 0; i < pts.length - 1; i++) { this.rod(pts[i], pts[i + 1], r, skin, col, sides); const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.7)); for (let j = 0; j <= n; j++) { const t = j / n, h = Math.min(0.5, (r * 0.9) / l), p = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; this.rod(p(Math.max(0, t - h)), p(Math.min(1, t + h)), r * collar, skin, col, sides); } }
  }
  /** a hanging cable */
  cord(a: V3, b: V3, sag: number, r = 0.012, col = 0x3a3833, seg = 9, skin: Surf = 'cable') { let q = a; for (let i = 1; i <= seg; i++) { const t = i / seg, n: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; this.rod(q, n, r, skin, col, 5); q = n; } }
  /** a square duct along x or z, seams and flanges */
  duct(axis: 'x' | 'z', a0: number, a1: number, c: number, y: number, w: number, h: number, col = 0xe0e4d8) {
    const B = (p0: number, p1: number, g: number, s: Surf, k: number) => (axis === 'x' ? this.box(p0, p1, y - h / 2 - g, y + h / 2 + g, c - w / 2 - g, c + w / 2 + g, s, k) : this.box(c - w / 2 - g, c + w / 2 + g, y - h / 2 - g, y + h / 2 + g, p0, p1, s, k));
    B(a0, a1, 0, 'duct', col); for (let p = a0 + 0.6; p < a1; p += 1.5) B(p - 0.035, p + 0.035, 0.03, 'metal', 0x9aa098);
  }
  /** a wall with holes: on the plane axis = k, facing +/-, spanning u (z or x) and y, in bands of surfaces from the floor */
  wall(axis: 'x' | 'z', k: number, face: 1 | -1, u0: number, u1: number, y0: number, y1: number, bands: [number, Skin, number][], holes: [number, number, number, number][] = [], dark = 0.35) {
    const us = [u0, u1], ys = [y0, y1, Math.min(y1, y0 + 0.5)]; for (const h of holes) { us.push(h[0], h[1]); ys.push(h[2], h[3]); } for (const b of bands) ys.push(y0 + b[0]);
    const cu = [...new Set(us)].filter((v) => v >= u0 - 1e-6 && v <= u1 + 1e-6).sort((a, b) => a - b), cy = [...new Set(ys)].filter((v) => v >= y0 - 1e-6 && v <= y1 + 1e-6).sort((a, b) => a - b), sh = (y: number) => (y < y0 + 0.02 ? 1 - dark : y > y1 - 0.02 && y1 > y0 + 2 ? 1 - dark * 0.8 : 1);
    const T = this.tone; this.tone = 0;
    for (let j = 0; j < cy.length - 1; j++) {
      const ya = cy[j], yb = cy[j + 1], ym = (ya + yb) / 2; if (yb - ya < 1e-4) continue; let band = bands[0]; for (const b of bands) if (ym >= y0 + b[0]) band = b; const t: [number, number, number, number] = [sh(ya), sh(ya), sh(yb), sh(yb)]; let run = -1;
      const put = (a: number, b: number) => { if (axis === 'x') { if (face > 0) this.quad([k, ya, b], [k, ya, a], [k, yb, a], [k, yb, b], band[1], band[2], t); else this.quad([k, ya, a], [k, ya, b], [k, yb, b], [k, yb, a], band[1], band[2], t); } else if (face > 0) this.quad([a, ya, k], [b, ya, k], [b, yb, k], [a, yb, k], band[1], band[2], t); else this.quad([b, ya, k], [a, ya, k], [a, yb, k], [b, yb, k], band[1], band[2], t); };
      for (let i = 0; i < cu.length - 1; i++) { const um = (cu[i] + cu[i + 1]) / 2, open = holes.some((h) => um > h[0] && um < h[1] && ym > h[2] && ym < h[3]); if (open) { if (run >= 0) { put(cu[run], cu[i]); run = -1; } } else if (run < 0) run = i; }
      if (run >= 0) put(cu[run], cu[cu.length - 1]);
    }
    this.tone = T;
  }
  /** a floor (face 1) or a ceiling (-1), with holes in it (x0, x1, z0, z1) */
  deck(y: number, face: 1 | -1, x0: number, x1: number, z0: number, z1: number, skin: Skin, col = WHITE, holes: [number, number, number, number][] = []) {
    const T = this.tone; this.tone = 0; const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b), zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((v) => v >= z0 && v <= z1).sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const xm = (xs[i] + xs[i + 1]) / 2, zm = (zs[j] + zs[j + 1]) / 2; if (holes.some((h) => xm > h[0] && xm < h[1] && zm > h[2] && zm < h[3])) continue; if (face > 0) this.quad([xs[i], y, zs[j + 1]], [xs[i + 1], y, zs[j + 1]], [xs[i + 1], y, zs[j]], [xs[i], y, zs[j]], skin, col); else this.quad([xs[i], y, zs[j]], [xs[i + 1], y, zs[j]], [xs[i + 1], y, zs[j + 1]], [xs[i], y, zs[j + 1]], skin, col); }
    this.tone = T;
  }
  /** a latticed girder along x or z */
  truss(axis: 'x' | 'z', a0: number, a1: number, c: number, y: number, h = 0.42, col = 0x6a7068, skin: Surf = 'metal') {
    const B = (p0: number, p1: number, yy: number) => (axis === 'x' ? this.box(p0, p1, yy - 0.035, yy + 0.035, c - 0.06, c + 0.06, skin, col) : this.box(c - 0.06, c + 0.06, yy - 0.035, yy + 0.035, p0, p1, skin, col)); B(a0, a1, y); B(a0, a1, y - h);
    let up = false; for (let p = a0; p < a1 - 0.01; p += h * 0.9) { const q = Math.min(a1, p + h * 0.9), P = (u: number, yy: number): V3 => (axis === 'x' ? [u, yy, c] : [c, yy, u]); this.rod(P(p, up ? y : y - h), P(q, up ? y - h : y), 0.022, skin, col, 4); up = !up; }
  }
  build(mats: SMats, cast = true): THREE.Group {
    const g = new THREE.Group();
    for (const [k, b] of this.bufs) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const lamp = k === 'lamp', m = new THREE.Mesh(geo, mats[(lamp ? 'lamp' : 's_' + k) as SKey]); m.castShadow = cast && !lamp; m.receiveShadow = !lamp; g.add(m);
    }
    this.bufs.clear(); return g;
  }
}
