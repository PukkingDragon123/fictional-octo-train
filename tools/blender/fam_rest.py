"""The last plain ones on the racks (round 45): small game, picked plants, shards, and four jars and tubs."""
from fam_craft import *
import fam_dish as _dish, fam_find as _find
from fam_find import lumpy, horn, feather, bone, cord
from fam_dish import vessel, jar
def go():
    begin(globals())
    for m in (_dish, _find): m.__dict__.update({k: globals()[k] for k in ('MW', 'MM', 'MP', 'MS', 'MC')})
def fur(base, belly, dark, by=0.1, seed=1):
    """strands along the body, paler underneath, darker down the back"""
    return lambda g, n: mixc(mixc(mixc(tint(base, g * np.array([0.35, 1, 1]), 34, 0.3, seed), dark, smooth(0.45, 0.95, n[:, 1]) * 0.45), belly, smooth(0.0, -0.5, n[:, 1] + 0.25 * nz(g, 9, seed)) * 0.9), 0xffffff, (nz(g * np.array([0.3, 1, 1]), 46, seed + 4) > 0.4) * 0.28)
def limb(pts, radii, col, foot=None, n=14):
    horn(pts, radii, col, n=n, edge=0xfff0d8)
    if foot is not None: p = pts[-1]; [horn([p, (p[0] + 0.045, p[1] - 0.004, p[2] + dz), (p[0] + 0.075, max(0.01, p[1] - 0.015), p[2] + dz * 1.5)], [radii[-1] * 0.6, radii[-1] * 0.45, radii[-1] * 0.2], foot, n=5, k=1) for dz in (-0.02, 0.0, 0.02)]
def shut(x, y, z, r=0.03, m=None):
    """a closed eye"""
    tu([(x - r, y, z), (x, y - r * 0.45, z + 0.006), (x + r, y, z)], 0.007, 0x1c1210, MP, segs=4)

def rabbit_dead():
    go(); C_ = fur(0xb08858, 0xf4e8d4, 0x6a4a2c, seed=2)                # on its side, ears back, tied by the hind feet
    b = skin_tube('b', [(-0.3, 0.14, 0), (-0.12, 0.16, 0.0), (0.1, 0.14, 0.01), (0.24, 0.12, 0.02)], [0.12, 0.155, 0.12, 0.08], 2, n=26); displace(b, lambda g, n: 0.012 * nz(g, 9, 3)); put(b, MC, C_, edge=0xfff0d8)
    lumpy((0.34, 0.11, 0.04), (0.115, 0.085, 0.085), C_, 0.006, 10, 3, MC, edge=0xfff0d8); lumpy((0.43, 0.095, 0.055), (0.05, 0.045, 0.05), 0xf4e8d4, 0.004, 10, 3, MC); ball((0.475, 0.105, 0.06), 0.016, 0xd87a80, MP, n=6); shut(0.36, 0.13, 0.122, 0.026)
    for s, a, d in ((1, 0.55, 0.06), (-1, 0.2, -0.04)):
        k = mark(); sheet(lambda u, v: (-0.32 * u, 0.05 * math.sin(u * 2.6) + 0.02 * abs(2 * v - 1), (v - 0.5) * 0.115 * math.sin(math.pi * min(1, 0.16 + 0.84 * u)) ** 0.6), 14, 6, lambda g, n, u, v: np.where((n[:, 1] > 0.2)[:, None], mixc(tint(0xf0b0a0, g, 16, 0.1), 0xb08858, smooth(0.28, 0.42, np.abs(v - 0.5))), tint(0x9a7448, g, 30, 0.2)), 0.012, edge=0xfff0d8); since(k, M(T(0.29, 0.17, d), RY(a * s), RZ(-0.12)))
    for z, y in ((0.09, 0.07), (-0.05, 0.05)): limb([(-0.24, 0.13, z), (-0.34, 0.1, z + 0.08), (-0.46, 0.05, z + 0.05), (-0.6, 0.04, 0.03 + z * 0.3)], [0.085, 0.062, 0.034, 0.03], C_, n=16)
    for z in (0.09, -0.04): limb([(0.18, 0.1, z), (0.24, 0.06, z + 0.09), (0.33, 0.035, z + 0.13)], [0.042, 0.032, 0.026], C_)
    lumpy((-0.355, 0.185, -0.02), (0.075, 0.065, 0.065), 0xfffaf0, 0.014, 16, 4, MC); ring_rope((-0.52, 0.045, 0.045), 0.05, 0.012, 0xe8d8a8, 0x9a7a48, ax='x', n=14, sz=1.7); cord([(-0.52, 0.09, 0.05), (-0.57, 0.12, 0.14), (-0.52, 0.02, 0.24)], 0.011, 0xe8d8a8, 0x9a7a48); done('rabbit_dead', 0.4, poly=2900)
def squirrel_dead():
    go(); C_ = fur(0xc8602c, 0xf4e4cc, 0x7a3014, seed=5)                 # the tail is most of it
    b = skin_tube('b', [(-0.16, 0.1, 0.06), (0.0, 0.12, 0.05), (0.16, 0.1, 0.04), (0.27, 0.09, 0.05)], [0.085, 0.11, 0.08, 0.055], 2, n=22); displace(b, lambda g, n: 0.01 * nz(g, 11, 3)); put(b, MC, C_, edge=0xffe0c0)
    lumpy((0.34, 0.085, 0.06), (0.09, 0.07, 0.07), C_, 0.005, 10, 3, MC, edge=0xffe0c0); lumpy((0.415, 0.07, 0.07), (0.04, 0.035, 0.038), 0xf4e4cc, 0.003, 10, 3, MC); ball((0.45, 0.076, 0.072), 0.013, 0x3a2018, MP, n=6); shut(0.355, 0.095, 0.127, 0.022)
    for z in (0.03, -0.01): horn([(0.3, 0.14, z), (0.27, 0.19, z - 0.01), (0.23, 0.225, z - 0.02)], [0.028, 0.02, 0.004], C_, n=8, k=1)
    t = skin_tube('t', [(-0.18, 0.1, 0.02), (-0.36, 0.13, -0.04), (-0.5, 0.15, -0.16), (-0.46, 0.15, -0.32), (-0.28, 0.12, -0.36), (-0.16, 0.09, -0.3)], [0.05, 0.1, 0.13, 0.13, 0.1, 0.025], 3, n=46); displace(t, lambda g, n: 0.03 * nz(g, 12, 6, 2) + 0.012 * np.sin(g[:, 0] * 60 + g[:, 2] * 50)); put(t, MC, fur(0xd87038, 0xfff0d8, 0x8a3a18, seed=8), edge=0xffe8c8)
    for z in (0.12, 0.0): limb([(-0.12, 0.08, z), (-0.2, 0.05, z + 0.09), (-0.12, 0.028, z + 0.15)], [0.055, 0.035, 0.02], C_, 0x7a3a24); limb([(0.2, 0.07, z), (0.25, 0.05, z + 0.07), (0.33, 0.025, z + 0.1)], [0.03, 0.022, 0.016], C_, 0x7a3a24)
    done('squirrel_dead', 0.3, poly=2900)
