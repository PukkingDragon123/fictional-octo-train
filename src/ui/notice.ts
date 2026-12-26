// NOTICES (round 44): what the unit is told in passing. One line low over the hotbar: a small object from the icon set
// drops in and turns once, its word in raised gold, what it means in cream. No box, no stack: a newer one takes its place.
// A place is named low on the left in the same type, wiped on from the left, and gone again.
//   showNotice(title, sub, secs, picture?)    showPlace(title, sub, secs)
import { drawType, type Tone } from './kit/type';
import { spinIcon } from './kit/icons';
import { textWidth } from './kit/px';
import { motion } from './kit/feel';
import './notice.css';

const PIC: [RegExp, string][] = [[/saved?\b/i, 'tape'], [/panic|breath/i, 'lungs'], [/room|connect|crossed|left$|network/i, 'walkie'], [/codex|note|directive|task|quest/i, 'clipboard'], [/capture|photo/i, 'camera'], [/occupation|trait|personnel/i, 'dossier'], [/achiev|commend/i, 'laurel'], [/key|lock|open/i, 'key'], [/power|charge|battery/i, 'bolt'], [/food|eat|hung/i, 'tin'], [/water|drink|wet/i, 'drop'], [/hurt|bleed|wound/i, 'blood'], [/received|pick it|item/i, 'pack'], [/effect|setting/i, 'switches'], [/fail|error|dead|died/i, 'skull']];
/** the house writes in words, not in capitals */
const words = (s: string) => (s === s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.toLowerCase().replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()) : s).replace(/^[✓✔]\s*/, '');
function type(s: string, tone: Tone, scale: number, max = Infinity): HTMLCanvasElement[] {
  const lines: string[] = []; let l = ''; for (const w of s.split(/\s+/)) { const n = l ? l + ' ' + w : w; if (l && textWidth(n) * scale > max) { lines.push(l); l = w; } else l = n; } if (l) lines.push(l);
  return lines.map((t) => { const c = drawType(document.createElement('canvas'), t, tone); c.style.width = c.width * scale + 'px'; c.setAttribute('aria-hidden', 'true'); return c; });
}
let el: HTMLDivElement | null = null, timer = 0, was = '';
export function showNotice(title: string, sub = '', secs = 3.5, img?: string) {
  if (!el?.isConnected) { el = document.createElement('div'); el.className = 'ntc'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.append(el); }
  const e = el, t = words(title), s = words(sub), narrow = innerWidth < 560, key = t + s; clearTimeout(timer); timer = window.setTimeout(() => { e.classList.remove('on'); was = ''; }, Math.max(1.5, secs) * 1000); if (key === was) return; was = key;
  const pic = document.createElement('span'); pic.className = 'ntc-i'; if (img) { const im = new Image(); im.src = img; im.alt = ''; pic.append(im); } else { const ic = spinIcon(PIC.find(([r]) => r.test(title))?.[1] ?? PIC.find(([r]) => r.test(sub))?.[1] ?? 'bell', 32); pic.append(ic.cv); ic.hot(true); setTimeout(() => ic.hot(false), 700); }
  const say = document.createElement('span'); say.className = 'ntc-s'; say.append(...type(t, 'gold', 1, narrow ? innerWidth - 90 : 620)); const rest = document.createElement('span'); rest.className = 'ntc-m'; if (s) rest.append(...type(s, 'bone', 1, narrow ? innerWidth - 90 : 560));
  const read = document.createElement('span'); read.className = 'ntc-r'; read.textContent = s ? `${t}. ${s}` : t; e.replaceChildren(pic, say, rest, read); e.classList.remove('on'); void e.offsetWidth; e.classList.toggle('still', motion() < 0.2); e.classList.add('on');
}
let place: HTMLDivElement | null = null;
export function showPlace(title: string, sub = '', secs = 5) {
  place?.remove(); const e = document.createElement('div'), big = innerWidth < 760 ? 1 : 2, t = title.split(' — ').pop()!; e.className = 'ntc-p' + (motion() < 0.2 ? ' still' : ''); e.setAttribute('role', 'status'); e.setAttribute('aria-label', sub ? `${title}. ${sub}` : title);
  e.append(...type(words(t), 'bone', big, innerWidth * 0.8)); if (sub) { const m = document.createElement('span'); m.className = 'ntc-pm'; m.append(...type(sub, 'dim', 1, Math.min(560, innerWidth * 0.8))); e.append(m); } document.body.append(e); place = e;
  setTimeout(() => e.classList.add('out'), secs * 1000); setTimeout(() => { e.remove(); if (place === e) place = null; }, secs * 1000 + 700);
}
