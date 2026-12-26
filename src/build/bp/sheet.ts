// THE DRAFTING SHEET (round 43): the chosen piece's own page, let down beside the tray from a wooden rail. Over the
// paper hangs the piece itself, taken apart along its joints and slowly turning, each part on its own dash line with a
// screw waiting on it, its height and width ruled off in the margins; bring the pointer to it and it closes up. Under it
// what it is called, what it does for you in one plain line, its real numbers (src/build/bp/does.ts) and what it takes,
// as the real things with have / need. Lives in the tray's layer (screen pixels, 720 tall); the words are the page's.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { makeItemObj, fpMat, stout } from '../../craft/fpKit';
import { mrtSafe } from '../../scan/sweep';
import { mxIcon, type IconKind } from '../../ui/machine/decor';
import type { Piece } from '../pieces';
import { pieceGeo, edgesOf, leafy, leafMat } from './model';
import { partsOf } from './parts';
import { Spring } from './held';
import { doesLine, factsOf, type Fact } from './does';

export interface SheetCost { key: string; have: number; need: number; give?: boolean }
export interface SheetView { pc: Piece | null; pre: string; cost: SheetCost[] }
const W = 286, HT = 404, X = 976, Y = 92, CX = W / 2, CY = 128, /** the eye's distance from the layer, in its own units */ EYE = 360 / Math.tan(Math.PI / 12), ROWS = 44, NAVY = 0x17386e;

/** the page: heavy cream stock, a blue rule, a border, the marks of hands and mugs */
function page(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), k = 1; c.width = W * k; c.height = HT * k; const g = c.getContext('2d')!; g.fillStyle = '#efe3c2'; g.fillRect(0, 0, W, HT); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5200; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(120,88,40,.07)' : 'rgba(255,252,236,.16)'; g.fillRect((r() * W) | 0, (r() * HT) | 0, 2, 2); }
  for (const [x, y, q] of [[250, 30, 70], [20, 370, 80], [200, 390, 50]]) { const a = g.createRadialGradient(x, y, 4, x, y, q); a.addColorStop(0, 'rgba(150,104,44,.22)'); a.addColorStop(1, 'rgba(150,104,44,0)'); g.fillStyle = a; g.fillRect(0, 0, W, HT); }
  for (let x = 20; x < W - 12; x += 10) { g.fillStyle = (x - 20) % 50 ? 'rgba(66,120,190,.16)' : 'rgba(56,108,182,.38)'; g.fillRect(x, 14, 2, 224); } for (let y = 18; y < 238; y += 10) { g.fillStyle = (y - 18) % 50 ? 'rgba(66,120,190,.16)' : 'rgba(56,108,182,.38)'; g.fillRect(14, y, W - 28, 2); }
  g.fillStyle = '#17386e'; const box = (x: number, y: number, w: number, h: number, t = 2) => { g.fillRect(x, y, w, t); g.fillRect(x, y + h - t, w, t); g.fillRect(x, y, t, h); g.fillRect(x + w - t, y, t, h); }; box(8, 10, W - 16, HT - 26); box(12, 14, W - 24, 226); g.fillRect(12, 338, W - 24, 2);
  // a mug's ring, a thumb, two creases, a torn corner taped over
  g.strokeStyle = 'rgba(120,72,28,.34)'; g.lineWidth = 4; g.beginPath(); g.arc(236, 306, 26, 0.4, 5.6); g.stroke(); g.fillStyle = 'rgba(80,58,34,.12)'; for (let i = 0; i < 6; i++) g.fillRect(26 + i * 4, 300 + ((i * 7) % 5), 2, 16);
  for (const y of [136, 270]) { g.fillStyle = 'rgba(255,255,244,.5)'; g.fillRect(0, y, W, 2); g.fillStyle = 'rgba(96,70,32,.22)'; g.fillRect(0, y + 2, W, 2); } g.fillStyle = 'rgba(255,255,244,.35)'; g.fillRect(142, 0, 2, HT); g.fillStyle = 'rgba(96,70,32,.16)'; g.fillRect(144, 0, 2, HT);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}
