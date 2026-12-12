// The rebuilt food and drink (round 38): a drawn aluminium soda can with its rolled lip and pull tab, a ribbed PET
// water bottle with the water line showing, a carton with its folded ears and wrapped straw, flow-wrapped bars
// with crimped seals, a sealed foil water pouch and a ribeye steak with its fat cap.
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { Kit, L, S, TAU, rtex, hash, mixC, lathe, cyl, rbox, slab, torus, tube, pillow, cushion, splitCaps, planarUV, deform, noise3, smooth2, type V3 } from './kit';
import * as THREE from 'three';

const star = (cx: number, cy: number, r0: number, r1: number, n: number, a0 = -Math.PI / 2): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r0 : r1, a = a0 + (i / (n * 2)) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number]; });

// ---------------------------------------------------------------- soda can
const L_SODA = rtex('rk_l_soda', 144, 60, (p) => {
  p.paint((_x, y) => mixC(0xd8303a, 0x9a1520, y / 60));
  p.paint((x, y) => { const yc = 36 + 7 * Math.sin((x / 144) * TAU + 0.6), d = Math.abs(y - yc); return d < 3.4 ? 0xf7f2e8 : d < 4.4 ? 0xe9b94c : null; });
  for (let i = 0; i < 34; i++) { const bx = hash(i, 1, 7) * 144, by = 5 + hash(i, 2, 7) * 50, r = 0.7 + hash(i, 3, 7) * 2.2; p.ring(bx, by, r * 0.5, r, 0xffffff, 0.5); }
  for (const cx of [36, 108]) {
    p.ell(cx, 21, 15.5, 15.5, 0xf7efdc); p.ring(cx, 21, 12.6, 14.2, 0xc61f2a); p.ell(cx, 21, 11.4, 11.4, 0xb71b26);
    p.poly(star(cx, 21, 4.2, 9.5, 5), 0xf2c64e); p.poly(star(cx, 21, 2.2, 5, 5), 0xfff4d0);
    p.text('330', cx - 9, 46.5, 1, 0xf7f2e8); p.text('mL', cx + 3.5, 46.5, 1, 0xf7f2e8);
  }
  p.rect(0, 2.2, 144, 0.9, 0xf0dcc0); p.rect(0, 56.8, 144, 0.9, 0xf0dcc0);
  p.rect(64, 9, 16, 19, 0xf6f0e4); p.rect(64, 9, 16, 3, 0x2a2224); p.print(65.5, 13.5, 13, 6, 2.4, 0.9, 0x5a3434, 3);
  p.barcode(130, 40, 11, 10, 5);
});
function sodaCan(mb: ModelBuilder) {
  const k = new Kit(), R = 0.033;
  k.add(lathe([[0, 0.009], [0.01, 0.0076], [0.018, 0.0042], [0.0234, 0.0007], [0.025, 0], [0.0268, 0.0006], [0.0304, 0.0038], [0.0326, 0.0088], [R, 0.012]], 56), L.alu());
  k.add(cyl(R, R, 0.086, 72, true).translate(0, 0.012, 0), L.label(L_SODA, S.plastic));
  k.add(lathe([[R, 0.098], [0.0319, 0.1028], [0.0294, 0.1078], [0.0274, 0.1113], [0.0267, 0.1139], [0.0269, 0.1157], [0.0261, 0.1169], [0.0249, 0.1163], [0.0244, 0.1136], [0.0236, 0.1125], [0, 0.1125]], 56), L.alu());
  // the tab (lying on the lid, its finger hole towards the back), its rivet and the scored opening at the front
  const tabO: [number, number][] = [], hole: [number, number][] = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; tabO.push([Math.cos(a) * 0.0058, 0.0016 + Math.sin(a) * 0.004]); }
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; tabO.push([Math.cos(a) * 0.0062, 0.0128 + Math.sin(a) * 0.0058]); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; hole.push([Math.cos(a) * 0.0037, 0.0118 + Math.sin(a) * 0.0028]); }
  k.add(slab(tabO, 0.0008, 0.0002, [hole], 6, 1), L.alu(0xc9ced4), [0, 0.1131, 0], [-Math.PI / 2, 0, 0]);
  k.add(cyl(0.0021, 0.0024, 0.0007, 16), L.alu(0xbfc4ca), [0, 0.1124, 0]);
  const score: V3[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; score.push([Math.sin(a) * 0.0052, 0.1126, 0.0105 + Math.cos(a) * 0.0068 * (Math.cos(a) > 0 ? 1 : 0.75)]); }
  k.add(tube(score, 0.00032, 48, 5, true), L.alu(0x8d9298));
  k.add(torus(0.0118, 0.00045, 5, 56), L.alu(0xa8adb3), [0, 0.1126, 0], [Math.PI / 2, 0, 0]);
  k.bake(mb);
}

