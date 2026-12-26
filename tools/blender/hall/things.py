"""
THE HALL'S OWN THINGS: what no library has. The operators' consoles, their chairs, the tape drives and the machine's
cabinets, the great screen's housing, the airlock, the light boxes, the gantry, the coffee corner, the unit's bed.
    python things.py [name ...]          (HALL_SRC, HALL_WORK: see hk.py; the found models of scripts/hall.list.mjs come in as found:<name>)
"""
import sys, os, json, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hk import *

# ------------------------------------------------------------------ the surfaces everything shares
ENAMEL, CHAR, SLATE, BEIGE, STEELC, OAK, HIDE, OXBLOOD = 0xb4b1a4, 0x33363a, 0x566470, 0xc4baa0, 0x8f979c, 0x9c6f42, 0x7a4a2c, 0x6e2a22
def enamel(c=ENAMEL, **k): return mat('blue_metal_plate', c, 1.6, .55, (.35, .6), chip=k.pop('chip', 0x6a5a4c), grime=k.pop('grime', .55), **k)
def steel(c=STEELC, **k): return mat('metal_plate_02', c, 1.2, .5, (.25, .5), metal=.8, chip=0xd4dade, grime=k.pop('grime', .55), **k)
def black(**k): return mat('rubber_tiles', 0x26282a, .8, .4, (.5, .8), chip=k.pop('chip', 0x70767a), chips=.3, grime=.3, **k)
def rubber(): return mat('rubber_tiles', 0x1e1f20, .5, .4, (.75, .95), grime=.3)
def oak(c=None): return mat('oak_veneer_01', c or OAK, .7, 1.3, (.35, .55), chip=0xd0a878, chips=.35, own=.35)
def hide(c=HIDE): return mat('brown_leather', c, .5, 1.4, (.35, .6), chip=0xb08058, chips=.45, cw=.012, own=.2)
def bake_lite(c): return mat('leather_white', c, .4, .6, (.3, .5), chip=0xb8b4a8, chips=.2, grime=.4)
def paper(c=0xdcd4bc): return mat('white_plaster_02', c, .5, .5, (.8, .95), grime=.25)
def brass(): return mat('metal_plate_02', 0xb08a48, .8, .6, (.25, .45), metal=.9, chip=0xe8cc88, grime=.5)
def glow(c): return mat('metal_plate_02', glow=c, grime=0)

# ------------------------------------------------------------------ painted instrument faces
class Face:
    """a face drawn at `d` pixels to the metre, and beside it what of it is lit"""
    def __init__(s, w, h, bg=0x2d3033, d=380, seed=1): s.w, s.h, s.d = w, h, d; s.W, s.H = int(w * d), int(h * d); s.i = Image.new('RGB', (s.W, s.H), s.c(bg)); s.e = Image.new('L', (s.W, s.H), 0); s.p = ImageDraw.Draw(s.i); s.q = ImageDraw.Draw(s.e); s.r = random.Random(seed)
    c = staticmethod(lambda h, f=1.0: tuple(min(255, int(((h >> k) & 255) * f)) for k in (16, 8, 0)))
    def u(s, *v): return [q * s.d for q in v]
    def rect(s, x, y, w, h, c, e=0, line=None): X, Y, W, H = s.u(x, y, w, h); s.p.rectangle([X, Y, X + W, Y + H], fill=s.c(c), outline=s.c(line) if line is not None else None); s.q.rectangle([X, Y, X + W, Y + H], fill=e)
    def panel(s, x, y, w, h, c): s.rect(x, y, w, h, c); X, Y, W, H = s.u(x, y, w, h); s.p.line([X, Y + H, X, Y, X + W, Y], fill=s.c(c, 1.45), width=2); s.p.line([X, Y + H, X + W, Y + H, X + W, Y], fill=s.c(c, .45), width=2); [s.p.ellipse([a - 3, b - 3, a + 3, b + 3], fill=s.c(0x9aa0a2)) for a in (X + 9, X + W - 9) for b in (Y + 9, Y + H - 9)]
    def btn(s, x, y, w, h, c, lit=False): s.rect(x, y, w, h, 0x101112); s.rect(x + w * .1, y + h * .1, w * .8, h * .72, c, 200 if lit else 0); X, Y, W, H = s.u(x + w * .1, y + h * .1, w * .8, h * .72); s.p.line([X, Y, X + W, Y], fill=s.c(c, 1.5), width=2)
    def lamp(s, x, y, r, c, lit=True): X, Y, R = s.u(x, y, r); s.p.ellipse([X - R - 2, Y - R - 2, X + R + 2, Y + R + 2], fill=(14, 14, 15)); s.p.ellipse([X - R, Y - R, X + R, Y + R], fill=s.c(c, 1 if lit else .35)); s.q.ellipse([X - R, Y - R, X + R, Y + R], fill=s.r.randrange(9, 15) * 17 if lit else 0); lit or s.p.ellipse([X - R * .5, Y - R * .6, X, Y - R * .1], fill=s.c(c, .8))
    def gauge(s, x, y, r, a=None):
        X, Y, R = s.u(x, y, r); s.p.ellipse([X - R - 4, Y - R - 4, X + R + 4, Y + R + 4], fill=(120, 124, 124)); s.p.ellipse([X - R, Y - R, X + R, Y + R], fill=(222, 214, 188)); s.q.ellipse([X - R, Y - R, X + R, Y + R], fill=46)
        for i in range(11): t = rad(225 - i * 27); s.p.line([X + math.cos(t) * R * .72, Y - math.sin(t) * R * .72, X + math.cos(t) * R * .92, Y - math.sin(t) * R * .92], fill=(150, 30, 20) if i > 8 else (40, 36, 30), width=2 if i % 5 else 4)
        t = rad(225 - 270 * (s.r.random() if a is None else a)); s.p.line([X, Y, X + math.cos(t) * R * .8, Y - math.sin(t) * R * .8], fill=(20, 18, 16), width=4); s.p.ellipse([X - R * .14, Y - R * .14, X + R * .14, Y + R * .14], fill=(30, 28, 26))
    def meter(s, x, y, w, h, a=None): s.rect(x, y, w, h, 0x141516); s.rect(x + .006, y + .006, w - .012, h - .012, 0xe0d8bc, 60); X, Y, W, H = s.u(x, y, w, h); s.p.arc([X + W * .1, Y + H * .3, X + W * .9, Y + H * 1.7], 200, 340, fill=(60, 50, 40), width=3); t = rad(150 - 120 * (s.r.random() if a is None else a)); s.p.line([X + W / 2, Y + H * .95, X + W / 2 + math.cos(t) * W * .4, Y + H * .95 - math.sin(t) * H * .62], fill=(150, 24, 16), width=4)
    def knob(s, x, y, r, c=0x18191a): X, Y, R = s.u(x, y, r); s.p.ellipse([X - R - 5, Y - R - 5, X + R + 5, Y + R + 5], fill=(150, 152, 150)); s.p.ellipse([X - R, Y - R, X + R, Y + R], fill=s.c(c)); s.p.ellipse([X - R * .7, Y - R * .75, X + R * .5, Y + R * .4], fill=s.c(c, 1.9)); t = s.r.random() * 6.28; s.p.line([X, Y, X + math.cos(t) * R * .9, Y + math.sin(t) * R * .9], fill=(230, 224, 206), width=4)
    def sw(s, x, y, up=True): s.rect(x - .008, y - .008, .016, .016, 0x8a8e8e); s.rect(x - .004, y - (.02 if up else -.002), .008, .02, 0xd8dcdc)
    def vent(s, x, y, w, h, n): [(s.rect(x, y + h * i / n, w, h / n * .5, 0x0c0d0e), s.rect(x, y + h * i / n + h / n * .5, w, 1.6 / s.d, 0x8a9092)) for i in range(n)]
    def tag(s, x, y, w=.05): s.rect(x, y, w, .012, 0xd8d2bc); [s.rect(x + .004 + k * .007, y + .004, .004, .003, 0x4a4438) for k in range(int((w - .006) / .007))]
    def mat(s, **k): return mat('leather_white', img=s.i, em=s.e, grime=k.pop('grime', .35), **k)
LAMP = [0xffb43c, 0xe8402a, 0xf4ead0, 0x8fd0c8, 0xffd27a, 0xf4ead0]

