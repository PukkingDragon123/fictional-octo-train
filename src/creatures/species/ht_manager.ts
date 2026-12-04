import * as THREE from 'three';
import { def, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { worldMaterial } from '../../gfx/materials';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { ph } from '../../gfx/pixel';
import { HumanRig, type Appearance, type Outfit, type Pose as HPose, type JointName } from '../../entities/humanRig';
import type { SpecOverrides } from '../../entities/gg/spec';
import type { Creature } from '../creature';
import { CS, stop, faceTo, creatureMenu } from '../behaviors_a';
import { net, netOf, playAt } from '../behaviors_b';
import { clamp01 } from '../kit/humanoids';

// =====================================================================================
// THE MANAGER — the Halcyon's manager, and the Halcyon. A grandmother gone to fat far
// past what a body should carry: a dusty rose cardigan buttoned over a belly that hangs
// to her knees, a plum skirt, pearls, a grey bun, round gold spectacles, and pimpled,
// sallow skin with boils coming up through it. She has the two eyes behind the glasses
// and three more that have come up through her face since (one in the forehead, one
// in the cheek, one at the temple), and a third arm that has grown out of her bosom.
// She does not walk. She comes up out of the hotel: out of the carpet, out of the
// wallpaper, out of a bed or the reception desk, wherever she likes, and goes back
// into it. She checks a unit in (a room, a key, the house rules on her enamel card),
// and she keeps the rules (src/game/hotelHouse.ts). Break one and she comes up to warn
// you. Break another and her jaw comes down to her chest and she eats you.
//   one body: HumanRig (the same body, face and paint as every unit) with the Halcyon's
//   overrides (fat, pimples), three 3D eyes on the head bone, a third arm made from a
//   second rig's own arm segments, a jaw that unhinges, pearls and the house keys.
//   Emerging, her materials clip at the surface she comes through (a plane per rig).
// API (src/game/hotelHouse.ts):
//   manifest(zk, x, z, facing, via, o) -> Creature   via 'floor' | 'wall' | 'furn' (o.wd: the wall behind, o.h: the top she grows from)
//   setMode(c, md, dur?) / sink(c, dur?) / managerIn(zk)
// POSTER / VIDEO: buildManager() -> MgrRig, poseManager(rig, t, dt, md, k)
// =====================================================================================

addTextureModule(() => {
  const A = atlas();
  // her skin where it shows on the extra parts: sallow, mottled, pimples with inflamed rims and yellow heads
  A.add('mg_skin', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const n = ph(x, y, 8101), m = ph(x >> 2, y >> 2, 8102);
      pc.set(x, y, n < 0.1 ? 0xb89a6c : m < 0.3 ? 0xc8ae80 : n < 0.7 ? 0xd4bc8e : 0xe0caa0);
    }
    for (let i = 0; i < 14; i++) {
      const cx = Math.floor(ph(i, 1, 8103) * 32), cy = Math.floor(ph(i, 2, 8103) * 32), big = ph(i, 3, 8103) < 0.4;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.hypot(dx, dy); if (d < (big ? 2.4 : 1.6)) pc.blend(cx + dx, cy + dy, 0xc45c54, 0.6); }
      pc.set(cx, cy, big ? 0xf6e496 : 0xb03a3a); if (big) pc.set(cx - 1, cy - 1, 0xfff6c8);
    }
  });
  // an eyeball (sphere-fitted: the iris faces +z at u 0.25): wet white, red threads, a yellow-green iris, a wide black pupil
  A.add('mg_eye', 64, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
      const dx = Math.min(Math.abs(x + 0.5 - 16), 64 - Math.abs(x + 0.5 - 16)), dy = y + 0.5 - 16, d = Math.hypot(dx, dy);
      const edge = clamp01((d - 8) / 14);
      let c = edge > 0.75 ? 0xd89a90 : edge > 0.45 ? 0xecd8c8 : 0xf6f0e2;
      if (d < 6.2) c = d > 5.2 ? 0x3a4418 : d > 3.6 ? (ph(x, y, 8111) < 0.4 ? 0x9aa63a : 0xc0b84a) : d > 2.6 ? 0x6a7422 : 0x0a0806;
      pc.set(x, y, c);
    }
    // the threads: short red walks in from the back toward the iris
    for (let i = 0; i < 16; i++) {
      let x = 16 + 32 + (ph(i, 4, 8112) - 0.5) * 30, y = ph(i, 5, 8112) * 32;
      for (let s = 0; s < 18; s++) {
        const tx = 16 - x, ty = 16 - y, l = Math.hypot(tx, ty) || 1;
        x += tx / l + (ph(i, s, 8113) - 0.5) * 1.6; y += ty / l + (ph(s, i, 8114) - 0.5) * 1.6;
        const px = ((Math.round(x) % 64) + 64) % 64, py = Math.round(y);
        if (Math.hypot(Math.min(Math.abs(px - 16), 64 - Math.abs(px - 16)), py - 16) < 7) break;
        pc.blend(px, py, 0xb81e22, 0.75);
      }
    }
    pc.set(14, 14, 0xffffff); pc.set(15, 14, 0xffffff); pc.set(14, 13, 0xffffff);
  });
  // the inside of her mouth: wet gums with gloss, a throat that goes black
  A.add('mg_gum', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = ph(x, y, 8121); pc.set(x, y, n < 0.08 ? 0xf0a0a0 : n < 0.5 ? 0xa02838 : 0x80182a); } });
  A.add('mg_throat', 16, 16, (pc) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); pc.set(x, y, d < 4 ? 0x0a0204 : d < 6 ? 0x2a060c : 0x5a1018); } });
  A.add('mg_tooth', 8, 8, (pc) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) pc.set(x, y, y > 5 ? 0x7a5a2a : ph(x, y, 8131) < 0.2 ? 0xb8a060 : x < 2 ? 0xe8dcb0 : 0xd6c890); });
  // where she comes through: a wound in the carpet / the plaster, raw folds round a black hole
  A.add('mg_hole', 32, 32, (pc) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x + 0.5 - 16, dy = y + 0.5 - 16, d = Math.hypot(dx, dy) / 16, a = Math.atan2(dy, dx);
      const fold = Math.sin(a * 9 + d * 7) * 0.5 + 0.5, n = ph(x, y, 8141);
      let c: number;
      if (d < 0.34 + fold * 0.05) c = 0x080203;
      else if (d < 0.5) c = fold > 0.6 ? 0x6a1420 : 0x3a0a10;
      else if (d < 0.78) c = n < 0.08 ? 0xf2b0a8 : fold > 0.55 ? 0xc85a62 : 0x9a2e3a;
      else c = n < 0.3 ? 0x5a2a20 : 0x7a3a2a;
      pc.set(x, y, c);
    }
  });
});