const HEART = ['..aa...aa..', '.abba.abba.', 'abccbabbbba', 'abcbbbbbbda', 'abbbbbbbbda', '.abbbbbbda.', '..abbbbda..', '...abbda...', '....ada....', '.....a.....'], SHIELD = ['aaaaaaaaaaa', 'abbbbacccca', 'abeebaccdca', 'abebbaccdca', 'abbbbaccdca', 'accccabbbba', 'accdcabbbba', '.accdabbba.', '..accabba..', '...acaba...', '....aaa....'];
const PAL: Record<string, Record<string, string>> = { heart: { a: '#4a0f16', b: '#d2323a', c: '#ffb0a0', d: '#8c1c28' }, shield: { a: '#1c2430', b: '#9aa8b4', c: '#5c6c7c', d: '#3c4856', e: '#e8f0f4' }, rest: { a: '#3a2414', b: '#8a5a2c', c: '#f4ecd8', d: '#c84038', e: '#8c2428', f: '#cfc4a8' } };
const BED = ['a..........', 'ab.........', 'ab.........', 'abccc......', 'abcccdddddd', 'abfffdddddd', 'abeeeeeeeed', 'abbbbbbbbba', 'ab.......ba', 'a.........a'];
/** a fact's icon: the kit's own small models, two of them drawn here */
function icon(k: Fact['icon']): HTMLCanvasElement | null {
  const art = ({ heart: HEART, shield: SHIELD, rest: BED } as Record<string, string[]>)[k]; if (!art) return mxIcon((k === 'reach' ? 'compass' : k) as IconKind, 24); const c = document.createElement('canvas'); c.width = art[0].length; c.height = art.length; const g = c.getContext('2d')!; art.forEach((row, y) => { for (let x = 0; x < c.width; x++) { const p = PAL[k][row[x]]; if (p) { g.fillStyle = p; g.fillRect(x, y, 1, 1); } } }); c.className = 'bp-px'; return c;
}

