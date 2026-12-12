// What Kisaragi street sells, offers and leaves lying about (round 37, src/world/gen/z_kisaragi.ts):
//   the dagashi-ya    ten-yen snacks: corn puff sticks, amber candy, star sugar, sour plum, fruit gum, cuttlefish,
//                     ramune, melon soda, can coffee, ice lollies, oden, onigiri, taiyaki, dango, sakura mochi
//   the shrine        five-yen coins, ofuda, omamori, a gohei (the stick the wall answers to), salt, incense,
//                     ema, omikuji, fried tofu and inari for the foxes, a cucumber for the kappa, azuki beans
//   the street        a paper lantern you can carry (a candle in it), capsule toys, a daruma, a beckoning cat,
//                     a fox mask, geta, menko, a kendama, a letter with no address
// The loot tables for the street's containers live here too.
import { defItem } from '../../items/item';
import { defLoot } from '../../items/loot';
import { tex, rp, ph, rotY, type MB } from './_kit';
import { lump, capsule } from '../foodArt';

const S = (name: string, base: number, seed: number, fn?: (x: number, y: number) => number | null) =>
  tex(name, 8, 8, (pc) => { const R = rp(base, 5, 0.45); pc.each((x, y) => { const f = fn?.(x, y); pc.set(x, y, f ?? R[2 + (y < 2 ? 1 : 0) - (ph(x, y, seed) < 0.18 ? 1 : 0)]); }); }, true);
const S_CORN = S('i_jp_corn', 0xe8b850, 38701, (x, y) => (ph(x, y, 38702) < 0.25 ? 0xf8d878 : null));
const S_AMBER = S('i_jp_amber', 0xe89a2a, 38703, (x, y) => (x + y < 4 ? 0xffd870 : null));
const S_STAR = S('i_jp_star', 0xf8f0f0, 38704, (x, y) => [0xffb8c8, 0xb8e8ff, 0xfff0a0, 0xffffff][(x * 3 + y * 5) % 4]);
const S_PLUM = S('i_jp_plum', 0xc83a4a, 38705);
const S_GUM = S('i_jp_gum', 0x5ac0e8, 38706, (x, y) => ((x + y) % 4 === 0 ? 0xffffff : null));
const S_SQUID = S('i_jp_squid', 0xd8a878, 38707, (x, y) => (y % 3 === 0 ? 0xb88050 : null));
const S_RAMUNE = S('i_jp_ramune', 0x8ad8e8, 38708, (x, y) => (y > 4 && y < 7 ? 0x2a6ac8 : x < 2 ? 0xe0fcff : null));
const S_MELON = S('i_jp_melon', 0x5ad86a, 38709, (x, y) => (x < 2 ? 0xb8ffb8 : null));
const S_COFFEE = S('i_jp_coffee', 0x6a3a1e, 38710, (x, y) => (y < 3 ? 0xe8d8b0 : y === 3 ? 0xc83a2a : null));
const S_ICE = S('i_jp_ice', 0xf0a8c8, 38711);
const S_RICE = S('i_jp_rice', 0xf8f4ec, 38712, (x, y) => (ph(x, y, 38713) < 0.2 ? 0xe8e0d0 : null));
const S_NORI = S('i_jp_nori', 0x1e2a1e, 38714, (x, y) => (ph(x, y, 38715) < 0.15 ? 0x3a4a2a : null));
const S_TAIYAKI = S('i_jp_taiyaki', 0xb8702a, 38716, (x, y) => ((x + y) % 3 === 0 ? 0x8a4a1a : null));
const S_DANGO = S('i_jp_dango', 0xf8f0e0, 38717);
const S_SAKURA = S('i_jp_sakura', 0xf8c0d0, 38718);
const S_LEAF = S('i_jp_leaf', 0x4a7a3a, 38719, (x) => (x === 4 ? 0x7aa04a : null));
const S_PAPER = S('i_jp_paper', 0xf4f0e4, 38720, (x, y) => (y === 1 || y === 6 ? 0xc83a2a : null));
const S_OFUDA = S('i_jp_ofuda', 0xf4ecd8, 38721, (x, y) => (x > 2 && x < 5 && y > 0 && y < 7 ? (y % 2 ? 0x1a1010 : 0xc83a2a) : null));
const S_BROCADE = S('i_jp_brocade', 0xc83a2a, 38722, (x, y) => ((x + y) % 3 === 0 ? 0xe8b830 : null));
const S_SALT = S('i_jp_salt', 0xfafcff, 38723, (x, y) => (ph(x, y, 38724) < 0.3 ? 0xe0e6ee : null));
const S_TOFU = S('i_jp_tofu', 0xd89a3a, 38725, (x, y) => (ph(x, y, 38726) < 0.3 ? 0xe8b050 : null));
const S_CUKE = S('i_jp_cuke', 0x3a7a2a, 38727, (x, y) => (ph(x, y, 38728) < 0.2 ? 0x8ac05a : null));
const S_AZUKI = S('i_jp_azuki', 0x7a1e1e, 38729, (x, y) => (ph(x, y, 38730) < 0.25 ? 0xb83a3a : null));
const S_CEDAR = S('i_jp_cedar', 0xc89a6a, 38731, (x) => (x % 3 === 0 ? 0xa87a4a : null));
const S_LACQ = S('i_jp_lacq', 0x1a1416, 38732);
const S_RED = S('i_jp_red', 0xd8301e, 38733);
const S_WHITE = S('i_jp_white', 0xf8f4ec, 38734);
const S_BRASS = S('i_jp_brass', 0xd8b048, 38735, (x, y) => (x === 2 && y === 1 ? 0xfff0c0 : null));
const S_CHOCHIN = tex('i_jp_chochin', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y % 2 ? 0xd83a2a : 0xe85a3a)); pc.set(3, 3, 0x1a1010); pc.set(4, 3, 0x1a1010); pc.set(3, 4, 0x1a1010); pc.set(4, 4, 0x1a1010); }, true);
const S_FOX = tex('i_jp_fox', 8, 8, (pc) => { pc.fill(0xf8f4ec); pc.set(1, 2, 0xd83a2a); pc.set(6, 2, 0xd83a2a); pc.set(2, 3, 0x1a1010); pc.set(5, 3, 0x1a1010); pc.set(3, 6, 0xd83a2a); pc.set(4, 6, 0xd83a2a); });
const S_CAT = tex('i_jp_cat', 8, 8, (pc) => { pc.fill(0xf8f4ec); pc.set(2, 3, 0x1a1010); pc.set(5, 3, 0x1a1010); pc.rect(2, 6, 4, 1, 0xd8b048); pc.set(3, 5, 0xd83a2a); });
const S_DARUMA = tex('i_jp_daruma', 8, 8, (pc) => { pc.fill(0xd8301e); pc.rect(2, 1, 4, 4, 0xf8f4ec); pc.set(3, 2, 0x1a1010); pc.rect(2, 6, 4, 1, 0xe8b830); });
const S_MENKO = tex('i_jp_menko', 8, 8, (pc) => { pc.fill(0xf0c030); pc.strokeRect(0, 0, 8, 8, 0x1a1a1a); pc.rect(2, 2, 4, 4, 0x3a8ae8); pc.set(3, 3, 0xffffff); });
const S_CAPS = tex('i_jp_caps', 8, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y < 4 ? (x < 2 ? 0xffffff : 0xe8f4ff) : 0xe83a3a)); });
const S_LETTER = tex('i_jp_letter', 8, 8, (pc) => { pc.fill(0xf0e8d0); pc.line(0, 0, 4, 3, 0xb8a888); pc.line(7, 0, 4, 3, 0xb8a888); pc.set(6, 6, 0xc83a2a); });
const S_GETA = S('i_jp_geta', 0xc8a070, 38736);
const S_FLAME = tex('i_jp_flame', 4, 8, (pc) => { pc.each((x, y) => pc.set(x, y, y < 3 ? 0xfff0a0 : y < 6 ? 0xffa030 : 0xd84a1a, Math.abs(x - 1.5) < 2 - y * 0.15 ? 255 : 0)); });