def rat_dead():
    go(); C_ = fur(0x7a7480, 0xd8c8c0, 0x3a3640, seed=3); K = 0xe89aa0    # on its back, feet in the air
    b = skin_tube('b', [(-0.22, 0.1, 0), (-0.06, 0.125, 0), (0.12, 0.105, 0), (0.24, 0.085, 0.01)], [0.09, 0.125, 0.09, 0.06], 2, n=24); displace(b, lambda g, n: 0.012 * nz(g, 10, 3)); put(b, MC, lambda g, n: mixc(C_(g, n * np.array([1, -1, 1])), 0xe0d0c8, smooth(0.5, 0.95, n[:, 1]) * 0.6), edge=0xf0e8f0)
    horn([(0.24, 0.09, 0.01), (0.34, 0.08, 0.03), (0.46, 0.06, 0.05)], [0.07, 0.062, 0.02], C_, n=14, edge=0xf0e8f0); ball((0.475, 0.062, 0.052), 0.02, K, MP, n=6); shut(0.37, 0.095, 0.082, 0.02); [bx((0.445, 0.085, 0.045 + dz), (0.03, 0.03, 0.012), 0xf0c050, MP, b=0.003) for dz in (-0.007, 0.008)]
    for z in (0.085, -0.055): ball((0.29, 0.1, z), (0.045, 0.05, 0.018), lambda g, n: tint(K, g, 14, 0.12), MP, n=9, edge=0xffd8d8)
    for x, z, h in ((-0.17, 0.07, 0.15), (-0.17, -0.07, 0.13), (0.12, 0.06, 0.12), (0.13, -0.06, 0.14)):
        horn([(x, 0.13, z), (x + 0.03, 0.19, z * 1.3), (x + 0.02, 0.13 + h, z * 1.2)], [0.045, 0.026, 0.016], C_, n=10, k=1); [horn([(x + 0.02, 0.12 + h, z * 1.2), (x + 0.05, 0.15 + h, z * 1.2 + dz), (x + 0.085, 0.13 + h, z * 1.2 + dz * 1.6)], [0.013, 0.01, 0.004], K, n=5, k=1, edge=0xffd8d8) for dz in (-0.025, 0, 0.025)]
    for s in (-1, 1): [tu([(0.43, 0.075, 0.05 + s * 0.015), (0.44, 0.1 + 0.02 * i, 0.05 + s * 0.08), (0.41 + 0.03 * i, 0.09 + 0.03 * i, 0.05 + s * 0.15)], 0.004, 0xf0e8e0, MP, segs=3) for i in range(2)]
    T_ = [(-0.19, 0.09, 0), (-0.29, 0.075, 0), (-0.42, 0.03, 0.05), (-0.5, 0.025, 0.2), (-0.38, 0.025, 0.31), (-0.2, 0.025, 0.27), (-0.08, 0.022, 0.33), (0.06, 0.02, 0.3)]; horn(T_, [0.05, 0.034, 0.028, 0.024, 0.02, 0.016, 0.012, 0.005], lambda g, n: mixc(tint(K, g, 10, 0.12), 0xa85a64, (np.sin(np.arctan2(g[:, 2] - 0.15, g[:, 0] + 0.3) * 40 + g[:, 0] * 60) > 0.55) * 0.6), n=48, k=3, edge=0xffd8d8); done('rat_dead', 0.24, poly=2900)
def bird_dead():
    go(); B_ = lambda g, n: mixc(mixc(tint(0x4a6a9a, g, 16, 0.2), 0xe88a4a, smooth(0.0, 0.7, n[:, 1] + 0.2 * nz(g, 8, 2)) * smooth(-0.16, 0.0, g[:, 0]) * 0.95), 0xf8f0e0, smooth(-0.05, -0.2, g[:, 0]) * smooth(0.1, 0.8, n[:, 1]) * 0.9)
    o = ellipsoid('b', (0, 0.15, 0), (0.25, 0.14, 0.15), None, 20); displace(o, lambda g, n: 0.012 * nz(g, 13, 3) + 0.006 * np.sin(g[:, 0] * 70 + 9 * np.abs(g[:, 2]))); put(o, MC, B_, edge=0xffe8d0)   # on its back, breast up, one wing fallen open
    lumpy((0.27, 0.12, 0.05), (0.11, 0.095, 0.095), lambda g, n: mixc(tint(0x4a6a9a, g, 16, 0.2), 0xe88a4a, smooth(0.1, 0.7, n[:, 1]) * 0.9), 0.005, 12, 3, MC, edge=0xd0e0ff); shut(0.3, 0.13, 0.145, 0.022)
    for y, h in ((0.128, 0.022), (0.108, 0.016)): horn([(0.36, y, 0.07), (0.41, y + 0.003, 0.085), (0.475, y - 0.006 + (y > 0.12) * 0.012, 0.1)], [0.028, h, 0.003], 0x2c2a30, n=8, k=1, edge=0xc8c8d8)
    for s in (-1, 1):
        for i in range(8): a = (0.35 + i * 0.17) if s > 0 else (0.12 + i * 0.07); L = 0.44 - 0.022 * i if s > 0 else 0.36 - 0.02 * i; feather(M(T(0.08 - 0.018 * i, 0.055 + 0.01 * i, s * (0.12 + 0.004 * i)), RY((math.pi - a) * (-s) if s > 0 else math.pi - a * 0.6), RX(0.1 * s)), L, 0.042, (0x3a5a8c, 0x5a82b8)[i % 2], 0xc8d8f0)
        for i in range(5): feather(M(T(0.1 - 0.03 * i, 0.12, s * 0.13), RY((math.pi - 0.75 - 0.1 * i) * -s if s > 0 else math.pi - 0.3), RX(0.25 * s)), 0.2, 0.034, 0x7aa0d0, 0xe8f0ff)
        tu([(-0.08, 0.26, s * 0.045), (-0.06, 0.34, s * 0.055), (-0.12, 0.41, s * 0.05)], 0.011, 0xd88a5a, MP, segs=5); [tu([(-0.12, 0.41, s * 0.05), (-0.13 + dx, 0.46, s * 0.05 + dz), (-0.1 + dx * 1.6, 0.45, s * 0.05 + dz * 1.3)], 0.008, 0xd88a5a, MP, segs=4) for dx, dz in ((0.05, 0.02), (0.05, -0.03), (-0.045, 0.0))]
    for i in range(5): feather(M(T(-0.2, 0.09, 0), RY(math.pi + (i - 2) * 0.13), RX(0.05)), 0.3, 0.036, (0x3a5a8c, 0x5a82b8)[i % 2], 0xc8d8f0)
    done('bird_dead', 0.22, poly=3200)

