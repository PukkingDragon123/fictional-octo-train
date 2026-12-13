"""Poles, heads and improvised weapons (items mop, broom, umbrella, fire_axe, spear_wood, spear_knife, nailed_plank,
spiked_club, pg_ruler, tennis_racket), lying along x with the grip toward -x, real size (see fam_blunt.py for the
shared wood, tape, nail, grime and blood pieces)."""
from fam_blunt import *
from ikit import _sring


def flat_head(name, outline, th, taper, step=0.005, bevel=0.0015):
    """a flat steel head lying in the floor plane: outline [(x, z)...] CCW from above, th thick (y), taper(x, z) ->
    thickness factor 0..1 (the ground bevel toward an edge)"""
    ob = extrude(name, outline, th, bevel=bevel, segs=1)
    dense(ob, step)
    g = get_co(ob)
    k = np.array([taper(p[0], p[2]) for p in g])
    g[:, 1] = th / 2 + (g[:, 1] - th / 2) * k
    set_co(ob, g)
    recalc(ob)
    return ob


# ---------------------------------------------------------------------------------------------------- mop
def build_mop(key, handle=0x2a6a9a):
    setup(globals())
    R = 0.0115
    prof = [(0.0, -0.62), (0.0098, -0.62), (0.0128, -0.615), (0.0128, -0.585), (0.0118, -0.58)] + [(R, x) for x in np.arange(-0.575, 0.43, 0.04)] + [(R, 0.43), (0.0, 0.43)]
    hd = turned('handle', prof, 18)
    shade(hd)
    paint(hd, lambda g, n: grime(np.where((g[:, 0] < -0.578)[:, None], lit(tint(0x1c1c1e, g, 300, 0.1, 1), n), lit(tint(handle, g, 200, 0.1, 2), n, 0.72, 0.4)), g, -0.6, -0.25, 0.45, 3), edge=0xb8c8d0)
    give(hd, M_PAINT)
    cl = slab('clamp', 0.02, 0.038, 0.022, r=0.004, sq=4, cx=0.445, y0=-0.011, n=32, caps=(0.5,), br=3)
    ys = rod('socket', np.linspace(0.41, 0.44, 6), lambda x: 0.0142, 16)
    cl = join([cl, ys], 'clamp')
    shade(cl)
    paint(cl, lambda g, n: rust(steelc(g, n, 0x7a828a, 0xb0b8c0, 4), g, 0.3, 5), edge=0xd0d8de)
    give(cl, M_STEEL)
    rng = np.random.default_rng(3)
    strands = []
    for i in range(22):
        z0 = -0.033 + i * 0.0031 + rng.uniform(-0.001, 0.001)
        a = (z0 / 0.034) * 0.75 + rng.uniform(-0.12, 0.12)
        L = rng.uniform(0.2, 0.3)
        pts = []
        for j in range(7):
            t = j / 6
            r_ = L * t
            wig = math.sin(t * 7 + i) * 0.012 * t
            pts.append((0.46 + r_ * math.cos(a) + wig * -math.sin(a), max(0.006, 0.0 + 0.004 * (1 - t)) * (1 if t > 0 else 1) + (0.0 if t > 0 else 0.0), z0 + r_ * math.sin(a) + wig * math.cos(a)))
        pts[0] = (0.448, 0.0, z0 * 0.9)
        strands.append(sweep('s%d' % i, pts, lambda t: ellipse(0.0068 * (1 - 0.25 * t), 0.0058 * (1 - 0.25 * t), 6), n=12))
    st = join(strands, 'strands')
    displace(st, lambda g, n: 0.0008 * nz(g, 600, 6))
    shade(st)
    def sc(g, n):
        c = lit(hexmix(0xa8a498, 0xd0ccc0, smooth(-0.5, 0.5, nz(g * [1, 1, 3], 400, 7))), n, 0.72, 0.4)
        c = mixc(c, 0x6a5e48, smooth(0.6, 0.75, g[:, 0]) * (0.5 + 0.5 * nz(g, 80, 8)) * 0.6)
        return mixc(c, 0x8a8478, smooth(0.0, 0.5, nz(g, 50, 9)) * 0.3)
    paint(st, sc, edge=0xf0ece4)
    give(st, M_('mop_cotton', 'cloth', None, grain=(900, 0.14), wear=None))
    m = [hd, cl, st]
    for o in m: xform(o, T(0, 0.0115, 0))
    finish_item(m, key, 512, 192)


