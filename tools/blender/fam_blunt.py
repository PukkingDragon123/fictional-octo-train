"""Blunt and long weapons (items bat_baseball, bat_nailed, rolling_pin, pool_cue, custody_baton, baton, golf_club,
pipe_lead, tire_iron, hockey_stick and the improvised poles in fam_poles.py), lying along x with the grip toward -x,
real size: turned and shaped wood, steel and plastic with tape wraps, grime worn into the grips, dents, rust and old
blood where they have been used."""
from ikit import *
from fam_kit import M_, steelc, dbg, join

WD = {'ash': (0xc49a62, 0xe0bc84), 'maple': (0xd8b47c, 0xecd09c), 'hickory': (0xa8743e, 0xc89458), 'pine': (0xd0a464, 0xe8c48a),
      'dark': (0x5a3820, 0x7a5030), 'ebony': (0x24160e, 0x3a2416), 'oak': (0x7a5232, 0x986a42), 'old': (0x6a4c34, 0x8a6648)}


def setup(ns):
    """a fresh scene and the item materials, shared with this module (its nails and tape use them too)"""
    reset(24)
    d = imats(globals())
    ns.update(d)
    import sys as _sys
    for k, mod in list(_sys.modules.items()):
        if k.startswith('fam_') and mod is not None: mod.__dict__.update(d)


def woodc(g, n, wood='ash', seed=0, ring=70.0, lo=0.78, hi=0.3):
    a, b = WD[wood]
    c = hexmix(a, b, smooth(-0.6, 0.6, nz(g * [0.06, 1.5, 1.5], 260, seed) + 0.45 * np.sin(g[:, 0] * ring + nz(g, 40, seed + 2) * 5)))
    return lit(c, n, lo, hi)


def grime(c, g, x0, x1, amt=0.55, seed=0, col=0x2a2016):
    """dark handling grime fading out from x0 (heavy) to x1"""
    m = smooth(x1, x0, g[:, 0]) * (0.55 + 0.45 * nz(g, 200, seed)) * amt
    return mixc(c, col, np.clip(m, 0, 1))


def rust(c, g, amt=0.5, seed=0, scale=300):
    return mixc(c, 0x7a4424, smooth(0.5, 0.75, nz(g, scale, seed, 2)) * amt)


def tape(name, x0, x1, rf, col=0x1c1c1e, pitch=0.02, segs=18, step=0.0025, th=0.0008, seed=0, fray=True):
    """a spiral tape wrap round a round grip: rf(x) the grip radius under it; each turn overlaps the last"""
    xs = np.arange(x0, x1, step)
    ob = rod(name, xs, lambda x: rf(x) + th, segs)
    def d(g, n):
        a = np.arctan2(g[:, 2], g[:, 1])
        f = ((g[:, 0] - x0) / pitch + a / (2 * math.pi)) % 1.0
        return 0.00035 * (f < 0.16) * (np.abs(n[:, 0]) < 0.6)
    displace(ob, d)
    shade(ob)
    def c(g, n):
        a = np.arctan2(g[:, 2], g[:, 1])
        f = ((g[:, 0] - x0) / pitch + a / (2 * math.pi)) % 1.0
        cc = lit(tint(col, g, 400, 0.12, seed), n, 0.7, 0.45)
        cc = cc * (1 + 0.12 * (f < 0.16))[:, None]
        return grime(cc, g, x0, x1, 0.3, seed + 1)
    paint(ob, c, edge=hexmix(col, 0xffffff, 0.25) if False else 0x8a8a8a)
    give(ob, M_(name + '_m', 'cloth' if col not in (0x1c1c1e,) else 'rubber', None, grain=(800, 0.1), wear=None))
    return ob


