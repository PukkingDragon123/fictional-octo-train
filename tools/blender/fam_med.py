"""The medical table's crafted things (round 43, second pass): each its own object, none a box with a picture on it."""
from fam_craft import *
def go(): begin(globals())
def tag(c, col=PAPER, art=None, m=None, s=0.16):
    """a paper tag on twine, a small mark drawn on it"""
    k = mark()
    b = box('tg', (0, 0, 0), (s, s * 1.3, 0.014), bevel=0.004); dense(b, 0.016)
    def f(g, n):
        cc = tint(col, g, 20, 0.08)
        if art:
            u, v = g[:, 0] / (s / 2), g[:, 1] / (s * 0.65)
            for mm, q in art(u, v): cc = np.where((mm & (n[:, 2] > 0.5))[:, None], C(q, len(g)), cc)
        return cc
    put(b, MC, f, edge=0xfff8e0); since(k, M(T(*c), m if m is not None else np.eye(4)))

def tourniquet_improv():
    go()
    cl = lambda g, n, u, v: mixc(mixc(tint(0xd4dce0, g, 14, 0.2, 2), 0x3a6a9a, ((np.abs(v - 0.2) < 0.06) | (np.abs(v - 0.8) < 0.06)) * 0.85), 0x5a1410, smooth(0.1, 0.35, nz(g, 5, 9, 2)) * 0.8)
    def loop(t):
        a = -math.pi / 2 + t * math.tau; return (math.cos(a) * 0.4, 0.15 + 0.012 * math.sin(a * 5), -math.sin(a) * 0.27)
    ribbon(loop, 0.27, (0.02, 1, 0), 40, cl, nv=8, th=0.025, edge=0xe8eef0)
    for s, L in ((-1, 0.42), (1, 0.34)):
        ribbon(lambda t: (s * (0.05 + t * L), 0.17 * (1 - t) ** 2 + 0.02 + 0.03 * math.sin(t * 7) * t, 0.3 + 0.16 * t), lambda t: 0.17 - 0.03 * t, (0.1 * s, 0.35, 1), 14, cl, nv=6, th=0.02)
    ball((0, 0.2, 0.33), (0.12, 0.1, 0.09), lambda g, n: tint(0xdce4e4, g, 12, 0.3), MC, n=10)
    k = mark(); st = skin_tube('st', [(-0.5, 0, 0), (-0.2, 0.012, 0.01), (0.1, -0.01, 0), (0.48, 0.01, 0.01)], [0.045, 0.04, 0.043, 0.036], 2, n=20)
    put(st, MW, wood(0x9a6432, 3), edge=0xd8a868); cy((-0.51, 0, 0), 0.036, 0.01, 0xe0b878, MW, axis='x', segs=10)
    cy((0.2, 0.05, 0.01), 0.018, 0.08, 0x8a5428, MW, m=None, segs=8); since(k, M(T(0, 0.3, 0.35), RY(0.28), RZ(0.1)))
    for x in (-0.07, 0.0, 0.07): to((x, 0.29, 0.345), 0.06, 0.024, 0xc8d0d0, MC, m=RZ(math.pi / 2 + 0.12), nu=14, nv=6)
    done('tourniquet_improv', 0.15)

def rag():
    go()
    def fn(u, v):
        x, z = (u - 0.5), (v - 0.5) * 0.86; r = math.hypot(x, z); a = math.atan2(z, x)
        f = math.sin(a * 5 + 1.0) * 0.5 + math.sin(a * 3 + 2.0) * 0.5
        y = 0.4 * math.exp(-(r / 0.17) ** 2) + 0.13 * f * f * smooth(0.02, 0.35, r) + 0.02
        q = 0.88 + 0.12 * f
        return (x * q + 0.05 * math.sin(z * 6) + 0.05 * math.exp(-(r / 0.1) ** 2), y, z * q)
    def col(g, n, u, v):
        c = tint(0xe6dfca, g, 16, 0.14, 1)
        for w, wd in ((0.12, 0.03), (0.2, 0.012), (0.88, 0.03), (0.8, 0.012)): c = mixc(c, 0xb03426, ((np.abs(u - w) < wd) | (np.abs(v - w) < wd)) * 0.8)
        return mixc(c, 0x5a4a30, smooth(0.12, 0.5, nz(g, 4, 6, 2)) * 0.6)
    sheet(fn, 40, 36, col, 0.018, edge=0xf8f4e4)
    done('rag', 0.17)

def suture_needle():
    go()
    sheet(lambda u, v: ((u - 0.5) * 1.0, 0.012 + 0.03 * math.sin(u * 9) * (abs(v - 0.5) * 2) ** 3 + (0.16 * max(0, u + v - 1.72) / 0.28), (v - 0.5) * 0.72 - 0.2 * max(0, u + v - 1.72)), 26, 20,
          lambda g, n, u, v: mixc(tint(0x3f8f9a, g, 12, 0.16), 0x7ccad0, ((np.abs(u - 0.06) < 0.02) | (np.abs(v - 0.07) < 0.03) | (np.abs(u - 0.94) < 0.02) | (np.abs(v - 0.93) < 0.03)) * 0.8), 0.014, edge=0xa8e0e0)
    k = mark()                                                       # the needle driver
    for s in (-1, 1):
        to((-0.36, 0.06, s * 0.085), 0.075, 0.017, STEEL, MS, nu=18, nv=6, edge=0xf0f6fa)
        tu([(-0.29, 0.06, s * 0.075), (-0.05, 0.06 + s * 0.012, s * 0.03), (0.12, 0.062 + s * 0.01, -s * 0.012)], 0.02, STEEL, MS, edge=0xf0f6fa)
        bx((0.23, 0.062, -s * 0.014), (0.24, 0.03, 0.026), 0xb8c0c8, MS, edge=0xf0f6fa)
    cy((0.11, 0.075, 0), 0.026, 0.04, BRASS, MS); since(k, M(T(0.0, 0, 0.08), RY(0.3)))
    arc = [(0.31 + math.cos(a) * 0.15, 0.045 + 0.02 * math.sin(a), 0.0 - math.sin(a) * 0.15) for a in np.linspace(-0.6, 2.7, 9)]
    tu(arc, 0.015, 0xd8e0e6, MS, edge=0xffffff)
    x0, y0, z0 = arc[-1]
    tu([(x0, y0, z0), (0.08, 0.04, -0.12), (-0.08, 0.035, -0.26), (-0.24, 0.035, -0.16), (-0.16, 0.035, -0.06), (0.0, 0.035, -0.16), (0.12, 0.035, -0.28)], 0.011, 0x181420, MC)
    bx((-0.32, 0.05, -0.2), (0.2, 0.05, 0.15), 0xf0e8d0, MC, b=0.01, edge=0xffffff)
    for i in range(5): bx((-0.38 + i * 0.03, 0.05, -0.2), (0.018, 0.062, 0.1), 0x241c30, MC, b=0.004)
    done('suture_needle', 0.12)

