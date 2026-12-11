// The Deep's inhabitants (round 35: src/world/gen/z_deep.ts, z_deepend.ts; src/creatures/species/dp_deep.ts).
// Field codex entries (src/creatures/lore.ts spreads them into INHABITANTS). Data only.
import type { InhabitantLore } from './lore';

export const DEEP_INHABITANTS: InhabitantLore[] = [
  {
    id: 'mold_sponge', name: 'Mold Sponge', rank: 'sloth', class: 'Fungus', danger: 5,
    summary: 'A colony the size of an armchair on the bottom of the deep water: lumpy porous lobes of ochre and bruise-green felt, barrel chimneys standing up out of it rimmed with fuzz, a crop of pinhead spore stalks, pale threads creeping out over the tile round its foot.',
    biology: 'A mold that has grown into the habit of a sponge. The pores and chimneys are real: it pumps water through itself and strains it, as a sponge does, but what it keeps it digests, and what touches the felt it digests too. The chimneys are also its fruiting bodies. Clenched, they throw a cloud of spores into the water that gets in through the mouth, the nose and the eyes and starts to grow there.',
    behaviour: 'It never moves. It grows, slowly, and every minute or two a colony that has grown big enough buds another a few metres off. Swim close and the chimneys clench and puff; stay in the cloud and it eats you from the inside. Touch it and it burns.',
    habitat: 'The Deep, and the bottom of the Deep End.',
    lore: 'The Institute\'s dive log, one line: "Mask on near the sponges. ALWAYS." Dr. Calder: "Do not try to kill it with your hands. Burn it from the deck, or leave it." Rank SLOTH: it will not come to you. It does not need to.',
    harvest: [],
  },
  {
    id: 'dp_fish_school', name: 'Mutant Fish', rank: 'gluttony', class: 'Fauna', danger: 3,
    summary: 'A school of fourteen pale, deep-bodied fish, white as boiled fish with a silver sheen and a blush at the gills, translucent fins, three or four eyes each in the wrong places, and a soft human mouth with a row of square human teeth.',
    biology: 'A cyprinid line gone wrong in the Deep\'s water: the extra eyes see, the teeth are real dentition with roots, and the fish are always hungry. They school tightly, turning together, and share their alarm instantly: one fish hurt and the whole ball flies apart.',
    behaviour: 'They mill in a ball in open water and swarm anything that swims, nibbling hands, feet and face. Hit the ball once and they scatter for a few seconds, then come back. The Dolphin eats them.',
    habitat: 'The Deep; the Deep End\'s pool.',
    lore: 'A note in a drowned locker: "they smile when they bite." Rank GLUTTONY: feeders, dangerous mostly to the careless.',
    harvest: [],
  },
  {
    id: 'dp_dolphin', name: 'The Dolphin', rank: 'wrath', class: 'Fauna', danger: 7,
    summary: 'Three metres of grey dolphin gone wrong: rake scars all over it from the teeth of its own kind, patches of raw pink where the skin has been bitten away, a flank torn open on its ribs, a notched dorsal fin, a long grin full of crowded human teeth, human eyes with lids, a blowhole that puckers like lips.',
    biology: 'A delphinid, and clever the way dolphins are clever: it echolocates (you hear it clicking, counting you), it learns, and it plans. Something in the Deep made it a cannibal: it eats fish, and the dead, and other dolphins, and the scars on it are where they ate it back. Its larder is a grotto full of bones in the north-east of the Deep.',
    behaviour: 'It hunts tactically. It circles out of your lamp, working round to your back, and comes in when you turn away or when your air is low: one bite, and it breaks away to circle again. Keep turning to face it with a light on it and it veers off. Badly hurt, it goes back to its larder to heal. With nothing to hunt, it eats the fish.',
    habitat: 'The Deep.',
    lore: 'The dive log: "It waits for the tank to get light." Dr. Calder: "Dolphins have names for each other. I would very much like not to know what it calls you." Rank WRATH: a predator. It will kill you if you let it.',
    harvest: [{ item: 'dolphin_tooth', how: 'Pull the teeth from its jaws. There are always more behind them.' }],
  },
  {
    id: 'dp_angler', name: 'The Angler', rank: 'lust', class: 'Fauna', danger: 9,
    summary: 'Five metres of velvet black-brown globe, warty and pricked with dim blue photophores, a jutting jaw of glassy needle teeth that opens wider than the body, tiny milky eyes, ragged fins, and a rod arching off her brow with the lure at the end: a bulb of cold blue light trailing filaments. Five dwarf males hang off her flanks and belly, fused to her by their mouths.',
    biology: 'A ceratioid anglerfish, a female, grown enormous. The males found her in the dark and bit on, and their bodies grew into hers until they shared her blood: one still has its eyes, one is only a sac with fins. The lure is a gland full of glowing bacteria and it keeps glowing after it is cut off. Her mouth is a suction trap: when it opens, the water goes in, and whatever is in the water.',
    behaviour: 'She sits in the deepest part of the dark bowl with the lure dancing in front of her mouth and lunges at whatever comes within a few metres of the light. After a lunge her jaw stays shut and she is slow for a few seconds: hit her then, or swim past her to the Outfall. Hurt her and the males tear free of her and come at you.',
    habitat: 'The Deep: the bowl in front of the Outfall.',
    lore: 'The dive log, last entry: "Do not go to the light. Do not go to the light. The way out is behind her." R&D will pay a great deal for the lure. Rank LUST: the lure and the lured.',
    harvest: [{ item: 'angler_esca', how: 'The lure comes free when she dies. It is still glowing.' }],
  },
  {
    id: 'dp_angler_male', name: 'Angler Male', rank: 'gluttony', class: 'Fauna', danger: 2,
    summary: 'A little grey anglerfish the length of a forearm, its mouth a raw pink ring where it was fused to the Angler.',
    biology: 'A dwarf male. It found her once and bit on for good. Torn off her, it bites the next thing it finds and tries to hold on.',
    behaviour: 'It swims straight at the nearest unit and bites. One or two hits kill it.',
    habitat: 'The Deep, once the Angler is hurt.',
    lore: 'Dr. Calder: "They are looking for someone to belong to."',
    harvest: [],
  },
];
