// MESSAGES: an old mail program. Two folders, what Dr. Calder has said and the papers the unit has read; the list of them on
// top, the one picked under it, with her on her own little screen while she says it.
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../../entities/portrait';
import { LINES, mailSeen, papers } from '../mail';
import type { WatchPage } from '../glass';
import { PH, VIEW, W } from '../look';
import { snd } from '../../kit/feel';

const LW = 112, H = VIEW.h - 2, RX = LW + 6, RW = VIEW.w - RX, ROWS = 5, LH = ROWS * 17 + 5, BY = LH + 5, BH = H - BY, LINES_IN = Math.floor((BH - 10) / 15);
export function mailPage(): WatchPage {
  let tab: 'say' | 'doc' = 'say', at = 0, top = 0, from = 0, typed = 0, lines = 0;
  const count = () => (tab === 'say' ? LINES.length : papers().length), go = (i: number) => { const to = Math.max(0, Math.min(count() - 1, i)); if (to === at) return; at = to; from = 0; typed = 0; top = Math.max(0, Math.min(at, Math.max(at - ROWS + 1, top))); snd('notch'); }, turn = (n: number) => { if (lines > LINES_IN && (n > 0 ? from < lines - LINES_IN : from > 0)) { from = Math.max(0, Math.min(lines - LINES_IN, from + n * 2)); snd('hover'); } else go(at + n); }, open = (k: 'say' | 'doc') => { tab = k; at = top = from = typed = 0; };
  return {
    note: () => `${LINES.length + papers().length} kept`,
    open() { open('say'); mailSeen(); }, wheel(d, _x, y) { if (y < VIEW.y + LH) go(at + Math.sign(d)); else turn(Math.sign(d)); return true; },
    key(c) { if (c === 'ArrowDown' || c === 'ArrowUp') { turn(c === 'ArrowDown' ? 1 : -1); return true; } return false; },
    draw(g, d, dt) {
      const p = g.p, docs = papers(), n = count(); mailSeen(); typed += dt * 60; const m = tab === 'say' ? LINES[at] : undefined, doc = tab === 'doc' ? docs[at] : undefined, talk = !!m && typed < m.text.length;
      // her screen, her voice under it
      const o: PortraitOpts = { who: 'calder', key: 'calder', frame: 'bust', light: 'warm', bg: null, ink: true, yaw: -0.25, w: LW - 6, h: 118 }; d.well(0, 0, LW, 124, 0); for (let y = 3; y < 121; y += 3) p.box(3, y, LW - 6, 1, PH.grid); if (portraitReady(o)) p.c.drawImage(portraitCanvas(o), 3, 3 + (talk ? Math.round(Math.sin(g.t * 9) * 0.6) : 0)); else portraitLater(o, () => { /* next draw */ });
      d.well(0, 128, LW, 28, 0); for (let i = 0; i < 26; i++) { const h = talk ? 2 + Math.abs(Math.sin(g.t * 13 + i * 1.7) * Math.sin(g.t * 5 + i * 0.6)) * 20 : 1; p.box(5 + i * 4, 142 - h / 2, 3, h, talk ? PH.ink : PH.line); }
      d.btn('say', 'Dr. Calder', 0, 164, LW, 28, () => open('say'), { icon: 'phone', on: tab === 'say', snd: 'switch' }); d.btn('doc', 'Papers', 0, 198, LW, 28, () => open('doc'), { icon: 'dossier', on: tab === 'doc', snd: 'switch', dim: !docs.length }); p.text(`${n ? at + 1 : 0} of ${n}`, LW / 2, H - 20, W.dim, { align: 'c' });
      // the list
      d.sheet(RX, 0, RW - 14, LH); d.scroll(RX + RW - 14, 0, LH, top, ROWS, n, (k) => { top = Math.max(0, Math.min(Math.max(0, n - ROWS), top + k)); }); if (!n) p.text('Empty', RX + 10, 4, W.dim);
      for (let i = 0; i < Math.min(ROWS, n - top); i++) { const k = top + i, y = 2 + i * 17, r = d.row('m' + i, RX + 2, y, RW - 18, 17, k === at, () => go(k)); if (tab === 'say') { p.text(LINES[k].t, RX + 8, y - 2, r.ink); p.text(LINES[k].text, RX + 74, y - 2, r.ink, { max: RW - 98 }); } else { d.pic('dossier', RX + 14, y + 8, 16); p.text(docs[k].title, RX + 26, y - 2, r.ink, { max: RW - 50 }); } }
      // what it says
      d.sheet(RX, BY, RW - 14, BH); const text = m ? m.text.slice(0, Math.ceil(typed)) : doc?.text ?? ''; for (let y = BY + 19; y < BY + BH - 6; y += 15) p.box(RX + 4, y, RW - 22, 1, '#aca78e'); if (text) lines = p.para(text, RX + 9, BY + 4, RW - 34, W.ink, { lines: LINES_IN, lead: 15, from }).length; else lines = 0;
      d.scroll(RX + RW - 14, BY, BH, from, LINES_IN, lines, (k) => { from = Math.max(0, Math.min(Math.max(0, lines - LINES_IN), from + k)); });
    },
  };
}