def splint():
    go()
    for z in (-0.12, 0.12): bx((0, 0.05, z), (1.0, 0.05, 0.13), wood(PINE, 3 + (z > 0)), MW, b=0.02, edge=0xf6d49a, d=0.04)
    for z in (-0.12, 0.12): bx((0, 0.085, z), (0.9, 0.03, 0.11), 0xe8e2d0, MC, b=0.01, d=0.05)
    for i, x in enumerate((-0.34, 0.0, 0.34)):
        b = box('b', (x, 0.07, 0), (0.13, 0.13, 0.43), bevel=0.04, segs=3); dense(b, 0.025)
        put(b, MC, lambda g, n, x=x: mixc(tint(0xd8c294, g, 16, 0.18, i), 0x9a7c48, (np.abs(((g[:, 0] - x) / 0.13 * 4) % 1 - 0.5) < 0.12) * 0.6), edge=0xf4e8c4)
        ball((x, 0.15, 0.06), (0.045, 0.03, 0.04), 0xc4aa74, MC, n=6)
        for s in (-1, 1): ribbon(lambda t: (x + s * 0.12 * t, 0.15 - 0.06 * t * t, 0.07 + 0.13 * t), 0.045, (1, 0, -0.6 * s), 7, 0xd8c294, nv=3, th=0.012)
    done('splint', 0.36, tpm=50, max_size=144)

def alcohol_wipes():
    go()
    b = tray('bx', 0.36, 0.22, 0.42, wall=0.02, floor=0.02, r=0.012, sq=30, step=0.05); dense(b, 0.05)
    put(b, MP, lambda g, n: np.where((np.abs(g[:, 1] - 0.13) < 0.06)[:, None], C(0xf0ece0, len(g)), np.where(((g[:, 1] > 0.24) & (g[:, 1] < 0.36) & (((g[:, 0] / 0.05) ** 2 + ((g[:, 1] - 0.29) / 0.06) ** 2) < 1.0) & (n[:, 2] > 0.5))[:, None], C(0xe8f4ff, len(g)), tint(0x2468a8, g, 10, 0.12))), edge=0x9cc8f0)
    k = mark(); bx((0, 0.11, 0), (0.7, 0.24, 0.018), 0x2468a8, MP, edge=0x9cc8f0, b=0.006); bx((0, 0.11, 0.012), (0.5, 0.05, 0.006), 0xf0ece0, MC); since(k, M(T(0, 0.41, -0.215), RX(-0.5)))
    for i in range(5):
        k = mark(); z = -0.15 + i * 0.07
        bx((0, 0.18, 0), (0.56, 0.36, 0.03), 0xdce6ea, MS, b=0.012, edge=0xffffff); bx((0, 0.22, 0.017), (0.44, 0.08, 0.006), 0x3a86c8, MC); bx((0, 0.345, 0.0), (0.57, 0.02, 0.036), 0xa8b8c0, MS)
        since(k, M(T(0.02 * (-1) ** i, 0.12 + 0.03 * (i % 3), z), RZ(0.06 * (i % 3 - 1)), RX(0.1)))
    k = mark()                                                      # one torn open in front, its wipe pulled out
    bx((0, 0.02, 0), (0.34, 0.03, 0.26), 0xdce6ea, MS, b=0.012, edge=0xffffff); bx((-0.03, 0.037, 0), (0.18, 0.006, 0.2), 0x3a86c8, MC)
    for i in range(6): bx((0.17, 0.02, -0.11 + i * 0.044), (0.03, 0.028, 0.03), 0xc0ccd2, MS, m=RZ(0.0), b=0.004)
    sheet(lambda u, v: (0.1 + u * 0.32, 0.035 + 0.05 * math.sin(u * 8) * u + 0.01, (v - 0.5) * 0.24 * (1 + 0.2 * u)), 14, 8, 0xf6f6f0, 0.018)
    since(k, M(T(-0.1, 0, 0.42), RY(0.25)))
    done('alcohol_wipes', 0.12)

def poultice():
    go()
    def fn(u, v):
        x, z = (u - 0.5) * 1.25, (v - 0.5) * 1.25; r = max(abs(x), abs(z)); q = math.hypot(x, z); a = math.atan2(z, x)
        s = min(1.0, 0.36 / max(q, 1e-3)); rr = q * (s ** 0.55 if q > 0.36 else 1)
        y = 0.02 + 0.34 * smooth(0.25, 0.62, q) + 0.03 * math.sin(a * 9) * smooth(0.3, 0.5, q)
        rr *= 1 + 0.07 * math.sin(a * 9 + 1) * smooth(0.25, 0.5, q)
        return (math.cos(a) * rr, y, math.sin(a) * rr)
    def col(g, n, u, v):
        c = tint(0xf6dcA0, g, 14, 0.14, 4); r = np.hypot(g[:, 0], g[:, 2])
        c = mixc(c, 0x9a8458, ((np.sin(u * 150) > 0.6) | (np.sin(v * 150) > 0.6)) * 0.2)
        return mixc(c, 0x5e7a2e, smooth(0.36, 0.16, r) * 0.8 + smooth(0.25, 0.5, nz(g, 6, 3)) * 0.3)
    sheet(fn, 34, 34, col, 0.02, edge=0xf6ecd0)
    mound((0, 0.12, 0), 0.31, 0.17, (0x35561c, 0x7aa038, 0xa8c454), 3, 16, 0.045)
    for i, (a, L, t, c) in enumerate(((0.4, 0.4, 0.5, 0x5e9a34), (2.2, 0.36, 0.65, 0x4a8230), (3.7, 0.42, 0.45, 0x6aa83c), (5.2, 0.34, 0.8, 0x3f7a30), (1.3, 0.3, 0.9, 0x86b84a))):
        leaf(L, 0.085, c, M(T(math.cos(a) * 0.06, 0.24, math.sin(a) * 0.06), RY(a), RX(-t)), curl=0.2)
    for x, z in ((0.1, 0.12), (-0.14, 0.1), (0.02, -0.13)): ball((x, 0.27, z), 0.035, 0xc03a2c, MS, n=6)
    ring_rope((0, 0.1, 0), 0.4, 0.022)
    done('poultice', 0.105)

