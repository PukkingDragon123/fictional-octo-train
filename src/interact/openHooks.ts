// Hooks that may take over opening a container before the loot view shows (round 36: a Mimic clutch is shown
// first). A hook returns true to stop the loot view. Kept free of UI imports so content modules can register.
import type { Player } from '../entities/player';
import type { Container } from '../items/container';

type OpenHook = (p: Player, inv: Container, src: any) => boolean;
const OPEN_HOOKS: OpenHook[] = [];
export function onOpenLoot(fn: OpenHook) { OPEN_HOOKS.push(fn); }
export function openHooked(p: Player, inv: Container, src: any): boolean {
  for (const h of OPEN_HOOKS) { try { if (h(p, inv, src)) return true; } catch (e) { console.error('openLoot hook', e); } }
  return false;
}
