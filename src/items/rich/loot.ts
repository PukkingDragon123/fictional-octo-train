// The rebuilt common loot and tools (round 38): a spilled pile of struck coins, a D cell, a gauze roll with its
// tail and clip, a roll of duct tape peeling at the end, an amber pill bottle with spilled tablets, an open box of
// nails, a femur, a chef's knife with a full tang, the surveyor's build kit, and the taiyaki.
import type { ModelBuilder } from '../../gfx/modelBuilder';
import * as THREE from 'three';
import { Kit, L, S, TAU, rtex, hash, mixC, lathe, cyl, rbox, ball, slab, torus, tube, disc, annulus, ribbon, spiralTex, splitCaps, planarUV, deform, noise3, smooth2, offset2, type Look, type V3 } from './kit';

// ---------------------------------------------------------------- coins
const coinTex = (name: string, num: string) => rtex(name, 40, 40, (p) => {
  p.grey((x, y) => { const a = Math.atan2(y - 20, x - 20); return 0.84 + 0.06 * Math.cos(a * 2) + 0.05 * p.n(x, y, 10, 3); });
  // beaded border, laurel sprigs and the struck numeral (raised: lit top left, shadowed bottom right)
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; p.ell(20 + Math.cos(a) * 17.6, 20 + Math.sin(a) * 17.6, 0.75, 0.75, 0xffffff); }
  p.ring(20, 20, 18.8, 20, 0xb8b8b8);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + s * (0.5 + i * 0.32), cx = 20 + Math.cos(a) * 13.5, cy = 20 + Math.sin(a) * 13.5;
    p.ell(cx + 0.4, cy + 0.4, 1.6, 0.9, 0x8a8a8a); p.ell(cx, cy, 1.5, 0.85, 0xffffff);
  }
  const u = num.length > 1 ? 3 : 3.4, w = num.length * 4 * u - u;
  p.text(num, 20 - w / 2 + 0.7, 11.5 + 0.7, u, 0x7a7a7a); p.text(num, 20 - w / 2, 11.5, u, 0xffffff);
});
const C1 = coinTex('rk_coin1', '1'), C10 = coinTex('rk_coin10', '10'), C2 = coinTex('rk_coin2', '2');
function coin(k: Kit, r: number, t: number, look: Look, face: string, ring?: Look) {
  const f = 0.84;
  k.add(lathe([[r * f, t * 0.16], [r * 0.88, 0], [r * 0.97, 0], [r, t * 0.12], [r, t * 0.88], [r * 0.97, t], [r * 0.88, t], [r * f, t * 0.84]], 48), ring ?? look);
  k.add(disc(r * f, 40), { ...look, tex: face, uv: 'own' }, [0, t * 0.84, 0]);
  k.add(disc(r * f, 40), { ...look, tex: face, uv: 'own' }, [0, t * 0.16, 0], [Math.PI, 0, 0]);
}
function coins(mb: ModelBuilder) {
  const k = new Kit();
  const cu = L.copper(0xc27a4c), ni = L.chrome(0xcdd1d6), br = L.brass(0xd6b052);
  const kinds = [(): void => coin(k, 0.0096, 0.0016, cu, C1), (): void => coin(k, 0.0116, 0.0019, ni, C10), (): void => coin(k, 0.0128, 0.0021, ni, C2, br)];
  // a short stack
  let y = 0;
  for (let i = 0; i < 4; i++) { k.push([0.006 + (hash(i, 1, 3) - 0.5) * 0.0018, y, -0.005 + (hash(i, 2, 3) - 0.5) * 0.0018], [0, hash(i, 3, 3) * TAU, 0]); kinds[1](); k.pop(); y += 0.0019; }
  k.push([0.0068, y, -0.0058], [0.03, 1.2, 0]); kinds[2](); k.pop();
  // spilled around it, one leaning on the stack
  const flat: [number, number, number, number][] = [[-0.018, 0.004, 2, 0.4], [0.003, 0.017, 0, 1.9], [-0.012, -0.016, 1, 3.1], [-0.024, -0.012, 0, 5.2], [0.023, 0.012, 0, 0.9]];
  for (const [x, z, kind, a] of flat) { k.push([x, 0, z], [0, a, 0]); kinds[kind](); k.pop(); }
  k.push([0.0255, 0.0062, -0.006], [0.15, 0.3, 0.62]); kinds[0](); k.pop();
  k.bake(mb);
}