def nail(name, p0, d, L=0.045, r=0.0016, bend=0.0, bdir=(0, 1, 0), seed=0):
    """a nail driven through, its point standing out L from p0 along d (bent over by bend toward bdir)"""
    p0 = np.asarray(p0, float); d = np.asarray(d, float); d /= np.linalg.norm(d)
    bd = np.asarray(bdir, float); bd = bd - d * np.dot(bd, d); bd /= max(np.linalg.norm(bd), 1e-6)
    pts = [p0 - d * 0.012, p0, p0 + d * L * 0.5, p0 + d * L * 0.85 + bd * bend * 0.4, p0 + d * L + bd * bend]
    ob = sweep(name, [tuple(p) for p in pts], lambda t: ellipse(r * (1 - 0.85 * smooth(0.82, 1.0, t)), r * (1 - 0.85 * smooth(0.82, 1.0, t)), 6), n=10)
    shade(ob)
    paint(ob, lambda g, n: rust(steelc(g, n, 0x6a6e72, 0xa8acb0, seed), g, 0.6, seed + 1, 900), edge=0xc0c4c8)
    give(ob, M_STEEL)
    return ob


def nail_head(name, p, d, r=0.0038, seed=0):
    d = np.asarray(d, float); d /= np.linalg.norm(d)
    ob = lathe(name, [(0.0, -0.001), (r, -0.001), (r, 0.0004), (r * 0.7, 0.0009), (0.0, 0.001)], 10)
    z = np.array([0, 1.0, 0])
    ax = np.cross(z, d); s = np.linalg.norm(ax); c = np.dot(z, d)
    if s > 1e-6:
        ax /= s; a = math.atan2(s, c)
        K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
        R3 = np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
        Rm = np.eye(4); Rm[:3, :3] = R3
        xform(ob, M(T(*p), Rm))
    else:
        xform(ob, T(*p))
    paint(ob, lambda g, n: rust(steelc(g, n, 0x5a5e62, 0x9a9ea2, seed), g, 0.5, seed + 1, 900), edge=0xb0b4b8)
    give(ob, M_STEEL)
    return ob


def ring_pts(x, rf, k, a0=0.0):
    """k points on a turned part's surface at x, round from the top"""
    out = []
    for i in range(k):
        a = a0 + i / k * 2 * math.pi
        out.append((np.array((x, rf * math.cos(a), rf * math.sin(a))), np.array((0, math.cos(a), math.sin(a)))))
    return out


def lit_turned(name, prof, segs, colfn, mat, sharp=None, dense_step=None):
    ob = turned(name, prof, segs)
    if dense_step: dense(ob, dense_step)
    shade(ob, sharp)
    paint(ob, colfn[0], edge=colfn[1])
    give(ob, mat)
    return ob


def finish_item(parts, key, size=512, tex=192):
    m = join(parts, 'main') if len(parts) > 1 else parts[0]
    m.name = 'main'; m.data.name = 'main'
    dbg('[tris]', key, tris(m)); budget(m)
    ground([m])
    finish([m], size, tex, key, angle=60)


# ---------------------------------------------------------------------------------------------------- bats
def _bat_r(x):
    if x < -0.395: return 0.0135
    return 0.0128 + (0.0328 - 0.0128) * smooth(-0.22, 0.26, x) ** 1.2


