// Items stream — SUPPLIES (round 30): fifty things the zones give up, each where it belongs. The Halcyon's minibar and
// room service, the station kiosk and its staff, the office vending machines, the pools' kiosk and store room, the
// parking levels' cars and shelves, the mall food court, the hardware aisle and the bench, the medicine cabinet, and
// what the grow room and the stove make of the farm (night coffee, a ramen bowl, a pepper omelette, hush tea). The
// valuables (tag 'valuable') go home on the freight line and fund the lattice. Their models are the hand-detailed ones
// in src/items/detailModels5.ts (world model, close-up and icon all come from there). Recipes: src/content/recipes/zr_supply.ts.
import { defItem, type ItemDef } from '../../items/item';
import { DETAIL5 } from '../../items/detailModels5';
import { lootTable } from '../../items/loot';

const D = (key: string) => (mb: Parameters<NonNullable<ItemDef['model']>>[0]) => DETAIL5[key]?.build?.(mb);
const I = (d: Omit<ItemDef, 'model'>) => defItem({ ...d, model: D(d.key) } as ItemDef);
/** a valuable: the debt contract and the freight line take it (valClassOf sorts it by key and tags) */
const V = (d: Omit<ItemDef, 'model' | 'cat'> & { cat?: ItemDef['cat'] }) => I({ cat: 'misc', noStack: true, grid: [1, 1], ...d, tags: ['valuable', 'shiny', ...(d.tags ?? [])] } as Omit<ItemDef, 'model'>);
const PILL = { hunger: 0, calories: 0, pills: true };

// ---------------------------------------------------------------- food
I({ key: 'ht_pillow_mint', name: 'Pillow Mints', cat: 'food', weight: 0.02, value: 4, tags: ['sweet', 'chocolate', 'snack'],
  desc: 'Two squares of mint chocolate in green foil with a gold H, left on a turned-down pillow. Somebody still does the turn-down.',
  food: { hunger: 2, calories: 60, unhappy: -5, stress: -2, ingredient: 'sweet' } });
I({ key: 'ht_petit_fours', name: 'Petit Fours', cat: 'food', weight: 0.18, value: 14, tags: ['sweet', 'cake', 'snack'],
  desc: 'Six iced cakes in pleated paper cases, in a card box from the Halcyon kitchen. Pink, white, chocolate. Nobody ordered them.',
  food: { hunger: 10, calories: 420, unhappy: -14, boredom: -4, fresh: 3, rot: 8, ingredient: 'sweet' } });
I({ key: 'ht_minibar_nuts', name: 'Minibar Cashews', cat: 'food', weight: 0.2, value: 12, tags: ['snack', 'nuts'],
  desc: 'A gold-lidded tin of salted cashews from a room minibar. The price card says what it says. Dense, salty, keeps forever.',
  food: { hunger: 12, thirst: -5, calories: 560, unhappy: -4, ingredient: 'grain', leaves: 'empty_can' } });
I({ key: 'su_pretzel', name: 'Station Pretzel', cat: 'food', weight: 0.15, value: 5, tags: ['bread', 'snack', 'salty'],
  desc: 'A soft pretzel with a lye-dark crust and rock salt, on wax paper, from a kiosk cart nobody was standing at.',
  food: { hunger: 14, thirst: -5, calories: 380, unhappy: -4, fresh: 2, rot: 6, ingredient: 'grain' } });
I({ key: 'su_meat_pie', name: 'Kiosk Meat Pie', cat: 'food', weight: 0.25, value: 9, tags: ['pie', 'meal'],
  desc: 'A crimped hand pie in a paper bag: gravy and something minced. Better than it looks; better not to ask.',
  food: { hunger: 24, calories: 520, unhappy: -5, poison: 0.02, fresh: 2, rot: 5, ingredient: 'meat' } });
I({ key: 'lb_snack_cake', name: 'Snack Cakes', cat: 'food', weight: 0.1, value: 4, tags: ['sweet', 'cake', 'snack'],
  desc: 'Two cream-filled chocolate cakes on a gold card under cellophane, a white squiggle on each. The vending machine kept them perfect.',
  food: { hunger: 8, calories: 300, unhappy: -7, boredom: -2, ingredient: 'sweet' } });
