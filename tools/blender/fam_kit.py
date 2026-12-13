"""Kit and desk tools (items stapler, lockpick, matches, sticky_notes, multimeter, soldering_iron, binoculars,
sewing_kit, toolbox_item), each lying as it rests, the long axis along x (a grip toward -x):
stapler: a desk stapler: the black pressed-steel base and chrome anvil, the chrome magazine, the red enamel cover
  swelling to its head, the hinge pin; a strip of spare staples beside it.
lockpick: a tan leather wallet lying open: five picks (hook, diamond, snake, city rake, ball) under the elastic,
  black grips and bright steel; two tension wrenches in the pocket; zips along both edges, stitched borders.
matches: a slide box half open: the printed sleeve with its striker sides, the tray full of red-headed matches;
  one loose match and one burnt out beside it.
sticky_notes: a yellow pad with its top sheet curling up, scribbled in blue; a pink pad beside it.
multimeter: a yellow rubber holster round the dark meter: the LCD, the range dial and its printed scale, the
  buttons, the jacks with the red and black leads plugged in, looping round to their probes beside it.
soldering_iron: a pencil iron: the blue ribbed grip, the heat guard, the chrome barrel blued by heat, the tinned
  tip; its cord loops back to the plug.
binoculars: porro binoculars in olive rubber armour: the big coated objective lenses, the rubber eyecups, the
  hinge and its knurled focus wheel, strap lugs.
sewing_kit: a round tin open beside its lid: wooden spools of thread, a tomato pincushion bristling with pins, a
  thimble, a coiled tape measure; the tin printed round its side, the lid with a floral wreath.
toolbox_item: a red steel toolbox: the rolled rim, the gabled lid with pressed ribs, the chrome handle and its
  black grip, the latches, a brass padlock on the hasp, the piano hinge; chipped to bare steel and dirty."""
from ikit import *
from ikit import _sring
import os as _os
_join = join
def dbg(*a):
    if _os.environ.get('BLDBG'):
        with open(_os.environ['BLDBG'], 'a') as f: f.write(' '.join(str(x) for x in a) + '\n')
def join(objs, name):
    if name == 'main': dbg('[join]', name, [(o.name, tris(o)) for o in objs if o is not None])
    return _join(objs, name)
from fam_hand import flat_bar


def M_(name, surf, decal=None, grain=(700, 0.08), wear=(0.52, 0.6, 0.5)):
    return material(name, grain=grain, ao=(0.003, 0.5), wear=wear, surf=surf, decal=decal)


def steelc(g, n, lo=0x7a828a, hi=0xb8c0c8, seed=0):
    return lit(hexmix(lo, hi, smooth(-0.5, 0.5, nz(g, 500, seed))), n, 0.8, 0.3)


