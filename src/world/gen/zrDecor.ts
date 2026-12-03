// ROUND 30: THE ZONES' NEW FURNITURE, SET DOWN LIKE SOMEBODY LIVED THERE. A late post-generation hook (after the
// company facilities, so every older object keeps its uid) that furnishes the run zones with the round's fifty pieces
// (src/content/furniture/zr_zones.ts, zr_lab.ts) by theme, room by room:
//   the Halcyon      a writing desk and a wingback in the guest rooms, a minibar, a radiator under the window line; the
//                    lift lobby's luggage cart, umbrella stand, console and sand ashtrays; trolleys in housekeeping
//   the stations     benches along the platform wall, the clock and the signal post, ticket machines and the kiosk
//                    cart on the mezzanine, the staff room's coffee and its radio, a manifold in the pump room
//   the offices      the reception's sofas, planters and trophy case, a copier and a cooler in the open plan,
//                    pigeonholes in records, coat stands by the doors
//   the pools        loungers and a lifeguard chair on the deck, the float rack, a cooler, towel carts by the changing
//   the car park     a mechanic's corner (engine hoist, tyres, drums), pay stations, cones
//   the mall         the food court's tables and fry station, the fountain in the atrium, a photo booth
//   the hospital, the school, Facility 4 and the rest: the Institute's own furniture where it belongs
// Each piece is a real world object (containers search and roll their loot tables, chairs and loungers sit and sleep,
// movable ones pick up, carry and rotate, the heavy ones slow the carrier, the wheeled carts push, tools take them
// apart): nothing here is new behaviour, only placement. Wall pieces stand with their backs to a real wall and a free
// tile in front; nothing stands in a doorway, by a portal, on water or on a no-build tile; companions cluster round
// the first piece of a set. A few of the round's supplies are left on the surfaces (a pen on the writing desk, fries
// on a food-court table) and by the seats.
import { onZoneGeneratedLate } from '../worldGraph';
import { installFacilities } from './facilities';
import { TF, type Zone, type TileObject, type Room } from '../zone';
import { ZoneBuilder } from './builder';
import { wallsOf } from './furnish';
import { objDef } from '../objects';
import { floorDef } from '../defs';
import { Rng } from '../../core/rng';
import { createItem } from '../../items/factory';
import { dropItem } from '../../items/worldItems';
import { hasItemDef } from '../../items/item';

type Rot = 0 | 1 | 2 | 3;
/** [piece, how many, how: against a wall / free-standing / beside the set's first piece, chance each] */
type Piece = [key: string, n: number, mode?: 'wall' | 'free' | 'near' | 'row', p?: number];
/** a set of pieces for every room whose type matches (or the whole zone when `rooms` is '*'), up to `max` rooms */
interface Dress { rooms: RegExp | '*'; set: Piece[]; max?: number; p?: number; minArea?: number }

