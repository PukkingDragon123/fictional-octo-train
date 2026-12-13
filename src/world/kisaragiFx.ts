// Kisaragi's air (round 37, src/world/gen/z_kisaragi.ts): fireflies over the paddies, the pond and the
// verges, brightening as the light goes; cherry petals and red maple leaves drifting down round the unit;
// and the two inhabitants that are only ever heard: the azukiarai washing beans in the stream after dusk
// (shoki, shoki), and the yanari knocking inside the shut houses. Purely local and visual (every peer runs
// its own); installs itself as a game system once the game exists.
import * as THREE from 'three';
import { G } from '../game/G';
import { atlas } from '../gfx/atlas';
import { addTextureModule } from '../gfx/textures/index';
import { ModelBuilder } from '../gfx/modelBuilder';
import { blBuild } from '../items/glbModels';
import { worldMaterial } from '../gfx/materials';
import { KoiPond } from './kisaragiKoi';
import { leafGeometry, type LeafKind } from '../content/furniture/zm_kisaragi_kit';
import { ksPhase, KS_ZONE } from '../game/kisaragi';
import type { Zone } from './zone';

addTextureModule(() => {
  const A = atlas();
  A.add('c_ks_fly', 2, 2, (pc) => { pc.fill(0xe8ff9a); pc.set(0, 0, 0xffffe0); });
});

const NF = 70, NP = 110;
// the nurikabe's face (src/content/furniture/zm_kisaragi.ts jp_nurikabe_wall): battered from zb at the foot (y0) to
// zt under the cap (y1), the upper lime sheet from W_YM; the swell sits in that upper sheet
const W_Y0 = 0.27, W_Y1 = 2.3, W_YM = (W_Y0 + W_Y1) / 2, W_ZB = 0.26, W_ZT = 0.215;
const wallZ = (y: number) => W_ZB + ((W_ZT - W_ZB) * (y - W_Y0)) / (W_Y1 - W_Y0);
const BX = 0, BY = 1.8, BW = 0.36, BH = 0.44;
/** the swell's shape at a point on the face: height 0..1 and its slope in x and y */
function bump(x: number, y: number): [number, number, number] {
  const u = (x - BX) / BW, v = (y - BY) / BH, q = 1 - u * u - v * v;
  if (q <= 0) return [0, 0, 0];
  return [q * q, (2 * q * -2 * u) / BW, (2 * q * -2 * v) / BH];
}
const geo = (fn: (mb: ModelBuilder) => void) => { const mb = new ModelBuilder(); fn(mb); return mb.build(); };
const rnd = Math.random;
interface Flake { x: number; y: number; z: number; vx: number; vz: number; sp: number; ph: number; rest: number; kind: number; yaw: number }
// what drifts down: cherry petals most, red and orange maple, a little ginkgo; each kind in a few shapes and shades
const FLAKES: [LeafKind, number, number][] = [['petal', 0.034, 0], ['petal', 0.03, 1], ['petal', 0.036, 2], ['maple', 0.1, 0], ['maple', 0.09, 2], ['maple_y', 0.095, 1], ['ginkgo', 0.07, 0], ['ginkgo', 0.065, 1]];
interface Fly { x: number; y: number; z: number; ph: number; hx: number; hz: number; blink: number }

