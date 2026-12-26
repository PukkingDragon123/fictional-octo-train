"""Round 43, second pass: what the crafting tables make. The shared pieces of fam_med / fam_mat / fam_elec / fam_sewn /
fam_flat (each a table's crafted things). Everything is modelled about one unit long with the small DSL of fam_build
and shrunk to its real size as it is exported, so the grain and the wear sit at one scale on all of them.
Item frame: resting on y = 0, centred, the long axis along x, its front toward +z."""
from ikit import *
import blkit as _bk
import fam_build as F
from fam_build import put, bx, cy, la, tu, to, ex, ball, riv, wood, rusty, leaf, OAK, PINE, DARKW, STEEL, IRON, BRASS, ENAM, TEAL, RED, YEL, GREEN
import random

LINEN, TWINE, PAPER = 0xdccfae, 0xb08a4e, 0xe9dfc4
_SC = [1.0]
_export = _bk.export
def _small(objs, tex, extra=None, jpeg=False):
    for o in objs: xform(o, S(_SC[0]))
    _export(objs, tex, extra, jpeg)
_bk.export = _small

def begin(ns):
    F.start(1.0)
    F.MC = material('bc', grain=(140, 0.14), ao=(0.03, 0.8), surf='matte')      # cloth and paper: kept light in their folds
    ns.update({k: getattr(F, k) for k in ('MW', 'MM', 'MP', 'MS', 'MC')})
def done(key, L, tpm=58, poly=2300, max_size=136, **kw):
    """join, sit it on the floor, bake the pixel look, export with its longest side L metres"""
    allp = [o for l in F.P.values() for o in l]
    ground(allp)
    lo, hi = bounds(allp); _SC[0] = L / float((hi - lo).max())
    F.model('item_' + key, tpm, poly, max_size, **kw)
def mark(): return len(F.P.get('main', []))
def since(k, m):
    """move everything made since mark() k"""
    for o in F.P['main'][k:]: xform(o, m)

