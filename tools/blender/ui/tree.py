"""
THE SKILL TREE'S IRONWORK (round 49, src/ui/menus/archive): the framed socket a skill sits in, the pipes between them, the
chain and padlock on what is out of reach, the beams and dials of the header and the footer. Front view, 1 mm = 1 pixel of
a 1280 x 720 screen. Worn gunmetal, brass, cast iron, black enamel: real colours, nothing bright but the lamps.
  frame bulb claw   pipe core union elbow   link lock shackle   medal beam lip box   wheel pinion
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(20)
objs = []
def P(o, n): o = weld(o, n); objs.append(o); return o
k = dict(ao=5, grain=0.05)
IRON = mat('iron', 0x363b3f, 0x8f999e, chips=0.55, chip_w=1.0, blotch=0.26, scratch=0.35, grime=0.75, rust=0.3, streak=0.3, light=0.42, surf='paint', **k)
STEEL = mat('steel', 0x6f7a80, 0xdfe8ec, chips=0.65, chip_w=1.0, blotch=0.24, scratch=0.5, grime=0.7, rust=0.16, streak=0.25, light=0.42, surf='steel', **k)
BRASS = mat('brass', 0x8c6c40, 0xe6cc98, chips=0.5, chip_w=0.9, blotch=0.16, scratch=0.4, grime=0.8, light=0.5, surf='steel', **k)
COPPER = mat('copper', 0x8a4c2c, 0xe09868, chips=0.5, chip_w=0.8, blotch=0.34, scratch=0.4, grime=0.7, two=0x6a3f2c, light=0.4, surf='steel', **k)
BLACK = mat('black', 0x1b1e20, 0x596064, chips=0.35, chip_w=0.7, blotch=0.14, scratch=0.25, grime=0.5, light=0.35, surf='paint', **k)
WELL = mat('well', 0x0d0f10, None, chips=0, blotch=0.0, scratch=0.0, grime=0.1, light=0.2, surf='matte', **k)
ENAM = mat('enam', 0x5c6062, 0xb8bcbc, chips=0.5, chip_w=1.2, blotch=0.16, scratch=0.35, grime=0.7, rust=0.2, streak=0.35, light=0.4, surf='paint', **k)
GLASS = mat('glass', 0xf4f0e4, 0xffffff, chips=0.0, blotch=0.05, scratch=0.05, grime=0.2, light=0.3, surf='glass', **k)
CHAIN = mat('chain', 0x7c868c, 0xf2f8fa, chips=0.75, chip_w=0.9, blotch=0.2, scratch=0.35, grime=0.8, rust=0.2, light=0.5, surf='steel', **k)

def rib(n, pts, r, m, ribs, cnt=60, deep=0.2, sides=9):
    """a length of armoured conduit: rings all along it"""
    path = [np.asarray(p, float) for p in catmull(pts, cnt)[0]]
    ob = sweep(n, None, lambda t: [(math.cos(a) * r * (1 - deep * (0.5 - 0.5 * math.cos(t * ribs * 2 * math.pi)) ** 2), math.sin(a) * r * (1 - deep * (0.5 - 0.5 * math.cos(t * ribs * 2 * math.pi)) ** 2)) for a in np.linspace(0, 2 * math.pi, sides + 1)[:-1]], path=path, up=(0, 0, 1), caps=True)
    shade(ob, 0.9); give(ob, m); return ob
def nut(n, x, y, r, z0, z1, m, axis=0.0): return slab(n, [(x + r * math.cos(axis + i * math.pi / 3), y + r * math.sin(axis + i * math.pi / 3)) for i in range(6)], z0, z1, m, r * 0.16)
def cyl(n, a, b, r, m, segs=16, bev=0.6):
    """a turned bar from a to b"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); ob = lathe(n, [(0, 0), (r, 0), (r, L), (0, L)], segs)
    if bev: bevel_mod(ob, bev, 2, 0.5)
    d = (b - a) / L; up = np.array([0, 1.0, 0]); ax = np.cross(up, d); s = np.linalg.norm(ax); ang = math.atan2(s, float(np.dot(up, d)))
    if s > 1e-6: ax = ax / s; K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); R = np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K
    else: R = np.eye(3) if ang < 1 else np.diag([1.0, -1.0, -1.0])
    X = np.eye(4); X[:3, :3] = R; X[:3, 3] = a; xform(ob, X); shade(ob, 0.6); give(ob, m); return ob

