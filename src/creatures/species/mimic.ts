// THE MIMIC (round 36): a piece of furniture until you are close enough to touch it. It is a wooden chair, a cabinet,
// a packing crate, a floor lamp, or a brass key lying on the floor (the hatchlings), standing against a wall like
// everything else. Its tells: it breathes (the lid lifts, the doors part, the seat rises a hair), its shadow is the
// wrong shape and has legs, it is too clean (the one thing in the room without dust), and up close something wet
// moves inside it. Touch it (open it, sit on it, switch it on, pick it up), hurt it, or stand next to it too long and
// it unfolds: the crate's lid is a jaw, the cabinet's doors are two, the chair's seat and back fold off a maw and its
// legs grow knees, the lampshade peels into a lamprey's ring round a burning eye, the key's bow splits on six legs.
// A tongue, teeth, it bites; a few seconds later it loses interest, walks back to a wall and folds up again.
//
// THE CLUTCH: it lays eggs where things are kept. A cabinet, a wardrobe, a crate, a trunk, a locker, a desk or a
// drawer in its levels may hold one (the container's state.clutch); opening it shows it first (the loot view waits,
// src/interact/openHooks.ts): a nest of shredded stuffing and veined, translucent eggs strung up into the
// container with slime. Crush it, or lift an egg out first as a research sample (sample_mimic_egg). Left alone it
// hatches (sooner once it has been opened): key-shaped hatchlings that scatter and lie still among everything else.
import * as THREE from 'three';
import { def, newRig, type Rig } from '../species';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { op, defOp, isReplaying } from '../../game/ops';
import type { Creature } from '../creature';
import type { Player } from '../../entities/player';
import { TF, type Zone, type TileObject } from '../../world/zone';
import { objDef, objectGeometry } from '../../world/objects';
import { objectMatrix } from '../../world/chunkMesher';
import { worldMaterial } from '../../gfx/materials';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { createItem } from '../../items/factory';
import { queueAt } from '../../actions/basic';
import { UseObjectAction } from '../../actions/world';
import { onOpenLoot } from '../../interact/openHooks';
import { Page, OB, type V3, type Reg, bpart, registerPage, applyLook, ramp, lerp, damp } from '../kit/beasts';
import { eye } from '../kit/oddkit';
import { newFrame, updateLegs, legNeighbours, newLegState, type LegDef, type Frame } from '../kit/crawler';
import { net, netOf, playersIn, dist, fx, fxPoll, playAt, localIn, thinkOnce } from '../behaviors_b';
import { CS, pulse, attack, creatureMenu, poke, poked, onPlayerHit } from '../behaviors_a';
import { ruleShown } from '../rules';

type Guise = 'chair' | 'cabinet' | 'crate' | 'lamp' | 'key';
const GUISES: Guise[] = ['chair', 'cabinet', 'crate', 'lamp', 'key'];
const GUISE_NAME: Record<Guise, string> = { chair: 'Wooden Chair', cabinet: 'Cabinet', crate: 'Wooden Crate', lamp: 'Floor Lamp', key: 'Brass Key' };
const VERB: Record<Guise, [string, string]> = { chair: ['Sit down', 'Sit'], cabinet: ['Open the cabinet', 'Open'], crate: ['Open the crate', 'Open'], lamp: ['Switch the lamp on', 'Switch on'], key: ['Pick up the key', 'Pick up'] };
const MIMIC_ZONES = new Set(['house', 'office', 'lobby', 'hospital', 'mall', 'school', 'lab', 'hotel', 'suburbs', 'showroom', 'annex', 'market', 'depot']);
const NEST_KINDS = new Set(['cabinet', 'wardrobe', 'crate', 'locker', 'trunk', 'box']);
const LID_KINDS = new Set(['crate', 'trunk', 'box']);
const L = Math.PI / 2;
const live = () => !!G && !!(G as any).players;
const angTo = (c: { x: number; z: number }, x: number, z: number) => Math.atan2(z - c.z, x - c.x);
const MIM = new Set(['mimic', 'mimic_young']);
const guiseOf = (c: Creature): Guise => (netOf(c).g as Guise) || 'crate';

// =====================================================================================
// textures: the disguise is pristine (no dust, a varnish glint); the inside is wet
// =====================================================================================
const PG = registerPage(new Page('c_mimic', 256, 192, [
  ['WOOD', 48, 32], ['PLANK', 32, 32], ['CABW', 32, 48], ['BRASS', 8, 8], ['SHADE', 32, 24], ['POLE', 8, 32], ['KEY', 16, 16],
  ['FLESH', 48, 48], ['GUM', 32, 16], ['TOOTH', 16, 16], ['TONGUE', 16, 32], ['EYE', 16, 16], ['LEG', 16, 32], ['PALATE', 32, 32],
  ['THROAT', 16, 16], ['EGG', 32, 32], ['NEST', 32, 32], ['SLIME', 16, 16], ['BULB', 8, 8], ['IRON', 8, 8],
], 2));
PG.paint((P, v) => {
  // varnished walnut: long grain, figure, a clean varnish highlight (too clean)
  {
    const r = P.R('WOOD');
    const R = ramp(v ? 0x9a6234 : 0x8a5a30, 7, 0x2a160a, 0.5);
    P.fill(r, R, (u, vv, x, y) => 3.4 + Math.sin(y * 0.8 + Math.sin(x * 0.12) * 3 + P.n(r, x, y, 2, 1, 3) * 5) * 0.9 + (P.n(r, x, y, 4, 2, 4) - 0.5) * 0.8, 0.5);
    for (const y of [5, 6, 19]) for (let x = 0; x < r.w; x++) P.blend(r, x, y, 0xffe8c8, 0.22 + (x % 7 === 0 ? 0.2 : 0));
    for (let i = 0; i < 4; i++) P.glint(r, P.rng.int(0, r.w - 6), P.rng.int(0, r.h - 1), 5, 0xfff4e0, 0.5);
  }
  // crate pine: planks with dark seams, end grain knots, iron nail heads, fresh-sawn (too clean for this place)
  {
    const r = P.R('PLANK');
    const R = ramp(0xd0a868, 6, 0x5a3a18, 0.45);
    P.fill(r, R, (u, vv, x, y) => (y % 11 === 0 ? 0.6 : 3.4 + Math.sin(x * 0.5 + P.n(r, x, y, 3, 1, 6) * 4) * 0.6 + (P.n(r, x, y, 4, 2, 7) - 0.5) * 0.7), 0.5);
    for (let k = 0; k < 3; k++) P.spot(r, P.rng.int(3, r.w - 4), P.rng.int(2, r.h - 3), 1.6, 1.1, 0x7a4a20, 0.8);
    for (let y = 5; y < r.h; y += 11) for (const x of [2, r.w - 3]) { P.set(r, x, y, 0x3a3a3a); P.set(r, x, y - 1, 0x8a8a88); }
    for (let x = 0; x < r.w; x += 3) P.blend(r, x, 2, 0xfff0d0, 0.25);
  }
  // the cabinet: sage enamel over wood, a raised panel bevel, crisp and unchipped
  {
    const r = P.R('CABW');
    const R = ramp(v ? 0x8aa07a : 0x7a9474, 6, 0x2a3a2a, 0.4);
    P.fill(r, R, (u, vv, x, y) => {
      const ex = Math.min(x, r.w - 1 - x), ey = Math.min(y, r.h - 1 - y), e = Math.min(ex, ey);
      return 3.2 + (e === 3 ? 1.2 : e === 4 ? -1.1 : 0) + (P.n(r, x, y, 3, 2, 9) - 0.5) * 0.4;
    }, 0.4);
    P.glint(r, 6, 8, 18, 0xffffff, 0.4); P.glint(r, 6, 9, 10, 0xffffff, 0.25);
  }
  { const r = P.R('BRASS'); P.fill(r, ramp(0xd0a040, 5, 0x5a3a10, 0.6), (u, vv) => 2 + Math.cos(u * 6.28) * 1.4 + vv, 0.3); P.set(r, 2, 2, 0xfff4c0); }
  // the lampshade: cream pleated silk, a gold braid trim at the hem
  {
    const r = P.R('SHADE');
    const R = ramp(0xf2e6c8, 6, 0x8a7a5a, 0.35);
    P.fill(r, R, (u, vv, x, y) => (y < 3 ? (y === 1 ? 4.6 : 2.2) : 3.8 + (x % 4 === 0 ? -1.3 : x % 4 === 3 ? 0.5 : 0) + (P.n(r, x, y, 3, 1, 11) - 0.5) * 0.4), 0.4);
    for (let x = 0; x < r.w; x++) { P.set(r, x, 0, x % 2 ? 0xc89a40 : 0xe8c060); P.set(r, x, 2, 0xa87a30); }
  }
  { const r = P.R('POLE'); P.fill(r, ramp(0xd8b050, 5, 0x5a3a10, 0.6), (u) => 2 + Math.cos(u * 6.28) * 1.6, 0.2); }
  { const r = P.R('KEY'); P.fill(r, ramp(0xd8ac48, 6, 0x5a3a10, 0.6), (u, vv, x, y) => 2.8 + Math.cos(u * 6.28) * 1.2 + (P.n(r, x, y, 2, 1, 13) - 0.5) * 0.6, 0.3); P.glint(r, 2, 3, 6, 0xfffae0, 0.8); }
  // the inside: wet pink-red flesh, purple veins, glints
  {
    const r = P.R('FLESH');
    const R = ramp(v ? 0xc84a58 : 0xd05a64, 7, 0x3a0612, 0.5);
    P.fill(r, R, (u, vv, x, y) => 3.4 + (P.n(r, x, y, 3, 3, 15) - 0.5) * 2.2 + Math.sin(x * 0.4 + y * 0.3) * 0.4, 0.6);
    for (let i = 0; i < 9; i++) P.walk(r, P.rng.int(0, r.w), P.rng.int(0, r.h), 14 + P.rng.int(0, 10), P.rng.float(-1, 1), P.rng.float(-1, 1), 0x5a1438, 0.7, 0.8, 0.2);
    for (let i = 0; i < 10; i++) P.glint(r, P.rng.int(0, r.w - 3), P.rng.int(0, r.h - 1), 2, 0xffe8ea, 0.7);
  }
  { const r = P.R('GUM'); P.fill(r, ramp(0x9a2a3e, 6, 0x2a0610, 0.45), (u, vv, x, y) => 2.6 + Math.sin(x * 1.3) * 0.9 + vv * 1.2, 0.5); for (let i = 0; i < 5; i++) P.glint(r, P.rng.int(0, r.w - 2), P.rng.int(0, r.h - 1), 2, 0xffd8e0, 0.6); }
  {
    const r = P.R('TOOTH');
    P.fill(r, ramp(0xf2e8c8, 6, 0x6a5030, 0.5), (u, vv, x, y) => 1.4 + vv * 3.6 + Math.cos(u * 6.28) * 0.6 + (P.n(r, x, y, 2, 1, 17) - 0.5) * 0.6, 0.4);
    for (let x = 0; x < r.w; x++) P.blend(r, x, r.h - 1, 0x7a2a2a, 0.5);
    P.glint(r, 4, 9, 3, 0xffffff, 0.8);
  }
  {
    const r = P.R('TONGUE');
    P.fill(r, ramp(0xd85a7a, 6, 0x4a0a20, 0.5), (u, vv, x, y) => 3.2 - (Math.abs(u - 0.5) < 0.06 ? 1.6 : 0) + Math.cos(u * 6.28) * 0.8 + (P.n(r, x, y, 3, 2, 19) - 0.5) * 0.8, 0.5);
    for (let i = 0; i < 26; i++) P.set(r, P.rng.int(0, r.w - 1), P.rng.int(0, r.h - 1), 0xf0a0b0);
    for (let i = 0; i < 5; i++) P.glint(r, P.rng.int(0, r.w - 2), P.rng.int(0, r.h - 1), 2, 0xfff0f4, 0.7);
  }
  eye(P, P.R('EYE'), 0xe8b820, { pupil: 0x0a0604, sclera: 0xf0d8c0, slit: true });
  { const r = P.R('LEG'); P.fill(r, ramp(0xc05060, 6, 0x3a0a14, 0.45), (u, vv, x, y) => 2.8 + Math.cos(u * 6.28) * 1.2 + (y % 8 === 0 ? -1.4 : y % 8 === 1 ? 0.8 : 0) + (vv > 0.85 ? -1.2 : 0), 0.5); for (let i = 0; i < 6; i++) P.glint(r, P.rng.int(0, r.w - 2), P.rng.int(0, r.h - 1), 2, 0xffe0e4, 0.6); }
  { const r = P.R('PALATE'); P.fill(r, ramp(0xd87888, 6, 0x5a1a2a, 0.45), (u, vv, x, y) => 3 + Math.sin(Math.hypot(x - r.w / 2, y + 6) * 1.1) * 1.0 + (Math.abs(x - r.w / 2) < 1 ? -1 : 0), 0.5); for (let i = 0; i < 6; i++) P.glint(r, P.rng.int(0, r.w - 2), P.rng.int(0, r.h - 1), 2, 0xffe8ec, 0.6); }
  { const r = P.R('THROAT'); P.fill(r, ramp(0x4a0a18, 4, 0x080104, 0.3), (u, vv, x, y) => 1.6 - Math.hypot(u - 0.5, vv - 0.5) * 3, 0.6); }
  // the egg: grey-pink translucent shell, dark veins, a curled shape inside, a wet highlight
  {
    const r = P.R('EGG');
    P.fill(r, ramp(0xdc98a0, 6, 0x5a2434, 0.5), (u, vv, x, y) => 3.4 + Math.cos(u * 6.28) * 0.5 + vv * 0.6 - (Math.hypot(u - 0.5, vv - 0.45) < 0.18 ? 1.6 : 0) + (P.n(r, x, y, 3, 2, 21) - 0.5) * 0.6, 0.5);
    for (let i = 0; i < 7; i++) P.walk(r, P.rng.int(0, r.w), P.rng.int(0, r.h), 12, P.rng.float(-0.6, 0.6), 1, 0x6a1a2a, 0.75, 0.9, 0.25);
    P.glint(r, 8, 8, 4, 0xfff4f0, 0.8);
  }
  // the nest: shredded stuffing, paper and lint
  {
    const r = P.R('NEST');
    P.fill(r, ramp(0xd8ccb0, 5, 0x5a4a38, 0.4), (u, vv, x, y) => 2.6 + (P.n(r, x, y, 5, 2, 23) - 0.5) * 2.4, 0.7);
    for (let i = 0; i < 40; i++) { const x = P.rng.int(0, r.w), y = P.rng.int(0, r.h), c = [0xf0e8d8, 0x8a8a8a, 0x6a4a2a, 0xc8b898, 0x4a6a8a][i % 5]; P.walk(r, x, y, 4 + P.rng.int(0, 5), P.rng.float(-1, 1), P.rng.float(-1, 1), c, 0.9, 0.9, 0); }
  }
  { const r = P.R('SLIME'); P.fill(r, ramp(0xe0ecc8, 4, 0x7a8a60, 0.4), (u, vv, x, y) => 2.4 + Math.cos(u * 6.28) * 0.8 + (P.n(r, x, y, 2, 1, 25) - 0.5), 0.4); P.glint(r, 3, 4, 6, 0xffffff, 0.8); }
  { const r = P.R('BULB'); P.fill(r, ramp(0xfff0c0, 4, 0xffc060, 0.2), (u, vv) => 3 - Math.hypot(u - 0.5, vv - 0.5) * 2, 0.2); }
  { const r = P.R('IRON'); P.fill(r, ramp(0x4a4a4c, 4, 0x141414, 0.4), (u, vv) => 2 + vv, 0.3); }
});
const R = (n: string) => PG.reg(n);

