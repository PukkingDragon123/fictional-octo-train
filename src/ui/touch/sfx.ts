// The physical controls' sounds, all recordings (src/audio): valve creaks and ratchet clicks, button clacks, toggle
// snaps, a bottle cap, ball chains. And the buzz of a phone in the hand.
import { G } from '../../game/G';
import { buzz } from './mode';

let lastAt: Record<string, number> = {};
/** play a control sound on the UI bus (rate-limited per key) */
export function sfx(key: string, vol = 0.5, rate = 1, minGap = 0.025) {
  const now = performance.now() / 1000;
  if (now - (lastAt[key] ?? -1) < minGap) return;
  lastAt[key] = now;
  try { G.audio?.flat?.(key, 'ui', vol, rate * (1 + (Math.random() - 0.5) * 0.06)); } catch { /* audio not ready */ }
}
export function resetSfx() { lastAt = {}; }
/** haptics (touch mode only) */
export function haptic(ms: number | number[]) {
  // browsers refuse (and log) vibration before the first tap
  const ua = (navigator as any).userActivation;
  if (ua && !ua.hasBeenActive) return;
  buzz(ms);
}