# ------------------------------------------------------------------------------------------ the socket (100 x 100, its glass 56 x 56)
f = [slab('bk', chamfer(84, 84, 15), -7, 1, IRON, 2.2, segs=3, holes=[(chamfer(62, 62, 6), -4)]),
     slab('wl', chamfer(63, 63, 6), -6, -4, WELL, 0)]
f += [slab('r1', chamfer(79, 79, 13), 0.5, 7, STEEL, 1.6, segs=3, holes=[(chamfer(66, 66, 8), None)]),
      slab('r2', chamfer(68, 68, 9), 3, 10.5, IRON, 1.6, segs=2, holes=[(chamfer(60, 60, 6), None)]),
      slab('r3', chamfer(62.5, 62.5, 7), 6.5, 12.5, BRASS, 1.3, segs=3, holes=[(chamfer(55.5, 55.5, 5), None)])]
# along each side of the bezel a slotted louvre and two small rivets
for q in range(4):
    R = RZ(q * math.pi / 2)
    for x in (-19, -13, 13, 19): b = slab('lv', rect(3.4, 5.2, x, 36.6), 6, 8.6, BLACK, 0.5); xform(b, R); f.append(b)
    for x in (-24.6, 24.6): b = turn('rv', [(0, 0), (1.8, 0), (1.6, 0.9), (0.8, 1.5), (0, 1.6)], BRASS, 9, T(x, 36.4, 6.8)); xform(b, R); f.append(b)
# the flanges the pipes come into, one in the middle of each side: a cast boss, a brass nut, a steel collar
for q in range(4):
    R = RZ(q * math.pi / 2); g = [slab('fb', [(38, -13), (47, -10), (47, 10), (38, 13)], -5, 9.5, IRON, 1.8, segs=3), slab('fp', chamfer(3.6, 25, 1, 40.4), 3, 11, BRASS, 0.8)]
    g += [cyl('fn', (45, 0, 1.5), (49.2, 0, 1.5), 9.4, BRASS, 6, 0.9), cyl('fc', (48.4, 0, 1.5), (51.6, 0, 1.5), 7.9, STEEL, 18, 0.7)]
    for y in (-9.4, 9.4): g.append(turn('fr', [(0, 0), (1.7, 0), (1.5, 0.9), (0, 1.5)], STEEL, 9, T(40.4, y, 10.6)))
    for o in g: xform(o, R); f.append(o)
# armoured conduit round each corner, from flange to flange, held by a brass clip on the bend
for q in range(4):
    R = RZ(q * math.pi / 2); c = 30.5
    g = [rib('cd', [(46.6, 11, 1), (46.8, 21, 2), (46.2, 31, 3), (42.2, 42.2, 4), (31, 46.2, 3), (21, 46.8, 2), (11, 46.6, 1)], 5.0, STEEL, 15, 90, 0.24)]
    g += [slab('cl', [(-6.4, -4.4), (6.4, -4.4), (7.4, 0), (6.4, 4.4), (-6.4, 4.4), (-7.4, 0)], -1, 9.8, BRASS, 1.2, segs=2, at=M(T(40.6, 40.6, 0), RZ(-math.pi / 4))), screw('cs', 40.6, 40.6, 9.6, 2.7, STEEL, 0.6 + q)]
    # and inside it the corner of the frame: a riveted gusset of brass
    g += [slab('gs', [(37, 14.5), (37, 25), (25, 37), (14.5, 37), (22, 30.5), (30.5, 22)], 6, 9.4, BRASS, 0.9, segs=2), turn('gr', [(0, 0), (2.1, 0), (1.9, 1.0), (1.0, 1.7), (0, 1.9)], STEEL, 10, T(30.6, 30.6, 9.2))]
    for o in g: xform(o, R); f.append(o)
