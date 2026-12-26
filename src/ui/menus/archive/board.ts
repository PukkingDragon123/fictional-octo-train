// THE BOARD (round 43, 49): everything the skill tree shows, as things in the round before a level of the Backrooms. Three
// pictures laid over one another by one renderer: the level (./level.ts), before it the great wheel that turns, faint; all
// that is solid, brought down to the look of the crafted items (./pix.ts); and, sharp on top, letters, paper and the
// viewer's tube (layer 1). One unit is one pixel of a 1280 by 720 picture.
//   board.g     everything, x right and y up from the top left corner      board.k     how many real pixels one is
//   board.at(x, y, z, group)     stands a group at z where it is seen at x, y in its true size
import * as THREE from 'three';
import { atlas } from '../../../gfx/atlas';
import { itemModelPending, loadItemModel } from '../../../items/glbModels';
import { makeItemMesh } from '../../../items/itemMeshes';
import { FacetBuilder, at, cbox, lathe, prism, tube, gem } from '../monitor/props';
import type { FMats } from '../scene/pixtex';
import { loadProp } from '../props/glb';
import { nodeU, webTree, type NodeU } from './webmat';
import { CLOCK, POINTER, RAMP, Type } from './type';
import { LevelView } from './level';
import { Pix } from './pix';

