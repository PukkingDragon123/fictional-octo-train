"""The electronics bench's crafted things (round 43, second pass)."""
from fam_craft import *
def go(): begin(globals())
def pcb(c, sx, sz, m=None, seed=0, col=0x2f8a4a, chips=4):
    """a circuit board: tracks, pads, a few parts standing on it"""
    k = mark(); b = box('b', (0, 0, 0), (sx, 0.03, sz), bevel=0.004); dense(b, 0.02); rnd = random.Random(seed)
    tr = [(rnd.uniform(-sx / 2, sx / 2), rnd.uniform(-sz / 2, sz / 2), rnd.random() < 0.5) for _ in range(7)]
    def f(g, n):
        c_ = tint(col, g, 14, 0.12); t = np.zeros(len(g), bool)
        for x, z, h in tr: t |= (np.abs(g[:, 2] - z) < 0.012) & (g[:, 0] > x - 0.2) & (g[:, 0] < x + 0.15) if h else (np.abs(g[:, 0] - x) < 0.012) & (g[:, 2] > z - 0.15) & (g[:, 2] < z + 0.2)
        return np.where((t & (np.abs(n[:, 1]) > 0.5))[:, None], C(0xe0b850, len(g)), c_)
    put(b, MP, f, edge=0x8ad89a)
    for i in range(chips):
        x, z = rnd.uniform(-sx * 0.36, sx * 0.36), rnd.uniform(-sz * 0.34, sz * 0.34); t = (i + seed) % 4
        if t == 0:
            bx((x, 0.04, z), (0.14, 0.045, 0.08), 0x20242a, MP, edge=0x6a7480)
            for s in (-1, 1):
                for j in range(4): bx((x - 0.05 + j * 0.034, 0.025, z + s * 0.05), (0.014, 0.02, 0.03), 0xd8dce0, MS, b=0)
        elif t == 1: cy((x, 0.085, z), 0.045, 0.14, 0x3a5ab0, MP, edge=0xb8c8f0, segs=12); cy((x, 0.157, z), 0.038, 0.006, 0xc8d0d8, MS, segs=12)
        elif t == 2: cy((x, 0.05, z), 0.024, 0.11, 0xd8b078, MP, axis='x', segs=8); [cy((x + d, 0.05, z), 0.026, 0.014, q, MP, axis='x', segs=8) for d, q in ((-0.03, 0xb03020), (0, 0x3a2a6a), (0.03, 0xd8a020))]
        else: ball((x, 0.055, z), (0.04, 0.045, 0.025), 0xe07028, MP, n=6)
    since(k, M(T(*c), m if m is not None else np.eye(4)))

def nightlight():
    go()
    pts = []                                                        # a fat soft star of warm glass on its battery foot
    for i in range(10): a = math.pi / 2 + i * math.pi / 5; r = 0.42 if i % 2 == 0 else 0.23; pts.append((math.cos(a) * r, math.sin(a) * r))
    o = extrude('s', [(x, -y) for x, y in pts], 0.2, None, bevel=0.06, segs=3); g = get_co(o); g[:, 1] -= g[:, 1].mean(); set_co(o, g); dense(o, 0.035); xform(o, RX(math.pi / 2)); recalc(o)
    g = get_co(o); lo, hi = g[:, 1].min(), g[:, 1].max(); r_up = np.abs(g[:, 0][np.argmax(g[:, 1])]) > 0.05
    if r_up: xform(o, S(1, -1, 1)); recalc(o)
    xform(o, T(0, 0.6, 0))
    put(o, MP, lambda g, n: mixc(mixc(tint(0xffd050, g, 8, 0.06), 0xfff4b8, smooth(0.3, 0.05, np.hypot(g[:, 0], g[:, 1] - 0.6)) * 0.9), 0xf09030, smooth(0.28, 0.44, np.hypot(g[:, 0], g[:, 1] - 0.6)) * 0.55), lo=0.94, hi=0.08)
    for s in (-1, 1): ball((s * 0.09, 0.62, 0.105), (0.026, 0.035, 0.012), 0x6a3a18, MP, n=5)          # two sleepy eyes and a smile
    tu([(-0.06, 0.545, 0.108), (0, 0.52, 0.112), (0.06, 0.545, 0.108)], 0.011, 0x6a3a18, MP, segs=5)
    b = slathe('b', 0.24, 0.17, [(0.4, 0, 0), (0.95, 0, 0), (1, 0, 0.03), (1, 0, 0.12), (0.94, 0, 0.17), (0.7, 0, 0.2), (0.3, 0, 0.21)], 3, 40); dense(b, 0.04); put(b, MP, 0x5a86c8, edge=0xc8dcf8)
    cy((0, 0.23, 0), 0.05, 0.08, 0xe8e4d8, MP, segs=14); cy((0.12, 0.1, 0.165), 0.03, 0.03, 0xf0ece0, MP, axis='z', segs=12, edge=0xffffff); cy((-0.09, 0.08, 0.158), 0.034, 0.14, 0x2a2c30, MP, axis='x', segs=10); cy((-0.145, 0.08, 0.158), 0.034, 0.04, 0xc88a3a, MS, axis='x', segs=10)
    done('nightlight', 0.095)