type Food = { hunger: number; thirst?: number; calories: number; unhappy?: number; stress?: number; boredom?: number; fresh?: number; ingredient?: 'veg' | 'meat' | 'fish' | 'fruit' | 'grain' | 'sauce' | 'spice' | 'dairy' | 'sweet' | 'egg' | 'weird'; leaves?: string; lucidity?: number };
function food(key: string, name: string, weight: number, value: number, f: Food, desc: string, model: (mb: MB) => void, tags: string[] = [], cat: 'food' | 'drink' = 'food') {
  defItem({ key, name, cat, weight, value, tags: ['kisaragi', 'jp', 'snack', ...tags], food: f as never, desc, model });
}
function misc(key: string, name: string, weight: number, value: number, tags: string[], desc: string, model: (mb: MB) => void, cat: 'misc' | 'tool' | 'lore' = 'misc') {
  defItem({ key, name, cat, weight, value, tags: ['kisaragi', 'jp', ...tags], desc, model });
}
/** a little bagged snack: a pillow pack with crimped ends */
function bag(mb: MB, w: number, h: number, d: number, t: string, color = 0xffffff) {
  mb.box(0, 0.004, 0, w, d, h, t, { color });
  for (const z of [-h / 2 - 0.006, h / 2 + 0.006]) mb.box(0, 0.006, z, w * 1.02, d * 0.4, 0.012, 'i_jp_brass', { color: 0xd8dce0 });
}

// ================================================================ the dagashi-ya
food('jp_umaibo', 'Corn Puff Stick', 0.02, 1, { hunger: 6, thirst: -3, calories: 60, unhappy: -6, boredom: -4, ingredient: 'grain' },
  'A puffed corn stick in a crinkly wrapper, ten yen, flavour of the month: teriyaki burger. It is still crisp. Eat one and you feel eight years old, and a little afraid of the dark.',
  (mb) => { bag(mb, 0.04, 0.15, 0.03, S_CORN, 0xf0f0f0); mb.cylinderZ(0, 0.016, -0.065, 0.012, 0.13, 6, S_CORN); });