// ---------------------------------------------------------------- battery (D cell)
const L_BATT = rtex('rk_l_batt', 112, 60, (p) => {
  p.paint((x, y) => (y < 22 ? mixC(0xf0a040, 0xb85a18, Math.abs(y - 9) / 13) : mixC(0x2b2b30, 0x151517, (y - 22) / 38)));
  p.paint((x, y) => { const b = 22 + 3 * Math.sin((x / 112) * TAU * 2); return Math.abs(y - b) < 1.1 ? 0xd8dadc : null; });
  for (const cx of [28, 84]) {
    p.ell(cx, 11, 6.5, 6.5, 0x2b2b30); p.rect(cx - 4, 10, 8, 2, 0xf6f2e8); p.rect(cx - 1, 7, 2, 8, 0xf6f2e8);
    p.poly([[cx + 2, 28], [cx - 6, 41], [cx - 1, 41], [cx - 4, 52], [cx + 6, 37], [cx + 1, 37], [cx + 4, 28]], 0xf0a840);
    p.text('1.5V', cx - 7, 54, 1, 0xd8dadc);
  }
  p.print(48, 30, 18, 6, 3, 0.9, 0x8a8a90, 7);
  p.rect(110, 0, 2, 60, 0x0e0e10);
});
function battery(mb: ModelBuilder) {
  const k = new Kit(), R = 0.0165;
  k.add(lathe([[0, 0.0004], [0.0118, 0.0004], [0.0133, 0], [0.0157, 0], [R, 0.0008], [R, 0.0016]], 56), L.steel(0xb8bcc2));
  k.add(cyl(R + 0.0002, R + 0.0002, 0.0566, 72, true).translate(0, 0.0014, 0), L.label(L_BATT, S.plastic));
  k.add(torus(R - 0.0003, 0.0007, 6, 64), L.plastic(0x1c1c1e), [0, 0.0582, 0], [Math.PI / 2, 0, 0]);
  k.add(lathe([[R - 0.0008, 0.0584], [0.0151, 0.0594], [0.0121, 0.0597], [0.0057, 0.0597], [0.0048, 0.0599], [0.00455, 0.061], [0.0039, 0.0614], [0, 0.0614]], 56), L.chrome(0xd2d6db));
  k.bake(mb);
}

// ---------------------------------------------------------------- bandage roll
const SP_GAUZE = spiralTex('rk_sp_gauze', 0xf4f0e6, 0xc9c2b2, 9, 0.12);
const L_BAND = rtex('rk_l_band', 96, 16, (p) => {
  p.fill(0xf7f5ef); p.rect(0, 0, 96, 2.5, 0x2f6fb4); p.rect(0, 13.5, 96, 2.5, 0x2f6fb4);
  for (const cx of [16, 64]) { p.rect(cx - 4, 5.5, 8, 2, 0xc8302c); p.rect(cx - 1, 3, 2, 7, 0xc8302c); p.print(cx + 7, 5, 18, 2, 3, 0.9, 0x2f6fb4, cx); }
});
function bandage(mb: ModelBuilder) {
  const k = new Kit(), R = 0.021, W = 0.05;
  // the roll stood on its end: the layers spiral on top, the paper band round its middle
  k.add(cyl(R, R, W, 56, true), L.gauze());
  k.add(cyl(R + 0.0004, R + 0.0004, 0.016, 56, true).translate(0, W / 2 - 0.008, 0), L.label(L_BAND, S.paper));
  k.add(disc(R, 48), L.label(SP_GAUZE, S.cloth), [0, W, 0]);
  k.add(disc(R, 48), L.gauze(), [0, 0, 0], [Math.PI, 0, 0]);
  // the loose end unwinding off the side and curling out across the floor on its edge
  const path: V3[] = [];
  for (let i = 0; i <= 6; i++) { const a = -1.2 + (i / 6) * 1.2; path.push([Math.cos(a) * (R + 0.0003), 0, Math.sin(a) * (R + 0.0003)]); }
  path.push([R + 0.005, 0, 0.013], [R + 0.016, 0, 0.024], [R + 0.03, 0, 0.026], [R + 0.042, 0, 0.018], [R + 0.05, 0, 0.006]);
  const [face, back] = ribbon(path.map(([x, , z], i) => [x, W / 2 - (i > 6 ? (i - 6) * 0.0016 : 0), z] as V3), W * 0.97, [0, 1, 0], { segs: 48, twist: (t) => (t > 0.55 ? (t - 0.55) * 0.5 : 0) });
  k.add(face, L.gauze(0xece6da)); k.add(back, L.gauze());
  // the butterfly clip on the end
  k.push([R + 0.05, W / 2 - 0.007, 0.006], [0, 1.15, 0]);
  k.add(rbox(0.0008, 0.024, 0.0065, 0.0003, 1), L.steel(0xc0c4c8), [0.0006, 0, 0]);
  for (const s of [-1, 1]) k.add(rbox(0.0008, 0.004, 0.006, 0.0003, 1), L.steel(0xb0b4b8), [0.0002, s * 0.0128, 0], [s * 0.7, 0, 0]);
  k.pop();
  k.bake(mb);
}

