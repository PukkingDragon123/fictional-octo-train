// Recipes — SUPPLIES (round 30). What the fifty new supplies (src/content/items/zr_supply.ts) make, and how to make
// them: the stove's hush tea, roast night coffee, ramen, a pepper omelette, fries, an electrolyte mix and a shake; the
// medicine cabinet's gels, closures, haemostatic gauze, wraps, salts, syrups and lozenges; bench tools (an eggbeater
// drill, snips, a Stillson, a hacksaw, a glass cutter) and a stair-rod spear; a signal lantern, jumper cables, a spark
// lighter and a re-valved radio. Plain ones are known from the start; the rest (learned: true) are DISCOVERED by
// scanning the thing in `discover`, by taking one apart, or now and then by finding one (src/craft/stores.ts).
import { defRecipe, type Recipe } from '../../items/recipes';

const R = (r: Recipe) => defRecipe(r);
const WATER = (l: number) => ({ item: '#fluidcontainer', keep: true, fluid: ['water', l] as [string, number] });
const BOIL = (l: number) => ({ item: '#boiler', keep: true, fluid: ['water', l] as [string, number] });

// ---------------------------------------------------------------- the stove
R({ key: 'zr_hush_tea', name: 'Brew Hush Tea', category: 'cooking', time: 8, needs: ['fire'], anim: 'cook', xp: ['cooking', 1], learned: true,
  discover: ['hush_mint', 'seeds_mint', 'hush_tea'],
  inputs: [{ item: 'mug' }, { item: 'hush_mint' }, BOIL(0.3)], outputs: [{ item: 'hush_tea' }],
  desc: 'A bunch of hush mint torn into a mug of boiling water. Lilac in a minute; the heart slows by the second cup.' });
R({ key: 'zr_roast_coffee', name: 'Roast Night Coffee', category: 'cooking', time: 14, needs: ['fire'], anim: 'cook', xp: ['cooking', 2], learned: true,
  discover: ['coffee_cherries'],
  inputs: [{ item: 'coffee_cherries', count: 3 }], outputs: [{ item: 'coffee_beans' }],
  desc: 'Pulp three twigs of cherries, dry the stones on a hot pan and roast them dark, then grind. A tin of coffee from the grow room.' });
R({ key: 'zr_ramen', name: 'Cook a Ramen Bowl', category: 'cooking', time: 16, needs: ['fire'], anim: 'cook', xp: ['cooking', 3], learned: true,
  discover: ['instant_noodles', 'dish_ramen', 'strip_cress'],
  inputs: [{ item: 'instant_noodles' }, { item: '#egg' }, { item: 'strip_cress' }, { item: 'bowl' }, BOIL(0.4)], outputs: [{ item: 'dish_ramen' }],
  desc: 'Noodles simmered in a broth, an egg soft-boiled in the same water and halved, cress and a coin of pepper on top.' });
R({ key: 'zr_omelette', name: 'Fold a Pepper Omelette', category: 'cooking', time: 10, needs: ['fire'], anim: 'cook', xp: ['cooking', 2], learned: true,
  discover: ['exit_pepper', 'pallid_egg', 'dish_pepper_omelette'],
  inputs: [{ item: '#egg' }, { item: 'exit_pepper' }, { item: 'cooking_oil', uses: 0.05 }], outputs: [{ item: 'dish_pepper_omelette' }],
  desc: 'Beat the egg, fry the pepper soft, pour the egg over and fold it before it sets. Cress if you have it.' });
R({ key: 'zr_fries', name: 'Fry Potatoes', category: 'cooking', time: 12, needs: ['fire'], anim: 'cook', xp: ['cooking', 1],
  inputs: [{ item: 'potato', count: 2 }, { item: 'cooking_oil', uses: 0.15 }, { item: 'salt', uses: 0.02 }, { item: '#knife', keep: true }], outputs: [{ item: 'ml_fries', count: 2 }],
  desc: 'Cut them thin, fry them twice, salt them while they spit.' });
R({ key: 'zr_sports_drink', name: 'Mix an Electrolyte Drink', category: 'cooking', time: 4, anim: 'mix', learned: true,
  discover: ['pl_sports_drink'],
  inputs: [{ item: 'water_bottle' }, { item: 'salt', uses: 0.03 }, { item: 'sugar', uses: 0.08 }, WATER(0.5)], outputs: [{ item: 'pl_sports_drink' }],
  desc: 'A pinch of salt and two spoons of sugar shaken into a bottle of water. Not blue, but it does the job.' });
