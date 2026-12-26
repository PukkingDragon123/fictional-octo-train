// BLUEPRINTS (round 17; the pages of the Institute's book since round 50): what a unit knows how to put up. Every piece
// is a page ('bp:<piece>' in src/game/book.ts) but the first seven. The rest are learned, for good:
//   - from its node of the skill tree (src/game/archive/gives.ts)
//   - from a Rolled Blueprint or a Sealed Plan Tube, found as loot: read it (the ReadAction). It always has something the
//     book is missing, a piece and a recipe (src/craft/pages.ts), and each run's first level below the Lobby has one
//   - from a built example, scanned: a derelict piece some earlier unit left in the level, or the ordinary furniture it
//     is copied from (a locker, a stove, a generator...)
//   - from Dr. Calder's First Camp lessons (src/build/firstCamp.ts teaches on completion)
// The tray (src/build/bp/tray.ts) shows only what is known, and what is next in the Archive as a faint ink outline.
import { G } from '../game/G';
import { bus } from '../core/events';
import { FIRST_PIECES, GIVES, PIECE_NODE } from '../game/archive/gives';
import { cell } from '../game/archive/cells';
import { knowsPage, learnPages, sheetPages } from '../craft/pages';
import { op } from '../game/ops';
import { addStat, stat } from '../game/profile';
import { objDef } from '../world/objects';
import { floorDef } from '../world/defs';
import { createItem, serializeItem } from '../items/factory';
import { itemDef, type Item } from '../items/item';
import { lootTable } from '../items/loot';
import './shelves';
import { defPiece, PIECES, piece, pieceForObj, type Piece } from './pieces';
import type { Player } from '../entities/player';
import type { TileObject, Zone } from '../world/zone';

// the fire pit: a basic piece (the ordinary Fire Pit object, lit with the usual verbs)
defPiece({ key: 'campfire', name: 'Fire Pit', cat: 'kitchen', kind: 'obj', obj: 'campfire_unlit', h: 0.4, cost: [['plank', 2], ['rag', 1]], weld: 2.5, join: 'nail', stats: { comfort: 2, food: 1 }, desc: 'A ring of broken tile round a nest of split planks. Light it, cook on it, sit by it.' });

/** known from the start */
export const BASIC = new Set(FIRST_PIECES);
/** what a rolled blueprint can be (common, early) and what a sealed tube can be (machines, metal) */
const SHEET_POOL = ['plank_wall', 'plank_door', 'lantern', 'tripwire', 'rain_barrel', 'table', 'cot', 'locker', 'stove', 'strip_light', 'planter', 'rain', 'pipe_rail', 'deck', 'steps', 'plate_wall', 'metal_barricade', 'spikes', 'jaw_trap', 'fungus_bed',
  'plank_floor', 'plank_chair', 'floor_lamp', 'lamp_pole', 'shelving', 'counter', 'dining_table', 'potted_plant', 'poster', 'pallet', 'filing_cabinet', 'painting', 'tool_chest', 'rug', 'armchair', 'bookshelf', 'tall_plant', 'scarecrow', 'wall_clock', 'sofa', 'television', 'piano',
  'sew_table', 'med_table'];
