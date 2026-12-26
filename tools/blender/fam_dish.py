"""What comes off the stove and out of the larder (round 45): every dish in a vessel of its own, none shared."""
from fam_craft import *
def go(): begin(globals())
def vessel(prof, th, out, inn, rim=None, segs=30, mat=None, m=None, edge=None, sc=(1, 1), d=0.035):
    """a turned pot, bowl or plate: prof is its outside, foot to lip; painted by which side a point is on"""
    pr = [(0, prof[0][1])] + prof + [(max(0.0, r - th), max(y, prof[0][1] + th)) for r, y in reversed(prof)] + [(0, prof[0][1] + th)]
    ob = lathe('v', res(pr, d), segs); top = max(y for _, y in prof); xform(ob, S(sc[0], 1, sc[1]))
    fo = out if callable(out) else (lambda g, n: tint(out, g, 14, 0.12)); fi = inn if callable(inn) else (lambda g, n: tint(inn, g, 12, 0.08))
    def f(g, n):
        r = np.hypot(g[:, 0], g[:, 2]) + 1e-6; inside = ((g[:, 0] * n[:, 0] + g[:, 2] * n[:, 2]) / r < -0.12) | (n[:, 1] > 0.35)
        c = np.where(inside[:, None], fi(g, n), fo(g, n))
        return c if rim is None else np.where((g[:, 1] > top - 0.018)[:, None], C(rim, len(g)), c)
    if m is not None: xform(ob, m)
    return put(ob, mat or MP, f, edge=edge)
def broth(R, y, col, sc=(1, 1), swirl=None, th=0.02):
    ob = lathe('b', res([(0, y - th), (R, y - th), (R, y), (0, y)], 0.03), 28); xform(ob, S(sc[0], 1, sc[1]))
    def f(g, n):
        c = tint(col, g, 7, 0.07); a = np.arctan2(g[:, 2], g[:, 0]); r = np.hypot(g[:, 0], g[:, 2])
        c = mixc(c, 0xffffff, 0.1 * smooth(0.25, 0.5, nz(g, 6, 4)))
        return c if swirl is None else mixc(c, swirl, 0.85 * (np.abs(((r / R * 3.2 - a / math.tau) % 1) - 0.5) < 0.1) * (r < R * 0.75))
    return put(ob, MP, f)
def chunks(c, spread, k, cols, r=(0.04, 0.07), seed=1, h=0.0, sq=0.8, box_=0.4, sc=(1, 1), mat=None):
    """pieces of food heaped in the middle: some cut square, some round"""
    rnd = random.Random(seed)
    for i in range(k):
        q = rnd.uniform(*r); a = i * 2.4 + rnd.random() * 0.4; t = math.sqrt((i + 0.4) / k); x, z = math.cos(a) * t * spread * sc[0], math.sin(a) * t * spread * sc[1]; y = c[1] + h * (1 - t * t); m = M(T(c[0] + x, y, c[2] + z), RY(rnd.uniform(0, 6)), RX(rnd.uniform(-0.5, 0.5)), RZ(rnd.uniform(-0.5, 0.5))); col = rnd.choice(cols)
        if rnd.random() < box_: bx((0, 0, 0), (q * 1.7, q * 1.3, q * 1.4), col, mat or MP, m=m, b=0.012, edge=None)
        else: ball((0, 0, 0), (q, q * sq, q * 0.9), col, mat or MP, m=m, n=7)
def herbs(c, spread, k, col=0x4f9a34, seed=3, y=0.0, L=0.06):
    rnd = random.Random(seed)
    for i in range(k): a = rnd.uniform(0, 6.28); d = math.sqrt(rnd.random()) * spread; leaf(L, L * 0.38, col, M(T(c[0] + math.cos(a) * d, c[1] + y, c[2] + math.sin(a) * d), RY(rnd.uniform(0, 6)), RX(-0.25)))
def noodles(c, R, h, k, cols, seed=1, r=0.014, segs=5):
    rnd = random.Random(seed)
    for i in range(k):
        a = rnd.uniform(0, 6.28); q = rnd.uniform(0.25, 0.95) * R; da = rnd.uniform(0.5, 0.95) * rnd.choice((-1, 1)); pts = []
        for j in range(6): rr = q * (1 + 0.22 * math.sin(j * 1.9 + i)); pts.append((c[0] + math.cos(a + j * da) * rr, c[1] + h * (1 - (rr / R) ** 2 * 0.9) + rnd.uniform(-0.01, 0.02), c[2] + math.sin(a + j * da) * rr))
        tu(pts, r, cols[i % len(cols)], MP, segs=segs)
def spoon(m, col=0xb8c0c8, L=0.5, r=0.055, mat=None):
    k = mark(); ball((0, 0, 0), (r * 1.25, r * 0.42, r * 0.9), col, mat or MS, n=8, edge=0xffffff); tu([(r, 0.01, 0), (L * 0.5, 0.035, 0), (L, 0.02, 0)], r * 0.24, col, mat or MS, edge=0xffffff); since(k, m)
def fork(m, col=0xc0c8d0, L=0.5):
    k = mark(); bx((0.0, 0, 0), (0.06, 0.014, 0.085), col, MS, edge=0xffffff); [bx((-0.075, 0.006, z), (0.1, 0.012, 0.012), col, MS, b=0.002) for z in (-0.034, -0.011, 0.011, 0.034)]; tu([(0.03, 0, 0), (L * 0.5, 0.03, 0), (L, 0.012, 0)], 0.014, col, MS, edge=0xffffff); since(k, m)
def sticks(m, col=0x8a4424, L=0.9, gap=0.05):
    k = mark(); [put(sweep('c', [(-L / 2, 0, s * gap * 0.35), (L / 2, 0, s * gap)], lambda t: ellipse(0.009 + 0.008 * t, 0.009 + 0.008 * t, 6), n=10), MW, lambda g, n: mixc(tint(col, g, 20, 0.12), 0xe8c060, (np.abs(g[:, 0] - L * 0.38) < 0.02) * 0.9), edge=0xf0b080) for s in (-1, 1)]; since(k, m)
def loops(R, y, col, mat=None, r=0.026, w=0.09, edge=0xffffff, zs=(1, -1), ax='x'):
    for s in zs: tu([(s * R, y, -w), (s * (R + 0.09), y + 0.01, -w * 0.8), (s * (R + 0.09), y + 0.01, w * 0.8), (s * R, y, w)] if ax == 'x' else [(-w, y, s * R), (-w * 0.8, y + 0.01, s * (R + 0.09)), (w * 0.8, y + 0.01, s * (R + 0.09)), (w, y, s * R)], r, col, mat or MP, edge=edge)
def egg_half(m, r=0.075):
    k = mark(); ball((0, 0, 0), (r * 1.25, r * 0.55, r), 0xf4efe2, MP, n=9, edge=0xffffff); ball((0.008, r * 0.36, 0), (r * 0.62, r * 0.28, r * 0.56), 0xf0961c, MP, n=8); since(k, m)
MEAT, CARROT, POT, PEA = 0x7a3c22, 0xe8781c, 0xe0b45c, 0x5a9a34

def stew():
    go()                                                            # the big iron one, on three feet, with its bail and ladle
    vessel([(0.16, 0.1), (0.3, 0.13), (0.4, 0.25), (0.42, 0.38), (0.36, 0.5), (0.35, 0.54), (0.39, 0.57)], 0.045, rusty(0x3a3e44, 2, 0.3), 0x2a2c30, rim=0x6a727a, mat=MM, edge=0x9aa4ae)
    for i in range(3): a = i * 2.094 + 0.5; tu([(math.cos(a) * 0.26, 0.15, math.sin(a) * 0.26), (math.cos(a) * 0.32, 0.0, math.sin(a) * 0.32)], 0.035, 0x3a3e44, MM, edge=0x9aa4ae)
    broth(0.34, 0.46, 0x8a4418); chunks((0, 0.47, 0), 0.25, 17, [MEAT, 0x92502c, CARROT, CARROT, POT, POT, PEA], (0.045, 0.075), 4, h=0.05); herbs((0, 0.54, 0), 0.18, 5)
    tu([(-0.38, 0.5, 0), (-0.42, 0.72, -0.05), (-0.22, 0.92, -0.12), (0.0, 0.98, -0.14), (0.22, 0.92, -0.12), (0.42, 0.72, -0.05), (0.38, 0.5, 0)], 0.018, 0x7a828a, MM, edge=0xd8e0e8); [to((s * 0.39, 0.5, 0), 0.035, 0.014, 0x7a828a, MM, m=RX(math.pi / 2), nu=12, nv=5) for s in (-1, 1)]
    spoon(M(T(0.12, 0.52, 0.12), RY(-0.5), RZ(0.75)), 0x9a6434, 0.62, 0.085, MW); done('stew', 0.3)
