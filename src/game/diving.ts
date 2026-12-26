// Round 35: swimming under the water (the Deep End's pool, src/world/gen/z_deepend.ts; the Deep,
// src/world/gen/z_deep.ts). Through the seam in src/game/diveHook.ts it drives the unit's height in deep
// water; as a game system it keeps the breath, the tank, the underwater look and sound, the bubbles and
// light shafts, and the Throat (the drain at the bottom of the deep pool, which only takes a unit on air).
//
//   C (sneak) held       sink        Space (jump) held   rise
//   no input             float up slowly (on a tank: hang where you are)
//   head under           the stamina tube becomes the breath you hold (src/ui/bars/lifeBars.ts); it runs out,
//                        then you drown. A worn tank feeds you instead (its `uses` is the air left), the
//                        balloon stays full and streams bubbles. Fill it at a dive cage.
//   mask                 clear water; without it the water is a bright blur
//   fins                 faster in the water, quicker up and down
import * as THREE from 'three';
import { G } from './G';
import { bus } from '../core/events';
import { DIVE } from './diveHook';
import { shake } from '../gfx/juice';
import type { Player } from '../entities/player';
import type { Zone } from '../world/zone';
import type { Item } from '../items/item';
import { U } from '../gfx/materials';

const TANK_SECONDS = 480;
/** zones that are all under water: no surface, nothing to breathe */
export const UNDERWATER = new Set(['deep']);
const UNDER_GRADE = { lift: [0.0, 0.03, 0.04], gain: [0.86, 1.05, 1.09], sat: 1.06, tint: [0.88, 1.02, 1.05], vignette: 0.34 };

interface DiveState { depth: number; off: number; air: number; dir: number; under: number; headUnder: boolean; drownT: number; look: string; gate: number; fillT: number; uw: number; warned: Record<string, number> }
const ST = new WeakMap<Player, DiveState>();
function st(p: Player): DiveState {
  let s = ST.get(p);
  if (!s) { s = { depth: 0, off: 0.9, air: maxHold(p), dir: 0, under: 0, headUnder: false, drownT: 0, look: '', gate: 0, fillT: 0, uw: 0, warned: {} }; ST.set(p, s); }
  return s;
}
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const toward = (v: number, t: number, d: number) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
/** set how far under the surface the unit is (the mouth slide's plunge: src/game/deepSlide.ts) */
export function setDiveDepth(p: Player, d: number) { const s = st(p); s.depth = Math.max(0, d); s.gate = 2; }
export function maxHold(p: Player) { return 32 + (p.body?.perks?.has?.('swimmer') ? 18 : 0); }
export function wornKit(p: Player): { mask: boolean; tank: Item | null; fins: boolean } {
  let mask = false, fins = false, tank: Item | null = null;
  for (const it of (p.worn as Map<string, Item>).values()) {
    if (it.key === 'dive_mask') mask = true; else if (it.key === 'dive_fins') fins = true; else if (it.key === 'dive_tank') tank = it;
  }
  return { mask, tank, fins };
}
const tankAir = (t: Item | null) => (t ? clamp(t.uses ?? 1, 0, 1) : 0);
function think(p: Player, s: DiveState, key: string, text: string, every = 40) {
  if ((s.warned[key] ?? -1e9) + every > G.time) return;
  s.warned[key] = G.time;
  bus.emit('think', p, text);
}
const waterLevel = (x: number, z: number): number | null => (G as any).water?.levelAt?.(x, z) ?? null;