// ---------------------------------------------------------------- duct tape
const TAPE_SIDE = rtex('rk_tape_side', 64, 32, (p) => p.paint((x, y) => {
  const l = (y * 2.6 + p.n(x, y, 16, 3) * 1.4) % 1;
  return mixC(0x8e9295, 0xb4b8bb, l < 0.5 ? 0.15 : 0.85);
}));
function ductTape(mb: ModelBuilder) {
  const k = new Kit(), R = 0.05, RI = 0.037, H = 0.048, RC = 0.035;
  k.add(cyl(R, R, H, 96, true), L.tape(0xaab0b4));
  k.add(annulus(RI, R, 96, 3), L.label(TAPE_SIDE, S.cloth), [0, H, 0]);
  k.add(annulus(RI, R, 96, 3), L.label(TAPE_SIDE, S.cloth), [0, 0, 0], [Math.PI, 0, 0]);
  // the cardboard core: its rim a hair proud, its inside facing in
  k.add(lathe([[RC, H + 0.0006], [RC, -0.0006]], 72), L.card(0xb28a58));
  k.add(annulus(RC, RI, 72, 1), L.card(0xc49a64), [0, H + 0.0006, 0]);
  k.add(annulus(RC, RI, 72, 1), L.card(0xc49a64), [0, -0.0006, 0], [Math.PI, 0, 0]);
  k.add(cyl(RI, RI, 0.0012, 72, true).translate(0, H - 0.0006, 0), L.card(0xa07c4c));
  // the loose end, lifting off the roll and curling out
  const path: V3[] = [];
  for (let i = 0; i <= 5; i++) { const a = -0.9 + (i / 5) * 0.9; path.push([Math.cos(a) * (R + 0.0003), 0, Math.sin(a) * (R + 0.0003)]); }
  path.push([R + 0.004, 0, 0.012], [R + 0.014, 0, 0.026], [R + 0.027, 0, 0.033], [R + 0.038, 0, 0.034]);
  const [face, back] = ribbon(path.map(([x, , z], i) => [x, H / 2 - (i > 5 ? (i - 5) * 0.0012 : 0), z] as V3), H * 0.98, [0, 1, 0], { segs: 40, twist: (t) => (t > 0.5 ? (t - 0.5) * 0.25 : 0) });
  k.add(face, L.tape(0xd2d3cc)); k.add(back, L.tape(0xb0b6ba));
  k.bake(mb);
}

// ---------------------------------------------------------------- painkillers
const L_PILLS = rtex('rk_l_pills', 100, 40, (p) => {
  p.fill(0xf8f6f0);
  p.rect(0, 0, 100, 8, 0x2b5fa8); p.print(4, 2.5, 50, 1, 3, 1.4, 0xeef4fb, 3); p.rect(78, 1.5, 18, 5, 0xeef4fb); p.print(79.5, 3, 15, 1, 2, 1, 0x2b5fa8, 4);
  p.print(4, 12, 62, 6, 3.4, 1, 0x3a3a40, 5);
  p.rect(70, 12, 26, 16, 0xf2d24a); p.rect(71, 13, 24, 14, 0xf6dc66); p.print(73, 15, 20, 3, 3.4, 1, 0x3a3020, 6);
  p.barcode(70, 31, 24, 6, 9);
  p.rect(0, 38, 100, 2, 0x2b5fa8);
});
const PILLCAP = rtex('rk_pillcap', 40, 40, (p) => {
  p.grey((x, y) => 0.95 - 0.04 * p.n(x, y, 6, 3));
  p.ring(20, 20, 16.5, 17.5, 0xd8d8d8);
  for (const a0 of [0, Math.PI]) {
    for (let i = 0; i < 12; i++) { const a = a0 + 0.3 + i * 0.16; p.ell(20 + Math.cos(a) * 12, 20 + Math.sin(a) * 12, 1, 1, 0x9aa0a8); }
    const a = a0 + 0.3 + 12 * 0.16;
    p.poly([[20 + Math.cos(a) * 9.5, 20 + Math.sin(a) * 9.5], [20 + Math.cos(a) * 14.5, 20 + Math.sin(a) * 14.5], [20 + Math.cos(a + 0.3) * 12, 20 + Math.sin(a + 0.3) * 12]], 0x9aa0a8);
  }
  p.print(13, 18, 14, 2, 3, 1, 0xb0b4ba, 8);
});
function pill(k: Kit, kind: 'cap' | 'tab', p: V3, ry: number, rz = 0) {
  k.push(p, [0, ry, rz]);
  if (kind === 'cap') {
    const r = 0.0031, h = 0.0062, pts = (y0: number, s: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI / 2; return [Math.sin(a) * r, y0 + s * Math.cos(a) * r] as [number, number]; });
    const top: [number, number][] = [[r, 0], ...pts(h, 1).reverse()];
    k.push([0, r, 0], [0, 0, Math.PI / 2]);
    k.add(lathe(top, 20), L.plastic(0xc8302c)); k.add(lathe(top, 20), L.plastic(0xf2efe6), [0, 0, 0], [Math.PI, 0, 0]);
    k.pop();
  } else {
    k.add(lathe([[0, 0], [0.0036, 0], [0.0045, 0.0007], [0.0047, 0.0015], [0.0044, 0.0024], [0.0034, 0.003], [0, 0.0031]], 28), L.plastic(0xf4f2ec));
    k.add(rbox(0.0076, 0.0003, 0.0007, 0.0001, 1), L.plastic(0xc8c6c0), [0, 0.0031, 0]);
  }
  k.pop();
}
function painkillers(mb: ModelBuilder) {
  const k = new Kit(), R = 0.016;
  k.add(lathe([[0, 0.0008], [0.013, 0.0008], [0.0154, 0], [R, 0.0022], [R, 0.0462], [0.0153, 0.048], [0.0146, 0.0495], [0.0146, 0.0535]], 56), L.glass(0xc7701c));
  k.add(cyl(R + 0.0002, R + 0.0002, 0.032, 56, true, -0.39 * TAU, 0.78 * TAU).translate(0, 0.008, 0), L.label(L_PILLS, S.paper));
  const cap = deform(cyl(0.0178, 0.0178, 0.0165, 112, true), (v) => { const a = Math.atan2(v.x, v.z), f = Math.cos(a * 40) > 0.2 ? 1.025 : 0.995; if (v.y > 0.0012) { v.x *= f; v.z *= f; } }, false);
  k.add(cap, L.plastic(0xf3f1ea), [0, 0.0505, 0]);
  k.add(lathe([[0.0178, 0.0165], [0.0172, 0.0172], [0.0158, 0.0174]], 56), L.plastic(0xf0eee6), [0, 0.0505, 0]);
  k.add(disc(0.0158, 48), L.label(PILLCAP, S.plastic, 0xf4f2ec), [0, 0.0679, 0]);
  pill(k, 'tab', [0.027, 0, 0.004], 0.4); pill(k, 'tab', [0.034, 0, -0.008], 1.3);
  pill(k, 'cap', [0.03, 0, 0.016], 0.6); pill(k, 'cap', [0.041, 0, 0.003], 2.2);
  k.bake(mb);
}

