// ROUND 43: what the thin shelves were missing. Furniture the levels already have, put up from the same salvage as the
// rest of a camp: floors, lamps, shelves, chairs, a kitchen, things to look at. All of it is learned the usual ways
// (scan one in the levels, a rolled blueprint, src/build/blueprints.ts). The four new crafting tables are here too
// (models: src/content/furniture/zz_tables.ts; what is made at each: src/craft/tables/kinds.ts).
import { defPiece, type Piece } from './pieces';

const o = (key: string, name: string, cat: Piece['cat'], obj: string, h: number, cost: [string, number][], weld: number, x: Partial<Piece>, desc: string): Piece =>
  ({ key, name, cat, kind: 'obj', obj, h, cost, weld, join: 'nail', desc, ...x });

export const SHELVES: Piece[] = [
  // ---- floors and stairs
  o('plank_floor', 'Plank Floor', 'floors', 'bld_plank_floor', 0.06, [['plank', 1], ['nails', 1]], 1.5, {}, 'Boards laid over the carpet. They creak where you expect them to.'),
  o('pallet', 'Pallet Step', 'floors', 'pallet', 0.15, [['plank', 2], ['nails', 2]], 2, {}, 'Up off the damp.'),
  o('rug', 'Persian Rug', 'floors', 'ht_rug', 0.03, [['cloth', 3], ['thread', 1]], 3, { w: 3, d: 2, stats: { comfort: 2 } }, 'A red rug on a yellow carpet. It helps.'),
  // ---- power
  o('portable_gen', 'Portable Generator', 'power', 'generator', 0.8, [['motor', 1], ['steel_frame', 1], ['wire', 2], ['pipe', 1]], 8, { join: 'weld', node: 'bp_gen_rig', stats: { power: 4 }, station: 'power' }, 'Pull cord, choke, prayer. Two thirds of a rig for two thirds of the parts.'),
  // ---- light
  o('floor_lamp', 'Floor Lamp', 'light', 'lamp_floor', 1.6, [['lightbulb', 1], ['wire', 1], ['pipe', 1]], 2, { stats: { comfort: 2, power: -1 } }, 'A shade and a warm bulb. A corner to sit in.'),
  o('lamp_pole', 'Lamp Pole', 'light', 'camp_lamp', 2.2, [['plank', 1], ['glass_shard', 1], ['rag', 1]], 2, { stats: { comfort: 1 } }, 'A pole, a hook, a light. For the way in.'),
  o('floodlight', 'Work Light', 'light', 'zw_floodlight', 1.6, [['lightbulb', 2], ['wire', 2], ['scrap_metal', 2]], 3, { node: 'bp_wiring', stats: { comfort: 1, power: -1 } }, 'Two bulbs on a yellow stand. Nothing hides in front of it.'),
  // ---- storage
  o('shelving', 'Steel Shelving', 'storage', 'shelf_metal', 1.8, [['sheet_metal', 1], ['pipe', 2]], 4, { join: 'weld', station: 'store' }, 'Four shelves, bolted.'),
  o('tool_chest', 'Rolling Tool Chest', 'storage', 'tool_chest', 1.0, [['sheet_metal', 2], ['scrap_metal', 2]], 5, { join: 'weld', station: 'store' }, 'Drawers that run on bearings.'),
  o('filing_cabinet', 'Filing Cabinet', 'storage', 'filing_cabinet', 1.3, [['sheet_metal', 1], ['scrap_metal', 1]], 3, { join: 'weld', station: 'store' }, 'Three drawers. Narrow, stubborn, dry inside.'),
  // ---- crafting tables
  o('sew_table', 'Sewing Table', 'tables', 'bld_sew_table', 1.25, [['plank', 3], ['nails', 4], ['gear', 1], ['spring', 1]], 5, { w: 2, d: 1, node: 'rc_tailor', stats: { comfort: 1 }, station: 'forge' }, 'A treadle machine on an iron stand, a lamp, a tin of pins.'),
  o('med_table', 'Medical Table', 'tables', 'bld_med_table', 1.35, [['sheet_metal', 2], ['pipe', 2], ['glass_shard', 2]], 5, { w: 2, d: 1, join: 'weld', node: 'rc_field_medic', stats: { comfort: 1 }, station: 'forge' }, 'White enamel, a burner, a rack of flasks, a mortar.'),
  o('elec_bench', 'Electronics Bench', 'tables', 'bld_elec_bench', 1.45, [['steel_frame', 1], ['plank', 2], ['wire', 3], ['electronics_scrap', 2]], 6, { w: 2, d: 1, node: 'bp_wiring', stats: { comfort: 1 }, station: 'forge' }, 'An iron, a ring lamp, a scope that still draws a line.'),
  o('research_table', 'Research Table', 'tables', 'bld_research_table', 1.3, [['plank', 4], ['nails', 4], ['glass_shard', 1], ['scrap_metal', 1]], 5, { w: 2, d: 1, node: 'rc_edgework', stats: { comfort: 1 }, station: 'forge' }, 'A lens on an arm, a tray for the pieces, paper for what you learn.'),
  // ---- beds and comfort
  o('plank_chair', 'Plank Chair', 'comfort', 'chair_built', 0.9, [['plank', 2], ['nails', 2]], 2, { stats: { comfort: 1 } }, 'Sit down. Nobody else will tell you to.'),
  o('armchair', 'Armchair', 'comfort', 'armchair', 0.95, [['plank', 2], ['cloth', 2], ['spring', 1]], 4, { stats: { comfort: 3 } }, 'Springs, stuffing, a dent the shape of somebody.'),
  o('sofa', 'Sofa', 'comfort', 'sofa', 0.85, [['plank', 4], ['cloth', 3], ['spring', 2]], 6, { w: 2, d: 1, stats: { comfort: 4 } }, 'Long enough to sleep on. Just.'),
  // ---- kitchen
  o('counter', 'Kitchen Counter', 'kitchen', 'counter_kitchen', 0.95, [['plank', 3], ['sheet_metal', 1], ['nails', 3]], 4, { stats: { comfort: 1, food: 1 } }, 'A worktop, a drawer, a cupboard.'),
  o('dining_table', 'Dining Table', 'kitchen', 'table_dining', 0.8, [['plank', 4], ['nails', 4]], 4, { w: 2, d: 1, stats: { comfort: 2 } }, 'Room for four. Set it for one.'),
  // ---- farm
  o('scarecrow', 'Scarecrow', 'farm', 'scarecrow', 1.8, [['plank', 1], ['cloth', 1], ['rag', 2]], 2.5, { stats: { def: 1 } }, 'It keeps something away. Best not to ask what.'),
  // ---- decor
  o('potted_plant', 'Potted Plant', 'decor', 'plant_potted', 0.7, [['scrap_metal', 1], ['twigs', 2]], 1.5, { stats: { comfort: 1 } }, 'Green, against all advice.'),
  o('tall_plant', 'Tall Plant', 'decor', 'plant_tall', 1.6, [['scrap_metal', 1], ['twigs', 4]], 2, { stats: { comfort: 1 } }, 'It leans toward the tubes.'),
  o('bookshelf', 'Bookshelf', 'decor', 'bookshelf', 1.9, [['plank', 4], ['nails', 4]], 4, { stats: { comfort: 1 }, station: 'store' }, 'Shelves for what you carry home to read.'),
  o('painting', 'Painting', 'decor', 'painting', 1.9, [['plank', 1], ['cloth', 1]], 2, { onWall: true, stats: { comfort: 1 } }, 'A window that only opens one way.'),
  o('poster', 'Poster', 'decor', 'poster', 1.9, [['paper', 2]], 1, { onWall: true, stats: { comfort: 1 } }, 'Somebody else\'s idea of a Tuesday.'),
  o('wall_clock', 'Wall Clock', 'decor', 'clock_wall', 2.0, [['gear', 1], ['spring', 1], ['scrap_metal', 1]], 2, { onWall: true, stats: { comfort: 1 } }, 'Right twice a day, if there are days.'),
  o('television', 'Television', 'decor', 'tv_crt', 0.9, [['electronics_scrap', 2], ['glass_pane', 1], ['plank', 2]], 4, { stats: { comfort: 2, power: -1 } }, 'Snow on every channel. Company, of a sort.'),
  o('piano', 'Upright Piano', 'decor', 'piano', 1.3, [['plank', 6], ['wire', 3], ['nails', 6]], 9, { w: 2, d: 1, stats: { comfort: 4 } }, 'Out of tune with everything, including this place.'),
];
for (const p of SHELVES) defPiece(p);
