// WHAT A FITTED PART LETS A UNIT DO (round 50, docs/CORE_LOOP.md "Progression"). A limb is a new verb, not a number: the
// systems it touches ask here. A driven part does nothing with a flat cell.
//   limbDoes(p, 'servo_arm')     lifts alone what takes two (src/world/pushDrag.ts)
//   limbDoes(p, 'piston_arm')    a fist through a plaster wall in two blows, a locked door in one (./destruction, DoorAction)
//   limbDoes(p, 'gantry_spine')  a body, or something still breathing, over the shoulder (src/interact/haul.ts)
//   limbDoes(p, 'plate_dermis')  the first hold of a fight slips off (src/combat/grapple.ts)
//   handTool(p, tag)             the multitool hand, wherever a tool is asked for (Player.findTool, checkRecipe)
import { cyberDef } from './cyberParts';
import type { CyberState } from './cyber';
import { itemDef, type Item } from '../items/item';
import { createItem } from '../items/factory';

export type LimbFn = 'servo_arm' | 'piston_arm' | 'gantry_spine' | 'plate_dermis' | 'tool_hand' | 'ledger_optic' | 'lamp_optic';
type Host = { body: object } | null | undefined;
export function limbDoes(p: Host, key: LimbFn): boolean {
  const st = (p?.body as { cyber?: CyberState } | undefined)?.cyber; if (!st?.parts) return false;
  const on = Object.values(st.parts).some((q) => q?.k === key); if (!on) return false;
  return !(cyberDef(key)?.fx.drain && st.charge <= 0);
}
const HAND = 'multitool', kept = new WeakMap<object, Item>();
/** the tool in the hand itself, when the tag asked for is one of its fingers */
export function handTool(p: Host, tag: string): Item | null {
  const t = tag.replace('#', ''); if (!p || !(itemDef(HAND).tags ?? []).includes(t) || !limbDoes(p, 'tool_hand')) return null;
  let it = kept.get(p.body); if (!it) kept.set(p.body, (it = createItem(HAND, undefined, { pristine: true })));
  it.cond = 1; return it;
}
