"""Food tins and jars (items canned_beans, beans_open, canned_soup, soup_open, canned_peaches, peaches_open,
canned_tuna, tuna_open, canned_corn, corn_open, canned_dogfood, dogfood_open, canned_spam, spam_open, empty_can,
baby_food), standing as they are left: three-piece tinplate with double-seamed ends, a bead above and below the
label, expansion rings in the ends, a printed paper label wrapped round with its glued overlap, ring-pull ends on
the tuna and the dog food; the opened ones with the end cut round and bent back on its hinge, the jagged cut edge
and the food inside (beans in sauce, vegetable soup, peach halves in syrup, flaked tuna, kernels, a moulded loaf
of dog food); the luncheon-meat tin a drawn tapered box with its key; the baby-food jar glass with a lug cap."""
from fam_kitchen import *


# ---------------------------------------------------------------------------------------------------- helpers
def rot_axis(ax, ang):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax)
    x, y, z = ax; c, s = math.cos(ang), math.sin(ang); k = 1 - c
    m = np.eye(4)
    m[:3, :3] = [[c + x * x * k, x * y * k - z * s, x * z * k + y * s],
                 [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
                 [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]
    return m


def set_uv(ob, uv):
    """decal uv per vertex index (uv: array (nverts, 2), v up; negative = not printed)"""
    me = ob.data
    uvl = me.uv_layers.get('decal') or me.uv_layers.new(name='decal')
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            uvl.data[li].uv = tuple(uv[vi]) if vi < len(uv) else (-1.0, -1.0)
    me.uv_layers.active = me.uv_layers[0]


def ell(im, cu, cv, a, b, col, rot=0.0):
    """an ellipse on a label in height units (a across, b down), rotated"""
    H, W = im.shape[:2]; k = W / H
    c, s = math.cos(rot), math.sin(rot)
    def m(u, v):
        x = (u - cu) * k; y = v - cv
        return ((((x * c + y * s) / a) ** 2 + ((-x * s + y * c) / b) ** 2) < 1).astype(float)
    shape(im, m, col)


def poly2d(im, pts, col):
    H, W = im.shape[:2]; k = W / H
    P = [(pu * k, pv) for pu, pv in pts]
    def m(u, v):
        x = u * k; y = v
        inside = np.zeros(u.shape, bool)
        for i in range(len(P)):
            x1, y1 = P[i]; x2, y2 = P[i - 1]
            inside ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1 + 1e-12) + x1)
        return inside.astype(float)
    shape(im, m, col)


def barcode(art, u0, v0, w, h, seed):
    W = art.shape[1]
    rect(art, u0, v0, u0 + w, v0 + h, 0xf8f6f0)
    rng = np.random.default_rng(seed)
    x = u0 + w * 0.1
    while x < u0 + w * 0.88:
        bw = rng.choice([1, 1, 2, 3]) / W
        rect(art, x, v0 + h * 0.1, x + bw, v0 + h * 0.78, 0x141414)
        x += bw + rng.choice([1, 2]) / W
    print_rows(art, u0 + w * 0.1, v0 + h * 0.82, u0 + w * 0.9, v0 + h * 0.95, 0x141414, 1, seed + 3, 0.8)


def tin_art(field, band, emblem, seed, back=0xf4efe2, ink=0x1a1a1a, w=512, h=192, fu=0.25):
    art = canvas(h, w, field)
    if band is not None:
        rect(art, 0, 0, 1, 0.075, band); rect(art, 0, 0.925, 1, 1, band)
    emblem(art, fu)
    bu = (fu + 0.5) % 1.0
    rect(art, bu - 0.075, 0.17, bu + 0.075, 0.83, back)
    rect(art, bu - 0.07, 0.19, bu + 0.07, 0.25, ink)
    print_rows(art, bu - 0.065, 0.29, bu + 0.065, 0.78, ink, 8, seed, 0.6)
    barcode(art, bu + 0.1, 0.52, 0.075, 0.3, seed + 7)
    print_rows(art, bu - 0.2, 0.3, bu - 0.1, 0.6, back, 4, seed + 9, 0.5)
    grunge(art, 0.07, seed + 1)
    return art


def wetc(col_fn, gloss=0.55, lo=0.75, hi=0.35):
    def f(g, n):
        c = lit(col_fn(g, n), n, lo, hi)
        gl = smooth(0.8, 0.96, -n[:, 0] * 0.45 + n[:, 1] * 0.55 + n[:, 2] * 0.7)
        return mixc(c, 0xfff8ec, gl * gloss)
    return f


def chunk(name, c, s, m=None, n=1, cube=0.55):
    """a rounded cube (a diced vegetable, a kernel)"""
    def f(x, y, z):
        mx = np.maximum(np.maximum(np.abs(x), np.abs(y)), np.abs(z)) + 1e-9
        k = cube / mx + (1 - cube)
        return x * k * s[0], y * k * s[1], z * k * s[2]
    ob = blob(name, f, n)
    xform(ob, M(T(*c), m if m is not None else np.eye(4)))
    return ob


def scatter(N, rmax, seed, jit=0.25):
    rng = np.random.default_rng(seed)
    out = []
    for i in range(N):
        rr = rmax * math.sqrt((i + 0.5) / N) * rng.uniform(0.9, 1.0)
        a = i * 2.39996 + rng.uniform(-jit, jit)
        out.append((rr * math.cos(a), rr * math.sin(a), rng))
    return out


def tinc(seed=0, rust_amt=0.0):
    def f(g, n):
        c = steelc(g, n, 0x98a0a6, 0xd2d8dc, seed)
        c = mixc(c, 0x5a6064, smooth(0.55, 0.85, nz(g, 900, seed + 3)) * 0.25)
        if rust_amt: c = mixc(c, 0x7a4424, smooth(0.62, 0.8, nz(g, 260, seed + 5, 2)) * rust_amt)
        return c
    return f


