// THE KEYS BEHIND THE DRAWN KEYBOARD (round 44; the rules are round 23's): which action sits on which key, and moving one.
// A key already taken moves over and its action takes the old key; the keys other screens own are refused.
import { G } from '../../../game/G';
import { DEFAULT_BINDINGS, REBINDABLE, RESERVED_KEYS, savedBindings, storeBindings, type Action } from '../../../core/input';

export type Binds = Record<Action, string[]>;
export const binds = (): Binds => (G?.input?.bindings as Binds | undefined) ?? savedBindings();
const NAME = new Map(REBINDABLE);
export const actionName = (a: Action) => (NAME.get(a) ?? String(a)).replace(/^./, (c) => c.toUpperCase());
/** the pictures of what a key does */
export const ACTION_ICON: Partial<Record<Action, string>> = { up: 'boot', down: 'boot', left: 'boot', right: 'boot', run: 'bolt', sneak: 'crouch', crawl: 'crawl', jump: 'vault', interact: 'hand', grab: 'lift', rotate: 'reel', shove: 'push', toolDraw: 'wrench', inventory: 'pack', flashlight: 'lamp', scan: 'lens', breathe: 'lungs', command: 'siren', camLeft: 'camera', camRight: 'camera', whistle: 'bell', emote: 'mug', talk: 'walkie', chat: 'letter', walkToggle: 'boot', pause: 'clock', hot1: 'tin', hot2: 'tin', hot3: 'tin', hot4: 'tin', hot5: 'tin', build: 'hammer', craft: 'wrench' };
const OWN_ICON: Record<string, string> = { PageUp: 'camera', PageDown: 'camera', Delete: 'bin', KeyJ: 'clipboard', KeyM: 'map', KeyO: 'heart', KeyP: 'camera', KeyL: 'radio', KeyU: 'hand', Tab: 'crt', BracketLeft: 'blueprint', BracketRight: 'blueprint', Backspace: 'back', AltLeft: 'camera', AltRight: 'camera' };
export interface KeyUse { a: Action | null; slot: number; name: string; icon: string; own: boolean }
/** what a key does: an action that can move, a use that is another screen's own, or nothing */
export function useOf(code: string): KeyUse | null {
  const b = binds(); for (const [a, n] of REBINDABLE) { const i = (b[a] ?? []).indexOf(code); if (i >= 0) return { a, slot: i, name: n.replace(/^./, (c) => c.toUpperCase()), icon: ACTION_ICON[a] ?? 'gear', own: false }; }
  const r = RESERVED_KEYS[code]; return r ? { a: null, slot: 0, name: r.replace(/^./, (c) => c.toUpperCase()), icon: OWN_ICON[code] ?? '', own: true } : null;
}
function commit(b: Binds) { const inp = G?.input; if (inp) { Object.assign(inp.bindings, b); inp.saveBindings(); } else storeBindings(b); }
/** put an action on another key; false: that key belongs to another screen */
export function moveTo(a: Action, slot: number, code: string): boolean {
  if (RESERVED_KEYS[code] || code === 'Escape' && a !== 'pause') return false; const b = binds(), keys = [...(b[a] ?? [])], old = keys[slot];
  for (const [o] of REBINDABLE) { if (o === a) continue; const j = (b[o] ?? []).indexOf(code); if (j < 0) continue; const k = [...b[o]]; if (old && !k.includes(old)) k[j] = old; else k.splice(j, 1); b[o] = k; }
  const k2 = keys.filter((c, n) => c !== code || n === slot); k2[Math.min(slot, k2.length)] = code; b[a] = k2.filter(Boolean); commit(b); return true;
}
export function clearKey(a: Action, slot: number) { const b = binds(), k = [...(b[a] ?? [])]; k.splice(slot, 1); b[a] = k; commit(b); }
export function resetKeys() { const b = binds(); for (const a of Object.keys(DEFAULT_BINDINGS) as Action[]) b[a] = [...DEFAULT_BINDINGS[a]]; commit(b); }
/** actions with no key at all: they wait on the mat beside the keyboard */
export const loose = (): Action[] => { const b = binds(); return REBINDABLE.filter(([a]) => !(b[a] ?? []).length).map(([a]) => a); };