// ------------------------------------------------------------------ who she is
const APP: Appearance = { skin: 0xd6be8c, hair: 0xc8c4bc, hairStyle: 'bob', face: 5, build: 'heavy' as Appearance['build'], height: 1.02, bodyShape: 1, eyeColor: 0x8a8a42, facialHair: 'none', freckles: 0.35, scars: 2, age: 1 };
const GGO: SpecOverrides = { fat: 1, pimples: 0.9, hairStyle: 'bun', bust: 1.7, lipstick: 0x9a1e34, blush: 0.55, glasses: { kind: 'round', col: [196, 158, 70], thick: 1 } };
const OUTFIT: Outfit = {
  torso: { tex: 'c_sweater', color: 0xc47a8a, sleeve: 'long' }, legs: { tex: 'c_skirt', color: 0x5a2448 }, legsKind: 'skirt',
  feet: { tex: 'c_shoes_dress', color: 0x7a4a5a }, cond: { dirt: 1, pale: 0, expr: '', blood: { head: 1, hand_r: 1 } },
};
const S = APP.height;

// ------------------------------------------------------------------ the parts
const GEO = new Map<string, THREE.BufferGeometry>();
function geo(k: string, f: (mb: ModelBuilder) => void): THREE.BufferGeometry { let g = GEO.get(k); if (!g) { const mb = new ModelBuilder(); f(mb); g = mb.build(); GEO.set(k, g); } return g; }
/** a disc lying in local xz (the aperture), uv-fitted to its texture */
function disc(mb: ModelBuilder, r: number, tex: string, n = 18) {
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const p0 = [Math.cos(a0) * r, 0, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, 0, Math.sin(a1) * r];
    mb.triRaw([[0, 0, 0], p1, p0], [[0.5, 0.5], [0.5 + Math.cos(a1) * 0.5, 0.5 + Math.sin(a1) * 0.5], [0.5 + Math.cos(a0) * 0.5, 0.5 + Math.sin(a0) * 0.5]], tex);
  }
}
const lidGeo = (r: number) => geo('lid' + r, (mb) => {
  mb.sphere(0, 0, -r * 0.35, r * 1.32, 10, 7, 'mg_skin', { sy: 0.88 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.4; mb.sphere(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.1, -r * 0.1, r * 0.22, 5, 3, 'mg_skin', { color: 0xf0b0a0 }); }
});
const ballGeo = (r: number) => geo('ball' + r, (mb) => { mb.sphere(0, 0, 0, r, 14, 9, 'mg_eye', { fit: true, bevel: false } as never); });
const jawGeo = () => geo('jaw', (mb) => {
  // the lower jaw (hinged at the origin, hanging forward-down): chin skin outside, gum and teeth on top, the tongue
  mb.box(0, -0.045, 0.045, 0.1, 0.03, 0.09, 'mg_skin');
  mb.box(0, -0.028, 0.045, 0.088, 0.012, 0.08, 'mg_gum');
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.3; mb.box(Math.sin(a) * 0.04, -0.012 + (i % 2) * 0.004, 0.045 + Math.cos(a) * 0.036, 0.011, 0.022 + (i % 3) * 0.006, 0.01, 'mg_tooth'); }
  mb.box(0, -0.022, 0.05, 0.05, 0.012, 0.07, 'mg_gum', { color: 0xf09098 });
});
const mouthGeo = () => geo('mouth', (mb) => {
  // the upper teeth and the throat behind them (on the head bone, behind the lips; shown when the jaw comes down)
  mb.sphere(0, -0.02, -0.01, 0.05, 10, 7, 'mg_throat', { sy: 1.3 });
  for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * 2.4; mb.box(Math.sin(a) * 0.046, -0.012 - (i % 2) * 0.004, Math.cos(a) * 0.03, 0.012, 0.024 + (i % 3) * 0.008, 0.01, 'mg_tooth'); }
  mb.box(0, 0.002, 0.012, 0.1, 0.014, 0.05, 'mg_gum');
});
const pearlsGeo = () => geo('pearls', (mb) => {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, f = Math.max(0, Math.sin(a));
    mb.sphere(Math.cos(a) * 0.095 * S, -0.03 * f * f, Math.sin(a) * 0.085 * S + 0.01, 0.011, 6, 4, 'white', { color: i % 5 === 0 ? 0xe8dcc8 : 0xf8f2e6 });
  }
});
const keysGeo = () => geo('keys', (mb) => {
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mb.box(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, 0.022, 0.008, 0.008, 'ht_brass', {}); }
  for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 0.016; mb.box(x, -0.075 - (k % 2) * 0.012, 0.004, 0.008, 0.07, 0.004, 'ht_brass'); mb.box(x, -0.04, 0.004, 0.018, 0.016, 0.006, 'ht_brass'); }
});
const cardGeo = () => geo('card', (mb) => {
  // (a box's y is its bottom: the card is centred on the origin, the frame round it)
  mb.box(0, -0.1125, 0, 0.17, 0.225, 0.008, { south: 'ht_rules_card', all: 'white' }, { fit: { south: true }, bevel: false } as never);
  mb.box(0, 0.1125, 0.002, 0.198, 0.014, 0.014, 'ht_brass'); mb.box(0, -0.1265, 0.002, 0.198, 0.014, 0.014, 'ht_brass');
  mb.box(-0.092, -0.1125, 0.002, 0.014, 0.225, 0.014, 'ht_brass'); mb.box(0.092, -0.1125, 0.002, 0.014, 0.225, 0.014, 'ht_brass');
});
const bigKeyGeo = () => geo('bigkey', (mb) => {
  mb.box(0, -0.06, 0, 0.012, 0.12, 0.012, 'ht_brass');
  mb.cylinderZ(0, 0.01, 0, 0.026, 0.012, 10, 'ht_brass', { caps: true });
  mb.box(0.012, -0.11, 0, 0.016, 0.01, 0.01, 'ht_brass'); mb.box(0.012, -0.095, 0, 0.012, 0.008, 0.01, 'ht_brass');
  mb.box(0, 0.07, 0, 0.06, 0.09, 0.01, 'ht_brass', { color: 0xffe0a0 });
  mb.box(0, 0.125, 0, 0.012, 0.05, 0.01, 'plastic_red');
});
const holeGeo = () => geo('hole', (mb) => { disc(mb, 0.85, 'mg_hole', 22); });

