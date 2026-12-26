// BUILD MODE (B, round 43). The world turns into its own blueprint (src/build/bp/ink.ts) and the unit builds straight onto
// it: a tray of little models floats over the hotbar (bp/tray.ts) with a drafting sheet of the picked one beside it
// (bp/sheet.ts), and the piece itself hangs from a coil under the pointer (bp/held.ts). A click only draws it on the
// floor: a site (bp/site.ts), which stays until its materials are carried to it (stock.ts, E) and it is put together by
// hand (joint.ts). Drag to lay a run of walls or floor. Left click on something built picks it up to move it, right
// click held takes it down, U steps it up a tier, Backspace takes the last one back.
//   B in / out · wheel and [ ] pieces · Tab shelves · R turn · E bring and build · Delete take down · Esc drop what is held, then out
// Everything in the world goes through ops (objAdd, bldPut, objState, bldFinish, bldMove, bldWallDown, bldUpgrade), so a crew
// sees the same camp go up. Also runs the rest of the settlement: farms, turrets, spikes, stoves, workers.
import { consume } from './keys';
import * as THREE from 'three';
import { G } from '../game/G';
import { bus } from '../core/events';
import { inputDevice, setPadMode } from '../core/gamepad';
import { op, isReplaying } from '../game/ops';
import { uid } from '../core/rng';
import { objDef } from '../world/objects';
import { TF, type Zone, type TileObject } from '../world/zone';
import { itemDef } from '../items/item';
import { createItem, serializeItem } from '../items/factory';
import { pick, type PickTarget } from '../game/picking';
import { queueAt } from '../actions/basic';
import { InstantAction } from '../actions/action';
import { UseObjectAction } from '../actions/world';
import { shake, punch } from '../gfx/juice';
import { CATS, PIECES, piece, pieceForObj, type Piece, type PieceCat } from './pieces';
import { welderFor, sparks } from './weld';
import { Assembly } from './joint';
import { Stock, isSite, needsOf, siteFull, packHas, packTake, packGive, reachTo, midOf, sitePiece } from './stock';
import { Floats } from './bp/floats';
import { builtWalls, edgeKey } from './ops';
import { Farm, isPlanter } from './farm';
import { Settlement } from './settlement';
import { bump, mark } from './progress';
import { Camp } from './camp';
import { Gathering } from './gather';
import { upgradeOf, upgradeCost, CLAIM_OBJS } from './kit2';
import { fpOwner } from '../fp/fp';
import { knowsBlueprint, whereToFind } from './blueprints';
import { addSpeedMod } from './speed';
import { isReachable } from '../game/archive';
import { PIECE_NODE } from '../game/archive/gives';
import { Ink } from './bp/ink';
import { Held, type Plot } from './bp/held';
import { Sites } from './bp/site';
import { Tray, type PieceState, type TrayHit, type TrayView } from './bp/tray';
import type { SheetCost } from './bp/sheet';
import { foot } from './bp/model';
import type { GameSystem } from '../game/game';
import type { Player } from '../entities/player';
import type { MenuOption } from '../ui/ui';
import { panicLocks, panicFumble } from '../game/panic';

const REACH = 7;
/** the build kit is no longer needed to build: carried, its jig and clamps make the work a quarter quicker */
addSpeedMod('build_kit', (p, kind) => (kind === 'build' && p.findItem((it) => it.key === 'build_kit') ? 1.25 : 1));

/** quarter turns as the level turns its furniture (src/world/chunkMesher.ts) */
const TURN = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
const FRAME_FOR = (pc: Piece, rot: number) => {
  if (pc.kind !== 'obj') return 'bld_frame_wall';
  const [rw, rd] = foot(pc, rot);
  if (rw === 1 && rd === 1) return 'bld_frame';
  if (rw >= 2 && rd >= 2) return rw >= rd ? 'bld_frame_3x2' : 'bld_frame_2x3';
  return rw > rd ? 'bld_frame_2x1' : 'bld_frame_1x2';
};
/** what is in the way, as a box on the sheet */
type Box = [number, number, number, number];
interface Spot { x: number; y: number; side: 0 | 1; rot: 0 | 1 | 2 | 3; ok: boolean; why: string; box?: Box }
type Hover = { kind: 'frame'; o: TileObject } | { kind: 'piece'; o: TileObject } | { kind: 'wall'; x: number; y: number; side: 0 | 1; key: string } | null;
/** the last things put up, for Backspace */
type Laid = { zk: string; key: string; uid?: number; x: number; y: number; side: 0 | 1 };
/** pieces that lie flat: furniture stands on them, and they go down under it */
const flat = (key: string) => { const d = objDef(key); return !!d && d.block !== 'solid' && (d.height ?? 1) <= 0.1 && !d.onWall; };
/** laid in runs by dragging */
const runs = (pc: Piece) => pc.kind === 'wall' || (pc.cat === 'floors' && (pc.w ?? 1) * (pc.d ?? 1) === 1);
/** which way a wall-hung piece looks for its wall, by turn */
const WALL_AT: [number, number, 0 | 1][] = [[0, 0, 0], [1, 0, 1], [0, 1, 0], [0, 0, 1]];

export class BuildSystem implements GameSystem {
  name = 'build';
  active = false;
  /** the sledgehammer is out: a click takes a piece down */
  demolish = false;
  sel = 0;
  rot: 0 | 1 | 2 | 3 = 0;
  cat: PieceCat = 'walls';
  farm = new Farm();
  settle = new Settlement();
  /** round 16: the camp pieces at run time (power grid, water, traps, probes, upkeep, beds, radio, upgrades) */
  camp = new Camp();
  /** round 16: salvage nodes in the levels (src/build/gather.ts) */
  gather = new Gathering();
  readonly ink = new Ink();
  readonly sites = new Sites(this.ink);
  readonly held = new Held();
  readonly tray = new Tray();
  readonly floats = new Floats();
  /** the materials: what sites want, what is carried to them (src/build/stock.ts) */
  readonly stock = new Stock(this.floats, { build: (o, warm) => !!G.local && this.join(G.local, o, warm), toolFor: (pc) => ({ key: pc.join === 'nail' ? 'hammer' : 'welding_torch', have: !!G.local && !!welderFor(G.local, pc) }) });
  spot: Spot | null = null;
  hover: Hover = null;
  /** a piece already standing that the unit has picked up to move */
  moving: { h: NonNullable<Hover>; pc: Piece } | null = null;
  private run: { x: number; y: number; side: 0 | 1; spots: Spot[] } | null = null;
  /** a site was just finished: the next full one in reach carries the rhythm on */
  private onward = false;
  private laid: Laid[] = [];
  private last = new Map<PieceCat, string>();
  private view: TrayView | null = null; private viewT = 0;
  private overTray = false; private downT = 0; private downOn = '';
  private mouseT = 0;
  private defT = 0;
  private stoveT = 0;
  private turretSeen = new Map<number, number>();

