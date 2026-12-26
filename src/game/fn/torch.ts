// THE TORCH CUTS TOO (round 50, the skill tree's WELDING): a lit welding torch along the bolt of any locked door, locker
// or safe. Twenty seconds, bright enough to throw a shadow down the corridor, and heard a long way off.
//   cutOption(p, at, done)   the menu row for something locked at `at` (src/interact/world.ts: doors and containers)
import { G } from '../G';
import { bus } from '../../core/events';
import { hasNode } from '../research';
import { itemDef, type Item } from '../../items/item';
import { TimedAction } from '../../actions/action';
import { sparks } from '../../build/weld';
import type { Player } from '../../entities/player';
import type { MenuOption } from '../../ui/ui';

export const CUT_SECS = 20, CUT_NOISE = 24;
const torchOf = (p: Player): Item | undefined => p.findItem((i) => i.key === 'welding_torch' && (i.uses ?? 1) > 0.02);
export class CutAction extends TimedAction {
  private n = 0;
  constructor(p: Player, public at: { x: number; z: number; y?: number }, private torch: Item, private cut: () => void) {
    super(p); this.name = 'Cut'; this.duration = CUT_SECS; this.fixedTime = true; this.anim = 'craft'; this.face = { x: at.x, z: at.z };
  }
  isValid() { return !!this.p.containerOf(this.torch) && (this.torch.uses ?? 1) > 0; }
  start() { G.audio?.loop?.('weld_crackle', this.p, true); }
  stop() { G.audio?.loop?.('weld_crackle', this.p, false); }
  update(dt: number) {
    this.torch.uses = Math.max(0, (this.torch.uses ?? 1) - dt / (itemDef('welding_torch').uses ?? 60));
    const k = this.t / this.duration, y = (this.at.y ?? 1.35) - k * 0.5;
    sparks((this.at.x * 3 + this.p.x) / 4, y, (this.at.z * 3 + this.p.z) / 4, 2, 2.4);
    if (this.t >= this.n * 1.5) { this.n++; bus.emit('noise', { x: this.p.x, z: this.p.z, radius: CUT_NOISE, kind: 'weld', zone: this.p.zoneKey, by: this.p.id }); }
  }
  perform() { this.stop(); G.audio?.at?.('metal_clank', this.at.x, this.at.z, 1); this.cut(); }
}
export function cutOption(p: Player, at: { x: number; z: number; y?: number }, run: (a: TimedAction) => () => void, done: () => void): MenuOption[] {
  if (!hasNode('welder')) return [];
  const t = torchOf(p); return t ? [{ label: 'Cut it open', danger: true, action: run(new CutAction(p, at, t, done)) }] : [];
}