def glow_jar():
    go()
    pr = res([(0, 0), (0.29, 0), (0.33, 0.04), (0.33, 0.62), (0.29, 0.7), (0.25, 0.73), (0.25, 0.8)], 0.035)
    def f(g, n):
        y = g[:, 1] + 0.03 * np.sin(ang(g) * 3); c = hexmix(0x3ce8b8, 0xd0ffec, smooth(-0.3, 0.5, nz(g * [1, 1.6, 1], 6, 4, 2)))
        c = mixc(c, 0xf0ffd8, smooth(0.35, 0.5, nz(g, 24, 9))); c = np.where((y > 0.5)[:, None], tint(0xb0dcd0, g, 9, 0.1), c)
        c = mixc(c, 0xe8fff0, (np.abs(y - 0.5) < 0.022) * 1.0)
        a = ang(g); return mixc(c, 0xffffff, 0.6 * smooth(0.1, 0.03, np.abs(a - 0.8)) * (g[:, 1] > 0.06))
    la(pr, f, MP, segs=32, lo=0.86, hi=0.2)
    la(res([(0.0, 0.78), (0.29, 0.78), (0.3, 0.8), (0.3, 0.9), (0.27, 0.93), (0, 0.93)], 0.03), lambda g, n: mixc(tint(0x9aa4a8, g, 12, 0.2), 0x4a5458, (np.sin(ang(g) * 30) > 0.5) * (np.abs(n[:, 1]) < 0.5) * 0.5), MM, segs=30, edge=0xe8f0f0)
    for i in range(5): a = i * 1.257; cy((math.cos(a) * 0.13, 0.935, math.sin(a) * 0.13), 0.022, 0.008, 0x9cffd0, MP, segs=8)
    tu([(0.3, 0.76, 0), (0.42, 0.86, 0.02), (0.3, 1.1, 0.04), (0, 1.2, 0.05), (-0.3, 1.1, 0.04), (-0.42, 0.86, 0.02), (-0.3, 0.76, 0)], 0.018, IRON, MM, edge=0xc0c8d0)
    cy((0, 1.2, 0.05), 0.04, 0.24, OAK, MW, axis='x', edge=0xe8b070); ring_rope((0, 0.75, 0), 0.275, 0.02)
    done('glow_jar', 0.13)

def silk_bandage():
    go()
    silk = lambda g, n, u=None, v=None: mixc(mixc(tint(0xe8e0ec, g, 9, 0.12, 3), 0xb098d0, smooth(0.0, 0.5, np.sin(g[:, 0] * 11 + g[:, 2] * 4)) * 0.35), 0xfff4e0, smooth(0.6, 1, n[:, 1]) * 0.3)
    roll((-0.2, 0.23, 0), 0.23, 0.42, 0xe4dcec, 0x9a84b8, 'z', 6, stripe=(0xb8a0d8, 0.4, 0.035))
    ribbon(lambda t: (-0.2 + t * 0.75, 0.018 + 0.1 * math.sin(t * 9.5) ** 2 * (1 - 0.3 * t), 0.02 * math.sin(t * 5)), 0.42, (0, 0, 1), 40, lambda g, n, u, v: np.where((np.abs(np.abs(v - 0.5) - 0.4) < 0.035)[:, None], C(0xb8a0d8, len(g)), silk(g, n)), nv=12, th=0.016, edge=0xffffff)
    k = mark(); ball((0, 0, 0), (0.15, 0.085, 0.085), lambda g, n: mixc(tint(0xf4ecd4, g, 14, 0.1), 0xc8b48c, (np.sin(g[:, 0] * 60 + g[:, 1] * 40) > 0.55) * 0.5), MC, n=12); since(k, M(T(0.42, 0.085, 0.34), RY(0.5)))
    ribbon(lambda t: (0.36 - 0.42 * t, 0.08 * (1 - t) + 0.015, 0.33 - 0.05 * math.sin(t * 6)), 0.012, (0, 0.3, 1), 14, 0xfff8e8, nv=2, th=0.01)
    done('silk_bandage', 0.12)

def tincture_bluecap():
    go()
    pr = res([(0, 0), (0.2, 0), (0.3, 0.08), (0.34, 0.2), (0.3, 0.34), (0.18, 0.44), (0.12, 0.47), (0.12, 0.54)], 0.025)
    la(pr, lambda g, n: label(glass(0x1e58b0, g, n, 0.7), g, 0.09, 0.32, 0.72, PAPER, art_mush(0x2a7ad0), 0xb89a5a), MP, segs=44, lo=0.85, hi=0.2)
    la(res([(0, 0.52), (0.14, 0.52), (0.15, 0.54), (0.15, 0.62), (0.1, 0.64), (0, 0.64)]), 0xe8e4d8, MP, segs=20, edge=0xffffff)
    la(res([(0, 0.63), (0.08, 0.63), (0.085, 0.7), (0.115, 0.76), (0.11, 0.86), (0.07, 0.93), (0, 0.95)]), 0x2a2630, MC, segs=18, edge=0x7a7488)
    ring_rope((0, 0.49, 0), 0.13, 0.016)
    k = mark(); cy((0, 0.08, 0), 0.026, 0.16, 0xf0e4cc, MC, segs=10); la(res([(0, 0.14), (0.1, 0.13), (0.12, 0.16), (0.09, 0.23), (0.03, 0.27), (0, 0.27)]), lambda g, n: mixc(tint(0x2f86e0, g, 14, 0.2), 0xd8f0ff, smooth(0.35, 0.45, nz(g, 28, 2))), MP, segs=16); since(k, M(T(0.38, 0, 0.2), RZ(-0.2)))
    done('tincture_bluecap', 0.095)

