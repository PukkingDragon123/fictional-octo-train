// THE COMMISSARY'S FURNISHINGS (round 30): the round's fifty pieces of furniture (src/content/furniture/zr_zones.ts,
// zr_lab.ts) in the commissary as a fourth series, bought with the researcher's dollars and set down in any room of
// the lab with the decorator like the other collectibles. Each is the world's own model (../front/build/props3d.ts
// world(): the same mesh a unit finds in a run), standing on its footprint, front to +Z; its name, card and
// footprint come from the object's definition, measured the first time the shop or a room asks.
import * as THREE from 'three';
import { objDef } from '../../../world/objects';
import { world } from '../front/build/props3d';
import type { DecoItem } from './catalog';

/** the fifty, by the zone they came from (the order the shop's pages show them in) */
const KEYS = [
  // the Institute's own kit
  'zr_lab_coffee_station', 'zr_lab_tea_trolley', 'zr_lab_valve_radio', 'zr_lab_aquarium', 'zr_lab_radiator', 'zr_lab_drafting_table', 'zr_lab_plan_chest',
  'zr_lab_scope_cart', 'zr_lab_centrifuge', 'zr_lab_specimen_fridge', 'zr_lab_fume_hood', 'zr_lab_pipe_manifold', 'zr_lab_safety_shower', 'zr_lab_gurney',
  // the hotel
  'zr_ht_wingback', 'zr_ht_writing_desk', 'zr_ht_console_vase', 'zr_ht_umbrella_stand', 'zr_ht_ashtray', 'zr_ht_room_service', 'zr_ht_minibar', 'zr_ht_luggage_cart',
  // the offices
  'zr_lb_sofa', 'zr_lb_planter', 'zr_lb_coat_stand', 'zr_lb_water_cooler', 'zr_lb_trophy_case', 'zr_lb_pigeonholes', 'zr_lb_copier',
  // the pools
  'zr_pl_lounger', 'zr_pl_tile_bench', 'zr_pl_lifeguard_chair', 'zr_pl_towel_cart', 'zr_pl_float_rack', 'zr_pl_cooler',
  // the subway
  'zr_su_bench', 'zr_su_clock_post', 'zr_su_news_rack', 'zr_su_kiosk_cart', 'zr_su_ticket_machine', 'zr_su_signal_post',
  // the mall and the car park
  'zr_ml_food_table', 'zr_ml_fountain', 'zr_ml_photo_booth', 'zr_ml_fry_station',
  'zr_pk_cones', 'zr_pk_tyre_stack', 'zr_pk_oil_drum', 'zr_pk_pay_station', 'zr_pk_engine_hoist',
];

const size = new Map<string, { r: number; h: number }>();
/** the model's footprint radius and height (metres), measured once */
function measure(key: string) {
  let s = size.get(key);
  if (!s) {
    const b = new THREE.Box3().setFromObject(world(key)), v = b.getSize(new THREE.Vector3());
    s = b.isEmpty() ? { r: 0.4, h: 1 } : { r: Math.max(0.15, Math.max(v.x, v.z) / 2), h: Math.max(0.1, v.y) };
    size.set(key, s);
  }
  return s;
}
/** the card: the definition's first sentence */
const card = (desc: string) => { const m = /^(.+?[.!?])(\s|$)/.exec(desc); return (m ? m[1] : desc).trim(); };

function item(key: string): DecoItem {
  const d = objDef(key);
  const w = d?.w ?? 1, dd = d?.d ?? 1, h = d?.height ?? 1;
  const price = Math.max(6, Math.min(30, Math.round(4 + w * dd * 3 + h * 4)));
  return {
    id: 'f_' + key.slice(3), series: 'furnish', price, place: 'floor',
    get name() { return objDef(key)?.name ?? key; },
    get blurb() { return card(objDef(key)?.desc ?? ''); },
    get r() { return measure(key).r; },
    get h() { return measure(key).h; },
    build: () => ({ obj: world(key) as THREE.Group }),
  };
}
export const FURNISHINGS: DecoItem[] = KEYS.map(item);
