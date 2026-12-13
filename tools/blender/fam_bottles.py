"""Bottles, cartons and pouches (items wine, whiskey, molotov, glass_bottle_throw, empty_bottle, almond_water,
water_bottle, soda_bottle_2l, bleach, beaker, juice_box, water_pouch, soda_can_empty), standing as they are left
(a pouch lying flat): blown glass tinted green, brown or clear with the liquid showing through to its level and a
window glint down the side, PET with moulded ribs and screw caps, printed paper labels on their own sheets, foil and
cork, HDPE with a moulded handle."""
from fam_blunt import *
from ikit import _sring


def glassc(col, liq=None, level=-1.0, amt=0.78, seed=0, frost=0.0):
    """glass: its tint lit, a vertical window glint, the liquid showing below its level"""
    def f(g, n):
        c = lit(tint(col, g, 300, 0.06, seed), n, 0.62, 0.55)
        if liq is not None:
            c = np.where((g[:, 1] < level)[:, None], c + (lit(C(liq, len(g)), n, 0.7, 0.4) - c) * amt, c)
            c = c + (hexmix(liq, 0xffffff, 0.35) - c) * (smooth(0.003, 0.0, np.abs(g[:, 1] - level)) * 0.6)[:, None]
        gl = smooth(0.82, 0.96, -n[:, 0] * 0.55 + n[:, 2] * 0.83) + 0.5 * smooth(0.9, 0.98, n[:, 0] * 0.7 + n[:, 2] * 0.7)
        c = mixc(c, 0xf4fff8, np.clip(gl, 0, 1) * 0.65)
        if frost: c = mixc(c, 0xd8e0dc, smooth(0.3, 0.7, nz(g, 300, seed + 1)) * frost)
        return c
    return f


def label_band(name, rf, y0, y1, a0, a1, img, col=0xf0ece0, surf='paper', nu=28, nv=6):
    """a printed label on its own sheet round a turned body: rf(y) the body radius, between angles a0..a1 (0 faces +z)"""
    rows = []
    for i in range(nv):
        y = y0 + (y1 - y0) * i / (nv - 1)
        r = rf(y) + 0.0004
        rows.append([(r * math.sin(a), y, r * math.cos(a)) for a in np.linspace(a0, a1, nu)])
    ob = grid_mesh(name, rows)
    solidify(ob, 0.0003)
    recalc(ob)
    decal_uv_fn(ob, lambda p, n: ((math.atan2(p[0], p[2]) - a0) / (a1 - a0), 1 - (p[1] - y0) / (y1 - y0)) if (math.hypot(p[0], p[2]) > rf(p[1]) + 0.0005) else None)
    shade(ob)
    paint(ob, lambda g, n: lit(C(col, len(g)), n, 0.8, 0.25), edge=col)
    give(ob, M_(name + '_m', surf, img, grain=(700, 0.06), wear=(0.52, 0.6, 0.3)))
    return ob


def screw_cap(name, r, y0, h, col, seed=0, ribs=40):
    ob = lathe(name, [(0.0, y0), (r, y0), (r + 0.0004, y0 + 0.001), (r + 0.0004, y0 + h - 0.0015), (r - 0.0006, y0 + h), (0.0, y0 + h)], 40)
    displace(ob, lambda g, n: -0.00035 * (np.sin(np.arctan2(g[:, 2], g[:, 0]) * ribs) > 0) * (np.abs(n[:, 1]) < 0.5))
    shade(ob)
    paint(ob, lambda g, n: lit(tint(col, g, 400, 0.08, seed), n, 0.7, 0.45), edge=0xffffff)
    give(ob, M_PLASTIC)
    return ob


def rf_of(prof):
    ys = [p[1] for p in prof]; rs = [p[0] for p in prof]
    return lambda y: np.interp(y, ys, rs)


def label_art(w, h, field, band=None, emblem=None, rows=3, seed=0, ink=0x1a1a1a, frame=None):
    art = canvas(h, w, field)
    if frame is not None:
        rect(art, 0.03, 0.06, 0.97, 0.94, frame); rect(art, 0.05, 0.1, 0.95, 0.9, field)
    if band is not None: rect(art, 0.0, 0.62, 1.0, 0.78, band)
    if emblem is not None: emblem(art)
    print_rows(art, 0.25, 0.66 if band is None else 0.82, 0.75, 0.92, ink, 1 if band is not None else rows, seed, 0.5)
    grunge(art, 0.08, seed + 1)
    return art


