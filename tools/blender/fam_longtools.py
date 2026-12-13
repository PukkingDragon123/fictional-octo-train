"""Long-handled tools (items axe, shovel, sledgehammer): a turned or shaped wooden handle along x (the grip end at -x,
a knob or swell there), the steel head at +x lying flat on the floor. Varnished ash or hickory with grime worn into
the grip; heads forged and painted, the paint worn back to bright steel at the edges, chips, rust freckles, dirt."""
from ikit import *

WOODS = {'hickory': (0xa8743e, 0xc89458), 'ash': (0xb88a52, 0xd4aa70), 'dark': (0x6e4426, 0x8e5a32)}


def wood_handle(name, x0, x1, hz, hy, zc, wood='hickory', grime=(0.0, 0.3), seed=0, sq=2.4):
    h = handle_loft(name, x0, x1, hz, hy, zc, n=70, nsec=22, sq=sq, round_end=0.008)
    dense(h, 0.012)
    displace(h, lambda g, n: 0.0003 * nz(g * [0.2, 1, 1], 300, seed))
    shade(h)
    a, b = WOODS[wood]
    L = x1 - x0
    def col(g, n):
        c = hexmix(a, b, smooth(-0.6, 0.6, nz(g * [0.08, 1.4, 1.4], 260, seed + 1) + 0.4 * np.sin(g[:, 0] * 90 + nz(g, 40, seed + 2) * 4)))
        gr = smooth(x0 + grime[1] * L, x0 + grime[0] * L, g[:, 0]) * (0.55 + 0.45 * nz(g, 200, seed + 3))
        c = mixc(c, 0x3a2a1c, np.clip(gr, 0, 1) * 0.6)
        return c
    paint(h, col, edge=b)
    give(h, M_HWOOD)
    return h


def build_axe(key, paint_col=0xb02a1e, wood='hickory'):
    reset(24)
    imats(globals())
    x0, x1 = -0.37, 0.35
    hz = lambda x: 0.0165 + 0.004 * smooth(-0.30, -0.36, x) + 0.002 * smooth(0.2, 0.3, x)
    hy = lambda x: 0.0115 + 0.0025 * smooth(-0.30, -0.36, x)
    zc = lambda x: 0.012 * math.sin((x - x0) / (x1 - x0) * math.pi) - 0.01 * smooth(-0.3, -0.37, x)
    hd = wood_handle('handle', x0, x1, hz, hy, zc, wood, (0.0, 0.32), 1)
    # the head: lofted along s (out toward the edge, game +z), its section across (x width, y thickness)
    HX = 0.305
    def wid(s): return 0.024 + 0.02 * smooth(0.02, 0.11, s) ** 1.4 if s > 0 else 0.024 - 0.002 * smooth(0, -0.035, s)
    def thk(s):
        if s < -0.03: return 0.016 * (0.85 + 0.15 * smooth(-0.04, -0.03, s))
        if s < 0.02: return 0.0175
        return 0.0175 * (1 - smooth(0.02, 0.118, s) ** 0.8) + 0.0009
    ss = list(np.linspace(-0.04, -0.034, 4)) + list(np.linspace(-0.032, 0.11, 40)) + list(np.linspace(0.112, 0.12, 4))
    def sec(s):
        w = wid(s) * (0.92 + 0.08 * math.sqrt(max(0.0, min(1.0, (s + 0.04) / 0.004)))) * (0.985 if s > 0.116 else 1)
        return [(a, b) for a, b in ellipse(thk(s), w, 24, cz=0.006 * smooth(0.05, 0.12, s), sq=3.4)]
    head = loft('head', ss, sec)
    xform(head, M(T(HX, 0.0, 0.0), RY(-math.pi / 2)))   # loft axis x -> +z; (y, z) section -> (y, -x)
    dense(head, 0.006)
    displace(head, lambda g, n: -0.0005 * smooth(0.6, 0.85, nz(g, 200, 5)))
    shade(head, sharp=math.radians(35))
    def hcol(g, n):
        s = g[:, 2]
        c = hexmix(paint_col, paint_col, 0) * (0.85 + 0.15 * nz(g, 300, 6)[:, None]) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None]
        bev = smooth(0.078, 0.088, s)
        c = c + (steel_col(g * [1, 1, 1], smooth(0.08, 0.12, s), 0.5) - c) * bev[:, None]
        c = mixc(c, 0x2e2e30, (s < -0.033) * 0.8)                  # the poll, mushroomed dark
        c = mixc(c, 0x7a4424, smooth(0.62, 0.8, nz(g, 380, 7, 2)) * 0.6)
        return c
    paint(head, hcol, edge=0xb8c4cc)
    give(head, M_PAINT)
    m = join([hd, head], 'main')
    budget(m)
    ground([m])
    finish([m], 512, 256, key, angle=60)