# ---------------------------------------------------------------------------------------------------- stapler
def build_stapler(key, cover=0xb41e18):
    reset(24)
    imats(globals())
    base = slab('base', 0.081, 0.019, 0.0065, r=0.0025, rb=0.0012, sq=3.2, n=56, caps=(0.3, 0.6, 0.85))
    shade(base)
    paint(base, lambda g, n: mixc(lit(tint(0x2a2c30, g, 300, 0.15, 1), n), 0x121214, (g[:, 1] < 0.0016) * 0.7), edge=0x8a9098)
    give(base, M_PAINT)
    anv = slab('anvil', 0.012, 0.0095, 0.0012, r=0.0005, sq=4, y0=0.0062, cx=0.064, n=24, caps=(0.5,), br=2)
    hardi(anv, M_CHROME, lambda g, n: mixc(steelc(g, n, 0x9aa2aa, 0xd0d8de, 2), 0x2a2c30, (np.abs(g[:, 2]) < 0.0007) * (np.abs(g[:, 0] - 0.064) < 0.007)))
    hb = slab('hinge', 0.011, 0.0125, 0.02, r=0.002, sq=5, y0=0.006, cx=-0.068, n=24, caps=(0.5,), br=3)
    pin = cyl('pin', (-0.07, 0.021, 0), 0.0024, 0.029, 16, axis='z')
    hb = join([hb, pin], 'hingeb')
    hardi(hb, M_STEEL, lambda g, n: steelc(g, n, 0x4a5058, 0x8a929a, 3), edge=0xc0c8d0)
    mag = slab('mag', 0.07, 0.0088, 0.012, r=0.0012, sq=10, y0=0.0165, cx=0.002, n=48, caps=(0.4, 0.8), br=3, step=0.004)
    shade(mag)
    paint(mag, lambda g, n: mixc(steelc(g, n, 0x8a929a, 0xc8d0d6, 4), 0x30343a, smooth(0.0012, 0.0004, np.abs(g[:, 1] - 0.0222)) * (np.abs(n[:, 2]) > 0.6) * 0.8), edge=0xe0e6ea)
    give(mag, M_CHROME)
    # the cover: a lofted shell from the hinge to the head, swelling at the palm, its head dropping over the anvil
    x0, x1 = -0.079, 0.085
    yt = lambda x: 0.039 + 0.012 * smooth(-0.079, 0.03, x) - 0.003 * smooth(0.05, 0.085, x)
    yb = lambda x: 0.0285 - 0.0165 * smooth(0.052, 0.07, x)
    wz = lambda x: 0.0138 + 0.0034 * smooth(-0.07, 0.04, x)
    def sec(x):
        k = 1.0
        if x > x1 - 0.007: k = math.sqrt(max(0.0, 1 - ((x - (x1 - 0.007)) / 0.007) ** 2)) * 0.75 + 0.25
        if x < x0 + 0.008: k = math.sqrt(max(0.0, 1 - (((x0 + 0.008) - x) / 0.008) ** 2)) * 0.75 + 0.25
        yc, hy = (yt(x) + yb(x)) / 2, (yt(x) - yb(x)) / 2
        return ellipse(hy * (0.6 + 0.4 * k), wz(x) * k, 24, cy=yc, sq=3.4)
    xs = list(np.linspace(x0, x0 + 0.008, 6)) + list(np.linspace(x0 + 0.009, x1 - 0.008, 46)) + list(np.linspace(x1 - 0.007, x1, 6))
    cv = loft('cover', xs, sec)
    dense(cv, 0.004)
    shade(cv, sharp=math.radians(50))
    def ccol(g, n):
        c = lit(tint(cover, g, 260, 0.14, 5), n, 0.72, 0.4)
        palm = smooth(0.004, 0.0, np.abs(g[:, 0] - 0.035) - 0.02) * (n[:, 1] > 0.8)
        c = mixc(c, 0xd8a8a0, palm * smooth(0.2, 0.7, nz(g * [1, 1, 3], 500, 6)) * 0.35)
        return mixc(c, 0x3a1210, smooth(0.55, 0.8, nz(g, 600, 7, 2)) * 0.4)
    paint(cv, ccol, edge=0xc0c6cc)
    give(cv, M_PAINT)
    # a strip of spare staples on the floor beside it
    st = slab('staples', 0.022, 0.0034, 0.0063, r=0.0005, sq=12, cx=0.01, cz=0.042, n=40, caps=(0.5,), br=2)
    xform(st, M(T(0.01, 0, 0.042), RY(0.35), T(-0.01, 0, -0.042)))
    hardi(st, M_STEEL, lambda g, n: steelc(g, n, 0x9aa2a8, 0xd8dee2, 8), edge=0xe8ecee)
    m = join([base, anv, hb, mag, cv, st], 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


# ---------------------------------------------------------------------------------------------------- lockpick
def _leather_art(key, w, h, col=0x9a6234, thread=0xe8dcc0, seed=0):
    art = canvas(h, w, col, 0.0)
    m = 0.05
    def st(u, v):
        on_u = ((np.abs(u - m) < 0.006 * h / w * 2) | (np.abs(u - (1 - m)) < 0.006 * h / w * 2)) & (v > m) & (v < 1 - m)
        on_v = ((np.abs(v - m) < 0.012) | (np.abs(v - (1 - m)) < 0.012)) & (u > m) & (u < 1 - m)
        dash_u = (np.sin(v * h / 6.0) > 0)
        dash_v = (np.sin(u * w / 6.0) > 0)
        return ((on_u & dash_u) | (on_v & dash_v)).astype(float)
    shape(art, st, thread)
    return decal_image(key, art)


def build_lockpick(key, leather=0x9a6234):
    reset(24)
    imats(globals())
    parts = []
    LX, LZ, TH = 0.076, 0.031, 0.0028
    pan = []
    for k, cz in enumerate((0.034, -0.034)):
        p = slab('panel%d' % k, LX, LZ, TH, r=0.0012, sq=10, cz=cz, n=40, caps=(0.5,), br=3)
        decal_uv_fn(p, top_uv(-LX, LX, cz - LZ, cz + LZ))
        pan.append(p)
    sp = rod('spine', np.linspace(-LX + 0.001, LX - 0.001, 16), lambda x: 0.0032, 10, ry=lambda x: 0.0022, cy=lambda x: 0.0018)
    pk = slab('pocket', 0.07, 0.0145, 0.0026, r=0.001, sq=10, y0=TH - 0.0004, cz=-0.05, n=32, caps=(0.5,), br=3)
    decal_uv_fn(pk, top_uv(-0.07, 0.07, -0.0645, -0.0355))
    lth = join(pan + [sp, pk], 'leather')
    shade(lth)
    def lcol(g, n):
        c = lit(tint(leather, g, 200, 0.14, 1), n, 0.75, 0.35)
        c = mixc(c, 0x3a2414, (np.abs(n[:, 1]) < 0.5) * 0.35)
        return mixc(c, 0x5a3418, smooth(0.45, 0.8, nz(g, 90, 2, 2)) * 0.35)
    paint(lth, lcol, edge=0xc8925a)
    give(lth, M_('lp_leather', 'leather', _leather_art(key + '_stitch', 512, 256), grain=(600, 0.12)))
    # zips along both outer edges, a pull on each
    zz = []
    for k, cz in enumerate((0.0665, -0.0665)):
        z = slab('zip%d' % k, 0.074, 0.0024, 0.0018, r=0.0006, sq=8, y0=0.0012, cz=cz, n=40, caps=(0.5,), br=2)
        zz.append(z)
        pl = slab('pull%d' % k, 0.007, 0.0028, 0.0012, r=0.0005, sq=4, y0=0.0028, cx=0.06 - k * 0.12, cz=cz, n=20, caps=(0.5,), br=2)
        zz.append(pl)
    zp = join(zz, 'zips')
    shade(zp)
    paint(zp, lambda g, n: np.where((g[:, 1] > 0.0029)[:, None], steelc(g, n, 0x9aa2a8, 0xd0d6da, 3), lit(tint(0x1c1c1e, g, 400, 0.2, 4), n)), edge=0x8a9098)
    give(zp, M_PLASTIC)
    # the picks: a black grip and a flat steel shaft with its tip
    picks, grips = [], []
    tips = ['hook', 'diamond', 'snake', 'rake', 'ball']
    for i, tp in enumerate(tips):
        zc = 0.011 + i * 0.0105
        xs0, xs1 = -0.07, 0.064 - (i % 2) * 0.006
        y0 = TH
        def wfun(t, tp=tp):
            w = 0.0024 - 0.0008 * smooth(0.0, 0.6, t)
            if tp == 'diamond': w += 0.0024 * smooth(0.82, 0.92, t) * smooth(1.0, 0.92, t)
            if tp == 'ball': w += 0.0022 * smooth(0.9, 0.97, t) * (1 - 0.6 * smooth(0.985, 1.0, t))
            return w
        n_ = 30
        pts = []
        for j in range(n_):
            t = j / (n_ - 1)
            x = xs0 + (xs1 - xs0) * t
            z = zc
            if tp == 'hook': z += 0.0032 * smooth(0.9, 1.0, t)
            if tp == 'snake': z += 0.0012 * math.sin((t - 0.78) * 40) * smooth(0.76, 0.8, t)
            if tp == 'rake': z += 0.0016 * (abs(((t - 0.8) * 30) % 2 - 1) * 2 - 1) * smooth(0.79, 0.81, t)
            pts.append((x, z))
        b = flat_bar('pick%d' % i, pts, wfun, 0.0007, n=32, y0=y0, nsec=6)
        picks.append(b)
        gx0, gx1 = -0.072, -0.02 - (i % 3) * 0.003
        gp = handle_loft('grip%d' % i, gx0, gx1, lambda x, gx0=gx0, gx1=gx1: 0.0042 - 0.0008 * math.sin((x - gx0) / (gx1 - gx0) * math.pi), lambda x: 0.0021, lambda x, zc=zc: zc, n=14, nsec=8, sq=2.6, round_end=0.003)
        xform(gp, T(0, y0 + 0.0021, 0))
        grips.append(gp)
    # two tension wrenches standing in the pocket, their bent ends showing
    for j, zc in enumerate((-0.04, -0.036)):
        x0 = -0.05 + j * 0.05
        pts = [(x0, zc - 0.012), (x0, zc + 0.004), (x0 + 0.0015, zc + 0.0062), (x0 + 0.009, zc + 0.0062)]
        picks.append(flat_bar('wrench%d' % j, pts, lambda t: 0.0028, 0.0008, n=24, y0=TH + 0.0026 - 0.0004, nsec=8))
    st = join(picks, 'steel')
    shade(st, sharp=math.radians(40))
    paint(st, lambda g, n: steelc(g, n, 0x8a929a, 0xd8e0e6, 6), edge=0xf0f4f6)
    give(st, M_STEEL)
    gr = join(grips, 'grips')
    shade(gr)
    paint(gr, lambda g, n: lit(tint(0x1e1e22, g, 500, 0.25, 7), n, 0.7, 0.5), edge=0x5a5a60)
    give(gr, M_RUBBER)
    band = sweep('band', [(-0.028, TH, 0.003), (-0.028, TH + 0.0058, 0.009), (-0.028, TH + 0.0062, 0.032), (-0.028, TH + 0.0058, 0.055), (-0.028, TH, 0.062)],
                 lambda t: ellipse(0.0055, 0.0007, 8, sq=6), n=24)
    hardi(band, M_RUBBER, lambda g, n: lit(hexmix(0x2a2a2e, 0x3a3a40, smooth(-0.5, 0.5, np.sin(g[:, 0] * 3000))), n, 0.7, 0.4))
    m = join([lth, zp, st, gr, band], 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


# ---------------------------------------------------------------------------------------------------- matches
def _match(name, x0, x1, y, z, ang=0.0, burnt=False, seed=0):
    """one match lying along x, its head at x1: a square pine stick and a red head (or charred, the stick burnt back)"""
    sk = polyrod(name + 's', [x0, x0 + 0.0004, x1 - 0.0028, x1 - 0.0012], lambda x: 0.00105, 4, 0.22, 2)
    dense(sk, 0.003)
    shade(sk)
    def scol(g, n):
        c = lit(tint(0xe2ca92, g, 900, 0.14, seed), n, 0.78, 0.3)
        if burnt: c = mixc(c, 0x1c1816, smooth(x1 - 0.012, x1 - 0.004, g[:, 0]) * (0.8 + 0.2 * nz(g, 2000, seed + 1)))
        return c
    paint(sk, scol, edge=0xf0dcb0)
    give(sk, M_HWOOD)
    hd = ellipsoid(name + 'h', (x1 - 0.0012, 0, 0), (0.0027, 0.0017, 0.0017), n=3)
    if burnt:
        warp(hd, lambda g: (g - [x1 - 0.0012, 0, 0]) * [0.75, 0.7, 0.7] + [x1 - 0.0018, 0.0, 0.0])
        displace(hd, lambda g, n: 0.0002 * nz(g, 3000, seed + 2))
    shade(hd)
    if burnt: paint(hd, lambda g, n: lit(hexmix(0x1a1818, 0x5a5650, smooth(-0.2, 0.6, nz(g, 2500, seed + 3))), n), edge=0x8a8680)
    else: paint(hd, lambda g, n: lit(hexmix(0xa8180f, 0xd03424, smooth(x1 - 0.003, x1, g[:, 0]) * 0.6 + 0.2 * nz(g, 2000, seed + 3)), n, 0.7, 0.45), edge=0xe86a50)
    give(hd, M_('mt_head', 'matte', None, grain=(1200, 0.15)))
    ob = join([sk, hd], name)
    xform(ob, M(T(0, y, z), RY(ang)))
    return ob


def build_matches(key, field=0x1e3a6e, accent=0xd02c1c):
    reset(24)
    imats(globals())
    SX, SY, SZ = 0.0265, 0.0082, 0.018
    ring = _sring(SY, SZ, 14, 44)
    sl = loft('sleeve', list(np.linspace(-SX, SX, 16)), lambda x: [(SY + a, b) for a, b in ring], cap=False)
    solidify(sl, 0.0006, offset=-1)
    dense(sl, 0.003)
    shade(sl, sharp=math.radians(50))
    art = canvas(256, 384, 0xf0e6cc)
    rect(art, 0.0, 0.0, 1.0, 1.0, accent)
    rect(art, 0.04, 0.06, 0.96, 0.94, 0xf0e6cc)
    rect(art, 0.07, 0.11, 0.93, 0.89, field)
    shape(art, lambda u, v: ((((u - 0.5) * 1.5) ** 2 + ((v - 0.56) * 1.0) ** 2 < 0.055) | ((np.abs(u - 0.5) * 1.5 < 0.24 * (0.56 - v) / 0.4) & (v < 0.56) & (v > 0.18))).astype(float), 0xf0b020)
    shape(art, lambda u, v: ((((u - 0.5) * 1.5) ** 2 + ((v - 0.62) * 1.1) ** 2 < 0.018) | ((np.abs(u - 0.5) * 1.5 < 0.12 * (0.62 - v) / 0.3) & (v < 0.62) & (v > 0.32))).astype(float), 0xf06a1a)
    for s_ in (0.16, 0.84): disc(art, s_, 0.5, 0.07, 0xf0e6cc, 384 / 256)
    print_rows(art, 0.12, 0.8, 0.88, 0.86, 0xf0e6cc, 1, 9)
    grunge(art, 0.12, 10)
    img = decal_image(key + '_label', art)
    decal_uv_fn(sl, lambda p, n: ((p[0] + SX) / (2 * SX), (p[2] + SZ) / (2 * SZ)) if (n[1] > 0.7 and p[1] > SY * 1.5) else None)
    def scol(g, n):
        c = lit(tint(0xc8b48c, g, 300, 0.12, 11), n, 0.8, 0.25)
        strike = (np.abs(n[:, 2]) > 0.7) & (np.abs(g[:, 2]) > SZ - 0.0002)
        sc = hexmix(0x4a2418, 0x6a3a24, smooth(-0.5, 0.5, nz(g, 3000, 12)))
        sc = mixc(sc, 0x2a2420, smooth(0.3, 0.6, nz(g * [3, 1, 1], 900, 13)) * (np.abs(g[:, 1] - SY) < 0.004))
        inner = (((g[:, 1] - SY) / SY) ** 2 + (g[:, 2] / SZ) ** 2 < 0.8) & (np.abs(g[:, 0]) < SX - 0.0002)
        c = np.where(strike[:, None], sc, c)
        return np.where(inner[:, None], C(0x8a7a5a, len(g)), c)
    paint(sl, scol, edge=0xe8dcc0)
    give(sl, M_('mt_sleeve', 'paper', img, grain=(500, 0.1), wear=(0.52, 0.6, 0.7)))
    TX = 0.023
    tr = tray('tray', SX - 0.0004, SZ - 0.0009, 2 * SY - 0.0012, wall=0.0006, floor=0.0006, r=0.0008, sq=14, n=56, cx=TX, y0=0.0003)
    dense(tr, 0.003)
    shade(tr, sharp=math.radians(50))
    paint(tr, lambda g, n: lit(tint(0xd8c49c, g, 300, 0.12, 14), n, 0.75, 0.3), edge=0xf0e2c4)
    give(tr, M_('mt_tray', 'paper', None, grain=(500, 0.1)))
    rng = np.random.default_rng(3)
    sticks = []
    for i in range(11):
        z = -0.0148 + i * 0.00296 + rng.uniform(-0.0003, 0.0003)
        x0 = TX - SX + 0.0022 + rng.uniform(-0.0008, 0.0008)
        sticks.append(_match('m%d' % i, x0, x0 + 0.046, 0.0102 + rng.uniform(-0.0004, 0.0003), z, rng.uniform(-0.04, 0.04), seed=20 + i))
    for i in range(5):                            # the layer below, showing between
        x0 = TX - SX + 0.0024
        sticks.append(_match('n%d' % i, x0, x0 + 0.046, 0.0081, -0.0134 + i * 0.0066, 0.0, seed=40 + i))
    loose = _match('loose', -0.02, 0.026, 0.00105, 0.0, 0.0, seed=50)
    xform(loose, M(T(0.0, 0, 0.031), RY(0.32)))
    spent = _match('spent', -0.016, 0.026, 0.00105, 0.0, 0.0, burnt=True, seed=60)
    xform(spent, M(T(-0.044, 0, 0.004), RY(1.9)))
    m = join([sl, tr] + sticks + [loose, spent], 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


# ---------------------------------------------------------------------------------------------------- sticky notes
def _note_pad(name, hx, h, col, cx, cz, ang, seed, curl=0.0, art=None):
    pad = slab(name, hx, hx, h, r=0.0005, rb=0.0003, sq=40, n=int(hx * 1700), step=0.0011, caps=(0.5,), br=2)
    displace(pad, lambda g, n: (0.00018 * nz(g * [0.3, 30, 0.3], 200, seed) + 0.0001 * np.sin(g[:, 1] * 9000)) * (np.abs(n[:, 1]) < 0.5))
    shade(pad, sharp=math.radians(60))
    def pcol(g, n):
        c = tint(col, g, 300, 0.06, seed)
        side = np.abs(n[:, 1]) < 0.5
        c = np.where(side[:, None], c * (0.84 + 0.1 * np.sin(g[:, 1] * 9000)[:, None]), c)
        return lit(c, n, 0.86, 0.16)
    paint(pad, pcol, edge=col)
    give(pad, M_(name + '_m', 'paper', None, grain=(800, 0.06), wear=(0.52, 0.6, 0.2)))
    # the top sheet, its front corner curling up
    N = 20
    rows = []
    for i in range(N):
        row = []
        for j in range(N):
            x = -hx + 2 * hx * j / (N - 1); z = -hx + 2 * hx * i / (N - 1)
            d = (x + z) / math.sqrt(2) - (hx * 1.414 - curl)
            y = h + 0.00012
            if curl and d > 0:
                a = d / 0.012
                y += 0.012 * (1 - math.cos(min(a, 1.4))); back = d - 0.012 * math.sin(min(a, 1.4))
                x -= back / math.sqrt(2) * 0.6; z -= back / math.sqrt(2) * 0.6
            row.append((x, y, z))
        rows.append(row)
    sh = grid_mesh(name + 't', rows)
    solidify(sh, 0.00025)
    recalc(sh)
    if art is not None:
        decal_uv_fn(sh, lambda p, n: ((p[0] + hx) / (2 * hx), (p[2] + hx) / (2 * hx)) if n[1] > 0.3 else None)
    shade(sh)
    paint(sh, lambda g, n: lit(mixc(tint(col, g, 300, 0.05, seed + 1), 0x000000, smooth(-hx * 0.62, -hx * 0.75, g[:, 2]) * 0.06), n, 0.86, 0.16), edge=col)
    give(sh, M_(name + '_t', 'paper', art, grain=(800, 0.06), wear=(0.52, 0.6, 0.2)))
    ob = join([pad, sh], name)
    xform(ob, M(T(cx, 0, cz), RY(ang)))
    return ob


def build_sticky_notes(key, col=0xf2d64a, col2=0xf09ab4, ink=0x1e3c9a):
    reset(24)
    imats(globals())
    art = canvas(256, 256, col, 0.0)
    rng = np.random.default_rng(5)
    for r_ in range(5):
        y = 0.24 + r_ * 0.12
        x = 0.12 + (0.06 if r_ == 0 else 0)
        while x < 0.84 - (0.25 if r_ == 4 else 0):
            w = rng.uniform(0.05, 0.16)
            shape(art, lambda u, v, x=x, w=w, y=y: ((u > x) & (u < x + w) & (np.abs(v - y - 0.012 * np.sin(u * 60 + r_)) < 0.011)).astype(float), ink)
            x += w + 0.035
    shape(art, lambda u, v: ((np.abs(v - 0.88 + 0.08 * (u - 0.1)) < 0.012) & (u > 0.12) & (u < 0.6)).astype(float), 0xc8281c)
    shape(art, lambda u, v: (((np.abs(u - 0.8) < 0.07) & (np.abs(v - 0.84) < 0.07)) & ~((np.abs(u - 0.8) < 0.052) & (np.abs(v - 0.84) < 0.052))).astype(float), ink)
    shape(art, lambda u, v: ((np.abs((v - 0.86) - (-(u - 0.79) * 1.4)) < 0.014) & (u > 0.77) & (u < 0.86) | (np.abs((v - 0.86) - ((u - 0.79) * 1.2)) < 0.014) & (u > 0.74) & (u < 0.79)).astype(float), 0xc8281c)
    img = decal_image(key + '_ink', art)
    a = _note_pad('yellow', 0.038, 0.011, col, 0.014, 0.006, -0.12, 1, curl=0.016, art=img)
    b = _note_pad('pink', 0.026, 0.0055, col2, -0.05, -0.022, 0.42, 7)
    m = join([a, b], 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


# ---------------------------------------------------------------------------------------------------- multimeter
def _face_art(W=256, H=512):
    """the meter face, read from the -x end (its top toward +x): the dial's printed ring, the jack rings"""
    art = canvas(H, W, 0x2a2c30, 0.0)
    asp = H / W * 0.08 / 0.172                  # u units per v unit, physically square
    du, dv = 0.5, 1 - (-0.012 + 0.086) / 0.172
    def ring(r0, r1, a0, a1, col):
        def f(u, v):
            x = (u - du) / asp * 0.172 / 0.08 * 0 + (u - du) * 0.08; y = (v - dv) * 0.172
            r = np.hypot(x, y); a = np.arctan2(-y, x)
            return ((r > r0) & (r < r1) & (a > a0) & (a < a1)).astype(float)
        shape(art, f, col)
    ring(0.0255, 0.0285, -0.6, 1.0, 0xd03a2a)
    ring(0.0255, 0.0285, 1.1, 2.3, 0x3aa04a)
    ring(0.0255, 0.0285, 2.4, 3.6, 0x3a7ad0)
    ring(0.0255, 0.0285, -2.3, -0.7, 0xe8c030)
    for k in range(20):
        a = -2.2 + k * (5.8 / 19)
        ring(0.0295, 0.0335, a - 0.035, a + 0.035, 0xe8e4d8)
    for k, z in enumerate((-0.024, -0.008, 0.008, 0.024)):
        cu, cv = (z + 0.04) / 0.08, 1 - (-0.064 + 0.086) / 0.172
        col = (0xe8c030, 0xd03a2a, 0xe8e4d8, 0xd03a2a)[k]
        shape(art, lambda u, v, cu=cu, cv=cv: ((np.hypot((u - cu) * 0.08, (v - cv) * 0.172) > 0.0064) & (np.hypot((u - cu) * 0.08, (v - cv) * 0.172) < 0.0076)).astype(float), col)
    print_rows(art, 0.1, 0.06, 0.6, 0.1, 0xe8e4d8, 1, 3)
    rect(art, 0.72, 0.055, 0.9, 0.085, 0xe8c030)
    return art


def build_multimeter(key, boot=0xe8b41c, body=0x2a2c30):
    reset(24)
    imats(globals())
    HX, HZ, FY = 0.093, 0.047, 0.026
    hol = tray('holster', HX, HZ, 0.035, wall=0.0075, floor=FY, r=0.01, sq=5, n=64, step=0.008)
    shade(hol, sharp=math.radians(55))
    face = _face_art()
    img = decal_image(key + '_face', face)
    decal_uv_fn(hol, lambda p, n: ((p[2] + 0.04) / 0.08, (0.086 - p[0]) / 0.172) if (n[1] > 0.7 and p[1] < FY + 0.001 and p[1] > FY - 0.002) else None)
    def hcol(g, n):
        c = lit(tint(boot, g, 200, 0.1, 1), n, 0.72, 0.4)
        c = mixc(c, 0x5a4a20, smooth(0.5, 0.85, nz(g, 150, 2, 2)) * 0.35)
        inside = (g[:, 1] > FY - 0.0005) & (g[:, 1] < 0.0335) & (np.abs(g[:, 0]) < HX - 0.006) & (np.abs(g[:, 2]) < HZ - 0.006)
        floor = (g[:, 1] < FY + 0.0006) & (n[:, 1] > 0.6) & (np.abs(g[:, 0]) < HX - 0.0074) & (np.abs(g[:, 2]) < HZ - 0.0074)
        c = np.where((inside & (n[:, 1] < 0.6))[:, None], lit(tint(0x3a3c42, g, 300, 0.1, 3), n), c)
        return np.where(floor[:, None], tint(body, g, 300, 0.08, 4), c)
    paint(hol, hcol, edge=0xf0d070)
    give(hol, M_('mm_boot', 'rubber', img, grain=(700, 0.1), wear=(0.52, 0.6, 0.3)))
    # the LCD: a dark bezel and the grey-green glass with its digits
    bz = slab('bezel', 0.025, 0.034, 0.0022, r=0.001, sq=10, y0=FY - 0.0005, cx=0.056, n=40, caps=(0.5,), br=2)
    hardi(bz, M_PLASTIC, lambda g, n: lit(tint(0x18181a, g, 400, 0.1, 5), n))
    lcd = canvas(128, 192, 0x9aa88c)
    seg = 0x1a1e1a
    def digit(im, x0, d):
        S = {0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'}[d]
        w, hh, t = 0.15, 0.5, 0.035
        y0 = 0.28
        P = {'a': (x0, y0, x0 + w, y0 + t), 'g': (x0, y0 + hh / 2 - t / 2, x0 + w, y0 + hh / 2 + t / 2), 'd': (x0, y0 + hh - t, x0 + w, y0 + hh),
             'f': (x0, y0, x0 + t * 0.66, y0 + hh / 2), 'b': (x0 + w - t * 0.66, y0, x0 + w, y0 + hh / 2), 'e': (x0, y0 + hh / 2, x0 + t * 0.66, y0 + hh), 'c': (x0 + w - t * 0.66, y0 + hh / 2, x0 + w, y0 + hh)}
        for s_ in S: rect(im, *P[s_], seg)
    for i, d in enumerate((1, 2, 0, 7)): digit(lcd, 0.12 + i * 0.2, d)
    rect(lcd, 0.5, 0.74, 0.525, 0.78, seg)
    print_rows(lcd, 0.1, 0.1, 0.5, 0.15, seg, 1, 6)
    rect(lcd, 0.78, 0.84, 0.9, 0.9, seg)
    lim = decal_image(key + '_lcd', lcd)
    gl = slab('lcd', 0.021, 0.03, 0.0026, r=0.0006, sq=10, y0=FY - 0.0005, cx=0.056, n=40, caps=(0.5,), br=2)
    decal_uv_fn(gl, lambda p, n: ((p[2] + 0.03) / 0.06, (0.077 - p[0]) / 0.042) if n[1] > 0.7 else None)
    shade(gl)
    paint(gl, lambda g, n: C(0x9aa88c, len(g)))
    give(gl, M_('mm_lcd', 'glass', lim, grain=(900, 0.02), wear=None))
    # the dial: a dark knob with a grip bar and its white pointer
    kb = lathe('knob', [(0.0, FY), (0.021, FY), (0.0215, FY + 0.002), (0.0205, FY + 0.0035), (0.0, FY + 0.0035)], 40)
    bar = slab('bar', 0.0215, 0.0068, 0.0075, r=0.0022, sq=5, y0=FY + 0.003, n=36, caps=(0.5,), br=3)
    ang = math.radians(35)
    xform(bar, RY(ang))
    kn = join([kb, bar], 'dial')
    xform(kn, T(-0.012, 0, 0))
    shade(kn)
    def kcol(g, n):
        c = lit(tint(0x26282c, g, 400, 0.12, 6), n, 0.7, 0.5)
        lx = (g[:, 0] + 0.012) * math.cos(ang) - g[:, 2] * math.sin(ang)
        lz = (g[:, 0] + 0.012) * math.sin(ang) + g[:, 2] * math.cos(ang)
        ptr = (lx > 0.012) & (np.abs(lz) < 0.0016) & (g[:, 1] > FY + 0.009)
        return np.where(ptr[:, None], C(0xf0ece0, len(g)), c)
    paint(kn, kcol, edge=0x6a6e74)
    give(kn, M_PLASTIC)
    # buttons in a row under the display
    bts = []
    for k, (z, col) in enumerate(((-0.022, 0x3a7ad0), (-0.0075, 0xe8c030), (0.0075, 0x8a8e94), (0.022, 0x8a8e94))):
        b = slab('btn%d' % k, 0.0042, 0.0062, 0.0032, r=0.0013, sq=5, y0=FY - 0.0005, cx=0.024, cz=z, n=16, caps=(0.5,), br=2)
        paint(b, lambda g, n, col=col: lit(tint(col, g, 400, 0.1, 7), n, 0.7, 0.45), edge=0xf0f0f0)
        bts.append(b)
    bt = join(bts, 'buttons')
    shade(bt)
    give(bt, M_RUBBER)
    # the jacks, two with plugs in them
    jk = []
    JZ = (-0.024, -0.008, 0.008, 0.024)
    for k, z in enumerate(JZ):
        j = lathe('jack%d' % k, [(0.0, FY - 0.004), (0.0024, FY - 0.004), (0.0024, FY + 0.0026), (0.0034, FY + 0.0033), (0.0054, FY + 0.0033), (0.006, FY + 0.0026), (0.006, FY - 0.0005), (0.0, FY - 0.0005)], 16)
        xform(j, T(-0.064, 0, z))
        col = (0xe8c030, 0xd03a2a, 0x1c1c1e, 0xd03a2a)[k]
        paint(j, lambda g, n, col=col, z=z: np.where((np.hypot(g[:, 0] + 0.064, g[:, 2] - z) < 0.0026)[:, None], C(0x0a0a0a, len(g)), lit(tint(col, g, 400, 0.1, 8), n, 0.7, 0.4)))
        jk.append(j)
    jk = join(jk, 'jacks')
    shade(jk)
    give(jk, M_PLASTIC)
    leads = []
    for k, (z, col, side) in enumerate(((JZ[2], 0x1c1c1e, 0.0), (JZ[1], 0xc8201a, 1.0))):
        pl = lathe('plug%d' % k, [(0.0, FY + 0.003), (0.0042, FY + 0.003), (0.0046, FY + 0.006), (0.0038, FY + 0.016), (0.0024, FY + 0.019), (0.0, FY + 0.019)], 20)
        xform(pl, T(-0.064, 0, z))
        pz = 0.078 + 0.016 * k
        pts = [(-0.064, FY + 0.018, z), (-0.07, FY + 0.026, z + 0.002), (-0.094, FY + 0.012, z + 0.01 * (1 - k)), (-0.116, 0.004, z + 0.02),
               (-0.124, 0.0022, 0.05 + 0.01 * k), (-0.108, 0.0022, pz), (-0.075, 0.0022, pz + 0.002), (-0.052, 0.0024, pz)]
        cb = cable('lead%d' % k, pts, 0.0019, sub=1, step=0.007)
        pr = turned('probe%d' % k, [(0.0, -0.052), (0.0026, -0.052), (0.0034, -0.046), (0.0044, -0.04), (0.0048, -0.012), (0.0046, 0.006), (0.0068, 0.008), (0.0068, 0.011),
                                     (0.0024, 0.013), (0.0012, 0.015), (0.0011, 0.03), (0.0, 0.036)], 18)
        xform(pr, T(0.0, 0.0068, pz))
        def pcol(g, n, col=col):
            c = lit(tint(col, g, 400, 0.12, 9), n, 0.7, 0.5)
            tip = g[:, 0] > 0.013
            return np.where(tip[:, None], steelc(g, n, 0x9aa2aa, 0xe0e6ea, 10), c)
        ob = join([pl, cb, pr], 'lead%d' % k)
        shade(ob)
        paint(ob, pcol, edge=0x8a8e94)
        give(ob, M_RUBBER)
        leads.append(ob)
    m = join([hol, bz, gl, kn, bt, jk] + leads, 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 512, 160, key, angle=60)


# ---------------------------------------------------------------------------------------------------- soldering iron
def build_soldering_iron(key, grip=0x2a5ab4):
    reset(24)
    imats(globals())
    prof = [(0.0, -0.097), (0.0028, -0.097), (0.0034, -0.094)]
    for k in range(7):                                      # the ribbed strain relief
        x = -0.092 + k * 0.004
        r = 0.0036 + 0.0024 * k / 6
        prof += [(r, x), (r + 0.0008, x + 0.0015), (r + 0.0008, x + 0.0025)]
    prof += [(0.0072, -0.062), (0.0084, -0.05), (0.009, -0.03), (0.0092, -0.022)]
    gxs = np.linspace(-0.021, 0.064, 44)
    for x in gxs:
        t = (x + 0.021) / 0.085
        r = 0.0102 + 0.0012 * math.sin(t * math.pi * 1.2) + 0.0008 * smooth(0.7, 1.0, t)
        r -= 0.00045 * (math.sin(x * 2 * math.pi / 0.006) > 0.55) * smooth(0.0, 0.08, t) * smooth(1.0, 0.85, t)
        prof.append((r, x))
    prof += [(0.0096, 0.066), (0.0092, 0.068), (0.0122, 0.075), (0.0128, 0.0775), (0.0124, 0.079), (0.0062, 0.0805), (0.0, 0.0805)]
    hd = turned('handle', prof, 20)
    shade(hd, sharp=math.radians(60))
    def hcol(g, n):
        x = g[:, 0]
        c = lit(tint(0x1c1c1e, g, 400, 0.12, 1), n, 0.7, 0.5)
        c = np.where(((x > -0.062) & (x < -0.021))[:, None], lit(tint(0x2e3034, g, 400, 0.1, 2), n, 0.7, 0.5), c)
        gp = (x >= -0.021) & (x <= 0.066)
        r = np.hypot(g[:, 1], g[:, 2])
        gc = lit(tint(grip, g, 300, 0.12, 3), n, 0.7, 0.5) * (0.8 + 0.2 * smooth(0.0098, 0.0108, r))[:, None]
        c = np.where(gp[:, None], gc, c)
        return mixc(c, 0x1a1a1a, smooth(0.4, 0.8, nz(g, 300, 4, 2)) * gp * 0.3)
    paint(hd, hcol, edge=0x5a6070)
    give(hd, M_RUBBER)
    mt = turned('metal', [(0.0, 0.08), (0.0062, 0.08), (0.0064, 0.081), (0.0064, 0.091), (0.0058, 0.093), (0.0046, 0.094)] +
                [(0.0045, x) for x in np.linspace(0.096, 0.166, 12)] + [(0.0038, 0.169), (0.0027, 0.171), (0.0025, 0.184), (0.0017, 0.197), (0.0007, 0.206), (0.0, 0.208)], 20)
    dense(mt, 0.005)
    displace(mt, lambda g, n: knurl(g, 0, 0.0012, 0.0002) * ((g[:, 0] > 0.081) & (g[:, 0] < 0.09)))
    shade(mt, sharp=math.radians(50))
    def mcol(g, n):
        x = g[:, 0]
        c = steelc(g, n, 0x8a929a, 0xd0d6dc, 5)
        heat = smooth(0.12, 0.165, x)
        c = mixc(c, 0xb89a50, heat * 0.55)
        c = mixc(c, 0x5a4a8a, smooth(0.148, 0.166, x) * 0.55)
        tipc = hexmix(0x6a4428, 0x3a2418, smooth(-0.4, 0.6, nz(g, 2000, 6)))
        c = np.where((x > 0.17)[:, None], tipc, c)
        return np.where((x > 0.196)[:, None], steelc(g, n, 0x9aa0a6, 0xd8dcde, 7), c)
    paint(mt, mcol, edge=0xe0e6ea)
    give(mt, M_CHROME)
    Y = 0.0128
    cb = cable('cord', [(-0.095, Y, 0.0), (-0.112, Y - 0.004, 0.001), (-0.132, 0.0028, 0.012), (-0.146, 0.0028, 0.038), (-0.126, 0.0028, 0.062),
                        (-0.08, 0.0028, 0.068), (-0.036, 0.0028, 0.058), (-0.006, 0.0028, 0.054)], 0.0028, sub=1)
    shade(cb)
    paint(cb, lambda g, n: lit(tint(0x2a2c30, g, 400, 0.15, 8), n, 0.7, 0.5), edge=0x6a6e74)
    give(cb, M_RUBBER)
    plug = slab('plug', 0.016, 0.0115, 0.017, r=0.004, sq=4, cx=0.01, cz=0.054, n=36, caps=(0.5,), br=3, taper=0.0)
    shade(plug)
    paint(plug, lambda g, n: lit(tint(0x1c1c1e, g, 400, 0.12, 9), n, 0.7, 0.45), edge=0x5a5a60)
    give(plug, M_PLASTIC)
    pins = [rod('pin%d' % k, np.linspace(0.025, 0.044, 6), lambda x: 0.002 - 0.0004 * smooth(0.041, 0.044, x), 12, cy=lambda x: 0.0085, cz=lambda x, z=z: z) for k, z in enumerate((0.0465, 0.0615))]
    pn = join(pins, 'pins')
    hardi(pn, M_BRASS, lambda g, n: steelc(g, n, 0x9a8a50, 0xd8c890, 11))
    m = join([hd, mt, cb, plug, pn], 'main')
    xform(m, T(0, Y, 0))
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


# ---------------------------------------------------------------------------------------------------- binoculars
def _lens(name, x, r, y, z, facing=-1, seed=0):
    """coated glass: a shallow dome facing -x (or +x), deep blue-violet with an amber sheen and a window glint"""
    d = 0.0012 * facing
    ob = turned(name, [(0.0, 0.0), (r, 0.0), (r * 0.98, -d * 0.4), (r * 0.6, -d * 0.85), (0.0, -d)][::(1 if facing < 0 else -1)] if False else
                [(0.0, -0.0006), (r, -0.0006), (r, 0.0), (r * 0.6, 0.0008), (0.0, 0.0011)], 28)
    if facing < 0: xform(ob, RZ(math.pi))
    xform(ob, T(x, y, z))
    shade(ob)
    def col(g, n):
        dy, dz = (g[:, 1] - y) / r, (g[:, 2] - z) / r
        c = hexmix(0x141c34, 0x2a2450, smooth(-1, 1, dy))
        c = mixc(c, 0x8a5aa8, smooth(0.3, 0.9, -dz * 0.7 + dy * 0.5) * 0.6)
        c = mixc(c, 0xc89a40, smooth(0.5, 1.0, dz * 0.8 - dy * 0.4) * 0.45)
        glint = smooth(0.32, 0.18, np.hypot(dy - 0.42, dz + 0.3))
        return mixc(c, 0xf0f4ff, glint * 0.85)
    paint(ob, col)
    give(ob, M_GLASSI)
    return ob


def build_binoculars(key, armour=0x4e5a3c, metal=0x2a2c30):
    reset(24)
    imats(globals())
    Y = 0.0288
    bodies, metals, glass, rubber = [], [], [], []
    for s in (1, -1):
        cz = lambda x: s * (0.062 + (0.034 - 0.062) * smooth(-0.028, 0.03, x))
        hy = lambda x: 0.0255 - 0.0045 * smooth(-0.02, 0.04, x)
        hz = lambda x: 0.03 - 0.006 * smooth(-0.02, 0.04, x)
        xs = list(np.linspace(-0.046, 0.05, 22))
        hs = loft('housing%d' % s, xs, lambda x: ellipse(hy(x), hz(x), 24, cy=Y, cz=cz(x), sq=3.0))
        decal_uv_fn(hs, lambda p, n, s=s: ((p[0] + 0.046) / 0.096, (p[2] * s - 0.01) / 0.09) if (n[1] > 0.55 and p[1] > Y + 0.012) else None)
        bodies.append(hs)
        ob = turned('obj%d' % s, [(0.0, -0.0795), (0.0232, -0.0795), (0.0234, -0.0828), (0.0272, -0.0828), (0.0287, -0.0805), (0.0288, -0.073), (0.0284, -0.071),
                                   (0.0284, -0.06), (0.0286, -0.058), (0.0284, -0.044), (0.0, -0.036)], 32)
        xform(ob, T(0, Y, s * 0.062))
        bodies.append(ob)
        glass.append(_lens('lens%d' % s, -0.0795, 0.0232, Y, s * 0.062, -1, s))
        ep = turned('eye%d' % s, [(0.0, 0.044), (0.0165, 0.044), (0.0168, 0.05), (0.0158, 0.052), (0.0178, 0.054), (0.0186, 0.068), (0.0178, 0.0725), (0.0128, 0.073), (0.0118, 0.0705), (0.0, 0.0705)], 28)
        xform(ep, T(0, Y, s * 0.034))
        rubber.append(ep)
        glass.append(_lens('ey%d' % s, 0.0707, 0.0108, Y, s * 0.034, 1, s + 4))
        lug = loop_ring('lug%d' % s, 0.0, 0.0, 0.0045, 0.0045, 0.0014, 0.0014, n=16, m=8)
        xform(lug, M(T(0.032, Y + 0.004, s * 0.058), RX(math.pi / 2)))
        metals.append(lug)
    hs = join(bodies, 'armour')
    shade(hs, sharp=math.radians(55))
    def acol(g, n):
        c = lit(tint(armour, g, 300, 0.14, 1), n, 0.72, 0.45)
        ring = (g[:, 0] < -0.0705) & (np.hypot(g[:, 1] - Y, np.abs(g[:, 2]) - 0.062) > 0.02)
        c = np.where(ring[:, None], lit(tint(metal, g, 400, 0.1, 2), n, 0.7, 0.5), c)
        c = mixc(c, 0xc8a050, (np.abs(g[:, 0] + 0.0712) < 0.0008) * 0.8)
        return mixc(c, 0x2a2a20, smooth(0.5, 0.85, nz(g, 160, 3, 2)) * 0.35)
    paint(hs, acol, edge=0x8a9470)
    ga = canvas(128, 128, armour, 0.0)
    shape(ga, lambda u, v: ((u > 0.18) & (u < 0.78) & (v > 0.12) & (v < 0.88) & ((np.sin((u + v) * 90) > 0.2) ^ (np.sin((u - v) * 90) > 0.2))).astype(float) * 0.85, 0x2e3824)
    give(hs, M_('bn_armour', 'rubber', decal_image(key + '_grip', ga), grain=(800, 0.12), wear=(0.52, 0.6, 0.4)))
    rb = join(rubber, 'cups')
    shade(rb)
    paint(rb, lambda g, n: mixc(lit(tint(0x1e2020, g, 400, 0.12, 4), n, 0.7, 0.5), 0xe8e4d8, (np.abs(g[:, 0] - 0.0505) < 0.0007) * (g[:, 2] > 0) * (np.sin(np.arctan2(g[:, 1] - Y, g[:, 2] - 0.034) * 24) > 0.3)), edge=0x5a5e60)
    give(rb, M_RUBBER)
    # the hinge between the halves, the focus wheel on it, the bridges
    hg = rod('hinge', np.linspace(-0.03, 0.052, 12), lambda x: 0.0085 - 0.0015 * smooth(0.045, 0.052, x), 16, cy=lambda x: Y + 0.006)
    br1 = slab('bridge1', 0.009, 0.04, 0.007, r=0.003, sq=4, y0=Y + 0.006, cx=-0.022, n=28, caps=(0.5,), br=3)
    br2 = slab('bridge2', 0.008, 0.026, 0.006, r=0.0025, sq=4, y0=Y + 0.006, cx=0.04, n=28, caps=(0.5,), br=3)
    wh = rod('wheel', np.linspace(0.0, 0.018, 10), lambda x: 0.0118 - 0.0012 * (smooth(0.0, 0.0015, x) < 1) * 0 - 0.001 * (1 - smooth(0.0, 0.002, x)) - 0.001 * smooth(0.016, 0.018, x), 36, cy=lambda x: Y + 0.008)
    displace(wh, lambda g, n: -0.0007 * (np.sin(np.arctan2(g[:, 1] - Y - 0.008, g[:, 2]) * 30) > 0.2) * (np.abs(n[:, 0]) < 0.5))
    mt = join([hg, br1, br2, wh] + metals, 'metal')
    shade(mt, sharp=math.radians(50))
    paint(mt, lambda g, n: lit(tint(metal, g, 400, 0.12, 5), n, 0.65, 0.6), edge=0x9aa0a8)
    give(mt, M_PAINT)
    gl = join(glass, 'glass')
    pts = [(0.032, Y + 0.004, 0.064), (0.046, 0.02, 0.084), (0.074, 0.0016, 0.098), (0.11, 0.0012, 0.07), (0.124, 0.0012, 0.004), (0.112, 0.0012, -0.066),
           (0.076, 0.0016, -0.096), (0.046, 0.02, -0.084), (0.032, Y + 0.004, -0.064)]
    st = sweep('strap', pts, lambda t: ellipse(0.0062, 0.0008, 8, sq=6), n=56)
    shade(st)
    paint(st, lambda g, n: lit(hexmix(0x26262a, 0x34343a, smooth(-0.3, 0.3, np.sin(g[:, 0] * 900 + g[:, 2] * 900))), n, 0.7, 0.5), edge=0x5a5a60)
    give(st, M_('bn_strap', 'cloth', None, grain=(900, 0.14), wear=None))
    m = join([hs, rb, mt, gl, st], 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 512, 160, key, angle=60)


# ---------------------------------------------------------------------------------------------------- sewing kit
def _spool(name, col, L=0.02, R=0.0092, rt=0.0074, seed=0):
    prof = [(0.0, -L / 2), (R - 0.0005, -L / 2), (R, -L / 2 + 0.0005), (R, -L / 2 + 0.0018), (rt + 0.0004, -L / 2 + 0.0024)]
    prof += [(rt + 0.00025 * (k % 2), x) for k, x in enumerate(np.linspace(-L / 2 + 0.0028, L / 2 - 0.0028, 6))]
    prof += [(rt + 0.0004, L / 2 - 0.0024), (R, L / 2 - 0.0018), (R, L / 2 - 0.0005), (R - 0.0005, L / 2), (0.0, L / 2)]
    sp = turned(name, prof, 16)
    shade(sp)
    def c(g, n):
        r = np.hypot(g[:, 1], g[:, 2])
        thr = (np.abs(g[:, 0]) < L / 2 - 0.0021) & (r < rt + 0.0006)
        wood = lit(tint(0xc89a62, g, 600, 0.12, seed), n, 0.75, 0.35)
        wood = np.where((r < 0.0022)[:, None], C(0x3a2814, len(g)), wood)
        th = lit(C(col, len(g)) * (0.85 + 0.15 * np.sin(np.arctan2(g[:, 1], g[:, 2]) * 3 + g[:, 0] * 3000)[:, None] * 0.5), n, 0.75, 0.35)
        return np.where(thr[:, None], th, wood)
    paint(sp, c, edge=0xe0c090)
    assign(sp, [M_HWOOD, M_THREAD], lambda gc, gn: ((np.abs(gc[:, 0]) < L / 2 - 0.0022) & (np.hypot(gc[:, 1], gc[:, 2]) < rt + 0.0008)).astype(int))
    return sp


def build_sewing_kit(key, tin=0x2a6a8a, lidc=0x2a4a7a):
    reset(24)
    imats(globals())
    global M_THREAD
    M_THREAD = M_('sk_thread', 'cloth', None, grain=(900, 0.12), wear=None)
    TX, R, H = 0.064, 0.06, 0.032
    t = tray('tin', R, R, H, wall=0.0012, floor=0.0012, r=0.003, sq=2.0, n=48, cx=TX, step=0.01, caps=(0.5,))
    shade(t, sharp=math.radians(60))
    art = canvas(64, 768, tin)
    rect(art, 0, 0, 1, 0.1, 0xc8a040); rect(art, 0, 0.9, 1, 1, 0xc8a040)
    asp = 0.377 / 0.03
    for k in range(14):
        cu = (k + 0.5) / 14
        for j in range(5):
            a = j / 5 * 2 * math.pi
            disc(art, cu + math.cos(a) * 0.009, 0.5 + math.sin(a) * 0.11, 0.1, (0xf0e8e0, 0xe890a8)[k % 2], asp)
        disc(art, cu, 0.5, 0.07, 0xe8c040, asp)
        disc(art, cu + 1 / 28, 0.62, 0.07, 0x5a9a4a, asp)
    grunge(art, 0.08, 3)
    img = decal_image(key + '_side', art)
    def suv(p, n):
        dx, dz = p[0] - TX, p[2]
        if abs(n[1]) > 0.5 or (dx * n[0] + dz * n[2]) <= 0 or not (0.004 < p[1] < H - 0.002): return None
        return ((math.atan2(dz, dx) / (2 * math.pi)) % 1.0, 1 - (p[1] - 0.004) / (H - 0.006))
    decal_uv_fn(t, suv)
    def tcol(g, n):
        c = lit(hexmix(0xa8acb0, 0xd0d4d6, smooth(-0.5, 0.5, nz(g, 500, 1))), n, 0.75, 0.3)
        out = ((g[:, 0] - TX) * n[:, 0] + g[:, 2] * n[:, 2]) > 0
        c = np.where((out & (np.abs(n[:, 1]) < 0.5))[:, None], C(tin, len(g)), c)
        return mixc(c, 0x6a4a2a, smooth(0.6, 0.85, nz(g, 300, 2, 2)) * 0.3)
    paint(t, tcol, edge=0xd8dcde)
    give(t, M_('sk_tin', 'steel', img, grain=(800, 0.05), wear=(0.52, 0.58, 0.6)))
    parts = [t]
    for k, (dx, dz, col) in enumerate(((-0.022, -0.03, 0xc8201c), (0.002, -0.03, 0xe8b820), (-0.022, -0.008, 0x2a5ac0), (0.002, -0.008, 0x3a9a4a))):
        sp = _spool('spool%d' % k, col, seed=k)
        xform(sp, T(TX + dx, 0.0012 + 0.0092, dz))
        parts.append(sp)
    # the tomato pincushion and its pins
    pc = blob('cushion', lambda x, y, z: (x * 0.019 * (1 - 0.08 * np.cos(np.arctan2(z, x) * 8) ** 2), (y * 0.012 + 0.012) - 0.003 * (y > 0.8) * 0, z * 0.019 * (1 - 0.08 * np.cos(np.arctan2(z, x) * 8) ** 2)), 7)
    xform(pc, T(TX + 0.022, 0.0012, 0.024))
    shade(pc)
    def pcol(g, n):
        c = lit(tint(0xc8261c, g, 300, 0.15, 5), n, 0.7, 0.45)
        a = np.arctan2(g[:, 2] - 0.024, g[:, 0] - TX - 0.022)
        c = mixc(c, 0x7a1210, (np.cos(a * 8) ** 2 > 0.9) * 0.5)
        return c
    paint(pc, pcol, edge=0xe06050)
    give(pc, M_('sk_cushion', 'cloth', None, grain=(900, 0.12), wear=None))
    parts.append(pc)
    pins = []
    rng = np.random.default_rng(4)
    for k in range(6):
        a = k / 6 * 2 * math.pi + rng.uniform(-0.2, 0.2)
        el = rng.uniform(0.5, 1.2)
        d = np.array([math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)])
        base = np.array([TX + 0.022, 0.0012 + 0.012, 0.024]) + d * np.array([0.016, 0.011, 0.016])
        tip = base + d * 0.012
        pn = cable('pin%d' % k, [tuple(base - d * 0.004), tuple(tip)], 0.00045, nsec=5, step=0.006)
        hd = ellipsoid('ph%d' % k, tuple(tip), (0.0019, 0.0019, 0.0019), n=2)
        hcol = (0xe8c020, 0x2a6ad0, 0xf0f0f0, 0x3aa04a, 0xe86a1a)[k % 5]
        shade(pn); paint(pn, lambda g, n: steelc(g, n, 0x9aa2aa, 0xe0e6ea, 6)); give(pn, M_STEEL)
        shade(hd); paint(hd, lambda g, n, hcol=hcol: lit(C(hcol, len(g)), n, 0.65, 0.5), edge=0xffffff); give(hd, M_PLASTIC)
        pins += [pn, hd]
    parts += pins
    # a dimpled steel thimble, a coiled tape measure
    th = lathe('thimble', [(0.0, 0.0), (0.0082, 0.0), (0.0084, 0.0012), (0.0078, 0.0026), (0.0074, 0.014), (0.0064, 0.017), (0.0042, 0.0188), (0.0, 0.0192)], 20)
    dense(th, 0.003)
    displace(th, lambda g, n: -0.00035 * smooth(0.25, 0.1, cells(g, 1100, 7)[0]) * (g[:, 1] > 0.004))
    xform(th, T(TX - 0.03, 0.0012, 0.026))
    shade(th)
    paint(th, lambda g, n: steelc(g, n, 0x8a929a, 0xd0d8de, 8), edge=0xe8eef2)
    give(th, M_STEEL)
    parts.append(th)
    tp = lathe('tape', [(0.0, 0.0), (0.0125, 0.0), (0.0128, 0.0006)] + [(0.0128 - 0.00015 * (k % 2), y) for k, y in enumerate(np.linspace(0.001, 0.0105, 8))] + [(0.0125, 0.0112), (0.004, 0.0112), (0.0038, 0.0102), (0.0, 0.0102)], 20)
    xform(tp, T(TX - 0.004, 0.0012, 0.04))
    shade(tp)
    def tpcol(g, n):
        c = lit(tint(0xe8c83a, g, 400, 0.08, 9), n, 0.78, 0.25)
        a = np.arctan2(g[:, 2] - 0.04, g[:, 0] - TX + 0.004)
        tick = (np.abs(n[:, 1]) < 0.5) & (np.sin(a * 60) > 0.75)
        c = np.where(tick[:, None], C(0x1a1a1a, len(g)), c)
        return np.where(((np.hypot(g[:, 2] - 0.04, g[:, 0] - TX + 0.004) < 0.004) & (n[:, 1] > 0.5))[:, None], C(0x8a6a2a, len(g)), c)
    paint(tp, tpcol, edge=0xf0e070)
    give(tp, M_('sk_tape', 'paper', None, grain=(800, 0.06), wear=None))
    parts.append(tp)
    # the lid beside it, its wreath up
    lid = lathe('lid', [(0.0, 0.0085), (0.03, 0.0085), (0.055, 0.0079), (0.06, 0.0072), (0.0614, 0.0062), (0.0614, 0.0008), (0.0622, 0.0002), (0.0618, 0.0), (0.0608, 0.0006), (0.0608, 0.006), (0.0, 0.0072)], 48)
    shade(lid, sharp=math.radians(60))
    la = canvas(256, 256, lidc)
    disc(la, 0.5, 0.5, 0.47, 0xc8a040); disc(la, 0.5, 0.5, 0.45, lidc)
    for k in range(12):
        a = k / 12 * 2 * math.pi
        cu, cv = 0.5 + math.cos(a) * 0.33, 0.5 + math.sin(a) * 0.33
        disc(la, 0.5 + math.cos(a + 0.26) * 0.36, 0.5 + math.sin(a + 0.26) * 0.36, 0.035, 0x5a9a4a)
        for j in range(5):
            b = j / 5 * 2 * math.pi
            disc(la, cu + math.cos(b) * 0.035, cv + math.sin(b) * 0.035, 0.032, (0xf0e8e0, 0xe890a8, 0xe8c040)[k % 3])
        disc(la, cu, cv, 0.02, (0xe8c040, 0xc8302a, 0xc8302a)[k % 3])
    disc(la, 0.5, 0.5, 0.2, 0xf0e6cc)
    shape(la, lambda u, v: ((np.abs((u - 0.5) + (v - 0.5)) < 0.012) & (np.abs(u - v) < 0.26)).astype(float), 0x8a929a)
    shape(la, lambda u, v: ((np.abs(np.hypot(u - 0.42, v - 0.58) - 0.07) < 0.01) & (u < 0.46)).astype(float), 0xc8201c)
    shape(la, lambda u, v: ((np.abs(np.hypot(u - 0.56, v - 0.44) - 0.06) < 0.01) & (u > 0.54)).astype(float), 0xc8201c)
    grunge(la, 0.08, 11)
    limg = decal_image(key + '_lid', la)
    decal_uv_fn(lid, lambda p, n: ((p[0] + 0.0614) / 0.1228, (p[2] + 0.0614) / 0.1228) if n[1] > 0.8 else None)
    paint(lid, lambda g, n: mixc(lit(C(lidc, len(g)), n, 0.75, 0.3), 0xa8acb0, (n[:, 1] < -0.3)), edge=0xd8dcde)
    give(lid, M_('sk_lid', 'steel', limg, grain=(800, 0.05), wear=(0.52, 0.58, 0.6)))
    xform(lid, T(-0.064, 0, 0))
    parts.append(lid)
    m = join(parts, 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 512, 160, key, angle=60)


# ---------------------------------------------------------------------------------------------------- toolbox
def build_toolbox_item(key, enamel=0xb4241c):
    reset(24)
    imats(globals())
    HX, HZ, BH = 0.215, 0.098, 0.13
    TBP = M_('tb_enamel', 'paint', None, grain=(500, 0.07), wear=(0.53, 0.6, 0.55))
    def red(g, n, seed):
        c = lit(tint(enamel, g, 120, 0.1, seed), n, 0.72, 0.4)
        c = mixc(c, 0x4a3a2a, smooth(0.03, 0.0, g[:, 1]) * 0.6)
        c = mixc(c, 0x3a1a14, smooth(0.6, 0.85, nz(g, 60, seed + 1, 2)) * 0.3)
        return c
    base = slab('base', HX, HZ, BH, r=0.004, rb=0.006, sq=14, n=56, step=0.04, caps=(0.35, 0.75), br=3)
    displace(base, lambda g, n: -0.0025 * np.exp(-(((g[:, 0] - 0.11) / 0.025) ** 2 + ((g[:, 1] - 0.05) / 0.02) ** 2)) * (n[:, 2] > 0.7))
    shade(base, sharp=math.radians(50))
    paint(base, lambda g, n: red(g, n, 1), edge=0x7a8288)
    give(base, TBP)
    rim = slab('rim', HX + 0.0025, HZ + 0.0025, 0.009, r=0.003, sq=14, y0=BH - 0.006, n=56, caps=(0.6,), br=3)
    shade(rim)
    paint(rim, lambda g, n: red(g, n, 2), edge=0xb8c0c6)
    give(rim, TBP)
    # the gabled lid: its section extruded along x
    L = 2 * HX + 0.004
    sec = [(-HZ - 0.002, 0.0), (HZ + 0.002, 0.0), (HZ + 0.002, 0.014), (0.062, 0.052), (-0.062, 0.052), (-HZ - 0.002, 0.014)]
    lid = extrude('lid', sec, L, bevel=0.004, segs=2)
    warp(lid, lambda g: np.stack([g[:, 1] - L / 2, g[:, 2] + BH + 0.003, g[:, 0]], 1))
    recalc(lid)
    dense(lid, 0.05)
    shade(lid, sharp=math.radians(40))
    paint(lid, lambda g, n: red(g, n, 3), edge=0xb8c0c6)
    give(lid, TBP)
    TOP = BH + 0.003 + 0.052
    ribs = [rod('rib%d' % k, np.linspace(-0.17, 0.17, 16), lambda x: 0.005 * math.sqrt(max(0.0, 1 - (abs(x) / 0.17) ** 8)) + 0.0004, 8, ry=lambda x: 0.0018 * math.sqrt(max(0.0, 1 - (abs(x) / 0.17) ** 8)) + 0.0002, cy=lambda x: TOP, cz=lambda x, z=z: z) for k, z in enumerate((-0.035, 0.035))]
    rb = join(ribs, 'ribs')
    shade(rb)
    paint(rb, lambda g, n: red(g, n, 4), edge=0xc8d0d6)
    give(rb, TBP)
    # the handle: chrome bar on two brackets, a black ribbed grip
    hb = cable('handle', [(-0.125, TOP + 0.004, 0), (-0.122, TOP + 0.03, 0), (-0.1, TOP + 0.038, 0), (0.1, TOP + 0.038, 0), (0.122, TOP + 0.03, 0), (0.125, TOP + 0.004, 0)], 0.0045, nsec=10, step=0.008)
    brs = [slab('br%d' % k, 0.013, 0.011, 0.009, r=0.003, sq=4, y0=TOP - 0.002, cx=x, n=16, caps=(0.5,), br=3) for k, x in enumerate((-0.125, 0.125))]
    pins = [cyl('hp%d' % k, (x, TOP + 0.006, 0), 0.0035, 0.026, 12, axis='z') for k, x in enumerate((-0.125, 0.125))]
    ch = join([hb] + brs + pins, 'chrome')
    shade(ch)
    paint(ch, lambda g, n: steelc(g, n, 0x8a929a, 0xd0d8de, 5), edge=0xe8eef2)
    give(ch, M_CHROME)
    gp = rod('grip', np.linspace(-0.072, 0.072, 24), lambda x: 0.0095 + 0.0012 * (math.sin((x + 0.072) / 0.144 * math.pi * 4) ** 2) - 0.002 * smooth(0.064, 0.072, abs(x)), 12, cy=lambda x: TOP + 0.038)
    shade(gp)
    paint(gp, lambda g, n: lit(tint(0x1c1c1e, g, 400, 0.15, 6), n, 0.65, 0.55), edge=0x6a6e72)
    give(gp, M_RUBBER)
    # latches on the front, a hasp and a brass padlock in the middle, the piano hinge behind
    hw = []
    for x in (-0.15, 0.15):
        hw.append(slab('lb%d' % (x > 0), 0.014, 0.0025, 0.03, r=0.0015, sq=6, y0=BH - 0.036, cx=x, cz=HZ + 0.002, n=16, caps=(0.5,), br=2))
        cl = slab('lc%d' % (x > 0), 0.011, 0.0022, 0.028, r=0.0015, sq=6, y0=0.0, cx=0.0, cz=0.0, n=16, caps=(0.5,), br=2)
        xform(cl, M(T(x, BH - 0.01, HZ + 0.0045), RX(-0.32)))
        hw.append(cl)
    hp = slab('hasp', 0.009, 0.0022, 0.026, r=0.0015, sq=6, y0=BH - 0.012, cz=HZ + 0.004, n=24, caps=(0.5,), br=2)
    hw.append(hp)
    hn = rod('hinge', np.linspace(-0.2, 0.2, 20), lambda x: 0.0035, 8, cy=lambda x: BH + 0.002, cz=lambda x: -HZ - 0.003)
    hw.append(hn)
    hw = join(hw, 'hardware')
    shade(hw)
    paint(hw, lambda g, n: mixc(steelc(g, n, 0x7a828a, 0xc0c8ce, 7), 0x2a2c30, (g[:, 2] < -HZ) * (np.sin(g[:, 0] * 2 * math.pi / 0.04) > 0.92)), edge=0xe0e6ea)
    give(hw, M_CHROME)
    lk = slab('lock', 0.012, 0.0055, 0.022, r=0.003, sq=4, y0=BH - 0.04, cz=HZ + 0.011, n=28, caps=(0.5,), br=3)
    sh = loop_ring('shackle', 0.0, 0.0, 0.0075, 0.009, 0.0016, 0.0016, n=24, m=8)
    xform(sh, M(T(0, BH - 0.016, HZ + 0.011), RX(math.pi / 2)))
    lk = join([lk, sh], 'lock')
    shade(lk)
    paint(lk, lambda g, n: np.where((g[:, 1] > BH - 0.018)[:, None], steelc(g, n, 0x9aa2a8, 0xd8dee2, 8), mixc(steelc(g, n, 0x9a7a30, 0xd8b860, 9), 0x2a2010, ((np.abs(g[:, 0]) < 0.0014) & (np.abs(g[:, 1] - BH + 0.03) < 0.004) & (n[:, 2] > 0.6)))), edge=0xf0dca0)
    give(lk, M_BRASS)
    m = join([base, rim, lid, rb, ch, gp, hw, lk], 'main')
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], 512, 192, key, angle=60)