food('jp_bekkoame', 'Amber Candy', 0.01, 2, { hunger: 2, calories: 30, unhappy: -8, stress: -4, ingredient: 'sweet' },
  'A disc of hard amber sugar on a stick, the colour of tortoiseshell. Old wives say the slit-mouthed woman is fond of it: throw it to her and run while she picks it up.',
  (mb) => { mb.cylinder(0, 0, 0, 0.03, 0.006, 10, S_AMBER, { emissive: 0.15 }); mb.cylinderX(0.03, 0.003, 0, 0.003, 0.08, 4, S_WHITE); }, ['candy', 'ward']);
food('jp_konpeito', 'Star Sugar', 0.03, 3, { hunger: 3, calories: 45, unhappy: -10, ingredient: 'sweet' },
  'A twist of paper full of tiny knobbled sugar stars in pastel colours. They were taken to war once, and to weddings.',
  (mb) => { mb.cylinder(0, 0, 0, 0.025, 0.05, 6, 'i_jp_paper', { rTop: 0.012 }); for (let k = 0; k < 4; k++) mb.sphere(-0.02 + k * 0.014, 0.004, 0.03, 0.005, 5, 3, S_STAR); }, ['candy']);
food('jp_sour_plum', 'Sour Plum Candy', 0.02, 1, { hunger: 1, thirst: -4, calories: 15, unhappy: -3, stress: -2, ingredient: 'fruit' },
  'A dried sour plum in a little plastic tray, sour enough to make your eyes water. It is supposed to keep bad luck off a traveller.',
  (mb) => { mb.box(0, 0.004, 0, 0.05, 0.008, 0.05, 'i_jp_white', { color: 0xe8f0f0 }); lump(mb, 0, 0.014, 0, 0.016, 0.012, 0.016, S_PLUM); }, ['ward']);
food('jp_fruit_gum', 'Fruit Gum', 0.01, 1, { hunger: 1, calories: 10, unhappy: -4, boredom: -5, ingredient: 'sweet' },
  'Four little cubes of gum in a box, one of them sour. The prize is the sour one. Today they are all sour.',
  (mb) => { mb.box(0, 0.006, 0, 0.04, 0.012, 0.04, S_GUM); for (let k = 0; k < 4; k++) mb.box(-0.01 + (k % 2) * 0.02, 0.014, -0.01 + Math.floor(k / 2) * 0.02, 0.012, 0.01, 0.012, 'i_jp_white', { color: [0xff8a8a, 0xffd040, 0x8ae08a, 0x8ab0ff][k] }); }, ['candy']);
food('jp_squid', 'Cuttlefish Strip', 0.02, 1, { hunger: 5, thirst: -6, calories: 40, unhappy: -2, ingredient: 'fish' },
  'A strip of sweet-salty dried cuttlefish in a cellophane sleeve. Chew it a long time. It chews back, a little.',
  (mb) => { mb.box(0, 0.003, 0, 0.03, 0.006, 0.12, S_SQUID); bag(mb, 0.036, 0.13, 0.008, 'i_jp_white', 0xf0f8ff); });
food('jp_ramune', 'Ramune', 0.3, 3, { hunger: 0, thirst: 28, calories: 70, unhappy: -10, ingredient: 'sweet', leaves: 'jp_ramune_empty' },
  'A codd-neck bottle of fizzy lemonade sealed with a glass marble. Push the marble down with the plunger and it rattles in the pinched neck while you drink. Drink it fast; it was cold a moment ago and it is getting warmer than the air.',
  (mb) => { mb.cylinder(0, 0, 0, 0.03, 0.12, 10, S_RAMUNE, { rTop: 0.022 }); mb.cylinder(0, 0.12, 0, 0.016, 0.05, 8, S_RAMUNE); mb.sphere(0, 0.125, 0, 0.012, 6, 4, 'i_jp_white', { color: 0xe8fcff }); mb.cylinder(0, 0.17, 0, 0.017, 0.015, 8, S_RED, { color: 0x3a8ae8 }); }, ['drink', 'glass'], 'drink');
misc('jp_ramune_empty', 'Empty Ramune Bottle', 0.24, 1, ['glass', 'bottle', 'trash'],
  'An empty codd-neck bottle, the marble trapped in the neck. Children smash them for the marbles. Shake it near a doorway and the rattle carries.',
  (mb) => { mb.cylinder(0, 0, 0, 0.03, 0.12, 10, S_RAMUNE, { rTop: 0.022, color: 0xd8f4ff }); mb.cylinder(0, 0.12, 0, 0.016, 0.05, 8, S_RAMUNE, { color: 0xd8f4ff }); mb.sphere(0, 0.13, 0, 0.012, 6, 4, 'i_jp_white', { color: 0xe8fcff }); });
food('jp_melon_soda', 'Melon Soda', 0.35, 3, { hunger: 0, thirst: 24, calories: 110, unhappy: -9, ingredient: 'sweet' },
  'A tall can of bright green melon soda from the machine. The green is the green of nothing that grows.',
  (mb) => { mb.cylinder(0, 0, 0, 0.032, 0.13, 10, S_MELON); mb.cylinder(0, 0.13, 0, 0.028, 0.006, 10, 'i_jp_brass', { color: 0xd8dce0 }); }, ['drink', 'can'], 'drink');
