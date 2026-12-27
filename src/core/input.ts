// Keyboard / mouse input with per-frame edge detection and rebindable actions.
// On-screen controls (src/ui/touch) feed the same actions through press /
// release / tap and an analog move vector, so every system reads one path.

import { pollGamepad, inputDevice, padGlyph } from './gamepad';

export type Action =
  | 'up' | 'down' | 'left' | 'right' | 'run' | 'sneak' | 'shove' | 'interact' | 'flashlight'
  | 'scanner' | 'inventory' | 'map' | 'reload' | 'shout' | 'camLeft' | 'camRight' | 'talk' | 'chat'
  | 'pause' | 'hot1' | 'hot2' | 'hot3' | 'hot4' | 'hot5' | 'rotate' | 'grab' | 'walkToggle' | 'craft' | 'sleep'
  // the physical overhaul (additive): power (Shift's push), H = lung pump, whistle (hold = shout), build mode,
  // the emote wheel; 'watch' / 'scanner' / 'map' are retired (round 14: no wrist watch) and unbound;
  // 'hold' / 'primary' have no keys (touch props press them; rebindable)
  | 'power' | 'breathe' | 'whistle' | 'build' | 'emote' | 'watch' | 'hold' | 'primary'
  // the iron cube (additive): draw / holster the tool in the tool roll's quick-draw holster
  | 'toolDraw'
  // tribes / domination / scanning (additive): hold Q = the suit scanner, K = order your thralls
  | 'scan' | 'command'
  // round 19 movement: C = crouch (sprinting: slide), Ctrl = crawl (down flat / up again), Space = vault / jump.
  // The old C dodge roll is gone ('roll' stays as an unbound name so old saves and props still type-check)
  | 'roll' | 'crawl' | 'jump'
  // the health window
  | 'health';

/**
 * One key per action, no key on two actions (round 19 audit). Rarely used things sit on odd keys:
 * the whistle (tap; hold = shout) on comma, the emote wheel on period. Keys that only work inside their own
 * screen (build mode's brackets / U / Delete, the backpack scene, photo mode) are listed on the Controls page
 * and never clash with these because those screens take the keyboard while they are open.
 */
export const DEFAULT_BINDINGS: Record<Action, string[]> = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'], sneak: ['KeyC'], crawl: ['ControlLeft', 'ControlRight'], jump: ['Space'],
  shove: ['KeyV'], interact: ['KeyE'], inventory: ['KeyI'],
  flashlight: ['KeyF'], scanner: [], map: [], reload: [], shout: [],
  camLeft: ['KeyZ'], camRight: ['KeyX'], talk: ['KeyT'], chat: ['Enter'], pause: ['Escape'],
  hot1: ['Digit1'], hot2: ['Digit2'], hot3: ['Digit3'], hot4: ['Digit4'], hot5: ['Digit5'],
  rotate: ['KeyR'], grab: ['KeyG'], walkToggle: ['CapsLock'], craft: ['KeyN'], sleep: [],
  // power is the same push as sprinting (every reader checks run too): no key of its own
  power: [], breathe: ['KeyH'], whistle: ['Comma'], build: ['KeyB'], emote: ['Period'], watch: [],
  hold: [], primary: [],
  toolDraw: ['Backquote', 'KeyY'],
  scan: ['KeyQ'], command: ['KeyK'],
  roll: [], health: ['Semicolon'],
};
/** bump when the defaults move: saved bindings older than round 19 (which moved most keys) are dropped, later ones are migrated */
export const BINDINGS_VERSION = 43;
const OLDEST = 19;
/**
 * Round 43: B builds, N crafts, the bag is on I alone. A player who bound something else to B or N keeps it: building
 * or crafting then takes the first free key of its row, and a bag that lived only on B moves to I (or keeps B if I is taken).
 */
export function migrateBindings(b: Record<Action, string[]>, saved: Partial<Record<Action, string[]>>, ver: number) {
  if (ver >= 43) return b;
  const used = (c: string, but: Action[] = []) => c in RESERVED_KEYS || (Object.keys(b) as Action[]).some((a) => !but.includes(a) && b[a]?.includes(c));
  if (saved.inventory) {
    const rest = saved.inventory.filter((c) => c !== 'KeyB');
    b.inventory = rest.length ? rest : used('KeyI', ['inventory']) ? ['KeyB'] : ['KeyI'];
  }
  for (const [a, row] of [['build', ['KeyB', 'Digit7', 'Digit8', 'Digit9']], ['craft', ['KeyN', 'Digit8', 'Digit9', 'Digit0']]] as [Action, string[]][]) {
    if (saved[a]?.length) { b[a] = [...saved[a]!]; continue; }
    b[a] = [];
    const free = row.find((c) => !used(c, [a]));
    if (free) b[a] = [free];
  }
  return b;
}
function readSaved(b: Record<Action, string[]>) {
  try {
    const saved = localStorage.getItem('noclip.bindings');
    const ver = Number(localStorage.getItem('noclip.bindings.v') || 0);
    if (saved && ver >= OLDEST) {
      const old = JSON.parse(saved) as Partial<Record<Action, string[]>>;
      Object.assign(b, old);
      for (const k of Object.keys(DEFAULT_BINDINGS) as Action[]) if (!Array.isArray(b[k])) b[k] = [...DEFAULT_BINDINGS[k]];
      if (ver < BINDINGS_VERSION) { migrateBindings(b, old, ver); storeBindings(b); }
    }
  } catch { /* storage unavailable */ }
  for (const k of Object.keys(DEFAULT_BINDINGS) as Action[]) if (!Array.isArray(b[k])) b[k] = [...DEFAULT_BINDINGS[k]];
  return b;
}

