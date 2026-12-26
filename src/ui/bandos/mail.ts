// WHAT THE UNIT WAS TOLD (round 44: split from the old apps): every line Dr. Calder has said and every paper read, newest
// first, for the wrist unit's Messages page and its red lamp.
import { G } from '../../game/G';
import { bus } from '../../core/events';
import { lore } from '../../content/loreRegistry';
import { clockText } from './pages/status';

export interface Mail { t: string; text: string }
export const LINES: Mail[] = [];
const DOCS: string[] = [];
let hooked = false, seen = 0;
export const mailNew = () => LINES.length > seen;
export const mailSeen = () => { seen = LINES.length; };
export function hookMail() {
  if (hooked) return;
  const h = G.handler as { say?: (t: string, o?: unknown) => unknown } | undefined; if (!h?.say) return;
  hooked = true; const say = h.say.bind(h);
  h.say = (t: string, o?: unknown) => { if (t && LINES[0]?.text !== t) { const c = clockText(); LINES.unshift({ t: `D${c.day} ${c.time}`, text: t }); if (LINES.length > 120) { LINES.pop(); seen--; } } return say(t, o); };
  bus.on('loreRead', (_p: unknown, id: string) => { if (id && !DOCS.includes(id)) DOCS.unshift(id); });
}
export interface Paper { title: string; text: string }
export const papers = (): Paper[] => DOCS.map((id) => { const l = lore(id) as { title?: string; text?: string } | undefined; return { title: l?.title ?? id.replace(/[_-]+/g, ' '), text: l?.text ?? '' }; });