// =====================================================================================
// geometry helpers
// =====================================================================================
/** a box from quads: faces 0 +z, 1 -z, 2 +x, 3 -x, 4 +y, 5 -y; inward flips them (a lining); skip leaves faces open */
function box6(ob: OB, c: V3, s: V3, reg: Reg, o: { inward?: boolean; skip?: number[]; col?: number; emis?: number } = {}) {
  const [x, y, z] = c, hx = s[0] / 2, hy = s[1] / 2, hz = s[2] / 2;
  const P = (a: number, b: number, d: number): V3 => [x + a * hx, y + b * hy, z + d * hz];
  const faces: [V3, V3, V3, V3][] = [
    [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)],
    [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)],
    [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)],
  ];
  const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  faces.forEach((f, k) => {
    if (o.skip?.includes(k)) return;
    const g = ob.newGroup();
    const ids = f.map((q, i) => ob.vert(q, reg, uv[i][0], uv[i][1], g, o.col ?? 1, o.emis ?? 0));
    ob.triOut(ids[0], ids[1], ids[2], c, !!o.inward); ob.triOut(ids[0], ids[2], ids[3], c, !!o.inward);
  });
}
/** a row of teeth from a to b, n of them, pointing along dir, alternating long and short */
function teeth(ob: OB, a: V3, b: V3, n: number, dir: V3, len: number, r: number) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, k = i % 2 ? 0.65 : 1 + (i % 3 === 0 ? 0.25 : 0);
    ob.cone([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], [dir[0] + (i % 2 ? 0.1 : -0.1), dir[1], dir[2]], r * (0.8 + 0.2 * k), len * k, 5, R('TOOTH'));
  }
}
/** a tongue: three segments, each a tapering tube along +z, chained */
function tongue(rig: Rig, pre: string, parent: THREE.Object3D, at: V3, s: number) {
  let par = parent, p = at;
  for (let i = 0; i < 3; i++) {
    const r0 = (0.034 - i * 0.008) * s, r1 = (0.028 - i * 0.008) * s, l = 0.13 * s;
    par = bpart(rig, `${pre}T${i}`, par, p, PG, `tongue${i}_${s}`, (ob) => ob.tube([[0, 0, 0], [0, 0.004 * s, l * 0.5], [0, 0, l]], [r0, (r0 + r1) / 2, Math.max(0.006, r1 * (i === 2 ? 0.4 : 1))], 7, R('TONGUE'), { start: 'pole', end: i === 2 ? 'pole' : 'flat' }));
    p = [0, 0, l];
  }
}
function eyes(rig: Rig, name: string, parent: THREE.Object3D, at: V3, pts: [number, number, number, number][]) {
  return bpart(rig, name, parent, at, PG, name, (ob) => { for (const [x, y, z, r] of pts) { ob.blob([x, y, z], [r, r, r * 0.9], 8, 6, R('EYE'), { emis: 0.35 }); ob.blob([x, y + r * 0.6, z - r * 0.1], [r * 1.15, r * 0.5, r], 6, 3, R('FLESH'), {}); } });
}

// =====================================================================================
// the legs: six flesh legs under the crate, the cabinet and the lamp; six little ones under the key
// =====================================================================================
const BIG: LegDef[] = [], SMALL: LegDef[] = [];
for (const [along, side] of [[0.17, 1], [0.17, -1], [0, 1], [0, -1], [-0.17, 1], [-0.17, -1]] as const) {
  const n = `g${along > 0 ? 'f' : along < 0 ? 'b' : 'm'}${side > 0 ? 'R' : 'L'}`;
  BIG.push({ seg: 0, side, along, out: 0.2, up: -0.12, reach: 0.5, fwd: along * 0.8, L1: 0.32, L2: 0.38, femur: n + 'u', tibia: n + 'd' });
  SMALL.push({ seg: 0, side, along: along * 0.3, out: 0.02, up: -0.01, reach: 0.09, fwd: along * 0.3, L1: 0.06, L2: 0.07, femur: 's' + n + 'u', tibia: 's' + n + 'd' });
}
/** the chair's own four legs (they grow knees): hip corner, its outward yaw */
const CHAIR_LEGS: [number, number][] = [[0.19, 0.17], [-0.19, 0.17], [0.19, -0.17], [-0.19, -0.17]];
const CL1 = 0.2, CL2 = 0.18, CHIP = CL1 + CL2;

// =====================================================================================
// the rig: all five guises built, one shown
// =====================================================================================
let SHADOW_MAT: THREE.MeshBasicMaterial | null = null;
function shadowMat() {
  if (SHADOW_MAT) return SHADOW_MAT;
  // the wrong shadow: the shape of the thing with a fringe of legs and a jagged edge where the mouth is
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const x = cv.getContext('2d')!;
  x.fillStyle = '#000';
  x.beginPath(); x.ellipse(32, 34, 17, 13, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#000'; x.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3, r0 = 14, r1 = 27 + (i % 2) * 3;
    x.lineWidth = 3 - (i % 2);
    x.beginPath(); x.moveTo(32 + Math.cos(a) * r0, 34 + Math.sin(a) * r0 * 0.8);
    x.quadraticCurveTo(32 + Math.cos(a + 0.25) * (r1 + 4), 34 + Math.sin(a + 0.25) * r1 * 0.8 - 6, 32 + Math.cos(a + 0.1) * r1, 34 + Math.sin(a + 0.1) * r1 * 0.8);
    x.stroke();
  }
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(20 + i * 4, 22); x.lineTo(22 + i * 4, 27); x.lineTo(24 + i * 4, 22); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  SHADOW_MAT = new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
  return SHADOW_MAT;
}

