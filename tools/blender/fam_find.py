"""Teeth, tallow, organs and the finds that hum (round 45): what hangs beside a thing as its makings, or on the research table."""
from fam_craft import *
import fam_dish as _dish
from fam_dish import vessel, broth, chunks, egg_half
def go(): begin(globals()); _dish.__dict__.update({k: globals()[k] for k in ('MW', 'MM', 'MP', 'MS', 'MC')})
BONE = 0xf0e4c0
def bone(base=BONE, stain=0x9a6a34, seed=0):
    return lambda g, n: mixc(tint(base, g, 14, 0.1, seed), stain, smooth(0.05, 0.45, nz(g * np.array([0.5, 1, 1]), 6, seed + 3)) * 0.6)
def horn(pts, radii, col, flat_=1.0, n=26, k=2, mat=None, edge=0xfffbe8, m=None, rough=0.004):
    ob = skin_tube('h', pts, radii, k, n=n); displace(ob, lambda g, nn: rough * nz(g, 26, 2)); xform(ob, M(m if m is not None else np.eye(4), S(1, 1, flat_))); return put(ob, mat or MP, col, edge=edge)
def lumpy(c, r, col, amp=0.02, f=9, seed=1, mat=None, m=None, n=14, edge=0xffffff, **k):
    o = ellipsoid('l', c, r if hasattr(r, '__len__') else (r, r, r), None, n); displace(o, lambda g, nn: amp * nz(g, f, seed, 2)); 
    if m is not None: xform(o, m)
    return put(o, mat or MP, col, edge=edge, **k)
def cord(p, r=0.012, c=0xc89a52, d=0x7a4e20, n=0): return rope(p, r, c, d, **({'n': n} if n else {}))

def stone():
    go()                                                            # three of them: one banded, one flecked, one flat for skimming
    lumpy((-0.08, 0.19, -0.05), (0.33, 0.19, 0.26), lambda g, n: mixc(mixc(tint(0x8a8c8e, g, 12, 0.14), 0xe8e4d8, (np.abs(((g[:, 1] * 5 + g[:, 0] * 2 + 0.3 * nz(g, 4, 3)) % 1) - 0.5) < 0.09) * 0.9), 0x5a7a4a, smooth(0.15, 0.45, nz(g, 5, 9)) * (n[:, 1] > 0.1) * 0.8), 0.05, 4, 2, MC, n=18)
    lumpy((0.3, 0.11, 0.17), (0.17, 0.11, 0.14), lambda g, n: mixc(tint(0xa87860, g, 30, 0.2), 0x3a2c28, (nz(g, 34, 6) > 0.35) * 0.8), 0.03, 5, 5, MC); lumpy((-0.16, 0.05, 0.31), (0.19, 0.05, 0.13), lambda g, n: tint(0x5c6e7c, g, 14, 0.16), 0.02, 5, 8, MC); done('stone', 0.11)
def wolf_fang():
    go()                                                            # hooked, its root still ragged, a turn of sinew round it
    horn([(-0.42, 0.1, 0.1), (-0.12, 0.13, 0.02), (0.18, 0.1, -0.06), (0.5, 0.02, 0.1)], [0.1, 0.125, 0.085, 0.006], lambda g, n: mixc(mixc(bone(0xf0dca8, 0xa8702c, 1)(g, n), 0x7a4a20, smooth(-0.18, -0.4, g[:, 0]) * 0.8), 0xffffff, (np.abs(g[:, 2] + 0.02 - 0.3 * g[:, 0] ** 2) < 0.012) * 0.4), n=34, k=3); lumpy((-0.43, 0.1, 0.1), (0.06, 0.095, 0.09), 0x9a3a34, 0.03, 16, 3)
    for i in range(4): to((-0.27 + 0.035 * i, 0.12, 0.055 - 0.012 * i), 0.122, 0.014, 0xd8c090, MC, m=RZ(math.pi / 2), nu=18, nv=5)
    done('wolf_fang', 0.11)
def chisel(key, L, col, stain, w, bend):
    go(); ob = sweep('t', [(x, 0.09 + bend * (1 - (2 * x) ** 2), 0) for x in np.linspace(-0.5, 0.44, 22)], lambda t: ellipse(0.062 * (1 - 0.35 * t ** 6), w, 14), n=22); g = get_co(ob); g[:, 1] -= 0.09 * np.clip((g[:, 0] - 0.24) / 0.22, 0, 1) * (g[:, 1] > 0.09 + bend * 0.5); set_co(ob, g); recalc(ob)
    put(ob, MP, lambda g, n: mixc(mixc(mixc(tint(col, g * np.array([0.25, 1, 1]), 20, 0.14), stain, smooth(0.0, 0.5, nz(g, 5, 3)) * 0.6), 0xfff4d8, smooth(0.24, 0.32, g[:, 0]) * (n[:, 1] > 0.1) * 0.9), 0x6a2a1c, smooth(-0.34, -0.46, g[:, 0]) * 0.85), edge=0xfff4c8); lumpy((-0.47, 0.08, 0), (0.07, 0.085, w * 1.25), 0xc0605a, 0.03, 14, 4, edge=0xffc0b8)
    return done
def hare_incisor(): chisel('hare_incisor', 0.21, 0xf0c050, 0xa86a1c, 0.12, 0.05); [tu([(-0.4, 0.165, z), (-0.05, 0.195, z), (0.26, 0.15, z)], 0.008, 0xa86a1c, MP, segs=4) for z in (-0.045, 0.045)]; done('hare_incisor', 0.21)
def rat_incisor(): chisel('rat_incisor', 0.09, 0xf08a28, 0x9a4212, 0.075, 0.2); done('rat_incisor', 0.09)
def unc_hook():
    go()                                                            # a brass porter's hook: a turned wooden grip, three prongs
    B_ = lambda g, n: mixc(tint(BRASS, g, 9, 0.12), 0x5a3a14, smooth(0.1, 0.4, nz(g, 8, 3)) * 0.6); la(res([(0, 0), (0.05, 0.0), (0.062, 0.05), (0.05, 0.13), (0.062, 0.21), (0.045, 0.27), (0, 0.27)], 0.02), wood(0x7a2c20, 3), MW, M(T(-0.5, 0.08, 0), RZ(-math.pi / 2)), segs=16, edge=0xf0a080); cy((-0.1, 0.08, 0), 0.026, 0.3, B_, MS, axis='x', segs=10, edge=0xfff0b0); [to((x, 0.08, 0), 0.034, 0.014, B_, MS, m=RZ(math.pi / 2), nu=14, nv=6) for x in (-0.22, -0.1, 0.04)]; ball((0.06, 0.08, 0), (0.05, 0.045, 0.06), B_, MS, n=9)
    for a in (-0.62, 0.0, 0.62): k = mark(); tu([(0, 0, 0), (0.16, 0.04, 0), (0.33, 0.1, 0), (0.42, 0.2, 0), (0.36, 0.3, 0), (0.25, 0.3, 0)], 0.026, B_, MS, segs=8, edge=0xfff0b0); ball((0.24, 0.3, 0), 0.03, 0xffe8a0, MS, n=6); since(k, M(T(0.07, 0.08, 0), RY(a)))
    done('unc_hook', 0.23)
def worm_jaw():
    go()                                                            # both of the pair, glossy black, serrated inside the curve
    for s, m in ((1, np.eye(4)), (-1, M(T(0.06, 0.0, 0.3), RY(0.5), S(0.75, 0.75, 0.75)))):
        k = mark(); horn([(-0.4, 0.08, 0.1), (-0.15, 0.1, -0.08), (0.15, 0.08, -0.1), (0.42, 0.02, 0.08)], [0.075, 0.1, 0.07, 0.006], lambda g, n: mixc(mixc(tint(0x34303c, g, 8, 0.12), 0x8a5a34, smooth(-0.25, -0.42, g[:, 0]) * 0.8), 0xb8c4e0, (np.abs(g[:, 1] - 0.15) < 0.014) * 0.7), n=32, k=3, edge=0x9aa4c8); [ex([(-0.03, 0), (0.03, 0), (0.0, 0.07)], 0.03, 0x5a5468, MP, M(T(-0.22 + i * 0.09, 0.075, 0.03 - 0.03 * math.sin(i * 0.7)), RY(0.12 * (i - 2)), S(1, 1, 1)), edge=0xb8c4e0) for i in range(6)]; lumpy((-0.42, 0.075, 0.11), (0.06, 0.07, 0.065), 0xb05048, 0.02, 14, 3); since(k, m)
    done('worm_jaw', 0.1)
