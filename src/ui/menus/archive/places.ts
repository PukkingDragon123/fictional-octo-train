// THE BRANCHES' PLACES (round 43): where the scenes of each branch play. Every place has a broken wall behind the
// subject, rooms beyond it, a passage running off on the right, and things in the near dark. `c.v` picks a variant, so
// neighbouring nodes are never the same room.
import type { Cell } from '../../../game/archive';
import type { Scene } from './scenes';
import { WALL, type Bands, type Place } from './place';
import { PLACES2 } from './places2';

const W = WALL;
export const PLACES: Record<string, Place> = {
  // ---------------------------------------------------------------- the yard: a loading hall where they fight
  yard: {
    air: { up: 0xb0a094, down: 0x6a5648, amb: 0.95, fill: 0.8, haze: 0x4a3226, hazeK: 0.05 }, key: { at: [-2.2, 3.5, 3.1], to: [0.0, 0.8, -0.3], color: 0xffe2bc, k: 27 }, grade: { hazeColor: 0xa86a48 },
    make(c) {
      const { m, b } = c, v = c.v % 3, H = 4.6, br: Bands = [[0, 'paint', 0x4a5a54], [1.15, 'brick', 0xe0d8d4]];
      c.slab(['floor', 0xd8b8a0], null, H, -11); c.puddle(1.2, 1.9, 2.2, 1.1); c.puddle(-2.6, 0.9, 1.5, 0.7);
      const holes: [number, number, number, number][] = v === 0 ? [[-4.6, -2.05, 0, 2.7], [-1.35, 1.05, 2.05, 3.5]] : v === 1 ? [[-5.2, -2.4, 0.9, 3.0], [-1.6, 0.9, 2.2, 3.5]] : [[-3.9, -2.2, 0, 2.5], [-1.5, -0.3, 2.0, 3.4], [0.0, 1.2, 2.0, 3.4]];
      c.back(br, H, holes, { trim: ['metal', 0x8a6a54], core: ['brick', 0xb8a090] });
      // the bay beyond: a raised dock, shutters, a lit street of fog behind the glass
      c.far(-7.6, [[0, 'concrete', 0xa89888], [2.2, 'corrugated', 0xb09a88]], H, [[-6.0, -1.6, 0.9, 3.6]]); c.pane(-6.0, -1.6, 0.9, 3.6, -7.7, 0xffb066, 3.4, { cols: 5, rows: 3, r: 9, throw: 4.6 }); c.pane(-1.0, 1.0, 1.9, 3.5, -7.5, 0xffb066, 1.6, { cols: 3, rows: 2, r: 6 });
      m.box(-7.5, 1.4, 0, 0.7, -7.6, -5.6, 'concrete', 0xc0b0a0); m.box(-7.5, 1.4, 0.62, 0.72, -5.62, -5.56, 'hazard', 0xffffff); for (const x of [-5.4, -3.2, -1.2]) { m.box(x - 0.16, x + 0.16, 0, H, -4.7, -4.4, 'metal', 0x8a5a44); m.box(x - 0.24, x + 0.24, 0, 0.5, -4.78, -4.32, 'hazard', 0xffffff); }
      m.truss('x', -8, 1.4, -4.5, 4.0, 0.5, 0x8a5a44); c.crates(-3.6, -3.4, 3); c.drums(-1.3, -3.2, 3); c.rack(-0.5, -7.4, 1.6, 2.3);
      // the passage: brick arches, a chain of caged lamps
      c.hall([[0, 'paint', 0x4a5a54], [1.15, 'brick', 0xc8b0a4]], 2.9, ['floor', 0xb09888], ['brick', 0xa89890], { rib: ['brick', 0xd8bcae], every: 2.4, ribW: 0.24 }); for (const [z, k] of [[-3.3, 6], [-8.1, 6], [-12.9, 6]]) c.bulb(2.7, 2.35, z, k, 0xffa850, { cage: true, cord: 0.5, tag: 'hall', r: 4.6 }); c.door(2.9, 'steeldoor', 0xb09080); c.drums(3.35, -5.6, 1); c.passer(-10.4);
      // chain link and steel over the subject, pipes, the lamps
      m.truss('x', -8, 6.5, -0.6, 3.75, 0.45, 0x8a5a44); m.truss('x', -8, 6.5, 3.4, 3.95, 0.45, 0x5a4438); c.pipeRun(-1.62, 3.72, 0xb8563a);
      c.bulb(-1.7, 2.75, -0.5, 3.4, 0xffd8a0, { shade: 0x5a6a52, cord: 1, r: 6.5, tag: 'tube', size: 1.3 }); c.bulb(0.75, 2.95, 0.6, 3.0, 0xffd8a0, { shade: 0x5a6a52, cord: 0.9, r: 5.5, tag: 'tube', size: 1.3 });
      // near things, out of the light
      m.box(-5.0, -4.55, 0, 4.6, 1.7, 2.15, 'metal', 0x6a4a3a); m.box(-5.1, -4.45, 0, 0.9, 1.6, 2.25, 'hazard', 0xd8d0c0); c.loops(3, 3.25, 0.8, 2.4); c.litter(-4, 3, -1.5, 2.6, 34); c.crates(-3.7, -1.15, 2, 0.6);
      void b;
    },
  },
};
Object.assign(PLACES, PLACES2);
export function placeFor(c: Cell, s: Scene): Place { return PLACES[s.place ?? ''] ?? PLACES[c.wing] ?? PLACES.yard; }
