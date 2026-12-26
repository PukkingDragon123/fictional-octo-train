"""The trap and survival mat's crafted things (round 43, second pass): cord, traps, bait, seed, spawn, feed, fuel."""
from fam_craft import *
def go(): begin(globals())
def sack(hx, hz, H, col, seed=0, sq=3.0, neck=None, top=True, weave_c=0x7a5c30):
    """a filled cloth sack: slumped, its weave showing; neck: how high it is tied"""
    pr = [(0.4, 0, 0), (0.9, 0, 0.0), (1.02, 0, 0.05)]
    for y in np.linspace(0.1, 1.0, 18):
        s = 1.05 - 0.12 * y + 0.05 * math.sin(y * 6 + seed)
        if neck: s = s * (1 - 0.7 * math.exp(-((y - neck) / 0.09) ** 2)) * (1 - 0.25 * smooth(neck, 1, y))
        pr.append((s, 0, y * H))
    if top: pr += [(0.4 * pr[-1][0], 0, H * (1.0 if neck else 1.03))]
    b = slathe('sk', hx, hz, pr, sq, 60); displace(b, lambda g, n: 0.03 * nz(g, 5, seed, 2) * max(hx, hz) / 0.35); dense(b, 0.03)
    def f(g, n):
        a = np.arctan2(g[:, 2], g[:, 0]); c = tint(col, g, 12, 0.2, seed); k = ((np.sin(a * 60) > 0.55) != (np.sin(g[:, 1] * 150) > 0.55))
        c = mixc(c, weave_c, k * 0.34); return mixc(c, 0x4a3418, smooth(0.15, 0.0, g[:, 1] / H) * 0.4)
    return b, f

def grass_cord():
    go()
    for i in range(4):                                              # a hank: long loops bound at the waist
        r = 0.13 + i * 0.022; pts = []
        for t in np.linspace(0, 1, 25): a = t * math.tau; pts.append((math.cos(a) * (0.46 - 0.02 * i), 0.05 + 0.05 * i + 0.02 * math.sin(a * 2), math.sin(a) * r * (0.35 + 0.65 * abs(math.cos(a)) ** 0.7)))
        rope(pts, 0.034, (0x8aa83e, 0x7a9a34, 0x98b04c, 0x6a8a2c)[i], 0x4a6420, n=70, pitch=3.2)
    for x in (-0.045, 0.0, 0.045): to((x, 0.12, 0), 0.115, 0.026, 0xa8b85a, MC, m=RZ(math.pi / 2), nu=16, nv=6)
    rope([(0.03, 0.2, 0.08), (0.16, 0.1, 0.24), (0.32, 0.03, 0.3), (0.45, 0.03, 0.24)], 0.03, 0x98b04c, 0x4a6420, n=22)
    for i in range(6): tu([(0.45, 0.03, 0.24), (0.5 + 0.02 * i, 0.03, 0.2 + 0.03 * (i - 1)), (0.54 + 0.012 * (i % 3), 0.02, 0.16 + 0.045 * (i - 1))], 0.008, 0xb8c46a, MC, segs=4)
    done('grass_cord', 0.16)

def campfire_kit():
    go()
    rnd = random.Random(3)
    for i, (x, y) in enumerate(((-0.17, 0.09), (0.0, 0.09), (0.17, 0.09), (-0.085, 0.24), (0.085, 0.24), (0.0, 0.38))):
        k = mark(); r = 0.082; o = cyl('l', (0, 0, 0), r, 0.86, 10, axis='z', bevel=0.012); dense(o, 0.05); displace(o, lambda g, n: 0.01 * nz(g, 12, i))
        put(o, MW, lambda g, n: np.where((np.abs(n[:, 2]) > 0.7)[:, None], np.where(((np.hypot(g[:, 0], g[:, 1]) / r * 4) % 1 < 0.35)[:, None], C(0xb07a3c, len(g)), C(0xe8c080, len(g))), mixc(tint(0x6a4426, g * [1, 1, 0.2], 26, 0.4, i), 0x2e1a0e, (nz(g * [1, 1, 0.3], 30, i + 4) > 0.2) * 0.5)), edge=0xa8784a)
        since(k, M(T(x, y, rnd.uniform(-0.05, 0.05)), RZ(rnd.uniform(0, 6))))
    for z in (-0.24, 0.24): rope([(-0.3, 0.06, z), (-0.22, 0.3, z), (0, 0.49, z), (0.22, 0.3, z), (0.3, 0.06, z), (0, 0.004, z), (-0.3, 0.06, z)], 0.02, n=40)
    for i in range(26):                                             # tinder: dry grass and birch curls on top
        a = rnd.uniform(0, 6.28); r = rnd.uniform(0.02, 0.17); x, z = math.cos(a) * r, math.sin(a) * r
        tu([(x, 0.47, z), (x * 1.5 + rnd.uniform(-.05, .05), 0.52 + rnd.uniform(0, 0.06), z * 1.5), (x * 2.2, 0.47 + rnd.uniform(-0.02, 0.06), z * 2.1)], 0.007, rnd.choice((0xd8bc70, 0xc8a04a, 0xe8d8a0)), MC, segs=4)
    for i in range(7): a = i / 7 * math.tau + 0.2; o = ellipsoid('s', (math.cos(a) * 0.42, 0.075, math.sin(a) * 0.5), (0.115, 0.08, 0.1), None, 7); displace(o, lambda g, n: 0.03 * nz(g, 9, i)); put(o, MM, lambda g, n: mixc(tint((0x8a8c8a, 0x9c968a, 0x76808a)[i % 3], g, 9, 0.3, i), 0x4a4c50, smooth(0.1, 0.4, nz(g, 14, i)) * 0.5), edge=0xc8ccc8)
    done('campfire_kit', 0.34, tpm=46, max_size=160)