def wt_spine():
    go()                                                            # jointed like the arm that touches the wire, scorched where it did
    P = [(-0.48, 0.05, 0.12), (-0.2, 0.07, -0.12), (0.12, 0.09, 0.1), (0.42, 0.06, -0.08)]
    for i in range(3): a, b = P[i], P[i + 1]; horn([a, tuple((np.array(a) + np.array(b)) / 2 + np.array([0, 0.02, 0])), b], [0.042 - 0.006 * i, 0.03 - 0.005 * i, 0.036 - 0.006 * i], (lambda i: lambda g, n: mixc(tint((0x6a7a8c, 0x7c6a5a, 0x8a4a34)[i], g * np.array([0.4, 1, 1]), 18, 0.16), 0xd8c8a8, (nz(g, 14, 4) > 0.3) * 0.5))(i), n=12, k=1, edge=0xd8e4f0)
    for i in range(1, 3): ball(P[i], 0.06 - 0.006 * i, 0xd0a868, MS, n=8, edge=0xfff0c8); cy(P[i], 0.022, 0.14, STEEL, MS, segs=8, edge=0xffffff)
    ball(P[0], 0.065, 0xc05848, MP, n=8); horn([P[3], (0.5, 0.05, -0.12), (0.54, 0.035, -0.15)], [0.03, 0.02, 0.004], 0x1c1614, n=6, k=1, edge=0xff9a40); [horn([(x, 0.1, z), (x + 0.03, 0.2, z)], [0.018, 0.003], 0xd8c8a8, n=4, k=1) for x, z in ((-0.36, 0.03), (-0.28, -0.05), (-0.08, -0.03), (0.02, 0.05), (0.24, 0.02))]; done('wt_spine', 0.25)
def mantis_blade():
    go()                                                            # chrome like a turnstile's arm, folded, a row of teeth under it
    C_ = lambda g, n: mixc(tint(0xa8b8c4, g, 5, 0.1), 0xffffff, (np.abs(g[:, 1] - 0.14) < 0.012) * 0.8); horn([(-0.5, 0.05, 0.16), (-0.2, 0.1, 0.1), (0.12, 0.1, -0.1)], [0.05, 0.06, 0.05], C_, n=20, mat=MS); horn([(0.12, 0.1, -0.1), (0.3, 0.09, 0.08), (0.3, 0.06, 0.28), (0.14, 0.03, 0.44)], [0.055, 0.05, 0.038, 0.004], C_, n=26, mat=MS); ball((0.12, 0.1, -0.1), 0.068, 0x4f8a5c, MP, n=9, edge=0xc0f0c8); ball((-0.49, 0.05, 0.16), 0.06, 0x4f8a5c, MP, n=8, edge=0xc0f0c8)
    for i in range(7): t = i / 6; horn([(-0.36 + t * 0.4, 0.09, 0.17 - 0.17 * t), (-0.35 + t * 0.4 + 0.02, 0.07, 0.25 - 0.17 * t)], [0.018, 0.003], 0xe84a34, n=4, k=1, edge=0xffc0a0)
    for i in range(5): t = i / 4; horn([(0.27 - 0.04 * t * t, 0.07, 0.1 + 0.2 * t), (0.2 - 0.05 * t, 0.055, 0.09 + 0.2 * t)], [0.016, 0.003], 0xe84a34, n=4, k=1, edge=0xffc0a0)
    done('mantis_blade', 0.28)
def gulper_tooth():
    go()                                                            # a strip of gum curling at its end, its teeth all leaning back
    path = lambda t: (-0.48 + 0.96 * t, 0.05 + 0.13 * max(0, t - 0.7) ** 1.3 * 2.2, 0.06 * math.sin(t * 4.5)); ribbon(path, 0.15, (0, 0.1, 1), 40, lambda g, n, u, v: mixc(tint(0xe07a80, g, 12, 0.14), 0x9a2c3c, smooth(0.25, 0.05, np.minimum(v, 1 - v)) * 0.7), nv=8, th=0.07, edge=0xffc8c8)
    for i in range(17): t = 0.03 + i * 0.058; p = path(t); [horn([(p[0], p[1] + 0.02, p[2] + dz), (p[0] - 0.015, p[1] + 0.085, p[2] + dz), (p[0] - 0.06, p[1] + 0.13, p[2] + dz)], [0.022, 0.016, 0.003], 0xf8f0d8, n=5, k=1, edge=0xffffff) for dz in ((-0.03, 0.035) if i % 2 else (0.0,))]
    done('gulper_tooth', 0.19)
def garbage_bag():
    go()                                                            # full, its neck twisted and tied off in yellow, light sliding over it
    o = ellipsoid('b', (0, 0.3, 0), (0.36, 0.31, 0.33), None, 26); displace(o, lambda g, n: 0.045 * nz(g, 5, 3) - 0.028 * np.abs(np.sin(np.arctan2(g[:, 2], g[:, 0]) * 7 + 2 * nz(g, 3, 5))) * smooth(0.25, 0.6, g[:, 1])); put(o, MS, lambda g, n: mixc(tint(0x343a46, g, 7, 0.14), 0xa8bcd8, smooth(0.25, 0.5, nz(g * np.array([1, 0.4, 1]), 9, 7)) * 0.85), edge=0xa8bcd8)
    rows = [[(math.cos(a) * r * (1 + 0.24 * math.sin(a * 6)), y, math.sin(a) * r * (1 + 0.24 * math.sin(a * 6 + 1))) for a in np.linspace(0, math.tau, 36, endpoint=False)] for r, y in ((0.13, 0.55), (0.06, 0.62), (0.05, 0.66), (0.09, 0.72), (0.17, 0.8), (0.15, 0.79), (0.04, 0.7))]; t = grid_mesh('n', rows, close_v=True); recalc(t); put(t, MS, lambda g, n: tint(0x465062, g, 14, 0.2), edge=0xc0d4f0); [to((0, 0.64 + 0.02 * i, 0), 0.062, 0.015, 0xf0c020, MP, nu=16, nv=6, edge=0xfff0a0) for i in (0, 1)]; [tu([(0.06, 0.65, 0), (0.17, 0.68 + dy, 0.05), (0.22, 0.6 + dy, 0.1)], 0.013, 0xf0c020, MP, segs=5) for dy in (0.0, 0.05)]; done('garbage_bag', 0.34)
def feather(m, L=0.3, w=0.05, col=0xffffff, rach=0xc8b890):
    k = mark(); sheet(lambda u, v: (L * u, 0.05 * L * math.sin(u * 3) * 2 + 0.25 * w * abs(2 * v - 1), (v - 0.5) * 2 * w * math.sin(math.pi * min(1, 0.1 + 0.9 * u)) ** 0.6 * (1 - 0.12 * abs(math.sin(u * 26)))), 14, 6, lambda g, n, u, v: mixc(tint(col, g, 20, 0.05), 0xb0a890, (np.abs(np.sin(u * 40 - np.abs(v - 0.5) * 9)) < 0.2) * 0.5), 0.008, MC, edge=0xffffff); tu([(-0.06 * L, 0, 0), (L * 0.5, 0.012, 0), (L, 0.015, 0)], 0.006, rach, MC, segs=4); since(k, m)
def hen_down():
    go()                                                            # a double handful, tied in gold silk: soft as a cloud, a few whole feathers in it
    rnd = random.Random(3); W_ = lambda g, n: mixc(tint(0xfffdf6, g, 11, 0.03), 0xf4d8c8, smooth(0.15, 0.5, nz(g, 9, 6)) * 0.6)
    for s in (-1, 1):
        for i in range(9): a = i * 2.4; q = 0.13 * math.sqrt((i + 0.4) / 9); x = 0.1 + 0.024 * i; r = 0.075 + 0.05 * ((i * 5) % 9) / 9; lumpy((s * (x + 0.02), 0.17 + math.sin(a) * q * (0.6 + 0.09 * i), math.cos(a) * q * (0.7 + 0.1 * i)), (r * 1.15, r, r), W_, 0.022, 11, 3 + i, MC, n=10, edge=0xffffff, lo=0.94, hi=0.25)
    for i in range(12): s = 1 if i % 2 else -1; a = i * 2.4; feather(M(T(s * 0.1, 0.17, 0), RY((0 if s > 0 else math.pi) + math.sin(a) * 0.75), RZ(0.1 + 0.8 * ((i * 7) % 12) / 12), RX(rnd.uniform(-0.6, 0.6))), rnd.uniform(0.32, 0.42), rnd.uniform(0.045, 0.065), 0xffffff, 0xd8b890)
    [ring_rope((x, 0.17, 0), 0.085, 0.02, 0xf0c040, 0xa8741c, ax='x', n=14) for x in (-0.03, 0.02)]; [tu([(0.0, 0.25, 0.04), (0.06 * s, 0.33, 0.12), (0.12 * s, 0.24, 0.2)], 0.014, 0xf0c040, MC, segs=5) for s in (-1, 1)]; done('hen_down', 0.15, poly=3200)