R({ key: 'zr_milkshake', name: 'Whisk a Milkshake', category: 'cooking', time: 6, anim: 'mix', learned: true,
  discover: ['ml_milkshake'],
  inputs: [{ item: 'milk' }, { item: 'sugar', uses: 0.1 }, { item: 'bowl', keep: true }], outputs: [{ item: 'ml_milkshake' }],
  desc: 'Cold milk and sugar beaten until it froths. Moon milk makes it lilac and strange.' });

// ---------------------------------------------------------------- the medicine cabinet
R({ key: 'zr_burn_gel', name: 'Cook Burn Gel', category: 'medical', time: 14, needs: ['fire'], anim: 'mix', xp: ['firstaid', 2], learned: true,
  discover: ['burn_gel', 'bluecap'],
  inputs: [{ item: 'bluecap' }, { item: 'hush_mint' }, { item: 'glue', uses: 0.1 }, WATER(0.1)], outputs: [{ item: 'burn_gel' }],
  desc: 'Bluecap and mint simmered down to a jelly, thickened, squeezed into a tube. It numbs and it cools.' });
R({ key: 'zr_butterfly', name: 'Cut Butterfly Closures', category: 'medical', time: 6, anim: 'craft', xp: ['firstaid', 1], learned: true,
  discover: ['butterfly_strips', 'duct_tape'],
  inputs: [{ item: 'duct_tape', uses: 0.1 }, { item: 'alcohol_wipes', uses: 0.1 }, { item: '#sharp', keep: true }], outputs: [{ item: 'butterfly_strips' }],
  desc: 'Narrow strips of tape, nicked to a bridge in the middle and wiped clean. They hold a shallow cut shut.' });
R({ key: 'zr_hemostatic', name: 'Treat Haemostatic Gauze', category: 'medical', time: 18, anim: 'mix', skill: ['firstaid', 2], xp: ['firstaid', 4], learned: true,
  discover: ['hemostatic_gauze'],
  inputs: [{ item: 'gauze' }, { item: 'bluecap' }, { item: 'salt', uses: 0.05 }, { item: 'plastic_bag' }], outputs: [{ item: 'hemostatic_gauze' }],
  desc: 'Soak a gauze pad in a bluecap brine and dry it sealed. The cap\'s gills hold a clotting agent; the Institute knew.' });
R({ key: 'zr_elastic_wrap', name: 'Knit an Elastic Wrap', category: 'tailoring', time: 20, anim: 'stitch', xp: ['tailoring', 2],
  inputs: [{ item: 'cloth', count: 2 }, { item: 'thread', uses: 0.15 }, { item: '#needle', keep: true }], outputs: [{ item: 'elastic_wrap' }],
  desc: 'A long strip knitted on the bias so it gives and holds. Two bent wire clips to fasten it.' });
R({ key: 'zr_cold_pack', name: 'Fill a Cold Pack', category: 'medical', time: 6, anim: 'mix', learned: true,
  discover: ['cold_pack', 'ht_ice'],
  inputs: [{ item: 'plastic_bag' }, { item: 'salt', uses: 0.1 }, { item: 'machine_oil', uses: 0.05 }, WATER(0.2)], outputs: [{ item: 'cold_pack' }],
  desc: 'A sealed bag of water inside a bag of salt and something worse. Crush it and it pulls the heat out of your hand.' });
R({ key: 'zr_salts', name: 'Grind Smelling Salts', category: 'medical', time: 10, anim: 'mix', xp: ['firstaid', 2], learned: true,
  discover: ['smelling_salts'],
  inputs: [{ item: 'salt', uses: 0.1 }, { item: 'disinfectant', uses: 0.2 }, { item: 'empty_jar' }], outputs: [{ item: 'smelling_salts' }],
  desc: 'Salt sweated in a sealed jar with a splash of disinfectant until the fumes bite. One breath does the rest.' });
R({ key: 'zr_cough_syrup', name: 'Steep Cough Syrup', category: 'medical', time: 16, needs: ['fire'], anim: 'cook', xp: ['firstaid', 2], learned: true,
  discover: ['cough_syrup', 'hush_mint'],
  inputs: [{ item: 'hush_mint' }, { item: 'sugar', uses: 0.2 }, { item: 'empty_bottle' }, WATER(0.2)], outputs: [{ item: 'cough_syrup' }],
  desc: 'Hush mint boiled down with sugar into a syrup. It quiets a cough; the mint quiets the rest.' });