# on top: the bulkhead lamp's base, its rim and its cage
f += [slab('lb', [(-17, 43), (17, 43), (17, 53), (12, 64), (5, 68.5), (-5, 68.5), (-12, 64), (-17, 53)], -4, 5.5, IRON, 1.8, segs=3, holes=[(circ(9.2, 24, 0, 56), 1)]),
      turn('lr', [(8.6, 4), (11.6, 4), (11.6, 7), (10.4, 8.6), (9.2, 8.6), (8.6, 7)], BRASS, 28, T(0, 56, 0)), slab('lf', chamfer(30, 6, 1.6, 0, 46.2), 4.6, 8.4, STEEL, 0.9)]
for a in (math.pi / 2 + 0.9, math.pi / 2 - 0.9): f.append(turn('lv', [(0, 0), (1.5, 0), (1.3, 0.8), (0, 1.3)], STEEL, 8, T(14.2 * math.cos(a) * 0.98, 56 + 3 - 9.6 * (1 - math.sin(a)) - 5.5, 5.2)))
f += [tube('cg', [(-9.6, 56, 7), (-6.6, 56, 13.5), (0, 56, 15.6), (6.6, 56, 13.5), (9.6, 56, 7)], 1.1, STEEL, 18, 6), tube('cg2', [(0, 46.6, 7), (0, 49.4, 13.5), (0, 56, 15.8), (0, 62.6, 13.5), (0, 65.4, 7)], 1.1, STEEL, 18, 6)]
# underneath: the holder of its little plate
f += [slab('pb', [(-19, -44), (19, -44), (19, -58), (12, -66), (-12, -66), (-19, -58)], -4, 6, IRON, 1.8, segs=3, holes=[([(-15.4, -47.4), (15.4, -47.4), (15.4, -56.6), (10.4, -62.4), (-10.4, -62.4), (-15.4, -56.6)], 2.4)]),
      slab('pr', [(-17, -45.8), (17, -45.8), (17, -57.4), (11.2, -64), (-11.2, -64), (-17, -57.4)], 5.4, 8, BRASS, 0.8, holes=[([(-14.6, -48), (14.6, -48), (14.6, -56.4), (9.9, -61.8), (-9.9, -61.8), (-14.6, -56.4)], None)])]
P(f, 'frame')
P([turn('bl', [(8.8, 0), (8.6, 3), (7.4, 7), (4.4, 9.8), (0, 10.8)], GLASS, 22, T(0, 56, 2))], 'bulb')
# what takes hold of the chosen one: a forged claw, for one corner (up and to the right)
P([slab('ca', [(24, 54), (28, 58.5), (54, 58.5), (58.5, 54), (58.5, 28), (54, 24), (52.6, 28), (52.6, 47), (47, 52.6), (28, 52.6)], -2, 10, BRASS, 1.6, segs=3), slab('cb', [(40, 60.4), (55, 60.4), (60.4, 55), (60.4, 40), (57, 43), (57, 53.4), (53.4, 57), (43, 57)], 1, 12.5, STEEL, 1.2, segs=2), screw('cc', 55.2, 55.2, 10, 2.9, BRASS, 0.8), slab('cd', [(43.5, 47.5), (47.5, 43.5), (54, 50), (50, 54)], 2, 11, STEEL, 1)] + [turn('cr', [(0, 0), (1.5, 0), (1.3, 0.8), (0, 1.3)], STEEL, 8, T(x, y, 9.7)) for x, y in ((33, 55.6), (55.6, 33))], 'claw')

# ------------------------------------------------------------------------------------------ pipes, 24 long along x
R0 = 6.2
def gutter(L):
    """the pipe's wall: a tube with a slot cut along its front, its lips turned"""
    a = [math.radians(d) for d in np.linspace(38, 322, 22)]; o = [(R0 * math.sin(q) * 1.0, R0 * math.cos(q)) for q in a]; i = [(4.9 * math.sin(q), 4.9 * math.cos(q)) for q in reversed(a)]
    ob = extrude('gt', [(x, z) for x, z in o + i], L); xform(ob, M(RZ(-math.pi / 2), T(0, -L / 2, 0))); return ob