food('jp_can_coffee', 'Can Coffee', 0.2, 3, { hunger: 1, thirst: 16, calories: 60, stress: -5, boredom: -3, lucidity: 4, ingredient: 'sweet' },
  'A short steel can of sweet milky coffee, hot from the machine\'s red row. It stays hot. It stays hot for hours, in your hand, against all reason.',
  (mb) => { mb.cylinder(0, 0, 0, 0.026, 0.1, 10, S_COFFEE); mb.cylinder(0, 0.1, 0, 0.022, 0.006, 10, 'i_jp_brass', { color: 0xd8dce0 }); }, ['drink', 'can', 'warm'], 'drink');
food('jp_ice_lolly', 'Ice Lolly', 0.08, 2, { hunger: 2, thirst: 10, calories: 60, unhappy: -9, ingredient: 'sweet', fresh: 0.05 },
  'A pink ice lolly on a stick in a paper sleeve, from the chest freezer. The stick says if you have won another. It always says you have.',
  (mb) => { mb.box(0, 0.01, 0, 0.04, 0.02, 0.08, S_ICE); mb.box(0, 0.006, 0.06, 0.008, 0.004, 0.05, 'i_jp_cedar'); }, ['cold']);
food('jp_oden', 'Cup of Oden', 0.35, 5, { hunger: 22, thirst: 8, calories: 220, unhappy: -8, stress: -6, ingredient: 'fish', leaves: 'jp_paper_bowl' },
  'A paper bowl of oden ladled from the pot on the counter: a round of daikon gone brown, an egg, a fish cake, a knot of kelp, hot broth. It is the warmest thing on the street.',
  (mb) => { mb.cylinder(0, 0, 0, 0.045, 0.05, 10, 'i_jp_white', { rTop: 0.055 }); mb.cylinder(0, 0.045, 0, 0.05, 0.004, 10, 'i_jp_brass', { color: 0xc89040 }); lump(mb, -0.015, 0.05, 0, 0.018, 0.012, 0.018, 'i_jp_white', { color: 0xc89a5a }); mb.sphere(0.018, 0.052, 0.01, 0.012, 6, 4, 'i_jp_white'); }, ['hot', 'meal']);
misc('jp_paper_bowl', 'Paper Bowl', 0.01, 0, ['paper', 'trash'], 'An empty paper bowl, a ring of broth in the bottom.', (mb) => { mb.cylinder(0, 0, 0, 0.045, 0.05, 10, 'i_jp_white', { rTop: 0.055, color: 0xf0e8d8 }); });
food('jp_onigiri', 'Onigiri', 0.12, 3, { hunger: 16, calories: 180, unhappy: -4, ingredient: 'grain', fresh: 1 },
  'A triangle of rice wrapped in seaweed, pickled plum in the middle. Hand-pressed. The shape of the hand is still in it, and the hand was small.',
  (mb) => { mb.push(); mb.rotateX(-Math.PI / 2); mb.cylinder(0, -0.015, 0, 0.045, 0.03, 3, S_RICE); mb.pop(); mb.box(0, 0.003, 0.025, 0.04, 0.022, 0.03, S_NORI); }, ['meal']);
food('jp_taiyaki', 'Taiyaki', 0.08, 3, { hunger: 10, calories: 160, unhappy: -7, ingredient: 'sweet', fresh: 1 },
  'A fish-shaped cake of waffle batter full of sweet red bean, warm. Eat the head first or the tail first; it tells you something about yourself. This one is warm on the inside and looking at you.',
  (mb) => { lump(mb, 0, 0.012, 0, 0.055, 0.012, 0.03, S_TAIYAKI); mb.box(0.06, 0.012, 0, 0.02, 0.016, 0.04, S_TAIYAKI); }, ['sweet']);
food('jp_dango', 'Dango', 0.06, 2, { hunger: 7, calories: 120, unhappy: -6, ingredient: 'sweet', fresh: 1 },
  'Three rice dumplings on a skewer, pink, white and green, a festival sweet. In the old stories you leave them out for the moon. Somebody here leaves them out for something else.',
  (mb) => { mb.cylinderX(-0.07, 0.012, 0, 0.002, 0.14, 4, 'i_jp_cedar'); for (let k = 0; k < 3; k++) mb.sphere(-0.03 + k * 0.03, 0.012, 0, 0.014, 7, 5, S_DANGO, { color: [0xf8b8c8, 0xffffff, 0xa8d890][k] }); }, ['sweet', 'offering']);
food('jp_sakura_mochi', 'Sakura Mochi', 0.05, 3, { hunger: 7, calories: 110, unhappy: -8, ingredient: 'sweet', fresh: 2 },
  'A pink rice cake round sweet bean paste, wrapped in a salted cherry leaf. The leaf is edible. The blossom it fell from has been in bloom for forty years.',
  (mb) => { lump(mb, 0, 0.015, 0, 0.025, 0.015, 0.02, S_SAKURA); mb.box(0, 0.002, 0.008, 0.045, 0.004, 0.035, S_LEAF); }, ['sweet', 'offering']);