# ---------------------------------------------------------------------------------------------------- broom
def build_broom(key, handle=0xb8281e):
    setup(globals())
    R = 0.0125
    prof = [(0.0, -0.66), (0.0105, -0.66), (0.0125, -0.655)] + [(R, x) for x in np.arange(-0.65, 0.12, 0.04)] + [(R, 0.12), (0.0, 0.122)]
    hd = turned('handle', prof, 18)
    shade(hd)
    paint(hd, lambda g, n: grime(lit(tint(handle, g, 200, 0.1, 1), n, 0.72, 0.4), g, -0.66, -0.3, 0.45, 2), edge=0xd8c8b8)
    give(hd, M_PAINT)
    # the corn head: round at the neck, flaring flat into a fan, its ragged end
    X0, X1 = 0.06, 0.44
    def hy(x): t = (x - X0) / (X1 - X0); return 0.022 - 0.006 * smooth(0.1, 0.7, t)
    def hz(x): t = (x - X0) / (X1 - X0); return 0.022 + 0.13 * smooth(0.05, 0.85, t) ** 1.2
    def sqf(x): t = (x - X0) / (X1 - X0); return 2.0 + 5.0 * smooth(0.0, 0.6, t)
    xs = list(np.linspace(X0, X0 + 0.01, 4)) + list(np.linspace(X0 + 0.015, X1, 30))
    bh = loft('head', xs, lambda x: ellipse(hy(x) * (0.7 + 0.3 * smooth(X0, X0 + 0.012, x)), hz(x) * (0.7 + 0.3 * smooth(X0, X0 + 0.012, x)), 40, sq=sqf(x)))
    g = get_co(bh)
    end = smooth(X1 - 0.03, X1, g[:, 0])
    g[:, 0] -= end * (0.012 * (nz(g * [0, 0, 1], 400, 3) * 0.5 + 0.5) + 0.004 * np.abs(np.sin(g[:, 2] * 300)))
    set_co(bh, g)
    recalc(bh)
    xform(bh, T(0, 0, 0))
    shade(bh)
    def bc(g, n):
        x = g[:, 0]
        c = lit(hexmix(0xc8a050, 0xe0c070, smooth(-0.4, 0.4, np.sin(g[:, 2] * 900 + nz(g, 80, 4) * 3))), n, 0.72, 0.4)
        c = mixc(c, 0x8a6a30, smooth(0.0, 0.6, nz(g * [0.2, 1, 3], 300, 5)) * 0.35)
        for xc in (0.11, 0.15, 0.19):
            c = mixc(c, 0xc8281e, smooth(0.0035, 0.002, np.abs(x - xc)))
        c = mixc(c, 0x4a3a22, smooth(X1 - 0.08, X1, x) * 0.45)
        return c
    paint(bh, bc, edge=0xf0d890)
    give(bh, M_('broom_straw', 'cloth', None, grain=(900, 0.14), wear=None))
    wire = rod('wire', np.linspace(X0 - 0.002, X0 + 0.022, 6), lambda x: 0.0232, 20)
    hardi(wire, M_STEEL, lambda g, n: rust(steelc(g, n, 0x7a828a, 0xb8c0c8, 6), g, 0.4, 7))
    parts = [hd, bh, wire]
    for o in parts: xform(o, T(0, 0.0215, 0))
    finish_item(parts, key, 512, 192)