function buildMimic(): Rig {
  const rig = newRig(0.8);
  const B = rig.body;
  const G0: Record<Guise, THREE.Group> = {} as any;
  for (const g of GUISES) { const o = new THREE.Group(); o.name = 'g_' + g; B.add(o); rig.parts['g_' + g] = o; G0[g] = o; o.visible = false; }
  // ---------------------------------------------------------------- the crate
  {
    const W = 0.62, H = 0.5, D = 0.5, T = 0.03;
    bpart(rig, 'crateBox', G0.crate, [0, 0, 0], PG, 'crateBox', (ob) => {
      box6(ob, [0, H / 2, 0], [W, H, D], R('PLANK'), { skip: [4] });
      box6(ob, [0, H / 2 + 0.01, 0], [W - T * 2, H - 0.02, D - T * 2], R('FLESH'), { inward: true, skip: [4] });
      // the rim between the boards and the lining
      for (const [a, b, c, d] of [[[-W / 2, H, D / 2], [W / 2, H, D / 2], [W / 2 - T, H, D / 2 - T], [-W / 2 + T, H, D / 2 - T]], [[W / 2, H, -D / 2], [-W / 2, H, -D / 2], [-W / 2 + T, H, -D / 2 + T], [W / 2 - T, H, -D / 2 + T]], [[W / 2, H, D / 2], [W / 2, H, -D / 2], [W / 2 - T, H, -D / 2 + T], [W / 2 - T, H, D / 2 - T]], [[-W / 2, H, -D / 2], [-W / 2, H, D / 2], [-W / 2 + T, H, D / 2 - T], [-W / 2 + T, H, -D / 2 + T]]] as V3[][]) ob.quad([a, b, c, d] as [V3, V3, V3, V3], R('GUM'));
      // battens: corners and bands, nail heads
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box6(ob, [sx * (W / 2 - 0.02), H / 2, sz * (D / 2 + 0.006)], [0.05, H, 0.014], R('PLANK'), { col: 0.82 });
      for (const y of [0.04, H - 0.04]) { box6(ob, [0, y, D / 2 + 0.008], [W - 0.1, 0.05, 0.016], R('PLANK'), { col: 0.86 }); box6(ob, [0, y, -D / 2 - 0.008], [W - 0.1, 0.05, 0.016], R('PLANK'), { col: 0.86 }); }
      for (const sx of [-1, 1]) for (const y of [0.04, H - 0.04]) for (const z of [-0.14, 0.14]) box6(ob, [sx * (W / 2 + 0.002), y, z], [0.008, 0.012, 0.012], R('IRON'));
      box6(ob, [0, 0.02, 0], [W - 0.08, 0.02, D - 0.08], R('THROAT'), { col: 0.9 });
      // the lower jaw: teeth along the inside of the rim, a gum ridge, a throat in the floor
      teeth(ob, [-W / 2 + 0.05, H - 0.06, D / 2 - T - 0.01], [W / 2 - 0.05, H - 0.06, D / 2 - T - 0.01], 11, [0, 1, -0.15], 0.07, 0.016);
      for (const s of [-1, 1]) teeth(ob, [s * (W / 2 - T - 0.01), H - 0.06, D / 2 - 0.06], [s * (W / 2 - T - 0.01), H - 0.06, -D / 2 + 0.08], 7, [-s * 0.15, 1, 0], 0.06, 0.014);
      ob.blob([0, 0.08, -0.05], [0.16, 0.05, 0.14], 10, 5, R('PALATE'), {});
    });
    const lid = bpart(rig, 'crateLid', G0.crate, [0, H, -D / 2], PG, 'crateLid', (ob) => {
      box6(ob, [0, 0.016, D / 2], [W + 0.01, 0.032, D + 0.01], R('PLANK'));
      for (const z of [0.08, D - 0.08]) box6(ob, [0, 0.04, z], [W - 0.04, 0.016, 0.06], R('PLANK'), { col: 0.82 });
      box6(ob, [0, 0.04, D / 2], [0.06, 0.016, D - 0.16], R('PLANK'), { col: 0.78 });
      for (const sx of [-0.26, 0.26]) for (const z of [0.08, D - 0.08]) box6(ob, [sx, 0.05, z], [0.012, 0.006, 0.012], R('IRON'));
      ob.quad([[-W / 2 + T, -0.001, T], [W / 2 - T, -0.001, T], [W / 2 - T, -0.001, D - T], [-W / 2 + T, -0.001, D - T]], R('PALATE'));
      teeth(ob, [-W / 2 + 0.05, -0.001, D - T - 0.012], [W / 2 - 0.05, -0.001, D - T - 0.012], 12, [0, -1, -0.1], 0.075, 0.016);
      for (const s of [-1, 1]) teeth(ob, [s * (W / 2 - T - 0.012), -0.001, D - 0.06], [s * (W / 2 - T - 0.012), -0.001, 0.08], 6, [-s * 0.1, -1, 0], 0.06, 0.014);
    });
    void lid;
    const m = new THREE.Group(); m.position.set(0, 0.16, 0); G0.crate.add(m); rig.parts.crateMaw = m;
    tongue(rig, 'crate', m, [0, 0, -0.08], 1);
    eyes(rig, 'crateEyes', m, [0, 0.12, -0.16], [[-0.1, 0, 0, 0.035], [0.1, 0, 0, 0.035], [0, 0.04, -0.02, 0.028]]);
  }
  // ---------------------------------------------------------------- the cabinet
  {
    const W = 0.72, H = 1.3, D = 0.44, T = 0.03, Y0 = 0.08, DH = 1.12;
    bpart(rig, 'cabBody', G0.cabinet, [0, 0, 0], PG, 'cabBody', (ob) => {
      box6(ob, [0, H / 2, 0], [W, H, D], R('CABW'), { skip: [0] });
      box6(ob, [0, Y0 + DH / 2, -0.005], [W - T * 2, DH, D - 0.02], R('FLESH'), { inward: true, skip: [0] });
      // the face frame round the opening, a cornice, a plinth
      box6(ob, [0, H - 0.05, D / 2], [W, 0.1, 0.02], R('CABW'));
      box6(ob, [0, 0.04, D / 2], [W, 0.08, 0.02], R('CABW'), { col: 0.8 });
      for (const s of [-1, 1]) box6(ob, [s * (W / 2 - T / 2), H / 2, D / 2], [T, H, 0.02], R('CABW'));
      box6(ob, [0, H + 0.025, 0.01], [W + 0.06, 0.05, D + 0.06], R('CABW'), { col: 1.08 });
      box6(ob, [0, H + 0.06, 0.005], [W + 0.03, 0.02, D + 0.04], R('CABW'), { col: 0.9 });
      // the inside: two shelves are two rows of jaws, the palate on the back wall, the gullet behind the lower shelf
      for (const y of [0.48, 0.86]) {
        box6(ob, [0, y, 0], [W - T * 2, 0.04, D - 0.06], R('GUM'));
        teeth(ob, [-W / 2 + 0.06, y + 0.02, D / 2 - 0.05], [W / 2 - 0.06, y + 0.02, D / 2 - 0.05], 10, [0, 1, 0.1], 0.07, 0.015);
        teeth(ob, [-W / 2 + 0.06, y - 0.02, D / 2 - 0.05], [W / 2 - 0.06, y - 0.02, D / 2 - 0.05], 10, [0, -1, 0.1], 0.07, 0.015);
      }
      ob.quad([[-W / 2 + T, Y0 + 0.02, -D / 2 + 0.012], [W / 2 - T, Y0 + 0.02, -D / 2 + 0.012], [W / 2 - T, Y0 + DH - 0.02, -D / 2 + 0.012], [-W / 2 + T, Y0 + DH - 0.02, -D / 2 + 0.012]], R('PALATE'));
      ob.quad([[-0.12, 0.2, -D / 2 + 0.016], [0.12, 0.2, -D / 2 + 0.016], [0.12, 0.42, -D / 2 + 0.016], [-0.12, 0.42, -D / 2 + 0.016]], R('THROAT'));
    });
    for (const s of [-1, 1]) {
      const n = s < 0 ? 'cabDoorL' : 'cabDoorR', w = W / 2 - T;
      bpart(rig, n, G0.cabinet, [s * (W / 2 - T), Y0, D / 2 + 0.012], PG, n, (ob) => {
        const x0 = 0, x1 = -s * w, cx = (x0 + x1) / 2;
        box6(ob, [cx, DH / 2, 0], [w, DH, 0.022], R('CABW'));
        box6(ob, [cx, DH / 2, 0.012], [w - 0.07, DH - 0.12, 0.008], R('CABW'), { col: 1.06 });
        box6(ob, [x1 + s * 0.04, DH * 0.52, 0.026], [0.026, 0.026, 0.018], R('BRASS'));
        for (const y of [0.12, DH - 0.12]) box6(ob, [x0 - s * 0.006, y, 0.012], [0.012, 0.06, 0.008], R('BRASS'));
        ob.quad([[x1, 0.02, -0.0115], [x0, 0.02, -0.0115], [x0, DH - 0.02, -0.0115], [x1, DH - 0.02, -0.0115]].map((p) => (s < 0 ? p : [p[0], p[1], p[2]])) as [V3, V3, V3, V3], R('FLESH'));
        ob.quad([[x0, 0.02, -0.0115], [x1, 0.02, -0.0115], [x1, DH - 0.02, -0.0115], [x0, DH - 0.02, -0.0115]] as [V3, V3, V3, V3], R('FLESH'));
        teeth(ob, [x1 + s * 0.012, 0.08, -0.012], [x1 + s * 0.012, DH - 0.08, -0.012], 13, [-s, 0, -0.2], 0.075, 0.016);
      });
    }
    const m = new THREE.Group(); m.position.set(0, 0.5, -0.05); G0.cabinet.add(m); rig.parts.cabMaw = m;
    tongue(rig, 'cab', m, [0, 0, -0.1], 1.25);
    eyes(rig, 'cabEyes', G0.cabinet, [0, 1.06, -0.12], [[-0.14, 0, 0, 0.05], [0.14, 0, 0, 0.05], [0, 0.03, 0.01, 0.065], [-0.24, -0.06, -0.02, 0.03], [0.24, -0.06, -0.02, 0.03]]);
  }
  // ---------------------------------------------------------------- the chair
  {
    const SW = 0.44, SD = 0.42, AY = 0.38;
    const chair = new THREE.Group(); chair.name = 'chairBody'; G0.chair.add(chair); rig.parts.chairBody = chair;
    bpart(rig, 'chairBox', chair, [0, 0, 0], PG, 'chairBox', (ob) => {
      for (const s of [-1, 1]) { box6(ob, [0, AY + 0.04, s * (SD / 2 - 0.012)], [SW - 0.04, 0.08, 0.024], R('WOOD')); box6(ob, [s * (SW / 2 - 0.032), AY + 0.04, 0], [0.024, 0.08, SD - 0.04], R('WOOD')); }
      box6(ob, [0, AY + 0.045, 0], [SW - 0.1, 0.07, SD - 0.07], R('FLESH'), { inward: true, skip: [4] });
      teeth(ob, [-SW / 2 + 0.07, AY + 0.07, SD / 2 - 0.04], [SW / 2 - 0.07, AY + 0.07, SD / 2 - 0.04], 8, [0, 1, -0.1], 0.055, 0.013);
      for (const s of [-1, 1]) teeth(ob, [s * (SW / 2 - 0.05), AY + 0.07, SD / 2 - 0.07], [s * (SW / 2 - 0.05), AY + 0.07, -SD / 2 + 0.06], 6, [-s * 0.1, 1, 0], 0.05, 0.012);
      box6(ob, [0, AY + 0.012, 0], [SW - 0.12, 0.004, SD - 0.1], R('THROAT'));
      // the corner blocks the legs hang from
      for (const [x, z] of CHAIR_LEGS) box6(ob, [x, AY + 0.03, z], [0.05, 0.06, 0.05], R('WOOD'), { col: 0.9 });
    });
    bpart(rig, 'chairTop', chair, [0, AY + 0.08, -SD / 2], PG, 'chairTop', (ob) => {
      box6(ob, [0, 0.016, SD / 2], [SW + 0.02, 0.032, SD + 0.02], R('WOOD'));
      box6(ob, [0, 0.034, SD / 2 + 0.02], [SW - 0.08, 0.004, SD - 0.12], R('WOOD'), { col: 1.1 });
      for (const s of [-1, 1]) box6(ob, [s * (SW / 2 - 0.02), 0.27, 0.012], [0.036, 0.5, 0.036], R('WOOD'));
      box6(ob, [0, 0.5, 0.012], [SW, 0.08, 0.032], R('WOOD'));
      box6(ob, [0, 0.3, 0.012], [SW - 0.06, 0.03, 0.024], R('WOOD'), { col: 0.9 });
      for (const x of [-0.1, 0, 0.1]) box6(ob, [x, 0.4, 0.012], [0.04, 0.18, 0.018], R('WOOD'), { col: 0.95 });
      ob.quad([[-SW / 2 + 0.03, -0.001, 0.03], [SW / 2 - 0.03, -0.001, 0.03], [SW / 2 - 0.03, -0.001, SD - 0.03], [-SW / 2 + 0.03, -0.001, SD - 0.03]], R('PALATE'));
      teeth(ob, [-SW / 2 + 0.07, -0.001, SD - 0.045], [SW / 2 - 0.07, -0.001, SD - 0.045], 9, [0, -1, -0.1], 0.06, 0.013);
    });
    CHAIR_LEGS.forEach(([x, z], i) => {
      const hip = new THREE.Group(); hip.position.set(x, AY, z); hip.rotation.y = Math.atan2(-z, x); chair.add(hip); rig.parts['chairHip' + i] = hip;
      const up = bpart(rig, 'chairLegU' + i, hip, [0, 0, 0], PG, 'chairLegU', (ob) => { ob.tube([[0, 0, 0], [0, -CL1 * 0.5, 0], [0, -CL1, 0]], [0.02, 0.017, 0.019], 6, R('WOOD'), { start: 'flat', end: 'flat', up: [1, 0, 0] }); ob.blob([0, -CL1, 0], [0.024, 0.02, 0.024], 6, 4, R('LEG'), {}); });
      bpart(rig, 'chairLegD' + i, up, [0, -CL1, 0], PG, 'chairLegD', (ob) => { ob.tube([[0, 0, 0], [0, -CL2 * 0.5, 0], [0, -CL2, 0]], [0.018, 0.016, 0.012], 6, R('WOOD'), { start: 'flat', end: 'flat', up: [1, 0, 0] }); });
    });
    const m = new THREE.Group(); m.position.set(0, AY + 0.04, -0.05); chair.add(m); rig.parts.chairMaw = m;
    tongue(rig, 'chair', m, [0, 0, -0.06], 0.8);
    eyes(rig, 'chairEyes', chair, [0, AY + 0.07, -0.12], [[-0.08, 0, 0, 0.028], [0.08, 0, 0, 0.028]]);
  }
  // ---------------------------------------------------------------- the lamp
  {
    bpart(rig, 'lampBase', G0.lamp, [0, 0, 0], PG, 'lampBase', (ob) => { ob.loft([[0, 0.17], [0.012, 0.172], [0.03, 0.15], [0.05, 0.06], [0.06, 0.03]].map(([y, r], k) => ({ pts: Array.from({ length: 13 }, (_, j) => [Math.cos(j / 12 * Math.PI * 2) * r, y, Math.sin(j / 12 * Math.PI * 2) * r] as V3), v: k / 4 })), R('BRASS'), { start: 'flat', end: 'flat' }); });
    const p1 = bpart(rig, 'lampP1', G0.lamp, [0, 0.06, 0], PG, 'lampPole', (ob) => ob.tube([[0, 0, 0], [0, 0.2, 0], [0, 0.4, 0]], [0.013, 0.012, 0.013], 6, R('POLE'), { up: [1, 0, 0] }));
    const p2 = bpart(rig, 'lampP2', p1, [0, 0.4, 0], PG, 'lampPole', (ob) => ob.tube([[0, 0, 0], [0, 0.2, 0], [0, 0.4, 0]], [0.013, 0.012, 0.013], 6, R('POLE'), { up: [1, 0, 0] }));
    const p3 = bpart(rig, 'lampP3', p2, [0, 0.4, 0], PG, 'lampPole3', (ob) => { ob.tube([[0, 0, 0], [0, 0.21, 0], [0, 0.42, 0]], [0.013, 0.012, 0.012], 6, R('POLE'), { up: [1, 0, 0] }); for (const y of [0, 0.4]) ob.blob([0, y, 0], [0.02, 0.012, 0.02], 8, 3, R('BRASS'), {}); });
    const head = new THREE.Group(); head.name = 'lampHead'; head.position.set(0, 0.42, 0); p3.add(head); rig.parts.lampHead = head;
    bpart(rig, 'lampHub', head, [0, 0, 0], PG, 'lampHub', (ob) => {
      ob.blob([0, 0.02, 0], [0.04, 0.03, 0.04], 8, 4, R('BRASS'), {});
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ob.tube([[0, 0.02, 0], [Math.cos(a) * 0.15, 0.24, Math.sin(a) * 0.15]], [0.003, 0.003], 3, R('IRON'), {}); }
    });
    // the throat inside the shade: a cone of gum ringed with teeth
    bpart(rig, 'lampThroat', head, [0, 0, 0], PG, 'lampThroat', (ob) => {
      ob.loft([[0.24, 0.2], [0.1, 0.14], [0.02, 0.06]].map(([y, r], k) => ({ pts: Array.from({ length: 13 }, (_, j) => [Math.cos(-j / 12 * Math.PI * 2) * r, y - 0.26, Math.sin(-j / 12 * Math.PI * 2) * r] as V3), v: k / 2 })), R('GUM'), { start: null, end: 'pole' });
      for (const [y, r, n] of [[-0.24, 0.19, 14], [-0.16, 0.15, 11], [-0.08, 0.1, 8]] as const) for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; ob.cone([Math.cos(a) * r, y, Math.sin(a) * r], [-Math.cos(a), 0.6, -Math.sin(a)], 0.012, 0.05 + (j % 2) * 0.015, 4, R('TOOTH')); }
    });
    bpart(rig, 'lampBulb', head, [0, 0.02, 0], PG, 'lampBulb', (ob) => ob.blob([0, -0.06, 0], [0.045, 0.06, 0.045], 8, 6, R('BULB'), { emis: 1 }));
    bpart(rig, 'lampEye', head, [0, -0.04, 0], PG, 'lampEye', (ob) => { ob.blob([0, 0, 0], [0.07, 0.07, 0.07], 10, 8, R('EYE'), { emis: 0.6, rot: [L, 0, 0] }); });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const piv = new THREE.Group(); piv.position.set(0, 0.24, 0); piv.rotation.y = -a + L; head.add(piv);
      bpart(rig, 'lampPetal' + k, piv, [0, 0, 0.15], PG, 'lampPetal', (ob) => {
        const tw = 0.078, bw = 0.135, bz = 0.105, by = -0.29;
        ob.quad([[-bw, by, bz], [bw, by, bz], [tw, 0, 0], [-tw, 0, 0]], R('SHADE'));
        ob.quad([[bw, by, bz - 0.006], [-bw, by, bz - 0.006], [-tw, 0, -0.006], [tw, 0, -0.006]], R('FLESH'));
        teeth(ob, [-bw + 0.02, by + 0.01, bz - 0.01], [bw - 0.02, by + 0.01, bz - 0.01], 5, [0, 0.5, -1], 0.05, 0.012);
      });
    }
    rig.parts.lampMaw = head;
  }
  // ---------------------------------------------------------------- the key (and every hatchling)
  {
    const k = new THREE.Group(); k.name = 'keyBody'; G0.key.add(k); rig.parts.keyBody = k;
    for (const s of [-1, 1]) {
      bpart(rig, s < 0 ? 'keyJawL' : 'keyJawR', k, [s * 0.004, 0.012, -0.06], PG, 'keyJaw' + s, (ob) => {
        const pts: V3[] = [];
        for (let i = 0; i <= 8; i++) { const a = -L + (i / 8) * Math.PI; pts.push([s * Math.cos(a) * 0.045, 0, -0.045 + Math.sin(a) * 0.045]); }
        ob.tube(pts, pts.map(() => 0.011), 6, R('KEY'), { start: 'flat', end: 'flat' });
        teeth(ob, [s * 0.03, 0, -0.07], [s * 0.03, 0, -0.02], 4, [-s, 0.2, 0], 0.014, 0.005);
      });
    }
    bpart(rig, 'keyShaft', k, [0, 0.012, -0.012], PG, 'keyShaft', (ob) => {
      ob.tube([[0, 0, 0], [0, 0, 0.08], [0, 0, 0.16]], [0.009, 0.008, 0.008], 6, R('KEY'), { start: 'flat', end: 'flat' });
      for (const [z, h] of [[0.13, 0.03], [0.145, 0.02], [0.155, 0.035]]) box6(ob, [0.016, 0, z], [h, 0.008, 0.008], R('KEY'));
      box6(ob, [0, 0, 0.005], [0.03, 0.014, 0.012], R('KEY'), { col: 0.9 });
    });
    bpart(rig, 'keyMouth', k, [0, 0.012, -0.1], PG, 'keyMouth', (ob) => { ob.blob([0, 0, 0], [0.03, 0.02, 0.035], 8, 5, R('FLESH'), {}); ob.blob([0, 0.002, 0.02], [0.018, 0.008, 0.016], 6, 3, R('TONGUE'), {}); });
    eyes(rig, 'keyEyes', k, [0, 0.03, -0.1], [[-0.02, 0, 0, 0.011], [0.02, 0, 0, 0.011]]);
  }
  // ---------------------------------------------------------------- legs (root space: the crawler kit places them)
  for (const d of BIG) {
    bpart(rig, d.femur, rig.root, [0, 0, 0], PG, 'bigU', (ob) => { ob.tube([[0, 0, 0], [0, 0.02, d.L1 * 0.5], [0, 0, d.L1]], [0.028, 0.024, 0.02], 6, R('LEG'), { start: 'pole', end: 'pole' }); });
    bpart(rig, d.tibia, rig.root, [0, 0, 0], PG, 'bigD', (ob) => { ob.tube([[0, 0, 0], [0, -0.01, d.L2 * 0.6], [0, 0, d.L2]], [0.02, 0.014, 0.004], 6, R('LEG'), { start: 'pole', end: 'pole' }); ob.cone([0, 0, d.L2 * 0.85], [0, -0.3, 1], 0.008, 0.05, 4, R('TOOTH')); });
  }
  for (const d of SMALL) {
    bpart(rig, d.femur, rig.root, [0, 0, 0], PG, 'smallU', (ob) => { ob.tube([[0, 0, 0], [0, 0.004, d.L1 * 0.5], [0, 0, d.L1]], [0.005, 0.004, 0.0035], 4, R('KEY'), { start: 'pole', end: 'pole' }); });
    bpart(rig, d.tibia, rig.root, [0, 0, 0], PG, 'smallD', (ob) => { ob.tube([[0, 0, 0], [0, -0.002, d.L2 * 0.6], [0, 0, d.L2]], [0.0035, 0.003, 0.001], 4, R('LEG'), { start: 'pole', end: 'pole' }); });
  }
  // ---------------------------------------------------------------- the wrong shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat());
  sh.rotation.x = -L; sh.position.set(0.1, 0.012, -0.06); sh.renderOrder = 1; sh.name = 'wrongShadow';
  B.add(sh); rig.parts.wrongShadow = sh;
  rig.eyes = [];
  return rig;
}

