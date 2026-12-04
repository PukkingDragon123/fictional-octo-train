// Food you could eat: the shared textures and smooth shapes for food in the world (the Halcyon's buffet, plated
// dishes, the item models their icons are rendered from). Every surface is painted the way the real thing looks up
// close in the game's pixel style: grains, curds, crust and char, the fat glistening, sauce with the light standing
// on it, crumb, seeds, herbs. The shapes are smooth (their own normals, no facets): heaps, slices, rolls, sausages,
// leaves, berries, the level of a dish.
// Texture prefix: fd_
import * as THREE from 'three';
import { atlas, type AtlasRect } from '../gfx/atlas';
import { addTextureModule } from '../gfx/textures/index';
import { ModelBuilder } from '../gfx/modelBuilder';
import { mixHex, ph, type PixelCanvas } from '../gfx/pixel';

const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** tileable value noise (cell c px) 0..1 */
function vn(x: number, y: number, c: number, W: number, H: number, s: number) {
  const gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy, nx = Math.max(1, Math.round(W / c)), ny = Math.max(1, Math.round(H / c));
  const h = (i: number, j: number) => ph(wrap(i, nx), wrap(j, ny), s);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(gx, gy) * (1 - sx) + h(gx + 1, gy) * sx) * (1 - sy) + (h(gx, gy + 1) * (1 - sx) + h(gx + 1, gy + 1) * sx) * sy;
}
const wset = (pc: PixelCanvas, x: number, y: number, c: number) => pc.set(wrap(Math.round(x), pc.w), wrap(Math.round(y), pc.h), c);
const wbl = (pc: PixelCanvas, x: number, y: number, c: number, t: number) => pc.blend(wrap(Math.round(x), pc.w), wrap(Math.round(y), pc.h), c, t);
/** a soft blob of colour (wrapping) */
function dab(pc: PixelCanvas, cx: number, cy: number, rx: number, ry: number, c: number, t = 1, rot = 0) {
  const cs = Math.cos(rot), sn = Math.sin(rot), R = Math.ceil(Math.max(rx, ry)) + 1;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry, d = u * u + v * v;
    if (d <= 1) wbl(pc, cx + dx, cy + dy, c, t * (d > 0.6 ? 0.6 : 1));
  }
}
/** a glossy highlight: a short bright streak with a softer halo */
function gloss(pc: PixelCanvas, x: number, y: number, len: number, c = 0xffffff, t = 0.85, dir = 0) {
  for (let i = 0; i < len; i++) { const px = x + Math.cos(dir) * i, py = y + Math.sin(dir) * i; wbl(pc, px, py, c, t); wbl(pc, px, py + 1, c, t * 0.3); }
}