// ---------------------------------------------------------------- box of nails
const L_NAILS = rtex('rk_l_nails', 96, 44, (p) => {
  p.paint((x, y) => mixC(0xc0965e, 0xa87e4a, p.n(x, y, 8, 3, 2)));
  p.rect(0, 0, 96, 9, 0x1e1c1a); p.print(4, 3, 56, 1, 3, 1.6, 0xe8d8b0, 5); p.text('50', 76, 2, 1, 0xe8d8b0); p.text('mm', 85, 2, 1, 0xe8d8b0);
  // the nail drawn at full size
  p.rect(14, 23, 54, 2.4, 0x1e1c1a); p.rect(11, 20, 3, 8.4, 0x1e1c1a); p.poly([[68, 23], [74, 24.2], [68, 25.4]], 0x1e1c1a);
  p.text('500', 14, 31, 1.6, 0x1e1c1a); p.print(42, 32, 46, 2, 3, 1, 0x3a2e22, 7);
  p.rect(0, 41, 96, 3, 0x1e1c1a);
});
const L_NAILS_S = rtex('rk_l_nails_s', 56, 44, (p) => {
  p.paint((x, y) => mixC(0xc0965e, 0xa87e4a, p.n(x, y, 8, 5, 2)));
  p.rect(0, 0, 56, 9, 0x1e1c1a); p.print(4, 14, 48, 6, 3.4, 1, 0x3a2e22, 9); p.barcode(16, 34, 24, 6, 11); p.rect(0, 41, 56, 3, 0x1e1c1a);
});
const NAIL = lathe([[0, 0], [0.0011, 0.0035], [0.0011, 0.0485], [0.0027, 0.049], [0.0028, 0.0496], [0.0024, 0.05], [0, 0.0501]], 6).translate(0, -0.025, 0);
function nails(mb: ModelBuilder) {
  const k = new Kit(), W = 0.09, H = 0.04, D = 0.06, t = 0.0016, e = 0.0003, card = L.card(0xb8905a);
  k.add(rbox(W, t, D, 0.0005, 1), card, [0, t / 2, 0]);
  k.add(rbox(W, H, t, 0.0005, 1), card, [0, H / 2, D / 2 - t / 2]);
  k.add(rbox(W, H, t, 0.0005, 1), card, [0, H / 2, -D / 2 + t / 2]);
  k.add(rbox(t, H, D - 2 * t, 0.0005, 1), card, [W / 2 - t / 2, H / 2, 0]);
  k.add(rbox(t, H, D - 2 * t, 0.0005, 1), card, [-W / 2 + t / 2, H / 2, 0]);
  k.add(new THREE.PlaneGeometry(W - 0.002, H - 0.002), L.label(L_NAILS, S.paper), [0, H / 2, D / 2 + e]);
  k.add(new THREE.PlaneGeometry(W - 0.002, H - 0.002), L.label(L_NAILS, S.paper), [0, H / 2, -D / 2 - e], [0, Math.PI, 0]);
  k.add(new THREE.PlaneGeometry(D - 0.002, H - 0.002), L.label(L_NAILS_S, S.paper), [W / 2 + e, H / 2, 0], [0, Math.PI / 2, 0]);
  k.add(new THREE.PlaneGeometry(D - 0.002, H - 0.002), L.label(L_NAILS_S, S.paper), [-W / 2 - e, H / 2, 0], [0, -Math.PI / 2, 0]);
  // the flaps: the back one stood up, the sides splayed, the front folded out
  const flap = (w: number, d: number, at: V3, r: V3) => k.add(rbox(w, 0.0012, d, 0.0004, 1).translate(0, 0, d / 2), L.card(0xc49c66), at, r);
  flap(W - 0.001, 0.028, [0, H, -D / 2 + 0.0006], [Math.PI - 1.85, Math.PI, 0]);
  flap(W - 0.001, 0.026, [0, H, D / 2 - 0.0006], [1.15, 0, 0]);
  k.push([W / 2 - 0.0006, H, 0], [0, Math.PI / 2, 0]); flap(D - 0.004, 0.022, [0, 0, 0], [1.05, 0, 0]); k.pop();
  k.push([-W / 2 + 0.0006, H, 0], [0, -Math.PI / 2, 0]); flap(D - 0.004, 0.022, [0, 0, 0], [1.05, 0, 0]); k.pop();
  // the nails heaped inside (the mass of them below in shadow), and a few spilled
  const steel = L.steel(0xb4b8bc);
  k.add(rbox(W - 2 * t - 0.001, 0.003, D - 2 * t - 0.001, 0.001, 1), L.steel(0x666a6e), [0, 0.0235, 0]);
  for (let i = 0; i < 34; i++) {
    const yaw = (hash(i, 1, 5) - 0.5) * 1.0, pitch = (hash(i, 2, 5) - 0.5) * 0.35, layer = hash(i, 3, 5);
    const x = (hash(i, 4, 5) - 0.5) * 0.034, z = (hash(i, 5, 5) - 0.5) * 0.026, y = 0.026 + layer * 0.011 + Math.max(0, 0.006 - Math.abs(x) * 0.2);
    k.add(NAIL, steel, [x, y, z], [pitch, yaw, Math.PI / 2 * (hash(i, 6, 5) > 0.5 ? 1 : -1)], 1);
  }
  for (const [x, z, a] of [[0.07, 0.012, 0.3], [0.064, -0.012, 1.4], [0.083, -0.002, 2.6]] as V3[]) k.add(NAIL, steel, [x, 0.0028, z], [0, a, Math.PI / 2]);
  k.bake(mb);
}

