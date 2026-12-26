// CHOICES THAT FLOAT (round 44): the one menu every screen uses. Each choice is an object from the icon set and its name in
// floating type, nothing behind them. They swing in one after another, lean toward the pointer and turn while lit, and sink
// when pressed; the arrows, Enter, the pad and a finger all work, Esc steps back. The action runs at once.
//   const m = new Choices([{ id, name, icon, run }], { onBack });  host.append(m.el);  m.set(items) swaps them;  m.dispose()
import { FocusNav } from '../menus/nav';
import { floatType, type FloatType, type Tone } from './type';
import { spinIcon, type SpinIcon } from './icons';
import { Spring, motion, snd } from './feel';
import './choices.css';

export interface Choice { id: string; name: string; icon: string; run: () => void; tone?: Tone; off?: boolean; /** a number that hangs beside it */ num?: string | number; sound?: string }
export interface ChoicesOpts { onBack?: () => void; row?: boolean; /** its size; 0: words alone */ icon?: number; scale?: number; focus?: string; side?: 'l' | 'r' | 'b'; onHot?: (id: string | null) => void }
interface Live { c: Choice; b: HTMLButtonElement; ic: SpinIcon; ty: FloatType; num: FloatType | null; x: Spring; up: Spring; at: number; hot: boolean }
export class Choices {
  readonly el = document.createElement('nav'); private live: Live[] = []; private nav: FocusNav | null = null; private raf = 0; private last = 0; private t = 0; private dead = false;
  constructor(items: Choice[], private o: ChoicesOpts = {}) { this.el.className = 'fch' + (o.row ? ' row' : '') + (o.icon === 0 ? ' words' : ''); this.set(items, o.focus); }
  /** put these up in place of what is there */
  set(items: Choice[], focus?: string) {
    this.nav?.destroy(); this.nav = null; for (const l of this.live) l.b.remove(); this.t = 0; const S = this.o.scale ?? 2, side = this.o.side ?? 'l';
    this.live = items.map((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fch-i' + (c.off ? ' off' : ''); b.dataset.id = c.id; b.setAttribute('aria-label', c.name); const ic = spinIcon(c.icon, this.o.icon || 48), ty = floatType(c.name, c.off ? 'dim' : c.tone ?? 'bone', S), num = c.num !== undefined ? floatType(String(c.num), 'gold', S) : null, sr = document.createElement('span'); sr.className = 'fch-sr'; sr.textContent = c.name;
      if (this.o.icon !== 0) b.append(ic.cv); b.append(ty.cv, sr); if (num) { num.cv.classList.add('fch-n'); b.append(num.cv); } this.el.append(b);
      const l: Live = { c, b, ic, ty, num, x: new Spring(1, 210, 0.68), up: new Spring(0, 520, 0.42), at: i * 0.035, hot: false }; l.x.to = 0; void side;
      const heat = (on: boolean) => { if (l.hot === on) return; l.hot = on; l.up.to = on ? 1 : 0; l.ic.hot(on); if (!c.off) l.ty.set(c.name, on ? (c.tone === 'red' ? 'red' : 'gold') : c.tone ?? 'bone'); if (on) snd('hover'); this.o.onHot?.(on ? c.id : this.live.find((q) => q.hot)?.c.id ?? null); };
      b.addEventListener('pointerenter', () => { heat(true); if (!c.off) b.focus({ preventScroll: true }); }); b.addEventListener('pointerleave', () => { if (document.activeElement !== b || !b.matches(':focus-visible')) heat(false); }); b.addEventListener('focus', () => { for (const q of this.live) if (q !== l && q.hot) { q.hot = false; q.up.to = 0; q.ic.hot(false); if (!q.c.off) q.ty.set(q.c.name, q.c.tone ?? 'bone'); } heat(true); }); b.addEventListener('blur', () => heat(false));
      b.addEventListener('pointerdown', () => l.up.kick(-26)); b.addEventListener('click', () => { l.up.kick(-20); if (c.off) { snd('no'); return; } snd(c.sound ?? 'press'); c.run(); }); return l;
    });
    this.paint(); this.nav = new FocusNav(this.el, { onBack: () => this.o.onBack?.(), autofocus: (this.live.find((l) => l.c.id === focus) ?? this.live[0])?.b }); this.last = performance.now(); if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => { if (this.dead) return; this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.2, (now - this.last) / 1000); this.last = now; this.t += dt; for (const l of this.live) { if (this.t > l.at) l.x.step(dt); l.up.step(dt); } this.paint(); };
  private paint() { const m = motion(), d = this.o.side === 'r' ? 1 : -1, row = this.o.row; for (const [i, l] of this.live.entries()) { const e = l.x.v, u = l.up.v, sway = Math.sin(this.t * 1.3 + i * 1.7) * 1.6 * m; l.b.style.opacity = String(Math.max(0, Math.min(1, 1.15 - e * 1.15))); l.b.style.transform = row ? `translate3d(0, ${(e * 40 * m - u * 7 + sway).toFixed(2)}px, 0) scale(${(1 + u * 0.05).toFixed(4)})` : `translate3d(${(e * 70 * d * m - u * 12 * d).toFixed(2)}px, ${sway.toFixed(2)}px, 0) scale(${(1 + u * 0.05).toFixed(4)})`; } }
  focus(id?: string) { (this.live.find((l) => l.c.id === id) ?? this.live[0])?.b.focus({ preventScroll: true }); }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.nav?.destroy(); this.nav = null; this.el.remove(); }
}