  constructor() {
    setPadMode(this.padKey);
    bus.on('travelEnd', () => { this.toggle(false); this.laid.length = 0; });
    bus.on('death', (p: Player) => { if (p === G.local) this.toggle(false); });
    bus.on('bldWelded', (z: Zone, pc: Piece, o: TileObject, by: string | null, nu?: number) => this.onWelded(z, pc, o, by, nu));
    bus.on('objectMenu', (p: Player, o: TileObject, out: MenuOption[]) => this.menuFor(p, o, out));
    // a wall smashed open spills what was inside it: studs, wiring, a length of pipe
    bus.on('wallBroken', (z: Zone, x: number, y: number, side: 0 | 1, by: string | null) => { if (by && by === G.local?.id && !isReplaying()) this.wallSalvage(z, x, y, side); });
  }

  // ================================================================= mode
  toggle(on = !this.active) {
    if (on === this.active) return;
    const p = G.local;
    if (on) {
      if (!p || p.body.dead || p.inVehicle || G.transitioning || G.cook?.captures?.() || G.craft?.busy?.()) return;
      // round 17: too frightened to build (src/game/panic.ts)
      if (panicLocks('build')) { panicFumble('build'); return; }
      const intro = G.systems.find((s) => s.name === 'intro') as any;
      if (intro && intro.phase !== 'done') return;
      if (!this.unlocked(this.current())) this.pickFirst(this.cat);
    }
    this.active = this.ink.on = on;
    this.demolish = false; this.moving = null; this.run = null; this.spot = null; this.viewT = 0;
    // the world's own prompts keep out of the drawing (src/build/bp/tray.css)
    document.body.classList.toggle('bld-on', on);
    if (!on) { this.held.hide(); if (this.overTray) { G.input.pointerOverUI = false; this.overTray = false; } }
    this.tray.show(on);
    G.audio?.ui?.('paper', 0.6); G.audio?.ui?.(on ? 'carpet_rustle' : 'cloth', 0.4);
    bus.emit('buildMode', on);
  }
  /** true while build mode owns the mouse (combat / grab should leave clicks alone) */
  captures() { return this.active || this.joining; }
  /** hands on a joint (src/build/joint.ts) */
  get joining() { return G.local?.actions.current instanceof Assembly; }
  /** the radius of a claim object (beacon 12, camp flag 8) */
  claimRadius(o: TileObject) { return CLAIM_OBJS[o.key] ?? 12; }
  /** src/build/speed.ts: a lit camp with a bench is quicker to work in */
  campBonus(p: Player, kind: 'build' | 'craft') { return this.camp.campBonus(p, kind); }
  /** the creature manager's hook: a creature probing the camp (src/build/camp.ts) */
  probeStep(c: any, z: Zone, dt: number) { return this.camp.probeStep(c, z, dt); }
  current(): Piece { return PIECES[this.sel] ?? PIECES[0]; }
  /** round 17: blueprints are learned (src/build/blueprints.ts) */
  unlocked(pc: Piece) { return knowsBlueprint(G.local, pc); }
  /** the pad in the blueprint: the cross runs the tray, X turns, Y takes down (or takes back the last), R3 upgrades, B leaves */
  private padKey = (i: number): boolean => {
    const p = G.local; if (!this.active || !p || this.joining) return false; const h = this.hover;
    if (i === 14 || i === 15) this.cycle(i === 15 ? 1 : -1); else if (i === 12 || i === 13) this.nextCat(i === 13 ? 1 : -1); else if (i === 2) this.rotateGhost(); else if (i === 3) { if (h) this.demolishAt(p, h); else this.undo(p); }
    else if (i === 11) { if (h && h.kind !== 'frame') this.upgradeAt(p, h); } else if (i === 1) { if (this.moving) this.moving = null; else this.toggle(false); } else return false; return true;
  };
  /** out of the drawing (Esc, the touch pad) */
  putAway(_p?: Player) { this.toggle(false); }
  /** the touch pad's build plates */
  rotateGhost() { this.rot = ((this.rot + 1) % 4) as 0 | 1 | 2 | 3; this.held.kick(); G.audio?.ui?.('tc_clack', 0.35); }
  nextPiece(dir = 1) { this.cycle(dir); }
  toggleDemolish() { this.demolish = !this.demolish; this.moving = null; this.viewT = 0; G.audio?.ui?.('tc_clack_up', 0.6); }
  select(key: string) { const i = PIECES.findIndex((p) => p.key === key); if (i >= 0) { this.sel = i; this.cat = PIECES[i].cat; this.last.set(this.cat, key); this.demolish = false; this.moving = null; this.viewT = 0; } }
  /** what the shelf holds: what the unit knows, then what the Archive opens next */
  shelf(cat: PieceCat): Piece[] { return PIECES.filter((q) => q.cat === cat && this.unlocked(q)); }
  private nextOnes(cat: PieceCat): Piece[] { return PIECES.filter((q) => { const n = PIECE_NODE.get(q.key); return q.cat === cat && !!n && !this.unlocked(q) && isReachable(n); }); }
  private pickFirst(cat: PieceCat) { const l = this.shelf(cat), k = this.last.get(cat); const pc = l.find((q) => q.key === k) ?? l[0]; if (pc) this.select(pc.key); else { const c = CATS.find((q) => this.shelf(q).length); if (c) this.pickFirst(c); } }
  private cycle(dir: number) {
    const list = this.shelf(this.cat), i = list.indexOf(this.current()), n = list[Math.max(0, Math.min(list.length - 1, i + dir))];
    if (n && n !== this.current()) { this.select(n.key); this.tray.leap(n.key); G.audio?.ui?.('tc_knob', 0.4); } else this.tray.refuse();
  }
  nextCat(dir = 1) {
    const cats = CATS.filter((c) => this.shelf(c).length), i = cats.indexOf(this.cat);
    if (cats.length) { this.pickFirst(cats[(i + dir + cats.length) % cats.length]); this.tray.leap(this.current().key); G.audio?.ui?.('tab', 0.5); }
  }