I({ key: 'pl_hot_dog', name: 'Pool Kiosk Hot Dog', cat: 'food', weight: 0.18, value: 6, tags: ['meal', 'meat'],
  desc: 'A frank in a split bun with a zigzag of mustard, in foil. It smells of chlorine and summer, both from a long way off.',
  food: { hunger: 16, calories: 290, unhappy: -6, fresh: 1, rot: 3, ingredient: 'meat' } });
I({ key: 'pk_sunflower_seeds', name: 'Sunflower Seeds', cat: 'food', weight: 0.12, value: 3, tags: ['snack', 'seed', 'feed', 'salty'],
  desc: 'A crimped foil sack of salted sunflower seed from a car\'s door pocket. Something to do with your hands while you wait. Hens like them too.',
  food: { hunger: 8, thirst: -6, calories: 580, boredom: -8, unhappy: -2, ingredient: 'grain' } });
I({ key: 'ml_fries', name: 'Food Court Fries', cat: 'food', weight: 0.15, value: 4, tags: ['snack', 'salty'],
  desc: 'A striped carton of fries, still crisp under the heat lamp that nobody turned off. Salt, oil, comfort.',
  food: { hunger: 12, thirst: -6, calories: 400, unhappy: -6, fresh: 1, rot: 3, ingredient: 'veg' } });
I({ key: 'coffee_cherries', name: 'Night Coffee Cherries', cat: 'food', weight: 0.05, value: 6, seed: 'night_coffee', tags: ['fruit', 'produce', 'caffeine', 'seed'],
  desc: 'A cut twig of coffee cherries off a shrub grown under a night-shift tube. The flesh is sweet. Roast the stones; or press one into a planter.',
  food: { hunger: 2, calories: 20, stress: 2, boredom: -2, fresh: 4, rot: 8, ingredient: 'fruit' } });
I({ key: 'dish_ramen', name: 'Ramen Bowl', cat: 'food', weight: 0.6, value: 22, tags: ['dish', 'meal'],
  desc: 'Noodles in a deep broth, half an egg, cress and a coin of pepper, chopsticks across the bowl. The best thing the stove makes.',
  food: { hunger: 40, thirst: 10, calories: 680, unhappy: -16, stress: -4, fresh: 1, rot: 2, ingredient: 'grain' } });
I({ key: 'dish_pepper_omelette', name: 'Pepper Omelette', cat: 'food', weight: 0.35, value: 18, tags: ['dish', 'meal'],
  desc: 'Eggs folded over exit-sign pepper and cress, on a blue-rimmed plate. Hot enough to wake you, soft enough to finish.',
  food: { hunger: 30, calories: 430, unhappy: -12, fresh: 1, rot: 2, ingredient: 'egg' } });

// ---------------------------------------------------------------- drink
I({ key: 'su_canned_coffee', name: 'Canned Coffee', cat: 'drink', weight: 0.25, value: 4, tags: ['caffeine', 'sweet'],
  desc: 'Sweet milky coffee in a tall can from the platform machine. Cold. It keeps the night shift standing.',
  food: { hunger: 1, thirst: 12, calories: 120, stress: 3, boredom: -4, unhappy: -2, ingredient: 'sweet', leaves: 'soda_can_empty' } });
I({ key: 'pl_sports_drink', name: 'Electrolyte Drink', cat: 'drink', weight: 0.6, value: 5, tags: ['sweet', 'sport'],
  desc: 'A blue sports drink in a ribbed bottle with a push-pull cap. Salt, sugar and a colour nothing natural is.',
  food: { hunger: 1, thirst: 30, calories: 120, ingredient: 'sweet' } });
I({ key: 'pl_lemonade', name: 'Swing-Top Lemonade', cat: 'drink', weight: 0.5, value: 6, tags: ['sweet', 'juice'],
  desc: 'Cloudy lemonade in a swing-top bottle with a porcelain stopper. Sharp and cold, from the pool kiosk\'s cooler.',
  food: { hunger: 2, thirst: 24, calories: 180, unhappy: -7, ingredient: 'fruit', leaves: 'empty_bottle' } });
I({ key: 'ht_champagne_split', name: 'Champagne Split', cat: 'drink', weight: 0.4, value: 28, tags: ['alcohol', 'luxury'],
  desc: 'A quarter-bottle from the minibar, gold foil and wire cage intact. For a celebration, or for getting through one.',
  food: { hunger: 1, thirst: 8, calories: 160, alcohol: 0.2, unhappy: -15, stress: -6, leaves: 'empty_bottle' } });