R({ key: 'zr_iron_tonic', name: 'Brew Iron Tonic', category: 'medical', time: 18, needs: ['fire'], anim: 'cook', xp: ['firstaid', 2], learned: true,
  discover: ['iron_tonic'],
  inputs: [{ item: '#organ' }, { item: 'sugar', uses: 0.1 }, { item: 'empty_bottle' }, WATER(0.3)], outputs: [{ item: 'iron_tonic' }],
  desc: 'Liver simmered to a dark broth, strained, sweetened and bottled. Bitter; it works.' });
R({ key: 'zr_lozenges', name: 'Boil Hush Lozenges', category: 'medical', time: 14, needs: ['fire'], anim: 'cook', xp: ['cooking', 1], learned: true,
  discover: ['hush_lozenges', 'seeds_mint'],
  inputs: [{ item: 'hush_mint', count: 2 }, { item: 'sugar', uses: 0.2 }, { item: 'empty_can' }], outputs: [{ item: 'hush_lozenges' }],
  desc: 'Sugar boiled to the hard crack with crushed mint, dropped on a tin lid in coins and left to set.' });

// ---------------------------------------------------------------- the bench
R({ key: 'zr_pipe_wrench', name: 'Forge a Pipe Wrench', category: 'carpentry', time: 30, needs: ['bench2'], anim: 'hammer', skill: ['mechanics', 2], xp: ['mechanics', 6], learned: true,
  discover: ['pipe_wrench', 'wrench'],
  inputs: [{ item: 'scrap_metal', count: 3 }, { item: 'screws', uses: 0.05 }, { item: 'machine_oil', uses: 0.05 }, { item: '#hammer', keep: true }], outputs: [{ item: 'pipe_wrench' }],
  desc: 'A handle beaten from bar, a hook jaw filed with teeth, a thread cut on the shank and a nut to run it.' });
R({ key: 'zr_hand_drill', name: 'Build an Eggbeater Drill', category: 'carpentry', time: 34, needs: ['workbench'], anim: 'craft', skill: ['mechanics', 2], xp: ['mechanics', 6], learned: true,
  discover: ['hand_drill'],
  inputs: [{ item: 'scrap_metal', count: 2 }, { item: 'plank' }, { item: 'screws', uses: 0.08 }, { item: '#screwdriver', keep: true }], outputs: [{ item: 'hand_drill' }],
  desc: 'A crank wheel geared to a pinion, a chuck, a wooden handle. Silent holes.' });
R({ key: 'zr_tin_snips', name: 'Grind Tin Snips', category: 'carpentry', time: 18, needs: ['workbench'], anim: 'hammer', xp: ['mechanics', 3], learned: true,
  discover: ['tin_snips', 'shears'],
  inputs: [{ item: 'scrap_metal', count: 2 }, { item: 'screws', uses: 0.03 }, { item: 'duct_tape', uses: 0.05 }, { item: '#hammer', keep: true }], outputs: [{ item: 'tin_snips' }],
  desc: 'Two short jaws ground from scrap, a pivot screw, tape for grips and a bent wire spring.' });
R({ key: 'zr_hacksaw', name: 'Frame a Hacksaw', category: 'carpentry', time: 20, needs: ['workbench'], anim: 'saw', xp: ['mechanics', 3], learned: true,
  discover: ['hacksaw'],
  inputs: [{ item: 'pipe' }, { item: 'scrap_metal' }, { item: 'screws', uses: 0.03 }, { item: '#hammer', keep: true }], outputs: [{ item: 'hacksaw' }],
  desc: 'A pipe bent into a bow, a strip of scrap with teeth filed in, a screw and a wing nut to tension it.' });
R({ key: 'zr_glass_cutter', name: 'Set a Glass Cutter', category: 'carpentry', time: 14, needs: ['workbench'], anim: 'craft', xp: ['mechanics', 2], learned: true,
  discover: ['glass_cutter', 'glass_pane'],
  inputs: [{ item: 'spark_plug' }, { item: 'scrap_metal' }, { item: '#pliers', keep: true }], outputs: [{ item: 'glass_cutter' }],
  desc: 'The hard tip of a spark plug\'s electrode set in a steel handle. It scores glass clean.' });
