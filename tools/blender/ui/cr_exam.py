"""
THE EXAM ROOM (src/ui/body/health3d.ts): where a unit looks at its own wounds. White glazed tiles over grey enamelled steel, a
checked lino floor, a surgical lamp on a jointed arm, a glazed medicine cabinet, a scrub sink, a couch with a paper roll, a drip
stand, the turntable the unit stands on and the instrument trolley. mm; the unit stands at 0, 0, 0, the wall is at z -1300.
`panel` and `floor` are one length each and are laid side by side by the game.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xe8eef0, chips=0.2, blotch=0.02, scratch=0.45, grime=0.4, surf='steel')
IRON = km('iron', 0x3b4046, 0x8a939a, chips=0.3, blotch=0.03, scratch=0.3, grime=0.4, surf='steel')
BRASS = km('brass', 0xa08250, 0xe4d09c, chips=0.2, blotch=0.03, scratch=0.4, grime=0.5, surf='steel')
GREY = km('grey', 0x7c878b, 0xc9d0d1, chips=0.16, chip_w=2, blotch=0.02, scratch=0.22, grime=0.45, streak=0.1, surf='paint')
SLATE = km('slate', 0x4d5a63, 0xa3aeb5, chips=0.22, chip_w=2, blotch=0.02, scratch=0.3, grime=0.5, streak=0.1, surf='paint')
WHITE = km('white', 0xdedcd2, 0xffffff, chips=0.1, blotch=0.02, scratch=0.1, grime=0.35, surf='paint')
CER = km('cer', 0xdfe1dc, 0xffffff, chips=0.05, blotch=0.02, scratch=0.05, grime=0.4, streak=0.12, surf='glass')
RUB = km('rub', 0x26272a, 0x5c5e60, chips=0.2, blotch=0.03, grime=0.3, surf='rubber')
GROUT = km('grout', 0x6d7371, None, blotch=0.05, scratch=0, grime=0.3, surf='paint')
TL = [km('tl%d' % i, c, 0xf8faf6, chips=0.05, chip_w=1.4, blotch=0.02, scratch=0.05, grime=0.3, surf='glass') for i, c in enumerate((0xc6cbc6, 0xced2cc, 0xbdc4c0))]
LINO = [km('ln%d' % i, c, None, chips=0, blotch=0.03, scratch=0.3, grime=0.35, surf='paint') for i, c in enumerate((0xa8a69a, 0x62675f))]
LEATH = km('leath', 0x5a3a2c, 0x9a7058, chips=0.3, blotch=0.03, scratch=0.3, grime=0.5, surf='leather')
PAPER = km('paper', 0xddd8c8, None, blotch=0.03, scratch=0, grime=0.2, surf='paper')
CLOTH = km('cloth', 0xd2d3c8, None, blotch=0.03, scratch=0, grime=0.3, surf='cloth')
AMBER = km('amber', 0x7a4620, 0xd09050, chips=0.05, blotch=0.03, grime=0.3, surf='glass')
GLASS = km('glass', 0x9fb4b2, 0xf0faf8, chips=0.04, blotch=0.03, grime=0.2, surf='glass')
BLUE = km('blue', 0x3c5a74, 0xa8bccb, chips=0.2, blotch=0.02, grime=0.3, surf='paint')
RED = km('red', 0x96362a, 0xdc9a8c, chips=0.3, blotch=0.03, grime=0.3, surf='paint')
INK = km('ink', 0x1d1b1a, None, blotch=0, scratch=0, grime=0, light=0)
Z = -1300; rng = np.random.RandomState(5); RXm = RX(math.pi / 2)
# ---------------------------------------------------------------- one length of wall, 1200 wide
W, N, P = 1200, 8, 150
A('panel', bare(sl(rect(W, 2100, 0, 2070), Z - 12, Z - 6, GROUT, 0), '-z'))
for r in range(14):
    for c in range(N):
        A('panel', bare(bx((-W / 2 + (c + .5) * P, 1035 + (r + .5) * P, Z + rng.uniform(-.8, .8)), (P - 6, P - 6, 14), TL[int(rng.choice(3, p=(.6, .26, .14)))], 5, None, 2), '-z'))
A('panel', bare(bx((0, 985, Z + 12), (W, 70, 44), STEEL, 5), '-z', 'x', '-x'), *[scr((x, 985, Z + 35), 8, IRON, x) for x in (-450, -150, 150, 450)])
for sx in (-1, 1): A('panel', bare(bx((sx * 300, 535, Z + 2), (590, 820, 24), GREY, 6), '-z'), bare(bx((sx * 300, 535, Z + 14), (500, 700, 8), GREY, 5), '-z'), *[scr((sx * 300 + ax * 272, 535 + ay * 382, Z + 15), 7, STEEL, ax + ay) for ax in (-1, 1) for ay in (-1, 0, 1)])
A('panel', bare(bx((0, 62, Z + 12), (W, 126, 40), RUB, 6), '-z', 'x', '-x'))
A('panel', bare(rod((-W / 2, 1100, Z + 62), (W / 2, 1100, Z + 62), 15, STEEL, 14), 'x', '-x'), *[o for x in (-300, 300) for o in (rod((x, 1100, Z + 2), (x, 1100, Z + 50), 9, STEEL, 10), ly([(0, 0), (24, 0), (24, 5), (14, 9), (0, 9)], STEEL, (x, 1100, Z + 6), 16, RXm))])
# ---------------------------------------------------------------- one square of floor, 1200 by 1200 in tiles of 300
A('floor', *[bare(bx((-450 + i * 300, -10, -450 + j * 300), (297.5, 20, 297.5), LINO[(i + j) % 2], 2), '-y') for i in range(4) for j in range(4)], bare(bx((0, -14, 0), (1200, 20, 1200), INK, 0), '-y'))
# ---------------------------------------------------------------- the turntable
t = [ly([(0, 0), (492, 0), (498, 6), (498, 20), (484, 28), (0, 28)], RUB, segs=56), ly([(0, 28), (472, 28), (476, 32), (476, 62), (470, 68), (0, 68)], SLATE, segs=56), ly([(470, 60), (482, 60), (484, 66), (484, 78), (478, 84), (452, 84), (450, 76)], STEEL, segs=56)]
t += [ly([(0, 76)] + [q for i in range(14) for q in ((34 + i * 30, 84), (36 + i * 30, 88.5), (54 + i * 30, 88.5), (56 + i * 30, 84))] + [(452, 84), (452, 76)], RUB, segs=48)]
t += [scr((math.cos(a) * 476, 48, math.sin(a) * 476), 7, STEEL, a, RY(-a + math.pi / 2)) for a in np.linspace(0, 6.283, 17)[:-1]]
t += [bx((math.cos(a) * 477, 71, math.sin(a) * 477), (2.4, 1.2, 14 if i % 3 else 22), INK, 0, RY(-a + math.pi / 2)) for i, a in enumerate(np.linspace(0, 6.283, 73)[:-1])]
A('table', *t)
for sx in (-1, 1): A('table', sl([(-34, -118), (-22, -132), (22, -132), (34, -118), (38, 40), (44, 90), (30, 128), (0, 138), (-28, 126), (-40, 88), (-36, 0)], 0, 1.0, GREY, .3, at=M(T(sx * 86, 88.6, 24), RX(-math.pi / 2), RZ(-sx * .09))))
# ---------------------------------------------------------------- the trolley, about its own middle; top tray at 860
w, d = 640, 390; t = []
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * (w / 2 - 16), sz * (d / 2 - 16); t += [rod((x, 96, z), (x, 906, z), 11, STEEL, 14), ly([(0, 0), (13, 0), (13, 10), (8, 16), (0, 18)], RUB, (x, 902, z), 14), ly([(11, 0), (17, 2), (17, 20), (11, 24)], IRON, (x, 84, z), 14), rod((x - 13, 34, z + 10), (x + 13, 34, z + 10), 33, RUB, 26, b=4), rod((x - 15, 34, z + 10), (x + 15, 34, z + 10), 13, STEEL, 16), *[bx((x + q * 18, 62, z + 5), (4, 58, 30), STEEL, 1.5) for q in (-1, 1)], bx((x, 90, z + 2), (40, 5, 34), STEEL, 1.5)]
for y in (290, 860):
    t += [bx((0, y - 5, 0), (w, 8, d), STEEL, 2)] + [bx((0, y + 10, s * (d / 2 - 2)), (w, 32, 4), STEEL, 1.5) for s in (-1, 1)] + [bx((s * (w / 2 - 2), y + 10, 0), (4, 32, d), STEEL, 1.5) for s in (-1, 1)] + [rod((-w / 2, y + 27, s * (d / 2 - 2)), (w / 2, y + 27, s * (d / 2 - 2)), 4, STEEL, 10) for s in (-1, 1)]
t += [tb([(w / 2 - 6, 846, s * 150) if k == 0 else (w / 2 + 62, 940, s * (150 - k * 6)) if k == 2 else (w / 2 + 34, 870, s * 150) for k in range(3)], 9, STEEL, 20, 10) for s in (-1, 1)] + [rod((w / 2 + 62, 940, -142), (w / 2 + 62, 940, 142), 13, RUB, 16)]
# what lives on it: folded towels, a brown bottle and a jar below; a kidney dish, a gauze pad and a steel cup along the back above
t += [bx((-150 + i * 4, 302 + i * 27, 10 - i * 3), (230, 25, 170), CLOTH, 11, RY(.02 * i)) for i in range(4)] + [bx((-150 + i * 4, 302 + i * 27, 97 - i * 3), (228, 3, 2), BLUE, .5) for i in range(4)]
t += [ly([(0, 0), (40, 0), (43, 4), (43, 96), (30, 116), (17, 124), (17, 142), (0, 142)], AMBER, (90, 291, -20), 24), ly([(43.6, 24), (43.6, 78)], PAPER, (90, 291, -20), 24), ly([(0, 142), (20, 142), (20, 164), (0, 166)], IRON, (90, 291, -20), 20), ly([(0, 0), (48, 0), (50, 4), (50, 90), (44, 98), (0, 98)], GLASS, (206, 291, 10), 24), ly([(0, 98), (52, 98), (52, 114), (12, 118), (10, 130), (0, 132)], STEEL, (206, 291, 10), 24)]
kd = [(math.cos(a) * (92 + 26 * math.cos(2 * a)) * .95, math.sin(a) * 52 - 26 * math.cos(a) ** 2) for a in np.linspace(0, 6.283, 41)[:-1]]
t += [sl(kd, 0, 26, CER, 3, holes=[([(x * .9, y * .88 - 1) for x, y in kd], 5)], at=M(T(-208, 860, -128), RX(-math.pi / 2)))] + [bx((208, 866 + i * 5, -130), (104, 5, 82), CLOTH, 2, RY(.05 * i)) for i in range(4)] + [ly([(0, 0), (30, 0), (33, 3), (36, 74), (38, 76), (34, 76), (31, 6), (0, 6)], STEEL, (60, 860, -138), 24)] + [rod((60 + math.cos(a) * 10, 870, -138 + math.sin(a) * 10), (60 + math.cos(a) * 32, 1000 + 18 * math.sin(a * 3), -138 + math.sin(a) * 30), 2.6, STEEL, 8) for a in (.4, 2.2, 3.9, 5.3)]
A('trolley', *t)
# ---------------------------------------------------------------- the housing of the two dials (faces and needles are the game's)
X, Y = -1550, 1430
A('dials', bx((X, Y, Z + 55), (680, 390, 110), GREY, 14), bx((X, Y - 6, Z + 110), (636, 330, 6), SLATE, 4), *[scr((X + sx * 296, Y - 6 + sy * 144, Z + 115), 8, STEEL, sx * sy) for sx in (-1, 1) for sy in (-1, 1)])
for x in (X - 150, X + 150): A('dials', ly([(103, 0), (103, 10), (108, 18), (118, 18), (124, 10), (124, 0)], STEEL, (x, Y, Z + 112), 48, RXm))
A('dials', bx((X, 1705, Z + 40), (120, 150, 80), GREY, 8), ly([(34, 0), (34, 10), (42, 10), (42, 0)], STEEL, (X, 1705, Z + 80), 28, RXm), *[rod((X + s * 40, 1780, Z + 30), (X + s * 40, 3100, Z + 30), 13, STEEL, 12) for s in (-1, 1)], *[bx((X, y, Z + 26), (140, 22, 40), STEEL, 3) for y in (1990, 2500)])
# the height rule: white enamel, black ticks, a steel head on a slide
A('rule', bx((-620, 1090, Z + 72), (64, 1960, 10), WHITE, 2), *[bx((-650 + (46 if i % 10 == 0 else 32 if i % 5 == 0 else 20) / 2, 130 + i * 20, Z + 77.6), (46 if i % 10 == 0 else 32 if i % 5 == 0 else 20, 4 if i % 10 == 0 else 2.6, .8), INK if i % 10 else RED, 0) for i in range(96)], bx((-620, 1860, Z + 96), (92, 46, 44), STEEL, 5), bx((-620, 1840, Z + 190), (80, 8, 170), STEEL, 3), scr((-575, 1860, Z + 119), 10, IRON), *[bx((-620, y, Z + 40), (88, 30, 60), STEEL, 3) for y in (330, 1700)])
# three tiles have cracked
for x, y, a in ((-330, 1420, .5), (860, 1310, -.7), (-2210, 1900, .6)): A('rule', *[bx((x + k * 13, y + k * 17 * (1 if a > 0 else -1) + (k % 2) * 5, Z + 7.6), (2, 22, .6), INK, 0, RZ(-a - (k % 3) * .25)) for k in range(5)])
# ---------------------------------------------------------------- the glazed medicine cabinet
X, Y, CW, CH, CD = 1840, 1690, 760, 640, 210
A('cabinet', *[bx(c, s, WHITE, 4) for c, s in (((X - CW / 2 + 11, Y, Z + CD / 2), (22, CH, CD)), ((X + CW / 2 - 11, Y, Z + CD / 2), (22, CH, CD)), ((X, Y + CH / 2 - 11, Z + CD / 2), (CW + 16, 22, CD + 12)), ((X, Y - CH / 2 + 11, Z + CD / 2), (CW + 16, 22, CD + 12)))], bx((X, Y, Z + 10), (CW - 30, CH - 30, 6), GREY, 0), *[bx((X, y, Z + CD / 2), (CW - 40, 8, CD - 20), GLASS, 2) for y in (Y - 105, Y + 95)])
for s in (-1, 1):
    cx = X + s * CW / 4; f = lambda c, q: bx(c, q, WHITE, 3); zf = Z + CD + 8
    A('cabinet', f((cx - 172, Y, zf), (32, CH - 14, 18)), f((cx + 172, Y, zf), (32, CH - 14, 18)), f((cx, Y + CH / 2 - 23, zf), (370, 32, 18)), f((cx, Y - CH / 2 + 23, zf), (370, 32, 18)), rod((X + s * 28, Y - 40, zf + 22), (X + s * 28, Y + 40, zf + 22), 6, STEEL, 10), *[rod((X + s * 28, Y + q * 34, zf + 6), (X + s * 28, Y + q * 34, zf + 22), 5, STEEL, 8) for q in (-1, 1)], *[bx((cx + s * 184, Y + q * 220, zf + 4), (14, 54, 14), STEEL, 3) for q in (-1, 1)])
def bottle(x, y, z, r, h, m, cap=IRON, lab=True): return [ly([(0, 0), (r * .94, 0), (r, 3), (r, h * .66), (r * .8, h * .76), (r * .42, h * .82), (r * .42, h * .93), (0, h * .93)], m, (x, y, z), 18), ly([(0, h * .9), (r * .52, h * .9), (r * .52, h), (0, h * 1.01)], cap, (x, y, z), 16)] + ([ly([(r + .6, h * .16), (r + .6, h * .54)], PAPER, (x, y, z), 18)] if lab else [])
ms = [AMBER, GLASS, WHITE, AMBER, BLUE, GLASS, AMBER, WHITE]
for k, y in enumerate((Y - CH / 2 + 22, Y - 101, Y + 99)):
    x = X - CW / 2 + 66
    for i in range(8):
        r = rng.uniform(24, 38); h = rng.uniform(96, 160) * (1.0 if k else .95)
        if (i + k * 3) % 7 == 5: A('cabinet', bx((x + 4, y + 34, Z + 100), (74, 68, 90), PAPER, 2), bx((x + 4, y + 40, Z + 146), (30, 9, 1), RED, 0), bx((x + 4, y + 40, Z + 146), (9, 30, 1), RED, 0))
        else: A('cabinet', *bottle(x, y, Z + rng.uniform(80, 130), r, h, ms[(i * 3 + k) % 8], STEEL if i % 3 == 0 else IRON))
        x += 88
# ---------------------------------------------------------------- the scrub sink under it, its swan neck and elbow taps
X = 2560
A('sink', sl(chamfer(620, 440, 60, 0, 0), 0, 210, CER, 16, holes=[(chamfer(530, 340, 70, 0, -18), 40)], at=M(T(X, 760, Z + 236), RX(-math.pi / 2))), bx((X, 1010, Z + 20), (620, 160, 34), CER, 10), ly([(0, 0), (26, 0), (30, 6), (22, 10), (0, 10)], STEEL, (X, 800, Z + 250), 20))
A('sink', tb([(X, 1020, Z + 40), (X, 1020, Z + 90), (X, 1080, Z + 110), (X, 1220, Z + 112), (X, 1280, Z + 150), (X, 1290, Z + 210), (X, 1250, Z + 262), (X, 1205, Z + 266)], 13, STEEL, 60, 14), *[o for s in (-1, 1) for o in (ly([(0, 0), (30, 0), (30, 8), (18, 14), (18, 44), (0, 46)], STEEL, (X + s * 150, 1020, Z + 36), 20, RXm), rod((X + s * 150, 1028, Z + 74), (X + s * 176, 1052, Z + 200), 8, STEEL, 12, 6), ly([(0, -8), (12, -6), (14, 0), (12, 6), (0, 8)], RED if s < 0 else BLUE, (X + s * 176, 1052, Z + 204), 14))], tb([(X, 755, Z + 250), (X, 640, Z + 250), (X, 560, Z + 230), (X, 560, Z + 150), (X, 600, Z + 90), (X, 600, Z + 20)], 20, STEEL, 50, 14))
A('sink', bx((X - 390, 1300, Z + 60), (150, 210, 110), WHITE, 8), sl([(-60, 0), (60, 0), (60, 90), (-60, 120)], Z + 100, Z + 118, PAPER, 3, at=T(X - 390, 1090, 0)), bx((X - 390, 1330, Z + 116), (60, 20, 3), STEEL, 1))
# ---------------------------------------------------------------- the couch at the left: steel legs, brown leather, a paper roll drawn over it
X, L, ZC = -2050, 1500, -860
A('couch', bx((X, 640, ZC), (L, 46, 600), STEEL, 6), bx((X + 170, 706, ZC), (L - 360, 92, 610), LEATH, 26, None, 3), *[rod((X + sx * (L / 2 - 80), 30, ZC + sz * 240), (X + sx * (L / 2 - 80), 620, ZC + sz * 240), 17, STEEL, 14) for sx in (-1, 1) for sz in (-1, 1)], *[ly([(0, 0), (30, 0), (30, 20), (18, 32), (0, 32)], RUB, (X + sx * (L / 2 - 80), 0, ZC + sz * 240), 16) for sx in (-1, 1) for sz in (-1, 1)], rod((X - L / 2 + 80, 200, ZC + 240), (X + L / 2 - 80, 200, ZC + 240), 11, STEEL, 12))
hd = M(T(X - L / 2 + 350, 706, ZC), RZ(-.55)); hb = [bx((-190, 0, 0), (400, 92, 610), LEATH, 26, None, 3)]; [xform(o, hd) for o in hb]; A('couch', *hb)
A('couch', bx((X + 200, 755, ZC + 4), (L - 420, 3, 460), PAPER, 1), bx((X + L / 2 - 8, 700, ZC + 4), (3, 110, 460), PAPER, 1), rod((X + L / 2 - 20, 640, ZC - 226), (X + L / 2 - 20, 640, ZC + 234), 46, PAPER, 24), rod((X + L / 2 - 20, 640, ZC - 290), (X + L / 2 - 20, 640, ZC + 300), 9, STEEL, 12))
# ---------------------------------------------------------------- the drip stand by it
X, ZD = -1000, -960
A('drip', rod((X, 60, ZD), (X, 2010, ZD), 11, STEEL, 14), rod((X, 60, ZD), (X, 1100, ZD), 15, STEEL, 14), ly([(0, 0), (22, 0), (24, 20), (20, 34), (0, 34)], IRON, (X, 1090, ZD), 16), *[o for a in np.linspace(.3, 6.58, 6)[:-1] for o in (rod((X, 78, ZD), (X + math.cos(a) * 270, 52, ZD + math.sin(a) * 270), 11, STEEL, 10), rod((X + math.cos(a) * 270 - 10, 24, ZD + math.sin(a) * 270), (X + math.cos(a) * 270 + 10, 24, ZD + math.sin(a) * 270), 24, RUB, 20))], *[tb([(X, 2000, ZD), (X + s * 60, 2030, ZD), (X + s * 120, 2010, ZD), (X + s * 134, 1975, ZD), (X + s * 120, 1960, ZD), (X + s * 106, 1975, ZD)], 6, STEEL, 40, 10) for s in (-1, 1)])
A('drip', sl(chamfer(130, 220, 26, X + 120, 1830), ZD - 20, ZD + 20, GLASS, 12), sl(rect(84, 90, X + 120, 1830), ZD + 20, ZD + 21.5, PAPER, 0), *[bx((X + 112, 1850 - i * 16, ZD + 22), (56 - 14 * (i % 2), 4, .6), INK, 0) for i in range(4)], rod((X + 120, 1690, ZD), (X + 120, 1722, ZD), 12, GLASS, 14), tb([(X + 120, 1690, ZD), (X + 122, 1500, ZD + 20), (X + 70, 1240, ZD + 44), (X + 30, 1120, ZD + 30), (X + 60, 1010, ZD + 50), (X + 40, 1160, ZD + 40), (X + 20, 1200, ZD + 20)], 4, PAPER, 90, 8))
# ---------------------------------------------------------------- the lamp: a surgical dish of seven bulbs on a jointed arm from the ceiling
LP = M(T(1230, 2030, 60), RZ(-.42), RX(.16))
dish = [ly([(0, 78), (60, 80), (190, 58), (290, 10), (306, -12), (300, -18), (284, -14), (186, 30), (0, 48)], WHITE, segs=48), ly([(296, -20), (312, -16), (314, -4), (302, 2)], STEEL, segs=48), ly([(0, 78), (62, 80), (54, 116), (0, 120)], GREY, segs=28), ly([(0, -96), (13, -94), (17, -80), (15, -24), (22, -12), (22, 10), (0, 10)], STEEL, segs=20)]
at = [(0, 0)] + [(math.cos(a) * 172, math.sin(a) * 172) for a in np.linspace(0, 6.283, 7)[:-1]]
dish += [ly([(56, -22), (66, -18), (66, 6), (56, 10)], STEEL, (x, 14 if i else 24, z), 24) for i, (x, z) in enumerate(at[1:], 1)] + [tb([(-330, 0, 0), (-330, 90, 0), (-200, 190, 0), (0, 214, 0), (200, 190, 0), (330, 90, 0), (330, 0, 0)], 11, STEEL, 60, 12)] + [ly([(0, 0), (20, 0), (22, 12), (14, 26), (0, 28)], IRON, (s * 312, 0, 0), 16, RZ(-s * math.pi / 2)) for s in (-1, 1)]
[xform(o, LP) for o in dish]; e = (np.asarray(LP) @ np.array([0, 214, 0, 1.0]))[:3]; j = (1660, 2560, -300)
A('lamp', *dish, ly([(0, -30), (24, -26), (28, 0), (24, 26), (0, 30)], IRON, tuple(e), 18), rod(tuple(e), j, 17, WHITE, 16), ly([(0, -40), (32, -36), (36, 0), (32, 36), (0, 40)], IRON, j, 20), rod(j, (1500, 3200, -500), 22, WHITE, 16))
BULB = km('bulb', 0xfff4dc, None, blotch=0, scratch=0, grain=0, grime=0, light=0, surf='matte'); g = [ly([(0, -10), (56, -8), (56, 4), (0, 6)], BULB, (x, 6 if i else 40, z), 24) for i, (x, z) in enumerate(at[1:], 1)]; [xform(o, LP) for o in g]; A('glow', *g)
G.done('cr_exam', 2048, density={'panel': .62, 'floor': .4, 'table': .8, 'trolley': 1.0, 'dials': .7, 'rule': .8, 'cabinet': .8, 'sink': .55, 'couch': .4, 'drip': .5, 'lamp': .8, 'glow': .3})
