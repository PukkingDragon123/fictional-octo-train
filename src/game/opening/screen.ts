// The opening's screen layers over the game's picture (src/game/opening/film.ts):
//   tape     the camcorder: the frame re-taped (torn rows, chroma ghosting, a rolling tracking band, the head-switch
//            hash along the bottom, dropout speckle), its date stamp and the red record dot, a battery sliver; and the
//            glitch that eats it on the way through the wall
//   bars     2.39:1 letterbox for the cinema half, eased in on the hard cut
//   lids     the eyelids of the wake (and a blur that clears)
//   fade     black or white over everything
//   hold     hold-to-skip: one ring round the key that fills while it is held (Esc / Space / Enter, a held click or
//            tap, a pad's Start); it only shows once something is pressed
//   subs     the subtitle strip (the intake's own, src/game/introKit/subs.ts)
import { Subs } from '../introKit/subs';
import '../intro.css';

const CSS = `
.op-root { position: fixed; inset: 0; z-index: 185; pointer-events: none; overflow: hidden; font-family: var(--font-new); }
.op-root canvas.op-tape { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
.op-bar { position: absolute; left: 0; right: 0; height: 0; background: #000; z-index: 2; }
.op-bar.t { top: 0; } .op-bar.b { bottom: 0; }
.op-lid { position: absolute; left: -2%; right: -2%; height: 52%; background: radial-gradient(ellipse 70% 100% at 50% 100%, #0b0605 60%, #000 100%); z-index: 3; }
.op-lid.t { top: 0; transform-origin: 50% 0; border-radius: 0 0 50% 50% / 0 0 18% 18%; }
.op-lid.b { bottom: 0; transform-origin: 50% 100%; border-radius: 50% 50% 0 0 / 18% 18% 0 0; background: radial-gradient(ellipse 70% 100% at 50% 0%, #0b0605 60%, #000 100%); }
.op-fade { position: absolute; inset: 0; background: #000; opacity: 0; z-index: 4; }
.op-hold { position: absolute; right: calc(28px + env(safe-area-inset-right)); bottom: calc(26px + env(safe-area-inset-bottom)); width: 84px; height: 84px; z-index: 6;
  opacity: 0; transition: opacity .35s; display: grid; place-items: center; pointer-events: auto; cursor: pointer; }
.op-hold.on { opacity: 1; }
.op-hold canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
.op-hold b { position: relative; font-weight: 400; font-size: 16px; line-height: 16px; letter-spacing: 1px; color: #f1ead8;
  text-shadow: 2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 0 0 10px rgba(255, 200, 120, .35); }
.op-root .ix-subs { z-index: 5; }
body.op-on canvas#view { z-index: 175 !important; position: fixed; }
body.op-on .nx-title, body.op-on .nx, body.op-on #boot { visibility: hidden !important; }
body.op-on.op-lab canvas#view { visibility: hidden !important; }
body.op-on.op-lab .nx-title.opwake, body.op-on.op-lab .nx-title.opwake > .mr-stage { visibility: visible !important; opacity: 1 !important; }
body.op-on.op-lab .nx-title.opwake > :not(.mr-stage) { visibility: hidden !important; }
body.op-on.op-lab .nx-title.opwake .mr-stage::after { display: none !important; }
`;

export interface TapeState {
  /** 0 clean .. 1 full camcorder treatment */
  tape: number;
  /** 0 .. 1 the push-through's breakdown */
  glitch: number;
  /** a whole-frame vertical roll (0 none) */
  roll: number;
  osd: boolean;
  /** the clock on the stamp (seconds past midnight) */
  clock: number;
  /** the stamp scrambles */
  scramble: number;
}

