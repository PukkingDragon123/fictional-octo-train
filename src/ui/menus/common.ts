// Shared bits of the menus: element helpers, the segmented switch, tooltips and the picture settings (the controls that
// set them stand on the bench, ./bench).
import { G } from '../../game/G';
import { sfx, Sfx } from './sfx';

export { sfx } from './sfx';
import { mxSkinKey } from '../machine/kit';
import { mxOk } from '../machine/core';
export { FocusNav } from './nav';

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
export function esc(s: string) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]); }

/** hovering with a mouse moves the keyboard focus too, so there is only ever one highlight bar */
export function hoverFocus(el: HTMLElement, sound: Sfx | '' = 'hover') {
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    if ((el as any).disabled) return;
    const a = document.activeElement as HTMLElement | null;
    if (a && (a.tagName === 'INPUT' && (a as HTMLInputElement).type === 'text' || a.tagName === 'TEXTAREA')) return;
    if (a !== el) { el.focus({ preventScroll: true }); if (sound) sfx(sound); }
  });
}




/** segmented switch: one of a few values (radio group) */
export function seg<T extends string | number | boolean>(label: string, vals: [T, string][], cur: T, onPick: (v: T) => void, opts: { tip?: (v: T) => string; cls?: string } = {}) {
  const row = h('div', 't-seg-row' + (opts.cls ? ' ' + opts.cls : ''));
  if (label) row.append(h('span', 't-seg-l', esc(label)));
  const box = h('div', 't-seg');
  box.setAttribute('role', 'radiogroup');
  const btns: HTMLButtonElement[] = [];
  for (const [v, l] of vals) {
    const b = h('button', 't-seg-b' + (v === cur ? ' on' : ''), esc(l));
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(v === cur));
    if (opts.tip) b.dataset.tip = opts.tip(v);
    hoverFocus(b);
    b.addEventListener('click', () => {
      for (const o of btns) { o.classList.toggle('on', o === b); o.setAttribute('aria-checked', String(o === b)); (o as any)._mxs?.setOn(o === b); }
      sfx('toggle');
      onPick(v);
    });
    btns.push(b);
    box.append(b);
  }
  // round 16: the choices are a row of latching push keys (the chosen one stays in)
  if (mxOk()) {
    box.classList.add('mx');
    for (const b of btns) { const sk = mxSkinKey(b, { lamp: false, tone: 'olive', screws: false, sound: '' }); (b as any)._mxs = sk; sk?.setOn(b.classList.contains('on')); }
  }
  row.append(box);
  return row;
}








// ---------------------------------------------------------------- tooltips for anything with data-tip
let tipEl: HTMLDivElement | null = null;
let tipFor: HTMLElement | null = null;
function showTipFor(t: HTMLElement) {
  const text = t.dataset.tip;
  if (!text) return;
  if (!tipEl) { tipEl = h('div', 't-tip'); document.body.append(tipEl); }
  tipFor = t;
  tipEl.innerHTML = esc(text).replace(/\n/g, '<br>');
  tipEl.style.display = 'block';
  const r = t.getBoundingClientRect(), tr = tipEl.getBoundingClientRect();
  let x = r.left + r.width / 2 - tr.width / 2, y = r.top - tr.height - 8;
  if (y < 6) y = r.bottom + 8;
  x = Math.max(6, Math.min(innerWidth - tr.width - 6, x));
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
function hideTip(t?: HTMLElement) { if (tipEl && (!t || t === tipFor)) { tipEl.style.display = 'none'; tipFor = null; } }
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const t = (e.target as HTMLElement)?.closest?.('[data-tip]') as HTMLElement | null;
  if (t) showTipFor(t); else hideTip();
});
// focus tooltips only follow keyboard / gamepad travel, never a click or an autofocus
let lastKeyAt = 0;
window.addEventListener('keydown', () => { lastKeyAt = performance.now(); }, true);
document.addEventListener('focusin', (e) => { const t = (e.target as HTMLElement)?.closest?.('[data-tip]') as HTMLElement | null; if (t && performance.now() - lastKeyAt < 400) showTipFor(t); else hideTip(); });
document.addEventListener('focusout', () => hideTip());
document.addEventListener('pointerdown', () => hideTip(), true);

// ---------------------------------------------------------------- persistent graphics settings
export interface GfxSettings {
  pixelHeight: number; shake: boolean; grain: number;
  /** pixel-art filter strength 0..1 (src/gfx/renderer.ts pixelFilter): low = near-native resolution and smooth light, 1 = chunky pixel art at pixelHeight */
  pixelFilter: number;
  /** render quality: 'auto' picks by device (phones low, tablets medium, desktops high) and steps down when frames run slow */
  quality: 'auto' | 'low' | 'medium' | 'high';
  /** camera shake intensity 0..1.5 (shake: false turns it off entirely) */
  shakeAmt: number;
  /** the view drifts toward the cursor / aim and looks ahead of your movement */
  peek: boolean;
  /** motion comfort: almost no shake, no breathing sway, gentler punches, push-ins and peek (on by default with prefers-reduced-motion) */
  comfort: boolean;
  /** after a free orbit (middle mouse / Alt+drag) keep the angle instead of easing back to the nearest quarter turn */
  keepOrbit: boolean;
  /** motion blur on camera moves, rolls, sprints, fast inhabitants and hits (src/gfx/motionFx.ts) */
  motionBlur: 'off' | 'low' | 'normal' | 'heavy';
  /** round 31: the camera's own direction (src/game/camDirector.ts): framing that leads, tightens and reveals, the
   *  first-sighting and zone-entry shots, the knockdown camera. Off keeps the plain follow camera. */
  camWork: 'off' | 'subtle' | 'cinematic';
  /** round 42: how strongly the camera feels the body, 0..1.5 (src/game/camFeel.ts): the view opening at a run, dipping on
   *  a landing, closing in fear, and the head in first person. 0 = none of it */
  camMotion: number;
  /** Settings > Display: backing-store scale 0.5..1 and the frame cap (0 = off) */
  renderScale?: number; fpsCap?: number;
}
export function gfxSettings(): GfxSettings {
  let rm = false;
  try { rm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* ignore */ }
  const d: GfxSettings = { pixelHeight: 450, pixelFilter: 0.2, shake: true, grain: 1, quality: 'auto', shakeAmt: 1, peek: true, comfort: rm, keepOrbit: false, motionBlur: 'normal', camWork: 'subtle', camMotion: 1 };
  try { return { ...d, ...JSON.parse(localStorage.getItem('noclip.gfx') || '{}') }; } catch { return d; }
}
export function saveGfx(s: GfxSettings) { try { localStorage.setItem('noclip.gfx', JSON.stringify(s)); } catch { /* ignore */ } applyGfx(s); }
export function applyGfx(s = gfxSettings()) {
  const pr = G?.pr as any;
  if (!pr) return;
  pr.targetLowH = s.pixelHeight;
  pr.resize?.();
  pr.applySettings?.(s);
  (G as any)?.camera?.applySettings?.(s);
}
