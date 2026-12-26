// AT THE TABLE (round 43). One view for every table (sets.ts dresses it, rack.ts hangs what can be made, acts.ts are the
// moves): the top fills the screen under its own lamps, the room is still there behind it and still running. Choose a
// thing and its makings hop out of the pack onto the boards, then it is made by hand in two or three moves. Hold on a
// thing that was made before and the hands do it on their own. The finished thing goes up to the light, turns round and
// drops into the pack.
import * as THREE from 'three';
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { setPadMenuCheck } from '../../core/gamepad';
import { fpGroup, fpClaim, fpRelease, fpOwner, fpCamera } from '../../fp/fp';
import { panicLocks, panicFumble } from '../../game/panic';
import { talentMul } from '../../survival/talents';
import { craftSpeed } from '../../build/speed';
import { hasUnlock } from '../../game/research';
import { Spring } from '../../build/bp/held';
import { CraftAction, checkRecipe, matches } from '../../interact/crafting';
import { itemDef, itemName, allItemDefs, type Item } from '../../items/item';
import type { TileObject } from '../../world/zone';
import { makeArm, poseArm, makeItemObj, fitItemObj, standUp, itemAlign, fpMat, pointerRay, Particles, keepEye, clamp01, type Arm, type ItemObj } from '../fpKit';
import { shadowBlob } from '../fpScene';
import { storeItems } from '../stores';
import type { HandPose } from '../../fp/handRig';
import { kindOf, mended, movesOf, madeBefore, noteMade, partKey, type Entry, type Kind } from './kinds';
import { setFor, type SetUp } from './sets';
import { Rack, tone, type Prod } from './rack';
import { Work, inkItem } from './work';
import { makeAct, isRaw } from './acts';
import type { Act, Ctx, View } from './act';
import { craftModel, craftNow, sheetLights, type CraftModel } from './look';
import { Glints } from './games/kit';
import { qteAssist } from '../../core/assist';
import { TakeApart, learnFrom, worth } from './find';
import './tables.css';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _w = V(), _u = V(), UP = V(0, 1, 0), HUD = 0.3;
const NAME = 'bench', PACK = V(-0.72, 0.13, 0.25);
/** the camera's place over the top: at rest, and leaning in over the work */
const IDLE = V(0, -0.33, -2), MAT = V(0, -0.04, -1.78), CLOSE = V(0, -0.09, -1.34);
/** the tables rebuilt in the look of the sheets (round 47), and the models each stands on */
const SHEETED: Partial<Record<Kind, CraftModel[]>> = { wood: ['cr_wood', 'cr_wood_top', 'cr_wood_kit'], sew: ['cr_wood', 'cr_sew', 'cr_sew_top', 'cr_sew_mc', 'cr_sew_kit'] };
interface Want { p: THREE.Vector3; pose: HandPose; roll: number; from: [number, number, number] | null }
/** one thing laid out for the work */
interface Part { o: ItemObj; sh: THREE.Mesh; at: THREE.Vector3; y: number; t: number; keep: boolean; miss: boolean; landed: boolean; gone: number; to: THREE.Vector3 | null; aside: THREE.Vector3 | null }
interface Need { at: THREE.Vector3; el: HTMLElement }
interface Out { o: ItemObj; g: THREE.Group; t: number; from: THREE.Vector3; big: boolean; dx: number }
type Phase = 'idle' | 'laid' | 'work' | 'quick' | 'show';
/** what a recipe wants of the place rather than of the pack, as a thing that can be drawn */
const PLACE: [RegExp, string][] = [[/heat/, 'lighter'], [/water/, 'water_bottle'], [/electric/, 'battery'], [/^light/, 'flashlight'], [/bench/, 'hammer']];
/** a skill it wants: the manual that teaches it, with the level on it */
const manual = (skill: string) => ({ foraging: 'mag_survival', doctor: 'mag_firstaid', welding: 'mag_mechanics' } as Record<string, string>)[skill] ?? 'mag_' + skill;

export class TableView {
  open = false; kind: Kind = 'mat'; phase: Phase = 'idle';
  private top = new THREE.Group(); private set!: SetUp; private rack = new Rack(() => this.set); private laid = new THREE.Group(); private wk = new THREE.Group();
  private arms: Arm[] = []; private spark!: Particles; private grit!: Particles; private rc = new THREE.Raycaster(); private pack: THREE.Group | null = null; private packS = new Spring(0, 240, 9);
  private hov: Prod | null = null; private sel: Prod | null = null; private keyed: Prod | null = null; private parts: Part[] = []; private needs: Need[] = []; private work: Work | null = null; private acts: Act[] = []; private ai = -1; private taken = false; private outs: Out[] = [];
  private quick = { t: 0, dur: 1, beat: 0 }; private holdT = 0; private laidT = 0; private endT = 0; private wrap = 0; private ok = false;
  private px = 0; private py = 0; private down = false; private hit = false; private up = false; private lp = V(); private last = 0; private t = 0; private dirty = true; private suspended = false; private rep = false; private dread = 0;
  private zoom = new Spring(0, 70, 15); private foc = V(0, 0, 0.09); private rise = new Spring(1, 90, 13); private kickY = new Spring(0, 300, 14); private sway = new Spring(0, 40, 3); private lampAt: THREE.Vector3[] = [];
  private root!: HTMLDivElement; private nameEl!: HTMLDivElement; private rpEl!: HTMLDivElement; private nameSig = '';
  private want: { r: Want; l: Want } = { r: { p: V(0.34, 0.02, 0.24), pose: 'relaxed', roll: Math.PI, from: null }, l: { p: V(-0.42, 0.02, 0.24), pose: 'relaxed', roll: Math.PI, from: null } };
  /** the eye: what it looks at, that point's place before it, how far it is tipped and turned */
  private eye = { at: V(), s: IDLE.clone(), pitch: 0.66, yaw: 0 }; private blow = new Spring(0, 260, 15); private hud = new THREE.Group(); private glints!: Glints; private oldL = new THREE.Group(); private newL = new THREE.Group();
  /** the checks play the moves with the moves' own sure hand */
  auto = false;