// ---------------------------------------------------------------- water bottle
const L_WATER = rtex('rk_l_water', 128, 28, (p) => {
  p.paint((_x, y) => mixC(0xf4fafd, 0xa9d4ee, y / 28));
  const ridge = (x: number) => 15 - 6 * Math.abs(Math.sin((x / 128) * TAU * 2.5 + 0.4)) - 2.5 * Math.abs(Math.sin((x / 128) * TAU * 7));
  p.paint((x, y) => (y > ridge(x) && y < 21 ? mixC(0x3f7fc0, 0x23589a, (y - ridge(x)) / 8) : null));
  p.paint((x, y) => (y > ridge(x) && y < ridge(x) + 1.8 && ridge(x) < 11 ? 0xf6fbff : null));
  p.paint((x, y) => { const w = 22.5 + 0.9 * Math.sin((x / 128) * TAU * 6); return y > w && y < w + 1.2 ? 0xffffff : null; });
  p.rect(0, 24, 128, 4, 0x1f4f8e);
  p.print(4, 25, 50, 1, 2, 1, 0xdce9f6, 11);
  for (const cx of [20, 84]) { p.ell(cx, 5.5, 9, 3.6, 0x1f4f8e); p.text('500', cx - 7.5, 3, 1, 0xffffff); p.text('mL', cx + 4.6, 3, 1, 0xffffff); }
  p.barcode(55, 3, 9, 7, 13);
});
function waterBottle(mb: ModelBuilder) {
  const k = new Kit();
  const low: [number, number][] = [[0, 0.004], [0.011, 0.0032], [0.021, 0.0008], [0.026, 0], [0.0302, 0.0018], [0.0325, 0.0068], [0.0325, 0.05]];
  for (let i = 0; i < 7; i++) { const y = 0.052 + i * 0.008; low.push([0.0325, y], [0.0306, y + 0.0025], [0.0306, y + 0.0045], [0.0325, y + 0.007]); }
  low.push([0.0325, 0.165]);
  // the water inside shows through the plastic below the water line; above it the plastic is clear
  k.add(lathe(low, 64), L.glass(0x8fc6e2));
  k.add(lathe([[0.0325, 0.165], [0.0319, 0.1702], [0.0288, 0.1762], [0.0224, 0.1818], [0.0158, 0.1862], [0.0129, 0.1888], [0.0129, 0.1902], [0.0168, 0.1908], [0.0168, 0.1924], [0.0130, 0.193], [0.0130, 0.1946]], 64), L.glass(0xe2f0f6));
  k.add(torus(0.03255, 0.00045, 6, 72), L.glass(0xc4e2f0), [0, 0.165, 0], [Math.PI / 2, 0, 0]);
  k.add(cyl(0.0329, 0.0329, 0.044, 72, true).translate(0, 0.111, 0), L.label(L_WATER, S.paper));
  // the ribbed cap and its tamper ring
  const cap = deform(cyl(0.0147, 0.0147, 0.0118, 96, true, 0, TAU), (v) => {
    const a = Math.atan2(v.x, v.z), f = Math.cos(a * 30) > 0 ? 1.03 : 0.995;
    v.x *= f; v.z *= f;
  }, false);
  k.add(cap, L.plastic(0x2a5fb4), [0, 0.1952, 0]);
  k.add(lathe([[0.0147, 0.0118], [0.0141, 0.0124], [0.009, 0.0127], [0, 0.0128]], 48), L.plastic(0x2a5fb4), [0, 0.1952, 0]);
  k.add(cyl(0.0144, 0.0144, 0.0016, 48, true), L.plastic(0x2556a4), [0, 0.1936, 0]);
  k.bake(mb);
}

