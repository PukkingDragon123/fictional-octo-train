// THE DEEP END'S PAINTED MARKINGS (round 35 send-back): dark navy mosaic lane stripes running down the tiled
// terraces of the deep pool (over each tread and down each riser, a T where they end), and the depth in metres
// in dark tile on the risers at 2, 4, 6, 8, 10 and 12 m, the way a real diving pool is marked. One merged mesh
// in the world pipeline (lit, caustics, and the water's depth colour from src/gfx/materials.ts uDeepW), built
// while the unit is in the Deep End. Textures: src/content/furniture/zl_deep.ts (dp_mark, dp_num_*).
import * as THREE from 'three';
import { G } from './G';
import { bus } from '../core/events';
import { atlas } from '../gfx/atlas';
import { worldMaterial } from '../gfx/materials';
import type { Zone } from '../world/zone';

const LIFT = 0.012;
type V3 = [number, number, number];

class Quads {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; at: number[] = []; idx: number[] = [];
  /** p0..p3 counter-clockwise seen from the side the normal points to; uvs for p0, p1, p2, p3 */
  quad(p: V3[], n: V3, uv: [number, number][], tex: string) {
    const r = atlas().get(tex), b = this.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      this.pos.push(p[k][0], p[k][1], p[k][2]); this.nor.push(n[0], n[1], n[2]);
      this.uv.push(uv[k][0], uv[k][1]); this.at.push(r.u0, r.v0, r.du, r.dv);
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aAtlas', new THREE.Float32BufferAttribute(this.at, 4));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** a stripe hw either side of a line through tile centres, from tile a stepping (dx, dy) n tiles: over each
 *  tread and down each riser between them, a T across the last tile */
function stripe(q: Quads, z: Zone, ax: number, ay: number, dx: number, dy: number, n: number, hw: number) {
  const along = dx !== 0;  // runs along x
  const S = 0.5;           // the mosaic: one texture repeat per half metre
  for (let i = 0; i < n; i++) {
    const tx = ax + dx * i, ty = ay + dy * i;
    const h = z.heightAt(tx, ty) + LIFT;
    // the tread
    const x0 = along ? tx : tx + 0.5 - hw, x1 = along ? tx + 1 : tx + 0.5 + hw;
    const z0 = along ? ty + 0.5 - hw : ty, z1 = along ? ty + 0.5 + hw : ty + 1;
    q.quad([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], [[x0 / S, z1 / S], [x1 / S, z1 / S], [x1 / S, z0 / S], [x0 / S, z0 / S]], 'dp_mark');
    // the riser down to the next tile
    if (i < n - 1) {
      const nx = tx + dx, ny = ty + dy, h2 = z.heightAt(nx, ny) + LIFT;
      if (Math.abs(h2 - h) > 0.05) {
        const lowFwd = h2 < h;                       // the next tile is lower: the face looks forward
        const sgn = lowFwd ? 1 : -1;
        const nrm: V3 = along ? [dx * sgn, 0, 0] : [0, 0, dy * sgn];
        const e = (along ? (dx > 0 ? tx + 1 : tx) : (dy > 0 ? ty + 1 : ty)) + (along ? dx : dy) * sgn * LIFT;
        const lo = Math.min(h, h2) - LIFT, hi = Math.max(h, h2) - LIFT;
        const a = 0.5 - hw, b = 0.5 + hw;
        let pts: V3[] = along
          ? [[e, lo, ty + a], [e, lo, ty + b], [e, hi, ty + b], [e, hi, ty + a]]
          : [[tx + a, lo, e], [tx + b, lo, e], [tx + b, hi, e], [tx + a, hi, e]];
        // wind it to face its normal
        const u = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]], v = [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1], pts[3][2] - pts[0][2]];
        const cx = u[1] * v[2] - u[2] * v[1], cz = u[0] * v[1] - u[1] * v[0];
        if (cx * nrm[0] + cz * nrm[2] < 0) pts = [pts[1], pts[0], pts[3], pts[2]];
        q.quad(pts, nrm, [[0, lo / S], [2 * hw / S, lo / S], [2 * hw / S, hi / S], [0, hi / S]], 'dp_mark');
      }
    }
  }
  // the T at the end: a bar across the last tile and a little past it either side
  const tx = ax + dx * (n - 1), ty = ay + dy * (n - 1), h = z.heightAt(tx, ty) + LIFT + 0.002;
  const c = 0.5, w = 0.62;
  const x0 = along ? tx + c - hw : tx + 0.5 - w, x1 = along ? tx + c + hw : tx + 0.5 + w;
  const z0 = along ? ty + 0.5 - w : ty + c - hw, z1 = along ? ty + 0.5 + w : ty + c + hw;
  q.quad([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], [[x0 / S, z1 / S], [x1 / S, z1 / S], [x1 / S, z0 / S], [x0 / S, z0 / S]], 'dp_mark');
}

