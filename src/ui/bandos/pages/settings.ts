// SETTINGS on the wrist: what one wants at once (how loud, how bright, which colour of light); the cabinet has all the rest.
import { G } from '../../../game/G';
import type { WatchHost, WatchPage } from '../glass';
import { VIEW, W } from '../look';

export function settingsPage(os: WatchHost, bench: (page: 'settings' | 'controls') => void): WatchPage {
  const vol = () => (G.audio?.vol ?? { master: 0.85, sfx: 1, music: 0.5 }) as unknown as Record<string, number>;
  return {
    draw(g, d) {
      const p = g.p, w = VIEW.w, line = (id: string, ic: string, name: string, y: number, v: number, set: (n: number) => void) => { d.pic(ic, 26, y, 32, { spin: g.held === id }); p.text(name, 50, y - 11, W.ink); d.slide(id, 130, y - 2, 236, v, set); d.slab(378, y - 11, 46, 21, true, W.paper); p.text(String(Math.round(v * 100)), 416, y - 11, W.ink, { align: 'r' }); };
      d.group('Sound', 0, 0, w, 122); ([['speaker', 'master', 'All'], ['walkie', 'sfx', 'Effects'], ['radio', 'music', 'Music']] as const).forEach(([ic, k, name], i) => line(k, ic, name, 32 + i * 35, vol()[k] ?? 1, (n) => G.audio?.setVolume?.(k, n)));
      d.group('Screen', 0, 126, w, 78); line('br', 'lamp', 'Light', 156, os.bright, (n) => os.setBright(n)); d.pic('crt', 26, 185, 20); p.text('Colour', 50, 174, W.ink); d.radio('pg', 'Green', 130, 176, !os.amber, () => os.setAmber(false)); d.radio('pa', 'Amber', 216, 176, os.amber, () => os.setAmber(true));
      d.btn('keys', 'Keys', 0, 214, (w - 8) / 2, 36, () => bench('controls'), { icon: 'keycap' }); d.btn('all', 'All settings', (w + 8) / 2, 214, (w - 8) / 2, 36, () => bench('settings'), { icon: 'switches' });
    },
  };
}