TIN_M = None


def tin_mat(key, img=None):
    return material(key + '_tin', grain=(900, 0.05), ao=(0.003, 0.45), wear=(0.52, 0.58, 0.7), surf='steel', decal=img)


FOOD_M = lambda name, surf='organic': M_(name, surf, None, grain=(900, 0.05), wear=(0.5, 0.6, 0.05))


# ---------------------------------------------------------------------------------------------------- the round tin
def tin_body(R, H, open_=False, ring=False, dents=(), lacquer=0xd8c890, stain=None, level=None, seed=0, segs=40):
    sb = R + 0.0013
    bot = [(0.0, 0.0034), (R * 0.58, 0.0034), (R * 0.62, 0.0025), (R * 0.66, 0.0034), (R - 0.0034, 0.0036),
           (R - 0.0026, 0.0007), (R - 0.0012, 0.0), (R + 0.0008, 0.0), (sb, 0.0012), (sb, 0.0046), (R + 0.0005, 0.0058)]
    body = [(R, 0.0068), (R - 0.0009, 0.0082), (R, 0.0096)] + [(R, y) for y in np.linspace(0.0108, H - 0.0108, 4)] + \
           [(R, H - 0.0096), (R - 0.0009, H - 0.0082), (R, H - 0.0068)]
    seam = [(R + 0.0005, H - 0.0058), (sb, H - 0.0046), (sb, H - 0.0012), (R + 0.0006, H), (R - 0.0016, H), (R - 0.0021, H - 0.0011)]
    if not open_:
        if ring:
            top = [(R - 0.0026, H - 0.0034), (R - 0.0036, H - 0.0036), (R - 0.0046, H - 0.0031), (R - 0.0056, H - 0.0036),
                   (R * 0.72, H - 0.0036), (R * 0.7, H - 0.0028), (R * 0.4, H - 0.0028), (R * 0.38, H - 0.0036), (0.0, H - 0.0036)]
        else:
            top = [(R - 0.0026, H - 0.0034), (R - 0.0036, H - 0.0036), (R * 0.8, H - 0.0036), (R * 0.77, H - 0.0026),
                   (R * 0.74, H - 0.0036), (R * 0.55, H - 0.0036), (R * 0.52, H - 0.0027), (R * 0.49, H - 0.0036), (0.0, H - 0.0034)]
    else:
        fl = 0.0058
        lv = H - 0.012 if level is None else level
        yl = max(lv - 0.002, fl + 0.006)
        wall = [(R - 0.0005, y) for y in np.linspace(yl, fl + 0.003, max(2, int((yl - fl) / 0.022) + 2))]
        top = [(R - 0.0024, H - 0.0024), (R - 0.0007, H - 0.0034), (R - 0.0005, H - 0.0062), (R - 0.0005, lv + 0.004)] + wall + \
              [(R - 0.0014, fl), (R * 0.6, fl), (0.0, fl)]
    ob = lathe('tin', bot + body + seam + top, segs)
    g = get_co(ob)
    r = np.hypot(g[:, 0], g[:, 2]); a = np.arctan2(g[:, 0], g[:, 2])
    if open_:
        cut = (np.abs(g[:, 1] - (H - 0.0024)) < 0.0003) & (r < R - 0.0018)
        saw = 0.0007 * np.abs(((a * 9 / math.pi) % 1.0) - 0.5) * 2 + 0.0003 * nz(g, 900, seed)
        g[cut, 1] -= saw[cut]
        g[cut, 0] *= (1 - saw[cut] * 0.4 / R); g[cut, 2] *= (1 - saw[cut] * 0.4 / R)
    for (da, dy, dep, w, h) in dents:
        k = 1 - dep * np.exp(-(((a - da + math.pi) % (2 * math.pi) - math.pi) / w) ** 2 - ((g[:, 1] - dy) / h) ** 2) * (r > R - 0.0015)
        g[:, 0] *= k; g[:, 2] *= k
    set_co(ob, g)
    recalc(ob)
    shade(ob, sharp=math.radians(60))
    base = tinc(seed)
    def col(g, n):
        c = base(g, n)
        rr = np.hypot(g[:, 0], g[:, 2])
        if open_:
            ins = (rr < R - 0.0003) & (g[:, 1] > 0.005) & (g[:, 1] < H - 0.0026)
            ci = lit(tint(lacquer, g, 400, 0.06, seed), n, 0.55, 0.3) * (0.55 + 0.45 * smooth(0.0, H, g[:, 1]))[:, None]
            if stain is not None:
                ci = mixc(ci, stain, smooth(0.004, 0.0, np.abs(g[:, 1] - (level or 0) - 0.002)) * 0.8)
            c = np.where(ins[:, None], ci, c)
        return c
    paint(ob, col, edge=0xeef2f4)
    return ob


def tin_label(key, R, H, art, dents=(), torn=None, seed=0, nu=56, nv=6):
    """the paper label round the body, its glued overlap at the back; torn: (u0, u1, keep) a ragged gap"""
    y0, y1 = 0.0112, H - 0.0112
    a0 = -0.5 - math.pi * 0.5 - 0.08
    span = 2 * math.pi + 0.1
    rng = np.random.default_rng(seed)
    tops = np.full(nu, y1)
    if torn is not None:
        u0, u1, keep = torn
        uu = np.linspace(0, 1, nu)
        rag = (y1 - y0) * (1 - keep) * smooth(u0, u0 + 0.06, uu) * smooth(u1, u1 - 0.06, uu)
        tops = y1 - rag * (0.8 + 0.4 * rng.random(nu))
    rows, uv = [], []
    for i in range(nv):
        row = []
        for j in range(nu):
            t = j / (nu - 1)
            y = y0 + (tops[j] - y0) * i / (nv - 1)
            aa = a0 + span * t
            rr = R + 0.00035 + 0.00035 * t + 0.00015 * math.sin(aa * 7 + y * 300)
            for (da, dy, dep, w, h) in dents:
                rr *= 1 - dep * math.exp(-(((aa - da + math.pi) % (2 * math.pi) - math.pi) / w) ** 2 - ((y - dy) / h) ** 2)
            row.append((rr * math.sin(aa), y, rr * math.cos(aa)))
            uv.append((t, (y - y0) / (y1 - y0)))
        rows.append(row)
    ob = grid_mesh('label', rows)
    set_uv(ob, np.array(uv))
    shade(ob)
    paint(ob, lambda g, n: mixc(lit(C(0xf4f0e6, len(g)), n, 0.82, 0.25), 0x8a7a5a,
                                (smooth(y0 + 0.003, y0, g[:, 1]) + smooth(y1 - 0.003, y1, g[:, 1])) * 0.25), edge=0xfffaf0)
    give(ob, M_(key + '_label', 'paper', decal_image(key + '_label', art), grain=(700, 0.06), wear=(0.52, 0.6, 0.3)))
    return ob


