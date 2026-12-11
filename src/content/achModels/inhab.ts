// Achievement models, the inhabitants: each one modelled for its icon (kit.ts), never the game's creature meshes.
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, helix, pipe, rivets, screw, spark, arc, labelTex } from './kit';
import { A, gold, tmat, sheet, screen, smoke, chain, coin, book, leaf, tag, grip, jar, waves, jewel, band, glassB, fluidB, glints } from './parts';

const PI = Math.PI;

/** a brain: a long ellipsoid folded into gyri, a fissure between the halves, a flat underside */
function brainGeo(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.16, 180, 120);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), cols: number[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    n.copy(v).normalize();
    const s = Math.sin(15 * n.y + 3.0 * Math.sin(7 * n.x + 2.2 * Math.sin(5.5 * n.z)) + 2.4 * Math.sin(6.5 * n.z + 1.4 * n.x));
    const ridge = Math.min(1, Math.abs(s) * 2.0);
    let d = 0.03 * ridge - 0.022;
    cols.push(...[0.22 + ridge * 0.78, 0.12 + ridge * 0.74, 0.16 + ridge * 0.74]);
    d -= 0.034 * Math.exp(-Math.pow(n.x / 0.07, 2)) * Math.max(0, n.y + 0.25);
    v.addScaledVector(n, d);
    v.x *= 0.95; v.y *= 0.8; v.z *= 1.2;
    if (v.y < -0.07) v.y = -0.07 + (v.y + 0.07) * 0.35;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (Math.abs(v.x) < 0.012 && v.y > -0.02) { cols[i * 3] *= 0.55; cols[i * 3 + 1] *= 0.5; cols[i * 3 + 2] *= 0.55; } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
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
  part(j, lathe([[0, 0.0], [0.268, 0.0], [0.268, 0.47], [0, 0.47]], 48), new THREE.MeshStandardMaterial({ color: 0x1a6a3a, emissive: 0x0e4a24, emissiveIntensity: 0.5, roughness: 0.3, transparent: true, opacity: 0.75, envMapIntensity: 0.2, side: THREE.BackSide, depthWrite: false }));
  const men = part(j, cyl(0.268, 0.268, 0.006, 48), mat('glow', 0x6ad890), [0, 0.47, 0]); men.castShadow = false;
  (men.material as THREE.MeshBasicMaterial).transparent = true; (men.material as THREE.MeshBasicMaterial).opacity = 0.5;
  const flesh = new THREE.MeshStandardMaterial({ color: 0xffbcc8, vertexColors: true, roughness: 0.5, metalness: 0 });
  const br = part(j, brainGeo(), flesh, [0, 0.27, 0.0], [0.25, -0.75, 0], 1.25);
  const cb = part(j, new THREE.SphereGeometry(0.075, 48, 24), mat('flesh', 0xd89aa2), [0.05, 0.17, -0.12], [0.3, -0.5, 0], [1.5, 0.7, 0.95]);
  for (let i = 0; i < 6; i++) part(cb, tor(0.06 - i * 0.004, 0.006, 32, 6), mat('flesh', 0xb87880), [0, -0.03 + i * 0.012, 0], [PI / 2, 0, 0], [1, 1, 1]);
  part(j, cyl(0.026, 0.034, 0.16, 16), mat('flesh', 0xc8949a), [0.03, 0.07, -0.05], [0.3, 0, -0.1]);
  void br;
  // bubbles rising off the stem
  for (let i = 0; i < 12; i++) part(j, ball(0.006 + (i % 3) * 0.004, 10, 8), mat('glow', 0xe8fff0), [Math.sin(i * 2.3) * 0.16, 0.05 + i * 0.034, Math.cos(i * 1.7) * 0.15 + 0.05]);
  // the jar: thick glass with a lip, a rolled shoulder
  const clear = new THREE.MeshPhysicalMaterial({ color: 0xe8fff8, roughness: 0.08, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 0.35, specularIntensity: 0.5, side: THREE.BackSide });
  const hi = new THREE.MeshBasicMaterial({ color: 0xf0fff8, transparent: true, opacity: 0.7, toneMapped: false });
  for (const [a, w] of [[-0.62, 0.03], [-0.48, 0.012], [0.7, 0.014]] as [number, number][]) part(j, box(w, 0.42, 0.004, 0.001), hi, [Math.sin(a) * 0.293, 0.3, Math.cos(a) * 0.293], [0, a, 0]).castShadow = false;
  part(j, lathe([[0.27, -0.004], [0.285, 0.0], [0.29, 0.03], [0.29, 0.5], [0.275, 0.56], [0.235, 0.6], [0.232, 0.64]], 64), clear);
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

const I = {
  ACH_FIRST_SCAN: A((g) => {
    const sc = group(g, [0, 0, 0], [0, -0.5, 0]);
    part(sc, box(0.36, 0.16, 0.14, 0.04), mat('paint', 0xe8b52a), [0, 0.1, 0]);
    part(sc, box(0.3, 0.06, 0.15, 0.02), mat('dark', 0x2a2e32), [-0.02, 0.2, 0]);
    grip(sc, [-0.08, -0.06, 0], [0, 0, 0.25], 0.22, 0.04, mat('rubber'), 4, mat('dark'));
    part(sc, cyl(0.08, 0.1, 0.08, 28), mat('dark', 0x2a2e32), [0.21, 0.1, 0], [0, 0, PI / 2]);
    part(sc, tor(0.08, 0.016, 28, 8), mat('chrome'), [0.25, 0.1, 0], [0, PI / 2, 0]);
    part(sc, cyl(0.066, 0.066, 0.01, 24), mat('glow', 0x96ffb0), [0.252, 0.1, 0], [0, 0, PI / 2]);
    part(sc, new THREE.PlaneGeometry(0.12, 0.06), tmat(screen('#0a2010', '#48dc70', 'grid'), 0, 0, true), [-0.04, 0.236, 0], [-PI / 2, 0, 0]);
    jewel(sc, [-0.14, 0.12, 0.07], 0.016, 0xff4030);
    const bm = new THREE.MeshBasicMaterial({ color: 0x48dc70, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
    part(sc, cyl(0.07, 0.26, 0.5, 28, true), bm, [0.52, 0.1, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; part(sc, pipe([[0.26, 0.1 + Math.sin(a) * 0.07, Math.cos(a) * 0.07], [0.76, 0.1 + Math.sin(a) * 0.26, Math.cos(a) * 0.26]], 0.006, 2, 4), mat('glow', 0x96ffb0)); }
    for (let k = 0; k < 3; k++) part(sc, tor(0.12 + k * 0.06, 0.008, 28, 4), mat('glow', 0xc8ffd0), [0.4 + k * 0.12, 0.1, 0], [0, PI / 2, 0]);
  }, 30, -8),
  ACH_CENSUS: A((g) => {
    part(g, box(0.62, 0.04, 0.62, 0.01), mat('steel', 0x8a9296));
    for (const [x, z] of [[-0.31, 0], [0.31, 0], [0, -0.31], [0, 0.31]] as [number, number][]) part(g, box(x ? 0.02 : 0.64, 0.06, z ? 0.02 : 0.64, 0.006), mat('steel', 0x9aa2a8), [x, 0.04, z]);
    const cs = [0x48dc70, 0xe8b52a, 0x6ac8f0, 0xe85a8a, 0x48dc70, 0xc06af0, 0xe8b52a, 0x6ac8f0, 0xff7a30];
    for (let i = 0; i < 9; i++) { const x = -0.19 + (i % 3) * 0.19, z = -0.19 + Math.floor(i / 3) * 0.19; jar(g, [x, 0.02, z], 0.07, 0.16, cs[i], mat('brass', 0xc8a050)); part(g, ball(0.035, 12, 8), mat('glow', cs[i]), [x, 0.08, z]); }
  }, 22, 26),
  ACH_TAME: A((g) => {
    const c = group(g, [0, 0, 0], [0.55, 0, 0.15]);
    part(c, tor(0.24, 0.035, 48, 8), mat('cloth', 0xc8301e), [0, 0, 0], [0, 0, 0], [1, 1, 1.6]);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; part(c, cyl(0.016, 0.02, 0.03, 10), mat('chrome'), [Math.cos(a) * 0.272, Math.sin(a) * 0.272, 0], [0, 0, a - PI / 2]); }
    part(c, box(0.08, 0.06, 0.04, 0.01), mat('brass'), [0, -0.24, 0]); part(c, tor(0.03, 0.008, 16, 6), mat('chrome'), [0, -0.3, 0], [PI / 2, 0, 0]);
    const t = group(g, [0, -0.2, 0.2], [-0.2, 0, 0.1]);
    part(t, slab([...circle(0.09, 32)], 0.016, 0.005), gold());
    part(t, slab([[-0.02, 0.03], [0.0, 0.0], [0.02, 0.03], [0.0, 0.06]].map(([x, y]) => [x * 1.6, y * 1.4 - 0.05] as [number, number]), 0.02, 0.003), mat('enamel', 0xc8301e), [0, 0, 0.002]);
    for (const [x, y] of [[-0.035, 0.03], [0, 0.045], [0.035, 0.03]] as [number, number][]) part(t, ball(0.016, 10, 8), mat('enamel', 0xc8301e), [x, y, 0.01], [0, 0, 0], [1, 1, 0.5]);
  }, 10, 18),
  ACH_NOISE: A((g) => {
    const d = group(g, [0, 0, 0], [0, 0, -0.65]);
    part(d, cyl(0.06, 0.06, 0.22, 6), mat('steel', 0x8a9298), [0, -0.35, 0]);
    part(d, helix(0.06, 0.03, 3.5, -0.24, 0.14), mat('chrome'));
    part(d, cyl(0.04, 0.04, 0.38, 16), mat('steel', 0xc8ccd0), [0, -0.05, 0]);
    const tp = group(g, [0.17, 0.3, 0.04], [0.5, 0.2, -1.1]);
    part(tp, helix(0.06, 0.03, 1.6, -0.08, 0.1), mat('chrome')); part(tp, cyl(0.04, 0.04, 0.18, 16), mat('steel', 0xc8ccd0), [0, 0.01, 0]); part(tp, lathe([[0.075, 0], [0.04, 0.06], [0, 0.1]], 16), mat('chrome'), [0, 0.1, 0]);
    for (let i = 0; i < 9; i++) spark(g, [0.08, 0.14, 0.04], [Math.sin(i * 0.7) * 1.2, Math.cos(i * 0.7), 0.3], 0.12 + (i % 3) * 0.05, i % 2 ? 0xffe070 : 0xff9030);
    part(g, ball(0.05, 12, 8), mat('glow', 0xfff0c0), [0.08, 0.14, 0.04]);
  }, 18, -8),
  ACH_FIELDWORK: A((g) => {
    const b = group(g, [0, 0, 0], [0.35, -0.55, 0]);
    for (const x of [-0.13, 0.13]) { part(b, cyl(0.1, 0.1, 0.26, 28), mat('rubber', 0x2a3a2a), [x, 0, 0], [PI / 2, 0, 0]); part(b, cyl(0.115, 0.11, 0.1, 28), mat('rubber', 0x2a3a2a), [x, 0, 0.18], [PI / 2, 0, 0]); part(b, tor(0.105, 0.014, 28, 6), mat('chrome'), [x, 0, 0.235]); part(b, cyl(0.09, 0.09, 0.01, 24), mat('glow', 0x6ad8f0), [x, 0, 0.232], [PI / 2, 0, 0]); part(b, cyl(0.06, 0.07, 0.08, 20), mat('rubber', 0x111111), [x, 0, -0.16], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) part(b, tor(0.102, 0.008, 28, 4), mat('dark', 0x1a1a1a), [x, 0, -0.08 + i * 0.06]); }
    part(b, box(0.16, 0.06, 0.2, 0.02), mat('dark', 0x2a2e32), [0, 0.02, 0]); part(b, cyl(0.035, 0.035, 0.05, 16), mat('brass'), [0, 0.07, 0.04]);
    part(g, pipe([[-0.25, 0.04, -0.1], [-0.4, -0.2, 0.0], [-0.1, -0.38, 0.1], [0.2, -0.3, 0.08], [0.25, 0.05, -0.05]], 0.012, 40, 6), mat('cloth', 0x5a3a1e));
    part(g, new THREE.SphereGeometry(0.11, 12, 8, 0, PI * 2, 0, 0.5), mat('glow', 0xffffff), [0.08, 0.04, 0.22], [1.1, 0, 0], [0.3, 0.3, 0.05]);
  }, 10, -10),
  ACH_UNETHICAL: A((g) => {
    const s = group(g, [0, 0, 0], [0, 0.3, -0.85]);
    part(s, cyl(0.075, 0.075, 0.5, 28, true), glassB()); glints(s, 0.075, -0.2, 0.4);
    part(s, cyl(0.068, 0.068, 0.34, 24), fluidB(0x48dc70), [0, -0.07, 0]);
    for (let i = 0; i < 8; i++) part(s, box(0.03 + (i % 2) * 0.02, 0.006, 0.004, 0.001), mat('dark', 0x101010), [0.06, -0.2 + i * 0.05, 0.04], [0, 0.6, 0]);
    part(s, cyl(0.064, 0.064, 0.04, 24), mat('rubber', 0x1a1a1a), [0, 0.11, 0]); part(s, cyl(0.016, 0.016, 0.28, 12), mat('chrome'), [0, 0.26, 0]);
    part(s, cyl(0.06, 0.06, 0.02, 20), mat('chrome'), [0, 0.4, 0]); part(s, box(0.24, 0.025, 0.05, 0.01), mat('chrome'), [0, 0.24, 0]);
    part(s, lathe([[0.075, 0], [0.05, 0.03], [0.02, 0.05], [0.014, 0.08]], 20), mat('chrome'), [0, -0.27, 0], [PI, 0, 0]);
    part(s, cyl(0.005, 0.004, 0.24, 8), mat('chrome', 0xf8fafa), [0, -0.45, 0]);
    part(g, lathe([[0, 0], [0.025, 0.02], [0.03, 0.045], [0.02, 0.065], [0, 0.09]], 14), mat('glow', 0x96ffb0), [0.29, -0.35, 0.02], [PI, 0, 0]);
  }, 20, -8),
  ACH_FIELD_KIT: A((g) => {
    const k = group(g, [0, 0, 0], [0, -0.25, 0]);
    part(k, box(0.62, 0.14, 0.36, 0.03), mat('paint', 0x6a7a4a), [0, 0.07, 0]);
    part(k, box(0.56, 0.02, 0.3, 0.006), mat('cloth', 0x2a2a2a), [0, 0.135, 0]);
    const lid = group(k, [0, 0.14, -0.18], [-1.7, 0, 0]); part(lid, box(0.62, 0.36, 0.06, 0.03), mat('paint', 0x6a7a4a), [0, 0.0, 0.18], [PI / 2, 0, 0]); part(lid, box(0.56, 0.02, 0.3, 0.006), mat('cloth', 0x3a3a3a), [0, 0.04, 0.18], [PI / 2, 0, 0]);
    for (const x of [-0.2, 0.2]) { part(k, box(0.06, 0.04, 0.02, 0.006), mat('chrome'), [x, 0.11, 0.185]); }
    part(k, box(0.12, 0.08, 0.02, 0.02), mat('enamel', 0xf0ead8), [0, 0.07, 0.185]); part(k, box(0.06, 0.016, 0.004, 0.001), mat('enamel', 0xc8301e), [0, 0.07, 0.197]); part(k, box(0.016, 0.06, 0.004, 0.001), mat('enamel', 0xc8301e), [0, 0.07, 0.197]);
    const cs = [0x48dc70, 0xe8b52a, 0xe85a8a, 0x6ac8f0, 0xff7a30];
    for (let i = 0; i < 5; i++) { const v = group(k, [-0.2 + i * 0.1, 0.2, 0.02], [-0.25, 0, 0]); part(v, cyl(0.035, 0.035, 0.22, 20, true), glassB()); part(v, cyl(0.03, 0.03, 0.14, 16), fluidB(cs[i]), [0, -0.03, 0]); part(v, cyl(0.04, 0.04, 0.04, 16), mat('rubber', 0x2a2a2a), [0, 0.12, 0]); part(v, ball(0.02, 10, 8), mat('glow', cs[i]), [0, -0.04, 0]); }
  }, 18, 20),
  ACH_SCAN_10: A((g) => {
    const n = group(g, [0, 0, 0], [-1.0, 0, 0.18]);
    part(n, box(0.4, 0.5, 0.03, 0.01), mat('cloth', 0x3a2a1e));
    for (let i = 0; i < 3; i++) leaf(n, [0.01, -0.005, 0.017 + i * 0.004], [0, 0, 0], 0.36, 0.46, sheet(40 + i), 0.002);
    for (let i = 0; i < 9; i++) part(n, tor(0.022, 0.005, 14, 5, PI * 1.6), mat('chrome'), [-0.2, 0.21 - i * 0.052, 0.01], [0, PI / 2, 0]);
    part(n, box(0.02, 0.5, 0.034, 0.002), mat('enamel', 0xe8b52a), [0.17, 0, 0.0]);
    const p = group(g, [0.12, 0.08, 0.06], [-0.4, 0.3, 0.9]);
    part(p, cyl(0.022, 0.022, 0.4, 6), mat('enamel', 0xf0c020)); part(p, lathe([[0.022, 0], [0.008, 0.06], [0.0, 0.075]], 6), mat('wood', 0xe8c090), [0, 0.2, 0]); part(p, cyl(0.004, 0.0, 0.015, 6), mat('dark', 0x111111), [0, 0.272, 0]);
    part(p, cyl(0.023, 0.023, 0.04, 12), mat('brass'), [0, -0.21, 0]); part(p, cyl(0.022, 0.022, 0.05, 12), mat('rubber', 0xe86a8a), [0, -0.25, 0]);
  }, 14, 30),
  ACH_SCAN_25: A((g) => {
    const m = group(g, [0, 0, 0], [0.2, -0.4, -0.55]);
    part(m, tor(0.22, 0.03, 48, 12), gold(), [0, 0.18, 0]);
    part(m, cyl(0.205, 0.205, 0.012, 40), glassB(), [0, 0.18, 0], [PI / 2, 0, 0]);
    part(m, new THREE.SphereGeometry(0.2, 16, 8, 0, PI * 2, 0, 0.5), mat('glow', 0xffffff), [-0.06, 0.26, 0.02], [0.4, 0, 0.6], [0.35, 0.35, 0.05]);
    part(m, cyl(0.035, 0.035, 0.08, 16), gold(), [0, -0.08, 0]);
    grip(m, [0, -0.26, 0], [0, 0, 0], 0.3, 0.042, mat('wood', 0x6a3a1e), 3, gold());
    const f = group(g, [0.06, 0.02, -0.15], [0.3, 0, 0.7]);
    part(f, cyl(0.005, 0.004, 0.44, 6), mat('bone', 0xf0ece0));
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) part(f, box(0.08 - Math.abs(i - 6) * 0.008, 0.02, 0.003, 0.001), mat('cloth', [0x2a6ab8, 0x48a8d8][i % 2]), [s * (0.04 - Math.abs(i - 6) * 0.004), -0.14 + i * 0.026, 0], [0, 0, s * 0.5]);
  }, 14, -8),
  ACH_KILL_1: A((g) => {
    const c = group(g, [0, 0, 0], [0, 0.2, -0.6]);
    const red = mat('paint', 0xb82a1e);
    part(c, pipe([[0, -0.4, 0], [0, 0.25, 0], [0.02, 0.36, 0], [0.1, 0.42, 0], [0.18, 0.38, 0], [0.2, 0.3, 0]], 0.03, 48, 6), red);
    part(c, slab([[-0.035, 0], [0.035, 0], [0.02, -0.08], [-0.02, -0.1]], 0.05, 0.006), mat('steel', 0xa0a4a8), [0, -0.4, 0]);
    part(c, slab([[0, 0], [0.04, 0.02], [0.01, -0.06], [-0.03, -0.07]], 0.05, 0.006), mat('steel', 0xa0a4a8), [0.2, 0.3, 0], [0, 0, -0.4]);
    part(c, box(0.006, 0.05, 0.052, 0.001), mat('dark', 0x111111), [0.205, 0.27, 0], [0, 0, -0.4]);
    for (let i = 0; i < 5; i++) part(c, box(0.064, 0.04, 0.064, 0.01), mat('paint', 0x8a1e16), [0, -0.1 + i * 0.03, 0]);
    for (let i = 0; i < 4; i++) part(g, ball(0.018 - i * 0.003, 10, 8), mat('enamel', 0x7a0a0a), [0.2 + i * 0.02, -0.06 - i * 0.07, 0.04], [0, 0, 0], [1, 1.4, 1]);
  }, 20, -8),
  ACH_KILL_50: A((g) => {
    const b = group(g, [0, 0, 0], [0, 0.2, 0.62]);
    part(b, lathe([[0.025, -0.45], [0.03, -0.42], [0.032, -0.1], [0.05, 0.15], [0.065, 0.42], [0.055, 0.46], [0, 0.47]], 24), mat('wood', 0xc89a62));
    for (let i = 0; i < 5; i++) part(b, box(0.068, 0.03, 0.068, 0.01), mat('cloth', 0x2a2a2a), [0, -0.4 + i * 0.03, 0], [0, i * 0.3, 0]);
    part(b, tor(0.035, 0.006, 12, 5), mat('cloth', 0x2a2a2a), [0, -0.46, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 0.12 + (i / 16) * 0.32; const r = 0.05 + (y - 0.12) * 0.05; part(b, cyl(0.006, 0.006, 0.12, 6), mat('chrome', 0xc8ccd0), [Math.sin(a) * (r + 0.05), y, Math.cos(a) * (r + 0.05)], [Math.cos(a) * PI / 2, 0, -Math.sin(a) * PI / 2]); }
    for (let i = 0; i < 5; i++) part(b, box(0.05, 0.04, 0.003, 0.001), mat('enamel', 0x7a0a0a), [Math.sin(i * 2) * 0.06, 0.2 + i * 0.05, Math.cos(i * 2) * 0.06], [0, i * 2, 0]);
  }, 20, -8),
  ACH_EXECUTE: A((g) => {
    const wd = mat('wood', 0x7a4a24);
    for (const x of [-0.2, 0.2]) { part(g, box(0.06, 0.9, 0.08, 0.01), wd, [x, 0.05, 0]); part(g, box(0.014, 0.7, 0.02, 0.004), mat('dark', 0x1a1a1a), [x * 0.82, 0.1, 0]); }
    part(g, box(0.52, 0.07, 0.1, 0.015), wd, [0, 0.52, 0]); part(g, box(0.56, 0.08, 0.36, 0.02), wd, [0, -0.42, 0.06]);
    part(g, box(0.36, 0.08, 0.1, 0.01), wd, [0, -0.28, 0]); part(g, new THREE.CylinderGeometry(0.06, 0.06, 0.12, 24, 1, false, 0, PI), mat('dark', 0x120a08), [0, -0.24, 0], [PI / 2, 0, 0]);
    part(g, slab([[-0.17, 0], [0.17, 0.12], [0.17, 0.26], [-0.17, 0.26]], 0.02, 0.004), mat('chrome'), [0, 0.12, 0]);
    part(g, box(0.36, 0.06, 0.05, 0.01), mat('dark', 0x2a2a2a), [0, 0.41, 0]);
    part(g, pipe([[0.0, 0.44, 0.03], [0.0, 0.56, 0.05], [0.05, 0.6, 0.05], [0.26, 0.58, 0.05], [0.28, 0.2, 0.06], [0.3, -0.2, 0.08]], 0.008, 40, 5), mat('cloth', 0xc8b080));
    part(g, box(0.07, 0.03, 0.03, 0.006), mat('brass'), [0.25, 0.1, 0.06]);
  }, 22, -4),
  ACH_BUTCHER: A((g) => {
    part(g, cyl(0.32, 0.34, 0.18, 36), mat('wood', 0xb88a52), [0, -0.2, 0]);
    for (let k = 1; k < 5; k++) part(g, tor(k * 0.065, 0.004, 40, 4), mat('wood', 0x8a5a2a), [0, -0.108, 0], [PI / 2, 0, 0]);
    part(g, cyl(0.335, 0.335, 0.02, 36), mat('dark', 0x3a3e42), [0, -0.16, 0]);
    const c = group(g, [0.02, 0.05, 0], [0, 0.4, 0.12]);
    part(c, slab([[-0.2, -0.16], [0.14, -0.16], [0.16, 0.12], [-0.2, 0.12]], 0.02, 0.004, [circle(0.025, 14, -0.14, 0.06).reverse()]), mat('chrome'));
    part(c, box(0.36, 0.03, 0.024, 0.004), mat('steel', 0xd8dcdc), [-0.02, -0.15, 0]);
    grip(c, [0.24, 0.07, 0], [0, 0, PI / 2], 0.18, 0.03, mat('wood', 0x3a2214), 3, mat('brass'));
    for (let i = 0; i < 3; i++) part(c, ball(0.01, 8, 6), mat('brass'), [0.2 + i * 0.05, 0.07, 0.03]);
    for (let i = 0; i < 4; i++) part(g, ball(0.03 - i * 0.005, 10, 8), mat('enamel', 0x7a0a0a), [-0.15 + i * 0.09, -0.11, 0.12 + Math.sin(i) * 0.08], [0, 0, 0], [1.4, 0.3, 1.2]);
  }, 22, 18),
  ACH_BREED: A((g) => {
    const n = group(g, [0, 0, 0]);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2 + k * 0.4; const r = 0.26 + k * 0.018; part(n, cyl(0.012, 0.012, 0.3, 5), mat('wood', [0xb89058, 0xd8b070, 0x9a7040][(i + k) % 3]), [Math.sin(a) * r, -0.08 + k * 0.03, Math.cos(a) * r], [k * 0.3 + 0.4, a + PI / 2, 0.3]); }
    part(n, cyl(0.24, 0.12, 0.1, 24), mat('wood', 0x8a6030), [0, -0.12, 0]);
    const eggs: [number, number, number, number][] = [[-0.08, -0.02, 0.04, 0xf4ecd8], [0.08, -0.02, -0.02, 0x9ad8e8], [0.0, -0.01, -0.12, 0xf4ecd8], [0.02, 0.02, 0.1, 0xe8c8a0]];
    for (const [x, y, z, c] of eggs) part(n, lathe([[0, 0], [0.06, 0.03], [0.07, 0.08], [0.05, 0.14], [0, 0.17]], 20), mat('enamel', c), [x, y, z], [0.2 * x * 5, 0, -0.2 * z * 5]);
    for (const [x, y, z] of eggs.slice(0, 2)) for (let i = 0; i < 6; i++) part(n, ball(0.008, 6, 4), mat('wood', 0x6a4a2a), [x + Math.sin(i * 2) * 0.05, y + 0.07 + (i % 3) * 0.03, z + 0.05]);
  }, 18, 24),
  ACH_TAME_5: A((g) => {
    const br = gold();
    part(g, cyl(0.28, 0.3, 0.06, 36), mat('wood', 0x6a3a1e), [0, -0.35, 0]);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; part(g, pipe([[Math.sin(a) * 0.26, -0.32, Math.cos(a) * 0.26], [Math.sin(a) * 0.26, 0.1, Math.cos(a) * 0.26], [Math.sin(a) * 0.18, 0.32, Math.cos(a) * 0.18], [0, 0.4, 0]], 0.006, 16, 4), br); }
    for (const y of [-0.15, 0.05]) part(g, tor(0.262, 0.01, 40, 5), br, [0, y, 0], [PI / 2, 0, 0]);
    part(g, tor(0.06, 0.014, 20, 6), br, [0, 0.46, 0]);
    part(g, cyl(0.006, 0.006, 0.4, 6), mat('wood', 0x8a5a2a), [0, -0.08, 0], [0, 0, PI / 2]);
    const b = group(g, [0.0, -0.02, 0.02], [0, 0.3, 0]);
    part(b, ball(0.07, 16, 12), mat('enamel', 0xf0c030), [0, 0, 0], [0, 0, 0], [1.3, 1, 1]); part(b, ball(0.045, 14, 10), mat('enamel', 0xf0c030), [0.07, 0.06, 0]);
    part(b, lathe([[0.016, 0], [0, 0.04]], 8), mat('enamel', 0xff7a20), [0.11, 0.06, 0], [0, 0, -PI / 2]); part(b, slab([[0, 0], [-0.1, 0.03], [-0.09, -0.02]], 0.02, 0.004), mat('enamel', 0xd8a020), [-0.08, 0.0, 0]);
    for (let i = 0; i < 3; i++) part(g, slab([[0, 0], [0.04, 0.06], [-0.04, 0.06]], 0.006, 0.002), mat('glow', 0xffe080), [0.32 + i * 0.03, 0.2 + i * 0.1, 0], [0, 0, 0.4 * i - 0.3]);
  }, 16, 4),
  ACH_THRALL: A((g) => {
    const p = group(g, [0, 0, 0], [0, 0.3, -0.75]);
    grip(p, [0, -0.3, 0], [0, 0, 0], 0.26, 0.045, mat('rubber', 0x1a1a1a), 6, mat('rubber', 0x333333));
    part(p, box(0.1, 0.12, 0.08, 0.02), mat('paint', 0xe8b52a), [0, -0.12, 0]); part(p, box(0.02, 0.04, 0.03, 0.006), mat('enamel', 0xc8301e), [0.055, -0.13, 0]);
    part(p, cyl(0.024, 0.024, 0.46, 14), mat('paint', 0xe8b52a), [0, 0.17, 0]); for (let i = 0; i < 4; i++) part(p, box(0.052, 0.03, 0.052, 0.006), mat('dark', 0x111111), [0, 0.0 + i * 0.12, 0]);
    for (const x of [-0.025, 0.025]) part(p, cyl(0.007, 0.007, 0.1, 8), mat('copper'), [x, 0.44, 0]);
    arc(p, [-0.025, 0.49, 0], [0.025, 0.49, 0], 4, 0.008, 0xd8f4ff, 4);
    for (let k = 0; k < 5; k++) { const a = -1.2 + k * 0.6; arc(p, [0, 0.5, 0], [Math.sin(a) * 0.22, 0.5 + Math.cos(a) * 0.22, 0.03], 10 + k, 0.007, k % 2 ? 0xffffff : 0x9ae0ff, 6); }
    part(p, ball(0.045, 12, 8), mat('glow', 0xe8f8ff), [0, 0.5, 0]);
  }, 18, -6),
  ACH_RULE: A((g) => {
    const s = group(g, [0, 0, 0], [0.2, 0.3, 0.15]);
    part(s, new THREE.PlaneGeometry(0.4, 0.5, 1, 20), new THREE.MeshStandardMaterial({ map: sheet(77, '#3a2a18', '#f0e2b8'), roughness: 0.9, side: THREE.DoubleSide }));
    for (const y of [-0.25, 0.25]) { part(s, cyl(0.045, 0.045, 0.44, 24), mat('paper', 0xe8d8a8), [0, y, 0.035], [0, 0, PI / 2]); for (const x of [-0.24, 0.24]) part(s, lathe([[0.02, 0], [0.03, 0.02], [0.0, 0.05]], 14), mat('wood', 0x5a3018), [x, y, 0.035], [0, 0, x > 0 ? -PI / 2 : PI / 2]); }
    part(s, pipe([[-0.05, -0.12, 0.02], [0.02, -0.2, 0.04], [0.0, -0.3, 0.06]], 0.012, 12, 5), mat('cloth', 0xc8301e)); part(s, pipe([[0.05, -0.12, 0.02], [0.06, -0.24, 0.04], [0.1, -0.32, 0.06]], 0.012, 12, 5), mat('cloth', 0xc8301e));
    part(s, slab(circle(0.07, 14).map(([x, y], i) => [x * (1 + (i % 2) * 0.12), y * (1 + (i % 2) * 0.12)] as [number, number]), 0.025, 0.012), mat('enamel', 0xa01810), [0, -0.1, 0.02]);
    part(s, slab(circle(0.04, 18), 0.01, 0.004), mat('enamel', 0x7a0a08), [0, -0.1, 0.04]);
  }, 6, -6),
  ACH_RULES_10: A((g) => {
    const b = group(g, [0, 0, 0], [-0.35, -0.6, 0.1]);
    part(b, box(0.46, 0.6, 0.2, 0.02), mat('cloth', 0x5a1a14));
    part(b, box(0.43, 0.56, 0.17, 0.004), mat('paper', 0xf0e2c0), [0.03, 0, 0]);
    for (let i = 0; i < 6; i++) part(b, box(0.005, 0.56, 0.004, 0.001), mat('paper', 0xb8a880), [0.245, 0, -0.06 + i * 0.024]);
    for (let i = 0; i < 6; i++) part(b, box(0.43, 0.005, 0.004, 0.001), mat('paper', 0xb8a880), [0.03, 0.283, -0.06 + i * 0.024], [PI / 2, 0, 0]);
    for (const [x, y] of [[-0.23, 0.3], [0.23, 0.3], [-0.23, -0.3], [0.23, -0.3]] as [number, number][]) part(b, slab([[0, 0], [-0.09 * Math.sign(x), 0], [0, -0.09 * Math.sign(y)]], 0.21, 0.004), gold(), [x, y, 0]);
    part(b, box(0.05, 0.12, 0.22, 0.012), gold(), [0.235, 0.0, 0]);
    part(b, slab(circle(0.11, 6, 0, 0, PI / 6), 0.01, 0.004), gold(), [-0.02, 0.04, 0.102]); part(b, slab(circle(0.07, 6, 0, 0, PI / 6), 0.012, 0.004), mat('enamel', 0x2a0a08), [-0.02, 0.04, 0.104]);
    for (let i = 0; i < 2; i++) part(b, box(0.025, 0.2, 0.004, 0.001), mat('cloth', [0xe8b52a, 0x2a6ab8][i]), [-0.1 + i * 0.05, -0.37, 0.07], [0, 0, 0.1 - i * 0.2]);
  }, 24, 20),
  ACH_FEED: A((g) => {
    const t = group(g, [0, 0.06, 0], [0, -0.3, 0]);
    part(t, box(0.52, 0.42, 0.4, 0.04), mat('bakelite', 0x5a4a38));
    part(t, box(0.42, 0.32, 0.02, 0.04), mat('dark', 0x111111), [-0.03, 0.01, 0.2]);
    part(t, new THREE.PlaneGeometry(0.36, 0.27), tmat(screen('#0c2a14', '#7af09a', 'blob'), 0, 0, true), [-0.03, 0.01, 0.212]);
    for (let i = 0; i < 2; i++) part(t, cyl(0.02, 0.02, 0.03, 12), mat('chrome'), [0.22, 0.1 - i * 0.08, 0.2], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) part(t, cyl(0.006, 0.006, 0.3, 6), mat('chrome'), [s * 0.08, 0.33, -0.05], [0, 0, -s * 0.6]);
    jewel(t, [0.22, -0.14, 0.2], 0.014, 0xff3020);
    const v = group(g, [0.05, -0.32, 0.25], [0, 0.4, 0]);
    part(v, box(0.34, 0.06, 0.2, 0.012), mat('bakelite', 0x161616)); leaf(v, [0, 0.031, 0.0], [-PI / 2, 0, 0], 0.24, 0.12, 0xf0e6c8, 0.002);
    for (const x of [-0.07, 0.07]) part(v, cyl(0.03, 0.03, 0.062, 16), mat('dark', 0x333333), [x, 0, 0.03]);
  }, 22, 6),
  ACH_RECRUIT: A((g) => {
    const c = group(g, [0, -0.08, 0], [0, -0.25, 0.08]);
    part(c, box(0.34, 0.46, 0.012, 0.03), mat('enamel', 0xf0ead8));
    part(c, box(0.34, 0.1, 0.014, 0.02), mat('enamel', 0x2a8a3a), [0, 0.18, 0]);
    part(c, box(0.14, 0.16, 0.014, 0.008), mat('paint', 0x8a9aa8), [-0.07, 0.02, 0]); part(c, slab(circle(0.04, 20), 0.016, 0.004), mat('paint', 0x4a5a68), [-0.07, 0.05, 0]); part(c, slab([[-0.06, -0.06], [0.06, -0.06], [0.05, -0.01], [-0.05, -0.01]], 0.016, 0.004), mat('paint', 0x4a5a68), [-0.07, 0.0, 0]);
    for (let i = 0; i < 3; i++) part(c, box(0.1, 0.012, 0.016, 0.002), mat('dark', 0x4a4a4a), [0.08, 0.06 - i * 0.04, 0]);
    part(c, box(0.26, 0.04, 0.016, 0.004), mat('dark', 0x111111), [0, -0.16, 0]); for (let i = 0; i < 16; i++) part(c, box(0.006, 0.03, 0.018, 0.001), mat('enamel', 0xf0ead8), [-0.11 + i * 0.015, -0.16, 0], [0, 0, 0], [1 + (i % 3), 1, 1]);
    part(c, box(0.08, 0.04, 0.02, 0.008), mat('chrome'), [0, 0.25, 0]);
    part(g, pipe([[0, 0.22, 0], [-0.12, 0.38, -0.05], [-0.2, 0.55, -0.1]], 0.02, 16, 4), mat('cloth', 0x2a8a3a)); part(g, pipe([[0, 0.22, 0], [0.12, 0.38, -0.05], [0.2, 0.55, -0.1]], 0.02, 16, 4), mat('cloth', 0x2a8a3a));
  }, 16, -4),
  ACH_TRADE: A((g) => {
    const br = gold();
    part(g, cyl(0.16, 0.2, 0.06, 28), mat('wood', 0x5a3018), [0, -0.45, 0]); part(g, cyl(0.025, 0.035, 0.7, 14), br, [0, -0.08, 0]);
    part(g, ball(0.04, 14, 10), br, [0, 0.29, 0]);
    const beam = group(g, [0, 0.25, 0], [0, 0, 0.14]);
    part(beam, box(0.76, 0.03, 0.03, 0.01), br);
    for (const x of [-0.36, 0.36]) { for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2; part(beam, pipe([[x, 0, 0], [x + Math.sin(a) * 0.1, -0.24, Math.cos(a) * 0.1]], 0.003, 2, 3), mat('steel')); } }
    for (const [x, y] of [[-0.36, 0.0], [0.36, 0.0]] as [number, number][]) { const pan = group(g, [0, 0, 0]); pan.position.set(beam.position.x + Math.cos(0.14) * x, beam.position.y + Math.sin(0.14) * x - 0.24, 0); part(pan, lathe([[0, 0], [0.12, 0.0], [0.13, 0.04]], 28), br); void y; }
    const lp = [Math.cos(0.14) * -0.36, 0.25 + Math.sin(0.14) * -0.36 - 0.24];
    for (let i = 0; i < 4; i++) coin(g, [lp[0] + (i % 2) * 0.02, lp[1] + 0.02 + i * 0.016, 0.0], 0.06, [PI / 2, 0, 0]);
    const rp = [Math.cos(0.14) * 0.36, 0.25 + Math.sin(0.14) * 0.36 - 0.24];
    part(g, box(0.1, 0.08, 0.08, 0.015), mat('enamel', 0x2a6ab8), [rp[0], rp[1] + 0.05, 0], [0, 0.4, 0]);
  }, 10, -6),
};

export const INHAB: Record<string, AchModel> = {
  ...I,
  ACH_BRAIN: { build: brainJar, view: { yaw: 24, pitch: -2, fov: 30 } },
};
