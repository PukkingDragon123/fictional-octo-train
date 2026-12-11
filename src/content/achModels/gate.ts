// Achievement models, the gate and the lines (levels, multiplayer): each one modelled for its icon (kit.ts).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, pipe, helix, rivets, screw, nut, arc, spark, swirlTex } from './kit';

const PI = Math.PI;

/** RETUNED: the gate ring spun up: a copper-wound steel ring in clamps on green yokes over a hazard plinth, its
 *  membrane swirling, arcs jumping the coils, the destination drum on the plinth */
function gateRing(): THREE.Object3D {
  const root = new THREE.Group();
  const g = group(root, [0, 0, 0], [0, 0, 0]);
  const C = new THREE.Vector3(0, 0.56, 0), R = 0.4;
  const steel = mat('dark', 0x4a5458), copper = mat('copper'), paint = mat('paint', 0x4e7a48), yellow = mat('paint', 0xe8b52a);
  const ring = group(g, [C.x, C.y, C.z]);
  part(ring, tor(R, 0.07, 80, 18), steel);
  part(ring, tor(R - 0.075, 0.018, 80, 10), mat('chrome'));
  part(ring, tor(R + 0.07, 0.012, 80, 8), mat('brass'));
  // the windings: 24 coils of three turns each round the ring's tube
  const z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2;
    const t = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
    for (let k = -1; k <= 1; k++) {
      const c = part(ring, tor(0.082, 0.011, 20, 6), copper, [Math.cos(a) * R + t.x * k * 0.022, Math.sin(a) * R + t.y * k * 0.022, 0]);
      c.quaternion.setFromUnitVectors(z, t);
    }
  }
  // the clamps: six green blocks bolted across the ring
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    const cl = group(ring, [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, a - PI / 2]);
    part(cl, box(0.1, 0.2, 0.19, 0.02), paint);
    part(cl, box(0.11, 0.03, 0.2, 0.008), yellow, [0, 0.085, 0]);
    nut(cl, [-0.025, -0.05, 0.1], 0.016); nut(cl, [0.025, -0.05, 0.1], 0.016);
    rivets(cl, [[-0.03, 0.04, 0.097], [0.03, 0.04, 0.097]], 0.008);
  }
  // the membrane and its core
  const sw = new THREE.MeshBasicMaterial({ map: swirlTex(['#0e2a4a', '#1a5a8a', '#2a8ac8', '#5ac8f0', '#a8f0ff', '#f0ffff']), toneMapped: false });
  const mem = part(ring, new THREE.CircleGeometry(R - 0.07, 64), sw, [0, 0, -0.01]); mem.castShadow = false;
  part(ring, ball(0.05, 16, 12), mat('glow', 0xf0ffff), [0, 0, 0.0]);
  // arcs over the coils
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * PI * 2 + 0.3, a1 = a0 + 0.55 + (i % 2) * 0.3;
    arc(ring, [Math.cos(a0) * (R - 0.06), Math.sin(a0) * (R - 0.06), 0.06], [Math.cos(a1) * (R - 0.05), Math.sin(a1) * (R - 0.05), 0.07], 11 + i * 7, 0.007, 0xd8f8ff, 8);
  }
  arc(ring, [Math.cos(2.4) * (R - 0.08), Math.sin(2.4) * (R - 0.08), 0.03], [0, 0, 0.02], 99, 0.006, 0xffffff, 9);
  // the yokes and the plinth
  for (const s of [-1, 1]) {
    const y = group(g, [s * 0.47, 0.28, 0]);
    part(y, box(0.12, 0.56, 0.24, 0.02), paint);
    part(y, box(0.16, 0.06, 0.28, 0.01), yellow, [0, 0.28, 0]);
    rivets(y, [[-0.035, 0.18, 0.122], [0.035, 0.18, 0.122], [-0.035, -0.12, 0.122], [0.035, -0.12, 0.122]], 0.009);
    part(y, cyl(0.035, 0.035, 0.1, 18), mat('steel'), [-s * 0.07, 0.28, 0], [0, 0, PI / 2]);
    part(g, pipe([[s * 0.47, 0.02, 0.14], [s * 0.5, 0.2, 0.2], [s * 0.42, 0.5, 0.16], [s * 0.33, 0.7, 0.1]], 0.02, 30, 8), mat('rubber', s > 0 ? 0x1c1c1e : 0x7a2a1a));
  }
  part(g, box(1.16, 0.12, 0.42, 0.02), steel, [0, -0.04, 0]);
  const haz = document.createElement('canvas'); haz.width = 256; haz.height = 32;
  const hc = haz.getContext('2d')!; hc.fillStyle = '#e8b52a'; hc.fillRect(0, 0, 256, 32); hc.fillStyle = '#17150f';
  for (let x = -32; x < 288; x += 32) { hc.beginPath(); hc.moveTo(x, 32); hc.lineTo(x + 16, 32); hc.lineTo(x + 32, 0); hc.lineTo(x + 16, 0); hc.fill(); }
  const ht = new THREE.CanvasTexture(haz); ht.colorSpace = THREE.SRGBColorSpace;
  part(g, box(1.12, 0.05, 0.01, 0.002), new THREE.MeshStandardMaterial({ map: ht, roughness: 0.6 }), [0, -0.04, 0.212]);
  for (let i = 0; i < 6; i++) screw(g, [-0.5 + i * 0.2, 0.005, 0.212], 0.011, i);
  // the destination drum on the plinth front
  const dr = group(g, [0, 0.06, 0.2]);
  part(dr, box(0.3, 0.1, 0.1, 0.015), paint);
  part(dr, cyl(0.04, 0.04, 0.2, 10), mat('enamel', 0xf0e8d0), [0, 0.01, 0.04], [0, 0, PI / 2]);
  part(dr, box(0.008, 0.03, 0.01, 0.002), mat('glow', 0xff4a30), [0, 0.01, 0.085]);
  for (const s of [-1, 1]) part(dr, cyl(0.046, 0.046, 0.02, 16), mat('brass'), [s * 0.11, 0.01, 0.04], [0, 0, PI / 2]);
  return root;
}