export type Via = 'floor' | 'wall' | 'furn';
export type MgrMode = 'gone' | 'rise' | 'sink' | 'stand' | 'talk' | 'give' | 'warn' | 'glide' | 'eat';
interface Eye { g: THREE.Group; ball: THREE.Mesh; r: number; blinkT: number; blink: number; seed: number }
export interface MgrRig extends Rig {
  hr: HumanRig; donor: HumanRig;
  ext: THREE.Group;
  arm3: { sh: THREE.Group; el: THREE.Group; wr: THREE.Group };
  eyes3: Eye[]; jaw: THREE.Mesh; mouth: THREE.Mesh; card: THREE.Mesh; bigKey: THREE.Mesh; hole: THREE.Mesh;
  plane: THREE.Plane; mats: THREE.Material[];
  m: Record<string, any>;
}

/** a copy of the shared world material that can be clipped on its own */
function clipMat(base: THREE.Material, plane: THREE.Plane): THREE.Material {
  const m = base.clone() as THREE.MeshLambertMaterial;
  const b = base as unknown as { onBeforeCompile: THREE.Material['onBeforeCompile']; customProgramCacheKey: () => string };
  m.onBeforeCompile = b.onBeforeCompile;
  m.customProgramCacheKey = () => b.customProgramCacheKey.call(base) + '|clip';
  m.clippingPlanes = [plane]; m.clipShadows = true;
  return m;
}
/** the front of a head-local mesh at (x, y): the furthest-forward vertex near there */
function frontAt(g: THREE.BufferGeometry, x: number, y: number, rad = 0.02): number {
  const P = g.getAttribute('position');
  let best = -1;
  for (let i = 0; i < P.count; i++) { const vx = P.getX(i), vy = P.getY(i); if (Math.abs(vx - x) < rad && Math.abs(vy - y) < rad) best = Math.max(best, P.getZ(i)); }
  return best > -1 ? best : 0.09;
}

