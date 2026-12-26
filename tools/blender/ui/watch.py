"""
THE WRIST TERMINAL (round 45; src/ui/bandos): what a rich institute issues to its units. A grey enamel case on rubber
corners, a big tube in a steel hood, and under the tube, in one tray cut into the case, the page keys and the lamp's key.
A thumb wheel lies in the right cheek, a speaker in the left. Two padded cuffs of black leather hold it to the forearm, each
sewn by hand along both edges and drawn tight by a steel ratchet. The keys are ./lkey.py's. Millimetres, x right, y up, z to the eyes, the face at 0.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from platekit import *
from lit import relit
from lkey import key
import blkit as _bk
reset(12); studio(int(os.environ.get('SPP', 10))); K = KIT
W, H = 186, 142; SX, SY, SW, SH = 0, 15, 138, 83; KY = -53.5; KX = [-77 + i * 20 for i in range(7)]; LX = 77; WX, WY = 83.5, 15
FACE = K('enamel', 'face', base=0x6f7779, chips=0.35, wear=0.8, wear_w=1.0, pebble=0.16, streak=0.2, mottle=0.07, stain=0.08, scratch=0.5); BODY = K('gun', 'body', wear=0.8, mottle=0.08); BLK = pm('blk', 0x17171a, rough=0.6, grime=0.0, mottle=0.1); RED = pm('redp', 0xb03022, rough=0.6, grime=0.0, mottle=0.1)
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
        P(pl(o, -36, 3.2, K.rubber, 2.4, segs=3)); P(scr(sx * (W / 2 - 9.5), sy * (H / 2 - 9.5), 0.2, 2.6, K.brass)) if sy > 0 else None
# the left cheek: a speaker behind slots, a lamp for alarms over it; the right: the wheel's well
grab(vent, -WX, WY - 1, 8.5, 34, 7, -3, FACE); P(frame(12.5, 42, 3.4, 1.2, -WX, WY, -1.5, 0.9, K.gun, 0.4)); P(frame(13.5, 44, 3.6, 1.6, WX, WY, -2, 1.4, K.steel, 0.6)); P(num(slab('ww', chamfer(13, 43, 3, WX, WY), -11, -8.8, K.void)))
P(cyl(-WX, 46, 0, [(0, 0), (4.6, 0), (4.6, 1.2), (3.8, 2.4), (3.1, 2.4), (3.1, 0.6), (0, 0.6)], K.chrome, 24)); P(cyl(WX, 46, 0, [(0, 0), (4.0, 0), (4.0, 1.4), (0, 1.4)], K.bake, 24)); P(cyl(WX, 46, 1.4, [(0, 0), (2.4, 0), (2.4, 0.5), (0, 0.5)], K.crt, 20))
# print: an inventory tag, engraved ticks by the wheel, a line round the tray
P(tag(-WX, -22, 13, 11, 0, 2, seed=5)); ik = nid()
for j in range(9): P(ink(WX + (-9.2 if j % 4 else -10), WY - 18 + j * 4.5, WX - 7.6, WY - 18 + j * 4.5, 0.55, 0.02, BLK, ik))
P(ink(-60, 67.4, -20, 67.4, 0.7, 0.02, BLK, ik)); P(ink(20, 67.4, 60, 67.4, 0.7, 0.02, BLK, ik)); P(tag(WX, -22, 12, 8, 0, 1, seed=9, bar=False))
for x in (-46, -15, 15, 46): P(scr(x, -67.2, 0, 1.7, K.steel))
case = [o for o in case if o is not None]
# lugs and the two cuffs it is strapped to the arm with: padded leather rolled over at the edges, stitches one by one, a steel band
strap = []; S_ = strap.append; CZ, R0 = -66, 50; SEAMK = nid()
HIDE = pm('hide', 0x2a2320, rough=0.46, wear=0.75, wear_w=2.2, under=0x6e5238, under_metal=0.0, grime=0.5, mottle=0.06, pebble=0.34, pebble_s=1.1, scratch=0.3, spec=0.6); THREAD = pm('thread', 0xb09468, rough=0.85, grime=0.5, mottle=0.1, spec=0.1); BAND = K('steel', 'band', scratch=0.7, grime=0.8)
at = lambda x, r, a: (x, math.sin(a) * r, CZ + math.cos(a) * r)
def ring(prof, a0, a1, m, n=72, wob=0.0):
    """a band round the arm: prof is its cut, (x, height over R0)"""
    vs = []; fs = []; k = len(prof)
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; d = wob * (math.sin(a * 9.0) + 0.6 * math.sin(a * 23 + 1))
        for x, h in prof: vs.append(at(x, R0 + h + d * max(0, h) * 0.12, a))
    for i in range(n):
        for j in range(k): p, q = i * k + j, i * k + (j + 1) % k; fs.append((p, q, q + k, p + k))
    o = _bk.obj('ring', vs, fs + [tuple(range(k))[::-1], tuple(n * k + j for j in range(k))]); recalc(o); shade(o, 0.7); give(o, m); return o
for s in (-1, 1):
    x0, w = (93.4, 25.0); X = lambda q: s * (x0 + q)
    # the pad: a full roll at either edge, a sewn channel beside it, full again between
    pad = [(0, 0), (0.2, 3.4), (1.6, 5.6), (3.8, 6.2), (5.6, 5.0), (6.4, 4.0), (7.2, 4.8), (9.0, 6.0), (12.5, 6.4), (16.0, 6.0), (17.8, 4.8), (18.6, 4.0), (19.4, 5.0), (21.2, 6.2), (23.4, 5.6), (24.8, 3.4), (25, 0)]
    S_(num(ring([(X(a), b) for a, b in pad], -1.75, 1.75, HIDE, 110, 0.8)))
    for q in (6.4, 18.6):
        for j in range(47):
            a = -1.62 + j * 0.0705; p, r_ = at(X(q - 0.35), R0 + 4.5, a - 0.021), at(X(q + 0.35), R0 + 4.5, a + 0.021); m = at(X(q), R0 + 5.3, a); t = tube('st', [p, m, r_], 0.52, THREAD, 5, 6); S_(num(t, i=SEAMK))
    # the band over it, toothed along the middle, held by rivets
    S_(num(ring([(X(8.4), 5.6), (X(8.4), 7.0), (X(8.8), 7.4), (X(16.2), 7.4), (X(16.6), 7.0), (X(16.6), 5.6)], -1.75, 1.75, BAND, 90)))
    tk = nid()
    for j in range(26):
        a = 0.40 + j * 0.032; b = box('tt', (0, 0, 0), (3.4, 0.62, 0.9), None, 0.16); xform(b, M(T(*at(X(12.5), R0 + 7.7, a)), RX(-a))); shade(b, 0.5); S_(num(give(b, K.gun), i=tk))
    for a in (-1.2, -0.86, 1.32): r_ = turn('rv', [(0, 0), (1.9, 0), (1.7, 1.0), (0.9, 1.6), (0, 1.7)], K.brass, 14); xform(r_, M(T(*at(X(12.5), R0 + 7.3, a)), RX(-a))); S_(num(r_))
    # the ratchet buckle it runs through: a cast frame, a lever, its pin
    B_ = lambda *o: [xform(q, M(T(*at(X(12.5), R0 + 7.0, 0.06)), RX(-0.06))) for q in o]
    b = [frame(20, 27, 3.2, 3.0, 0, 0, -1.6, 4.6, K.steel, 1.2), pl(chamfer(12.4, 15, 1.6, 0, -1.6), 1.2, 5.6, K.gun, 1.2, [(chamfer(7.4, 5.0, 1, 0, -5.4), 3.6)]), *[num(slab('gr', rect(9.6, 1.0, 0, y), 5.0, 6.2, K.steel, 0.3)) for y in (-0.6, 1.4, 3.4)]]
    pn = turn('pn', [(0, -9.6), (1.7, -9.6), (1.7, 9.6), (0, 9.6)], K.brass, 14); xform(pn, M(T(0, 9.6, 3.0), RY(math.pi / 2))); B_(*b, num(pn)); strap += b + [pn]; S_ = strap.append
    # the steel lug the case bolts to
    L = slab('lg', chamfer(13, 84, 4, s * 95, 0), -20, -13, K.steel, 1.4); S_(num(L)); [S_(scr(s * 97, y, -13, 2.8, K.gun)) for y in (-34, 34)]
# the keys in their tray, for the shadows they throw
ghosts = []
for x in KX + [LX]:
    for o in key(): xform(o, T(x, KY, 0)); o.visible_camera = False; ghosts.append(o)
# the wheel, knurled, lying across its well
wl = turn('wheel', [(0, -4), (15.6, -4), (17, -3), (17, 3), (15.6, 4), (0, 4)], K.rubber, 48); xform(wl, RY(math.pi / 2)); teeth = []
for i in range(30): a = i / 30 * 2 * math.pi; teeth.append(give(shade(box('th', (0, 17.1 * math.cos(a), 17.1 * math.sin(a)), (7.4, 1.7, 1.7)), 0.5), K.steel))
wh = [num(wl)] + teeth; i_ = nid(); [num(t, i=i_) for t in teeth]
for o in wh: xform(o, T(WX, WY, -13.5))
# the arm itself, out of either side of the frame: the suit's sleeve, creased coated cloth with its grey band, and on the hand's
# side the rubber gauntlet pulled over it, ribbed where it bends
SUIT = pm('suit', 0xc2911c, rough=0.55, wear=0.35, wear_w=2.4, under=0xe8c878, under_metal=0.0, grime=0.9, mottle=0.04, spec=0.35); TAPE = pm('tape', 0xb4b8b6, rough=0.35, wear=0.4, under=0x6a6d6c, under_metal=0.0, grime=0.7, mottle=0.04, spec=0.7); GLOVE = K('rubber', 'glove', base=0x35322e, wear=0.5, pebble=0.16)
def tubeskin(s, xs, f, m, n=60, a1=1.62):
    vs = [at(s * x, f(x, -a1 + 2 * a1 * i / n), -a1 + 2 * a1 * i / n) for x in xs for i in range(n + 1)]; w = n + 1; fs = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(xs) - 1) for i in range(n)]
    o = _bk.obj('skin', vs, fs if s < 0 else [q[::-1] for q in fs]); shade(o, 3.2); give(o, m); return num(o)
def fold(x, a):
    d = min(1.0, (x - 108) / 16); p = x * 0.20 + 1.5 * math.sin(a * 1.9 + 0.5) + 0.7 * math.sin(a * 4.3 + x * 0.05); q = x * 0.11 - a * 2.3 + 1.2 * math.sin(a * 3.1)
    return 45.5 + d * (2.4 + 3.0 * abs(math.sin(p)) ** 0.7 * (0.65 + 0.35 * math.sin(a * 1.3 + x * 0.06)) + 1.6 * abs(math.sin(q)) ** 0.8)
def rib(x, a): t = max(0.0, 1 - (x - 116) / 58) if x > 116 else 1.0; return 45.0 + 3.0 * min(1.0, t * 3) * max(0.0, math.cos((x - 124) / 8.4 * 2 * math.pi)) ** 0.7 * (1 if x > 119 else 0) + 0.9 * math.sin(x * 0.06 + a * 1.4) + 0.5 * math.sin(a * 5 + x * 0.15)
span = lambda a, b, d: [a + (b - a) * i / round((b - a) / d) for i in range(round((b - a) / d) + 1)]
sleeve = [tubeskin(-1, span(106, 236, 2.4), fold, SUIT), tubeskin(-1, span(150, 168, 1.8), lambda x, a: fold(x, a) + 0.9, TAPE)]
glove = [tubeskin(1, span(106, 236, 1.9), rib, GLOVE)]
arm = lathe('arm', [(0, -240), (40, -240), (40, 240), (0, 240)], 32); xform(arm, M(T(0, 0, CZ), RZ(math.pi / 2))); give(arm, K.rubber); arm.visible_camera = False
half = lambda s: [o for o in strap if o and get_co(o)[:, 0].mean() * s > 0]
relit('watch', [('case', case, None), ('strap', half(-1), None), ('strapr', half(1), None), ('sleeve', sleeve, None), ('glove', glove, None), ('wheel', wh, (WX, WY, -13.5))], e=0.24, k=float(os.environ.get('PXK', 4.6)), width=1024, screen=(SX, SY, SW, SH, -6.4), lspp=int(os.environ.get('LSPP', 64)))