def _bat(key, nailed=False):
    reset(24)
    imats(globals())
    prof = [(0.0, -0.42), (0.0165, -0.42), (0.0212, -0.4165), (0.0222, -0.411), (0.0198, -0.4035), (0.0145, -0.397)]
    prof += [(_bat_r(x), x) for x in np.arange(-0.392, 0.404, 0.016)]
    prof += [(0.0326, 0.406), (0.031, 0.412), (0.027, 0.4175), (0.018, 0.4205), (0.0, 0.4215)]
    bat = turned('bat', prof, 24)
    displace(bat, lambda g, n: -0.0012 * np.exp(-(((g[:, 0] - 0.24) / 0.02) ** 2 + ((g[:, 1] - 0.03) / 0.01) ** 2)) - 0.0008 * np.exp(-(((g[:, 0] - 0.33) / 0.015) ** 2 + ((g[:, 2] - 0.03) / 0.01) ** 2)))
    shade(bat)
    art = canvas(64, 128, 0x000000, 0.0)
    shape(art, lambda u, v: ((np.abs(((u - 0.5) / 0.42) ** 2 + ((v - 0.5) / 0.36) ** 2 - 1) < 0.18)).astype(float), 0x3a2010)
    print_rows(art, 0.25, 0.38, 0.75, 0.62, 0x3a2010, 2, 4, 0.5)
    img = decal_image(key + '_brand', art)
    decal_uv_fn(bat, lambda p, n: (0.5 + math.atan2(p[2], p[1]) / 1.4, (p[0] - 0.1) / 0.16) if (0.1 < p[0] < 0.26 and abs(math.atan2(p[2], p[1])) < 0.7) else None)
    def bcol(g, n):
        c = woodc(g, n, 'ash', 1, 60)
        c = mixc(c, 0x8a8a90, smooth(0.55, 0.8, nz(g, 120, 2)) * smooth(0.1, 0.25, g[:, 0]) * 0.35)        # ball marks
        c = grime(c, g, -0.42, -0.15, 0.6, 3)
        if nailed:
            amt = smooth(0.08, 0.26, g[:, 0]) * np.clip(smooth(0.0, 0.5, nz(g, 30, 4) + 0.45) + smooth(0.3, 0.6, nz(g, 140, 8)), 0, 1)
            c = blood(c, g, amt, 5, 70, col=(0x3a0a06, 0x6a140c))
            c = mixc(c, 0x5a3a22, smooth(0.1, 0.3, g[:, 0]) * 0.3)
        return c
    paint(bat, bcol, edge=0xf0d8a8)
    give(bat, M_('bat_wood', 'wood', img, grain=(500, 0.08), wear=(0.52, 0.6, 0.35)))
    parts = [bat]
    if nailed:
        parts.append(tape('tape', -0.396, -0.2, _bat_r, 0x9aa0a4, 0.024, seed=6))
        rng = np.random.default_rng(7)
        for i, x in enumerate(np.linspace(0.12, 0.39, 12)):
            a = rng.uniform(0, 2 * math.pi) if i % 2 else rng.uniform(-1.2, 1.2)
            rr = _bat_r(x) if x < 0.404 else 0.032
            p = np.array((x, rr * math.cos(a), rr * math.sin(a)))
            d = np.array((rng.uniform(-0.2, 0.2), math.cos(a), math.sin(a)))
            parts.append(nail('nail%d' % i, p, d, rng.uniform(0.045, 0.065), r=0.0022, bend=rng.uniform(0, 0.014) * (i % 3 == 0), bdir=(1, 0, 0), seed=10 + i))
            ah = a + math.pi + rng.uniform(-0.3, 0.3)
            parts.append(nail_head('head%d' % i, (x + rng.uniform(-0.01, 0.01), rr * math.cos(ah), rr * math.sin(ah)), (0, math.cos(ah), math.sin(ah)), seed=30 + i))
    else:
        parts.append(tape('tape', -0.396, -0.21, _bat_r, 0x1c1c1e, 0.022, seed=6))
    finish_item(parts, key)


def build_bat_baseball(key):
    _bat(key, False)


def build_bat_nailed(key):
    _bat(key, True)


# ---------------------------------------------------------------------------------------------------- rolling pin
def build_rolling_pin(key):
    reset(24)
    imats(globals())
    def rr(x):
        a = abs(x)
        if a < 0.118: return 0.029
        if a < 0.125: return 0.029 - 0.004 * smooth(0.118, 0.125, a)
        if a < 0.132: return 0.0095
        return 0.0095 + 0.0055 * math.sin(min(1.0, (a - 0.132) / 0.07) * math.pi * 0.62)
    xs = [-0.215, -0.214] + list(np.arange(-0.21, 0.211, 0.006)) + [0.214, 0.215]
    prof = [(0.0, -0.2155)] + [(rr(x) * (0.86 if abs(x) > 0.213 else 1.0), x) for x in xs] + [(0.0, 0.2155)]
    rp = turned('pin', prof, 28)
    shade(rp, sharp=math.radians(70))
    def c(g, n):
        cc = woodc(g, n, 'maple', 1, 90)
        cc = mixc(cc, 0xf4f0e8, smooth(0.25, 0.7, nz(g, 90, 2)) * (np.abs(g[:, 0]) < 0.12) * 0.45)       # flour
        cc = grime(cc, g, 0.215, 0.14, 0.35, 3)
        return grime(cc, g * [-1, 1, 1], 0.215, 0.14, 0.35, 4)
    paint(rp, c, edge=0xf0dcb0)
    give(rp, M_HWOOD)
    finish_item([rp], key, 384, 128)


