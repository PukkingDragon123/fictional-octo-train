"""
THE HALL AND ITS FLOORS. Lays out the control hall (its concrete, steel and tiles; where every thing stands), the slab under
each floor as the camera will see it cut through, and what is wrong on each floor further down; then has Cycles light it,
once, for good. Three kinds of light are baked into the three colours of one picture so the game can turn each up, down or
another colour by itself: red the ceiling's tubes, green every lamp, green-blue apart the great screen (blue).
    python room.py <out dir> <floor ...>       floors 0 (the hall as it should be), 1, 2 ... (HALL_SRC, HALL_WORK: hk.py)
    -> room.glb is not needed: hall<f>.bin (geometry, placements) + hall<f>_l.png (light on the walls) + hall<f>_v.png (light on the things)
Game axes here: x right, y up, z towards the viewer; the great wall at z = ZW, the building cut open at z = ZC.
"""
import sys, os, json, math, random, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hk import *
from tiles import LAYERS, noise
LI = {n: i for i, (n, _) in enumerate(LAYERS)}
ZW, ZC, HX, HR, SLAB = -9.0, 1.5, 9.4, 7.6, 1.5; PITCH = HR + SLAB
GLASS = dict(x=0, y=2.0, w=8.4, h=4.9); SK = 1.0     # the great screen's glass; how much its housing is scaled
UX, AX = -7.62, 7.7                                         # the unit room's window, the airlock

# ------------------------------------------------------------------ walls
class Shell:
    def __init__(s): s.v, s.f, s.l = [], [], []
    def q(s, a, b, c, d, layer): n = len(s.v); s.v += [a, b, c, d]; s.f.append((n, n + 1, n + 2, n + 3)); s.l.append(LI[layer] if isinstance(layer, str) else layer)
    def poly(s, ps, layer): n = len(s.v); s.v += ps; s.f.append(tuple(range(n, n + len(ps)))); s.l.append(LI[layer])
    def bx(s, x0, x1, y0, y1, z0, z1, layer, skip='', top=None):
        """a block; skip: faces nobody can see (l r b t n f: left right bottom top near far)"""
        if 'l' not in skip: s.q((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), layer)
        if 'r' not in skip: s.q((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), layer)
        if 'b' not in skip: s.q((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), layer)
        if 't' not in skip: s.q((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), top or layer)
        if 'n' not in skip: s.q((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), layer)
        if 'f' not in skip: s.q((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), layer)
    def pier(s, x0, x1, y0, y1, z0, z1, layer, c=.06):
        """an upright block with its two near corners taken off"""
        P = [(x0, z0), (x0, z1 - c), (x0 + c, z1), (x1 - c, z1), (x1, z1 - c), (x1, z0)]
        for (a, b), (d, e) in zip(P, P[1:]): s.q((a, y0, b), (d, y0, e), (d, y1, e), (a, y1, b), layer)
    def mesh(s, name): me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in s.v], [], s.f); a = me.attributes.new('layer', 'INT', 'FACE'); a.data.foreach_set('value', s.l); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def shell(F):
    s = Shell(); hx, zw, zc = HX, ZW, ZC
    s.q((-hx, 0, zc), (hx, 0, zc), (hx, 0, zw), (-hx, 0, zw), 'floor'); s.q((-hx, HR, zw), (hx, HR, zw), (hx, HR, zc), (-hx, HR, zc), 'rough')
    # the great wall, with the unit room's window let into it, a ledge, a skirting, two piers either side of the screen
    a, b, y0, y1 = UX - 1.5, UX + 1.5, 1.25, 3.15
    for x0, x1, p, q in ((-hx, a, 0, HR), (a, b, 0, y0), (a, b, y1, HR), (b, hx, 0, HR)): s.q((x0, p, zw), (x1, p, zw), (x1, q, zw), (x0, q, zw), 'panel')
    for x in (-5.76, 5.76): s.pier(x - .3, x + .3, 0, HR, zw, zw + .62, 'smooth'); s.bx(x - .36, x + .36, 0, .16, zw, zw + .69, 'slate', 'bf'); s.bx(x - .33, x + .33, .16, 1.1, zw + .5, zw + .66, 'steel', 'bf')
    for x0, x1 in ((-hx, -6.06), (6.06, hx)): s.bx(x0, x1, 3.66, 3.94, zw, zw + .22, 'smooth', 'f'); s.bx(x0, x1, 5.9, 6.02, zw, zw + .1, 'smooth', 'f')
    s.bx(-hx, hx, 0, .16, zw, zw + .06, 'slate', 'bf'); s.bx(-5.1, 5.1, 0, .10, zw, zw + 1.35, 'slate', 'bf', 'tread')
    for x in (-hx, hx):
        k = 1 if x < 0 else -1; s.q(*((x, 0, zc if k > 0 else zw), (x, 0, zw if k > 0 else zc), (x, HR, zw if k > 0 else zc), (x, HR, zc if k > 0 else zw)), 'panel')
        X = sorted((x, x + k * .06)); s.bx(*X, 0, .16, zw, zc, 'slate', 'bf'); [s.bx(*sorted((x, x + k * .32)), 0, HR, z - .28, z + .28, 'smooth', 'b') for z in (-6.2, -2.2)]
    # the beams over, the haunches they sit on, two long ones for the rails
    for z in (-6.2, -2.2): s.bx(-hx, hx, HR - .72, HR, z - .24, z + .24, 'smooth', 't'); [s.poly([(k * hx, HR - 1.5, z + d), (k * (hx - .9), HR - .72, z + d), (k * hx, HR - .72, z + d)][::(1 if (k > 0) == (d < 0) else -1)], 'smooth') for k in (-1, 1) for d in (-.24, .24)]; [s.q(*[(k * hx, HR - 1.5, z - .24), (k * (hx - .9), HR - .72, z - .24), (k * (hx - .9), HR - .72, z + .24), (k * hx, HR - 1.5, z + .24)][::k], 'smooth') for k in (-1, 1)]
    for x in (-5.76, 5.76): s.bx(x - .2, x + .2, HR - .5, HR, zw, zc, 'smooth', 'tf')
    # the galleries down both sides
    for k in (-1, 1): X = sorted((k * 6.55, k * hx)); s.bx(*X, 3.56, 3.62, -7.7, zc, 'deck', '', 'tread'); [s.bx(*X, 3.34, 3.56, z - .06, z + .06, 'iron', 't') for z in (-7.6, -6.2, -4.5, -2.8, -1.1)]
    # covers over the cable trench
    s.bx(-6.0, 6.0, 0, .012, -4.62, -4.22, 'tread', 'b'); s.bx(-6.0, 6.0, 0, .012, -7.62, -7.36, 'tread', 'b'); [s.bx(x - .2, x + .2, 0, .012, -7.36, -4.62, 'tread', 'bfn') for x in (-5.9, 5.9)]
    # the unit room behind the glass
    x0, x1, z0, z1, h = -9.25, -5.95, -12.7, zw - .22, 3.25
    s.q((x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0), 'slate'); s.q((x0, h, z0), (x1, h, z0), (x1, h, z1), (x0, h, z1), 'plaster')
    for p, q, l in ((0, 2.15, 'white'), (2.15, h, 'plaster')): s.q((x0, p, z0), (x1, p, z0), (x1, q, z0), (x0, q, z0), l); s.q((x0, p, z1), (x0, p, z0), (x0, q, z0), (x0, q, z1), l); s.q((x1, p, z0), (x1, p, z1), (x1, q, z1), (x1, q, z0), l)
    s.bx(a - .02, a, y0, y1, zw - .24, zw, 'smooth', 'lfn'); s.bx(b, b + .02, y0, y1, zw - .24, zw, 'smooth', 'rfn'); s.q((a, y0, zw), (b, y0, zw), (b, y0, zw - .24), (a, y0, zw - .24), 'smooth'); s.q((a, y1, zw - .24), (b, y1, zw - .24), (b, y1, zw), (a, y1, zw), 'smooth')
    return s