def soup_pot():
    go()                                                            # red enamel, a cream lining, its lid leant on it
    E_ = lambda g, n: mixc(tint(0xc02c24, g, 9, 0.08), 0x1c1a1a, (nz(g, 9, 5) > 0.52) * 0.9)
    vessel([(0.3, 0.0), (0.36, 0.03), (0.375, 0.34), (0.395, 0.36)], 0.03, E_, 0xf0e8d4, rim=0x1e2024, edge=0xffb0a0); loops(0.37, 0.29, 0x1e2024, edge=0x8a929a)
    broth(0.345, 0.31, 0xe06a1c, swirl=0xffe8b8); chunks((0.05, 0.315, 0.02), 0.25, 9, [CARROT, 0xf0b040, PEA, 0xd83a20], (0.025, 0.045), 7, box_=0.3); herbs((-0.04, 0.33, 0.04), 0.14, 6, L=0.08)
    k = mark(); la(res([(0, 0.05), (0.2, 0.04), (0.36, 0.0), (0.385, -0.02), (0.36, -0.03), (0, 0.0)]), E_, MP, segs=28, edge=0xffb0a0); la([(0, 0.05), (0.03, 0.05), (0.025, 0.08), (0.06, 0.1), (0.05, 0.13), (0, 0.135)], 0x1e2024, MP, segs=12, edge=0x9aa2aa); since(k, M(T(0.33, 0.33, -0.27), RY(0.75), RX(-1.2))); done('soup_pot', 0.3)
def pot_rice():
    go()                                                            # a clay pot, rice heaped over its rim, the paddle stood in it
    B = lambda g, n: mixc(mixc(tint(0x8a5430, g, 8, 0.2), 0x2c3a3a, smooth(0.16, 0.24, g[:, 1]) * 0.85), 0xe8d8b0, (np.abs(g[:, 1] - 0.175 - 0.012 * np.sin(ang(g) * 12)) < 0.014) * 0.9)
    vessel([(0.2, 0.0), (0.22, 0.03), (0.4, 0.14), (0.44, 0.26), (0.42, 0.3)], 0.045, B, 0x3a2a20, rim=0x4a5a58, edge=0xe8c8a0); loops(0.42, 0.21, 0x3a4444, r=0.035, w=0.07, edge=0xa8b8b4)
    mo = mound((0, 0.29, 0), 0.375, 0.19, [0xf6f1e2, 0xffffff], 3, 18, 0.02); rnd = random.Random(4)
    for i in range(40): a = rnd.uniform(0, 6.28); d = math.sqrt(rnd.random()) * 0.34; y = 0.295 + 0.2 * math.sqrt(max(0, 1 - (d / 0.38) ** 2)); ball((0, 0, 0), (0.026, 0.012, 0.012), 0xfffef8, MC, m=M(T(math.cos(a) * d, y, math.sin(a) * d), RY(rnd.uniform(0, 6)), RZ(rnd.uniform(-0.6, 0.6))), n=4)
    k = mark(); ex([(0, -0.035), (0.3, -0.03), (0.36, -0.085), (0.5, -0.095), (0.58, -0.05), (0.58, 0.05), (0.5, 0.095), (0.36, 0.085), (0.3, 0.03), (0, 0.035)][::-1], 0.028, wood(0xc89050, 3), MW, edge=0xffe0a8, d=0.05); since(k, M(T(0.36, 0.74, -0.05), RY(2.9), RZ(-0.75))); done('pot_rice', 0.3, poly=3400)
def pot_pasta():
    go()                                                            # a tall steel pot boiled over with spaghetti
    ST = lambda g, n: mixc(tint(0x9aa4ae, g, 6, 0.1), 0xe8f0f8, (np.abs(ang(g) - 0.7) < 0.14) * 0.7)
    vessel([(0.28, 0.0), (0.32, 0.02), (0.325, 0.46), (0.345, 0.475)], 0.025, ST, 0x5a626a, rim=0xe0e8f0, mat=MS, edge=0xffffff); [tu([(s * 0.32, 0.36, -0.08), (s * 0.41, 0.38, -0.07), (s * 0.41, 0.38, 0.07), (s * 0.32, 0.36, 0.08)], 0.02, 0x24262a, MP, edge=0x8a929a) for s in (-1, 1)]
    mound((0, 0.44, 0), 0.3, 0.13, [0xd8a83c, 0xf0cc68], 3, 12, 0.05); noodles((0, 0.45, 0), 0.31, 0.16, 20, [0xf0cc68, 0xe0b04c, 0xf8dc88], 5, 0.016)
    for a in (0.4, 0.75, 1.15, 2.2, -1.9): c_, s_ = math.sin(a), math.cos(a); tu([(c_ * 0.2, 0.55, s_ * 0.2), (c_ * 0.33, 0.51, s_ * 0.33), (c_ * 0.365, 0.4, s_ * 0.365), (c_ * 0.355, 0.22 + 0.05 * a % 0.12, s_ * 0.355)], 0.016, 0xf0cc68, MP, segs=5)
    sa = ellipsoid('s', (0, 0.585, 0), (0.17, 0.06, 0.16), None, 12); displace(sa, lambda g, n: 0.03 * nz(g, 9, 4)); put(sa, MP, lambda g, n: tint(0xb82c18, g, 16, 0.3), edge=0xf08858)
    for x, z in ((-0.07, 0.03), (0.06, 0.06), (0.02, -0.07)): ball((x, 0.65, z), 0.055, 0x7a3a20, MP, n=8)
    herbs((0, 0.69, 0), 0.06, 3, L=0.08); fork(M(T(0.1, 0.66, -0.06), RY(0.5), RZ(0.95)), L=0.42); done('pot_pasta', 0.3)
def noodles_cooked():
    go()                                                            # a lacquer bowl; the sticks have hold of a lift of them
    vessel([(0.17, 0.0), (0.17, 0.05), (0.3, 0.12), (0.4, 0.25), (0.43, 0.36)], 0.03, lambda g, n: mixc(tint(0x1c1a20, g, 8, 0.1), 0xd8a838, (np.abs(g[:, 1] - 0.31) < 0.012) * 0.95), 0xb02a1c, rim=0xd8a838, edge=0x8a8490)
    broth(0.37, 0.27, 0xb8742c); noodles((0, 0.28, 0), 0.34, 0.07, 22, [0xf0d488, 0xe4c068, 0xfae4a8], 2, 0.016)
    for i in range(7): x = -0.045 + i * 0.015; tu([(x * 3.2 + 0.02, 0.32, 0.05 + 0.02 * (i % 3)), (x * 1.3 + 0.05, 0.5, 0.02), (x + 0.07, 0.7, 0.0), (x + 0.07, 0.78, -0.03), (x + 0.07, 0.68, -0.055)], 0.014, (0xf0d488, 0xfae4a8)[i % 2], MP, segs=5)
    sticks(M(T(0.34, 0.86, -0.01), RY(0.0), RZ(0.3)), 0x9a2a1c, 0.72, 0.05); rnd = random.Random(3)
    for i in range(11): a = i * 2.4; d = 0.08 + 0.02 * i; to((math.cos(a) * d, 0.345, math.sin(a) * d), 0.02, 0.008, (0x6ab83a, 0x9ad860)[i % 2], MP, m=RX(rnd.uniform(-0.5, 0.5)), nu=9, nv=4)
    done('noodles_cooked', 0.2)
def salad():
    go()                                                            # olive wood, torn leaves, the servers in it
    vessel([(0.2, 0.0), (0.24, 0.01), (0.4, 0.13), (0.47, 0.27)], 0.045, wood(0x9a6030, 4, 1), wood(0xb87c40, 6, 1), rim=0xe0b070, mat=MW, edge=0xf0c890)
    rnd = random.Random(6)
    for i in range(26):
        a = i * 2.4; d = 0.37 * math.sqrt((i + 0.5) / 26); c = (0x4f9a2c, 0x7cc040, 0x3a7a24, 0xa4d45c, 0x7a2c4a)[i % 5]
        sheet(lambda u, v: ((u - 0.5) * 0.24, 0.03 * math.sin(v * 12 + u * 3) + 0.05 * (2 * u - 1) ** 2, (v - 0.5) * 0.17 * math.sin(math.pi * (0.15 + 0.8 * u))), 6, 7, c, 0.012, edge=0xd8f0a0); xform(F.P['main'][-1], M(T(math.cos(a) * d, 0.28 + 0.13 * (1 - (d / 0.4) ** 2), math.sin(a) * d), RY(rnd.uniform(0, 6)), RX(rnd.uniform(-0.7, 0.7))))
    for x, z in ((0.12, 0.17), (-0.2, 0.1), (0.05, -0.16), (0.25, -0.03)): ball((x, 0.41, z), 0.058, 0xd8301c, MP, n=8, edge=0xffa088)
    for x, z in ((-0.03, 0.05), (-0.12, -0.12), (0.2, 0.1), (-0.27, -0.02)): k = mark(); cy((0, 0, 0), 0.07, 0.02, lambda g, n: np.where((np.hypot(g[:, 0], g[:, 2]) > 0.055)[:, None], C(0x3f7a28, len(g)), C(0xd8ecb0, len(g))), MP, segs=14); since(k, M(T(x, 0.43, z), RX(0.5), RZ(0.3)))
    spoon(M(T(-0.16, 0.42, -0.1), RY(2.6), RZ(0.6)), 0xc08444, 0.55, 0.075, MW); fork(M(T(0.12, 0.44, -0.16), RY(0.9), RZ(0.7)), 0xc08444, 0.52); done('salad', 0.24)
