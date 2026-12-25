// THE ARCHIVE'S SCREEN (round 41): the wall, the camera in the player's hand, the room in focus and its hold. It opens far
// out on a dark wall that comes on tube by tube, and goes down to the player's frontier: what can be claimed now, or the
// room opened last. In a run it is the same wall, to look at only.
import * as THREE from 'three';
import { bus } from '../../../core/events';
import { canOpen, cell, claimable, newest, nextUpgrades, activeQuests, track, tracked, type Claim } from '../../../game/archive';
import { MenuStage } from '../monitor/stage';
import { FocusNav } from '../nav';
import { ArchiveRoom } from './room';
import { CELL_ROOMS, gridAt, roomOf, ROOMS } from './plan';
import { FRAME } from './wall';
import { sceneFor } from './cast';
import { Drama } from './drama';
import { Hud, snd } from './hud';

export interface ArchiveOpts { root?: HTMLElement; focus?: string; readOnly?: boolean; onClose?: () => void; /** no establishing shot (shots, tests) */ still?: boolean }
const CLOSE = 7.2, V = new THREE.Vector3(), V2 = new THREE.Vector3();
export class ArchiveScreen {
  readonly hud: Hud; readonly stage: MenuStage; readonly room: ArchiveRoom; readonly drama: Drama; private nav: FocusNav; sel = ''; hover = ''; dead = false; private spot = -1; private jumpAt = 0; private offs: (() => void)[] = [];
  private down: { x: number; y: number; t: number; id: number; moved: boolean; hold: boolean } | null = null; private keys = new Set<string>(); private pad = { a: false, y: false, x: false }; private touch = new Map<number, { x: number; y: number }>(); private pinch = 0;
  constructor(readonly o: ArchiveOpts) {
    this.hud = new Hud({ next: () => this.next(), pin: () => this.pin(), out: () => this.close() }); (o.root ?? document.body).append(this.hud.el); document.body.classList.add('arc-up');
    this.stage = new MenuStage(this.hud.host); this.room = new ArchiveRoom(this.stage.low); this.stage.add(this.room); this.stage.show(this.room.id); this.drama = new Drama(this.room); const f = this.room.fly;
    this.drama.onJam = () => this.hud.short(); this.drama.onOpen = (id, c) => this.paid(id, c); this.drama.onDone = () => this.hud.quiet(false); this.room.power.onKnock = (id) => { this.room.parts.knock(id); const r = roomOf(id)!, d = Math.hypot((r.x0 + r.x1) / 2 - f.x, r.y0 - f.y) + f.d * 0.7; if (d < 30) snd('knock', 0.55 * (1 - d / 30), 0.85); };
    this.room.onTick = (dt, t) => this.tick(dt, t); this.nav = new FocusNav(this.hud.el, { onBack: () => this.back(), onArrow: () => true }); this.input();
    this.offs.push(bus.on('archive', (e: { id: string; step: string }) => { if (this.drama.busy) return; if (e.step === 'print' || e.step === 'met' || cell(e.id)?.kind === 'creature') this.room.live.redo(e.id); this.room.power.sync(); this.room.parts.sync(); }) as unknown as () => void);
    // where it opens
    const first = o.focus && cell(o.focus) ? o.focus : claimable()[0]?.id ?? newest(), w = this.eye(first), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    f.hPx = innerHeight; f.x = w.x; f.y = w.y; f.d = w.d; if (o.still || reduce) { if (!o.focus) f.d = 11; } else { f.x = w.x * 0.55 + 6; f.y = Math.max(10, w.y + 9); f.d = 74; this.room.power.wake(w.x, w.y); snd('power_on', 0.5, 0.8); for (let i = 0; i < 9; i++) this.later(300 + i * 170, () => snd('fluoro_tick', 0.3 - i * 0.02, 0.8 + Math.random() * 0.4)); this.later(1050, () => { if (!this.touched) f.to(w.x, w.y, o.focus ? w.d : 11, 2500); }); }
    requestAnimationFrame(() => requestAnimationFrame(() => this.hud.el.classList.add('on')));
  }
  private touched = false; private timers: number[] = []; private later(ms: number, fn: () => void) { this.timers.push(window.setTimeout(() => { if (!this.dead) fn(); }, ms)); }
  /** where the eye stands for a room */
  eye(id: string) { const r = roomOf(id)!, f = FRAME[r.i], v = sceneFor(cell(id)!).view ?? {}; return { x: f.cx + (v.x ?? 0), y: r.y0 + 1.32 + (v.y ?? 0), d: this.room.fly.fit(v.w ?? 5, v.h ?? 3.2 + 2 * (v.y ?? 0)) }; }
  go(id: string, ms?: number) { const e = this.eye(id), f = this.room.fly, L = Math.hypot(e.x - f.x, e.y - f.y); this.spot = -1; f.to(e.x, e.y, e.d, ms ?? Math.min(2400, 900 + L * 26 + Math.abs(Math.log(f.d / e.d)) * 170)); snd('whoosh', 0.25, 0.8); this.sel = id; }
  /** the next thing worth the player's hand: what can be claimed, then what can be paid for, then the nearest goal */
  next() { const all = [...claimable().map((c) => c.id), ...nextUpgrades().filter((c) => canOpen(c.id)).map((c) => c.id)], l = all.length ? all : [...nextUpgrades().slice(0, 2), ...activeQuests().slice(0, 4)].map((c) => c.id); if (!l.length || this.drama.busy) return; let i = this.jumpAt % l.length; if (l[i] === this.sel && l.length > 1) i = (i + 1) % l.length; this.jumpAt = i + 1; this.touched = true; this.go(l[i]); }
  pin() { const c = this.sel && cell(this.sel); if (!c || c.kind !== 'quest' || this.o.readOnly) return; track(tracked()?.id === c.id ? null : c.id); snd('tc_clack', 0.4); }
  back() { const f = this.room.fly; if (this.drama.busy) return; this.touched = true; if (this.spot >= 0) { this.go(this.sel, 600); return; } if (f.d < CLOSE + 1) { f.to(f.x, f.y + 0.6, 14, 800); this.sel = ''; snd('whoosh', 0.2, 0.7); } else this.close(); }
  close() { if (this.dead) return; this.dead = true; this.hud.el.classList.add('off'); for (const t of this.timers) clearTimeout(t); this.nav.destroy(); for (const f of this.offs) f(); setTimeout(() => { this.stage.dispose(); this.room.dispose(); this.hud.el.remove(); document.body.classList.remove('arc-up'); this.o.onClose?.(); }, 260); }
  // ------------------------------------------------------------------ the hand
  private at(x: number, y: number, z = -1.4) { const b = this.hud.el.getBoundingClientRect(), cam = this.room.cam; V.set(((x - b.left) / b.width) * 2 - 1, -(((y - b.top) / b.height) * 2 - 1), 0.5).unproject(cam).sub(cam.position); const k = (z - cam.position.z) / V.z; return { x: cam.position.x + V.x * k, y: cam.position.y + V.y * k }; }
  private roomAt(x: number, y: number) { const p = this.at(x, y), i = gridAt(p.x, p.y); return i >= 0 && i < CELL_ROOMS ? ROOMS[i].id ?? '' : ''; }
  private scr(v: THREE.Vector3) { const b = this.hud.el.getBoundingClientRect(); V2.copy(v).project(this.room.cam); return { x: ((V2.x + 1) / 2) * b.width, y: ((1 - V2.y) / 2) * b.height }; }
  private on<K extends keyof WindowEventMap>(t: EventTarget, k: K, fn: (e: WindowEventMap[K]) => void, opt?: AddEventListenerOptions) { t.addEventListener(k, fn as EventListener, opt); this.offs.push(() => t.removeEventListener(k, fn as EventListener, opt)); }
  private canHold(id: string) { return !!id && !this.o.readOnly && this.room.fly.d < CLOSE && !this.room.fly.moving && this.drama.can(id); }
  private input() {
    const el = this.hud.input, f = this.room.fly;
    this.on(el, 'pointerdown', (e) => { if (e.button > 1 || this.drama.busy) return; this.touched = true; this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.touch.size > 1) { f.drop(e.timeStamp); this.drama.release(); this.down = null; return; } try { el.setPointerCapture(e.pointerId); } catch { /* a synthetic press */ } const id = this.roomAt(e.clientX, e.clientY), hold = e.button === 0 && id === this.sel && this.spot < 0 && this.canHold(id); this.down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: false, hold }; if (hold) this.drama.press(id); else f.grab(e.clientX, e.clientY, e.timeStamp); });
    this.on(el, 'pointermove', (e) => { const b = this.hud.el.getBoundingClientRect(); f.px = ((e.clientX - b.left) / b.width) * 2 - 1; f.py = -(((e.clientY - b.top) / b.height) * 2 - 1);
      if (this.touch.has(e.pointerId)) { this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.touch.size === 2) { const [p, q] = [...this.touch.values()], L = Math.hypot(p.x - q.x, p.y - q.y); if (this.pinch) f.wheel((this.pinch - L) * 3.2, (((p.x + q.x) / 2 - b.left) / b.width) * 2 - 1, -((((p.y + q.y) / 2 - b.top) / b.height) * 2 - 1)); this.pinch = L; return; } }
      const d = this.down; if (!d || d.id !== e.pointerId) { this.hover = this.drama.busy ? '' : this.roomAt(e.clientX, e.clientY); return; } if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > (d.hold ? 26 : 6)) { d.moved = true; if (d.hold) { this.drama.release(); d.hold = false; f.grab(e.clientX, e.clientY, e.timeStamp); } } if (!d.hold) f.drag(e.clientX, e.clientY, e.timeStamp); });
    const up = (e: PointerEvent) => { this.touch.delete(e.pointerId); this.pinch = 0; const d = this.down; if (!d || d.id !== e.pointerId) return; this.down = null; this.drama.release(); f.drop(e.timeStamp); if (!d.moved && !d.hold && performance.now() - d.t < 420 && e.type === 'pointerup') this.tap(e.clientX, e.clientY); };
    this.on(el, 'pointerup', up); this.on(el, 'pointercancel', up); this.on(el, 'pointerleave', () => { this.hover = ''; });
    this.on(this.hud.el, 'wheel', (e) => { e.preventDefault(); if (this.drama.busy) return; this.touched = true; this.spot = -1; const b = this.hud.el.getBoundingClientRect(), k = e.deltaMode ? 33 : 1; f.wheel(Math.max(-160, Math.min(160, e.deltaY * k)), ((e.clientX - b.left) / b.width) * 2 - 1, -(((e.clientY - b.top) / b.height) * 2 - 1)); }, { passive: false });
    const K = (e: KeyboardEvent, on: boolean) => { if (!this.nav.active) return; const c = e.code, m = /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(c); if (m) { if (on) { this.keys.add(c); this.touched = true; } else this.keys.delete(c); } else if (c === 'Space' || c === 'Enter' || c === 'KeyE') { if (on && !e.repeat) { if ((document.activeElement as HTMLElement | null)?.classList.contains('arc-k') && c !== 'KeyE') return; if (this.canHold(this.sel)) this.drama.press(this.sel); else if (this.room.fly.d >= CLOSE && this.mid()) this.go(this.mid()); } else if (!on) this.drama.release(); } else if (on && !e.repeat && c === 'KeyN') this.next(); else if (on && !e.repeat && c === 'KeyT') this.pin(); else return; e.preventDefault(); e.stopImmediatePropagation(); };
    this.on(window, 'keydown', (e) => K(e, true), { capture: true }); this.on(window, 'keyup', (e) => K(e, false), { capture: true }); this.on(window, 'blur', () => { this.keys.clear(); this.drama.release(); });
  }
  private mid() { const b = this.hud.el.getBoundingClientRect(); return this.roomAt(b.left + b.width / 2, b.top + b.height / 2); }
  private tap(x: number, y: number) {
    const id = this.roomAt(x, y), f = this.room.fly; if (this.spot >= 0) { this.go(this.sel, 600); return; } if (!id) return; if (id !== this.sel || f.d > CLOSE) { this.go(id); return; }
    // a print or a page on the board: closer
    const l = this.room.live.on.get(id); if (!l) return; const o = l.kit.at0; l.kit.spots.forEach((s, i) => { const z = o[2] + s.at[2], p = this.at(x, y, z); if (Math.abs(p.x - o[0] - s.at[0]) < s.w / 2 && Math.abs(p.y - o[1] - s.at[1]) < s.h / 2) { this.spot = i; const k = Math.max(s.h / 0.8, s.w / 0.86 / f.aspect); f.to(o[0] + s.at[0], o[1] + s.at[1], Math.max(0.05, k / 0.93 + z), 650); snd('tc_paper', 0.35); } });
  }
  // ------------------------------------------------------------------ every frame
  private tick(dt: number, t: number) {
    const f = this.room.fly, k = this.keys; f.hPx = this.hud.el.clientHeight || innerHeight; let x = 0, y = 0; if (k.has('KeyA') || k.has('ArrowLeft')) x--; if (k.has('KeyD') || k.has('ArrowRight')) x++; if (k.has('KeyW') || k.has('ArrowUp')) y++; if (k.has('KeyS') || k.has('ArrowDown')) y--;
    const g = this.nav.active ? ([...(navigator.getGamepads?.() || [])].find(Boolean) as Gamepad | undefined) : undefined; if (g) { const ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.hypot(ax, ay) > 0.25) { x = ax; y = -ay; } const z = (g.buttons[6]?.value || 0) - (g.buttons[7]?.value || 0); if (Math.abs(z) > 0.1 && !this.drama.busy) f.wheel(z * 14, 0, 0); const e = (n: 'a' | 'x' | 'y', i: number) => { const v = !!g.buttons[i]?.pressed, w = this.pad[n]; this.pad[n] = v; return v === w ? 0 : v ? 1 : -1; }; const a = e('a', 0); if (a > 0) { if (this.canHold(this.sel)) this.drama.press(this.sel); else if (this.mid()) this.go(this.mid()); } else if (a < 0) this.drama.release(); if (e('y', 3) > 0) this.next(); if (e('x', 2) > 0) this.pin(); }
    if (this.drama.busy) x = y = 0; f.push(x, y); if ((x || y) && this.spot >= 0) this.spot = -1; const near = f.d < CLOSE; if (!f.moving && near && this.spot < 0) { const i = gridAt(f.x, f.y); this.sel = i >= 0 && i < CELL_ROOMS ? ROOMS[i].id ?? '' : ''; } else if (!near && !f.moving) this.sel = '';
    this.drama.tick(dt, t); const live = this.room.live, id = near || f.moving ? this.sel : ''; if (live.focus !== id) live.focus = id; const far = !this.sel && !f.held && !f.moving ? this.hover : ''; this.room.power.hover = far || (this.canHold(this.hover) ? this.hover : '');
    const say = this.sel && (near || f.moving) ? this.sel : far, st = say ? this.room.power.stateOf(say) : ''; this.hud.room(this.spot >= 0 ? '' : say, st, !!this.sel, !!this.o.readOnly); this.hud.tick(dt); const c = this.sel ? cell(this.sel) : undefined;
    const show = c?.kind === 'upgrade' && st !== 'open' && near && !this.drama.busy && Math.hypot(f.x - this.eye(this.sel).x, 0) < 2.4 ? this.room.parts.spot(c.id, V) : null; this.hud.tag(show ? this.scr(show) : null, c?.kind === 'upgrade' ? c.rp : 0, c?.kind === 'upgrade' && canOpen(c.id));
    this.hud.input.classList.toggle('go', !!(this.hover && (this.hover !== this.sel || this.canHold(this.hover)))); this.hud.input.classList.toggle('held', f.held && !!this.down?.moved); this.call -= dt; if (this.call < 0) { this.call = 1; this.hud.next.classList.toggle('call', !this.o.readOnly && (claimable().length > 0 || nextUpgrades().some((q) => canOpen(q.id)))); }
  }
  private call = 0;
  /** the door is open: what was in it goes to the counters, and the eye draws back to see where the light runs */
  private paid(id: string, c: Claim | null) { this.hud.quiet(true); if (c) { const s = this.room.parts.spot(id); if (s) { const p = this.scr(s); this.hud.spill(p.x, p.y, c.cash, c.rp); } snd('kiosk_accept', 0.4); } const f = this.room.fly; this.later(950, () => { if (this.drama.busy) f.to(f.x, f.y + 0.5, 15, 1700); }); }
}