def tincture_hush():
    go()
    pr = res([(0, 0), (0.27, 0), (0.29, 0.03), (0.25, 0.14), (0.09, 0.62), (0.075, 0.7), (0.075, 0.8), (0.1, 0.81), (0.1, 0.84), (0.06, 0.845)], 0.025)
    def f(g, n):
        c = glass(0xd4cce4, g, n, 0.8); fl = g[:, 1] < 0.4; c = np.where(fl[:, None], glass(0x7a52b8, g, n, 0.7), c); c = mixc(c, 0xcfa8f8, (np.abs(g[:, 1] - 0.4) < 0.014) * 1.0)
        return label(c, g, 0.08, 0.3, 0.75, 0xf0ead8, art_moon(0x4a2a7a), 0x8a6ab0)
    la(pr, f, MP, segs=44, lo=0.85, hi=0.2)
    cy((0, 0.89, 0), 0.066, 0.12, 0xb8854c, MC, segs=16, edge=0xe0b888)
    la(res([(0.085, 0.8), (0.108, 0.83), (0.09, 0.9), (0.078, 0.965), (0, 0.98)]), 0x6a2a8a, MP, segs=18, edge=0xb878d8)
    for a, L in ((0.4, 0.12), (1.9, 0.07), (-0.9, 0.09), (3.2, 0.1)): ball((math.sin(a) * 0.1, 0.8 - L / 2, math.cos(a) * 0.1), (0.022, L * 0.62, 0.022), 0x6a2a8a, MP, n=6)
    for s in (-1, 0, 1):                                              # a sprig tied at the neck
        tu([(0.06, 0.62, 0.1), (0.12 + s * 0.05, 0.42, 0.18 + 0.02 * s), (0.15 + s * 0.1, 0.24, 0.24)], 0.009, 0x5a8a3a, MC, segs=5)
        for i in range(4): ball((0.135 + s * (0.06 + i * 0.012), 0.36 - i * 0.045, 0.2 + i * 0.013), 0.021, 0x9a6ad0, MC, n=4)
    ring_rope((0, 0.66, 0), 0.09, 0.017)
    done('tincture_hush', 0.115)

def herb_salve():
    go()
    def tin(col, g, n): return mixc(tint(col, g, 12, 0.16), 0xffffff, 0.35 * smooth(0.1, 0.02, np.abs(ang(g) - 0.6)))
    la(res([(0, 0), (0.42, 0), (0.44, 0.02), (0.44, 0.2), (0.43, 0.22), (0.4, 0.22), (0.4, 0.17), (0, 0.17)], 0.03), lambda g, n: np.where(((np.abs(n[:, 1]) < 0.5) & (g[:, 1] > 0.05) & (g[:, 1] < 0.16))[:, None], tint(0x3f8a5a, g, 12, 0.14), tin(0xb0b8b4, g, n)), MS, segs=40, edge=0xf0f6f0)
    o = la(res([(0, 0.2), (0.2, 0.19), (0.3, 0.185), (0.395, 0.16)], 0.02), lambda g, n: mixc(tint(0x9cd8a8, g, 10, 0.12), 0x5aa878, (np.abs(np.hypot(g[:, 0] - 0.05, g[:, 2] + 0.35) - 0.42) < 0.05) * 0.85), MP, segs=40, lo=0.8, hi=0.25)
    k = mark(); la(res([(0, 0), (0.44, 0), (0.46, 0.02), (0.46, 0.1), (0.44, 0.1), (0.44, 0.03), (0, 0.03)], 0.03), lambda g, n: np.where(((n[:, 1] < -0.5) & (np.hypot(g[:, 0], g[:, 2]) < 0.36))[:, None], np.where((np.abs(g[:, 0]) < 0.16 * np.sqrt(np.clip(1 - (g[:, 2] / 0.27) ** 2, 0, 1)))[:, None], C(0xe8f4d8, len(g)), tint(0x3f8a5a, g, 12, 0.14)), tin(0xb0b8b4, g, n)), MS, segs=40, edge=0xf0f6f0)
    since(k, M(T(0.06, 0.34, -0.42), RX(-math.pi / 2 - 0.32)))
    for a, L, x, z in ((0.5, 0.3, -0.26, 0.05), (-0.7, 0.26, -0.24, 0.06), (1.7, 0.24, -0.26, 0.04)): leaf(L, 0.07, 0x3f9a48, M(T(x, 0.2, z), RY(a), RX(-0.35)), curl=0.25)
    done('herb_salve', 0.085)