def finish_bottle(parts, key, size=384, tex=160):
    finish_item(parts, key, size, tex)


# ---------------------------------------------------------------------------------------------------- glass bottles
WINE = [(0.0, 0.016), (0.012, 0.014), (0.026, 0.004), (0.033, 0.0), (0.0365, 0.002), (0.037, 0.008)] + [(0.037, y) for y in np.linspace(0.02, 0.19, 8)] + \
       [(0.0362, 0.205), (0.033, 0.217), (0.026, 0.229), (0.019, 0.239), (0.0148, 0.25), (0.0142, 0.27), (0.0142, 0.285), (0.0156, 0.288), (0.0156, 0.296), (0.0142, 0.3), (0.0, 0.3)]
LIQUOR = [(0.0, 0.008), (0.02, 0.006), (0.031, 0.0), (0.0345, 0.003)] + [(0.035, y) for y in np.linspace(0.012, 0.16, 7)] + \
         [(0.034, 0.172), (0.029, 0.188), (0.02, 0.2), (0.0135, 0.21), (0.0128, 0.24), (0.0142, 0.243), (0.0142, 0.25), (0.0125, 0.253), (0.0, 0.253)]
BEER = [(0.0, 0.006), (0.018, 0.004), (0.027, 0.0), (0.0298, 0.003)] + [(0.03, y) for y in np.linspace(0.01, 0.13, 6)] + \
       [(0.029, 0.142), (0.024, 0.158), (0.017, 0.172), (0.0128, 0.19), (0.012, 0.218), (0.0138, 0.221), (0.0138, 0.229), (0.0118, 0.232), (0.0, 0.232)]


def build_wine(key):
    setup(globals())
    b = lathe('glass', WINE, 40)
    shade(b)
    paint(b, glassc(0x24442a, 0x3a0a14, 0.215, 0.85, 1), edge=0x6a8a6a)
    give(b, M_GLASSI)
    cap = lathe('capsule', [(0.0, 0.248), (0.0152, 0.248), (0.0148, 0.256), (0.0146, 0.285), (0.016, 0.288), (0.016, 0.2965), (0.0146, 0.3006), (0.0, 0.3006)], 32)
    shade(cap)
    paint(cap, lambda g, n: mixc(lit(tint(0x6a1424, g, 300, 0.1, 2), n, 0.6, 0.6), 0xd8b860, (np.abs(g[:, 1] - 0.284) < 0.0012)), edge=0xc89aa0)
    give(cap, M_('wn_foil', 'steel', None, grain=(900, 0.04), wear=(0.52, 0.58, 0.4)))
    def em(a):
        disc(a, 0.5, 0.36, 0.17, 0x8a1a24, 1.6); disc(a, 0.5, 0.36, 0.13, 0xf0e6cc, 1.6)
        shape(a, lambda u, v: ((np.abs(u - 0.5) < 0.05) & (v > 0.26) & (v < 0.46) | (np.abs(v - 0.33) < 0.03) & (np.abs(u - 0.5) < 0.09)).astype(float), 0x8a1a24)
    art = label_art(256, 160, 0xf0e6cc, None, em, 3, 3, 0x3a2a1a, frame=0xb89a50)
    lb = label_band('label', rf_of(WINE), 0.06, 0.15, -1.25, 1.25, decal_image(key + '_label', art), 0xf0e6cc)
    finish_bottle([b, cap, lb], key)


