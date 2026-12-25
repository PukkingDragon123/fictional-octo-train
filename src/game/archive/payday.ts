// PAYDAY AT THE LAB (round 40): until the Archive's screen can be visited, the debrief tray (src/ui/menus/lab/debrief.ts)
// is where a done quest is claimed: the unit is back, one quest a tray, its pay on the steel. settle() claims the next.
import { claimable, claimQuest } from './state';
import { sellOldDock } from '../economy/homecoming';

export interface Payout { key: string; title: string; cash: number; rp: number; node?: string; rooms: string[] }
let shown: Payout | null = null;
/** the pay to put on the tray: the one not shown yet, else the next done quest, claimed now */
export function settle(): Payout | null {
  if (shown) return shown;
  sellOldDock();
  const q = claimable()[0], c = q && claimQuest(q.id);
  return (shown = c ? { key: c.id, title: c.title, cash: c.cash, rp: c.rp, node: c.keys[0], rooms: c.rooms } : null);
}
export const pendingDebrief = (): Payout | null => shown;
/** something waits to be paid */
export const payWaiting = (): boolean => !!shown || claimable().length > 0;
export function debriefShown() { shown = null; }