def honey_salve():
    go()
    hon = lambda g, n: mixc(tint(0xf0a018, g, 9, 0.16), 0xffe890, smooth(0.65, 1.0, n[:, 1]) * 0.5)
    pr = [(0, 0), (0.25, 0)]
    for i in range(5): y = 0.02 + i * 0.09; r = (0.3, 0.36, 0.37, 0.34, 0.29)[i]; pr += [(r - 0.025, y), (r, y + 0.03), (r, y + 0.06), (r - 0.025, y + 0.085)]
    pr += [(0.3, 0.5), (0.3, 0.54), (0.25, 0.54), (0.24, 0.48), (0, 0.48)]
    la(res(pr, 0.03), lambda g, n: tint(0xc87a3c, g, 12, 0.22), MC, segs=30, edge=0xf0b070)
    la(res([(0, 0.55), (0.12, 0.54), (0.245, 0.51)], 0.03), hon, MP, segs=26)
    for a, L in ((0.3, 0.26), (1.0, 0.14), (-0.5, 0.18)): ball((math.sin(a) * 0.335, 0.52 - L / 2, math.cos(a) * 0.335), (0.04, L * 0.62, 0.035), hon, MP, n=8)
    ball((math.sin(0.25) * 0.28, 0.54, math.cos(0.25) * 0.28), (0.2, 0.03, 0.05), hon, MP, m=None, n=8)
    k = mark(); cy((0, 0.42, 0), 0.026, 0.5, OAK, MW, segs=10, edge=0xe8b878)
    for i in range(5): la([(0, 0), (0.07, 0.005), (0.085, 0.02), (0.07, 0.035), (0, 0.04)], hon if i < 2 else 0xc08a4c, MW, T(0, 0.04 + i * 0.045, 0), segs=14)
    since(k, M(T(-0.08, 0.42, 0.0), RZ(0.42), RX(-0.15)))
    k = mark()                                                      # a broken piece of comb
    for i, (x, z) in enumerate(((0, 0), (0.12, 0), (0.06, 0.104), (-0.06, 0.104), (-0.12, 0), (0.18, 0.104))):
        hexr = [(math.cos(a) * 0.066, math.sin(a) * 0.066) for a in np.arange(6) * math.pi / 3 + math.pi / 6]
        ex([(x + p, z + q) for p, q in hexr], 0.1, 0xe8b040, MC, b=0.012, edge=0xfff0b0); cy((x, 0.092, z), 0.04, 0.03, 0xb86a10 if i % 3 else 0xffd860, MP, segs=6)
    g0 = min(get_co(o)[:, 1].min() for o in F.P['main'][k:]); since(k, M(T(0.36, -g0 + 0.0, 0.32), RY(0.3)))
    done('honey_salve', 0.095)

def royal_tonic():
    go()
    pearl = lambda g: mixc(mixc(tint(0xe8e0e8, g, 5, 0.06), 0xe8a8c8, smooth(0.0, 0.5, np.sin(g[:, 1] * 16 + g[:, 0] * 9)) * 0.45), 0xa8d8e8, smooth(0.1, 0.6, np.sin(g[:, 1] * 13 - g[:, 0] * 12 + 2)) * 0.4)
    ob = lathe('b', res([(0, 0.06), (0.16, 0.06), (0.27, 0.14), (0.31, 0.26), (0.27, 0.38), (0.13, 0.48), (0.085, 0.52), (0.085, 0.64)], 0.025), 48)
    def ribs(g, n): a = np.arctan2(g[:, 0], g[:, 2]); return -0.022 * (0.5 - 0.5 * np.cos(a * 10)) * smooth(0.08, 0.16, g[:, 1]) * smooth(0.46, 0.36, g[:, 1])
    displace(ob, ribs)
    put(ob, MP, lambda g, n: mixc(mixc(pearl(g), 0xffffff, 0.7 * smooth(0.12, 0.03, np.abs(ang(g) - 0.75))), 0x7a4a7a, 0.35 * smooth(0.7, 1, 0.5 - 0.5 * np.cos(ang(g) * 10))), lo=0.85, hi=0.2)
    for y, r in ((0.265, 0.315), (0.5, 0.115), (0.62, 0.1)): to((0, y, 0), r, 0.018, BRASS, MS, nu=34, nv=6, edge=0xffe8a0)
    la(res([(0, 0), (0.22, 0), (0.24, 0.025), (0.17, 0.05), (0.17, 0.08), (0, 0.08)]), BRASS, MS, segs=28, edge=0xffe8a0)
    la(res([(0, 0.64), (0.11, 0.64), (0.12, 0.68), (0.1, 0.7), (0, 0.7)]), BRASS, MS, segs=20, edge=0xffe8a0)      # the crown
    for i in range(5):
        a = i * math.tau / 5 + 0.3; c, s_ = math.cos(a), math.sin(a)
        tu([(c * 0.1, 0.7, s_ * 0.1), (c * 0.15, 0.78, s_ * 0.15), (c * 0.1, 0.87, s_ * 0.1), (0, 0.9, 0)], 0.017, BRASS, MS, segs=6, edge=0xffe8a0); ball((c * 0.15, 0.79, s_ * 0.15), 0.028, 0xf4ecf4, MS, n=5)
    ball((0, 0.82, 0), 0.075, 0xb02a4a, MS, n=8); ball((0, 0.95, 0), 0.036, 0xf4ecf4, MS, n=6)
    ball((0, 0.265, 0.325), (0.06, 0.07, 0.03), 0xb02a4a, MS, n=8); to((0, 0.265, 0.325), 0.065, 0.014, BRASS, MS, m=RX(math.pi / 2), nu=16, nv=5)
    done('royal_tonic', 0.105)

def _fly(k0=1.0): return [(x * k0, z * k0) for x, z in ((-0.2, -0.07), (-0.09, -0.07), (-0.03, -0.022), (0.03, -0.022), (0.09, -0.07), (0.2, -0.07), (0.2, 0.07), (0.09, 0.07), (0.03, 0.022), (-0.03, 0.022), (-0.09, 0.07), (-0.2, 0.07))]
def butterfly_strips():
    go()
    sheet(lambda u, v: ((u - 0.5) * 0.8, 0.02 + 0.3 * smooth(0.62, 1.0, u) ** 1.6, (v - 0.5) * 0.72), 26, 18, lambda g, n, u, v: np.where((u > 0.78)[:, None], np.where(((np.abs(v - 0.5) < 0.28) & (np.abs(u - 0.89) < 0.035))[:, None], C(0xf4f0e0, len(g)), tint(0x2f6fb4, g, 12, 0.1)), tint(0xf0ead6, g, 14, 0.1)), 0.022, edge=0xffffff)
    for i in range(3):
        k = mark(); ex(_fly(), 0.026, 0xe0a878, MC, b=0.008, edge=0xffdcb8); bx((0, 0.0, 0), (0.05, 0.034, 0.04), 0xf4ece0, MC, b=0.006)
        lo = min(get_co(q)[:, 1].min() for q in F.P['main'][k:]); since(k, M(T(-0.12, 0.034 - lo, -0.22 + i * 0.215), RY(0.04 * (i - 1))))
    # one peeled off, curling on its own backing
    k = mark(); ob = extrude('fl', _fly(1.25), 0.03, None, bevel=0.0); dense(ob, 0.025)
    lo = get_co(ob)[:, 1].min(); xform(ob, T(0, -lo, 0)); warp(ob, lambda g: np.stack([np.sin(g[:, 0] * 3.0) / 3.0, g[:, 1] + 0.12 + (1 - np.cos(g[:, 0] * 3.0)) / -3.0, g[:, 2]], 1))
    put(ob, MC, lambda g, n: np.where((np.abs(g[:, 0]) < 0.05)[:, None], C(0xf4ece0, len(g)), tint(0xe0a878, g, 20, 0.14)), edge=0xffdcb8); since(k, M(T(0.42, 0.0, 0.34), RY(0.7)))
    done('butterfly_strips', 0.11)

