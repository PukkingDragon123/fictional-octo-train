"""Kitchen and carrying vessels (items mug, coffee_brewed, tea_brewed, lucid_tea, bowl, pot, kettle, bucket,
watering_can, frying_pan, thermos, canteen, gas_can, water_jug), standing as they are left: glazed stoneware and
porcelain with real wall thickness and rims, the drink inside to its level, brushed and scorched steel, galvanised
spangle, enamel, seasoned cast iron, moulded plastic and canvas."""
from fam_bottles import *


def vessel(name, side, wall, floor, segs=40):
    """a turned open vessel with real walls: side [(r, y), ...] the outside from the foot up to the rim; the rim rolled
    over, the inside following the outside down to a floor at y = floor"""
    rt, yt = side[-1]
    rim = [(rt - wall / 2 + wall / 2 * math.cos(a), yt + wall / 2 * math.sin(a) * 0.8) for a in np.linspace(0, math.pi, 5)[1:-1]]
    inner = [(max(r - wall, 0.001), y) for (r, y) in reversed(side) if y > floor + wall * 1.5]
    r0 = inner[-1][0] if inner else rt - wall
    prof = [(0.0, 0.0)] + side + rim + inner + [(r0 * 0.94, floor + wall * 0.4), (r0 * 0.7, floor), (0.0, floor)]
    return lathe(name, prof, segs)


def liquid(name, rin, level, col, segs=36, sheen=0xffffff):
    ob = lathe(name, [(0.0, level - 0.004), (rin - 0.0004, level - 0.004), (rin, level), (0.0, level + 0.0004)], segs)
    shade(ob)
    paint(ob, lambda g, n: mixc(lit(C(col, len(g)), n, 0.8, 0.25), sheen, smooth(rin * 0.75, rin, np.hypot(g[:, 0], g[:, 2])) * 0.35))
    give(ob, M_LIQ)
    return ob


def loop_handle(name, pts, ry, rz, n=24):
    return sweep(name, pts, lambda t: ellipse(ry, rz, 12, sq=2.4), n=n)


def glaze(col, inside=None, rim_col=None, foot=0xb8a888, seed=0, wall_r=None, rim_y=None):
    def f(g, n):
        c = lit(tint(col, g, 300, 0.05, seed), n, 0.72, 0.4)
        gl = smooth(0.85, 0.97, -n[:, 0] * 0.55 + n[:, 2] * 0.83)
        c = mixc(c, 0xffffff, gl * 0.35)
        if rim_col is not None and rim_y is not None: c = mixc(c, rim_col, (g[:, 1] > rim_y))
        if inside is not None and wall_r is not None:
            ins = (np.hypot(g[:, 0], g[:, 2]) < wall_r(g[:, 1]) - 0.0008)
            c = np.where(ins[:, None], lit(C(inside, len(g)), n, 0.72, 0.35), c)
        return mixc(c, foot, (g[:, 1] < 0.003) * 0.9)
    return f


MUG = [(0.036, 0.0), (0.0395, 0.002), (0.041, 0.008)] + [(0.0415, y) for y in np.linspace(0.016, 0.088, 7)] + [(0.0418, 0.094)]


