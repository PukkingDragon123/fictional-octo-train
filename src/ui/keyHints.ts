// FIRST-RUN KEY HINTS (round 18): the core keys, each shown once, at the moment it is needed, small and low over
// the hotbar: pixel key caps (src/ui/menus/guide/tourArt.ts; the cap sinks when the key is pressed) and a word or
// two in floating type. Move at the start; E the first time something can be used; Q when the first new thing
// that can be scanned is near; F the first time it is dark round the unit; B (build) the first time the unit
// picks something up (there is now something to build with); Tab for the wrist terminal a while in; round 19: I the
// first pickup, Space in front of something to vault, Ctrl in front of a table, C after a while. Each goes
// when its key is pressed (or after a few seconds) and never comes back (localStorage). Not on touch (the pad has
// its own), not while a cinematic, the tutorial or a menu has the screen.
import { G } from '../game/G';
import { bus } from '../core/events';
import { TUT } from '../game/tutorial/state';
import { isTouchMode } from './touch/mode';
import { capEl } from './menus/guide/tourArt';
import { mxIconAnim, type IconKind } from './machine/decor';
import { eyeActive } from '../fp/eye';

// round 21: no words: each hint is its key caps and a little 3D model of what the key does (a boot to walk, the lens
// to scan, the lamp...), or for the moves a pixel pictogram (over a bar, under a bar, down), the model swaying
const HINT_IC: Record<string, IconKind> = { use: 'gear', scan: 'lens', lamp: 'lamp', build: 'wrench', craft: 'gear', watch: 'radio', pack: 'crate' };
const PICTO: Record<string, string[]> = {
  vault: ['....kkkk.....', '..kkyyyykk...', '.kyk....kyk..', 'kyk......kyk.', 'kyk.....kyyyk', '.......kkyyyk', 'kkkkkkkkkyk..', 'kbbbbbbbkk...', 'kkkkkkkkk....'],
  crawl: ['kkkkkkkkkkkk.', 'kbbbbbbbbbbk.', 'kkkkkkkkkkkk.', 'k.........k..', '.........kk..', 'kkkkkkkkkyyk.', 'kyyyyyyyyyyyk', 'kkkkkkkkkyyk.', '.........kk..'],
  crouch: ['...kkkkk...', '...kyyyk...', '...kyyyk...', '...kyyyk...', 'kkkkyyykkkk', '.kyyyyyyyk.', '..kyyyyyk..', '...kyyyk...', '....kyk....', '.....k.....', 'kkkkkkkkkkk', 'kbbbbbbbbbk', 'kkkkkkkkkkk'],
};
function picto(id: string): HTMLCanvasElement | null {
  const rows = PICTO[id]; if (!rows) return null;
  const q = 2, cv = document.createElement('canvas'); cv.width = rows[0].length * q; cv.height = rows.length * q;
  const g = cv.getContext('2d')!, pal: Record<string, string> = { k: '#0b0a07', y: '#ffd27a', b: '#8a6a3a' };
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * q, y * q, q, q); } }));
  cv.className = 'kh-p';
  return cv;
}

interface Hint { id: string; keys: string[]; word: string; done: string[]; when: (t: number) => boolean }
const STORE = 'noclip.keyHints';
const seen = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(STORE) || '[]')); } catch { return new Set(); } };
const mark = (id: string) => { try { const s = seen(); s.add(id); localStorage.setItem(STORE, JSON.stringify([...s])); } catch { /* storage blocked */ } };
/** keys a lesson already taught (the first run, src/game/tutorial/firstRun.ts): their hints never show */
export function markHints(ids: string[]) { for (const id of ids) mark(id); }
const tagText = () => [...document.querySelectorAll('#wprompt .wp-tag.vis')].map((e) => e.textContent || '').join(' ');
let pickedUp = false;
const dark = () => { const p = G.local, g = G as unknown as { lightLevelAt?: (x: number, z: number) => number }; try { return !!p && !!g.lightLevelAt && g.lightLevelAt(p.x, p.z) < 0.22; } catch { return false; } };

const HINTS: Hint[] = [
  // (round 30: no WASD caps: everybody walks first; the hints start with the first thing to use)
  { id: 'use', keys: ['E'], word: 'use', done: ['KeyE'], when: () => !!document.querySelector('#wprompt .wp-tag.prim.vis') },
  { id: 'scan', keys: ['Q'], word: 'hold: scan', done: ['KeyQ'], when: () => /Scan/.test(tagText()) },
  { id: 'lamp', keys: ['F'], word: 'lamp', done: ['KeyF'], when: () => dark() },
  { id: 'build', keys: ['B'], word: 'build', done: ['KeyB'], when: () => pickedUp && !(G.build as { active?: boolean } | undefined)?.active },
  { id: 'craft', keys: ['N'], word: 'craft', done: ['KeyN'], when: (t) => pickedUp && t > 60 },
  { id: 'watch', keys: ['Tab'], word: 'wrist terminal', done: ['Tab'], when: (t) => t > 90 },
  // round 19: the new movement and the backpack key, each the first time it would help
  { id: 'pack', keys: ['I'], word: 'backpack', done: ['KeyI'], when: () => pickedUp },
  { id: 'vault', keys: ['Space'], word: 'vault', done: ['Space'], when: () => vaultAhead() },
  { id: 'crawl', keys: ['Ctrl'], word: 'crawl under', done: ['ControlLeft', 'ControlRight'], when: () => tableAhead() },
  { id: 'crouch', keys: ['C'], word: 'crouch · sprinting: slide', done: ['KeyC'], when: (t) => t > 45 },
];
/** something waist-high right in front that Space would clear */
function vaultAhead(): boolean {
  const p = G.local as unknown as { motion?: { vaultPlan?: (z: unknown, p: unknown, dir: number) => unknown }; zoneKey: string; facing: number } | undefined;
  const z = p && (G as unknown as { getZone?: (k: string) => unknown }).getZone?.(p.zoneKey);
  try { return !!(p && z && p.motion?.vaultPlan?.(z, p, p.facing)); } catch { return false; }
}
/** a table or a counter to crawl under, a step ahead */
function tableAhead(): boolean {
  const p = G.local; if (!p) return false;
  const z = G.getZone(p.zoneKey); if (!z) return false;
  const x = Math.floor(p.x + Math.cos(p.facing) * 0.9), y = Math.floor(p.z + Math.sin(p.facing) * 0.9);
  return z.inb(x, y) && z.solid[z.idx(x, y)] === 3;
}