def build_whiskey(key):
    setup(globals())
    HX = 0.038
    pr = [(0.3, 0.004, 0.0), (0.7, 0.004, 0.0), (1, 0.004, 0.0), (1, 0.0, 0.004)] + [(1, 0.0, y) for y in np.linspace(0.01, 0.17, 6)] + [(0.95, 0.0, 0.185), (0.78, 0.0, 0.196), (0.5, 0.0, 0.203), (0.3, 0.0, 0.206)]
    b = slathe('glass', HX, HX, pr, 6.0, 48)
    nk = lathe('neck', [(0.0, 0.195), (0.016, 0.195), (0.0135, 0.205), (0.013, 0.232), (0.0145, 0.235), (0.0145, 0.24), (0.0, 0.24)], 24)
    gl = join([b, nk], 'glass')
    shade(gl, sharp=math.radians(60))
    paint(gl, glassc(0xb8c8b8, 0xa8581a, 0.165, 0.85, 4), edge=0xffffff)
    give(gl, M_GLASSI)
    ck = lathe('stopper', [(0.0, 0.236), (0.0185, 0.236), (0.0195, 0.24), (0.0195, 0.252), (0.017, 0.256), (0.0, 0.257)], 28)
    shade(ck)
    paint(ck, lambda g, n: woodc(g * [3, 3, 3], n, 'dark', 5, 200), edge=0xa87850)
    give(ck, M_HWOOD)
    art = canvas(192, 160, 0x1a1a1c)
    rect(art, 0.05, 0.05, 0.95, 0.95, 0xc8a050); rect(art, 0.08, 0.08, 0.92, 0.92, 0x1a1a1c)
    rect(art, 0.15, 0.25, 0.85, 0.42, 0xe8dcc0)
    print_rows(art, 0.2, 0.5, 0.8, 0.85, 0xc8a050, 4, 6)
    lb = slab('label', 0.028, 0.0004, 0.075, r=0.0002, sq=6, cz=HX + 0.0002, y0=0.05, n=24, caps=(0.5,), br=2)
    decal_uv_fn(lb, lambda p, n: ((p[0] + 0.028) / 0.056, 1 - (p[1] - 0.05) / 0.075) if n[2] > 0.7 else None)
    shade(lb)
    paint(lb, lambda g, n: C(0x1a1a1c, len(g)))
    give(lb, M_('wk_label', 'paper', decal_image(key + '_label', art), grain=(700, 0.06), wear=None))
    finish_bottle([gl, ck, lb], key)


def build_molotov(key):
    setup(globals())
    b = lathe('glass', LIQUOR, 40)
    shade(b)
    paint(b, glassc(0xa8c0b0, 0xc8701a, 0.14, 0.82, 1), edge=0xffffff)
    give(b, M_GLASSI)
    art = label_art(256, 128, 0xe8e0cc, 0xb82a20, None, 2, 7, 0x2a2a2a)
    art[:, :70, 3] = 0.0
    art[:20, 150:, 3] = 0.0
    lb = label_band('label', rf_of(LIQUOR), 0.05, 0.12, -1.1, 1.1, decal_image(key + '_label', art), 0xe8e0cc)
    # the rag: stuffed in the neck, out over the lip and hanging down the shoulder, soaked dark low down
    pts = [(0.0, 0.22, 0.0), (0.0, 0.255, 0.0), (0.004, 0.268, 0.004), (0.014, 0.262, 0.012), (0.024, 0.236, 0.02), (0.032, 0.2, 0.026), (0.038, 0.165, 0.03)]
    rg = sweep('rag', pts, lambda t: ellipse(0.0105 * (1 - 0.3 * t) + 0.002 * math.sin(t * 17), 0.0085 + 0.004 * t, 10, sq=2.2), n=26)
    displace(rg, lambda g, n: 0.0014 * nz(g, 160, 2))
    shade(rg)
    def rc(g, n):
        c = lit(hexmix(0xd8d0c0, 0xe8e2d4, smooth(-0.3, 0.3, np.sin(g[:, 0] * 500) * np.sin(g[:, 1] * 500))), n, 0.72, 0.4)
        c = mixc(c, 0xb83a2a, (np.abs(np.sin(g[:, 1] * 300 + g[:, 0] * 200)) < 0.2) * 0.6)
        c = mixc(c, 0x8a5a2a, smooth(0.22, 0.17, g[:, 1]) * 0.6)
        return mixc(c, 0x2a1a10, smooth(0.6, 0.9, nz(g, 120, 3)) * 0.4)
    paint(rg, rc, edge=0xf0e8d8)
    give(rg, M_('mo_rag', 'cloth', None, grain=(900, 0.14), wear=None))
    tie = loop_ring('tie', 0.0, 0.0, 0.0158, 0.0158, 0.0012, 0.0012, n=24, m=6, y=0.232)
    shade(tie)
    paint(tie, lambda g, n: lit(C(0x8a7a5a, len(g)), n))
    give(tie, M_('mo_string', 'cloth', None, grain=(900, 0.1), wear=None))
    finish_bottle([b, lb, rg, tie], key)


