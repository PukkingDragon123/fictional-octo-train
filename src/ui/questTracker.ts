// THE QUEST TRACKER (rounds 19 and 44): a small line at the top of the screen for the tracked job: the object of what it
// asks for (./goalIcons.ts), its name in raised gold type, the step's count (its words only for assistive tech), and,
// when the job has a time limit, a pocket watch and the minutes left (red in the last two). Nothing behind it. It hides while
// a close-up, the band, a menu or a cinematic has the screen. The full board stays on J.
// It is the one line at the top: the old objective caption's news (a new job, a step done, a job complete) flashes on
// it for a few seconds (trackerFlash, from src/ui/broadcast/objective.ts) and it goes back to the tracked job.
//   installQuestTracker()             once per session
//   setTrackerTimer(endTime | null)   a deadline in game seconds (G.time) for the tracked job
import { G } from '../game/G';
import type { QuestRuntime } from '../missions/questRuntime';
import { icon, spinIcon, type SpinIcon } from './kit/icons';
import { drawType, type Tone } from './kit/type';
import { deedIcon, stepIcon } from './goalIcons';
import { bus } from '../core/events';
import { facDef, type FacKey } from '../game/labUnlocks';
import { cell, progressOf, tracked, type ArchiveEvent } from '../game/archive';

const icCache = new Map<string, SpinIcon>();
function leadIcon(k: string) { let c = icCache.get(k); if (!c) { c = spinIcon(k, 32); icCache.set(k, c); } return c; }

const clean = (s: string) => s.replace(/\s*\([^)]*\)/g, '').split(/\s*[:;]\s*/)[0].trim();
/** round 30: no hint line on screen: of the step only its count (3/5) or its price stay, the words go to assistive tech */
const tally = (s: string) => { const t = clean(s); return (t.match(/\b\d+\s*\/\s*\d+\b/)?.[0] ?? t.match(/\$[\d][\d,]*/)?.[0] ?? '').replace(/\s+/g, ''); };
let deadline: number | null = null;
export function setTrackerTimer(t: number | null) { deadline = t; }
export function trackerTimeLeft(): number | null { return deadline === null ? null : Math.max(0, deadline - (G.time ?? 0)); }

