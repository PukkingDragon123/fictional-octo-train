// STATUS: the unit's own face, how it is, and its pulse running across the glass.
import { G } from '../../../game/G';
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../../entities/portrait';
import { bodyCanvas, BODY_W, BODY_H } from '../../moodles';
import { dollars } from '../../../game/economy/money';
import { researchPoints } from '../../../game/research';
import { INK, type WatchPage } from '../glass';

/** which object stands for what ails it */
export const AIL: Record<string, string> = { hunger: 'tin', thirst: 'bottle', fatigue: 'bunk', endurance: 'lungs', panic: 'heart', stress: 'brain', unhappy: 'brain', boredom: 'moon', pain: 'bolt', bleeding: 'blood', injured: 'bandage', sick: 'pills', fever: 'fire', cold: 'cold', hot: 'fire', wet: 'drop', drunk: 'bottle', lucidity: 'brain', corruption: 'hive', heavy: 'crate', stuffed: 'pot', lonely: 'walkie', attack: 'siren' };
interface Ail { key: string; name: string; level: number; good: boolean }
export const vitals = () => { const b = G.local?.body as unknown as Record<string, number> | undefined, v = G.hudBody as unknown as { vit?: { sanityShown?: number } } | undefined; return b ? { heart: Math.max(0, b.health ?? 100), mind: Math.max(0, v?.vit?.sanityShown ?? b.lucidity ?? 100), food: 100 - (b.hunger ?? 0), water: 100 - (b.thirst ?? 0), rest: 100 - (b.fatigue ?? 0), panic: b.panic ?? 0 } : null; };
export const clockText = () => { const h = G.clock?.hours ?? 0; return { day: Math.floor(h / 24) + 1, time: `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}` }; };
type Unit = NonNullable<typeof G.local>;
const faceOf = (u: Unit): PortraitOpts => ({ app: u.app, outfit: (u as unknown as { outfit?: PortraitOpts['outfit'] }).outfit, key: 'me' + u.name, frame: 'bust', light: 'flash', bg: null, ink: true, yaw: 0.3, w: 78, h: 90 });
/** have the unit's face ready before the watch is first looked at; now = the arm is on its way up, so it is made this moment */
export function warmFace(now = false) { const u = G.local; if (!u) return; const o = faceOf(u); if (now) portraitCanvas(o); else if (!portraitReady(o)) portraitLater(o, () => { portraitCanvas(o); }); }
export function statusPage(): WatchPage {
  let sil: HTMLCanvasElement | null = null, silT = 0; const trace = new Float32Array(244).fill(0); let head = 0, ph = 0;
  return {
    draw(g, dt) {
      const p = g.p, u = G.local, v = vitals(); if (!u || !v) return;
      // its face, lit by its own lamp
      p.box(4, 4, 78, 92, '#142a1c'); for (let y = 6; y < 96; y += 4) p.box(5, y, 76, 1, '#17321f');
      const o = faceOf(u);
      if (portraitReady(o)) p.c.drawImage(portraitCanvas(o), 4, 6); else portraitLater(o, () => { /* drawn next time */ });
      p.frame(3, 3, 80, 94, INK.line, 3); p.box(3, 96, 80, 1, INK.dim);
      p.text(u.name.split(' ')[0], 43, 98, INK.text, { align: 'c', max: 84, shade: INK.shade });
      // its body: what is hurt burns
      silT -= dt; if (silT <= 0 || !sil) { silT = 0.25; sil = toCv(bodyCanvas(u.body, g.t).data as unknown as ArrayLike<number>); }
      if (sil) p.img(sil, 92, 6);
      // five readings
      ([['heart', v.heart], ['brain', v.mind], ['tin', v.food], ['bottle', v.water], ['bunk', v.rest]] as const).forEach(([k, n], i) => {
        const y = 14 + i * 21, low = n < 30, on = !low || Math.sin(g.t * 9) > -0.3; g.ico(k, 150, y, 20, { up: low && on ? 0.5 : 0 });
        p.text(String(Math.round(n)), 190, y - 9, low ? INK.red : INK.text, { align: 'r', shade: INK.shade }); g.bar(196, y - 2, 50, n / 100, low ? INK.red : n < 60 ? INK.gold : INK.mid);
      });
      // the pulse, drawn as it beats
      const bpm = (G as unknown as { survival?: { mind?: { bpm?: number } } }).survival?.mind?.bpm ?? 66 + v.panic * 0.7; const dead = v.heart <= 0;
      const speed = 62; let adv = dt * speed; while (adv > 0) { const s = Math.min(1, adv); adv -= s; ph += (s / speed) * bpm / 60; const f = ph % 1, e = dead ? 0 : f < 0.05 ? -0.18 * (f / 0.05) : f < 0.09 ? 1.35 * ((f - 0.05) / 0.04) - 0.18 : f < 0.13 ? 1.17 - 1.75 * ((f - 0.09) / 0.04) : f < 0.18 ? -0.58 * (1 - (f - 0.13) / 0.05) : f > 0.34 && f < 0.5 ? 0.24 * Math.sin((f - 0.34) / 0.16 * Math.PI) : 0; head += s; trace[Math.floor(head) % 244] = e; }
      const col = v.panic > 55 || v.heart < 30 ? INK.red : INK.mid, hx = Math.floor(head) % 244; for (let x = 0; x < 244; x += 12) p.box(4 + x, 118, 1, 30, '#0f2416'); p.box(4, 133, 244, 1, '#0f2416');
      let py = 0; for (let i = 0; i < 238; i++) { const x = (hx - i + 488) % 244, y = Math.round(137 - trace[x] * 15), k = 1 - i / 238; if (i && x !== 243) { p.c.globalAlpha = 0.12 + k * 0.88; const a = Math.min(y, py), b = Math.max(y, py); p.box(4 + x, a, 1, b - a + 1, i < 4 ? '#ffffff' : col); } py = y; } p.c.globalAlpha = 1; p.box(3 + hx, Math.round(137 - trace[hx] * 15) - 1, 3, 3, '#ffffff');
      p.text(String(Math.round(dead ? 0 : bpm)), 248, 113, col, { align: 'r', shade: INK.shade });
      // what ails it, worst first; or what it has
      const ails = ((u.body as unknown as { moodles(h: number): Ail[] }).moodles((u as unknown as { heavyLoad(): number }).heavyLoad?.() ?? 0)).filter((m) => !m.good).sort((a, b) => b.level - a.level).slice(0, 5); let x = 16;
      const seen = new Set<string>(); for (const m of ails) { const k = AIL[m.key] ?? 'bandage'; if (seen.has(k)) continue; seen.add(k); if (m.level > 2) g.halo(x, 174, 12, INK.red, 0.6 + 0.4 * Math.sin(g.t * 6)); g.ico(k, x, 163, 20, { up: m.level > 2 ? 0.5 + 0.5 * Math.sin(g.t * 6) : 0 }); x += 26; }
      p.text('$' + dollars().toLocaleString('en-GB'), 190, 155, INK.gold, { align: 'r', shade: INK.shade }); g.ico('flask', 204, 163, 20); p.text(String(researchPoints()), 217, 155, INK.text, { shade: INK.shade });
      const c = clockText(); p.text(c.time, 135, 98, INK.dim, { align: 'r' });
    },
  };
}
function toCv(d: ArrayLike<number>): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = BODY_W; c.height = BODY_H; const x = c.getContext('2d')!, im = x.createImageData(BODY_W, BODY_H); im.data.set(d); x.putImageData(im, 0, 0); return c; }
