// THE TRAY (round 43): every piece the unit can put up, as real little models floating over the hotbar on springs, under
// eleven emblems for the shelves (tools/blender/emb_*.py). They bob, jostle when the wheel turns, lean toward the pointer
// and leap when picked. A piece the pack cannot pay for sinks and goes to ink; one the Archive opens next is a bare
// outline. The shelf in focus has its name under its emblem; everything about the picked piece is on its drafting sheet
// (src/build/bp/sheet.ts). Drawn in the overlay scene in screen pixels (720 units tall), the words in Alagard (tray.css).
import * as THREE from 'three';
import { G } from '../../game/G';
import { fpGroup, fpClaim, fpRelease, fpOwner, fpCamera } from '../../fp/fp';
import { ModelBuilder } from '../../gfx/modelBuilder';
import { worldMaterial } from '../../gfx/materials';
import { blBuild, hasBlModel } from '../../items/glbModels';
import { makeItemObj, fpMat } from '../../craft/fpKit';
import { CATS, type Piece, type PieceCat } from '../pieces';
import { pieceGeo, edgesOf, leafy, leafMat, leafInk } from './model';
import { Spring } from './held';
import { Draft, type SheetView } from './sheet';
import './tray.css';

export const CAT_NAME: Record<PieceCat, string> = { walls: 'Walls', floors: 'Floors', power: 'Power', light: 'Light', storage: 'Storage', tables: 'Tables', comfort: 'Comfort', kitchen: 'Kitchen', farm: 'Farm', defence: 'Defence', decor: 'Decor' };
export type PieceState = 'ok' | 'poor' | 'next';
export interface TrayView { cat: PieceCat; sel: string; list: { pc: Piece; st: PieceState }[]; cats: Set<PieceCat>; demolish: boolean; sheet: SheetView }
export type TrayHit = { kind: 'cat'; cat: PieceCat } | { kind: 'piece'; key: string } | { kind: 'hammer' } | { kind: 'sheet' };

const H = 720, FOV_D = 2;
/** white line and pale blue wash: how a thing looks when it is only drawn */
let inkM: THREE.MeshLambertMaterial | null = null, lineM: THREE.LineBasicMaterial, faintM: THREE.LineBasicMaterial;
function inks() {
  if (!inkM) {
    const w = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); w.needsUpdate = true;
    inkM = worldMaterial({ noVis: true, noFog: true, noGrid: true, bldTag: 'trayInk' } as never) as THREE.MeshLambertMaterial; inkM.map = w; inkM.color.setHex(0x3f78c8);
    lineM = new THREE.LineBasicMaterial({ color: 0xe8f4ff, toneMapped: false }); faintM = new THREE.LineBasicMaterial({ color: 0xa8d0ff, transparent: true, opacity: 0.5, toneMapped: false });
  }
}
const edges = new Map<string, THREE.EdgesGeometry>();
const edgeGeo = (pc: Piece, g: THREE.BufferGeometry) => { let e = edges.get(pc.key); if (!e) edges.set(pc.key, (e = edgesOf(g, 28, leafy(pc)))); return e; };