HINGE = 1.6


def cut_lid(R, H, hinge=HINGE, lift=1.75, ring=False, seed=0, art_col=None):
    """the end cut round and bent back on its hinge, the cut edge ragged"""
    rl = R - 0.0024
    prof = [(0.0, 0.0), (rl * 0.48, 0.0), (rl * 0.52, 0.0009), (rl * 0.56, 0.0), (rl * 0.76, 0.0), (rl * 0.8, 0.001),
            (rl * 0.84, 0.0), (rl, -0.0004)]
    lid = lathe('lid', prof, 32)
    solidify(lid, 0.0004)
    g = get_co(lid)
    r = np.hypot(g[:, 0], g[:, 2]); a = np.arctan2(g[:, 0], g[:, 2])
    edge = r > rl - 0.0003
    saw = 0.0009 * np.abs(((a * 11 / math.pi) % 1.0) - 0.5) * 2 + 0.0004 * nz(g, 700, seed + 2)
    k = np.where(edge, 1 - saw / rl, 1.0)
    g[:, 0] *= k; g[:, 2] *= k
    # bowed where it was levered up
    g[:, 1] += 0.0012 * (1 - (r / rl) ** 2)
    set_co(lid, g)
    hp = np.array((rl * math.sin(hinge), 0.0, rl * math.cos(hinge)))
    ax = (math.cos(hinge), 0.0, -math.sin(hinge))
    xform(lid, M(T(0, H - 0.0006, 0), T(*hp), rot_axis(ax, lift), T(*(-hp))))
    parts = [lid]
    shade(lid)
    paint(lid, tinc(seed + 4), edge=0xf4f8fa)
    give(lid, M_STEEL)
    return parts


def ring_pull(R, H, open_lift=None):
    """the riveted ring tab on an easy-open end"""
    y = H - 0.0028
    tab = loop_ring('tab', 0.0, R * 0.12, 0.0085, 0.006, 0.0022, 0.0007, n=28, m=8, y=y + 0.0006)
    nose = extrude('nose', [(-0.004, -0.004), (0.004, -0.004), (0.005, 0.0), (0.0, 0.006), (-0.005, 0.0)], 0.0007,
                   m=T(0, y, -R * 0.12 + 0.0015), bevel=0.0002, segs=1)
    riv = lathe('rivet', [(0.0, y + 0.0014), (0.0016, y + 0.0012), (0.0019, y), (0.0, y)], 16, m=T(0, 0, -R * 0.12 + 0.002))
    t = join([tab, nose, riv], 'ring')
    shade(t)
    paint(t, lambda g, n: steelc(g, n, 0xa8b0b6, 0xdce2e6, 5), edge=0xf8fbfc)
    give(t, M_ALU)
    return t


def build_tin(key, R, H, art, open_=False, ring=False, fill=None, level=None, lacquer=0xd8c890, stain=None, dents=(),
              torn=None, seed=0, lift=1.75, extra=None, hinge=HINGE):
    setup(globals())
    body = tin_body(R, H, open_, ring and not open_, dents, lacquer, stain, level, seed)
    give(body, tin_mat(key))
    parts = [body, tin_label(key, R, H, art, dents, torn, seed)]
    if not open_ and ring: parts.append(ring_pull(R, H))
    if open_:
        parts += cut_lid(R, H, hinge=hinge, lift=lift, seed=seed)
        if ring:
            rp_ = ring_pull(R, 0.0)
            hp = np.array(((R - 0.0024) * math.sin(hinge), 0.0, (R - 0.0024) * math.cos(hinge)))
            ax = (math.cos(hinge), 0.0, -math.sin(hinge))
            xform(rp_, M(T(0, H - 0.0006 + 0.0028, 0), T(*hp), rot_axis(ax, lift), T(*(-hp)), RY(hinge + math.pi / 2)))
            parts.append(rp_)
        if fill is not None: parts += fill()
    if extra: parts += extra()
    finish_item(parts, key, 384, 160)


# ---------------------------------------------------------------------------------------------------- the fills
def surface(name, rin, lvl, rings=8, segs=40, men=0.0012, dome=-0.0003):
    prof = [(0.0, lvl + dome)] + [(rin * k / rings, lvl + dome * (1 - (k / rings) ** 2)) for k in range(1, rings)] + \
           [(rin * 0.97, lvl + men * 0.3), (rin, lvl + men), (rin, lvl - 0.004)]
    return lathe(name, prof, segs)


