// THE ARCHIVE'S MASONRY TOOL (round 41): boxes, slabs, pipes and lamps written straight into one interleaved mesh a
// block of rooms, all in the wall's own material (./wallMat.ts). A vertex carries its surface (skins.ts), its tint, the
// room whose lamps light it (-1: the outside, lit by what spills out of the rooms), and what makes it glow, if anything.
import * as THREE from 'three';
import { SKIN, SREP, type Skin } from './skins';

/** what makes a vertex glow: a room's tube (p = which), its practical, the haze behind, a way's run (p = way + 0..1 along
 *  it), the vault door's light, a plain lamp (p = how strong), a pilot lamp that blinks (p = seed) */
export const GLOW = { none: 0, tube: 1, prac: 2, back: 3, way: 4, door: 5, lamp: 6, led: 7 } as const;
const STRIDE = 12; // floats: pos 3, normal 3, uv 2, colour + skin 1 (u8x4), room, glow, p
export class Masonry {
  room = -1; glow = 0; p = 0;
  private f = new Float32Array(1 << 16); private u8 = new Uint8Array(this.f.buffer); n = 0;
  private ix = new Uint32Array(1 << 16); m = 0;
  private need(v: number, i: number) {
    if ((this.n + v) * STRIDE > this.f.length) { const g = new Float32Array(Math.max(this.f.length * 2, (this.n + v) * STRIDE)); g.set(this.f); this.f = g; this.u8 = new Uint8Array(g.buffer); }
    if (this.m + i > this.ix.length) { const g = new Uint32Array(this.ix.length * 2); g.set(this.ix); this.ix = g; }
  }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, col: number, skin: number, p = this.p) {
    const o = this.n * STRIDE, f = this.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = nx; f[o + 4] = ny; f[o + 5] = nz; f[o + 6] = u; f[o + 7] = v;
    const b = (o + 8) * 4; this.u8[b] = (col >> 16) & 255; this.u8[b + 1] = (col >> 8) & 255; this.u8[b + 2] = col & 255; this.u8[b + 3] = skin;
    f[o + 9] = this.room; f[o + 10] = this.glow; f[o + 11] = p;
    return this.n++;
  }
  /** a quad from four corners (counter-clockwise seen from its front), its surface laid on by the world */
  quad(a: number[], b: number[], c: number[], d: number[], skin: Skin, col = 0xffffff, rep = SREP[skin] ?? 1) {
    this.need(4, 6);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), s = SKIN[skin];
    const uv = (q: number[]): [number, number] => (ay >= ax && ay >= az ? [q[0] / rep, q[2] / rep] : ax >= az ? [q[2] / rep, q[1] / rep] : [q[0] / rep, q[1] / rep]);
    const i = this.n; for (const q of [a, b, c, d]) { const [U, V] = uv(q); this.vert(q[0], q[1], q[2], nx, ny, nz, U, V, col, s); }
    this.ix[this.m++] = i; this.ix[this.m++] = i + 1; this.ix[this.m++] = i + 2; this.ix[this.m++] = i; this.ix[this.m++] = i + 2; this.ix[this.m++] = i + 3;
  }
  /** a box; `skip` leaves faces out: l r (x), d u (y), b f (z) */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skin: Skin, col = 0xffffff, skip = '') {
    const rep = SREP[skin];
    if (!skip.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], skin, col, rep);
    if (!skip.includes('b')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], skin, col, rep);
    if (!skip.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], skin, col, rep);
    if (!skip.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], skin, col, rep);
    if (!skip.includes('u')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], skin, col, rep);
    if (!skip.includes('d')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], skin, col, rep);
  }
  /** centre and size */
  cb(x: number, y: number, z: number, w: number, h: number, d: number, skin: Skin, col = 0xffffff, skip = '') { this.box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, skin, col, skip); }
  /** a round bar from a to b */
  rod(a: [number, number, number], b: [number, number, number], r: number, skin: Skin, col = 0xffffff, sides = 6, p0 = this.p, p1 = this.p) {
    this.need(sides * 2 + 2, sides * 6);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1; const t = d.map((v) => v / L);
    const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; const el = Math.hypot(e[0], e[1], e[2]); e = e.map((v) => v / el);
    const g = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], s = SKIN[skin], rep = SREP[skin] ?? 1, i0 = this.n;
    for (let k = 0; k <= sides; k++) {
      const an = (k / sides) * Math.PI * 2, c = Math.cos(an), q = Math.sin(an), nx = e[0] * c + g[0] * q, ny = e[1] * c + g[1] * q, nz = e[2] * c + g[2] * q, u = ((k / sides) * Math.PI * 2 * r) / rep;
      this.vert(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, u, 0, col, s, p0);
      this.vert(b[0] + nx * r, b[1] + ny * r, b[2] + nz * r, nx, ny, nz, u, L / rep, col, s, p1);
    }
    for (let k = 0; k < sides; k++) { const o = i0 + k * 2; this.ix[this.m++] = o; this.ix[this.m++] = o + 2; this.ix[this.m++] = o + 1; this.ix[this.m++] = o + 1; this.ix[this.m++] = o + 2; this.ix[this.m++] = o + 3; }
  }
  /** a hanging cable */
  cord(a: [number, number, number], b: [number, number, number], sag: number, r: number, col = 0x26241f, seg = 7) {
    let q = a; for (let i = 1; i <= seg; i++) { const t = i / seg, n: [number, number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; this.rod(q, n, r, 'cable', col, 4); q = n; }
  }
  /** a wall with holes: on the plane axis = k, spanning u (z or x) and y, in bands of surfaces from the floor up */
  wall(axis: 'x' | 'z', k: number, face: 1 | -1, u0: number, u1: number, y0: number, y1: number, bands: [number, Skin, number][], holes: [number, number, number, number][] = []) {
    const us = [u0, u1], ys = [y0, y1];
    for (const h of holes) { us.push(h[0], h[1]); ys.push(h[2], h[3]); }
    for (const b of bands) ys.push(y0 + b[0]);
    const cu = [...new Set(us)].filter((v) => v >= u0 - 1e-6 && v <= u1 + 1e-6).sort((a, b) => a - b), cy = [...new Set(ys)].filter((v) => v >= y0 - 1e-6 && v <= y1 + 1e-6).sort((a, b) => a - b);
    for (let j = 0; j < cy.length - 1; j++) {
      const ya = cy[j], yb = cy[j + 1], ym = (ya + yb) / 2; if (yb - ya < 1e-4) continue;
      let band = bands[0]; for (const b of bands) if (ym >= y0 + b[0]) band = b;
      let run = -1;
      const flush = (a: number, b: number) => {
        if (axis === 'x') { if (face > 0) this.quad([k, ya, b], [k, ya, a], [k, yb, a], [k, yb, b], band[1], band[2]); else this.quad([k, ya, a], [k, ya, b], [k, yb, b], [k, yb, a], band[1], band[2]); }
        else if (face > 0) this.quad([a, ya, k], [b, ya, k], [b, yb, k], [a, yb, k], band[1], band[2]);
        else this.quad([b, ya, k], [a, ya, k], [a, yb, k], [b, yb, k], band[1], band[2]);
      };
      for (let i = 0; i < cu.length - 1; i++) {
        const um = (cu[i] + cu[i + 1]) / 2, open = holes.some((h) => um > h[0] && um < h[1] && ym > h[2] && ym < h[3]);
        if (open) { if (run >= 0) { flush(cu[run], cu[i]); run = -1; } } else if (run < 0) run = i;
      }
      if (run >= 0) flush(cu[run], cu[cu.length - 1]);
    }
  }
  /** a floor or a ceiling with holes in it (x0, x1, z0, z1) */
  deck(y: number, face: 1 | -1, x0: number, x1: number, z0: number, z1: number, skin: Skin, col: number, holes: [number, number, number, number][] = []) {
    const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b), zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((v) => v >= z0 && v <= z1).sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const xm = (xs[i] + xs[i + 1]) / 2, zm = (zs[j] + zs[j + 1]) / 2; if (holes.some((h) => xm > h[0] && xm < h[1] && zm > h[2] && zm < h[3])) continue;
      if (face > 0) this.quad([xs[i], y, zs[j + 1]], [xs[i + 1], y, zs[j + 1]], [xs[i + 1], y, zs[j]], [xs[i], y, zs[j]], skin, col);
      else this.quad([xs[i], y, zs[j]], [xs[i + 1], y, zs[j]], [xs[i + 1], y, zs[j + 1]], [xs[i], y, zs[j + 1]], skin, col);
    }
  }
  geometry(): THREE.BufferGeometry | null {
    if (!this.m) return null;
    const g = new THREE.BufferGeometry(), f = this.f.slice(0, this.n * STRIDE), b = new THREE.InterleavedBuffer(f, STRIDE), b8 = new THREE.InterleavedBuffer(new Uint8Array(f.buffer), STRIDE * 4);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3)); g.setAttribute('aUv', new THREE.InterleavedBufferAttribute(b, 2, 6));
    g.setAttribute('aC', new THREE.InterleavedBufferAttribute(b8, 4, 32, false)); g.setAttribute('aI', new THREE.InterleavedBufferAttribute(b, 3, 9));
    g.setIndex(new THREE.BufferAttribute(this.n < 65536 ? new Uint16Array(this.ix.subarray(0, this.m)) : this.ix.slice(0, this.m), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
