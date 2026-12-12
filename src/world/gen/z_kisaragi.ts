// KISARAGI (round 37): the last car of the dead train in Westgate's Inner Loop has a door at its far end. Through
// it, the car is standing at a country platform that is on no map, and the light outside is the light at the
// end of a summer day that never finishes ending: ōmagatoki, the hour of meeting demons. One old street of
// wooden townhouses runs east from the station under paper lanterns and sagging wires, crammed with the stuff
// of living: bicycles, bags out for collection under crow nets, crates, potted plants, broken umbrellas, a
// vending machine glowing at the roadside. A dagashi-ya sweet shop stands open (walk in; the grandmother is
// not at her counter). A shrine up a tunnel of small torii. A stream with a red bridge, rice paddies, a pond
// where the kappa lives, a graveyard of spider lilies, a camphor tree a thousand years old by the station.
// Seven inhabitants keep the street's rules (src/game/kisaragi.ts, src/creatures/species/yk_*.ts) and the
// rules are on the ema board at the shrine, in pictures.
//   z.meta.kisaragi = { tree, pond, shrine, saisen, kappaShrine, wedding, nurikabe, station, shop, lanes }
import { defZone } from '../worldGraph';
import { Zone, TF } from '../zone';
import { ZoneBuilder } from './builder';
import { Furnisher } from './furnish';
import { Rng } from '../../core/rng';
import { type Ctx, type Rot, arrive, force, put, mount, decal, hh, itemAtW, isOpen } from './weird_kit';

const W = 112, H = 72;
const ROAD_Y0 = 18, ROAD_Y1 = 23, FRONT_Y0 = 15;
const C_OUT = 0, C_SHOP = 1;
const SHOP = { x0: 30, y0: 6, x1: 40, y1: 14, div: 10 };
const POND = { cx: 66.5, cy: 52.5, rx: 10.5, ry: 8.5 };
export const KS_TREE: [number, number, number] = [17.6, 18.0, 2.8];

