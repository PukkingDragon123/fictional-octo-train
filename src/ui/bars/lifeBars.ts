// THE LIFE BARS (bottom left): one steel instrument housing with a heart monitor, two thick sight tubes (health, stamina)
// and three short ones (mind, food, water), each beside its real object. The pictures are Blender renders of the same model
// drained and full (tools/blender/ui/bars.py, public/art/bars): the full one is laid over the drained one up to the level,
// so every tube keeps its glass, its marks and its light. What moves is drawn here: the fluid's surface, which slops as the
// unit runs and is hit; a pale trail where health has just gone; the trace on the monitor; the lamp, which flashes with
// the heart while the unit bleeds or is nearly dead; the breathing float in the stamina tube.
import { icon } from '../kit/icons';
import './bars.css';

type R4 = [number, number, number, number];
interface Sheet { w: number; h: number; box: R4; tubes: Record<Tube, R4>; crt: R4; lamp: [number, number]; pocket: Record<'mind' | 'food' | 'water', R4>; wheel: R4 }
export type Tube = 'hp' | 'st' | 'mind' | 'food' | 'water';
export type BarPart = Tube | 'crt' | 'wheel';
export interface BarsIn {
  hp: number; st: number; mind: number; food: number; water: number; bpm: number; bleed: number; panic: number; dead: boolean;
  /** air left under water, 0 to 1 */ air?: number;
  pumping: boolean; pumpPos: number; pumpFlash: number; pumpGood: boolean; hover: BarPart | null;
}
export interface Ail { key: string; name: string; level: number; good: boolean; desc: string }
/** what stands for what ails it (the watch's status page says the same) */
const AIL: Record<string, string> = {
  fatigue: 'bunk', panic: 'heart', attack: 'heart', stress: 'brain', unhappy: 'brain', lonely: 'brain', boredom: 'moon', pain: 'bolt', bleeding: 'blood', sick: 'pills', fever: 'fire', cold: 'cold', hot: 'fire', wet: 'drop', heavy: 'pack',
};
const TUBES: Tube[] = ['hp', 'st', 'mind', 'food', 'water'];
const FOAM: Record<Tube, string> = { hp: '#d8584a', st: '#f0b050', mind: '#b8a0e0', food: '#d89858', water: '#8ad0e8' };
interface Level { v: number; ghost: number; hold: number; tilt: number; tv: number; ph: number }

let sheets: Record<string, Sheet> | null = null; const pics = new Map<string, HTMLImageElement>();
const load = async () => {
  const at = `${import.meta.env.BASE_URL}art/bars/`; const j = await (await fetch(at + 'bars.json')).json() as Record<string, Sheet>;
  await Promise.all(Object.keys(j).map((k) => new Promise<void>((ok) => { const i = new Image(); i.onload = () => ok(); i.onerror = () => ok(); i.src = `${at}bars${k}.png`; pics.set(k, i); }))); sheets = j;
};

export class LifeBars {
  readonly el = document.createElement('div');
  private cv = document.createElement('canvas'); private g = this.cv.getContext('2d')!;
  private ails = document.createElement('div'); private ailSig = '';
  private s: Sheet | null = null; private pic: HTMLImageElement | null = null; private key = '';
  /** device pixels to a picture pixel, CSS pixels to one */
  private mul = 1; private css = 1;
  private lv = Object.fromEntries(TUBES.map((k) => [k, { v: 1, ghost: 1, hold: 0, tilt: 0, tv: 0, ph: Math.random() * 6 } as Level])) as Record<Tube, Level>;
  private trace = new Float32Array(160); private head = 0; private ph = 0; private beat = 0;
  private x = 0; private y = 0; private vx = 0; private vy = 0; private acc = 0; private fresh = true; private bub: { k: Tube; x: number; y: number; v: number }[] = [];
  /** where it stands (CSS px), for whatever keeps clear of it */
  rect = { x: 0, y: 0, w: 0, h: 0 };

  constructor() { this.el.className = 'lb'; this.cv.className = 'lb-cv'; this.ails.className = 'lb-ails'; this.el.append(this.ails, this.cv); document.body.append(this.el); void load().then(() => this.layout(true)); }
  show(k: number) { const o = k < 0.02 ? '0' : k > 0.98 ? '1' : k.toFixed(2); if (this.el.style.opacity !== o) { this.el.style.opacity = o; this.el.style.visibility = k < 0.02 ? 'hidden' : 'visible'; } }
  /** a blow, a cough, a step: the housing jumps on its mounts and the fluid slops */
  kick(x: number, y: number) { this.vx += x * 9; this.vy += y * 9; for (const k of TUBES) this.lv[k].tv += x * 0.9; }
  slop(a: number) { for (const k of TUBES) this.lv[k].tv += a; }
  reset() { this.fresh = true; }