I({ key: 'hush_tea', name: 'Hush Mint Tea', cat: 'drink', weight: 0.4, value: 8, tags: ['hot_drink', 'herb'],
  desc: 'Hush mint steeped in a camp mug, a sprig still in it. Lilac, cold on the tongue though it is hot. The heart slows.',
  food: { hunger: 0, thirst: 18, calories: 10, stress: -14, unhappy: -5, fresh: 1, rot: 3, leaves: 'mug' } });
I({ key: 'ml_milkshake', name: 'Milkshake', cat: 'drink', weight: 0.45, value: 7, tags: ['sweet', 'dairy'],
  desc: 'A strawberry shake under a clear dome, whipped cream and a cherry, a striped straw. The food court is still serving.',
  food: { hunger: 8, thirst: 14, calories: 520, unhappy: -12, fresh: 1, rot: 2, ingredient: 'sweet' } });
I({ key: 'pk_cola_glass', name: 'Glass Bottle Cola', cat: 'drink', weight: 0.4, value: 5, tags: ['soda', 'caffeine', 'sweet'],
  desc: 'A contour bottle of cola, red crown cap, from a crate in a car boot. Warm, flat-ish, wonderful.',
  food: { hunger: 1, thirst: 16, calories: 140, unhappy: -6, boredom: -2, ingredient: 'sweet', leaves: 'empty_bottle' } });

// ---------------------------------------------------------------- medical
I({ key: 'burn_gel', name: 'Burn Gel', cat: 'medical', weight: 0.08, value: 12, uses: 5, tags: ['salve', 'burn', 'disinfectant'],
  medical: { type: 'disinfect', power: 0.9 },
  desc: 'A squeeze tube of cooling gel from the lifeguard\'s kit. Cold on a burn, clean on a graze.' });
I({ key: 'butterfly_strips', name: 'Butterfly Closures', cat: 'medical', weight: 0.02, value: 10, uses: 3, tags: ['suture'],
  medical: { type: 'suture', power: 0.7, sterile: true },
  desc: 'Three adhesive closures in a paper sachet. Pull a cut together without a needle; not for anything deep.' });
I({ key: 'hemostatic_gauze', name: 'Haemostatic Gauze', cat: 'medical', weight: 0.06, value: 26, tags: ['bandage', 'military'],
  medical: { type: 'bandage', power: 6, sterile: true },
  desc: 'Gauze treated with a clotting agent, vacuum-packed in olive foil. Pack a bad wound with it and press: it stops.' });
I({ key: 'elastic_wrap', name: 'Elastic Wrap', cat: 'medical', weight: 0.12, value: 8, tags: ['splint', 'wrap'],
  medical: { type: 'splint', power: 0.6 },
  desc: 'A roll of tan elastic bandage and two metal clips. Wrap a sprain or a cracked bone firm: it heals faster held still.' });
I({ key: 'smelling_salts', name: 'Smelling Salts', cat: 'medical', weight: 0.05, value: 14, uses: 3, tags: ['salts', 'stimulant'],
  medical: { type: 'adrenaline', power: 0.5 },
  desc: 'Ammonium salts in a cut-crystal flask with a brass cap, from a hotel room\'s vanity case. One breath and you are very awake.' });
I({ key: 'cough_syrup', name: 'Cough Syrup', cat: 'medical', weight: 0.25, value: 9, uses: 6, tags: ['syrup'],
  medical: { type: 'cold', power: 1 }, food: { ...PILL },
  desc: 'An amber bottle of grape-flavoured syrup with a dosing cup. Quiets a cough, which down here is worth a great deal.' });
I({ key: 'iron_tonic', name: 'Iron Tonic', cat: 'medical', weight: 0.2, value: 11, uses: 8, tags: ['tonic'],
  medical: { type: 'vitamins', power: 1 }, food: { ...PILL },
  desc: 'A ruby pharmacy bottle under red sealing wax: iron, quinine and something bitter. A spoonful and the tiredness lifts.' });
I({ key: 'cold_pack', name: 'Instant Cold Pack', cat: 'medical', weight: 0.15, value: 6, tags: ['cold_pack'],
  medical: { type: 'painkiller', power: 0.6 },
  desc: 'Squeeze it until the inner pouch pops; it goes ice-cold in a breath. Numbs a sprain or a bruise for an hour.' });