def fill_beans(R, lvl, seed=1, N=24):
    rin = R - 0.0005
    s = surface('sauce', rin, lvl, 8)
    shade(s)
    paint(s, wetc(lambda g, n: hexmix(0x8a2e12, 0xb8501e, smooth(-0.5, 0.6, nz(g, 500, seed))), 0.5))
    give(s, FOOD_M('bean_sauce', 'wet'))
    bs = []
    for i, (x, z, rng) in enumerate(scatter(N, rin - 0.0042, seed)):
        bs.append(ellipsoid('bean%d' % i, (x, lvl + 0.0009 + rng.uniform(-0.0005, 0.0006), z), (0.0052, 0.0029, 0.0034),
                            M(RY(rng.uniform(0, math.pi)), RX(rng.uniform(-0.35, 0.35))), n=2))
    b = join(bs, 'beans')
    shade(b)
    paint(b, wetc(lambda g, n: hexmix(0xa04a1c, 0xd27a36, smooth(-0.6, 0.6, nz(g, 900, seed + 1))), 0.7, 0.7, 0.4))
    give(b, FOOD_M('beans', 'wet'))
    return [s, b]


def fill_soup(R, lvl, seed=2):
    rin = R - 0.0005
    s = surface('broth', rin, lvl, 10, 44)
    shade(s)
    def bc(g, n):
        rr = np.hypot(g[:, 0], g[:, 2]); a = np.arctan2(g[:, 2], g[:, 0])
        c = hexmix(0xc8742c, 0xe0a050, smooth(-0.5, 0.6, nz(g, 400, seed)))
        sw = smooth(0.25, 0.0, np.abs(np.sin(a * 1.0 + rr * 260))) * smooth(0.002, 0.008, rr) * 0.5
        return mixc(c, 0xf2d8a0, sw)
    paint(s, wetc(bc, 0.6))
    give(s, FOOD_M('broth', 'wet'))
    ch = []
    cols = []
    for i, (x, z, rng) in enumerate(scatter(16, rin - 0.004, seed + 4, 0.6)):
        kind = i % 4
        if kind == 3:
            ch.append(ellipsoid('pea%d' % i, (x, lvl + 0.0006, z), (0.0021,) * 3, None, n=2)); cols.append(0x5a9a2e)
        elif kind == 2:
            ch.append(cable('noodle%d' % i, [(x - 0.005, lvl + 0.0003, z), (x, lvl + 0.0008, z + 0.002), (x + 0.005, lvl + 0.0002, z - 0.001)],
                            0.0011, nsec=6)); cols.append(0xf0dca0)
        else:
            ch.append(chunk('dice%d' % i, (x, lvl + 0.0007, z), (0.0028, 0.0024, 0.0028), M(RY(rng.uniform(0, 3)), RX(rng.uniform(-0.4, 0.4)))))
            cols.append(0xe0782a if kind == 0 else 0xeedcb0)
    for o, c in zip(ch, cols):
        shade(o)
        paint(o, wetc(lambda g, n, c=c: tint(c, g, 600, 0.08, seed), 0.45, 0.72, 0.4))
    v = join(ch, 'veg')
    give(v, FOOD_M('veg', 'wet'))
    return [s, v]


def fill_peaches(R, lvl, seed=3):
    rin = R - 0.0005
    s = surface('syrup', rin, lvl, 8)
    shade(s)
    paint(s, wetc(lambda g, n: hexmix(0xd89a3a, 0xf0c060, smooth(-0.5, 0.6, nz(g, 300, seed))), 0.75))
    give(s, FOOD_M('syrup', 'wet'))
    hs = []
    spots = [(-0.011, 0.006, True, 0.4), (0.011, 0.007, True, 2.2), (0.0, -0.013, False, 1.0)]
    for i, (x, z, cav, yaw) in enumerate(spots):
        r = 0.0135
        if cav:
            prof = [(0.0, 0.0012), (r * 0.18, 0.0014), (r * 0.36, 0.0026), (r * 0.5, 0.0036), (r * 0.8, 0.0034), (r * 0.95, 0.0022),
                    (r, 0.0008), (r * 0.96, -0.004)]
        else:
            prof = [(0.0, 0.0072), (r * 0.4, 0.0066), (r * 0.7, 0.0048), (r * 0.9, 0.0024), (r, 0.0004), (r * 0.96, -0.004)]
        h = lathe('half%d' % i, prof, 32)
        xform(h, M(T(x, lvl, z), RY(yaw), S(1.12, 1, 0.92)))
        hs.append(h)
    p = join(hs, 'peaches')
    shade(p)
    def pc(g, n):
        c = hexmix(0xec9a2c, 0xfac458, smooth(-0.6, 0.6, nz(g, 500, seed + 2)))
        for (x, z, cav, yaw) in spots:
            if cav:
                d = np.hypot(g[:, 0] - x, g[:, 2] - z)
                c = mixc(c, 0xc0502a, smooth(0.006, 0.002, d) * (g[:, 1] > lvl + 0.001) * 0.85)
        return c
    paint(p, wetc(pc, 0.6, 0.72, 0.4))
    give(p, FOOD_M('peach', 'wet'))
    return [s, p]


def fill_flakes(R, lvl, seed=4):
    rin = R - 0.0005
    prof = [(0.0, lvl)] + [(rin * k / 14, lvl) for k in range(1, 14)] + [(rin, lvl + 0.0006), (rin, lvl - 0.003)]
    ob = lathe('tuna', prof, 56)
    g = get_co(ob)
    rr = np.hypot(g[:, 0], g[:, 2])
    f1, f2 = cells(g * [1, 0.3, 1], 170, seed)
    edge = smooth(0.0, 0.18, f2 - f1)
    inner = smooth(rin, rin - 0.003, rr)
    g[:, 1] += (0.0006 + 0.0022 * edge * (0.6 + 0.4 * nz(g, 120, seed + 1))) * inner
    set_co(ob, g)
    ob.data.update()
    shade(ob)
    def tc(g, n):
        f1, f2 = cells(g * [1, 0.3, 1], 170, seed)
        c = hexmix(0xc8a68a, 0xead6c0, smooth(-0.6, 0.6, nz(g, 170, seed + 3)))
        c = mixc(c, 0x8a6a52, smooth(0.08, 0.0, f2 - f1) * 0.8)
        return c
    paint(ob, wetc(tc, 0.35, 0.72, 0.4))
    give(ob, FOOD_M('tuna'))
    oil = lathe('oil', [(rin - 0.0012, lvl + 0.0002), (rin, lvl + 0.0008), (rin, lvl - 0.001), (rin - 0.0012, lvl - 0.001)], 56)
    shade(oil)
    paint(oil, wetc(lambda g, n: C(0xd8b050, len(g)), 0.8))
    give(oil, FOOD_M('tuna_oil', 'wet'))
    return [ob, oil]


