// THE HEALTH CHECK: on the watch, in its Status program, and the same thing afloat over the running game for a quick look. On the left the unit's own body with its real
// wounds on it, on the right each hurt part and how it stands. A pressed wound opens and says what can be done for it and
// with what; the work is an ordinary timed action the unit does where it stands, so it can be walked out of or bitten out
// of. No room, no camera, no pause.
import { G } from '../../game/G';
import type { Player } from '../../entities/player';
import type { Outfit } from '../../entities/humanRig';
import { INJURY_INFO, PART_NAMES, type Injury } from '../../survival/body';
import { woundNeeds, isOpen } from '../../survival/wounds';
import { fpOwner } from '../../fp/fp';
import { Page } from '../kit/px';
import { warmIcons } from '../kit/icons';
import { snd, clamp } from '../kit/feel';
import { Figure } from '../kit/figure';
import { Glass } from '../bandos/glass';
import { Desk } from '../bandos/desk';
import { PH, W } from '../bandos/look';
import { bestTreatment, treatOptions, type TreatOpt } from './treat';

const PW = 420, PHT = 296, BW = 120, ROW = 36, OPT = 23, FOOT = 28;
/** the picture for each thing that can be done */
const ICON: Record<TreatOpt['key'], string> = { tq: 'splint', untq: 'splint', pull: 'shard', disinfect: 'bottle', stitch: 'stitch', bandage: 'bandage', rebandage: 'bandage', unbandage: 'bandage', splint: 'splint', caut: 'fire', close: 'stitch' };
const CAUSE: Record<string, string> = { bruise: 'bruise', scratch: 'claw', laceration: 'razor', deep: 'gash', bite: 'teeth', burn: 'fire', fracture: 'fracture', glass: 'shard', bullet: 'bullet', amputation: 'saw' };

/** undressed to its underwear, so that every wound shows */
function bare(u: Player): Outfit {
  let o: Outfit = {}; try { o = u.computeOutfit(); } catch { /* as it is */ }
  const fem = (u.app?.bodyShape ?? 0.3) > 0.55;
  return { torso: fem ? { tex: 'c_bandeau', color: 0xd8d4c8, sleeve: 'none' } : { tex: 'c_bare', color: u.app?.skin ?? 0xe8b98f, sleeve: 'none' }, legs: { tex: 'c_underwear', color: 0xd8d4c8 }, wrist: o.wrist, cond: { ...(o.cond ?? {}) } };
}
/** how a wound stands, in a few words, the worst first */
function state(w: Injury, flow: number): { text: string; bad: boolean } {
  const s: string[] = [];
  if (flow > 0.12) s.push('bleeding badly'); else if (flow > 0.02) s.push('bleeding');
  if (w.infection > 0.15) s.push('infected');
  if (w.foreign) s.push(w.type === 'bullet' ? 'bullet in it' : 'glass in it');
  if (w.tq != null) s.push('tied off');
  if (w.bandage) s.push(!w.bandage.clean ? 'dirty bandage' : w.bandage.soak > 0.6 ? 'soaked bandage' : 'bandaged');
  else if (isOpen(w) && w.disinfected <= 0 && (w.dirt ?? 0) > 0.2) s.push('dirty');
  if (w.stitched) s.push('stitched'); if (w.splinted) s.push('splinted');
  if (!s.length && w.heal > 0.5) s.push('healing');
  return { text: [INJURY_INFO[w.type].name, ...s].slice(0, 3).join(', '), bad: flow > 0.02 || w.infection > 0.15 || woundNeeds(w, flow) === 'stop' };
}
const overall = (h: number) => (h > 92 ? 'In good shape' : h > 75 ? 'Lightly hurt' : h > 50 ? 'Hurt' : h > 28 ? 'Badly hurt' : h > 10 ? 'Critical' : 'Dying');