const PLANS: Record<string, Dress[]> = {
  hotel: [
    { rooms: /^lift_lobby$/, set: [['zr_ht_luggage_cart', 1, 'wall'], ['zr_ht_umbrella_stand', 1, 'near'], ['zr_ht_console_vase', 1, 'wall'], ['zr_ht_ashtray', 2, 'near'], ['zr_ht_wingback', 2, 'wall'], ['zr_lab_aquarium', 1, 'wall', 0.5]] },
    { rooms: /^guest_room$/, p: 0.7, set: [['zr_ht_writing_desk', 1, 'wall', 0.45], ['zr_ht_wingback', 1, 'near', 0.5], ['zr_ht_minibar', 1, 'wall', 0.5], ['zr_lab_radiator', 1, 'wall', 0.25], ['zr_ht_room_service', 1, 'wall', 0.15], ['zr_lab_valve_radio', 1, 'wall', 0.12], ['zr_ht_luggage_cart', 1, 'wall', 0.06]] },
    { rooms: /^(housekeeping|linen|laundry|service)$/, set: [['zr_pl_towel_cart', 1, 'wall', 0.7], ['zr_ht_room_service', 1, 'wall', 0.6], ['zr_lab_tea_trolley', 1, 'near', 0.5], ['zr_ht_luggage_cart', 1, 'wall', 0.3]] },
    { rooms: /^ice_nook$/, set: [['zr_ht_ashtray', 1, 'wall', 0.5]] },
    // the ring: a console and its vase of lilies every so often along the inner wall, a sand ashtray by it
    { rooms: /^corridor$/, set: [['zr_ht_console_vase', 2, 'wall', 0.8], ['zr_ht_ashtray', 1, 'near', 0.6], ['zr_ht_umbrella_stand', 1, 'wall', 0.3]] },
  ],
  subway: [
    // the platform wall, twice over: benches in a run with an ashtray and a bin between them, the news rack and the
    // clock by them; further along, a second run, the signal post, the snack machine and the kiosk cart
    { rooms: /^platform$/, set: [['zr_su_bench', 1, 'wall'], ['zr_ht_ashtray', 1, 'row', 0.8], ['zr_su_bench', 1, 'row'], ['trash_can', 1, 'row', 0.7], ['zr_su_news_rack', 1, 'near', 0.8], ['zr_su_clock_post', 1, 'near', 0.8]] },
    { rooms: /^platform$/, set: [['zr_su_bench', 1, 'wall'], ['zr_su_bench', 1, 'row'], ['vending_snack', 1, 'row', 0.6], ['zr_su_signal_post', 1, 'near', 0.8], ['zr_su_kiosk_cart', 1, 'near', 0.5]] },
    { rooms: /^mezzanine$/, set: [['zr_su_ticket_machine', 2, 'wall'], ['zr_su_kiosk_cart', 1, 'wall'], ['zr_su_news_rack', 1, 'near'], ['zr_su_bench', 1, 'wall'], ['zr_su_clock_post', 1, 'wall', 0.7], ['zr_ml_photo_booth', 1, 'wall', 0.6]] },
    { rooms: /^staff$/, set: [['zr_lab_coffee_station', 1, 'wall'], ['zr_lab_valve_radio', 1, 'near'], ['zr_lb_coat_stand', 1, 'wall', 0.7], ['zr_lab_radiator', 1, 'wall', 0.5]] },
    { rooms: /^signal_room$/, set: [['zr_lab_plan_chest', 1, 'wall'], ['zr_lab_valve_radio', 1, 'near', 0.6], ['zr_lab_scope_cart', 1, 'wall', 0.5]] },
    { rooms: /^pumps$/, set: [['zr_lab_pipe_manifold', 1, 'wall'], ['zr_pk_oil_drum', 2, 'near']] },
  ],
  depot: [
    { rooms: /^(waiting_hall|waiting|concourse)$/, set: [['zr_su_bench', 3, 'wall'], ['zr_su_clock_post', 1, 'wall', 0.8], ['zr_su_ticket_machine', 1, 'wall', 0.8], ['zr_su_news_rack', 1, 'near', 0.7], ['zr_ml_photo_booth', 1, 'wall', 0.4], ['zr_ht_ashtray', 1, 'near', 0.5]] },
    { rooms: /^cafe$/, set: [['zr_ml_food_table', 2, 'free'], ['zr_lab_coffee_station', 1, 'wall'], ['zr_su_kiosk_cart', 1, 'wall', 0.5]] },
    { rooms: /^(staff|office|lost_property)$/, set: [['zr_lb_coat_stand', 1, 'wall', 0.7], ['zr_lb_pigeonholes', 1, 'wall', 0.6], ['zr_lab_coffee_station', 1, 'wall', 0.5], ['zr_lab_valve_radio', 1, 'near', 0.4]] },
    { rooms: /^(transport_bay|bus_deck|platform)$/, set: [['zr_pk_oil_drum', 2, 'wall'], ['zr_pk_tyre_stack', 1, 'near'], ['zr_pk_cones', 1, 'wall', 0.7], ['zr_su_signal_post', 1, 'wall', 0.4]] },
  ],
  office: [
    { rooms: /^reception$/, set: [['zr_lb_sofa', 2, 'wall'], ['zr_lb_planter', 1, 'near'], ['zr_lb_water_cooler', 1, 'wall'], ['zr_lb_coat_stand', 1, 'wall'], ['zr_lb_trophy_case', 1, 'wall', 0.8], ['zr_lab_aquarium', 1, 'wall', 0.5], ['zr_ht_console_vase', 1, 'wall', 0.5]] },
    { rooms: /^lounge$/, set: [['zr_lab_coffee_station', 1, 'wall'], ['zr_lb_water_cooler', 1, 'near'], ['zr_lb_sofa', 1, 'wall'], ['zr_ht_wingback', 1, 'near', 0.7], ['zr_lab_tea_trolley', 1, 'wall', 0.5], ['zr_lab_radiator', 1, 'wall', 0.4]] },
    { rooms: /^(openplan|cubicles)$/, set: [['zr_lb_copier', 1, 'wall'], ['zr_lb_water_cooler', 1, 'near', 0.8], ['zr_lb_planter', 1, 'wall', 0.7], ['zr_lb_coat_stand', 1, 'wall', 0.6]] },
    { rooms: /^office$/, max: 8, set: [['zr_lb_coat_stand', 1, 'wall', 0.6], ['zr_lab_drafting_table', 1, 'wall', 0.3], ['zr_ht_wingback', 1, 'wall', 0.4], ['zr_lab_plan_chest', 1, 'wall', 0.3], ['zr_lab_radiator', 1, 'wall', 0.3]] },
    { rooms: /^records$/, set: [['zr_lb_pigeonholes', 2, 'wall'], ['zr_lab_plan_chest', 1, 'wall'], ['zr_lb_copier', 1, 'wall', 0.7]] },
  ],
  lobby: [
    // Level 0: somebody's office, abandoned a long way from the office: a cooler, a planter, a sofa against the yellow
    { rooms: '*', max: 3, set: [['zr_lb_water_cooler', 1, 'wall'], ['zr_lb_planter', 1, 'near', 0.7], ['zr_lb_sofa', 1, 'near', 0.5], ['zr_lb_coat_stand', 1, 'near', 0.4]] },
  ],
  pools: [
    // the deck, art-directed as three corners of each big hall: a sun row (loungers shoulder to shoulder, towels, a
    // cooler, a palm), the lifeguard's post (the chair, the float rack, a bench along the same wall, rings, a bin) and a
    // locker bay (a run of lockers, a bench in front, the towel cart, a soda machine at the end of the run)
    { rooms: /^(main_pool|waterpark|drained_pool)$/, set: [['zr_pl_lounger', 1, 'wall'], ['zr_pl_lounger', 3, 'row'], ['zr_pl_cooler', 1, 'near'], ['towel_stack', 1, 'near', 0.8], ['plant_tall', 1, 'near', 0.7], ['zr_pl_towel_cart', 1, 'near', 0.5]] },
    { rooms: /^(main_pool|waterpark|drained_pool)$/, set: [['zr_pl_lifeguard_chair', 1, 'wall'], ['zr_pl_float_rack', 1, 'row'], ['zr_pl_tile_bench', 1, 'row'], ['float_ring', 2, 'near', 0.7], ['trash_can', 1, 'near', 0.6]] },
    { rooms: /^(main_pool|waterpark|drained_pool)$/, set: [['locker', 1, 'wall'], ['locker', 3, 'row'], ['zr_pl_tile_bench', 1, 'near'], ['zr_pl_towel_cart', 1, 'near', 0.7], ['vending_soda', 1, 'row', 0.6]] },
    { rooms: /^(main_pool|waterpark)$/, set: [['zr_pl_lounger', 1, 'wall'], ['zr_pl_lounger', 2, 'row'], ['zr_pl_cooler', 1, 'near', 0.8], ['chair_plastic', 2, 'near', 0.6], ['plant_tall', 1, 'near', 0.5]] },
    { rooms: /^(long_hall|columns|tiled_rooms|arrival)$/, max: 4, set: [['zr_pl_tile_bench', 1, 'wall'], ['zr_pl_lounger', 2, 'row', 0.7], ['zr_pl_float_rack', 1, 'near', 0.5], ['zr_pl_cooler', 1, 'near', 0.5], ['towel_stack', 1, 'near', 0.5]] },
    { rooms: /^(changing|showers)$/, set: [['zr_pl_tile_bench', 1, 'wall'], ['zr_pl_towel_cart', 1, 'near'], ['towel_stack', 1, 'near', 0.6]] },
    { rooms: /^reception$/, set: [['zr_pl_towel_cart', 1, 'wall'], ['zr_lb_water_cooler', 1, 'row', 0.8], ['zr_lb_planter', 1, 'near', 0.7]] },
    { rooms: /^(service|pumps)$/, max: 3, set: [['zr_lab_pipe_manifold', 1, 'wall'], ['zr_pk_oil_drum', 2, 'near', 0.7], ['zr_pl_float_rack', 1, 'row', 0.4]] },
  ],
  parking: [
    { rooms: '*', max: 1, set: [['zr_pk_engine_hoist', 1, 'wall'], ['zr_pk_tyre_stack', 2, 'near'], ['zr_pk_oil_drum', 2, 'near'], ['zr_lab_pipe_manifold', 1, 'near', 0.4]] },
    { rooms: '*', max: 1, set: [['zr_pk_pay_station', 2, 'wall'], ['zr_pk_cones', 1, 'near']] },
    { rooms: '*', max: 3, set: [['zr_pk_tyre_stack', 1, 'wall', 0.7], ['zr_pk_oil_drum', 1, 'near', 0.7], ['zr_pk_cones', 1, 'wall', 0.6]] },
  ],
  mall: [
    { rooms: /^food_court$/, set: [['zr_ml_food_table', 4, 'free'], ['zr_ml_fry_station', 1, 'wall'], ['zr_pl_cooler', 1, 'near', 0.5]] },
    { rooms: /^(atrium|court)$/, set: [['zr_ml_fountain', 1, 'free'], ['zr_lb_planter', 2, 'wall'], ['zr_su_bench', 2, 'wall'], ['zr_ml_photo_booth', 1, 'wall', 0.6]] },
    { rooms: /^concourse$/, max: 3, set: [['zr_su_bench', 1, 'wall', 0.8], ['zr_lb_planter', 1, 'near', 0.6], ['zr_ht_ashtray', 1, 'near', 0.5], ['zr_ml_photo_booth', 1, 'wall', 0.3]] },
    { rooms: /^breakroom$/, set: [['zr_lab_coffee_station', 1, 'wall'], ['zr_lb_water_cooler', 1, 'near', 0.7], ['zr_lb_sofa', 1, 'wall', 0.5], ['zr_ml_food_table', 1, 'free', 0.6]] },
    { rooms: /^(security|office|info_desk|lost_found)$/, max: 4, set: [['zr_lb_coat_stand', 1, 'wall', 0.6], ['zr_lb_pigeonholes', 1, 'wall', 0.5], ['zr_lb_copier', 1, 'wall', 0.4], ['zr_lab_valve_radio', 1, 'near', 0.4]] },
    { rooms: /^(stockroom|janitor|service)$/, max: 3, set: [['zr_pk_cones', 1, 'wall', 0.6], ['zr_ht_luggage_cart', 1, 'wall', 0.4], ['zr_pk_oil_drum', 1, 'near', 0.4]] },
  ],
  market: [
    { rooms: /^(loading_dock|warehouse)$/, set: [['zr_pk_oil_drum', 2, 'wall'], ['zr_pk_tyre_stack', 1, 'near', 0.6], ['zr_pk_cones', 1, 'wall', 0.6]] },
    { rooms: /^(dock_office|customer_service)$/, set: [['zr_lab_coffee_station', 1, 'wall', 0.7], ['zr_lab_valve_radio', 1, 'near', 0.5], ['zr_lb_coat_stand', 1, 'wall', 0.5], ['zr_lb_pigeonholes', 1, 'wall', 0.4]] },
    { rooms: /^(bakery|deli)$/, set: [['zr_ml_food_table', 1, 'free', 0.5], ['zr_pl_cooler', 1, 'wall', 0.4]] },
  ],
  hospital: [
    { rooms: /^(ward|er|icu|trauma)$/, max: 6, set: [['zr_lab_gurney', 2, 'wall'], ['zr_lab_tea_trolley', 1, 'wall', 0.6], ['zr_lab_scope_cart', 1, 'near', 0.6], ['zr_lab_radiator', 1, 'wall', 0.5]] },
    { rooms: /^(theatre|scrub)$/, set: [['zr_lab_safety_shower', 1, 'wall', 0.7], ['zr_lab_gurney', 1, 'wall', 0.7], ['zr_lab_scope_cart', 1, 'near', 0.5]] },
    { rooms: /^(waiting|lobby)$/, set: [['zr_lb_sofa', 2, 'wall'], ['zr_lb_water_cooler', 1, 'near'], ['zr_lb_planter', 1, 'wall', 0.7], ['zr_su_news_rack', 1, 'wall', 0.6], ['zr_lab_aquarium', 1, 'wall', 0.4], ['zr_ht_wingback', 1, 'wall', 0.5]] },
    { rooms: /^(cafeteria|kitchen)$/, set: [['zr_ml_food_table', 2, 'free'], ['zr_lab_coffee_station', 1, 'wall'], ['zr_lab_tea_trolley', 1, 'near', 0.6]] },
    { rooms: /^morgue$/, set: [['zr_lab_gurney', 2, 'wall'], ['zr_lab_specimen_fridge', 1, 'wall']] },
    { rooms: /^(pharmacy|pharmacy_store|radiology|xray)$/, set: [['zr_lab_centrifuge', 1, 'wall', 0.7], ['zr_lab_specimen_fridge', 1, 'wall', 0.6], ['zr_lab_fume_hood', 1, 'wall', 0.5]] },
    { rooms: /^(records|office)$/, set: [['zr_lb_pigeonholes', 1, 'wall', 0.7], ['zr_lab_plan_chest', 1, 'wall', 0.5], ['zr_lb_coat_stand', 1, 'wall', 0.6]] },
    { rooms: /^laundry$/, set: [['zr_pl_towel_cart', 2, 'wall']] },
    { rooms: /^generator$/, set: [['zr_lab_pipe_manifold', 1, 'wall'], ['zr_pk_oil_drum', 2, 'near']] },
  ],
  school: [
    { rooms: /^nurse$/, set: [['zr_lab_gurney', 1, 'wall'], ['zr_lab_safety_shower', 1, 'wall', 0.5]] },
    { rooms: /^library$/, set: [['zr_ht_wingback', 2, 'wall'], ['zr_lab_plan_chest', 1, 'wall', 0.6], ['zr_lb_planter', 1, 'wall', 0.5]] },
    { rooms: /^(lobby|gym)$/, set: [['zr_lb_trophy_case', 1, 'wall'], ['zr_lb_planter', 1, 'near', 0.6], ['zr_lb_water_cooler', 1, 'wall', 0.5]] },
    { rooms: /^(office|principal)$/, set: [['zr_lb_coat_stand', 1, 'wall', 0.7], ['zr_lb_pigeonholes', 1, 'wall', 0.6], ['zr_ht_wingback', 1, 'wall', 0.4]] },
    { rooms: /^(art|copy)$/, set: [['zr_lab_drafting_table', 1, 'wall', 0.7], ['zr_lb_copier', 1, 'wall', 0.7], ['zr_lb_pigeonholes', 1, 'wall', 0.5]] },
    { rooms: /^(breakroom|cafeteria)$/, set: [['zr_lab_coffee_station', 1, 'wall'], ['zr_lb_water_cooler', 1, 'near', 0.6], ['zr_lb_sofa', 1, 'wall', 0.5], ['zr_ml_food_table', 1, 'free', 0.5]] },
    { rooms: /^boiler$/, set: [['zr_lab_pipe_manifold', 1, 'wall'], ['zr_lab_radiator', 1, 'wall', 0.6], ['zr_pk_oil_drum', 1, 'near', 0.6]] },
  ],
  lab: [
    { rooms: /^lab$/, set: [['zr_lab_fume_hood', 1, 'wall'], ['zr_lab_centrifuge', 1, 'near', 0.8], ['zr_lab_scope_cart', 1, 'wall', 0.7], ['zr_lab_specimen_fridge', 1, 'wall', 0.7], ['zr_lab_safety_shower', 1, 'wall', 0.5]] },
    { rooms: /^(cold|intake)$/, set: [['zr_lab_specimen_fridge', 1, 'wall'], ['zr_lab_gurney', 1, 'wall', 0.5], ['zr_lab_safety_shower', 1, 'wall', 0.5]] },
    { rooms: /^(canteen)$/, set: [['zr_lab_coffee_station', 1, 'wall'], ['zr_lab_tea_trolley', 1, 'near'], ['zr_lab_valve_radio', 1, 'wall', 0.7], ['zr_lb_water_cooler', 1, 'wall', 0.6]] },
    { rooms: /^(records|archive)$/, set: [['zr_lab_plan_chest', 1, 'wall'], ['zr_lb_pigeonholes', 1, 'wall', 0.7], ['zr_lab_drafting_table', 1, 'wall', 0.5]] },
    { rooms: /^(office|director|conference)$/, set: [['zr_lab_drafting_table', 1, 'wall', 0.5], ['zr_lb_coat_stand', 1, 'wall', 0.6], ['zr_ht_wingback', 1, 'wall', 0.5], ['zr_lab_aquarium', 1, 'wall', 0.3], ['zr_lab_radiator', 1, 'wall', 0.4]] },
    { rooms: /^(plant|tanks)$/, set: [['zr_lab_pipe_manifold', 2, 'wall'], ['zr_pk_oil_drum', 1, 'near', 0.6]] },
    { rooms: /^(ward)$/, set: [['zr_lab_gurney', 2, 'wall'], ['zr_lab_tea_trolley', 1, 'near', 0.6]] },
    { rooms: /^(decon|lockers)$/, max: 2, set: [['zr_lab_safety_shower', 1, 'wall', 0.7], ['zr_lb_coat_stand', 1, 'wall', 0.4]] },
  ],
  server: [
    { rooms: /^(cooling|freight)$/, set: [['zr_lab_pipe_manifold', 1, 'wall'], ['zr_pk_oil_drum', 1, 'near', 0.6], ['zr_lab_scope_cart', 1, 'wall', 0.5]] },
    { rooms: /^custodian$/, set: [['zr_lab_coffee_station', 1, 'wall', 0.6], ['zr_lab_valve_radio', 1, 'near', 0.6], ['zr_lab_radiator', 1, 'wall', 0.4]] },
  ],
  showroom: [
    { rooms: /^roomset/, max: 6, set: [['zr_ht_wingback', 1, 'wall', 0.6], ['zr_ht_writing_desk', 1, 'wall', 0.4], ['zr_lb_planter', 1, 'near', 0.5], ['zr_lb_coat_stand', 1, 'wall', 0.4], ['zr_lb_sofa', 1, 'wall', 0.4]] },
    { rooms: /^cafeteria$/, set: [['zr_ml_food_table', 3, 'free'], ['zr_lab_coffee_station', 1, 'wall', 0.6]] },
  ],
  annex: [
    { rooms: /^base_camp$/, set: [['zr_lab_coffee_station', 1, 'wall'], ['zr_lab_valve_radio', 1, 'near'], ['zr_lab_gurney', 1, 'wall', 0.6], ['zr_lab_tea_trolley', 1, 'near', 0.5]] },
  ],
};
PLANS.lobby_hall = PLANS.lobby;

