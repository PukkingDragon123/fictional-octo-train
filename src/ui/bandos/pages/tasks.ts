// TASKS: one list of goals (docs/CORE_LOOP.md): the skill tree's deeds within reach and the jobs people in here offer.
// On the left what there is, on the right the one picked: what it asks, how far it is, what it pays, and buttons for it.
import { G } from '../../../game/G';
import { activeQuests, claimable, progressOf, tracked, track, type QuestCell } from '../../../game/archive';
import type { QuestRuntime, QView } from '../../../missions/questRuntime';
import { trackQuest } from '../../broadcast/notices';
import { deedIcon, stepIcon } from '../../goalIcons';
import { snd } from '../../kit/feel';
import type { WatchPage } from '../glass';
import { VIEW, W } from '../look';

const Q = () => G.missions?.quests as QuestRuntime | undefined, clean = (s: string) => s.replace(/\s*\([^)]*\)/g, '').trim();
interface Goal { id: string; icon: string; title: string; done: number; ready: boolean; offer: boolean; cell?: QuestCell; job?: QView }
export function goals(): Goal[] {
  const out: Goal[] = [], q = Q();
  for (const v of q ? [...q.list('active'), ...q.list('offers')] : []) { const req = v.objectives.filter((o) => !o.optional), d = req.length ? req.reduce((a, o) => a + (o.done ? 1 : Math.min(1, o.prog)), 0) / req.length : 0; out.push({ id: 'j' + v.key, icon: v.status === 'new' ? 'phone' : stepIcon((v.objectives.find((o) => !o.done) ?? v.objectives[0])?.text ?? v.title), title: v.title, done: d, ready: v.status === 'ready', offer: v.status === 'new', job: v }); }
  const seen = new Set<string>(); for (const c of [...claimable(), ...activeQuests()]) { if (seen.has(c.id) || c.kind !== 'quest') continue; seen.add(c.id); const p = progressOf(c.id); out.push({ id: 'c' + c.id, icon: deedIcon(c.deed), title: c.title, done: Math.min(1, p.n / Math.max(1, p.goal)), ready: p.done, offer: false, cell: c }); }
  return out;
}
const LW = 216, H = VIEW.h - 2, RX = LW + 8, RW = VIEW.w - RX, ROWS = 7, RH = 34;
export function tasksPage(): WatchPage {
  let sel = '', top = 0, list: Goal[] = [], t = 1;
  const pick = (d: number) => { const i = Math.max(0, Math.min(list.length - 1, list.findIndex((v) => v.id === sel) + d)); if (list[i] && list[i].id !== sel) { sel = list[i].id; snd('notch'); } top = Math.max(0, Math.min(Math.max(0, list.length - ROWS), i < top ? i : i >= top + ROWS ? i - ROWS + 1 : top)); };
  return {
    note: () => { const n = list.filter((v) => v.ready).length; return n ? `${n} to collect` : `${list.length} open`; },
    open() { t = 1; }, wheel(d) { pick(Math.sign(d)); return true; }, key(c) { if (c === 'ArrowDown' || c === 'ArrowUp') { pick(c === 'ArrowDown' ? 1 : -1); return true; } return false; },
    draw(g, d, dt) {
      const p = g.p; t += dt; if (t > 0.5) { t = 0; list = goals(); if (!list.some((v) => v.id === sel)) { const c = tracked(), f = Q()?.focus?.(); sel = list.find((v) => (f && v.id === 'j' + f) || (c && v.id === 'c' + c.id))?.id ?? list[0]?.id ?? ''; pick(0); } }
      d.sheet(0, 0, LW - 14, H); d.scroll(LW - 14, 0, H, top, ROWS, list.length, (n) => { top = Math.max(0, Math.min(Math.max(0, list.length - ROWS), top + n)); });
      list.slice(top, top + ROWS).forEach((v, i) => {
        const y = 3 + i * RH, on = v.id === sel, r = d.row(v.id, 2, y, LW - 18, RH, on, () => { sel = v.id; }); if (!on) p.box(4, y + RH - 1, LW - 22, 1, W.rule); d.pic(v.icon, 18, y + 16, 20, { spin: on }); p.text(v.title, 33, y - 1, r.ink, { max: LW - 54 });
        if (v.offer || v.ready) p.text(v.offer ? 'New offer' : 'Done. Collect it', 33, y + 14, on ? '#ffe08a' : v.ready ? '#1c6a34' : '#9a3c10'); else d.meter(33, y + 18, LW - 86, 11, v.done, '#3fae66', '#a4ffbe');
        if (!v.offer && !v.ready) p.text(Math.round(v.done * 100) + '%', LW - 19, y + 14, on ? r.ink : W.dim, { align: 'r' });
      });
      const v = list.find((x) => x.id === sel); if (!v) { p.text('Nothing to do yet', RX + 8, 20, W.dim); return; }
      // the one picked
      d.slab(RX, 0, 58, 58, true, '#1c1a14'); d.pic(v.icon, RX + 29, 29, 48, { spin: true }); p.para(v.title, RX + 66, 0, RW - 68, W.ink, { lines: 2, lead: 15 }); const pr = v.cell ? progressOf(v.cell.id) : null, multi = pr && pr.goal > 1; d.meter(RX + 66, 40, RW - 66 - (multi ? 44 : 0), 14, v.done, v.ready ? '#ffc14a' : '#3fae66', '#e6ffe6'); if (multi) p.text(`${Math.min(pr.n, pr.goal)}/${pr.goal}`, RX + RW - 2, 37, W.ink, { align: 'r' });
      d.sheet(RX, 66, RW, 98); if (v.cell) p.para(v.cell.line, RX + 8, 70, RW - 16, W.ink, { lines: 6, lead: 15 }); else if (v.job) { let y = 70; for (const o of v.job.objectives.slice(0, 5)) { const L = p.para(clean(o.text), RX + 26, y, RW - 34, null); if (y + L.length * 14 > 162) break; d.slab(RX + 8, y + 4, 12, 12, true, '#d6d2bf'); if (o.done) for (let k = 0; k < 7; k++) p.box(RX + 11 + k, y + (k < 3 ? 9 + k : 14 - k), 1, 3, '#1c6a34'); p.para(clean(o.text), RX + 26, y, RW - 34, o.done ? W.dim : W.ink, { lead: 14 }); y += L.length * 14 + 4; } }
      const cash = v.cell?.reward.cash ?? Number(/\$\s*([\d,]+)/.exec(v.job?.rewardText ?? '')?.[1]?.replace(/,/g, '') ?? 0), rp = v.cell?.reward.rp ?? Number(/(\d+)\s*(?:RP|research)/i.exec(v.job?.rewardText ?? '')?.[1] ?? 0);
      d.group('Reward', RX, 167, RW, 44); let x = RX + 18; if (cash) { d.pic('coin', x, 195, 20); x += 15; x += p.text(String(cash), x, 185, W.ink) + 22; } if (rp) { d.pic('flask', x, 195, 20); x += 15; x += p.text(String(rp), x, 185, W.ink) + 22; } if (!cash && !rp) p.text('None', RX + 12, 185, W.dim);
      const act = (k: 'accept' | 'decline' | 'pay' | 'abandon') => { if (v.job && Q()?.request(v.job.key, k)) snd('no'); t = 1; }, by = H - 30, half = (RW - 6) / 2;
      if (v.job?.status === 'new') { d.btn('yes', 'Accept', RX, by, half, 28, () => act('accept'), { snd: 'ok' }); d.btn('no', 'Decline', RX + half + 6, by, half, 28, () => act('decline'), { snd: 'back' }); }
      else if (v.job?.status === 'ready') d.btn('pay', 'Collect', RX, by, RW, 28, () => act('pay'), { icon: 'coin', snd: 'ok' });
      else { const on = v.cell ? tracked()?.id === v.cell.id : Q()?.focus?.() === v.job?.key; d.btn('track', on ? 'Following' : 'Follow', RX, by, RW, 28, () => { if (v.cell) track(on ? null : v.cell.id); else trackQuest(on ? null : v.job!.key); }, { icon: 'compass', on, snd: 'switch' }); }
    },
  };
}
