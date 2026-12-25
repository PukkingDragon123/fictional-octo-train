// A base on the survey map (round 40): a pitched yellow tent, its flap open on a lamp burning inside, a green pennant.
import * as THREE from 'three';
import { ICON_EXTRA } from '../machine/decor';
import { Mold, M, STEEL, PAINT, PAPER, GLASS } from '../touch/stage3d';
import { fcyl, fbox, gem } from '../touch/facet';

ICON_EXTRA.set('camp', {
  build(m: Mold, g: THREE.Group, u: number) {
    m.add(fbox(19 * u, 1.4 * u, 14 * u, 0.2), M(0, -7.4 * u, 0), 0x4c6a34, PAINT);
    // the two sides of the canvas, a seam and a dark hem on each
    for (const s of [-1, 1]) {
      m.add(fbox(1 * u, 15.4 * u, 12 * u, 0.1), M(s * 4.4 * u, -0.6 * u, 0, 0, 0, s * 0.6), (_x, y, z) => (y < -5.8 * u ? 0x8a6410 : Math.abs(z) < 0.7 * u ? 0xb8860f : 0xf4c22a), PAPER);
      // the flap tied back
      m.add(fbox(0.7 * u, 8.6 * u, 2.6 * u, 0.1), M(s * 4.6 * u, -3 * u, 6.8 * u, 0, s * 0.7, s * 0.55), 0xffd95a, PAPER);
    }
    // the dark inside and its lamp
    m.add(fcyl(0.4 * u, 11.4 * u, 3, 7.6 * u, 0), M(0, -1.6 * u, 2 * u, 0, Math.PI / 6, 0), 0x3a2608, PAPER);
    m.add(gem(2.5 * u, 1, 0.1, 3), M(0, -4.2 * u, 6.6 * u), 0xfff2b8, GLASS, 1);
    m.add(fcyl(0.45 * u, 9 * u, 6, 0.45 * u, 0.1), M(0, 8.6 * u, 0), 0xb8c0bc, STEEL);
    m.add(fbox(6 * u, 3.4 * u, 0.6 * u, 0.1), M(3.2 * u, 11 * u, 0), 0x6fb24a, PAPER);
    g.rotation.x = 0.28; g.rotation.y = -0.45; g.position.y -= 1.5 * u;
  },
  glow: [1, 0.85, 0.5],
});
