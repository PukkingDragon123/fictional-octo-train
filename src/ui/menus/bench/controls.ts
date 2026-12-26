// WHAT IS ON THE BENCH (round 44): every setting of the game as a control of the settings machine, page by page. A fader
// for a level, a dial for a choice, a switch for yes or no, a push for a deed. This is the one list: the machine
// (./machine.ts) builds itself from it, so a setting added here turns up on it. Order is the order on the bank.
import { G } from '../../../game/G';
import { bus } from '../../../core/events';
import { gfxSettings, saveGfx, type GfxSettings } from '../common';
import { uiSettings, saveUiSettings, type UiTheme } from '../settings';
import { labGuideHere, guideMuted, setGuideMuted, replayLabTour } from '../guide/tour';
import { getTouchSetting, setTouchSetting, type TouchSetting } from '../../touch/mode';
import { CUT_KINDS, cutMode, setCutMode, type CutMode } from '../../../game/cuts';
import { applyPreset, currentPreset, detectPerformance, type Preset } from '../../../platform/perf';
import { setFpsCap } from '../../../gfx/frameCap';
import { isDesktop, displayGet, displaySet, browserFullscreen, type DisplayInfo } from '../../../platform/desktop';

/** what the tube shows while a control is touched: how its icon behaves */
export type Fx = 'level' | 'pixels' | 'shake' | 'grain' | 'smear' | 'flash' | 'swing' | 'blood' | '';
interface Base { id: string; name: string; icon: string; off?: boolean; /** it takes hold at the next start */ late?: boolean; fx?: Fx }
export interface Fader extends Base { k: 'fader'; min: number; max: number; step: number; get(): number; set(v: number): void; say(v: number): string }
export interface Dial extends Base { k: 'dial'; opts: [string, string][]; get(): string; set(v: string): void }
export interface Switch extends Base { k: 'switch'; get(): boolean; set(v: boolean): void }
export interface Push extends Base { k: 'push'; run(): void | Promise<unknown> }
export type Ctl = Fader | Dial | Switch | Push;
export type PageId = 'sound' | 'display' | 'picture' | 'interface' | 'scenes' | 'game' | 'controls' | 'film';
export interface BenchPage { id: PageId; name: string; icon: string; ctls(): Ctl[]; /** fixed facts for the tube while nothing is touched */ facts?(): [string, string][]; /** a key that does one thing and has no page */ run?(): void }

let info: DisplayInfo | null = null;
/** the title's settings may reload the window (borderless needs a new one); a run never does */
const inRun = () => !!G?.local;
export const loadDisplay = async () => { if (isDesktop()) info = await displayGet(); };
const words = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const gfx = (f: (g: GfxSettings & Record<string, unknown>) => void) => { const g = gfxSettings() as GfxSettings & Record<string, unknown>; f(g); saveGfx(g); };
const near = (v: number, a: number[]) => String(a.reduce((x, y) => (Math.abs(y - v) < Math.abs(x - v) ? y : x)));
const pct = (v: number) => Math.round(v * 100) + '%';

const SOUND: [string, string, string][] = [['master', 'Master', 'speaker'], ['sfx', 'Effects', 'hammer'], ['amb', 'Ambience', 'lamp'], ['music', 'Music', 'reel'], ['voice', 'Voices', 'phone'], ['ui', 'Machines', 'switches']];
function sound(): Ctl[] { const vol = () => (G?.audio?.vol ?? { master: 0.85, sfx: 1, amb: 0.8, music: 0.5, ui: 0.6, voice: 1 }) as unknown as Record<string, number>; return SOUND.map(([id, name, icon]) => ({ k: 'fader', id, name, icon, fx: 'level', min: 0, max: 1, step: 0.05, get: () => vol()[id], set: (v) => (G?.audio as unknown as { setVolume?(k: string, v: number): void } | undefined)?.setVolume?.(id, v), say: pct })); }