# ---------------------------------------------------------------------------------------------------- pool cue
def build_pool_cue(key):
    reset(24)
    imats(globals())
    def rr(x):
        if x < -0.15: return 0.0152 - 0.0004 * smooth(-0.4, -0.15, x)
        if x < 0.05: return 0.0148 - 0.0016 * smooth(-0.15, 0.05, x)
        return 0.0128 - 0.0063 * smooth(0.05, 0.705, x) ** 0.8
    prof = [(0.0, -0.73), (0.0138, -0.73), (0.0153, -0.726), (0.0153, -0.72)]
    prof += [(rr(x), x) for x in np.arange(-0.715, 0.70, 0.025)]
    prof += [(0.0065, 0.704), (0.0064, 0.72), (0.0062, 0.726), (0.0045, 0.7295), (0.0, 0.7305)]
    cue = turned('cue', prof, 18)
    shade(cue)
    art = canvas(64, 256, 0x000000, 0.0)
    for k in range(4):
        shape(art, lambda u, v, k=k: ((np.abs(((u * 4) % 1.0) - 0.5) < 0.42 * (1 - v)) & (v > 0.02)).astype(float), 0x2a1a10)
        shape(art, lambda u, v, k=k: ((np.abs(((u * 4) % 1.0) - 0.5) < 0.2 * (1 - v)) & (v > 0.15) & (v < 0.75)).astype(float), 0xe8e0d0)
    img = decal_image(key + '_points', art)
    decal_uv_fn(cue, lambda p, n: ((math.atan2(p[2], p[1]) / (2 * math.pi)) % 1.0, (p[0] + 0.15) / 0.2) if -0.15 < p[0] < 0.05 else None)
    def c(g, n):
        x = g[:, 0]
        cc = woodc(g, n, 'maple', 1, 30)
        cc = np.where((x < -0.15)[:, None], lit(hexmix(0x1e2a24, 0x2e3a32, smooth(-0.3, 0.3, np.sin((x + np.arctan2(g[:, 2], g[:, 1]) * 0.004) * 1500))), n, 0.7, 0.5), cc)
        cc = np.where((x < -0.4)[:, None], woodc(g, n, 'ebony', 2, 40), cc)
        cc = mixc(cc, 0xd8c890, (np.abs(x + 0.4) < 0.004) | (np.abs(x + 0.15) < 0.003) | (np.abs(x - 0.05) < 0.004))
        cc = np.where((x < -0.722)[:, None], C(0x1a1a1a, len(g)), cc)
        cc = np.where(((x > 0.704) & (x < 0.72))[:, None], C(0xe8e4d8, len(g)), cc)
        cc = np.where((x >= 0.72)[:, None], C(0x3a6ab0, len(g)), cc)
        return mixc(cc, 0x5a8ac8, smooth(0.62, 0.7, x) * (x < 0.704) * 0.35)
    paint(cue, c, edge=0xe8d8b8)
    give(cue, M_('cue_wood', 'wood', img, grain=(500, 0.06), wear=(0.52, 0.6, 0.3)))
    finish_item([cue], key, 384, 160)


