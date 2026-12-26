// BRINGING IT (round 43): a placed piece is only a drawing until its materials are carried to it. Beside a site, E held
// down sends what it still wants out of the pack and into the drawing, one thing after another (op 'bldPut', so a crew
// can fill it together); when it has everything the unit takes up its tool (src/build/joint.ts). Nothing is reached for
// in a crate across the room: with the blueprint out, the crates and loose things that hold what is missing are inked
// gold with the thing itself floating over them, and E beside such a crate takes out just that.
import { bestDest } from '../items/packResolver';
import * as THREE from 'three';
import { G } from '../game/G';
import { op } from '../game/ops';
import { bus } from '../core/events';
import { createItem } from '../items/factory';
import { itemDef, type Item } from '../items/item';
import { floorItems } from '../items/worldItems';
import { objDef } from '../world/objects';
import type { Player } from '../entities/player';
import type { TileObject, Zone } from '../world/zone';
import { piece, type Piece } from './pieces';
import { putIn } from './ops';
import { foot } from './bp/model';
import type { Floats } from './bp/floats';

export interface Need { key: string; have: number; need: number }
export const isSite = (o: TileObject | null | undefined): boolean => !!o && o.key.startsWith('bld_frame');
export const sitePiece = (o: TileObject) => piece(o.state.piece as string);
/** what a site has of what it wants */
export const needsOf = (o: TileObject, pc: Piece): Need[] => { const m = putIn(o, pc); return pc.cost.map(([key, need], i) => ({ key, have: Math.min(need, m[i] ?? 0), need })); };
export const siteFull = (o: TileObject, pc: Piece) => needsOf(o, pc).every((n) => n.have >= n.need);
/** how much of its material is in, 0..1 */
export const fillOf = (o: TileObject, pc: Piece) => { let a = 0, b = 0; for (const n of needsOf(o, pc)) { a += n.have; b += n.need; } return b ? a / b : 1; };
/** a drainable material (a box of nails, a coil of wire) counts by what is left in it */
const units = (it: Item) => { const d = itemDef(it.key); return d.uses && d.cat === 'material' ? Math.floor((it.uses ?? 1) * d.uses + 1e-6) : 1; };
export const packHas = (p: Player, key: string) => { let n = 0; for (const it of p.allItems()) if (it.key === key && !p.isWorn(it)) n += units(it); return n; };
/** n of a thing out of the pack */
export function packTake(p: Player, key: string, n: number) {
  for (const it of [...p.allItems()]) {
    if (n <= 0) break; if (it.key !== key || p.isWorn(it)) continue; const d = itemDef(key);
    if (d.uses && d.cat === 'material') { const use = Math.min(units(it), n); it.uses = (it.uses ?? 1) - use / d.uses; n -= use; if (it.uses <= 0.001) p.removeItem(it); } else { p.removeItem(it); n--; }
  }
  bus.emit('inventoryChanged', p);
}
/** n of a thing into the pack */
export function packGive(p: Player, key: string, n: number) {
  const d = itemDef(key), one = (it: Item) => { p.inv.add(it); };
  if (d.uses && d.cat === 'material') { while (n > 0) { const k = Math.min(n, d.uses), it = createItem(key); it.uses = k / d.uses; one(it); n -= k; } } else for (let i = 0; i < n; i++) one(createItem(key));
  bus.emit('inventoryChanged', p);
}
/** how far the unit's hands are from a site's plot */
export function reachTo(p: Player, o: TileObject): number {
  const pc = sitePiece(o); let x0 = o.x, y0 = o.y, x1 = o.x + 1, y1 = o.y + 1; if (pc?.kind === 'obj') { const [w, d] = foot(pc, (o.state.prot ?? 0) as number); x1 = o.x + w; y1 = o.y + d; } else if (o.state.side === 1) x1 = o.x; else y1 = o.y;
  return Math.hypot(p.x - THREE.MathUtils.clamp(p.x, x0, x1), p.z - THREE.MathUtils.clamp(p.z, y0, y1));
}
/** the middle of a site, on the floor */
export function midOf(o: TileObject): [number, number] { const pc = sitePiece(o); if (pc?.kind === 'obj') { const [w, d] = foot(pc, (o.state.prot ?? 0) as number); return [o.x + w / 2, o.y + d / 2]; } return o.state.side === 1 ? [o.x, o.y + 0.5] : [o.x + 0.5, o.y]; }

const HANDS = 1.3, SEE = 15;
/** something near that holds what is missing: a crate (o) or a thing on the floor */
export interface Mark { id: string; key: string; n: number; x: number; y: number; z: number; box: [number, number, number, number]; o?: TileObject }

