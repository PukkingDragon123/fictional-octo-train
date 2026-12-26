"""The workbench's crafted things (round 43, second pass): two crutches and the six furniture kits, each a strapped
bundle of the very parts it is built from."""
from fam_craft import *
def go(): begin(globals())
def crutch_wood():
    go()                                                            # the old underarm kind: two bowed staves, a padded top
    k = mark()
    for s in (-1, 1): st = sweep('s', [(-0.42, 0, s * 0.105), (-0.1, 0, s * 0.085), (0.15, 0, s * 0.045), (0.3, 0, s * 0.024)], lambda t: ellipse(0.019, 0.026, 8, sq=3), n=26); put(st, MW, wood(OAK, 2 + s), edge=0xf0c080)
    bx((0.44, 0, 0), (0.42, 0.045, 0.046), wood(OAK, 7), MW, b=0.014, edge=0xf0c080, d=0.05)
    pad = skin_tube('p', [(-0.45, 0, -0.16), (-0.47, 0, -0.07), (-0.47, 0, 0.07), (-0.45, 0, 0.16)], [0.036, 0.046, 0.046, 0.036], 2, n=16); put(pad, MC, lambda g, n: mixc(tint(0xe0d2b0, g, 16, 0.16), 0x9a7c48, (np.sin(g[:, 2] * 75 + g[:, 0] * 30) > 0.5) * 0.55), edge=0xfff0d0)
    cy((-0.12, 0, 0), 0.026, 0.19, 0xd8a868, MW, axis='z', segs=10, edge=0xffe0a8); [ball((-0.12, 0, s * 0.108), 0.018, STEEL, MS, n=5) for s in (-1, 1)]
    for x in (0.27, 0.33, 0.5): cy((x, 0.028, 0), 0.013, 0.014, STEEL, MS, segs=8)
    for i in range(4): to((0.17 + i * 0.022, 0, 0), 0.052, 0.012, TWINE, MC, m=RZ(math.pi / 2), nu=12, nv=4)
    la(res([(0, 0.62), (0.04, 0.62), (0.04, 0.68), (0.05, 0.7), (0, 0.71)]), 0x2a2c30, MC, RZ(-math.pi / 2), segs=12, edge=0x7a8088); since(k, T(0, 0.05, 0))
    done('crutch_wood', 1.02, tpm=66, max_size=152)
def crutch():
    go()                                                            # the clinic's: an alloy tube, a cuff, a moulded grip
    k = mark(); cy((0.18, 0, 0), 0.02, 0.86, 0xb8c0c8, MS, axis='x', segs=12, edge=0xffffff); cy((0.5, 0, 0), 0.025, 0.05, 0x3a78b0, MP, axis='x', segs=12)
    tu([(-0.24, 0, 0), (-0.34, 0.01, 0), (-0.48, 0.06, 0)], 0.021, 0xb8c0c8, MS, edge=0xffffff)
    for i in range(6): ball((0.2 + i * 0.05, 0.02, 0), 0.008, 0x2a2c30, MM, n=4)
    ribbon(lambda t: (-0.5, 0.115 + math.cos(-2.5 + 5.0 * t) * -0.09, math.sin(-2.5 + 5.0 * t) * 0.095), 0.12, (1, -0.2, 0), 26, lambda g, n, u, v: tint(0x3a78b0, g, 12, 0.12), nv=5, th=0.022, edge=0xb8d8f0)
    g_ = skin_tube('g', [(-0.23, 0.0, 0.0), (-0.235, 0.05, 0.0), (-0.22, 0.11, 0), (-0.225, 0.17, 0)], [0.03, 0.032, 0.036, 0.03], 2, n=14); put(g_, MC, lambda g, n: mixc(tint(0x3a3e46, g, 12, 0.15), 0x8a929c, (np.sin(g[:, 1] * 150) > 0.6) * 0.5), edge=0x9aa2ac)
    la(res([(0, 0.58), (0.03, 0.58), (0.034, 0.64), (0.048, 0.68), (0.045, 0.7), (0, 0.7)]), 0x4a4e56, MC, RZ(-math.pi / 2), segs=14, edge=0x9aa2ac); since(k, T(0, 0.05, 0))
    done('crutch', 1.0, tpm=66, max_size=152)