def fill_corn(R, lvl, seed=5, N=50):
    rin = R - 0.0005
    s = surface('brine', rin, lvl - 0.0008, 6)
    shade(s)
    paint(s, wetc(lambda g, n: C(0xd8c070, len(g)), 0.7))
    give(s, FOOD_M('brine', 'wet'))
    ks = []
    for i, (x, z, rng) in enumerate(scatter(N, rin - 0.0028, seed, 0.4)):
        ks.append(chunk('k%d' % i, (x, lvl + rng.uniform(0.0002, 0.0012), z), (0.0029, 0.0021, 0.0025),
                        M(RY(rng.uniform(0, 3.2)), RX(rng.uniform(-0.5, 0.5)), RZ(rng.uniform(-0.5, 0.5))), cube=0.45))
    k = join(ks, 'kernels')
    shade(k)
    def kc(g, n):
        c = hexmix(0xe0a420, 0xf8d850, smooth(-0.6, 0.6, nz(g, 1600, seed + 1)))
        return c
    paint(k, wetc(kc, 0.55, 0.68, 0.45))
    give(k, FOOD_M('corn', 'wet'))
    return [s, k]


def fill_loaf(R, lvl, seed=6):
    """dog food: the meat loaf moulded to the tin, a ring of jelly round it"""
    rin = R - 0.0005
    prof = [(0.0, lvl)] + [(rin * k / 12, lvl) for k in range(1, 12)] + [(rin * 0.95, lvl + 0.0006), (rin, lvl + 0.0014), (rin, lvl - 0.003)]
    ob = lathe('loaf', prof, 52)
    g = get_co(ob)
    rr = np.hypot(g[:, 0], g[:, 2])
    inner = smooth(rin - 0.001, rin - 0.005, rr)
    g[:, 1] += (0.0018 * (0.5 + 0.5 * nz(g, 140, seed)) + 0.0009 * nz(g, 420, seed + 1)) * inner
    # the scoop a spoon took
    d = np.hypot(g[:, 0] + 0.008, g[:, 2] + 0.006)
    g[:, 1] -= 0.004 * smooth(0.011, 0.003, d) * inner
    set_co(ob, g)
    ob.data.update()
    shade(ob)
    def lc(g, n):
        rr = np.hypot(g[:, 0], g[:, 2])
        c = hexmix(0x4a2614, 0x7a4426, smooth(-0.6, 0.6, nz(g, 260, seed + 2)))
        c = mixc(c, 0x9a6a3a, smooth(0.55, 0.8, nz(g, 600, seed + 3)) * 0.7)
        c = mixc(c, 0xa8742e, smooth(rin - 0.0045, rin - 0.001, rr) * 0.8)
        return c
    paint(ob, wetc(lc, 0.5, 0.72, 0.42))
    give(ob, FOOD_M('loaf', 'wet'))
    return [ob]


# ---------------------------------------------------------------------------------------------------- the labels
def em_beans(art, fu):
    ell(art, fu, 0.53, 0.43, 0.37, 0xe2bf62)
    ell(art, fu, 0.53, 0.39, 0.33, 0xf4ead2)
    ell(art, fu, 0.66, 0.3, 0.1, 0xb8481e)
    rng = np.random.default_rng(3)
    for i in range(13):
        x = fu + rng.uniform(-0.055, 0.055); y = 0.6 + rng.uniform(-0.12, 0.08)
        rt = rng.uniform(0, 3)
        ell(art, x, y, 0.07, 0.042, 0x7a3014, rt)
        ell(art, x, y, 0.062, 0.035, 0xc0602a, rt)
        ell(art, x - 0.004, y - 0.01, 0.025, 0.012, 0xf09a52, rt)
    rect(art, fu - 0.09, 0.14, fu + 0.09, 0.27, 0xe2bf62)
    print_rows(art, fu - 0.08, 0.16, fu + 0.08, 0.25, 0x1a3a38, 1, 4, 0.85)


def em_soup(art, fu):
    rect(art, 0, 0.0, 1, 0.52, 0xc0302a)
    rect(art, 0, 0.52, 1, 0.535, 0xd8b048)
    ell(art, fu, 0.53, 0.13, 0.13, 0xd8b048)
    ell(art, fu, 0.53, 0.105, 0.105, 0xb08a20)
    ell(art, fu, 0.53, 0.08, 0.08, 0xe8c860)
    print_rows(art, fu - 0.12, 0.18, fu + 0.12, 0.38, 0xf4ecd8, 1, 5, 0.9)
    print_rows(art, fu - 0.1, 0.72, fu + 0.1, 0.86, 0xc0302a, 2, 6, 0.6)
    print_rows(art, fu + 0.32, 0.18, fu + 0.56, 0.38, 0xf4ecd8, 1, 7, 0.9)


def em_peach(art, fu):
    ell(art, fu, 0.52, 0.4, 0.36, 0x6a3a1c)
    ell(art, fu, 0.52, 0.37, 0.33, 0xf6e6c4)
    poly2d(art, [(fu + 0.01, 0.3), (fu + 0.07, 0.24), (fu + 0.09, 0.3), (fu + 0.04, 0.35)], 0x4a8a2e)
    for dx, dy in ((-0.035, 0.56), (0.035, 0.6)):
        ell(art, fu + dx, dy, 0.17, 0.15, 0xd8641e)
        ell(art, fu + dx, dy, 0.15, 0.13, 0xf6a83a)
        ell(art, fu + dx - 0.006, dy - 0.03, 0.06, 0.04, 0xffd88a)
    ell(art, fu + 0.035, 0.6, 0.05, 0.045, 0x9a3a1a)
    print_rows(art, fu - 0.08, 0.12, fu + 0.08, 0.2, 0xf6e6c4, 1, 8, 0.85)