/** a few of the round's supplies left on a piece's surface ('top') or on the floor beside it ('by'): [where, chance, items] */
const LEFT: Record<string, [where: 'top' | 'by', p: number, items: string[]]> = {
  zr_ht_writing_desk: ['top', 0.7, ['ht_fountain_pen', 'opera_glasses', 'ht_pillow_mint', 'lb_letter_opener']],
  zr_ht_room_service: ['top', 0.8, ['ht_petit_fours', 'ht_champagne_split', 'ht_pillow_mint', 'dish_pepper_omelette']],
  zr_ml_food_table: ['top', 0.6, ['ml_fries', 'ml_milkshake', 'su_pretzel', 'pk_cola_glass', 'dish_ramen']],
  zr_lab_coffee_station: ['top', 0.6, ['su_canned_coffee', 'coffee_cherries', 'lb_snack_cake', 'hush_tea']],
  zr_lab_drafting_table: ['top', 0.6, ['spirit_level', 'ht_fountain_pen', 'tin_snips']],
  zr_lab_plan_chest: ['top', 0.5, ['solder_spool', 'vacuum_tube', 'spirit_level']],
  zr_lab_gurney: ['top', 0.5, ['butterfly_strips', 'elastic_wrap', 'hemostatic_gauze', 'burn_gel']],
  zr_lab_fume_hood: ['top', 0.5, ['epoxy_tin', 'vacuum_tube', 'iron_tonic']],
  zr_pl_lounger: ['by', 0.45, ['pl_sports_drink', 'pl_lemonade', 'pl_hot_dog', 'opera_glasses']],
  zr_pl_tile_bench: ['top', 0.5, ['pl_lemonade', 'cold_pack', 'pl_sports_drink', 'elastic_wrap']],
  zr_pl_towel_cart: ['top', 0.4, ['smelling_salts', 'cold_pack', 'pool_tiles']],
  zr_pl_cooler: ['by', 0.5, ['pl_hot_dog', 'pl_lemonade', 'pl_sports_drink']],
  zr_pl_float_rack: ['by', 0.35, ['rubber_hose', 'pool_tiles']],
  zr_pl_lifeguard_chair: ['by', 0.5, ['cold_pack', 'smelling_salts', 'pl_sports_drink']],
  zr_su_bench: ['by', 0.5, ['su_canned_coffee', 'su_pretzel', 'su_meat_pie', 'su_conductor_watch']],
  zr_su_news_rack: ['by', 0.4, ['su_canned_coffee', 'hush_lozenges']],
  zr_lb_sofa: ['by', 0.3, ['lb_snack_cake', 'pk_sunflower_seeds', 'hush_lozenges']],
  zr_pk_engine_hoist: ['by', 0.7, ['spark_plug', 'jumper_cables', 'pipe_wrench', 'hand_drill']],
  zr_pk_tyre_stack: ['by', 0.25, ['rubber_hose', 'spark_plug']],
  zr_lab_pipe_manifold: ['by', 0.4, ['copper_pipe', 'brass_fittings', 'pipe_wrench']],
  zr_su_kiosk_cart: ['by', 0.4, ['su_pretzel', 'su_canned_coffee']],
};

