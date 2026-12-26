// THE SKILL TREE'S SCREEN (round 43, 49): the player's hand on it. Choosing a node lets the viewer down, which shows it
// being used; holding the viewer's lever (or the node, or E, or Space) opens it; pulling the tree looks further along it;
// an emblem in the footer brings its branch. Nothing is chosen at first: the branch stands there as a whole.
import { bus } from '../../../core/events';
import { canOpen, cell, cellState, CELLS, claimable, newest, track, tracked, type Claim } from '../../../game/archive';
import { MenuStage } from '../monitor/stage';
import { FocusNav } from '../nav';
import { TreeRoom } from './room';
import { Tree } from './tree';
import { Drama } from './drama';
import { Hud, snd } from './hud';
import { BRANCHES, branchOf, type Branch } from './branches';
import { iron } from './iron';
import { LEVEL_OF } from './level';

export interface ArchiveOpts { root?: HTMLElement; focus?: string; readOnly?: boolean; onClose?: () => void; /** nothing moves by itself at the start (shots, tests) */ still?: boolean }
export class ArchiveScreen {
  readonly hud: Hud; readonly stage: MenuStage; readonly room: TreeRoom; readonly drama: Drama; private nav: FocusNav; sel = ''; dead = false; private offs: (() => void)[] = []; private timers: number[] = [];
  private down: { x: number; y: number; id: number; t: number; moved: boolean; at: string; em: Branch | ''; last: number } | null = null; private touch = new Map<number, { x: number; y: number }>(); private pinch = 0; private padA = false; private padT = 0; private rest = 0; private wantFor = '';
  constructor(readonly o: ArchiveOpts) {
    this.hud = new Hud({ hold: (on) => (on ? this.press() : this.drama.release()), pin: () => this.pin(), out: () => this.close(), branch: (b) => this.branch(b) }); (o.root ?? document.body).append(this.hud.el); document.body.classList.add('arc-up');
    this.stage = new MenuStage(this.hud.tv); this.room = new TreeRoom(this.stage.low); this.hud.hang(this.room.fm, this.stage.low); this.room.web = new Tree(this.hud.board); this.room.web.emb.at = this.hud.bars.at; this.hud.view.watch(this.stage.canvas); iron().then((I) => { if (this.dead) return; this.hud.dress(I); this.room.web.dress(I); this.dressed = true; }).catch((e) => { console.error('[archive] ironwork', e); }); this.stage.add(this.room); this.stage.show(this.room.id); this.drama = new Drama(this.room); this.drama.onJam = () => this.hud.short(); this.drama.onOpen = (id, c) => this.paid(id, c); this.drama.onDone = () => { this.hud.quiet(false); this.calls(); this.wantFor = ''; };
    this.drama.onBurst = () => { this.hud.board.shake = 1; this.hud.board.pix.flash = 1; };
    this.room.onLand = () => { this.wantFor = ''; this.rest = 0; }; this.room.onTick = () => { this.fresh = true; }; this.nav = new FocusNav(this.hud.el, { onBack: () => this.close(), onArrow: () => true }); this.input();
    this.offs.push(bus.on('archive', () => { if (!this.drama.busy) { this.room.web.sync(); if (this.room.cur) this.room.cur.state = cellState(this.room.cur.c.id); this.calls(); } }) as unknown as () => void);
    const first = o.focus && cell(o.focus) ? o.focus : claimable()[0]?.id ?? ''; this.show(branchOf(cell(first || newest())!)); if (first) this.go(first, true); this.calls(); if (!o.still) { this.room.web.kick(0.9, 0.5); snd('power_on', 0.45, 0.85); for (let i = 0; i < 4; i++) this.later(160 + i * 150, () => snd('fluoro_tick', 0.3)); }
    // the dark lifts once the level and the tree are whole (or, on a slow machine, after a while)
    const t0 = performance.now(), lift = () => { if (this.dead || this.up) return; const L = performance.now() - t0; if (this.dressed && ((this.room.web.whole && this.hud.board.level.ready && (!this.sel || !!this.room.cur?.ready)) || L > 4000)) { this.up = true; this.hud.bars.seen = 0; this.hud.el.classList.add('on'); } else requestAnimationFrame(lift); }; requestAnimationFrame(() => requestAnimationFrame(lift)); this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
  }
  private dressed = false; private fresh = false; private raf = 0; private last = 0; private t = 0;
  /** the board is drawn right after the stage has drawn the viewer's picture, in the same frame */
  private loop = (now: number) => { if (this.dead && !this.fading) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now; if (document.hidden) return; this.t += dt; this.tick(dt, this.t); };
  /** it has been shown */ private up = false; private fading = false; private later(ms: number, fn: () => void) { this.timers.push(window.setTimeout(() => { if (!this.dead) fn(); }, ms)); }
  /** a branch, and the level that lies behind it */
  private show(b: Branch) { this.room.web.branch(b); void this.hud.board.level.show(LEVEL_OF[b]); }
  /** choose a node: the viewer comes down and shows it; none: it goes up again */
  go(id: string, quiet = false) { if ((id && !cell(id)) || this.drama.busy || this.dead) return; this.drama.release(); if (id === this.sel) { if (id) this.room.web.focus(id); return; } this.sel = id; this.wantFor = ''; this.rest = 0; if (!id) { this.room.web.focus(''); this.room.off(); snd('mn_ratchet', 0.35, 0.8); return; } if (!quiet) { snd('tc_clack', 0.3, 1.2); if (!this.hud.view.down) snd('mn_chain', 0.4, 0.85); else snd('flicker_buzz', 0.16, 1.2); } this.hud.view.click(); this.show(branchOf(cell(id)!)); this.room.web.focus(id); this.room.tune(id); }
  /** another branch, as a whole; if something there can be claimed, that is chosen */
  branch(b: Branch) { if (this.drama.busy || this.dead) return; snd('tc_clack', 0.4, 0.9); snd('whoosh', 0.3, 0.8); this.hud.bars.tapped(b); const c = CELLS.find((q) => branchOf(q) === b && cellState(q.id) === 'claimable'); if (this.room.web.emb.on === b && this.room.web.cur?.b === b) { if (c) this.go(c.id); return; } this.go(''); this.show(b); if (c) this.go(c.id); }
  private step(dx: number, dy: number) { const id = this.room.web.step(this.sel, dx, dy); if (id) this.go(id); else this.room.web.kick(dx * 0.3, dy * 0.3); }
  private press() { if (!this.o.readOnly && this.room.cur && this.sel === this.room.cur.c.id) this.drama.press(this.sel); }
  pin() { const c = cell(this.sel); if (!c || c.kind !== 'quest' || this.o.readOnly) return; track(tracked()?.id === c.id ? null : c.id); snd('tc_clack', 0.4); }
  private calls() { const s = this.room.web.emb.call; s.clear(); if (!this.o.readOnly) for (const c of claimable()) s.add(branchOf(c)); }
  close() { if (this.dead) return; this.dead = true; this.fading = true; this.hud.el.classList.add('off'); for (const t of this.timers) clearTimeout(t); this.nav.destroy(); for (const f of this.offs) f(); snd('door_close', 0.4, 0.9); setTimeout(() => { this.fading = false; cancelAnimationFrame(this.raf); this.room.web.dispose(); this.hud.dispose(); this.stage.dispose(); this.room.dispose(); this.hud.el.remove(); document.body.classList.remove('arc-up'); this.o.onClose?.(); }, 260); }
  // ------------------------------------------------------------------ the hand
  private on<K extends keyof WindowEventMap>(t: EventTarget, k: K, fn: (e: WindowEventMap[K]) => void, opt?: AddEventListenerOptions) { t.addEventListener(k, fn as EventListener, opt); this.offs.push(() => t.removeEventListener(k, fn as EventListener, opt)); }
  private ndc(e: { clientX: number; clientY: number }): [number, number] { const b = this.hud.el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, -(((e.clientY - b.top) / b.height) * 2 - 1)]; }
  private input() {
    const el = this.hud.input, w = this.room.web, H = () => this.hud.el.clientHeight || innerHeight; this.on(this.hud.el, 'pointermove', (e) => { [this.room.px, this.room.py] = this.ndc(e); }, { capture: true });
    this.on(el, 'pointerdown', (e) => { if (e.button > 1) return; this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.touch.size > 1) { this.down = null; w.held = false; return; } try { el.setPointerCapture(e.pointerId); } catch { /* a synthetic press */ } const [x, y] = this.ndc(e), at = w.pick(x, y); this.down = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now(), moved: false, at, em: w.emb.pick(x, y), last: performance.now() }; if (at && at === this.sel) { this.press(); w.get(at)!.hop = 1; } });
    this.on(el, 'pointermove', (e) => {
      const [x, y] = this.ndc(e), T = this.touch.get(e.pointerId); if (T) { T.x = e.clientX; T.y = e.clientY; } if (this.touch.size === 2) { const [p, q] = [...this.touch.values()], L = Math.hypot(p.x - q.x, p.y - q.y); if (this.pinch) w.pinch(L / this.pinch); this.pinch = L; return; }
      const d = this.down; if (!d || d.id !== e.pointerId) { const was = w.hover + w.emb.hover; w.hover = this.drama.busy ? '' : w.pick(x, y); w.emb.hover = w.hover ? '' : w.emb.pick(x, y); const now = w.hover + w.emb.hover; if (now && now !== was) snd('mn_tick', 0.16, 0.95 + Math.random() * 0.1); return; } if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > (this.drama.held ? 24 : 6)) { d.moved = true; this.drama.release(); w.held = true; w.hover = ''; d.x = e.clientX; d.y = e.clientY; }
      if (d.moved) { const n = performance.now(); w.drag(e.clientX - d.x, e.clientY - d.y, H(), (n - d.last) / 1000); d.last = n; d.x = e.clientX; d.y = e.clientY; }
    });
    const up = (e: PointerEvent) => { this.touch.delete(e.pointerId); this.pinch = 0; const d = this.down; if (!d || d.id !== e.pointerId) return; this.down = null; this.drama.release(); if (d.moved) { if (performance.now() - d.last > 90) w.vx = w.vy = 0; w.drop(); return; } if (e.type !== 'pointerup') return; if (d.em) this.branch(d.em); else if (d.at && d.at !== this.sel) this.go(d.at); else if (!d.at && this.sel && e.button === 0) this.go(''); };
    this.on(el, 'pointerup', up); this.on(el, 'pointercancel', up); this.on(el, 'pointerleave', () => { w.hover = ''; w.emb.hover = ''; });
    this.on(this.hud.el, 'wheel', (e) => { e.preventDefault(); w.wheel(Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 33 : 1)))); }, { passive: false });
    const DIR: Record<string, [number, number]> = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] };
    const K = (e: KeyboardEvent, on: boolean) => { if (!this.nav.active) return; const c = e.code, d = DIR[c]; if (d) { if (on && !e.repeat) this.step(...d); } else if (c === 'Space' || c === 'Enter' || c === 'KeyE') { const b = document.activeElement as HTMLElement | null; if (c !== 'KeyE' && b?.classList.contains('arc-k')) return; if (on && !e.repeat) this.press(); else if (!on) this.drama.release(); } else if (c === 'Tab') { if (on && !e.repeat) { const i = BRANCHES.findIndex((q) => q.key === this.room.web.emb.on); this.branch(BRANCHES[(i + (e.shiftKey ? BRANCHES.length - 1 : 1)) % BRANCHES.length].key); } } else return; e.preventDefault(); e.stopPropagation(); };
    this.on(window, 'keydown', (e) => K(e, true), { capture: true }); this.on(window, 'keyup', (e) => K(e, false), { capture: true }); this.on(window, 'blur', () => this.drama.release());
  }
  /** a pad: the stick or the cross steps, A holds, the shoulders change the branch */
  private pad(dt: number) { const g = this.nav.active ? ([...(navigator.getGamepads?.() || [])].find(Boolean) as Gamepad | undefined) : undefined; if (!g) return; const x = (g.axes[0] || 0) + (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0), y = -(g.axes[1] || 0) + (g.buttons[12]?.pressed ? 1 : 0) - (g.buttons[13]?.pressed ? 1 : 0); this.padT -= dt; if (Math.hypot(x, y) > 0.55) { if (this.padT <= 0) { this.padT = 0.34; this.step(Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0, Math.abs(y) >= Math.abs(x) ? Math.sign(y) : 0); } } else if (this.padT > 0 && !g.buttons[4]?.pressed && !g.buttons[5]?.pressed) this.padT = 0; const a = !!g.buttons[0]?.pressed; if (a && !this.padA) this.press(); if (!a && this.padA) this.drama.release(); this.padA = a; for (const [b, s] of [[4, BRANCHES.length - 1], [5, 1]]) if (g.buttons[b]?.pressed && this.padT <= 0) { this.padT = 0.4; const i = BRANCHES.findIndex((q) => q.key === this.room.web.emb.on); this.branch(BRANCHES[(i + s) % BRANCHES.length].key); } }
  // ------------------------------------------------------------------ every frame
  private tick(dt: number, t: number) {
    const R = this.room, w = R.web, H = this.hud, bd = H.board; this.pad(dt); this.drama.tick(dt, t); bd.px = R.px; bd.py = R.py; bd.pix.flash *= Math.exp(-5 * dt); this.stage.paused = !this.sel && !R.flight; H.node(this.up || this.sel ? this.sel : '', !!this.o.readOnly); H.charge(this.drama.busy ? 1 - Math.min(1, this.drama.age * 1.6) : this.drama.p); w.tick(dt, t, R.px, R.py); H.input.classList.toggle('go', !!(w.hover || w.emb.hover)); H.input.classList.toggle('held', w.held);
    H.tick(dt, t, { on: w.emb.on, hover: w.emb.hover, call: w.emb.call, snow: R.snow, fresh: this.fresh, held: this.drama.held }); bd.render(dt); this.fresh = false;
    // stand ready what the player may choose next: what the pointer is on, then what can be opened close by
    if (this.sel && !R.flight && !this.drama.busy) { this.rest += dt; const key = this.sel + '|' + w.hover; if (this.rest > 0.25 && key !== this.wantFor) { this.wantFor = key; const l = w.get(this.sel)!.links.map((q) => q.id), pr = l.filter((i) => cellState(i) === 'claimable' || canOpen(i)); R.want([...new Set([...(w.hover ? [w.hover] : []), ...pr, ...l])]); } }
  }
  /** it is open: what was in it goes to the counters */
  private paid(id: string, c: Claim | null) { this.hud.quiet(true); const s = this.room.web.screen(id); if (c && s) { const W = this.hud.el.clientWidth, H = this.hud.el.clientHeight; this.hud.spill(((s.x + 1) / 2) * W, ((1 - s.y) / 2) * H, c.cash, c.rp); snd('kiosk_accept', 0.4); } }
}

