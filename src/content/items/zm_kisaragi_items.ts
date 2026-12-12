// What Kisaragi street sells, offers and leaves lying about (round 37, src/world/gen/z_kisaragi.ts):
//   the dagashi-ya    ten-yen snacks: corn puff sticks, amber candy, star sugar, sour plum, fruit gum, cuttlefish,
//                     ramune, melon soda, can coffee, ice lollies, oden, onigiri, taiyaki, dango, sakura mochi
//   the shrine        five-yen coins, ofuda, omamori, a gohei (the stick the wall answers to), salt, incense,
//                     ema, omikuji, fried tofu and inari for the foxes, a cucumber for the kappa, azuki beans
//   the street        a paper lantern you can carry (a candle in it), capsule toys, a daruma, a beckoning cat,
//                     a fox mask, geta, menko, a kendama, a letter with no address
// The loot tables for the street's containers live here too.
import { defItem, itemDef } from '../../items/item';
import { rod, torus } from '../furniture/b_common';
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

// ================================================================ round 37b: the detailed models
// Every street item rebuilt with the small things a real one has (crimped seals, printed bands, can rims and
// tabs, marbles and plungers, bead strings, grain, stitching), sized as before so holding and icons still fit.
const W = (c: number) => ({ color: c });
function crimp(mb: MB, z: number, w: number, th: number, c: number) {
  mb.box(0, th * 0.5, z, w * 1.02, th * 0.35, 0.014, 'i_jp_white', { color: c, bevel: false });
  for (let k = 0; k < 6; k++) mb.box(-w / 2 + (k + 0.5) * (w / 6), th * 0.5, z + Math.sign(z) * 0.009, w / 12, th * 0.3, 0.005, 'i_jp_white', { color: c, bevel: false });
}
function pillow(mb: MB, w: number, len: number, th: number, c: number, band: number, face?: string) {
  mb.box(0, 0, 0, w, th, len, 'i_jp_white', { color: c, bevel: th * 0.35 });
  mb.box(0, th * 0.98, 0, w * 0.98, 0.002, len * 0.32, 'i_jp_white', { color: band, bevel: false });
  if (face) mb.box(0, th * 0.99 + 0.001, -len * 0.02, w * 0.6, 0.002, w * 0.6, face, { fit: true, bevel: false });
  crimp(mb, -len / 2 - 0.006, w, th, c); crimp(mb, len / 2 + 0.006, w, th, c);
}
function can(mb: MB, r: number, h: number, body: string, top = 0xd8dce0) {
  mb.cylinder(0, 0, 0, r * 0.88, 0.006, 12, 'i_jp_brass', W(0xc8ccd0));
  mb.cylinder(0, 0.006, 0, r, h - 0.016, 14, body);
  mb.cylinder(0, h - 0.01, 0, r, 0.006, 14, 'i_jp_brass', { color: top, rTop: r * 0.84 });
  mb.cylinder(0, h - 0.004, 0, r * 0.84, 0.002, 14, 'i_jp_brass', W(top));
  mb.box(r * 0.25, h - 0.001, 0, r * 0.5, 0.002, r * 0.28, 'i_jp_brass', { color: 0xb8bcc0, bevel: false });
  mb.box(-r * 0.35, h - 0.0015, 0, r * 0.4, 0.001, r * 0.3, 'q_void', { color: 0x2a2a2a, bevel: false });
}
const REMODEL: Record<string, (mb: MB) => void> = {
  jp_umaibo: (mb) => { pillow(mb, 0.042, 0.15, 0.032, 0xf4c838, 0xd83a2a, S_CORN); mb.box(0.012, 0.031, 0.045, 0.012, 0.002, 0.03, 'i_jp_white', { color: 0x3a6ac8, bevel: false }); },
  jp_bekkoame: (mb) => {
    mb.cylinder(0, 0, 0, 0.032, 0.006, 16, S_AMBER, { emissive: 0.2 });
    for (let k = 0; k < 5; k++) { const a = k * 1.256; mb.box(Math.cos(a) * 0.016, 0.0062, Math.sin(a) * 0.016, 0.012, 0.0008, 0.003, S_AMBER, { color: 0xffe0a0, bevel: false }); }
    mb.sphere(-0.012, 0.006, -0.01, 0.006, 5, 3, S_AMBER, { color: 0xfff0c0, sy: 0.3, emissive: 0.4 });
    mb.cylinderX(0.06, 0.003, 0, 0.0028, 0.07, 5, S_WHITE);
    mb.box(0, 0.0035, 0, 0.074, 0.009, 0.074, 'glass', { color: 0xf8fcff, bevel: false });
  },
  jp_konpeito: (mb) => {
    mb.cylinder(0, 0, 0, 0.026, 0.048, 10, 'i_jp_paper', { rTop: 0.014 });
    mb.cylinder(0, 0.048, 0, 0.014, 0.012, 8, 'i_jp_paper', { rTop: 0.004 });
    rod(mb, -0.014, 0.05, 0, 0.014, 0.05, 0, 0.002, 3, 'i_jp_red');
    for (let k = 0; k < 7; k++) { const a = k * 2.4; mb.sphere(Math.cos(a) * 0.036, 0.005, Math.sin(a) * 0.03 + 0.01, 0.005, 5, 3, S_STAR, { color: [0xffb8c8, 0xb8e8ff, 0xfff0a0, 0xffffff][k % 4] }); for (let j = 0; j < 3; j++) mb.box(Math.cos(a) * 0.036 + (j - 1) * 0.004, 0.009, Math.sin(a) * 0.03 + 0.01, 0.002, 0.002, 0.002, S_STAR, { bevel: false }); }
  },
  jp_sour_plum: (mb) => {
    mb.box(0, 0, 0, 0.056, 0.012, 0.056, 'glass', { color: 0xe8f4f4, bevel: 0.003 });
    mb.box(0, 0.002, 0, 0.046, 0.008, 0.046, 'i_jp_white', { color: 0xd84a5a, bevel: 0.002 });
    lump(mb, 0, 0.013, 0, 0.017, 0.012, 0.016, S_PLUM, { color: 0xb82a3a });
    for (let k = 0; k < 4; k++) mb.box(-0.008 + (k % 2) * 0.016, 0.022, -0.006 + Math.floor(k / 2) * 0.012, 0.006, 0.0015, 0.002, S_PLUM, { color: 0x8a1a2a, bevel: false });
    mb.box(0, 0.0125, -0.022, 0.05, 0.001, 0.01, 'i_jp_white', { color: 0x3a8a3a, bevel: false });
  },
  jp_fruit_gum: (mb) => {
    mb.box(0, 0, 0, 0.044, 0.014, 0.044, S_GUM, { bevel: 0.002 });
    for (let k = 0; k < 4; k++) { const x = -0.011 + (k % 2) * 0.022, z = -0.011 + Math.floor(k / 2) * 0.022; mb.box(x, 0.014, z, 0.018, 0.002, 0.018, 'i_jp_white', { color: 0xf8f8f8, bevel: false }); mb.box(x, 0.015, z, 0.013, 0.011, 0.013, 'i_jp_white', { color: [0xff8a8a, 0xffd040, 0x8ae08a, 0x8ab0ff][k], bevel: 0.002 }); }
    mb.box(0.012, 0.0145, 0.012, 0.004, 0.0008, 0.004, 'i_jp_white', { color: 0xffffff, bevel: false });
  },
  jp_squid: (mb) => {
    mb.box(0, 0, 0, 0.038, 0.01, 0.13, 'glass', { color: 0xf0f8ff, bevel: 0.003 });
    mb.box(0, 0.002, 0.004, 0.028, 0.006, 0.112, S_SQUID, { bevel: 0.002 });
    for (let k = 0; k < 6; k++) mb.box(-0.011 + k * 0.0045, 0.002, -0.058, 0.003, 0.005, 0.014, S_SQUID, { color: 0xc89060, bevel: false });
    mb.box(0, 0.0102, 0.04, 0.034, 0.001, 0.03, 'i_jp_white', { color: 0xd83a2a, bevel: false });
    crimp(mb, 0.068, 0.038, 0.01, 0xe8f0f8);
  },
  jp_ramune: (mb) => {
    mb.cylinder(0, 0, 0, 0.028, 0.004, 14, S_RAMUNE, { color: 0x9ad8e8, rTop: 0.03 });
    mb.cylinder(0, 0.004, 0, 0.03, 0.09, 14, S_RAMUNE, { rTop: 0.028 });
    mb.cylinder(0, 0.094, 0, 0.028, 0.02, 14, S_RAMUNE, { rTop: 0.014 });
    mb.cylinder(0, 0.114, 0, 0.014, 0.012, 12, S_RAMUNE, { rTop: 0.01 });
    mb.sphere(0, 0.127, 0, 0.012, 8, 5, 'glass', { color: 0xe8fcff, emissive: 0.25 });
    mb.cylinder(0, 0.134, 0, 0.012, 0.022, 12, S_RAMUNE, { rTop: 0.016 });
    mb.cylinder(0, 0.156, 0, 0.018, 0.016, 12, 'i_jp_red', { color: 0x3a8ae8 });
    mb.cylinder(0, 0.172, 0, 0.01, 0.006, 10, 'i_jp_red', { color: 0x2a6ac8 });
    mb.box(0, 0.04, 0.029, 0.03, 0.03, 0.003, 'i_jp_white', { color: 0xf0f8ff, bevel: false });
    mb.box(0, 0.05, 0.0305, 0.018, 0.006, 0.002, 'i_jp_white', { color: 0x2a6ac8, bevel: false });
  },
  jp_ramune_empty: (mb) => {
    mb.cylinder(0, 0, 0, 0.03, 0.094, 14, S_RAMUNE, { rTop: 0.028, color: 0xd8f4ff });
    mb.cylinder(0, 0.094, 0, 0.028, 0.02, 14, S_RAMUNE, { rTop: 0.014, color: 0xd8f4ff });
    mb.cylinder(0, 0.114, 0, 0.014, 0.012, 12, S_RAMUNE, { rTop: 0.01, color: 0xd8f4ff });
    mb.sphere(0, 0.127, 0, 0.012, 8, 5, 'glass', { color: 0xe8fcff, emissive: 0.25 });
    mb.cylinder(0, 0.134, 0, 0.012, 0.024, 12, S_RAMUNE, { rTop: 0.016, color: 0xd8f4ff });
    mb.box(0, 0.04, 0.0295, 0.03, 0.03, 0.002, 'i_jp_white', { color: 0xc8c0b0, bevel: false });
  },
  jp_melon_soda: (mb) => { can(mb, 0.032, 0.13, S_MELON); mb.box(0, 0.06, 0.0325, 0.024, 0.024, 0.001, 'i_jp_white', { color: 0xffffff, bevel: false }); mb.box(0, 0.064, 0.033, 0.014, 0.012, 0.001, 'i_jp_white', { color: 0x3ab84a, bevel: false }); },
  jp_can_coffee: (mb) => { can(mb, 0.026, 0.1, S_COFFEE); mb.box(0, 0.045, 0.0265, 0.02, 0.016, 0.001, 'i_jp_white', { color: 0xe8d8b0, bevel: false }); mb.cylinder(0, 0.008, 0, 0.0262, 0.004, 14, 'i_jp_red', W(0xc83a2a)); },
  jp_ice_lolly: (mb) => {
    mb.box(0, 0, 0, 0.042, 0.022, 0.085, 'i_jp_paper', { color: 0xf8f4ee, bevel: 0.004 });
    mb.box(0, 0.0215, -0.005, 0.034, 0.001, 0.05, S_ICE, { bevel: false });
    lump(mb, 0, 0.011, -0.02, 0.017, 0.009, 0.03, S_ICE, { color: 0xf8b8d0 });
    mb.box(0, 0.006, 0.055, 0.009, 0.004, 0.05, 'i_jp_cedar', { bevel: false });
    mb.box(0, 0.0082, 0.07, 0.006, 0.0006, 0.012, 'i_jp_red', { bevel: false });
    crimp(mb, -0.049, 0.042, 0.022, 0xf8f4ee);
  },
  jp_oden: (mb) => {
    mb.cylinder(0, 0, 0, 0.042, 0.05, 14, 'i_jp_white', { rTop: 0.055, color: 0xf4f0e4 });
    torus(mb, 0, 0.05, 0, 0.055, 0.003, 14, 3, 'i_jp_white', W(0xe8e0d0));
    mb.box(0, 0.025, 0.048, 0.03, 0.02, 0.001, 'i_jp_white', { color: 0xc83a2a, bevel: false });
    mb.cylinder(0, 0.042, 0, 0.051, 0.004, 14, 'i_jp_brass', { color: 0xc89040, emissive: 0.1 });
    mb.cylinder(-0.016, 0.044, -0.008, 0.017, 0.016, 10, 'i_jp_white', { color: 0xc8a060 });
    mb.sphere(0.018, 0.052, 0.008, 0.012, 8, 5, 'i_jp_white', { color: 0xc8a878, sy: 1.2 });
    mb.box(0.005, 0.048, -0.025, 0.04, 0.008, 0.012, 'i_jp_white', { color: 0xd8c8a8, bevel: 0.002 });
    lump(mb, -0.02, 0.05, 0.022, 0.012, 0.006, 0.008, S_NORI, { color: 0x3a5a3a });
    rod(mb, 0.03, 0.05, 0.02, 0.055, 0.1, 0.04, 0.0025, 3, 'i_jp_cedar'); rod(mb, 0.025, 0.05, 0.025, 0.05, 0.1, 0.048, 0.0025, 3, 'i_jp_cedar');
    mb.box(0.03, 0.054, 0.0, 0.006, 0.002, 0.03, 'i_jp_brass', { color: 0xe8b830, bevel: false });
  },
  jp_paper_bowl: (mb) => { mb.cylinder(0, 0, 0, 0.042, 0.05, 14, 'i_jp_white', { rTop: 0.055, color: 0xf0e8d8 }); torus(mb, 0, 0.05, 0, 0.055, 0.003, 14, 3, 'i_jp_white', W(0xe0d8c8)); mb.cylinder(0, 0.004, 0, 0.04, 0.001, 12, 'i_jp_brass', { color: 0xb8904a }); mb.box(0, 0.025, 0.048, 0.03, 0.02, 0.001, 'i_jp_white', { color: 0xc83a2a, bevel: false }); },
  jp_onigiri: (mb) => {
    mb.push(); mb.rotateX(-Math.PI / 2); mb.cylinder(0, -0.016, 0, 0.046, 0.032, 3, S_RICE, { bevel: 0.008 }); mb.pop();
    mb.box(0, -0.001, 0.024, 0.044, 0.034, 0.034, S_NORI, { bevel: 0.002 });
    for (let k = 0; k < 6; k++) mb.sphere(-0.02 + k * 0.008, 0.0165, -0.01 + (k % 2) * 0.008, 0.0025, 4, 3, S_RICE, { color: 0xffffff });
    mb.sphere(0, 0.017, -0.004, 0.006, 6, 4, S_PLUM, { color: 0xc82a3a, sy: 0.5 });
  },
  jp_taiyaki: (mb) => {
    lump(mb, -0.005, 0.012, 0, 0.05, 0.012, 0.03, S_TAIYAKI);
    mb.push(); mb.translate(0.055, 0.012, 0); mb.rotateY(Math.PI / 4); mb.box(0, -0.008, 0, 0.026, 0.016, 0.026, S_TAIYAKI, { bevel: 0.004 }); mb.pop();
    for (let k = 0; k < 4; k++) mb.box(-0.01 + k * 0.012, 0.022, 0, 0.004, 0.002, 0.03 - Math.abs(k - 1.5) * 0.006, S_TAIYAKI, { color: 0x8a4a1a, bevel: false });
    mb.sphere(-0.04, 0.02, 0.016, 0.004, 5, 3, 'i_jp_lacq');
    mb.box(-0.032, 0.022, 0.0, 0.004, 0.002, 0.03, S_TAIYAKI, { color: 0x7a3a12, bevel: false });
    mb.box(-0.015, 0.024, -0.01, 0.01, 0.002, 0.008, S_AZUKI, { bevel: false });
  },
  jp_dango: (mb) => {
    mb.cylinderX(-0.075, 0.012, 0, 0.0022, 0.15, 5, 'i_jp_cedar');
    for (let k = 0; k < 3; k++) { mb.sphere(-0.03 + k * 0.03, 0.012, 0, 0.0145, 9, 6, S_DANGO, { color: [0xf8b8c8, 0xffffff, 0xa8d890][k] }); mb.sphere(-0.034 + k * 0.03, 0.02, 0.006, 0.004, 4, 3, S_DANGO, { color: 0xffffff, emissive: 0.2 }); }
    mb.box(0, 0.0, 0, 0.12, 0.003, 0.04, 'i_jp_white', { color: 0xf4f0e4, bevel: false });
  },
  jp_sakura_mochi: (mb) => {
    lump(mb, 0, 0.003, 0.004, 0.032, 0.004, 0.026, S_LEAF, { color: 0x7a9a4a });
    for (let k = -2; k <= 2; k++) mb.box(k * 0.008, 0.008, 0.004, 0.0015, 0.001, 0.03 - Math.abs(k) * 0.006, S_LEAF, { color: 0xa8c070, bevel: false });
    lump(mb, 0, 0.017, 0, 0.025, 0.014, 0.02, S_SAKURA);
    mb.sphere(-0.006, 0.03, -0.006, 0.006, 5, 3, S_SAKURA, { color: 0xffe0e8, sy: 0.4 });
    mb.box(0.012, 0.02, 0.012, 0.012, 0.006, 0.008, S_AZUKI, { bevel: 0.002 });
  },
  jp_inari: (mb) => {
    for (let k = 0; k < 2; k++) {
      const x = -0.021 + k * 0.042;
      lump(mb, x, 0.013, 0, 0.019, 0.013, 0.031, S_TOFU);
      mb.box(x, 0.023, -0.024, 0.03, 0.006, 0.012, S_RICE, { bevel: 0.002 });
      for (let j = 0; j < 3; j++) mb.box(x - 0.01 + j * 0.01, 0.0255, 0.004, 0.003, 0.001, 0.03, S_TOFU, { color: 0xb8782a, bevel: false });
      mb.sphere(x + 0.006, 0.028, -0.026, 0.0025, 4, 3, S_SALT, { color: 0x1a1a1a });
    }
  },
  jp_aburaage: (mb) => {
    mb.box(0, 0, 0, 0.07, 0.009, 0.05, S_TOFU, { bevel: 0.003 });
    for (let k = 0; k < 9; k++) mb.sphere(-0.028 + (k % 3) * 0.028, 0.009, -0.016 + Math.floor(k / 3) * 0.016, 0.006, 5, 3, S_TOFU, { color: 0xe8b050, sy: 0.25 });
    mb.box(0.03, 0.0092, 0.018, 0.012, 0.0008, 0.012, S_TOFU, { color: 0xa86a20, bevel: false });
  },
  jp_cucumber: (mb) => {
    capsule(mb, -0.07, 0.016, 0, 0.07, 0.016, 0, 0.016, S_CUKE);
    for (let k = 0; k < 14; k++) { const a = k * 2.4; mb.sphere(-0.06 + k * 0.0093, 0.016 + Math.sin(a) * 0.016, Math.cos(a) * 0.016, 0.0028, 4, 3, S_CUKE, { color: 0x9ac85a }); }
    mb.cylinderX(0.087, 0.016, 0, 0.004, 0.01, 6, S_LEAF, { color: 0x8a7a3a });
    mb.sphere(-0.087, 0.016, 0, 0.005, 5, 3, S_CUKE, { color: 0xe8d870 });
  },
  jp_mikan: (mb) => {
    lump(mb, 0, 0.022, 0, 0.025, 0.02, 0.025, S_RED, { color: 0xf8a020 });
    for (let k = 0; k < 10; k++) { const a = k * 2.4, e = (k % 3 - 1) * 0.5; mb.sphere(Math.cos(a) * 0.024 * Math.cos(e), 0.022 + Math.sin(e) * 0.018, Math.sin(a) * 0.024 * Math.cos(e), 0.002, 3, 2, S_RED, { color: 0xe88a10 }); }
    mb.cylinder(0, 0.04, 0, 0.004, 0.004, 6, S_LEAF, { color: 0x5a6a2a });
    mb.push(); mb.translate(0.006, 0.044, 0); mb.rotateZ(-0.6); mb.box(0.008, 0, 0, 0.018, 0.002, 0.009, S_LEAF, { bevel: false }); mb.pop();
  },
  jp_five_yen: (mb) => {
    mb.cylinder(0, 0, 0, 0.011, 0.0016, 16, S_BRASS);
    mb.cylinder(0, 0.0016, 0, 0.0095, 0.0004, 16, S_BRASS, { color: 0xe8c858 });
    mb.cylinder(0, 0, 0, 0.0026, 0.0022, 8, 'q_void', { color: 0x1a1408 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; mb.box(Math.cos(a) * 0.0055, 0.002, Math.sin(a) * 0.0055, 0.0035, 0.0003, 0.0008, S_BRASS, { color: 0xa88028, bevel: false }); }
    mb.box(0, 0.0021, -0.0068, 0.008, 0.0003, 0.0012, S_BRASS, { color: 0xa88028, bevel: false });
  },
  jp_ofuda: (mb) => {
    mb.box(0, 0, 0, 0.032, 0.002, 0.1, S_OFUDA, { fit: true, bevel: false });
    mb.box(0, 0.0021, -0.04, 0.032, 0.0006, 0.016, 'i_jp_white', { color: 0xf8f4ec, bevel: false });
    mb.box(0, 0.0024, -0.044, 0.01, 0.0005, 0.01, 'i_jp_red', { color: 0xc8281a, bevel: false });
    mb.box(0, 0.0021, 0.03, 0.006, 0.0006, 0.02, 'i_jp_red', { color: 0xc8281a, bevel: false });
  },
  jp_omamori: (mb) => {
    mb.box(0, 0, 0, 0.032, 0.009, 0.046, S_BROCADE, { bevel: 0.003 });
    mb.push(); mb.translate(0, 0, 0.023); mb.rotateY(Math.PI / 4); mb.box(0, 0, 0, 0.0226, 0.009, 0.0226, S_BROCADE, { bevel: 0.002 }); mb.pop();
    mb.box(0, 0.0092, 0.004, 0.016, 0.0008, 0.024, 'i_jp_white', { color: 0xf0e0b0, bevel: false });
    mb.box(0, 0.0094, 0.004, 0.006, 0.0006, 0.014, 'i_jp_lacq', { bevel: false });
    torus(mb, 0, 0.005, -0.026, 0.006, 0.0018, 8, 3, 'i_jp_red', W(0xe8b830));
    rod(mb, -0.003, 0.005, -0.03, -0.006, 0.004, -0.052, 0.0015, 3, 'i_jp_red', W(0xe8b830)); rod(mb, 0.003, 0.005, -0.03, 0.007, 0.004, -0.05, 0.0015, 3, 'i_jp_red', W(0xe8b830));
  },
  jp_salt: (mb) => {
    mb.box(0, 0, 0, 0.07, 0.07, 0.045, 'i_jp_paper', { color: 0xf8f4ec, bevel: 0.003 });
    mb.box(0, 0.025, 0.0228, 0.06, 0.03, 0.001, 'i_jp_white', { color: 0x2a5aa8, bevel: false });
    mb.box(0, 0.035, 0.0232, 0.012, 0.012, 0.001, 'i_jp_white', { color: 0xffffff, bevel: false });
    mb.push(); mb.translate(0, 0.07, 0); mb.rotateX(0.2); mb.box(0, 0, 0.0, 0.07, 0.003, 0.045, 'i_jp_paper', { color: 0xe8e4dc, bevel: false }); mb.pop();
    mb.cylinder(0.02, 0.07, 0.01, 0.012, 0.012, 8, S_SALT, { rTop: 0.002 });
    for (let k = 0; k < 5; k++) mb.box(-0.025 + k * 0.012, 0.0, 0.03 + (k % 2) * 0.006, 0.003, 0.002, 0.003, S_SALT, { bevel: false });
  },
  jp_incense: (mb) => {
    mb.box(0.03, 0.0, 0, 0.05, 0.016, 0.034, 'i_jp_paper', { color: 0x6a3a8a, bevel: 0.002 });
    mb.box(0.03, 0.0162, 0, 0.03, 0.0008, 0.02, 'i_jp_white', { color: 0xe8c858, bevel: false });
    for (let k = 0; k < 9; k++) mb.cylinderX(-0.06, 0.004 + (k % 3) * 0.003, -0.008 + Math.floor(k / 3) * 0.006, 0.0016, 0.13, 4, S_LEAF, { color: 0x6a8a4a });
    mb.box(-0.02, 0.006, 0, 0.012, 0.014, 0.026, 'i_jp_paper', { color: 0xc83a2a, bevel: false });
  },
  jp_ema: (mb) => {
    mb.box(0, 0, 0, 0.1, 0.008, 0.07, S_CEDAR, { bevel: 0.002 });
    for (const sx of [-1, 1]) { mb.push(); mb.translate(sx * 0.038, 0, -0.035); mb.rotateY(sx * Math.PI / 4); mb.box(0, -0.0005, 0, 0.034, 0.009, 0.034, S_CEDAR, { bevel: 0.002 }); mb.pop(); }
    mb.box(0, 0.0082, 0.006, 0.05, 0.0006, 0.04, S_FOX, { fit: true, bevel: false });
    mb.box(0, 0.0082, -0.03, 0.006, 0.0006, 0.006, 'q_void', { color: 0x2a1a10, bevel: false });
    rod(mb, 0, 0.006, -0.03, -0.01, 0.006, -0.06, 0.0015, 3, 'i_jp_red'); rod(mb, 0, 0.006, -0.03, 0.012, 0.006, -0.058, 0.0015, 3, 'i_jp_red');
    for (let k = 0; k < 3; k++) mb.box(0.03, 0.0082, -0.005 + k * 0.012, 0.012, 0.0006, 0.002, 'i_jp_lacq', { bevel: false });
  },
  jp_omikuji: (mb) => {
    mb.box(0, 0, 0, 0.014, 0.008, 0.05, S_PAPER, { bevel: 0.001 });
    mb.box(0, 0.008, 0.0, 0.016, 0.004, 0.012, 'i_jp_white', { color: 0xf8f4ec, bevel: 0.001 });
    mb.box(0, 0.0081, 0.018, 0.006, 0.0006, 0.008, 'i_jp_red', { color: 0xc8281a, bevel: false });
    for (let k = 0; k < 3; k++) mb.box(0.002, 0.0081, -0.012 - k * 0.006, 0.006, 0.0006, 0.002, 'i_jp_lacq', { bevel: false });
  },
  jp_capsule: (mb) => {
    mb.sphere(0, 0.025, 0, 0.025, 12, 4, S_CAPS, { color: 0xe83a3a, sy: 0.98 });
    mb.cylinder(0, 0.024, 0, 0.0255, 0.003, 14, 'i_jp_white', { color: 0xc82a2a });
    mb.push(); mb.translate(0, 0.027, 0); mb.sphere(0, 0, 0, 0.0245, 12, 4, 'glass', { color: 0xf0f8ff, sy: 0.95 }); mb.pop();
    lump(mb, 0.002, 0.03, 0, 0.012, 0.01, 0.009, S_WHITE);
    mb.sphere(0.008, 0.036, 0.004, 0.005, 5, 3, S_FOX);
    mb.box(0, 0.047, 0.01, 0.01, 0.002, 0.006, 'i_jp_white', { color: 0xffffff, emissive: 0.4, bevel: false });
  },
  jp_fox_toy: (mb) => {
    lump(mb, 0, 0.012, 0, 0.012, 0.012, 0.017, S_WHITE);
    mb.sphere(0, 0.03, 0.012, 0.0095, 8, 5, S_WHITE);
    mb.push(); mb.translate(0, 0.028, 0.02); mb.rotateX(Math.PI / 2); mb.cylinder(0, 0, 0, 0.005, 0.01, 6, S_WHITE, { rTop: 0.0015 }); mb.pop();
    for (const x of [-0.005, 0.005]) { mb.cylinder(x, 0.036, 0.01, 0.0032, 0.009, 4, S_WHITE, { rTop: 0.0008 }); mb.box(x * 1.2, 0.032, 0.0205, 0.004, 0.001, 0.0005, 'i_jp_red', { bevel: false }); }
    mb.box(0, 0.02, 0.016, 0.014, 0.008, 0.003, 'i_jp_red', { bevel: false });
    rod(mb, -0.006, 0.026, 0.024, 0.008, 0.026, 0.024, 0.0012, 3, 'i_jp_brass');
    capsule(mb, 0, 0.012, -0.014, 0.006, 0.026, -0.026, 0.005, S_WHITE);
    mb.sphere(0.006, 0.027, -0.027, 0.004, 5, 3, 'i_jp_red', { color: 0xd83a2a });
    mb.box(0, 0, 0, 0.026, 0.003, 0.03, 'i_jp_white', { color: 0x3a8a3a, bevel: 0.001 });
  },
  jp_daruma: (mb) => {
    lump(mb, 0, 0.04, 0, 0.038, 0.04, 0.035, S_RED);
    mb.push(); mb.translate(0, 0.048, 0.022); mb.rotateX(-0.25); mb.sphere(0, 0, 0, 0.022, 10, 6, 'i_jp_white', { color: 0xf8f0e0, sy: 0.85 }); mb.pop();
    mb.box(0, 0.05, 0.039, 0.04, 0.03, 0.004, S_DARUMA, { fit: true, bevel: false });
    for (const x of [-0.009, 0.009]) { mb.sphere(x, 0.054, 0.04, 0.005, 6, 4, 'i_jp_white', { color: 0xffffff }); mb.sphere(x, 0.054, 0.0445, 0.0022, 4, 3, 'i_jp_lacq'); }
    for (const x of [-0.01, 0.01]) mb.box(x, 0.062, 0.041, 0.012, 0.004, 0.002, 'i_jp_lacq', { bevel: false });
    mb.box(0, 0.024, 0.034, 0.03, 0.012, 0.002, 'i_jp_brass', { color: 0xe8b830, bevel: false });
    for (const x of [-0.026, 0.026]) mb.box(x, 0.034, 0.024, 0.006, 0.03, 0.002, 'i_jp_brass', { color: 0xe8b830, bevel: false });
  },
  jp_maneki: (mb) => {
    mb.box(0, 0, 0, 0.07, 0.008, 0.06, 'i_jp_red', { color: 0xc83a2a, bevel: 0.002 });
    lump(mb, 0, 0.045, 0, 0.033, 0.038, 0.028, S_WHITE);
    mb.sphere(0, 0.095, 0.004, 0.028, 10, 7, S_WHITE);
    for (const x of [-0.016, 0.016]) { mb.cylinder(x, 0.115, 0.002, 0.009, 0.016, 4, S_WHITE, { rTop: 0.001 }); mb.cylinder(x, 0.117, 0.005, 0.005, 0.01, 4, 'i_jp_red', { color: 0xf08a9a, rTop: 0.001 }); }
    mb.box(0, 0.095, 0.031, 0.04, 0.04, 0.003, S_CAT, { fit: true, bevel: false });
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) mb.box(sx * 0.024, 0.088 + k * 0.006, 0.028, 0.014, 0.001, 0.001, 'i_jp_lacq', { bevel: false });
    mb.box(0, 0.072, 0.024, 0.04, 0.008, 0.012, 'i_jp_red', { color: 0xd83a2a, bevel: 0.002 });
    mb.sphere(0, 0.066, 0.03, 0.006, 6, 4, 'i_jp_brass', { color: 0xe8c040 });
    capsule(mb, 0.028, 0.08, 0.008, 0.034, 0.122, 0.014, 0.009, S_WHITE);
    mb.sphere(0.034, 0.127, 0.016, 0.01, 6, 4, S_WHITE);
    mb.box(-0.004, 0.032, 0.03, 0.032, 0.022, 0.004, 'i_jp_brass', { color: 0xe8c040, bevel: 0.003 });
    mb.box(-0.004, 0.034, 0.0325, 0.012, 0.012, 0.001, 'i_jp_lacq', { bevel: false });
    capsule(mb, -0.028, 0.03, 0.02, -0.02, 0.05, 0.026, 0.008, S_WHITE);
    for (const x of [-0.015, 0.015]) lump(mb, x, 0.012, 0.022, 0.01, 0.006, 0.01, S_WHITE);
    capsule(mb, -0.03, 0.012, -0.02, -0.034, 0.03, 0.006, 0.006, S_WHITE);
  },
  jp_geta: (mb) => {
    for (const x of [-0.03, 0.03]) {
      mb.box(x, 0.03, 0, 0.046, 0.013, 0.112, S_GETA, { bevel: 0.003 });
      for (const z of [-0.03, 0.03]) mb.box(x, 0.0, z, 0.044, 0.031, 0.012, S_GETA, { color: 0xb8905a, bevel: 0.002 });
      mb.sphere(x, 0.046, -0.038, 0.0035, 5, 3, 'i_jp_red', { color: 0xa81e1a });
      rod(mb, x, 0.045, -0.038, x - 0.019, 0.044, 0.012, 0.003, 4, 'i_jp_red', W(0xc82a22)); rod(mb, x, 0.045, -0.038, x + 0.019, 0.044, 0.012, 0.003, 4, 'i_jp_red', W(0xc82a22));
      for (const sx of [-1, 1]) mb.sphere(x + sx * 0.019, 0.043, 0.012, 0.003, 4, 3, 'i_jp_red', { color: 0xa81e1a });
      mb.box(x, 0.0432, 0.03, 0.03, 0.0006, 0.03, S_GETA, { color: 0x8a6a40, bevel: false });
    }
  },
  jp_menko: (mb) => {
    for (let k = 0; k < 4; k++) { mb.push(); mb.translate((k % 2) * 0.004, 0.001 + k * 0.0022, (k % 3) * 0.003); mb.rotateY(k * 0.25); mb.box(0, 0, 0, 0.05, 0.002, 0.05, S_MENKO, { fit: true, bevel: false, color: [0xffffff, 0xffd0d0, 0xd0e8ff, 0xffffff][k] }); mb.pop(); }
    mb.push(); mb.translate(0.03, 0.01, 0.02); mb.rotateY(0.8); mb.rotateZ(0.15); mb.cylinder(0, 0, 0, 0.022, 0.002, 14, S_MENKO, { color: 0xf8e8c0 }); mb.pop();
    torus(mb, 0.003, 0.006, 0.002, 0.026, 0.0018, 12, 3, 'i_jp_red', W(0xe8a030));
  },
  jp_kendama: (mb) => {
    mb.cylinderX(-0.05, 0.015, 0, 0.008, 0.1, 8, S_CEDAR);
    mb.cylinderX(-0.024, 0.015, 0, 0.019, 0.05, 10, S_CEDAR, { color: 0xd8b080 });
    for (const x of [-0.048, 0.0]) mb.cylinderX(x, 0.015, 0, 0.016, 0.006, 10, S_CEDAR, { color: 0xb88a5a });
    mb.cylinderX(-0.1, 0.015, 0, 0.012, 0.006, 10, S_CEDAR, { color: 0xb88a5a });
    mb.sphere(0.07, 0.022, 0.02, 0.022, 12, 8, S_RED, { color: 0xd8301e });
    mb.sphere(0.064, 0.03, 0.03, 0.005, 5, 3, 'i_jp_white', { color: 0xffffff, emissive: 0.3 });
    mb.cylinder(0.07, 0.0, 0.02, 0.004, 0.002, 6, 'q_void', { color: 0x1a0a08 });
    rod(mb, -0.03, 0.015, 0.0, 0.0, 0.004, 0.03, 0.0012, 3, 'i_jp_white'); rod(mb, 0.0, 0.004, 0.03, 0.05, 0.006, 0.03, 0.0012, 3, 'i_jp_white'); rod(mb, 0.05, 0.006, 0.03, 0.068, 0.012, 0.022, 0.0012, 3, 'i_jp_white');
  },
  jp_letter: (mb) => {
    mb.box(0, 0, 0, 0.08, 0.004, 0.05, S_LETTER, { fit: true, bevel: false });
    mb.box(0.026, 0.0041, -0.012, 0.016, 0.0008, 0.02, 'i_jp_white', { color: 0xe8f0e8, bevel: false });
    mb.box(0.026, 0.0045, -0.012, 0.012, 0.0006, 0.016, 'i_jp_red', { color: 0x3a8a5a, bevel: false });
    mb.cylinder(0.022, 0.005, -0.008, 0.009, 0.0004, 12, 'i_jp_lacq', { color: 0x6a6a6a });
    mb.cylinder(0, 0.0045, 0.012, 0.007, 0.0016, 10, 'i_jp_red', { color: 0xa81e1a });
  },
  jp_gohei: (mb) => {
    // the purification wand: a cedar rod with a split top, the zigzag paper streamers folded down both sides
    mb.cylinderX(-0.22, 0.008, 0, 0.0075, 0.44, 8, S_CEDAR);
    mb.cylinderX(-0.225, 0.008, 0, 0.0085, 0.01, 8, S_CEDAR, W(0xa87a4a));
    mb.box(0.225, 0.008, 0, 0.02, 0.01, 0.004, S_CEDAR, { bevel: false });
    for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) mb.box(0.23 + (k % 2) * 0.012 + k * 0.014, 0.004, sz * (0.012 + k * 0.004), 0.016, 0.002, 0.012, S_WHITE, { bevel: false, color: k % 2 ? 0xf4f0e4 : 0xffffff });
    rod(mb, 0.205, 0.008, -0.008, 0.205, 0.008, 0.008, 0.002, 3, 'i_jp_red', W(0xd8c890));
  },
  jp_bamboo_stick: (mb) => {
    // a length of dry bamboo: the culm in segments with raised node rings, a cut end showing the hollow, a twig stub
    for (let k = 0; k < 4; k++) { mb.cylinderX(-0.4 + k * 0.2 + 0.1, 0.012, 0, 0.012 - k * 0.0006, 0.196, 8, S_LEAF, { color: 0xc8c070 }); mb.cylinderX(-0.4 + k * 0.2, 0.012, 0, 0.0135, 0.008, 8, S_LEAF, { color: 0xa8a050 }); }
    mb.cylinderX(0.4, 0.012, 0, 0.0135, 0.006, 8, S_LEAF, { color: 0xa8a050 });
    mb.cylinderX(-0.401, 0.012, 0, 0.008, 0.002, 8, 'q_void', { color: 0x3a3418 });
    rod(mb, -0.2, 0.014, 0.004, -0.17, 0.016, 0.03, 0.002, 3, S_LEAF, W(0xa8a050));
  },
  jp_azuki: (mb) => {
    // a tied cloth sack of azuki beans, the neck gathered with string, a few red beans spilled out
    lump(mb, 0, 0.03, 0, 0.04, 0.03, 0.035, 'i_jp_white', { color: 0xd8c8a8 });
    mb.cylinder(0, 0.056, 0, 0.014, 0.012, 8, 'i_jp_white', { color: 0xc8b898, rTop: 0.01 });
    torus(mb, 0, 0.058, 0, 0.013, 0.002, 8, 3, 'i_jp_red', W(0xc83a2a));
    for (let k = 0; k < 6; k++) { const a = k * 1.05; mb.push(); mb.translate(Math.cos(a) * 0.013, 0.07, Math.sin(a) * 0.013); mb.rotateZ(Math.cos(a) * 0.6); mb.rotateX(-Math.sin(a) * 0.6); mb.box(0, -0.004, 0, 0.008, 0.012, 0.004, 'i_jp_white', { color: 0xd8c8a8, bevel: false }); mb.pop(); }
    for (let k = 0; k < 7; k++) mb.sphere(0.03 + (k % 3) * 0.008, 0.003, 0.02 + Math.floor(k / 3) * 0.007, 0.004, 5, 3, S_AZUKI, { sy: 0.7 });
    mb.box(0, 0.03, 0.034, 0.03, 0.02, 0.001, 'i_jp_white', { color: 0xc83a2a, bevel: false });
  },
  jp_fox_mask: (mb) => {
    // a festival fox mask lying face up: white lacquer, the pointed snout with a black nose, tall ears lined in red,
    // red and gold brush markings, the cord ties
    lump(mb, 0, 0.018, 0, 0.048, 0.018, 0.055, S_WHITE);
    mb.push(); mb.translate(0, 0.022, 0.05); mb.rotateX(Math.PI / 2 - 0.25); mb.cylinder(0, 0, 0, 0.018, 0.04, 8, S_WHITE, { rTop: 0.006 }); mb.pop();
    mb.sphere(0, 0.03, 0.09, 0.006, 5, 3, 'i_jp_lacq');
    for (const x of [-0.033, 0.033]) { mb.push(); mb.translate(x, 0.02, -0.048); mb.rotateX(-1.2); mb.cylinder(0, 0, 0, 0.013, 0.035, 4, S_WHITE, { rTop: 0.002 }); mb.cylinder(0, 0.003, 0.003, 0.008, 0.026, 4, 'i_jp_red', { color: 0xd83a2a, rTop: 0.001 }); mb.pop(); }
    for (const x of [-0.02, 0.02]) { mb.box(x, 0.0365, 0.01, 0.018, 0.001, 0.005, 'i_jp_red', { color: 0xd83a2a, bevel: false }); mb.box(x, 0.0368, 0.01, 0.01, 0.001, 0.0025, 'i_jp_lacq', { bevel: false }); }
    mb.box(0, 0.0368, -0.022, 0.008, 0.001, 0.012, 'i_jp_brass', { color: 0xe8b830, bevel: false });
    for (const x of [-0.012, 0.012]) mb.box(x, 0.034, 0.045, 0.004, 0.001, 0.016, 'i_jp_red', { color: 0xd83a2a, bevel: false });
    for (const sx of [-1, 1]) rod(mb, sx * 0.048, 0.014, 0, sx * 0.075, 0.003, -0.02, 0.0018, 3, 'i_jp_red', W(0xd83a2a));
  },
};
for (const [k, fn] of Object.entries(REMODEL)) { const d = itemDef(k); if (d.model) d.model = fn; }
