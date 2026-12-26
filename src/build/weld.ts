// Welding and nailing: what a unit can join a piece with, and the sparks and splinters that fly while it does. The work
// itself is a building site's (src/build/joint.ts) and an upgrade's (src/build/camp.ts).
import { G } from '../game/G';
import type { Item } from '../items/item';
import { PK } from '../gore/particles';
import type { Piece } from './pieces';
import type { Player } from '../entities/player';

export type Welder = { kind: 'torch' | 'hammer'; it: Item };

/** what this survivor can join a piece with (nail pieces want a hammer) */
export function welderFor(p: Player, pc: Piece | undefined): Welder | null {
  if (pc?.join === 'nail') { const h = p.findTool('#hammer'); return h ? { kind: 'hammer', it: h } : null; }
  const t = p.findItem((it) => it.key === 'welding_torch' && (it.uses ?? 1) > 0.002);
  return t ? { kind: 'torch', it: t } : null;
}

// ---------------------------------------------------------------- spark bursts (reuse the gore system's glowing particle pool)
const SPARK_COLS = [0xfff6c8, 0xffd060, 0xffb030, 0xffffff, 0xff8a20];
export function sparks(x: number, y: number, z: number, n: number, speed = 3, cols = SPARK_COLS) {
  const pool = G.gore?.glow;
  if (!pool) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random());
    pool.add(PK.Spark, x, y, z, Math.cos(a) * s, 0.5 + Math.random() * speed * 0.9, Math.sin(a) * s, 0.012 + Math.random() * 0.014, 0.35 + Math.random() * 0.5, cols[(Math.random() * cols.length) | 0], 0.05);
  }
}
/** wood dust and splinters when hammering a nail piece */
export function splinters(x: number, y: number, z: number, n: number) {
  const pool = G.gore?.parts;
  if (!pool) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 1.6;
    pool.add(i % 3 ? PK.Dust : PK.Sliver, x, y, z, Math.cos(a) * s, 1 + Math.random() * 1.5, Math.sin(a) * s, 0.01 + Math.random() * 0.02, 0.6 + Math.random(), i % 2 ? 0xc8a070 : 0x8a6a48);
  }
}
