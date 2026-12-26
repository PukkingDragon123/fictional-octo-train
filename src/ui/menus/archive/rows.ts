// THE TREE'S DRAWING (round 49): each branch laid out as rows that run from left to right, and the pipes between them, all
// straight runs and right angles. Where two ways share a run it is one pipe; where they part or turn stands a joint. Combat
// is drawn by hand; the others still lie as game/archive/tree.ts has them, turned on their side.
//   const p = planOf('combat', ry, step)     units of a pixel, x right, y up, from the branch's root in the middle row
import { AT, START, UP, type Branch } from '../../../game/archive/tree';

/** the size of a socket's model on the screen, the step from one to the next */
export const S = 0.84, STEP = 129, HEAD = 0.36, WIDEST = 196, REACH = 51.6 * S, ROOT_R = 41, JOINT = 11 * S;
export interface Run { x: number; y: number; /** the way the light goes */ dx: number; dy: number; len: number; a: boolean; b: boolean }
export interface Edge { a: string; b: string; path: { i: number; at: number }[]; len: number }
export interface Plan { at: Map<string, [number, number]>; /** its name, over the pipe that comes into its first node: where that node stands */ names: { s: string; x: number; y: number; from: number }[]; root: boolean; runs: Run[]; joints: { x: number; y: number; run: number }[]; edges: Edge[]; w: number; rows: number }
interface Hand { [id: string]: [number, number] }
const HAND: Partial<Record<Branch, { rows: string[]; at: Hand }>> = {
  combat: { rows: ['Thrown', 'Blunt', 'Fists', 'Blades', 'Leash'], at: { thrower: [2, 0], armoury: [3, 0], blunt: [1, 1], blunt_master: [2, 1], brawler: [1, 2], second_wind: [2, 2], counter: [3, 2], blade: [1, 3], blade_master: [2, 3], cortex_valve: [2, 4], twin_valve: [3, 4], labour: [4, 4], titan_lobe: [5, 4] } },
};
/** the step at which a branch fills a width; a long one keeps the least, and is pulled along */
export function stepFor(b: Branch, w: number) { let c = 0; for (const [id, s] of AT) if (s.b === b && id !== START) c = Math.max(c, HAND[b]?.at[id][0] ?? s.y + (b === 'unit' ? 0 : 1)); return Math.max(STEP, Math.min(WIDEST, w / (c + HEAD))); }
export function planOf(b: Branch, ry: number, step = STEP): Plan {
  const hand = HAND[b], C = new Map<string, [number, number]>(); for (const [id, s] of AT) if (s.b === b && id !== START) C.set(id, hand ? hand.at[id] : [s.y + (b === 'unit' ? 0 : 1), s.x]); const mid = 2, X = (c: number) => (c + HEAD) * step, Y = (r: number) => (mid - r) * ry, at = new Map<string, [number, number]>(); for (const [id, [c, r]] of C) at.set(id, [X(c), Y(r)]); if (b === 'unit') at.set(START, [0, 0]);
  // each way as a line of corners; the first and the last are the nodes' own middles
  type P = [number, number]; const lines: { a: string; b: string; p: P[] }[] = []; for (const [id, [c, r]] of C) for (const u of UP.get(id) ?? []) { const [x, y] = at.get(id)!, from = C.get(u); if (!from) { lines.push({ a: u, b: id, p: r === mid ? [[0, 0], [x, y]] : [[0, 0], [0, y], [x, y]] }); continue; } const [ux, uy] = at.get(u)!; if (from[1] === r) { lines.push({ a: u, b: id, p: [[ux, uy], [x, y]] }); continue; } const own = (UP.get(id) ?? []).some((q) => C.get(q)?.[1] === r); lines.push({ a: u, b: id, p: own ? [[ux, uy], [x, uy], [x, y]] : [[ux, uy], [x - step / 2, uy], [x - step / 2, y], [x, y]] }); void c; }
  const K = (x: number, y: number) => Math.round(x) + ',' + Math.round(y), bends = new Map<string, P>(); for (const l of lines) l.p.slice(1, -1).forEach((q) => bends.set(K(...q), q)); const nodes = new Set([...at.values()].map((q) => K(...q))); nodes.add('0,0'); const runs: Run[] = [], had = new Map<string, number>(), joints = new Map<string, { x: number; y: number; run: number }>(), edges: Edge[] = [];
  for (const l of lines) {
    const e: Edge = { a: l.a, b: l.b, path: [], len: 0 }; for (let i = 1; i < l.p.length; i++) { const [p, q] = [l.p[i - 1], l.p[i]], L = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]), dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]), cut = [...bends.values()].map(([x, y]) => (x - p[0]) * dx + (y - p[1]) * dy).filter((s, j) => { const [x, y] = [...bends.values()][j]; return s > 1 && s < L - 1 && Math.abs((x - p[0]) * dy) + Math.abs((y - p[1]) * dx) < 1; }).sort((m, n) => m - n); let s0 = 0;
      for (const s of [...cut, L]) { const A: P = [p[0] + dx * s0, p[1] + dy * s0], B: P = [p[0] + dx * s, p[1] + dy * s], k = K(...A) + '>' + K(...B); let j = had.get(k); if (j === undefined) { const end = (P0: P) => { const k0 = K(...P0); return nodes.has(k0) ? (k0 === '0,0' && b !== 'unit' ? ROOT_R : REACH) : JOINT; }, a = end(A), z = end(B); j = runs.length; runs.push({ x: A[0] + dx * a, y: A[1] + dy * a, dx, dy, len: s - s0 - a - z, a: nodes.has(K(...A)), b: nodes.has(K(...B)) }); had.set(k, j); } e.path.push({ i: j, at: e.len }); e.len += runs[j].len; if (!nodes.has(K(...B))) { const kb = K(...B); if (!joints.has(kb)) joints.set(kb, { x: B[0], y: B[1], run: j }); } s0 = s; } } edges.push(e);
  }
  const names = (hand?.rows ?? []).map((s, r) => { const l = [...C.entries()].filter(([, q]) => q[1] === r).sort((m, n) => m[1][0] - n[1][0])[0], x = X(l[1][0]); return { s, x, y: Y(r), from: r === mid ? ROOT_R : 0 }; }); return { at, names, root: b !== 'unit', runs, joints: [...joints.values()], edges, w: Math.max(...[...at.values()].map((q) => q[0])), rows: 5 };
}
