import * as THREE from 'three';
import { def, type Rig } from '../species';
import { G } from '../../game/G';
import { atlas } from '../../gfx/atlas';
import { addTextureModule } from '../../gfx/textures/index';
import { worldMaterial } from '../../gfx/materials';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { blBuild } from '../../items/glbModels';
import { ph } from '../../gfx/pixel';
import { HumanRig, type Appearance, type Outfit, type Pose as HPose } from '../../entities/humanRig';
import { rod, torus, mixHex, hashf } from '../../content/furniture/b_common';
import { sculpt, tube, ttube, ribbon, lathe, limb, coil, strip, leaf, teethRow, headL, headPt } from '../../content/furniture/zm_kisaragi_kit';
import type { Creature } from '../creature';
type V3 = number[];
import type { Player } from '../../entities/player';
import { CS, zoneOf, stop, faceTo, creatureMenu } from '../behaviors_a';
import { net, netOf, playAt, walkable } from '../behaviors_b';
import { hitPlayer } from '../kit/oddkit';
import { bus } from '../../core/events';
import { ksSay, ksOffend, KS_HOOKS, KS_ZONE } from '../../game/kisaragi';

// =====================================================================================
// KISARAGI'S PEOPLE (round 37): the inhabitants of the old street that wear a person's shape. Every one of
// them is a HumanRig (the same body, face and paint as every unit), dressed and posed as the street's own.
//   yk_kitsune     the fox wedding: six figures in fox masks walking the street to the shrine in the
//                  sunshower at dusk, foxfire bobbing beside them, a red umbrella over the white-hooded bride.
//                  Do not watch it pass (src/game/kisaragi.ts: hide indoors, crouch behind something, look
//                  away or wear a fox mask of your own)
//   yk_tsurube     the drop from the old camphor: a giant hanging head-down in the leaves over the road with
//                  only its arms and its head reaching down. Don't linger under its tree
//   yk_kuchisake   the woman in the long coat and the white mask, a pair of shears in her hand, who asks if
//                  she is pretty. Answer that she is ordinary, or give her the amber candy; never yes twice
// =====================================================================================

addTextureModule(() => {
  const A = atlas();
  // the fox mask's face: white lacquer, vermilion brows and whisker sweeps, gold at the eyes, black eye slits
  A.add('c_yk_fox', 16, 16, (pc) => {
    pc.each((x, y) => pc.set(x, y, ph(x, y, 9311) < 0.12 ? 0xf0ece4 : 0xfaf8f2));
    for (const s of [-1, 1]) {
      const ex = 8 + s * 3.5;
      for (let k = -2; k <= 1; k++) pc.set(Math.round(ex + k * s * 0.5) - (s < 0 ? 1 : 0), 6 - Math.abs(k) * 0 + (k > 0 ? -1 : 0), 0x101010);
      pc.set(Math.round(ex) - (s < 0 ? 1 : 0), 5, 0xd8a838);
      for (let k = 0; k < 4; k++) pc.set(Math.round(8 + s * (1 + k)) - (s < 0 ? 1 : 0), 3 - (k > 1 ? 1 : 0), 0xc8281e);
      for (let k = 0; k < 4; k++) { pc.set(Math.round(8 + s * (3 + k)) - (s < 0 ? 1 : 0), 10 + (k >> 1), 0xc8281e); pc.set(Math.round(8 + s * (3 + k)) - (s < 0 ? 1 : 0), 12 + (k >> 1), 0xc8281e); }
    }
    pc.set(7, 1, 0xc8281e); pc.set(8, 1, 0xc8281e); pc.set(7, 2, 0xd8a838); pc.set(8, 2, 0xd8a838);
    pc.set(7, 14, 0x1a1414); pc.set(8, 14, 0x1a1414); pc.set(6, 15, 0xc8281e); pc.set(9, 15, 0xc8281e);
  });
  A.add('c_yk_silk', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, (x + y * 3) % 7 === 0 ? 0xe8e4dc : ph(x, y, 9313) < 0.2 ? 0xf2efe8 : 0xfbfaf6)); });
  A.add('c_yk_verm', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, ph(x, y, 9317) < 0.15 ? 0xa81e16 : (x + y) % 5 === 0 ? 0xd84a30 : 0xc8301e)); });
  // the wagasa's oiled paper seen from below: red with the ribs and a white ring
  A.add('c_yk_wagasa', 16, 16, (pc) => {
    pc.each((x, y) => {
      const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const rib = Math.abs(Math.sin(a * 8)) < 0.12;
      pc.set(x, y, r < 2 ? 0x2a1a12 : rib ? 0x6a1a12 : r > 4.6 && r < 5.4 ? 0xf0e8d8 : ph(x, y, 9319) < 0.12 ? 0xa82018 : 0xc82a1e);
    });
  });
  // fox fire: a blue-white flame core
  A.add('c_yk_fire', 4, 4, (pc) => { pc.each((x, y) => pc.set(x, y, (x === 1 || x === 2) && (y === 1 || y === 2) ? 0xffffff : 0xa8e8ff)); });
  // steel shears and the blood dried on them
  A.add('c_yk_steel', 8, 4, (pc) => { pc.each((x, y) => pc.set(x, y, y === 0 ? 0xf0f4f8 : ph(x, y, 9323) < 0.12 ? 0x7a2a22 : 0xb0b8c0)); });
});

const set = (P: HPose, j: string, x: number, y = 0, z = 0) => { (P as Record<string, number[]>)[j] = [x, y, z]; };
const sm = (m: Record<string, number>, k: string, to: number, rate: number, dt: number) => (m[k] = (m[k] ?? to) + (to - (m[k] ?? to)) * Math.min(1, dt * rate));
const mat = () => worldMaterial({});
const glowMat = () => worldMaterial({ unlit: true });
function mesh(fn: (mb: ModelBuilder) => void, m = mat()) { const mb = new ModelBuilder(); fn(mb); const o = new THREE.Mesh(mb.build(), m); o.castShadow = true; return o; }
/** a person's walk (negative x swings a limb forward) */
function walkPose(P: HPose, phs: number, go: number, arms = 0.5) {
  const s = Math.sin(phs), c = Math.cos(phs);
  set(P, 'hips', 0, s * 0.06 * go, 0); set(P, 'spine', 0.03, -s * 0.04 * go, 0); set(P, 'chest', 0, -s * 0.03 * go, 0);
  set(P, 'thighL', -s * 0.42 * go, 0, 0.03); set(P, 'thighR', s * 0.42 * go, 0, -0.03);
  set(P, 'shinL', 0.05 + Math.max(0, c) * 0.62 * go, 0, 0); set(P, 'shinR', 0.05 + Math.max(0, -c) * 0.62 * go, 0, 0);
  set(P, 'uarmL', s * 0.32 * go * arms, 0, 0.08); set(P, 'uarmR', -s * 0.32 * go * arms, 0, -0.08);
  set(P, 'farmL', -0.12 - Math.max(0, s) * 0.2 * go * arms, 0, 0); set(P, 'farmR', -0.12 - Math.max(0, -s) * 0.2 * go * arms, 0, 0);
  P.rootY = Math.abs(c) * 0.02 * go;
}

// ------------------------------------------------------------------ the fox mask, the hood, the umbrella, the lantern
/** a fox half-mask in the head joint's frame (round 37c): a lacquered shell over the brow and eyes, the snout running
 *  out over the nose, so the person's own mouth and chin show under it; tall sculpted ears, vermilion flames and
 *  whisker sweeps, gold round the dark eye holes, a jewel on the brow, cords to the nape */