def build_glass_bottle_throw(key):
    setup(globals())
    b = lathe('glass', BEER, 36)
    g = get_co(b)
    top = g[:, 1] > 0.215
    a = np.arctan2(g[:, 2], g[:, 0])
    g[top, 1] -= (0.006 + 0.006 * np.abs(np.sin(a[top] * 3.3)) + 0.004 * (np.sin(a[top] * 7) > 0.3))
    set_co(b, g)
    recalc(b)
    art = canvas(256, 512, 0x000000, 0.0)
    rng = np.random.default_rng(3)
    for k in range(7):
        u, v = rng.uniform(0.1, 0.9), rng.uniform(0.2, 0.8)
        for j in range(14):
            du, dv = rng.uniform(-0.04, 0.04), rng.uniform(-0.06, 0.06)
            shape(art, lambda U, V, u=u, v=v, du=du, dv=dv: (np.abs((U - u) * dv - (V - v) * du) / (math.hypot(du, dv) + 1e-6) < 0.007) * (((U - u) * du + (V - v) * dv) > 0) * (((U - u) * du + (V - v) * dv) < du * du + dv * dv), 0xf0f8ec)
            u, v = u + du, v + dv
    img = decal_image(key + '_cracks', art)
    decal_uv_fn(b, lambda p, n: ((math.atan2(p[0], p[2]) / (2 * math.pi)) % 1.0, 1 - p[1] / 0.2) if (0.01 < p[1] < 0.19 and abs(n[1]) < 0.6) else None)
    shade(b)
    paint(b, glassc(0x5a3414, None, -1, 0, 1, frost=0.25), edge=0xd8b890)
    give(b, M_('gb_glass', 'glass', img, grain=(900, 0.03), wear=(0.52, 0.6, 0.6)))
    art2 = canvas(64, 128, 0xd8ccb0); print_rows(art2, 0.1, 0.3, 0.9, 0.7, 0x5a4a3a, 2, 4)
    art2[:, 80:, 3] = 0.0
    lb = label_band('label', rf_of(BEER), 0.05, 0.085, -0.9, 0.5, decal_image(key + '_label', art2), 0xd8ccb0)
    finish_bottle([b, lb], key)


def build_empty_bottle(key):
    setup(globals())
    prof = LIQUOR[:-5] + [(0.0128, 0.236)] + [(0.0128 + 0.0012 * (k % 2), y) for k, y in enumerate(np.linspace(0.238, 0.25, 7))] + [(0.0122, 0.253), (0.0, 0.253)]
    b = lathe('glass', prof, 40)
    shade(b)
    paint(b, glassc(0xc8dcd2, None, -1, 0, 2, frost=0.3), edge=0xffffff)
    give(b, M_GLASSI)
    art = canvas(64, 128, 0xe8e0c8, 0.0); rect(art, 0.0, 0.3, 1.0, 0.7, 0xe0d8c0, 0.85)
    lb = label_band('glue', rf_of(LIQUOR), 0.07, 0.078, -0.5, 0.5, decal_image(key + '_glue', art), 0xe0d8c0)
    finish_bottle([b, lb], key)


# ---------------------------------------------------------------------------------------------------- PET and HDPE
def _pet(R, H, ribs=(), petal=0):
    neck = 0.0125
    prof = [(0.0, 0.006 if petal else 0.003), (R * 0.5, 0.004 if petal else 0.001), (R * 0.85, 0.0), (R * 0.97, 0.004), (R, 0.012)]
    prof += [(R, y) for y in np.linspace(0.02, H * 0.62, 14)]
    for k in range(8):
        t = (k + 1) / 8
        prof.append((neck + (R - neck) * math.cos(t * math.pi / 2) ** 1.3, H * 0.62 + (H * 0.9 - H * 0.62) * t))
    prof += [(neck, H * 0.93), (neck + 0.003, H * 0.935), (neck + 0.003, H * 0.94), (neck, H * 0.945), (0.0, H * 0.945)]
    ob = lathe('pet', prof, 40)
    def d(g, n):
        y = g[:, 1]; a = np.arctan2(g[:, 2], g[:, 0])
        out = np.zeros(len(g))
        for (y0, y1) in ribs:
            out -= 0.0016 * smooth(0.0018, 0.0, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2)
        if petal: out -= 0.008 * smooth(0.03, 0.0, y) * (np.cos(a * petal) * 0.5 + 0.5) ** 2 * (np.hypot(g[:, 0], g[:, 2]) > R * 0.4)
        return out * (np.abs(n[:, 1]) < 0.9)
    displace(ob, d)
    return ob, prof