// ---------------------------------------------------------------- bone (a femur)
function bone(mb: ModelBuilder) {
  const k = new Kit(), Lb = 0.27, ivory = L.bone(0xe6d8b8), end = L.bone(0xdccaa2);
  const prof: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, y = t * Lb;
    const r = 0.0105 + 0.0085 * Math.pow(Math.abs(t - 0.5) * 2, 3.2) + (t > 0.5 ? 0.0012 : 0) * (t - 0.5);
    prof.push([i === 0 || i === 24 ? 0 : r, y]);
  }
  prof[0] = [0, 0.004]; prof[24] = [0, Lb - 0.004];
  const shaft = deform(lathe(prof, 28), (v) => { const t = v.y / Lb; v.x -= Math.sin(t * Math.PI) * 0.004; v.x += noise3(v.x * 120, v.y * 60, v.z * 120, 3) * 0.0009; v.z += noise3(v.x * 120, v.y * 60, v.z * 120, 4) * 0.0008; });
  k.push([0, 0, 0], [0, 0, -Math.PI / 2]);
  k.add(shaft, ivory);
  // the distal end: two condyles
  for (const s of [-1, 1]) k.add(deform(ball(0.0145, 20, 14), (v) => { v.x += noise3(v.x * 200, v.y * 200, v.z * 200, 7) * 0.0006; }), end, [0.002, Lb - 0.008, s * 0.0105], [0, 0, 0], [1.05, 0.95, 0.85]);
  // the proximal end: the head on its neck, the greater trochanter
  k.add(tube([[0, 0.022, 0], [0.002, 0.012, 0.009], [0.003, 0.004, 0.019]], 0.0088, 12, 10), ivory);
  k.add(ball(0.0158, 22, 16), end, [0.003, 0.0015, 0.0235]);
  k.add(deform(ball(0.0125, 18, 12), (v) => { v.y *= 1.4; }), end, [-0.006, 0.011, -0.006]);
  k.pop();
  k.bake(mb);
}

