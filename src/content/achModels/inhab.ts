// Achievement models, the inhabitants: each one modelled for its icon (kit.ts), never the game's creature meshes.
import * as THREE from 'three';
import { type AchModel, mat, part, group, box, cyl, tor, ball, lathe, pipe, rivets, screw, labelTex } from './kit';

const PI = Math.PI;

/** a brain: a long ellipsoid folded into gyri, a fissure between the halves, a flat underside */
function brainGeo(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.16, 120, 80);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    n.copy(v).normalize();
    const f = Math.sin(n.x * 22 + Math.sin(n.y * 9) * 2.4) * Math.sin(n.y * 20 + Math.sin(n.z * 11) * 2.2) + Math.sin(n.z * 25 + n.x * 7) * 0.55;
    let d = 0.014 * (1 - Math.abs(f)) - 0.007;
    d -= 0.034 * Math.exp(-Math.pow(n.x / 0.07, 2)) * Math.max(0, n.y + 0.25);
    v.addScaledVector(n, d);
    v.x *= 0.95; v.y *= 0.8; v.z *= 1.2;
    if (v.y < -0.07) v.y = -0.07 + (v.y + 0.07) * 0.35;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** GREY MATTER: an inhabitant's brain in a specimen jar of lit green fluid, two electrodes through a brass lid,
 *  their cables coiling off, a lamp on the lid, a ward label, rivets round a brass foot, bubbles rising */