def build_almond_water(key):
    setup(globals())
    b, prof = _pet(0.031, 0.205, ribs=((0.125, 0.128), (0.135, 0.138), (0.04, 0.043)))
    shade(b)
    paint(b, glassc(0xc8e0e8, 0xa8d0e8, 0.17, 0.4, 1), edge=0xffffff)
    give(b, M_('aw_pet', 'glass', None, grain=(900, 0.02), wear=None))
    cp = screw_cap('cap', 0.0143, 0.1925, 0.018, 0x8ac4ec, 2)
    def em(a):
        disc(a, 0.5, 0.3, 0.13, 0x5a9acc, 3.0); disc(a, 0.5, 0.33, 0.09, 0xf4f8fa, 3.0)
        shape(a, lambda u, v: ((np.abs(u - 0.5) < 0.025) & (v > 0.24) & (v < 0.42)).astype(float), 0x5a9acc)
    art = label_art(512, 128, 0xf4f8fa, 0x8ac4ec, em, 2, 5, 0x3a5a7a)
    lb = label_band('label', rf_of(prof), 0.055, 0.115, -math.pi, math.pi, decal_image(key + '_label', art), 0xf4f8fa, nu=40)
    finish_bottle([b, cp, lb], key)


def build_water_bottle(key):
    setup(globals())
    b, prof = _pet(0.03, 0.22, ribs=tuple((y, y + 0.003) for y in np.linspace(0.03, 0.12, 9)))
    shade(b)
    paint(b, glassc(0xc8dce4, 0x9ac4dc, 0.15, 0.4, 3), edge=0xffffff)
    give(b, M_('wb_pet', 'glass', None, grain=(900, 0.02), wear=None))
    cp = screw_cap('cap', 0.0143, 0.207, 0.018, 0x1e3c8a, 4)
    def em(a):
        shape(a, lambda u, v: (v > 0.45 + 0.08 * np.sin(u * 2 * math.pi * 3)).astype(float), 0x2a6ac0)
        shape(a, lambda u, v: (v > 0.55 + 0.06 * np.sin(u * 2 * math.pi * 3 + 1)).astype(float), 0x1e3c8a)
    art = label_art(512, 128, 0xe8f0f8, None, em, 2, 6, 0xf0f4f8)
    lb = label_band('label', rf_of(prof), 0.135, 0.17, -math.pi, math.pi, decal_image(key + '_label', art), 0xe8f0f8, nu=40)
    finish_bottle([b, cp, lb], key)


def build_soda_bottle_2l(key):
    setup(globals())
    b, prof = _pet(0.054, 0.33, ribs=((0.22, 0.224),), petal=5)
    shade(b)
    paint(b, glassc(0xb8ccc0, 0x2a140c, 0.25, 0.9, 5), edge=0xffffff)
    give(b, M_('sb_pet', 'glass', None, grain=(900, 0.02), wear=None))
    cp = screw_cap('cap', 0.0143, 0.3075, 0.02, 0xc81e18, 6)
    def em(a):
        shape(a, lambda u, v: (np.abs(v - 0.5 - 0.15 * np.sin(u * 2 * math.pi * 2)) < 0.09).astype(float), 0xf4f0e8)
        for c0 in (0.25, 0.75): disc(a, c0, 0.5, 0.12, 0xc81e18, 4.0); disc(a, c0, 0.5, 0.08, 0xf4f0e8, 4.0)
    art = label_art(512, 128, 0xc81e18, None, em, 1, 7, 0xf4f0e8)
    lb = label_band('label', rf_of(prof), 0.1, 0.17, -math.pi, math.pi, decal_image(key + '_label', art), 0xc81e18, nu=48)
    finish_bottle([b, cp, lb], key)


