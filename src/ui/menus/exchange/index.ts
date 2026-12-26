// THE EXCHANGE (round 44): co-op, opened from the main menu. ./board.ts is the switchboard itself; this is its window: the
// stage, the pointer, the fields under its paper strips and the words beside it (src/ui/kit/choices.ts).
//   openExchange({ save, code, focus, onHost, onHostSaved, onJoin, onClose })
import { MenuStage } from '../monitor/stage';
import { Choices, type Choice } from '../../kit/choices';
import { snd } from '../../kit/feel';
import { knock, listLines, relayUrl, setRelayUrl } from '../../../net/lobby';
import { ExchangeBoard, type Field, type Part } from './board';
import './exchange.css';

export interface Call { server: string; room: string; pass: string }
export interface ExchangeOpts { /** a line to have on the wheels already */ code?: string; /** the latest run, if there is one */ save: string | null; /** a field has the keys (the game's own input stays quiet) */ onFocus(on: boolean): void; onHost(c: Call): void; onHostSaved(c: Call): void; onJoin(c: Call): void; onClose(): void }
const FIELDS: [Field, string, number][] = [['room', 'Room name', 24], ['pass', 'Password', 32], ['server', 'Relay address', 120]], SHUT = !!import.meta.env.VITE_SANDBOXED;