def pigeon_tallow():
    go()                                                            # curls shaved off it on a scrap of paper, two grey feathers stuck in
    sheet(lambda u, v: ((u - 0.5) * 0.9, 0.012 + 0.05 * abs(2 * u - 1) ** 4 + 0.008 * math.sin(v * 21), (v - 0.5) * 0.66), 18, 14, lambda g, n, u, v: mixc(tint(0xc89a5c, g, 12, 0.12), 0x7a5028, smooth(0.1, 0.4, nz(g, 7, 3)) * 0.6), 0.012, edge=0xf0d098)
    for i, (x, z, y, r, a) in enumerate(((-0.16, 0.04, 0.09, 0.11, 0.3), (0.1, 0.1, 0.09, 0.12, 1.4), (0.06, -0.12, 0.09, 0.1, 2.3), (-0.05, 0.02, 0.2, 0.1, 0.9), (0.24, -0.02, 0.08, 0.08, 0.2))):
        k = mark(); ribbon(lambda t: ((0.25 + 0.75 * t) * r * math.cos(t * 8.5), (0.25 + 0.75 * t) * r * math.sin(t * 8.5), 0), 0.13 + 0.02 * (i % 3), (0, 0, 1), 34, lambda g, n, u, v: mixc(tint(0xf4e4a8, g, 14, 0.08), 0xc8983c, smooth(0.0, 0.45, nz(g, 9, i)) * 0.6), nv=5, th=0.02, edge=0xfffce0); since(k, M(T(x, y, z), RY(a)))
    feather(M(T(-0.06, 0.16, 0.1), RY(0.8), RZ(0.55)), 0.42, 0.05, 0x8a929e, 0x40444c); feather(M(T(0.12, 0.13, -0.05), RY(-0.7), RZ(0.35)), 0.36, 0.045, 0x6a7280, 0x40444c); done('pigeon_tallow', 0.13)
def puffball():
    go()                                                            # one cut to show it white all through, a young one, a leaf of litter
    def f(g, n): return mixc(mixc(tint(0xf8f0dc, g, 9, 0.05), 0xc8a878, (np.minimum(np.abs(((g[:, 0] * 9 + 0.4 * nz(g, 5, 2)) % 1) - 0.5), np.abs(((g[:, 2] * 9 + 0.4 * nz(g, 5, 4)) % 1) - 0.5)) < 0.07) * 0.75), 0x9a7044, smooth(0.12, 0.02, g[:, 1]) * 0.8)
    o = ellipsoid('p', (-0.07, 0.29, 0), (0.33, 0.29, 0.32), None, 24); displace(o, lambda g, n: 0.02 * nz(g, 5, 2)); g = get_co(o); cut = g[:, 0] * 0.6 + g[:, 2] * 0.8 - 0.14; g -= np.maximum(0, cut)[:, None] * np.array([0.6, 0, 0.8]); set_co(o, g); recalc(o)
    put(o, MC, lambda g, n: np.where(((g[:, 0] * 0.6 + g[:, 2] * 0.8 > 0.128) & (n[:, 0] * 0.6 + n[:, 2] * 0.8 > 0.8))[:, None], mixc(tint(0xfffdf4, g, 20, 0.04), 0xe8dcb8, (np.hypot(g[:, 1] - 0.29, g[:, 0] * 0.8 - g[:, 2] * 0.6) > 0.2) * 0.8), f(g, n)), edge=0xffffff); lumpy((0.32, 0.11, 0.13), (0.13, 0.115, 0.13), f, 0.012, 6, 7, MC, edge=0xffffff); k = mark(); ex([(math.cos(a) * 0.16, math.sin(a) * 0.19) for a in np.linspace(0, math.tau, 20, endpoint=False)][::-1], 0.03, 0xfffaf0, MC, np.eye(4), edge=0xe8dcb8); since(k, M(T(0.13, 0.02, 0.38), RY(0.4)))
    leaf(0.26, 0.09, 0xb8742c, M(T(-0.4, 0.015, 0.2), RY(0.9))); leaf(0.2, 0.07, 0x8a5a2c, M(T(0.36, 0.015, -0.12), RY(2.2))); done('puffball', 0.12)
def vent_tuber():
    go()                                                            # knuckled, sprouting pink eyes, roots still on, one halved
    o = skin_tube('t', [(-0.38, 0.12, 0.02), (-0.18, 0.16, -0.05), (0.02, 0.14, 0.02), (0.2, 0.17, -0.04), (0.37, 0.12, 0.03)], [0.08, 0.15, 0.115, 0.15, 0.07], 2, n=30); displace(o, lambda g, n: 0.022 * nz(g, 8, 3)); put(o, MC, lambda g, n: mixc(mixc(tint(0xe0c498, g, 12, 0.1), 0x9a7040, smooth(0.05, 0.4, nz(g, 6, 5)) * 0.7), 0x7a5430, (np.abs(np.sin(g[:, 0] * 34 + nz(g, 8, 2))) < 0.1) * 0.5), edge=0xfff0d0)
    for x, z, y, a in ((-0.2, 0.05, 0.29, 0.3), (0.2, 0.02, 0.3, -0.4), (0.02, 0.1, 0.23, 0.6), (-0.34, 0.06, 0.18, 0.9)): k = mark(); horn([(0, 0, 0), (0.01, 0.07, 0), (0.04, 0.12, 0.01)], [0.032, 0.022, 0.01], 0xe87aa0, n=6, k=1, edge=0xffd0e0); since(k, M(T(x, y - 0.03, z), RZ(a)))
    xform(F.P['main'][0], T(0, -0.03, 0)); [tu([(s * 0.4, 0.1, 0.02), (s * 0.46, 0.1 + dy * 0.4, 0.03), (s * 0.53, 0.09 + dy, 0.05 + dy)], 0.009, 0x8a6434, MC, segs=4) for s in (-1, 1) for dy in (-0.06, 0.02, 0.09)]; k = mark(); la(res([(0, 0), (0.11, 0.0), (0.12, 0.02), (0.08, 0.08), (0, 0.1)]), lambda g, n: np.where((n[:, 1] < -0.5)[:, None], mixc(tint(0xfffae8, g, 12, 0.04), 0xe8b0c0, (np.abs(np.hypot(g[:, 0], g[:, 2]) - 0.08) < 0.01) * 0.9), tint(0xe0c498, g, 12, 0.1)), MC, segs=18, edge=0xffffff); since(k, M(T(0.14, 0.12, 0.31), RX(1.9))); done('vent_tuber', 0.13)
def royal_jelly():
    go()                                                            # a queen's cell, cut open, pearl paste welling out of it onto a little dish
    vessel([(0.22, 0.0), (0.25, 0.01), (0.36, 0.05), (0.38, 0.075)], 0.02, 0x3a7a8a, lambda g, n: tint(0x4f9aaa, g, 9, 0.1), rim=0xd8f0f0, edge=0xffffff); vessel([(0.12, 0.05), (0.2, 0.1), (0.22, 0.22), (0.17, 0.34), (0.16, 0.36)], 0.035, lambda g, n: mixc(tint(0xe09a2c, g, 14, 0.16), 0x8a4e12, ((np.abs(((g[:, 1] * 14) % 1) - 0.5) < 0.12) | (np.abs(np.sin(ang(g) * 6 + np.floor(g[:, 1] * 14) * 1.57)) < 0.14)) * 0.8), 0xf8d070, rim=0xfff0a0, mat=MC, edge=0xffe8a0)
    J = lambda g, n: mixc(tint(0xfff8e4, g, 7, 0.05), 0xf0d8a8, smooth(0.1, 0.45, nz(g, 7, 3)) * 0.6); lumpy((0, 0.35, 0), (0.15, 0.07, 0.15), J, 0.02, 7, 3); tu([(0.06, 0.38, 0.1), (0.1, 0.33, 0.19), (0.12, 0.2, 0.235), (0.13, 0.1, 0.25)], 0.036, J, MP, segs=8, edge=0xffffff); lumpy((0.13, 0.085, 0.26), (0.11, 0.025, 0.08), J, 0.01, 9, 5); k = mark(); cy((0, 0.17, 0), 0.012, 0.34, 0xc89050, MW, segs=6); [to((0, 0.0 + i * 0.022, 0), 0.03 - 0.003 * abs(i - 1.5), 0.009, 0xe0a860, MW, nu=12, nv=5) for i in range(5)]; since(k, M(T(-0.03, 0.36, -0.02), RZ(0.45), RX(-0.2))); done('royal_jelly', 0.12)