  layout(force = false) {
    if (!sheets) return; const touch = document.documentElement.classList.contains('nc-touch'), dpr = Math.min(3, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    // the largest that leaves the hotbar its place in the middle (on a phone: the top left, over the stick)
    const room = (touch ? Math.min(W * 0.62, 300) : Math.min(W * 0.335, (W - 392) / 2 - 14)) * dpr; let key = '0.75', mul = 1, best = 0;
    for (const k of Object.keys(sheets)) for (const m of [1, 2, 3, 4, 5]) { const w = sheets[k].box[2] * m; if (w <= room && w > best) { best = w; key = k; mul = m; } }
    const sig = [key, mul, dpr, W, H, touch].join(); if (!force && sig === this.key) return; this.key = sig; this.s = sheets[key]; this.pic = pics.get(key)!; this.mul = mul; this.css = mul / dpr;
    const s = this.s, [bx, by, bw, bh] = s.box; this.cv.width = s.w; this.cv.height = s.h; this.cv.style.width = s.w * this.css + 'px'; this.cv.style.height = s.h * this.css + 'px';
    const m = touch ? 6 : 10, L = Math.round(m - bx * this.css), T = touch ? Math.round(m + this.under() - by * this.css) : Math.round(H - m - (by + bh) * this.css);
    this.el.style.left = L + 'px'; this.el.style.top = T + 'px'; this.el.classList.toggle('low', touch); this.rect = { x: L + bx * this.css, y: T + by * this.css, w: bw * this.css, h: bh * this.css };
    this.ails.style.left = bx * this.css + 'px'; if (touch) { this.ails.style.top = (by + bh) * this.css + 4 + 'px'; this.ails.style.bottom = 'auto'; } else { this.ails.style.top = 'auto'; this.ails.style.bottom = (s.h - by) * this.css + 5 + 'px'; }
  }
  /** a phone's top bar */
  private under() { let y = 0; for (const e of document.querySelectorAll<HTMLElement>('#nc-touch .nc-tl .nc-btn')) { if (e.offsetParent === null) continue; const r = e.getBoundingClientRect(); if (r.width > 1 && r.top < 140) y = Math.max(y, r.bottom); } return y; }

  /** the part under a point of the screen, or null; 'case' is the bare steel */
  pick(cx: number, cy: number): BarPart | 'case' | null {
    const s = this.s; if (!s) return null; const r = this.cv.getBoundingClientRect(), x = (cx - r.left) / this.css, y = (cy - r.top) / this.css, on = (b: R4, p = 3) => x >= b[0] - p && y >= b[1] - p && x < b[0] + b[2] + p && y < b[1] + b[3] + p;
    if (!on(s.box, 0)) return null; if (on(s.crt, 6)) return 'crt'; if (on(s.wheel)) return 'wheel'; for (const k of TUBES) if (on(s.tubes[k])) return k; for (const k of ['mind', 'food', 'water'] as const) if (on(s.pocket[k], 0)) return k;
    return 'case';
  }
  /** a part's middle on the screen */
  at(k: BarPart): { x: number; y: number } { const s = this.s; if (!s) return { x: 0, y: 0 }; const b = k === 'crt' ? s.crt : k === 'wheel' ? s.wheel : k === 'hp' || k === 'st' ? s.tubes[k] : s.pocket[k], r = this.cv.getBoundingClientRect(); return { x: r.left + (b[0] + b[2] / 2) * this.css, y: r.top + (b[1] + b[3] / 2) * this.css }; }

  setAils(list: Ail[]) {
    const seen = new Set<string>(), a = list.filter((m) => AIL[m.key] && !seen.has(AIL[m.key]) && seen.add(AIL[m.key])).sort((p, q) => q.level - p.level).slice(0, 7), sig = a.map((m) => m.key + m.level).join(); if (sig === this.ailSig) return; this.ailSig = sig;
    const had = new Set([...this.ails.children].map((e) => (e as HTMLElement).dataset.k)); this.ails.replaceChildren(...a.map((m) => { const e = document.createElement('span'); e.className = `lb-ail l${m.good ? 0 : m.level}${had.has(m.key) ? '' : ' new'}`; e.dataset.k = m.key; e.dataset.name = m.name; e.dataset.desc = m.desc; e.append(icon(AIL[m.key], 32)); return e; }));
  }
  ailAt(cx: number, cy: number): { name: string; desc: string } | null { for (const e of this.ails.children as unknown as HTMLElement[]) { const r = e.getBoundingClientRect(); if (cx >= r.left && cx < r.right && cy >= r.top && cy < r.bottom) return { name: e.dataset.name!, desc: e.dataset.desc! }; } return null; }

  update(dt: number, I: BarsIn) {
    // the housing on its rubber mounts
    this.vx += (-this.x * 320 - this.vx * 15) * dt; this.vy += (-this.y * 320 - this.vy * 15) * dt; this.x += this.vx * dt; this.y += this.vy * dt; const t = `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px)`; if (this.el.style.transform !== t) this.el.style.transform = t;
    const want: Record<Tube, number> = { hp: I.hp / 100, st: I.air ?? I.st, mind: I.mind / 100, food: I.food / 100, water: I.water / 100 };
    for (const k of TUBES) {
      const l = this.lv[k], w = Math.max(0, Math.min(1, want[k])); if (this.fresh) { l.v = l.ghost = w; }
      if (w < l.v - 0.004) { if (l.v - w > 0.02) { l.hold = 0.55; l.tv -= 0.8; } l.ghost = Math.max(l.ghost, l.v); } l.v += (w - l.v) * Math.min(1, dt * 9); l.hold -= dt; if (l.hold <= 0) l.ghost += (l.v - l.ghost) * Math.min(1, dt * 5); if (l.ghost < l.v) l.ghost = l.v;
      l.tv += (-l.tilt * 60 - l.tv * 3.2) * dt; l.tilt = Math.max(-1.2, Math.min(1.2, l.tilt + l.tv * dt * 6)); l.ph += dt * 3;
    }
    this.fresh = false;
    // the heart, as it is written on the tube
    const bpm = I.dead ? 0 : I.bpm; let adv = dt * 34; while (adv > 0) { const q = Math.min(0.5, adv); adv -= q; const was = this.ph; this.ph += (q / 34) * bpm / 60; if (Math.floor(this.ph) !== Math.floor(was)) this.beat = 1; const f = this.ph % 1; this.head = (this.head + q) % 160; this.trace[Math.floor(this.head)] = I.dead ? 0 : f < 0.05 ? -0.16 * f / 0.05 : f < 0.09 ? 1.2 * (f - 0.05) / 0.04 - 0.16 : f < 0.13 ? 1.04 - 1.4 * (f - 0.09) / 0.04 : f < 0.17 ? -0.36 + 0.36 * (f - 0.13) / 0.04 : f > 0.32 && f < 0.5 ? 0.22 * Math.sin((f - 0.32) / 0.18 * Math.PI) : 0; }
    this.beat = Math.max(0, this.beat - dt * 3.4);
    if (Math.random() < dt * (I.pumping ? 6 : 1.2)) { const k: Tube = Math.random() < 0.55 ? 'st' : 'hp'; if (this.bub.length < 9) this.bub.push({ k, x: Math.random() * this.lv[k].v * 0.97, y: 1, v: 0.35 + Math.random() * 0.5 }); }
    for (const b of this.bub) b.y -= b.v * dt; this.bub = this.bub.filter((b) => b.y > 0.12);
    this.acc += dt; if (this.acc < 1 / 32) return; this.acc = 0; this.draw(I);
  }

  private draw(I: BarsIn) {
    const s = this.s, P = this.pic, g = this.g; if (!s || !P?.complete) return; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.clearRect(0, 0, s.w, s.h); g.drawImage(P, 0, 0, s.w, s.h, 0, 0, s.w, s.h);
    for (const k of TUBES) {
      const [x, y, w, h] = s.tubes[k], l = this.lv[k], low = l.v < 0.25 && k !== 'st'; const at = l.v * w, gh = l.ghost * w;
      for (let r = 0; r < h; r++) {
        // the surface leans and ripples; the glass is round, so it bows a little too
        const q = (r / (h - 1)) * 2 - 1, e = l.v <= 0.002 ? 0 : l.v >= 0.998 && Math.abs(l.tilt) < 0.05 ? w : Math.max(0, Math.min(w, Math.round(at - q * l.tilt * h * 0.42 + Math.sin(l.ph + r * 0.5) * 0.7 * Math.min(1, Math.abs(l.tilt) * 4 + 0.35) - q * q * h * 0.10)));
        if (gh > e + 1) { const n = Math.min(w, Math.round(gh)) - e; g.globalAlpha = 0.55; g.drawImage(P, x + e, s.h + y + r, n, 1, x + e, y + r, n, 1); g.globalAlpha = 0.34; g.fillStyle = '#ffe6c8'; g.fillRect(x + e, y + r, n, 1); g.globalAlpha = 1; }
        if (e > 0) { g.drawImage(P, x, s.h + y + r, e, 1, x, y + r, e, 1); if (e < w && r > 0 && r < h - 1) { g.globalAlpha = 0.75; g.fillStyle = FOAM[k]; g.fillRect(x + e - 1, y + r, 1, 1); g.globalAlpha = 0.35; g.fillStyle = '#000'; g.fillRect(x + e, y + r, 1, 1); g.globalAlpha = 1; } }
      }
      if (low && !I.dead) { g.globalAlpha = 0.28 * this.beat; g.fillStyle = FOAM[k]; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
      if (k === 'st' && I.air !== undefined) { g.globalAlpha = 0.5; g.globalCompositeOperation = 'color'; g.fillStyle = '#3a90b8'; g.fillRect(x, y, Math.round(at), h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      if (I.hover === k) { g.globalAlpha = 0.14; g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
    }
    g.fillStyle = 'rgba(255,240,220,.6)'; for (const b of this.bub) { const [x, y, w, h] = s.tubes[b.k]; if (b.x < this.lv[b.k].v - 0.02) g.fillRect(Math.round(x + b.x * w), Math.round(y + b.y * h * 0.86), 1, 1); }
    // breathing: the float runs from end to end; press as it meets the lit end
    if (I.pumping) { const [x, y, w, h] = s.tubes.st, z = Math.round(w * 0.13), fx = Math.round(x + I.pumpPos * (w - 5)); g.globalAlpha = 0.42 + 0.3 * I.pumpFlash; g.fillStyle = I.pumpFlash > 0.05 && !I.pumpGood ? '#d84a34' : '#cfeaf4'; g.fillRect(x, y, z, h); g.fillRect(x + w - z, y, z, h); g.globalAlpha = 1; g.fillStyle = '#14100c'; g.fillRect(fx - 1, y - 1, 7, h + 2); g.fillStyle = '#e8ecea'; g.fillRect(fx, y, 5, h); g.fillStyle = '#8c9694'; g.fillRect(fx + 3, y, 2, h); }
    // the two numbers, printed on the glass
    const big = s.w > 500 ? 24 : 16; g.font = `${big}px Alagard, serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
    const num = (k: Tube, v: number, f: number) => { const [x, y, w, h] = s.tubes[k], tx = Math.round(x + w / 2), ty = Math.round(y + h / 2) + 1; if (f !== big) g.font = `${f}px Alagard, serif`; g.fillStyle = 'rgba(12,6,4,.9)'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(String(v), tx + a, ty + b); g.fillStyle = '#f2ead6'; g.fillText(String(v), tx, ty); };
    num('hp', Math.max(0, Math.round(I.hp)), big); num('st', Math.max(0, Math.round((I.air ?? I.st) * 100)), big);
    // the monitor
    const [cx, cy, cw, ch] = s.crt, bad = I.dead || I.hp < 30 || I.panic > 55, ink = bad ? '#e0563c' : '#a8c8bc', mid = cy + Math.round(ch * 0.66), amp = ch * 0.42; g.save(); g.beginPath(); g.rect(cx, cy, cw, ch); g.clip(); g.globalAlpha = 0.10; g.fillStyle = ink; for (let i = 0; i < cw; i += Math.max(6, Math.round(cw / 9))) g.fillRect(cx + i, cy, 1, ch); for (let i = 3; i < ch; i += Math.max(6, Math.round(cw / 9))) g.fillRect(cx, cy + i, cw, 1);
    const n = cw - 5; let py = mid; for (let i = n - 1; i >= 0; i--) { const back = n - 1 - i, tx = Math.floor((this.head - back + 320) % 160), yy = Math.round(mid - this.trace[tx] * amp), px = cx + 2 + ((Math.floor(this.head) - back) % n + n) % n; g.globalAlpha = Math.max(0.05, 1 - back / n); g.fillStyle = back < 2 ? '#fff4e0' : ink; const a = Math.min(yy, back ? py : yy), b = Math.max(yy, back ? py : yy); g.fillRect(px, a, 1, b - a + 1); py = yy; }
    g.globalAlpha = 0.95; g.fillStyle = ink; g.font = `${big}px Alagard, serif`; g.textAlign = 'right'; g.fillText(String(I.dead ? 0 : Math.round(I.bpm)), cx + cw - 3, cy + Math.round(big * 0.55)); g.globalAlpha = 0.16; g.fillStyle = '#000'; for (let i = 0; i < ch; i += 2) g.fillRect(cx, cy + i, cw, 1); g.restore(); g.globalAlpha = 1;
    // the lamp
    const hot = !I.dead && (I.bleed > 0.05 || I.hp < 30) ? this.beat : 0; const [lx, ly] = s.lamp, R = s.w / 34; if (hot > 0.02) { const q = g.createRadialGradient(lx, ly, 0, lx, ly, R * 2.4); q.addColorStop(0, `rgba(255,190,150,${0.95 * hot})`); q.addColorStop(0.3, `rgba(255,60,30,${0.7 * hot})`); q.addColorStop(1, 'rgba(255,40,20,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(lx - R * 2.4, ly - R * 2.4, R * 4.8, R * 4.8); g.globalCompositeOperation = 'source-over'; } else { g.globalAlpha = 0.5; g.fillStyle = '#1a0605'; g.beginPath(); g.arc(lx, ly, R * 0.42, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
}