food('jp_inari', 'Inari Sushi', 0.08, 3, { hunger: 12, calories: 150, unhappy: -5, ingredient: 'grain', fresh: 1 },
  'Sweet fried tofu pouches stuffed with rice, the foxes\' favourite. Leave one at a fox shrine and the foxes owe you a turn. Eat it yourself and they remember that too.',
  (mb) => { for (let k = 0; k < 2; k++) lump(mb, -0.02 + k * 0.04, 0.012, 0, 0.018, 0.012, 0.03, S_TOFU); }, ['offering', 'fox']);
food('jp_aburaage', 'Fried Tofu', 0.05, 2, { hunger: 6, calories: 90, ingredient: 'veg', fresh: 2 },
  'A golden sheet of deep-fried tofu, the kitsune\'s food. Hold it out when the procession passes and they may take it instead of you.',
  (mb) => { mb.box(0, 0.004, 0, 0.07, 0.008, 0.05, S_TOFU); }, ['offering', 'fox', 'ward']);
food('jp_cucumber', 'Cucumber', 0.15, 1, { hunger: 5, thirst: 6, calories: 20, ingredient: 'veg', fresh: 4 },
  'A long knobbly cucumber, cold from the pond-edge crate. The kappa love them more than anything but one thing. Give it the cucumber instead.',
  (mb) => { capsule(mb, -0.07, 0.016, 0, 0.07, 0.016, 0, 0.016, S_CUKE); }, ['offering', 'kappa', 'ward']);
food('jp_mikan', 'Mikan', 0.08, 1, { hunger: 4, thirst: 6, calories: 40, unhappy: -3, ingredient: 'fruit', fresh: 8 },
  'A little loose-skinned mandarin from the basket on the kotatsu, cold and sweet. The peel comes away in one piece, like a hand opening.',
  (mb) => { lump(mb, 0, 0.022, 0, 0.024, 0.02, 0.024, S_RED, { color: 0xf8a020 }); mb.box(0, 0.042, 0, 0.006, 0.004, 0.006, S_LEAF); }, ['fruit']);
defItem({
  key: 'jp_azuki', name: 'Azuki Beans', cat: 'food', weight: 0.25, value: 3, tags: ['kisaragi', 'jp', 'beans', 'ward'],
  food: { hunger: 4, calories: 120, ingredient: 'veg', raw: true, cookable: true, cookMins: 40, cookedName: 'Sweet Bean Soup' } as never,
  desc: 'A cloth bag of small red beans. Down by the stream something washes beans all night, shoki shoki, and sings about eating people. Leave it a handful and it sings about something else.',
  model: (mb) => { lump(mb, 0, 0.03, 0, 0.04, 0.03, 0.035, 'i_jp_white', { color: 0xd8c8a8 }); mb.cylinder(0, 0.058, 0, 0.012, 0.015, 6, 'i_jp_white', { color: 0xc8b898 }); for (let k = 0; k < 3; k++) mb.sphere(-0.01 + k * 0.01, 0.066, 0, 0.004, 4, 3, S_AZUKI); },
});

// ================================================================ the shrine
misc('jp_five_yen', 'Five-Yen Coin', 0.004, 1, ['coin', 'offering', 'brass'],
  'A brass coin with a hole through it, the right coin for an offering: go-en, a bond, a good connection. Throw it in the box. Do not keep the ones you find in the box.',
  (mb) => { mb.cylinder(0, 0, 0, 0.011, 0.002, 10, S_BRASS); mb.cylinder(0, 0.0005, 0, 0.0025, 0.0025, 6, 'q_void'); });
misc('jp_ofuda', 'Ofuda', 0.01, 6, ['paper', 'charm', 'ward', 'shrine'],
  'A paper talisman from the shrine, brushed in vermilion and black. Paste it over a doorway and nothing comes through. Hold it up and the things on this street step back from it, for a while.',
  (mb) => { mb.box(0, 0.001, 0, 0.03, 0.002, 0.1, S_OFUDA, { fit: true }); });
misc('jp_omamori', 'Omamori', 0.01, 8, ['charm', 'ward', 'shrine', 'brocade'],
  'A little brocade pouch on a cord, a prayer sealed inside. Never open it. Carry it and the first thing that would kill you on this street only hurts you.',
  (mb) => { mb.box(0, 0.004, 0, 0.03, 0.008, 0.045, S_BROCADE); mb.box(0, 0.004, -0.025, 0.012, 0.006, 0.012, S_WHITE); mb.box(0, 0.004, -0.035, 0.004, 0.004, 0.02, S_RED); });
