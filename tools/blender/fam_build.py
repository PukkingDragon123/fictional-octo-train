"""Round 43, building and crafting: the blueprint tray's eleven emblems (emb_*), the four crafting tables as they stand
in a camp (tbl_*), and the tools of their trade that crowd the close-up scenes (set_*). One small DSL over ikit: every
helper makes a piece, paints it and hands it over; model(key, tpm, poly) joins them by part and exports in the pixel look.
Frames: emblems about 1 unit tall, standing on y = 0; tables and set pieces in metres, y up, +z toward the unit."""
from ikit import *

P = {}          # part name -> pieces
K = 1.0         # how big the thing is: scales the grain and the wear of its materials
def start(k=1.0):
    global K, P, MW, MM, MP, MS, MC
    reset(16); K = k; P = {}
    f = 1.0 / k
    MW = material('bw', grain=(70 * f, 0.10), ao=(0.03 * k, 0.6), wear=(0.54, 0.64, 0.45), surf='wood', streak=('x', 3 * f, 110 * f, 0.26))
    MM = material('bm', grain=(120 * f, 0.10), ao=(0.03 * k, 0.55), wear=(0.54, 0.64, 0.8), surf='steel')
    MP = material('bp', grain=(80 * f, 0.08), ao=(0.03 * k, 0.6), wear=(0.545, 0.64, 0.85), surf='paint')
    MS = material('bs', grain=(150 * f, 0.03), ao=(0.03 * k, 0.4), wear=(0.54, 0.62, 0.5), surf='steel')
    MC = material('bc', grain=(140 * f, 0.16), ao=(0.03 * k, 0.6), surf='matte')

def put(ob, mat, col, part='main', edge=None, sharp=None, amt=0.2, lo=0.74, hi=0.32, seed=0):
    if callable(col): fn = lambda g, n: lit(col(g, n), n, lo, hi)
    else: fn = lambda g, n: lit(tint(col, g, 14 / K, amt, seed + len(P.get(part, []))), n, lo, hi)
    # points close enough together that the wear (read off the mesh's own sharpness) stays at the edges
    if edge is not None and tris(ob) < 700: dense(ob, 0.045 * K)
    shade(ob, sharp); paint(ob, fn, edge=edge); give(ob, mat); P.setdefault(part, []).append(ob); return ob
def bx(c, s, col, mat=None, m=None, b=0.012, part='main', edge=None, d=0, **k):
    ob = box('b', c, s, m, bevel=min(b * K, min(s) * 0.3))
    if d: dense(ob, d)
    return put(ob, mat or MP, col, part, edge, **k)
def cy(c, r, h, col, mat=None, m=None, axis='y', segs=16, r2=None, b=0.006, part='main', edge=None, **k):
    return put(cyl('c', c, r, h, segs, m, bevel=min(b * K, r * 0.25, h * 0.2), axis=axis, r2=r2), mat or MM, col, part, edge, **k)
def la(prof, col, mat=None, m=None, segs=20, part='main', edge=None, **k): return put(lathe('l', prof, segs, m), mat or MP, col, part, edge, **k)
def tu(pts, r, col, mat=None, part='main', segs=8, edge=None, **k): return put(wire('w', catmull(pts, 7 * len(pts))[0] if len(pts) > 2 else pts, r, segs), mat or MM, col, part, edge, **k)
def to(c, R, r, col, mat=None, m=None, part='main', nu=28, nv=8, edge=None, **k): return put(torus('t', R, r, nu, nv, c, m), mat or MM, col, part, edge, **k)
def ex(outline, depth, col, mat=None, m=None, b=0.012, part='main', edge=None, d=0, **k):
    ob = extrude('e', outline, depth, m, bevel=b * K)
    if d: dense(ob, d)
    return put(ob, mat or MP, col, part, edge, **k)
def ball(c, r, col, mat=None, part='main', m=None, n=10, **k): return put(ellipsoid('s', c, r if hasattr(r, '__len__') else (r, r, r), m, n), mat or MP, col, part, **k)
def riv(xs, r=0.014, col=0xb8bcc0, part='main'):
    for (x, y, z) in xs: put(ellipsoid('r', (x, y, z), (r, r, r), None, 4), MM, col, part)
def wood(col, seed=0, axis=0):
    """boards: long grain, a darker knot here and there"""
    def f(g, n):
        q = g.copy(); q[:, axis] *= 0.12
        c = tint(col, q, 26 / K, 0.34, seed)
        return mixc(c, 0x2a1408, smooth(0.45, 0.8, nz(g, 7 / K, seed + 5)) * 0.35)
    return f
def rusty(col, seed=0, amt=0.6):
    return lambda g, n: mixc(tint(col, g, 16 / K, 0.2, seed), 0x7a3a16, smooth(0.15, 0.6, nz(g, 6 / K, seed + 3)) * amt)

def model(key, tpm, poly, max_size=320, spikes=0.0, **kw):
    objs = []
    for nm, l in P.items():
        o = join(l, nm) if len(l) > 1 else l[0]
        o.name = nm; o.data.name = nm; objs.append(o)
    finish_pixel(objs, key, tpm=tpm, poly=poly, max_size=max_size, spikes=spikes, **kw)

OAK, PINE, DARKW = 0xb0713a, 0xd39a55, 0x6e4020
STEEL, IRON, BRASS = 0xa8b0b8, 0x4a5058, 0xd8a038
ENAM, TEAL, RED, YEL, GREEN = 0xe8e4d4, 0x2f8a86, 0xc03a24, 0xe8b02c, 0x4c8a3a

# =============================================================================================== the emblems
def emb_walls():
    start(1)
    for i in range(3): bx((-0.33, 0.16 + i * 0.3, 0), (0.62, 0.27, 0.1), wood(PINE, i), MW, b=0.02, edge=0xf0c888, d=0.06)
    for x in (-0.62, 0.0): bx((x, 0.5, 0), (0.1, 1.02, 0.16), wood(DARKW, 7, 1), MW, b=0.02, d=0.08)
    riv([(x, 0.16 + i * 0.3 + dy, 0.06) for i in range(3) for x in (-0.52, -0.1) for dy in (-0.07, 0.07)], 0.018)
    bx((0.6, 0.5, 0), (0.1, 1.02, 0.16), wood(DARKW, 9, 1), MW, b=0.02, d=0.08)
    bx((0.0, 1.05, 0), (1.42, 0.11, 0.2), wood(DARKW, 11), MW, b=0.02, d=0.08)
    m = M(T(0.06, 0, 0.02), RY(-0.75))
    bx((0.25, 0.49, 0), (0.5, 0.94, 0.07), TEAL, MP, m=None, b=0.012, part='door', edge=0xbfe0d8)
    for y in (0.27, 0.72): bx((0.25, y, 0.035), (0.34, 0.32, 0.03), 0x25706c, MP, part='door', edge=0xbfe0d8)
    ball((0.43, 0.48, 0.08), 0.045, BRASS, MS, 'door'); 
    for y in (0.2, 0.8): cy((0.0, y, 0.03), 0.025, 0.12, BRASS, MS, part='door')
    for o in P['door']: xform(o, m)
    P['main'] += P.pop('door')
    model('emb_walls', 54, 2200, 256)
def emb_floors():
    start(1)
    for i in range(4):
        h = 0.2 * (i + 1); x = -0.52 + i * 0.35
        bx((x, h / 2 - 0.02, 0), (0.34, h - 0.03, 0.72), wood(DARKW, i, 2), MW, b=0.01, d=0.09)
        bx((x - 0.02, h, 0), (0.4, 0.06, 0.8), wood(PINE, i + 4, 2), MW, b=0.02, edge=0xf6d49a, d=0.08)
        bx((x - 0.02, h + 0.034, 0), (0.39, 0.012, 0.42), 0xb83028, MC, b=0.004)
        for z in (-0.19, 0.19): bx((x - 0.02, h + 0.042, z), (0.385, 0.006, 0.025), BRASS, MC, b=0.001)
        cy((x + 0.14, h + 0.05, 0), 0.016, 0.52, BRASS, MS, axis='z')
    model('emb_floors', 54, 2200, 256)