const POOL: MgrRig[] = [];
function newRig(): MgrRig {
  try { G.pr.renderer.localClippingEnabled = true; } catch { /* no renderer (stand-alone) */ }
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1000);
  const hr = new HumanRig(APP, worldMaterial({}));
  hr.ggOverrides = { ...GGO };
  hr.setOutfit(OUTFIT);
  hr.setExpression('smile');
  (hr.skin as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group();
  const donor = new HumanRig(APP, worldMaterial({}));
  donor.ggOverrides = { ...GGO };
  // the third arm is bare: sallow, pimpled flesh pushed out between the buttons of the cardigan
  donor.setOutfit({ ...OUTFIT, torso: { tex: 'c_bare', color: APP.skin }, cond: { ...OUTFIT.cond, blood: { hand_r: 2, farm_r: 1 } } });
  const root = new THREE.Group(), body = new THREE.Group(), ext = new THREE.Group();
  root.add(body); body.add(ext); ext.add(hr.root);
  // she is far wider than the rig's heaviest build: the whole body spread out sideways and front to back
  hr.root.scale.set(1.24, 1.05, 1.26);
  const base = worldMaterial({});
  const mat = clipMat(base, plane);
  const mats: THREE.Material[] = [hr.material, donor.material, mat];
  for (const m of [hr.material, donor.material]) { m.clippingPlanes = [plane]; m.clipShadows = true; }
  const mesh = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, mat); o.castShadow = true; (o as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group(); return o; };
  // ---- the head: where the face is (the nose is the furthest-forward point)
  const head = hr.segmentMesh('head').geometry;
  const P = head.getAttribute('position');
  let ny = 0, nz = -1;
  for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.012 && P.getZ(i) > nz) { nz = P.getZ(i); ny = P.getY(i); }
  // three more eyes: the forehead (the big one), her left cheek under the eye, her right temple
  const eyes3: Eye[] = [];
  for (const [ex, ey, r, yaw, seed] of [[0.002, ny + 0.054 * S, 0.03, 0, 1], [0.046 * S, ny - 0.012 * S, 0.02, 0.4, 2], [-0.056 * S, ny + 0.026 * S, 0.021, -0.7, 3]] as const) {
    const g = new THREE.Group();
    const fz = frontAt(head, ex, ey);
    g.position.set(ex, ey, fz - r * 0.15);
    g.rotation.y = yaw;
    g.add(mesh(lidGeo(r)));
    const ball = mesh(ballGeo(r)); ball.position.z = r * 0.32; g.add(ball);
    hr.j.head.add(g);
    eyes3.push({ g, ball, r, blinkT: 1 + seed, blink: 0, seed });
  }
  // the jaw that unhinges (hinged under the cheekbones), and the teeth and throat it shows
  const jaw = mesh(jawGeo()); jaw.position.set(0, ny - 0.03 * S, nz - 0.07); jaw.visible = false; hr.j.head.add(jaw);
  const mouth = mesh(mouthGeo()); mouth.position.set(0, ny - 0.03 * S, nz - 0.03); mouth.visible = false; hr.j.head.add(mouth);
  // pearls round the neck, the house keys on the hip
  const pearls = mesh(pearlsGeo()); pearls.position.set(0, 0.215 * S, 0.012); hr.j.chest.add(pearls);
  const keys = mesh(keysGeo()); keys.position.set(-0.27 * S, -0.04, 0.04); keys.rotation.y = -1.2; hr.j.hips.add(keys);
  // the third arm: the donor rig's own right arm, segment by segment, grown out of her bosom
  const off = (donor as unknown as { dims: { off: Record<string, [number, number, number]> } }).dims.off;
  const chest = hr.segmentMesh('chest').geometry;
  // out of the cleavage: the bosom's furthest point gives the height, the breastbone between gives the depth
  const CP = chest.getAttribute('position');
  let by = 0.1, bz = -1, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < CP.count; i++) { y0 = Math.min(y0, CP.getY(i)); y1 = Math.max(y1, CP.getY(i)); }
  for (let i = 0; i < CP.count; i++) if (CP.getY(i) > y0 + (y1 - y0) * 0.5 && CP.getZ(i) > bz) { bz = CP.getZ(i); by = CP.getY(i); }
  const cy = by - 0.02;
  const cz = Math.max(frontAt(chest, 0, cy, 0.03), bz - 0.06);
  const sh = new THREE.Group(), el = new THREE.Group(), wr = new THREE.Group();
  sh.position.set(0.01, cy, cz - 0.05); hr.j.chest.add(sh);
  el.position.set(...off.farmR); sh.add(el);
  wr.position.set(...off.handR); el.add(wr);
  sh.add(donor.segmentMesh('uarmR')); el.add(donor.segmentMesh('farmR')); wr.add(donor.segmentMesh('handR'));
  const fold = mesh(geo('fold', (mb) => { mb.sphere(0, 0, 0, 0.085, 10, 7, 'mg_skin', { sy: 0.75 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; mb.sphere(Math.cos(a) * 0.07, Math.sin(a) * 0.05, 0.03, 0.02, 5, 3, 'mg_skin', { color: 0xf0a898 }); } }));
  fold.position.set(0.01, cy, cz - 0.02); hr.j.chest.add(fold);
  const card = mesh(cardGeo()); card.position.set(0, -0.12, 0.05); card.rotation.set(-Math.PI / 2, 0, 0); card.visible = false; wr.add(card);
  const bigKey = mesh(bigKeyGeo()); bigKey.position.set(0, -0.1, 0.04); bigKey.rotation.set(Math.PI, 0, 0); bigKey.visible = false; wr.add(bigKey);
  // the hole she comes through (on the root, laid on the floor or stood on the wall)
  const hole = new THREE.Mesh(holeGeo(), base); hole.visible = false; hole.renderOrder = 2; root.add(hole);
  const R: MgrRig = { root, body, parts: { ...hr.j }, headY: 1.75, hr, donor, ext, arm3: { sh, el, wr }, eyes3, jaw, mouth, card, bigKey, hole, plane, mats, m: {} };
  return R;
}
function buildPooled(): Rig {
  for (const r of POOL) if (!r.root.parent) { r.root.userData = {}; r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.body.visible = true; r.m = {}; return r; }
  const r = newRig(); POOL.push(r); return r;
}
export function buildManager(): MgrRig { return newRig(); }