/** keys other screens read directly (not rebindable): binding an action to one is a conflict */
export const RESERVED_KEYS: Record<string, string> = {
  KeyJ: 'task board', KeyM: 'survey map', KeyO: 'inspect yourself', KeyP: 'camera', KeyL: 'resync the link', KeyU: 'second thing in reach',
  Tab: 'wrist terminal', PageUp: 'camera pitch', PageDown: 'camera pitch', Delete: 'build: take down', BracketLeft: 'build: piece', BracketRight: 'build: piece',
  Backspace: 'build: undo', F11: 'fullscreen', MetaLeft: 'system', MetaRight: 'system', AltLeft: 'orbit', AltRight: 'orbit',
};
/** the actions the Controls page lets the player rebind, in the order shown, with their names */
export const REBINDABLE: [Action, string][] = [
  ['up', 'walk up'], ['down', 'walk down'], ['left', 'walk left'], ['right', 'walk right'], ['run', 'sprint'], ['sneak', 'crouch'], ['crawl', 'crawl'], ['jump', 'vault · hop'],
  ['interact', 'use'], ['grab', 'carry · grip'], ['rotate', 'turn'], ['shove', 'shove · throw'], ['toolDraw', 'draw tool'],
  ['hot1', 'hotbar 1'], ['hot2', 'hotbar 2'], ['hot3', 'hotbar 3'], ['hot4', 'hotbar 4'], ['hot5', 'hotbar 5'],
  ['inventory', 'backpack'], ['health', 'health'], ['build', 'build'], ['craft', 'craft'], ['flashlight', 'suit lamp'], ['scan', 'scan'], ['breathe', 'lung pump'], ['command', 'order thralls'],
  ['camLeft', 'camera left'], ['camRight', 'camera right'], ['whistle', 'whistle'], ['emote', 'emotes'], ['talk', 'talk'], ['chat', 'chat'], ['walkToggle', 'walk toggle'], ['pause', 'pause'],
];
/** the saved bindings (defaults for anything missing), for screens that run without a game (the title) */
export function savedBindings(): Record<Action, string[]> {
  const b: Record<Action, string[]> = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
  return readSaved(b);
}
export function storeBindings(b: Record<Action, string[]>) { try { localStorage.setItem('noclip.bindings', JSON.stringify(b)); localStorage.setItem('noclip.bindings.v', String(BINDINGS_VERSION)); } catch { /* ignore */ } }

/** combined movement input: unit direction (x right, y forward) plus strength 0..1 */
export interface MoveAxis { x: number; y: number; mag: number; analog: boolean }