/** a depth number painted on a riser: centre c on the face, normal n (pointing into the pool) */
function numberOn(q: Quads, c: V3, n: V3, depth: number, hgt: number) {
  const w = hgt * 2, rx = n[2], rz = -n[0];   // the viewer's right, looking at the face: up x n
  const hw = w / 2, hh = hgt / 2;
  const P = (sx: number, sy: number): V3 => [c[0] + rx * hw * sx + n[0] * LIFT, c[1] + hh * sy, c[2] + rz * hw * sx + n[2] * LIFT];
  q.quad([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], n, [[0, 0], [1, 0], [1, 1], [0, 1]], 'dp_num_' + depth);
}

function build(z: Zone): THREE.Mesh | null {
  const de = (z.meta as any)?.deepend;
  if (!de?.pool) return null;
  const [X0, Y0, X1, Y1] = de.pool as number[];
  const ring = (x: number, y: number) => Math.min(x - X0, X1 - x, y - Y0, Y1 - y);
  const lamps = new Set<number>();
  for (const o of z.objects.values()) if (o.key === 'dp_pool_lamp' || o.key === 'dp_drain') {
    const s = o.key === 'dp_drain' ? 3 : 1;
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) lamps.add((o.y + b) * z.W + o.x + a);
  }
  const q = new Quads();
  const cx = Math.round((X0 + X1) / 2), cy = Math.round((Y0 + Y1) / 2);
  const HW = 0.16;
  // lane stripes down the north and south terraces (along y), and the west and east (along x); each runs from
  // the rim down while it is still crossing steps, and stops a step short of the corner diagonal with a T
  const runs: [number, number, number, number, number][] = [];
  const lane = (fixed: number, alongY: boolean) => {
    for (const [s0, dir] of alongY ? [[Y0, 1], [Y1, -1]] : [[X0, 1], [X1, -1]]) {
      let n = 0;
      for (let k = 0; k < 60; k++) {
        const t = s0 + dir * k, x = alongY ? fixed : t, y = alongY ? t : fixed;
        const r = ring(x, y), across = alongY ? Math.min(x - X0, X1 - x) : Math.min(y - Y0, Y1 - y), here = alongY ? Math.min(y - Y0, Y1 - y) : Math.min(x - X0, X1 - x);
        if (r < 0 || here >= across - 1 || lamps.has(y * z.W + x)) break;
        n++;
      }
      if (n >= 3) runs.push(alongY ? [fixed, s0, 0, dir, n] : [s0, fixed, dir, 0, n]);
    }
  };
  const clearOf = (fixed: number, alongY: boolean) => {
    // shift a lane a tile off any lamp it would run under
    for (const d of [0, 1, -1, 2, -2]) {
      const f = fixed + d;
      let ok = true;
      for (let k = 0; k < 30 && ok; k++) for (const s0 of alongY ? [Y0 + k, Y1 - k] : [X0 + k, X1 - k]) {
        const x = alongY ? f : s0, y = alongY ? s0 : f;
        const across = alongY ? Math.min(x - X0, X1 - x) : Math.min(y - Y0, Y1 - y);
        if (k < across - 1 && lamps.has(y * z.W + x)) ok = false;
      }
      if (ok) return f;
    }
    return fixed;
  };
  for (const o of [6, 12, 18]) for (const sg of [-1, 1]) { lane(clearOf(cx + sg * o, true), true); lane(clearOf(cy + sg * o, false), false); }
  for (const [ax, ay, dx, dy, n] of runs) stripe(q, z, ax, ay, dx, dy, n, HW);
  // the depths on the risers: on each side two numbers per marked step, clear of the lanes and the lamps
  const lvl = -0.06;
  const laneAt = new Set<string>(runs.map(([ax, ay, dx]) => (dx === 0 ? 'x' + ax : 'y' + ay)));
  for (let r = 1; r < 24; r++) {
    const hT = z.heightAt(X0 + r, Y0 + r), hU = z.heightAt(X0 + r - 1, Y0 + r - 1);
    if (hU - hT < 0.3) continue;
    const depth = Math.round(lvl - hT);
    if (![2, 4, 6, 8, 10, 12].includes(depth)) continue;
    // only the first step that reaches each depth
    if (Math.round(lvl - z.heightAt(X0 + r - 1, Y0 + r - 1)) === depth) continue;
    const mid = (hT + hU) / 2, hgt = Math.min(0.42, (hU - hT) * 0.78);
    for (const side of [0, 1, 2, 3]) {
      // the riser of ring r: north (z = Y0 + r, facing +z), south (z = Y1 - r + 1, facing -z), west, east
      const alongX = side < 2, lo = (alongX ? X0 : Y0) + r + 1, hi = (alongX ? X1 : Y1) - r - 1;
      const c0 = alongX ? cx : cy, quarter = (hi - lo) / 4;
      for (const want of [c0 - quarter, c0 + quarter]) {
        for (const d of [0, 1, -1, 2, -2, 3, -3]) {
          const t = Math.round(want) + d;
          if (t < lo || t > hi) continue;
          if (laneAt.has((alongX ? 'x' : 'y') + t) || laneAt.has((alongX ? 'x' : 'y') + (t + 1)) || laneAt.has((alongX ? 'x' : 'y') + (t - 1))) continue;
          const tx = alongX ? t : side === 2 ? X0 + r : X1 - r, ty = alongX ? (side === 0 ? Y0 + r : Y1 - r) : t;
          if (lamps.has(ty * z.W + tx) || lamps.has(ty * z.W + tx + (alongX ? 1 : 0)) || lamps.has((ty + (alongX ? 0 : 1)) * z.W + tx)) continue;
          const n: V3 = side === 0 ? [0, 0, 1] : side === 1 ? [0, 0, -1] : side === 2 ? [1, 0, 0] : [-1, 0, 0];
          const ex = side === 2 ? X0 + r : side === 3 ? X1 - r + 1 : t + 0.5, ez = side === 0 ? Y0 + r : side === 1 ? Y1 - r + 1 : t + 0.5;
          numberOn(q, [ex, mid, ez], n, depth, hgt);
          break;
        }
      }
    }
  }
  if (!q.pos.length) return null;
  const mesh = new THREE.Mesh(q.build(), worldMaterial({ transparent: true, outline: 0.0, depthWrite: false }));
  mesh.name = 'deepMarks'; mesh.renderOrder = 1; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true;
  return mesh;
}

let mesh: THREE.Mesh | null = null, built = '';
function step() {
  const p = G.local;
  const z = p ? (G.zones?.get(p.zoneKey) as Zone | undefined) : undefined;
  const key = z && z.key === 'deepend' ? z.key + ':' + z.seed : '';
  if (key === built) return;
  if (mesh) { mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh = null; }
  built = key;
  if (!key || !z || !G.pr?.scene) return;
  mesh = build(z);
  if (mesh) G.pr.scene.add(mesh);
}
let sys = false;
bus.on('enterZone', () => {
  const g: any = G;
  if (sys || !g?.addSystem) return;
  sys = true;
  g.addSystem({ name: 'deepMarks', update: () => { try { step(); } catch (e) { console.error('deepMarks', e); built = 'x'; } } });
});