def honey_wax():
    go()                                                            # a pressed cake stamped with its cells, sheets of it, a wick's length of cord round
    CELL = lambda g: np.minimum.reduce([np.abs(((g[:, 0] * 9 * math.cos(a) + g[:, 2] * 9 * math.sin(a)) % 1) - 0.5) for a in (0, math.pi / 3, 2 * math.pi / 3)]); W_ = lambda g, n: mixc(mixc(tint(0xf4b83c, g, 9, 0.1), 0xb06c14, ((CELL(g) < 0.07) & (n[:, 1] > 0.6)) * 0.8), 0xfff0a8, smooth(0.2, 0.5, nz(g, 6, 3)) * 0.4)
    hx = lambda r: [(math.cos(i / 6 * math.tau) * r, math.sin(i / 6 * math.tau) * r) for i in range(6)]
    for i, (r, h, y, a, x) in enumerate(((0.4, 0.13, 0.0, 0.0, 0), (0.33, 0.05, 0.13, 0.25, 0.02), (0.33, 0.04, 0.18, 0.6, -0.02))): ob = extrude('w', hx(r)[::-1], h, None, bevel=0.02); dense(ob, 0.03); xform(ob, M(T(x, y, 0), RY(a))); put(ob, MP, W_, edge=0xfff4c0)
    for a in (0.0, math.pi / 2): k = mark(); cord([(-0.42, 0.0, 0), (-0.41, 0.12, 0), (-0.3, 0.235, 0), (0.3, 0.235, 0), (0.41, 0.12, 0), (0.42, 0.0, 0)], 0.015, 0xf0e4c4, 0xb8a070, 40); since(k, RY(a + 0.5))
    lumpy((0, 0.25, 0), (0.03, 0.025, 0.03), 0xf0e4c4, 0.0, 5, 1, MC); [tu([(0, 0.25, 0), (s * 0.08, 0.29, 0.05), (s * 0.12, 0.25, 0.1)], 0.012, 0xf0e4c4, MC, segs=5) for s in (-1, 1)]; done('honey_wax', 0.12)
def drips(col, R, H, k, seed, key, L, hi, extra=None):
    go(); rnd = random.Random(seed); f = lambda g, n: mixc(tint(col, g, 7, 0.14), hi, smooth(0.15, 0.45, nz(g, 6, seed)) * 0.6); lumpy((0, H * 0.45, 0), (R, H * 0.5, R * 0.9), f, 0.05, 5, seed, MP, n=20)
    for i in range(k): a = i / k * math.tau + rnd.uniform(-0.2, 0.2); r0, q = R * 0.55, R * rnd.uniform(0.98, 1.12); y0 = H * 0.8; y1 = rnd.uniform(0.03, H * 0.35); c, s = math.cos(a), math.sin(a) * 0.9; tu([(c * r0, y0, s * r0), (c * q * 0.95, H * 0.6, s * q * 0.95), (c * q, (y1 + H * 0.5) / 2, s * q), (c * q, y1, s * q)], rnd.uniform(0.035, 0.055), f, MP, segs=8, edge=hi); ball((c * q, y1, s * q), rnd.uniform(0.05, 0.065), f, MP, n=8, edge=hi)
    if extra: extra(f)
    done(key, L)
def keeper_wax(): drips(0xc86a1c, 0.3, 0.42, 8, 4, 'keeper_wax', 0.11, 0xffc060, lambda f: (tu([(0, 0.38, 0), (0.02, 0.47, 0.01), (-0.02, 0.55, 0.02)], 0.014, 0x3a2a1c, MC, segs=5), [k_bee(M(T(0.14, 0.36, 0.16), RY(0.7), RX(0.5)))]))
def k_bee(m):
    k = mark(); ball((0, 0, 0), (0.07, 0.045, 0.045), lambda g, n: np.where((np.abs(((g[:, 0] * 22) % 1) - 0.5) < 0.24)[:, None], C(0x2a1c12, len(g)), C(0xf8c020, len(g))), MC, n=9); ball((0.075, 0.005, 0), 0.032, 0x2a1c12, MC, n=6); [leaf(0.09, 0.035, 0xe8f4f8, M(T(0.0, 0.04, 0), RY(s * 1.2 + math.pi / 2), RX(-0.4))) for s in (-1, 1)]; since(k, m)
def ledge_wax():
    drips(0x8a7a9a, 0.38, 0.26, 7, 9, 'ledge_wax', 0.14, 0xe0d0f0, lambda f: ([tu([(-0.12 + i * 0.07, 0.22, 0.05), (-0.13 + i * 0.075, 0.36, 0.02), (-0.12 + i * 0.08, 0.44 - 0.03 * abs(i - 1.5), 0.08)], 0.034, f, MP, segs=8, edge=0xf0e4ff) for i in range(4)]))   # fingers, or nearly
def organ_heart():
    go()                                                            # set down on a scrap of paper: muscle, fat, the great vessels cut
    sheet(lambda u, v: ((u - 0.5) * 0.95, 0.01 + 0.03 * abs(2 * v - 1) ** 5 + 0.008 * math.sin(u * 19), (v - 0.5) * 0.8), 16, 14, lambda g, n, u, v: mixc(tint(0xd8b884, g, 12, 0.1), 0x9a2c24, smooth(0.34, 0.2, np.hypot(u - 0.5, v - 0.5) + 0.08 * nz(g, 7, 3)) * 0.75), 0.012, edge=0xfff0d0)
    o = skin_tube('h', [(-0.32, 0.13, 0.12), (-0.12, 0.19, 0.05), (0.1, 0.22, -0.02), (0.22, 0.21, -0.05)], [0.05, 0.16, 0.215, 0.17], 2, n=26); displace(o, lambda g, n: 0.014 * nz(g, 7, 2)); put(o, MP, lambda g, n: mixc(mixc(tint(0xb02834, g, 9, 0.16), 0xf0c89a, smooth(0.1, 0.35, nz(g, 7, 8)) * (g[:, 0] > 0.0) * 0.8), 0x5a1430, (np.abs(g[:, 2] - 0.05 - 0.25 * (g[:, 0] + 0.1) ** 2 - 0.02 * np.sin(g[:, 0] * 22)) < 0.013) * 0.9), edge=0xffa8a0)
    for p, r, c in (([(0.2, 0.3, 0.0), (0.27, 0.42, 0.02), (0.38, 0.42, 0.06)], 0.062, 0xd8605c), ([(0.26, 0.24, -0.1), (0.38, 0.28, -0.14)], 0.05, 0x5a6aa8), ([(0.26, 0.2, 0.06), (0.4, 0.19, 0.12)], 0.045, 0xd8605c)): tu(p, r, c, MP, segs=10, edge=0xffd0c8); q = np.array(p[-1]); d = q - np.array(p[-2]); d /= np.linalg.norm(d); ball(tuple(q + d * 0.002), (r * 0.75,) * 3, 0x3a0c14, MP, n=7)
    done('organ_heart', 0.14)
def organ_liver():
    go()                                                            # three lobes laid over one another, the green sac under the edge
    for i, (x, z, r, rz, y, a) in enumerate(((-0.12, -0.02, 0.36, 0.25, 0.0, 0.1), (0.2, 0.06, 0.25, 0.2, 0.07, -0.5), (0.0, 0.14, 0.2, 0.13, 0.13, 0.4))):
        o = ellipsoid('l', (0, 0.07, 0), (r, 0.075, rz), None, 18); displace(o, lambda g, n: 0.03 * nz(g, 5, i + 3)); xform(o, M(T(x, y, z), RY(a), RZ(0.12 * (i - 1)))); put(o, MP, lambda g, n: mixc(mixc(tint(0x8a2a24, g, 8, 0.14), 0xe07060, smooth(0.15, 0.45, nz(g, 6, 7 + i)) * 0.55), 0xffd8c8, (nz(g, 11, 15) > 0.44) * 0.7), edge=0xf09080)
    lumpy((0.33, 0.07, 0.24), (0.11, 0.065, 0.07), lambda g, n: tint(0x7a9a34, g, 9, 0.16), 0.01, 7, 3, edge=0xe0f0a0); tu([(0.24, 0.1, 0.2), (0.13, 0.16, 0.2), (0.05, 0.24, 0.1), (0.12, 0.3, 0.02)], 0.026, 0xd8a89a, MP, segs=7, edge=0xffe8e0); done('organ_liver', 0.18)