// ---------------------------------------------------------------- the zone's floor, as the placer sees it
interface Ctx { z: Zone; b: ZoneBuilder; rng: Rng; clear: Uint8Array }
/** a tile a piece may stand on: floor, not solid, no object, no water, no flags that keep it clear, not by a door */
function open(c: Ctx, x: number, y: number, room: number): boolean {
  const z = c.z;
  if (!z.inb(x, y)) return false;
  const i = z.idx(x, y);
  if (!z.floor[i] || z.solid[i] || c.clear[i] || z.room[i] !== room) return false;
  // (no-spawn tiles are fine: whole arrival halls and car parks carry it; the portals themselves are kept clear)
  if (z.flags[i] & (TF.SHIFT | TF.STAIRS | TF.NOBUILD | TF.CORRUPT)) return false;
  if (floorDef(z.floor[i])?.water) return false;
  for (const o of z.objectsAt(x, y)) if (!objDef(o.key)?.ceiling) return false;
  return true;
}
/** tiles kept clear: both sides of every door, arch and gate (and their neighbours), round every portal */
function keepClear(z: Zone): Uint8Array {
  const m = new Uint8Array(z.W * z.H);
  const mark = (x: number, y: number) => { if (z.inb(x, y)) m[z.idx(x, y)] = 1; };
  // (a window is no way through: a desk can stand under one)
  const way = (e: { kind: string } | undefined) => !!e && e.kind !== 'window';
  for (let y = 0; y < z.H; y++) for (let x = 0; x < z.W; x++) {
    if (way(z.edge(x, y, 0))) for (let d = -1; d <= 1; d++) { mark(x + d, y); mark(x + d, y - 1); }
    if (way(z.edge(x, y, 1))) for (let d = -1; d <= 1; d++) { mark(x, y + d); mark(x - 1, y + d); }
  }
  for (const p of z.portals) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(p.x + dx, p.y + dy);
  return m;
}
/** footprint of a piece at rotation r: tiles wide (x) and deep (y) */
const dims = (key: string, r: Rot): [number, number] => { const d = objDef(key)!; const w = d.w ?? 1, dd = d.d ?? 1; return r % 2 === 0 ? [w, dd] : [dd, w]; };

