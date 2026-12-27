// WHAT CAN BE MADE (round 43): the things themselves, hung on the table's hooks (or tucked in the mat's pockets) and set
// swinging. The makeable ones are real; the ones that still want for something hang there dark, unlit steel blue. The one
// under the pointer comes off its hook and turns to be looked at. A thing hangs there once however many ways there are
// to it (round 45): what it would be made from hangs at its side, the other ways tucked in behind, and it turns to them.
import * as THREE from 'three';
import { allItemDefs, type Item } from '../../items/item';
import type { Player } from '../../entities/player';
import { itemModelPending, loadItemModel } from '../../items/glbModels';
import { Spring } from '../../build/bp/held';
import { makeItemObj, fitItemObj, standUp, fpMat } from '../fpKit';
import { listFor, mended, partKey, type Entry, type Kind } from './kinds';
import type { SetUp } from './sets';
import { findsOf } from './find';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), BOX = 0.168;
/** several ways to the same thing: what sets this one apart is what fewest of the others use (a rag, and the shirt it is torn from) */
function tell(e: Entry, others: Entry[]): string {
  const uses = (q: Entry, m: string) => q.r.inputs.some((j) => j.item === m), n = (m: string) => others.filter((o) => uses(o, m)).length, l = e.r.inputs.filter((i) => i !== mended(e.r)).map((i) => ({ i, s: n(i.item) + (i.keep ? 0.5 : 0) + (i.fluid ? 0.25 : 0) })).sort((a, b) => a.s - b.s)[0]?.i; if (!l) return '';
  return e.chk.picks.find((k) => k.inp === l)?.items[0]?.key ?? partKey(l.item, [], () => allItemDefs());
}
/** what hangs close under a lamp, its paint held back by `k` so that it keeps its colours (the materials are shared out per tone) */
const toned = new Map<string, THREE.Material>();
export function tone(o: THREE.Object3D, k: number, tint = 0xffffff) {
  if (k >= 1 && tint === 0xffffff) return;
  o.traverse((n) => { const m = n as THREE.Mesh, a = m.material as THREE.MeshStandardMaterial; if (!m.isMesh || Array.isArray(a) || !a.color || a.userData.toned) return; const id = a.uuid + k + '_' + tint; let b = toned.get(id) as THREE.MeshStandardMaterial | undefined;
    if (!b) { b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.color.multiplyScalar(k).multiply(new THREE.Color(tint)); b.userData.toned = true; toned.set(id, b); } m.material = b; });
}
/** one thing hanging there, and the ways to it (`e` is the one it is turned to) */
export interface Prod { id: string; key: string; ways: Entry[]; e: Entry | null; find: Item | null; g: THREE.Group; src: THREE.Group; x: Spring; y: Spring; z: Spring; s: Spring; ry: Spring; rz: Spring; pop: Spring; wait: boolean; ok: boolean; ph: number; stale: boolean; sig: string }