I({ key: 'hush_lozenges', name: 'Hush Lozenges', cat: 'medical', weight: 0.04, value: 10, uses: 6, tags: ['lozenge', 'sedative'],
  medical: { type: 'sedative', power: 0.5 }, food: { ...PILL },
  desc: 'Lilac lozenges of hush mint and sugar in a hinged tin. Not enough to sleep on; enough to stop your hands shaking.' });

// ---------------------------------------------------------------- tools
I({ key: 'hand_drill', name: 'Hand Drill', cat: 'tool', weight: 0.9, value: 18, durability: 300, tags: ['drill', 'hand_drill'],
  desc: 'An eggbeater drill: crank the wheel and the chuck spins. Bores clean holes without a battery or a sound worth hearing.' });
I({ key: 'tin_snips', name: 'Tin Snips', cat: 'tool', weight: 0.4, value: 12, durability: 260, tags: ['snips', 'sharp', 'metal_cutter'],
  desc: 'Aviation snips with red grips and a return spring. They go through sheet metal, cans and wire mesh like card.' });
I({ key: 'pipe_wrench', name: 'Pipe Wrench', cat: 'tool', weight: 1.6, value: 16, durability: 500, tags: ['wrench', 'pipe_wrench'],
  weapon: { kind: 'blunt', dmg: [7, 12], range: 1.1, speed: 1.0, endurance: 0.06, crit: 0.12, knock: 0.5, durability: 350, noise: 7 },
  desc: 'A red Stillson wrench with a hooked jaw on a threaded shank. It grips round things and does not let go. Heavy enough to argue with.' });
I({ key: 'glass_cutter', name: 'Glass Cutter', cat: 'tool', weight: 0.06, value: 10, durability: 120, tags: ['glass_cutter'],
  desc: 'A chrome cutter with a hardened wheel. Score a pane once, tap it, and it snaps along the line.' });
I({ key: 'hacksaw', name: 'Hacksaw', cat: 'tool', weight: 0.6, value: 12, durability: 200, tags: ['saw', 'hacksaw'],
  desc: 'A tubular frame with a pistol grip and a fine blade. Cuts pipe, bolts and plastic; wood too, slowly.' });
I({ key: 'spirit_level', name: 'Spirit Level', cat: 'tool', weight: 0.5, value: 9, durability: 400, tags: ['level', 'measure'],
  desc: 'A yellow box-section level with three vials. The bubbles here are never quite in the middle, which is information too.' });
I({ key: 'signal_lantern', name: 'Signal Lantern', cat: 'light', weight: 1.1, value: 22, battery: true, uses: 100, tags: ['lantern', 'light', 'signal'],
  light: { range: 6, intensity: 0.85, color: 0xffe6c0, drainPerHour: 0.03 },
  desc: 'A station signal lamp: a blackened tin body, a red lens and a green one on a turret, a wire bail. The light is warm and goes a long way.' });
I({ key: 'jumper_cables', name: 'Jumper Cables', cat: 'tool', weight: 1.4, value: 14, tags: ['cable', 'jumper', 'wire'], grid: [2, 2],
  desc: 'A red lead and a black one with copper-jawed clamps. Wake a dead battery from a live one, or strip them for good thick wire.' });

// ---------------------------------------------------------------- materials
I({ key: 'spark_plug', name: 'Spark Plugs', cat: 'material', weight: 0.08, value: 5, tags: ['spark', 'car_part', 'ceramic', 'metal'],
  desc: 'A new plug and its box: a ribbed white insulator, a steel hex and thread, a gap that throws a spark. Igniters are made of these.' });
I({ key: 'copper_pipe', name: 'Copper Pipe', cat: 'material', weight: 0.5, value: 9, tags: ['copper', 'pipe', 'metal'],
  desc: 'A cut length of copper pipe with an elbow soldered on. Plumbing, a still, a heat exchanger; or the scrap man.' });
I({ key: 'solder_spool', name: 'Solder', cat: 'material', weight: 0.12, value: 7, uses: 10, tags: ['solder_wire', 'tin', 'metal'],
  desc: 'A red reel of tin-lead solder with a rosin core. Joins wire and copper with a hot iron.' });
I({ key: 'rubber_hose', name: 'Rubber Hose', cat: 'material', weight: 0.7, value: 6, tags: ['hose', 'rubber', 'tube'],
  desc: 'A coil of green rubber hose with a brass barb clamped on one end. Siphons, water lines, a grip, a sling.' });
