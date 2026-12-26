"""The makings and the odd things (round 45): wood, metal, cord, bags and small finds, each told by its own shape."""
from fam_craft import *
from fam_dish import vessel, broth, chunks
import fam_dish as _dish
def go(): begin(globals()); _dish.__dict__.update({k: globals()[k] for k in ('MW', 'MM', 'MP', 'MS', 'MC')})
def pads(o, fn, amt):
    displace(o, lambda g, n: amt * fn(g)); return o
def bag(w, h, d, col, open_=0.0, bulge=0.12, nu=44, nv=16, edge=None, base=0.85, inside=0x3a3228):
    """a cloth bag standing up: a rounded box, fuller in its belly, its mouth open by open_"""
    rows = []
    for v in np.linspace(0, 1, nv):
        k = base + (1 - base) * min(1, v * 4) + bulge * math.sin(math.pi * min(1, v * 1.15)) ** 1.5; z_ = 1 - (1 - open_) * v ** 3
        rows.append([(math.copysign(abs(math.cos(a)) ** 0.45, math.cos(a)) * w / 2 * k, v * h + 0.012 * math.sin(a * 3 + 1) * v, math.copysign(abs(math.sin(a)) ** 0.55, math.sin(a)) * d / 2 * k * max(0.12, z_)) for a in np.linspace(0, math.tau, nu, endpoint=False)])
    ob = grid_mesh('bag', rows, close_v=True, cap=True); recalc(ob); return put(ob, MC, col, edge=edge, lo=0.86, hi=0.2)

def worry_stone():
    go()                                                            # a banded river stone, a thumb's hollow rubbed into it, on a cord
    o = ellipsoid('s', (0, 0.13, 0), (0.42, 0.13, 0.3), None, 26); g = get_co(o); r = np.hypot((g[:, 0] + 0.03) / 0.27, (g[:, 2] - 0.0) / 0.17); g[:, 1] -= (g[:, 1] > 0.1) * 0.085 * np.clip(1 - r * r, 0, 1); set_co(o, g); displace(o, lambda g, n: 0.012 * nz(g, 4, 3))
    def f(g, n):
        q = g[:, 0] * 0.8 + g[:, 2] * 1.5 + 0.12 * nz(g, 4, 5) + g[:, 1]; b = (q * 5.2) % 1; c = mixc(hexmix(0x1f6a68, 0x4fb0a0, smooth(0.1, 0.5, b)), 0xe8dcb0, (np.abs(b - 0.75) < 0.07) * 0.95); c = mixc(c, 0xb86a2c, (np.abs(b - 0.62) < 0.035) * 0.85); r = np.hypot((g[:, 0] + 0.03) / 0.27, g[:, 2] / 0.17); return mixc(mixc(c, 0x0c2a30, 0.35 * smooth(1.0, 0.75, r) * (g[:, 1] > 0.08)), 0xffffff, 0.75 * smooth(0.055, 0.02, np.hypot(g[:, 0] + 0.2, (g[:, 2] - 0.16) * 0.7)) * (g[:, 1] > 0.1))
    put(o, MS, f, edge=0xc8f0e0); to((0.36, 0.15, 0), 0.045, 0.014, BRASS, MS, m=RX(math.pi / 2), nu=14, nv=5)
    rope([(0.37, 0.16, 0), (0.47, 0.06, 0.09), (0.42, 0.02, 0.27), (0.15, 0.02, 0.37), (-0.15, 0.02, 0.36), (-0.24, 0.02, 0.45)], 0.018, 0x7a3a2a, 0x4a2018); rope([(0.37, 0.16, 0), (0.5, 0.05, 0.05), (0.5, 0.02, 0.24), (0.24, 0.02, 0.45), (0.02, 0.02, 0.46)], 0.018, 0x7a3a2a, 0x4a2018); [ball(p, 0.04, c, MP, n=7, edge=0xffe0b0) for p, c in (((-0.25, 0.035, 0.455), 0xe0a030), ((0.03, 0.035, 0.465), 0xc03a24))]; done('worry_stone', 0.075)
def rope_():
    go()                                                            # a hank of thick rope, bound at its waist, an end let go
    rnd = random.Random(1)
    for i in range(5): R = 0.4 - 0.012 * (i % 2); y = 0.05 + 0.052 * (i // 2) + 0.02 * (i % 2); s = 0.5 + 0.09 * (i % 3); ring_rope((0, y, 0), R, 0.036, 0xc89a52, 0x7a4e20, n=30, sz=s)
    for i in range(6): x = -0.075 + i * 0.03; to((x, 0.1, 0.0), 0.0, 0.0, TWINE, MC) if False else ring_rope((x, 0.11, 0.24), 0.125, 0.019, 0xe0b870, 0x9a6a30, ax='x', n=14, sz=0.72)
    rope([(0.36, 0.13, 0.12), (0.42, 0.12, 0.26), (0.3, 0.04, 0.4), (0.44, 0.036, 0.5)], 0.036, 0xc89a52, 0x7a4e20); k = mark(); [tu([(0, 0, 0), (0.05, 0.004 * j, 0.02 * (j - 2)), (0.11, 0.0, 0.035 * (j - 2))], 0.01, 0xe8c888, MC, segs=4) for j in range(5)]; to((-0.01, 0, 0), 0.034, 0.013, 0x3a78b0, MC, m=RZ(math.pi / 2), nu=12, nv=5); since(k, M(T(0.45, 0.036, 0.505), RY(-0.62))); done('rope', 0.29)
def twigs():
    go()
    rnd = random.Random(7)
    for i in range(13):
        a = i * 2.4; d = 0.095 * math.sqrt(i / 13); y0, z0 = 0.12 + math.sin(a) * d, math.cos(a) * d; L = rnd.uniform(0.38, 0.5); s1, s2 = rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1); r = rnd.uniform(0.014, 0.024); c = (0x7a5230, 0x5e3c22, 0x94683c, 0x6a4a38)[i % 4]
        P1 = [(-L, max(0.02, y0 + s1 * 0.6), z0 + s1 * 1.6), (-0.15, y0, z0 + 0.01), (0.15, y0, z0), (L, max(0.02, y0 + s2), z0 + s2 * 1.7)]; ob = skin_tube('t', P1, [r * 0.7, r, r, r * 0.45], 1, n=12); displace(ob, lambda g, n: 0.004 * nz(g, 40, i)); put(ob, MW, wood(c, i), edge=0xd8b080)
        if i % 2 == 0: q = np.array(P1[3]); b = np.array(P1[2]) * 0.45 + q * 0.55; tu([tuple(b), tuple(b + np.array([0.07, 0.05, 0.05 * (1 if i % 4 else -1)])), tuple(b + np.array([0.15, 0.08, 0.1 * (1 if i % 4 else -1)]))], r * 0.45, c, MW, segs=5, edge=0xd8b080); leaf(0.07, 0.026, (0x7aa83c, 0xc8902c)[i % 4 == 0], M(T(*(b + np.array([0.15, 0.08, 0.1 * (1 if i % 4 else -1)]))), RY(rnd.uniform(-0.8, 0.8))))
    for x in (-0.04, 0.0, 0.04): ring_rope((x, 0.12, 0), 0.115, 0.016, 0xe0b870, 0x9a6a30, ax='x', n=16)
    rope([(0.0, 0.235, 0.03), (0.05, 0.27, 0.1), (0.12, 0.17, 0.2), (0.16, 0.05, 0.24)], 0.014, 0xe0b870, 0x9a6a30); done('twigs', 0.3)
def compost():
    go()                                                            # a wooden trug of black earth with everything still in it
    for i, (y, z, a) in enumerate(((0.02, 0.0, 0), (0.05, 0.16, -0.5), (0.05, -0.16, 0.5), (0.13, 0.25, -1.1), (0.13, -0.25, 1.1))): bx((0, 0, 0), (0.86, 0.025, 0.15), wood((OAK, PINE)[i % 2], i), MW, m=M(T(0, y, z), RX(a)), b=0.008, edge=0xf0c888, d=0.05)
    for s in (-1, 1): ex([(-0.27, -0.2), (0.27, -0.2), (0.3, -0.08), (0.15, 0.0), (-0.15, 0.0), (-0.3, -0.08)][::-1], 0.03, wood(DARKW, 3), MW, M(T(s * 0.42, 0.0, 0), RY(math.pi / 2), RX(math.pi / 2), T(0, -0.015, 0)), edge=0xc89058)
    h = sweep('h', [(-0.41, 0.12, 0), (-0.38, 0.42, 0), (0, 0.58, 0), (0.38, 0.42, 0), (0.41, 0.12, 0)], lambda t: ellipse(0.014, 0.045, 8), n=26); put(h, MW, wood(OAK, 8), edge=0xf0c888)
    mound((0, 0.17, 0), 0.38, 0.17, [0x4a3020, 0x8a6240], 3, 16, 0.04); xform(F.P['main'][-1], S(1.05, 1, 0.68)); crumbs((0, 0.31, 0), 0.18, 22, [0x5a3c24, 0x8a6240, 0x3a2616], (0.015, 0.035), 4)
    for x, z, a in ((0.12, 0.1, 0.4), (-0.18, 0.05, 1.6)): k = mark(); vessel([(0.02, 0.0), (0.05, 0.025), (0.06, 0.06)], 0.008, 0xf4ecd8, 0xfff8ec, segs=14, mat=MC); since(k, M(T(x, 0.315, z), RY(a), RX(0.9)))
    for x, z, a, c in ((-0.05, 0.14, 0.3, 0xc8781c), (0.22, 0.02, 1.4, 0x8a9a2c), (-0.26, -0.03, 2.2, 0xb8541c), (0.03, -0.1, 3.0, 0xe0a02c)): leaf(0.13, 0.05, c, M(T(x, 0.33, z), RY(a), RX(-0.1)))
    tu([(-0.09, 0.34, 0.0), (-0.05, 0.38, 0.03), (0.0, 0.34, 0.05), (0.05, 0.37, 0.04), (0.09, 0.32, 0.07)], 0.016, 0xd87a78, MC, segs=6, edge=0xffc0b8); tu([(-0.12, 0.27, -0.06), (-0.12, 0.36, -0.06), (-0.11, 0.41, -0.06)], 0.01, 0x8ac04a, MC, segs=5); [leaf(0.08, 0.035, 0x8ad04a, M(T(-0.11, 0.41, -0.06), RY(a), RX(-0.4))) for a in (0.5, 3.5)]; done('compost', 0.26)