def strap(x, y0, y1, hz, col=0x5a3a1c, w=0.055, buckle=True):
    """a webbing strap round a bundle: its real outline, tight on it"""
    h = (y1 - y0) / 2; b = box('st', (x, y0 + h, 0), (w, 2 * h + 0.03, 2 * hz + 0.03), bevel=0.02, segs=2); dense(b, 0.06); put(b, MC, lambda g, n: mixc(tint(col, g, 16, 0.18), 0xd8b070, (np.abs(np.abs(g[:, 0] - x) - w * 0.36) < w * 0.07) * 0.6), edge=0xc89a60)
    if buckle: bx((x, y1 + 0.02, hz * 0.45), (w * 1.6, 0.018, 0.07), BRASS, MS, edge=0xffe8a0); bx((x, y1 + 0.024, hz * 0.45), (w * 0.9, 0.018, 0.035), col, MC, b=0.002)
def slat(c, s, sd, col=PINE, m=None, ax=0): return bx(c, s, wood(col, sd, ax), MW, m=m, b=0.008, edge=0xf6d49a, d=max(0.045, min(s) * 0.9))
def hardware(x, z, y=0.0, seed=1):
    """a twist of paper with the screws in it"""
    ball((x, y + 0.035, z), (0.055, 0.035, 0.05), 0xd8c49a, MC, n=7); rnd = random.Random(seed)
    for i in range(4): a = rnd.uniform(0, 6.28); k = mark(); cy((0, 0.012, 0), 0.007, 0.05, STEEL, MS, axis='x', segs=6); cy((0.026, 0.012, 0), 0.014, 0.008, STEEL, MS, axis='x', segs=6); since(k, M(T(x + 0.075 * math.cos(a), y, z + 0.07 * math.sin(a)), RY(a)))
def kit_crate():
    go()                                                            # slats stacked crosswise with four corner posts and a hasp
    for i in range(3):
        for j in range(4): slat((0, 0.03 + i * 0.052, -0.19 + j * 0.127), (0.78, 0.045, 0.115), i * 5 + j)
    for s, x in ((-1, -0.4), (1, 0.4)): slat((x, 0.08, 0), (0.05, 0.16, 0.5), 30 + s, OAK, ax=2); riv([(x + s * 0.028, 0.08, z) for z in (-0.18, 0, 0.18)], 0.013)
    for j, z in enumerate((-0.15, -0.05, 0.05, 0.15)): bx((0, 0.195, z), (0.62, 0.06, 0.06), rusty(0x6a747c, j, 0.4), MM, edge=0xd0d8e0, d=0.06)
    for x in (-0.22, 0.22): strap(x, 0.0, 0.225, 0.255)
    to((0.0, 0.25, 0.02), 0.05, 0.013, STEEL, MS, nu=16, nv=5); bx((0.06, 0.24, 0.02), (0.1, 0.02, 0.07), BRASS, MS, edge=0xffe8a0)
    done('kit_crate', 0.6, tpm=50, max_size=152)