const EXT = import.meta.env.VITE_SANDBOXED ? '.glb.txt' : '.glb', B = import.meta.env.BASE_URL, FOV = 30, TAN = Math.tan((FOV * Math.PI) / 360);
export type Thing = 'coin' | 'flask' | 'pin' | 'switch' | 'nail' | 'door';
/** something that hangs on the board: `size` pixels high, round its own middle; it turns, hops and leans when told */
export class Piece {
  readonly g = new THREE.Group(); readonly in = new THREE.Group(); readonly u: NodeU = nodeU(); arm: THREE.Object3D | null = null; hot = 0; spin = 0; private v = 0; private a = 0; yaw = 0; private hop = 0; private hv = 0; dead = false;
  constructor(readonly size: number) { this.g.add(this.in); }
  put(o: THREE.Object3D, rot: [number, number, number] = [0.12, -0.45, 0], own = false) { const t = new THREE.Group(); t.add(o); t.rotation.set(...rot); t.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(t), c = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()), k = this.size / Math.max(z.y, z.x * 0.9, 1e-3); t.scale.setScalar(k); t.position.set(-c.x * k, -c.y * k, -c.z * k); this.in.add(t); webTree(o, this.u); if (own) this.g.userData.own = true; return this; }
  jump(v = 1) { this.hv = 190 * v; this.v += 9 * v; }
  tick(dt: number, t: number, hot: boolean, seed = 0) { this.hot += ((hot ? 1 : 0) - this.hot) * (1 - Math.exp(-10 * dt)); this.v += (-this.a * 60 - this.v * 3.4) * dt; this.a += this.v * dt; this.hop += this.hv * dt; this.hv -= 1500 * dt; if (this.hop < 0) { this.hop = 0; this.hv *= -0.35; if (Math.abs(this.hv) < 24) this.hv = 0; } this.yaw += this.spin * dt; this.in.rotation.set(Math.sin(t * 0.9 + seed) * 0.05, this.yaw + Math.sin(t * 0.7 + seed * 2) * 0.22 + this.hot * Math.sin(t * 5) * 0.5 + this.a, 0); this.in.position.y = this.hop * (this.size / 60) + Math.sin(t * 1.1 + seed) * 0.8; this.in.scale.setScalar(1 + this.hot * 0.12); }
  dispose() { this.dead = true; this.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (this.g.userData.own) m.geometry.dispose(); for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (q.userData.own) q.dispose(); }); this.g.removeFromParent(); }
}
export class Board {
  readonly cv = document.createElement('canvas'); readonly r: THREE.WebGLRenderer | null = null; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(FOV, 1, 10, 4000); readonly g = new THREE.Group(); k = 1; W = 1280; H = 720; private ro: ResizeObserver; px = 0; py = 0; private ex = 0; private ey = 0; onSize?: () => void; t = 0; readonly level = new LevelView(); readonly pix = new Pix(); /** what turns behind the tree, in the board's own units */ readonly back = new THREE.Scene(); shake = 0; private d = 1; private lost = 0;
  constructor(readonly host: HTMLElement, readonly mats: FMats, readonly low: boolean) {
    this.cv.className = 'arc-bd'; host.append(this.cv); this.scene.add(this.g); try { const r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: false, powerPreference: 'default' }); r.outputColorSpace = THREE.SRGBColorSpace; r.setPixelRatio(low ? 1 : Math.min(2, devicePixelRatio || 1)); r.info.autoReset = true; this.r = r; } catch (e) { console.warn('[archive] board', e); } this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
  }
  private size() { const w = this.host.clientWidth || 1280, h = this.host.clientHeight || 720; this.k = Math.max(0.42, Math.min(w / 1280, h / 720)); this.W = w / this.k; this.H = h / this.k; const r = this.r; if (r) { r.setSize(w, h, false); const W = this.cv.width, H = this.cv.height, q = Math.max(1, Math.floor(this.k * r.getPixelRatio() + 0.01)); this.pix.size(Math.ceil(W / q), Math.ceil(H / q)); const m = Math.max(1, Math.round(H / 720)); this.level.size(Math.ceil(W / m), Math.ceil(H / m)); } const c = this.cam; c.aspect = w / h; const d = (this.d = this.H / 2 / TAN); c.position.set(this.W / 2, -this.H / 2, d); c.near = d * 0.35; c.far = d * 1.7; c.updateProjectionMatrix(); this.onSize?.(); }
  /** how much nearer things at z seem */
  near(z: number) { return this.d / (this.d - z); }
  at(x: number, y: number, z: number, g: THREE.Object3D, k = 1) { const n = this.near(z); g.position.set(this.W / 2 + (x - this.W / 2) / n, -this.H / 2 + (y + this.H / 2) / n, z); g.scale.setScalar(k / n); return g; }
  /** the shaders of everything it may show, before it is needed */
  warm() { const g = new THREE.Group(), t = new Type({ px: 1, ramp: RAMP.gold }).say('a'); g.add(t); this.scene.add(g); this.cam.layers.enableAll(); try { this.r?.compile(this.scene, this.cam); } catch { /* compiled when first seen */ } g.removeFromParent(); t.dispose(); }
  render(dt: number) {
    this.t += dt; CLOCK.value = this.t; this.ex += (this.px - this.ex) * (1 - Math.exp(-5 * dt)); this.ey += (this.py - this.ey) * (1 - Math.exp(-5 * dt)); const c = this.cam, r = this.r; POINTER.value.set((this.px * this.W) / 2, (this.py * this.H) / 2, 110); this.shake = Math.max(0, this.shake - dt * 1.7); const s = Math.round(this.shake * this.shake * 7 * Math.sin(this.t * 83)), q = Math.round(this.shake * this.shake * 6 * Math.sin(this.t * 97)); c.position.set(this.W / 2 + s, -this.H / 2 + q, this.d); if (!r || r.getContext().isContextLost()) { this.lost++; return; }
    this.level.render(r, dt, this.px, this.py); this.scene.updateMatrixWorld(); this.pix.render(r, this.scene, c, this.back, this.level.tex); r.setRenderTarget(null); r.autoClear = false; r.clearDepth(); c.layers.set(1); r.render(this.scene, c); c.layers.enableAll();
  }
  /** an item, or a thing of the board's own */
  piece(k: Thing | (string & {}), size: number): Piece {
    const p = new Piece(size); if (k === 'door') { loadProp(`${B}models/tree/exitdoor${EXT}`, this.low).then((m) => { if (!p.dead) p.put(m, [0.05, -0.5, 0]); }).catch(() => undefined); return p; }
    const b = new FacetBuilder(); if (THINGS[k as Thing]) { const arm = THINGS[k as Thing](b), g = b.build(this.mats, { cast: false }); if (arm) { const a = arm.b.build(this.mats, { cast: false }); a.position.set(...arm.at); g.add(a); p.arm = a; } p.put(g, k === 'coin' ? [0, -0.35, 0] : k === 'switch' ? [0.1, -0.55, 0] : [0.12, -0.3, 0], true); if (k === 'flask') p.u.uGlow.value.setRGB(0.05, 0.22, 0.09); return p; }
    const put = () => { const m = makeItemMesh(k); if (m && !p.dead) p.put(plain(m.geometry), [0.35, -0.6, 0], true); }; if (itemModelPending(k)) void loadItemModel(k).then(put); else put(); return p;
  }
  dispose() { this.ro.disconnect(); this.level.dispose(); this.pix.dispose(); this.r?.dispose(); this.r?.forceContextLoss(); this.cv.remove(); }
}
/** a game model in colours of its own, a few to a facet: the board has its own renderer and never loads the world's great atlas */
const PLAIN = new THREE.MeshLambertMaterial({ vertexColors: true });
function plain(src: THREE.BufferGeometry): THREE.Mesh {
  const g = src.index ? src.toNonIndexed() : src.clone(), im = atlas().texture.image as unknown as { data: Uint8Array; width: number; height: number }, D = im.data, W = im.width, H = im.height, uv = g.getAttribute('uv'), at4 = g.getAttribute('aAtlas'), c0 = g.getAttribute('color'), n = uv.count, C = new Float32Array(n * 3), lin = (v: number) => Math.pow(v / 255, 2.2), fr = (v: number) => v - Math.floor(v);
  for (let i = 0; i + 2 < n; i += 3) for (let j = 0; j < 3; j++) { let r = 0, q = 0, b = 0; for (const w of [0.72, 0.45]) { const o = (1 - w) / 2, m = (f: (k: number) => number) => f(i + j) * w + f(i + ((j + 1) % 3)) * o + f(i + ((j + 2) % 3)) * o, x = Math.min(W - 1, Math.floor((at4.getX(i) + fr(m((k) => uv.getX(k))) * at4.getZ(i)) * W)), y = Math.min(H - 1, Math.floor((at4.getY(i) + (1 - fr(m((k) => uv.getY(k)))) * at4.getW(i)) * H)), e = (y * W + x) * 4; r += lin(D[e]) / 2; q += lin(D[e + 1]) / 2; b += lin(D[e + 2]) / 2; } const k = i + j, lift = 0.035; C[k * 3] = r * c0.getX(k) + lift; C[k * 3 + 1] = q * c0.getY(k) + lift; C[k * 3 + 2] = b * c0.getZ(k) + lift * 0.9; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', g.getAttribute('position')); o.setAttribute('normal', g.getAttribute('normal')); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); return new THREE.Mesh(o, PLAIN);
}
type Arm = { b: FacetBuilder; at: [number, number, number] } | void;
const P = Math.PI;
const THINGS: Record<Exclude<Thing, 'door'>, (b: FacetBuilder) => Arm> = {
  // the Institute's money: a thick coin, milled, its rim proud, a star of the building's plan struck in it
  coin(b) { b.add('brass', lathe([[0, -0.07], [0.44, -0.07], [0.5, -0.045], [0.5, 0.045], [0.44, 0.07], [0.41, 0.05], [0, 0.05]], 26), 0xffc850, at(0, 0, 0, P / 2)); for (let i = 0; i < 26; i++) { const a = (i / 26) * P * 2; b.add('brass', cbox(0.05, 0.03, 0.1, 0.006), 0xe0a030, at(Math.cos(a) * 0.495, Math.sin(a) * 0.495, 0, 0, 0, a + P / 2)); } for (const s of [1, -1]) { b.add('brass', cbox(0.12, 0.46, 0.04, 0.012), 0xffe090, at(0, 0, 0.06 * s)); b.add('brass', cbox(0.26, 0.08, 0.04, 0.012), 0xffe090, at(0, -0.2, 0.06 * s)); b.add('brass', cbox(0.16, 0.08, 0.04, 0.012), 0xffe090, at(-0.06, 0.16, 0.06 * s, 0, 0, 0.6)); } },
  // what research comes in: a flask of the green stuff, lit from inside, its cork, its label
  flask(b) { b.add('lamp', lathe([[0, 0.05], [0.36, 0.05], [0.38, 0.1], [0.25, 0.42], [0, 0.42]], 16), 0x4ae07a); b.add('glass', lathe([[0, 0], [0.4, 0], [0.43, 0.05], [0.42, 0.12], [0.13, 0.66], [0.13, 0.86], [0.18, 0.9], [0.13, 0.93], [0, 0.93]], 18), 0xd8fff0); b.add('chrome', lathe([[0.15, 0.86], [0.2, 0.885], [0.15, 0.91]], 16), 0xe8fff4); b.add('wood', prism(0.115, 0.18, 9), 0xc88a50, at(0, 0.98, 0)); b.add('enamel', cbox(0.3, 0.16, 0.03, 0.01), 0xfff6dc, at(0, 0.22, 0.34, -0.38)); b.add('paint', cbox(0.2, 0.03, 0.03, 0.004), 0x2a7a4a, at(0, 0.24, 0.35, -0.38)); b.add('paint', cbox(0.14, 0.03, 0.03, 0.004), 0x2a7a4a, at(-0.03, 0.18, 0.375, -0.38)); for (const [x, y, r] of [[0.1, 0.3, 0.03], [-0.14, 0.16, 0.022], [0.02, 0.38, 0.018]]) b.add('lamp', gem(r, 7), 0xe0ffe0, at(x, y, 0.25)); },
  pin(b) { b.add('paint', gem(0.24, 14), 0xf0402c, at(0, 0.72, 0)); b.add('enamel', gem(0.05, 8), 0xfff0e8, at(-0.09, 0.81, 0.17)); b.add('paint', prism(0.12, 0.09, 12), 0xc02c1c, at(0, 0.47, 0)); b.add('chrome', prism(0.035, 0.46, 8), 0xe8ecec, at(0, 0.22, 0)); },
  nail(b) { b.add('metal', lathe([[0, 0.1], [0.3, 0.08], [0.42, 0], [0.3, -0.05], [0, -0.05]], 10), 0xb8b0a0, at(0, 0, 0, P / 2)); b.add('metal', prism(0.12, 0.8, 7), 0x8a8478, at(0, 0, -0.4, P / 2)); },
  // the switch that is thrown to open a node: a slate, copper jaws, a blade with a red grip
  switch(b) {
    b.add('bakelite', cbox(0.56, 1.0, 0.1, 0.03), 0x3a342c); b.add('brass', cbox(0.48, 0.9, 0.03, 0.012), 0xb88a3a, at(0, 0, 0.04)); b.add('bakelite', cbox(0.42, 0.84, 0.04, 0.012), 0x221e1a, at(0, 0, 0.05)); for (const [x, y] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]]) b.add('brass', gem(0.03, 7), 0xffd880, at(x, y, 0.07)); for (const y of [0.28, -0.3]) for (const x of [-0.11, 0.11]) { b.add('copper', cbox(0.03, 0.13, 0.16, 0.008), 0xf0a060, at(x - 0.028, y, 0.13)); b.add('copper', cbox(0.03, 0.13, 0.16, 0.008), 0xf0a060, at(x + 0.028, y, 0.13)); b.add('copper', cbox(0.13, 0.17, 0.035, 0.008), 0xd08040, at(x, y, 0.08)); }
    b.add('rubber', tube([[-0.11, 0.36, 0.08], [-0.14, 0.52, 0.12], [-0.3, 0.6, 0.02]], 0.028, 10, 7, false), 0xd83a24); b.add('rubber', tube([[0.11, -0.4, 0.08], [0.16, -0.54, 0.1], [0.34, -0.58, 0.02]], 0.028, 10, 7, false), 0x2a2a28); const a = new FacetBuilder(); for (const x of [-0.11, 0.11]) a.add('copper', cbox(0.022, 0.66, 0.075, 0.006), 0xffb878, at(x, 0.3, 0)); a.add('bakelite', cbox(0.32, 0.075, 0.09, 0.02), 0x2a241e, at(0, 0.6, 0)); a.add('metal', prism(0.03, 0.14, 8), 0xc8c0b0, at(0, 0.68, 0)); a.add('rubber', lathe([[0, 0], [0.075, 0], [0.09, 0.06], [0.075, 0.2], [0.095, 0.28], [0.06, 0.33], [0, 0.33]], 12), 0xf04028, at(0, 0.73, 0)); return { b: a, at: [0, -0.3, 0.17] };
  },
};
