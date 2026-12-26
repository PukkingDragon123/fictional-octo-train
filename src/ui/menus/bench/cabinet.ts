// THE CONTROL CABINET (round 45): settings and controls as one grey steel cabinet, drawn flat from Blender renders
// (tools/blender/ui/system.py; ../../kit/atlas.ts). A tube that shows what is being touched, a row of lit page keys, and a
// bay the page's modules slide into: channel strips with their meters, dials, switches, pushes, faders; the page of the
// keys has a keyboard in the bay instead. Every setting is a control of ./controls.ts; a key is moved by ./binds.ts.
import { Atlas, atlas } from '../../kit/atlas';
import RECTS from '../../../../public/art/ui/system.json';
import type { PanelView } from '../../kit/panelView';
import { Page, textWidth } from '../../kit/px';
import { iconFrame, iconBig, iconCv, warmIcons, iconTurn } from '../../kit/icons';
import { LAMP, well } from '../../kit/socket';
import { Spring, clamp, damp, motion, snd } from '../../kit/feel';
import { phosphor, LIT, LIT_DIM, BONE, INKD, REDL } from '../../kit/phosphor';
import { sfx } from '../sfx';
import { keyLabel, type Action } from '../../../core/input';
import { pages, type BenchPage, type Ctl, type PageId } from './controls';
import { useOf, moveTo, clearKey, loose, actionName, ACTION_ICON } from './binds';
import { BAY, TUBE, CARD, BACK, RESET, WIDE, KEY_X, KEY_Y, KEY, MOD, COLS, STRIP, FADER, ROWS, U, V, DECK, MOUSE } from './parts';

interface Mod { c: Ctl | null; art: string; x: number; y: number; w: number; h: number; s: Spring; push: Spring; in: Spring; wait: number; needle: Spring }
interface Cap { code: string; u: number; x: number; y: number; w: number; dn: Spring }
type Hit = { k: 'mod'; m: Mod } | { k: 'page'; i: number } | { k: 'cap'; cap: Cap } | { k: 'mouse'; i: number } | { k: 'back' } | { k: 'reset' } | null;
const BLANKS = ['b_vent', 'b_grille', 'b_fuse', 'b_handle', 'b_gauge', 'b_vent', 'b_handle'], MICE = [{ s: 'Use, strike', icon: 'hammer' }, { s: 'All it offers', icon: 'clipboard' }, { s: 'Zoom, turn', icon: 'lens' }];