def glow_paint():
    go()                                                            # a tin of it, run down the side, the brush across the rim
    vessel([(0.24, 0.0), (0.25, 0.01), (0.25, 0.4), (0.262, 0.42)], 0.02, lambda g, n: mixc(label(tint(0xa8b0b8, g, 7, 0.08), g, 0.08, 0.33, 1.3, 0x24303c, lambda u, v: [((u * u * 1.6 + v * v < 0.3) & ((u - 0.18) ** 2 * 1.6 + (v - 0.12) ** 2 > 0.2), 0x8affb0)], edge=0x5ae08a), 0x7affa8, (((g[:, 1] > 0.4 - 0.2 * np.maximum(0, np.sin(ang(g) * 2.3 + 0.6)) ** 3 - 0.16 * np.maximum(0, np.sin(ang(g) * 5 + 2.0)) ** 6 - 0.03)) & (ang(g) > -0.2)) * 1.0), 0x9aa4ac, rim=0xe8f0f4, mat=MM, edge=0xffffff); broth(0.235, 0.385, 0x5ae890, swirl=0xd8ffe0)
    tu([(-0.25, 0.33, 0), (-0.32, 0.5, 0.05), (-0.17, 0.63, 0.12), (0.17, 0.63, 0.12), (0.32, 0.5, 0.05), (0.25, 0.33, 0)], 0.01, 0xc8d0d8, MS, edge=0xffffff); cy((0, 0.66, 0.125), 0.024, 0.16, 0x9a6430, MW, axis='x', segs=8, edge=0xe8b878)
    k = mark(); cy((0.34, 0, 0), 0.025, 0.4, wood(0xc8522c, 2), MW, axis='x', segs=10, r2=0.018, edge=0xffc0a0); bx((0.1, 0, 0), (0.09, 0.05, 0.12), BRASS, MS, edge=0xfff0b0); br = slab('b', 0.085, 0.055, 0.045, r=0.012, sq=4, step=0.015); put(br, MC, lambda g, n: mixc(tint(0xd8b070, g * np.array([0.2, 1, 1]), 60, 0.3), 0x6affa0, smooth(0.0, -0.04, g[:, 0])), edge=0xd8ffe0); xform(br, T(-0.02, -0.022, 0)); since(k, M(T(-0.08, 0.435, -0.06), RY(-0.45), RZ(0.1)))
    pu = ellipsoid('p', (0.24, 0.008, 0.26), (0.16, 0.012, 0.11), None, 12); displace(pu, lambda g, n: 0.03 * nz(g * np.array([1, 0, 1]), 9, 2)); put(pu, MP, 0x6affa0, edge=0xe8fff0); done('glow_paint', 0.18)
def small_meat_raw():
    go()                                                            # a joint on its bone, tied, on butcher's paper
    sheet(lambda u, v: ((u - 0.5) * 0.95 + 0.03 * math.sin(v * 9), 0.012 + 0.05 * abs(2 * v - 1) ** 5 + 0.05 * abs(2 * u - 1) ** 6 + 0.008 * math.sin(u * 23 + v * 5), (v - 0.5) * 0.72), 24, 20, lambda g, n, u, v: mixc(tint(0xd8b884, g, 12, 0.1), 0x9a3a2c, smooth(0.28, 0.16, np.hypot(u - 0.5, (v - 0.55) * 1.2) + 0.08 * nz(g, 8, 3)) * 0.6), 0.012, edge=0xfff0d0)
    m_ = skin_tube('m', [(-0.3, 0.17, 0), (-0.1, 0.19, 0.01), (0.12, 0.16, 0), (0.27, 0.12, 0)], [0.12, 0.175, 0.13, 0.06], 2, n=22); displace(m_, lambda g, n: 0.016 * nz(g, 7, 3)); put(m_, MP, lambda g, n: mixc(mixc(tint(0xa82c2c, g, 9, 0.16), 0xf0d0c0, (np.abs(np.sin(g[:, 1] * 26 + g[:, 0] * 6 + 2 * nz(g, 4, 5))) < 0.17) * 0.8), 0xf4e4d0, smooth(0.27, 0.32, g[:, 1]) * 0.9), edge=0xf8a8a0)
    cy((0.36, 0.115, 0), 0.03, 0.24, 0xf0e8d4, MC, axis='x', segs=10, edge=0xffffff); [ball((0.49, 0.115 + dy, dz), 0.045, 0xf0e8d4, MC, n=7) for dy, dz in ((0.015, 0.028), (0.0, -0.03))]; cy((-0.415, 0.17, 0), 0.035, 0.03, 0xf0e8d4, MC, axis='x', segs=10); cy((-0.43, 0.17, 0), 0.018, 0.02, 0xb84a40, MC, axis='x', segs=8)
    for x, r in ((-0.2, 0.165), (-0.06, 0.182), (0.08, 0.155)): ring_rope((x, 0.175, 0), r, 0.012, 0xf4ead0, 0xc8b890, ax='x', n=18)
    done('small_meat_raw', 0.2)
def bird_meat_raw():
    go()                                                            # plucked and trussed
    P_ = lambda g, n: mixc(mixc(tint(0xf0c0a0, g, 9, 0.1), 0xd88a78, (nz(g, 7, 3) > 0.2) * 0.5), 0xb87060, (nz(g, 44, 5) > 0.42) * 0.7)
    b = ellipsoid('b', (-0.05, 0.2, 0), (0.33, 0.2, 0.23), None, 18); displace(b, lambda g, n: 0.012 * nz(g, 6, 3) - 0.03 * np.exp(-(g[:, 2] / 0.025) ** 2) * (g[:, 1] > 0.25)); put(b, MP, P_, edge=0xfff0e0)
    for s in (-1, 1):
        th = skin_tube('t', [(0.02, 0.17, s * 0.2), (0.2, 0.22, s * 0.19), (0.36, 0.23, s * 0.1)], [0.1, 0.095, 0.045], 2, n=14); put(th, MP, P_, edge=0xfff0e0); cy((0.44, 0.235, s * 0.065), 0.02, 0.14, 0xf4ead8, MC, axis='x', segs=8, edge=0xffffff); ball((0.51, 0.24, s * 0.062), 0.034, 0xf4ead8, MC, n=6)
        wg = skin_tube('w', [(-0.2, 0.17, s * 0.2), (-0.06, 0.12, s * 0.27), (-0.22, 0.09, s * 0.29), (-0.3, 0.13, s * 0.22)], [0.055, 0.05, 0.04, 0.025], 2, n=14); put(wg, MP, P_, edge=0xfff0e0)
    ring_rope((0.4, 0.232, 0), 0.055, 0.012, 0xf4ead0, 0xb8a070, ax='x', n=14, sz=1.6); rope([(0.4, 0.29, 0.02), (0.36, 0.35, 0.06), (0.3, 0.33, 0.12)], 0.011, 0xf4ead0, 0xb8a070); [leaf(0.12, 0.022, (0x4f8a4a, 0x7ab86a)[i % 2], M(T(-0.3, 0.02, 0.3), RY(0.3 + i * 0.35), RX(-0.2))) for i in range(6)]; done('bird_meat_raw', 0.2)
def glass_shard():
    go()                                                            # three of them, one with a rag round its grip
    def shard(pts, m, sd):
        ob = extrude('s', pts[::-1] if sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) > 0 else pts, 0.035, None, bevel=0.008); dense(ob, 0.035)
        def f(g, n): c = mixc(tint(0x8cc8cc, g, 5, 0.1, sd), 0xf4ffff, ((np.abs(((g[:, 0] * 2.6 - g[:, 2] * 3.4 + sd * 0.3) % 1) - 0.5) < 0.1)) * 0.85); return np.where((np.abs(n[:, 1]) < 0.5)[:, None], C(0x3a8a90, len(g)), c)
        put(ob, MS, f, edge=0xffffff); xform(ob, m)
    shard([(-0.48, -0.1), (-0.2, -0.17), (0.12, -0.13), (0.55, 0.02), (0.1, 0.1), (-0.3, 0.12), (-0.46, 0.06)], M(T(0, 0.12, 0), RZ(0.06), RY(0.2)), 1); shard([(-0.2, -0.13), (0.18, -0.16), (0.02, 0.27)], M(T(0.22, 0.01, 0.28), RY(0.4)), 2); shard([(-0.13, -0.08), (0.1, -0.12), (0.17, 0.08), (-0.02, 0.15)], M(T(-0.12, 0.01, 0.33), RY(1.0)), 4)
    k = mark()
    for i in range(6): x = -0.13 + i * 0.05; to((0, 0, 0), 0.1, 0.03, lambda g, n: mixc(tint(0xd8c8a0, g, 14, 0.16), 0x9a2c20, (nz(g, 7, 3) > 0.25) * 0.7), MC, m=M(T(x, 0, 0), RX(0.1 * i), RZ(math.pi / 2 + 0.15 * (-1) ** i), S(0.5, 1, 1.28)), nu=18, nv=6, edge=0xfff0d0)
    since(k, M(T(-0.29, 0.13, 0.05), RZ(0.06), RY(0.2))); done('glass_shard', 0.15)