def organ_offal():
    go(); pts = []                                                  # loop on loop, tied at one end
    for i in range(70): t = i / 69; a = t * 26; r = 0.12 + 0.19 * abs(math.sin(t * 5)); pts.append((math.cos(a) * r * 1.25, 0.07 + 0.2 * t + 0.02 * math.sin(a * 1.7), math.sin(a) * r))
    ob = sweep('g', pts, lambda t: ellipse(0.055, 0.055, 9), n=190); displace(ob, lambda g, n: 0.012 * nz(g, 16, 3)); put(ob, MP, lambda g, n: mixc(mixc(tint(0xe09a88, g, 12, 0.14), 0xa83a40, smooth(0.05, 0.4, nz(g, 9, 5)) * 0.7), 0xfff0e0, (nz(g, 26, 8) > 0.42) * 0.7), edge=0xffd8cc); e = pts[0]; tu([e, (e[0] + 0.12, 0.05, e[2] + 0.12), (0.42, 0.05, 0.2)], 0.05, 0xd88878, MP, segs=9, edge=0xffd8cc); to((0.4, 0.05, 0.195), 0.045, 0.014, 0xf0e4c4, MC, m=M(RY(-0.5), RZ(math.pi / 2)), nu=12, nv=5); done('organ_offal', 0.17, poly=3000)
def plastic_bag():
    go()                                                            # standing on its own air, handles up, a red print, a crease of light
    rows = []; 
    for v in np.linspace(0, 1, 20): rows.append([(math.copysign(abs(math.cos(a)) ** 0.5, math.cos(a)) * (0.27 + 0.05 * math.sin(v * 3)) * (1 + 0.03 * math.sin(a * 9 + v * 7)), 0.62 * v, math.copysign(abs(math.sin(a)) ** 0.7, math.sin(a)) * 0.17 * (1 - 0.45 * v) * (1 + 0.1 * math.sin(a * 5 + v * 9))) for a in np.linspace(0, math.tau, 52, endpoint=False)])
    ob = grid_mesh('b', rows, close_v=True, cap=True); recalc(ob)
    def f(g, n): x, y = g[:, 0], g[:, 1] - 0.3; c = mixc(tint(0xffffff, g, 6, 0.03), 0xc8dce8, (nz(g * np.array([1, 0.35, 1]), 9, 3) > 0.3) * 0.6); fr = n[:, 2] > 0.2; q = np.hypot(x, y); c = mixc(c, 0xd8302c, (fr & ((np.abs(q - 0.14) < 0.022))) * 0.95); c = mixc(c, 0xd8302c, (fr & (np.abs(y + 0.03 - 0.0 * x) < 0.018) & (np.abs(x) < 0.07)) * 0.0 + (fr & (q < 0.095) & (np.abs(y - 0.06 * np.cos(x * 20)) < 0.03)) * 0.95); return c
    put(ob, MC, f, edge=0xffffff, lo=0.94, hi=0.25); [ribbon(lambda t: (s * 0.18 + 0.075 * math.cos(math.pi * (1 - t)), 0.58 + 0.27 * math.sin(math.pi * t) ** 0.8, 0.0), 0.06, (0, 0, 1), 20, lambda g, n, u, v: tint(0xe4eaec, g, 12, 0.08), nv=4, th=0.016, edge=0xffffff) for s in (-1, 1)]; done('plastic_bag', 0.34)

# ------------------------------------------------------------------------------------------------ the finds that hum
def part_eyeshine():
    go()                                                            # a cat's-eye bead in a cup of black skin, rings of green light in it
    o = ellipsoid('e', (0, 0.3, 0), (0.29, 0.29, 0.29), None, 26); put(o, MS, lambda g, n: (lambda d: mixc(mixc(hexmix(0x1c8a6a, 0xd8ff70, smooth(0.34, 0.06, d)), 0x0c2a2c, (np.abs(((d * 13) % 1) - 0.5) < 0.12) * 0.6), 0xffffff, (np.hypot(g[:, 0] + 0.1, g[:, 1] - 0.42) < 0.05) * 0.95))(np.hypot(g[:, 0] * 2.4, g[:, 1] - 0.3)), edge=0xf0ffc0); vessel([(0.12, 0.0), (0.24, 0.04), (0.32, 0.14), (0.34, 0.27)], 0.04, lambda g, n: tint(0x3a3448, g, 14, 0.2), 0x5a3050, rim=0x7a6a90, mat=MC, edge=0xa898c8); [horn([(math.cos(a) * 0.31, 0.24, math.sin(a) * 0.31), (math.cos(a) * 0.4, 0.34, math.sin(a) * 0.4), (math.cos(a) * 0.36, 0.46, math.sin(a) * 0.36)], [0.035, 0.022, 0.004], 0x3a3448, n=8, k=1, edge=0xa898c8) for a in np.linspace(0, math.tau, 9)[:-1]]; done('part_eyeshine', 0.07)
def part_static_node():
    go()                                                            # it will not hold a shape: a lump of snow and scanlines, throwing chips
    rnd = random.Random(9); st = lambda g, n: np.where((nz(np.floor(g * 30) / 30, 40, 3) > 0.0)[:, None], np.where((nz(np.floor(g * 30) / 30, 60, 8) > 0.2)[:, None], C(0x58e8f0, len(g)), C(0xf4f8ff, len(g))), np.where((np.sin(g[:, 1] * 90) > 0.3)[:, None], C(0x2a2c44, len(g)), C(0x6a4ab0, len(g))))
    for i in range(16): a = i * 2.4; el = math.asin(-1 + 2 * (i + 0.5) / 16); q = 0.15; bx((0, 0, 0), (rnd.uniform(0.13, 0.26), rnd.uniform(0.1, 0.22), rnd.uniform(0.12, 0.24)), st, MP, m=M(T(math.cos(a) * math.cos(el) * q, 0.32 + math.sin(el) * q * 1.15, math.sin(a) * math.cos(el) * q), RY(round(rnd.uniform(0, 3)) * 0.4)), b=0.004, edge=0xffffff, d=0.03)
    for i in range(9): a = i * 2.4 + 0.5; r = rnd.uniform(0.33, 0.44); s = rnd.uniform(0.03, 0.06); bx((math.cos(a) * r, 0.1 + 0.5 * ((i * 5) % 9) / 9, math.sin(a) * r), (s, s, s), (0x58e8f0, 0xf4f8ff, 0xe858b0)[i % 3], MP, b=0.002)
    done('part_static_node', 0.075)
def part_plaster_heart():
    go()                                                            # cast plaster, hollow where it broke, a stud driven through
    o = ellipsoid('h', (0, 0.3, 0), (0.3, 0.27, 0.2), None, 28); g = get_co(o); g[:, 1] += 0.1 * np.abs(g[:, 0]) ** 0.7 * (g[:, 1] > 0.3) - 0.1 * np.exp(-(g[:, 0] / 0.09) ** 2) * (g[:, 1] > 0.35); w = np.clip((g[:, 1] - 0.02) / 0.32, 0.14, 1) ** 0.65; g[:, 0] *= w; set_co(o, g); displace(o, lambda g, n: 0.008 * nz(g, 12, 3)); recalc(o)
    put(o, MC, lambda g, n: mixc(mixc(tint(0xf0ebe0, g, 10, 0.06), 0x8a8478, (np.abs(g[:, 0] - 0.05 + 0.04 * np.sin(g[:, 1] * 30) + 0.02 * nz(g, 20, 3)) < 0.009) * 0.9), 0x2c2622, (np.hypot(g[:, 0] + 0.12, (g[:, 1] - 0.36) * 1.2) + 0.03 * nz(g, 14, 6) < 0.075) * (g[:, 2] > 0) * 0.95), edge=0xffffff); to((-0.12, 0.36, 0.165), 0.075, 0.016, 0xffffff, MC, m=RX(math.pi / 2), nu=14, nv=5)
    k = mark(); bx((0, 0, 0), (0.95, 0.075, 0.05), lambda g, n: mixc(tint(0xb8c4cc, g, 8, 0.12), 0x6a3a1c, smooth(0.1, 0.4, nz(g, 7, 3)) * 0.7), MM, b=0.004, edge=0xffffff, d=0.05); [bx((0, s * 0.036, 0.018), (0.95, 0.008, 0.06), 0xd0dce4, MM, b=0.001) for s in (-1, 1)]; since(k, M(T(0, 0.27, 0), RZ(0.42))); crumbs((0.05, 0, 0.22), 0.28, 9, [0xf0ebe0], (0.02, 0.045), 4); done('part_plaster_heart', 0.12)