/** one floating thing: its springs are in screen units */
class Thing {
  g = new THREE.Group(); in = new THREE.Group(); x: Spring; y: Spring; s = new Spring(0, 210, 15); rx = new Spring(0, 120, 9); ry = new Spring(0, 120, 9); rz = new Spring(0, 90, 6);
  r = 1; ph = Math.random() * 7; st = ''; mesh: THREE.Mesh | null = null; w = 0; vis = 0;
  constructor(x: number, y: number) { this.x = new Spring(x, 130, 13); this.y = new Spring(y, 150, 12); this.g.add(this.in); }
  /** centre a geometry in it and note its size */
  fit(b: THREE.Box3) { const c = b.getCenter(new THREE.Vector3()); this.r = b.getSize(new THREE.Vector3()).length() / 2; this.in.position.copy(c).negate(); }
  /** the size it draws at, given how many units across it should look */
  pose(dt: number, tx: number, ty: number, size: number, px: number, py: number, t: number, o: { yaw?: number; pitch?: number; lean?: number; bob?: number; flip?: number } = {}) {
    this.x.to(tx, dt); this.y.to(ty + Math.sin(t * 1.9 + this.ph) * (o.bob ?? 3), dt); this.s.to(size, dt);
    const dx = px - this.x.x, dy = py - this.y.x, near = Math.exp(-Math.hypot(dx, dy) / 190), L = o.lean ?? 1;
    this.ry.to((o.yaw ?? -0.62) + THREE.MathUtils.clamp(dx / 160, -1, 1) * 0.55 * near * L + Math.sin(t * 0.9 + this.ph) * 0.07, dt); this.rx.to((o.pitch ?? 0.46) + THREE.MathUtils.clamp(dy / 160, -1, 1) * 0.4 * near * L, dt); this.rz.to(THREE.MathUtils.clamp(-this.x.v / 900, -0.4, 0.4), dt);
    this.w = Math.max(0, this.s.x); this.g.visible = this.w > 1.5; if (!this.g.visible) return;
    this.g.position.set(this.x.x, -this.y.x, 0); this.g.scale.setScalar(this.w / (2 * this.r)); this.g.rotation.set(this.rx.x, this.ry.x, this.rz.x, 'ZXY');
  }
  hit(x: number, y: number, k = 0.5) { return this.w > 14 && Math.hypot(x - this.x.x, y - this.y.x) < Math.max(18, this.w * k); }
}

export class Tray {
  shown = false; private root: THREE.Group | null = null; private hold = new THREE.Group(); private embs = new Map<PieceCat, Thing>(); private things = new Map<string, Thing>(); private draft!: Draft;
  private ham!: Thing; private ui!: HTMLDivElement; private nameEl!: HTMLDivElement; private t = 0; private scroll = new Spring(0, 120, 14); private hov: TrayHit | null = null; private lastCat: PieceCat | null = null; private lastSel = ''; private up = new Spring(0, 90, 12); private no = 0;

  private build() {
    if (this.root) return; inks(); const g = (this.root = fpGroup('tray')); g.matrixAutoUpdate = false;
    g.add(new THREE.HemisphereLight(0xe8f2ff, 0xa8b8d0, 3.2)); const d = new THREE.DirectionalLight(0xfff0d0, 3.6); d.position.set(-0.6, 1, 0.9); g.add(d, d.target); const b = new THREE.DirectionalLight(0xb8dcff, 1.6); b.position.set(0.9, 0.2, 0.5); g.add(b, b.target);
    g.add(this.hold);
    CATS.forEach((c) => { const t = new Thing(this.W / 2, H + 60); this.embs.set(c, t); this.hold.add(t.g); });
    this.ham = new Thing(this.W / 2 + 300, H + 60); const o = makeItemObj('sledgehammer', fpMat()); if (o.mesh) { this.ham.in.add(o.outer); this.ham.fit(new THREE.Box3().setFromObject(o.outer)); } this.hold.add(this.ham.g);
    const u = (this.ui = document.createElement('div')); u.className = 'bp-ui'; u.innerHTML = '<div class="bp-name"></div>'; document.body.appendChild(u); this.nameEl = u.firstChild as HTMLDivElement; this.draft = new Draft(u); this.hold.add(this.draft.g);
  }
  private get W() { return (window.innerWidth / window.innerHeight) * H; }
  private get k() { return window.innerHeight / H; }
  /** an emblem's model comes in from the network; try until it is here */
  private emblem(c: PieceCat, t: Thing) {
    if (t.mesh || !hasBlModel('emb_' + c)) { if (!t.mesh) { const mb = new ModelBuilder(); blBuild(mb, 'emb_' + c); } return; }
    const mb = new ModelBuilder(); blBuild(mb, 'emb_' + c, 'main'); if (hasBlModel('emb_' + c, 'glow')) blBuild(mb, 'emb_' + c, 'glow', 0.75);
    const geo = mb.build(); t.mesh = new THREE.Mesh(geo, fpMat()); t.in.add(t.mesh); t.fit(geo.boundingBox!);
  }