export class Screen {
  readonly root = document.createElement('div');
  readonly subs: Subs;
  private cv = document.createElement('canvas');
  private cx: CanvasRenderingContext2D;
  private barT = document.createElement('div'); private barB = document.createElement('div');
  private lidT = document.createElement('div'); private lidB = document.createElement('div');
  private fadeEl = document.createElement('div');
  readonly hold = document.createElement('div');
  private ring = document.createElement('canvas');
  private holdKey = document.createElement('b');
  private noise: HTMLCanvasElement;
  private seed = 1;

  constructor() {
    if (!document.getElementById('op-css')) { const s = document.createElement('style'); s.id = 'op-css'; s.textContent = CSS; document.head.appendChild(s); }
    this.root.className = 'op-root ix-root';
    this.cv.className = 'op-tape';
    this.cx = this.cv.getContext('2d')!;
    this.barT.className = 'op-bar t'; this.barB.className = 'op-bar b';
    this.lidT.className = 'op-lid t'; this.lidB.className = 'op-lid b';
    this.fadeEl.className = 'op-fade';
    this.hold.className = 'op-hold';
    this.ring.width = 42; this.ring.height = 42;
    this.hold.append(this.ring, this.holdKey);
    this.root.append(this.cv, this.barT, this.barB, this.lidT, this.lidB, this.fadeEl, this.hold);
    this.subs = new Subs(this.root);
    document.body.appendChild(this.root);
    // a tile of tape dropout, made once
    this.noise = document.createElement('canvas');
    this.noise.width = 256; this.noise.height = 128;
    const nx = this.noise.getContext('2d')!, img = nx.createImageData(256, 128);
    for (let i = 0; i < 256 * 128; i++) { const v = Math.random(); const w = v > 0.985 ? 255 : v < 0.5 ? 0 : Math.floor(v * 90); img.data[i * 4] = w; img.data[i * 4 + 1] = w; img.data[i * 4 + 2] = w; img.data[i * 4 + 3] = v > 0.985 ? 230 : v < 0.5 ? 0 : 60; }
    nx.putImageData(img, 0, 0);
    this.setLids(0); this.setBars(0); this.drawRing(0);
  }

  // ---------------------------------------------------------------- bars, lids, fade
  /** k 0 none .. 1 full 2.39:1 */
  setBars(k: number) {
    const W = innerWidth, H = innerHeight;
    const full = Math.max(0, (H - W / 2.39) / 2);
    const h = Math.round(full * Math.max(0, Math.min(1, k)));
    this.barT.style.height = this.barB.style.height = h + 'px';
  }
  /** 0 open .. 1 shut */
  setLids(k: number) {
    const s = Math.max(0, Math.min(1, k));
    this.lidT.style.transform = `scaleY(${s.toFixed(3)})`;
    this.lidB.style.transform = `scaleY(${s.toFixed(3)})`;
    this.lidT.style.display = this.lidB.style.display = s < 0.002 ? 'none' : '';
  }
  fade(k: number, white = false) {
    this.fadeEl.style.background = white ? '#fff8ec' : '#000';
    this.fadeEl.style.opacity = Math.max(0, Math.min(1, k)).toFixed(3);
  }