// =====================================================================================
// the animation: the disguise breathes; the unfolding; the bite
// =====================================================================================
const _f: Frame[] = [newFrame()];
const SH_SIZE: Record<Guise, [number, number]> = { crate: [0.95, 0.85], cabinet: [1.05, 0.8], chair: [0.85, 0.8], lamp: [0.75, 0.75], key: [0.32, 0.26] };
function animateMimic(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.04);
  const n = netOf(c), ud = rig.root.userData as Record<string, any>, P = rig.parts;
  const g = guiseOf(c);
  c.mem.guiseName = GUISE_NAME[g];
  if (ud.g !== g) { ud.g = g; for (const k of GUISES) P['g_' + k].visible = k === g; ud.st = null; }
  const f = fxPoll(rig, c);
  if (f?.key === 'unfold') {
    const pre: Record<Guise, [string, string]> = { crate: ['wood_creak', 'craft_crack'], cabinet: ['cabinet', 'wood_creak'], chair: ['still_creak', 'craft_crack'], lamp: ['metal_clank', 'glass_clink'], key: ['tc_squish', 'metal_clank'] };
    const small = g === 'key';
    playAt(pre[g][0], c, small ? 0.4 : 0.8, 12, small ? 1.6 : 0.9); playAt(pre[g][1], c, small ? 0.3 : 0.7, 12, small ? 1.8 : 1);
    playAt('gore_tear', c, small ? 0.35 : 0.75, 12, small ? 1.6 : 0.9); playAt('bh_squelch', c, 0.7, 10, small ? 1.6 : 0.85);
    setTimeout(() => { playAt('mimic_call', c, small ? 0.4 : 0.9, 16, small ? 1.7 : 0.9); playAt('stammer_unfold', c, small ? 0.3 : 0.7, 14, small ? 1.6 : 0.8); }, 220);
    ud.unfoldT = t;
  } else if (f?.key === 'fold') { playAt('bh_gulp', c, 0.4, 8, g === 'key' ? 1.6 : 0.8); playAt(g === 'cabinet' ? 'cabinet' : 'wood_hit', c, 0.4, 8, 1.1); }
  const disguised = c.state === 'disguised' && !c.dead;
  const target = c.dead ? 0.75 : disguised ? 0 : 1;
  ud.open = (ud.open ?? target) + (target - (ud.open ?? target)) * damp(disguised ? 2.5 : 7, dt);
  const o = ud.open;
  // the unfolding: a shudder first, then it splits; the bite snaps the jaws shut and open again
  const ut = ud.unfoldT !== undefined ? t - ud.unfoldT : 9;
  const shud = ut < 0.5 ? Math.sin(ut * 70) * (0.5 - ut) * 0.06 : 0;
  const atk = c.attackPhase > 0 ? 1 : 0;
  ud.atk = (ud.atk ?? 0) + (atk - (ud.atk ?? 0)) * damp(atk ? 30 : 6, dt);
  const snap = ud.atk;
  const jaw = Math.max(0, o * (1 - snap * 0.85));
  // breathing: a breath every few seconds in disguise (the lid lifts, the doors part), panting out
  const br = disguised ? Math.max(0, Math.sin(t * 1.1 + (c.id.charCodeAt(0) % 7))) ** 6 : 0.5 + 0.5 * Math.sin(t * 7);
  const B = rig.body;
  B.position.set(shud, 0, 0); B.rotation.set(0, 0, shud * 2);
  B.scale.y = B.scale.x * (1 + br * (disguised ? 0.008 : 0.02));
  const moving = c.speed > 0.15 && !disguised;
  const wob = moving ? Math.sin(t * 14) : 0;
  // legs: hidden folded in disguise, walking when out
  const legsOn = o > 0.2 || c.dead;
  const big = g === 'crate' || g === 'cabinet' || g === 'lamp';
  const ride = g === 'cabinet' ? 0.2 + o * 0.12 : g === 'lamp' ? 0.16 + o * 0.08 : g === 'crate' ? 0.18 + o * 0.1 : 0.04 + o * 0.03;
  const lift = big ? o * (g === 'cabinet' ? 0.1 : 0.12) : g === 'key' ? o * 0.045 : 0;
  for (const d of BIG) { P[d.femur].visible = big && legsOn; P[d.tibia].visible = big && legsOn; }
  for (const d of SMALL) { P[d.femur].visible = g === 'key' && legsOn; P[d.tibia].visible = g === 'key' && legsOn; }
  if ((big || g === 'key') && legsOn) {
    const defs = big ? BIG : SMALL;
    const F = _f[0];
    F.p.set(c.x, c.y + ride, c.z); F.f.set(Math.cos(c.facing), 0, Math.sin(c.facing)); F.u.set(0, 1, 0); F.r.crossVectors(F.u, F.f).normalize(); F.ride = ride;
    if (!ud.st || ud.stBig !== big) { ud.st = defs.map(newLegState); ud.nb = legNeighbours(defs); ud.stBig = big; }
    updateLegs(rig.root, P, defs, ud.st, ud.nb, _f, dt, { vx: Math.cos(c.facing) * c.speed, vy: 0, vz: Math.sin(c.facing) * c.speed, speed: c.speed, stepDist: big ? 0.28 : 0.05, lift: big ? 0.1 : 0.02, splay: 1.2, curl: (1 - o) * 0.4 + (c.dead ? 0.3 : 0) });
  }
  // the wrong shadow: in disguise only, its legs twitching
  const sh = P.wrongShadow as THREE.Mesh, [sw, sd] = SH_SIZE[g];
  sh.visible = o < 0.4 && !c.dead;
  sh.scale.set(sw * (1 + Math.sin(t * 2.3) * 0.03), sd * (1 + Math.sin(t * 1.7 + 1) * 0.04), 1);
  // the tongue (every guise but the key): coiled in, lolling and lashing out
  const tongueOn = (pre: string, k: number) => {
    for (let i = 0; i < 3; i++) {
      const s = P[`${pre}T${i}`]; if (!s) continue;
      s.visible = o > 0.3;
      s.rotation.set(lerp(1.2, -0.25 + Math.sin(t * 3 + i) * 0.25 - snap * 0.3, o) * (i === 0 ? 1 : 0.6), Math.sin(t * 2.2 + i * 1.3) * 0.35 * o, 0);
      s.scale.setScalar(lerp(0.3, 1 + snap * 0.6 * k, o));
    }
  };
  const eyesOn = (name: string) => { const e = P[name]; if (e) { e.visible = o > 0.25; e.scale.setScalar(Math.max(0.01, o)); } };
  if (g === 'crate') {
    B.position.y = lift + wob * 0.01;
    P.crateLid.rotation.x = -(jaw * 1.75) - br * 0.05 - (disguised ? 0 : Math.sin(t * 5) * 0.06 * o);
    tongueOn('crate', 1); eyesOn('crateEyes');
    P.crateMaw.position.y = 0.16 + o * 0.2;
  } else if (g === 'cabinet') {
    B.position.y = lift + wob * 0.012;
    B.rotation.x = moving ? Math.sin(t * 7) * 0.03 : 0;
    P.cabDoorL.rotation.y = -(jaw * 1.55) - br * 0.04 - Math.sin(t * 4) * 0.05 * o;
    P.cabDoorR.rotation.y = jaw * 1.55 + br * 0.04 + Math.sin(t * 4 + 1) * 0.05 * o;
    tongueOn('cab', 1.4); eyesOn('cabEyes');
    P.cabMaw.position.z = -0.05 + o * 0.12;
  } else if (g === 'chair') {
    // the legs grow knees: hips out, shins back under, the seat comes down onto them
    const a1 = 0.95 * o, a2base = -1.55 * o;
    let hy = 0;
    for (let i = 0; i < 4; i++) {
      const ph = moving ? Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.3 : 0;
      const u = a1 + ph * o, d2 = a2base - ph * 0.6 * o;
      P['chairLegU' + i].rotation.set(0, 0, u);
      P['chairLegD' + i].rotation.set(0, 0, d2);
      hy += CL1 * Math.cos(u) + CL2 * Math.cos(u + d2);
    }
    hy /= 4;
    P.chairBody.position.y = hy - CHIP + (c.dead ? -0.05 : 0);
    P.chairTop.rotation.x = -(jaw * 1.25) - br * 0.03;
    tongueOn('chair', 0.9); eyesOn('chairEyes');
  } else if (g === 'lamp') {
    B.position.y = lift;
    P.lampBase.scale.setScalar(1 - o * 0.45);
    // the pole becomes a neck: it bends the head over and down at you
    const lunge = snap;
    // a hooked neck: the pole leans out over you and the head turns over so the opened shade faces you
    P.lampP1.rotation.set(0.25 * o + wob * 0.03, 0, 0);
    P.lampP2.rotation.set(0.5 * o + lunge * 0.3, 0, Math.sin(t * 1.3) * 0.08 * o);
    P.lampP3.rotation.set(0.5 * o + lunge * 0.35, 0, Math.sin(t * 1.7) * 0.1 * o);
    P.lampHead.rotation.set(-2.6 * o, 0, 0);
    for (let k = 0; k < 6; k++) P['lampPetal' + k].rotation.set(-(jaw * 1.15) - (disguised ? br * 0.02 : Math.sin(t * 6 + k) * 0.06 * o), 0, 0);
    P.lampThroat.visible = o > 0.1;
    P.lampBulb.visible = o < 0.5;
    P.lampEye.visible = o >= 0.5;
    P.lampEye.rotation.set(Math.sin(t * 2) * 0.3, Math.sin(t * 1.4) * 0.5, 0);
  } else {
    B.position.y = lift;
    P.keyBody.rotation.x = -o * 0.35;
    P.keyJawL.rotation.y = jaw * 0.7; P.keyJawR.rotation.y = -jaw * 0.7;
    P.keyShaft.rotation.set(-o * 0.6 + Math.sin(t * 6) * 0.15 * o, Math.sin(t * 4) * 0.3 * o, 0);
    P.keyMouth.visible = o > 0.2; eyesOn('keyEyes');
  }
  if (c.dead || !live()) return;
  // up close: something wet moves inside it
  const p = localIn(c);
  if (p && disguised) {
    const d = dist(p, c);
    if (d < 2.2 && t > (ud.wetT ?? 0)) { ud.wetT = t + 3.5 + Math.random() * 3; playAt(Math.random() < 0.5 ? 'bh_squelch' : 'breath', c, g === 'key' ? 0.08 : 0.14, 3, g === 'key' ? 1.4 : 0.6); }
  } else if (p && !disguised && dist(p, c) < 7) thinkOnce(p, 'mimic_out', ['It was the ' + GUISE_NAME[g].toLowerCase() + '. The ' + GUISE_NAME[g].toLowerCase() + ' had TEETH.', 'Furniture does not breathe. I knew that. I KNEW that.'][Math.floor(t * 0.3) % 2], 50);
  void n;
}

