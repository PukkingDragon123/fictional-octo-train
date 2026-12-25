// AN INHABITANT'S FILE (round 40): what its photographs have written down so far, read from the species itself (the
// scan's class and notes, the rule) and the weakness in ./creatures.ts. The first print gives the name and what it is,
// the second its rule and what it does, the third its weakness and the perk against it.
//   creatureFile('c_stalker') -> CreatureFile | null    (fields a print has not reached yet are null)
import { species as getSpecies } from '../../creatures/registry';
import { cell } from './cells';
import { isMet, PERK, shotsOf } from './state';
import { printsOf, type Print } from './prints';

export interface CreatureFile {
  met: boolean; shots: number; prints: Print[];
  name: string | null; cls: string | null; what: string | null;
  rule: { name: string; text: string } | null; notes: string[];
  weak: string | null; perk: { dmg: number; notice: number } | null;
}
interface SpLike { name?: string; scan?: { cls?: string; notes?: string[] }; rule?: { name: string; text: string } }
export function creatureFile(id: string): CreatureFile | null {
  const c = cell(id);
  if (c?.kind !== 'creature') return null;
  const n = shotsOf(c.species), sp = getSpecies(c.species) as unknown as SpLike | undefined;
  const notes = sp?.scan?.notes ?? [];
  return {
    met: isMet(c), shots: n, prints: printsOf(id),
    name: n >= 1 ? c.title : null, cls: n >= 1 ? sp?.scan?.cls ?? 'Entity' : null, what: n >= 1 ? notes[0] ?? c.line : null,
    rule: n >= 2 && sp?.rule ? { name: sp.rule.name, text: sp.rule.text } : null, notes: n >= 2 ? notes.slice(1) : [],
    weak: n >= 3 ? c.weak : null, perk: n >= 3 ? { ...PERK } : null,
  };
}
