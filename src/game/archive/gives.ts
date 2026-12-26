// WHAT A NODE HANDS OVER (docs/CORE_LOOP.md "Progression"): every node of the skill tree gives something new to do, never
// a bare percentage. Pure data with no imports, so scripts/archivecheck.mjs holds it against the game in node.
//   GIVES[id]   say    what it does, in a sentence or two (the tree's screen shows it)
//               rec    pages of the book: crafting recipes (src/items/recipes.ts), a dish (dish:<node>)
//               pcs    pieces of the building set (src/build/pieces.ts)
//               tool   one of the seven field tools (src/game/codex.ts)
//               fn     a function of its own: some system asks hasNode('<id>') (src/game/research.ts)
//               by     old keys of the cell that do it already: something in the game asks hasUnlock for them
//               soon   it is not built yet: shut for everyone who does not own it, and the way past it stays open
// The three ways to a page: a node (GIVES), a find taken apart (FINDS; many node pages have one as well, in their
// recipe's `discover`), a sheet in the world (SHEETS). FIRST is the book's first page; HAND_WORK is done to the thing
// itself (tear, open, sharpen, take apart) and never fills the book.
export interface Give { say: string; rec?: string; pcs?: string; tool?: string; by?: string; fn?: true; soon?: true }
const NOT_YET = 'The Institute has not finished this one. The way past it is open.';

