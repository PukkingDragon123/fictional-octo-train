// STATUS: three panes. What its body reads, with the pulse as it beats; the unit itself in the scanner, live, in the clothes
// it has on, every sore burning on the body where it is; and what is wrong with it, by name, the worst first. Pressing a
// wound opens the health check here, where it is treated; it can be floated out over the game.
import { G } from '../../../game/G';
import { Figure } from '../../kit/figure';
import { INJURY_INFO, PART_NAMES, type Injury } from '../../../survival/body';
import { clamp } from '../../kit/feel';
import type { Glass, WatchPage } from '../glass';
import { PH, VIEW, W } from '../look';
import { AIL } from '../../kit/ails';
import { HealthView, healthPanel } from '../../body/healthPanel';

interface Ail { key: string; name: string; level: number; good: boolean }
const vitals = () => { const b = G.local?.body as unknown as Record<string, number> | undefined, v = G.hudBody as unknown as { vit?: { sanityShown?: number } } | undefined; return b ? { heart: Math.max(0, b.health ?? 100), mind: Math.max(0, v?.vit?.sanityShown ?? b.lucidity ?? 100), food: 100 - (b.hunger ?? 0), water: 100 - (b.thirst ?? 0), rest: 100 - (b.fatigue ?? 0), panic: b.panic ?? 0 } : null; };
export const clockText = () => { const h = G.clock?.hours ?? 0; return { day: Math.floor(h / 24) + 1, time: `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}` }; };
/** what made each wound, as an object */
const CAUSE: Record<string, string> = { bruise: 'bruise', scratch: 'claw', laceration: 'razor', deep: 'gash', bite: 'teeth', burn: 'fire', fracture: 'fracture', glass: 'shard', bullet: 'bullet', amputation: 'saw' };
/** told already by the five readings, the pulse and the marks */
const READ = new Set(['bleeding', 'injured', 'hunger', 'thirst', 'fatigue', 'panic', 'lucidity']);
/** the readings: object, name, and the colour each burns in (lit, its top edge) */
const ROWS = [['heart', 'Health', '#e0412e', '#ff9a80'], ['brain', 'Mind', '#b06ad0', '#e6b4ff'], ['food', 'Food', '#d8862c', '#ffc67c'], ['water', 'Water', '#3a94dc', '#a0d8ff'], ['sleep', 'Rest', '#c8b048', '#fff0a4']] as const;
const LW = 128, FX = LW + 5, FW = 140, FH = VIEW.h - 2, RX = FX + FW + 6, RW = VIEW.w - RX, N = LW - 8, SPAN = 2.06;
/** how it stands: what the next hand on it would be for */
const state = (w: Injury, bleed: number): string[] => [bleed > 0.02 ? 'blood' : '', w.infection > 0.15 ? 'germ' : '', w.splinted ? 'splint' : '', w.stitched ? 'stitch' : '', w.bandage ? 'bandage' : ''].filter(Boolean).slice(0, 2);
export function statusPage(): WatchPage {
  /** the health check is up in this window: a wound was pressed */
  let care = false; const view = new HealthView();
  let fig: Figure | null = null, head = 0, ph = 0, turnV = 0, lastX = -999, bad = 0; const trace = new Float32Array(N);
  /** the pulse, drawn as it beats */
  const pulse = (g: Glass, dt: number, x0: number, y0: number, bpm: number, dead: boolean, col: string) => {
    const p = g.p, wrap = (v: number) => ((v % N) + N) % N; let adv = dt * 50; while (adv > 0) { const s = Math.min(1, adv); adv -= s; ph += (s / 50) * bpm / 60; const f = ph % 1, e = dead ? 0 : f < 0.05 ? -0.18 * (f / 0.05) : f < 0.09 ? 1.35 * ((f - 0.05) / 0.04) - 0.18 : f < 0.13 ? 1.17 - 1.75 * ((f - 0.09) / 0.04) : f < 0.18 ? -0.58 * (1 - (f - 0.13) / 0.05) : f > 0.34 && f < 0.5 ? 0.24 * Math.sin((f - 0.34) / 0.16 * Math.PI) : 0; head += s; trace[wrap(Math.floor(head))] = e; }
    const hx = Math.floor(head) % N; let py = 0; for (let i = 0; i < N - 6; i++) { const x = wrap(hx - i), y = Math.round(y0 - trace[x] * 17), k = 1 - i / (N - 6); if (i && x !== N - 1) { p.c.globalAlpha = 0.12 + k * 0.88; const a = Math.min(y, py), b = Math.max(y, py); p.box(x0 + x, a, 1, b - a + 1, i < 3 ? PH.hot : col); } py = y; } p.c.globalAlpha = 1; p.box(x0 + hx - 1, Math.round(y0 - trace[hx] * 17) - 1, 3, 3, PH.hot);
  };
  return {
    note: () => (bad ? `${bad} wound${bad > 1 ? 's' : ''}` : 'No wounds'),
    close() { fig?.dispose(); fig = null; view.close(); care = false; },
    wheel: (d) => care && view.wheel(d),
    draw(g, d, dt) {
      const p = g.p, u = G.local, v = vitals(); if (!u || !v) return; if (care) { view.draw(g, d, dt, u, 0, 0, VIEW.w, VIEW.h, [['Float', () => { const id = view.sel; os_(); setTimeout(() => healthPanel().show(id ?? undefined), 260); }], ['Back', () => { care = false; view.close(); }]]); return; } const t = g.t, body = u.body; fig ??= new Figure(FW - 4, FH - 4, SPAN); fig.mid = 0.95;
      // ---- what it reads
      d.group('Readings', 0, 0, LW, 172); const val = [v.heart, v.mind, v.food, v.water, v.rest];
      ROWS.forEach(([k, name, c, hi], i) => { const y = 17 + i * 30, n = val[i], low = n < 30, up = low && Math.sin(t * 8) > 0; d.pic(k, 19, y + 15, 20, { up: up ? 1 : 0 }); p.text(name, 34, y - 1, W.ink); p.text(String(Math.round(n)), LW - 8, y - 1, low ? '#a01c10' : W.ink, { align: 'r' }); d.meter(33, y + 16, LW - 41, 12, n / 100, low ? (up ? '#ff5a3a' : '#8a1c10') : c, low ? '#ffb09c' : hi); });
      const bpm = (G as unknown as { survival?: { mind?: { bpm?: number } } }).survival?.mind?.bpm ?? 66 + v.panic * 0.7, dead = v.heart <= 0, col = v.panic > 55 || v.heart < 30 ? PH.red : PH.mid;
      d.group('Pulse', 0, 174, LW, FH - 173); d.well(4, 191, LW - 8, FH - 195, 10); pulse(g, dt, 5, 223, bpm, dead, col); p.text(String(Math.round(dead ? 0 : bpm)), LW - 9, 190, col, { align: 'r' });
      // ---- the scanner: a ruled field, the unit on its plate
      d.well(FX, 0, FW, FH, 0); const F = FH - 4, px = F / SPAN; for (let y = 0; y < 2.0; y += 0.1) { const Y = Math.round(2 + F / 2 - (y - fig.mid) * px), big = Math.round(y * 10) % 5 === 0; if (Y < 4 || Y > F) continue; p.box(FX + 14, Y, FW - 28, 1, big ? '#0d3019' : PH.grid); p.box(FX + 3, Y, big ? 9 : 5, 1, big ? PH.dim : PH.line); p.box(FX + FW - (big ? 12 : 8), Y, big ? 9 : 5, 1, big ? PH.dim : PH.line); } for (let x = 1; x < 8; x++) p.box(FX + 14 + (FW - 28) / 8 * x, 3, 1, F - 2, PH.grid);
      for (const [r, c] of [[44, PH.line], [38, PH.dim], [31, PH.line]] as const) for (let a = 0; a < 90; a++) { const an = a / 90 * Math.PI * 2 + t * 0.2; if (r === 38 && a % 6 > 3) continue; p.dot(FX + FW / 2 + Math.cos(an) * r, F - 9 + Math.sin(an) * r * 0.2, c); }
      const all = body.allInjuries().filter((w) => w.heal < 0.92).map((w) => ({ w, b: body.injuryBleed(w) })).sort((m, n) => n.b * 3 + n.w.sev - (m.b * 3 + m.w.sev)), shown = all.slice(0, 4); bad = all.length; const hot = shown.find((q) => 'w' + q.w.id === g.hot);
      const a = g.zone('unit', FX + 4, 4, FW - 8, F, () => { /* a drag turns it round */ }, { snd: '', drag: (x) => { if (lastX > -900) { fig!.yaw += (x - lastX) * 0.02; turnV = (x - lastX) * 0.02; } lastX = x; } }); if (!g.held) { lastX = -999; turnV *= Math.exp(-3 * dt); fig.yaw += turnV * dt * 20; if (a.up < 0.1) fig.yaw += (Math.sin(t * 0.42) * 0.7 - fig.yaw) * Math.min(1, dt * 0.9); }
      fig.sores = all.map((q) => ({ part: q.w.part, k: clamp(0.35 + q.w.sev * 0.8), wet: q.b > 0.02, bad: q.w.infection > 0.15, hot: q === hot })); fig.step(dt, u); if (fig.ready) p.c.drawImage(fig.cv, FX + 2, 2);
      // ---- what is wrong with it
      const ails = (body as unknown as { moodles(h: number): Ail[] }).moodles((u as unknown as { heavyLoad(): number }).heavyLoad?.() ?? 0).filter((m) => !m.good && !READ.has(m.key)).sort((m, n) => n.level - m.level), wn = Math.min(4, shown.length), an = Math.min(ails.length, 5 - Math.max(1, wn)), wh = Math.max(1, wn) * 40 + 20, from = ails.length > an ? Math.floor(t / 3) % ails.length : 0;
      d.group('Wounds', RX, 0, RW, wh); if (!wn) { d.pic('bandage', RX + 20, 36, 20, { dim: true }); p.text('Nothing open', RX + 36, 25, W.dim); }
      shown.forEach(({ w, b }, i) => {
        const y = 17 + i * 40, id = 'w' + w.id, z = g.zone(id, RX + 4, y, RW - 8, 38, () => { care = true; view.sel = w.id; }), on = z.up > 0.4, wet = b > 0.02, rot = w.infection > 0.15; if (on) p.box(RX + 4, y, RW - 8, 38, W.pick); d.slab(RX + 5, y + 1, 36, 36, true, '#1c1a14'); d.pic(CAUSE[w.type] ?? 'blood', RX + 23, y + 19, 32); const ink = on ? W.pickInk : W.ink;
        p.text(PART_NAMES[w.part], RX + 45, y - 1, ink, { max: RW - 52 }); const s = wet ? 'Bleeding' : rot ? 'Infected' : w.bandage ? 'Dressed' : w.stitched ? 'Stitched' : w.splinted ? 'Splinted' : INJURY_INFO[w.type].name; p.text(s, RX + 45, y + 13, wet || rot ? (on ? '#ffb09a' : '#a01c10') : on ? '#bfe8b8' : W.dim, { max: RW - 52 }); d.meter(RX + 45, y + 28, 60, 9, w.sev, wet || rot ? '#e0412e' : '#d8862c', '#ffc0a0'); state(w, b).forEach((k, q) => d.pic(k, RX + 118 + q * 17, y + 30, 16));
        // a line from the sore to its row
        const at = fig!.at(w.part); if (at) { const sx = Math.round(FX + 2 + clamp(at[0], 8, FW - 12)), sy = Math.round(2 + clamp(at[1], 8, FH - 12)), ry = y + 19, kx = FX + FW - 20 + i * 4, c = on ? PH.hot : wet || rot ? PH.red : PH.gold, r = 5 + (on ? 1 : 0); for (const [X, Y, w_, h_] of [[Math.min(sx + r, kx), sy, Math.abs(kx - sx - r) + 1, 1], [kx, Math.min(sy, ry), 1, Math.abs(ry - sy) + 1], [kx, ry, FX + FW - 3 - kx, 1]]) { p.box(X, Y + 1, w_, h_, '#020604'); p.box(X, Y, w_, h_, c); } p.frame(sx - r, sy - r, r * 2 + 1, r * 2 + 1, c); }
      });
      const y0 = wh + 2; d.group('Condition', RX, y0, RW, FH - y0 + 1); if (!ails.length) { d.pic('pills', RX + 20, y0 + 32, 20, { dim: true }); p.text('Fit for work', RX + 36, y0 + 21, W.dim); }
      for (let q = 0; q < an; q++) { const m = ails[(from + q) % ails.length], y = y0 + 17 + q * 29; if (y + 26 > FH) break; d.pic(AIL[m.key] ?? 'bandage', RX + 18, y + 14, 20); p.text(m.name, RX + 33, y + 1, m.level > 2 ? '#a01c10' : W.ink, { max: RW - 40 }); for (let k = 0; k < 4; k++) { d.slab(RX + 33 + k * 19, y + 18, 18, 7, true, k < m.level ? (m.level > 2 ? '#e0412e' : '#d8862c') : PH.bg); } }
    },
  };
}
/** the watch goes down before the health check comes up */
const os_ = () => (G as unknown as { bandos?: { hide(q?: boolean): void } }).bandos?.hide(true);
