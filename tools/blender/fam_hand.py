"""Small hand tools (items pliers, trowel, whetstone, whistle, stapler, lockpick, compass), each lying as it rests,
long axis along x with the grip toward -x: forged and pressed steel worn bright at the edges, dipped rubber,
enamel, brass, leather and stone, with grime and the marks of use."""
from ikit import *


def flat_bar(name, pts, w, th, n=40, y0=0.0, sq=5.0, nsec=12):
    """a flat bar along a path in the floor plane: w(t) wide, th thick (its underside at y0)"""
    P = [np.array((p[0], y0 + th / 2, p[1])) for p in pts]
    return sweep(name, P, lambda t: ellipse(w(t) / 2, th / 2, nsec, sq=sq), n=n, up=(0, 1, 0))


def build_pliers(key, grip=0xc0281c):
    reset(24)
    imats(globals())
    TH = 0.0058
    halves = []
    for k, sz in enumerate((1, -1)):
        pts = [(0.098, 0.0028 * sz), (0.075, 0.0062 * sz), (0.05, 0.004 * sz), (0.035, -0.003 * sz), (0.0, -0.013 * sz), (-0.05, -0.021 * sz), (-0.1, -0.025 * sz)]
        def w(t):
            if t < 0.22: return 0.006 + 0.012 * smooth(0.0, 0.22, t)
            if t < 0.38: return 0.018 + 0.006 * math.sin((t - 0.22) / 0.16 * math.pi)
            return 0.012 - 0.002 * smooth(0.4, 1.0, t)
        b = flat_bar('half%d' % k, pts, w, TH, n=48, y0=k * TH * 0.92)
        dense(b, 0.004)
        # serrations on the jaw faces, a wire-cutter notch
        displace(b, lambda g, n, sz=sz: -0.0006 * (np.sin(g[:, 0] * 2400) > 0.2) * smooth(0.058, 0.064, g[:, 0]) * (np.abs(n[:, 1]) < 0.5))
        shade(b, sharp=math.radians(40))
        halves.append(b)
    st = join(halves, 'steel')
    def scol(g, n):
        c = hexmix(0x5a6068, 0x7a8088, smooth(-0.5, 0.5, nz(g * [0.3, 1, 1], 300, 1))) * (0.85 + 0.25 * np.clip(n[:, 1], 0, 1))[:, None]
        jaw = smooth(0.05, 0.06, g[:, 0])
        c = c + (hexmix(0xa8b0b8, 0xc8d0d8, 0.5) - c) * (jaw * (np.abs(n[:, 1]) < 0.6))[:, None]
        return mixc(c, 0x7a4424, smooth(0.62, 0.8, nz(g, 400, 2, 2)) * 0.5)
    paint(st, scol, edge=0xc8d0d8)
    give(st, M_BLACKOX)
    piv = lathe('pivot', [(0.0, -0.0004), (0.0068, -0.0004), (0.0072, 0.0004), (0.0072, 2 * TH * 0.95), (0.0058, 2 * TH * 0.95 + 0.0009), (0.0, 2 * TH * 0.95 + 0.0011)], 24)
    xform(piv, T(0.036, 0, 0.0))
    hardi(piv, M_STEEL, lambda g, n: hexmix(0x8a929a, 0xb8c0c8, smooth(-0.3, 0.7, n[:, 1])))
    grips = []
    for k, sz in enumerate((1, -1)):
        pts = [(0.012, -0.0148 * sz), (-0.05, -0.021 * sz), (-0.104, -0.0252 * sz)]
        gp = flat_bar('grip%d' % k, pts, lambda t: 0.0165 - 0.002 * t + 0.0025 * smooth(0.85, 1.0, t), TH + 0.0034, n=30, y0=k * TH * 0.92 - 0.0017, sq=2.6, nsec=16)
        dense(gp, 0.004)
        displace(gp, lambda g, n: 0.0004 * smooth(0.3, 0.7, np.sin(g[:, 0] * 900)) * smooth(-0.02, -0.03, g[:, 0]))
        shade(gp)
        grips.append(gp)
    gp = join(grips, 'grips')
    paint(gp, lambda g, n: hexmix(grip, grip, 0) * (0.8 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None] * (0.9 + 0.1 * nz(g, 300, 3))[:, None], edge=0xe06050)
    give(gp, M_RUBBER)
    m = join([st, piv, gp], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)