// ------------------------------------------------------------------ poses
const set = (p: HPose, j: JointName, x: number, y = 0, z = 0) => { p[j] = [x, y, z]; };
const sm = (ud: Record<string, number>, k: string, to: number, rate: number, dt: number) => (ud[k] = (ud[k] ?? to) + (to - (ud[k] ?? to)) * Math.min(1, dt * rate));
const ss = (a: number, b: number, x: number) => { const q = clamp01((x - a) / (b - a)); return q * q * (3 - 2 * q); };
export interface MgrDrive { t: number; dt: number; md: MgrMode; /** the mode's own clock (s since it began) */ mt: number; /** rise / sink progress 0..1 */ k: number; via: Via; wd: number; h: number; look?: THREE.Vector3 | null }

export function poseManager(R: MgrRig, d: MgrDrive) {
  const ud = R.m as Record<string, number>, t = d.t, dt = Math.min(0.05, Math.max(0, d.dt));
  const is = (m: MgrMode) => (d.md === m ? 1 : 0);
  const tk = sm(ud, 'tk', is('talk') + is('warn'), 4, dt), gv = sm(ud, 'gv', is('give'), 4, dt), wn = sm(ud, 'wn', is('warn'), 5, dt);
  const em = d.md === 'rise' || d.md === 'sink' ? 1 - d.k : 0;
  // the eat: lunge (0..0.5), hold and lift (0.5..1.4), the bites (1.4..3.3), the swallow (3.3..)
  const eat = is('eat'), et = d.mt;
  const lunge = eat * ss(0, 0.45, et), lift = eat * ss(0.5, 1.3, et), bite = eat * ss(1.2, 1.6, et) * (1 - ss(3.2, 3.7, et)), gulp = eat * ss(3.3, 3.9, et);
  const chomp = bite * (0.5 + 0.5 * Math.sin(et * 9.5));
  const br = Math.sin(t * 1.3) * 0.5 + 0.5;
  const P: HPose = {};
  // a heavy stance: feet apart under the belly, the weight swaying slowly from one leg to the other
  const sway = Math.sin(t * 0.55) * 0.05 * (1 - eat);
  P.rootX = sway * 0.4;
  P.rootY = -0.02 - lunge * 0.12 + lift * 0.1;
  P.bodyPitch = -0.04 + lunge * 0.32 + bite * 0.18 - gulp * 0.25 + em * 0.35 + wn * 0.12;
  P.bodyRoll = sway * 0.6;
  set(P, 'hips', 0, Math.sin(t * 0.55) * 0.06 * (1 - eat), 0);
  set(P, 'spine', 0.04 + br * 0.02 + bite * 0.12, 0, 0);
  set(P, 'chest', -0.06 + br * 0.03 - gulp * 0.2, Math.sin(t * 0.4) * 0.05, 0);
  // the head: tipped to one side and watching; it bobs on the talk; in the eat it drives down onto the unit
  set(P, 'neck', 0.12 + em * 0.4 + bite * 0.25 + wn * 0.1 - gulp * 0.4, Math.sin(t * 0.3) * 0.15 * (1 - eat), 0.22 * (1 - eat) + Math.sin(t * 0.21) * 0.06);
  set(P, 'head', -0.05 + tk * Math.sin(t * 7) * 0.06 + chomp * 0.35 - em * 0.2 - gulp * 0.2, 0, 0.12 * (1 - eat));
  // the arms: fat arms held out from the body; clasped in front while she watches; one gesturing on the talk;
  // reaching out of whatever she is coming through; all three round the unit in the eat
  const wave = tk * (0.5 + 0.5 * Math.sin(t * 2.3));
  set(P, 'uarmL', -0.25 - em * 1.5 - lunge * 1.2 - lift * 0.4, 0, 0.42 + em * 0.3 - lunge * 0.1);
  set(P, 'farmL', -0.9 - em * 0.4 - wave * 0.2 + lunge * 0.4 - lift * 0.5, 0, 0);
  set(P, 'uarmR', -0.25 - em * 1.5 - lunge * 1.2 - lift * 0.4 - gv * 0.9 - wave * 0.6, 0, -0.42 - em * 0.3 + lunge * 0.1 + wave * 0.2);
  set(P, 'farmR', -0.9 - em * 0.4 + lunge * 0.4 - lift * 0.5 + gv * 0.6 - wave * 0.6, 0, 0);
  set(P, 'handL', 0.1, 0, 0); set(P, 'handR', 0.1 - gv * 0.6, 0, 0);
  // the legs: planted wide (the skirt hides most of it)
  set(P, 'thighL', -0.04 - lunge * 0.3, 0, 0.12); set(P, 'thighR', -0.04 - lunge * 0.1, 0, -0.12);
  set(P, 'shinL', 0.06 + lunge * 0.35, 0, 0); set(P, 'shinR', 0.06 + lunge * 0.15, 0, 0);
  P.gripL = 0.45 + lunge * 0.5 - em * 0.4; P.gripR = 0.45 + lunge * 0.5 - gv * 0.4 - em * 0.4;
  P.blink = 0;
  R.hr.applyPose(P);
  R.hr.faceTick(dt);
  // ---- the third arm
  const A = R.arm3, fid = 1 - eat;
  const shX = -0.55 + Math.sin(t * 0.9 + 1) * 0.18 * fid - tk * 0.6 - gv * 0.6 - lunge * 1.05 - lift * 0.2 - em * 0.8;
  A.sh.rotation.set(shX, Math.sin(t * 0.6) * 0.3 * fid * (1 - tk), -0.35 + Math.sin(t * 1.1) * 0.1 * fid + lunge * 0.3 + tk * 0.95 + gv * 0.3);
  A.el.rotation.set(-0.8 + Math.sin(t * 1.4) * 0.35 * fid * (1 - tk) - tk * 0.8 - gv * 0.35 + lunge * 0.5 - lift * 0.6, 0, 0);
  A.wr.rotation.set(-0.2 + Math.sin(t * 2.1) * 0.2 * fid + tk * 0.4, 0, 0);
  R.card.visible = tk > 0.5 && !eat;
  R.bigKey.visible = gv > 0.5 && !eat;
  // ---- the jaw: it comes down to the chest to take the unit, chomps, closes on the swallow
  const open = Math.max(lunge * 0.8, lift) * (1 - gulp) * (0.65 + 0.35 * (1 - chomp)) + wn * 0.35 * (0.6 + 0.4 * Math.sin(t * 5));
  const o = sm(ud, 'jo', open, 10, dt);
  R.jaw.visible = R.mouth.visible = o > 0.04;
  R.jaw.rotation.x = o * 1.15;
  R.jaw.scale.set(1 + o * 0.35, 1 + o * 1.2, 1 + o * 0.6);
  R.mouth.scale.setScalar(0.4 + o * 0.9);
  // ---- the three eyes: each looks on its own at whatever she watches, and blinks on its own clock
  for (const e of R.eyes3) {
    e.blinkT -= dt;
    if (e.blinkT <= 0) { e.blink = 0.16; e.blinkT = 1.5 + ((Math.sin(t * 13.1 + e.seed * 7) + 1) * 2.5); }
    e.blink = Math.max(0, e.blink - dt);
    const sq = e.blink > 0 ? 0.12 : 1 - wn * 0.25;
    e.ball.scale.set(1, sq, 1);
    if (d.look) {
      e.ball.updateWorldMatrix(true, false);
      const q = e.ball.parent!.worldToLocal(d.look.clone());
      const yaw = Math.atan2(q.x, q.z), pitch = Math.atan2(-q.y, Math.hypot(q.x, q.z));
      e.ball.rotation.set(Math.max(-0.7, Math.min(0.7, pitch)) + Math.sin(t * 3 + e.seed) * 0.05, Math.max(-0.9, Math.min(0.9, yaw)), 0);
    } else e.ball.rotation.set(Math.sin(t * 0.8 + e.seed) * 0.4, Math.sin(t * 0.5 + e.seed * 2) * 0.6, 0);
  }
  // ---- coming through: the body is pushed back into the wall / down into the floor and clipped at its surface
  const k = d.md === 'rise' || d.md === 'sink' ? d.k : 1;
  const e = 1 - (1 - k) * (1 - k);
  R.ext.position.set(0, 0, 0);
  const lp = new THREE.Plane();
  if (d.md === 'gone') { R.ext.visible = false; R.hole.visible = false; return; }
  R.ext.visible = true;
  if (k < 1 || d.md === 'rise' || d.md === 'sink') {
    if (d.via === 'wall') {
      R.ext.position.z = -(1 - e) * (d.wd + 0.75);
      R.ext.position.y = -(1 - e) * 0.25;
      // (the plane and the wound sit on the wall's face, a little in front of the wall's centre line)
      lp.set(new THREE.Vector3(0, 0, 1), d.wd - 0.07);
      R.hole.position.set(0, 1.05, -d.wd + 0.1); R.hole.rotation.set(Math.PI / 2, 0, 0);
    } else {
      const h = d.via === 'furn' ? d.h : 0;
      R.ext.position.y = -(1 - e) * 2.25;
      lp.set(new THREE.Vector3(0, 1, 0), -h);
      R.hole.position.set(0, h + 0.014, 0); R.hole.rotation.set(0, 0, 0);
    }
    const hs = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.9 + (d.md === 'rise' && k < 1 ? 0.15 : 0);
    R.hole.visible = hs > 0.05; R.hole.scale.set(hs, hs, hs);
  } else if (d.via === 'furn' && d.md !== 'glide' && d.md !== 'eat') {
    // grown out of the furniture: the lower body stays in it
    lp.set(new THREE.Vector3(0, 1, 0), -d.h);
    R.hole.visible = false;
  } else { lp.set(new THREE.Vector3(0, 1, 0), 1000); R.hole.visible = false; }
  R.root.updateMatrixWorld(true);
  R.plane.copy(lp).applyMatrix4(R.root.matrixWorld);
  // the card and the key are held face-on to whoever she is showing them to
  if (d.look && (R.card.visible || R.bigKey.visible)) {
    if (R.card.visible) { R.card.lookAt(d.look); R.card.updateMatrixWorld(); }
    if (R.bigKey.visible) { R.bigKey.lookAt(d.look); R.bigKey.updateMatrixWorld(); }
  }
}

