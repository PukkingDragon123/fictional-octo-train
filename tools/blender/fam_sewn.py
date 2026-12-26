"""The sewing table's crafted things (round 43, second pass)."""
from fam_craft import *
def go(): begin(globals())
def denim_strips():
    go()                                                            # torn strips of jeans, a rivet and an orange seam still on them
    def den(sd, seam): return lambda g, n, u, v: mixc(mixc(mixc(tint(0x3f6ab0, g, 20, 0.2, sd), 0xa8c4ec, (np.sin((u * 5 + v) * 60) > 0.5) * 0.3), 0xe89030, ((np.abs(v - 0.16) < 0.045) & (np.sin(u * 95) > -0.2)) * (0.95 if seam else 0)), 0xe8f0fc, ((u < 0.04) | (u > 0.96)) * 0.9)
    for i, (z, y, a, L) in enumerate(((-0.2, 0.02, 0.18, 0.95), (0.0, 0.05, -0.05, 1.0), (0.19, 0.035, -0.22, 0.9))):
        k = mark(); ribbon(lambda t: ((t - 0.5) * L, y + 0.05 * (0.5 + 0.5 * math.sin(t * 7 + i * 2)), 0.02 * math.sin(t * 5 + i)), 0.17, (0, 0.12 * math.sin(i), 1), 34, den(i, i != 1), nv=9, th=0.022, edge=0xc8dcf8)
        for s in (-1, 1):
            for j in range(5): z0 = -0.07 + j * 0.035; tu([(s * L / 2, y + 0.03, z0), (s * (L / 2 + 0.05), y + 0.03, z0 + 0.01 * (j - 2))], 0.007, 0xe0ecfc, MC, segs=4)
        since(k, M(T(0, 0, z), RY(a)))
    ribbon(lambda t: (0.26 + 0.13 * math.cos(t * 9) * (1 - 0.35 * t), 0.17, -0.18 - 0.13 * math.sin(t * 9) * (1 - 0.35 * t)), 0.17, (0, 1, 0), 40, den(5, True), nv=9, th=0.02, edge=0xc8dcf8)   # one rolled on its edge
    cy((-0.33, 0.115, 0.02), 0.032, 0.02, BRASS, MS, segs=14, edge=0xffe8a0)
    done('denim_strips', 0.23)
def leather_strips():
    go()                                                            # thongs coiled and tied, an awl through the knot
    lea = lambda c, sd: lambda g, n, u, v: mixc(mixc(tint(c, g, 14, 0.22, sd), 0xe8b078, ((v < 0.1) | (v > 0.9)) * 0.7), 0x4a2410, smooth(0.15, 0.45, nz(g, 9, sd)) * 0.5)
    for i, (r, c) in enumerate(((0.36, 0xa8622c), (0.31, 0x8a4a20), (0.26, 0xb8723a), (0.21, 0x9a5626))):
        ribbon(lambda t: (math.cos(t * math.tau) * r * 1.15, 0.11 + 0.012 * math.sin(t * 13 + i), math.sin(t * math.tau) * r * 0.85), 0.2, (0, 1, 0), 40, lea(c, i), nv=6, th=0.032, edge=0xf0c090)
    for i, (x, z, L, a) in enumerate(((0.1, 0.32, 0.55, 0.35), (-0.05, 0.33, 0.5, -0.5), (-0.3, 0.2, 0.36, -1.3))): ribbon(lambda t: (x + math.cos(a) * L * t + 0.03 * math.sin(t * 7), 0.02 + 0.09 * (1 - t) ** 3, z + math.sin(a) * L * t * (1 if a > 0 else -1) * 0.7), 0.075, (-math.sin(a), 0.15, math.cos(a)), 18, lea((0xa8622c, 0xb8723a, 0x8a4a20)[i], 4 + i), nv=5, th=0.028, edge=0xf0c090)
    for x in (-0.03, 0.04): bx((x, 0.12, 0.27), (0.06, 0.26, 0.17), 0x6a3416, MC, b=0.03, edge=0xd89058, d=0.05)
    k = mark(); la(res([(0, 0), (0.045, 0.01), (0.055, 0.08), (0.04, 0.17), (0.028, 0.2), (0, 0.2)], 0.03), OAK, MW, segs=14, edge=0xf0c080); cy((0, 0.215, 0), 0.026, 0.03, BRASS, MS, segs=10); la([(0.013, 0.22), (0.01, 0.34), (0, 0.42)], 0xd8e0e6, MS, segs=8, edge=0xffffff); since(k, M(T(-0.12, 0.3, 0.38), RZ(-1.25), RY(0.5), T(0, -0.2, 0)))
    done('leather_strips', 0.21)