def _mug(key, col, logo=True, fill=None, tag=False, rimc=None):
    setup(globals())
    m = vessel('mug', MUG, 0.0042, 0.008, 44)
    rfo = rf_of(MUG)
    shade(m)
    art = canvas(128, 256, 0x000000, 0.0)
    if logo:
        disc(art, 0.5, 0.42, 0.3, 0x2a4a7a, 0.5); disc(art, 0.5, 0.42, 0.25, 0x000000, 0.5)
        art[..., 3] = np.where(np.all(art[..., :3] == 0, -1), 0.0, art[..., 3])
        shape(art, lambda u, v: (((np.abs(u - 0.5) < 0.05) & (v > 0.3) & (v < 0.6)) | (((u - 0.5) ** 2 * 16 + (v - 0.3) ** 2 < 0.004) & (v < 0.3))).astype(float), 0x2a4a7a)
        rect(art, 0.38, 0.6, 0.62, 0.63, 0x2a4a7a)
        print_rows(art, 0.3, 0.78, 0.7, 0.84, 0x2a4a7a, 1, 3, 0.6)
        art[..., 3] *= 0.75 * (0.7 + 0.3 * np.random.default_rng(2).random(art.shape[:2]))
    img = decal_image(key + '_logo', art)
    decal_uv_fn(m, lambda p, n: (0.5 + math.atan2(p[0], p[2]) / 1.6, 1 - (p[1] - 0.02) / 0.065) if (abs(math.atan2(p[0], p[2])) < 0.8 and 0.02 < p[1] < 0.085 and math.hypot(p[0], p[2]) > rfo(p[1]) - 0.001) else None)
    paint(m, glaze(col, 0xe8e2d6 if fill is None else 0x5a4a3a, rimc, seed=1, wall_r=lambda y: rfo(np.clip(y, 0, 0.094)) - 0.0035, rim_y=0.091 if rimc else None), edge=0x8a7a68)
    give(m, M_('mug_glaze', 'ceramic', img, grain=(800, 0.04), wear=(0.52, 0.6, 0.25)))
    hd = loop_handle('handle', [(0.038, 0.078, 0.0), (0.058, 0.08, 0.0), (0.066, 0.06, 0.0), (0.062, 0.035, 0.0), (0.04, 0.026, 0.0)], 0.0062, 0.0045)
    shade(hd)
    paint(hd, glaze(col, seed=2), edge=0x8a7a68)
    give(hd, M_('mug_handle', 'ceramic', None, grain=(800, 0.04), wear=(0.52, 0.6, 0.25)))
    parts = [m, hd]
    if fill is not None:
        parts.append(liquid('drink', 0.0368, 0.078, fill[0], sheen=fill[1]))
    if tag:
        st = cable('string', [(-0.012, 0.074, -0.01), (-0.03, 0.09, -0.02), (-0.04, 0.0955, -0.026), (-0.0445, 0.08, -0.03), (-0.045, 0.06, -0.032)], 0.0005, nsec=4, step=0.004)
        tg = slab('tag', 0.0075, 0.0004, 0.016, r=0.0003, sq=8, cx=-0.045, cz=-0.0325, y0=0.044, n=16, caps=(0.5,), br=2)
        xform(tg, M(T(-0.045, 0, -0.0325), RY(-0.6), T(0.045, 0, 0.0325)))
        t = join([st, tg], 'tag')
        shade(t)
        paint(t, lambda g, n: np.where((g[:, 1] < 0.061)[:, None], lit(C(0xe8c040, len(g)), n), C(0xf0ece0, len(g))))
        give(t, M_('tea_tag', 'paper', None, grain=(700, 0.06), wear=None))
        parts.append(t)
    finish_item(parts, key, 384, 128)


def build_mug(key):
    _mug(key, 0xece6da, True)


def build_coffee_brewed(key):
    _mug(key, 0x8a2a20, False, (0x2a160c, 0xa86a3a), rimc=0xece6da)


def build_tea_brewed(key):
    _mug(key, 0x3a6a5a, False, (0x8a4a14, 0xd89a50), tag=True, rimc=0xece6da)