g = gutter(24); lo = get_co(g).min(0); hi = get_co(g).max(0); shade(g, 0.7); give(g, STEEL)
P([g] + [cyl('gb', (x - 0.9, 0, 0), (x + 0.9, 0, 0), 6.9, IRON, 16, 0.4) for x in (-6, 6)] , 'pipe')
P([cyl('co', (-12, 0, 0), (12, 0, 0), 4.7, GLASS, 14, 0)], 'core')
P([cyl('u1', (-5, 0, 0), (-1.6, 0, 0), 8.2, STEEL, 18, 0.8), cyl('u2', (-2, 0, 0), (2, 0, 0), 9.6, BRASS, 6, 1.0), cyl('u3', (1.6, 0, 0), (5, 0, 0), 8.2, STEEL, 18, 0.8)], 'union')
P([slab('eb', chamfer(23, 23, 5), -8, 7.5, IRON, 1.8, segs=3, holes=[(circ(7.2, 24), 5.4)]), turn('er', [(6.6, 7), (9.2, 7), (9.2, 9), (8.2, 10), (6.9, 10), (6.6, 9)], BRASS, 28)] + [turn('ev', [(0, 0), (1.5, 0), (1.3, 0.8), (0, 1.3)], STEEL, 8, T(sx * 8.4, sy * 8.4, 7.2)) for sx in (-1, 1) for sy in (-1, 1)], 'elbow')
P([turn('eg', [(6.6, 0), (6.4, 1.6), (4.6, 3.4), (0, 4.4)], GLASS, 20, T(0, 0, 5.4))], 'eye')

# ------------------------------------------------------------------------------------------ the chain and its lock
def oval(rx, ry, n=20): return [(rx * math.cos(i / n * 2 * math.pi), ry * math.sin(i / n * 2 * math.pi), 0) for i in range(n)]
def ringtube(n, pts, r, m, sides=8):
    rows = []; N = len(pts)
    for i, p in enumerate(pts):
        a, b = np.array(pts[(i + 1) % N]) - np.array(pts[i - 1]), np.array([0, 0, 1.0]); a = a / np.linalg.norm(a); u = np.cross(b, a); rows.append([tuple(np.array(p) + (u * math.cos(q) + b * math.sin(q)) * r) for q in np.linspace(0, 2 * math.pi, sides + 1)[:-1]])
    ob = grid_mesh(n, rows, close_u=True, close_v=True, cap=False); recalc(ob); shade(ob, 1.2); give(ob, m); return ob
P([ringtube('lk', [(x * 1.0, y, z) for x, y, z in oval(6.6, 4.3)], 1.55, CHAIN)], 'link')
P([slab('bd', chamfer(29, 25, 5, 0, -12.5), -6, 6, BRASS, 2.2, segs=3), slab('bf', chamfer(23, 19, 3.4, 0, -12.5), 5.4, 7.6, STEEL, 0.9, segs=2, holes=[([(-1.7, -20.5), (1.7, -20.5), (1.3, -13), (3.2, -11), (3.2, -8.4), (1.4, -6.6), (-1.4, -6.6), (-3.2, -8.4), (-3.2, -11), (-1.3, -13)], 4)]), slab('bh', rect(9, 16, 0, -13), 3, 4.2, WELL, 0)]
  + [turn('bv', [(0, 0), (1.5, 0), (1.3, 0.8), (0, 1.3)], BRASS, 8, T(sx * 8.8, -12.5 + sy * 6.8, 7.4)) for sx in (-1, 1) for sy in (-1, 1)], 'lock')
P([tube('sh', [(-8.4, -4, 0), (-8.4, 4, 0), (-7.4, 9.4, 0), (-4, 13, 0), (0, 14.2, 0), (4, 13, 0), (7.4, 9.4, 0), (8.4, 4, 0), (8.4, -4, 0)], 2.7, CHAIN, 34, 10)], 'shackle')