def dandelion():
    go(); G1 = 0x5a9a34                                                  # one in flower, one gone to seed, its toothed leaves under them
    def tooth(L, m, col):
        k = mark(); sheet(lambda u, v: (L * u, 0.12 * L * math.sin(u * 3.0) + 0.03 * abs(2 * v - 1), (v - 0.5) * L * 0.42 * math.sin(math.pi * min(1, 0.08 + 0.92 * u)) ** 0.7 * (0.5 + 0.5 * ((u * 5.5) % 1))), 44, 6, lambda g, n, u, v: mixc(tint(col, g, 18, 0.18), 0xc8e08a, (np.abs(v - 0.5) < 0.07) * 0.9), 0.01, edge=0xd0f090); since(k, m)
    for i, (a, L, c) in enumerate(((0.35, 0.5, G1), (-0.4, 0.46, 0x4a8a2c), (0.95, 0.4, 0x6aac3c), (-1.0, 0.36, G1), (0.0, 0.56, 0x4a8a2c))): tooth(L, M(T(-0.34, 0.02 + 0.006 * i, 0), RY(a)), c)
    H1, H2 = (0.34, 0.24, 0.12), (0.24, 0.3, -0.24); tu([(-0.36, 0.04, 0), (-0.1, 0.13, 0.03), (0.18, 0.18, 0.08), H1], 0.017, 0xa8b860, MP, segs=7, edge=0xe8f0b0); tu([(-0.36, 0.05, 0), (-0.12, 0.17, -0.06), (0.1, 0.24, -0.16), H2], 0.015, 0xa87858, MP, segs=7, edge=0xf0d0b0)
    for r, n, t, c in ((0.17, 20, 0.1, 0xf8c01c), (0.14, 17, 0.5, 0xffd83a), (0.1, 13, 0.9, 0xffe868), (0.05, 7, 1.25, 0xfff4a0)): [ball((r * 0.52, 0, 0), (r * 0.5, 0.009, 0.021), c, MC, m=M(T(*H1), RZ(-0.5), RX(0.35), RY(i / n * math.tau + t), RZ(t * 0.6), S(1.5, 1.2, 1.5)), n=7, edge=0xfffcd0, lo=0.95, hi=0.2) for i in range(n)]
    ball(H1, 0.045, 0x7aa83c, MP, n=8); ball(H2, 0.03, 0xc8a070, MC, n=7); rnd = random.Random(2)
    for i in range(46):
        y = 1 - 2 * (i + 0.5) / 46; q = math.sqrt(1 - y * y); a = i * 2.39996; d = np.array([math.cos(a) * q, y, math.sin(a) * q]); p = np.array(H2) + d * 0.145; tu([tuple(np.array(H2) + d * 0.03), tuple(p)], 0.0035, 0xe8e0d0, MC, segs=3); ball(tuple(p), (0.027, 0.027, 0.027), 0xffffff, MC, n=5, edge=0xffffff)
    ball((-0.38, 0.035, 0), (0.05, 0.035, 0.04), 0x9a6a3c, MC, n=8); horn([(-0.4, 0.035, 0), (-0.48, 0.03, 0.02), (-0.56, 0.015, -0.01)], [0.03, 0.018, 0.004], 0xb88a54, n=8, k=1); done('dandelion', 0.2, poly=3600)
def dreamlily_bloom():
    go(); H = (0.2, 0.2, 0.02)                                           # wide open, its throat alight, one bud still shut
    tu([(-0.55, 0.03, 0.05), (-0.25, 0.09, -0.04), (0.02, 0.14, -0.02), (0.14, 0.17, 0.01)], 0.021, 0x4aa88a, MP, segs=8, edge=0xb0f0d8)
    def petal(L, w, m, c):
        k = mark(); sheet(lambda u, v: (L * u, 0.55 * L * u * (1 - u * 0.95) + 0.16 * w * (2 * v - 1) ** 2, (v - 0.5) * 2 * w * math.sin(math.pi * min(1, 0.12 + 0.88 * u)) ** 0.75 * (1 + 0.05 * math.sin(u * 22))), 20, 10, lambda g, n, u, v: mixc(mixc(mixc(tint(c, g, 12, 0.1), 0xffd8f8, smooth(0.4, 0.95, u) * 0.6), 0x6a2ca8, smooth(0.42, 0.1, u) * 0.85), 0xfff0a0, ((np.abs(v - 0.5) < 0.05) | ((nz(g, 40, 3) > 0.35) & (u < 0.55))) * 0.8), 0.011, edge=0xffe8ff); since(k, m)
    for i in range(6): petal(0.32 if i % 2 else 0.35, 0.1 if i % 2 else 0.07, M(T(*H), RZ(-0.55), RX(0.5), RY(i / 6 * math.tau + 0.2), RZ(0.2 if i % 2 else 0.05)), 0xb870e8 if i % 2 else 0x9a54d8)
    for i in range(6): m = M(T(*H), RZ(-0.55), RX(0.5), RY(i / 6 * math.tau + 0.7)); k = mark(); tu([(0.01, 0.02, 0), (0.05, 0.12, 0), (0.09, 0.18, 0)], 0.007, 0xfff0b0, MP, segs=4); ball((0.095, 0.185, 0), (0.026, 0.012, 0.014), 0xffb020, MC, n=6, edge=0xfff0a0); since(k, m)
    b = skin_tube('b', [(-0.12, 0.13, -0.05), (-0.02, 0.2, -0.16), (0.06, 0.25, -0.25), (0.1, 0.28, -0.3)], [0.016, 0.05, 0.045, 0.006], 2, n=20); put(b, MP, lambda g, n: mixc(tint(0x9a54d8, g, 12, 0.1), 0x5ab88a, smooth(-0.13, -0.2, g[:, 2]) * 0.0 + smooth(0.02, -0.06, g[:, 0]) * 0.9), edge=0xffe0ff); tu([(-0.3, 0.08, -0.03), (-0.2, 0.1, -0.04), (-0.12, 0.13, -0.05)], 0.014, 0x4aa88a, MP, segs=6)
    for a, L, x in ((0.5, 0.36, -0.42), (-0.55, 0.32, -0.32), (0.75, 0.26, -0.2)): leaf(L, 0.05, 0x3a9a7a, M(T(x, 0.06, 0), RY(-a), RZ(0.2)))
    done('dreamlily_bloom', 0.22, poly=3000)
def cut_grass():
    go(); rnd = random.Random(6)                                         # an armful of blades, seed heads among them, one twisted round as a tie
    for i in range(54):
        a = i * 2.4; q = 0.075 * math.sqrt((i + 0.5) / 54); y, z = 0.1 + math.sin(a) * q, math.cos(a) * q; L = rnd.uniform(0.4, 0.62); f = rnd.uniform(0.6, 2.4); d = rnd.uniform(-0.12, 0.05); c = rnd.choice((0x6aae34, 0x8acc48, 0x4c8c28, 0xb0d860, 0xd0c868))
        ribbon((lambda y, z, L, f, d: lambda t: (-0.42 + t * (0.42 + L), max(0.008, y + (y - 0.1) * f * max(0, t - 0.35) * 1.6 + d * max(0, t - 0.5) ** 2 * 3), z * (1 + 3.2 * f * abs(t - 0.36))))(y, z, L, f, d), 0.024 * rnd.uniform(0.7, 1.2), (0, math.sin(a), math.cos(a) + 0.2), 9, (lambda c: lambda g, n, u, v: mixc(tint(c, g, 12, 0.16), 0xf0f0b0, smooth(0.12, 0.0, u) * 0.7))(c), nv=2, th=0.006, edge=0xe0f8a0)
    for i in range(5): a = 1 + i * 1.25; tu([(-0.1, 0.1, 0), (0.25, 0.15 + 0.07 * math.sin(a), 0.1 * math.cos(a)), (0.5, 0.17 + 0.13 * math.sin(a), 0.2 * math.cos(a))], 0.006, 0xc8c070, MC, segs=4); [ball((0.44 + j * 0.03, 0.166 + 0.115 * math.sin(a) * (1 + j * 0.06), 0.18 * math.cos(a) * (1 + j * 0.06)), (0.022, 0.014, 0.014), 0xd8b058, MC, n=5) for j in range(5)]
    for x in (-0.06, -0.025, 0.01): to((x, 0.1, 0), 0.085, 0.016, 0xd8d070, MC, m=RZ(math.pi / 2 + x), nu=18, nv=5, edge=0xffffc0)
    tu([(-0.02, 0.18, 0.02), (0.04, 0.23, 0.08), (0.1, 0.17, 0.15)], 0.012, 0xd8d070, MC, segs=4); done('cut_grass', 0.3, poly=3200)