# ---------------------------------------------------------------------------------------------------- batons
def build_custody_baton(key):
    reset(24)
    imats(globals())
    def rr(x):
        return 0.0165 - 0.0012 * smooth(-0.28, -0.1, x) * 0
    prof = [(0.0, -0.302), (0.012, -0.302), (0.0158, -0.299), (0.0165, -0.294), (0.0165, -0.284)]
    gxs = np.arange(-0.28, -0.09, 0.0035)
    prof += [(0.0168 + 0.0011 * (math.sin((x + 0.28) / 0.0105 * 2 * math.pi) > 0), x) for x in gxs]
    prof += [(0.0162, x) for x in np.arange(-0.085, 0.29, 0.02)]
    prof += [(0.0162, 0.291), (0.0158, 0.297), (0.0125, 0.3015), (0.0, 0.302)]
    b = turned('baton', prof, 24)
    shade(b, sharp=math.radians(60))
    def c(g, n):
        x = g[:, 0]
        cc = lit(tint(0x1c1d20, g, 300, 0.1, 1), n, 0.65, 0.6)
        cc = mixc(cc, 0x6a6e74, (np.abs(nz(g * [0.3, 1, 1], 120, 2)) < 0.02) * smooth(-0.05, 0.1, x) * 0.6)      # scuffs
        cap = (x < -0.2865) | (x > 0.2905)
        return np.where(cap[:, None], steelc(g, n, 0x8a9298, 0xd8dee2, 3), cc)
    paint(b, c, edge=0x9aa0a8)
    give(b, M_PLASTIC)
    lp = cable('loop', [(-0.296, 0.0, 0.0165), (-0.31, -0.008, 0.03), (-0.33, -0.0145, 0.05), (-0.37, -0.0145, 0.06), (-0.4, -0.0145, 0.04), (-0.39, -0.0145, 0.012), (-0.35, -0.0145, 0.004), (-0.3, -0.006, 0.0)], 0.0028, nsec=8, step=0.008)
    shade(lp)
    paint(lp, lambda g, n: lit(hexmix(0x2a2420, 0x3a322c, smooth(-0.3, 0.3, np.sin(g[:, 0] * 1200 + g[:, 2] * 1200))), n, 0.7, 0.5), edge=0x6a5e54)
    give(lp, M_('cb_loop', 'leather', None, grain=(800, 0.1), wear=None))
    finish_item([b, lp], key, 384, 128)


def build_baton(key):
    reset(24)
    imats(globals())
    prof = [(0.0, -0.262), (0.009, -0.262), (0.0128, -0.259), (0.0135, -0.252), (0.0128, -0.25)]
    prof += [(0.0128 - 0.0003 * (math.sin(x * 900) > 0), x) for x in np.arange(-0.246, -0.1, 0.004)]
    prof += [(0.0128, -0.099), (0.0112, -0.097), (0.0096, -0.096)]
    prof += [(0.0096, x) for x in np.arange(-0.09, 0.08, 0.03)]
    prof += [(0.0096, 0.08), (0.0084, 0.0815), (0.0079, 0.083)]
    prof += [(0.0079, x) for x in np.arange(0.09, 0.22, 0.03)]
    prof += [(0.0079, 0.22), (0.0068, 0.2215), (0.0063, 0.223)]
    prof += [(0.0063, x) for x in np.arange(0.23, 0.326, 0.03)]
    prof += [(0.0068, 0.327), (0.0094, 0.332), (0.0098, 0.338), (0.0088, 0.344), (0.005, 0.3475), (0.0, 0.348)]
    b = turned('baton', prof, 24)
    shade(b, sharp=math.radians(55))
    def c(g, n):
        x = g[:, 0]
        r = np.hypot(g[:, 1], g[:, 2])
        cc = steelc(g, n, 0x2a2c30, 0x4a4e54, 1)
        cc = np.where(((x > -0.25) & (x < -0.098))[:, None], lit(tint(0x1a1a1c, g, 900, 0.3, 2), n, 0.65, 0.45), cc)
        tube_end = (np.abs(x - 0.081) < 0.0025) | (np.abs(x - 0.2215) < 0.0025) | (np.abs(x + 0.097) < 0.0025) | (x < -0.255)
        cc = np.where(tube_end[:, None], steelc(g, n, 0x9aa2aa, 0xe0e6ea, 3), cc)
        return np.where((x > 0.326)[:, None], steelc(g, n, 0x3a3c40, 0x6a6e74, 4), cc)
    paint(b, c, edge=0xc0c8d0)
    give(b, M_BLACKOX)
    finish_item([b], key, 384, 128)


