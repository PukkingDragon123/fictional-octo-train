// MAP: the survey on the glass, the unit in the middle of it. Drag it about, turn it nearer or farther with the wheel,
// tap to press a pin in. The big sheet (M) unfolds from the corner.
import { G } from '../../../game/G';
import { plotMarks, seenBox, togglePin, zoneNow, type Mark } from '../../map/plot';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../../entities/portrait';
import { Spring, damp } from '../../kit/feel';
import { INK, type WatchPage } from '../glass';
import { thread } from '../../../game/fn/survey';

export function mapPage(openSheet: () => void): WatchPage {
  let press: ((x: number, y: number) => void) | null = null;
  let px = 0, py = 0, vx = 0, vy = 0, lvl = 1, follow = true, dragged = false; const zoom = new Spring(6, 260, 0.75); const Z = [3, 5, 8, 12]; let hot: Mark | null = null;
  const face = (m: Mark): HTMLCanvasElement | null => { const b = m.body; if (!b) return null; const o: PortraitOpts = { app: b.app, outfit: b.outfit, key: b.id, frame: 'head', light: 'flash', bg: null, ink: true, yaw: 0.35, w: 22, h: 24 }; if (portraitReady(o)) return portraitCanvas(o); portraitLater(o, () => { /* next draw */ }); return null; };
  return {
    full: true,
    open() { follow = true; vx = vy = 0; },
    wheel(d) { const n = Math.max(0, Math.min(Z.length - 1, lvl - Math.sign(d))); if (n === lvl) return true; lvl = n; zoom.to = Z[n]; return true; },
    drag(dx, dy, done) { if (done) { const was = dragged; dragged = false; return was; } if (!dragged && Math.hypot(dx, dy) < 2) return false; dragged = true; follow = false; px -= dx / zoom.v; py -= dy / zoom.v; vx = -dx / zoom.v * 22; vy = -dy / zoom.v * 22; return true; },
    key(c) { const m: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, d = m[c]; if (d) { follow = false; vx += d[0] * 16; vy += d[1] * 16; return true; } if (c === 'Equal' || c === 'NumpadAdd' || c === 'KeyZ') return this.wheel!(-1, 0, 0); if (c === 'Minus' || c === 'NumpadSubtract' || c === 'KeyX') return this.wheel!(1, 0, 0); return false; },
    draw(g, dt) {
      const z = zoneNow(), u = G.local, p = g.p; if (!z || !u) return; const s = zoom.step(dt), W = p.w, H = p.h + 16;
      if (follow) { px = px ? damp(px, u.x, 8, dt) : u.x; py = py ? damp(py, u.z, 8, dt) : u.z; } else if (!g.held) { px += vx * dt; py += vy * dt; const k = Math.exp(-5 * dt); vx *= k; vy *= k; }
      const b = seenBox(z, u); px = Math.max(b.x0, Math.min(b.x1, px)); py = Math.max(b.y0, Math.min(b.y1, py));
      const X = (x: number) => Math.round(W / 2 + (x - px) * s), Y = (y: number) => Math.round(H / 2 + (y - py) * s), ex = z.explored;
      const x0 = Math.max(0, Math.floor(px - W / 2 / s)), x1 = Math.min(z.W - 1, Math.ceil(px + W / 2 / s)), y0 = Math.max(0, Math.floor(py - H / 2 / s) - 1), y1 = Math.min(z.H - 1, Math.ceil(py + H / 2 / s) + 1);
      p.clear('#070d10'); for (let x = Math.ceil(x0 / 8) * 8; x <= x1; x += 8) p.box(X(x), 0, 1, H, '#0f2229'); for (let y = Math.ceil(y0 / 8) * 8; y <= y1; y += 8) p.box(0, Y(y), W, 1, '#0f2229');
      const wh = s >= 8 ? 5 : s >= 5 ? 4 : 2; // how tall the walls stand
      for (let y = y0; y <= y1; y++) { const sy = Y(y), h = Y(y + 1) - sy; for (let x = x0; x <= x1; x++) { const i = y * z.W + x; if (!ex[i] || !z.floor[i]) continue; const sx = X(x), w = X(x + 1) - sx, near = Math.hypot(x - u.x, y - u.z) < 9; p.box(sx, sy, w, h, z.solid[i] ? (near ? '#3f7f92' : '#2a5a69') : (x + y) & 1 ? (near ? '#1a4250' : '#12303c') : near ? '#1f4a59' : '#163845'); } }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * z.W + x; if (!(ex[i] || (y > 0 && ex[i - z.W]) || (x > 0 && ex[i - 1]))) continue; const sx = X(x), sy = Y(y); if (z.wallW[i]) { const h = Y(y + 1) - sy; p.box(sx, sy - wh, 1, h + wh, '#c4ecf6'); p.box(sx + 1, sy - wh + 1, 1, h + wh - 1, '#2c6579'); } if (z.wallN[i]) { const w = X(x + 1) - sx + 1; p.box(sx, sy - wh + 1, w, wh, '#4f9fb6'); p.box(sx, sy - wh, w, 1, '#f2feff'); } }
      const marks = plotMarks(z, u); hot = null; let hd = 12;
      if (g.x >= 0) for (const m of marks) { const d = Math.hypot(X(m.x) - g.x, Y(m.y) - 8 - g.y); if (d < hd && m.kind !== 'me') { hd = d; hot = m; } }
      // the sonar ring, the way to the job
      const ring = (g.t % 2) / 2, ux = X(u.x), uy = Y(u.z); p.c.globalAlpha = 0.6 * (1 - ring); p.ring(ux, uy, 6 + ring * 40, INK.text); p.c.globalAlpha = 1;
      const q = marks.find((m) => m.kind === 'quest'); if (q) { p.c.globalAlpha = 0.6; p.line(ux, uy, X(q.x), Y(q.y), INK.gold, 6); p.c.globalAlpha = 1; }
      const way = thread(z, u); if (way) { p.c.globalAlpha = 0.85; for (let i = 0; i < way.length; i++) { const [wx, wy] = way[i]; if ((i + Math.floor(g.t * 5)) % 3) p.box(X(wx + 0.5) - 1, Y(wy + 0.5) - 1, 2, 2, INK.red); } p.c.globalAlpha = 1; }
      for (const m of marks) {
        let mx = X(m.x), my = Y(m.y); if (m.kind === 'me') continue; const off = mx < 12 || my < 42 || mx > W - 12 || my > H - 24, keep = m.kind === 'body' || m.kind === 'base' || m.kind === 'quest'; if (off && !keep) continue;
        if (off) { const a = Math.atan2(my - H / 2, mx - W / 2); mx = Math.max(14, Math.min(W - 14, mx)); my = Math.max(44, Math.min(H - 26, my)); p.line(mx + Math.cos(a) * 9, my - 9 + Math.sin(a) * 9, mx + Math.cos(a) * 13, my - 9 + Math.sin(a) * 13, INK.hot); }
        if (m.kind === 'ping') { const on = Math.sin(g.t * 7) > -0.4; if (on) { p.box(mx - 2, my - 2, 5, 5, '#2a0604'); p.box(mx - 1, my - 1, 3, 3, INK.red); } if (m.danger) p.ring(mx, my, 4 + (g.t * 8) % 6, INK.red); continue; }
        const up = m === hot ? 1 : m.kind === 'body' ? Math.max(0, Math.sin(g.t * 2.6)) ** 6 : 0, f = m.kind === 'body' ? face(m) : null; g.halo(mx, my, 8, m.kind === 'body' ? INK.red : INK.shade, 1.6);
        if (f) p.c.drawImage(f, mx - 11, my - 23 - Math.round(up * 3)); else if (m.kind === 'pin' || m.kind === 'exit' || m.kind === 'fac') { if (s < 5 && m.kind === 'fac') p.box(mx - 1, my - 1, 3, 3, INK.gold); else g.ico(m.icon, mx, my - 9, 20, { up }); } else g.ico(m.icon, mx, my - 9, 20, { up });
        if (m.far !== null && (keep || m === hot)) p.text(String(m.far), mx + 11, my - 12, '#fff2cc', { size: 7, shade: INK.shade });
      }
      // the unit: a bright arrow that never leaves the picture
      const a = u.facing, L = 7, tri = (o: number, col: string) => { p.c.fillStyle = col; for (let k = 0; k <= 12; k++) { const t = k / 12, r = (L + o) * (1 - t), w = t * (5 + o); for (let j = -w; j <= w; j += 0.5) p.c.fillRect(Math.round(ux + Math.cos(a) * (r - 3) - Math.sin(a) * j), Math.round(uy + Math.sin(a) * (r - 3) + Math.cos(a) * j), 1, 1); } };
      tri(2, '#05090b'); tri(0, '#fff6d0');
      g.key('sheet', 'map', '', W - 22, H - 40, openSheet, { size: 32 }); if (!follow) g.key('me', 'compass', '', 22, H - 40, () => { follow = true; }, { size: 32 });
      press = (x, y) => { togglePin(z, Math.floor(px + (x - W / 2) / s), Math.floor(py + (y - H / 2) / s)); };
    },
    tap(x, y) { press?.(x, y); },
  };
}
