"""
THE SEWING MACHINE (round 47): the craft table's own, close enough to thread; black japan, gold lines, nickel fittings. mm,
about its own needle (x 0, z 0, the plate at y 5).
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xf0f6f8, chips=0.7, blotch=0.2, scratch=0.6, grime=0.5, rust=0.12, surf='steel')
CHROME = km('chrome', 0xa9b2b8, 0xf2f6f8, chips=0.4, blotch=0.12, scratch=0.35, grime=0.5, rust=0.03, surf='steel', light=0.3)
IRON = km('iron', 0x3b4046, 0x9aa3aa, chips=0.6, blotch=0.2, scratch=0.3, grime=0.5, rust=0.2, surf='steel')
JAPAN = km('japan', 0x24262b, 0x8f979c, chips=0.16, chip_w=1.6, blotch=0.05, scratch=0.16, grime=0.12, grime_c=0x4a4030, surf='glass', light=0.3)
GOLD = km('gold', 0xb8924a, 0xf4dc9c, chips=0.2, blotch=0.25, scratch=0.3, grime=0.35, surf='steel', light=0.1)
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.6, blotch=0.22, scratch=0.45, grime=0.6, surf='steel')
GREY = km('grey', 0x7f878a, 0xd3d9da, chips=0.5, chip_w=2, blotch=0.16, scratch=0.3, grime=0.6, rust=0.1, streak=0.15, surf='paint')
ENAM = km('enam', 0x55616a, 0xb4bec4, chips=0.6, chip_w=2, blotch=0.18, scratch=0.35, grime=0.6, rust=0.14, surf='paint')
LAM = km('lam', 0x9c9a90, 0x5a3c22, chips=0.4, chip_w=3, blotch=0.2, scratch=0.45, grime=0.55, streak=0.0, surf='plastic', two=0x93918a)
LINEN = km('linen', 0xb7ae99, None, blotch=0.2, scratch=0.04, grime=0.5, streak=0.18, weave=(5.2, 0.34), surf='cloth')
WALL = km('wall', 0x8d9391, 0xc9cdca, chips=0.35, blotch=0.22, scratch=0.1, grime=0.5, streak=0.35, surf='paint', two=0x838a88)
WAL = woody('walnut', 0x6a4526, 0x331b0b, per=11, edge=0x9c7044, chips=0.4, grime=0.6)
WALY = woody('walnuty', 0x6a4526, 0x331b0b, axis='y', per=11, edge=0x9c7044, chips=0.4, grime=0.6)
PAPER = km('paper', 0xd9cfb2, None, blotch=0.15, scratch=0.05, grime=0.35, surf='paper')
WHITE = km('white', 0xe9e6da, 0xffffff, chips=0.1, blotch=0.06, grime=0.2, surf='paint')
INK = km('ink', 0x1d1b1a, None, blotch=0.05, scratch=0, grime=0, light=0)
RED = km('red', 0x9a2c20, 0xe8a090, chips=0.2, blotch=0.14, grime=0.4, surf='cloth', weave=(3.4, 0.2))
def yarn(n, c): return km(n, c, None, blotch=0.12, scratch=0, grime=0.45, rib=('y', 3.0, 0.42), surf='cloth', light=0.2)
def cloth(n, c, **o): return km(n, c, None, blotch=0.18, scratch=0, grime=0.5, weave=(3.6, 0.3), surf='cloth', light=0.2, **o)
YC = [0x7c2a24, 0x2f4058, 0x8c7a58, 0x3a3c40, 0xd2c9b2, 0x5c4a5c, 0x54604e, 0xa56a3a]
YS = [yarn('y%d' % i, c) for i, c in enumerate(YC)]; CC = [cloth('c%d' % i, c) for i, c in enumerate((0x3c4a60, 0x8a7d66, 0x6e2c28, 0x4a4d50, 0xb5ab95, 0x5b6650))]
def bob(x, y, z, m, rot=None): return [ly([(0, 0), (13, 0), (13, 1.4), (5, 1.6), (5, 11.4), (13, 11.6), (13, 13), (4, 13), (4, 4), (0, 4)], CHROME, (x, y, z), 20, rot), ly([(5, 1.8), (11.4, 1.8), (11.4, 11.2), (5, 11.2)], m, (x, y, z), 20, rot)]
# ================================================================ the machine
BED = 5.0; B = A
B('body', sl(chamfer(420, 200, 12, 120, 0), -6, BED - 2, JAPAN, 2, at=UP), *[sl(chamfer(w, 188, 4, x, 0), -2, BED, STEEL, 1, holes=h, at=UP) for x, w, h in ((-62, 44, ()), (0, 74, [(chamfer(46, 66, 5, 0, 6), -1)]), (180, 280, [(circ(60, 20, 60, 0), None)][:0]))])
B('plate', sl(chamfer(44, 64, 5, 0, 6), 0, BED + 0.4, CHROME, 0.8, holes=[(rect(3.4, 9, 0, 0), None), (rect(3, 26, -8, 8), 2), (rect(3, 26, 8, 8), 2)], at=UP), *[scr((x, BED + 0.2, -6 - y), 3, STEEL, x, UP) for x, y in ((-16, 30), (16, -16))], *[bx((sx * 8, BED + 0.6 + 0.0, -8 + k * 3.4 - 11), (2.4, 1.6, 1.8), STEEL, 0.3) for sx in (-1, 1) for k in range(7)], *[bx((26 + i * 6, BED + 0.1, 0), (0.9, 0.4, 60), INK, 0) for i in range(1)])
def rr(w, h, c=0.42, n=5): return rounded_poly(4, 1, 0.5, n) if False else [(math.copysign(abs(math.cos(a)) ** c, math.cos(a)) * w, math.copysign(abs(math.sin(a)) ** c, math.sin(a)) * h) for a in np.linspace(0, 2 * math.pi, 33)[:-1]]
path = [np.asarray(p, float) for p in catmull([(236, 2, -4), (236, 50, -4), (234, 110, -2), (222, 168, 0), (180, 200, 0), (120, 207, 0), (60, 207, 0), (24, 206, 0)], 40)[0]]
wd = lambda t: float(np.interp(t, [0, 0.12, 0.3, 0.48, 0.62, 1], [62, 48, 40, 41, 36, 40])); dp = lambda t: float(np.interp(t, [0, 0.12, 0.3, 0.5, 0.7, 1], [66, 54, 46, 42, 38, 42]))
arm = sweep(uid('arm'), None, lambda t: rr(wd(t), dp(t)), path=path, up=(0, 0, 1), caps=True); shade(arm, 0.9); give(arm, JAPAN); B('body', arm)
B('body', sl(chamfer(140, 136, 22, 236, 0), 0, 14, JAPAN, 5, at=UP, segs=3), *[scr((236 + sx * 58, 14, sz * 52), 5, STEEL, sx + sz, UP) for sx in (-1, 1) for sz in (-1, 1)])
hd = bx((0, 178, 0), (84, 156, 88), JAPAN, 15, segs=4); B('body', hd)
B('body', bare(sl(chamfer(66, 136, 8, 0, 178), 41.5, 43.4, CHROME, 0.8, at=RY(-math.pi / 2)), 'x'), *[scr((-43.5, y, z), 3.4, STEEL, y, RY(-math.pi / 2)) for y in (118, 238) for z in (-22, 22)], *[tb([(-43.8, 178 + math.sin(t) * r * 1.6, math.cos(t) * r) for t in np.linspace(0, 6.283, 25)], 0.8, INK, 40, 5) for r in (10, 17, 24)])
# gold lines down the head, along the arm and round the pillar, a brass badge, the stitch dial
fr = lambda y: 44.4
B('body', *[tb(p, 0.9, GOLD, 60, 5) for p in ([(-31, 112, 44.2), (-31, 244, 44.2), (31, 244, 44.2), (31, 112, 44.2)],)], *[tb([(48, 206 + s * 23, 41.4), (90, 206 + s * 23, 39.8), (150, 205 + s * 22, 40.8), (176, 203 + s * 20, 41.6)], 0.9, GOLD, 40, 5) for s in (-1, 1)], *[tb([(x0 + d * (r * math.cos(t)), 206 + sy * r * math.sin(t), 41) for t in np.linspace(0, 4.4, 14) for r in [q * (1 - t / 6)]], 0.9, GOLD, 40, 5) for d, x0, sy, q in ((1, 116, 1, 11), (-1, 84, 1, 11), (1, 136, -1, 8), (-1, 64, -1, 8))], *[sl([(x + math.cos(an + u) * l * (1 if abs(u) < 0.1 else 0.55), 206 + y + math.sin(an + u) * l * (1 if abs(u) < 0.1 else 0.55)) for u in (-0.5, 0, 0.5)] + [(x, 206 + y)], 39.4, 41.2, GOLD, 0.4) for x, y, an, l in ((122, -6, -0.5, 12), (78, -6, math.pi + 0.5, 12), (144, 7, 0.5, 11), (56, 7, math.pi - 0.5, 11), (100, 13, 1.57, 8), (100, -13, -1.57, 8))], tn([(0, 3), (7, 3), (9, 1.4), (9, 0), (0, 0)], GOLD, (100, 206, 39), 18))
B('body', *[tn([(0, 5), (19, 5), (21, 3.4), (24, 3.4), (26, 1.4), (26, 0), (0, 0)], BRASS, (236, 66, 50), 32), tn([(0, 6.4), (15, 6.4), (15, 5), (0, 5)], JAPAN, (236, 66, 50), 28), tn([(0, 8), (7, 8), (9, 6.4), (0, 6.4)], BRASS, (236, 66, 50), 6)], *[bx((236 + math.cos(a) * 22, 66 + math.sin(a) * 22, 53.6), (1.2, 3.4, 0.6), INK, 0, RZ(a - math.pi / 2)) for a in np.linspace(0, 6.283, 25)[:-1]])
B('body', sl(rect(12, 48, 232, 132), 43, 45.6, CHROME, 1, holes=[(rect(4.4, 40, 232, 132), None)]), tn([(0, 58), (6, 58), (7.6, 55), (7.6, 47), (4, 45), (3, 38), (0, 38)], CHROME, (232, 140, 0), 18), *[bx((241, 114 + i * 6, 45.6), (4, 1, 0.4), INK, 0) for i in range(7)])
# the thread's way: spool pin and spool, a guide on the arm, the tension discs, the slot of the take-up, two hooks
B('body', ly([(0, 0), (9, 0), (9, 5), (3, 7), (3, 62), (0, 63)], CHROME, (150, 238, -6), 16), ly([(0, 0), (22, 0), (22, 4), (8, 6), (8, 50), (20, 52), (20, 56), (0, 56)], woody('spw', 0xb08850, 0x6a4422, axis='y', per=6), (150, 243, -6), 22), ly([(8, 5), (20, 6), (19, 28), (20, 50), (8, 51)], YS[0], (150, 243, -6), 22))
B('body', tb([(60, 240, 0), (60, 262, 2), (60, 268, 10), (54, 262, 14), (52, 252, 10)], 1.7, CHROME, 24, 8), ly([(0, 0), (7, 0), (7, 4), (0, 5)], CHROME, (60, 238, 0), 14))
TX, TY = 14, 146; B('body', tn([(0, 0), (6, 0), (6, 34), (0, 34)], CHROME, (TX, TY, 42), 12), tn([(0, 6), (15, 3.4), (17, 5), (15, 7), (0, 8)], CHROME, (TX, TY, 42), 26), tn([(0, 9), (15, 9.4), (17, 8), (15, 11), (0, 12)], CHROME, (TX, TY, 42), 26), helix((TX, TY, 55), 8, 12, 4, 1.2, STEEL, 'z'), tn([(0, 26), (10, 26), (11.4, 28), (11.4, 37), (9, 40), (0, 40)], CHROME, (TX, TY, 42), 18), *[bx((TX + math.cos(a) * 11.4, TY + math.sin(a) * 11.4, 74.6), (1.6, 1.6, 9), STEEL, 0.4, RZ(a)) for a in np.linspace(0, 6.283, 15)[:-1]])
B('body', sl(rect(9, 74, -16, 196), 43, 44.8, CHROME, 0.8, holes=[(rect(4.6, 66, -16, 196), None)]), sl(rect(4.6, 66, -16, 196), 42, 43.6, INK, 0), tb([(-16, 128, 43), (-16, 128, 52), (-22, 124, 54), (-22, 118, 50), (-15, 118, 48)], 1.6, CHROME, 24, 8), tb([(0, 100, 30), (0, 98, 44), (-7, 94, 46), (-8, 88, 42), (0, 87, 38)], 1.4, CHROME, 24, 8))
B('body', ly([(0, 0), (11, 0), (11, 3), (7, 5), (7, 11), (0, 12)], CHROME, (-18, 254, 0), 16), ly([(0, 0), (8, 0), (9, 8), (5, 14), (0, 15)], CHROME, (16, 254, -10), 14), ly([(0, 0), (4, 0), (4, 3), (0, 4)], RED, (0, 255, 20), 10), rod((22, 60, -16), (22, 112, -16), 4.6, CHROME, 12), ly([(8, 0), (9, 1), (9, 9), (8, 10)], STEEL, (0, 96, 0), 16))
B('body', rod((262, 206, 0), (300, 206, 0), 17, STEEL, 20), ly([(0, 0), (30, 0), (32, 4), (32, 12), (26, 16), (0, 16)], JAPAN, (262, 206, 0), 26, RZ(-math.pi / 2)))
# the bobbin winder on the pillar's shoulder
B('body', bx((262, 246, 18), (26, 20, 22), JAPAN, 4), rod((252, 262, 26), (252, 262, 58), 3, CHROME, 10), *[(xform(o, M(T(252, 262, 44), RX(math.pi / 2))), o)[1] for o in bob(0, 0, 0, YS[1])], tb([(262, 256, 10), (278, 268, 6), (292, 262, 0)], 4, STEEL, 16, 8))
B('bar', rod((0, 66, 0), (0, 150, 0), 5.4, CHROME, 16), bx((0, 64, 0), (15, 20, 14), CHROME, 2.5), tn([(0, 0), (4, 0), (4, 8), (7, 9), (7, 18), (5, 20), (0, 20)], CHROME, (0, 64, 6), 14, RY(math.pi / 2)), ly([(0, 0.0), (0.5, 1), (1.5, 9), (1.7, 18), (1.7, 34), (2.6, 37), (2.6, 58), (0, 58)], STEEL, (0, 0, 0), 12), bx((0, 13.4, 0), (1.5, 6.6, 4.6), INK, 0.3))
B('foot', rod((22, 24, -16), (22, 74, -16), 4.2, CHROME, 12), bx((13, 26, -13), (24, 20, 12), CHROME, 2.5), tn([(0, 0), (6, 0), (7, 2), (7, 9), (5, 11), (0, 11)], CHROME, (14, 26, -7), 14), *[sweep(uid('toe'), None, lambda t: [(-4.4, -1.5), (4.4, -1.5), (4.4, 1.5), (-4.4, 1.5)], path=[np.asarray(p, float) for p in catmull([(sx * 7.4, 18, -20), (sx * 7.4, 9, -16), (sx * 7.4, 6.6, -6), (sx * 7.4, 6.6, 10), (sx * 7.4, 8.4, 20), (sx * 7.4, 13, 26)], 20)[0]], up=(1, 0, 0), caps=True) for sx in (-1, 1)])
for o in G.P['foot'][3:]: shade(o, 0.6); give(o, CHROME)
B('lever', tb([(0, 0, -4), (0, 0, 12), (2, 2, 24), (0, 4, 34)], 3, CHROME, 20, 8), tn([(5.6, -1.8), (5.6, 1.8), (2.6, 1.8), (2.6, -1.8), (5.6, -1.8)], CHROME, (0, 5, 40), 18, RY(0.6)))
B('wheel', ly([(74, 0), (80, 3), (82, 9), (80, 15), (74, 18), (64, 17), (62, 9), (64, 1), (74, 0)], CHROME, (0, 0, 0), 44, RZ(-math.pi / 2)), ly([(62, 4), (64, 5), (64, 13), (62, 14)], JAPAN, (0, 0, 0), 40, RZ(-math.pi / 2)), *[(xform(o, RX(a)), o)[1] for a in np.linspace(0, 6.283, 6)[:-1] for o in [bx((9, 40, 0), (9, 52, 19), JAPAN, 3.4)]], ly([(0, -2), (20, -2), (22, 0), (22, 17), (17, 19), (17, 30), (13, 34), (0, 34)], JAPAN, (0, 0, 0), 26, RZ(-math.pi / 2)), ly([(0, 34), (12, 34), (14, 36), (14, 42), (10, 45), (0, 45)], CHROME, (0, 0, 0), 22, RZ(-math.pi / 2)), *[(xform(o, RX(a)), o)[1] for a in np.linspace(0, 6.283, 6)[:-1] for o in [bx((9, 40, 0), (9.6, 34, 3), GOLD, 0.6)]])
G.done('cr_sew_mc', 2048, density={'body': 1.0, 'plate': 1.7, 'bar': 1.9, 'foot': 1.8, 'lever': 1.5, 'wheel': 0.7})