export const GIVES: Record<string, Give> = {
  first_room: { say: 'Every unit wakes here, with nothing. Everything the Institute learns runs out from this bed.' },
  // ---- the unit: hands, survey, medicine, mind, limbs
  light_fingers: { say: 'Every unit goes in with a roll of lockpicks: any door, drawer or cabinet, two seconds, without a sound.', fn: true },
  soft_soles: { say: 'Two things to throw: the Lure Jar, and a Noisemaker you can make. They go and look. You go the other way.', rec: 'make_noisemaker', tool: 'lure' },
  deep_pockets: { say: 'Carts in the levels roll loaded: put 80 kg on one and push it home. The wheels squeal. You can build one, too.', rec: 'sew_tote', pcs: 'trolley', fn: true },
  haggler: { say: 'Whoever sells anything down there keeps a second tray, with one sheet on it that the book does not have.', fn: true },
  salvagers_eye: { say: 'Make a pipe wrench, a hacksaw and tin snips. Pipe runs and dead machines come apart for copper, brass and motors.', rec: 'zr_pipe_wrench zr_hacksaw zr_tin_snips' },
  dive_locker: { say: 'Mask, tank and fins at the start of every run: the way through the Throat into The Deep.', by: 'fw_dive' },
  haulage: { say: NOT_YET, soon: true },
  keen_eye: { say: 'The Sonar Pinger. Three pings, and everything that moves within 18 m shows through the walls. It hears the ping too.', tool: 'pinger' },
  survey_echo: { say: 'The map draws itself through walls, and takes eight pins of your own. The next unit finds them there.', fn: true },
  optics: { say: 'Two eyes to fit. One throws the lamp twice as far, and is seen as far. The other hangs a price over every valuable in the room.', fn: true },
  senses: { say: 'Three chips: see in the dark, hear steps through walls, walk quietly. One to a socket.', by: 'chip_night chip_ear chip_step' },
  survey_deep: { say: 'A thread on the map from where you stand to the nearest way out you have seen. It does not know what is on it.', fn: true },
  pings: { say: 'What moves near you is a dot on the map. How many, and never what.', by: 'map_ping' },
  deep_scan: { say: NOT_YET, soon: true },
  patch_up: { say: 'Suture kits, swabs and clean dressings by hand, and two bandages in every new pocket. The infirmary opens.', rec: 'make_suture make_alcohol_wipes disinfect_bandage alcohol_bandage', fn: true },
  field_kit: { say: 'The medical table, and what burns, sprains and cuts ask for.', rec: 'make_poultice zr_burn_gel zr_cold_pack zr_elastic_wrap zf_silk_bandage', pcs: 'med_table' },
  clean_sutures: { say: 'Gauze that stops an artery in one go, strips that close a cut on the run, a tonic that makes the blood back.', rec: 'zr_hemostatic zr_butterfly zr_iron_tonic' },
  belly_back: { say: 'Two chips: eat raw and rotten without paying for it, or carry like a mule.', by: 'chip_gut chip_mule' },
  clot_driver: { say: 'A chip that closes small wounds by itself, and the cure for corruption made with your own hands.', rec: 'make_checksum_pills make_sim_patch' },
  iron_nerves: { say: 'The Calm-Inhaler, and smelling salts by hand. The Calm Loop swallows one whole panic a run.', rec: 'zr_salts zr_lozenges', tool: 'inhaler', fn: true },
  field_surgeon: { say: 'The operating table as a piece of your camp. Fit limbs, close a stump, cut a parasite out: down there, on yourself.', pcs: 'cyber_table' },
  calm_loop: { say: 'The first chip in the neck, a choice of two: a slower panic, or steadier nerves.', by: 'chip_calm chip_steady' },
  socket_two: { say: 'A second socket down the spine: two chips at once.', by: 'chip_socket' },
  field_notes: { say: 'The Mk II sample kit: two samples from a body, and longer to take them in.', tool: 'kit2' },
  lucid: { say: 'Almond water, dreamlily tea and hush tea by your own hand. A pot that makes the walls stand still.', rec: 'make_lucid_tea make_almond_water zr_hush_tea' },
  grant_writer: { say: 'A flashgun on the camera. It lights 15 m, and what looks into it staggers. Then it knows where you are.', fn: true },
  recall: { say: 'The next unit wakes remembering: half of every skill the last one had. And a third socket down the spine.', fn: true },
  socket_three: { say: NOT_YET, soon: true },
  scrap_leg: { say: 'A steel leg that never limps and kicks like a car door, and a vice that never drops what it holds.', rec: 'make_scrap_leg' },
  tool_hand: { say: 'A hand that is a driver, pliers, a blade and a tin opener wherever a tool is asked for. And a trap for a jaw.', fn: true },
  servo_arm: { say: 'An arm that lifts what takes two: a fridge, a sofa, a vending machine, whole, to a door or to the press.', fn: true },
  plate_dermis: { say: 'Plate under the skin. The first hold of a fight slips off it with a shriek.', fn: true },
  gantry_spine: { say: 'A body, or something still breathing, over the shoulder at a walk.', fn: true },
  coil_leg: { say: NOT_YET, soon: true },
  piston_arm: { say: 'A fist that is a door. Plaster walls in two blows, locked doors in one, and the whole floor hears each of them.', fn: true },
  // ---- combat
  blunt: { say: 'Four clubs to make: a nailed bat, a pipe club, a spiked club, a spiked plank.', rec: 'make_bat_nailed make_pipe_club zf_spiked_club zf_spiked_plank' },
  blunt_master: { say: 'Hold a heavy swing and it comes down from overhead. What it hits is on the floor.', by: 'pf_mv_overhead' },
  blade: { say: 'A shiv, a bone knife and a knife on a pole, and cuts that take the limb.', rec: 'make_shiv zf_bone_knife make_spear_knife' },
  blade_master: { say: 'A blow for what is already down, and a spear off a stair rail.', rec: 'zr_stair_spear' },
  brawler: { say: 'The shove is a kick. Small things go down, furniture goes across the room.', by: 'pf_mv_kick' },
  second_wind: { say: 'Caught, you come out of the coat, or the pack, and it keeps that instead. Break a grip and it costs them.', fn: true },
  counter: { say: NOT_YET, soon: true },
  thrower: { say: 'A slingshot, a silk sling, and a bottle with a burning rag in it.', rec: 'make_slingshot zf_sling make_molotov' },
  armoury: { say: 'Every unit takes one Institute weapon in: baton, fire axe, nail gun, flare gun. Lose it, and the next one costs dollars.', rec: 'repair_nail_gun', fn: true },
  cortex_valve: { say: 'Open a skull, seat a brain, and a small inhabitant is yours: follow, stay, guard.', rec: 'make_brain_mk1' },
  twin_valve: { say: 'Bigger bodies, and a saddle. Ride what used to hunt you.', rec: 'make_brain_mk2' },
  labour: { say: 'Thralls work your camp: haul to the crates, crank the generator, tend the beds, stand guard. Six at once.', by: 'tame_station tame_pack' },
  titan_lobe: { say: 'Anything with a skull, even what you have been running from. Hurt it, or leave it alone a night, and it remembers who you are.', rec: 'make_brain_mk3', fn: true },
  // ---- building
  hatch: { say: 'A door you can bar, with spikes and a jaw trap in front of it. Wire snares and a box trap by hand.', rec: 'make_snare_wire make_trap_box', pcs: 'hatch spikes jaw_trap' },
  steel_walls: { say: 'The last wall and the last door, and the plate they are made of.', rec: 'zh_plate make_sheet_metal zh_hinge', pcs: 'steel_wall steel_door' },
  power: { say: 'A generator, poles, caged lamps, a work light: a lit camp in a dark level.', rec: 'zh_harness zh_harness_zip jury_rig_fuse', pcs: 'gen_rig portable_gen pole work_lamp floodlight' },
  mech_bench: { say: 'The powered bench, the lathe and the compactor. Gears, motors and frames by your own hand.', rec: 'zh_gear zh_motor zh_frame', pcs: 'mech_bench machine_bench compactor' },
  sentry: { say: 'A nail turret and a chain flail: a camp that is still there when you come back.', pcs: 'turret flail' },
  bunks: { say: 'A still and a condenser: water without boiling it, water without a tap. Bleach and tablets by the drop.', rec: 'make_rain_collector purify_bleach purify_tablets', pcs: 'condenser still' },
  radio_post: { say: NOT_YET, soon: true },
  green_thumb: { say: 'A planter and a fungus bed, and the spawn to fill them.', rec: 'make_kit_planter make_spawn_ear make_spawn_puff zf_spawn_bluecap', pcs: 'planter fungus_bed' },
  soil: { say: 'Compost, feed and biomass out of anything that rots. A dead inhabitant too.', rec: 'make_compost make_fertilizer_bio make_biomass make_biomass_meat' },
  physic: { say: 'Medicine you grow: two tinctures, a salve, and a spray against the mites.', rec: 'zf_tincture_bluecap zf_tincture_hush zf_salve zf_spray' },
  hydroponics: { say: 'Lit racks and trays. Crops in the dark, twice as fast, on hardly any water.', pcs: 'hydro hydro_tray' },
  bountiful: { say: NOT_YET, soon: true },
  livestock: { say: 'A pen, a trough and feed. Hens for eggs, grubs for silk and thread.', rec: 'make_feed_mash make_feed_moss zf_feed_sack zf_feed_cress zf_feed_seed', pcs: 'pen trough' },
  apiary: { say: 'The hive room at the lab: salve, tonic and wax go down with the unit. An incubator and a cheese press for the camp.', rec: 'zm_honey_salve zm_royal_tonic zm_sugar_water make_wax_candle zf_incubator zf_cheese' },
  breeding: { say: NOT_YET, soon: true },
  // ---- crafting
  edge_work: { say: 'A knife, a hammer and a grip out of what lies about. A hoe and a trowel.', rec: 'zf_hoe zf_trowel' },
  pattern_cutting: { say: 'The sewing table: a real backpack, a sleeping bag, a down liner against the cold.', rec: 'sew_backpack make_sleeping_bag zf_down_liner', pcs: 'sew_table' },
  bench_craft: { say: 'The workshop opens, and the bench comes in a box: carry a workbench, a table and a bed in as kits.', rec: 'make_workbench make_kit_table make_kit_bed zf_shears zf_can zr_glass_cutter' },
  schematics: { say: 'The electronics bench, relays, a spark lighter, and cables that start any car without its key.', rec: 'zh_relay zr_spark_lighter charge_battery_static zr_jumper_cables zr_revalve_radio', pcs: 'elec_bench', fn: true },
  fab_bay: { say: 'The printer and the filament maker, at the lab and as pieces of your camp.', pcs: 'fab_filament fab_printer' },
  patterns: { say: 'Print scrap, nails, wire, sheet, plank, cloth, rope, glass and bandages. Motors, batteries, boards and tubes.', by: 'mx_scrap' },
  patterns_lab: { say: 'Print food, reagent, almond water, seed and spawn.', by: 'mx_reagent' },
  patterns_parts: { say: NOT_YET, soon: true },
  quick_welds: { say: 'Plate: a scrap wall, a plate barricade, a locker, steel shelves, a tool chest.', pcs: 'plate_wall metal_barricade locker shelving tool_chest' },
  welder: { say: 'The torch cuts as well as joins. Any locked door, locker or safe: twenty seconds, bright and loud.', fn: true },
  press_works: { say: 'Your claim beacon is a press. Sell what you carry from your own camp, and print three at a time.', pcs: 'beacon' },
  hearth: { say: 'A stove for the camp. Stew, skewers and noodles.', rec: 'dish:rc_stew dish:rc_skewer dish:rc_ramen', pcs: 'stove' },
  butcher: { say: 'Take a carcass right down: offal, marrow, jerky, and a broth that glows.', rec: 'dish:rc_offal dish:rc_marrow dish:rc_glow make_jerky zf_jerky_hen' },
  larder: { say: 'Food that keeps for days: pickles, salted eggs, potted meat, ration bars, tallow candy.', rec: 'zf_pickles zf_salted_eggs zf_potted make_ration_bar dish:rc_wax dish:rc_long' },
  hearty: { say: NOT_YET, soon: true },
  // ---- the lab
  lab_bench: { say: 'The bench makes its first two tools: a Sedative Dart, ten seconds down, and Seam Foam, six seconds stuck.', tool: 'dart foam' },
  stores: { say: 'The stores room: three straps for tools on the way down, where there was one.', fn: true },
  locker_room: { say: 'The next unit goes down dressed for where it goes: rubber, leather, a winter coat, hi-viz. A Hazmat Filter to strap on.', tool: 'filter', fn: true },
  gate_room: { say: 'Dial the door to any level you have come home from alive, or walked three times.', fn: true },
  crt_bank: { say: 'The night desk keeps every bed you have left down there on a screen. Choose the one the next unit wakes in.', fn: true },
  break_room: { say: 'Coffee, tea or soup before the door: six hours without tiredness, or fear, or hunger. One only.', rec: 'zr_roast_coffee', fn: true },
  clone_vat: { say: 'A second body in the vat. The next death walks out of it with everything it knew. The first is on the house.', fn: true },
  containment: { say: NOT_YET, soon: true },
  curios: { say: 'A ring of salt, in every level. What is no worse than threat 2 will not cross it for a night.', fn: true },
  lure_optics: { say: 'Light without fire: a glow jar, glow paint, two lanterns. And a suit that glows.', rec: 'make_glow_jar make_glow_paint make_lantern zr_signal_lantern' },
  museum: { say: NOT_YET, soon: true },
};