def power_bank():
    go()                                                            # four cells taped together, a charge board on top
    for i in range(4):
        x = -0.27 + i * 0.18; c = (0x3a78c0, 0xd84a30, 0x3a78c0, 0x4a9a4a)[i]
        o = cyl('c', (x, 0.1, 0), 0.088, 0.74, 20, axis='z', bevel=0.012); dense(o, 0.05); put(o, MP, lambda g, n, c=c: np.where((np.abs(n[:, 2]) > 0.7)[:, None], C(0xc8d0d4, len(g)), np.where((g[:, 2] < -0.26)[:, None], C(0xf0ece0, len(g)), tint(c, g, 10, 0.12))), edge=0xe8f0f8)
        cy((x, 0.1, 0.385), 0.035, 0.03, STEEL, MS, axis='z', segs=10)
    for z in (-0.18, 0.2):
        b = box('t', (0, 0.1, z), (0.76, 0.22, 0.12), bevel=0.05, segs=3); dense(b, 0.04); put(b, MC, lambda g, n: tint(0x9aa0a4, g, 22, 0.2), edge=0xd8dce0)
    pcb((0.05, 0.225, 0.01), 0.42, 0.2, None, 5, 0x2f8a4a, 2)
    bx((0.25, 0.27, 0.01), (0.1, 0.07, 0.12), 0xc8d0d4, MS, edge=0xffffff); bx((0.302, 0.27, 0.01), (0.006, 0.03, 0.08), 0x16181c, MP, b=0)
    for i in range(4): ball((-0.12 + i * 0.05, 0.25, 0.09), 0.018, (0x70ff70, 0x70ff70, 0x70ff70, 0x3a5a3a)[i], MP, n=5)
    tu([(-0.27, 0.1, 0.4), (-0.29, 0.2, 0.47), (-0.2, 0.27, 0.3), (-0.13, 0.25, 0.05)], 0.016, 0xd83a28, MP); tu([(0.27, 0.1, 0.4), (0.32, 0.22, 0.46), (0.24, 0.26, 0.28), (0.18, 0.25, 0.09)], 0.016, 0x1c1e22, MP, edge=0x6a7078)
    done('power_bank', 0.13)