def trap_box_item():
    go()
    k = mark()                                                      # a slatted crate, mouth down
    for y in (0.07, 0.2, 0.33):
        for z in (-0.29, 0.29): bx((0, y, z), (0.8, 0.1, 0.035), wood(PINE, int(y * 40) + (z > 0)), MW, edge=0xf0c888, d=0.05)
        for x in (-0.4, 0.4): bx((x, y, 0), (0.035, 0.1, 0.58), wood(PINE, int(y * 30) + 5, 2), MW, edge=0xf0c888, d=0.05)
    for z in (-0.22, -0.075, 0.075, 0.22): bx((0, 0.4, z), (0.86, 0.035, 0.12), wood(OAK, int(z * 50) + 20), MW, edge=0xf0c888, d=0.05)
    for x in (-0.36, 0.36):
        for z in (-0.25, 0.25): bx((x, 0.2, z), (0.06, 0.4, 0.06), wood(DARKW, 3, 1), MW, d=0.06)
    riv([(x, y, 0.312) for x in (-0.36, 0.36) for y in (0.07, 0.2, 0.33)], 0.014)
    since(k, M(T(-0.4, 0, 0), RZ(0.5), T(0.4, 0, 0)))
    st = skin_tube('st', [(0.31, 0.0, 0.18), (0.33, 0.2, 0.17), (0.315, 0.43, 0.19)], [0.026, 0.024, 0.026], 1, n=12); put(st, MW, wood(0x7a4c28, 4, 1), edge=0xc89058)
    rope([(0.325, 0.12, 0.185), (0.45, 0.05, 0.28), (0.6, 0.015, 0.3), (0.72, 0.015, 0.2), (0.8, 0.015, 0.3), (0.72, 0.015, 0.4), (0.62, 0.015, 0.36)], 0.014, n=60)
    for x, z in ((0.05, 0.02), (0.12, -0.05), (0.02, -0.1)): ball((x, 0.04, z), (0.045, 0.035, 0.04), 0xc84a2a, MC, n=6)
    done('trap_box_item', 0.46, tpm=50, max_size=160)

def trap_snare_item():
    go()
    k = mark(); st = skin_tube('st', [(-0.5, 0, 0), (-0.2, 0.01, 0), (0.12, 0, 0), (0.3, 0.02, 0.0)], [0.03, 0.042, 0.045, 0.036], 2, n=20); put(st, MW, wood(0x8a5a30, 6), edge=0xd8a060)      # the stake, notched
    la(res([(0, -0.62), (0.03, -0.5), (0.034, -0.48)]), 0xe8c890, MW, RZ(-math.pi / 2), segs=10)
    skin = skin_tube('f', [(0.22, 0.015, 0), (0.36, 0.05, 0.09), (0.46, 0.07, 0.13)], [0.034, 0.027, 0.022], 1, n=10); put(skin, MW, wood(0x8a5a30, 8), edge=0xd8a060)
    bx((0.02, 0.045, 0), (0.05, 0.03, 0.1), 0xe8c890, MW)
    since(k, M(T(0, 0.045, -0.2)))
    for i in range(4): to((-0.1 + i * 0.028, 0.045, -0.2), 0.052, 0.012, 0xc8ccd0, MS, m=RZ(math.pi / 2), nu=14, nv=5)
    pts = [(-0.06, 0.09, -0.18), (-0.02, 0.1, 0.0), (0.02, 0.05, 0.1)]
    tu(pts, 0.012, 0xc8ccd0, MS, edge=0xffffff)
    loop = [(0.05 + math.sin(a) * 0.36, 0.035 + 0.06 * (1 - math.cos(a)) * 0.5, 0.1 + (1 - math.cos(a)) * 0.19) for a in np.linspace(0, math.tau, 26)]
    tu(loop, 0.013, 0xd8dce0, MS, edge=0xffffff, segs=6); 
    for i in range(3): to((0.045 + i * 0.02, 0.037, 0.1), 0.026, 0.01, BRASS, MS, m=RZ(math.pi / 2), nu=10, nv=4)
    ball((0.02, 0.05, 0.1), 0.03, 0xc8ccd0, MS, n=5)
    for i in range(5): leaf(0.17, 0.035, (0x7a9a34, 0x8a6a2c, 0x98b04c)[i % 3], M(T(-0.28 + i * 0.09, 0.01, 0.2 + 0.07 * (i % 2)), RY(i * 1.3)), curl=0.25)
    done('trap_snare_item', 0.33)

def bait():
    go()
    rnd = random.Random(8)                                          # meat and fat threaded on a barbed hook, laid on a leaf
    for a, L in ((-0.3, 0.8), (0.25, 0.75), (0.0, 0.9)): leaf(L, 0.2, 0x4f7a30, M(T(-0.45, 0.0, 0.06 * a * 10), RY(math.pi / 2 + a * 0.6)), curl=0.12)
    ho = [(0.5, 0.3, 0.02), (0.3, 0.22, 0.0), (0.05, 0.17, 0), (-0.2, 0.16, 0), (-0.38, 0.2, 0.02), (-0.44, 0.32, 0.03), (-0.34, 0.42, 0.03), (-0.24, 0.37, 0.03)]
    tu(ho, 0.022, STEEL, MS, edge=0xffffff); la([(0, 0), (0.035, 0), (0, 0.1)], STEEL, MS, M(T(-0.25, 0.36, 0.03), RZ(-0.9)), segs=6)
    to((0.52, 0.31, 0.02), 0.045, 0.014, STEEL, MS, m=RX(math.pi / 2), nu=14, nv=5)
    for i in range(4):
        x = 0.24 - i * 0.145; o = ellipsoid('m', (x, 0.155, 0.0), (0.095, 0.115, 0.125), None, 9); displace(o, lambda g, n: 0.045 * nz(g, 9, i + 3, 2))
        put(o, MP, lambda g, n: mixc(mixc(tint(0xa82a22, g, 10, 0.25, i), 0xf0c8b0, (np.sin(g[:, 1] * 40 + 5 * nz(g, 6, i)) > 0.6) * 0.85), 0x5a1210, smooth(0.1, 0.5, nz(g, 9, 20 + i)) * 0.6), edge=0xe86a5a)
    rope([(0.56, 0.31, 0.02), (0.7, 0.12, 0.08), (0.62, 0.02, 0.22), (0.4, 0.02, 0.3), (0.25, 0.02, 0.24), (0.35, 0.02, 0.18)], 0.016, n=40)
    done('bait', 0.09)

