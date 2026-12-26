// MESSAGES: Dr. Calder on her own little screen, talking; the papers the unit has read behind her. The wheel goes back
// through them, the letter and the file change which of the two is out.
import { portraitCanvas, portraitLater, portraitReady, type PortraitOpts } from '../../../entities/portrait';
import { LINES, mailSeen, papers } from '../mail';
import { INK, type WatchPage } from '../glass';
import { snd } from '../../kit/feel';

export function mailPage(): WatchPage {
  let tab: 'say' | 'doc' = 'say', at = 0, from = 0, typed = 0, lines = 0;
  const turn = (d: number) => { const n = tab === 'say' ? LINES.length : papers().length; if (tab === 'doc' && lines > 9 && (d > 0 ? from < lines - 9 : from > 0)) { from = Math.max(0, Math.min(lines - 9, from + d * 3)); snd('hover'); return; } const to = Math.max(0, Math.min(n - 1, at + d)); if (to !== at) { at = to; from = 0; typed = 0; snd('notch'); } };
  return {
    open() { at = 0; typed = 0; from = 0; mailSeen(); }, wheel(d) { turn(Math.sign(d)); return true; },
    key(c) { if (c === 'ArrowDown' || c === 'ArrowUp') { turn(c === 'ArrowDown' ? 1 : -1); return true; } return false; },
    draw(g, dt) {
      const p = g.p, docs = papers(); mailSeen(); typed += dt * 60;
      g.key('say', 'phone', '', 24, 156, () => { tab = 'say'; at = from = typed = 0; }, { size: 32, on: tab === 'say', snd: 'switch' }); g.key('doc', 'dossier', '', 66, 156, () => { tab = 'doc'; at = from = typed = 0; }, { size: 32, on: tab === 'doc', snd: 'switch', dim: !docs.length });
      if (docs.length) p.text(String(docs.length), 82, 160, INK.dim, { size: 7 });
      p.box(92, 0, 1, 180, INK.line);
      if (tab === 'say') {
        const m = LINES[at], talk = !!m && typed < m.text.length, o: PortraitOpts = { who: 'calder', key: 'calder', frame: 'bust', light: 'warm', bg: null, ink: true, yaw: -0.25, w: 84, h: 92 };
        p.box(4, 4, 84, 92, '#1b3524'); for (let y = 6; y < 96; y += 4) p.box(5, y, 82, 1, '#214330'); if (portraitReady(o)) p.c.drawImage(portraitCanvas(o), 4, 4 + (talk ? Math.round(Math.sin(g.t * 9) * 0.6) : 0)); else portraitLater(o, () => { /* next draw */ }); p.frame(3, 3, 86, 94, INK.line, 3);
        // her voice
        for (let i = 0; i < 27; i++) { const h = talk ? 2 + Math.abs(Math.sin(g.t * 13 + i * 1.7) * Math.sin(g.t * 5 + i * 0.6)) * 14 : 1; p.box(6 + i * 3, 113 - h / 2, 2, h, talk ? INK.hot : INK.line); }
        if (!m) { g.ico('letter', 172, 80, 72, { dim: true }); return; }
        p.text(m.t, 246, 6, INK.dim, { align: 'r', size: 7 }); p.para(m.text.slice(0, Math.ceil(typed)), 102, 18, 144, INK.text, { lines: 11, lead: 14 });
      } else {
        const d = docs[at]; if (!d) { g.ico('dossier', 172, 80, 72, { dim: true }); return; }
        // the paper itself
        p.box(98, 4, 150, 172, '#0d0b06'); p.box(97, 3, 150, 172, '#e2d6ae'); p.box(97, 3, 150, 1, '#fff8dc'); p.box(97, 174, 150, 1, '#a8976a'); p.box(97, 26, 150, 1, '#b8a878'); for (let y = 44; y < 170; y += 14) p.box(101, y, 142, 1, '#d3c596');
        p.text(d.title, 104, 6, '#7a2a18', { max: 136 }); lines = p.para(d.text, 104, 30, 138, '#2a2116', { lines: 10, lead: 14, from }).length;
        g.ico('dossier', 46, 54, 72, { up: 0 }); if (lines > 10) { p.box(244, 28, 2, 144, '#c4b482'); p.box(244, 28 + (from / lines) * 144, 2, (10 / lines) * 144, '#7a2a18'); }
      }
      const n = tab === 'say' ? LINES.length : docs.length; if (n > 1) p.text(`${at + 1}/${n}`, 46, 124, INK.dim, { align: 'c', size: 7 });
    },
  };
}
