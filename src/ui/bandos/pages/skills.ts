// SKILLS: the piece of the skill tree round the unit's newest cell, as a blueprint on the glass, with the research points
// to spend at home. Any node opens the tree itself, to look at.
import { CELLS, cell, cellState, newest, nextUpgrades, activeQuests, progressOf, isOpen, type Cell } from '../../../game/archive';
import { researchPoints } from '../../../game/research';
import { deedIcon, wingIcon } from '../../goalIcons';
import { INK, type WatchPage } from '../glass';

const picOf = (c: Cell) => (c.kind === 'quest' ? deedIcon(c.deed) : c.kind === 'creature' ? 'camera' : wingIcon(c.wing));
export function skillsPage(openTree: (at?: string) => void): WatchPage {
  let nodes: { c: Cell; x: number; y: number }[] = [], links: [number, number][] = [];
  const lay = () => {
    const mid = cell(newest()) ?? CELLS[0], next = [...nextUpgrades().slice(0, 3), ...activeQuests().slice(0, 2)], own = CELLS.filter((c) => isOpen(c.id) && c.id !== mid.id && next.some((n) => n.links.includes(c.id))).slice(0, 2);
    nodes = [{ c: mid, x: 84, y: 84 }]; own.forEach((c, i) => nodes.push({ c, x: 34, y: 46 + i * 76 })); const n = next.length; next.forEach((c, i) => nodes.push({ c: c as Cell, x: 166 + (i % 2) * 52, y: 26 + i * (118 / Math.max(1, n - 1 || 1)) }));
    links = []; nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && (a.c.links.includes(b.c.id) || b.c.links.includes(a.c.id))) links.push([i, j]); })); nodes.forEach((_a, i) => { if (i && !links.some((l) => l.includes(i))) links.push([0, i]); });
  };
  return {
    open() { lay(); },
    draw(g) {
      const p = g.p, rp = researchPoints(); if (!nodes.length) lay();
      p.clear('#0d2238'); for (let x = 0; x < 252; x += 12) p.box(x, 0, 1, 180, x % 48 ? '#12304c' : '#1b4468'); for (let y = 0; y < 180; y += 12) p.box(0, y, 252, 1, y % 48 ? '#12304c' : '#1b4468');
      for (const [a, b] of links) { const A = nodes[a], B = nodes[b], on = isOpen(A.c.id) && isOpen(B.c.id), mx = Math.round((A.x + B.x) / 2), col = on ? INK.gold : '#5a9ad0'; const d = on ? 0 : 6; for (const o of [0, 1]) { p.line(A.x, A.y + o, mx, A.y + o, col, d); p.line(mx + o, A.y, mx + o, B.y, col, d); p.line(mx, B.y + o, B.x, B.y + o, col, d); } if (on) { const f = (g.t * 0.6 + a * 0.3) % 1, L = Math.abs(mx - A.x) + Math.abs(B.y - A.y) + Math.abs(B.x - mx), t = f * L, l1 = Math.abs(mx - A.x), l2 = l1 + Math.abs(B.y - A.y); const x = t < l1 ? A.x + Math.sign(mx - A.x) * t : t < l2 ? mx : mx + Math.sign(B.x - mx) * (t - l2), y = t < l1 ? A.y : t < l2 ? A.y + Math.sign(B.y - A.y) * (t - l1) : B.y; p.box(x - 1, y - 1, 3, 3, '#fff6d0'); } }
      for (const n of nodes) {
        const st = cellState(n.c.id), own = st === 'open', can = n.c.kind === 'upgrade' && !own && rp >= n.c.rp, big = n === nodes[0], r = big ? 24 : 18, a = g.zone(n.c.id, n.x - r, n.y - r, r * 2, r * 2 + 12, () => openTree(n.c.id)), hot = a.up > 0.4;
        const col = own ? INK.gold : can || st === 'claimable' ? '#8dff9a' : '#7ab8ea'; p.disc(n.x, n.y, r - 1, own ? '#3a2c0c' : '#0a1c30'); p.ring(n.x, n.y, r - 1, col); p.ring(n.x, n.y, r, hot ? '#ffffff' : col); if (!own && n.c.kind === 'quest') p.ring(n.x, n.y, r + 3, INK.gold, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progressOf(n.c.id).n / Math.max(1, progressOf(n.c.id).goal)));
        g.ico(picOf(n.c), n.x, n.y, big ? 32 : 20, { up: a.up, hit: a.hit, spin: hot }); if (n.c.kind === 'upgrade' && !own) p.text(String(n.c.rp), n.x + r - 2, n.y + 5, can ? '#8dff9a' : INK.text, { shade: '#071524' });
        if (hot) p.text(n.c.title, Math.max(50, Math.min(202, n.x)), Math.min(164, n.y + r + 1), INK.hot, { align: 'c', max: 110, shade: '#071524' });
      }
      g.ico('flask', 16, 164, 20); p.text(String(rp), 30, 155, INK.text, { shade: '#071524' });
    },
  };
}
