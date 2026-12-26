"""
THE SEWING TABLE (round 47, src/craft/tables/sets.ts): grey laminate with a steel rule let into its edge, a linen board
behind, cones of thread, rolls of cloth, and an industrial lockstitch machine in black japan, chrome and gold line. mm,
table space; the machine's parts are about its own needle (x 0, z 0, the plate at y 5): the set places them together.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xe8eef0, chips=0.32, blotch=0.09, scratch=0.55, grime=0.45, rust=0.06, surf='steel')
CHROME = km('chrome', 0xb6bfc4, 0xffffff, chips=0.35, blotch=0.1, scratch=0.4, grime=0.5, rust=0.02, surf='steel', light=0.3)
IRON = km('iron', 0x3b4046, 0x9aa3aa, chips=0.6, blotch=0.2, scratch=0.3, grime=0.5, rust=0.2, surf='steel')
JAPAN = km('japan', 0x24262b, 0x8f979c, chips=0.5, chip_w=2.2, blotch=0.22, scratch=0.3, grime=0.35, grime_c=0x6a5638, rust=0.05, surf='glass', light=0.3)
GOLD = km('gold', 0xb8924a, 0xf4dc9c, chips=0.2, blotch=0.25, scratch=0.3, grime=0.35, surf='steel', light=0.1)
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.35, blotch=0.1, scratch=0.45, grime=0.6, surf='steel')
GREY = km('grey', 0x7f878a, 0xc9d0d1, chips=0.2, chip_w=2, blotch=0.06, scratch=0.26, grime=0.5, rust=0.05, streak=0.1, surf='paint')
ENAM = km('enam', 0x55616a, 0xb4bec4, chips=0.26, chip_w=2, blotch=0.07, scratch=0.35, grime=0.6, rust=0.14, surf='paint')
LAM = km('lam', 0x9c9a90, 0x5a3c22, chips=0.4, chip_w=3, blotch=0.2, scratch=0.45, grime=0.55, streak=0.0, surf='plastic', two=0x93918a)
LINEN = km('linen', 0xbdb39c, None, blotch=0.05, scratch=0.0, grime=0.22, streak=0.05, weave=(6.4, 0.3), surf='cloth')
WALL = km('wall', 0x8d9391, 0xc9cdca, chips=0.05, blotch=0.03, scratch=0.05, grime=0.18, streak=0.12, surf='paint', two=0x838a88)
WAL = woody('walnut', 0x6a4526, 0x331b0b, per=11, edge=0x9c7044, chips=0.4, grime=0.6)
WALY = woody('walnuty', 0x6a4526, 0x331b0b, axis='y', per=11, edge=0x9c7044, chips=0.4, grime=0.6)
PAPER = km('paper', 0xd9cfb2, None, blotch=0.15, scratch=0.05, grime=0.35, surf='paper')
WHITE = km('white', 0xe9e6da, 0xffffff, chips=0.1, blotch=0.06, grime=0.2, surf='paint')
INK = km('ink', 0x1d1b1a, None, blotch=0.05, scratch=0, grime=0, light=0)
RED = km('red', 0x9a2c20, 0xe8a090, chips=0.2, blotch=0.14, grime=0.4, surf='cloth', weave=(3.4, 0.2))
def yarn(n, c): return km(n, c, None, blotch=0.05, scratch=0, grime=0.35, rib=('y', 4.0, 0.42), surf='cloth', light=0.2)
def cloth(n, c, **o): return km(n, c, None, blotch=0.05, scratch=0, grime=0.3, weave=(5, 0.3), surf='cloth', light=0.2, **o)
YC = [0x7c2a24, 0x2f4058, 0x8c7a58, 0x3a3c40, 0xd2c9b2, 0x5c4a5c, 0x54604e, 0xa56a3a]
YS = [yarn('y%d' % i, c) for i, c in enumerate(YC)]; CC = [cloth('c%d' % i, c) for i, c in enumerate((0x3c4a60, 0x8a7d66, 0x6e2c28, 0x4a4d50, 0xb5ab95, 0x5b6650))]
# the table, its steel rule, the board
A('wall', bare(sl(rect(1990, 540, 0, 316), -398, -388, LINEN, 1), '-z'), *[bare(bx((0, y, -388), (2060, 34, 30), WAL, 4), '-z') for y in (30, 602)], *[bare(bx((x, 316, -387), (34, 606, 32), WALY, 4), '-z') for x in (-1012, 1012)], *[scr((x, y, -372), 5, BRASS, x) for x in (-1012, 1012) for y in (60, 316, 570)], *[scr((x, 602, -372), 5, BRASS, x) for x in (-500, 0, 500)])
A('back', bare(sl(rect(2300, 520, 0, 880), -420, -410, WALL, 0), '-z'), *[bare(rod((-1150, y, -392), (1150, y, -392), 12, GREY, 12), '-z') for y in (800,)], *[bx((x, 800, -396), (16, 40, 22), STEEL, 2) for x in (-600, 0, 600)])
# cones of thread on a steel ledge over the board
A('cones', bx((0, 626, -318), (2060, 8, 150), GREY, 2), bx((0, 619, -243), (2060, 22, 5), GREY, 2))
for i in range(15):
    x = -930 + i * 126 + (i % 3) * 9; h = 118 - (i * 7) % 3 * 12; r = 40 - (i % 2) * 3; m = YS[(i * 5 + 2) % 8]
    A('cones', ly([(0, 0), (r + 3, 0), (r + 4, 4), (r + 2, 7), (0, 7)], PAPER, (x, 630, -318), 22), ly([(0, 6), (r - 3, 7), (r, 14), (r * 0.99, 24), (r * 0.62, h - 16), (r * 0.46, h - 9), (0, h - 9)], m, (x, 630, -318), 24), ly([(r * 0.3, h - 12), (r * 0.24, h + 10), (r * 0.16, h + 10), (0, h + 4)], PAPER, (x, 630, -318), 16))
# rolls of cloth on their side at the left, their ends toward the unit; folded lengths before them
for i, (x, y, r, L) in enumerate(((-930, 62, 62, 300), (-806, 58, 58, 280), (-866, 168, 58, 290), (-752, 156, 44, 250), (-820, 262, 46, 270))):
    m = CC[i]; z1 = -80 - (i % 3) * 14; A('rolls', bare(rod((x, y, z1 - L), (x, y, z1), r, m, 30, b=3), '-z')); sp = [(x + math.cos(t) * r * (0.24 + 0.72 * t / 25), y + math.sin(t) * r * (0.24 + 0.72 * t / 25), z1 + 0.5) for t in np.linspace(0, 25, 90)]; A('rolls', tb(sp, 1.7, km('sp%d' % i, hexk((0x3c4a60, 0x8a7d66, 0x6e2c28, 0x4a4d50, 0xb5ab95)[i], 0.42), None, grime=0, scratch=0, light=0), 200, 5), ly([(r * 0.24, 0), (r * 0.24, 7), (r * 0.18, 7), (r * 0.18, -8), (0, -8)], PAPER, (x, y, z1), 16, RX(math.pi / 2)))
    t = np.linspace(-0.3, 0.9, 9); A('rolls', sl([(x + math.cos(a + 1.2) * (r + 1.6), y + math.sin(a + 1.2) * (r + 1.6)) for a in t] + [(x + math.cos(a + 1.2) * (r - 2), y + math.sin(a + 1.2) * (r - 2)) for a in t[::-1]], z1 - L + 20, z1 + 3, m, 0.5))
for i in range(4): A('rolls', bare(bx((-880 + i * 3, 10 + i * 19, 66 + (i % 2) * 5), (214, 18, 150), CC[(i + 2) % 6], 7, RY(0.12 + i * 0.035), segs=3), '-y') if i == 0 else bx((-880 + i * 3, 10 + i * 19, 66 + (i % 2) * 5), (214, 18, 150), CC[(i + 2) % 6], 7, RY(0.12 + i * 0.035), segs=3))
# on the board: a paper pattern, a tape, tailor's shears on a nail, swatches under a clip
A('pins', bare(sl([(-720, 330), (-560, 322), (-548, 470), (-600, 548), (-700, 552), (-728, 440)], -388, -386.6, PAPER, 0), '-z'), *[rod((x, y, -386), (x + 3, y - 1, -372), 0.8, STEEL, 6) for x, y in ((-690, 536), (-564, 336), (-712, 344), (-606, 536))], *[ly([(0, -3), (3, -1.6), (3, 1.6), (0, 3)], m, (x + 3, y - 1, -371), 10) for (x, y), m in zip(((-690, 536), (-564, 336), (-712, 344), (-606, 536)), (RED, WHITE, WHITE, RED))])
for k in range(22): t = k / 21; x = -712 + 150 * t; y = 352 + 170 * t - 60 * math.sin(t * 3.1); A('pins', bx((x, y, -386.2), (6, 1.4, 0.4), INK, 0, RZ(0.8)))
A('pins', *[sl(chamfer(58, 78, 1, 800 + i * 48, 500 - (i % 2) * 20), -386 + i * 1.5, -384.4 + i * 1.5, CC[(i * 2 + 1) % 6], 0.4, at=None) for i in range(4)], rod((760, 546, -376), (984, 546, -376), 3, STEEL, 8), *[bx((800 + i * 48, 541 - (i % 2) * 6, -376), (14, 20, 8), STEEL, 1.5) for i in range(4)])
tape = [(690, 560, -376), (662, 540, -372), (650, 430, -372), (660, 350, -371), (690, 330, -370), (712, 360, -370), (706, 450, -371), (696, 520, -371)]
A('pins', bx((690, 566, -380), (16, 22, 12), STEEL, 2)); s = sweep(uid('tp'), None, lambda t: [(-0.5, -8), (0.5, -8), (0.5, 8), (-0.5, 8)], path=[np.asarray(p, float) for p in catmull(tape, 60)[0]], up=(0, 0, 1), caps=True); shade(s, 0.8); give(s, km('tape', 0xd8c890, None, blotch=0.12, grime=0.3, rib=('y', 9, 0.4), surf='cloth')); A('pins', s)
# odds: a pin cushion, a tin of buttons, bobbins in their tray, chalk
A('odds', ly([(0, 0), (40, 2), (52, 16), (50, 32), (34, 44), (10, 46), (0, 42)], RED, (-560, 0, 90), 20), *[tb([(-560 + math.cos(a) * 8, 45, 90 + math.sin(a) * 8), (-560 + math.cos(a) * 36, 43, 90 + math.sin(a) * 36), (-560 + math.cos(a) * 53, 20, 90 + math.sin(a) * 53)], 1.1, INK, 12, 5) for a in np.linspace(0, 6.28, 7)[:-1]])
for i in range(13): a = i * 2.4; r = 10 + (i % 4) * 9; p = np.array((-560 + math.cos(a) * r, 40, 90 + math.sin(a) * r)); q = p + np.array((math.cos(a) * 10, 40 + (i % 3) * 6, math.sin(a) * 10)); A('odds', rod(tuple(p), tuple(q), 0.9, STEEL, 6), ly([(0, -3.6), (3, -2), (3.6, 0), (3, 2), (0, 3.6)], (WHITE, YS[1], YS[0], YS[7])[i % 4], tuple(q), 10))
A('odds', ly([(0, 0), (52, 0), (54, 3), (54, 26), (51, 26), (51, 6), (0, 6)], STEEL, (-420, 0, -240), 30)); rng = np.random.RandomState(2)
for i in range(30): r = math.sqrt(rng.rand()) * 40; a = rng.rand() * 6.28; q = 7 + rng.rand() * 5; A('odds', ly([(0, 0.8), (q * 0.7, 0.8), (q, 2.6), (q, 1.4), (q * 0.9, -1), (0, -1)], (WHITE, YS[2], YS[3], BRASS, YS[0])[i % 5], (-420 + math.cos(a) * r, 9 + rng.rand() * 13, -240 + math.sin(a) * r), 12, RX(rng.randn() * 0.4)))
def bob(x, y, z, m, rot=None): return [ly([(0, 0), (13, 0), (13, 1.4), (5, 1.6), (5, 11.4), (13, 11.6), (13, 13), (4, 13), (4, 4), (0, 4)], CHROME, (x, y, z), 20, rot), ly([(5, 1.8), (11.4, 1.8), (11.4, 11.2), (5, 11.2)], m, (x, y, z), 20, rot)]
A('odds', bx((-250, 6, -258), (190, 12, 54), WAL, 3)); [A('odds', *bob(-326 + i * 38, 12, -258, YS[(i * 3) % 8])) for i in range(5)]
A('odds', bx((-300, 5, 250), (54, 9, 30), WHITE, 3, RY(0.5)), bx((-222, 5, 268), (48, 9, 28), CC[0], 3, RY(-0.3)))
G.done('cr_sew', 2048, density={'wall': 0.9, 'back': 0.75, 'cones': 0.8, 'rolls': 0.8, 'pins': 0.8, 'odds': 1.2})