# ------------------------------------------------------------------------------------------ the header and the footer
def teeth(n, r0, r1, a=0.0): return [(r * math.cos(a + (i + f) / n * 2 * math.pi), r * math.sin(a + (i + f) / n * 2 * math.pi)) for i in range(n) for f, r in ((0, r0), (0.16, r1), (0.44, r1), (0.6, r0))]
m = [slab('mg', teeth(26, 50, 57), -8, 0, IRON, 1.2, segs=2, holes=[(circ(38, 48), -4)]), turn('mw', [(0, -5), (39, -5), (39, -4), (0, -4)], WELL, 40), turn('m1', [(37.5, -1), (49, -1), (49, 3), (47, 5.4), (41, 5.4), (37.5, 2.6)], STEEL, 64), turn('m2', [(35.2, 0), (40, 0), (40, 6.6), (38.4, 8.8), (36.4, 8.4), (35.2, 6)], BRASS, 56), turn('m3', [(45.4, 4), (48.4, 4), (48, 6.6), (46.8, 7.2), (45.6, 6.4)], BRASS, 64)]
for i in range(16): a = i / 16 * 2 * math.pi; m.append(turn('mr', [(0, 0), (1.7, 0), (1.5, 1), (0, 1.7)], BRASS if i % 4 else STEEL, 9, T(42.8 * math.cos(a), 42.8 * math.sin(a), 5)))
P(m, 'medal')
# a girder, 160 long: web, flanges, a brass line, rivets, a conduit clipped along it
b = [slab('bw', rect(160, 34), -8, -1, IRON, 0), slab('bt', rect(160, 7, 0, 17.5), -8, 7, STEEL, 0, ), slab('bo', rect(160, 7, 0, -17.5), -8, 7, STEEL, 0), slab('bl', rect(160, 1.8, 0, 12.4), -1.4, 0.8, BRASS, 0), slab('bl2', rect(160, 1.8, 0, -12.4), -1.4, 0.8, BRASS, 0)]
for x in range(-70, 71, 20):
    for y in (17.5, -17.5): b.append(turn('bv', [(0, 0), (2.0, 0), (1.8, 1.1), (1.0, 1.8), (0, 2)], IRON, 9, T(x, y, 6.8)))
