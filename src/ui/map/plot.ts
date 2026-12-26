// WHAT THE SURVEY KNOWS (round 44): one reading of the level for everything that shows it, the wrist unit's tube
// (src/ui/bandos/pages/map.ts) and the survey table (./table). What the unit has seen, and what stands on it: itself,
// its fallen bodies and its bases (always; on another level, at the door that leads there), the ways out, the tracked
// job, the pins it pressed in; with research (src/game/mapUpgrades.ts) the facilities and whatever moves.
import { G } from '../../game/G';
import { mapRank, MAP_ECHO_R, MAP_PING_R } from '../../game/mapUpgrades';
import { bodies, basesIn, baseBed, doorToward, placeName, type Fallen } from '../../game/body/fallen';
import type { QuestRuntime } from '../../missions/questRuntime';
import type { Player } from '../../entities/player';
import type { Zone } from '../../world/zone';
import { objDef } from '../../world/objects';
import { snd } from '../kit/feel';
import { heldPins, keepPins, pinCap } from '../../game/fn/survey';

export type MarkKind = 'me' | 'body' | 'base' | 'exit' | 'fac' | 'quest' | 'pin' | 'ping';
export interface Mark { kind: MarkKind; key: string; x: number; y: number; /** metres from the unit; on another level null */ far: number | null; icon: string; name: string; body?: Fallen; danger?: boolean; turn?: number }
const FAC: [string, string, RegExp][] = [['coin', 'Press', /hopper|press|crusher/], ['siren', 'Checkpoint', /checkpoint/], ['bolt', 'Generator', /generator/], ['radio', 'Terminal', /terminal|computer|kiosk|console/], ['key', 'Locked', /locked|keypad|safe\b|vault_door/]];

export function zoneNow(): Zone | null { const p = G.local, g = G as unknown as { getZone?: (k: string) => Zone | null }; return p ? g.getZone?.(p.zoneKey) ?? G.zones?.get(p.zoneKey) ?? null : null; }
/** the box of tiles seen, with the unit in it */
export function seenBox(z: Zone, p: Player, pad = 3, min = 6): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = z.W, y0 = z.H, x1 = 0, y1 = 0; const ex = z.explored, px = Math.floor(p.x), py = Math.floor(p.z);
  for (let y = 0; y < z.H; y++) for (let x = 0; x < z.W; x++) if (ex[y * z.W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0: Math.min(x0, px - min) - pad, y0: Math.min(y0, py - min) - pad, x1: Math.max(x1, px + min) + pad, y1: Math.max(y1, py + min) + pad };
}
export function plotMarks(z: Zone, p: Player): Mark[] {
  const out: Mark[] = [], ex = z.explored, far = (x: number, y: number) => Math.max(1, Math.round(Math.hypot(x - p.x, y - p.z)));
  for (const pt of z.portals) if (pt.kind !== 'loop' && ex[z.idx(pt.x, pt.y)]) out.push({ kind: 'exit', key: 'p' + pt.x + ',' + pt.y, x: pt.x + 0.5, y: pt.y + 0.5, far: far(pt.x + 0.5, pt.y + 0.5), icon: 'door', name: 'Way out' });
  if (mapRank('map_plant', 1)) for (const o of z.objects.values()) {
    if (!z.inb(o.x, o.y) || !ex[z.idx(o.x, o.y)]) continue; const f = FAC.find((q) => q[2].test(o.key)); if (f) out.push({ kind: 'fac', key: 'o' + o.x + ',' + o.y, x: o.x + 0.5, y: o.y + 0.5, far: far(o.x + 0.5, o.y + 0.5), icon: f[0], name: objDef(o.key)?.name || f[1] });
  }
  const bed = baseBed();
  for (const zz of G.zones.values()) {
    const own = basesIn(zz), l = zz === z && own.length ? own : own[0] ? [own[0]] : bed?.z === zz.key ? [bed] : [];
    for (const b of l) { const here = zz === z, d = here ? null : doorToward(z, zz.key); if (!here && !d) continue; const x = (here ? b.x : d!.x) + 0.5, y = (here ? b.y : d!.y) + 0.5; out.push({ kind: 'base', key: 'h' + zz.key + b.x + ',' + b.y, x, y, far: here ? far(x, y) : null, icon: 'camp', name: here ? 'Base' : 'Base, ' + placeName(zz.key) }); }
  }
  const q = G.missions?.quests as QuestRuntime | undefined, kq = q?.focus?.(), t = kq ? q!.target(kq) : null;
  if (t && t.zone === z.key) out.push({ kind: 'quest', key: 'task', x: t.x, y: t.z, far: far(t.x, t.z), icon: 'flag', name: String(q!.view?.(kq!)?.title ?? 'Task') });
  const pr = mapRank('map_ping', 2), R = MAP_PING_R[pr] || 0;
  if (R) for (const cr of (G as unknown as { creatures?: { creatures?: Map<number, any> } }).creatures?.creatures?.values?.() ?? []) { if (cr.dead || cr.zoneKey !== z.key || Math.hypot(cr.x - p.x, cr.z - p.z) > R) continue; out.push({ kind: 'ping', key: 'c' + cr.id, x: cr.x, y: cr.z, far: far(cr.x, cr.z), icon: 'skull', name: '???', turn: cr.facing ?? 0 }); }
  pinsOf(z).forEach(([x, y], i) => out.push({ kind: 'pin', key: 'n' + x + ',' + y, x: x + 0.5, y: y + 0.5, far: far(x + 0.5, y + 0.5), icon: 'pin', name: '#' + (i + 1) }));
  for (const b of bodies()) { const here = b.z === z.key, d = here ? null : doorToward(z, b.z); if (!here && !d) continue; const x = here ? b.x : d!.x + 0.5, y = here ? b.y : d!.y + 0.5; out.push({ kind: 'body', key: 'body' + b.id, x, y, far: here ? far(b.x, b.y) : null, icon: 'tag', name: b.name, body: b }); }
  out.push({ kind: 'me', key: 'me', x: p.x, y: p.z, far: 0, icon: 'hand', name: p.name, turn: p.facing });
  return out;
}
export const pinsOf = (z: Zone): [number, number][] => ((z.meta as { mapPins?: [number, number][] }).mapPins ??= heldPins(z));
/** press a pin in (or pull out the one there); false when there is no room for another */
export function togglePin(z: Zone, tx: number, ty: number): 'in' | 'out' | false {
  if (!z.inb(tx, ty)) return false;
  const pins = pinsOf(z), i = pins.findIndex(([x, y]) => Math.abs(x - tx) <= 1 && Math.abs(y - ty) <= 1);
  if (i >= 0) { pins.splice(i, 1); keepPins(z, pins); snd('hover', 2); return 'out'; }
  if (pins.length >= pinCap()) { snd('no'); return false; }
  pins.push([tx, ty]); keepPins(z, pins); snd('pin'); return 'in';
}
/** the suit's own survey takes what the unit walks past, and with the echo a ring round it through the walls */
export function surveyStep() {
  const p = G.local, z = zoneNow(); if (!p || !z) return;
  const fog = (G as unknown as { view?: { vis?: { enabled?: boolean } } }).view?.vis?.enabled, R = Math.max(fog ? 0 : 7, MAP_ECHO_R[mapRank('map_echo', 3)] || 0); if (!R) return;
  const cx = Math.floor(p.x), cy = Math.floor(p.z);
  for (let y = Math.max(0, cy - R); y <= Math.min(z.H - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(z.W - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) z.explored[y * z.W + x] = 1;
}