const TUBE_POOL = ['hatch', 'mech_bench', 'compactor', 'gen_rig', 'pole', 'work_lamp', 'condenser', 'still', 'siren', 'radio', 'hydro', 'pen', 'steel_wall', 'steel_door', 'machine_bench', 'elec_bench', 'portable_gen', 'floodlight'];
/** derelict pieces an earlier unit left in the levels (src/build/gather.ts places them): scan one to learn it */
export const DERELICT = ['locker', 'stove', 'planter', 'cot', 'table', 'strip_light', 'still', 'condenser', 'rain', 'hydro', 'compactor', 'gen_rig', 'radio', 'mech_bench', 'metal_barricade'];
/** ordinary furniture a piece is copied from (object key pattern -> piece) */
const COPIED: [RegExp, string][] = [
  // (round 43: the things that are the thing itself come first)
  [/^shelf_metal$/, 'shelving'], [/^tool_chest$/, 'tool_chest'], [/^filing_cabinet$/, 'filing_cabinet'], [/^(table_dining|table_round)$/, 'dining_table'], [/counter_kitchen|counter_sink/, 'counter'],
  [/^generator$/, 'portable_gen'], [/lamp_floor|lamp_table/, 'floor_lamp'], [/lamp_post|street_light|camp_lamp/, 'lamp_pole'], [/floodlight|surgical_light/, 'floodlight'], [/^chair_|_chair$/, 'plank_chair'], [/armchair|wingchair/, 'armchair'], [/sofa/, 'sofa'],
  [/bookshelf|library_shelf/, 'bookshelf'], [/^painting$/, 'painting'], [/poster/, 'poster'], [/clock/, 'wall_clock'], [/^tv_/, 'television'], [/piano/, 'piano'], [/plant_tall/, 'tall_plant'], [/^plant_potted$|potted_plants/, 'potted_plant'],
  [/rug$|carpet$/, 'rug'], [/^pallet/, 'pallet'], [/scarecrow/, 'scarecrow'], [/sewing/, 'sew_table'], [/medical_cabinet|operating_table/, 'med_table'], [/lab_bench|microscope/, 'research_table'], [/electrical_cabinet|breaker_panel/, 'elec_bench'],
  [/locker/, 'locker'], [/(^|_)(bed|cot|bunk)(_|$)/, 'cot'], [/(^|_)table(_|$)|desk/, 'table'], [/stove|oven|range/, 'stove'],
  [/generator/, 'gen_rig'], [/radio/, 'radio'], [/workbench/, 'mech_bench'], [/water_barrel|rain_barrel|drum/, 'rain'],
  [/planter|flower_box/, 'planter'], [/barricade/, 'metal_barricade'], [/light_fluoro|strip_light|work_light/, 'strip_light'],
  [/shelf|shelving/, 'locker'], [/fence|railing/, 'pipe_rail'], [/lantern|lamp_oil/, 'lantern'],
];
/** taught by Dr. Calder's First Camp tasks: quest key -> pieces (src/build/firstCamp.ts) */
export const TASK_TEACH: Record<string, string[]> = {
  fc_salvage: ['lantern'], fc_flag: ['plank_wall'], fc_store: ['plank_door'], fc_walls: ['tripwire', 'rain_barrel'],
  fc_bench: ['table', 'strip_light'], fc_bed: ['cot'], fc_watch: ['siren'],
};
const TASK_TITLE: Record<string, string> = { fc_salvage: 'Salvage', fc_flag: 'Plant a Flag', fc_store: 'Somewhere to Put Things', fc_walls: 'Four Walls', fc_bench: 'A Bench', fc_bed: 'A Bed of Your Own', fc_watch: 'Night Watch' };

/** does this unit know how to build it */
export const knowsBlueprint = (p: Player | null | undefined, pc: Piece): boolean => BASIC.has(pc.key) || (!!p && knowsPage(p, 'bp:' + pc.key));
/** every piece this unit knows */
export const knownPieces = (p: Player | null | undefined) => PIECES.filter((pc) => knowsBlueprint(p, pc));

/** where a locked piece's blueprint can be had (shown on the shelf and under the ghost) */
export function whereToFind(pc: Piece): string {
  const out: string[] = [];
  for (const [q, keys] of Object.entries(TASK_TEACH)) if (keys.includes(pc.key)) { out.push(`Dr. Calder's task "${TASK_TITLE[q] ?? q}"`); break; }
  if (DERELICT.includes(pc.key)) out.push('scan a derelict one');
  else if (COPIED.some(([, k]) => k === pc.key)) out.push('scan one in the levels');
  if (TUBE_POOL.includes(pc.key)) out.push('a sealed plan tube'); else if (SHEET_POOL.includes(pc.key)) out.push('a rolled blueprint');
  const c = cell(PIECE_NODE.get(pc.key) ?? ''); if (c) out.push(c.title + ' in the Archive');
  return out.slice(0, 3).join(' · ');
}