def coffee_cherries():
    go(); tu([(-0.55, 0.12, 0.02), (-0.2, 0.17, 0.0), (0.15, 0.16, 0.0), (0.48, 0.21, -0.05)], 0.026, wood(0x7a5638, 3), MW, segs=8, edge=0xe0c0a0); rnd = random.Random(5)   # a twig of them, black-red and glossy; one split on its two beans
    for x0, n in ((-0.12, 7), (0.14, 6)):
        for i in range(n): a = i / n * math.tau + x0 * 9; r = rnd.uniform(0.062, 0.076); p = (x0 + rnd.uniform(-0.05, 0.05), 0.16 + math.sin(a) * 0.1, math.cos(a) * 0.115); ball(p, (r, r, r), (lambda s: lambda g, n: mixc(mixc(tint((0x8a1828, 0x5c1030, 0xb82a2c)[s % 3], g, 9, 0.14), 0xffc8d8, smooth(0.6, 0.85, n[:, 1] + 0.3 * n[:, 0]) * 0.8), 0x2a0818, smooth(-0.1, -0.8, n[:, 1]) * 0.5))(i), MS, n=11, edge=0xffc0c8); ball((p[0], p[1] + math.sin(a) * r * 0.95, p[2] + math.cos(a) * r * 0.95), 0.013, 0x2a1408, MP, n=5)
    for m, L in ((M(T(0.3, 0.19, -0.02), RY(-0.5), RZ(0.25)), 0.42), (M(T(-0.3, 0.15, 0.0), RY(1.1), RZ(0.2)), 0.36), (M(T(0.02, 0.19, -0.06), RY(1.9), RZ(0.35)), 0.38), (M(T(0.42, 0.2, -0.04), RY(0.6), RZ(0.2)), 0.26)):
        k = mark(); sheet(lambda u, v: (L * u, 0.12 * L * math.sin(u * 3) + 0.05 * L * abs(2 * v - 1) + 0.012 * math.sin(u * 40), (v - 0.5) * L * 0.42 * math.sin(math.pi * min(1, 0.06 + 0.94 * u)) ** 0.8), 26, 8, lambda g, n, u, v: mixc(tint(0x2f7a48, g, 14, 0.16), 0xa8e088, ((np.abs(v - 0.5) < 0.05) | (np.abs(np.sin(u * 24 - np.abs(v - 0.5) * 8)) < 0.13)) * 0.8), 0.01, edge=0xc0f0b0); since(k, m)
    vessel([(0.03, 0.0), (0.065, 0.02), (0.075, 0.06)], 0.018, 0x8a1828, 0xf0c8a0, m=M(T(0.18, 0.004, 0.32), RX(0.25)), segs=16, edge=0xffc0c8); [ball((0.18 + s * 0.025, 0.062, 0.325), (0.024, 0.024, 0.045), lambda g, n: np.where((np.abs(g[:, 0] - 0.18 - 0.0) < 0.004)[:, None], C(0x7a8a50, len(g)), tint(0xc8d098, g, 20, 0.1)), MP, n=8, edge=0xffffe0) for s in (-1, 1)]; done('coffee_cherries', 0.2, poly=3000)
def wallpaper_ear():
    go()                                                                 # three brackets like ears, still on the strip of wallpaper they grew from
    def paper(g, n, u, v): s = ((g[:, 0] * 7) % 1); c = mixc(tint(0xe8d06a, g, 6, 0.08), 0xc8a83c, (s < 0.14) * 0.9); c = mixc(c, 0x9a7a2c, ((np.abs(s - 0.57) + np.abs(((g[:, 2] * 7) % 1) - 0.5)) < 0.17) * 0.8); return mixc(c, 0x6a5a2c, smooth(0.1, 0.42, nz(g, 4, 7)) * 0.55)
    sheet(lambda u, v: ((u - 0.5) * 0.98 + 0.022 * math.sin(v * 31), 0.02 + 0.13 * max(0, u - 0.82) ** 1.3 * 5 + 0.012 * math.sin(u * 9 + v * 4), (v - 0.5) * 0.66 + 0.02 * math.sin(u * 27)), 30, 20, paper, 0.014, edge=0xfff4c0)
    for x, z, R, y, a, sd in ((-0.18, -0.14, 0.3, 0.07, 0.15, 1), (0.14, -0.16, 0.23, 0.16, -0.3, 2), (0.02, -0.14, 0.17, 0.27, 0.1, 3)):
        k = mark(); rows = []
        for j in range(12):
            t = j / 11; r = R * (0.12 + 0.88 * t); rows.append([(math.cos(b) * r * 1.12 * (1 + 0.07 * math.sin(b * 7 + sd)), 0.05 * math.sin(t * 9.4) * (0.5 + t) + 0.07 * t * t + 0.018 * t * math.sin(b * 9 + sd), math.sin(b) * r * (1 + 0.05 * math.sin(b * 5))) for b in np.linspace(0.02, math.pi - 0.02, 26)])
        low = [[(p[0] * 0.98, p[1] - 0.03 - 0.02 * (1 - j / 11), p[2] * 0.98) for p in r] for j, r in enumerate(rows)]; ob = grid_mesh('e', rows + low[::-1]); recalc(ob)
        put(ob, MC, (lambda R: lambda g, n: np.where((n[:, 1] < -0.2)[:, None], tint(0xf4dcb0, g, 24, 0.14), mixc(mixc(tint(0xb86a3c, g, 12, 0.14), (0xf0b878), (np.sin(np.hypot(g[:, 0] / 1.12, g[:, 2]) / R * 17) > 0.25) * 0.8), 0xfff0d0, smooth(0.86, 0.97, np.hypot(g[:, 0] / 1.12, g[:, 2]) / R) * 0.95)))(R), edge=0xfff0d0); since(k, M(T(x, y, z), RY(a), RX(0.12)))
    crumbs((0.25, 0.03, 0.18), 0.15, 9, [0xb86a3c, 0xf0b878], (0.008, 0.018), 3); done('wallpaper_ear', 0.18, poly=3400)

