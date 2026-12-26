"""
THE SURVEY BOARD (round 44, src/ui/map): the field board the unit holds up to read the level. An olive steel tray with brass
corners, a sprung clip, a yellow rule along its foot, a brass compass sunk in one corner, a gooseneck lamp clipped on the
top, a rail that index cards slide out of; and the small things that stand on the sheet. Front view in mm, the sheet at
z = -3, its window 260 x 176 at (-10, -4). The sheet itself, the paper walls and the cards' faces are made in the game.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(24)
import iconset as K
objs = []
def P(o): objs.append(o); return o
k = dict(ao=6, grain=0.03)
OLIVE = mat('olive', 0x6b7a38, 0xb8b488, chips=0.6, chip_w=1.2, blotch=0.2, scratch=0.35, grime=0.6, rust=0.12, streak=0.2, two=0x59692f, surf='paint', **k)
OLIVE2 = mat('olive2', 0x505f2a, 0xa09c70, chips=0.6, blotch=0.2, scratch=0.3, grime=0.7, surf='paint', **k)
YELLOW = mat('yellow', 0xe0a818, 0xfff0a8, chips=0.55, blotch=0.14, scratch=0.3, grime=0.5, surf='paint', **k)
BRASS = mat('brass', 0xc88a2c, 0xffe08a, chips=0.5, blotch=0.22, scratch=0.4, grime=0.55, surf='steel', **k)
STEEL = mat('steel', 0x9aa6aa, 0xf4fbff, chips=0.6, blotch=0.16, scratch=0.5, grime=0.5, rust=0.1, surf='steel', **k)
DARK = mat('dark', 0x33372b, 0x84887a, chips=0.5, blotch=0.15, grime=0.4, surf='paint', **k)
WOOD = mat('wood', 0x8a5a2c, 0xc08a50, chips=0.3, blotch=0.4, scratch=0.4, grime=0.6, surf='wood', **k)
LEATHER = mat('leather', 0x6a3f22, 0xb07a48, chips=0.4, blotch=0.35, scratch=0.4, grime=0.6, surf='leather', **k)
CARD = mat('card', 0xe6d6a4, 0xfff6d8, chips=0.0, blotch=0.14, scratch=0.1, grime=0.35, surf='paper', **k)
RED = mat('red', 0xc03a22, 0xff9a80, chips=0.4, blotch=0.12, grime=0.4, surf='plastic', **k)
WHITE = mat('white', 0xf4ecd4, 0xffffff, chips=0.2, blotch=0.08, grime=0.3, surf='paper', **k)
BULB = mat('bulb', 0xfff2c0, None, chips=0, scratch=0, grime=0, blotch=0, glow=1.0, surf='glass', **k)
WX, WY, CX, CY = 260, 176, -10, -4
b = []
b.append(slab('tr', chamfer(306, 214, 13), -14, 3.4, OLIVE, 2.4, holes=[(chamfer(WX, WY, 5, CX, CY), None)], segs=3))
b.append(slab('lip', chamfer(WX + 7, WY + 7, 7, CX, CY), 1.8, 4.8, DARK, 0.9, holes=[(chamfer(WX - 1, WY - 1, 5, CX, CY), None)]))
b.append(slab('bk', rect(WX + 6, WY + 6, CX, CY), -9, -4.4, WOOD, 0))
for sx in (-1, 1):
    for sy in (-1, 1):
        o = [(153.6, 107 - 40), (153.6, 107 - 12), (153.6 - 12, 107.4), (153.6 - 40, 107.4), (153.6 - 34, 99), (153.6 - 15, 99), (145, 107 - 15), (145, 107 - 34)]
        pts = [(sx * a, sy * c) for a, c in o]
        if sx * sy < 0: pts = pts[::-1]
        b.append(slab('cg', pts, -14.6, 5.2, BRASS, 1.3)); b.append(screw('cs', sx * 149.4, sy * 78, 5.0, 2.4, STEEL, sx + sy)); b.append(screw('cs', sx * 122, sy * 103.2, 5.0, 2.4, STEEL, sx * 2 + sy))
# the rule along the foot: yellow enamel, cut ticks, a black figure every ten
b.append(slab('ru', chamfer(212, 9.4, 1.6, -4, -100), 3, 6.2, YELLOW, 0.8))
for i in range(41): h = 5.4 if i % 10 == 0 else 3.8 if i % 5 == 0 else 2.4; b.append(slab('tk', rect(0.75, h, -104 + i * 5, -95.8 - h / 2), 6.0, 6.7, DARK, 0))
# the clip: a sprung steel jaw on a brass roller, its lever riveted
b.append(slab('cl', chamfer(96, 20, 5, -10, 104), 3, 8.4, STEEL, 1.8, holes=[(chamfer(34, 7, 3, -10, 107), None)], segs=3)); b.append(slab('jw', chamfer(110, 8, 2, -10, 91.5), 1.2, 7.4, DARK, 1.6)); b.append(tube('rl', [(-60, 96.8, 8.4), (40, 96.8, 8.4)], 2.5, BRASS, 8, 12))
for sx in (-1, 1): b.append(turn('rk', [(0, 0), (4.6, 0), (4.6, 5), (0, 5)], BRASS, 20, M(T(-10 + sx * 50 - 2.5, 96.8, 8.4), RY(math.pi / 2)))); b.append(screw('cl2', -10 + sx * 38, 105, 8.2, 3.0, BRASS, sx))
# the card rail down the right side
b.append(slab('ra', chamfer(9, 176, 2, 146, -4), 3, 7.4, BRASS, 1.1, holes=[(rect(2.2, 31, 147.4, 66 - i * 35), None) for i in range(5)]))
for y in (87, 48, 13, -22, -57, -92 + 2): b.append(screw('rs', 144.6, y - 4 + 4, 7.2, 1.6, STEEL, y))
# the compass well
b.append(turn('cw', [(16.5, 2), (21, 2), (21, 6.5), (19, 9.4), (17, 9), (16.5, 6)], BRASS, 44, T(-137, -91, 0))); b.append(turn('cf', [(0, 4.2), (16.8, 4.2)], WHITE, 40, T(-137, -91, 0)))
for i in range(24): a = i / 24 * 2 * math.pi; b.append(slab('kn', [(20.6, -0.9), (22.0, -0.6), (22.0, 0.6), (20.6, 0.9)], 2.4, 6.4, BRASS, 0, at=M(T(-137, -91, 0), RZ(a))))
# leather grips either side
for sy in (-1, 1): b.append(slab('gp', chamfer(13, 46, 4, -147.4, sy * 26), 2.6, 6.4, LEATHER, 1.8, segs=3))
P(weld(b, 'board'))
n = [slab('n1', [(0, 14), (-2.4, 0), (2.4, 0)], 0, 1.3, RED, 0.3), slab('n2', [(0, -14), (2.4, 0), (-2.4, 0)], 0, 1.3, STEEL, 0.3), turn('n3', [(0, 0), (2.4, 0), (2.2, 2.4), (0, 3)], BRASS, 16)]; P(weld(n, 'needle'))
# the lamp: a clip, a gooseneck, an enamel shade with its bulb, pointing down over the sheet
l = [slab('lc', chamfer(20, 16, 3, -104, 104), 2, 13, DARK, 1.4), screw('lcs', -104, 104, 13, 3.6, BRASS, 0.4), tube('gn', [(-104, 104, 12), (-108, 116, 26), (-118, 130, 44), (-118, 128, 62), (-106, 117, 72)], 2.6, STEEL, 60, 10)]
R = M(T(-106, 117, 72), RY(0.62), RX(0.86)); l += [turn('sh', [(4, 6), (6, 4), (16, -12), (17.4, -13), (17.4, -14.4), (15.4, -13), (5, 2), (4, 6)], OLIVE, 32, R), turn('sr', [(16.6, -15.2), (18.4, -15.2), (18.4, -12.8), (16.6, -12.8)], BRASS, 32, R), turn('bu', [(0, -13), (5, -11), (7, -6), (4, 1), (0, 2)], BULB, 20, R), turn('nk', [(0, 12), (4.6, 12), (5.2, 6), (4.2, 4)], BRASS, 20, R)]; P(weld(l, 'lamp'))
# an index card with its tab (its face is painted in the game), a round stand, the unit's own marker
P(weld([slab('cd', [(-20, -15), (17, -15), (20, -12), (20, 12), (17, 15), (-20, 15)], -0.7, 0.7, CARD, 0.2), slab('ct', chamfer(5, 20, 1.2, 18.5, 0), 0.4, 1.3, RED, 0.3)], 'card'))
P(weld([turn('st', [(0, 0), (8, 0), (8.4, 1.0), (7.4, 2.2), (0, 2.2)], BRASS, 24)], 'stand'))
P(weld([slab('ar', [(13, 0), (-9, 9.5), (-4.5, 0), (-9, -9.5)], 0, 5, YELLOW, 1.5, segs=3), slab('ar2', [(14.6, 0), (-10.8, 11.6), (-5.6, 0), (-10.8, -11.6)], -1.2, 0.6, DARK, 0.5)], 'arrow'))
for nm in ('pin', 'flag', 'camp', 'door', 'coin', 'siren', 'bolt', 'radio', 'key', 'skull', 'crate'):
    o = weld([q for q in K.I[nm]() if q is not None], nm); g = get_co(o); lo, hi = g.min(0), g.max(0); s = 1.0 / max(hi[1] - lo[1], (hi[0] - lo[0]) * 0.9) * 20; g = (g - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s; set_co(o, g); P(o)
finish_ui(objs, 'map', 1024, fam=18, levels=7, density={'board': 0.62, 'lamp': 0.8, 'card': 0.8, 'needle': 1.2, 'arrow': 1.2, 'stand': 1.0, **{n: 1.5 for n in ('pin', 'flag', 'camp', 'door', 'coin', 'siren', 'bolt', 'radio', 'key', 'skull', 'crate')}})
