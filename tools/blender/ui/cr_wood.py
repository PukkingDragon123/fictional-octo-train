"""
THE WORKBENCH (round 47, src/craft/tables/sets.ts): a corporate workshop's bench. Thick stained maple under a steel lip, a
perforated board of cream enamel behind it with the hand tools on their hooks, a steel shelf of tins and jars over it, a
cabinet of small-parts drawers, an engineer's vice, a jointed lamp in grey enamel. mm, table space.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xe8eef0, chips=0.32, blotch=0.09, scratch=0.55, grime=0.45, rust=0.08, surf='steel')
IRON = km('iron', 0x3b4046, 0x8a939a, chips=0.35, blotch=0.1, scratch=0.3, grime=0.5, rust=0.2, surf='steel')
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.35, blotch=0.1, scratch=0.45, grime=0.6, surf='steel')
VBLU = km('vblu', 0x33526e, 0x9fb2bf, chips=0.45, chip_w=2, blotch=0.08, scratch=0.35, grime=0.5, rust=0.1, surf='paint')
ENAM = km('enam', 0x55616a, 0xa8b2b8, chips=0.26, chip_w=2, blotch=0.07, scratch=0.35, grime=0.6, rust=0.14, surf='paint')
GREY = km('grey', 0x7c8689, 0xc9d0d1, chips=0.2, chip_w=2, blotch=0.06, scratch=0.26, grime=0.5, rust=0.05, streak=0.1, surf='paint')
CREAM = punched(km('cream', 0xb9b3a2, 0xe8e4d8, chips=0.1, chip_w=2, blotch=0.05, scratch=0.12, grime=0.4, rust=0.04, streak=0.12, surf='paint'), 25, 3.1)
WALL = km('wall', 0x8d9391, 0xc9cdca, chips=0.12, blotch=0.08, scratch=0.05, grime=0.4, streak=0.25, surf='paint', two=0x838a88)
WHITE = km('white', 0xe9e6da, 0xffffff, chips=0.1, blotch=0.06, grime=0.2, surf='paint')
PAPER = km('paper', 0xd9cfb2, None, blotch=0.15, scratch=0.05, grime=0.35, surf='paper')
RUB = km('rub', 0x24221f, 0x5a5650, chips=0.3, blotch=0.15, grime=0.4, surf='rubber')
RED = km('red', 0x9a2c20, 0xe8a090, chips=0.5, blotch=0.14, grime=0.4, surf='paint')
INK = km('ink', 0x1d1b1a, None, blotch=0.05, scratch=0, grime=0, light=0)
GLASS = km('glass', 0x8fa5a2, 0xe8f6f2, chips=0.05, blotch=0.06, grime=0.4, surf='glass')
BEECH = woody('beech', 0xa06c38, 0x54300f, axis='y', per=9, edge=0xd0a468, chips=0.4, grime=0.6)
# what is behind: the board of tools on its frame, the wall over it
A('wall', *[bare(sl(rect(1016, 590, sx * 510, 318), -400, -386, CREAM, 2), '-z') for sx in (-1, 1)], *[bare(sl(rect(24, 614, x, 312), -392, -378, ENAM, 2), '-z') for x in (-1020, 0, 1020)], bare(bx((0, 12, -380), (2060, 24, 20), ENAM, 3), '-z'), *[scr((x, y, -378), 5, STEEL, x + y) for x in (-1020, 0, 1020) for y in (60, 200, 420, 560)])
A('back', bare(sl(rect(2300, 520, 0, 880), -420, -410, WALL, 0), '-z'), *[bare(tb([(x0, 1100, -395), (x0, 760, -395), (x0 + 0.1, 700, -395)], 11, GREY, 20, 12)) for x0 in (560, 596)], *[bx((578, y, -396), (96, 14, 18), STEEL, 2) for y in (900, 760)])
# the shelf and what stands on it
A('shelf', bx((0, 632, -318), (2060, 9, 176), GREY, 2), bx((0, 622, -231), (2060, 30, 6), GREY, 2), *[sl([(-398, 520), (-390, 520), (-240, 622), (-240, 630), (-398, 630)], x - 4, x + 4, GREY, 1, at=RY(-math.pi / 2)) for x in (-760, -250, 250, 760)])
for i, x in enumerate((-900, -640, -80, 180, 700)): A('shelf', sl(chamfer(74, 22, 2, x, 622), -228, -225, BRASS, 0.8, holes=[(rect(64, 14, x, 622), -226.6)]), sl(rect(62, 12, x, 622), -227, -225.8, PAPER, 0), *[bx((x - 22 + k * 8, 622, -225.6), (5 if k % 3 else 3, 3, 0.4), INK, 0) for k in range(6)])
def tin(x, r, h, m, lab, z=-316, lid=STEEL):
    return [ly([(0, 0), (r, 0), (r + 1.6, 1.5), (r, 3.5), (r, h * 0.32), (r + 0.8, h * 0.34), (r, h * 0.36), (r, h - 4), (r + 1.8, h - 2), (r, h), (0, h)], m, (x, 637, z), 26), ly([(r + 0.9, h * 0.16), (r + 0.9, h * 0.8)], lab, (x, 637, z), 26), ly([(0, h), (r * 0.86, h), (r * 0.86, h + 3), (0, h + 3)], lid, (x, 637, z), 24)]
A('jars', *tin(-930, 44, 104, ENAM, PAPER), *tin(-828, 36, 80, RED, PAPER, -300), *tin(-742, 40, 118, GREY, WHITE, -322), *tin(120, 48, 96, STEEL, PAPER), *tin(228, 34, 74, IRON, WHITE, -290), *tin(820, 46, 110, GREY, PAPER))
def jar(x, h=104, z=-312): return [ly([(0, 0), (30, 0), (34, 4), (34, h - 24), (28, h - 12), (28, h - 6), (0, h - 6)], GLASS, (x, 637, z), 22), ly([(0, h - 6), (31, h - 6), (31.6, h - 4), (31.6, h + 10), (29, h + 12), (0, h + 12)], IRON, (x, 637, z), 24)]
A('jars', *jar(-560), *jar(-482, 96, -326), *jar(-404, 104, -306), *jar(330), *jar(408, 92, -324))
A('jars', bx((-190, 676, -316), (150, 78, 110), woody('crate', 0x9a7244, 0x543519, per=10, chips=0.3), 3), bx((-190, 700, -259), (156, 14, 5), STEEL, 1), *[scr((-190 + sx * 68, 700, -256), 4, IRON) for sx in (-1, 1)], bx((560, 664, -312), (120, 54, 96), GREY, 3), bx((560, 692, -312), (126, 8, 102), GREY, 2), bx((560, 668, -262), (34, 12, 6), BRASS, 1.5))
# hand tools on their hooks at the right: ring spanners from small to large, chisels in a rack, a square
def hook(x, y): return [rod((x, y, -386), (x, y + 2, -352), 2.2, STEEL, 8), rod((x, y + 2, -353), (x, y + 12, -351), 2.2, STEEL, 8), sl(rect(12, 20, x, y - 4), -386, -383, STEEL, 0.8)]
for i in range(5):
    x, L, r = 640 + i * 44, 150 + i * 24, 13 + i * 1.6; top = 548; w = 8 + i * 0.8
    A('tools', sl([(x - w * 0.62, top - L), (x + w * 0.62, top - L), (x + w * 0.5, top - L / 2), (x + w * 0.62, top), (x - w * 0.62, top), (x - w * 0.5, top - L / 2)], -374, -367, STEEL, 1.6), *[sl(circ(r * k, 20, x, yy), -376, -365, STEEL, 1.6, holes=[(circ(r * k * 0.58, 12, x, yy), None)]) for yy, k in ((top, 1), (top - L, 1.12))], *hook(x, top + r * 0.4))
A('tools', bx((742, 262, -366), (250, 20, 40), BEECH, 3))
for i, w in enumerate((8, 12, 16, 20, 26)):
    x = 646 + i * 48; A('tools', bx((x, 186, -364), (w, 150, 3.4), STEEL, 0.6), ly([(0, 0), (7, 0), (8, 6), (8, 16), (0, 16)], BRASS, (x, 270, -364), 16), ly([(0, 14), (10, 14), (13, 24), (14, 60), (12, 88), (13.5, 98), (11, 106), (0, 108)], BEECH, (x, 270, -364), 18), ly([(12.6, 97), (15, 99), (15, 103), (12, 105)], STEEL, (x, 270, -364), 18))
A('tools', bx((-986 + 30, 430, -372), (24, 220, 18), BEECH, 2), bx((-880, 534, -372), (190, 34, 3), STEEL, 0.5), *[bx((-968 + i * 10, 546, -370), (1.2, 8 if i % 5 else 14, 0.6), INK, 0) for i in range(18)], *[scr((-956, y, -363), 4, BRASS, y) for y in (380, 520)], *hook(-900, 552))
# a clipboard with a drawing pinned over it, a mains socket on its conduit
A('tools', sl(chamfer(130, 172, 3, 940, 130), -384, -380, BEECH, 1), sl(rect(116, 146, 940, 122), -380, -379, PAPER, 0), sl(rect(48, 18, 940, 204), -380, -372, STEEL, 2), *[bx((940 - 10 * (k % 3), 172 - k * 13, -378.6), (86 - 20 * (k % 3), 2.2, 0.5), INK, 0) for k in range(4)], *[sl([(904 + dx, 66 + dy), (976 + dx, 66 + dy), (976 + dx, 68 + dy), (904 + dx, 68 + dy)], -379, -378.4, INK, 0) for dx, dy in ((0, 0), (0, 40))], bx((905, 87, -378.7), (2, 42, 0.5), INK, 0), bx((975, 87, -378.7), (2, 42, 0.5), INK, 0))
# ---------------------------------------------------------------- the parts cabinet
CX, CW, CH = -846, 304, 268
A('drawers', bx((CX, CH / 2 + 4, -290), (CW, CH, 150), GREY, 4), bx((CX, CH + 8, -290), (CW + 10, 8, 158), GREY, 2.5))
for r in range(4):
    for c in range(4):
        x, y, out = CX - CW / 2 + 42 + c * 73.4, 38 + r * 64, 26 if (r, c) == (1, 2) else 0; zf = -212 + out
        A('drawers', bx((x, y, zf - 4 - out / 2), (67, 57, 10 + out), ENAM, 2), sl(chamfer(44, 18, 2, x, y + 12), zf + 1, zf + 4, BRASS, 0.8, holes=[(rect(37, 11.5, x, y + 12), zf + 2.6)]), sl(rect(36, 11, x, y + 12), zf + 2, zf + 3, PAPER, 0), bx((x - 6, y + 12, zf + 3.2), (12 + (r * 5 + c * 7) % 12, 2.4, 0.4), INK, 0), tn([(0, 0), (4, 0), (4, 5), (8, 8), (8, 12), (6, 14), (0, 14)], STEEL, (x, y - 13, zf), 14))
# ---------------------------------------------------------------- the vice, about its own middle; the jaws meet at x +- 78, y 236, z 0
def prof(pts, x0, x1, m, b): return sl([(-z, y) for z, y in pts], x0, x1, m, b, at=RY(math.pi / 2), segs=3)
vm = M(T(-420, 0, 20), RY(0.5))
v = [ly([(0, 0), (112, 0), (116, 4), (116, 14), (108, 22), (84, 26), (0, 26)], VBLU, segs=34), ly([(0, 26), (70, 26), (72, 30), (68, 44), (0, 44)], STEEL, segs=30), prof([(-104, 120), (-96, 96), (-60, 82), (-52, 44), (52, 44), (58, 92), (62, 128), (62, 150), (-12, 150), (-14, 226), (-54, 226), (-62, 168), (-108, 160)], -46, 46, VBLU, 7)]
v += [prof([(-52, 176), (-2, 176), (-2, 228), (-52, 228)], -80, 80, VBLU, 6), bx((0, 210, -7), (164, 48, 14), STEEL, 2), *[bx((-72 + i * 9, 210, 0.4), (1.6, 44, 0.8), IRON, 0) for i in range(17)], *[scr((sx * 60, 210, 0), 5, IRON, sx) for sx in (-1, 1)], prof([(-112, 160), (-104, 176), (-64, 178), (-58, 160)], -34, 34, STEEL, 3)]
v += [x for a in range(4) for x in (ly([(0, 26), (9, 26), (9, 33), (0, 33)], STEEL, (math.cos(a * 1.57 + 0.6) * 96, -4, math.sin(a * 1.57 + 0.6) * 96), 6), ly([(0, 33), (5, 33), (5, 42), (0, 42)], IRON, (math.cos(a * 1.57 + 0.6) * 96, -4, math.sin(a * 1.57 + 0.6) * 96), 10))] + [rod((66, 36, 20), (118, 40, 34), 5, STEEL, 10), ly([(0, 0), (9, 2), (10, 9), (6, 15), (0, 16)], STEEL, (118, 32, 34), 14), sl(chamfer(60, 24, 4, 0, 108), 60, 63.5, BRASS, 1)]
# teeth of the pipe jaws, the hatched jaw tops, ribs down the body, the slide's rails, the scale round the turning base
v += [bx((sx * (8 + k * 9), 166 + abs(k - 2) * 2.2, -3 - (2 - abs(k - 2)) * 2.4), (4, 5, 7), STEEL, 0.8, RZ(0.3 * sx)) for sx in (-1, 1) for k in range(5)]
v += [bx((-76 + i * 8, 234.2, -7), (1.3, 0.5, 13), INK, 0, RY(a)) for i in range(20) for a in (0.6, -0.6)]
v += [prof([(-92, 124), (-60, 92), (-48, 52), (-40, 52), (-44, 104), (-70, 150), (-92, 150)], sx * 49 - 3, sx * 49 + 3, VBLU, 2) for sx in (-1, 1)]
v += [bx((sx * 34, 146, 40), (10, 9, 150), STEEL, 1.5) for sx in (-1, 1)] + [bx((math.cos(a) * 98, 23.2 - 1.2, math.sin(a) * 98), (1.4 if i % 3 else 2.2, 0.8, 9 if i % 3 else 14), WHITE, 0, RY(-a + math.pi / 2)) for i, a in enumerate(np.linspace(0, 6.283, 37)[:-1])]
v += [sl(chamfer(70, 32, 4, 0, 108), 59, 61.5, STEEL, 0.8)] + [bx((-20 + i * 6.6, 110, 64), (3.6, 9 if i % 3 else 7, 0.6), INK, 0) for i in range(7)] + [scr((sx * 25, 108, 63.4), 2.6, STEEL, sx) for sx in (-1, 1)]
A('vise', *v); G.move('vise', vm)
JA = 26; TOPH = [bx((-76 + i * 8, 234.2, 7), (1.3, 0.5, 13), INK, 0, RY(a)) for i in range(20) for a in (0.6, -0.6)] + [bx((sx * (8 + k * 9), 166 + abs(k - 2) * 2.2, 3 + (2 - abs(k - 2)) * 2.4), (4, 5, 7), STEEL, 0.8, RZ(0.3 * sx)) for sx in (-1, 1) for k in range(5)]; SCREW = [helix((0, 124, 60), 13.5, 108, 14, 2.2, STEEL, 'z')]
A('jaw', *TOPH, *SCREW, prof([(2, 176), (44, 176), (52, 190), (50, 228), (2, 228)], -80, 80, VBLU, 6), bx((0, 210, 7), (164, 48, 14), STEEL, 2), *[scr((sx * 60, 210, 14), 5, IRON, sx, RY(math.pi)) for sx in (-1, 1)], prof([(-10, 104), (150, 104), (156, 112), (156, 142), (120, 148), (54, 176), (10, 176)], -33, 33, VBLU, 6), tn([(0, 156), (30, 156), (30, 164), (24, 168), (0, 168)], STEEL, (0, 124, 0), 24), rod((0, 124, 166), (0, 124, 196), 15, STEEL, 18, b=2), tn([(0, 188), (19, 188), (21, 192), (21, 208), (17, 212), (0, 212)], STEEL, (0, 124, 0), 20)); G.move('jaw', M(vm, T(0, 0, JA)))
A('bar', rod((-112, 0, 0), (112, 0, 0), 6.4, STEEL, 12), *[ly([(0, -12), (9, -11), (12, -4), (12, 4), (9, 11), (0, 12)], STEEL, (sx * 118, 0, 0), 16, RZ(math.pi / 2)) for sx in (-1, 1)]); G.move('bar', M(vm, T(0, 124, 200 + JA), RZ(0.7)))
# ---------------------------------------------------------------- the lamp: clamped at the right, its shade over the rack's end
b0, el, hd = np.array((900.0, 34, -190)), np.array((985.0, 372, -210)), np.array((800.0, 560, -120))
lp = [ly([(0, 0), (76, 0), (80, 5), (78, 14), (60, 24), (24, 30), (0, 30)], ENAM, (900, 0, -190), 34), ly([(0, 28), (15, 28), (15, 44), (10, 50), (0, 50)], STEEL, (900, 0, -190), 18)]
for a, b, o_ in ((b0, el, 11), (el, hd, 11)):
    d = (b - a) / np.linalg.norm(b - a); sd = np.cross(d, (0, 0, 1.0)); lp += [rod(a + sd * s * o_, b + sd * s * o_, 5.2, GREY, 12) for s in (-1, 1)]
    q0, q1 = a + d * 40, a + d * 170; n = 15; lp.append(tb([tuple(q0 + (q1 - q0) * k / (n * 8) + sd * math.cos(k / 8 * 6.283) * 8 + np.array((0, 0, 1.0)) * (math.sin(k / 8 * 6.283) * 8 + 18)) for k in range(n * 8 + 1)], 1.6, STEEL, 240, 6)); lp += [rod(q0 - d * 14 + np.array((0, 0, 18.0)), q0 + np.array((0, 0, 18.0)), 2, STEEL, 8), rod(q1 + np.array((0, 0, 18.0)), q1 + d * 26 + np.array((0, 0, 18.0)), 2, STEEL, 8)]
for p in (el, hd): lp += [tn([(0, -16), (20, -16), (22, -12), (22, 12), (20, 16), (0, 16)], ENAM, tuple(p), 22), tn([(0, 16), (10, 16), (12, 20), (12, 27), (9, 30), (0, 30)], BRASS, tuple(p), 12)]
SH = M(T(*hd), RZ(-0.5), RX(-0.25)); sh = [ly([(118, -128), (121, -127), (120, -120), (108, -84), (84, -48), (52, -24), (30, -16), (26, 8), (18, 16), (0, 18)], ENAM, segs=40), ly([(117, -127), (104, -84), (80, -50), (48, -28), (0, -26)], WHITE, segs=40), ly([(119, -130), (122.5, -128), (122.5, -123), (119, -121)], STEEL, segs=40), *[ly([(0, 0), (3, 0), (3, 2), (0, 2)], IRON, (math.cos(a) * 21, 2, math.sin(a) * 21), 8) for a in np.linspace(0, 6.28, 9)[:-1]]]
for o in sh: xform(o, SH)
A('lamp', *lp, *sh)
g = [ly([(0, -112), (18, -108), (30, -92), (31, -76), (20, -54), (13, -40), (13, -26), (0, -26)], km('bulb', 0xfff6df, None, blotch=0, scratch=0, grain=0, grime=0, light=0, surf='matte'), segs=22)]
for o in g: xform(o, SH)
A('glow', *g)
# ---------------------------------------------------------------- odds on the boards: shavings, a pencil, a tin of nails, an oil can, a rag's worth of dust
rng = np.random.RandomState(4); SHV = woody('shv', 0xdcb478, 0xa8743c, per=6, chips=0, grime=0.2, blotch=0.1)
for i in range(16):
    r, w, tr = 7 + rng.rand() * 8, 9 + rng.rand() * 10, 1.2 + rng.rand() * 1.1; path = [(math.cos(t) * r * (1 + t * 0.07), math.sin(t) * r * (1 + t * 0.07), t * 2.2) for t in np.linspace(0, tr * 6.283, 26)]
    s = sweep(uid('sv'), None, lambda t: [(-w / 2, -0.35), (w / 2, -0.35), (w / 2, 0.35), (-w / 2, 0.35)], path=[np.asarray(p, float) for p in path], up=(0, 0, 1), caps=True); a = rng.rand() * 6.28; xform(s, M(T(-330 + rng.randn() * 210, r + 1, 175 + rng.randn() * 95), RY(a), RX(rng.rand() * 0.6))); shade(s, 0.8); give(s, SHV); A('dust', s)
A('odds', ly([(0, 0), (46, 0), (48, 3), (47, 8), (47, 60), (49.5, 63), (47.5, 66), (45, 64), (45, 40), (0, 40)], STEEL, (356, 0, -262), 28), ly([(48, 14), (48, 46)], PAPER, (356, 0, -262), 28), *[rod((356 + math.cos(i * 2.4) * 26, 30, -262 + math.sin(i * 2.4) * 26), (356 + math.cos(i * 2.4) * 34, 84 + (i % 4) * 7, -262 + math.sin(i * 2.4) * 34), 1.8, STEEL, 6) for i in range(15)], *[ly([(0, 0), (5, 0), (5, 2), (0, 2)], STEEL, (356 + math.cos(i * 2.4) * 34, 83 + (i % 4) * 7, -262 + math.sin(i * 2.4) * 34), 8) for i in range(15)])
A('odds', ly([(0, 0), (44, 0), (47, 4), (47, 38), (42, 48), (16, 60), (13, 66), (13, 74), (0, 74)], ENAM, (520, 0, -276), 28), tb([(520, 70, -276), (506, 104, -262), (470, 138, -226), (446, 146, -204)], 4, BRASS, 30, 10), ly([(13, 72), (17, 73), (17, 82), (13, 84), (0, 84)], BRASS, (520, 0, -276), 20), tb([(556, 14, -276), (590, 26, -276), (590, 50, -276), (558, 44, -276)], 4, ENAM, 26, 8))
A('odds', rod((250, 5, 300), (418, 5, 262), 4.6, RED, 6), rod((418, 5, 262), (434, 5, 258.4), 4.6, SHV, 6, 1.4), rod((434, 5, 258.4), (438, 5, 257.6), 1.4, INK, 6, 0.4), bx((680, 3, 300), (210, 2.4, 32), STEEL, 0.5, RY(-0.14)))
G.done('cr_wood', 2048, density={'wall': 0.9, 'back': 0.3, 'shelf': 0.7, 'jars': 0.85, 'tools': 0.95, 'drawers': 0.85, 'vise': 1.15, 'jaw': 1.15, 'bar': 1.1, 'lamp': 0.9, 'glow': 0.6, 'dust': 0.8, 'odds': 1.1})
