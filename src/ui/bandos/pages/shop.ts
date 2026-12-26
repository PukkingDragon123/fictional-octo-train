// SHOP: the Institute's locker. The research tools on their shelves; pressing one straps it into the kit the next unit
// goes in with, pressing it again puts it back.
import { TOOLS, TOOL_KEYS, req, reqSlots, setReq, toolLevel, startingKit, type ToolKey } from '../../../game/codex';
import { itemIcon } from '../../icons';
import { dollars } from '../../../game/economy/money';
import { snd } from '../../kit/feel';
import { textWidth } from '../../kit/px';
import { INK, type WatchPage } from '../glass';

/** what each does: a picture and a number, and a few words */
const DOES: Record<ToolKey, { n: [string, string][]; say: string }> = {
  dart: { n: [['moon', '10 s']], say: 'Drops it where it stands' }, pinger: { n: [['lens', '18 m'], ['clock', '8 s']], say: 'Shows what moves' }, lure: { n: [['clock', '25 s']], say: 'Draws them away' }, foam: { n: [['clock', '6 s']], say: 'Glues it to the floor' },
  filter: { n: [['lungs', 'x2']], say: 'Keeps sickness out' }, inhaler: { n: [['heart', '-100']], say: 'Takes the panic out' }, kit2: { n: [['flask', 'x2']], say: 'More from every body' },
};
const pics = new Map<string, HTMLImageElement>();
/** the item's own picture */
export function itemPic(key: string, size = 28): HTMLImageElement | null { const id = key + size; let im = pics.get(id); if (!im) { im = new Image(); try { im.src = itemIcon(key, '', size); } catch { /* no such item */ } pics.set(id, im); } return im.complete && im.naturalWidth ? im : null; }
export function shopPage(): WatchPage {
  let sel: ToolKey = TOOL_KEYS[0], shake = 0;
  return {
    draw(g, dt) {
      const p = g.p, kit = req(), n = reqSlots(); shake = Math.max(0, shake - dt * 3);
      // two shelves
      for (const y of [62, 118]) { p.box(2, y, 142, 5, '#4a3418'); p.box(2, y, 142, 1, '#c89a4a'); p.box(2, y + 5, 142, 3, '#1a1208'); }
      TOOL_KEYS.forEach((k, i) => {
        const cx = 20 + (i % 4) * 35, cy = (i < 4 ? 62 : 118) - 17, lv = toolLevel(k), on = kit.includes(k), a = g.zone(k, cx - 17, cy - 24, 34, 46, () => { sel = k; if (!lv) { snd('no'); return; } if (!setReq(k, !on)) { snd('no'); shake = 1; } else snd(on ? 'back' : 'ok'); }, { snd: '' });
        if (a.up > 0.5) sel = k; const im = itemPic(TOOLS[k].item, 32), up = Math.round(a.up * 4 - a.hit * 3); if (im) { const s = Math.min(34 / im.naturalWidth, 34 / im.naturalHeight); p.c.imageSmoothingEnabled = false; if (!lv) p.c.filter = 'brightness(0.62) saturate(0.25) contrast(0.9)'; if (on) p.c.globalAlpha = 0.35; p.c.drawImage(im, Math.round(cx - im.naturalWidth * s / 2), Math.round(cy + 17 - im.naturalHeight * s - up), Math.round(im.naturalWidth * s), Math.round(im.naturalHeight * s)); p.c.filter = 'none'; p.c.globalAlpha = 1; }
        if (!lv) g.ico('key', cx + 12, cy + 12, 20); else p.text('x' + TOOLS[k].count(lv), cx + 12, cy + 22, on ? INK.gold : INK.mid, { size: 7 });
      });
      // the straps of the kit
      const sx = shake ? Math.round(Math.sin(g.t * 60) * 2 * shake) : 0; p.box(147, 0, 105, 180, '#0d1a11'); p.box(147, 0, 1, 180, INK.line); g.ico('pack', 172, 28, 48);
      for (let i = 0; i < 3; i++) { const x = 160 + i * 27 + sx, k = kit[i], open = i < n; p.box(x, 56, 24, 26, open ? '#1a2c1d' : '#0a100b'); p.frame(x, 56, 24, 26, open ? (k ? INK.gold : INK.dim) : INK.line, 1); if (!open) { p.line(x + 6, 62, x + 17, 75, INK.line); p.line(x + 17, 62, x + 6, 75, INK.line); } else if (k) { const im = itemPic(TOOLS[k].item, 32); if (im) { const s = Math.min(20 / im.naturalWidth, 22 / im.naturalHeight); p.c.drawImage(im, Math.round(x + 12 - im.naturalWidth * s / 2), Math.round(69 - im.naturalHeight * s / 2), Math.round(im.naturalWidth * s), Math.round(im.naturalHeight * s)); } } }
      const base = startingKit().length; if (base > 0) p.text('x' + base, 200, 20, INK.text, { shade: INK.shade });
      // the one under the finger: its name, what it does in numbers, a few words
      const t = TOOLS[sel], d = DOES[sel], mid = 200, lines = (s: string, y: number, col: string, n: number) => { const l = p.para(s, 0, 0, 98, null).slice(0, n); l.forEach((q, i) => p.text(q, mid, y + i * 13, col, { align: 'c', max: 102, shade: INK.shade })); return y + l.length * 13; };
      let y = lines(t.name, 85, toolLevel(sel) ? INK.gold : INK.dim, 2) + 4; const W = d.n.map(([, v]) => 24 + textWidth(v)), all = W.reduce((q, w) => q + w, 0) + (W.length - 1) * 7; let x = Math.round(mid - all / 2);
      d.n.forEach(([ic, v], i) => { g.ico(ic, x + 10, y + 11, 20); p.text(v, x + 23, y + 2, INK.text, { shade: INK.shade }); x += W[i] + 7; }); y += 24; lines(d.say, y, INK.mid, 3);
      g.ico('coin', 14, 158, 32); p.text(dollars().toLocaleString('en-GB'), 34, 149, INK.gold, { shade: INK.shade });
    },
  };
}