// ---------------------------------------------------------------- chef's knife
const EDGE: [number, number][] = [[-0.028, 0.002], [0.06, 0.0], [0.112, 0.004], [0.143, 0.0135], [0.158, 0.0225]];
const edgeY = (x: number) => { for (let i = 1; i < EDGE.length; i++) if (x <= EDGE[i][0]) { const [x0, y0] = EDGE[i - 1], [x1, y1] = EDGE[i]; return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0); } return 0.0225; };
const BLADE = rtex('rk_blade', 128, 32, (p) => {
  p.grey((x, y) => 0.84 + 0.08 * p.n(x, y, 40, 3, 2, 1.2) + 0.03 * p.n(x, y, 6, 4, 1, 0.6));
  // the ground edge follows the belly: a bright band and the line where the grind starts
  p.paint((X, Y) => { const x = (X / 128) * 0.19 - 0.03, y = (1 - Y / 32) * 0.042 - 0.001, d = y - edgeY(x); return d < 0.0036 ? 0xf4f6f8 : d < 0.0046 ? 0x8a8e94 : null; });
  // the maker's etch near the heel
  p.ell(18, 12, 6, 3.4, 0x9a9ea4, 0.8); p.ell(18, 12, 5, 2.5, 0xd6d9dc); p.print(14, 11, 8, 1, 2, 0.9, 0x8a8e94, 3);
});
function knifeKitchen(mb: ModelBuilder) {
  const k = new Kit(), steel = L.steel(0xd0d4d8);
  const blade = smooth2([[-0.028, 0.002], [0.06, 0.0], [0.112, 0.004], [0.143, 0.0135], [0.158, 0.0225], [0.132, 0.0335], [0.09, 0.039], [0.02, 0.04], [-0.028, 0.04]], 72);
  k.push([0, 0, 0], [0, 0, -0.03]);
  k.push([0, 0, 0], [-Math.PI / 2, 0, 0]);
  const [caps, walls] = splitCaps(slab(blade, 0.0022, 0.0006, [], 8, 1));
  k.add(planarUV(caps, 'xy', -0.03, -0.001, 0.19, 0.042), { ...steel, tex: BLADE, uv: 'own' });
  k.add(walls, steel);
  // the bolster and the handle: two scales riveted over the full tang
  k.add(slab([[-0.04, 0.008], [-0.028, 0.0015], [-0.026, 0.0415], [-0.04, 0.035]], 0.0094, 0.002, [], 4, 2), L.chrome(0xc8ccd2));
  const hnd = smooth2([[-0.04, 0.0095], [-0.07, 0.0075], [-0.1, 0.0085], [-0.142, 0.0055], [-0.156, 0.012], [-0.156, 0.03], [-0.145, 0.0365], [-0.1, 0.0345], [-0.04, 0.0335]], 64);
  k.add(slab(hnd, 0.0024, 0.0004, [], 6, 1), steel);
  for (const s of [-1, 1]) k.add(slab(hnd, 0.0068, 0.0026, [], 6, 3), L.plastic(0x1e1b1b), [0, 0, s * 0.0046]);
  for (const x of [-0.058, -0.095, -0.132]) k.add(cyl(0.0022, 0.0022, 0.0162, 20).translate(0, -0.0081, 0), L.chrome(0xd8dce0), [x, 0.021, 0], [Math.PI / 2, 0, 0]);
  k.pop(); k.pop();
  k.bake(mb);
}