  // ---------------------------------------------------------------- hold to skip
  setHoldKey(k: string) { if (this.holdKey.textContent !== k) this.holdKey.textContent = k; }
  showHold(on: boolean) { this.hold.classList.toggle('on', on); }
  /** the ring: a dark groove, the fill sweeping clockwise from the top in warm amber, a bright head on it */
  drawRing(k: number) {
    const c = this.ring.getContext('2d')!, W = 42, R = 17, r0 = 13;
    const img = c.createImageData(W, W);
    const a0 = Math.max(0, Math.min(1, k)) * Math.PI * 2;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - W / 2, dy = y + 0.5 - W / 2, d = Math.hypot(dx, dy);
      if (d > R + 1 || d < r0 - 1) continue;
      const i = (y * W + x) * 4;
      const edge = d > R || d < r0;
      let ang = Math.atan2(dx, -dy); if (ang < 0) ang += Math.PI * 2;
      let col: [number, number, number, number];
      if (edge) col = [8, 6, 4, 230];
      else if (ang <= a0 && k > 0) {
        const head = a0 - ang < 0.25;
        const lit = 1 - (d - r0) / (R - r0) * 0.35;
        col = head ? [255, 246, 214, 255] : [Math.round(250 * lit), Math.round(176 * lit), Math.round(64 * lit), 255];
      } else { const g = 46 + ((x + y) % 2) * 6; col = [g, g - 4, g - 10, 200]; }
      img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = col[3];
    }
    c.putImageData(img, 0, 0);
  }

  // ---------------------------------------------------------------- the tape
  private size() {
    // half the screen's pixels: tape is soft, but never mush
    const W = Math.max(320, Math.ceil(innerWidth / 2)), H = Math.max(180, Math.ceil(innerHeight / 2));
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    return [W, H];
  }
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  clearTape() { this.cv.style.display = 'none'; }
  /** draw the camcorder over (or instead of, while it tears) the game's frame `src` */
  tape(src: HTMLCanvasElement, s: TapeState, time: number) {
    if (s.tape <= 0.001 && s.glitch <= 0.001) { this.cv.style.display = 'none'; return; }
    this.cv.style.display = '';
    const [W, H] = this.size(), c = this.cx;
    this.seed = (Math.floor(time * 30) * 7919 + 17) % 2147483647 || 1;
    c.clearRect(0, 0, W, H);
    c.imageSmoothingEnabled = true;
    const g = s.glitch;
    // the frame itself is redrawn only when it tears (or rolls): row bands slid sideways, a ghost of it offset
    if (g > 0.02 || s.roll) {
      const roll = (s.roll * H) % H;
      let y = 0;
      while (y < H) {
        const h = Math.max(2, Math.floor(this.rnd() * (g > 0.5 ? 18 : 40)) + 2);
        const tear = this.rnd() < 0.25 + g * 0.6 ? (this.rnd() - 0.5) * W * 0.14 * g : 0;
        const sy = ((y + roll) % H) / H * src.height, sh = h / H * src.height;
        c.drawImage(src, 0, sy, src.width, Math.min(sh, src.height - sy), tear, y, W, h);
        y += h;
      }
      if (g > 0.1) {
        c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.25 + g * 0.3;
        c.drawImage(this.cv, 4 + g * 10, 0);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
        // colour washes: whole bands gone magenta / green
        for (let i = 0; i < 3 + g * 6; i++) { if (this.rnd() > g) continue; c.fillStyle = this.rnd() < 0.5 ? 'rgba(255,40,200,0.22)' : 'rgba(40,255,120,0.18)'; c.fillRect(0, this.rnd() * H, W, 2 + this.rnd() * 20 * g); }
      }
    }
    const k = Math.max(s.tape, g);
    // dropout speckle and streaks
    c.globalAlpha = 0.35 * k + g * 0.4;
    const ox = Math.floor(this.rnd() * 256), oy = Math.floor(this.rnd() * 128);
    c.globalCompositeOperation = 'lighter';
    for (let y = -oy; y < H; y += 128) for (let x = -ox; x < W; x += 256) c.drawImage(this.noise, x, y);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    for (let i = 0; i < 4 + g * 30; i++) { if (this.rnd() > 0.5 + g * 0.5) continue; const y = this.rnd() * H, w = 10 + this.rnd() * W * (0.1 + g * 0.6); c.fillStyle = `rgba(255,255,255,${(0.25 + this.rnd() * 0.5).toFixed(2)})`; c.fillRect(this.rnd() * W, y, w, 1); }
    // the tracking band, rolling slowly up the frame
    const tb = ((1 - (time * 0.07) % 1) * (H + 60)) - 30;
    c.globalAlpha = 0.18 * k + g * 0.3;
    for (let i = 0; i < 14; i++) { const y = tb + i * 1.6 + this.rnd() * 3; c.fillStyle = i % 3 ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.8)'; c.fillRect(0, y, W, 1); }
    c.globalAlpha = 1;
    // head-switching hash along the bottom: the last rows slid and fizzing
    const hs = Math.max(4, Math.round(H * 0.022));
    c.drawImage(src, 0, src.height * (1 - hs / H), src.width, src.height * hs / H, 8 + this.rnd() * 18, H - hs, W, hs);
    c.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < hs; i++) if (this.rnd() < 0.6) c.fillRect(this.rnd() * W * 0.3, H - hs + i, 20 + this.rnd() * W * 0.5, 1);
    // scanlines and the soft video edge
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < H; y += 2) c.fillRect(0, y, W, 1);
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${(0.55 * k).toFixed(2)})`);
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (s.osd) this.osd(W, H, s, time);
  }

  /** the camcorder's own words: the record dot, the battery, the date and time stamp (Alagard, video white) */
  private osd(W: number, H: number, s: TapeState, time: number) {
    const c = this.cx;
    const px = Math.max(12, Math.round(H / 24));
    const m = Math.round(H * 0.06);
    c.font = `${px}px 'Alagard', monospace`;
    c.textBaseline = 'top';
    const txt = (t: string, x: number, y: number, al: CanvasTextAlign = 'left') => {
      c.textAlign = al;
      c.fillStyle = 'rgba(0,0,0,0.85)'; c.fillText(t, x + 2, y + 2);
      c.fillStyle = 'rgba(255,60,90,0.5)'; c.fillText(t, x - 1, y);
      c.fillStyle = 'rgba(80,220,255,0.5)'; c.fillText(t, x + 1, y);
      c.fillStyle = '#f2f4ea'; c.fillText(t, x, y);
    };
    // the record dot, blinking
    if (Math.floor(time * 1.4) % 2 === 0) {
      const r = Math.round(px * 0.36);
      c.fillStyle = '#000'; c.beginPath(); c.arc(m + r + 1, m + r + 3, r + 1, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff2a2a'; c.beginPath(); c.arc(m + r, m + r + 2, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffb0a0'; c.fillRect(m + r - Math.round(r * 0.5), m + Math.round(r * 0.5) + 2, Math.max(1, Math.round(r * 0.5)), Math.max(1, Math.round(r * 0.4)));
    }
    // a battery: three cells of four
    const bw = Math.round(px * 1.6), bh = Math.round(px * 0.7), bx = W - m - bw, by = m + 2;
    c.fillStyle = '#000'; c.fillRect(bx + 1, by + 1, bw + 2, bh + 2);
    c.fillStyle = '#f2f4ea'; c.fillRect(bx, by, bw, bh); c.fillRect(bx + bw, by + bh * 0.3, 3, bh * 0.4);
    c.fillStyle = '#101010'; c.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    c.fillStyle = '#f2f4ea';
    const cw = (bw - 4 - 6) / 4;
    for (let i = 0; i < 3; i++) c.fillRect(bx + 3 + i * (cw + 2), by + 3, cw, bh - 6);
    // the stamp
    let clk = s.clock;
    const hh = Math.floor(clk / 3600) % 24, mm = Math.floor(clk / 60) % 60, ss = Math.floor(clk) % 60;
    let a = `${hh % 12 || 12}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
    let b = 'NOV 14 1994';
    if (s.scramble > 0) {
      const g = '0123456789:/#%?';
      const sc = (t: string) => [...t].map((ch) => (ch !== ' ' && this.rnd() < s.scramble ? g[Math.floor(this.rnd() * g.length)] : ch)).join('');
      a = sc(a); b = sc(b);
      clk += 0;
    }
    txt(a, W - m, H - m - px * 2.3, 'right');
    txt(b, W - m, H - m - px * 1.1, 'right');
  }

  destroy() { this.subs.destroy(); this.root.remove(); }
}