def build_bleach(key):
    setup(globals())
    pr = [(0.3, 0.006, 0.0), (0.7, 0.006, 0.0), (1, 0.006, 0.0), (1, 0.002, 0.003), (1, 0.0, 0.008)] + [(1, 0.0, y) for y in np.linspace(0.02, 0.17, 8)] + \
         [(0.96, 0.0, 0.19), (0.84, 0.0, 0.208), (0.62, 0.0, 0.222), (0.4, 0.0, 0.23), (0.25, 0.0, 0.234)]
    b = slathe('jug', 0.058, 0.042, pr, 3.4, 56)
    nk = lathe('neck', [(0.0, 0.226), (0.016, 0.226), (0.0155, 0.245), (0.0, 0.245)], 24)
    xform(nk, T(0.022, 0, 0))
    xform(b, T(0, 0, 0))
    hd = sweep('handle', [(-0.03, 0.2, 0.0), (-0.045, 0.218, 0.0), (-0.052, 0.19, 0.0), (-0.055, 0.15, 0.0), (-0.052, 0.13, 0.0)], lambda t: ellipse(0.0085, 0.011, 12, sq=2.4), n=20)
    jug = join([b, nk, hd], 'jug')
    shade(jug)
    paint(jug, lambda g, n: mixc(lit(tint(0xe8e8e4, g, 300, 0.06, 1), n, 0.75, 0.3), 0x8a8a80, smooth(0.6, 0.85, nz(g, 120, 2)) * 0.25), edge=0xffffff)
    def em(a):
        rect(a, 0.0, 0.0, 1.0, 0.2, 0x1e6ab0)
        shape(a, lambda u, v: ((((u - 0.5) * 1.4) ** 2 + (v - 0.56) ** 2 < 0.03) | ((np.abs(u - 0.5) * 1.4 < 0.17 * (0.56 - v) / 0.22) & (v < 0.56) & (v > 0.32))).astype(float), 0x2a8ad8)
    art = label_art(256, 256, 0xf4f8fa, None, em, 3, 8, 0x1e3c6a)
    lb = slab('label', 0.04, 0.0004, 0.11, r=0.0002, sq=6, cz=0.0422, y0=0.04, n=24, caps=(0.5,), br=2)
    decal_uv_fn(lb, lambda p, n: ((p[0] + 0.04) / 0.08, 1 - (p[1] - 0.04) / 0.11) if n[2] > 0.7 else None)
    shade(lb)
    paint(lb, lambda g, n: C(0xf4f8fa, len(g)))
    give(lb, M_('bl_label', 'paper', decal_image(key + '_label', art), grain=(700, 0.06), wear=None))
    give(jug, M_PLASTIC)
    cp = screw_cap('cap', 0.0175, 0.243, 0.022, 0x2a6ad0, 9, ribs=24)
    xform(cp, T(0.022, 0, 0))
    finish_bottle([jug, lb, cp], key)


# ---------------------------------------------------------------------------------------------------- lab glass, carton, pouch, crushed can
def build_beaker(key):
    setup(globals())
    R, H, W = 0.034, 0.095, 0.0016
    prof = [(0.0, 0.0), (R - 0.003, 0.0), (R, 0.003)] + [(R, y) for y in np.linspace(0.006, H - 0.004, 8)] + [(R + 0.0018, H - 0.001), (R + 0.0012, H), (R - W, H - 0.002)] + \
           [(R - W, y) for y in np.linspace(H - 0.006, 0.006, 6)] + [(R - W - 0.002, W + 0.001), (0.0, W)]
    b = lathe('glass', prof, 40)
    g = get_co(b)
    a = np.arctan2(g[:, 2], g[:, 0])
    sp = smooth(0.5, 0.0, np.abs(a)) * smooth(H - 0.012, H, g[:, 1])
    g[:, 0] += sp * 0.006
    g[:, 1] += sp * 0.002
    set_co(b, g)
    recalc(b)
    art = canvas(256, 512, 0x000000, 0.0)
    for k in range(9):
        v = 0.15 + k * 0.08
        rect(art, 0.42, v, 0.5 if k % 2 else 0.54, v + 0.012, 0xf4f8f4)
        if k % 2 == 0: rect(art, 0.56, v - 0.01, 0.58, v + 0.025, 0xf4f8f4)
    rect(art, 0.62, 0.9, 0.8, 0.94, 0xf4f8f4)
    img = decal_image(key + '_grad', art)
    decal_uv_fn(b, lambda p, n: ((math.atan2(p[0], p[2]) / (2 * math.pi)) % 1.0, 1 - p[1] / H) if (math.hypot(p[0], p[2]) > R - 0.0008 and abs(n[1]) < 0.5) else None)
    shade(b)
    paint(b, glassc(0xd0e4dc, 0x6ac85a, 0.045, 0.65, 1), edge=0xffffff)
    give(b, M_('bk_glass', 'glass', img, grain=(900, 0.02), wear=None))
    lq = lathe('liquid', [(0.0, W), (R - W - 0.0005, W + 0.001), (R - W - 0.0003, 0.045), (0.0, 0.045)], 36)
    shade(lq)
    paint(lq, lambda g, n: mixc(lit(C(0x6ac85a, len(g)), n, 0.7, 0.4), 0xc8f0b8, smooth(0.6, 0.95, n[:, 1]) * smooth(R - 0.01, R - 0.002, np.hypot(g[:, 0], g[:, 2])) * 0.6))
    give(lq, M_LIQ)
    finish_bottle([b, lq], key)