# ---------------------------------------------------------------------------------------------------- umbrella
def build_umbrella(key, canopy=0x1e2c58):
    setup(globals())
    # the crook handle curling in the floor plane at -x
    hk = [(-0.29, 0.0, 0.0), (-0.33, 0.0, 0.0)] + [(-0.36 - 0.042 * math.sin(math.pi * k / 10), 0.0, -0.042 + 0.042 * math.cos(math.pi * k / 10)) for k in range(11)] + [(-0.355, 0.0, -0.084), (-0.345, 0.0, -0.082)]
    hd = sweep('crook', hk, lambda t: ellipse(0.0105, 0.0105, 16), n=40)
    shade(hd)
    paint(hd, lambda g, n: grime(woodc(g * [1, 1, 1], n, 'dark', 1, 120), g, -0.4, -0.3, 0.2, 2), edge=0xa87850)
    give(hd, M_HWOOD)
    sh = rod('shaft', np.linspace(-0.3, -0.2, 6), lambda x: 0.0055, 12)
    fer = turned('tip', [(0.0, 0.36), (0.006, 0.36), (0.0062, 0.37), (0.004, 0.41), (0.0018, 0.432), (0.0, 0.435)], 14)
    mt = join([sh, fer], 'metal')
    shade(mt)
    paint(mt, lambda g, n: steelc(g, n, 0x7a828a, 0xc0c8d0, 3), edge=0xe0e6ea)
    give(mt, M_CHROME)
    # the folded canopy: a pleated spindle, fat where the cloth bunches over the runner, tapering to the tip
    X0, X1 = -0.215, 0.37
    def rr(x):
        t = (x - X0) / (X1 - X0)
        return 0.008 + 0.03 * math.sin(min(1.0, t / 0.28) * math.pi / 2) * (1 - smooth(0.25, 1.0, t) ** 1.3) + 0.002
    xs = list(np.linspace(X0, X1, 46))
    def sec(x):
        out = []
        for k in range(48):
            a = k / 48 * 2 * math.pi
            r = rr(x) * (1 + 0.16 * abs(math.sin(a * 4)) ** 0.7 - 0.08)
            out.append((r * math.cos(a), r * math.sin(a)))
        return out
    cv = loft('canopy', xs, sec)
    displace(cv, lambda g, n: 0.0012 * nz(g, 120, 4) * smooth(-0.2, -0.05, g[:, 0]))
    shade(cv)
    def cc(g, n):
        c = lit(tint(canopy, g, 200, 0.1, 5), n, 0.68, 0.5)
        a = np.arctan2(g[:, 2], g[:, 1])
        c = c * (0.85 + 0.2 * np.abs(np.sin(a * 4)))[:, None]
        return mixc(c, 0x3a4a78, smooth(0.6, 0.8, nz(g, 300, 6)) * 0.3)
    paint(cv, cc, edge=0x4a5a8a)
    give(cv, M_('umb_cloth', 'cloth', None, grain=(900, 0.08), wear=None))
    strap = rod('strap', np.linspace(0.02, 0.045, 6), lambda x: rr(x) * 1.12 + 0.0012, 32)
    btn = lathe('snap', [(0.0, 0.0), (0.0045, 0.0), (0.0045, 0.0015), (0.0035, 0.0025), (0.0, 0.0028)], 14)
    xform(btn, T(0.032, rr(0.032) * 1.12 + 0.001, 0))
    st = join([strap, btn], 'strap')
    shade(st)
    paint(st, lambda g, n: np.where((g[:, 1] > rr(0.032) * 1.12 + 0.0018)[:, None], steelc(g, n, 0x7a828a, 0xc8d0d6, 7), lit(tint(canopy, g, 200, 0.1, 8), n, 0.65, 0.45)), edge=0x5a6a9a)
    give(st, M_('umb_strap', 'cloth', None, grain=(900, 0.08), wear=None))
    parts = [hd, mt, cv, st]
    for o in parts: xform(o, T(0, 0.0105, 0))
    finish_item(parts, key, 512, 192)