def dish_blade(name, x0, x1, wmax, depth, NU=28, NV=26, th=0.0016, point=1.6):
    rows = []
    for i in range(NV):
        v = i / (NV - 1)
        w = wmax * (0.62 + 0.38 * smooth(0.0, 0.38, v)) * (1 - max(0.0, (v - 0.38) / 0.62) ** point) + 0.0012
        rows.append([(x0 + (x1 - x0) * v, depth * (abs(u) * w / wmax) ** 2 + depth * 0.5 * (1 - smooth(0.0, 0.25, v)), u * w) for u in np.linspace(-1, 1, NU)])
    bl = grid_mesh(name, rows)
    solidify(bl, th)
    apply_mods(bl); recalc(bl)
    return bl


def build_trowel(key, blade=0x3a6a9a, handle=0xc85a1a):
    """a pointed garden trowel: a polished steel leaf dished down its middle, the heel and shank enamelled"""
    reset(24)
    imats(globals())
    bl = dish_blade('blade', 0.0, 0.16, 0.042, 0.016, point=1.25)
    dense(bl, 0.006)
    shade(bl, sharp=math.radians(40))
    def bcol(g, n):
        c = hexmix(blade, blade, 0) * (0.85 + 0.2 * np.clip(n[:, 1], 0, 1))[:, None]
        tw = smooth(0.025, 0.04, g[:, 0])
        edge = smooth(0.7, 0.95, np.abs(g[:, 2]) / (0.0012 + 0.042 * (0.62 + 0.38 * smooth(0.0, 0.38, g[:, 0] / 0.16)) * (1 - np.clip((g[:, 0] / 0.16 - 0.38) / 0.62, 0, 1) ** 1.6)))
        c = c + (steel_col(g, np.maximum(edge, smooth(0.13, 0.16, g[:, 0])), 0.5, rust=0.3, seed=4) - c) * tw[:, None]
        return mixc(c, 0x4a3a28, smooth(0.35, 0.75, nz(g, 120, 5, 2)) * 0.45)
    paint(bl, bcol, edge=0xb8c0c8)
    give(bl, M_PAINT)
    # the shank: a bent neck from the blade's heel up into the ferrule
    sk = skin_tube('shank', [(0.012, 0.009, 0.0), (-0.004, 0.016, 0.0), (-0.02, 0.024, 0.0), (-0.034, 0.026, 0.0)], [0.0042, 0.0038, 0.0036, 0.0036], sub=1)
    hardi(sk, M_STEEL, lambda g, n: hexmix(0x5a6068, 0x8a9098, smooth(-0.3, 0.7, n[:, 1])), edge=0xb8c0c8)
    fer = turned('ferrule', [(0.0, -0.046), (0.0105, -0.046), (0.0108, -0.044), (0.0098, -0.03), (0.0, -0.03)], 24)
    xform(fer, T(0, 0.026, 0))
    hardi(fer, M_STEEL, lambda g, n: hexmix(0x8a9098, 0xb8c0c8, smooth(-0.3, 0.7, n[:, 1])))
    hd = handle_loft('handle', -0.165, -0.044, lambda x: 0.0135 + 0.0025 * math.sin((x + 0.165) / 0.121 * math.pi), lambda x: 0.0135 + 0.0025 * math.sin((x + 0.165) / 0.121 * math.pi), lambda x: 0.0, n=40, nsec=20, sq=2.0, round_end=0.006)
    xform(hd, T(0, 0.026, 0))
    dense(hd, 0.008)
    shade(hd)
    # a hang hole through the butt
    paint(hd, lambda g, n: mixc(hexmix(handle, handle, 0) * (0.82 + 0.28 * np.clip(n[:, 1], 0, 1))[:, None], 0x2a1a10, smooth(-0.11, -0.16, g[:, 0]) * 0.35 * (0.5 + 0.5 * nz(g, 200, 6))), edge=0xe8a060)
    give(hd, M_PLASTIC)
    m = join([bl, sk, fer, hd], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 160, key, angle=60)