def build_lucid_tea(key):
    setup(globals())
    CUP = [(0.024, 0.012), (0.03, 0.015), (0.038, 0.026), (0.044, 0.04), (0.047, 0.052), (0.0485, 0.06)]
    c = vessel('cup', [(0.02, 0.008), (0.024, 0.01)] + CUP, 0.0026, 0.016, 48)
    rf = rf_of([(0.02, 0.008), (0.024, 0.01)] + CUP)
    shade(c)
    paint(c, glaze(0xf4f0f4, 0xf0ecf0, 0xc8a050, seed=3, wall_r=lambda y: rf(np.clip(y, 0.008, 0.06)) - 0.002, rim_y=0.0595), edge=0xa89aa8)
    give(c, M_('lt_china', 'ceramic', None, grain=(800, 0.03), wear=(0.52, 0.6, 0.2)))
    sc = lathe('saucer', [(0.0, 0.0), (0.03, 0.0), (0.034, 0.002), (0.05, 0.004), (0.07, 0.008), (0.074, 0.0105), (0.0715, 0.011), (0.05, 0.0075), (0.032, 0.0062), (0.0, 0.0062)], 48)
    shade(sc)
    paint(sc, glaze(0xf4f0f4, rim_col=0xc8a050, seed=4, rim_y=0.0098), edge=0xa89aa8)
    give(sc, M_('lt_saucer', 'ceramic', None, grain=(800, 0.03), wear=(0.52, 0.6, 0.2)))
    hd = loop_handle('handle', [(0.044, 0.05, 0.0), (0.058, 0.052, 0.0), (0.062, 0.04, 0.0), (0.054, 0.028, 0.0), (0.04, 0.026, 0.0)], 0.0034, 0.0028, n=20)
    shade(hd)
    paint(hd, glaze(0xf4f0f4, seed=5), edge=0xa89aa8)
    give(hd, M_('lt_handle', 'ceramic', None, grain=(800, 0.03), wear=None))
    lq = liquid('tea', 0.0445, 0.052, 0xa88ac8, sheen=0xe8d8f8)
    pet = blob('petal', lambda x, y, z: (x * 0.01, y * 0.0012 + 0.0005 * x * x, z * 0.004), 5)
    xform(pet, M(T(0.008, 0.0525, 0.006), RY(0.7)))
    shade(pet)
    paint(pet, lambda g, n: lit(hexmix(0xf0e8f4, 0xc8a0d8, smooth(-0.004, 0.01, g[:, 0] - 0.008)), n, 0.8, 0.25))
    give(pet, M_('lt_petal', 'organic', None, grain=(800, 0.04), wear=None))
    finish_item([c, sc, hd, lq, pet], key, 384, 128)


def build_bowl(key):
    setup(globals())
    side = [(0.03, 0.0), (0.032, 0.006), (0.034, 0.008), (0.05, 0.016), (0.062, 0.028), (0.07, 0.042), (0.074, 0.054)]
    b = vessel('bowl', side, 0.0045, 0.01, 56)
    rf = rf_of(side)
    shade(b)
    paint(b, glaze(0xe8e0d0, 0xece6da, 0x2a5a9a, seed=1, wall_r=lambda y: rf(np.clip(y, 0, 0.054)) - 0.0035, rim_y=0.051), edge=0x8a7a68)
    give(b, M_('bowl_glaze', 'ceramic', None, grain=(800, 0.04), wear=(0.52, 0.6, 0.25)))
    finish_item([b], key, 384, 128)


def build_pot(key):
    setup(globals())
    side = [(0.096, 0.0), (0.1, 0.004)] + [(0.1, y) for y in np.linspace(0.012, 0.108, 6)] + [(0.102, 0.112)]
    p = vessel('pot', side, 0.0018, 0.003, 56)
    shade(p, sharp=math.radians(60))
    def pc(g, n):
        c = steelc(g, n, 0x8a9298, 0xc8d0d4, 1)
        c = mixc(c, 0x3a2a1a, smooth(0.025, 0.0, g[:, 1]) * (np.hypot(g[:, 0], g[:, 2]) > 0.098) * 0.7)
        return mixc(c, 0x6a5a40, smooth(0.6, 0.85, nz(g, 120, 2)) * 0.25)
    paint(p, pc, edge=0xe0e6ea)
    give(p, M_CHROME)
    lid = lathe('lid', [(0.0, 0.112), (0.103, 0.111), (0.1035, 0.1135), (0.09, 0.118), (0.05, 0.124), (0.0, 0.126)], 56)
    kn = lathe('knob', [(0.0, 0.125), (0.01, 0.125), (0.008, 0.132), (0.016, 0.136), (0.017, 0.142), (0.012, 0.145), (0.0, 0.145)], 20)
    hds = []
    for s in (1, -1):
        h = loop_handle('h%d' % s, [(s * 0.098, 0.09, -0.03), (s * 0.122, 0.096, -0.024), (s * 0.128, 0.098, 0.0), (s * 0.122, 0.096, 0.024), (s * 0.098, 0.09, 0.03)], 0.0042, 0.0062, n=20)
        hds.append(h)
    hw = join([lid] + hds, 'lidh')
    shade(hw)
    paint(hw, lambda g, n: steelc(g, n, 0x8a9298, 0xccd4d8, 3), edge=0xe8eef2)
    give(hw, M_CHROME)
    shade(kn)
    paint(kn, lambda g, n: lit(tint(0x1c1c1e, g, 300, 0.1, 4), n, 0.65, 0.5), edge=0x6a6a6e)
    give(kn, M_PLASTIC)
    finish_item([p, hw, kn], key, 384, 160)


