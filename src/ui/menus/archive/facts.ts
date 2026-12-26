// WHAT A NODE DOES (round 43): one or two plain sentences, and its real numbers (an item's icon, before, after). They
// are what the rules say: src/game/unitTree.ts, facilityTree.ts, src/entities/cyber.ts. What it lets the player build
// comes from the building set itself (src/build/pieces.ts).
import { PIECES } from '../../../build/pieces';
import { allRecipes } from '../../../items/recipes';
import type { Cell } from '../../../game/archive';

export type Num = [icon: string, before: string, after: string];
const F: Record<string, [string, ...Num[]]> = {
  first_room: ['Every unit wakes here, with nothing. Everything the Institute learns runs out from this bed.'],
  light_fingers: ['You empty drawers, lockers and bodies faster, and strip furniture for its parts in less time.', ['tape_measure', '100%', '72%']],
  deep_pockets: ['You carry more before the weight slows you, and can wear a proper frame pack.', ['backpack_hiking', '+0 kg', '+10 kg']],
  soft_soles: ['Your steps carry less far, crawling least of all. You find more wild food and need a little less of it.', ['sneakers', '100%', '88%'], ['canned_corn', '100%', '130%']],
  keen_eye: ['The scanner gets its lens. It locks on from across a hall and reads faster.', ['binoculars', '10 m', '18 m']],
  survey_echo: ['The map fills itself in around you as you walk, walls or no walls, and shows what every facility is.', ['compass', '0', '5']],
  survey_deep: ['The echo reaches almost three times as far, and marks the way to the job you are tracking.', ['compass', '5', '14']],
  pings: ['Anything that moves near you shows on the map, which way it faces, and rings if it is dangerous.', ['noisemaker', '0', '34']],
  deep_scan: ['Scans start from further off, finish sooner and earn half as much data again. They work in the dark.', ['multimeter', '100%', '150%']],
  salvagers_eye: ['Every seam and scrap heap gives twice, and grows back while you are away.', ['scrap_metal', 'x1', 'x2']],
  haggler: ['Every shop charges you less and pays you more.', ['gold_chain', '100%', '112%'], ['soda_can', '100%', '88%']],
  haulage: ['The Institute sends for your haul: a cart, a lift, a drone, a van. Every valuable pays a quarter more.', ['gold_chain', '100%', '125%']],
  dive_locker: ['Every run starts with a mask, a full tank and fins, so flooded levels are open to you from the first minute.', ['dive_mask', '0', '3']],
  blunt: ['Clubs, pipes and hammers hit harder and leave heads ringing for longer.', ['bat_nailed', '100%', '116%']],
  blunt_master: ['Hold a heavy blow and it comes down overhead: more damage, and what it hits goes to the floor.', ['sledgehammer', '100%', '124%']],
  blade: ['Knives, machetes and axes cut deeper, and take limbs off more often.', ['machete', '100%', '116%']],
  blade_master: ['Finish what is on the ground with one killing blow. A cut through a limb takes the limb.', ['machete', '116%', '124%']],
  brawler: ['Bare hands and anything you pick up hit harder. Your shove becomes a kick that sends things flying.', ['chair_leg', '100%', '130%']],
  thrower: ['Everything you throw flies further and lands harder.', ['brick', '100%', '145%'], ['tape_measure', '+0 m', '+3 m']],
  counter: ['Dodge at the right moment and you hit back by yourself. Break a grip and it costs them.', ['baton', '100%', '112%']],
  second_wind: ['You run for longer before your lungs give out, bleed less and keep your head.', ['sneakers', '100%', '121%'], ['bandage', '100%', '88%']],
  armoury: ['The Institute opens its own rack: truer clubs, bone knives and slings, and a harder swing with all of them.', ['custody_baton', '100%', '111%']],
  patch_up: ['You clean and dress wounds faster, and what you dressed heals sooner. The infirmary opens at the lab.', ['bandage', '100%', '72%']],
  clean_sutures: ['Wounds you have seen to bleed a good quarter less.', ['scalpel', '100%', '72%']],
  field_surgeon: ['Wounds close in two thirds of the time, even while you walk on them.', ['first_aid_kit', '100%', '132%']],
  field_kit: ['Make bandages and splints from cloth and sticks. Panic takes longer to reach you.', ['splint', '0', '1'], ['painkillers', '100%', '90%']],
  edge_work: ['Make knives, rope and crude tools with nothing but your hands.', ['scrap_knife', '0', '1']],
  bench_craft: ['Make proper tools at a bench, faster than before. The workshop opens at the lab.', ['hammer', '100%', '74%']],
  pattern_cutting: ['Sew packs, clothes and patches. A good belt carries a little more.', ['sewing_kit', '+0 kg', '+1.5 kg']],
  schematics: ['Read the recovered drawings: the hard recipes open, and a jig makes everything quicker.', ['tape_measure', '100%', '90%']],
  quick_welds: ['Welds take in a third less time, on walls, machines and doors alike.', ['welding_torch', '100%', '71%']],
  welder: ['A welding cart for the workshop. You craft, weld and strip faster again.', ['welding_torch', '71%', '61%'], ['hammer', '100%', '89%']],
  fab_bay: ['Build the filament maker and the printer, and print what you need for money.', ['wire', '0', '2']],
  patterns: ['The printer learns eleven stock parts, from nails and planks to cloth and glass.', ['nails', '0', '11']],
  patterns_parts: ['The printer learns machine parts: motors, batteries, tubes and circuit scrap.', ['motor', '0', '4']],
  patterns_lab: ['The printer learns thirteen things for the larder and the garden: water, rations, feed, seed and spawn.', ['almond_water', '0', '13']],
  press_works: ['Print three at a time for one fee, and use the press from your own camp.', ['scrap_metal', 'x1', 'x3']],
  hatch: ['Build a door you can bar from inside, and set steel jaws and spikes in front of it.', ['spring', '0', '3']],
  power: ['Build a generator, run cables from pole to pole, and light your camp.', ['battery', '0', '6']],
  bunks: ['Your bed at the lab is better, so you tire slower. In camp you can collect and filter your own water.', ['pillow_item', '100%', '91%'], ['water_bottle', '0', '1']],
  radio_post: ['Build a radio and a siren. The camp hears what is coming before it arrives.', ['radio_portable', '0', '1']],
  mech_bench: ['Build a driven bench for the big jobs, and a compactor that turns scrap into parts.', ['gear', '0', '2']],
  steel_walls: ['Walls and doors take their last upgrade, riveted steel. The lathe opens with it.', ['sheet_metal', '0', '3']],
  sentry: ['Build a turret that shoots nails and a flail that swings by itself. They hold the door while you sleep.', ['nail_gun', '0', '2']],
  green_thumb: ['Everything you plant grows faster. Build beds for fungus, and find more when you forage.', ['seeds_vent_tuber', '100%', '125%']],
  hydroponics: ['Build lit racks that grow crops indoors, with hardly any water, at more than twice the speed of soil.', ['watering_can', '100%', '165%']],
  bountiful: ['Every harvest brings in half as much again, and more seed with it.', ['canned_corn', '100%', '156%']],
  soil: ['Compost pays off: one more from every harvest, and fungus grows half again as fast.', ['fertilizer', '+0', '+1']],
  physic: ['Blight and mites take hold half as often. The herbs you grow calm you.', ['seeds_mint', '100%', '50%'], ['lucid_tea', '100%', '90%']],
  livestock: ['Build a pen and keep animals. They give more and a full trough lasts them twice as long.', ['pigeon_egg', '100%', '132%']],
  breeding: ['Pairs breed and eggs hatch sooner. You get milk, wool and cheese from what you keep.', ['pigeon_egg', '100%', '70%'], ['milk', '100%', '140%']],
  apiary: ['A glass hive at the lab. Bees fill it between runs with honey, wax and royal jelly to take along.', ['honeycomb', '0', '3']],
  hearth: ['Cook stew and skewers over a fire. Raw food makes you sick less often.', ['pot', '0', '2'], ['meat_raw', '100%', '70%']],
  butcher: ['You carve bodies much faster and learn to use the parts others leave.', ['meat_raw', '100%', '61%']],
  larder: ['Food keeps far longer, on the shelf and in your pack. Learn to wax and pickle.', ['canned_peaches', '100%', '68%']],
  hearty: ['A meal holds you for longer: hunger and thirst rise more slowly.', ['canned_soup', '100%', '86%'], ['water_bottle', '100%', '87%']],
  calm_loop: ['A chip for the back of the neck. You panic less, shake off bad memories, and stress builds a third slower.', ['circuit_board', '100%', '70%']],
  iron_nerves: ['The same chip, rewritten. The unit that wears it never has a panic attack again.', ['circuit_board', '100%', '0%']],
  lucid: ['A way of breathing. You hold on to what is real for longer, and stress and boredom build slower.', ['lucid_tea', '100%', '90%']],
  recall: ['A chip that remembers for you. Every skill grows a third faster.', ['circuit_board', '100%', '130%']],
  senses: ['Three chips: one sees in the dark, one hears through walls, one walks quietly for you.', ['circuit_board', '0', '3']],
  clot_driver: ['A chip that drives the blood. Wounds heal faster and corruption spreads slower.', ['circuit_board', '0', '1']],
  belly_back: ['Two chips. One lets you eat nearly anything, the other lets you carry more.', ['circuit_board', '0', '1'], ['circuit_board', '+0 kg', '+2 kg']],
  socket_two: ['A second socket in the neck. Wear two chips at once.', ['circuit_board', '1', '2']],
  socket_three: ['A third socket. Wear three chips at once.', ['circuit_board', '2', '3']],
  field_notes: ['You learn more from everything you do, and what you find teaches you recipes more often.', ['pencil', '100%', '117%']],
  grant_writer: ['Somebody upstairs reads your reports now. All research pays a fifth more.', ['pen', '100%', '121%']],
  scrap_leg: ['A steel leg that never limps and kicks like a car door, or a vice for a hand that never lets go. Both clank.', ['scrap_metal', '100%', '115%']],
  tool_hand: ['A hand that is every tool at once, or a trap for a jaw that eats anything. The hand punches weakly.', ['multitool', '100%', '80%']],
  optics: ['Swap a lens in: one lights the dark ahead of you, one knows what is worth hauling. Things notice the glow.', ['flashlight', '0', '2']],
  servo_arm: ['A driven arm: your hands work faster and hold steadier. It runs on a battery.', ['battery', '100%', '85%']],
  piston_arm: ['One punch takes a door off. Your hits land much harder, but fine work takes longer.', ['sledgehammer', '100%', '160%']],
  coil_leg: ['Sprung legs. You move faster and tire slower at a run, while the cell lasts.', ['spring', '100%', '112%']],
  gantry_spine: ['A steel back. Heavy loads barely slow you, but you tire sooner.', ['steel_frame', '+0 kg', '+8 kg']],
  plate_dermis: ['Plates under the skin. Wounds land a third softer. You lose heat faster and walk a little slower.', ['sheet_metal', '100%', '65%']],
  cortex_valve: ['Fit a valve to the head of a small inhabitant and it is yours. Taming goes faster, too.', ['circuit_board', '0', '1']],
  twin_valve: ['Bigger bodies take the valve now, and a saddle goes on the ones that can bear you.', ['rope', '0', '2']],
  labour: ['Set tamed inhabitants to work at your camp, and command six at once.', ['whistle', '1', '6']],
  titan_lobe: ['Anything with a skull can be yours. Overclock it and it works far past what it was built for.', ['specimen_jar', '0', '2']],
  lab_bench: ['A proper bench, better lamps, a clean floor. The lab gets brighter and research pays a little more.', ['beaker', '100%', '104%']],
  crt_bank: ['The monitor room opens: watch every security camera from one chair. The scanner reads a little further.', ['multimeter', '100%', '109%']],
  stores: ['The stores room opens. Pick tools before a run and take them in with you.', ['toolbox_item', '+0 kg', '+1 kg']],
  containment: ['Keep a living inhabitant behind glass at the lab. Visitors talk, and the press pays more.', ['gold_chain', '100%', '105%']],
  museum: ['Put your finds in cases. Donors come to look, and every valuable pays more.', ['gold_chain', '100%', '112%']],
  gate_room: ['The gate room opens: tune the exit door to a level you have already walked, and start there.', ['key_generic', '0', '1']],
  clone_vat: ['Grow a spare body. Your next death is not the end: you climb out of the vat with your work intact.', ['syringe', '0', '1']],
  locker_room: ['Nine new things to dress your unit in: suits, caps, shades, a scarf, a traffic cone.', ['scarf', '0', '9']],
  break_room: ['Furnish the lab: coffee, a radio, an aquarium. The people who work there do better work.', ['coffee_brewed', '100%', '108%']],
  curios: ['Shelves for the odd things: heads in cases, statuettes, whatever is in that jar.', ['almond_water', '0', '18']],
  lure_optics: ['A visor and a suit that glow in deep water, and in the dark.', ['glowstick', '0', '2']],
};
export const factOf = (c: Cell): string => F[c.id]?.[0] ?? c.line;
export const numsOf = (c: Cell): Num[] => (F[c.id]?.slice(1) as Num[]) ?? [];
export interface Made { key: string; obj?: string; item?: string; cost: [string, number][] }
/** what is made by hand or at a bench with it: the recipe's own output */
const HAND: Record<string, string> = { edge_work: 'scrap_knife', bench_craft: 'spear_knife', pattern_cutting: 'backpack_makeshift', schematics: 'nail_gun', field_kit: 'splint' };
/** what it lets the player build or make, the biggest first: the building set's own pieces, or the recipe's output */
export function makesOf(c: Cell): Made[] {
  if (c.kind !== 'upgrade') return []; const k = new Set(c.keys.map((q) => q.replace(/~\d+$/, ''))), l = PIECES.filter((p) => p.obj && p.node && k.has(p.node)).sort((a, b) => b.cost.length - a.cost.length).map((p): Made => ({ key: p.key, obj: p.obj, cost: p.cost as [string, number][] }));
  if (!l.length && HAND[c.id]) { const r = allRecipes().find((q) => q.outputs[0]?.item === HAND[c.id]); if (r) l.push({ key: r.key, item: HAND[c.id], cost: r.inputs.filter((i) => !i.keep && !i.item.startsWith('#')).map((i) => [i.item, i.count ?? 1]) }); } return l;
}
/** the deed of a quest, as a job to be done */
export const deedIcon: Record<string, string> = { sell: 'gold_chain', photo: 'camera_polaroid', recover: 'backpack_hiking', cash: 'gold_chain', pick: 'lockpick', map: 'compass', dive: 'dive_mask', lock: 'multimeter', uncaught: 'sneakers', kill: 'machete', grip: 'gloves_work', stitch: 'sewing_kit', retrieve: 'necklace', nights: 'candle', lifeNights: 'lantern', craft: 'hammer', press: 'scrap_metal', spool: 'wire', print: 'gear', bed: 'pillow_item', camp: 'lantern', harvest: 'canned_corn', tame: 'meat_raw', cook: 'pot', home: 'key_generic', errand: 'mug', stay: 'key_generic', scan: 'multimeter', risky: 'camera_polaroid', album: 'camera_polaroid', sample: 'beaker', eggs: 'pigeon_egg', cams: 'camera_polaroid', rite: 'candle', obey: 'scarf' };
