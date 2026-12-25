// THE PRESS'S SCREEN. The Remittance Press's own console: a bulky enamel CRT on a steel arm, amber phosphor, plate
// keys on the strip (the menus' terminal kit, src/ui/menus/terminal.ts), opened at a press in a run: the pack on the
// left, the hopper's ten slots, CRUSH, and the payout counted in dollars (feedScreen.ts). Round 40: that is all of it.
// The account, the dial and the crew ledger are gone with the debt and the matter they showed (docs/CORE_LOOP.md).
import { mxArrive } from '../../ui/machine/kit';
import { mxMount } from '../../ui/machine/decor';
import { G } from '../G';
import { bus } from '../../core/events';
import type { Item } from '../../items/item';
import { terminal, type Terminal } from '../../ui/menus/terminal';
import { plateBtn } from '../../ui/menus/btnKit';
import { FocusNav } from '../../ui/menus/nav';
import { sfx } from '../../ui/menus/sfx';
import type { Player } from '../../entities/player';
import type { TileObject } from '../../world/zone';
import { itemMatter, matterKg } from './matter';
import { FeedScreen } from './feedScreen';
import { itemValue } from '../debt/values';
import './terminal.css';
import { panicLocks, panicFumble } from '../panic';

export interface TermOpen {
  from: 'press';
  /** the press */
  o: TileObject;
  p?: Player;
  page?: 'feed';
  onClose?: () => void;
}
/** round 17: the hopper's slots on the FEED page */
const SLOTS = 10;

