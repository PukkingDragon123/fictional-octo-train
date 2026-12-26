// BEFORE THE DOOR (round 50, docs/CORE_LOOP.md "Progression"): what the skill tree sends down with a new unit, and the few
// things asked of the player as it wakes. Nothing is asked before its node is open.
//   recall       the last unit's skills are written down at its end; the next one starts with half of each
//   locker_room  dressed for where it wakes: a winter coat in the cold, rubber where there is water, leather elsewhere
//   crt_bank     where it wakes: any bed a unit built, the relay held last, the way in (levels with a body in them say so)
//   armoury      one Institute weapon. The baton is always there; the others are on the house until one is lost, then dollars
//   break_room   coffee, tea or soup: DRINK_H game hours without tiredness, fear or hunger
// The answers are asked for in the game's floating words (src/ui/holo/floatChoices.ts), one after another, once a unit.
//   recallSkills(p) / issueClothes(p, zone)   the silent part
//   ask()              the questions this unit still has coming; answer(id, pick) does what a pick does (tests, rooms of the lab)
import { G } from './G';
import type { Game } from './game';
import type { Player } from '../entities/player';
import { bus } from '../core/events';
import { file, saveFile } from './meridian';
import { hasNode } from './research';
import { dollars, spendDollars } from './economy/money';
import { hasItemDef } from '../items/item';
import { createItem as newItem } from '../items/factory';
import { zoneSpec } from '../world/worldGraph';
import { floorDef } from '../world/defs';
import { objDef } from '../world/objects';
import { bodies } from './body/fallen';
import type { Zone } from '../world/zone';
import type { SkillKey } from '../survival/traits';

interface Rec { skills?: Record<string, number>; out?: string | null; owed?: string[]; hot?: { run: number; kind: Hot; until: number } | null }
export type Hot = 'coffee' | 'tea' | 'soup';
export const DRINK_H = 6;
const rec = (): Rec => { const f = file() as unknown as { depart?: Rec }; return (f.depart ??= {}); };

// ---------------------------------------------------------------- recall
const BASE: Partial<Record<SkillKey, number>> = { fitness: 5, strength: 5 };
function writeDown(p: Player) { const s = p.body.skills; rec().skills = Object.fromEntries(Object.keys(s).map((k) => [k, s[k as SkillKey].level])); saveFile(); }
export function recallSkills(p: Player): number {
  const was = rec().skills; let n = 0;
  if (!was || !hasNode('recall')) return 0;
  for (const k of Object.keys(p.body.skills) as SkillKey[]) { const b = BASE[k] ?? 0, lv = b + Math.ceil(Math.max(0, (was[k] ?? 0) - b) / 2), s = p.body.skills[k]; if (lv > s.level) { s.level = lv; s.xp = 0; n++; } }
  return n;
}

// ---------------------------------------------------------------- clothes
/** how much of a level's floor is under water */
const wet = (z: Zone) => { let n = 0, all = 0; for (let i = 0; i < z.floor.length; i += 7) if (z.floor[i]) { all++; if (floorDef(z.floor[i])?.water) n++; } return all ? n / all : 0; };
export function clothesFor(z: Zone): string[] {
  if (z.env.temp <= 14) return ['coat_winter', 'boots_work', 'gloves_work'];
  if (wet(z) > 0.06) return ['raincoat', 'gloves_rubber'];
  if (/garage|site|yard|market|rail|metro|station/.test(z.key)) return ['vest_hiviz', 'boots_work', 'gloves_work'];
  return ['jacket_leather', 'gloves_work'];
}
export function issueClothes(p: Player, z: Zone): string[] {
  if (!hasNode('locker_room')) return [];
  const got: string[] = [];
  for (const k of clothesFor(z)) { if (!hasItemDef(k)) continue; const it = newItem(k); p.inv.add(it); p.wear(it); got.push(k); }
  return got;
}

// ---------------------------------------------------------------- where it wakes
export interface Wake { id: string; z: string; x: number; y: number; label: string }
export function wakePlaces(): Wake[] {
  const out: Wake[] = [], nm = (k: string) => zoneSpec(k)?.name ?? k, lost = new Set(bodies().map((b) => b.z)), body = (k: string) => (lost.has(k) ? ', by a body' : '');
  for (const z of G.zones.values()) for (const o of z.objects.values()) if (o.state?.built && objDef(o.key)?.tags?.includes('bed')) out.push({ id: `bed:${z.key}:${o.uid}`, z: z.key, x: o.x, y: o.y, label: `${nm(z.key)}, a bed${body(z.key)}` });
  const cp = (G as unknown as { checkpoint?: { zone: string; x: number; y: number } | null }).checkpoint;
  if (cp) out.push({ id: 'relay', z: cp.zone, x: cp.x, y: cp.y, label: `${nm(cp.zone)}, the relay${body(cp.zone)}` });
  const z = G.getZone('lobby'), sp = (z.meta.spawn as [number, number] | undefined) ?? [10, 10];
  out.push({ id: 'in', z: z.key, x: sp[0], y: sp[1], label: `${nm('lobby')}, the way in` });
  return out.slice(0, 5);
}