defItem({
  key: 'jp_gohei', name: 'Gohei', cat: 'tool', weight: 0.25, value: 9, tags: ['kisaragi', 'jp', 'stick', 'shrine', 'ward', 'wood'],
  weapon: { kind: 'blunt', dmg: [2, 4], range: 1.1, speed: 1.6, endurance: 0.02, crit: 0.05, knock: 0.2, durability: 120, noise: 3 },
  desc: 'A purification wand: a stick of white wood with zigzag paper streamers. A priest waves it over things to make them clean. Tap the foot of a wall that should not be there with it, and the wall remembers it is not there.',
  model: (mb) => { mb.cylinderX(-0.22, 0.008, 0, 0.007, 0.44, 6, S_CEDAR); for (let k = 0; k < 2; k++) mb.box(0.25, 0.004, -0.015 + k * 0.03, 0.06, 0.003, 0.02, S_WHITE); },
});
defItem({
  key: 'jp_bamboo_stick', name: 'Bamboo Stick', cat: 'tool', weight: 0.4, value: 1, tags: ['kisaragi', 'jp', 'stick', 'wood'],
  weapon: { kind: 'blunt', dmg: [3, 5], range: 1.15, speed: 1.5, endurance: 0.025, crit: 0.08, knock: 0.25, durability: 80, noise: 4 },
  desc: 'A length of green bamboo cut from the grove. Good for walking, for poking, and for tapping walls.',
  model: (mb) => { mb.cylinderX(-0.4, 0.012, 0, 0.012, 0.8, 7, S_LEAF, { color: 0xa8d070 }); for (const x of [-0.2, 0.1, 0.35]) mb.cylinderX(x, 0.012, 0, 0.013, 0.01, 7, S_LEAF); },
});
misc('jp_salt', 'Bag of Salt', 0.5, 2, ['salt', 'ward', 'ritual'],
  'A paper bag of coarse white salt. Pour a ring of it on the ground and stand in the middle: nothing can lay a hand on you inside it until it is broken. Throw a pinch after something to keep it from coming back.',
  (mb) => { mb.box(0, 0.035, 0, 0.07, 0.07, 0.045, S_SALT); mb.box(0, 0.075, 0, 0.07, 0.012, 0.02, S_SALT, { color: 0xe8ecf0 }); });
misc('jp_incense', 'Incense Bundle', 0.05, 2, ['incense', 'ritual', 'shrine'],
  'A bundle of green incense sticks tied with paper. Light one at a grave or an altar. The smoke goes where the dead are.',
  (mb) => { for (let k = 0; k < 6; k++) mb.cylinderX(-0.07, 0.003 + (k % 2) * 0.004, -0.008 + Math.floor(k / 2) * 0.006, 0.0018, 0.14, 4, S_LEAF); mb.box(0.03, 0.005, 0, 0.012, 0.012, 0.024, S_PAPER); });
misc('jp_ema', 'Blank Ema', 0.08, 2, ['wood', 'shrine', 'ritual'],
  'A blank wooden plaque with a fox on the back and a red cord. Write a wish on it and hang it at the shrine. The plaques on the board here are not wishes.',
  (mb) => { mb.box(0, 0.004, 0, 0.1, 0.008, 0.07, S_CEDAR); mb.box(0, 0.009, 0, 0.04, 0.002, 0.035, S_FOX, { fit: true }); });
misc('jp_omikuji', 'Omikuji', 0.005, 1, ['paper', 'shrine', 'fortune'],
  'A paper fortune from the shrine, folded small. Unfold it to see your luck. If it is bad, tie it to the rack and leave it there.',
  (mb) => { mb.box(0, 0.003, 0, 0.012, 0.006, 0.05, S_PAPER); });

// ================================================================ the street
defItem({
  key: 'jp_lantern', name: 'Paper Lantern', cat: 'light', weight: 0.35, value: 6, uses: 100, tags: ['kisaragi', 'jp', 'light', 'lantern', 'candle', 'paper'],
  light: { range: 5.5, intensity: 0.85, color: 0xffa860, drainPerHour: 0.12, candle: true },
  desc: 'A red paper lantern on a short bamboo pole, a candle in it. The lanterns on this street come to life after a hundred years; this one is ninety-nine. Keep its candle lit or it gets restless.',
  model: (mb) => {
    for (let k = 0; k < 4; k++) { const t0 = k / 4, t1 = (k + 1) / 4, s0 = Math.sin(Math.PI * (0.2 + t0 * 0.6)), s1 = Math.sin(Math.PI * (0.2 + t1 * 0.6)); mb.cylinder(0, 0.01 + t0 * 0.16, 0, 0.06 * s0, 0.04, 8, S_CHOCHIN, { rTop: 0.06 * s1, caps: false, emissive: 0.7 }); }
    mb.cylinder(0, 0.0, 0, 0.035, 0.012, 8, S_LACQ); mb.cylinder(0, 0.17, 0, 0.035, 0.012, 8, S_LACQ);
    mb.cylinderX(-0.02, 0.24, 0, 0.005, 0.3, 4, S_LEAF, { color: 0xc8b070 }); rotY(mb, 0, () => mb.box(0, 0.2, 0, 0.003, 0.04, 0.003, S_LACQ));
    mb.box(0, 0.06, 0, 0.012, 0.03, 0.012, S_FLAME, { fit: true, emissive: 1.4 });
  },
});
misc('jp_capsule', 'Capsule Toy', 0.04, 3, ['toy', 'capsule'],
  'A plastic capsule from the machine, half clear and half coloured, rattling with whatever is inside. Twist it open to find out. It might be a little plastic fox. It might be a tooth.',
  (mb) => { mb.sphere(0, 0.025, 0, 0.025, 10, 6, S_CAPS); });