R({ key: 'zr_glass_shards', name: 'Score Bottle Glass', category: 'survival', time: 6, anim: 'craft',
  inputs: [{ item: 'empty_bottle' }, { item: 'glass_cutter', keep: true }], outputs: [{ item: 'glass_shard', count: 3 }],
  desc: 'Score a bottle round and tap it: three clean, wicked edges instead of a hundred dangerous ones.' });
R({ key: 'zr_stair_spear', name: 'Lash a Stair-Rod Spear', category: 'weapons', time: 14, anim: 'craft', xp: ['spear', 2], learned: true,
  discover: ['ht_stair_rod'],
  inputs: [{ item: 'ht_stair_rod' }, { item: '#knife' }, { item: 'duct_tape', uses: 0.1 }], outputs: [{ item: 'spear_knife' }],
  desc: 'A blade bound to the Halcyon\'s brass stair rod. The finial makes a good butt; the reach makes a good night.' });

// ---------------------------------------------------------------- wire and light
R({ key: 'zr_signal_lantern', name: 'Build a Signal Lantern', category: 'electrical', time: 30, needs: ['workbench'], anim: 'craft', skill: ['electrical', 2], xp: ['electrical', 6], learned: true,
  discover: ['signal_lantern', 'su_conductor_watch'],
  inputs: [{ item: 'empty_can', count: 2 }, { item: 'glass_shard' }, { item: 'wire' }, { item: 'battery' }, { item: '#screwdriver', keep: true }], outputs: [{ item: 'signal_lantern' }],
  desc: 'Two cans for a body and a dome, a bulb on a battery, glass for a lens and a wire bail. It throws a long warm light.' });
R({ key: 'zr_jumper_cables', name: 'Make Jumper Cables', category: 'electrical', time: 22, anim: 'craft', xp: ['electrical', 4], learned: true,
  discover: ['jumper_cables', 'car_battery'],
  inputs: [{ item: 'wire', count: 3 }, { item: 'scrap_metal', count: 2 }, { item: 'duct_tape', uses: 0.1 }, { item: '#pliers', keep: true }], outputs: [{ item: 'jumper_cables' }],
  desc: 'Three wires twisted into a lead, a spring clamp bent from scrap at each end, tape where your hands go.' });
R({ key: 'strip_jumper_cables', name: 'Strip Jumper Cables', category: 'electrical', time: 10, anim: 'craft', xp: ['electrical', 1],
  inputs: [{ item: 'jumper_cables' }, { item: '#knife', keep: true }], outputs: [{ item: 'wire', count: 3 }, { item: 'scrap_metal' }],
  desc: 'Slit the insulation and pull the copper; the clamps are scrap.' });
R({ key: 'zr_spark_lighter', name: 'Rig a Spark Lighter', category: 'electrical', time: 16, anim: 'craft', skill: ['electrical', 1], xp: ['electrical', 4], learned: true,
  discover: ['spark_plug'],
  inputs: [{ item: 'spark_plug' }, { item: 'battery' }, { item: 'wire' }, { item: 'duct_tape', uses: 0.05 }], outputs: [{ item: 'lighter' }],
  desc: 'A plug, a cell and a buzzer coil from wire: press the button and it snaps a spark across the gap. Lights anything dry.' });
R({ key: 'zr_revalve_radio', name: 'Re-Valve a Dead Radio', category: 'electrical', time: 40, needs: ['power'], anim: 'craft', skill: ['electrical', 3], xp: ['electrical', 12], learned: true,
  discover: ['vacuum_tube', 'field_radio_dead'],
  inputs: [{ item: 'field_radio_dead' }, { item: 'vacuum_tube' }, { item: 'solder_spool', uses: 0.2 }, { item: '#solder', keep: true }], outputs: [{ item: 'radio_portable' }],
  desc: 'Pull the blown valve, seat the new one, resolder two joints. The set warms up humming, then talks.' });
R({ key: 'zr_epoxy', name: 'Mix Epoxy', category: 'misc', time: 8, anim: 'mix',
  inputs: [{ item: 'glue', uses: 0.25 }, { item: 'plastic_scrap' }, { item: 'machine_oil', uses: 0.05 }], outputs: [{ item: 'epoxy_tin' }],
  desc: 'Glue cut with melted polymer and a drop of oil, loaded back into a twin syringe. It sets harder than either.' });