interface Spot { x: number; y: number; r: Rot }
/** every way `key` can stand in room `room` (tiles in its box): against a wall (back to it, a free tile in front) or free-standing */
function spots(c: Ctx, key: string, rm: Room, roomId: number, mode: 'wall' | 'free'): Spot[] {
  const z = c.z, out: Spot[] = [];
  const x0 = Math.max(0, rm.x0), y0 = Math.max(0, rm.y0), x1 = Math.min(z.W - 1, rm.x1), y1 = Math.min(z.H - 1, rm.y1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (z.room[z.idx(x, y)] !== roomId) continue;
    for (const r of [0, 1, 2, 3] as Rot[]) {
      const [rw, rd] = dims(key, r);
      let ok = true;
      for (let j = 0; j < rd && ok; j++) for (let i = 0; i < rw && ok; i++) {
        if (!open(c, x + i, y + j, roomId)) ok = false;
        // a piece never straddles an inner wall
        else if ((i > 0 && z.wallW[z.idx(x + i, y + j)]) || (j > 0 && z.wallN[z.idx(x + i, y + j)])) ok = false;
      }
      if (!ok) continue;
      if (mode === 'wall') {
        // its back to a real wall along its whole length, and the row in front walkable
        for (let k = 0; k < (r % 2 === 0 ? rw : rd) && ok; k++) {
          const [bx, by] = r === 0 ? [x + k, y] : r === 2 ? [x + k, y + rd - 1] : r === 1 ? [x + rw - 1, y + k] : [x, y + k];
          const w = wallsOf(z, bx, by);
          if (!(r === 0 ? w.n : r === 1 ? w.e : r === 2 ? w.s : w.w)) ok = false;
          const [fx, fy] = r === 0 ? [x + k, y + rd] : r === 2 ? [x + k, y - 1] : r === 1 ? [x - 1, y + k] : [x + rw, y + k];
          if (ok && !open(c, fx, fy, roomId)) ok = false;
        }
      } else {
        // free-standing: a walkable ring all round (tables, the fountain)
        for (let j = -1; j <= rd && ok; j++) for (let i = -1; i <= rw && ok; i++) {
          if (i >= 0 && i < rw && j >= 0 && j < rd) continue;
          if (!open(c, x + i, y + j, roomId)) ok = false;
        }
        if (r > 1) ok = false; // a free piece needs only two turns
      }
      if (ok) out.push({ x, y, r });
    }
  }
  return out;
}