def build_kettle(key, enamel=0x2a8a7a):
    setup(globals())
    prof = [(0.0, 0.0), (0.08, 0.0), (0.086, 0.004), (0.09, 0.016), (0.092, 0.04), (0.088, 0.07), (0.076, 0.098), (0.058, 0.116), (0.04, 0.124), (0.036, 0.126), (0.036, 0.132), (0.0, 0.132)]
    k = lathe('body', prof, 56)
    sp = sweep('spout', [(0.06, 0.04, 0.0), (0.095, 0.06, 0.0), (0.12, 0.09, 0.0), (0.135, 0.118, 0.0)], lambda t: ellipse(0.016 * (1 - 0.45 * t), 0.016 * (1 - 0.45 * t), 16), n=20)
    body = join([k, sp], 'body')
    shade(body)
    paint(body, lambda g, n: mixc(mixc(lit(tint(enamel, g, 300, 0.06, 1), n, 0.68, 0.5), 0xffffff, smooth(0.86, 0.97, -n[:, 0] * 0.55 + n[:, 2] * 0.83) * 0.4), 0x1a1a1a, (g[:, 1] < 0.006) * 0.8), edge=0xd8e8e4)
    give(body, M_PAINT)
    lid = lathe('lid', [(0.0, 0.13), (0.04, 0.13), (0.041, 0.134), (0.03, 0.142), (0.0, 0.145)], 32)
    wh = cyl('whistle', (0.13, 0.12, 0.0), 0.0095, 0.012, 16, m=RZ(-0.6))
    br = [cyl('post%d' % s, (s * 0.05, 0.118, 0.0), 0.005, 0.022, 12, m=RZ(s * 0.3)) for s in (1, -1)]
    mt = join([lid, wh] + br, 'metal')
    shade(mt)
    paint(mt, lambda g, n: steelc(g, n, 0x8a9298, 0xd0d8dc, 2), edge=0xe8eef2)
    give(mt, M_CHROME)
    hd = loop_handle('grip', [(-0.058, 0.124, 0.0), (-0.045, 0.165, 0.0), (0.0, 0.178, 0.0), (0.045, 0.165, 0.0), (0.058, 0.124, 0.0)], 0.0085, 0.011, n=28)
    shade(hd)
    paint(hd, lambda g, n: lit(tint(0x1c1c1e, g, 300, 0.1, 3), n, 0.62, 0.55), edge=0x5a5a5e)
    give(hd, M_PLASTIC)
    finish_item([body, mt, hd], key, 384, 160)


def build_bucket(key):
    setup(globals())
    side = [(0.11, 0.0), (0.112, 0.006)] + [(0.112 + 0.028 * t + 0.0015 * (abs(((t * 4) % 1) - 0.5) < 0.06), 0.006 + 0.24 * t) for t in np.linspace(0.02, 1, 22)] + [(0.143, 0.25)]
    b = vessel('bucket', side, 0.0014, 0.004, 60)
    shade(b, sharp=math.radians(60))
    def bc(g, n):
        c = lit(hexmix(0x8a9298, 0xb0b8bc, smooth(-0.6, 0.6, cells(g, 120, 1)[0] - 0.5 + 0.3 * nz(g, 300, 2))), n, 0.75, 0.3)
        c = mixc(c, 0x5a5040, smooth(0.6, 0.85, nz(g, 80, 3)) * 0.35)
        return mixc(c, 0x6a4a2a, smooth(0.04, 0.0, g[:, 1]) * 0.5)
    paint(b, bc, edge=0xd0d8dc)
    give(b, M_STEEL)
    ears = [cyl('ear%d' % s, (s * 0.142, 0.226, 0.0), 0.008, 0.004, 12, axis='x') for s in (1, -1)]
    bail = sweep('bail', [(0.146, 0.226, 0.0), (0.15, 0.22, 0.06), (0.12, 0.215, 0.13), (0.0, 0.212, 0.17), (-0.12, 0.215, 0.13), (-0.15, 0.22, 0.06), (-0.146, 0.226, 0.0)], lambda t: ellipse(0.0022, 0.0022, 8), n=40)
    mt = join(ears + [bail], 'bail')
    shade(mt)
    paint(mt, lambda g, n: rust(steelc(g, n, 0x6a727a, 0xa8b0b8, 4), g, 0.3, 5), edge=0xc8d0d4)
    give(mt, M_STEEL)
    gp = rod('grip', np.linspace(-0.04, 0.04, 10), lambda x: 0.0095 - 0.002 * smooth(0.032, 0.04, abs(x)), 14, cy=lambda x: 0.212, cz=lambda x: 0.17)
    shade(gp)
    paint(gp, lambda g, n: woodc(g, n, 'dark', 6, 200), edge=0xa87850)
    give(gp, M_HWOOD)
    finish_item([b, mt, gp], key, 384, 160)