function display(again: () => void): Ctl[] {
  const c: Ctl[] = [{ k: 'dial', id: 'preset', name: 'Preset', icon: 'crt', opts: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], get: () => currentPreset(gfxSettings()), set: (v) => { applyPreset(v as Preset); again(); } }, { k: 'push', id: 'detect', name: 'Detect', icon: 'lens', run: () => detectPerformance(true).then(again) }];
  if (isDesktop()) {
    const d = info; if (d) {
      const put = (o: Partial<DisplayInfo>, re = false) => void displaySet(o, re).then((r) => { if (r) { info = r; again(); } }); c.push({ k: 'dial', id: 'window', name: 'Window', icon: 'cabinet', opts: [['windowed', 'Windowed'], ['borderless', 'Borderless'], ['fullscreen', 'Fullscreen']], get: () => info!.mode, set: (v) => put({ mode: v as DisplayInfo['mode'] }, !inRun()) });
      if (d.mode === 'windowed' && d.sizes.length) { const now = `${d.width}x${d.height}`, o: [string, string][] = d.sizes.map(([w, h]) => [`${w}x${h}`, `${w}x${h}`]); if (!o.some(([v]) => v === now)) o.unshift([now, now]); c.push({ k: 'dial', id: 'size', name: 'Size', icon: 'scale', opts: o.slice(-6), get: () => `${info!.width}x${info!.height}`, set: (v) => { const [w, h] = v.split('x').map(Number); put({ width: w, height: h }); } }); }
      c.push({ k: 'switch', id: 'vsync', name: 'Vsync', late: !!(d.pending || d.restartFor?.length), icon: 'gear', get: () => info!.vsync, set: (v) => put({ vsync: v }) });
    }
  } else { const q = document as Document & { webkitFullscreenElement?: Element }; c.push({ k: 'switch', id: 'full', name: 'Fullscreen', icon: 'cabinet', get: () => !!(q.fullscreenElement || q.webkitFullscreenElement), set: (v) => { browserFullscreen(v); } }); }
  c.push({ k: 'dial', id: 'cap', name: 'Frame cap', icon: 'reel', opts: [['0', 'Off'], ['30', '30'], ['60', '60'], ['120', '120'], ['144', '144']], get: () => String(gfxSettings().fpsCap ?? 0), set: (v) => { gfx((g) => { g.fpsCap = +v; }); setFpsCap(+v); } }, { k: 'dial', id: 'rscale', name: 'Resolution', icon: 'lattice', fx: 'pixels', opts: [['0.5', '50%'], ['0.75', '75%'], ['1', '100%']], get: () => String(gfxSettings().renderScale ?? 1), set: (v) => gfx((g) => { g.renderScale = +v; }) },
    { k: 'switch', id: 'bg', name: 'Autopause', icon: 'moon', get: () => uiSettings().focusPause !== false, set: (v) => { const u = uiSettings(); u.focusPause = v; saveUiSettings(u); } });
  return c;
}