def build_juice_box(key, col=0xf08a1c):
    setup(globals())
    HX, HZ, H = 0.0315, 0.0205, 0.1
    bx = slab('carton', HX, HZ, H, r=0.0015, sq=14, n=48, step=0.012, caps=(0.5,), br=3)
    fin = slab('fin', HX - 0.002, 0.0012, 0.006, r=0.0005, sq=10, y0=H - 0.001, n=32, caps=(0.5,), br=2)
    art = canvas(256, 192, col)
    rect(art, 0.0, 0.0, 1.0, 0.16, 0xf4f0e6); rect(art, 0.0, 0.84, 1.0, 1.0, 0x3a8a2a)
    for (cu, cv, r_) in ((0.35, 0.45, 0.2), (0.68, 0.6, 0.16)):
        disc(art, cu, cv, r_, 0xf8b040, 192 / 256); disc(art, cu, cv, r_ * 0.82, 0xfcd070, 192 / 256)
        for k in range(8):
            a = k / 8 * 2 * math.pi
            shape(art, lambda u, v, a=a, cu=cu, cv=cv, r_=r_: ((np.abs(-(u - cu) * 0.75 * math.sin(a) + (v - cv) * math.cos(a)) < 0.008) & (((u - cu) * 0.75 * math.cos(a) + (v - cv) * math.sin(a)) > 0) & (np.hypot((u - cu) * 0.75, v - cv) < r_ * 0.8)).astype(float), 0xf8b040)
    disc(art, 0.5, 0.9, 0.05, 0x5ab84a, 0.75)
    print_rows(art, 0.15, 0.04, 0.85, 0.12, 0xc85a10, 1, 3)
    img = decal_image(key + '_print', art)
    decal_uv_fn(bx, lambda p, n: ((p[0] + HX) / (2 * HX), 1 - p[1] / H) if n[2] > 0.7 else (((p[2] + HZ) / (2 * HZ) * 0.3, 1 - p[1] / H) if n[0] < -0.7 else None))
    c = join([bx, fin], 'carton')
    shade(c, sharp=math.radians(50))
    paint(c, lambda g, n: np.where((g[:, 1] > H - 0.002)[:, None], C(0xe8e2d4, len(g)), lit(C(col, len(g)), n, 0.8, 0.25)), edge=0xf4f0e6)
    give(c, M_('jb_carton', 'paper', img, grain=(700, 0.06), wear=(0.52, 0.6, 0.4)))
    st = cable('straw', [(0.018, H - 0.03, 0.006), (0.019, H + 0.02, 0.006), (0.02, H + 0.032, 0.008), (0.014, H + 0.046, 0.01)], 0.0024, nsec=10, step=0.003)
    shade(st)
    paint(st, lambda g, n: np.where((np.sin(g[:, 1] * 900) > 0.3)[:, None], C(0xf4f0e6, len(g)), C(0xe8401c, len(g))))
    give(st, M_PLASTIC)
    hole = cyl('foil', (0.018, H + 0.0002, 0.006), 0.0045, 0.0008, 16)
    paint(hole, lambda g, n: steelc(g, n, 0x9aa2aa, 0xd0d6da, 2))
    give(hole, M_ALU)
    finish_bottle([c, st, hole], key)


def build_water_pouch(key):
    setup(globals())
    pw = pillow('pouch', 0.055, 0.04, 0.012, nu=36, nv=28, crinkle=0.0008, seed=1)
    art = canvas(128, 192, 0xd8ecf4)
    rect(art, 0.15, 0.12, 0.85, 0.88, 0xf4f8fa)
    for r_, col in ((0.3, 0x2a7ac8), (0.25, 0xf4f8fa), (0.2, 0x2a7ac8), (0.15, 0xf4f8fa), (0.1, 0x2a7ac8)):
        disc(art, 0.5, 0.45, r_, col, 1.5)
    print_rows(art, 0.22, 0.76, 0.78, 0.82, 0x3a5a7a, 1, 2)
    img = decal_image(key + '_print', art)
    decal_uv_fn(pw, lambda p, n: ((p[0] + 0.055) / 0.11, (p[2] + 0.04) / 0.08) if n[1] > 0.4 else None)
    shade(pw)
    paint(pw, glassc(0xa8d0e4, None, -1, 0, 2), edge=0xffffff)
    give(pw, M_('wp_film', 'glass', img, grain=(900, 0.02), wear=None))
    ss = seal_strips('seals', 0.055, 0.04, 0.012)
    shade(ss)
    paint(ss, lambda g, n: lit(C(0xc8dce4, len(g)), n))
    give(ss, M_PLASTIC)
    finish_bottle([pw, ss], key, 384, 128)


