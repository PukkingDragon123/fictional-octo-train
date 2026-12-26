// TASKS: one list of goals (docs/CORE_LOOP.md): the skill tree's deeds within reach and the jobs people in here offer.
// On the left what there is, on the right the one picked: what it asks, how far it is, what it pays. The compass follows it.
import { G } from '../../../game/G';
import { activeQuests, claimable, progressOf, tracked, track, type QuestCell } from '../../../game/archive';
import type { QuestRuntime, QView } from '../../../missions/questRuntime';
import { trackQuest } from '../../broadcast/notices';
import { deedIcon, stepIcon } from '../../goalIcons';
import { snd } from '../../kit/feel';
import { INK, type WatchPage } from '../glass';

const Q = () => G.missions?.quests as QuestRuntime | undefined, clean = (s: string) => s.replace(/\s*\([^)]*\)/g, '').trim();
interface Goal { id: string; icon: string; title: string; done: number; ready: boolean; offer: boolean; cell?: QuestCell; job?: QView }
export function goals(): Goal[] {
  const out: Goal[] = [], q = Q();
  for (const v of q ? [...q.list('active'), ...q.list('offers')] : []) { const req = v.objectives.filter((o) => !o.optional), d = req.length ? req.reduce((a, o) => a + (o.done ? 1 : Math.min(1, o.prog)), 0) / req.length : 0; out.push({ id: 'j' + v.key, icon: v.status === 'new' ? 'phone' : stepIcon((v.objectives.find((o) => !o.done) ?? v.objectives[0])?.text ?? v.title), title: v.title, done: d, ready: v.status === 'ready', offer: v.status === 'new', job: v }); }
  const seen = new Set<string>(); for (const c of [...claimable(), ...activeQuests()]) { if (seen.has(c.id) || c.kind !== 'quest') continue; seen.add(c.id); const p = progressOf(c.id); out.push({ id: 'c' + c.id, icon: deedIcon(c.deed), title: c.title, done: Math.min(1, p.n / Math.max(1, p.goal)), ready: p.done, offer: false, cell: c }); }
  return out;
}
export function tasksPage(): WatchPage {
  let sel = '', top = 0, list: Goal[] = [], t = 1; const ROWS = 6;
  const pick = (d: number) => { const i = Math.max(0, Math.min(list.length - 1, list.findIndex((v) => v.id === sel) + d)); if (list[i] && list[i].id !== sel) { sel = list[i].id; snd('notch'); } top = Math.max(0, Math.min(Math.max(0, list.length - ROWS), i < top ? i : i >= top + ROWS ? i - ROWS + 1 : top)); };
  return {
    open() { t = 1; }, wheel(d) { pick(Math.sign(d)); return true; },
    draw(g, dt) {
      const p = g.p; t += dt; if (t > 0.5) { t = 0; list = goals(); if (!list.some((v) => v.id === sel)) { const c = tracked(), f = Q()?.focus?.(); sel = list.find((v) => (f && v.id === 'j' + f) || (c && v.id === 'c' + c.id))?.id ?? list[0]?.id ?? ''; pick(0); } }
      p.box(126, 0, 1, 180, INK.line); p.box(127, 0, 125, 180, '#08130c');
      list.slice(top, top + ROWS).forEach((v, i) => {
        const y = i * 30, on = v.id === sel, a = g.zone(v.id, 0, y, 126, 30, () => { sel = v.id; }); if (on) { p.box(0, y, 127, 29, '#143a20'); p.box(0, y, 2, 29, INK.gold); }
        g.ico(v.icon, 15, y + 14, 20, { up: Math.max(a.up, on ? 0.6 : 0), hit: a.hit }); p.text(v.title, 28, y + 2, v.ready ? INK.hot : on || a.up > 0.4 ? INK.text : INK.mid, { max: 95, shade: INK.shade });
        if (v.offer) p.text('NEW', 29, y + 19, Math.sin(g.t * 5) > 0 ? INK.hot : INK.dim, { size: 7 }); else g.bar(29, y + 20, 90, v.done, v.ready ? INK.hot : INK.mid, 5);
      });
      if (list.length > ROWS) { const h = 180 * ROWS / list.length; p.box(124, Math.round(top / list.length * 180), 2, Math.round(h), INK.dim); }
      const v = list.find((x) => x.id === sel); if (!v) { g.ico('clipboard', 188, 84, 72); return; }
      g.halo(188, 57, 30, INK.dim, 1); g.ico(v.icon, 188, 32, 48, { spin: true }); p.text(v.title, 189, 62, v.ready ? INK.hot : INK.gold, { align: 'c', max: 122, shade: INK.shade });
      let y = 80; const line = v.cell ? v.cell.line : v.job ? clean((v.job.objectives.find((o) => !o.done && !o.optional) ?? v.job.objectives[0])?.text ?? '') : '';
      y += p.para(line, 132, y, 116, INK.text, { lines: 4, lead: 13 }).slice(0, 4).length * 13 + 3;
      const pr = v.cell ? progressOf(v.cell.id) : null; if (pr && pr.goal > 1) { p.text(`${Math.min(pr.n, pr.goal)}/${pr.goal}`, 246, 3, INK.text, { align: 'r', shade: INK.shade }); }
      const cash = v.cell?.reward.cash ?? Number(/\$\s*([\d,]+)/.exec(v.job?.rewardText ?? '')?.[1]?.replace(/,/g, '') ?? 0), rp = v.cell?.reward.rp ?? Number(/(\d+)\s*(?:RP|research)/i.exec(v.job?.rewardText ?? '')?.[1] ?? 0);
      let x = 131; const ky = 152; if (cash) { g.ico('coin', x + 10, ky - 1, 20); x += 23; x += p.text(String(cash), x, ky - 9, INK.gold, { shade: INK.shade }) + 7; } if (rp) { g.ico('flask', x + 10, ky - 1, 20); x += 23; p.text(String(rp), x, ky - 9, INK.text, { shade: INK.shade }); }
      const act = (k: 'accept' | 'decline' | 'pay' | 'abandon') => { if (v.job && Q()?.request(v.job.key, k)) snd('no'); t = 1; };
      if (v.job?.status === 'new') { g.key('yes', 'play', '', 204, 154, () => act('accept'), { size: 32, snd: 'ok' }); g.key('no', 'back', '', 236, 154, () => act('decline'), { size: 20, snd: 'back' }); }
      else if (v.job?.status === 'ready') g.key('pay', 'coin', '', 228, 154, () => act('pay'), { size: 32, snd: 'ok' });
      else { const on = v.cell ? tracked()?.id === v.cell.id : Q()?.focus?.() === v.job?.key; g.key('track', 'compass', '', 230, 154, () => { if (v.cell) track(on ? null : v.cell.id); else trackQuest(on ? null : v.job!.key); }, { size: 32, on, snd: 'switch' }); }
    },
  };
}
