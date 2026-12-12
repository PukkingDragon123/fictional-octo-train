// The rebuilt valuables (round 38): a comfort-fit gold band with a half row of set stones, a gold wristwatch
// lying open on its jubilee bracelet, and a roll of banknotes under two rubber bands, telescoped at one end.
import type { ModelBuilder } from '../../gfx/modelBuilder';
import { Kit, L, S, TAU, rtex, mixC, lathe, cyl, rbox, slab, torus, disc, spiralTex } from './kit';

// ---------------------------------------------------------------- wedding ring
function weddingRing(mb: ModelBuilder) {
  const k = new Kit(), gold = L.gold(0xc8922c);
  // the band's section walked anticlockwise (outside on the right): inner comfort curve, flat underside, domed outside
  const sec: [number, number][] = [[0.009, 0.0042], [0.00885, 0.0036], [0.0088, 0.0021], [0.00885, 0.0006], [0.009, 0], [0.0097, 0], [0.0101, 0.0002], [0.01035, 0.0009], [0.0105, 0.0021], [0.01035, 0.0033], [0.0101, 0.004], [0.0097, 0.0042], [0.009, 0.0042]];
  k.add(lathe(sec, 128), gold);
  // seven small stones set flush along the front of the dome, each in a polished seat
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.2;
    k.push([Math.sin(a) * 0.0104, 0.0021, Math.cos(a) * 0.0104], [0, a, 0]).push([0, 0, 0], [Math.PI / 2, 0, 0]);
    k.add(cyl(0.00078, 0.00078, 0.0003, 16), L.gold(0xe0b452), [0, -0.00005, 0]);
    k.add(lathe([[0, -0.0004], [0.00062, 0.00012], [0.00066, 0.0002], [0.0004, 0.00042], [0, 0.00044]], 8), { tex: L.glass().tex, color: 0xf6fbff, surf: S.glass, emissive: 0.25 }, [0, 0.00015, 0]);
    k.pop().pop();
  }
  k.bake(mb);
}