/** The body, its wounds and what can be done for them: drawn into whatever window it is given, on the watch or afloat. */
export class HealthView {
  sel: number | null = null; private g!: Glass; private desk!: Desk; private p!: Page; private fig: Figure | null = null; private scroll = 0; private tall = 0; private lastX = -999; private list: { w: Injury; b: number }[] = [];
  private box = { FX: 0, FY: 0, FW: BW, FH: 0, LX: 0, LW: 0, W: 0 };
  close() { this.fig?.dispose(); this.fig = null; this.scroll = 0; this.lastX = -999; }
  wheel(d: number): boolean { this.scroll = clamp(this.scroll + d * 24, 0, Math.max(0, this.tall - this.box.FH)); return true; }
  draw(g: Glass, d: Desk, dt: number, u: Player, x: number, y: number, w: number, h: number, btns: [string, () => void][] = []) {
    this.g = g; this.desk = d; this.p = g.p; const b = u.body, FH = h - FOOT; this.box = { FX: x, FY: y, FW: BW, FH, LX: x + BW + 6, LW: w - BW - 6, W: w }; if (!g.held) this.lastX = -999;
    if (!this.fig) { this.fig = new Figure(BW - 4, FH - 4, 1.96, { outfit: bare, plain: true }); this.fig.mid = 0.93; }
    this.list = b.allInjuries().filter((q) => q.heal < 0.92 && (!b.isSevered(q.part) || q.type === 'amputation')).map((q) => ({ w: q, b: b.injuryBleed(q) })).sort((m, n) => n.b * 3 + n.w.infection + n.w.sev - (m.b * 3 + m.w.infection + m.w.sev));
    if (this.sel !== null && !this.list.some((q) => q.w.id === this.sel)) this.sel = null;
    this.body(dt, u); this.wounds(u); this.foot(u, btns);
  }
  /** the body, turned by hand; each hurt part is marked and answers */
  private body(dt: number, u: Player) {
    const { FX, FY, FW, FH } = this.box, g = this.g, p = this.p, f = this.fig!, hot = this.list.find((q) => 'w' + q.w.id === g.hot || 'm' + q.w.id === g.hot) ?? this.list.find((q) => q.w.id === this.sel);
    this.desk.slab(FX, FY, FW, FH, true, '#4a4c45'); g.zone('turn', FX, FY, FW, FH, () => { /* a drag turns it */ }, { snd: '', drag: (x) => { if (this.lastX > -900) f.yaw += (x - this.lastX) * 0.025; this.lastX = x; } });
    f.sores = hot ? [{ part: hot.w.part, k: 0.25, wet: hot.b > 0.02, bad: hot.w.infection > 0.15, hot: false }] : []; f.step(dt, u); if (!f.ready) return; p.c.drawImage(f.cv, FX + 2, FY + 2);
    const seen = new Set<string>(); for (const { w, b } of this.list) { if (seen.has(w.part)) continue; seen.add(w.part); const at = f.at(w.part); if (!at) continue; const cx = Math.round(FX + 2 + at[0]), cy = Math.round(FY + 2 + at[1]), on = hot?.w.part === w.part, r = on ? 9 : 7, c = b > 0.02 || w.infection > 0.15 ? (Math.sin(g.t * 6) > 0.3 ? '#ff8a70' : '#e0412e') : on ? '#fff0c0' : '#d8a050'; g.zone('m' + w.id, cx - 9, cy - 9, 18, 18, () => { this.sel = w.id; }); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { p.box(sx < 0 ? cx - r : cx + r - 3, cy + sy * r, 4, 1, c); p.box(cx + sx * r, sy < 0 ? cy - r : cy + r - 3, 1, 4, c); } }
  }
  private wounds(u: Player) {
    const { LX, LW, FY, FH } = this.box, g = this.g, d = this.desk, p = this.p; d.sheet(LX, FY, LW, FH); if (!this.list.length) { d.pic('bandage', LX + 22, FY + 24, 20, { dim: true }); p.text('No injuries', LX + 38, FY + 14, W.dim); this.tall = 0; return; }
    p.c.save(); p.c.beginPath(); p.c.rect(LX + 2, FY + 2, LW - 4, FH - 4); p.c.clip(); let y = FY + 3 - this.scroll; const y0 = y, top = FY + 2, end = FY + FH - 2, inside = (Y: number, h: number) => Y + h > top + 6 && Y < end - 6;
    for (const { w, b } of this.list) {
      const on = this.sel === w.id, s = state(w, b); if (inside(y, ROW)) {
        const r = d.row('w' + w.id, LX + 2, y, LW - 4, ROW, on, () => { this.sel = on ? null : w.id; }); d.pic(CAUSE[w.type] ?? 'blood', LX + 19, y + ROW / 2, 20); p.text(PART_NAMES[w.part], LX + 36, y - 1, r.ink, { max: LW - 42 });
        p.text(s.text, LX + 36, y + 14, s.bad ? (on ? '#ffb09a' : '#a01c10') : on ? '#bfe8b8' : W.dim, { max: LW - 42 });
      }
      y += ROW; if (on) {
        const all = treatOptions(u, w), best = bestTreatment(w, all); if (!all.length) { p.text(w.type === 'fracture' ? 'Set. Rest it.' : 'It needs rest', LX + 36, y, W.dim); y += OPT; }
        for (const o of all) { if (inside(y, OPT)) { const can = !!o.run && !o.missing; d.btn('t' + w.id + o.key, '', LX + 8, y + 1, LW - 17, OPT - 3, () => { if (!can) { snd('no'); return; } o.run!(); }, { dim: !can }); d.pic(ICON[o.key], LX + 20, y + OPT / 2, 16, { dim: !can }); const nw = p.text(o.label, LX + 32, y - 1, can ? (o === best ? '#0d4a24' : W.ink) : W.sh, { max: LW - 44 }), t = o.missing ? 'need ' + o.missing : (o.using ?? ''); if (t && LW - 54 - nw > 24) p.text(t, LX + LW - 14, y - 1, o.missing ? '#8a2418' : W.dim, { align: 'r', max: LW - 54 - nw }); } y += OPT; }
        y += 3;
      }
      p.box(LX + 4, y - 1, LW - 8, 1, W.rule);
    }
    p.c.restore(); this.tall = y - y0 + 6; this.scroll = clamp(this.scroll, 0, Math.max(0, this.tall - FH)); if (this.tall > FH) { const n = Math.max(14, FH * FH / this.tall), Y = FY + 2 + (FH - 4 - n) * this.scroll / (this.tall - FH); p.box(LX + LW - 5, Y, 3, n, W.sh); }
  }
  /** along the bottom: how it is all told, or the work in hand; at the right whatever the window wants there */
  private foot(u: Player, btns: [string, () => void][]) {
    const { FX, FY, FH, W: w } = this.box, p = this.p, d = this.desk, y = FY + FH + 4, a = u.actions.current as unknown as { name: string; progress: number; started: boolean; inj?: Injury } | undefined, work = !!a?.inj && a.started;
    let x = FX + w; for (const [n, fn] of work ? ([['Stop', () => u.actions.clear()]] as [string, () => void][]) : btns) { x -= 54; d.btn('b' + n, n, x + 2, y + 1, 50, 20, fn); }
    const M = FX + 156, mw = x - M - (work ? 6 : 34); if (work) { p.text(a!.name, FX + 2, y + 1, W.ink, { max: 150 }); d.meter(M, y + 3, mw, 16, a!.progress, PH.mid, PH.hot); return; }
    const h = u.body.health, low = h < 50; p.text(overall(h), FX + 2, y + 1, low ? '#a01c10' : W.ink); d.meter(M, y + 3, mw, 16, h / 100, low ? '#e0412e' : PH.mid, low ? '#ffb09c' : PH.hot); p.text(String(Math.round(h)), x - 4, y + 1, low ? '#a01c10' : W.ink, { align: 'r' });
  }
}