def sim_patch():
    go()                                                            # an auto-injector: a lit, wrong-coloured charge in a machined pen
    k = mark()
    def pen(x0, x1, r, col, mat, e=None, **kw): return la(res([(0, x0), (r * 0.92, x0), (r, x0 + 0.01), (r, x1 - 0.01), (r * 0.92, x1), (0, x1)], 0.03), col, mat, RZ(-math.pi / 2), segs=26, edge=e, **kw)
    pen(-0.5, -0.28, 0.115, 0x2a2e38, MP, 0x9aa4b8); 
    for i in range(5): to((-0.46 + i * 0.035, 0, 0), 0.115, 0.01, 0x4a5264, MP, m=RZ(math.pi / 2), nu=22, nv=4)
    pen(-0.28, -0.25, 0.13, 0xd8a038, MS, 0xffe8a0); pen(0.2, 0.24, 0.13, 0xd8a038, MS, 0xffe8a0)
    def glow(g, n):                                                 # square flakes of colour that should not be there
        q = (np.floor(g[:, 0] * 26) * 7 + np.floor(np.arctan2(g[:, 2], g[:, 1]) * 4) * 13) % 5
        c = np.where((q < 1)[:, None], C(0xff5ac8, len(g)), np.where((q < 2)[:, None], C(0x5affe8, len(g)), np.where((q < 3)[:, None], C(0x3a8aff, len(g)), C(0x9af4ff, len(g))))); return mixc(c, 0xffffff, smooth(0.2, 0.05, np.abs(np.arctan2(g[:, 2], g[:, 1]) - 0.7)) * 0.8)
    o = pen(-0.25, 0.2, 0.09, glow, MP, None, lo=0.95, hi=0.08)
    for a in (0.4, 2.5, 4.6): cy((-0.025, math.cos(a) * 0.105, math.sin(a) * 0.105), 0.013, 0.46, 0xb8c0c8, MS, axis='x', segs=6)
    pen(0.24, 0.34, 0.105, 0x2a2e38, MP, 0x9aa4b8); la(res([(0.105, 0.34), (0.06, 0.42), (0.045, 0.45), (0, 0.45)], 0.02), 0xc83a5a, MP, RZ(-math.pi / 2), segs=22, edge=0xffa0b8); cy((0.5, 0, 0), 0.01, 0.12, 0xe8f0f4, MS, axis='x', segs=6)
    pen(-0.6, -0.5, 0.06, 0xc83a5a, MP, 0xffa0b8); bx((-0.38, 0.115, 0), (0.09, 0.02, 0.05), 0x5affe8, MP); since(k, T(0, 0.13, 0))
    done('sim_patch', 0.155)

def wiring_harness():
    go()
    rnd = random.Random(3); cols = (0xd83a28, 0xe8b820, 0x2f6ad0, 0x3a9a48, 0xf0ece0, 0x2a2c30, 0xe07020)
    trunk = lambda t: (-0.34 + 0.66 * t, 0.06, 0.06 * math.sin(t * 5))
    for i, c in enumerate(cols):
        a = i * 0.9; off = (0.035 * math.cos(a), 0.035 * math.sin(a)); pts = [(p[0], p[1] + off[0] * math.cos(j) - off[1] * math.sin(j) * 0.6, p[2] + off[1] * math.cos(j) + off[0] * math.sin(j)) for j, p in ((j, trunk(j / 5)) for j in range(6))]
        z = -0.21 + i * 0.07; end = [(0.4, 0.05, z * 0.7), (0.5, 0.04, z)]; st = [(-0.52, 0.05, -z * 0.7 + 0.02)]
        tu(st + pts + end, 0.021, c, MP, segs=6, edge=0xffffff if i == 5 else None); cy((0.52, 0.04, z), 0.028, 0.07, (0xd8a038, STEEL)[i % 2], MS, axis='x', segs=8, edge=0xffffff); to((0.575, 0.04, z), 0.026, 0.011, (0xd8a038, STEEL)[i % 2], MS, nu=12, nv=4)
    for t in (0.12, 0.36, 0.62, 0.86): p = trunk(t); to(p, 0.075, 0.016, 0x1c1e22, MP, m=RZ(math.pi / 2), nu=14, nv=5); bx((p[0], p[1] + 0.085, p[2]), (0.04, 0.035, 0.03), 0x1c1e22, MP, edge=0x8a9098)
    bx((-0.56, 0.06, 0.02), (0.13, 0.12, 0.36), 0xf0ece0, MP, edge=0xffffff, d=0.05); bx((-0.6, 0.13, 0.02), (0.06, 0.03, 0.12), 0xe07020, MP)
    for i in range(6): bx((-0.628, 0.06, -0.12 + i * 0.056), (0.01, 0.05, 0.03), 0x2a2c30, MP, b=0)
    for i in range(12): t = 0.42 + i * 0.014; p = trunk(t); to(p, 0.066, 0.011, 0x2a2c30, MC, m=RZ(math.pi / 2), nu=12, nv=4)
    done('wiring_harness', 0.33, tpm=54, max_size=152)