def wrist_monitor():
    go()                                                            # a cuff stood on its edge, the trace running across its face
    ribbon(lambda t: (0.36 * math.cos(-2.75 + 5.5 * t + math.pi / 2) , 0.34 + 0.32 * math.sin(-2.75 + 5.5 * t + math.pi / 2), 0.0), 0.3, (0, 0, 1), 40, lambda g, n, u, v: mixc(tint(0x2f3a48, g, 14, 0.1), 0xe07a2c, (np.abs(np.abs(v - 0.5) - 0.38) < 0.04) * (np.sin(u * 190) > -0.2) * 0.9), nv=9, th=0.045, edge=0x9ab0c8)
    k = mark(); bx((0, 0, 0), (0.5, 0.12, 0.4), 0x4a525c, MP, b=0.03, edge=0xc8d4e0, d=0.06)
    b = box('s', (-0.05, 0.065, -0.02), (0.33, 0.03, 0.26), None, bevel=0.006); dense(b, 0.014)
    def scr(g, n):
        x, z = g[:, 0] + 0.05, g[:, 2] + 0.02; b_ = np.exp(-((x + 0.02) / 0.012) ** 2) * 0.085 - np.exp(-((x - 0.01) / 0.012) ** 2) * 0.05 + np.exp(-((x + 0.1) / 0.02) ** 2) * 0.02 + np.exp(-((x - 0.09) / 0.022) ** 2) * 0.025; c = mixc(C(0x0c2a20, len(g)), 0x1f5a3c, ((np.abs(((x * 22) % 1) - 0.5) > 0.44) | (np.abs(((z * 22) % 1) - 0.5) > 0.44)) * 0.7); return mixc(c, 0x7affa0, (np.abs(z - 0.03 + b_) < 0.012) * (np.abs(x) < 0.15))
    put(b, MP, scr, edge=0x9ab8a8); [cy((0.18, 0.07, z), 0.032, 0.035, c, MP, segs=12, edge=0xffffff) for z, c in ((-0.11, 0xd83a24), (-0.02, 0xe8b02c), (0.07, 0x4aa84c))]; bx((-0.05, 0.065, 0.16), (0.3, 0.02, 0.04), 0xe8e0c8, MP, b=0.003); tu([(0.25, 0, -0.1), (0.34, 0.03, -0.14), (0.4, -0.12, -0.1), (0.37, -0.28, -0.02)], 0.014, 0xd83a24, MP, segs=6); since(k, M(T(0, 0.71, 0), RX(0.35))); bx((0.0, 0.035, 0), (0.17, 0.05, 0.34), STEEL, MS, b=0.01, edge=0xffffff); done('wrist_monitor', 0.15)
def fuse():
    go()                                                            # the old glass kind: brass ends, the wire whole inside it, a spare
    def one(m, blown):
        k = mark(); cy((0, 0, 0), 0.115, 0.56, lambda g, n: mixc(mixc(glass(0xa8d0d0, g[:, [1, 0, 2]] * np.array([1, 1, 1]), n, 0.0), 0xffffff, smooth(0.05, 0.02, np.abs(np.arctan2(g[:, 1], g[:, 2]) - 1.0)) * 0.8), 0x5a3a1c if not blown else 0x1a1614, ((np.abs(np.arctan2(g[:, 1], g[:, 2]) - 0.35 - 0.16 * np.sin(g[:, 0] * 42)) < 0.13) if not blown else (nz(g, 8, 3) > 0.05)) * 0.9), MS, axis='x', segs=22, edge=None, d=0) if False else None
        ob = cyl('c', (0, 0, 0), 0.115, 0.56, 24, None, bevel=0.004, axis='x'); dense(ob, 0.022)
        def f(g, n):
            a = np.arctan2(g[:, 1], g[:, 2]); c = tint(0xa4d0d4, g, 7, 0.08); c = mixc(c, 0xc86a1c, (np.abs(a - 0.55 - 0.2 * np.sin(g[:, 0] * 40)) < 0.12) * 0.95); c = mixc(c, 0x1a1614, (nz(g, 7, 3) > 0.1) * 0.8) if blown else c; return mixc(c, 0xffffff, (np.abs(a - 1.35) < 0.1) * 0.85)
        put(ob, MS, f); 
        for s in (-1, 1): cy((s * 0.33, 0, 0), 0.135, 0.17, BRASS, MS, axis='x', segs=20, edge=0xfff0b0); to((s * 0.25, 0, 0), 0.128, 0.014, 0xa87420, MS, m=RZ(math.pi / 2), nu=20, nv=5); bx((s * 0.46, 0, 0), (0.12, 0.13, 0.028), 0xc86a2c, MS, b=0.008, edge=0xffd0a0); cy((s * 0.47, 0, 0), 0.02, 0.034, 0x2a1a10, MM, axis='z', segs=8)
        since(k, m)
    one(M(T(0, 0.135, 0)), False); one(M(T(0.05, 0.135, 0.32), RY(0.22)), True); done('fuse', 0.09)
