// THE ARCHIVE'S CELLS (round 40, docs/CORE_LOOP.md): every room of the mega archive, as data. What hangs from
// what is the tree's (./tree.ts); a cell can be opened when any one it is joined to is open. Three kinds:
//   upgrade   pay research points; hands over what ./gives.ts says (pages, pieces, a tool, a function), opens the old
//             research nodes in `keys` (hasUnlock keeps working) and lab rooms. `nd_<id>` is a key of every one of them:
//             a system asks hasNode('<id>') (src/game/research.ts). A `soon` cell is not built yet and stays shut
//   quest     a deed done in the field (`deed` x `goal`, counted by itself: ./deeds.ts), claimed in the Archive
//   creature  an inhabitant's file: dark until it is met, developed by three photographs (./creatures.ts)
// Pure data and no imports from the game, so scripts/archivecheck.mjs runs it in node. The rules live in ./state.ts.
//   CELLS   cell(id)   START   PHOTO_RP(threat)   photoRp(threat, tier, grade, risky)   FREE_KEYS   DROPPED_KEYS
import { CREATURE_ROWS, WILD } from './creatures';
import { GIVES, piecesOf, recOf } from './gives';
import { START, UP } from './tree';
export { START };

export type CellKind = 'upgrade' | 'quest' | 'creature';
/** where in the Archive a cell stands (the wall's neighbourhoods, each with its own trade and light) */
export type Wing = 'core' | 'field' | 'yard' | 'ward' | 'works' | 'camp' | 'garden' | 'kitchen' | 'mind' | 'hardware' | 'leash' | 'house' | 'vault' | 'menagerie';
/** a deed the field counts (./deeds.ts says which event feeds it); `!` deeds are things done within one life */
export type Deed =
  | 'sell' | 'cash' | 'photo' | 'risky' | 'album' | 'recover' | 'home' | 'scan' | 'sample' | 'nights' | 'lifeNights' | 'retrieve' | 'cams'
  | 'map' | 'lock' | 'eggs' | 'uncaught' | 'press' | 'camp' | 'stitch' | 'grip' | 'pick' | 'spool' | 'print' | 'errand' | 'stay' | 'rite' | 'obey'
  | 'kill' | 'cook' | 'harvest' | 'tame' | 'craft' | 'bed' | 'dive' | 'haul'
  | 'axe' | 'rules' | 'fall' | 'probe' | 'pumps' | 'perfect' | 'team' | 'thrall' | 'checkout' | 'moon' | 'mate' | 'noclip';

export interface CellBase {
  id: string; kind: CellKind; wing: Wing;
  title: string;
  /** one short line: what it is, or what the quest asks */
  line: string;
  /** the cells joined to it (both ways: each names the other) */
  links: string[];
  /** what should be acted out in the room */
  scene: string;
  /** old research node keys it opens (every rank by its own key) */
  keys: string[];
  /** rooms of the lab hub it opens (src/game/labUnlocks.ts) */
  rooms: string[];
}
export interface UpgradeCell extends CellBase {
  kind: 'upgrade';
  /** research points */
  rp: number;
  /** what it does, in a sentence or two; the recipes and the building pieces it hands over (./gives.ts) */
  tell: string; rec: string[]; pcs: string[];
  /** not built yet: shut, and what hangs from it hangs from what it hangs from */
  soon?: boolean;
}
export interface QuestCell extends CellBase {
  kind: 'quest';
  deed: Deed; goal: number;
  /** the pay, on top of `keys` and `rooms` */
  reward: { cash: number; rp: number };
  /** its `keys` land in the field the moment it is done, before the claim */
  now?: boolean;
}
export interface CreatureCell extends CellBase {
  kind: 'creature';
  /** the species key ('wild': any procedural animal) and the keys filed under it */
  species: string; also: string[];
  threat: number;
  /** what the third photograph writes down */
  weak: string;
  /** research points of its three photographs */
  photoRp: [number, number, number];
}
export type Cell = UpgradeCell | QuestCell | CreatureCell;

/** the room in the middle: open from the first day */

// ================================================================== photographs
/** what a creature's first, second and third print pay (a clean, safe one) */
export const PHOTO_RP = (threat: number): [number, number, number] => [2 + threat, 3 + threat, 5 + 2 * threat];
/** a print's pay: tier 1..3, grade 1 (poor) .. 3 (fine), risky when it was after the unit or within arm's reach */
export function photoRp(threat: number, tier: 1 | 2 | 3, grade: 1 | 2 | 3, risky: boolean): number {
  return Math.max(1, Math.round(PHOTO_RP(threat)[tier - 1] * [0.75, 1, 1.35][grade - 1])) + (risky ? 2 + Math.ceil(threat / 2) : 0);
}
/** a print of an inhabitant whose file is full still sells */
export const spareCash = (threat: number, grade: 1 | 2 | 3, risky: boolean): number => Math.round((20 + threat * 15) * grade * (risky ? 1.5 : 1) / 5) * 5;