# ---------------------------------------------------------------------------------------------------- fire axe
def build_fire_axe(key, head=0xc0221a):
    setup(globals())
    x0, x1 = -0.44, 0.42
    hz = lambda x: 0.0175 + 0.004 * smooth(-0.38, -0.44, x) + 0.002 * smooth(0.3, 0.4, x)
    hy = lambda x: 0.0125 + 0.0025 * smooth(-0.38, -0.44, x)
    zc = lambda x: 0.008 * math.sin((x - x0) / (x1 - x0) * math.pi)
    h = handle_loft('handle', x0, x1, hz, hy, zc, n=60, nsec=18, sq=2.4, round_end=0.008)
    displace(h, lambda g, n: -0.0006 * (np.sin(g[:, 0] * 2 * math.pi / 0.012) > 0.4) * (g[:, 0] < -0.3))
    shade(h)
    paint(h, lambda g, n: grime(woodc(g, n, 'hickory', 1, 50), g, -0.44, -0.2, 0.5, 2), edge=0xd8a868)
    give(h, M_HWOOD)
    HX, TH = 0.375, 0.026
    out = [(HX - 0.004, -0.15), (HX + 0.004, -0.148), (HX + 0.012, -0.085), (HX + 0.026, -0.024), (HX + 0.032, 0.02), (HX + 0.06, 0.07), (HX + 0.075, 0.118),
           (HX + 0.02, 0.126), (HX - 0.045, 0.118), (HX - 0.03, 0.07), (HX - 0.032, 0.02), (HX - 0.03, -0.024), (HX - 0.018, -0.085), (HX - 0.009, -0.147)]
    def tap(x, z):
        if z > 0.03: return max(0.06, 1 - smooth(0.07, 0.12, z) ** 0.85 * 0.94)
        if z < -0.03: return max(0.12, 1 - smooth(-0.04, -0.15, z) * 0.85)
        return 1.0
    hd = flat_head('head', out, TH, tap, 0.008)
    xform(hd, T(0, -TH / 2, 0))
    recalc(hd)
    shade(hd, sharp=math.radians(35))
    def hc(g, n):
        c = lit(tint(head, g, 300, 0.12, 3), n, 0.72, 0.4)
        bev = smooth(0.088, 0.1, g[:, 2])
        c = c + (steel_col(g, smooth(0.1, 0.124, g[:, 2]), 0.5, rust=0.25, seed=4) - c) * bev[:, None]
        c = c + (steelc(g, n, 0x5a6068, 0x9aa2aa, 5) - c) * smooth(-0.12, -0.14, g[:, 2])[:, None]
        c = mixc(c, 0x2a2c30, (np.abs(g[:, 2]) < 0.022) * (np.abs(g[:, 0] - HX) < 0.02) * 0.4)
        return rust(c, g, 0.35, 6)
    paint(hd, hc, edge=0xb8c4cc)
    give(hd, M_PAINT)
    finish_item([h, hd], key, 512, 192)


# ---------------------------------------------------------------------------------------------------- spears
def build_spear_wood(key):
    setup(globals())
    X0, X1 = -0.85, 0.86
    rng = np.random.default_rng(2)
    knots = rng.uniform(X0 + 0.1, X1 - 0.3, 6)
    def rr(x):
        r = 0.0175 - 0.003 * (x - X0) / (X1 - X0)
        r += sum(0.0025 * math.exp(-((x - k) / 0.012) ** 2) for k in knots)
        if x > X1 - 0.16: r *= max(0.03, 1 - smooth(X1 - 0.16, X1, x) ** 0.9)
        return r
    xs = [X0, X0 + 0.002] + list(np.arange(X0 + 0.006, X1 - 0.16, 0.025)) + list(np.linspace(X1 - 0.16, X1, 14))
    sp = rod('pole', xs, rr, 16, cz=lambda x: 0.012 * math.sin((x - X0) * 3.1) * 0.7, cy=lambda x: 0.003 * math.sin((x - X0) * 4.3))
    g = get_co(sp)
    a = np.arctan2(g[:, 2], g[:, 1])
    facet = 0.0012 * np.abs(np.sin(a * 3)) * smooth(X1 - 0.16, X1 - 0.05, g[:, 0])
    displace(sp, lambda g, n: -facet + 0.0003 * nz(g, 300, 1))
    shade(sp, sharp=math.radians(45))
    def c(g, n):
        x = g[:, 0]
        bark = smooth(0.0, 0.25, nz(g * [0.15, 1, 1], 120, 3)) * smooth(X1 - 0.3, X1 - 0.4, x)
        cc = woodc(g, n, 'pine', 4, 120)
        cc = mixc(cc, 0x4a3a2c, bark * 0.85)
        cc = mixc(cc, 0x5a4a3a, (np.abs(nz(g, 900, 5)) < 0.03) * bark * 0.5)
        cc = mixc(cc, 0x1c1814, smooth(X1 - 0.12, X1 - 0.02, x) * (0.7 + 0.3 * nz(g, 900, 6)))
        return grime(cc, g, X0, X0 + 0.35, 0.4, 7)
    paint(sp, c, edge=0xe8c890)
    give(sp, M_HWOOD)
    wr = tape('rag', X0 + 0.12, X0 + 0.42, lambda x: rr(x) + 0.0006, 0x9a8a6a, 0.03, seed=8, th=0.0016)
    parts = [sp, wr]
    for o in parts: xform(o, T(0, 0.02, 0))
    finish_item(parts, key, 512, 192)