export class Rack {
  readonly g = new THREE.Group(); prods: Prod[] = []; to = 0; private want = 0; private changed: () => void = () => undefined; private turned = new Map<string, { way: string; ok: boolean }>();
  constructor(private set: () => SetUp) {}
  /** fill it from what the unit knows and has: what hung there keeps its order, the makeable come first */
  fill(kind: Kind, p: Player, changed: () => void) {
    this.changed = changed; const list: { id: string; key: string; ways: Entry[]; e: Entry | null; find: Item | null; ok: boolean }[] = [];
    if (kind === 'research') for (const it of findsOf(p)) list.push({ id: 'f:' + it.key, key: it.key, ways: [], e: null, find: it, ok: true });
    else for (const e of listFor(kind, p)) { const m = mended(e.r), key = e.r.outputs.find((o) => !o.item.startsWith('#'))?.item ?? e.chk.picks.find((k) => k.inp === m)?.items[0]?.key; if (!key) continue; const l = list.find((q) => q.key === key); if (l) l.ways.push(e); else list.push({ id: key, key, ways: [e], e, find: null, ok: e.ok }); }
    // it stays turned to the way it was left at, until that way runs out and another is open
    for (const l of list) { const was = this.turned.get(l.id), w = was && l.ways.find((e) => e.r.key === was.way); if (w && (w.ok || !was.ok || !l.ways[0].ok)) l.e = w; if (l.e) { l.ok = l.e.ok; this.turned.set(l.id, { way: l.e.r.key, ok: l.e.ok }); } }
    const was = new Map(this.prods.map((q, i) => [q.id, i])), old = new Map(this.prods.map((q) => [q.id, q])), can = (l: { ways: Entry[]; ok: boolean }) => Number(l.ok || l.ways.some((e) => e.ok)); list.sort((a, b) => can(b) - can(a) || (was.get(a.id) ?? 99) - (was.get(b.id) ?? 99));
    this.prods = list.slice(0, 60).map((l) => {
      const n = Math.random, q = old.get(l.id) ?? { ...l, g: new THREE.Group(), src: new THREE.Group(), ph: n() * 7, wait: false, stale: false, sig: '', x: new Spring(NaN, 150, 15), y: new Spring(0.1 + n() * 0.1, 190, 9), z: new Spring(0, 200, 14), s: new Spring(0, 210, 13), ry: new Spring(0, 120, 9), rz: new Spring((n() - 0.5) * 0.9, 85, 4), pop: new Spring(1, 230, 11) };
      old.delete(l.id); Object.assign(q, l); if (!q.g.parent) this.g.add(q.g); this.dress(q); return q;
    });
    for (const q of old.values()) this.g.remove(q.g); this.page(0);
  }
  /** the thing itself, and at its side what it is made from: the way it is turned to in front, up to two more behind */
  private dress(q: Prod) {
    const r = this.set().rack, n = q.ways.length, i = q.e ? q.ways.indexOf(q.e) : 0, from = n > 1 || (q.e && mended(q.e.r)) ? [0, n > 1 ? 1 : 0, n > 2 ? n - 1 : 0].filter((d, j, a) => a.indexOf(d) === j).map((d) => q.ways[(i + d) % n]).map((e) => ({ key: tell(e, q.ways), ok: e.ok })).filter((f) => f.key) : [], sig = `${q.ok}|${from.map((f) => f.key + f.ok)}`;
    if (q.sig === sig && !q.stale) return; q.sig = sig; q.stale = false; q.g.clear(); q.src.clear(); const many = from.length > 0;
    // what is not in from the disk yet is not hung up as a stand-in: it hops onto its hook when it lands
    const later = (key: string) => { const w = itemModelPending(key); if (w) void loadItemModel(key).then(() => { q.stale = true; this.changed(); }); return w; }; q.wait = later(q.key);
    const hang = (key: string, ok: boolean, box: number, max: number, side = false) => {
      const o = makeItemObj(key, fpMat()), axis = r.lie ? V(0, 1, 0) : V(0, 0, 1); fitItemObj(o, 0, box, box, box, 2.6);
      // what stands on a foot hangs upright, tipped to show its top; the rest hangs by one end, its face out
      if (standUp(o)) { o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.35)); if (!r.lie) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.42)); else if (side) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.25)); } // (on the mat a bottle lies down)
      else { if (!r.lie) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, r.lie ? -0.55 : -0.42)); }
      const b = new THREE.Box3().setFromObject(o.outer), bw = b.max.x - b.min.x, bh = r.lie ? b.max.z - b.min.z : b.max.y - b.min.y; o.outer.scale.multiplyScalar(Math.min(max, (box + box * 0.3 * Math.min(1, Math.abs(bw - bh) / (box * 0.48))) / Math.max(bw, bh, 0.01)));
      if (ok) { o.outer.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; }); tone(o.outer, r.tone ?? 0.8); } else tone(o.outer, 0.3, 0xa8c0d4); return o.outer;
    };
    const B = r.box ?? BOX, o = hang(q.key, q.ok, many ? B * 0.86 : B, 2.4); if (many) o.position.copy(r.lie ? V(-0.026, 0, -0.016) : V(-0.026, 0.016, 0)); q.g.add(o);
    from.forEach((f, j) => { if (later(f.key)) return; const c = hang(f.key, f.ok, (j ? 0.066 : 0.1) * (r.lie ? 0.86 : 1), 3, true); c.position.copy(j === 1 ? V(0.034, 0.05, -0.03) : j === 2 ? V(-0.05, -0.014, -0.03) : V()); if (r.lie) c.position.set(c.position.x, c.position.z + 0.02, -c.position.y); q.src.add(c); });
    q.src.position.copy(this.beside(r.lie)); if (many) q.g.add(q.src);
  }
  private beside(lie?: boolean) { return lie ? V(0.062, 0.045, 0.056) : V(0.062, -0.054, 0.062); }
  /** turn it to its next way (or the one before): the thing goes round, what it is made from is changed over */
  turn(q: Prod, d = 1) {
    const n = q.ways.length; if (n < 2 || !q.e) return false; q.e = q.ways[(q.ways.indexOf(q.e) + d + n) % n]; q.ok = q.e.ok; this.turned.set(q.id, { way: q.e.r.key, ok: q.ok }); this.dress(q);
    q.pop.x = 0.25; q.pop.v = 3; q.ry.x -= Math.PI * 2 * Math.sign(d); q.rz.v += d * 2.5; q.y.v += 0.5; return true;
  }
  /** is the pointer on what hangs at its side? */
  onSrc(q: Prod, x: number, y: number, scr: (w: THREE.Vector3) => { x: number; y: number }) { if (q.ways.length < 2) return false; const s = scr(q.src.getWorldPosition(_v)); return Math.hypot(s.x - x, s.y - y) < 44 * (innerHeight / 720); }
  clear() { for (const q of this.prods) this.g.remove(q.g); this.prods = []; this.to = 0; this.turned.clear(); }
  get cols() { return Math.ceil(this.prods.length / this.set().rack.ny); }
  /** on by `d` columns; true if it moved */
  page(d: number) { const m = Math.max(0, this.cols - this.set().rack.nx), t = Math.max(0, Math.min(m, this.to + d)); if (t === this.to) return false; this.to = t; for (const q of this.prods) q.rz.v += -d * (1.5 + Math.random() * 2); return true; }
  /** bring this one into view */
  see(q: Prod) { const r = this.set().rack, c = Math.floor(this.prods.indexOf(q) / r.ny); if (c < this.to) this.page(c - this.to); else if (c >= this.to + r.nx) this.page(c - this.to - r.nx + 1); }
  shake(k: number) { for (const q of this.prods) { q.rz.v += (Math.random() - 0.5) * 9 * k; q.y.v += Math.random() * 0.4 * k; } }
  /** the thing nearest to a point of the screen (0..1), as `scr` projects it */
  at(x: number, y: number, scr: (w: THREE.Vector3) => { x: number; y: number }): Prod | null {
    let best: Prod | null = null, bd = 62 * (innerHeight / 720); for (const q of this.prods) { if (q.s.x < 0.6) continue; const s = scr(q.g.getWorldPosition(_v)), d = Math.hypot(s.x - x, (s.y - y) * 1.0); if (d < bd) { bd = d; best = q; } } return best;
  }
  update(t: number, dt: number, hov: Prod | null, sel: Prod | null, small: number) {
    const r = this.set().rack, off = Math.max(0, Math.floor((r.nx - this.cols) / 2)); this.want = this.to;
    this.prods.forEach((q, i) => {
      const c = Math.floor(i / r.ny) - this.want, row = i % r.ny, on = c >= 0 && c < r.nx && q !== sel && !q.wait, tx = (c + off - (r.nx - 1) / 2) * r.dx + (r.x ?? 0), h = q === hov && on; if (Number.isNaN(q.x.x)) { q.x.x = tx; q.s.x = -0.1 * i / 8; }
      q.x.to(tx, dt); q.z.to(h ? (r.lie ? 0.02 : 0.11) : 0, dt); q.y.to(h ? (r.lie ? 0.11 : 0.025) : 0, dt); q.s.to(on ? (h ? (q.ok ? 1.32 : 1.18) : small) : 0, dt); q.rz.to(0, dt); if (h && q.ways.length < 2) q.ry.x += dt * (q.ok ? 1.5 : 0.5); else { if (Math.abs(q.ry.x) > Math.PI) q.ry.x -= Math.PI * 2 * Math.round(q.ry.x / (Math.PI * 2)); q.ry.to(0, dt); }
      q.pop.to(h ? 1.22 : 1, dt); if (q.ways.length > 1) { q.src.scale.setScalar(Math.max(0.01, q.pop.x)); q.src.rotation[r.lie ? 'y' : 'z'] = (1 - Math.min(1, q.pop.x)) * 2.2 + Math.sin(t * 1.7 + q.ph) * 0.05; }
      const sway = Math.sin(t * 1.3 + q.ph) * 0.03 * (r.lie ? 0 : 1); q.g.visible = q.s.x > 0.02; q.g.scale.setScalar(Math.max(0.001, q.s.x)); if (r.lie) { q.g.position.set(q.x.x, r.y + 0.03 + q.y.x, r.z + row * r.dy + q.z.x); q.g.rotation.set(h ? 0.35 : 0, q.ry.x, q.rz.x * 0.5); } else { q.g.position.set(q.x.x - q.rz.x * 0.05, r.y - row * r.dy + q.y.x, r.z + 0.035 + q.z.x); q.g.rotation.set(-0.12, q.ry.x, q.rz.x + sway); }
    });
  }
}