def loaf(pts, h, crumb, crust, m, seed=0, rim=0.05):
    ob = extrude('l', pts[::-1] if sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) > 0 else pts, h, None, bevel=0.012); dense(ob, 0.035); P2 = np.array(pts, float)
    def f(g, n):
        q = g[:, [0, 2]]; d = np.full(len(g), 9.0)
        for a, b in zip(P2, np.roll(P2, -1, 0)): ab = b - a; t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); d = np.minimum(d, np.hypot(*(q - (a + t[:, None] * ab)).T))
        c = mixc(tint(crumb, g, 16, 0.1, seed), 0xb88a48, (nz(g, 26, seed + 4) > 0.33) * 0.6); return mixc(c, crust, np.where(np.abs(n[:, 1]) > 0.6, smooth(rim, rim * 0.4, d), 1.0))
    xform(ob, m); return put(ob, MC, f, edge=0xe0a058)
SLICE = [(-0.42, -0.3), (0.12, -0.31), (0.2, -0.4), (0.36, -0.38), (0.46, -0.22), (0.48, 0.0), (0.46, 0.22), (0.36, 0.38), (0.2, 0.4), (0.12, 0.31), (-0.42, 0.3)]
def bread_slice():
    go()                                                            # cut thick; butter going soft on it, one bite of crust gone
    loaf(SLICE, 0.13, 0xecd09a, 0x9a5422, M(T(0, 0.0, 0)), 1); bu = slab('b', 0.13, 0.1, 0.055, r=0.02, sq=4, y0=0.128, step=0.03); put(bu, MP, 0xf8d850, m=None, edge=0xfff4b0) if False else put(bu, MP, 0xf8d850, edge=0xfff4b0)
    me = ellipsoid('m', (0.03, 0.13, 0.04), (0.23, 0.014, 0.17), None, 12); displace(me, lambda g, n: 0.03 * nz(g * np.array([1, 0, 1]), 8, 3)); put(me, MP, 0xf4e08a); crumbs((-0.1, 0, 0.42), 0.4, 9, [0xc88a44, 0xecd09a], (0.012, 0.024), 5); done('bread_slice', 0.13)
def sandwich():
    go()                                                            # cut corner to corner, both halves stood to show the filling
    tri = [(-0.36, -0.36), (0.36, 0.36), (-0.36, 0.36)]; inn = [(-0.34, -0.31), (0.31, 0.34), (-0.34, 0.34)]
    for s, mm in enumerate((M(T(0.1, 0.0, 0.1), RY(-0.75)), M(T(-0.12, 0.0, -0.26), RY(-0.62)))):
        k = mark(); loaf(tri, 0.1, 0xecd09a, 0x9a5422, T(0, 0, 0), 1 + s, 0.04); loaf(tri, 0.1, 0xecd09a, 0x9a5422, T(0, 0.27, 0), 3 + s, 0.04)
        sheet(lambda u, v: (-0.4 + 0.78 * u, 0.115 + 0.022 * math.sin(v * 26 + u * 17), -0.4 + 0.8 * u + (0.42 - 0.8 * u + 0.4) * v * 0.98 - 0.0), 16, 18, 0x74b83c, 0.018, edge=0xd0f0a0)
        ex(inn[::-1], 0.035, 0xe08070, MP, T(0, 0.135, 0), edge=0xffd0c0); ex([(x * 1.05, z * 1.05) for x, z in inn][::-1], 0.026, 0xf4b028, MP, T(0, 0.172, 0), edge=0xffe890); [cy((x, 0.215, z), 0.1, 0.03, 0xd03420, MP, segs=14, edge=0xff9880) for x, z in ((-0.18, 0.2), (0.03, 0.18), (-0.2, 0.0))]; ex([(x * 1.02, z * 1.02) for x, z in inn][::-1], 0.03, 0xf0b0a0, MP, T(0, 0.235, 0), edge=0xffe0d8)
        since(k, mm)
    cy((0.02, 0.44, 0.18), 0.009, 0.34, 0xe0b878, MW, segs=6); ball((0.02, 0.6, 0.18), (0.042, 0.052, 0.042), 0x7a9a2c, MP, n=8); ball((0.045, 0.61, 0.21), 0.017, 0xd83a20, MP, n=5); done('sandwich', 0.18)
def jar(R, h, col, art=None, lid=0xd8a838, neck=0.86, y0=0.0, segs=26, base=None, m=None):
    pr = res([(0, 0), (R * 0.86, 0), (R, 0.04), (R, h * 0.78), (R * neck, h * 0.92), (R * neck, h), (0, h)], 0.035)
    return la(pr, (lambda g, n: art(glass(col, g, n), g, n)) if art else (lambda g, n: glass(col, g, n)), MP, m, segs=segs, edge=0xffffff)
def pickle_jar():
    go()
    def art(c, g, n):
        a = ang(g) * 0.3; i = np.floor(a / 0.125); u = (a / 0.125) % 1 - 0.5; v = (g[:, 1] - 0.36 - 0.03 * np.sin(i * 2.3)) / 0.27
        on = (u / 0.42) ** 2 + np.abs(v) ** 3 < 1; c = np.where(on[:, None], mixc(tint(0x5c8a24, g, 20, 0.2), 0xb4d45c, (nz(g, 34, 3) > 0.25) * 0.7), c); return mixc(c, 0xffffff, 0.55 * smooth(0.12, 0.03, np.abs(ang(g) - 0.85)))
    jar(0.3, 0.72, 0xa8b04c, art); cy((0, 0.77, 0), 0.285, 0.1, 0x3a8a44, MP, segs=26, edge=0xb0e8b0); [bx((math.cos(i / 22 * math.tau) * 0.287, 0.77, math.sin(i / 22 * math.tau) * 0.287), (0.012, 0.08, 0.02), 0x2a6a34, MP, m=None, b=0.002) for i in range(22)]
    pk = skin_tube('p', [(-0.18, 0, 0), (-0.05, 0.02, 0.02), (0.1, 0.02, 0.01), (0.2, 0, -0.03)], [0.05, 0.075, 0.075, 0.045], 2, n=18); displace(pk, lambda g, n: 0.012 * np.maximum(0, nz(g, 24, 2))); xform(pk, M(T(0.22, 0.075, 0.34), RY(0.4))); put(pk, MP, lambda g, n: mixc(tint(0x5c8a24, g, 20, 0.2), 0xb4d45c, (nz(g, 30, 3) > 0.2) * 0.6), edge=0xd8f08a)
    k = mark(); cy((0, 0, 0), 0.075, 0.03, lambda g, n: np.where((np.hypot(g[:, 0], g[:, 2]) > 0.058)[:, None], C(0x4a7420, len(g)), C(0xc8d880, len(g))), MP, segs=14); since(k, M(T(-0.2, 0.05, 0.37), RX(0.5))); done('pickle_jar', 0.15)
def salted_eggs():
    go()                                                            # a crock of them in straw, one cut to its yolk
    vessel([(0.24, 0.0), (0.27, 0.02), (0.34, 0.16), (0.33, 0.28), (0.3, 0.33), (0.33, 0.37)], 0.04, lambda g, n: mixc(tint(0xb8b09a, g, 9, 0.12), 0x3a5a86, (np.abs(g[:, 1] - 0.2) < 0.012 + 0.016 * np.sin(ang(g) * 9)) * 0.9), 0x6a5a44, rim=0x3a5a86, edge=0xf8f0dc)
    rnd = random.Random(2)
    for i in range(26): a = rnd.uniform(0, 6.28); tu([(math.cos(a) * 0.2, 0.33, math.sin(a) * 0.2), (math.cos(a + 0.3) * 0.31, 0.41, math.sin(a + 0.3) * 0.31), (math.cos(a + 0.5) * 0.4, 0.36 + rnd.uniform(-0.04, 0.06), math.sin(a + 0.5) * 0.4)], 0.008, (0xe0b850, 0xf0d070, 0xb88a30)[i % 3], MC, segs=4)
    for i, (x, y, z) in enumerate(((0.12, 0.4, 0.1), (-0.13, 0.4, 0.08), (0.0, 0.4, -0.14), (0.02, 0.5, 0.02))): ball((0, 0, 0), (0.12, 0.092, 0.092), lambda g, n: mixc(tint(0xc8d8d4, g, 12, 0.06), 0x8aa09c, (nz(g, 40, 4) > 0.42) * 0.6), MP, m=M(T(x, y, z), RY(i * 1.3), RZ(0.3)), n=12)
    egg_half(M(T(0.34, 0.07, 0.3), RY(0.4), RX(0.35)), 0.095); egg_half(M(T(0.12, 0.055, 0.42), RY(1.3), RX(0.15)), 0.095); done('salted_eggs', 0.16)
def crater(c, g, seeds, col, dark):
    for (p, r) in seeds: d = np.linalg.norm(g - np.array(p), axis=1); c = mixc(mixc(c, dark, smooth(r, r * 0.7, d) * 0.8), col, (np.abs(d - r) < r * 0.16) * 0.8)
    return c