function brainJar(): THREE.Object3D {
  const root = new THREE.Group();
  const j = group(root, [0, 0, 0], [0.06, 0, 0.05]);
  const brass = mat('brass'), dark = mat('dark', 0x2e3234);
  // the foot: a brass ring on a dark iron base, rivets round it, three feet
  part(j, lathe([[0, -0.1], [0.33, -0.1], [0.335, -0.085], [0.32, -0.06], [0, -0.06]], 48), dark);
  part(j, lathe([[0, -0.06], [0.315, -0.06], [0.315, -0.02], [0.3, -0.005], [0, -0.005]], 48), brass);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; part(j, new THREE.SphereGeometry(0.011, 10, 6, 0, PI * 2, 0, PI / 2), mat('steel'), [Math.sin(a) * 0.316, -0.04, Math.cos(a) * 0.316], [PI / 2, a, 0]); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.5; part(j, box(0.07, 0.05, 0.05, 0.01), dark, [Math.sin(a) * 0.27, -0.12, Math.cos(a) * 0.27], [0, a, 0]); }
  // the fluid, its bright meniscus, the brain and its stem
  part(j, lathe([[0, 0.0], [0.268, 0.0], [0.268, 0.47], [0, 0.47]], 48), mat('liquid', 0x3ad860));
  const men = part(j, cyl(0.268, 0.268, 0.006, 48), mat('glow', 0xb8ffc8), [0, 0.47, 0]); men.castShadow = false;
  (men.material as THREE.MeshBasicMaterial).transparent = true; (men.material as THREE.MeshBasicMaterial).opacity = 0.5;
  const flesh = mat('flesh', 0xf4b8c0);
  const br = part(j, brainGeo(), flesh, [0, 0.29, 0.01], [0.12, -0.5, 0], 1.38);
  const cb = part(j, new THREE.SphereGeometry(0.075, 48, 24), mat('flesh', 0xd89aa2), [0.05, 0.17, -0.12], [0.3, -0.5, 0], [1.5, 0.7, 0.95]);
  for (let i = 0; i < 6; i++) part(cb, tor(0.06 - i * 0.004, 0.006, 32, 6), mat('flesh', 0xb87880), [0, -0.03 + i * 0.012, 0], [PI / 2, 0, 0], [1, 1, 1]);
  part(j, cyl(0.026, 0.034, 0.16, 16), mat('flesh', 0xc8949a), [0.03, 0.07, -0.05], [0.3, 0, -0.1]);
  void br;
  // bubbles rising off the stem
  for (let i = 0; i < 12; i++) part(j, ball(0.006 + (i % 3) * 0.004, 10, 8), mat('glow', 0xe8fff0), [Math.sin(i * 2.3) * 0.16, 0.05 + i * 0.034, Math.cos(i * 1.7) * 0.15 + 0.05]);
  // the jar: thick glass with a lip, a rolled shoulder
  part(j, lathe([[0.27, -0.004], [0.285, 0.0], [0.29, 0.03], [0.29, 0.5], [0.275, 0.56], [0.235, 0.6], [0.232, 0.64]], 64), mat('glass'));
  part(j, tor(0.29, 0.006, 64, 6), mat('glass'), [0, 0.03, 0], [PI / 2, 0, 0]);
  // the ward label on the front
  const lab = new THREE.MeshStandardMaterial({ map: labelTex(41, { band: '#3a7a4a' }), roughness: 0.9, side: THREE.DoubleSide });
  part(j, new THREE.CylinderGeometry(0.293, 0.293, 0.1, 32, 1, true, -0.62, 1.24), lab, [0, 0.075, 0]);
  // the lid: knurled brass, four screws, a lamp, two terminals with electrodes through to the brain
  part(j, lathe([[0, 0.61], [0.24, 0.61], [0.248, 0.63], [0.248, 0.665], [0.235, 0.69], [0.15, 0.71], [0.13, 0.74], [0, 0.745]], 48), brass);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * PI * 2; part(j, box(0.008, 0.03, 0.012, 0.002), mat('brass', 0xc89a48), [Math.sin(a) * 0.249, 0.647, Math.cos(a) * 0.249], [0, a, 0]); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; const s = screw(j, [Math.sin(a) * 0.19, 0.703, Math.cos(a) * 0.19], 0.014, a); s.rotation.x = -PI / 2 + 0.1; }
  const lamp = group(j, [0, 0.705, 0.16], [-0.25, 0, 0]);
  part(lamp, cyl(0.032, 0.036, 0.022, 20), brass, [0, 0, 0]);
  part(lamp, ball(0.024, 16, 10), mat('glow', 0x96ffb0), [0, 0.016, 0]);
  for (const x of [-0.075, 0.075]) {
    part(j, cyl(0.022, 0.026, 0.05, 6), mat('bakelite', 0x141414), [x, 0.76, -0.02]);
    part(j, cyl(0.012, 0.012, 0.03, 12), mat('copper'), [x, 0.795, -0.02]);
    part(j, cyl(0.007, 0.007, 0.42, 10), mat('copper'), [x * 0.7, 0.52, 0.0], [0, 0, x > 0 ? 0.05 : -0.05]);
    part(j, ball(0.013, 12, 8), mat('chrome'), [x * 0.55, 0.32, 0.0]);
  }
  // the cables: off the terminals, up and away in loose coils
  part(j, pipe([[-0.075, 0.8, -0.02], [-0.1, 0.92, -0.05], [-0.25, 0.97, -0.08], [-0.36, 0.88, -0.02], [-0.33, 0.76, 0.06], [-0.42, 0.7, 0.1]], 0.016, 60, 10), mat('rubber', 0x9a2a1e));
  part(j, pipe([[0.075, 0.8, -0.02], [0.12, 0.95, -0.06], [0.28, 0.99, -0.04], [0.38, 0.9, 0.02], [0.36, 0.8, 0.08], [0.45, 0.74, 0.12]], 0.016, 60, 10), mat('rubber', 0x1c1c1e));
  rivets(j, [[-0.21, 0.66, 0.12], [0.21, 0.66, 0.12]], 0.008, brass, [0, 0, 0]);
  return root;
}

export const INHAB: Record<string, AchModel> = {
  ACH_BRAIN: { build: brainJar, view: { yaw: 24, pitch: -8, fov: 30 } },
};
