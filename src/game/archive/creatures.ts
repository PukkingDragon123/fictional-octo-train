// THE CREATURE CELLS (round 40): one dark room of the Archive for every inhabitant a unit can really meet. A row is
//   [species key, name, threat, its weakness (the third photograph writes it down), extra?]
// extra: `also` species counted as the same animal (its young, its nest), `keys` what the finished file gives (suit
// designs). Everything a page says besides its weakness is read from the species itself (scan class, notes, rule).
// Pure data: scripts/archivecheck.mjs reads it in node and holds it against the species registry.
export interface CreatureExtra { also?: string[]; keys?: string[] }
export type CreatureRow = [key: string, title: string, threat: number, weak: string, extra?: CreatureExtra];

/** the key every procedural species (wild_<level>_<n>) files under */
export const WILD = 'wild';

export const CREATURE_ROWS: CreatureRow[] = [
  // ---- Level 0 and the rooms round it
  ['mulcher', 'Mulcher', 1, 'Alone it only runs. Never let three meet.', { also: ['mulcher_ball', 'mulcher_clutch'] }],
  ['hum_possum', 'Hum Possum', 0, 'All bluff: walk at it and it drops.'],
  ['lamplighter', 'Lamplighter', 0, 'Its lamp goes out before trouble comes.'],
  ['lumenmoth', 'Lumenmoth', 0, 'Open flame scatters them.', { keys: ['dsn_back_wings'] }],
  ['paper_grazer', 'Wallpaper Grazer', 0, 'Its clean stripe always leads back.'],
  ['carpet_grub', 'Carpet Grub', 0, 'Blind. It follows the smell of paper.'],
  ['seated', 'The Seated', 0, 'Answer, and it lets you by.'],
  ['still_life', 'Still Life', 2, 'It tires. Wait for it to sit.'],
  ['mimic', 'Mimic', 3, 'It never breathes while you look. Hit first.', { also: ['mimic_young', 'mimic_clutch'] }],
  ['hollow', 'Hollow', 2, 'Keep the lamp on the floor.'],
  ['hermit', 'Partition Hermit', 1, 'One step back from its corner ends it.'],
  ['stilt_gull', 'Stilt Gull', 3, 'Its knees. It cannot rise from the floor.', { also: ['gull_nest'] }],
  ['whip_rat', 'Whip Rat', 4, 'Light in its eyes.'],
  ['stalker', 'Stalker', 4, 'Stare. It cannot copy a unit that stands still.', { keys: ['dsn_back_cable'] }],
  ['strider', 'Strider', 5, 'It sees movement. Freeze, and it folds away.'],
  ['driller', 'Driller', 4, 'Sneak. It is blind above the slab.'],
  [WILD, 'Wildlife', 2, 'Hungry things follow food. Throw some.'],
  // ---- the house, the shops, the school
  ['pale_hen', 'Pallid Hen', 0, 'Cress in an open hand.'],
  ['plushkin', 'Plushkin', 0, 'Three sweets and it is yours.'],
  ['tallow_pigeon', 'Tallow Pigeon', 0, 'It melts. Keep the fire small.'],
  ['timmy', 'Timmy', 4, 'Walk away slowly. Never make it a game.'],
  ['battering_hare', 'Battering Hare', 4, 'It cannot turn. Put a wall behind you.', { keys: ['dsn_hat_antlers'] }],
  ['gaunt_wolf', 'Gaunt Wolf', 5, 'It hunts blood. Stitch before you run.', { keys: ['dsn_face_muzzle'] }],
  // ---- the wet levels
  ['balloon_puffer', 'Balloon Puffer', 1, 'Burst it from across the water.'],
  ['gulper_tadpole', 'Gulper Tadpole', 1, 'They never leave the water.'],
  ['gulper', 'Gulper', 4, 'It strikes once. Bait the edge.', { keys: ['dsn_back_tank'] }],
  ['frog_piranha', 'Frog Piranha', 2, 'Out of the water it has a minute.'],
  ['sea_worm', 'Sea Worm', 2, 'Drop the whale meat and go round.'],
  ['lifeguard', 'The Lifeguard', 4, 'It cannot stand in the shallows.'],
  ['mold_sponge', 'Mold Sponge', 3, 'Cut it from above, out of its breath.', { keys: ['dsn_face_resp'] }],
  ['dp_fish_school', 'Mutant Fish', 2, 'Hurt one and the ball breaks.'],
  ['dp_dolphin', 'The Dolphin', 4, 'Keep it in the lamp and it circles for ever.'],
  ['dp_angler', 'The Angler', 5, 'Her lure is soft. Cut it and she is blind.', { also: ['dp_angler_male'] }],
  // ---- under everything
  ['spore_rat', 'Spore Rat', 2, 'They burst. One stone each.'],
  ['bacteria_mass', 'Bacteria Mass', 3, 'Feed it the dead and it forgets you.'],
  ['parasite_salamander', 'Parasite Salamander', 3, 'Keep moving. It only boards the still.', { also: ['salamander_larva'] }],
  ['land_jelly', 'Land Jellyfish', 3, 'Look up. It falls straight.'],
  ['fungus_mind', 'Fungus Mind', 4, 'Cut the cords, not the mind.', { also: ['fungus_node'] }],
  ['ringer', 'Ringer', 1, 'Answer it and it goes quiet.'],
  ['token_whelk', 'Token Whelk', 1, 'It is only ever a shop.'],
  ['stile_mantis', 'Stile Mantis', 3, 'One token, and it bows.'],
  ['worm_train', 'Worm Train', 5, 'It never leaves the rail.', { also: ['worm_larva', 'worm_egg'] }],
  ['king_in_yellow', 'The King in Yellow', 5, 'Look at the floor. Say nothing.', { keys: ['dsn_hat_halo'] }],
  // ---- the thin dimensions
  ['bubble_rabbit', 'Bubble Rabbit', 0, 'From behind, and slowly.'],
  ['bubble_mite', 'Bubble Mite', 2, 'Stand still. It drifts to motion.'],
  ['bumble_bee', 'Giant Bumble Bee', 0, 'Flowers in hand, it follows you home.'],
  ['gummy_bear', 'Gummy Bear', 3, 'Cold makes it brittle.'],
  ['bee_keeper', 'Bee Keeper', 2, 'Leave it a way out.'],
  ['queen_bee', 'Queen Bee', 3, 'She is never alone. Smoke the comb.'],
  ['moon_calf', 'Moon Calf', 0, 'Where they graze, nothing leaps.'],
  ['moon_wisp', 'Moon Wisp', 2, 'Lamp off, and it loses you.'],
  ['moon_strider', 'Moon Strider', 4, 'Once it has leapt it cannot steer.'],
  ['chess_pawn', 'Boxwood Pawn', 2, 'Stand square in front of it.'],
  ['chess_knight', 'Knight', 3, 'Touch it: it cannot land beside itself.'],
  ['chess_bishop', 'Bishop', 3, 'Stand on the other colour.'],
  ['chess_rook', 'Rook', 3, 'Stand on its diagonal.'],
  ['chess_clock', 'Flagfall', 3, 'Step off before the hand drops.'],
  ['chess_case', 'Folding Board', 3, 'It moves two squares. Stand one away.'],
  // ---- the playground
  ['pg_doodlewump', 'Doodlewump', 3, 'Change the channel.'],
  ['pg_lefty', 'Lefty', 3, 'It only reaches so far.'],
  ['pg_petula', 'Petula', 4, 'Look at her and she stays small.'],
  ['pg_counto', 'COUNT-O', 4, 'Hide before ten. It never checks twice.'],
  ['pg_dooley', 'Dooley Duckbill', 4, 'Clap. The show ends sooner.', { keys: ['dsn_eyes_cinema'] }],
  // ---- the Halcyon
  ['ht_mannequin', 'The Guest', 1, 'Fetch what it asks for.'],
  ['lobby_boy', 'The Lobby Boy', 4, 'Be in your own room, door shut.'],
  ['unclaimed', 'The Unclaimed', 4, 'It is too tall for a doorway.'],
  ['ht_manager', 'The Manager', 5, 'Keep her four rules.'],
  // ---- Kisaragi
  ['yk_chochin', 'Chochin-obake', 2, 'Relight the lamp and it folds.'],
  ['yk_kasa', 'Kasa-obake', 2, 'Never strike the umbrella.'],
  ['yk_betobeto', 'Betobeto-san', 2, 'Step aside. Let it go ahead.'],
  ['yk_zori', 'Bake-zori', 0, 'It only sings. Give it its pair.'],
  ['yk_akaname', 'Akaname', 0, 'It comes for dirt. Clean, and it goes.'],
  ['yk_momen', 'Ittan-momen', 1, 'Cloth burns. Show it a flame.'],
  ['yk_mokumoku', 'Mokumokuren', 0, 'Paper over the holes.'],
  ['yk_kappa', 'The Kappa', 4, 'Bow. The water leaves its head.'],
  ['yk_tsurube', 'Tsurube-otoshi', 4, 'Pass under the camphor without stopping.'],
  ['yk_kitsune', 'The Fox Wedding', 3, 'Shut the door and do not watch.'],
  ['yk_kuchisake', 'The Woman in the Mask', 5, 'Tell her she is average.'],
];