def wedge_wheel(R, h, a0, a1, rind, paste, seg=30):
    """a cheese with a slice out of it"""
    rows = []; A = np.linspace(a0, a1, seg)
    for a in A: rows.append([(0, 0, 0)] + [(math.cos(a) * r, y, math.sin(a) * r) for r, y in [(R * t, 0) for t in np.linspace(0.12, 0.96, 8)] + [(R, h * 0.08), (R * 1.01, h * 0.35), (R * 1.01, h * 0.65), (R, h * 0.92)] + [(R * t, h) for t in np.linspace(0.96, 0.12, 8)]] + [(0, h, 0)])
    ob = grid_mesh('w', rows)
    for a, s in ((a0, 1), (a1, -1)):
        g2 = grid_mesh('c', [[(math.cos(a) * r, y, math.sin(a) * r) for y in np.linspace(0.0, h, 8)][::s] for r in np.linspace(0, R, 16)]); put(g2, MP, paste, edge=0xffffff)
    recalc(ob); return put(ob, MP, rind, edge=0xffffff)
def moon_cheese():
    go()                                                            # a small moon of a cheese, pale and pitted, its slice drawn out
    rnd = random.Random(8); cr = [((math.cos(a) * d, 0.3, math.sin(a) * d), r) for a, d, r in ((0.6, 0.22, 0.09), (2.2, 0.26, 0.07), (3.4, 0.16, 0.1), (4.4, 0.3, 0.06), (5.4, 0.25, 0.085), (1.4, 0.34, 0.05))] + [((math.cos(a) * 0.42, 0.15, math.sin(a) * 0.42), 0.06) for a in (0.9, 2.6, 4.0, 5.0)]
    P_, V_ = 0xb8a8dc, 0x7a64ac; w = wedge_wheel(0.42, 0.3, 2.0, 7.5, lambda g, n: crater(tint(P_, g, 8, 0.1), g, cr, 0xe8dcff, V_), lambda g, n: crater(tint(0xf0e8c8, g, 14, 0.06), g, [((math.cos(a) * d, y, math.sin(a) * d), 0.035) for a in (2.0, 7.5) for d, y in ((0.12, 0.1), (0.25, 0.2), (0.33, 0.08))], 0xfffce8, 0xb8a878))
    k = mark(); wedge_wheel(0.42, 0.3, 1.25, 1.95, lambda g, n: tint(P_, g, 8, 0.1), 0xf0e8c8, 10); since(k, T(0.1, 0, 0.2)); ball((-0.42, 0.035, 0.34), (0.05, 0.035, 0.04), 0xf0e8c8, MP, n=6); done('moon_cheese', 0.18)
def cheese():
    go()                                                            # a wedge in red wax, holes right through its face, a knife in it
    Y_ = 0xf0b030; h = 0.42; tri = [(-0.5, 0.0), (0.42, 0.3), (0.5, 0.0), (0.42, -0.3)]
    holes = [((0.05, 0.16, 0.18), 0.06), ((0.22, 0.3, 0.235), 0.05), ((-0.15, 0.3, 0.115), 0.04), ((0.32, 0.12, 0.267), 0.045), ((-0.22, 0.12, 0.09), 0.03), ((0.0, 0.42, 0.04), 0.05), ((0.25, 0.42, -0.08), 0.06), ((-0.2, 0.42, 0.0), 0.035), ((0.1, 0.42, 0.13), 0.03)]
    ob = extrude('c', tri[::-1], h, None, bevel=0.012); dense(ob, 0.028)
    def dig(g, n):
        d = np.zeros(len(g))
        for p, r in holes: q = np.linalg.norm(g - np.array(p), axis=1); d -= np.sqrt(np.maximum(0, r * r - q * q)) * 0.9
        return d
    displace(ob, dig)
    def f(g, n):
        c = tint(Y_, g, 9, 0.08)
        for p, r in holes: q = np.linalg.norm(g - np.array(p), axis=1); c = mixc(c, 0xa86410, smooth(r * 1.05, r * 0.75, q) * 0.85)
        return np.where((g[:, 0] > 0.415)[:, None], tint(0xb82a1e, g, 9, 0.12), c)
    put(ob, MP, f, edge=0xfff0a0); k = mark(); ex([(0, -0.012), (0.26, -0.045), (0.3, 0.0), (0.26, 0.012), (0, 0.012)][::-1], 0.012, 0xc8d0d8, MS, edge=0xffffff); cy((-0.09, 0.006, 0), 0.024, 0.2, 0x5a3018, MW, axis='x', segs=8, edge=0xd89858); since(k, M(T(0.02, 0.62, -0.05), RY(0.5), RZ(-1.15))); crumbs((-0.1, 0, 0.36), 0.2, 6, [Y_], (0.015, 0.03), 2); done('cheese', 0.17)
def potted_meat():
    go()                                                            # a little clip-top crock, a knife across it, a cracker spread
    vessel([(0.22, 0.0), (0.25, 0.02), (0.25, 0.24), (0.27, 0.26)], 0.03, lambda g, n: label(tint(0xd8cdb0, g, 9, 0.08), g, 0.06, 0.2, 0.8, 0x8a3a30, art_lines(0xf0d8a0, 0xf4ead0)), 0xe8dcc0, rim=0xb04a2c, edge=0xffffff)
    me = ellipsoid('m', (0, 0.235, 0), (0.225, 0.045, 0.225), None, 14); displace(me, lambda g, n: 0.02 * nz(g, 10, 3)); put(me, MP, lambda g, n: hexmix(0xb87064, 0xe0a090, smooth(-0.3, 0.3, nz(g, 15, 4))))
    k = mark(); la(res([(0, 0), (0.25, 0), (0.26, 0.03), (0.2, 0.06), (0, 0.075)]), 0xd8cdb0, MP, segs=26, edge=0xffffff); to((0, 0.005, 0), 0.235, 0.018, 0xc8502c, MC, nu=26, nv=6); since(k, M(T(0, 0.27, -0.27), RX(-1.9)))
    tu([(-0.26, 0.17, 0.02), (-0.31, 0.22, -0.05), (-0.29, 0.31, -0.22), (-0.24, 0.36, -0.3)], 0.013, 0xb8c0c8, MS, edge=0xffffff); tu([(0.26, 0.17, 0.02), (0.31, 0.22, -0.05), (0.29, 0.31, -0.22), (0.24, 0.36, -0.3)], 0.013, 0xb8c0c8, MS, edge=0xffffff)
    k = mark(); bx((0, 0.015, 0), (0.26, 0.03, 0.24), lambda g, n: mixc(tint(0xe0a850, g, 14, 0.12), 0x7a4a1c, (np.hypot(((g[:, 0] * 14) % 1) - 0.5, ((g[:, 2] * 14) % 1) - 0.5) < 0.2) * 0.8), MC, b=0.008, edge=0xf8d890, d=0.03); ball((0, 0.04, 0), (0.09, 0.025, 0.07), 0xd08c7c, MP, n=8); since(k, M(T(0.4, 0.0, 0.18), RY(0.5)))
    k = mark(); ex([(0, -0.02), (0.2, -0.035), (0.26, 0.0), (0.2, 0.02), (0, 0.018)][::-1], 0.012, 0xc8d0d8, MS, edge=0xffffff); cy((-0.13, 0.006, 0), 0.026, 0.27, 0x4a2a16, MW, axis='x', segs=8, edge=0xc89058); since(k, M(T(0.05, 0.3, 0.08), RY(-0.5), RZ(0.12))); done('potted_meat', 0.17)
def sugar_water():
    go()                                                            # a wire-stoppered bottle, sugar still falling through it, two lumps beside
    la(res([(0, 0), (0.17, 0), (0.19, 0.03), (0.19, 0.42), (0.13, 0.56), (0.075, 0.64), (0.07, 0.78), (0.085, 0.79), (0.085, 0.83), (0, 0.83)], 0.03), lambda g, n: mixc(mixc(glass(0x9cc8d4, g, n, 0.6), 0xffffff, smooth(0.14, 0.02, g[:, 1]) * 0.75), 0xffffff, ((nz(g, 40, 2) > 0.38) & (g[:, 1] < 0.4)) * 0.6), MP, segs=22, edge=0xffffff)
    la(res([(0, 0), (0.06, 0), (0.075, 0.03), (0.06, 0.07), (0, 0.085)]), 0xe8e0d0, MP, T(0, 0.835, 0), segs=14, edge=0xffffff); to((0, 0.84, 0), 0.075, 0.014, 0xc84a2c, MC, nu=16, nv=5)
    for s in (-1, 1): tu([(s * 0.075, 0.72, 0), (s * 0.12, 0.78, 0.01), (s * 0.1, 0.88, 0), (0, 0.905, 0)], 0.009, 0x9aa4ac, MS, edge=0xffffff)
    for x, z, a in ((0.3, 0.12, 0.4), (0.22, 0.27, 1.1), (0.33, 0.2, 0.8)): bx((0, 0, 0), (0.1, 0.1, 0.1), lambda g, n: mixc(tint(0xfaf6ea, g, 30, 0.12), 0xc8c4b8, (nz(g, 50, 3) > 0.3) * 0.5), MC, m=M(T(x, 0.05 + (0.1 if a == 0.8 else 0), z), RY(a)), b=0.006, edge=0xffffff, d=0.03)
    crumbs((0.2, 0, 0.3), 0.18, 9, [0xffffff], (0.008, 0.016), 3); done('sugar_water', 0.18)
