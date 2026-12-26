// THE RESEARCH TABLE (round 43): an unknown find is taken apart by hand to learn what it teaches. The lens goes where the
// pointer goes; under it the seams glint; a press there lets that part go, into the tray. When it is all in pieces the
// notebook fills by itself. A find teaches the schematics that name it (stores.ts discoverFrom); one that teaches none
// is worth a research point or two, once for each kind of thing.
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import type { Player } from '../../entities/player';
import { itemDef, type Item } from '../../items/item';
import { createItem } from '../../items/factory';
import { itemGeometry } from '../../items/itemMeshes';
import { allRecipes, recipe } from '../../items/recipes';
import { storeItems, storeOf, takeFromStore, discoverFrom, teachesPiece } from '../stores';
import { grantResearch } from '../../game/research';
import { partsOf } from '../../build/bp/parts';
import { makeItemObj, fitItemObj, fpMat, clamp01 } from '../fpKit';
import { Act, type Ctx } from './acts';

type P = Player & { knownRecipes?: Set<string> };
const ODD = /^(anomalous|anomaly|specimen|sample)$/;
/** what a find is still good for: schematics it would teach, or points for the notebook (0 = nothing left in it) */
export function worth(p: P, key: string): { teach: string[]; rp: number } {
  const known = p.knownRecipes, teach = allRecipes().filter((r) => r.learned && !known?.has(r.key) && r.discover?.includes(key)).map((r) => r.outputs[0]?.item ?? ''), d = itemDef(key), odd = d.cat === 'anomaly' || (d.tags || []).some((t) => ODD.test(t));
  if (teachesPiece(key)) teach.push('');
  return { teach, rp: known?.has('res:' + key) ? 0 : odd ? 2 : teach.length ? 1 : 0 };
}
/** the finds in reach, one of each kind */
export function findsOf(p: P): Item[] {
  const seen = new Set<string>(), out: Item[] = [];
  for (const it of [...p.allItems().filter((i) => !p.isWorn(i)), ...storeItems(p)]) { if (seen.has(it.key)) continue; seen.add(it.key); const w = worth(p, it.key); if (w.teach.length || w.rp) out.push(it); }
  return out;
}
/** it is in pieces: what was learned from it, and what can be used again */
export function learnFrom(p: P, it: Item): { rp: number; back: Item[]; taught: boolean } {
  const w = worth(p, it.key), key = it.key; if (!p.containerOf(it) && storeOf(p, it)) takeFromStore(p, it); else p.removeItem(it);
  const back: Item[] = []; for (const o of recipe('strip_' + key)?.outputs ?? []) if (!o.item.startsWith('#') && !o.fluid) for (let i = 0; i < Math.max(1, Math.floor((o.count ?? 1) / 2)); i++) { const n = createItem(o.item); p.inv.add(n); back.push(n); }
  (p.knownRecipes ??= new Set()).add('res:' + key); if (w.rp) grantResearch(w.rp, 'the research table'); if (w.teach.length) discoverFrom(key, 'strip');
  bus.emit('inventoryChanged', p); bus.emit('researchedFind', p, key); G.missions?.set?.('craft:research'); return { rp: w.rp, back, taught: w.teach.length > 0 };
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V();
export class TakeApart extends Act {
  private parts: { m: THREE.Mesh; c: THREE.Vector3; at: THREE.Vector3; r: number; v: THREE.Vector3 | null; seam: THREE.Mesh | null; rest: boolean }[] = []; private lens = new THREE.Group(); private keep: [THREE.Object3D, THREE.Vector3, THREE.Object3D][] = []; private lp = V(0.1, 0.2, 0.05); private left = 3; private n = 3; private outT = 0; private shake = 0; private mid!: THREE.Object3D;
  constructor() { super('pry'); }
  begin(c: Ctx) {
    this.g.position.copy(c.at); const o = makeItemObj(c.main, fpMat()), g = itemGeometry(c.main); fitItemObj(o, 0, 0.3, 0.3, 0.24, 4); this.g.add(o.outer); const b = new THREE.Box3().setFromObject(o.outer); o.outer.position.y -= b.min.y + 0.045;
    if (g && o.mesh) { this.mid = o.mesh.parent!; const ps = partsOf('item:' + c.main, () => itemGeometry(c.main), 11); if (ps.length > 1) o.mesh.visible = false; this.g.updateWorldMatrix(true, true); for (const p of ps) { const q = new THREE.Mesh(p.geo, fpMat()); q.position.copy(o.mesh.position); q.castShadow = q.receiveShadow = true; q.visible = ps.length > 1; this.mid.add(q); this.parts.push({ m: q, c: p.c.clone().add(q.position), at: V(), r: p.r, v: null, seam: null, rest: false }); } }
    else this.mid = o.outer;
    this.n = this.left = Math.max(1, Math.min(3, this.parts.length)); const s = this.mid.getWorldScale(_a).x || 1;
    // the seams: on the highest parts, spread over it
    const pick = this.parts.slice().sort((a, q) => q.c.y - a.c.y).slice(0, this.n); pick.forEach((p, i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.0125), new THREE.MeshBasicMaterial({ color: 0xbff6ff, toneMapped: false })); p.seam = m; p.at.copy(this.g.worldToLocal(this.mid.localToWorld(p.c.clone()))).add(_a.set((i - 1) * 0.045, 0.03 + (p.r * s) * 0.3, 0.02 + (i % 2) * 0.03)); m.position.copy(p.at); this.g.add(m); });
    for (const k of ['head', 'set_lens_glow']) { const h = c.set.part[k]; if (h) { this.keep.push([h, h.position.clone(), h.parent!]); h.position.set(0, 0, 0); this.lens.add(h); } } this.lens.scale.setScalar(1.35); this.g.add(this.lens);
  }
  step(c: Ctx) {
    this.t += c.dt; const show = !c.taken, want = show ? _a.set(Math.sin(this.t * 1.1) * 0.1, 0.17, 0.05 + Math.cos(this.t * 1.7) * 0.05) : _a.set(c.p.x - c.at.x, 0.17, c.p.z - c.at.z + 0.05); this.lp.lerp(want, 1 - Math.exp(-14 * c.dt)); this.lens.position.copy(this.lp); this.shake = Math.max(0, this.shake - c.dt * 4);
    let hot: TakeApart['parts'][number] | null = null; for (const p of this.parts) { if (!p.seam) continue; const d = Math.hypot(p.at.x - this.lp.x, p.at.z - (this.lp.z - 0.05)), near = clamp01(1.5 - d / 0.055); p.seam.scale.setScalar(near * (0.8 + 0.35 * Math.sin(this.t * 9)) + 0.0001); p.seam.rotation.set(this.t * 3, this.t * 4, 0); if (near > 0.4 && (!hot || d < Math.hypot(hot.at.x - this.lp.x, hot.at.z - this.lp.z + 0.05))) hot = p; }
    this.mid.rotation.y = Math.sin(this.t * 50) * this.shake * 0.03;
    if (c.hit && !show) {
      if (hot) { this.marks.push(1); this.left--; this.g.remove(hot.seam!); hot.seam = null; const s = this.mid.getWorldScale(_b).x || 1; const loose = this.left ? [hot] : this.parts.filter((p) => !p.v); if (!this.left && this.parts.length > 1) loose.splice(0, 1); for (const p of loose) p.v = V((c.set.part.set_tray ? 0.62 : 0.5) + Math.random() * 0.25, 0.85 + Math.random() * 0.3, 0.02 + Math.random() * 0.12).divideScalar(1); void s; c.kick(0.35); c.snd('tc_clack', 0.55); c.snd('scan_tick', 0.3); c.spark(this.g.localToWorld(hot.at.clone()), 22, 0xbff6ff, 0.7); this.shake = 1; this.outT = 0; }
      else { this.marks.push(0.6); this.shake = 0.6; c.snd('metal_clank', 0.2); }
    }
    const inv = this.mid.getWorldQuaternion(new THREE.Quaternion()).invert(), s = this.mid.getWorldScale(_b).x || 1; for (const p of this.parts) if (p.v && !p.rest) { p.v.y -= 3.1 * c.dt; p.m.position.add(p.v.clone().multiplyScalar(c.dt / s).applyQuaternion(inv)); p.m.rotation.x += c.dt * 5; if (p.v.y < -0.95) { p.rest = true; c.snd('metal_clank', 0.14); } }
    this.k = 1 - this.left / this.n; if (!this.left) { this.outT += c.dt; if (this.outT > 0.85) this.done = true; }
    c.hand(1, _b.copy(this.lens.position).add(c.at).add(V(0.1, 0.0, 0.05)), 'lens'); c.hand(-1, _b.copy(c.at).add(V(-0.17, 0.03, 0.05)), 'brace');
  }
  end() { for (const [h, p, par] of this.keep) { par.add(h); h.position.copy(p); } }
}
