"""
THE SEWING TABLE'S TOP (round 47): polished walnut boards with a steel rule let into the front, pins and thread ends
about; what can be seen past its edge. A sheet of its own, like the workbench's.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xe8eef0, chips=0.4, blotch=0.1, scratch=0.5, grime=0.4, rust=0.06, surf='steel')
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.4, blotch=0.12, scratch=0.45, grime=0.5, surf='steel')
INK = km('ink', 0x1d1b1a, None, blotch=0, scratch=0, grime=0, light=0)
STAIN = km('stain', 0x3a2110, None, blotch=0.1, scratch=0, grime=0, light=0)
SAWN = km('sawn', 0xb08a5e, None, blotch=0.1, scratch=0, grime=0, light=0)
WHITE = km('white', 0xe9e6da, 0xffffff, chips=0, blotch=0.05, grime=0.2, surf='paint')
CONC = km('conc', 0x6f7170, 0x8f9391, chips=0.1, blotch=0.14, scratch=0.05, grime=0.6, surf='paint')
def W(n, c, d, per, seed, knots=()): return woody(n, c, d, per=per, seed=seed, knots=knots, edge=0xa87c4e, chips=0.06, scratch=0.24, grime=0.22, blotch=0.05, pores=0.5, light=0.12)
MS = [W('t1', 0x71492a, 0x3c2110, 12, 2, ((-240, -270, 9),)), W('t2', 0x7a5130, 0x432613, 15, 6, ((380, -90, 10),)), W('t3', 0x6a4325, 0x371d0d, 11, 11, ((-120, 90, 9),)), W('t4', 0x764d2c, 0x402411, 14, 17, ((250, 260, 8),))]
z = -370; J = ((-560, 640), (-680, 520), (-500, 700), (-640, 560))
for i, w in enumerate((176, 190, 172, 170)):
    m = MS[i]; c = z + w / 2; a, b = J[i]
    A('top', bare(bx(((a + b) / 2, -22, c), (b - a - 0.8, 44, w - 0.8), m, 1.4), '-y', '-z')); A('side', bare(bx(((a - 1030) / 2, -22.2, c), (a + 1030 - 0.8, 44, w - 0.8), MS[(i + 2) % 4], 1.4), '-y', '-z', 'x'), bare(bx(((b + 1030) / 2, -22.2, c), (1030 - b - 0.8, 44, w - 0.8), MS[(i + 1) % 4], 1.4), '-y', '-z', '-x')); z += w
rng = np.random.RandomState(5)
for x, z, l, a in ((-160, 40, 60, 0.4), (-60, -190, 90, -0.2), (190, 220, 70, 0.9), (-330, 180, 50, 1.9), (470, 90, 64, 0.2)): A('top', bx((x, 0.02, z), (l, 0.3, 0.7), STAIN, 0, RY(a)))
YS = [km('y%d' % i, c, None, blotch=0.05, scratch=0, grime=0.2, surf='cloth', light=0.2) for i, c in enumerate((0x7c2a24, 0x2f4058, 0xd2c9b2, 0x5c4a5c))]
for i in range(9):   # ends of thread left lying
    x, z, a = rng.uniform(-420, 120), rng.uniform(-150, 300), rng.uniform(0, 6.28); p = [(x + math.cos(a) * t * 34 + math.sin(t * 5 + i) * 9, 0.9, z + math.sin(a) * t * 34 + math.cos(t * 4.2 + i) * 9) for t in np.linspace(0, 1.6, 8)]; A('top', tb(p, 0.8, YS[i % 4], 40, 5))
for i in range(5): x, z, a = rng.uniform(-300, 80), rng.uniform(60, 300), rng.uniform(0, 6.28); A('top', rod((x, 1, z), (x + math.cos(a) * 28, 1, z + math.sin(a) * 28), 0.7, STEEL, 6), ly([(0, -2.6), (2.2, -1.6), (2.6, 0), (2.2, 1.6), (0, 2.6)], (YS[0], WHITE)[i % 2], (x, 2.2, z), 10))
A('edge', bare(bx((0, -50, 372), (2060, 100, 18), W('ap', 0x66401f, 0x331b0b, 13, 31, ((-200, 30, 9),)), 4), '-z', '-y'), bare(bx((0, 0.4, 338), (1100, 1.7, 28), STEEL, 0.4), '-y'), *[bx((i * 5, 1.4, 326.5 + (2.6 if i % 2 else 3.6 if i % 10 else 5.4)), (0.8 if i % 2 else 1.2, 0.4, 4.5 if i % 2 else 6.6 if i % 10 else 11), INK, 0) for i in range(-109, 110)], *[scr((x, 1.3, 344), 3.4, BRASS, x, UP) for x in (-535, 0, 535)])
A('floor', *[bare(bx((x, -905, zz), (594, 40, 594), CONC, 5), '-y') for x in (-900, -300, 300, 900) for zz in (150, 750, 1350)])
# the scraps' basket under the edge, a treadle's iron
CL = [km('c%d' % i, c, None, blotch=0.06, scratch=0, grime=0.3, weave=(9, 0.3), surf='cloth', light=0.2) for i, c in enumerate((0x3c4a60, 0x8a7d66, 0x6e2c28, 0xb5ab95, 0x4a4d50))]
A('floor', ly([(0, -880), (150, -880), (190, -560), (198, -556), (198, -544), (184, -544), (150, -800), (0, -800)], BRASS, (330, 0, 660), 28))
for i in range(13): A('floor', bx((330 + rng.uniform(-90, 90), -570 + rng.uniform(-30, 50), 660 + rng.uniform(-90, 90)), (rng.uniform(70, 150), rng.uniform(16, 40), rng.uniform(60, 130)), CL[i % 5], 9, M(RY(rng.uniform(0, 3)), RX(rng.uniform(-0.6, 0.6)), RZ(rng.uniform(-0.5, 0.5)))))
G.done('cr_sew_top', 2048, density={'top': 1.0, 'side': 0.32, 'edge': 0.8, 'floor': 0.2})