def console(name, kind):
    t = Thing(name); W = 1.56; e, e2, st, bk, ok = enamel(), enamel(SLATE), steel(), black(), oak(); top = mat('linoleum_brown', 0x3c4244, .8, .8, (.4, .65), chip=0x8a8e88, chips=.3)
    # the desk: two cheeks, a worktop with a wooden edge, a pedestal of drawers, a kick plate
    ch = [(-.46, .02), (.44, .02), (.44, 1.16), (.34, 1.24), (.24, 1.24), (-.02, .82), (-.05, .76), (-.50, .755), (-.50, .66), (-.42, .60)]
    for s in (-1, 1): t.ext(ch, .045, e, (s * (W / 2 - .022), 0, 0), b=.01); t.box((.06, .92, .03), bk, (s * (W / 2 - .03), -.01, 0)); [t.bolts([(s * (W / 2 + .001), y, z)], .012, st, (0, 90 * s, 0)) for y, z in ((-.36, .56), (.36, .2), (.36, 1.05), (-.36, .12))]
    t.box((W - .09, .52, .035), top, (0, -.24, .725)); t.box((W, .035, .055), ok, (0, -.512, .712), b=.012); t.box((W - .09, .02, .58), e2, (0, .06, .1)); t.box((W - .09, .10, .1), bk, (0, .0, 0)); t.box((W - .09, .02, 1.1), e, (0, .43, .06))
    for i in range(7): t.box((W - .5, .012, .014), bk, (0, .447, .2 + i * .045))
    d = 1 if kind != 'b' else -1; t.box((.42, .46, .56), e, (d * .5, -.2, .13)); [(t.box((.385, .02, .16), e2, (d * .5, -.435, .15 + i * .178)), t.tube([(d * .5 - .07, -.455, .245 + i * .178), (d * .5 - .06, -.478, .245 + i * .178), (d * .5 + .06, -.478, .245 + i * .178), (d * .5 + .07, -.455, .245 + i * .178)], .006, st, 6, smooth=False)) for i in range(3)]
    # the sloped bank of instruments
    A = -math.degrees(math.atan2(.26, .42)); L = .50; mid = (0, .11, 1.03); f = Face(W - .1, L, 0x3a3e41, 300, {'a': 1, 'b': 2, 'c': 3}[kind]); f.panel(.0, .0, W - .1, L, 0x3a3e41); r = f.r
    if kind == 'a':
        f.panel(.53, .03, .40, .44, 0x44494c); [f.btn(.555 + i * .047, .05 + j * .047, .04, .04, r.choice([0xc9c2a8, 0xc9c2a8, 0x8f9a9c, 0xb8402c, 0xd8a03c]), r.random() < .35) for i in range(8) for j in range(5)]; [f.knob(.585 + i * .097, .33, .026) for i in range(4)]; [f.sw(.57 + i * .036, .42, r.random() < .6) for i in range(10)]
        crt = [(-.44, .42, .36), (.44, .42, .36)]
    elif kind == 'b':
        [f.gauge(.09 + i * .13, .1, .052) for i in range(3)]; [f.meter(.03 + i * .13, .19, .115, .085) for i in range(3)]; [f.lamp(.05 + i * .032, .315, .010, LAMP[(i * 5 + 1) % 6], r.random() < .6) for i in range(12)]; [f.sw(.05 + i * .032, .37, r.random() < .5) for i in range(12)]; [f.knob(.07 + i * .1, .435, .024) for i in range(4)]
        f.panel(1.02, .03, .40, .44, 0x44494c); [f.btn(1.045 + i * .06, .06 + j * .055, .05, .045, r.choice([0xc9c2a8, 0x8f9a9c, 0xd8a03c]), r.random() < .3) for i in range(6) for j in range(4)]; f.meter(1.05, .30, .16, .12); f.meter(1.23, .30, .16, .12); crt = [(0, .52, .42)]
    else:
        [f.gauge(.62 + i * .15, .12, .062) for i in range(6)]; [f.lamp(.56 + i * .034, .225, .011, LAMP[(i * 7) % 6], r.random() < .55) for i in range(25)]; [f.sw(.56 + i * .034, .285, r.random() < .5) for i in range(25)]; [f.meter(.56 + i * .17, .33, .155, .11) for i in range(5)]; crt = [(-.44, .42, .36)]
    t.plate(W - .1, L, f.mat(), mid, (A, 0, 0))
    for x, w, h in crt:
        # a hooded picture tube let into the bank
        M = tm(mid, (A, 0, 0)); at = lambda px, py, pz: tuple(M @ Vector((px, py, pz)))
        for q, z in ((h + .07, -h / 2 - .035),): t.box((w + .07, .1, q), e, at(x, -.012, z), (A, 0, 0), b=.02)
        t.box((w + .02, .03, h + .02), bk, at(x, -.055, -h / 2 - .01), (A, 0, 0), b=.01); t.box((w + .09, .2, .025), e, at(x, -.085, h / 2 + .03), (A, 0, 0), b=.008)
        for s in (-1, 1): t.box((.02, .15, h + .05), e, at(x + s * (w / 2 + .04), -.075, -h / 2 - .03), (A, 0, 0), b=.006)
        t.anchor('crt', w * .93, h * .9, at(x, -.074, 0), (A, 0, 0)); [t.rod(.012, .02, bk, at(x - .1 + i * .06, -.06, -h / 2 - .02), (A + 90, 0, 0), 8) for i in range(4)]
    # on the worktop: a keyboard let in, a phone's place, a strip of keys
    k = Face(.5, .19, 0x26282a, 400, 7); [k.btn(.02 + i * .036 + (j % 2) * .009, .02 + j * .038, .031, .032, 0xd2ccb6 if (i + j * 3) % 11 else 0xb0442e) for i in range(12) for j in range(4)]; x = {'a': 0, 'b': 0, 'c': .3}[kind]; t.box((.54, .22, .035), e2, (x, -.31, .755), (6, 0, 0)); t.plate(.5, .19, k.mat(), (x, -.309, .798), (-84, 0, 0)); t.finish(384 if kind == 'a' else 320, 72)

def chair(name, col):
    t = Thing(name); st, bk, le = steel(), black(), hide(col)
    for i in range(5): a = i * 72 + 18; t.box((.27, .05, .035), st, (math.cos(rad(a)) * .15, math.sin(rad(a)) * .15, .075), (0, 6, a), taper=(1, .7)); t.rod(.032, .03, bk, (math.cos(rad(a)) * .29 + math.sin(rad(a)) * .015, math.sin(rad(a)) * .29 - math.cos(rad(a)) * .015, .032), (90, 0, a), 10); t.box((.03, .045, .04), bk, (math.cos(rad(a)) * .285, math.sin(rad(a)) * .285, .05), (0, 0, a))
    t.lathe([(0, .06), (.05, .06), (.05, .13), (.03, .15), (.03, .30), (.022, .31), (.022, .42), (0, .42)], st, n=12); t.box((.26, .26, .03), bk, (0, 0, .41)); t.box((.50, .49, .055), bk, (0, 0, .435), b=.02)
    # the seat: a padded cushion with a rolled front and a seam
    t.box((.50, .48, .075), le, (0, -.005, .475), b=.034); t.tube([(-.24, -.23, .512), (.24, -.23, .512), (.24, .22, .512), (-.24, .22, .512)], .006, le, 6, cyc=True, smooth=False)
    t.box((.07, .02, .36), st, (0, .245, .44), (-9, 0, 0)); B = -9
    t.box((.46, .035, .44), bk, (0, .275, .585), (B, 0, 0), b=.02); t.box((.45, .065, .43), le, (0, .238, .59), (B, 0, 0), b=.032); [t.tube([(-.2, .213 + z * .158, .59 + z), (.2, .213 + z * .158, .59 + z)], .005, bk, 4, smooth=False) for z in (.14, .28)]
    for s in (-1, 1): t.tube([(s * .24, .12, .46), (s * .29, .12, .47), (s * .295, .1, .64), (s * .295, -.1, .665)], .012, st, 8, 4); t.box((.055, .27, .032), bk, (s * .295, -.03, .665), b=.012)
    t.finish(192, 56)

def tape(name):
    t = Thing(name); W, H, D = .74, 1.82, .66; e, e2, st, bk = enamel(SLATE), enamel(), steel(), black(); dk = mat('rubber_tiles', 0x1b1d1f, .8, .5, (.4, .6), grime=.2)
    t.box((W, D - .06, H - .1), e, (0, .03, .08), b=.012); t.box((W - .06, D - .12, .08), bk, (0, .02, 0)); f = Face(W - .04, .17, 0xb9b6a9, 420, 3); [f.lamp(.05 + i * .045, .045, .012, LAMP[i % 6], i % 3 != 1) for i in range(8)]; [f.btn(.03 + i * .055, .085, .048, .045, [0xd8d2bc, 0xd8d2bc, 0xb8402c, 0x8f9a9c][i % 4], i in (1, 4)) for i in range(7)]; f.rect(.46, .03, .2, .1, 0x33383b); f.tag(.48, .05, .16); f.tag(.48, .08, .1); f.tag(.48, .105, .13); t.box((W, .05, .21), e2, (0, -.29, H - .235), b=.01); t.plate(W - .04, .17, f.mat(), (0, -.3155, H - .13))
    # the window: a steel frame round the deck, the reels' hubs, the heads, the two vacuum columns with their loops of tape
    t.box((W - .02, .02, 1.42), dk, (0, -.262, .15), b=.004)
    for s in (-1, 1): t.box((.045, .055, 1.42), st, (s * (W / 2 - .0225), -.30, .15), b=.008)
    for z in (.15, .72, 1.53): t.box((W, .055, .045), st, (0, -.30, z), b=.008)
    for s in (-1, 1): t.rod(.05, .03, st, (s * .165, -.27, 1.25), (90, 0, 0), 14); t.anchor('reel', .3, .3, (s * .165, -.302, 1.25)); t.box((.10, .02, .50), mat('metal_plate_02', 0x9aa0a0, .6, .6, (.2, .4), .8, grime=.3), (s * .12, -.272, .2)); t.tube([(s * .12 - .03, -.29, .68), (s * .12 - .028, -.29, .42), (s * .12, -.29, .38), (s * .12 + .028, -.29, .42), (s * .12 + .03, -.29, .68)], .006, mat('brown_leather', 0x4a2c1c, .4, grime=.1), 4, 3)
    t.box((.26, .05, .12), st, (0, -.285, .83)); [t.rod(.02, .05, bk, (x, -.275, .98), (90, 0, 0), 10) for x in (-.2, -.1, .1, .2)]; t.box((.05, .06, .07), bk, (0, -.3, .85))
    for i in range(5): t.box((.5, .02, .012), bk, (0, -.30, .095 + i * .0) if i == 0 else (0, .362, .4 + i * .1))
    t.tube([(-W / 2 + .02, -.34, .95), (-W / 2 + .02, -.36, 1.0), (-W / 2 + .02, -.36, 1.2), (-W / 2 + .02, -.34, 1.25)], .008, st, 6, smooth=False); t.finish(320, 64)