  show(on: boolean) {
    if (on === this.shown) return; this.shown = on; if (on) { this.build(); fpClaim('tray', 0, { cinematic: 'none' }); this.up.x = 0; this.lastCat = null; }
    else { fpRelease('tray'); this.hov = null; this.plain(); this.draft?.hide(); }
    this.draft?.show(on);
    this.ui?.classList.toggle('on', on);
  }
  /** the overlay's own dark line again */
  private lit = false;
  private plain() { if (!this.lit) return; this.lit = false; G.pr.overlayEdge.set(0.035, 0.03, 0.024, 0.85); G.pr.overlayFilm = 1; G.pr.overlayLit = false; }
  /** nothing doing: the piece shakes its head */
  refuse() { this.no = 0.4; const t = this.things.get(this.lastSel); if (t) { t.rz.v += 6; t.y.v += 90; } }
  /** picked: it jumps */
  leap(key: string) { const t = this.things.get(key); if (t) { t.y.v -= 520; t.ry.v += 14; t.s.v += 260; } }
  hit(x: number, y: number): TrayHit | null {
    if (!this.shown || fpOwner() !== 'tray') return null; const X = x / this.k, Y = y / this.k;
    if (this.draft.hit(X, Y, this.W)) return { kind: 'sheet' }; if (this.ham.hit(X, Y)) return { kind: 'hammer' };
    for (const [c, t] of this.embs) if (t.hit(X, Y, 0.55)) return { kind: 'cat', cat: c };
    let best: TrayHit | null = null, bd = 1e9; for (const [k, t] of this.things) { const d = Math.hypot(X - t.x.x, Y - t.y.x); if (t.vis && t.hit(X, Y) && d < bd) { bd = d; best = { kind: 'piece', key: k }; } } return best;
  }

