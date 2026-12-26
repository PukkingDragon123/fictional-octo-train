"""
THE TAPE DECK AND ITS TAPES (round 44, src/ui/menus/saves): every unit is kept on a cassette the size of a hand: a window with
two hubs, a label for its face, its day and its place (painted in the game). The deck on the shelf below takes one: a mouth
with a sprung door, two meters, a row of piano keys. Front view in mm; a tape is 148 x 96, the deck 420 x 170.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(22)
objs = []
def P(o): objs.append(o); return o
k = dict(ao=6, grain=0.03)
SHELL = mat('shell', 0x2e3230, 0x8c948c, chips=0.35, chip_w=0.9, blotch=0.12, scratch=0.3, grime=0.35, surf='plastic', **k)
CREAM = mat('cream', 0xeadfba, 0xfffbe6, chips=0.1, blotch=0.12, scratch=0.12, grime=0.4, surf='paper', **k)
YELLOW = mat('yellow', 0xe8b020, 0xfff0a8, chips=0.5, blotch=0.14, scratch=0.3, grime=0.45, surf='paint', **k)
OLIVE = mat('olive', 0x6b7a38, 0xb8b488, chips=0.6, chip_w=1.2, blotch=0.2, scratch=0.35, grime=0.6, rust=0.12, streak=0.25, two=0x59692f, surf='paint', **k)
BRASS = mat('brass', 0xc88a2c, 0xffe08a, chips=0.5, blotch=0.22, scratch=0.4, grime=0.55, surf='steel', **k)
STEEL = mat('steel', 0x9aa6aa, 0xf4fbff, chips=0.6, blotch=0.16, scratch=0.5, grime=0.5, rust=0.08, surf='steel', **k)
DARK = mat('dark', 0x2a2d24, 0x74786a, chips=0.5, blotch=0.15, grime=0.4, surf='paint', **k)
BONE = mat('bone', 0xe8dcb4, 0xfffbe8, chips=0.3, chip_w=0.8, blotch=0.12, grime=0.45, surf='plastic', **k)
RED = mat('red', 0xc03a22, 0xff9a80, chips=0.4, blotch=0.12, grime=0.4, surf='plastic', **k)
WOOD = mat('wood', 0x8a5a2c, 0xc08a50, chips=0.4, chip_w=1.4, blotch=0.4, scratch=0.4, grime=0.7, surf='wood', **k)
BROWN = mat('brown', 0x4a2a1a, 0x8a5a40, chips=0.0, blotch=0.12, scratch=0.5, grime=0.3, surf='plastic', **k)
# the tape: two shells, a cream label with a coloured band, a window with the wound tape showing, five screws
W, H = 148, 96
t = [slab('a', chamfer(W, H, 6), -8, 8, SHELL, 2.2, segs=3, holes=[(chamfer(60, 22, 5, 30, -14), None)]), slab('lb', chamfer(W - 14, 62, 3, 0, 8), 7.4, 9.0, CREAM, 0.4, holes=[(chamfer(64, 26, 6, 30, -14), None)]), slab('bd', rect(W - 14, 6, 0, 35.6), 8.8, 9.5, YELLOW, 0.2), slab('wn', chamfer(64, 26, 6, 30, -14), 6, 9.6, DARK, 0.8, holes=[(chamfer(57, 19, 4, 30, -14), None)]), slab('bk', rect(62, 24, 30, -14), -7, -5, DARK, 0)]
t += [slab('hp', [(-44, -47.5), (44, -47.5), (38, -30), (-38, -30)], 7, 11, SHELL, 1.2)] + [turn('hh', [(0, 10.8), (3.2, 10.8), (3.2, 11.3), (0, 11.3)], DARK, 16, T(x, -39, 0)) for x in (-24, 0, 24)] + [screw('sc', sx * 67, sy * 41, 7.4, 2.6, STEEL, sx + sy * 2) for sx in (-1, 1) for sy in (-1, 1)]
P(weld(t, 'tape')); P(weld([turn('sp', [(0, 0), (11.5, 0), (11.5, 5), (0, 5)], BROWN, 40)], 'wound'))
P(weld([slab('hb', [(rr * math.cos((i + f) / 6 * 2 * math.pi), rr * math.sin((i + f) / 6 * 2 * math.pi)) for i in range(6) for f, rr in ((0, 6.8), (0.4, 6.8), (0.42, 4.6), (0.98, 4.6))], 0, 7, BONE, 0.3, holes=[(circ(3.2, 16), None)])], 'hub'))
# the deck
d = [slab('ca', chamfer(420, 170, 14), -90, 0, OLIVE, 4, segs=3, holes=[(chamfer(172, 40, 6, -92, 44), None)]), slab('mo', chamfer(190, 56, 10, -92, 44), -4, 7, DARK, 2.4, segs=3, holes=[(chamfer(164, 32, 4, -92, 44), None)]), slab('mb', rect(176, 44, -92, 44), -88, -84, SHELL, 0)]
d += [slab('fp', chamfer(196, 62, 8, 96, 40), -2, 3, DARK, 1.2)] + [turn('mr', [(24, 0), (28.5, 0), (28.5, 4), (26.5, 6.4), (24.6, 5.6), (24, 3)], BRASS, 48, T(x, 40, 2)) for x in (58, 134)] + [turn('mf', [(0, 3.4), (24.4, 3.4)], CREAM, 40, T(x, 40, 0)) for x in (58, 134)]
d += [slab('kt', chamfer(230, 44, 6, -72, -40), -2, 3, DARK, 1.2, holes=[(rect(214, 32, -72, -40), None)]), slab('kb', rect(220, 38, -72, -40), -20, -16, SHELL, 0)] + [slab('gr', chamfer(116, 56, 6, 122, -40), -1, 3, DARK, 1, holes=[(rect(100, 3.4, 122, -58 + i * 7.2), None) for i in range(6)]), slab('gb', rect(108, 48, 122, -40), -4, -1.4, SHELL, 0)]
for sx in (-1, 1):
    for sy in (-1, 1): d.append(screw('ds', sx * 198, sy * 73, -0.4, 4.6, STEEL, sx + sy))
    d.append(slab('cg', [(sx * 210.5, -48), (sx * 210.5, -72), (sx * 196, -85.5), (sx * 168, -85.5), (sx * 174, -78), (sx * 192, -78), (sx * 203, -67), (sx * 203, -52)][::sx], -1, 2.6, YELLOW, 0.9)); d.append(slab('ft', chamfer(56, 12, 3, sx * 150, -90), -80, -8, SHELL, 1.2))
P(weld(d, 'deck')); P(weld([slab('dr', chamfer(162, 30, 3), -2, 1.4, STEEL, 0.9), slab('dr2', rect(120, 2.4, 0, -9), 1.2, 3, DARK, 0.4)], 'door'))
P(weld([slab('pk', chamfer(33, 30, 3), -10, 9, BONE, 2, segs=3), slab('pk2', rect(26, 2.2, 0, -11), 8.4, 9.8, RED, 0.4)], 'piano')); P(weld([slab('nd', [(-0.8, 0), (0.8, 0), (0.25, 21), (-0.25, 21)], 0, 0.9, RED, 0), turn('nh', [(0, 0), (3, 0), (2.4, 2), (0, 2.4)], DARK, 18)], 'needle'))
# the shelf they stand on: a thick board with a brass lip and a back rail
P(weld([slab('sb', rect(900, 26), -110, 0, WOOD, 3), slab('sl', rect(900, 11, 0, 9), 0, 3.4, BRASS, 1)] + [screw('ss', x, 9, 3.0, 2.6, STEEL, x) for x in range(-420, 421, 120)] + [slab('sk', [(x - 16, -13), (x + 16, -13), (x + 16, -30), (x, -74), (x - 16, -30)], -100, -92, DARK, 1) for x in (-300, 300)], 'shelf'))
finish_ui(objs, 'deck', 1024, fam=18, levels=7, density={'deck': 0.6, 'shelf': 0.42, 'tape': 1.15, 'wound': 0.8, 'hub': 1.2, 'door': 0.8, 'piano': 1.0, 'needle': 1.0})