def hemostatic_gauze():
    go()
    p = pillow('p', 0.32, 0.27, 0.07, 30, 28, crinkle=0.01); xform(p, T(-0.18, 0, 0))
    put(p, MP, lambda g, n: np.where((((np.abs((g[:, 0] + 0.2) / 0.075) + np.abs(g[:, 2] / 0.12)) < 1) & (n[:, 1] > 0.2))[:, None], C(0xd03a2c, len(g)), np.where(((np.abs(g[:, 0] + 0.42) < 0.035) & (n[:, 1] > 0))[:, None], C(0xd8c060, len(g)), tint(0x56663a, g, 9, 0.2))), edge=0x9aa870)
    for i in range(7):                                              # the torn mouth
        z = -0.24 + i * 0.08; bx((0.14 + 0.02 * (i % 2), 0.07 + 0.03 * (i % 3 - 1), z), (0.07 + 0.03 * (i % 2), 0.02, 0.075), 0xb8b49a, MS, m=None, b=0.006)
    n = 9
    def zig(t):
        k = t * n; i = int(min(n - 1, k)); f = k - i; a, b = (0.03, 0.27) if i % 2 == 0 else (0.27, 0.03)
        return (0.16 + (i + f) * 0.05, a + (b - a) * smooth(0, 1, f), 0.0)
    ribbon(zig, 0.38, (0, 0, 1), 64, lambda g, nn, u, v: mixc(mixc(tint(0xf2eee2, g, 16, 0.08), 0xb8b09c, ((np.sin(v * 70) > 0.5) | (np.sin(u * 260) > 0.6)) * 0.35), 0xd08a6a, (np.abs(v - 0.5) < 0.05) * 0.8), nv=10, th=0.016, edge=0xffffff)
    ribbon(lambda t: (0.6 + 0.2 * t, 0.03 + 0.05 * math.sin(t * 4), 0.05 * t), 0.38, (0.1, 0, 1), 10, 0xf2eee2, nv=6, th=0.016)
    done('hemostatic_gauze', 0.14)

def cold_pack():
    go()
    p = pillow('p', 0.46, 0.3, 0.12, 40, 34, crinkle=0.02)
    fl = lambda g: sum(((np.abs(g[:, 2] * math.cos(a) - g[:, 0] * math.sin(a)) < 0.02) & (np.hypot(g[:, 0], g[:, 2]) < 0.17)) for a in (0, math.pi / 3, -math.pi / 3)) > 0
    put(p, MP, lambda g, n: np.where((fl(g) & (n[:, 1] > 0.3))[:, None], C(0xf8ffff, len(g)), mixc(mixc(tint(0x3f9ad8, g, 6, 0.25, 4), 0xa8e8ff, smooth(0.1, 0.4, nz(g, 9, 3, 2)) * 0.8), 0xf0ffff, smooth(0.26, 0.3, np.abs(g[:, 2])) * 0.6)), edge=0xe8ffff)
    s = seal_strips('s', 0.46, 0.3, 0.12, w=0.07, pitch=0.035); put(s, MP, 0x2a68a8, edge=0xc8f0ff)
    rnd = random.Random(4)
    for i in range(16):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(0.28, 0.46); q = rnd.uniform(0.025, 0.05); x, z = math.cos(a) * r, math.sin(a) * r * 0.62
        bx((x, 0.225 - 0.12 * (abs(x) / 0.5) ** 4 - 0.08 * (abs(z) / 0.3) ** 4, z), (q * 1.4, q, q), 0xe8fbff, MS, m=None, b=0.008, edge=0xffffff)
    done('cold_pack', 0.165)

def smelling_salts():
    go()
    k = mark(); ob = lathe('f', [(0, 0), (0.2, 0), (0.3, 0.1), (0.3, 0.2), (0.24, 0.3), (0.3, 0.4), (0.22, 0.52), (0.13, 0.56), (0.13, 0.62)], 8); dense(ob, 0.05)
    put(ob, MS, lambda g, n: mixc(mixc(mixc(tint(0x6ab0b8, g, 8, 0.14), 0xe8fcff, smooth(0.0, 0.8, np.sin(ang(g) * 4 + g[:, 1] * 9)) * 0.7), 0xf8f8f4, (g[:, 1] < 0.24) * 0.55), 0x1c4a58, smooth(0.6, 1, -np.sin(ang(g) * 4 + g[:, 1] * 9)) * 0.4), sharp=0.4, edge=0xffffff)
    since(k, RY(math.pi / 8))
    cy((0, 0.62, 0), 0.15, 0.07, BRASS, MS, segs=20, edge=0xffe8a0); cy((0, 0.66, 0), 0.1, 0.01, 0xf4f4ec, MC, segs=14); crumbs((0, 0.65, 0), 0.08, 9, (0xffffff, 0xe0ecf0), (0.018, 0.034), 3)
    k = mark(); la(res([(0, 0.14), (0.05, 0.135), (0.12, 0.09), (0.15, 0.03), (0.15, 0), (0.12, 0), (0.11, 0.06), (0, 0.1)]), BRASS, MS, segs=20, edge=0xffe8a0); ball((0, 0.16, 0), 0.03, 0xffe8a0, MS, n=5); since(k, M(T(-0.16, 0.7, -0.02), RZ(1.75)))
    cy((-0.15, 0.655, 0), 0.025, 0.12, BRASS, MS, axis='z', segs=8)
    for i in range(11): t = i / 10; to((0.17 + 0.2 * math.sin(t * 2.6), 0.6 - 0.58 * t, 0.06 + 0.16 * t), 0.03, 0.009, BRASS, MS, m=M(RY(i * 1.57), RX(1.2)), nu=10, nv=4)
    crumbs((-0.02, 0, 0.36), 0.14, 10, (0xffffff, 0xd8e8f0), (0.016, 0.035), 6)
    done('smelling_salts', 0.09)

