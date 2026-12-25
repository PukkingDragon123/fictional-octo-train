// THE ARCHIVE'S FLOOR PLAN (round 41): lays the 200 cells (src/game/archive/cells.ts) out as one wall of rooms and
// writes src/ui/menus/archive/plan.data.ts. Deterministic: run it again after cells or links change.
//   node scripts/archivelayout.mjs [--seed n] [--iters n]
// Units: x in metres, y in half storeys (1.75 m), up is +. Linked rooms are pulled next to each other by annealing:
// side by side is a doorway, one over the other a ladder; what is left over runs as pipes along the slabs between.
// The rest of the wall is filled with dead rooms (FILL) and gaps.
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const { CELLS, START } = await server.ssrLoadModule('/src/game/archive/cells.ts');
await server.close();

let seed = arg('seed', 41);
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

// ---------------------------------------------------------------- sizes: [metres, half storeys]
const SIZE = {
  first_room: [9, 2], q_haul: [8, 2], q_print: [8, 2], light_fingers: [6, 2], patch_up: [6, 2], keen_eye: [12, 2], survey_echo: [10, 3], survey_deep: [8, 2], pings: [6, 2],
  deep_pockets: [6, 2], soft_soles: [9, 2], haggler: [5, 2], haulage: [9, 3], dive_locker: [6, 3], blunt_master: [6, 2], armoury: [8, 2], thrower: [10, 2], blade: [8, 2], brawler: [7, 2],
  q_out: [12, 3], q_deep: [5, 4], q_big_haul: [6, 2], q_home: [7, 2], q_signal: [7, 2], q_lights: [11, 3], q_eggs: [10, 2], q_stay: [7, 2], q_obey: [9, 2], q_rite: [7, 3], q_not_caught: [11, 2],
  schematics: [7, 3], fab_bay: [6, 2], press_works: [7, 3], q_press: [7, 3], power: [9, 2], radio_post: [5, 3], sentry: [10, 2], steel_walls: [6, 2], hatch: [6, 2],
  hydroponics: [9, 2], bountiful: [6, 2], livestock: [9, 2], breeding: [6, 2], apiary: [7, 2], green_thumb: [7, 2], recall: [11, 2], senses: [6, 2], lucid: [6, 2],
  gantry_spine: [8, 3], coil_leg: [11, 3], piston_arm: [7, 2], twin_valve: [9, 3], labour: [10, 2], titan_lobe: [11, 4], crt_bank: [8, 3], stores: [6, 3], containment: [7, 2], museum: [10, 3],
  gate_room: [9, 4], clone_vat: [5, 3], break_room: [8, 2], curios: [7, 2], locker_room: [7, 2], calm_loop: [5, 2], lab_bench: [7, 2], socket_two: [5, 2], socket_three: [5, 2], optics: [5, 2],
  c_worm_train: [15, 3], c_strider: [6, 4], c_stilt_gull: [7, 4], c_gulper: [9, 3], c_dp_angler: [10, 4], c_dp_dolphin: [11, 3], c_king_in_yellow: [8, 4], c_driller: [7, 3], c_fungus_mind: [9, 3], c_gaunt_wolf: [8, 2],
  c_dp_fish_school: [9, 3], c_battering_hare: [8, 2], c_land_jelly: [6, 4], c_wild: [9, 2],
};
const sizeOf = (c) => {
  if (SIZE[c.id]) return SIZE[c.id];
  const h = hash(c.id), h2 = hash(c.id + 'h');
  if (c.kind === 'creature') return c.threat >= 4 ? [7 + Math.floor(h * 2), 3] : c.threat >= 2 ? [6 + Math.floor(h * 2), h2 < 0.25 ? 3 : 2] : [5 + Math.floor(h * 2), 2];
  return [5 + Math.floor(h * 3.2), h2 < 0.16 ? 3 : 2];
};
const W = 150, H = 50;             // the annealing's field
const R = CELLS.map((c, i) => ({ i, id: c.id, wing: c.wing, kind: c.kind, w: sizeOf(c)[0], h: sizeOf(c)[1], x: 0, y: 0 }));
const IX = new Map(R.map((r) => [r.id, r.i]));
const LINKS = [];
for (const c of CELLS) for (const l of c.links) { const a = IX.get(c.id), b = IX.get(l); if (a < b) LINKS.push([a, b]); }
const ADJ = R.map(() => []);
LINKS.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a); });