let installed = false;
export function installKeyHints() {
  if (installed) return;
  installed = true;
  const el = document.createElement('div');
  el.className = 'kh';
  el.setAttribute('aria-live', 'polite');
  document.body.append(el);
  const style = document.createElement('style');
  style.textContent = `.kh { position: fixed; left: 50%; bottom: 96px; transform: translate(-50%, 6px); z-index: 25; display: flex; align-items: center; gap: 6px; pointer-events: none;
  font-family: var(--font-new); font-size: 17px; color: #f6ecd0; text-shadow: 2px 2px 0 #0b0a07, -1px -1px 0 #0b0a07, 1px -1px 0 #0b0a07, -1px 1px 0 #0b0a07; opacity: 0; transition: opacity .25s ease, transform .25s ease; }
.kh.on { opacity: 1; transform: translate(-50%, 0); }
.kh .tcap { background-position: 0 0; filter: drop-shadow(0 3px 0 rgba(11, 10, 7, 0.6)); }
.kh .tcap.hot { background-position: 0 calc(var(--ch) * -1); }
.kh .tcap.down { background-position: 0 calc(var(--ch) * -2); }
.kh span { margin-left: 6px; }
.kh .kh-i { display: inline-flex; margin-left: 8px; filter: drop-shadow(0 3px 0 rgba(11, 10, 7, .6)) drop-shadow(0 0 6px rgba(255, 190, 80, .35)); animation: kh-in .5s cubic-bezier(.2, .9, .3, 1.6) both; }
.kh .kh-i canvas { display: block; image-rendering: pixelated; }
@keyframes kh-in { from { transform: translateY(-10px) scale(.5) rotate(-20deg); opacity: 0; } to { transform: none; opacity: 1; } }`;
  document.head.append(style);
  let cur: Hint | null = null, shownT = 0, gap = 0, runT = 0, last = performance.now();
  const hide = (id: string) => { if (cur?.id === id) { el.classList.remove('on'); cur = null; gap = 4; } };
  bus.on('itemPickedUp', (p: { isLocal?: boolean } | null) => { if (!p || p.isLocal !== false) pickedUp = true; });
  window.addEventListener('keydown', (e) => {
    if (!G.local || runT < 1) return;
    for (const h of HINTS) if (h.done.includes(e.code) && !seen().has(h.id)) {
      // the cap on screen sinks under the finger, then the hint goes; a key already known needs no hint later
      if (cur?.id === h.id) { const caps = el.querySelectorAll('.tcap'); caps[Math.max(0, h.keys.indexOf(e.key.toUpperCase()))]?.classList.add('down'); setTimeout(() => hide(h.id), 260); }
      mark(h.id);
    }
  }, true);
  // (nor over a first-person close-up in the unit's eyes: eating, the pack, the bench)
  const blocked = () => isTouchMode() || !G.local || !!G.paused || TUT.running || eyeActive() || document.body.classList.contains('noclip-cine')
    || document.documentElement.classList.contains('lp-busy') || !!document.querySelector('.wt.on, .ptm, .ps2, .fpk.on');
  G.addSystem({ name: 'keyHints', update: () => {
    const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (!G.local) { runT = 0; return; }
    runT += dt;
    if (cur) {
      shownT += dt;
      // a slow glow on the caps while it waits
      const lit = Math.floor(shownT * 1.6) % 2 === 0;
      el.querySelectorAll('.tcap:not(.down)').forEach((c) => c.classList.toggle('hot', lit));
      if (shownT > 9 || blocked()) { if (shownT > 9) mark(cur.id); el.classList.remove('on'); cur = null; gap = 5; }
      return;
    }
    if (gap > 0) { gap -= dt; return; }
    if (blocked()) return;
    const s = seen();
    // the rest wait a few seconds into the run
    const h = HINTS.find((q) => !s.has(q.id) && runT > 6 && q.when(runT));
    if (!h) return;
    cur = h; shownT = 0;
    const ib = document.createElement('i'); ib.className = 'kh-i';
    const k3 = HINT_IC[h.id] ? mxIconAnim(HINT_IC[h.id], 30) : null, pc = k3 ? null : picto(h.id);
    if (k3) { ib.append(k3.cv); k3.hot(true); } else if (pc) ib.append(pc);
    ib.setAttribute('aria-label', h.word);
    // (without WebGL or a pictogram, the word stays)
    el.replaceChildren(...h.keys.map((k) => capEl(k, 2)), ib.childNodes.length ? ib : Object.assign(document.createElement('span'), { textContent: h.word }));
    void el.offsetWidth;
    el.classList.add('on');
  } });
}