def build_spear_knife(key):
    setup(globals())
    X0, X1 = -0.72, 0.5
    R = 0.012
    prof = [(0.0, X0), (0.0105, X0), (0.012, X0 + 0.003)] + [(R, x) for x in np.arange(X0 + 0.01, X1, 0.04)] + [(R, X1), (0.0102, X1 + 0.002), (0.0, X1 + 0.002)]
    pole = turned('pole', prof, 18)
    shade(pole)
    paint(pole, lambda g, n: grime(lit(tint(0x3a6a3a, g, 200, 0.12, 1), n, 0.72, 0.4) * (1 - 0.4 * smooth(0.55, 0.8, nz(g, 200, 2)))[:, None], g, X0, X0 + 0.3, 0.5, 3), edge=0xb8a888)
    give(pole, M_PAINT)
    # the kitchen knife: its handle laid along the pole's top, the blade out past the end
    KY = R + 0.0045
    hd = handle_loft('khandle', X1 - 0.11, X1 + 0.005, lambda x: 0.0085, lambda x: 0.0055, lambda x: 0.0, n=16, nsec=12, sq=3.0, round_end=0.004)
    xform(hd, T(0, KY - 0.003, 0))
    shade(hd)
    paint(hd, lambda g, n: lit(tint(0x1c1c1e, g, 300, 0.1, 4), n, 0.7, 0.45), edge=0x5a5a5a)
    give(hd, M_PLASTIC)
    BX0, BX1 = X1 + 0.005, X1 + 0.2
    spine = lambda x: 0.0045 * (1 - smooth(BX1 - 0.06, BX1, x) ** 2)
    edge = lambda x: -0.032 * (1 - smooth(BX0 + 0.05, BX1, x) ** 1.6) + 0.004 * smooth(BX1 - 0.03, BX1, x) - 0.0005
    th = lambda u, x: 0.0022 * (1 - u) ** 0.8 + 0.0003
    bl = blade_mesh('blade', BX0, BX1, spine, edge, th, nx=40)
    dense(bl, 0.006)
    paint(bl, lambda g, n: rust(steel_col(g, blade_u(g, spine, edge), 0.65, rust=0.4, seed=5), g, 0.25, 6), edge=0xe0e8ee)
    xform(bl, T(0, KY - 0.003, 0.012))
    shade(bl, sharp=math.radians(30))
    give(bl, M_STEEL)
    # lashings: cord wraps and a band of duct tape over the handle
    cord = tape('cord', X1 - 0.1, X1 - 0.055, lambda x: R + 0.004, 0xc8b078, 0.004, seed=7, th=0.0018)
    duct = tape('duct', X1 - 0.045, X1 - 0.005, lambda x: R + 0.0042, 0x9aa0a4, 0.02, seed=8, th=0.0012)
    parts = [pole, hd, bl, cord, duct]
    for o in parts: xform(o, T(0, R + 0.002, 0))
    finish_item(parts, key, 512, 192)


