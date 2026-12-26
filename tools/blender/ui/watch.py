"""
THE WRIST UNIT, MI-7 (src/ui/watch): an olive enamel field instrument strapped to the left forearm. Front view in mm,
x right, y up, z to the eyes, the face plate at z = 0. The moving parts are their own meshes, each modelled round its
own pivot at the origin: src/ui/watch/layout.ts says where they go.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
reset(12)

OLIVE = mat('olive', 0x6d7a3e, 0xb9b28a, chips=0.55, chip_w=1.0, blotch=0.2, scratch=0.35, grime=0.6, ao=6, rust=0.22, streak=0.3, two=0x5c6a36)
OLIVE2 = mat('olive2', 0x545f30, 0xa9a27c, chips=0.6, chip_w=0.8, blotch=0.2, scratch=0.3, grime=0.6, ao=5, rust=0.25, streak=0.25)
DARK = mat('dark', 0x2e3129, 0x8d9084, chips=0.55, chip_w=0.7, blotch=0.15, scratch=0.25, grime=0.5, ao=4)
BLACK = mat('black', 0x1c1d1a, 0x5c5f58, chips=0.35, chip_w=0.6, blotch=0.1, scratch=0.12, grime=0.35, ao=4)
BRASS = mat('brass', 0xc08a34, 0xf2d47e, chips=0.7, chip_w=0.8, blotch=0.22, scratch=0.4, grime=0.65, grime_c=0x2a1606, ao=4, light=0.42, surf='steel')
STEEL = mat('steel', 0x8f989a, 0xdfe6e4, chips=0.6, chip_w=0.7, blotch=0.18, scratch=0.45, grime=0.6, ao=4, rust=0.15, light=0.42, surf='steel')
YELLOW = mat('yellow', 0xe0a520, 0x8a8576, chips=0.55, chip_w=0.8, blotch=0.12, scratch=0.3, grime=0.5, ao=4)
RED = mat('red', 0xb02c1c, 0xe6a08a, chips=0.4, chip_w=0.7, blotch=0.12, scratch=0.2, grime=0.5, ao=3)
BONE = mat('bone', 0xd9cfae, 0xf6efd8, chips=0.3, chip_w=0.6, blotch=0.16, scratch=0.2, grime=0.55, ao=3)
LEATHER = mat('leather', 0x6e4424, 0xa87646, chips=0.6, chip_w=1.4, blotch=0.3, scratch=0.35, grime=0.7, grime_c=0x140a04, ao=5, surf='leather')
WEB = mat('web', 0x8a7f4e, 0xb8ad7c, chips=0.35, chip_w=1.0, blotch=0.2, scratch=0.0, grime=0.6, ao=4, weave=(2.2, 0.35), surf='cloth')
THREAD = mat('thread', 0xe6d8a4, None, chips=0, blotch=0.1, scratch=0, grime=0.4, ao=2)
RUBBER = mat('rubber', 0x26241f, 0x4a463c, chips=0.25, chip_w=0.8, blotch=0.1, scratch=0.05, grime=0.3, ao=4, surf='rubber')
RCAB = mat('rcab', 0xa83020, 0xd8705a, chips=0.2, chip_w=0.5, blotch=0.12, scratch=0, grime=0.4, ao=3, rib=('x', 1.6, 0.3))
YCAB = mat('ycab', 0xd8a024, 0xf4d880, chips=0.2, chip_w=0.5, blotch=0.12, scratch=0, grime=0.4, ao=3)

objs = []
def P(ob): objs.append(ob); return ob

# ------------------------------------------------------------------------------------------------ the case
SW, SH, SY = 116, 84, 4          # the tube's window and its centre
body = [slab('b0', chamfer(202, 130, 15), -30, -9, OLIVE2, 1.6)]
KEYS = [(-79.5, 35.5 - i * 21) for i in range(4)] + [(79.5, 35.5 - i * 21) for i in range(3)]
wells = [(chamfer(28, 18.5, 2.5, x, y), -7.5) for x, y in KEYS]
wells += [(chamfer(26, 17, 2.5, 79.5, -27.5), -8)]                       # the lamp's rocker
wells += [(rect(64, 13.5, 0, 56.2), None)]                                # the drum's slot
wells += [(circ(8.6, 28, x, -52.5), -6) for x in (-24, 0, 24)]            # the needles
wells += [(circ(8.6, 28, 60.5, -52.5), -13)]                              # the gears' porthole
top = slab('b1', chamfer(194, 122, 13), -10, 0, OLIVE, 1.0, holes=[(chamfer(SW, SH, 7, 0, SY), None)] + wells)
body.append(top)
# a raised armour frame at the corners, screwed on
for sx in (-1, 1):
    for sy in (-1, 1):
        o = [(97, 61 - 24), (97, 61 - 13), (97 - 13, 61), (97 - 30, 61), (97 - 25, 56), (97 - 15, 56), (92, 61 - 15), (92, 61 - 19)]
        pts = [(sx * a, sy * b) for a, b in o]
        if sx * sy < 0: pts = pts[::-1]
        body.append(slab('cr', pts, -1, 2.2, YELLOW if sy < 0 else OLIVE2, 0.7))
        body.append(screw('sc', sx * 90.6, sy * 54.6, 0.4, 2.7, STEEL, 0.5 + sx + sy * 2))
# the bezel: a heavy cast frame stepped down to the glass, screws in its corners
bz = slab('bz', chamfer(SW + 15, SH + 15, 11, 0, SY), -3, 5.4, DARK, 1.6, holes=[(chamfer(SW + 1, SH + 1, 7.5, 0, SY), None)], segs=3)
body.append(bz)
body.append(slab('bz2', chamfer(SW + 6, SH + 6, 9, 0, SY), -9, 2.6, BLACK, 0.8, holes=[(chamfer(SW - 5, SH - 5, 7, 0, SY), None)]))
body.append(slab('bz3', chamfer(SW + 2, SH + 2, 9, 0, SY), -20, -8.5, BLACK, 0.0, holes=[(chamfer(SW - 3, SH - 3, 8, 0, SY), None)]))
for sx in (-1, 1):
    for sy in (-1, 1): body.append(screw('bs', sx * (SW / 2 + 1.6), SY + sy * (SH / 2 + 1.6), 4.4, 2.1, BRASS, sx * 0.7 + sy))
    # grab bars down the bezel's sides
    body.append(tube('gb', [(sx * 66.2, SY + 36, 2), (sx * 66.2, SY + 34, 8.5), (sx * 66.2, SY + 26, 10), (sx * 66.2, SY - 26, 10), (sx * 66.2, SY - 34, 8.5), (sx * 66.2, SY - 36, 2)], 1.5, STEEL, 40, 8))
# the visor over the drum
body.append(slab('vf', chamfer(74, 20, 4, 0, 56.2), -2, 4.2, BRASS, 1.2, holes=[(rect(62, 11.6, 0, 56.2), None)], segs=3))
for sx in (-1, 1): body.append(screw('vs', sx * 34, 56.2, 3.2, 2.0, STEEL, 0.9 * sx))
# the keys' rims and the rocker's plate
for x, y in KEYS: body.append(slab('kr', chamfer(29.5, 20, 3.2, x, y), -1.5, 1.8, DARK, 0.7, holes=[(chamfer(26, 16.5, 2.2, x, y), None)]))
body.append(slab('rk', chamfer(29.5, 20, 3.2, 79.5, -27.5), -1.5, 2.0, BRASS, 0.7, holes=[(chamfer(24, 14.6, 2, 79.5, -27.5), None)]))
# gauges and the porthole: turned brass rings, cream faces
for x in (-24, 0, 24):
    body.append(turn('gr', [(8.0, -1.5), (11.0, -1.5), (11.0, 1.6), (9.8, 3.0), (8.4, 2.6), (8.0, 0.4), (8.0, -1.5)], BRASS, 36, T(x, -52.5, 0)))
    body.append(turn('gf', [(0, -5.6), (8.4, -5.6)], BONE, 36, T(x, -52.5, 0)))
body.append(turn('pr', [(8.2, -1.5), (12.2, -1.5), (12.2, 2.0), (10.8, 3.8), (8.8, 3.2), (8.2, 0.4), (8.2, -1.5)], BRASS, 36, T(60.5, -52.5, 0)))
for i in range(6):
    a = i / 6 * 2 * math.pi + 0.3; body.append(screw('ps', 60.5 + math.cos(a) * 10.6, -52.5 + math.sin(a) * 10.6, 3.0, 0.95, STEEL, a))
body.append(turn('pf', [(0, -12.4), (8.6, -12.4)], DARK, 28, T(60.5, -52.5, 0)))
# the speaker's grille, bottom left: a punched plate with slots
slots = [(rect(16, 1.5, -62, -46.8 - i * 3.0), None) for i in range(5)]
body.append(slab('gl', chamfer(22, 18.5, 3, -62, -52.8), -1, 2.0, DARK, 0.7, holes=slots))
body.append(slab('gb2', rect(18, 16, -62, -52.8), -2, -0.4, BLACK))
for sx in (-1, 1): body.append(screw('gs', -62 + sx * 9.0, -60.0, 1.2, 1.3, STEEL, sx))
# rivets round the plate, a hazard strip along the foot in relief
for x in (-52, -40, 40, 52): body.append(screw('rv', x, 58.6 if abs(x) > 45 else 58.6, 0, 1.7, STEEL, x))
# the beacon's socket and the toggle's nut, top left and right
body.append(turn('bk', [(4.4, -1), (8.2, -1), (8.2, 1.6), (7.0, 2.8), (4.4, 2.8)], STEEL, 28, T(-62, 54.5, 0)))
body.append(turn('tk', [(0, -0.5), (6.2, -0.5), (6.2, 1.2), (4.4, 1.2), (4.4, 2.6), (2.8, 2.6), (2.8, 0.6), (0, 0.6)], STEEL, 6, T(62, 54.5, 0)))
# the crown's boss on the right side, the antenna's on the top
body.append(cyl('cb', (103, 6, -15), 10.5, 7, 28, bevel=1.0, axis='x')); give(body[-1], BRASS); shade(body[-1], 0.6)
body.append(cyl('cb2', (99, 6, -15), 14, 6, 8, bevel=1.0, axis='x')); give(body[-1], OLIVE2); shade(body[-1], 0.6)
body.append(turn('ab', [(0, 0), (5, 0), (5, 5), (3.4, 7), (0, 7)], BRASS, 8, M(T(84, 64, -16), RX(-math.pi / 2)))) 
# vents cut in the upper edge's flanks: louvres
for i in range(5):
    v = box('lv', (-88 + i * 5.2, 64.6, -20), (2.6, 3, 14), RZ(0.0), 0.6); give(v, DARK); shade(v, 0.5); body.append(v)
P(weld(body, 'case'))

# ------------------------------------------------------------------------------------------------ straps and cuffs
strap = []
def cuff(x0, x1, ry, rz, thick, m, n=40):
    rows = []
    for k in range(n + 1):
        a = k / n * 2 * math.pi
        rows.append(a)
    ob = lathe('cf', [(1, x0), (1 + 0.0, x0), (1, x1)], 8); delete(ob)
    prof = [(1.0, x0), (1.0, x1)]
    vs, fs = [], []
    ring = [(0, x0 + 1), (thick * 0.7, x0), (thick, x0 + 1.5), (thick, x1 - 1.5), (thick * 0.7, x1), (0, x1 - 1)]
    for k in range(n):
        a = k / n * 2 * math.pi
        for (t, x) in ring: vs.append((x, (ry + t) * math.cos(a), (rz + t) * math.sin(a) - 58))
    q = len(ring)
    for k in range(n):
        for j in range(q):
            fs.append((k * q + j, ((k + 1) % n) * q + j, ((k + 1) % n) * q + (j + 1) % q, k * q + (j + 1) % q))
    ob = obj('cf', vs, fs); recalc(ob); shade(ob, 0.7); give(ob, m); return ob
def stitches(x, ry, rz, step=0.075):
    out = []; a = -math.pi
    while a < math.pi:
        c, s = math.cos(a), math.sin(a)
        if s > -0.35:
            y, z = ry * c, rz * s - 58; d = box('st', (0, 0, 0), (1.0, 3.6, 1.0), None, 0.35); xform(d, M(T(x, y, z), RX(math.atan2(rz * c, -ry * s)))); give(d, THREAD); shade(d); out.append(d)
        a += step
    return out
RY, RZ_ = 43, 41
for (x0, x1) in ((-139, -104), (108, 138)):
    strap.append(cuff(x0, x1, RY, RZ_, 4.5, LEATHER))
    for x in (x0 + 3.4, x1 - 3.4): strap += stitches(x, RY + 4.7, RZ_ + 4.7)
    xm = (x0 + x1) / 2
    strap.append(cuff(xm - 8, xm + 8, RY + 4.4, RZ_ + 4.4, 2.0, WEB))
    # a steel buckle on the front of the webbing
    zz = RZ_ + 6.4 - 58
    strap.append(slab('bu', chamfer(26, 17, 3, xm, 6), zz - 1, zz + 3.2, STEEL, 0.9, holes=[(rect(17, 8.5, xm, 6), None)]))
    strap.append(tube('bp', [(xm, 14, zz + 2.4), (xm, 6, zz + 3.8), (xm, -2.6, zz + 2.4)], 1.0, BRASS, 10, 8))
    for y in (-14, -20, -26): strap.append(turn('ey', [(1.1, 0), (2.5, 0), (2.5, 0.9), (1.1, 0.9)], BRASS, 16, M(T(xm, y, 0), T(0, 0, (RZ_ + 6.5) * math.sqrt(max(0.05, 1 - (y / (RY + 6.5)) ** 2)) - 58), RX(-y / 60))))
# the plates that tie the case to the cuffs
for sx in (-1, 1):
    for y in (-26, 26): strap.append(slab('lk', chamfer(24, 15, 3, sx * 106, y), -26, -20, OLIVE2, 1.0)); strap.append(screw('lks', sx * 111, y, -20.4, 2.4, STEEL, y))
P(weld(strap, 'strap'))

# ------------------------------------------------------------------------------------------------ cables into the suit
cb = [tube('c1', [(-96, -34, -20), (-106, -40, -12), (-122, -36, -6), (-140, -24, -8), (-168, -10, -20)], 2.5, RCAB, 60, 10),
      tube('c2', [(-96, -44, -20), (-108, -52, -14), (-126, -50, -10), (-146, -38, -14), (-172, -26, -26)], 2.0, YCAB, 60, 10),
      tube('c3', [(-96, 40, -20), (-108, 50, -14), (-126, 48, -9), (-150, 34, -14), (-174, 20, -26)], 2.2, RUBBER, 60, 10)]
for y in (-34, -44, 40): c = cyl('pl', (-99, y, -20), 3.6, 9, 14, bevel=0.6, axis='x'); give(c, BRASS); shade(c, 0.6); cb.append(c)
P(weld(cb, 'cables'))

# ------------------------------------------------------------------------------------------------ the moving parts
# the crown (axis x): a deep-cut brass wheel with a black band
cr = lathe('cr', [(0, 0), (10.8, 0), (12.6, 1.4), (12.6, 11.6), (10.8, 13.4), (6.0, 13.4), (5.0, 12.2), (0, 12.2)], 72); xform(cr, RZ(-math.pi / 2))
def _kn(g):
    a = np.arctan2(g[:, 2], g[:, 1]); r = np.hypot(g[:, 1], g[:, 2]); k = np.where((r > 11.4) & (g[:, 0] > 1) & (g[:, 0] < 12), np.where(np.round(a / (2 * math.pi) * 72) % 3 == 0, 0.84, 1.0), 1.0); return k
g = get_co(cr); k = _kn(g); g[:, 1] *= k; g[:, 2] *= k; set_co(cr, g); shade(cr, 0.4); give(cr, BRASS)
band = lathe('crb', [(12.3, 5.6), (13.1, 5.8), (13.1, 7.8), (12.3, 8.0)], 36); xform(band, RZ(-math.pi / 2)); shade(band, 0.5); give(band, RED)
P(weld([cr, band], 'crown'))
# a page key: a chamfered cap, dished, with a dark well for its enamel picture
P(slab('key', chamfer(25, 15.6, 2.4), -8, 4.2, BONE, 1.1, holes=[(chamfer(20.4, 11.4, 1.6), 3.4)], segs=3))
# the lamp's rocker: a two-faced bar
rk = extrude('rocker', [(-11, 5.0), (0, 2.6), (11, 5.0), (11, -4), (-11, -4)], 13.4); xform(rk, M(T(0, -6.7, 0), np.eye(4))); bevel_mod(rk, 0.8, 2, 0.4)
g = get_co(rk); set_co(rk, g); shade(rk, 0.5); give(rk, RED); P(rk)
# the toggle and its boot
P(weld([turn('tb', [(0, 0), (3.0, 0), (2.6, 2.0), (1.7, 3.4), (1.7, 5), (0, 5)], RUBBER, 16), turn('ts', [(0, 3), (1.3, 3), (1.3, 11), (2.1, 12.5), (2.2, 14.4), (1.3, 15.8), (0, 16)], STEEL, 16)], 'toggle'))
# the needles: a red leaf on a brass hub
nd_ = slab('n1', [(-0.75, -2.4), (0.75, -2.4), (0.5, 4), (0, 7.4), (-0.5, 4)], 0, 0.7, RED); P(weld([nd_, turn('n2', [(0, 0), (1.7, 0), (1.7, 1.3), (1.0, 1.9), (0, 1.9)], BRASS, 16)], 'needle'))
# the works: three gears
def gear(name, r, teeth, m, h=1.6, spokes=4):
    pts = []
    for i in range(teeth):
        for f, rr in ((0.0, r - 1.0), (0.22, r + 0.35), (0.5, r + 0.35), (0.72, r - 1.0)):
            a = (i + f) / teeth * 2 * math.pi; pts.append((rr * math.cos(a), rr * math.sin(a)))
    hs = [(circ(r * 0.24, 10, math.cos(a) * r * 0.52, math.sin(a) * r * 0.52), None) for a in [i / spokes * 2 * math.pi for i in range(spokes)]]
    return weld([slab(name + 'a', pts, 0, h, m, 0.15, holes=hs), turn(name + 'b', [(0, h), (r * 0.2, h), (r * 0.2, h + 0.9), (0, h + 0.9)], STEEL, 12)], name)
P(gear('gear_a', 5.4, 16, BRASS)); P(gear('gear_b', 3.4, 10, STEEL)); P(gear('gear_c', 2.6, 8, BRASS, 1.4, 3))
# the beacon's cage (its glass is made in the game: it lights)
cg = [turn('cgr', [(5.0, 0), (6.4, 0), (6.4, 1.4), (5.0, 1.4)], BRASS, 24)]
for i in range(3):
    a = i / 3 * math.pi; c, s = math.cos(a), math.sin(a)
    cg.append(tube('cgw', [(c * 5.6, s * 5.6, 1), (c * 5.0, s * 5.0, 5), (c * 2.8, s * 2.8, 8), (0, 0, 8.9), (-c * 2.8, -s * 2.8, 8), (-c * 5.0, -s * 5.0, 5), (-c * 5.6, -s * 5.6, 1)], 0.5, STEEL, 24, 6))
P(weld(cg, 'cage'))
# the whip antenna on its spring
sp = [(math.cos(t * 6 * 2 * math.pi) * 2.0, t * 11, math.sin(t * 6 * 2 * math.pi) * 2.0) for t in np.linspace(0, 1, 90)]
aw = wire('aw', sp, 0.6, 6); shade(aw); give(aw, STEEL)
rod = turn('ar', [(0, 0), (0.9, 0), (0.5, 46), (0, 46)], STEEL, 8, M(T(0, 10, 0), RX(-math.pi / 2))); tip = turn('at', [(0, 0), (1.7, 0.6), (1.9, 2.4), (1.2, 4), (0, 4.4)], RED, 14, M(T(0, 55, 0), RX(-math.pi / 2)))
P(weld([aw, rod, tip], 'antenna'))

finish_ui(objs, 'watch', 1024, fam=16, levels=7, density={'strap': 0.72, 'cables': 0.8, 'antenna': 0.8, 'crown': 1.1, 'key': 1.25, 'rocker': 1.2, 'needle': 1.3, 'gear_a': 1.2, 'gear_b': 1.2, 'gear_c': 1.2, 'toggle': 1.1, 'cage': 1.0})