export class Input {
  keys = new Set<string>();
  pressed = new Set<string>();
  released = new Set<string>();
  mouseX = 0; mouseY = 0;
  mouseDown = [false, false, false];
  mousePressed = [false, false, false];
  mouseReleased = [false, false, false];
  mouseDownAt = [0, 0, 0];
  mouseDownPos: [number, number][] = [[0, 0], [0, 0], [0, 0]];
  wheel = 0;
  /** true when a DOM text field or a modal UI wants keyboard focus */
  textFocus = false;
  /** set by UI layers when the pointer is over interactive UI so the world ignores clicks */
  pointerOverUI = false;
  bindings: Record<Action, string[]> = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));

  // ---- virtual controls (on-screen stick and buttons)
  /** analog stick, x right / y up (= camera forward), length 0..1 */
  stickX = 0; stickY = 0;
  /** sticky run (touch double-tap): any movement runs while set */
  runLatch = false;
  /** world point the on-screen attack button aims at; null when not aiming by touch */
  touchAim: { x: number; z: number } | null = null;
  private vHeld = new Set<Action>();
  private vHit = new Set<Action>();
  private vUp = new Set<Action>();
  private vPulse = new Set<Action>();

  private el: HTMLElement;

  constructor(el: HTMLElement) {
    this.el = el;
    window.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (typing) { this.textFocus = true; return; }
      this.textFocus = false;
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || (e.ctrlKey && e.code === 'KeyS')) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.released.add(e.code);
    });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = [false, false, false]; this.releaseVirtual(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => { this.mouseX = e.clientX; this.mouseY = e.clientY; });
    el.addEventListener('mousedown', (e) => {
      const b = e.button === 2 ? 2 : e.button === 1 ? 1 : 0;
      this.mouseDown[b] = true; this.mousePressed[b] = true;
      this.mouseDownAt[b] = performance.now();
      this.mouseDownPos[b] = [e.clientX, e.clientY];
    });
    window.addEventListener('mouseup', (e) => {
      const b = e.button === 2 ? 2 : e.button === 1 ? 1 : 0;
      if (this.mouseDown[b]) this.mouseReleased[b] = true;
      this.mouseDown[b] = false;
    });
    el.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    readSaved(this.bindings);
  }

  saveBindings() { storeBindings(this.bindings); }
  /** the controller, once a frame before anything reads the input */
  beginFrame() { pollGamepad(this); }

  down(a: Action): boolean {
    if (this.textFocus) return false;
    if (this.vHeld.has(a) || this.vPulse.has(a)) return true;
    for (const c of this.bindings[a]) if (this.keys.has(c)) return true;
    return false;
  }
  hit(a: Action): boolean {
    if (this.textFocus) return false;
    if (this.vHit.has(a)) return true;
    for (const c of this.bindings[a]) if (this.pressed.has(c)) return true;
    return false;
  }
  up(a: Action): boolean { if (this.vUp.has(a)) return true; for (const c of this.bindings[a]) if (this.released.has(c)) return true; return false; }
  keyHit(code: string) { return !this.textFocus && this.pressed.has(code); }

  /** on-screen button held down (acts like holding the bound key) */
  press(a: Action) { if (!this.vHeld.has(a)) this.vHit.add(a); this.vHeld.add(a); }
  /** on-screen button let go */
  release(a: Action) { if (this.vHeld.delete(a)) this.vUp.add(a); }
  /** on-screen button tapped: hit + down for one frame, up the frame after */
  tap(a: Action) { this.vHit.add(a); this.vPulse.add(a); }
  heldVirtual(a: Action) { return this.vHeld.has(a); }
  releaseVirtual() {
    for (const a of this.vHeld) this.vUp.add(a);
    this.vHeld.clear();
    this.stickX = this.stickY = 0;
    this.touchAim = null;
  }

  /**
   * Movement from the keyboard (digital, full strength) or the on-screen
   * stick (analog). Keys win when both are used.
   */
  moveAxis(): MoveAxis {
    let x = 0, y = 0;
    if (this.down('up')) y += 1;
    if (this.down('down')) y -= 1;
    if (this.down('left')) x -= 1;
    if (this.down('right')) x += 1;
    if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l, mag: 1, analog: false }; }
    const m = this.textFocus ? 0 : Math.hypot(this.stickX, this.stickY);
    if (m < 1e-3) return { x: 0, y: 0, mag: 0, analog: false };
    return { x: this.stickX / m, y: this.stickY / m, mag: Math.min(1, m), analog: true };
  }

  /** A right/left click = press + release quickly without much movement */
  clicked(b: number, maxMs = 260): boolean {
    if (!this.mouseReleased[b]) return false;
    const dt = performance.now() - this.mouseDownAt[b];
    const [x, y] = this.mouseDownPos[b];
    return dt < maxMs && Math.abs(x - this.mouseX) + Math.abs(y - this.mouseY) < 8;
  }
  heldFor(b: number) { return this.mouseDown[b] ? performance.now() - this.mouseDownAt[b] : 0; }

  endFrame() {
    this.pressed.clear(); this.released.clear();
    this.mousePressed = [false, false, false]; this.mouseReleased = [false, false, false];
    this.wheel = 0;
    this.vHit.clear(); this.vUp.clear();
    for (const a of this.vPulse) this.vUp.add(a);
    this.vPulse.clear();
  }

  keyName(a: Action): string {
    if (inputDevice() === 'pad') { const g = padGlyph(a); if (g) return g; }
    const c = this.bindings[a][0] || '?';
    return keyLabel(c);
  }
}

/** a key code as printed on the cap ('KeyB' -> 'B', 'ControlLeft' -> 'Ctrl', 'Comma' -> ',') */
export function keyLabel(code: string): string {
  const named: Record<string, string> = { Space: 'Space', Comma: ',', Period: '.', Backquote: '`', Enter: 'Enter', Escape: 'Esc', CapsLock: 'Caps', Tab: 'Tab',
    Slash: '/', Backslash: '\\', Semicolon: ';', Quote: "'", Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  if (named[code]) return named[code];
  return code.replace('Key', '').replace('Digit', '').replace('Control', 'Ctrl').replace('Left', '').replace('Right', '');
}
