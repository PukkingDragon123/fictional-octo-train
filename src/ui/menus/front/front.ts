// THE FRONT (round 26, back in round 29): the main menu's choices, floating over the menu reel (src/game/opening/
// reel.ts): plain words in Alagard, slightly raised, no icons, no frames, no logo or title anywhere. Hover or arrow onto
// one and it leans out of the line and warms, with a relay tick. A grain layer sits over the whole screen. QUIT on the
// web fades the screen to black; any key or click brings it back.
//   const f = new FrontEnd(root)
//   f.setItems([{ key, label, act }])   f.show(quick)   f.leave() -> Promise   f.hide()   f.powerDown(onWake)
import { sfx, sample } from '../sfx';
import { calm } from '../settings';
import './front.css';

export interface FrontItem { key: string; label: string; act: () => void }

export class FrontEnd {
  readonly el = document.createElement('div');
  readonly menu = document.createElement('nav');
  private film = document.createElement('canvas');
  private off = document.createElement('div');
  private raf = 0;
  private shown = false;
  private ptx = 0; private pty = 0; private px = 0; private py = 0;
  constructor(parent: HTMLElement) {
    this.el.className = 'fr';
    this.menu.className = 'fr-menu';
    this.film.className = 'fr-film';
    this.film.width = 480; this.film.height = 270;
    this.off.className = 'fr-off';
    this.el.append(this.menu, this.film, this.off);
    parent.append(this.el);
    this.grain();
    // parallax: each word sits at its own depth over the reel and drifts against it with the pointer
    window.addEventListener('pointermove', (e) => { this.ptx = (e.clientX / innerWidth) * 2 - 1; this.pty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  }

  setItems(items: FrontItem[]) {
    this.menu.innerHTML = '';
    items.forEach((it, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fr-item';
      b.dataset.k = it.key;
      b.style.setProperty('--n', String(i));
      b.innerHTML = `<span class="fr-p"><span class="fr-t" data-t="${it.label}">${it.label}</span></span>`;
      b.addEventListener('pointerenter', () => { if (document.activeElement !== b) b.focus({ preventScroll: true }); });
      b.addEventListener('focus', () => { if (this.shown) sfx('tick', 0.5); });
      b.addEventListener('click', () => {
        if (this.el.classList.contains('picked') || !this.shown) return;
        sfx('confirm', 0.8);
        b.classList.add('hit');
        it.act();
      });
      this.menu.append(b);
    });
  }
  focusFirst() { requestAnimationFrame(() => (this.menu.querySelector('.fr-item') as HTMLElement | null)?.focus({ preventScroll: true })); }
  get visible() { return this.shown; }
  /** the choices drift in (quick: all at once) */
  show(quick = false) {
    this.el.classList.remove('gone', 'picked', 'dark');
    this.el.classList.add('on');
    if (quick || calm()) this.el.classList.add('quick'); else this.el.classList.remove('quick');
    requestAnimationFrame(() => this.el.classList.add('menu'));
    this.shown = true;
    this.menu.querySelectorAll('.hit').forEach((b) => b.classList.remove('hit'));
    this.focusFirst();
  }
  /** a choice was made: the words go; resolves when they are out */
  leave(): Promise<void> {
    this.el.classList.add('picked');
    this.shown = false;
    return new Promise((r) => setTimeout(() => { this.el.classList.add('gone'); this.el.classList.remove('on', 'menu'); r(); }, calm() ? 200 : 700));
  }
  hide() { this.shown = false; this.el.classList.remove('on', 'menu'); this.el.classList.add('gone'); }
  /** QUIT on the web: the screen goes to black; any key or click brings it back */
  powerDown(onWake: () => void) {
    this.el.classList.add('dark');
    sample('tape_stop', 0.5);
    const wake = (e: Event) => {
      e.preventDefault(); e.stopPropagation();
      window.removeEventListener('keydown', wake, true); window.removeEventListener('pointerdown', wake, true);
      this.el.classList.remove('dark');
      sfx('hum', 0.4);
      onWake();
      setTimeout(() => this.focusFirst(), 600);
    };
    setTimeout(() => { window.addEventListener('keydown', wake, true); window.addEventListener('pointerdown', wake, true); }, 1200);
  }
  /** film grain: a tiny noise frame redrawn at 24 fps, blown up and laid over the picture */
  private grain() {
    const c = this.film.getContext('2d')!;
    const id = c.createImageData(this.film.width, this.film.height);
    let last = 0;
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      if (!this.el.isConnected || !this.el.classList.contains('on')) return;
      const t = now / 1000;
      this.px += (this.ptx + Math.sin(t * 0.21) * 0.15 - this.px) * 0.06; this.py += (this.pty + Math.sin(t * 0.17) * 0.1 - this.py) * 0.06;
      this.el.style.setProperty('--px', this.px.toFixed(4)); this.el.style.setProperty('--py', this.py.toFixed(4));
      if (now - last < 42) return;
      last = now;
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      c.putImageData(id, 0, 0);
    };
    this.raf = requestAnimationFrame(tick);
  }
  dispose() { cancelAnimationFrame(this.raf); this.el.remove(); }
}
