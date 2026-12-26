// FLOATING ICONS (round 22): the menus' buttons are free-floating objects with their short name floating under them.
// No key, tile, plate or frame. Each icon is a small object modelled in Blender and rendered at its true size (round 44,
// tools/blender/ui/iconset.py, src/ui/kit/icons.ts). It hangs over a soft shadow, bobs slowly and rocks on its
// own turntable; under the pointer (or the keyboard) it lifts, grows a little, brightens and glows, turns right round
// and ticks (a recorded relay click); pressed, it dips. The name is the kit's raised type (kit/type.ts).
//
//   pixSprite(kind, size)            -> { cv, hot(on) }        the animated sprite alone (chips, tabs, terminals)
//   floatIcon(kind, name, fn, o)     -> button.fi              icon + floating name
import type { IconKind } from './machine/decor';
import { floatType } from './kit/type';
import { hasIcon, spinIcon, type SpinIcon } from './kit/icons';
import { sfx, type Sfx } from './menus/sfx';
import './floatIcon.css';

export type PixSprite = SpinIcon;
/** the floating sprite of an object, about `size` px across on screen (src/ui/kit/icons.ts) */
export function pixSprite(kind: IconKind, size = 48): PixSprite | null { return hasIcon(kind) ? spinIcon(kind, size, 'fi-cv') : null; }

export interface FloatIconOpts {
  /** the model's size on screen (px) */
  size?: number;
  /** its key, told to a screen reader */
  hint?: string;
  sound?: Sfx | '';
  cls?: string;
  aria?: string;
}
export interface FloatIcon extends HTMLButtonElement { setOn(on: boolean): void; hot(on: boolean): void; lock(v: boolean): void; ping(): void; readonly kind: IconKind }

/** a floating icon button: the model over its shadow, its short name floating under it */
export function floatIcon(kind: IconKind, name: string, fn: () => void, o: FloatIconOpts = {}): FloatIcon {
  const b = document.createElement('button') as FloatIcon;
  b.type = 'button';
  b.className = 'fi' + (o.cls ? ' ' + o.cls : '');
  b.setAttribute('aria-label', (o.aria ?? name) + (o.hint ? ` (${o.hint})` : ''));
  b.style.setProperty('--fi-ph', (Math.random() * -4).toFixed(2) + 's');
  (b as { kind: IconKind }).kind = kind;
  const ic = document.createElement('span'); ic.className = 'fi-ic';
  const bob = document.createElement('span'); bob.className = 'fi-bob';
  const shadow = document.createElement('span'); shadow.className = 'fi-sh';
  const spr = pixSprite(kind, o.size ?? 44);
  if (spr) bob.append(spr.cv);
  else { const f = document.createElement('b'); f.className = 'fi-fb'; f.textContent = name.slice(0, 1).toUpperCase(); f.style.width = f.style.height = (o.size ?? 44) + 'px'; bob.append(f); }
  ic.append(shadow, bob);
  // the name in raised pixel type, warm while it is hot or latched
  const t = floatType(name, 'bone', o.size && o.size > 60 ? 2 : 1); t.cv.classList.add('fi-t');
  b.append(ic, t.cv);
  let on = false, locked = false;
  const ink = () => t.set(name, locked ? 'dim' : on || b.classList.contains('hot') ? 'gold' : 'bone');
  const hot = (v: boolean) => { b.classList.toggle('hot', v); spr?.hot(v); ink(); };
  b.addEventListener('pointerenter', (e) => { if (document.activeElement !== b && !(document.activeElement as HTMLElement | null)?.matches?.('input, textarea')) b.focus({ preventScroll: true }); hot(true); if ((e as PointerEvent).pointerType === 'mouse') sfx('tick', 0.35); });
  b.addEventListener('pointerleave', () => { b.classList.remove('down'); if (!b.matches(':focus-visible')) hot(false); });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible') || b.matches(':hover')) hot(true); });
  b.addEventListener('blur', () => hot(false));
  b.addEventListener('pointerdown', (e) => { if ((e as PointerEvent).button > 0) return; b.classList.add('down'); });
  b.addEventListener('pointerup', () => b.classList.remove('down'));
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); } });
  b.addEventListener('click', () => {
    if (locked || b.disabled) { sfx('error', 0.35); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
    if (o.sound !== '') sfx(o.sound ?? 'click', 0.55);
    fn();
  });
  b.setOn = (v: boolean) => { on = v; b.classList.toggle('on', on); ink(); };
  b.hot = hot;
  b.lock = (v: boolean) => { locked = v; b.classList.toggle('lock', v); ink(); };
  b.ping = () => { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); };
  return b;
}
