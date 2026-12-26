// SETTINGS on the wrist: what one wants at once (how loud, how bright, which phosphor); the bench has all the rest.
import { G } from '../../../game/G';
import { INK, type WatchHost, type WatchPage } from '../glass';

export function settingsPage(os: WatchHost, bench: (page: 'settings' | 'controls') => void): WatchPage {
  const vol = () => (G.audio?.vol ?? { master: 0.85, sfx: 1, music: 0.5 }) as unknown as Record<string, number>;
  return {
    draw(g) {
      const p = g.p; ([['speaker', 'master'], ['bell', 'sfx'], ['radio', 'music']] as const).forEach(([ic, k], i) => { const y = 18 + i * 33, v = vol()[k] ?? 1; g.ico(ic, 20, y, 32, { up: g.held === k ? 1 : 0 }); g.slide(k, 44, y, 160, v, (n) => G.audio?.setVolume?.(k, n)); p.text(String(Math.round(v * 100)), 246, y - 9, INK.text, { align: 'r', shade: INK.shade }); });
      g.ico('lamp', 20, 117, 32, { up: g.held === 'br' ? 1 : 0 }); g.slide('br', 44, 117, 160, os.bright, (n) => os.setBright(n)); p.text(String(Math.round(os.bright * 100)), 246, 108, INK.text, { align: 'r', shade: INK.shade });
      g.key('ph', 'crt', os.amber ? 'Amber' : 'Green', 50, 149, () => os.setAmber(!os.amber), { size: 32, snd: 'switch' }); g.key('keys', 'keycap', 'Keys', 126, 149, () => bench('controls'), { size: 32 }); g.key('all', 'switches', 'All', 202, 149, () => bench('settings'), { size: 32 });
    },
  };
}