// ------------------------------------------------------------------ game side
/** the replicated memory: md (mode), t0 (G.time it began), dur, via, wd, h */
const mdOf = (c: Creature) => netOf(c) as { md?: MgrMode; t0?: number; dur?: number; via?: Via; wd?: number; h?: number; tg?: string; hold?: number | null };
function animateManager(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as MgrRig, n = mdOf(c);
  const md: MgrMode = n.md ?? 'stand';
  // (a dev hold freezes the mode's clock, for stills: window.__house.pose)
  const mt = n.hold != null ? n.hold : Math.max(0, G.time - (n.t0 ?? G.time));
  const dur = n.dur ?? 1.6;
  const k = md === 'rise' ? clamp01(mt / dur) : md === 'sink' ? 1 - clamp01(mt / dur) : 1;
  const ex = md === 'eat' ? (mt > 3.3 ? 'happy' : 'grin') : md === 'warn' ? 'angry' : md === 'talk' || md === 'give' ? 'smile' : md === 'rise' ? 'grin' : 'smile';
  if (R.m.exp !== ex) { R.m.exp = ex; R.hr.setExpression(ex); }
  if ((md === 'talk' || md === 'warn') && (R.m.talkT = (R.m.talkT ?? 0) - dt) <= 0) { R.m.talkT = 1.2; R.hr.talk(1.4); }
  const p = G.local;
  const look = p && p.zoneKey === c.zoneKey ? new THREE.Vector3(p.x, (p.y ?? 0) + 1.5, p.z) : null;
  poseManager(R, { t, dt, md, mt, k, via: n.via ?? 'floor', wd: n.wd ?? 0.5, h: n.h ?? 0.5, look });
}