def part_shell_chip():
    go()                                                            # the curve of a cheek and half a printed smile, sharp at its edge
    out = lambda a: 0.42 * (1 + 0.16 * math.sin(a * 3 + 1) + 0.1 * math.sin(a * 7)); rows = [[(math.cos(a) * out(a) * r, 0.2 * (1 - (r * out(a) / 0.5) ** 2) + 0.03, math.sin(a) * out(a) * r * 0.85) for a in np.linspace(0, math.tau, 48, endpoint=False)] for r in np.linspace(0.02, 1, 18)]; rows += [[(x * 0.98, y - 0.035, z * 0.98) for x, y, z in r] for r in reversed(rows)]
    ob = grid_mesh('c', rows, close_v=True, cap=True); recalc(ob); put(ob, MS, lambda g, n: mixc(mixc(mixc(mixc(tint(0xf4e0cc, g, 5, 0.05), 0xe89a98, smooth(0.13, 0.03, np.hypot(g[:, 0] + 0.14, g[:, 2] + 0.1)) * 0.7), 0xb82a34, ((np.abs(g[:, 2] - 0.16 + 1.1 * (g[:, 0] - 0.05) ** 2) < 0.025) & (np.abs(g[:, 0] - 0.05) < 0.22) & (n[:, 1] > 0)) * 0.95), 0xffffff, (np.abs(((g[:, 0] * 2.2 - g[:, 2] * 3) % 1) - 0.5) < 0.08) * 0.8 * (n[:, 1] > 0)), 0x4a5a8a, (n[:, 1] < -0.1) * 0.8), edge=0xffffff); k = mark(); ex([(-0.1, -0.05), (0.09, -0.08), (0.04, 0.09)][::-1], 0.03, 0xf4e0cc, MS, np.eye(4), edge=0xffffff); since(k, M(T(0.42, 0.0, 0.26), RY(0.4))); done('part_shell_chip', 0.1)
def eyeball(m, r, iris, slit=False, veins=0xd84a50):
    k = mark(); o = ellipsoid('e', (0, 0, 0), (r, r, r), None, 18)
    def f(g, n): d = np.arccos(np.clip(g[:, 2] / r, -1, 1)); a = np.arctan2(g[:, 1], g[:, 0]); c = mixc(tint(0xf8f0e4, g, 8, 0.04), veins, ((np.abs(np.sin(a * 5 + 2.2 * nz(g / r, 3, 2))) < 0.13) & (d > 0.8)) * 0.8); c = mixc(c, iris, d < 0.62); c = mixc(c, 0x1c1410, (np.abs(d - 0.62) < 0.05) * 0.8); c = mixc(c, 0xfff0a0, ((d < 0.55) & (np.sin(a * 16) > 0.6)) * 0.5); c = mixc(c, 0x0c0a10, ((np.abs(g[:, 0]) < r * 0.09) & (d < 0.5)) if slit else d < 0.3); return mixc(c, 0xffffff, (np.hypot(g[:, 0] + r * 0.28, g[:, 1] - r * 0.3) < r * 0.15) * (g[:, 2] > 0) * 1.0)
    put(o, MS, f, edge=0xffffff); since(k, m)
def part_plenum_eye():
    go()                                                            # four on a forked stalk, each looking somewhere else, dust in the fur
    for p, a, b, r in (((-0.24, 0.42, 0.03), -0.5, -0.5, 0.13), ((0.0, 0.58, -0.02), 0.1, -0.9, 0.15), ((0.24, 0.45, 0.02), 0.6, -0.4, 0.125), ((0.06, 0.33, 0.17), 0.0, -0.1, 0.11)): tu([(0, 0.04, 0), (p[0] * 0.35, 0.2, p[2] * 0.4), (p[0] * 0.9, p[1] - r * 0.7, p[2] * 0.7), p], 0.034, lambda g, n: mixc(tint(0xb86a78, g, 14, 0.18), 0x6a2c4a, (nz(g, 16, 3) > 0.25) * 0.6), MP, segs=8, edge=0xffc0c8); eyeball(M(T(*p), RY(a), RX(b)), r, (0xe0b020, 0x48b070, 0xd86a28, 0x58a0d8)[int(r * 1000) % 4]); 
    lumpy((0, 0.05, 0), (0.16, 0.055, 0.14), lambda g, n: mixc(tint(0xb86a78, g, 14, 0.18), 0xa8a49a, (nz(g, 18, 5) > 0.1) * 0.8), 0.04, 14, 3, MC); done('part_plenum_eye', 0.1)
