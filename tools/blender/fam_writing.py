"""Writing sticks (items pencil, pen, marker, chalk): built along x, the writing end at +x, lying on the floor.
pencil: a hexagonal yellow-enamel cedar pencil, sharpened (a scalloped paint line, bare wood cone, graphite point),
  a crimped brass ferrule and a worn pink eraser; a foil band and tooth marks.
pen: a click ballpoint: a translucent-tinted barrel with a ribbed rubber grip, a chrome cone tip, a sprung pocket
  clip and the plunger.
marker: a fat permanent marker: an enamel barrel with a printed band, a capped end with a moulded clip, a
  coloured cap top and a chisel tip showing at the back end plug.
chalk: a thick stick of sidewalk chalk: a paper wrap round its back half, a worn bevelled tip, chips and dust."""
from ikit import *


def build_pencil(key, paint_col=0xe8b020, foil=0x1e1e1a):
    reset(24)
    imats(globals())
    L, rf = 0.176, 0.0038
    x0, xc, xt = -L / 2, L / 2 - 0.024, L / 2           # body | cone start | point
    def r(x):
        if x < xc: return rf
        return rf * max(0.04, 1 - (x - xc) / (xt - xc)) ** 1.0
    xs = list(np.linspace(x0, x0 + 0.004, 4)) + list(np.linspace(x0 + 0.006, xc, 40)) + list(np.linspace(xc, xt, 18))[1:]
    body = polyrod('pencil', xs, r, 6, 0.14, 3)
    dense(body, 0.003)
    # tooth marks near the back of the paint
    displace(body, lambda g, n: -0.00035 * smooth(0.5, 0.9, nz(g, 900, 3)) * smooth(x0 + 0.03, x0 + 0.04, g[:, 0]) * smooth(x0 + 0.06, x0 + 0.05, g[:, 0]))
    shade(body, sharp=math.radians(35))
    def col(g, n):
        rad = np.hypot(g[:, 1], g[:, 2])
        c = hexmix(paint_col, paint_col, 0.0) * (0.92 + 0.08 * nz(g * [0.2, 1, 1], 300, 4)[:, None])
        c = c * (0.9 + 0.1 * np.clip(n[:, 1] * 0.5 + 0.5, 0, 1))[:, None]
        # the foil band: two thin lines and a stamped block
        fb = (np.abs(g[:, 0] - (x0 + 0.03)) < 0.0012) | (np.abs(g[:, 0] - (x0 + 0.045)) < 0.0007) | ((g[:, 0] > x0 + 0.058) & (g[:, 0] < x0 + 0.082) & (n[:, 1] > 0.6) & (np.abs(g[:, 2]) < 0.0012) & (np.sin(g[:, 0] * 1500) > -0.4))
        c = mixc(c, foil, fb * 0.9)
        # the sharpened cone: the paint line is scalloped (the corners reach further), wood then graphite
        cut = xc + (rad - rf * 0.86) / (rf * 0.14) * 0.0022
        wood = g[:, 0] > np.minimum(cut, xc + 0.0035)
        w = hexmix(0xc89668, 0xdcae80, smooth(-0.5, 0.5, nz(g * [0.3, 4, 4], 900, 5)))
        c = np.where(wood[:, None], w, c)
        c = mixc(c, 0x2c2c30, smooth(xt - 0.0075, xt - 0.0065, g[:, 0]))
        c = mixc(c, 0x15161a, smooth(0.3, 0.7, nz(g, 500, 6)) * 0.3 * smooth(x0 + 0.02, x0 + 0.1, g[:, 0]) * (1 - wood))
        return c
    paint(body, col, edge=0xc89668)
    give(body, material(key + '_body', grain=(700, 0.06), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.8), surf='paint'))
    # the ferrule: crimped brass, then the eraser
    xf0, xf1 = x0 - 0.0115, x0 + 0.0012
    fer = rod('ferrule', np.linspace(xf0, xf1, 30), lambda x: rf * 1.08 * (1 - 0.06 * smooth(0.3, 0.9, math.sin((x - xf0) / 0.0016 * math.pi) ** 2) * (1 if xf0 + 0.003 < x < xf1 - 0.003 else 0)), 24)
    hardi(fer, M_BRASS, lambda g, n: hexmix(0xb08a3a, 0xd8b860, smooth(-0.4, 0.6, n[:, 1] + nz(g, 900, 7) * 0.3)), edge=0xf0dca0)
    xe0 = xf0 - 0.0085
    er = rod('eraser', np.linspace(xe0, xf0 + 0.001, 10), lambda x: rf * 1.0 * (0.62 + 0.38 * math.sqrt(max(0.0, min(1.0, (x - xe0) / 0.0025)))), 24)
    hardi(er, M_RUBBER, lambda g, n: hexmix(0xd87a80, 0xe8949a, smooth(-0.5, 0.5, nz(g, 800, 8))) * (1 - 0.25 * smooth(xe0 + 0.002, xe0, g[:, 0]))[:, None], edge=0xb06068)
    m = join([body, fer, er], 'main')
    budget(m)
    ground([m])
    finish([m], 256, 96, key, angle=60)


