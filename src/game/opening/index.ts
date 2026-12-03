// The opening film (round 29, ./film.ts): played the first time a New Game is started on this browser, again from
// Options (replayOpening). Scripted browsers and ?quick never see it unless the URL asks (?opening).
//   openingWanted()     the next New Game should play it
//   playOpening()       play it now over the title (resolves when it is over, played out or skipped)
//   replayOpening()     from Options: reload into it
const KEY = 'lp.opening.seen';
const q = () => new URLSearchParams(location.search);

export function openingSeen(): boolean { try { return !!localStorage.getItem(KEY); } catch { return true; } }
export function markOpeningSeen() { try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked */ } }
export function openingWanted(): boolean {
  const p = q();
  if (p.has('opening')) return p.get('opening') !== '0';
  if (p.has('quick') || p.has('noopening') || navigator.webdriver) return false;
  return !openingSeen();
}
/** ?opening on the URL: play it as soon as the title is up (the replay and the tests) */
export const openingForced = () => q().has('opening') && q().get('opening') !== '0';

let playing: Promise<boolean> | null = null;
/** resolves true when it was skipped */
export function playOpening(lab?: import('./film').WakeLab): Promise<boolean> {
  if (playing) return playing;
  playing = (async () => {
    const { Opening } = await import('./film');
    let skipped = false;
    const o = new Opening({ onEnd: (s) => { skipped = s; }, lab });
    await o.finished;
    markOpeningSeen();
    playing = null;
    return skipped;
  })();
  return playing;
}
export function replayOpening() {
  const u = new URL(location.href);
  u.searchParams.set('opening', '1');
  u.searchParams.delete('quick');
  location.href = u.toString();
}
