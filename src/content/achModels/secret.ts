// Achievement models, the hidden ones (the way out of the backrooms, the band off, the facility nobody mapped).
import * as THREE from 'three';
import { type AchModel, type V3, mat, part, group, box, cyl, tor, ball, lathe, slab, circle, pipe, rivets, screw, spark, screenTex } from './kit';
import { PI, A, gold, flame, smoke, grip, jewel } from './parts';

export const SECRET: Record<string, AchModel> = {
  ACH_FACILITY: A((g) => {
    const c = group(g, [0, 0, 0], [0.1, -0.35, 0.2]);
    part(c, box(0.6, 0.38, 0.016, 0.03), mat('enamel', 0x1a1a1e));
    part(c, box(0.6, 0.1, 0.018, 0.02), gold(), [0, 0.14, 0]);
    part(c, box(0.12, 0.1, 0.02, 0.008), gold(), [-0.19, -0.01, 0]); for (let i = 0; i < 3; i++) part(c, box(0.12, 0.004, 0.022, 0.001), mat('brass', 0x8a6a20), [-0.19, -0.03 + i * 0.02, 0]);
    part(c, box(0.6, 0.05, 0.018, 0.004), mat('dark', 0x0a0a0a), [0, -0.12, 0]);
    for (let i = 0; i < 3; i++) part(c, box(0.18 - i * 0.04, 0.014, 0.02, 0.002), mat('enamel', 0x8a8a90), [0.1, 0.02 - i * 0.03, 0]);
    part(c, slab(circle(0.04, 3, 0, 0, PI / 2), 0.022, 0.004), mat('enamel', 0xc8301e), [0.22, 0.02, 0]);
    part(c, slab(circle(0.025, 20, 0, 0.17), 0.02, 0.004, [circle(0.012, 12, 0, 0.17).reverse()]), mat('chrome'), [0, 0, 0]);
    part(g, pipe([[0.0, 0.2, 0], [0.0, 0.34, -0.04], [0.12, 0.46, -0.1]], 0.008, 12, 4), mat('chrome'));
    for (let i = 0; i < 3; i++) part(g, tor(0.06 + i * 0.05, 0.01, 24, 4, 1.2), mat('glow', 0xfff0a0), [0.36, 0.0, 0.05], [0, 0, -0.6]);
  }, 12, -6),
  ACH_ESCAPE: A((g) => {
    const r = group(g, [0, 0.06, 0], [0, 0, -0.55]);
    part(r, lathe([[0.0, -0.3], [0.12, -0.28], [0.16, -0.1], [0.16, 0.1], [0.12, 0.26], [0.05, 0.38], [0, 0.42]], 36), mat('enamel', 0xf0ece0));
    part(r, lathe([[0.12, 0.26], [0.05, 0.38], [0, 0.42]], 36), mat('enamel', 0xc8301e));
    part(r, tor(0.162, 0.01, 36, 5), mat('enamel', 0xc8301e), [0, -0.1, 0], [PI / 2, 0, 0]);
    part(r, cyl(0.06, 0.06, 0.02, 24), mat('chrome'), [0, 0.1, 0.15], [PI / 2, 0, 0]); part(r, cyl(0.045, 0.045, 0.024, 24), mat('glow', 0x8ad8ff), [0, 0.1, 0.152], [PI / 2, 0, 0]);
    rivets(r, Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return [Math.sin(a) * 0.075, 0.1 + Math.cos(a) * 0.075, 0.155] as V3; }), 0.007);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; const f = group(r, [Math.sin(a) * 0.14, -0.22, Math.cos(a) * 0.14], [0, a, 0]); part(f, slab([[0, 0.12], [0.14, -0.06], [0.14, -0.14], [0, -0.06]], 0.025, 0.006), mat('enamel', 0xc8301e), [0, 0, 0], [0, PI / 2, 0]); }
    part(r, cyl(0.1, 0.08, 0.06, 24), mat('dark', 0x3a3e42), [0, -0.32, 0]);
    flame(r, [0, -0.34, 0], 2.0, [0xff5a18, 0xffa030, 0xfff2c0]); r.children[r.children.length - 1].rotation.x = PI;
    smoke(g, [0.3, -0.48, 0.0], 6, 0.06, 0xe8e4dc);
    for (let i = 0; i < 6; i++) { const a = i * 1.1; part(g, slab(circle(0.016, 4), 0.004, 0.001), mat('glow', 0xffffff), [Math.cos(a) * 0.45, Math.sin(a) * 0.42, -0.1]); }
  }, 12, -4),
  ACH_FREE_AGENT: A((g) => {
    const bc = group(g, [0, 0.02, 0], [0, 0.2, -0.3]);
    for (const s of [-1, 1]) {
      const arm = group(bc, [0, 0, 0], [0, 0, s * 0.1]);
      grip(arm, [s * 0.06, -0.3, 0], [0, 0, s * 0.12], 0.3, 0.03, mat('rubber', 0xc8301e), 2, mat('rubber', 0x8a1a14));
      part(arm, cyl(0.02, 0.02, 0.2, 10), mat('steel', 0x8a9298), [s * 0.03, -0.06, 0], [0, 0, s * 0.12]);
      part(arm, slab([[0, 0], [s * 0.04, 0.0], [s * 0.035, 0.2], [s * 0.0, 0.28], [-s * 0.01, 0.12]], 0.04, 0.006), mat('dark', 0x3a3e42), [0, 0.04, 0]);
    }
    part(bc, cyl(0.026, 0.026, 0.06, 14), mat('chrome'), [0, 0.06, 0], [PI / 2, 0, 0]);
    const b = group(g, [0.06, 0.42, 0.05], [0.5, 0.0, 0.0]);
    part(b, new THREE.TorusGeometry(0.24, 0.05, 12, 48, PI * 1.7), mat('rubber', 0x26282a), [0, 0, 0], [PI / 2, 0, PI * 0.65]);
    part(b, box(0.15, 0.08, 0.2, 0.02), mat('dark', 0x40464a), [0.0, 0, 0.24]);
    part(b, new THREE.PlaneGeometry(0.11, 0.15), new THREE.MeshBasicMaterial({ map: screenTex('flat', '#ff4a30'), toneMapped: false }), [0, 0.042, 0.24], [-PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) spark(g, [-0.02, 0.3, 0.1], [Math.sin(i * 0.8), Math.cos(i * 0.8), 0.3], 0.07 + (i % 3) * 0.03, i % 2 ? 0xffe070 : 0xffffff);
  }, 16, -4),
  ACH_EMPLOYEE: A((g) => {
    const br = gold();
    part(g, lathe([[0, -0.46], [0.17, -0.46], [0.18, -0.42], [0.12, -0.38], [0.06, -0.34], [0.045, -0.24], [0.06, -0.2], [0.04, -0.16], [0.08, -0.12], [0.2, -0.04], [0.26, 0.1], [0.28, 0.26], [0.29, 0.3], [0.27, 0.3]], 48), br);
    part(g, cyl(0.26, 0.26, 0.02, 40), mat('brass', 0xb88a30), [0, 0.28, 0]);
    for (const s of [-1, 1]) part(g, pipe([[s * 0.24, 0.2, 0], [s * 0.42, 0.22, 0], [s * 0.44, 0.04, 0], [s * 0.2, -0.04, 0]], 0.026, 30, 8), br);
    part(g, slab(circle(0.08, 6, 0, 0, PI / 6), 0.012, 0.004), mat('enamel', 0x14804a), [0, 0.06, 0.25], [-0.15, 0, 0]);
    part(g, slab([[0, 0.06], [0.018, 0.018], [0.06, 0.018], [0.026, -0.008], [0.038, -0.05], [0, -0.024], [-0.038, -0.05], [-0.026, -0.008], [-0.06, 0.018], [-0.018, 0.018]], 0.016, 0.003), mat('brass', 0xfff0a0), [0, 0.06, 0.258], [-0.15, 0, 0]);
    part(g, ball(0.24, 20, 8), mat('glow', 0xffffff), [-0.12, 0.1, 0.18], [0.2, 0.6, 0.2], [0.1, 0.5, 0.03]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; part(g, box(0.014, 0.08, 0.006, 0.001), mat('glow', 0xfff4c0), [Math.cos(a) * 0.52, 0.05 + Math.sin(a) * 0.5, -0.05], [0, 0, a - PI / 2]); }
  }, 10, 4),
};