def build_watering_can(key, paint_col=0x3a7a3a):
    setup(globals())
    pr = [(0.3, 0.004, 0.0), (0.7, 0.004, 0.0), (1, 0.004, 0.0), (1, 0.0, 0.006)] + [(1, 0.0, y) for y in np.linspace(0.015, 0.16, 6)] + [(0.97, 0.0, 0.175), (0.88, 0.0, 0.186), (0.7, 0.0, 0.192), (0.4, 0.0, 0.196), (0.15, 0.0, 0.197)]
    bd = slathe('body', 0.11, 0.075, pr, 2.6, 56)
    fill = lathe('fill', [(0.0, 0.18), (0.034, 0.18), (0.036, 0.205), (0.039, 0.21), (0.0, 0.21)], 24)
    xform(fill, T(-0.03, 0, 0))
    sp = sweep('spout', [(0.08, 0.03, 0.0), (0.15, 0.09, 0.0), (0.21, 0.16, 0.0), (0.25, 0.21, 0.0)], lambda t: ellipse(0.017 * (1 - 0.55 * t), 0.017 * (1 - 0.55 * t), 14), n=24)
    hd = loop_handle('handle', [(-0.1, 0.06, 0.0), (-0.135, 0.12, 0.0), (-0.12, 0.2, 0.0), (-0.06, 0.235, 0.0), (0.03, 0.22, 0.0), (0.06, 0.19, 0.0)], 0.009, 0.007, n=32)
    can = join([bd, fill, sp, hd], 'can')
    shade(can)
    paint(can, lambda g, n: mixc(mixc(lit(tint(paint_col, g, 200, 0.1, 1), n, 0.7, 0.45), 0x5a4a30, smooth(0.6, 0.85, nz(g, 90, 2)) * 0.35), 0x2a2018, smooth(0.03, 0.0, g[:, 1]) * 0.5), edge=0xa8b0a0)
    give(can, M_PAINT)
    rose = lathe('rose', [(0.0, 0.0), (0.012, 0.0), (0.03, 0.026), (0.031, 0.03), (0.0, 0.031)], 28)
    xform(rose, M(T(0.247, 0.208, 0.0), RZ(-0.75)))
    shade(rose)
    paint(rose, lambda g, n: mixc(steelc(g, n, 0x9a7a30, 0xd8b860, 3), 0x3a2a10, (np.sin(g[:, 0] * 1400) * np.sin(g[:, 2] * 1400) > 0.6) * (n[:, 0] > 0.5) * 0.8), edge=0xf0dca0)
    give(rose, M_BRASS)
    finish_item([can, rose], key, 384, 160)


