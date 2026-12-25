// THE CREATURE CELLS (round 40): one dark room of the Archive for every inhabitant a unit can really meet. A row is
//   [species key, name, threat, its weakness (the third photograph writes it down), linked cells, extra?]
// extra: `also` species counted as the same animal (its young, its nest), `keys` what the finished file gives (suit
// designs). Everything a page says besides its weakness is read from the species itself (scan class, notes, rule).
// Pure data: scripts/archivecheck.mjs reads it in node and holds it against the species registry.
export interface CreatureExtra { also?: string[]; keys?: string[] }
export type CreatureRow = [key: string, title: string, threat: number, weak: string, links: string, extra?: CreatureExtra];

/** the key every procedural species (wild_<level>_<n>) files under */
export const WILD = 'wild';

export const CREATURE_ROWS: CreatureRow[] = [
  // ---- Level 0 and the rooms round it
  ['mulcher', 'Mulcher', 1, 'Alone it only runs. Never let three meet.', 'q_print edge_work hum_possum', { also: ['mulcher_ball', 'mulcher_clutch'] }],
  ['hum_possum', 'Hum Possum', 0, 'All bluff: walk at it and it drops.', 'q_print lamplighter'],
  ['lamplighter', 'Lamplighter', 0, 'Its lamp goes out before trouble comes.', 'keen_eye lumenmoth'],
  ['lumenmoth', 'Lumenmoth', 0, 'Open flame scatters them.', 'senses still_life', { keys: ['dsn_back_wings'] }],
  ['paper_grazer', 'Wallpaper Grazer', 0, 'Its clean stripe always leads back.', 'survey_echo carpet_grub'],
  ['carpet_grub', 'Carpet Grub', 0, 'Blind. It follows the smell of paper.', 'livestock'],
  ['seated', 'The Seated', 0, 'Answer, and it lets you by.', 'q_stitch still_life'],
  ['still_life', 'Still Life', 2, 'It tires. Wait for it to sit.', 'museum'],
  ['mimic', 'Mimic', 3, 'It never breathes while you look. Hit first.', 'q_locks blade', { also: ['mimic_young', 'mimic_clutch'] }],
  ['hollow', 'Hollow', 2, 'Keep the lamp on the floor.', 'senses q_night'],
  ['hermit', 'Partition Hermit', 1, 'One step back from its corner ends it.', 'hatch stalker'],
  ['stilt_gull', 'Stilt Gull', 3, 'Its knees. It cannot rise from the floor.', 'thrower q_map', { also: ['gull_nest'] }],
  ['whip_rat', 'Whip Rat', 4, 'Light in its eyes.', 'counter spore_rat'],
  ['stalker', 'Stalker', 4, 'Stare. It cannot copy a unit that stands still.', 'q_not_caught senses', { keys: ['dsn_back_cable'] }],
  ['strider', 'Strider', 5, 'It sees movement. Freeze, and it folds away.', 'q_long_night driller'],
  ['driller', 'Driller', 4, 'Sneak. It is blind above the slab.', 'soft_soles piston_arm'],
  [WILD, 'Wildlife', 2, 'Hungry things follow food. Throw some.', 'q_map soft_soles q_beast'],
  // ---- the house, the shops, the school
  ['pale_hen', 'Pallid Hen', 0, 'Cress in an open hand.', 'livestock'],
  ['plushkin', 'Plushkin', 0, 'Three sweets and it is yours.', 'q_beast curios'],
  ['tallow_pigeon', 'Tallow Pigeon', 0, 'It melts. Keep the fire small.', 'larder'],
  ['timmy', 'Timmy', 4, 'Walk away slowly. Never make it a game.', 'pg_dooley plushkin'],
  ['battering_hare', 'Battering Hare', 4, 'It cannot turn. Put a wall behind you.', 'steel_walls blunt_master', { keys: ['dsn_hat_antlers'] }],
  ['gaunt_wolf', 'Gaunt Wolf', 5, 'It hunts blood. Stitch before you run.', 'clean_sutures q_cull', { keys: ['dsn_face_muzzle'] }],
  // ---- the wet levels
  ['balloon_puffer', 'Balloon Puffer', 1, 'Burst it from across the water.', 'thrower dive_locker'],
  ['gulper_tadpole', 'Gulper Tadpole', 1, 'They never leave the water.', 'dive_locker gulper'],
  ['gulper', 'Gulper', 4, 'It strikes once. Bait the edge.', 'q_deep', { keys: ['dsn_back_tank'] }],
  ['frog_piranha', 'Frog Piranha', 2, 'Out of the water it has a minute.', 'dive_locker'],
  ['sea_worm', 'Sea Worm', 2, 'Drop the whale meat and go round.', 'q_tissue'],
  ['lifeguard', 'The Lifeguard', 4, 'It cannot stand in the shallows.', 'dive_locker q_deep'],
  ['mold_sponge', 'Mold Sponge', 3, 'Cut it from above, out of its breath.', 'q_deep parasite_salamander', { keys: ['dsn_face_resp'] }],
  ['dp_fish_school', 'Mutant Fish', 2, 'Hurt one and the ball breaks.', 'dive_locker dp_dolphin'],
  ['dp_dolphin', 'The Dolphin', 4, 'Keep it in the lamp and it circles for ever.', 'q_deep dp_angler'],
  ['dp_angler', 'The Angler', 5, 'Her lure is soft. Cut it and she is blind.', 'lure_optics', { also: ['dp_angler_male'] }],
  // ---- under everything
  ['spore_rat', 'Spore Rat', 2, 'They burst. One stone each.', 'soil bacteria_mass'],
  ['bacteria_mass', 'Bacteria Mass', 3, 'Feed it the dead and it forgets you.', 'q_tissue fungus_mind'],
  ['parasite_salamander', 'Parasite Salamander', 3, 'Keep moving. It only boards the still.', 'field_surgeon', { also: ['salamander_larva'] }],
  ['land_jelly', 'Land Jellyfish', 3, 'Look up. It falls straight.', 'senses'],
  ['fungus_mind', 'Fungus Mind', 4, 'Cut the cords, not the mind.', 'twin_valve soil', { also: ['fungus_node'] }],
  ['ringer', 'Ringer', 1, 'Answer it and it goes quiet.', 'radio_post worm_train'],
  ['token_whelk', 'Token Whelk', 1, 'It is only ever a shop.', 'haggler stile_mantis'],
  ['stile_mantis', 'Stile Mantis', 3, 'One token, and it bows.', 'worm_train'],
  ['worm_train', 'Worm Train', 5, 'It never leaves the rail.', 'q_eggs titan_lobe', { also: ['worm_larva', 'worm_egg'] }],
  ['king_in_yellow', 'The King in Yellow', 5, 'Look at the floor. Say nothing.', 'iron_nerves plate_dermis', { keys: ['dsn_hat_halo'] }],
  // ---- the thin dimensions
  ['bubble_rabbit', 'Bubble Rabbit', 0, 'From behind, and slowly.', 'bubble_mite butcher'],
  ['bubble_mite', 'Bubble Mite', 2, 'Stand still. It drifts to motion.', 'gummy_bear'],
  ['bumble_bee', 'Giant Bumble Bee', 0, 'Flowers in hand, it follows you home.', 'apiary gummy_bear'],
  ['gummy_bear', 'Gummy Bear', 3, 'Cold makes it brittle.', 'queen_bee'],
  ['bee_keeper', 'Bee Keeper', 2, 'Leave it a way out.', 'apiary'],
  ['queen_bee', 'Queen Bee', 3, 'She is never alone. Smoke the comb.', 'breeding'],
  ['moon_calf', 'Moon Calf', 0, 'Where they graze, nothing leaps.', 'moon_wisp q_beast'],
  ['moon_wisp', 'Moon Wisp', 2, 'Lamp off, and it loses you.', 'moon_strider'],
  ['moon_strider', 'Moon Strider', 4, 'Once it has leapt it cannot steer.', 'coil_leg'],
  ['chess_pawn', 'Boxwood Pawn', 2, 'Stand square in front of it.', 'chess_knight blunt'],
  ['chess_knight', 'Knight', 3, 'Touch it: it cannot land beside itself.', 'chess_bishop'],
  ['chess_bishop', 'Bishop', 3, 'Stand on the other colour.', 'chess_rook recall'],
  ['chess_rook', 'Rook', 3, 'Stand on its diagonal.', 'chess_clock steel_walls'],
  ['chess_clock', 'Flagfall', 3, 'Step off before the hand drops.', 'chess_case'],
  ['chess_case', 'Folding Board', 3, 'It moves two squares. Stand one away.', 'schematics'],
  // ---- the playground
  ['pg_doodlewump', 'Doodlewump', 3, 'Change the channel.', 'radio_post pg_lefty'],
  ['pg_lefty', 'Lefty', 3, 'It only reaches so far.', 'pg_petula'],
  ['pg_petula', 'Petula', 4, 'Look at her and she stays small.', 'pg_counto'],
  ['pg_counto', 'COUNT-O', 4, 'Hide before ten. It never checks twice.', 'pg_dooley soft_soles'],
  ['pg_dooley', 'Dooley Duckbill', 4, 'Clap. The show ends sooner.', 'curios', { keys: ['dsn_eyes_cinema'] }],
  // ---- the Halcyon
  ['ht_mannequin', 'The Guest', 1, 'Fetch what it asks for.', 'q_errand'],
  ['lobby_boy', 'The Lobby Boy', 4, 'Be in your own room, door shut.', 'q_stay'],
  ['unclaimed', 'The Unclaimed', 4, 'It is too tall for a doorway.', 'q_stay ht_manager'],
  ['ht_manager', 'The Manager', 5, 'Keep her four rules.', 'gate_room'],
  // ---- Kisaragi
  ['yk_chochin', 'Chochin-obake', 2, 'Relight the lamp and it folds.', 'q_rite yk_kasa'],
  ['yk_kasa', 'Kasa-obake', 2, 'Never strike the umbrella.', 'yk_betobeto'],
  ['yk_betobeto', 'Betobeto-san', 2, 'Step aside. Let it go ahead.', 'soft_soles'],
  ['yk_zori', 'Bake-zori', 0, 'It only sings. Give it its pair.', 'yk_betobeto'],
  ['yk_akaname', 'Akaname', 0, 'It comes for dirt. Clean, and it goes.', 'yk_kappa bunks'],
  ['yk_momen', 'Ittan-momen', 1, 'Cloth burns. Show it a flame.', 'yk_kasa q_rite'],
  ['yk_mokumoku', 'Mokumokuren', 0, 'Paper over the holes.', 'yk_zori'],
  ['yk_kappa', 'The Kappa', 4, 'Bow. The water leaves its head.', 'q_obey bunks'],
  ['yk_tsurube', 'Tsurube-otoshi', 4, 'Pass under the camphor without stopping.', 'q_obey'],
  ['yk_kitsune', 'The Fox Wedding', 3, 'Shut the door and do not watch.', 'q_rite'],
  ['yk_kuchisake', 'The Woman in the Mask', 5, 'Tell her she is average.', 'q_obey'],
];