def cough_syrup():
    go()
    b = slathe('b', 0.24, 0.13, [(0.4, 0, 0), (0.9, 0, 0), (1, 0, 0.03)] + [(1, 0, y) for y in np.linspace(0.06, 0.52, 14)] + [(0.94, 0, 0.57), (0.75, 0.0, 0.63), (0.5, 0, 0.67), (0.42, 0, 0.69), (0.42, 0, 0.76)], 2.6, 60)
    def f(g, n):
        c = mixc(mixc(tint(0xb05a14, g, 7, 0.16), 0xffb050, 0.6 * smooth(0.035, 0.01, np.abs(g[:, 0] - 0.18))), 0x4a1c08, smooth(0.7, 1, np.abs(n[:, 0])) * 0.5)
        lab = (n[:, 2] > 0.35) & (g[:, 1] > 0.1) & (g[:, 1] < 0.5) & (np.abs(g[:, 0]) < 0.2); u, v = g[:, 0] / 0.2, (g[:, 1] - 0.3) / 0.2
        c = np.where(lab[:, None], C(0xf2ead4, len(g)), c); c = np.where((lab & (v > 0.5))[:, None], C(0x7a3a9a, len(g)), c)
        c = np.where((lab & (((u / 0.42) ** 2 + ((v - 0.05) / 0.3) ** 2) < 1))[:, None], C(0xc0366a, len(g)), c); return np.where((lab & (np.abs(v + 0.6) < 0.09) & (np.abs(u) < 0.7))[:, None], C(0x5a3a5a, len(g)), c)
    dense(b, 0.025); put(b, MP, f, lo=0.85, hi=0.2)
    la(res([(0, 0.74), (0.13, 0.74), (0.13, 0.86), (0, 0.86)]), lambda g, n: tint(0xf0ece0, g, 9, 0.05) * (0.82 + 0.18 * (np.sin(ang(g) * 16) > 0))[:, None], MP, segs=32, edge=0xffffff)
    la(res([(0.15, 0.8), (0.17, 0.81), (0.14, 1.0), (0, 1.0), (0, 0.98), (0.12, 0.98)]), lambda g, n: mixc(tint(0xc8e0e8, g, 9, 0.06), 0x4a7a98, (np.abs((g[:, 1] * 22) % 1 - 0.5) < 0.14) * 0.6), MP, segs=24, edge=0xffffff)
    k = mark(); tu([(-0.5, 0.04, 0), (-0.2, 0.035, 0), (0.0, 0.05, 0), (0.07, 0.045, 0)], 0.02, STEEL, MS, edge=0xffffff); ball((0.17, 0.05, 0), (0.13, 0.035, 0.085), 0xb8c0c8, MS, n=10); ball((0.17, 0.068, 0), (0.105, 0.03, 0.066), 0x7a1c4a, MP, n=8); since(k, M(T(0.12, 0, 0.27), RY(-0.12)))
    done('cough_syrup', 0.145)

def iron_tonic():
    go()
    b = slathe('b', 0.17, 0.17, [(0.4, 0, 0), (0.95, 0, 0), (1, 0, 0.025)] + [(1, 0, y) for y in np.linspace(0.05, 0.52, 14)] + [(0.9, 0, 0.57), (0.55, 0, 0.62), (0.4, 0, 0.66), (0.38, 0, 0.8)], 7, 60)
    def f(g, n):
        c = mixc(mixc(tint(0x8a1420, g, 7, 0.2), 0xff6a5a, 0.7 * smooth(0.03, 0.01, np.abs(g[:, 0] - 0.125))), 0x380810, smooth(0.8, 1, np.abs(n[:, 0])) * 0.35)
        lab = (np.maximum(np.abs(n[:, 2]), 0) > 0.7) & (g[:, 2] > 0) & (g[:, 1] > 0.1) & (g[:, 1] < 0.46) & (np.abs(g[:, 0]) < 0.14); u, v = g[:, 0] / 0.14, (g[:, 1] - 0.28) / 0.18
        c = np.where(lab[:, None], C(0xe8dcb8, len(g)), c)
        for m, q in art_anvil(0x2a2422)(u, v): c = np.where((lab & m)[:, None], C(q, len(g)), c)
        return np.where((lab & (np.maximum(np.abs(u), np.abs(v)) > 0.84))[:, None], C(0x8a2a22, len(g)), c)
    dense(b, 0.025); put(b, MP, f, lo=0.85, hi=0.2)
    la(res([(0.075, 0.68), (0.095, 0.7), (0.1, 0.76), (0.105, 0.84), (0.095, 0.88), (0, 0.89)]), 0xc02a22, MP, segs=18, edge=0xff8a70)
    for a, L in ((0.5, 0.2), (1.7, 0.1), (-0.8, 0.14), (3.0, 0.12)): ball((math.sin(a) * 0.085, 0.72 - L / 2, math.cos(a) * 0.085), (0.024, L * 0.6, 0.022), 0xc02a22, MP, n=6)
    k = mark(); cy((0, 0, 0), 0.075, 0.03, 0xc02a22, MP, axis='z', segs=16, edge=0xff8a70); to((0, 0, 0.014), 0.045, 0.01, 0x8a1a16, MP, m=RX(math.pi / 2), nu=14, nv=4); since(k, M(T(0.0, 0.565, 0.125), RX(-0.7)))
    for i, (x, z, a) in enumerate(((0.27, 0.16, 0.5), (0.3, 0.06, 1.5), (0.22, 0.25, -0.3))):
        k = mark(); cy((0, 0.02, 0), 0.016, 0.2, 0x5a6068, MM, axis='x', segs=8, edge=0xc0c8d0); cy((0.1, 0.02, 0), 0.036, 0.014, 0x5a6068, MM, axis='x', segs=8, edge=0xc0c8d0); since(k, M(T(x, 0, z), RY(a)))
    done('iron_tonic', 0.15)