const GFX_DONE = new Set(['pixelHeight', 'pixelFilter', 'shake', 'shakeAmt', 'grain', 'quality', 'peek', 'comfort', 'keepOrbit', 'motionBlur', 'camWork', 'camMotion', 'renderScale', 'fpsCap']);
function picture(): Ctl[] {
  const g0 = gfxSettings() as GfxSettings & Record<string, unknown>; const flag = (id: string, name: string, icon: string): Ctl => ({ k: 'switch', id, name, icon, get: () => !!(gfxSettings() as unknown as Record<string, unknown>)[id], set: (v) => gfx((g) => { g[id] = v; }) });
  const c: Ctl[] = [
    { k: 'fader', id: 'pixelHeight', name: 'Pixel size', icon: 'lattice', fx: 'pixels', min: 240, max: 540, step: 30, get: () => gfxSettings().pixelHeight, set: (v) => gfx((g) => { g.pixelHeight = v; }), say: (v) => `${v}p` }, { k: 'fader', id: 'pixelFilter', name: 'Pixel filter', icon: 'lens', fx: 'pixels', min: 0, max: 1, step: 0.1, get: () => gfxSettings().pixelFilter ?? 0.2, set: (v) => gfx((g) => { g.pixelFilter = +v.toFixed(2); }), say: pct },
    { k: 'fader', id: 'camMotion', name: 'Camera motion', icon: 'boot', fx: 'swing', min: 0, max: 1.5, step: 0.1, get: () => gfxSettings().camMotion ?? 1, set: (v) => gfx((g) => { g.camMotion = +v.toFixed(2); }), say: pct },
    flag('peek', 'Lookahead', 'compass'), flag('comfort', 'Comfort', 'pills'), flag('keepOrbit', 'Hold angle', 'pin'),
    { k: 'dial', id: 'quality', name: 'Quality', icon: 'crt', opts: [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], get: () => gfxSettings().quality, set: (v) => gfx((g) => { g.quality = v as GfxSettings['quality']; }) },
    { k: 'dial', id: 'shake', name: 'Shake', icon: 'bell', fx: 'shake', opts: [['0', 'Off'], ['0.5', 'Low'], ['1', 'Normal'], ['1.5', 'Strong']], get: () => { const g = gfxSettings(); return g.shake === false ? '0' : near(g.shakeAmt ?? 1, [0, 0.5, 1, 1.5]); }, set: (v) => gfx((g) => { g.shake = +v > 0; if (+v > 0) g.shakeAmt = +v; }) }, { k: 'dial', id: 'camWork', name: 'Camera', icon: 'camera', fx: 'swing', opts: [['off', 'Off'], ['subtle', 'Subtle'], ['cinematic', 'Cinematic']], get: () => gfxSettings().camWork ?? 'subtle', set: (v) => gfx((g) => { g.camWork = v as GfxSettings['camWork']; }) },
    { k: 'dial', id: 'motionBlur', name: 'Blur', icon: 'reel', fx: 'smear', opts: [['off', 'Off'], ['low', 'Low'], ['normal', 'Normal'], ['heavy', 'Heavy']], get: () => gfxSettings().motionBlur ?? 'normal', set: (v) => gfx((g) => { g.motionBlur = v as GfxSettings['motionBlur']; }) }, { k: 'dial', id: 'grain', name: 'Grain', icon: 'jar', fx: 'grain', opts: [['0', 'Off'], ['0.5', 'Low'], ['1', 'Normal']], get: () => near(gfxSettings().grain ?? 1, [0, 0.5, 1]), set: (v) => gfx((g) => { g.grain = +v; }) },
  ];
  // anything the renderer adds later turns up by itself
  for (const [k, v] of Object.entries(g0)) if (!GFX_DONE.has(k)) { if (typeof v === 'boolean') c.push(flag(k, words(k), 'gear')); else if (typeof v === 'number' && v >= 0 && v <= 1) c.push({ k: 'fader', id: k, name: words(k), icon: 'gear', min: 0, max: 1, step: 0.05, get: () => (gfxSettings() as unknown as Record<string, number>)[k], set: (x) => gfx((g) => { g[k] = x; }), say: pct }); else if (v && typeof v === 'object' && !Array.isArray(v)) for (const [q, w] of Object.entries(v)) if (typeof w === 'boolean') c.push({ k: 'switch', id: k + '.' + q, name: words(q), icon: 'gear', get: () => !!((gfxSettings() as unknown as Record<string, Record<string, boolean>>)[k]?.[q]), set: (x) => gfx((g) => { (g[k] as Record<string, boolean>)[q] = x; }) }); }
  return c;
}