# ------------------------------------------------------------------ where everything stands: (thing, x, y, z, turn about y, turn x, turn z, scale)
def P(n, x, y, z, ry=0, rx=0, rz=0, s=1.0): return [n, x, y, z, ry, rx, rz, s]
def furniture():
    R = random.Random(11); L = []; a = L.append
    a(P('screen', 0, GLASS['y'] - 1.95 * SK, ZW + .38, 0, 0, 0, SK)); a(P('window', UX, 1.25, ZW + .02)); a(P('airlock', AX, 0, ZW + .33, 0, 0, 0, .98)); a(P('airdoor', AX, .04, ZW + .22, 0, 0, 0, .98))
    # the machine under the screen
    x = -4.56
    for n, w in (('tape', .78), ('tape', .78), ('tape', .78), ('cpu_a', .96), ('scope', .70), ('cpu_b', .96), ('scope', .70), ('cpu_a', .96), ('tape', .78), ('tape', .78), ('tape', .78)):
        a(P(n, x + w / 2, .10, ZW + .96, 0, 0, 0, .94 if n != 'tape' else .95)); x += w + .012
        if n == 'tape': [a(P('reel', x - .012 - w / 2 + k * .165 * .95, .10 + 1.25 * .95, ZW + .96 + .302 * .95, 0, 0, R.uniform(0, 360), .95)) for k in (-1, 1)]
    # two rows of consoles either side of the aisle, their chairs as they were left
    K = [('console_a', 1.95), ('console_b', 3.55), ('console_c', 5.15)]
    for z, row in ((-5.75, 0), (-2.75, 1)):
        for s in (-1, 1):
            for i, (n, x) in enumerate(K if (row + (s > 0)) % 2 == 0 else [(K[(i + 1) % 3][0], K[i][1]) for i in range(3)]):
                X = s * x; yaw = -s * [2, 5, 9][i]; zz = z + [0, .05, .22][i]; a(P(n, X, 0, zz, yaw)); a(P('chair', X + R.uniform(-.25, .25), 0, zz + 1.02 + R.uniform(-.08, .3), 180 + R.uniform(-55, 55)))
                k = (i + row * 2 + (s > 0)) % 6; dx = -.5 if n != 'console_c' else -.35; zz += .26
                if k in (0, 3): a(P('papers_a', X + dx * .9, .765, zz + .02, R.uniform(-20, 20)))
                if k in (1, 4): a(P('phone', X + .55, .765, zz - .05, R.uniform(-25, 5)))
                if k in (2,): a(P('papers_b', X + dx, .765, zz, R.uniform(-15, 15)))
                if k in (1, 5, 2): a(P('lamp', X - s * .62, .765, zz - .12, 150 if s > 0 else 30, 0, 0, .72))
                if k in (4,): a(P('fanfold', X + dx, .765, zz, R.uniform(-8, 8)))
    q = [p for p in L if p[0] == 'chair'][6]; q[1:5] = [-1.95, 0, -1.72, 180]     # Dr. Calder's
    # the near desk and the tape trolley, at the edges of the picture
    a(P('desk', -2.72, 0, -.35, 14)); a(P('chair', -2.5, 0, .55, 206)); a(P('lamp', -3.35, .79, -.42, 35, 0, 0, .82)); a(P('typewriter', -2.62, .79, -.33, 180 + 14)); a(P('papers_b', -2.05, .79, -.62, 30)); a(P('thermos', -3.0, .79, -.72, 40)); a(P('papers_a', -3.2, .79, -.05, 12))
    a(P('reelcart', 2.55, 0, -.30, -22)); a(P('carton', 3.35, 0, .15, 24)); a(P('carton', 3.42, .335, .12, 8, 0, 0, .8))
    # coffee under the window, the cooler, a plant; the way out with its lockers and stores
    a(P('coffee', -7.75, 0, ZW + .52)); a(P('cooler', -6.36, 0, ZW + .5, 4)); a(P('lockers', 8.9, 0, -7.1, -90)); a(P('extinguisher', 6.36, 0, -7.4, 10, 0, 0, .9)); a(P('handtruck', 8.35, 0, -5.9, 200)); a(P('crate', 8.1, 0, -6.75, 12)); a(P('crate', 8.15, .245, -6.75, 3)); a(P('utility', 8.95, 0, -5.4, -90)); a(P('cart', 8.55, 0, -5.75, -78)); a(P('radio', 8.55, .97, -5.75, -78)); a(P('files_open', 6.24, 0, -7.75, 0)) if 0 else a(P('files_open', -5.76, 0, -7.95, 0)); a(P('files', 5.76, 0, -7.95, 0))
    a(P('sofa', -7.55, 0, -5.9, 82)); a(P('sidetable', -7.7, 0, -7.25, 86, 0, 0, .8))
    for x, z in ((-7.7, -6.9), (7.75, -6.7), (-7.9, -3.4), (7.9, -3.4)): a(P('pendant', x, 2.36, z, 0, 0, 0, .75))
    # up on the galleries
    for s in (-1, 1):
        for i, z in enumerate((-6.1, -2.9, .3)): a(P('rails', s * 6.55, 3.62, z, 90 if s < 0 else -90))
        for i, z in enumerate((-6.9, -5.4, -3.6, -1.0)): a(P(['shelf_a', 'shelf_b'][(i + (s > 0)) % 2], s * 8.85, 3.62, z, 90 if s < 0 else -90))
        a(P('rails', s * 8.0, 3.62, -7.68, 180, 0, 0, .9)); a(P('utility_b', s * 7.5, 3.62, -7.35, 180, 0, 0, .8)) if s < 0 else a(P('carton', s * 7.6, 3.62, -7.3, 20)); a(P('bulkhead', s * 7.45, 5.1, ZW + .05)); a(P('bulkhead', s * 5.76, 3.1, ZW + .66)); a(P('camera', s * 6.6, 6.0, ZW + .55, 180 - s * 28, 0, 0, .9)); a(P('horn', s * 5.76, 5.35, ZW + .85, s * -10))
        # over it all: tubes of light in rows, ducts, trays of cable, pipes
        for z in (-5.05, -2.35, .35): a(P('lightbox', s * 2.55, 5.95, z, 90))
        for z in (-7.4, -4.0, -.6): a(P('lightbox', s * 7.9, 6.12, z, 90))
        for i in range(7): a(P('duct_c' if s < 0 else 'duct_r', s * 4.35, 6.55, ZW + .8 + i * 1.6, 90))
        for i in range(5): a(P('tray', s * 6.05, 6.35, ZW + 1.2 + i * 2.4, 90)); a(P('pipes', s * 8.75, 3.0, ZW + 1.2 + i * 2.4, 90))
        for i in range(4): a(P('ibeam', s * 1.1, 6.68, ZW + 1.5 + i * 3.0, 90))
        a(P('powerbox', s * 5.76, 1.35, ZW + .76)); a(P('pipes', s * 8.7, 6.7, ZW + .3, 0))
    a(P('clock', -7.62, 4.55, ZW + .04, 0, 0, 0, 1.9)); a(P('stool', -6.6, 0, -7.75, 10)); a(P('pinboard', -9.12, 1.35, -4.9, 90)); a(P('idoor', 9.12, 0, -3.6, -90)); a(P('idoor', -9.12, 0, -3.2, 90))
    for p in L:
        if abs(p[1]) > 8.3: p[1] += .2 * (1 if p[1] > 0 else -1)
    # the unit room
    a(P('bed', -8.05, 0, -11.35, 90)); a(P('vitals', -6.5, 0, -11.9, -20)); a(P('stool', -7.05, 0, -10.4, 0)); a(P('files', -8.85, 0, -12.35)); a(P('lightbox', -7.6, 3.0, -11.0, 0)); a(P('camera', -6.15, 2.9, -12.4, 200, 0, 0, .7))
    return L