  // ================================================================= materials
  /** what is in the pack: building takes nothing from across the room */
  countOf(p: Player, key: string): number { return packHas(p, key); }
  /** the pack holds everything a piece is made of, and what to join it with */
  canAfford(p: Player, pc: Piece) { return pc.cost.every(([k, n]) => packHas(p, k) >= n) && !!welderFor(p, pc); }
  takeMats(p: Player, mats: [string, number][]) { for (const [k, n] of mats) packTake(p, k, n); }
  /** what is short of a cost, as words ('2 Plank') */
  missing(p: Player, mats: [string, number][]): string[] { return mats.filter(([k, n]) => packHas(p, k) < n).map(([k, n]) => `${n - packHas(p, k)} ${itemDef(k).name}`); }
  private refund(p: Player, mats: [string, number][], frac: number) {
    let got = 0; for (const [k, n] of mats) { const m = frac >= 1 ? n : Math.max(k === mats[0][0] ? 1 : 0, Math.floor(n * frac)); if (m > 0) { packGive(p, k, m); got += m; } } if (got) G.audio?.ui?.('rummage', 0.5);
  }
  /** everything a site was given comes back out of it */
  private empty(p: Player, o: TileObject, pc: Piece) { this.refund(p, needsOf(o, pc).map((n) => [n.key, n.have]), 1); }

  // ================================================================= placement
  /** where the pointer is on the floor (a pad: where the right stick aims, or just ahead of the unit) */
  private aim(p: Player, z: Zone): { x: number; z: number } | null {
    if (inputDevice() === 'pad') return G.input.touchAim ?? { x: p.x + Math.cos(p.facing) * 1.8, z: p.z + Math.sin(p.facing) * 1.8 };
    return G.pr.screenToWorld(G.input.mouseX, G.input.mouseY, z.heightAt(Math.floor(p.x), Math.floor(p.z)));
  }
  private spotAt(p: Player, pc: Piece, skip?: Hover): Spot | null {
    const z = G.zones.get(p.zoneKey); if (!z) return null;
    const wp = this.aim(p, z); if (!wp) return null;
    const tx = Math.floor(wp.x), ty = Math.floor(wp.z);
    if (pc.kind !== 'obj') {
      const fx = wp.x - tx, fy = wp.z - ty, dN = fy, dS = 1 - fy, dW = fx, dE = 1 - fx, m = Math.min(dN, dS, dW, dE);
      if (m === dN) return this.edgeSpot(z, p, tx, ty, 0); if (m === dS) return this.edgeSpot(z, p, tx, ty + 1, 0); if (m === dW) return this.edgeSpot(z, p, tx, ty, 1); return this.edgeSpot(z, p, tx + 1, ty, 1);
    }
    let rot = this.rot;
    if (pc.onWall) {
      // it turns itself to the nearest wall of the tile
      const d = [wp.z - ty, 1 - (wp.x - tx), 1 - (wp.z - ty), wp.x - tx]; let best = 9;
      WALL_AT.forEach(([ox, oy, s], r) => { if (z.inb(tx + ox, ty + oy) && (s === 0 ? z.wallN : z.wallW)[z.idx(tx + ox, ty + oy)] && d[r] < best) { best = d[r]; rot = r as 0 | 1 | 2 | 3; } });
      if (best > 8) return { x: tx, y: ty, side: 0, rot, ok: false, why: 'no wall', box: [tx, ty, tx + 1, ty + 1] };
    }
    const [rw, rd] = foot(pc, rot);
    return this.tileSpot(z, p, pc, Math.floor(wp.x - rw / 2 + 0.5), Math.floor(wp.z - rd / 2 + 0.5), rot, skip);
  }
  private tileSpot(z: Zone, p: Player, pc: Piece, x: number, y: number, rot: 0 | 1 | 2 | 3, skip?: Hover): Spot {
    const [rw, rd] = foot(pc, rot), s: Spot = { x, y, side: 0, rot, ok: false, why: '' }, no = (why: string, box?: Box) => { s.why = why; s.box = box; return s; }, mine = skip && skip.kind !== 'wall' ? skip.o : null, low = flat(pc.obj!);
    if (Math.hypot(x + rw / 2 - p.x, y + rd / 2 - p.z) > REACH) return no('too far');
    for (let j = 0; j < rd; j++) for (let i = 0; i < rw; i++) {
      const X = x + i, Y = y + j, tile: Box = [X, Y, X + 1, Y + 1];
      if (!z.inb(X, Y) || !z.floor[z.idx(X, Y)]) return no('no floor', tile);
      if (z.flags[z.idx(X, Y)] & TF.NOBUILD) return no('not here', tile);
      const o = z.objectsAt(X, Y).find((q) => { const d = objDef(q.key); if (!d || d.ceiling || q === mine) return false; if (pc.onWall || d.onWall) return !!pc.onWall && !!d.onWall && q.rot === rot; if (d.tags?.includes('bld_frame')) { const fp = piece(q.state.piece as string); if (fp?.kind !== 'obj') return false; return flat(fp.obj!) === low; } return flat(q.key) === low; });
      if (o) return no('occupied', this.boxOf(o));
      if (i > 0 && z.wallW[z.idx(X, Y)]) return no('wall in the way', [X, Y, X, Y + 1]);
      if (j > 0 && z.wallN[z.idx(X, Y)]) return no('wall in the way', [X, Y, X + 1, Y]);
      if (!low && !pc.onWall && Math.floor(p.x) === X && Math.floor(p.z) === Y) return no('you are standing there', [p.x - 0.4, p.z - 0.4, p.x + 0.4, p.z + 0.4]);
    }
    s.ok = true; return s;
  }
  private boxOf(o: TileObject): Box { const d = objDef(o.key), w = d?.w ?? 1, dd = d?.d ?? 1; return [o.x, o.y, o.x + (o.rot % 2 === 0 ? w : dd), o.y + (o.rot % 2 === 0 ? dd : w)]; }
  private edgeSpot(z: Zone, p: Player, x: number, y: number, side: 0 | 1): Spot {
    const line: Box = side === 0 ? [x, y, x + 1, y] : [x, y, x, y + 1], s: Spot = { x, y, side, rot: 0, ok: false, why: '' }, no = (why: string, box?: Box) => { s.why = why; s.box = box; return s; };
    if (Math.hypot(x + 0.5 - p.x, y + 0.5 - p.z) > REACH) return no('too far');
    if (!z.inb(x, y)) return no('no floor', line);
    const bx = side === 1 ? x - 1 : x, by = side === 0 ? y - 1 : y;
    if (!z.floor[z.idx(x, y)] && !(z.inb(bx, by) && z.floor[z.idx(bx, by)])) return no('no floor', line);
    if (z.flags[z.idx(x, y)] & TF.NOBUILD) return no('not here', line);
    if ((side === 0 ? z.wallN : z.wallW)[z.idx(x, y)]) return no('wall already there', line);
    if (z.edge(x, y, side)) return no('doorway', line);
    if (z.objectsAt(x, y).some((o) => o.key === 'bld_frame_wall' && (o.state.side ?? 0) === side)) return no('frame already there', line);
    s.ok = true; return s;
  }
  /** the run from where the button went down to the pointer: one straight line of walls, a patch of floor */
  private runSpots(z: Zone, p: Player, pc: Piece): Spot[] {
    const r = this.run!, e = this.spotAt(p, pc); if (!e) return r.spots; const out: Spot[] = [], n = 12;
    if (pc.kind !== 'obj') { const wp = this.aim(p, z)!; const a = r.side === 0 ? r.x : r.y, b = Math.floor(r.side === 0 ? wp.x : wp.z), d = Math.sign(b - a) || 1; for (let i = a; out.length < n; i += d) { out.push(r.side === 0 ? this.edgeSpot(z, p, i, r.y, 0) : this.edgeSpot(z, p, r.x, i, 1)); if (i === b) break; } return out; }
    const dx = Math.sign(e.x - r.x) || 1, dy = Math.sign(e.y - r.y) || 1; for (let j = r.y; ; j += dy) { for (let i = r.x; ; i += dx) { if (out.length < n) out.push(this.tileSpot(z, p, pc, i, j, this.rot)); if (i === e.x) break; } if (j === e.y) break; } return out;
  }

