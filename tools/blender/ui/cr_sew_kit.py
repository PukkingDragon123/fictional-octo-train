"""
THREADING AND STITCHING (round 47, src/craft/tables/games): the cloth on the machine, the reading glass with a needle's eye
ten times its size in it, and the beat wheel: a steel-cased gauge whose brass teeth come round to a red pointer, one for
every stitch, with the bobbin that runs out in its middle. mm; each part round its own working point.
"""
from crkit import *
reset(4)
G = Model(); A = G.add
STEEL = km('steel', 0x98a2a8, 0xf0f6f8, chips=0.7, blotch=0.2, scratch=0.6, grime=0.5, rust=0.12, surf='steel')
CHROME = km('chrome', 0xb6bfc4, 0xffffff, chips=0.6, blotch=0.24, scratch=0.45, grime=0.55, rust=0.05, surf='steel', light=0.3)
NEEDLE = km('needle', 0xaab4ba, 0xffffff, chips=0.4, blotch=0.3, scratch=0.7, grime=0.5, rust=0.05, surf='steel', light=0.5)
BRASS = km('brass', 0xb08a48, 0xf4dc9c, chips=0.6, blotch=0.22, scratch=0.45, grime=0.6, surf='steel')
ENAM = km('enam', 0x55616a, 0xb4bec4, chips=0.6, chip_w=2, blotch=0.18, scratch=0.35, grime=0.6, rust=0.14, surf='paint')
FACE = km('face', 0xe6dfcc, 0xffffff, chips=0.12, blotch=0.12, scratch=0.12, grime=0.35, surf='paint', light=0.06)
INK = km('ink', 0x1d1b1a, None, blotch=0.05, scratch=0, grime=0, light=0)
DARK = km('dark', 0x3a3d42, 0x6a7078, chips=0.2, blotch=0.25, scratch=0.2, grime=0.6, light=0.1)
RED = km('red', 0xa5281e, 0xf0a090, chips=0.35, blotch=0.12, grime=0.3, surf='paint')
WEAVE = woven('weave', 0xd6d0c4)
BACK = woven('back', 0xa39d92)
YARN = km('yarn', 0xc6c0b4, None, blotch=0.12, scratch=0, grime=0.45, rib=('z', 3.0, 0.45), surf='cloth', light=0.2)
EBON = km('ebon', 0x2a2320, 0x7a6450, chips=0.4, blotch=0.2, grime=0.4, surf='wood')
# the cloth: the seam runs along z on x = 0; two layers, the under one paler and a little wider, frayed edges, soft folds
rng = np.random.RandomState(7)
def sheet(w0, w1, L, y, m, fray, fold, nx=38, nz=90):
    rows = []
    for j in range(nz + 1):
        z = -L / 2 + L * j / nz; r = []
        for i in range(nx + 1):
            x = w0 + (w1 - w0) * i / nx; e = 0
            if i in (0, nx): e = math.sin(j * 1.9) * fray + rng.randn() * fray * 0.5
            f = math.exp(-((x) / 26) ** 2); lift = (1 - f) * (math.sin(z * 0.021 + x * 0.03) * fold + math.sin(x * 0.055 - z * 0.012) * fold * 0.8 + fold * 0.9)
            r.append((x + e, y + max(0, lift), z))
        rows.append(r)
    o = grid_mesh(uid('sh'), rows); shade(o, 1.2); give(o, m); return o
