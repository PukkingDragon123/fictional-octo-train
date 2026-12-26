// TIME HELD (round 44; rounds 15 and 21 before it): Esc, and the unit's thumb goes down on its stopwatch (./held.ts). The
// world stands still behind it with the colour gone out of it, and the choices hang beside the watch as floating type
// (src/ui/kit/choices.ts): resume, save, settings, controls, leave. In co-op the world will not stop: the watch runs, the
// colour stays, and the crew and the room's code stand under the choices.
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { saveGame } from '../../game/save';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../entities/portrait';
import { isDesktop, desktopQuit } from '../../platform/desktop';
import { Choices, type Choice } from '../kit/choices';
import { floatType } from '../kit/type';
import { icon } from '../kit/icons';
import { motion, snd } from '../kit/feel';
import { sfx } from './sfx';
import { Stopwatch } from './held';
import './pause.css';

export class PauseMenu {
  el: HTMLDivElement | null = null;
  private menu: Choices | null = null; private watch: Stopwatch | null = null;
  constructor() { const flip = () => (this.el ? this.close() : this.open()); bus.on('pauseMenu', flip); bus.on('pauseMenuClassic', flip); }
  open(page?: 'options' | 'controls' | string) {
    this.close(true); const solo = G.role === 'solo'; if (solo) G.paused = true; const el = document.createElement('div'); el.className = 'hold uiscene' + (solo ? '' : ' live'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', solo ? 'Time held' : 'Time does not stop'); this.el = el;
    this.watch = new Stopwatch({ drain: solo }); G.input.pointerOverUI = true; G.hudBody?.setHidden?.('pause', true); this.menu = new Choices(this.main(), { onBack: () => { if (this.deep) this.root('leave'); else this.close(); }, scale: 3, icon: 48, side: 'r' }); el.append(this.menu.el); if (G.net) el.append(this.crew()); document.body.append(el); document.body.classList.add('held-still'); void el.offsetWidth; el.classList.add('on'); sfx(solo ? 'freeze' : 'open', 0.8);
    el.addEventListener('pointerdown', (e) => { if (e.target === el) this.close(); }); if (page === 'options') this.bench('settings'); else if (page === 'controls') this.bench('controls');
  }
  private main(): Choice[] {
    return [{ id: 'resume', name: 'Resume', icon: 'play', run: () => this.close() }, ...(G.role !== 'client' ? [{ id: 'save', name: 'Save', icon: 'tape', run: () => void this.save(), sound: 'click' }] : []), { id: 'settings', name: 'Settings', icon: 'switches', run: () => this.bench('settings') }, { id: 'controls', name: 'Controls', icon: 'keycap', run: () => this.bench('controls') }, { id: 'leave', name: 'Leave', icon: 'door', run: () => { this.deep = true; this.menu?.set(this.ways(), 'lab'); } }];
  }
  private ways(): Choice[] { return [{ id: 'lab', name: 'To the lab', icon: 'flask', run: () => void this.leave(false) }, ...(isDesktop() ? [{ id: 'quit', name: 'Close the game', icon: 'plug', run: () => void this.leave(true), tone: 'red' as const }] : []), { id: 'stay', name: 'Stay', icon: 'back', run: () => this.root('leave'), sound: 'back' }]; }
  /** the first choices again (Esc steps back here from the ways out) */
  private deep = false; private root(focus: string) { this.deep = false; this.menu?.set(this.main(), focus); }
  private async save() { const ok = await saveGame(), it = this.menu?.el.querySelector('[data-id="save"]'); snd(ok ? 'ok' : 'no'); if (!it || !this.el) return; const t = floatType(ok ? 'Saved' : 'Not saved', ok ? 'green' : 'red', 2); t.cv.classList.add('hold-ok'); it.append(t.cv); setTimeout(() => t.cv.remove(), 1600); }
  private async leave(out: boolean) {
    if (G.role !== 'client') await saveGame(); this.close(); if (out) { desktopQuit(); return; }
    // round 24: the link drops on screen first (src/game/cine/actcine.ts)
    try { await (await import('../../game/cine/actcine')).playUnlink(); } catch { /* straight out */ } location.reload();
  }
  private bench(p: 'settings' | 'controls') { if (!this.el) return; this.el.classList.add('under'); void import('./bench').then(({ openBench }) => openBench(p, { onClose: () => { if (!this.el) return; this.el.classList.remove('under'); this.menu?.focus(p); } })); }
  /** who else is in here, and the code that lets a friend in */
  private crew(): HTMLElement {
    const d = document.createElement('div'); d.className = 'hold-crew'; const n = G.net!; const code = document.createElement('div'); code.className = 'hold-code'; code.append(icon('walkie', 48), floatType(n.room, 'gold', 3).cv); code.title = `${Math.round(n.ping)} ms`; d.append(code);
    for (const p of G.players.values()) { const c = document.createElement('div'); c.className = 'hold-mate'; const o: PortraitOpts = { app: p.app, key: 'crew' + p.name, frame: 'bust', light: 'flash', bg: null, ink: true, yaw: 0.25, w: 64, h: 72 }, slot = document.createElement('span'), put = () => slot.append(portraitCanvas(o)); if (portraitReady(o)) put(); else portraitLater(o, put); const down = p.body.downed || (p as unknown as { remote?: { state?: { down?: boolean } } }).remote?.state?.down; c.append(slot, floatType(p.name.split(' ')[0], down ? 'red' : 'bone', 1).cv); d.append(c); }
    return d;
  }
  close(quiet = false) {
    const el = this.el; if (!el) return; this.el = null; this.menu?.dispose(); this.menu = null; this.deep = false; const w = this.watch; this.watch = null; w?.release(); el.classList.remove('on'); document.body.classList.remove('held-still'); G.paused = false; G.input.pointerOverUI = false; G.hudBody?.setHidden?.('pause', false); if (!quiet) { sfx('back', 0.7); snd('click', 0.6); }
    const off = () => { w?.dispose(); el.remove(); }; if (quiet) off(); else setTimeout(off, motion() > 0.2 ? 300 : 80);
  }
}
