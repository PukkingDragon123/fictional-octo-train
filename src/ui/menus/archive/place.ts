// THE PLACE ROUND A SCENE (round 43). A scene is shot like a film: its subject at the origin in the left two thirds, a
// broken wall behind it with rooms beyond, and on the right a passage that runs away into the dark, which is where the
// web hangs and where the camera leaves by. Nothing here is a box: floors, ceilings, walls and wires run past every
// edge of the picture. Each branch's places are in ./places.ts and ./habitats.ts, made with this set of tools.
//   the camera stands near (2, 1.35, 4.2) and looks a little to the left     the wall is z = -1.8, x < 1.5
//   the passage is x 1.5 .. 3.9 from z = -1.8 back                            the front is open to z = 9
import * as THREE from 'three';
import type { Air, Lamp } from './lamps';
import { Mason } from './mason';
import type { SMats, Skin } from './skins';
import type { Kit } from './kit';
import { FacetBuilder, at, cbox, gem, glowCard, lathe, prism, tube } from '../monitor/props';
import type { Grade } from '../monitor/stage';

type V3 = [number, number, number];
export type Bands = [number, Skin, number][];
export const WALL = -1.8, X0 = -8.5, HX0 = 1.5, HX1 = 3.9, END = -15;
export interface Key { at: V3; to: V3; color: number; k: number; angle?: number }
export interface Place { air: Air; key: Key; grade?: Grade; make(c: Ctx): void }