def build_whetstone(key, coarse=0x6a6e72, fine=0xd8823a):
    reset(24)
    imats(globals())
    L, W, H = 0.2, 0.05, 0.025
    def sec(x):
        u = abs(x) / (L / 2)
        k = 1 - 0.04 * smooth(0.93, 1.0, u)
        return [(a * k, b * k) for a, b in rounded_poly(4, 1.0, 0.08, 4)]
    st = loft('stone', list(np.linspace(-L / 2, L / 2, 40)), lambda x: [(a * H / 2, b * W / 2) for a, b in sec(x)])
    xform(st, T(0, 0.012 + H / 2, 0))
    dense(st, 0.006)
    # the top is worn into a shallow dish along its length
    displace(st, lambda g, n: -0.0016 * (1 - (g[:, 0] / (L / 2)) ** 2) * (1 - (g[:, 2] / (W / 2)) ** 2) * (n[:, 1] > 0.6) + 0.0003 * nz(g, 400, 7))
    shade(st, sharp=math.radians(40))
    def scol(g, n):
        top = g[:, 1] > 0.012 + H / 2
        c = np.where(top[:, None], hexmix(fine, fine, 0), hexmix(coarse, coarse, 0)) * (0.85 + 0.15 * nz(g, 700, 8)[:, None])
        c = mixc(c, 0x3a3a3c, smooth(0.3, 0.7, nz(g * [0.4, 1, 1], 200, 9)) * 0.35 * top)       # the slurry and steel streaks
        return mixc(c, 0x9aa2aa, (np.abs(np.sin(g[:, 0] * 300 + g[:, 2] * 900)) > 0.97) * top * 0.4)
    paint(st, scol, edge=0xe8e0d4)
    give(st, material(key + '_stone', grain=(1200, 0.14), ao=(0.003, 0.5), wear=(0.52, 0.6, 0.3), surf='ceramic'))
    # the base: a varnished wooden cradle with rubber feet
    bs = box('base', (0, 0.008, 0), (L + 0.016, 0.016, W + 0.014), bevel=0.003, segs=2)
    apply_mods(bs)
    cut_ = box('cut', (0, 0.012 + 0.01, 0), (L + 0.002, 0.02, W + 0.001))
    boolean(bs, cut_)
    apply_mods(bs)
    dense(bs, 0.01)
    shade(bs, sharp=math.radians(40))
    paint(bs, lambda g, n: hexmix(0x7a4a2a, 0x9a6438, smooth(-0.5, 0.5, nz(g * [0.15, 1.5, 1.5], 200, 10) + 0.4 * np.sin(g[:, 0] * 120))), edge=0xc89060)
    give(bs, M_HWOOD)
    m = join([st, bs], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 160, key, angle=60)


def build_whistle(key, body=0xc8ccd0, cord=0xe86a1a):
    reset(24)
    imats(globals())
    # the chamber: a round barrel along z (its axis across), the mouthpiece running out along -x
    ch = rod('chamber', np.linspace(-0.0095, 0.0095, 16), lambda x: 0.0115 * (0.9 + 0.1 * math.sqrt(max(0, 1 - (abs(x) / 0.0095) ** 8))), 28)
    xform(ch, M(T(0.006, 0.0115, 0), RY(math.pi / 2)))
    mp2 = loft('mouth2', list(np.linspace(-0.032, 0.004, 16)), lambda x: ellipse(0.0045 + 0.0012 * smooth(-0.01, 0.004, x), 0.0092, 14, sq=4))
    xform(mp2, T(0, 0.0115 + 0.004, 0))
    # the sound slot: a cut in the top of the chamber
    slot = box('slot', (0.001, 0.022, 0.0), (0.008, 0.008, 0.012))
    boolean(ch, slot)
    apply_mods(ch)
    w = join([ch, mp2], 'body')
    xform(w, M(T(0, 0.0095, 0), RX(math.pi / 2), T(0, -0.0115, 0)))
    dense(w, 0.003)
    shade(w, sharp=math.radians(45))
    def wcol(g, n):
        c = hexmix(0x5a6068, body, np.clip(n[:, 1] * 0.7 + 0.3 + 0.3 * nz(g, 300, 10), 0, 1))
        return mixc(c, 0x2a2420, smooth(0.6, 0.85, nz(g, 400, 11)) * 0.4)
    paint(w, wcol, edge=0xf0f4f8)
    give(w, M_CHROME)
    # the split ring and a lanyard loop lying in a curl
    rg = loop_ring('ring', -0.036, 0.0, 0.006, 0.006, 0.0012, 0.0012, n=20, m=8, y=0.004)
    hardi(rg, M_STEEL, lambda g, n: hexmix(0x8a929a, 0xc0c8d0, 0.5))
    pts = [(-0.04, 0.004, 0.0), (-0.06, 0.004, 0.012), (-0.085, 0.004, 0.02), (-0.105, 0.004, 0.005), (-0.1, 0.004, -0.018), (-0.075, 0.004, -0.026), (-0.05, 0.004, -0.012), (-0.04, 0.004, -0.002)]
    cd = skin_tube('cord', pts, [0.0026] * len(pts), sub=1)
    dense(cd, 0.004)
    displace(cd, lambda g, n: 0.0003 * np.sin(g[:, 0] * 1200 + g[:, 2] * 1200))
    shade(cd)
    paint(cd, lambda g, n: hexmix(cord, cord, 0) * (0.8 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None] * (0.9 + 0.1 * np.sin(g[:, 0] * 2400 + g[:, 2] * 2400))[:, None])
    give(cd, material(key + '_cord', grain=(900, 0.12), ao=(0.003, 0.5), surf='cloth'))
    m = join([w, rg, cd], 'main')
    budget(m)
    ground([m])
    finish([m], 256, 112, key, angle=60)