def emb_power():
    start(1)
    bx((0, 0.06, 0), (0.86, 0.12, 0.46), rusty(IRON, 1, .4), MM, b=0.03, edge=0xa0a8b0)
    riv([(x, 0.125, z) for x in (-0.36, 0.36) for z in (-0.16, 0.16)], 0.025)
    for s in (-1, 1):
        la([(0, 0.1), (0.14, 0.1), (0.15, 0.16), (0.09, 0.19), (0.13, 0.23), (0.14, 0.27), (0.08, 0.3), (0.12, 0.34), (0.125, 0.38), (0.06, 0.42), (0, 0.42)], 0xf0ece0, MP, T(s * 0.3, 0, 0), edge=0xffffff)
        cy((s * 0.3, 0.47, 0), 0.045, 0.12, 0xc86a2c, MS)
        for i in range(5): to((s * 0.3, 0.44 + i * 0.022, 0), 0.055, 0.013, 0xd8783a, MS, nu=16, nv=6)
    z = [(0.04, 1.2), (-0.27, 0.58), (-0.05, 0.58), (-0.17, 0.13), (0.31, 0.78), (0.08, 0.78), (0.27, 1.2)]
    ex([(x, -y) for x, y in z][::-1], 0.15, lambda g, n: mixc(tint(0xffc824, g, 8, 0.12), 0xf07a10, smooth(0.7, 0.1, g[:, 1]) * 0.6), MP, M(T(0, 0, -0.075), RX(math.pi / 2)), b=0.025, part='glow', edge=0xfff4b0, d=0.06)
    for o in P['glow']:
        g = get_co(o)
        if g[:, 1].min() < 0: xform(o, S(1, -1, 1)); recalc(o)
    model('emb_power', 54, 3000, 256)
def emb_light():
    start(1)
    la([(0, 0.36), (0.11, 0.37), (0.13, 0.46), (0.22, 0.58), (0.27, 0.72), (0.24, 0.88), (0.13, 0.99), (0, 1.03)], lambda g, n: mixc(tint(0xffe28a, g, 9, 0.05), 0xffa030, smooth(0.66, 0.36, g[:, 1]) * 0.7), MP, part='glow', segs=24)
    la([(0, 0.0), (0.05, 0.0), (0.09, 0.05), (0.13, 0.08), (0.13, 0.13), (0.15, 0.15), (0.13, 0.18), (0.15, 0.205), (0.13, 0.235), (0.15, 0.26), (0.13, 0.29), (0.15, 0.315), (0.14, 0.36), (0.12, 0.39), (0, 0.39)], BRASS, MS, segs=24, edge=0xffe0a0)
    to((0, 0.42, 0), 0.24, 0.03, IRON, MM, edge=0xb0b8c0); to((0, 0.72, 0), 0.355, 0.022, IRON, MM, edge=0xb0b8c0, nu=36)
    for i in range(6):
        a = i / 6 * math.tau; ca, sa = math.cos(a), math.sin(a)
        tu([(ca * 0.24, 0.42, sa * 0.24), (ca * 0.35, 0.6, sa * 0.35), (ca * 0.355, 0.8, sa * 0.355), (ca * 0.24, 1.0, sa * 0.24), (ca * 0.05, 1.12, sa * 0.05)], 0.019, IRON, MM, edge=0xb0b8c0)
    cy((0, 1.13, 0), 0.07, 0.05, IRON); to((0, 1.2, 0), 0.055, 0.016, IRON, m=RX(math.pi / 2), nu=16)
    model('emb_light', 54, 2600, 256)
def emb_storage():
    start(1)
    W, H, D = 0.98, 0.58, 0.64
    for i in range(3):
        y = 0.1 + i * 0.19
        for z in (-D / 2, D / 2): bx((0, y, z), (W, 0.17, 0.05), wood(PINE, i + (z > 0) * 3), MW, b=0.012, edge=0xf0c888, d=0.08)
        for x in (-W / 2, W / 2): bx((x, y, 0), (0.05, 0.17, D), wood(PINE, i + 8, 2), MW, b=0.012, d=0.08)
    bx((0, 0.03, 0), (W, 0.04, D), wood(DARKW, 3), MW)
    for x in (-1, 1):
        for z in (-1, 1): bx((x * W / 2, H / 2 + 0.01, z * D / 2), (0.1, H + 0.02, 0.1), rusty(0x5a646c, 2, .5), MM, b=0.012, edge=0xc0c8d0); riv([(x * W / 2, y, z * D / 2 + z * 0.052) for y in (0.1, 0.3, 0.5)], 0.016)
    for i in range(3): bx((0, 0.09 + i * 0.2, 0.0), (0.98, 0.17, 0.05), wood(OAK, i + 20), MW, b=0.012, edge=0xf0c888, d=0.08, part='lid')
    for x in (-0.36, 0.36): bx((x, 0.3, 0.035), (0.09, 0.6, 0.03), rusty(0x5a646c, 5, .5), MM, part='lid', edge=0xc0c8d0)
    for o in P['lid']: xform(o, M(T(0, H, -D / 2), RX(-0.42)))
    P['main'] += P.pop('lid')
    bx((0, 0.5, D / 2 + 0.05), (0.15, 0.16, 0.05), BRASS, MS, edge=0xffe8b0); to((0, 0.6, D / 2 + 0.05), 0.045, 0.014, STEEL, m=RX(math.pi / 2), nu=16)
    for i in range(3): to((-0.2, 0.52 + i * 0.045, 0.0), 0.17, 0.034, 0xc8a468, MC, nu=22)
    cy((0.18, 0.6, 0.03), 0.1, 0.24, RED, MP, edge=0xf0c0a0); cy((0.18, 0.725, 0.03), 0.095, 0.02, STEEL, MS); bx((0.18, 0.6, 0.03), (0.203, 0.1, 0.203), 0xf0e6c8, MP, b=0.09)
    cy((0.36, 0.58, -0.1), 0.05, 0.3, 0x3a78b0, MP, m=RZ(-0.2))
    model('emb_storage', 54, 2800, 256)
def emb_tables():
    start(1)
    for i in range(3): bx((0, 0.36, -0.22 + i * 0.22), (1.1, 0.1, 0.21), wood(OAK, i), MW, b=0.014, edge=0xf0c888, d=0.08)
    for x in (-0.44, 0.44):
        for z in (-0.24, 0.24): bx((x, 0.16, z), (0.1, 0.33, 0.1), wood(DARKW, 3, 1), MW, d=0.08)
    bx((0, 0.14, 0.24), (0.8, 0.07, 0.05), wood(DARKW, 5), MW, d=0.08); bx((0, 0.14, -0.24), (0.8, 0.07, 0.05), wood(DARKW, 6), MW, d=0.08)
    # the vise
    B = 0x2e6ea8
    cy((-0.18, 0.44, 0), 0.15, 0.07, B, MP, edge=0xb8d0e0); bx((-0.18, 0.56, -0.02), (0.22, 0.2, 0.3), B, MP, b=0.03, edge=0xb8d0e0)
    bx((-0.18, 0.72, -0.05), (0.42, 0.14, 0.09), B, MP, b=0.02, edge=0xb8d0e0); bx((-0.18, 0.72, 0.13), (0.42, 0.14, 0.09), B, MP, b=0.02, edge=0xb8d0e0)
    for z in (0.0, 0.08): bx((-0.18, 0.755, z), (0.4, 0.08, 0.03), STEEL, MS, b=0.004)
    bx((-0.18, 0.6, 0.2), (0.12, 0.1, 0.2), B, MP, b=0.02); cy((-0.18, 0.61, 0.38), 0.03, 0.2, STEEL, MS, axis='z'); cy((-0.18, 0.61, 0.45), 0.018, 0.34, STEEL, MS, axis='x'); ball((-0.35, 0.61, 0.45), 0.032, STEEL, MS); ball((-0.01, 0.61, 0.45), 0.032, STEEL, MS)
    # the hammer leans on it
    cy((0.3, 0.68, 0.06), 0.032, 0.66, wood(PINE, 4, 1), MW, m=M(RZ(-0.25), RX(-0.12)), edge=0xf6d49a)
    hm = M(T(0.375, 0.98, 0.02), RZ(-0.25), RX(-0.12))
    P.setdefault('h', []); bx((0, 0, 0), (0.12, 0.12, 0.1), IRON, MM, b=0.02, part='h', edge=0xd0d8e0); cy((0.12, 0, 0), 0.062, 0.12, IRON, MM, axis='x', part='h', edge=0xd0d8e0); ex([(-0.05, -0.03), (-0.26, -0.008), (-0.26, 0.008), (-0.05, 0.03)], 0.09, IRON, MM, T(0, -0.045, 0), part='h', edge=0xd0d8e0)
    for o in P['h']: xform(o, hm)
    P['main'] += P.pop('h')
    model('emb_tables', 54, 3000, 256)