// ---------------------------------------------------------------- the surveyor's build kit
const RULE = rtex('rk_rule', 128, 16, (p) => {
  p.paint((x, y) => mixC(0xf0c828, 0xd8a818, y / 16 + 0.1 * p.n(x, y, 12, 3)));
  for (let i = 0; i < 64; i++) { const x = 2 + i * 2, l = i % 10 === 0 ? 7 : i % 5 === 0 ? 5 : 3; p.rect(x, 0, 0.6, l, 0x1e1a10); }
  for (let i = 0; i < 6; i++) p.text(String(i + 1), 22 + i * 20, 9, 1, i % 2 ? 0xb8241c : 0x1e1a10);
  p.rect(0, 15.2, 128, 0.8, 0x8a6a10);
});
const PLAN = rtex('rk_plan', 64, 64, (p) => {
  p.paint((x, y) => mixC(0x2d5aa0, 0x244c8a, p.n(x, y, 16, 3, 2)));
  for (let i = 0; i < 64; i += 8) { p.rect(i, 0, 0.4, 64, 0x6a8cc4); p.rect(0, i, 64, 0.4, 0x6a8cc4); }
  p.rect(8, 10, 30, 0.8, 0xe8f0fa); p.rect(8, 10, 0.8, 22, 0xe8f0fa); p.rect(8, 32, 44, 0.8, 0xe8f0fa); p.rect(38, 10, 0.8, 22, 0xe8f0fa); p.rect(52, 18, 0.8, 15, 0xe8f0fa);
  p.ring(46, 46, 7, 7.8, 0xe8f0fa); p.line(8, 50, 30, 50, 0.6, 0xe8f0fa); p.print(10, 40, 22, 2, 3, 0.6, 0xc8d8f0, 5);
}, 0.1, 0.1);
function buildKit(mb: ModelBuilder) {
  const k = new Kit(), TR = 0.034, TL = 0.36, TZ = -0.028, LIFT = 0.0016;
  // the blueprint tube, its label band and end caps
  k.push([0, TR + LIFT, TZ], [0, 0, Math.PI / 2]);
  k.add(cyl(TR, TR, TL, 56, true).translate(0, -TL / 2, 0), L.card(0xb48c5c));
  k.add(cyl(TR + 0.0004, TR + 0.0004, 0.09, 56, true).translate(0, 0.03, 0), { ...L.paper(0xffffff), tex: PLAN });
  for (const s of [-1, 1]) {
    k.push([0, s * TL / 2, 0], [s < 0 ? Math.PI : 0, 0, 0]);
    k.add(lathe([[TR + 0.0018, -0.016], [TR + 0.0022, -0.004], [TR + 0.0012, 0.0005], [0.026, 0.0012], [0, 0.0012]], 48), L.plastic(0x26282a));
    k.pop();
  }
  k.pop();
  // the folding rule, folded and fanned a little, on top of the tube
  k.push([-0.02, TR * 2 + LIFT + 0.0004, TZ + 0.002]);
  for (let i = 0; i < 5; i++) {
    k.push([-0.055, i * 0.0031, 0], [0, (i % 2 ? 1 : -1) * 0.05 + i * 0.012, 0]);
    k.add(rbox(0.118, 0.0028, 0.0165, 0.0007, 1).translate(0.059, 0.0014, 0), L.paint(0xf0c428));
    k.add(new THREE.PlaneGeometry(0.114, 0.0155).rotateX(-Math.PI / 2), L.label(RULE, S.paint), [0.059, 0.00285, 0]);
    k.add(cyl(0.0034, 0.0034, 0.0032, 16), L.brass(), [0.003, -0.0002, 0]);
    k.pop();
  }
  k.pop();
  // the claw hammer lying on its side in front, head past the tube's end
  const HZ = 0.045;
  k.push([0.215, LIFT, HZ]);
  k.push([0, 0.011, 0], [-Math.PI / 2, 0, 0]);
  const head = smooth2([[-0.0115, -0.046], [0.0115, -0.046], [0.0104, -0.03], [0.0086, -0.019], [0.0128, -0.009], [0.013, 0.012], [0.0118, 0.03], [0.0062, 0.048], [-0.0036, 0.062], [-0.0128, 0.0705], [-0.0148, 0.0655], [-0.0088, 0.0525], [-0.0042, 0.0385], [-0.0058, 0.0245], [-0.013, 0.0165], [-0.013, -0.008], [-0.0086, -0.019], [-0.0104, -0.03]], 96);
  k.add(slab(head, 0.021, 0.0028, [], 8, 2), L.forged(0x8e949a));
  k.add(lathe([[0.0104, 0], [0.0108, 0.0018], [0.0099, 0.0032], [0, 0.0034]], 32), L.chrome(0xd6dade), [0, -0.0455, 0], [Math.PI, 0, 0]);
  const hnd = smooth2([[-0.012, -0.007], [-0.12, -0.0085], [-0.27, -0.0115], [-0.302, -0.0125], [-0.306, 0], [-0.302, 0.0125], [-0.27, 0.0115], [-0.12, 0.0085], [-0.012, 0.009]], 64);
  k.add(slab(hnd, 0.0185, 0.0068, [], 8, 3), L.wood(0xc8965a));
  k.add(slab(smooth2([[-0.19, -0.0102], [-0.304, -0.0128], [-0.308, 0], [-0.304, 0.0128], [-0.19, 0.0102]], 48), 0.0205, 0.007, [], 8, 3), L.rubber(0x262422));
  k.pop(); k.pop();
  // the belt round the bundle, and its buckle
  const T2 = TR * 2 + LIFT;
  const loop: V3[] = [[0, 0.0006, TZ - 0.006], [0, 0.012, TZ - TR - 0.0016], [0, TR + LIFT, TZ - TR - 0.0022], [0, T2 - 0.004, TZ - TR + 0.006], [0, T2 + 0.0176, TZ - 0.006], [0, T2 + 0.0172, TZ + 0.012], [0, T2 - 0.004, TZ + TR - 0.004], [0, 0.034, HZ - 0.006], [0, 0.0235 + LIFT, HZ + 0.009], [0, 0.01 + LIFT, HZ + 0.0142], [0, 0.0006, HZ + 0.005], [0, 0.0006, HZ - 0.03]];
  k.push([-0.016, 0, 0]);
  const [bf, bb] = ribbon(loop, 0.024, [1, 0, 0], { closed: true, segs: 80 });
  k.add(bf, L.leather(0x4e2e18)); k.add(bb, L.leather(0x74482a));
  // the buckle frame lies on the strap where it runs down the front of the tube, its prong across it
  k.push([0, 0.0525, 0.0235], [2.23, 0, 0]);
  k.add(slab([[-0.0165, -0.011], [0.0165, -0.011], [0.0165, 0.011], [-0.0165, 0.011]], 0.0026, 0.0008, [[[-0.0128, -0.0068], [0.0128, -0.0068], [0.0128, 0.0068], [-0.0128, 0.0068]]], 4, 1), L.brass(0xc8a050));
  k.add(cyl(0.0011, 0.0011, 0.017, 8).translate(0, -0.0085, 0), L.brass(0xd0aa58), [0, 0, -0.0012]);
  k.pop();
  k.pop();
  k.bake(mb);
}