export function generateKisaragi(z: Zone, seed: number) {
  const rng = new Rng(seed);
  const b = new ZoneBuilder(z, rng);
  const f = new Furnisher(b, rng);
  const c: Ctx = { z, b, f, rng, seed };
  z.name = 'Kisaragi';
  const P = (key: string, x: number, y: number, rot: Rot = 0, state: Record<string, any> = {}) => force(c, key, x, y, rot, state);
  const Q = (key: string, x: number, y: number, rot: Rot = 0, state: Record<string, any> = {}) => put(c, key, x, y, rot, state);
  const V = (n: number, x: number, y: number) => Math.floor(hh(x, y, seed) * n);

  // ============================================================ ground
  b.fillFloor(1, 1, W - 2, H - 2, 'jp_moss');
  b.addRoom('Kisaragi', 'street', 1, 1, W - 2, H - 2, { outdoor: true, circuit: C_OUT, temp: 21 });
  b.boundary('jp_board');
  // the station: track bed, platform raised on a stone edge, a step down to the street
  b.fillFloor(1, 1, 4, H - 2, 'jp_gravel');
  b.fillFloor(5, 4, 12, 36, 'jp_stone', 0.45);
  b.fillFloor(13, 4, 13, 36, 'jp_stone', 0.22);
  // the street, the setts in front of the houses, the verge
  b.fillFloor(14, ROAD_Y0, W - 2, ROAD_Y1, 'jp_road');
  b.fillFloor(14, FRONT_Y0, W - 2, ROAD_Y0 - 1, 'jp_stone');
  b.fillFloor(14, 4, 52, 5, 'jp_earth');                   // the back lane
  b.fillFloor(52, 2, 74, 9, 'jp_gravel');                  // the shrine's ground
  b.fillFloor(60, 10, 62, FRONT_Y0 - 1, 'jp_stone');       // the approach
  b.fillFloor(86, 2, W - 2, 10, 'jp_earth');               // the graveyard
  b.fillFloor(87, 11, 88, FRONT_Y0 - 1, 'jp_earth');
  b.fillFloor(SHOP.x0, SHOP.y0, SHOP.x1, SHOP.div - 1, 'jp_tatami');
  b.fillFloor(SHOP.x0, SHOP.div, SHOP.x1, SHOP.y1, 'jp_doma');
  // the stream, its banks, the bridge; the paddies; the pond; the groves
  b.fillFloor(14, 28, W - 2, 28, 'jp_earth');
  b.fillFloor(14, 29, W - 2, 30, 'jp_pond', -0.35);
  b.fillFloor(14, 31, W - 2, 31, 'jp_earth');
  b.fillFloor(56, 28, 58, 31, 'jp_plank', 0.05);
  b.fillFloor(56, 32, 58, 42, 'jp_stone');
  for (const px of [15, 23, 31, 39]) for (const py of [34, 42, 50]) b.fillFloor(px, py, px + 6, py + 5, 'jp_paddy', -0.12);
  for (const px of [22, 30, 38, 46]) b.fillFloor(px, 33, px, 56, 'jp_earth');
  b.fillFloor(14, 33, 46, 33, 'jp_earth');
  for (let y = 41; y <= 65; y++) for (let x = 54; x <= 79; x++) {
    const d = Math.hypot((x + 0.5 - POND.cx) / POND.rx, (y + 0.5 - POND.cy) / POND.ry) + (hh(x, y, seed ^ 0x51) - 0.5) * 0.08;
    // one level bed (no terraces): the depth reads from the bed itself, sandy shallows going olive then blue-green
    // toward the middle, the bands broken up so no tile line shows; the stones along the bank hide the edge
    if (d < 1) { const dd = d + (hh(x, y, seed ^ 0x57) - 0.5) * 0.07; b.fillFloor(x, y, x, y, dd < 0.5 ? 'jp_pond_deep' : dd < 0.8 ? 'jp_pond_mid' : 'jp_pond', -0.55); }
    else if (d < 1.22) b.fillFloor(x, y, x, y, 'jp_earth');
  }
  b.fillFloor(1, 37, 13, H - 2, 'jp_earth');
  b.fillFloor(82, 52, W - 2, H - 2, 'jp_earth');

  // ============================================================ the station
  arrive(b, 'p_subway_kisaragi', 7, 15, 'e', 3);
  P('jp_tram', 2, 12, 0);
  b.portal({ id: 'r_subway_kisaragi', x: 5, y: 15, kind: 'door', to: 'subway', tx: 118, ty: 8, label: 'Board the last train back' });
  for (let y = 2; y < H - 1; y++) if (y < 12 || y > 17) P('jp_rails', 3, y, 0);
  P('jp_station_clock', 9, 9, 0);
  P('jp_bench', 8, 20, 0, { v: 1 }); P('jp_bench', 8, 27, 0, { v: 2 });
  P('jp_lantern_post', 12, 8, 0, { v: 1 }); P('jp_lantern_post', 12, 21, 0, { v: 0 }); P('jp_lantern_post', 12, 31, 0, { v: 1 });
  P('jp_vending', 11, 25, 3, { v: 1 });
  P('jp_pole', 12, 13, 0, { v: 2 });
  P('jp_potted_plants', 6, 7, 0, { v: 1 }); P('jp_umbrella_stand', 6, 23, 0); P('jp_trash_bags', 11, 33, 0, { v: 2 });
  P('jp_jizo', 12, 35, 0, { v: 1 }); P('jp_fire_buckets', 6, 30, 0);
  P('jp_umbrella_broken', 9, 33, 0, { v: 3 });
  // the camphor over the station road
  P('jp_tree_sacred', 15, 14, 0);
  P('jp_salt_cone', 14, 17, 0);

  // ============================================================ the row of houses (front line y 15)
  const blocks: [number, number][] = [[17, 0], [20, 1], [23, 2], [26, 3], [42, 4], [45, 5], [50, 6], [53, 7], [56, 8], [64, 9], [67, 10], [70, 11], [75, 12], [78, 13], [81, 14], [84, 15], [89, 16], [92, 17]];
  for (const [x, i] of blocks) {
    const shut = (i % 4 === 3) || (i % 5 === 1);
    P(shut ? 'jp_machiya_shut' : 'jp_machiya', x, 12, 0, { v: i });
    // a red lantern by the door of the open houses, a wind chime under some eaves
    if (!shut && i % 2 === 0) b.obj('jp_chochin', x + 1, FRONT_Y0, 0, {}, { oz: 0.35 });
    if (i % 3 === 1) b.obj('jp_furin', x + 2, FRONT_Y0, 0, {}, { oz: 0.3 });
  }
  P('jp_kura', 73, 13, 0);
  // the shop (real walls; walk in)
  shop(c);
  // ============================================================ the street clutter
  // the front strip (y 15..17): every house front has its own pile of living
  const FRONT_LIST: [string, number][] = [['jp_potted_plants', 5], ['jp_bicycle', 3], ['jp_trash_bags', 3], ['jp_beer_crates', 2], ['jp_boxes', 2], ['jp_umbrella_stand', 1.5], ['jp_fire_buckets', 1], ['jp_rain_barrel', 1], ['jp_signboard', 1.2], ['jp_umbrella_broken', 1.2], ['jp_hydrangea', 1.5]];
  const pickW = (list: [string, number][], r: number) => { let t = list.reduce((s, e) => s + e[1], 0) * r; for (const [k, w] of list) { t -= w; if (t <= 0) return k; } return list[0][0]; };
  for (let x = 14; x <= W - 3; x++) {
    if (x >= 59 && x <= 63) continue;                  // the shrine approach stays clear
    if (x >= SHOP.x0 + 3 && x <= SHOP.x0 + 7) continue;  // the shop's mouth
    for (const y of [FRONT_Y0, FRONT_Y0 + 1]) {
      const r = hh(x, y, seed ^ 0x77);
      if (r > (y === FRONT_Y0 ? 0.55 : 0.2)) continue;
      const k = pickW(FRONT_LIST, hh(x, y, seed ^ 0x99));
      Q(k, x, y, (k === 'jp_bicycle' ? (hh(x, y, 3) < 0.5 ? 0 : 2) : 0) as Rot, { v: V(6, x, y) });
    }
  }
  // set pieces on the strip
  Q('jp_vending', 41, 16, 0, { v: 0 }); Q('jp_vending', 74, 16, 0, { v: 2 });
  Q('jp_postbox', 49, 16, 0); Q('jp_tanuki', 29, 16, 0); Q('jp_bench', 86, 16, 0, { v: 2 }); Q('jp_trash_station', 47, 16, 0);
  Q('jp_jizo', 95, 16, 0, { v: 0 }); Q('jp_hokora', 97, 15, 0, { v: 1 });
  // the gutters both sides of the road: concrete covers and an iron grate every few metres
  for (let x = 14; x <= W - 2; x++) {
    b.obj('jp_drain', x, ROAD_Y0, 1, { v: x % 5 === 2 ? 1 : 0 }, { oz: -0.3 });
    b.obj('jp_drain', x, ROAD_Y1, 3, { v: x % 6 === 4 ? 1 : 0 }, { oz: 0.3 });
  }
  // things left lying in the road: umbrellas, a lost geta, leaves
  for (let k = 0; k < 9; k++) { const x = 16 + Math.floor(hh(k, 1, seed) * 90), y = ROAD_Y0 + 1 + Math.floor(hh(k, 2, seed) * 4); if (k % 3 === 0) Q('jp_umbrella_broken', x, y, 0, { v: k }); else f.floorLoot('jp_street', x, y); }
  // the verge (y 24..26): poles and their wires, lantern posts, trees, a bench, the second vending machine
  const poles = [16, 28, 40, 52, 64, 76, 88, 100];
  poles.forEach((x, i) => P('jp_pole', x, 24, 2, { v: i, span: i < poles.length - 1 ? -(poles[i + 1] - x) : 0 }));
  for (let x = 19; x <= W - 3; x += 6) if (!poles.includes(x)) Q('jp_lantern_post', x, 25, 0, { v: (x / 6) | 0 });
  const VERGE_TREES = ['jp_tree_maple', 'jp_tree_cherry', 'jp_tree_persimmon', 'jp_tree_maple', 'jp_tree_pine', 'jp_tree_cherry'];
  for (let x = 22, i = 0; x <= W - 4; x += 9, i++) Q(VERGE_TREES[i % VERGE_TREES.length], x, 26, 0, { v: i });
  for (let x = 15; x <= W - 3; x++) { const r = hh(x, 26, seed ^ 0x33); if (r < 0.22) Q('jp_hydrangea', x, 26, 0, { v: V(4, x, 26) }); else if (r < 0.3) Q('jp_higanbana', x, 25, 0, { v: x }); }
  Q('jp_bench', 33, 25, 2, { v: 1 }); Q('jp_jizo', 58, 25, 2, { v: 1 }); Q('jp_bicycle', 70, 25, 1, { v: 2 }); Q('jp_trash_bags', 82, 25, 0, { v: 1 });
  Q('jp_umbrella_broken', 45, 25, 0, { v: 1 }); Q('jp_umbrella_broken', 91, 24, 0, { v: 4 });
  // the low stone wall along the stream, gaps for the paths
  b.hwall(14, W - 2, 27, 'jp_ishigaki');
  for (const x of [22, 30, 56, 57, 58, 90, 91]) b.gap(x, 27, 0);

  // ============================================================ behind the houses: yards, the back lane, alleys
  P('jp_kura', 21, 7, 0); P('jp_kura', 44, 7, 0);
  P('jp_well', 25, 8, 0); P('jp_laundry', 17, 9, 0, { v: 1 }); P('jp_laundry', 47, 10, 0, { v: 2 });
  P('jp_tree_persimmon', 27, 3, 0, { v: 1 }); P('jp_tree_maple', 18, 3, 0, { v: 2 }); P('jp_tree_cherry', 48, 3, 0, { v: 1 });
  P('jp_trash_station', 33, 2, 0); P('jp_beer_crates', 29, 6, 0, { v: 1 }); P('jp_boxes', 41, 6, 0, { v: 2 });
  P('jp_bicycle', 24, 5, 0, { v: 3 }); P('jp_potted_plants', 19, 11, 0, { v: 2 }); P('jp_rain_barrel', 23, 11, 0);
  P('jp_hydrangea', 16, 6, 0, { v: 1 }); P('jp_hydrangea', 37, 3, 0, { v: 2 }); P('jp_rock', 15, 9, 0, { v: 1 });
  for (const [x, y] of [[29, 9], [41, 11], [49, 8]] as const) P('jp_umbrella_broken', x, y, 0, { v: x });
  // the bamboo behind it all, against the fence
  for (let x = 14; x < 52; x++) if (hh(x, 1, seed ^ 0x21) < 0.5 && isOpen(z, x, 2)) Q('jp_bamboo', x, 2, 0, { v: x });

  // ============================================================ the shrine
  P('jp_torii', 60, 16, 0);
  for (const y of [14, 13, 12, 11]) P('jp_torii_small', 61, y, 0, { v: y });
  for (const y of [10, 13]) { P('jp_stone_lantern', 59, y, 0, { v: y }); P('jp_stone_lantern', 63, y, 0, { v: y + 1 }); }
  P('jp_komainu', 59, 8, 3, { v: 0 }); P('jp_komainu', 63, 8, 1, { v: 1 });
  P('jp_haiden', 59, 2, 0);
  P('jp_saisen', 61, 6, 0);
  P('jp_chozuya', 55, 7, 0);
  P('jp_ema_board', 66, 7, 0, { v: 0 });
  P('jp_omikuji', 66, 4, 0); P('jp_hokora', 70, 4, 0, { v: 0 });
  P('jp_stone_lantern', 57, 3, 0, { v: 2 }); P('jp_stone_lantern', 65, 2, 0, { v: 3 });
  P('jp_tree_cherry', 53, 3, 0, { v: 3 }); P('jp_tree_maple', 69, 8, 0, { v: 4 }); P('jp_tree_pine', 72, 3, 0, { v: 1 });
  P('jp_salt_cone', 60, 9, 0); P('jp_salt_cone', 62, 9, 0);
  for (let k = 0; k < 4; k++) f.floorLoot('jp_shrine', 54 + k * 5, 5 + (k % 2) * 3);
  // ============================================================ the graveyard
  for (let x = 90; x <= 106; x += 2) for (let y = 3; y <= 9; y += 3) if (hh(x, y, seed ^ 0x47) < 0.8) Q('jp_grave', x, y, 0, { v: V(5, x, y) });
  for (let k = 0; k < 26; k++) { const x = 86 + Math.floor(hh(k, 11, seed) * 22), y = 2 + Math.floor(hh(k, 12, seed) * 9); Q('jp_higanbana', x, y, 0, { v: k }); }
  P('jp_tree_maple', 87, 3, 0, { v: 5 }); P('jp_bamboo', 108, 3, 0, { v: 2 }); P('jp_bamboo', 108, 7, 0, { v: 4 });
  P('jp_jizo', 89, 10, 0, { v: 1 }); P('jp_jizo', 91, 11, 0, { v: 0 }); P('jp_stone_lantern', 88, 6, 0, { v: 1 });

  // ============================================================ south: the bridge, the paddies, the pond, the field
  for (let y = 28; y <= 31; y++) { P('jp_bridge_rail', 55, y, 1, { v: y === 28 || y === 31 ? 0 : 1 }); P('jp_bridge_rail', 59, y, 1, { v: y === 28 || y === 31 ? 0 : 1 }); }
  for (let x = 14; x <= W - 2; x++) for (const y of [28, 31]) { const r = hh(x, y, seed ^ 0x13); if (r < 0.28 && isOpen(z, x, y)) Q('jp_reeds', x, y, 0, { v: x }); }
  for (const x of [26, 34, 42]) P('jp_lantern_post', x, 33, 0, { v: x });
  P('jp_rock', 46, 40, 0, { v: 2 }); P('jp_rock', 22, 57, 0, { v: 3 }); P('jp_hokora', 47, 34, 0, { v: 0 });
  // the pond: a stone edge set all round the water, pebbles and weed on the bed, lilies on the open water,
  // reeds in the shallows and on the bank, rocks, a lantern down at the water; the kappa's stone on the north bank
  const wetAt = (x: number, y: number) => !!z.floorAt(x, y)?.water;
  for (let y = 41; y <= 65; y++) for (let x = 54; x <= 79; x++) {
    const fl = z.floorAt(x, y)?.key, r = hh(x, y, seed ^ 0x61), r2 = hh(x, y, seed ^ 0x65);
    const water = fl === 'jp_pond' || fl === 'jp_pond_mid' || fl === 'jp_pond_deep';
    if (water) {
      const e = (wetAt(x, y - 1) ? 0 : 1) | (wetAt(x + 1, y) ? 0 : 2) | (wetAt(x, y + 1) ? 0 : 4) | (wetAt(x - 1, y) ? 0 : 8);
      // (the bank stones are bedded up from 0.3 under the bank, not from the bed, so they stand proud of the water)
      if (e) { Q('jp_pond_edge', x, y, 0, { v: V(4, x, y), e, y: -0.3 - z.heightAt(x, y) }); if (r2 < 0.3) Q('jp_reeds', x, y, 0, { v: x + y }); continue; }
      // (floating: raised from the bottom to the still surface, just under the bank's height)
      if ((fl !== 'jp_pond' && r < 0.15) || (fl === 'jp_pond' && r < 0.06)) Q('jp_lilypads', x, y, 0, { v: V(8, x, y), y: -0.015 - z.heightAt(x, y) });
      else if (r2 < 0.62) Q('jp_pond_floor', x, y, 0, { v: V(6, x, y) });
    }
    else if (fl === 'jp_earth' && r < 0.2) Q('jp_reeds', x, y, 0, { v: x });
    else if (fl === 'jp_earth' && r < 0.27) Q('jp_rock', x, y, 0, { v: V(4, x, y) });
  }
  // a snow-viewing lantern down on the south-west bank, right at the water
  for (let a = 3.6; a < 4.4; a += 0.05) {
    const x = Math.floor(POND.cx + Math.cos(a) * POND.rx * 1.08), y = Math.floor(POND.cy + Math.sin(a) * POND.ry * 1.08);
    if (z.floorAt(x, y)?.key === 'jp_earth' && isOpen(z, x, y) && (wetAt(x + 1, y) || wetAt(x, y + 1) || wetAt(x, y - 1))) { P('jp_stone_lantern', x, y, 0, { v: 2 }); break; }
  }
  P('jp_kappa_shrine', 66, 43, 2);
  P('jp_stone_lantern', 62, 43, 0, { v: 0 }); P('jp_stone_lantern', 70, 43, 0, { v: 1 });
  P('jp_bench', 67, 41, 2); P('jp_veg_crates', 59, 42, 0, { v: 1 });
  // lanterns round the bank (they go out with the rest after dark)
  for (const [x, y] of [[55, 55], [77, 55], [62, 61], [70, 61]] as const) P('jp_lantern_post', x, y, 0, { v: x + y });
  P('jp_tree_cherry', 53, 47, 0, { v: 2 }); P('jp_tree_cherry', 80, 51, 0, { v: 5 }); P('jp_tree_maple', 75, 43, 0, { v: 1 }); P('jp_tree_pine', 56, 60, 0, { v: 2 }); P('jp_tree_cherry', 66, 64, 0, { v: 4 });
  for (const [x, y] of [[61, 41], [72, 41], [54, 53], [79, 57]] as const) Q('jp_hydrangea', x, y, 0, { v: x });
  // the bamboo grove south-west, and along the south fence
  for (let y = 37; y <= H - 3; y++) for (let x = 1; x <= 13; x++) if (hh(x, y, seed ^ 0x81) < 0.42 && x !== 8 && x !== 3) Q('jp_bamboo', x, y, 0, { v: x + y });
  for (let x = 14; x <= 53; x++) if (hh(x, H - 2, seed ^ 0x83) < 0.4) Q('jp_bamboo', x, H - 2, 0, { v: x });
  // the persimmon orchard and the spider-lily field east
  for (let x = 84; x <= 106; x += 4) for (let y = 35; y <= 49; y += 4) Q('jp_tree_persimmon', x, y, 0, { v: x + y });
  for (let k = 0; k < 60; k++) { const x = 82 + Math.floor(hh(k, 21, seed) * 27), y = 52 + Math.floor(hh(k, 22, seed) * 17); Q('jp_higanbana', x, y, 0, { v: k }); }
  P('jp_hokora', 96, 56, 0, { v: 1 }); for (let k = 0; k < 4; k++) P('jp_jizo', 88 + k, 62, 0, { v: k });
  P('jp_stone_lantern', 93, 56, 0, { v: 2 }); P('jp_stone_lantern', 99, 56, 0, { v: 3 });

  // ============================================================ light: warm pools along the street (the props carry their own)
  // a low gold wash from the west end, the light that never finishes going
  b.light(8, 18, 'sodium', { color: 0xffa860, intensity: 0.7, radius: 14, y: 6, circuit: C_OUT });
  b.light(61, 5, 'lamp', { color: 0xffb070, intensity: 0.8, radius: 7, y: 3, circuit: C_OUT });
  b.light(66, 46, 'lamp', { color: 0xa8c8ff, intensity: 0.45, radius: 9, y: 4, circuit: C_OUT });
  b.light(66, 57, 'lamp', { color: 0xffc488, intensity: 0.6, radius: 11, y: 5, circuit: C_OUT });
  b.flag(1, 1, W - 2, H - 2, TF.OUTDOOR);
  for (let y = SHOP.y0; y <= SHOP.y1; y++) for (let x = SHOP.x0; x <= SHOP.x1; x++) z.flags[z.idx(x, y)] &= ~TF.OUTDOOR;

  // ============================================================ meta, env, inhabitants
  z.meta.kisaragi = {
    tree: KS_TREE,
    pond: { ...POND },
    kappaShrine: [66.5, 43.5], shrine: [61.5, 6.5], torii: [61.5, 16.5], station: [7.5, 15.5],
    shop: [SHOP.x0, SHOP.y0, SHOP.x1, SHOP.y1],
    // the fox wedding comes up the road from the east, through the torii, up to the hall
    wedding: [[108.5, 20.5], [90, 20.5], [75, 20.5], [61.5, 20.5], [61.5, 16.5], [61.5, 10.5], [61.5, 7.2]],
    // where the wall comes up: the alleys, the approach to the pond, the graveyard path, the back lane
    nurikabe: [[29, 10, 1, 1], [41, 10, 1, 1], [48, 11, 2, 1], [56, 36, 3, 1], [87, 12, 2, 1], [22, 31, 1, 1]],
    lanes: [[14, 108, 20.5], [14, 52, 4.5]],
  };
  z.meta.noWeather = true;
  z.meta.terminalLore = ['terminal_generic'];
  z.power.set(C_OUT, true); z.power.set(C_SHOP, true);
  z.env = {
    ...z.env,
    ambient: 0x9c98a8, ambientI: 0.6, fog: 0x8a8aa8, fogNear: 30, fogFar: 92, void: 0x283048, temp: 21,
    sky: true, sun: 0xffb46e, sunI: 0.98, skyColor: 0x92aee0, outdoorAmbient: 0xaaa8b8,
    grade: 'kisaragi', reverb: 'outdoor', ambience: 'kisaragi', music: 'musicbox', weather: 'none',
  };
  z.spawnTable = [['yk_kasa', 1], ['yk_chochin', 0.7]];
  z.creatureCap = 6;
  return b;
}