def emb_comfort():
    start(1)
    for z in (-0.56,): bx((0, 0.42, z), (0.92, 0.6, 0.08), wood(OAK, 1), MW, b=0.05, edge=0xf0c888, d=0.08); bx((0, 0.5, z + 0.045), (0.68, 0.3, 0.02), wood(DARKW, 3), MW, b=0.01, d=0.08)
    bx((0, 0.26, 0.56), (0.92, 0.32, 0.08), wood(OAK, 2), MW, b=0.05, edge=0xf0c888, d=0.08)
    for x in (-0.42, 0.42):
        bx((x, 0.2, 0), (0.07, 0.12, 1.06), wood(DARKW, 5, 2), MW, d=0.08); 
        for z in (-0.56, 0.56): ball((x, 0.76 if z < 0 else 0.46, z), 0.06, BRASS, MS)
    bx((0, 0.3, 0), (0.8, 0.16, 1.02), 0xf0e8d4, MC, b=0.05, d=0.08)
    def patch(g, n):
        cx = np.floor(g[:, 0] / 0.205 + 100); cz = np.floor(g[:, 2] / 0.205 + 100); k = ((cx * 7 + cz * 13) % 5).astype(int)
        pal = np.array([srgb(c) for c in (0xb8322a, 0xe8b84a, 0x3a7a9a, 0xe8dcc0, 0x4a8a4a)]); c = pal[k]
        e = np.minimum(np.abs((g[:, 0] / 0.205) % 1 - 0.5), np.abs((g[:, 2] / 0.205) % 1 - 0.5))
        return c * (0.9 + 0.1 * (nz(g, 20, 3) * 0.5 + 0.5))[:, None]
    b = box('q', (0, 0.36, 0.2), (0.88, 0.14, 0.72), None, bevel=0.05); dense(b, 0.03); displace(b, lambda g, n: nz(g, 7, 2) * 0.012) ; put(b, MC, patch, lo=0.8)
    p = pillow('p', 0.6, 0.34, 0.16, nu=24, nv=18, crinkle=0.006); xform(p, M(T(0, 0.44, -0.34), RX(-0.35))); put(p, MC, 0xfaf4e6, lo=0.8)
    model('emb_comfort', 54, 2600, 256)
def emb_kitchen():
    start(1)
    la([(0, 0.24), (0.34, 0.24), (0.39, 0.29), (0.4, 0.66), (0.43, 0.68), (0.43, 0.71), (0.38, 0.71), (0.37, 0.6), (0, 0.6)], 0xc83a28, MP, segs=30, edge=0xf6c8b0)
    la([(0, 0.62), (0.37, 0.62), (0.3, 0.655), (0, 0.67)], 0xe89a34, MC, segs=24)
    for x in (-1, 1): tu([(x * 0.39, 0.55, -0.09), (x * 0.52, 0.57, -0.08), (x * 0.52, 0.57, 0.08), (x * 0.39, 0.55, 0.09)], 0.027, IRON, edge=0xc0c8d0)
    lm = M(T(0.1, 0.8, 0.02), RZ(0.3), RX(0.12))
    for o in (la([(0, 0), (0.42, 0), (0.43, 0.03), (0.36, 0.08), (0.18, 0.14), (0, 0.155)], 0xd84a30, MP, segs=30, edge=0xf6c8b0, part='lid'), la([(0, 0.14), (0.03, 0.15), (0.03, 0.18), (0.07, 0.21), (0.06, 0.25), (0, 0.26)], 0x2a2420, MP, part='lid')): xform(o, lm)
    P['main'] += P.pop('lid')
    tu([(-0.18, 0.62, 0.1), (-0.24, 0.85, 0.12), (-0.33, 1.1, 0.13), (-0.4, 1.14, 0.13)], 0.022, STEEL, MS, edge=0xffffff)
    for i in range(3):
        a = i / 3 * math.tau + 0.5; bx((math.cos(a) * 0.3, 0.11, math.sin(a) * 0.3), (0.06, 0.24, 0.06), IRON, MM)
    to((0, 0.225, 0), 0.32, 0.028, IRON, nu=28, edge=0xb0b8c0)
    for i in range(7):
        a = i / 7 * math.tau; r = 0.17 if i else 0; h = 0.2 + 0.05 * (i % 3)
        la([(0, 0), (0.07, 0.03), (0.075, 0.07), (0.03, h * 0.75), (0, h)], lambda g, n: mixc(tint(0xffd040, g, 10, 0.05), 0xff6a10, smooth(0.05, 0.2, g[:, 1])), MP, M(T(math.cos(a) * r, 0.0, math.sin(a) * r), RZ(0.12 * math.cos(a * 3))), segs=8, part='glow')
    model('emb_kitchen', 54, 2600, 256)
def leaf(L, W, col, m, part='main', curl=0.35):
    rows = []
    for i in range(13):
        t = i / 12; w = W * math.sin(math.pi * min(1, t * 0.92 + 0.06)) ** 0.8; y = curl * (t - t * t * 1.35) * L
        rows.append([(w * s, y + abs(s) * w * 0.28, t * L) for s in (-1, -0.5, -0.06, 0, 0.06, 0.5, 1)])
    a = grid_mesh('lf', rows); solidify(a, 0.014, 0); xform(a, m)
    return put(a, MC, lambda g, n: mixc(tint(col, g, 9, 0.25), 0xc8e070, smooth(0.5, 1.0, n[:, 1]) * 0.25), part)
def emb_farm():
    start(1)
    for z in (-0.3, 0.3): bx((0, 0.14, z), (0.98, 0.25, 0.06), wood(PINE, 3 + (z > 0)), MW, edge=0xf0c888, d=0.08)
    for x in (-0.47, 0.47): bx((x, 0.14, 0), (0.06, 0.25, 0.6), wood(PINE, 6, 2), MW, edge=0xf0c888, d=0.08)
    s = box('soil', (0, 0.2, 0), (0.9, 0.12, 0.56), None, bevel=0.04); dense(s, 0.04); displace(s, lambda g, n: nz(g, 9, 4) * 0.03); put(s, MC, 0x5a3418)
    tu([(0, 0.22, 0), (0.03, 0.45, 0), (-0.02, 0.68, 0.0), (0, 0.86, 0)], 0.032, 0x5a9a34, MC)
    for i, (y, a, L, W) in enumerate([(0.84, 0.4, 0.5, 0.15), (0.84, 3.4, 0.5, 0.15), (0.6, 1.9, 0.46, 0.15), (0.6, 5.1, 0.42, 0.14), (0.86, 1.8, 0.3, 0.1)]): leaf(L, W, [0x4a9a30, 0x5aaa38, 0x3f8a2c][i % 3], M(T(0, y, 0), RY(a), RX(-0.35)))
    for (x, y, z, r) in ((0.2, 0.42, 0.18, 0.11), (-0.2, 0.36, 0.2, 0.095)):
        ball((x, y, z), (r, r * 0.9, r), 0xe03a20, MP, n=12); 
        for k in range(5): leaf(0.09, 0.022, 0x3f8a2c, M(T(x, y + r * 0.85, z), RY(k * 1.256), RX(0.2)), curl=0)
        tu([(x, y + r * 0.8, z), (x * 0.6, y + 0.2, z * 0.6), (0, y + 0.18, 0)], 0.014, 0x5a9a34, MC)
    model('emb_farm', 54, 3000, 256)