def hush_tea():
    go()                                                            # a tea glass in its brass holder, mint standing in it
    la(res([(0, 0.05), (0.17, 0.05), (0.18, 0.08), (0.2, 0.56), (0.185, 0.565), (0.18, 0.5), (0, 0.5)], 0.03), lambda g, n: np.where((g[:, 1] > 0.5)[:, None], C(0xd8ecec, len(g)), glass(0x8a6ab0, g, n, 0.5)), MP, segs=22, edge=0xffffff)
    vessel([(0.2, 0.0), (0.21, 0.02), (0.19, 0.06), (0.2, 0.24), (0.21, 0.26)], 0.02, lambda g, n: mixc(tint(BRASS, g, 9, 0.12), 0x5a3810, (np.abs(np.sin(ang(g) * 7)) * (np.abs(g[:, 1] - 0.15) < 0.06) > 0.75) * 0.9), BRASS, mat=MS, edge=0xfff0b0)
    tu([(0, 0.24, 0.2), (0.0, 0.26, 0.34), (0.0, 0.16, 0.39), (0.0, 0.06, 0.3), (0, 0.06, 0.2)], 0.02, BRASS, MS, edge=0xfff0b0); xform(F.P['main'][-1], RY(1.1))
    broth(0.18, 0.51, 0x9a7cc4)
    for i, (x, z, a) in enumerate(((0.05, 0.03, 0.2), (-0.05, 0.02, -0.35))):
        k = mark(); tu([(0, 0, 0), (0.01, 0.16, 0), (0, 0.34, 0.01)], 0.011, 0x5a7a3a, MC, segs=5)
        for j in range(8): leaf(0.12 - 0.007 * j, 0.045, (0x5cae7c, 0x8ad8a0)[j % 2], M(T(0, 0.13 + j * 0.028, 0), RY(j * 1.9), RX(-0.35 - 0.05 * j)))
        [ball((0, 0.345 + 0.02 * j, 0), 0.02 - 0.003 * j, 0xb088e0, MC, n=5) for j in range(4)]; since(k, M(T(x, 0.45, z), RZ(a)))
    done('hush_tea', 0.17)
def tea_brewed():
    go()                                                            # a china cup on its saucer, the bag's string over the side, lemon
    ch = lambda g, n: mixc(tint(0xf0ece0, g, 8, 0.05), 0x2f6a5a, ((np.abs(g[:, 1] - 0.3) < 0.012) | ((np.abs(g[:, 1] - 0.2) < 0.05) & (np.abs(np.sin(ang(g) * 5)) > 0.86))) * 0.9)
    vessel([(0.16, 0.0), (0.18, 0.01), (0.36, 0.06), (0.42, 0.085)], 0.022, 0xe8e4d6, lambda g, n: mixc(tint(0xf0ece0, g, 8, 0.05), 0x2f6a5a, (np.abs(np.hypot(g[:, 0], g[:, 2]) - 0.37) < 0.014) * 0.9), rim=0xd8a838, edge=0xffffff)
    k = mark(); vessel([(0.11, 0.0), (0.12, 0.03), (0.19, 0.08), (0.25, 0.19), (0.27, 0.33)], 0.022, ch, 0xf4f0e6, rim=0xd8a838, edge=0xffffff); put(lathe('b', res([(0, 0.26), (0.235, 0.26), (0.235, 0.28), (0, 0.28)], 0.03), 28), MP, lambda g, n: hexmix(0x9a5424, 0x5e2c10, smooth(0.17, 0.23, np.hypot(g[:, 0], g[:, 2])))); tu([(0.25, 0.28, 0), (0.36, 0.3, 0), (0.4, 0.2, 0), (0.33, 0.11, 0), (0.22, 0.13, 0)], 0.019, 0xf0ece0, MP, edge=0xffffff)
    tu([(-0.1, 0.285, 0.1), (-0.17, 0.33, 0.21), (-0.19, 0.24, 0.225), (-0.2, 0.14, 0.23)], 0.007, 0xffffff, MC, segs=4); bx((-0.2, 0.11, 0.235), (0.075, 0.075, 0.012), 0xc83a24, MC, b=0.003, edge=0xffe0b0); since(k, T(0, 0.03, 0))
    k = mark(); cy((0, 0, 0), 0.075, 0.022, lambda g, n: np.where((np.hypot(g[:, 0], g[:, 2]) > 0.06)[:, None], C(0xf0b818, len(g)), mixc(tint(0xf8e880, g, 14, 0.06), 0xffffff, (np.abs(np.sin(np.arctan2(g[:, 2], g[:, 0]) * 4)) < 0.2) * 0.8)), MP, segs=18); since(k, M(T(0.1, 0.105, 0.31), RX(0.22))); spoon(M(T(0.28, 0.09, 0.16), RY(1.0)), L=0.32, r=0.045); done('tea_brewed', 0.17)
def dish_ramen():
    go()                                                            # deep blue-and-white, everything laid out on the broth
    wv = lambda g, n: mixc(tint(0xf0ece0, g, 7, 0.05), 0x24488c, ((np.abs(g[:, 1] - 0.24 - 0.035 * np.sin(ang(g) * 10)) < 0.022) | (g[:, 1] > 0.33) | (g[:, 1] < 0.05)) * 0.92)
    vessel([(0.16, 0.0), (0.17, 0.05), (0.3, 0.1), (0.42, 0.24), (0.46, 0.36)], 0.03, wv, 0xf4f0e4, rim=0x24488c, edge=0xffffff); broth(0.41, 0.31, 0xc8822c); noodles((0.05, 0.315, -0.05), 0.3, 0.04, 16, [0xf4dc90, 0xe8c870], 4, 0.016)
    egg_half(M(T(0.17, 0.35, 0.13), RY(0.6)), 0.085); egg_half(M(T(0.03, 0.35, 0.22), RY(1.3)), 0.085)
    for i, (x, z) in enumerate(((-0.2, 0.12), (-0.13, 0.04), (-0.23, 0.01))): k = mark(); cy((0, 0, 0), 0.115, 0.028, lambda g, n: mixc(tint(0xd88a64, g, 12, 0.14), 0x8a3a1c, (np.hypot(g[:, 0], g[:, 2]) > 0.09) * 0.9 + (np.abs(np.hypot(g[:, 0], g[:, 2]) - 0.05) < 0.012) * 0.6), MP, segs=16, edge=0xffc8a8); since(k, M(T(x, 0.355 + i * 0.018, z), RX(0.2), RZ(-0.15)))
    k = mark(); cy((0, 0, 0), 0.085, 0.024, lambda g, n: mixc(tint(0xfaf6ee, g, 9, 0.04), 0xe8608a, (np.abs(((np.hypot(g[:, 0], g[:, 2]) * 24 + np.arctan2(g[:, 2], g[:, 0]) / math.tau) % 1) - 0.5) < 0.17) * (np.hypot(g[:, 0], g[:, 2]) < 0.062) * 0.95), MP, segs=20, edge=0xffffff); since(k, M(T(0.23, 0.36, -0.08), RX(0.2)))
    for i in range(3): k = mark(); bx((0, 0, 0), (0.17, 0.26, 0.012), lambda g, n: mixc(tint(0x1c3626, g, 22, 0.3), 0x4a7a4a, (nz(g, 40, 3) > 0.3) * 0.6), MC, b=0.003, edge=0x6a9a6a, d=0.05); since(k, M(T(-0.05 + i * 0.09, 0.42, -0.3 + 0.015 * i), RY(-0.15 + 0.12 * i), RX(-0.25)))
    for i in range(12): a = i * 2.4; to((0.0 + math.cos(a) * 0.012 * i, 0.375, 0.02 + math.sin(a) * 0.01 * i), 0.019, 0.008, (0x5cae34, 0xa0e060)[i % 2], MP, nu=9, nv=4)
    sticks(M(T(0.05, 0.385, 0.36), RY(0.12)), 0x9a2a1c, 0.95, 0.045); done('dish_ramen', 0.24)
def plate(R, rim, face=0xf0ece0, back_=0xd8d4c8, sc=(1, 1), h=0.06, edge=0xffffff):
    vessel([(R * 0.55, 0.0), (R * 0.6, 0.012), (R * 0.78, 0.025), (R, h)], 0.022, back_, lambda g, n: mixc(tint(face, g, 7, 0.05), rim, (np.abs(np.hypot(g[:, 0] / sc[0], g[:, 2] / sc[1]) - R * 0.92) < R * 0.035) * 0.95), rim=rim, sc=sc, edge=edge)
def dish_pepper_omelette():
    go(); plate(0.45, 0x2a5a9a)
    def fn(u, v): a = (v - 0.5) * 2; x = (u - 0.5) * 0.66; w = 0.2 * math.sqrt(max(0.02, 1 - (2 * u - 1) ** 2 * 0.92)); return (x, 0.04 + 0.13 * (1 - abs(a) ** 2.4) * math.sqrt(max(0.05, 1 - (2 * u - 1) ** 2)), a * w + 0.05 * math.sin(u * 3.1))
    sheet(fn, 26, 20, lambda g, n, u, v: mixc(mixc(tint(0xf4c03c, g, 10, 0.08), 0xa85c18, smooth(0.1, 0.4, nz(g, 9, 4)) * 0.75), 0xfff0a0, (np.abs(v - 0.86) < 0.05) * 0.6), 0.04, edge=0xfff0a0)
    chunks((0.02, 0.16, 0.15), 0.2, 11, [0xd8301c, 0x5cae2c, 0xf0901c], (0.026, 0.04), 5, box_=0.8, sc=(1.1, 0.35)); herbs((-0.05, 0.17, 0.02), 0.16, 5, L=0.06); k = mark(); [leaf(0.13, 0.05, (0x4f9a2c, 0x7cc040)[i % 2], M(T(0.02 * i, 0, 0), RY(i * 1.4), RX(-0.4))) for i in range(5)]; since(k, T(-0.24, 0.05, -0.2)); ball((-0.17, 0.08, -0.25), 0.04, 0xd8301c, MP, n=7)
    fork(M(T(0.3, 0.09, 0.2), RY(-0.5)), L=0.42); done('dish_pepper_omelette', 0.24)