// ---------------------------------------------------------------- gold watch
const DIAL = rtex('rk_dial', 64, 64, (p) => {
  p.paint((x, y) => { const a = Math.atan2(y - 32, x - 32); return mixC(0xfbf8f0, 0xdcd6c8, 0.35 + 0.3 * Math.cos(a * 2 + 0.6) + 0.1 * p.n(x, y, 3, 5)); });
  // the minute track, the applied gold batons (double at twelve), the date window at three
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; p.line(32 + Math.cos(a) * 28.4, 32 + Math.sin(a) * 28.4, 32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30, i % 5 ? 0.45 : 0.9, 0x2a2622); }
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue;
    const a = (i / 12) * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    for (const o of i === 0 ? [-1.5, 1.5] : [0]) {
      const ox = -s * o, oy = c * o;
      p.line(32 + c * 19 + ox, 32 + s * 19 + oy, 32 + c * 27 + ox, 32 + s * 27 + oy, 2.6, 0x8a6418);
      p.line(32 + c * 19 + ox - 0.3, 32 + s * 19 + oy - 0.3, 32 + c * 27 + ox - 0.3, 32 + s * 27 + oy - 0.3, 1.4, 0xf2d27a);
    }
  }
  p.rect(50, 29, 7.5, 6, 0x8a6418); p.rect(50.6, 29.6, 6.3, 4.8, 0xffffff); p.text('2', 51.2, 30.4, 0.65, 0x1e1e1e); p.text('8', 53.8, 30.4, 0.65, 0x1e1e1e);
  p.poly([[30, 16], [31, 13.5], [32, 15.5], [33, 13.5], [34, 16]], 0x8a6418); p.print(26.5, 19, 11, 1, 2, 0.7, 0x2a2622, 3);
  p.print(25, 41, 14, 2, 2.2, 0.7, 0x4a4440, 5);
});
function goldWatch(mb: ModelBuilder) {
  const k = new Kit(), gold = L.gold(0xc8962e), brushed = L.brass(0xb08230), steel = L.chrome(0xd8dce0);
  // the case: domed back, the middle, the fluted bezel round the dial
  k.add(lathe([[0, 0.0006], [0.012, 0.0004], [0.0168, 0.0016], [0.0182, 0.0034], [0.0186, 0.0062], [0.0183, 0.0078], [0.0176, 0.0084]], 72), gold);
  const bez = lathe([[0.0176, 0.0084], [0.0178, 0.0094], [0.0172, 0.0106], [0.0158, 0.0111], [0.0148, 0.0108], [0.0146, 0.0092]], 120);
  const P = bez.getAttribute('position');
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(x, z), f = 1 + (Math.cos(a * 60) > 0 ? 0.012 : 0) * Math.min(1, (P.getY(i) - 0.0086) / 0.002); P.setXYZ(i, x * f, P.getY(i), z * f); }
  bez.computeVertexNormals();
  k.add(bez, gold);
  k.add(disc(0.0147, 64), L.label(DIAL, S.ceramic), [0, 0.0092, 0]);
  // the hands, the centre pin and the seconds hand
  const hand = (len: number, w: number, a: number, y: number, c: number) => k.add(slab([[-0.0018, -w * 0.6], [len, -w * 0.25], [len + 0.0012, 0], [len, w * 0.25], [-0.0018, w * 0.6]], 0.00035, 0.00008, [], 2, 1), L.gold(c), [0, y, 0], [-Math.PI / 2, 0, a]);
  hand(0.0082, 0.0016, 2.1, 0.0094, 0x9a7020);
  hand(0.0118, 0.0013, 0.55, 0.00975, 0x9a7020);
  k.add(slab([[-0.003, -0.0002], [0.0128, -0.00012], [0.0128, 0.00012], [-0.003, 0.0002]], 0.0002, 0.00005, [], 2, 1), L.gold(0xb8862c), [0, 0.0101, 0], [-Math.PI / 2, 0, -1.2]);
  k.add(cyl(0.0007, 0.0007, 0.0012, 12), L.gold(0xf2d070), [0, 0.0092, 0]);
  // the crown at three, the lugs
  k.push([0.0186, 0.0048, 0], [0, 0, -Math.PI / 2]);
  k.add(cyl(0.0012, 0.0012, 0.0012, 12), gold, [0, 0, 0]);
  const crown = cyl(0.0024, 0.0024, 0.0022, 24, false);
  const C = crown.getAttribute('position');
  for (let i = 0; i < C.count; i++) { const x = C.getX(i), z = C.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z); if (r > 0.002) { const f = Math.cos(a * 12) > 0 ? 1.05 : 0.97; C.setXYZ(i, x * f, C.getY(i), z * f); } }
  crown.computeVertexNormals();
  k.add(crown, gold, [0, 0.0011, 0]);
  k.pop();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(rbox(0.0034, 0.0042, 0.0072, 0.0012, 2), gold, [sx * 0.0098, 0.0042, sz * 0.0178], [sz * 0.25, 0, 0]);
  // the jubilee bracelet, open, both strands lying out on the floor
  const pitch = 0.0052;
  for (const sz of [-1, 1]) {
    for (let r = 0; r < 8; r++) {
      const z = sz * (0.0215 + r * pitch), y = Math.max(0.0012, 0.0038 - r * 0.0014), tilt = r < 2 ? sz * 0.35 : 0;
      k.add(rbox(0.0062, 0.0024, 0.0046, 0.0009, 1), brushed, [-0.0068, y, z], [tilt, 0, 0]);
      k.add(rbox(0.0062, 0.0024, 0.0046, 0.0009, 1), brushed, [0.0068, y, z], [tilt, 0, 0]);
      k.add(rbox(0.0036, 0.0026, 0.0028, 0.0009, 1), gold, [-0.0021, y + 0.0001, z + sz * pitch * 0.5], [tilt, 0, 0]);
      k.add(rbox(0.0036, 0.0026, 0.0028, 0.0009, 1), gold, [0.0021, y + 0.0001, z + sz * pitch * 0.5], [tilt, 0, 0]);
      k.add(rbox(0.0028, 0.0026, 0.0046, 0.0009, 1), gold, [0, y + 0.0001, z], [tilt, 0, 0]);
    }
  }
  // the folding clasp at the end of one strand
  k.add(rbox(0.0172, 0.0026, 0.0162, 0.0011, 2), gold, [0, 0.0013, 0.0215 + 8 * pitch + 0.004]);
  k.add(rbox(0.0062, 0.0006, 0.0122, 0.0003, 1), steel, [0, 0.0027, 0.0215 + 8 * pitch + 0.004]);
  k.bake(mb);
}

