"""
THE WRIST TERMINAL (round 45; src/ui/bandos): what a rich institute issues to its units. A grey enamel case on rubber
corners, a big tube in a steel hood, and under the tube, in one tray cut into the case, the page keys and the lamp's key.
A thumb wheel lies in the right cheek, a speaker in the left. Millimetres, x right, y up, z to the eyes, the face at 0.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from platekit import *
import blkit as _bk
reset(12); studio(int(os.environ.get('SPP', 10))); K = KIT
W, H = 186, 142; SX, SY, SW, SH = 0, 15, 138, 83; KY = -53.5; KX = [-77 + i * 20 for i in range(7)]; LX = 77; WX, WY = 83.5, 15
LEG0 = pm('leg0', 0x9b988c, rough=0.3, grime=0.45, mottle=0.08, coat=0.6); LEG1 = pm('leg1', 0xd2bd98, rough=0.3, grime=0.5, mottle=0.08, glow=0.10)
FACE = K('enamel', 'face', base=0x6f7779, chips=0.6, wear=0.75, wear_w=1.0, pebble=0.14, streak=0.25); BODY = K('gun', 'body', wear=0.8); BLK = pm('blk', 0x17171a, rough=0.6, grime=0.0, mottle=0.1); RED = pm('redp', 0xb03022, rough=0.6, grime=0.0, mottle=0.1)
case = []
def P(*o):
    for q in o: case.append(q)
def grab(fn, *a, **k):
    """whatever fn builds goes to the case"""
    n = set(bpy.context.scene.objects); fn(*a, **k); P(*[o for o in bpy.context.scene.objects if o not in n and o.type == 'MESH'])
# the shell: a machined back half, a seam, the face half with everything cut into it
P(pl(chamfer(W + 4, H + 4, 17), -34, -15, BODY, 2.6)); P(pl(chamfer(W + 1, H + 1, 16), -15.4, -13.6, K.rubber, 0.3))
P(pl(chamfer(W, H, 15.5), -14, 0, FACE, 1.7, [(chamfer(SW + 12, SH + 12, 8, SX, SY), None), (chamfer(146, 23, 3, -17, KY), -6.5), (chamfer(23, 23, 3, LX, KY), -6.5), (chamfer(12, 42, 3, WX, WY), -9), (chamfer(11, 40, 3, -WX, WY), -3)]))
# the tube's hood: steel, then rubber sloping in to the glass
P(frame(SW + 19, SH + 19, 11, 5.5, SX, SY, -3, 3.4, K.steel, 1.5)); P(frame(SW + 11, SH + 11, 9, 5.8, SX, SY, -11, 1.6, K.rubber, 2.4)); P(num(slab('bk', rect(SW + 6, SH + 6, SX, SY), -14, -12, K.void)))
for sx in (-1, 1):
    for sy in (-1, 1): P(scr(sx * (SW + 9) / 2, SY + sy * (SH + 9) / 2, 3.4, 2.1, K.steel))
# the keys' tray
P(num(slab('t0', chamfer(148, 25, 3, -17, KY), -8, -6.2, K.void))); P(num(slab('t1', chamfer(25, 25, 3, LX, KY), -8, -6.2, K.void)))
P(frame(149, 26, 4.5, 2.0, -17, KY, -2, 1.6, K.gun, 0.8)); P(frame(26, 26, 4.5, 2.0, LX, KY, -2, 1.6, K.gun, 0.8))
for i in range(6): P(num(slab('tb', rect(1.4, 23, KX[i] + 10, KY), -7, -1.2, K.gun, 0.3)))
# rubber over the corners, held by a brass screw each
for sx in (-1, 1):
    for sy in (-1, 1):
        o = [(W / 2 + 3, H / 2 - 30), (W / 2 + 3, H / 2 - 13), (W / 2 - 14, H / 2 + 3), (W / 2 - 32, H / 2 + 3), (W / 2 - 26, H / 2 - 4), (W / 2 - 16.5, H / 2 - 4), (W / 2 - 4, H / 2 - 16.5), (W / 2 - 4, H / 2 - 24)]; o = [(x * sx, y * sy) for x, y in o]; o = o if sx * sy > 0 else o[::-1]
        P(pl(o, -36, 3.2, K.rubber, 2.4, segs=3)); P(scr(sx * (W / 2 - 9.5), sy * (H / 2 - 9.5), 0.2, 2.6, K.brass))
# the left cheek: a speaker behind slots, a lamp for alarms over it; the right: the wheel's well
grab(vent, -WX, WY - 1, 8.5, 34, 7, -3, FACE); P(frame(12.5, 42, 3.4, 1.2, -WX, WY, -1.5, 0.9, K.gun, 0.4)); P(frame(13.5, 44, 3.6, 1.6, WX, WY, -2, 1.4, K.steel, 0.6)); P(num(slab('ww', chamfer(13, 43, 3, WX, WY), -11, -8.8, K.void)))
P(cyl(-WX, 46, 0, [(0, 0), (4.6, 0), (4.6, 1.2), (3.8, 2.4), (3.1, 2.4), (3.1, 0.6), (0, 0.6)], K.chrome, 24)); P(cyl(WX, 46, 0, [(0, 0), (4.0, 0), (4.0, 1.4), (0, 1.4)], K.bake, 24)); P(cyl(WX, 46, 1.4, [(0, 0), (2.4, 0), (2.4, 0.5), (0, 0.5)], K.crt, 20))
# print: an inventory tag, engraved ticks by the wheel, a line round the tray
P(tag(-WX, -22, 13, 11, 0, 2, seed=5)); ik = nid()
for j in range(9): P(ink(WX + (-9.2 if j % 4 else -10), WY - 18 + j * 4.5, WX - 7.6, WY - 18 + j * 4.5, 0.55, 0.02, BLK, ik))
P(ink(-60, 67.4, -20, 67.4, 0.7, 0.02, BLK, ik)); P(ink(20, 67.4, 60, 67.4, 0.7, 0.02, BLK, ik)); P(tag(WX, -22, 12, 8, 0, 1, seed=9, bar=False))
for x in (-46, -15, 15, 46): P(scr(x, -67.2, 0, 1.7, K.steel))
case = [o for o in case if o is not None]
# lugs and the cuff it is strapped to the arm with
strap = []
def arc(x0, x1, r, a0, a1, m, th=3.0, cz=-64, n=40, ry=1.0):
    vs = []; fs = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        for (q, x) in ((r, x0), (r, x1), (r - th, x1), (r - th, x0)): vs.append((x, math.sin(a) * q * ry, cz + math.cos(a) * q))
    for i in range(n):
        for j in range(4): a, b = i * 4 + j, i * 4 + (j + 1) % 4; fs.append((a, b, b + 4, a + 4))
    o = _bk.obj('arc', vs, fs + [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]); recalc(o); bevel_mod(o, 0.8, 2, 0.6); shade(o, 0.6); give(o, m); return num(o)
S_ = strap.append
for s in (-1, 1):
    x0, x1 = (92, 132) if s > 0 else (-132, -92); S_(arc(x0, x1, 52, -1.9, 1.9, K.rubber, 4)); S_(arc(x0 + 5, x1 - 5, 54.6, -1.9, 1.9, K.web, 2.4))
    for q in (x0 + 7.4, x1 - 7.4): S_(arc(q - 0.5, q + 0.5, 55.1, -1.9, 1.9, K.bone, 0.6, n=60))
    # the steel lug the case bolts to, and the buckle
    L = slab('lg', chamfer(20, 78, 4, s * 99, 0), -20, -13, K.steel, 1.4); S_(num(L)); [S_(scr(s * 101, y, -13, 3.0, K.gun)) for y in (-30, 30)]; bx = s * 119; S_(frame(18, 34, 4, 3.2, bx, 6, -13.5, -8.5, K.steel, 1.2)); S_(num(slab('pn', rect(15, 3, bx, 6), -10, -7.4, K.brass, 0.8)))
    S_(arc(s * 119 - 10, s * 119 + 10, 57, 0.72, 0.94, K.leather, 3.4, n=10))
# a page key: out, and lit from behind (its pivot at the middle of its face)
def key(leg):
    b = pl(chamfer(17.4, 17.4, 2.6), -7, 3, K.bake, 1.5, [(chamfer(14.4, 14.4, 2), 1.9)]); t = pl(chamfer(14, 14, 1.9), 0, 2.6, leg, 0.8); return [b, t]
k0 = key(LEG0); k1 = key(LEG1)
for o in k0: xform(o, T(KX[0], KY, 0))
for o in k1: xform(o, T(LX, KY, 0))
for x in KX[1:]:
    for o in key(LEG0): xform(o, T(x, KY, 0)); o.name = 'ghost'; o.visible_camera = False
# the wheel, knurled, lying across its well
wl = turn('wheel', [(0, -4), (15.6, -4), (17, -3), (17, 3), (15.6, 4), (0, 4)], K.rubber, 48); xform(wl, RY(math.pi / 2)); teeth = []
for i in range(30): a = i / 30 * 2 * math.pi; t = box('th', (0, 17.1 * math.cos(a), 17.1 * math.sin(a)), (7.4, 1.7, 1.7), RX(a) if False else None); teeth.append(give(shade(t, 0.5), K.steel))
wh = [num(wl)] + teeth; i_ = nid(); [num(t, i=i_) for t in teeth]
for o in wh: xform(o, T(WX, WY, -13.5))
ghosts = [o for o in bpy.context.scene.objects if o.name.startswith('ghost')]
project('watch', [('case', case, None, 72), ('strap', strap, None, 48), ('key0', k0, (KX[0], KY, 0), 20), ('key1', k1, (LX, KY, 0), 20), ('wheel', wh, (WX, WY, -13.5), 20)], e=0.24, k=float(os.environ.get('PXK', 3.0)), width=640)