# lamps that give light: (thing, where its bulb hangs in its own frame, colour group, power, size)
BULB = {'lamp': ((.10, .585, .16), 16, .06), 'bulkhead': ((0, .2, .22), 20, .10), 'floorlamp': ((0, 1.36, 0), 60, .10), 'pendant': ((0, .02, 0), 60, .12), 'airlock': ((0, 3.5, .35), 22, .16)}

# ------------------------------------------------------------------ the slab, cut open
def slab(F):
    """what lies between this floor and the next: its cut face at z = ZC, and the void in the middle of it with its pipes"""
    s = Shell(); R = random.Random(40 + F); zc = ZC; X = 4.6; n = 184
    # tiles with their edges showing, the bed they lie in
    w = .48
    for i in range(int(X * 2 / w) + 1): x = -X + i * w; d = R.uniform(-.012, .014); s.bx(x + .003, x + w - .003, -.022, 0, zc - .35, zc + d, 'floor', 'fb')
    def face(y0, y1, layer, rough, ny, seed, holes=()):
        xs = np.linspace(-X, X, n + 1); ys = np.linspace(y0, y1, ny + 1); N = noise(28, 5, seed, 256); G = np.array([[zc + (N[int((y - y0) * 60) % 256, int((x + X) * 24) % 256] - .5) * rough - (rough * .5 if j in (0, ny) else 0) for x in xs] for j, y in enumerate(ys)])
        for (hx, hy, hw, hh, hd) in holes:
            for j, y in enumerate(ys):
                for i, x in enumerate(xs):
                    k = max(abs(x - hx) / hw, abs(y - hy) / hh) + (N[(j * 7) % 256, (i * 5) % 256] - .5) * .7
                    if k < 1: G[j, i] -= hd * min(1, (1 - k) * 3)
        for j in range(ny):
            for i in range(n): s.q((xs[i], ys[j], G[j, i]), (xs[i + 1], ys[j], G[j, i + 1]), (xs[i + 1], ys[j + 1], G[j + 1, i + 1]), (xs[i], ys[j + 1], G[j + 1, i]), layer)
    face(-.085, -.022, 'screed', .02, 2, 1); face(-.56, -.085, 'cut', .035, 12, 2 + F, [(-.95, -.40, .55, .12, .16), (1.35, -.22, .34, .10, .13)])
    face(-1.5, -1.22, 'cut', .035, 7, 9 + F, [(.6, -1.33, .5, .09, .14)])
    # the void: slab over, slab under, dark at the back
    z0 = zc - 5.0; lw, lf, lc = ('rough', 'rough', 'rough') if F == 0 else ('paper', 'carpet', 'ctile')
    s.q((-X, -.56, z0), (X, -.56, z0), (X, -.56, zc), (-X, -.56, zc), lc); s.q((-X, -1.22, zc), (X, -1.22, zc), (X, -1.22, z0), (-X, -1.22, z0), lf); s.q((-X, -1.22, z0), (X, -1.22, z0), (X, -.56, z0), (-X, -.56, z0), lw)
    s.q((-X, -1.22, zc), (-X, -1.22, z0), (-X, -.56, z0), (-X, -.56, zc), lw); s.q((X, -1.22, z0), (X, -1.22, zc), (X, -.56, zc), (X, -.56, z0), lw)
    L = []; a = L.append
    if F == 0:
        for x in (-3.4, -1.0, 1.4, 3.8): a(P('pipes', x, -.76, zc - .62)); a(P('tray', x - .3, -1.13, zc - 1.0))
        for i in range(-3, 4): a(P('pipes', .2 + i * 1.485, -.95, zc - .22, 0, 78, 0, .62)); a(P('duct_c', .3 + i * 1.18, -.93, zc - 1.62, 0, 0, 0, .74))
        for x, z in ((-2.5, .42), (-1.15, .92), (.35, .42), (1.75, .95), (2.9, .42)): a(P('bulkhead', x, -.84, zc - z, 0, 0, 0, .66))
        a(P('carton', -.35, -1.22, zc - .72, 20, 0, 0, .5)); a(P('utility_b', 2.35, -1.2, zc - .8, 0, 0, 0, .55))
    else:
        a(P('floorlamp', -.95, -1.36, zc - 1.3, 0, 0, 82, .8)); a(P('armchair', .75, -1.32, zc - .72, 24, 0, 0, .72)); a(P('nightstand', 1.95, -1.23, zc - 1.1, -12, 0, 0, .8)); a(P('tv', 1.95, -.70, zc - 1.1, -14, 0, 0, .3)); a(P('chair_wood', -1.8, -1.62, zc - .35, 30, 0, 14, 1.0)); a(P('floorlamp', 2.9, -1.75, zc - 2.6, 0, 0, 0, .8)); a(P('floorlamp', .02, -1.76, zc - 2.5, 0, 0, 0, .8)); a(P('chair_dining', -.62, -1.24, zc - 1.9, 150, 0, 0, .66)); a(P('floorlamp', -3.0, -1.76, zc - 2.2, 0, 0, 0, .8)); a(P('pipes', -2.6, -.72, zc - .5))
    return s, L
