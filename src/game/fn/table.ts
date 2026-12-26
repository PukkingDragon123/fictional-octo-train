// THE OPERATING TABLE IN THE CAMP (round 50, the skill tree's FIELD SURGEON): built down there (piece 'cyber_table'), it
// does what the unit room does, on yourself and awake: a boxed limb goes on, one comes off, a stump is closed for good, a
// parasite comes out whole. It hurts, it bleeds, and it takes long enough for something to hear.
import { G } from '../G';
import { bus } from '../../core/events';
import { hasNode } from '../research';
import { createItem } from '../../items/factory';
import { itemName, type Item } from '../../items/item';
import { UseObjectAction } from '../../actions/world';
import { queueAt } from '../../actions/basic';
import { CYBER_SLOTS, SLOT_KIND, SLOT_NAME, cyberDef, cyberDefByItem, type CyberSlot } from '../../survival/cyberParts';
import type { TileObject } from '../../world/zone';
import type { Player } from '../../entities/player';
import type { MenuOption } from '../../ui/ui';

export const TABLE = 'cyber_table';
type Fit = { installPart(p: Player, slot: CyberSlot, key: string, o: { item?: Item | null; giveBack?: boolean }): boolean; removePart(p: Player, slot: CyberSlot, back?: boolean): boolean; fitted(p: Player): Partial<Record<CyberSlot, string>> };
const under = (p: Player, x: number, z: number, blood: number) => {
  const b = p.body; b.blood = Math.max(20, b.blood - blood); b.panic = Math.min(100, b.panic + 25); b.stress = Math.min(100, b.stress + 8);
  G.audio?.at?.('hurt_player', p.x, p.z, 0.8); bus.emit('noise', { x, z, radius: 11, kind: 'surgery', zone: p.zoneKey, by: p.id }); bus.emit('fieldSurgery', p);
};
/** a stump is any amputation still open */
const stumps = (p: Player) => p.body.allInjuries().filter((i) => i.type === 'amputation' && !i.stitched);
/** the rows of the table's menu (src/survival/cyber.ts asks when a built table is pressed) */
export function tableWork(p: Player, o: TileObject, fit: Fit): MenuOption[] {
  if (o.key !== TABLE || !hasNode('field_surgeon')) return [];
  const cx = o.x + 0.5, cz = o.y + 1, out: MenuOption[] = [], do_ = (name: string, secs: number, blood: number, fn: () => void) => () => queueAt(p, cx, cz, new UseObjectAction(p, name, secs, 'bandage', () => { fn(); under(p, cx, cz, blood); }), 1.6);
  const kits = new Map<string, Item>(); for (const it of p.allItems()) if (cyberDefByItem(it.key) && !kits.has(it.key)) kits.set(it.key, it);
  for (const it of kits.values()) {
    const d = cyberDefByItem(it.key)!, slots = CYBER_SLOTS.filter((s) => SLOT_KIND[s] === d.kind);
    for (const s of slots) out.push({ label: slots.length > 1 ? `Fit ${itemName(it)}: ${SLOT_NAME[s].toLowerCase()}` : `Fit ${itemName(it)}`, danger: true, action: do_('Fit', 14, 14, () => { if (!fit.installPart(p, s, d.key, { item: it, giveBack: true })) bus.emit('think', p, 'Nothing there for it to sit on.'); }) });
  }
  for (const [s, k] of Object.entries(fit.fitted(p)) as [CyberSlot, string][]) out.push({ label: `Take out ${cyberDef(k)?.name ?? k}`, danger: true, action: do_('Take out', 9, 6, () => { fit.removePart(p, s, true); }) });
  if (stumps(p).length) out.push({ label: 'Close the stump', action: do_('Close', 10, 5, () => { for (const i of stumps(p)) { i.stitched = true; i.bleed = 0; i.infection = 0; i.disinfected = Math.max(i.disinfected ?? 0, 12); } p.outfitDirty = true; }) });
  if (p.body.parasite) out.push({ label: 'Cut it out', danger: true, action: do_('Cut out', 12, 12, () => {
    const inf = p.body.parasite; if (!inf) return; p.body.parasite = null; p.body.addInjury(inf.part, 'deep', 0.35);
    p.addItem(createItem('parasite_salamander', undefined, { pristine: true })); if (inf.stage === 'eggs') p.addItem(createItem('salamander_eggs', undefined, { pristine: true })); bus.emit('inventoryChanged', p);
  }) });
  return out;
}
