"""
THE ROLL (round 44, src/ui/menus/roll): the credits as a paper roll in a hand reader on the bench. A steel case with a
tall window, a brass roller at its top and foot, a lamp's hood over the paper and a crank on its side. The paper itself is
drawn in the game. Front view in mm, the case's plate at z = 0; the roller and the crank round their own pivots.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(14)
objs = []
def P(o): objs.append(o); return o
k = dict(ao=6, grain=0.03)
OLIVE = mat('olive', 0x6b7a38, 0xb8b488, chips=0.5, chip_w=1.3, blotch=0.18, scratch=0.3, grime=0.55, rust=0.12, streak=0.25, two=0x5c6c32, surf='paint', **k)
YELLOW = mat('yellow', 0xe0a818, 0xfff0a8, chips=0.55, blotch=0.14, scratch=0.3, grime=0.5, surf='paint', **k)
BRASS = mat('brass', 0xc88a2c, 0xffe08a, chips=0.5, blotch=0.22, scratch=0.4, grime=0.55, surf='steel', **k)
STEEL = mat('steel', 0x9aa6aa, 0xf4fbff, chips=0.6, blotch=0.16, scratch=0.5, grime=0.5, rust=0.08, surf='steel', **k)
DARK = mat('dark', 0x33372b, 0x84887a, chips=0.5, blotch=0.15, grime=0.4, surf='paint', **k)
BLACK = mat('black', 0x1b1c18, 0x66685c, chips=0.35, blotch=0.15, grime=0.3, surf='plastic', **k)
WOOD = mat('wood', 0x8a5a2c, 0xd8a868, chips=0.4, blotch=0.2, grime=0.5, rib=('y', 4.5, 0.2), surf='wood', **k)
W, H, WX, WY = 304, 262, 236, 206
b = [slab('ca', chamfer(W, H, 20), -72, 0, OLIVE, 4, segs=3, holes=[(chamfer(WX, WY, 6, 0, 0), None)]), slab('wf', chamfer(WX + 18, WY + 18, 12), -2, 6, YELLOW, 2.0, segs=3, holes=[(chamfer(WX - 2, WY - 2, 6), None)]), slab('wb', rect(WX + 8, WY + 8), -66, -62, BLACK, 0)]
b += [screw('ws', sx * (WX / 2 + 4.4), sy * (WY / 2 + 4.4), 5.0, 2.8, STEEL, sx * 2 + sy) for sx in (-1, 1) for sy in (-1, 1)]
# the bearings either side of each roller, seen through the window
for sx in (-1, 1):
    for sy in (-1, 1): q = cyl('br', (sx * (WX / 2 - 3), sy * 84, -34), 19, 8, 28, bevel=1.4, axis='x'); give(q, STEEL); shade(q, 0.6); b.append(q)
    b.append(slab('rl', rect(7, WY - 4, sx * (WX / 2 - 6), 0), -20, -14, STEEL, 0.8))
for sx in (-1, 1):
    for sy in (-1, 1):
        o = [(W / 2 + 1, H / 2 - 34), (W / 2 + 1, H / 2 - 19), (W / 2 - 19, H / 2 + 1), (W / 2 - 36, H / 2 + 1), (W / 2 - 32, H / 2 - 5), (W / 2 - 21, H / 2 - 5), (W / 2 - 5, H / 2 - 21), (W / 2 - 5, H / 2 - 32)]; pts = [(sx * p, sy * q) for p, q in o]
        if sx * sy < 0: pts = pts[::-1]
        b += [slab('cr', pts, -3, 3, BRASS, 1.0), screw('cs', sx * (W / 2 - 16), sy * (H / 2 - 14), -0.4, 3.6, STEEL, sx + sy)]
    f = box('ft', (sx * 104, -H / 2 - 5, -36), (46, 12, 54), None, 2.0); shade(f, 0.6); give(f, BLACK); b.append(f)
    b += [tube('hd', [(sx * (W / 2 - 1), 40, -36), (sx * (W / 2 + 15), 36, -34), (sx * (W / 2 + 17), 0, -34), (sx * (W / 2 + 15), -36, -34), (sx * (W / 2 - 1), -40, -36)], 4, STEEL, 50, 12)] if sx < 0 else []
# the lamp's hood over the window, two stays and its reflector
hd = [(-104, 0), (104, 0), (92, 20), (-92, 20)]; b.append(slab('hd1', [(x, y + 124) for x, y in hd], 4, 40, OLIVE, 3, segs=3)); b.append(slab('hd2', rect(180, 5, 0, 122.4), 9, 35, STEEL, 0.6)); b.append(slab('hd3', rect(168, 3, 0, 119.6), 14, 30, YELLOW, 0.4))
b += [cyl('kb', (W / 2 + 5, 0, -34), 19, 10, 28, bevel=1.4, axis='x'), cyl('kb2', (W / 2 + 12, 0, -34), 10, 8, 20, bevel=1.0, axis='x')]; [(give(q, m), shade(q, 0.6)) for q, m in zip(b[-2:], (DARK, BRASS))]
P(weld(b, 'case'))
# a roller round the x axis: a wooden core, brass ends with a knurled lip
r = [cyl('r1', (0, 0, 0), 14, 214, 28, bevel=0.6, axis='x')]; give(r[0], WOOD); shade(r[0], 0.6)
for sx in (-1, 1):
    q = lathe('r2', [(0, -3), (17, -3), (19, -1.6), (19, 1.6), (17, 3), (0, 3)], 40); xform(q, RZ(-math.pi / 2)); g = get_co(q); a = np.round(np.arctan2(g[:, 2], g[:, 1]) / (2 * math.pi) * 40).astype(int); m_ = (np.hypot(g[:, 1], g[:, 2]) > 18) & (a % 2 == 0); g[m_, 1:] *= 0.94; g[:, 0] += sx * 107; set_co(q, g); shade(q, 0.4); give(q, BRASS); r.append(q)
P(weld(r, 'roller'))
c = [slab('c1', [(-7, -6), (7, -6), (5, 58), (-5, 58)], -3, 3, STEEL, 1.2), turn('c2', [(0, -5), (9, -5), (9, 5), (6, 7), (0, 7)], BRASS, 24), turn('c3', [(0, 2), (3, 2), (3, 8), (6.6, 9), (8.4, 20), (7.6, 34), (5, 38), (0, 38.6)], WOOD, 24, T(0, 52, 0)), turn('c4', [(0, 38), (3, 38), (2.6, 40.6), (0, 41)], BRASS, 14, T(0, 52, 0))]; P(weld(c, 'crank'))
finish_ui(objs, 'roll', 1024, fam=18, levels=7, density={'case': 0.72, 'roller': 0.9, 'crank': 0.9})