// ---------------------------------------------------------------- taiyaki
const FISH = smooth2([[-0.05, 0.0], [-0.04, 0.019], [-0.016, 0.028], [0.012, 0.026], [0.036, 0.016], [0.046, 0.022], [0.062, 0.03], [0.068, 0.016], [0.063, 0.0], [0.068, -0.016], [0.062, -0.03], [0.046, -0.022], [0.036, -0.016], [0.012, -0.026], [-0.016, -0.028], [-0.04, -0.019]], 96);
const FB = { x0: -0.055, y0: -0.034, w: 0.128, h: 0.068 };
const TAI = rtex('rk_taiyaki', 112, 60, (p) => {
  const ix = (x: number) => ((x - FB.x0) / FB.w) * 112, iy = (y: number) => (1 - (y - FB.y0) / FB.h) * 60;
  p.paint((x, y) => mixC(0xd0882e, 0xa45a1c, Math.min(1, p.n(x, y, 10, 3, 2) * 0.8 + Math.abs(y - 30) / 60)));
  // the mould's scales, fins, gill and eye, raised: lit edges over browned grooves
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const cx = ix(-0.022 + c * 0.0095 + (r % 2) * 0.0047), cy = iy(0.014 - r * 0.0095);
    p.shape(cx - 5, cy - 5, cx + 5, cy + 5, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d > 3.2 && d < 4.2 && x > cx; }, 0x7a3e12);
    p.shape(cx - 5, cy - 5, cx + 5, cy + 5, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d > 2.2 && d < 3.2 && x > cx; }, 0xe8a850, 0.8);
  }
  p.ring(ix(-0.036), iy(0.006), 3.2, 4.6, 0x7a3e12); p.ell(ix(-0.036), iy(0.006), 2.6, 2.6, 0x5a2a0c); p.ell(ix(-0.037), iy(0.007), 1, 1, 0xf0c070);
  p.paint((x, y) => { const d = Math.abs(Math.hypot(x - ix(-0.05), (y - iy(0)) * 0.8) - 24); return d < 0.9 ? 0x7a3e12 : null; });
  for (let i = 0; i < 6; i++) p.line(ix(0.044 + i * 0.004), iy(0.003 + i * 0.0035), ix(0.06 + i * 0.0015), iy(0.022 + i * 0.001), 0.9, 0x7a3e12);
  for (let i = 0; i < 6; i++) p.line(ix(0.044 + i * 0.004), iy(-0.003 - i * 0.0035), ix(0.06 + i * 0.0015), iy(-0.022 - i * 0.001), 0.9, 0x7a3e12);
  for (let i = 0; i < 5; i++) p.line(ix(-0.01 + i * 0.006), iy(0.026), ix(-0.006 + i * 0.006), iy(0.02), 0.8, 0x8a4a18);
  for (let i = 0; i < 60; i++) p.ell(hash(i, 1, 4) * 112, hash(i, 2, 4) * 60, 0.5, 0.5, 0x6a3410, 0.6);
});
function taiyaki(mb: ModelBuilder) {
  const k = new Kit(), TH = 0.022;
  const puff = (v: THREE.Vector3) => {
    const t = (v.z + TH / 2) / TH, c = 1 - Math.min(1, Math.hypot((v.x - 0.0) / 0.055, v.y / 0.03));
    v.z = (v.z - (-TH / 2)) * (0.55 + 0.45 * Math.sqrt(Math.max(0, c))) - TH / 2 + t * noise3(v.x * 160, v.y * 160, 0, 6) * 0.0008;
  };
  const [caps, walls] = splitCaps(slab(FISH, TH, 0.006, [], 8, 3));
  k.push([0, 0, 0], [-Math.PI / 2, 0, 0]);
  k.add(deform(planarUV(caps, 'xy', FB.x0, FB.y0, FB.w, FB.h), puff), { tex: TAI, color: 0xffffff, surf: S.organic, uv: 'own' });
  k.add(deform(walls, puff), { tex: TAI, color: 0xc07a30, surf: S.organic });
  // the mould's flash: a thin crisp skirt round the middle
  k.add(slab(offset2(FISH, 0.0082), 0.0016, 0.0004, [offset2(FISH, 0.004).reverse()], 8, 1), { tex: TAI, color: 0xb06a28, surf: S.organic }, [0, 0, -TH * 0.22]);
  k.pop();
  k.bake(mb);
}

export const LOOT: Record<string, (mb: ModelBuilder) => void> = {
  coins, battery, bandage, duct_tape: ductTape, painkillers, nails, bone, knife_kitchen: knifeKitchen, build_kit: buildKit, jp_taiyaki: taiyaki,
};