// ---------------------------------------------------------------- juice carton
const L_JUICE_F = rtex('rk_l_juice_f', 64, 96, (p) => {
  p.paint((_x, y) => mixC(0xf6a624, 0xe0581c, y / 96));
  p.paint((x, y) => { const w = 70 + 5 * Math.sin(x / 9); return y > w ? (y > w + 2 ? 0xfdf6e8 : 0xffffff) : null; });
  p.rect(0, 0, 64, 15, 0x2f7a35); p.rect(0, 15, 64, 1.2, 0xf6e9b0);
  p.rect(10, 4, 44, 6.5, 0xfdf6e8); p.print(13, 5.6, 38, 2, 2.2, 1.1, 0x2f7a35, 21);
  // the orange: rind, pith and segments
  p.ell(30, 44, 19, 19, 0xe9781a); p.ell(30, 44, 17.5, 17.5, 0xfbe7b8); p.ell(30, 44, 16, 16, 0xf59a22);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.line(30, 44, 30 + Math.cos(a) * 16, 44 + Math.sin(a) * 16, 1.1, 0xfde3a8); }
  p.ell(30, 44, 2.4, 2.4, 0xfde3a8);
  p.ell(46, 26, 8, 4, 0x3f9a3c); p.line(41, 28, 51, 24, 0.8, 0x2b6e2a); p.ell(50, 31, 6, 3, 0x4fae46);
  for (let i = 0; i < 7; i++) p.ell(8 + hash(i, 1, 31) * 50, 64 + hash(i, 2, 31) * 6, 1.2, 1.6, 0xf9c040);
  p.text('200', 16, 82, 1.4, 0xd25a1c); p.text('mL', 34, 82, 1.4, 0xd25a1c);
  p.print(8, 90, 48, 1, 2, 0.9, 0x9a6a4a, 23);
});
const L_JUICE_S = rtex('rk_l_juice_s', 40, 96, (p) => {
  p.paint((_x, y) => mixC(0xf6a624, 0xe0581c, y / 96));
  p.rect(0, 0, 40, 15, 0x2f7a35);
  p.rect(4, 22, 32, 44, 0xfdf6e8); p.rect(4, 22, 32, 3.5, 0x2a2420);
  p.print(6, 28, 28, 12, 3, 0.9, 0x5a4a3a, 25);
  p.barcode(9, 72, 22, 12, 27);
});
function juiceBox(mb: ModelBuilder) {
  const k = new Kit(), W = 0.062, H = 0.096, D = 0.04, e = 0.0004;
  k.add(rbox(W, H, D, 0.0028, 3), L.paper(0xf2e6d4), [0, H / 2, 0]);
  const fw = W - 0.006, fh = H - 0.006, sw = D - 0.006;
  k.add(new THREE.PlaneGeometry(fw, fh), L.label(L_JUICE_F, S.paper), [0, H / 2, D / 2 + e]);
  k.add(new THREE.PlaneGeometry(fw, fh), L.label(L_JUICE_F, S.paper), [0, H / 2, -D / 2 - e], [0, Math.PI, 0]);
  k.add(new THREE.PlaneGeometry(sw, fh), L.label(L_JUICE_S, S.paper), [W / 2 + e, H / 2, 0], [0, Math.PI / 2, 0]);
  k.add(new THREE.PlaneGeometry(sw, fh), L.label(L_JUICE_S, S.paper), [-W / 2 - e, H / 2, 0], [0, -Math.PI / 2, 0]);
  // the top seal folded flat, the ears folded down the sides
  k.add(rbox(W * 0.98, 0.0012, 0.008, 0.0005, 1), L.paper(0xf0a838), [0, H + 0.0006, -0.004], [0.06, 0, 0]);
  for (const s of [-1, 1]) {
    const ear = slab([[-0.018, 0], [0.018, 0], [0, -0.012]], 0.0012, 0.0003, [], 4, 1);
    k.add(ear, L.paper(0xf2ab3a), [s * (W / 2 + 0.0012), H - 0.0025, 0], [0, s * Math.PI / 2, 0]);
  }
  // the straw hole's foil and the straw in its wrapper on the back
  k.add(cyl(0.0032, 0.0032, 0.0003, 20), L.foil(0xd8dcdf), [0.018, H, 0.008]);
  k.push([0.006, H * 0.5, -D / 2 - 0.0032], [0, 0, 0.18]);
  k.add(cyl(0.0029, 0.0029, 0.088, 16).translate(0, -0.044, 0), L.glass(0xe9eef0));
  k.add(cyl(0.0021, 0.0021, 0.084, 12).translate(0, -0.042, 0), L.plastic(0xf3d24a));
  for (const y of [-0.0445, 0.0445]) k.add(rbox(0.0068, 0.003, 0.0012, 0.0005, 1), L.glass(0xdfe6ea), [0, y, 0]);
  k.pop();
  k.bake(mb);
}

