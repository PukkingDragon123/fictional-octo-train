"""
THE WORKBENCH'S TOP (round 47): five boards of old maple with staggered butts, pegged, stained and sawn into; what can be
seen past its front edge. A sheet of its own, for the work is done with the eye a hand's breadth over it.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x8f999f, 0xe4ebee, chips=0.4, blotch=0.12, scratch=0.5, grime=0.5, rust=0.1, surf='steel')
IRON = km('iron', 0x3b4046, 0x8a939a, chips=0.4, blotch=0.12, scratch=0.3, grime=0.5, rust=0.15, surf='steel')
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.12, blotch=0.04, scratch=0.4, grime=0.2, surf='steel')
INK = km('ink', 0x241c14, None, blotch=0, scratch=0, grime=0, light=0)
STAIN = km('stain', 0x59381c, None, blotch=0.1, scratch=0, grime=0, light=0)
SAWN = km('sawn', 0xc79a60, None, blotch=0.1, scratch=0, grime=0, light=0)
CONC = km('conc', 0x6f7170, 0x8f9391, chips=0.1, blotch=0.14, scratch=0.05, grime=0.6, surf='paint')
def W(n, c, d, per, seed, knots=(), ax='x'): return woody(n, c, d, axis=ax, per=per, seed=seed, knots=knots, edge=0xc9a474, chips=0.1, scratch=0.32, grime=0.34, blotch=0.07, pores=0.62)
MS = [W('t1', 0x95693c, 0x5a3a1c, 15, 1, ((-318, -300, 11), (356, -286, 9))), W('t2', 0x85592f, 0x4c2f15, 18, 5, ((172, -150, 12),)), W('t3', 0x9d7143, 0x613f20, 13, 9, ((-190, 20, 10), (420, 4, 8))), W('t4', 0x8b6034, 0x523418, 17, 14, ((60, 150, 12),)), W('t5', 0x966b3e, 0x5b3b1d, 14, 20, ((-400, 290, 9), (300, 306, 10)))]
z = -370; J = ((-470, 610), (-640, 440), (-520, 660), (-690, 500), (-430, 580))
for i, w in enumerate((150, 142, 156, 138, 154)):
    m = MS[i]; c = z + w / 2; a, b = J[i]; dy = -(i % 2) * 0.7
    A('top', bare(bx(((a + b) / 2, -30 + dy, c), (b - a - 1.6, 60, w - 1.6), m, 2.2), '-y', '-z'))
    A('side', bare(bx(((a - 1030) / 2, -30.4 + dy, c), (a + 1030 - 1.6, 60, w - 1.6), MS[(i + 2) % 5], 2.2), '-y', '-z', 'x'), bare(bx(((b + 1030) / 2, -30.3 + dy, c), (1030 - b - 1.6, 60, w - 1.6), MS[(i + 3) % 5], 2.2), '-y', '-z', '-x'))
    # the pegs at the butts, end grain up
    for x in (a, b):
        for s in (-1, 1):
            for q in (-0.28, 0.28): A('top', ly([(0, 0.5), (5.6, 0.5), (6.2, 0), (6.2, -1), (0, -1)], STAIN if (i + s) % 3 else SAWN, (x + s * 22, dy, c + q * w), 12), bx((x + s * 22, dy + 0.55, c + q * w), (7, 0.2, 1.1), INK, 0, RY(i + s)))
    z += w
# old marks: rings where tins stood, knife lines, saw nicks over the front edge, a burn, spots of paint and glue
rng = np.random.RandomState(7)
def ring(x, z, r, a0, a1, w=1.6): A('top', sweep(uid('rg'), None, lambda t: [(-w, 0.0), (w, 0.0), (w * 0.8, 0.16), (-w * 0.8, 0.16)], path=[np.array((x + math.cos(a) * r, 0.02, z + math.sin(a) * r)) for a in np.linspace(a0, a1, 40)], up=(0, 1, 0), caps=True)); give(G.P['top'][-1], STAIN)
ring(-300, -150, 41, 0.3, 5.4); ring(-262, -118, 41, 2.2, 5.9, 1.1); ring(452, -60, 36, -1.4, 2.6)
for x, d in ((-210, 16), (-203, 22), (-86, 12), (150, 26), (157, 18), (171, 12), (322, 20), (402, 14)): A('top', bx((x, 0.05, 370 - d / 2), (1.7, 0.4, d), INK, 0, RY((x % 7 - 3) * 0.02)))
for i in range(26): x, z = rng.uniform(-560, 560), rng.uniform(-330, 340); r = rng.uniform(1.2, 3.4); A('top', ly([(0, 0.5), (r * 0.8, 0.4), (r, 0), (0, 0)], (CONC, STAIN, SAWN, STEEL, INK)[i % 5], (x, 0, z), 9, RY(i)))
# the front: a thick apron, bolted, its row of dog holes, a brass rule let in along the edge
AP = W('ap', 0x7e5630, 0x482c14, 16, 31, ((-240, 60, 12), (330, 90, 10)))
A('edge', bare(bx((0, -58, 381), (2060, 116, 20), AP, 3), '-z', '-y'), bare(bx((0, 0.4, 352), (1100, 1.6, 22), BRASS, 0.4), '-y'), *[bx((i * 10, 1.35, 344.6 + (2 if i % 5 else 3.4)), (1.3 if i % 5 else 1.8, 0.4, (6 if i % 5 else 9) + (4 if i % 10 == 0 else 0)), INK, 0) for i in range(-54, 55)])
for x in range(-900, 901, 300): A('edge', tn([(0, 5), (7, 5), (9, 3), (12, 2.4), (12, 0), (0, 0)], IRON, (x, -60, 391), 14), bx((x, -60, 396.2), (10, 1.8, 1), INK, 0, RZ(x)))
for x in range(-750, 751, 300): A('edge', tn([(12, 0), (12, 0.8), (14, 0.8), (14.6, 0)], INK, (x, -60, 391), 18), tn([(0, 0.3), (12.4, 0.3), (12.4, 0), (0, 0)], INK, (x, -60, 391), 18))
# past the edge: the floor, a steel bin of offcuts, the shelf under the bench
A('floor', *[bare(bx((x, -905, zz), (594, 40, 594), CONC, 5), '-y') for x in (-900, -300, 300, 900) for zz in (150, 750, 1350)])
BIN = km('bin', 0x4d575e, 0xaab4ba, chips=0.4, chip_w=3, blotch=0.12, grime=0.6, rust=0.15, surf='paint'); OFF = woody('off', 0xc29862, 0x7e5026, axis='z', per=12, seed=3, edge=0xe0bc84, chips=0.2, grime=0.3)
A('floor', *[bx((360 + dx, -700, 640 + dz), (sx, 380, sz), BIN, 4) for dx, dz, sx, sz in ((-190, 0, 8, 300), (190, 0, 8, 300), (0, -150, 388, 8), (0, 150, 388, 8))], *[bx((360 + dx, -505, 640 + dz), (sx, 16, sz), STEEL, 5) for dx, dz, sx, sz in ((-190, 0, 16, 316), (190, 0, 16, 316), (0, -150, 396, 16), (0, 150, 396, 16))])
for i in range(15): A('floor', bx((360 + rng.uniform(-130, 130), -560 + rng.uniform(-40, 60), 640 + rng.uniform(-100, 100)), (rng.uniform(40, 90), 22, rng.uniform(120, 300)), OFF, 3, M(RY(rng.uniform(0, 3.1)), RX(rng.uniform(-0.7, 0.7)))))
G.done('cr_wood_top', 2048, density={'top': 1.0, 'side': 0.34, 'edge': 0.8, 'floor': 0.2})
