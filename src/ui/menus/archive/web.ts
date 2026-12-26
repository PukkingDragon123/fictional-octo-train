// THE WEB (round 43): the nodes, on the right third of the picture, in front of whatever scene is on. Each is the thing
// it gives, hung by a hook from the cables, pipes and chains that join it to its neighbours (web.data.ts says where).
// It is all loose: a pull on the web, a flight of the camera or a kick sets it swinging, and it takes its time to stop.
//   web.focus(id, snap?)     the web glides until this node is before the player         web.kick(x, y)   a jolt
//   web.drag / drop / zoom   the player's hand                                            web.pick(x, y)   what is there
//   web.step(id, dx, dy)     the neighbour that way                                       web.run(a, b, s) current runs down a line
import * as THREE from 'three';
import { CELLS, cellState, type Cell, type CellState } from '../../../game/archive';
import { FacetBuilder, at, lathe, prism, tube } from '../monitor/props';
import type { SMats } from './skins';
import { AT } from './web.data';
import { Cables, type Line } from './cables';
import { nodeU, webTree, type NodeU } from './webmat';
import { nodeObj } from './objs';
import { Glows } from './glows';
import { Emblems } from './emblems';
import { BRANCH_COL, branchOf } from './branches';
import { hash, stutter } from './live';