def kit_table():
    go()                                                            # the top, face down, its four turned legs strapped to it
    for j in range(4): slat((0, 0.035, -0.24 + j * 0.16), (1.0, 0.055, 0.152), j, OAK)
    for z in (-0.27, 0.27): slat((0, 0.085, z), (0.86, 0.05, 0.03), 9, DARKW)
    for j, z in enumerate((-0.17, -0.06, 0.06, 0.17)):
        s_ = 1 if j % 2 else -1; pr = res([(0, -0.38), (0.026, -0.38), (0.03, -0.3), (0.022, -0.27), (0.046, -0.2), (0.048, 0.1), (0.03, 0.14), (0.046, 0.17), (0.046, 0.38), (0, 0.38)], 0.05); la([(r, y * s_) for r, y in pr], wood(PINE, j, 1), MW, M(T(0, 0.11, z), RZ(math.pi / 2)), segs=12, edge=0xf6d49a)
    for x in (-0.25, 0.25): strap(x, 0.0, 0.155, 0.325)
    hardware(0.36, 0.0, 0.065, 2)
    done('kit_table', 0.8, tpm=50, max_size=152)
def kit_chair():
    go()                                                            # a round seat, the bent back, four legs under one strap
    la(res([(0, 0), (0.29, 0), (0.31, 0.02), (0.31, 0.05), (0.28, 0.065), (0, 0.055)], 0.03), wood(OAK, 4), MW, T(0.14, 0.0, 0), segs=34, edge=0xf0c080)
    k = mark(); tu([(-0.25, 0, -0.2), (0.1, 0, -0.235), (0.36, 0, -0.15), (0.42, 0, 0.0), (0.36, 0, 0.15), (0.1, 0, 0.235), (-0.25, 0, 0.2)], 0.026, wood(DARKW, 2), MW, edge=0xc88a4a)
    for z in (-0.11, 0.0, 0.11): tu([(-0.25, 0, z), (0.1, 0, z * 1.05), (0.4 - abs(z) * 0.4, 0, z)], 0.015, wood(DARKW, 5), MW, segs=6, edge=0xc88a4a)
    slat((-0.26, 0, 0), (0.05, 0.05, 0.46), 6, DARKW, ax=2); since(k, M(T(0.0, 0.095, 0), RZ(0.03)))
    for j, z in enumerate((-0.12, -0.04, 0.04, 0.12)): cy((-0.02 + 0.04 * (j % 2), 0.155, z), 0.03, 0.74, wood(PINE, j), MW, axis='x', segs=10, r2=0.02, edge=0xf6d49a)
    strap(0.05, 0.0, 0.185, 0.29); strap(-0.24, 0.06, 0.185, 0.2); hardware(-0.38, 0.22, 0.0, 4)
    done('kit_chair', 0.55, tpm=50, max_size=152)
def kit_bed():
    go()                                                            # two headboards, long rails, a roll of slats
    for i, (y, h) in enumerate(((0.03, 0.4), (0.09, 0.3))):
        for s in (-1, 1): slat((0, y, s * h * 0.62), (0.92, 0.05, 0.06), i * 2 + s + 3, DARKW)
        for x in (-0.38, -0.19, 0, 0.19, 0.38): slat((x, y, 0), (0.1, 0.035, h * 1.2), i * 7 + int(x * 10), OAK, ax=2)
    for z in (-0.12, 0.12): slat((0, 0.15, z), (1.0, 0.06, 0.075), 20 + int(z * 10), PINE)
    k = mark()
    for i in range(9): a = i * 0.7; r = 0.045 + 0.006 * i; bx((0, 0.23 + math.sin(a) * r, math.cos(a) * r), (0.5, 0.018, 0.045), wood(PINE, i), MW, m=None, b=0.004, edge=0xf6d49a)
    for x in (-0.16, 0.16): to((x, 0.23, 0), 0.115, 0.012, 0xe8e0d0, MC, m=RZ(math.pi / 2), nu=18, nv=4)
    for x in (-0.34, 0.34): strap(x, 0.0, 0.185, 0.285)
    done('kit_bed', 0.95, tpm=48, max_size=160)