def build_shovel(key, paint_col=0x2a5a34, wood='ash'):
    reset(24)
    imats(globals())
    x0, x1 = -0.56, 0.38
    hd = wood_handle('handle', x0, x1, lambda x: 0.0175 + 0.003 * smooth(-0.5, -0.56, x), lambda x: 0.0175 + 0.003 * smooth(-0.5, -0.56, x), lambda x: 0.0, wood, (0.0, 0.25), 11, sq=2.0)
    # the socket: a tapered steel tube the handle drives into, riveted, flattening into the blade
    so = rod('socket', np.linspace(0.30, 0.47, 30), lambda x: 0.0205 - 0.004 * smooth(0.38, 0.47, x), 24, ry=lambda x: 0.0205 + 0.012 * smooth(0.40, 0.47, x))
    dense(so, 0.006)
    shade(so)
    # the blade: a dished round-point plate lying concave-up, its back rolled into a step
    BX0, BX1 = 0.44, 0.74
    rows = []
    NU, NV = 36, 30
    for i in range(NV):
        v = i / (NV - 1)
        x = BX0 + (BX1 - BX0) * v
        w = 0.118 * (1 - smooth(0.55, 1.0, v) ** 1.6) + 0.002
        w *= 0.88 + 0.12 * smooth(0.0, 0.12, v)
        row = []
        for j in range(NU):
            u = j / (NU - 1) * 2 - 1
            z = u * w
            y = 0.03 * (abs(u) * w / 0.118) ** 2 + 0.012 * smooth(0.6, 1.0, v) * 0 - 0.012 * (1 - v) ** 3 + 0.02 * (1 - smooth(0.0, 0.1, v))
            row.append((x, y + 0.012, z))
        rows.append(row)
    bl = grid_mesh('blade', rows)
    solidify(bl, 0.0022)
    apply_mods(bl)
    recalc(bl)
    dense(bl, 0.012)
    displace(bl, lambda g, n: 0.0006 * nz(g, 60, 12) * smooth(BX0 + 0.05, BX0 + 0.12, g[:, 0]))
    shade(bl, sharp=math.radians(40))
    def bcol(g, n):
        c = hexmix(paint_col, paint_col, 0) * (0.85 + 0.15 * nz(g, 300, 13)[:, None]) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None]
        tipw = smooth(BX1 - 0.12, BX1 - 0.03, g[:, 0] + np.abs(g[:, 2]) * 0.25)
        c = c + (steel_col(g, tipw, 0.4, rust=0.4, seed=14) - c) * tipw[:, None]
        dirt = smooth(0.2, 0.6, nz(g, 90, 15, 2) + tipw * 0.4) * 0.7
        return mixc(c, 0x4a3a28, dirt)
    paint(bl, bcol, edge=0xb8c0c8)
    give(bl, M_PAINT)
    paint(so, lambda g, n: mixc(hexmix(paint_col, paint_col, 0) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None], 0x4a3a28, smooth(0.3, 0.7, nz(g, 120, 16)) * 0.5), edge=0xb8c0c8)
    give(so, M_PAINT)
    rv = rivet('rv', 0.34, 0.0215, 0.0, 0.0035)
    hardi(rv, M_STEEL, lambda g, n: hexmix(0x8a9098, 0xa8b0b8, 0.5))
    m = join([hd, so, bl, rv], 'main')
    budget(m)
    ground([m])
    finish([m], 512, 256, key, angle=60)


def build_sledgehammer(key, head_col=0x2a2c30, wood='hickory'):
    reset(24)
    imats(globals())
    x0, x1 = -0.42, 0.36
    hz = lambda x: 0.017 + 0.005 * smooth(-0.34, -0.42, x) + 0.003 * smooth(0.25, 0.34, x)
    hy = lambda x: 0.0135 + 0.003 * smooth(-0.34, -0.42, x) + 0.002 * smooth(0.25, 0.34, x)
    hd = wood_handle('handle', x0, x1, hz, hy, lambda x: 0.0, wood, (0.0, 0.35), 21)
    HX = 0.33
    def sec(s):
        e = abs(s) / 0.088
        k = 1 - 0.13 * smooth(0.86, 1.0, e)                       # the faces chamfered round
        return [(a * k, b * k) for a, b in rounded_poly(8, 0.034, 0.22, 3, rot=math.pi / 8)]
    ss = list(np.linspace(-0.088, -0.074, 6)) + list(np.linspace(-0.07, 0.07, 24)) + list(np.linspace(0.074, 0.088, 6))
    head = loft('head', ss, sec)
    xform(head, M(T(HX, 0.034, 0.0), RY(-math.pi / 2)))
    dense(head, 0.008)
    displace(head, lambda g, n: -0.0008 * smooth(0.55, 0.85, nz(g, 150, 22)) * smooth(0.06, 0.088, np.abs(g[:, 2])))
    shade(head, sharp=math.radians(30))
    def hcol(g, n):
        c = hexmix(head_col, head_col, 0) * (0.85 + 0.15 * nz(g, 250, 23)[:, None]) * (0.8 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None]
        face = smooth(0.078, 0.086, np.abs(g[:, 2]))
        c = c + (hexmix(0x8a949c, 0xb4bec6, smooth(-0.5, 0.5, nz(g, 500, 24))) - c) * face[:, None]
        c = mixc(c, 0x7a4424, smooth(0.6, 0.78, nz(g, 300, 25, 2)) * 0.55)
        return c
    paint(head, hcol, edge=0xa8b2ba)
    give(head, M_PAINT)
    m = join([hd, head], 'main')
    budget(m)
    ground([m])
    finish([m], 512, 256, key, angle=60)
