// SHOP: the Institute's locker. The research tools on their shelves; pressing one straps it into the kit the next unit
// goes in with, pressing it again puts it back.
import { TOOLS, TOOL_KEYS, req, reqSlots, setReq, toolLevel, startingKit, type ToolKey } from '../../../game/codex';
import { itemIcon } from '../../icons';
import { dollars } from '../../../game/economy/money';
import { snd } from '../../kit/feel';
import { INK, type WatchPage } from '../glass';

const pics = new Map<string, HTMLImageElement>();
/** the item's own picture */
export function itemPic(key: string, size = 28): HTMLImageElement | null { const id = key + size; let im = pics.get(id); if (!im) { im = new Image(); try { im.src = itemIcon(key, '', size); } catch { /* no such item */ } pics.set(id, im); } return im.complete && im.naturalWidth ? im : null; }
export function shopPage(): WatchPage {
  let sel: ToolKey = TOOL_KEYS[0], shake = 0;
  return {
    draw(g, dt) {
      const p = g.p, kit = req(), n = reqSlots(); shake = Math.max(0, shake - dt * 3);
      // two shelves
      for (const y of [62, 118]) { p.box(4, y, 158, 5, '#4a3418'); p.box(4, y, 158, 1, '#c89a4a'); p.box(4, y + 5, 158, 3, '#1a1208'); }
      TOOL_KEYS.forEach((k, i) => {
        const cx = 24 + (i % 4) * 39, cy = (i < 4 ? 62 : 118) - 17, lv = toolLevel(k), on = kit.includes(k), a = g.zone(k, cx - 19, cy - 24, 38, 46, () => { sel = k; if (!lv) { snd('no'); return; } if (!setReq(k, !on)) { snd('no'); shake = 1; } else snd(on ? 'back' : 'ok'); }, { snd: '' });
        if (a.up > 0.5) sel = k; const im = itemPic(TOOLS[k].item, 32), up = Math.round(a.up * 4 - a.hit * 3); if (im) { const s = Math.min(34 / im.naturalWidth, 34 / im.naturalHeight); p.c.imageSmoothingEnabled = false; if (!lv) p.c.filter = 'brightness(0.62) saturate(0.25) contrast(0.9)'; if (on) p.c.globalAlpha = 0.35; p.c.drawImage(im, Math.round(cx - im.naturalWidth * s / 2), Math.round(cy + 17 - im.naturalHeight * s - up), Math.round(im.naturalWidth * s), Math.round(im.naturalHeight * s)); p.c.filter = 'none'; p.c.globalAlpha = 1; }
        if (!lv) g.ico('key', cx + 12, cy + 12, 20); else p.text('x' + TOOLS[k].count(lv), cx + 12, cy + 22, on ? INK.gold : INK.mid, { size: 7 });
      });
      // the straps of the kit
      const sx = shake ? Math.round(Math.sin(g.t * 60) * 2 * shake) : 0; p.box(166, 0, 86, 180, '#0d1a11'); p.box(166, 0, 1, 180, INK.line); g.ico('pack', 209, 32, 48);
      for (let i = 0; i < 3; i++) { const x = 172 + i * 26 + sx, k = kit[i], open = i < n; p.box(x, 62, 24, 26, open ? '#1a2c1d' : '#0a100b'); p.frame(x, 62, 24, 26, open ? (k ? INK.gold : INK.dim) : INK.line, 1); if (!open) { p.line(x + 6, 68, x + 17, 81, INK.line); p.line(x + 17, 68, x + 6, 81, INK.line); } else if (k) { const im = itemPic(TOOLS[k].item, 32); if (im) { const s = Math.min(20 / im.naturalWidth, 22 / im.naturalHeight); p.c.drawImage(im, Math.round(x + 12 - im.naturalWidth * s / 2), Math.round(75 - im.naturalHeight * s / 2), Math.round(im.naturalWidth * s), Math.round(im.naturalHeight * s)); } } }
      const base = startingKit().length; if (base > 0) p.text(String(base), 236, 40, INK.text, { align: 'c', shade: INK.shade });
      const t = TOOLS[sel]; p.text(t.name, 209, 92, toolLevel(sel) ? INK.gold : INK.dim, { align: 'c', max: 82, shade: INK.shade }); p.para(t.text.split(/[.:]/)[0], 172, 110, 78, INK.text, { lines: 5, lead: 13 });
      g.ico('coin', 14, 158, 32); p.text(dollars().toLocaleString('en-GB'), 34, 149, INK.gold, { shade: INK.shade });
    },
  };
}