addTextureModule(() => {
  const A = atlas();
  // ---- steamed rice: hundreds of plump grains, each lit on top and shaded under, the gaps between them grey
  A.add('fd_rice', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xb6ab96, 0xcfc6b2, vn(x, y, 6, 48, 48, 9101))));
    for (let i = 0; i < 420; i++) {
      const x = ph(i, 1, 9102) * 48, y = ph(i, 2, 9102) * 48, a = ph(i, 3, 9102) * Math.PI;
      dab(pc, x, y, 2.1, 1.0, ph(i, 4, 9102) < 0.2 ? 0xe6dfcf : 0xf4efe2, 1, a);
      wbl(pc, x + Math.sin(a) * 0.9, y + Math.cos(a) * 0.9, 0xbfb49e, 0.5);
      if (ph(i, 5, 9102) < 0.3) wset(pc, x - Math.cos(a), y - Math.sin(a) * 0.6, 0xffffff);
    }
  }, 0.12, 0.12);
  // ---- scrambled eggs: soft folded curds, butter-yellow with paler tops and deeper folds, wet with butter; chives, pepper
  A.add('fd_egg', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xc89a3c, 0xe2bc58, vn(x, y, 6, 48, 48, 9111))));
    for (let i = 0; i < 130; i++) {
      const x = ph(i, 1, 9112) * 48, y = ph(i, 2, 9112) * 48, r = 1.6 + ph(i, 3, 9112) * 2.8, rot = ph(i, 5, 9112) * 3;
      // each curd: the shadow of its fold, the soft body, a pale buttery top, now and then a wet glint
      dab(pc, x + 0.6, y + 1, r, r * 0.68, 0xa87a2c, 0.45, rot);
      dab(pc, x, y, r * 0.92, r * 0.62, ph(i, 4, 9112) < 0.5 ? 0xf0cf68 : 0xf6dc84, 1, rot);
      dab(pc, x - r * 0.28, y - r * 0.22, r * 0.42, r * 0.26, 0xfff0bc, 0.55, rot);
      if (ph(i, 6, 9112) < 0.35) gloss(pc, x - r * 0.4, y - r * 0.3, 2, 0xfffbe8, 0.75);
    }
    for (let i = 0; i < 10; i++) { const x = ph(i, 1, 9113) * 48, y = ph(i, 2, 9113) * 48; wset(pc, x, y, 0x3e7a26); wset(pc, x + 1, y, 0x5aa03a); }
    for (let i = 0; i < 14; i++) wset(pc, ph(i, 1, 9114) * 48, ph(i, 2, 9114) * 48, 0x2a2018);
  }, 0.12, 0.12);
  // the curds heaped on top: the same butter-yellow, soft and speck-free (a lump's UVs gather at its crown, and the
  // chives and the pepper drew spokes there)
  A.add('fd_egg_curd', 16, 16, (pc) => pc.each((x, y) => pc.set(x, y, mixHex(0xe4bc54, 0xf8e08c, vn(x, y, 4, 16, 16, 9115)))), 0.06, 0.06);
  // ---- noodles in soy: glossy wheat strands looping over each other, dark sauce between, spring onion and sesame
  A.add('fd_noodle', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0x3a1c0c, 0x6a3a1a, vn(x, y, 6, 48, 48, 9121))));
    for (let k = 0; k < 26; k++) {
      const y0 = ph(k, 1, 9122) * 48, amp = 2 + ph(k, 2, 9122) * 5, fr = 0.12 + ph(k, 3, 9122) * 0.15, ph0 = ph(k, 4, 9122) * 6, vert = k % 3 === 0;
      for (let t = 0; t < 48; t += 0.5) {
        const u = t, v = y0 + Math.sin(t * fr + ph0) * amp;
        const [x, y] = vert ? [v, u] : [u, v];
        wset(pc, x, y + 1, 0x8a5020); wset(pc, x, y, 0xd89a48); wset(pc, x, y - 1, 0xf0c070);
        if (((t * 2) | 0) % 9 === k % 9) wset(pc, x, y - 1, 0xfff0c8);
      }
    }
    for (let i = 0; i < 18; i++) { const x = ph(i, 1, 9123) * 48, y = ph(i, 2, 9123) * 48; dab(pc, x, y, 1.2, 1.2, 0x5aa83a); wset(pc, x, y, 0xb8e070); }
    for (let i = 0; i < 26; i++) wset(pc, ph(i, 1, 9124) * 48, ph(i, 2, 9124) * 48, 0xf4ead0);
  }, 0.12, 0.12);
  // ---- sliced roast beef lying in its gravy: pink middles, a grey-brown band, the dark peppered crust, gravy glazing it
  A.add('fd_roast', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0x4a200c, 0x6a3214, vn(x, y, 6, 48, 48, 9131))));
    for (let i = 0; i < 9; i++) {
      const x = ph(i, 1, 9132) * 48, y = ph(i, 2, 9132) * 48, rx = 9 + ph(i, 3, 9132) * 5, ry = 5 + ph(i, 4, 9132) * 3, a = ph(i, 5, 9132) * 3;
      dab(pc, x, y, rx + 1, ry + 1, 0x2e1a10, 1, a);
      dab(pc, x, y, rx, ry, 0x8a5a44, 1, a);
      dab(pc, x, y, rx * 0.78, ry * 0.72, 0xc0645c, 1, a);
      dab(pc, x, y, rx * 0.55, ry * 0.5, 0xd47a6c, 1, a);
      for (let g = -3; g <= 3; g++) wbl(pc, x + g * 1.6 * Math.cos(a + 1.2), y + g * 1.6 * Math.sin(a + 1.2), 0xa84a44, 0.5);
      gloss(pc, x - rx * 0.5, y - ry * 0.55, 4, 0xf4c8a8, 0.7, a);
    }
    for (let i = 0; i < 40; i++) wset(pc, ph(i, 1, 9133) * 48, ph(i, 2, 9133) * 48, 0x1a0e08);
  }, 0.18, 0.18);
  // ---- the outside of a roast: deep mahogany crust, black char on the edges, fat glistening, herbs, salt
  A.add('fd_crust', 48, 48, (pc) => {
    pc.each((x, y) => {
      const n = vn(x, y, 8, 48, 48, 9141) * 0.6 + vn(x, y, 3, 48, 48, 9142) * 0.4;
      let c = mixHex(0x5a2a10, 0xa45a24, n);
      if (n < 0.28) c = mixHex(c, 0x1e120a, 0.7);
      if (ph(x, y, 9143) > 0.97) c = 0xf6d49a;
      pc.set(x, y, c);
    });
    for (let i = 0; i < 26; i++) { const x = ph(i, 1, 9144) * 48, y = ph(i, 2, 9144) * 48; gloss(pc, x, y, 3, 0xffe2b0, 0.65, ph(i, 3, 9144) * 3); }
    for (let i = 0; i < 30; i++) { const x = ph(i, 1, 9145) * 48, y = ph(i, 2, 9145) * 48; wset(pc, x, y, 0x3a5a1a); wset(pc, x + 1, y + 1, 0x52722a); }
    for (let i = 0; i < 40; i++) wset(pc, ph(i, 1, 9146) * 48, ph(i, 2, 9146) * 48, 0xf8f4ec);
  }, 0.2, 0.2);
  // ---- the cut face of a joint: crust ring, grey band, rosy middle, the grain running across it
  A.add('fd_slice', 32, 32, (pc) => {
    pc.each((x, y) => {
      const dx = (x + 0.5 - 16) / 16, dy = (y + 0.5 - 16) / 14, d = Math.hypot(dx, dy);
      let c = d > 0.92 ? 0x2e1a10 : d > 0.8 ? 0x7a4a34 : d > 0.66 ? mixHex(0x9a6a58, 0xb8706a, (0.8 - d) / 0.14) : mixHex(0xc85e5a, 0xdc8478, vn(x, y, 4, 32, 32, 9151));
      if (d < 0.8 && Math.sin((x + y * 0.4) * 1.3) > 0.85) c = mixHex(c, 0x9a3e3e, 0.35);
      if (d < 0.7 && ph(x, y, 9152) > 0.96) c = 0xf0d8c8;
      pc.set(x, y, c);
    });
  });
  // ---- sausages: taut glossy skins browned in streaks, grill marks across, a split where one burst
  A.add('fd_sausage', 32, 16, (pc) => {
    pc.each((x, y) => {
      let c = mixHex(0x7a3a1a, 0xb46a34, vn(x, y, 4, 32, 16, 9161));
      if (y < 4) c = mixHex(c, 0xd08a4a, 0.5);
      if (y > 12) c = mixHex(c, 0x4a2410, 0.5);
      if ((x % 10) < 2 && y > 3 && y < 12) c = mixHex(c, 0x241208, 0.75);
      pc.set(x, y, c);
    });
    for (let x = 0; x < 32; x += 3) gloss(pc, x, 3, 2, 0xffd8a0, 0.8);
  }, 0.1, 0.05);
  // ---- crisp bacon: rashers rippled, red meat and white fat in stripes, the edges gone brown and crisp
  A.add('fd_bacon', 32, 32, (pc) => {
    pc.each((x, y) => {
      const v = (y + Math.sin(x * 0.45) * 2) % 8;
      let c = v < 3 ? mixHex(0x86341e, 0xa2442c, vn(x, y, 4, 32, 32, 9171)) : v < 5 ? mixHex(0xd8b07a, 0xeacb9a, vn(x, y, 3, 32, 32, 9178)) : mixHex(0x6e2a18, 0x8c3822, vn(x, y, 4, 32, 32, 9172));
      if (vn(x, y, 6, 32, 32, 9173) > 0.58) c = mixHex(c, 0x5a2810, 0.62);
      pc.set(x, y, c);
    });
    for (let i = 0; i < 14; i++) gloss(pc, ph(i, 1, 9174) * 32, ph(i, 2, 9174) * 32, 2, 0xffe8d0, 0.7);
  }, 0.14, 0.14);
  // ---- a pan of bacon from above: rashers piled every which way (fat edge, lean, the fat seam, lean), rippled, crisp
  // and brown at the ends, shadowed where one lies on another, the rendered fat dark and glossy between them
  A.add('fd_bacon_bed', 64, 64, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0x2e1208, 0x542410, vn(x, y, 8, 64, 64, 9175))));
    for (let k = 0; k < 13; k++) {
      const cx = ph(k, 1, 9176) * 64, cy = ph(k, 2, 9176) * 64, a = ph(k, 3, 9176) * Math.PI, L = 38 + ph(k, 4, 9176) * 22, W = 8 + ph(k, 5, 9176) * 3, wob = ph(k, 6, 9176) * 6;
      const ca = Math.cos(a), sn = Math.sin(a);
      for (let t = -L / 2; t < L / 2; t += 0.5) {
        const off = Math.sin(t * 0.32 + wob) * 1.6;
        for (let w = -W / 2 - 1; w <= W / 2 + 1.5; w += 0.5) wbl(pc, cx + ca * t - sn * (w + off) + 1, cy + sn * t + ca * (w + off) + 1.5, 0x140602, 0.3);
      }
      for (let t = -L / 2; t < L / 2; t += 0.5) {
        const off = Math.sin(t * 0.32 + wob) * 1.6, end = Math.abs(t) / (L / 2), sh = 0.84 + 0.26 * Math.sin(t * 0.32 + wob + 1.2);
        for (let w = -W / 2; w <= W / 2; w += 0.5) {
          const q = (w + W / 2) / W, n = vn(cx + ca * t, cy + sn * t, 3, 64, 64, 9179);
          let c = q < 0.13 || q > 0.89 ? mixHex(0xd8ac74, 0xecc896, n) : q < 0.43 ? mixHex(0x8e3220, 0xaa4630, n) : q < 0.54 ? mixHex(0xdcb47e, 0xeccaa0, n) : mixHex(0x74281a, 0x92382a, n);
          if (end > 0.82 || ph(Math.round(t * 2) + 90, k, 9177) > 0.88) c = mixHex(c, 0x5a2410, 0.6);
          c = sh < 1 ? mixHex(0x1a0804, c, sh) : mixHex(c, 0xfff0e0, (sh - 1) * 0.5);
          wset(pc, cx + ca * t - sn * (w + off), cy + sn * t + ca * (w + off), c);
        }
      }
      gloss(pc, cx - sn * 2, cy + ca * 2, 4, 0xffe8d0, 0.55, a);
    }
  }, 0.2, 0.2);
  // ---- roast potatoes: golden, crisp at the edges, salt and rosemary on them
  A.add('fd_potato', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0x7a4a18, 0x9a6224, vn(x, y, 6, 48, 48, 9181))));
    for (let i = 0; i < 26; i++) {
      const x = ph(i, 1, 9182) * 48, y = ph(i, 2, 9182) * 48, r = 4 + ph(i, 3, 9182) * 3, a = ph(i, 4, 9182) * 3;
      dab(pc, x, y + 1, r + 1, r * 0.8 + 1, 0x5a3010, 1, a);
      dab(pc, x, y, r, r * 0.8, 0xd89a3a, 1, a);
      dab(pc, x - r * 0.2, y - r * 0.2, r * 0.6, r * 0.45, 0xf0c25a, 1, a);
      gloss(pc, x - r * 0.4, y - r * 0.4, 2, 0xfff0c0, 0.75);
      if (ph(i, 5, 9182) < 0.5) { wset(pc, x + r * 0.3, y, 0x3a5a1a); wset(pc, x + r * 0.3 + 1, y + 1, 0x3a5a1a); }
    }
    for (let i = 0; i < 40; i++) wset(pc, ph(i, 1, 9183) * 48, ph(i, 2, 9183) * 48, 0xfaf6ee);
  }, 0.16, 0.16);
  // ---- baked beans in tomato sauce: glossy orange beans, each with its highlight, in a red-orange sauce
  A.add('fd_beans', 32, 32, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xa8361a, 0xc84a22, vn(x, y, 4, 32, 32, 9191))));
    for (let i = 0; i < 70; i++) {
      const x = ph(i, 1, 9192) * 32, y = ph(i, 2, 9192) * 32, a = ph(i, 3, 9192) * 3;
      dab(pc, x, y, 2.2, 1.4, 0xd8783a, 1, a); dab(pc, x + 0.4, y + 0.5, 1.4, 0.7, 0xb85a2a, 0.6, a); wset(pc, x - 1, y - 1, 0xffd8a8);
    }
  }, 0.08, 0.08);
  // ---- salad leaves: crisp greens of every shade with their veins, red leaf, a glisten of dressing
  A.add('fd_salad', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0x2a4a14, 0x3a6a1c, vn(x, y, 6, 48, 48, 9201))));
    for (let i = 0; i < 40; i++) {
      const x = ph(i, 1, 9202) * 48, y = ph(i, 2, 9202) * 48, r = 4 + ph(i, 3, 9202) * 5, a = ph(i, 4, 9202) * 6.28, k = ph(i, 5, 9202);
      const base = k < 0.15 ? 0x8a2a4a : k < 0.45 ? 0x5aa02a : k < 0.75 ? 0x86c444 : 0xb8e070;
      dab(pc, x, y, r, r * 0.55, mixHex(base, 0x1a2a0a, 0.35), 1, a);
      dab(pc, x, y, r * 0.92, r * 0.48, base, 1, a);
      for (let t = -r * 0.8; t < r * 0.8; t++) wbl(pc, x + Math.cos(a) * t, y + Math.sin(a) * t, k < 0.15 ? 0xe8c8d8 : 0xe8f8c0, 0.6);
    }
    for (let i = 0; i < 16; i++) gloss(pc, ph(i, 1, 9203) * 48, ph(i, 2, 9203) * 48, 2, 0xffffff, 0.6);
  }, 0.16, 0.16);
  // ---- tomato (wedge skin and flesh), cucumber (the cut face: dark rind, pale flesh, seeds)
  A.add('fd_tomato', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, mixHex(0xc8201a, 0xe8402a, vn(x, y, 4, 16, 16, 9211)))); gloss(pc, 3, 3, 3, 0xffd8c8, 0.85); gloss(pc, 10, 9, 2, 0xffc0a8, 0.5); }, 0.05, 0.05);
  A.add('fd_cuke', 16, 16, (pc) => { pc.each((x, y) => { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8) / 8; pc.set(x, y, d > 0.9 ? 0x2a5a1a : d > 0.8 ? 0x8ab860 : d < 0.4 && ph(x, y, 9221) < 0.25 ? 0xe8f0c8 : 0xc8e4a0); }); });
  // ---- fruit: melon, honeydew, pineapple, grapes, strawberries with their seeds, blueberries; juice on all of it
  A.add('fd_fruit', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0x8a3a2a, 0xc8783a, vn(x, y, 6, 48, 48, 9231))));
    for (let i = 0; i < 34; i++) {
      const x = ph(i, 1, 9232) * 48, y = ph(i, 2, 9232) * 48, k = ph(i, 3, 9232);
      if (k < 0.22) { dab(pc, x, y, 4, 3.4, 0xe8803a); dab(pc, x - 1, y - 1, 2.4, 1.8, 0xf8a860); }
      else if (k < 0.4) { dab(pc, x, y, 4, 3.4, 0xb8d870); dab(pc, x - 1, y - 1, 2.4, 1.8, 0xd8f0a0); }
      else if (k < 0.55) { dab(pc, x, y, 4, 3.6, 0xf0c838); for (let j = -2; j <= 2; j++) wset(pc, x + j, y + j, 0xd8a020); }
      else if (k < 0.72) { dab(pc, x, y, 2.6, 2.6, k < 0.63 ? 0x5a2a5a : 0x8ab84a); wset(pc, x - 1, y - 1, 0xffffff); }
      else if (k < 0.88) { dab(pc, x, y, 3.2, 3.8, 0xd8202a); for (let j = 0; j < 5; j++) wset(pc, x + (ph(i, j, 9233) - 0.5) * 4, y + (ph(j, i, 9233) - 0.5) * 5, 0xf8e070); wset(pc, x, y - 4, 0x3a8a2a); }
      else { dab(pc, x, y, 2, 2, 0x2a2a6a); wset(pc, x - 1, y - 1, 0xa8b8e8); }
    }
    for (let i = 0; i < 20; i++) gloss(pc, ph(i, 1, 9234) * 48, ph(i, 2, 9234) * 48, 2, 0xffffff, 0.75);
  }, 0.16, 0.16);
  // ---- cake: sponge crumb (open, golden), cream (soft white with its piping), chocolate glaze (dark, glossy)
  A.add('fd_sponge', 16, 16, (pc) => { pc.each((x, y) => { let c = mixHex(0xd8a250, 0xf0c878, vn(x, y, 3, 16, 16, 9241)); if (ph(x, y, 9242) < 0.12) c = 0xa8722a; pc.set(x, y, c); }); }, 0.05, 0.05);
  A.add('fd_cream', 16, 16, (pc) => { pc.each((x, y) => { const r = Math.sin((x + y * 0.3) * 1.2) * 0.5 + 0.5; pc.set(x, y, mixHex(0xe8e0d0, 0xfffcf4, r * 0.7 + ph(x, y, 9251) * 0.3)); }); }, 0.06, 0.06);
  A.add('fd_choc', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, mixHex(0x2a140a, 0x4a2412, vn(x, y, 4, 16, 16, 9261)))); gloss(pc, 2, 3, 5, 0xc89070, 0.8); gloss(pc, 9, 10, 3, 0xa87050, 0.6); }, 0.08, 0.08);
  A.add('fd_berry', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, mixHex(0x8a0a1a, 0xc81a2a, vn(x, y, 4, 16, 16, 9271)))); gloss(pc, 3, 3, 2, 0xffd0d0, 0.9); for (let i = 0; i < 6; i++) wset(pc, ph(i, 1, 9272) * 16, ph(i, 2, 9272) * 16, 0xf0d070); }, 0.03, 0.03);
  A.add('fd_pastry', 16, 16, (pc) => { pc.each((x, y) => { const l = (y + Math.sin(x * 0.6)) % 4; pc.set(x, y, l < 1 ? 0xa86a24 : mixHex(0xd8a048, 0xf0c470, vn(x, y, 3, 16, 16, 9281))); }); }, 0.06, 0.06);
  // ---- a bread roll: a golden-brown crust, darker where it rose, a dusting of flour, the score across it
  A.add('fd_roll', 32, 32, (pc) => {
    pc.each((x, y) => {
      let c = mixHex(0x9a5a1c, 0xc88a3a, vn(x, y, 6, 32, 32, 9291) * 0.7 + vn(x, y, 2, 32, 32, 9292) * 0.3);
      if (ph(x, y, 9293) > 0.93) c = mixHex(c, 0xf4ecdc, 0.7);
      if (Math.abs(y - 16 - Math.sin(x * 0.3) * 2) < 1.2) c = mixHex(c, 0xf0d098, 0.7);
      pc.set(x, y, c);
    });
    for (let i = 0; i < 6; i++) gloss(pc, ph(i, 1, 9294) * 32, ph(i, 2, 9294) * 32, 3, 0xffe8b8, 0.5);
  }, 0.1, 0.1);
  A.add('fd_crumb', 16, 16, (pc) => { pc.each((x, y) => { let c = mixHex(0xe8d8b0, 0xf8ecd0, vn(x, y, 3, 16, 16, 9301)); if (ph(x, y, 9302) < 0.14) c = 0xc8b088; pc.set(x, y, c); }); }, 0.04, 0.04);
  // ---- soups and sauces: tomato soup with a cream swirl and herbs and the light on it; brown gravy; a gold curry
  A.add('fd_soup', 48, 48, (pc) => {
    pc.each((x, y) => {
      const a = Math.atan2(y - 24, x - 24), d = Math.hypot(x - 24, y - 24);
      let c = mixHex(0xb8321a, 0xd8502a, vn(x, y, 8, 48, 48, 9311));
      // one continuous cream spiral poured from the centre (a single arm, thinning to nothing at its outer end)
      const s = d / 5.5 - (a + Math.PI) / (Math.PI * 2), f = s - Math.floor(s);
      if (d > 1.5 && d < 16 && (f < 0.15 || f > 0.93)) c = mixHex(c, 0xf8e8d8, 0.8 * Math.min(1, (16 - d) / 5));
      pc.set(x, y, c);
    });
    for (let i = 0; i < 18; i++) { const x = ph(i, 1, 9312) * 48, y = ph(i, 2, 9312) * 48; wset(pc, x, y, 0x3a7a22); }
    for (let i = 0; i < 10; i++) { const x = ph(i, 1, 9313) * 48, y = ph(i, 2, 9313) * 48; dab(pc, x, y, 1.6, 1.2, 0xf0a050, 0.8); wset(pc, x - 1, y - 1, 0xfff0d0); }
    gloss(pc, 8, 10, 7, 0xffe0c8, 0.6); gloss(pc, 30, 34, 5, 0xffe0c8, 0.5);
  }, 0.2, 0.2);
  // a bead of oil floating on a soup: clear gold, brighter at its rim where the light bends through it
  A.add('fd_oil', 8, 8, (pc) => pc.each((x, y) => { const d = Math.hypot(x - 3.5, y - 3.5) / 3.6; pc.set(x, y, d > 0.8 ? 0xffd888 : mixHex(0xe89a30, 0xf6c060, d)); }), 0.01, 0.01);
  A.add('fd_gravy', 32, 32, (pc) => { pc.each((x, y) => pc.set(x, y, mixHex(0x3a1a0a, 0x5a2c12, vn(x, y, 6, 32, 32, 9321)))); for (let i = 0; i < 8; i++) gloss(pc, ph(i, 1, 9322) * 32, ph(i, 2, 9322) * 32, 4, 0xc8905a, 0.7); }, 0.16, 0.16);
  A.add('fd_curry', 48, 48, (pc) => {
    pc.each((x, y) => pc.set(x, y, mixHex(0xb8741a, 0xd8962a, vn(x, y, 6, 48, 48, 9331))));
    for (let i = 0; i < 22; i++) { const x = ph(i, 1, 9332) * 48, y = ph(i, 2, 9332) * 48, k = ph(i, 3, 9332); dab(pc, x, y, 3.2, 2.6, k < 0.5 ? 0xe8c890 : k < 0.8 ? 0xd86a2a : 0x6a9a2a, 1, k * 3); gloss(pc, x - 1, y - 1, 2, 0xfff0c0, 0.6); }
    for (let i = 0; i < 12; i++) gloss(pc, ph(i, 1, 9333) * 48, ph(i, 2, 9333) * 48, 3, 0xffe08a, 0.6);
  }, 0.18, 0.18);
  // ---- cereal: corn flakes (golden, curled, toasted edges), chocolate puffs, fruit rings
  A.add('fd_flakes', 32, 32, (pc) => {
    pc.each((x, y) => pc.set(x, y, 0x8a5a1a));
    for (let i = 0; i < 40; i++) { const x = ph(i, 1, 9341) * 32, y = ph(i, 2, 9341) * 32, a = ph(i, 3, 9341) * 3; dab(pc, x, y, 3.4, 2.2, 0xd89a3a, 1, a); dab(pc, x - 0.5, y - 0.5, 2.2, 1.3, 0xf0c060, 1, a); wset(pc, x + 2, y + 1, 0x8a4a1a); }
  }, 0.08, 0.08);
  A.add('fd_puffs', 32, 32, (pc) => {
    pc.each((x, y) => pc.set(x, y, 0x1e0e06));
    for (let i = 0; i < 70; i++) { const x = ph(i, 1, 9351) * 32, y = ph(i, 2, 9351) * 32; dab(pc, x, y, 1.8, 1.8, 0x5a2e16); wset(pc, x - 0.6, y - 0.6, 0x9a5a34); }
  }, 0.06, 0.06);
  A.add('fd_rings', 32, 32, (pc) => {
    const C = [0xe83a3a, 0xf0a020, 0xf0e040, 0x4ab84a, 0x9a5ad8, 0xf07ab0];
    pc.each((x, y) => pc.set(x, y, 0x6a4a2a));
    for (let i = 0; i < 46; i++) { const x = ph(i, 1, 9361) * 32, y = ph(i, 2, 9361) * 32, c = C[i % 6]; dab(pc, x, y, 2.4, 2.2, c); wset(pc, x, y, mixHex(c, 0x2a1a0a, 0.6)); wset(pc, x - 1, y - 1, 0xffffff); }
  }, 0.07, 0.07);
  // ---- juices behind glass: orange (pulp drifting in it), cranberry, lemon water (slices and ice)
  A.add('fd_juice_o', 16, 16, (pc) => { pc.each((x, y) => { let c = mixHex(0xf08a10, 0xf8b030, vn(x, y, 4, 16, 16, 9371)); if (ph(x, y, 9372) > 0.92) c = 0xffd880; pc.set(x, y, c); }); });
  A.add('fd_juice_r', 16, 16, (pc) => { pc.each((x, y) => { let c = mixHex(0xa8102a, 0xd02a3a, vn(x, y, 4, 16, 16, 9381)); if (ph(x, y, 9382) > 0.94) c = 0xff8898; pc.set(x, y, c); }); });
  A.add('fd_water', 16, 16, (pc) => { pc.each((x, y) => { let c = mixHex(0xc8e4e8, 0xe8f6f4, vn(x, y, 4, 16, 16, 9391)); if (ph(x, y, 9392) > 0.9) c = 0xffffff; pc.set(x, y, c); }); dab(pc, 5, 6, 2.6, 2.6, 0xf8f060); wset(pc, 5, 6, 0xfffff0); });
  // ---- hotel pans and cloches: brushed steel with the long lines in it and the light along the rim
  A.add('fd_steel', 32, 16, (pc) => { pc.each((x, y) => { let c = mixHex(0x9aa0a8, 0xd0d4da, vn(x, y, 8, 32, 16, 9401) * 0.6 + ph(x >> 2, y, 9402) * 0.4); if (y === 2) c = 0xf4f6f8; pc.set(x, y, c); }); }, 0.3, 0.15);
  // ---- white china: glazed, a faint blue line round the rim
  A.add('fd_china', 16, 16, (pc) => { pc.each((x, y) => pc.set(x, y, mixHex(0xe6e8ea, 0xffffff, vn(x, y, 4, 16, 16, 9411)))); }, 0.1, 0.1);
});