misc('jp_fox_toy', 'Plastic Fox', 0.02, 4, ['toy', 'fox'],
  'A little white plastic fox figure with a red bib from a capsule, a key in its mouth. Put it in front of a fox statue and the statue is less angry with you.',
  (mb) => { lump(mb, 0, 0.012, 0, 0.012, 0.012, 0.018, S_WHITE); mb.sphere(0, 0.03, 0.012, 0.009, 6, 4, S_FOX); for (const x of [-0.005, 0.005]) mb.cylinder(x, 0.036, 0.01, 0.003, 0.008, 4, S_WHITE, { rTop: 0.001 }); });
misc('jp_daruma', 'Daruma', 0.2, 8, ['toy', 'charm', 'luck'],
  'A round red papier-mâché doll with a stern face and blank white eyes. You paint in one eye when you make a wish and the other when it comes true. Somebody has painted in both. It is still waiting.',
  (mb) => { lump(mb, 0, 0.04, 0, 0.038, 0.04, 0.035, S_RED); mb.box(0, 0.045, 0.032, 0.04, 0.03, 0.006, S_DARUMA, { fit: true }); });
misc('jp_maneki', 'Beckoning Cat', 0.5, 22, ['charm', 'luck', 'ceramic', 'valuable'],
  'A white porcelain beckoning cat with a gold coin and a raised paw, from a shop shelf. Its paw moves. Not up and down, the way they are made to. It beckons you closer.',
  (mb) => { lump(mb, 0, 0.04, 0, 0.035, 0.04, 0.03, S_WHITE); mb.sphere(0, 0.095, 0.004, 0.028, 8, 6, S_WHITE); mb.box(0, 0.095, 0.03, 0.04, 0.04, 0.005, S_CAT, { fit: true }); mb.cylinder(0.03, 0.09, 0.01, 0.009, 0.04, 6, S_WHITE); mb.cylinder(0, 0.03, 0.032, 0.012, 0.004, 8, S_BRASS); });
defItem({
  key: 'jp_fox_mask', name: 'Fox Mask', cat: 'clothing', weight: 0.15, value: 7, tags: ['kisaragi', 'jp', 'mask', 'fox'],
  clothing: { slot: 'mask', covers: [], insulation: 0.02, wind: 0.05, bite: 0, scratch: 2, water: 0, look: { part: 'face', tex: 'c_mask', color: 0xf8f4ec } },
  desc: 'A white festival fox mask with red markings, on an elastic. Wear it when the fox wedding passes and they may take you for one of the guests. If they do not, they take you for one of the guests.',
  model: (mb) => { lump(mb, 0, 0.02, 0, 0.05, 0.02, 0.06, S_FOX); mb.box(0, 0.04, 0, 0.06, 0.004, 0.07, S_FOX, { fit: true }); for (const x of [-0.035, 0.035]) mb.cylinder(x, 0.03, -0.05, 0.012, 0.03, 4, S_WHITE, { rTop: 0.002 }); },
});
misc('jp_geta', 'Geta', 0.6, 4, ['footwear', 'wood'],
  'A pair of wooden sandals on two teeth, red velvet thongs. A pair like these was walking up the street on its own a moment ago, clack, clack, one tooth missing. That is the one with the missing tooth.',
  (mb) => { for (const x of [-0.03, 0.03]) { mb.box(x, 0.03, 0, 0.045, 0.012, 0.11, S_GETA); for (const z of [-0.03, 0.03]) mb.box(x, 0.0, z, 0.045, 0.03, 0.012, S_GETA); mb.box(x, 0.04, -0.02, 0.006, 0.01, 0.05, S_RED); } });
misc('jp_menko', 'Menko Cards', 0.02, 2, ['toy', 'card', 'paper'],
  'A stack of round and square slap cards printed with heroes and monsters. Slap yours down and flip the other boy\'s and you keep it. The monsters on these are the ones on this street.',
  (mb) => { for (let k = 0; k < 4; k++) mb.box((k % 2) * 0.004, 0.001 + k * 0.002, 0, 0.05, 0.002, 0.05, S_MENKO, { fit: true }); });
misc('jp_kendama', 'Kendama', 0.12, 3, ['toy', 'wood'],
  'A wooden cup-and-ball toy, the ball red on a string. Children used to play it on this street until it was too dark to see the ball.',
  (mb) => { mb.cylinderX(-0.05, 0.015, 0, 0.008, 0.1, 6, S_CEDAR); mb.cylinderX(-0.02, 0.015, 0, 0.018, 0.04, 8, S_CEDAR); mb.sphere(0.07, 0.022, 0.02, 0.022, 8, 6, S_RED); });
misc('jp_letter', 'Unaddressed Letter', 0.01, 1, ['paper', 'letter', 'lore'],
  'An envelope with a stamp on it and no address, sealed, posted, collected, delivered. Inside is a single sheet: a drawing of this street from above, and a little figure on it where you are standing.',
  (mb) => { mb.box(0, 0.002, 0, 0.08, 0.004, 0.05, S_LETTER, { fit: true }); }, 'lore');