def unc_strap():
    go()                                                                 # a luggage strap thrown in a loose coil, brass buckle and rivets, a hotel's tag still on it
    def path(t): a = -0.3 + t * 11.2; r = 0.17 + 0.021 * a; return (math.cos(a) * r - (0.0 if t < 0.9 else 0) , 0.075, math.sin(a) * r)
    def L_(g, n, u, v): c = mixc(tint(0x9a5a2c, g, 16, 0.18), 0x5a2c14, smooth(0.05, 0.4, nz(g, 8, 3)) * 0.5); return mixc(c, 0xf0d8a0, ((np.abs(np.abs(v - 0.5) - 0.36) < 0.05) & (np.sin(u * 420) > -0.2)) * 0.9)
    ribbon(path, 0.15, (0, 1, 0), 120, L_, nv=7, th=0.026, edge=0xf0b070); e = np.array(path(1.0)); d = e - np.array(path(0.985)); a = math.atan2(-d[2], d[0]); m = M(T(*e), RY(a), RX(math.pi / 2)); k = mark()
    for x in (0.0, 0.15): bx((x + 0.02, 0, 0), (0.034, 0.034, 0.23), BRASS, MS, b=0.008, edge=0xfff0b0)
    for z in (-0.1, 0.1): bx((0.095, 0, z), (0.17, 0.034, 0.034), BRASS, MS, b=0.008, edge=0xfff0b0)
    cy((0.1, 0.02, 0), 0.012, 0.16, 0xffe8a0, MS, axis='x', segs=8); since(k, m)
    for t in (0.955, 0.93): p = path(t); q = np.array(p) * np.array([1.04, 1, 1.04]); [ball((q[0], 0.075 + dy, q[2]), 0.017, 0xffe08a, MS, n=6) for dy in (-0.035, 0.035)]
    cord([(0.28, 0.13, 0.22), (0.36, 0.17, 0.31), (0.33, 0.05, 0.42)], 0.009, 0xf0e0b0, 0xa88a54); ex([(-0.15, -0.075), (0.12, -0.075), (0.17, 0), (0.12, 0.075), (-0.15, 0.075)], 0.014, lambda g, n: mixc(tint(0xf0e0b8, g, 14, 0.06), 0xa82c2c, ((np.abs(g[:, 2]) < 0.012) | (np.abs(np.hypot(g[:, 0] + 0.06, g[:, 2]) - 0.035) < 0.009)) * 0.9), MC, M(T(0.26, 0.012, 0.47), RY(0.35)), edge=0xffffff); done('unc_strap', 0.26, poly=3000)
def phone_dead():
    go()                                                                 # face up, starred across the glass, its charger still in it
    def scr(g, n):
        x, z = g[:, 0], g[:, 2]; c = tint(0x18283c, g, 4, 0.2); c = mixc(c, 0x5a8ab8, smooth(0.1, 0.02, np.abs(x * 0.7 + z - 0.16)) * 0.55); c = mixc(c, 0x5a8ab8, smooth(0.035, 0.01, np.abs(x * 0.7 + z - 0.02)) * 0.45); dx, dz = x - 0.2, z + 0.07; r = np.hypot(dx, dz); a = np.arctan2(dz, dx) + 0.12 * nz(g, 9, 3)
        web = (np.abs(((a * 1.75) % 1) - 0.5) < 0.012 / (r + 0.03)) & (r < 0.55); ring = (np.abs(r - 0.07 - 0.02 * np.cos(a * 11)) < 0.008) | (np.abs(r - 0.15 - 0.03 * np.cos(a * 11)) < 0.007); c = mixc(c, 0xe8f8ff, (web | ring) * 0.95); c = mixc(c, 0xffffff, (r < 0.022) * 0.9); return mixc(c, 0xf04a3a, ((np.abs(x + 0.2) < 0.06) & (np.abs(z) < 0.03) & ~((np.abs(x + 0.2) < 0.048) & (np.abs(z) < 0.018) & (x > -0.235))) * 0.95)
    s = slab('p', 0.42, 0.21, 0.06, 0.02, 6.0); put(s, MS, lambda g, n: mixc(tint(0xb8c0c8, g, 8, 0.1), 0x5a6470, (np.abs(g[:, 1] - 0.03) < 0.007) * 0.8), edge=0xffffff); f = slab('f', 0.405, 0.196, 0.012, 0.004, 6.0); xform(f, T(0, 0.056, 0)); put(f, MP, 0x14161c); q = box('s', (0, 0.071, 0), (0.67, 0.008, 0.36), None, 0.002); dense(q, 0.012); put(q, MS, scr, amt=0.0)
    cy((-0.37, 0.071, 0), 0.026, 0.008, 0x2a3038, MP, segs=14, edge=0x8a98a8); to((-0.37, 0.074, 0), 0.024, 0.004, 0xb8c0c8, MS, nu=16, nv=4); bx((0.37, 0.07, 0), (0.012, 0.006, 0.09), 0x5a6470, MS, b=0.002); [bx((x, 0.034, 0.213), (0.07, 0.022, 0.012), 0x8a949e, MS, b=0.003) for x in (0.12, 0.22)]
    bx((-0.47, 0.032, 0), (0.11, 0.05, 0.085), 0xf4f4f0, MP, b=0.012, edge=0xffffff); tu([(-0.52, 0.032, 0), (-0.6, 0.03, 0.04), (-0.56, 0.02, 0.22), (-0.3, 0.018, 0.33), (-0.02, 0.018, 0.29), (0.16, 0.018, 0.36), (0.3, 0.018, 0.31)], 0.016, 0xf0f0ea, MP, segs=7, edge=0xffffff); tu([(0.3, 0.018, 0.31), (0.33, 0.03, 0.3)], 0.02, 0x3a3a3a, MP, segs=6)
    for i in range(3): tu([(0.325, 0.022, 0.303), (0.37, 0.04 - 0.014 * i, 0.27 + 0.03 * i), (0.4, 0.05 - 0.02 * i, 0.26 + 0.045 * i)], 0.006, (0xd83a2c, 0xe8b83a, 0x3a9a4a)[i], MP, segs=4)
    done('phone_dead', 0.17)
def cotton_balls():
    go(); P_ = lambda g, n: mixc(tint(0xfffcf4, g, 16, 0.04), 0xd8e0f0, smooth(0.1, -0.7, n[:, 1]) * 0.5); rnd = random.Random(4)   # a blue drum of them, its lid off, two rolled out
    def out(g, n):
        a = ang(g); y = g[:, 1]; c = mixc(tint(0x3a8ac8, g, 9, 0.12), 0xfffcf0, ((y < 0.055) | (y > 0.33)) * 0.95); c = mixc(c, 0xfffcf0, np.hypot(a / 0.42, (y - 0.19) / 0.115) < 1); d = np.zeros(len(g))
        for u, v, r in ((-0.12, 0.17, 0.05), (0.1, 0.17, 0.05), (0.0, 0.23, 0.05)): d = np.maximum(d, np.hypot((a - u) * 0.4, y - v) < r)
        return mixc(c, 0x3a8ac8, (d > 0) * ((np.hypot(a * 0.4, y - 0.19) > 0.012)) * 0.8)
    vessel([(0.29, 0), (0.3, 0.02), (0.3, 0.38)], 0.02, out, 0xe8e0d0, segs=30, edge=0xffffff)
    for i in range(13): a = i * 2.4; t = math.sqrt((i + 0.3) / 13); lumpy((math.cos(a) * t * 0.2, 0.4 + 0.15 * (1 - t * t), math.sin(a) * t * 0.2), 0.098, P_, 0.014, 15, 3 + i, MC, n=9, lo=0.94, hi=0.2)
    for x, z in ((0.42, 0.26), (0.22, 0.42)): lumpy((x, 0.09, z), 0.098, P_, 0.014, 15, int(x * 50), MC, n=10, lo=0.94, hi=0.2)
    k = mark(); cy((0, 0, 0), 0.315, 0.055, lambda g, n: mixc(tint(0xfff8ec, g, 10, 0.05), 0x3a8ac8, (np.abs(np.hypot(g[:, 0], g[:, 2]) - 0.2) < 0.02) * 0.9), MP, segs=30, edge=0xffffff); since(k, M(T(-0.4, 0.29, 0.1), RZ(1.22))); done('cotton_balls', 0.17, poly=2900)