function thinkManager(c: Creature, dt: number): boolean {
  const n = net(c) as ReturnType<typeof mdOf>, m = c.mem;
  c.mem.persistent = true; c.mem.noCap = true;
  const md = n.md ?? 'stand';
  const mt = G.time - (n.t0 ?? G.time);
  if (md === 'sink' && n.hold == null && mt > (n.dur ?? 1.6) + 0.2) { CS().remove(c); return true; }
  if (md === 'glide' && m.goal) {
    // she does not walk: she slides through the hotel, through the walls, to where she is wanted
    c.setState('idle');
    const dx = m.goal.x - c.x, dz = m.goal.z - c.z, d = Math.hypot(dx, dz);
    if (d < 0.1) { stop(c); n.md = 'stand'; n.t0 = G.time; m.goal = null; return true; }
    const v = Math.min(d, (m.glideV ?? 2.2) * dt);
    c.x += (dx / d) * v; c.z += (dz / d) * v; c.speed = 0; c.vx = 0; c.vz = 0;
    faceTo(c, m.goal.x, m.goal.z);
    return true;
  }
  stop(c);
  c.setState(md === 'eat' ? 'attack' : md === 'warn' ? 'warn' : 'idle');
  const p = n.tg ? G.players.get(n.tg) : G.local;
  if (p && p.zoneKey === c.zoneKey && md !== 'eat') faceTo(c, p.x, p.z);
  return true;
}