def res(prof, step=0.03):
    """a lathe profile with its long runs split (paint is per vertex)"""
    out = [prof[0]]
    for a, b in zip(prof, prof[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out
def ang(g): return np.arctan2(g[:, 0], g[:, 2])          # 0 at the front (+z)
def label(c, g, y0, y1, half, base, art=None, edge=None, R=None):
    """a paper label round the front of a bottle: art(u, v) -> [(mask, colour)...] with u, v -1..1"""
    a = ang(g) / half; v = (g[:, 1] - y0) / (y1 - y0) * 2 - 1
    on = (np.abs(a) < 1) & (np.abs(v) < 1)
    if R is not None: on &= np.hypot(g[:, 0], g[:, 2]) > R
    c = np.where(on[:, None], C(base, len(g)) * (0.94 + 0.06 * nz(g, 30, 3))[:, None], c)
    if edge is not None: c = np.where((on & ((np.abs(v) > 0.84) | (np.abs(a) > 0.9)))[:, None], C(edge, len(g)), c)
    if art:
        for m, col in art(a, v): c = np.where((on & m)[:, None], C(col, len(g)), c)
    return c
def glass(col, g, n, hi=0.35, seed=0):
    """painted glass: deeper at the rims, a bright streak down one shoulder"""
    a = ang(g)
    c = tint(col, g, 9, 0.12, seed)
    c = mixc(c, 0xffffff, hi * smooth(0.16, 0.05, np.abs(a - 0.85)))
    c = mixc(c, 0xffffff, hi * 0.6 * smooth(0.1, 0.02, np.abs(a + 1.05)))
    return mixc(c, 0x0c1018, 0.35 * smooth(1.5, 2.6, np.abs(a)))

def sheet(fn, nu, nv, col, th=0.012, mat=None, edge=None, **k):
    """a piece of cloth or paper: fn(u, v) -> (x, y, z), u, v 0..1; col may take the (u, v) of its points"""
    k.setdefault('lo', 0.9); k.setdefault('hi', 0.16)
    rows = [[fn(u, v) for v in np.linspace(0, 1, nv)] for u in np.linspace(0, 1, nu)]
    ob = grid_mesh('sh', rows); solidify(ob, th)
    uu = np.repeat(np.linspace(0, 1, nu), nv); vv = np.tile(np.linspace(0, 1, nv), nu)
    def f(g, n):
        if len(g) == 2 * len(uu): u, v = np.tile(uu, 2), np.tile(vv, 2)
        elif len(g) == len(uu): u, v = uu, vv
        else:
            P0 = np.array([p for r in rows for p in r]); i = np.array([int(((P0 - q) ** 2).sum(1).argmin()) for q in g]); u, v = uu[i], vv[i]
        return col(g, n, u, v)
    return put(ob, mat or F.MC, f if callable(col) else col, edge=edge, **k)
def ribbon(path, w, wd, n, col, nv=5, th=0.012, **k):
    """a strip along path(t) with its width w along the vector wd (or wd(t))"""
    def fn(u, v):
        p = np.asarray(path(u), float); d = np.asarray(wd(u) if callable(wd) else wd, float)
        return tuple(p + d * (v - 0.5) * (w(u) if callable(w) else w))
    return sheet(fn, n, nv, col, th, **k)
def rope(pts, r, a=TWINE, b=0x7a5a2c, n=None, pitch=5.0, nsec=8, strands=2, m=None, **k):
    """a laid cord: two colours twisting round it"""
    L = sum(np.linalg.norm(np.subtract(pts[i + 1], pts[i])) for i in range(len(pts) - 1))
    n = n or max(10, int(L / (r * 1.1)))
    ob = sweep('rope', pts, lambda t: ellipse(r, r, nsec), n=n)
    def f(g, nn):
        i = np.arange(len(g)); t = ((i % nsec) / nsec * strands - (i // nsec) / pitch) % 1
        c = np.where((t < 0.5)[:, None], C(a, len(g)), C(b, len(g)))
        return c * (0.9 + 0.1 * nz(g, 40, 5))[:, None]
    if m is not None: xform(ob, m)
    return put(ob, F.MC, f, **k)
def ring_rope(c, R, r, a=TWINE, b=0x7a5a2c, ax='y', n=26, sx=1.0, sz=1.0, **k):
    pts = []
    for i in range(n + 1):
        t = i / n * math.tau; p = (math.cos(t) * R * sx, math.sin(t) * R * sz)
        pts.append({'y': (c[0] + p[0], c[1], c[2] + p[1]), 'x': (c[0], c[1] + p[0], c[2] + p[1]), 'z': (c[0] + p[0], c[1] + p[1], c[2])}[ax])
    return rope(pts, r, a, b, n=n * 2, **k)
def roll(c, r, w, col, dark, ax='z', turns=7, r0=0.2, segs=26, stripe=None, m=None):
    """a rolled strip: its spiral on both ends"""
    pr = res([(r * r0, 0), (r * 0.97, 0), (r, w * 0.03), (r, w * 0.97), (r * 0.97, w), (r * r0, w), (r * r0, 0)], 0.02)
    ob = lathe('roll', pr, segs)
    def f(g, n):
        rr = np.hypot(g[:, 0], g[:, 2]) / r; a = np.arctan2(g[:, 2], g[:, 0]) / math.tau
        end = np.abs(n[:, 1]) > 0.7
        cc = tint(col, g, 22, 0.14, 2)
        if stripe: cc = np.where((np.abs(np.abs(g[:, 1] / w - 0.5) - stripe[1]) < stripe[2])[:, None], C(stripe[0], len(g)), cc)
        return np.where((end & (((rr * turns + a) % 1) < 0.36))[:, None], C(dark, len(g)), cc)
    put(ob, F.MC, f)
    o = F.P['main'][-1]
    xform(o, M(T(0, -w / 2, 0))); xform(o, M(T(*c), m if m is not None else {'y': np.eye(4), 'z': RX(math.pi / 2), 'x': RZ(math.pi / 2)}[ax]))
    return o
def crumbs(c, spread, k, cols, r=(0.02, 0.045), seed=1, y=0.0, sq=0.7):
    rnd = random.Random(seed)
    for i in range(k):
        q = rnd.uniform(*r); a = rnd.uniform(0, 6.28); d = math.sqrt(rnd.random()) * spread
        ball((c[0] + math.cos(a) * d, y + c[1] + q * sq, c[2] + math.sin(a) * d * 0.8), (q, q * sq, q * rnd.uniform(0.7, 1.1)), rnd.choice(cols), F.MC, n=4)
def mound(c, r, h, cols, seed=1, n=12, rough=0.05, mat=None):
    """a heap of something loose"""
    ob = ellipsoid('m', c, (r, h, r), None, n)
    displace(ob, lambda g, nn: rough * nz(g, 16, seed, 2)); 
    return put(ob, mat or F.MC, lambda g, nn: hexmix(cols[0], cols[1], smooth(-0.35, 0.35, nz(g, 18, seed + 1))) if len(cols) < 3 else mixc(hexmix(cols[0], cols[1], smooth(-0.35, 0.35, nz(g, 18, seed + 1))), cols[2], smooth(0.2, 0.3, nz(g, 26, seed + 2))))
# little pictures for labels
def art_cross(col): return lambda u, v: [(((np.abs(u) < 0.2) & (np.abs(v) < 0.55)) | ((np.abs(v) < 0.2) & (np.abs(u) < 0.5)), col)]
def art_mush(cap, stem=0xf4ecd8): return lambda u, v: [((np.abs(u) < 0.16) & (v > -0.6) & (v < 0.1), stem), (((u / 0.62) ** 2 + ((v - 0.02) / 0.62) ** 2 < 1) & (v > 0.0), cap)]
def art_moon(col): return lambda u, v: [((u * u + v * v < 0.42) & ((u - 0.3) ** 2 + (v - 0.18) ** 2 > 0.3), col), (((u - 0.42) ** 2 + (v + 0.3) ** 2) < 0.02, col)]
def art_leaf(col): return lambda u, v: [((np.abs(u) < 0.42 * np.sqrt(np.clip(1 - v * v / 0.5, 0, 1))) & ~((np.abs(u) < 0.06) & (v < 0.4)), col)]
def art_anvil(col): return lambda u, v: [(((v > 0.1) & (v < 0.5) & (u > -0.75) & (u < 0.55)) | ((np.abs(u) < 0.22) & (np.abs(v) < 0.4)) | ((v > -0.6) & (v < -0.3) & (np.abs(u) < 0.5)), col)]
def art_lines(col, ink): return lambda u, v: [((v > 0.35), col), ((np.abs(v + 0.05) < 0.1) & (np.abs(u) < 0.7), ink), ((np.abs(v + 0.5) < 0.1) & (np.abs(u) < 0.45), ink)]