export class Cabinet {
  readonly ready: Promise<void>; readonly pages: BenchPage[]; cur = 0; onPage: ((p: BenchPage) => void) | null = null; onBack: (() => void) | null = null; onReset: (() => void) | null = null; onHold: ((on: boolean) => void) | null = null;
  private a: Atlas = atlas('system', RECTS as unknown as Record<string, number[]>); private mods: Mod[] = []; private old: Mod[] = []; private sel: Mod | null = null; private hot: Hit = null; private drag: { m: Mod; x: number; y: number; v: number; moved: boolean } | null = null;
  private keyS: Spring[]; private wide = [new Spring(0, 900, 0.6), new Spring(0, 900, 0.6)]; private caps: Cap[] = []; private held: { a: Action; slot: number; from: Cap | null } | null = null; private looseAt = 0; private msg = ''; private msgAt = -9;
  private t = 0; private knock = new Spring(0, 900, 0.35); private card = new Spring(1, 260, 0.6); private scr = new Page(TUBE.w, TUBE.h); private stat = 1; private hist: number[] = []; private small = document.createElement('canvas');
  constructor(private v: PanelView, start: PageId) {
    this.pages = pages(() => this.again()); this.cur = Math.max(0, this.pages.findIndex((p) => p.id === start)); this.keyS = this.pages.map(() => new Spring(0, 900, 0.55));
    ROWS.forEach((r, j) => { let x = DECK.x; for (const [code, u] of r) { const w = u * U; this.caps.push({ code, u, x: x + w / 2, y: BAY.y + DECK.y - j * V, w: w - 2, dn: new Spring(0, 1300, 0.6) }); x += w; } });
    v.onFine = this.sockets; this.ready = Promise.all([this.a.ready, warmIcons(), document.fonts?.load?.('16px Alagard').catch(() => null)]).then(() => { this.fill(true); });
  }
  get page() { return this.pages[this.cur]; }
  private get keysPage() { return this.page.id === 'controls'; }
  // ---------------------------------------------------------------- the bay
  private mod(c: Ctl | null, art: string, x: number, y: number, w: number, h: number, i: number, run: boolean): Mod { const s = new Spring(c && !run ? this.val(c) : c?.k === 'fader' ? 0 : c ? this.val(c) : 0, c?.k === 'fader' ? 110 : 420, c?.k === 'fader' ? 0.8 : 0.5); if (c) s.to = this.val(c); const n = new Spring(0, 60, 0.4), q = new Spring(run ? 0 : 1, 240, 0.62); q.to = 1; return { c, art, x, y, w, h, s, push: new Spring(0, 700, 0.5), in: q, wait: run ? i * 0.016 : 0, needle: n }; }
  /** the page's modules in the bay: strips side by side for levels, else two rows of cells, what is left over blanked off */
  private fill(run: boolean) {
    const cs = this.page.ctls(), out: Mod[] = []; this.sel = null; const X = BAY.x - (COLS * MOD.w) / 2, Y = [BAY.y + MOD.h / 2, BAY.y - MOD.h / 2];
    if (this.keysPage) { out.push(this.mod(null, 'm_deck', BAY.x, BAY.y, BAY.w, BAY.h, 0, run)); }
    else if (cs.length && cs.length <= 6 && cs.every((c) => c.k === 'fader')) cs.forEach((c, i) => out.push(this.mod(c, 'm_strip', BAY.x + (i - (cs.length - 1) / 2) * (BAY.w / 6), BAY.y, STRIP.w, STRIP.h, i, run)));
    else {
      const wOf = (c: Ctl) => (c.k === 'fader' ? 2 : 1), tot = cs.reduce((a, c) => a + wOf(c), 0), per = Math.max(3, Math.min(COLS, Math.ceil(tot / 2))); const rows: Ctl[][] = [[]]; let n = 0;
      for (const c of cs) { if (n + wOf(c) > per && rows.length < 2) { rows.push([]); n = 0; } rows[rows.length - 1].push(c); n += wOf(c); } let i = 0;
      for (let j = 0; j < 2; j++) { const r = rows[j] ?? [], w = r.reduce((a, c) => a + wOf(c), 0); let col = Math.floor((COLS - w) / 2); const from = col; for (let b = 0; b < col; b++) out.push(this.mod(null, BLANKS[(b * 3 + j * 4 + this.cur) % BLANKS.length], X + (b + 0.5) * MOD.w, Y[j], MOD.w, MOD.h, i++, run)); for (const c of r) { const q = wOf(c); out.push(this.mod(c, 'm_' + c.k, X + (col + q / 2) * MOD.w, Y[j], MOD.w * q, MOD.h, i++, run)); col += q; } for (let b = Math.max(col, from); b < COLS; b++) out.push(this.mod(null, BLANKS[(b * 3 + j * 4 + this.cur) % BLANKS.length], X + (b + 0.5) * MOD.w, Y[j], MOD.w, MOD.h, i++, run)); }
    }
    this.mods = out;
  }
  private val(c: Ctl): number { return c.k === 'fader' ? clamp((c.get() - c.min) / (c.max - c.min)) : c.k === 'dial' ? Math.max(0, c.opts.findIndex(([v]) => v === c.get())) : c.k === 'switch' ? (c.get() ? 1 : 0) : 0; }
  private ang(c: Ctl, i: number) { const n = c.k === 'dial' ? c.opts.length : 1; return n < 2 ? 0 : (i / (n - 1) - 0.5) * Math.min(4.4, (n - 1) * 0.95); }
  private say(c: Ctl, m: Mod): string { return c.k === 'fader' ? c.say(c.get()) : c.k === 'dial' ? c.opts[Math.round(m.s.to)]?.[1] ?? '' : c.k === 'switch' ? (c.late ? 'Relaunch' : m.s.to > 0.5 ? 'On' : 'Off') : ''; }
  /** the page as it is now (a preset moved the others, a window changed) */
  again() { const id = this.sel?.c?.id, n = this.page.ctls(), cur = this.mods.filter((m) => m.c); if (n.length !== cur.length) this.fill(false); else cur.forEach((m, i) => { m.c = n[i]; m.s.to = this.val(n[i]); }); const l = this.mods.find((q) => q.c && q.c.id === id); if (l) this.sel = l; }
  go(i: number) {
    const n = this.pages.length; i = (i + n) % n; if (this.pages[i].run) i = (i + (i >= this.cur ? 1 : -1) + n) % n; if (i === this.cur) return; this.cur = i; this.old = this.mods.map((m) => { m.in.to = 0; m.in.k = 420; m.in.d = 1; return m; }); this.fill(true); this.hot = null; this.card.set(0); this.card.to = 1; this.stat = 1; this.hist = []; this.held = null; this.onHold?.(false); this.knock.kick(-60); snd('switch'); sfx('clamp', 0.32); this.onPage?.(this.page);
  }
  // ---------------------------------------------------------------- by hand, by key, by pad
  private live() { return this.mods.filter((m) => m.c); }
  private pick(m: Mod) { this.sel = m; }
  /** up and down walk the modules, left and right work the one in hand; on the channel strips it is the other way round, as they lie */
  arrow(dx: number, dy: number) { if (this.keysPage) return; const st = this.mods[0]?.art === 'm_strip', step = st ? dx : dy, d = st ? -dy : dx; if (step) { const L = this.live(); if (!L.length) return; const i = this.sel ? L.indexOf(this.sel) : step > 0 ? -1 : 0; this.pick(L[(i + step + L.length) % L.length]); snd('hover'); } else if (d) this.nudge(d); }
  nudge(d: number) { const m = this.sel ?? this.live()[0]; if (!m?.c) return; this.pick(m); const c = m.c; if (c.off) { snd('no'); return; } if (c.k === 'fader') this.put(m, c.get() + d * c.step); else if (c.k === 'dial') this.turn(m, d, false); else if (c.k === 'switch') { if ((d > 0) !== !!m.s.to) this.flick(m); } }
  use(m = this.sel) { if (!m?.c) return; const c = m.c; if (c.off) { snd('no'); m.push.kick(8); return; } if (c.k === 'dial') this.turn(m, 1, true); else if (c.k === 'switch') this.flick(m); else if (c.k === 'push') { m.push.set(1); m.push.to = 0; snd('press', 1.4); void c.run(); } }
  private put(m: Mod, v: number) { const c = m.c; if (c?.k !== 'fader') return; v = Math.round(v / c.step) * c.step; v = clamp(+v.toFixed(4), c.min, c.max); if (Math.abs(v - c.get()) < c.step * 0.4) return; c.set(v); m.s.to = this.val(c); m.needle.kick(3); snd('notch', 0.6); }
  private turn(m: Mod, d: number, wrap: boolean) { const c = m.c; if (c?.k !== 'dial') return; const n = c.opts.length, i = this.val(c); let j = i + d; if (wrap) j = (j + n) % n; if (j < 0 || j >= n) { m.s.kick(d * 3); return; } c.set(c.opts[j][0]); if (m.c === c) m.s.to = j; snd('notch', 1.4); snd('click', 0.6); }
  private flick(m: Mod) { const c = m.c; if (c?.k !== 'switch') return; c.set(!c.get()); m.s.to = m.s.to ? 0 : 1; setTimeout(() => { if (m.c === c) m.s.to = this.val(c); }, 260); this.knock.kick(14); snd('switch', 1.3); }
  private under(x: number, y: number): Hit {
    const inn = (X: number, Y: number, w: number, h: number) => Math.abs(x - X) < w / 2 && Math.abs(y - Y) < h / 2;
    if (inn(BACK.x, BACK.y, WIDE.w, WIDE.h)) return { k: 'back' }; if (inn(RESET.x, RESET.y, WIDE.w, WIDE.h)) return { k: 'reset' }; for (let i = 0; i < this.pages.length; i++) if (inn(KEY_X(i), KEY_Y, KEY.w, KEY.h)) return { k: 'page', i };
    if (this.keysPage) { for (const c of this.caps) if (inn(c.x, c.y, c.w + 2, V)) return { k: 'cap', cap: c }; if (inn(MOUSE.x, MOUSE.y - 14, 56, 96)) return { k: 'mouse', i: y < MOUSE.y - 12 ? 1 : Math.abs(x - MOUSE.x) < 6 ? 2 : x < MOUSE.x ? 0 : 1 }; return null; }
    for (const m of this.mods) if (m.c && inn(m.x, m.y, m.w, m.h)) return { k: 'mod', m }; return null;
  }
  private same(a: Hit, b: Hit) { return a?.k === b?.k && (!a || !b || (a.k === 'mod' ? a.m === (b as typeof a).m : a.k === 'page' || a.k === 'mouse' ? a.i === (b as typeof a).i : a.k === 'cap' ? a.cap === (b as typeof a).cap : true)); }
  move(cx: number, cy: number): boolean {
    const [x, y] = this.v.at(cx, cy); const d = this.drag;
    if (d) { const dx = x - d.x, dy = y - d.y, c = d.m.c!; if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true; if (c.k === 'fader') { const r = d.m.art === 'm_strip' ? dy / (STRIP.run * 2) : dx / (FADER.run * 2); this.put(d.m, d.v + r * (c.max - c.min)); } else if (c.k === 'dial' && Math.abs(dx) + Math.abs(dy) > 15) { this.turn(d.m, dx + dy > 0 ? 1 : -1, false); d.x = x; d.y = y; d.moved = true; } return true; }
    const h = this.under(x, y); if (!this.same(h, this.hot)) { this.hot = h; if (h) snd('hover', h.k === 'cap' ? 0.6 : 1); if (h?.k === 'mod') this.pick(h.m); } return !!h;
  }
  down(cx: number, cy: number): void {
    const [x, y] = this.v.at(cx, cy), h = this.under(x, y); if (!h) return;
    if (h.k === 'back') { this.wide[0].set(1); snd('press'); setTimeout(() => this.onBack?.(), 60); } else if (h.k === 'reset') { this.wide[1].set(1); this.wide[1].to = 0; snd('press'); this.onReset?.(); } else if (h.k === 'page') { this.keyS[h.i].set(1.3); const run = this.pages[h.i].run; if (run) { snd('switch'); run(); } else if (h.i !== this.cur) this.go(h.i); else snd('press', 0.6); } else if (h.k === 'cap') this.pressCap(h.cap);
    else if (h.k === 'mod') {
      const m = h.m, c = m.c!; this.pick(m); if (c.off) { snd('no'); return; } if (c.k === 'fader') { const st = m.art === 'm_strip', v = clamp(st ? (y - m.y - STRIP.slot) / (STRIP.run * 2) + 0.5 : (x - m.x) / (FADER.run * 2) + 0.5), on = st ? Math.abs(x - m.x - STRIP.slotX) < 24 && y < m.y + 40 : true; if (on && Math.abs(v - m.s.v) > 0.12) this.put(m, c.min + v * (c.max - c.min)); }
      this.drag = { m, x, y, v: c.k === 'fader' ? c.get() : 0, moved: false };
    }
  }
  release() { const d = this.drag; this.drag = null; if (d && !d.moved && d.m.c?.k !== 'fader') this.use(d.m); }
  wheel(d: number) { if (this.keysPage) return; const m = this.hot?.k === 'mod' ? this.hot.m : this.sel; if (m) { this.pick(m); this.nudge(d); } }
  // ---------------------------------------------------------------- the keyboard
  private pressCap(k: Cap) { k.dn.kick(46); snd('press'); if (this.held) { this.land(k.code); return; } const u = useOf(k.code), free = loose(); if (u?.a) { this.held = { a: u.a, slot: u.slot, from: k }; sfx('servo', 0.25); this.onHold?.(true); } else if (!u && free.length) { const a = free[this.looseAt++ % free.length]; this.held = { a, slot: 0, from: null }; this.land(k.code); } else if (u) snd('no', 0.6); }
  /** the held action goes here (a drawn key was pressed, or a real one) */
  land(code: string) { const h = this.held; if (!h) return; this.held = null; this.onHold?.(false); const k = this.caps.find((q) => q.code === code); k?.dn.kick(46); if (code === 'Escape') { snd('back'); return; } if (code === 'Backspace') { clearKey(h.a, h.slot); snd('back'); return; } if (moveTo(h.a, h.slot, code)) { snd('ok', 0.8); snd('pin'); this.knock.kick(16); } else { snd('no'); this.msg = useOf(code)?.name ?? keyLabel(code); this.msgAt = this.t; } }
  drop(): boolean { if (!this.held) return false; this.held = null; this.onHold?.(false); snd('back'); return true; }
  /** a real key pressed while nothing is held: the drawn one goes down with it */
  echo(code: string) { const k = this.caps.find((q) => q.code === code); if (k) { k.dn.kick(46); this.hot = { k: 'cap', cap: k }; } }
  resetDone() { this.wide[1].set(1); this.wide[1].to = 0; this.knock.kick(24); this.again(); for (const m of this.mods) if (m.c) m.push.kick(9); for (const k of this.caps) k.dn.kick(14 + Math.random() * 30); snd('ok'); }
  /** what the tube says on the keys' page: what is under the finger, or held */
  private word(): { s: string; icon: string; held: boolean } | null { if (this.t - this.msgAt < 1.6) return { s: this.msg, icon: 'back', held: false }; const h = this.held; if (h) return { s: actionName(h.a), icon: ACTION_ICON[h.a] ?? 'gear', held: true }; if (this.hot?.k === 'mouse') return { ...MICE[this.hot.i], held: false }; const u = this.hot?.k === 'cap' ? useOf(this.hot.cap.code) : null; return u ? { s: u.name, icon: u.icon || 'keycap', held: false } : null; }
  // ---------------------------------------------------------------- every frame
  update(dt: number) {
    this.t += dt; const v = this.v, p = v.page, c = p.c, A = this.a, X = (x: number) => v.X(x), Y = (y: number) => v.Y(y); p.clear('#0c0e10'); A.draw(c, 'cab', X(0), Y(0));
    // the bay
    c.save(); c.beginPath(); c.rect(X(BAY.x - BAY.w / 2), Y(BAY.y + BAY.h / 2), BAY.w, BAY.h); c.clip(); for (const m of this.old) m.in.step(dt); this.old = this.old.filter((m) => m.in.v > 0.02); let land = false;
    for (const m of this.old) this.mdraw(m, dt, -(1 - m.in.v) * (BAY.h + 20)); for (const m of this.mods) { if (m.wait > 0) { m.wait -= dt; continue; } const was = m.in.v; m.in.step(dt); if (was < 0.97 && m.in.v >= 0.97) land = true; this.mdraw(m, dt, (1 - m.in.v) * (BAY.h + 12)); } c.restore(); if (land) { this.knock.kick(10); snd('click', 0.5); }
    this.header(dt); this.tube(dt); const k = this.knock.step(dt) * motion(); v.show(0, Math.abs(k) > 0.35 ? Math.round(clamp(k, -3, 3)) : 0);
  }
  private txt(s: string, x: number, y: number, col: string, max: number, al: 'l' | 'c' | 'r' = 'c', shade: string | null = '#000000') { this.v.page.text(s, x, y - 10, col, { align: al, max, shade }); }
  private lit(s: string, x: number, y: number, on: boolean, max: number) { const c = this.v.page.c, col = on ? LIT : LIT_DIM; if (on) { c.globalAlpha = 0.16; c.fillStyle = LIT; c.fillRect(Math.round(x - max / 2 - 1), y - 7, max + 2, 14); c.globalAlpha = 1; } this.txt(s, x, y, col, max, 'c', on ? '#5a2c06' : null); }
  private mdraw(m: Mod, dt: number, off: number) {
    const v = this.v, p = v.page, c = p.c, A = this.a, x = v.X(m.x), y0 = v.Y(m.y) - Math.round(off), Yy = (d: number) => y0 - d, on = m === this.sel, hov = this.hot?.k === 'mod' && this.hot.m === m, s = m.s.step(dt), ps = m.push.step(dt), q = m.c;
    A.draw(c, m.art, x, y0, 0, hov ? 0.10 : 0); if (!q) { if (m.art === 'm_deck') this.board(dt, off); return; } const nm = q.off ? '#7a7468' : on ? '#ffd27a' : BONE;
    if (m.art === 'm_strip') {
      const t = this.t, lv = s * (0.62 + 0.3 * Math.abs(Math.sin(t * 5.1 + m.x) * Math.sin(t * 2.3 + m.x * 2)) * Math.min(1, motion() + 0.2)); m.needle.to = lv; const a = -0.9 + clamp(m.needle.step(dt), -0.05, 1.08) * 1.8, nx = x, ny = Yy(STRIP.needle); c.save(); c.beginPath(); c.rect(x - 41, Yy(98), 82, 42); c.clip(); p.line(nx + 1, ny + 1, nx + 1 + Math.sin(a) * STRIP.len, ny + 1 - Math.cos(a) * STRIP.len, 'rgba(60,40,20,0.35)'); p.line(nx, ny, nx + Math.sin(a) * STRIP.len, ny - Math.cos(a) * STRIP.len, '#1c1512'); p.line(nx + 0.6, ny, nx + 0.6 + Math.sin(a) * STRIP.len * 0.7, ny - Math.cos(a) * STRIP.len * 0.7, '#8a2014'); c.globalAlpha = 0.2; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x - 41, Yy(98)); c.lineTo(x - 8, Yy(98)); c.lineTo(x - 30, Yy(56)); c.lineTo(x - 41, Yy(56)); c.fill(); c.restore();
      A.draw(c, s > 0.02 ? 'lamp1' : 'lamp0', x + STRIP.lampX, Yy(STRIP.lamp)); if (s > 0.02) this.halo(x + STRIP.lampX, Yy(STRIP.lamp) + 1, 13, 0.5); this.lit(String(Math.round(clamp(s) * 100)), x + STRIP.winX, Yy(STRIP.win), true, 32); A.draw(c, 'cap_v', x + STRIP.slotX, Yy(STRIP.slot + (s - 0.5) * 2 * STRIP.run) + 3, 0, hov ? 0.22 : 0); this.txt(q.name, x, Yy(STRIP.name), nm, 82); return;
    }
    if (q.k === 'fader') { for (let i = 0; i <= 20; i++) if (i / 20 <= s + 0.01) p.box(x - 66 + i * 6.6, Yy(16), 2, 4, '#c8481e'); this.txt(q.name, x + FADER.nameX, Yy(MOD.name), nm, 112); this.lit(this.say(q, m), x + FADER.winX, Yy(MOD.name - 0.5), true, 38); A.draw(c, 'cap_h', x + (s - 0.5) * 2 * FADER.run, Yy(FADER.y) + 3, 0, hov ? 0.22 : 0); return; }
    this.txt(q.name, x, Yy(MOD.name), nm, 81);
    if (q.k === 'dial') { const n = q.opts.length; for (let i = 0; i < n; i++) { const a = this.ang(q, i), cur = i === Math.round(m.s.to); for (let r = 25; r < (cur ? 31 : 29); r++) p.box(x + Math.sin(a) * r - 1, Yy(MOD.mid) - Math.cos(a) * r - 1, 2, 2, cur ? '#c8481e' : INKD); } A.draw(c, 'knob', x, Yy(MOD.mid) + 4, ((this.ang(q, s) + 2.3) / 4.6) * (A.frames('knob') - 1), hov ? 0.2 : 0); this.lit(this.say(q, m), x, Yy(MOD.win), !q.off, 64); }
    else if (q.k === 'switch') { const o = s > 0.5; A.draw(c, o ? 'lamp1' : 'lamp0', x + 29, Yy(MOD.mid)); if (o) this.halo(x + 29, Yy(MOD.mid) + 1, 15, 0.6); A.draw(c, 'lever', x, Yy(MOD.mid), s < 0.3 ? 0 : s > 0.7 ? 2 : 1, hov ? 0.2 : 0); this.lit(this.say(q, m), x, Yy(MOD.win), m.s.to > 0.5 && !q.off, 64); }
    else { A.draw(c, ps > 0.25 || (this.drag?.m === m) ? 'push1' : 'push0', x, Yy(MOD.mid) + 3, 0, hov ? 0.16 : 0); }
  }
  private halo(x: number, y: number, r: number, k: number) { const c = this.v.page.c, op = c.globalCompositeOperation, f = 0.92 + 0.08 * Math.sin(this.t * 9 + x), g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(255,170,60,${k * f})`); g.addColorStop(1, 'rgba(255,120,20,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = op; }
  /** the page keys, the card, the way back */
  private header(dt: number) {
    const v = this.v, p = v.page, c = p.c, A = this.a;
    this.pages.forEach((_, i) => { const s = this.keyS[i], on = i === this.cur, hov = this.hot?.k === 'page' && this.hot.i === i; s.to = on ? 1 : 0; s.step(dt); this.lum[i] = damp(this.lum[i] ?? 0.64, on ? 1.2 : hov ? 0.95 : 0.64, 14, dt); });
    const s = this.card.step(dt), cy = v.Y(CARD.y), cx = v.X(CARD.x); c.save(); c.beginPath(); c.rect(cx - 82, cy - 11, 165, 22); c.clip(); const name = this.page.name, w = textWidth(name); p.text(name, cx - w / 2 + 9 + Math.round((1 - s) * 120), cy - 10, '#2a2019', { shade: null }); const ic = iconCv(this.page.icon, 20); if (ic) c.drawImage(ic, Math.round(cx - w / 2 - 20 + (1 - s) * 120), cy - 12); c.restore();
    ([['Back', BACK, 0, 'back'], ['Reset', RESET, 1, 'reset']] as [string, { x: number; y: number }, number, string][]).forEach(([n, at, i, k]) => { const d = this.wide[i].step(dt), dn = d > 0.4, hov = this.hot?.k === k, x = v.X(at.x), y = v.Y(at.y); A.draw(c, dn ? 'wide1' : 'wide0', x, y + 3, 0, hov ? 0.14 : 0); p.text(n, x, y - 5 + (dn ? 2 : 0), hov ? '#8a2014' : '#241c16', { align: 'c', shade: null }); });
  }
  private lum: number[] = [];
  /** the page keys, at the screen's own fineness: a gunmetal and brass socket, its coloured lamp, the picture standing in it */
  private sockets = (c: CanvasRenderingContext2D, u: number, ox: number, oy: number) => {
    const A = this.a, f = u % 3 ? 2 : 3, k = u / f, art = 'sock' + f; if (!A.has(art)) return; c.save(); c.translate(ox, oy); c.scale(k, k); c.imageSmoothingEnabled = k < 1; const W0 = Math.round(105 * f / 2), H0 = Math.round(87 * f / 2);
    this.pages.forEach((q, i) => {
      const on = i === this.cur, hov = this.hot?.k === 'page' && this.hot.i === i, L = this.lum[i] ?? 0.64, d = clamp(this.keyS[i].v, -0.3, 1.5), x = Math.round(KEY_X(i) * f), y = Math.round(-KEY_Y * f), lamp = LAMP[q.icon] ?? 0x1c9cbc, dn = Math.round(d * 2 * f / 2);
      c.drawImage(well(W0, H0, lamp, L), x - (W0 >> 1), y - (H0 >> 1)); iconBig(c, q.icon, f * 36, x, y + dn, hov ? iconTurn(this.t) : on ? Math.round(Math.sin(this.t * 0.9) * 0.9) : 0);
      if (L < 0.92) { c.fillStyle = `rgba(6,9,12,${((0.92 - L) * 0.45).toFixed(2)})`; c.fillRect(x - (W0 >> 1), y - (H0 >> 1), W0, H0); }
      A.draw(c, art, x, y + 2 * f / 2, 0, hov && !on ? 0.12 : 0);
      if (on) { const r = 50 * f, g = c.createRadialGradient(x, y, r * 0.2, x, y, r), [R, G, B] = [lamp >> 16 & 255, lamp >> 8 & 255, lamp & 255], a = 0.34 * (0.94 + 0.06 * Math.sin(this.t * 9)); g.addColorStop(0, `rgba(${R},${G},${B},${a})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
    }); c.restore();
  };
  /** the keys in their wells */
  private board(dt: number, off: number) {
    const v = this.v, p = v.page, c = p.c, A = this.a, h = this.held;
    for (const k of this.caps) {
      const u = useOf(k.code), own = !u || u.own, from = h?.from === k, hov = this.hot?.k === 'cap' && this.hot.cap === k; k.dn.to = from ? 1 : 0; const d = k.dn.step(dt) > 0.4 ? 1 : 0, x = v.X(k.x), y = v.Y(k.y) - Math.round(off), fx = Math.round(x - k.w / 2 + 5), fy = y - 14 + d * 2;
      A.draw(c, `k${own ? 'd' : 'b'}${d}_${k.u}`, x, y + 3, 0, hov ? 0.18 : from ? 0.3 : 0); const s = k.code === 'Backspace' ? '<' : k.code.startsWith('Meta') ? '' : k.code === 'Delete' ? 'Del' : k.code === 'PageUp' ? 'Pg' : k.code === 'PageDown' ? 'Pn' : k.code === 'End' ? 'En' : k.code === 'ControlRight' ? 'Ct' : keyLabel(k.code), ar = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[k.code], col = own ? '#c9c4b6' : INKD;
      if (ar !== undefined) for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) { const [a, b] = ar === 0 ? [j, i - 2] : ar === 2 ? [j, 2 - i] : ar === 1 ? [2 - i, j] : [i - 2, j]; p.dot(fx + 5 + a, fy + 6 + b, col); } else if (s) p.text(s, fx, fy - 4, col, { max: k.w - 9 });
      if (u?.icon && !from) { const ic = iconCv(u.icon, 20); if (ic) { if (own) c.globalAlpha = 0.75; c.drawImage(ic, Math.round(x + k.w / 2 - 27), y - 4 + d * 2); c.globalAlpha = 1; } }
      if (from && h) iconFrame(c, ACTION_ICON[h.a] ?? 'gear', 32, x - 18, y - 34 + Math.round(Math.sin(this.t * 6) * 2), iconTurn(this.t));
    }
    const mh = this.hot?.k === 'mouse' ? this.hot.i : -1, mx = v.X(MOUSE.x), my = v.Y(MOUSE.y) - Math.round(off); A.draw(c, 'mouse', mx, my - 18, 0, mh >= 0 ? 0.08 : 0); if (mh >= 0) { c.globalAlpha = 0.35; p.box(mh === 2 ? mx - 4 : mh === 0 ? mx - 20 : mx + 6, my - 26, mh === 2 ? 8 : 14, 26, '#ffb95a'); c.globalAlpha = 1; }
  }
  // ---------------------------------------------------------------- the tube
  private tube(dt: number) {
    const P = phosphor(), p = this.scr, W = p.w, H = p.h, t = this.t, mo = motion(), l = this.sel, q = l?.c; p.clear(P.bg); for (let x = 9; x < W; x += 20) p.box(x, 0, 1, H, P.deep); for (let y = 4; y < H; y += 20) p.box(0, y, W, 1, P.deep);
    const big = (kind: string, x: number, y: number, size = 48) => iconFrame(p.c, kind, size, Math.round(x - size / 2 - 2), Math.round(y - size / 2 - 2), iconTurn(t * 0.25)), w = this.keysPage ? this.word() : null, two = (s: string, y: number) => { const L = p.para(s, 0, 0, W - 8, null); L.slice(0, 2).forEach((r, i) => p.text(r, W / 2, y + i * 14 - (L.length > 1 ? 7 : 0), P.text, { align: 'c' })); };
    if (this.keysPage) { big(w?.icon ?? 'keycap', W / 2, 28 + (w?.held ? Math.sin(t * 6) * 2 : 0)); two(w?.s ?? 'Controls', 62); }
    else if (!q || !l) { const f = this.page.facts?.(); if (f?.length) f.slice(Math.floor(t / 4) * 5 % Math.max(5, Math.ceil(f.length / 5) * 5)).slice(0, 5).forEach(([a, b], i) => { p.text(a, 5, 1 + i * 16, P.mid, { max: 88 }); p.text(b, W - 5, 1 + i * 16, P.text, { align: 'r', max: 26 }); }); else { big(this.page.icon, W / 2, 32); p.text(this.page.name, W / 2, 62, P.text, { align: 'c' }); } }
    else {
      const fx = q.fx ?? '', v = q.k === 'dial' ? l.s.to / Math.max(1, q.opts.length - 1) : q.k === 'push' ? 0 : l.s.to; let x = 30, y = 30; if (fx === 'shake') { x += Math.sin(t * 47) * v * 5 * mo; y += Math.sin(t * 61) * v * 4 * mo; } else if (fx === 'swing') { x += Math.sin(t * 3) * v * 8 * mo; y += Math.abs(Math.cos(t * 3)) * v * 4 * mo; }
      if (fx === 'smear' && v > 0) for (let i = 5; i > 0; i--) { p.c.globalAlpha = 0.16 * v; big(q.icon, x - i * 5 * v * Math.sin(t * 2.4) * (0.4 + mo), y); p.c.globalAlpha = 1; } big(q.icon, x, y);
      if (fx === 'pixels') { const k = Math.max(1, Math.round(q.id === 'pixelHeight' ? (1 - v) * 5 + 1 : q.id === 'rscale' ? (1 - v) * 4 + 1 : v * 5 + 1)); if (k > 1) { const s = 54, n = Math.ceil(s / k), cv = this.small; cv.width = cv.height = n; const o = cv.getContext('2d')!; o.imageSmoothingEnabled = false; o.drawImage(p.cv, x - 27, y - 27, s, s, 0, 0, n, n); p.c.drawImage(cv, 0, 0, n, n, x - 27, y - 27, n * k, n * k); } } else if (fx === 'grain') for (let i = 0; i < 260 * v; i++) p.dot(x - 27 + Math.random() * 54, y - 27 + Math.random() * 54, Math.random() < 0.5 ? '#ffffff' : '#000000'); else if (fx === 'flash' && l.s.to < 0.5 && Math.sin(t * 9) > 0.86 && mo > 0.2) p.box(2, 2, 58, 58, 'rgba(255,250,230,0.6)'); else if (fx === 'blood') for (let i = 0; i < v * 26; i++) { const a = i * 2.4, r = 10 + ((i * 13) % 24); p.disc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 1 + (i % 3), '#a01c14'); }
      const s = this.say(q, l); if (s) { const z = textWidth(s) * 2 <= 54 ? 2 : 1, col = q.k === 'switch' && !l.s.to ? REDL : P.hot; p.c.save(); p.c.translate(88, z === 2 ? 14 : 22); p.c.scale(z, z); p.text(s, 0, 0, col, { align: 'c', max: 58 }); p.c.restore(); }
      if (q.k === 'fader') { for (let i = 0; i < 18; i++) p.box(5 + i * 6, 56, 4, 6, i / 18 < l.s.v ? P.mid : P.line); } else if (q.k === 'dial') q.opts.forEach((_o, i) => p.box(5 + (i * 108) / q.opts.length, i === l.s.to ? 56 : 59, 108 / q.opts.length - 2, i === l.s.to ? 6 : 2, i === l.s.to ? P.mid : P.line));
      if (fx === 'level') { this.hist.push(l.s.v * (0.35 + 0.65 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)))); if (this.hist.length > 54) this.hist.shift(); this.hist.forEach((h, i) => p.box(61 + i, 53 - h * 10, 1, h * 10, P.dim)); } p.text(q.name, W / 2, 65, P.text, { align: 'c', max: W - 6 });
    }
    // the glass over it: lines, a bloom, a slow roll, snow when the page changes
    this.stat = damp(this.stat, 0.02, 7, dt); const c = p.c, X = this.v.X(TUBE.x), Y = this.v.Y(TUBE.y), o = this.v.page.c, x0 = X - W / 2, y0 = Y - H / 2; if (this.stat > 0.04) for (let i = 0; i < 900 * this.stat; i++) p.dot(Math.random() * W, Math.random() * H, Math.random() < 0.5 ? P.mid : P.deep); c.fillStyle = 'rgba(0,0,0,0.20)'; for (let y = 0; y < H; y += 2) c.fillRect(0, y, W, 1); const ry = (t * 21) % (H + 40) - 30; c.fillStyle = 'rgba(200,235,245,0.035)'; c.fillRect(0, ry, W, 26);
    o.save(); o.beginPath(); const K = 9; o.moveTo(x0 + K, y0); o.lineTo(x0 + W - K, y0); o.lineTo(x0 + W, y0 + K); o.lineTo(x0 + W, y0 + H - K); o.lineTo(x0 + W - K, y0 + H); o.lineTo(x0 + K, y0 + H); o.lineTo(x0, y0 + H - K); o.lineTo(x0, y0 + K); o.closePath(); o.clip(); o.drawImage(p.cv, x0, y0); o.globalCompositeOperation = 'lighter'; o.imageSmoothingEnabled = true; const sm = this.small; sm.width = 30; sm.height = 21; const sc = sm.getContext('2d')!; sc.drawImage(p.cv, 0, 0, 30, 21); o.globalAlpha = 0.42; o.drawImage(sm, x0, y0, W, H); o.imageSmoothingEnabled = false; o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
    const vg = o.createRadialGradient(X, Y, 30, X, Y, 76); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)'); o.fillStyle = vg; o.fillRect(x0, y0, W, H); o.fillStyle = 'rgba(220,235,240,0.055)'; o.beginPath(); o.moveTo(x0 + 8, y0); o.lineTo(x0 + 58, y0); o.lineTo(x0 + 22, y0 + H); o.lineTo(x0 - 20, y0 + H); o.fill(); o.restore();
  }
}