def cloth():
    go()                                                            # a folded length with its corner thrown over
    pl = lambda g, a, b: mixc(mixc(tint(0xc8bb9c, g, 16, 0.12, 2), 0xb83a2c, ((np.abs((a * 5) % 1 - 0.5) < 0.12) | (np.abs((b * 5) % 1 - 0.5) < 0.12)) * 0.75), 0x2f5a8a, ((np.abs((a * 5) % 1 - 0.1) < 0.035) | (np.abs((b * 5) % 1 - 0.1) < 0.035)) * 0.7)
    for i in range(4):
        o = slab('f', 0.44 - 0.008 * (i % 2), 0.34 + 0.006 * (i % 2), 0.075, r=0.034, sq=9, y0=i * 0.07, step=0.02); displace(o, lambda g, n: 0.008 * nz(g, 6, i)); dense(o, 0.03); put(o, MC, lambda g, n: pl(g, g[:, 0] + 0.5, g[:, 2] + 0.5), edge=0xfff4dc, lo=0.88, hi=0.18)
    sheet(lambda u, v: (-0.1 + (u - 0.5) * 0.62 + 0.16 * v * v, 0.315 + 0.02 * math.sin(u * 7 + v * 4) - 0.32 * smooth(0.62, 1.0, v) - 0.02 * v, -0.12 + v * 0.52 + 0.03 * math.sin(u * 9) * v), 28, 26, lambda g, n, u, v: pl(g, u * 0.7, v * 0.75 + 0.3), 0.022, edge=0xfff4dc)
    k = mark(); cy((0, 0, 0), 0.055, 0.02, 0x3a78b0, MP, segs=14, edge=0xa8d0f0); [cy((dx, 0.006, dz), 0.012, 0.02, 0x1a2a40, MP, segs=6) for dx in (-0.018, 0.018) for dz in (-0.018, 0.018)]; since(k, M(T(0.3, 0.3, -0.2), RX(0.1)))
    done('cloth', 0.24)
def elastic_wrap():
    go()                                                            # a crepe bandage in a flat oval bundle, two toothed clips on it
    N = 5
    def path(t):
        a = t * N * math.tau; q = 0.1 + 0.16 * t; return (math.cos(a) * (0.16 + q), 0.2 + 0.006 * math.sin(a * 3), math.sin(a) * q * 0.85)
    cr = lambda g, n, u, v: mixc(mixc(mixc(tint(0xf0b888, g, 18, 0.12), 0xb87848, (np.sin(u * 900) > 0.35) * 0.35), 0xd8503a, (np.abs(v - 0.5) < 0.05) * 0.85), 0xfff0dc, (np.abs(np.abs(v - 0.5) - 0.44) < 0.05) * 0.6)
    ribbon(path, 0.38, (0, 1, 0), 150, cr, nv=11, th=0.03, edge=0xffe4c4)
    ribbon(lambda t: (0.36 * (1 - t) + 0.05 - 0.55 * t, 0.2 - 0.1 * smooth(0.5, 1, t), 0.225 + 0.05 * math.sin(t * 3)), lambda t: 0.38, lambda t: (0, 1 - 0.0 * t, 0.0), 24, cr, nv=11, th=0.03, edge=0xffe4c4)
    for y in (0.1, 0.29):
        bx((-0.1, y, 0.29), (0.17, 0.06, 0.018), 0xb8c0c8, MS, edge=0xffffff)
        for s in (-1, 1): bx((-0.1 + s * 0.095, y, 0.287), (0.035, 0.085, 0.022), 0xb8c0c8, MS, edge=0xffffff)
    done('elastic_wrap', 0.1, poly=2800)
def build(key): globals()[key]()
