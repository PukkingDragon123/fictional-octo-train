// THE PRINTS (round 40): the photographs a unit brought back, up to three an inhabitant, as small pictures (the
// Archive hangs them on the creature's wall). Stored apart from the Archive's state: pictures are heavy, and losing
// them (a full or blocked storage) must never lose the file they developed.
//   addPrint(cellId, print)   printsOf(species | cellId)   prints()
import { creatureCellOf, cell } from './cells';

export interface Print { /** a data URL, 160 x 120 */ url: string; grade: 1 | 2 | 3; risky: boolean; at: number; zone: string }
const KEY = 'lp.prints.v1';
let data: Record<string, Print[]> | null = null;
function load() {
  if (data) return data;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  return (data ??= {});
}
export const prints = (): Readonly<Record<string, Print[]>> => load();
export const printsOf = (key: string): Print[] => load()[cell(key) ? key : creatureCellOf(key)?.id ?? key] ?? [];
/** keep a print; with three on the wall already a better one takes the place of the worst */
export function addPrint(cellId: string, p: Print): boolean {
  const l = (load()[cellId] ??= []);
  if (l.length >= 3) {
    const worst = l.reduce((a, b) => (score(b) < score(a) ? b : a));
    if (score(p) <= score(worst)) return false;
    l[l.indexOf(worst)] = p;
  } else l.push(p);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked: kept for this visit */ }
  return true;
}
const score = (p: Print) => p.grade + (p.risky ? 0.5 : 0);
