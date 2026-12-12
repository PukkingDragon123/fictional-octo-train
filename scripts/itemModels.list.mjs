// The items whose model is a converted CC0 model (scripts/itemModels.mjs). Fields:
//   key      the item            ph     Poly Haven asset id (CC0)          res   texture set to start from (1k)
//   nodes    keep only nodes whose name (or a parent's) matches this regex (one piece of a collection)
//   drop     leave out nodes matching this regex
//   rot      [axis, degrees][] turns before orienting       orient  'lie' (default: long side on X, broadest side
//            down), 'up' (upright, the long horizontal on X) or 'keep'
//   post     [axis, degrees][] turns after orienting (['y', 180] swaps the ends so the grip sits at -X)
//   len      scale so the longest side is this many metres (default: the source's real size)
//   tris     triangle budget (default 6000)               tex  baked texture size (default 512)
//   surf     { materialNameRegex: surface } overrides     nonMetal  surface for the non-metal part of a split material
//   ao, cavity, bright, sat   bake strengths
export const ITEM_MODELS = [
  // ---------------------------------------------------------------- hand tools
  { key: 'hammer', ph: 'cross_pein_hammer', tris: 5000, nonMetal: 'wood' },
  { key: 'screwdriver', ph: 'flathead_screwdriver', tris: 3000, nonMetal: 'plastic', post: [['y', 180]] },
  { key: 'wrench', ph: 'combination_wrench', tris: 3000 },
  { key: 'pliers', ph: 'pliers', tris: 4000, nonMetal: 'rubber', post: [['y', 180]] },
  { key: 'crowbar', ph: 'crowbar_01', tris: 3000 },
  { key: 'tape_measure', ph: 'measuring_tape_01', tris: 4000, nonMetal: 'plastic', keepPart: (c) => c.min[2] > -0.05 },
  // ---------------------------------------------------------------- weapons
  { key: 'bat_baseball', ph: 'baseball_bat', tris: 3000, nonMetal: 'wood' },
  { key: 'machete', ph: 'machete', tris: 4000, nonMetal: 'plastic', post: [['y', 180]] },
  { key: 'axe', ph: 'wooden_axe', tris: 4000, nonMetal: 'wood' },
  { key: 'pistol', ph: 'service_pistol', nodes: '_(pistol|slide|hammer|trigger)_a$', tris: 8000, nonMetal: 'plastic' },
  // ---------------------------------------------------------------- light, fire, safety
  { key: 'flashlight', ph: 'small_plastic_torch', tris: 5000, nonMetal: 'plastic' },
  { key: 'lighter', ph: 'vintage_lighter', tris: 3000, orient: 'up', surf: { alpha: 'steel' } },
  { key: 'fire_extinguisher', ph: 'korean_fire_extinguisher_01', tris: 6000, orient: 'up', len: 0.46, nonMetal: 'paint', keepPart: (c) => !(c.size[0] > 0.25 && c.max[1] < 0.15) },
  // ---------------------------------------------------------------- food, valuables
  { key: 'canned_beans', ph: 'long_life_food', nodes: '_beans$', tris: 2500, orient: 'up', len: 0.12, nonMetal: 'paper' },
  { key: 'canned_soup', ph: 'long_life_food', nodes: '_tomatoes$', tris: 2500, orient: 'up', len: 0.105, nonMetal: 'paper' },
  { key: 'canned_tuna', ph: 'russian_food_cans_01', nodes: '_can_fish$', tris: 2000, orient: 'up', len: 0.088, nonMetal: 'paper' },
  { key: 'milk', ph: 'long_life_food', nodes: '_milk$', tris: 1000, orient: 'up', len: 0.2, defaultSurf: 'paper' },
  { key: 'apple', ph: 'food_apple_01', tris: 3000, orient: 'up', nonMetal: 'wet' },
  { key: 'pocket_watch', ph: 'pocket_watch', tris: 6000, dropMat: 'glass', post: [['x', 180]] },
];