// ---------------------------------------------------------------- flow-wrapped bars
const L_CANDY = rtex('rk_l_candy', 128, 96, (p) => {
  p.paint((x, y) => mixC(0x4a2416, 0x2c130b, Math.abs(y - 48) / 48 + 0.1 * p.n(x, y, 12, 3)));
  // the red band across the top face and its gold edges
  p.poly([[30, 26], [62, 26], [96, 70], [64, 70]], 0xc0242c); p.line(30, 26, 64, 70, 1, 0xe8c25a); p.line(62, 26, 96, 70, 1, 0xe8c25a);
  p.poly(star(64, 48, 10, 18, 12, 0), 0xf2c94c); p.poly(star(64, 48, 8, 14, 12, 0.2), 0xfbe38a);
  p.rect(46, 43, 36, 10, 0x4a2416); p.rect(47, 44, 34, 8, 0xc0242c);
  for (let i = 0; i < 6; i++) p.rect(49.5 + i * 5.4, 45.5, 3.8, 5, 0xfff2d6);
  // chocolate chunks
  for (const [cx, cy] of [[20, 40], [26, 56], [104, 38], [108, 55]] as [number, number][]) { p.poly([[cx - 5, cy - 3], [cx + 4, cy - 4], [cx + 5, cy + 3], [cx - 4, cy + 4]], 0x6a3a22); p.poly([[cx - 4, cy - 2.5], [cx + 3, cy - 3.2], [cx + 1, cy - 0.5], [cx - 3, cy]], 0x8e5634); }
  p.rect(14, 28, 100, 0.8, 0xe8c25a); p.rect(14, 68, 100, 0.8, 0xe8c25a);
  // back: ingredients
  p.print(20, 4, 88, 5, 2.6, 0.9, 0xb89a7a, 41); p.print(20, 80, 88, 4, 2.6, 0.9, 0xb89a7a, 43);
  p.barcode(98, 84, 12, 7, 45);
  // crimped seals
  p.paint((x) => (x < 9 || x > 119 ? (Math.floor(x * 1.5) % 2 ? 0x8a6a4a : 0x5a3a24) : null));
});
function candyBar(mb: ModelBuilder) {
  const k = new Kit();
  k.add(pillow(0.124, 0.038, 0.0125, { n: 6, fin: 0.009, trans: 0.006, wrinkle: 0.00035, seed: 3 }), L.label(L_CANDY, S.plastic));
  k.bake(mb);
}

