// THE ARCHIVE'S CELLS (round 40, docs/CORE_LOOP.md): every room of the mega archive, as data. A web, not rows: a cell
// can be opened when ANY cell linked to it is open. Three kinds:
//   upgrade   pay research points; opens the old research nodes in `keys` (hasUnlock keeps working), and lab rooms
//   quest     a deed done in the field (`deed` x `goal`, counted by itself: ./deeds.ts), claimed in the Archive
//   creature  an inhabitant's file: dark until it is met, developed by three photographs (./creatures.ts)
// Pure data and no imports from the game, so scripts/archivecheck.mjs runs it in node. The rules live in ./state.ts.
//   CELLS   cell(id)   START   PHOTO_RP(threat)   photoRp(threat, tier, grade, risky)   FREE_KEYS   DROPPED_KEYS
import { CREATURE_ROWS, WILD } from './creatures';

export type CellKind = 'upgrade' | 'quest' | 'creature';
/** where in the Archive a cell stands (the wall's neighbourhoods, each with its own trade and light) */
export type Wing = 'core' | 'field' | 'yard' | 'ward' | 'works' | 'camp' | 'garden' | 'kitchen' | 'mind' | 'hardware' | 'leash' | 'house' | 'vault' | 'menagerie';
/** a deed the field counts (./deeds.ts says which event feeds it); `!` deeds are things done within one life */
export type Deed =
  | 'sell' | 'cash' | 'photo' | 'risky' | 'album' | 'recover' | 'home' | 'scan' | 'sample' | 'nights' | 'lifeNights' | 'retrieve' | 'cams'
  | 'map' | 'lock' | 'eggs' | 'uncaught' | 'press' | 'camp' | 'stitch' | 'grip' | 'pick' | 'spool' | 'print' | 'errand' | 'stay' | 'rite' | 'obey'
  | 'kill' | 'cook' | 'harvest' | 'tame' | 'craft' | 'bed' | 'dive' | 'haul';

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
export interface UpgradeCell extends CellBase { kind: 'upgrade'; /** research points */ rp: number }
export interface QuestCell extends CellBase {
  kind: 'quest';
  deed: Deed; goal: number;
  /** the pay, on top of `keys` and `rooms` */
  reward: { cash: number; rp: number };
  /** the cells behind its door that nothing else leads to yet (the tease under the claim) */
  opens: string[];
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
export const START = 'first_room';

// ================================================================== photographs
/** what a creature's first, second and third print pay (a clean, safe one) */
export const PHOTO_RP = (threat: number): [number, number, number] => [2 + threat, 3 + threat, 5 + 2 * threat];
/** a print's pay: tier 1..3, grade 1 (poor) .. 3 (fine), risky when it was after the unit or within arm's reach */
export function photoRp(threat: number, tier: 1 | 2 | 3, grade: 1 | 2 | 3, risky: boolean): number {
  return Math.max(1, Math.round(PHOTO_RP(threat)[tier - 1] * [0.75, 1, 1.35][grade - 1])) + (risky ? 2 + Math.ceil(threat / 2) : 0);
}
/** a print of an inhabitant whose file is full still sells */
export const spareCash = (threat: number, grade: 1 | 2 | 3, risky: boolean): number => Math.round((20 + threat * 15) * grade * (risky ? 1.5 : 1) / 5) * 5;

// ================================================================== upgrades: [id, wing, RP, title, line, keys, links, scene, rooms?]
const r2 = (k: string) => `${k} ${k}~2`;
const r3 = (k: string) => `${k} ${k}~2 ${k}~3`;
type Up = [id: string, wing: Wing, rp: number, title: string, line: string, keys: string, links: string, scene: string, rooms?: string];
const UPGRADES: Up[] = [
  [START, 'core', 0, 'The First Room', 'Where every unit wakes.', 'rc_scavenger cyber:scrap_arm map_pins fq_cot rc_omelette', 'q_haul q_print light_fingers patch_up', 'a unit sits up on a cot under a humming tube'],
  // ---- field: rummaging, carrying, the map, the scanner, trade
  ['light_fingers', 'field', 8, 'Light Fingers', 'Search and strip a third faster.', `${r2('pf_sc_fingers')} gt_quick`, 'q_haul soft_soles edge_work q_locks', 'a unit empties a chest of drawers, drawer by drawer'],
  ['deep_pockets', 'field', 12, 'Deep Pockets', '+10 kg on your back.', `${r2('pf_sc_pockets')} gt_frame`, 'q_haul haggler belly_back', 'a unit straps a sofa cushion to an overloaded pack frame'],
  ['soft_soles', 'field', 10, 'Soft Soles', 'Quiet feet, and wild food on the way.', 'pf_sc_quiet pf_sc_lean pf_sc_forage', 'light_fingers q_not_caught hearth', 'a unit tiptoes past something asleep, shoes in hand'],
  ['keen_eye', 'field', 10, 'Keen Eye', 'The scanner reaches 18 m.', 'tool_beam pf_sc_eye pf_rs_valve', 'q_print q_signal deep_scan', 'a unit sweeps a green beam across a dark hall'],
  ['survey_echo', 'field', 10, 'Survey Echo', 'The map draws itself through walls.', 'map_echo map_plant', 'q_print q_map survey_deep', 'rings of light go out from a unit and draw the rooms round it'],
  ['survey_deep', 'field', 18, 'Long Echo', 'It hears three times as far, and finds the way.', 'map_echo~2 map_echo~3 map_trace', 'pings gate_room', 'a whole floor plan lights up line by line on a table'],
  ['pings', 'field', 18, 'Inhabitant Pings', 'What moves shows on the map.', r2('map_ping'), 'q_signal senses', 'red dots walk about a plot glass, one stops and turns'],
  ['deep_scan', 'field', 22, 'Deep Scan', 'Longer, faster, sees in the dark.', 'scan_deep pf_rs_scan pf_sc_night', 'q_census optics', 'a beam goes through a creature and shows its bones'],
  ['salvagers_eye', 'field', 12, "Salvager's Eye", 'Every seam gives twice, and grows back.', 'gt_salvager gt_regrow', 'q_craft haulage bench_craft', 'a unit levers a panel off and two fall out'],
  ['haggler', 'field', 12, 'Haggler', 'Buy cheaper, sell dearer.', `${r2('pf_sc_haggle')} pf_sc_appraise`, 'q_big_haul haulage', 'two hands and a gold watch, a coin slides over, then another'],
  ['haulage', 'field', 24, 'Haulage', 'The Institute collects: valuables pay a quarter more.', 'ft_cart ft_lift ft_drone ft_van', 'q_big_haul gate_room', 'a freight lift comes up loaded, a drone hangs over it'],
  ['dive_locker', 'field', 12, 'Dive Locker', 'Every run starts with mask, tank and fins.', 'fw_dive', 'q_map q_deep', 'a unit in a mask sits in a flooded room, bubbles going up'],
  // ---- the yard: fighting
  ['blunt', 'yard', 8, 'Blunt', 'Clubs hit 16% harder and ring heads.', r2('pf_m_blunt'), 'q_cull second_wind blunt_master', 'a unit beats a padded dummy with a pipe'],
  ['blunt_master', 'yard', 18, 'Overhead', 'The big swing puts things on the floor.', 'pf_m_blunt~3 pf_mv_overhead', 'counter q_press', 'a sledgehammer comes down and the floor jumps'],
  ['blade', 'yard', 8, 'Blade', 'Blades cut 16% deeper and take limbs.', r2('pf_m_blade'), 'edge_work brawler blade_master', 'a unit slices hanging meat down the row'],
  ['blade_master', 'yard', 20, 'Finisher', 'What is down stays down.', 'pf_m_blade~3 pf_mv_finisher', 'q_cull counter', 'a unit stands over something, axe up'],
  ['brawler', 'yard', 10, 'Brawler', 'Fists and chair legs +30%. The shove is a kick.', `${r3('pf_m_improv')} pf_mv_kick`, 'second_wind q_grip', 'a boot sends a filing cabinet across the room'],
  ['thrower', 'yard', 10, 'Thrower', 'Thrown things +45%, three metres further.', r3('pf_m_thrown'), 'brawler armoury', 'bottles burst one after another on a far wall'],
  ['counter', 'yard', 18, 'Counter', 'A dodge answers itself, hard.', `pf_mv_counter ${r2('pf_c_hands')}`, 'q_grip iron_nerves', 'a unit slips a claw and hits back in one move'],
  ['second_wind', 'yard', 10, 'Second Wind', 'Run a fifth longer, bleed less.', `${r2('pf_c_wind')} pf_c_grit`, 'patch_up q_night', 'a unit bent double, breathing, straightens up'],
  ['armoury', 'yard', 14, 'Armoury', 'The Institute\'s own weapons: +11% melee.', 'fw_armoury pf_c_crude', 'q_cull schematics', 'a rack of clubs and axes, one hook still swinging'],
  // ---- the ward: medicine
  ['patch_up', 'ward', 8, 'Patch Up', 'Dress wounds faster. The infirmary opens.', 'pf_md_hands pf_md_kit fq_medcab', 'q_stitch second_wind hearth', 'a unit winds a bandage round its own arm', 'infirmary'],
  ['clean_sutures', 'ward', 12, 'Clean Sutures', 'Wounds bleed a quarter less.', 'pf_md_hands~2 pf_md_suture pf_md_hemo', 'q_stitch field_kit field_surgeon', 'a needle goes in and out of skin under a lamp'],
  ['field_surgeon', 'ward', 24, 'Field Surgeon', 'Wounds close a third faster.', `${r2('pf_md_surgeon')} fq_hospbed`, 'clot_driver clone_vat', 'a unit operates on a unit on a ward bed'],
  ['field_kit', 'ward', 10, 'Field Kit', 'Make bandages and splints. Steadier under fire.', 'rc_field_medic pf_md_pills pf_md_trauma', 'q_lost_unit pattern_cutting', 'scissors, cloth, a splint tied off with teeth'],
  // ---- the works: the bench, the welder, the printer
  ['edge_work', 'works', 8, 'Edge Work', 'Knives, rope and crude tools by hand.', 'rc_edgework rc_lashing rc_crude_tools', 'q_craft bench_craft', 'sparks off a strip of steel on a grindstone'],
  ['bench_craft', 'works', 12, 'Bench Craft', 'Proper tools. The workshop opens.', 'rc_bench fw_tools pf_en_bench', 'q_craft mech_bench schematics', 'a unit saws a plank in a vice', 'workshop'],
  ['pattern_cutting', 'works', 10, 'Pattern Cutting', 'Sew packs and clothes. +1.5 kg.', 'rc_tailor pf_en_belt', 'edge_work locker_room', 'a treadle needle runs up a seam'],
  ['schematics', 'works', 18, 'Recovered Schematics', 'The hard recipes, a third faster.', 'rc_schematics pf_en_bench~2 pf_en_jig', 'q_locks fab_bay tool_hand', 'blueprints unroll and pin themselves to a wall'],
  ['quick_welds', 'works', 12, 'Quick Welds', 'Build 30% faster.', `${r2('pf_en_weld')} pf_en_brace`, 'hatch welder mech_bench', 'a unit in a mask runs a bead down a plate'],
  ['welder', 'works', 14, 'Welding Cart', 'Craft and weld faster again.', 'fw_welder pf_en_wire pf_en_pipe pf_en_salvage', 'power steel_walls', 'gas bottles, a hiss, a blue flame that jumps to white'],
  ['fab_bay', 'works', 18, 'Fab Bay', 'The printer: things for money.', 'fw_bench bp_filament bp_printer', 'q_spool patterns', 'a print head lays a wrench down in layers', 'fab'],
  ['patterns', 'works', 14, 'Stock Patterns', 'Print scrap, nails, plank, cloth, glass.', 'mx_scrap mx_nails mx_wire mx_sheet mx_frame mx_plank mx_cloth mx_rope mx_plastic mx_glass mx_bandage', 'q_press q_bed patterns_parts patterns_lab', 'nails pour off a print bed'],
  ['patterns_parts', 'works', 18, 'Machine Patterns', 'Print motors, batteries, boards, tubes.', 'mx_elec mx_bulb mx_motor mx_battery', 'q_bed servo_arm', 'a motor spins up on the bed before it is finished'],
  ['patterns_lab', 'works', 16, 'Larder Patterns', 'Print food, reagent, seed and spawn.', 'mx_reagent mx_fertilizer mx_glow mx_almond mx_ration mx_feed mx_s_moss mx_s_tuber mx_s_thistle mx_s_ear mx_s_morel mx_s_puff mx_s_hum', 'soil', 'a tin of almond water prints itself, label and all'],
  ['press_works', 'works', 18, 'Press Works', 'Print three at a time, from your own camp.', 'pr_assay pr_cold pr_stamp pr_batch pr_relay', 'q_press haulage radio_post', 'the ram comes down on a wardrobe'],
  // ---- the camp: base building
  ['hatch', 'camp', 8, 'Hatch and Trap', 'A door you can bar, jaws in front of it.', 'bp_spikes bp_hatch bp_traps', 'light_fingers q_own_bed power', 'a hatch swings shut and something hits it from outside'],
  ['power', 'camp', 12, 'Power', 'A generator, poles, caged lamps.', 'bp_wiring bp_gen_rig', 'q_lights mech_bench', 'a pull cord, twice, and a camp lights up'],
  ['bunks', 'camp', 12, 'Bunks and Water', 'Tire a tenth slower. Water you need not boil.', 'fq_bunk fq_vend bp_water rc_ramen', 'q_own_bed q_night hearth calm_loop', 'drops fall off a coil into a cup beside a bunk'],
  ['radio_post', 'camp', 10, 'Radio Post', 'The camp hears what is coming.', 'bp_radio bp_siren', 'q_lights sentry', 'a siren winds up, heads turn'],
  ['mech_bench', 'camp', 12, 'Powered Bench', 'A driven vice, and a compactor for scrap.', 'bp_mech_bench bp_compactor', 'q_own_bed steel_walls', 'a drill press comes down through a plate'],
  ['steel_walls', 'camp', 18, 'Riveted Steel', 'The last wall, the last door, the lathe.', 'bp_steel bp_machine_bench', 'sentry scrap_leg', 'a claw comes through plywood and stops at steel'],
  ['sentry', 'camp', 22, 'Sentries', 'A nail turret and a chain flail.', 'bp_turret bp_flail', 'q_lights plate_dermis', 'a pipe gun swivels, tracks, fires'],
  // ---- the garden
  ['green_thumb', 'garden', 10, 'Green Thumb', 'Fungus beds, and crops a quarter faster.', `${r2('pf_bt_thumb')} bp_fungus pf_bt_forage`, 'q_harvest soil hearth', 'a shoot unrolls into a plant in one breath'],
  ['hydroponics', 'garden', 16, 'Hydroponics', 'Lit racks: twice the speed, little water.', `bp_hydro bp_hydro_tray ${r2('pf_bt_hydro')} hb_hydro fw_hydro`, 'q_harvest bountiful power', 'pink light, roots moving in running water'],
  ['bountiful', 'garden', 20, 'Bountiful', 'Half as much again off every plant.', `${r2('pf_bt_yield')} pf_bt_seeds pf_bt_thumb~3`, 'larder', 'a unit cannot get its arms round a marrow'],
  ['soil', 'garden', 12, 'Living Soil', 'One more from every harvest, faster fungus.', 'pf_bt_compost hb_compost hb_mycology pf_bt_coffee', 'physic', 'a heap steams, mushrooms push up through it'],
  ['physic', 'garden', 12, 'Physic Garden', 'Half the blight. Herbs for the nerves.', `${r2('pf_bt_pest')} hb_ipm pf_bt_herbal pf_bt_calm`, 'calm_loop field_kit', 'a unit turns leaves over with tweezers'],
  ['livestock', 'garden', 12, 'Livestock', 'A pen, a trough, a third more from it.', `bp_pen ${r2('pf_hd_feed')} pf_hd_water hb_rations`, 'q_beast breeding butcher', 'pale hens run to a rattling bucket'],
  ['breeding', 'garden', 18, 'Breeding', 'Young ones, milk, wool and cheese.', 'pf_hd_milk pf_hd_hide pf_hd_shear pf_ck_cheese pf_hd_breed pf_hd_incub hb_incubate hb_breeding', 'apiary cortex_valve', 'an egg rocks under a lamp and splits'],
  ['apiary', 'garden', 14, 'Apiary', 'Bees, honey and royal jelly at the lab.', 'fz_hive fz_super', 'q_harvest', 'a hive lid lifts in a cloud of slow bees', 'apiary'],
  // ---- the kitchen
  ['hearth', 'kitchen', 8, 'Hearth', 'Stew and skewers. Raw makes you sick less.', 'rc_stew rc_skewer pf_ck_clean pf_ck_comfort', 'q_cook hearty', 'a pot lid rattles over a small fire'],
  ['butcher', 'kitchen', 10, 'Butcher', 'Carve a third faster, waste nothing.', `${r2('pf_ck_cleaver')} pf_hd_cull rc_offal rc_marrow`, 'q_cook blade q_tissue', 'a cleaver goes down a rack of ribs'],
  ['larder', 'kitchen', 12, 'Larder', 'Food keeps a third longer.', 'pf_ck_larder pf_ck_ration pf_ck_pickle rc_wax rc_long', 'butcher stores', 'jars on a shelf, something turns over in one'],
  ['hearty', 'kitchen', 12, 'Hearty Meals', 'Hunger and thirst a seventh slower.', `${r2('pf_ck_hearty')} pf_ck_brew pf_ck_barista rc_glow`, 'larder belly_back', 'a unit drinks a bowl dry and sets it down'],
  // ---- the mind: chips and method
  ['calm_loop', 'mind', 10, 'Calm Loop', 'A chip: panic less, stress a third slower.', 'chip_calm chip_steady', 'socket_two lucid', 'a needle settles on a brain trace'],
  ['iron_nerves', 'mind', 24, 'Iron Nerves', 'The chip that never panics.', 'chip_calm~2 chip_calm~3', 'calm_loop q_long_night', 'something screams in a unit\'s face, it blinks'],
  ['lucid', 'mind', 12, 'Lucid Method', 'Hold on to the real for longer.', 'pf_rs_lucid pf_rs_focus pf_md_calm', 'field_notes recall', 'a wall melts, a unit writes a line, it sets again'],
  ['recall', 'mind', 18, 'Recall Lattice', 'A chip: learn a third faster.', r2('chip_recall'), 'grant_writer socket_three', 'the same second of a corridor plays four times'],
  ['senses', 'mind', 16, 'Night Senses', 'Chips: see in the dark, hear through walls, walk quiet.', 'chip_night chip_ear chip_step', 'q_not_caught socket_two', 'an eye opens and the room turns green'],
  ['clot_driver', 'mind', 16, 'Clot Driver', 'A chip: heal faster, corrupt slower.', r2('chip_mend'), 'socket_three belly_back', 'a cut draws itself shut'],
  ['belly_back', 'mind', 14, 'Gut and Mule', 'Chips: eat anything, carry more.', `${r2('chip_gut')} ${r2('chip_mule')}`, 'socket_two', 'a unit eats a tin, then the tin'],
  ['socket_two', 'mind', 12, 'Second Socket', 'Two chips at once.', 'chip_socket', 'scrap_leg', 'a drill, a spine, a click'],
  ['socket_three', 'mind', 24, 'Third Socket', 'Three chips at once.', 'chip_socket~2', 'gantry_spine', 'three lamps come on down a back'],
  ['field_notes', 'mind', 10, 'Field Notes', 'Learn from everything you find.', `${r2('pf_rs_notes')} pf_rs_sample pf_rs_codex pf_rs_specimen`, 'q_census q_tissue lab_bench', 'a unit draws a moth, the moth looks'],
  ['grant_writer', 'mind', 16, 'Grant Writer', 'Everything pays a fifth more research.', r2('pf_rs_grant'), 'q_album lab_bench', 'a typewriter, a bell, a cheque'],
  // ---- hardware: limbs
  ['scrap_leg', 'hardware', 8, 'Scrapjack Parts', 'A steel leg, a vice for a hand.', 'cyber:scrap_leg cyber:vise_hand', 'q_grip tool_hand', 'a leg made of shock absorbers kicks on a stand'],
  ['tool_hand', 'hardware', 10, 'Multitool Hand', 'Every tool at the wrist, a trap for a jaw.', 'cyber:tool_hand cyber:trap_jaw', 'optics servo_arm', 'five fingers become five tools'],
  ['optics', 'hardware', 12, 'Optics', 'An eye that lights, an eye that prices.', 'cyber:lamp_optic cyber:ledger_optic', 'pings', 'an eye on a bench looks round the room'],
  ['servo_arm', 'hardware', 14, 'Servo Arm', 'Lift, swing and haul like two units.', 'cyber:servo_arm', 'piston_arm coil_leg', 'an arm crushes a bucket flat, gently'],
  ['piston_arm', 'hardware', 18, 'Piston Arm', 'One punch goes through a wall.', 'cyber:piston_arm', 'blunt_master', 'a ram fires and the wall is not there'],
  ['coil_leg', 'hardware', 16, 'Coil Runners', 'Faster than what is chasing you.', 'cyber:coil_leg', 'gantry_spine', 'a unit clears a gap no one should clear'],
  ['gantry_spine', 'hardware', 20, 'Gantry Spine', 'Carry the furniture.', 'cyber:gantry_spine', 'plate_dermis', 'a unit walks past with a piano'],
  ['plate_dermis', 'hardware', 26, 'Plate Dermis', 'Teeth break on you.', 'cyber:plate_dermis', 'titan_lobe', 'something bites, and lets go'],
  // ---- the leash: thralls
  ['cortex_valve', 'leash', 14, 'Cortex Valve', 'A brain for small things. They obey.', `tame_mk1 ${r2('pf_hd_calm')}`, 'q_beast twin_valve', 'a valve is screwed into a small skull, the eyes light'],
  ['twin_valve', 'leash', 24, 'Twin Valve', 'Bigger bodies, and a saddle.', 'tame_mk2 tame_ride', 'q_grip labour', 'a unit rides something that hates it'],
  ['labour', 'leash', 26, 'Labour Directive', 'Six at once, set to work at your camp.', 'tame_station tame_pack', 'power titan_lobe', 'thralls crank a generator in step'],
  ['titan_lobe', 'leash', 45, 'Titan Lobe', 'Anything with a skull. Overclocked.', 'tame_overclock tame_mk3', 'sentry', 'a huge head lowers itself to be fitted'],
  // ---- the house: the lab's rooms
  ['lab_bench', 'house', 10, 'Lab Bench', 'Research pays a little more. The lights come up.', `fl_bench ${r2('fl_light')} fl_floor`, 'q_print crt_bank', 'a bunsen lights itself under a flask'],
  ['crt_bank', 'house', 14, 'CRT Bank', 'The monitor room: every camera at once.', 'fl_crt', 'q_cams pings', 'twenty tubes, a figure walks from one to the next', 'monitors'],
  ['stores', 'house', 10, 'Stores', 'A stores room: pick tools for the next run.', 'fl_shelves', 'q_home lab_bench', 'shelves fill from the bottom up', 'stores'],
  ['containment', 'house', 14, 'Containment', 'Keep one behind glass. Prestige pays.', 'fz_jars fz_encl', 'q_tissue museum cortex_valve', 'a hand on glass, then one from the other side', 'zoo'],
  ['museum', 'house', 14, 'Museum', 'Show what you found. Donors pay.', 'fz_case fz_hall', 'q_album curios', 'a doll turns in a lit case', 'museum'],
  ['gate_room', 'house', 24, 'Gate Room', 'Tune the exit door to a level you know.', 'fl_gate', 'q_home q_deep_map', 'a ring of coils spins up round a door', 'gate'],
  ['clone_vat', 'house', 20, 'Clone Vat', 'A spare body. The next death walks out.', 'clone_vat', 'q_home', 'a shape turns over in green fluid'],
  // ---- the vault: wardrobe, decor, curios
  ['locker_room', 'vault', 8, 'Locker Room', 'Dyes, caps, shades, a scarf, a cone.', 'dsn_suit_orange dsn_suit_grey dsn_hat_watch dsn_hat_bucket dsn_eyes_shades dsn_face_bandana dsn_hat_crown dsn_neck_scarf dsn_hat_cone', 'q_print break_room', 'a unit tries hats in a cracked mirror'],
  ['break_room', 'vault', 10, 'Break Room', 'Coffee, a radio, an aquarium, the old lab\'s furniture.', 'fd_coffee fd_tea fd_radio fd_radiator fd_aquarium fd_lava fd_rug fd_poster fd_minifridge fd_hood fd_centri fd_specfridge fd_plans fd_drafting fd_scope fd_manifold fd_shower fd_gurney', 'lab_bench', 'a percolator, a radio, three pale fish'],
  ['curios', 'vault', 10, 'Curios', 'Headcases, statuettes, things in jars.', 'fc_debtor fc_hazmat fc_voss fc_guard fc_cowerling fc_hush fc_tallyman fc_plushkin fc_mirrorling fc_jar fc_bobble fc_moth fc_s_calder fc_s_debtor fc_s_guard fc_s_voss fc_s_lintel fc_s_doe', 'locker_room', 'a shelf of vinyl heads, one follows you'],
  ['lure_optics', 'vault', 14, 'Cold Light', 'A visor and a weave that glow in the deep.', 'dsn_suit_circuit', 'q_deep optics', 'circuits run with light down a suit in the dark'],
];

// ================================================================== quests: [id, wing, title, ask, deed, goal, $, RP, keys, links, scene, rooms?, now?]
type Qu = [id: string, wing: Wing, title: string, line: string, deed: Deed, goal: number, cash: number, rp: number, keys: string, links: string, scene: string, rooms?: string, now?: boolean];
const QUESTS: Qu[] = [
  ['q_haul', 'core', 'Haul Home', 'Sell one valuable at a press.', 'sell', 1, 60, 5, 'gt_sling', 'deep_pockets haggler', 'a gold watch goes under the ram, coins come out', '', true],
  ['q_print', 'core', 'First Print', 'Photograph one inhabitant.', 'photo', 1, 40, 5, '', 'keen_eye survey_echo q_risky', 'a flash, and something in the doorway', 'archive'],
  ['q_home', 'core', 'Go Back In', 'Find your own body and take it all back.', 'recover', 1, 100, 8, '', 'patch_up q_out', 'a unit kneels by a unit in the same suit'],
  ['q_out', 'house', 'Way Out', 'Leave a run alive.', 'home', 1, 200, 14, '', 'stores haulage', 'a coach door closes on an empty platform', 'talents'],
  ['q_big_haul', 'field', 'One More Trip', 'Sell $2,000 of valuables in one life.', 'cash', 2000, 400, 16, 'dsn_hat_tophat dsn_eyes_monocle', 'q_haul', 'a unit cannot shut its pack, and keeps going'],
  ['q_locks', 'field', 'Tumblers', 'Pick 3 locks.', 'pick', 3, 80, 8, '', 'q_map', 'pins lift one by one in a cutaway lock'],
  ['q_map', 'field', 'Survey', 'Walk into 3 levels.', 'map', 3, 100, 8, '', 'q_deep_map', 'a pin goes into a map, and another'],
  ['q_deep_map', 'field', 'The Long Survey', 'Walk into 9 levels.', 'map', 9, 300, 20, '', 'survey_deep q_deep', 'a string runs between nine pins'],
  ['q_deep', 'field', 'Below', 'Dive in the Deep End.', 'dive', 1, 160, 12, '', 'q_map', 'a lamp goes down into black water'],
  ['q_signal', 'field', 'Clean Signal', 'Hold 5 clean scanner locks.', 'lock', 5, 80, 8, 'dsn_eyes_led', 'deep_scan', 'a wandering beam is held still'],
  ['q_census', 'menagerie', 'Census', 'Scan 4 kinds of inhabitant.', 'scan', 4, 80, 8, '', 'keen_eye q_album', 'four outlines fill in on a chart'],
  ['q_risky', 'menagerie', 'Too Close', 'Take 3 photographs of things that are after you.', 'risky', 3, 150, 14, '', 'q_not_caught q_album', 'teeth fill the viewfinder'],
  ['q_album', 'menagerie', 'The Album', 'Photograph 10 kinds of inhabitant.', 'album', 10, 300, 24, '', 'containment', 'prints flap on a line, one turns its head'],
  ['q_tissue', 'menagerie', 'Tissue Run', 'Take a sample from 2 inhabitants.', 'sample', 2, 120, 9, '', 'field_notes', 'a swab, a jar, a label', 'samples'],
  ['q_eggs', 'menagerie', 'Egg Census', 'Scan 3 Worm Train eggs.', 'eggs', 3, 200, 16, '', 'q_census ringer', 'sacs glow along a tunnel wall'],
  ['q_cams', 'menagerie', 'Cold Prints', 'Catch 2 inhabitants on the security cameras.', 'cams', 2, 80, 8, '', 'q_print', 'a grey picture, a grey shape, a timecode'],
  ['q_not_caught', 'yard', 'Not Caught', 'Slip a Stalker that has seen you.', 'uncaught', 1, 150, 12, '', 'second_wind', 'two sets of steps, one a second late'],
  ['q_cull', 'yard', 'Cull', 'Put down 8 hostile inhabitants.', 'kill', 8, 160, 12, 'dsn_face_goalie', 'brawler', 'a tally scratched on a wall gets one longer'],
  ['q_grip', 'yard', 'Slipped the Grip', 'Break free from 3 holds.', 'grip', 3, 100, 10, 'dsn_suit_stripe', 'q_cull', 'an arm in a mouth, a knee, the arm is out'],
  ['q_stitch', 'ward', 'Steady Hands', 'Stitch 3 wounds without a slip.', 'stitch', 3, 80, 9, 'dsn_suit_white', 'q_lost_unit', 'a needle that does not shake'],
  ['q_lost_unit', 'ward', 'Lost Unit', "Bring back a lost unit's tag.", 'retrieve', 1, 180, 12, 'dsn_neck_tags', 'q_home', 'a tag on a chain, on a hand'],
  ['q_night', 'ward', 'Night Watch', 'Live through a night.', 'nights', 1, 80, 8, '', 'q_long_night', 'a clock hand goes over the small hours', 'quarters'],
  ['q_long_night', 'ward', 'Long Night', 'Live 3 nights in one life.', 'lifeNights', 3, 320, 22, 'dsn_suit_red', 'q_stay', 'three candles, two out'],
  ['q_craft', 'works', 'Field Repairs', 'Make 5 things.', 'craft', 5, 60, 6, '', 'light_fingers', 'tape, wire, a lamp that works'],
  ['q_press', 'works', 'Feed the Press', 'Crush 20 things.', 'press', 20, 150, 10, '', 'q_haul', 'chair after chair goes under the ram'],
  ['q_spool', 'works', 'First Spool', 'Wind a spool on the filament maker.', 'spool', 1, 60, 6, '', 'q_bed', 'hot filament winds onto a reel'],
  ['q_bed', 'works', 'Off the Bed', 'Print 3 things.', 'print', 3, 120, 9, 'dsn_eyes_goggles', 'patterns', 'three small somethings cool on a plate'],
  ['q_own_bed', 'camp', 'A Bed of Your Own', 'Build a bed. The next unit wakes in it.', 'bed', 1, 80, 7, '', 'q_home bunks', 'a cot unfolds in a corner with a lamp'],
  ['q_lights', 'camp', 'Lights On', 'Build a powered camp.', 'camp', 1, 160, 14, 'dsn_suit_hazard', 'steel_walls', 'a ring of light, and eyes outside it'],
  ['q_harvest', 'garden', 'Harvest', 'Bring in 4 crops.', 'harvest', 4, 90, 9, '', 'q_cook', 'a basket fills'],
  ['q_beast', 'garden', 'Tamer', 'Tame an inhabitant.', 'tame', 1, 180, 12, 'dsn_neck_collar', 'q_harvest', 'a hand held out, and a long wait'],
  ['q_cook', 'kitchen', 'Field Kitchen', 'Cook 3 dishes.', 'cook', 3, 70, 7, '', 'bunks', 'three plates go down on a crate'],
  ['q_errand', 'house', 'Room Service', 'Run 3 errands for the Guest.', 'errand', 3, 160, 12, '', 'q_rite haggler', 'a bell, a tray, a hand that does not move'],
  ['q_stay', 'house', 'House Rules', 'Keep 2 nights at the Halcyon.', 'stay', 2, 340, 24, '', 'gate_room q_errand', 'a door handle turns, and stops'],
  ['q_rite', 'menagerie', 'Offerings', "Keep 4 of the street's rites.", 'rite', 4, 180, 14, '', 'q_obey lucid', 'a coin, a bell rope, two claps'],
  ['q_obey', 'menagerie', 'Street Manners', "Obey 4 of the street's inhabitants to their faces.", 'obey', 4, 360, 26, 'dsn_face_smile', 'iron_nerves', 'a unit bows very low to something at a pond'],
];

/** old keys everyone has (the first room's) */
export const FREE_KEYS: string[] = UPGRADES[0][5].split(' ');
/** old keys no cell gives, on purpose (none: every one of them found a room) */
export const DROPPED_KEYS: string[] = [];

// ================================================================== the graph
const words = (s?: string) => (s ? s.split(/\s+/).filter(Boolean) : []);
function build(): Cell[] {
  const out: Cell[] = [];
  for (const [id, wing, rp, title, line, keys, links, scene, rooms] of UPGRADES) out.push({ id, kind: 'upgrade', wing, title, line, links: words(links), scene, keys: words(keys), rooms: words(rooms), rp });
  for (const [id, wing, title, line, deed, goal, cash, rp, keys, links, scene, rooms, now] of QUESTS) out.push({ id, kind: 'quest', wing, title, line, links: words(links), scene, keys: words(keys), rooms: words(rooms), deed, goal, reward: { cash, rp }, opens: words(links), now });
  for (const [key, title, threat, weak, links, x] of CREATURE_ROWS) {
    out.push({ id: 'c_' + key, kind: 'creature', wing: 'menagerie', title, line: 'Three photographs.', links: words(links), scene: `the ${title.replace(/^The /, '')} moves about its room behind glass`, keys: x?.keys ?? [], rooms: [], species: key, also: x?.also ?? [], threat, weak, photoRp: PHOTO_RP(threat) });
  }
  // a creature's links may name other creatures by their species key
  const by = new Map(out.map((c) => [c.id, c]));
  for (const c of out) c.links = c.links.map((l) => (by.has(l) ? l : by.has('c_' + l) ? 'c_' + l : l));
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
