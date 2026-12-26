"""
THE FIELD PROJECTOR (round 45; src/ui/map): the survey's old portable screen, carried by two rubber grips. A black tube laid
flat in a steel hood with a lens at each corner, which throw the level up over the glass; under it, in the near rail, the
levels' keys, the one that brings the unit back, the one that lays the walls flat, and a knob to come closer. Millimetres,
x right, y away from the unit, z up; it lies tilted back, so it is seen (and was rendered) from E below its own front.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from platekit import *
reset(12); studio(int(os.environ.get('SPP', 8)), key=3.9); K = KIT; E_ = 0.5
W, H = 312, 218; SX, SY, SW, SH = 0, 14, 252, 156; RY_ = -88; LK = [-44 + i * 22 for i in range(5)]; HX, FX, NX = -96, 96, 133
LEG0 = pm('leg0', 0x9b988c, rough=0.3, grime=0.45, mottle=0.08, coat=0.6); LEG1 = pm('leg1', 0xd2bd98, rough=0.3, grime=0.5, mottle=0.08, glow=0.10)
FACE = K('enamel', 'face', base=0x6f7779, chips=0.7, wear=0.8, wear_w=1.4, pebble=0.14, streak=0.3); BODY = K('gun', 'body', wear=0.8); BLK = pm('blk', 0x17171a, rough=0.6, grime=0.0, mottle=0.1); RED = pm('redp', 0xb03022, rough=0.6, grime=0.0, mottle=0.1); YEL = pm('yelp', 0xc4a04a, rough=0.6, grime=0.3, mottle=0.2, chips=0.6)
B = []
def P(*o):
    for q in o: B.append(q)
def grab(fn, *a, **k): n = set(bpy.context.scene.objects); fn(*a, **k); P(*[o for o in bpy.context.scene.objects if o not in n and o.type == 'MESH'])
P(pl(chamfer(W + 5, H + 5, 24), -38, -18, BODY, 3.0)); P(pl(chamfer(W + 2, H + 2, 23), -18.4, -16, K.rubber, 0.4))
P(pl(chamfer(W, H, 22), -16.6, 0, FACE, 2.0, [(chamfer(SW + 16, SH + 16, 14, SX, SY), None), (chamfer(116, 24, 3, 0, RY_), -7), (chamfer(26, 24, 3, HX, RY_), -7), (chamfer(26, 24, 3, FX, RY_), -7)]))
# the hood: steel, rubber sloping in, the black glass
P(frame(SW + 24, SH + 24, 17, 7.5, SX, SY, -3, 4.6, K.steel, 2.0)); P(frame(SW + 13, SH + 13, 12, 6.9, SX, SY, -13, 2.6, K.rubber, 3.0)); P(num(slab('gl', rect(SW + 6, SH + 6, SX, SY), -14, -12, K.crt)))
for x in (-100, -50, 0, 50, 100):
    for s in (-1, 1): P(scr(x, SY + s * (SH / 2 + 8.2), 4.6, 2.4, K.steel))
for y in (-34, 20, 70):
    for s in (-1, 1): P(scr(s * (SW / 2 + 8.2), y, 4.6, 2.4, K.steel))
# the four that throw the picture up: a brass turret, a deep lens
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = sx * (SW / 2 + 5.5), SY + sy * (SH / 2 + 5.5)
        P(cyl(x, y, 0, [(0, 0), (12.5, 0), (12.5, 5), (11.5, 6.4), (0, 6.4)], K.gun, 8, 0.8)); P(cyl(x, y, 6, [(0, 0), (9.6, 0), (9.6, 4.6), (8.2, 6.2), (7.0, 6.2), (6.4, 3.0), (0, 3.0)], K.brass, 32)); P(cyl(x, y, 6, [(0, 3.2), (6.2, 3.2), (4.8, 4.8), (0, 5.8)], pm('lens%d%d' % (sx, sy), 0x9fdcec, rough=0.06, grime=0.2, mottle=0.0, coat=1.0, glow=0.45), 24))
        for a in range(4): t = a * math.pi / 2 + 0.785; P(scr(x + math.cos(t) * 11, y + math.sin(t) * 11, 5.4, 1.3, K.steel))
# the cheeks: cooling slots, printed plates
for s in (-1, 1): grab(vent, s * 147.5, 12, 9, 62, 11, -4, FACE); P(frame(13.5, 70, 4, 1.4, s * 147.5, 12, -1.5, 1.2, K.gun, 0.5))
# the near rail: the keys' trays, the knob's collar, a hatch, plates and print
for x, w in ((0, 116), (HX, 26), (FX, 26)): P(num(slab('t', chamfer(w + 1, 25, 3, x, RY_), -9, -6.8, K.void))); P(frame(w + 4, 28, 4.5, 2.2, x, RY_, -2, 1.8, K.gun, 0.8))
for i in range(4): P(num(slab('tb', rect(1.6, 24, LK[i] + 11, RY_), -7, -1.0, K.gun, 0.3)))
P(cyl(NX, RY_, 0, [(0, 0), (13.4, 0), (13.4, 1.6), (12, 2.6), (0, 2.6)], K.steel, 40, 0.3)); ik = nid()
for i in range(11): a = math.pi * (1.25 - i * 0.15); P(ink(NX + math.cos(a) * 14.6, RY_ + math.sin(a) * 14.6, NX + math.cos(a) * (17.4 if i % 5 == 0 else 16.4), RY_ + math.sin(a) * (17.4 if i % 5 == 0 else 16.4), 0.7, 0.03, BLK, ik))
P(tag(-133, RY_ + 1, 24, 15, 0, 3, seed=4)); P(tag(70, RY_ + 5, 18, 9, 0, 1, seed=8, bar=False)); P(cyl(-70, RY_, 0, [(0, 0), (4.6, 0), (4.6, 1.4), (3.7, 2.6), (0, 2.6)], K.chrome, 24)); P(cyl(-70, RY_, 2.4, [(0, 0), (3, 0), (2.2, 1.6), (0, 2.2)], pm('jw', 0x7ad0e4, rough=0.1, glow=0.35, grime=0.1, coat=1.0), 20))
for x in (-152, 152):
    for y in (-60, -108, 98): P(scr(math.copysign(min(abs(x), 150 if abs(y) < 90 else 128), x), max(-101.5, min(101.5, y)), 0, 2.8, K.brass))
# rubber over the corners, and the two grips: a bar in sleeves on steel brackets
for sx in (-1, 1):
    for sy in (-1, 1):
        o = [(W / 2 + 4, H / 2 - 42), (W / 2 + 4, H / 2 - 20), (W / 2 - 20, H / 2 + 4), (W / 2 - 46, H / 2 + 4), (W / 2 - 38, H / 2 - 5), (W / 2 - 23, H / 2 - 5), (W / 2 - 5, H / 2 - 23), (W / 2 - 5, H / 2 - 35)]; o = [(x * sx, y * sy) for x, y in o]; o = o if sx * sy > 0 else o[::-1]; P(pl(o, -40, 4.4, K.rubber, 3.0, segs=3))
    s = sx; g = tube('grip', [(s * 150, 58, -20), (s * 168, 56, -20), (s * 178, 44, -20), (s * 180, 12, -20), (s * 178, -24, -20), (s * 168, -36, -20), (s * 150, -38, -20)], 5.2, K.steel, 60, 16); P(num(g)); r_ = tube('rub', [(s * 178.6, 40, -20), (s * 180, 12, -20), (s * 178.6, -20, -20)], 8.2, K('rubber', 'gr%d' % s, rib=('y', 3.6, 0.6)), 30, 18); P(num(r_))
    for y in (57, -37): P(pl(chamfer(16, 18, 3, s * 158, y), -30, -9, K.gun, 1.4)); P(scr(s * 158, y, -9, 2.8, K.steel))
B = [o for o in B if o is not None]
def key(leg, w=18.6): b = pl(chamfer(w, w, 2.8), -7, 3.4, K.bake, 1.6, [(chamfer(w - 3.2, w - 3.2, 2), 2.2)]); t = pl(chamfer(w - 3.6, w - 3.6, 1.9), 0, 3.0, leg, 0.8); return [b, t]
k0 = key(LEG0); k1 = key(LEG1)
for o in k0: xform(o, T(LK[0], RY_, 0))
for o in k1: xform(o, T(LK[1], RY_, 0))
for x in LK[2:] + [HX, FX]:
    for o in key(LEG0): xform(o, T(x, RY_, 0)); o.visible_camera = False
kn = [cyl(NX, RY_, 2.6, [(0, 0), (10.4, 0), (10.4, 1.4), (9.2, 2.2), (8.8, 9.4), (8, 10.2), (0, 10.2)], K.bake, 40), cyl(NX, RY_, 12.6, [(0, 0), (6.8, 0), (6.8, 0.6), (6.2, 1.0), (0, 1.0)], K.steel, 36)]; i_ = nid()
for i in range(14): a = i / 14 * 2 * math.pi; t = box('th', (NX + math.cos(a) * 9.2, RY_ + math.sin(a) * 9.2, 8), (1.6, 1.6, 7.6), None, 0.4); kn.append(num(give(shade(t, 0.5), K.bake), i=i_))
kn.append(num(slab('mk', rect(1.4, 6.4, NX, RY_ + 4.4), 13.2, 14.2, pm('mk', 0xe8e0cc, rough=0.5, grime=0.2, glow=0.1), 0.2)))
project('map', [('case', B, None, 72), ('key0', k0, (LK[0], RY_, 0), 20), ('key1', k1, (LK[1], RY_, 0), 20), ('knob', kn, (NX, RY_, 0), 22)], e=-E_, k=float(os.environ.get('PXK', 2.0)), width=760)