// ------------------------------------------------------------------ smooth shapes
type MBX = { vert: (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, c: number, shade: number, r: AtlasRect, emis: number, sway: number) => void; idx: number[]; vertexCount: number };
export interface BlobOpts { color?: number; emissive?: number; segs?: number; rings?: number; disp?: (th: number, phi: number) => number; uvs?: number; flatBottom?: boolean;
  /** bends the lump in its own space (before it moves to c): a curd folded over itself, a ribbon's wave */
  warp?: (x: number, y: number, z: number) => [number, number, number] }
/**
 * A smooth lump (an ellipsoid with radii rx, ry, rz at c, its own smooth normals), the surface pushed in and out by
 * disp(theta, phi); flatBottom squashes the underside onto its base. The texture tiles by its metres-per-repeat.
 */
export function lump(mb: ModelBuilder, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, tex: string, o: BlobOpts = {}) {
  const X = mb as unknown as MBX, T = atlas().get(tex), segs = o.segs ?? 12, rings = o.rings ?? 8, col = o.color ?? 0xffffff, e = o.emissive ?? 0, uvs = o.uvs ?? 1;
  const P: THREE.Vector3[][] = [];
  for (let j = 0; j <= rings; j++) {
    const row: THREE.Vector3[] = [], phi = (j / rings) * Math.PI;
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2, k = o.disp ? o.disp(th, phi) : 1;
      let y = Math.cos(phi) * ry * k;
      if (o.flatBottom && y < -ry * 0.35) y = -ry * 0.35 - (y + ry * 0.35) * 0.15;
      let lx = Math.sin(phi) * Math.cos(th) * rx * k, ly = y, lz = Math.sin(phi) * Math.sin(th) * rz * k;
      if (o.warp) [lx, ly, lz] = o.warp(lx, ly, lz);
      row.push(new THREE.Vector3(cx + lx, cy + ly, cz + lz));
    }
    P.push(row);
  }
  const N = (i: number, j: number) => {
    const a = P[Math.max(0, j - 1)][i], b = P[Math.min(rings, j + 1)][i], c = P[j][(i + segs - 1) % segs], d = P[j][(i + 1) % segs];
    const n = new THREE.Vector3().crossVectors(d.clone().sub(c), b.clone().sub(a));
    if (n.lengthSq() < 1e-12) return new THREE.Vector3(0, j === 0 ? 1 : -1, 0);
    return n.normalize();
  };
  const circ = Math.PI * (rx + rz);
  for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) {
    const base = X.vertexCount;
    for (const [ii, jj] of [[i + 1, j], [i + 1, j + 1], [i, j + 1], [i, j]]) {
      const p = P[jj][ii], n = N(ii % segs, jj);
      X.vert(p.x, p.y, p.z, n.x, n.y, n.z, (ii / segs) * circ / T.mw * uvs, (jj / rings) * Math.PI * ry / T.mh * uvs, col, 1, T, e, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** a sausage / noodle / bread stick: a smooth capsule from a to b with radius r (round ends) */
export function capsule(mb: ModelBuilder, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, tex: string, o: BlobOpts = {}) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1e-4;
  mb.push(); mb.translate(ax, ay, az);
  mb.matrix(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx / L, dy / L, dz / L))));
  const X = mb as unknown as MBX, T = atlas().get(tex), segs = o.segs ?? 10, capN = 4, col = o.color ?? 0xffffff, e = o.emissive ?? 0;
  // the profile along +x: [x, radius, normal x, normal radial]
  const prof: number[][] = [];
  for (let k = 0; k <= capN; k++) { const a = (Math.PI / 2) * (1 - k / capN); prof.push([-Math.sin(a) * r, Math.cos(a) * r, -Math.sin(a), Math.cos(a)]); }
  for (let k = 0; k <= capN; k++) { const a = (Math.PI / 2) * (k / capN); prof.push([L + Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)]); }
  const circ = Math.PI * 2 * r;
  for (let i = 0; i < prof.length - 1; i++) for (let sI = 0; sI < segs; sI++) {
    const base = X.vertexCount;
    for (const [ii, ss] of [[i, sI], [i, sI + 1], [i + 1, sI + 1], [i + 1, sI]]) {
      const [x, rr, nx, nr] = prof[ii], th = (ss / segs) * Math.PI * 2, k = o.disp ? o.disp(th, ii / (prof.length - 1) * Math.PI) : 1;
      X.vert(x, Math.cos(th) * rr * k, Math.sin(th) * rr * k, nx, Math.cos(th) * nr, Math.sin(th) * nr, (x + r) / T.mw, (ss / segs) * circ / T.mh, col, 1, T, e, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  mb.pop();
}
/** a flat disc of a surface (a soup, the bed of a dish): an ellipse of rx, rz at height y, its rim rising by lip */
export function sheet(mb: ModelBuilder, cx: number, y: number, cz: number, rx: number, rz: number, tex: string, o: { color?: number; emissive?: number; segs?: number; rect?: boolean; bump?: (x: number, z: number) => number } = {}) {
  const X = mb as unknown as MBX, T = atlas().get(tex), segs = o.segs ?? 10, col = o.color ?? 0xffffff, e = o.emissive ?? 0;
  const at = (u: number, v: number): THREE.Vector3 => {
    let px: number, pz: number;
    if (o.rect) { px = (u * 2 - 1) * rx; pz = (v * 2 - 1) * rz; }
    else { const a = u * Math.PI * 2, r = v; px = Math.cos(a) * rx * r; pz = Math.sin(a) * rz * r; }
    return new THREE.Vector3(cx + px, y + (o.bump ? o.bump(px, pz) : 0), cz + pz);
  };
  const G: THREE.Vector3[][] = [];
  for (let j = 0; j <= segs; j++) { const row: THREE.Vector3[] = []; for (let i = 0; i <= segs; i++) row.push(at(i / segs, j / segs)); G.push(row); }
  for (let j = 0; j < segs; j++) for (let i = 0; i < segs; i++) {
    const base = X.vertexCount;
    for (const [ii, jj] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) {
      const p = G[jj][ii];
      const a = G[jj][Math.min(segs, ii + 1)].clone().sub(G[jj][Math.max(0, ii - 1)]), b = G[Math.min(segs, jj + 1)][ii].clone().sub(G[Math.max(0, jj - 1)][ii]);
      let n = new THREE.Vector3().crossVectors(b, a);
      if (n.y < 0) n.negate();
      if (n.lengthSq() < 1e-12 || o.rect === undefined && jj === 0) n = new THREE.Vector3(0, 1, 0);
      n.normalize();
      X.vert(p.x, p.y, p.z, n.x, n.y, n.z, (p.x - cx) / T.mw + 0.5, (p.z - cz) / T.mh + 0.5, col, 1, T, e, 0);
    }
    const flip = !o.rect;
    if (flip) X.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

/** the pieces of a dish on its bed: at(i) gives the i'th spot on the surface, R(i, k) a stable random */
function pieces(mb: ModelBuilder, kind: FoodKind, n: number, at: (i: number) => [number, number, number], R: (i: number, k: number) => number) {
  switch (kind) {
    case 'roast': for (let i = 0; i < n; i++) { const [x, y, z] = at(i); mb.push(); mb.translate(x, y + 0.008, z); mb.rotateY(R(i, 3) * 6); mb.rotateX(0.25 + R(i, 4) * 0.3); lump(mb, 0, 0, 0, 0.05, 0.008, 0.032, 'fd_slice', { segs: 12, rings: 4, uvs: 0.6 }); mb.pop(); } break;
    case 'sausage': for (let i = 0; i < n; i++) { const [x, y, z] = at(i), a = R(i, 3) * 3; capsule(mb, x - Math.cos(a) * 0.04, y + 0.014, z - Math.sin(a) * 0.04, x + Math.cos(a) * 0.04, y + 0.016, z + Math.sin(a) * 0.04, 0.014, 'fd_sausage'); } break;
    case 'bacon': for (let i = 0; i < n + 5; i++) { const [x, y, z] = at(i), L = 0.06 + R(i, 4) * 0.03, wv = R(i, 5) * 6; mb.push(); mb.translate(x, y + 0.004 + R(i, 6) * 0.004, z); mb.rotateY(R(i, 3) * 6); mb.rotateZ((R(i, 7) - 0.5) * 0.12); sheet(mb, 0, 0, 0, L, 0.016, 'fd_bacon', { rect: true, segs: 12, bump: (px, pz) => 0.005 * Math.sin(px * 70 + wv) + 0.0015 * Math.sin(pz * 90 + px * 30) }); mb.pop(); } break;
    case 'potato': for (let i = 0; i < n + 4; i++) { const [x, y, z] = at(i); lump(mb, x, y + 0.012, z, 0.024 + R(i, 3) * 0.01, 0.018, 0.022, 'fd_potato', { segs: 8, rings: 6, disp: (th, phi) => 1 + 0.12 * Math.sin(th * 3 + i) * Math.sin(phi * 2) }); } break;
    case 'roll': for (let i = 0; i < n - 2; i++) { const [x, y, z] = at(i); lump(mb, x, y + 0.022, z, 0.04, 0.03, 0.034, 'fd_roll', { segs: 12, rings: 8, flatBottom: true, disp: (th, phi) => 1 - 0.06 * Math.exp(-((Math.cos(th) * Math.sin(phi)) ** 2) * 40) * (phi < 1.2 ? 1 : 0) }); } break;
    case 'salad': for (let i = 0; i < n + 6; i++) { const [x, y, z] = at(i); mb.push(); mb.translate(x, y + 0.01, z); mb.rotateY(R(i, 3) * 6); mb.rotateZ((R(i, 4) - 0.5) * 0.9); lump(mb, 0, 0, 0, 0.034, 0.006, 0.022, 'fd_salad', { segs: 10, rings: 4, disp: (th) => 1 + 0.18 * Math.sin(th * 7 + i) }); mb.pop(); }
      for (let i = 0; i < 4; i++) { const [x, y, z] = at(i + 20); lump(mb, x, y + 0.012, z, 0.016, 0.012, 0.016, i % 2 ? 'fd_tomato' : 'fd_cuke', { segs: 8, rings: 5 }); } break;
    case 'fruit': for (let i = 0; i < n + 6; i++) { const [x, y, z] = at(i), k = R(i, 5); if (k < 0.5) mb.box(x, y, z, 0.022, 0.02, 0.022, 'fd_fruit', { bevel: 0.004, color: k < 0.25 ? 0xffc890 : 0xe8ffb0 }); else lump(mb, x, y + 0.01, z, 0.011, 0.011, 0.011, k < 0.75 ? 'fd_berry' : 'fd_fruit', { segs: 8, rings: 6, color: k < 0.75 ? 0xffffff : 0x9a6ab8 }); } break;
    case 'noodle': for (let i = 0; i < n; i++) { const [x, y, z] = at(i), a = R(i, 3) * 6; for (let s = 0; s < 3; s++) { const a0 = a + s * 1.1, a1 = a0 + 1.1; capsule(mb, x + Math.cos(a0) * 0.03, y + 0.008, z + Math.sin(a0) * 0.03, x + Math.cos(a1) * 0.03, y + 0.012, z + Math.sin(a1) * 0.03, 0.004, 'fd_noodle', { color: 0xffe0a0 }); } } break;
    case 'egg': for (let i = 0; i < n * 3 + 5; i++) {
      // soft scrambled curds: plump, moist folds of just-set egg heaped on one another, creased where they folded over,
      // their edges soft and rounded, buttery pale to deep yellow; the later ones ride up on top of the heap
      const [x, y, z] = at(i), k = 0.62 + R(i, 4) * 0.5, L = 0.016 * k, W = 0.011 * k, T = 0.0046 * k, f = R(i, 6) * 6, fl = 1.4 + R(i, 7) * 1.2;
      mb.push(); mb.translate(x, y + 0.005 * k + (i > n * 2 ? 0.006 + R(i, 10) * 0.004 : 0), z); mb.rotateY(R(i, 3) * 6); mb.rotateZ((R(i, 5) - 0.5) * 1.1); mb.rotateX((R(i, 8) - 0.5) * 1.0);
      lump(mb, 0, 0, 0, L, T, W, 'fd_egg_curd', { segs: 18, rings: 10, color: [0xffffff, 0xfff6dc, 0xffe6a8, 0xfff0c4][Math.floor(R(i, 9) * 4)],
        disp: (th, phi) => 1 + 0.14 * Math.sin(th * 3 + f) * Math.sin(phi * 2) + 0.07 * Math.sin(th * 7 + phi * 5 + f),
        warp: (lx, ly, lz) => { const u = lx / L, v = lz / W; return [lx + 0.0012 * Math.sin(v * 2.4 + f), ly + 0.006 * k * (1 - u * u) * Math.sin(f + 1) + 0.0045 * k * v * v - 0.003 * k * u * u + 0.0018 * k * Math.sin(u * fl * 3 + f), lz + 0.0018 * Math.sin(u * 3.1 + f * 2)]; } });
      mb.pop();
    } break;
    case 'curry': for (let i = 0; i < n - 3; i++) { const [x, y, z] = at(i); lump(mb, x, y + 0.004, z, 0.018, 0.009, 0.016, 'fd_curry', { segs: 8, rings: 5, color: 0xfff0d8 }); } break;
    case 'rice': for (let i = 0; i < 3; i++) { const [x, y, z] = at(i); lump(mb, x, y + 0.004, z, 0.03, 0.012, 0.026, 'fd_rice', { segs: 10, rings: 5 }); } break;
    case 'beans': break;
    case 'soup': for (let i = 0; i < n + 8; i++) {
      // beads of oil from the cream and the butter, a few big, most small
      const [x, y, z] = at(i + 40), r = 0.0012 + R(i, 3) ** 2 * 0.0042;
      lump(mb, x, y + 0.0004, z, r, 0.0005, r * (0.8 + R(i, 4) * 0.3), 'fd_oil', { segs: 12, rings: 4 });
    } break;
    case 'cake': break;
  }
}
/** a white china plate (centre cx, cz, its foot on y, radius R): the foot ring, the well, the rim with a fine blue
 *  band on it. Returns the height of the well's floor. */
export function chinaPlate(mb: ModelBuilder, cx: number, y: number, cz: number, R: number, band = 0x5a78b8): number {
  const X = mb as unknown as MBX, T = atlas().get('fd_china'), S = 32;
  // the profile, outside to in over the top: [radius, height, normal radial, normal up, colour]
  const P: [number, number, number, number, number][] = [
    [R * 0.5, 0, -0.2, -1, 0xe8e4dc], [R * 0.56, 0.002, 0.6, -0.8, 0xf4f2ec], [R * 0.6, 0.004, 0.2, -1, 0xf0eee8], [R * 0.98, R * 0.11, 0.4, -0.9, 0xf8f6f2],
    [R, R * 0.125, 1, 0, 0xffffff], [R * 0.985, R * 0.14, 0.2, 1, 0xffffff], [R * 0.94, R * 0.13, -0.1, 1, band], [R * 0.9, R * 0.122, -0.1, 1, band],
    [R * 0.86, R * 0.115, -0.15, 1, 0xffffff], [R * 0.66, R * 0.045, -0.35, 0.95, 0xfcfcfa], [R * 0.6, R * 0.035, 0, 1, 0xfafaf8], [0, R * 0.035, 0, 1, 0xf8f8f6],
  ];
  for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < S; i++) {
    const base = X.vertexCount;
    for (const [kk, ii] of [[k, i], [k + 1, i], [k + 1, i + 1], [k, i + 1]]) {
      const [r, h, nr, ny, c] = P[kk], a = (ii / S) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), l = Math.hypot(nr, ny) || 1;
      X.vert(cx + ca * r, y + h, cz + sa * r, ca * nr / l, ny / l, sa * nr / l, ca * r / T.mw + 0.5, sa * r / T.mh + 0.5, c, 1, T, 0, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return y + R * 0.035;
}
/** a deep china bowl (soup, curry, cereal): foot on y, rim radius R, height H; returns the inside floor height */
export function chinaBowl(mb: ModelBuilder, cx: number, y: number, cz: number, R: number, H: number, band = 0x5a78b8): number {
  const X = mb as unknown as MBX, T = atlas().get('fd_china'), S = 28;
  const P: [number, number, number, number, number][] = [
    [R * 0.42, 0, 0, -1, 0xe8e4dc], [R * 0.46, 0.004, 0.7, -0.6, 0xf2f0ea], [R * 0.78, H * 0.35, 0.85, -0.5, 0xf8f6f2], [R * 0.98, H * 0.92, 1, -0.1, band],
    [R, H, 0.3, 1, 0xffffff], [R * 0.95, H * 0.97, -1, 0.2, 0xffffff], [R * 0.74, H * 0.4, -0.85, 0.5, 0xfcfcfa], [R * 0.4, H * 0.12, -0.3, 1, 0xfafaf8], [0, H * 0.1, 0, 1, 0xf8f8f6],
  ];
  for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < S; i++) {
    const base = X.vertexCount;
    for (const [kk, ii] of [[k, i], [k + 1, i], [k + 1, i + 1], [k, i + 1]]) {
      const [r, h, nr, ny, c] = P[kk], a = (ii / S) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), l = Math.hypot(nr, ny) || 1;
      X.vert(cx + ca * r, y + h, cz + sa * r, ca * nr / l, ny / l, sa * nr / l, ca * r / T.mw + 0.5, sa * r / T.mh + 0.5, c, 1, T, 0, 0);
    }
    X.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return y + H * 0.1;
}
/** a served portion mounded on a plate (centre cx, cz; resting on y; radius r): the bed heaped up and its pieces on it;
 *  a soup or a curry sits flat in its bowl at y */
export function portion(mb: ModelBuilder, kind: FoodKind, cx: number, y: number, cz: number, r: number, seed = 1, amount = 1) {
  if (amount <= 0.001) return;
  const F = FOOD[kind], liquid = kind === 'soup' || kind === 'curry';
  // (a liquid reaches a little under the china so its climbing edge meets the wall with no gap)
  const rr = r * (0.55 + 0.45 * Math.min(1, amount)) * (liquid ? 1.03 : 1), h = liquid ? 0 : rr * (kind === 'salad' || kind === 'noodle' ? 0.55 : 0.4);
  // a liquid's surface lies flat with a slow ripple and climbs the china at its edge (the meniscus)
  const men = (q: number) => { const t = Math.max(0, Math.min(1, (q - 0.8) / 0.2)); return 0.0034 * t * t * (3 - 2 * t) * t; };
  const heap = (x: number, z: number) => { const q = Math.min(1, Math.hypot(x, z) / rr); return liquid ? 0.0006 * Math.sin(x * 60 + seed) * Math.sin(z * 50) * (1 - q) + men(q) : h * Math.pow(1 - q * q, 0.7) + 0.002 * Math.sin(x * 71 + seed) * Math.sin(z * 63 - seed); };
  sheet(mb, cx, y, cz, rr, rr, F.bed, { segs: liquid ? 26 : 14, bump: heap });
  const R = (i: number, k: number) => ph(i, k, 9700 + seed * 37);
  const at = (i: number): [number, number, number] => { const a = R(i, 1) * Math.PI * 2, q = Math.sqrt(R(i, 2)) * rr * 0.72, x = Math.cos(a) * q, z = Math.sin(a) * q; return [cx + x, y + heap(x, z), cz + z]; };
  pieces(mb, kind, Math.max(2, Math.round(6 * Math.min(1, amount))), at, R);
}

/** a steel tray open at the top (bottom and four walls): its floor at y, walls h high */
export function openTray(mb: ModelBuilder, x: number, y: number, z: number, w: number, h: number, d: number, o: { color?: number }) {
  mb.box(x, y, z, w, 0.004, d, 'fd_steel', { color: o.color ?? 0xc8ccd2, bevel: false });
  for (const sx of [-1, 1]) mb.box(x + sx * (w / 2), y, z, 0.006, h, d, 'fd_steel', { bevel: false });
  for (const sz of [-1, 1]) mb.box(x, y, z + sz * (d / 2), w, h, 0.006, 'fd_steel', { bevel: false });
}
/** a rectangular rim (a frame of four strips b wide, h thick) round an opening: outer size w x d, bottom at y */
export function rimFrame(mb: ModelBuilder, x: number, y: number, z: number, w: number, d: number, b: number, h: number, o: { color?: number; bevel?: number }) {
  const P = { color: o.color ?? 0xe8ecf0, bevel: o.bevel ?? (false as const) };
  for (const sz of [-1, 1]) mb.box(x, y, z + sz * (d / 2 - b / 2), w, h, b, 'fd_steel', P);
  for (const sx of [-1, 1]) mb.box(x + sx * (w / 2 - b / 2), y, z, b, h, d - b * 2, 'fd_steel', P);
}

// ------------------------------------------------------------------ dishes of food (a bed at a level, the pieces on it)
export type FoodKind = 'rice' | 'egg' | 'noodle' | 'roast' | 'sausage' | 'bacon' | 'potato' | 'beans' | 'salad' | 'fruit' | 'soup' | 'curry' | 'roll' | 'cake';
/** what each dish is: its bed (the surface), its pieces, whether it steams, the utensil it is served with */
export const FOOD: Record<FoodKind, { bed: string; name: string; hot: boolean; tool: 'tongs' | 'ladle' | 'spoon' | 'slice'; item: string }> = {
  rice: { bed: 'fd_rice', name: 'Steamed Rice', hot: true, tool: 'spoon', item: 'bf_rice' },
  egg: { bed: 'fd_egg', name: 'Scrambled Eggs', hot: true, tool: 'spoon', item: 'bf_eggs' },
  noodle: { bed: 'fd_noodle', name: 'Fried Noodles', hot: true, tool: 'tongs', item: 'bf_noodles' },
  roast: { bed: 'fd_roast', name: 'Roast Beef', hot: true, tool: 'tongs', item: 'bf_roast' },
  sausage: { bed: 'fd_gravy', name: 'Sausages', hot: true, tool: 'tongs', item: 'bf_sausages' },
  bacon: { bed: 'fd_bacon_bed', name: 'Bacon', hot: true, tool: 'tongs', item: 'bf_bacon' },
  potato: { bed: 'fd_potato', name: 'Roast Potatoes', hot: true, tool: 'spoon', item: 'bf_potatoes' },
  beans: { bed: 'fd_beans', name: 'Baked Beans', hot: true, tool: 'spoon', item: 'bf_beans' },
  salad: { bed: 'fd_salad', name: 'Garden Salad', hot: false, tool: 'tongs', item: 'bf_salad' },
  fruit: { bed: 'fd_fruit', name: 'Fruit Salad', hot: false, tool: 'spoon', item: 'bf_fruit' },
  soup: { bed: 'fd_soup', name: 'Tomato Soup', hot: true, tool: 'ladle', item: 'bf_soup' },
  curry: { bed: 'fd_curry', name: 'Chicken Curry', hot: true, tool: 'ladle', item: 'bf_curry' },
  roll: { bed: 'fd_crumb', name: 'Bread Rolls', hot: false, tool: 'tongs', item: 'bf_roll' },
  cake: { bed: 'fd_sponge', name: 'Layer Cake', hot: false, tool: 'slice', item: 'bf_cake' },
};
/**
 * The food in a dish of inner size w x d (centred on cx, cz), its surface at y0 + depth * level: the bed, heaped a
 * little in the middle and scooped where it has been served from, and the pieces on top (slices, sausages, rolls,
 * potatoes, leaves, fruit, noodle loops). seed varies it.
 */
export function foodIn(mb: ModelBuilder, kind: FoodKind, cx: number, y0: number, cz: number, w: number, d: number, depth: number, level: number, seed = 1) {
  if (level <= 0.001) return;
  const F = FOOD[kind], top = y0 + depth * Math.min(1, level);
  const scoop = (x: number, z: number) => { const sx = (x / w + 0.5), sz = (z / d + 0.5); return -depth * 0.35 * (1 - level) * Math.exp(-((sx - 0.32) ** 2 + (sz - 0.5) ** 2) * 9); };
  const heap = (x: number, z: number) => { const nx = x / (w / 2), nz = z / (d / 2); return depth * 0.22 * Math.max(0, 1 - nx * nx * 0.6 - nz * nz * 0.6) + depth * 0.06 * Math.sin(x * 37 + seed) * Math.sin(z * 31 - seed) + scoop(x, z); };
  const liquid = kind === 'soup' || kind === 'curry';
  sheet(mb, cx, top, cz, w / 2 * 0.98, d / 2 * 0.98, F.bed, { rect: true, segs: liquid ? 6 : 12, bump: liquid ? (x, z) => 0.002 * Math.sin(x * 40) * Math.sin(z * 40) : heap });
  const R = (i: number, k: number) => ph(i, k, 9500 + seed * 31);
  const at = (i: number): [number, number, number] => { const x = (R(i, 1) - 0.5) * w * 0.82, z = (R(i, 2) - 0.5) * d * 0.8; return [cx + x, top + heap(x, z), cz + z]; };
  const n = Math.max(2, Math.round(10 * Math.min(1, level + 0.25)));
  pieces(mb, kind, n, at, R);
}

/** the soups and curries are served in a bowl, the rest on a plate */
export const BOWLED = new Set<FoodKind>(['soup', 'curry']);
/** a served plate (or bowl) of a dish at the origin, its foot on y 0: the china, and the portion on it (amount 0..1) */
export function servedPlate(mb: ModelBuilder, kind: FoodKind, amount = 1, seed = 1, R = 0.11) {
  if (BOWLED.has(kind)) { const fl = chinaBowl(mb, 0, 0, 0, R * 0.72, R * 0.5); portion(mb, kind, 0, fl + R * 0.36 * Math.max(0.08, amount), 0, R * 0.6, seed, 1); }
  else { const fl = chinaPlate(mb, 0, 0, 0, R); portion(mb, kind, 0, fl, 0, R * 0.62, seed, amount); }
}
/** a dish's kind from its item key (bf_rice -> rice), or null */
export function servedKind(key: string): FoodKind | null {
  for (const k of Object.keys(FOOD) as FoodKind[]) if (FOOD[k].item === key) return k;
  return null;
}