# ---------------------------------------------------------------------------------------------------- golf club
def build_golf_club(key):
    reset(24)
    imats(globals())
    def rr(x):
        if x < -0.24: return 0.0118 - 0.0028 * smooth(-0.5, -0.24, x)
        return 0.0068 - 0.0024 * smooth(-0.24, 0.42, x) - 0.0003 * (math.sin(x * 120) > 0.85)
    prof = [(0.0, -0.5), (0.0105, -0.5), (0.0119, -0.497), (0.012, -0.492)]
    prof += [(rr(x), x) for x in np.arange(-0.49, 0.43, 0.012)]
    prof += [(0.0048, 0.432), (0.0062, 0.44), (0.0068, 0.47)]
    sh = turned('shaft', prof, 16)
    shade(sh)
    def c(g, n):
        x = g[:, 0]
        cc = steelc(g, n, 0x8a929a, 0xd8dee2, 1)
        a = np.arctan2(g[:, 2], g[:, 1])
        gp = lit(hexmix(0x1c1c1e, 0x2e2e32, smooth(-0.2, 0.2, np.sin(x * 900 + a * 3) * np.sin(x * 900 - a * 3))), n, 0.7, 0.45)
        gp = mixc(gp, 0xc82a20, (np.abs(x + 0.47) < 0.004) * 0.9)
        cc = np.where((x < -0.24)[:, None], gp, cc)
        return np.where((x > 0.43)[:, None], steelc(g, n, 0x2a2c30, 0x4a4e54, 2), cc)
    paint(sh, c, edge=0xe0e6ea)
    give(sh, M_CHROME)
    # the iron head, lying face up: its outline in the floor plane, the sole toward -z, the toe out at the lie angle
    ang = math.radians(62)
    u = np.array((math.cos(math.pi - ang), 0, -math.sin(math.pi - ang)))     # heel to toe
    v = np.array((-u[2], 0, u[0])) * -1                                      # up the face (toward the shaft side)
    heel = np.array((0.468, 0, 0.0))
    outline = [(0.0, 0.0), (0.03, -0.004), (0.06, -0.003), (0.074, 0.003), (0.08, 0.016), (0.078, 0.032), (0.07, 0.041), (0.03, 0.034), (0.008, 0.028), (-0.004, 0.018), (-0.006, 0.006)]
    K = 1.4                                                                  # a full-size 7-iron head
    pts = [heel + (u * a + v * b) * K for a, b in outline]
    hd = extrude('head', [(p[0], p[2]) for p in pts], 0.015, bevel=0.0025, segs=2)
    xform(hd, T(0, -0.0075, 0))
    dense(hd, 0.0056)
    def hdisp(g, n):
        rel = (g - heel) / K
        b = rel @ v
        return 0.0045 * smooth(0.02, 0.0, b) * (g[:, 1] > 0.004)
    displace(hd, hdisp)
    shade(hd, sharp=math.radians(40))
    def hcol(g, n):
        rel = (g - heel) / K
        a, b = rel @ u, rel @ v
        cc = steelc(g, n, 0x6a727a, 0xb0b8c0, 5)
        cc = mixc(cc, 0xb82a22, ((b > 0.008) & (b < 0.02) & (a > 0.03) & (a < 0.055) & (n[:, 1] > 0.5)) * 0.9)
        groove = (n[:, 1] < -0.8) & (np.abs(((b - 0.004) / 0.0042) % 1.0 - 0.5) < 0.12) & (a > 0.008) & (a < 0.068) & (b > 0.002) & (b < 0.03)
        cc = np.where(groove[:, None], C(0x3a3e44, len(g)), cc)
        return mixc(cc, 0x5a4a38, smooth(0.6, 0.85, nz(g, 300, 6, 2)) * 0.3)
    paint(hd, hcol, edge=0xf0f4f6)
    give(hd, M_CHROME)
    finish_item([sh, hd], key, 384, 160)


