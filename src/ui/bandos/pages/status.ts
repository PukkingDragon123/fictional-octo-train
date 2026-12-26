// STATUS: the unit in the scanner, live, in the clothes it has on: it turns slowly while the light runs over it and the view
// slides from wound to wound, each burning on the body where it is, with what made it and how it stands beside it. Down the
// left its five readings and its pulse as it beats; at the lower right whatever else ails it.
import { G } from '../../../game/G';
import { Figure } from '../../kit/figure';
import { PART_NAMES, type Injury } from '../../../survival/body';
import { clamp, damp, motion } from '../../kit/feel';
import { INK, type Glass, type WatchPage } from '../glass';

/** which object stands for what ails it: no two alike */
const AIL: Record<string, string> = { hunger: 'food', thirst: 'water', fatigue: 'sleep', endurance: 'lungs', panic: 'heart', stress: 'gauge', unhappy: 'wilt', boredom: 'hourglass', pain: 'bolt', bleeding: 'blood', injured: 'bandage', sick: 'pills', fever: 'thermo', cold: 'cold', hot: 'sun', wet: 'cloud', drunk: 'ale', lucidity: 'brain', corruption: 'crystal', heavy: 'weight', stuffed: 'pot', lonely: 'walkie', attack: 'siren' };
interface Ail { key: string; name: string; level: number; good: boolean }
const vitals = () => { const b = G.local?.body as unknown as Record<string, number> | undefined, v = G.hudBody as unknown as { vit?: { sanityShown?: number } } | undefined; return b ? { heart: Math.max(0, b.health ?? 100), mind: Math.max(0, v?.vit?.sanityShown ?? b.lucidity ?? 100), food: 100 - (b.hunger ?? 0), water: 100 - (b.thirst ?? 0), rest: 100 - (b.fatigue ?? 0), panic: b.panic ?? 0 } : null; };
export const clockText = () => { const h = G.clock?.hours ?? 0; return { day: Math.floor(h / 24) + 1, time: `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}` }; };
/** what made each wound, as an object */
const CAUSE: Record<string, string> = { bruise: 'bruise', scratch: 'claw', laceration: 'razor', deep: 'dagger', bite: 'teeth', burn: 'fire', fracture: 'fracture', glass: 'shard', bullet: 'bullet', amputation: 'saw' };
/** told already by the five readings, the pulse and the marks */
const READ = new Set(['bleeding', 'injured', 'hunger', 'thirst', 'fatigue', 'panic', 'lucidity']);
/** the readings: their object, and the colour each burns in (lit, its top edge, its foot) */
const ROWS = [['heart', '#e8483a', '#ff9a86', '#8a1c18'], ['brain', '#d878a8', '#ffc0dc', '#7c3458'], ['food', '#e08a34', '#ffc884', '#84420f'], ['water', '#3c9ce4', '#a4dcff', '#17508a'], ['sleep', '#d8bc58', '#fff0b0', '#7a6420']] as const;
const FW = 136, FH = 183, FX = 110, FY = 19, N = 102, HOME = 1.2, SPAN = 1.1;
/** how it stands: what the next hand on it would be for */
const state = (w: Injury, bleed: number): string[] => [bleed > 0.02 ? 'blood' : '', w.infection > 0.15 ? 'germ' : '', w.splinted ? 'splint' : '', w.stitched ? 'stitch' : '', w.bandage ? 'bandage' : ''].filter(Boolean).slice(0, 2);
export function statusPage(): WatchPage {
  let fig: Figure | null = null, head = 0, ph = 0, turnV = 0, lastX = -999, look = HOME, turn = 0, tick = 0; const trace = new Float32Array(N);
  /** the pulse, drawn as it beats */
  const pulse = (g: Glass, dt: number, x0: number, y0: number, bpm: number, dead: boolean, col: string) => {
    const p = g.p, wrap = (v: number) => ((v % N) + N) % N; let adv = dt * 46; while (adv > 0) { const s = Math.min(1, adv); adv -= s; ph += (s / 46) * bpm / 60; const f = ph % 1, e = dead ? 0 : f < 0.05 ? -0.18 * (f / 0.05) : f < 0.09 ? 1.35 * ((f - 0.05) / 0.04) - 0.18 : f < 0.13 ? 1.17 - 1.75 * ((f - 0.09) / 0.04) : f < 0.18 ? -0.58 * (1 - (f - 0.13) / 0.05) : f > 0.34 && f < 0.5 ? 0.24 * Math.sin((f - 0.34) / 0.16 * Math.PI) : 0; head += s; trace[wrap(Math.floor(head))] = e; }
    const hx = Math.floor(head) % N; let py = 0; for (let i = 0; i < N - 5; i++) { const x = wrap(hx - i), y = Math.round(y0 - trace[x] * 11), k = 1 - i / (N - 5); if (i && x !== N - 1) { p.c.globalAlpha = 0.12 + k * 0.88; const a = Math.min(y, py), b = Math.max(y, py); p.box(x0 + x, a, 1, b - a + 1, i < 3 ? '#ffffff' : col); } py = y; } p.c.globalAlpha = 1; p.box(x0 + hx - 1, Math.round(y0 - trace[hx] * 11) - 1, 3, 3, '#ffffff');
  };
  return {
    full: true,
    open() { look = HOME; turn = 0; tick = 0; },
    close() { fig?.dispose(); fig = null; },
    draw(g, dt) {
      const p = g.p, u = G.local, v = vitals(); if (!u || !v) return; const t = g.t, body = u.body; fig ??= new Figure(FW, FH, SPAN);
      // the scanner's bed behind it: a grid that falls away, two rails with a scale that runs as the view slides
      const px = FH / SPAN; p.box(FX, FY, FW, FH, '#070d10'); for (let y = -1.2; y < 3.2; y += 0.1) { const Y = Math.round(FY + FH / 2 - (y - look) * px), big = Math.round(y * 10) % 5 === 0; if (Y < FY + 2 || Y > FY + FH - 2) continue; p.box(FX + 12, Y, FW - 24, 1, big ? '#12242b' : '#0b161b'); p.box(FX + 2, Y, big ? 8 : 4, 1, big ? INK.dim : INK.line); p.box(FX + FW - (big ? 10 : 6), Y, big ? 8 : 4, 1, big ? INK.dim : INK.line); } for (let x = 1; x < 7; x++) p.box(FX + (FW / 7) * x, FY, 1, FH, '#0b161b'); p.box(FX, FY, 1, FH, INK.line); p.box(FX + FW - 1, FY, 1, FH, INK.line);
      // its wounds, the worst first
      const all = body.allInjuries().filter((w) => w.heal < 0.92).map((w) => ({ w, b: body.injuryBleed(w), h: fig!.height(w.part) })).sort((m, n) => n.b * 3 + n.w.sev - (m.b * 3 + m.w.sev)), shown = all.slice(0, 4).sort((m, n) => n.h - m.h);
      // where it looks: at the wound under the finger, else from its face down to each one out of sight and back
      const hot = shown.find((q) => 'w' + q.w.id === g.hot), low = shown.filter((q) => q.h < HOME - SPAN * 0.42); tick += dt; if (hot) tick = 0; else if (tick > (turn ? 3.4 : 5.5)) { tick = 0; turn = low.length ? (turn + 1) % (low.length + 1) : 0; } const to = hot ? hot.h : turn && low[turn - 1] ? low[turn - 1].h : HOME; look = damp(look, clamp(to, 0.45, HOME), motion() > 0.2 ? 3.2 : 30, dt); fig.mid = look;
      const a = g.zone('unit', FX + 12, FY + 4, FW - 24, FH - 8, () => { /* a drag turns it round */ }, { snd: '', drag: (x) => { if (lastX > -900) { fig!.yaw += (x - lastX) * 0.03; turnV = (x - lastX) * 0.03; } lastX = x; } }); if (!g.held) { lastX = -999; turnV *= Math.exp(-3 * dt); fig.yaw += turnV * dt * 20; if (a.up < 0.1) { const home = Math.sin(t * 0.42) * 0.62; fig.yaw += (home - fig.yaw) * Math.min(1, dt * 0.9); } }
      fig.sores = all.map((q) => ({ part: q.w.part, k: clamp(0.35 + q.w.sev * 0.8), wet: q.b > 0.02, bad: q.w.infection > 0.15, hot: q === hot })); fig.step(dt, u); if (fig.ready) p.c.drawImage(fig.cv, FX, FY);
      // each one's place down the right
      const X0 = FX + FW + 4; let told = '';
      shown.forEach(({ w, b }, i) => {
        const at = fig!.at(w.part) ?? [FW / 2, FH / 2], sx = Math.round(FX + clamp(at[0], 10, FW - 10)), out = at[1] < 6 || at[1] > FH - 6, sy = Math.round(FY + clamp(at[1], 6, FH - 6)), ry = 37 + i * 34, id = 'w' + w.id, z = g.zone(id, X0 - 4, ry - 17, PWR - X0, 34, () => { /* the look goes there */ }), on = z.up > 0.5, bad = b > 0.02 || w.infection > 0.3, c = on ? INK.hot : bad ? INK.red : INK.gold, beat = b > 0.02 ? 0.5 + 0.5 * Math.sin(t * 7) : 0; if (on) told = PART_NAMES[w.part];
        const kx = X0 - 7 - (ry < sy ? shown.length - i : i + 1) * 4, L = (x: number, y: number, W: number, H: number) => { p.box(x - 1, y - 1, W + 2, H + 2, INK.shade); p.box(x, y, W, H, c); }; L(Math.min(sx + 6, kx), sy, Math.abs(kx - sx - 6) + 1, 1); L(kx, Math.min(sy, ry), 1, Math.abs(ry - sy) + 1); L(kx, ry, X0 - 2 - kx, 1);
        if (out) { const d = at[1] < 6 ? -1 : 1; for (let q = 0; q < 4; q++) p.box(sx - 3 + q, sy + d * q, 7 - q * 2, 1, c); } else { const r = 5 + Math.round(beat * 2) + (on ? 1 : 0); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.box(sx + dx * r - (dx > 0 ? 2 : 0), sy + dy * r, 3, 1, c); p.box(sx + dx * r, sy + dy * r - (dy > 0 ? 2 : 0), 1, 3, c); } }
        g.ico(CAUSE[w.type] ?? 'blood', X0 + 16, ry, 32, { up: z.up, hit: z.hit, spin: on }); state(w, b).forEach((k, q) => g.ico(k, X0 + 45 + q * 20, ry - 4, 20, { up: k === 'blood' ? beat : 0 }));
        // how deep it goes, and how far it has closed
        const n = Math.ceil(w.sev * 5), bx = X0 + 35, by = ry + 11; for (let q = 0; q < 5; q++) { p.box(bx + q * 9, by, 8, 4, INK.shade); p.box(bx + q * 9, by, 7, 3, q < n ? c : '#15262c'); if (q < n) p.box(bx + q * 9, by, 7, 1, '#ffffff66'); } if (w.heal > 0.08) p.box(bx, by + 5, Math.round(43 * w.heal), 1, '#7fe08a');
      });
      if (told) { p.box(FX + 2, FY + FH - 19, FW - 4, 17, '#070d10'); p.text(told, FX + FW / 2, FY + FH - 20, INK.hot, { align: 'c', shade: INK.shade }); }
      // what else ails it
      const seen = new Set<string>(), ails = (body as unknown as { moodles(h: number): Ail[] }).moodles((u as unknown as { heavyLoad(): number }).heavyLoad?.() ?? 0).filter((m) => !m.good && !READ.has(m.key)).sort((m, n) => n.level - m.level).filter((m) => { const k = AIL[m.key] ?? 'bandage'; return !seen.has(k) && !!seen.add(k); }), from = ails.length > 3 ? Math.floor(t / 3) % ails.length : 0, y1 = shown.length > 3 ? 188 : 184;
      if (shown.length < 4 || ails.length) for (let q = 0; q < Math.min(3, ails.length); q++) { const m = ails[(from + q) % ails.length], x = X0 + 14 + q * 31; g.ico(AIL[m.key] ?? 'bandage', x, y1 - 3, shown.length > 3 ? 20 : 32, { up: m.level > 2 ? 0.5 + 0.5 * Math.sin(t * 6 + q) : 0 }); if (shown.length < 4) for (let k = 0; k < 4; k++) p.box(x - 11 + k * 6, 200, 5, 2, k < m.level ? (m.level > 2 ? INK.red : INK.gold) : '#15262c'); }
      // the five readings, each in its own colour in one machined gauge
      const val = [v.heart, v.mind, v.food, v.water, v.rest]; ROWS.forEach(([k, c, hi, lo], i) => { const y = 36 + i * 31, n = val[i], low_ = n < 30, up = low_ ? 0.5 + 0.5 * Math.sin(t * 9) : 0; g.ico(k, 17, y, 32, { up }); g.gauge(36, y - 6, 45, n / 100, low_ && up < 0.3 ? '#5a1410' : low_ ? INK.red : c, low_ ? '#ffb09c' : hi, low_ ? '#7a1610' : lo); p.text(String(Math.round(n)), 108, y - 10, low_ ? INK.red : INK.text, { align: 'r', shade: INK.shade }); });
      // and its pulse
      const bpm = (G as unknown as { survival?: { mind?: { bpm?: number } } }).survival?.mind?.bpm ?? 66 + v.panic * 0.7, dead = v.heart <= 0, col = v.panic > 55 || v.heart < 30 ? INK.red : '#6ee0a0'; pulse(g, dt, 4, 190, bpm, dead, col); p.text(String(Math.round(dead ? 0 : bpm)), 108, 186, col, { align: 'r', shade: INK.shade });
    },
  };
}
/** the right edge of the glass */
const PWR = 340;