/** the line: its object (lead), the job's name in raised gold type, the count or the price, the minutes left */
function line(title: string, tone: Tone, tl: string, clock?: { mm: string; late: boolean }) {
  const type = (t: string, n: Tone, cls: string) => { const cv = drawType(document.createElement('canvas'), t, n); cv.className = cls; return cv; }, out: HTMLElement[] = [Object.assign(document.createElement('span'), { className: 'qtk-i' }), type(title, tone, 'qtk-n')];
  if (tl) { const cash = tl.startsWith('$'); if (cash) out.push(icon('coin', 20, 'qtk-c')); out.push(type(cash ? tl.slice(1) : tl, 'bone', 'qtk-s')); }
  if (clock) { const t = Object.assign(document.createElement('span'), { className: 'qtk-t' + (clock.late ? ' late' : '') }); t.append(icon('clock', 32), type(clock.mm, clock.late ? 'red' : 'bone', '')); out.push(t); }
  el!.replaceChildren(...out);
}
let el: HTMLDivElement | null = null;
let flash: { title: string; step?: string; tone?: string; icon?: string; until: number } | null = null;
/** a word about a job for a few seconds (a new one, a step done, complete, filed), then back to the tracked job */
export function trackerFlash(c: { title: string; step?: string; tone?: string; icon?: string }, secs = 3.4) { flash = { ...c, until: performance.now() + secs * 1000 }; }
export function installQuestTracker() {
  if (el) return;
  el = document.createElement('div');
  el.className = 'qtk lp-track';
  el.setAttribute('aria-live', 'polite');
  document.body.append(el);
  const st = document.createElement('style');
  st.textContent = `.qtk { position: fixed; left: 50%; top: 8px; transform: translate(-50%, -10px); z-index: 27; display: flex; align-items: center; gap: 8px; pointer-events: none; white-space: nowrap; opacity: 0; transition: opacity .22s ease, transform .3s cubic-bezier(.2, .9, .3, 1.5); }
.qtk.on { opacity: 1; transform: translate(-50%, 0); }
.qtk canvas { display: block; image-rendering: pixelated; }
.qtk .qtk-i { width: 36px; height: 36px; filter: drop-shadow(0 3px 0 rgba(0, 0, 0, .35)); }
.qtk .qtk-c { margin-right: -5px; }
.qtk .qtk-t { display: inline-flex; align-items: center; gap: 2px; margin-left: 4px; }
.qtk .qtk-t.late { animation: qtk-beat .8s steps(4) infinite; } @keyframes qtk-beat { 30% { transform: translateY(-2px); } }
.qtk.flash .qtk-i { animation: qtk-pop .5s cubic-bezier(.2, .9, .3, 1.7) both; } .qtk.flash .qtk-n { animation: qtk-pop .4s .06s cubic-bezier(.2, .9, .3, 1.5) both; } .qtk.flash .qtk-s { animation: qtk-pop .4s .14s cubic-bezier(.2, .9, .3, 1.5) both; }
@keyframes qtk-pop { 0% { opacity: 0; transform: translateY(-14px) scale(1.4); } 100% { transform: none; opacity: 1; } }`;
  document.head.append(st);
  let sig = '', acc = 0, last = performance.now();
  // round 28: a room of the facility opened (src/game/labUnlocks.ts): its name flashes on the line
  bus.on('facOpened', (keys: FacKey[]) => { if (keys?.length) trackerFlash({ title: keys.map((k) => facDef(k).name).join(' · '), step: 'open', tone: 'ok' }, 4); });
  // round 40: the Archive's quest cells (src/game/archive): a step counted, a deed done
  bus.on('archive', (e: ArchiveEvent) => {
    const c = cell(e?.id ?? '');
    if (c?.kind !== 'quest' || !G?.local) return;
    if (e.step === 'done') trackerFlash({ title: c.title, step: `${e.goal}/${e.goal}`, tone: 'ok', icon: 'coin' }, 4.5);
    else if (e.step === 'progress' && c.goal > 1) trackerFlash({ title: c.title, step: `${Math.min(e.n ?? 0, e.goal ?? 1)}/${e.goal}`, icon: deedIcon(c.deed) }, 2.6);
  });
  tickFn = () => {
    const now = performance.now(); acc += now - last; last = now;
    if (acc < 250) return;
    acc = 0;
    const q = (G?.missions as unknown as { quests?: QuestRuntime } | undefined)?.quests;
    const k = q?.focus?.() ?? null;
    let v = k ? q!.view(k) : null;
    // round 40: one list of goals. The quest cell the player follows (or the nearest to done) leads the line, unless a
    // job in the world runs against the clock; its own model, its name, the count (green once done: go home, claim it)
    const cv = tracked();
    let cIcon: string | null = null, cOk = false;
    if (cv && (!v || v.status === 'done' || trackerTimeLeft() === null)) {
      const p = progressOf(cv.id);
      v = { title: cv.title, status: 'active', objectives: [{ text: `${Math.min(p.n, p.goal)}/${p.goal}`, done: false }] } as unknown as typeof v;
      cOk = p.done; cIcon = cOk ? 'coin' : deedIcon(cv.deed);
    }
    const hub = !G?.local && (document.body.classList.contains('touring') || !!document.querySelector('.nx-title.lit, .nx-title.playing, .nx-title.revealing, .nx-title.benching, .nx-title.paneled, .nx-title:not([data-view="wing"]), .ptm, .ps2'));
    const busy = hub || document.body.classList.contains('noclip-cine') || !!document.querySelector('.wt.on, .svm.on, .uiscene, .fpk.on, .ptm, .tour')
      || document.documentElement.classList.contains('lp-busy') || !!G.local?.body?.dead;
    if (flash && now > flash.until) { flash = null; sig = ''; }
    if (flash) {
      el!.classList.toggle('on', !busy);
      const s = 'F|' + flash.title + '|' + (flash.step ?? '') + '|' + (flash.tone ?? '');
      if (s === sig) return;
      sig = s;
      el!.className = 'qtk lp-track flash t-' + (flash.tone ?? 'up') + (busy ? '' : ' on');
      const ft = flash.step ? tally(flash.step) : '';
      el!.setAttribute('aria-label', flash.title + (flash.step ? '. ' + clean(flash.step) : ''));
      line(flash.title, flash.tone === 'ok' ? 'green' : flash.tone === 'filed' ? 'dim' : 'gold', ft);
      lead(flash.icon ?? (flash.step ? stepIcon(flash.step) : flash.tone === 'ok' ? 'key' : 'clipboard'));
      return;
    }
    if (el!.classList.contains('flash')) el!.className = 'qtk lp-track' + (el!.classList.contains('on') ? ' on' : '');
    const hide = !v || v.status === 'done' || busy || document.body.classList.contains('noclip-cine') || !!document.querySelector('.wt.on, .svm.on, .uiscene, .fpk.on, .ptm, .tour')
      || document.documentElement.classList.contains('lp-busy') || !!G.local?.body?.dead;
    el!.classList.toggle('on', !hide);
    if (!v) return;
    const step = v.objectives.find((o) => !o.done && !o.optional) ?? v.objectives.find((o) => !o.done);
    const left = cIcon ? null : trackerTimeLeft();
    const mm = left === null ? '' : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    const s = [v.title, step?.text ?? '', mm, left !== null && left < 120 ? 1 : 0, cIcon ?? '', cOk ? 1 : 0].join('|');
    if (s === sig) return;
    sig = s;
    el!.classList.toggle('t-ok', cOk);
    // (round 30: the step's model leads the line, then the job's name and only the step's count: no hint words)
    const tl = step ? tally(step.text) : '';
    el!.setAttribute('aria-label', v.title + (step ? '. ' + clean(step.text) : ''));
    line(v.title, cOk ? 'green' : 'gold', tl, mm ? { mm, late: left! < 120 } : undefined);
    lead(cIcon ?? stepIcon(step?.text ?? v.title));
  };
  G?.addSystem?.({ name: 'questTracker', update: () => tickFn?.() });
}
let tickFn: (() => void) | null = null;
/** round 28: the title has no game loop running its systems: it ticks the line itself */
export function trackerTick() { tickFn?.(); }
/** put the step's model in front of the line; a new step makes it sway a moment */
let leadK = '';
function lead(k: string) {
  const slot = el?.querySelector('.qtk-i');
  const ic = leadIcon(k);
  if (!slot || !ic) return;
  slot.replaceChildren(ic.cv);
  if (k !== leadK) { leadK = k; ic.hot(true); setTimeout(() => ic.hot(false), 1400); }
}
/** the tracker's element (for a spotlight) */
export function trackerEl(): HTMLElement | null { return el; }