/** what a place is built with */
export class Ctx {
  readonly m = new Mason(); readonly b = new FacetBuilder(); readonly lamps: Lamp[] = []; readonly shafts: THREE.Vector3[] = []; private s: number;
  /** the place's own moving things */
  ticks: ((dt: number, t: number) => void)[] = [];
  constructor(readonly k: Kit, readonly mats: SMats, /** which of its variants */ readonly v: number, seed: number) { this.s = (seed * 4294967296) >>> 0 || 7; }
  r(a = 1, b?: number) { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; const u = this.s / 4294967296; return b === undefined ? u * a : a + u * (b - a); }
  pick<T>(l: readonly T[]): T { return l[Math.floor(this.r(l.length)) % l.length]; }
  lamp(l: Omit<Lamp, 'lv'>): Lamp { const q = { ...l, lv: 1 }; this.lamps.push(q); return q; }
  add(o: THREE.Object3D) { this.k.addFar(o); return o; }
  part(fn: (m: Mason, b: FacetBuilder) => void, p: V3 = [0, 0, 0], ry = 0) { const m = new Mason(), b = new FacetBuilder(), g = new THREE.Group(); fn(m, b); g.add(m.build(this.mats), b.build(this.mats)); g.position.set(...p); g.rotation.y = ry; this.add(g); return g; }
  tick(f: (dt: number, t: number) => void) { this.ticks.push(f); }
  // ------------------------------------------------------------------ the shell
  /** the wall behind the subject, with holes (x0, x1, y0, y1), its thickness, and its frames */
  back(bands: Bands, h: number, holes: [number, number, number, number][], o: { trim?: [Skin, number]; core?: [Skin, number]; t?: number; x0?: number; x1?: number; far?: Bands } = {}) {
    const { m } = this, t = o.t ?? 0.24, x0 = o.x0 ?? X0, x1 = o.x1 ?? HX0, core = o.core ?? ['core', 0xffffff], z = WALL;
    m.wall('z', z, 1, x0, x1, 0, h, bands, holes); m.wall('z', z - t, -1, x0, x1, 0, h, o.far ?? bands, holes);
    for (const [a, b, c, d] of holes) { m.box(a - 0.001, a, c, d, z - t, z, core[0], core[1]); m.box(b, b + 0.001, c, d, z - t, z, core[0], core[1]); m.quad([a, d, z - t], [b, d, z - t], [b, d, z], [a, d, z], core[0], core[1]); if (c > 0.02) m.quad([a, c, z], [b, c, z], [b, c, z - t], [a, c, z - t], core[0], core[1]); if (o.trim) { const w = 0.07, T = o.trim; for (const q of [a, b]) m.cb(q, (c + d) / 2, z + 0.02, w, d - c + w, 0.07, T[0], T[1], 'b'); m.cb((a + b) / 2, d, z + 0.02, b - a + w, w, 0.07, T[0], T[1], 'b'); if (c > 0.02) m.cb((a + b) / 2, c, z + 0.04, b - a + 0.16, 0.06, 0.12, T[0], T[1], 'b'); } }
    if (o.trim) { let a = x0; for (const [p, q, c] of [...holes].filter((e) => e[2] < 0.02).sort((e, f) => e[0] - f[0]).concat([[x1, x1, 0, 0]])) { if (p > a) { m.box(a, p, 0, 0.13, z, z + 0.03, o.trim[0], o.trim[1], 'bd'); } a = q; void c; } }
  }
  /** the passage on the right, away into the dark: ribs, its own floor and lamps */
  hall(bands: Bands, h: number, floor: [Skin, number], ceil: [Skin, number], o: { rib?: [Skin, number]; every?: number; end?: number; ribW?: number } = {}) {
    const { m } = this, e = o.end ?? END, z = WALL; m.wall('x', HX0, 1, e, z, 0, h, bands, [], 0.45); m.wall('x', HX1, -1, e, z, 0, h, bands, [], 0.45); m.deck(0.001, 1, HX0, HX1, e, z, floor[0], floor[1]); m.deck(h, -1, HX0, HX1, e, z, ceil[0], ceil[1]);
    if (o.rib) for (let q = z - 0.12, i = 0; q > e; q -= o.every ?? 2.2, i++) { const w = o.ribW ?? 0.16; m.box(HX0, HX0 + w, 0, h, q - 0.12, q + 0.12, o.rib[0], o.rib[1], 'ld'); m.box(HX1 - w, HX1, 0, h, q - 0.12, q + 0.12, o.rib[0], o.rib[1], 'rd'); m.box(HX0 + w, HX1 - w, h - w, h, q - 0.12, q + 0.12, o.rib[0], o.rib[1], 'ulr'); }
  }
  doors: { g: THREE.Group; s: number }[] = [];
  /** the two leaves at the passage's end: thrown open when the camera leaves by them */
  door(h: number, skin: Skin = 'steeldoor', col = 0xffffff, lit = 0xffb060) {
    const w = HX1 - HX0, hh = Math.min(h, 2.5); if (h > hh) this.m.box(HX0, HX1, hh, h, END - 0.08, END, 'core', 0xb0a898); this.m.box(HX0, HX1, hh - 0.09, hh, END - 0.02, END + 0.06, 'metal', 0x8a8a80);
    for (const s of [-1, 1]) this.doors.push({ s, g: this.part((m) => { const a = s < 0 ? 0 : -w / 2, b = s < 0 ? w / 2 : 0; m.box(a, b, 0, hh - 0.09, -0.05, 0, skin, col); m.box(a + 0.06, b - 0.06, 0.12, 0.34, 0, 0.015, 'metal', 0xa8a898); const c = (a + b) / 2 + (s < 0 ? 0.18 : -0.18); m.box(c - 0.16, c + 0.16, 1.35, 1.8, 0, 0.012, 'metal', 0x8a8a80); m.box(c - 0.12, c + 0.12, 1.39, 1.76, 0.012, 0.016, 'lamp', lit); }, [s < 0 ? HX0 : HX1, 0, END]) });
  }
  /** the floor from the camera back to a depth, and a ceiling over it */
  slab(floor: [Skin, number], ceil: [Skin, number] | null, h: number, z0 = -9, holes: [number, number, number, number][] = []) { this.m.deck(0, 1, X0, 7, z0, 9, floor[0], floor[1], holes); if (ceil) this.m.deck(h, -1, X0, 7, z0, 9, ceil[0], ceil[1]); }
  /** the far wall of the rooms behind */
  far(z: number, bands: Bands, h: number, holes: [number, number, number, number][] = []) { this.m.wall('z', z, 1, X0, HX0, 0, h, bands, holes); }
  // ------------------------------------------------------------------ lights that are seen
  /** a fluorescent tube in its tray, along x or z */
  strip(x: number, y: number, z: number, l = 1.3, k = 2.2, color = 0xfff4dc, o: { axis?: 'x' | 'z'; tray?: number; r?: number; tag?: Lamp['tag']; hung?: number } = {}) {
    const { m } = this, X = (o.axis ?? 'x') === 'x', s = (w: number, h: number, d: number, dy: number, sk: 'metal' | 'lamp', c: number) => m.cb(x, y + dy, z, X ? w : d, h, X ? d : w, sk, c);
    s(l + 0.1, 0.05, 0.2, 0.05, 'metal', o.tray ?? 0xb8bcae); s(l + 0.1, 0.06, 0.05, 0.02, 'metal', o.tray ?? 0xb8bcae); if (o.hung) for (const q of [-0.4, 0.4]) m.rod([x + (X ? q * l : 0), y + 0.07, z + (X ? 0 : q * l)], [x + (X ? q * l : 0), y + o.hung, z + (X ? 0 : q * l)], 0.008, 'metal', 0x6a6a60, 4);
    const L = this.lamp({ at: [x, y - 0.06, z], color, k, r: o.r ?? 6.5, h: X ? [l / 2, 0, 0] : [0, 0, l / 2], tag: o.tag ?? 'tube' }); this.glowBox(L, x, y - 0.03, z, X ? l : 0.06, 0.05, X ? 0.06 : l, color, 3.2); return L;
  }
  /** something that glows as its lamp does */
  glowBox(L: Lamp, x: number, y: number, z: number, w: number, h: number, d: number, color: number, k = 2.5) { const mt = new THREE.MeshBasicMaterial({ color }), c = new THREE.Color(color); mt.userData.own = true; const me: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = new THREE.Mesh(new THREE.BoxGeometry(w, h, d) as THREE.BufferGeometry, mt); me.position.set(x, y, z); me.userData.raw = true; this.add(me); this.tick(() => { mt.color.copy(c).multiplyScalar(k * Math.max(0.05, L.lv)); }); return me; }
  /** a caged bulb, a pendant or a bulkhead lamp */
  bulb(x: number, y: number, z: number, k = 2, color = 0xffd08a, o: { shade?: number; cord?: number; r?: number; tag?: Lamp['tag']; size?: number; glow?: number; cage?: boolean } = {}) {
    const { b, m } = this, s = o.size ?? 1; if (o.cord) { m.rod([x, y + 0.1 * s, z], [x, y + o.cord, z], 0.009, 'cable', 0x2a2824, 5); }
    b.add('bakelite', prism(0.035 * s, 0.09 * s, 8), 0xffffff, at(x, y + 0.1 * s, z)); if (o.shade !== undefined) b.add('enamel', lathe([[0.035, 0.1], [0.08, 0.09], [0.24, -0.02], [0.245, -0.035], [0.225, -0.035], [0.07, 0.07], [0.03, 0.07]], 14), o.shade, at(x, y + 0.03 * s, z, 0, 0, 0, s));
    if (o.cage) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add('metal', tube([[x + Math.cos(a) * 0.04 * s, y + 0.07 * s, z + Math.sin(a) * 0.04 * s], [x + Math.cos(a) * 0.085 * s, y, z + Math.sin(a) * 0.085 * s], [x, y - 0.12 * s, z]], 0.006 * s, 6, 4), 0x8a8a80); }
    const L = this.lamp({ at: [x, y - 0.03, z], color, k, r: o.r ?? 4.5, tag: o.tag ?? 'prac' }); const g = this.glowBox(L, x, y, z, 0.075 * s, 0.1 * s, 0.075 * s, color, 3.4); g.geometry.dispose(); g.geometry = gem(0.045 * s, 8, 0.065 * s); this.halo(L, x, y, z + 0.05, (o.glow ?? 1) * 1.5 * s, color, 0.32); return L;
  }
  halo(L: Lamp, x: number, y: number, z: number, s: number, color: number, op = 0.35) { const g = glowCard(s, s, color, op), mt = g.material as THREE.MeshBasicMaterial; g.position.set(x, y, z); this.add(g); this.tick(() => { mt.opacity = op * Math.min(1.3, L.lv); }); return g; }
  /** light that falls through an opening, as a leaning sheet of dust */
  beam(a: V3, b: V3, w0: number, w1: number, color: number, op = 0.1, L?: Lamp) {
    const g = new THREE.BufferGeometry(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), p = [A.x - w0 / 2, A.y, A.z, A.x + w0 / 2, A.y, A.z, B.x + w1 / 2, B.y, B.z, B.x - w1 / 2, B.y, B.z]; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { c: { value: new THREE.Color(color) }, o: { value: op }, t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float o, t; void main(){ float e = smoothstep(0.0, 0.18, v.x) * smoothstep(1.0, 0.82, v.x), s = 0.7 + 0.3 * sin(v.x * 37.0 + sin(v.x * 11.0 + t * 0.25) * 2.0); gl_FragColor = vec4(c, o * e * s * pow(1.0 - v.y, 1.3)); }' }); mt.userData.own = true;
    const me = new THREE.Mesh(g, mt); me.renderOrder = 4; me.userData.raw = true; this.add(me); this.tick((_d, t) => { mt.uniforms.t.value = t; mt.uniforms.o.value = op * (L ? Math.min(1.4, L.lv) : this.k.lit); }); return me;
  }
  /** a pane with the sky, or a street lamp's fog, behind it */
  pane(x0: number, x1: number, y0: number, y1: number, z: number, color: number, k: number, o: { cols?: number; rows?: number; frame?: number; r?: number; tag?: Lamp['tag']; throw?: number } = {}) {
    const { m } = this, w = x1 - x0, h = y1 - y0, f = o.frame ?? 0x5a5f56, L = this.lamp({ at: [(x0 + x1) / 2, (y0 + y1) / 2 + 0.1, z + 0.35], color, k, r: o.r ?? 6, h: [w * 0.4, 0, 0], tag: o.tag ?? 'back' });
    this.glowBox(L, (x0 + x1) / 2, (y0 + y1) / 2, z - 0.02, w, h, 0.01, color, 1.25); for (let i = 0; i <= (o.cols ?? 3); i++) m.cb(x0 + (w * i) / (o.cols ?? 3), (y0 + y1) / 2, z + 0.02, i % (o.cols ?? 3) ? 0.035 : 0.08, h + 0.06, 0.06, 'metal', f); for (let i = 0; i <= (o.rows ?? 2); i++) m.cb((x0 + x1) / 2, y0 + (h * i) / (o.rows ?? 2), z + 0.02, w + 0.06, i % (o.rows ?? 2) ? 0.035 : 0.08, 0.06, 'metal', f);
    if (o.throw) this.beam([(x0 + x1) / 2, (y0 + y1) / 2 + h * 0.3, z + 0.05], [(x0 + x1) / 2 + 0.5, 0.05, z + o.throw], w * 0.95, w * 1.5, color, 0.12, L); return L;
  }
  // ------------------------------------------------------------------ what stands about
  crates(x: number, z: number, n = 3, s = 0.55, col = 0xd8b080) { const { m } = this; for (let i = 0; i < n; i++) { const a = s * this.r(0.8, 1.15), up = i >= 2 ? s * 0.98 : 0, px = x + (i % 2) * s * 1.12 + this.r(-0.05, 0.05) + (i >= 2 ? s * 0.3 : 0), pz = z + this.r(-0.1, 0.1); m.cb(px, up + a * 0.45, pz, a, a * 0.9, a * 0.9, 'planks', col); for (const e of [0.06, 0.84]) m.cb(px, up + a * e, pz, a + 0.03, 0.06, a * 0.9 + 0.03, 'planks', 0x8a6a44); for (const e of [-1, 1]) m.cb(px + e * (a / 2 - 0.03), up + a * 0.45, pz + a * 0.46, 0.06, a * 0.86, 0.02, 'planks', 0x8a6a44); } }
  rack(x: number, z: number, w = 1.2, h = 2.1, fill = 0.85, col = 0xa8a898, turn = false) {
    const { m } = this, d = 0.42, B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, s: Surf2, c: number) => (turn ? m.box(x + z0, x + z1, y0, y1, z + x0, z + x1, s, c) : m.box(x + x0, x + x1, y0, y1, z + z0, z + z1, s, c));
    for (const q of [0, w - 0.05]) for (const e of [0, d - 0.05]) B(q, q + 0.05, 0, h, e, e + 0.05, 'metal', col); for (let y = 0.12; y < h; y += 0.5) { B(0, w, y, y + 0.035, 0, d, 'metal', col); let q = 0.07; while (q < w - 0.22) { const bw = this.r(0.12, 0.34), bh = this.r(0.12, 0.4); if (this.r() < fill) { const c = this.pick([0xc8a06a, 0x7a8a6a, 0xb85a3a, 0x5a7a8a, 0xd8cca0, 0x8a8a84]); B(q, Math.min(w - 0.05, q + bw), y + 0.035, y + 0.035 + bh, 0.05, d - this.r(0.03, 0.12), this.pick(['paint', 'planks', 'metal', 'files'] as const), c); } q += bw + 0.03; } }
  }
  /** pipes along the wall behind, on brackets */
  pipeRun(z: number, y: number, col = 0xb0563c, n = 2) { const { m } = this; for (let i = 0; i < n; i++) { const r = 0.05 + (i % 2) * 0.035, yy = y - i * 0.24; m.pipe([[X0, yy, z], [HX0 - 0.1, yy, z]], r, 'metal', i % 2 ? 0x9aa494 : col); } for (let x = X0 + 0.7; x < HX0; x += 1.9) m.box(x - 0.025, x + 0.025, y - n * 0.24 + 0.1, y + 0.12, WALL, z + 0.1, 'metal', 0x5a5a50); }
  drums(x: number, z: number, n = 2, col = 0x4a7a8a) { for (let i = 0; i < n; i++) { const px = x + (i % 3) * 0.62 + this.r(-0.04, 0.04), pz = z + Math.floor(i / 3) * 0.6 + this.r(-0.08, 0.08), c = this.r() < 0.4 ? 0xb85a34 : col; this.b.add('paint', lathe([[0, 0], [0.28, 0], [0.29, 0.02], [0.28, 0.05], [0.28, 0.27], [0.3, 0.29], [0.28, 0.31], [0.28, 0.56], [0.3, 0.58], [0.28, 0.6], [0.28, 0.84], [0.29, 0.87], [0.27, 0.88], [0.26, 0.85], [0, 0.85]], 14), c, at(px, 0, pz, 0, this.r(3), 0)); } }
  cabinet(x: number, z: number, h = 1.35, col = 0x9aa09a, turn = 0) { this.b.add('paint', cbox(0.5, h, 0.55, 0.012), col, at(x, h / 2, z, 0, turn), { rep: 0.8 }); const n = Math.round(h / 0.33); for (let i = 0; i < n; i++) { const y = 0.05 + (i + 0.5) * ((h - 0.08) / n), c = Math.cos(turn), s = Math.sin(turn); this.b.add('paint', cbox(0.44, (h - 0.1) / n - 0.03, 0.03, 0.008), col, at(x + s * 0.28, y, z + c * 0.28, 0, turn), { rep: 0.8 }); this.b.add('chrome', cbox(0.12, 0.02, 0.03, 0.004), 0xffffff, at(x + s * 0.31, y + 0.05, z + c * 0.31, 0, turn)); } }
  /** things fallen on the floor: paper, tiles, chips of the wall */
  litter(x0: number, x1: number, z0: number, z1: number, n = 26, cols: number[] = [0xe8e0c8, 0xd8cca8, 0x9a927c, 0x6a6458]) { for (let i = 0; i < n; i++) { const p = this.r() < 0.55, x = this.r(x0, x1), z = this.r(z0, z1); if (p) this.b.add('enamel', cbox(this.r(0.09, 0.2), 0.004, this.r(0.12, 0.24), 0.001), this.pick(cols), at(x, 0.006 + i * 0.0003, z, this.r(-0.04, 0.04), this.r(3), this.r(-0.04, 0.04)), { rep: 0.4 }); else this.b.add('concrete', gem(this.r(0.015, 0.05), 5, this.r(0.015, 0.03)), this.pick(cols), at(x, 0.012, z, this.r(2), this.r(3), 0)); } }
  /** a wet place that holds the light */
  puddle(x: number, z: number, w: number, d: number, col = 0x2a2e2c) { const n = 11, g = new THREE.BufferGeometry(), p: number[] = [], R = Array.from({ length: n }, () => this.r(0.72, 1.05)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = (((i + 1) % n) / n) * Math.PI * 2; p.push(x, 0.004, z, x + Math.cos(b) * w * R[(i + 1) % n] * 0.5, 0.004, z + Math.sin(b) * d * R[(i + 1) % n] * 0.5, x + Math.cos(a) * w * R[i] * 0.5, 0.004, z + Math.sin(a) * d * R[i] * 0.5); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const c = new Float32Array(p.length).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const mt = new THREE.MeshStandardMaterial({ color: col, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.72 }); mt.userData.own = true; const m = new THREE.Mesh(g, mt); m.userData.flat = true; this.add(m); }
  /** cables hung in the near dark across the top of the picture */
  loops(n = 4, y = 3.0, z0 = 0.6, z1 = 2.8, col = 0x24221e) { for (let i = 0; i < n; i++) { const z = this.r(z0, z1); this.m.cord([-5.5, y + this.r(-0.1, 0.4), z], [this.r(0.5, 4.5), y + this.r(0, 0.5), z - this.r(0, 1.5)], this.r(0.25, 0.75), this.r(0.012, 0.03), col, 12); } }
  /** a shape that sometimes goes by at the far end of the passage */
  passer(z = -9, h = 1.8, every = 17, col = 0x0a0908) { const g = this.part((_m, b) => { b.add('sponge', cbox(0.34, h * 0.42, 0.22, 0.08, 0.15), col, at(0, h * 0.62, 0)); b.add('sponge', gem(0.1, 8, 0.14), col, at(0, h * 0.92, 0)); for (const e of [-1, 1]) b.add('sponge', cbox(0.11, h * 0.46, 0.13, 0.03), col, at(e * 0.09, h * 0.23, e * 0.09)); }, [HX0 - 1, 0, z]); g.visible = false; let w = every * this.r(0.3, 0.8), u = -1; this.tick((dt) => { if (u < 0) { w -= dt; if (w < 0) { u = 0; g.visible = true; } return; } u += dt * 0.42; g.position.x = HX0 - 0.4 + u * (HX1 - HX0 + 0.8); g.position.y = Math.abs(Math.sin(u * 13)) * 0.03; g.rotation.y = Math.PI / 2 + Math.sin(u * 13) * 0.08; if (u > 1) { u = -1; w = every * this.r(0.7, 1.5); g.visible = false; } }); }
}
type Surf2 = Skin | 'lamp';