def em_tuna(art, fu):
    for v in (0.2, 0.8):
        rect(art, 0, v - 0.04, 1, v + 0.04, 0xd8d8d0)
    ell(art, fu, 0.5, 0.36, 0.17, 0xa8c4dc)
    poly2d(art, [(fu + 0.05, 0.5), (fu + 0.1, 0.36), (fu + 0.1, 0.64)], 0xa8c4dc)
    poly2d(art, [(fu - 0.01, 0.36), (fu + 0.02, 0.26), (fu + 0.03, 0.37)], 0x6a8eb0)
    ell(art, fu, 0.54, 0.3, 0.07, 0x6a8eb0)
    ell(art, fu - 0.045, 0.46, 0.035, 0.035, 0x14202c)
    ell(art, fu - 0.047, 0.45, 0.012, 0.012, 0xffffff)


def em_corn(art, fu):
    poly2d(art, [(fu - 0.02, 0.92), (fu - 0.07, 0.4), (fu - 0.03, 0.55), (fu, 0.9)], 0x5a9a3a)
    poly2d(art, [(fu + 0.02, 0.92), (fu + 0.08, 0.36), (fu + 0.035, 0.55), (fu, 0.9)], 0x7ab84a)
    ell(art, fu, 0.5, 0.11, 0.36, 0xc8961c, 0.15)
    for i in range(7):
        for j in range(3):
            ell(art, fu - 0.012 + j * 0.012 + (i - 3) * 0.004, 0.24 + i * 0.075, 0.026, 0.03, 0xf6dc6a, 0.15)
    print_rows(art, fu + 0.07, 0.3, fu + 0.16, 0.42, 0xf4ead2, 2, 9, 0.7)


def em_dog(art, fu):
    rect(art, 0, 0.16, 1, 0.19, 0xe8c84a)
    rect(art, 0, 0.81, 1, 0.84, 0xe8c84a)
    ell(art, fu, 0.5, 0.36, 0.26, 0xe8c84a)
    ell(art, fu, 0.5, 0.33, 0.23, 0xf4ead2)
    rect(art, fu - 0.04, 0.45, fu + 0.04, 0.55, 0x8a3a26)
    for dx in (-0.045, 0.045):
        for dy in (-0.05, 0.05):
            ell(art, fu + dx, 0.5 + dy, 0.06, 0.06, 0x8a3a26)
    for dx in (-0.006, 0.006): ell(art, fu + 0.14 + dx * 3, 0.32, 0.03, 0.04, 0xe8c84a)
    ell(art, fu + 0.14, 0.42, 0.06, 0.05, 0xe8c84a)


def em_plain(art, fu):
    rect(art, 0, 0.3, 1, 0.42, 0x1a1a1a)
    print_rows(art, fu - 0.1, 0.32, fu + 0.1, 0.4, 0xf0e6c8, 1, 41, 0.8)
    print_rows(art, fu - 0.12, 0.5, fu + 0.12, 0.8, 0x1a1a1a, 4, 42, 0.55)


ARTS = {
    'beans': lambda: tin_art(0x2a8a86, 0xe2bf62, em_beans, 11),
    'soup': lambda: tin_art(0xeee4d2, None, em_soup, 12, back=0xf8f2e4, ink=0x8a1a16),
    'peach': lambda: tin_art(0xe8a038, 0x6a3a1c, em_peach, 13),
    'tuna': lambda: tin_art(0x2c5b94, None, em_tuna, 14, w=512, h=96),
    'corn': lambda: tin_art(0x3d7a38, 0xe4c443, em_corn, 15),
    'dog': lambda: tin_art(0x8a3a26, None, em_dog, 16),
    'plain': lambda: tin_art(0xf0e6c8, 0x1a1a1a, em_plain, 17),
}


# ---------------------------------------------------------------------------------------------------- the items
def build_canned_beans(key, open_=False):
    lv = 0.098
    build_tin(key, 0.037, 0.11, ARTS['beans'](), open_, fill=(lambda: fill_beans(0.037, lv)) if open_ else None, level=lv,
              stain=0x9a3a18, dents=((0.6, 0.05, 0.035, 0.25, 0.012),), seed=1)


def build_beans_open(key):
    setup(globals())
    build_canned_beans(key, True)


def build_canned_soup(key, open_=False):
    lv = 0.088
    build_tin(key, 0.034, 0.1, ARTS['soup'](), open_, fill=(lambda: fill_soup(0.034, lv)) if open_ else None, level=lv, stain=0xc8742c, seed=2)


def build_soup_open(key):
    setup(globals())
    build_canned_soup(key, True)


def build_canned_peaches(key, open_=False):
    lv = 0.1
    build_tin(key, 0.04, 0.115, ARTS['peach'](), open_, fill=(lambda: fill_peaches(0.04, lv)) if open_ else None, level=lv, stain=0xd89a3a,
              lacquer=0xe0d0a0, seed=3)


def build_peaches_open(key):
    setup(globals())
    build_canned_peaches(key, True)


def build_canned_tuna(key, open_=False):
    lv = 0.031
    build_tin(key, 0.043, 0.04, ARTS['tuna'](), open_, ring=True, fill=(lambda: fill_flakes(0.043, lv)) if open_ else None, level=lv,
              stain=0xc8a050, lacquer=0xd0c8b0, seed=4, lift=1.62, hinge=2.5)


def build_tuna_open(key):
    setup(globals())
    build_canned_tuna(key, True)


