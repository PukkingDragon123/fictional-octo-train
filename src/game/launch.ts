// Launch handoff: the title screen writes a launch config to sessionStorage
// and reloads; on boot the config is consumed and the right session starts
// (new world, loaded save, co-op host or co-op client).
// round 22 (load time): the session, the save store and the net are imported when a launch needs them, so the
// title's boot does not parse the whole game first
import type { Appearance } from '../entities/humanRig';
import { loaderText, loaderStage } from '../ui/loading';

interface Char { name: string; app: Appearance; occupation: string; traits: string[] }
export type LaunchConfig =
  | ({ mode: 'new'; sandbox: Record<string, number>; seed: number; directives: boolean } & Char)
  /** a world with nobody in it (src/game/body/world.ts) gets the unit given, else the next one */
  | { mode: 'load'; id: string; unit?: Char }
  | ({ mode: 'host'; server: string; roomName: string; public: boolean; pass: string; saveId?: string; sandbox: Record<string, number>; seed: number; directives: boolean } & Char)
  | ({ mode: 'join'; server: string; room: string; pass: string } & Char);

const KEY = 'noclip.launch';
// window.name survives a reload in the same tab, so it carries the config where sessionStorage is blocked
const NAME_PREFIX = 'noclip.launch:';
export function setLaunch(cfg: LaunchConfig) {
  const json = JSON.stringify(cfg);
  try { sessionStorage.setItem(KEY, json); } catch { /* blocked: window.name below still works */ }
  window.name = NAME_PREFIX + json;
  // a scripted start in the address (?quick, ?seed) would win over what was just asked for
  const u = new URL(location.href);
  for (const k of ['quick', 'intro', 'prologue', 'tutorial', 'seed']) u.searchParams.delete(k);
  if (u.href !== location.href) { try { history.replaceState(null, '', u.href); } catch { /* a sandboxed page: no address to change */ } }
  location.reload();
}
export function takeLaunch(): LaunchConfig | null {
  let s: string | null = null;
  try { s = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch { /* blocked */ }
  if (window.name.startsWith(NAME_PREFIX)) { s = s || window.name.slice(NAME_PREFIX.length); window.name = ''; }
  if (!s) return null;
  try { return JSON.parse(s); } catch { return null; }
}

function bootText(html: string, back = false) {
  // the painted loading screen carries the message when it is up (src/ui/loading.ts)
  if (loaderText(`${html}${back ? '<br><button class="k-end-btn" style="opacity:1;animation:none;margin-top:12px" onclick="location.reload()">Back to the title</button>' : ''}`)) return;
  const b = document.getElementById('boot');
  if (!b) return;
  b.classList.remove('gone');
  b.innerHTML = `<div class="boot-msg">${html}${back ? '<br><button class="k-end-btn" style="opacity:1;animation:none;margin-top:18px" onclick="location.reload()">Back to the title</button>' : ''}</div>`;
}

export async function launch(cfg: LaunchConfig) {
  try {
    const [{ startSession }, { readSave }] = await Promise.all([import('./session'), import('./save')]);
    switch (cfg.mode) {
      case 'new':
        loaderStage(0.7, 'Building the backrooms');
        await new Promise((r) => setTimeout(r, 30));
        startSession({ mode: 'solo', name: cfg.name, app: cfg.app, occupation: cfg.occupation, traits: cfg.traits, seed: cfg.seed, sandbox: cfg.sandbox, directives: cfg.directives });
        break;
      case 'load': {
        bootText('<span class="boot-text">reading the tape…</span>');
        const s = await readSave(cfg.id);
        if (!s) { bootText('That save could not be read.', true); return; }
        if (s.vacant) {
          const { nextUnit } = await import('./body/world');
          const u = cfg.unit ?? nextUnit(s.vacant);
          startSession({ mode: 'solo', ...u, save: s, directives: s.missions?.enabled ?? true, reentry: true });
          break;
        }
        startSession({ mode: 'solo', name: s.player.name, save: s, directives: s.missions?.enabled ?? true });
        break;
      }
      case 'host': {
        bootText('<span class="boot-text">opening a room…</span>');
        const { Net } = await import('../net/net');
        const net = await Net.host(cfg.server, cfg.roomName || cfg.name, { public: cfg.public, pass: cfg.pass });
        const s = cfg.saveId ? await readSave(cfg.saveId) : null;
        if (s?.vacant) { const { nextUnit } = await import('./body/world'); startSession({ mode: 'host', ...nextUnit(s.vacant), save: s, net, directives: s.missions?.enabled ?? true, reentry: true }); }
        else if (s) startSession({ mode: 'host', name: s.player.name, save: s, net, directives: s.missions?.enabled ?? true });
        else startSession({ mode: 'host', net, name: cfg.name, app: cfg.app, occupation: cfg.occupation, traits: cfg.traits, seed: cfg.seed, sandbox: cfg.sandbox, directives: cfg.directives });
        setTimeout(() => (window as any).__game?.ui?.toast?.('ROOM ' + net.room, 'friends join with this code · Esc → Co-op for details', 8), 1500);
        // round 34: the room is a Steam lobby too (friends see Join game), and the gate's switchboard lists it
        void import('../net/lobby').then((L) => L.announceHost(net.room, cfg.server, cfg.roomName || cfg.name, !!cfg.public)).catch(() => undefined);
        break;
      }
      case 'join': {
        bootText(`<span class="boot-text">crossing into room ${cfg.room.toUpperCase()}…</span>`);
        const { Net } = await import('../net/net');
        const { randomAppearance } = await import('../entities/humanRig');
        const hello = { name: cfg.name, app: cfg.app ?? randomAppearance(Math.random), occupation: cfg.occupation, traits: cfg.traits };
        const { net, welcome } = await Net.join(cfg.server, cfg.room, hello, cfg.pass);
        startSession({ mode: 'client', net, welcome, name: cfg.name, app: hello.app, occupation: cfg.occupation, traits: cfg.traits, directives: welcome.missions?.enabled ?? true });
        void import('../core/events').then(({ bus }) => bus.emit('mpJoined', cfg.room)).catch(() => undefined);
        break;
      }
    }
  } catch (e: any) {
    console.error(e);
    bootText(`signal lost<br><span style="color:#a89a72">${String(e?.message || e).replace(/</g, '&lt;')}</span>`, true);
  }
}