function place(c: Ctx, key: string, s: Spot): TileObject | null {
  const o = c.b.obj(key, s.x, s.y, s.r, {});
  if (!o) return null;
  const left = LEFT[key];
  if (left && c.rng.chance(left[1])) {
    const d = objDef(key)!, [rw, rd] = dims(key, s.r);
    const n = c.rng.int(1, left[0] === 'top' ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const k = c.rng.pick(left[2]);
      if (!hasItemDef(k)) continue;
      const base = c.z.heightAt(s.x, s.y);
      if (left[0] === 'top') dropItem(c.z, createItem(k, c.rng), s.x + rw / 2, s.y + rd / 2, base + (d.surface ?? d.height * 0.8), Math.min(rw, rd) * 0.4);
      else {
        // beside it, on the floor in front
        const [fx, fy] = s.r === 0 ? [s.x + rw / 2, s.y + rd + 0.35] : s.r === 2 ? [s.x + rw / 2, s.y - 0.35] : s.r === 1 ? [s.x - 0.35, s.y + rd / 2] : [s.x + rw + 0.35, s.y + rd / 2];
        if (c.z.inb(Math.floor(fx), Math.floor(fy))) dropItem(c.z, createItem(k, c.rng), fx, fy, undefined, 0.5);
      }
    }
  }
  return o;
}