def rebar(F):
    """the bars in the slab: their sawn ends, and where the concrete has broken away, their length"""
    t = Thing('rebar%d' % F); R = random.Random(3); st = mat('rusty_metal', 0x7c5238, .3, 1.2, (.5, .8), .5, grime=.3); br = mat('metal_plate_02', 0xb4b0a8, .2, .6, (.2, .4), .9, grime=.1); pv = mat('leather_white', 0xb0a890, .4, .6, (.4, .6), grime=.4); dk = mat('rubber_tiles', 0x0c0c0c, .5, grime=0); cu = mat('metal_plate_02', 0xb0683a, .2, .6, (.2, .4), .9, grime=.1)
    for y in (-.15, -.49, -1.29, -1.43):
        for i in range(24): x = -4.6 + i * .4 + R.uniform(-.03, .03) + (.2 if y in (-.49, -1.43) else 0); l = R.uniform(.004, .035); t.rod(.012, .2 + l, st, (x, .2, y), (90, 0, 0), 8, b=0); t.rod(.0112, .002, br, (x, -l, y), (90, 0, 0), 8, b=0)
    for x0, y, l in ((-.95, -.44, 1.3), (-.95, -.36, 1.3), (1.35, -.25, .9), (1.35, -.19, .9), (.6, -1.35, 1.2)): t.tube([(x0 - l / 2, .07, y), (x0, .055, y + R.uniform(-.01, .01)), (x0 + l / 2, .07, y)], .012, st, 8)
    for x in (-1.25, -.65, 1.2): t.tube([(x, .085, -.10), (x, .085, -.5)], .010, st, 8, smooth=False)
    # conduits cast into it, cut open: a pale ring, a dark bore, three wires
    for x, y, r in ((.15, -.30, .034), (.27, -.33, .024), (2.3, -.40, .034), (-2.2, -.24, .04), (-2.32, -.27, .024), (3.1, -.3, .03), (-.4, -1.36, .03), (1.9, -1.34, .034)):
        t.lathe([(r, 0), (r, .02), (r * .78, .02), (r * .78, 0)], pv, (x, .0, y), (90, 0, 0), 12); t.rod(r * .78, .002, dk, (x, -.004, y), (90, 0, 0), 12, b=0)
        [t.tube([(x + math.cos(a) * r * .35, .02, y + math.sin(a) * r * .35), (x + math.cos(a) * r * .4, -.03, y + math.sin(a) * r * .35 - .005), (x + math.cos(a) * r * .8, -.05, y + math.sin(a) * r * .3 - .02)], r * .16, bake_lite2(c), 5, 2) for a, c in ((.6, 0x9c3a2c), (2.6, 0x24262a), (4.6, 0xc0a050))]
    t.finish(256, 48)
