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
import { ksPhase, KS_ZONE } from '../game/kisaragi';
import type { Zone } from './zone';

addTextureModule(() => {
  const A = atlas();
  A.add('c_ks_petal', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, (x === 0 && y === 0) || (x === 3 && y === 3) ? 0xf8d8e4 : y === 0 ? 0xffeef4 : 0xf8c8d8)); });
  A.add('c_ks_maple', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y) % 3 === 0 ? 0xc82a14 : y === 3 ? 0xa81e10 : 0xe84a1e)); });
  A.add('c_ks_ginkgo', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, y === 3 ? 0xc89a18 : 0xf0c830)); });
  A.add('c_ks_fly', 2, 2, (pc) => { pc.fill(0xe8ff9a); pc.set(0, 0, 0xffffe0); });
});

const NF = 70, NP = 110;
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
  private walls = new Map<number, { g: THREE.Group; bellies: THREE.Mesh[]; cracks: THREE.Mesh[]; x: number; z: number }>();
  private wallScan = 0;
  private bellyGeo?: THREE.BufferGeometry; private crackGeo?: THREE.BufferGeometry; private wallMat?: THREE.Material;
  private built = false;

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
        if (!this.bellyGeo) {
          this.bellyGeo = geo((mb) => { mb.sphere(0, 0, 0, 1, 12, 8, 'jp_shikkui', { color: 0xf2eadc }); });
          this.crackGeo = geo((mb) => { mb.box(0, -0.5, 0, 0.014, 1, 0.01, 'q_void', { color: 0x2a2018, bevel: false }); });
          this.wallMat = worldMaterial({});
        }
        const g = new THREE.Group(), bellies: THREE.Mesh[] = [], cracks: THREE.Mesh[] = [];
        g.position.set(o.x + 0.5, z.heightAt(o.x, o.y), o.y + 0.5); g.rotation.y = (o.rot % 2) * Math.PI / 2;
        for (const sz of [-1, 1]) {
          const b = new THREE.Mesh(this.bellyGeo, this.wallMat); b.position.set(0, 1.25, sz * 0.205); b.scale.set(0.36, 0.5, 0.02); g.add(b); bellies.push(b);
          for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(this.crackGeo, this.wallMat); c.position.set(-0.3 + i * 0.3, 1.8 - i * 0.3, sz * 0.236); c.userData.sz = sz; g.add(c); cracks.push(c); }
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
      w.bellies.forEach((b, i) => { b.scale.z = 0.015 + br * 0.075 + i * 0.004; b.position.y = 1.2 + br * 0.04; });
      w.cracks.forEach((c, i) => { const k = t * 0.35 + i * 2.1 + w.x; c.position.y = 1.85 - (i % 3) * 0.3 + Math.sin(k) * 0.12; c.position.x = -0.32 + (i % 3) * 0.3 + Math.sin(k * 0.7) * 0.06; c.rotation.z = Math.sin(k * 0.6) * 0.5; c.scale.y = 0.25 + 0.25 * (0.5 + 0.5 * Math.sin(k * 1.3)) + br * 0.1; });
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