# ------------------------------------------------------------------------------------------------ the stove's own
def dish_seared():
    go()                                                            # a sizzle platter on its board: the cutlet, sliced, pink
    bx((0, 0.03, 0), (1.0, 0.06, 0.6), wood(0x9a6030, 3), MW, b=0.03, edge=0xf0c080, d=0.06); vessel([(0.3, 0.06), (0.36, 0.075), (0.4, 0.12)], 0.022, 0x2c2e34, 0x34373e, rim=0x7a828c, mat=MM, sc=(1.06, 0.62), edge=0x9aa4b0)
    for i in range(5):
        k = mark(); s = slab('s', 0.062, 0.15, 0.1, r=0.03, sq=3, step=0.02); put(s, MP, lambda g, n: np.where((np.abs(n[:, 0]) > 0.6)[:, None], mixc(tint(0xd86a58, g, 12, 0.12), 0x6a2e18, smooth(0.075, 0.1, g[:, 1]) + smooth(0.03, 0.0, g[:, 1])), mixc(tint(0x6a3218, g, 14, 0.2), 0x2c140a, (np.sin((g[:, 2] + g[:, 0]) * 70) > 0.6) * 0.8)), edge=0xd89060); since(k, M(T(-0.23 + i * 0.105, 0.1, 0.02 * (i % 2)), RZ(-0.35)))
    bx((0.0, 0.225, 0.0), (0.09, 0.04, 0.08), 0xf8d850, MP, m=None, b=0.008, edge=0xfff4b0); k = mark(); tu([(-0.18, 0, 0), (0, 0.02, 0.01), (0.2, 0.01, 0)], 0.01, 0x5a4a24, MC, segs=5); [leaf(0.07, 0.014, (0x3f7a3a, 0x6aa45a)[i % 2], M(T(-0.16 + i * 0.024, 0.012, 0), RY(1.2 if i % 2 else -1.2), RX(-0.5))) for i in range(15)]; since(k, M(T(0.24, 0.13, 0.12), RY(0.6))); chunks((-0.3, 0.12, 0.1), 0.05, 4, [0xd83020], (0.03, 0.036), 2, box_=0); done('dish_seared', 0.25)
def pan(R, col, handle=True, inside=None, m=None):
    vessel([(R * 0.82, 0.0), (R * 0.86, 0.01), (R, 0.12)], 0.028, rusty(col, 3, 0.25), inside or 0x2a2c30, rim=0x6a727a, mat=MM, edge=0x9aa4ae)
    if handle: h = sweep('h', [(R * 0.95, 0.09, 0), (R * 1.3, 0.13, 0), (R * 1.9, 0.15, 0)], lambda t: ellipse(0.018, 0.034 + 0.014 * math.sin(t * 3), 8), n=14); put(h, MM, rusty(col, 5, 0.2), edge=0x9aa4ae); to((R * 1.92, 0.15, 0), 0.03, 0.012, col, MM, nu=12, nv=5)
def dish_hash():
    go(); pan(0.34, 0x3a3e44); mound((0, 0.05, 0), 0.29, 0.08, [0x9a5a24, 0xd89a40], 3, 12, 0.05); chunks((0, 0.1, 0), 0.24, 26, [0xe8b048, 0xd08c30, 0xf0c468, 0x8a4422, 0xb83820, 0x5a9a34], (0.03, 0.048), 5, h=0.06, box_=0.75)
    eg = ellipsoid('e', (0.02, 0.185, 0.03), (0.15, 0.018, 0.13), None, 14); displace(eg, lambda g, n: 0.035 * nz(g * np.array([1, 0, 1]), 9, 5) * (np.hypot(g[:, 0] - 0.02, g[:, 2] - 0.03) > 0.06)); put(eg, MP, lambda g, n: mixc(tint(0xf8f4e8, g, 8, 0.04), 0xc07828, smooth(0.11, 0.15, np.hypot(g[:, 0] - 0.02, g[:, 2] - 0.03)) * 0.8), edge=0xffffff); ball((0.03, 0.205, 0.03), (0.06, 0.04, 0.058), 0xf4a014, MP, n=9, edge=0xffe078); herbs((0, 0.22, 0), 0.14, 5, L=0.05); done('dish_hash', 0.28)
def dish_garden():
    go()                                                            # a yellow gratin dish with ears; everything that grows under the tubes
    vessel([(0.32, 0.0), (0.35, 0.02), (0.4, 0.15), (0.42, 0.17)], 0.03, 0xe0a820, 0xf4e8c8, rim=0xffe078, sc=(1, 0.7), edge=0xffe89a); [bx((s * 0.45, 0.145, 0), (0.12, 0.035, 0.2), 0xe0a820, MP, b=0.03, edge=0xffe89a) for s in (-1, 1)]
    mound((0, 0.1, 0), 0.34, 0.09, [0x4f8a2c, 0x8ab840], 4, 12, 0.06); xform(F.P['main'][-1], S(1, 1, 0.68))
    for i in range(6): x = -0.26 + i * 0.105; z = 0.06 * (-1) ** i; cy((x * 0.9, 0.12, z), 0.018, 0.09, 0xa8d078, MP, segs=7); mm = ellipsoid('b', (x * 0.9, 0.2, z), (0.062, 0.05, 0.058), None, 9); displace(mm, lambda g, n: 0.02 * nz(g, 34, 2)); put(mm, MC, lambda g, n: hexmix(0x2f7a28, 0x7cc83c, smooth(-0.2, 0.3, nz(g, 34, 5))), edge=0xc0f080)
    for x, z in ((0.1, 0.15), (-0.15, 0.13), (0.24, 0.02), (-0.28, -0.03), (0.03, -0.13)): k = mark(); cy((0, 0, 0), 0.05, 0.03, 0xf07c1c, MP, segs=12, edge=0xffc070); since(k, M(T(x, 0.2, z), RX(0.6), RZ(0.4)))
    for x, z, a in ((-0.03, 0.12, 0.3), (0.18, -0.09, 1.2), (-0.21, 0.02, 2.0)): tu([(x - 0.07 * math.cos(a), 0.2, z - 0.07 * math.sin(a)), (x, 0.235, z), (x + 0.07 * math.cos(a), 0.2, z + 0.07 * math.sin(a))], 0.018, 0xd82c1c, MP, segs=6, edge=0xff9a80)
    done('dish_garden', 0.25)
def dish_stew():
    go()                                                            # a lidded brown crock, the lid pushed back, a heel of bread
    GL = lambda g, n: mixc(tint(0x7a4220, g, 8, 0.16), 0xe8c88a, smooth(0.235, 0.29, g[:, 1] + 0.02 * np.sin(ang(g) * 7)) * 0.95)
    vessel([(0.2, 0.0), (0.24, 0.02), (0.32, 0.13), (0.31, 0.25), (0.28, 0.31), (0.3, 0.34)], 0.032, GL, 0xd8b880, rim=0x5a2c14, edge=0xf0d0a0); loops(0.31, 0.2, 0x7a4220, r=0.026, w=0.06, edge=0xe8b888, zs=(-1,)); tu([(0.3, 0.27, 0), (0.44, 0.29, 0), (0.46, 0.17, 0), (0.31, 0.12, 0)], 0.028, 0x7a4220, MP, edge=0xe8b888)
    broth(0.265, 0.29, 0x7a3a16); chunks((0.02, 0.3, 0.05), 0.17, 9, [MEAT, CARROT, POT, 0xc8a050], (0.035, 0.055), 9); herbs((0.0, 0.35, 0.05), 0.1, 3)
    k = mark(); la(res([(0, 0.0), (0.27, 0.0), (0.29, 0.02), (0.2, 0.07), (0, 0.095)]), 0x7a4220, MP, segs=24, edge=0xe8b888); ball((0, 0.12, 0), (0.045, 0.035, 0.045), 0x5a2c14, MP, n=8); since(k, M(T(-0.05, 0.37, -0.17), RX(-0.55)))
    br = ellipsoid('b', (0, 0.075, 0), (0.17, 0.085, 0.11), None, 12); displace(br, lambda g, n: 0.014 * nz(g, 10, 2)); put(br, MC, lambda g, n: mixc(tint(0xb8702c, g, 10, 0.14), 0xf4dca4, ((g[:, 0] > 0.11) | (np.abs(((g[:, 0] * 9 + g[:, 2] * 3) % 1) - 0.5) < 0.08) & (n[:, 1] > 0.3)) * 0.9), edge=0xf0c080); xform(br, M(T(0.24, 0, 0.32), RY(0.5))); done('dish_stew', 0.24)