def emb_defence():
    start(1)
    to((0, 0.06, 0), 0.46, 0.035, rusty(IRON, 2, .5), nu=36, edge=0xc0c8d0)
    bx((0, 0.05, 0), (1.2, 0.05, 0.12), rusty(0x5a646c, 3, .5), MM, edge=0xc0c8d0)
    for s in (-1, 1):
        n = 11; m = M(T(0, 0.08, 0), RX(-s * 0.95))
        pts = [(math.cos(a) * 0.45, 0, s * math.sin(a) * 0.45) for a in np.linspace(0, math.pi, 25)]
        q = put(wire('j', pts, 0.036, 8), MM, rusty(0x707a84, 5, .4), edge=0xe0e8f0); xform(q, m)
        for a in np.linspace(0.22, math.pi - 0.22, n):
            t = cyl('t', (math.cos(a) * 0.42, 0.0, s * math.sin(a) * 0.42), 0.04, 0.2, 4, None, r2=0.003)
            xform(t, M(m, T(0, 0.09, 0))); put(t, MS, 0xd8e0e6, edge=0xffffff)
        for x in (-0.52, 0.52): pass
    for x in (-0.55, 0.55):
        for k in range(5): to((x, 0.1 + k * 0.03, 0), 0.07, 0.014, STEEL, MS, nu=16, nv=6)
        cy((x, 0.16, 0), 0.03, 0.2, IRON)
    cy((0, 0.1, 0), 0.17, 0.03, RED, MP, edge=0xf0c0a0, segs=20); cy((0, 0.12, 0), 0.09, 0.02, 0xf0e8d8, MP, segs=20)
    for i in range(5): to((0.62 + i * 0.075, 0.05, 0.12 + i * 0.05), 0.045, 0.014, STEEL, nu=14, nv=6, m=M(RY(-0.6), RX(math.pi / 2 if i % 2 else 0.2)))
    model('emb_defence', 54, 3200, 256)
def emb_decor():
    start(1)
    W, H = 0.94, 0.76; cy0 = 0.62
    for (c, s) in (((0, cy0 + H / 2, 0), (W + 0.12, 0.12, 0.1)), ((0, cy0 - H / 2, 0), (W + 0.12, 0.12, 0.1)), ((-W / 2, cy0, 0), (0.12, H + 0.1, 0.1)), ((W / 2, cy0, 0), (0.12, H + 0.1, 0.1))): bx(c, s, 0xd8a038, MS, b=0.035, edge=0xffe8a8)
    for x in (-1, 1):
        for y in (-1, 1): ball((x * W / 2, cy0 + y * H / 2, 0.04), 0.075, 0xe0a840, MS)
    def pic(g, n):
        x = g[:, 0] / (W / 2); y = (g[:, 1] - cy0) / (H / 2)
        c = tint(0xe0c050, g, 30, 0.1)
        r = np.maximum(np.abs(x), np.abs(y)); wall = np.abs(x) > np.abs(y)
        c = np.where((~wall & (y > 0))[:, None], C(0xf4ecc0), c); c = np.where((~wall & (y < 0))[:, None], C(0xa07838), c); c = np.where((wall & (x < 0))[:, None], C(0xc8a038), c)
        c = c * (0.55 + 0.5 * r)[:, None]
        c = np.where((r < 0.3)[:, None], C(0x201410), c); c = np.where(((np.abs(x - 0.02) < 0.07) & (y > -0.27) & (y < 0.12))[:, None], C(0xf0e8d0), c)
        lamp = (np.abs(x) < 0.12 + 0.2 * r) & (y > 0.3) & (np.sin(r * 16) > 0.2) & ~wall
        return np.where(lamp[:, None], C(0xffffff), c)
    b = box('p', (0, cy0, 0), (W - 0.06, H - 0.06, 0.04)); dense(b, 0.018); put(b, MP, pic, lo=1.0, hi=0)
    la([(0, 0), (0.12, 0), (0.17, 0.2), (0.19, 0.2), (0.19, 0.25), (0.15, 0.25), (0.14, 0.22), (0, 0.22)], 0xc86a3a, MP, T(0.42, 0, 0.26), edge=0xf6c8a0)
    ball((0.42, 0.38, 0.26), (0.12, 0.19, 0.12), 0x4a9a50, MC, n=14); ball((0.55, 0.42, 0.26), (0.055, 0.09, 0.055), 0x4a9a50, MC)
    for i in range(5): a = i * 1.256; ball((0.42 + math.cos(a) * 0.045, 0.57, 0.26 + math.sin(a) * 0.045), 0.036, 0xf06a9a, MP, n=6)
    ball((0.42, 0.585, 0.26), 0.03, YEL, MP, n=6)
    bx((-0.1, 0.08, 0), (0.7, 0.16, 0.22), wood(DARKW, 4), MW, d=0.08, edge=0xc08850)
    model('emb_decor', 54, 2800, 256)

# =============================================================================================== the tables, as they stand
def tbl_sew():
    start(1)
    for i in range(3): bx((0, 0.78, -0.27 + i * 0.27), (1.86, 0.05, 0.265), wood(OAK, i), MW, b=0.012, edge=0xf0c888, d=0.09)
    bx((0, 0.72, 0.38), (1.78, 0.08, 0.03), wood(DARKW, 5), MW, d=0.1); bx((0, 0.72, -0.38), (1.78, 0.08, 0.03), wood(DARKW, 6), MW, d=0.1)
    I = 0x2c3034
    for x in (-0.78, 0.78):
        for z in (-0.3, 0.3): tu([(x, 0.74, z * 0.75), (x, 0.5, z * 0.4), (x, 0.25, z * 0.8), (x, 0.03, z * 1.15)], 0.024, I, edge=0x9098a0)
        to((x, 0.46, 0), 0.13, 0.016, I, m=RZ(math.pi / 2), nu=20, nv=6, edge=0x9098a0); tu([(x, 0.18, -0.26), (x, 0.24, 0), (x, 0.18, 0.26)], 0.018, I)
    tu([(-0.78, 0.2, 0), (0.78, 0.2, 0)], 0.022, I, edge=0x9098a0)
    bx((-0.1, 0.12, 0.06), (0.5, 0.03, 0.34), I, MM, m=RX(0.16), edge=0xa0a8b0)
    for i in range(5): bx((-0.3 + i * 0.1, 0.14, 0.06), (0.03, 0.02, 0.3), 0x4a5058, MM, m=RX(0.16))
    to((0.3, 0.38, 0.0), 0.2, 0.018, I, m=RX(math.pi / 2), nu=26, nv=6, edge=0xa0a8b0)
    for k in range(3): bx((0.3, 0.38, 0.0), (0.38, 0.02, 0.015), I, MM, m=RZ(k * 1.047))
    # drawers, cloth folded under, a basket of it
    bx((0.62, 0.62, 0.06), (0.3, 0.2, 0.62), wood(OAK, 9), MW, d=0.1, edge=0xf0c888); bx((0.62, 0.62, 0.375), (0.24, 0.13, 0.02), wood(PINE, 10), MW, d=0.08); ball((0.62, 0.62, 0.4), 0.022, BRASS, MS)
    for i, c in enumerate((0x8a2a2a, 0xd8c48a, 0x2f6a80)): bx((-0.55, 0.23 + i * 0.07, -0.05), (0.36, 0.065, 0.4), c, MC, b=0.025)
    model('tbl_sew', 46, 2400)
def tbl_med():
    start(1); W = 0xe4e6de
    bx((0, 0.84, 0), (1.88, 0.045, 0.88), W, MP, b=0.018, edge=0x3a4048); bx((0, 0.32, 0), (1.74, 0.03, 0.76), 0xd0d4cc, MP, edge=0x3a4048)
    for x in (-0.86, 0.86):
        for z in (-0.38, 0.38): cy((x, 0.42, z), 0.026, 0.84, STEEL, MS, segs=10); ball((x, 0.03, z), 0.04, 0x2a2c30, MM)
        cy((x, 1.12, -0.38), 0.02, 0.6, STEEL, MS, segs=10)
    bx((0, 1.3, -0.36), (1.8, 0.03, 0.2), W, MP, edge=0x3a4048); bx((0, 1.355, -0.27), (1.8, 0.03, 0.012), STEEL, MS)
    cols = [0x7a3a14, 0x2f6a9a, 0xd8d8c8, 0x5a8a3a, 0x7a3a14, 0xb8342a, 0x7a3a14, 0xe0c060, 0x2f6a9a]
    for i, c in enumerate(cols):
        x = -0.78 + i * 0.19; h = 0.15 + 0.05 * ((i * 7) % 3)
        cy((x, 1.32 + h / 2, -0.36), 0.052, h, c, MP, segs=10, edge=0xf0f0e8); cy((x, 1.33 + h, -0.36), 0.026, 0.05, 0x2a2420, MP, segs=8); bx((x, 1.31 + h * 0.45, -0.306), (0.075, h * 0.4, 0.008), 0xf4ecd8, MC, b=0.001)
    bx((-0.5, 0.44, 0.0), (0.5, 0.2, 0.42), 0xf0ece0, MP, edge=0x8a8a80); bx((-0.5, 0.45, 0.215), (0.13, 0.04, 0.008), RED, MP, b=0.001); bx((-0.5, 0.45, 0.215), (0.04, 0.13, 0.009), RED, MP, b=0.001)
    for i in range(4): bx((0.35, 0.36 + i * 0.05, 0), (0.44, 0.045, 0.34), [0xe8f0f0, 0xd0e4e8, 0xf0ece0, 0xbcd8dc][i], MC, b=0.018)
    cy((0.72, 0.45, 0.05), 0.1, 0.24, 0xb8c0c4, MS, edge=0xffffff)
    model('tbl_med', 46, 2600)