// =====================================================================================
// the brain
// =====================================================================================
function wallSpot(z: Zone, x0: number, z0: number, rMin: number, rMax: number, tries = 40, wall = true): { x: number; z: number; f: number } | null {
  for (let i = 0; i < tries; i++) {
    const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin);
    const x = Math.floor(x0 + Math.cos(a) * r), y = Math.floor(z0 + Math.sin(a) * r);
    if (!z.inb(x, y)) continue;
    const k = z.idx(x, y);
    if (!z.floor[k] || z.solid[k] || (z.flags[k] & TF.NOSPAWN)) continue;
    if (!wall) return { x: x + 0.5, z: y + 0.5, f: Math.random() * Math.PI * 2 };
    const solid = (xx: number, yy: number) => !z.inb(xx, yy) || !!z.solid[z.idx(xx, yy)] || !z.floor[z.idx(xx, yy)];
    if (z.wallNAt(x, y) || solid(x, y - 1)) return { x: x + 0.5, z: y + 0.32, f: L };
    if (z.wallNAt(x, y + 1) || solid(x, y + 1)) return { x: x + 0.5, z: y + 0.68, f: -L };
    if (z.wallWAt(x, y) || solid(x - 1, y)) return { x: x + 0.32, z: y + 0.5, f: 0 };
    if (z.wallWAt(x + 1, y) || solid(x + 1, y)) return { x: x + 0.68, z: y + 0.5, f: Math.PI };
  }
  return null;
}
function thinkMimic(c: Creature, dt: number): boolean {
  const z = G.getZone(c.zoneKey) as Zone, m = c.mem, n = net(c), now = G.time, cs = CS();
  const ev = pulse(c);
  const g = (n.g as Guise) || 'crate', small = g === 'key';
  m.post ||= { x: c.x, z: c.z, f: c.facing };
  const toucher = poked(c, 'touch');
  const near = () => { let b: Player | null = null, bd = 99; for (const p of playersIn(c.zoneKey)) { const d = dist(p, c); if (d < bd) { bd = d; b = p; } } return b; };
  const reveal = (p: Player | null, bite = false) => {
    c.setState('emerge'); m.emergeT = now + (small ? 0.5 : 0.85); m.huntT = now + (small ? 9 : 13); m.biteOnOpen = bite;
    fx(c, 'unfold'); bus.emit('creatureReveal', c);
    if (p) { c.targetId = p.id; ruleShown(c); }
  };
  if (c.state === 'disguised') {
    c.speed = 0; c.vx = c.vz = 0; c.x = m.post.x; c.z = m.post.z; c.facing = c.targetFacing = m.post.f;
    if (ev.hurt > 0) { reveal(near(), true); return true; }
    if (toucher) { reveal(G.players.get(toucher) ?? near(), true); return true; }
    let lingering = false;
    for (const p of playersIn(c.zoneKey)) {
      const d = dist(p, c);
      if (d < (small ? 0.55 : 1.0)) { reveal(p, true); return true; }
      if (d < (small ? 1.2 : 1.9)) lingering = true;
    }
    m.lingerT = lingering ? (m.lingerT ?? 0) + dt : Math.max(0, (m.lingerT ?? 0) - dt * 0.5);
    if (m.lingerT > (small ? 3.5 : 2.4)) { m.lingerT = 0; reveal(near(), true); }
    return true;
  }
  if (c.state === 'emerge') {
    c.speed = 0; c.vx = c.vz = 0;
    const p = c.targetId ? G.players.get(c.targetId) : null;
    if (p) c.targetFacing = angTo(c, p.x, p.z);
    if (now >= m.emergeT) {
      c.setState('chase');
      if (m.biteOnOpen && p && dist(p, c) < c.sp.attack!.range + 0.5) { c.attackT = 0; attack(c, p); }
      m.biteOnOpen = false;
    }
    return true;
  }
  if (ev.hurt > 0) m.huntT = Math.max(m.huntT ?? 0, now + 10);
  let tgt: Player | null = null, td = small ? 5 : 8;
  for (const p of playersIn(c.zoneKey)) { const d = dist(p, c); if (d < td) { td = d; tgt = p; } }
  if (tgt && now < (m.huntT ?? 0)) {
    c.targetId = tgt.id; c.setState('chase');
    cs.moveTo(c, z, tgt.x, tgt.z, c.sp.run * (small ? 0.75 : 1), dt, 0.5);
    if (td < c.sp.attack!.range + (small ? 0.05 : 0.3) && c.attackT <= 0) { c.targetFacing = angTo(c, tgt.x, tgt.z); attack(c, tgt); }
    return true;
  }
  // it loses interest: back against a wall (its own spot, or a new one if it was driven off), and it folds up
  c.targetId = null;
  if (!m.homeOk) {
    const d0 = Math.hypot(c.x - m.post.x, c.z - m.post.z);
    if (d0 > 7) { const s = wallSpot(z, c.x, c.z, 1, 5, 30, !small); if (s) m.post = s; }
    m.homeOk = 1;
  }
  if (Math.hypot(c.x - m.post.x, c.z - m.post.z) > 0.18) { c.setState('travel'); cs.moveTo(c, z, m.post.x, m.post.z, c.sp.walk, dt, 0.08); m.stillT = 0; return true; }
  c.speed = 0; c.targetFacing = m.post.f;
  m.stillT = (m.stillT ?? 0) + dt;
  if (m.stillT > 1.6) { c.setState('disguised'); fx(c, 'fold'); m.stillT = 0; m.lingerT = 0; m.homeOk = 0; }
  return true;
}
const MIMIC = def({
  key: 'mimic', name: 'Mimic', code: 'MM-36 // FAUNA, AMBUSH (FURNITURE MIMIC)', temperament: 'ambush', threat: 3,
  rule: { name: 'DO NOT TOUCH', text: 'It is a chair, a cabinet, a crate, a lamp or a key, against a wall like everything else, and it opens when you touch it (open it, sit on it, switch it on, pick it up), when you hurt it, or when you stand next to it too long. Out, it bites for a few seconds and then loses interest and folds itself up again somewhere along a wall. Its tells: it breathes, its shadow has legs, it is too clean, and up close something wet moves inside it. It lays eggs in cabinets and crates.', tell: 'That one has no dust on it. And it moved. A breath.' },
  hp: 60, walk: 1.0, run: 3.6, turn: 8, radius: 0.34, height: 0.9, sight: 6, fov: 2.8, hearing: 1.2,
  attack: { dmg: [12, 22], range: 1.0, cooldown: 1.1, kinds: ['bite', 'laceration', 'deep'], corrupt: 0.01, knock: 0.6, grab: true },
  zones: ['house', 'office', 'lobby', 'hotel', 'school', 'mall', 'lab', 'hospital', 'suburbs', 'showroom'], weight: 0, maxPerZone: 6, diet: 'meat',
  meat: [['meat_raw', 2]],
  flags: { mimic: true },
  sounds: { idle: 'breath', alert: 'mimic_call', attack: 'swivel_bite', hurt: 'creature_hurt', death: 'creature_death' },
  scan: { cls: 'Fauna / ambush (furniture mimic)', notes: ['It is the furniture: the wood is grown, the brass a crust, the shade a membrane.', 'Touch it, hurt it or stand beside it long enough and it opens and bites.', 'It breathes. Its shadow has legs. It is too clean.', 'It lays its eggs in cabinets and crates.'] },
  gore: { blood: 'dark', tint: 0x7a1828, flesh: 0xc84a58, gib: true },
  disposition: { mood: 'territorial', self: true },
  build: buildMimic, animate: animateMimic, think: thinkMimic,
});
void MIMIC;
// the hatchlings (and every key on the floor that is not a key): the same animal, small, quick to fold up again
def({
  key: 'mimic_young', name: 'Mimic Hatchling', code: 'MM-36Y // FAUNA, AMBUSH (HATCHLING)', temperament: 'ambush', threat: 1,
  rule: { name: 'DO NOT PICK IT UP', text: 'A brass key on the floor that is a Mimic hatchling. Pick it up, step on it or hurt it and its bow splits into a jaw on six legs. It bites at your ankles for a few seconds and then scuttles off and lies still again.', tell: 'That key is warm. And it is not where it was.' },
  hp: 18, walk: 0.8, run: 3.2, turn: 10, radius: 0.12, height: 0.12, sight: 4, fov: 2.8, hearing: 1,
  attack: { dmg: [3, 7], range: 0.6, cooldown: 0.8, kinds: ['bite', 'laceration'], corrupt: 0.005, knock: 0.1 },
  zones: ['house', 'office', 'lobby', 'hotel', 'school', 'mall', 'lab'], weight: 0, maxPerZone: 8, diet: 'meat',
  flags: { mimic: true },
  sounds: { idle: 'breath', alert: 'mimic_call', attack: 'swivel_bite', hurt: 'tc_squish', death: 'gore_squelch' },
  scan: { cls: 'Fauna / ambush (Mimic hatchling)', notes: ['A Mimic out of the egg: a brass key, the first shape it takes.', 'Its bow is a jaw. Six legs under the shaft.'] },
  gore: { blood: 'dark', tint: 0x7a1828, flesh: 0xc84a58, gib: true },
  disposition: { mood: 'territorial', self: true },
  build: buildMimic, animate: animateMimic, think: thinkMimic,
});
for (const key of ['mimic', 'mimic_young']) creatureMenu(key, (p, c, opts) => {
  if (c.state !== 'disguised') return;
  const [label, verb] = VERB[guiseOf(c)];
  opts.unshift({
    label, action: () => queueAt(p, c.x, c.z, new UseObjectAction(p, verb, 0.6, 'loot', () => {
      if (!CS().creatures.has(c.id) || c.dead) return;
      poke(p, c, 'touch');
    }), 1.1, false),
  });
});
for (const key of ['mimic', 'mimic_young']) onPlayerHit(key, (p) => bus.emit('think', p, ['It BIT me. The furniture bit me.', 'Teeth. It was all teeth inside.', 'Something wet and pink, and then teeth.'][Math.floor(Math.random() * 3)]));
bus.on('creatureKilled', (c: Creature) => { if (MIM.has(c?.sp?.key)) playAt('bh_crack', c, 0.6, 10, 0.8); });