// ================================================================== the book
/** known on the first day */
export const FIRST = 'make_cloth carve_bone_needle braid_rope twist_grass_cord knot_sheets tourniquet_rags make_splint boil_water boil_bandage make_torch make_campfire_kit make_spear make_nailed_plank make_scrap_arm make_stew cook_rice brew_tea'.split(' ');
export const FIRST_PIECES = 'camp_flag crate barricade bunk campfire worktable research_table'.split(' ');
/** hand work: done to the thing itself, never a page */
const WORK = /^(rip_|open_|pry_|strip_|sharpen_|butcher_|seeds_from_|zf_seed_|wash_|repair_|recharge_|charge_battery$)/;
const WORK_X = new Set('saw_firewood split_kindling cut_jump_rope slice_bread zr_glass_shards cut_seed_potato zf_cuttings listen_music journal_entry patch_clothing zf_lint_thread zf_lint_cloth zf_silk_thread zf_draw_thread fix_field_radio make_worry_stone'.split(' '));
export const isHandWork = (key: string) => !NODE_OF.has(key) && (WORK.test(key) || WORK_X.has(key));
/** learned from a find taken apart and no other way: [recipe, find] */
export const FINDS: [string, string][] = `make_torch_gas:gas_can make_snare:rope make_bait:trap_snare_item make_hook_hand:pipe_wrench make_peg_leg:crutch make_crutch_wood:crutch make_crutch_pipe:crutch
  make_nightlight:nightlight tourniquet_belt:belt zf_silk_rope:grub_silk zr_epoxy:epoxy_tin zf_poultice_bluecap:bluecap zf_poultice_mint:hush_mint
  zr_sports_drink:pl_sports_drink zr_milkshake:ml_milkshake zr_cough_syrup:cough_syrup zr_omelette:dish_pepper_omelette zr_ramen:instant_noodles zr_fries:seeds_potato zf_jerky_moon:moon_meat zf_moon_cheese:moon_milk
  zr_hand_drill:hand_drill make_campfire_kit_twigs:twigs tourniquet_strips:belt make_splint_twigs:twigs zh_nails:nails zh_planks:plank`.split(/\s+/).map((s) => s.split(':') as [string, string]);