def bake_lite2(c): return mat('leather_white', c, .4, .6, (.3, .5), grime=.2)

# ------------------------------------------------------------------ what is wrong, further down
def wrong(F, L):
    """each floor is the hall above it with something moved. creep: where the paper has come through (x, y, z, how far)"""
    creep = []; add = lambda *p: L.append(P(*p)); drop = lambda f: L.__setitem__(slice(None), [q for q in L if not f(q)]); ch = [q for q in L if q[0] == 'chair']; near = lambda q, x, z, r=.9: abs(q[1] - x) < r and abs(q[3] - z) < r
    if F == 1:
        # a lamp from somebody's parlour where the aisle ends; an armchair at a desk, turned round; a chair in the pier, a door over the airlock
        add('floorlamp', .05, 0, -6.75); q = ch[6]; q[0] = 'armchair'; q[1:5] = [-1.75, 0, -1.55, -14]
        add('chair', -5.72, 1.62, ZW + .60, 24); add('idoor', AX + .15, 4.0, ZW + .06); add('chair_dining', 5.72, 3.9, ZW + .62, -70, 0, 0); add('nightstand', 4.95, 0, -7.0, -8); add('chair_wood', 6.62, 3.62, -5.2, 90)
        drop(lambda q: q[0] == 'files_open' and q[2] < 1); creep += [(9.4, 6.6, -9, 3.3), (-9.4, 3.3, -9, 1.5), (-5.9, 7.6, -9, 1.6)]
    if F >= 2:
        creep += [(-9.4, 3, -9, 4.9), (9.4, 1.5, -9, 5.0), (8, 7.6, -7, 4.6), (0, 0, -9, 2.2), (-3, 7.6, -7, 4.0), (3.6, 0, -1.2, 2.3), (-9.4, 0, -4, 4.8), (-4.4, 0, -7.4, 1.7)]
        # doors: three where the airlock was, more of them higher up, one lying in the floor
        drop(lambda q: q[0] in ('airlock', 'airdoor', 'lockers', 'clock', 'extinguisher', 'files_open', 'horn') or (q[0] == 'files' and q[2] < 1))
        for x in (6.75, 7.86, 8.90): add('idoor', x, 0, ZW + .10)
        for x, y in ((7.3, 3.96), (8.45, 3.96), (-6.7, 4.4), (-7.8, 4.4), (-8.9, 4.4)): add('idoor', x, y, ZW + .06)
        add('idoor', .02, .02, -1.72, 0, -90); add('idoor', 5.76, 1.05, ZW + .60, 0, 0, 0, .56)
        # every chair has turned to look; the front desks are going down into the floor
        for q in ch: q[4] = 0
        k = 0
        for q in L:
            if q[0].startswith('console') and q[3] < -5: q[2] -= [.0, .22, 0, .34, .10, .62][k]; q[6] += [0, 4, 0, -6, 3, 10][k]; q[5] += [0, 0, 0, 4, 0, -5][k]; k += 1
        drop(lambda q: q[2] < 1.3 and near(q, -5.15, -5.4, .95)); drop(lambda q: q[0] in ('phone', 'papers_a', 'papers_b', 'fanfold', 'lamp') and -7 < q[3] < -4)
        # a parlour, let into the hall
        add('floorlamp', 5.02, HR + .02, -7.5, 0, 0, 180); add('floorlamp', -4.98, HR + .02, -6.9, 0, 0, 180); add('floorlamp', -6.45, 0, -7.75); add('floorlamp', 6.0, 0, -5.7); add('armchair', 6.9, 0, -6.6, -38); add('sofa', -5.75, 5.0, ZW + .62, 0, 0, 90); add('armchair', 7.9, 5.95, ZW + .22, 18, 0, 0); add('chair_dining', -7.3, 2.2, ZW + .55, 12); add('nightstand', -8.1, 2.1, ZW + .35, -10)
        add('cabinet_wood', .15, -.30, -7.35, 8, 0, 4); add('tv', .3, .76, -7.35, 14, 0, 4, .9); add('chair_wood', -.75, -.24, -4.3, 32, 8, 0); add('chair_wood', 1.05, 5.72, -5.05, 40, 0, 180); add('desk', 3.4, 6.15, -6.2, 16, 0, 174)
    return creep

