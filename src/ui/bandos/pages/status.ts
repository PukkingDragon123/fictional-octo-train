// STATUS: the unit itself, live on the glass in the clothes it has on, every wound marked where it is with what made it and
// how it stands; its five readings, its pulse as it beats, and what ails it.
import { G } from '../../../game/G';
import { Figure } from '../../kit/figure';
import { PART_NAMES, type Injury } from '../../../survival/body';
import { clamp } from '../../kit/feel';
import { INK, type Glass, type WatchPage } from '../glass';

/** which object stands for what ails it */
export const AIL: Record<string, string> = { hunger: 'tin', thirst: 'bottle', fatigue: 'bunk', endurance: 'lungs', panic: 'heart', stress: 'brain', unhappy: 'brain', boredom: 'moon', pain: 'bolt', bleeding: 'blood', injured: 'bandage', sick: 'pills', fever: 'fire', cold: 'cold', hot: 'fire', wet: 'drop', drunk: 'bottle', lucidity: 'brain', corruption: 'hive', heavy: 'crate', stuffed: 'pot', lonely: 'walkie', attack: 'siren' };
interface Ail { key: string; name: string; level: number; good: boolean }
export const vitals = () => { const b = G.local?.body as unknown as Record<string, number> | undefined, v = G.hudBody as unknown as { vit?: { sanityShown?: number } } | undefined; return b ? { heart: Math.max(0, b.health ?? 100), mind: Math.max(0, v?.vit?.sanityShown ?? b.lucidity ?? 100), food: 100 - (b.hunger ?? 0), water: 100 - (b.thirst ?? 0), rest: 100 - (b.fatigue ?? 0), panic: b.panic ?? 0 } : null; };
export const clockText = () => { const h = G.clock?.hours ?? 0; return { day: Math.floor(h / 24) + 1, time: `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}` }; };
/** what made each wound, as an object */
const CAUSE: Record<string, string> = { bruise: 'bruise', scratch: 'claw', laceration: 'gash', deep: 'knife', bite: 'teeth', burn: 'fire', fracture: 'bone', glass: 'shard', bullet: 'bullet', amputation: 'saw' };
/** told already by the five readings, the pulse and the marks */
const READ = new Set(['bleeding', 'injured', 'hunger', 'thirst', 'fatigue', 'panic', 'lucidity']);
const FW = 118, FH = 178, FX = 110, FY = 22, N = 104;
/** how it stands: what the next hand on it would be for */
const state = (w: Injury, bleed: number): string[] => [bleed > 0.02 ? 'blood' : '', w.infection > 0.15 ? 'germ' : '', w.splinted ? 'splint' : '', w.stitched ? 'spool' : '', w.bandage ? 'bandage' : ''].filter(Boolean).slice(0, 2);
export function statusPage(): WatchPage {
  let fig: Figure | null = null, head = 0, ph = 0, turnV = 0; const trace = new Float32Array(N);
  /** the pulse, drawn as it beats */
  const pulse = (g: Glass, dt: number, x0: number, y0: number, bpm: number, dead: boolean, col: string) => {
    const p = g.p, wrap = (v: number) => ((v % N) + N) % N; let adv = dt * 46; while (adv > 0) { const s = Math.min(1, adv); adv -= s; ph += (s / 46) * bpm / 60; const f = ph % 1, e = dead ? 0 : f < 0.05 ? -0.18 * (f / 0.05) : f < 0.09 ? 1.35 * ((f - 0.05) / 0.04) - 0.18 : f < 0.13 ? 1.17 - 1.75 * ((f - 0.09) / 0.04) : f < 0.18 ? -0.58 * (1 - (f - 0.13) / 0.05) : f > 0.34 && f < 0.5 ? 0.24 * Math.sin((f - 0.34) / 0.16 * Math.PI) : 0; head += s; trace[wrap(Math.floor(head))] = e; }
    for (let x = 0; x < N; x += 13) p.box(x0 + x, y0 - 16, 1, 28, '#13242a'); for (let y = -16; y <= 12; y += 7) p.box(x0, y0 + y, N, 1, '#13242a');
    const hx = Math.floor(head) % N; let py = 0; for (let i = 0; i < N - 5; i++) { const x = wrap(hx - i), y = Math.round(y0 - trace[x] * 13), k = 1 - i / (N - 5); if (i && x !== N - 1) { p.c.globalAlpha = 0.15 + k * 0.85; const a = Math.min(y, py), b = Math.max(y, py); p.box(x0 + x, a, 1, b - a + 1, i < 3 ? '#ffffff' : col); } py = y; } p.c.globalAlpha = 1; p.box(x0 + hx - 1, Math.round(y0 - trace[hx] * 13) - 1, 3, 3, '#ffffff');
  };
  return {
    full: true,
    close() { fig?.dispose(); fig = null; },
    draw(g, dt) {
      const p = g.p, u = G.local, v = vitals(); if (!u || !v) return; const t = g.t;
      fig ??= new Figure(FW, FH);
      // five readings down the left
      ([['heart', v.heart], ['brain', v.mind], ['tin', v.food], ['bottle', v.water], ['bunk', v.rest]] as const).forEach(([k, n], i) => {
        const y = 32 + i * 23, low = n < 30, on = !low || Math.sin(t * 9) > -0.3, c = low ? INK.red : n < 60 ? INK.gold : INK.mid; g.ico(k, 16, y, 20, { up: low && on ? 0.5 : 0 });
        p.box(30, y - 4, 52, 9, INK.deep); p.frame(29, y - 5, 54, 11, INK.line); for (let q = 0; q < 13; q++) { const lit = q < Math.ceil((n / 100) * 13); p.box(31 + q * 4, y - 3, 3, 7, lit ? c : '#122228'); if (lit) p.box(31 + q * 4, y - 3, 3, 1, '#ffffff88'); }
        p.text(String(Math.round(n)), 106, y - 9, low ? INK.red : INK.text, { align: 'r', shade: INK.shade });
      });
      const bpm = (G as unknown as { survival?: { mind?: { bpm?: number } } }).survival?.mind?.bpm ?? 66 + v.panic * 0.7, dead = v.heart <= 0, col = v.panic > 55 || v.heart < 30 ? INK.red : INK.mid; pulse(g, dt, 4, 164, bpm, dead, col); p.text(String(Math.round(dead ? 0 : bpm)), 106, 176, col, { align: 'r', shade: INK.shade });
      // the booth it stands in: a scale up the back wall, the plate under its feet
      for (let i = 0; i <= 8; i++) { const y = FY + 8 + i * 20; p.box(FX + 2, y, i % 2 ? 6 : 10, 1, INK.dim); p.box(FX + FW - (i % 2 ? 8 : 12), y, i % 2 ? 6 : 10, 1, INK.dim); if (i < 8) p.box(FX + 14, y, FW - 28, 1, '#101e24'); } p.box(FX + 1, FY + 8, 1, 161, INK.line); p.box(FX + FW - 2, FY + 8, 1, 161, INK.line);
      const cx = FX + FW / 2, fy = FY + FH - 11; for (let j = -7; j <= 7; j++) { const w = Math.round(46 * Math.sqrt(1 - (j * j) / 60)); p.box(cx - w, fy + j, w * 2, 1, Math.abs(j) > 5 ? '#24424c' : '#142a32'); if (Math.abs(j) < 7) { p.box(cx - w, fy + j, 3, 1, INK.dim); p.box(cx + w - 3, fy + j, 3, 1, INK.dim); } }
      const a = g.zone('unit', FX + 18, FY + 6, FW - 36, FH - 12, () => { /* a drag turns it round */ }, { snd: '', drag: (x) => { if (lastX > -900) { fig!.yaw += (x - lastX) * 0.035; turnV = (x - lastX) * 0.035; } lastX = x; } }); if (!g.held) { lastX = -999; turnV *= Math.exp(-3 * dt); fig.yaw += turnV * dt * 20; if (a.up < 0.1) { const home = 0.3 + Math.sin(t * 0.5) * 0.25; fig.yaw += (home - fig.yaw) * Math.min(1, dt * 0.8); } }
      fig.step(dt, u); if (fig.ready) p.c.drawImage(fig.cv, FX, FY);
      // its wounds: the worst first take a place down the right, in the order they stand on the body, so no two lines cross
      const body = u.body, wounds = body.allInjuries().filter((w) => w.heal < 0.92).map((w) => ({ w, b: body.injuryBleed(w), at: fig!.at(w.part) })).filter((q) => q.at).sort((m, n) => n.b * 3 + n.w.sev - (m.b * 3 + m.w.sev)).slice(0, 6).sort((m, n) => m.at![1] - n.at![1]), nW = wounds.length, gap = Math.min(28, 146 / Math.max(1, nW)); let told = '';
      wounds.forEach(({ w, b, at }, i) => {
        const sx = FX + at![0], sy = FY + at![1], ry = 42 + i * gap + (nW < 4 ? 8 : 0), rx = 240, id = 'w' + w.id, z = g.zone(id, rx - 6, ry - gap / 2, 100, gap, () => { /* told below */ }), hot = z.up > 0.5, bad = b > 0.02 || w.infection > 0.3, c = hot ? INK.hot : bad ? INK.red : INK.gold, beat = b > 0.02 ? 0.5 + 0.5 * Math.sin(t * 7) : 0; if (hot) told = id;
        const n = wounds.length, kx = rx - 7 - (ry < sy ? n - i : i) * 4; p.line(Math.round(sx) + 4, Math.round(sy), kx, Math.round(sy), INK.shade); p.box(Math.min(sx + 4, kx), sy, Math.abs(kx - sx - 4), 1, c); p.box(kx, Math.min(sy, ry), 1, Math.abs(ry - sy) + 1, c); p.box(kx, ry, rx - 3 - kx, 1, c);
        const r = 3 + Math.round(beat * 2) + (hot ? 1 : 0); p.frame(sx - r - 1, sy - r - 1, r * 2 + 3, r * 2 + 3, INK.shade, 2); p.frame(sx - r, sy - r, r * 2 + 1, r * 2 + 1, c, 2); p.box(sx - 1, sy - 1, 3, 3, '#ffffff');
        g.ico(CAUSE[w.type] ?? 'blood', rx + 10, ry, 20, { up: z.up, hit: z.hit, spin: hot }); state(w, b).forEach((k, q) => g.ico(k, rx + 34 + q * 21, ry, 20, { up: k === 'blood' ? beat : 0 })); const left = clamp(1 - w.heal); for (let q = 0; q < 5; q++) p.box(rx + 80 + q * 4, ry + 4 - q * 2, 3, 3 + q * 2, q < Math.ceil(w.sev * 5) ? c : '#1a2c33'); if (left < 0.5) p.box(rx + 80, ry + 9, Math.round(19 * (1 - left)), 1, INK.mid);
      });
      // what else ails it, along the foot of the glass
      const ails = ((u.body as unknown as { moodles(h: number): Ail[] }).moodles((u as unknown as { heavyLoad(): number }).heavyLoad?.() ?? 0)).filter((m) => !m.good && !READ.has(m.key)).sort((m, n) => n.level - m.level); let x = 250; const seen = new Set<string>();
      if (told) { const w = wounds.find((q) => 'w' + q.w.id === told)!.w; p.text(PART_NAMES[w.part], 334, 183, INK.hot, { align: 'r', shade: INK.shade }); }
      else for (const m of ails) { const k = AIL[m.key] ?? 'bandage'; if (seen.has(k) || seen.size > 3) continue; seen.add(k); g.ico(k, x, 191, 20, { up: m.level > 2 ? 0.5 + 0.5 * Math.sin(t * 6) : 0 }); x += 24; }
    },
  };
}
let lastX = -999;
