// WHAT CAN BE MADE (round 43): the things themselves, hung on the table's hooks (or tucked in the mat's pockets) and set
// swinging. The makeable ones are real; the ones that still want for something are the drawing of the thing. The one
// under the pointer comes off its hook and turns to be looked at.
import * as THREE from 'three';
import { allItemDefs, type Item } from '../../items/item';
import type { Player } from '../../entities/player';
import { itemModelPending, loadItemModel } from '../../items/glbModels';
import { Spring } from '../../build/bp/held';
import { makeItemObj, fitItemObj, standUp, type ItemObj } from '../fpKit';
import { listFor, partKey, type Entry, type Kind } from './kinds';
import type { SetUp } from './sets';
import { inkItem } from './work';
import { findsOf } from './find';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), BOX = 0.168;
/** several ways to the same thing: what sets this one apart is the material tied to it (a rag and the shirt it is torn from) */
function tell(e: Entry, others: Entry[]): string {
  const use = (q: Entry) => q.r.inputs.filter((i) => !i.keep), own = use(e).find((i) => !others.some((o) => o !== e && use(o).some((j) => j.item === i.item))) ?? use(e)[0]; if (!own) return '';
  return e.chk.picks.find((k) => k.inp === own)?.items[0]?.key ?? partKey(own.item, [], () => allItemDefs());
}
/** one thing hanging there */
export interface Prod { id: string; key: string; e: Entry | null; find: Item | null; o: ItemObj; g: THREE.Group; x: Spring; y: Spring; z: Spring; s: Spring; ry: Spring; rz: Spring; ok: boolean; ph: number; stale: boolean; tag: string }

export class Rack {
  readonly g = new THREE.Group(); prods: Prod[] = []; to = 0; private want = 0;
  constructor(private set: () => SetUp) {}
  /** fill it from what the unit knows and has: what hung there keeps its order, the makeable come first */
  fill(kind: Kind, p: Player, changed: () => void) {
    const r = this.set().rack, list: { id: string; key: string; e: Entry | null; find: Item | null; ok: boolean; tag: string }[] = kind === 'research'
      ? findsOf(p).map((it) => ({ id: 'f:' + it.key, key: it.key, e: null, find: it, ok: true, tag: '' }))
      : listFor(kind, p).slice(0, 60).map((e) => ({ id: e.r.key, key: e.r.outputs.find((o) => !o.item.startsWith('#'))?.item ?? '', e, find: null, ok: e.ok, tag: '' })).filter((l) => l.key);
    for (const l of list) if (l.e) { const same = list.filter((q) => q.key === l.key && q.e).map((q) => q.e!); if (same.length > 1) l.tag = tell(l.e, same); }
    const was = new Map(this.prods.map((q, i) => [q.id, i])), old = new Map(this.prods.map((q) => [q.id, q])); list.sort((a, b) => Number(b.ok) - Number(a.ok) || (was.get(a.id) ?? 99) - (was.get(b.id) ?? 99));
    this.prods = list.map((l) => {
      const q0 = old.get(l.id); if (q0 && q0.ok === l.ok && q0.tag === l.tag && !q0.stale) { old.delete(l.id); q0.e = l.e; q0.find = l.find; return q0; }
      const o = l.ok ? makeItemObj(l.key) : inkItem(l.key), g = new THREE.Group(), axis = r.lie ? V(0, 1, 0) : V(0, 0, 1); fitItemObj(o, 0, BOX, BOX, BOX, 2.6);
      // what stands on a foot hangs upright, tipped to show its top; the rest hangs by one end, its face out
      if (standUp(o)) { o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.35)); if (!r.lie) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.42)); }
      else { if (!r.lie) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, r.lie ? -0.55 : -0.42)); }
      const b = new THREE.Box3().setFromObject(o.outer), bw = b.max.x - b.min.x, bh = r.lie ? b.max.z - b.min.z : b.max.y - b.min.y, k = Math.min(2.4, (BOX + 0.05 * Math.min(1, Math.abs(bw - bh) / 0.08)) / Math.max(bw, bh, 0.01)); o.outer.scale.multiplyScalar(k); g.add(o.outer);
      if (l.tag) { const c = l.ok ? makeItemObj(l.tag) : inkItem(l.tag); fitItemObj(c, 0, 0.082, 0.082, 0.07, 2.6); if (!standUp(c) && !r.lie) c.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); c.outer.position.copy(r.lie ? V(0.062, 0.05, 0.052) : V(0.06, -0.058, 0.06)); g.add(c.outer); }
      if (l.ok) g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; }); this.g.add(g);
      const n = () => Math.random(), q: Prod = { ...l, o, g, ph: n() * 7, stale: false, ...(q0 ? { x: q0.x, y: q0.y, z: q0.z, s: q0.s, ry: q0.ry, rz: q0.rz } : { x: new Spring(NaN, 150, 15), y: new Spring(0.1 + n() * 0.1, 190, 9), z: new Spring(0, 200, 14), s: new Spring(0, 210, 13), ry: new Spring(0, 120, 9), rz: new Spring((n() - 0.5) * 0.9, 85, 4) }) };
      for (const k2 of [l.key, l.tag]) if (k2 && itemModelPending(k2)) void loadItemModel(k2).then((ok) => { if (ok) { q.stale = true; changed(); } }); return q;
    });
    for (const q of [...old.values()]) if (!this.prods.some((n) => n.g === q.g)) this.g.remove(q.g); this.page(0);
  }
  clear() { for (const q of this.prods) this.g.remove(q.g); this.prods = []; this.to = 0; }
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
      const c = Math.floor(i / r.ny) - this.want, row = i % r.ny, on = c >= 0 && c < r.nx && q !== sel, tx = (c + off - (r.nx - 1) / 2) * r.dx + (r.x ?? 0), h = q === hov && on; if (Number.isNaN(q.x.x)) { q.x.x = tx; q.s.x = -0.1 * i / 8; }
      q.x.to(tx, dt); q.z.to(h ? (r.lie ? 0.02 : 0.11) : 0, dt); q.y.to(h ? (r.lie ? 0.11 : 0.025) : 0, dt); q.s.to(on ? (h ? (q.ok ? 1.32 : 1.18) : small) : 0, dt); q.rz.to(0, dt); if (h) q.ry.x += dt * (q.ok ? 1.5 : 0.5); else { if (Math.abs(q.ry.x) > Math.PI) q.ry.x -= Math.PI * 2 * Math.round(q.ry.x / (Math.PI * 2)); q.ry.to(0, dt); }
      const sway = Math.sin(t * 1.3 + q.ph) * 0.03 * (r.lie ? 0 : 1); q.g.visible = q.s.x > 0.02; q.g.scale.setScalar(Math.max(0.001, q.s.x)); if (r.lie) { q.g.position.set(q.x.x, r.y + 0.03 + q.y.x, r.z + row * r.dy + q.z.x); q.g.rotation.set(h ? 0.35 : 0, q.ry.x, q.rz.x * 0.5); } else { q.g.position.set(q.x.x - q.rz.x * 0.05, r.y - row * r.dy + q.y.x, r.z + 0.035 + q.z.x); q.g.rotation.set(-0.12, q.ry.x, q.rz.x + sway); }
    });
  }
}