def shard_(pts, th, col, m, mat=None, step=0.03, edge=0xffffff, bevel=0.008):
    A = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))); ob = extrude('s', pts[::-1] if A > 0 else pts, th, None, bevel=bevel); dense(ob, step); put(ob, mat or MS, col, edge=edge, amt=0.05); xform(ob, m); return ob
def mirror_shard():
    go()                                                                 # still in the corner of its gilt frame; the hall in it is not this one
    def hall(g, n):
        x, z = g[:, 0] + 0.04, g[:, 2] + 0.02; r = np.maximum(np.abs(x) * 0.8, np.abs(z)); c = np.where((np.abs(z) > np.abs(x) * 0.8)[:, None], np.where((z > 0)[:, None], C(0x98a090, len(g)), C(0xe8f4f4, len(g))), C(0xc8d0a0, len(g))); c = mixc(c, 0x3a2c18, smooth(0.16, 0.05, r) * 0.9); c = mixc(c, 0x8a6a28, (np.abs(((np.log(r + 0.02) * 3.2) % 1) - 0.5) < 0.06) * 0.6); c = mixc(c, 0x7a5a20, (np.abs(np.abs(x) * 0.8 - np.abs(z)) < 0.008) * 0.8); c = mixc(c, 0x0c0a0c, ((np.abs(x) < 0.016) & (np.abs(z - 0.01) < 0.05)) * 1.0); c = mixc(c, 0xffffff, ((np.abs(g[:, 0] * 0.8 + g[:, 2] - 0.1) < 0.02) | (np.abs(g[:, 0] * 0.8 + g[:, 2] - 0.17) < 0.008)) * 0.65); return np.where((np.abs(n[:, 1]) < 0.5)[:, None], C(0x7ab0b0, len(g)), c)
    G_ = lambda g, n: mixc(tint(0xd8a03a, g, 12, 0.16), 0x7a4a14, smooth(0.05, 0.4, nz(g, 14, 3)) * 0.6); m = M(T(0, 0.1, 0), RX(0.16)); k = mark()
    shard_([(-0.42, -0.26), (0.16, -0.26), (0.5, -0.12), (0.2, 0.0), (0.3, 0.2), (-0.02, 0.13), (-0.16, 0.34), (-0.42, 0.2)], 0.026, hall, T(0, 0, 0))
    for a, b in (((-0.46, -0.3), (0.2, -0.3)), ((-0.46, -0.3), (-0.46, 0.24))):
        d = np.array(b) - np.array(a); L = float(np.hypot(*d)); ob = sweep('r', [(a[0] + d[0] * t, 0.014, a[1] + d[1] * t) for t in np.linspace(0, 1, 26)], lambda t: ellipse(0.05, 0.042, 10), n=26); displace(ob, lambda g, n: 0.008 * np.sin((g[:, 0] + g[:, 2]) * 70)); put(ob, MS, G_, edge=0xfff0a0); [ball((a[0] + d[0] * t, 0.05, a[1] + d[1] * t), 0.022, 0xffd870, MS, n=6) for t in np.linspace(0.16, 0.92, 7)]
    to((-0.46, 0.05, -0.3), 0.045, 0.02, 0xf0c050, MS, nu=16, nv=6, edge=0xfff4b0); ball((-0.46, 0.055, -0.3), 0.032, 0xfff0a0, MS, n=7); since(k, m); shard_([(-0.09, -0.05), (0.08, -0.08), (0.03, 0.1)], 0.02, lambda g, n: mixc(tint(0xb8d0d0, g, 6, 0.1), 0xffffff, (np.abs(g[:, 0] + g[:, 2]) < 0.015) * 0.9), M(T(0.4, 0.012, 0.24), RY(0.5))); done('mirror_shard', 0.2)
def memory_shard():
    go()                                                                 # a splinter of an afternoon: the house, the sun, somebody waving; its edges coming apart in squares
    def pic(g, n):
        q = 0.03; x, z = np.round(g[:, 0] / q) * q, np.round(-g[:, 2] / q) * q; c = mixc(C(0xf8a860, len(g)), 0x5a7ae0, smooth(-0.02, 0.3, z)); c = mixc(c, 0xfff0a0, np.hypot(x - 0.12, z - 0.09) < 0.075); c = mixc(c, 0x4aa84a, z < -0.1 + 0.03 * np.sin(x * 9)); c = mixc(c, 0xf4ecd8, (np.abs(x + 0.12) < 0.09) & (z > -0.13) & (z < 0.01)); c = mixc(c, 0xc83a4a, (z >= 0.01) & (np.abs(x + 0.12) < 0.125 - (z - 0.01) * 1.3) & (z < 0.1)); c = mixc(c, 0x3a4a8a, (np.abs(x + 0.12) < 0.02) & (z < -0.05) & (z > -0.13)); c = mixc(c, 0x2a1c30, (np.abs(x - 0.09) < 0.016) & (np.abs(z + 0.12) < 0.05)); gl = nz(np.stack([x * 0.4, z * 0, z], 1), 11, 5) > 0.42; c = mixc(c, 0xff5ad8, gl * 0.8); e = np.where((np.abs(n[:, 1]) < 0.5)[:, None], np.where((np.sin(g[:, 0] * 40 + g[:, 2] * 50) > 0)[:, None], C(0x5af0f0, len(g)), C(0xff6ad8, len(g))), c); return e
    m = M(T(0, 0.3, 0), RX(1.05), RY(0.12)); shard_([(-0.34, -0.12), (-0.12, -0.3), (0.06, -0.24), (0.3, -0.3), (0.36, 0.02), (0.2, 0.26), (0.0, 0.2), (-0.2, 0.34), (-0.3, 0.12)], 0.07, pic, m, step=0.02, bevel=0.004)
    rnd = random.Random(7)
    for i in range(16): a = i / 16 * math.tau; r = rnd.uniform(0.4, 0.5); s = rnd.uniform(0.03, 0.065); p = np.array([math.cos(a) * r, 0, math.sin(a) * r * 0.92, 1]); w = m @ p; bx((0, 0, 0), (s, s, s), (0x5af0f0, 0xff6ad8, 0xf8d060, 0x5a7ae0)[i % 4], MS, m=M(T(float(w[0]), max(s * 0.6, float(w[1])), float(w[2]) + rnd.uniform(-0.05, 0.05)), RY(rnd.uniform(0, 1)), RX(rnd.uniform(0, 1))), b=0.004, edge=0xffffff)
    lumpy((0.0, 0.03, 0.02), (0.2, 0.05, 0.14), lambda g, n: tint(0x6a4a9a, g, 10, 0.2), 0.02, 9, 3, MS, edge=0xd8b0ff); [horn([(x, 0.03, z), (x * 1.5, h * 0.6, z * 1.4), (x * 1.9, h, z * 1.6)], [0.035, 0.026, 0.003], 0x9a70d8, n=6, k=1, mat=MS, edge=0xf0d8ff) for x, z, h in ((0.14, 0.08, 0.17), (-0.15, 0.07, 0.2), (0.05, 0.12, 0.13))]; done('memory_shard', 0.14, poly=2900)