def relay_board():
    go()                                                            # a maroon board thick with parts: relays, a transformer, a heatsink
    b = box('b', (0, 0.05, 0), (1.0, 0.03, 0.68), None, bevel=0.006); dense(b, 0.02)
    def f(g, n):
        x, z = g[:, 0], g[:, 2]; c = tint(0x7a2434, g, 9, 0.08); t = (np.abs(((z * 11 + np.where(np.sin(x * 9) > 0, 0.3, 0)) % 1) - 0.5) < 0.11) & (np.sin(x * 5 + np.floor(z * 11)) > -0.3); return mixc(mixc(c, 0xe8b850, t * 0.85), 0xf4ead0, ((np.abs(np.abs(x) - 0.47) < 0.006) | (np.abs(np.abs(z) - 0.31) < 0.006)) * 0.7)
    put(b, MP, f, edge=0xf0a0a0); [cy((sx * 0.45, 0.02, sz * 0.29), 0.022, 0.05, BRASS, MS, segs=8) for sx in (-1, 1) for sz in (-1, 1)]
    for i in range(3): x = -0.33 + i * 0.2; bx((x, 0.155, -0.18), (0.16, 0.18, 0.2), 0x2a62a8, MP, b=0.012, edge=0xb8d8ff); bx((x, 0.248, -0.18), (0.1, 0.008, 0.12), 0xe8f0f8, MP, b=0.001); bx((x + 0.03, 0.253, -0.18), (0.03, 0.008, 0.08), 0x1a2a40, MP, b=0.001)
    for i in range(7): bx((0.33, 0.17, -0.27 + i * 0.045), (0.2, 0.21, 0.016), 0x3a4048, MM, b=0.003, edge=0xa8b4c0)
    bx((0.33, 0.08, -0.135), (0.22, 0.03, 0.31), 0x3a4048, MM, b=0.004); k = mark(); bx((0, 0.09, 0), (0.24, 0.16, 0.15), 0x6a6e74, MM, b=0.008, edge=0xe0e8f0); cy((0, 0.09, 0), 0.075, 0.2, 0xe0862c, MC, axis='z', segs=16, edge=0xffd8a0); since(k, T(-0.3, 0.06, 0.15))
    for x, z, h, r, c in ((-0.06, 0.1, 0.2, 0.05, 0x24262c), (0.06, 0.1, 0.2, 0.05, 0x24262c), (0.0, 0.23, 0.13, 0.036, 0x3a78b0), (0.1, 0.23, 0.13, 0.036, 0x3a78b0)): cy((x, 0.06 + h / 2, z), r, h, lambda g, n, c=c, x=x, z=z: np.where((np.abs(np.arctan2(g[:, 0] - x, g[:, 2] - z) - 0.4) < 0.4)[:, None], C(0xd8dce0, len(g)), C(c, len(g))), MP, segs=14, edge=0xffffff)
    for i in range(4): k = mark(); cy((0, 0.09, 0), 0.02, 0.085, 0xe8d0a0, MP, axis='x', segs=8); [cy((dx, 0.09, 0), 0.0215, 0.012, c, MP, axis='x', segs=8) for dx, c in ((-0.025, 0xb83020), (0.0, 0x4a7a30), (0.022, 0xd8a020))]; since(k, T(0.22 + (i % 2) * 0.13, 0, 0.12 + (i // 2) * 0.08))
    bx((0.3, 0.1, 0.29), (0.26, 0.09, 0.08), 0x4a9a44, MP, b=0.006, edge=0xc0f0b0); [cy((0.21 + i * 0.06, 0.15, 0.29), 0.018, 0.012, STEEL, MS, segs=8) for i in range(4)]; [tu([(0.21 + i * 0.06, 0.09, 0.33), (0.2 + i * 0.07, 0.07, 0.41), (0.17 + i * 0.09, 0.02, 0.48)], 0.013, c, MP, segs=5) for i, c in enumerate((0xd83020, 0x24262c, 0xe8b02c, 0x3a78c0))]; done('relay_board', 0.17)
def motor():
    go()                                                            # on its side on a cast foot: fins, copper through the vents, a shaft
    G_ = 0x3f6a58; cy((0, 0.27, 0), 0.215, 0.5, G_, MP, axis='x', segs=26, edge=0xb0e0c8)
    for i in range(16): a = i / 16 * math.tau; bx((0, 0, 0), (0.44, 0.05, 0.016), G_, MP, m=M(T(0, 0.27, 0), RX(a), T(0, 0.225, 0)), b=0.004, edge=0xb0e0c8)
    for s in (-1, 1):
        la(res([(0, 0), (0.24, 0), (0.25, 0.02), (0.235, 0.07), (0.13, 0.11), (0.09, 0.13), (0, 0.13)], 0.03), 0x34584a, MP, M(T(s * 0.24, 0.27, 0), RZ(-s * math.pi / 2)), segs=26, edge=0xb0e0c8)
        for i in range(6): a = i / 6 * math.tau + 0.3; ball((s * 0.325, 0.27 + math.sin(a) * 0.175, math.cos(a) * 0.175), (0.02, 0.03, 0.045), 0xe0802c, MS, n=7, m=None)
    cy((0.5, 0.27, 0), 0.036, 0.3, STEEL, MS, axis='x', segs=14, edge=0xffffff); bx((0.58, 0.305, 0), (0.12, 0.012, 0.022), 0x6a727a, MS, b=0.002); cy((0.42, 0.27, 0), 0.06, 0.04, 0x9aa4ac, MS, axis='x', segs=14, edge=0xffffff)
    bx((0, 0.025, 0), (0.46, 0.05, 0.5), rusty(0x34584a, 4, 0.5), MM, b=0.012, edge=0xb0c8bc); [bx((s * 0.12, 0.08, 0), (0.05, 0.1, 0.32), 0x34584a, MP, b=0.008) for s in (-1, 1)]; [cy((sx * 0.17, 0.055, sz * 0.21), 0.026, 0.03, STEEL, MS, segs=6, edge=0xffffff) for sx in (-1, 1) for sz in (-1, 1)]
    bx((-0.05, 0.54, 0.0), (0.22, 0.12, 0.18), 0x4a7a66, MP, b=0.012, edge=0xd0f4e0); [cy((-0.05 + sx * 0.085, 0.605, sz * 0.065), 0.012, 0.012, BRASS, MS, segs=6) for sx in (-1, 1) for sz in (-1, 1)]; [tu([(-0.05 + 0.03 * i, 0.54, 0.08), (-0.06 + 0.05 * i, 0.55, 0.2), (-0.1 + 0.07 * i, 0.4, 0.29), (-0.16 + 0.09 * i, 0.3, 0.3)], 0.014, c, MP, segs=5) for i, c in enumerate((0xd83020, 0x24262c, 0xe8b02c))]
    k = mark(); bx((0, 0, 0), (0.2, 0.1, 0.012), BRASS, MS, b=0.003, edge=0xfff0b0); [bx((0, 0.02 - 0.025 * j, 0.007), (0.14, 0.008, 0.004), 0x5a3a10, MM, b=0.001) for j in range(3)]; since(k, M(T(0.03, 0.29, 0.236), RX(-0.05))); done('motor', 0.24)
def scrap_metal():
    go()                                                            # an armful: a bent sheet, a pipe elbow, half a cog, angle iron, a bolt
    sheet(lambda u, v: ((u - 0.5) * 0.85, 0.05 + 0.24 * max(0, u - 0.55) ** 1.5 * 2 + 0.02 * math.sin(v * 7), (v - 0.5) * 0.55 + 0.05 * u), 20, 16, lambda g, n, u, v: mixc(tint(0x7a8088, g, 7, 0.1), 0x8a4420, smooth(-0.05, 0.3, nz(g, 6, 3, 2)) * 0.9), 0.02, MM, edge=0xe0e8f0)
    k = mark(); tu([(-0.3, 0, 0), (-0.02, 0, 0), (0.08, 0.02, 0.0), (0.12, 0.1, 0), (0.12, 0.26, 0)], 0.055, rusty(0x5a6068, 4, 0.5), MM, segs=12, edge=0xb8c4cc); to((-0.3, 0, 0), 0.058, 0.018, 0x8a929a, MM, m=RZ(math.pi / 2), nu=16, nv=6, edge=0xf0f8ff); to((0.12, 0.26, 0), 0.058, 0.018, 0x8a929a, MM, nu=16, nv=6, edge=0xf0f8ff); ball((-0.312, 0, 0), (0.01, 0.045, 0.045), 0x14100e, MM, n=8); since(k, M(T(0.03, 0.14, -0.04), RY(0.55)))
    pts = []
    for i in range(9): a = i / 8 * math.pi; pts += [(math.cos(a - 0.09) * 0.2, math.sin(a - 0.09) * 0.2), (math.cos(a - 0.05) * 0.255, math.sin(a - 0.05) * 0.255), (math.cos(a + 0.05) * 0.255, math.sin(a + 0.05) * 0.255), (math.cos(a + 0.09) * 0.2, math.sin(a + 0.09) * 0.2)]
    k = mark(); ex((pts + [(-0.07, -0.02), (-0.04, 0.05), (0.0, 0.07), (0.05, 0.05), (0.07, -0.01)])[::-1], 0.06, rusty(0x6a5a48, 6, 0.5), MM, edge=0xe0c8a0, d=0.05); since(k, M(T(-0.2, 0.09, 0.14), RY(0.4), RX(0.35)))
    k = mark(); bx((0, 0.012, 0), (0.75, 0.02, 0.09), rusty(0x9a3a24, 2, 0.4), MM, b=0.003, edge=0xffc0a0, d=0.06); bx((0, 0.05, -0.04), (0.75, 0.09, 0.02), rusty(0x9a3a24, 3, 0.4), MM, b=0.003, edge=0xffc0a0, d=0.06); since(k, M(T(0.02, 0.23, 0.1), RY(-0.42), RZ(0.12)))
    k = mark(); cy((0, 0, 0), 0.03, 0.2, STEEL, MS, axis='x', segs=10, edge=0xffffff); [to((-0.05 + i * 0.024, 0, 0), 0.031, 0.005, 0x7a828a, MS, m=RZ(math.pi / 2), nu=10, nv=4) for i in range(6)]; cy((0.11, 0, 0), 0.055, 0.045, STEEL, MS, axis='x', segs=6, edge=0xffffff); since(k, M(T(0.24, 0.05, 0.31), RY(0.5))); tu([(-0.36, 0.1, -0.1), (-0.42, 0.26, 0), (-0.25, 0.34, 0.12), (-0.33, 0.2, 0.26), (-0.4, 0.05, 0.3)], 0.013, 0xd88040, MS, segs=6, edge=0xffd8b0); done('scrap_metal', 0.24)
def tote_bag():
    go()                                                            # soft canvas, its handles fallen open, a baguette and a leek in it
    CN = 0xe0cfa4
    def f(g, n):
        c = tint(CN, g, 24, 0.07); c = mixc(c, 0x9a7c50, 0.35 * smooth(0.1, 0.45, nz(g * np.array([1, 0.5, 1]), 5, 2))); x, y = g[:, 0], g[:, 1] - 0.3; fr = n[:, 2] > 0.2; c = mixc(c, 0x2f6a4a, (fr & (np.abs(x) < 0.2 - 0.3 * np.abs(((y * 6) % 1))) & (y > -0.1) & (y < 0.2) & (np.abs(x) < 0.22 - 0.6 * y)) * 0.92); c = mixc(c, 0x7a4a24, (fr & (np.abs(x) < 0.022) & (y > -0.17) & (y <= -0.08)) * 0.95); return mixc(c, 0x2f6a4a, (np.abs(g[:, 1] - 0.62) < 0.012) * 0.8)
    bag(0.66, 0.68, 0.3, f, open_=0.75, bulge=0.06, nu=72, nv=34, edge=0xfff8e0); el = ellipsoid('i', (0, 0.655, 0), (0.29, 0.02, 0.09), None, 12); put(el, MC, 0x4a3a24)
    for s in (-1, 1): ribbon(lambda t: (-0.17 + 0.34 * t, 0.6 + 0.33 * math.sin(math.pi * t) ** 0.7, s * (0.11 + 0.1 * math.sin(math.pi * t))), 0.055, (0.3, 0.0, 1) if False else (lambda t: (math.cos(math.pi * t), 0.35 * 1, 0)), 26, lambda g, n, u, v: mixc(tint(0x2f6a4a, g, 16, 0.12), 0xe8dcb0, (np.abs(v - 0.5) > 0.36) * 0.8), nv=5, th=0.022, edge=0xb0e0c0)
    k = mark(); ba = skin_tube('b', [(0, 0, 0), (0, 0.3, 0.01), (0.01, 0.52, 0)], [0.07, 0.075, 0.04], 2, n=14); put(ba, MC, lambda g, n: mixc(tint(0xc07a30, g, 10, 0.14), 0xf4d898, (np.abs(((g[:, 1] * 8 + g[:, 0] * 4) % 1) - 0.5) < 0.12) * 0.9), edge=0xf8d8a0); since(k, M(T(-0.13, 0.42, 0), RZ(0.25)))
    k = mark(); cy((0, 0.15, 0), 0.035, 0.32, 0xe8f0c8, MP, segs=10); [leaf(0.24, 0.035, (0x4f9a3c, 0x7cc04a)[i % 2], M(T(0, 0.29, 0), RY(i * 1.3), RX(-1.05))) for i in range(5)]; since(k, M(T(0.13, 0.42, 0.01), RZ(-0.2))); done('tote_bag', 0.42)
def backpack_crafted():
    go()                                                            # sewn from what there was: every panel another cloth, rope for straps
    def pat(g, n):
        x, y, z = g[:, 0], g[:, 1], g[:, 2]; i = np.floor((x + 0.4) * 3.2) + 3 * np.floor(y * 3.1 + 0.2 * np.sin(x * 4)); cols = [0x6a7a4a, 0x8a6a44, 0x4a6484, 0x9a5038, 0x7a7462, 0x55704e, 0xa88a54]; c = np.zeros((len(g), 3))
        for k, q in enumerate(cols): c = np.where((i % len(cols) == k)[:, None], tint(q, g, 22, 0.1, k), c)
        ed = np.minimum(np.abs(((x + 0.4) * 3.2) % 1 - 0.0), np.abs((y * 3.1 + 0.2 * np.sin(x * 4)) % 1)); return mixc(c, 0xf0e4c0, ((ed < 0.09) & (np.sin((x + y) * 130) > 0)) * 0.9)
    bag(0.6, 0.72, 0.36, pat, open_=0.9, bulge=0.1, nu=64, nv=30, edge=0xf4e8c8)
    sheet(lambda u, v: ((u - 0.5) * 0.66, 0.79 - 0.05 * (2 * v - 1) ** 2 * (v < 0.5) - 0.3 * max(0, v - 0.42) ** 1.4 * 2.2 + 0.012 * math.sin(u * 9), -0.2 + min(v, 0.62) * 0.69 + 0.02 * math.sin(v * 3)), 20, 26, lambda g, n, u, v: mixc(tint(0x8a5a34, g, 14, 0.14), 0xf0e4c0, ((np.abs(u - 0.06) < 0.012) | (np.abs(u - 0.94) < 0.012) | (np.abs(v - 0.94) < 0.014)) * (np.sin((u + v) * 160) > 0) * 0.95), 0.035, edge=0xe8b880)
    pk = slab('p', 0.2, 0.07, 0.24, r=0.04, sq=4, step=0.03); xform(pk, T(0, 0.1, 0.21)); put(pk, MC, lambda g, n: mixc(tint(0x4a6484, g, 20, 0.1), 0xe8923a, ((np.abs(g[:, 1] - 0.3) < 0.01) | (np.abs(np.abs(g[:, 0]) - 0.17) < 0.008)) * (np.sin((g[:, 0] + g[:, 1]) * 150) > 0) * 0.95), edge=0xb0c8e8); cy((0, 0.3, 0.285), 0.028, 0.02, 0xc89040, MP, axis='z', segs=10, edge=0xffe8a0)
    for s in (-1, 1): bx((s * 0.15, 0.52, 0.235), (0.05, 0.2, 0.02), 0x5a3418, MC, b=0.004, edge=0xc89058); bx((s * 0.15, 0.44, 0.25), (0.075, 0.06, 0.018), BRASS, MS, b=0.006, edge=0xfff0b0); rope([(s * 0.16, 0.72, -0.16), (s * 0.28, 0.66, -0.3), (s * 0.3, 0.35, -0.34), (s * 0.22, 0.06, -0.2)], 0.026, 0xc89a52, 0x7a4e20)
    k = mark(); ob = lathe('r', res([(0.02, 0), (0.095, 0), (0.1, 0.02), (0.1, 0.56), (0.095, 0.58), (0.02, 0.58)], 0.03), 20); put(ob, MC, lambda g, n: np.where((np.abs(n[:, 1]) > 0.7)[:, None], mixc(tint(0xb84a34, g, 14, 0.1), 0x4a1810, (((np.hypot(g[:, 0], g[:, 2]) * 40 + np.arctan2(g[:, 2], g[:, 0]) / math.tau) % 1) < 0.35) * 0.9), mixc(tint(0xb84a34, g, 14, 0.12), 0xe8d0a0, (np.abs(((g[:, 1] * 9) % 1) - 0.5) < 0.1) * 0.9)), edge=0xffc0a0); since(k, M(T(-0.29, 0.86, 0.0), RZ(-math.pi / 2))); [to((x, 0.855, 0.0), 0.107, 0.013, 0x5a3418, MC, m=RZ(math.pi / 2), nu=18, nv=5) for x in (-0.15, 0.15)]; rope([(-0.05, 0.93, -0.05), (0.0, 1.0, -0.06), (0.05, 0.93, -0.05)], 0.02, 0xc89a52, 0x7a4e20); done('backpack_crafted', 0.46)
def sleeping_bag_item():
    go()                                                            # laid out, mummy cut, quilted, unzipped at the shoulder
    B_ = 0x2f5f9a
    def rad(x): return np.interp(x, [-0.5, -0.44, -0.34, -0.2, 0.1, 0.42, 0.5], [0.05, 0.12, 0.17, 0.22, 0.185, 0.125, 0.05])
    ob = sweep('b', [(x, 0.0, 0) for x in np.linspace(-0.5, 0.5, 60)], lambda t: ellipse(1.0, 1.0, 26), n=60); g = get_co(ob); r = rad(g[:, 0]); q = 0.5 + 0.5 * np.abs(np.sin((g[:, 0] + 0.5) * math.pi * 9)); g[:, 2] = g[:, 2] * r; g[:, 1] = np.maximum(g[:, 1], -0.2) * r * 0.62 * (0.75 + 0.25 * q); set_co(ob, g); recalc(ob)
    put(ob, MC, lambda g, n: mixc(mixc(tint(B_, g, 10, 0.08), 0x16305a, (np.abs(np.sin((g[:, 0] + 0.5) * math.pi * 9)) < 0.14) * 0.8), 0xe87a2c, ((np.abs(g[:, 2] - 0.06) < 0.012) & (g[:, 0] < 0.12) & (g[:, 1] > 0)) * 0.95), edge=0xa8d0ff)
    hd = ellipsoid('h', (-0.39, 0.085, 0), (0.09, 0.05, 0.125), None, 14); put(hd, MC, lambda g, n: mixc(tint(0xe8862c, g, 12, 0.1), 0xa84a14, smooth(0.1, 0.4, nz(g, 9, 3)) * 0.6), edge=0xffd0a0); to((-0.385, 0.1, 0), 0.125, 0.026, 0x3a72b4, MC, m=S(0.75, 1, 1), nu=26, nv=7, edge=0xa8d0ff); ball((-0.4, 0.115, 0), (0.055, 0.03, 0.08), 0xf4ead4, MC, n=9)
    sheet(lambda u, v: (-0.3 + 0.36 * u, 0.13 - 0.02 * v + 0.05 * math.sin(math.pi * v) * (1 - 0.4 * u), 0.06 + 0.14 * v * (1 - u) ** 0.6), 14, 9, 0xe8862c, 0.025, edge=0xffd0a0); bx((0.09, 0.13, 0.06), (0.045, 0.02, 0.022), STEEL, MS, b=0.004, edge=0xffffff); [bx((0.44, 0.035, s * 0.13), (0.05, 0.02, 0.05), 0x24262c, MC, b=0.004) for s in (-1, 1)]; done('sleeping_bag_item', 0.5)
def down_liner():
    go()                                                            # a feather quilt turned over once, so full it will not lie flat
    pf = lambda a, b: (np.abs(np.sin(a * math.pi)) * np.abs(np.sin(b * math.pi))) ** 0.55
    def fn(u, v): s = u * 2 - 1; L = 0.42; f = 0.045 + 0.075 * float(pf(u * 9, v * 6)); return ((-0.38 + abs(s) ** 1.0 * 0.86) if abs(s) > 0.06 else -0.38 + 0.05 * (abs(s) / 0.06), 0.11 + (0.11 if s > 0 else -0.075) * min(1, abs(s) / 0.06) + (f if s > 0 else -0.0), (v - 0.5) * 0.74)
    sheet(fn, 74, 46, lambda g, n, u, v: mixc(mixc(tint(0xe0c890, g, 12, 0.06), 0x8a6a34, (pf(u * 9, v * 6) < 0.34) * 0.75), 0xb84a3a, ((v < 0.025) | (v > 0.975)) * 0.9), 0.05, edge=0xfff8dc)
    for z in (-0.25, 0.0, 0.25): tu([(0.46, 0.2, z), (0.53, 0.17, z + 0.03), (0.57, 0.1, z)], 0.012, 0xb84a3a, MC, segs=5)
    for x, y, z, a in ((-0.2, 0.33, 0.1, 0.5), (0.18, 0.34, -0.12, 2.1), (0.42, 0.02, 0.43, 1.2), (-0.3, 0.02, 0.45, 0.1)): k = mark(); leaf(0.17, 0.04, 0xfffaf0, np.eye(4)); tu([(0, 0.006, 0), (0, 0.02, 0.09), (0, 0.01, 0.18)], 0.005, 0xb8a888, MC, segs=4); since(k, M(T(x, y, z), RY(a)))
    done('down_liner', 0.32)
def firewood():
    go()                                                            # split logs: bark on their backs, the pale faces out
    def log(m, sd, L=0.84, w=1.9):
        n_ = 9; A = np.linspace(-w / 2, w / 2, n_); R = 0.17; sec = [(0.0, -0.05)] + [(math.sin(a) * R, math.cos(a) * R - 0.05) for a in A]; rows = [[(x, y + 0.012 * math.sin(x * 9 + sd + i), z + 0.01 * math.sin(x * 7 + i * 2 + sd)) for i, (z, y) in enumerate(sec)] for x in np.linspace(-L / 2, L / 2, 22)]
        ob = grid_mesh('l', rows, close_v=True, cap=True); recalc(ob); dense(ob, 0.05)
        def f(g, n):
            r = np.hypot(g[:, 1] + 0.05, g[:, 2]); end = np.abs(n[:, 0]) > 0.7; bark = (r > R * 0.93) & ~end; q = g.copy(); q[:, 0] *= 0.15; c = mixc(tint(0xe0ac68, q, 24, 0.22, sd), 0xa86a30, (nz(q, 16, sd + 2) > 0.25) * 0.6); c = np.where(end[:, None], mixc(tint(0xecc488, g, 14, 0.08), 0xa86a34, (np.abs(((r * 30) % 1) - 0.5) < 0.17) * 0.75), c); q2 = g.copy(); q2[:, 0] *= 0.3; return np.where(bark[:, None], mixc(tint(0x5e4430, q2, 18, 0.34, sd), 0x9a8a70, (nz(q2, 26, sd + 6) > 0.3) * 0.7), c)
        put(ob, MW, f, edge=0xf8dca8); xform(ob, m)
    log(M(T(0, 0.13, -0.17), RX(-0.5)), 1); log(M(T(0.02, 0.13, 0.17), RY(0.05), RX(2.4)), 2, 0.8); log(M(T(-0.02, 0.36, 0.0), RY(-0.08), RX(0.35)), 3, 0.88, 2.4)
    for x in (-0.2, 0.22): rope([(x, 0.02, -0.33), (x, 0.24, -0.33), (x, 0.47, -0.12), (x, 0.48, 0.12), (x, 0.25, 0.34), (x, 0.02, 0.33), (x, 0.0, 0.0), (x, 0.02, -0.33)], 0.017, 0xe0b870, 0x9a6a30, n=60)
    cy((0.1, 0.36, 0.17), 0.03, 0.08, 0x6a4a30, MW, axis='z', segs=8); done('firewood', 0.36)
def plank():
    go()                                                            # one good board: grain, two knots, a split at its end, old nail holes
    out = [(-0.5, -0.075), (0.5, -0.077), (0.5, 0.02), (0.41, 0.024), (0.5, 0.03), (0.496, 0.078), (-0.5, 0.075), (-0.503, 0.02)]; ob = extrude('p', out[::-1], 0.042, None, bevel=0.005); dense(ob, 0.014)
    kn = [(-0.22, 0.03), (0.17, -0.032)]
    def f(g, n):
        q = g.copy(); 
        z = g[:, 2] + sum(0.028 * np.exp(-((g[:, 0] - a) / 0.05) ** 2) * np.sign(g[:, 2] - b) * np.exp(-np.abs(g[:, 2] - b) / 0.04) for a, b in kn); w = np.sin(z * 170 + 2.2 * nz(g * np.array([0.12, 1, 1]), 7, 3) + g[:, 0] * 2.5); c = mixc(tint(0xd8a05c, q * np.array([0.1, 1, 1]), 40, 0.16), 0x9a6230, (w > 0.45) * 0.6)
        for a, b in kn: d = np.hypot((g[:, 0] - a) * 0.75, g[:, 2] - b); c = mixc(mixc(c, 0x8a5228, (d < 0.026) * 0.8), 0x4a2812, (d < 0.014) * 0.95)
        for a in (-0.43, 0.36): c = mixc(c, 0x5a3420, (np.hypot(g[:, 0] - a, g[:, 2] + 0.03) < 0.009) * 0.95); c = mixc(c, 0x8a5a38, ((np.abs(g[:, 2] + 0.03) < 0.006) & (g[:, 0] > a) & (g[:, 0] < a + 0.05)) * 0.5)
        return np.where((np.abs(n[:, 0]) > 0.7)[:, None], mixc(tint(0xecc488, g, 40, 0.1), 0xa86a34, (np.sin(g[:, 1] * 260 + g[:, 2] * 40) > 0.3) * 0.6), c)
    put(ob, MW, f, edge=0xffe0a8); k = mark(); cy((0, 0.02, 0), 0.0055, 0.06, STEEL, MS, segs=6); cy((0, 0.052, 0), 0.014, 0.006, STEEL, MS, segs=8, edge=0xffffff); since(k, M(T(-0.43, 0.035, 0.035), RZ(0.35))); done('plank', 1.1, tpm=46, max_size=176)
def sheet_metal():
    go()                                                            # corrugated, one corner kicked up, rust running from its holes
    hl = [(0.12 + 0.76 * i, 0.12 + 0.38 * j) for i in range(2) for j in range(3)]
    def fn(u, v): return ((u - 0.5) * 1.0, 0.045 + 0.03 * math.sin(v * math.tau * 7) + 0.26 * max(0, u + v - 1.5) ** 1.6, (v - 0.5) * 0.72)
    def f(g, n, u, v):
        c = mixc(tint(0x9aa6ae, g, 6, 0.1), 0xd0dce4, (np.sin(v * math.tau * 7) > 0.6) * 0.45); r = np.zeros(len(g))
        for a, b in hl: r = np.maximum(r, ((np.abs(v - b) < 0.05) & (u > a) & (u < a + 0.22)) * np.clip(1 - (u - a) / 0.22, 0, 1)); c = mixc(c, 0x14100e, (np.hypot(u - a, (v - b) * 0.72) < 0.014) * 0.95)
        return mixc(mixc(c, 0x9a4a1c, r * 0.85 * (np.hypot(0, 0) == 0)), 0x9a4a1c, (((u < 0.03) | (u > 0.97)) + smooth(0.2, 0.4, nz(g, 5, 4, 2))) .clip(0, 1) * 0.8)
    sheet(fn, 48, 90, f, 0.02, MM, edge=0xf0f8ff); done('sheet_metal', 0.5, tpm=56)
def steel_plate():
    go()                                                            # tread plate, thick, a rivet down every side
    b = box('p', (0, 0.03, 0), (1.0, 0.06, 0.72), None, bevel=0.012); dense(b, 0.02)
    def f(g, n):
        x, z = g[:, 0], g[:, 2]; a, b_ = (x + z) * 8.5, (x - z) * 8.5; i = (np.floor(a) + np.floor(b_)) % 2; u, v = a % 1 - 0.5, b_ % 1 - 0.5; d = np.where(i == 0, (u / 0.4) ** 2 + (v / 0.13) ** 2, (u / 0.13) ** 2 + (v / 0.4) ** 2); inn = (np.abs(x) < 0.41) & (np.abs(z) < 0.27); c = mixc(tint(0x5c666e, g, 7, 0.1), 0x8a4420, smooth(0.1, 0.45, nz(g, 4, 5, 2)) * 0.75); return mixc(c, 0xc8d4dc, (inn & (d < 1) & (n[:, 1] > 0.5)) * 0.9)
    put(b, MM, f, edge=0xd8e4ec)
    for x in np.linspace(-0.45, 0.45, 7): [ball((x, 0.062, s * 0.31), (0.026, 0.02, 0.026), 0x9aa6b0, MS, n=6, edge=0xffffff) for s in (-1, 1)]
    for z in (-0.155, 0.0, 0.155): [ball((s * 0.45, 0.062, z), (0.026, 0.02, 0.026), 0x9aa6b0, MS, n=6, edge=0xffffff) for s in (-1, 1)]
    [bx((s * 0.0, 0.075, 0.0), (0.0, 0.0, 0.0), 0, MM) for s in ()]; tu([(-0.12, 0.05, 0), (-0.1, 0.12, 0), (0.1, 0.12, 0), (0.12, 0.05, 0)], 0.018, 0xe0a020, MP, segs=8, edge=0xfff0a0); done('steel_plate', 0.42)
def steel_frame():
    go()                                                            # square tube, welded at its corners, a brace across, gussets
    Q = lambda s: rusty(0x4a6070, s, 0.45); W, H = 0.46, 0.32
    for s in (-1, 1): bx((0, 0.035, s * H), (2 * W + 0.07, 0.07, 0.07), Q(2 + s), MM, b=0.008, edge=0xb8d0e0, d=0.05); bx((s * W, 0.035, 0), (0.07, 0.07, 2 * H), Q(5 + s), MM, b=0.008, edge=0xb8d0e0, d=0.05)
    a = math.atan2(2 * H, 2 * W); bx((0, 0.035, 0), (2 * math.hypot(W, H) - 0.09, 0.05, 0.05), Q(9), MM, m=RY(a), b=0.008, edge=0xb8d0e0, d=0.05)
    for sx in (-1, 1):
        for sz in (-1, 1): ex([(0, 0), (0.17, 0), (0, 0.17)] if True else [], 0.018, Q(11), MM, M(T(sx * (W - 0.03), 0.07, sz * (H - 0.03)), S(-sx, 1, -sz)), edge=0xd8e8f0); recalc(F.P['main'][-1]); [ball((sx * (W - 0.035 - 0.02 * j), 0.074, sz * (H - 0.036)), 0.013, 0xd8b088 if j % 2 else 0xa8b8c4, MS, n=5) for j in range(5)]; cy((sx * (W - 0.075), 0.092, sz * (H - 0.075)), 0.02, 0.016, STEEL, MS, segs=6, edge=0xffffff)
    ball((0, 0.06, 0), (0.04, 0.02, 0.05), 0xc89868, MS, n=6); done('steel_frame', 0.46)
def hinge():
    go()                                                            # a gate hinge: two long black straps, half open, brass in the barrel
    st = [(0.0, -0.13), (0.14, -0.13), (0.3, -0.065), (0.52, -0.055), (0.58, -0.09), (0.66, 0.0), (0.58, 0.09), (0.52, 0.055), (0.3, 0.065), (0.14, 0.13), (0.0, 0.13)]
    for s, a in ((1, 0.0), (-1, 0.95)):
        k = mark(); ex(st[::-1], 0.03, lambda g, n: mixc(tint(0x3a3f48, g, 9, 0.12), 0x8a5430, smooth(0.15, 0.45, nz(g, 7, 3)) * 0.6), MM, edge=0xc0ccd8, d=0.04)
        for x, z in ((0.1, -0.07), (0.1, 0.07), (0.33, 0.0), (0.5, 0.0)): cy((x, 0.034, z), 0.026, 0.014, BRASS, MS, segs=10, edge=0xfff0b0); bx((x, 0.043, z), (0.038, 0.006, 0.008), 0x4a3010, MM, b=0.001)
        since(k, M(T(0, 0.045, 0), S(s, 1, 1) if s > 0 else M(RY(math.pi)), RZ(a)))
    for i in range(5): cy((0, 0.055, -0.104 + i * 0.052), 0.05, 0.048, (0x4a505a, 0x343840)[i % 2], MM, axis='z', segs=14, edge=0xc0ccd8)
    [ball((0, 0.055, s * 0.145), 0.036, BRASS, MS, n=8, edge=0xfff0b0) for s in (-1, 1)]; done('hinge', 0.2)
def gear():
    go()                                                            # cut steel: square teeth, five lightening holes, a bronze bush
    def ring(r_, n_=10): return [(math.cos(i / n_ * math.tau) * r_, math.sin(i / n_ * math.tau) * r_) for i in range(n_)]
    N = 14; pts = []
    for i in range(N): a = i / N * math.tau; pts += [(math.cos(a + d) * r, math.sin(a + d) * r) for d, r in ((-0.14, 0.4), (-0.085, 0.5), (0.085, 0.5), (0.14, 0.4))]
    ob = extrude('g', pts[::-1], 0.13, None, bevel=0.01); dense(ob, 0.032)
    def f(g, n):
        r = np.hypot(g[:, 0], g[:, 2]); a = np.arctan2(g[:, 2], g[:, 0]); c = mixc(tint(0x7a8690, g, 6, 0.08), 0xd0dce4, (np.abs(np.sin(r * 120)) > 0.92) * 0.4); c = mixc(c, 0x9a5a28, smooth(0.15, 0.4, nz(g, 7, 3)) * 0.5); return c
    g = get_co(ob); r = np.hypot(g[:, 0], g[:, 2]); g[:, 1] = np.where((r > 0.17) & (r < 0.34), 0.065 + (g[:, 1] - 0.065) * 0.55, g[:, 1]); set_co(ob, g); recalc(ob); put(ob, MM, f, edge=0xf0f8ff)
    for i in range(5): a = i / 5 * math.tau + 0.3; cy((math.cos(a) * 0.255, 0.105, math.sin(a) * 0.255), 0.055, 0.012, 0x14161a, MM, segs=14); to((math.cos(a) * 0.255, 0.108, math.sin(a) * 0.255), 0.057, 0.01, 0xc8d4dc, MS, nu=16, nv=4)
    vessel([(0.15, 0.03), (0.155, 0.04), (0.15, 0.19)], 0.06, 0xd08a34, 0x9a5a1c, rim=0xf0b860, mat=MS, edge=0xffe8b0); cy((0, 0.17, 0), 0.085, 0.02, 0x101214, MM, segs=18); bx((0.09, 0.182, 0), (0.05, 0.014, 0.04), 0x101214, MM, b=0.002); done('gear', 0.17)
def incubator():
    go()                                                            # a hatched box with a glass lid: four eggs in straw under a warm bulb
    W, D, H = 0.86, 0.6, 0.3
    for i in range(2): y = 0.08 + i * 0.14; [bx((0, y, s * D / 2), (W, 0.13, 0.04), wood(PINE, i + s), MW, b=0.008, edge=0xffe0a8, d=0.06) for s in (-1, 1)]; [bx((s * W / 2, y, 0), (0.04, 0.13, D), wood(PINE, i + 5 + s, 2), MW, b=0.008, edge=0xffe0a8, d=0.06) for s in (-1, 1)]
    bx((0, 0.03, 0), (W, 0.04, D), wood(DARKW, 2), MW); mound((0, 0.16, 0), 0.4, 0.07, [0xd8a83c, 0xf0d070], 3, 12, 0.06); xform(F.P['main'][-1], S(1, 1, 0.66)); rnd = random.Random(3)
    for i in range(34): a = rnd.uniform(0, 6.28); x, z = rnd.uniform(-0.35, 0.35), rnd.uniform(-0.22, 0.22); tu([(x, 0.22, z), (x + math.cos(a) * 0.06, 0.255, z + math.sin(a) * 0.05), (x + math.cos(a) * 0.13, 0.225, z + math.sin(a) * 0.1)], 0.007, (0xf0d070, 0xd8a83c, 0xfff0a0)[i % 3], MC, segs=4)
    for i, (x, z, c) in enumerate(((-0.2, 0.07, 0xf4e8d4), (-0.02, 0.1, 0xb8d8d0), (-0.12, -0.1, 0xe0b48c), (0.12, -0.04, 0xf4e8d4))): ball((0, 0, 0), (0.095, 0.073, 0.073), lambda g, n, c=c: mixc(tint(c, g, 9, 0.05), 0x8a5a3a, (nz(g, 34, 4) > 0.4) * 0.7), MP, m=M(T(x, 0.28, z), RY(i * 1.1), RZ(0.25)), n=11, edge=0xffffff)
    k = mark(); [bx((0, 0, s * 0.3), (0.9, 0.04, 0.05), wood(OAK, 3 + s), MW, b=0.006, edge=0xf0c888, d=0.06) for s in (-1, 1)]; [bx((s * 0.425, 0, 0), (0.05, 0.04, 0.6), wood(OAK, 6 + s, 2), MW, b=0.006, edge=0xf0c888, d=0.06) for s in (-1, 1)]; bx((0, 0, 0), (0.8, 0.014, 0.55), lambda g, n: mixc(tint(0x8ab8b8, g, 4, 0.08), 0xf0ffff, (np.abs(((g[:, 0] * 1.8 + g[:, 2] * 2.4) % 1) - 0.5) < 0.1) * 0.8), MS, b=0.003, d=0.03); ball((0, 0.05, 0.3), 0.03, BRASS, MS, n=7); since(k, M(T(0, 0.3, -0.31), RX(-1.05), T(0, 0.0, 0.3)))
    cy((0.31, 0.32, 0.1), 0.03, 0.05, BRASS, MS, segs=10); ball((0.31, 0.38, 0.1), 0.055, 0xffc848, MP, n=9, edge=0xfff8d0); bx((0.445, 0.17, 0.12), (0.02, 0.18, 0.1), 0xf0ece0, MP, b=0.004, edge=0xffffff); cy((0.46, 0.17, 0.12), 0.01, 0.13, 0xd83020, MP, segs=6); [cy((0.1 * i - 0.15, 0.15, 0.322), 0.022, 0.01, 0x1a120c, MM, axis='z', segs=10) for i in range(4)]; tu([(-0.44, 0.1, -0.2), (-0.52, 0.03, -0.1), (-0.5, 0.02, 0.15), (-0.58, 0.02, 0.3)], 0.016, 0x24262c, MP, segs=6); done('incubator', 0.38)
def rain_collector_kit():
    go()                                                            # blue sheeting lashed to its poles, a funnel, a barrel tap, cord
    TP = 0x2f78b8; pts = [(-0.42, 0.13), (-0.42, -0.13), (0.42, -0.13), (0.42, 0.13)]
    for i in range(3): o = slab('t', 0.4 - 0.012 * i, 0.19 - 0.008 * i, 0.065, r=0.03, sq=6, y0=0.1 + i * 0.058, step=0.03); displace(o, lambda g, n: 0.01 * nz(g, 7, i)); put(o, MP, lambda g, n: mixc(tint(TP, g, 8, 0.08), 0x9ad0f0, (nz(g * np.array([1, 0.3, 1]), 9, 6 + i) > 0.32) * 0.6), edge=0xc8ecff)
    for j, z in enumerate((-0.2, -0.07, 0.07, 0.2)): cy((0.01 * j, 0.045, z), 0.036, 1.0, wood((OAK, PINE)[j % 2], j), MW, axis='x', segs=10, edge=0xf4d098)
    for x in (-0.36, 0.36): [cy((x, 0.277, z), 0.026, 0.012, BRASS, MS, segs=10, edge=0xfff0b0) for z in (-0.13, 0.13)]
    for x in (-0.24, 0.24): rope([(x, 0.0, 0.0), (x, 0.02, 0.23), (x, 0.17, 0.235), (x, 0.29, 0.12), (x, 0.3, -0.12), (x, 0.17, -0.235), (x, 0.02, -0.23), (x, 0.0, 0.0)], 0.017, 0xe8d8a8, 0xa88a50, n=54)
    k = mark(); vessel([(0.03, 0.0), (0.032, 0.09), (0.15, 0.2), (0.16, 0.23)], 0.014, 0xe0a820, 0xf8d060, rim=0xfff0a0, edge=0xfff0a0); since(k, M(T(-0.02, 0.36, 0.0), RX(1.9), RZ(0.3), T(0, -0.02, 0))); 
    k = mark(); cy((0, 0, 0), 0.04, 0.14, BRASS, MS, axis='z', segs=12, edge=0xfff0b0); tu([(0, 0, 0.06), (0, -0.01, 0.12), (0, -0.07, 0.14)], 0.032, BRASS, MS, edge=0xfff0b0); cy((0, 0.05, 0.02), 0.014, 0.08, BRASS, MS, segs=8); bx((0, 0.09, 0.02), (0.13, 0.022, 0.03), 0xc83a24, MP, b=0.008, edge=0xffc0a0); since(k, M(T(0.44, 0.33, -0.02), RY(1.2))) if False else since(k, M(T(0.36, 0.33, 0.02), RY(0.8))); done('rain_collector_kit', 0.55)
def mite_spray():
    go()                                                            # a trigger bottle of green soap, the pest struck off its label
    la(res([(0, 0), (0.17, 0), (0.185, 0.03), (0.185, 0.3), (0.16, 0.38), (0.07, 0.47), (0.06, 0.53), (0, 0.53)], 0.022), lambda g, n: label(mixc(glass(0x6ab84a, g, n, 0.5), 0xe8f8d8, smooth(0.33, 0.36, g[:, 1]) * 0.6), g, 0.06, 0.29, 0.95, 0xf4ecd4, lambda u, v: [(((u / 0.3) ** 2 + (v / 0.42) ** 2 < 1), 0x3a1a14), ((np.abs(np.abs(u) - 0.42) < 0.13) & (np.abs(np.abs(v * 3) % 1 - 0.5) < 0.2) & (np.abs(v) < 0.5), 0x3a1a14), ((np.abs(u * 0.8 - v) < 0.13) & (u * u + v * v < 0.75), 0xd83020)], edge=0x2f7a34), MP, segs=26, edge=0xf0ffe0)
    cy((0, 0.555, 0), 0.075, 0.07, 0xe8602c, MP, segs=18, edge=0xffd0b0); bx((-0.02, 0.65, 0), (0.24, 0.12, 0.1), 0xe8602c, MP, b=0.025, edge=0xffd0b0, d=0.04); bx((0.13, 0.68, 0), (0.1, 0.06, 0.07), 0xf4ecd4, MP, b=0.01, edge=0xffffff); cy((0.19, 0.68, 0), 0.03, 0.03, 0xc83a24, MP, axis='x', segs=10); tu([(0.07, 0.62, 0), (0.13, 0.55, 0), (0.1, 0.45, 0), (0.13, 0.41, 0)], 0.022, 0xf4ecd4, MP, segs=6, edge=0xffffff); tu([(0, 0.5, 0), (0.01, 0.3, 0.02), (-0.02, 0.05, 0.0)], 0.012, 0xe8f0e0, MP, segs=5)
    [ball((0.28 + 0.05 * i, 0.68 + 0.03 * math.sin(i * 2.2), 0.03 * math.cos(i * 3.1)), 0.013, 0xb8f0d8, MP, n=5) for i in range(4)]; done('mite_spray', 0.2)
def burn_gel():
    go()                                                            # a squeezed tube, rolled from its end, a curl of cool gel
    def fn(u, v): a = v * math.tau; k = smooth(0.0, 0.75, u); w = 0.17 * (1 - k) + 0.105 * k; h = 0.018 * (1 - k) + 0.1 * k; return (-0.42 + 0.68 * u, 0.115 + math.sin(a) * h * (1 + 0.08 * math.sin(u * 17)), math.cos(a) * w)
    def f(g, n, u, v):
        c = tint(0xe8ece4, g, 9, 0.05); t = g[:, 1] > 0.115; c = mixc(c, 0x2a8aa8, ((u > 0.72) | (np.abs(u - 0.14) < 0.03)) * 0.95); x, z = (u - 0.45) * 0.68, g[:, 2]; fl = (np.hypot(x * 0.9 + 0.02, z) < 0.075) | ((np.abs(z) < 0.075 * (1 - np.clip((x + 0.0) / 0.12, 0, 1))) & (x > 0) & (x < 0.12)); return mixc(mixc(c, 0xe8702c, (t & fl) * 0.95), 0xf8d850, (t & (np.hypot(x * 0.9 + 0.03, z) < 0.035)) * 0.95)
    sheet(fn, 40, 34, f, 0.006, MP, edge=0xffffff); [cy((-0.42 - 0.012 * i, 0.115 + 0.025 * (i % 2), 0), 0.026, 0.34, 0xd8dcd4, MP, axis='z', segs=8, edge=0xffffff) for i in range(2)]; cy((0.29, 0.115, 0), 0.05, 0.07, 0xd8dcd4, MP, axis='x', segs=14); cy((0.345, 0.115, 0), 0.028, 0.05, 0xf0f4ec, MP, axis='x', segs=12, edge=0xffffff)
    tu([(0.37, 0.115, 0), (0.44, 0.07, 0.02), (0.43, 0.03, 0.12), (0.34, 0.035, 0.16), (0.32, 0.05, 0.08), (0.39, 0.07, 0.09)], 0.036, 0x5ad8d0, MP, segs=8, edge=0xe0ffff); k = mark(); la(res([(0, 0), (0.075, 0), (0.075, 0.05), (0.055, 0.12), (0, 0.12)]), 0x2a8aa8, MP, segs=14, edge=0xb0e8f8); since(k, T(0.1, 0, 0.27)); done('burn_gel', 0.17)
def lint_boll():
    go()                                                            # one great boll, burst from its husk
    tu([(0.5, 0.05, 0.05), (0.33, 0.1, 0.03), (0.18, 0.16, 0)], 0.026, 0x7a5430, MW, segs=7, edge=0xc89a68)
    for i in range(5): a = i / 5 * math.tau; k = mark(); hs = sheet(lambda u, v: (-0.32 * u - 0.05 * math.sin(u * 3), 0.16 * math.sin(u * 2.2) - 0.02 + 0.03 * abs(2 * v - 1), (v - 0.5) * 0.24 * math.sin(math.pi * (0.12 + 0.88 * u) ** 0.8)), 10, 8, lambda g, n, u, v: mixc(tint(0x8a5a34, g, 12, 0.16), 0xd8b078, (np.abs(v - 0.5) < 0.09) * 0.7), 0.018, edge=0xe8c090); since(k, M(T(0.17, 0.2, 0), RX(a), T(0, 0.0, 0)))
    for i, (x, y, z, r) in enumerate(((-0.1, 0.24, 0.0, 0.16), (-0.02, 0.32, 0.09, 0.13), (-0.02, 0.3, -0.12, 0.135), (-0.06, 0.14, 0.12, 0.125), (-0.06, 0.14, -0.1, 0.12), (-0.2, 0.26, 0.09, 0.09), (-0.2, 0.2, -0.07, 0.1))): o = ellipsoid('c', (x, y, z), (r, r, r), None, 10); displace(o, lambda g, n: 0.03 * nz(g, 10, i, 2)); put(o, MC, lambda g, n: mixc(tint(0xfffdf4, g, 10, 0.04), 0xdcd8c8, smooth(0.1, 0.5, nz(g, 9, i + 3)) * 0.6), edge=0xffffff, lo=0.9, hi=0.2)
    [ball((x, y, z), (0.026, 0.02, 0.02), 0x3a2416, MC, n=6) for x, y, z in ((-0.24, 0.3, 0.02), (-0.12, 0.4, 0.02), (-0.16, 0.14, 0.17))]; tu([(-0.2, 0.2, 0.1), (-0.34, 0.14, 0.17), (-0.38, 0.05, 0.12)], 0.014, 0xf4f2e8, MC, segs=5); done('lint_boll', 0.17)
def grub_silk():
    go()                                                            # a twisted skein, gold as lamplight, and the cocoon it came off
    n_ = 9
    for i in range(n_): a0 = i / n_ * math.tau; pts = [(-0.4 + 0.8 * t, 0.12 + math.sin(a0 + t * 7) * (0.075 + 0.03 * math.cos(t * math.tau)), math.cos(a0 + t * 7) * (0.095 + 0.04 * math.cos(t * math.tau))) for t in np.linspace(0, 1, 14)]; tu(pts, 0.042, lambda g, n, i=i: mixc(tint((0xe8c868, 0xd8b04c, 0xf4dc90)[i % 3], g * np.array([0.3, 1, 1]), 40, 0.24), 0xffffff, 0.12 * np.ones(len(g))), MC, segs=7, edge=0xfff8d8)
    [to((s * 0.44, 0.12, 0), 0.07, 0.036, 0xe8c868, MC, m=RX(math.pi / 2) if s > 0 else RX(math.pi / 2), nu=16, nv=6, edge=0xfff8d8) for s in (-1, 1)]; cy((0, 0.12, 0), 0.155, 0.1, 0x7a3a5a, MC, axis='x', segs=18, edge=0xe8a8c8)
    k = mark(); co = ellipsoid('c', (0, 0.1, 0), (0.17, 0.1, 0.1), None, 14); displace(co, lambda g, n: 0.008 * nz(g, 22, 3)); put(co, MC, lambda g, n: mixc(tint(0xf4e8c0, g, 16, 0.1), 0xc8a860, (np.abs(np.sin(g[:, 0] * 46 + 4 * nz(g, 9, 2))) < 0.22) * 0.6), edge=0xffffff); since(k, M(T(0.18, 0, 0.31), RY(0.4))); tu([(0.05, 0.08, 0.25), (-0.1, 0.02, 0.32), (-0.24, 0.02, 0.26), (-0.3, 0.05, 0.15)], 0.009, 0xf8e8b0, MC, segs=4); done('grub_silk', 0.2)
def wild_greens():
    go()                                                            # a picked bunch: toothed leaves, a clover, one yellow flower, a rubber band
    rnd = random.Random(4)
    for i in range(13):
        a = (i - 6) * 0.115; L = rnd.uniform(0.58, 0.8); c = (0x4f9a34, 0x6ab840, 0x3a7a2c, 0x86c850)[i % 4]; up = 0.03 + 0.02 * (i % 4); k = mark()
        sheet(lambda u, v: (L * u, up + 0.16 * math.sin(u * 2.4) * (0.6 + 0.1 * (i % 3)) + 0.03 * abs(2 * v - 1), (v - 0.5) * 2 * (0.012 + 0.075 * math.sin(math.pi * min(1, max(0, u - 0.18) / 0.82)) * (0.62 + 0.38 * abs(math.sin(u * 17))))), 22, 7, lambda g, n, u, v, c=c: mixc(tint(c, g, 12, 0.14), 0xd0f098, (np.abs(v - 0.5) < 0.1) * 0.8), 0.012, edge=0xd8f8a0); since(k, M(T(-0.36, 0.0, 0), RY(a)))
    for z in (-0.02, 0.02): tu([(-0.5, 0.05, z * 2), (-0.36, 0.05, z)], 0.02, 0xa8c878, MC, segs=6)
    [cy((-0.5 + 0.0 * i, 0.03 + 0.022 * (i % 3), -0.05 + 0.02 * i), 0.014, 0.24, (0xc8d8a0, 0x9ab86a)[i % 2], MC, axis='x', segs=6) for i in range(6)]; [to((-0.36 + 0.02 * i, 0.065, 0), 0.075, 0.012, 0x3a78c0, MC, m=RZ(math.pi / 2), nu=16, nv=5) for i in range(2)]
    tu([(-0.34, 0.08, 0.02), (0.0, 0.26, 0.06), (0.22, 0.3, 0.1)], 0.011, 0x9ab86a, MC, segs=5); k = mark(); [leaf(0.075, 0.022, (0xf8d020, 0xffe860)[i % 2], M(RY(i / 12 * math.tau), RX(-0.35 - 0.3 * (i % 2)))) for i in range(12)]; ball((0, 0.02, 0), 0.028, 0xe89018, MC, n=6); since(k, M(T(0.23, 0.31, 0.1), RZ(-0.5))); done('wild_greens', 0.24)
def timer():
    go()                                                            # an enamel kitchen timer: a domed red body, the dial leant back, a chrome knob
    R_ = 0xc83028; la(res([(0, 0), (0.3, 0), (0.36, 0.04), (0.37, 0.14), (0.3, 0.24), (0, 0.26)], 0.03), R_, MP, segs=30, edge=0xffb0a0); k = mark()
    la(res([(0, 0), (0.34, 0), (0.36, 0.03), (0.35, 0.09), (0.32, 0.11), (0, 0.11)], 0.018), lambda g, n: np.where((np.hypot(g[:, 0], g[:, 2]) > 0.315)[:, None], C(0xd8e0e4, len(g)), mixc(mixc(tint(0xf4eedc, g, 9, 0.04), 0x20242c, ((np.abs(((np.arctan2(g[:, 0], -g[:, 2]) / math.tau * 12) % 1) - 0.5) > 0.44) & (np.hypot(g[:, 0], g[:, 2]) > 0.22)) * 0.95), 0xd83020, ((np.arctan2(g[:, 0], -g[:, 2]) > 0) & (np.arctan2(g[:, 0], -g[:, 2]) < 1.3) & (np.hypot(g[:, 0], g[:, 2]) < 0.2)) * 0.9)), MP, segs=40, edge=0xffffff)
    cy((0, 0.14, 0), 0.085, 0.07, STEEL, MS, segs=16, edge=0xffffff); [bx((math.cos(i / 10 * math.tau) * 0.085, 0.14, math.sin(i / 10 * math.tau) * 0.085), (0.018, 0.06, 0.018), 0x9aa4ac, MS, b=0.004) for i in range(10)]; bx((0.03, 0.18, -0.08), (0.03, 0.02, 0.16), 0xd83020, MP, m=RY(0.0), b=0.006, edge=0xffc0b0); since(k, M(T(0, 0.22, 0.02), RX(0.55))); [ball((math.cos(a) * 0.28, 0.0, math.sin(a) * 0.28), 0.045, 0x24262c, MC, n=6) for a in (0.5, 2.6, 4.7)]; la(res([(0, 0), (0.1, 0.0), (0.09, 0.06), (0, 0.09)]), STEEL, MS, M(T(0, 0.38, -0.3), RX(-0.6)), segs=16, edge=0xffffff); done('timer', 0.13)
def build(key): globals()[{'rope': 'rope_'}.get(key, key)]()