def needle():
    go()
    o = ellipsoid('c', (0, 0.17, 0), (0.3, 0.19, 0.3), None, 16)                 # a tomato pincushion
    def seg(g, n): a = np.arctan2(g[:, 2], g[:, 0]); return -0.035 * (0.5 + 0.5 * np.cos(a * 6)) ** 6 * smooth(0.02, 0.12, np.hypot(g[:, 0], g[:, 2])) - 0.03 * smooth(0.12, 0.0, np.hypot(g[:, 0], g[:, 2])) * (g[:, 1] > 0.17)
    displace(o, seg); put(o, MC, lambda g, n: mixc(tint(0xc83424, g, 16, 0.16), 0x7a1a14, smooth(0.5, 1, 0.5 + 0.5 * np.cos(np.arctan2(g[:, 2], g[:, 0]) * 6)) * 0.6), edge=0xf07a5a)
    for i in range(6): leaf(0.17, 0.035, 0x4f8a34, M(T(0, 0.33, 0), RY(i * 1.047), RX(0.25)), curl=0.1)
    for i, (a, t, L, c) in enumerate(((0.4, 0.75, 0.62, 0xdce4ea), (1.7, 0.55, 0.56, 0xdce4ea), (3.3, 0.7, 0.6, 0xdce4ea), (4.7, 0.5, 0.5, 0xf0e2c0), (5.6, 0.9, 0.55, 0xdce4ea))):
        k = mark(); w = 0.016 if c != 0xf0e2c0 else 0.026
        la(res([(0, 0), (w, 0.0), (w, L * 0.75), (w * 1.35, L * 0.85), (w * 0.9, L), (0, L)], 0.05), c, MS, segs=8, edge=0xffffff); bx((0, L * 0.88, 0), (0.012, 0.07, w * 3), 0x20242a, MC, b=0.002)
        since(k, M(T(math.cos(a) * 0.1, 0.25, math.sin(a) * 0.1), RY(-a), RZ(-t)))
    k = mark(); la(res([(0, 0), (0.018, 0.06), (0.018, 0.55), (0.024, 0.64), (0.014, 0.72), (0, 0.72)], 0.06), 0xdce4ea, MS, RZ(-math.pi / 2), segs=8, edge=0xffffff); since(k, M(T(-0.34, 0.02, 0.36), RY(-0.1)))
    tu([(0.32, 0.03, 0.4), (0.42, 0.04, 0.3), (0.4, 0.02, 0.15), (0.46, 0.02, 0.02), (0.36, 0.02, -0.1)], 0.012, 0x2a5aa8, MC)
    done('needle', 0.08)

def thread():
    go()
    for y in (0.0, 0.72): la(res([(0, y), (0.3, y), (0.33, y + 0.02), (0.33, y + 0.08), (0.28, y + 0.12), (0, y + 0.12)], 0.04), lambda g, n: np.where((n[:, 1] > 0.7)[:, None] & ((np.hypot(g[:, 0], g[:, 2]) * 22 % 1) < 0.3)[:, None], C(0xa8703a, len(g)), tint(0xd8a058, g * [1, 0.3, 1], 24, 0.25)), MW, segs=28, edge=0xf8d8a0)
    ob = lathe('t', res([(0.05, 0.1), (0.26, 0.12), (0.285, 0.2), (0.29, 0.42), (0.285, 0.64), (0.26, 0.72), (0.05, 0.74)], 0.012), 30)
    put(ob, MC, lambda g, n: mixc(tint(0xf04a58, g, 12, 0.1), 0x8a1424, (((g[:, 1] * 15 + 0.5 * np.arctan2(g[:, 2], g[:, 0]) / math.pi) % 1) < 0.3) * 0.8), edge=0xf8a0a0, lo=0.9, hi=0.15)
    cy((0, 0.841, 0), 0.08, 0.006, 0x3a2010, MW, segs=12)
    tu([(0.28, 0.3, 0.06), (0.34, 0.16, 0.18), (0.42, 0.03, 0.3), (0.2, 0.018, 0.46), (-0.1, 0.018, 0.4), (-0.3, 0.018, 0.5)], 0.013, 0xc8283a, MC)
    k = mark(); la(res([(0, 0), (0.015, 0.05), (0.015, 0.4), (0.022, 0.5), (0, 0.54)], 0.06), 0xdce4ea, MS, RZ(-math.pi / 2), segs=8, edge=0xffffff); since(k, M(T(-0.5, 0.018, 0.42), RY(-0.35)))
    done('thread', 0.052)