// ------------------------------------------------------------------ the house module's handles
export function managerIn(zk: string): Creature | null {
  for (const c of CS()?.creatures?.values?.() ?? []) if (c.zoneKey === zk && c.sp.key === 'ht_manager' && !c.dead) return c;
  return null;
}
export function setMode(c: Creature, md: MgrMode, dur?: number, hold: number | null = null) { const n = net(c) as ReturnType<typeof mdOf>; n.md = md; n.t0 = G.time; n.hold = hold; if (dur !== undefined) n.dur = dur; }
/** she comes up at (x, z) facing `facing` (rad), through the floor, a wall behind her (wd m back) or the top of something (h m up) */
export function manifest(zk: string, x: number, z: number, facing: number, via: Via, o: { wd?: number; h?: number; dur?: number; tg?: string } = {}): Creature | null {
  const cs = CS(); if (!cs) return null;
  let c = managerIn(zk);
  if (c) cs.remove(c);
  c = cs.spawn('ht_manager', zk, x, z);
  if (!c) return null;
  c.facing = c.targetFacing = facing;
  c.mem.persistent = true; c.mem.noCap = true;
  const n = net(c) as ReturnType<typeof mdOf>;
  n.via = via; n.wd = o.wd ?? 0.5; n.h = o.h ?? 0.5; n.tg = o.tg ?? G.local?.id;
  setMode(c, 'rise', o.dur ?? 1.8);
  // the sound of it: the plaster splitting, the carpet tearing, the bedframe giving
  if (via === 'wall') { playAt('plaster_crack', c, 1, 26); playAt('drywall_wheeze', c, 0.8, 22, 0.7); }
  else if (via === 'furn') { playAt('wood_creak', c, 1, 22, 0.6); playAt('sofa_groan', c, 0.9, 22, 0.7); }
  else { playAt('occupant_drag', c, 1, 26, 0.8); playAt('carpet_rustle', c, 0.8, 18, 0.6); }
  playAt('dread_swell', c, 0.7, 30);
  return c;
}
export function sink(c: Creature, dur = 1.6) {
  setMode(c, 'sink', dur);
  const n = mdOf(c);
  playAt(n.via === 'wall' ? 'drywall_wheeze' : 'occupant_drag', c, 0.8, 20, 0.6);
}

creatureMenu('ht_manager', (p, c, opts) => {
  // the key on her third hand, held out: take it (the house module hands it over, see src/game/hotelHouse.ts)
  if (mdOf(c).md === 'give') opts.push({ label: 'Take the key', action: () => { (c.mem as Record<string, unknown>).keyTaken = p.id; } });
});

const MANAGER = def({
  key: 'ht_manager', name: 'The Manager', code: 'HT-00 // THE HOUSE (FORMERLY HUMAN)', temperament: 'neutral', threat: 5,
  rule: { name: 'THE HOUSE RULES', text: 'She is the hotel. She checks you in, gives you a room and a key, and shows you four rules on an enamel card: be in your room by night; never run in the halls; never open your door at night; the pool shuts when the bell goes. Keep them and she leaves you be. Break one and she comes up out of the nearest wall to warn you. Break another and she eats you.', tell: 'The wallpaper bulges. Something under the carpet is breathing.' },
  hp: 9999, walk: 0, run: 0, turn: 4, radius: 0.55, height: 1.8, sight: 30, fov: 6.3, hearing: 2,
  zones: ['hotel'], weight: 0, maxPerZone: 1, diet: 'none',
  flags: { ghost: true, immortal: true, noCorpse: true },
  sounds: { idle: 'hollow_mutter', alert: 'dread_hit', hurt: 'sofa_groan' },
  scan: {
    cls: 'Remnant / architectural (the Halcyon)',
    notes: [
      'Formerly the hotel\'s manager. She is not in the building: she is the building. She comes up out of floors, walls and furniture and goes back into them.',
      'Very heavy, an old woman, pimpled and boiled; three more eyes have come up through the face, and a third arm through the bosom.',
      'She keeps four rules and shows them on a card. A first offence brings a warning. A second, she eats the unit, whole and awake.',
      'Nothing hurts her. Do not try.',
    ],
  },
  gore: { blood: 'none', flesh: 0xd6be8c, gib: false },
  build: buildPooled, animate: animateManager, think: thinkManager,
});
(MANAGER as unknown as { handlesSevered: boolean }).handlesSevered = true;
const GAL: MgrMode[] = ['rise', 'stand', 'talk', 'give', 'warn', 'eat'];
MANAGER.animateGallery = (rig: Rig, t: number) => {
  const q = (new URLSearchParams(location.search).get('pose') || GAL[Math.floor(t / 4) % GAL.length]) as MgrMode;
  const mt = t % 4;
  poseManager(rig as MgrRig, { t, dt: 1 / 60, md: q, mt, k: q === 'rise' ? clamp01(mt / 2) : 1, via: 'floor', wd: 0.5, h: 0, look: null });
};

// the house itself: check-in, the rules, the night (it uses the handles above)
import '../../game/hotelHouse';
import '../../world/hotelCourt';