# ---------------------------------------------------------------------------------------------------- lead pipe
def build_pipe_lead(key):
    reset(24)
    imats(globals())
    R = 0.0136
    prof = [(0.0, -0.225), (R - 0.0018, -0.225), (R - 0.0008, -0.2235)]
    prof += [(R - 0.0006 * (k % 2), x) for k, x in enumerate(np.arange(-0.222, -0.198, 0.0016))]
    prof += [(R, x) for x in np.arange(-0.196, 0.18, 0.012)]
    prof += [(R, 0.18), (0.0, 0.18)]
    p = turned('pipe', prof, 20)
    displace(p, lambda g, n: -0.002 * np.exp(-(((g[:, 0] - 0.05) / 0.018) ** 2 + ((g[:, 1] - R) / 0.008) ** 2)) - 0.0015 * np.exp(-(((g[:, 0] + 0.06) / 0.012) ** 2 + ((g[:, 2] - R) / 0.008) ** 2)))
    shade(p)
    def pc(g, n):
        cc = lit(hexmix(0x7a8086, 0x9aa0a4, smooth(-0.5, 0.5, nz(g, 200, 1))), n, 0.75, 0.3)
        cc = mixc(cc, 0xb8bcc0, smooth(0.55, 0.8, nz(g, 600, 2)) * 0.4)
        cc = rust(cc, g, 0.45, 3, 160)
        cc = grime(cc, g, -0.22, -0.05, 0.5, 4)
        return blood(cc, g, smooth(0.05, 0.18, g[:, 0]) * smooth(0.1, 0.6, nz(g, 50, 5) + 0.2), 6)
    paint(p, pc, edge=0xc8ccd0)
    give(p, M_STEEL)
    # a cast elbow on the end, its outlet turned along the floor
    E0 = 0.168
    pts = [(E0, 0, 0), (E0 + 0.02, 0, 0.0), (E0 + 0.034, 0, 0.008), (E0 + 0.04, 0, 0.022), (E0 + 0.04, 0, 0.04)]
    el = sweep('elbow', pts, lambda t: ellipse(0.0185 + 0.0015 * smooth(0.8, 0.9, t) * smooth(1.0, 0.9, t) + 0.0015 * smooth(0.2, 0.1, t), 0.0185 + 0.0015 * smooth(0.8, 0.9, t) * smooth(1.0, 0.9, t) + 0.0015 * smooth(0.2, 0.1, t), 20), n=24)
    shade(el)
    paint(el, lambda g, n: rust(lit(tint(0x3a3c40, g, 300, 0.2, 7), n, 0.7, 0.45), g, 0.55, 8, 200), edge=0x8a8e92)
    give(el, M_BLACKOX)
    tp = tape('tape', -0.19, -0.07, lambda x: R, 0x1c1c1e, 0.018, seed=9)
    finish_item([p, el, tp], key, 384, 128)