def build_pen(key, barrel=0x1c4fb8, grip=0x202428, plunger=0x1c4fb8):
    reset(24)
    imats(globals())
    L = 0.142
    x0, x1 = -L / 2, L / 2
    # the barrel: rounded back, a waist, a tapered front into the grip section
    def rb(x):
        u = (x - x0) / L
        r = 0.0052 - 0.0006 * math.sin(u * math.pi * 1.2) ** 2
        if u > 0.62: r = 0.0050 - 0.0011 * smooth(0.62, 0.95, u)
        return r
    bar = rod('barrel', np.linspace(x0 + 0.012, x1 - 0.022, 60), rb, 28)
    dense(bar, 0.004)
    # grip ribs over the front third
    displace(bar, lambda g, n: 0.00035 * smooth(0.35, 0.65, np.sin(g[:, 0] / 0.0019 * math.pi) ** 2) * smooth(x1 - 0.062, x1 - 0.058, g[:, 0]) * smooth(x1 - 0.026, x1 - 0.03, g[:, 0]))
    shade(bar)
    def bcol(g, n):
        c = hexmix(barrel, barrel, 0) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None]
        on = smooth(x1 - 0.062, x1 - 0.058, g[:, 0]) * smooth(x1 - 0.026, x1 - 0.03, g[:, 0])
        c = mixc(c, grip, on)
        # a printed white band near the back
        c = mixc(c, 0xe8e6e0, ((g[:, 0] > x0 + 0.03) & (g[:, 0] < x0 + 0.033)) * 1.0)
        return c
    paint(bar, bcol, edge=0x6a8ad8)
    give(bar, M_PLASTIC)
    tip = turned('tip', [(0.0, x1 + 0.0004), (0.0004, x1), (0.0011, x1 - 0.0016), (0.0036, x1 - 0.012), (0.0041, x1 - 0.0215), (0.0047, x1 - 0.023), (0.0045, x1 - 0.026), (0.0, x1 - 0.026)], 24)
    hardi(tip, M_CHROME, lambda g, n: hexmix(0x9aa4ac, 0xd4dce0, smooth(-0.3, 0.7, n[:, 1])), edge=0xe8eef0)
    cap = turned('endcap', [(0.0, x0 - 0.0005), (0.0035, x0), (0.0050, x0 + 0.004), (0.0054, x0 + 0.012), (0.0052, x0 + 0.0135), (0.0, x0 + 0.0135)], 28)
    hardi(cap, M_CHROME, lambda g, n: hexmix(0x9aa4ac, 0xd4dce0, smooth(-0.3, 0.7, n[:, 1])), edge=0xe8eef0)
    plg = turned('plunger', [(0.0, x0 - 0.009), (0.0022, x0 - 0.0088), (0.0026, x0 - 0.007), (0.0026, x0 - 0.0002), (0.0, x0 - 0.0002)], 20)
    hardi(plg, M_PLASTIC, lambda g, n: hexmix(plunger, plunger, 0) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None])
    # the pocket clip: a sprung strip along the top, a ball at its end
    def clip_sec(x):
        u = (x - (x0 + 0.004)) / 0.05
        y = 0.0062 + 0.0011 * math.sin(min(1, max(0, u)) * math.pi) * 0.6 + (0.0008 if u < 0.06 else 0)
        return ellipse(0.0021 * (1 - 0.3 * u), 0.00045, 8, cy=0, cz=y, sq=4)
    clip = loft('clip', list(np.linspace(x0 + 0.004, x0 + 0.054, 24)), clip_sec)
    xform(clip, RX(-math.pi / 2))
    ball = ellipsoid('cball', (x0 + 0.054, 0.0062, 0), (0.0018, 0.0014, 0.0021), n=8)
    clip = join([clip, ball], 'clip')
    hardi(clip, M_CHROME, lambda g, n: hexmix(0x8e98a0, 0xd8e0e4, smooth(-0.2, 0.8, n[:, 1])), edge=0xf0f4f4)
    m = join([bar, tip, cap, plg, clip], 'main')
    budget(m)
    ground([m])
    finish([m], 256, 96, key, angle=60)