  /** a piece's price as the sheet shows it: what the pack (or the site) has of it, and the tool if there is none */
  private costOf(p: Player, pc: Piece, site?: TileObject): SheetCost[] {
    const out: SheetCost[] = site ? needsOf(site, pc) : pc.cost.map(([k, n]) => ({ key: k, have: packHas(p, k), need: n }));
    if (!welderFor(p, pc)) out.push({ key: pc.join === 'nail' ? 'hammer' : 'welding_torch', have: 0, need: 1 }); return out;
  }
  /** draw a piece on the floor where it hangs: it costs nothing until its materials are carried to it */
  place(p: Player, pc: Piece, s: Spot): boolean {
    if (!this.unlocked(pc)) { bus.emit('think', p, `I don't have the blueprint for that. ${whereToFind(pc)}.`); G.audio?.ui?.('dryfire'); return false; }
    if (!s.ok) { this.held.refuse(); G.audio?.ui?.('dryfire', 0.6); return false; }
    const key = FRAME_FOR(pc, s.rot), u = uid(); this.sites.from.set(u, this.held.root.visible ? this.held.lift : 0.9);
    op('objAdd', { z: p.zoneKey, obj: { uid: u, key, x: s.x, y: s.y, rot: key === 'bld_frame' ? s.rot : 0, state: { piece: pc.key, w: 0, m: pc.cost.map(() => 0), side: s.side, by: p.id, prot: pc.kind === 'obj' ? s.rot : 0 } } });
    this.laid.push({ zk: p.zoneKey, key: pc.key, uid: u, x: s.x, y: s.y, side: s.side }); if (this.laid.length > 24) this.laid.shift();
    this.viewT = 0; bump('bld_frames'); return true;
  }
  /** Backspace: the last one put up comes apart again, everything back in the pack */
  undo(p: Player): boolean {
    for (;;) {
      const l = this.laid.pop(); if (!l) { this.tray.refuse(); return false; } const z = G.zones.get(l.zk), pc = piece(l.key); if (!z || !pc || l.zk !== p.zoneKey) continue;
      const o = l.uid != null ? z.objects.get(l.uid) : undefined, site = isSite(o); if (o) { if (o.inv?.items.length) { bus.emit('think', p, 'Empty it first.'); this.laid.push(l); return false; } p.actions.clear(); if (site) this.empty(p, o, pc); op('objRemove', { z: l.zk, uid: l.uid }); }
      else if (l.uid == null && builtWalls(z)[edgeKey(l.x, l.y, l.side)] === l.key) op('bldWallDown', { z: l.zk, x: l.x, y: l.y, side: l.side }); else continue;
      if (!site) this.refund(p, pc.cost, 1); G.audio?.ui?.('paper', 0.6); this.viewT = 0; return true;
    }
  }
  /** set a piece that was picked up down again: no cost, it keeps what is in it */
  private setDown(p: Player, s: Spot) {
    const m = this.moving!; if (!s.ok) { this.held.refuse(); G.audio?.ui?.('dryfire', 0.6); return; }
    const h = m.h; this.sites.thump(G.getZone(p.zoneKey), m.pc, s.x, s.y, s.rot, s.side, this.held.lift);
    if (h.kind === 'wall') op('bldMove', { z: p.zoneKey, x: h.x, y: h.y, side: h.side, tx: s.x, ty: s.y, ts: s.side }); else op('objMove', { z: p.zoneKey, uid: h.o.uid, x: s.x, y: s.y, rot: s.rot });
    this.moving = null; this.viewT = 0; bump('bld_move');
  }

  /** see to a site: walk up, put in what the pack has for it, and join it if that is everything */
  tend(p: Player, o: TileObject): boolean {
    const pc = sitePiece(o); if (!pc) return false; const [x, z] = this.edgeOf(p, o);
    queueAt(p, x, z, new InstantAction(p, () => { if (siteFull(o, pc)) this.join(p, o); else this.stock.pour(o); }), 1.1); return true;
  }
  /** the nearest a unit's hands come to a site's plot */
  private edgeOf(p: Player, o: TileObject): [number, number] {
    const [mx, mz] = midOf(o), d = Math.hypot(mx - p.x, mz - p.z) || 1, k = Math.max(0, reachTo(p, o)); return k < 0.05 ? [p.x, p.z] : [p.x + ((mx - p.x) / d) * k, p.z + ((mz - p.z) / d) * k];
  }
  /** everything is there: put it together by hand (src/build/joint.ts); false = nothing to join it with */
  join(p: Player, o: TileObject, warm = false): boolean {
    const pc = sitePiece(o); if (!pc || !siteFull(o, pc)) return false; const tool = welderFor(p, pc);
    if (!tool) { bus.emit('think', p, pc.join === 'nail' ? 'I need a hammer for this.' : 'I need a welding torch.'); G.audio?.ui?.('dryfire'); this.floats.shake('s' + o.uid); return false; }
    const [x, z] = this.edgeOf(p, o); queueAt(p, x, z, new Assembly(p, o, tool, warm), 1.4); return true;
  }
  /** the last joint is home on the local unit's side: one op swaps the site for the piece; steady hands save a little salvage */
  finishSite(p: Player, o: TileObject, q: number) {
    const pc = sitePiece(o)!; op('bldFinish', { z: p.zoneKey, uid: o.uid, nu: uid(), cu: uid(), by: p.id, q: Math.round(q * 100) / 100 });
    if (q >= 0.8 && Math.random() < (q > 0.95 ? 0.6 : 0.3)) { packGive(p, pc.cost[0][0], 1); G.audio?.ui?.('rummage', 0.4); } this.onward = true;
  }