def build_frying_pan(key):
    setup(globals())
    side = [(0.1, 0.0), (0.104, 0.003), (0.112, 0.012), (0.12, 0.028), (0.124, 0.042)]
    p = vessel('pan', side, 0.006, 0.006, 56)
    g = get_co(p)
    a = np.arctan2(g[:, 2], g[:, 0])
    lip = (smooth(0.35, 0.0, np.abs(np.abs(a) - math.pi / 2))) * smooth(0.03, 0.042, g[:, 1])
    g[:, 0] *= 1 + 0.06 * lip; g[:, 2] *= 1 + 0.06 * lip
    set_co(p, g)
    recalc(p)
    hd = sweep('handle', [(-0.11, 0.03, 0.0), (-0.15, 0.036, 0.0), (-0.22, 0.044, 0.0), (-0.27, 0.05, 0.0)], lambda t: ellipse(0.0085 + 0.002 * t, 0.013 - 0.002 * t, 14, sq=3.0), n=20)
    hp = loop_handle('helper', [(0.118, 0.036, -0.025), (0.142, 0.038, -0.018), (0.146, 0.039, 0.0), (0.142, 0.038, 0.018), (0.118, 0.036, 0.025)], 0.005, 0.0055, n=16)
    pan = join([p, hd, hp], 'pan')
    displace(pan, lambda g, n: 0.0003 * nz(g, 400, 1))
    shade(pan, sharp=math.radians(55))
    def c(g, n):
        cc = lit(hexmix(0x1e1e20, 0x323234, smooth(-0.5, 0.5, nz(g, 300, 2))), n, 0.62, 0.55)
        cc = mixc(cc, 0x6a6a6e, smooth(0.6, 0.9, n[:, 1]) * (g[:, 1] < 0.01) * (np.hypot(g[:, 0], g[:, 2]) < 0.1) * 0.25)
        cc = rust(cc, g, 0.3, 3, 120)
        return mixc(cc, 0x3a2a14, smooth(0.5, 0.8, nz(g, 60, 4)) * 0.3)
    paint(pan, c, edge=0x7a7a80)
    give(pan, M_('fp_iron', 'steel', None, grain=(900, 0.12), wear=(0.515, 0.57, 0.5)))
    finish_item([pan], key, 384, 160)


def build_thermos(key, enamel=0x3a6a3a):
    setup(globals())
    prof = [(0.0, 0.0), (0.04, 0.0), (0.0445, 0.004)] + [(0.0445, y) for y in np.linspace(0.012, 0.2, 10)] + [(0.042, 0.212), (0.034, 0.222), (0.0, 0.222)]
    b = lathe('body', prof, 40)
    displace(b, lambda g, n: 0.0003 * smooth(0.2, 0.6, cells(g, 500, 1)[0]) * (np.abs(n[:, 1]) < 0.5))
    shade(b)
    paint(b, lambda g, n: mixc(mixc(lit(tint(enamel, g, 300, 0.12, 2), n, 0.68, 0.5), 0x9aa29a, smooth(0.55, 0.85, nz(g, 200, 3)) * 0.35), 0xd0d8d0, smooth(0.86, 0.97, -n[:, 0] * 0.55 + n[:, 2] * 0.83) * 0.3), edge=0xc8d0c8)
    give(b, M_PAINT)
    cup = lathe('cup', [(0.0, 0.214), (0.046, 0.214), (0.0465, 0.218), (0.0465, 0.27), (0.044, 0.275), (0.0, 0.276)], 40)
    shade(cup)
    paint(cup, lambda g, n: steelc(g, n, 0x7a828a, 0xc0c8cc, 4), edge=0xe8eef2)
    give(cup, M_CHROME)
    hd = loop_handle('handle', [(0.044, 0.17, 0.0), (0.064, 0.165, 0.0), (0.07, 0.1, 0.0), (0.064, 0.04, 0.0), (0.044, 0.035, 0.0)], 0.0075, 0.009, n=26)
    shade(hd)
    paint(hd, lambda g, n: lit(tint(0x1c1c1e, g, 300, 0.1, 5), n, 0.62, 0.55), edge=0x5a5a5e)
    give(hd, M_PLASTIC)
    finish_item([b, cup, hd], key, 384, 160)


