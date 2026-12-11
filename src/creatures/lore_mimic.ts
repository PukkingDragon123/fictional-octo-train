// The Mimic and its clutch (src/creatures/species/mimic.ts): field codex entries (src/creatures/lore.ts spreads them
// into INHABITANTS). Data only.
import type { InhabitantLore } from './lore';

export const MIMIC_INHABITANTS: InhabitantLore[] = [
  {
    id: 'mimic', name: 'The Mimic', rank: 'envy', class: 'Mimic', danger: 6,
    summary: 'A thing that is a piece of furniture until you are close enough to touch it: a wooden chair, a cabinet, a packing crate, a floor lamp, even a brass key lying on the floor. Then it opens. The crate\'s lid is a jaw, the cabinet\'s doors are two, the chair\'s seat folds back off a mouth lined with teeth, the lampshade peels open into a lamprey\'s ring of them round a burning eye. A long tongue, wet pink flesh, too many legs.',
    biology: 'The disguise is not paint over flesh but the flesh itself, grown hard and grained: the wood is keratin laid down in layers like a fingernail, the brass a mineral crust, the fabric of a shade a membrane with the weave grown into it. Under it is a single muscular gut that is all mouth: the lining of a crate, the back of a cabinet, the inside of a lamp. It breathes very slowly, a breath a minute, and the whole piece rises and settles with it. Its legs fold flat into the joints of whatever it is (the chair walks on its own legs). Every individual the Institute has opened was female, and every one was carrying.',
    behaviour: 'It goes where furniture goes, against a wall, and waits. It does not hunt: it is found. Touch it (open the cabinet, sit on the chair, pick up the key) and it opens and bites; stand beside it long enough and it opens anyway. Out, it is quick for a few seconds and then loses interest, walks back to a wall and folds itself up again. It lays its eggs where things are kept: a clutch of them in a cabinet, a crate, a wardrobe, a drawer, in a nest of whatever it found in there. Left alone, a clutch hatches. The hatchlings take the shape of the smallest things in the room: keys.',
    habitat: 'Furnished levels: houses, offices, hotels, schools, the mall, the lab, anywhere with rooms full of things. Against walls, in corners, beside doors.',
    lore: 'Its tells, from the field notes: it breathes; its shadow is the wrong shape, and has legs; it is too clean, the one thing in the room without dust on it; and up close, something wet moves inside it. Dr. Calder: "If the chair is the only thing in the room nobody has sat on in thirty years, do not be the first. Check the cabinets before you put your hand in. And if you find eggs in one, burn them or bring me one. Do not leave them." Rank ENVY: it wants to be what is in the room with you.',
    harvest: [
      { item: 'sample_mimic_egg', how: 'Lift an egg out of a clutch before you crush the rest. Keep it in the jar.' },
      { item: 'meat_raw', how: 'Cut meat from the gut lining behind the jaw.' },
    ],
  },
  {
    id: 'mimic_clutch', name: 'Mimic Clutch', rank: 'gluttony', class: 'Mimic', danger: 2,
    summary: 'Seven or so eggs the size of a fist in a nest of shredded stuffing, paper and lint at the back of a cabinet or a crate: grey-pink, veined, translucent enough to see something curled inside, strung to the wood above with slime.',
    biology: 'Laid in a batch and glued in with a slime that sets like wax. The shells are soft and warm and move. Each holds one hatchling already furred in brass: a key, the first shape it ever takes.',
    behaviour: 'It does nothing at all until it hatches. Opened to the air, it hatches sooner. Three or so of the hatchlings come out of a clutch; they scatter and lie still on the floor among everything else in the room, and grow.',
    habitat: 'Inside cabinets, wardrobes, crates, trunks, lockers, desks and drawers in the Mimic\'s levels.',
    lore: 'The lab pays for an egg, intact, in a jar. Crush the rest. Dr. Calder: "Burn them. I mean it. Except one."',
    harvest: [{ item: 'sample_mimic_egg', how: 'Take one before you crush it.' }],
  },
  {
    id: 'mimic_young', name: 'Mimic Hatchling', rank: 'envy', class: 'Mimic', danger: 2,
    summary: 'A brass key on the floor, a little too bright, that is a Mimic out of the egg. Pick it up, step on it or hurt it and the bow splits into a toothed jaw and six thin legs come out from under the shaft.',
    biology: 'The key is the first shape it ever takes, already grown in the egg: a brass-coloured crust over a soft body, a pair of tiny eyes in the bow, a mouth where the ring would be.',
    behaviour: 'It bites at ankles for a few seconds, then scuttles off a little way and lies still again, a key among the other things on the floor. In time it grows into the furniture.',
    habitat: 'Wherever a clutch hatched: on the floor of the room, near the cabinet or crate it came out of.',
    lore: 'Field note: "Count the keys. If there are more keys than there were, leave the keys alone."',
    harvest: [{ item: 'meat_raw', how: 'There is hardly anything on one.' }],
  },
];