# ------------------------------------------------------------------ light
def quad(name, m, w, h, col, power, both=False):
    """a flat light, facing its own +y down... : m a 4x4 in game axes; it shines along -y"""
    me = bpy.data.meshes.new(name); C_ = [m @ Vector((x, 0, z, 1)) for x, z in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]; me.from_pydata([(p[0], -p[2], p[1]) for p in C_], [], [(0, 1, 2, 3)]); me.materials.append(emit(col, power, both)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
_em = {}
def emit(col, p, both=False):
    k = (col, round(p, 3), both)
    if k in _em: return _em[k]
    m = bpy.data.materials.new('e'); m.use_nodes = True; nt = m.node_tree; [nt.nodes.remove(q) for q in list(nt.nodes)]; e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = p; o = nt.nodes.new('ShaderNodeOutputMaterial')
    if both: nt.links.new(e.outputs[0], o.inputs[0])
    else: g = nt.nodes.new('ShaderNodeNewGeometry'); x = nt.nodes.new('ShaderNodeMixShader'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); nt.links.new(g.outputs['Backfacing'], x.inputs[0]); nt.links.new(e.outputs[0], x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0])
    _em[k] = m; return m
def gmat(p): return Matrix.Translation(p[1:4]) @ Matrix.Rotation(rad(p[4]), 4, 'Y') @ Matrix.Rotation(rad(p[5]), 4, 'X') @ Matrix.Rotation(rad(p[6]), 4, 'Z') @ Matrix.Scale(p[7], 4)
R_, G_, B_ = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def lights(L):
    for p in L:
        m = gmat(p)
        if p[0].startswith('console'):
            for k in json.loads(str(np.load(f'{WORK}/{p[0]}.npz')['anchors'])):
                if k['kind'] == 'crt': A = np.array(k['m']).reshape(4, 4); at = A @ [0, -.01, 0, 1]; n = A[:3, :3] @ [0, -1, 0]; q = Vector((n[0], n[2], -n[1])).to_track_quat('-Y', 'Z').to_matrix().to_4x4(); quad('tube', m @ Matrix.Translation((at[0], at[2], -at[1])) @ q, k['w'] * .9, k['h'] * .9, B_, 3.2)
        if p[0] == 'lightbox': quad('tube', m @ Matrix.Translation((0, -.06, 0)), 2.25, .30, R_, 42.0); quad('up', m @ Matrix.Translation((0, .16, 0)) @ Matrix.Rotation(PI, 4, 'X'), 2.2, .30, R_, 11.0)
        elif p[0] in BULB:
            at, pw, r = BULB[p[0]]; w = m @ Vector((*at, 1)); me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * p[7]); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation((w[0], -w[2], w[1]))); me.materials.append(emit(G_, pw / (4 * PI * r * r) / 3.1, True)); bpy.context.collection.objects.link(bpy.data.objects.new('bulb', me))
def grey(v=.42):
    m = bpy.data.materials.new('grey'); m.use_nodes = True; nt = m.node_tree; [nt.nodes.remove(q) for q in list(nt.nodes)]; d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (v, v, v, 1); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(d.outputs[0], o.inputs[0]); return m
_things = {}
def th(n):
    if n not in _things: d = np.load(f'{WORK}/{n}.npz'); _things[n] = (d['v'], d['n'], d['i'])
    return _things[n]