// =====================================================================================
// THE CLUTCH
// =====================================================================================
const EGGS: V3[] = [[0, 0.07, 0], [0.09, 0.06, 0.03], [-0.09, 0.06, 0.02], [0.05, 0.06, -0.08], [-0.05, 0.06, -0.08], [0.02, 0.15, -0.03], [-0.12, 0.05, -0.06], [0.13, 0.05, -0.05]];
function buildClutch(): Rig {
  const rig = newRig(0.3);
  // big eggs (an ostrich's, not a hen's): the clutch has to read from the survey camera
  const body = new THREE.Group(); body.scale.setScalar(1.45); rig.body.add(body);
  bpart(rig, 'nest', body, [0, 0, 0], PG, 'nest', (ob) => {
    ob.blob([0, 0.015, -0.02], [0.24, 0.035, 0.2], 12, 5, R('NEST'), {});
    for (let i = 0; i < 14; i++) { const a = i * 0.9, r = 0.16 + (i % 3) * 0.04; ob.tube([[Math.cos(a) * r * 0.7, 0.03, Math.sin(a) * r * 0.7 - 0.02], [Math.cos(a + 0.4) * r, 0.05, Math.sin(a + 0.4) * r - 0.02], [Math.cos(a + 0.7) * (r + 0.05), 0.02, Math.sin(a + 0.7) * (r + 0.05) - 0.02]], [0.012, 0.01, 0.006], 4, R('NEST'), { start: 'pole', end: 'pole' }); }
    ob.blob([0, 0.03, -0.02], [0.2, 0.012, 0.17], 10, 3, R('SLIME'), {});
  });
  bpart(rig, 'strands', body, [0, 0, 0], PG, 'strands', (ob) => {
    for (const [x, h, zz] of [[-0.12, 0.62, -0.32], [0.1, 0.7, -0.3], [0.02, 0.5, -0.36], [-0.04, 0.85, -0.28], [0.16, 0.45, -0.34]] as const) ob.tube([[x * 0.5, 0.08, -0.04], [x * 0.8, h * 0.45, zz * 0.5], [x, h, zz]], [0.006, 0.003, 0.005], 4, R('SLIME'), { start: 'pole', end: 'pole' });
  });
  EGGS.forEach((e, i) => {
    const s = 0.85 + ((i * 37) % 10) / 30;
    bpart(rig, 'egg' + i, body, e, PG, 'egg', (ob) => { ob.blob([0, 0, 0], [0.05, 0.068, 0.05], 10, 8, R('EGG'), { emis: 0.28 }); });
    rig.parts['egg' + i].scale.setScalar(s);
    bpart(rig, 'shell' + i, body, [e[0], 0.035, e[2]], PG, 'shell', (ob) => {
      const rings = [[0, 0.02], [0.012, 0.045], [0.03, 0.05], [0.05, 0.046]] as const;
      ob.loft(rings.map(([y, r], k) => ({ pts: Array.from({ length: 11 }, (_, j) => [Math.cos(j / 10 * Math.PI * 2) * r, y + ((j % 3) === 0 && k === 3 ? 0.012 : 0), Math.sin(j / 10 * Math.PI * 2) * r] as V3), v: k / 3 })), R('EGG'), { start: 'pole', end: null, double: true });
    });
    rig.parts['shell' + i].visible = false;
  });
  rig.eyes = [];
  return rig;
}
function animateClutch(rig: Rig, c: Creature, t: number, dt: number) {
  applyLook(rig, c, PG, 0.02);
  const n = netOf(c), P = rig.parts;
  seatInBox(rig, c, dt);
  const left = n.e ?? EGGS.length, hatched = !!n.h;
  for (let i = 0; i < EGGS.length; i++) {
    const e = P['egg' + i], s = P['shell' + i];
    const on = !hatched && i < left && !c.dead;
    e.visible = on;
    s.visible = (hatched && i < Math.max(left, 4)) || (!hatched && i >= left && i < EGGS.length);
    if (on) { const k = 1 + Math.sin(t * (2.2 + i * 0.3) + i) * 0.04 + (Math.sin(t * 0.7 + i * 2) > 0.96 ? 0.08 : 0); e.scale.set(k * (0.85 + ((i * 37) % 10) / 30), (2 - k) * (0.85 + ((i * 37) % 10) / 30), k * (0.85 + ((i * 37) % 10) / 30)); e.rotation.z = Math.sin(t * 3 + i) * 0.05; }
  }
  P.strands.scale.y = ((rig as any).strandY ?? 1) * (1 + Math.sin(t * 0.8) * 0.02);
  void dt;
}
// ---- the container it was laid in, opened: the static furniture mesh is hidden (state.hideMesh) and drawn again
// here from its own geometry, cut along its front (or top), the doors (or lid) swung open on their hinges, a dark
// carcass inside, a shelf where it is tall enough; the nest sits on the shelf (or the floor of the box)
interface BoxRep { g: THREE.Group; hinges: { o: THREE.Object3D; axis: 'x' | 'y'; to: number }[]; seat: THREE.Vector3; open: number; o: TileObject; M: THREE.Matrix4; fit: number; strandY: number; strandZ: number }
const REPS = new WeakMap<Rig, BoxRep>();
const _L = new THREE.Matrix4(), _I = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
/** the triangles of a non-indexed geometry that pass `keep`, every attribute carried over */
function subGeo(g: THREE.BufferGeometry, keep: Uint8Array, want: number): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  let n = 0; for (let i = 0; i < keep.length; i++) if (keep[i] === want) n++;
  for (const [k, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const sz = a.itemSize, src = a.array as Float32Array, arr = new Float32Array(n * 3 * sz);
    let w = 0;
    for (let t = 0; t < keep.length; t++) if (keep[t] === want) { arr.set(src.subarray(t * 3 * sz, t * 3 * sz + 3 * sz), w); w += 3 * sz; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, sz));
  }
  return out;
}
/** the box's measurements from its model: the main front (or top) plane and its extent, the back, the floor */
function boxPlane(g: THREE.BufferGeometry, lid: boolean) {
  const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, T = P.count / 3;
  const hist = new Map<number, number>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const axis = lid ? 1 : 2;
  for (let t = 0; t < T; t++) {
    const nz = lid ? N.getY(t * 3) : N.getZ(t * 3);
    if (nz < 0.9) continue;
    a.fromBufferAttribute(P, t * 3); b.fromBufferAttribute(P, t * 3 + 1); c.fromBufferAttribute(P, t * 3 + 2);
    const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
    const k = Math.round(((a.getComponent(axis) + b.getComponent(axis) + c.getComponent(axis)) / 3) * 200);
    hist.set(k, (hist.get(k) ?? 0) + area);
  }
  let best = 0, plane = NaN;
  for (const [k, ar] of hist) if (ar > best) { best = ar; plane = k / 200; }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < T; t++) {
    const nz = lid ? N.getY(t * 3) : N.getZ(t * 3);
    if (nz < 0.9) continue;
    for (let j = 0; j < 3; j++) { a.fromBufferAttribute(P, t * 3 + j); if (Math.abs(a.getComponent(axis) - plane) > 0.006) continue; for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], a.getComponent(q)); hi[q] = Math.max(hi[q], a.getComponent(q)); } }
  }
  return { plane, lo, hi };
}
function buildRep(o: TileObject, z: Zone): BoxRep | null {
  const d = objDef(o.key); if (!d) return null;
  const src = objectGeometry(d, o); if (!src) return null;
  const g = src.index ? src.toNonIndexed() : src.clone();
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const lid = LID_KINDS.has(d.container?.kind ?? '');
  const pl = boxPlane(g, lid);
  if (!isFinite(pl.plane)) return null;
  const P = g.attributes.position as THREE.BufferAttribute, T = P.count / 3;
  const [xLo, yLo, zLo] = pl.lo, [xHi, yHi, zHi] = pl.hi;
  const W = xHi - xLo, two = !lid && W > 0.62, cx = (xLo + xHi) / 2;
  // 0 carcass, 1 left door / lid, 2 right door
  const keep = new Uint8Array(T);
  for (let t = 0; t < T; t++) {
    const x = (P.getX(t * 3) + P.getX(t * 3 + 1) + P.getX(t * 3 + 2)) / 3, y = (P.getY(t * 3) + P.getY(t * 3 + 1) + P.getY(t * 3 + 2)) / 3, zz = (P.getZ(t * 3) + P.getZ(t * 3 + 1) + P.getZ(t * 3 + 2)) / 3;
    if (lid) { if (y > pl.plane - 0.035 && x > xLo - 0.01 && x < xHi + 0.01 && zz > zLo - 0.01 && zz < zHi + 0.01) keep[t] = 1; }
    else if (zz > pl.plane - 0.035 && y > yLo + (yHi - yLo > 0.6 ? 0.06 : -0.005) && y < yHi + 0.005 && x > xLo - 0.01 && x < xHi + 0.01) keep[t] = two && x > cx ? 2 : 1;
  }
  const mat = worldMaterial({});
  const grp = new THREE.Group(); grp.matrixAutoUpdate = false;
  const mesh = (geo: THREE.BufferGeometry) => { if (o.tint && o.tint !== 0xffffff) { const col = geo.attributes.color as THREE.BufferAttribute, tc = new THREE.Color(o.tint); for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * tc.r, col.getY(i) * tc.g, col.getZ(i) * tc.b); } const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m; };
  grp.add(mesh(subGeo(g, keep, 0)));
  const hinges: BoxRep['hinges'] = [];
  const hinge = (want: number, px: number, py: number, pz: number, axis: 'x' | 'y', to: number) => {
    const geo = subGeo(g, keep, want); if (!(geo.attributes.position as THREE.BufferAttribute).count) return;
    geo.translate(-px, -py, -pz);
    const piv = new THREE.Group(); piv.position.set(px, py, pz); const dm = mesh(geo); dm.material = worldMaterial({ doubleSide: true }); dm.castShadow = true; piv.add(dm); grp.add(piv);
    hinges.push({ o: piv, axis, to });
  };
  // the inside: a dark carcass facing in, a shelf; the opening left clear
  const t = 0.018, sound = d.sound ?? 'wood';
  const tex = sound === 'wood' ? 'wood_dark' : sound === 'plastic' ? 'plastic_white' : 'metal_brushed';
  const inCol = sound === 'wood' ? 0x9a8068 : sound === 'plastic' ? 0xb0aca4 : 0xa4a8a8;
  const mb = new ModelBuilder().setFacets(false), sb = new ModelBuilder();
  let seat: THREE.Vector3, iw: number, idp: number, clear: number;
  if (lid) {
    const y0 = Math.max(bb.min.y, pl.plane - 0.9);
    iw = W - t * 2; idp = zHi - zLo - t * 2; clear = pl.plane - y0 - t;
    mb.box(cx, y0 + t, (zLo + zHi) / 2, iw, pl.plane - y0 - t - 0.004, idp, tex, { color: inCol, skip: ['top'] });
    seat = new THREE.Vector3(cx, y0 + t, (zLo + zHi) / 2);
    hinge(1, cx, pl.plane, zLo, 'x', -1.85);
  } else {
    const zB = bb.min.z, H = yHi - yLo;
    iw = W - t * 2; idp = pl.plane - zB - t - 0.004; clear = H - t * 2;
    const zc = (zB + t + pl.plane - 0.004) / 2;
    mb.box(cx, yLo + t, zc, iw, H - t * 2, idp, tex, { color: inCol, skip: ['south'] });
    let sy = yLo + t;
    if (H > 1.05) {
      sy = yLo + Math.min(1.0, H * 0.48);
      sb.box(cx, sy - 0.022, zc + 0.004, iw, 0.022, idp - 0.008, tex, { color: sound === 'wood' ? 0xc4a888 : 0xc8ccce });
      if (H > 1.5) sb.box(cx, Math.min(yHi - t - 0.06, sy + 0.6), zc + 0.004, iw, 0.022, idp - 0.008, tex, { color: sound === 'wood' ? 0xb49878 : 0xbcc0c2 });
      clear = Math.min(yHi - t, sy + 0.6) - sy - 0.03;
    }
    seat = new THREE.Vector3(cx, sy, zc + idp * 0.1);
    if (two) { hinge(1, xLo, 0, pl.plane, 'y', -2.55); hinge(2, xHi, 0, pl.plane, 'y', 2.55); }
    else hinge(1, xLo, 0, pl.plane, 'y', -2.45);
  }
  const inner = mb.build();
  // turn the box inside out: wound the other way, lit from inside
  const ix = inner.index!; for (let i = 0; i < ix.count; i += 3) { const b2 = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b2); }
  const nn = inner.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
  // lit, not shadowed by its own carcass: the eggs have to read from the survey camera
  const im = new THREE.Mesh(inner, mat); grp.add(im);
  if (!sb.isEmpty) { const sm = new THREE.Mesh(sb.build(), mat); sm.receiveShadow = true; grp.add(sm); }
  // the nest fits the space: no wider than the box, no deeper; the strands reach the back and up the sides
  const fit = Math.max(0.5, Math.min(1.45, (iw * 0.92) / 0.52, idp / 0.38, (clear * 0.95) / 0.26));
  return { g: grp, hinges, seat, open: 0, o, M: objectMatrix(z, o, d), fit, strandY: Math.min(1, (clear * 0.92) / (0.85 * fit)), strandZ: Math.min(1, (idp * 0.5) / (0.36 * fit)) };
}
function seatInBox(rig: Rig, c: Creature, dt: number) {
  let r = REPS.get(rig);
  if (!r) {
    const n = netOf(c), z = G.getZone?.(c.zoneKey) as Zone | undefined;
    const o = typeof n.bx === 'number' ? z?.objects.get(n.bx) : undefined;
    if (!o || !z || !o.state?.hideMesh) return;
    let b: BoxRep | null = null;
    try { b = buildRep(o, z); } catch (e) { console.error('clutch box', e); }
    if (!b) return;
    r = b; REPS.set(rig, r); rig.root.add(r.g);
  }
  const shown = !!r.o.state?.hideMesh;
  r.g.visible = shown;
  if (!shown) return;
  // the box in the rig's frame (the rig stands in front of it)
  rig.root.updateMatrix();
  _L.multiplyMatrices(_I.copy(rig.root.matrix).invert(), r.M);
  r.g.matrix.copy(_L); r.g.matrixWorldNeedsUpdate = true;
  r.open = Math.min(1, r.open + dt / 0.8);
  // the doors swing out with a little overshoot and settle
  const k = r.open >= 1 ? 1 : 1 - Math.pow(1 - r.open, 3) + Math.sin(r.open * Math.PI) * 0.06;
  for (const h of r.hinges) h.o.rotation[h.axis] = h.to * k;
  _L.decompose(_v, _q, _s);
  rig.body.position.copy(r.seat).applyMatrix4(_L);
  rig.body.quaternion.copy(_q);
  const inner = rig.body.children[0];
  if (inner) inner.scale.setScalar(r.fit);
  const st = rig.parts.strands; if (st) { st.scale.x = 1; st.scale.z = r.strandZ; }
  (rig as any).strandY = r.strandY;
}
function thinkClutch(c: Creature, dt: number): boolean {
  const m = c.mem, n = net(c);
  c.speed = 0; c.vx = c.vz = 0;
  if (m.post) { c.x = m.post.x; c.z = m.post.z; c.facing = c.targetFacing = m.post.f; }
  if (n.e === undefined) n.e = m.eggs ?? 7;
  if (n.bx === undefined && m.box) n.bx = m.box.uid;
  const crusher = poked(c, 'crush');
  if (crusher && !c.dead) { clearBox(m.box, true); playAt('gore_squelch', c, 0.8, 10, 0.9); playAt('bh_crack', c, 0.7, 10, 1.2); CS().kill(c, G.getZone(c.zoneKey) as Zone, crusher); return true; }
  const taker = poked(c, 'egg');
  if (taker && G.time - (m.takeAt ?? -9) > 0.6 && n.e > 0 && !n.h) { n.e -= 1; m.takeAt = G.time; if (n.e <= 0) { clearBox(m.box, true); CS().remove(c); return true; } }
  const hrs = G.clock?.hours ?? 0;
  if (!n.h && hrs >= (m.hatchAt ?? hrs + 10)) {
    n.h = 1; m.hatchedAt = G.time;
    playAt('gore_squelch', c, 0.6, 10, 1.3); playAt('tc_squish', c, 0.6, 10, 1.4);
    hatch(c.zoneKey, c.x, c.z, Math.min(3, Math.ceil(n.e / 2)));
    clearBox(m.box);
  }
  if (n.h && G.time - (m.hatchedAt ?? G.time) > 180) { clearBox(m.box, true); CS().remove(c); }
  void dt;
  return true;
}
const CLUTCH = def({
  key: 'mimic_clutch', name: 'Mimic Clutch', code: 'MM-36E // OVA, CLUTCH', temperament: 'hazard', threat: 0,
  rule: { name: 'CRUSH IT', text: 'A clutch of Mimic eggs in a nest at the back of a cabinet or a crate. Crush it, or take an egg first for the lab. Left alone it hatches, sooner once it has been opened to the air.', tell: 'Eggs. In a cabinet. Something in them is turning over.' },
  hp: 14, walk: 0, run: 0, turn: 0, radius: 0.32, height: 0.9, sight: 0, fov: 0.1, hearing: 0,
  zones: ['house', 'office', 'lobby', 'hotel', 'school', 'mall', 'lab'], weight: 0, maxPerZone: 4, diet: 'none',
  flags: { noCorpse: true },
  sounds: { hurt: 'tc_squish', death: 'gore_squelch' },
  scan: { cls: 'Ova / Mimic clutch', notes: ['Seven or so eggs in a nest, glued into a container with slime.', 'Each holds a hatchling already the shape of a key.', 'Opened to the air, it hatches sooner.'] },
  gore: { blood: 'pale', tint: 0xd8e0b8, flesh: 0xd0b0b0, gib: true },
  disposition: null,
  build: buildClutch, animate: animateClutch, think: thinkClutch,
});
void CLUTCH;
creatureMenu('mimic_clutch', (p, c, opts) => {
  if (netOf(c).h) return;
  opts.unshift(
    { label: 'Crush the clutch', action: () => queueAt(p, c.x, c.z, new UseObjectAction(p, 'Crush', 1.0, 'pickup', () => { if (CS().creatures.has(c.id) && !c.dead) { poke(p, c, 'crush'); bus.emit('think', p, ['They burst like grapes. Something in one of them was still moving.', 'Done. All of them. I am not looking at what was inside.'][Math.floor(Math.random() * 2)]); } }), 1.0, false) },
    { label: 'Take an egg', disabled: (netOf(c).e ?? 1) <= 0 ? 'none left' : false, action: () => queueAt(p, c.x, c.z, new UseObjectAction(p, 'Take an egg', 1.4, 'pickup', () => {
      if (!CS().creatures.has(c.id) || c.dead) return;
      const it = createItem('sample_mimic_egg');
      it.data = { src: 'mimic', q: 0.9, kind: 'tissue' };
      p.inv.add(it);
      poke(p, c, 'egg');
      bus.emit('inventoryChanged', p);
      bus.emit('think', p, ['Warm. It turned over in my hand.', 'Into the jar. The lab can have it. Quickly.'][Math.floor(Math.random() * 2)]);
      G.audio?.at?.('tc_squish', c.x, c.z, 0.4);
    }), 1.0, false) },
  );
});