I({ key: 'epoxy_tin', name: 'Two-Part Epoxy', cat: 'material', weight: 0.06, value: 8, uses: 4, tags: ['glue', 'epoxy', 'adhesive'],
  desc: 'Twin syringes of resin and hardener on one plunger. Mix a bead and it sets hard enough to hold a hinge or seal a pipe.' });
I({ key: 'brass_fittings', name: 'Brass Fittings', cat: 'material', weight: 0.3, value: 10, tags: ['brass', 'fitting', 'metal', 'valve'],
  desc: 'An elbow, a tee, a union and a small ball valve with a red lever, still on the shop card. Plumbing, or something that needs to hold pressure.' });
I({ key: 'ht_stair_rod', name: 'Brass Stair Rod', cat: 'material', weight: 0.45, value: 12, tags: ['brass', 'rod', 'pipe', 'metal'],
  desc: 'A brass carpet rod with acorn finials, prised off the Halcyon\'s main stair with its two eyes. Polished by a century of feet.' });
I({ key: 'pool_tiles', name: 'Pool Tiles', cat: 'material', weight: 1.2, value: 6, tags: ['tile', 'ceramic'], grid: [2, 1],
  desc: 'A taped stack of glazed turquoise tiles from the pool store, one loose and chipped. Grout them into a floor, a wall, a hearth.' });

// ---------------------------------------------------------------- valuables (freight home, fund the lattice)
V({ key: 'ht_fountain_pen', name: 'Fountain Pen', value: 220, weight: 0.03, tags: ['gold', 'pen', 'antique'],
  desc: 'A black lacquer pen with gold bands and a fourteen-carat nib, from a Halcyon writing desk. It writes the hotel\'s name by itself if you let it.' });
V({ key: 'ht_cufflinks', name: 'Onyx Cufflinks', value: 260, weight: 0.04, tags: ['gold', 'jewelry'],
  desc: 'Oval gold links with onyx faces in a hinged leather box lined with red velvet. Left on a dresser for a dinner nobody came down to.' });
V({ key: 'su_conductor_watch', name: 'Conductor\'s Watch', value: 380, weight: 0.12, tags: ['watch', 'silver', 'antique'],
  desc: 'A railroad pocket watch on its chain: bold numerals, a red minute track, set to Westgate time, which is not quite the time anywhere else.' });
V({ key: 'lb_letter_opener', name: 'Silver Letter Opener', value: 190, weight: 0.08, tags: ['silver', 'antique'],
  desc: 'A sterling dagger for envelopes, the grip chased in rings, from the lobby\'s reception desk. Sharp enough to matter.' });
V({ key: 'vacuum_tube', name: 'Radio Valve', cat: 'electronics', value: 140, weight: 0.05, tags: ['electr', 'tube', 'radio'],
  desc: 'An octal radio valve in its glass bottle, the getter still silver. The heater glows when you hold it, which it should not.' });
V({ key: 'opera_glasses', name: 'Opera Glasses', value: 300, weight: 0.18, tags: ['antique', 'pearl', 'optics'],
  desc: 'Mother-of-pearl opera glasses with gilt rims and a folding handle. Through them the far end of a corridor is a stage.' });

