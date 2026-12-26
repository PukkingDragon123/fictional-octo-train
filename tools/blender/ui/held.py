"""
TIME HELD (round 44, src/ui/menus/pause.ts): the unit's stopwatch, in its own hand while the world stands still. A turned
brass case with a coin edge, a bow and a knurled crown the thumb sits on, a side pusher, an open quarter of the dial with the
balance wheel and its train behind it, blued hands, a chain. Front view in mm, about 58 across, the dial at z = 0.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(28)
objs = []
def P(o): objs.append(o); return o
k = dict(ao=4, grain=0.03)
BRASS = mat('brass', 0xc88a2c, 0xffe490, chips=0.45, chip_w=0.7, blotch=0.22, scratch=0.45, grime=0.6, surf='steel', **k)
GOLD = mat('gold', 0xe0a83c, 0xfff0b0, chips=0.3, chip_w=0.5, blotch=0.14, scratch=0.3, grime=0.4, surf='steel', **k)
STEEL = mat('steel', 0x9aa6aa, 0xf4fbff, chips=0.5, blotch=0.14, scratch=0.5, grime=0.5, surf='steel', **k)
BLUE = mat('blue', 0x2a4a8a, 0x90b8f0, chips=0.3, blotch=0.12, scratch=0.2, grime=0.2, surf='steel', **k)
DARK = mat('dark', 0x2c2a22, 0x6a6452, chips=0.3, blotch=0.15, grime=0.4, surf='matte', **k)
CREAM = mat('cream', 0xf0e6c6, 0xfffbe6, chips=0.0, blotch=0.10, scratch=0.12, grime=0.3, surf='paper', **k)
RED = mat('red', 0xc8361e, 0xffa088, chips=0.3, blotch=0.1, grime=0.3, surf='plastic', **k)
b = [turn('ca', [(0, -11), (22, -11), (27.5, -8.5), (29.4, -5), (29.4, 1.5), (27.6, 4.6), (25.6, 5.2), (24.4, 3.6), (24.0, 0.4), (24.0, -7.6), (0, -7.6)], BRASS, 72)]
for i in range(72): a = i / 72 * 2 * math.pi; b.append(slab('rd', [(29.2, -0.62), (30.2, -0.42), (30.2, 0.42), (29.2, 0.62)], -4.6, 1.2, BRASS, 0, at=RZ(a)))
b.append(turn('be', [(24.2, 0.4), (25.4, 0.8), (25.4, 3.9), (24.8, 4.4), (24.0, 3.2), (24.2, 0.4)], GOLD, 72))
# the dial: cream enamel with the lower quarter cut away
b.append(slab('di', circ(24.2, 72), -0.8, 0, CREAM, 0, holes=[(circ(8.4, 36, 0, -11.6), None)])); b.append(turn('dr', [(8.2, -0.6), (9.4, -0.6), (9.4, 0.7), (8.4, 1.0), (8.0, 0.2)], GOLD, 40, T(0, -11.6, 0)))
b.append(turn('dp', [(0, -5.6), (24, -5.6)], DARK, 48)); b.append(slab('br', chamfer(20, 3.4, 1, 0, -17.4), -4.8, -3.6, GOLD, 0.5)); b.append(screw('bs1', -6.6, -17.4, -3.6, 1.2, BLUE, 0.4)); b.append(screw('bs2', 6.6, -17.4, -3.6, 1.2, BLUE, 1.4))
# the neck, the bow, the side pusher
b.append(turn('nk', [(0, 0), (5.6, 0), (5.2, 4), (6.4, 5), (6.4, 6.4), (0, 6.4)], BRASS, 32, M(T(0, 28.6, -2), RX(-math.pi / 2)))); a = [(math.cos(t) * 10.4, 38 + math.sin(t) * 9.0, -2) for t in np.linspace(-0.5, math.pi + 0.5, 40)]; b.append(tube('bw', a, 1.5, GOLD, 60, 10))
b.append(turn('sp', [(0, 0), (3.0, 0), (3.0, 4.4), (3.9, 5.0), (3.9, 7.4), (0, 8.0)], GOLD, 24, M(RZ(-0.72), T(0, 28.4, -2), RX(-math.pi / 2))))
P(weld(b, 'case'))
# the crown the thumb holds down
c = [turn('cr', [(0, 0), (4.4, 0), (5.2, 0.8), (5.2, 6.0), (4.4, 7.0), (0, 7.4)], GOLD, 40, RX(-math.pi / 2))]
for i in range(20): a = i / 20 * 2 * math.pi; c.append(slab('ck', [(5.0, -0.42), (5.7, -0.28), (5.7, 0.28), (5.0, 0.42)], 1.0, 5.8, GOLD, 0, at=M(RX(-math.pi / 2), RZ(a))))
P(weld(c, 'crown'))
def hand(n, L, w, m): return weld([slab('h1', [(-w * 0.6, -L * 0.22), (w * 0.6, -L * 0.22), (w, L * 0.45), (w * 1.9, L * 0.62), (0, L), (-w * 1.9, L * 0.62), (-w, L * 0.45)], 0, 0.7, m, 0.2), turn('h2', [(0, 0), (2.2, 0), (2.0, 1.4), (0, 1.8)], m, 20)], n)
P(hand('hour', 12.5, 1.0, BLUE)); P(hand('minute', 19, 0.8, BLUE)); P(weld([slab('s1', [(-0.35, -7), (0.35, -7), (0.18, 21), (-0.18, 21)], 0, 0.5, RED, 0), turn('s2', [(0, 0), (1.5, 0), (1.3, 1.2), (0, 1.5)], RED, 16), slab('s3', circ(1.9, 16, 0, -6), 0, 0.6, RED, 0.2)], 'second'))
# the balance: a spoked wheel with timing screws and a spring that breathes; the train beside it
w = [turn('ba', [(6.0, -0.6), (7.0, -0.6), (7.0, 0.6), (6.0, 0.6), (6.0, -0.6)], GOLD, 48), slab('ba2', rect(12.4, 0.9), -0.3, 0.3, GOLD, 0.2), turn('ba3', [(0, -1), (1.3, -1), (1.1, 1.6), (0, 1.9)], RED, 16)]
for i in range(12): a = i / 12 * 2 * math.pi; w.append(turn('bc', [(0, 0), (0.62, 0), (0.62, 0.9), (0, 1.0)], GOLD, 10, M(RZ(a), T(6.8, 0, 0), RY(math.pi / 2))))
P(weld(w, 'balance')); sp = [(math.cos(t) * (0.9 + t * 0.21), math.sin(t) * (0.9 + t * 0.21), 0.9) for t in np.linspace(0, 6 * math.pi, 120)]; P(weld([tube('sr', sp, 0.13, BLUE, 180, 5)], 'spring'))
def gear(name, r, teeth, m):
    pts = [(rr * math.cos((i + f) / teeth * 2 * math.pi), rr * math.sin((i + f) / teeth * 2 * math.pi)) for i in range(teeth) for f, rr in ((0.0, r - 0.9), (0.22, r), (0.5, r), (0.72, r - 0.9))]
    return weld([slab(name, pts, 0, 0.9, m, 0.15, holes=[(circ(r * 0.24, 12, math.cos(q) * r * 0.5, math.sin(q) * r * 0.5), None) for q in (0.4, 0.4 + math.pi * 2 / 3, 0.4 + math.pi * 4 / 3)]), turn(name + 'h', [(0, 0), (r * 0.2, 0), (r * 0.16, 1.5), (0, 1.8)], STEEL, 12)], name)
P(gear('wheel', 5.2, 22, GOLD))
# one link of the chain
P(weld([tube('ln', [(math.cos(t) * 2.3, math.sin(t) * 3.7, 0) for t in np.linspace(0, 2 * math.pi, 28)], 0.72, GOLD, 40, 8)], 'link'))
finish_ui(objs, 'held', 768, fam=18, levels=7, density={'case': 1.0, 'spring': 0.4, 'link': 0.8})