const L_RATION = rtex('rk_l_ration', 128, 128, (p) => {
  p.paint((x, y) => mixC(0x6a6c3a, 0x55572e, p.n(x, y, 10, 5, 2)));
  // the issue panel on the top face
  p.rect(20, 44, 88, 40, 0xcdbd8c); p.rect(21, 45, 86, 38, 0xd8c99a);
  p.rect(21, 47, 86, 11, 0x1f2016); p.text('2400', 30, 49.5, 1.4, 0xd8c99a);
  p.ring(90, 52.5, 3.4, 4.6, 0xd8c99a); p.text('M', 88.6, 50.5, 1, 0xd8c99a);
  p.print(25, 62, 78, 4, 3, 1.1, 0x2a2a1c, 51);
  p.rect(25, 76, 32, 4, 0x1f2016);
  // the tear notch arrow and its dashed line
  p.poly([[112, 60], [118, 64], [112, 68]], 0x1f2016);
  for (let y = 46; y < 84; y += 4) p.rect(113.5, y, 1, 2, 0x1f2016);
  // the back: instructions
  p.print(24, 8, 80, 7, 3.2, 1, 0xc4b88a, 53); p.print(24, 98, 80, 6, 3.2, 1, 0xc4b88a, 55);
  p.paint((x) => (x < 8 || x > 120 ? (Math.floor(x * 1.5) % 2 ? 0x8a8c56 : 0x4a4c28) : null));
});
function rationBar(mb: ModelBuilder) {
  const k = new Kit();
  k.add(pillow(0.12, 0.045, 0.021, { n: 8, fin: 0.008, trans: 0.007, wrinkle: 0.0005, seed: 7 }), L.label(L_RATION, S.plastic));
  k.bake(mb);
}

// ---------------------------------------------------------------- water pouch
const L_POUCH = rtex('rk_l_pouch', 72, 104, (p) => {
  p.paint((x, y) => mixC(0xd9dde0, 0xb8bec4, p.n(x, y, 6, 7, 2)));
  p.rect(6, 12, 60, 20, 0x2c64ae); p.rect(6, 31, 60, 1, 0x9cc8ec);
  p.print(10, 16, 52, 3, 4, 1.4, 0xeaf3fb, 61);
  // the drop
  p.ell(36, 62, 15, 15, 0x2c64ae);
  p.poly([[36, 40], [44.5, 56], [27.5, 56]], 0x2c64ae); p.ell(36, 62, 13.8, 13.8, 0x3f7cc6); p.poly([[36, 42.5], [43.4, 56.5], [28.6, 56.5]], 0x3f7cc6);
  p.ell(31, 60, 3, 5, 0xbfe0fb);
  p.text('350', 24, 82, 1.4, 0x2c64ae); p.text('mL', 41, 82, 1.4, 0x2c64ae);
  p.print(10, 92, 52, 2, 3, 1, 0x4a5258, 63);
  // the seal: crimped border, the tear notch and its line
  p.paint((x, y) => { const b = Math.min(x, y, 72 - x, 104 - y); return b < 5 ? (Math.floor((x + y) * 1.2) % 2 ? 0xe6e9ec : 0xa4abb2) : null; });
  p.poly([[64, 0], [72, 0], [72, 8]], 0x6a7178);
  for (let x = 8; x < 68; x += 4) p.rect(x, 7.5, 2, 0.8, 0x5a6168);
});
function waterPouch(mb: ModelBuilder) {
  const k = new Kit();
  const [top, bot] = cushion(0.095, 0.135, 0.015, 0.005, 0.0075, { p: 2.6, seg: 40, wrinkle: 0.0006, seed: 5 });
  k.add(top, L.label(L_POUCH, S.steel));
  k.add(bot, L.foil(0xc8cdd2));
  k.bake(mb);
}

