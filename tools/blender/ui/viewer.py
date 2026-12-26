"""
THE SKILL TREE'S VIEWER (round 49, src/ui/menus/archive/viewer.ts): an old closed-circuit monitor in a grey steel case, let down
out of the header on two rods: a deep black surround for its tube, a meter and a row of controls, under them a black glass
where what it shows is written, and beside that the lever that is held down to open a skill. Front view, 1 mm = 1 pixel.
  case   needle lever jewel knob   rod plug       the tube's face is made in the game: 372 x 268, its middle at (0, 132)
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(14)
objs = []
def P(o, n): o = weld(o, n); objs.append(o); return o
k = dict(ao=9, grain=0.05)
ENAM = mat('enam', 0x666c6d, 0xc4c8c6, chips=0.5, chip_w=1.6, blotch=0.18, scratch=0.4, grime=0.75, rust=0.26, streak=0.4, light=0.42, surf='paint', **k)
IRON = mat('iron', 0x34393c, 0x8f999e, chips=0.5, chip_w=1.2, blotch=0.22, scratch=0.35, grime=0.7, rust=0.25, streak=0.3, light=0.42, surf='paint', **k)
STEEL = mat('steel', 0x727d83, 0xdfe8ec, chips=0.6, chip_w=1.1, blotch=0.22, scratch=0.5, grime=0.7, rust=0.14, streak=0.2, light=0.45, surf='steel', **k)
BRASS = mat('brass', 0x8c6c40, 0xe6cc98, chips=0.5, chip_w=1.0, blotch=0.16, scratch=0.4, grime=0.8, light=0.5, surf='steel', **k)
RUBBER = mat('rubber', 0x1c1e1f, 0x4c5152, chips=0.12, chip_w=1.2, blotch=0.14, scratch=0.3, grime=0.5, light=0.45, surf='rubber', **k)
BAKE = mat('bake', 0x241a16, 0x7a5f50, chips=0.15, chip_w=0.8, blotch=0.12, scratch=0.25, grime=0.5, light=0.5, surf='plastic', **k)
WELL = mat('well', 0x0a0c0d, None, chips=0, blotch=0.0, scratch=0.0, grime=0.0, light=0.15, surf='matte', **k)
FACE = mat('face', 0xe8dfc4, 0xfffaf0, chips=0, blotch=0.14, scratch=0.05, grime=0.45, light=0.2, surf='paper', **k)
RED = mat('red', 0x9c2a1c, 0xe08a70, chips=0.45, chip_w=1.0, blotch=0.16, scratch=0.3, grime=0.55, light=0.5, surf='plastic', **k)
GLASS = mat('glass', 0xf4f0e4, 0xffffff, chips=0, blotch=0.04, scratch=0.05, grime=0.15, light=0.3, surf='glass', **k)
INK = mat('ink', 0x24221e, None, chips=0, blotch=0.05, scratch=0, grime=0.1, light=0, surf='matte', **k)

def rr(w, h, r, cx=0.0, cy=0.0, n=7, bulge=0.0):
    """a tube's outline: round corners, its sides a little out"""
    o = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(n + 1):
            a = q * math.pi / 2 + i / n * math.pi / 2; o.append((sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)))
        if bulge:
            x0, y0 = o[-1]; nx, ny = ((-1, 1), (-1, -1), (1, -1), (1, 1))[q]; x1, y1 = (nx * (w / 2 - r), y0) if q % 2 == 0 else (x0, ny * (h / 2 - r))
            for t in (0.25, 0.5, 0.75): b = bulge * 4 * t * (1 - t); o.append((x0 + (x1 - x0) * t + (0 if q % 2 == 0 else math.copysign(b, x0)), y0 + (y1 - y0) * t + (math.copysign(b, y0) if q % 2 == 0 else 0)))
    return [(cx + x, cy + y) for x, y in o]
def rivets(ps, z, r=2.3, m=STEEL): return [turn('rv', [(0, 0), (r, 0), (r * 0.9, r * 0.5), (r * 0.5, r * 0.85), (0, r * 0.95)], m, 10, T(x, y, z)) for x, y in ps]