def kit_planter():
    go()                                                            # trough boards round a sack of soil, a trowel and a seedling
    for i in range(3): slat((0, 0.03 + i * 0.056, 0.0), (0.92, 0.046, 0.42 - 0.02 * i), i, 0xa86838)
    for s in (-1, 1): slat((s * 0.4, 0.21, 0), (0.05, 0.09, 0.4), 8 + s, DARKW, ax=2)
    o = slab('s', 0.27, 0.17, 0.17, r=0.06, sq=3.4, y0=0.165, step=0.03); displace(o, lambda g, n: 0.02 * nz(g, 7, 3)); dense(o, 0.035)
    def f(g, n):
        c = tint(0x4f8a3a, g, 10, 0.14); u, v = g[:, 0] / 0.16, -g[:, 2] / 0.12; t = n[:, 1] > 0.5; c = np.where((t & (np.maximum(np.abs(u), np.abs(v)) < 1))[:, None], C(0xf0e8c8, len(g)), c)
        for m, q in art_leaf(0x3a6a2a)(u, v): c = np.where((t & m & (np.maximum(np.abs(u), np.abs(v)) < 1))[:, None], C(q, len(g)), c)
        return c
    put(o, MP, f, edge=0xb8e098)
    for x in (-0.33, 0.33): strap(x, 0.0, 0.18, 0.215, buckle=False)
    k = mark(); la(res([(0, 0), (0.05, 0), (0.07, 0.1), (0.08, 0.1), (0.08, 0.12), (0, 0.12)], 0.03), 0xc8683a, MC, segs=16, edge=0xf0a880); [leaf(0.13, 0.04, (0x4f9a34, 0x7ac04a)[i % 2], M(T(0, 0.12, 0), RY(i * 1.57), RX(-0.8 + 0.3 * (i % 2)))) for i in range(4)]; since(k, T(0.33, 0.18, 0.05))
    k = mark(); cy((-0.09, 0.02, 0), 0.02, 0.14, RED, MW, axis='x', segs=10, edge=0xf0a080); ex([(0.0, -0.03), (0.12, -0.035), (0.19, 0), (0.12, 0.035), (0.0, 0.03)][::-1], 0.012, STEEL, MS, T(0, 0.014, 0), edge=0xffffff); since(k, M(T(-0.33, 0.18, 0.0), RY(1.4)))
    done('kit_planter', 0.7, tpm=50, max_size=152)
def kit_workbench():
    go()                                                            # a slab of a top, square legs, and the vise that goes on it
    for j in range(3): slat((0, 0.05, -0.17 + j * 0.17), (1.0, 0.095, 0.162), j, OAK)
    for z in (-0.17, -0.06, 0.06, 0.17): slat((-0.08, 0.145, z), (0.72, 0.085, 0.09), 6 + int(z * 20), DARKW)
    for x in (-0.36, 0.14): strap(x, 0.0, 0.19, 0.265, 0x4a5a3a)
    k = mark(); V_ = 0x3a6a9a                                        # the vise
    bx((0, 0.05, -0.05), (0.2, 0.1, 0.16), V_, MM, b=0.015, edge=0xb8d0e8); bx((0, 0.13, -0.09), (0.24, 0.1, 0.06), V_, MM, b=0.012, edge=0xb8d0e8); bx((0, 0.13, 0.05), (0.24, 0.1, 0.055), V_, MM, b=0.012, edge=0xb8d0e8)
    for z in (-0.056, 0.018): bx((0, 0.155, z), (0.2, 0.05, 0.014), STEEL, MS, edge=0xffffff)
    cy((0, 0.08, 0.13), 0.022, 0.2, STEEL, MS, axis='z', segs=12, edge=0xffffff); cy((0, 0.08, 0.22), 0.012, 0.22, STEEL, MS, axis='x', segs=8); [ball((s * 0.11, 0.08, 0.22), 0.02, STEEL, MS, n=5) for s in (-1, 1)]
    since(k, M(T(0.4, 0.097, -0.02), RY(0.35))); hardware(-0.44, 0.0, 0.097, 6)
    done('kit_workbench', 0.95, tpm=50, max_size=160)
def build(key): globals()[key]()
