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
import { worldMaterial } from '../gfx/materials';
import { rod } from '../content/furniture/b_common';
import { ksPhase, KS_ZONE } from '../game/kisaragi';
import type { Zone } from './zone';

addTextureModule(() => {
  const A = atlas();
  A.add('c_ks_petal', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, (x === 0 && y === 0) || (x === 3 && y === 3) ? 0xf8d8e4 : y === 0 ? 0xffeef4 : 0xf8c8d8)); });
  A.add('c_ks_maple', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y) % 3 === 0 ? 0xc82a14 : y === 3 ? 0xa81e10 : 0xe84a1e)); });
  A.add('c_ks_ginkgo', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, y === 3 ? 0xc89a18 : 0xf0c830)); });
  A.add('c_ks_fly', 2, 2, (pc) => { pc.fill(0xe8ff9a); pc.set(0, 0, 0xffffe0); });
  // koi skins, fitted round the body: x runs nose (0) to tail (8) down the near flank and back to the nose (16)
  // round the far one, y from the spine (0) to the belly (15); so a patch on the back is drawn on both flanks
  // near the top rows. Kohaku, showa, ogon, asagi, tancho.
  type Spot = [number, number, number, number, number];
  const skins: [number, Spot[], number][] = [
    [0xf8f4ec, [[0.2, 1, 1.8, 3.6, 0xe0401a], [0.5, 0, 2.2, 4.4, 0xd8361a], [0.82, 1, 1.4, 3, 0xe8481e]], 0xfff8f0],
    [0x24202a, [[0.15, 1, 1.6, 4, 0xd8381a], [0.45, 2, 1.8, 3.4, 0xf4f0e8], [0.7, 0, 1.6, 4, 0xe0441e], [0.9, 3, 1, 2.4, 0xf4f0e8]], 0x2a2628],
    [0xe8a828, [[0.5, 0, 8, 1.8, 0xffd860], [0.5, 12, 8, 3, 0xd8a040]], 0xf8c040],
    [0x7088a0, [[0.5, 11, 8, 4.6, 0xe8682a], [0.1, 9, 1.2, 3, 0xe8682a]], 0xb8c4cc],
    [0xf8f4ec, [], 0xfff8f0],
  ];
  const paintSkin = (pc: { set: (x: number, y: number, c: number) => void; blend: (x: number, y: number, c: number, a: number) => void }, base: number, spots: Spot[]) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pc.set(x, y, base);
    for (const [sAlong, y0, rx, ry, c] of spots) for (const cx of [sAlong * 8, 16 - sAlong * 8]) {
      for (let y = Math.max(0, Math.floor(y0 - ry)); y <= Math.min(15, y0 + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const w = ((x - cx) / rx) ** 2 + ((y - y0) / ry) ** 2 + Math.sin(x * 2.1 + y * 1.3) * 0.18;
        if (w <= 1) pc.set((x + 32) % 16, y, c);
      }
    }
    // the scale net, faint, and the belly paler
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if ((x + (y >> 1)) % 3 === 0 && y > 1 && y < 11) pc.blend(x, y, 0x000000, 0.07); if (y > 11) pc.blend(x, y, 0xfff4e8, 0.25); }
  };
  skins.forEach(([base, spots], i) => A.add('c_ks_koi' + i, 16, 16, (pc) => paintSkin(pc, base, spots)));
  A.add('c_ks_fin', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, x % 2 ? 0xf0e8dc : 0xe0d4c4)); for (let y = 0; y < 8; y++) pc.blend(0, y, 0xd84a20, 0.3); });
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
const KOI_HEAD = [0xfff8f0, 0x2a2628, 0xf8c040, 0xb8c4cc, 0xfff8f0];
const geo = (fn: (mb: ModelBuilder) => void) => { const mb = new ModelBuilder(); fn(mb); return mb.build(); };
const rnd = Math.random;
interface Flake { x: number; y: number; z: number; vx: number; vz: number; sp: number; ph: number; rest: number; kind: number }
interface Fly { x: number; y: number; z: number; ph: number; hx: number; hz: number; blink: number }