/** the ways to a piece ([]: none at all, which scripts/archivecheck.mjs refuses) */
export const pieceWays = (k: string): string[] => [
  BASIC.has(k) && 'first', PIECE_NODE.has(k) && !GIVES[PIECE_NODE.get(k)!].soon && 'node', Object.values(TASK_TEACH).some((l) => l.includes(k)) && 'lesson',
  SHEET_POOL.includes(k) && 'sheet', TUBE_POOL.includes(k) && 'tube', (DERELICT.includes(k) || COPIED.some(([, c]) => c === k)) && 'scan',
].filter((x): x is string => !!x);

/** learn a piece's blueprint; true if it was new */
export function learnBlueprint(p: Player | null | undefined, key: string, how: string, quiet = false): boolean {
  const pc = piece(key);
  if (!pc || !p || knowsBlueprint(p, pc)) return false;
  p.knownRecipes.add('bp:' + key);
  if (!quiet && p === G.local) {
    G.audio?.ui?.('nodeUnlock', 0.55);
    bus.emit('halo', p, 'Blueprint: ' + pc.name, 'good');
    bus.emit('subtitle', { who: 'BUILD KIT', text: `BLUEPRINT LEARNED · ${pc.name.toUpperCase()} · ${how}`, dur: 3.2, style: 'radio' });
  }
  G.missions?.set?.('bp:learned');
  bus.emit('blueprintLearned', p, key, how);
  return true;
}

/** read a rolled blueprint or a sealed tube: a piece (a tube: two) and a recipe the book does not have yet */
function readPlans(p: Player, it: Item) {
  const tube = it.key === 'blueprint_tube';
  const got = sheetPages(p, it.uid, tube ? TUBE_POOL : SHEET_POOL, tube ? 2 : 1, it.data?.page ?? it.data?.piece);
  // (a full book: the paper is worth its few dollars to the press, and stays in the pack)
  if (!got.length) { bus.emit('think', p, 'Nothing on it the Institute does not have.'); return; }
  got.filter((k) => k.startsWith('bp:')).forEach((k, i) => setTimeout(() => learnBlueprint(p, k.slice(3), tube ? 'PLAN TUBE' : 'ROLLED BLUEPRINT'), i * 1400));
  learnPages(p, got.filter((k) => !k.startsWith('bp:')), 'sheet', it.key);
  p.removeItem(it);
  bus.emit('inventoryChanged', p);
}

/** a scan finished: a built example (or what a piece is copied from) teaches it */
function scanned(key: string) {
  const p = G.local; if (!p) return;
  const pc = pieceForObj(key) ?? piece(COPIED.find(([re]) => re.test(key))?.[1] ?? '');
  if (pc) learnBlueprint(p, pc.key, 'SCANNED');
}

/** the first level below the Lobby in every run has one sheet for certain, a short walk from the way in (the profile's
 *  stat 'sheet_due' is set when a unit goes down: src/game/metaRun.ts) */