def _spud(c, r, seed, rot=0.0, cut=False):
    o = ellipsoid('p', (0, 0, 0), r, None, 12); displace(o, lambda g, n: 0.03 * nz(g, 6, seed, 2)); k = mark()
    put(o, MC, lambda g, n: mixc(tint(0xb8864a, g, 14, 0.24, seed), 0x6a4420, smooth(0.25, 0.45, nz(g, 14, seed + 4)) * 0.6), edge=0xe0b880)
    rnd = random.Random(seed)
    for i in range(4):
        a = rnd.uniform(-1.2, 1.2) + (i % 2) * math.pi * 0.2; t = rnd.uniform(0.2, 0.9); d = (math.sin(a) * t, math.sqrt(max(0.05, 1 - t * t)), math.cos(a) * t); p = [d[j] * r[j] for j in range(3)]
        q = [p[0] + d[0] * 0.05, p[1] + 0.1, p[2] + d[2] * 0.05]; tu([p, q, (q[0] + 0.02, q[1] + 0.06 + 0.04 * rnd.random(), q[2])], 0.02, 0xd8c0e0, MC, segs=6); leaf(0.09, 0.03, 0x7ab84a, M(T(q[0], q[1] + 0.05, q[2]), RY(a), RX(-0.7))); leaf(0.08, 0.026, 0x8ac85a, M(T(q[0], q[1] + 0.05, q[2]), RY(a + 2.6), RX(-0.6)))
    since(k, M(T(*c), RY(rot)))
def seeds_potato():
    go()
    b, f = sack(0.27, 0.2, 0.42, 0xc09a5c, 2, 2.4, top=False); xform(b, T(-0.2, 0, -0.06)); put(b, MC, f, edge=0xe8cc98)
    to((-0.2, 0.43, -0.06), 0.24, 0.035, 0xc8a468, MC, m=S(1.05, 1, 0.82), nu=26, nv=6); cy((-0.2, 0.4, -0.06), 0.22, 0.03, 0x4a3018, MC, segs=20)
    _spud((-0.28, 0.46, -0.08), (0.14, 0.11, 0.11), 1, 0.4); _spud((-0.1, 0.47, -0.02), (0.13, 0.1, 0.1), 2, 1.4)
    _spud((0.2, 0.11, 0.16), (0.17, 0.12, 0.13), 3, 0.3); _spud((0.36, 0.09, -0.08), (0.13, 0.1, 0.11), 4, 2.0)
    done('seeds_potato', 0.15)

def _packet(col, dark, m, tear=0xf4ecd4, w=0.4, h=0.54):
    """a seed packet standing or lying, its top torn, puffed with seed"""
    k = mark(); p = pillow('p', h / 2, w / 2, 0.045, 24, 18, ex=8, ez=8, crinkle=0.004)
    put(p, MC, lambda g, n: np.where((np.abs(g[:, 0]) > h * 0.4)[:, None], C(dark, len(g)), np.where((np.abs(g[:, 2]) > w * 0.42)[:, None], C(tear, len(g)), tint(col, g, 14, 0.12))), edge=0xffffff)
    for i in range(6): bx((-h / 2 - 0.012 * (i % 2), 0.045, -w / 2 + w / 6 * (i + 0.5)), (0.05 + 0.02 * (i % 2), 0.012, w / 6.4), tear, MC, b=0.003)
    since(k, m)