class KisaragiFx {
  name = 'ks_fx';
  private root = new THREE.Group();
  private flies!: THREE.InstancedMesh;
  private flakes: THREE.InstancedMesh[] = [];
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
  // koi under the pond's surface: a slow wander round the deep water, tail beating, now and then a rise
  private koi: { g: THREE.Group; tail: THREE.Mesh; x: number; z: number; a: number; tx: number; tz: number; sp: number; d: number; ph: number }[] = [];

  private build() {
    this.built = true;
    this.root.name = 'ks_fx';
    this.flies = new THREE.InstancedMesh(geo((mb) => { mb.sphere(0, 0, 0, 0.035, 5, 3, 'c_ks_fly', { emissive: 1 }); }), worldMaterial({ unlit: true }), NF);
    const leaf = (tex: string, w: number, d: number) => geo((mb) => { mb.flat(0, 0, 0, w, d, tex); });
    for (const [tex, w, d] of [['c_ks_petal', 0.06, 0.05], ['c_ks_maple', 0.11, 0.1], ['c_ks_ginkgo', 0.08, 0.07]] as const) {
      const im = new THREE.InstancedMesh(leaf(tex, w, d), worldMaterial({ doubleSide: true }), NP);
      im.frustumCulled = false; this.flakes.push(im); this.root.add(im);
    }
    this.flies.frustumCulled = false;
    this.root.add(this.flies);
    for (let i = 0; i < NF; i++) this.F.push({ x: 0, y: 0, z: 0, ph: rnd() * 6, hx: 0, hz: 0, blink: rnd() * 6 });
    for (let i = 0; i < NP; i++) this.P.push({ x: 0, y: -99, z: 0, vx: 0, vz: 0, sp: 0, ph: rnd() * 6, rest: 0, kind: 0 });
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
    const counts = [0, 0, 0];
    const mats = this.flakes;
    for (let i = 0; i < NP; i++) {
      const k = this.P[i];
      if (k.y < -50 || Math.hypot(k.x - cx, k.z - cz) > 15) {
        k.kind = rnd() < 0.5 ? 0 : rnd() < 0.75 ? 1 : 2;
        k.x = cx + (rnd() - 0.5) * 26; k.z = cz + (rnd() - 0.5) * 26; k.y = hAt(k.x, k.z) + 3 + rnd() * 4;
        k.vx = 0.25 + rnd() * 0.25; k.vz = 0.1 + (rnd() - 0.5) * 0.2; k.sp = 0.35 + rnd() * 0.3; k.rest = 0;
      }
      const ground = hAt(k.x, k.z) + 0.02;
      if (k.y > ground) {
        k.ph += dt * (2 + (i % 3));
        k.x += (k.vx + Math.sin(k.ph) * 0.4) * dt; k.z += (k.vz + Math.cos(k.ph * 0.8) * 0.3) * dt;
        k.y -= k.sp * dt * (0.8 + Math.sin(k.ph * 1.7) * 0.4);
        this.e.set(Math.sin(k.ph) * 1.2, k.ph * 0.6, Math.cos(k.ph * 1.3) * 1.1);
      } else {
        k.y = ground; k.rest += dt;
        this.e.set(0, k.ph, 0);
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
    this.koiTick(dt, t, z);
    // ---- the ones that are only heard
    this.sounds(dt, p, z, ph);
  }

  private koiTick(dt: number, t: number, z: Zone) {
    const P = (z.meta.kisaragi as { pond?: { cx: number; cy: number; rx: number; ry: number } } | undefined)?.pond;
    if (!P) return;
    const pick = (k: { tx: number; tz: number }) => { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.68; k.tx = P.cx + Math.cos(a) * P.rx * r; k.tz = P.cy + Math.sin(a) * P.ry * r; };
    if (!this.koi.length) {
      const bodyM = worldMaterial({}), finM = worldMaterial({ doubleSide: true });
      for (let i = 0; i < 9; i++) {
        const L = 0.46 + rnd() * 0.18, sk = i % 5;
        const body = geo((mb) => {
          // a deep-shouldered body tapering to the wrist (two fitted ellipsoids), a blunt head, the dorsal ridge,
          // pectoral and pelvic fins spread flat, the barbels
          const tx = 'c_ks_koi' + sk, F = { fit: true, bevel: false as const };
          mb.push(); mb.translate(L * 0.06, 0, 0); mb.scale(L * 0.36, 0.085, 0.12); mb.sphere(0, 0, 0, 1, 14, 8, tx, F); mb.pop();
          mb.push(); mb.translate(-L * 0.22, 0.004, 0); mb.scale(L * 0.27, 0.06, 0.07); mb.sphere(0, 0, 0, 1, 12, 7, tx, F); mb.pop();
          mb.push(); mb.translate(L * 0.36, -0.006, 0); mb.scale(L * 0.13, 0.065, 0.085); mb.sphere(0, 0, 0, 1, 10, 6, tx, { ...F, color: KOI_HEAD[sk] }); mb.pop();
          if (sk === 4) { mb.push(); mb.translate(L * 0.36, 0.05, 0); mb.scale(0.04, 0.02, 0.04); mb.sphere(0, 0, 0, 1, 8, 4, 'plastic_white', { color: 0xe0201a, bevel: false }); mb.pop(); }
          for (const sd of [-1, 1]) {
            mb.flat(L * 0.2, -0.03, sd * 0.13, 0.1, 0.07, 'c_ks_fin', { rot: sd * 0.6 });
            mb.flat(-L * 0.12, -0.04, sd * 0.07, 0.06, 0.04, 'c_ks_fin', { rot: sd * 0.4 });
            rod(mb, L * 0.48, -0.02, sd * 0.02, L * 0.52, -0.03, sd * 0.045, 0.003, 3, 'plastic_white', { color: 0xe8d8c0 });
          }
          mb.box(-L * 0.04, 0.06, 0, L * 0.34, 0.03, 0.006, 'c_ks_fin', { color: 0xe8dccc, bevel: false });
        });
        const tail = new THREE.Mesh(geo((mb) => {
          // the forked tail fan: two lobes off a narrow wrist, flat in the water
          mb.quadRaw([[0, 0.005, -0.025], [0, 0.005, 0.025], [-0.17, 0.005, 0.09], [-0.2, 0.005, 0]], [[0, 0], [0, 1], [1, 1], [1, 0.5]], 'c_ks_fin', 0xffffff, 1, 0, 0);
          mb.quadRaw([[0, 0.005, -0.025], [-0.2, 0.005, 0], [-0.17, 0.005, -0.09], [0, 0.005, 0.025]], [[0, 0], [1, 0.5], [1, 0], [0, 1]], 'c_ks_fin', 0xffffff, 1, 0, 0);
        }), finM);
        tail.position.x = -L * 0.46;
        const g = new THREE.Group(); g.add(new THREE.Mesh(body, bodyM)); g.add(tail);
        const k = { g, tail, x: 0, z: 0, a: rnd() * 6.28, tx: 0, tz: 0, sp: 0.22 + rnd() * 0.2, d: 0.16 + rnd() * 0.14, ph: rnd() * 6 };
        pick(k); k.x = k.tx; k.z = k.tz; pick(k);
        this.koi.push(k); this.root.add(g);
      }
    }
    for (const k of this.koi) {
      const dx = k.tx - k.x, dz = k.tz - k.z, dist = Math.hypot(dx, dz);
      if (dist < 0.6) pick(k);
      // turn toward the next spot at a lazy rate, slower through the turn; the tail beats harder when turning
      let da = Math.atan2(dz, dx) - k.a; da = Math.atan2(Math.sin(da), Math.cos(da));
      const turn = Math.max(-1, Math.min(1, da)) * 0.9 * dt;
      k.a += turn;
      const sp = k.sp * (0.55 + 0.45 * Math.cos(da)) * (0.8 + 0.2 * Math.sin(t * 0.4 + k.ph));
      k.x += Math.cos(k.a) * sp * dt; k.z += Math.sin(k.a) * sp * dt;
      k.ph += dt * (3.5 + sp * 10 + Math.abs(turn) * 60);
      const wag = Math.sin(k.ph);
      const rise = Math.max(0, Math.sin(t * 0.13 + k.ph * 0.02 + k.sp * 40)) ** 6 * 0.1;
      k.g.position.set(k.x, -0.06 - k.d + rise, k.z);
      k.g.rotation.set(0, -k.a + wag * 0.08, 0);
      k.tail.rotation.y = wag * 0.55;
    }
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