// =====================================================================================
// the clutch in the container: opening it shows it first; the host lays it out and hatches it
// =====================================================================================
function boxCentre(o: TileObject): { x: number; z: number; fx: number; fz: number; d: number } {
  const d0 = objDef(o.key) ?? { w: 1, d: 1 };
  const w = d0.w ?? 1, d = d0.d ?? 1, rw = o.rot % 2 ? d : w, rd = o.rot % 2 ? w : d;
  const a = -o.rot * L;
  return { x: o.x + rw / 2, z: o.y + rd / 2, fx: Math.sin(a), fz: Math.cos(a), d: o.rot % 2 ? w : d };
}
/** the clutch is gone from the box; `close`: the box is drawn as itself again (the opened copy goes) */
function clearBox(box: { z: string; uid: number } | undefined, close = false) { if (box) op('objState', { z: box.z, uid: box.uid, patch: close ? { clutch: null, hideMesh: 0 } : { clutch: null } }); }
/** host: a box drawn open with no clutch left in front of it is drawn closed again (a lost creature, a reload) */
function healBoxes(zk: string) {
  const z = G.zones.get(zk) as Zone | undefined; if (!z) return;
  for (const o of z.objects.values()) {
    if (!o.state?.hideMesh) continue;
    let held = false;
    for (const c of CS().creatures.values()) if (c.zoneKey === zk && c.sp?.key === 'mimic_clutch' && c.mem.box?.uid === o.uid) { held = true; break; }
    if (!held) op('objState', { z: zk, uid: o.uid, patch: { hideMesh: 0 } });
  }
}
/** a box a clutch can be laid in and shown in, opened: a free-standing cabinet, wardrobe, locker, crate or trunk */
function nestable(o: TileObject): boolean {
  const d = objDef(o.key), k = d?.container?.kind;
  if (!d || !k || !NEST_KINDS.has(k) || d.onWall || d.dynamic || d.ceiling || o.inv?.locked || o.state?.tq) return false;
  try {
    const g = objectGeometry(d, o); if (!g) return false;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!;
    return b.max.x - b.min.x >= 0.4 && b.max.z - b.min.z >= 0.3 && b.max.y - b.min.y >= 0.4;
  } catch { return false; }
}
function hatch(zk: string, x: number, z0: number, n: number) {
  const zone = G.getZone(zk) as Zone;
  for (let i = 0; i < n; i++) {
    const c = CS().spawn('mimic_young', zk, x + (Math.random() - 0.5) * 0.4, z0 + (Math.random() - 0.5) * 0.4);
    if (!c) continue;
    net(c).g = 'key';
    c.mem.persistent = true; c.mem.noCap = 1; c.mem.hatchling = 1;
    const s = wallSpot(zone, x, z0, 1.2, 3.5, 30, false);
    c.mem.post = s ?? { x: c.x, z: c.z, f: Math.random() * 6.28 };
    c.mem.huntT = 0;
    c.setState('travel');
  }
}
defOp('mimicClutch', (a: { z: string; uid: number }) => {
  const z = G.zones.get(a.z) as Zone | undefined; if (!z) return;
  const o = z.objects.get(a.uid); const cl = o?.state?.clutch; if (!o || !cl || cl.seen) return;
  const hrs = G.clock?.hours ?? 0;
  cl.seen = hrs;
  // every peer: the box is drawn opened by the clutch from now on (its own mesh steps aside)
  o.state.hideMesh = 1;
  for (const [x, y] of z.footprint(o, objDef(o.key) ?? {})) z.markDirty(x, y);
  if (G.role === 'client' || isReplaying() || !G.creatures) return;
  const b = boxCentre(o);
  const c = CS().spawn('mimic_clutch', a.z, b.x + b.fx * (b.d / 2 + 0.3), b.z + b.fz * (b.d / 2 + 0.3));
  if (!c) return;
  c.facing = c.targetFacing = Math.atan2(b.fz, b.fx);
  c.mem.post = { x: c.x, z: c.z, f: c.facing };
  c.mem.persistent = true; c.mem.noCap = 1;
  c.mem.box = { z: a.z, uid: a.uid };
  net(c).bx = a.uid;
  c.mem.eggs = cl.n ?? 7;
  c.mem.hatchAt = Math.min((cl.at ?? hrs) + 10, hrs + 1.5);
  net(c).e = c.mem.eggs;
});
onOpenLoot((p, _inv, src) => {
  const o = src as TileObject | undefined;
  const cl = o?.state?.clutch;
  if (!o || !cl || cl.seen || typeof o.uid !== 'number') return false;
  const z = G.zone as Zone | null;
  if (!z) return false;
  op('mimicClutch', { z: z.key, uid: o.uid });
  G.audio?.at?.('bh_squelch', o.x + 0.5, o.y + 0.5, 0.6);
  G.audio?.at?.('drip', o.x + 0.5, o.y + 0.5, 0.5);
  bus.emit('think', p, ['Eggs. There are EGGS in here. Strung up with something wet.', 'Something laid a clutch in the back of this. They are warm. They are moving.'][Math.floor(Math.random() * 2)]);
  return true;
});

