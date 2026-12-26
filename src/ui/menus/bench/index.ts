// SETTINGS AND CONTROLS (round 45): one full-screen page, the control cabinet (./cabinet.ts), opened from the pause, the
// wrist and the main menu. It covers the whole window and asks nothing of what is behind it.
//   openBench('settings' | 'controls', { onClose })   or, as every page of the system does it, open(onClose)
import { FocusNav, navHoldKeys } from '../nav';
import { sfx } from '../sfx';
import { snd } from '../../kit/feel';
import { PanelView } from '../../kit/panelView';
import { Cabinet } from './cabinet';
import { loadDisplay, makersOwn } from './controls';
import { resetKeys } from './binds';
import { bus } from '../../../core/events';
import './bench.css';

let up: { close(): void } | null = null;
bus.on('credits', () => up?.close());
export const open = (onClose?: () => void) => openBench('settings', { onClose });
export function openBench(page: 'settings' | 'controls' = 'settings', o: { onClose?: () => void } = {}) {
  if (up) return; const el = document.createElement('div'); el.className = 'bench uiscene'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', page === 'controls' ? 'Controls' : 'Settings'); const grab = document.createElement('button'); grab.type = 'button'; grab.className = 'bench-grab'; el.append(grab); document.body.append(el);
  let view: PanelView | null = null, nav: FocusNav | null = null, raf = 0, gone = false; const ids = ['sound', 'display', 'picture', 'interface', 'scenes', 'game'], last = sessionStorage.getItem('noclip.optPage') ?? 'sound';
  const close = () => { if (gone) return; gone = true; up = null; navHoldKeys(null); nav?.destroy(); snd('back'); snd('click'); el.classList.remove('on'); setTimeout(() => { cancelAnimationFrame(raf); view?.dispose(); el.remove(); }, 180); o.onClose?.(); }; up = { close };
  void loadDisplay().then(async () => {
    if (gone) return; const v = (view = new PanelView(el)), cab = new Cabinet(v, page === 'controls' ? 'controls' : ids.includes(last) ? (last as 'sound') : 'sound'); try { await cab.ready; } catch (e) { console.warn('settings', e); close(); return; } if (gone) return;
    let was = performance.now(); const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.05, Math.max(0, (now - was) / 1000)); was = now; cab.update(dt); }; tick(was); void el.offsetWidth; el.classList.add('on'); sfx('clamp', 0.5); snd('switch');
    const seen = () => { el.dataset.p = cab.page.id; }; seen(); cab.onPage = (p) => { seen(); try { if (ids.includes(p.id)) sessionStorage.setItem('noclip.optPage', p.id); } catch { /* blocked */ } }; cab.onBack = close; cab.onReset = () => { if (cab.page.id === 'controls') resetKeys(); else makersOwn(cab.page); cab.resetDone(); };
    // a key that is held waits for the one it should go to: the next real key is that one
    cab.onHold = (on) => navHoldKeys(on ? (e) => { if (e.type === 'keydown' && !e.repeat) cab.land(e.code); } : null);
    const cv = v.cv; cv.addEventListener('pointermove', (e) => { cv.style.cursor = cab.move(e.clientX, e.clientY) ? 'pointer' : ''; }); cv.addEventListener('pointerdown', (e) => { if (e.button) return; cv.setPointerCapture(e.pointerId); cab.move(e.clientX, e.clientY); cab.down(e.clientX, e.clientY); }); const lift = () => cab.release(); cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
    el.addEventListener('wheel', (e) => { e.preventDefault(); cab.wheel(e.deltaY < 0 ? 1 : -1); }, { passive: false }); el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!cab.drop()) close(); });
    // up and down walk the modules, left and right work the one in hand; Enter uses it, Q and E turn the page
    nav = new FocusNav(el, { onBack: () => { if (!cab.drop()) close(); }, onTab: (d) => cab.go(cab.cur + d), autofocus: grab, onArrow: (dx, dy) => { cab.arrow(dx, dy); return true; } }); grab.addEventListener('click', () => cab.use()); el.addEventListener('keydown', (e) => { if (cab.page.id === 'controls' && !e.repeat) cab.echo(e.code); });
  });
}