// ================================================================ loot tables
defLoot('jp_vend', [1, 3], [['jp_ramune', 2], ['jp_melon_soda', 3], ['jp_can_coffee', 3], ['water_bottle', 1], ['jp_five_yen', 1]], 0.2);
defLoot('jp_letters', [1, 2], [['jp_letter', 4], ['newspaper', 1], ['jp_five_yen', 1]], 0.4);
defLoot('jp_trash', [1, 3], [['jp_ramune_empty', 3], ['jp_paper_bowl', 2], ['newspaper', 2], ['jp_menko', 1], ['jp_capsule', 1], ['rag', 1], ['jp_squid', 1]], 0.35);
defLoot('jp_crate', [1, 2], [['jp_ramune_empty', 3], ['jp_can_coffee', 1], ['jp_cucumber', 1]], 0.5);
defLoot('jp_boxes', [1, 2], [['newspaper', 2], ['jp_menko', 1], ['jp_capsule', 1], ['jp_letter', 1], ['matches', 1]], 0.45);
defLoot('jp_umbrellas', [1, 1], [['umbrella', 4], ['jp_bamboo_stick', 1]], 0.3);
defLoot('jp_offerings', [1, 3], [['jp_five_yen', 6], ['jp_dango', 1], ['jp_omikuji', 2], ['coins', 1]], 0.25);
defLoot('jp_kappa_offer', [1, 2], [['jp_cucumber', 4], ['jp_five_yen', 1]], 0.2);
defLoot('jp_counter', [2, 4], [['jp_five_yen', 4], ['coins', 2], ['jp_bekkoame', 2], ['jp_konpeito', 1], ['matches', 1], ['candle', 1]], 0.05);
defLoot('jp_candy', [2, 4], [['jp_bekkoame', 3], ['jp_konpeito', 3], ['jp_sour_plum', 2], ['jp_fruit_gum', 2]], 0.05);
defLoot('jp_dagashi', [2, 5], [['jp_umaibo', 4], ['jp_squid', 2], ['jp_fruit_gum', 2], ['jp_sour_plum', 2], ['jp_konpeito', 1], ['jp_bekkoame', 1]], 0.05);
defLoot('jp_ramune', [2, 4], [['jp_ramune', 6], ['jp_melon_soda', 1]], 0.05);
defLoot('jp_ice', [1, 3], [['jp_ice_lolly', 5], ['jp_taiyaki', 1]], 0.1);
defLoot('jp_toys', [1, 3], [['jp_menko', 3], ['jp_kendama', 2], ['jp_capsule', 2], ['jp_daruma', 1], ['jp_fox_mask', 1]], 0.15);
defLoot('jp_veg', [1, 3], [['jp_cucumber', 4], ['jp_mikan', 3], ['jp_azuki', 1]], 0.1);
defLoot('jp_house', [1, 3], [['jp_omamori', 1], ['jp_ofuda', 1], ['jp_incense', 2], ['candle', 2], ['matches', 2], ['jp_salt', 1], ['jp_letter', 1], ['jp_maneki', 0.4]], 0.2);
defLoot('jp_altar', [1, 2], [['jp_incense', 3], ['candle', 2], ['jp_mikan', 2], ['jp_onigiri', 1], ['jp_five_yen', 2]], 0.15);
defLoot('jp_kitchen', [1, 3], [['jp_onigiri', 2], ['jp_salt', 2], ['jp_azuki', 1], ['jp_aburaage', 2], ['jp_inari', 1], ['jp_mikan', 2]], 0.1);
defLoot('jp_street', [1, 1], [['jp_five_yen', 3], ['jp_ramune_empty', 2], ['jp_capsule', 1], ['jp_menko', 1], ['jp_umaibo', 1], ['jp_omikuji', 1], ['jp_letter', 0.5]], 0.6);
defLoot('jp_shrine', [1, 2], [['jp_ofuda', 2], ['jp_omamori', 1], ['jp_gohei', 1], ['jp_salt', 2], ['jp_incense', 2], ['jp_ema', 1], ['jp_inari', 1], ['jp_aburaage', 1]], 0.15);
// the corpse tables (src/creatures/lore_kisaragi.ts harvest lists)
defLoot('creature_yk_kappa', [1, 2], [['jp_cucumber', 2], ['jp_five_yen', 2]], 0.3);
export const KISARAGI_ITEMS = ['jp_umaibo', 'jp_bekkoame', 'jp_konpeito', 'jp_sour_plum', 'jp_fruit_gum', 'jp_squid', 'jp_ramune', 'jp_melon_soda', 'jp_can_coffee', 'jp_ice_lolly', 'jp_oden', 'jp_onigiri', 'jp_taiyaki', 'jp_dango', 'jp_sakura_mochi', 'jp_inari', 'jp_aburaage', 'jp_cucumber', 'jp_mikan', 'jp_azuki', 'jp_five_yen', 'jp_ofuda', 'jp_omamori', 'jp_gohei', 'jp_bamboo_stick', 'jp_salt', 'jp_incense', 'jp_ema', 'jp_omikuji', 'jp_lantern', 'jp_capsule', 'jp_fox_toy', 'jp_daruma', 'jp_maneki', 'jp_fox_mask', 'jp_geta', 'jp_menko', 'jp_kendama', 'jp_letter'];