def electronics_scrap():
    go()
    pcb((-0.1, 0.08, -0.05), 0.62, 0.42, M(RY(0.3), RZ(0.1)), 4, 0x2f8a4a, 6); pcb((0.25, 0.14, 0.14), 0.42, 0.3, M(RY(-0.5), RZ(0.28), RX(0.1)), 9, 0x2a62a8, 4); pcb((-0.3, 0.05, 0.22), 0.3, 0.22, M(RY(1.0), RX(-0.12)), 13, 0xb06a2c, 3)
    for i, c in enumerate((0xd83a28, 0xe8b820, 0xf0ece0, 0x2f6ad0, 0x2a2c30, 0x3a9a48)): z = i * 0.03; tu([(-0.3, 0.12, -0.18 + z), (-0.42, 0.24 + 0.01 * i, -0.2 + z), (-0.52, 0.1, -0.12 + z), (-0.5, 0.03, 0.02 + z)], 0.015, c, MP, segs=5)
    to((0.16, 0.06, -0.26), 0.1, 0.045, 0xb8682c, MS, nu=20, nv=8, edge=0xffc890); to((0.16, 0.06, -0.26), 0.055, 0.02, 0x3a3e44, MM, nu=14, nv=5)
    bx((0.42, 0.06, -0.14), (0.13, 0.1, 0.16), 0x3a3e44, MM, edge=0xb0b8c0); cy((0.42, 0.13, -0.14), 0.045, 0.06, 0xd8dce0, MS, segs=12)
    tu([(0.36, 0.05, 0.36), (0.2, 0.03, 0.4), (0.05, 0.03, 0.34), (-0.05, 0.03, 0.42)], 0.013, 0xd83a28, MP, segs=5)
    done('electronics_scrap', 0.155, poly=3400)

def wire():
    go()
    rnd = random.Random(2)
    for i in range(9):                                              # a hand-wound coil of red wire, its bare copper ends out
        a = i * 2.4; dr, dy = 0.06 * math.cos(a) * (0.5 + 0.5 * (i % 2)), 0.05 * math.sin(a) * (0.5 + 0.5 * (i % 2)); to((rnd.uniform(-0.01, 0.01), 0.1 + dy, rnd.uniform(-0.01, 0.01)), 0.34 + dr, 0.026, (0xd8341f, 0xe04a2c, 0xc02a1a)[i % 3], MP, m=M(RX(rnd.uniform(-0.05, 0.05)), RZ(rnd.uniform(-0.05, 0.05))), nu=34, nv=6, edge=0xff9a80)
    for a in (0.5, 2.6, 4.7): x, z = math.cos(a) * 0.34, math.sin(a) * 0.34; to((x, 0.1, z), 0.105, 0.02, 0x2a2c30, MP, m=M(RY(-a), RX(math.pi / 2)), nu=16, nv=5, edge=0x8a9098)
    tu([(0.3, 0.12, 0.2), (0.4, 0.06, 0.34), (0.5, 0.03, 0.42)], 0.026, 0xd8341f, MP); tu([(0.5, 0.03, 0.42), (0.6, 0.025, 0.44)], 0.014, 0xe89050, MS, segs=6, edge=0xffd0a0)
    tu([(-0.3, 0.14, 0.18), (-0.36, 0.1, 0.36), (-0.24, 0.03, 0.48), (-0.12, 0.03, 0.46)], 0.026, 0xd8341f, MP); tu([(-0.12, 0.03, 0.46), (-0.02, 0.02, 0.45)], 0.014, 0xe89050, MS, segs=6, edge=0xffd0a0)
    done('wire', 0.12)

def spring():
    go()
    N = 8; pts = [(-0.46 + 0.92 * t, math.cos(t * N * math.tau) * 0.17, math.sin(t * N * math.tau) * 0.17) for t in np.linspace(0, 1, N * 16 + 1)]
    o = sweep('s', None, lambda t: ellipse(0.032, 0.032, 8), path=pts); k = mark(); put(o, MS, lambda g, n: mixc(tint(0x9aa8b4, g, 12, 0.16), 0x9a5a2c, smooth(0.25, 0.5, nz(g, 5, 4, 2)) * 0.7), edge=0xffffff)
    for x in (-0.46, 0.46): to((x, 0, 0), 0.17, 0.032, 0x9aa8b4, MS, m=RZ(math.pi / 2), nu=26, nv=8, edge=0xffffff)
    tu([(0.46, 0.17, 0), (0.54, 0.16, 0.0), (0.6, 0.08, 0.0), (0.58, -0.02, 0)], 0.03, 0x9aa8b4, MS, edge=0xffffff); since(k, T(0, 0.2, 0))
    done('spring', 0.075, poly=2600)
def build(key): globals()[key]()