// ---------------------------------------------------------------- raw steak
// the outline seen from above (+y towards the back), lean eye and the fat cap that hugs its top-left edge
const STEAK = smooth2([[-0.084, 0.004], [-0.07, 0.042], [-0.032, 0.058], [0.018, 0.054], [0.058, 0.046], [0.083, 0.016], [0.078, -0.026], [0.048, -0.054], [0.0, -0.058], [-0.046, -0.049], [-0.077, -0.028]], 64);
const SB = { x0: -0.095, y0: -0.07, w: 0.19, h: 0.14 };
const L_STEAK = rtex('rk_steak', 96, 72, (p) => {
  // muscle: deep red with lighter fibre bundles and dark wet pockets
  p.paint((x, y) => {
    const f = p.n(x, y, 9, 151, 3), g = p.n(x, y, 3, 152, 2), fib = 0.5 + 0.5 * Math.sin((x * 0.9 + y * 0.35 + 6 * p.n(x, y, 20, 156)) * 1.3);
    return mixC(mixC(0x8a1a20, 0xc4403c, f * 0.8 + fib * 0.2), 0x5e1016, Math.max(0, (g - 0.66) * 2.6));
  });
  // marbling: thin branching veins of fat, a soft pink halo round them
  p.paint((x, y) => {
    const m = Math.abs(p.n(x, y, 11, 153, 3) - 0.5), m2 = Math.abs(p.n(x, y, 5, 157, 2) - 0.5);
    if (m < 0.018 || (m2 < 0.012 && p.n(x, y, 16, 158) > 0.55)) return 0xf4e2d2;
    return m < 0.04 ? 0xd77a6c : null;
  });
  // the seam of fat between the eye and the cap (one arc, broken), and the fat kernel
  p.paint((x, y) => { const d = Math.abs(Math.hypot(x - 58, (y - 42) * 1.25) - 27), on = Math.atan2(y - 42, x - 58); return on < -0.4 && on > -2.9 && d < 1.3 + p.n(x, y, 4, 159) ? 0xf2dfcc : null; });
  p.ell(54, 40, 3.2, 2.4, 0xeed6c2); p.ell(54, 40, 1.8, 1.2, 0xfaeee2);
  for (let i = 0; i < 50; i++) p.ell(hash(i, 1, 9) * 96, hash(i, 2, 9) * 72, 0.5, 0.5, 0xf6c2b4, 0.7);
});
function meatRaw(mb: ModelBuilder) {
  const k = new Kit(), TH = 0.026, fatIdx = [58, 59, 60, 61, 62, 63, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  // the fat cap: the outline's top-left edge offset outwards (outwards is right of the walk on an anticlockwise outline)
  const area = STEAK.reduce((a, [x, y], i) => { const [x2, y2] = STEAK[(i + 1) % 64]; return a + x * y2 - x2 * y; }, 0), sg = area > 0 ? 1 : -1;
  const out: [number, number][] = [], inn: [number, number][] = [];
  for (const i of fatIdx) {
    const [x, y] = STEAK[i], [ax, ay] = STEAK[(i + 63) % 64], [bx, by] = STEAK[(i + 1) % 64];
    let nx = by - ay, ny = -(bx - ax); const l = Math.hypot(nx, ny) || 1; nx *= sg / l; ny *= sg / l;
    const t = Math.sin((fatIdx.indexOf(i) / (fatIdx.length - 1)) * Math.PI);
    out.push([x + nx * (0.003 + 0.013 * t), y + ny * (0.003 + 0.013 * t)]); inn.push([x, y]);
  }
  const bump = (v: THREE.Vector3) => { const t = (v.z + TH / 2) / TH; v.z += t * (noise3(v.x * 70, v.y * 70, 0, 4) * 0.0026 + noise3(v.x * 240, v.y * 240, 1, 5) * 0.0008); };
  const lean = slab(STEAK, TH, 0.0065, [], 8, 3);
  const [caps, walls] = splitCaps(lean);
  k.push([0, 0, 0], [-Math.PI / 2, 0, 0]);
  k.add(deform(planarUV(caps, 'xy', SB.x0, SB.y0, SB.w, SB.h), bump), L.label(L_STEAK, S.wet));
  k.add(deform(walls, bump), L.meat());
  const crescent = [...out, ...inn.reverse()];
  k.add(deform(slab(crescent, TH * 0.96, 0.0024, [], 8, 2), bump), L.fat(0xf0dcc4));
  k.pop();
  k.bake(mb);
}

export const FOOD: Record<string, (mb: ModelBuilder) => void> = {
  soda_can: sodaCan, water_bottle: waterBottle, juice_box: juiceBox, candy_bar: candyBar, ration_bar: rationBar, water_pouch: waterPouch, meat_raw: meatRaw,
};
