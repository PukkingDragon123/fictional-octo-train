// MENU ICONS (round 22): the menus' buttons are floating icons with their short name under them (../floatIcon.ts):
// a pixel-pipeline model over a soft shadow that bobs and rocks, lifts and glows when hot, dips when pressed. The
// round 21 boxed machine keys are gone (the user rejected them); this keeps their call signature for the menus.
import type { IconKind } from '../machine/decor';
import type { Sfx } from './sfx';
import { floatIcon, type FloatIcon } from '../floatIcon';
import './iconKey.css';

export interface IconKeyOpts {
  /** the old key box (only its height still sizes the model) */
  w?: number; h?: number;
  /** the model's size on screen (px) */
  model?: number;
  /** (unused: no tones, lamps or seeds on a floating icon) */
  tone?: string; lamp?: string | false; seed?: number;
  sound?: Sfx | '';
  /** its key, told to a screen reader */
  hint?: string;
  /** (unused: the name always floats under the icon) */
  nameAt?: 'top' | 'bottom' | 'right' | 'left';
  cls?: string;
  aria?: string;
  still?: boolean;
}
export type IconKey = FloatIcon;

/** a floating icon with its name under it */
export function iconKey(kind: IconKind, name: string, fn: () => void, o: IconKeyOpts = {}): IconKey {
  const S = o.model ?? Math.round((o.h ?? 56) * 0.86);
  return floatIcon(kind, name, fn, { size: S, hint: o.hint, sound: o.sound ?? 'key', cls: o.cls, aria: o.aria });
}
