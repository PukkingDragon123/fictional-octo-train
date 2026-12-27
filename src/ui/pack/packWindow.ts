// THE PACK'S WINDOW: what the unit carries and what lies in reach (src/ui/inventory.ts says what is in it). Its cabinets and the pack
// are the organ machine's metal (tools/blender/ui/packui.py, public/art/pack), at whole pixels; the things are the items' own icons.
import { G } from '../../game/G';
import type { Container } from '../../items/container';
import { itemDef, itemName, itemWeight, freshness, type Item } from '../../items/item';
import { itemIconFor } from '../icons';

export interface Tray { key: string; name: string; c: Container; items: Item[][]; of?: string }
export interface PackHooks {
  quick(items: Item[], from: Container): void;
  /** let go at a point: `to` is what lies there (a tray, the pack), `slot` the hotbar slot it came from */
  drop(items: Item[], from: Container, to: Container | null, x: number, y: number, slot: number): void;
  card(it: Item, from: Container, x: number, y: number, group: Item[]): void;
  turn(d: number): void; close(): void; tidy(): void;
}
const CELL = 54, ICON = 40, COLS = 5, ROWS = 5, EDGE = 13, BW = CELL * COLS, TW = 296, HEAD = 33, FOOT = 13, GAP = 5, PH = 93, PF = 37, PHT = PH + ROWS * CELL + PF, PAT = `${import.meta.env.BASE_URL}art/pack/`;
const CSS = `#bag-root{position:fixed;left:0;top:0;z-index:62;display:none;transform-origin:0 0;user-select:none;-webkit-user-select:none;touch-action:none;font-family:var(--font-new);font-size:16px;line-height:16px;pointer-events:none}
#bag-root *{border-radius:0;box-sizing:border-box}#bag-root img,#bag-root canvas,.pk-ghost{image-rendering:pixelated}
#bag-root.on{display:block}
.pk-side{position:absolute;left:0;top:0;width:${TW}px;display:flex;flex-direction:column;justify-content:flex-end;gap:${GAP}px}
.pk-side.tall{justify-content:flex-start;overflow-y:auto;scrollbar-width:none;pointer-events:auto}
.pk-tray{position:relative;flex:none;width:${TW}px;pointer-events:auto}
.pk-tray>canvas,.pk-pack>canvas{position:absolute;pointer-events:none}.pk-tray>canvas,.pk-pack>canvas{left:0;top:0;filter:drop-shadow(0 4px 0 rgba(0,0,0,.4))}.pk-pack>canvas.pk-pic{left:4px;top:-2px;filter:none}
.pk-cap{position:absolute;left:22px;right:24px;top:8px;height:18px;display:flex;align-items:center;gap:6px;white-space:nowrap;color:#f0e6c4;text-shadow:0 1px 0 #0b0a07}
.pk-cap span{overflow:hidden;text-overflow:ellipsis;height:18px;line-height:18px}.pk-cap b{font-weight:normal;margin-left:auto;opacity:.85}
.pk-cap button{all:unset;cursor:pointer;width:16px;height:18px;text-align:center;line-height:18px}.pk-cap button:hover{color:#ffd98a}
.pk-bed{position:absolute;display:flex;flex-wrap:wrap;align-content:flex-start;width:${CELL * COLS}px}
.pk-pack{position:absolute;pointer-events:auto}
.pk-pack .pk-bed{overflow-y:auto;scrollbar-width:none}
.pk-it{all:unset;position:relative;width:${CELL}px;height:${CELL}px;cursor:grab;touch-action:none}
.pk-it img{position:absolute;left:7px;top:7px;width:${ICON}px;height:${ICON}px;pointer-events:none;filter:drop-shadow(1px 2px 0 rgba(0,0,0,.6))}
.pk-it.hot img{transform:translateY(-3px);filter:drop-shadow(1px 5px 0 rgba(0,0,0,.5)) brightness(1.12)}
.pk-it.new img{animation:pk-in .3s steps(5) both}@keyframes pk-in{0%{transform:translateY(-12px);opacity:0}70%{transform:translateY(2px);opacity:1}100%{transform:none}}
.pk-it b,.pk-it i{position:absolute;font-weight:normal;font-style:normal;color:#f4ecd0;text-shadow:1px 0 0 #0b0a08,-1px 0 0 #0b0a08,0 1px 0 #0b0a08,0 -1px 0 #0b0a08;pointer-events:none}
.pk-it b{right:9px;bottom:6px}.pk-it i{left:9px;top:5px;color:#ffd98a}
.pk-it u{position:absolute;left:10px;bottom:6px;height:3px;width:24px;background:#14120e;border:1px solid #14120e;pointer-events:none}.pk-it b+u{width:18px}.pk-it u s{display:block;height:1px}
.pk-drop .pk-bed{outline:1px dashed #f0dca0;outline-offset:-1px}
.pk-card,.pk-load{position:absolute;color:#f0e6c4;text-shadow:0 1px 0 #0b0a07;overflow:hidden;white-space:nowrap}
.pk-card{padding:3px 0 0}.pk-card div{height:17px;line-height:17px;overflow:hidden;text-overflow:ellipsis}.pk-card div+div{display:flex;gap:8px;align-items:center;color:#c2b88e}.pk-card em{display:block;width:62px;height:7px;background:#14120e;padding:1px}.pk-card em s{display:block;height:5px}.pk-card.bad{color:#ff7a5a}
.pk-load{text-align:center;height:22px;line-height:20px;color:#f0e6c4}.pk-load.over{color:#ff5a3a}
.pk-x{all:unset;position:absolute;cursor:pointer;pointer-events:auto}
.pk-ghost{position:fixed;left:0;top:0;z-index:72;pointer-events:none;display:none;filter:drop-shadow(3px 5px 0 rgba(0,0,0,.45))}
.pk-cursor{position:fixed;z-index:73;width:16px;height:16px;margin:-8px 0 0 -8px;border:3px solid #ffe08a;box-shadow:0 0 0 2px #0b0a07;pointer-events:none;display:none}`;
const div = (cls: string, to?: HTMLElement) => { const d = document.createElement('div'); d.className = cls; to?.append(d); return d; };
/** how whole a thing is, 0..1, or null for things that do not wear */
function condOf(it: Item): number | null {
  const d = itemDef(it.key); if (!(d.durability || d.weapon || d.clothing || d.food || d.uses !== undefined)) return null;
  if (d.food) { const f = freshness(it); return f === 'rotten' ? 0.1 : f === 'stale' ? 0.45 : 1; }
  return it.uses !== undefined && !d.durability ? it.uses : it.cond ?? 1;
}
const tint = (c: number) => (c < 0.25 ? '#c8402a' : c < 0.55 ? '#d8a030' : '#6fa23a');