/** the rooms a dressing applies to. '*' is the zone's biggest room (or, in a roomless zone, its open floor, id 0),
 *  taken `max` times: each time a different corner of it (a window of 24 tiles), so one hall gets several sets */
function roomsFor(z: Zone, d: Dress, rng: Rng): { rm: Room; id: number }[] {
  const area = (r: Room) => (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1);
  const win = (rm: Room, id: number) => {
    if (area(rm) <= 1600) return { rm, id };
    // a corner of it round a stretch of real wall (a set wants a wall at its back), else anywhere
    let cx = rng.int(rm.x0, rm.x1), cy = rng.int(rm.y0, rm.y1);
    for (let t = 0; t < 400; t++) {
      const x = rng.int(rm.x0, rm.x1), y = rng.int(rm.y0, rm.y1);
      if (!z.inb(x, y) || z.room[z.idx(x, y)] !== id || !z.floor[z.idx(x, y)] || z.solid[z.idx(x, y)]) continue;
      const w = wallsOf(z, x, y);
      if (w.n || w.e || w.s || w.w) { cx = x; cy = y; break; }
    }
    return { rm: { ...rm, x0: Math.max(rm.x0, cx - 12), y0: Math.max(rm.y0, cy - 12), x1: Math.min(rm.x1, cx + 12), y1: Math.min(rm.y1, cy + 12) }, id };
  };
  if (d.rooms === '*') {
    const real = z.rooms.filter((r) => r.id > 0 && r.type !== 'corridor' && area(r) >= (d.minArea ?? 30)).sort((p, q) => area(q) - area(p));
    const big = real[0] ? { rm: real[0], id: real[0].id } : { rm: { ...z.rooms[0], x0: 0, y0: 0, x1: z.W - 1, y1: z.H - 1 }, id: 0 };
    return Array.from({ length: d.max ?? 1 }, () => win(big.rm, big.id));
  }
  const re = d.rooms;
  return z.rooms.filter((r) => r.id > 0 && re.test(r.type) && area(r) >= (d.minArea ?? 6)).map((rm) => win(rm, rm.id));
}