def build_soda_can_empty(key, col=0x1e5ab0, band=0xe8ecf0):
    """crushed underfoot: the wall folded into an accordion of pleats, skewed, the top end knocked in on one side"""
    setup(globals())
    R = 0.0331
    prof = [(0.0, -0.061), (0.02, -0.0608), (0.026, -0.0592), (0.0305, -0.0565), (R, -0.051)] + [(R, y) for y in np.linspace(-0.047, 0.042, 44)] + \
           [(R, 0.044), (0.0302, 0.0525), (0.027, 0.0575), (0.027, 0.0595), (0.0281, 0.0606), (0.027, 0.0618), (0.0, 0.0592)]
    can = lathe('can', prof, 56)
    g = get_co(can)
    g0 = g.copy()
    a = np.arctan2(g[:, 2], g[:, 0])
    y = g0[:, 1]
    body = smooth(-0.05, -0.044, y) * smooth(0.045, 0.039, y)
    # four pleats, their fold lines tilted round the can (a diagonal, not stacked rings)
    ph = (y + 0.047) / 0.089 * 4.0 + 0.35 * np.sin(a) + 0.12 * np.sin(a * 3 + 1)
    tri = np.abs((ph % 1.0) - 0.5) * 2              # 1 at a ridge, 0 in a valley
    lobe = 0.7 + 0.3 * np.sin(a * 4 + ph * 2.2)     # each pleat buckles into lobes
    rr = 1 + body * (0.26 * tri ** 1.5 - 0.08) * lobe
    # crushed to under half its height, the folds pressed over one another
    yc = -0.047 + (y + 0.047) * 0.42 + body * 0.0035 * np.sin(ph * 2 * math.pi)
    yc = np.where(y > 0.042, y - 0.089 * 0.58 + 0.0, np.where(y < -0.047, y, yc))
    # the top end knocked in and down on one side
    top = smooth(0.038, 0.05, y)
    side = 0.5 + 0.5 * np.cos(a - 2.2)
    yc -= top * 0.015 * side
    rr *= 1 - top * 0.14 * side
    panel = (y > 0.05) * (np.hypot(g0[:, 0], g0[:, 2]) < 0.027)
    yc -= panel * 0.005 * smooth(0.012, 0.0, np.abs(g0[:, 0] * 0.5 + g0[:, 2] * 0.87))
    g[:, 0] *= rr; g[:, 2] *= rr
    g[:, 1] = yc
    g[:, 0] += 0.007 * smooth(-0.05, 0.02, y)
    g[:, 2] += 0.003 * smooth(-0.05, 0.02, y)
    set_co(can, g)
    can.data.update()
    art = canvas(256, 512, col)
    shape(art, lambda u, v: (np.abs(v - 0.5 - 0.14 * np.sin(u * 2 * math.pi * 2)) < 0.08).astype(float), band)
    for c0 in (0.25, 0.75): disc(art, c0, 0.3, 0.1, band, 2.0)
    grunge(art, 0.15, 3)
    img = decal_image(key + '_art', art)
    me = can.data
    uvl = me.uv_layers.get('decal') or me.uv_layers.new(name='decal')
    for poly in me.polygons:
        vs = [me.loops[li].vertex_index for li in poly.loop_indices]
        side = all(-0.05 < g0[v, 1] < 0.044 for v in vs)
        us = [(math.atan2(g0[v, 2], g0[v, 0]) / (2 * math.pi)) % 1.0 for v in vs]
        wrap = max(us) - min(us) > 0.5
        for li, v, u in zip(poly.loop_indices, vs, us):
            uvl.data[li].uv = ((u + 1.0 if wrap and u < 0.5 else u), 1 - (0.5 - g0[v, 1] / 0.07)) if side else (-1.0, -1.0)
    me.uv_layers.active = me.uv_layers[0]
    shade(can, sharp=math.radians(50))
    hole = ((g0[:, 1] > 0.055) & (np.hypot((g0[:, 0] - 0.013) * 0.7, g0[:, 2]) < 0.0065)).astype(float)
    paint(can, lambda g, n: mixc(mixc(steelc(g, n, 0x8a9298, 0xc0c8cc, 1), 0x3a3a3a, smooth(0.6, 0.9, nz(g, 200, 2)) * 0.3), 0x0e0e10, hole), edge=0xe0e6ea)
    give(can, material(key + '_can', grain=(800, 0.05), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.8), surf='steel', decal=img))
    finish_bottle([can], key, 384, 128)
