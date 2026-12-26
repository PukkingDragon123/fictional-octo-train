// MAP: the survey in green light, the unit in the middle of it. Drag it about, turn it nearer or farther with the wheel, tap
// to press a pin in. Beside it the places it knows, by name and how far; pressing one goes there. The big sheet is M.
import { G } from '../../../game/G';
import { plotMarks, seenBox, togglePin, zoneNow, type Mark } from '../../map/plot';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../../entities/portrait';
import { Spring, damp } from '../../kit/feel';
import type { WatchPage } from '../glass';
import { PH, VIEW, W } from '../look';
import { thread } from '../../../game/fn/survey';

const MW = 296, MH = VIEW.h - 2, RX = MW + 6, RW = VIEW.w - RX;
export function mapPage(openSheet: () => void): WatchPage {
  let press: ((x: number, y: number) => void) | null = null;
  let px = 0, py = 0, vx = 0, vy = 0, lvl = 1, top = 0, follow = true, dragged = false; const zoom = new Spring(6, 260, 0.75); const Z = [3, 5, 8, 12]; let hot: Mark | null = null, near: string | null = null;
  const face = (m: Mark): HTMLCanvasElement | null => { const b = m.body; if (!b) return null; const o: PortraitOpts = { app: b.app, outfit: b.outfit, key: b.id, frame: 'head', light: 'flash', bg: null, ink: true, yaw: 0.35, w: 22, h: 24 }; if (portraitReady(o)) return portraitCanvas(o); portraitLater(o, () => { /* next draw */ }); return null; };
  return {
    note: () => zoneNow()?.name ?? '',
    open() { follow = true; vx = vy = 0; },
    wheel(d, x) { if (x > VIEW.x + RX) { top += Math.sign(d); return true; } const n = Math.max(0, Math.min(Z.length - 1, lvl - Math.sign(d))); if (n === lvl) return true; lvl = n; zoom.to = Z[n]; return true; },
    drag(dx, dy, done) { if (done) { const was = dragged; dragged = false; return was; } if (!dragged && Math.hypot(dx, dy) < 2) return false; dragged = true; follow = false; px -= dx / zoom.v; py -= dy / zoom.v; vx = -dx / zoom.v * 22; vy = -dy / zoom.v * 22; return true; },
    key(c) { const m: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, d = m[c]; if (d) { follow = false; vx += d[0] * 16; vy += d[1] * 16; return true; } if (c === 'Equal' || c === 'NumpadAdd' || c === 'KeyZ') return this.wheel!(-1, 0, 0); if (c === 'Minus' || c === 'NumpadSubtract' || c === 'KeyX') return this.wheel!(1, 0, 0); return false; },
    draw(g, d, dt) {
      const z = zoneNow(), u = G.local, p = g.p; if (!z || !u) return; const s = zoom.step(dt), W_ = MW, H = MH; d.well(0, 0, MW, MH, 0); p.c.save(); p.c.beginPath(); p.c.rect(2, 2, MW - 4, MH - 4); p.c.clip();
      if (follow) { px = px ? damp(px, u.x, 8, dt) : u.x; py = py ? damp(py, u.z, 8, dt) : u.z; } else if (!g.held) { px += vx * dt; py += vy * dt; const k = Math.exp(-5 * dt); vx *= k; vy *= k; }
      const b = seenBox(z, u); px = Math.max(b.x0, Math.min(b.x1, px)); py = Math.max(b.y0, Math.min(b.y1, py));
      const X = (x: number) => Math.round(W_ / 2 + (x - px) * s), Y = (y: number) => Math.round(H / 2 + (y - py) * s), ex = z.explored;
      const x0 = Math.max(0, Math.floor(px - W_ / 2 / s)), x1 = Math.min(z.W - 1, Math.ceil(px + W_ / 2 / s)), y0 = Math.max(0, Math.floor(py - H / 2 / s) - 1), y1 = Math.min(z.H - 1, Math.ceil(py + H / 2 / s) + 1);
       for (let x = Math.ceil(x0 / 8) * 8; x <= x1; x += 8) p.box(X(x), 0, 1, H, PH.grid); for (let y = Math.ceil(y0 / 8) * 8; y <= y1; y += 8) p.box(0, Y(y), W_, 1, PH.grid);
      const wh = s >= 8 ? 5 : s >= 5 ? 4 : 2; // how tall the walls stand
      for (let y = y0; y <= y1; y++) { const sy = Y(y), h = Y(y + 1) - sy; for (let x = x0; x <= x1; x++) { const i = y * z.W + x; if (!ex[i] || !z.floor[i]) continue; const sx = X(x), w = X(x + 1) - sx, near = Math.hypot(x - u.x, y - u.z) < 9; p.box(sx, sy, w, h, z.solid[i] ? (near ? '#2f8a54' : '#1c5a35') : (x + y) & 1 ? (near ? '#0f3a20' : '#0a2817') : near ? '#134526' : '#0d301b'); } }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * z.W + x; if (!(ex[i] || (y > 0 && ex[i - z.W]) || (x > 0 && ex[i - 1]))) continue; const sx = X(x), sy = Y(y); if (z.wallW[i]) { const h = Y(y + 1) - sy; p.box(sx, sy - wh, 1, h + wh, PH.ink); p.box(sx + 1, sy - wh + 1, 1, h + wh - 1, PH.line); } if (z.wallN[i]) { const w = X(x + 1) - sx + 1; p.box(sx, sy - wh + 1, w, wh, PH.dim); p.box(sx, sy - wh, w, 1, PH.hot); } }
      const marks = plotMarks(z, u); hot = null; let hd = 12;
      if (near) hot = marks.find((q) => q.key === near) ?? null; else if (g.x >= VIEW.x && g.x < VIEW.x + MW) for (const m of marks) { const d = Math.hypot(X(m.x) - (g.x - VIEW.x), Y(m.y) - 8 - (g.y - VIEW.y)); if (d < hd && m.kind !== 'me') { hd = d; hot = m; } }
      // the sonar ring, the way to the job
      const ring = (g.t % 2) / 2, ux = X(u.x), uy = Y(u.z); p.c.globalAlpha = 0.6 * (1 - ring); p.ring(ux, uy, 6 + ring * 40, PH.ink); p.c.globalAlpha = 1;
      const q = marks.find((m) => m.kind === 'quest'); if (q) { p.c.globalAlpha = 0.6; p.line(ux, uy, X(q.x), Y(q.y), PH.gold, 6); p.c.globalAlpha = 1; }
      const way = thread(z, u); if (way) { p.c.globalAlpha = 0.85; for (let i = 0; i < way.length; i++) { const [wx, wy] = way[i]; if ((i + Math.floor(g.t * 5)) % 3) p.box(X(wx + 0.5) - 1, Y(wy + 0.5) - 1, 2, 2, PH.red); } p.c.globalAlpha = 1; }
      for (const m of marks) {
        let mx = X(m.x), my = Y(m.y); if (m.kind === 'me') continue; const off = mx < 12 || my < 26 || mx > W_ - 12 || my > H - 24, keep = m.kind === 'body' || m.kind === 'base' || m.kind === 'quest'; if (off && !keep) continue;
        if (off) { const a = Math.atan2(my - H / 2, mx - W_ / 2); mx = Math.max(14, Math.min(W_ - 14, mx)); my = Math.max(30, Math.min(H - 26, my)); p.line(mx + Math.cos(a) * 9, my - 9 + Math.sin(a) * 9, mx + Math.cos(a) * 13, my - 9 + Math.sin(a) * 13, PH.hot); }
        if (m.kind === 'ping') { const on = Math.sin(g.t * 7) > -0.4; if (on) { p.box(mx - 2, my - 2, 5, 5, '#2a0604'); p.box(mx - 1, my - 1, 3, 3, PH.red); } if (m.danger) p.ring(mx, my, 4 + (g.t * 8) % 6, PH.red); continue; }
        const up = m === hot ? 1 : m.kind === 'body' ? Math.max(0, Math.sin(g.t * 2.6)) ** 6 : 0, f = m.kind === 'body' ? face(m) : null; p.c.globalAlpha = 0.5; p.disc(mx, my, 3, '#020604'); p.c.globalAlpha = 1; p.ring(mx, my, 4 + up * 2, m.kind === 'body' ? PH.red : m.kind === 'quest' ? PH.gold : PH.dim);
        if (f) p.c.drawImage(f, mx - 11, my - 23 - Math.round(up * 3)); else if (m.kind === 'pin' || m.kind === 'exit' || m.kind === 'fac') { if (s < 5 && m.kind === 'fac') p.box(mx - 1, my - 1, 3, 3, PH.gold); else d.pic(m.icon, mx, my - 10, 20, { up: up * 1.5, spin: m === hot }); } else d.pic(m.icon, mx, my - 10, 20, { up: up * 1.5, spin: m === hot });
        if (m.far !== null && (keep || m === hot)) p.text(m.far + ' m', mx + 12, my - 18, PH.hot, { shade: '#020604' });
      }
      // the unit: a bright arrow that never leaves the picture
      const a = u.facing, L = 7, tri = (o: number, col: string) => { p.c.fillStyle = col; for (let k = 0; k <= 12; k++) { const t = k / 12, r = (L + o) * (1 - t), w = t * (5 + o); for (let j = -w; j <= w; j += 0.5) p.c.fillRect(Math.round(ux + Math.cos(a) * (r - 3) - Math.sin(a) * j), Math.round(uy + Math.sin(a) * (r - 3) + Math.cos(a) * j), 1, 1); } };
      tri(2, '#020604'); tri(0, PH.hot);
      p.c.restore();
      // the places, by name
      const list = marks.filter((m) => m.kind !== 'me' && m.kind !== 'ping').sort((m, n) => (m.far ?? 9e3) - (n.far ?? 9e3)), rows = 5; top = Math.max(0, Math.min(Math.max(0, list.length - rows), top)); near = null; d.group('Places', RX, 0, RW, 172); d.sheet(RX + 4, 17, RW - 24, 150); d.scroll(RX + RW - 19, 17, 150, top, rows, list.length, (n) => { top += n; });
      if (!list.length) p.text('None found', RX + 12, 22, W.dim); list.slice(top, top + rows).forEach((m, i) => { const y = 20 + i * 29, r = d.row('p' + m.key, RX + 6, y, RW - 28, 28, m === hot, () => { follow = false; px = m.x; py = m.y; vx = vy = 0; }); if (r.up > 0.3) near = m.key; d.pic(m.icon, RX + 17, y + 14, 20); p.text(m.name, RX + 30, y - 2, r.ink, { max: RW - 56 }); p.text(m.far === null ? 'other level' : m.far + ' m', RX + 30, y + 11, r.up > 0.3 || m === hot ? r.ink : W.dim); });
      d.btn('in', '+', RX, 178, 30, 24, () => { this.wheel!(-1, 0, 0); }, { snd: 'notch' }); d.btn('out', '-', RX + 34, 178, 30, 24, () => { this.wheel!(1, 0, 0); }, { snd: 'notch' }); d.btn('me', 'Unit', RX + 68, 178, RW - 68, 24, () => { follow = true; }, { on: follow, snd: 'switch' }); d.btn('sheet', 'Survey map', RX, 208, RW, 36, openSheet, { icon: 'map' });
      press = (x, y) => { x -= VIEW.x; y -= VIEW.y; if (x < 2 || x > MW - 2 || y < 2 || y > MH - 2) return; togglePin(z, Math.floor(px + (x - W_ / 2) / s), Math.floor(py + (y - H / 2) / s)); };
    },
    tap(x, y) { press?.(x, y); },
  };
}
