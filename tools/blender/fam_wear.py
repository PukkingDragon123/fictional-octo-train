"""What the unit wears and tears up (round 45): every garment its own cut, laid out flat with its collar, sleeves and
folds, and the cloth goods beside them (sheet, blanket, towel, scarf...). Collar or waist at -x, hem at +x, front up."""
from fam_craft import *
import blkit as _bk
def _low(ob, target, sharp=0.62, planar=None):
    """the big cuts are painted finely: each loose piece is cut down on its own, so sleeves and buttons keep their share"""
    import bpy; lo = _bk.copy(ob, ob.name + '_lo'); _bk.activate(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    pcs = list(bpy.context.selected_objects); ts = np.array([_bk.tris(o) for o in pcs], float); w = ts ** 0.45; sh = target * w / w.sum()
    for o, t, k in zip(pcs, ts, sh): _bk.decimate(o, int(max(min(t, 26), k)))
    lo = _bk.join(pcs, ob.name + '_lo') if len(pcs) > 1 else pcs[0]; _bk.shade(lo, sharp=sharp); return lo
_bk.lowpoly = _low
def go(): begin(globals())
def _dist(g, pts):
    d = np.full(len(g), 9.0); q = g[:, [0, 2]]
    for i in range(len(pts)):
        a = np.array(pts[i], float); ab = np.array(pts[(i + 1) % len(pts)], float) - a; l = float(ab @ ab)
        if l < 1e-9: continue
        t = np.clip(((q - a) @ ab) / l, 0, 1); d = np.minimum(d, np.hypot(*(q - (a + t[:, None] * ab)).T))
    return d
def flat(pts, h, col, y0=0.0, wr=0.02, seed=0, soft=0.08, m=None, edge=None, mat=None, d=0.024):
    """a cut of cloth laid flat: puffed in the middle, thin at its seams, wrinkled"""
    A = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    ob = extrude('g', pts[::-1] if A > 0 else pts, h, None, bevel=0.0); dense(ob, d)
    g = get_co(ob).copy(); e = _dist(g, pts); top = g[:, 1] > h * 0.5; q = g * np.array([1, 0, 1])
    y = h * (0.3 + 0.7 * np.sqrt(np.clip(e / soft, 0, 1))) + wr * nz(q, 7, seed) * smooth(0, 0.06, e) + wr * 0.6 * nz(q, 15, seed + 3) * smooth(0, 0.06, e)
    g[:, 1] = np.where(top, np.maximum(y, h * 0.2), 0.0) + y0; set_co(ob, g); recalc(ob)
    if m is not None: xform(ob, m)
    return put(ob, mat or F.MC, col, edge=edge, lo=0.86, hi=0.2)
def mir(half): return half + [(x, -z) for x, z in reversed(half)]
def fab(base, seed=0, fold=0.4, amt=0.06, dark=None):
    """cloth: its weave, the shadow lying in its folds and the light along them"""
    dk = dark
    def f(g, n):
        q = g * np.array([1, 0.4, 1]); c = tint(base, g, 26, amt, seed); q[:, 2] *= 0.55; w = nz(q, 4.2, seed + 1)                       # long soft folds, across the cloth
        c = c * (1 - fold * 0.55 * smooth(0.12, 0.5, w))[:, None] if dk is None else mixc(c, dk, fold * smooth(0.12, 0.5, w))
        return mixc(c, 0xffffff, 0.1 * smooth(-0.2, -0.5, w))
    return f
def over(base, *layers):
    """paint over cloth: layers of (mask(x, z, y), colour, strength), on the upper side"""
    def f(g, n):
        c = base(g, n); x, z, y = g[:, 0], g[:, 2], g[:, 1]
        for mk, col, k in layers: c = mixc(c, col, (mk(x, z, y) & (n[:, 1] > -0.2)) * k)
        return c
    return f
def torso(w=0.27, hem=0.29, L=0.5, neck=0.1, dip=0.07, top=-0.5, short=None):
    arm = [(top + 0.05, w * 0.86), (top + 0.1, w), (top + 0.28, w - 0.012)] if short is None else [(top + 0.045, w * 0.86), (top + 0.13, w + short * 0.62), (top + 0.2 + short * 0.5, w + short), (top + 0.3 + short * 0.5, w + short * 0.48), (top + 0.27, w - 0.005)]
    h = [(top + dip, 0.0), (top + dip * 0.6, neck * 0.7), (top, neck)] + arm + [(0.1, (w + hem) / 2 - 0.012), (L, hem)]
    return h + [(x, -z) for x, z in reversed(h[1:])]
def dress(key, L, wide=1.2, **k):
    """a top is cut wider than it is modelled"""
    for o in F.P['main']: xform(o, S(1, 1, wide))
    done(key, L, tpm=66, max_size=152, poly=3000, **k)
def back(col, neck=0.1, dip=0.07, tag=0xf4efe0, top=-0.5):
    """the inside of the back, seen through the neck, and its label"""
    flat([(top - 0.012, neck), (top + dip + 0.05, neck * 0.9), (top + dip + 0.05, -neck * 0.9), (top - 0.012, -neck)], 0.035, col, wr=0.004)
    bx((top + 0.02, 0.04, 0), (0.03, 0.01, 0.055), tag, MC, b=0.002)
def neckband(col, neck=0.1, dip=0.07, r=0.017, y=0.075, top=-0.5, edge=None, v=False):
    p = [(top - 0.004, y - 0.03, neck), (top + dip * (0.4 if v else 0.62), y, neck * (0.6 if v else 0.72)), (top + dip, y + 0.008, 0), (top + dip * (0.4 if v else 0.62), y, -neck * (0.6 if v else 0.72)), (top - 0.004, y - 0.03, -neck)]
    tu(p, r, col, MC, segs=6, edge=edge); tu([(top - 0.004, y - 0.03, neck), (top - 0.02, y - 0.03, 0), (top - 0.004, y - 0.03, -neck)], r, col, MC, segs=6, edge=edge)
def sleeve(pts, r0, r1, col, h=0.042, cuff=None, cw=0.05, n=16, edge=None):
    """a sleeve lying where it fell, and its cuff"""
    ob = sweep('sl', pts if len(pts) < 3 else [tuple(p) for p in catmull(pts, n)[0]], lambda t: ellipse(h * (1 - 0.25 * t), (r0 + (r1 - r0) * t) * 1.12, 12), n=n); dense(ob, 0.026); displace(ob, lambda g, nn: 0.012 * nz(g, 9, 4))
    put(ob, F.MC, col, edge=edge, lo=0.86, hi=0.2)
    if cuff is not None:
        a, b = np.array(pts[-2], float), np.array(pts[-1], float); d = (b - a) / np.linalg.norm(b - a)
        o2 = sweep('cf', [tuple(b - d * cw), tuple(b + d * 0.008)], lambda t: ellipse(h * 0.86, r1 * 1.1, 10), n=4); put(o2, F.MC, cuff, edge=edge)
def collar(col, neck=0.1, y=0.08, top=-0.5, edge=None, L=0.12, sp=0.035):
    """two points of a shirt collar"""
    for s in (-1, 1): flat([(top - 0.02, s * neck), (top - 0.035, s * 0.02), (top + 0.03, s * sp), (top + L, s * (neck * 0.75)), (top + 0.045, s * (neck + 0.035))], 0.026, col, y0=y - 0.02, wr=0.003, soft=0.02, edge=edge, d=0.06)
def buttons(xs, z=0.0, y=0.1, r=0.014, col=0xf4f0e4):
    for x in xs: cy((x, y, z), r, 0.014, col, MP, segs=8, edge=0xffffff)
def pocket(x, z, w, h, col, y=0.085, edge=None, flap=None):
    flat([(x - h / 2, z - w / 2), (x + h / 2 - 0.02, z - w / 2), (x + h / 2, z), (x + h / 2 - 0.02, z + w / 2), (x - h / 2, z + w / 2)], 0.022, col, y0=y, wr=0.002, soft=0.02, edge=edge)
    if flap is not None: bx((x - h / 2 + 0.02, y + 0.022, z), (0.05, 0.012, w + 0.012), flap, MC, b=0.004, edge=edge)
LO = [(-0.42, 0.05, 0.24), (-0.18, 0.05, 0.36), (0.08, 0.045, 0.39), (0.3, 0.04, 0.37)]   # a long one down the side
def two(pts): return pts, [(x, y, -z) for x, y, z in pts]

def tshirt():
    go(); W = 0xe2ddcc; f = fab(W, 1)
    sun = lambda x, z, y: (np.hypot(x + 0.08, z) < 0.105); bars = lambda x, z, y: (np.hypot(x + 0.08, z) < 0.105) & (x > -0.07) & (np.sin(x * 190) > 0.1)
    back(0xb8b2a0); flat(torso(short=0.16), 0.085, over(f, (lambda x, z, y: np.abs(np.abs(z) - 0.5 + (x + 0.12) * 0.55) < 0.008, 0x9a9482, 0.0), (sun, 0xe0762c, 0.9), (bars, W, 0.95), (lambda x, z, y: (np.abs(x - 0.075) < 0.014) & (np.abs(z) < 0.11), 0x3a6a8a, 0.8), (lambda x, z, y: np.abs(x - 0.47) < 0.006, 0x9a9482, 0.8)), edge=0xfffaf0)
    neckband(0xcfc9b6, edge=0xfffaf0); dress('tshirt', 0.36)
def tshirt_stripe():
    go(); f = over(fab(0xe4e2d8, 2), (lambda x, z, y: np.sin(x * 62 + 0.4) > 0.15, 0x2c4a86, 0.95))
    back(0x223a68, neck=0.12, dip=0.06); flat(torso(w=0.28, hem=0.27, neck=0.12, dip=0.06), 0.08, f, seed=5, edge=0xd8e4f8)
    for s in two([(-0.42, 0.045, 0.25), (-0.3, 0.05, 0.33), (-0.2, 0.08, 0.3), (-0.1, 0.1, 0.17)]): sleeve(s, 0.09, 0.085, f, cuff=0x2c4a86, cw=0.02)
    neckband(0x2c4a86, neck=0.12, dip=0.06, edge=0xa8bce0); pocket(-0.2, 0.14, 0.1, 0.11, 0x2c4a86, edge=0xa8bce0); dress('tshirt_stripe', 0.34)
def shirt_office():
    go(); B = 0xa8c0d8; f = over(fab(B, 3), (lambda x, z, y: np.sin(z * 170) > 0.86, 0x6a8ab4, 0.6), (lambda x, z, y: np.abs(np.abs(z) - 0.028) < 0.005, 0x6a86a8, 0.8))
    back(0x7a94b0, dip=0.09); flat(torso(dip=0.09, hem=0.27), 0.09, f, seed=3, edge=0xe8f4ff)
    for i, s in enumerate(two([(-0.42, 0.05, 0.24), (-0.22, 0.07, 0.34), (-0.02, 0.105, 0.22), (0.09, 0.12, 0.02)])): sleeve([(x + i * 0.09, y + i * 0.01, z) for x, y, z in s] if i else s, 0.085, 0.06, f, h=0.04, cuff=0xc8dcf0, cw=0.06, edge=0xe8f4ff)
    collar(0xc0d6ec, edge=0xffffff); buttons([-0.36, -0.24, -0.12, 0.28, 0.4], y=0.098); pocket(-0.24, 0.15, 0.12, 0.12, 0x9ab4d0, edge=0xe8f4ff)
    for z, c in ((0.13, 0x20242c), (0.165, 0xb83028)): cy((-0.32, 0.115, z), 0.009, 0.1, c, MP, axis='x', segs=6)
    dress('shirt_office', 0.36)
def sweater():
    go(); R = 0xb8483e; rib = lambda g, n: mixc(tint(R, g, 20, 0.12), 0x5a1818, (np.sin((g[:, 2]) * 210) > 0.2) * 0.5)
    nord = lambda x, z, y: (np.abs(x + 0.2) < 0.055) & (np.abs(((z * 11) % 1) - 0.5) + np.abs(x + 0.2) * 9 < 0.5)
    f = over(fab(R, 4, 0.45, 0.2), (lambda x, z, y: (np.sin(x * 150 + np.abs(((z * 30) % 1) - 0.5) * 5) > 0.55), 0x742020, 0.5), (nord, 0xe8dcc0, 0.95), (lambda x, z, y: (np.abs(np.abs(x + 0.2) - 0.075) < 0.009), 0xe8dcc0, 0.95), (lambda x, z, y: (np.abs(np.abs(x + 0.2) - 0.1) < 0.008), 0x2a5a4a, 0.95))
    back(0x5a1a1a, dip=0.05); flat(torso(w=0.3, hem=0.27, dip=0.05, L=0.42), 0.12, f, wr=0.03, seed=7, edge=0xe08a80); flat([(0.4, 0.27), (0.5, 0.25), (0.5, -0.25), (0.4, -0.27)], 0.1, rib, wr=0.004, soft=0.03, edge=0xe08a80)
    for s in two([(-0.42, 0.06, 0.26), (-0.18, 0.09, 0.4), (0.06, 0.12, 0.3), (0.18, 0.14, 0.12)]): sleeve(s, 0.1, 0.07, f, h=0.06, cuff=0x7a2424, cw=0.07, edge=0xe08a80)
    neckband(0x7a2424, dip=0.05, r=0.028, y=0.095, edge=0xe08a80); dress('sweater', 0.36)
def hoodie():
    go(); G_ = 0x8490a0; f = fab(G_, 5, 0.45)
    flat(torso(w=0.29, hem=0.27, dip=0.04, neck=0.13, L=0.43, top=-0.36), 0.12, over(f, (lambda x, z, y: np.abs(z) < 0.007, 0xc8ccd0, 0.9)), wr=0.03, seed=9, edge=0xb8c4d0); flat([(0.42, 0.27), (0.5, 0.25), (0.5, -0.25), (0.42, -0.27)], 0.1, lambda g, n: mixc(tint(0x4a525c, g, 20, 0.1), 0x2c3238, (np.sin(g[:, 2] * 190) > 0.3) * 0.5), wr=0.004, soft=0.03, edge=0x9aa6b4)
    hd = ellipsoid('h', (-0.38, 0.09, 0), (0.17, 0.1, 0.19), None, 14); displace(hd, lambda g, n: 0.02 * nz(g, 7, 2)); put(hd, MC, f, edge=0xb8c4d0)
    inn = ellipsoid('i', (-0.345, 0.135, 0), (0.105, 0.07, 0.115), None, 12); put(inn, MC, lambda g, n: tint(0x2a3038, g, 14, 0.2)); to((-0.345, 0.162, 0), 0.115, 0.019, 0x8a94a0, MC, m=None, nu=22, nv=6, edge=0xc8d4e0)
    for s in (-1, 1): tu([(-0.24, 0.16, s * 0.05), (-0.17, 0.15, s * 0.07), (-0.09, 0.145, s * 0.06)], 0.01, 0xe8e4d8, MC, segs=5); cy((-0.075, 0.142, s * 0.059), 0.012, 0.035, STEEL, MS, axis='x', segs=6)
    flat([(0.12, 0.09), (0.36, 0.19), (0.36, -0.19), (0.12, -0.09)], 0.03, fab(0x5c6672, 6, 0.3), y0=0.115, wr=0.006, soft=0.02, edge=0xb8c4d0)
    for s in two([(-0.28, 0.06, 0.26), (-0.06, 0.06, 0.39), (0.16, 0.055, 0.41), (0.36, 0.05, 0.38)]): sleeve(s, 0.095, 0.07, f, h=0.06, cuff=0x4a525c, cw=0.07, edge=0xb8c4d0)
    dress('hoodie', 0.37)
def scrubs_top():
    go(); T_ = 0x3f9a92; f = over(fab(T_, 8), (lambda x, z, y: np.abs(x - 0.46) < 0.005, 0x1f5a56, 0.8), (lambda x, z, y: (np.abs(np.abs(z) - 0.24) < 0.004) & (x > 0.3), 0x1f5a56, 0.8))
    back(0x2a6a64, neck=0.12, dip=0.19); flat(torso(w=0.28, hem=0.3, neck=0.12, dip=0.19, short=0.17), 0.08, f, seed=11, edge=0xa8e4dc)
    neckband(0x2f7d76, neck=0.12, dip=0.19, v=True, edge=0xa8e4dc); pocket(-0.14, 0.15, 0.14, 0.14, 0x4aaaa2, edge=0xc8f4ec); pocket(0.28, -0.15, 0.16, 0.16, 0x4aaaa2, edge=0xc8f4ec)
    cy((-0.22, 0.12, 0.13), 0.01, 0.12, 0xf0ece0, MP, axis='x', segs=6); cy((-0.29, 0.12, 0.13), 0.011, 0.03, 0xc03a24, MP, axis='x', segs=6); dress('scrubs_top', 0.36)
def security_uniform():
    go(); N = 0x4c5f9a; f = fab(N, 9, 0.45); back(0x1a2238, dip=0.08); flat(torso(dip=0.08, hem=0.27), 0.09, over(f, (lambda x, z, y: np.abs(np.abs(z) - 0.03) < 0.004, 0x141a2c, 0.9)), seed=13, edge=0x7a8cb8)
    for s in two(LO): sleeve(s, 0.09, 0.065, f, cuff=0x1e2840, cw=0.06, edge=0x7a8cb8)
    collar(0x34426a, edge=0x8a9cc8); flat([(-0.42, 0.022), (-0.37, 0.028), (0.06, 0.05), (0.12, 0.0), (0.06, -0.05), (-0.37, -0.028), (-0.42, -0.022)], 0.03, fab(0x15161c, 2), y0=0.085, wr=0.003, soft=0.02, edge=0x5a6070)
    for s in (-1, 1): pocket(-0.2, s * 0.155, 0.13, 0.13, 0x34426a, edge=0x7a8cb8, flap=0x3c4c78); bx((-0.42, 0.085, s * 0.19), (0.07, 0.02, 0.1), 0x1e2840, MC, b=0.004, edge=0xd8a038)
    st = [(math.cos(i / 10 * math.tau) * (0.055 if i % 2 == 0 else 0.028) - 0.33, math.sin(i / 10 * math.tau) * (0.055 if i % 2 == 0 else 0.028) + 0.155) for i in range(10)]; ex(st[::-1], 0.022, BRASS, MS, T(0, 0.095, 0), edge=0xfff0b0); ball((-0.33, 0.12, 0.155), 0.018, BRASS, MS, n=6)
    bx((-0.31, 0.105, -0.155), (0.03, 0.012, 0.1), 0xf0e8d0, MP, b=0.002, edge=0xffffff); dress('security_uniform', 0.37)
def coat_winter():
    go(); O = 0x7c8a4a; q = lambda x, z, y: np.abs(((x + 0.5) * 8.0) % 1 - 0.5) > 0.44
    f = over(fab(O, 10, 0.35), (q, 0x343c1c, 0.75)); ob_h = torso(w=0.31, hem=0.32, dip=0.03, neck=0.12, top=-0.36)
    b = flat(ob_h, 0.15, f, wr=0.02, seed=15, soft=0.1, edge=0xb8c088); displace(b, lambda g, n: 0.022 * np.abs(np.sin((g[:, 0] + 0.5) * 8 * math.pi)) * (n[:, 1] > 0))
    bx((0.07, 0.165, 0), (0.82, 0.02, 0.05), 0x4a522a, MC, b=0.005, edge=0x9aa468, d=0.06); [cy((x, 0.18, 0.0), 0.02, 0.015, BRASS, MS, segs=8, edge=0xffe8a0) for x in (-0.24, -0.04, 0.16, 0.36)]
    for s in two([(-0.28, 0.075, 0.28), (-0.06, 0.075, 0.42), (0.16, 0.07, 0.44), (0.36, 0.06, 0.41)]): sleeve(s, 0.115, 0.09, f, h=0.075, cuff=0x4a522a, cw=0.06, edge=0xb8c088)
    hd = ellipsoid('h', (-0.38, 0.1, 0), (0.17, 0.11, 0.21), None, 12); put(hd, MC, f, edge=0xb8c088); ball((-0.34, 0.15, 0), (0.1, 0.065, 0.12), 0x2c3018, MC, n=10)
    fur = torus('fur', 0.14, 0.05, 40, 8, (-0.34, 0.17, 0)); displace(fur, lambda g, n: 0.035 * nz(g, 26, 5)); put(fur, MC, lambda g, n: hexmix(0x8a6a44, 0xe8d0a4, smooth(-0.3, 0.3, nz(g, 30, 6))), edge=0xfff0d0)
    for s in (-1, 1): pocket(0.24, s * 0.18, 0.17, 0.18, 0x5a6436, y=0.14, edge=0xb8c088, flap=0x747e4a)
    dress('coat_winter', 0.4, wide=1.1)
def vest_hiviz():
    go(); Y_ = 0xc6d820; f = fab(Y_, 12, 0.35)
    half = [(-0.24, 0.02), (-0.5, 0.11), (-0.5, 0.21), (-0.36, 0.2), (-0.22, 0.27), (0.1, 0.29), (0.5, 0.3), (0.5, 0.012)]; sil = lambda x, z, y: (np.abs(x - 0.3) < 0.045) | (np.abs(x - 0.02) < 0.045) | ((np.abs(np.abs(z) - 0.16) < 0.035) & (x < 0.02))
    flat([(-0.52, 0.12), (-0.52, -0.12), (-0.1, -0.1), (-0.1, 0.1)], 0.03, 0x8a981a, wr=0.004)
    for s in (-1, 1): flat([(x, s * z) for x, z in half], 0.07, over(f, (lambda x, z, y: (np.abs(np.abs(x - 0.16) - 0.19) < 0.012) | (np.abs(np.abs(x - 0.16) - 0.095) < 0.012), 0xf07818, 0.9), (sil, 0xd8dee4, 0.95), (lambda x, z, y: sil(x, z, y) & (((x + z) * 40) % 1 > 0.6), 0x9aa6b0, 0.5)), wr=0.014, seed=16 + s, edge=0xf8ffa0)
    for x in (-0.14, 0.12, 0.42): bx((x, 0.075, 0), (0.05, 0.012, 0.07), 0x20242a, MP, b=0.003)
    pocket(-0.1, 0.2, 0.09, 0.1, 0xaebe18, y=0.06, edge=0xf8ffa0); dress('vest_hiviz', 0.34)
def lab_coat():
    go(); W = 0xd8dad6; f = over(fab(W, 14, 0.35), (lambda x, z, y: (np.abs(z - 0.012) < 0.004) & (x > -0.18), 0x7a8288, 0.9))
    back(0x8a949a, neck=0.09, dip=0.22, top=-0.5); flat([(-0.5, 0.06), (-0.28, 0.0), (-0.5, -0.06)], 0.05, fab(0x5a88b0, 1), wr=0.004)
    flat(torso(w=0.23, hem=0.29, neck=0.09, dip=0.24), 0.08, f, seed=18, edge=0xffffff); [flat([(-0.51, s * 0.085), (-0.4, s * 0.16), (-0.35, s * 0.115), (-0.31, s * 0.15), (-0.24, s * 0.012), (-0.3, s * 0.02)], 0.028, 0xe6e8e4, y0=0.066, wr=0.002, soft=0.02, edge=0xffffff) for s in (-1, 1)]
    for s in two([(-0.43, 0.045, 0.21), (-0.2, 0.045, 0.32), (0.02, 0.04, 0.36), (0.24, 0.035, 0.36)]): sleeve(s, 0.075, 0.06, f, h=0.045, cuff=0xc4c8c6, cw=0.03, edge=0xffffff)
    buttons([-0.18, -0.02, 0.14], z=0.03, y=0.085, col=0x4a5058); pocket(-0.14, 0.14, 0.11, 0.12, 0xc8ccca, y=0.07, edge=0xffffff); [pocket(0.2, s * 0.16, 0.14, 0.17, 0xc8ccca, y=0.07, edge=0xffffff) for s in (-1, 1)]
    for z, c in ((0.115, 0x2a5aa8), (0.14, 0xb83028), (0.165, 0x20242c)): cy((-0.21, 0.1, z), 0.008, 0.09, c, MP, axis='x', segs=6)
    bx((-0.16, 0.085, -0.14), (0.06, 0.012, 0.1), 0x3a9a88, MP, b=0.003, edge=0xffffff); bx((-0.155, 0.092, -0.14), (0.03, 0.01, 0.075), 0xf4f0e0, MP, b=0.001); dress('lab_coat', 0.42, wide=1.12)
def pajamas():
    go(); P_ = 0x7a9cc8; dot = lambda x, z, y: ((np.hypot(((x * 9) % 1) - 0.5, ((z * 9 + np.floor(x * 9) * 0.5) % 1) - 0.5)) < 0.2)
    f = over(fab(P_, 15), (dot, 0xf4ecc8, 0.95)); back(0x4a6890, dip=0.12); flat(torso(dip=0.12, hem=0.3, w=0.28, L=0.3), 0.085, over(f, (lambda x, z, y: np.abs(np.abs(z) - 0.018) < 0.005, 0xf4f0e0, 0.95)), seed=20, edge=0xd8e8ff)
    for s in two([(-0.42, 0.05, 0.25), (-0.22, 0.05, 0.36), (-0.02, 0.045, 0.39), (0.16, 0.04, 0.37)]): sleeve(s, 0.09, 0.078, f, cuff=0xf4f0e0, cw=0.02)
    collar(0x8aacd8, edge=0xfffff0, L=0.14); buttons([-0.3, -0.16, -0.02, 0.12], y=0.095, r=0.017); pocket(-0.16, 0.16, 0.12, 0.12, 0x8aacd8, edge=0xfffff0)
    flat([(0.26, 0.24), (0.36, 0.29), (0.5, 0.26), (0.5, -0.24), (0.38, -0.28), (0.26, -0.25)], 0.07, f, y0=0.0, wr=0.02, seed=4, edge=0xd8e8ff); dress('pajamas', 0.36)
def janitor_uniform():
    go(); B = 0x6a8c9e; f = fab(B, 17, 0.4); half = [(-0.44, 0.0), (-0.47, 0.06), (-0.5, 0.08), (-0.46, 0.17), (-0.42, 0.2), (-0.26, 0.19), (-0.06, 0.175), (0.06, 0.2), (0.5, 0.2), (0.5, 0.05), (0.12, 0.012), (0.09, 0.0)]
    back(0x2c3c48, neck=0.08, dip=0.08); flat(half + [(x, -z) for x, z in reversed(half[1:-1])], 0.075, over(f, (lambda x, z, y: (np.abs(z) < 0.005) & (x < 0.08), 0xd8c080, 0.95), (lambda x, z, y: (np.abs(x + 0.055) < 0.018), 0x34444f, 0.8), (lambda x, z, y: (np.hypot(x - 0.3, np.abs(z) - 0.12) < 0.05), 0x5c7484, 0.9)), wr=0.016, seed=22, edge=0xa0b8c8)
    for s in two([(-0.44, 0.04, 0.17), (-0.28, 0.04, 0.27), (-0.12, 0.035, 0.31), (0.02, 0.03, 0.3)]): sleeve(s, 0.062, 0.05, f, h=0.04, cuff=0x3a4c58, cw=0.03, edge=0xa0b8c8)
    collar(0x5c7484, neck=0.075, y=0.07, L=0.1, sp=0.03, edge=0xb8d0e0); [pocket(-0.27, s * 0.105, 0.1, 0.1, 0x54697a, y=0.065, edge=0xa0b8c8, flap=0x5c7484) for s in (-1, 1)]; bx((-0.36, 0.085, 0.11), (0.03, 0.01, 0.085), 0xc03a24, MC, b=0.002, edge=0xf4e8d0)
    for x in (0.465,): [bx((x, 0.04, s * 0.125), (0.05, 0.085, 0.165), 0x3a4c58, MC, b=0.02, edge=0xa0b8c8) for s in (-1, 1)]
    done('janitor_uniform', 0.42, tpm=66, max_size=152, poly=2800)
def jacket_denim():
    go(); D = 0x3c629c; f = over(fab(D, 19, 0.4, 0.2), (lambda x, z, y: np.sin((x + z) * 190) > 0.5, 0x6a90c8, 0.35)); st = lambda x, z, y: ((np.abs(x + 0.24) < 0.006) | (np.abs(np.abs(z) - 0.045) < 0.005) | ((np.abs(np.abs(z) - 0.12 - (x + 0.24) * -0.08) < 0.005) & (x > -0.24))) & (np.sin((x + z) * 260) > -0.3)
    back(0x23406c, dip=0.07); flat(torso(w=0.29, hem=0.27, dip=0.07, L=0.36), 0.1, over(f, (st, 0xe8923a, 0.95)), seed=24, edge=0xa8c4f0); flat([(0.35, 0.275), (0.43, 0.27), (0.43, -0.27), (0.35, -0.275)], 0.09, over(fab(0x31538a, 3), (lambda x, z, y: np.abs(x - 0.365) < 0.005, 0xe8923a, 0.9)), wr=0.003, soft=0.02, edge=0xa8c4f0)
    for s in two([(-0.42, 0.055, 0.25), (-0.18, 0.055, 0.37), (0.06, 0.05, 0.41), (0.27, 0.045, 0.39)]): sleeve(s, 0.095, 0.07, f, h=0.055, cuff=0x31538a, cw=0.06, edge=0xa8c4f0)
    collar(0x4a74b4, edge=0xc8dcff, L=0.14); buttons([-0.34, -0.2, -0.06, 0.08, 0.22, 0.39], y=0.108, r=0.017, col=0xd88a3a); [pocket(-0.15, s * 0.165, 0.13, 0.14, 0x44699f, y=0.09, edge=0xe8a058, flap=0x4a74b4) for s in (-1, 1)]; [buttons([-0.2], z=s * 0.165, y=0.13, r=0.012, col=0xd88a3a) for s in (-1, 1)]
    ex([(-0.2, -0.05), (-0.13, -0.03), (-0.13, 0.03), (-0.2, 0.05)][::-1], 0.012, 0xc03a24, MC, T(0.38, 0.1, 0.18), edge=0xffd8a0); dress('jacket_denim', 0.37)

def jacket_leather():
    go(); L_ = 0x7a4a34; f = over(fab(L_, 31, 0.35, 0.18), (lambda x, z, y: np.abs(np.abs(z) - 0.12 - (x + 0.2) * 0.05) < 0.005, 0x3a1e14, 0.8)); back(0x8a3428, dip=0.06)
    flat(torso(w=0.29, hem=0.28, dip=0.06, L=0.36), 0.11, f, seed=41, edge=0xe0b090); flat([(0.35, 0.28), (0.43, 0.27), (0.43, -0.27), (0.35, -0.28)], 0.1, lambda g, n: mixc(tint(0x4a2c20, g, 20, 0.1), 0x2a1610, (np.sin(g[:, 2] * 190) > 0.2) * 0.6), wr=0.003, soft=0.02, edge=0xc89878)
    k = mark(); [bx((-0.3 + i * 0.036, 0.118, 0.05 - i * 0.004), (0.02, 0.012, 0.03), 0xd8dce0, MS, b=0.002, edge=0xffffff) for i in range(18)]; since(k, np.eye(4))
    for s in two([(-0.42, 0.06, 0.25), (-0.18, 0.06, 0.38), (0.06, 0.055, 0.42), (0.27, 0.05, 0.4)]): sleeve(s, 0.1, 0.07, f, h=0.06, cuff=0x4a2c20, cw=0.06, edge=0xe0b090)
    for s in (-1, 1): flat([(-0.52, s * 0.09), (-0.4, s * 0.2), (-0.33, s * 0.13), (-0.29, s * 0.18), (-0.18, s * 0.06), (-0.3, s * 0.03)], 0.03, fab(0x8e5a40, 3, 0.2), y0=0.085, wr=0.002, soft=0.02, edge=0xf0c8a8); [cy((x, 0.125, s * z), 0.012, 0.012, 0xd8dce0, MS, segs=6) for x, z in ((-0.38, 0.17), (-0.27, 0.155))]
    for z, a in ((0.17, 0.5), (-0.17, -0.5)): k = mark(); bx((0, 0, 0), (0.15, 0.012, 0.02), 0xd8dce0, MS, b=0.002, edge=0xffffff); since(k, M(T(0.12, 0.112, z), RY(a)))
    dress('jacket_leather', 0.37)
def suit(key, col, seam, cuff, sd, extra, hood=False):
    """a one-piece, arms down its sides; extra() pins on what is its own"""
    go(); f = fab(col, sd, 0.35); half = [(-0.44, 0.0), (-0.47, 0.06), (-0.5, 0.08), (-0.46, 0.17), (-0.42, 0.2), (-0.26, 0.19), (-0.06, 0.18), (0.06, 0.205), (0.5, 0.21), (0.5, 0.05), (0.12, 0.012), (0.09, 0.0)]
    back(cuff, neck=0.08, dip=0.08); flat(half + [(x, -z) for x, z in reversed(half[1:-1])], 0.08, over(f, *seam), wr=0.02, seed=sd + 1, edge=0xfff0b0)
    for s in two([(-0.44, 0.04, 0.17), (-0.26, 0.04, 0.28), (-0.08, 0.035, 0.33), (0.08, 0.03, 0.31)]): sleeve(s, 0.066, 0.055, f, h=0.045, cuff=cuff, cw=0.03, edge=0xfff0b0)
    extra(f); done(key, 0.42, tpm=66, max_size=152, poly=2900)
def hazmat_suit():
    Y_ = 0xf0b81c; tape = 0x3a4048
    def extra(f):
        hd = ellipsoid('h', (-0.5, 0.1, 0), (0.15, 0.1, 0.16), None, 14); put(hd, MC, f, edge=0xfff0b0); vs = ellipsoid('v', (-0.475, 0.15, 0), (0.09, 0.062, 0.12), None, 12); put(vs, MS, lambda g, n: mixc(tint(0x4a7a8c, g, 6, 0.1), 0xe8ffff, (np.abs(((g[:, 0] * 6 + g[:, 2] * 9) % 1) - 0.5) < 0.12) * 0.8), edge=0xffffff); to((-0.475, 0.165, 0), 0.105, 0.016, tape, MC, m=S(0.8, 1, 1.1), nu=24, nv=6, edge=0x9aa8b4)
        [bx((0.475, 0.045, s * 0.13), (0.07, 0.1, 0.2), 0x2c3036, MP, b=0.03, edge=0x9aa8b4, d=0.05) for s in (-1, 1)]; cy((-0.24, 0.11, -0.09), 0.035, 0.012, 0x2a5a8a, MP, segs=14, edge=0xc0e0ff); bx((-0.24, 0.118, -0.09), (0.03, 0.01, 0.012), 0xf4f0e0, MP, b=0.001)
        for s in (-1, 1): ball((0.13, 0.05, s * 0.32), (0.055, 0.035, 0.045), 0x2c3036, MP, n=8, edge=0x9aa8b4)
    suit('hazmat_suit', Y_, [(lambda x, z, y: np.abs(z) < 0.018, tape, 0.9), (lambda x, z, y: np.abs(x + 0.03) < 0.018, tape, 0.9), (lambda x, z, y: np.abs(x - 0.38) < 0.016, tape, 0.85)], tape, 43, extra)
def prison_jumpsuit():
    def extra(f):
        collar(0xf09a30, neck=0.075, y=0.07, L=0.1, sp=0.03, edge=0xffe0a0); buttons([-0.36, -0.26, -0.16, -0.04], y=0.092, r=0.013); bx((-0.27, 0.09, 0.105), (0.055, 0.012, 0.13), 0xf4f0e0, MC, b=0.002, edge=0xffffff); [bx((-0.27, 0.098, 0.06 + i * 0.022), (0.03, 0.008, 0.009), 0x20242a, MC, b=0.001) for i in range(5)]; k = mark(); bx((0, 0, 0), (0.012, 0.008, 0.14), 0xc02a20, MC, b=0.001); since(k, M(T(-0.27, 0.104, 0.105), RY(0.25)))
        pocket(-0.27, -0.105, 0.1, 0.1, 0xf09a30, y=0.068, edge=0xffe0a0, flap=0xf8ac48); [bx((0.475, 0.04, s * 0.13), (0.04, 0.085, 0.17), 0xc86818, MC, b=0.02, edge=0xffe0a0) for s in (-1, 1)]; pocket(0.26, 0.14, 0.11, 0.13, 0xf09a30, y=0.068, edge=0xffe0a0)
    suit('prison_jumpsuit', 0xf08a1c, [(lambda x, z, y: (np.abs(z) < 0.005) & (x < 0.08), 0x7a3c10, 0.9), (lambda x, z, y: np.abs(x + 0.055) < 0.02, 0xc86818, 0.8), (lambda x, z, y: np.abs(np.abs(z) - 0.185) < 0.014, 0xf4ecd8, 0.95)], 0xc86818, 45, extra)
def guard_uniform():
    go(); G_ = 0x8a9098; f = fab(G_, 47, 0.4); back(0x50565e, dip=0.09); flat(torso(dip=0.09, hem=0.27), 0.09, over(f, (lambda x, z, y: np.abs(np.abs(z) - 0.028) < 0.004, 0x5a6068, 0.9), (lambda x, z, y: np.abs(np.abs(z) - 0.15) < 0.004, 0x6a7078, 0.7)), seed=48, edge=0xe0e8f0)
    for s in two([(-0.42, 0.05, 0.24), (-0.2, 0.05, 0.36), (0.04, 0.045, 0.4), (0.26, 0.04, 0.38)]): sleeve(s, 0.088, 0.065, f, cuff=0x50565e, cw=0.05, edge=0xe0e8f0)
    collar(0x9aa0a8, edge=0xffffff); buttons([-0.34, -0.22, -0.1, 0.02], y=0.1, r=0.013, col=0xd8a838); [pocket(-0.2, s * 0.155, 0.13, 0.12, 0x9aa0a8, edge=0xffffff, flap=0xa8aeb6) for s in (-1, 1)]; [bx((-0.42, 0.085, s * 0.19), (0.07, 0.02, 0.1), 0x50565e, MC, b=0.004, edge=0xd8a838) for s in (-1, 1)]
    bx((-0.3, 0.115, 0.155), (0.025, 0.01, 0.1), 0x4a5058, MC, b=0.002, edge=0xc8d0d8)                                # where the name tape was
    bx((0.2, 0.1, 0), (0.09, 0.03, 0.6), 0x24262c, MC, b=0.008, edge=0x8a929c, d=0.05); bx((0.2, 0.122, 0), (0.1, 0.02, 0.11), BRASS, MS, b=0.008, edge=0xfff0b0); bx((0.2, 0.13, 0), (0.05, 0.012, 0.055), 0x24262c, MC, b=0.002); [bx((0.215, 0.125, z), (0.13, 0.05, w), 0x2c2e36, MC, b=0.014, edge=0x8a929c) for z, w in ((-0.17, 0.09), (0.15, 0.07), (0.235, 0.05))]; cy((0.2, 0.14, 0.235), 0.02, 0.16, 0x3a3e46, MM, axis='x', segs=8, edge=0xa8b0ba)
    dress('guard_uniform', 0.37)

def legs(w=0.2, L=0.5, gap=0.02, foot=(0.24, 0.08), hip=0.235, top=-0.5, cr=-0.12):
    h = [(top, 0.0), (top, w), (top + 0.18, hip), (L, foot[0]), (L, foot[1]), (cr, gap), (cr - 0.03, 0.0)]; return h + [(x, -z) for x, z in reversed(h[1:-1])]
def waist(col, w=0.2, top=-0.5, y=0.045, h=0.075, edge=None, inside=0x20242a, W=0.06):
    bx((top + W / 2, y, 0), (W, h, 2 * w + 0.02), col, MC, b=0.02, edge=edge, d=0.05); bx((top - 0.004, y + 0.004, 0), (0.012, h * 0.5, 2 * w - 0.05), inside, MC, b=0.004)
def slacks():
    go(); K_ = 0x6e7282; f = over(fab(K_, 21, 0.4), (lambda x, z, y: np.abs(np.abs(z) - 0.135 - 0.02 * x) < 0.005, 0x9a9ca8, 0.8), (lambda x, z, y: np.sin(z * 150) > 0.9, 0x6a6c78, 0.6), (lambda x, z, y: (np.abs(z) < 0.005) & (x < -0.17), 0x24262e, 0.9))
    flat(legs(), 0.07, f, seed=26, edge=0x9a9cac); waist(0x565a68, edge=0x9a9cac); [bx((-0.47, 0.055, z), (0.085, 0.08, 0.022), 0x5a5c68, MC, b=0.004, edge=0xa8aab8) for z in (-0.15, -0.07, 0.07, 0.15)]; cy((-0.465, 0.09, 0), 0.016, 0.014, 0x20222a, MP, segs=8)
    for s in (-1, 1): tu([(-0.42, 0.072, s * 0.12), (-0.34, 0.07, s * 0.19), (-0.3, 0.055, s * 0.215)], 0.007, 0x24262e, MC, segs=4)
    done('slacks', 0.4, tpm=66, max_size=152, poly=2800)
def scrubs_pants():
    go(); T_ = 0x3f9a92; f = over(fab(T_, 23), (lambda x, z, y: np.abs(x - 0.46) < 0.005, 0x1f5a56, 0.8)); flat(legs(w=0.21, hip=0.26, foot=(0.29, 0.07), cr=-0.08), 0.085, f, wr=0.03, seed=28, edge=0xa8e4dc)
    wb = cyl('w', (-0.475, 0.045, 0), 0.05, 0.42, 14, None, bevel=0.01, axis='z'); displace(wb, lambda g, n: 0.012 * np.sin(g[:, 2] * 120)); put(wb, MC, 0x34857e, edge=0xa8e4dc)
    for s in (-1, 1): tu([(-0.44, 0.08, s * 0.015), (-0.4, 0.1, s * 0.07), (-0.35, 0.1, s * 0.05), (-0.43, 0.09, 0)], 0.009, 0xf0ece0, MC, segs=5); tu([(-0.43, 0.09, 0), (-0.34, 0.09, s * 0.025), (-0.25, 0.09, s * (0.05 + 0.02 * s))], 0.009, 0xf0ece0, MC, segs=5)
    pocket(0.02, 0.19, 0.12, 0.15, 0x4aaaa2, y=0.07, edge=0xc8f4ec); done('scrubs_pants', 0.39, tpm=66, max_size=152, poly=2800)
def shorts():
    go(); K_ = 0xa88c5a; f = over(fab(K_, 25, 0.4), (lambda x, z, y: (np.abs(z) < 0.006) & (x < 0.0), 0x6a5430, 0.8), (lambda x, z, y: np.abs(x - 0.34) < 0.006, 0x6a5430, 0.8)); o = legs(w=0.32, hip=0.38, foot=(0.43, 0.05), cr=0.05, L=0.38, top=-0.42); flat(o, 0.11, f, wr=0.03, seed=30, edge=0xecd8a8)
    waist(0x947a4c, w=0.32, top=-0.42, y=0.06, h=0.1, edge=0xecd8a8, W=0.075, inside=0x4a3a20); [bx((-0.38, 0.075, z), (0.1, 0.1, 0.03), 0xb89c68, MC, b=0.004, edge=0xecd8a8) for z in (-0.25, -0.12, 0.12, 0.25)]; cy((-0.38, 0.115, 0), 0.022, 0.016, 0x5a4020, MP, segs=8, edge=0xd8b888)
    for s in (-1, 1): pocket(0.14, s * 0.27, 0.2, 0.21, 0xb09462, y=0.095, edge=0xecd8a8, flap=0xb89c68); cy((0.075, 0.135, s * 0.27), 0.014, 0.014, 0x5a4020, MP, segs=8)
    done('shorts', 0.3)
def sweatpants():
    go(); G_ = 0x747884; f = over(fab(G_, 27, 0.4), (lambda x, z, y: (np.abs(np.abs(z) - 0.215 - 0.01 * x) < 0.009) | (np.abs(np.abs(z) - 0.182 - 0.01 * x) < 0.009), 0xeceae0, 0.95)); flat(legs(w=0.2, hip=0.25, foot=(0.25, 0.07), L=0.42), 0.1, f, wr=0.035, seed=32, edge=0xb8bcc8)
    waist(lambda g, n: mixc(tint(0x545862, g, 20, 0.1), 0x34383f, (np.sin(g[:, 2] * 190) > 0.2) * 0.6), w=0.2, y=0.05, h=0.1, edge=0xb8bcc8, W=0.075)
    for s in (-1, 1): bx((0.455, 0.04, s * 0.155), (0.09, 0.075, 0.13), lambda g, n: mixc(tint(0x545862, g, 20, 0.1), 0x34383f, (np.sin(g[:, 2] * 220) > 0.2) * 0.6), MC, b=0.02, edge=0xb8bcc8, d=0.035); tu([(-0.43, 0.105, s * 0.02), (-0.33, 0.115, s * 0.04), (-0.22, 0.11, s * 0.03)], 0.01, 0xeceae0, MC, segs=5)
    done('sweatpants', 0.4, tpm=66, max_size=152, poly=2800)
def skirt():
    go(); P_ = 0x7c3a66; rows = lambda u, v: (-0.36 + u * 0.78, 0.02 + (0.085 + 0.03 * u) * (0.55 + 0.45 * abs(math.sin(v * math.pi * 9))) * (1 - 0.6 * abs(2 * v - 1) ** 4), (v - 0.5) * (0.46 + 0.5 * u) * (1 + 0.0 * u))
    sheet(rows, 18, 64, lambda g, n, u, v: mixc(mixc(tint(P_, g, 16, 0.14), 0x3a1430, (np.abs(np.sin(v * math.pi * 9)) < 0.35) * 0.7), 0xe8b84a, (np.abs(u - 0.9) < 0.018) * 0.9), 0.03, edge=0xd890bc)
    waist(0x5c2848, w=0.22, top=-0.42, y=0.055, h=0.1, edge=0xd890bc, W=0.08, inside=0x2a1020); cy((-0.38, 0.105, 0.17), 0.022, 0.016, BRASS, MS, segs=10, edge=0xffe8a0); done('skirt', 0.32)
def jeans():
    go(); D = 0x34588e; fade = lambda x, z, y: np.hypot((x - 0.02) * 0.45, np.abs(z) - 0.14) < 0.06
    f = over(fab(D, 29, 0.4, 0.2), (fade, 0x7a9cd0, 0.55), (lambda x, z, y: np.sin((x + z) * 190) > 0.5, 0x5a80b8, 0.35), (lambda x, z, y: ((np.abs(np.abs(z) - 0.236 - 0.0 * x) < 0.006) | ((np.abs(z) < 0.008) & (x < -0.15))) & (np.sin(x * 260) > -0.3), 0xe8923a, 0.95))
    flat(legs(L=0.44), 0.08, f, seed=34, edge=0xa0bcec); waist(0x2c4c7c, edge=0xa0bcec); [bx((-0.47, 0.055, z), (0.085, 0.085, 0.024), 0x3c629c, MC, b=0.004, edge=0xe8923a) for z in (-0.16, -0.07, 0.07, 0.16)]; cy((-0.465, 0.095, 0), 0.02, 0.016, BRASS, MS, segs=10, edge=0xffe8a0)
    for s in (-1, 1):
        tu([(-0.43, 0.078, s * 0.09), (-0.36, 0.085, s * 0.13), (-0.33, 0.07, s * 0.21)], 0.009, 0xe8923a, MC, segs=5); ball((-0.42, 0.083, s * 0.095), 0.012, 0xd88a3a, MS, n=5); bx((0.465, 0.045, s * 0.16), (0.08, 0.085, 0.175), lambda g, n: tint(0x8aaad8, g, 20, 0.16), MC, b=0.02, edge=0xd8e8ff, d=0.05)
    done('jeans', 0.4, tpm=66, max_size=152, poly=2800)

def scarf():
    go(); R = 0xb03a34; st = lambda g, n, u, v: mixc(mixc(tint(R, g, 22, 0.16), 0xe8d8b0, ((u * 14) % 1 < 0.16) * 0.95), 0x5a1818, (np.sin(v * 60) > 0.6) * 0.35)
    ribbon(lambda t: (0.05 - 0.27 * math.cos(-0.9 + t * 7.6), 0.05 + 0.1 * t, 0.25 * math.sin(-0.9 + t * 7.6)), 0.17, lambda t: (0.75 * math.cos(-0.9 + t * 7.6), 0.55, -0.75 * math.sin(-0.9 + t * 7.6)), 60, st, nv=7, th=0.045, edge=0xf0a090)
    for i, (z, a) in enumerate(((0.06, 0.12), (-0.1, -0.2))):
        k = mark(); ribbon(lambda t: (t * 0.46, 0.13 * (1 - t) ** 2 + 0.03 + 0.015 * math.sin(t * 9), 0.0), 0.17, (0, 0.1, 1), 20, st, nv=7, th=0.045, edge=0xf0a090)
        for j in range(6): tu([(0.45, 0.035, -0.07 + j * 0.028), (0.54, 0.02, -0.078 + j * 0.031)], 0.011, (0xe8d8b0, R)[j % 2], MC, segs=4)
        since(k, M(T(0.16, 0, z), RY(a)))
    done('scarf', 0.3)
def bedsheet():
    go()                                                            # shaken into a loose fold, layer over layer, a corner slipping off
    pr = lambda g, n, u, v: mixc(mixc(tint(0xccd6e0, g, 14, 0.05), 0x6a90c0, (((v * 13) % 1) < 0.16) * 0.8), 0x8a98a8, smooth(0.2, 0.5, nz(g, 4, 3)) * 0.25)
    N = 5
    def path(t):
        q = t * N; i = min(N - 1, int(q)); f = q - i; s = 1 if i % 2 == 0 else -1; x = s * (f - 0.5) * 0.92; e = max(0.0, abs(f - 0.5) - 0.42) / 0.08; up = 0.085 * (i + (0.5 * e if f > 0.5 else -0.5 * e)); return (x * (1 - 0.02 * i), 0.03 + max(0, up) + 0.012 * math.sin(f * 7 + i), 0.0)
    ribbon(path, 0.6, lambda t: (0.04 * math.sin(t * 9), 0, 1), 110, pr, nv=34, th=0.055, edge=0xffffff)
    sheet(lambda u, v: (-0.1 + 0.55 * u, 0.43 + 0.02 * math.sin(u * 6) - 0.36 * smooth(0.55, 1, v), -0.2 + 0.56 * v + 0.05 * u * v + 0.02 * math.sin(u * 11) * v), 34, 40, pr, 0.028, edge=0xffffff); done('bedsheet', 0.34)
def blanket():
    go(); ta = lambda g, a, b: mixc(mixc(mixc(tint(0x9a2c2c, g, 18, 0.16), 0x2a3a2c, (np.abs(((a * 4) % 1) - 0.5) < 0.17) * 0.75), 0x2a3a2c, (np.abs(((b * 4) % 1) - 0.5) < 0.17) * 0.6), 0xe8c060, ((np.abs(((a * 4) % 1) - 0.5) < 0.03) | (np.abs(((b * 4) % 1) - 0.5) < 0.03)) * 0.8)
    pr = res([(0.05, 0), (0.215, 0), (0.235, 0.02), (0.235, 0.88), (0.215, 0.9), (0.05, 0.9), (0.05, 0)], 0.03); ob = lathe('r', pr, 34); k = mark()
    put(ob, MC, lambda g, n: np.where((np.abs(n[:, 1]) > 0.7)[:, None], mixc(tint(0xb04038, g, 18, 0.16), 0x3a1014, ((np.hypot(g[:, 0], g[:, 2]) * 20 + np.arctan2(g[:, 2], g[:, 0]) / math.tau) % 1 < 0.35) * 0.9), ta(g, g[:, 1], np.arctan2(g[:, 2], g[:, 0]) / 2.0)), edge=0xf0a888); since(k, M(T(-0.45, 0.235, 0), RZ(-math.pi / 2)))
    sheet(lambda u, v: (-0.44 + 0.88 * u, 0.02 + 0.2 * (1 - v) ** 3 + 0.01 * math.sin(u * 13), 0.2 + 0.26 * v), 30, 10, lambda g, n, u, v: ta(g, u * 0.9, v * 0.3), 0.03, edge=0xf0a888); [tu([(-0.42 + i * 0.056, 0.02, 0.45), (-0.425 + i * 0.057, 0.015, 0.52)], 0.011, (0xe8c060, 0xb04038)[i % 2], MC, segs=4) for i in range(16)]
    for x in (-0.24, 0.24): to((x, 0.235, 0), 0.245, 0.016, 0x5a3418, MC, m=M(RZ(math.pi / 2), S(1, 1.0, 1)), nu=30, nv=5, edge=0xc89a60); bx((x, 0.42, 0.17), (0.06, 0.07, 0.03), BRASS, MS, m=None, edge=0xffe8a0)
    done('blanket', 0.38)
def towel_item():
    go(); lo = lambda g, n, u, v: mixc(mixc(mixc(tint(0xb8d0cc, g, 60, 0.3, 2), 0x2f7a84, ((np.abs(u - 0.12) < 0.035) | (np.abs(u - 0.88) < 0.035)) * 0.95), 0x2f7a84, ((np.abs(u - 0.18) < 0.008) | (np.abs(u - 0.82) < 0.008)) * 0.9), 0x7a9a9a, smooth(0.15, 0.4, nz(g, 7, 2)) * 0.45)
    def path(t):                                                    # hung over a peg rail, one side lower
        a = (t - 0.47) * 2; return (0.0, 0.62 - 0.6 * abs(a) ** 1.15 - 0.04 * (1 - abs(a)), 0.17 * math.tanh(a * 5) + 0.05 * a)
    ribbon(path, 0.56, lambda t: (1, 0.0, 0.05 * math.sin(t * 12)), 44, lo, nv=20, th=0.045, edge=0xeefaf8)
    for i in range(14): x = -0.27 + i * 0.0415; tu([(x, 0.03, 0.225), (x + 0.004, -0.03, 0.235)], 0.009, 0xeaf4f0, MC, segs=4)
    cy((0, 0.555, 0.0), 0.03, 0.82, 0x9a6434, MW, axis='x', segs=12, edge=0xe8b878); [ball((s * 0.42, 0.555, 0), 0.045, 0xb07a40, MW, n=8, edge=0xf0c890) for s in (-1, 1)]; done('towel_item', 0.3)
def rag_dirty():
    go()                                                            # dropped in a heap, stiff with mud and worse
    def fn(u, v):
        x, z = (u - 0.5), (v - 0.5) * 0.8; r = math.hypot(x, z); a = math.atan2(z, x); f = math.sin(a * 4 + 0.4) * 0.5 + math.sin(a * 7 + 1.0) * 0.4
        y = 0.24 * math.exp(-((x + 0.16) / 0.13) ** 2 - ((z - 0.03) / 0.17) ** 2) + 0.3 * math.exp(-((x - 0.15) / 0.12) ** 2 - ((z + 0.05) / 0.15) ** 2) + 0.12 * f * f * smooth(0.05, 0.36, r) + 0.03 * abs(math.sin(x * 14 + z * 9)) + 0.015
        return (x * (0.92 + 0.12 * f) + 0.05 * math.sin(z * 9), y, z * (0.95 + 0.1 * f) + 0.04 * math.sin(x * 11))
    def col(g, n, u, v):
        c = tint(0xb8a67e, g, 16, 0.16, 1)
        for w, wd in ((0.12, 0.03), (0.2, 0.012), (0.88, 0.03), (0.8, 0.012)): c = mixc(c, 0x8a4a34, ((np.abs(u - w) < wd) | (np.abs(v - w) < wd)) * 0.7)
        c = mixc(c, 0x5c4022, smooth(0.0, 0.35, nz(g, 4, 6, 2)) * 0.85); return mixc(c, 0x861c14, smooth(0.05, 0.25, nz(g, 5, 21, 2)) * 0.92)
    sheet(fn, 44, 40, col, 0.02, edge=0xe8dab4); done('rag_dirty', 0.17)
def bandage_dirty():
    go(); bl = lambda g, n, u, v: mixc(mixc(mixc(tint(0xd2c4a4, g, 20, 0.12), 0xa8966e, (np.sin(u * 300) > 0.5) * 0.3), 0x6a4a28, smooth(0.0, 0.4, nz(g, 5, 4, 2)) * 0.6), 0x7a1810, smooth(0.35, 0.12, np.abs(((u * 3.2) % 1) - 0.5) + np.abs(v - 0.5) * 0.5) * 0.9)
    roll((-0.3, 0.15, 0), 0.15, 0.26, 0xcfc0a0, 0x7a6444, turns=5, stripe=(0x7a1810, 0.0, 0.18))
    ribbon(lambda t: (-0.3 + 0.95 * t - 0.12 * math.sin(t * 9), 0.02 + 0.09 * abs(math.sin(t * 8)) * (1 - 0.4 * t), 0.09 * math.sin(t * 5) + 0.14 * t), 0.25, lambda t: (0.35 * math.sin(t * 6), 0.12, 1), 56, bl, nv=8, th=0.022, edge=0xf0e4c8); done('bandage_dirty', 0.16)
def jump_rope():
    go()
    for i, (R, y) in enumerate(((0.36, 0.03), (0.33, 0.075), (0.37, 0.115))): ring_rope((0, y, 0), R, 0.024, 0xe05a8a, 0xf4e8ec, n=30, sz=0.72)
    for s, a in ((1, 0.5), (-1, -0.35)):
        k = mark(); la(res([(0, 0), (0.035, 0.005), (0.045, 0.04), (0.034, 0.1), (0.04, 0.2), (0.034, 0.28), (0.02, 0.3), (0, 0.3)]), wood(0xc88a48, 4 + s, 1), MW, segs=12, edge=0xffe0a8); [to((0, y, 0), 0.04, 0.009, 0x3a88c0, MP, nu=12, nv=4) for y in (0.07, 0.24)]; tu([(0, 0.29, 0), (0.0, 0.36, 0.02), (s * 0.05, 0.42, 0.06)], 0.022, 0xe05a8a, MC, segs=6); since(k, M(T(-0.05 + s * 0.12, 0.16, 0.12 + s * 0.05), RY(a), RZ(math.pi / 2), T(0, -0.15, 0)))
    done('jump_rope', 0.24)
def slippers():
    go()
    for s, a, dx in ((-1, 0.1, 0.0), (1, -0.14, 0.08)):
        k = mark(); sole = slab('s', 0.42, 0.155, 0.07, r=0.03, sq=2.8, step=0.03); put(sole, MC, lambda g, n: np.where((g[:, 1] < 0.035)[:, None], tint(0x5a4a50, g, 14, 0.14), tint(0xf0d8dc, g, 20, 0.14)), edge=0xffffff)
        up = ellipsoid('u', (-0.17, 0.07, 0), (0.27, 0.16, 0.185), None, 14); g = get_co(up); g[:, 1] = np.maximum(g[:, 1], 0.05); set_co(up, g); displace(up, lambda g, n: 0.022 * nz(g, 24, 3 + s)); put(up, MC, lambda g, n: hexmix(0xc86a8e, 0xf4b8cc, smooth(-0.3, 0.3, nz(g, 26, 6))), edge=0xffe4ec)
        ball((0.05, 0.1, 0), (0.09, 0.085, 0.13), 0x6a2c44, MC, n=10); to((0.055, 0.115, 0), 0.115, 0.032, 0xf8e4ea, MC, m=M(RZ(0.5), S(0.75, 1, 1.1)), nu=20, nv=6, edge=0xffffff); ball((-0.22, 0.235, 0), 0.055, 0xfff0f4, MC, n=8); since(k, M(T(dx, 0, s * 0.21), RY(a)))
    done('slippers', 0.28)
def belt():
    go(); lea = lambda g, n, u, v: mixc(mixc(tint(0x7a4420, g, 16, 0.2), 0xe0b070, (np.abs(np.abs(v - 0.5) - 0.36) < 0.05) * (np.sin(u * 500) > -0.2) * 0.8), 0x2c1408, ((u > 0.72) & (np.abs(((u * 22) % 1) - 0.5) < 0.16) & (np.abs(v - 0.5) < 0.12)) * 1.0)
    def path(t): a = t * 13.6; r = 0.16 + 0.017 * a; return (math.cos(a) * r, 0.1, math.sin(a) * r)
    ribbon(path, 0.17, (0, 1, 0), 120, lea, nv=7, th=0.026, edge=0xd89a58)
    a = 13.6; r = 0.16 + 0.017 * a; k = mark(); [bx((x, 0, 0), (0.028, 0.24, 0.035), BRASS, MS, b=0.01, edge=0xfff0b0) for x in (-0.085, 0.085)]; [bx((0, y, 0), (0.2, 0.028, 0.035), BRASS, MS, b=0.01, edge=0xfff0b0) for y in (-0.108, 0.108)]; cy((0.01, 0, 0.03), 0.012, 0.18, BRASS, MS, axis='x', segs=8)
    since(k, M(T(math.cos(a) * r + 0.03, 0.12, math.sin(a) * r + 0.05), RY(math.pi / 2 - a + 0.0))); done('belt', 0.2)
def build(key): globals()[key]()