function foxMask(): THREE.Object3D {
  const g = new THREE.Group();
  g.add(mesh((mb) => {
    // round 38b: the Blender mask (tools/blender/yk_fox.py), else the code's
    if (blBuild(mb, 'yk_fox', 'mask')) return;
    // the shell: wrapped round the face, a domed brow
    sculpt(mb, 16, 12, (p) => { const x = p.x * 0.09, w = x * x * 9; p.set(x, 0.03 + p.y * 0.072 + Math.max(0, p.y) * Math.max(0, p.z) * 0.012, (p.z > 0 ? p.z * 0.03 : p.z * 0.008) - w * 0.4 + 0.01); }, 'c_yk_silk', { color: 0xfaf6ee });
    // the snout: far too long, out and down over the mouth and bent off to one side at the end, a black lacquer
    // nose, vermilion lips down both sides; under it a row of small needle teeth that are not painted on
    const sn = (t: number): V3 => [t * t * 0.03, -0.006 - t * 0.03 - t * t * 0.03, 0.02 + t * 0.17];
    sculpt(mb, 14, 10, (p) => { const t = (p.z + 1) / 2, r = 1 - t * 0.66, c = sn(t); p.set(c[0] + p.x * 0.042 * r, c[1] + p.y * 0.03 * r + Math.max(0, p.y) * 0.008 * r, c[2]); }, 'c_yk_silk', { color: 0xf6f2ea });
    { const e = sn(1); mb.sphere(e[0], e[1] - 0.004, e[2] + 0.004, 0.013, 7, 5, 'jp_lacquer', { sy: 0.8 }); }
    for (const s of [-1, 1]) tube(mb, [0.96, 0.7, 0.4, 0.1].map((t) => { const c = sn(t); return [c[0] + s * 0.042 * (1 - t * 0.66) * 0.9, c[1] - 0.016 * (1 - t * 0.5), c[2]]; }), 0.0035, 'c_yk_verm', { rs: 4 });
    for (const s of [-1, 1]) teethRow(mb, (t) => { const u = 0.15 + t * 0.78, c = sn(u); return [c[0] + s * 0.034 * (1 - u * 0.66), c[1] - 0.022 * (1 - u * 0.5), c[2]]; }, 9, true, 0.012, 9330 + s, { gum: 0x6a1a1a });
    // a crack across it from the brow down through one eye to the cheek, and a chip broken out under the other
    // eye with something orange and furred showing in the hole
    ttube(mb, [[-0.03, 0.1, 0.03], [-0.036, 0.075, 0.034], [-0.03, 0.055, 0.036], [-0.046, 0.03, 0.032], [-0.04, 0.008, 0.034], [-0.058, -0.012, 0.024]], [0.0016, 0.0022, 0.0018, 0.0022, 0.0015, 0.0008], 'jp_lacquer', { color: 0x1a1010, rs: 4 });
    for (const [a, b] of [[[-0.036, 0.075, 0.034], [-0.052, 0.082, 0.028]], [[-0.046, 0.03, 0.032], [-0.03, 0.02, 0.036]]] as V3[][]) ttube(mb, [a, b], [0.0014, 0.0006], 'jp_lacquer', { color: 0x1a1010, rs: 3 });
    mb.push(); mb.translate(0.046, 0.012, 0.03); mb.scale(1, 0.75, 0.35); mb.sphere(0, 0, 0, 0.016, 9, 6, 'jp_lacquer', { color: 0x2a1410 }); mb.pop();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; strip(mb, [[0.046 + Math.cos(a) * 0.004, 0.012 + Math.sin(a) * 0.003, 0.033], [0.046 + Math.cos(a) * 0.01, 0.012 + Math.sin(a) * 0.007, 0.036]], [0.003, 0.001], [0, 0, 1], 'c_yk_silk', [0xc87a30, 0xa85a20]); }
    for (const s of [-1, 1]) {
      // the eye holes: dark slits slanting up and out, rimmed in gold, something wet catching the light inside
      mb.push(); mb.translate(s * 0.042, 0.04, 0.034 - 0.042 * 0.042 * 3.6); mb.rotateZ(s * 0.35); mb.scale(1, 0.38, 0.4);
      mb.sphere(0, 0, 0, 0.022, 10, 6, 'jp_lacquer', { color: 0x0a0808 }); torus(mb, 0, 0, 0.004, 0.022, 0.0035, 12, 3, 'brass', { color: 0xe0b040 });
      mb.pop();
      mb.sphere(s * 0.04, 0.042, 0.03, 0.003, 4, 3, 'c_yk_fire', { color: 0xfff0d0, emissive: 0.8 });
      // the painted vermilion flames over the brow, the whisker sweeps over the cheek
      tube(mb, [[s * 0.012, 0.075, 0.035], [s * 0.03, 0.09, 0.03], [s * 0.05, 0.088, 0.022], [s * 0.066, 0.1, 0.008]], 0.004, 'c_yk_verm', { rs: 4 });
      for (let k = 0; k < 3; k++) tube(mb, [[s * 0.03, 0.006 - k * 0.008, 0.035], [s * 0.06, 0.01 - k * 0.01, 0.022], [s * 0.084, 0.018 - k * 0.012, -0.002]], 0.0025, 'c_yk_verm', { rs: 3 });
      // a tall ear: a curved blade of lacquered paper, vermilion inside, a black tip
      ribbon(mb, (t) => [s * (0.05 + t * 0.03), 0.09 + t * 0.12, -0.01 - t * t * 0.03], (t) => 0.034 * (1 - t * 0.92), () => 0.008, 'c_yk_silk', { color: 0xf8f4ec, side: [1, 0, 0], segs: 12 });
      ribbon(mb, (t) => [s * (0.05 + t * 0.028), 0.095 + t * 0.1, -0.002 - t * t * 0.03], (t) => 0.02 * (1 - t * 0.9), () => 0.004, 'c_yk_verm', { side: [1, 0, 0], segs: 10 });
      ribbon(mb, (t) => [s * (0.074 + t * 0.008), 0.18 + t * 0.035, -0.022 - t * 0.01], (t) => 0.012 * (1 - t), () => 0.0085, 'jp_lacquer', { side: [1, 0, 0], segs: 6 });
    }
    // the hoju jewel on the brow, the cords running back to tie behind the head
    lathe(mb, 0, 0.068, 0.04, [[0.0001, 0], [0.01, 0.006], [0.012, 0.016], [0.006, 0.026], [0.0001, 0.032]], 8, 'brass', { color: 0xe0b848, emissive: 0.15 });
    for (const s of [-1, 1]) tube(mb, [[s * 0.088, 0.03, -0.02], [s * 0.1, 0.02, -0.08], [s * 0.06, 0.01, -0.15], [0, 0.0, -0.17]], 0.003, 'c_yk_verm', { rs: 3 });
  }));
  g.position.set(0.004, 0.058, 0.098); g.rotation.set(0.04, 0.09, 0.13);
  return g;
}
/** a fox's tail from under the hem: a long brush trailing on the ground behind, tufted, a pale tip (hips frame) */
function foxTail(col: number, tip: number, k: number): THREE.Object3D {
  return mesh((mb) => {
    if (blBuild(mb, 'yk_fox', col === 0xf4f0e8 ? 'tailW' + k : 'tailO')) return;
    const sw = (k - 1) * 0.35;
    const c = (t: number): number[] => [Math.sin(sw) * t * 0.4 + Math.sin(t * 3 + k) * 0.05, -0.1 - t * 0.75 + t * t * 0.45, -0.08 - t * 0.6];
    ribbon(mb, c, (t) => 0.03 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.075, (t) => 0.03 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.07, 'c_yk_silk', { color: col, side: [1, 0, 0], segs: 20, round: 2.5 });
    for (let i = 0; i < 26; i++) {
      const t = 0.12 + (i / 26) * 0.86, p = c(t), a = i * 2.4, r = 0.03 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.07, L = 0.05 + r * 0.4;
      const o = [Math.cos(a), Math.sin(a) * 0.8, 0];
      strip(mb, [[p[0] + o[0] * r * 0.8, p[1] + o[1] * r * 0.8, p[2]], [p[0] + o[0] * (r + L * 0.5), p[1] + o[1] * (r + L * 0.5), p[2] - L * 0.5], [p[0] + o[0] * (r + L * 0.6), p[1] + o[1] * (r + L * 0.6), p[2] - L]], [0.02, 0.014, 0.002], [o[0], o[1], 0.3], 'c_yk_silk', [t > 0.82 ? tip : col, t > 0.75 ? tip : col]);
    }
  });
}
/** the bride's wataboshi: a white silk hood that hides all of the head but the mask */
function wataboshi(): THREE.Object3D {
  const o = mesh((mb) => {
    // a puffed silk crown with soft pleats, a padded roll framing the brow, lappets down beside the face, the long
    // fall behind to the shoulders, a vermilion lining at the rim and a tie of red cord at the nape
    sculpt(mb, 18, 12, (p) => { const a = Math.atan2(p.z, p.x), pl = 1 + Math.sin(a * 9) * 0.025 * Math.max(0, p.y); p.set(p.x * 0.165 * pl, 0.15 + p.y * 0.15, -0.035 + p.z * 0.165 * pl); }, 'c_yk_silk', { color: 0xfcfaf6 });
    mb.push(); mb.translate(0, 0.17, 0.0); mb.rotateX(-0.42); torus(mb, 0, 0, 0, 0.148, 0.034, 18, 6, 'c_yk_silk'); torus(mb, 0, -0.014, 0, 0.13, 0.01, 18, 4, 'c_yk_verm'); mb.pop();
    for (const sx of [-1, 1]) sculpt(mb, 10, 8, (p) => { p.set(sx * 0.13 + p.x * 0.04, p.y * 0.16 - Math.max(0, -p.y) * 0.04, p.z * 0.1 + Math.max(0, -p.y) * 0.02); }, 'c_yk_silk', { color: 0xf8f6f0 });
    sculpt(mb, 14, 10, (p) => { const yn = (p.y + 1) / 2; p.set(p.x * (0.15 + (1 - yn) * 0.06), -0.08 + p.y * 0.24, -0.1 + p.z * 0.09 - (1 - yn) * 0.04); }, 'c_yk_silk', { color: 0xf6f4ee });
    torus(mb, 0, -0.03, -0.13, 0.05, 0.008, 10, 3, 'c_yk_verm');
  });
  return o;
}
/** an open red janome-gasa on a bamboo shaft, held from the bottom of the shaft (hand frame): oiled paper pleated
 *  between 24 ribs, the white ring round it, the stays and runner under it, a lacquer cap */