W, H, CY = 420, 580, 132
TUBE = rr(372, 268, 30, 0, CY, bulge=4); GX, GY, GW, GH = -31, -166, 322, 212
c = [slab('body', chamfer(W, H, 20), -60, 0, ENAM, 5, segs=3, holes=[(rr(388, 284, 34, 0, CY, bulge=4), -30), (chamfer(GW + 6, GH + 6, 7, GX, GY), -9), (chamfer(56, GH + 2, 7, 171, GY), -24)])]
# the surround: a deep black rubber lip that slopes in to the glass, held by a steel band
c += [slab('band', rr(400, 296, 40, 0, CY, bulge=4), -2, 6, STEEL, 2.0, segs=2, holes=[(rr(384, 280, 33, 0, CY, bulge=4), None)])]
rows = []; prof = ((387, 283, 33, 2), (386, 282, 32.6, 9.5), (382, 278, 32, 12.5), (376, 272, 31, 11.5), (369, 265, 29.6, 2), (362, 258, 28, -9), (360, 256, 27, -26))
for w, h, r, z in prof: rows.append([(x, y, z) for x, y in rr(w, h, r, 0, CY, bulge=4)])
lip = grid_mesh('lip', rows, close_u=True, close_v=False, cap=False); recalc(lip); shade(lip, 1.0); give(lip, RUBBER); c.append(lip)
c += rivets([(x, CY + s * 144.6) for x in range(-150, 151, 50) for s in (-1, 1)] + [(s * 197, CY + y) for y in (-90, -30, 30, 90) for s in (-1, 1)], 5.8, 2.0, BRASS)
# steel guards up both sides, and corner irons
for s in (-1, 1):
    c += [slab('gd', [(s * 213, 250), (s * 206, 257), (s * 203, 257), (s * 203, -262), (s * 206, -262), (s * 213, -255)][::s], -36, 4, STEEL, 1.6)]
    for t in (-1, 1): c += [slab('ci', [(s * 212, t * 246), (s * 212, t * 276), (s * 196, t * 292), (s * 160, t * 292), (s * 168, t * 280), (s * 190, t * 280), (s * 200, t * 270), (s * 200, t * 254)][::s * t], -30, 5, IRON, 1.6, segs=2), screw('cs', s * 200.5, t * 281, 4.6, 4.2, BRASS, s + t)]
