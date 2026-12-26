"""
CUTTING AND NAILING (round 47, src/craft/tables/games): the saw, the claw hammer, nails, the pine they work on, the bench
hook, and their two gauges: the saw sight (a dial that shows how true the blade runs, over a rule with a brass cursor for how
deep it is) and the striker (a steel scale with a slug that climbs as the hammer is drawn back, a brass clip round the right
strength, and a bell on top for a perfect blow). mm; each part round its own working point.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xf0f6f8, chips=0.7, blotch=0.2, scratch=0.6, grime=0.5, rust=0.14, surf='steel')
BLADE = km('blade', 0xb4bdc2, 0xf2f7fa, chips=0.6, blotch=0.22, scratch=0.75, grime=0.35, rust=0.16, streak=0.1, surf='steel')
IRON = km('iron', 0x3b4046, 0x9aa3aa, chips=0.6, blotch=0.2, scratch=0.3, grime=0.5, rust=0.18, surf='steel')
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.6, blotch=0.22, scratch=0.45, grime=0.6, surf='steel')
ENAM = km('enam', 0x5e6a72, 0xb9c3c8, chips=0.55, chip_w=1.4, blotch=0.16, scratch=0.3, grime=0.55, rust=0.1, surf='paint')
FACE = km('face', 0xe6dfcc, 0xffffff, chips=0.12, blotch=0.12, scratch=0.12, grime=0.35, surf='paint', light=0.06)
INK = km('ink', 0x1d1b1a, None, blotch=0.05, scratch=0, grime=0, surf='paint', light=0.0)
RED = km('red', 0xa5281e, 0xf0a090, chips=0.35, blotch=0.12, grime=0.3, surf='paint')
RUB = km('rub', 0x24221f, 0x5a5650, chips=0.3, blotch=0.15, grime=0.4, surf='rubber')
BEECH = woody('beech', 0xa8753f, 0x5e3616, axis='z', per=11, edge=0xd9ae74, chips=0.5, grime=0.7)
ASH = woody('ash', 0xc09258, 0x7c4c22, axis='z', per=8, edge=0xe8c890, chips=0.5, grime=0.75, seed=3)
PINE = woody('pine', 0xd0a468, 0x96602c, per=13, knots=((-118, 18, 11), (84, -30, 8), (196, 26, 9)), edge=0xf0d29a, chips=0.3, grime=0.25, blotch=0.12)
PINB = woody('pinb', 0xc49556, 0x8a5626, axis='z', per=12, seed=4, knots=((-40, 22, 9),), edge=0xeccb92, chips=0.3, grime=0.3)
FRESH = woody('fresh', 0xecc78c, 0xb8824a, per=9, seed=2, chips=0, blotch=0.06, grime=0.1, scratch=0)
MAPLE = woody('maple', 0x9a7448, 0x5c3c1e, per=14, seed=6, edge=0xb48c5c, chips=0.22, grime=0.7, two=0x86643c)

# ---------------------------------------------------------------- the saw: teeth on y = 0, the blade runs away from the hand (-z)
def saw():
    pts = [(0.0, 0.0)]; x = 0.0
    while x < 392: pts += [(x + 1.2, 3.6), (x + 5.6, 0.0)]; x += 5.6
    pts += [(396, 6), (398, 44), (390, 50), (0, 96)]
    b = slab('bl', pts, -0.7, 0.7, BLADE, 0.0); xform(b, RY(math.pi / 2)); out = [b]
    out += [bx((0, 92.5 - 0 - 24 * k, -8 - 0 * k), (0.1, 0.1, 0.1), BLADE) for k in ()]
    hnd = [(-14, 8), (6, 4), (28, -4), (52, -10), (74, -4), (84, 12), (86, 34), (92, 58), (100, 80), (98, 96), (82, 104), (58, 104), (30, 112), (4, 110), (-20, 100), (-34, 78), (-34, 40), (-26, 18)]
    hole = [(26, 20), (48, 12), (60, 22), (64, 46), (62, 68), (48, 80), (28, 80), (16, 66), (16, 36)]
    def rnd(p, n=5): return [tuple(q[:2]) for q in catmull([(a, b_, 0) for a, b_ in p + p[:1]], n * len(p))[0][:-1]]
    h = slab('hd', rnd(hnd), -11, 11, BEECH, 5.5, holes=[(rnd(hole), None)], segs=3); xform(h, RY(-math.pi / 2)); out.append(h)
    for z, y in ((-20, 36), (-22, 62), (-8, 88), (-4, 20)): out += [tn([(0, 12.6), (6.2, 12.6), (6.2, 11), (0, 10)], BRASS, (0, y, z * -1 - 26), 14, RY(s * math.pi / 2)) for s in (-1, 1)]
    return out
A('saw', *saw())
# ---------------------------------------------------------------- the hammer: its face at 0 looking down, the handle toward the unit (+z)
def hammer():
    o = [ly([(0, 0), (12.5, 0), (14.2, 1.8), (14.2, 11), (10.5, 15), (10, 30), (12, 36), (12, 58), (0, 60)], STEEL, segs=20, b=0.4)]
    o.append(bx((0, 48, 0), (25, 26, 34), STEEL, 4))
    for s in (-1, 1):   # the claw: two tapering prongs curving back over
        path = [(s * 5, 56, -1), (s * 7, 74, -3), (s * 9, 90, -13), (s * 11.5, 101, -30), (s * 13, 105, -48)]
        o.append(sweep(uid('cl'), None, lambda t: [(-(6.6 - 2.6 * t), -(8 - 6.6 * t)), ((6.6 - 2.6 * t), -(8 - 6.6 * t)), ((6.6 - 2.6 * t), (8 - 6.6 * t)), (-(6.6 - 2.6 * t), (8 - 6.6 * t))], path=[np.asarray(p, float) for p in catmull(path, 14)[0]], up=(1, 0, 0), caps=True))
        shade(o[-1], 0.7); give(o[-1], STEEL)
    pr = lambda t: [(math.cos(a) * w, math.sin(a) * h) for w, h in [(9.5 + 3.4 * math.sin(max(0, t - 0.28) * 4.0) * (1 if t > 0.28 else 0) - 2.2 * math.exp(-((t - 0.2) / 0.1) ** 2), 12.5 + 5.0 * math.sin(max(0, t - 0.28) * 4.0) * (1 if t > 0.28 else 0) - 2.0 * math.exp(-((t - 0.2) / 0.1) ** 2))] for a in np.linspace(0, 2 * math.pi, 15)[:-1]]
    h = sweep(uid('hh'), None, pr, path=[np.array((0, 48, z), float) for z in np.linspace(-12, 296, 34)], up=(0, 1, 0), caps=True); shade(h, 0.7); give(h, ASH); o.append(h)
    o += [bx((0, 48, -20.5), (3, 18, 3), STEEL, 0.5), ly([(0, 0), (17.6, 0), (18.4, 3), (17.6, 6), (0, 6)], RUB, (0, 48, 252), 18, RX(math.pi / 2)), ly([(0, 0), (17.6, 0), (18.4, 3), (17.6, 6), (0, 6)], RUB, (0, 48, 262), 18, RX(math.pi / 2))]
    return o
A('hammer', *hammer())
# ---------------------------------------------------------------- a nail, its head at 0, the point down
A('nail', ly([(0, -76), (0.7, -73), (2.6, -65)] + [(2.6, -65 + i * 2.6) for i in range(1, 21)] + [q for i in range(4) for q in ((2.6, -11 + i * 2.2), (3.0, -10.4 + i * 2.2), (2.6, -9.4 + i * 2.2))] + [(2.8, -2.6), (7.4, -1.6), (7.8, -0.4), (7.0, 0.4), (0, 0.6)], STEEL, segs=12))
# ---------------------------------------------------------------- pine: the board that is cut (two halves about x = 0), the pieces that are nailed
def board(x0, x1, m, end, w=116, t=24):
    b = bx(((x0 + x1) / 2, -t / 2, 0), (x1 - x0, t, w), m, 1.6); e = []
    return [bare(b, '-y')] + e
A('stock', *board(-300, 300, PINE, None))
A('cutend', bx((0, -12, 0), (1.6, 23, 114), FRESH, 0.3))
A('batten', bare(bx((0, -12, 0), (112, 24, 300), PINB, 1.6), '-y'))
# ---------------------------------------------------------------- the bench hook: a board with a fence, a lip over the bench's edge
A('hook', bare(bx((0, 9, 0), (270, 18, 200), MAPLE, 2), '-y'), bx((-18, 30, -86), (234, 28, 28), MAPLE, 2.5), bx((0, -8, 108), (270, 46, 20), MAPLE, 2.5), *[scr((x, 44, -86), 5, BRASS, x, UP) for x in (-110, 0, 74)], *[scr((x, 2, 118), 5, BRASS, x) for x in (-100, 0, 100)])
# ---------------------------------------------------------------- the saw sight
def sight():
    o = [sl(chamfer(156, 30, 6, 0, -80), -8, 5, ENAM, 1.8), sl([(-62, -70), (62, -70), (68, -8)] + [(68 * math.cos(a), 68 * math.sin(a) - 6) for a in np.linspace(0, math.pi, 30)] + [(-68, -8)], -10, 4, ENAM, 2.2)]
    o += [tn([(50, 3), (50, 9), (54, 11), (59, 9.4), (62, 4.6), (62, 3)], BRASS, (0, -2, 0), 56), tn([(0, 4.2), (51, 4.2), (51, 3)], FACE, (0, -2, 0), 48)]
    for i in range(-6, 7):
        a = math.pi / 2 - i * 0.2; r0 = 34 if i % 3 == 0 else 39; w = 2.8 if i % 3 == 0 else 1.6
        if i: o.append(bx((math.cos(a) * (r0 + 47) / 2, math.sin(a) * (r0 + 47) / 2 - 2, 4.5), (w, 47 - r0, 0.8), INK, 0, RZ(a - math.pi / 2)))
    seg = [(math.cos(math.pi / 2 - t) * r, math.sin(math.pi / 2 - t) * r - 2) for r, ts in ((47.5, np.linspace(-0.15, 0.15, 8)), (33, np.linspace(0.15, -0.15, 8))) for t in ts]; o.append(sl(seg, 4.0, 5.0, RED, 0.2))
    o += [sl(rect(134, 15, 0, -80), 4.6, 6.4, FACE, 0.4)] + [bx((-60 + i * 6, -76.2 - (1.2 if i % 5 == 0 else 0), 6.7), (1.3, 5 + (2.6 if i % 5 == 0 else 0), 0.5), INK, 0) for i in range(21)]
    o += [scr((sx * 72.5, -80, 5), 3.2, STEEL, sx) for sx in (-1, 1)] + [scr((sx * 60, -60, 4), 3.4, STEEL, sx + 1) for sx in (-1, 1)] + [scr((sx * 54, 40, 4), 3.0, STEEL, sx + 2) for sx in (-1, 1)]
    o += [sl(rect(26, 16, 0, 68), -8, 3, STEEL, 1), tn([(0, 3), (10, 3), (10, 9), (8, 11), (0, 11)], BRASS, (0, 70, 0), 18), tn([(3.6, 11), (3.6, 12.4), (0, 12.4)], STEEL, (0, 70, 0), 6)]
    return o
A('sight', *sight())
A('sight_needle', sl([(-3.2, -15), (3.2, -15), (3.8, -6), (1.5, 40), (0, 44), (-1.5, 40), (-3.8, -6)], 6, 8.4, INK, 0.4), tn([(0, 13), (3.6, 13), (7.4, 11), (8.2, 7.6), (8.2, 6), (0, 6)], BRASS, (0, 0, 0), 22))
A('sight_cursor', sl([(-8, -10), (8, -10), (8, 7), (0, 15), (-8, 7)], 6.0, 12, BRASS, 1.4), bx((0, 0, 12.2), (1.8, 14, 0.9), INK, 0))
# ---------------------------------------------------------------- the striker: slot from y = 0 (rest) to y = 150 (all the way back)
def striker():
    o = [sl(chamfer(82, 200, 9, 2, 74), -18, 0, ENAM, 2.4, holes=[(rect(25, 172, -12, 74), -12)]), sl(chamfer(112, 28, 7, 2, -36), -26, 8, IRON, 3), sl(rect(24, 172, 22, 74), -0.4, 1.6, FACE, 0.4)]
    for i in range(16): o.append(bx((17 + (3.4 if i % 5 == 0 else 0), i * 10, 1.9), (12 + (5 if i % 5 == 0 else -1), 1.7 if i % 5 else 2.8, 0.7), INK, 0))
    o += [rod((x, -12, -8), (x, 160, -8), 1.9, STEEL, 8) for x in (-19, -5)] + [helix((-12, -11, -7), 7, 17, 4, 1.5, STEEL)]
    o += [scr((38, y, 0), 3.4, STEEL, y) for y in (-16, 164)] + [scr((-33, y, 0), 3.4, STEEL, y) for y in (-16, 164)] + [scr((2 + sx * 45, -36, 8), 5, STEEL, sx) for sx in (-1, 1)]
    o += [rod((-12, 172, -9), (-12, 190, -9), 5, STEEL, 12), sl(chamfer(40, 12, 3, -12, 175), -17, 4, IRON, 1.4)]
    return o
A('striker', *striker())
A('striker_bell', ly([(34, 0), (35.5, 0.7), (34.5, 4), (31, 10), (27, 19), (20, 26), (10, 30), (0, 31)], BRASS, segs=32), ly([(0, 1), (32, 1), (33.4, 0.5)], INK, segs=24), ly([(0, 29.6), (5.2, 29.6), (5.8, 33), (4, 36.4), (0, 37.4)], STEEL, segs=14))
A('striker_slug', bx((0, 0, -1), (22, 17, 13), RED, 2.2), tn([(0, 8.4), (5.6, 8.4), (7.2, 6.8), (7.2, 4), (0, 4)], STEEL, (0, 0, 0), 18), sl([(10, 4.4), (22, 1.2), (25, 0), (22, -1.2), (10, -4.4)], 1.8, 5.2, RED, 0.6))
A('striker_clip', *[bx((10, s * 15.5, 4.2), (62, 5.6, 6.4), BRASS, 1.8) for s in (-1, 1)], bx((40, 0, 3.6), (8, 37, 9.4), BRASS, 2.2), scr((40, 8, 8.2), 2.6, STEEL), scr((40, -8, 8.2), 2.6, STEEL, 1))
G.done('cr_wood_kit', 2048, density={'stock': 0.85, 'cutend': 0.8, 'batten': 0.75, 'hook': 0.7, 'saw': 1.0, 'hammer': 1.15, 'nail': 2.4, 'sight': 1.25, 'sight_needle': 1.4, 'sight_cursor': 1.4, 'striker': 1.1, 'striker_bell': 1.3, 'striker_slug': 1.5, 'striker_clip': 1.4})