  private onWelded(z: Zone, pc: Piece, o: TileObject, by: string | null, nu?: number) {
    const l = this.laid.find((q) => q.uid === o.uid); if (l) l.uid = pc.kind === 'obj' ? nu : undefined;
    if (by !== G.local?.id) return;
    bump('bld_weld'); this.viewT = 0;
    if (pc.kind === 'obj' && pc.obj) mark('piece:' + pc.key);
    if (pc.cat === 'tables' || pc.cat === 'power') mark('machine');
    if (pc.key === 'beacon') bus.emit('think', G.local, 'Twelve metres of the Backrooms. Mine.');
    // a piece came up under somebody's feet: they step off it
    const p = G.local, d = pc.obj ? objDef(pc.obj) : null; if (p && d && d.block === 'solid' && reachTo(p, o) <= 0) { const [x, y] = G.nearestWalkable(z, p.x, p.z); p.x = x + 0.5; p.z = y + 0.5; }
  }

  /** take a piece down: a site gives back everything put into it, a finished piece about half */
  demolishAt(p: Player, h: Hover): boolean {
    if (!h) return false;
    const z = G.getZone(p.zoneKey), pc = h.kind === 'wall' ? piece(h.key) : h.kind === 'frame' ? piece(h.o.state.piece as string) : pieceForObj(h.o.key);
    if (!pc) return false; const frame = h.kind === 'frame', at = h.kind === 'wall' ? h : h.o;
    if (h.kind !== 'wall' && h.o.inv?.items.length) { bus.emit('think', p, 'Empty it first.'); return true; }
    queueAt(p, at.x + 0.5, at.y + 0.5, new UseObjectAction(p, 'Take down', frame ? 0.5 : 1.3, 'hammer', () => {
      if (h.kind === 'wall') op('bldWallDown', { z: z.key, x: h.x, y: h.y, side: h.side }); else { if (z.objects.get(h.o.uid) !== h.o) return; op('objRemove', { z: z.key, uid: h.o.uid }); }
      if (frame) this.empty(p, h.o, pc); else this.refund(p, pc.cost, 0.5); this.viewT = 0;
      sparks(at.x + 0.5, 1, at.y + 0.5, 12, 3); shake(0.2); punch(0.02); bump('bld_down');
      G.audio?.at?.(pc.join === 'nail' ? 'dmg_break_wood' : 'crash', at.x + 0.5, at.y + 0.5, 0.9);
    }, undefined), 1.8);
    return true;
  }

  // ================================================================= input hooks
  /** world click from the UI / touch layer; true = consumed */
  click(t: PickTarget, b: number): boolean {
    if (!this.active) return false;
    if (performance.now() - this.mouseT < 450 || b === 2) return true; // desktop: handled from raw mouse in update()
    const p = G.local; if (!p) return true;
    // a tap (touch: the finger is the cursor), the tray first
    const th = this.tray.hit(G.input.mouseX, G.input.mouseY); if (th) { this.trayClick(th); return true; }
    this.hover = this.hoverOf(t); this.worldClick(p); return true;
  }
  /** the one click: set down what is carried, take down, work on a frame, pick a built piece up, or put the next one up */
  private worldClick(p: Player) {
    const pc = this.moving?.pc ?? this.current(), h = this.hover;
    if (this.moving) { const s = this.spotAt(p, pc, this.moving.h); if (s) this.setDown(p, s); return; }
    if (this.demolish) { if (!this.demolishAt(p, h)) this.tray.refuse(); return; }
    if (h?.kind === 'frame') { this.tend(p, h.o); return; }
    if (h && !(flat(h.kind === 'piece' ? h.o.key : '') && !flat(pc.obj ?? ''))) { this.pickUp(p, h); return; }
    const s = this.spotAt(p, pc); if (s) this.place(p, pc, s);
  }
  private pickUp(p: Player, h: NonNullable<Hover>) {
    const pc = h.kind === 'wall' ? piece(h.key) : pieceForObj(h.o.key); if (!pc || h.kind === 'frame') return; const at = h.kind === 'wall' ? h : h.o;
    if (Math.hypot(at.x + 0.5 - p.x, at.y + 0.5 - p.z) > REACH) { this.held.refuse(); return; }
    this.moving = { h, pc }; if (h.kind === 'piece') this.rot = h.o.rot; this.held.hide(); this.viewT = 0; G.audio?.at?.('vx_lift', at.x + 0.5, at.y + 0.5, 0.7); this.sites.dust(at.x + 0.5, 0, at.y + 0.5, 1, 5);
  }
  private trayClick(h: TrayHit) {
    if (h.kind === 'sheet') return;
    if (h.kind === 'hammer') this.toggleDemolish();
    else if (h.kind === 'cat') { this.pickFirst(h.cat); this.tray.leap(this.current().key); G.audio?.ui?.('tab', 0.5); }
    else { const pc = piece(h.key)!; if (!this.unlocked(pc)) { this.tray.refuse(); G.audio?.ui?.('dryfire', 0.4); if (G.local) bus.emit('think', G.local, `Not yet: ${whereToFind(pc)}.`); return; } this.select(h.key); this.tray.leap(h.key); G.audio?.ui?.('tc_clack_up', 0.5); }
  }

  /** E on an object (popup-free default use); true = handled */
  useObject(p: Player, o: TileObject): boolean {
    const d = objDef(o.key); if (!d) return false;
    if (isSite(o)) { this.tend(p, o); return true; }
    if (isPlanter(o)) return this.farm.use(p, o);
    if (o.key === 'bld_compactor') { this.compact(p, o); return true; }
    if (o.key === 'bld_beacon' || o.key === 'bld_camp_flag') {
      const s = this.settle.cache.get(o.uid);
      bus.emit('think', p, s ? `${s.rank}. Defence ${s.def}, comfort ${s.comfort}, food ${s.food}, power ${s.power}.` : 'The beacon blinks. Everything near it is mine.');
      return true;
    }
    return false;
  }