// ---------------------------------------------------------------- where they turn up (seeded once the tables exist)
function seed(table: string, entries: [string, number][]) {
  const t = lootTable(table); if (!t) return;
  for (const e of entries) if (!t.entries.some((x) => x[0] === e[0])) t.entries.push(e);
}
export function seedSupplyLoot() {
  // the Halcyon
  seed('ht_room', [['ht_pillow_mint', 2], ['ht_minibar_nuts', 1], ['ht_champagne_split', 0.5], ['ht_cufflinks', 0.15], ['ht_fountain_pen', 0.2], ['opera_glasses', 0.1], ['smelling_salts', 0.2]]);
  seed('ht_tray', [['ht_petit_fours', 1.5], ['ht_pillow_mint', 1], ['ht_champagne_split', 0.6], ['dish_pepper_omelette', 0.4], ['hush_tea', 0.3]]);
  seed('ht_cart', [['ht_petit_fours', 0.6], ['ht_pillow_mint', 1], ['ht_minibar_nuts', 0.6]]);
  seed('ht_staff', [['ht_stair_rod', 0.4], ['glass_cutter', 0.2], ['spirit_level', 0.2], ['ht_pillow_mint', 0.6]]);
  seed('ht_luggage', [['ht_cufflinks', 0.3], ['opera_glasses', 0.3], ['ht_fountain_pen', 0.3], ['smelling_salts', 0.3]]);
  seed('ht_floor', [['ht_pillow_mint', 0.5], ['ht_stair_rod', 0.3]]);
  seed('ht_ice', [['ht_champagne_split', 0.4], ['cold_pack', 0.5]]);
  seed('ht_laundry', [['elastic_wrap', 0.3]]);
  seed('ht_linen', [['ht_pillow_mint', 0.6]]);
  // the station
  seed('su_floor', [['su_pretzel', 0.6], ['su_canned_coffee', 0.8], ['su_meat_pie', 0.4]]);
  seed('su_staff', [['su_conductor_watch', 0.25], ['signal_lantern', 0.4], ['su_canned_coffee', 1], ['su_meat_pie', 0.6], ['jumper_cables', 0.2]]);
  seed('su_track_junk', [['spark_plug', 0.5], ['copper_pipe', 0.4], ['brass_fittings', 0.4], ['signal_lantern', 0.2], ['vacuum_tube', 0.15]]);
  seed('su_train', [['su_pretzel', 0.5], ['su_conductor_watch', 0.1], ['su_canned_coffee', 0.4]]);
  // the lobby and the offices
  seed('floor_lobby', [['lb_snack_cake', 0.6], ['lb_letter_opener', 0.1]]);
  seed('office_desk', [['lb_letter_opener', 0.3], ['ht_fountain_pen', 0.15], ['lb_snack_cake', 0.6]]);
  seed('office_drawer', [['lb_letter_opener', 0.2], ['butterfly_strips', 0.3], ['hush_lozenges', 0.2]]);
  seed('vending_snack', [['lb_snack_cake', 3], ['pk_sunflower_seeds', 2], ['ht_minibar_nuts', 0.8], ['su_pretzel', 0.5]]);
  seed('vending_soda', [['su_canned_coffee', 2], ['pl_sports_drink', 2], ['pk_cola_glass', 1.5]]);
  seed('break_room', [['su_canned_coffee', 1], ['lb_snack_cake', 1], ['hush_lozenges', 0.3], ['cough_syrup', 0.3], ['hush_tea', 0.4], ['dish_ramen', 0.25]]);
  seed('server_room', [['vacuum_tube', 0.3], ['solder_spool', 0.6]]);
  // the pools
  seed('pool_storage', [['pool_tiles', 1.5], ['rubber_hose', 1], ['brass_fittings', 0.6], ['epoxy_tin', 0.6], ['pipe_wrench', 0.4], ['pl_sports_drink', 0.5]]);
  seed('pl_floor', [['pl_hot_dog', 0.3], ['pl_lemonade', 0.4], ['pool_tiles', 0.4]]);
  seed('pl_locker', [['pl_sports_drink', 1], ['pl_lemonade', 0.5], ['cold_pack', 0.5], ['burn_gel', 0.5]]);
  seed('lifeguard', [['cold_pack', 1], ['burn_gel', 1], ['butterfly_strips', 0.6], ['smelling_salts', 0.6], ['elastic_wrap', 0.6], ['pl_sports_drink', 0.6]]);
  // the parking levels
  seed('car_trunk', [['jumper_cables', 1.5], ['spark_plug', 1], ['rubber_hose', 0.5], ['pk_cola_glass', 0.4]]);
  seed('car_glovebox', [['pk_sunflower_seeds', 1.2], ['pk_cola_glass', 0.5], ['hemostatic_gauze', 0.1], ['cough_syrup', 0.3]]);
  seed('garage_shelf', [['spark_plug', 1], ['jumper_cables', 0.6], ['hand_drill', 0.4], ['hacksaw', 0.4], ['tin_snips', 0.4], ['pipe_wrench', 0.4], ['epoxy_tin', 0.5], ['rubber_hose', 0.5], ['spirit_level', 0.4]]);
  // the mall
  seed('mall_trash', [['ml_fries', 0.6], ['ml_milkshake', 0.4]]);
  seed('cafeteria', [['ml_fries', 0.5], ['ml_milkshake', 0.3], ['su_pretzel', 0.4], ['dish_ramen', 0.3], ['dish_pepper_omelette', 0.2], ['hush_tea', 0.2]]);
  seed('store_snacks', [['pk_sunflower_seeds', 1.5], ['lb_snack_cake', 1.5], ['ht_minibar_nuts', 1], ['ht_pillow_mint', 0.6]]);
  seed('store_drinks', [['pl_sports_drink', 2], ['pk_cola_glass', 1.5], ['su_canned_coffee', 1.5], ['pl_lemonade', 1]]);
  seed('store_hardware', [['hand_drill', 0.8], ['tin_snips', 0.8], ['pipe_wrench', 0.8], ['glass_cutter', 0.5], ['hacksaw', 0.8], ['spirit_level', 0.6], ['copper_pipe', 1], ['solder_spool', 0.8], ['rubber_hose', 0.8], ['epoxy_tin', 1], ['brass_fittings', 1], ['jumper_cables', 0.5]]);
  seed('store_pharmacy', [['burn_gel', 1], ['butterfly_strips', 1], ['elastic_wrap', 1], ['cough_syrup', 1.2], ['iron_tonic', 0.8], ['cold_pack', 0.8], ['hush_lozenges', 0.6], ['smelling_salts', 0.3]]);
  seed('store_electronics', [['vacuum_tube', 0.6], ['solder_spool', 0.6]]);
  seed('store_household', [['epoxy_tin', 0.6], ['cold_pack', 0.3]]);
  seed('store_food_dry', [['pk_sunflower_seeds', 1]]);
  seed('store_produce', [['coffee_cherries', 0.5]]);
  // the medicine cabinets
  seed('hospital_cabinet', [['hemostatic_gauze', 0.6], ['burn_gel', 0.8], ['butterfly_strips', 0.8], ['elastic_wrap', 0.8], ['smelling_salts', 0.3]]);
  seed('hospital_pharmacy', [['cough_syrup', 1], ['iron_tonic', 0.8], ['hush_lozenges', 0.6]]);
  seed('medicine_cabinet', [['cough_syrup', 0.8], ['burn_gel', 0.6], ['butterfly_strips', 0.6], ['iron_tonic', 0.4], ['hush_lozenges', 0.4]]);
  seed('nurse_office', [['cold_pack', 0.8], ['smelling_salts', 0.5], ['elastic_wrap', 0.6]]);
  seed('bathroom_cabinet', [['cough_syrup', 0.4], ['butterfly_strips', 0.3]]);
  // the workshops
  for (const t of ['camp_supplies', 'survivor_stash', 'maintenance', 'garage_shelf']) seed(t, [['field_radio_dead', 0.4]]);
  seed('toolbox', [['tin_snips', 0.5], ['glass_cutter', 0.4], ['hacksaw', 0.4], ['solder_spool', 0.4]]);
  seed('tool_shelf', [['hand_drill', 0.6], ['pipe_wrench', 0.6], ['spirit_level', 0.5], ['copper_pipe', 0.5], ['brass_fittings', 0.6], ['rubber_hose', 0.5]]);
  seed('maintenance', [['copper_pipe', 0.6], ['brass_fittings', 0.6], ['pipe_wrench', 0.4], ['rubber_hose', 0.4], ['epoxy_tin', 0.4]]);
  seed('janitor', [['rubber_hose', 0.5], ['cold_pack', 0.2]]);
  // the Institute's own rooms and the camps
  seed('lab_cabinet', [['vacuum_tube', 0.3], ['smelling_salts', 0.3], ['iron_tonic', 0.3]]);
  seed('lab_bench', [['solder_spool', 0.5], ['vacuum_tube', 0.3]]);
  seed('fac_maint', [['brass_fittings', 0.6], ['copper_pipe', 0.6], ['vacuum_tube', 0.3]]);
  seed('fac_checkpoint', [['hemostatic_gauze', 0.6]]);
  seed('fac_outpost', [['hemostatic_gauze', 0.4], ['signal_lantern', 0.3]]);
  seed('survivor_stash', [['hemostatic_gauze', 0.3], ['pk_sunflower_seeds', 0.6], ['coffee_cherries', 0.3]]);
  seed('camp_supplies', [['signal_lantern', 0.3], ['coffee_cherries', 0.4], ['hush_lozenges', 0.3]]);
}
queueMicrotask(seedSupplyLoot);