def build_canteen(key, cover=0x5a6238):
    setup(globals())
    R, Wd, YC = 0.075, 0.026, 0.078
    bd = lathe('body', [(0.0, -Wd), (0.05, -Wd), (0.066, -Wd + 0.004), (0.073, -Wd + 0.012), (R, -0.008), (R, 0.008), (0.073, Wd - 0.012), (0.066, Wd - 0.004), (0.05, Wd), (0.0, Wd)], 48)
    xform(bd, M(T(0, YC, 0), RX(math.pi / 2)))
    shade(bd)
    def c(g, n):
        cc = lit(hexmix(cover, 0x6a7244, smooth(-0.3, 0.3, np.sin(g[:, 0] * 900) * np.sin(g[:, 1] * 900))), n, 0.7, 0.45)
        rim = np.abs(g[:, 2]) < 0.004
        cc = np.where(rim[:, None], lit(C(0x3a4024, len(g)), n), cc)
        st = (np.abs(np.abs(g[:, 2]) - 0.006) < 0.0009) & (np.sin(np.arctan2(g[:, 1] - YC, g[:, 0]) * 90) > 0)
        cc = mixc(cc, 0xc8c0a0, st * 0.8)
        return mixc(cc, 0x2a2a1a, smooth(0.55, 0.85, nz(g, 100, 2)) * 0.35)
    paint(bd, c, edge=0x8a9068)
    give(bd, M_('ct_canvas', 'cloth', None, grain=(900, 0.12), wear=(0.52, 0.6, 0.3)))
    nk = lathe('neck', [(0.0, YC + R - 0.004), (0.014, YC + R - 0.004), (0.014, YC + R + 0.008), (0.0, YC + R + 0.008)], 20)
    cp = screw_cap('cap', 0.0165, YC + R + 0.006, 0.016, 0x3a3c38, 6, ribs=28)
    shade(nk)
    paint(nk, lambda g, n: steelc(g, n, 0x8a9298, 0xc8d0d4, 7))
    give(nk, M_ALU)
    ch = cable('chain', [(0.016, YC + R + 0.014, 0.0), (0.03, YC + R + 0.008, 0.006), (0.045, YC + R - 0.004, 0.01), (0.05, YC + R - 0.02, 0.012)], 0.0011, nsec=5, step=0.003)
    sl = [loop_ring('loop%d' % s, s * 0.05, 0.0, 0.009, 0.009, 0.0025, 0.004, n=16, m=6, y=YC + 0.054) for s in (1, -1)]
    for k_, s in enumerate((1, -1)): xform(sl[k_], M(T(s * 0.05, YC + 0.054, 0), RZ(s * 0.8), RX(math.pi / 2), T(-s * 0.05, -(YC + 0.054), 0)))
    st = join([ch] + sl, 'straps')
    shade(st)
    paint(st, lambda g, n: np.where((g[:, 1] > YC + R)[:, None], steelc(g, n, 0x7a828a, 0xb8c0c8, 8), lit(C(0x3a4024, len(g)), n)))
    give(st, M_('ct_straps', 'cloth', None, grain=(900, 0.1), wear=None))
    finish_item([bd, nk, cp, st], key, 384, 160)