  private stock(v: TrayView) {
    const want = new Set(v.list.map((l) => l.pc.key)), cat = this.lastCat !== v.cat;
    for (const [k, t] of this.things) if (!want.has(k)) { this.hold.remove(t.g); this.things.delete(k); }
    v.list.forEach((l, i) => {
      let t = this.things.get(l.pc.key);
      if (!t) { t = new Thing(this.W / 2 + (i - v.list.length / 2) * 30, H + 30); t.y.v = -260 - Math.random() * 220; t.x.v = (Math.random() - 0.5) * 300; this.things.set(l.pc.key, t); this.hold.add(t.g); }
      if (t.st === l.st) return; const g = pieceGeo(l.pc); if (!g) return; t.st = l.st; t.in.clear(); t.fit(g.boundingBox!);
      if (l.st !== 'next') t.in.add((t.mesh = new THREE.Mesh(g, l.st === 'ok' ? (leafy(l.pc) ? leafMat() : fpMat()) : leafy(l.pc) ? leafInk() : inkM!))); if (l.st !== 'ok') t.in.add(new THREE.LineSegments(edgeGeo(l.pc, g), l.st === 'poor' ? lineM : faintM));
    });
    if (cat) { this.lastCat = v.cat; this.scroll.x = v.list.findIndex((l) => l.pc.key === v.sel); this.scroll.v = 0; }
  }
  update(dt: number, v: TrayView) {
    if (!this.shown) return; const mine = fpOwner() === 'tray'; if (!mine && !fpOwner()) fpClaim('tray', 0, { cinematic: 'none' }); this.ui.classList.toggle('on', mine); if (!mine || !this.root) { this.plain(); return; }
    this.lit = true; G.pr.overlayEdge.set(0.86, 0.94, 1, 1); G.pr.overlayFilm = 0.35; G.pr.overlayLit = true; this.t += dt; dt = Math.min(dt, 0.05); const inp = G.input, px = inp.mouseX / this.k, py = inp.mouseY / this.k, W = this.W, cx = W / 2;
    // the layer sits square to the overlay camera, one unit a 720th of the screen
    const cam = fpCamera(); cam.updateMatrixWorld(); const u = (2 * Math.tan((cam.fov * Math.PI) / 360) * FOV_D) / H; this.root.matrix.copy(cam.matrixWorld); this.root.matrixWorldNeedsUpdate = true;
    this.hold.position.set(-cx * u, (H / 2) * u, -FOV_D); this.hold.scale.setScalar(u);
    this.stock(v); this.hov = this.hit(inp.mouseX, inp.mouseY); this.draft.update(dt, v.sheet, px, py, this.k, W); this.no = Math.max(0, this.no - dt);
    const inside = py > 452 && Math.abs(px - cx) < 470, up = this.up.to(inside ? 1 : 0.72, dt), t = this.t;
    // the emblems, a shallow arc over the hotbar
    const cs = CATS.filter((c) => v.cats.has(c)), gap = Math.min(66, 700 / cs.length); let named: PieceCat = v.cat; if (this.hov?.kind === 'cat') named = this.hov.cat;
    for (const c of CATS) {
      const e = this.embs.get(c)!, i = cs.indexOf(c); this.emblem(c, e); const on = c === v.cat, hot = this.hov?.kind === 'cat' && this.hov.cat === c;
      const x = cx + (i - (cs.length - 1) / 2) * gap, y = 592 + ((x - cx) / 330) ** 2 * 22; e.pose(dt, i < 0 ? cx : x, i < 0 ? H + 60 : y - (on ? 9 : 0) - (hot ? 6 : 0), i < 0 ? 0 : on ? 88 : hot ? 80 : 62, px, py, t, { bob: on ? 2 : 1.4, yaw: on ? -0.5 + Math.sin(t * 1.3) * 0.35 : -0.55, pitch: 0.34 });
    }
    { const x = cx + ((cs.length - 1) / 2) * gap + 68, hot = this.hov?.kind === 'hammer'; this.ham.pose(dt, x, 606 - (v.demolish ? 14 : 0), v.demolish ? 104 : hot ? 84 : 70, px, py, t, { yaw: v.demolish ? Math.sin(t * 5) * 0.5 : -0.5, pitch: 1.05, bob: 1.6 }); }
    { const e = this.embs.get(named)!; if (this.nameEl.textContent !== CAT_NAME[named]) { this.nameEl.textContent = CAT_NAME[named]; this.nameEl.classList.remove('pop'); void this.nameEl.offsetWidth; this.nameEl.classList.add('pop'); } this.nameEl.style.transform = `translate(-50%, 0) translate(${Math.round(e.x.x * this.k)}px, ${Math.round((e.y.x + 33) * this.k)}px)`; }
    // the pieces: the picked one in the middle, the rest falling away along the arc
    const si = Math.max(0, v.list.findIndex((l) => l.pc.key === v.sel)); if (v.sel !== this.lastSel) { if (this.lastSel) for (const q of this.things.values()) { q.y.v -= 60 + Math.random() * 120; q.rz.v += (Math.random() - 0.5) * 7; } this.lastSel = v.sel; } const sc = this.scroll.to(si, dt);
    // a short shelf stands still, spread round the middle; a long one turns under the picked piece
    const N = v.list.length, step = Math.min(92, 1010 / Math.max(1, N)), wide = N <= 13, mid = wide ? (N - 1) / 2 : sc; 
    v.list.forEach((l, i) => {
      const q = this.things.get(l.pc.key)!, o = i - mid, rel = i - si, x = cx + o * step + (v.demolish ? 0 : Math.sign(rel) * 16), far = wide ? 1 : Math.max(0, Math.min(1, 6.4 - Math.abs(o))), on = i === si && !v.demolish, hot = this.hov?.kind === 'piece' && this.hov.key === l.pc.key && !on;
      // a hovered one shoulders its neighbours aside
      const hv = this.hov?.kind === 'piece' ? v.list.findIndex((z) => this.hov!.kind === 'piece' && z.pc.key === (this.hov as { key: string }).key) : -1, push = hv >= 0 && hv !== i && Math.abs(hv - i) === 1 ? Math.sign(i - hv) * 9 : 0;
      const sulk = l.st === 'poor' && !on, size = (on ? 128 : hot ? 104 : Math.min(84, step * 1.05)) * (0.7 + 0.3 * up) * far * (sulk && !on ? 0.86 : 1) * (v.demolish ? 0.7 : 1); q.vis = far;
      const y = 508 + ((x - cx) / 420) ** 2 * 40 + (1 - up) * 14 - (on ? 14 : 0) - (hot ? 12 : 0) + (sulk ? 9 : 0) + (v.demolish ? 24 : 0);
      q.pose(dt, x + push + (on ? Math.sin(t * 70) * this.no * 14 : 0), y, size, px, py, t, { bob: sulk ? 1.2 : on ? 4 : 3, yaw: on && !sulk ? -0.62 + Math.sin(t * 0.7) * 0.5 : -0.62, pitch: sulk ? 0.66 : 0.46, lean: sulk ? 0.4 : 1 });
    });
  }
}
