// THE LINES (round 34): what the gate room's switchboard shows and dials. Every game runs over the relay
// (server/server.mjs: a ws room, the browser and the desktop builds alike); Steam, when the desktop wrapper has
// it, is the way friends find each other: a hosted room is also a Steam lobby whose data is the room's address,
// rich presence says where the unit is, and a friend's "Join game" (or an accepted invite) dials that room.
//   relayUrl() / setRelayUrl(u)    the exchange everyone dials (saved like the old co-op panel's field)
//   listLines()                    the public browser: the relay's open rooms and the Steam lobbies, one list
//   knock(server, room, pass)      would that call get in? asked before a unit is made for it
//   announceHost(room, name, pub)  after Net.host: the Steam lobby (friends only, or public) and rich presence
//   onInvite(fn) / takeInvite()    a Steam join request, resolved to a line (held until the hub can take it)
import { defaultServerUrl } from './net';
import { bus } from '../core/events';
import { steamLobbyHost, steamLobbyList, steamLobbyJoin, steamLobbyLeave, steamPresence, steamInvite, onSteamJoin, isDesktop, type SteamLobby } from '../platform/desktop';
import { steamOn } from '../platform/steam';

export interface Line {
  /** the relay room code (what Net.join dials) */
  room: string;
  server: string;
  name: string;
  players: number; max: number;
  locked: boolean;
  /** where the host is (the relay's floor directory), when it says */
  zone?: string; zoneName?: string;
  /** found through Steam (a friend's lobby or a public one) */
  steam?: string; friend?: boolean;
}

const SKEY = 'noclip.server';
export function relayUrl(): string { try { return localStorage.getItem(SKEY) || defaultServerUrl(); } catch { return defaultServerUrl(); } }
export function setRelayUrl(u: string) { try { localStorage.setItem(SKEY, u.trim()); } catch { /* storage blocked */ } }
const httpOf = (ws: string) => { const u = new URL(ws.replace(/^ws/, 'http')); u.pathname = ''; u.search = ''; return u.toString().replace(/\/$/, ''); };

/** the relay's open rooms (with the floor each host is on), then the Steam lobbies not already listed */
export async function listLines(timeoutMs = 4000): Promise<{ lines: Line[]; relay: boolean; steam: boolean }> {
  const server = relayUrl();
  const out: Line[] = [];
  let relay = false;
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const to = setTimeout(() => ac?.abort(), timeoutMs);
  try {
    const base = httpOf(server);
    const [rooms, floors] = await Promise.all([
      fetch(base + '/rooms', { signal: ac?.signal, cache: 'no-store' }).then((r) => r.json() as Promise<{ room: string; name: string; players: number; max: number; locked: boolean }[]>),
      fetch(base + '/floors', { signal: ac?.signal, cache: 'no-store' }).then((r) => r.json() as Promise<{ room: string; zone: string; zoneName: string }[]>).catch(() => [] as { room: string; zone: string; zoneName: string }[]),
    ]);
    relay = true;
    const fl = new Map(floors.map((f) => [f.room, f] as const));
    for (const r of rooms) out.push({ room: r.room, server, name: r.name, players: r.players, max: r.max, locked: r.locked, zone: fl.get(r.room)?.zone, zoneName: fl.get(r.room)?.zoneName });
  } catch { /* the exchange is not answering */ }
  finally { clearTimeout(to); }
  let steam = false;
  if (steamOn()) {
    const lobbies = await steamLobbyList();
    steam = true;
    for (const l of lobbies) { const line = lineOf(l); if (line && !out.some((q) => q.room === line.room && q.server === line.server)) out.push(line); }
  }
  return { lines: out, relay, steam };
}
/** does this code get in? '' = yes (or a relay that cannot say), else what is wrong: the code, the password, a full room, or nobody at the other end */
export function knock(server: string, room: string, pass: string, ms = 8000): Promise<'' | 'room' | 'pass' | 'full' | 'relay'> {
  return new Promise((res) => {
    let ws: WebSocket, open = false; const done = (v: '' | 'room' | 'pass' | 'full' | 'relay') => { clearTimeout(to); try { ws.onclose = null; ws.close(); } catch { /* never opened */ } res(v); }, to = setTimeout(() => done(open ? '' : 'relay'), ms);
    try { ws = new WebSocket(server); } catch { done('relay'); return; }
    ws.onopen = () => { open = true; ws.send(JSON.stringify({ t: 'knock', room, pass })); }; ws.onclose = () => done('relay');
    ws.onmessage = (e) => { try { const m = JSON.parse(String(e.data)); if (m.t === 'knock') done(m.no || ''); } catch { /* not ours */ } };
  });
}
function lineOf(l: SteamLobby, friend = false): Line | null {
  const d = l.data ?? {};
  if (!d.room || !d.server) return null;
  return { room: d.room, server: d.server, name: d.name || 'Operator', players: Math.max(1, l.n || 1), max: l.max || 8, locked: d.locked === '1', zone: d.zone, zoneName: d.zoneName, steam: l.id, friend };
}

/** a room hosted: on Steam it becomes a lobby friends can join (and a public one in the browser when it is public) */
export async function announceHost(room: string, server: string, name: string, pub: boolean) {
  bus.emit('mpHosted', { room });
  if (!isDesktop() || !steamOn()) return;
  const id = await steamLobbyHost({ public: pub, max: 8, data: { room, server, name, locked: pub ? '0' : '1', game: 'limbo-phobia' } });
  void steamPresence({ status: 'Hosting a team in the backrooms', steam_display: '#Status', steam_player_group: room, steam_player_group_size: '1' });
  return id;
}
export async function leaveLines() { await steamLobbyLeave(); }
/** the Steam invite dialog for the hosted lobby (or the friends list); without Steam: false */
export async function inviteFriends(): Promise<boolean> { bus.emit('mpInvite'); return steamInvite(); }

// ---------------------------------------------------------------- invites in
let pending: Line | null = null;
const subs = new Set<(l: Line) => void>();
export function onInvite(fn: (l: Line) => void): () => void { subs.add(fn); if (pending) fn(pending); return () => subs.delete(fn); }
export function takeInvite(): Line | null { const p = pending; pending = null; return p; }
let wired = false;
/** listen for Steam join requests (once, at boot) */
export function wireInvites() {
  if (wired) return;
  wired = true;
  onSteamJoin(async (id) => {
    const l = await steamLobbyJoin(id);
    const line = l && lineOf(l, true);
    if (!line) return;
    pending = line;
    bus.emit('mpInviteIn', line);
    for (const f of subs) { try { f(line); } catch (e) { console.warn('invite', e); } }
  });
}