def tbl_elec():
    start(1); F = 0x3a5a6a
    bx((0, 0.86, 0), (1.9, 0.05, 0.88), wood(OAK, 2), MW, b=0.012, edge=0xe8c088, d=0.1); bx((-0.12, 0.888, 0.1), (1.0, 0.012, 0.56), 0x2f7a50, MC, b=0.003)
    for x in (-0.88, 0.88):
        for z in (-0.38, 0.38): bx((x, 0.42, z), (0.06, 0.84, 0.06), F, MP, edge=0xa8c0c8)
        bx((x, 0.2, 0), (0.05, 0.05, 0.7), F, MP, edge=0xa8c0c8); bx((x, 1.2, -0.38), (0.06, 0.72, 0.06), F, MP, edge=0xa8c0c8)
    bx((0, 0.22, 0), (1.72, 0.03, 0.7), 0x6a7278, MM); bx((0, 1.24, -0.41), (1.72, 0.62, 0.025), 0xc09a60, MW, d=0.12)
    pal = [0xc0392b, 0xe8b02c, 0x2f6aa8, 0x4c8a3a, 0xd8d4c4]
    for i in range(7):
        for j in range(3):
            x = -0.72 + i * 0.165; y = 1.05 + j * 0.13
            bx((x, y, -0.345), (0.15, 0.115, 0.11), pal[(i * 3 + j * 2) % 5], MP, b=0.008, edge=0xf0f0e8); bx((x, y - 0.015, -0.285), (0.07, 0.03, 0.012), 0xf4ecd8, MC, b=0.001)
    for i, c in enumerate((0xc0392b, 0x2a2c30, 0xe8b02c)): to((0.62, 1.3, -0.36 + i * 0.03), 0.12 - i * 0.012, 0.022, c, MP, m=RX(math.pi / 2), nu=20, nv=6)
    bx((-0.5, 0.36, 0), (0.5, 0.24, 0.5), 0x4a5058, MM, edge=0xb0b8c0); bx((-0.5, 0.36, 0.255), (0.4, 0.16, 0.012), 0x2a2e32, MM)
    for i in range(3): cy((-0.64 + i * 0.14, 0.36, 0.27), 0.028, 0.03, [RED, YEL, 0xe0e0d8][i], MP, axis='z', segs=10)
    bx((0.35, 0.33, 0.02), (0.44, 0.2, 0.36), 0xb88a50, MC, edge=0xe8c890)
    tu([(-0.2, 0.36, 0.2), (0.0, 0.3, 0.3), (0.2, 0.42, 0.22)], 0.014, RED, MP)
    model('tbl_elec', 46, 2800)
def tbl_research():
    start(1)
    for i in range(3): bx((0, 0.82, -0.29 + i * 0.29), (1.9, 0.055, 0.285), wood(0x8a4a24, i), MW, b=0.014, edge=0xd89a5a, d=0.1)
    bx((-0.05, 0.853, 0.08), (1.1, 0.012, 0.58), 0x2a6a4a, MC, b=0.003); 
    for (x, z) in ((-0.6, 0), (0.6, 0)):
        bx((x, 0.4, -0.02), (0.5, 0.78, 0.74), wood(0x7a3f1e, 4, 1), MW, edge=0xc88a4a, d=0.12)
        for j in range(3): bx((x, 0.17 + j * 0.23, 0.36), (0.42, 0.19, 0.03), wood(0x9a5a2c, 5 + j), MW, edge=0xe0a868, d=0.08); bx((x, 0.18 + j * 0.23, 0.385), (0.12, 0.022, 0.03), BRASS, MS); bx((x, 0.225 + j * 0.23, 0.378), (0.09, 0.03, 0.006), 0xf0e6c8, MC, b=0.001)
    # the board behind: cork, paper, string
    bx((0, 1.22, -0.42), (1.7, 0.72, 0.03), 0xb07a44, MC, d=0.1, edge=0xd8a868)
    for (c, s) in (((0, 1.58, -0.41), (1.78, 0.06, 0.06)), ((0, 0.87, -0.41), (1.78, 0.06, 0.06)), ((-0.87, 1.22, -0.41), (0.06, 0.74, 0.06)), ((0.87, 1.22, -0.41), (0.06, 0.74, 0.06))): bx(c, s, wood(0x7a3f1e, 8), MW, edge=0xc88a4a, d=0.1)
    pp = [(-0.62, 1.32, 0.26, 0.3, 0.05, 0xf0e8d0), (-0.3, 1.18, 0.24, 0.3, -0.06, 0xe8dcb8), (0.02, 1.34, 0.34, 0.24, 0.03, 0x2f62a0), (0.36, 1.2, 0.22, 0.28, -0.04, 0xf0e8d0), (0.64, 1.34, 0.26, 0.22, 0.06, 0xf4d870), (0.05, 1.03, 0.2, 0.16, -0.05, 0xe8dcb8), (-0.62, 1.02, 0.2, 0.18, -0.03, 0xf4d870)]
    for (x, y, w, h, a, c) in pp:
        bx((x, y, -0.4), (w, h, 0.008), c, MC, m=RZ(a), b=0.001)
        for k in range(4): bx((x, y + h * 0.28 - k * h * 0.17, -0.3945), (w * (0.72 - 0.16 * (k % 2)), 0.012, 0.003), 0xffffff if c == 0x2f62a0 else 0x4a4038, MC, m=RZ(a), b=0)
        ball((x, y + h * 0.42, -0.385), 0.016, RED, MP, n=5)
    for a, b in ((0, 2), (2, 4), (1, 3)): tu([(pp[a][0], pp[a][1] + pp[a][3] * 0.42, -0.38), (pp[b][0], pp[b][1] + pp[b][3] * 0.42, -0.38)], 0.006, RED, MC)
    model('tbl_research', 46, 3000)

# =============================================================================================== the tools of the trades (metres)
def set_vise():
    start(0.22); B = 0x2e6ea8
    cy((0, 0.012, 0), 0.072, 0.024, B, edge=0xc0d8e8, mat=MP, segs=24); riv([(math.cos(a) * 0.058, 0.026, math.sin(a) * 0.058) for a in (0.6, 2.5, 3.8, 5.6)], 0.007)
    cy((0, 0.04, 0), 0.045, 0.04, B, MP, edge=0xc0d8e8); bx((0, 0.082, -0.02), (0.085, 0.06, 0.12), B, MP, b=0.05, edge=0xc0d8e8)
    bx((0, 0.13, -0.035), (0.17, 0.06, 0.04), B, MP, b=0.04, edge=0xc0d8e8); bx((0, 0.152, -0.012), (0.165, 0.036, 0.01), STEEL, MS, b=0.01)
    for i in range(16): bx((-0.075 + i * 0.01, 0.152, -0.0065), (0.004, 0.032, 0.002), 0x6a727a, MS, b=0)
    bx((0, 0.166, -0.06), (0.07, 0.012, 0.03), STEEL, MS, edge=0xffffff)
    bx((0, 0.13, 0.042), (0.17, 0.06, 0.04), B, MP, b=0.04, edge=0xc0d8e8, part='jaw'); bx((0, 0.152, 0.019), (0.165, 0.036, 0.01), STEEL, MS, b=0.01, part='jaw')
    bx((0, 0.088, 0.06), (0.052, 0.045, 0.11), B, MP, b=0.04, edge=0xc0d8e8, part='jaw'); cy((0, 0.088, 0.14), 0.013, 0.07, STEEL, MS, axis='z', part='jaw'); cy((0, 0.088, 0.17), 0.018, 0.03, STEEL, MS, axis='z', part='jaw')
    cy((0, 0.088, 0.172), 0.0065, 0.17, STEEL, MS, axis='x', part='bar', segs=10, edge=0xffffff); ball((-0.085, 0.088, 0.172), 0.012, STEEL, MS, 'bar'); ball((0.085, 0.088, 0.172), 0.012, STEEL, MS, 'bar')
    model('set_vise', 290, 2600, 336)