export class Stock {
  /** the site under the unit's hands, the crate under them, everything near that is wanted */
  site: TileObject | null = null; crate: Mark | null = null; marks: Mark[] = [];
  private scan = 0; private seen = 0; private gap = 0; private pace = 0; private sites: TileObject[] = []; private told = 0; private held = false;
  constructor(private float: Floats, private hooks: { build(o: TileObject, warm?: boolean): boolean; toolFor(pc: Piece): { key: string; have: boolean } }) {}

  /** a key went down: see what is under the hands this very frame (a site laid or walked up to a moment ago counts) */
  look() { this.scan = 0; }
  private pouring = 0; private px = 0; private pz = 0;
  /** a click on a site stands in for the key: everything the pack has for it goes in */
  pour(o: TileObject) { this.pouring = o.uid; this.site = o; this.held = true; const p = G.local; if (p) { this.px = p.x; this.pz = p.z; } }
  /** every site near, nearest first (the crew's too) */
  near() { return this.sites; }
  update(dt: number, p: Player | null, sheet: boolean, pc: Piece | null, busy: boolean) {
    const z = p ? G.zones.get(p.zoneKey) : null; if (!p || !z || p.body.dead) { this.site = null; this.marks = []; this.sites = []; this.float.begin(); this.float.end(dt); return; }
    if ((this.scan -= dt) <= 0) { this.scan = 0.15; this.sites = [...z.objects.values()].filter((o) => isSite(o) && Math.hypot(o.x - p.x, o.y - p.z) < SEE && !!sitePiece(o)).sort((a, b) => reachTo(p, a) - reachTo(p, b)); if (sheet) this.mark(p, z, pc); else this.marks = []; } else this.sites = this.sites.filter((o) => z.objects.has(o.uid));
    // the one the hands are on: something the pack can go into first, then one ready to be built, then whatever is nearest
    const at = this.sites.filter((o) => reachTo(p, o) < HANDS), want = (o: TileObject) => needsOf(o, sitePiece(o)!).some((n) => n.have < n.need && packHas(p, n.key) > 0);
    if (!busy && !(this.pouring && this.site && at.includes(this.site))) this.site = at.find(want) ?? at.find((o) => siteFull(o, sitePiece(o)!)) ?? at[0] ?? null;
    this.crate = null; if (!this.site || !want(this.site)) { let bd = 1.7; for (const m of this.marks) if (m.o) { const d = objDef(m.o.key), w = m.o.rot % 2 ? d?.d ?? 1 : d?.w ?? 1, h = m.o.rot % 2 ? d?.w ?? 1 : d?.d ?? 1, k = Math.hypot(p.x - THREE.MathUtils.clamp(p.x, m.o.x, m.o.x + w), p.z - THREE.MathUtils.clamp(p.z, m.o.y, m.o.y + h)); if (k < bd) { bd = k; this.crate = m; } } }
    this.draw(dt, p, z, sheet, busy);
  }
  /** E beside a site or a marked crate; true = the key was for this */
  key(dt: number, p: Player, hit: boolean, down: boolean): boolean {
    this.gap -= dt; if (this.pouring) { if (hit || this.site?.uid !== this.pouring || Math.hypot(p.x - this.px, p.z - this.pz) > 0.3) this.pouring = 0; else down = true; } if (!down) { this.held = false; this.pace = 0; return false; } if (hit) this.held = !!(this.site || this.crate); if (!this.held) return false;
    if (this.gap > 0) return true; const o = this.site, pc = o ? sitePiece(o)! : null;
    if (o && pc) {
      const need = needsOf(o, pc), i = need.findIndex((n) => n.have < n.need && packHas(p, n.key) > 0);
      if (i >= 0) { const n = need[i], k = Math.min(n.need - n.have, packHas(p, n.key), n.need > 5 ? 3 : n.need > 3 ? 2 : 1); this.gap = Math.max(0.1, 0.26 - this.pace++ * 0.03); packTake(p, n.key, k); op('bldPut', { z: p.zoneKey, uid: o.uid, i, n: k, by: p.id }); return true; }
      if (siteFull(o, pc)) { this.held = false; this.pouring = 0; this.gap = 0.3; this.hooks.build(o); return true; }
      if ((hit || this.pouring) && !this.crate) { this.float.shake('s' + o.uid); G.audio?.ui?.('dryfire', 0.6); const l = need.filter((n) => n.have < n.need).map((n) => `${n.need - n.have > 1 ? n.need - n.have + ' ' : 'a '}${itemDef(n.key).name.toLowerCase()}`); if (G.time - this.told > 3) { this.told = G.time; bus.emit('think', p, `It still wants ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]}.`); } this.held = false; this.pouring = 0; return true; }
    }
    if (this.crate?.o) { this.gap = 0.2; if (!this.takeOut(p, this.crate)) this.held = false; return true; }
    return !!o;
  }
  /** taken a moment ago: on a peer's machine the crate empties only when the host says so */
  private sent = new Map<number, number>();
  /** just what is missing, out of a crate and into the pack */
  private takeOut(p: Player, m: Mark): boolean {
    const now = performance.now(), it = m.o?.inv?.items.find((i) => i.key === m.key && now - (this.sent.get(i.uid) ?? -1e9) > 2500); if (!it) { this.scan = 0; return false; }
    if (!bestDest(p, it) && p.handR && p.handL) { bus.emit('think', p, 'My pack is full.'); return false; }
    this.sent.set(it.uid, now); op('bldStoreTake', { z: p.zoneKey, ref: 'obj:' + m.o!.uid, uid: it.uid, uses: null }); p.inv.add(it); bus.emit('inventoryChanged', p); this.float.kick(m.id); G.audio?.at?.('rummage', m.x, m.z, 0.5); this.scan = 0; return true;
  }
  /** what the sites near still want (or, with none, the piece in hand), less what the pack already has */
  private wanted(p: Player, pc: Piece | null): Map<string, number> {
    const w = new Map<string, number>(); for (const o of this.sites) for (const n of needsOf(o, sitePiece(o)!)) if (n.have < n.need) w.set(n.key, (w.get(n.key) ?? 0) + n.need - n.have);
    if (!w.size && pc) for (const [k, n] of pc.cost) w.set(k, n); for (const [k, n] of w) { const l = n - packHas(p, k); if (l <= 0) w.delete(k); else w.set(k, l); } return w;
  }
  private mark(p: Player, z: Zone, pc: Piece | null) {
    const w = this.wanted(p, pc), out: Mark[] = []; this.marks = out; if (!w.size) return;
    for (const o of z.objects.values()) {
      if (!o.inv?.items.length || !o.inv.lootDone || o.inv.locked || Math.hypot(o.x - p.x, o.y - p.z) > SEE) continue; const n = new Map<string, number>(); for (const it of o.inv.items) if (w.has(it.key)) n.set(it.key, (n.get(it.key) ?? 0) + units(it));
      const d = objDef(o.key), b = o.rot % 2 ? [d?.d ?? 1, d?.w ?? 1] : [d?.w ?? 1, d?.d ?? 1]; let i = 0; for (const [k, c] of n) if (out.length < 10) { out.push({ id: `c${o.uid}${k}`, key: k, n: c, x: o.x + b[0] / 2 + (i - (n.size - 1) / 2) * 0.6, y: z.heightAt(o.x, o.y) + (d?.height ?? 1) + 0.45, z: o.y + b[1] / 2, box: [o.x, o.y, o.x + b[0], o.y + b[1]], o }); i++; }
    }
    for (const wi of floorItems(z).values()) { const it = wi.item as Item; if (out.length >= 14) break; if (w.has(it.key) && Math.hypot(wi.x - p.x, wi.z - p.z) < SEE) out.push({ id: 'f' + it.uid, key: it.key, n: units(it), x: wi.x, y: (wi.y ?? 0) + 0.5, z: wi.z, box: [wi.x - 0.28, wi.z - 0.28, wi.x + 0.28, wi.z + 0.28] }); }
  }
  /** a site's row: what is still missing as the things themselves, have / need; the tool once nothing is */
  private draw(dt: number, p: Player, z: Zone, sheet: boolean, busy: boolean) {
    const f = this.float; f.begin(); this.seen += dt; const r = new THREE.Vector3().setFromMatrixColumn(G.pr.camera.matrixWorld, 0), used: [number, number][] = []; let k = 0;
    if (!busy) for (const o of this.sites) {
      const d = reachTo(p, o); if (k >= 6 || (!sheet && d > 2.6) || o.state.w) { if (!(o.state.w && d < 2.6)) continue; } const [mx, mz] = midOf(o); if (o !== this.site && used.some(([a, b]) => Math.hypot(a - mx, b - mz) < 2.1)) continue; used.push([mx, mz]); k++;
      const pc = sitePiece(o)!, miss = needsOf(o, pc).filter((n) => n.have < n.need), y = z.heightAt(o.x, o.y) + Math.min(2.3, pc.h) + 0.55, big = o === this.site ? 0.62 : 0.5, gap = big * 1.25;
      if (miss.length) miss.forEach((n, i) => { const t = (i - (miss.length - 1) / 2) * gap; f.put(`s${o.uid}${n.key}`, n.key, mx + r.x * t, y, mz + r.z * t, big, `${n.have}/${n.need}`, packHas(p, n.key) >= n.need - n.have ? '' : 'no'); });
      else { const t = this.hooks.toolFor(pc); f.put(`s${o.uid}tool`, t.key, mx, y + 0.1, mz, big * 1.35, t.have ? '' : '0/1', t.have ? '' : 'no'); }
    }
    for (const m of this.marks) f.put(m.id, m.key, m.x, m.y, m.z, m === this.crate ? 0.55 : 0.44, String(m.n), 'gold'); f.end(dt);
  }
}