for x in (-60, 20): b += [slab('bp', chamfer(3, 24, 0.8, x), -1.2, 1.4, STEEL, 0.5), slab('bp2', chamfer(3, 24, 0.8, x + 40), -1.2, 1.4, STEEL, 0.5)]
P(b, 'beam')
P([rib('lc', [(-80, 0, 0), (-40, 0, 0), (0, 0, 0), (40, 0, 0), (80, 0, 0)], 4.2, STEEL, 40, 240, 0.24, 8)] + [slab('lk', chamfer(7, 13, 1.6, x), -3, 5.6, BRASS, 1) for x in (-60, 20)] + [screw('ls', x, -0.2, 5.4, 1.9, STEEL, x) for x in (-60, 20)], 'lip')
# a counter's housing, 168 wide: a cast box, a black glass, a brass bezel, four screws
P([slab('hb', chamfer(168, 50, 9), -8, 5, ENAM, 2.6, segs=3, holes=[(chamfer(110, 32, 4, 22), -2)]), slab('hw', chamfer(111, 33, 4, 22), -4, -2, WELL, 0), slab('hz', chamfer(118, 40, 7, 22), 4.4, 8.4, BRASS, 1.3, segs=2, holes=[(chamfer(108, 30, 3, 22), None)]), turn('hr', [(17, 4), (21, 4), (21, 7), (19.6, 8.6), (18, 8.2), (17, 6.6)], BRASS, 36, T(-58, 0, 0)), turn('hd', [(0, 4.4), (17.4, 4.4), (17.4, 5.2), (0, 5.2)], BLACK, 30, T(-58, 0, 0))] + [screw('hs', sx * 77, sy * 18.6, 4.8, 2.5, STEEL, sx + sy) for sx in (-1, 1) for sy in (-1, 1)], 'box')
# the Institute's great wheel, that turns behind the tree (drawn some four times as large), and the smaller one it drives
def arc(r, a0, a1, n): return [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def windows(n, r0, r1, half): return [(arc(r1, i / n * 2 * math.pi + half / r1, (i + 1) / n * 2 * math.pi - half / r1, 12) + arc(r0, (i + 1) / n * 2 * math.pi - half / r0, i / n * 2 * math.pi + half / r0, 8), None) for i in range(n)]
w = [slab('wg', teeth(44, 91, 100), -7, 3, IRON, 1.0, segs=2, holes=windows(6, 34, 74, 7.5)), turn('w1', [(74, 2), (89, 2), (89, 5.6), (87, 7.4), (77, 7.4), (74, 5)], STEEL, 88), turn('w2', [(79.5, 7), (83.5, 7), (83.5, 9), (79.5, 9)], BRASS, 88), turn('w3', [(21, 2), (34, 2), (34, 6), (32, 8.4), (24, 8.4), (21, 6)], STEEL, 56), slab('w4', teeth(20, 20, 24.4), 3, 11, BRASS, 0.7), turn('w5', [(0, 9), (15, 9), (15, 14), (12.6, 16.4), (0, 16.4)], IRON, 40), nut('w6', 0, 0, 7.4, 16, 21, STEEL, 0.3)]
for i in range(6):
    a = i / 6 * 2 * math.pi; R = RZ(a); g = [slab('wr', [(32, -2.4), (76, -3.4), (76, 3.4), (32, 2.4)], 2.4, 6.4, STEEL, 1.0)] + [turn('wb', [(0, 0), (2.2, 0), (1.9, 1.3), (0, 2.1)], BRASS, 10, T(x, y, 2.9)) for x, y in ((38, 5.2), (38, -5.2), (71, 6.4), (71, -6.4))]
    for o in g: xform(o, R); w.append(o)
for i in range(24): a = (i + 0.5) / 24 * 2 * math.pi; w.append(turn('wc', [(0, 0), (1.9, 0), (1.7, 1.1), (0, 1.9)], IRON if i % 4 else BRASS, 9, T(86.4 * math.cos(a), 86.4 * math.sin(a), 6.6)))
P(w, 'wheel')
w = [slab('pg', teeth(24, 84, 100), -7, 3, STEEL, 1.4, segs=2, holes=[(circ(13, 28, 50 * math.cos(i / 5 * 2 * math.pi), 50 * math.sin(i / 5 * 2 * math.pi)), None) for i in range(5)]), turn('p1', [(70, 2), (81, 2), (81, 6), (78.6, 8), (72, 8), (70, 6)], IRON, 72), turn('p2', [(0, 2), (27, 2), (27, 9), (23, 12.5), (0, 12.5)], BRASS, 44), turn('p3', [(16, 12), (20, 12), (20, 15), (16, 15)], STEEL, 40), nut('p4', 0, 0, 10, 12, 18, STEEL)]
for i in range(5): x, y = 50 * math.cos(i / 5 * 2 * math.pi), 50 * math.sin(i / 5 * 2 * math.pi); w.append(turn('p5', [(13, 2), (17, 2), (17, 4.6), (15.6, 6), (13.8, 5.6), (13, 4)], BRASS, 30, T(x, y, 0)))
P(w, 'pinion')
finish_ui(objs, 'tree', 1024, ss=1 if os.environ.get('QUICK') else 2, fam=22, levels=8, sat=0.98, gain=1.28, density={'frame': 1.0, 'bulb': 1.0, 'claw': 1.0, 'pipe': 1.4, 'core': 0.2, 'union': 1.2, 'elbow': 1.1, 'eye': 0.6, 'link': 1.8, 'lock': 1.3, 'shackle': 1.3, 'medal': 0.95, 'beam': 0.9, 'lip': 0.9, 'box': 0.85, 'wheel': 0.7, 'pinion': 0.6})