def dish_gristle_stew():
    go()                                                            # an army tin with its folding handle: grey, and a bone in it
    tr = tray('t', 0.38, 0.25, 0.24, wall=0.022, floor=0.02, r=0.03, sq=5.0, step=0.03); put(tr, MM, lambda g, n: mixc(tint(0x7a8068, g, 9, 0.12), 0xb8bcae, (nz(g, 14, 4) > 0.38) * 0.7), edge=0xe0e4d0); lq = slab('l', 0.355, 0.225, 0.04, r=0.01, sq=5, y0=0.14, step=0.04); put(lq, MP, lambda g, n: mixc(tint(0x9a6a5a, g, 8, 0.16), 0xd0b0a0, (nz(g, 12, 3) > 0.25) * 0.5))
    chunks((0, 0.18, 0), 0.24, 13, [0xa86a5c, 0x8a5048, 0xd0a89a, 0x6a4038], (0.035, 0.06), 6, sc=(1.1, 0.7)); k = mark(); cy((0, 0, 0), 0.03, 0.42, 0xe8dcc0, MC, axis='x', segs=10, edge=0xffffff); [ball((s * 0.22, y, z), 0.042, 0xe8dcc0, MC, n=7) for s in (-1, 1) for y, z in ((0.012, 0.03), (0.0, -0.03))]; since(k, M(T(0.06, 0.29, 0.02), RY(0.5), RZ(0.35)))
    [tu([(0.37, 0.18, s * 0.1), (0.5, 0.2, s * 0.09), (0.74, 0.17, s * 0.05), (0.78, 0.17, 0)], 0.014, 0x9aa090, MS, edge=0xe8ecd8) for s in (-1, 1)]; bx((0.375, 0.15, 0), (0.03, 0.1, 0.22), 0x6a7058, MM, b=0.006, edge=0xc8ccb8); done('dish_gristle_stew', 0.26)
def dish_glow_broth():
    go()                                                            # a glass bowl of green light, caps afloat in it
    GG = lambda g, n: mixc(mixc(tint(0x4cc868, g, 7, 0.1), 0xd8ffc0, smooth(0.05, 0.3, g[:, 1]) * 0.6), 0xffffff, 0.7 * smooth(0.12, 0.03, np.abs(ang(g) - 0.8)))
    la(res([(0, 0), (0.15, 0), (0.17, 0.03), (0.32, 0.12), (0.4, 0.26), (0.4, 0.3), (0, 0.3)], 0.03), GG, MP, segs=28, edge=0xe8ffe0); to((0, 0.325, 0), 0.4, 0.022, 0xd8f4e4, MP, nu=36, edge=0xffffff); broth(0.38, 0.32, 0x8af078, swirl=0xf0ffd0)
    for i, (x, z, s, a) in enumerate(((0.1, 0.1, 1.1, 0.2), (-0.14, 0.05, 0.9, -0.5), (0.02, -0.15, 1.0, 0.4), (0.22, -0.07, 0.65, 0.9), (-0.2, -0.14, 0.6, -0.8))):
        k = mark(); cy((0, 0.03, 0), 0.022, 0.09, 0xe8ffe0, MP, segs=8, r2=0.018); la(res([(0, 0.13), (0.05, 0.12), (0.09, 0.08), (0.1, 0.05), (0.06, 0.055), (0, 0.06)], 0.02), lambda g, n: mixc(tint(0x30c0b0, g, 10, 0.1), 0xe8fff0, (nz(g, 28, 3) > 0.3) * 0.9), MP, segs=14, edge=0xd8fff4); since(k, M(T(x, 0.31, z), RZ(a), RX(0.2 * a), S(s, s, s)))
    [ball((math.cos(i * 2.4) * (0.1 + 0.03 * i), 0.335, math.sin(i * 2.4) * (0.1 + 0.03 * i)), 0.016, 0xffffff, MP, n=5) for i in range(8)]; spoon(M(T(0.24, 0.36, 0.17), RY(-0.5), RZ(0.35)), 0xe8f0f0, 0.36, 0.06, MP); done('dish_glow_broth', 0.22)
def dish_skewer():
    go()                                                            # three of them over a little grill, coals red under them
    for z in (-0.2, 0.2): bx((0, 0.13, z), (0.72, 0.18, 0.025), rusty(0x4a5058, 2, 0.5), MM, b=0.006, edge=0xa0a8b0, d=0.06)
    for x in (-0.35, 0.35): bx((x, 0.13, 0), (0.025, 0.18, 0.4), rusty(0x4a5058, 4, 0.5), MM, b=0.006, edge=0xa0a8b0, d=0.06); [cy((x, 0.03, z), 0.02, 0.08, IRON, MM, segs=8) for z in (-0.18, 0.18)]
    bx((0, 0.06, 0), (0.7, 0.03, 0.38), IRON, MM, b=0.004); chunks((0, 0.1, 0), 0.3, 20, [0xe84a10, 0xff8a1c, 0x3a2a26, 0x7a1c0c], (0.035, 0.055), 3, sc=(1, 0.55)); [cy((-0.3 + i * 0.12, 0.225, 0), 0.008, 0.42, 0x8a929a, MS, axis='z', segs=5) for i in range(6)]
    for i, z in enumerate((-0.12, 0.0, 0.12)):
        k = mark(); cy((0.06, 0, 0), 0.01, 0.98, 0xd8a868, MW, axis='x', segs=6)
        for j in range(6): x = -0.26 + j * 0.1; c = ((0x8a4020, 0xd8301c, 0xa0562c, 0x5cae2c, 0x8a4020, 0xf0b028), (0xa0562c, 0xf0ead0, 0x8a4020, 0xd8301c, 0xa0562c, 0x5cae2c), (0x8a4020, 0x5cae2c, 0xa0562c, 0xf0b028, 0x8a4020, 0xd8301c))[i][j]; bx((x, 0, 0), (0.08, 0.085, 0.085), (lambda c: lambda g, n: mixc(tint(c, g, 14, 0.16), 0x2a120a, (np.sin(g[:, 0] * 160) > 0.75) * 0.7))(c), MP, m=M(T(x, 0, 0), RX(j * 0.7), T(-x, 0, 0)), b=0.02, edge=0xf0b080, d=0.03)
        since(k, M(T(0, 0.275, z), RY(0.05 * (i - 1))))
    done('dish_skewer', 0.27)
def dish_offal():
    go()                                                            # a square tin plate: heart, liver, a coil of something, onions
    tr = tray('t', 0.4, 0.33, 0.07, wall=0.02, floor=0.016, r=0.02, sq=7, step=0.04); put(tr, MM, lambda g, n: mixc(tint(0xa0a8ac, g, 9, 0.1), 0x6a5a48, (nz(g, 9, 3) > 0.35) * 0.6), edge=0xffffff)
    ht = ellipsoid('h', (-0.18, 0.12, -0.08), (0.13, 0.1, 0.115), None, 12); displace(ht, lambda g, n: 0.02 * nz(g, 9, 4)); put(ht, MP, lambda g, n: mixc(tint(0x8a2430, g, 10, 0.16), 0xe8b8a0, (nz(g, 14, 6) > 0.34) * 0.7), edge=0xe88a88); [tu([(-0.18 + dx, 0.2, -0.1), (-0.17 + dx * 1.6, 0.26, -0.12), (-0.15 + dx * 2.4, 0.28, -0.14)], 0.03, 0xc86a68, MP, edge=0xffc0b8) for dx in (-0.04, 0.05)]
    for i in range(3): lv = slab('l', 0.13, 0.075, 0.045, r=0.018, sq=2.4, y0=0.03 + 0.034 * i, step=0.025); displace(lv, lambda g, n: 0.012 * nz(g, 8, i)); xform(lv, M(T(0.17 + 0.02 * i, 0, 0.06 - 0.06 * i), RY(0.4 * i - 0.2))); put(lv, MP, lambda g, n: mixc(tint(0x5a2018, g, 11, 0.16), 0x9a4a30, (nz(g, 12, 3) > 0.25) * 0.5), edge=0xc8806a)
    pts = [(-0.14 + math.cos(i * 0.9) * (0.05 + 0.011 * i), 0.055 + 0.004 * i, 0.17 + math.sin(i * 0.9) * (0.05 + 0.011 * i) * 0.8) for i in range(13)]; tu(pts, 0.028, lambda g, n: tint(0xc88a7a, g, 14, 0.16), MP, segs=7, edge=0xf8d0c0)
    [to((x, y, z), 0.055, 0.012, 0xf0dcb0, MP, m=M(RX(a), RZ(a * 0.6)), nu=16, nv=5) for x, y, z, a in ((0.1, 0.17, 0.0, 0.3), (0.22, 0.18, -0.03, -0.4), (0.04, 0.08, 0.2, 0.2), (-0.02, 0.09, 0.02, 0.6), (0.25, 0.08, 0.2, 0.1))]; herbs((0.05, 0.12, 0.12), 0.2, 6, L=0.06); fork(M(T(0.32, 0.1, -0.2), RY(0.35)), L=0.34); done('dish_offal', 0.24)