// ================================================================== upgrades: [id, wing, RP, title, line, keys, scene, rooms?]
const r2 = (k: string) => `${k} ${k}~2`;
const r3 = (k: string) => `${k} ${k}~2 ${k}~3`;
type Up = [id: string, wing: Wing, rp: number, title: string, line: string, keys: string, scene: string, rooms?: string];
const UPGRADES: Up[] = [
  [START, 'core', 0, 'The First Room', 'Where every unit wakes.', 'rc_scavenger cyber:scrap_arm fq_cot rc_omelette', 'a unit sits up on a cot under a humming tube'],
  // ---- field: rummaging, carrying, the map, the scanner, trade
  ['light_fingers', 'field', 8, 'Lock Roll', 'A roll of lockpicks every run. The pin that is ready shows itself.', `${r2('pf_sc_fingers')} gt_quick`, 'a roll of picks unrolls beside a cutaway lock, one pin glints'],
  ['deep_pockets', 'field', 12, 'The Trolley', 'Any cart rolls loaded, 80 kg of it. The wheels squeal.', `${r2('pf_sc_pockets')} gt_frame`, 'a unit leans into a flat trolley stacked with somebody\'s living room'],
  ['soft_soles', 'field', 10, 'Decoys', 'The Lure Jar and the Noisemaker. They look there. You go here.', 'pf_sc_quiet pf_sc_lean pf_sc_forage', 'a jar bursts at the end of a corridor and three heads turn to it'],
  ['keen_eye', 'field', 8, 'Sonar Pinger', 'Three pings: what moves within 18 m shows through walls.', 'tool_beam pf_sc_eye pf_rs_valve', 'a ring goes out through a wall and draws what stands behind it'],
  ['survey_echo', 'field', 10, 'Survey Echo', 'The map draws itself through walls, and takes eight pins of yours.', 'map_echo map_plant', 'rings of light go out from a unit and draw the rooms round it'],
  ['survey_deep', 'field', 15, 'The Thread', 'A line on the map to the nearest way out you have seen.', 'map_echo~2 map_echo~3 scan_deep pf_rs_scan pf_sc_night', 'a red thread runs over a floor plan from a pin to a door'],
  ['pings', 'field', 16, 'Inhabitant Pings', 'What moves is a dot on the map. How many, never what.', r2('map_ping'), 'red dots walk about a plot glass, one stops and turns'],
  ['deep_scan', 'field', 44, 'Field Cameras', 'Not built yet.', '', 'a camera on a bracket, its cable cut, waiting for a wall'],
  ['salvagers_eye', 'field', 15, 'Salvage Kit', 'A pipe wrench, a hacksaw, tin snips: machines come apart.', 'gt_salvager gt_regrow', 'a unit levers a panel off and two fall out'],
  ['haggler', 'field', 14, 'The Second Tray', 'Whoever trades down there has a sheet you lack under the counter.', `${r2('pf_sc_haggle')} pf_sc_appraise`, 'a hermit slides a second tray out from under the first'],
  ['haulage', 'field', 44, 'The Courier', 'Not built yet.', '', 'a drone with its shell off on a trestle'],
  ['dive_locker', 'field', 16, 'Dive Locker', 'Every run starts with mask, tank and fins.', 'fw_dive', 'a unit in a mask sits in a flooded room, bubbles going up'],
  // ---- the yard: fighting
  ['blunt', 'yard', 8, 'Clubs', 'A nailed bat, a pipe club, a spiked club, a spiked plank.', r2('pf_m_blunt'), 'a unit beats a padded dummy with a pipe'],
  ['blunt_master', 'yard', 12, 'Overhead', 'Hold the swing: it comes down on top, and they go down.', 'pf_m_blunt~3 pf_mv_overhead', 'a sledgehammer comes down and the floor jumps'],
  ['blade', 'yard', 8, 'Blades', 'A shiv, a bone knife, a knife on a pole, and cuts that take the limb.', r2('pf_m_blade'), 'a unit slices hanging meat down the row'],
  ['blade_master', 'yard', 12, 'Finisher', 'A blow for what is already down, and the stair spear.', 'pf_m_blade~3 pf_mv_finisher', 'a unit stands over something, axe up'],
  ['brawler', 'yard', 8, 'The Boot', 'The shove is a kick. Furniture goes across the room.', `${r3('pf_m_improv')} pf_mv_kick`, 'a boot sends a filing cabinet across the room'],
  ['thrower', 'yard', 8, 'Throwing Arm', 'A slingshot, a silk sling, the molotov.', r3('pf_m_thrown'), 'bottles burst one after another on a far wall'],
  ['counter', 'yard', 38, 'The Quiet Kill', 'Not built yet.', `${r2('pf_c_hands')}`, 'a unit stands in the dark behind something that has not turned round'],
  ['second_wind', 'yard', 10, 'Leave the Coat', 'Caught? It keeps the coat. You keep the arm.', `${r2('pf_c_wind')} pf_c_grit pf_mv_counter`, 'a unit runs out of its own coat, something stands holding it'],
  ['armoury', 'yard', 32, 'The Rack', 'One Institute weapon for every unit. Lose it and it costs dollars.', 'fw_armoury pf_c_crude', 'a rack of clubs and axes, one hook still swinging'],
  // ---- the ward: medicine
  ['patch_up', 'ward', 8, 'First Aid', 'Sutures, swabs, two bandages in every pocket. The infirmary opens.', 'pf_md_hands pf_md_kit fq_medcab', 'a unit winds a bandage round its own arm', 'infirmary'],
  ['clean_sutures', 'ward', 12, 'Blood and Gauze', 'Gauze for an artery, strips on the run, a tonic after.', 'pf_md_hands~2 pf_md_suture pf_md_hemo', 'a needle goes in and out of skin under a lamp'],
  ['field_surgeon', 'ward', 44, 'Field Theatre', 'The operating table, in your own camp.', `${r2('pf_md_surgeon')} fq_hospbed`, 'a unit bolts an operating table to a carpet under a caged lamp'],
  ['field_kit', 'ward', 10, 'Medical Table', 'The medical table, and what burns, sprains and cuts ask for.', 'rc_field_medic pf_md_pills pf_md_trauma', 'scissors, cloth, a splint tied off with teeth'],
  // ---- the works: the bench, the welder, the printer
  ['edge_work', 'works', 8, 'Edge Work', 'A knife, a hammer, a grip, a hoe, out of what lies about.', 'rc_edgework rc_lashing rc_crude_tools', 'sparks off a strip of steel on a grindstone'],
  ['bench_craft', 'works', 10, 'Bench Craft', 'The workshop opens, and the bench comes in a box.', 'rc_bench fw_tools pf_en_bench', 'a unit saws a plank in a vice', 'workshop'],
  ['pattern_cutting', 'works', 10, 'Pattern Cutting', 'The sewing table: a real pack, a bag to sleep in, a warm liner.', 'rc_tailor pf_en_belt', 'a treadle needle runs up a seam'],
  ['schematics', 'works', 12, 'Live Wires', 'The electronics bench, and cables that start any car.', 'pf_en_bench~2 pf_en_jig', 'two clamps bite a battery, a dead car coughs in the dark'],
  ['quick_welds', 'works', 8, 'Quick Welds', 'Plate walls, a plate barricade, lockers, steel shelves.', `${r2('pf_en_weld')} pf_en_brace`, 'a unit in a mask runs a bead down a plate'],
  ['welder', 'works', 14, 'The Cutting Torch', 'Any locked door, locker or safe. Twenty seconds, bright and loud.', 'fw_welder pf_en_wire pf_en_pipe pf_en_salvage', 'a line of sparks walks down the edge of a safe'],
  ['fab_bay', 'works', 14, 'Fab Bay', 'The printer and the filament maker, at the lab and in your camp.', 'fw_bench bp_filament bp_printer', 'a print head lays a wrench down in layers', 'fab'],
  ['patterns', 'works', 12, 'Stock Patterns', 'Print nails, plank, cloth, glass; motors, batteries, boards.', 'mx_scrap mx_nails mx_wire mx_sheet mx_frame mx_plank mx_cloth mx_rope mx_plastic mx_glass mx_bandage mx_elec mx_bulb mx_motor mx_battery', 'nails pour off a print bed'],
  ['patterns_parts', 'works', 46, 'The Copy Bed', 'Not built yet.', '', 'a print bed under a dust sheet'],
  ['patterns_lab', 'works', 14, 'Larder Patterns', 'Print food, reagent, seed and spawn.', 'mx_reagent mx_fertilizer mx_glow mx_almond mx_ration mx_feed mx_s_moss mx_s_tuber mx_s_thistle mx_s_ear mx_s_morel mx_s_puff mx_s_hum', 'a tin of almond water prints itself, label and all'],
  ['press_works', 'works', 38, 'The Seam Relay', 'Your claim beacon is a press. Sell from your own camp.', 'pr_cold pr_batch pr_relay', 'the ram comes down on a wardrobe'],
  // ---- the camp: base building
  ['hatch', 'camp', 8, 'Hatch and Jaws', 'A door you can bar, jaws and spikes in front of it.', 'bp_spikes bp_hatch bp_traps', 'a hatch swings shut and something hits it from outside'],
  ['power', 'camp', 8, 'Power', 'A generator, poles, caged lamps, a work light.', 'bp_wiring bp_gen_rig', 'a pull cord, twice, and a camp lights up'],
  ['bunks', 'camp', 8, 'Clean Water', 'A still and a condenser: water without a tap.', 'fq_bunk fq_vend bp_water', 'drops fall off a coil into a cup beside a bunk'],
  ['radio_post', 'camp', 32, 'The Order Line', 'Not built yet.', 'bp_radio bp_siren', 'a dead radio on a camp table, its back off'],
  ['mech_bench', 'camp', 12, 'Machine Shop', 'The powered bench, the lathe, the compactor.', 'bp_mech_bench bp_compactor bp_machine_bench', 'a drill press comes down through a plate'],
  ['steel_walls', 'camp', 12, 'Riveted Steel', 'The last wall, the last door, and the plate for both.', 'bp_steel', 'a claw comes through plywood and stops at steel'],
  ['sentry', 'camp', 40, 'Sentries', 'A nail turret and a chain flail.', 'bp_turret bp_flail', 'a pipe gun swivels, tracks, fires'],
  // ---- the garden
  ['green_thumb', 'garden', 8, 'Green Thumb', 'A planter, a fungus bed, and the spawn to fill them.', `${r2('pf_bt_thumb')} bp_fungus pf_bt_forage`, 'a shoot unrolls into a plant in one breath'],
  ['hydroponics', 'garden', 12, 'Hydroponics', 'Lit racks: crops in the dark, twice as fast.', `bp_hydro bp_hydro_tray ${r2('pf_bt_hydro')} hb_hydro fw_hydro`, 'pink light, roots moving in running water'],
  ['bountiful', 'garden', 42, 'The Listening Garden', 'Not built yet.', `${r2('pf_bt_yield')} pf_bt_seeds pf_bt_thumb~3`, 'a patch of moss under a bell jar'],
  ['soil', 'garden', 10, 'Living Soil', 'Compost and feed out of anything that rots.', 'pf_bt_compost hb_compost hb_mycology pf_bt_coffee', 'a heap steams, mushrooms push up through it'],
  ['physic', 'garden', 12, 'Physic Garden', 'Medicine you grow: tinctures, a salve, a spray.', `${r2('pf_bt_pest')} hb_ipm pf_bt_herbal pf_bt_calm`, 'a unit turns leaves over with tweezers'],
  ['livestock', 'garden', 8, 'Livestock', 'A pen, a trough and feed. Eggs, silk, thread.', `bp_pen ${r2('pf_hd_feed')} pf_hd_water hb_rations`, 'pale hens run to a rattling bucket'],
  ['breeding', 'garden', 42, 'The House Mimic', 'Not built yet.', 'pf_hd_milk pf_hd_hide pf_hd_shear pf_ck_cheese', 'an egg in straw, and a lamp that is not switched on'],
  ['apiary', 'garden', 12, 'Apiary', 'The hive room: salve, tonic and wax. An incubator for the camp.', 'fz_hive fz_super pf_hd_breed pf_hd_incub hb_incubate hb_breeding', 'a hive lid lifts in a cloud of slow bees', 'apiary'],
  // ---- the kitchen
  ['hearth', 'kitchen', 8, 'Hearth', 'A stove for the camp. Stew, skewers, noodles.', 'rc_stew rc_skewer rc_ramen pf_ck_clean pf_ck_comfort', 'a pot lid rattles over a small fire'],
  ['butcher', 'kitchen', 10, 'Butcher', 'Take a carcass right down: offal, marrow, jerky.', `${r2('pf_ck_cleaver')} pf_hd_cull rc_offal rc_marrow rc_glow`, 'a cleaver goes down a rack of ribs'],
  ['larder', 'kitchen', 12, 'Larder', 'Food that keeps for days: pickles, potted meat, ration bars.', 'pf_ck_larder pf_ck_ration pf_ck_pickle rc_wax rc_long', 'jars on a shelf, something turns over in one'],
  ['hearty', 'kitchen', 40, 'Strange Dishes', 'Not built yet.', `${r2('pf_ck_hearty')} pf_ck_brew pf_ck_barista`, 'six bowls under six lids'],
  // ---- the mind: chips and method
  ['calm_loop', 'mind', 8, 'First Chip', 'The first chip in the neck: slower panic, or steady nerves.', 'chip_calm chip_steady', 'a needle settles on a brain trace'],
  ['iron_nerves', 'mind', 16, 'Nerve Kit', 'The Calm-Inhaler, and a chip that swallows one panic a run.', 'chip_calm~2 chip_calm~3', 'a unit breathes from an inhaler while something screams at it'],
  ['lucid', 'mind', 14, 'Lucid Method', 'Almond water and two teas: the walls stand still.', 'pf_rs_lucid pf_rs_focus pf_md_calm', 'a unit pours tea, the wall behind it stops moving'],
  ['recall', 'mind', 16, 'Recall', 'The next unit keeps half of what the last one could do.', `${r2('chip_recall')} chip_socket~2`, 'a unit sits up, looks at its hands, and they already know'],
  ['senses', 'mind', 14, 'Night Senses', 'Chips: see in the dark, hear through walls, walk quietly.', 'chip_night chip_ear chip_step', 'an eye opens and the room turns green'],
  ['clot_driver', 'mind', 15, 'Clot Driver', 'A chip that closes small wounds, and the cure for corruption.', r2('chip_mend'), 'a cut draws itself shut'],
  ['belly_back', 'mind', 14, 'Gut and Mule', 'Two chips: eat anything, or carry like a mule.', `${r2('chip_gut')} ${r2('chip_mule')}`, 'a unit eats a tin, then the tin'],
  ['socket_two', 'mind', 10, 'Second Socket', 'Two chips at once.', 'chip_socket', 'a drill, a spine, a click'],
  ['socket_three', 'mind', 44, 'The Seam Chip', 'Not built yet.', '', 'a chip in a jar that is not always in the jar'],
  ['field_notes', 'mind', 12, 'Sample Kit Mk II', 'Two samples from a body, and longer to take them in.', `${r2('pf_rs_notes')} pf_rs_sample pf_rs_codex pf_rs_specimen`, 'two vials fill at once under a steady hand'],
  ['grant_writer', 'mind', 15, 'The Flashgun', 'It lights 15 m, and what looks into it staggers.', '', 'a flash, and a white shape in a doorway with its arms up'],
  // ---- hardware: limbs
  ['scrap_leg', 'hardware', 8, 'Scrapjack Parts', 'A steel leg that kicks, a vice for a hand.', 'cyber:scrap_leg cyber:vise_hand', 'a leg made of shock absorbers kicks on a stand'],
  ['tool_hand', 'hardware', 10, 'Multitool Hand', 'A driver, pliers, a blade and a tin opener at the wrist.', 'cyber:tool_hand cyber:trap_jaw', 'five fingers become five tools'],
  ['optics', 'hardware', 12, 'Optics', 'One eye that lights, one that prices everything in the room.', 'cyber:lamp_optic cyber:ledger_optic', 'an eye on a bench looks round the room'],
  ['servo_arm', 'hardware', 12, 'Servo Arm', 'Lifts alone what takes two.', 'cyber:servo_arm', 'a unit walks past with a piano'],
  ['piston_arm', 'hardware', 44, 'The Piston Arm', 'Walls in two blows, locked doors in one.', 'cyber:piston_arm', 'a ram fires and the wall is not there'],
  ['coil_leg', 'hardware', 16, 'Coil Runners', 'Not built yet.', 'cyber:coil_leg', 'a leg of springs on a stand, one spring missing'],
  ['gantry_spine', 'hardware', 15, 'Gantry Spine', 'A body over the shoulder, at a walk.', 'cyber:gantry_spine', 'a unit carries a unit out of the dark'],
  ['plate_dermis', 'hardware', 14, 'Plate Dermis', 'The first hold of a fight slips off you.', 'cyber:plate_dermis', 'something bites, and lets go'],
  // ---- the leash: thralls
  ['cortex_valve', 'leash', 10, 'Cortex Valve', 'A brain for small things. They obey.', `tame_mk1 ${r2('pf_hd_calm')}`, 'a valve is screwed into a small skull, the eyes light'],
  ['twin_valve', 'leash', 15, 'Twin Valve', 'Bigger bodies, and a saddle.', 'tame_mk2 tame_ride', 'a unit rides something that hates it'],
  ['labour', 'leash', 16, 'Labour Directive', 'Six at once, set to work at your camp.', 'tame_station tame_pack', 'thralls crank a generator in step'],
  ['titan_lobe', 'leash', 50, 'The Titan', 'Anything with a skull. Until it remembers.', 'tame_overclock tame_mk3', 'a huge head lowers itself to be fitted'],
  // ---- the house: the lab's rooms
  ['lab_bench', 'house', 8, 'Dart and Foam', 'A dart: ten seconds down. A foam: six seconds stuck.', `fl_bench ${r2('fl_light')} fl_floor`, 'a dart drops a shape in a doorway, foam climbs round another'],
  ['crt_bank', 'house', 10, 'The Night Desk', 'Choose the bed the next unit wakes in.', 'fl_crt', 'twenty tubes, a figure walks from one to the next', 'monitors'],
  ['stores', 'house', 10, 'Stores', 'Three tools on the way down, not one.', 'fl_shelves', 'shelves fill from the bottom up', 'stores'],
  ['containment', 'house', 10, 'Cage Trap', 'Not built yet.', 'fz_jars fz_encl', 'an empty tank with its light on', 'zoo'],
  ['museum', 'house', 44, 'Live Containment', 'Not built yet.', 'fz_case fz_hall', 'a glass wall, and a room behind it with the door open', 'museum'],
  ['gate_room', 'house', 44, 'The Gate', 'Start in any level you came home from alive.', 'fl_gate', 'a ring of coils spins up round a door', 'gate'],
  ['clone_vat', 'house', 42, 'The Spare', 'A second body. The next death walks out of it.', 'clone_vat', 'a shape turns over in green fluid'],
  // ---- the vault: wardrobe, decor, curios
  ['locker_room', 'vault', 12, 'Issue Clothes', 'The next unit goes down dressed for where it goes.', 'dsn_suit_orange dsn_suit_grey dsn_hat_watch dsn_hat_bucket dsn_eyes_shades dsn_face_bandana dsn_hat_crown dsn_neck_scarf dsn_hat_cone', 'a unit pulls on a hazmat suit, a coat on the next hook'],
  ['break_room', 'vault', 12, 'Hot Start', 'Coffee, tea or soup before the door. One only.', 'fd_coffee fd_tea fd_radio fd_radiator fd_aquarium fd_lava fd_rug fd_poster fd_minifridge fd_hood fd_centri fd_specfridge fd_plans fd_drafting fd_scope fd_manifold fd_shower fd_gurney', 'a percolator, a radio, three pale fish'],
  ['curios', 'vault', 13, 'Salt', 'A ring of it, in any level: small things will not cross.', 'fc_debtor fc_hazmat fc_voss fc_guard fc_cowerling fc_hush fc_tallyman fc_plushkin fc_mirrorling fc_jar fc_bobble fc_moth fc_s_calder fc_s_debtor fc_s_guard fc_s_voss fc_s_lintel fc_s_doe', 'a ring of salt on a carpet, and something walking round it'],
  ['lure_optics', 'vault', 13, 'Cold Light', 'Light without fire: a glow jar, paint, two lanterns, a suit.', 'dsn_suit_circuit', 'circuits run with light down a suit in the dark'],
];