/** OPEN LINE: the switchboard's red host plug driven home into a brass jack, the coiled cord behind it, sparks at
 *  the tip, the line lamp lit and the call going out in rings */
function hostPlug(): THREE.Object3D {
  const root = new THREE.Group();
  const p = group(root, [0, 0, 0], [0.15, 0.25, -0.72]);
  p.scale.set(1.6, 1, 1.6);
  const red = mat('bakelite', 0xc02a1c), brass = mat('brass'), black = mat('bakelite', 0x121212);
  // the boot, the handle (ridged grip), the ferrule, the sleeve, the ring and the tip
  part(p, lathe([[0, 0], [0.03, 0], [0.034, 0.02], [0.04, 0.08], [0.05, 0.12], [0, 0.12]], 24), mat('rubber'));
  for (let i = 0; i < 4; i++) part(p, tor(0.035 + i * 0.003, 0.004, 24, 6), mat('rubber', 0x2a2a2a), [0, 0.03 + i * 0.022, 0], [PI / 2, 0, 0]);
  const prof: [number, number][] = [[0, 0.12], [0.056, 0.12]];
  for (let i = 0; i < 6; i++) { const y = 0.13 + i * 0.058; prof.push([0.064, y + 0.01], [0.058, y + 0.03], [0.066, y + 0.05]); }
  prof.push([0.062, 0.5], [0, 0.5]);
  part(p, lathe(prof, 36), red);
  part(p, cyl(0.07, 0.068, 0.012, 36), mat('enamel', 0xf0e8d0), [0, 0.33, 0]);
  part(p, cyl(0.068, 0.068, 0.06, 36), brass, [0, 0.53, 0]);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * PI * 2; part(p, box(0.007, 0.05, 0.008, 0.002), mat('brass', 0xc8984a), [Math.sin(a) * 0.069, 0.53, Math.cos(a) * 0.069], [0, a, 0]); }
  part(p, cyl(0.046, 0.05, 0.04, 28), black, [0, 0.58, 0]);
  part(p, cyl(0.03, 0.03, 0.18, 24), mat('brass', 0xe8c070), [0, 0.69, 0]);
  part(p, cyl(0.026, 0.026, 0.02, 20), black, [0, 0.79, 0]);
  part(p, cyl(0.028, 0.028, 0.04, 20), mat('brass', 0xe8c070), [0, 0.82, 0]);
  part(p, cyl(0.022, 0.022, 0.018, 20), black, [0, 0.849, 0]);
  part(p, lathe([[0, 0.858], [0.027, 0.858], [0.027, 0.88], [0.018, 0.905], [0, 0.912]], 20), mat('chrome'));
  // the coiled cord out of the boot, then loose
  part(p, helix(0.045, 0.012, 4, 0, -0.22), mat('rubber', 0x3a1612));
  part(p, pipe([[0.045, -0.22, 0], [0.0, -0.3, 0.04], [-0.06, -0.33, 0.1]], 0.012, 20, 8), mat('rubber', 0x3a1612));
  // the jack's mouth round the tip: a brass collar, the line lamp lit beside it
  part(p, cyl(0.05, 0.05, 0.05, 28, true), brass, [0, 0.89, 0]);
  part(p, tor(0.05, 0.008, 28, 8), mat('brass', 0xf0c868), [0, 0.915, 0], [PI / 2, 0, 0]);
  part(p, tor(0.05, 0.006, 28, 8), mat('brass', 0xa87a38), [0, 0.865, 0], [PI / 2, 0, 0]);
  const lamp = group(p, [0.075, 0.89, 0], [0, 0, -PI / 2]);
  part(lamp, cyl(0.026, 0.03, 0.02, 20), mat('chrome'));
  part(lamp, ball(0.021, 16, 10), mat('glow', 0x8affa0), [0, 0.014, 0]);
  // sparks round the tip
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2, d: V3 = [Math.cos(a), 0.35, Math.sin(a)];
    spark(p, [Math.cos(a) * 0.055, 0.93, Math.sin(a) * 0.055], d, 0.05 + (i % 3) * 0.02, i % 2 ? 0xfff0a0 : 0xc8ffd8);
  }
  // the call going out: arcs either side of the tip, facing the viewer
  root.updateMatrixWorld(true);
  const tip = p.localToWorld(new THREE.Vector3(0, 0.95, 0));
  for (let k = 0; k < 3; k++) for (const side of [0, PI]) {
    const rr = part(root, tor(0.15 + k * 0.1, 0.017 - k * 0.003, 40, 8, 1.15), mat('glow', [0xc8ffd8, 0x8affa0, 0x48dc70][k]), [tip.x, tip.y, tip.z], [0, 0, side - 0.55 + PI / 4]);
    rr.castShadow = false;
  }
  return root;
}

export const GATE: Record<string, AchModel> = {
  ACH_GATE_TUNE: { build: gateRing, view: { yaw: -26, pitch: -9, fov: 30 } },
  ACH_HOST: { build: hostPlug, view: { yaw: 18, pitch: -12, fov: 30 } },
};
