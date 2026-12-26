// THE SKILL TREE'S SHAPE (round 43): seven branches, each a tree read from the top down. A row is a tier; a thing hangs
// from what stands over it in its own column unless its line says otherwise, and opens when any one it hangs from is
// open. `id@column` or `id@column<parent,parent`; `^` for its parent: the head of a branch, open from the first room.
//   BRANCH_OF.get(id)    AT.get(id) = { b, x, y }    UP.get(id) = what it hangs from
export type Branch = 'unit' | 'combat' | 'building' | 'crafting' | 'lab' | 'quests' | 'archive';
export const START = 'first_room';
const ROWS: Record<Branch, string[]> = {
  unit: [
    'first_room@2<',
    'light_fingers@0<^ keen_eye@1<^ patch_up@2<^ calm_loop@3<^ scrap_leg@4<^',
    'soft_soles@0 survey_echo@1 field_kit@2 socket_two@3 tool_hand@4',
    'deep_pockets@0 optics@1 clean_sutures@2 field_notes@3 servo_arm@4',
    'haggler@0 senses@1 belly_back@2 lucid@3 plate_dermis@4',
    'salvagers_eye@0 survey_deep@1 clot_driver@2 grant_writer@3 gantry_spine@4',
    'dive_locker@0 pings@1 iron_nerves@2 recall@3 coil_leg@4',
    'haulage@0 deep_scan@1 field_surgeon@2 socket_three@3 piston_arm@4',
  ],
  combat: [
    'blunt@0<^ blade@1<^ brawler@2<^ thrower@3<^ cortex_valve@4<^',
    'blunt_master@0 blade_master@1 second_wind@2 armoury@3 twin_valve@4',
    'counter@1<blunt_master,blade_master,second_wind labour@4',
    'titan_lobe@4',
  ],
  building: [
    'hatch@0<^ power@1<^ bunks@2<^ green_thumb@3<^ livestock@4<^',
    'steel_walls@0 mech_bench@1 radio_post@2 soil@3 apiary@4',
    'sentry@0.5<steel_walls,mech_bench physic@2<soil hydroponics@3<soil breeding@4<apiary',
    'bountiful@2.5<physic,hydroponics',
  ],
  crafting: [
    'edge_work@1<^ quick_welds@3<^ hearth@4<^',
    'pattern_cutting@0<edge_work bench_craft@1 welder@3 butcher@4',
    'schematics@1 press_works@3 larder@4',
    'fab_bay@1 hearty@4',
    'patterns@1',
    'patterns_lab@0<patterns patterns_parts@2<patterns',
  ],
  lab: [
    'lab_bench@2<^',
    'stores@0<lab_bench crt_bank@2<lab_bench containment@4<lab_bench',
    'locker_room@0 break_room@2 curios@3.5<containment lure_optics@4.5<containment',
    'gate_room@0 clone_vat@2 museum@4<curios,lure_optics',
  ],
  quests: [
    'q_haul@0<^ q_print@1<^ q_map@2<^ q_craft@3<^ q_own_bed@4<^',
    'q_home@0 q_cams@1 q_locks@2 q_axe@3 q_lights@4',
    'q_big_haul@0 q_rules@1 q_fall@2 q_press@3<q_axe,q_craft q_probe@4',
    'q_lost_unit@0 q_risky@1<q_rules,q_cams q_signal@2<q_fall,q_locks q_cook@3 q_stitch@4<q_probe,q_lights',
    'q_out@0 q_album@1 q_pumps@2 q_chef@3 q_night@4',
    'q_errand@0 q_census@1 q_deep@2<q_pumps,q_signal q_harvest@3<q_chef,q_cook q_not_caught@4',
    'q_stay@0 q_tissue@1 q_deep_map@2 q_beast@3 q_cull@4',
    'q_checkout@0 q_eggs@1 q_team@2 q_thrall@3 q_grip@4',
    'q_noclip@0 q_obey@1 q_moon@2 q_bed@3<q_thrall,q_beast q_long_night@4',
    'q_rite@1 q_mate@2 q_spool@3',
  ],
  archive: [],
};
/** the inhabitants' files: a column is a way through the building, a chain in it those that live together */
const FILES = [
  'mulcher hum_possum lamplighter lumenmoth paper_grazer carpet_grub | seated still_life mimic hollow | hermit stalker strider driller | plushkin timmy',
  'wild pale_hen tallow_pigeon stilt_gull whip_rat battering_hare gaunt_wolf | spore_rat bacteria_mass land_jelly fungus_mind | moon_calf moon_wisp moon_strider | king_in_yellow',
  'balloon_puffer frog_piranha gulper_tadpole gulper lifeguard sea_worm | mold_sponge parasite_salamander | dp_fish_school dp_dolphin dp_angler | token_whelk stile_mantis ringer worm_train',
  'bubble_mite bubble_rabbit gummy_bear bumble_bee bee_keeper queen_bee | chess_pawn chess_knight chess_bishop chess_rook chess_clock chess_case | ht_mannequin lobby_boy unclaimed ht_manager',
  'pg_doodlewump pg_lefty pg_petula pg_counto pg_dooley | yk_chochin yk_kasa yk_zori yk_betobeto yk_mokumoku yk_akaname yk_kappa yk_momen yk_tsurube yk_kitsune yk_kuchisake',
];
export interface Spot { b: Branch; x: number; y: number }
export const AT = new Map<string, Spot>(), UP = new Map<string, string[]>(), HEADS = new Set<string>();
for (const b of Object.keys(ROWS) as Branch[]) {
  const over = new Map<number, string>(); ROWS[b].forEach((row, y) => { for (const w of row.split(' ')) { const [id, r] = w.split('@'), [x, up] = r.split('<'), X = Number(x); AT.set(id, { b, x: X, y }); if (up === '^') HEADS.add(id); UP.set(id, up === '^' ? [START] : up !== undefined ? up.split(',').filter(Boolean) : [over.get(X)!]); } for (const w of row.split(' ')) { const [id, r] = w.split('@'); over.set(Number(r.split('<')[0]), id); } });
}
FILES.forEach((col, x) => { let y = 0, last = ''; for (const chain of col.split(' | ')) { for (const s of chain.split(' ')) { const id = 'c_' + s; AT.set(id, { b: 'archive', x, y }); UP.set(id, [last || START]); if (!last) HEADS.add(id); last = id; y++; } } });