top_, und = sheet(-150, 88, 560, 2.6, WEAVE, 1.6, 5.0), sheet(-164, 100, 580, 0.8, BACK, 1.6, 4.0)
A('cloth', top_, und)
# the turned edge along the seam's right side, held with pins at its ends
A('hem', *[o for o in [sweep(uid('hm'), None, lambda t: [(-9, -0.8), (9, -0.8), (9, 0.6), (7, 1.6), (-7, 1.6), (-9, 0.6)], path=[np.array((0, 0, z), float) for z in np.linspace(-272, 272, 40)], up=(0, 1, 0), caps=True)]]); shade(G.P['hem'][0], 0.8); give(G.P['hem'][0], WEAVE)
A('pin', rod((-26, 0, 0), (14, 1.2, 0), 0.8, CHROME, 8), ly([(0, -4), (3.4, -2.2), (4, 0), (3.4, 2.2), (0, 4)], RED, (-27, 0.4, 0), 14))
# ---------------------------------------------------------------- the reading glass: a brass ring on a steel arm, its field behind
A('glass', tn([(56, -7), (62, -7), (65, -4), (65, 4), (62, 8), (56, 8), (54, 5), (54, -4), (56, -7)], BRASS, segs=64), *[bx((math.cos(a) * 64.8, math.sin(a) * 64.8, 0), (2.4, 3, 9), BRASS, 0.8, RZ(a)) for a in np.linspace(0, 6.283, 49)[:-1]], rod((-60, -40, 0), (-78, -52, 0), 9, STEEL, 18), rod((-74, -49, 0), (-150, -100, 0), 10.5, EBON, 18, 13, b=2), rod((-74, -49, 0), (-84, -56, 0), 12.4, BRASS, 20, b=1.4), rod((-146, -97, 0), (-154, -102.6, 0), 14.4, BRASS, 20, b=1.4), scr((60.2, 0, 7), 2.4, STEEL))
A('field', tn([(0, -34), (57, -34), (57, -36), (0, -36)], FACE, segs=48))
A('glint', sl([(-40, 14), (-30, 30), (-17, 41), (-13, 36), (-25, 26), (-34, 11)], 6, 6.6, FACE, 0), sl([(-43, 2), (-41.6, 9), (-36, 7), (-37, 1)], 6, 6.6, FACE, 0))
# the needle's eye, end on: a steel blade 26 wide with a slot 11 x 34 through it, the long groove above
def nd():
    o = slab(uid('nd'), [(-13, -64), (-11, -78), (-5, -96), (0, -104), (5, -96), (11, -78), (13, -64), (13, 30), (15, 60), (15, 120), (-15, 120), (-15, 60), (-13, 30)], -11, 11, NEEDLE, 6.4, segs=5, holes=[([(math.cos(a) * 6.4, math.sin(a) * 6.4 + (12 if math.sin(a) > 0 else -12)) for a in np.linspace(0, 6.283, 29)[:-1]], None), (rect(7, 90, 0, 72), 6)]); return o
A('bigeye', nd())
# ---------------------------------------------------------------- the beat wheel
A('beat', tn([(0, -14), (76, -14), (80, -10), (80, 4), (76, 9), (70, 10), (68, 6), (68, 0), (0, 0)], ENAM, segs=60), tn([(66, 4), (66, 10), (70, 13), (75, 11), (77, 6), (77, 4)], BRASS, segs=60), tn([(0, 0.6), (67, 0.6), (67, 0)], FACE, segs=48), *[bx((math.sin(a) * 59, math.cos(a) * 59, 1), (2.6 if i % 4 == 0 else 1.5, 9 if i % 4 == 0 else 6, 0.8), INK, 0, RZ(-a)) for i, a in enumerate(np.linspace(0, 6.283, 33)[:-1])], *[scr((math.cos(a) * 73, math.sin(a) * 73, 9), 3, STEEL, a) for a in (0.6, 2.54, 3.74, 5.68)], sl(chamfer(74, 26, 6, 0, -86), -12, 5, ENAM, 2), *[scr((sx * 27, -88, 5), 3.8, STEEL, sx) for sx in (-1, 1)])
teeth = []; NT = 8
for i in range(NT):
    a = i / NT * 2 * math.pi
    for da, r in ((-0.30, 40), (-0.12, 41), (-0.075, 52), (0.075, 52), (0.12, 41), (0.30, 40)): teeth.append((math.sin(a + da) * r, math.cos(a + da) * r))
A('beat_wheel', sl(teeth[::-1], 3, 9, BRASS, 1.0, holes=[(circ(26, 30), None)] + [(circ(3.6, 12, math.sin(a) * 33, math.cos(a) * 33), None) for a in (np.arange(NT) + 0.5) / NT * 6.283]), tn([(26, 3), (26, 10.4), (29, 10.4), (30.4, 9), (30.4, 3)], STEEL, segs=40))
A('beat_yarn', tn([(8, 5), (24, 5), (24, 12), (22, 14), (8, 14)], YARN, segs=34))
A('beat_hub', tn([(0, 4), (26, 4), (26, 6), (8, 6)], CHROME, segs=34), tn([(0, 17), (6, 17), (8.4, 15), (8.4, 6), (0, 6)], CHROME, segs=20), tn([(0, 17.4), (3, 17.4), (3, 17), (0, 17)], INK, segs=10))
A('beat_pointer', sl([(-9, 14), (9, 14), (10, 8), (0, -16), (-10, 8)], 12, 17, RED, 1.6), tn([(0, 21), (4, 21), (5.4, 19), (5.4, 16), (0, 16)], BRASS, (0, 7, 0), 16))
G.done('cr_sew_kit', 2048, density={'cloth': 1.0, 'hem': 1.0, 'pin': 1.6, 'glass': 1.0, 'field': 0.7, 'glint': 0.5, 'bigeye': 1.1, 'beat': 1.0, 'beat_wheel': 1.3, 'beat_yarn': 1.2, 'beat_hub': 1.2, 'beat_pointer': 1.4})