def build_canned_corn(key, open_=False):
    lv = 0.098
    build_tin(key, 0.037, 0.11, ARTS['corn'](), open_, fill=(lambda: fill_corn(0.037, lv)) if open_ else None, level=lv, stain=0xd8c070,
              dents=((-1.2, 0.03, 0.03, 0.3, 0.01),), seed=5)


def build_corn_open(key):
    setup(globals())
    build_canned_corn(key, True)


def build_canned_dogfood(key, open_=False):
    lv = 0.094
    build_tin(key, 0.042, 0.105, ARTS['dog'](), open_, ring=True, fill=(lambda: fill_loaf(0.042, lv)) if open_ else None, level=lv,
              stain=0x6a3a22, lacquer=0xc8b890, seed=6)


def build_dogfood_open(key):
    setup(globals())
    build_canned_dogfood(key, True)


def build_empty_can(key):
    setup(globals())
    R, H = 0.037, 0.11
    rin = R - 0.0005
    def resid():
      res = lathe('residue', [(0.0, 0.0062), (rin * 0.6, 0.0062), (rin * 0.92, 0.0066), (rin, 0.0078), (rin, 0.0058)], 40)
      shade(res)
      paint(res, wetc(lambda g, n: mixc(C(0xd8c890, len(g)) * 0.5, 0x7a3014, smooth(0.4, 0.75, nz(g, 300, 7)) * 0.9), 0.4))
      give(res, FOOD_M('residue', 'wet'))
      return [res]
    build_tin(key, R, H, ARTS['plain'](), True, fill=resid, level=0.03, stain=0x8a3a18,
              dents=((-0.9, 0.06, 0.06, 0.35, 0.015), (2.4, 0.03, 0.03, 0.3, 0.01)), torn=(0.3, 0.6, 0.15), seed=7, lift=1.45)


# ---------------------------------------------------------------------------------------------------- luncheon meat
def _spam_tin(key, H, open_):
    hx, hz = 0.049, 0.025
    top = H if not open_ else H - 0.016
    pr = [(0.4, 0.004, 0.0), (0.8, 0.004, 0.0), (0.94, 0.003, 0.0004), (0.95, 0.0006, 0.002), (0.955, 0.0, 0.004)]
    ys = np.linspace(0.008, top - 0.004, 5)
    pr += [(0.955 + 0.045 * (y / H), 0.0, y) for y in ys]
    if not open_:
        pr += [(1.0, -0.0012, H - 0.0022), (1.0, -0.0012, H - 0.0004), (1.0, 0.0008, H), (0.99, 0.0024, H - 0.0016),
               (0.9, 0.0026, H - 0.0016), (0.89, 0.0026, H - 0.0006), (0.6, 0.0026, H - 0.0006)]
    else:
        pr += [(1.0, -0.0004, top), (1.0, 0.0004, top + 0.0003), (1.0, 0.0012, top), (0.99, 0.0012, top - 0.003), (0.8, 0.0012, top - 0.008)]
    ob = slathe('spamtin', hx, hz, pr, sq=5.0, n=64)
    shade(ob, sharp=math.radians(60))
    art = canvas(256, 512, 0x2a4b8a)
    rect(art, 0, 0.18, 1, 0.5, 0xf0c419); rect(art, 0, 0.5, 1, 0.53, 0xb08a10)
    for fu in (0.25, 0.75):
        print_rows(art, fu - 0.16, 0.24, fu + 0.16, 0.44, 0x2a4b8a, 1, 21, 0.9)
        ell(art, fu, 0.72, 0.36, 0.14, 0xd88a8a)
        ell(art, fu - 0.04, 0.69, 0.12, 0.05, 0xf2b4b0)
        poly2d(art, [(fu + 0.1, 0.62), (fu + 0.16, 0.6), (fu + 0.15, 0.68)], 0x5a9a3a)
    print_rows(art, 0.05, 0.88, 0.45, 0.95, 0xf0f0f0, 1, 22, 0.6)
    grunge(art, 0.08, 23)
    img = decal_image(key + '_wrap', art)
    def uvf(p, n):
        if abs(n[1]) > 0.5 or not (0.005 < p[1] < top - 0.002): return None
        a = math.atan2(p[2] / hz, p[0] / hx)
        return ((a / (2 * math.pi)) % 1.0, 1 - (p[1] - 0.005) / (top - 0.007))
    decal_uv_fn(ob, uvf)
    paint(ob, lambda g, n: mixc(tinc(9)(g, n), 0xc8a860, (g[:, 1] > top - 0.0012) * (open_ * 0.0)), edge=0xeef2f4)
    give(ob, tin_mat(key, img))
    return ob


def _key(name, x0, x1, y, z, coil=0):
    sh = cable(name + '_shaft', [(x0, y, z), ((x0 + x1) / 2, y, z), (x1, y, z)], 0.0012, nsec=8)
    bow = loop_ring(name + '_bow', x0 - 0.007, z, 0.0075, 0.0055, 0.0016, 0.0009, n=24, m=8, y=y)
    parts = [sh, bow]
    if coil:
        pts = []
        for k in range(int(coil * 24) + 1):
            a = k / 24 * 2 * math.pi
            rr = 0.0028 + 0.00045 * k / 24
            pts.append((x1 - 0.012 + 0.0062 * k / (coil * 24), y + rr * math.sin(a), z + rr * math.cos(a)))
        parts.append(sweep(name + '_coil', None, lambda t: [(-0.0035, -0.0002), (0.0035, -0.0002), (0.0035, 0.0002), (-0.0035, 0.0002)], path=pts))
    k = join(parts, name)
    shade(k)
    paint(k, lambda g, n: steelc(g, n, 0x8a9298, 0xc8d0d4, 8), edge=0xf0f4f6)
    give(k, M_STEEL)
    return k