# on top: louvres, two lifting sockets for the rods, a brass plate of wear
for x in range(-60, 61, 12): c.append(slab('lv', rect(7, 3, x, 284.4), -20, 1.6, WELL, 0.4))
for s in (-1, 1): c += [slab('so', chamfer(44, 26, 5, s * 120, 295), -44, 6, IRON, 2.4, segs=3), screw('ss', s * 120 - 14, 295, 5.6, 3, STEEL, 0.4), screw('ss', s * 120 + 14, 295, 5.6, 3, STEEL, 1.4)]
# the strip between: a meter, three knobs' wells, two jewels' rims, a speaker's slots
SY = -38
c += [slab('st', chamfer(404, 40, 6, 0, SY), -2, 3, IRON, 1.4, segs=2), slab('mb', chamfer(92, 34, 5, -146, SY), 2, 9, BRASS, 1.6, segs=2, holes=[(chamfer(82, 25, 3, -146, SY), 5)]), slab('mf', chamfer(83, 26, 3, -146, SY), 4.6, 5.4, FACE, 0)]
for i in range(11): a = math.radians(140 - i * 10); c.append(slab('mt', [(0.0, -0.55), (5.0 if i % 5 == 0 else 3.0, -0.55), (5.0 if i % 5 == 0 else 3.0, 0.55), (0.0, 0.55)], 5.2, 5.7, INK if i < 8 else RED, 0, at=M(T(-146, SY - 22, 0), RZ(a), T(29, 0, 0))))
for x in (-72, -38, -4): c += [turn('kr', [(0, 2.6), (14, 2.6), (14, 4.2), (12.6, 5), (0, 5)], STEEL, 30, T(x, SY, 0))] + [slab('kt', rect(1.1, 2.6, 0, 15.6), 2.6, 3.8, FACE, 0, at=M(T(x, SY, 0), RZ(math.radians(d)))) for d in range(-120, 121, 40)]
for x in (28, 54): c.append(turn('jr', [(7.0, 2.6), (10.6, 2.6), (10.6, 5.4), (9.4, 7), (7.8, 6.8), (7.0, 5)], BRASS, 26, T(x, SY, 0)))
for i in range(5): c.append(slab('sp', chamfer(110, 3.2, 1.2, 134, SY - 12 + i * 6), 2.8, 4.4, WELL, 0.3))
# the black glass' brass bezel, and the lever's slot
c += [slab('gb', chamfer(GW + 14, GH + 14, 11, GX, GY), -2, 5, BRASS, 1.8, segs=3, holes=[(chamfer(GW, GH, 6, GX, GY), None)]), slab('gw', rect(GW + 4, GH + 4, GX, GY), -9.4, -8, WELL, 0)] + [screw('gs', GX + s * (GW / 2 - 8), GY + t * (GH / 2 + 3.6), 4.6, 2.4, STEEL, s + t) for s in (-1, 1) for t in (-1, 1)]
c += [slab('ls', chamfer(62, GH + 14, 9, 171, GY), -2, 6, STEEL, 2, segs=3, holes=[(chamfer(30, GH - 34, 9, 171, GY), None)]), slab('lw', rect(54, GH, 171, GY), -24.4, -23, WELL, 0)]
for i in range(9): c.append(slab('lt', rect(5 if i % 4 else 9, 1.6, 149, GY + 78 - i * 19.5), 5.4, 6.8, BRASS if i % 4 else RED, 0))
for t in (-1, 1): c.append(screw('lz', 171, GY + t * (GH / 2 - 5), 5.6, 3.6, BRASS, t))
P(c, 'case')
P([slab('nd', [(-0.7, 6), (0.7, 6), (0.35, 33), (-0.35, 33)], 6.2, 7, RED, 0)], 'needle')
# the lever: a steel arm out of its slot, a turned red grip across it
P([slab('la', [(-6, -10), (6, -10), (5, 8), (-5, 8)], -22, 26, STEEL, 1.6, segs=2), turn('lc', [(0, 24), (9, 24), (9, 28), (7, 31), (0, 31)], BRASS, 24)] + [(lambda o: (xform(o, M(T(0, 0, 24), RZ(math.pi / 2), T(0, -27, 0))), shade(o, 0.8), give(o, RED), o)[-1])(lathe('gp', [(0, 0), (6, 0), (8.6, 3), (9.6, 8), (8.2, 13), (9.4, 18), (9.8, 27), (9.4, 36), (8.2, 41), (9.6, 46), (8.6, 51), (6, 54), (0, 54)], 24))] + [(lambda o: (xform(o, M(T(x, 0, 24), RZ(math.pi / 2), T(0, -2.4, 0))), shade(o, 0.6), give(o, BRASS), o)[-1])(lathe('gc', [(0, 0), (6.6, 0), (7.4, 1.2), (7.4, 3.6), (6.6, 4.8), (0, 4.8)], 20)) for x in (-28, 28)], 'lever')
P([turn('jw', [(7.4, 4), (7.2, 7), (5.4, 10), (0, 11.4)], GLASS, 12)], 'jewel')
P([turn('kn', [(12.4, 4.8), (12.6, 8), (9.8, 9.4), (9.2, 19), (8, 20.6), (0, 20.6)], BAKE, 30), turn('kc', [(0, 20.4), (6.4, 20.4), (6.0, 21.6), (0, 21.8)], BRASS, 24), slab('kp', rect(1.6, 9, 0, 7), 20.2, 22.4, FACE, 0.2)] + [slab('kg', rect(1.3, 2.6, 0, 10.2), 9, 18.6, BAKE, 0.4, at=RZ(i / 14 * 2 * math.pi)) for i in range(14)], 'knob')
P([(lambda o: (shade(o, 0.6), give(o, STEEL), o)[-1])(lathe('rd', [(0, -20), (7, -20), (7, 20), (0, 20)], 18)), (lambda o: (shade(o, 0.6), give(o, IRON), o)[-1])(lathe('rc', [(7, -3), (9.4, -2), (9.4, 2), (7, 3)], 18))], 'rod')
P([(lambda o: (xform(o, T(0, 0, 0)), shade(o, 0.6), give(o, BRASS), o)[-1])(lathe('pl', [(0, -10), (12, -10), (13, -7), (13, 5), (10, 9), (0, 9)], 22))], 'plug')
finish_ui(objs, 'viewer', 1024, ss=1 if os.environ.get('QUICK') else 2, fam=24, levels=8, sat=0.98, gain=1.28, density={'case': 0.8, 'needle': 1, 'lever': 1.1, 'jewel': 1, 'knob': 1.2, 'rod': 0.8, 'plug': 0.8})