export function dressZone(z: Zone, seed: number) {
  const plan = PLANS[z.key];
  if (!plan || z.meta.noDecor) return;
  const rng = new Rng((seed ^ 0x5a3d17) >>> 0);
  const c: Ctx = { z, b: new ZoneBuilder(z, rng), rng, clear: keepClear(z) };
  const placed: string[] = [];
  for (const d of plan) {
    let rooms = roomsFor(z, d, rng);
    // shuffle so a capped dressing picks different rooms per seed
    for (let i = rooms.length - 1; i > 0; i--) { const j = rng.int(0, i); [rooms[i], rooms[j]] = [rooms[j], rooms[i]]; }
    if (d.max && d.rooms !== '*') rooms = rooms.slice(0, d.max);
    for (const { rm, id } of rooms) {
      if (d.p !== undefined && !rng.chance(d.p)) continue;
      let anchor: Spot | null = null, last: Spot | null = null;
      for (const [key, n, mode = 'wall', p = 1] of d.set) {
        if (!objDef(key)) continue;
        for (let k = 0; k < n; k++) {
          if (!rng.chance(p)) continue;
          const near = mode === 'near' && anchor;
          let cand = spots(c, key, rm, id, mode === 'free' ? 'free' : 'wall');
          if (!cand.length) continue;
          let pick: Spot;
          if (mode === 'row' && anchor) {
            // round 30: shoulder to shoulder with the set's last piece, along the same wall (a row of loungers, lockers)
            const a = last ?? anchor;
            cand = cand.filter((q) => q.r === a.r && (a.r % 2 === 0 ? q.y === a.y : q.x === a.x) && Math.abs(q.x - a.x) + Math.abs(q.y - a.y) <= 4);
            if (!cand.length) continue;
            cand.sort((p1, p2) => Math.hypot(p1.x - a.x, p1.y - a.y) - Math.hypot(p2.x - a.x, p2.y - a.y));
            pick = cand[0];
          } else if (near) {
            // the closest few to the set's first piece, so a set reads as one corner
            const a = anchor!;
            cand = cand.filter((q) => Math.abs(q.x - a.x) + Math.abs(q.y - a.y) <= 5);
            if (!cand.length) continue;
            cand.sort((p1, p2) => Math.hypot(p1.x - a.x, p1.y - a.y) - Math.hypot(p2.x - a.x, p2.y - a.y));
            pick = cand[rng.int(0, Math.min(2, cand.length - 1))];
          } else {
            // north and west walls first (the camera sees their faces); the rest still serve
            const vis = cand.filter((q) => q.r === 0 || q.r === 3);
            const pool = vis.length && rng.chance(0.7) ? vis : cand;
            pick = pool[rng.int(0, pool.length - 1)];
          }
          if (place(c, key, pick)) { placed.push(key); if (!anchor) anchor = pick; if (mode !== 'near') last = pick; }
        }
      }
    }
  }
  if (placed.length) z.meta.zrDecor = placed.length;
}

let installed = false;
/** installed from the furniture module (after the company facilities: later uids) */
export function installZoneDecor() {
  if (installed) return;
  installed = true;
  // the company facilities' hook first, whatever the import order: theirs keep the uids they had before this round
  installFacilities();
  onZoneGeneratedLate(dressZone);
}