// ---------------------------------------------------------------- roll of banknotes
const NOTE = rtex('rk_note', 128, 80, (p) => {
  p.paint((x, y) => mixC(0xd2dec4, 0xbccdae, p.n(x, y, 12, 3, 2)));
  // guilloche
  for (let k = 0; k < 7; k++) p.paint((x, y) => { const w = 40 + (k - 3) * 9 + 3 * Math.sin(x / 5 + k) * Math.cos(x / 17); return Math.abs(y - w) < 0.4 ? 0x8eaa84 : null; });
  p.paint((x, y) => { const b = Math.min(x, y, 128 - x, 80 - y); return b < 3 ? 0x4a6a46 : b < 4 ? 0xe2ecd8 : null; });
  // the portrait in its oval, the seal, the numerals
  p.ell(36, 40, 16, 22, 0xe4eedc); p.ring(36, 40, 15.5, 17, 0x4a6a46);
  p.ell(36, 34, 7, 8.5, 0x5d7e58); p.poly([[24, 60], [26, 48], [36, 44], [46, 48], [48, 60]], 0x5d7e58); p.ell(38, 33, 4.5, 5.5, 0x6f9068);
  p.ring(96, 30, 7, 9, 0xa04a38); p.ell(96, 30, 6, 6, 0xc86a50, 0.5); p.ring(96, 30, 3, 4, 0xa04a38);
  p.text('50', 86, 48, 2.4, 0x3e5e3a);
  p.text('50', 7, 7, 1, 0x3e5e3a); p.text('50', 113, 66, 1, 0x3e5e3a);
  p.print(60, 14, 22, 2, 3.4, 1, 0x4a6a46, 7); p.print(58, 64, 26, 1, 3, 0.8, 0x6a8a64, 9);
});
const SP_NOTE = spiralTex('rk_sp_note', 0xd0dcc2, 0x7c9672, 6, 0.1);
function cashRoll(mb: ModelBuilder) {
  const k = new Kit(), R = 0.0168, W = 0.066;
  k.push([0, R, 0], [0, 0, Math.PI / 2]);
  k.add(cyl(R, R, W, 72, true).translate(0, -W / 2, 0), L.label(NOTE, S.paper));
  k.add(disc(R, 48), L.label(SP_NOTE, S.paper), [0, W / 2, 0]);
  // the inner notes have slid out a few millimetres at the other end
  k.add(cyl(R * 0.62, R * 0.62, 0.004, 48, true).translate(0, -W / 2 - 0.004, 0), { tex: NOTE, color: 0xe6eedc, surf: S.paper, uv: 'own', scale: 0.4 });
  k.add(cyl(R * 0.96, R * 0.96, 0.0006, 48, true).translate(0, -W / 2 - 0.0005, 0), L.paper(0xc8d6b8));
  k.add(disc(R * 0.99, 48), L.label(SP_NOTE, S.paper), [0, -W / 2 - 0.0002, 0], [Math.PI, 0, 0]);
  k.add(disc(R * 0.62, 40), L.label(SP_NOTE, S.paper), [0, -W / 2 - 0.004, 0], [Math.PI, 0, 0]);
  // the outer note's edge, lying along the roll
  k.add(rbox(0.0004, W, 0.007, 0.00015, 1), L.paper(0xc6d4b6), [Math.cos(2.2) * (R + 0.0001), 0, Math.sin(2.2) * (R + 0.0001)], [0, -2.2, 0]);
  // two rubber bands
  for (const [y, c] of [[-0.017, 0xb07a4c], [0.019, 0xa8443a]] as [number, number][]) k.add(torus(R + 0.0006, 0.0011, 8, 64), L.rubber(c), [0, y, 0], [Math.PI / 2, 0, 0]);
  k.pop();
  k.bake(mb);
}

export const VALUABLES: Record<string, (mb: ModelBuilder) => void> = { wedding_ring: weddingRing, gold_watch: goldWatch, cash_roll: cashRoll };