def build_compass(key, case=0xb8903a, face=0xf0ead8):
    reset(24)
    imats(globals())
    R = 0.026
    cs = lathe('case', [(0.0, 0.0), (0.013, 0.0), (R - 0.002, 0.0005), (R, 0.003), (R + 0.0004, 0.008), (R - 0.0006, 0.0115), (R - 0.0024, 0.0118), (R - 0.0026, 0.0085), (0.0, 0.0085)], 48)
    dense(cs, 0.005)
    shade(cs, sharp=math.radians(45))
    def ccol(g, n):
        r = np.hypot(g[:, 0], g[:, 2])
        dial = (g[:, 1] > 0.0082) & (r < R - 0.0024)
        a = np.arctan2(g[:, 2], g[:, 0])
        c = hexmix(case, 0xe0c070, smooth(-0.4, 0.6, n[:, 1] + 0.3 * nz(g, 500, 12)))
        d = hexmix(face, face, 0) * np.ones((len(g), 1))
        ticks = (r > R - 0.0075) & (np.abs(np.sin(a * 18)) < 0.12)
        d = mixc(d, 0x1a1a1a, ticks * 1.0)
        card = (r > R - 0.011) & (r < R - 0.0078) & (np.abs(np.sin(a * 2)) < 0.12)
        d = mixc(d, 0x1a1a1a, card * 1.0)
        c = np.where(dial[:, None], d, c)
        return mixc(c, 0x5a4a2a, smooth(0.55, 0.8, nz(g, 300, 13)) * 0.4 * (1 - dial))
    paint(cs, ccol, edge=0xf0dca0)
    give(cs, M_BRASS)
    # the needle: a red and white diamond on a pivot jewel
    nd = extrude('needle', [(-0.017, 0.0), (0.0, -0.0028), (0.017, 0.0), (0.0, 0.0028)], 0.0008)
    xform(nd, M(T(0, 0.0092, 0), RY(math.radians(32))))
    paint(nd, lambda g, n: np.where((g[:, 0] * math.cos(math.radians(32)) - g[:, 2] * math.sin(math.radians(32)) > 0)[:, None], C(0xd02a20, len(g)), C(0xe8e8e0, len(g))))
    give(nd, M_PAINT)
    jw = lathe('jewel', [(0.0, 0.0092), (0.002, 0.0092), (0.0018, 0.0106), (0.0, 0.0112)], 12)
    hardi(jw, M_BRASS, lambda g, n: hexmix(0xb8903a, 0xe0c070, 0.5))
    # the hinged lid, open past upright, and the bow (ring) at the crown
    ld = lathe('lid', [(0.0, 0.0), (R - 0.001, 0.0), (R, 0.002), (R - 0.0005, 0.0045), (R - 0.004, 0.006), (0.0, 0.0068)], 48)
    xform(ld, M(T(-R - 0.001, 0.008, 0), RZ(math.radians(174)), T(R, 0, 0)))
    dense(ld, 0.005)
    shade(ld, sharp=math.radians(45))
    def lcol(g, n):
        c = hexmix(case, 0xe0c070, smooth(-0.4, 0.6, nz(g, 400, 14) + 0.3))
        r = np.hypot(g[:, 0] + 2 * R + 0.001, g[:, 2])
        ring = (n[:, 1] > 0.7) & (np.abs(r - R * 0.72) < 0.0012)
        return mixc(c, 0x6a5020, ring * 0.8 + (n[:, 1] > 0.7) * (r < R * 0.6) * smooth(0.2, 0.6, nz(g, 600, 15)) * 0.3)
    paint(ld, lcol, edge=0xf0dca0)
    give(ld, M_BRASS)
    bw = loop_ring('bow', R + 0.006, 0.0, 0.0055, 0.0055, 0.0014, 0.0014, n=20, m=8, y=0.006)
    stem = rod('stem', np.linspace(R - 0.001, R + 0.0015, 4), lambda x: 0.0022, 12)
    xform(stem, T(0, 0.006, 0))
    bw = join([bw, stem], 'bow')
    hardi(bw, M_BRASS, lambda g, n: hexmix(0xb8903a, 0xe0c070, 0.5))
    m = join([cs, nd, jw, ld, bw], 'main')
    budget(m)
    ground([m])
    finish([m], 384, 128, key, angle=60)