export class PackWindow {
  readonly el = document.createElement('div');
  private side = div('pk-side', this.el); private pack = div('pk-pack', this.el); private bed = div('pk-bed'); private card = div('pk-card'); private loadEl = div('pk-load');
  private ghost = new Image(); private cursor = div('pk-cursor'); private pics: Record<string, HTMLImageElement> = {}; private built = false; private case = document.createElement('canvas');
  private k = 1; private on = false; private hidden = false; private over = false; private sig = ''; private seen = new Set<number>(); private cube: Container | null = null; private hovered: HTMLElement | null = null; private sayT = 0; private shakeT = 0; private x0 = 0; private y0 = 0;
  private of = new WeakMap<HTMLElement, { g: Item[]; c: Container }>(); private drops: { el: HTMLElement; c: Container }[] = [];
  private press: { items: Item[]; g: Item[]; from: Container; x: number; y: number; id: number; slot: number; hold: number } | null = null;
  private drag: { items: Item[]; from: Container; x: number; y: number; gx: number; gy: number; vx: number; id: number; slot: number } | null = null;
  private pad = { on: false, x: 0, y: 0, a: true, b: true, c: true };
  get dragging() { return !!this.drag; }

  constructor(private h: PackHooks) {
    const e = this.el; e.id = 'bag-root'; const st = document.createElement('style'); st.textContent = CSS; e.append(st); this.ghost.className = 'pk-ghost'; document.body.append(e, this.ghost, this.cursor);
    this.pack.append(this.bed, this.card, this.loadEl); void this.build();
    e.addEventListener('pointerover', () => this.hold(true)); e.addEventListener('pointerleave', () => { if (!this.drag) { this.hold(false); this.point(null); } });
    e.addEventListener('pointermove', (q) => { if (!this.drag) this.point((q.target as HTMLElement).closest?.('.pk-it') as HTMLElement | null); });
    e.addEventListener('pointerdown', (q) => { q.stopPropagation(); const b = (q.target as HTMLElement).closest('.pk-it') as HTMLElement | null, o = b && this.of.get(b); if (!o) return; q.preventDefault(); if (q.button === 2) { this.h.card(o.g[0], o.c, q.clientX, q.clientY, o.g); return; } if (q.button === 0) this.take(o.g, o.c, q.clientX, q.clientY, q.pointerId, 0, q.shiftKey, q.pointerType === 'touch'); });
    for (const n of ['mousedown', 'mouseup', 'click', 'dblclick']) e.addEventListener(n, (q) => q.stopPropagation()); e.addEventListener('wheel', (q) => q.stopPropagation(), { passive: true }); e.addEventListener('contextmenu', (q) => { q.preventDefault(); q.stopPropagation(); });
    window.addEventListener('pointermove', (q) => this.move(q.clientX, q.clientY, q.pointerId), { passive: true }); window.addEventListener('pointerup', (q) => this.up(q.clientX, q.clientY, q.pointerId, false)); window.addEventListener('pointercancel', (q) => this.up(q.clientX, q.clientY, q.pointerId, true));
    window.addEventListener('keydown', (q) => { if (!this.live || q.code !== 'Escape' || document.querySelector('.ipnl')) return; q.preventDefault(); q.stopImmediatePropagation(); if (this.drag) this.drop0(); else this.h.close(); }, true);
    // a thing on the hotbar can be taken by the hand too, while the pack is open
    window.addEventListener('pointerdown', (q) => {
      const p = G.local; if (!this.live || q.button !== 0 || !p || this.has(q.clientX, q.clientY)) return; const L = [...document.querySelectorAll<HTMLElement>('#hot12.on .hb-slot')], i = L.findIndex((b) => { const r = b.getBoundingClientRect(); return q.clientX >= r.left && q.clientX <= r.right && q.clientY >= r.top && q.clientY <= r.bottom; });
      const it = i < 0 ? null : p.allItems().find((z) => ((z.data as { hot?: number } | undefined)?.hot ?? 0) === i + 1), from = it ? p.containerOf(it) : null; if (!it || !from) return;
      q.preventDefault(); q.stopImmediatePropagation(); this.take([it], from, q.clientX, q.clientY, q.pointerId, i + 1, false, false);
    }, true);
    addEventListener('resize', () => this.place());
  }
  private get live() { return this.on && !this.hidden; }
  /** a cabinet of so many rows: its head, its rows, its foot. `kind`: which of the cabinets drawn side by side (each is worn its own way) */
  private box(cv: HTMLCanvasElement, art: string, rows: number, head: number, foot: number, kind = 0) {
    const m = this.pics[art], H = head + rows * CELL + foot; cv.width = TW; cv.height = H; const c = cv.getContext('2d')!; if (!m?.naturalWidth) return cv;
    const x = (kind * TW) % m.naturalWidth, n = Math.round((m.naturalHeight - head - foot) / CELL), put = (y: number, h: number, to: number) => c.drawImage(m, x, y, TW, h, 0, to, TW, h);
    put(0, head, 0); for (let r = 0; r < rows; r++) put(head + (r === rows - 1 ? n - 1 : r % (n - 1)) * CELL, CELL, head + r * CELL); put(m.naturalHeight - foot, foot, H - foot); return cv;
  }
  private async build() {
    await Promise.all(['tray', 'chest', 'pack'].map((n) => new Promise<void>((ok) => { const m = new Image(); m.onload = m.onerror = () => ok(); m.src = `${PAT}${n}.png`; this.pics[n] = m; })));
    const at = (d: HTMLElement, x: number, y: number, w: number, h: number) => { d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.width = w + 'px'; d.style.height = h + 'px'; }, pic = document.createElement('canvas'); pic.className = 'pk-pic'; pic.width = pic.height = 94; pic.getContext('2d')!.drawImage(this.pics.pack, 0, 0);
    at(this.pack, TW + 6, 0, TW, PHT); this.side.style.height = PHT + 'px'; this.pack.prepend(this.box(this.case, 'chest', ROWS, PH, PF), pic); at(this.bed, EDGE, PH, BW, ROWS * CELL); at(this.card, 112, 25, 160, 42); at(this.loadEl, 76, PHT - PF + 9, 144, 20); this.built = true; this.sig = ''; this.place(); this.idle();
  }
  private hold(on: boolean) { if (this.over === on) return; this.over = on; if (G.input) G.input.pointerOverUI = on; }
  show(on: boolean) { this.on = on; this.hidden = false; if (on) { this.pad.a = this.pad.b = this.pad.c = true; this.place(); this.idle(); } else { this.drop0(); this.point(null); this.hold(false); this.seen.clear(); this.sig = ''; this.pad.on = false; this.cursor.style.display = 'none'; } this.el.classList.toggle('on', on); }
  hide(on: boolean) { if (on === this.hidden) return; this.hidden = on; this.el.classList.toggle('on', this.on && !on); if (on) { this.drop0(); this.hold(false); } }
  /** the right of the screen, over the hotbar, at whole pixels where there is room for them */
  private place() {
    const W = TW * 2 + 6, f = Math.min((innerHeight - 92) / PHT, Math.max(innerWidth * 0.68, Math.min(innerWidth, 700)) / W), k = (this.k = f >= 1 ? Math.floor(f) : f);
    this.x0 = Math.round(innerWidth - W * k - Math.min(12, innerWidth * 0.01)); this.y0 = Math.round(Math.max(4, (innerHeight - 84 - PHT * k) / 2)); this.el.style.width = W + 'px'; this.el.style.height = PHT + 'px'; this.el.style.transform = `translate(${this.x0}px,${this.y0}px) scale(${k})`;
  }
  /** is a point of the screen on the pack or a tray */
  has(x: number, y: number) { return [this.pack, ...this.drops.map((d) => d.el)].some((q) => { const r = q.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); }
  private under(x: number, y: number) { return this.drops.find((d) => { const r = d.el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) ?? null; }

  // ---------------------------------------------------------------- what is in it
  private thing(g: Item[], c: Container, fresh: boolean): HTMLElement {
    const it = g[0], b = document.createElement('button'); b.className = 'pk-it' + (fresh ? ' new' : ''); const im = new Image(); im.src = itemIconFor(it, ICON); im.alt = itemName(it); im.draggable = false; b.append(im);
    const hot = (it.data as { hot?: number } | undefined)?.hot; if (hot) b.append(Object.assign(document.createElement('i'), { textContent: String(hot) })); if (g.length > 1) b.append(Object.assign(document.createElement('b'), { textContent: String(g.length) }));
    const q = condOf(it); if (q !== null && q < 0.97) { const u = document.createElement('u'), s = document.createElement('s'); s.style.cssText = `width:${Math.max(6, Math.round(q * 100))}%;background:${tint(q)}`; u.append(s); b.append(u); }
    this.of.set(b, { g, c }); return b;
  }
  private tray(t: Tray, kind: number): HTMLElement {
    const rows = Math.max(1, Math.ceil(t.items.length / COLS)), H = HEAD + rows * CELL + FOOT, d = div('pk-tray');
    d.style.height = H + 'px'; d.append(this.box(document.createElement('canvas'), 'tray', rows, HEAD, FOOT, kind)); const cap = div('pk-cap', d); cap.append(Object.assign(document.createElement('span'), { textContent: t.name }));
    if (t.of) { const B = (s: string, n: number) => { const b = document.createElement('button'); b.textContent = s; b.addEventListener('click', () => this.h.turn(n)); return b; }; cap.append(Object.assign(document.createElement('b'), { textContent: t.of }), B('<', -1), B('>', 1)); }
    const bed = div('pk-bed', d); bed.style.left = EDGE + 'px'; bed.style.top = HEAD + 'px'; bed.style.height = rows * CELL + 'px'; bed.append(...t.items.map((g) => this.thing(g, t.c, this.seen.size > 0 && !this.seen.has(g[0].uid)))); return d;
  }
  set(cube: Container | null, items: Item[][], trays: Tray[]) {
    if (!this.built) return; const one = (g: Item[]) => g.map((i) => i.uid).join('.') + ':' + (condOf(g[0]) ?? 1).toFixed(2) + ((g[0].data as { hot?: number } | undefined)?.hot ?? ''), sig = items.map(one).join(',') + '#' + trays.map((t) => t.key + t.name + (t.of ?? '') + items.length + t.items.map(one).join(',')).join('|'); if (sig === this.sig) return; this.sig = sig;
    const keep = this.hovered && this.of.get(this.hovered)?.g[0].uid, top = this.side.scrollTop; this.cube = cube; this.hovered = null; this.bed.replaceChildren(...items.map((g) => this.thing(g, cube!, this.seen.size > 0 && !this.seen.has(g[0].uid)))); const L = trays.map((t, k) => this.tray(t, k)); this.side.replaceChildren(...L);
    this.drops = trays.map((t, i) => ({ el: L[i], c: t.c })); if (cube) this.drops.push({ el: this.pack, c: cube }); this.side.classList.toggle('tall', L.reduce((n, q) => n + parseFloat(q.style.height) + GAP, -GAP) > PHT); this.side.scrollTop = top;
    this.seen = new Set([...items, ...trays.flatMap((t) => t.items)].flat().map((i) => i.uid)); this.seen.add(-1);
    const again = keep ? [...this.el.querySelectorAll<HTMLElement>('.pk-it')].find((b) => this.of.get(b)?.g[0].uid === keep) : null; if (again) this.point(again, true); else if (this.sayT <= 0) this.idle();
  }
  /** the card on the front: what the unit carries of what it can */
  load(w: number, cap: number) { this.loadEl.textContent = `${w.toFixed(1)} / ${cap.toFixed(0)} kg`; this.loadEl.classList.toggle('over', w > cap); }
  private idle() { const n = [...this.bed.children].reduce((q, b) => q + (this.of.get(b as HTMLElement)?.g.length ?? 0), 0); this.write('Backpack', this.cube ? `${n} ${n === 1 ? 'thing' : 'things'}` : 'Not on you'); }
  private write(a: string, b: string, c: number | null = null, bad = false) { const x = document.createElement('div'), y = document.createElement('div'); x.textContent = a; y.append(b); if (c !== null) { const e = document.createElement('em'), s = document.createElement('s'); s.style.cssText = `width:${Math.max(4, Math.round(c * 100))}%;background:${tint(c)}`; e.append(s); y.append(e); } this.card.replaceChildren(x, y); this.card.classList.toggle('bad', bad); }
  say(t: string) { this.sayT = 1.8; this.write(t, '', null, true); }
  shake() { this.shakeT = 0.35; }
  private point(b: HTMLElement | null, quiet = false) {
    if (b === this.hovered) return; this.hovered?.classList.remove('hot'); this.hovered = b; b?.classList.add('hot'); const o = b && this.of.get(b); if (!o) { if (this.sayT <= 0) this.idle(); return; }
    this.sayT = 0; const it = o.g[0], n = o.g.length; this.write(itemName(it) + (n > 1 ? ` x${n}` : ''), `${(itemWeight(it) * n).toFixed(2)} kg`, condOf(it)); if (!quiet) G.audio?.ui?.('hover', 0.08);
  }

  // ---------------------------------------------------------------- the hand
  private take(g: Item[], from: Container, x: number, y: number, id: number, slot: number, all: boolean, touch: boolean) {
    this.press = { items: all ? g.slice() : [g[g.length - 1]], g, from, x, y, id, slot, hold: touch ? window.setTimeout(() => { const p = this.press; this.press = null; if (p) this.h.card(p.g[0], p.from, x, y, p.g); }, 450) : 0 };
  }
  private move(x: number, y: number, id: number) {
    const p = this.press; if (p && !this.drag && p.id === id && Math.hypot(x - p.x, y - p.y) > 6) { clearTimeout(p.hold); this.press = null; this.point(null); this.drag = { items: p.items, from: p.from, x, y, gx: p.x, gy: p.y, vx: 0, id, slot: p.slot }; const s = ICON * this.k * 1.15; this.ghost.src = itemIconFor(p.items[0], ICON); this.ghost.style.width = this.ghost.style.height = s + 'px'; this.ghost.style.display = 'block'; this.hold(true); G.audio?.itemSound?.(p.items[0].key, 'pick', G.local); }
    const d = this.drag; if (!d || d.id !== id) return; d.x = x; d.y = y; const u = this.under(x, y); for (const q of this.drops) q.el.classList.toggle('pk-drop', q === u && q.c !== d.from);
  }
  private up(x: number, y: number, id: number, off: boolean) {
    const p = this.press, d = this.drag; if (d && d.id === id) { const to = this.under(x, y)?.c ?? null; this.drop0(); if (!off) this.h.drop(d.items, d.from, to, x, y, d.slot); if (!this.has(x, y)) this.hold(false); return; }
    if (p && p.id === id) { clearTimeout(p.hold); this.press = null; if (!off && !p.slot) this.h.quick(p.items, p.from); }
  }
  private drop0() { if (this.press) clearTimeout(this.press.hold); this.press = null; this.drag = null; this.ghost.style.display = 'none'; for (const q of this.drops) q.el.classList.remove('pk-drop'); }

  frame(dt: number) {
    if (!this.live) return; const d = this.drag;
    if (d) { const ox = d.gx, e = 1 - Math.exp(-dt * 24); d.gx += (d.x - d.gx) * e; d.gy += (d.y - d.gy) * e; d.vx += (d.gx - ox - d.vx) * 0.3; const s = ICON * this.k * 0.575; this.ghost.style.transform = `translate(${Math.round(d.gx - s)}px,${Math.round(d.gy - s)}px) rotate(${Math.max(-18, Math.min(18, d.vx * 1.4))}deg)`; }
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.idle();
    if (this.shakeT > 0) { this.shakeT -= dt; this.pack.style.transform = this.shakeT > 0 ? `translate(${Math.round(Math.sin(this.shakeT * 70) * 3)}px,${Math.round(Math.abs(Math.sin(this.shakeT * 45)) * -3)}px)` : ''; }
    this.stick(dt);
  }
  /** a gamepad: the left stick moves a cursor; A takes and lets go, X its card, B closes */
  private stick(dt: number) {
    const gp = [...(navigator.getGamepads?.() ?? [])].find(Boolean), q = this.pad; if (!gp) { if (q.on) { q.on = false; this.cursor.style.display = 'none'; } return; } const ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0, m = Math.hypot(ax, ay), a = !!gp.buttons[0]?.pressed, b = !!gp.buttons[1]?.pressed, c = !!gp.buttons[2]?.pressed;
    if (!q.on && m > 0.3) { q.on = true; q.x = this.x0 + (TW + 190) * this.k; q.y = this.y0 + 200 * this.k; this.cursor.style.display = 'block'; }
    if (q.on) {
      if (m > 0.15) { const s = 900 * m * dt; q.x = Math.max(0, Math.min(innerWidth, q.x + ax * s)); q.y = Math.max(0, Math.min(innerHeight, q.y + ay * s)); this.move(q.x, q.y, -9); } this.cursor.style.left = q.x + 'px'; this.cursor.style.top = q.y + 'px';
      const at = document.elementFromPoint(q.x, q.y) as HTMLElement | null, it = at?.closest?.('.pk-it') as HTMLElement | null; if (!this.drag) this.point(it); const o = it && this.of.get(it);
      if (a && !q.a) { if (o) this.take(o.g, o.c, q.x, q.y, -9, 0, false, false); else (at?.closest?.('#bag-root button') as HTMLElement | null)?.click(); } if (!a && q.a) this.up(q.x, q.y, -9, false); if (c && !q.c && o) this.h.card(o.g[0], o.c, q.x, q.y, o.g);
    }
    if (b && !q.b) { if (this.drag) this.drop0(); else this.h.close(); } q.a = a; q.b = b; q.c = c;
  }
}