const DIST = 3, SPACE = 0.4, SIZE = 0.265, TAN = Math.tan((19 * Math.PI) / 180);
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export interface WNode { id: string; c: Cell; x: number; y: number; links: WNode[]; st: CellState; seed: number; p: THREE.Vector3; j: THREE.Vector3; v: THREE.Vector3; ax: number; az: number; wx: number; wz: number; turn: number; near: boolean; fade: number; lit: number; big: number; hop: number; hold: THREE.Group; body: THREE.Group | null; u: NodeU; loading: boolean; show: number; seen: number; rim: THREE.Color; wake: number; sx: number; sy: number }
export interface Run { a: WNode; b: WNode; t: number; dur: number; done?: () => void }
export class Web {
  readonly group = new THREE.Group(); private tilt = new THREE.Group(); private cables = new Cables(); private glows = new Glows(); readonly nodes = new Map<string, WNode>(); readonly emb: Emblems; private lines: { l: Line; a: WNode; b: WNode; far: boolean }[] = []; private hook: THREE.Group;
  /** the point of the web before the player, how it moves, how close it is */
  cx = 0; cy = 0; vx = 0; vy = 0; z = 1; zv = 1; private to: { x: number; y: number } | null = null; sel = ''; hover = ''; held = false; ax = 0.56; ay = 0.12;
  /** the hold on the chosen node, 0..1 */
  charge = 0; private runs: Run[] = []; private loads = 0; private scrim: THREE.Mesh; aspect = 16 / 9; dead = false;
  constructor(private mats: SMats, private low: boolean) {
    this.group.add(this.tilt); this.tilt.add(this.cables.group, this.glows.mesh); this.hook = this.makeHook(); this.emb = new Emblems(low); this.group.add(this.emb.g);
    for (const c of CELLS) { const [x, y] = AT[c.id] ?? [0, 0]; const hold = new THREE.Group(); hold.visible = false; this.tilt.add(hold); this.nodes.set(c.id, { id: c.id, c, x, y, links: [], st: cellState(c.id), seed: hash(c.id), p: new THREE.Vector3(), j: new THREE.Vector3(), v: new THREE.Vector3(), ax: 0, az: 0, wx: 0, wz: 0, turn: 0, near: false, fade: 0, lit: 0, big: 1, hop: 0, hold, body: null, u: nodeU(), loading: false, show: 0, seen: 0, rim: new THREE.Color(BRANCH_COL[branchOf(c)]), wake: 0, sx: 0, sy: 0 }); }
    const col = [0x2e2a24, 0x6a2a20, 0x26382f, 0x3c3628], pip = [0xa8603a, 0x7f8a84, 0x7a4030, 0x56766a]; for (const n of this.nodes.values()) for (const l of n.c.links) { const m = this.nodes.get(l); if (!m) continue; if (!n.links.includes(m)) n.links.push(m); if (!m.links.includes(n)) m.links.push(n); if (this.lines.some((q) => (q.a === m && q.b === n) || (q.a === n && q.b === m))) continue; const h = hash([n.id, m.id].sort().join()), L = Math.hypot(n.x - m.x, n.y - m.y), cr = n.c.kind === 'creature' || m.c.kind === 'creature', kind = L > 2.7 ? 0 : cr ? (h < 0.7 ? 2 : 0) : h < 0.36 ? 1 : h < 0.5 ? 2 : 0; this.lines.push({ a: n, b: m, far: L > 2.7, l: { a: new THREE.Vector3(), b: new THREE.Vector3(), kind: kind as 0, r: kind === 1 ? 0.0165 : 0.0095 + ((h * 71) % 1) * 0.0055, col: new THREE.Color(kind === 1 ? pip[Math.floor(h * 97) % 4] : col[Math.floor(h * 97) % 4]), la: 0, lb: 0, cur: 0, run: 1, from: 0, fa: 0, fb: 0, seed: (h * 13) % 1, sag: 0, sway: 0 } }); }
    // the dark the web hangs in: the picture sinks a little toward its right side
    const sg = new THREE.PlaneGeometry(2, 2), sh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0.82, 1.0); }', fragmentShader: 'varying vec2 v; uniform float k; void main(){ float a = smoothstep(0.02, 0.5, v.x) * 0.8, b = smoothstep(-0.25, -1.0, v.y) * smoothstep(0.55, -0.5, v.x) * 0.55; gl_FragColor = vec4(0.012, 0.01, 0.008, k * max(a, b)); }' }); this.scrim = new THREE.Mesh(sg, sh); this.scrim.frustumCulled = false; this.scrim.renderOrder = 8; this.group.add(this.scrim); this.glows.mesh.renderOrder = 9;
  }
  /** what every node hangs by: a glazed insulator, a shackle, a hook */
  private makeHook() { const b = new FacetBuilder(); b.add('metal', prism(0.03, 0.05, 6), 0x9a9a8a, at(0, 0.06, 0)); for (const [y, r] of [[0.03, 0.05], [0.005, 0.058]]) b.add('enamel', lathe([[0, 0.014], [r * 0.55, 0.012], [r, -0.004], [r * 0.92, -0.012], [0, -0.008]], 10), 0xd8d0b4, at(0, y, 0)); b.add('metal', tube([[0, 0, 0], [0, -0.04, 0], [0.028, -0.065, 0], [0.02, -0.1, 0], [-0.012, -0.1, 0], [-0.022, -0.082, 0]], 0.0085, 14, 6), 0xb8b0a0); return b.build(this.mats); }
  sync() { for (const n of this.nodes.values()) n.st = cellState(n.id); }
  get(id: string) { return this.nodes.get(id); }
  focus(id: string, snap = false) { const n = this.nodes.get(id); if (!n) return; if (this.sel !== id) { n.hop = 1; n.v.y += 1.4; n.wx += 3; } this.sel = id; this.to = { x: n.x, y: n.y }; if (snap) { this.cx = n.x; this.cy = n.y; this.vx = this.vy = 0; } }
  /** pixels of the player's hand -> the web's own distances */
  private px(h: number) { return h / ((2 * DIST * TAN) / (SPACE * this.z)); }
  drag(dx: number, dy: number, h: number, dt: number) { const k = 1 / this.px(h), x = -dx * k, y = dy * k; this.to = null; this.cx += x; this.cy += y; const d = Math.max(0.008, dt); this.vx += (x / d - this.vx) * 0.5; this.vy += (y / d - this.vy) * 0.5; this.wind(x, y); }
  private wind(dx: number, dy: number) { for (const n of this.nodes.values()) if (n.near) { const k = 0.32 + 0.5 * n.seed; n.j.x += dx * SPACE * k; n.j.y += dy * SPACE * k; n.wz += dx * 9 * k; n.wx -= dy * 5 * k; } }
  drop() { this.held = false; }
  kick(x: number, y: number, k = 1) { for (const n of this.nodes.values()) if (n.near) { const r = 0.6 + 0.8 * hash(n.id + 'k'); n.v.x += x * r; n.v.y += y * r; n.wz -= x * 5 * r * k; n.wx += y * 4 * r * k; } }
  zoom(d: number) { this.zv = Math.max(0.62, Math.min(1.35, this.zv * Math.exp(-d * 0.0011))); }
  pick(nx: number, ny: number): string { let best = '', bd = 1; for (const n of this.nodes.values()) if (n.near && n.fade > 0.4) { const w = 0.105 * this.z * (n.id === this.sel ? 1.25 : 1), dx = ((nx - n.sx) * this.aspect) / (w * 1.15), dy = (ny - n.sy) / (w * 1.35), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = n.id; } } return best; }
  /** the neighbour that lies that way (on a cable if there is one, else the nearest that way) */
  step(id: string, dx: number, dy: number): string { const n = this.nodes.get(id); if (!n) return ''; let best = '', bs = 1e9; for (const m of this.nodes.values()) { if (m === n) continue; const x = m.x - n.x, y = m.y - n.y, d = Math.hypot(x, y); if (d > 4.2) continue; const dot = (x * dx + y * dy) / d; if (dot < 0.55) continue; const s = d * (1 + (1 - dot) * 2.2) * (n.links.includes(m) ? 0.55 : 1.4); if (s < bs) { bs = s; best = m.id; } } return best; }
  run(a: string, b: string, dur: number, done?: () => void) { const A = this.nodes.get(a), B = this.nodes.get(b); if (A && B) this.runs.push({ a: A, b: B, t: 0, dur, done }); else done?.(); }
  jolt(id: string, k = 1) { const n = this.nodes.get(id); if (!n) return; n.wake = 1; n.v.y += 1.8 * k; n.wx += 4 * k; n.wz += (n.seed - 0.5) * 9 * k; for (const m of n.links) if (m.near) { m.v.x += (m.x - n.x) * 0.5 * k; m.v.y += (m.y - n.y) * 0.5 * k; m.wz += (m.seed - 0.5) * 6 * k; } }
  screen(id: string): { x: number; y: number } | null { const n = this.nodes.get(id); return n && n.near ? { x: n.sx, y: n.sy } : null; }
  private load(n: WNode) { n.loading = true; this.loads++; nodeObj(n.c, this.low).then((o) => { this.loads--; if (this.dead) return; webTree(o, n.u); const k = this.hook.clone(); webTree(k, n.u); o.position.y = -0.27; k.scale.setScalar(2.9); const g = new THREE.Group(); g.add(o, k); n.body = g; n.hold.add(g); n.loading = false; }).catch((e) => { this.loads--; console.warn('[archive] node', n.id, e); }); }
  tick(dt: number, t: number, cam: THREE.PerspectiveCamera, acc: THREE.Vector3, px: number, py: number) {
    this.aspect = cam.aspect; this.group.position.copy(cam.position); this.group.quaternion.copy(cam.quaternion); const f = Math.tan((cam.fov * Math.PI) / 360) / TAN; this.group.scale.set(f, f, 1); this.z += (this.zv - this.z) * (1 - Math.exp(-9 * dt));
    // the glide
    const ox = this.cx, oy = this.cy; if (this.to && !this.held) { const k = 26, c = 9.4, dx = this.to.x - this.cx, dy = this.to.y - this.cy, m = Math.hypot(dx, dy), l = m > 4 ? 4 / m : 1; this.vx += (dx * l * k - this.vx * c) * dt; this.vy += (dy * l * k - this.vy * c) * dt; this.cx += this.vx * dt; this.cy += this.vy * dt; if (m < 0.004 && Math.hypot(this.vx, this.vy) < 0.02) this.to = null; } else if (!this.held) { this.cx += this.vx * dt; this.cy += this.vy * dt; const q = Math.exp(-3.2 * dt); this.vx *= q; this.vy *= q; } if (!this.held) this.wind(this.cx - ox, this.cy - oy);
    const hy = DIST * TAN, hx = hy * this.aspect, S = SPACE * this.z, AX = this.ax * hx, AY = this.ay * hy; this.tilt.position.set(AX, AY, -DIST); this.tilt.rotation.set(-py * 0.05, px * 0.085, 0);
    for (let i = this.runs.length - 1; i >= 0; i--) { const r = this.runs[i]; r.t += dt; if (r.t >= r.dur) { this.runs.splice(i, 1); r.done?.(); } }
    const hw = (hx * 1.15) / S, hh = (hy * 1.3) / S; let wants: WNode | null = null, wd = 1e9;
    for (const n of this.nodes.values()) {
      const dx = n.x - this.cx, dy = n.y - this.cy, was = n.near; n.near = dx > -hw * 0.75 && dx < hw * 0.6 && Math.abs(dy) < hh + 0.6; if (!n.near) { if (was) { n.hold.visible = false; n.show = 0; } n.j.set(0, 0, 0); n.v.set(0, 0, 0); n.p.set(dx * S, dy * S, -0.05 * (dx * dx + dy * dy) * S); n.fade = 0; n.lit = 0; continue; }
      const sel = n.id === this.sel, hov = n.id === this.hover, st = n.st, live = st === 'open', cl = st === 'claimable', re = st === 'reachable';
      // the junction: held by its cables, dragged by its neighbours
      let ax = 0, ay = 0, c = 0; for (const m of n.links) if (m.near) { ax += m.j.x; ay += m.j.y; c++; } if (c) { ax = (ax / c - n.j.x) * 26; ay = (ay / c - n.j.y) * 26; } const g = re ? 1 : live ? 0.45 : cl ? 0.8 : 0.3, w1 = Math.sin(t * (0.7 + n.seed) + n.seed * 40), w2 = Math.cos(t * (0.53 + n.seed * 0.6) + n.seed * 71);
      n.v.x += (-n.j.x * 85 - n.v.x * 7 + ax - acc.x * 0.55 + w1 * 0.16 * g) * dt; n.v.y += (-n.j.y * 95 - n.v.y * 7 + ay - acc.y * 0.4 + w2 * 0.1 * g) * dt; n.v.z += (-n.j.z * 60 - n.v.z * 7 - acc.z * 0.25) * dt; n.j.addScaledVector(n.v, dt); if (n.j.lengthSq() > 0.12) n.j.setLength(0.346);
      // the thing on its hook: a pendulum, leaning a little to the pointer
      const px0 = AX / hx, dxp = (px - n.sx) * this.aspect, dyp = py - n.sy, dp = Math.hypot(dxp, dyp), pull = sm(0.75, 0.1, dp); void px0; if (cl && Math.sin(t * 2.1 + n.seed * 9) > 0.72) { n.wz += (Math.sin(t * 61 + n.seed * 9) * 46) * dt; n.wx += Math.cos(t * 53) * 26 * dt; }
      n.wz += (-n.az * 48 - n.wz * 2.6 - acc.x * 2.6 + w1 * 0.9 * g + dxp * pull * 7) * dt; n.wx += (-n.ax * 48 - n.wx * 2.6 + acc.z * 1.6 + w2 * 0.6 * g - dyp * pull * 4) * dt; n.az += n.wz * dt; n.ax += n.wx * dt; n.az = Math.max(-1.1, Math.min(1.1, n.az)); n.ax = Math.max(-0.9, Math.min(0.9, n.ax));
      n.turn += dt * (sel ? 0.55 : 0); if (!sel) n.turn += (Math.round(n.turn / (Math.PI * 2)) * Math.PI * 2 + w1 * 0.16 - n.turn) * (1 - Math.exp(-2.5 * dt)); n.hop = Math.max(0, n.hop - dt * 2.2); n.wake = Math.max(0, n.wake - dt * 0.55);
      n.big += ((sel ? 1.42 : hov ? 1.16 : 1) * (1 + 0.25 * Math.sin(n.hop * Math.PI)) - n.big) * (1 - Math.exp(-10 * dt));
      n.p.set(dx * S + n.j.x, dy * S + n.j.y, -0.045 * (dx * dx + dy * dy) * S + n.j.z + (sel ? 0.2 : hov ? 0.08 : (n.seed - 0.5) * 0.14));
      // where it is in the picture, and how far gone at the edges
      const q = DIST / (DIST - n.p.z); n.sx = ((AX + n.p.x) * q) / hx; n.sy = ((AY + n.p.y - SIZE * 0.7 * this.z * n.big) * q) / hy; n.fade = sm(0.16, 0.25, n.sx) * (1 - sm(0.76, 0.84, n.sx)) * (1 - sm(0.72, 0.88, (AY + n.p.y) / hy)) * (this.aspect < 1.2 ? 1 : 1);
      const fl = stutter(t, n.seed); let lit = live ? 1.15 : cl ? 0.95 + 0.35 * Math.sin(t * 4.2) ** 2 : re ? 0.42 + 0.3 * fl : 0.07; if (hov) lit = Math.max(lit * 1.25, st === 'dark' ? 0.12 : 0.7); if (sel) lit = st === 'dark' ? 0.16 : Math.max(0.82, lit * 1.2); if (sel && this.charge > 0) lit += this.charge * 0.8; if (n.wake) lit += n.wake * 1.4; n.lit += (lit - n.lit) * (1 - Math.exp(-14 * dt));
      if (n.body) n.show = Math.min(1, n.show + dt * 3.4); else if (!n.loading && n.fade > 0.02) { const d = dx * dx + dy * dy; if (d < wd) { wd = d; wants = n; } }
      const vis = n.fade * n.show; n.hold.visible = vis > 0.02; n.seen = t; n.u.uFade.value = vis; n.u.uLit.value = n.lit; const rk = st === 'dark' ? 0.16 : re ? 0.34 : 0.5; n.u.uRim.value.copy(n.rim).multiplyScalar((rk + (sel ? 0.35 : 0) + (hov ? 0.3 : 0) + n.wake * 1.5) * (cl ? 1.5 : 1)); n.u.uGlow.value.setRGB(1, 0.72, 0.25).multiplyScalar(cl ? 0.14 + 0.2 * Math.sin(t * 4.2) ** 2 : n.wake * 0.7 + (sel ? this.charge * 0.35 : 0));
      const s = SIZE * this.z * n.big; n.hold.position.copy(n.p); n.hold.scale.setScalar(s); n.hold.rotation.set(n.ax, 0, n.az); if (n.body) n.body.rotation.y = n.turn;
    }
    if (wants && this.loads < 3) this.load(wants);
    // what it hangs on
    const L: Line[] = [], wave = (h: number) => Math.sin(t * 0.8 + h * 30) * 0.012;
    for (const q of this.lines) {
      const { a, b, l } = q; if (!a.near && !b.near) continue; if (q.far && a.id !== this.sel && b.id !== this.sel && a.id !== this.hover && b.id !== this.hover) continue; const oa = a.st === 'open', ob = b.st === 'open', R = this.runs.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)); l.a.copy(a.p); l.b.copy(b.p); l.a.z -= 0.05; l.b.z -= 0.05; const len = l.a.distanceTo(l.b); l.sag = l.kind === 1 ? 0 : (0.05 + 0.13 * l.seed) * Math.min(1, Math.abs(l.b.x - l.a.x) / len) * len + Math.abs(a.v.y) * 0.01; l.sway = (l.seed - 0.5) * 0.24 * len * Math.min(1, Math.abs(l.b.y - l.a.y) / len) + wave(l.seed) + (a.v.x + b.v.x) * -0.012;
      const k = (n: WNode) => (n.st === 'open' ? 0.8 : n.st === 'claimable' ? 0.66 : n.st === 'reachable' ? 0.36 : 0.09); l.la = k(a) + a.wake * 0.6; l.lb = k(b) + b.wake * 0.6; l.fa = a.fade; l.fb = b.fade; if (!a.near) l.fa = Math.min(b.fade, 0.2); if (!b.near) l.fb = Math.min(a.fade, 0.2);
      // one that ends in the dark is lost on the way
      if (a.st === 'dark') { l.fa *= b.st === 'dark' ? 0.5 : 0.35; } if (b.st === 'dark') { l.fb *= a.st === 'dark' ? 0.5 : 0.35; } if (q.far) { l.fa *= 0.5; l.fb *= 0.5; }
      l.run = 1; l.from = oa ? 0 : 1; l.cur = oa && ob ? 0.62 : oa || ob ? ((oa ? b : a).st === 'claimable' ? 0.5 : 0.13 + 0.12 * stutter(t, l.seed)) : 0; if (this.charge > 0 && (a.id === this.sel || b.id === this.sel) && (oa || ob)) { l.cur += this.charge * 1.5; } if (R) { l.cur = 1.7; l.run = Math.min(1, R.t / R.dur); l.from = R.a === a ? 0 : 1; } if (q.far) l.cur *= 0.5; L.push(l);
    }
    L.unshift(this.emb.line(AX, AY, DIST)); this.cables.lay(L, t);
    // halos: behind what is lit, so it stands off the scene; a pilot by its hook
    const G = this.glows; G.begin(); for (const n of this.nodes.values()) { if (!n.near || n.fade < 0.05) continue; const sel = n.id === this.sel, s = SIZE * this.z * n.big, x = n.p.x + Math.sin(n.az) * s * 0.8, y = n.p.y - s * 0.85, st = n.st, w = n.wake; if (st === 'open') G.put(x, y, n.p.z - 0.12, s * (sel ? 3.6 : 2.9), n.rim, (sel ? 0.3 : 0.2) * n.fade + w); else if (st === 'claimable') G.put(x, y, n.p.z - 0.12, s * 3.6, GOLD, (0.24 + 0.3 * Math.sin(t * 4.2) ** 2) * n.fade); else if (st === 'reachable') G.put(x, y, n.p.z - 0.12, s * (sel ? 3.3 : 2.4), n.rim, ((sel ? 0.2 : 0.05) + 0.07 * stutter(t, n.seed)) * n.fade + w); if (st !== 'dark') G.put(n.p.x + 0.012, n.p.y + s * 0.14, n.p.z + 0.03, s * 0.42, st === 'open' ? LIVE : GOLD, (st === 'open' ? 1.5 : st === 'claimable' ? 1.2 + Math.sin(t * 9) : 0.9 * stutter(t, n.seed)) * n.fade); if (sel && this.charge > 0) G.put(x, y, n.p.z - 0.1, s * (3 + this.charge * 3), GOLD, this.charge * 0.9); } this.emb.tick(dt, t, hx, hy, DIST, acc, G, AX, AY, 1); G.end();
  }
  /** the picture's dark side, lifted in a flight */
  dim(k: number) { ((this.scrim.material as THREE.ShaderMaterial).uniforms.k as { value: number }).value = k; }
  dispose() { this.dead = true; this.emb.dispose(); this.cables.dispose(); this.glows.dispose(); this.scrim.geometry.dispose(); (this.scrim.material as THREE.Material).dispose(); this.hook.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); for (const n of this.nodes.values()) n.hold.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (q.userData.own) q.dispose(); if (m.userData.baked) m.geometry.dispose(); }); this.group.removeFromParent(); }
}
const GOLD = new THREE.Color(1, 0.7, 0.24), LIVE = new THREE.Color(1, 0.86, 0.5);