function sureSheet(z: Zone, p: Player) {
  if (!stat('sheet_due') || z.key.startsWith('lobby') || z.key.startsWith('intro') || z.key === 'reality') return;
  const x0 = Math.floor(p.x), y0 = Math.floor(p.z), at = new Map([[z.idx(x0, y0), 0]]), q: [number, number][] = [[x0, y0]], spots: [number, number][] = [];
  while (q.length) {
    const [x, y] = q.shift()!, d = at.get(z.idx(x, y))!;
    if (d >= 4 && !z.objectsAt(x, y).length) spots.push([x, y]);
    if (d < 11) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = z.idx(x + dx, y + dy);
      if (z.edgeBlocks(x, y, dx, dy) || at.has(i) || !z.floor[i] || z.solid[i] || floorDef(z.floor[i])?.water) continue;
      at.set(i, d + 1); q.push([x + dx, y + dy]);
    }
  }
  if (!spots.length) return;
  addStat('sheet_due', -stat('sheet_due'));
  const [x, y] = spots[Math.floor(Math.random() * spots.length)];
  op('dropFloor', { z: z.key, item: serializeItem(createItem('blueprint_sheet')), x: x + 0.5, zz: y + 0.5 });
}

let wired = false;
export function wireBlueprints() {
  if (wired) return;
  wired = true;
  bus.on('read', (p: Player, it: Item) => { if (p === G.local && (it?.key === 'blueprint_sheet' || it?.key === 'blueprint_tube')) readPlans(p, it); });
  bus.on('enterZone', (z: Zone, p: Player) => { if (p === G.local && z) setTimeout(() => { if (G.local?.zoneKey === z.key) sureSheet(z, G.local); }, 1500); });
  bus.on('scanEntry', (e: { kind: string; key: string }) => { if (e?.kind === 'object' || e?.kind === 'artefact') scanned(e.key); });
  // the floating label over a derelict piece whose plan the unit does not have: [Q] Scan
  const g = G as unknown as { ctxHooks?: ((p: Player, touch: boolean) => unknown[])[] };
  (g.ctxHooks ||= []).push((p: Player) => {
    if (p.body.dead || G.build?.active) return [];
    const sc = (G as unknown as { scan?: { canScan?: () => boolean; targetOf?: (t: unknown) => unknown; begin?: (t: unknown) => boolean } }).scan;
    if (!sc?.begin) return [];
    for (const o of (G.interact?.objectsNear?.(p, 2.2) || []) as TileObject[]) {
      const pc = o.state?.derelict ? pieceForObj(o.key) : null;
      if (!pc || knowsBlueprint(p, pc)) continue;
      const d = objDef(o.key);
      const at = { x: o.x + 0.5, y: (p.y ?? 0) + Math.min(2, d?.height ?? 1) + 0.3, z: o.y + 0.5 };
      return [{ id: 'bp_scan', label: 'Scan', icon: 'scan', key: 'Q', run: () => sc.begin!(sc.targetOf!({ kind: 'object', obj: o })), head: 'Scan for the blueprint', name: 'Derelict ' + pc.name, tgt: 'o:' + o.uid, anchor: () => at }];
    }
    return [];
  });
  // the plans turn up where tools, drawings and other people's camps are kept
  const add = (table: string, entries: [string, number][]) => {
    const t = lootTable(table); if (!t) return;
    for (const e of entries) if (!t.entries.some((x) => x[0] === e[0])) t.entries.push(e);
  };
  add('maintenance', [['blueprint_sheet', 1.4], ['blueprint_tube', 0.4]]);
  add('toolbox', [['blueprint_sheet', 0.8]]);
  add('tool_shelf', [['blueprint_sheet', 1]]);
  add('garage_shelf', [['blueprint_sheet', 1]]);
  add('store_hardware', [['blueprint_sheet', 1], ['blueprint_tube', 0.5]]);
  add('office_desk', [['blueprint_sheet', 0.4]]);
  add('filing', [['blueprint_sheet', 0.6], ['blueprint_tube', 0.2]]);
  add('survivor_stash', [['blueprint_sheet', 1.6], ['blueprint_tube', 0.8]]);
  add('camp_supplies', [['blueprint_sheet', 1.4], ['blueprint_tube', 0.5]]);
  add('crate_supplies', [['blueprint_sheet', 0.8]]);
  add('security_office', [['blueprint_tube', 0.4]]);
  add('lab_cabinet', [['blueprint_tube', 0.5]]);
  void itemDef;
}