let open: { close: () => void } | null = null;
const h = (tag: string, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
export const pressTerminalOpen = () => !!open;

export function openPressTerminal(o: TermOpen) {
  // round 17: too frightened to work the press mid-run (src/game/panic.ts)
  if (G?.local && panicLocks('press')) { panicFumble('press'); return; }
  open?.close();
  if (!o.o || !G?.local) return;
  const wrap = h('div', 'ptm');
  const t: Terminal = terminal({ title: 'Remittance Press', sub: 'press console', cls: 'ptm-term', model: 'Meridian · Press Terminal T-7', powerOn: true });
  t.screen.classList.add('amber');
  wrap.append(t.el);
  document.body.append(wrap);
  mxArrive(t.el, 'bottom', { delay: 40 });
  if (window.innerWidth > 820) {
    mxMount(t.el, 'gauge', { right: -44, top: 86, z: 4 }, { label: 'BAR' });
    mxMount(t.el, 'gears', { right: -74, top: 150, z: 4 }, { speed: 0.7 });
    mxMount(t.el, 'valve', { left: 70, bottom: -34, z: 4 }, { w: 150 });
  }
  t.keys.append(plateBtn('Off', () => close(), { finish: 'oxblood', size: 'sm', shape: 'key', tight: true, sound: 'relay' }));
  const prevModal = G?.ui?.modal ?? null;
  if (G?.ui) G.ui.modal = wrap;
  if (G?.input) G.input.pointerOverUI = true;
  const nav = new FocusNav(wrap, {
    onBack: () => close(),
  });
  const off = () => { if (wrap.isConnected && !(waiting || pay && !pay.done)) render(); };
  // ---- the FEED page's state: what is in the hopper slots, and the payout the screen is counting
  const queue: Item[] = [];
  let pay: { value: number; t0: number; out: string[]; jack: number; bonus: number; drop: string; done: boolean } | null = null;
  let waiting = false;
  // the polished 2D screen (src/game/economy/feedScreen.ts): it keeps its counter, ram and log alive across renders
  let fs: FeedScreen | null = null;
  const onDeposit = (e: { hopper?: number; value?: number; out?: string[]; jack?: number; bonus?: number }) => {
    if (!wrap.isConnected || !o.o || e.hopper !== o.o.uid || !waiting) return;
    waiting = false;
    pay = { value: e.value ?? 0, t0: performance.now(), out: e.out ?? [], jack: e.jack ?? 0, bonus: e.bonus ?? 0, drop: '', done: false };
    fs?.paid(pay);
    const mine = pay;
    window.setTimeout(() => { mine.done = true; if (wrap.isConnected) render(); }, pay.jack ? 1900 : 1400);
    render();
  };
  const onJack = (e: { hopper?: number; drop?: string }) => { if (pay && o.o && e.hopper === o.o.uid && e.drop) { pay.drop = e.drop; fs?.rare(e.drop); } };
  // Space pulls the FEED page's lever; during the show any of them skips it
  const onKey = (e: KeyboardEvent) => {
    if (!fs || e.repeat || e.code !== 'Space') return;
    if (fs.pressKey(e.code)) { e.preventDefault(); e.stopPropagation(); }
  };
  window.addEventListener('keydown', onKey, true);
  const unsub = [bus.on('matterChanged', off), bus.on('fabChanged', off), bus.on('debtChanged', off), bus.on('deposited', onDeposit), bus.on('pressJackpot', onJack)];
  let tick = 0;
  const iv = window.setInterval(() => { if (++tick % 4 === 0) t.paint(); }, 900);
  function close() {
    if (!open) return;
    open = null;
    nav.destroy();
    window.clearInterval(iv);
    for (const u of unsub) u();
    window.removeEventListener('keydown', onKey, true);
    fs?.destroy(); fs = null;
    t.screen.style.transform = '';
    wrap.classList.add('off');
    setTimeout(() => wrap.remove(), 160);
    if (G?.ui && G.ui.modal === wrap) G.ui.modal = prevModal;
    if (G?.input) G.input.pointerOverUI = false;
    sfx('back', 0.6);
    o.onClose?.();
  }
  open = { close };
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });

  function render() {
    t.setHead('Remittance Press', 'item by item');
    // (the tube stays attached: re-attaching would replay the power-on)
    const keep = t.body.scrollTop;
    feed(t.body);
    t.body.scrollTop = keep;
  }

  // ---------------------------------------------------------------- FEED (round 17)
  // The press's own screen for a deposit (feedScreen.ts): the pack with a pixel render of every
  // line, the assay sheet of the selected one, the hopper's ten slots; CRUSH brings the pixel ram
  // down while the world press takes the load, then the flip counter rolls the payout.
  type Hoppers = { depositItems?: (p: Player, o: TileObject, items: Item[], press?: boolean) => void; busy?: (o: TileObject) => boolean } | undefined;
  const hoppers = () => G.debt?.hoppers as Hoppers;
  const canCrush = () => !!queue.length && !waiting && !hoppers()?.busy?.(o.o!) && !!G?.debt?.on;
  function crushNow() {
    const pl = o.p ?? G.local;
    if (!pl || !o.o || !canCrush()) return;
    waiting = true; pay = null;
    fs?.crushStart();
    hoppers()?.depositItems?.(pl, o.o, queue.splice(0), true);
    render();
  }
  /** what the unit carries that the press would take, grouped, dearest first */
  function packRows(pl: Player | null | undefined): Item[][] {
    if (pl) for (let i = queue.length - 1; i >= 0; i--) if (!pl.containerOf(queue[i])) queue.splice(i, 1);
    const carried = pl ? pl.allItems().filter((it) => !pl.isWorn(it) && it.key !== 'bailiff_band' && it.key !== 'build_kit' && !queue.includes(it) && (itemValue(it) > 0 || matterKg(itemMatter(it)) > 0.02)) : [];
    const groups = new Map<string, Item[]>();
    for (const it of carried) { const k = it.key + ':' + (it.name ?? ''); (groups.get(k) ?? groups.set(k, []).get(k)!).push(it); }
    return [...groups.values()].sort((a, b) => itemValue(b[0]) - itemValue(a[0]));
  }
  function feed(el: HTMLElement) {
    fs ??= new FeedScreen({
      rows: () => packRows(o.p ?? G.local),
      queue,
      slots: SLOTS,
      canCrush,
      busy: () => waiting || !!(o.o && hoppers()?.busy?.(o.o)),
      load: (it) => { if (queue.length < SLOTS && !waiting && !queue.includes(it)) { queue.push(it); render(); } },
      unload: (it) => { const i = queue.indexOf(it); if (i >= 0 && !waiting) { queue.splice(i, 1); render(); } },
      crush: () => crushNow(),
      share: () => 1,
      screen: t.screen,
    });
    fs.render(el);
  }

  render();
  sfx('relay', 0.7);
}

