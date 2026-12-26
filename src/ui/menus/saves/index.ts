// THE TAPES (round 44): the saved runs, opened from the main menu's Load. ./shelf.ts is the thing itself; this is its
// window: the stage, the pointer and keys, and the three words under it (src/ui/kit/choices.ts).
//   openTapes(saves, { onPlay, onErase, onClose })
import { MenuStage } from '../monitor/stage';
import { Choices, type Choice } from '../../kit/choices';
import { snd } from '../../kit/feel';
import { sfx } from '../sfx';
import type { SaveMeta } from '../../../game/save';
import { TapeShelf } from './shelf';
import './saves.css';

export function openTapes(saves: SaveMeta[], o: { onPlay(s: SaveMeta): void; onErase(s: SaveMeta): Promise<void>; onClose(): void }) {
  const el = document.createElement('div'); el.className = 'tapes uiscene'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Tapes'); const host = document.createElement('div'); host.className = 'bench-st'; el.append(host); document.body.append(el); const st = new MenuStage(host), sh = new TapeShelf(st, saves); st.add(sh); let menu: Choices | null = null, gone = false, busy = false;
  const close = () => { if (gone || busy) return; gone = true; menu?.dispose(); snd('back'); el.classList.remove('on'); setTimeout(() => { sh.dispose(); st.dispose(); el.remove(); }, 200); o.onClose(); };
  const main = (): Choice[] => [{ id: 'play', name: sh.tapeNow?.s.vacant ? 'Go in' : 'Play', icon: 'play', run: () => void play() }, { id: 'erase', name: 'Erase', icon: 'skull', run: () => menu?.set([{ id: 'yes', name: 'Erase for good', icon: 'skull', tone: 'red', run: () => void wipe() }, { id: 'keep', name: 'Keep', icon: 'back', run: () => menu?.set(main(), 'erase'), sound: 'back' }], 'keep') }, { id: 'back', name: 'Back', icon: 'back', run: close, sound: 'back' }];
  const play = async () => { const s = sh.tapeNow?.s; if (!s || busy) return; busy = true; menu?.dispose(); await sh.insert(); sfx('confirm'); setTimeout(() => o.onPlay(s), 420); };
  const wipe = async () => { const s = sh.tapeNow?.s; if (!s || busy) return; busy = true; sh.erase(); await o.onErase(s); setTimeout(() => { busy = false; if (sh.tapes.length) menu?.set(main(), 'play'); else close(); }, 460); };
  // the arrows left and right go along the shelf, unless the finger is on the words
  const key = (e: KeyboardEvent) => { if (gone || busy) return; const d = e.code === 'KeyA' || e.code === 'KeyQ' ? -1 : e.code === 'KeyD' || e.code === 'KeyE' ? 1 : e.code === 'ArrowUp' ? -1 : e.code === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); e.stopImmediatePropagation(); sh.step(d); }; window.addEventListener('keydown', key, true); const mo = new MutationObserver(() => { if (!el.isConnected) { window.removeEventListener('keydown', key, true); mo.disconnect(); } }); mo.observe(document.body, { childList: true });
  let dx = 0, down = false; const cv = st.canvas; cv.style.touchAction = 'none'; cv.addEventListener('pointermove', (e) => { cv.style.cursor = sh.move(e.clientX, e.clientY) ? 'pointer' : ''; if (down && Math.abs(e.clientX - dx) > 90) { sh.step(e.clientX < dx ? 1 : -1); dx = e.clientX; } }); cv.addEventListener('pointerdown', (e) => { down = true; dx = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointerup', (e) => { down = false; if (Math.abs(e.clientX - dx) < 8 && !busy && sh.press(e.clientX, e.clientY)) void play(); }); let wh = 0; el.addEventListener('wheel', (e) => { e.preventDefault(); const n = performance.now(); if (n - wh < 90) return; wh = n; sh.step(e.deltaY > 0 ? 1 : -1); }, { passive: false }); el.addEventListener('contextmenu', (e) => { e.preventDefault(); close(); });
  void sh.ready.then(() => { if (gone) return; st.show('tapes'); menu = new Choices(main(), { row: true, scale: 2, icon: 48, onBack: close }); el.append(menu.el); void el.offsetWidth; el.classList.add('on'); snd('paper'); }).catch((e) => { console.warn('tapes', e); close(); });
}
