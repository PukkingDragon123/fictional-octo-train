"""
THE FIELD EXCHANGE (round 44, src/ui/menus/exchange): co-op as a portable switchboard on the bench. An olive steel case with
a field of ten jacks under their lamps, five letter wheels behind a brass window for a line's code, label holders for the
room's name and its password, a service hatch over the relay's address, a magneto crank on its side, a telephone on its
hook and a patch cord with a brass plug. Front view in mm, the plate at z = 0; the moving parts round their own pivots.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(12)
objs = []
def P(o): objs.append(o); return o
k = dict(ao=6, grain=0.03)
OLIVE = mat('olive', 0x6b7a38, 0xb8b488, chips=0.5, chip_w=1.3, blotch=0.18, scratch=0.3, grime=0.55, rust=0.12, streak=0.25, two=0x5c6c32, surf='paint', **k)
PLATE = mat('plate', 0x8a9650, 0xd0cc9c, chips=0.4, chip_w=1.2, blotch=0.14, scratch=0.35, grime=0.5, streak=0.15, surf='paint', **k)
YELLOW = mat('yellow', 0xe0a818, 0xfff0a8, chips=0.55, blotch=0.14, scratch=0.3, grime=0.5, surf='paint', **k)
BRASS = mat('brass', 0xc88a2c, 0xffe08a, chips=0.5, blotch=0.22, scratch=0.4, grime=0.55, surf='steel', **k)
STEEL = mat('steel', 0x9aa6aa, 0xf4fbff, chips=0.6, blotch=0.16, scratch=0.5, grime=0.5, rust=0.08, surf='steel', **k)
DARK = mat('dark', 0x33372b, 0x84887a, chips=0.5, blotch=0.15, grime=0.4, surf='paint', **k)
BLACK = mat('black', 0x1b1c18, 0x66685c, chips=0.35, blotch=0.15, grime=0.3, surf='plastic', **k)
RED = mat('red', 0xc03a22, 0xff9a80, chips=0.4, blotch=0.12, grime=0.4, surf='plastic', **k)
WOOD = mat('wood', 0x8a5a2c, 0xd8a868, chips=0.4, blotch=0.2, grime=0.5, rib=('y', 4.5, 0.2), surf='wood', **k)
LEATH = mat('leath', 0x6e4424, 0xb07c48, chips=0.5, blotch=0.25, grime=0.6, surf='leather', **k)
W, H = 420, 244
JX = [6 + i * 40 for i in range(5)]; JY = [62, 8]; WX = [-176 + i * 27 for i in range(5)]
wells = [(rect(140, 42, -122, 62), None)] + [(circ(8.4, 24, x, y), -9) for x in JX for y in JY] + [(chamfer(186, 34, 3, 86, -74), -14)]
b = [slab('ca', chamfer(W, H, 18), -84, 0, OLIVE, 4, segs=3, holes=wells)]
# the letter wheels' brass window with its pointers, a dark box behind
b += [slab('wf', chamfer(158, 60, 7, -122, 62), -2, 6, BRASS, 1.8, segs=3, holes=[(rect(138, 40, -122, 62), None)]), slab('wb', rect(146, 50, -122, 62), -60, -56, BLACK, 0)]
for sx in (-1, 1): b.append(slab('wp', [(-122 + sx * 72, 62 + 5 * sx), (-122 + sx * 72, 62 - 5 * sx), (-122 + sx * 63, 62)], 5, 8, RED, 0.6)); b += [screw('ws', -122 + sx * 73, 62 + sy * 24, 5.0, 2.4, STEEL, sx + sy) for sy in (-1, 1)]
# the jack field: its plate, a brass sleeve and a lamp's bezel a line, a rail for each paper strip
b += [slab('jp', chamfer(206, 118, 8, 86, 32), -1, 2.2, PLATE, 1.0, holes=[(circ(8.4, 24, x, y), None) for x in JX for y in JY])]
for x in JX:
    for y in JY:
        b += [turn('jk', [(4.4, -6), (4.4, 3.6), (5.4, 4.6), (7.6, 4.6), (9.4, 2.2), (9.4, 1)], BRASS, 24, T(x, y, 0)), turn('jb', [(0, -8.6), (5, -8.6), (5, -5)], BLACK, 20, T(x, y, 0)), turn('jl', [(3.4, 2), (6.0, 2), (6.0, 3.6), (4.8, 4.8), (3.6, 4.4)], STEEL, 20, T(x, y + 19, 0)), slab('jr', rect(33, 2, x, y - 23.6), 2, 4.6, BRASS, 0.5), slab('jr2', rect(33, 1.6, x, y - 12.0), 2, 4.0, BRASS, 0.4)]
b += [screw('js', 86 + sx * 97, 32 + sy * 53, 2.0, 2.8, STEEL, sx * 2 + sy) for sx in (-1, 1) for sy in (-1, 1)]
# two label holders: a frame open at the top, screwed on
for y in (4, -34): b += [slab('lh', chamfer(158, 27, 4, -122, y), -1, 4.4, STEEL, 1.0, holes=[(rect(146, 19, -122, y), None)]), slab('lb', rect(150, 22, -122, y), -2, 0.6, DARK, 0)] + [screw('ls', -122 + sx * 76, y, 4.0, 2.0, BRASS, sx + y) for sx in (-1, 1)]
# the speaker's grille, the big line lamp's socket, the plug's rest
b += [slab('gr', chamfer(74, 40, 5, -162, -86), -1, 2.4, DARK, 0.9, holes=[(rect(60, 2.6, -162, -72.5 - i * 5.4), None) for i in range(6)]), slab('gb', rect(68, 34, -162, -86), -2, -0.4, BLACK, 0), turn('lj', [(8.4, -1), (13.5, -1), (13.5, 2.4), (11.6, 4.6), (8.8, 3.8)], BRASS, 28, T(-96, -80, 0)), turn('lk', [(0, -0.6), (8.6, -0.6)], BLACK, 24, T(-96, -80, 0)), turn('pr', [(5.4, -1), (10, -1), (10, 2.6), (8.4, 4.4), (6, 3.6)], STEEL, 24, T(-52, -80, 0)), turn('ph', [(0, 0.4), (5.6, 0.4)], BLACK, 20, T(-52, -80, 0))]
for i in range(3): a = i * 2.094 + 0.5; b.append(tube('lc', [(-96 + math.cos(a) * 11, -80 + math.sin(a) * 11, 2), (-96 + math.cos(a) * 9, -80 + math.sin(a) * 9, 9), (-96, -80, 14)], 0.8, STEEL, 16, 6))
# the hatch's frame and its paper strip's bed
b += [slab('hf', chamfer(200, 46, 6, 86, -74), -1, 2.6, DARK, 1.0, holes=[(chamfer(184, 32, 3, 86, -74), None)]), slab('hb', rect(186, 34, 86, -74), -15, -12.6, BLACK, 0), slab('hs', rect(168, 22, 86, -74), -13, -11.6, STEEL, 0.4)]
# corners, the hazard strip along the foot, feet, the strap over the top
for sx in (-1, 1):
    for sy in (-1, 1):
        o = [(W / 2 + 1, H / 2 - 32), (W / 2 + 1, H / 2 - 18), (W / 2 - 18, H / 2 + 1), (W / 2 - 34, H / 2 + 1), (W / 2 - 30, H / 2 - 5), (W / 2 - 20, H / 2 - 5), (W / 2 - 5, H / 2 - 20), (W / 2 - 5, H / 2 - 30)]; pts = [(sx * p, sy * q) for p, q in o]
        if sx * sy < 0: pts = pts[::-1]
        b += [slab('cr', pts, -3, 3, YELLOW, 1.0), screw('cs', sx * (W / 2 - 15), sy * (H / 2 - 13), -0.4, 3.6, STEEL, sx + sy)]
    f = box('ft', (sx * 150, -H / 2 - 5, -42), (52, 12, 60), None, 2.0); shade(f, 0.6); give(f, BLACK); b.append(f)
    b.append(slab('sl', chamfer(16, 14, 3, sx * 96, H / 2 + 4), -50, -34, STEEL, 1.0))
b.append(slab('hz', rect(300, 6, 0, -115), -1, 1.4, YELLOW, 0.5)); b += [slab('hz2', [(x, -118), (x + 6, -118), (x + 12, -112), (x + 6, -112)], 1.0, 2.0, BLACK, 0) for x in range(-148, 138, 12)]
st = [(-96, 128, -42), (-80, 146, -42), (-40, 156, -42), (0, 158, -42), (40, 156, -42), (80, 146, -42), (96, 128, -42)]
b.append(sweep('st', None, lambda t: [(-9, -1.8), (9, -1.8), (9, 1.8), (-9, 1.8)], path=[np.asarray(p, float) for p in catmull(st, 40)[0]], up=(0, 0, 1), caps=True)); shade(b[-1], 0.6); give(b[-1], LEATH)
# the crank's boss on the right side, the telephone's hook on the left
b += [cyl('kb', (W / 2 + 5, -20, -42), 19, 10, 28, bevel=1.4, axis='x'), cyl('kb2', (W / 2 + 12, -20, -42), 10, 8, 20, bevel=1.0, axis='x')]; [(give(q, m), shade(q, 0.6)) for q, m in zip(b[-2:], (DARK, BRASS))]
b += [slab('hk', chamfer(12, 46, 2, -W / 2 - 5, 44), -52, -44, STEEL, 1.0)] + [tube('hk2', [(-W / 2 - 4, y, -46), (-W / 2 - 20, y, -44), (-W / 2 - 26, y - 1, -34), (-W / 2 - 27, y + 6, -26)], 2.6, BRASS, 30, 10) for y in (58, 32)]
P(weld([q for q in b if q is not None], 'case'))
# ---- the parts that move
# a wheel's knurled rim (round the x axis; its lettered band is painted in the game)
def rim(n):
    o = lathe(n, [(14, -1.7), (24.6, -1.7), (26, -0.8), (26, 0.8), (24.6, 1.7), (14, 1.7)], 48); xform(o, RZ(-math.pi / 2)); g = get_co(o); a = np.round(np.arctan2(g[:, 2], g[:, 1]) / (2 * math.pi) * 48).astype(int); r = np.hypot(g[:, 1], g[:, 2]); m_ = (r > 25) & (a % 2 == 0); g[m_, 1:] *= 0.955; set_co(o, g); shade(o, 0.4); give(o, BRASS); return o
P(rim('rim'))
# the hatch: a steel plate on a hinge along its foot, a brass thumbscrew
h = [slab('h1', chamfer(182, 30, 3, 0, 15), -1.4, 1.4, OLIVE, 0.8), slab('h2', chamfer(168, 18, 2, 0, 15), 1.2, 2.2, PLATE, 0.5), turn('h3', [(0, 2), (7, 2), (7.6, 3), (7.6, 7), (6.4, 8.4), (0, 8.4)], BRASS, 20, T(78, 15, 0)), slab('h4', rect(1.8, 11, 78, 15), 7.6, 9.6, BLACK, 0.2)] + [slab('h5', rect(5, 14, x, 15), 2, 3, YELLOW if i % 2 else BLACK, 0.2) for i, x in enumerate(range(-76, -40, 6))]
h.append(cyl('h6', (0, 0, 0), 2.6, 170, 14, bevel=0.4, axis='x')); shade(h[-1], 0.6); give(h[-1], STEEL); P(weld(h, 'hatch'))
# the crank: an arm and a turned wooden grip
c = [slab('c1', [(-7, -6), (7, -6), (5, 58), (-5, 58)], -3, 3, STEEL, 1.2), turn('c2', [(0, -5), (9, -5), (9, 5), (6, 7), (0, 7)], BRASS, 24), turn('c3', [(0, 2), (3, 2), (3, 8), (6.6, 9), (8.4, 20), (7.6, 34), (5, 38), (0, 38.6)], WOOD, 24, T(0, 52, 0)), turn('c4', [(0, 38), (3, 38), (2.6, 40.6), (0, 41)], BRASS, 14, T(0, 52, 0))]; P(weld(c, 'crank'))
# the telephone, hung by its middle: an earpiece, a mouthpiece, a ribbed grip
t = [tube('t1', [(0, 56, 0), (8, 40, 4), (11, 0, 6), (8, -40, 4), (0, -56, 0)], 8.4, BLACK, 50, 14), turn('t2', [(0, -10), (12, -10), (19, -4), (20, 6), (17, 9), (0, 9)], BLACK, 28, M(T(-4, 62, 0), RY(-math.pi / 2))), turn('t3', [(0, -10), (12, -10), (20, -4), (21, 8), (18, 11), (0, 11)], BLACK, 28, M(T(-4, -62, 0), RY(-math.pi / 2))), turn('t4', [(18.4, 2), (21.6, 2), (21.6, 5), (18.4, 5)], BRASS, 28, M(T(-4, 62, 0), RY(-math.pi / 2))), turn('t5', [(19.4, 3), (22.6, 3), (22.6, 6), (19.4, 6)], BRASS, 28, M(T(-4, -62, 0), RY(-math.pi / 2)))] + [tube('t6', [(10.6 - abs(y) * 0.07, y, -3), (19.4 - abs(y) * 0.07, y, 5), (10.6 - abs(y) * 0.07, y, 14)], 0.8, BRASS, 12, 6) for y in (-22, 22)]; P(weld(t, 'phone'))
# the plug: a tip, a collar, a red sleeve and its boot, pointing into the board (-z)
P(weld([turn('p1', [(0, -15), (2.0, -14), (3.2, -11.6), (2.2, -9.6), (3.4, -8), (3.4, 2), (0, 2)], BRASS, 18), turn('p2', [(0, 0), (6.8, 0), (7.4, 2), (7.4, 22), (5.4, 27), (3.4, 38), (0, 38)], RED, 20), turn('p3', [(7.2, 4), (8.4, 4.6), (8.4, 7.4), (7.2, 8)], BRASS, 20), turn('p4', [(7.2, 11), (8.0, 11.6), (8.0, 12.6), (7.2, 13.2)], BLACK, 20), turn('p5', [(7.2, 16), (8.0, 16.6), (8.0, 17.6), (7.2, 18.2)], BLACK, 20)], 'plug'))
finish_ui(objs, 'exchange', 1024, fam=18, levels=7, density={'case': 0.6, 'rim': 1.0, 'hatch': 0.8, 'crank': 0.9, 'phone': 0.8, 'plug': 1.2})