export function openExchange(o: ExchangeOpts) {
  const el = document.createElement('div'); el.className = 'exch uiscene'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Co-op'); const host = document.createElement('div'); host.className = 'bench-st'; el.append(host); document.body.append(el);
  const st = new MenuStage(host), bd = new ExchangeBoard(st); st.add(bd); let menu: Choices | null = null, gone = false, every = 0, asked = 0, missed = 0; const inp = {} as Record<Field, HTMLInputElement>; bd.text.server = relayUrl();
  const end = (then: () => void, ms: number) => { if (gone) return; gone = true; clearInterval(every); window.removeEventListener('keydown', key, true); o.onFocus(false); menu?.dispose(); setTimeout(() => { el.classList.remove('on'); setTimeout(() => { bd.dispose(); st.dispose(); el.remove(); }, 200); then(); }, ms); };
  const close = () => { snd('back'); end(o.onClose, 0); };
  const call = (): Call => ({ server: bd.text.server.trim(), room: bd.text.room.trim(), pass: bd.text.pass });
  /** ring the relay for its open lines; quiet: the count on the strips keeps itself true */
  const ring = async (quiet = false) => { if (gone || SHUT) { bd.setLines([], false); return; } const n = ++asked; if (!quiet) bd.ring(); const r = await listLines(quiet ? 6000 : 8000); if (gone || n !== asked) return; const there = r.relay || r.steam; if (quiet && (bd.state !== 'on' || (!there && ++missed < 3))) return; missed = 0; bd.setLines(r.lines, there, quiet); if (!r.relay && !quiet) bd.setOpen(true); };
  /** the call is put through before anything else happens: a wrong code or password comes back here, not after a unit has been made */
  let calling = false; const join = async () => {
    const c = call(), code = bd.codeNow, l = bd.line; if (calling) return; if (code.length < 4) { snd('no'); bd.nudge(); return; } if (l?.locked && !c.pass) { snd('no'); inp.pass.focus({ preventScroll: true }); return; }
    const server = l?.server || c.server; calling = true; bd.lift(); const no = await knock(server, code, c.pass); calling = false; if (gone) return;
    if (no) { snd('no'); bd.refuse(no); if (no === 'pass') { inp.pass.focus({ preventScroll: true }); inp.pass.select(); } return; } end(() => o.onJoin({ server, room: code, pass: c.pass }), 120);
  };
  const items = (): Choice[] => [{ id: 'host', name: 'Host', icon: 'radio', off: SHUT, run: () => end(() => o.onHost(call()), 120) }, ...(o.save ? [{ id: 'saved', name: 'Host save', icon: 'tape', off: SHUT, run: () => end(() => o.onHostSaved(call()), 120) } as Choice] : []), { id: 'join', name: 'Join', icon: 'plug', off: SHUT, run: () => void join() }, { id: 'ring', name: 'Ring', icon: 'phone', off: SHUT, run: () => void ring() }, { id: 'back', name: 'Back', icon: 'back', run: close, sound: 'back' }];
  // the fields: real ones, unseen, each lying on its strip, so a phone's keyboard, paste and a screen reader all work
  for (const [f, name, max] of FIELDS) {
    const i = document.createElement('input'); i.className = 'exch-in'; i.maxLength = max; i.spellcheck = false; i.autocomplete = 'off'; i.setAttribute('aria-label', name); i.value = bd.text[f]; if (f === 'pass') i.type = 'password'; if (f === 'server') i.hidden = true; el.append(i); inp[f] = i;
    i.addEventListener('focus', () => { bd.focus = f; o.onFocus(true); if (f === 'server') bd.setOpen(true); snd('paper'); }); i.addEventListener('blur', () => { if (bd.focus === f) bd.focus = null; o.onFocus(false); if (f === 'server') { setRelayUrl(i.value); void ring(); } });
    i.addEventListener('input', () => { bd.text[f] = i.value; snd('press', 0.6); }); i.addEventListener('pointermove', (e) => bd.move(e.clientX, e.clientY));
  }
  const seat = () => { if (gone) return; for (const [f] of FIELDS) { const r = bd.rect(f), i = inp[f]; if (!r) continue; i.hidden = f === 'server' && !bd.open; i.style.left = `${r.x}px`; i.style.top = `${r.y}px`; i.style.width = `${r.w * (f === 'server' ? 0.9 : 1)}px`; i.style.height = `${r.h}px`; } };
  // letters and numbers go to the wheels when no strip has the keys; left and right go along the lines
  const key = (e: KeyboardEvent) => {
    if (gone || e.ctrlKey || e.metaKey || e.altKey || bd.focus) return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (/^[a-z0-9]$/i.test(e.key)) { eat(); const c = bd.codeNow; bd.setCode((c.length > 4 ? '' : c) + e.key); } else if (e.key === 'Backspace') { eat(); bd.setCode(bd.codeNow.slice(0, -1)); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && bd.lines.length) { eat(); const n = bd.lines.length; bd.pick((bd.sel + (e.key === 'ArrowRight' ? 1 : bd.sel < 0 ? 0 : -1) + n) % n); }
  }; window.addEventListener('keydown', key, true);
  const press = (p: Part, up: boolean) => { if (!p) return; if (p.k === 'jack') bd.pick(p.i); else if (p.k === 'wheel') bd.spin(p.i, up ? 1 : -1); else if (p.k === 'crank') void ring(); else if (p.k === 'phone') { bd.shakePhone(); if (bd.codeNow.length > 3) void join(); } else if (p.k === 'hatch') { bd.setOpen(!bd.open); seat(); if (bd.open) setTimeout(() => inp.server.focus({ preventScroll: true }), 160); } };
  let held = -1, hy = 0; const cv = st.canvas; cv.style.touchAction = 'none'; cv.addEventListener('pointermove', (e) => { const p = bd.move(e.clientX, e.clientY); cv.style.cursor = p ? 'pointer' : ''; if (held >= 0 && Math.abs(e.clientY - hy) > 24) { bd.spin(held, e.clientY < hy ? 1 : -1); hy = e.clientY; } });
  cv.addEventListener('pointerdown', (e) => { (document.activeElement as HTMLElement | null)?.blur?.(); const p = bd.part(e.clientX, e.clientY); if (p?.k === 'wheel') { held = p.i; hy = e.clientY; cv.setPointerCapture(e.pointerId); const r = bd.rect('code'); press(p, !r || e.clientY < r.y + r.h / 2); } else press(p, true); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { held = -1; });
  cv.addEventListener('wheel', (e) => { const p = bd.part(e.clientX, e.clientY); if (p?.k === 'wheel') { e.preventDefault(); bd.spin(p.i, e.deltaY < 0 ? 1 : -1); } }, { passive: false }); cv.addEventListener('pointerleave', () => bd.leave());
  st.onTick = () => seat();
  void bd.ready.then(() => {
    if (gone) return; st.show('exchange'); menu = new Choices(items(), { row: innerWidth < innerHeight * 1.2, scale: innerWidth < 1600 ? 2 : 3, icon: 48, onBack: close }); el.append(menu.el); void el.offsetWidth; el.classList.add('on'); snd('paper');
    // only a relay the unit has set is rung by itself: nothing goes out until it is asked for
    let known = !!o.code; if (o.code) bd.setCode(o.code); try { known ||= !!localStorage.getItem('noclip.server'); } catch { /* storage blocked */ } if (known && !SHUT) setTimeout(() => void ring(), 500); every = window.setInterval(() => { if (bd.state === 'on' && !document.hidden) void ring(true); }, 9000);
  }).catch((e) => { console.warn('exchange', e); close(); });
  const h = { close, board: bd, ring }; if (import.meta.env.DEV) (window as unknown as { __exch?: typeof h }).__exch = h; return h;
}
