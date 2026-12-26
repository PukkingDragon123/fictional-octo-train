// THE BENCH (round 44): settings and controls, opened from the pause, the wrist and the main menu. ./machine.ts is the
// thing itself, ./controls.ts every setting on it; this is its window: the stage, the pointer, the keys, the way back.
//   openBench('settings' | 'controls', { onClose })
import { MenuStage } from '../monitor/stage';
import { FocusNav, navHoldKeys } from '../nav';
import { sfx } from '../sfx';
import { floatType } from '../../kit/type';
import { spinIcon, type SpinIcon } from '../../kit/icons';
import { snd } from '../../kit/feel';
import { BenchMachine } from './machine';
import { loadDisplay } from './controls';
import { resetKeys } from './binds';
import { bus } from '../../../core/events';
import './bench.css';

let open: { close(): void } | null = null;
bus.on('credits', () => open?.close());
export function openBench(page: 'settings' | 'controls' = 'settings', o: { onClose?: () => void } = {}) {
  if (open) return; const el = document.createElement('div'); el.className = 'bench uiscene'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', page === 'controls' ? 'Controls' : 'Settings'); const host = document.createElement('div'); host.className = 'bench-st'; const grab = document.createElement('button'); grab.type = 'button'; grab.className = 'bench-grab'; const head = document.createElement('div'); head.className = 'bench-word'; const tools = document.createElement('div'); tools.className = 'bench-tools'; el.append(host, grab, head, tools); document.body.append(el);
  let stage: MenuStage | null = null, room: BenchMachine | null = null, nav: FocusNav | null = null, gone = false; const last = Number(sessionStorage.getItem('noclip.optTab') || 0), ids = ['sound', 'display', 'picture', 'interface', 'game'] as const;
  const close = () => { if (gone) return; gone = true; open = null; navHoldKeys(null); nav?.destroy(); snd('back'); snd('click'); el.classList.remove('on'); setTimeout(() => { room?.dispose(); stage?.dispose(); el.remove(); }, 200); o.onClose?.(); }; open = { close };
  const tool = (icon: string, name: string, run: () => void): { b: HTMLButtonElement; ic: SpinIcon } => { const b = document.createElement('button'), ic = spinIcon(icon, 32), t = floatType(name, 'bone', 1); b.type = 'button'; b.className = 'bench-t'; b.tabIndex = -1; b.setAttribute('aria-label', name); b.append(ic.cv, t.cv); b.addEventListener('pointerenter', () => { ic.hot(true); t.set(name, 'gold'); snd('hover'); }); b.addEventListener('pointerleave', () => { ic.hot(false); t.set(name, 'bone'); }); b.addEventListener('click', () => { snd('press'); run(); }); tools.append(b); return { b, ic }; };
  void loadDisplay().then(() => {
    if (gone) return; stage = new MenuStage(host); room = new BenchMachine(stage, page === 'controls' ? 'controls' : ids[Math.min(4, last)] ?? 'sound'); stage.add(room); const st = stage, rm = room;
    void rm.ready.then(() => { if (gone) return; st.show('bench'); void el.offsetWidth; el.classList.add('on'); sfx('clamp', 0.5); snd('switch'); }).catch((e) => { console.warn('bench', e); close(); });
    tool('back', 'Back', close); const re = tool('gear', 'Reset keys', () => { resetKeys(); rm.resetDone(); }); const word = floatType('', 'bone', 3); let shown = ''; head.append(word.cv); const seen = () => { re.b.hidden = rm.page.id !== 'controls'; el.dataset.p = rm.page.id; }; seen(); rm.onPage = (p) => { seen(); const i = ids.indexOf(p.id as (typeof ids)[number]); if (i >= 0) try { sessionStorage.setItem('noclip.optTab', String(i)); } catch { /* blocked */ } };
    st.onTick = () => { const w = rm.word, s = w ? (w.held ? '1' : '0') + w.s : ''; if (s === shown) return; shown = s; head.classList.toggle('on', !!w); if (w) word.set(w.s, w.held ? 'gold' : 'bone'); };
    // a key that is held waits for the one it should go to: the next real key is that one
    rm.onHold = (on) => navHoldKeys(on ? (e) => { if (e.type === 'keydown' && !e.repeat) rm.land(e.code); } : null);
    const cv = st.canvas; cv.style.touchAction = 'none'; cv.addEventListener('pointermove', (e) => { cv.style.cursor = rm.move(e.clientX, e.clientY) ? 'pointer' : ''; }); cv.addEventListener('pointerdown', (e) => { if (e.button) return; cv.setPointerCapture(e.pointerId); rm.move(e.clientX, e.clientY); rm.down(e.clientX, e.clientY); }); const up = () => rm.release(); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); el.addEventListener('wheel', (e) => { e.preventDefault(); rm.wheel(e.deltaY < 0 ? 1 : -1); }, { passive: false }); el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!rm.drop()) close(); });
    nav = new FocusNav(el, { onBack: () => { if (!rm.drop()) close(); }, onTab: (d) => rm.go(rm.cur + d), autofocus: grab, onArrow: (dx, dy) => { if (dy) rm.step(dy); else rm.nudge(dx); return true; } }); grab.addEventListener('click', () => rm.use()); el.addEventListener('keydown', (e) => { if (rm.page.id === 'controls' && !e.repeat) rm.echo(e.code); });
  });
}