def sharp_iron():
    go()                                                                 # a bar ground down to an edge, the grinding still bright on it, its tang drilled
    pts = [(-0.5, -0.045), (-0.24, -0.045), (-0.22, -0.115), (0.2, -0.13), (0.42, -0.07), (0.52, 0.075), (0.2, 0.1), (-0.22, 0.095), (-0.24, 0.045), (-0.5, 0.045)]
    ob = extrude('s', pts[::-1] if sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) > 0 else pts, 0.06, None, bevel=0.006); dense(ob, 0.022); g = get_co(ob); lo = np.interp(g[:, 0], [-0.22, 0.2, 0.42, 0.52], [-0.115, -0.13, -0.07, 0.075]); k_ = np.clip((g[:, 2] - lo) / 0.085, 0.08, 1) * (g[:, 0] > -0.215) + (g[:, 0] <= -0.215); mid = (g[:, 1].min() + g[:, 1].max()) / 2; g[:, 1] = mid + (g[:, 1] - mid) * k_; set_co(ob, g); recalc(ob)
    def f(g, n):
        lo = np.interp(g[:, 0], [-0.22, 0.2, 0.42, 0.52], [-0.115, -0.13, -0.07, 0.075]); d = g[:, 2] - lo; c = mixc(tint(0x5c6068, g, 10, 0.16), 0xa85a2c, smooth(0.0, 0.35, nz(g, 6, 3, 2)) * 0.85); b = (d < 0.088) & (g[:, 0] > -0.215); c = np.where(b[:, None], tint(0xc8d4dc, g, 8, 0.08), c); c = mixc(c, 0x7a8a98, (b & (np.sin(g[:, 0] * 190 + g[:, 2] * 60) > 0.55)) * 0.6); c = mixc(c, 0xffffff, ((d < 0.018) & (g[:, 0] > -0.215)) * 0.9); return mixc(c, 0x14100e, ((np.hypot(g[:, 0] + 0.33, g[:, 2]) < 0.018) | (np.hypot(g[:, 0] + 0.44, g[:, 2]) < 0.018)) * 1.0)
    put(ob, MS, f, edge=0xf0f8ff); xform(ob, M(T(0, 0.075, 0), RX(0.2)))
    k = mark(); bx((0, 0, 0), (0.3, 0.075, 0.16), lambda g, n: mixc(tint(0x8a8478, g, 40, 0.24), 0x4a5a5a, (g[:, 1] < 0) * 0.7), MC, b=0.014, edge=0xe8e0d0, d=0.03); since(k, M(T(0.28, 0.04, 0.27), RY(-0.3))); crumbs((0.05, 0, 0.2), 0.16, 10, [0x8a949c, 0xa85a2c], (0.006, 0.014), 4); done('sharp_iron', 0.24)

def specimen_jar():
    go()                                                                 # sealed in red wax; what is curled up in it has turned to look
    def art(c, g, n):
        a = ang(g) * 0.29; y = g[:, 1] - 0.36; c = mixc(c, 0x7aa84a, smooth(0.62, 0.05, g[:, 1]) * 0.4); c = mixc(c, 0x4a5a2a, (np.abs(g[:, 1] - 0.62) < 0.008) * 0.6)
        for bxx, by, br in ((-0.17, 0.2, 0.02), (0.18, 0.1, 0.014), (0.16, 0.23, 0.022), (-0.18, -0.02, 0.013)): c = mixc(c, 0xffffff, (np.abs(np.hypot(a - bxx, y - by) - br) < 0.006) * 0.9)
        return c
    la(res([(0, 0), (0.25, 0), (0.29, 0.04), (0.29, 0.6), (0.244, 0.7), (0.244, 0.76), (0, 0.76)], 0.014), lambda g, n: art(glass(0xd8e4a0, g, n), g, n), MP, segs=84, edge=0xffffff); cy((0, 0.79, 0), 0.262, 0.07, 0x3a3230, MP, segs=26, edge=0xb0a090); lumpy((0, 0.835, 0), (0.22, 0.035, 0.22), lambda g, n: mixc(tint(0xb82c2c, g, 9, 0.14), 0xff8a7a, smooth(0.2, 0.45, nz(g, 8, 3)) * 0.5), 0.012, 9, 3, MP, edge=0xffa898)
    for i in range(9): a = i / 9 * math.tau + 0.3; L = 0.07 + 0.1 * ((i * 7) % 5) / 5; horn([(math.cos(a) * 0.21, 0.835, math.sin(a) * 0.21), (math.cos(a) * 0.272, 0.8, math.sin(a) * 0.272), (math.cos(a) * 0.272, 0.8 - L, math.sin(a) * 0.272)], [0.032, 0.03, 0.022], 0xb82c2c, n=8, k=1, edge=0xffa898)
    on = lambda u, v, R=0.262: (math.sin(u / 0.29) * R, 0.36 + v, math.cos(u / 0.29) * R)      # (pressed to the glass from inside)
    sp = [on(math.cos(t) * r, math.sin(t) * r - 0.03) for t, r in ((2.0 - i * 0.44, 0.15 - 0.0085 * i) for i in range(13))]; horn(sp, [0.045 + 0.0 * i if i < 5 else max(0.012, 0.05 - 0.005 * (i - 4)) for i in range(13)], lambda g, n: mixc(tint(0xffe4cc, g, 12, 0.1), 0xd08a78, (np.sin(np.arctan2(g[:, 1] - 0.33, g[:, 0]) * 15) > 0.45) * 0.7), n=50, k=2, edge=0xffffff)
    h = on(-0.03, 0.14, 0.235); lumpy(h, (0.105, 0.085, 0.075), lambda g, n: tint(0xffecd8, g, 9, 0.08), 0.008, 9, 3, MP, edge=0xffffff, lo=0.92, hi=0.2); _find.eyeball(M(T(-0.005, 0.505, 0.285), RY(0.0)), 0.04, 0xf0a01c); [horn([on(-0.1 + dz, 0.01 + dy, 0.27), on(-0.02 + dz, 0.0 + dy, 0.285), on(0.0 + dz, 0.05 + dy, 0.29)], [0.018, 0.014, 0.006], 0xffe4cc, n=8, k=1, edge=0xffffff) for dz, dy in ((0.0, 0.02), (0.05, -0.02))]
    cord([(0.255, 0.7, 0.06), (0.32, 0.6, 0.12), (0.34, 0.42, 0.17)], 0.009, 0xf0e0b0, 0xa88a54); k = mark(); ex([(-0.075, -0.13), (0.075, -0.13), (0.075, 0.09), (0.0, 0.14), (-0.075, 0.09)], 0.012, lambda g, n: mixc(tint(0xf4e8c8, g, 14, 0.06), 0x2a2420, ((np.abs(((g[:, 2] * 18) % 1) - 0.5) < 0.13) & (np.abs(g[:, 0]) < 0.05) & (g[:, 2] < 0.05)) * 0.8), MC, edge=0xffffff); since(k, M(T(0.36, 0.27, 0.19), RY(0.9), RX(math.pi / 2 - 0.1), RY(math.pi))); done('specimen_jar', 0.17)
