// Recipes of round 36: what the apiary's honey, wax and royal jelly go into (src/game/apiary.ts sends them down the
// chute to the next run), and the sugar water its feeder runs on.
import { defRecipe, type Recipe } from '../../items/recipes';

const R = (r: Recipe) => defRecipe(r);
const WATER = (l: number) => ({ item: '#fluidcontainer', keep: true, fluid: ['water', l] as [string, number] });

R({ key: 'zm_sugar_water', name: 'Stir Sugar Water', category: 'cooking', time: 5, anim: 'mix', xp: ['cooking', 1],
  inputs: [{ item: 'sugar' }, { item: 'empty_jar' }, WATER(0.3)], outputs: [{ item: 'sugar_water' }],
  desc: 'Two of sugar to one of water in a jar, stirred till it clears. The bees take it; so will you.' });
R({ key: 'zm_honey_salve', name: 'Spread a Honey Salve', category: 'medical', time: 10, anim: 'mix', xp: ['firstaid', 2], learned: true,
  discover: ['honeycomb', 'honey_wax', 'bumble_bee'],
  inputs: [{ item: 'honeycomb' }, { item: 'honey_wax' }, { item: 'bandage' }], outputs: [{ item: 'honey_salve' }],
  desc: 'Melt the wax, work the comb\'s honey into it, spread it on a dressing and fold it into a tin.' });
R({ key: 'zm_royal_tonic', name: 'Shake a Royal Tonic', category: 'medical', time: 6, anim: 'mix', xp: ['firstaid', 2], learned: true,
  discover: ['royal_jelly'],
  inputs: [{ item: 'royal_jelly' }, { item: 'almond_water' }], outputs: [{ item: 'royal_tonic' }],
  desc: 'A spoon of royal jelly into a bottle of Bluecap water, stoppered and shaken till it goes pearly.' });