# ---------------------------------------------------------------------------------------------------- nailed plank, spiked club
def build_nailed_plank(key):
    setup(globals())
    L, W, H = 0.37, 0.0445, 0.038
    pl = slab('plank', L, W, H, r=0.003, sq=24, n=96, step=0.01, caps=(0.5,), br=3)
    displace(pl, lambda g, n: 0.0004 * nz(g * [0.1, 1, 1], 200, 1))
    shade(pl, sharp=math.radians(50))
    rng = np.random.default_rng(4)
    kx = rng.uniform(-0.3, 0.3, 3)
    def c(g, n):
        cc = woodc(g, n, 'pine', 2, 160)
        for k in kx:
            cc = mixc(cc, 0x6a4422, smooth(0.012, 0.004, np.hypot(g[:, 0] - k, (g[:, 2] - 0.01 * k / 0.3) * 1.5)) * 0.8)
        endg = np.abs(n[:, 0]) > 0.7
        cc = np.where(endg[:, None], lit(hexmix(0xb88a52, 0xd8aa70, smooth(-0.5, 0.5, np.sin(np.hypot(g[:, 1] + 0.05, g[:, 2]) * 600))), n), cc)
        cc = grime(cc, g, -L, -0.15, 0.4, 3)
        return blood(cc, g, smooth(0.22, 0.34, g[:, 0]) * smooth(0.0, 0.5, nz(g, 40, 5) + 0.4), 6, 70, col=(0x3a0a06, 0x6a140c))
    paint(pl, c, edge=0xe8c898)
    give(pl, M_HWOOD)
    parts = [pl]
    for i in range(8):
        x = 0.24 + (i // 2) * 0.034 + rng.uniform(-0.006, 0.006)
        if i % 2 == 0:
            p = (x, H, rng.uniform(-0.03, 0.03)); d = (rng.uniform(-0.25, 0.25), 1, rng.uniform(-0.3, 0.3))
        else:
            s = 1 if (i // 2) % 2 else -1
            p = (x, H * rng.uniform(0.35, 0.65), s * W); d = (rng.uniform(-0.2, 0.2), rng.uniform(0.0, 0.4), s)
        parts.append(nail('n%d' % i, p, d, rng.uniform(0.04, 0.06), r=0.0021, bend=rng.uniform(0.0, 0.015) * (i % 3 == 1), bdir=(1, 0, 0), seed=10 + i))
    rag = loft('rag', list(np.linspace(-L + 0.02, -L + 0.17, 20)), lambda x: [(H / 2 + a * 1.08 + 0.0015 * math.sin(x * 160 + k), b * 1.06) for k, (a, b) in enumerate(_sq_sec(H / 2, W))])
    displace(rag, lambda g, n: 0.0012 * nz(g, 200, 7) + 0.0008 * (np.sin(g[:, 0] * 2 * math.pi / 0.025 + np.arctan2(g[:, 2], g[:, 1] - H / 2)) > 0.7))
    shade(rag)
    paint(rag, lambda g, n: grime(lit(hexmix(0x8a7a62, 0xa89878, smooth(-0.5, 0.5, nz(g, 300, 8))), n, 0.72, 0.4), g, -L, -L + 0.2, 0.45, 9), edge=0xc8b898)
    give(rag, M_('np_rag', 'cloth', None, grain=(900, 0.14), wear=None))
    parts.append(rag)
    finish_item(parts, key, 512, 192)


def _sq_sec(hy, hz, n=24):
    return [(a, b) for a, b in _sring(hy, hz, 8, n)]


def build_spiked_club(key):
    setup(globals())
    def rr(x):
        if x < -0.26: return 0.017
        if x < 0.12: return 0.017 + 0.009 * smooth(-0.26, 0.12, x)
        if x < 0.14: return 0.026 + 0.004 * math.sin((x - 0.12) / 0.02 * math.pi)
        if x < 0.16: return 0.024
        return 0.026
    prof = [(0.0, -0.3), (0.013, -0.3), (0.017, -0.296)] + [(rr(x), x) for x in np.arange(-0.29, 0.162, 0.012)] + [(0.024, 0.17), (0.0, 0.17)]
    leg = turned('leg', prof, 20)
    blk = slab('block', 0.07, 0.024, 0.048, r=0.003, sq=20, cx=0.235, y0=-0.024, n=40, caps=(0.5,), br=3, step=0.02)
    lg = join([leg, blk], 'leg')
    shade(lg, sharp=math.radians(45))
    def c(g, n):
        cc = lit(tint(0xe8e2d4, g, 200, 0.08, 1), n, 0.72, 0.35)
        chip = smooth(0.35, 0.6, nz(g, 60, 2, 2))
        cc = mixc(cc, 0x8a6236, chip)
        cc = grime(cc, g, -0.3, -0.05, 0.6, 3)
        return blood(cc, g, smooth(0.12, 0.25, g[:, 0]) * smooth(0.0, 0.6, nz(g, 35, 4) + 0.35), 5, 70, col=(0x3a0a06, 0x6a140c))
    paint(lg, c, edge=0xb88a5a)
    give(lg, M_PAINT)
    parts = [lg]
    rng = np.random.default_rng(6)
    k = 0
    for i, x in enumerate((0.19, 0.225, 0.26, 0.29)):
        for j in range(4 if i % 2 == 0 else 5):
            a = (j + 0.5 * (i % 2)) / (4 if i % 2 == 0 else 5) * 2 * math.pi + rng.uniform(-0.2, 0.2)
            ca, sa = math.cos(a), math.sin(a)
            rx = 0.024 / max(abs(ca), abs(sa)) if True else 0.024
            p = (x, rx * ca, rx * sa)
            parts.append(nail('n%d' % k, p, (rng.uniform(-0.2, 0.2), ca, sa), rng.uniform(0.035, 0.05), r=0.0019, bend=rng.uniform(0, 0.012) * (k % 4 == 1), bdir=(1, 0, 0), seed=20 + k))
            k += 1
            if k >= 18: break
    wr = tape('cloth', -0.29, -0.1, lambda x: rr(x) + 0.0006, 0x7a2a22, 0.026, seed=9, th=0.0016)
    parts.append(wr)
    for o in parts: xform(o, T(0, 0.03, 0))
    finish_item(parts, key, 512, 192)


# ---------------------------------------------------------------------------------------------------- metre stick
def build_pg_ruler(key):
    setup(globals())
    L, W, H = 0.5, 0.0145, 0.006
    st = slab('stick', L, W, H, r=0.0012, sq=24, n=160, step=0.004, caps=(0.5,), br=3)
    shade(st, sharp=math.radians(50))
    art = canvas(64, 1024, 0x000000, 0.0)
    for k in range(101):
        u = 0.005 + k * 0.0099
        hgt = 0.55 if k % 10 == 0 else (0.38 if k % 5 == 0 else 0.25)
        rect(art, u - 0.0012, 0.02, u + 0.0012, 0.02 + hgt, 0x1a1a1a)
        if k % 10 == 0 and 0 < k < 100: rect(art, u + 0.002, 0.62, u + 0.006, 0.85, 0x1a1a1a)
    for k in range(10): rect(art, 0.005 + k * 0.099 + 0.03, 0.66, 0.005 + k * 0.099 + 0.045, 0.8, 0xc8281c)
    img = decal_image(key + '_scale', art)
    decal_uv_fn(st, lambda p, n: ((p[0] + L) / (2 * L), (p[2] + W) / (2 * W)) if n[1] > 0.7 else None)
    def c(g, n):
        cc = woodc(g, n, 'pine', 1, 220)
        cc = cc + (C(0xd09848) - cc) * 0.25
        return mixc(cc, 0x2a1a10, smooth(0.32, 0.48, g[:, 0]) * (0.7 + 0.3 * nz(g, 300, 2)))
    paint(st, c, edge=0xf0d8a0)
    give(st, M_('ruler_wood', 'wood', img, grain=(600, 0.06), wear=(0.52, 0.6, 0.3)))
    tp = loft('tape', list(np.linspace(-L - 0.003, -L + 0.11, 24)), lambda x: [(H / 2 + a, b) for a, b in _sring(H / 2 + 0.0012 + 0.0006 * math.sin(x * 300), W + 0.0012, 6, 24)])
    displace(tp, lambda g, n: 0.0006 * nz(g, 300, 3) + 0.0005 * (np.sin(g[:, 0] * 2 * math.pi / 0.022) > 0.85))
    shade(tp)
    paint(tp, lambda g, n: grime(lit(hexmix(0x8a9096, 0xb8bec4, smooth(-0.5, 0.5, nz(g, 600, 4))), n, 0.7, 0.45), g, -L, -L + 0.12, 0.35, 5), edge=0xd8dee2)
    give(tp, M_('ruler_tape', 'cloth', None, grain=(800, 0.1), wear=None))
    mitt = loft('mitt', list(np.linspace(-L - 0.03, -L + 0.004, 10)), lambda x: [(H / 2 + a * (1 + 0.6 * smooth(-L, -L - 0.03, x)), b * (1 + 0.8 * smooth(-L, -L - 0.03, x))) for a, b in _sring(H / 2 + 0.003, W + 0.004, 4, 24)])
    displace(mitt, lambda g, n: 0.0015 * nz(g, 150, 6))
    shade(mitt)
    paint(mitt, lambda g, n: lit(hexmix(0xc8a058, 0xe0b868, smooth(-0.3, 0.3, np.sin(g[:, 0] * 800) * np.sin(g[:, 2] * 800))), n, 0.72, 0.4), edge=0xe8d0a0)
    give(mitt, M_('ruler_mitt', 'cloth', None, grain=(900, 0.14), wear=None))
    finish_item([st, tp, mitt], key, 512, 192)


# ---------------------------------------------------------------------------------------------------- tennis racket
def build_tennis_racket(key, frame=0x1c1c20, accent=0xd8301e):
    setup(globals())
    CX, RX_, RZ_ = 0.17, 0.165, 0.128
    fr = loop_ring('frame', CX, 0.0, RX_, RZ_, 0.0075, 0.0105, n=64, m=10, y=0.0105, sq=3.0)
    th = []
    for s in (1, -1):
        pts = [(-0.12, 0.0105, s * 0.012), (-0.07, 0.0105, s * 0.024), (-0.025, 0.0105, s * 0.06), (CX - RX_ * 0.95, 0.0105, s * RZ_ * 0.42)]
        th.append(sweep('throat%d' % s, pts, lambda t: ellipse(0.0068, 0.0095, 10, sq=3.0), n=20))
    yoke = sweep('yoke', [(CX - RX_ + 0.012, 0.0105, -0.06), (CX - RX_ + 0.004, 0.0105, 0.0), (CX - RX_ + 0.012, 0.0105, 0.06)], lambda t: ellipse(0.0055, 0.0085, 10, sq=3.0), n=16)
    fr = join([fr] + th + [yoke], 'frame')
    shade(fr)
    def fc(g, n):
        c = lit(tint(frame, g, 400, 0.1, 1), n, 0.62, 0.6)
        a = np.arctan2(g[:, 2], g[:, 0] - CX)
        stripe = (np.abs(np.abs(a) - 1.2) < 0.2) & (np.hypot((g[:, 0] - CX) / RX_, g[:, 2] / RZ_) > 0.9)
        c = np.where(stripe[:, None], lit(C(accent, len(g)), n, 0.7, 0.4), c)
        c = mixc(c, 0xe8e4dc, (np.abs(np.abs(a) - 1.45) < 0.04) * (np.hypot((g[:, 0] - CX) / RX_, g[:, 2] / RZ_) > 0.9))
        return mixc(c, 0x6a6a70, (np.abs(nz(g * [1, 1, 1], 200, 2)) < 0.025) * 0.5)
    paint(fr, fc, edge=0x8a8a90)
    give(fr, M_PLASTIC)
    hd = polyrod('handle', list(np.linspace(-0.34, -0.11, 24)), lambda x: 0.0135 - 0.003 * smooth(-0.16, -0.11, x) + 0.0012 * smooth(-0.33, -0.34, x), 8, 0.2, 2, rot=math.pi / 8)
    xform(hd, T(0, 0.0135, 0))
    a0 = -0.335
    displace(hd, lambda g, n: 0.0004 * (((g[:, 0] - a0) / 0.022 + np.arctan2(g[:, 2], g[:, 1] - 0.0135) / (2 * math.pi)) % 1.0 < 0.18) * (g[:, 0] < -0.14))
    shade(hd, sharp=math.radians(30))
    def hc(g, n):
        c = lit(tint(0xe8e4dc, g, 400, 0.08, 3), n, 0.72, 0.4)
        c = grime(c, g, -0.34, -0.15, 0.55, 4)
        return np.where((g[:, 0] > -0.14)[:, None], lit(tint(frame, g, 400, 0.1, 5), n, 0.62, 0.6), np.where((g[:, 0] < -0.334)[:, None], lit(C(accent, len(g)), n), c))
    paint(hd, hc, edge=0xb8b8b8)
    give(hd, M_('tr_grip', 'leather', None, grain=(800, 0.1), wear=None))
    ss = []
    for i in range(16):
        z = (i - 7.5) / 8.0 * RZ_ * 0.92
        xe = RX_ * math.sqrt(max(0.0, 1 - (z / RZ_) ** 2)) - 0.004
        ss.append(rod('m%d' % i, np.linspace(CX - xe, CX + xe, 6), lambda x: 0.0009, 4, cy=lambda x: 0.0105, cz=lambda x, z=z: z))
    for i in range(19):
        x = CX + (i - 9) / 9.5 * RX_ * 0.92
        ze = RZ_ * math.sqrt(max(0.0, 1 - ((x - CX) / RX_) ** 2)) - 0.004
        s_ = rod('c%d' % i, np.linspace(-ze, ze, 5), lambda x: 0.0009, 4, cy=lambda x: 0.0105)
        xform(s_, M(T(x, 0, 0), RY(-math.pi / 2)))
        ss.append(s_)
    st = join(ss, 'strings')
    shade(st)
    paint(st, lambda g, n: np.where(((np.hypot((g[:, 0] - CX - 0.03) / 0.05, g[:, 2] / 0.035) < 1) & (np.hypot((g[:, 0] - CX - 0.03) / 0.05, g[:, 2] / 0.035) > 0.6))[:, None], C(accent, len(g)), lit(C(0xe8dcb0, len(g)), n, 0.8, 0.2)))
    give(st, M_('tr_strings', 'plastic', None, grain=(900, 0.04), wear=None))
    finish_item([fr, hd, st], key, 512, 192)