def build_canned_spam(key):
    setup(globals())
    H = 0.076
    t = _spam_tin(key, H, False)
    k = _key('key', -0.028, 0.02, H - 0.0002, 0.006)
    finish_item([t, k], key, 384, 160)


def build_spam_open(key):
    setup(globals())
    H = 0.076
    t = _spam_tin(key, H, True)
    top = H - 0.016
    loaf = slab('loaf', 0.0465, 0.0232, top + 0.005 - 0.004, r=0.004, sq=5.0, n=56, y0=0.004, crown=0.001, step=0.008, caps=(0.4, 0.75, 0.92))
    g = get_co(loaf)
    g[:, 1] += 0.0008 * nz(g, 200, 3) * (g[:, 1] > top - 0.004)
    set_co(loaf, g)
    shade(loaf)
    def lc(g, n):
        c = hexmix(0xd07c7c, 0xeca2a0, smooth(-0.6, 0.6, nz(g, 300, 4)))
        c = mixc(c, 0xf8d8d0, smooth(0.6, 0.8, nz(g, 1400, 5)) * 0.8)
        c = mixc(c, 0xe8c070, smooth(top - 0.002, top + 0.002, g[:, 1]) * smooth(0.6, 0.3, n[:, 1]) * 0.5)
        return c
    paint(loaf, wetc(lc, 0.45, 0.72, 0.42))
    give(loaf, FOOD_M('spam', 'wet'))
    lid = slab('lid', 0.049, 0.025, 0.0008, r=0.0006, sq=5.0, n=56, step=0.01, caps=(0.5, 0.9))
    xform(lid, M(T(0.062, 0.0, -0.004), RY(0.35)))
    shade(lid)
    paint(lid, tinc(10), edge=0xf0f4f6)
    give(lid, M_STEEL)
    k = _key('key', 0.04, 0.088, 0.003, -0.042, coil=3.2)
    finish_item([t, loaf, lid, k], key, 384, 160)


# ---------------------------------------------------------------------------------------------------- baby food jar
def build_baby_food(key):
    setup(globals())
    side = [(0.0, 0.0), (0.016, 0.0), (0.022, 0.0012), (0.0255, 0.004), (0.0262, 0.008)] + [(0.0265, y) for y in np.linspace(0.012, 0.046, 4)] + \
           [(0.026, 0.05), (0.0235, 0.054), (0.0225, 0.056), (0.0225, 0.064)]
    jar = vessel('jar', side, 0.0022, 0.004, 44)
    rf = rf_of(side)
    shade(jar)
    paint(jar, glassc(0xe8eee8, 0xe08a3a, 0.052, 0.9, 1), edge=0xffffff)
    give(jar, M_('jar_glass', 'glass', None, grain=(900, 0.02), wear=(0.5, 0.6, 0.1)))
    pur = surface('puree', 0.024, 0.052, 6, 40, 0.0008, 0.0006)
    shade(pur)
    paint(pur, wetc(lambda g, n: hexmix(0xd8742a, 0xee9a40, smooth(-0.5, 0.5, nz(g, 400, 2))), 0.4))
    give(pur, FOOD_M('puree', 'wet'))
    cap = lathe('cap', [(0.0, 0.0675), (0.007, 0.0678), (0.0105, 0.0688), (0.0135, 0.0681), (0.0225, 0.0676), (0.0242, 0.067),
                        (0.0248, 0.0655), (0.0248, 0.0575), (0.024, 0.0565), (0.0, 0.0565)], 44)
    displace(cap, lambda g, n: 0.0003 * (np.sin(np.arctan2(g[:, 2], g[:, 0]) * 36) > 0.6) * (np.abs(n[:, 1]) < 0.4))
    shade(cap)
    paint(cap, lambda g, n: mixc(mixc(lit(tint(0xd8b850, g, 400, 0.05, 3), n, 0.72, 0.45), 0xf4f0e4, (g[:, 1] > 0.0668) * smooth(0.0225, 0.0205, np.hypot(g[:, 0], g[:, 2]))),
                                 0x3a78c0, (g[:, 1] > 0.0668) * (np.abs(np.hypot(g[:, 0], g[:, 2]) - 0.0165) < 0.0022)),
          edge=0xfff4d0)
    give(cap, M_('cap_lacquer', 'steel', None, grain=(900, 0.04), wear=(0.52, 0.6, 0.5)))
    art = canvas(160, 512, 0xf6f2ea)
    rect(art, 0, 0, 1, 0.16, 0x6aa8e0); rect(art, 0, 0.84, 1, 1, 0x6aa8e0)
    fu = 0.42
    ell(art, fu, 0.5, 0.3, 0.28, 0xe6f0f8)
    ell(art, fu - 0.025, 0.54, 0.09, 0.13, 0xe8a03a)
    ell(art, fu - 0.025, 0.42, 0.06, 0.08, 0xe8a03a)
    poly2d(art, [(fu - 0.025, 0.33), (fu - 0.015, 0.25), (fu - 0.005, 0.27)], 0x4a8a2e)
    poly2d(art, [(fu + 0.02, 0.3), (fu + 0.05, 0.68), (fu + 0.035, 0.7)], 0xe0702a)
    poly2d(art, [(fu + 0.02, 0.3), (fu + 0.01, 0.22), (fu + 0.03, 0.26)], 0x5a9a3a)
    print_rows(art, fu - 0.1, 0.04, fu + 0.1, 0.12, 0xf6f2ea, 1, 31, 0.8)
    print_rows(art, 0.78, 0.3, 0.98, 0.7, 0x3a4a6a, 5, 32, 0.6)
    grunge(art, 0.06, 33)
    lab = label_band('label', lambda y: rf(y) + 0.0002, 0.014, 0.043, -math.pi + 0.02, math.pi - 0.08, decal_image(key + '_label', art), nu=44, nv=5)
    finish_item([jar, pur, cap, lab], key, 384, 160)