def set_sew():
    start(0.4); BK = 0x1c2024; GO = 0xe0a840
    bx((0, 0.018, 0), (0.42, 0.036, 0.19), wood(OAK, 1), MW, edge=0xf0c888, d=0.03); bx((0, 0.045, 0), (0.39, 0.02, 0.16), BK, MP, b=0.02, edge=GO)
    bx((0.0, 0.0565, 0.0), (0.36, 0.003, 0.135), 0x2a3036, MP, b=0)
    body = lathe('b', [(0.0, 0), (0.046, 0.0), (0.04, 0.04), (0.034, 0.1), (0.036, 0.15), (0.043, 0.19), (0.038, 0.225), (0, 0.232)], 24, M(T(0.125, 0.055, 0))); put(body, MP, BK, edge=GO)
    arm = skin_tube('a', [(0.13, 0.245, 0), (0.05, 0.262, 0), (-0.05, 0.256, 0), (-0.12, 0.24, 0)], [0.042, 0.032, 0.03, 0.036], 2); put(arm, MP, BK, edge=GO)
    bx((-0.135, 0.205, 0), (0.05, 0.125, 0.058), BK, MP, b=0.05, edge=GO); bx((-0.162, 0.2, 0), (0.006, 0.1, 0.046), STEEL, MS, b=0.01, edge=0xffffff)
    for s in (-1, 1):   # gold scrollwork on the arm and the bed
        tu([(-0.08, 0.262, s * 0.0315), (-0.04, 0.274, s * 0.029), (0.0, 0.258, s * 0.0325), (0.04, 0.27, s * 0.03), (0.08, 0.256, s * 0.036)], 0.0022, GO, MS, segs=5); tu([(0.125 - 0.028, 0.12, s * 0.026), (0.125, 0.15, s * 0.037), (0.125 + 0.022, 0.12, s * 0.03), (0.125, 0.1, s * 0.0365)], 0.002, GO, MS, segs=5)
    for x in (-0.16, 0.06): tu([(x, 0.0585, 0.058), (x + 0.05, 0.0585, 0.05), (x + 0.1, 0.0585, 0.058)], 0.0018, GO, MS, segs=5)
    cy((-0.137, 0.1, 0.0), 0.0045, 0.1, STEEL, MS, segs=8); bx((-0.137, 0.064, 0.006), (0.022, 0.004, 0.034), STEEL, MS, b=0.004, edge=0xffffff)   # the foot
    bx((-0.137, 0.0585, 0), (0.05, 0.003, 0.07), STEEL, MS, b=0); 
    cy((0.02, 0.305, 0), 0.0035, 0.06, STEEL, MS, segs=8); la([(0, 0), (0.016, 0), (0.016, 0.005), (0.009, 0.007), (0.009, 0.034), (0.016, 0.036), (0.016, 0.041), (0, 0.041)], 0xd8b078, MW, T(0.02, 0.288, 0)); cy((0.02, 0.309, 0), 0.0145, 0.025, RED, MC, segs=16)
    tu([(0.02, 0.318, 0.014), (-0.06, 0.3, 0.01), (-0.137, 0.27, 0.03), (-0.137, 0.15, 0.032), (-0.137, 0.075, 0.002)], 0.0011, 0xe04030, MC, segs=5)
    # the wheel (its own part: round x at 0.185, 0.26)
    to((0.186, 0.25, 0), 0.052, 0.008, BK, MP, m=RZ(math.pi / 2), part='wheel', nu=30, nv=8, edge=0xd0d8e0)
    for k in range(3): bx((0.186, 0.25, 0), (0.008, 0.1, 0.01), BK, MP, m=RX(k * 1.047), part='wheel', edge=GO)
    cy((0.186, 0.25, 0), 0.016, 0.024, GO, MS, axis='x', part='wheel'); cy((0.2, 0.25 + 0.05, 0), 0.0065, 0.03, wood(OAK, 3), MW, axis='x', part='wheel'); 
    cy((-0.137, 0.115, 0), 0.0035, 0.09, 0xd8e0e6, MS, segs=8, part='needle'); cy((-0.137, 0.066, 0), 0.0015, 0.03, 0xffffff, MS, segs=6, r2=0.0024, part='needle')
    model('set_sew', 290, 3400, 336)
def set_burner():
    start(0.14)
    la([(0, 0), (0.042, 0), (0.044, 0.008), (0.03, 0.014), (0.014, 0.02), (0.012, 0.03), (0, 0.03)], rusty(IRON, 1, .3), MM, segs=24, edge=0xb8c0c8)
    la([(0, 0.028), (0.011, 0.028), (0.011, 0.04), (0.0145, 0.042), (0.0145, 0.058), (0.0095, 0.06), (0.0095, 0.108), (0.0115, 0.11), (0.0115, 0.118), (0.008, 0.118), (0.008, 0.1), (0, 0.1)], BRASS, MS, segs=18, edge=0xffe8b0)
    for k in range(3): a = k * 2.09; cy((math.cos(a) * 0.0135, 0.05, math.sin(a) * 0.0135), 0.004, 0.006, 0x1a1410, MM, segs=8, axis='x' if abs(math.cos(a)) > 0.7 else 'z')
    tu([(-0.012, 0.03, 0), (-0.05, 0.028, 0.005), (-0.09, 0.008, 0.03), (-0.13, 0.006, 0.01)], 0.006, 0xb84a2a, MC); cy((-0.022, 0.03, 0), 0.007, 0.02, BRASS, MS, axis='x', segs=10)
    # the tripod over it
    to((0, 0.17, 0), 0.05, 0.004, IRON, MM, nu=24, nv=6, edge=0xb8c0c8)
    for k in range(3): a = k * 2.09 + 0.5; tu([(math.cos(a) * 0.05, 0.17, math.sin(a) * 0.05), (math.cos(a) * 0.075, 0.003, math.sin(a) * 0.075)], 0.004, IRON, MM, segs=6, edge=0xb8c0c8)
    for k in range(-4, 5): 
        L = math.sqrt(max(0.0, 0.05 ** 2 - (k * 0.011) ** 2)); tu([(k * 0.011, 0.173, -L), (k * 0.011, 0.173, L)], 0.001, STEEL, MS, segs=4); tu([(-L, 0.174, k * 0.011), (L, 0.174, k * 0.011)], 0.001, STEEL, MS, segs=4)
    model('set_burner', 290, 2200, 336)
def set_mortar():
    start(0.14)
    la([(0, 0), (0.034, 0), (0.036, 0.006), (0.026, 0.014), (0.03, 0.022), (0.056, 0.05), (0.066, 0.078), (0.07, 0.082), (0.066, 0.086), (0.058, 0.08), (0.046, 0.05), (0.02, 0.032), (0, 0.03)], 0xdcd6c6, MP, segs=26, edge=0xffffff, part='bowl')
    la([(0, 0), (0.017, 0.003), (0.0215, 0.016), (0.014, 0.034), (0.0095, 0.05), (0.0085, 0.1), (0.0125, 0.125), (0.0115, 0.138), (0, 0.142)], 0xe8e2d2, MP, segs=16, edge=0xffffff, part='pestle')
    model('set_mortar', 290, 1100, 336)