/** The same, afloat over the game: for a quick look without raising the watch. */
export class HealthPanel {
  open = false; readonly view = new HealthView();
  private el = document.createElement('div'); private page = new Page(PW, PHT); private g = new Glass(this.page); private desk = new Desk(this.g, { go() { /* no programs here */ }, close: () => this.close(), big() { /* nor here */ }, pack() { /* nor here */ }, check() { /* this is it */ } });
  private at = { x: -1, y: -1 }; private k = 1; private move: { x: number; y: number } | null = null; private over = false;

  constructor() {
    (G as unknown as { healthPanel: HealthPanel }).healthPanel = this; void warmIcons();
    const e = this.el; e.style.cssText = 'position:fixed;z-index:46;display:none;touch-action:none;user-select:none;filter:drop-shadow(0 6px 0 rgba(0,0,0,.35))'; const c = this.page.cv; c.style.cssText = 'display:block;image-rendering:pixelated;width:100%;height:100%'; e.append(c); document.body.append(e);
    const pt = (q: PointerEvent) => { const r = c.getBoundingClientRect(); return [(q.clientX - r.left) / this.k, (q.clientY - r.top) / this.k] as const; }, eat = (q: Event) => { q.stopPropagation(); };
    e.addEventListener('pointerenter', () => this.hover(true)); e.addEventListener('pointerleave', () => { if (!this.move) { this.hover(false); this.g.out(); } });
    e.addEventListener('pointerdown', (q) => { eat(q); q.preventDefault(); if (q.button === 2) return; e.setPointerCapture(q.pointerId); const [x, y] = pt(q); if (!this.g.down(x, y) && y < 22) this.move = { x: q.clientX - this.at.x, y: q.clientY - this.at.y }; });
    e.addEventListener('pointermove', (q) => { eat(q); if (this.move) { this.at = { x: q.clientX - this.move.x, y: q.clientY - this.move.y }; this.place(); return; } const [x, y] = pt(q); e.style.cursor = this.g.move(x, y) ? 'pointer' : 'default'; });
    const up = (q: Event) => { eat(q); this.g.up(); this.move = null; }; for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, up); for (const n of ['mousedown', 'mouseup', 'click', 'dblclick']) e.addEventListener(n, eat); e.addEventListener('contextmenu', (q) => { eat(q); q.preventDefault(); });
    e.addEventListener('wheel', (q) => { eat(q); this.view.wheel(Math.sign(q.deltaY)); }, { passive: true });
    window.addEventListener('keydown', (q) => { if (this.open && q.code === 'Escape') { q.preventDefault(); q.stopImmediatePropagation(); this.close(); } }, true);
    G.addSystem({ name: 'healthPanel', update: (dt: number) => this.frame(dt) });
  }
  private hover(on: boolean) { if (this.over === on) return; this.over = on; if (G.input) G.input.pointerOverUI = on; }
  private place() {
    const k = (this.k = Math.max(1, Math.floor(innerHeight / 500))), w = PW * k, h = PHT * k; if (this.at.x < 0) this.at = { x: 16, y: Math.round(Math.min(innerHeight - h - 90, innerHeight * 0.24)) };
    this.at.x = Math.round(Math.max(0, Math.min(innerWidth - w, this.at.x))); this.at.y = Math.round(Math.max(0, Math.min(innerHeight - h, this.at.y))); const s = this.el.style; s.left = this.at.x + 'px'; s.top = this.at.y + 'px'; s.width = w + 'px'; s.height = h + 'px';
  }
  toggle(v = !this.open) { if (v) this.show(); else this.close(); }
  /** `id`: the wound to open it at */
  show(id?: number) {
    const p = G.local; if (!p || p.body.dead) return; if (id !== undefined) this.view.sel = id; if (this.open) return;
    this.open = true; this.g.forget(); this.place(); this.el.style.display = 'block'; snd('press');
  }
  close() { if (!this.open) return; this.open = false; this.el.style.display = 'none'; this.view.close(); this.move = null; this.g.up(); this.hover(false); snd('back'); }

  private frame(dt: number) {
    if (G.input?.hit?.('health')) this.toggle();
    if (!this.open) return; const u = G.local; if (!u || u.body.dead || fpOwner() || document.body.classList.contains('noclip-cine')) { this.close(); return; }
    const g = this.g, d = this.desk, p = this.page; g.begin(dt);
    // ---- the window
    d.slab(0, 0, PW, PHT); p.box(3, 3, PW - 6, 19, W.pick); p.text('Health', 9, 2, W.pickInk); const x = g.zone('x', PW - 21, 5, 15, 15, () => this.close()); d.slab(PW - 21, 5, 15, 15, x.hit > 0.05); for (let i = 0; i < 7; i++) { p.box(PW - 17 + i, 9 + i, 2, 1, W.ink); p.box(PW - 11 - i, 9 + i, 2, 1, W.ink); }
    this.view.draw(g, d, dt, u, 6, 26, PW - 12, PHT - 30);
  }
}
let panel: HealthPanel | null = null;
export const healthPanel = (): HealthPanel => (panel ??= new HealthPanel());