function wagasa(): THREE.Object3D {
  return mesh((mb) => {
    if (blBuild(mb, 'yk_fox', 'wagasa')) return;
    limb(mb, [0, -0.12, 0], [0, 1.3, 0], [[0.013, 0], [0.012, 0.5], [0.011, 1]], 7, 'jp_bamboo', { color: 0xc8b070 });
    coil(mb, 0, -0.1, 0, 0.16, 0.0145, 0.0028, 14, 'jp_straw', 0x4a2a1a);
    for (const y of [0.25, 0.6]) torus(mb, 0, y, 0, 0.0135, 0.003, 8, 3, 'jp_bamboo', { color: 0xa89050 });
    const R = 0.64, N = 24, J = 5, top = 1.32, rim = 1.04;
    const P = (k: number, j: number) => { const a = (k / N) * Math.PI * 2, f = j / J, sag = k % 1 ? 0.016 * Math.sin(f * Math.PI) : 0, r = R * f, y = top - (top - rim) * Math.pow(f, 1.3) - sag; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    const col = (j: number) => (j === 3 ? 0xf0e8d8 : j === 0 ? 0x5a1810 : 0xb8261c);
    for (let k = 0; k < N; k++) for (let j = 0; j < J; j++) {
      const q = [P(k, j), P(k + 0.5, j), P(k + 0.5, j + 1), P(k, j + 1)], q2 = [P(k + 0.5, j), P(k + 1, j), P(k + 1, j + 1), P(k + 0.5, j + 1)];
      for (const qq of [q, q2]) { mb.quadRaw(qq, [[0, 0], [1, 0], [1, 1], [0, 1]], 'c_yk_wpaper', col(j), -1, 0.08); mb.quadRaw([...qq].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], 'c_yk_wpaper', mixHex(col(j), 0x2a0806, 0.35), -1); }
    }
    for (let k = 0; k < N; k++) {
      const e = P(k, J);
      tube(mb, [[0, top - 0.02, 0], [e[0] * 0.5, top - (top - rim) * 0.4 - 0.008, e[2] * 0.5], [e[0] * 0.995, e[1] - 0.006, e[2] * 0.995]], 0.0035, 'jp_bamboo', { color: 0x6a4a24, rs: 3, segs: 6 });
      if (k % 2 === 0) tube(mb, [[0, 0.9, 0], [e[0] * 0.42, top - (top - rim) * 0.3 - 0.02, e[2] * 0.42]], 0.003, 'jp_bamboo', { color: 0x7a5a30, rs: 3 });
    }
    lathe(mb, 0, 0, 0, [[0.012, 0.86], [0.03, 0.88], [0.034, 0.92], [0.024, 0.96], [0.013, 0.98]], 10, 'jp_wood_old', { color: 0x6a4a2a });
    lathe(mb, 0, 0, 0, [[0.0001, top - 0.02], [0.04, top - 0.01], [0.034, top + 0.03], [0.012, top + 0.06], [0.0001, top + 0.07]], 12, 'jp_lacquer');
  });
}
/** a red chōchin on a short pole, lit: ribbed paper between lacquer caps */
function poleLantern(): THREE.Object3D {
  return mesh((mb) => {
    limb(mb, [0, -0.1, 0], [0, 0.5, 0.35], [[0.012, 0], [0.011, 1]], 6, 'jp_bamboo', { color: 0xc0a868 });
    tube(mb, [[0, 0.5, 0.35], [0.004, 0.44, 0.35], [0, 0.38, 0.35]], 0.0035, 'jp_straw', { color: 0x6a5030, rs: 3 });
    const prof: [number, number][] = [];
    for (let i = 0; i <= 18; i++) { const f = i / 18, y = 0.1 + f * 0.27, b = Math.abs(Math.sin(f * Math.PI * 9)); prof.push([(0.055 + Math.sin(f * Math.PI) * 0.035) * (0.95 + 0.05 * Math.sqrt(b)), y]); }
    lathe(mb, 0, 0, 0.35, prof, 14, 'jp_chochin', { emissive: 0.9 });
    lathe(mb, 0, 0, 0.35, [[0.0001, 0.07], [0.05, 0.07], [0.056, 0.085], [0.05, 0.105]], 10, 'jp_lacquer');
    lathe(mb, 0, 0, 0.35, [[0.05, 0.365], [0.056, 0.385], [0.05, 0.4], [0.0001, 0.4]], 10, 'jp_lacquer');
  });
}
/** foxfire: a cold blue-white flame, a teardrop licking upward round a white core, two small wisps beside it */
function foxfire(): THREE.Object3D {
  const g = new THREE.Group();
  g.add(mesh((mb) => {
    const tear = (x: number, y: number, z: number, r: number, h: number, c: number) => lathe(mb, x, y, z, [[0.0001, -r * 0.9], [r * 0.8, -r * 0.5], [r, 0], [r * 0.75, h * 0.35], [r * 0.35, h * 0.7], [0.0001, h]], 10, 'c_yk_fire', { color: c, emissive: 1 });
    tear(0, 0, 0, 0.07, 0.2, 0x9adcff); tear(0, 0.005, 0.01, 0.04, 0.12, 0xffffff);
    tear(0.07, 0.04, -0.02, 0.022, 0.07, 0xb8e8ff); tear(-0.05, 0.1, 0.02, 0.016, 0.05, 0xb8e8ff);
  }, glowMat()));
  return g;
}

