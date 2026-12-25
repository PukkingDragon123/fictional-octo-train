// What the research points buy: the Archive's cells (src/game/archive) read for the loop's last two steps, the run-end
// summary ("what it unlocks", src/ui/death) and the menu's next-step hint (./nextStep.ts).
//   outlook()   the cells open to buy now, the cheapest one still out of reach, the quests waiting to be claimed
import { researchPoints } from '../research';
import { claimable, nextUpgrades } from '../archive';

export interface Pick { key: string; title: string; cost: number; branch: string; gives: string }
export interface Outlook { rp: number; open: Pick[]; openCount: number; next: (Pick & { need: number }) | null; claims: number }

export function outlook(): Outlook {
  const rp = researchPoints();
  const all: Pick[] = nextUpgrades().map((c) => ({ key: c.id, title: c.title, cost: c.kind === 'upgrade' ? c.rp : 0, branch: c.wing, gives: c.line }));
  const open = all.filter((p) => p.cost <= rp), poor = all.find((p) => p.cost > rp);
  // the dearest first: the ones worth coming back for
  open.sort((a, b) => b.cost - a.cost);
  return { rp, open: open.slice(0, 3), openCount: open.length, next: poor ? { ...poor, need: poor.cost - rp } : null, claims: claimable().length };
}