def build_gas_can(key, body=0xc0241c):
    setup(globals())
    HX, HZ, H = 0.15, 0.075, 0.25
    bd = slab('body', HX, HZ, H, r=0.02, rb=0.012, sq=6, n=64, step=0.03, caps=(0.35, 0.75), br=4)
    def emb(g, n):
        u, v = g[:, 0] / HX, (g[:, 1] - H / 2) / (H / 2)
        x1 = np.abs(np.abs(u) - np.abs(v) * 0.9) < 0.08
        return 0.003 * x1 * (np.abs(n[:, 2]) > 0.7) * (np.abs(u) < 0.8) * (np.abs(v) < 0.8)
    dense(bd, 0.02)
    displace(bd, emb)
    shade(bd, sharp=math.radians(55))
    paint(bd, lambda g, n: mixc(mixc(lit(tint(body, g, 200, 0.08, 1), n, 0.7, 0.45), 0x3a1a10, smooth(0.6, 0.85, nz(g, 70, 2)) * 0.3), 0x2a1a14, smooth(0.04, 0.0, g[:, 1]) * 0.5), edge=0xe86a5a)
    give(bd, M_PLASTIC)
    hd = loop_handle('handle', [(-0.11, H - 0.004, 0.0), (-0.09, H + 0.035, 0.0), (0.0, H + 0.04, 0.0), (0.07, H + 0.035, 0.0), (0.085, H - 0.004, 0.0)], 0.011, 0.012, n=28)
    nk = lathe('neck', [(0.0, H - 0.01), (0.022, H - 0.01), (0.022, H + 0.012), (0.0, H + 0.012)], 24)
    xform(nk, M(T(0.12, 0, 0), T(0, 0, 0)))
    xform(nk, M(T(0.12, H, 0), RZ(-0.5), T(-0.12, -H, 0)))
    hn = join([hd, nk], 'handle')
    shade(hn)
    paint(hn, lambda g, n: lit(tint(body, g, 200, 0.08, 3), n, 0.7, 0.45), edge=0xe86a5a)
    give(hn, M_PLASTIC)
    cp = screw_cap('cap', 0.025, H + 0.008, 0.022, 0xe8c020, 4, ribs=20)
    xform(cp, M(T(0.12, H, 0), RZ(-0.5), T(-0.12, -H, 0)))
    xform(cp, T(0.012, 0.0, 0))
    art = canvas(128, 256, 0xe8c020)
    rect(art, 0.05, 0.1, 0.95, 0.9, 0x1a1a1a); rect(art, 0.08, 0.16, 0.92, 0.84, 0xe8c020)
    shape(art, lambda u, v: ((((u - 0.2) * 2) ** 2 + (v - 0.6) ** 2 < 0.04) | ((np.abs(u - 0.2) * 2 < 0.2 * (0.6 - v) / 0.35) & (v < 0.6) & (v > 0.25))).astype(float), 0xc8201c)
    print_rows(art, 0.38, 0.3, 0.88, 0.75, 0x1a1a1a, 3, 5)
    lb = slab('label', 0.06, 0.0004, 0.06, r=0.0002, sq=6, cz=HZ + 0.0002, y0=0.09, cx=0.0, n=24, caps=(0.5,), br=2)
    decal_uv_fn(lb, lambda p, n: ((p[0] + 0.06) / 0.12, 1 - (p[1] - 0.09) / 0.06) if n[2] > 0.7 else None)
    shade(lb)
    paint(lb, lambda g, n: C(0xe8c020, len(g)))
    give(lb, M_('gc_label', 'paper', decal_image(key + '_label', art), grain=(700, 0.06), wear=(0.52, 0.6, 0.4)))
    finish_item([bd, hn, cp, lb], key, 512, 192)


def build_water_jug(key):
    setup(globals())
    pr = [(0.3, 0.006, 0.0), (0.7, 0.006, 0.0), (1, 0.006, 0.0), (1, 0.002, 0.003), (1, 0.0, 0.008)] + [(1, 0.0, y) for y in np.linspace(0.02, 0.2, 8)] + \
         [(0.95, 0.0, 0.222), (0.8, 0.0, 0.24), (0.55, 0.0, 0.252), (0.3, 0.0, 0.258)]
    b = slathe('jug', 0.08, 0.08, pr, 3.0, 56)
    displace(b, lambda g, n: -0.003 * smooth(0.006, 0.0, np.abs(g[:, 1] - 0.13) - 0.004) * (np.abs(n[:, 1]) < 0.6))
    nk = lathe('neck', [(0.0, 0.25), (0.02, 0.25), (0.0195, 0.268), (0.0, 0.268)], 24)
    xform(nk, T(0.03, 0, 0))
    hd = sweep('handle', [(-0.02, 0.252, 0.0), (-0.05, 0.268, 0.0), (-0.075, 0.24, 0.0), (-0.08, 0.19, 0.0), (-0.078, 0.17, 0.0)], lambda t: ellipse(0.011, 0.013, 12, sq=2.4), n=20)
    jug = join([b, nk, hd], 'jug')
    shade(jug)
    paint(jug, glassc(0xd8e4e8, 0xa8cce0, 0.2, 0.35, 1, frost=0.35), edge=0xffffff)
    give(jug, M_('wj_hdpe', 'plastic', None, grain=(800, 0.04), wear=None))
    cp = screw_cap('cap', 0.0215, 0.266, 0.02, 0x1e5ab0, 2, ribs=30)
    xform(cp, T(0.03, 0, 0))
    finish_item([jug, cp], key, 384, 160)