// ------------------------------------------------------------------ the people
interface HRig extends Rig { hr: HumanRig; m: Record<string, number>; v: number; kind: string; bits: Record<string, THREE.Object3D> }
const FOX: { app: Appearance; o: Outfit; hair?: string }[] = [
  // the bride: white silk all over, the hood, white tabi
  { app: { skin: 0xf0e4d8, hair: 0x101012, hairStyle: 'long', face: 2, build: 'slim', height: 0.97, bodyShape: 0.9, age: 0.1 },
    o: { torso: { tex: 'c_blouse', color: 0xf6f4ee, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', item: 'kimono', color: 0xfaf8f2, sleeve: 'long', obi: 0xf0e8d8, under: 0xc8281e } as Outfit['torsoOuter'], legs: { tex: 'c_slacks', color: 0xf4f2ec }, legsKind: 'pants', feet: { tex: 'c_shoes_dress', color: 0xf4f4f0 } }, hair: 'bun' },
  // the groom: black crested coat over grey striped hakama
  { app: { skin: 0xe8d2bc, hair: 0x141414, hairStyle: 'short', face: 1, build: 'average', height: 1.02, bodyShape: 0.1 },
    o: { torso: { tex: 'c_shirt_button', color: 0xe8e4dc, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', item: 'kimono', color: 0x16161a, sleeve: 'long', obi: 0x2a2a30, under: 0xf0eee8 } as Outfit['torsoOuter'], legs: { tex: 'c_slacks', color: 0x5a5a64 }, legsKind: 'pants', feet: { tex: 'c_shoes_dress', color: 0xf0f0ec } } },
  // the lantern bearers in indigo and plum
  { app: { skin: 0xe6ccb4, hair: 0x181412, hairStyle: 'short', face: 3, build: 'slim', height: 0.99, bodyShape: 0.2 },
    o: { torso: { tex: 'c_shirt_button', color: 0xd8d4cc, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', item: 'kimono', color: 0x26304a, sleeve: 'long', obi: 0xb8902a, under: 0xf0eee8 } as Outfit['torsoOuter'], legs: { tex: 'c_slacks', color: 0x2a2a34 }, legsKind: 'pants', feet: { tex: 'c_shoes_dress', color: 0xe8e8e4 } } },
  { app: { skin: 0xecd6c2, hair: 0x120e0c, hairStyle: 'long', face: 4, build: 'slim', height: 0.96, bodyShape: 0.85 },
    o: { torso: { tex: 'c_blouse', color: 0xe8dcd0, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', item: 'kimono', color: 0x4a2238, sleeve: 'long', obi: 0xd8b868, under: 0xf0eee8 } as Outfit['torsoOuter'], legs: { tex: 'c_slacks', color: 0x3a1a2a }, legsKind: 'pants', feet: { tex: 'c_shoes_dress', color: 0xe8e8e4 } }, hair: 'bun' },
  // the umbrella bearer
  { app: { skin: 0xe4c8ae, hair: 0x161210, hairStyle: 'short', face: 0, build: 'average', height: 1.0, bodyShape: 0.15 },
    o: { torso: { tex: 'c_shirt_button', color: 0xd8d0c4, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', item: 'kimono', color: 0x3a2a1e, sleeve: 'long', obi: 0x7a2a1e, under: 0xe8e4dc } as Outfit['torsoOuter'], legs: { tex: 'c_slacks', color: 0x2e2a26 }, legsKind: 'pants', feet: { tex: 'c_shoes_dress', color: 0xe8e8e4 } } },
  // the go-between in vermilion
  { app: { skin: 0xeedac8, hair: 0x100c0c, hairStyle: 'long', face: 5, build: 'slim', height: 0.95, bodyShape: 0.9, age: 0.35 },
    o: { torso: { tex: 'c_blouse', color: 0xf0e4d4, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', color: 0x9a2a1e, sleeve: 'long' }, legs: { tex: 'c_skirt', color: 0x5a1a14 }, legsKind: 'skirt', feet: { tex: 'c_shoes_dress', color: 0xe8e8e4 } }, hair: 'bun' },
];
const KUCHI: { app: Appearance; o: Outfit } = {
  app: { skin: 0xf2e2d6, hair: 0x0c0a0a, hairStyle: 'long', face: 2, build: 'slim', height: 1.08, bodyShape: 0.92, age: 0.15, eyeColor: 0x1a1210 },
  o: { torso: { tex: 'c_blouse', color: 0xe8e2d8, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', color: 0xc8b088, sleeve: 'long' }, legs: { tex: 'c_skirt', color: 0x7a1a1e }, legsKind: 'skirt', feet: { tex: 'c_shoes_dress', color: 0x2a1a14 },
    face: { tex: 'c_mask', color: 0xf6f6f2, item: 'face_mask' } },
};
const TSURU: { app: Appearance; o: Outfit } = {
  app: { skin: 0xd8c0a8, hair: 0x0e0c0a, hairStyle: 'bald', face: 1, build: 'broad', height: 1.06, bodyShape: 0.25, age: 0.85, eyeColor: 0x3a2a12 },
  o: { torso: { tex: 'c_shirt_button', color: 0x6a6450, sleeve: 'long' }, torsoOuter: { tex: 'c_coat', color: 0x4a4434, sleeve: 'long' }, legs: { tex: 'c_slacks', color: 0x3a3428 }, legsKind: 'pants' },
};

function humanRig(app: Appearance, o: Outfit, ov: Record<string, unknown> = {}): HumanRig {
  const hr = new HumanRig(app, mat());
  hr.ggOverrides = ov as HumanRig['ggOverrides'];
  hr.setOutfit(o);
  hr.setExpression('neutral');
  (hr.skin as unknown as { clone: () => THREE.Object3D }).clone = () => new THREE.Group();
  return hr;
}
function wrap(hr: HumanRig, kind: string, v: number, headY = 1.75): HRig {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); body.add(hr.root);
  return { root, body, parts: { ...hr.j }, headY, hr, m: {}, v, kind, bits: {} };
}

// ---- the fox wedding
function buildFox(v: number): HRig {
  const F = FOX[v % FOX.length];
  const hr = humanRig(F.app, F.o, { hairStyle: F.hair, blush: 0.1 });
  const R = wrap(hr, 'fox', v);
  const mask = foxMask(); hr.j.head.add(mask); R.bits.mask = mask;
  // under the hem, a fox's tail trailing on the road behind (three behind the bride); and every neck in the
  // procession is a little too long
  for (let k = 0; k < (v === 0 ? 3 : 1); k++) { const tl = foxTail(v === 0 ? 0xf4f0e8 : 0xd89a48, 0xfcfaf4, v === 0 ? k : 1); tl.position.set(0, -0.02, -0.07); hr.j.hips.add(tl); R.bits['tail' + k] = tl; }
  hr.j.neck.scale.set(1, 1.32, 1); hr.j.head.scale.set(1, 1 / 1.32, 1);
  if (v === 0) { const h = wataboshi(); hr.j.head.add(h); R.bits.hood = h; }
  if (v === 2 || v === 3) { const l = poleLantern(); l.position.set(0, -0.05, 0.02); l.rotation.set(-1.2, 0, 0); hr.j.handR.add(l); R.bits.lantern = l; }
  if (v === 4) { const u = wagasa(); u.position.set(0, -0.04, 0.02); u.rotation.set(-1.25, 0, 0.1); hr.j.handR.add(u); R.bits.umbrella = u; }
  const ff = foxfire(); ff.position.set(v % 2 ? 0.6 : -0.6, 1.5, 0.2); R.root.add(ff); R.bits.fire = ff;
  return R;
}
const FOX_POOL: HRig[][] = FOX.map(() => []);
function buildFoxPooled(): Rig {
  // the rig is picked by variant when the creature first animates (the bride until then)
  const pool = FOX_POOL[0];
  let r = pool.find((q) => !q.root.parent);
  if (!r) { r = buildFox(0); pool.push(r); }
  return r;
}
function animateFox(rig: Rig, c: Creature, t: number, dt: number) {
  let R = rig as HRig;
  const n = netOf(c) as { v?: number; go?: number; look?: number };
  const v = n.v ?? 0;
  if (R.v !== v) {
    // swap in the right person (pooled per variant)
    const pool = FOX_POOL[v % FOX.length];
    let nr = pool.find((r) => !r.root.parent);
    if (!nr) { nr = buildFox(v); pool.push(nr); }
    const parent = R.root.parent;
    if (parent) { parent.add(nr.root); parent.remove(R.root); }
    nr.root.position.copy(R.root.position); nr.root.rotation.copy(R.root.rotation);
    nr.root.userData = { ...R.root.userData, creature: c };
    c.rig = nr; R = nr;
  }
  const m = R.m, go = sm(m, 'go', n.go ?? 0, 4, dt);
  m.ph = (m.ph ?? hashF(c.id) * 6) + dt * go * 5.2;
  const P: HPose = {};
  walkPose(P, m.ph, go * 0.55, 0.15);
  // a slow, formal walk: the hands together at the waist (the bride's in her sleeves), heads level
  if (v === 0 || v === 5 || v === 1) { set(P, 'uarmL', -0.35, 0, 0.14); set(P, 'farmL', -1.2, 0, 0.1); set(P, 'uarmR', -0.35, 0, -0.14); set(P, 'farmR', -1.2, 0, -0.1); }
  if (v === 2 || v === 3) { set(P, 'uarmR', -0.75, 0, -0.1); set(P, 'farmR', -0.6, 0, 0); P.gripR = 1; }
  if (v === 4) { set(P, 'uarmR', -0.95, 0, -0.35); set(P, 'farmR', -0.85, 0, 0.1); P.gripR = 1; }
  const look = sm(m, 'look', n.look ?? 0, 3, dt);
  set(P, 'neck', 0.06, look * 0.6, 0); set(P, 'head', 0.04, look * 0.7, look * 0.08);
  P.blink = 0;
  R.hr.applyPose(P);
  R.hr.faceTick(dt);
  const f = R.bits.fire; if (f) { f.position.y = 1.45 + Math.sin(t * 2.1 + v) * 0.12; f.position.x = (v % 2 ? 0.6 : -0.6) + Math.sin(t * 1.3 + v * 2) * 0.1; f.scale.setScalar(0.9 + Math.sin(t * 13 + v) * 0.12); }
  if (G.view?.zone?.key === c.zoneKey && f) { const w = new THREE.Vector3(); f.getWorldPosition(w); G.pointLight(w.x, w.y, w.z, 0x9adcff, 0.5, 4.5); }
  if (R.bits.lantern && G.view?.zone?.key === c.zoneKey) { const w = new THREE.Vector3(); R.bits.lantern.getWorldPosition(w); G.pointLight(w.x, w.y + 0.2, w.z, 0xffa860, 0.7, 5); }
}
function thinkFox(c: Creature): boolean {
  c.mem.persistent = true; c.mem.noCap = true;
  // the wedding is walked by the street (src/game/kisaragi.ts drives c.x, c.z along the route); alone, it stands
  if (!c.mem.driven) { stop(c); c.setState('idle'); (net(c) as { go?: number }).go = 0; }
  c.mem.driven = 0;
  return true;
}

// ---- the drop from the camphor
const TS_S = 6;
function buildTsurube(): Rig {
  const hr = humanRig(TSURU.app, TSURU.o, { hairVolume: 1.6, eyeGap: 1.2, eyeH: 1.4, eyeW: 1.1 });
  const R = wrap(hr, 'tsurube', 0, 3);
  // only the head comes down: everything under the neck folds away to nothing at the hips (the head bone scales
  // back up), and the head is the size of a well bucket and a half
  hr.j.hips.scale.setScalar(0.001); hr.j.head.scale.setScalar(1000);
  R.body.scale.setScalar(TS_S);
  // the well rope it hangs from, up into the leaves (body units: x2.6)
  // round 37c: a real well rope, two strands of hemp twisted together, black with damp; it doesn't tie to anything.
  // At the bottom an iron bucket hook is driven into the crown of the head, the scalp crusted dark round it, the
  // rope knotted three times above. Long tangled strands of hair hang below the chin with dead leaves and twigs
  // caught in them from the tree it lives in
  const rope = mesh((mb) => {
    // round 38b: the Blender rope, hook and hair mass (tools/blender/yk_hito.py), else the code's
    if (blBuild(mb, 'yk_hito', 'rope')) return;
    const y0 = 1.27, L = 1.85, N = 240;
    for (let st = 0; st < 2; st++) {
      const pts: V3[] = [];
      for (let i = 0; i <= N; i++) { const y = y0 + (i / N) * L, a = (y - y0) * 90 + st * Math.PI; pts.push([Math.cos(a) * 0.0055, y, -0.02 + Math.sin(a) * 0.0055]); }
      tube(mb, pts, 0.0048, 'jp_straw', { color: st ? 0x6a5a3a : 0x7a6844, segs: N, rs: 4 });
    }
    for (let k = 0; k < 3; k++) torus(mb, 0, y0 + 0.012 + k * 0.014, -0.02, 0.012, 0.006, 10, 4, 'jp_straw', { color: 0x6a5a3a });
    tube(mb, [[0, y0 + 0.004, -0.02], [0.004, y0 - 0.02, -0.02], [0.016, y0 - 0.045, -0.024], [0.02, y0 - 0.07, -0.03]], 0.0045, 'metal_dark', { color: 0x4a3a30, rs: 5 });
    torus(mb, 0, y0 + 0.004, -0.02, 0.008, 0.003, 8, 4, 'metal_dark', { color: 0x5a4a3a });
    mb.push(); mb.translate(0.012, y0 - 0.052, -0.024); mb.scale(1, 0.35, 1); mb.sphere(0, 0, 0, 0.02, 9, 5, 'c_yk_flesh', { color: 0x4a1a14 }); mb.pop();
    // its own hair: long, greasy, thinning, from the crown round the hook down over the skull and hanging far
    // below the chin; a few strands straggle across the face; dead leaves and twigs caught in it
    for (let k = 0; k < 46; k++) {
      const a = (k / 46) * Math.PI * 2 + (hashf(k, 6, 9771) - 0.5) * 0.12, cs = Math.cos(a), sn = Math.sin(a), face = Math.abs(Math.atan2(sn, cs)) < 0.95;
      if (face && k % 6) continue;
      const fr = (base: number, amp: number) => base + amp * Math.abs(cs), Lh = 0.16 + hashf(k, 1, 9771) * 0.26, jx = (hashf(k, 2, 9771) - 0.5) * 0.03, jz = (hashf(k, 3, 9771) - 0.5) * 0.03;
      const P = (r: number, y: number, o = 0): V3 => [sn * (r + o), y, -0.004 + cs * (r + o)];
      const pts: V3[] = [P(0.03, 1.222), P(fr(0.07, 0.022), 1.185, 0.012), P(fr(0.074, 0.03), 1.1, 0.014), P(fr(0.068, 0.034), 1.0, 0.016), P(fr(0.07, 0.03), 1.0 - Lh * 0.5, 0.016), P(fr(0.07, 0.03), 1.0 - Lh, 0.02)];
      pts[4][0] += jx; pts[4][2] += jz; pts[5][0] += jx * 1.6; pts[5][2] += jz * 1.6;
      strip(mb, pts, [0.004, 0.012, 0.014, 0.012, 0.009, 0.002], [sn, 0.1, cs], 'c_yk_hair', [0x0e0c0a, 0x080706, 0x141210], { shadeBack: 0.5, sway: [0, 0, 0.1, 0.3, 0.6, 1] });
      if (k % 4 === 1) { const q = pts[4]; mb.push(); mb.translate(q[0], q[1], q[2]); mb.rotateZ(Math.PI + (hashf(k, 5, 9771) - 0.5)); mb.rotateY(a); leaf(mb, k % 2 ? 'dry' : 'maple', 0.014, 9780 + k, { sway: 0.6 }); mb.pop(); }
      if (k % 7 === 2) { const q = pts[3]; tube(mb, [[q[0] - 0.02, q[1] + 0.006, q[2]], [q[0], q[1] - 0.004, q[2] + 0.004], [q[0] + 0.024, q[1] - 0.014, q[2] - 0.003]], 0.0018, 'jp_wood_old', { color: 0x4a3a28, rs: 3 }); }
    }
  });
  R.body.add(rope); R.bits.rope = rope;
  // far too many teeth: the mouth gapes cheek to cheek, the lower lip dragged down in the middle, and it is
  // crowded with two rows of a person's teeth above and two below, thin and long and far too many, pushing the
  // lips back off the gums. Laid on the head's own surface (headPt) at the mouth's real height
  const L = headL(hr);
  const yU = (a: number) => L.mouth + 0.011 - (a / 1.25) * (a / 1.25) * 0.004;
  const yD = (a: number) => L.mouth - 0.026 + (a / 1.25) * (a / 1.25) * 0.033;
  const teeth = mesh((mb) => {
    // the dark of the open mouth, a thin wet shell on the face between the lips
    sculpt(mb, 28, 10, (p) => { const a = p.x * 1.25, v = (p.y + 1) / 2, q = headPt(L, yD(a) + (yU(a) - yD(a)) * v, a, 0.0016 + p.z * 0.0009); p.set(q[0], q[1], q[2]); }, 'c_yk_flesh', { color: 0x160404 });
    // a tongue lolling in the bottom of it
    sculpt(mb, 12, 8, (p) => { const a = p.x * 0.42, v = (p.y + 1) / 2, q = headPt(L, yD(a) + 0.002 + v * 0.011, a, 0.0028 + Math.max(0, p.z) * 0.004 * (1 - Math.abs(p.x) * 0.6)); p.set(q[0], q[1], q[2]); }, 'c_yk_flesh', { color: 0x8a3a3e });
    for (let row = 0; row < 2; row++) {
      const o = 0.0032 - row * 0.0012, span = 1.18 - row * 0.12;
      teethRow(mb, (t) => { const a = (t - 0.5) * 2 * span; return headPt(L, yU(a) - row * 0.003, a, o); }, 36 - row * 6, true, 0.0092 - row * 0.0016, 9790 + row, { gum: 0x9a4a4a, gap: row === 0 ? [7, 26] : [] });
      teethRow(mb, (t) => { const a = (t - 0.5) * 2 * span; return headPt(L, yD(a) + row * 0.003, a, o); }, 34 - row * 6, false, 0.0086 - row * 0.0016, 9794 + row, { gum: 0x9a4a4a, gap: row === 0 ? [12] : [] });
    }
    // the lips, thin and grey, stretched back to the corners and split there
    const lipPts = (f: (a: number) => number, dy: number) => [-1.3, -1.0, -0.6, -0.25, 0, 0.25, 0.6, 1.0, 1.3].map((a) => headPt(L, f(a) + dy, a, 0.0042));
    ttube(mb, lipPts(yU, 0.0034), [0.0012, 0.0024, 0.0032, 0.0036, 0.0036, 0.0036, 0.0032, 0.0024, 0.0012], 'c_yk_flesh', { color: 0x8a5a54, rs: 6 });
    ttube(mb, lipPts(yD, -0.0034), [0.0012, 0.0026, 0.0036, 0.0042, 0.0044, 0.0042, 0.0036, 0.0026, 0.0012], 'c_yk_flesh', { color: 0x7a4a46, rs: 6 });
    // the skin creased and torn where the corners have been pulled too far
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
      const a0 = sx * 1.3, y0 = yU(1.3) + (k - 1.5) * 0.008;
      ttube(mb, [0, 0.5, 1].map((u) => headPt(L, y0 + (k - 1.5) * 0.006 * u, a0 + sx * (0.08 + k * 0.03) * u, 0.0016)), [0.0014, 0.0011, 0.0005], 'c_yk_flesh', { color: k === 1 ? 0x6a1414 : 0x9a7a66, rs: 4 });
    }
    // strings of spit hanging off the lower lip
    for (let k = 0; k < 3; k++) { const a = -0.5 + k * 0.48, q = headPt(L, yD(a) - 0.004, a, 0.005), Ld = 0.02 + hashf(k, 2, 9799) * 0.03; ttube(mb, [q, [q[0], q[1] - Ld * 0.5, q[2] + 0.002], [q[0], q[1] - Ld, q[2] + 0.001]], [0.0008, 0.0006, 0.0016], 'c_yk_bone', { color: 0xc8c4b4, rs: 4 }); }
  });
  hr.j.head.add(teeth); R.bits.teeth = teeth;
  // and the head is too long for its width
  hr.j.head.scale.set(940, 1140, 1000);
  hr.setExpression('fear');
  return R;
}
function animateTsurube(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as HRig, n = netOf(c) as { md?: string; mt?: number };
  const md = n.md ?? 'hide', m = R.m;
  // drop: 0 up in the leaves (the head ~5 m) .. 1 its face at a unit's face (~1.5 m)
  const target = md === 'hide' ? 0 : md === 'warn' ? 0.92 : md === 'bite' ? 1.04 : 0;
  const rate = md === 'hide' ? 1.1 : 9;
  const d = sm(m, 'd', target, rate, dt);
  // the head joint sits hips-height x TS_S over the body: up in the leaves at ~5.2 m, its chin down at ~0.9 m
  R.body.position.y = 5.2 - d * 4.3 - R.hr.j.hips.position.y * TS_S;
  // it turns slowly on the rope, and shudders when it bites
  R.body.rotation.y = Math.sin(t * 0.7) * 0.5 * (1 - d) + (md === 'bite' ? Math.sin(t * 30) * 0.06 : 0);
  R.body.rotation.z = Math.sin(t * 1.3) * 0.05 * (1 - d * 0.5);
  const P: HPose = {};
  // the head tips back to look up at the unit's face from under the brows, cocked when it grins
  set(P, 'neck', 0, 0, 0); set(P, 'head', -0.25 * d, Math.sin(t * 0.4) * 0.25 * (1 - d), md === 'warn' ? 0.3 : 0);
  P.blink = 0;
  R.hr.applyPose(P);
  if (md === 'bite' || md === 'warn') R.hr.setExpression(md === 'bite' ? 'pain' : 'grin');
  R.hr.faceTick(dt);
}
function thinkTsurube(c: Creature, dt: number): boolean {
  c.mem.persistent = true; c.mem.noCap = true;
  stop(c); c.setState('idle');
  const n = net(c) as { md?: string; mt?: number };
  n.mt = (n.mt ?? 0) + dt;
  if (n.md && n.md !== 'hide' && n.mt > (n.md === 'bite' ? 2.2 : 3.0)) { n.md = 'hide'; n.mt = 0; playAt('wood_creak', c, 0.7, 14, 0.7); }
  return true;
}
/** the drop: 'warn' stops a hand's breadth from the face and grins; 'bite' bites */
export function tsurubeDrop(c: Creature, kind: 'warn' | 'bite', p: Player | null) {
  const n = net(c) as { md?: string; mt?: number };
  n.md = kind; n.mt = 0;
  playAt('wood_creak', c, 1, 18, 0.6); playAt('carpet_rustle', c, 1, 16, 0.8);
  setTimeout(() => playAt(kind === 'bite' ? 'bh_crunch' : 'dread_hit', c, 1, 18), 260);
  if (kind === 'bite' && p && !p.body.dead) setTimeout(() => { if (Math.hypot(p.x - c.x, p.z - c.z) < 2.6) hitPlayer(c, p, 34, ['bite'], 0.4, ['head', 'neck']); }, 330);
}

// ---- the woman in the mask
function buildKuchi(): Rig {
  const hr = humanRig(KUCHI.app, KUCHI.o, { slit: 1, hairVolume: 1.25, lipstick: 0x8a1a1e, blush: 0.05 });
  const R = wrap(hr, 'kuchi', 0, 1.85);
  // the shears: tailor's shears far too long, two tapering steel blades with a bevelled edge crossing at a brass
  // pivot screw, a little open; bow handles of black lacquered iron, one round and one long for the fingers;
  // rust and old blood along the edges
  const sh = mesh((mb) => {
    if (blBuild(mb, 'yk_hito', 'shears')) return;
    mb.push(); mb.rotateZ(Math.PI);
    for (const s of [-1, 1]) {
      mb.push(); mb.rotateZ(s * 0.07);
      sculpt(mb, 10, 8, (p) => { const t = (p.y + 1) / 2, w = 0.011 * (1 - t * 0.85) + 0.002; p.set(p.x * w + (p.x * s > 0 ? 0 : -s * w * 0.3), -0.29 * t + 0.02, p.z * 0.0035 * (1 - t * 0.5) * (p.x * s > 0 ? 1 : 0.4)); }, 'c_yk_steel', { color: 0xd8dce0 });
      tube(mb, [[s * 0.0105, 0.0, 0.0], [s * 0.006, -0.14, 0.0], [s * 0.0025, -0.25, 0.0]], 0.0018, 'c_yk_steel', { color: 0x7a2a22, rs: 3 });
      tube(mb, [[0, 0.02, 0], [s * 0.012, 0.05, 0], [s * 0.02, 0.07, 0]], 0.005, 'jp_lacquer', { rs: 5 });
      const R0 = s > 0 ? 0.026 : 0.022, ry = s > 0 ? 1.0 : 1.5, pts: number[][] = [];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([s * 0.03 + Math.cos(a) * R0, 0.09 + Math.sin(a) * R0 * ry, 0]); }
      tube(mb, pts, 0.006, 'jp_lacquer', { closed: true, segs: 32, rs: 5 });
      mb.pop();
    }
    lathe(mb, 0, 0, 0, [[0.0001, 0.006], [0.008, 0.006], [0.009, 0.0], [0.008, -0.006], [0.0001, -0.006]], 8, 'brass', { color: 0xc8a050 });
    mb.pop();
  });
  sh.position.set(0, -0.06, 0.03); sh.rotation.set(Math.PI, 0, 0); sh.scale.setScalar(1.55);
  hr.j.handR.add(sh); R.bits.shears = sh;
  // the cut: from each corner of the mouth back along the cheek to the ear, gaping open on the side teeth, the
  // edges raw and swollen, sewn across with black thread that has torn through; old blood run down from it
  // round 37c: laid along the head's own surface (headPt), so it sits on the skin at the mouth's real height
  const L = headL(hr);
  const cut = mesh((mb) => {
    for (const sx of [-1, 1]) {
      // t 0 at the corner of the mouth .. 1 under the ear; dy up/down across the cut, out off the skin
      const C = (t: number, dy: number, out = 0.002): V3 => headPt(L, L.mouth + 0.0015 + Math.pow(t, 1.4) * (L.nose - L.mouth + 0.004) + dy * (1 - t * 0.55), sx * (0.17 + t * 1.42), out);
      const gape = (t: number) => 0.0022 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.0034;
      const lip = (up: number) => [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((t) => C(t, up * (gape(t) + 0.0016), 0.0032));
      // the open wound: dark and wet, wider halfway along where it has torn furthest
      ribbon(mb, (t) => C(t, 0, 0.0022), (t) => gape(t) * (1 - t * 0.35) + 0.0006, () => 0.0012, 'c_yk_flesh', { color: 0x2a0608, side: [0, 1, 0], segs: 20 });
      // the raw, swollen edges
      ttube(mb, lip(1), [0.0022, 0.0028, 0.003, 0.003, 0.0028, 0.0024, 0.0018, 0.001], 'c_yk_flesh', { color: 0x9a2a26, rs: 5 });
      ttube(mb, lip(-1), [0.0022, 0.0028, 0.0031, 0.003, 0.0028, 0.0024, 0.0018, 0.001], 'c_yk_flesh', { color: 0x7a1c1a, rs: 5 });
      // the side teeth bared all the way back, upper and lower
      teethRow(mb, (t) => C(0.04 + t * 0.62, gape(0.04 + t * 0.62) * 0.7, 0.0026), 9, true, 0.0058, 9420 + sx, { gum: 0x6a1a1a });
      teethRow(mb, (t) => C(0.04 + t * 0.62, -gape(0.04 + t * 0.62) * 0.7, 0.0026), 9, false, 0.0052, 9424 + sx, { gum: 0x6a1a1a });
      // black thread sewn across it, torn through
      for (let k = 0; k < 6; k++) { const t = 0.1 + k * 0.14, a = C(t - 0.025, gape(t) + 0.005, 0.0042), b = C(t + 0.025, -gape(t) - 0.005, 0.0042), mid = C(t, 0, 0.0052); ttube(mb, k % 3 === 1 ? [a, mid] : [a, mid, b], k % 3 === 1 ? [0.0009, 0.0006] : [0.0009, 0.0011, 0.0009], 'jp_lacquer', { color: 0x0e0a0a, rs: 3 }); }
      // old blood run down the cheek and jaw from the lower edge, following the skin
      for (let k = 0; k < 3; k++) {
        const t0 = 0.18 + k * 0.28, Ld = 0.016 + hashf(k, sx + 3, 9431) * 0.026, a0 = sx * (0.17 + t0 * 1.42), y0 = L.mouth + 0.0015 + Math.pow(t0, 1.4) * (L.nose - L.mouth + 0.004) - gape(t0) - 0.002;
        ttube(mb, [0, 0.33, 0.66, 1].map((u) => headPt(L, y0 - u * Ld, a0 + sx * u * 0.04, 0.0018)), [0.0018, 0.0015, 0.0012, 0.0008], 'c_yk_flesh', { color: 0x5a0c0c, rs: 4 });
      }
    }
  });
  cut.visible = false; hr.j.head.add(cut); R.bits.cut = cut;
  hr.setExpression('neutral');
  return R;
}
let kuchiMaskOff = false;
function animateKuchi(rig: Rig, c: Creature, t: number, dt: number) {
  const R = rig as HRig, n = netOf(c) as { md?: string; go?: number; mask?: number };
  const off = (n.mask ?? 1) === 0;
  if ((R.m.off ?? 0) !== (off ? 1 : 0)) {
    R.m.off = off ? 1 : 0;
    const o: Outfit = { ...KUCHI.o };
    if (off) delete o.face;
    R.hr.setOutfit(o);
    R.hr.setExpression(off ? 'happy' : 'neutral');
    if (R.bits.cut) R.bits.cut.visible = off;
    kuchiMaskOff = off;
  }
  const m = R.m, go = sm(m, 'go', n.go ?? 0, 5, dt);
  m.ph = (m.ph ?? 0) + dt * go * 5.5;
  const P: HPose = {};
  walkPose(P, m.ph, go, 0.3);
  const md = n.md ?? 'stand';
  const ask = sm(m, 'ask', md === 'ask' || md === 'ask2' ? 1 : 0, 4, dt), cut = sm(m, 'cut', md === 'cut' ? 1 : 0, 10, dt);
  // asking: the head tilts, the free hand at the mask (pulling it down on the second asking)
  set(P, 'neck', 0.1 * ask, 0, 0.18 * ask); set(P, 'head', 0.08 * ask, 0, 0.22 * ask);
  set(P, 'uarmL', -0.5 * ask - (md === 'ask2' ? 0.6 : 0), 0, 0.2 * ask); set(P, 'farmL', -1.9 * ask, 0, 0.2 * ask);
  // the shears held low by the thigh, raised for the cut
  set(P, 'uarmR', -0.15 - cut * 2.2, 0, -0.06 - cut * 0.2); set(P, 'farmR', -0.25 - cut * 0.5, 0, 0);
  P.gripR = 1; P.blink = md === 'ask2' ? 0 : P.blink;
  R.hr.applyPose(P);
  R.hr.faceTick(dt);
}
function thinkKuchi(c: Creature, dt: number): boolean {
  c.mem.persistent = true; c.mem.noCap = true;
  const n = net(c) as { md?: string; go?: number; mask?: number };
  const p = G.local, z = zoneOf(c), cs = CS();
  n.go = 0;
  if (!p || p.zoneKey !== c.zoneKey || p.body.dead) { stop(c); return true; }
  const d = Math.hypot(p.x - c.x, p.z - c.z);
  const m = c.mem;
  m.t = (m.t ?? 0) + dt;
  const md = n.md ?? 'stand';
  if (md === 'gone') { m.gone = (m.gone ?? 0) + dt; if (m.gone > 1.2) cs.remove(c); return true; }
  if (md === 'stand') {
    // standing under a lamp, face turned to the unit; when it comes near she walks to it
    faceTo(c, p.x, p.z);
    if (d < 9) { n.md = 'come'; }
    stop(c); return true;
  }
  if (md === 'come') {
    if (d > 1.7) { n.go = 1; cs.moveTo(c, z, p.x, p.z, 1.6, dt, 1.6); return true; }
    stop(c); faceTo(c, p.x, p.z); n.md = 'ask'; m.askT = 0; ksSay(c, 'Am I pretty?', 'THE WOMAN IN THE MASK'); playAt('whisper', c, 0.8, 10);
    return true;
  }
  if (md === 'ask' || md === 'ask2') {
    stop(c); faceTo(c, p.x, p.z);
    m.askT = (m.askT ?? 0) + dt;
    // walking off while she asks: she is ahead of you again
    if (d > 6) {
      m.fled = (m.fled ?? 0) + 1;
      if (m.fled >= 3) { kuchiCut(c, p, 'She is faster than you.'); return true; }
      const a = Math.atan2(p.vz || Math.sin(p.facing), p.vx || Math.cos(p.facing));
      const tx = p.x + Math.cos(a) * 3.2, tz = p.z + Math.sin(a) * 3.2;
      if (walkable(z, Math.floor(tx), Math.floor(tz))) { c.x = tx; c.z = tz; }
      playAt('dread_hit', c, 0.8, 14);
      ksSay(c, md === 'ask2' ? 'Even now?' : 'Am I pretty?', 'THE WOMAN IN THE MASK');
      m.askT = 0;
      return true;
    }
    if (m.askT > 14) { m.askT = 0; ksSay(c, md === 'ask2' ? 'Even now?' : 'Am I pretty?', 'THE WOMAN IN THE MASK'); }
    return true;
  }
  if (md === 'cut') { stop(c); m.cutT = (m.cutT ?? 0) + dt; if (m.cutT > 1.4) { n.md = 'gone'; m.gone = 0; } return true; }
  if (md === 'leave') {
    n.go = 1;
    const away = { x: c.x + (c.x - p.x) * 3, z: c.z + (c.z - p.z) * 3 };
    cs.moveTo(c, z, away.x, away.z, 1.4, dt, 0.5);
    m.leaveT = (m.leaveT ?? 0) + dt;
    if (m.leaveT > 3.5) { n.md = 'gone'; m.gone = 0; }
    return true;
  }
  return true;
}
function kuchiCut(c: Creature, p: Player, line: string) {
  const n = net(c) as { md?: string };
  n.md = 'cut'; c.mem.cutT = 0;
  ksSay(c, line, 'THE WOMAN IN THE MASK');
  playAt('swing', c, 0.8, 10);
  setTimeout(() => { playAt('flesh_cut', c, 1, 12); playAt('limb_scream', c, 0.5, 12); if (Math.hypot(p.x - c.x, p.z - c.z) < 3) hitPlayer(c, p, 30, ['laceration', 'deep'], 0.3, ['head']); bus.emit('kisaragiRite', { kind: 'kuchisake', ok: false }); }, 420);
}
function kuchiAnswer(p: Player, c: Creature, a: 'yes' | 'no' | 'average' | 'candy') {
  const n = net(c) as { md?: string; mask?: number };
  const md = n.md ?? '';
  if (a === 'candy') {
    const it = p.allItems().find((i) => i.key === 'jp_bekkoame');
    if (!it) return;
    p.removeItem(it); bus.emit('inventoryChanged', p);
    ksSay(c, 'Sweet.', 'THE WOMAN IN THE MASK'); playAt('crinkle', c, 0.8, 8);
    n.md = 'leave'; c.mem.leaveT = 0; n.mask = 1;
    bus.emit('kisaragiRite', { kind: 'kuchisake', ok: true });
    return;
  }
  if (a === 'average') {
    ksSay(c, md === 'ask2' ? 'Ordinary...?' : 'Average...?', 'THE WOMAN IN THE MASK');
    playAt('whisper', c, 0.7, 8);
    n.md = 'leave'; c.mem.leaveT = 0; n.mask = 1;
    bus.emit('kisaragiRite', { kind: 'kuchisake', ok: true });
    return;
  }
  if (a === 'no') { kuchiCut(c, p, md === 'ask2' ? 'Then nobody will look at you either.' : 'Liar.'); ksOffend('kuchisake', c, true); return; }
  // yes
  if (md === 'ask') {
    n.md = 'ask2'; n.mask = 0; c.mem.askT = 0; c.mem.fled = 0;
    playAt('cloth', c, 0.8, 8);
    setTimeout(() => ksSay(c, 'Even now?', 'THE WOMAN IN THE MASK'), 700);
    return;
  }
  // yes twice: she makes you as pretty as she is
  kuchiCut(c, p, 'Then you will be pretty too.'); ksOffend('kuchisake', c, true);
}
creatureMenu('yk_kuchisake', (p, c, opts) => {
  const md = (netOf(c) as { md?: string }).md ?? '';
  if (md !== 'ask' && md !== 'ask2') return;
  opts.push({ label: 'Yes', action: () => kuchiAnswer(p, c, 'yes') });
  opts.push({ label: 'No', action: () => kuchiAnswer(p, c, 'no') });
  opts.push({ label: md === 'ask2' ? 'You look ordinary' : 'You look average', action: () => kuchiAnswer(p, c, 'average') });
  if (p.allItems().some((i) => i.key === 'jp_bekkoame')) opts.push({ label: 'Give the amber candy', action: () => kuchiAnswer(p, c, 'candy') });
});
creatureMenu('yk_kitsune', (p, c, opts) => {
  opts.push({ label: 'Bow your head', action: () => { p.emote?.('bow'); bus.emit('emote', p, 'bow'); } });
});

const hashF = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return ((h >>> 0) % 1000) / 1000; };

const COMMON = { temperament: 'neutral' as const, hp: 9999, walk: 0.9, run: 1.6, turn: 6, radius: 0.32, sight: 10, fov: 2.4, hearing: 1, zones: [KS_ZONE], weight: 0, diet: 'none' as const, flags: { immortal: true, noCorpse: true } };
const FX = def({
  ...COMMON, key: 'yk_kitsune', name: 'The Fox Wedding', code: 'KS-03 // KITSUNE NO YOMEIRI', threat: 3, height: 1.7, maxPerZone: 6,
  rule: { name: 'DO NOT WATCH THE WEDDING', text: 'When it rains while the sun is still out, the foxes are marrying. Six figures in fox masks walk the street to the shrine under a red umbrella, foxfire beside them. Go indoors, crouch behind something, or turn away until they pass. A fox mask of your own lets you look.', tell: 'Rain out of a clear sky. A bell, and wooden sandals in step.' },
  sounds: { idle: 'steps_far', alert: 'glass_clink' },
  scan: { cls: 'Procession / masked (Kisaragi)', notes: ['Six figures, each in a white fox mask. They walk at a wedding\'s pace from the east end of the street to the shrine and are not there afterwards.', 'Every one observed so far turned its head toward the observer at the same moment.', 'Two units who watched the whole procession were found in the graveyard at the far end of the street, wearing masks they had not brought.'] },
  gore: { blood: 'none', gib: false },
  build: buildFoxPooled, animate: animateFox, think: thinkFox,
});
const TS = def({
  ...COMMON, key: 'yk_tsurube', name: 'Tsurube-otoshi', code: 'KS-05 // THE DROP', threat: 4, walk: 0, run: 0, turn: 0, height: 3, radius: 0.6, maxPerZone: 1,
  rule: { name: 'DO NOT LINGER UNDER THE CAMPHOR', text: 'A head the size of a well bucket hangs on a rope in the old camphor over the road by the station. Walk under its branches; never stop there. Linger and it comes down to look at you. Linger again and it bites.', tell: 'A creak in the branches like a well rope, and no wind.' },
  sounds: { idle: 'wood_creak', alert: 'carpet_rustle', attack: 'bh_crunch' },
  scan: { cls: 'Arboreal / giant (Kisaragi)', notes: ['A human head two and a half times life size, no body, hanging on a rotten well rope in the camphor\'s canopy.', 'Comes down at speed to the height of the observer\'s face, then goes back up. The drop takes a third of a second.', 'Units who keep walking under the tree are not approached.'] },
  gore: { blood: 'none', gib: false },
  build: buildTsurube, animate: animateTsurube, think: thinkTsurube,
});
const KU = def({
  ...COMMON, key: 'yk_kuchisake', name: 'The Woman in the Mask', code: 'KS-06 // KUCHISAKE-ONNA', threat: 5, height: 1.85, maxPerZone: 1, walk: 1.6, run: 2.4,
  rule: { name: 'SHE IS NEITHER PRETTY NOR UGLY', text: 'After dark a tall woman in a long coat and a white mask stands under a lamp and asks if she is pretty. "No" and she cuts you. "Yes" and she takes off the mask and asks again; never say yes twice. Tell her she looks ordinary, or give her the amber candy. Walking away only puts her in front of you.', tell: 'A woman under a street lamp who was not there a moment ago.' },
  sounds: { idle: 'whisper', alert: 'dread_hit', attack: 'flesh_cut' },
  scan: { cls: 'Humanoid / masked (Kisaragi)', notes: ['Tall, a beige coat, a white surgical mask, shears in the right hand. Under the mask the mouth is cut open from both corners to the ears.', 'Asks the same question. Treats the answer as a contract.', 'Accepts amber candy (bekkōame) and leaves with it.'] },
  gore: { blood: 'none', gib: false },
  build: buildKuchi, animate: animateKuchi, think: thinkKuchi,
});
for (const d of [FX, TS, KU]) (d as unknown as { handlesSevered: boolean }).handlesSevered = true;
FX.animateGallery = (rig: Rig, t: number) => { const R = rig as HRig; const P: HPose = {}; walkPose(P, t * 3, 0.5, 0.2); R.hr.applyPose(P); };
KU.animateGallery = (rig: Rig, t: number) => { const R = rig as HRig; const P: HPose = {}; set(P, 'head', 0.08, 0, 0.22); set(P, 'neck', 0.1, 0, 0.18); set(P, 'uarmR', -0.15 - Math.max(0, Math.sin(t)) * 0.6, 0, -0.06); R.hr.applyPose(P); };

/** the wedding's members as the street spawns them (variant = place in the procession) */
export function spawnFox(zk: string, v: number, x: number, z: number): Creature | null {
  const c = CS()?.spawn?.('yk_kitsune', zk, x, z);
  if (!c) return null;
  (net(c) as { v?: number }).v = v;
  c.mem.persistent = true; c.mem.noCap = true;
  return c;
}
export const kuchisakeMaskOff = () => kuchiMaskOff;
// the street drives these (src/game/kisaragi.ts)
KS_HOOKS.tsurubeDrop = tsurubeDrop;
KS_HOOKS.spawnFox = spawnFox;