def moon_milk():
    go()                                                                 # a dairy bottle under a dented foil cap, the moon on it, the milk faintly blue
    def art(g, n):
        a = ang(g); y = g[:, 1]; c = mixc(tint(0xf4f2ff, g, 6, 0.04), 0xb8b0f0, smooth(0.1, -0.5, n[:, 0]) * 0.4); c = mixc(c, 0xcfe4f0, (y > 0.6) * 0.9); c = mixc(c, 0xffffff, smooth(0.16, 0.05, np.abs(a - 0.95)) * 0.8); on = (np.abs(a) < 0.82) & (y > 0.1) & (y < 0.4); c = np.where(on[:, None], tint(0x3c48b8, g, 8, 0.1), c); c = mixc(c, 0xffffff, on & (nz(g, 30, 3) > 0.47)); return mixc(c, 0xf0d070, (on & ((np.abs(np.abs(a) - 0.78) < 0.035) | (np.abs(np.abs(y - 0.25) - 0.14) < 0.007))) * 1.0)
    la(res([(0, 0), (0.18, 0), (0.205, 0.03), (0.205, 0.46), (0.15, 0.6), (0.112, 0.68), (0.112, 0.78), (0.13, 0.79), (0.13, 0.82), (0, 0.82)], 0.014), art, MS, segs=84, edge=0xffffff, lo=0.93, hi=0.25); R_ = 0.208; horn([(math.sin(0.09 + math.cos(b) * 0.4) * R_, 0.25 + math.sin(b) * 0.088, math.cos(0.09 + math.cos(b) * 0.4) * R_) for b in np.linspace(0.75, 2 * math.pi - 0.75, 9)], [0.003, 0.016, 0.025, 0.031, 0.033, 0.031, 0.025, 0.016, 0.003], 0xffe07a, n=24, k=2, edge=0xffffff)
    fo = lathe('f', res([(0.146, 0.74), (0.142, 0.8), (0.128, 0.845), (0, 0.85)], 0.02), 30); displace(fo, lambda g, n: 0.009 * np.sin(np.arctan2(g[:, 2], g[:, 0]) * 15) * (g[:, 1] < 0.84) - 0.02 * np.exp(-((g[:, 0] - 0.03) ** 2 + g[:, 2] ** 2) / 0.003) * (g[:, 1] > 0.83)); put(fo, MS, lambda g, n: mixc(tint(0xb8a8f0, g, 9, 0.12), 0xffffff, (np.sin(np.arctan2(g[:, 2], g[:, 0]) * 15) > 0.5) * 0.7), edge=0xffffff)
    lumpy((0.24, 0.012, 0.18), (0.17, 0.014, 0.12), 0xf4f2ff, 0.016, 6, 3, MS); [ball((x, 0.012, z), (r, 0.014, r), 0xf4f2ff, MS, n=7) for x, z, r in ((0.42, 0.24, 0.035), (0.1, 0.32, 0.028))]; done('moon_milk', 0.19)
def sample_mimic_egg():
    go()                                                                 # packed in shredded paper in a dish; it is nearly an egg
    rnd = random.Random(8); vessel([(0.26, 0), (0.33, 0.03), (0.37, 0.13)], 0.022, lambda g, n: mixc(tint(0xb8d0d0, g, 8, 0.1), 0xffffff, (g[:, 1] > 0.1) * 0.8), 0x8aa8a8, segs=30, edge=0xffffff)
    for i in range(44): a = rnd.uniform(0, 6.28); r = rnd.uniform(0.16, 0.32); tu([(math.cos(a) * r, 0.07, math.sin(a) * r), (math.cos(a + 0.35) * (r + 0.02), rnd.uniform(0.12, 0.19), math.sin(a + 0.35) * (r + 0.02)), (math.cos(a + 0.8) * r, 0.09, math.sin(a + 0.8) * r)], 0.012, rnd.choice((0xf0e8d0, 0xe0d0a8, 0xfffaf0)), MC, segs=3)
    o = ellipsoid('e', (0, 0, 0), (0.24, 0.32, 0.24), None, 30); g = get_co(o); g[:, [0, 2]] *= (1 - 0.32 * np.clip(g[:, 1] / 0.32, 0, 1) ** 1.5)[:, None]; mouth = lambda g: np.abs(g[:, 1] - 0.02 - 0.05 * np.cos(ang(g) * 1.6)) / (0.055 * np.clip(1.0 - (np.abs(ang(g)) / 1.25) ** 2, 0.0, 1) + 1e-4); q = np.clip(1 - mouth(g), 0, 1) * (np.abs(ang(g)) < 1.2); g[:, [0, 2]] *= (1 - 0.14 * q ** 0.5)[:, None]; set_co(o, g); recalc(o); m = M(T(0, 0.38, 0), RX(-0.12), RZ(-0.12))
    def f(g, n): c = mixc(mixc(tint(0xb8d8a8, g, 7, 0.08), 0x5a8a5a, (nz(g, 17, 6) > 0.3) * 0.75), 0xf4f8e0, smooth(0.1, 0.34, g[:, 1]) * 0.5); q = (mouth(g) < 1) & (np.abs(ang(g)) < 1.2); c = mixc(c, 0x8a2c3c, q * 1.0); return mixc(c, 0x3a0c18, (mouth(g) < 0.45) & (np.abs(ang(g)) < 1.0))
    put(o, MP, f, edge=0xffffff); xform(o, m); k = mark()
    for i in range(11):
        a = -0.95 + i * 0.19; y = 0.02 + 0.05 * math.cos(a * 1.6); h = 0.055 * (1 - (a / 1.25) ** 2); R = 0.238
        for s in ((1, -1) if i % 2 else (1,)): horn([(math.sin(a) * R, y + s * h * 1.05, math.cos(a) * R), (math.sin(a) * (R + 0.006), y + s * h * 0.35, math.cos(a) * (R + 0.006)), (math.sin(a) * R * 0.99, y - s * h * 0.25, math.cos(a) * R * 0.99)], [0.02, 0.014, 0.003], 0xfffbe8, n=6, k=1, edge=0xffffff)
    since(k, m); k = mark(); _find.eyeball(np.eye(4), 0.055, 0xf0a01c, slit=True); since(k, M(m, T(0.075, 0.16, 0.175), RX(-0.35), RY(0.3)))
    done('sample_mimic_egg', 0.14, poly=3400)
def build(key): globals()[key]()