def set_solder():
    start(0.2)
    bx((0, 0.045, 0), (0.13, 0.085, 0.11), 0x2f6aa8, MP, b=0.06, edge=0xc0d8e8); bx((0, 0.045, 0.0565), (0.112, 0.068, 0.004), 0x1a1e22, MP, b=0.003)
    cy((0.028, 0.038, 0.064), 0.017, 0.014, 0xe0e0d8, MP, axis='z', segs=20, edge=0x8a8a80); bx((0.028, 0.048, 0.072), (0.003, 0.014, 0.003), RED, MP, b=0)
    for k in range(9): a = -2.3 + k * 0.575; bx((0.028 + math.sin(a) * 0.024, 0.038 + math.cos(a) * 0.024, 0.0592), (0.002, 0.006, 0.001), 0xf0f0e0, MP, m=RZ(-a), b=0)
    bx((-0.03, 0.058, 0.0595), (0.036, 0.018, 0.003), 0x3a0a06, MP, b=0.001); cy((-0.038, 0.026, 0.06), 0.006, 0.006, RED, MP, axis='z', segs=10); bx((-0.018, 0.026, 0.06), (0.012, 0.016, 0.006), 0x101010, MP, b=0.002, edge=0xa0a0a0)
    for x in (-0.05, 0.05):
        for z in (-0.04, 0.04): cy((x, 0.002, z), 0.008, 0.006, 0x101010, MP, segs=8)
    # coiled holder on its iron foot, and the wet sponge
    bx((0.115, 0.008, 0.01), (0.075, 0.016, 0.1), IRON, MM, b=0.02, edge=0xb8c0c8); bx((0.115, 0.02, 0.035), (0.056, 0.014, 0.036), 0xe0c040, MC, b=0.02)
    for k in range(9): t = k / 8; to((0.115, 0.045 + t * 0.055, -0.012 + t * 0.03), 0.013 + t * 0.006, 0.0022, STEEL, MS, m=RX(0.5), nu=18, nv=5)
    # the iron: tip at the origin, grip up +y
    la([(0, 0), (0.0016, 0.002), (0.0035, 0.016), (0.0045, 0.02), (0.0045, 0.075), (0.008, 0.08), (0.0085, 0.088), (0.0065, 0.09)], lambda g, n: mixc(mixc(tint(0xb8c0c8, g, 100, 0.1), 0x6a5a9a, smooth(0.02, 0.04, g[:, 1]) * smooth(0.075, 0.05, g[:, 1]) * 0.7), 0xe8eef2, smooth(0.012, 0.004, g[:, 1])), MS, segs=12, part='iron')
    la([(0, 0.088), (0.0105, 0.09), (0.012, 0.1), (0.0095, 0.108), (0.009, 0.15), (0.0115, 0.19), (0.0095, 0.2), (0, 0.202)], 0xe06a1a, MP, segs=14, part='iron', edge=0xffc890)
    for k in range(4): to((0, 0.118 + k * 0.011, 0), 0.0098, 0.0016, 0x2a2420, MP, nu=14, nv=5, part='iron')
    model('set_solder', 290, 3000, 336)
def set_lens():
    start(0.3)
    cy((0, 0.012, 0), 0.06, 0.024, 0xd8d8cc, MP, segs=24, edge=0x8a8a80); cy((0, 0.03, 0), 0.016, 0.02, STEEL, MS)
    for (a, b) in (((0, 0.035, 0), (-0.07, 0.2, -0.01)), ((-0.07, 0.2, -0.01), (0.09, 0.3, 0.03))):
        for dz in (-0.008, 0.008): tu([(a[0], a[1], a[2] + dz), (b[0], b[1], b[2] + dz)], 0.004, 0xe0e0d4, MP, segs=6, edge=0x8a8a80)
    for c in ((0, 0.035, 0), (-0.07, 0.2, -0.01), (0.09, 0.3, 0.03)): cy(c, 0.013, 0.03, 0x2a2c30, MP, axis='z', segs=14, edge=0xa0a0a0)
    for k in range(8): to((-0.02 - k * 0.004, 0.09 + k * 0.009, 0.0), 0.006, 0.0014, STEEL, MS, nu=10, nv=4, m=RZ(0.4))
    # the head (its own part): a ring lamp round a lens, face down, centred on the origin
    to((0, 0, 0), 0.062, 0.014, 0xe0e0d4, MP, nu=36, nv=10, part='head', edge=0x8a8a80); tu([(0, 0.004, -0.07), (0, 0.02, -0.1), (0, 0.03, -0.125)], 0.007, 0x2a2c30, MP, part='head')
    to((0, -0.011, 0), 0.06, 0.0075, 0xfff6d8, MP, nu=36, nv=8, part='glow')
    model('set_lens', 290, 2600, 336)
def set_lamp():
    start(0.4); G_ = 0x2f7a4a
    cy((0, 0.014, 0), 0.075, 0.028, G_, MP, segs=24, edge=0xc0e0c8); cy((0, 0.032, 0), 0.014, 0.02, BRASS, MS)
    tu([(0, 0.03, 0), (-0.02, 0.16, 0), (-0.03, 0.27, 0.0), (0.02, 0.36, 0.03), (0.09, 0.385, 0.07)], 0.0075, BRASS, MS, edge=0xffe8b0)
    m = M(T(0.1, 0.372, 0.08), RX(-0.35), RZ(0.35))
    a = la([(0.012, 0.05), (0.03, 0.045), (0.05, 0.02), (0.092, -0.045), (0.096, -0.047), (0.09, -0.043), (0.046, 0.016), (0.026, 0.038)], G_, MP, m, segs=26, edge=0xd0f0d8); cy((0, 0, 0), 0.015, 0.04, BRASS, MS, m=None)
    xform(P['main'][-1], M(m, T(0, 0.06, 0)))
    ball((0, -0.012, 0), (0.027, 0.032, 0.027), 0xfff0b8, MP, 'glow', n=10); xform(P['glow'][0], m)
    model('set_lamp', 290, 1800, 336)
def set_scope():
    start(0.3)
    bx((0, 0.1, 0), (0.24, 0.18, 0.2), 0x6a8a7a, MP, b=0.03, edge=0xd0e0d8); bx((0, 0.1, 0.102), (0.225, 0.165, 0.008), 0xd8d4c0, MP, b=0.01, edge=0x8a8a80)
    bx((-0.045, 0.11, 0.107), (0.112, 0.112, 0.012), 0x2a2c30, MP, b=0.02); bx((-0.045, 0.11, 0.1125), (0.092, 0.092, 0.006), 0x0c2a1c, MP, b=0.012, part='screen')
    for j in range(3):
        cy((0.052, 0.155 - j * 0.045, 0.11), 0.014, 0.016, [0x2a2c30, 0x2a2c30, RED][j], MP, axis='z', segs=16, edge=0xc0c0c0); cy((0.09, 0.155 - j * 0.045, 0.11), 0.009, 0.014, 0x2a2c30, MP, axis='z', segs=12, edge=0xc0c0c0)
    for x in (0.045, 0.07, 0.095): cy((x, 0.034, 0.11), 0.007, 0.014, STEEL, MS, axis='z', segs=10)
    tu([(-0.07, 0.19, 0), (-0.06, 0.225, 0), (0.06, 0.225, 0), (0.07, 0.19, 0)], 0.008, 0x2a2c30, MP, edge=0xa0a0a0)
    tu([(0.045, 0.034, 0.118), (0.06, 0.01, 0.17), (0.14, 0.004, 0.18), (0.19, 0.004, 0.12)], 0.0035, 0x1a1a1a, MP); 
    for x in (-0.09, 0.09): cy((x, 0.005, 0.07), 0.012, 0.012, 0x101010, MP, segs=8)
    model('set_scope', 290, 1800, 336)
def set_spools():
    start(0.3)
    for z, y in ((0.03, 0.012), (-0.03, 0.07), (-0.09, 0.128)): bx((0, y, z), (0.34, 0.018, 0.062), wood(OAK, int(y * 100)), MW, d=0.03, edge=0xf0c888)
    for x in (-0.175, 0.175): ex([(0.065, 0), (-0.125, 0), (-0.125, -0.16), (-0.07, -0.16)], 0.014, wood(DARKW, 3), MW, M(T(x - 0.007 * 1, 0, 0), RY(-math.pi / 2), RX(math.pi / 2)), d=0.03)
    pal = [0xc0322a, 0xf0c040, 0x2f6aa8, 0xf0ece0, 0x4c8a3a, 0x7a3a8a, 0xe07a2a, 0x2a2c30, 0x3a9a9a, 0xe88aa0, 0x8a5a2c]
    k = 0
    for z, y in ((0.03, 0.021), (-0.03, 0.079), (-0.09, 0.137)):
        for i in range(6):
            x = -0.135 + i * 0.054; c = pal[(k * 5) % 11]; k += 1
            for yy in (0.003, 0.043): cy((x, y + yy, z), 0.02, 0.005, 0xe0b878, MW, segs=14)
            la([(0.012, 0.005), (0.0185, 0.01), (0.0195, 0.022), (0.0185, 0.036), (0.012, 0.041)], c, MC, T(x, y, z), segs=14)
    model('set_spools', 290, 3400, 336)