  /** context-menu options for build pieces (bus 'objectMenu') */
  private menuFor(p: Player, o: TileObject, out: MenuOption[]) {
    const d = objDef(o.key);
    if (d?.tags?.includes('bld_frame')) {
      const pc = piece(o.state.piece as string);
      out.unshift({ label: pc && siteFull(o, pc) ? `Build ${pc.name}` : `Bring materials: ${pc?.name ?? ''}`, action: () => this.tend(p, o) });
      out.push({ label: 'Take the drawing up', danger: true, action: () => this.demolishAt(p, { kind: 'frame', o }) });
      return;
    }
    if (isPlanter(o)) {
      for (let i = out.length - 1; i >= 0; i--) if (/^(Crop|Water|Harvest|Pull up|Fertilize)/.test(out[i].label)) out.splice(i, 1);
      out.unshift({ label: this.farm.verb(p, o), action: () => this.farm.use(p, o) }, ...this.farm.options(p, o));
    }
    if (o.key === 'bld_beacon' || o.key === 'bld_camp_flag') out.unshift({ label: 'Check the settlement', action: () => this.useObject(p, o) });
    if (pieceForObj(o.key) && o.state.built && upgradeOf(pieceForObj(o.key)!.key)) {
      const to = upgradeOf(pieceForObj(o.key)!.key)!;
      out.push({ label: `Upgrade to ${to.name}`, action: () => this.upgradeAt(p, { kind: 'piece', o }) });
    }
    if (o.key === 'bld_compactor') out.unshift({ label: 'Compact 3 scrap into sheet metal', disabled: this.countOf(p, 'scrap_metal') < 3 ? 'needs 3 scrap metal' : false, action: () => this.compact(p, o) });
    if (pieceForObj(o.key) && o.state.built) out.push({ label: 'Cut it apart (salvage half)', danger: true, action: () => this.demolishAt(p, { kind: 'piece', o }) });
  }

  private compact(p: Player, o: TileObject) {
    if (this.countOf(p, 'scrap_metal') < 3) { bus.emit('think', p, 'It wants three pieces of scrap.'); return; }
    const zk = p.zoneKey;
    queueAt(p, o.x + 0.5, o.y + 0.5, new UseObjectAction(p, 'Compact', 2.2, 'push', () => {
      if (this.countOf(p, 'scrap_metal') < 3) return;
      this.takeMats(p, [['scrap_metal', 3]]);
      op('objState', { z: zk, uid: o.uid, patch: { down: true } });
      G.audio?.at?.('slam_hydraulic', o.x + 0.5, o.y + 0.5, 1);
      sparks(o.x + 0.5, 0.4, o.y + 0.5, 18, 3.5);
      if (p.isLocal) { shake(0.35); punch(0.04); }
      setTimeout(() => op('objState', { z: zk, uid: o.uid, patch: { down: false } }), 700);
      p.inv.add(createItem('sheet_metal'));
      bus.emit('inventoryChanged', p);
      bump('bld_compact');
    }), 1.5);
  }

  private hoverOf(t: PickTarget | null): Hover {
    if (!t) return null;
    if (t.kind === 'object') {
      const tags = objDef(t.obj.key)?.tags || [];
      if (tags.includes('bld_frame')) return { kind: 'frame', o: t.obj };
      if (tags.includes('build') && pieceForObj(t.obj.key)) return { kind: 'piece', o: t.obj };
      return null;
    }
    if (t.kind === 'edge') {
      const z = G.zones.get(G.local?.zoneKey ?? ''); if (!z) return null;
      const k = builtWalls(z)[edgeKey(t.x, t.y, t.side)];
      return k ? { kind: 'wall', x: t.x, y: t.y, side: t.side, key: k } : null;
    }
    return null;
  }

  private wallSalvage(z: Zone, x: number, y: number, side: 0 | 1) {
    const out = ['plank'];
    if (Math.random() < 0.35) out.push('wire');
    if (Math.random() < 0.22) out.push('pipe');
    if (Math.random() < 0.18) out.push('scrap_metal');
    if (Math.random() < 0.06) out.push('steel_frame');
    const cx = side === 0 ? x + 0.5 : x, cz = side === 0 ? y : y + 0.5;
    for (const k of out) {
      const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random();
      op('dropFloor', { z: z.key, item: serializeItem(createItem(k)), x: cx, zz: cz, y: 1.1, v: [Math.cos(a) * sp, 1 + Math.random(), Math.sin(a) * sp] });
    }
  }

  /** a wall this crew built under the cursor (walls are not pickable edges): sample the ray at mid-wall height and at the floor */
  private wallUnderCursor(p: Player): Hover {
    const z = G.zones.get(p.zoneKey); if (!z) return null;
    const W = builtWalls(z);
    if (!Object.keys(W).length) return null;
    const h = z.heightAt(Math.floor(p.x), Math.floor(p.z));
    for (const yy of [h + 1.3, h + 0.6, h]) {
      const wp = G.pr.screenToWorld(G.input.mouseX, G.input.mouseY, yy); if (!wp) continue;
      const tx = Math.floor(wp.x), ty = Math.floor(wp.z), fx = wp.x - tx, fy = wp.z - ty;
      const cands: [number, number, 0 | 1, number][] = [[tx, ty, 0, fy], [tx, ty + 1, 0, 1 - fy], [tx, ty, 1, fx], [tx + 1, ty, 1, 1 - fx]];
      cands.sort((a, b) => a[3] - b[3]);
      for (const [x, y, side, d] of cands) { if (d > 0.3) break; const k = W[edgeKey(x, y, side)]; if (k) return { kind: 'wall', x, y, side, key: k }; }
    }
    return null;
  }

  // ================================================================= update
  update(dt: number, dh: number) {
    const inp = G.input, p = G.local;
    if (inp.hit('build') && p) this.toggle(!this.active);
    if (p) this.hands(dt, p);
    if (this.active && p) this.updateMode(dt, p);
    this.sheet(dt, p); this.sites.update(dt);
    this.farm.update(dh);
    this.settle.update(dt, this.active);
    try { this.camp.update(dt, dh); } catch (e) { console.warn('camp', e); }
    try { this.gather.update(dt); } catch (e) { console.warn('gather', e); }
    this.defT -= dt; if (this.defT <= 0) { this.defT = 0.5; this.defences(); }
    this.stoveT -= dt; this.stoves();
  }