// ---------------------------------------------------------------- the unit's height in deep water
DIVE.swimMul = (p) => (wornKit(p).fins ? 1.6 : 1) * (st(p).under > 0.5 ? 0.9 : 1);
DIVE.swimY = (p: Player, z: Zone, deep: boolean, dt: number) => {
  const s = st(p);
  if (!deep) { s.depth = 0; s.under = 0; p.under = Math.max(0, p.under - dt * 4); p.diveDir = 0; return null; }
  const floor = z.heightAt(p.tileX(), p.tileY());
  // (a swimmer lies about a hand's breadth over the floor at the lowest: the root sits just under it)
  const minY = floor - 0.12;
  const kit = wornKit(p);
  const inp = p === G.local ? G.input : null;
  const dn = inp?.down?.('sneak') ? 1 : 0, up = inp?.down?.('jump') ? 1 : 0;
  const vk = kit.fins ? 1.45 : 1;
  let target: number;
  if (UNDERWATER.has(z.key)) {
    // no surface: hang over the bottom; sink and rise between the silt and a few metres up
    s.off = clamp(s.off + (up * 1.5 - dn * 1.4) * vk * dt + (!up && !dn ? (0.9 - s.off) * 0.25 * dt : 0), 0.05, 4.2);
    target = floor - 1.1 + s.off;
    s.under = 1;
  } else {
    const lv = waterLevel(p.x, p.z);
    if (lv === null) return null;
    const top = lv - 1.44;
    const room = Math.max(0, top - minY);
    // buoyancy: a lungful floats you up; a tank's weight belt holds you where you are
    const drift = !dn && !up ? (kit.tank && tankAir(kit.tank) > 0 ? 0 : 0.32) : 0;
    s.depth = clamp(s.depth + (dn * 1.4 - up * 1.7) * vk * dt - drift * dt, 0, room);
    target = top - s.depth;
    // bob on the surface
    if (s.depth < 0.05) target += Math.sin(G.time * 1.7 + p.x) * 0.04;
    s.under = clamp((top - p.y) / 0.6, 0, 1);
  }
  s.dir += ((dn - up) - s.dir) * Math.min(1, dt * 4);
  p.under = s.under; p.diveDir = s.dir;
  // ascend and descend at swimming speed, never teleport through metres of water
  return Math.max(minY, toward(p.y, target, (kit.fins ? 3.2 : 2.4) * dt));
};

// ---------------------------------------------------------------- bubbles and light shafts
const BUB_N = 160, SHAFT_N = 20;
interface Bub { x: number; y: number; z: number; v: number; ph: number; life: number; top: number; on: boolean; k: number; vx: number; vz: number; s: number; col: THREE.Color }
const MOTE_N = 260;
interface Mote { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; age: number; s: number; on: boolean; c: number }
let fx: { root: THREE.Group; bubbles: THREE.InstancedMesh; bub: Bub[]; shafts: THREE.Mesh[]; motes: THREE.InstancedMesh; mote: Mote[]; zone: string } | null = null;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
function shaftTexture(): THREE.DataTexture {
  // a soft vertical beam: bright at the top, fading down, a few streaks of silt in it
  const W = 16, H = 64, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W, v = y / (H - 1);
    const across = Math.pow(Math.sin(u * Math.PI), 2.2) * (0.75 + 0.25 * Math.sin(u * 23 + v * 3));
    const a = across * Math.pow(1 - v, 1.3) * (0.85 + 0.15 * Math.sin(v * 40 + u * 7));
    const i = (y * W + x) * 4;
    d[i] = 190; d[i + 1] = 250; d[i + 2] = 255; d[i + 3] = Math.round(clamp(a, 0, 1) * 255);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true;
  return t;
}
/** the scene pass draws into two targets (colour, normal): a plain material must write the second too, or the
 *  pass drops it (src/world/water/poolWater.ts does the same for its drops and rings) */