def build_marker(key, barrel=0x1a1a1c, capc=0x1a1a1c, ink=0x1a1a1c, band=0xe8e4d8):
    reset(24)
    imats(globals())
    L = 0.136
    x0, x1 = -L / 2, L / 2
    xb0, xb1 = x0 + 0.004, x1 - 0.05           # barrel | cap
    bar = rod('barrel', list(np.linspace(xb0, xb0 + 0.004, 5)) + list(np.linspace(xb0 + 0.005, xb1, 30)), lambda x: 0.0076 * (0.8 + 0.2 * math.sqrt(max(0, min(1, (x - xb0) / 0.004)))), 30, sq=2.2)
    dense(bar, 0.004)
    shade(bar)
    art = canvas(128, 256, band)
    rect(art, 0.0, 0.0, 1.0, 0.16, ink); rect(art, 0.0, 0.84, 1.0, 1.0, ink)
    rect(art, 0.08, 0.28, 0.42, 0.62, ink)
    print_rows(art, 0.5, 0.3, 0.95, 0.7, 0x3a3a3a, 3, 11)
    rect(art, 0.58, 0.3, 0.92, 0.42, ink)
    grunge(art, 0.1, 12)
    img = decal_image(key + '_band', art)
    decal_uv_fn(bar, wrap_uv(xb0 + 0.012, xb1 - 0.008))
    paint(bar, lambda g, n: hexmix(barrel, barrel, 0) * (0.85 + 0.25 * np.clip(n[:, 1], 0, 1))[:, None], edge=0x8a8a8a)
    give(bar, material(key + '_bar', grain=(700, 0.05), ao=(0.003, 0.45), wear=(0.53, 0.6, 0.5), surf='plastic', decal=img))
    # the cap: a step down, a domed top with a coloured insert
    cp = turned('cap', [(0.0, xb1 - 0.002), (0.0081, xb1 - 0.002), (0.0083, xb1), (0.0083, x1 - 0.006), (0.0078, x1 - 0.002), (0.0062, x1), (0.0, x1 + 0.0005)], 30)
    dense(cp, 0.004)
    displace(cp, lambda g, n: -0.0004 * smooth(0.6, 0.9, np.cos(np.arctan2(g[:, 2], g[:, 1]) * 14)) * smooth(xb1 + 0.003, xb1 + 0.005, g[:, 0]) * smooth(xb1 + 0.016, xb1 + 0.014, g[:, 0]))
    shade(cp)
    paint(cp, lambda g, n: mixc(hexmix(capc, capc, 0) * (0.85 + 0.25 * np.clip(n[:, 1], 0, 1))[:, None], ink, smooth(x1 - 0.0045, x1 - 0.0035, g[:, 0]) * 1.0), edge=0x9a9a9a)
    give(cp, M_PLASTIC)
    def clip_sec(x):
        u = (x - (xb1 + 0.006)) / 0.04
        return ellipse(0.0032 * (1 - 0.25 * u), 0.0012, 10, cz=0.0086 + 0.0006 * math.sin(min(1, max(0, u)) * math.pi), sq=3)
    clip = loft('clip', list(np.linspace(xb1 + 0.006, xb1 + 0.046, 18)), clip_sec)
    xform(clip, RX(-math.pi / 2))
    hardi(clip, M_PLASTIC, lambda g, n: hexmix(capc, capc, 0) * (0.8 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None])
    plug = turned('plug', [(0.0, x0 - 0.002), (0.0052, x0 - 0.0018), (0.0058, x0 + 0.0005), (0.0058, xb0 + 0.001), (0.0, xb0 + 0.001)], 24)
    hardi(plug, M_PLASTIC, lambda g, n: hexmix(ink, ink, 0) * (0.8 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None])
    m = join([bar, cp, clip, plug], 'main')
    budget(m)
    ground([m])
    finish([m], 256, 112, key, angle=60)


