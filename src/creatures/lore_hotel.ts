// The Halcyon's inhabitants (src/world/gen/z_hotel.ts; src/creatures/species/unclaimed.ts, ht_manager.ts,
// lobby_boy.ts, ht_mannequin.ts).
// Field codex entry (src/creatures/lore.ts spreads it into INHABITANTS). Data only.
import type { InhabitantLore } from './lore';

export const HOTEL_INHABITANTS: InhabitantLore[] = [
  {
    id: 'unclaimed', name: 'The Unclaimed', rank: 'greed', class: 'Mimic', danger: 6,
    summary: 'A teetering tower of old luggage carried on six long jointed legs: a steamer trunk at the bottom whose lid is a mouth, a suitcase, a carpet bag, a vanity case and a hatbox on top with a brass service bell on its lid, every case strapped to the next, luggage tags fluttering. One long arm in three joints ends in a brass luggage hook.',
    biology: 'Not a collector of luggage but luggage grown into an animal, or an animal that has grown into the shape of what it keeps. The cases are its body segments, each a hollow of leather and silk lining over a soft wall that breathes; the straps are tendons. The bottom trunk holds the gut and a wound coil of brass-coloured gristle that ticks steadily, the organ the Institute calls the ticker. Its legs are thin and sinewy, knees high like a harvestman\'s, and they carry the stack swaying: the whole tower whips and sways when it starts, stops and turns. The arm folds flat against the stack and reaches more than two metres.',
    behaviour: 'It walks the corridor ring of the third floor in one direction, the way a clock goes, and rings the bell on its hatbox at every corner: you can always hear where it is. It sees a long way down a straight corridor and charges anything it sees there, fast on the straight, but it cannot take a corner at speed: the stack swings out and it has to stop and brace. It is too tall for the room doors and never comes in. If it saw or heard a unit go into a room, it goes to that door and knocks three times, and then the arm comes in through the doorway and hooks whatever is within reach of it. It waits at the door a while, rattling the handle, and goes back to its round.',
    habitat: 'The Halcyon, third floor: the corridor ring, never the rooms.',
    lore: 'The card on every pillow: "Housekeeping will knock three times. It is not necessary to answer." The night porter\'s book: "Corners. Always make for a corner." Dr. Calder: "It is keeping everybody\'s luggage for them. It will keep yours. Stay off the carpet when you hear the bell, and when it knocks, go and sit in the bath." Rank GREED: a keeper. Learn the door and it is a nuisance; meet it on a straight and it is a killer.',
    harvest: [
      { item: 'unc_ticker', how: 'Cut the ticking organ out of the bottom trunk. R&D pays a great deal for it.' },
      { item: 'unc_hook', how: 'Unscrew the brass hook from the end of its arm.' },
      { item: 'unc_tag', how: 'Tear the luggage tags off its cases. Read the names.' },
      { item: 'unc_strap', how: 'Cut the straps that hold it together.' },
      { item: 'unc_lining', how: 'Peel the silk lining out of the cases.' },
    ],
  },
  {
    id: 'ht_manager', name: 'The Manager', rank: 'gluttony', class: 'Remnant', danger: 9,
    summary: 'A grandmother sixteen metres tall, gone to fat far past what a body should carry: a quilted rose housecoat over a hanging belly, a gingham apron, support stockings, fuzzy slippers, pink and blue curlers under a hairnet. The face is not a face: smooth yellowed wax, no nose, two real wet eyes with the lids drawn back off them, veined, never blinking, never quite looking at you (the right one has come out and hangs on its optic nerve, still looking), and a maw from jowl to jowl, the jaw hanging open, too many teeth in two crooked rows, spit strung across it. Three arms: the third comes out of her bosom and holds the house rules.',
    biology: 'There is no body to find when she is gone. She comes up out of the floor, out of a wall, out of a bed or a sofa, out of the air: the room round her bends and runs like warm wax, the plaster sags and drips, the carpet ripples, and it all sets again after her. The Institute\'s reading is that she is the third floor: the building\'s fabric organised into the shape of the woman who ran it. Under the ceilings she stoops. Her jaw unhinges to the breastbone. Nothing that goes into it is recovered.',
    behaviour: 'She checks every guest in: a room, its brass key, and four rules on an enamel card. In your room by night. Never run in her halls. Never open your door after dark. Out of the pool when the bell goes. Break a rule and she comes up out of the nearest wall to warn you. Break a second and she comes up behind you, takes you in three hands and eats you, awake. She keeps the hours with the dinner chime, the night bell and the lift\'s morning ding.',
    habitat: 'The Halcyon, third floor. Every floor, wall and piece of furniture of it.',
    lore: 'The card on the wall of every room has four pictures and no words. The night porter\'s book: "Madam does not like running." Dr. Calder: "She gave you a key. Use it, and keep to her rules, and she is the safest thing on that floor." Rank GLUTTONY: the house eats.',
    harvest: [],
  },
  {
    id: 'lobby_boy', name: 'The Lobby Boy', rank: 'envy', class: 'Remnant', danger: 7,
    summary: 'A tall, thin boy in a red bellhop\'s jacket with two rows of brass buttons, black trousers, white gloves and a pillbox hat with a gold band. His head lies over on one shoulder. He grins all the time.',
    biology: 'Human-shaped and very nearly human. He does not breathe hard when he runs. The grin is fixed: the muscles of the face behind it move, the mouth does not.',
    behaviour: 'He comes up in the lift when the night bell goes and walks the corridor ring until morning, slowly, knocking on doors. If you are in your own room with the door shut he knocks at it, says goodnight through it, and goes on. If you are anywhere else, he runs at you with his arms out, holds you, and the Manager comes for you. Later in the night the house tells him where you are.',
    habitat: 'The Halcyon, third floor, at night.',
    lore: 'Staff list, 1961: "Night porter. Wants to be a guest." Rank ENVY.',
    harvest: [],
  },
  {
    id: 'ht_mannequin', name: 'The Guest', rank: 'sloth', class: 'Object', danger: 1,
    summary: 'A display mannequin in moulded plastic, standing at the gallery windows over the courtyard, dressed in somebody\'s clothes. The clothes are different every time a unit comes.',
    biology: 'Plastic with seams at the wrists, the elbows, the neck and the waist. No face painted on the moulding. It is light enough to lift and nobody has managed to.',
    behaviour: 'It does not move while it is watched. Turn away and it has moved along the windows and into another pose. It turns its head to follow you in hard clicks. It wants things fetched (ice, a towel from the pool, soap, a key) and the Institute counts every errand.',
    habitat: 'The Halcyon, third floor: the Courtyard Gallery.',
    lore: 'Housekeeping\'s note: "Long stay. Room not assigned. Do not move it, it will not stay moved." Rank SLOTH.',
    harvest: [],
  },
];