function mrt<T extends THREE.Material>(m: T, k: string): T {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = 'layout(location = 1) out highp vec4 gNormal;\n' + sh.fragmentShader.replace(/\}\s*$/, '  gNormal = vec4(0.0);\n}\n'); };
  m.customProgramCacheKey = () => 'dive-mrt-' + k;
  return m;
}
function ensureFx() {
  if (fx || !G.pr?.scene) return fx;
  const root = new THREE.Group(); root.name = 'diveFx';
  const bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mrt(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), 'bub'), BUB_N);
  bubbles.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BUB_N * 3).fill(1), 3);
  bubbles.frustumCulled = false; bubbles.count = 0; bubbles.renderOrder = 4;
  root.add(bubbles);
  const tex = shaftTexture();
  const shafts: THREE.Mesh[] = [];
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x9ff0ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < SHAFT_N; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mrt(mat.clone(), 'shaft')); m.renderOrder = 5; m.visible = false; m.frustumCulled = false; root.add(m); shafts.push(m); }
  // silt and flecks hanging in the water column, drifting, catching the light (the Deep End)
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), mrt(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false, depthWrite: false }), 'mote'), MOTE_N);
  motes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOTE_N * 3).fill(1), 3);
  motes.frustumCulled = false; motes.count = 0; motes.renderOrder = 4;
  root.add(motes);
  G.pr.scene.add(root);
  fx = { root, bubbles, bub: Array.from({ length: BUB_N }, () => ({ x: 0, y: 0, z: 0, v: 0, ph: 0, life: 0, top: 0, on: false, k: 0, vx: 0, vz: 0, s: 1, col: new THREE.Color(0xe4fbff) })), shafts,
    motes, mote: Array.from({ length: MOTE_N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, age: 0, s: 1, on: false, c: 0 })), zone: '' };
  return fx;
}
export function bubble(x: number, y: number, z: number, n = 1, spread = 0.15) {
  const f = ensureFx(); if (!f) return;
  const lv = waterLevel(x, z);
  for (let k = 0; k < n; k++) {
    const b = f.bub.find((q) => !q.on); if (!b) return;
    b.on = true; b.x = x + (Math.random() - 0.5) * spread; b.y = y + (Math.random() - 0.5) * spread; b.z = z + (Math.random() - 0.5) * spread;
    b.v = 0.7 + Math.random() * 0.7; b.ph = Math.random() * 6; b.life = 4 + Math.random() * 4; b.top = lv ?? y + 7 + Math.random() * 3;
    b.k = 0; b.vx = b.vz = 0; b.s = 1; b.col.setHex(0xe4fbff);
  }
}
/** a cloud in the water: mold spores (olive specks that billow out and settle), blood, silt; n specks */
export function cloud(x: number, y: number, z: number, n: number, color: number, spread = 0.6, size = 1) {
  const f = ensureFx(); if (!f) return;
  for (let k = 0; k < n; k++) {
    const b = f.bub.find((q) => !q.on); if (!b) return;
    const a = Math.random() * Math.PI * 2, r = Math.random() * spread;
    b.on = true; b.k = 1; b.x = x; b.y = y + (Math.random() - 0.3) * spread * 0.6; b.z = z;
    b.vx = Math.cos(a) * r * 1.4; b.vz = Math.sin(a) * r * 1.4; b.v = (Math.random() - 0.4) * 0.3;
    b.ph = Math.random() * 6; b.life = 2.2 + Math.random() * 2.4; b.top = 1e9; b.s = size * (0.8 + Math.random() * 0.9);
    b.col.setHex(color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
  }
}
function stepFx(dt: number, p: Player, z: Zone) {
  const f = ensureFx(); if (!f) return;
  if (f.zone !== z.key) { f.zone = z.key; for (const b of f.bub) b.on = false; }
  // bubbles: rise, wobble, swell a little, pop at the surface
  let n = 0;
  const sz = (b: Bub) => 0.022 + Math.min(0.03, (b.top - b.y) < 0.5 ? 0.02 : 0) + (b.v - 0.7) * 0.02;
  for (const b of f.bub) {
    if (!b.on) continue;
    b.life -= dt; b.y += b.v * dt; b.ph += dt * 6;
    if (b.k === 1) { b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= 1 - dt * 1.2; b.vz *= 1 - dt * 1.2; b.v *= 1 - dt * 0.8; }
    const x = b.x + Math.sin(b.ph) * 0.05, zz = b.z + Math.cos(b.ph * 0.8) * 0.05;
    if (b.life <= 0 || b.y >= b.top) { b.on = false; if (b.y >= b.top && Math.random() < 0.1) (G as any).water?.disturb?.(b.x, b.z, 0.02, 0.2); continue; }
    _s.setScalar(b.k === 1 ? 0.035 * b.s * Math.min(1, b.life * 0.8) : sz(b) * (1 + Math.sin(b.ph * 1.7) * 0.15));
    f.bubbles.setColorAt(n, b.col);
    f.bubbles.setMatrixAt(n++, _m.compose(_v.set(x, b.y, zz), _q, _s));
    if (n >= BUB_N) break;
  }
  f.bubbles.count = n; f.bubbles.instanceMatrix.needsUpdate = true; if (f.bubbles.instanceColor) f.bubbles.instanceColor.needsUpdate = true;
  // motes: only in the Deep End's pool, in a box round the unit, each one coloured by the water above it
  let nm = 0;
  if (z.key === 'deepend') {
    const lvP = waterLevel(p.x, p.z) ?? -0.06;
    // (seen from the deck, through the surface, they are fainter and finer: silt, not snow)
    const eu = st(p).uw, mk = 0.38 + 0.62 * eu, ms = 0.6 + 0.4 * eu;
    for (const m of f.mote) {
      if (m.on && (m.age > m.life || Math.abs(m.x - p.x) > 13 || Math.abs(m.z - p.z) > 13)) m.on = false;
      if (!m.on) {
        const x = p.x + (Math.random() - 0.5) * 24, zz = p.z + (Math.random() - 0.5) * 24;
        const tx = Math.floor(x), ty = Math.floor(zz);
        if (!z.inb(tx, ty) || !z.floorAt(tx, ty)?.water) continue;
        const fl = z.heightAt(tx, ty), top = lvP - 0.12;
        if (top - fl < 0.4) continue;
        m.on = true; m.x = x; m.z = zz; m.y = fl + 0.08 + Math.random() * (top - fl - 0.1);
        const a = Math.random() * Math.PI * 2, sp = 0.03 + Math.random() * 0.08;
        m.vx = Math.cos(a) * sp; m.vz = Math.sin(a) * sp; m.vy = (Math.random() - 0.6) * 0.04;
        m.life = 5 + Math.random() * 8; m.age = 0; m.s = 0.045 + Math.random() * 0.05; m.c = Math.random();
      }
      m.age += dt;
      m.x += (m.vx + Math.sin(G.time * 0.4 + m.c * 20) * 0.03) * dt; m.z += (m.vz + Math.cos(G.time * 0.33 + m.c * 17) * 0.03) * dt; m.y += m.vy * dt;
      const fade = Math.min(1, m.age * 0.8, (m.life - m.age) * 0.8);
      _s.setScalar(m.s * ms * Math.max(0.05, fade));
      // pale flecks near the surface, blue-white further down (the water above them takes the red out)
      const dk = clamp((lvP - m.y) / 12.5, 0, 1);
      _c.setRGB(0.86 - dk * 0.6, 0.97 - dk * 0.3, 1.0 - dk * 0.1).multiplyScalar((2.6 - dk * 1.4) * mk);
      if (m.c > 0.86) _c.multiplyScalar(0.55).add(_c2.setRGB(0.12, 0.16, 0.05));
      f.motes.setColorAt(nm, _c);
      f.motes.setMatrixAt(nm++, _m.compose(_v.set(m.x, m.y, m.z), _q, _s));
    }
  } else for (const m of f.mote) m.on = false;
  f.motes.count = nm; f.motes.instanceMatrix.needsUpdate = true; if (f.motes.instanceColor) f.motes.instanceColor.needsUpdate = true;
  // light shafts: down from the surface (or from far above in the Deep) onto the floor round the unit
  const under = UNDERWATER.has(z.key);
  const lv = under ? null : waterLevel(p.x, p.z);
  const show = under || z.key === 'deepend';
  const yaw = G.pr.yaw ?? 0;
  for (let i = 0; i < f.shafts.length; i++) {
    const m = f.shafts[i];
    if (!show || (under && i >= 14)) { m.visible = false; continue; }
    // anchored to a coarse world grid so the beams stay put as the unit swims through them
    const cell = under ? 7 : 5, cols = under ? 4 : 5, gx = Math.floor(p.x / cell) + ((i % cols) - (cols - 1) / 2), gz = Math.floor(p.z / cell) + (Math.floor(i / cols) - 1.5);
    const hx = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, hv = hx - Math.floor(hx);
    const x = (gx + 0.2 + hv * 0.6) * cell, zz = (gz + 0.3 + ((hv * 7.31) % 1) * 0.4) * cell;
    const tx = Math.floor(x), ty = Math.floor(zz);
    const fl = z.inb(tx, ty) && z.floor[z.idx(tx, ty)] ? z.heightAt(tx, ty) : NaN;
    const surf = under ? fl + 9 : waterLevel(x, zz);
    if (Number.isNaN(fl) || surf === null || surf - fl < 2.2 || !z.floorAt(tx, ty)?.water) { m.visible = false; continue; }
    const h = surf - fl;
    m.visible = true;
    m.position.set(x, (surf + fl) / 2, zz);
    m.rotation.set(0, yaw, 0.22 + Math.sin(G.time * 0.21 + i) * 0.05);
    m.scale.set(under ? 1.1 + hv * 1.4 : 1.4 + hv * 2.0, h, 1);
    const sm = m.material as THREE.MeshBasicMaterial;
    sm.opacity = (0.13 + 0.09 * Math.sin(G.time * 0.37 + i * 1.7)) * (under ? 1 : lv !== null && st(p).headUnder ? 2.1 : 1.6);
    // (the pool hall is lit many times brighter than the Deep: a beam has to be as bright to show in it)
    sm.color.setHex(0x9ff0ff).multiplyScalar(under ? 1 : 5.5);
  }
}

// ---------------------------------------------------------------- the game system
function setLook(s: DiveState, want: string, z: Zone) {
  if (s.look === want) return;
  s.look = want;
  const pr: any = G.pr;
  if (!want) { (G as any).applyZoneEnv?.(z); return; }
  pr.setZoneFx?.(want);
  if (z.env.grade !== 'deep') pr.gradeTarget = { ...pr.gradeTarget, ...JSON.parse(JSON.stringify(UNDER_GRADE)) };
}
function step(dt: number) {
  const p = G.local;
  if (!p || !G.zones) return;
  const z = G.zones.get(p.zoneKey) as Zone | undefined;
  if (!z) return;
  const s = st(p);
  const kit = wornKit(p);
  const deep = z.floorAt(p.tileX(), p.tileY())?.water === 'deep' && !p.body.dead;
  const all = UNDERWATER.has(z.key);
  const head = deep && (all || s.under > 0.65);
  const wasUnder = s.headUnder;
  s.headUnder = head;
  if (all || z.key === 'deepend') stepFx(dt, p, z);
  else if (fx) { for (const m of fx.shafts) m.visible = false; fx.bubbles.count = 0; }
  // ---- breath
  const hold = maxHold(p);
  const ta = tankAir(kit.tank);
  if (head) {
    if (kit.tank && ta > 0) {
      kit.tank.uses = Math.max(0, ta - (dt * (1 + (p.body.panic ?? 0) / 120 + (p.running ? 0.4 : 0))) / TANK_SECONDS);
      s.air = Math.min(hold, s.air + dt * 6);
      if (Math.random() < dt * 1.6) bubble(p.x + Math.cos(p.facing) * 0.25, p.y + 1.55, p.z + Math.sin(p.facing) * 0.25, 3 + (Math.random() * 3 | 0), 0.1);
      if (Math.random() < dt * 0.35) G.audio?.at?.('bubble_drift', p.x, p.z, 0.35);
      if (kit.tank.uses < 0.15) think(p, s, 'tank_low', 'The regulator is getting stiff to breathe through. The tank is nearly empty.', 30);
    } else {
      s.air = Math.max(0, s.air - dt * (1 + (p.body.panic ?? 0) / 90 + (p.running ? 0.5 : 0)));
      if (Math.random() < dt * (s.air < hold * 0.25 ? 2.5 : 0.25)) bubble(p.x + Math.cos(p.facing) * 0.25, p.y + 1.5, p.z + Math.sin(p.facing) * 0.25, 1 + (Math.random() * 2 | 0), 0.08);
      if (s.air < hold * 0.3) think(p, s, 'air_low', all ? 'No air. There is no air down here.' : 'Up. I need to go up. Now.', 25);
    }
    (p as any).diveAir = kit.tank && ta > 0 ? Math.max(0.65, ta) : s.air / hold;
    (p as any).diveTank = !!kit.tank && ta > 0;
    // drowning
    if (s.air <= 0) {
      const b = p.body as any;
      b.health = Math.max(0, b.health - dt * 3.6);
      b.panic = Math.min(100, b.panic + dt * 26);
      if (typeof b.wetness === 'number') b.wetness = 100;
      G.pr.fx.hurt = Math.max(G.pr.fx.hurt, 0.3 + Math.sin(G.time * 6) * 0.1);
      G.pr.fx.blink = Math.max(G.pr.fx.blink, 0.2 + Math.max(0, Math.sin(G.time * 2.3)) * 0.35);
      s.drownT -= dt;
      if (s.drownT <= 0) { s.drownT = 1.1 + Math.random() * 0.8; G.audio?.at?.(Math.random() < 0.5 ? 'lifeguard_bubbles' : 'cough', p.x, p.z, 0.8); bubble(p.x, p.y + 1.5, p.z, 6, 0.2); shake(0.12, 0.3); }
    }
  } else {
    if (wasUnder && s.air < hold * 0.45) { G.audio?.at?.('gasp_recover', p.x, p.z, 0.9); (G as any).water?.splash?.(p.x, p.z, 0.6, true); }
    else if (wasUnder) G.audio?.at?.('lifeguard_splash', p.x, p.z, 0.4);
    s.air = Math.min(hold, s.air + dt * 9);
    (p as any).diveAir = undefined; (p as any).diveTank = false;
  }
  if (!wasUnder && head && !all) { G.audio?.at?.('lifeguard_splash', p.x, p.z, 0.6); bubble(p.x, p.y + 1.4, p.z, 10, 0.4); }
  // ---- the deep water's colour (materials.ts uDeepW): from the deck the whole column; diving, round the eye
  const dw = U.uDeepW.value;
  if (z.key === 'deepend') {
    s.uw += ((head ? 1 : 0) - s.uw) * Math.min(1, dt * 5);
    dw.set(waterLevel(61.5, 40.5) ?? -0.06, 1, p.y + 0.6, s.uw);
    U.uDeepFloor.value = z.heightAt(p.tileX(), p.tileY());
    U.uDeepVis.value += ((kit.mask ? 0.12 : 0.36) - U.uDeepVis.value) * Math.min(1, dt * 2);
  } else { dw.y = 0; s.uw = 0; }
  // ---- the look and the sound under the water
  setLook(s, head ? (all ? (kit.mask ? 'deep' : 'deepblur') : (kit.mask ? 'deeppool' : 'deeppoolblur')) : '', z);
  if (G.audio) G.audio.under += ((head ? 1 : 0) - G.audio.under) * Math.min(1, dt * 6);
  G.audio?.positionalLoop?.('dive_bed', head ? 'bubble_drift' : null, p.x, p.z, 0.25, 0.85, 12);
  if (head && !kit.mask) think(p, s, 'no_mask', 'Everything is a bright blur with my eyes open in this.', 90);
  // ---- fill the tank at a dive cage (out of the water)
  if (kit.tank && !deep && ta < 1) {
    for (const o of z.objects.values()) {
      if (o.key !== 'dp_dive_cage' || Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.z) > 2.2) continue;
      kit.tank.uses = Math.min(1, ta + dt / 6);
      s.fillT -= dt;
      if (s.fillT <= 0) { s.fillT = 1.2; G.audio?.at?.('cube_hiss', o.x + 0.5, o.y + 0.5, 0.5); }
      break;
    }
  }
  // ---- the Throat: at the very bottom of the deep pool, it takes you down, if you can breathe
  s.gate = Math.max(0, s.gate - dt);
  const dr = (z.meta as any)?.deepend?.drain as [number, number] | undefined;
  if (dr && deep && s.gate <= 0 && !G.transitioning && Math.abs(p.x - (dr[0] + 0.5)) < 1.6 && Math.abs(p.z - (dr[1] + 0.5)) < 1.6 && p.y < z.heightAt(dr[0], dr[1]) + 0.3) {
    const pt = z.portals.find((q) => q.id === 'p_deepend_throat');
    if (!pt) return;
    if (!kit.tank || ta <= 0.02) {
      s.gate = 3; s.depth = Math.max(0, s.depth - 2.5);
      think(p, s, 'throat_air', kit.tank ? 'The tank is empty. I am not going down there on one breath.' : 'It goes down and down under the grate. Not on one breath. I need a tank.', 20);
      G.audio?.at?.('leviathan_rumble', p.x, p.z, 0.4);
      return;
    }
    s.gate = 6;
    G.audio?.at?.('bh_gurgle', p.x, p.z, 0.9);
    G.audio?.at?.('vx_fall_wind', p.x, p.z, 0.6);
    bubble(p.x, p.y + 1.2, p.z, 18, 0.6);
    G.usePortal(p, pt);
  }
}
// arriving somewhere deep: start at the depth you arrived at, not shot up to the surface
bus.on('enterZone', (z: Zone, p: Player) => {
  try {
    const pl = p ?? G.local;
    if (!pl || !z) return;
    const s = st(pl);
    s.gate = 4;
    // (re-evaluated on the next step: a teleport out of the water must restore the zone's own look)
    s.look = '?';
    if (G.audio) G.audio.under = 0;
    const lv = waterLevel(pl.x, pl.z);
    const fl = z.heightAt(pl.tileX(), pl.tileY());
    s.depth = lv !== null ? Math.max(0, lv - 1.44 - (fl - 1.1)) : 0;
    s.off = 0.9;
  } catch { /* optional */ }
  const g: any = G;
  if (sys || !g?.addSystem) return;
  sys = true;
  g.addSystem({ name: 'diving', update: (dt: number) => { try { step(dt); } catch (e) { console.error('diving', e); } } });
});
let sys = false;

// dev / tests
if (typeof window !== 'undefined') {
  (window as any).__deep = {
    state() { const p = G.local; if (!p) return null; const s = st(p); return { depth: s.depth, off: s.off, air: s.air, under: s.under, head: s.headUnder, kit: { ...wornKit(p), tank: tankAir(wornKit(p).tank) } }; },
    dive(d: number) { const p = G.local; if (p) { st(p).depth = d; st(p).off = Math.min(4, d); } },
    /** skip the eased blend between the deck's and the diver's view of the water (shots) */
    settle() { const p = G.local; if (p) { const s = st(p); s.uw = s.headUnder ? 1 : 0; U.uDeepVis.value = wornKit(p).mask ? 0.12 : 0.36; } },
    air(v: number) { const p = G.local; if (p) st(p).air = v; },
    bubble,
    cloud,
  };
}