def chalk_stick(name, x0, x1, R, col, seed, chip=True):
    """one stick of chalk along x: slightly rough, its ends worn round (one end rubbed to a bevel), chips"""
    L = x1 - x0
    def r(x):
        a_ = math.sqrt(max(0.0, min(1.0, (x - x0) / 0.0018))); b_ = math.sqrt(max(0.0, min(1.0, (x1 - x) / 0.006)))
        return R * (0.75 + 0.25 * a_) * (0.55 + 0.45 * b_)
    st = rod(name, np.linspace(x0, x1, max(12, int(L / 0.004))), r, 12)
    dense(st, 0.006)
    displace(st, lambda g, n: 0.00025 * nz(g, 500, seed, 2) - (0.0007 * smooth(0.6, 0.85, nz(g, 260, seed + 1)) if chip else 0))
    shade(st)
    paint(st, lambda g, n: hexmix(col, col, 0) * (0.9 + 0.1 * nz(g, 900, seed + 2)[:, None]) * (0.85 + 0.15 * smooth(x1 - 0.004, x1 - 0.01, g[:, 0]))[:, None], edge=0xffffff)
    give(st, material(name + '_m', grain=(700, 0.14), ao=(0.003, 0.5), surf='matte'))
    return st


def build_chalk(key, carton=0x2a6ab8, cols=(0xf4f0e6, 0xf0d040, 0xe88aa0, 0x7ab8e8, 0x8ad07a, 0xf4f0e6)):
    """a flat carton of classroom chalk, lid folded back, six sticks in their tray and one out on the lid"""
    reset(24)
    imats(globals())
    W, D, H, t = 0.086, 0.058, 0.016, 0.0012
    tray = box('tray', (0, H / 2, 0), (W, H, D), bevel=0.0008, segs=1)
    hole = box('hole', (0, H / 2 + t * 1.5, 0), (W - 2 * t, H, D - 2 * t))
    apply_mods(tray)
    boolean(tray, hole)
    apply_mods(tray)
    dense(tray, 0.007)
    displace(tray, lambda g, n: 0.0003 * nz(g, 200, 31))
    shade(tray, sharp=math.radians(50))
    art = canvas(96, 256, carton)
    rect(art, 0.0, 0.0, 1.0, 0.18, 0xf2ead2); rect(art, 0.0, 0.82, 1.0, 1.0, 0xf2ead2)
    for k, c in enumerate(cols[:5]): rect(art, 0.06 + k * 0.075, 0.3, 0.1 + k * 0.075, 0.7, c)
    rect(art, 0.5, 0.32, 0.94, 0.5, 0xf2ead2)
    print_rows(art, 0.5, 0.56, 0.94, 0.72, 0xd8d0b8, 2, 32)
    grunge(art, 0.14, 33)
    img = decal_image(key + '_box', art)
    decal_uv_fn(tray, lambda p, n: ((p[0] + W / 2) / W, 1 - (p[1] / H)) if (n[2] > 0.8 and p[2] > D / 2 - 0.001) else None)
    def tcol(g, n):
        c = hexmix(0xb89870, 0xc8aa80, smooth(-0.5, 0.5, nz(g, 300, 34)))
        out = (np.abs(g[:, 0]) > W / 2 - t * 0.6) | (np.abs(g[:, 2]) > D / 2 - t * 0.6) | (g[:, 1] < 0.0005)
        c = np.where(out[:, None], hexmix(carton, carton, 0) * (0.9 + 0.1 * nz(g, 400, 35)[:, None]), c)
        return mixc(c, 0xf2f0ea, smooth(0.45, 0.8, nz(g, 160, 36)) * 0.35)
    paint(tray, tcol, edge=0xd8c8a8)
    give(tray, material(key + '_tray', grain=(500, 0.1), ao=(0.004, 0.55), wear=(0.52, 0.6, 0.7), surf='paper', decal=img))
    # the lid: hinged at the back edge, folded back past upright and resting open
    lid = box('lid', (0, 0, D / 2), (W + 0.001, t, D + 0.001), bevel=0.0005, segs=1)
    apply_mods(lid)
    dense(lid, 0.009)
    # inside the lid (it faces the front once folded back): the colour chart, printed on bare board
    art2 = canvas(160, 224, 0xd8c8a4)
    for k, c in enumerate(cols[:5] + (0xe07a3a, 0x9a6ad0, 0xf4f0e6)):
        disc(art2, 0.14 + (k % 4) * 0.24, 0.3 + (k // 4) * 0.34, 0.085, c, asp=224 / 160)
    rect(art2, 0.06, 0.82, 0.94, 0.88, carton)
    grunge(art2, 0.12, 39)
    img2 = decal_image(key + '_lid', art2)
    decal_uv_fn(lid, lambda p, n: ((p[0] + W / 2) / W, (p[2]) / D) if n[1] < -0.8 else None)
    paint(lid, lambda g, n: np.where((n[:, 1] < -0.5)[:, None], hexmix(0xb89870, 0xc8aa80, smooth(-0.5, 0.5, nz(g, 300, 37))), hexmix(carton, carton, 0) * (0.9 + 0.1 * nz(g, 400, 38)[:, None])), edge=0xd8c8a8)
    give(lid, material(key + '_lid', grain=(500, 0.1), ao=(0.004, 0.55), wear=(0.52, 0.6, 0.7), surf='paper', decal=img2))
    xform(lid, M(T(0, H, -D / 2), RX(math.radians(-104))))
    shade(lid, sharp=math.radians(50))
    sticks = []
    R = 0.0047
    for k, c in enumerate(cols):
        zc = -D / 2 + t + R + 0.0005 + k * (2 * R + 0.0006)
        if zc > D / 2 - t - R: break
        st = chalk_stick('st%d' % k, -W / 2 + t + 0.001 + (k % 2) * 0.004, W / 2 - t - 0.001 - (k % 3) * 0.003, R, c, 40 + k * 3)
        xform(st, T(0, t + R, zc))
        sticks.append(st)
    loose = chalk_stick('loose', -0.034, 0.03, R, cols[3], 70)
    xform(loose, M(T(0.006, -0.0005 + R, -D - 0.006), RY(math.radians(14))))
    m = join([tray, lid] + sticks + [loose], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)