def part_cotton_heart():
    go()                                                            # red felt, blanket-stitched, a seam giving way to its stuffing
    o = ellipsoid('h', (0, 0.17, 0), (0.42, 0.17, 0.38), None, 30); g = get_co(o); z = g[:, 2] / 0.38; x = g[:, 0]; g[:, 2] += 0.17 * (np.abs(x) / 0.42) ** 0.8 * (-1) * (z < 0) + 0.2 * np.exp(-(x / 0.09) ** 2) * (z < -0.3); g[:, 0] *= np.clip((0.5 - g[:, 2]) / 0.5, 0.05, 1) ** 0.75; set_co(o, g); recalc(o)
    put(o, MC, lambda g, n: mixc(tint(0xd03038, g, 30, 0.12), 0x7a1420, smooth(0.0, 0.4, nz(g, 5, 4)) * 0.4), edge=0xff9a98); g = get_co(o); ring = [tuple(q) for q in g[np.abs(g[:, 1] - 0.17) < 0.012]]; ring.sort(key=lambda q: math.atan2(q[2] + 0.02, q[0])); st = max(1, len(ring) // 34)
    for q in ring[::st]: d = np.array([q[0], 0, q[2] + 0.02]); d = d / (np.linalg.norm(d) + 1e-6); p0 = np.array(q) - d * 0.05 + np.array([0, 0.05, 0]); tu([tuple(p0), tuple(np.array(q) + d * 0.012)], 0.011, 0xfff0d0, MC, segs=4)
    lumpy((0.17, 0.3, 0.03), (0.1, 0.06, 0.07), 0xfffaf0, 0.05, 15, 5, MC); [tu([(0.08 + i * 0.045, 0.32, -0.04), (0.1 + i * 0.045, 0.37, 0.02), (0.09 + i * 0.05, 0.31, 0.1)], 0.01, 0x2a2430, MC, segs=4) for i in range(4)]; bx((-0.17, 0.335, 0.0), (0.13, 0.02, 0.13), lambda g, n: mixc(tint(0x4a7ab8, g, 24, 0.1), 0xf0e8d0, (np.abs(((g[:, 0] * 22) % 1) - 0.5) < 0.1) * 0.8), MC, m=None, b=0.004, edge=0xd0e8ff); done('part_cotton_heart', 0.1)
def part_wishbone():
    go()                                                            # it has three ends
    for a, L in ((0.0, 0.5), (2.1, 0.54), (-2.1, 0.46)): k = mark(); horn([(0, 0.17, 0), (L * 0.35, 0.21, 0.05), (L * 0.75, 0.14, 0.04), (L, 0.05, -0.02)], [0.05, 0.036, 0.034, 0.045], bone(0xf4e8cc, 0xa87a4c, int(L * 100)), n=18, edge=0xffffff); ball((L, 0.05, -0.02), (0.055, 0.045, 0.05), bone(0xf4e8cc, 0xa87a4c, 2), MP, n=8, edge=0xffffff); since(k, RY(a))
    lumpy((0, 0.2, 0), (0.085, 0.07, 0.085), bone(0xf4e8cc, 0xa87a4c, 5), 0.02, 9, 3, edge=0xffffff); tu([(0.02, 0.26, 0.0), (0.05, 0.33, 0.03), (0.13, 0.3, 0.07)], 0.014, 0xb84a40, MP, segs=6); done('part_wishbone', 0.11)
def moon_meat():
    go()                                                            # a haunch, grey-violet and cold, the bone white, frost on it
    o = skin_tube('m', [(-0.36, 0.16, 0.02), (-0.14, 0.2, 0.0), (0.1, 0.16, 0.0), (0.27, 0.11, 0.0)], [0.12, 0.2, 0.135, 0.055], 2, n=26); displace(o, lambda g, n: 0.014 * nz(g, 7, 3)); put(o, MP, lambda g, n: np.where((n[:, 0] < -0.75)[:, None], mixc(tint(0x9a8ac0, g, 12, 0.14), 0xe8e0ff, (np.abs(np.sin(np.hypot(g[:, 1] - 0.16, g[:, 2]) * 60)) < 0.25) * 0.8), mixc(mixc(tint(0x8c8aa4, g, 9, 0.12), 0xc8c4dc, (np.abs(np.sin(g[:, 1] * 24 + g[:, 0] * 7 + 2 * nz(g, 4, 5))) < 0.18) * 0.7), 0xf4fbff, smooth(0.15, 0.4, nz(g, 9, 8)) * (n[:, 1] > 0.2) * 0.9)), edge=0xe8e8ff)
    cy((-0.475, 0.17, 0.02), 0.04, 0.03, 0xf4f0f8, MC, axis='x', segs=10); cy((0.37, 0.1, 0), 0.034, 0.24, 0xf0ecf4, MC, axis='x', segs=10, edge=0xffffff); [ball((0.5, 0.1 + dy, dz), 0.05, 0xf0ecf4, MC, n=7) for dy, dz in ((0.015, 0.032), (0.0, -0.033))]; rnd = random.Random(2); [ball((rnd.uniform(-0.4, 0.4), 0.012, rnd.uniform(0.2, 0.3)), rnd.uniform(0.012, 0.025), 0xe8f8ff, MP, n=4) for _ in range(9)]; done('moon_meat', 0.21)
def tally_bead():
    go()                                                            # a string's end of them, one scored with its count
    cord([(-0.5, 0.06, 0.14), (-0.28, 0.13, 0.06), (0.0, 0.17, 0.0), (0.26, 0.13, -0.04), (0.46, 0.04, 0.08), (0.5, 0.02, 0.22)], 0.016, 0x9a2c24, 0x5a1410)
    for x, y, z, r, a in ((-0.24, 0.14, 0.05, 0.13, 0.35), (0.02, 0.17, 0.0, 0.165, 0.05), (0.27, 0.125, -0.03, 0.12, -0.3)):
        k = mark(); pr = res([(0.035, -r * 0.78), (r * 0.6, -r * 0.8), (r, -r * 0.3), (r, r * 0.3), (r * 0.6, r * 0.8), (0.035, r * 0.78), (0.035, -r * 0.78)], 0.02); la(pr, lambda g, n, r=r: mixc(mixc(bone(0xf4e4bc, 0xa87434, 3)(g, n), 0x3a1e10, ((np.abs(((np.arctan2(g[:, 2], g[:, 0]) * 3.2) % 1) - 0.5) < 0.1) & (np.abs(g[:, 1]) < r * 0.36)) * 0.9), 0xa83024, (np.abs(np.abs(g[:, 1]) - r * 0.48) < 0.012) * 0.9), MP, segs=24, edge=0xffffff); since(k, M(T(x, y, z), RY(a), RZ(math.pi / 2)))
    done('tally_bead', 0.06)
def salamander_eggs():
    go()                                                            # a clutch in its skin: amber, a dark curl in every one
    rnd = random.Random(5); lumpy((0, 0.05, 0), (0.42, 0.05, 0.36), lambda g, n: mixc(tint(0xd89a8a, g, 10, 0.14), 0xa83a44, (np.abs(nz(g, 6, 4)) < 0.04) * 0.8), 0.03, 6, 3)
    for i in range(13): a = i * 2.4; d = 0.29 * math.sqrt((i + 0.3) / 13); y = 0.24 - 1.4 * d * d; r = 0.1 - 0.02 * (i % 3) * 0.5; k = mark(); o = ellipsoid('e', (0, 0, 0), (r, r * 0.95, r), None, 12); put(o, MS, lambda g, n, r=r, i=i: (lambda x, z: mixc(mixc(hexmix(0xe0981c, 0xffe89a, smooth(-r * 0.6, r * 0.7, g[:, 1])), 0x3a1c10, ((np.abs(np.hypot(x, z) - r * 0.36) < r * 0.13) & (np.arctan2(z, x) > -1.9) & (n[:, 1] > 0.2)) * 0.9), 0xffffff, (np.hypot(x + r * 0.35, z + r * 0.3) < r * 0.14) * (n[:, 1] > 0.3) * 1.0))(*(lambda c, s: (g[:, 0] * c - g[:, 2] * s, g[:, 0] * s + g[:, 2] * c))(math.cos(i), math.sin(i))), edge=0xfff4c0); since(k, T(math.cos(a) * d, max(0.09, y), math.sin(a) * d))
    done('salamander_eggs', 0.1, poly=3000)
def sample_residue():
    go()                                                            # a slide box, open: the slides stood in their slots, each stained its own colour
    bx((0, 0.09, 0), (0.8, 0.18, 0.52), wood(0x6a4028, 3), MW, b=0.014, edge=0xd8a070, d=0.06); bx((0, 0.175, 0), (0.7, 0.03, 0.42), 0x24303a, MC, b=0.002); cols = (0x8ad84a, 0xe85a9a, 0x58c8f0, 0xf0b030, 0xb070e8, 0xe84a34)
    for i in range(8):
        x = -0.29 + i * 0.083; up = 0.12 if i == 5 else 0.0; b = box('s', (x, 0.27 + up, 0), (0.016, 0.24, 0.34), None, bevel=0.002); dense(b, 0.03); put(b, MS, (lambda c, i, up: lambda g, n: mixc(mixc(tint(0xc8e4e8, g, 5, 0.06), c, (np.hypot(g[:, 1] - 0.3 - up, g[:, 2]) + 0.02 * nz(g, 14, i) < 0.075) * 0.95), 0xf4f0e0, (g[:, 2] > 0.1) * 0.95))(cols[i % 6], i, up), edge=0xffffff)
    k = mark(); bx((0, 0.03, 0), (0.8, 0.06, 0.52), wood(0x6a4028, 5), MW, b=0.014, edge=0xd8a070, d=0.06); bx((0, 0.065, 0.1), (0.4, 0.01, 0.16), 0xf4ecd4, MC, b=0.002, edge=0xffffff); [bx((0.0, 0.072, 0.06 + i * 0.035), (0.3, 0.006, 0.01), 0x3a3a44, MC, b=0.001) for i in range(3)]; since(k, M(T(0, 0.19, -0.27), RX(-1.85), T(0, 0, 0.26))); bx((0, 0.13, 0.268), (0.09, 0.07, 0.02), BRASS, MS, b=0.004, edge=0xfff0b0); done('sample_residue', 0.1)
def pallid_egg():
    go()                                                            # in a twist of straw, waxy, the veins showing pink through it
    rnd = random.Random(4)
    for i in range(34): a = i * 0.37 + rnd.uniform(-0.1, 0.1); r = 0.26 + 0.07 * rnd.random(); y = 0.04 + 0.13 * rnd.random(); tu([(math.cos(a) * r, y, math.sin(a) * r), (math.cos(a + 0.4) * (r + 0.05), y + 0.04, math.sin(a + 0.4) * (r + 0.05)), (math.cos(a + 0.85) * r, y - 0.01, math.sin(a + 0.85) * r)], 0.012, (0xe8c050, 0xc89030, 0xf4dc80)[i % 3], MC, segs=4)
    o = ellipsoid('e', (0, 0.0, 0), (0.2, 0.3, 0.2), None, 26); g = get_co(o); g[:, [0, 2]] *= (1 - 0.35 * np.clip(g[:, 1] / 0.3, 0, 1) ** 1.5)[:, None]; set_co(o, g); xform(o, M(T(0, 0.31, 0), RZ(0.22), RX(0.12))); put(o, MP, lambda g, n: mixc(mixc(tint(0xf8ecd8, g, 6, 0.04), 0xe88a94, (np.abs(nz(g, 5, 6, 2)) < 0.028) * 0.85), 0xf8c8b8, smooth(0.3, 0.1, g[:, 1]) * 0.5), edge=0xffffff); done('pallid_egg', 0.075)
def puffer_eye():
    go(); eyeball(M(T(0, 0.26, 0.05), RX(-0.55), RY(0.25)), 0.26, 0x3a86c8); tu([(0, 0.2, -0.18), (0.02, 0.1, -0.33), (0.1, 0.05, -0.42), (0.2, 0.04, -0.4)], 0.05, 0xe0605c, MP, segs=9, edge=0xffc0b8); to((0.02, 0.1, -0.33), 0.055, 0.022, 0xf0a030, MP, m=RX(0.9), nu=14, nv=6, edge=0xffe0a0); lumpy((0.06, 0.012, 0.08), (0.34, 0.013, 0.28), 0xd8908a, 0.03, 6, 5); done('puffer_eye', 0.07)
def wt_larva():
    go(); N = 15                                                     # curled on itself, ringed, three pairs of hooks and a lamp of an eye
    for i in range(N):
        t = i / (N - 1); a = -0.6 + t * 4.9; r = 0.115 - 0.055 * t; R = 0.29; p = (math.cos(a) * R, r + 0.01, math.sin(a) * R); ball(p, (r * 1.02, r, r * 1.02), (lambda i: lambda g, n: mixc(tint((0xe89a48, 0xd8803a)[i % 2], g, 10, 0.14), 0xfff0d0, smooth(0.02, 0.1, g[:, 1] - 0.09) * 0.45))(i), MP, n=11, edge=0xffe0a8)
        if 0 < i < 4: [horn([(p[0] * (1 + s * 0.3), 0.08, p[2] * (1 + s * 0.3)), (p[0] * (1 + s * 0.55), 0.09, p[2] * (1 + s * 0.55)), (p[0] * (1 + s * 0.66), 0.01, p[2] * (1 + s * 0.66))], [0.026, 0.02, 0.005], 0x5a2c1c, n=6, k=1, edge=0xd8a080) for s in (-1, 1)]
    hx, hz = math.cos(-0.6) * 0.29, math.sin(-0.6) * 0.29; lumpy((hx + 0.05, 0.12, hz - 0.08), (0.12, 0.115, 0.12), lambda g, n: tint(0x8a3a24, g, 10, 0.16), 0.01, 8, 3, edge=0xf0a888); [ball((hx + 0.11 + dx, 0.18, hz - 0.13 + dz), 0.045, 0xfff0a0, MS, n=8, edge=0xffffff) for dx, dz in ((0.03, 0.07), (-0.05, -0.02))]; [horn([(hx + 0.12, 0.08, hz - 0.15 + s * 0.05), (hx + 0.2, 0.07, hz - 0.2 + s * 0.06), (hx + 0.2, 0.05, hz - 0.27 + s * 0.02)], [0.024, 0.016, 0.004], 0x2a1814, n=6, k=1, edge=0xc89a80) for s in (-1, 1)]; done('wt_larva', 0.18)
def keeper_eye():
    go()                                                            # a knot of faceted black grapes, honey light in each facet
    for i, (x, y, z, r) in enumerate(((-0.17, 0.17, 0.02, 0.17), (0.14, 0.18, -0.03, 0.18), (0.0, 0.36, 0.0, 0.16), (0.02, 0.15, 0.2, 0.145), (0.26, 0.11, 0.15, 0.1), (-0.27, 0.1, 0.17, 0.095), (-0.02, 0.14, -0.2, 0.13))):
        o = ellipsoid('e', (x, y, z), (r, r, r), None, 16); put(o, MS, (lambda c, r: lambda g, n: (lambda a, b: mixc(mixc(tint(0x2c2838, g, 6, 0.1), (0xf0a020, 0xe86a30, 0x58c8b0)[i % 3], ((np.hypot(((a * 8 + np.floor(b * 9) * 0.5) % 1) - 0.5, ((b * 9) % 1) - 0.5) < 0.24) & (n[:, 1] > -0.2)) * 0.85), 0xffffff, (np.hypot(n[:, 0] + 0.35, n[:, 2] + 0.1) < 0.2) * (n[:, 1] > 0) * 0.9))(np.arctan2(n[:, 2], n[:, 0]) / math.pi, np.arcsin(np.clip(n[:, 1], -1, 1)) / math.pi * 1.3))((x, y, z), r), edge=0xc8b8e0)
    lumpy((0, 0.05, 0.02), (0.3, 0.05, 0.26), lambda g, n: mixc(tint(0xc87a2c, g, 14, 0.2), 0xf8d070, (nz(g, 14, 3) > 0.2) * 0.6), 0.04, 14, 4, MC); [tu([(math.cos(a) * 0.24, 0.05, math.sin(a) * 0.22), (math.cos(a) * 0.36, 0.09, math.sin(a) * 0.32), (math.cos(a) * 0.42, 0.03, math.sin(a) * 0.38)], 0.012, 0xe8a840, MC, segs=4) for a in np.linspace(0.3, 6.0, 12)]; done('keeper_eye', 0.09)
def unc_ticker():
    go()                                                            # gristle wound like a mainspring round a brass arbor, a hand still turning on it
    ribbon(lambda t: ((0.07 + 0.36 * t) * math.cos(t * 21), 0.15 + 0.02 * math.sin(t * 40), (0.07 + 0.36 * t) * math.sin(t * 21)), 0.24, (0, 1, 0), 130, lambda g, n, u, v: mixc(mixc(tint(0xd8a040, g, 12, 0.14), 0x8a3a34, smooth(0.0, 0.4, nz(g, 7, 4)) * 0.8), 0xffe8a0, (np.abs(v - 0.94) < 0.07) * 0.8), nv=6, th=0.03, mat=MP, edge=0xfff0b0); cy((0, 0.17, 0), 0.055, 0.34, BRASS, MS, segs=12, edge=0xfff0b0); cy((0, 0.35, 0), 0.03, 0.03, STEEL, MS, segs=6)
    bx((0.12, 0.34, 0.03), (0.28, 0.014, 0.03), 0x24262c, MM, m=None, b=0.003, edge=0xa8b0c0); [tu([(math.cos(a) * 0.4, 0.13, math.sin(a) * 0.4), (math.cos(a + 0.2) * 0.48, 0.07, math.sin(a + 0.2) * 0.48), (math.cos(a + 0.4) * 0.5, 0.02, math.sin(a + 0.4) * 0.5)], 0.024, 0xb84a4a, MP, segs=6, edge=0xffb0a8) for a in (0.6, 2.3, 4.4, 5.4)]; done('unc_ticker', 0.13, poly=3000)
def tarp():
    go(); B_ = 0x2f7ac0; f = lambda g, n, u, v: mixc(mixc(tint(B_, g, 8, 0.08), 0x7ac0f0, ((np.sin(u * 150) > 0.7) | (np.sin(v * 150) > 0.7)) * 0.3), 0x1c4a80, smooth(0.1, 0.45, nz(g, 4, 3)) * 0.4)
    N = 4                                                            # folded over and over, one corner turned up to its silver side, eyelets, its cord
    def path(t): q = t * N; i = min(N - 1, int(q)); fr = q - i; s = 1 if i % 2 == 0 else -1; e = max(0.0, abs(fr - 0.5) - 0.42) / 0.08; return (s * (fr - 0.5) * 0.92, 0.03 + max(0, 0.075 * (i + (0.5 * e if fr > 0.5 else -0.5 * e))) + 0.01 * math.sin(fr * 8 + i), 0.0)
    ribbon(path, 0.66, lambda t: (0.03 * math.sin(t * 9), 0, 1), 90, f, nv=26, th=0.045, mat=MP, edge=0xc0e8ff); sheet(lambda u, v: (0.46 - 0.34 * u, 0.3 + 0.05 * math.sin(u * 3.1) + 0.02 * u, 0.33 - 0.34 * v * (1 - u) - 0.02), 14, 14, lambda g, n, u, v: mixc(tint(0xc8d4dc, g, 10, 0.08), 0x8a9aa8, (np.sin(u * 60) > 0.7) * 0.4), 0.02, MP, edge=0xffffff)
    for x in (-0.38, 0.0, 0.38): to((x, 0.305, -0.29), 0.032, 0.012, BRASS, MS, nu=14, nv=5, edge=0xfff0b0); cy((x, 0.302, -0.29), 0.022, 0.008, 0x101820, MM, segs=10)
    cord([(-0.12, 0.0, 0.36), (-0.12, 0.3, 0.35), (-0.12, 0.325, 0.0), (-0.12, 0.3, -0.35), (-0.12, 0.0, -0.36)], 0.018, 0xf0a030, 0xa85a14, 46); cord([(-0.12, 0.33, 0.05), (-0.22, 0.38, 0.12), (-0.3, 0.33, 0.05), (-0.13, 0.33, 0.04), (0.0, 0.37, 0.12), (0.08, 0.32, 0.2)], 0.018, 0xf0a030, 0xa85a14, 40); done('tarp', 0.34)
def head_membrane():
    go()                                                            # pegged out like washing: thin as a balloon, blue-veined, translucent pink
    sheet(lambda u, v: ((u - 0.5) * 0.85 * (1 - 0.12 * math.sin(v * math.pi)), 0.6 - 0.52 * v - 0.05 * math.sin(u * math.pi * 3) * (1 - v) - 0.03 * abs(math.sin(u * 7)) * v, 0.05 * math.sin(u * 11 + v * 4) + 0.06 * v), 34, 28, lambda g, n, u, v: mixc(mixc(mixc(tint(0xf8b8a0, g, 7, 0.06), 0xffe4d0, smooth(0.0, 0.4, nz(g, 5, 2)) * 0.6), 0x4a6ac0, (np.abs(nz(g, 4.4, 9, 2)) < 0.03) * 0.85), 0xe07a78, (v > 0.93) * 0.7), 0.014, MP, edge=0xfff0e8); cord([(-0.56, 0.68, 0.0), (-0.3, 0.6, 0.0), (0.0, 0.57, 0.0), (0.3, 0.6, 0.0), (0.56, 0.68, 0.0)], 0.013, 0xe0c890, 0x9a7a40)
    for x in (-0.36, 0.0, 0.36): bx((x, 0.61, 0.02), (0.045, 0.16, 0.035), wood(0xd8a860, int(x * 9) + 5), MW, b=0.006, edge=0xffe8b8); to((x, 0.61, 0.02), 0.028, 0.009, STEEL, MS, m=RX(math.pi / 2), nu=10, nv=4)
    done('head_membrane', 0.19)
def build(key): globals()[key]()