def seeds_tomato():
    go(); _packet(0x4f9a44, 0x2f6a34, M(T(-0.2, 0, -0.06), RY(2.0)))
    ob = ellipsoid('t', (0, 0, 0), (0.23, 0.19, 0.23), None, 16)        # a tomato cut open: chambers and seed
    g = get_co(ob); top = g[:, 1] > 0.03; g[top, 1] = 0.03 + (g[top, 1] - 0.03) * 0.03; set_co(ob, g); dense(ob, 0.018); k = mark()
    def f(g, n):
        r = np.hypot(g[:, 0], g[:, 2]) / 0.23; a = np.arctan2(g[:, 2], g[:, 0]); cutf = (n[:, 1] > 0.8) & (g[:, 1] > 0.02)
        ch = (r > 0.25) & (r < 0.78) & (np.abs(((a / math.tau * 5) % 1) - 0.5) < 0.36); c = tint(0xd8341f, g, 12, 0.12); c = np.where(cutf[:, None], C(0xf07050, len(g)), c); c = np.where((cutf & ch)[:, None], C(0xb82a18, len(g)), c)
        return c
    put(ob, MP, f, edge=0xffb0a0)
    for i in range(10): a = (i // 2 + 0.5 + (0.17 if i % 2 else -0.17)) / 5 * math.tau; r = 0.1 + 0.035 * (i % 2); ball((math.cos(a) * r, 0.034, math.sin(a) * r), (0.022, 0.012, 0.014), 0xf8e8a8, MP, n=5)
    since(k, M(T(0.2, 0.18, 0.1), RX(0.35), RZ(-0.15)))
    ball((0.12, 0.13, -0.26), (0.13, 0.115, 0.13), 0xd8341f, MP, n=12, edge=0xff9a80)
    for i in range(5): leaf(0.12, 0.022, 0x4f8a34, M(T(0.12, 0.24, -0.26), RY(i * 1.257), RX(0.1)), curl=0.2)
    crumbs((-0.06, 0, 0.3), 0.15, 12, (0xf0dca0, 0xe0c480), (0.014, 0.024), 4, sq=0.4)
    done('seeds_tomato', 0.115)
def seeds_strawberry():
    go()                                                            # a plug tray of three seedlings, one in fruit
    for x in (-0.3, 0.0, 0.3):
        la(res([(0, 0), (0.1, 0), (0.15, 0.24), (0.165, 0.24), (0.165, 0.27), (0.13, 0.27), (0.125, 0.2), (0, 0.2)], 0.05), 0xb8603a, MC, T(x, 0, 0), segs=16, edge=0xf0a880); mound((x, 0.2, 0), 0.125, 0.05, (0x3a2414, 0x5a3a20), 3, 6, 0.02)
        rnd = random.Random(int(x * 10) + 5)
        for i in range(6): a = i * 1.047 + x; tu([(x, 0.22, 0), (x + math.cos(a) * 0.05, 0.36, math.sin(a) * 0.05), (x + math.cos(a) * 0.13, 0.42 + 0.05 * (i % 2), math.sin(a) * 0.13)], 0.009, 0x7aa84a, MC, segs=4); leaf(0.17, 0.065, (0x3f8a34, 0x57a040)[i % 2], M(T(x + math.cos(a) * 0.1, 0.41 + 0.05 * (i % 2), math.sin(a) * 0.1), RY(math.pi / 2 - a), RX(0.1)), curl=0.15)
    def berry(c, s, m=np.eye(4)):
        k = mark(); la(res([(0, -0.13), (0.035, -0.12), (0.08, -0.05), (0.09, 0.02), (0.065, 0.06), (0, 0.065)], 0.02), lambda g, n: np.where((np.sin(np.arctan2(g[:, 2], g[:, 0]) * 7 + np.round(g[:, 1] * 26) * 1.57) * np.sin(g[:, 1] * 82) > 0.62)[:, None], C(0xf8e098, len(g)), tint(0xe02a2a, g, 12, 0.14)), MP, segs=22, edge=0xff8a80)
        for i in range(5): leaf(0.08, 0.024, 0x4f9a34, M(T(0, 0.055, 0), RY(i * 1.257), RX(0.35)), curl=0.1)
        since(k, M(T(*c), m, S(s)))
    berry((0.06, 0.24, 0.2), 1.0, RX(-0.2)); berry((-0.24, 0.25, 0.19), 0.85, RX(-0.2)); berry((0.3, 0.09, 0.3), 1.05, M(RZ(1.35))); ball((-0.04, 0.44, 0.1), 0.03, 0xf8f4e8, MC, n=5)
    done('seeds_strawberry', 0.14, poly=3000)
def seeds_dreamlily():
    go()                                                            # a bulb with a lit shoot, in a dark velvet pouch
    b, f = sack(0.24, 0.22, 0.34, 0x4a3a7a, 4, 2.2, top=False, weave_c=0x2a2050); put(b, MC, f, edge=0x9a86d8)
    ribs = [(math.cos(t) * (0.22 + 0.03 * math.sin(t * 7)), 0.33 + 0.03 * math.cos(t * 7), math.sin(t) * (0.2 + 0.03 * math.sin(t * 7))) for t in np.linspace(0, math.tau, 40)]; tu(ribs, 0.028, 0x6a58a8, MC, edge=0xb8a8f0); ring_rope((0, 0.28, 0), 0.225, 0.016, 0xe8c860, 0xa88030, sz=0.92)
    la(res([(0, 0.24), (0.1, 0.26), (0.15, 0.34), (0.13, 0.43), (0.05, 0.52), (0, 0.54)], 0.02), lambda g, n: mixc(tint(0xe8d8e8, g, 8, 0.1), 0x9a5aa8, (np.sin(np.arctan2(g[:, 2], g[:, 0]) * 9) > 0.5) * 0.6), MC, segs=26, edge=0xffffff)
    tu([(0, 0.52, 0), (0.02, 0.66, 0.0), (-0.01, 0.78, 0.01)], 0.026, 0x7ae0c8, MP)
    for i in range(6): leaf(0.24, 0.065, (0xc8a0ff, 0xe8c8ff)[i % 2], M(T(-0.01, 0.77, 0.01), RY(i * 1.047), RX(-0.9 + 0.35 * (i % 2))), curl=0.35)
    ball((-0.01, 0.84, 0.01), (0.03, 0.05, 0.03), 0xfff0a0, MP, n=6)
    for s in (-1, 1): leaf(0.26, 0.04, 0x5ac8b0, M(T(0, 0.56, 0), RY(s * 1.4 + 0.3), RX(-0.75)), curl=0.4)
    k = mark(); la(res([(0, 0), (0.06, 0.01), (0.09, 0.07), (0.05, 0.14), (0, 0.18)], 0.02), lambda g, n: mixc(tint(0xe8d8e8, g, 8, 0.1), 0x9a5aa8, (np.sin(np.arctan2(g[:, 2], g[:, 0]) * 9) > 0.5) * 0.6), MC, segs=18); since(k, M(T(0.3, 0.06, 0.2), RZ(1.2)))
    done('seeds_dreamlily', 0.125)
def seeds_pepper():
    go()                                                            # a ristra of dried peppers, one split
    def pep(m, col, L=0.42, split=False):
        k = mark(); pts = [(0, 0, 0), (0.02, -L * 0.35, 0.02), (0.05, -L * 0.7, 0.03), (0.12, -L, 0.02)]; o = skin_tube('p', pts, [0.055, 0.062, 0.042, 0.01], 2, n=14); displace(o, lambda g, n: 0.008 * nz(g, 20, 2))
        put(o, MP, lambda g, n: mixc(tint(col, g, 14, 0.2), 0x5a0c08, smooth(0.1, 0.4, nz(g * [1, 0.4, 1], 14, 6)) * 0.5), edge=0xff8a5a); cy((0, 0.02, 0), 0.05, 0.03, 0x5a8a34, MC, segs=8); tu([(0, 0.03, 0), (-0.015, 0.09, 0), (0.005, 0.13, 0.015)], 0.014, 0x6a9a3c, MC, segs=5); since(k, m)
    for i in range(7): x = -0.36 + i * 0.12; pep(M(T(x, 0.13 + 0.02 * (i % 2), -0.16 + 0.03 * (i % 2)), RY(0.3 * (i % 3 - 1)), RX(-1.32), RZ(0.12 * (i % 3 - 1))), (0xc8281a, 0xb01c14, 0xd8401c)[i % 3])
    rope([(-0.5, 0.1, -0.3), (-0.25, 0.16, -0.27), (0, 0.17, -0.28), (0.25, 0.16, -0.27), (0.46, 0.1, -0.3), (0.55, 0.02, -0.2)], 0.022, n=50)
    k = mark(); sheet(lambda u, v: ((u - 0.5) * 0.34, 0.03 + 0.05 * (2 * v - 1) ** 2, (v - 0.5) * 0.15 * math.sin(math.pi * min(1, u * 0.9 + 0.1))), 16, 9, lambda g, n, u, v: np.where((nz(g, 40, 3) > 0.12)[:, None], C(0xf8e8b0, len(g)), C(0xf0a060, len(g))), 0.02, edge=0xc8281a); since(k, M(T(0.12, 0, 0.44), RY(0.3)))
    crumbs((-0.14, 0, 0.42), 0.16, 14, (0xf8e8b0, 0xe8d088), (0.016, 0.026), 7, sq=0.4)
    done('seeds_pepper', 0.13)
def seeds_cotton():
    go()
    def boll(m, s=1.0):
        k = mark()
        for i, (x, y, z) in enumerate(((0.07, 0.13, 0), (-0.05, 0.13, 0.06), (-0.03, 0.13, -0.07), (0.0, 0.2, 0.0), (0.05, 0.12, 0.08))): o = ellipsoid('c', (x, y, z), (0.1, 0.095, 0.095), None, 9); displace(o, lambda g, n: 0.012 * nz(g, 16, i, 2)); put(o, MC, lambda g, n: mixc(tint(0xfffaf0, g, 9, 0.05), 0xd8d0c0, smooth(0.1, 0.5, nz(g, 14, i + 2)) * 0.4), lo=0.9, hi=0.15)
        for i in range(5): leaf(0.2, 0.045, 0x8a5a2c, M(T(0, 0.03, 0), RY(i * 1.257), RX(-0.5)), curl=0.4)
        for i in range(3): ball((0.09 * math.cos(i * 2), 0.18, 0.09 * math.sin(i * 2)), 0.022, 0x3a2414, MC, n=4)
        since(k, M(m, S(s)))
    st = skin_tube('st', [(-0.5, 0.04, 0.05), (-0.2, 0.05, 0.02), (0.1, 0.05, 0.0), (0.3, 0.09, 0)], [0.022, 0.02, 0.018, 0.014], 1, n=16); put(st, MW, wood(0x6a4424, 3), edge=0xb8804a)
    boll(M(T(0.32, 0.03, 0), RZ(-0.5)), 1.1); boll(M(T(-0.08, 0.02, 0.18), RX(0.4)), 0.95); boll(M(T(0.02, 0.03, -0.2), RX(-0.35)), 0.8)
    tu([(-0.2, 0.05, 0.02), (-0.12, 0.05, 0.12)], 0.013, 0x6a4424, MW, segs=6); tu([(-0.08, 0.05, 0.0), (0.0, 0.05, -0.14)], 0.013, 0x6a4424, MW, segs=6); leaf(0.28, 0.09, 0x6a8a3a, M(T(-0.25, 0.05, 0), RY(-2.4), RX(-0.1)), curl=0.2)
    crumbs((-0.3, 0, 0.3), 0.14, 9, (0x3a2414, 0x5a4028, 0xd8d0c0), (0.022, 0.034), 3)
    done('seeds_cotton', 0.13, poly=3400)
def seeds_mint():
    go()
    b = roll((0, 0, 0), 0.17, 0.5, 0xc8c0a0, 0x7a7050, 'x', 4, r0=0.05, m=RZ(math.pi / 2)); since(len(F.P['main']) - 1, T(-0.24, 0.17, 0))      # roots in a damp cloth
    for x in (-0.36, -0.12): ring_rope((x, 0.17, 0), 0.178, 0.018, ax='x', n=22)
    rnd = random.Random(5)
    for i in range(6):
        a = (i - 2.5) * 0.2; z = (i - 2.5) * 0.045; L = 0.5 + 0.1 * (i % 3); y1 = 0.17 + 0.1 * math.sin(i * 2.1); p = [(0.0, 0.17 + 0.03 * math.sin(i), z), (0.2, (0.17 + y1) / 2 + 0.02, z + a * 0.15), (L, y1, z + a * 0.5)]
        tu(p, 0.014, 0x7a5a6a, MC, segs=5)
        for j in range(4):
            t = 0.3 + j * 0.22; q = [p[0][m] + (p[2][m] - p[0][m]) * t for m in range(3)]
            for s in (-1, 1): leaf(0.15 - j * 0.015, 0.05, (0x2f9a58, 0x4fb868, 0x3aa850)[(i + j) % 3], M(T(*q), RY(math.pi / 2 + s * (0.9 - j * 0.12)), RX(-0.35)), curl=0.3)
    for i in range(7): tu([(-0.48, 0.17 + rnd.uniform(-0.05, 0.05), rnd.uniform(-0.06, 0.06)), (-0.56, 0.12 + rnd.uniform(-0.05, 0.08), rnd.uniform(-0.1, 0.1)), (-0.62 + rnd.uniform(-0.03, 0.03), rnd.uniform(0.02, 0.2), rnd.uniform(-0.14, 0.14))], 0.009, 0xe0d0b0, MC, segs=4)
    done('seeds_mint', 0.15, poly=3200)

def _jar(fill, L, lid=0xb8b0a0):
    pr = res([(0, 0), (0.27, 0), (0.3, 0.04), (0.3, 0.5), (0.26, 0.58), (0.23, 0.6), (0.23, 0.66)], 0.025)
    la(pr, lambda g, n: mixc(fill(g, n), 0xffffff, 0.6 * smooth(0.09, 0.03, np.abs(ang(g) - 0.8))), MP, segs=40, lo=0.86, hi=0.2)
def spawn_bluecap():
    go()
    _jar(lambda g, n: np.where((g[:, 1] < 0.44)[:, None], mixc(mixc(tint(0xc8a878, g, 12, 0.3), 0x6a4a28, (nz(g, 22, 3) > 0.15) * 0.8), 0xf4f0f0, smooth(-0.05, 0.1, nz(g * [1, 1.4, 1], 9, 7, 2)) * 0.95), tint(0xa8c0c0, g, 8, 0.1)), 1)
    to((0, 0.64, 0), 0.235, 0.022, 0xc8d8d8, MS, nu=28, nv=6)
    cy((0, 0.6, 0), 0.215, 0.05, 0xf0ece4, MC, segs=20)
    for x, z, h, s in ((0.02, 0.03, 0.3, 1.25), (-0.12, 0.02, 0.17, 0.9), (0.12, -0.05, 0.2, 0.85), (0.06, 0.14, 0.1, 0.65), (-0.06, -0.13, 0.24, 0.8)):
        tu([(x, 0.6, z), (x * 1.3, 0.62 + h * 0.6, z * 1.3), (x * 1.5, 0.64 + h, z * 1.5)], 0.025 * s, 0xf4ecdc, MC, segs=7)
        la(res([(0, 0.0), (0.09, -0.02), (0.115, 0.0), (0.1, 0.05), (0.05, 0.095), (0, 0.105)], 0.015), lambda g, n: mixc(tint(0x2f7ae0, g, 14, 0.18), 0xc8f0ff, smooth(0.3, 0.4, nz(g, 30, 4)) * 0.9), MP, M(T(x * 1.5, 0.64 + h, z * 1.5), S(s)), segs=18, edge=0xa8e0ff)
    ring_rope((0, 0.585, 0), 0.265, 0.018)
    done('spawn_bluecap', 0.095)
def _dowels(mould, extra):
    """wooden plugs furred with mycelium, spilling out of a log billet drilled to take them"""
    k = mark(); o = cyl('l', (0, 0, 0), 0.17, 0.85, 20, axis='x', bevel=0.015); dense(o, 0.035); displace(o, lambda g, n: 0.012 * nz(g * [0.4, 1, 1], 14, 3))
    put(o, MW, lambda g, n: np.where((np.abs(n[:, 0]) > 0.7)[:, None], np.where(((np.hypot(g[:, 1], g[:, 2]) * 26) % 1 < 0.35)[:, None], C(0xb07a3c, len(g)), C(0xe8c080, len(g))), mixc(tint(0x7a5234, g * [0.15, 1, 1], 20, 0.35), 0x3a2414, (nz(g * [0.2, 1, 1], 30, 6) > 0.18) * 0.6)), edge=0xb08050); since(k, T(0, 0.17, -0.1))
    for i in range(4):
        x = -0.3 + i * 0.2; k = mark(); cy((0, 0.06, 0), 0.036, 0.16, 0xd8a868, MW, segs=10, edge=0xf8dca8); o = ellipsoid('f', (0, 0.12, 0), (0.055, 0.04, 0.055), None, 6); displace(o, lambda g, n: 0.02 * nz(g, 30, i)); put(o, MC, mould); since(k, M(T(x, 0.3, -0.06), RX(0.25)))
    extra()
    for i, (x, z, a) in enumerate(((-0.25, 0.24, 0.5), (0.0, 0.3, -0.3), (0.26, 0.22, 1.1))):
        k = mark(); cy((0, 0.038, 0), 0.036, 0.2, 0xd8a868, MW, axis='x', segs=10, edge=0xf8dca8); o = ellipsoid('f', (0.09, 0.04, 0), (0.05, 0.05, 0.05), None, 6); displace(o, lambda g, n: 0.02 * nz(g, 30, i)); put(o, MC, mould); since(k, M(T(x, 0, z), RY(a)))
def spawn_ear():
    go()
    def ears():                                                     # brown ears frilling out of the bark
        for i, (x, y, z, s, a) in enumerate(((-0.36, 0.2, 0.06, 1.0, 0.1), (-0.12, 0.16, 0.08, 1.25, -0.2), (0.14, 0.2, 0.07, 1.05, 0.25), (0.34, 0.15, 0.06, 0.8, 0.0))):
            k = mark(); sheet(lambda u, v: ((0.02 + v * 0.17) * math.sin((u - 0.5) * 3.6), 0.02 + v * 0.05 * math.sin(u * 14) + 0.07 * v, (0.02 + v * 0.19) * math.cos((u - 0.5) * 3.6)), 26, 8, lambda g, n, u, v: mixc(mixc(tint(0xb8683c, g, 18, 0.2), 0xf0c090, smooth(0.8, 1, v) * 0.9), 0x5a2a18, smooth(0.4, 0.0, v) * 0.6), 0.018, edge=0xf8d0a8); since(k, M(T(x, y, z), RY(a), RX(-0.15), S(s)))
    _dowels(lambda g, n: tint(0xf0e4d0, g, 20, 0.16), ears); done('spawn_ear', 0.105)
def spawn_puffball():
    go()
    def puffs():
        for i, (x, y, z, r) in enumerate(((0.43, 0.13, 0.12, 0.13), (-0.42, 0.1, 0.1, 0.1), (0.1, 0.37, -0.12, 0.1), (-0.2, 0.36, -0.14, 0.075), (0.28, 0.07, 0.36, 0.07))): o = ellipsoid('p', (x, y, z), (r, r * 0.92, r), None, 10); displace(o, lambda g, n: 0.006 * nz(g, 30, i)); put(o, MC, lambda g, n, y=y, r=r: mixc(mixc(tint(0xf6f2e8, g, 9, 0.06), 0xc8b89a, (nz(g, 36, i + 2) > 0.22) * 0.55), 0x9a8460, smooth(y - r * 0.3, y - r, g[:, 1]) * 0.7))
    _dowels(lambda g, n: tint(0xffffff, g, 20, 0.1), puffs); done('spawn_puffball', 0.105)

def feed_mash():
    go()                                                            # a dented pail of wet mash, a wooden spoon in it
    def f(g, n): return mixc(mixc(tint(0x9aa6ac, g, 9, 0.2), 0x5a6468, (np.abs(g[:, 1] - 0.2) < 0.012) | (np.abs(g[:, 1] - 0.44) < 0.012)), 0x8a4a24, smooth(0.2, 0.5, nz(g, 5, 3, 2)) * 0.5)
    la(res([(0, 0), (0.28, 0), (0.3, 0.02), (0.37, 0.56), (0.39, 0.57), (0.39, 0.6), (0.36, 0.6), (0.34, 0.5), (0, 0.5)], 0.03), f, MM, segs=36, edge=0xe8f0f4)
    mound((0, 0.5, 0), 0.34, 0.1, (0xb08a4a, 0xd8b468, 0x6a4a20), 5, 14, 0.035); crumbs((0, 0.55, 0), 0.24, 16, (0xf0cc50, 0xe8b838, 0x7a4a24, 0xa8c048), (0.018, 0.03), 9)
    k = mark(); cy((0, 0.25, 0), 0.026, 0.55, OAK, MW, segs=10, edge=0xe8b878); ball((0, 0.0, 0), (0.1, 0.13, 0.04), wood(OAK, 3, 1), MW, n=10); since(k, M(T(0.1, 0.56, 0.02), RZ(-0.5), RX(-0.2)))
    for s in (-1, 1): ball((s * 0.385, 0.52, 0), 0.032, IRON, MM, n=6)
    tu([(0.39, 0.52, 0), (0.42, 0.4, 0.16), (0.28, 0.27, 0.36), (0, 0.22, 0.42), (-0.28, 0.27, 0.36), (-0.42, 0.4, 0.16), (-0.39, 0.52, 0)], 0.014, IRON, MM, edge=0xc8d0d4); cy((0, 0.22, 0.42), 0.03, 0.18, 0xb03a2a, MW, axis='x', segs=10)
    crumbs((0.36, 0, 0.3), 0.16, 9, (0xd8b468, 0xf0cc50, 0x7a4a24), (0.016, 0.028), 2)
    done('feed_mash', 0.15)
def feed_sack():
    go()
    b, f = sack(0.33, 0.25, 0.92, 0xc8a064, 3, 2.6, neck=0.8)
    def f2(g, n):
        c = f(g, n); u, v = g[:, 0] / 0.2, (g[:, 1] - 0.4) / 0.2; on = (n[:, 2] > 0.3)
        c = np.where((on & ((u * u + v * v) < 1.15))[:, None], C(0xf4e8c8, len(g)), c); u, v = u * 1.35, v * 1.35
        hen = (((u + 0.05) ** 2 + ((v + 0.15) / 0.75) ** 2) < 0.42) | (((u - 0.5) ** 2 + (v - 0.45) ** 2) < 0.06) | ((np.abs(u - 0.3) < 0.18) & (np.abs(v - 0.2) < 0.3)) | ((u < -0.4) & (u > -0.85) & (np.abs(v - 0.2 + u * 0.4 + 0.1) < 0.28))
        c = np.where((on & hen)[:, None], C(0xb03426, len(g)), c); c = np.where((on & (((u - 0.72) ** 2 + (v - 0.42) ** 2) < 0.012))[:, None], C(0xe8a020, len(g)), c)
        return np.where((on & ((np.abs(g[:, 1] - 0.14) < 0.014) | (np.abs(g[:, 1] - 0.18) < 0.008)))[:, None], C(0xb03426, len(g)), c)
    put(b, MC, f2, edge=0xecd0a0); ring_rope((0, 0.735, 0), 0.115, 0.03, 0xd8c08a, 0x8a6430, sz=0.85); ring_rope((0, 0.765, 0), 0.115, 0.026, 0xd8c08a, 0x8a6430, sz=0.85)
    rope([(0.1, 0.74, 0.07), (0.2, 0.62, 0.2), (0.24, 0.46, 0.26)], 0.02, n=18)
    crumbs((0.26, 0, 0.26), 0.2, 24, (0xf0cc50, 0xe0a83a, 0x9a6a2c), (0.018, 0.03), 3)
    done('feed_sack', 0.26)
def biomass():
    go(); rnd = random.Random(7)
    b = slab('b', 0.5, 0.3, 0.36, r=0.05, sq=7, step=0.03); dense(b, 0.035); displace(b, lambda g, n: 0.035 * nz(g, 10, 4, 2))
    put(b, MC, lambda g, n: np.where((nz(g, 20, 2) > 0.2)[:, None], C(0x8a9a3a, len(g)), np.where((nz(g, 17, 6) > 0.18)[:, None], C(0xa8622c, len(g)), np.where((nz(g, 22, 11) > 0.24)[:, None], C(0xd8b868, len(g)), tint(0x4a4a22, g, 14, 0.3)))), edge=0x9aa850)
    for i in range(12): a = rnd.uniform(0, 6.28); x, z = math.cos(a) * 0.46, math.sin(a) * 0.27; leaf(rnd.uniform(0.12, 0.2), 0.045, rnd.choice((0x6a9a34, 0xb8702c, 0x9ab048, 0xc89a3a)), M(T(x * 0.95, rnd.uniform(0.08, 0.32), z * 0.95), RY(math.pi / 2 - a), RX(rnd.uniform(-0.6, 0.3))), curl=0.4)
    for i in range(7): x, z = rnd.uniform(-0.4, 0.4), rnd.uniform(-0.2, 0.2); a = rnd.uniform(0, 3.1); tu([(x - math.cos(a) * 0.12, 0.38, z - math.sin(a) * 0.1), (x, 0.39, z), (x + math.cos(a) * 0.16, 0.37, z + math.sin(a) * 0.12)], 0.013, rnd.choice((0x7a4c28, 0xd8bc70)), MC, segs=5)
    for x in (-0.22, 0.22): rope([(x, 0.0, 0.0), (x, 0.0, 0.33), (x, 0.36, 0.32), (x, 0.395, 0.0), (x, 0.36, -0.32), (x, 0.0, -0.33), (x, 0.0, 0.0)], 0.018, n=54)
    done('biomass', 0.13)
def build(key): globals()[key]()