// ============================================================ the dagashi-ya
function shop(c: Ctx) {
  const { z, b, f, rng } = c;
  const { x0, y0, x1, y1, div } = SHOP;
  b.roomWalls(x0, y0, x1, y1, 'jp_shopwall');
  b.paper(x0, y0, x1, y1, 'jp_wall_shop');
  b.paper(x0, y1 + 1, x1, y1 + 1, 'jp_wall_machiya'); b.paper(x0 - 1, y0, x0 - 1, y1, 'jp_wall_machiya'); b.paper(x1 + 1, y0, x1 + 1, y1, 'jp_wall_machiya'); b.paper(x0, y0 - 1, x1, y0 - 1, 'jp_wall_machiya');
  b.hwall(x0, x1, div, 'jp_shopwall');
  b.addRoom('Dagashi-ya', 'store', x0, div, x1, y1, { circuit: C_SHOP, temp: 23, lootMul: 1.3 });
  b.addRoom('The Back Room', 'living', x0, y0, x1, div - 1, { circuit: C_SHOP, temp: 24, lootMul: 1.2 });
  // the shopfront: open across the middle, glass either side; the curtain doorway to the back
  for (const x of [x0 + 4, x0 + 5, x0 + 6]) b.arch(x, y1 + 1, 0);
  for (const x of [x0 + 1, x0 + 2, x1 - 2, x1 - 1]) b.window(x, y1 + 1, 0);
  b.arch(x0 + 5, div, 0);
  b.door(x0 + 2, y0, 0, 'door_wood', { open: false });
  for (let x = x0; x <= x1; x++) mount(b, 'jp_eave', x, y1 + 1, 'n');
  mount(b, 'jp_noren', x0 + 5, y1 + 1, 'n', { v: 0 });
  mount(b, 'jp_kanban', x0 + 5, y1 + 1, 'n');
  b.obj('jp_chochin', x0 + 3, y1 + 1, 0, {}, { oz: 0.35 }); b.obj('jp_chochin', x0 + 7, y1 + 1, 0, {}, { oz: 0.35 });
  mount(b, 'jp_noren', x0 + 5, div, 'n', { v: 1 });
  // the front room
  force(c, 'jp_shop_counter', x0 + 7, div + 1, 0);
  force(c, 'jp_oden_pot', x0 + 9, div + 1, 0);
  force(c, 'jp_candy_jars', x0 + 6, div + 1, 0, { v: 1 });
  force(c, 'jp_snack_rack', x0 + 2, div + 2, 0, { v: 0 });
  force(c, 'jp_ice_freezer', x0 + 1, y1, 0);
  force(c, 'jp_candy_jars', x0 + 8, y1, 0, { v: 2 });
  force(c, 'jp_ramune_cooler', x0 + 9, y1, 0);
  for (const y of [div + 1, div + 2, div + 3]) force(c, 'jp_snack_wall', x0, y, 3, { v: y });
  force(c, 'jp_toy_shelf', x1, div + 2, 1, { v: 0 });
  mount(b, 'jp_mask_wall', x1, div + 1, 'e', { v: 1 });
  mount(b, 'jp_hanging_snacks', x0 + 1, div, 'n', { v: 0 }); mount(b, 'jp_hanging_snacks', x0 + 3, div, 'n', { v: 2 });
  mount(b, 'jp_calendar', x0 + 9, div, 'n');
  force(c, 'jp_shop_lamp', x0 + 3, div + 2, 0); force(c, 'jp_shop_lamp', x0 + 7, div + 3, 0);
  // the mess: stock never unpacked, empties waiting to go back, umbrellas left by customers years ago
  force(c, 'jp_boxes', x0 + 3, div + 3, 1, { v: 2 }); force(c, 'jp_boxes', x0 + 2, y1, 0, { v: 0 });
  force(c, 'jp_beer_crates', x1, y1 - 1, 0, { v: 1 }); force(c, 'jp_umbrella_stand', x0, y1, 0, { v: 1 });
  force(c, 'jp_umbrella_broken', x0 + 7, y1, 2, { v: 2 });
  decal(z, 'hd_damp', x0 + 2.5, div + 2.2, 1.6, 1.0, 0.8, undefined, 0.22);
  // the back room: kotatsu and cushions facing the television, the altar, the step chest, the shelf, the phone
  force(c, 'jp_showa_tv', x0 + 4, y0, 0);
  force(c, 'jp_kotatsu', x0 + 4, y0 + 2, 0);
  for (const [dx, dy, v] of [[-1, 0, 0], [1, 0, 1], [0, 1, 2]] as const) force(c, 'jp_zabuton', x0 + 4 + dx, y0 + 2 + dy, 0, { v });
  force(c, 'jp_senpuki', x0 + 6, y0 + 1, 1);
  force(c, 'jp_butsudan', x0 + 8, y0, 0);
  force(c, 'jp_tansu', x0 + 1, y0, 0);
  force(c, 'jp_kitchen_shelf', x1, y0 + 1, 1);
  force(c, 'jp_pink_phone', x0, y0 + 2, 3);
  force(c, 'jp_shop_lamp', x0 + 4, y0 + 1, 0);
  // the grandmother's things out on the counter and the racks: real food, real coins
  const top = (key: string, x: number, zz: number, h: number) => itemAtW(z, rng, key, x, zz, h);
  top('jp_bekkoame', x0 + 7.35, div + 1.55, 0.92); top('jp_five_yen', x0 + 8.55, div + 1.6, 0.92); top('jp_konpeito', x0 + 6.4, div + 1.7, 0.7);
  top('jp_umaibo', x0 + 2.4, div + 2.75, 0.52); top('jp_squid', x0 + 3.3, div + 2.6, 0.79); top('jp_oden', x0 + 9.4, div + 1.75, 0.95);
  top('jp_ramune', x0 + 9.5, y1 + 0.5, 0.8); top('jp_mikan', x0 + 4.4, y0 + 2.4, 0.42); top('jp_onigiri', x0 + 8.4, y0 + 0.75, 0.7);
  f.floorItem('jp_capsule', x0 + 5, div + 3); f.floorItem('jp_menko', x0 + 4, y1);
  f.floorItem('jp_umaibo', x0 + 6, div + 2); f.floorItem('jp_capsule', x0 + 8, div + 3);
  // outside the shop: capsule machines, the vegetable stand, ramune on ice
  force(c, 'jp_gachapon', x0 + 1, y1 + 1, 0, { v: 0 }); force(c, 'jp_gachapon', x0 + 2, y1 + 1, 0, { v: 1 });
  force(c, 'jp_veg_crates', x1 - 1, y1 + 1, 0, { v: 0 }); force(c, 'jp_ramune_cooler', x1, y1 + 2, 0);
  force(c, 'jp_bench', x0 + 1, y1 + 3, 0);
  decal(z, 'hd_damp', x0 + 5.5, y1 + 1.6, 2.2, 1.2, 0.2, undefined, 0.35);
}

defZone({
  key: 'kisaragi', name: 'Kisaragi', W, H, depth: 3,
  blurb: 'The last car\'s far door opens on a country platform that is on no map. An old street of wooden houses under paper lanterns, always at the hour the light goes. Bow to the pond. Do not watch the wedding.',
  gen: (z, s) => { generateKisaragi(z, s); },
});