// ---------------------------------------------------------------- the rack
export const RACK: { key: string; name: string; cost: number; with: string[] }[] = [
  { key: 'custody_baton', name: 'Baton', cost: 0, with: [] },
  { key: 'fire_axe', name: 'Fire axe', cost: 90, with: [] },
  { key: 'nail_gun', name: 'Nail gun', cost: 140, with: ['nails', 'battery'] },
  { key: 'flare_gun', name: 'Flare gun', cost: 120, with: ['flare', 'flare', 'flare'] },
];
/** what a weapon costs this unit: nothing until one like it was lost */
export const rackPrice = (key: string) => (rec().owed?.includes(key) ? RACK.find((w) => w.key === key)?.cost ?? 0 : 0);
export function takeWeapon(p: Player, key: string): boolean {
  const w = RACK.find((q) => q.key === key), cost = rackPrice(key);
  if (!w || !hasNode('armoury') || (cost && !spendDollars(cost, 'the rack'))) return false;
  const it = newItem(w.key); p.inv.add(it); for (const k of w.with) if (hasItemDef(k)) p.inv.add(newItem(k));
  if (!p.handR) p.equip(it, 'R');
  const r = rec(); r.owed = (r.owed ?? []).filter((k) => k !== key); r.out = key; saveFile(); bus.emit('inventoryChanged', p);
  return true;
}
/** the unit's end: a weapon that did not come home with it is owed for */
function settleRack(p: Player, home: boolean) { const r = rec(); if (r.out && !(home && p.allItems().some((i) => i.key === r.out)) && r.out !== RACK[0].key) r.owed = [...new Set([...(r.owed ?? []), r.out])]; r.out = null; saveFile(); }

// ---------------------------------------------------------------- the cup
export function drinkHot(kind: Hot) { if (!hasNode('break_room')) return; rec().hot = { run: file().runs, kind, until: G.clock.hours + DRINK_H }; saveFile(); }
export function hotNow(): Hot | null { const h = rec().hot; return h && h.run === file().runs && G.clock.hours < h.until && G.clock.hours > h.until - DRINK_H - 0.5 ? h.kind : null; }
const CUP: Record<Hot, string[]> = { coffee: ['fatigue'], tea: ['panic', 'stress'], soup: ['hunger'] };
const held: Record<string, number> = {};
function cup(p: Player) {
  const k = hotNow(), b = p.body as unknown as Record<string, number>;
  if (!k) { for (const q in held) delete held[q]; return; }
  for (const f of CUP[k]) { held[f] = Math.min(held[f] ?? b[f], b[f]); b[f] = held[f]; }
}

// ---------------------------------------------------------------- the questions
export interface Question { id: 'wake' | 'weapon' | 'cup'; opts: { id: string; label: string }[] }
export function ask(o: { reentry?: boolean } = {}): Question[] {
  const q: Question[] = [];
  if (o.reentry && hasNode('crt_bank')) { const w = wakePlaces(); if (w.length > 1) q.push({ id: 'wake', opts: w }); }
  if (hasNode('armoury')) q.push({ id: 'weapon', opts: RACK.filter((w) => rackPrice(w.key) <= dollars()).map((w) => ({ id: w.key, label: w.name + (rackPrice(w.key) ? `, $${rackPrice(w.key)}` : '') })) });
  if (hasNode('break_room')) q.push({ id: 'cup', opts: [{ id: 'coffee', label: 'Coffee' }, { id: 'tea', label: 'Tea' }, { id: 'soup', label: 'Soup' }] });
  return q;
}
export function answer(id: Question['id'], pick: string) {
  const p = G.local as Player | null; if (!p) return;
  if (id === 'weapon') takeWeapon(p, pick);
  else if (id === 'cup') drinkHot(pick as Hot);
  else { const w = wakePlaces().find((q) => q.id === pick); if (w) { const z = G.getZone(w.z), [x, y] = G.nearestWalkable(z, w.x, w.y); G.placePlayer(p, w.z, x, y, 0); void import('./body/world').then((m) => m.clearWake(w.z, x, y)); } }
}

/** the session's hook: the end of a unit, the cup, and (a fresh unit) the questions once it is up */
export function installDepart(g: Game, p: Player, o: { fresh: boolean; reentry: boolean }) {
  bus.on('death', (pl: Player) => { if (pl === p) { writeDown(p); settleRack(p, false); } });
  bus.on('runEnded', () => { if (!p.body.dead) { writeDown(p); settleRack(p, true); } });
  let t = 0, dress = o.fresh, todo: Question[] | null = o.fresh ? null : [], open: { close(): void } | null = null;
  g.addSystem({ name: 'depart', update: (dt: number) => {
    if (p.body.dead) { open?.close(); open = null; todo = []; return; }
    cup(p);
    if (/^intro/.test(p.zoneKey)) return;
    if (dress) { dress = false; issueClothes(p, G.getZone(p.zoneKey)); }
    if (todo && !todo.length && !open) return;
    if ((t += dt) < 2.5 || open) return;
    void Promise.all([import('./cine'), import('../ui/loading')]).then(([c, l]) => { if (c.cineRunning() || l.isLoading()) { t = 1.5; return; } todo ??= ask(o); next(); });
    t = -1e9;
  } });
  const next = () => {
    const q = todo?.shift(); if (!q) { open = null; todo = []; return; }
    void import('../ui/holo/floatChoices').then(({ floatChoices }) => {
      const go = () => { open = null; setTimeout(next, 500); };
      open = floatChoices(q.opts, { side: 'right', onPick: (id) => { answer(q.id, id); go(); }, onCancel: go });
    });
  };
}