// ---------------------------------------------------------------- the start: rings round the first room
const occ = new Int16Array(W * H).fill(-1);
// the open shafts the mass is built round: nothing ever stands in them, only pipes and cables cross
const SHAFTS = [[-24, 14, 3, 21], [13, 21, 4, 18], [-41, 7, 3, 15], [33, 4, 4, 17], [-9, 34, 3, 13], [3, 5, 3, 13], [40, 27, 3, 14], [-36, 30, 5, 3], [22, 13, 8, 2], [-14, 9, 7, 2]].map(([x, y, w, h]) => [x + W / 2, y, w, h]);
for (const [x, y, w, h] of SHAFTS) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) occ[j * W + i] = -3;
const free = (x, y, w, h, me = -1) => {
  if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
  const ex = (x + w / 2 - W / 2) / (W / 2), ey = (y + h / 2 - H / 2) / (H / 2);
  if (ex * ex + ey * ey > 1) return false;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = occ[j * W + i]; if (o !== -1 && o !== me) return false; }
  return true;
};
const put = (r, v) => { for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) occ[j * W + i] = v; };
// 0: a doorway or a ladder; else how far
const pass = (a, b) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (ox === 0 && oy >= 1) { const df = Math.abs(a.y - b.y), hi = a.y > b.y ? a : b, lo = hi === a ? b : a; if (df <= 1 && lo.y + lo.h - hi.y >= 2) return df ? 2 : 1; }
  if (oy === 0 && ox >= 3) return 3;
  return 0;
};
const cost = (a, b) => {
  const p = pass(a, b);
  if (p) return p === 1 ? 0 : p === 2 ? 0.15 : 0.25;
  const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w)), dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h)) * 1.75;
  return 2.2 + 0.2 * (dx + dy) + 0.004 * (dx + dy) ** 2;
};
const depth = R.map(() => 99); { const q = [IX.get(START)]; depth[q[0]] = 0; while (q.length) { const a = q.shift(); for (const b of ADJ[a]) if (depth[b] === 99) { depth[b] = depth[a] + 1; q.push(b); } } }
const s0 = R[IX.get(START)];
s0.x = Math.round(W / 2 - s0.w / 2); s0.y = H / 2 - 1; put(s0, s0.i);
const placed = new Set([s0.i]);
for (const r of [...R].sort((a, b) => depth[a.i] - depth[b.i] || ADJ[b.i].length - ADJ[a.i].length)) {
  if (placed.has(r.i)) continue;
  let best = null, bc = 1e9;
  for (let y = 0; y <= H - r.h; y++) for (let x = 0; x <= W - r.w; x++) {
    if (!free(x, y, r.w, r.h)) continue;
    r.x = x; r.y = y;
    let c = 0.02 * Math.hypot(x + r.w / 2 - W / 2, (y - H / 2) * 1.75);
    for (const n of ADJ[r.i]) if (placed.has(n)) c += cost(r, R[n]);
    if (c < bc) { bc = c; best = [x, y]; }
  }
  if (!best) throw new Error('no room for ' + r.id);
  [r.x, r.y] = best; put(r, r.i); placed.add(r.i);
}
// ---------------------------------------------------------------- annealing
const cent = {};
const recent = () => { for (const k of Object.keys(cent)) delete cent[k]; for (const r of R) { const c = (cent[r.wing] ??= [0, 0, 0]); c[0] += r.x + r.w / 2; c[1] += r.y; c[2]++; } for (const k in cent) { cent[k][0] /= cent[k][2]; cent[k][1] /= cent[k][2]; } };
recent();
const eOf = (r) => {
  let e = 0; for (const n of ADJ[r.i]) e += cost(r, R[n]) * (depth[r.i] + depth[n] === 1 ? 7 : depth[r.i] < 3 && depth[n] < 3 ? 1.5 : 1);
  const c = cent[r.wing]; e += (r.wing === 'menagerie' ? 0.004 : 0.022) * (Math.abs(r.x + r.w / 2 - c[0]) + Math.abs(r.y - c[1]) * 1.75);
  e += 0.012 * Math.hypot((r.x + r.w / 2 - W / 2) * 0.8, (r.y - H / 2) * 1.75);
  return e;
};
const N = arg('iters', 1.6e8);
let acc = 0; const T0 = arg('t', 5);
for (let k = 0; k < N; k++) {
  const T = T0 * Math.pow(0.03, k / N);
  if (k % 40000 === 0) recent();
  const r = R[Math.floor(rnd() * R.length)];
  if (r === s0) continue;
  const ox = r.x, oy = r.y;
  let q = null;
  const m = rnd();
  let nx, ny;
  if (m < 0.55 && ADJ[r.i].length) {
    // next to a neighbour: a side, or over / under it
    const n = R[ADJ[r.i][Math.floor(rnd() * ADJ[r.i].length)]], s = rnd();
    if (s < 0.32) { nx = n.x + n.w; ny = n.y + (rnd() < 0.8 ? 0 : rnd() < 0.5 ? 1 : -1); }
    else if (s < 0.64) { nx = n.x - r.w; ny = n.y + (rnd() < 0.8 ? 0 : rnd() < 0.5 ? 1 : -1); }
    else if (s < 0.82) { ny = n.y + n.h; nx = n.x - r.w + 3 + Math.floor(rnd() * (n.w + r.w - 6 + 1)); }
    else { ny = n.y - r.h; nx = n.x - r.w + 3 + Math.floor(rnd() * (n.w + r.w - 6 + 1)); }
  } else if (m < 0.8) { nx = r.x + Math.round((rnd() - 0.5) * 8); ny = r.y + Math.round((rnd() - 0.5) * 6); }
  else { q = R[Math.floor(rnd() * R.length)]; if (q === r || q === s0) continue; nx = q.x; ny = q.y; }
  if (q) {
    // two rooms change places
    const e0 = eOf(r) + eOf(q), qx = q.x, qy = q.y;
    put(r, -1); put(q, -1);
    let ok = free(nx, ny, r.w, r.h); if (ok) { r.x = nx; r.y = ny; put(r, r.i); ok = free(ox, oy, q.w, q.h); if (ok) { q.x = ox; q.y = oy; } else put(r, -1); }
    if (ok) { const e1 = eOf(r) + eOf(q); if (e1 <= e0 || rnd() < Math.exp((e0 - e1) / T)) { put(q, q.i); acc++; continue; } put(r, -1); }
    r.x = ox; r.y = oy; q.x = qx; q.y = qy; put(r, r.i); put(q, q.i);
    continue;
  }
  if (!free(nx, ny, r.w, r.h, r.i)) continue;
  const e0 = eOf(r); r.x = nx; r.y = ny; const e1 = eOf(r);
  if (e1 <= e0 || rnd() < Math.exp((e0 - e1) / T)) { r.x = ox; r.y = oy; put(r, -1); r.x = nx; r.y = ny; put(r, r.i); acc++; } else { r.x = ox; r.y = oy; }
}
// ---------------------------------------------------------------- the ways: doorways, ladders, then pipes along the slabs
const MX = 26, MY = 10;                       // the dead margin round the field
const GW = W + MX * 2, GH = H + MY * 2;
const g = new Int32Array(GW * GH).fill(-1);
for (const r of R) for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) g[(j + MY) * GW + i + MX] = r.i;
for (const [x, y, w, h] of SHAFTS) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[(j + MY) * GW + i + MX] = -2;
const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? -9 : g[y * GW + x]);
const ways = [];
const pipes = [];
for (const [a, b] of LINKS) {
  const A = R[a], B = R[b], p = pass(A, B);
  if (p === 1 || p === 2) { const L = A.x < B.x ? A : B, Q = L === A ? B : A; ways.push({ a, b, k: 'door', x: Q.x, y: Math.max(L.y, Q.y), step: L.y === Q.y ? 0 : L.y < Q.y ? 1 : -1 }); }
  else if (p === 3) {
    const lo = A.y < B.y ? A : B, hi = lo === A ? B : A, x0 = Math.max(A.x, B.x), x1 = Math.min(A.x + A.w, B.x + B.w);
    ways.push({ a, b, k: 'ladder', x: x0 + 1, y: hi.y, x0: x0 + 0.9, x1: x1 - 0.9 });
  } else pipes.push([a, b]);
}
// where each ladder stands: near an end of both its rooms, so each keeps a wide free floor in one piece for its scene; two
// share a spot only as one climb through three floors. Each is set against the others, a few rounds of it
const LAD = ways.filter((w) => w.k === 'ladder');
const freeOf = (i) => { const r = R[i], cut = [[r.x + r.w - 0.3, 1e9]]; for (const w of LAD) if ((w.a === i || w.b === i) && w.set) cut.push([w.x - 0.62, w.x + 0.62]); for (const w of ways) if (w.k === 'door' && w.step && (w.a === i || w.b === i) && Math.abs(w.y - r.y) > 0.5) cut.push(Math.abs(w.x - r.x) < 0.1 ? [r.x, r.x + 1.95] : [r.x + r.w - 1.95, r.x + r.w]); cut.sort((p, q) => p[0] - q[0]); let at = r.x + 0.3, best = 0; for (const [p, q] of cut) { best = Math.max(best, p - at); at = Math.max(at, q); } return best; };
for (let pass = 0; pass < 8; pass++) for (const w of LAD) {
  let bc = 1e9, bx = w.x; w.set = true;
  for (let x = w.x0; x <= w.x1 + 1e-6; x += 0.1) {
    w.x = x = +x.toFixed(2); let c = 0; for (const i of [w.a, w.b]) { const r = R[i], f = freeOf(i), need = r.kind === 'creature' ? 0 : Math.min(5, r.w - 1.4); c += Math.max(0, need - f) ** 3 - 0.3 * Math.abs(x - (r.x + r.w / 2)) / r.w; }
    for (const u of LAD) if (u !== w && u.set && (u.a === w.a || u.b === w.b || u.a === w.b || u.b === w.a) && Math.abs(u.x - x) < 1.2 && !(Math.abs(u.x - x) < 0.01 && Math.abs(u.y - w.y) > 0.5)) c += 60; if (c < bc - 1e-9) { bc = c; bx = x; }
  }
  w.x = bx;
}
// Dijkstra on the grid's lines: a pipe never crosses the front of a cell's room; the more pipes on an edge the dearer
const load = new Map();
const ek = (x, y, d) => (y * GW + x) * 2 + d;  // d 0: to the right of (x, y), 1: up from it
const edgeOk = (x, y, d) => { if (d === 0) { const u = at(x, y), v = at(x, y - 1); return !(u >= 0 && u === v); } const u = at(x, y), v = at(x - 1, y); return !(u >= 0 && u === v); };
const len = ([a, b]) => cost(R[a], R[b]);
pipes.sort((p, q) => len(p) - len(q));
const N2 = GW * GH;
for (const [a, b] of pipes) {
  const A = R[a], B = R[b], dist = new Float32Array(N2 * 2).fill(1e9), prev = new Int32Array(N2 * 2).fill(-1), done = new Uint8Array(N2 * 2);
  const ring = (r) => { const s = []; for (let x = r.x + 1; x < r.x + r.w; x++) { s.push([x + MX, r.y + MY]); s.push([x + MX, r.y + r.h + MY]); } return s; };
  const goal = new Set(ring(B).map(([x, y]) => y * GW + x));
  const heap = [];
  const push = (n, c) => { heap.push([c, n]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  for (const [x, y] of ring(A)) { const n = (y * GW + x) * 2; dist[n] = 0; push(n, 0); }
  let end = -1;
  while (heap.length) {
    const [c, n] = pop(); if (done[n]) continue; done[n] = 1;
    const dir = n & 1, p = n >> 1, x = p % GW, y = (p - x) / GW;
    if (goal.has(p) && dir === 0) { end = n; break; }
    for (const [dx, dy, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= GW - 1 || ny >= GH - 1) continue;
      const ex = Math.min(x, nx), ey = Math.min(y, ny); if (!edgeOk(ex, ey, d)) continue;
      const l = load.get(ek(ex, ey, d)) ?? 0; 
      const m = (ny * GW + nx) * 2 + d, w = c + (d ? 1.75 : 1) * (1 + l * 1.1 + (l > 3 ? 8 : 0)) + (dir !== d ? 1.6 : 0);
      if (w < dist[m]) { dist[m] = w; prev[m] = n; push(m, w); }
    }
  }
  if (end < 0) { console.warn('no way', A.id, B.id); continue; }
  const pts = []; for (let n = end; n >= 0; n = prev[n]) { const p = n >> 1; pts.push([p % GW, Math.floor(p / GW)]); }
  pts.reverse();
  // the lane this pipe takes: the first one free all the way along (else the emptiest)
  const es = []; for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [u, v] = pts[i]; es.push(ek(Math.min(x, u), Math.min(y, v), x === u ? 1 : 0)); }
  const lane = Math.max(0, ...es.map((e) => load.get(e) ?? 0)); for (const e of es) load.set(e, (load.get(e) ?? 0) + 1);
  const c = pts.filter((q, i) => !i || i === pts.length - 1 || !((pts[i - 1][0] === q[0] && q[0] === pts[i + 1][0]) || (pts[i - 1][1] === q[1] && q[1] === pts[i + 1][1])));
  ways.push({ a, b, k: 'pipe', lane: Math.min(3, lane), pts: c.map(([x, y]) => [x - MX, y - MY]) });
}
// ---------------------------------------------------------------- the dead rooms and the gaps
const fill = [];
const cx = MX + W / 2, cy = MY + H / 2;
// gaps first: tall shafts and holes, where nothing stands
let gaps = 0;
for (let k = 0; k < 170; k++) {
  const flat = rnd() < 0.35, w = flat ? 6 + Math.floor(rnd() * 12) : 3 + Math.floor(rnd() * 5), h = flat ? 1 + Math.floor(rnd() * 3) : 4 + Math.floor(rnd() * 14), x = Math.floor(rnd() * (GW - w)), y = Math.floor(rnd() * (GH - h));
  const near = Math.hypot((x - cx) / (W / 2), (y - cy) / (H / 2)); if (near < 0.75 && rnd() < 0.5) continue;
  let ok = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (at(i, j) === -1) ok++;
  if (ok < w * h * 0.35) continue;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (at(i, j) === -1) { g[j * GW + i] = -2; gaps++; }
}
const order = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) order.push([x, y]);
for (const [x, y] of order) {
  if (at(x, y) !== -1) continue;
  const wm = 5 + Math.floor(rnd() * rnd() * 12), hm = rnd() < 0.72 ? 2 : rnd() < 0.5 ? 1 : 3 + Math.floor(rnd() * 2);
  let w = 0; while (w < wm && at(x + w, y) === -1) w++;
  let h = 1; grow: while (h < hm) { for (let i = 0; i < w; i++) if (at(x + i, y + h) !== -1) break grow; h++; }
  const id = 1000 + fill.length;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j * GW + i] = id;
  fill.push([x - MX, y - MY, w, h]);
}
// ---------------------------------------------------------------- write
const k = { door: 0, ladder: 0, pipe: 0 }; let far = 0; for (const w of ways) { k[w.k]++; if (w.k === 'pipe') { let l = 0; for (let i = 1; i < w.pts.length; i++) l += Math.abs(w.pts[i][0] - w.pts[i - 1][0]) + Math.abs(w.pts[i][1] - w.pts[i - 1][1]) * 1.75; far = Math.max(far, l); } }
const xs = R.flatMap((r) => [r.x, r.x + r.w]), ys = R.flatMap((r) => [r.y, r.y + r.h]);
const n1 = (v) => (Number.isInteger(v) ? v : +v.toFixed(2));
const out = `// Written by scripts/archivelayout.mjs: do not edit by hand. The Archive's floor plan: x in metres, y in half storeys (1.75 m).
//   ROOMS  id -> [x, y, w, h]    FILL  the dead rooms [x, y, w, h]
//   DOORS  [a, b, x, y, step]    LADDERS  [a, b, x, y]    PIPES  [a, b, lane, x0, y0, x1, y1, ...]
/* eslint-disable */
export const PLAN_W = ${W}, PLAN_H = ${H};
export const ROOMS: Record<string, [number, number, number, number]> = {
${R.map((r) => `  ${r.id}: [${r.x}, ${r.y}, ${r.w}, ${r.h}],`).join('\n')}
};
export const DOORS: [string, string, number, number, number][] = [
${ways.filter((w) => w.k === 'door').map((w) => `  ['${R[w.a].id}', '${R[w.b].id}', ${n1(w.x)}, ${w.y}, ${w.step}],`).join('\n')}
];
export const LADDERS: [string, string, number, number][] = [
${ways.filter((w) => w.k === 'ladder').map((w) => `  ['${R[w.a].id}', '${R[w.b].id}', ${n1(w.x)}, ${w.y}],`).join('\n')}
];
export const PIPES: [string, string, number, ...number[]][] = [
${ways.filter((w) => w.k === 'pipe').map((w) => `  ['${R[w.a].id}', '${R[w.b].id}', ${w.lane}, ${w.pts.flat().join(', ')}],`).join('\n')}
];
export const FILL: [number, number, number, number][] = [
${(() => { const l = []; for (let i = 0; i < fill.length; i += 14) l.push('  ' + fill.slice(i, i + 14).map((f) => `[${f.join(', ')}]`).join(', ') + ','); return l.join('\n'); })()}
];
`;
const { mkdirSync } = await import('node:fs');
mkdirSync('src/ui/menus/archive', { recursive: true });
writeFileSync('src/ui/menus/archive/plan.data.ts', out);
console.log(`${R.length} rooms, ${LINKS.length} links: ${k.door} doorways, ${k.ladder} ladders, ${k.pipe} pipes (longest ${far.toFixed(0)} m); ${fill.length} dead rooms, ${gaps} gap units; x ${Math.min(...xs)}..${Math.max(...xs)}, y ${Math.min(...ys)}..${Math.max(...ys)}; ${acc} moves taken`);