  /** E beside a site or a marked crate, whether the blueprint is out or not */
  private hands(dt: number, p: Player) {
    const inp = G.input, busy = this.joining, hov = G.ui?.hover, own = fpOwner(), other = !this.active && hov?.kind === 'object' && !isSite(hov.obj);
    if (inp.hit('interact')) this.stock.look();
    this.stock.update(dt, p, this.active, this.active ? this.moving?.pc ?? this.current() : null, busy); if (busy) { consume('interact', 'jump'); return; }
    if (this.onward && !p.actions.busy) { this.onward = false; const o = this.stock.near().find((q) => reachTo(p, q) < 2.2 && siteFull(q, sitePiece(q)!)); if (o) { this.join(p, o, true); return; } }
    if (inp.textFocus || p.body.dead || p.inVehicle || (own && own !== 'tray') || G.transitioning) return;
    if (this.stock.key(dt, p, !other && inp.hit('interact'), inp.down('interact'))) consume('interact');
  }
  private updateMode(dt: number, p: Player) {
    const inp = G.input, pad = inputDevice() === 'pad';
    if (p.body.dead || p.inVehicle) { this.toggle(false); return; }
    // keys
    if (inp.hit('pause')) { consume('pause'); if (this.moving || this.run || this.demolish) { this.moving = null; this.run = null; this.demolish = false; this.viewT = 0; } else { this.toggle(false); return; } }
    if (inp.hit('rotate')) this.rotateGhost();
    if (inp.keyHit('BracketRight')) this.cycle(1);
    if (inp.keyHit('BracketLeft')) this.cycle(-1);
    if (inp.keyHit('Tab')) { this.nextCat(inp.keys.has('ShiftLeft') ? -1 : 1); inp.pressed.delete('Tab'); }
    if (inp.wheel && !inp.keys.has('ShiftLeft') && !inp.keys.has('AltLeft')) this.cycle(Math.sign(inp.wheel));
    const th = pad ? null : this.tray.hit(inp.mouseX, inp.mouseY);
    if (!!th !== this.overTray) { this.overTray = !!th; inp.pointerOverUI = !!th; }
    if (th && inp.mousePressed[0]) { this.trayClick(th); inp.mousePressed[0] = false; }
    const over = inp.pointerOverUI, z = G.getZone(p.zoneKey), aim = pad ? this.aim(p, z) : null, sc = aim ? G.pr.worldToScreen(new THREE.Vector3(aim.x, 0.2, aim.z)) : null;
    const t = over ? null : pick(sc?.x ?? inp.mouseX, sc?.y ?? inp.mouseY, { ignore: p });
    this.hover = this.moving ? null : this.hoverOf(t) ?? (over ? null : this.wallUnderCursor(p));
    const h = this.hover;
    if (inp.keyHit('Delete')) this.demolishAt(p, h);
    if (inp.keyHit('Backspace')) this.undo(p);
    if (inp.keyHit('KeyU') && h && h.kind !== 'frame') { this.upgradeAt(p, h); this.viewT = 0; }
    const press = !over && !this.joining && (inp.mousePressed[0] || (pad && (inp.hit('interact') || inp.hit('primary')))), pc = this.moving?.pc ?? this.current();
    if (pad) consume('interact');
    // a run of walls or floor: press, drag, let go
    if (press && !this.moving && !this.demolish && !h && runs(pc) && !pad) { const s = this.spotAt(p, pc); if (s) { this.run = { x: s.x, y: s.y, side: s.side, spots: [s] }; this.mouseT = performance.now(); } }
    else if (press) { this.mouseT = performance.now(); this.worldClick(p); }
    if (!over) inp.mousePressed[0] = false;
    if (this.joining) this.run = null;
    if (this.run) {
      this.run.spots = this.runSpots(z, p, pc);
      if (!inp.mouseDown[0]) { const r = this.run.spots; this.run = null; let n = 0; for (const s of r) if (s.ok || r.length === 1) { if (!this.place(p, pc, s)) break; n++; } if (n > 1) shake(0.1); }
    }
    // right button on something built: it shudders, then comes apart
    const dk = h ? (h.kind === 'wall' ? edgeKey(h.x, h.y, h.side) : 'o' + h.o.uid) : '';
    if (inp.mousePressed[2] && this.moving) { this.moving = null; this.viewT = 0; }
    else if (inp.mouseDown[2] && dk && !over && !p.actions.busy) { if (dk !== this.downOn) { this.downOn = dk; this.downT = 0; } this.downT += dt; if (this.downT > 0.5) { this.downT = -9; this.demolishAt(p, h); } } else { this.downT = 0; this.downOn = ''; }
    // the piece on its coil (not over the tray, not while the pointer rests on something it could pick up or take down)
    const free = !over && !this.joining && !this.demolish && (this.moving || this.run || !h || (h.kind === 'piece' && flat(h.o.key) && !flat(pc.obj ?? '')));
    this.spot = free ? this.spotAt(p, pc, this.moving?.h) : null;
    this.held.update(dt, pc, this.spot ? this.plot(z, pc, this.spot) : null, this.run ? this.run.spots.map((s) => this.plot(z, pc, s)) : []);
    if ((this.viewT -= dt) <= 0 || !this.view) { this.viewT = 0.25; this.view = this.trayView(p, pc); }
    this.tray.update(dt, this.view);
  }
  private plot(z: Zone, pc: Piece, s: Spot): Plot {
    const y = z.heightAt(s.x, s.y); if (pc.kind !== 'obj') return { x: s.side === 0 ? s.x + 0.5 : s.x, y, z: s.side === 0 ? s.y : s.y + 0.5, turn: s.side === 0 ? 0 : Math.PI / 2, ok: s.ok };
    const [w, d] = foot(pc, s.rot); return { x: s.x + w / 2, y, z: s.y + d / 2, turn: TURN[s.rot], ok: s.ok };
  }
  /** what the sheet draws this frame: the wave, the claims, the plot under the piece, what is in the way */
  private sheet(dt: number, p: Player | null) {
    const u = this.ink.u, k = 1 - Math.exp(-dt * 14); this.ink.update(dt); if (this.ink.r <= 0) return;
    let n = 0; if (p) { const z = G.zones.get(p.zoneKey); if (z) for (const o of z.objects.values()) if (CLAIM_OBJS[o.key] && o.state.built && n < 4) u.uClaim.value[n++].set(o.x + 0.5, o.y + 0.5, this.claimRadius(o), 0); } u.uClaimN.value = n;
    this.stock.marks.forEach((m, i) => { if (i < 14) u.uMark.value[i].set(...m.box); }); u.uMarkN.value = Math.min(14, this.stock.marks.length);
    const s = this.active ? this.spot : null, pc = this.moving?.pc ?? this.current(), h = this.active && !s && !this.run ? this.hover : null;
    if (s && !this.run) { const b: Box = pc.kind === 'obj' ? [s.x, s.y, s.x + foot(pc, s.rot)[0], s.y + foot(pc, s.rot)[1]] : s.side === 0 ? [s.x, s.y - 0.08, s.x + 1, s.y + 0.08] : [s.x - 0.08, s.y, s.x + 0.08, s.y + 1]; u.uFoot.value.set(...b); u.uFootOk.value = s.ok ? 1 : -1; }
    else if (h && h.kind !== 'frame') { const b: Box = h.kind === 'wall' ? (h.side === 0 ? [h.x, h.y - 0.1, h.x + 1, h.y + 0.1] : [h.x - 0.1, h.y, h.x + 0.1, h.y + 1]) : this.boxOf(h.o); u.uFoot.value.set(...b); u.uFootOk.value = this.demolish || this.downT > 0 ? -1 : 1; }
    else u.uFootOk.value = 0;
    const down = h && (this.demolish || this.downT > 0) ? (h.kind === 'wall' ? ([h.x, h.y, h.x + (h.side === 0 ? 1 : 0), h.y + (h.side === 0 ? 0 : 1)] as Box) : this.boxOf(h.o)) : null, box = s && !s.ok ? s.box : down;
    if (box) { const g = box[0] === box[2] || box[1] === box[3] ? 0.09 : 0; u.uStop.value.set(box[0] - g, box[1] - g, box[2] + g, box[3] + g); } u.uStopK.value += ((box ? (down ? 0.55 + Math.max(0, this.downT) : 1) : 0) - u.uStopK.value) * k;
    u.uReachR.value = REACH; u.uReach.value += ((s && s.why === 'too far' ? 1 : 0) - u.uReach.value) * k;
  }
  private trayView(p: Player, pc: Piece): TrayView {
    const st = (q: Piece): PieceState => (this.canAfford(p, q) ? 'ok' : 'poor');
    const list = [...this.shelf(this.cat).map((q) => ({ pc: q, st: st(q) })), ...this.nextOnes(this.cat).map((q) => ({ pc: q, st: 'next' as PieceState }))], h = this.hover;
    const v: TrayView = { cat: this.cat, sel: this.current().key, list, cats: new Set(CATS.filter((c) => this.shelf(c).length || this.nextOnes(c).length)), demolish: this.demolish, sheet: { pc, pre: '', cost: this.moving ? [] : this.costOf(p, pc) } }, sh = v.sheet;
    // pointing at a site: what it has so far; at something built: what it steps up to; with the hammer out: what comes back
    if (h?.kind === 'frame' && !this.moving) { const q = sitePiece(h.o)!; sh.pc = q; sh.cost = this.demolish ? needsOf(h.o, q).filter((n) => n.have).map((n) => ({ key: n.key, have: 0, need: n.have, give: true })) : this.costOf(p, q, h.o); }
    else if (h && h.kind !== 'frame' && !this.moving) {
      const from = h.kind === 'wall' ? piece(h.key) : pieceForObj(h.o.key), to = from ? upgradeOf(from.key) : null; sh.pc = from ?? null; sh.cost = [];
      if (from && this.demolish) sh.cost = this.refundLine(from, 0.5); else if (to && this.unlocked(to)) { sh.pc = to; sh.pre = '\u2191 '; sh.cost = upgradeCost(to).map(([k, n]) => ({ key: k, have: packHas(p, k), need: n })); }
    } else if (this.demolish) sh.pc = null;
    return v;
  }
  private refundLine(pc: Piece, frac: number): SheetCost[] {
    return pc.cost.map(([k, n]) => ({ key: k, have: 0, need: frac >= 1 ? n : Math.max(k === pc.cost[0][0] ? 1 : 0, Math.floor(n * frac)), give: true })).filter((c) => c.need > 0);
  }