// ================================================================== quests: [id, wing, title, ask, deed, goal, $, RP, keys, scene, rooms?, now?]
type Qu = [id: string, wing: Wing, title: string, line: string, deed: Deed, goal: number, cash: number, rp: number, keys: string, scene: string, rooms?: string, now?: boolean];
const QUESTS: Qu[] = [
  ['q_haul', 'core', 'Haul Home', 'Sell one valuable at a press.', 'sell', 1, 60, 5, 'gt_sling', 'a gold watch goes under the ram, coins come out', '', true],
  ['q_print', 'core', 'First Print', 'Photograph one inhabitant.', 'photo', 1, 40, 5, '', 'a flash, and something in the doorway', 'archive'],
  ['q_home', 'core', 'Go Back In', 'Find your own body and take it all back.', 'recover', 1, 100, 8, '', 'a unit kneels by a unit in the same suit'],
  ['q_out', 'house', 'Way Out', 'Leave a run alive.', 'home', 1, 200, 14, '', 'a coach door closes on an empty platform', 'talents'],
  ['q_big_haul', 'field', 'One More Trip', 'Sell $2,000 of valuables in one life.', 'cash', 2000, 400, 16, 'dsn_hat_tophat dsn_eyes_monocle', 'a unit cannot shut its pack, and keeps going'],
  ['q_locks', 'field', 'Tumblers', 'Pick 3 locks.', 'pick', 3, 80, 8, '', 'pins lift one by one in a cutaway lock'],
  ['q_map', 'field', 'Survey', 'Walk into 3 levels.', 'map', 3, 100, 8, '', 'a pin goes into a map, and another'],
  ['q_deep_map', 'field', 'The Long Survey', 'Walk into 9 levels.', 'map', 9, 300, 20, '', 'a string runs between nine pins'],
  ['q_deep', 'field', 'Below', 'Dive in the Deep End.', 'dive', 1, 160, 12, '', 'a lamp goes down into black water'],
  ['q_signal', 'field', 'Clean Signal', 'Hold 5 clean scanner locks.', 'lock', 5, 80, 8, 'dsn_eyes_led', 'a wandering beam is held still'],
  ['q_census', 'menagerie', 'Census', 'Scan 4 kinds of inhabitant.', 'scan', 4, 80, 8, '', 'four outlines fill in on a chart'],
  ['q_risky', 'menagerie', 'Too Close', 'Take 3 photographs of things that are after you.', 'risky', 3, 150, 14, '', 'teeth fill the viewfinder'],
  ['q_album', 'menagerie', 'The Album', 'Photograph 10 kinds of inhabitant.', 'album', 10, 300, 24, '', 'prints flap on a line, one turns its head'],
  ['q_tissue', 'menagerie', 'Tissue Run', 'Take a sample from 2 inhabitants.', 'sample', 2, 120, 9, '', 'a swab, a jar, a label', 'samples'],
  ['q_eggs', 'menagerie', 'Egg Census', 'Scan 3 Worm Train eggs.', 'eggs', 3, 200, 16, '', 'sacs glow along a tunnel wall'],
  ['q_cams', 'menagerie', 'Cold Prints', 'Catch 2 inhabitants on the security cameras.', 'cams', 2, 80, 8, '', 'a grey picture, a grey shape, a timecode'],
  ['q_not_caught', 'yard', 'Not Caught', 'Slip a Stalker that has seen you.', 'uncaught', 1, 150, 12, '', 'two sets of steps, one a second late'],
  ['q_cull', 'yard', 'Cull', 'Put down 8 hostile inhabitants.', 'kill', 8, 160, 12, 'dsn_face_goalie', 'a tally scratched on a wall gets one longer'],
  ['q_grip', 'yard', 'Slipped the Grip', 'Break free from 3 holds.', 'grip', 3, 100, 10, 'dsn_suit_stripe', 'an arm in a mouth, a knee, the arm is out'],
  ['q_stitch', 'ward', 'Steady Hands', 'Stitch 3 wounds without a slip.', 'stitch', 3, 80, 9, 'dsn_suit_white', 'a needle that does not shake'],
  ['q_lost_unit', 'ward', 'Lost Unit', "Bring back a lost unit's tag.", 'retrieve', 1, 180, 12, 'dsn_neck_tags', 'a tag on a chain, on a hand'],
  ['q_night', 'ward', 'Night Watch', 'Live through a night.', 'nights', 1, 80, 8, '', 'a clock hand goes over the small hours', 'quarters'],
  ['q_long_night', 'ward', 'Long Night', 'Live 3 nights in one life.', 'lifeNights', 3, 320, 22, 'dsn_suit_red', 'three candles, two out'],
  ['q_craft', 'works', 'Field Repairs', 'Make 5 things.', 'craft', 5, 60, 6, '', 'tape, wire, a lamp that works'],
  ['q_press', 'works', 'Feed the Press', 'Crush 20 things.', 'press', 20, 150, 10, '', 'chair after chair goes under the ram'],
  ['q_spool', 'works', 'First Spool', 'Wind a spool on the filament maker.', 'spool', 1, 60, 6, '', 'hot filament winds onto a reel'],
  ['q_bed', 'works', 'Off the Bed', 'Print 3 things.', 'print', 3, 120, 9, 'dsn_eyes_goggles', 'three small somethings cool on a plate'],
  ['q_own_bed', 'camp', 'A Bed of Your Own', 'Build a bed. The next unit wakes in it.', 'bed', 1, 80, 7, '', 'a cot unfolds in a corner with a lamp'],
  ['q_lights', 'camp', 'Lights On', 'Build a powered camp.', 'camp', 1, 160, 14, 'dsn_suit_hazard', 'a ring of light, and eyes outside it'],
  ['q_harvest', 'garden', 'Harvest', 'Bring in 4 crops.', 'harvest', 4, 90, 9, '', 'a basket fills'],
  ['q_beast', 'garden', 'Tamer', 'Tame an inhabitant.', 'tame', 1, 180, 12, 'dsn_neck_collar', 'a hand held out, and a long wait'],
  ['q_cook', 'kitchen', 'Field Kitchen', 'Cook 3 dishes.', 'cook', 3, 70, 7, '', 'three plates go down on a crate'],
  ['q_errand', 'house', 'Room Service', 'Run 3 errands for the Guest.', 'errand', 3, 160, 12, '', 'a bell, a tray, a hand that does not move'],
  ['q_stay', 'house', 'House Rules', 'Keep 2 nights at the Halcyon.', 'stay', 2, 340, 24, '', 'a door handle turns, and stops'],
  ['q_rite', 'menagerie', 'Offerings', "Keep 4 of the street's rites.", 'rite', 4, 180, 14, '', 'a coin, a bell rope, two claps'],
  // (round 50: twelve of the old field quests; the other 56 are gone, and the board carries the story alone)
  ['q_axe', 'works', 'First Axe', 'Make an axe with your own hands.', 'axe', 1, 40, 6, '', 'a head, a handle, a rag pulled tight'],
  ['q_rules', 'menagerie', 'Field Notes', 'Learn the rules of 5 inhabitants.', 'rules', 5, 120, 12, '', 'five lines of handwriting, the sixth unfinished'],
  ['q_fall', 'field', 'Further Down', 'Jump into a hole in the floor.', 'fall', 1, 80, 8, '', 'a unit steps off the edge of a carpet'],
  ['q_probe', 'camp', 'Visitors', 'Be home when something tries your camp.', 'probe', 1, 120, 10, '', 'cans rattle on a wire, a lamp turns to it'],
  ['q_pumps', 'field', 'Pressure', 'Start the pumps in the Poolrooms.', 'pumps', 1, 120, 12, '', 'a valve wheel turns, a pipe jumps, water runs clear'],
  ['q_chef', 'kitchen', 'Clean Plate', 'Cook 3 dishes without a fault.', 'perfect', 3, 120, 10, '', 'a plate wiped at the rim with a thumb'],
  ['q_team', 'field', 'The Survey Team', 'Find the 4 journals of the team before you.', 'team', 4, 200, 16, '', 'four packs in a row, four notebooks on them'],
  ['q_thrall', 'leash', 'Communion', 'Seat a brain in an inhabitant.', 'thrall', 1, 200, 14, '', 'a valve lights behind an eye, the eye follows a hand'],
  ['q_checkout', 'house', 'Late Checkout', 'Sell $600 of the Halcyon to its own press.', 'checkout', 600, 240, 14, '', 'a brass trolley goes under a ram in a linen room'],
  ['q_moon', 'field', 'Wrong Way Up', 'Walk on the Moon.', 'moon', 1, 200, 16, '', 'a boot print in grey dust, a lamp far off'],
  ['q_mate', 'yard', 'Checkmate', 'Take the black king.', 'mate', 1, 300, 24, '', 'a king the size of a house leans, and goes over'],
  ['q_noclip', 'core', 'The Other Door', 'Leave by the way they did not tell you about.', 'noclip', 1, 500, 30, '', 'a band on the floor, a door that was always there'],
  ['q_obey', 'menagerie', 'Street Manners', "Obey 4 of the street's inhabitants to their faces.", 'obey', 4, 360, 26, 'dsn_face_smile', 'a unit bows very low to something at a pond'],
];