def dish_wax_candy():
    go()                                                            # a sweet tin, open, the tallow drops in twists of waxed paper
    vessel([(0.33, 0.0), (0.345, 0.012), (0.345, 0.13)], 0.015, lambda g, n: mixc(tint(0xb83a4a, g, 8, 0.08), 0xf4e4b8, (np.abs(np.sin(ang(g) * 11)) > 0.82) * 0.9), 0xd8c890, rim=0xf0d070, mat=MP, edge=0xffc8c8)
    pp = sheet(lambda u, v: (0.33 * u * math.cos(v * math.tau) * (1 + 0.1 * math.sin(v * 44) * u), 0.05 + 0.13 * u ** 3 + 0.02 * math.sin(v * 44) * u, 0.33 * u * math.sin(v * math.tau) * (1 + 0.1 * math.sin(v * 44) * u)), 8, 45, 0xf0e8d0, 0.01, edge=0xffffff)
    def candy(m, c, tw):
        k = mark(); ball((0, 0, 0), (0.062, 0.048, 0.048), lambda g, n: mixc(tint(c, g, 10, 0.08), 0xfff8e0, (np.sin(g[:, 0] * 90 + np.arctan2(g[:, 2], g[:, 1])) > 0.55) * 0.75), MP, n=9, edge=0xffffff)
        for s in (-1, 1): sheet(lambda u, v: (s * (0.055 + 0.06 * u), 0.012 * math.sin(v * 25) * u, (v - 0.5) * (0.02 + 0.09 * u)), 4, 11, tw, 0.008, edge=0xffffff)
        since(k, m)
    rnd = random.Random(5); cols = [(0xffd23c, 0xfff0a0), (0xff8a3c, 0xffd8a0), (0xe8485a, 0xffc0c0), (0x7ad0b0, 0xd8fff0)]
    for i in range(7): a = i * 2.4; d = 0.2 * math.sqrt((i + 0.3) / 7); candy(M(T(math.cos(a) * d, 0.2 - 0.1 * d + (0.06 if i < 2 else 0), math.sin(a) * d), RY(rnd.uniform(0, 6)), RZ(rnd.uniform(-0.3, 0.3)), S(1.35, 1.35, 1.35)), *cols[i % 4])
    candy(M(T(0.4, 0.05, 0.26), RY(0.6)), *cols[0]); k = mark(); vessel([(0.34, 0.0), (0.355, 0.012), (0.355, 0.06)], 0.015, 0xb83a4a, lambda g, n: tint(0xe8d8a0, g, 9, 0.08), rim=0xf0d070, edge=0xffc8c8); since(k, M(T(-0.12, 0.33, -0.36), RX(1.25))); done('dish_wax_candy', 0.2)
def dish_marrow():
    go()                                                            # split bones stood on a round board, toast, a small spoon
    cy((0, 0.03, 0), 0.42, 0.06, wood(0xb07a42, 5), MW, segs=30, edge=0xf4cc90); to((0, 0.06, 0), 0.38, 0.008, 0x7a4a20, MW, nu=36, nv=4)
    for x, z, h in ((-0.17, -0.1, 0.34), (0.03, -0.2, 0.42)):
        vessel([(0.085, 0.06), (0.075, 0.06 + h * 0.5), (0.09, 0.06 + h)], 0.028, lambda g, n: mixc(tint(0xe8dcc0, g, 10, 0.1), 0x9a5a3a, (nz(g, 8, 4) > 0.3) * 0.5), 0xd8c49a, rim=0xf8f0dc, mat=MC, m=T(x, 0, z), edge=0xffffff); ma = ellipsoid('m', (x, 0.06 + h - 0.005, z), (0.062, 0.035, 0.062), None, 9); displace(ma, lambda g, n: 0.014 * nz(g, 22, 3)); put(ma, MP, lambda g, n: hexmix(0xc87a4c, 0xf8d8a8, smooth(-0.2, 0.3, nz(g, 24, 4))), edge=0xfff0d0)
    sc = [(x * 0.42, z * 0.42) for x, z in SLICE]; loaf(sc, 0.05, 0xd89a4c, 0x7a3c18, M(T(0.17, 0.06, 0.1), RY(0.4)), 2, 0.025); loaf(sc, 0.05, 0xd89a4c, 0x7a3c18, M(T(-0.1, 0.075, 0.2), RY(-0.5), RX(0.12)), 5, 0.025)
    ma = ellipsoid('m', (0.17, 0.12, 0.1), (0.13, 0.024, 0.09), None, 11); displace(ma, lambda g, n: 0.02 * nz(g, 14, 3)); put(ma, MP, lambda g, n: hexmix(0xe0a070, 0xfff0cc, smooth(-0.2, 0.3, nz(g, 18, 4))), edge=0xffffff); herbs((0.15, 0.15, 0.1), 0.1, 6, L=0.045); crumbs((0.05, 0.06, 0.02), 0.3, 8, [0xffffff, 0xd8d0c0], (0.007, 0.012), 4); spoon(M(T(0.24, 0.09, -0.16), RY(0.9)), L=0.3, r=0.034); done('dish_marrow', 0.23)
def dish_burnt():
    go()                                                            # welded to a tray that will never be clean again
    k = mark(); vessel([(0.34, 0.0), (0.37, 0.015), (0.42, 0.09), (0.44, 0.1)], 0.022, lambda g, n: mixc(tint(0x9a9ca0, g, 7, 0.12), 0x1a1412, smooth(-0.15, 0.25, nz(g, 5, 4, 2))), lambda g, n: mixc(tint(0x4a4038, g, 9, 0.2), 0x120e0c, smooth(-0.3, 0.2, nz(g, 6, 2, 2))), rim=0x8a8a8c, mat=MM, edge=0xc8ccd0)
    lump = mound((0.0, 0.14, 0.0), 0.29, 0.1, [0x1c1614, 0x342824], 5, 14, 0.06)
    for i in range(12): a = i * 2.4; d = 0.24 * math.sqrt((i + 0.4) / 12); o = ellipsoid('c', (math.cos(a) * d, 0.17 - 0.3 * d * d, math.sin(a) * d), (0.06, 0.045, 0.055), None, 6); displace(o, lambda g, n: 0.03 * nz(g, 20, i)); put(o, MC, lambda g, n: mixc(hexmix(0x14100e, 0x3c302a, smooth(-0.2, 0.3, nz(g, 22, i))), 0xff7a18, (nz(g, 17, 9) > 0.36) * 0.95), edge=0x8a7468)
    for i, (x, z) in enumerate(((0.07, 0.03), (-0.09, -0.04), (0.0, 0.11))): tu([(x, 0.2, z), (x + 0.05, 0.31, z), (x - 0.04, 0.4, z + 0.01), (x + 0.04, 0.5, z), (x + 0.01, 0.58, z)], 0.02 - 0.003 * i, 0x6a6462, MC, segs=6, edge=0xa8a09c)
    fork(M(T(-0.17, 0.24, 0.1), RY(2.5), RZ(0.7)), 0x7a7470, 0.32); done('dish_burnt', 0.24, poly=3000)
def dish_raw_mess():
    go()                                                            # a chipped enamel basin; it has not made up its mind to be food
    vessel([(0.22, 0.0), (0.26, 0.015), (0.4, 0.16), (0.46, 0.18)], 0.025, lambda g, n: mixc(tint(0xb8d0c8, g, 7, 0.06), 0x24201e, (nz(g, 8, 7) > 0.4) * 0.95), lambda g, n: mixc(tint(0xe0ece4, g, 7, 0.05), 0x24201e, (nz(g, 9, 3) > 0.42) * 0.95), rim=0x2a4a8a, edge=0xffffff); broth(0.34, 0.11, 0xc88478)
    ms = mound((0.03, 0.14, 0), 0.24, 0.08, [0xa83a38, 0xd87870], 4, 14, 0.05)
    for i in range(12): a = i * 2.4; d = 0.2 * math.sqrt((i + 0.3) / 12); y = 0.19 - 1.2 * d * d; rnd = random.Random(i); tu([(math.cos(a) * d, y, math.sin(a) * d), (math.cos(a) * d + 0.04, y + 0.03, math.sin(a) * d + 0.02), (math.cos(a) * d + 0.03, y + 0.01, math.sin(a) * d + 0.07), (math.cos(a) * d - 0.02, y + 0.02, math.sin(a) * d + 0.08)], 0.019, (0xc85048, 0xe08a80, 0x9a2c30, 0xf0b8ac)[i % 4], MP, segs=6, edge=0xffd0c8)
    chunks((0, 0.15, 0.04), 0.26, 6, [0xe8c070, 0x9ab878, 0xf0e4d0], (0.03, 0.045), 7, box_=0.7); k = mark(); cy((0, 0, 0), 0.02, 0.24, 0xf0e4c8, MC, axis='x', segs=8, edge=0xffffff); [ball((s * 0.12, 0, z), 0.03, 0xf0e4c8, MC, n=6) for s in (-1, 1) for z in (-0.018, 0.018)]; since(k, M(T(-0.13, 0.22, -0.05), RY(0.7), RZ(0.55))); spoon(M(T(0.17, 0.2, 0.12), RY(-0.6), RZ(0.45)), 0xb07a40, 0.4, 0.06, MW); done('dish_raw_mess', 0.24, poly=3200)
def build(key): globals()[key]()
