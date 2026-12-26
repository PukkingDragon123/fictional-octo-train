"""
THE COLD DRAWER (round 44, src/ui/death): what the Institute shows the next unit of the last one. A bank of steel mortuary
drawers in cream enamel; one runs out on its rails with the bag on it. On its front a brass frame, a lever latch and a
counter with four number drums (their figures are painted in the game). Front view in mm: the drawer front is 460 x 250.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(20)
objs = []
def P(o): objs.append(o); return o
k = dict(ao=9, grain=0.03)
CREAM = mat('cream', 0xe2d8b4, 0x8a8468, chips=0.6, chip_w=1.8, blotch=0.16, scratch=0.3, grime=0.6, rust=0.35, streak=0.5, surf='paint', **k)
GREEN = mat('green', 0x5c7a4a, 0xb8c49a, chips=0.55, chip_w=1.6, blotch=0.18, scratch=0.3, grime=0.6, rust=0.2, streak=0.3, surf='paint', **k)
STEEL = mat('steel', 0x98a4a6, 0xf0f8fa, chips=0.5, chip_w=1.4, blotch=0.18, scratch=0.6, grime=0.5, rust=0.12, surf='steel', **k)
BRASS = mat('brass', 0xc88a2c, 0xffe08a, chips=0.5, chip_w=1.2, blotch=0.22, scratch=0.4, grime=0.55, surf='steel', **k)
DARK = mat('dark', 0x24261f, 0x5a5c50, chips=0.4, blotch=0.2, grime=0.4, surf='paint', **k)
BAG = mat('bag', 0x2f3a34, 0x7a8a7c, chips=0.2, chip_w=1.4, blotch=0.3, scratch=0.25, grime=0.5, surf='rubber', **k)
YEL = mat('yel', 0xe8b020, 0xfff0a8, chips=0.5, chip_w=1.2, blotch=0.14, scratch=0.3, grime=0.5, surf='paint', **k)
RUB = mat('rub', 0x1c1c1a, 0x4a4a44, chips=0.2, blotch=0.15, grime=0.3, surf='rubber', **k)
PAPER = mat('paper', 0xd9b878, 0xf4dca8, chips=0.0, blotch=0.2, scratch=0.1, grime=0.4, surf='paper', **k)
STR = mat('string', 0xe8e0c8, None, chips=0, blotch=0.1, grime=0.3, surf='cloth', **k)
def door(n, x, y, w=460, h=250):
    o = [slab('d1', chamfer(w, h, 10, x, y), -26, 0, CREAM, 5, segs=3), slab('d2', chamfer(w - 34, h - 34, 8, x, y), -2, 5, CREAM, 3, segs=3)]
    for sx in (-1, 1):
        for sy in (-1, 1): o.append(screw('ds', x + sx * (w / 2 - 11), y + sy * (h / 2 - 11), -0.4, 5.0, STEEL, sx + sy))
    return o
def latch(x, y): return [slab('la', chamfer(74, 34, 6, x, y), 4, 10, STEEL, 2.4), tube('lh', [(x - 22, y, 10), (x - 20, y, 26), (x, y - 2, 31), (x + 34, y - 6, 30), (x + 60, y - 10, 28)], 5.6, STEEL, 40, 12), turn('lk', [(0, 0), (10, 0), (10, 6), (7, 9), (0, 10)], BRASS, 28, T(x - 22, y, 9)), screw('ls', x + 28, y + 10, 9.6, 3.4, BRASS, 0.8)]
# the wall of drawers round the open one
w = [slab('fr', rect(1560, 900), -40, -14, GREEN, 0, holes=[(rect(486, 276), None)])]
for i, x in enumerate((-520, 0, 520)):
    for j, y in enumerate((-300, 0, 300)):
        if i == 1 and j == 1: continue
        w += door('dd', x, y) + latch(x + 92, y - 40) + [slab('nf', chamfer(110, 46, 6, x - 120, y + 50), 4, 9, BRASS, 2, holes=[(rect(94, 31, x - 120, y + 50), None)]), slab('nb', rect(98, 35, x - 120, y + 50), 3, 5.4, PAPER, 0)]
for x in (-260, 260): w.append(slab('st', rect(18, 900, x, 0), -16, -6, STEEL, 2)); [w.append(screw('wb', x, y, -6.6, 5.6, BRASS, y)) for y in range(-400, 401, 100)]
for y in (-150, 150): w.append(slab('sh', rect(1560, 16, 0, y), -15, -4, STEEL, 2))
w += [slab('ib', rect(486, 276), -760, -752, DARK, 0), slab('il', rect(4, 276, -245, 0), -760, -14, DARK, 0), slab('ir', rect(4, 276, 245, 0), -760, -14, DARK, 0), slab('it', rect(486, 4, 0, 140), -760, -14, DARK, 0), slab('iu', rect(486, 4, 0, -140), -760, -14, DARK, 0)]
P(weld(w, 'wall'))
# the drawer that comes out: its front, the tray on roller rails (it runs back along -z)
d = door('df', 0, -58, 460, 134) + latch(152, -58)
d += [slab('nf', chamfer(150, 62, 7, -118, -58), 4, 10, BRASS, 2.4, holes=[(rect(130, 44, -118, -58), None)]), slab('cn', chamfer(112, 50, 6, 24, -58), 4, 13, DARK, 2.6, holes=[(rect(92, 30, 24, -58), None)]), slab('cr', chamfer(100, 38, 4, 24, -58), 10, 15, BRASS, 1.6, holes=[(rect(90, 28, 24, -58), None)]), slab('cb', rect(94, 32, 24, -58), 2, 4.6, RUB, 0)]
d += [slab('tb', rect(430, 640), 0, 6, STEEL, 2, at=M(T(0, -112, -346), RX(-math.pi / 2)))]
for s in (-1, 1): d += [slab('ts', rect(640, 44), -3, 3, STEEL, 1.6, at=M(T(s * 214, -92, -346), RY(math.pi / 2))), tube('tr', [(s * 214, -68, -30), (s * 214, -68, -660)], 5, STEEL, 6, 12), slab('rl', rect(640, 14), -4, 4, BRASS, 1, at=M(T(s * 226, -104, -346), RY(math.pi / 2)))]
for z in range(-60, -640, -80): d.append(turn('ro', [(0, 0), (7, 0), (7, 8), (0, 8)], RUB, 16, M(T(218, -104, z), RY(math.pi / 2)))); d.append(turn('ro2', [(0, 0), (7, 0), (7, 8), (0, 8)], RUB, 16, M(T(-226, -104, z), RY(math.pi / 2))))
P(weld(d, 'drawer'))
# the bag: a long low heap under rubberised cloth, a zip and two straps, carried on the tray (local: along -z from 0)
def bag():
    n, m = 64, 26; vs = []; fs = []; rng = np.random.RandomState(5)
    for i in range(n + 1):
        t = i / n; z = -40 - t * 560; hh = 30 + 34 * math.exp(-((t - 0.13) / 0.075) ** 2) + 40 * math.exp(-((t - 0.38) / 0.17) ** 2) + 20 * math.exp(-((t - 0.62) / 0.16) ** 2) + 30 * math.exp(-((t - 0.93) / 0.05) ** 2); ww = 96 + 60 * math.exp(-((t - 0.32) / 0.16) ** 2) - 20 * t; e = min(1, t / 0.05, (1 - t) / 0.04) ** 0.5 if 0 < t < 1 else 0.02
        for j in range(m + 1): a = j / m * math.pi; r = 1 + 0.035 * math.sin(i * 0.9 + j * 1.7) + 0.05 * math.sin(i * 0.35 - j * 0.9) + rng.uniform(-0.012, 0.012); vs.append((math.cos(a) * ww * r * max(0.15, e), max(0, math.sin(a)) ** 0.8 * hh * r * e, z))
    for i in range(n):
        for j in range(m): a = i * (m + 1) + j; fs.append((a, a + 1, a + m + 2, a + m + 1))
    me = bpy.data.meshes.new('bag'); me.from_pydata([V(*v) for v in vs], [], fs); me.update(); o = link(bpy.data.objects.new('bag', me)); shade(o, 1.2); give(o, BAG); return o, vs, m
o, vs, m = bag(); mid = [vs[i * (m + 1) + m // 2] for i in range(3, 62)]; b = [o, tube('zp', [(x, y + 1.6, z) for x, y, z in mid], 2.0, BRASS, 120, 8)]
for i in range(4, 60, 1): x, y, z = vs[i * (m + 1) + m // 2]; b.append(slab('zt', rect(9, 2.6), 0, 1.8, STEEL, 0, at=M(T(x, y + 1.5, z), RX(-math.pi / 2))))
for q in (17, 40): st = [vs[q * (m + 1) + j] for j in range(m + 1)]; [b.append(tube('sp', [(x * 1.02, y * 1.02 + 1.4, z + dz) for x, y, z in st], 2.2, YEL, 60, 6)) for dz in (-6, -3, 0, 3, 6)]; b.append(slab('bk', chamfer(34, 30, 4), 0, 5, STEEL, 1.2, holes=[(rect(20, 14), None)], at=M(T(0, st[m // 2][1] * 1.02 + 2.6, st[0][2]), RX(-math.pi / 2))))
P(weld(b, 'bag'))
# the tag on its string (its writing is painted in the game: the face is 118 x 66)
t = [slab('tg', [(-66, -36), (52, -36), (68, -20), (68, 20), (52, 36), (-66, 36)], -1.2, 1.2, PAPER, 0.6, holes=[(circ(4.4, 18, 58, 0), None)]), turn('ty', [(4.2, 1.0), (8.2, 1.0), (8.2, 2.4), (4.4, 2.4), (4.2, 1.0)], BRASS, 28, T(58, 0, 0)), tube('ts', [(58, 0, 3), (66, 8, 8), (78, 26, 6), (92, 40, 2), (104, 60, -6)], 1.3, STR, 60, 8), tube('ts2', [(58, 0, -3), (68, 4, 5), (82, 20, 10), (94, 42, 4), (104, 60, -6)], 1.3, STR, 60, 8)]
P(weld(t, 'tag'))
# a drum of the counter, ten faces round (the figures are painted in the game), and a tray for what was on it
R = 15.5; P(weld([turn('dm', [(0, 0), (R, 0), (R, 1.2), (R - 1.4, 1.2), (R - 1.4, 20.8), (R, 20.8), (R, 22), (0, 22)], DARK, 30, M(T(-11, 0, 0), RY(math.pi / 2)))], 'drum'))
P(weld([slab('ty1', chamfer(170, 120, 10), 0, 3, STEEL, 1.4, at=RX(-math.pi / 2)), slab('ty2', chamfer(170, 120, 10), 2, 14, STEEL, 1.4, holes=[(chamfer(162, 112, 8), None)], at=RX(-math.pi / 2)), tube('ty3', [(-85, 14, 0), (-94, 24, -14), (-94, 24, 14), (-85, 14, 0)], 1.8, BRASS, 30, 8), tube('ty4', [(85, 14, 0), (94, 24, -14), (94, 24, 14), (85, 14, 0)], 1.8, BRASS, 30, 8)], 'tray'))
finish_ui(objs, 'drawer', 1024, fam=16, levels=7, density={'wall': 0.32, 'drawer': 0.6, 'bag': 0.55, 'tag': 1.6, 'drum': 1.0, 'tray': 0.8})