def crowd(L, name, m):
    """every thing on this floor in one mesh, corner for corner in the order the game will count them"""
    V, N, I, off, at = [], [], [], 0, []
    for p in L: v, n, i = th(p[0]); M = np.array(gmat(p)); w = v @ M[:3, :3].T + M[:3, 3]; k = n @ M[:3, :3].T / p[7]; V.append(w + k * .002); N.append(k); I.append(i.reshape(-1, 3) + off); at.append(off); off += len(v)
    V, N, I = [np.concatenate(q) for q in (V, N, I)]; c = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', c(V).astype(np.float32).ravel()); me.loops.add(len(I) * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32).ravel()); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, len(I) * 3, 3, dtype=np.int32)); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(c(N).astype(np.float32)); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o, at, off
def cyc(sc, n): sc.cycles.samples = n; sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 5; sc.cycles.use_light_tree = True; sc.cycles.sample_clamp_indirect = 6; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
def bake_light(o, target, img=None):
    b = bpy.context.scene.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target=target, margin=4, margin_type='EXTEND', use_clear=True)
def unwrap(o, size):
    me = o.data; me.uv_layers.new(name='l'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.uv.smart_project(angle_limit=rad(50), island_margin=0); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=2.2 / size, rotate=True, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def lightpic(o, m, size):
    unwrap(o, size); im = bpy.data.images.new('L', size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; bake_light(o, 'IMAGE_TEXTURES'); a = np.array(im.pixels[:], np.float32).reshape(size, size, 4)[::-1, :, :3]; nt.nodes.remove(t); return a
def code(a, k=4.0): return (np.sqrt(np.clip(a / k, 0, 1)) * 255 + .5).astype(np.uint8)
def smooth(a):
    """the last of the sampling noise, by Cycles' own denoiser: the picture is hung before a flat camera and photographed"""
    S = a.shape[0]; sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; r.resolution_x = r.resolution_y = S; r.use_compositing = False; sc.view_settings.view_transform = 'Raw'
    im = bpy.data.images.new('n', S, S, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; b = np.ones((S, S, 4), np.float32); b[..., :3] = a[::-1]; im.pixels.foreach_set(b.ravel()); im.update()
    me = bpy.data.meshes.new('p'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='u'); [setattr(u.data[i], 'uv', q) for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    m = bpy.data.materials.new('p'); m.use_nodes = True; nt = m.node_tree; [nt.nodes.remove(q) for q in list(nt.nodes)]; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Closest'; e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('p', me))
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; co = bpy.data.objects.new('c', c); co.location = (0, 0, 1); sc.collection.objects.link(co); sc.camera = co; f = f'{WORK}/_dn.exr'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = f; bpy.ops.render.render(write_still=True)
    q = bpy.data.images.load(f, check_existing=False); q.colorspace_settings.name = 'Non-Color'; v = np.empty(S * S * 4, np.float32); q.pixels.foreach_get(v); bpy.data.images.remove(q); return v.reshape(S, S, 4)[::-1, :, :3]
def geo(o):
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['l'].data; ly = np.array([a.value for a in me.attributes['layer'].data]); T = np.array([list(t.loops) for t in me.loop_triangles]).reshape(-1); f = np.repeat([t.polygon_index for t in me.loop_triangles], 3); vi = np.array([me.loops[int(i)].vertex_index for i in T]); co = np.array([v.co for v in me.vertices], np.float32)[vi]; no = np.array([me.polygons[int(i)].normal for i in f], np.float32); U = np.array([uv[int(i)].uv for i in T], np.float32); U[:, 1] = 1 - U[:, 1]; c = lambda a: a[:, [0, 2, 1]] * [1, 1, -1]; P_, N_ = c(co), c(no); key = np.round(np.concatenate([P_ * 2000, N_ * 30, U * 16000, ly[f][:, None]], 1)).astype(np.int32); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return dict(p=P_[ix].astype('<f4'), n=np.round(N_[ix] * 127).astype('i1'), u=np.round(np.clip(U[ix], 0, 1) * 65535).astype('<u2'), l=ly[f][ix].astype('u1'), i=inv.reshape(-1).astype('<u4'))

def kept(out, F):
    """the hall as it was last lit, to light only its slab again (HALL_ONLY=slab)"""
    b = open(f'{out}/hall{F}.bin', 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; J = json.loads(b[8:8 + n]); D = b[8 + n:]; KINDS = dict(p=('<f4', 3), n=('i1', 3), u=('<u2', 2), l=('u1', 0), i=('<u4', 0)); g = {}
    for k, (o, m) in J['views'].items():
        if k.startswith('room.'): d, w = KINDS[k[5:]]; g[k[5:]] = np.frombuffer(D, d, m * max(1, w), o).reshape(-1, w) if w else np.frombuffer(D, d, m, o)
    nv = min(p[8] for p in J['under']); v = np.asarray(Image.open(f'{out}/hall{F}_v.png')).reshape(-1, 3)[:nv]; return J, g, nv, v
def hall(F, q):
    import time; t0 = time.time()
    _em.clear(); sc = reset(); L = furniture(); creep = wrong(F, L); order = sorted(set(p[0] for p in L)); L.sort(key=lambda p: order.index(p[0])); m = grey(); cyc(sc, int(48 * q)); S = 1024
    o = shell(F).mesh('shell'); o.data.materials.append(m); c, at, nv = crowd(L, 'crowd', m); a = c.data.color_attributes.new('L', 'FLOAT_COLOR', 'POINT'); c.data.color_attributes.active_color = a; lights(L)
    quad('screen', Matrix.Translation((GLASS['x'], GLASS['y'] + GLASS['h'] / 2, ZW + .40)) @ Matrix.Rotation(-PI / 2, 4, 'X'), GLASS['w'] * .98, GLASS['h'] * .98, B_, 6.6)
    # the hall goes on behind the viewer (for the light only)
    b = Shell(); z1 = ZC + 6; b.q((-HX, 0, z1), (HX, 0, z1), (HX, 0, ZC), (-HX, 0, ZC), 0); b.q((-HX, HR, ZC), (HX, HR, ZC), (HX, HR, z1), (-HX, HR, z1), 0); b.q((HX, 0, z1), (-HX, 0, z1), (-HX, HR, z1), (HX, HR, z1), 0); b.q((-HX, 0, z1), (-HX, 0, ZC), (-HX, HR, ZC), (-HX, HR, z1), 0); b.q((HX, 0, ZC), (HX, 0, z1), (HX, HR, z1), (HX, HR, ZC), 0); k = b.mesh('back'); k.data.materials.append(m); lights([P('lightbox', s * 2.55, 5.95, z, 90) for s in (-1, 1) for z in (3.05, 5.75)])
    t0 = time.time(); lp = lightpic(o, m, S); print('walls lit', round(time.time() - t0), 's', flush=True); t0 = time.time(); cyc(sc, int(64 * q)); bake_light(c, 'VERTEX_COLORS'); lv = np.empty(nv * 4, np.float32); c.data.color_attributes['L'].data.foreach_get('color', lv); lv = lv.reshape(-1, 4)[:, :3]; print('things lit', nv, 'corners', round(time.time() - t0), 's', flush=True); g = geo(o)
    return [[p[0], *[round(float(v), 4) for v in p[1:]], int(o_)] for p, o_ in zip(L, at)], g, nv, code(lv), lp, creep
def build(out, F, q):
    if not os.path.exists(f'{WORK}/rebar0.npz'): rebar(0)
    if os.environ.get('HALL_ONLY') == 'slab': J0, g, nv, lv = kept(out, F); T0, creep, lp = J0['things'], J0['creep'], None
    else: T0, g, nv, lv, lp, creep = hall(F, q)
    # the slab under it, by a soft light held where the viewer is, and its own lamps
    _em.clear(); sc = reset(); m = grey(); cyc(sc, int(48 * q)); s2, L2 = slab(F); L2.append(P('rebar0', 0, 0, ZC)); order2 = sorted(set(p[0] for p in L2)); L2.sort(key=lambda p: order2.index(p[0])); o2 = s2.mesh('slab'); o2.data.materials.append(m); c2, at2, nv2 = crowd(L2, 'crowd2', m); c2.data.color_attributes.new('L', 'FLOAT_COLOR', 'POINT'); lights(L2)
    [quad('key', Matrix.Translation((x, .7, ZC + 2.3)) @ Matrix.Rotation(rad(64), 4, 'X') @ Matrix.Rotation(rad(z), 4, 'Z'), 1.0, .8, R_, p) for x, z, p in ((-2.6, -16, 30), (1.9, 12, 20))]; quad('fill', Matrix.Translation((.6, -1.6, ZC + 2.4)) @ Matrix.Rotation(rad(104), 4, 'X'), 3.2, 1.0, B_, 7)
    lp2 = lightpic(o2, m, 768); cyc(sc, int(64 * q)); bake_light(c2, 'VERTEX_COLORS'); l2 = np.empty(nv2 * 4, np.float32); c2.data.color_attributes['L'].data.foreach_get('color', l2); l2 = l2.reshape(-1, 4)[:, :3]; g2 = geo(o2)
    # out: one file of numbers, two pictures
    W = 1024; lv = np.concatenate([lv, code(l2)]); H = -(-len(lv) // W); T_ = np.zeros((H, W, 3), np.uint8); T_.reshape(-1, 3)[:len(lv)] = lv; Image.fromarray(T_).save(f'{out}/hall{F}_v.png', optimize=True); lp is None or Image.fromarray(code(smooth(lp))).save(f'{out}/hall{F}_l.png', optimize=True); Image.fromarray(code(smooth(lp2))).save(f'{out}/hall{F}_s.png', optimize=True)
    bufs, views = b'', {}
    for nm, G in (('room', g), ('slab', g2)):
        for k_, a_ in G.items(): views[f'{nm}.{k_}'] = [len(bufs), len(a_)]; bufs += a_.tobytes(); bufs += b'\0' * (-len(bufs) % 4)
    J = dict(v=1, views=views, things=T0, under=[[p[0], *[round(float(v), 4) for v in p[1:]], int(o_ + nv)] for p, o_ in zip(L2, at2)], creep=creep); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{out}/hall{F}.bin', 'wb').write(struct.pack('<II', 0x4C4C4148, len(j)) + j + bufs); print('FLOOR', F, len(T0), '+', len(L2), 'things', len(g['i']) // 3, '+', len(g2['i']) // 3, 'tris of wall', len(lv), 'corners', (len(j) + len(bufs)) // 1024, 'KB', flush=True)
if __name__ == '__main__':
    out = sys.argv[1]; q = float(os.environ.get('HALL_Q', '1'))
    for f in sys.argv[2:]: build(out, int(f), q)
