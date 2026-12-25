// THE ARCHIVE'S FLOOR PLAN, READ (round 41): plan.data.ts (written by scripts/archivelayout.mjs) in the scene's own
// metres. The first room's floor is the middle of the world: x right, y up, z toward the eye; the rooms' open fronts
// stand at about z = 0 and run back to -DEEP. Every cell's room comes first, then the dead ones.
//   ROOMS[i]  roomOf(id)  WAYS (the links as things to climb through)  gridAt(x, y) -> room index or -1
import { CELLS, START, cell, type Cell, type Wing } from '../../../game/archive/cells';
import { DOORS, FILL, LADDERS, PIPES, ROOMS as DATA } from './plan.data';

/** half a storey, a room's depth */
export const HY = 1.75, DEEP = 4.3;
const S = DATA[START], OX = S[0] + S[2] / 2, OY = S[1];
export const wx = (x: number) => x - OX;
export const wy = (y: number) => (y - OY) * HY;
export const hash = (s: string | number) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

export interface Room {
  i: number; id: string | null; c: Cell | null; wing: Wing; seed: number;
  /** the plan's box (outer) and the room inside its walls */
  ox0: number; ox1: number; oy0: number; oy1: number;
  x0: number; x1: number; y0: number; y1: number;
  /** its open front and its back wall */
  zf: number; zb: number;
  /** the grid's own numbers */
  gx: number; gy: number; gw: number; gh: number;
  tubes: number; dead: boolean;
  /** how far out of the cells' field it stands (0 in it .. 1 at the edge of the haze) */
  far: number;
}
export type WayKind = 'door' | 'ladder' | 'pipe';
export interface Way { i: number; a: string; b: string; ra: number; rb: number; kind: WayKind; x: number; y: number; step: number; lane: number; pts: [number, number][]; len: number }

export const ROOMS: Room[] = [];
const BY = new Map<string, Room>();
function room(id: string | null, x: number, y: number, w: number, h: number): Room {
  const i = ROOMS.length, c = id ? cell(id)! : null, seed = hash(id ?? `d${x},${y}`), s2 = hash(seed + 'a'), s3 = hash(seed + 'b'), s4 = hash(seed + 'c');
  const r: Room = {
    i, id, c, wing: c?.wing ?? 'core', seed, gx: x, gy: y, gw: w, gh: h,
    ox0: wx(x), ox1: wx(x + w), oy0: wy(y), oy1: wy(y + h),
    x0: wx(x) + 0.16 + s2 * 0.14, x1: wx(x + w) - 0.16 - s3 * 0.14, y0: wy(y) + 0.2, y1: wy(y + h) - 0.22 - s4 * 0.2,
    zf: id === START ? 0.12 : c ? [0, 0.12, -0.16, 0.3][Math.floor(s2 * 4)] : [0, -0.5, -1.1, 0.25, -0.2][Math.floor(s2 * 5)], zb: -DEEP, tubes: 1, dead: !c, far: 0,
  };
  r.tubes = Math.max(1, Math.min(3, Math.round((r.x1 - r.x0) / 3.4)));
  if (!c && h === 1) r.y1 = wy(y + 1) - 0.14;
  const ex = Math.max(0, Math.abs((r.ox0 + r.ox1) / 2) - 52) / 40, ey = Math.max(0, Math.abs((r.oy0 + r.oy1) / 2) - 36) / 22;
  r.far = Math.min(1, Math.hypot(ex, ey));
  ROOMS.push(r);
  if (id) BY.set(id, r);
  return r;
}
for (const c of CELLS) { const d = DATA[c.id]; if (d) room(c.id, ...d); }
export const CELL_ROOMS = ROOMS.length;
for (const f of FILL) room(null, ...f);
export const roomOf = (id: string): Room | undefined => BY.get(id);

export const WAYS: Way[] = [];
const way = (a: string, b: string, kind: WayKind, o: Partial<Way>) => { const ra = BY.get(a), rb = BY.get(b); if (ra && rb) WAYS.push({ i: WAYS.length, a, b, ra: ra.i, rb: rb.i, kind, x: 0, y: 0, step: 0, lane: 0, pts: [], len: 1, ...o }); };
for (const [a, b, x, y, step] of DOORS) way(a, b, 'door', { x: wx(x), y: wy(y), step });
for (const [a, b, x, y] of LADDERS) way(a, b, 'ladder', { x: wx(x), y: wy(y) });
for (const [a, b, lane, ...p] of PIPES) {
  const pts: [number, number][] = []; for (let i = 0; i < p.length; i += 2) pts.push([wx(p[i]), wy(p[i + 1])]);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  way(a, b, 'pipe', { lane, pts, len });
}
const WB = new Map<string, Way[]>();
for (const w of WAYS) for (const k of [w.a, w.b]) { const l = WB.get(k); if (l) l.push(w); else WB.set(k, [w]); }
/** the ways out of a cell */
export const waysOf = (id: string): Way[] => WB.get(id) ?? [];

// ---------------------------------------------------------------- the grid: which room is at a point
export const GX0 = Math.min(...ROOMS.map((r) => r.gx)) - 1, GY0 = Math.min(...ROOMS.map((r) => r.gy)) - 1;
export const GW = Math.max(...ROOMS.map((r) => r.gx + r.gw)) + 1 - GX0, GH = Math.max(...ROOMS.map((r) => r.gy + r.gh)) + 1 - GY0;
export const GRID = new Int16Array(GW * GH).fill(-1);
for (const r of ROOMS) for (let y = r.gy; y < r.gy + r.gh; y++) for (let x = r.gx; x < r.gx + r.gw; x++) GRID[(y - GY0) * GW + x - GX0] = r.i;
export function gridAt(x: number, y: number): number {
  const i = Math.floor(x + OX) - GX0, j = Math.floor(y / HY + OY) - GY0;
  return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : GRID[j * GW + i];
}
/** the world point of the grid's first corner */
export const GRID_AT: [number, number] = [wx(GX0), wy(GY0)];
const C = ROOMS.slice(0, CELL_ROOMS);
/** the box the cells stand in */
export const FIELD = { x0: Math.min(...C.map((r) => r.ox0)), x1: Math.max(...C.map((r) => r.ox1)), y0: Math.min(...C.map((r) => r.oy0)), y1: Math.max(...C.map((r) => r.oy1)) };
