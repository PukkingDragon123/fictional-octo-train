// The end of a run that ends ALIVE (passage out on the coach, the cage or the carriage; the door), and the way back to the
// lab the death report (./index.ts) shares with it (goToLab).
//   OUT   the ending plays (src/game/debt/transport.ts, src/missions)
//   LAB   then the points it earned roll up over it, and the next skill they bring closer fills with colour (./after.ts):
//         To the lab, or Go back in / New unit.
// The books are the death report's own (./stats.ts RunTracker.report(out)).
//   wireRunEnd(g, p, tracker)   once per session; listens for bus 'runEnded' { how }
import { MENU_GOTO_KEY } from './menuGoto';
import { goBackIn, leaveWorld, leftWorld } from '../../game/body/world';
import { bus } from '../../core/events';
import type { Game } from '../../game/game';
import type { Player } from '../../entities/player';
import { G } from '../../game/G';
import { grantResearch } from '../../game/research';
import { flushStats } from '../../game/profile';
import { After } from './after';
import { floatType } from '../kit/type';
import { sfx } from '../menus/sfx';
import type { RunTracker, RunReport } from './stats';

/** back to the Institute, straight into the control room (the research tree) */
export function goToLab() {
  try { sessionStorage.setItem(MENU_GOTO_KEY, 'research'); } catch { /* blocked: the menu opens on the monitors */ }
  const u = new URL(location.href);
  for (const k of ['quick', 'intro', 'prologue', 'tutorial', 'seed']) u.searchParams.delete(k);
  // the loading screen of everything comes up first, so the reload never flashes (src/ui/loading.ts)
  void import('../loading').then((m) => m.showLoading('lab')).catch(() => { /* go anyway */ });
  setTimeout(() => { location.href = u.toString(); }, 450);
}

/** install once per session: a run that ends alive files its report and shows the summary */
export function wireRunEnd(g: Game, p: Player, tracker: RunTracker) {
  let done = false;
  bus.on('runEnded', (e: { how?: string }) => {
    if (done || !p.isLocal || p.body.dead) return;
    done = true;
    let r: RunReport;
    try {
      const how = String(e?.how || '');
      const out = how.startsWith('transport:') ? `Passage out (${how.slice(10)})` : 'Out through the door';
      r = tracker.report(out);
      grantResearch(r.rp, 'run report');
      flushStats();
    } catch (err) { console.warn('run summary', err); return; }
    // round 40: a world that still holds a body or a base stays open for the next unit
    void leaveWorld('home');
    // the ending plays first; the summary rises over it
    setTimeout(() => showSummary(g, p, r), 9000);
  });
}

function showSummary(g: Game, p: Player, r: RunReport) {
  // the ending's own words step back behind it
  for (const e of document.querySelectorAll<HTMLElement>('.dbt-end-inner, .k-ending-inner')) { e.style.transition = 'opacity 1s'; e.style.opacity = '0.2'; }
  const root = document.createElement('div'); root.className = 'rs-root uiscene';
  const fresh = () => { const cfg = { mode: 'new' as const, name: p.name, app: p.app, occupation: p.occupation, traits: [...((p.body as unknown as { traits?: Set<string> }).traits ?? [])], sandbox: { ...(g.sandbox as Record<string, number>) }, seed: Math.floor(Math.random() * 1e9), directives: !!g.missions?.enabled }; import('../../game/launch').then((m) => m.setLaunch(cfg)).catch(() => location.reload()); };
  const after = new After(r.rp, [{ id: 'lab', name: 'To the lab', icon: 'flask', run: () => goToLab() }, leftWorld() ? { id: 'back', name: 'Go back in', icon: 'door', run: () => goBackIn() } : { id: 'new', name: 'New unit', icon: 'dossier', run: fresh }]);
  const big = floatType('+0', 'gold', 5); big.cv.classList.add('rs-big'); root.append(big.cv, after.el); document.body.append(root); void root.offsetWidth; root.classList.add('on'); sfx('clamp', 0.45);
  const t0 = performance.now(), dur = 700 + Math.min(1800, r.rp * 20); let was = -1; const tick = () => { if (!root.isConnected) return; const k = Math.min(1, (performance.now() - t0 - 400) / dur), n = Math.round(Math.max(0, k * (2 - k)) * r.rp); if (n !== was) { was = n; big.set('+' + n); after.count(n); sfx('tick', 0.6); } if (k < 1) requestAnimationFrame(tick); else { after.done(); sfx('unlock', 0.6); } }; tick();
}