class KisaragiFx {
  name = 'ks_fx';
  private root = new THREE.Group();
  private flies!: THREE.InstancedMesh;
  private flakes: THREE.InstancedMesh[] = [];
  private flakeH: number[] = [];
  private F: Fly[] = [];
  private P: Flake[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private soundT = { azuki: 14, yanari: 20, wall: 6 };
  // the nurikabe breathes: a slow swell under the lime on both faces, cracks that crawl and open and close
  private walls = new Map<number, { g: THREE.Group; bellies: { m: THREE.Mesh; base: Float32Array }[]; cracks: THREE.Mesh[]; x: number; z: number }>();
  private wallScan = 0;
  private crackGeo?: THREE.BufferGeometry; private wallMat?: THREE.Material; private skinMat?: THREE.Material;
  private built = false;
  // koi under the pond's surface (src/world/kisaragiKoi.ts)
  private pond = new KoiPond(this.root);

  private build() {
    this.built = true;
    this.root.name = 'ks_fx';
    this.flies = new THREE.InstancedMesh(geo((mb) => { mb.sphere(0, 0, 0, 0.035, 5, 3, 'c_ks_fly', { emissive: 1 }); }), worldMaterial({ unlit: true }), NF);
    for (const [kind, size, v] of FLAKES) {
      const g = leafGeometry(ModelBuilder, kind, size, v, 1);
      const im = new THREE.InstancedMesh(g, worldMaterial({ doubleSide: true }), NP);
      im.castShadow = true;
      im.frustumCulled = false; this.flakes.push(im); this.flakeH.push((g.boundingBox!.max.y - g.boundingBox!.min.y) / 2); this.root.add(im);
    }
    this.flies.frustumCulled = false;
    this.root.add(this.flies);
    for (let i = 0; i < NF; i++) this.F.push({ x: 0, y: 0, z: 0, ph: rnd() * 6, hx: 0, hz: 0, blink: rnd() * 6 });
    for (let i = 0; i < NP; i++) this.P.push({ x: 0, y: -99, z: 0, vx: 0, vz: 0, sp: 0, ph: rnd() * 6, rest: 0, kind: 0, yaw: 0 });
  }

  update(dt: number) {
    const g = G as unknown as { local?: { x: number; z: number; zoneKey: string }; zone?: Zone; pr?: { scene: THREE.Scene; target: THREE.Vector3 }; time: number };
    const p = g.local, z = g.zone;
    if (!p || !z || !g.pr?.scene) return;
    const here = z.key === KS_ZONE && p.zoneKey === KS_ZONE;
    if (!here) { if (this.root.parent) this.root.parent.remove(this.root); return; }
    if (!this.built) this.build();
    if (!this.root.parent) g.pr.scene.add(this.root);
    dt = Math.min(0.05, dt);
    const cx = g.pr.target.x, cz = g.pr.target.z, t = g.time;
    const ph = ksPhase();
    const glow = ph === 'twilight' ? 0.55 : ph === 'dusk' ? 0.85 : 1;
    const hAt = (x: number, zz: number) => { const tx = Math.floor(x), ty = Math.floor(zz); return z.inb(tx, ty) ? z.height[z.idx(tx, ty)] * 0.1 : 0; };
    // ---- fireflies: they keep to the low wet ground south of the road, and the verges
    const R = 13;
    for (let i = 0; i < NF; i++) {
      const f = this.F[i];
      if (Math.hypot(f.hx - cx, f.hz - cz) > R + 2 || f.y === 0) {
        f.hx = cx + (rnd() - 0.5) * R * 2; f.hz = cz + (rnd() - 0.5) * R * 2;
        // more of them south of the stone wall (the paddies, the pond, the field)
        if (f.hz < 26 && rnd() < 0.6) f.hz = 26 + rnd() * 30;
        f.x = f.hx; f.z = f.hz; f.y = hAt(f.hx, f.hz) + 0.3 + rnd() * 1.4;
      }
      f.ph += dt * (0.6 + (i % 5) * 0.08);
      f.x = f.hx + Math.sin(f.ph * 0.7 + i) * 0.9; f.z = f.hz + Math.cos(f.ph * 0.5 + i * 2) * 0.9;
      const y = f.y + Math.sin(f.ph * 1.3) * 0.25;
      // the slow blink: a long glow, a long dark
      const b = Math.max(0, Math.sin(t * (0.7 + (i % 7) * 0.09) + f.blink));
      const sc = (0.25 + b * 0.9) * glow;
      this.m.compose(this.v.set(f.x, y, f.z), this.q.identity(), this.s.setScalar(sc));
      this.flies.setMatrixAt(i, this.m);
      if (i < 4 && b > 0.7 && ph !== 'twilight') (G as unknown as { pointLight?: (x: number, y: number, z: number, c: number, i: number, d: number) => void }).pointLight?.(f.x, y, f.z, 0xd8ff8a, 0.18 * b, 2.2);
    }
    this.flies.instanceMatrix.needsUpdate = true;
    // ---- petals and leaves: drifting down round the unit, resting a while, then gone
    const counts = this.flakes.map(() => 0);
    const mats = this.flakes;
    for (let i = 0; i < NP; i++) {
      const k = this.P[i];
      if (k.y < -50 || Math.hypot(k.x - cx, k.z - cz) > 15) {
        const r = rnd();
        k.kind = r < 0.5 ? Math.floor(rnd() * 3) : r < 0.85 ? 3 + Math.floor(rnd() * 3) : 6 + Math.floor(rnd() * 2);
        k.x = cx + (rnd() - 0.5) * 26; k.z = cz + (rnd() - 0.5) * 26; k.y = hAt(k.x, k.z) + 3 + rnd() * 4;
        k.vx = 0.25 + rnd() * 0.25; k.vz = 0.1 + (rnd() - 0.5) * 0.2; k.sp = (k.kind < 3 ? 0.3 : 0.45) + rnd() * 0.3; k.rest = 0; k.yaw = rnd() * 6.28;
      }
      const hh = this.flakeH[k.kind] ?? 0.005;
      const ground = hAt(k.x, k.z) + hh + 0.004;
      if (k.y > ground) {
        // a petal flutters and spins; a leaf rocks side to side, slips, and tumbles over now and then
        k.ph += dt * (k.kind < 3 ? 2.6 + (i % 3) : 1.6 + (i % 3) * 0.4);
        k.x += (k.vx + Math.sin(k.ph) * 0.4) * dt; k.z += (k.vz + Math.cos(k.ph * 0.8) * 0.3) * dt;
        k.y -= k.sp * dt * (0.8 + Math.sin(k.ph * 1.7) * 0.4);
        const rock = Math.sin(k.ph * 1.1) * (k.kind < 3 ? 1.3 : 0.75);
        this.e.set(rock + (k.kind >= 3 && Math.sin(k.ph * 0.23 + i) > 0.92 ? k.ph * 2 : 0), k.yaw + k.ph * 0.5, Math.cos(k.ph * 1.3) * 0.9);
      } else {
        // landed: lying on its back now and then, tipped as it settled
        k.y = ground; k.rest += dt;
        this.e.set((i % 5 === 0 ? Math.PI : 0) + Math.sin(i * 1.7) * 0.12, k.yaw + k.ph * 0.5, Math.cos(i * 2.3) * 0.12);
        if (k.rest > 12) k.y = -99;
      }
      const im = mats[k.kind], n = counts[k.kind]++;
      this.m.compose(this.v.set(k.x, k.y, k.z), this.q.setFromEuler(this.e), this.s.setScalar(1));
      im.setMatrixAt(n, this.m);
    }
    for (let j = 0; j < mats.length; j++) { mats[j].count = counts[j]; mats[j].instanceMatrix.needsUpdate = true; }
    // ---- the wall that breathes
    this.wallTick(dt, t, z, p);
    // ---- koi in the pond
    this.pond.update(dt, t, (z.meta.kisaragi as { pond?: { cx: number; cy: number; rx: number; ry: number } } | undefined)?.pond);
    // ---- the ones that are only heard
    this.sounds(dt, p, z, ph);
  }

  private wallTick(dt: number, t: number, z: Zone, p: { x: number; z: number }) {
    this.wallScan -= dt;
    if (this.wallScan <= 0) {
      this.wallScan = 0.4;
      const seen = new Set<number>();
      for (const o of z.objects.values()) {
        if (o.key !== 'jp_nurikabe_wall' || (o.state as { broken?: boolean }).broken) continue;
        seen.add(o.uid);
        if (this.walls.has(o.uid)) continue;
        if (!this.crackGeo) {
          // a jagged hairline running down from its root, tapering, with a short fork
          this.crackGeo = geo((mb) => {
            const pts: number[][] = [[0, 0]]; let x = 0, y = 0;
            for (let j = 0; j < 7; j++) { x += (Math.sin(j * 2.3) * 0.5 + (j % 2 ? 0.3 : -0.3)) * 0.07; y -= 0.11; pts.push([x, y]); }
            const seg = (a: number[], b: number[], w: number) => mb.quadRaw([[a[0] - w, a[1], 0], [b[0] - w * 0.8, b[1], 0], [b[0] + w * 0.8, b[1], 0], [a[0] + w, a[1], 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], 'q_void', 0x2e2418, 1, 0, 0, [0, 0, 1]);
            for (let j = 0; j < pts.length - 1; j++) seg(pts[j], pts[j + 1], 0.01 - j * 0.0011);
            seg(pts[3], [pts[3][0] + 0.1, pts[3][1] - 0.13], 0.005);
          });
          this.wallMat = worldMaterial({});
          this.skinMat = worldMaterial({ alphaTest: 0.5 });
        }
        // the swell: a patch of the wall's own upper lime sheet (same texture, same texels, src/content/furniture/
        // zm_kisaragi.ts jp_nurikabe_wall) laid on each face and pushed out from inside, so the plaster itself breathes
        const g = new THREE.Group(), bellies: { m: THREE.Mesh; base: Float32Array }[] = [], cracks: THREE.Mesh[] = [];
        g.position.set(o.x + 0.5, z.heightAt(o.x, o.y), o.y + 0.5); g.rotation.y = (o.rot % 2) * Math.PI / 2;
        const v = ((o.state as { v?: number }).v ?? 0), uo = (v * 0.37) % 1;
        for (const sz of [-1, 1]) {
          const fg = new THREE.Group(); fg.rotation.y = sz < 0 ? Math.PI : 0; g.add(fg);
          const sa = (v + (sz > 0 ? 0 : 1)) % 2 ? 'jp_dobei_skin_b' : 'jp_dobei_skin', sb = sa === 'jp_dobei_skin' ? 'jp_dobei_skin_b' : 'jp_dobei_skin';
          const bg = geo((mb) => {
            // the Blender wall's own patch of the upper face (tools/blender/yk_nurikabe.py), the same texels
            if (blBuild(mb, 'yk_nurikabe', 'swell')) return;
            const n = 12, x0 = BX - BW, x1 = BX + BW, ya = BY - BH, yb = BY + BH;
            const P = (i: number, j: number) => { const x = x0 + (x1 - x0) * i / n, y = ya + (yb - ya) * j / n; return [x, y, wallZ(y)]; };
            const UV = (q: number[]) => [uo + 0.5 + sz * q[0] + 0.5, (q[1] - W_YM) / (W_Y1 - W_YM)];
            for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; mb.quadRaw(q, q.map(UV), sb, 0xfaf8f0, 1, 0, 0, [0, 0.12, 1]); }
          });
          const m = new THREE.Mesh(bg, this.skinMat); fg.add(m);
          bellies.push({ m, base: Float32Array.from(bg.getAttribute('position').array as Float32Array) });
          for (let i = 0; i < 2; i++) { const c = new THREE.Mesh(this.crackGeo, this.wallMat); c.userData.i = i; fg.add(c); cracks.push(c); }
          void sa;
        }
        this.root.add(g);
        this.walls.set(o.uid, { g, bellies, cracks, x: o.x + 0.5, z: o.y + 0.5 });
      }
      for (const [u, w] of this.walls) if (!seen.has(u)) { this.root.remove(w.g); this.walls.delete(u); }
    }
    let near = 99, nx = 0, nz = 0;
    for (const w of this.walls.values()) {
      // one breath runs along the wall as a wave
      const br = Math.max(0, Math.sin(t * 1.25 - w.x * 0.7 - w.z * 0.7));
      // a slow swell of the lime itself, a few centimetres at the full breath; the light slides over it
      const A = 0.008 + br * 0.045;
      for (const b of w.bellies) {
        const pos = b.m.geometry.getAttribute('position') as THREE.BufferAttribute, nor = b.m.geometry.getAttribute('normal') as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) {
          const x = b.base[k * 3], y = b.base[k * 3 + 1], [f, fx, fy] = bump(x, y);
          pos.setZ(k, b.base[k * 3 + 2] + f * A);
          const nx = -fx * A, ny = 0.12 - fy * A, l = Math.hypot(nx, ny, 1); nor.setXYZ(k, nx / l, ny / l, 1 / l);
        }
        pos.needsUpdate = true; nor.needsUpdate = true;
      }
      // the cracks creep: they lengthen down the face, close up, wander a little and open again somewhere else,
      // riding the swell
      w.cracks.forEach((c) => {
        const i = c.userData.i as number, k = t * 0.22 + i * 2.1 + w.x * 1.7;
        const x = BX - 0.14 + i * 0.26 + Math.sin(k * 0.5) * 0.06, y = BY + 0.36 - i * 0.18;
        c.position.set(x, y, wallZ(y) + bump(x, y)[0] * A + 0.004);
        c.rotation.z = Math.sin(k * 0.6) * 0.14; c.scale.y = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(k)) + br * 0.08; c.scale.x = 0.8 + br * 0.5;
      });
      const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < near) { near = d; nx = w.x; nz = w.z; }
    }
    // and now and then the lime creaks as it fills
    this.soundT.wall -= dt;
    if (this.soundT.wall <= 0) { this.soundT.wall = 7 + rnd() * 8; if (near < 10) (G as unknown as { audio?: { at?: (k: string, x: number, z: number, v: number) => void } }).audio?.at?.('plaster_crack', nx, nz, 0.18); }
  }

  private sounds(dt: number, p: { x: number; z: number }, z: Zone, ph: string) {
    const A = (G as unknown as { audio?: { at?: (k: string, x: number, z: number, v: number) => void } }).audio;
    if (!A?.at) return;
    // the azukiarai: beans washed in a sieve, down at the stream, after the sun
    this.soundT.azuki -= dt;
    if (this.soundT.azuki <= 0) {
      this.soundT.azuki = 22 + rnd() * 30;
      if (ph !== 'twilight' && Math.abs(p.z - 29.5) < 16) {
        const x = p.x + (rnd() - 0.5) * 16, zz = 29.5;
        for (let k = 0; k < 6; k++) setTimeout(() => { A.at?.(k % 2 ? 'crinkle' : 'water_lap', x, zz, 0.35); }, k * 420);
      }
    }
    // the yanari: knocking inside a shut house
    this.soundT.yanari -= dt;
    if (this.soundT.yanari <= 0) {
      this.soundT.yanari = 26 + rnd() * 40;
      let best: { x: number; z: number } | null = null, bd = 18;
      for (const o of z.objects.values()) if (o.key === 'jp_machiya_shut') { const d = Math.hypot(o.x + 1.5 - p.x, o.y + 1.5 - p.z); if (d < bd) { bd = d; best = { x: o.x + 1.5, z: o.y + 1.5 }; } }
      if (best) { const b = best; const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) setTimeout(() => A.at?.(k === n - 1 ? 'wood_hit' : 'knock', b.x, b.z, 0.5), k * (260 + rnd() * 200)); }
    }
  }
}

if (typeof window !== 'undefined' && typeof (globalThis as { document?: { visibilityState?: string } }).document?.visibilityState === 'string') {
  let tries = 0;
  const iv = setInterval(() => {
    const g = G as unknown as { addSystem?: (s: unknown) => void; pr?: unknown };
    if (++tries > 3000) { clearInterval(iv); return; }
    if (!g?.addSystem || !g.pr) return;
    clearInterval(iv);
    try { g.addSystem(new KisaragiFx()); } catch (e) { console.warn('ks fx', e); }
  }, 400);
}