# ---------------------------------------------------------------------------------------------------- tire iron
def build_tire_iron(key):
    reset(24)
    imats(globals())
    pts = [(-0.2, 0, 0.0), (-0.1, 0, 0.0), (0.12, 0, 0.0), (0.16, 0, 0.004), (0.172, 0, 0.03), (0.172, 0, 0.08)]
    def prf(t):
        r = 0.0085
        if t < 0.08:
            k = t / 0.08
            return ellipse(0.0035 + 0.005 * k, 0.012 - 0.0035 * k, 12)
        return ellipse(r, r, 12)
    bar = sweep('bar', pts, prf, n=60)
    shade(bar)
    paint(bar, lambda g, n: rust(steelc(g, n, 0x2a2c30, 0x4a4e54, 1), g, 0.35, 2), edge=0xa8b0b8)
    give(bar, M_BLACKOX)
    sk = lathe('socket', [(0.0, 0.0), (0.0128, 0.0), (0.0132, 0.002), (0.0132, 0.03), (0.0105, 0.034), (0.0085, 0.036), (0.0, 0.036)], 6)
    xform(sk, M(T(0.172, 0, 0.078), RX(math.pi / 2)))
    shade(sk, sharp=math.radians(40))
    def sc(g, n):
        cc = steelc(g, n, 0x2a2c30, 0x50545a, 3)
        hole = (g[:, 2] > 0.107) & (np.hypot(g[:, 0] - 0.172, g[:, 1]) < 0.0085)
        return np.where(hole[:, None], C(0x0e0e10, len(g)), cc)
    paint(sk, sc, edge=0xc0c8d0)
    give(sk, M_BLACKOX)
    finish_item([bar, sk], key, 384, 128)


# ---------------------------------------------------------------------------------------------------- hockey stick
def build_hockey_stick(key):
    reset(24)
    imats(globals())
    X1 = 0.5
    xs = np.arange(-0.66, X1 + 0.001, 0.03)
    sh = loft('shaft', list(xs), lambda x: ellipse(0.0095, 0.0155 - 0.002 * smooth(0.3, X1, x), 16, sq=4.0))
    shade(sh)
    art = canvas(64, 512, 0x000000, 0.0)
    for k in range(3): rect(art, 0.55 + k * 0.03, 0.15, 0.565 + k * 0.03, 0.85, (0xc82a20, 0x1a1a1a, 0xc82a20)[k])
    print_rows(art, 0.62, 0.3, 0.86, 0.7, 0x1a1a1a, 1, 3, 0.6)
    img = decal_image(key + '_print', art)
    decal_uv_fn(sh, lambda p, n: ((p[0] + 0.66) / (X1 + 0.66), (p[2] + 0.016) / 0.032) if n[1] > 0.7 else None)
    paint(sh, lambda g, n: grime(woodc(g, n, 'ash', 1, 40), g, -0.66, -0.4, 0.4, 2), edge=0xf0d8a8)
    give(sh, M_('hs_wood', 'wood', img, grain=(500, 0.08), wear=(0.52, 0.6, 0.35)))
    kt = tape('knob', -0.665, -0.56, lambda x: 0.0135, 0xe8e4dc, 0.012, seed=3)
    # the blade: a curved paddle lying flat, out at the lie angle, black tape across it
    ang = math.radians(40)
    u = np.array((math.cos(ang), 0, math.sin(ang)))
    vv = np.array((-math.sin(ang), 0, math.cos(ang)))
    heel = np.array((X1, 0, 0))
    out = [(-0.02, -0.014), (0.0, -0.035), (0.06, -0.038), (0.2, -0.036), (0.27, -0.026), (0.29, -0.008), (0.285, 0.02), (0.26, 0.032), (0.12, 0.034), (0.03, 0.03), (-0.02, 0.014)]
    pts = [heel + u * a + vv * b for a, b in out]
    bl = extrude('blade', [(p[0], p[2]) for p in pts], 0.011, bevel=0.003, segs=2)
    xform(bl, T(0, -0.0055, 0))
    dense(bl, 0.008)
    shade(bl, sharp=math.radians(40))
    def blc(g, n):
        rel = g - heel
        a = rel @ u
        cc = woodc(g, n, 'ash', 4, 40)
        tp = (a > 0.05) & (a < 0.26)
        tc = lit(hexmix(0x1a1a1c, 0x2a2a2e, smooth(-0.3, 0.3, np.sin(a * 600))), n, 0.7, 0.45)
        tc = mixc(tc, 0x8a8a8a, smooth(0.6, 0.85, nz(g, 300, 5)) * 0.4)          # puck scuffs
        return np.where(tp[:, None], tc, cc)
    paint(bl, blc, edge=0xe0c8a0)
    give(bl, M_HWOOD)
    finish_item([sh, kt, bl], key, 384, 160)