  private build() {
    if (this.root) return; setPadMenuCheck(() => this.open); const r = (this.root = document.createElement('div')); r.className = 'cwk'; document.body.appendChild(r); const el = (c: string) => { const d = document.createElement('div'); d.className = 'cwk-t ' + c; r.appendChild(d); return d; }; this.nameEl = el('cwk-name'); this.rpEl = el('cwk-rp');
    r.addEventListener('pointerdown', (e) => { if (e.button === 2) { this.back(); return; } this.px = e.clientX; this.py = e.clientY; this.keyed = null; this.down = this.hit = true; });
    window.addEventListener('pointermove', (e) => { if (this.open) { this.px = e.clientX; this.py = e.clientY; this.keyed = null; } }); window.addEventListener('pointerup', () => { if (this.down) this.up = true; this.down = false; }); window.addEventListener('pointercancel', () => { this.down = false; });
    r.addEventListener('contextmenu', (e) => e.preventDefault()); r.addEventListener('wheel', (e) => { this.roll(Math.sign(e.deltaY)); e.preventDefault(); }, { passive: false }); window.addEventListener('keydown', (e) => this.key(e), true); window.addEventListener('keyup', (e) => { if (this.open && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { if (this.down) this.up = true; this.down = false; } }, true);
    bus.on('inventoryChanged', () => { this.dirty = true; }); bus.on('fpLost', (n: string) => { if (n === NAME && this.open) { this.suspended = true; this.root.classList.remove('on'); } }); bus.on('fpChange', (n: string | null) => { if (n === null && this.open && this.suspended) setTimeout(() => this.resume(), 0); });
    // the room goes on: a blow ends the work, a noise swings the lamp and rattles what hangs
    bus.on('playerHit', (p: unknown) => { if (this.open && p === G.local) { this.snd('crash', 0.5); this.close(); } });
    bus.on('noise', (n: { x: number; z: number; radius: number; by?: string; zone?: string }) => { const p = G.local; if (!this.open || !p || n.by === p.id || (n.zone && n.zone !== p.zoneKey)) return; const k = clamp01(1 - Math.hypot(n.x - p.x, n.z - p.z) / Math.max(6, n.radius)); if (k > 0.05) this.shudder(k); });
    const g = fpGroup(NAME), L = this.oldL; L.add(new THREE.HemisphereLight(0xfff2e0, 0x8a7a68, 1.25)); const f = new THREE.DirectionalLight(0xa8c8ff, 0.9); f.position.set(-0.9, 0.7, 0.6); L.add(f, f.target); sheetLights(this.newL); this.hud.position.z = -HUD; this.hud.scale.setScalar(HUD); this.glints = new Glints(); g.add(L, this.newL, this.hud, this.glints.g);
    this.top.add(this.rack.g, this.laid, this.wk); g.add(this.top); this.spark = new Particles(220, true, 3); this.grit = new Particles(220, false, 3); g.add(this.spark.points, this.grit.points); for (const s of [1, -1] as const) { const a = makeArm(s, 1.42); g.add(a.root); this.arms.push(a); }
  }
  /** something out there: the lamp swings, what hangs rattles, grit comes down */
  private shudder(k: number) { this.sway.v += (Math.random() < 0.5 ? -1 : 1) * k * 2.4; this.rack.shake(k); this.dread = Math.max(this.dread, k); if (k > 0.35) { this.kickY.v -= k * 0.6; this.emit(this.grit, this.top.localToWorld(_v.set((Math.random() - 0.5) * 1.2, 0.62, -0.3)), 12, 0xb8a888, 0.35); } }
  private snd(k: string, v = 0.4) { G.audio?.ui?.(k, v); }
  private emit(s: Particles, w: THREE.Vector3, n: number, c: number, v = 0.5) { s.emit(w.x, w.y, w.z, n, c, v, 0.6); }

  // ---------------------------------------------------------------- sit down, get up
  /** sit down at a table (null = unroll the mat where you stand) */
  show(o: TileObject | null) {
    const p = G.local, k = kindOf(o); if (!p || !k || k === 'cook' || p.body.dead || this.open) return; if (panicLocks('craft')) { panicFumble('craft'); return; } const ms = SHEETED[k]; if (ms && !ms.every(craftNow)) { void this.warm(k).then(() => { if (ms.every(craftNow)) this.show(o); }); return; }
    this.build(); this.kind = k; if (!fpClaim(NAME, 3, { cinematic: 'full', eyePitch: this.pitch })) return;
    if (G.ui?.inventory?.open) G.ui.inventory.toggle(false); if (this.set) this.top.remove(this.set.g); this.set = setFor(k); this.top.add(this.set.g); this.lampAt = this.set.lamps.map((l) => l.spot.position.clone()); this.open = true; this.suspended = false;
    G.hudBody?.setHidden?.('bench', true); G.input.pointerOverUI = true; this.root.classList.add('on'); G.pr.overlayLit = true; const sheet = !!SHEETED[k]; G.pr.overlaySheet = this.newL.visible = sheet; this.oldL.visible = !sheet; this.eye.at.set(0, 0, 0); this.eye.s.copy(this.set.rack.lie ? MAT : IDLE); this.eye.yaw = 0; document.body.classList.add('cwk-on'); this.clear(); this.rack.clear(); this.dirty = true; this.rise.x = 1; this.rise.v = 0; this.zoom.x = this.zoom.v = 0; this.dread = 0; this.down = this.hit = this.up = false; this.keyed = this.hov = null; this.last = performance.now(); this.packUp();
    this.snd(k === 'mat' ? 'carpet_rustle' : 'ct_open', k === 'mat' ? 0.5 : 0.8); if (k !== 'mat') this.snd('switch', 0.3); bus.emit('tableOpen', p, k);
  }
  /** a table's models, fetched while there is time */
  private warming = new Map<Kind, Promise<unknown>>();
  warm(k: Kind) { let w = this.warming.get(k); if (!w) this.warming.set(k, (w = Promise.all((SHEETED[k] ?? []).map(craftModel)).catch((e) => { this.warming.delete(k); console.warn('craft models', e); }))); return w; }
  private get pitch() { return this.kind === 'mat' ? 50 : 24; }
  private resume() { if (!this.open || fpOwner() || !fpClaim(NAME, 3, { cinematic: 'full', eyePitch: this.pitch })) return; keepEye(NAME, this.pitch); this.suspended = false; this.root.classList.add('on'); G.input.pointerOverUI = true; this.dirty = true; }
  close() {
    if (!this.open) return; this.open = false; this.clear(); this.root.classList.remove('on', 'work'); document.body.classList.remove('cwk-on'); G.hudBody?.setHidden?.('bench', false); G.pr.overlayLit = G.pr.overlaySheet = false; this.word(this.nameEl, null); this.word(this.rpEl, null);
    if (fpOwner() === NAME) fpRelease(NAME); G.input.pointerOverUI = false; this.down = false; bus.emit('tableClose', G.local);
  }
  /** one step back: put the work down, or get up */
  back() { if (this.phase === 'work' || this.phase === 'laid' || this.phase === 'quick') { this.snd('bag_place', 0.4); this.clear(); this.dirty = true; } else if (this.phase !== 'show') this.close(); }
  private key(e: KeyboardEvent) {
    if (!this.open || this.suspended || G.input.textFocus) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; const b = G.input.bindings, c = e.code; G.input.pressed.delete(c);
    if (c === 'Escape' || c === 'Backspace') { this.back(); return; } if (b.craft?.includes(c)) { this.close(); return; }
    if (c === 'Enter' || c === 'Space' || c === 'KeyE') { this.down = this.hit = true; return; } if (this.phase !== 'idle' && this.phase !== 'laid') return; if (c === 'KeyR') { this.turn(e.shiftKey ? -1 : 1); return; }
    const ny = this.set.rack.ny, d = c === 'ArrowRight' || c === 'KeyD' ? ny : c === 'ArrowLeft' || c === 'KeyA' ? -ny : c === 'ArrowDown' || c === 'KeyS' ? 1 : c === 'ArrowUp' || c === 'KeyW' ? -1 : 0; if (d) this.step(d);
  }
  /** a pad at the table: the left stick carries the pointer, the cross walks the rack, the shoulders turn a thing
   *  to its other ways, A presses, B steps back */
  private padHeld = new Set<number>();
  private pad(dt: number) {
    let g: Gamepad | null = null; try { g = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected) ?? null; } catch { return; } if (!g) return; const on = (i: number) => !!g!.buttons[i] && (g!.buttons[i].pressed || g!.buttons[i].value > 0.5), fresh = (i: number) => { const v = on(i), was = this.padHeld.has(i); if (v) this.padHeld.add(i); else this.padHeld.delete(i); return v && !was; };
    const ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.hypot(ax, ay) > 0.18) { const v = innerHeight * (this.phase === 'work' ? 0.85 : 1.2) * dt; this.px = Math.max(0, Math.min(innerWidth, this.px + ax * v)); this.py = Math.max(0, Math.min(innerHeight, this.py + ay * v)); this.keyed = null; }
    const a = this.padHeld.has(0) || this.padHeld.has(7); if (fresh(0) || fresh(7)) this.down = this.hit = true; else if (a && !on(0) && !on(7)) { if (this.down) this.up = true; this.down = false; } if (fresh(1)) this.back(); for (const [i, d] of [[4, -1], [5, 1]]) if (fresh(i)) this.turn(d); const ny = this.set.rack.ny; for (const [i, d] of [[14, -ny], [15, ny], [12, -1], [13, 1]]) if (fresh(i) && (this.phase === 'idle' || this.phase === 'laid')) this.step(d);
  }
  /** keys walk the rack */
  step(d: number) { const l = this.rack.prods, was = this.keyed ?? this.hov, i = was ? Math.max(0, Math.min(l.length - 1, l.indexOf(was) + d)) : 0, q = l[i]; if (!q) return; if (this.phase === 'laid') this.clear(); this.rack.see(q); this.keyed = q; this.snd('ct_pick', 0.5); q.y.v += 0.8; }
  /** the wheel turns the thing under the pointer to its other ways; anywhere else it moves the rack on */
  private pagedAt = 0;
  private roll(d: number) { const l = this.t - this.pagedAt > 0.5 && this.turn(d); if (!l) { this.pagedAt = this.t; this.page(d); } }
  /** turn the thing under the pointer (or the one laid out) to another way of making it */
  turn(d: number) {
    if (this.phase !== 'idle' && this.phase !== 'laid') return false; const laid = this.phase === 'laid' && (!this.hov || this.hov === this.sel), q = laid ? this.sel : this.hov; if (!q || !this.rack.turn(q, d)) return false;
    this.snd('cloth', 0.3); this.snd('ct_pick', 0.4); if (laid) { this.choose(q); this.laidT = -0.8; } return true;
  }
  private page(d: number) { if (this.phase === 'idle' || this.phase === 'laid') { if (this.rack.page(d)) this.snd('cloth', 0.25); } }
  /** the pack leans at the left of the work: things come out of it and go back in */
  private packUp() {
    if (this.pack) this.top.remove(this.pack); const it = G.local.worn.get('back' as never) as Item | undefined, o = makeItemObj(it?.key ?? 'cloth', fpMat()), g = new THREE.Group(); fitItemObj(o, 0, 0.36, 0.36, 0.3, 3); if (it) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 1.15));
    g.add(o.outer); const b = new THREE.Box3().setFromObject(o.outer); o.outer.position.y -= b.min.y; g.position.set(PACK.x, 0.004, PACK.z); g.rotation.y = 0.5; g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; }); const sb = shadowBlob(0.42, 0.3, 0.5); sb.position.y = 0.001; g.add(sb); this.pack = g; this.top.add(g);
  }

  // ---------------------------------------------------------------- lay the makings out
  private clear() {
    for (const a of this.acts) { if (this.ai >= 0 && a === this.acts[this.ai]) a.end(this.ctx(0)); this.top.remove(a.g); } this.acts = []; this.ai = -1; for (const q of this.parts) this.laid.remove(q.o.outer, q.sh); this.parts = []; for (const n of this.needs) n.el.remove(); this.needs = []; if (this.work) this.wk.remove(this.work.g); this.work = null; for (const o of this.outs) this.top.remove(o.g); this.outs = [];
    this.sel = null; this.phase = 'idle'; this.root?.classList.remove('work'); this.holdT = this.laidT = this.wrap = 0; this.want.r.pose = this.want.l.pose = 'relaxed'; this.word(this.rpEl, null);
  }
  private lay(key: string, at: THREE.Vector3, size: number, keep: boolean, miss: boolean, delay: number) {
    const o = miss ? inkItem(key) : makeItemObj(key, fpMat()); fitItemObj(o, 0, size, size, size * 0.8, 3); standUp(o); o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, keep ? 0.35 : -0.3 + Math.random() * 0.5)); const b = new THREE.Box3().setFromObject(o.outer), y = -b.min.y + 0.004; if (!miss) { o.outer.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; }); tone(o.outer, SHEETED[this.kind] ? 1 : Math.max(0.7, this.set.rack.tone ?? 0.9)); }
    const sh = shadowBlob((b.max.x - b.min.x) * 1.2, (b.max.z - b.min.z) * 1.2, miss ? 0 : 0.5); sh.position.set(at.x, 0.003, at.z); sh.visible = false; o.outer.visible = false; this.laid.add(o.outer, sh); this.parts.push({ o, sh, at, y, t: -delay, keep, miss, landed: false, gone: 0, to: null, aside: null });
  }
  private num(s: string, no: boolean, at: THREE.Vector3) { const el = document.createElement('div'); el.className = 'cwk-t cwk-n on' + (no ? ' no' : ''); el.textContent = s; this.root.appendChild(el); this.needs.push({ at, el }); }
  /** choose a thing: what it is made of comes out of the pack (what is missing is only drawn) */
  private choose(q: Prod) {
    this.clear(); const p = G.local; this.sel = q; this.phase = 'laid'; this.ok = q.ok; this.snd('bag_zip', 0.35); this.packS.v += 1.6;
    if (q.find) { this.lay(q.key, V(0, 0, 0.12), 0.26, false, false, 0.05); return; }
    const r = q.e!.r, chk = checkRecipe(p, r), pool = [...p.allItems().filter((i) => !p.isWorn(i)), ...storeItems(p)], fix = mended(r), use = r.inputs.filter((i) => !i.keep || i === fix), tools = r.inputs.filter((i) => i.keep && i !== fix), place = chk.missing.map((m): [string, string] | null => { const k = PLACE.find(([re]) => re.test(m))?.[1], sk = /^([a-z_]+) (\d+)$/.exec(m); return k ? [k, ''] : sk ? [allItemDefs().some((d) => d.key === manual(sk[1])) ? manual(sk[1]) : 'mag_survival', sk[2]] : null; }).filter((k): k is [string, string] => !!k); this.ok = chk.ok; let i = 0;
    const big = SHEETED[this.kind] ? 1.3 : 1, w = Math.min(0.17 * big, 0.72 / Math.max(1, use.length)), x0 = -((use.length - 1) * w) / 2;
    use.forEach((inp, j) => {
      const n = inp.count ?? 1, got = inp === fix ? chk.picks.find((k) => k.inp === inp)?.items ?? [] : pool.filter((it) => matches(it, inp.item)), part = !!(inp.uses || inp.fluid || inp === fix), have = part ? (chk.picks.some((k) => k.inp === inp) ? 1 : 0) : got.length, key = got[0]?.key ?? partKey(inp.item, pool, () => allItemDefs()), x = x0 + j * w, show = Math.min(3, n);
      for (let c = 0; c < show; c++) this.lay(got[Math.min(c, got.length - 1)]?.key ?? key, V(x + (c - (show - 1) / 2) * 0.045 * big, 0, 0.185 - c * 0.03 * big), Math.min(0.13 * big, w * 0.85), false, part ? !have : c >= have, i++ * 0.075);
      this.num(part ? (inp.fluid ? `${inp.fluid[1]} L` : '') : `${Math.min(have, 99)}/${n}`, part ? !have : have < n, V(x, 0, 0.247));
    });
    tools.forEach((inp, j) => { const got = pool.find((it) => matches(it, inp.item)); this.lay(got?.key ?? partKey(inp.item, pool, () => allItemDefs()), V(this.kind === 'sew' ? -0.4 - j * 0.12 : 0.47 + j * 0.1, 0, 0.17 - j * 0.02), 0.2, true, !got, i++ * 0.075); });
    place.forEach(([k, n], j) => { const at = V(this.kind === 'sew' ? -0.42 - (tools.length + j) * 0.13 : 0.5 + (tools.length + j) * 0.13, 0, 0.15); this.lay(k, at, 0.17, true, true, i++ * 0.075); if (n) this.num(n, true, V(at.x, 0, at.z + 0.1)); });
  }

  // ---------------------------------------------------------------- the work
  private spot(m: Act | null) { return (m && this.set.at[m.move]) ?? V(0, 0.004, 0.09); }
  private main() { let m: Part | undefined; for (const q of this.parts) if (!q.keep && !q.miss && (this.sel?.find || q.o.key !== this.sel?.key) && (!m || itemDef(q.o.key).weight > itemDef(m.o.key).weight)) m = q; return m; }
  private ctx(dt: number): Ctx {
    const a = this.acts[this.ai] ?? null, at = this.spot(a), su = this.auto ? a?.sure ?? null : null, p = su ? su.p.clone() : this.onPlane(at.y + 0.02), v = Math.max(dt, 1e-3); const c: Ctx = {
      top: this.top, set: this.set, at, t: this.t, dt, work: this.work!, main: this.main()?.o.key ?? this.sel?.key ?? 'cloth', out: this.sel?.key ?? '', p, vx: (p.x - this.lp.x) / v, vz: (p.z - this.lp.z) / v, down: this.down, hit: this.hit, up: this.up, taken: this.taken, hud: this.hud, ease: qteAssist().slow ? 1.4 : 1,
      on: (y) => (su ? su.p.clone() : this.onPlane(y)), face: (w) => (su ? su.p.clone() : this.facing(w)), over: () => (su?.over ? su.p.clone() : this.before()),
      spark: (w, n, col, s) => this.emit(this.spark, w, n, col, s), dust: (w, n, col, s) => this.emit(this.grit, w, n, col, s), snd: (k, vol) => this.snd(k, vol), kick: (k) => { this.kickY.v -= k * 0.5; }, punch: (k) => { this.blow.v += k * 9; },
      flash: (w, k = 1) => { const q = this.top.localToWorld(w.clone()); this.glints.at(q, k); this.emit(this.spark, q, Math.round(8 + 14 * k), 0xffd98c, 0.3 + 0.25 * k); },
      hand: (side, w, pose, roll) => { const h = side === 1 ? this.want.r : this.want.l; h.p.copy(w); h.pose = pose; h.roll = roll ?? Math.PI; h.from = null; },
      hold: (side, w, pose, roll, from) => { const h = side === 1 ? this.want.r : this.want.l; h.p.copy(w); h.pose = pose; h.roll = roll ?? Math.PI; h.from = from ?? [side * 0.36, -0.4, -0.1]; },
    }; this.lp.copy(p); return c;
  }
  /** the pointer on the table, `y` over the boards (table space) */
  private onPlane(y: number) { const ray = pointerRay(this.rc, fpCamera(), this.px, this.py), m = new THREE.Matrix4().copy(this.top.matrixWorld).invert(), o = ray.origin.clone().applyMatrix4(m), d = ray.direction.clone().transformDirection(m), k = Math.abs(d.y) < 1e-4 ? 0 : (y - o.y) / d.y; return k > 0 ? o.addScaledVector(d, Math.min(k, 6)) : V(0, y, 0.09); }
  /** the pointer on the plane through a point of the table that faces the eye (table space), and on the gauges' plane */
  private facing(w: THREE.Vector3) { const ray = pointerRay(this.rc, fpCamera(), this.px, this.py), q = this.top.localToWorld(w.clone()), k = (q.z - ray.origin.z) / (ray.direction.z || -1); return this.top.worldToLocal(ray.origin.clone().addScaledVector(ray.direction, k)); }
  private before() { const ray = pointerRay(this.rc, fpCamera(), this.px, this.py), k = (-1 - ray.origin.z) / (ray.direction.z || -1); return ray.origin.clone().addScaledVector(ray.direction, k).setZ(0); }
  private begin() {
    const q = this.sel!; this.phase = 'work'; this.taken = false; this.root.classList.add('work'); for (const n of this.needs) n.el.classList.remove('on');
    // what is not under the hands yet waits to the left
    let k = 0; const mn = this.main(); for (const d of this.parts) if (!d.keep && d !== mn) d.aside = V((SHEETED[this.kind] ? -0.46 : -0.3) - (k % 3) * 0.075, 0, 0.23 - Math.floor(k++ / 3) * 0.09);
    this.acts = q.find ? [new TakeApart()] : movesOf(q.e!.r).map(makeAct); this.newWork(); this.ai = -1; this.next();
  }
  private newWork() { if (this.work) this.wk.remove(this.work.g); const w = (this.work = new Work(this.sel!.key, 0.3)); w.g.visible = false; this.wk.add(w.g); }
  private next() {
    const c0 = this.ai >= 0 ? this.ctx(0) : null, was = this.acts[this.ai]; if (was) { was.end(c0!); this.top.remove(was.g); }
    const a = this.acts[++this.ai]; this.taken = false; if (!a) { this.wrap = 0.001; if (this.acts.every((q) => isRaw(q.move))) this.wk.position.copy(this.spot(null)); this.root.classList.remove('work'); return; }
    const w = this.work!, at = this.spot(a); this.wk.position.copy(at); if (isRaw(a.move)) { const m = this.main(); if (m) m.to = at.clone(); } else if (!w.g.visible) { w.g.visible = !this.sel!.find; if (w.g.visible) this.snd('tc_paper', 0.35); }
    this.top.add(a.g); a.begin(this.ctx(0));
  }
  /** bring the thing on to `k` of itself; its makings go into it as it grows */
  private grow(k: number) { const w = this.work!; w.g.visible = true; const live = this.parts.filter((q) => !q.keep && !q.miss), n = w.to(k, this.wk.worldToLocal(this.top.localToWorld(_w.set((Math.random() - 0.5) * 0.5, 0.05, 0.2)).clone())); live.forEach((q, i) => { if (k > (i + 0.35) / live.length && !q.to) q.to = this.wk.position.clone(); }); if (n) this.snd('cloth', 0.16); }
  /** it is made: the grade, and up to the light with it */
  private finish(good: number | null) {
    this.rep = good === null; // held through: the next one follows on (handwork never runs on into another by itself)
    const q = this.sel!, p = G.local; this.root.classList.remove('work');
    if (q.find) { const teach = worth(p, q.find.key).teach.filter((k) => !!k).slice(0, 2), got = learnFrom(p, q.find); this.snd('craft_done', 0.5); this.reveal([...teach, ...got.back.map((b) => b.key)], got.taught); if (got.rp) this.say(this.rpEl, `+${got.rp} RP`, ''); else this.word(this.rpEl, null); if (teach[0]) this.say(this.nameEl, itemDef(teach[0]).name, 'big pop fine'); else this.word(this.nameEl, null); return; }
    const r = q.e!.r, a = new CraftAction(p, r), had = new Set(p.allItems()); if (!checkRecipe(p, r).ok) { this.snd('bp_no', 0.5); this.clear(); this.dirty = true; return; }
    const first = !madeBefore(p, r), graded = r.outputs.some((o) => { const d = o.item.startsWith('#') ? null : itemDef(o.item); return !!d && (!!d.durability || !!d.weapon); }); if (good !== null) { a.hand = good >= 0.8 ? 1 : good < 0.35 ? -1 : 0; if (good >= 0.8 && !graded && Math.random() < 1 / 3) a.spare = true; }
    a.quiet = true; a.perform(); if (this.kind !== 'mat') G.missions?.set?.('craft:bench'); G.missions?.set?.('craft:any'); noteMade(p, r); const nu = p.allItems().filter((i) => !had.has(i)), out = r.outputs[0], n = out?.count ?? 1; this.snd('craft_done', good !== null && good >= 0.8 ? 0.7 : 0.45); if (good !== null && good >= 0.8) this.snd('craft_clang', 0.25);
    this.reveal(r.outputs.map((o) => (o.item.startsWith('#') ? q.key : o.item)), first && good !== null); const top = nu.find((i) => i.key === q.key); this.say(this.nameEl, (top ? itemName(top) : itemDef(q.key).name) + (n > 1 ? ` x${n}` : ''), 'big pop' + (a.graded >= 2 || (good !== null && good >= 0.8) ? ' fine' : a.graded === 0 ? ' crude' : ''));
    if (good !== null && good >= 0.8) for (let i = 0; i < 3; i++) this.emit(this.spark, this.top.localToWorld(_v.set((i - 1) * 0.14, 0.36, 0.06)), 14, 0xffe08a, 0.7);
  }
  private reveal(keys: string[], big: boolean) {
    const from = this.wk.position.clone().setY(this.wk.position.y + 0.05); if (this.work) this.work.g.visible = false; for (const s of this.parts) if (!s.keep) { s.o.outer.visible = s.sh.visible = false; }
    keys.slice(0, 4).forEach((k, i) => { const o = makeItemObj(k, fpMat()), g = new THREE.Group(), al = itemAlign(k)?.base, long = al ? Math.max(0, Math.min(1, al[1] / Math.max(al[0], al[2]) / 5 - 0.6)) : 0, s = i ? 0.13 : 0.36 + 0.34 * long; fitItemObj(o, 0, s, s, s, 6); if (al) { const f = THREE.MathUtils.clamp(al[1] / Math.max(al[0], al[2]) / 10, 1, 2.6); o.outer.scale.x *= f; o.outer.scale.y *= f; }
      if (standUp(o)) o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.3)); else o.outer.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2 - 0.35)).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.4 - 0.5 * long));
      g.add(o.outer); g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; }); tone(g, this.set.rack.tone ?? 0.85); g.position.copy(from); this.top.add(g); this.outs.push({ o, g, t: -i * 0.12, from, big: !i, dx: i ? (i % 2 ? 1 : -1) * (0.2 + 0.08 * i) : 0 }); });
    this.endT = this.phase === 'quick' ? 0.75 : big ? 1.9 : 1.5; this.phase = 'show'; this.snd('vx_lift', 0.3);
  }

  // ---------------------------------------------------------------- words
  private word(el: HTMLElement, s: string | null) { if (s === null) el.classList.remove('on'); else { if (el.textContent !== s) el.textContent = s; el.classList.add('on'); } }
  private say(el: HTMLElement, s: string, cls: string) { el.className = 'cwk-t ' + (el === this.nameEl ? 'cwk-name ' : 'cwk-rp ') + cls; this.word(el, s); }
  private scr = (w: THREE.Vector3) => { const v = w.project(fpCamera()); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; };
  private put(el: HTMLElement, local: THREE.Vector3, dy = 0) { const s = this.scr(this.top.localToWorld(_v.copy(local))); el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y + dy)}px) translate(-50%, 0)`; }

  /** the tutorial lays a thing on the table: what can be made with it comes forward */
  stage(it: Item) { if (!this.open) return false; this.rack.fill(this.kind, G.local, () => { this.dirty = true; }); const by = (e: Entry | null) => !!e?.ok && e.r.inputs.some((i) => !i.keep && matches(it, i.item)), q = this.rack.prods.find((d) => d.ways.some(by)); if (!q) return false; for (let i = 0; i < q.ways.length && !by(q.e); i++) this.rack.turn(q); this.rack.see(q); q.y.v += 1.4; q.rz.v += 5; this.keyed = q; return true; }

  // ---------------------------------------------------------------- every frame
  update() {
    if (!this.open) return; const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (this.suspended) return; const p = G.local; if (!p || p.body.dead) { this.close(); return; } if (fpOwner() !== NAME) return; this.t += dt; G.input.pointerOverUI = true; this.pad(dt); if (!this.open) return;
    if (this.dirty && this.phase === 'idle') { this.dirty = false; this.rack.fill(this.kind, p, () => { this.dirty = true; }); if (this.keyed && !this.rack.prods.includes(this.keyed)) this.keyed = null; }
    // the table's place under the eye
    const busy = this.phase === 'work' || this.phase === 'quick', a = this.acts[this.ai] ?? null, z = clamp01(this.zoom.to(busy ? 1 : this.phase === 'laid' ? (SHEETED[this.kind] ? 0.58 : 0.4) : 0, dt)), aim = this.spot(a); this.foc.lerp(busy ? _v.set(aim.x, aim.y + 0.04, aim.z) : _v.set(0, this.phase === 'laid' ? -0.08 : 0, this.phase === 'laid' ? 0.26 : 0.09), 1 - Math.exp(-7 * dt)); this.rise.to(0, dt); this.kickY.to(0, dt); this.sway.to(0, dt); this.dread = Math.max(0, this.dread - dt * 0.25);
    const lie = !!this.set.rack.lie, w = this.phase === 'work' && a ? a.view(this.ctx(0)) : null, E = this.eye, go = 1 - Math.exp(-(w ? 6 : 7.5) * dt); this.blow.to(0, dt);
    if (w) { E.at.lerp(w.at, go); E.s.lerp(_w.set(w.sx ?? 0, w.sy ?? 0, -w.d), go); E.pitch += (w.pitch - E.pitch) * go; E.yaw += (w.yaw - E.yaw) * go; } else { E.at.lerp(_w.copy(this.foc).multiplyScalar(z), go); E.s.lerp(_w.copy(lie ? MAT : IDLE).lerp(CLOSE, z), go); E.pitch += ((lie ? 1.02 : 0.66) - (lie ? 0.3 : 0.1) * z - E.pitch) * go; E.yaw -= E.yaw * go; }
    this.top.rotation.set(E.pitch, E.yaw, 0); this.top.position.copy(E.at).applyEuler(this.top.rotation).negate().add(E.s); this.top.position.z += this.blow.x * 0.05 * -E.s.z; this.top.position.y += this.kickY.x * 0.06 - this.rise.x * 0.75; this.top.rotation.z = this.sway.x * 0.006; this.top.updateMatrixWorld(true); this.glints.update(dt);
    this.set.lamps.forEach((l, i) => { const b = this.lampAt[i]; l.spot.position.set(b.x + Math.sin(this.t * 0.9 + i) * 0.006 + this.sway.x * 0.12, b.y, b.z + this.sway.x * 0.05); l.halo.position.copy(l.spot.position); l.update(dt, 0.04 + this.dread * 0.4); }); this.set.tick?.(this.t, dt);
    // the rack, and the thing under the pointer
    const canPick = (this.phase === 'idle' || this.phase === 'laid') && this.rise.x < 0.4, near = canPick ? this.keyed ?? this.rack.at(this.px, this.py, this.scr) : null; if (near !== this.hov) { this.hov = near; if (near) { this.snd('ct_pick', 0.4); near.rz.v += 3; } }
    this.rack.update(this.t, dt, this.hov, this.phase === 'idle' ? null : this.sel, this.phase === 'show' ? 0.6 : busy ? 0.8 : 1);
    if (this.phase !== 'show') { const n = this.hov ?? (this.phase === 'laid' ? this.sel : null); if (n) { const sig = n.id + this.phase; this.say(this.nameEl, n.e && n.e.r.outputs.every((o) => o.item.startsWith('#')) ? n.e.r.name : itemDef(n.key).name, n.ok ? '' : 'poor'); if (sig !== this.nameSig) { this.nameSig = sig; this.nameEl.classList.add('pop'); } if (n === this.sel && n !== this.hov) this.put(this.nameEl, V(0, 0, 0.0), 0); else this.put(this.nameEl, n.g.position.clone().add(this.set.rack.lie ? V(0, 0, 0.1) : V(0, -0.1, 0)), 0); } else { this.word(this.nameEl, null); this.nameSig = ''; } }
    if (this.hit && this.hov && canPick && this.hov !== this.keyed && this.rack.onSrc(this.hov, this.px, this.py, this.scr)) { this.turn(1); this.hit = this.down = false; } else if (this.hit && this.hov && canPick) { this.choose(this.hov); this.hit = false; this.holdT = 0; this.keyed = null; } else if (this.hit && this.phase === 'show' && this.endT > 0.3) this.endT = 0.3;
    this.lay3(dt); if (this.phase === 'laid') this.laidStep(dt); else if (this.phase === 'quick') this.quickStep(dt); else if (this.phase === 'work') this.workStep(dt);
    if (this.work) this.work.update(dt, (w) => { this.emit(this.spark, w, 4, 0xfff0b0, 0.35); this.snd('ct_lay', 0.25); }); this.showStep(dt);
    for (const n of this.needs) this.put(n.el, n.at, 0); this.packS.to(0, dt); if (this.pack) this.pack.position.x = PACK.x - z * 0.3; if (this.pack) this.pack.scale.set(1 + this.packS.x * 0.2, 1 - this.packS.x * 0.22, 1 + this.packS.x * 0.2); this.hands(dt); this.spark.update(dt); this.grit.update(dt, 1.8); this.hit = this.up = false;
  }
  /** things laid out: in flight from the pack, at rest, or gone into the work */
  private lay3(dt: number) {
    for (const q of this.parts) {
      q.t += dt; if (q.t < 0) continue; const o = q.o.outer, k = clamp01(q.t / 0.34); if (q.gone >= 1) { o.visible = q.sh.visible = false; continue; } o.visible = true;
      if (q.miss) { o.position.set(q.at.x, q.y + (1 - k) * 0.05, q.at.z); continue; } if (!q.landed && q.t < dt * 1.5) this.packS.v -= 1.2; o.position.lerpVectors(PACK, _v.set(q.at.x, q.y, q.at.z), k); o.position.y += Math.sin(k * Math.PI) * 0.19; o.rotation.z = (1 - k) * 4;
      if (k >= 1 && !q.landed) { q.landed = true; q.sh.visible = true; this.snd('ct_lay', 0.6); this.kickY.v -= 0.12; } if (q.aside && k >= 1) { q.at.lerp(q.aside, 1 - Math.exp(-9 * dt)); q.sh.position.set(q.at.x, 0.003, q.at.z); } if (q.to) { q.gone = Math.min(1, q.gone + dt / 0.26); o.position.lerp(_w.copy(q.to).setY(q.to.y + 0.03), q.gone); o.position.y += Math.sin(q.gone * Math.PI) * 0.1; q.sh.visible = false; }
    }
  }
  private laidStep(dt: number) {
    this.laidT += dt; const q = this.sel; if (!q) { this.phase = 'idle'; return; } const p = G.local, there = this.parts.every((d) => d.miss || d.landed); if (this.down) this.holdT += dt; if (!this.ok) return;
    if (q.e && madeBefore(p, q.e.r) && this.down) { if (this.holdT > 0.22 && there) { const r = q.e.r; this.quick = { t: 0, dur: Math.max(0.9, Math.min(5, ((r.time * 0.12) / craftSpeed(p)) * (hasUnlock('rc_bench') ? 0.65 : 1) * talentMul(p.body, 'craft'))), beat: 0 }; this.phase = 'quick'; this.newWork(); this.wk.position.set(0, 0.004, 0.09); for (const n of this.needs) n.el.classList.remove('on'); } return; }
    if (there && this.laidT > 0.45 + this.parts.length * 0.075 + 0.35) this.begin();
  }
  /** the hands know it: the thing puts itself together while the button is held */
  private quickStep(dt: number) {
    const q = this.quick; if (!this.down) { this.snd('bag_place', 0.3); this.clear(); this.dirty = true; return; } q.t += dt; const k = clamp01(q.t / q.dur); this.grow(k); const b = Math.floor(q.t / 0.26); if (b !== q.beat) { q.beat = b; const m = movesOf(this.sel!.e!.r), v = m[Math.min(m.length - 1, Math.floor(k * m.length))]; this.snd(v === 'saw' ? 'craft_saw' : v === 'hammer' || v === 'nail' ? 'jn_nail' : v === 'solder' ? 'ct_solder' : v === 'stitch' || v === 'thread' ? 'ct_sew' : v === 'pour' ? 'ct_pour' : v === 'stir' ? 'ct_stir' : 'craft_wrap', 0.3); this.work!.hit(0.5); this.kickY.v -= 0.12; this.emit(this.grit, this.wk.localToWorld(_v.set(0, 0.05, 0)), 4, 0xe8d8b0, 0.4); }
    const s = Math.sin(q.t * 12); this.want.r.p.set(0.1 + s * 0.02, 0.07 + Math.abs(Math.cos(q.t * 12)) * 0.05, 0.13); this.want.r.pose = 'pinch'; this.want.l.p.set(-0.12 - s * 0.015, 0.05, 0.12 + s * 0.02); this.want.l.pose = 'claw'; this.want.r.roll = this.want.l.roll = Math.PI; if (k >= 1 && !this.work!.flying) this.finish(null);
  }
  private workStep(dt: number) {
    if (this.hit && !this.taken) { this.taken = true; this.snd('grab', 0.25); } const a = this.acts[this.ai], q = this.sel!;
    if (a) { a.step(this.ctx(dt)); if (!q.find) { const real = this.acts.filter((m) => !isRaw(m.move)), j = real.indexOf(a); if (j >= 0) this.grow(Math.min(1, (j + a.k) / real.length)); } if (a.done) this.next(); return; }
    // the last move is done: anything still lying there goes in, a breath, and it is made
    this.wrap += dt; if (!q.find) this.grow(1); if (this.wrap > 0.18 && !this.work!.flying) { if (!q.find) this.work!.whole(); if (this.wrap > 0.42) { const m = this.acts; this.finish(m.reduce((s, x) => s + x.good, 0) / Math.max(1, m.length)); } }
  }
  /** the made thing: up to the light, once round, and into the pack */
  private showStep(dt: number) {
    if (this.phase !== 'show') return; this.endT -= dt; const hi = V(0, 0.4, 0.04); for (const o of this.outs) { o.t += dt; const k = clamp01(o.t / 0.42), e = 1 - (1 - k) ** 3, d = clamp01((0.32 - this.endT) / 0.32 - Math.abs(o.dx) * 0.4); o.g.visible = o.t >= 0; o.g.position.lerpVectors(o.from, _v.copy(hi).setX(o.dx).setY(hi.y - (o.big ? 0 : 0.1)), e); o.g.position.y += Math.sin(this.t * 3 + o.dx * 9) * 0.006; o.g.rotation.y = e * Math.PI * 2 + o.t * 0.9; o.g.scale.setScalar(0.4 + 0.6 * e + Math.sin(k * Math.PI) * 0.25); if (d > 0) { o.g.position.lerp(PACK, d * d); o.g.position.y += Math.sin(d * Math.PI) * 0.12; o.g.scale.multiplyScalar(1 - d * 0.6); } }
    this.want.l.p.set(-0.42, 0.02, 0.24); this.want.r.p.set(0.34, 0.02, 0.24); this.want.r.pose = this.want.l.pose = 'open'; this.put(this.nameEl, V(0, 0.15, 0.1), 0); if (this.rpEl.classList.contains('on')) this.put(this.rpEl, V(0, 0.15, 0.1), this.nameEl.classList.contains('on') ? 48 : 0);
    if (this.endT <= 0) { this.packS.v += 4.4; this.snd('bag_place', 0.5); const was = this.sel, way = was?.e?.r.key, again = this.down && this.rep && !!way; this.clear(); this.dirty = true; this.word(this.nameEl, null); this.nameSig = ''; if (again) { this.rack.fill(this.kind, G.local, () => { this.dirty = true; }); const q = this.rack.prods.find((d) => d.id === was!.id && d.ok && d.e!.r.key === way); if (q) { this.choose(q); this.holdT = 0.3; } } }
  }
  private hands(dt: number) {
    if (this.phase === 'idle' || this.phase === 'laid') { const p = this.onPlane(0.03), r = this.want.r, l = this.want.l; r.p.set(Math.max(0.16, Math.min(0.62, 0.3 + p.x * 0.3)), 0.02, 0.28); r.pose = this.hov ? 'reach' : 'relaxed'; l.p.set(-0.4, 0.02, 0.29); l.pose = 'flat'; r.roll = l.roll = Math.PI; }
    if (this.phase !== 'work') this.want.r.from = this.want.l.from = null;
    // close to the work the hands are at their own size, and reach in from beside the eye
    const close = clamp01((1.25 + this.eye.s.z) / 0.6), size = 1.42 - 0.62 * close, k = 1 - Math.exp(-(this.phase === 'work' ? 26 : 12) * dt), [R, L] = this.arms;
    for (const [a, h] of [[R, this.want.r], [L, this.want.l]] as const) {
      a.root.scale.multiplyScalar(size / a.scale); a.scale = size; this.top.localToWorld(_v.copy(h.p)); a.want = h.pose; if (h.from) { this.grasp(a, h, dt); continue; }
      _w.subVectors(_v, a.elbow).normalize(); _v.addScaledVector(_w, -0.1 * a.scale); a.target.lerp(_v, k); poseArm(a, h.roll, dt);
    }
  }
  /** the hand shut on a point: the arm is laid toward it, then moved so that the grip itself is there */
  private grasp(a: Arm, h: Want, dt: number) {
    a.target.lerp(_v, 1 - Math.exp(-60 * dt)); const d = _w.fromArray(h.from!).sub(a.target).negate().normalize(); a.root.quaternion.setFromUnitVectors(UP, d).multiply(new THREE.Quaternion().setFromAxisAngle(UP, h.roll * a.side)); if ((a as { posed?: HandPose }).posed !== h.pose) { (a as { posed?: HandPose }).posed = h.pose; a.fp.pose(h.pose); } a.fp.update(dt);
    a.root.position.set(0, 0, 0); a.fp.grip.getWorldPosition(_u); a.root.position.copy(a.target).sub(_u);
  }
}