// =====================================================================================
// the set pieces: a few in every furnished level, against the walls; a clutch or two in its cabinets
// =====================================================================================
function seed(zk: string) {
  if (G.role === 'client' || !G.creatures) return;
  const z = G.zones.get(zk) as Zone | undefined;
  if (!z || !MIMIC_ZONES.has(z.key)) return;
  const ps = playersIn(zk);
  if (!ps.length) return;
  const p = ps[0];
  const here = [...CS().creatures.values()].filter((o) => o.zoneKey === zk && MIM.has(o.sp.key) && !o.mem.hatchling && !o.dead);
  const meta = z.meta as Record<string, any>;
  if (!meta.mimicSeeded) {
    meta.mimicSeeded = 1;
    meta.mimicWant = 1 + (Math.random() < 0.55 ? 1 : 0) + (Math.random() < 0.6 ? 1 : 0);
    // clutches in one or two of its containers
    const boxes = [...z.objects.values()].filter((o) => Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.z) > 6 && nestable(o));
    const nb = boxes.length ? 1 + (Math.random() < 0.4 ? 1 : 0) : 0;
    for (let i = 0; i < nb && boxes.length; i++) {
      const o = boxes.splice(Math.floor(Math.random() * boxes.length), 1)[0];
      op('objState', { z: zk, uid: o.uid, patch: { clutch: { at: (G.clock?.hours ?? 0) - Math.random() * 5, n: 5 + Math.floor(Math.random() * 4) } } });
    }
  }
  const want = meta.mimicWant ?? 0;
  if (here.length >= want || (meta.mimicDead ?? 0) >= want) return;
  for (let i = here.length; i < want - (meta.mimicDead ?? 0); i++) {
    const keyOne = i === 2;
    const s = wallSpot(z, p.x, p.z, 10, 32, 60, !keyOne);
    if (!s) continue;
    const c = CS().spawn(keyOne ? 'mimic_young' : 'mimic', zk, s.x, s.z);
    if (!c) continue;
    const g: Guise = keyOne ? 'key' : (['chair', 'cabinet', 'crate', 'lamp'] as Guise[])[Math.floor(Math.random() * 4)];
    net(c).g = g;
    c.facing = c.targetFacing = s.f;
    c.mem.post = s; c.mem.persistent = true; c.mem.noCap = 1;
    c.setState('disguised');
  }
}
/** the clutches nobody opened hatch on their own (host, every few seconds, in the zones with somebody in them) */
function hatchUnseen(zk: string) {
  const z = G.zones.get(zk) as Zone | undefined;
  if (!z || !MIMIC_ZONES.has(z.key)) return;
  const hrs = G.clock?.hours ?? 0;
  for (const o of z.objects.values()) {
    const cl = o.state?.clutch;
    if (!cl || cl.seen || hrs < (cl.at ?? hrs) + 10) continue;
    const b = boxCentre(o);
    hatch(zk, b.x + b.fx * (b.d / 2 + 0.3), b.z + b.fz * (b.d / 2 + 0.3), Math.min(3, Math.ceil((cl.n ?? 6) / 2)));
    op('objState', { z: zk, uid: o.uid, patch: { clutch: null } });
  }
}
bus.on('creatureKilled', (c: Creature) => {
  if (!c?.sp || G.role === 'client' || !MIM.has(c.sp.key) || c.mem.hatchling) return;
  const z = G.getZone(c.zoneKey) as Zone | undefined; if (!z) return;
  const meta = z.meta as Record<string, any>;
  meta.mimicDead = (meta.mimicDead ?? 0) + 1;
});
let sys = false;
bus.on('enterZone', (z: Zone) => {
  try { if (z?.key) seed(z.key); } catch (e) { console.error('mimic seed', e); }
  const g: any = G;
  if (sys || !g?.addSystem) return;
  sys = true;
  let acc = 0;
  g.addSystem({ name: 'mimics', update: (dt: number) => {
    acc += dt; if (acc < 5) return; acc = 0;
    if (G.role === 'client') return;
    const zs = new Set<string>(); for (const p of G.players.values()) zs.add(p.zoneKey);
    for (const zk of zs) { try { seed(zk); hatchUnseen(zk); healBoxes(zk); } catch (e) { console.error('mimics', e); } }
  } });
});
