// THE ROOMS THAT ARE ALIVE (round 41): the few nearest the eye have their real scene, props, units and inhabitants, up to
// a cap; the rest hang their card (./cards.ts). Scenes are built one at a time while the camera is slow, kept while they
// are wanted, and let go oldest first. A room in reach holds its breath; an open one plays.
import * as THREE from 'three';
import { CELLS, type Cell } from '../../../game/archive';
import type { FMats } from '../scene/pixtex';
import { roomOf } from './plan';
import { FRAME } from './wall';
import { GGSkin } from '../../../entities/gg/skin';
import { Kit } from './kit';
import { Fx } from './fx';
import { Cards } from './cards';
import type { Fly } from './fly';
import type { Power } from './power';
import type { RoomLights, RoomLook } from './light';
import { WING } from './wings';
import { sceneFor, type Scene } from './cast';

export interface Live { id: string; i: number; kit: Kit; scene: Scene; born: number; seen: number; shot: boolean; far: boolean; /** its lamp's strength when it was hung */ k0: number }
const CAP = 9, KEEP = 15;
export class LiveRooms {
  group = new THREE.Group(); fx = new Fx(); cards: Cards; on = new Map<string, Live>(); focus = ''; private wait = 0; private t = 0; builds = 0;
  constructor(readonly mats: FMats, readonly power: Power, readonly rl: RoomLights, readonly low: boolean) { this.cards = new Cards(rl); this.group.add(this.fx.group, this.cards.mesh); }
  static rate(st: string) { return st === 'open' ? 1 : st === 'claimable' ? 0.85 : st === 'reachable' ? 0.16 : 0; }
  lookOf(c: Cell, k: Kit, dim = 1): RoomLook { const o = WING[c.wing].light, w = { ...o, tubeK: o.tubeK * dim, ambK: o.ambK * dim ** 0.7 }, r = roomOf(c.id)!; const L = k.lamp; return { ...w, prac: L ? { at: [k.at0[0] + L.at[0], k.at0[1] + L.at[1], k.at0[2] + L.at[2]], color: L.color, k: L.k, r: L.r } : w.prac ?? { at: [k.at0[0], r.y1 - 0.4, k.at0[2]], color: 0, k: 0, r: 0 } }; }
  build(c: Cell): Live {
    const r = roomOf(c.id)!, f = FRAME[r.i], t0 = performance.now(), k = new Kit(this.mats, this.fx, f.w, r.y1 - r.y0, this.low, [f.cx, r.y0, r.zb + 1.82]), S = sceneFor(c);
    GGSkin.later = (j) => { k.jobs.push(j); }; try { S.make(k); } catch (e) { console.warn('[archive] scene', c.id, e); } GGSkin.later = null; k.close(); this.power.look(r.i, this.lookOf(c, k, S.dim)); k.prime(0.3 + r.seed * 2.4);
    const l: Live = { id: c.id, i: r.i, kit: k, scene: S, born: this.t, seen: this.t, shot: false, far: false, k0: Math.max(0.01, k.lamp?.k ?? 1) }; this.builds++; this.last = performance.now() - t0; this.on.set(c.id, l); return l;
  }
  last = 0;
  /** make a scene anew (its state changed what it shows) */
  redo(id: string) { const l = this.on.get(id); if (!l) return; l.kit.dispose(); this.on.delete(id); this.wait = 0; }
  drop(l: Live) { l.kit.dispose(); this.on.delete(l.id); }
  tick(dt: number, t: number, fly: Fly, cam: THREE.PerspectiveCamera) {
    this.t = t; this.wait -= dt; const vh = fly.viewH(), vw = vh * fly.aspect, zoom = fly.d; const cap = zoom > 40 ? 0 : zoom > 22 ? CAP : zoom > 12 ? 6 : 4;
    // who is in view, nearest the middle first
    const see: { c: Cell; i: number; d: number; vis: boolean }[] = [];
    for (const c of CELLS) { const st = this.power.stateOf(c.id); if (st === 'dark') continue; const r = roomOf(c.id)!, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, dx = Math.max(0, Math.abs(cx - fly.x) - (r.x1 - r.x0) / 2), dy = Math.max(0, Math.abs(cy - fly.y) - (r.y1 - r.y0) / 2); const vis = dx < vw * 0.62 && dy < vh * 0.62; see.push({ c, i: r.i, d: c.id === this.focus ? -1 : Math.hypot(dx, dy * 1.4) + (st === 'open' ? 0 : 0.5), vis }); }
    see.sort((a, b) => a.d - b.d);
    const want = new Set<string>(); for (const s of see) if (s.vis && want.size < cap) want.add(s.c.id);
    // the skins of what was just built: a few milliseconds a frame, the room looked at first (more on the way in)
    const end = performance.now() + (t < 3 ? 11 : zoom > 40 && !fly.moving ? 7 : 4); this.on.get(this.focus)?.kit.pump(end); let busy = 0; for (const l of this.on.values()) { l.kit.pump(end); busy += l.kit.jobs.length ? 1 : 0; }
    if (this.wait <= 0 && busy < 2 && (fly.speed < zoom * 0.5 || !fly.moving)) {
      let next = see.find((s) => want.has(s.c.id) && !this.on.has(s.c.id));
      // nothing near to build: photograph a far one for its card
      if (!next && fly.speed < zoom * 0.12) next = see.find((s) => !this.cards.has[s.i] && !this.on.has(s.c.id));
      if (next) { const l = this.build(next.c); l.far = !want.has(next.c.id); this.wait = l.far ? 0.14 : 0.08; }
    }
    const live = [...this.on.values()];
    for (const l of live) {
      const st = this.power.stateOf(l.id), w = want.has(l.id); if (w) { l.seen = t; l.far = false; }
      const ready = t - l.born > 0.12 && !l.kit.jobs.length; l.kit.g.visible = w && ready; if (!w && l.far && l.shot) { this.drop(l); continue; }
      l.kit.rate = LiveRooms.rate(st); l.kit.audible = l.id === this.focus && zoom < 14;
      if (w && ready) { l.kit.update(Math.min(dt, 0.05), this.rl.lvl[l.i]); const L = l.kit.lamp; if (L) this.power.mul[l.i] = (L.k / l.k0) * l.kit.lampK(l.kit.t); if (L) this.rl.pracAt(l.i, l.kit.at0[0] + L.at[0], l.kit.at0[1] + L.at[1], l.kit.at0[2] + L.at[2]); }
    }
    if (this.on.size > KEEP) { const old = live.filter((l) => this.on.has(l.id) && !want.has(l.id)).sort((a, b) => a.seen - b.seen)[0]; if (old && old.shot) this.drop(old); }
    for (const s of see) this.cards.want(s.i, !(this.on.get(s.c.id)?.kit.g.visible));
    for (const c of CELLS) if (this.power.stateOf(c.id) === 'dark') this.cards.want(roomOf(c.id)!.i, false);
    this.cards.tick(dt); this.fx.tick(dt, cam);
  }
  /** photograph what is ready (needs the renderer; before the frame is drawn) */
  shoot(r: THREE.WebGLRenderer) { for (const l of this.on.values()) if (!l.shot && !l.kit.jobs.length && this.t - l.born > (l.far ? 0.3 : 0.9)) { if (!this.group.children.includes(l.kit.g)) this.group.add(l.kit.g); this.cards.capture(r, l.i, l.kit); l.shot = true; return; } }
  attach() { for (const l of this.on.values()) if (!l.kit.g.parent) { l.kit.g.visible = false; this.group.add(l.kit.g); } }
  dispose() { for (const l of [...this.on.values()]) this.drop(l); this.fx.dispose(); this.cards.dispose(); this.group.clear(); }
}