/** the short cuts (the sleep, the close-ups on the hands' work, back to the lab): full, short or off */
const CUT: Record<string, [string, string]> = { sleep: ['Sleep', 'bunk'], medical: ['Wounds', 'medkit'], lock: ['Locks', 'key'], barricade: ['Barricades', 'hammer'], repair: ['Repairs', 'wrench'], read: ['Reading', 'ledger'], unlink: ['To the lab', 'flask'] };
function face(again: () => void): Ctl[] {
  const ui = (f: (u: ReturnType<typeof uiSettings>) => void) => { const u = uiSettings(); f(u); saveUiSettings(u); };
  const c: Ctl[] = [
    { k: 'dial', id: 'theme', name: 'Tube', icon: 'crt', opts: [['green', 'Cold'], ['amber', 'Amber']], get: () => uiSettings().theme, set: (v) => ui((u) => { u.theme = v as UiTheme; }) }, { k: 'dial', id: 'px', name: 'UI size', icon: 'scale', opts: [['0', 'Auto'], ['2', '2x'], ['3', '3x'], ['4', '4x']], get: () => String(uiSettings().px ?? 0), set: (v) => ui((u) => { u.px = +v; u.scale = 1; }) },
    { k: 'dial', id: 'touch', name: 'Touch', icon: 'hand', opts: [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']], get: () => getTouchSetting(), set: (v) => setTouchSetting(v as TouchSetting) },
    { k: 'switch', id: 'flash', name: 'Low flash', icon: 'bolt', fx: 'flash', get: () => uiSettings().reduceFlash, set: (v) => ui((u) => { u.reduceFlash = v; }) }, { k: 'switch', id: 'slow', name: 'More time', icon: 'compass', get: () => !!uiSettings().qteSlow, set: (v) => ui((u) => { u.qteSlow = v; }) },
  ];
  // round 18: the lab guide (only in the lab menus): Dr. Calder's voice on or off, and her tour again
  if (labGuideHere()) c.push({ k: 'switch', id: 'calder', name: 'Dr. Calder', icon: 'phone', get: () => !guideMuted(), set: (v) => setGuideMuted(!v) }, { k: 'push', id: 'tour', name: 'Lab tour', icon: 'flag', run: () => { setGuideMuted(false); replayLabTour(); } }); if (!inRun()) c.push({ k: 'push', id: 'credits', name: 'Credits', icon: 'ledger', run: () => { bus.emit('credits'); } }); void again; return c;
}
/** the short scenes, each its own dial */
const scenes = (): Ctl[] => CUT_KINDS.map(([k, l]): Ctl => ({ k: 'dial', id: 'cut_' + k, name: CUT[k]?.[0] ?? l, icon: CUT[k]?.[1] ?? 'reel', opts: [['full', 'Full'], ['short', 'Short'], ['off', 'Off']], get: () => cutMode(k), set: (v) => setCutMode(k, v as CutMode) }));

function rules(): Ctl[] {
  const s = G?.sandbox as Record<string, number> | undefined; if (!s) return []; const off = G.role === 'client';
  return [{ k: 'dial', id: 'gore', name: 'Gore', icon: 'blood', fx: 'blood', off, opts: [['0', 'Off'], ['1', 'Normal'], ['2', 'Heavy']], get: () => String(s.gore ?? 2), set: (v) => { s.gore = +v; } }, { k: 'switch', id: 'limb', name: 'Limb loss', icon: 'bone', off, get: () => (s.limbLoss ?? 1) !== 0, set: (v) => { s.limbLoss = v ? 1 : 0; } }, { k: 'switch', id: 'ff', name: 'Crossfire', icon: 'skull', off, get: () => !!s.friendlyFire, set: (v) => { s.friendlyFire = v ? 1 : 0; G.combat?.setFriendlyFire?.(v); } }];
}
// the rest of the terms (world rules, the contract's own fields): fixed at intake, for reference
const TERM: Record<string, string> = { dayLength: 'Day, min', creatures: 'Inhabitants', loot: 'Valuables', startHour: 'Arrived at', collapseSpeed: 'Collapse', waterShutoffDays: 'Water, days', powerShutoffDays: 'Power, days', contract: 'Contract', bandLethal: 'Lethal band' };
const terms = (): [string, string][] => Object.entries((G?.sandbox ?? {}) as Record<string, unknown>).filter(([k, v]) => typeof v === 'number' && !['gore', 'limbLoss', 'friendlyFire'].includes(k)).map(([k, v]) => [TERM[k] ?? words(k), String(Math.round((v as number) * 100) / 100)]);

/** the makers' own settings, for what a page can put back (never the window itself: that is the player's machine) */
const MADE: Record<string, number | string | boolean> = { ...{ master: 0.85, sfx: 1, amb: 0.8, music: 0.5, voice: 1, ui: 0.6 }, preset: 'high', cap: '0', rscale: '1', bg: true, pixelHeight: 450, pixelFilter: 0.2, camMotion: 1, peek: true, comfort: false, keepOrbit: false, quality: 'auto', shake: '1', camWork: 'subtle', motionBlur: 'normal', grain: '1', theme: 'green', px: '0', touch: 'auto', flash: false, slow: false, calder: true, gore: '2', limb: true, ff: false };
/** every control of a page goes back to them; how many had been moved */
export function makersOwn(p: BenchPage): number {
  let n = 0; for (const c of p.ctls()) { const v = c.id.startsWith('cut_') ? 'full' : MADE[c.id]; if (v === undefined || c.off || c.k === 'push') continue; const now = c.get(); if (typeof v === 'number' ? Math.abs((now as number) - v) < 0.001 : now === v) continue; (c.set as (x: unknown) => void)(v); n++; }
  return n;
}
export function pages(again: () => void): BenchPage[] {
  return [{ id: 'sound', name: 'Sound', icon: 'speaker', ctls: sound }, { id: 'display', name: 'Display', icon: 'crt', ctls: () => display(again) }, { id: 'picture', name: 'Picture', icon: 'camera', ctls: picture }, { id: 'interface', name: 'Interface', icon: 'switches', ctls: () => face(again) }, { id: 'scenes', name: 'Scenes', icon: 'reel', ctls: scenes }, ...(G?.sandbox && inRun() ? [{ id: 'game', name: 'Rules', icon: 'skull', ctls: rules, facts: terms } as BenchPage] : []), { id: 'controls', name: 'Controls', icon: 'keycap', ctls: () => [] }, ...(inRun() ? [] : [{ id: 'film', name: 'Opening film', icon: 'moon', ctls: () => [], run: () => void import('../../../game/opening').then((m) => m.replayOpening()) } as BenchPage])];
}