/** learned from a sheet in the world and no other way */
export const SHEETS = 'make_kit_crate make_kit_chair cook_pasta cook_noodles brew_coffee make_soup_pot make_salad make_sandwich make_pb_sandwich'.split(' ');

const list = (s?: string) => (s ? s.split(' ') : []);
export const recOf = (id: string) => list(GIVES[id]?.rec).filter((k) => !k.startsWith('dish:'));
export const dishesOf = (id: string) => list(GIVES[id]?.rec).filter((k) => k.startsWith('dish:')).map((k) => k.slice(5));
export const piecesOf = (id: string) => list(GIVES[id]?.pcs);
export const toolsOf = (id: string) => list(GIVES[id]?.tool);
/** recipe key, piece key, tool key -> the node that hands it over */
export const NODE_OF = new Map<string, string>(), PIECE_NODE = new Map<string, string>(), TOOL_NODE = new Map<string, string>();
for (const id of Object.keys(GIVES)) { for (const k of recOf(id)) NODE_OF.set(k, id); for (const k of piecesOf(id)) PIECE_NODE.set(k, id); for (const k of toolsOf(id)) TOOL_NODE.set(k, id); }
const FIND_OF = new Map(FINDS), FIRST_SET = new Set(FIRST), SHEET_SET = new Set(SHEETS);
/** the find that teaches a page no node has */
export const findOf = (key: string) => FIND_OF.get(key);
/** must the page be in the book before the thing can be made */
export const isPage = (key: string) => !FIRST_SET.has(key) && !isHandWork(key);
export type Way = 'first' | 'hand' | 'node' | 'find' | 'sheet';
/** how a page can be had (its signs in the book); [] : no way at all, which archivecheck refuses */
export function waysTo(key: string, discover?: string[]): Way[] {
  if (FIRST_SET.has(key)) return ['first']; if (isHandWork(key)) return ['hand'];
  const w: Way[] = []; const n = NODE_OF.get(key); if (n && !GIVES[n].soon) w.push('node'); if (FIND_OF.has(key) || discover?.length) w.push('find'); if (SHEET_SET.has(key)) w.push('sheet'); return w;
}