  // ================================================================= upgrades (U)
  upgradeAt(p: Player, h: Hover): boolean {
    if (!h || h.kind === 'frame') return false;
    return this.camp.upgrade(p, h, {
      has: (c) => this.missing(p, c),
      take: (c) => this.takeMats(p, c),
      unlocked: (pc) => this.unlocked(pc),
    });
  }

  // ================================================================= settlement machines
  /** turrets shoot hostiles, spikes hurt what walks on them (host) */
  private defences() {
    if (G.role === 'client' || !G.creatures) return;
    const zones = new Set<string>(); for (const pl of G.players.values()) zones.add(pl.zoneKey);
    for (const zk of zones) {
      const z = G.zones.get(zk); if (!z) continue;
      const cs: any[] = [];
      for (const c of (G.creatures.creatures?.values?.() || []) as Iterable<any>) if (!c.dead && c.zoneKey === zk && !c.tamedBy && !c.sp?.flags?.companion && !c.sp?.flags?.immortal && !c.mem?.thrall) cs.push(c);
      if (!cs.length) continue;
      for (const o of z.objects.values()) {
        if (o.key === 'bld_turret') this.turret(z, o, cs);
        else if (o.key === 'bld_spikes') for (const c of cs) if (Math.floor(c.x) === o.x && Math.floor(c.z) === o.y) G.creatures.damage('spikes', c.id, 6, o.x + 0.5, o.y + 0.5, 0);
      }
    }
  }
  private turret(z: Zone, o: TileObject, cs: any[]) {
    const ox = o.x + 0.5, oz = o.y + 0.5, R = o.state.manned ? 9 : 7;
    let best: any = null, bd = R;
    for (const c of cs) { const d = Math.hypot(c.x - ox, c.z - oz); if (d < bd) { bd = d; best = c; } }
    if (!best) return;
    const yaw = Math.atan2(best.x - ox, best.z - oz);
    const yq = ((Math.round(yaw / (Math.PI / 4)) % 8) + 8) % 8;
    const last = this.turretSeen.get(o.uid) ?? 0;
    if (yq !== (o.state.yq ?? 0) && G.time - last > 0.8) { this.turretSeen.set(o.uid, G.time); op('objState', { z: z.key, uid: o.uid, patch: { yq } }); }
    G.creatures.damage('turret', best.id, (o.state.manned ? 7 : 5) + Math.random() * 3, ox, oz, 0.6);
    if (z.key === G.local?.zoneKey) {
      G.audio?.at?.('nail_shot', ox, oz, 0.8);
      G.pointLight(ox, 1.1, oz, 0xffd080, 2.5, 4);
      const dx = (best.x - ox) / bd, dz = (best.z - oz) / bd;
      sparks(ox + dx * 0.5, 1.05, oz + dz * 0.5, 4, 2.5);
      sparks(best.x, 0.8, best.z, 3, 1.5);
    }
    bus.emit('noise', { x: ox, z: oz, radius: 18, kind: 'gun', zone: z.key });
  }
  /** lit drum stoves glow and flicker (visual, local zone) */
  private stoves() {
    const p = G.local; const z = p ? G.zones.get(p.zoneKey) : null; if (!z) return;
    if (this.stoveT > 0) { for (const o of this.litStoves) G.pointLight(o.x + 0.5, 0.7, o.y + 0.5, 0xff8a3a, 1.1 + Math.sin(G.time * 13 + o.x) * 0.25, 5); return; }
    this.stoveT = 1;
    this.litStoves.length = 0;
    for (const o of z.objects.values()) if (o.key === 'bld_stove' && o.state.lit && Math.hypot(o.x - p!.x, o.y - p!.z) < 25 && this.litStoves.length < 3) this.litStoves.push(o);
  }
  private litStoves: TileObject[] = [];
}