def hush_lozenges():
    go()
    def tin(g, n): return np.where(((np.abs(n[:, 1]) < 0.5))[:, None], np.where((np.abs(g[:, 1] - 0.1) < 0.035)[:, None], C(0xe8d8a0, len(g)), tint(0x4a3a8a, g, 12, 0.16)), tint(0xc0c4d0, g, 9, 0.12))
    b = tray('t', 0.42, 0.27, 0.19, wall=0.02, floor=0.03, r=0.03, sq=3.2, n=60, step=0.03); put(b, MS, tin, edge=0xf0ecff)
    k = mark(); l = tray('l', 0.43, 0.28, 0.07, wall=0.02, floor=0.02, r=0.02, sq=3.2, n=60, step=0.03, caps=(0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9))
    def ld(g, n):
        c = tin(g, n); u, v = g[:, 0] / 0.42, -g[:, 2] / 0.27; o = n[:, 1] < -0.5
        c = np.where(o[:, None], tint(0x4a3a8a, g, 12, 0.16), c)
        for m, q in art_moon(0xf4e4a0)(u * 1.5, v): c = np.where((o & m)[:, None], C(q, len(g)), c)
        return c
    put(l, MS, ld, edge=0xf0ecff); since(k, M(T(0, 0.2, -0.27), RX(-math.pi / 2 - 0.35), T(0, 0, -0.27)))
    rnd = random.Random(2)
    for i in range(13):
        x, z = -0.28 + (i % 5) * 0.14 + 0.03 * (i // 5 % 2), -0.14 + (i // 5) * 0.14; k = mark()
        la([(0, -0.03), (0.055, -0.03), (0.075, -0.01), (0.075, 0.01), (0.055, 0.03), (0, 0.03)], (0x9a6ad8, 0xb88af0, 0x7a52c0)[i % 3], MP, segs=8, edge=0xf0dcff); since(k, M(T(x, 0.14 + 0.02 * rnd.random(), z), RX(rnd.uniform(-0.35, 0.35)), RZ(rnd.uniform(-0.35, 0.35))))
    for x, z, a in ((-0.18, 0.42, 0.4), (0.2, 0.4, -0.5)):               # two in their twists of waxed paper
        k = mark(); ball((0, 0.075, 0), (0.1, 0.07, 0.075), lambda g, n: mixc(tint(0xf0e8f8, g, 9, 0.06), 0x8a5ac8, (np.sin(g[:, 0] * 60) > 0.2) * 0.8), MC, n=8)
        for s in (-1, 1): sheet(lambda u, v: (s * (0.08 + u * 0.1), 0.075 + 0.03 * math.sin(v * 12) * u , (v - 0.5) * (0.03 + 0.16 * u)), 6, 12, 0xf0e8f8, 0.012)
        since(k, M(T(x, 0, z), RY(a)))
    done('hush_lozenges', 0.095)

def fertilizer():
    go()
    b = slathe('b', 0.3, 0.17, [(0.5, 0, 0), (0.95, 0, 0), (1.0, 0, 0.04)] + [(1 + 0.05 * math.sin(y * 5), 0, y) for y in np.linspace(0.08, 0.66, 16)] + [(1.0, 0, 0.7), (1.07, 0, 0.72), (1.08, 0, 0.78), (1.02, 0, 0.8), (0.95, 0, 0.78), (0.93, 0, 0.7), (0.5, 0, 0.68)], 4, 64)
    displace(b, lambda g, n: 0.012 * nz(g, 7, 3, 2)); dense(b, 0.03)
    def f(g, n):
        c = mixc(tint(0xcaa468, g, 9, 0.16), 0x8a6838, smooth(0.25, 0.5, np.abs(nz(g, 8, 6))) * 0.3); u, v = g[:, 0] / 0.24, (g[:, 1] - 0.36) / 0.2; lab = n[:, 2] > 0.4
        c = np.where((lab & (np.maximum(np.abs(u), np.abs(v)) < 1))[:, None], C(0x3f7a34, len(g)), c)
        for m, q in art_leaf(0xe8f0b8)(u, v * 0.9): c = np.where((lab & m)[:, None], C(q, len(g)), c)
        return np.where((lab & (np.abs(g[:, 1] - 0.09) < 0.02))[:, None], C(0x3f7a34, len(g)), c)
    put(b, MC, f, edge=0xf0d8a4)
    m_ = ellipsoid('m', (0, 0.72, 0), (0.27, 0.13, 0.15), None, 14); displace(m_, lambda g, n: 0.018 * nz(g, 30, 2)); put(m_, MC, lambda g, n: np.where((nz(g, 34, 8) > 0.12)[:, None], C(0xf0f0e8, len(g)), np.where((nz(g, 30, 5) > 0.05)[:, None], C(0x5aa0d0, len(g)), C(0x7ab04a, len(g)))))
    k = mark(); s = lathe('sc', res([(0, 0), (0.09, 0.01), (0.1, 0.04), (0.1, 0.24)], 0.03), 20); g = get_co(s); g[:, 2] = np.where(g[:, 2] > 0.02, 0.02 + (g[:, 2] - 0.02) * 0.1, g[:, 2]); set_co(s, g); put(s, MS, STEEL, edge=0xffffff)
    cy((0, -0.1, -0.03), 0.024, 0.2, RED, MP, segs=10, edge=0xf0a080); since(k, M(T(0.1, 0.92, 0.02), RZ(2.6), RX(0.3)))
    crumbs((0.12, 0, 0.27), 0.16, 16, (0xf0f0e8, 0x5aa0d0, 0x7ab04a), (0.014, 0.024), 5)
    done('fertilizer', 0.27)

def build(key): globals()[key]()