def reel(name):
    t = Thing(name); st = steel(0xb8bec0, grime=.25); br = mat('brown_leather', 0x3e241a, .3, .6, (.3, .5), grime=.1); f = Face(.31, .31, 0x000000, 500); f.p.ellipse([0, 0, f.W, f.H], fill=(176, 182, 184)); c = f.W / 2
    t.lathe([(0, 0), (.118, 0), (.118, .018), (0, .018)], br, (0, 0, 0), (90, 0, 0), 24); t.lathe([(.148, 0), (.152, .003), (.148, .005), (.05, .005), (.05, 0)], st, (0, -.018, 0), (90, 0, 0), 24)
    for i in range(3): a = i * 120 + 30; t.lathe([(0, 0), (.036, 0), (.036, .002), (0, .002)], black(chip=None), (math.cos(rad(a)) * .092, -.0225, math.sin(rad(a)) * .092), (90, 0, 0), 10)
    t.lathe([(0, 0), (.045, 0), (.045, .012), (.02, .016), (0, .016)], bake_lite(0xb8402c), (0, -.022, 0), (90, 0, 0), 12); t.finish(96, 32)
def cpu(name, seed):
    t = Thing(name); W, H, D = .92, 1.82, .66; e, e2, st, bk = enamel(), enamel(SLATE), steel(), black(); t.box((W, D - .04, H - .08), e, (0, .02, .08), b=.012); t.box((W - .06, D - .12, .08), bk, (0, .02, 0))
    f = Face(W - .1, .78, 0x2a2d30, 420, seed); r = f.r; f.panel(0, 0, W - .1, .78, 0x2a2d30)
    if seed % 2: [f.lamp(.05 + i * .0325, .05 + j * .034 + (j // 4) * .02, .0085, [0xffb43c, 0xffd27a, 0xf4ead0][j // 4 % 3], r.random() < .5) for i in range(23) for j in range(12)]; [f.sw(.05 + i * .0325, .565, r.random() < .5) for i in range(23)]; [f.btn(.04 + i * .062, .61, .052, .05, [0xd8d2bc, 0x8f9a9c, 0xd8a03c, 0xb8402c][i % 4], i % 3 == 0) for i in range(12)]; [f.tag(.05 + i * .13, .70, .09) for i in range(6)]
    else: [f.meter(.04 + i * .19, .04, .17, .12) for i in range(4)]; [f.lamp(.06 + i * .045, .21 + j * .045, .013, LAMP[(i + j * 2) % 6], r.random() < .5) for i in range(16) for j in range(3)]; [f.knob(.08 + i * .11, .40, .032) for i in range(7)]; [f.sw(.05 + i * .0325, .49 + j * .05, r.random() < .5) for i in range(23) for j in range(2)]; f.vent(.05, .6, .72, .14, 7)
    t.box((W - .05, .03, .84), st, (0, -.305, .92), b=.01); t.plate(W - .1, .78, f.mat(), (0, -.3215, 1.34)); t.box((W - .05, .025, .70), e2, (0, -.31, .16), b=.01)
    for i in range(12): t.box((W - .16, .014, .018), bk, (0, -.322, .24 + i * .045), (28, 0, 0), b=.003)
    t.tube([(.36, -.33, .80), (.36, -.355, .79), (.36, -.355, .70), (.36, -.33, .69)], .008, st, 6, smooth=False); [t.box((.06, .1, .03), st, (s * .4, 0, H - .01)) for s in (-1, 1)]; t.finish(320, 72)
def scope(name):
    t = Thing(name); W, H = .66, 1.82; e, st, bk = enamel(CHAR), steel(), black(); e2 = enamel(BEIGE)
    for s in (-1, 1): t.box((.05, .56, H - .06), e, (s * (W / 2 - .025), .02, .06), b=.008); [t.bolts([(s * (W / 2 - .025), -.262, .15 + i * .12)], .007, st, (90, 0, 0)) for i in range(14)]
    t.box((W, .58, .05), e, (0, .02, H - .05)); t.box((W - .04, .5, .08), bk, (0, .02, 0)); t.box((W - .1, .02, H - .12), bk, (0, .2, .08)); y = .11
    def mod(h, c, fn, seed): nonlocal y; f = Face(W - .12, h - .012, c, 460, seed); f.panel(0, 0, W - .12, h - .012, c); fn(f); t.box((W - .11, .4, h - .008), e if c < 0x808080 else e2, (0, -.03, y), b=.006); t.plate(W - .12, h - .012, f.mat(), (0, -.2315, y + h / 2 - .004)); y += h
    mod(.22, 0x35393c, lambda f: f.vent(.05, .03, .44, .15, 7), 1)
    def patch(f): [f.p.ellipse([*f.u(.045 + i * .037 - .009, .05 + j * .045 - .009), *f.u(.045 + i * .037 + .009, .05 + j * .045 + .009)], fill=(150, 146, 130)) or f.p.ellipse([*f.u(.045 + i * .037 - .005, .05 + j * .045 - .005), *f.u(.045 + i * .037 + .005, .05 + j * .045 + .005)], fill=(8, 8, 8)) for i in range(13) for j in range(5)]
    y0 = y; mod(.29, 0x45494c, patch, 2); R = random.Random(4)
    for c in (0xa03424, 0xc8a040, 0x3c5a78, 0xd0c8b0, 0xa03424, 0x40403c, 0xc8a040):
        a, b_ = [(-.27 + .045 + R.randrange(13) * .037, y0 + .278 - .05 - R.randrange(5) * .045) for _ in 'ab']; t.tube([(a[0], -.235, a[1]), (a[0], -.29, a[1] - .02), ((a[0] + b_[0]) / 2, -.30, min(a[1], b_[1]) - .10), (b_[0], -.29, b_[1] - .02), (b_[0], -.235, b_[1])], .0055, bake_lite(c), 6, 5)
    def sc(f): X, Y, R_ = f.u(.15, .13, .1); f.p.ellipse([X - R_ - 8, Y - R_ - 8, X + R_ + 8, Y + R_ + 8], fill=(150, 154, 154)); f.p.ellipse([X - R_, Y - R_, X + R_, Y + R_], fill=(14, 26, 24)); [f.knob(.32 + i * .085, .06 + j * .075, .022) for i in range(3) for j in range(3)]
    for k in range(2): yy = y; mod(.27, 0xb9b09a if k else 0x4a4f53, sc, 5 + k); t.anchor('scope', .19, .19, (-.12, -.2335, yy + .27 / 2 - .004 + .006 + .0))
    mod(.17, 0x35393c, lambda f: [f.meter(.02 + i * .13, .03, .115, .09) for i in range(4)], 8); mod(.2, 0xb9b09a, lambda f: ([f.lamp(.04 + i * .033, .04, .009, LAMP[i % 6], i % 4 != 0) for i in range(15)], [f.btn(.03 + i * .06, .075, .05, .04, 0xd8d2bc, i % 5 == 0) for i in range(8)], [f.sw(.05 + i * .036, .16, i % 3) for i in range(13)]), 9); mod(1.74 - y, 0x35393c, lambda f: [f.gauge(.07 + i * .1, f.h / 2, .038) for i in range(5)], 10)
    t.finish(320, 72)

def screen(name):
    """the great screen's housing: a cast frame bolted out of steel beams round the glass (8.4 x 4.9 m, its lower left corner at -4.2, 1.95)"""
    t = Thing(name); W, H, Z = 8.4, 4.9, 1.95; T = .46; e, st, bk = mat('metal_plate_02', 0x5d666c, 2.4, .8, (.3, .55), metal=.5, chip=0xa8b0b2, chips=.6, cw=.02, grime=.7, streak=.4, ao=.3), steel(), black(); en = enamel(0x79848a, grime=.6, streak=.35)
    for s in (-1, 1): t.box((T, .62, H + T * 2 - .002), e, (s * (W / 2 + T / 2), 0, Z - T + .001), b=.03); t.box((.12, .74, H + T * 2 - .002), en, (s * (W / 2 + T + .06), -.02, Z - T), b=.02)
    for z in (Z - T, Z + H): t.box((W + .02, .616, T - .004), e, (0, 0, z + .002), b=.03)
    t.box((W + T * 2 + .5, .82, .10), en, (0, -.02, Z + H + T), b=.02); t.box((W + T * 2 + .5, .82, .10), en, (0, -.02, Z - T - .09), b=.02)
    # the mask: a black rubber lip stepping down to the glass
    for s in (-1, 1): t.box((.12, .30, H + .02), bk, (s * (W / 2 - .02), -.05, Z - .01), b=.03)
    for z in (Z - .08, Z + H - .04): t.box((W + .1, .30, .12), bk, (0, -.05, z), b=.03)
    # ribs, bolts, plates at the corners
    for i in range(11): x = -W / 2 + (i + .5) * W / 11; [t.box((.07, .06, T - .06), en, (x, -.325, z + .03), b=.012) for z in (Z - T, Z + H)]; [t.bolts([(x + o, -.312, z) for o in (-.22, .22)], .026, st, (90, 0, 0)) for z in (Z - .12, Z - T + .12, Z + H + .12, Z + H + T - .12)]
    for i in range(7):
        z = Z + (i + .5) * H / 7; [t.box((T - .06, .06, .07), en, (s * (W / 2 + T / 2), -.325, z), b=.012) for s in (-1, 1)]; [t.bolts([(s * (W / 2 + o), -.312, z + .2)], .026, st, (90, 0, 0)) for s in (-1, 1) for o in (.12, T - .12)]
    for s in (-1, 1):
        for z in (Z - T, Z + H): t.box((T + .1, .05, T + .02), st, (s * (W / 2 + T / 2 - .05), -.33, z - .01), b=.015); t.bolts([(s * (W / 2 + T / 2 - .05) + a, -.356, z + T / 2 + b_) for a in (-.17, .17) for b_ in (-.15, .15)], .036, st, (90, 0, 0))
    # vents and lamps along the sill; feed cables down both sides
    f = Face(1.5, .26, 0x3a3f42, 200, 3); f.panel(0, 0, 1.5, .26, 0x3a3f42); [f.lamp(.08 + i * .075, .07, .02, LAMP[(i * 3) % 6], i % 4 != 2) for i in range(19)]; [f.knob(.12 + i * .16, .175, .038) for i in range(4)]; [f.meter(.78 + i * .17, .125, .15, .1) for i in range(4)]
    t.box((1.6, .06, .32), st, (0, -.335, Z - T + .07), b=.015); t.plate(1.5, .26, f.mat(), (0, -.368, Z - T + .23))
    for x in (-3.0, 3.0): t.box((1.3, .05, .3), st, (x, -.33, Z - T + .08), b=.015); [t.box((1.15, .03, .02), bk, (x, -.36, Z - T + .12 + i * .036), (25, 0, 0), b=.004) for i in range(7)]
    for s in (-1, 1):
        for i, (r, c) in enumerate(((.05, 0x24262a), (.04, 0x6e2a22), (.035, 0x2f4456), (.05, 0x24262a), (.03, 0xb08a48))): x = s * (W / 2 + T + .2 + i * .1); t.tube([(x, .1, Z - T - 1.4), (x + s * .02, .08, Z), (x - s * .02, .1, Z + 2), (x + s * .015, .08, Z + 3.6), (x, .1, Z + H + .8)], r, bake_lite(c), 8, 3)
        for z in (Z + .3, Z + 1.9, Z + 3.5, Z + 4.7): t.box((.56, .16, .07), st, (s * (W / 2 + T + .4), .06, z), b=.01)
        t.lathe([(.05, 0), (.06, .12), (.10, .24), (.20, .36), (.24, .38), (.22, .36), (.05, .15), (0, .15)], en, (s * (W / 2 + T + .38), -.05, Z + H - .15), (100, 0, s * 14), 16)
    t.finish(768, 80, contrast=1.1, maxedge=.6)

def lightbox(name):
    t = Thing(name); L, W = 2.4, .42; e, st = enamel(0x9aa0a0), steel(); f = Face(L - .06, W - .06, 0xb8b4a4, 260); f.rect(0, 0, L, W, 0xd8d2be, 70)
    for y in (.09, .27): f.rect(.02, y - .022, L - .1, .044, 0xfffaf0, 255); f.rect(.02, y - .034, L - .1, .012, 0xf4ecd8, 150); f.rect(.02, y + .022, L - .1, .012, 0xf4ecd8, 150)
    t.ext([(-W / 2, 0), (W / 2, 0), (W / 2, .05), (W / 2 - .1, .13), (-W / 2 + .1, .13), (-W / 2, .05)], L, e, b=.008); t.plate(L - .06, W - .06, f.mat(grime=0), (0, 0, -.002), (90, 0, 0))
    for i in range(17): t.box((.006, W - .05, .045), st, (-L / 2 + .06 + i * (L - .12) / 16, 0, -.045), b=0)
    for y in (-W / 2 + .01, 0, W / 2 - .01): t.box((L - .02, .008, .05), st, (0, y, -.05), b=0)
    for x in (-.9, .9): t.tube([(x, 0, .12), (x, 0, 1.05)], .009, st, 6, smooth=False); t.box((.1, .1, .02), st, (x, 0, 1.03))
    t.tube([(.3, 0, .13), (.34, .02, .5), (.3, 0, 1.05)], .012, black(), 6, 4); t.finish(256, 40)

def airlock(name):
    t = Thing(name); e = mat('metal_plate_02', 0x6a7276, 1.8, .8, (.3, .55), .5, chip=0xa8b0b2, chips=.6, cw=.015, grime=.75, streak=.45, ao=.25); st, bk = steel(), black(); hz = Face(3.0, .16, 0x1c1c1c, 120)
    for i in range(16): X = i * 24 - 12; hz.p.polygon([(X, 20), (X + 12, 20), (X + 24, 0), (X + 12, 0)], fill=(196, 150, 46))
    for s in (-1, 1): t.box((.42, .62, 2.74), e, (s * 1.32, 0, 0), b=.03); t.box((.16, .72, 3.19), enamel(0x7d868a, streak=.4), (s * 1.6, 0, 0), b=.02); [t.bolts([(s * (1.32 + o), -.312, .3 + i * .3) for o in (-.13, .13)], .026, st, (90, 0, 0)) for i in range(9)]
    t.box((3.1, .64, .48), e, (0, 0, 2.72), b=.03); t.box((3.4, .74, .12), enamel(0x7d868a, streak=.4), (0, 0, 3.2), b=.02); t.plate(2.2, .13, hz.mat(grime=.8), (0, -.323, 2.82)); t.box((2.3, .7, .05), mat('metal_plate', 0x5c6266, 1.0, .8, (.3, .6), .6), (0, 0, 0)); [t.box((.09, .5, 2.7), bk, (s * 1.09, .05, .05), b=.02) for s in (-1, 1)]; t.box((2.2, .5, .09), bk, (0, .05, 2.66), b=.02)
    f = Face(.3, .46, 0x44494c, 420, 4); f.panel(0, 0, .3, .46, 0x44494c); [f.lamp(.06 + i * .06, .05, .015, [0xe8402a, 0xffb43c, 0x8fd0c8, 0xf4ead0][i], i != 2) for i in range(4)]; f.gauge(.15, .16, .062); [f.btn(.04 + i * .078, .26 + j * .06, .066, .05, 0xd8d2bc) for i in range(3) for j in range(3)]; t.box((.36, .1, .52), st, (1.32, -.35, 1.15), b=.015); t.plate(.3, .46, f.mat(), (1.32, -.402, 1.41)); [t.tube([(1.22 + i * .07, -.34, 1.68), (1.22 + i * .07, -.35, 2.2), (1.24 + i * .05, -.33, 2.75)], .017, [st, bake_lite(0x6e2a22), black()][i], 8, 3) for i in range(3)]
    for s in (-1, 1): t.rod(.10, .05, bk, (s * 1.32, -.05, 3.32), n=14); t.lathe([(0, 0), (.075, 0), (.075, .11), (.05, .15), (0, .16)], glow(0xffa830), (s * 1.32, -.05, 3.37), n=12); [t.tube([(s * 1.32 + math.cos(a) * .088, -.05 + math.sin(a) * .088, 3.35), (s * 1.32 + math.cos(a) * .088, -.05 + math.sin(a) * .088, 3.52), (s * 1.32, -.05, 3.56)], .006, st, 4, smooth=False) for a in (0.4, 1.97, 3.54, 5.11)]
    t.finish(512, 72, contrast=1.1, maxedge=.5)
def airdoor(name):
    t = Thing(name); e = mat('blue_metal_plate', 0x8a9294, 1.7, .9, (.3, .5), .3, chip=0x5c4a3c, chips=.7, cw=.014, grime=.75, streak=.5, ao=.25); st, bk = steel(), black(); w, h, c = 1.04, 2.6, .22
    t.ext([(-w, 0), (w, 0), (w, h - c), (w - c, h), (-w + c, h), (-w, h - c)], .16, e, (0, 0, .05), (0, 0, 90), b=.02)
    for x in (-.62, .62): t.box((.10, .05, 2.3), e, (x, -.1, .2), b=.012)
    for z in (.45, 1.5, 2.25): t.box((1.9, .05, .10), e, (0, -.105, z), b=.012)
    [t.bolts([(s * .93, -.08, .3 + i * .42)], .028, st, (90, 0, 0)) for s in (-1, 1) for i in range(6)]
    # the wheel and the bars it throws, the thick porthole
    t.rod(.20, .05, st, (0, -.08, 1.05), (90, 0, 0), 20, b=.01); t.rod(.07, .16, st, (0, -.1, 1.05), (90, 0, 0), 12); t.tube([(math.cos(a) * .27, -.235, 1.05 + math.sin(a) * .27) for a in np.linspace(0, 2 * PI, 16, endpoint=False)], .021, mat('blue_metal_plate', 0x8c2f24, .6, .5, (.3, .5), chip=0xb0a89c, chips=.7), 8, 2, True)
    for i in range(5): a = i * 72 + 18; t.box((.024, .03, .25), st, (0, -.225, 1.05), (0, a, 0), b=.005)
    for a in (0, 90, 180, 270): t.tube([(math.sin(rad(a)) * .16, -.125, 1.05 + math.cos(rad(a)) * .16), (math.sin(rad(a)) * (.88 if a in (90, 270) else 1.0), -.125, 1.05 + math.cos(rad(a)) * (1.0 if a == 180 else 1.42 if a == 0 else .88))], .026, st, 8, smooth=False) if a != 0 else None
    t.lathe([(.27, 0), (.27, .07), (.24, .09), (.17, .09), (.16, .02), (.16, 0)], st, (0, -.08, 1.88), (90, 0, 0), 20); t.lathe([(0, 0), (.165, 0), (.165, .03), (0, .03)], mat('metal_plate_02', glow=0xd8c890, grime=0), (0, -.08, 1.88), (90, 0, 0), 16); t.bolts([(math.cos(a) * .215, -.17, 1.88 + math.sin(a) * .215) for a in np.linspace(0, 2 * PI, 8, endpoint=False)], .018, st, (90, 0, 0))
    for z in (.7, 1.95): t.box((.3, .14, .2), st, (-.98, -.12, z), b=.02); t.rod(.05, .3, st, (-1.08, -.14, z - .05), n=10)
    t.finish(384, 72, contrast=1.1)
def window(name):
    """the unit room's window: 3.0 x 1.9 m in a steel frame, a deep sill with the intercom"""
    t = Thing(name); W, H = 3.0, 1.9; e, st, bk = enamel(0x868e90, streak=.3), steel(), black()
    for s in (-1, 1): t.box((.14, .33, H + .04), e, (s * (W / 2 + .07), 0, -.02), b=.015)
    for z in (-.14, H): t.box((W + .28, .34, .14), e, (0, 0, z), b=.015)
    for x in (-.5, .5): t.box((.07, .16, H), e, (x, 0, 0), b=.012)
    t.box((W, .13, .05), e, (0, 0, H * .72), b=.01); t.box((W + .4, .5, .06), st, (0, -.18, -.2), b=.015); t.bolts([(x, -.172, z) for x in np.linspace(-W / 2, W / 2, 9) for z in (-.07, H + .07)], .018, st, (90, 0, 0))
    f = Face(.3, .2, 0x3a3e41, 420, 5); f.panel(0, 0, .3, .2, 0x3a3e41); f.vent(.03, .03, .12, .13, 6); f.btn(.19, .04, .08, .05, 0xb8402c, True); f.knob(.23, .145, .025); t.box((.36, .14, .24), e, (.95, -.3, -.14), (-20, 0, 0)); t.plate(.3, .2, f.mat(), (.95, -.375, .0), (-20, 0, 0)); t.tube([(.75, -.32, -.1), (.72, -.33, .1), (.70, -.42, .26)], .008, bk, 6, 4); t.rod(.022, .06, bk, (.70, -.42, .24), (70, 0, 0)); t.finish(256, 56)
def idoor(name, col=0x6f7c80):
    """the Institute's door: painted steel, wired glass, a steel frame"""
    t = Thing(name); e, fr, st = enamel(col, streak=.35, grime=.65), enamel(0x595f60, grime=.6), steel(); w, h = .96, 2.1
    for s in (-1, 1): t.box((.10, .23, h + .01), fr, (s * (w / 2 + .05), 0, 0), b=.012)
    t.box((w + .2, .24, .10), fr, (0, 0, h), b=.012); t.box((w, .055, h - .01), e, (0, .03, .005), b=.006); t.box((w - .16, .02, .32), st, (0, -.002, .06), b=.004); g = Face(.24, .8, 0x4c5a5c, 300)
    [g.p.line([(i * 9 - g.H, 0), (i * 9, g.H)], fill=(120, 130, 128)) or g.p.line([(i * 9, 0), (i * 9 - g.H, g.H)], fill=(120, 130, 128)) for i in range(60)]; g.q.rectangle([0, 0, g.W, g.H], fill=70)
    t.box((.30, .03, .86), fr, (.2, -.006, 1.05), b=.006); t.plate(.24, .8, g.mat(grime=.4), (.2, -.0225, 1.48)); t.rod(.035, .02, st, (-.38, -.0, 1.02), (90, 0, 0), 12); t.tube([(-.38, -.02, 1.02), (-.38, -.055, 1.02), (-.27, -.058, 1.02)], .010, st, 8, smooth=False); [t.box((.03, .03, .12), st, (w / 2 - .005, -.01, z)) for z in (.25, 1.0, 1.8)]; t.finish(192, 48)

def files(name, op):
    t = Thing(name); e, st = enamel(0x8e938c if not op else 0x8a8474, streak=.2), steel(); W, D, H = .47, .62, 1.33; t.box((W, D, H), e, (0, .02, 0), b=.008)
    for i in range(4):
        z = .05 + i * .318; y = -.30 if not (op and i == 2) else -.62
        if op and i == 2: t.box((W - .05, .34, .26), e, (0, -.44, z + .02), b=.004); [t.box((W - .10, .008, .22 + .015 * (k % 3)), mat('hessian_230', [0xb89c64, 0xc4b288, 0xa88450][k % 3], .4, .5, (.8, .9), grime=.2), (0, -.58 + k * .028, z + .05), (6, 0, 0), b=0) for k in range(11)]
        t.box((W - .03, .025, .30), e, (0, y, z), b=.007); t.box((.10, .012, .045), st, (0, y - .015, z + .2), b=.003); t.box((.085, .004, .032), paper(), (0, y - .022, z + .206), b=0); t.tube([(-.06, y - .012, z + .13), (-.05, y - .04, z + .125), (.05, y - .04, z + .125), (.06, y - .012, z + .13)], .006, st, 6, smooth=False)
    t.box((.3, .22, .05), paper(0xc8bc98), (.02, .05, H), (0, 0, 8), b=.003); t.box((.26, .34, .03), paper(), (-.03, .1, H + .05 if 0 else H + .05), (0, 0, -12), b=.003); t.finish(192, 48)
def shelf_full(name, seed):
    """a steel rack loaded to the top: binders, archive boxes, reels of tape, a machine or two"""
    t = Thing(name); R = random.Random(seed); st = enamel(0x5c656a, grime=.6); W, D, H = 1.25, .46, 2.15
    for x in (-1, 1):
        for y in (-1, 1): t.box((.04, .04, H), st, (x * (W / 2 - .02), y * (D / 2 - .02), 0), b=.004)
    B = [bake_lite(c) for c in (0x2f3336, 0x6e2a22, 0x35506a, 0x8a7a50, 0x4c5a4e)]; bx = [mat('hessian_230', c, .6, .5, (.8, .95), grime=.45) for c in (0xa88a5c, 0xb89c70)]; pp = paper(); lab = paper(0xe4dcc6)
    for i in range(5):
        z = .08 + i * .47; t.box((W - .02, D, .03), st, (0, 0, z), b=.004); x = -W / 2 + .06; z += .03
        if i == 4: continue
        while x < W / 2 - .16:
            k = R.random()
            if k < .5:
                n = R.randint(3, 7); c = R.choice(B)
                for j in range(n):
                    if x > W / 2 - .1: break
                    w = .055 + R.random() * .02; t.box((w - .004, .28, .31), c, (x + w / 2, -.04, z), (0, R.choice([0, 0, 0, 5]), 0), b=.006); t.box((w * .6, .003, .10), lab, (x + w / 2, -.181, z + .14), b=0); x += w
            elif k < .85: w = .36; w = min(w, W / 2 - .06 - x); t.box((w - .02, .36, .25), R.choice(bx), (x + w / 2, -.01, z), b=.006); t.box((w - .01, .37, .05), R.choice(bx), (x + w / 2, -.01, z + .22), b=.006); t.box((.12, .003, .07), lab, (x + w / 2, -.193, z + .09), b=0); x += w
            else: [t.rod(.15, .035, R.choice(B), (x + .16, .0, z + j * .038), n=16) for j in range(R.randint(3, 7))]; x += .33
            x += .02
    t.box((.4, .3, .26), bx[0], (-.35, 0, 1.99), (0, 0, 6), b=.006); t.box((.36, .3, .2), bx[1], (.25, .02, 1.99), (0, 0, -5), b=.006); t.finish(256, 64)

def coffee(name):
    t = Thing(name); W = 2.0; e, st, bk, ok = enamel(0x7d8688), steel(), black(), oak(); t.box((W, .56, .82), e, (0, .02, .06), b=.01); t.box((W - .06, .48, .06), bk, (0, .03, 0)); t.box((W + .04, .64, .045), mat('wood_table_001', 0x6e4a30, .9, 1.1, (.3, .5), chip=0xa88460, own=.3), (0, 0, .88), b=.01)
    for i in range(4): x = -.75 + i * .5; t.box((.46, .02, .66), enamel(0x7d8688), (x, -.265, .14), b=.008); t.tube([(x + .17, -.28, .62), (x + .17, -.30, .61), (x + .17, -.30, .50), (x + .17, -.28, .49)], .007, st, 6, smooth=False)
    # the machine: a chromed urn with its gauge glass, two glass pots on their plates
    ch = steel(0xc4cacc, grime=.3); t.box((.5, .4, .06), bk, (-.62, .04, .925)); t.lathe([(0, 0), (.15, 0), (.16, .02), (.16, .38), (.15, .41), (.10, .45), (.03, .47), (.03, .51), (0, .51)], ch, (-.72, .06, .985), n=20); t.lathe([(0, 0), (.12, 0), (.125, .02), (.125, .30), (.11, .33), (.03, .36), (0, .37)], ch, (-.43, .06, .985), n=18); [t.box((.03, .07, .03), bk, (x, -.12, 1.05)) for x in (-.72, -.43)]; f = Face(.12, .12, 0xb8bcbc, 400); f.gauge(.06, .06, .045); t.plate(.1, .1, f.mat(), (-.72, -.103, 1.26))
    t.box((.36, .34, .40), enamel(0x3a3e40), (.05, .06, .925), b=.015); t.box((.30, .05, .2), bk, (.05, -.12, .99)); g = Face(.32, .13, 0x2a2d30, 420, 9); [g.btn(.02 + i * .06, .03, .05, .045, [0xd8d2bc, 0xb8402c][i == 0], i == 0) for i in range(3)]; g.lamp(.25, .05, .014, 0xe8402a); t.plate(.32, .12, g.mat(), (.05, -.1125, 1.25)); br = mat('metal_plate_02', 0x2a1810, .4, .5, (.05, .1), grime=.1); t.lathe([(0, 0), (.065, 0), (.08, .03), (.08, .10), (.05, .15), (.05, .17), (0, .17)], br, (.05, -.13, .995), n=14)
    cup = [mat('white_plaster_02', c, .3, .3, (.15, .3), grime=.3) for c in (0xd8d2c0, 0x9c3a2c, 0x3f5666)]; R = random.Random(3)
    for i in range(9): x, y = .42 + (i % 4) * .11 + R.random() * .02, -.12 + (i // 4) * .12; t.lathe([(0, 0), (.036, 0), (.04, .01), (.04, .09), (.034, .09), (.034, .02), (0, .02)], cup[i % 3 if i % 4 else 0], (x, y, .925), n=12); t.tube([(x + .038, y, .945), (x + .068, y, .95), (x + .068, y, .985), (x + .038, y, .995)], .006, cup[i % 3 if i % 4 else 0], 5, 2)
    t.box((.12, .12, .16), mat('hessian_230', 0xc0b088, .3), (.9, .1, .925)); t.box((.2, .14, .08), paper(), (.86, -.14, .925), (0, 0, 14)); t.lathe([(0, 0), (.05, 0), (.05, .12), (.03, .15), (0, .15)], brass(), (.36, .16, .925), n=12)
    [t.lathe([(0, 0), (.055, 0), (.055, .15), (.05, .16), (0, .16)], bake_lite(c), (.62 + i * .13, .2, .925), n=12) for i, c in enumerate((0x9c3a2c, 0xc8a040, 0x3f5666))]; t.finish(384, 80)
def cooler(name):
    t = Thing(name); e = enamel(0xb8bab0); t.box((.34, .34, .98), e, (0, 0, 0), b=.015); t.box((.28, .02, .3), black(), (0, -.172, .6)); [t.box((.03, .06, .03), bake_lite(c), (x, -.2, .82)) for x, c in ((-.06, 0x35506a), (.06, 0x9c3a2c))]; t.box((.26, .1, .02), steel(), (0, -.2, .6)); g = mat('metal_plate_02', 0x9cbccc, .5, .25, (.05, .1), grime=.1); t.lathe([(0, 0), (.05, 0), (.05, .06), (.13, .13), (.135, .16), (.13, .22), (.135, .28), (.13, .34), (.135, .38), (.11, .42), (0, .43)], g, (0, 0, .97), n=18); t.finish(128, 40)
def rails(name):
    """three metres of gantry: an I-beam edge, tread plate, a tube railing with a toe board"""
    t = Thing(name); L = 3.2; b_ = enamel(0x4e585e, grime=.7, streak=.3); y_ = mat('blue_metal_plate', 0xa08238, .8, .5, (.35, .55), chip=0x5c4a3c, chips=.8, cw=.01, grime=.6); [t.box((L, .16, .022), b_, (0, 0, z), b=.004) for z in (-.24, -.022)]; t.box((L, .02, .24), b_, (0, 0, -.24), b=0); [t.box((.012, .15, .2), b_, (x, 0, -.22), b=0) for x in (-1.2, 0, 1.2)]
    t.box((L, .015, .11), b_, (0, -.02, .0), b=.003)
    for x in (-1.55, -.52, .52, 1.55): t.tube([(x, -.02, 0), (x, -.02, 1.05)], .021, y_, 8, smooth=False); t.box((.09, .09, .012), b_, (x, -.02, 0))
    for z in (.55, 1.05): t.tube([(-L / 2, -.02, z), (0, -.02, z), (L / 2, -.02, z)], .021, y_, 8, smooth=False)
    t.finish(192, 48, maxedge=.55)
def ibeam(name):
    t = Thing(name); L = 3.0; b_ = mat('metal_plate_02', 0x5a5450, 1.6, .9, (.4, .6), .3, chip=0x8a6040, chips=.6, grime=.7, streak=.3); [t.box((L, .26, .03), b_, (0, 0, z), b=.005) for z in (0, .37)]; t.box((L, .026, .4), b_, (0, 0, 0), b=0); [t.box((.02, .24, .36), b_, (x, 0, .02), b=.003) for x in (-1.0, 1.0)]; [t.box((.3, .035, .26), b_, (s * 1.42, 0, .07), b=.004) for s in (-1, 1)]; t.bolts([(s * 1.42 + a, -.02, z) for s in (-1, 1) for a in (-.09, .09) for z in (.13, .2, .27)], .016, steel(), (90, 0, 0)); t.finish(192, 40, maxedge=.55)
def tray(name):
    t = Thing(name); L = 2.4; s_ = steel(0x868c8e, grime=.6); [t.box((L, .012, .07), s_, (0, y, 0), b=.002) for y in (-.2, .2)]; [t.box((.03, .4, .012), s_, (-L / 2 + .15 + i * .3, 0, 0), b=0) for i in range(8)]; R = random.Random(2)
    for i, (r, c) in enumerate([(.022, 0x222426), (.016, 0x6e2a22), (.022, 0x222426), (.013, 0xb08a48), (.018, 0x2f4456), (.024, 0x222426), (.014, 0xb8b2a0), (.019, 0x222426), (.015, 0x7a3a24), (.02, 0x2a2c2e)]): y = -.17 + i * .037; t.tube([(-L / 2, y, .03 + r), (-L / 4, y + R.uniform(-.02, .02), .03 + r + R.random() * .02), (0, y + R.uniform(-.02, .02), .03 + r), (L / 4, y + R.uniform(-.02, .02), .035 + r), (L / 2, y, .03 + r)], r, bake_lite(c), 6, 3)
    for x in (-.8, .8): [t.tube([(x, y, .0), (x, y, .75)], .007, s_, 5, smooth=False) for y in (-.21, .21)]; t.box((.04, .46, .02), s_, (x, 0, -.02))
    t.finish(192, 56)
def duct_r(name):
    t = Thing(name); L = 1.6; s_ = mat('corrugated_iron', 0x949a9c, 2.0, .5, (.35, .5), .6, chip=0xc8ccce, chips=.3, grime=.6, streak=.25); t.box((L - .04, .7, .5), s_, (0, 0, -.25), b=.006); [t.box((.035, .78, .58), steel(0x7e8688), (s * (L / 2 - .018), 0, -.29), b=.006) for s in (-1, 1)]; [t.box((L - .1, .012, .012), s_, (0, s * .352, -.006), (0, a, 0), b=0) for s in (-1, 1) for a in (17, -17)]; f = Face(.9, .3, 0x6a7072, 200); f.panel(0, 0, .9, .3, 0x7a8082); f.vent(.04, .04, .82, .22, 9); t.plate(.9, .3, f.mat(), (0, -.3535, 0)); t.plate(.9, .3, f.mat(), (0, 0, -.2535), (90, 0, 0)); [t.tube([(x, y, .24), (x, y, .75)], .007, steel(), 5, smooth=False) for x in (-.5, .5) for y in (-.3, .3)]; t.finish(192, 40)
def duct_c(name):
    t = Thing(name); L = 1.6; s_ = mat('corrugated_iron', 0x949a9c, 1.6, .5, (.3, .5), .7, chip=0xc8ccce, chips=.3, grime=.6); pr = [(.0, 0)] + [(.30 + (.008 if i % 4 == 0 else 0), i * L / 32) for i in range(33)] + [(0, L)]; t.lathe(pr, s_, (-L / 2, 0, 0), (0, 90, 0), 18); [t.lathe([(.29, 0), (.345, 0), (.345, .035), (.29, .035)], steel(0x7e8688), (x, 0, 0), (0, 90, 0), 18) for x in (-L / 2, L / 2 - .035)]; t.tube([(0, math.cos(a) * .32, math.sin(a) * .32) for a in np.linspace(0, 2 * PI, 14, endpoint=False)], .012, steel(), 5, 2, True); t.tube([(0, 0, .32), (0, 0, .8)], .01, steel(), 5, smooth=False); t.finish(192, 40)
def pipes(name):
    t = Thing(name); L = 2.4; P = [(.075, -.24, 0xa8a48e), (.05, 0, 0x8c2f24), (.06, .2, 0x6f7a7e), (.028, .33, 0xa86a3c)]
    for r, y, c in P: m = mat('blue_metal_plate', c, 1.0, .7, (.35, .6), .1 if c != 0xa86a3c else .8, chip=0x8a8278, chips=.5, grime=.65); t.tube([(-L / 2, y, 0), (0, y, 0), (L / 2, y, 0)], r, m, 10, smooth=False); [t.lathe([(r, 0), (r * 1.55, 0), (r * 1.55, .035), (r, .035)], m, (x, y, 0), (0, 90, 0), 12) for x in (-L / 2 + .3, L / 2 - .5)] if r > .04 else None
    [t.box((.05, .72, .04), steel(), (x, .04, .08)) for x in (-.9, .9)]; w = .13; t.rod(.02, .16, steel(), (.2, 0, .05), n=8); t.tube([(.2 + math.cos(a) * w, math.sin(a) * w, .2) for a in np.linspace(0, 2 * PI, 12, endpoint=False)], .013, mat('blue_metal_plate', 0x8c2f24, .5, .5, chip=0xb0a89c, chips=.7), 6, 2, True); [t.box((.02, w * 2, .015), steel(), (.2, 0, .192), (0, 0, a)) for a in (0, 90)]; t.finish(192, 48, maxedge=.5)

def phone(name, c=0x232527):
    t = Thing(name); b_ = bake_lite(c); t.ext([(-.11, 0), (.10, 0), (.10, .10), (.04, .115), (-.11, .035)], .19, b_, b=.012); f = Face(.11, .11, c, 700); X = f.W / 2; f.p.ellipse([2, 2, f.W - 2, f.H - 2], fill=(200, 196, 180)); [f.p.ellipse([X + math.cos(a) * X * .66 - 8, X + math.sin(a) * X * .66 - 8, X + math.cos(a) * X * .66 + 8, X + math.sin(a) * X * .66 + 8], fill=(28, 28, 28)) for a in np.linspace(.8, 6.0, 10)]; f.p.ellipse([X * .65, X * .65, X * 1.35, X * 1.35], fill=(180, 60, 40)); t.plate(.11, .11, f.mat(grime=.1), (0, -.045, .082), (-62, 0, 0)); [t.box((.03, .05, .03), b_, (s * .06, .06, .1)) for s in (-1, 1)]; t.tube([(-.12, .06, .14), (-.09, .06, .158), (0, .06, .165), (.09, .06, .158), (.12, .06, .14)], .014, b_, 8, 3); [t.lathe([(0, 0), (.032, 0), (.028, .04), (.012, .05), (0, .05)], b_, (s * .115, .06, .115), n=10) for s in (-1, 1)]; t.tube([(-.1, .05, .1), (-.16, .02, .03), (-.14, -.05, .01), (-.18, .08, .01), (-.1, .1, .03)], .006, b_, 5, 6); t.finish(96, 32)
def papers(name, kind):
    t = Thing(name); R = random.Random(kind); s_ = Face(.21, .297, 0xe2dac4, 500, kind); [s_.rect(.02, .03 + i * .011, .06 + R.random() * .1, .003, 0x5a5448) for i in range(20) if i % 7 != 6]; s_.rect(.13, .19, .06, .05, 0x8a8272); pg = s_.mat(grime=.15); pp = paper()
    if kind == 1:
        t.box((.24, .32, .018), mat('hessian_230', 0xb89c64, .4), (-.18, 0, 0), (0, 0, 8), b=.002); t.box((.21, .297, .012), pp, (-.18, 0, .018), (0, 0, 5), b=0); t.plate(.21, .297, pg, (-.18, 0, .0305), (-90, 0, 5)); t.plate(.21, .297, pg, (.10, .04, .002), (-90, 0, -14)); t.plate(.21, .297, pg, (.17, -.03, .004), (-90, 0, 9)); m = mat('white_plaster_02', 0xd8d2c0, .3, .3, (.15, .3), grime=.4); t.lathe([(0, 0), (.036, 0), (.041, .01), (.041, .095), (.035, .095), (.035, .07), (0, .07)], m, (.32, .12, 0), n=14); t.tube([(.358, .12, .02), (.388, .12, .03), (.388, .12, .065), (.358, .12, .078)], .006, m, 5, 2); t.tube([(.05, -.12, .008), (.18, -.10, .008)], .004, bake_lite(0x9c3a2c), 6, smooth=False)
    elif kind == 2:
        z = 0
        for i, c in enumerate((0x35506a, 0x6e2a22, 0x2f3336, 0x8a7a50)): t.box((.25, .32, .045), bake_lite(c), (-.1 + R.random() * .02, 0, z), (0, 0, R.uniform(-8, 8)), b=.005); z += .046
        t.plate(.21, .297, pg, (-.09, 0, z + .002), (-90, 0, 12)); t.lathe([(0, 0), (.06, 0), (.065, .025), (.055, .025), (.05, .008), (0, .008)], mat('metal_plate_02', 0x4a5a5e, .3, .3, (.1, .2), grime=.5), (.2, -.05, 0), n=14); [t.tube([(.2 + math.cos(a) * .02, -.05 + math.sin(a) * .02, .012), (.2 + math.cos(a) * .06, -.05 + math.sin(a) * .06, .028)], .004, paper(0xe8e0d0), 5, smooth=False) for a in (.5, 2.2, 4)]; t.plate(.21, .297, pg, (.2, .14, .002), (-90, 0, -30))
    else: # continuous paper in a fanfold heap
        for i in range(26): t.box((.37, .28, .0045), pp, (R.uniform(-.004, .004), R.uniform(-.004, .004), i * .0045), b=0)
        g = Face(.37, .28, 0xe2dac4, 400, 9); [g.rect(0, i * .028, .37, .014, 0xc8d4c4) for i in range(10)]; [g.rect(.03, .008 + i * .014, .1 + R.random() * .2, .004, 0x5a5448) for i in range(19)]; t.plate(.37, .28, g.mat(grime=.1), (0, 0, .1185), (-90, 0, 0))
    t.finish(128, 48)
def floorlamp(name):
    """a parlour lamp: a turned brass stand and a pleated shade. It has no business here."""
    t = Thing(name); b_ = brass(); t.lathe([(0, 0), (.15, 0), (.155, .015), (.13, .035), (.05, .05), (.025, .09), (.02, .3), (.03, .33), (.02, .36), (.014, .7), (.024, .74), (.013, .78), (.012, 1.3), (.02, 1.32), (0, 1.33)], b_, n=16); sh = Face(1.4, .36, 0xe8cf94, 200); [sh.rect(i * .035, 0, .012, .36, 0xcfae6c) for i in range(40)]; sh.q.rectangle([0, 0, sh.W, sh.H], fill=210); sh.q.rectangle([0, 0, sh.W, 8], fill=120); m = sh.mat(grime=.1); n = 18; P, F = [], []
    for z, r in ((1.22, .25), (1.55, .14)): P += [(math.cos(i / n * 2 * PI) * r * (1 + .03 * (i % 2)), math.sin(i / n * 2 * PI) * r * (1 + .03 * (i % 2)), z) for i in range(n)]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; me = bpy.data.meshes.new('s'); me.from_pydata(P, [], F); u = me.uv_layers.new(name='face'); [setattr(u.data[i * 4 + k], 'uv', q) for i in range(n) for k, q in enumerate(((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1)))]; t.put(me, m); t.tube([(0, 0, 1.3), (0, 0, 1.6)], .006, b_, 5, smooth=False); t.finish(128, 40)
def lamp(name):
    """a desk lamp on two arms: a weighted foot, sprung arms of steel bar, a deep enamelled shade with its bulb showing"""
    t = Thing(name); e, st, bk_ = enamel(0x5c6a68, chip=0xb8bcb4, grime=.45), steel(0xb4b8b6), black(); g = mat('leather_white', 0xffe2a8, glow=0xffe2a8)
    t.lathe([(0, 0), (.105, 0), (.11, .012), (.10, .03), (.05, .042), (.03, .05), (0, .05)], e, n=20); t.rod(.017, .05, st, (0, 0, .045)); A, B, C = (0, 0, .09), (-.10, .16, .42), (.075, -.10, .70)
    for a, b in ((A, B), (B, C)):
        for s in (-1, 1): t.tube([(a[0] + s * .016, a[1], a[2]), (b[0] + s * .016, b[1], b[2])], .0085, st, 6, smooth=False)
        t.tube([tuple(a[i] + (b[i] - a[i]) * .12 for i in range(3)), tuple(a[i] + (b[i] - a[i]) * .55 for i in range(3))], .013, bk_, 6, smooth=False)
    for p in (A, B, C): t.rod(.026, .056, bk_, (p[0] - .028, p[1], p[2]), (0, 90, 0), 12)
    k = (24, -10, 0); t.lathe([(0, .16), (.030, .16), (.045, .145), (.052, .09), (.085, .06), (.125, -.03), (.130, -.045), (.121, -.045), (.08, .05), (0, .07)], e, (.10, -.15, .62), k, 20); t.lathe([(0, .045), (.03, .03), (.04, -.005), (.028, -.032), (0, -.04)], g, (.10, -.15, .62), k, 12); t.lathe([(0, .19), (.012, .19), (.016, .16), (0, .16)], bk_, (.10, -.15, .62), k, 10); t.finish(128, 40)
def pinboard(name):
    t = Thing(name); R = random.Random(6); W, H = 1.9, 1.15; t.box((W, .03, H), mat('hessian_230', 0x8a6a48, .5, 1.2, (.9, 1), grime=.3), (0, 0, 0), b=0); ok = oak(0x7a5434)
    for z in (-.02, H - .03): t.box((W + .05, .05, .05), ok, (0, -.005, z), b=.006)
    for s in (-1, 1): t.box((.05, .05, H + .02), ok, (s * W / 2, -.005, -.01), b=.006)
    pins = []
    for i in range(15):
        k = R.randrange(4); w, h = [(.21, .28), (.28, .2), (.16, .13), (.36, .26)][k]; f = Face(w, h, [0xe2dac4, 0xd8cca8, 0xe8e4d8, 0xc8bc98][k], 420, i)
        if k == 2: f.rect(.01, .01, w - .02, h - .035, R.choice([0x5a4a34, 0x3c4448, 0x8a7a4c])); [f.rect(.02 + R.random() * .09, .02 + R.random() * .05, .02 + R.random() * .03, .02 + R.random() * .03, R.choice([0xa89868, 0x24282a, 0x6a5a40])) for _ in range(6)]
        elif k == 3: [f.p.line([*f.u(R.random() * w, R.random() * h), *f.u(R.random() * w, R.random() * h)], fill=(70, 80, 84), width=2) for _ in range(10)]; [f.rect(R.random() * .25, R.random() * .18, .05 + R.random() * .06, .04 + R.random() * .04, 0xb0a888, 0, 0x4a4a44) for _ in range(6)]
        else: [f.rect(.02, .025 + j * .013, .05 + R.random() * (w - .1), .004, 0x5a5448) for j in range(int(h / .013) - 3)]
        x, z = -W / 2 + .2 + (i % 5) * .375 + R.uniform(-.05, .05), .2 + (i // 5) * .36 + R.uniform(-.04, .04); t.plate(w, h, f.mat(grime=.15), (x, -.018 - i * .0006, z), (0, R.uniform(-5, 5), 0)); t.lathe([(0, 0), (.01, 0), (.01, .012), (0, .014)], bake_lite(0xb03424), (x, -.02 - i * .0006, z + h / 2 - .02), (90, 0, 0), 6); pins.append((x, -.03, z + h / 2 - .02))
    for a, b_ in ((0, 7), (7, 13), (13, 4), (7, 9), (2, 6)): t.tube([pins[a], pins[b_]], .003, bake_lite(0xa02c20), 4, smooth=False)
    t.finish(320, 72)
def bed(name):
    t = Thing(name); f = enamel(0xc2c0b4); sh = mat('hessian_230', 0xd2cfc2, .4, .5, (.9, 1), grime=.35); bl = mat('poly_wool_herringbone', 0x5e6c74, .5, .9, (.9, 1), grime=.35)
    for y, h in ((-1.0, .85), (1.0, 1.05)): t.tube([(-.45, y, 0), (-.45, y, h - .06), (-.39, y, h), (.39, y, h), (.45, y, h - .06), (.45, y, 0)], .02, f, 8, 3); [t.tube([(x, y, .42), (x, y, h)], .009, f, 6, smooth=False) for x in (-.25, -.08, .08, .25)]
    for s in (-1, 1): t.tube([(s * .43, -1, .42), (s * .43, 1, .42)], .018, f, 6, smooth=False)
    t.box((.86, 1.92, .16), sh, (0, 0, .43), b=.04); t.box((.92, 1.2, .05), bl, (0, -.34, .565), b=.022); [t.box((.02, 1.16, .2), bl, (s * .455, -.34, .4), b=.008) for s in (-1, 1)]; t.box((.6, .36, .12), sh, (0, .72, .58), (6, 0, 4), b=.05); t.finish(192, 48)
def vitals(name):
    """the stand beside the bed: a tube of green light, its leads, a bottle on a hook"""
    t = Thing(name); st, e, bk = steel(), enamel(0xa8a698), black(); [t.box((.5, .04, .03), st, (0, 0, .06), (0, 0, a)) for a in (0, 90)]; [t.rod(.03, .03, bk, (math.cos(rad(a)) * .24, math.sin(rad(a)) * .24, .02), n=8) for a in range(0, 360, 90)]; t.tube([(0, 0, .06), (0, 0, 1.9)], .015, st, 8, smooth=False); t.box((.4, .32, .3), e, (0, -.02, 1.0), b=.02); f = Face(.38, .28, 0x4a4f50, 420, 3); f.panel(0, 0, .38, .28, 0x4a4f50); [f.knob(.33, .05 + i * .06, .02) for i in range(4)]; t.plate(.38, .28, f.mat(), (0, -.1815, 1.15)); t.anchor('scope', .24, .2, (-.04, -.186, 1.15)); t.tube([(-.16, 0, 1.84), (0, 0, 1.9), (.16, 0, 1.84)], .008, st, 6, 4); t.lathe([(0, 0), (.045, .02), (.045, .16), (.02, .19), (0, .19)], mat('metal_plate_02', 0xc0ccc8, .3, .3, (.05, .1), grime=.1), (.16, 0, 1.63), n=12); t.tube([(.16, 0, 1.63), (.18, -.05, 1.2), (.3, -.1, .8), (.5, -.05, .75)], .005, bake_lite(0xb8b4a4), 5, 6); t.finish(192, 48)
def reelcart(name):
    t = Thing(name); f, bk = enamel(0x6f7a80), black(); W, D = .95, .5
    for x in (-1, 1): t.tube([(x * W / 2, -D / 2, .1), (x * W / 2, -D / 2, .92), (x * W / 2, D / 2, .92), (x * W / 2, D / 2, .1)], .016, f, 8, smooth=False); [t.rod(.05, .03, bk, (x * W / 2 + .015, y * D / 2, .05), (0, 90, 0), 12) for y in (-1, 1)]
    for z in (.18, .5, .86): t.box((W, D, .02), f, (0, 0, z)); [t.box((W, .012, .05), f, (0, y * D / 2, z)) for y in (-1, 1)]
    R = random.Random(5); c = [bake_lite(q) for q in (0x2f3336, 0x9c3a2c, 0x3f5666, 0xb8a878)]; st = steel(0xb8bec0)
    for z in (.2, .52): [t.lathe([(0, 0), (.145, 0), (.15, .006), (.15, .026), (.145, .032), (0, .032)], c[R.randrange(4)], (-W / 2 + .07 + i * .042, 0, z + .152), (0, 90 + (0 if i % 6 else 4), 0), 16) for i in range(19)]
    for i, x in enumerate((-.28, .06)): [t.lathe([(0, 0), (.15, 0), (.15, .03), (0, .03)], c[(i + j) % 4] if j < 3 else st, (x + R.uniform(-.01, .01), R.uniform(-.02, .02), .88 + j * .032), n=20) for j in range(4 + i)]; t.lathe([(.04, 0), (.05, .004), (.05, .02), (0, .02)], c[1], (x, 0, .88 + (4 + i) * .032), n=12)
    t.box((.24, .32, .02), paper(), (.34, 0, .88), (0, 0, 10), b=.002); t.finish(256, 64)
def lockers(name):
    t = Thing(name); e = enamel(0x68767c, streak=.3, grime=.6); st = steel(); t.box((1.2, .5, .1), black(), (0, .02, 0)); t.box((1.2, .5, 1.85), e, (0, .02, .1), b=.008)
    for i in range(3): x = -.4 + i * .4; t.box((.385, .022, 1.8), e, (x, -.235, .125), b=.007); [t.box((.2, .012, .012), black(), (x, -.247, z)) for z in (1.62, 1.66, 1.70, .3, .34, .38)]; t.box((.03, .03, .12), st, (x + .14, -.25, 1.0)); t.box((.09, .004, .045), paper(), (x, -.248, 1.5), b=0)
    t.box((.5, .4, .3), mat('hessian_230', 0xa88a5c, .6, .5), (-.2, .02, 1.95), (0, 0, 8)); t.finish(192, 48)
def horn(name): t = Thing(name); e, st = enamel(0x9a9e98, grime=.6), steel(); t.lathe([(0, 0), (.05, 0), (.06, .06), (.07, .16), (.13, .28), (.22, .36), (.235, .37), (.21, .355), (.06, .14), (0, .13)], e, (0, 0, 0), (90, 0, 0), 18); t.box((.05, .05, .3), st, (0, .02, -.03)); t.box((.16, .03, .16), st, (0, .04, .25)); t.finish(96, 32)
def typewriter(name):
    t = Thing(name); b_ = enamel(0x3e474a, chip=0x9a9a90); t.ext([(-.2, 0), (.16, 0), (.16, .16), (.06, .18), (.0, .10), (-.2, .05)], .36, b_, b=.012); k = Face(.3, .12, 0x24282a, 600, 4); [k.btn(.01 + i * .026 + j * .005, .008 + j * .028, .022, .022, 0xd8d2bc) for i in range(10) for j in range(4)]; t.plate(.3, .12, k.mat(grime=.1), (0, -.125, .083), (-73, 0, 0)); t.rod(.022, .42, black(), (-.21, .1, .2), (0, 90, 0), 12); [t.rod(.03, .03, black(), (x, .1, .2), (0, 90, 0), 10) for x in (-.24, .21)]; p = Face(.22, .26, 0xe4dcc8, 500, 2); [p.rect(.02, .05 + i * .016, .05 + p.r.random() * .11, .004, 0x4a443a) for i in range(9)]; t.plate(.22, .26, p.mat(grime=.1), (0, .125, .33), (-12, 0, 0)); t.finish(128, 40)

T = dict(lamp=lamp, console_a=lambda n: console(n, 'a'), console_b=lambda n: console(n, 'b'), console_c=lambda n: console(n, 'c'), chair=lambda n: chair(n, HIDE), tape=tape, reel=reel, cpu_a=lambda n: cpu(n, 1), cpu_b=lambda n: cpu(n, 2), scope=scope, screen=screen, lightbox=lightbox, airlock=airlock, airdoor=airdoor, window=window, idoor=idoor,
         files=lambda n: files(n, False), files_open=lambda n: files(n, True), shelf_a=lambda n: shelf_full(n, 1), shelf_b=lambda n: shelf_full(n, 8), coffee=coffee, cooler=cooler, rails=rails, ibeam=ibeam, tray=tray, duct_r=duct_r, duct_c=duct_c, pipes=pipes, phone=phone, papers_a=lambda n: papers(n, 1), papers_b=lambda n: papers(n, 2), fanfold=lambda n: papers(n, 3),
         floorlamp=floorlamp, pinboard=pinboard, bed=bed, vitals=vitals, reelcart=reelcart, lockers=lockers, horn=horn, typewriter=typewriter)
if __name__ == '__main__':
    F = json.load(open(os.environ['HALL_LIST'])) if os.environ.get('HALL_LIST') else {}
    names = sys.argv[1:] or [*T, *('found:' + k for k in F)]
    for n in names:
        try:
            if n.startswith('found:'): k = n[6:]; a = F[k]; found(k, a[0], a[1], a[2], a[3], a[4], a[5] if len(a) > 5 else '', bright=dict(armchair=.55, chair_wood=.5, nightstand=1.5).get(k, 1.0))
            else: T[n](n)
        except Exception: import traceback; print('FAIL', n, traceback.format_exc()[-900:], flush=True)