def set_bottles():
    start(0.4)
    for y in (0.01, 0.2): bx((0, y, -0.02), (0.5, 0.018, 0.12), wood(DARKW, int(y * 50)), MW, d=0.04, edge=0xc88a4a); bx((0, y + 0.035, 0.036), (0.5, 0.014, 0.008), BRASS, MS)
    for x in (-0.25, 0.25): bx((x, 0.19, -0.02), (0.018, 0.38, 0.12), wood(DARKW, 6, 1), MW, d=0.04, edge=0xc88a4a)
    bx((0, 0.19, -0.082), (0.5, 0.38, 0.01), wood(DARKW, 9), MW, d=0.05)
    pal = [(0x8a4212, 0), (0x2a5a9a, 1), (0x9ab8a0, 2), (0x8a4212, 1), (0x5a8a3a, 0), (0xb03a28, 2), (0x8a4212, 2), (0xd8c060, 0), (0x2a5a9a, 0), (0x6a3a7a, 1), (0x8a4212, 0), (0x9ab8a0, 1)]
    for i, (c, s) in enumerate(pal):
        x = -0.2 + (i % 6) * 0.08; y = 0.019 if i < 6 else 0.209; h = (0.1, 0.075, 0.085)[s]; r = (0.024, 0.03, 0.021)[s]
        la([(0, 0), (r, 0), (r, h), (r * 0.8, h + 0.012), (r * 0.42, h + 0.02), (r * 0.42, h + 0.034), (0, h + 0.034)], c, MP, T(x, y, -0.02), segs=16, edge=0xe8f0e8)
        cy((x, y + h + 0.038, -0.02), r * 0.5, 0.018, 0xb88a50 if s else 0x1c1a18, MC, segs=10)
        b = bx((x, y + h * 0.5, -0.02 + r * 0.92), (r * 1.4, h * 0.5, 0.006), 0xf4ecd4, MC, b=0.002); bx((x, y + h * 0.58, -0.016 + r * 0.92), (r * 0.9, 0.004, 0.005), 0x5a4a38, MC, b=0); bx((x, y + h * 0.42, -0.016 + r * 0.92), (r * 1.05, 0.003, 0.005), 0x8a7a68, MC, b=0)
    model('set_bottles', 290, 3400, 336)
def set_bins():
    start(0.4); pal = [0xc0392b, 0xe8b02c, 0x2f6aa8, 0x4c8a3a, 0xd8d4c4]
    bx((0, 0.17, -0.05), (0.5, 0.34, 0.012), 0x4a5a62, MP, edge=0xb0c0c8)
    rnd = random.Random(5)
    for j in range(3):
        for i in range(5):
            x = -0.192 + i * 0.096; y = 0.035 + j * 0.11; c = pal[(i * 3 + j * 2) % 5]
            bx((x, y - 0.02, -0.01), (0.088, 0.006, 0.075), c, MP, b=0.004, edge=0xf0f0e8); bx((x, y + 0.012, -0.044), (0.088, 0.07, 0.006), c, MP, b=0.004, edge=0xf0f0e8); bx((x, y - 0.004, 0.028), (0.088, 0.035, 0.006), c, MP, b=0.004, edge=0xf0f0e8)
            for sx in (-1, 1): ex([(0.028, 0.02), (-0.044, 0.02), (-0.044, -0.045), (-0.02, -0.045), (0.028, -0.012)], 0.004, c, MP, M(T(x + sx * 0.042 - 0.002, y, 0), RY(-math.pi / 2), RX(math.pi / 2)), b=0.002)
            bx((x, y - 0.004, 0.0325), (0.05, 0.016, 0.003), 0xf4ecd4, MC, b=0)
            cc = rnd.choice([0xd8a038, 0xb8c0c8, 0xc06a2c, 0x2a2c30, 0x3a8a4a, 0xe0d0a0]); t = rnd.randrange(3)
            for _ in range(9):
                p = (x + rnd.uniform(-0.032, 0.032), y - 0.008 + rnd.uniform(0, 0.02), rnd.uniform(-0.03, 0.02)); m = M(RY(rnd.uniform(0, 6)), RZ(rnd.uniform(-0.6, 0.6)))
                if t == 0: cy(p, 0.004, 0.03, cc, MP, m=m, axis='x', segs=6)
                elif t == 1: bx(p, (0.016, 0.01, 0.012), cc, MP, m=m, b=0.003)
                else: to(p, 0.007, 0.0026, cc, MS, m=m, nu=10, nv=4)
    model('set_bins', 290, 4200, 336)
def set_rolls():
    start(0.4); pal = [(0x9a2a2a, 0xe8c060), (0xd8c48a, 0x8a5a2c), (0x2f6a80, 0xe8e0d0), (0x4a7a3a, 0xd8e0a0), (0xe0dcd0, 0xc03a30), (0x6a4a7a, 0xe0c0e0)]
    for i, (y, z) in enumerate(((0.045, -0.095), (0.045, 0.0), (0.045, 0.095), (0.125, -0.048), (0.125, 0.048), (0.205, 0.0))):
        c, s = pal[i]; L = 0.4 - 0.03 * (i % 3)
        def f(g, n, c=c, s=s, z=z, y=y):
            k = (np.sin(g[:, 0] * 130) > 0.75) if i % 2 else (np.abs((g[:, 0] * 22) % 1 - 0.5) < 0.12)
            r = np.hypot(g[:, 1] - y, g[:, 2] - z); base = mixc(tint(c, g, 60, 0.2, i), s, k * 0.75)
            return np.where((np.abs(n[:, 0]) > 0.7)[:, None], mixc(C(c, len(g)), 0x1a1410, (np.sin(r * 900) > 0) * 0.45), base)
        o = cyl('r', (0, y, z), 0.044, L, 20, axis='x', bevel=0.004); dense(o, 0.006); put(o, MC, f)
        cy((0, y, z), 0.012, L + 0.03, 0xb88a50, MC, axis='x', segs=10); bx((0.02, y + 0.012, z + 0.042), (L * 0.86, 0.034, 0.012), c, MC, b=0.005)
    model('set_rolls', 290, 2200, 336)
def set_micro():
    start(0.3)
    ex([(-0.055, -0.05), (0.055, -0.05), (0.045, 0.075), (-0.045, 0.075)][::-1], 0.022, 0x1e2428, MP, None, edge=BRASS); 
    skin = skin_tube('arm', [(0, 0.02, -0.03), (0, 0.09, -0.045), (0, 0.17, -0.04), (0, 0.22, -0.005)], [0.018, 0.015, 0.015, 0.017], 2); put(skin, MP, 0x1e2428, edge=BRASS)
    bx((0, 0.095, 0.02), (0.085, 0.008, 0.08), 0x2a3036, MP, edge=0xc0c8d0); bx((0, 0.101, 0.02), (0.05, 0.002, 0.018), 0xb8e0e8, MS, b=0)
    cy((0, 0.23, 0.022), 0.017, 0.12, BRASS, MS, m=RX(0.0), segs=18, edge=0xffe8b0); cy((0, 0.3, 0.022), 0.014, 0.04, BRASS, MS, segs=18, edge=0xffe8b0); cy((0, 0.325, 0.022), 0.017, 0.012, 0x1a1a1a, MP, segs=18)
    la([(0, 0), (0.02, 0.0), (0.024, 0.012), (0.018, 0.022), (0, 0.022)], BRASS, MS, T(0, 0.15, 0.022), segs=18); 
    for k in range(3): a = k * 2.09 + 0.4; cy((math.cos(a) * 0.013, 0.137, 0.022 + math.sin(a) * 0.013), 0.006, 0.034, STEEL, MS, segs=10, m=M(RZ(-math.cos(a) * 0.3), RX(math.sin(a) * 0.3)))
    for s in (-1, 1): cy((s * 0.024, 0.075, -0.042), 0.017, 0.014, BRASS, MS, axis='x', segs=18, edge=0xffe8b0)
    cy((0, 0.045, 0.03), 0.019, 0.006, 0xd8f0f8, MS, m=RX(0.6), segs=18, edge=BRASS)
    model('set_micro', 290, 2200, 336)
def set_tray():
    start(0.3)
    b = tray('t', 0.17, 0.12, 0.022, wall=0.004, floor=0.004, r=0.008, sq=8.0); put(b, MP, 0xeef0ea, edge=0x2a4a8a)
    model('set_tray', 290, 700, 336)

# each stub (emb_walls.py ...) names one of these
def build(key): globals()[key]()