export class Draft {
  readonly g = new THREE.Group(); private paper!: THREE.Mesh; private pos!: THREE.BufferAttribute; private col!: THREE.BufferAttribute; private roll!: THREE.Mesh; private model = new THREE.Group(); private el: HTMLDivElement; private out = new Spring(0, 60, 11); private ex = new Spring(0, 70, 9); private pop = new Spring(1, 200, 13); private sway = new Spring(0, 40, 3.2);
  private parts: { m: THREE.Mesh; c: THREE.Vector3; d: THREE.Vector3; bolt: THREE.Object3D | null }[] = []; private dash: THREE.LineSegments | null = null; private dims: THREE.LineSegments; private key = ''; private sig = ''; private t = 0; private yaw = 0.7; private scale = 1; private whole = 1; private items: { key: string; g: THREE.Group; r: number; x: number }[] = []; private want = false;
  constructor(ui: HTMLElement) {
    const t = page(), geo = new THREE.PlaneGeometry(W, HT, 1, ROWS); geo.translate(W / 2, -HT / 2, 0); geo.setAttribute('color', (this.col = new THREE.BufferAttribute(new Float32Array((ROWS + 1) * 6).fill(1), 3))); this.pos = geo.getAttribute('position') as THREE.BufferAttribute;
    this.paper = new THREE.Mesh(geo, mrtSafe(new THREE.MeshBasicMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false }))); this.paper.frustumCulled = false;
    const mb = new ModelBuilder(); mb.box(W / 2, 0, 4, W + 26, 11, 11, 'wood_dark', { uvScale: 0.04 }); for (const x of [-15, W + 15]) mb.cylinderX(x, 5.5, 4, 8, 7, 10, 'metal_brass'); for (const x of [40, W - 40]) { mb.box(x, -7, 9, 20, 22, 4, 'metal_brass', { uvScale: 0.05 }); mb.cylinderZ(x, 3, 12, 4, 4, 8, 'metal_dark'); } this.roll = new THREE.Mesh(mb.build(), fpMat());
    this.dims = new THREE.LineSegments(new THREE.BufferGeometry(), mrtSafe(new THREE.LineBasicMaterial({ color: NAVY, toneMapped: false }))); this.dims.position.z = 2; this.g.add(this.paper, this.roll, this.dims, this.model); this.g.position.set(X, -Y, 0); this.g.visible = false;
    this.el = document.createElement('div'); this.el.className = 'bp-sheet'; this.el.innerHTML = '<i class="h"></i><i class="w"></i><b></b><p></p><div class="f"></div>'; ui.appendChild(this.el);
  }
  show(on: boolean) { this.want = on; if (on) { this.sig = ''; } }
  hide() { this.g.visible = false; this.el.style.opacity = '0'; this.out.x = this.out.v = 0; this.sig = ''; }
  /** the page curls round a roll at its foot; what is still on the roll follows it down */
  private curl(u: number) {
    const L = Math.max(4, u * (HT - 14)), R = 6 + 9 * (1 - u); for (let i = 0; i <= ROWS; i++) {
      const s = (i / ROWS) * HT; let y = -s, z = 0, sh = 1; if (s > L) { const a = Math.min((s - L) / R, Math.PI * 5), r = R * (1 + a * 0.02); y = -L - Math.sin(a) * r; z = (1 - Math.cos(a)) * r; sh = 0.72 + 0.28 * Math.cos(a); } else { const e = Math.max(0, 1 - (L - s) / 26); z = e * e * 5; sh = 1 - e * 0.1 + Math.sin(s * 0.018 + this.t * 0.8) * 0.012; }
      for (const j of [0, 1]) { this.pos.setY(i * 2 + j, y); this.pos.setZ(i * 2 + j, z); const c = sh * (j ? 0.96 : 1); this.col.setXYZ(i * 2 + j, c, c, c * (0.97 + 0.03 * sh)); }
    } this.pos.needsUpdate = this.col.needsUpdate = true;
  }
  private load(pc: Piece) {
    this.key = pc.key; this.model.clear(); this.parts = []; const g = pieceGeo(pc); if (!g) return; const box = g.boundingBox!, size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), list = partsOf(pc.key, () => g, pc.kind === 'obj' ? 12 : 10), d3 = size.length();
    const navy = mrtSafe(new THREE.LineBasicMaterial({ color: 0x1b2f52, toneMapped: false }));
    for (const [i, p] of list.entries()) {
      const m = new THREE.Mesh(p.geo, leafy(pc) ? leafMat() : fpMat()), c = p.c.clone().sub(mid); m.add(new THREE.LineSegments(edgesOf(p.geo, 34, leafy(pc)), navy)); const d = c.clone(); d.y *= 1.35; if (d.length() < d3 * 0.04) d.set(0, d3 * 0.12, 0); d.multiplyScalar(0.62).addScaledVector(d.clone().normalize(), d3 * 0.06);
      let bolt: THREE.Object3D | null = null; if (i < 7) { const b = makeItemObj('screws', fpMat()); b.outer.scale.setScalar(d3 * 0.5); b.outer.rotation.set(i, i * 2, 0.4); bolt = b.outer; this.model.add(bolt); } this.model.add(m); this.parts.push({ m, c: p.c.clone(), d, bolt });
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.length * 6 * 6), 3)); this.dash = new THREE.LineSegments(dg, mrtSafe(new THREE.LineBasicMaterial({ color: 0x3c6cb4, toneMapped: false }))); this.dash.frustumCulled = false; this.model.add(this.dash); this.model.userData.mid = mid; 
    // as big as the frame lets it be, apart (scale) and closed up (whole)
    let vy = 0.01, vh = 0.01; for (const q of this.parts) { const n = q.c.clone().sub(mid).add(q.d), b = q.m.geometry.boundingBox!; vy = Math.max(vy, Math.abs(n.y) + (b.max.y - b.min.y) / 2); vh = Math.max(vh, Math.hypot(n.x, n.z) + Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2); }
    this.scale = Math.min(98 / (vy + vh * 0.32), 104 / vh); this.whole = Math.min(92 / (size.y / 2 + Math.hypot(size.x, size.z) * 0.2), 98 / (Math.hypot(size.x, size.z) / 2)); this.ex.x = 0; this.ex.v = 0; this.pop.x = 0.2;
    // its height and width ruled off in the margins, each with its ticks
    const h = Math.min(176, size.y * this.whole + 14), w = Math.min(196, Math.max(size.x, size.z) * this.whole + 14), v: number[] = [], ln = (a: number, b: number, c: number, d: number) => v.push(a, -b, 0, c, -d, 0), y0 = CY - h / 2, x0 = CX - w / 2 + 6;
    ln(24, y0, 24, y0 + h); for (const y of [y0, y0 + h]) { ln(18, y, 30, y); ln(20, y + 4, 28, y - 4); } ln(x0, 226, x0 + w, 226); for (const x of [x0, x0 + w]) { ln(x, 220, x, 232); ln(x - 4, 230, x + 4, 222); } this.dims.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const [H, B] = this.el.querySelectorAll('i'); H.textContent = size.y.toFixed(1); B.textContent = Math.max(size.x, size.z).toFixed(1); H.style.top = `${CY}px`; B.style.left = `${x0 + w / 2}px`;
  }
  private write(v: SheetView, k: number) {
    const pc = v.pc!, sig = pc.key + v.pre + v.cost.map((c) => c.key + c.have + '/' + c.need + (c.give ? 1 : 0)).join() + k.toFixed(2); if (sig === this.sig) return; const fresh = !this.sig.startsWith(pc.key + v.pre); this.sig = sig;
    const el = this.el, F = el.querySelector('.f') as HTMLElement; if (fresh) { el.querySelector('b')!.textContent = v.pre + pc.name; el.querySelector('p')!.textContent = doesLine(pc); F.textContent = ''; for (const f of factsOf(pc)) { const s = document.createElement('span'), c = icon(f.icon); if (c) s.appendChild(c); s.append(f.text); if (f.bad) s.className = 'bad'; F.appendChild(s); } }
    el.querySelectorAll('u').forEach((e) => e.remove()); for (const q of this.items) this.g.remove(q.g); this.items = []; const n = v.cost.length, gap = Math.min(76, 262 / Math.max(1, n));
    v.cost.forEach((c, i) => {
      const o = makeItemObj(c.key, fpMat()), g = new THREE.Group(); stout(o.outer); const b = new THREE.Box3().setFromObject(o.outer); o.outer.position.sub(b.getCenter(new THREE.Vector3())); g.add(o.outer); const r = b.getSize(new THREE.Vector3()).length() / 2 || 0.1; const x = CX + (i - (n - 1) / 2) * gap; g.scale.setScalar(23 / r); this.g.add(g); this.items.push({ key: c.key, g, r, x });
      const u = document.createElement('u'); u.textContent = c.give ? `+${c.need}` : `${Math.min(99, c.have)}/${c.need}`; u.className = c.give ? 'give' : c.have < c.need ? 'no' : ''; u.style.left = `${x}px`; el.appendChild(u);
    });
  }
  /** put a thing at a spot of the page as the eye sees it, however far it stands off the paper */
  private stand(o: THREE.Object3D, x: number, y: number, z: number, x0: number, cx: number) { const f = (EYE - z) / EYE; o.position.set(cx + (x0 + x - cx) * f - x0, -(360 + (Y + y - 360) * f - Y), z); }
  /** px, py = the pointer in the layer's own units */
  update(dt: number, v: SheetView, px: number, py: number, k: number, W0: number) {
    const on = this.want && !!v.pc, u = Math.max(0, Math.min(1, this.out.to(on ? 1 : 0, dt))); this.g.visible = u > 0.02; this.el.style.opacity = u > 0.9 ? '1' : '0'; if (!this.g.visible) return; this.t += dt; const x = Math.max(X, W0 - W - 22);
    if (v.pc) { if (v.pc.key !== this.key) { this.load(v.pc); this.sway.v += 0.35; } this.write(v, k); } this.curl(u); this.g.position.x = x; this.g.rotation.z = this.sway.to(0, dt) * 0.06; const over = px > x && px < x + W && py > Y && py < Y + 240;
    // the drawing: apart, together under the pointer, turning all the while
    const e = this.ex.to(u > 0.75 ? (over ? 0 : 0.86 + Math.sin(this.t * 0.8) * 0.14) : 0, dt), s = this.pop.to(1, dt) * (this.whole + (this.scale - this.whole) * Math.min(1, Math.max(0, e))); this.yaw += dt * (over ? 0.05 : 0.42) + (over ? (0.7 + ((px - x) / W - 0.5) * 3 - this.yaw) * Math.min(1, dt * 7) : 0); if (!over) this.yaw %= Math.PI * 2;
    const mid = this.model.userData.mid as THREE.Vector3 | undefined; if (!mid) return; this.model.visible = u > 0.5; this.stand(this.model, CX + 4, CY, 110, x, W0 / 2); this.model.scale.setScalar(Math.max(0.001, s)); this.model.rotation.set(0.44, this.yaw, 0, 'XYZ'); const a = this.dash!.geometry.getAttribute('position') as THREE.BufferAttribute; let j = 0;
    for (const p of this.parts) {
      p.m.position.copy(mid).negate().addScaledVector(p.d, e); const c = p.c.clone().sub(mid), n = c.clone().addScaledVector(p.d, e); for (let q = 0; q < 6; q++) { const f0 = q / 6, f1 = f0 + 0.09; a.setXYZ(j++, c.x + (n.x - c.x) * f0, c.y + (n.y - c.y) * f0, c.z + (n.z - c.z) * f0); a.setXYZ(j++, c.x + (n.x - c.x) * f1, c.y + (n.y - c.y) * f1, c.z + (n.z - c.z) * f1); }
      if (p.bolt) { p.bolt.visible = e > 0.3; p.bolt.position.copy(c).lerp(n, 0.5); }
    } a.needsUpdate = true;
    for (const [i, q] of this.items.entries()) { q.g.rotation.set(0.6, -0.5 + Math.sin(this.t + i) * 0.3, 0); this.stand(q.g, q.x, 352 + Math.sin(this.t * 1.8 + i) * 1.5, 34, x, W0 / 2); }
    this.el.style.transform = `translate(${Math.round(x * k)}px, ${Math.round(Y * k)}px) scale(${k})`;
  }
  /** the pointer is over the page: clicks do not fall through to the floor */
  hit(px: number, py: number, W0: number) { const x = Math.max(X, W0 - W - 22); return this.g.visible && this.out.x > 0.6 && px > x && px < x + W && py > Y && py < Y + HT; }
}