/** old keys everyone has (the first room's) */
export const FREE_KEYS: string[] = UPGRADES[0][5].split(' ');
/** old keys no cell gives any more (whoever has one keeps it): nothing read them, or they were a percentage and no more */
export const DROPPED_KEYS: string[] = 'map_pins map_trace pr_assay pr_stamp ft_cart ft_lift ft_drone ft_van pf_rs_grant pf_rs_grant~2 rc_schematics'.split(' ');

// ================================================================== the graph
const words = (s?: string) => (s ? s.split(/\s+/).filter(Boolean) : []);
function build(): Cell[] {
  const out: Cell[] = [];
  for (const [id, wing, rp, title, line, keys, scene, rooms] of UPGRADES) out.push({ id, kind: 'upgrade', wing, title, line, links: [], scene, keys: [...words(keys), 'nd_' + id], rooms: words(rooms), rp, tell: GIVES[id]?.say ?? line, rec: recOf(id), pcs: piecesOf(id), soon: GIVES[id]?.soon });
  for (const [id, wing, title, line, deed, goal, cash, rp, keys, scene, rooms, now] of QUESTS) out.push({ id, kind: 'quest', wing, title, line, links: [], scene, keys: words(keys), rooms: words(rooms), deed, goal, reward: { cash, rp }, now });
  for (const [key, title, threat, weak, x] of CREATURE_ROWS) {
    out.push({ id: 'c_' + key, kind: 'creature', wing: 'menagerie', title, line: 'Three photographs.', links: [], scene: `the ${title.replace(/^The /, '')} moves about its room behind glass`, keys: x?.keys ?? [], rooms: [], species: key, also: x?.also ?? [], threat, weak, photoRp: PHOTO_RP(threat) });
  }
  // the tree says what hangs from what (./tree.ts)
  const by = new Map(out.map((c) => [c.id, c]));
  for (const c of out) { const up = UP.get(c.id); if (!up) throw new Error('the skill tree has no place for ' + c.id); c.links = [...up]; }
  // doors open both ways
  for (const c of out) for (const l of c.links) { const o = by.get(l); if (o && !o.links.includes(c.id)) o.links.push(c.id); }
  for (const c of out) c.links = [...new Set(c.links)].filter((l) => l !== c.id);
  return out;
}
export const CELLS: Cell[] = build();
const BY = new Map(CELLS.map((c) => [c.id, c]));
export const cell = (id: string): Cell | undefined => BY.get(id);
export const upgradeCells = () => CELLS.filter((c): c is UpgradeCell => c.kind === 'upgrade');
export const questCells = () => CELLS.filter((c): c is QuestCell => c.kind === 'quest');
export const creatureCells = () => CELLS.filter((c): c is CreatureCell => c.kind === 'creature');
/** the cell that opens an old research node key */
const KEY_CELL = new Map<string, Cell>();
for (const c of CELLS) for (const k of c.keys) if (!KEY_CELL.has(k)) KEY_CELL.set(k, c);
export const cellOfKey = (key: string): Cell | undefined => KEY_CELL.get(key);
/** the creature cell a species files under (its young and nests under their parent, the procedural animals under one) */
const SP_CELL = new Map<string, CreatureCell>();
for (const c of creatureCells()) for (const s of [c.species, ...c.also]) SP_CELL.set(s, c);
export const creatureCellOf = (species: string): CreatureCell | undefined => SP_CELL.get(species) ?? (species.startsWith('wild_') ? SP_CELL.get(WILD) : undefined);
