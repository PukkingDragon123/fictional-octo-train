"""
Shared pieces for the Kisaragi inhabitants built in Blender (tools/blender/yk_*.py): the materials of an old
Japanese country town (oiled washi, bamboo, straw, weathered wood, lacquer) and of the things that turned in it
(wet flesh, gums, human teeth, eyes), and the props they share (geta, cords, lashings, bamboo poles).
Everything is in game space (x, y up, +z forward), metres in the rig's own units.
"""
from blkit import *

def mats(ns=None):
    """the materials, made once per build (after reset()); put into this kit and into the caller's namespace"""
    d = dict(
        M_PAPER=material('y_paper', grain=(160, 0.12), ao=(0.012, 0.55), fleck=(240, 0.82, 0.25, 0xf0e0c0), cav=0.05, surf='paper'),
        M_BAMBOO=material('y_bamboo', grain=(300, 0.12), ao=(0.008, 0.55), wear=(0.52, 0.6, 0.3), surf='wood'),
        M_STRAW=material('y_straw', grain=(500, 0.22), ao=(0.006, 0.6), surf='cloth'),
        M_WOOD=material('y_wood', grain=(220, 0.16), ao=(0.012, 0.65), wear=(0.52, 0.6, 0.35), cav=0.1, surf='wood'),
        M_LACQ=material('y_lacq', grain=(400, 0.05), ao=(0.008, 0.5), wear=(0.53, 0.6, 0.5), surf='plastic'),
        M_BONE=material('y_bone', grain=(400, 0.08), ao=(0.004, 0.55), surf='ceramic'),
        M_FLESH=material('y_flesh', grain=(220, 0.14), ao=(0.008, 0.65), fleck=(260, 0.74, 0.55, 0xf0c8c0), surf='wet'),
        M_EYE=material('y_eye', grain=(800, 0.03), ao=(0.003, 0.3), surf='glass'),
        M_CLOTH=material('y_cloth', grain=(380, 0.14), ao=(0.01, 0.6), cav=0.06, surf='cloth'),
        M_IRON=material('y_iron', grain=(300, 0.16), ao=(0.008, 0.5), wear=(0.52, 0.58, 0.5), surf='steel'),
        M_HAIR=material('y_hair', grain=(500, 0.2), ao=(0.006, 0.45), fleck=(360, 0.8, 0.35, 0x8a8a90), surf='wet'),
        M_SKIN=material('y_skin', grain=(160, 0.12), ao=(0.01, 0.65), fleck=(220, 0.8, 0.35, 0xf0e0e0), cav=0.05, surf='wet'),
    )
    globals().update(d)
    if ns is not None: ns.update(d)
    return d

def hard(ob, mat, col_fn, sharp=None, edge=None):
    shade(ob, sharp)
    paint(ob, col_fn, edge=edge)
    give(ob, mat)
    return ob

# ------------------------------------------------------------------ teeth: a person's, crowded, crooked
def tooth(name, base, down, h, w, rot=0.0, lean=0.0, kind='incisor', res=2):
    def f(x, y, z):
        t = (y + 1) / 2
        taper = 0.55 + 0.45 * smooth(0.0, 0.45, t) if kind != 'canine' else 0.25 + 0.75 * smooth(0.0, 0.6, t)
        return x * w * taper, (0.85 - t) * h, z * w * 0.62 * taper
    ob = blob(name, f, res)
    xform(ob, M(T(*base), look(down), RY(rot), RZ(lean)))
    return ob

def teeth_row(name, curve, n, down, h, w, seed, gaps=(), long=1.0, rot_fn=None):
    """crowded crooked human teeth along curve(t) -> point, pointing along down (or down(t)); uneven, some missing"""
    rng = random.Random(seed)
    out = []
    for i in range(n):
        if i in gaps: continue
        t = (i + 0.5) / n
        p = np.array(curve(t))
        mid = 1 - abs(t - 0.5) * 2
        kind = 'canine' if abs(abs(t - 0.5) - 0.28) < 0.04 else 'incisor'
        hh = h * (0.75 + 0.5 * mid) * rng.uniform(0.8, 1.15) * long
        ww = w * rng.uniform(0.8, 1.1) * (1.15 if kind == 'canine' else 1.0)
        dd = np.array(down(t) if callable(down) else down, float) + np.array([rng.uniform(-0.25, 0.25), 0, rng.uniform(-0.2, 0.3)])
        rt = (rot_fn(t) if rot_fn else (t - 0.5) * 1.6) + rng.uniform(-0.5, 0.5)
        out.append(tooth(f'{name}{i}', p, dd, hh, ww, rot=rt, lean=rng.uniform(-0.15, 0.15), kind=kind))
    ob = join(out, name)
    def col(g, nn):
        c = hexmix(0xe0d2ac, 0xf4ecd6, smooth(-0.5, 0.5, nz(g, 400, seed)))
        stain = smooth(0.3, 0.6, nz(g, 260, seed + 1))
        return c + (C(0x9a8a48) - c) * (stain * 0.55)[:, None]
    return hard(ob, M_BONE, col, edge=0xfffcf0)

def gum(name, pts, r=(0.004, 0.0034)):
    g = sweep(name, None, lambda t: [(math.cos(b) * r[0], math.sin(b) * r[1]) for b in np.linspace(0, 2 * math.pi, 8, endpoint=False)], path=pts, up=(0, 1, 0))
    return hard(g, M_FLESH, lambda g, n: hexmix(0x7a2e34, 0xa25456, smooth(-0.5, 0.5, nz(g, 300, 43))))

# ------------------------------------------------------------------ eyes
def eyeball(name, c, r, axis, iris=0xc89a30, iris2=0x7a4a10, pupil='round', side=(1, 0, 0), white=0xeee4cc, veins=0.5, res=4, ir=0.5):
    """a wet eye at c looking along axis: veined white, an iris, a pupil (round, bar or slit); one glossy surface"""
    e = quadsphere(name, res); set_co(e, get_co(e) * r)
    ax = np.asarray(axis, float); ax /= np.linalg.norm(ax)
    sd = np.asarray(side, float); sd = sd - ax * np.dot(sd, ax); sd /= np.linalg.norm(sd)
    xform(e, T(*c))
    cc = np.asarray(c, float)
    k_i = 1 - ir * 0.5
    def col(g, n):
        d = (g - cc) / r
        k = d @ ax; s_ = d @ sd
        w = hexmix(white, 0xffffff, 0.2 * smooth(-0.5, 0.5, nz(g, 900, 61)))
        f1, f2 = cells(g * (1 / r), 3, 62)
        w = w + (C(0xa02a26) - w) * (smooth(0.06, 0.0, f2 - f1) * smooth(k_i, 0.1, k) * veins)[:, None]
        iris_c = hexmix(iris2, iris, smooth(k_i, 1.0, k) + nz(g * (1 / r), 4, 63) * 0.2)
        c_ = w + (iris_c - w) * smooth(k_i - 0.04, k_i, k)[:, None]
        if pupil == 'round':
            p = smooth(k_i + (1 - k_i) * 0.55, k_i + (1 - k_i) * 0.62, k)
        elif pupil == 'bar':
            p = smooth(k_i + (1 - k_i) * 0.35, k_i + (1 - k_i) * 0.42, k) * smooth(0.22, 0.14, np.abs(d @ np.cross(ax, sd)))
        else:
            p = smooth(k_i + (1 - k_i) * 0.3, k_i + (1 - k_i) * 0.38, k) * smooth(0.16, 0.08, np.abs(s_))
        c_ = c_ + (C(0x060404) - c_) * np.clip(p, 0, 1)[:, None]
        return c_
    return hard(e, M_EYE, col, edge=0xffffff)

# ------------------------------------------------------------------ cords, lashings, bamboo
def rope(name, pts, r, strands=2, twist=60.0, n=None, col=(0x6a5230, 0x9a7a48), mat=None):
    """strands of fibre twisted round a centreline (pts, Catmull-Rom)"""
    P, _ = catmull(pts, n or max(16, int(len(pts) * 10)))
    P = [np.asarray(p, float) for p in P]
    L = np.r_[0, np.cumsum([np.linalg.norm(P[i + 1] - P[i]) for i in range(len(P) - 1)])]
    out = []
    for k in range(strands):
        ph0 = k / strands * math.pi * 2
        path = []
        for i, p in enumerate(P):
            d = P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]; d /= np.linalg.norm(d)
            up = np.array([0, 1.0, 0]) if abs(d[1]) < 0.9 else np.array([1.0, 0, 0])
            u = up - d * np.dot(up, d); u /= np.linalg.norm(u); w = np.cross(d, u)
            a = ph0 + L[i] * twist
            path.append(p + (u * math.cos(a) + w * math.sin(a)) * r * 0.55)
        s = sweep(f'{name}{k}', None, lambda t: [(math.cos(b) * r * 0.55, math.sin(b) * r * 0.55) for b in np.linspace(0, 2 * math.pi, 6, endpoint=False)], path=path)
        out.append(s)
    ob = join(out, name)
    c0, c1 = col
    return hard(ob, mat or M_STRAW, lambda g, n: hexmix(c0, c1, smooth(-0.6, 0.6, nz(g * [1, 1, 1], 600, 71)) * 0.7 + 0.3 * smooth(0.4, 1.0, n[:, 1])))

def coil(name, c, axis, h, r, wire, turns, col=(0x6a4a24, 0x9a7a48)):
    """a lashing: wire wound round an axis at c, h long, radius r"""
    ax = np.asarray(axis, float); ax /= np.linalg.norm(ax)
    up = np.array([1.0, 0, 0]) if abs(ax[0]) < 0.9 else np.array([0, 0, 1.0])
    u = up - ax * np.dot(up, ax); u /= np.linalg.norm(u); w = np.cross(ax, u)
    N = int(turns * 14)
    path = [np.asarray(c) + ax * (i / N - 0.5) * h + (u * math.cos(i / N * turns * 2 * math.pi) + w * math.sin(i / N * turns * 2 * math.pi)) * r for i in range(N + 1)]
    s = sweep(name, None, lambda t: [(math.cos(b) * wire, math.sin(b) * wire) for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)], path=path)
    return hard(s, M_STRAW, lambda g, n: hexmix(col[0], col[1], smooth(-0.6, 0.6, nz(g, 700, 72))))

def bamboo(name, a, b, r0, r1=None, nodes=(0.33, 0.66), col=(0xb8a060, 0xd8c080), dark=0x6a5428):
    """a length of old bamboo from a to b: nodes swollen and dark, the culm streaked lengthwise"""
    r1 = r0 if r1 is None else r1
    a = np.asarray(a, float); b = np.asarray(b, float)
    pts = [a + (b - a) * t for t in np.linspace(0, 1, 24)]
    def prof(t):
        nb = sum(math.exp(-((t - q) / 0.012) ** 2) for q in nodes)
        rr = (r0 + (r1 - r0) * t) * (1 + 0.14 * nb)
        return [(math.cos(q) * rr, math.sin(q) * rr) for q in np.linspace(0, 2 * math.pi, 10, endpoint=False)]
    s = sweep(name, None, prof, path=pts, up=(1, 0, 0) if abs((b - a)[1]) > abs((b - a)[0]) else (0, 1, 0))
    L = np.linalg.norm(b - a); dvec = (b - a) / L
    def col_(g, n):
        t = ((g - a) @ dvec) / L
        c = hexmix(col[0], col[1], smooth(-0.6, 0.6, nz(g * 1, 200, 73)) * 0.5 + 0.5 * smooth(-0.5, 0.5, nz(g + dvec * 0, 900, 74)))
        nb = np.zeros(len(g))
        for q in nodes: nb = np.maximum(nb, np.exp(-((t - q) / 0.018) ** 2))
        return c + (C(dark) - c) * (nb * 0.75)[:, None]
    return hard(s, M_BAMBOO, col_)

def geta(name, at=(0, 0, 0), s=1.0, wood=(0xb89a70, 0xd8c098), hanao=0xb02a1c, worn=1.0, yaw=0.0):
    """a geta: a planed board with rounded corners, two teeth under it, the hanao thong from a front knot"""
    W, Lg, Th = 0.1 * s, 0.23 * s, 0.022 * s
    out = []
    outline = []
    for a in np.linspace(0, 2 * math.pi, 40, endpoint=False):
        ca, sa = math.cos(a), math.sin(a)
        outline.append((W / 2 * np.sign(ca) * abs(ca) ** 0.3, Lg / 2 * np.sign(sa) * abs(sa) ** 0.3))
    board = extrude(f'{name}_b', outline, Th, bevel=0.003 * s)
    xform(board, T(0, 0.045 * s, 0))
    # the worn footprint pressed into the top
    def fp(g, n):
        k = np.exp(-((g[:, 0] / (W * 0.32)) ** 2 + ((g[:, 2] - Lg * 0.06) / (Lg * 0.36)) ** 2))
        heel = np.exp(-((g[:, 0] / (W * 0.28)) ** 2 + ((g[:, 2] + Lg * 0.28) / (Lg * 0.12)) ** 2))
        return -np.maximum(k, heel) * 0.004 * s * worn * smooth(0.5, 0.9, n[:, 1])
    subsurf(board, 1)
    displace(board, fp)
    out.append(board)
    for z in (Lg * 0.27, -Lg * 0.25):
        t_ = box(f'{name}_t', (0, 0.0225 * s, z), (W * 0.96, 0.045 * s, 0.018 * s), bevel=0.002 * s, segs=1)
        out.append(t_)
    wd = join(out, f'{name}_w')
    hard(wd, M_WOOD, lambda g, n: hexmix(wood[0], wood[1], smooth(-0.6, 0.6, nz(g * [6, 1, 0.5], 120, 75)) * 0.6 + 0.4 * smooth(0.0, 1.0, n[:, 1]))
         * (1 - 0.35 * smooth(0.3, 0.8, nz(g, 60, 76)) * worn)[:, None], sharp=math.radians(50))
    top = 0.067 * s
    k0 = (0, top + 0.004 * s, Lg * 0.36)
    hl = [k0, (W * 0.18, top + 0.03 * s, Lg * 0.12), (W * 0.42, top + 0.004 * s, -Lg * 0.12)]
    hr = [k0, (-W * 0.18, top + 0.03 * s, Lg * 0.12), (-W * 0.42, top + 0.004 * s, -Lg * 0.12)]
    th = join([sweep(f'{name}_h{i}', p, lambda t: [(math.cos(b) * 0.0055 * s, math.sin(b) * 0.0045 * s) for b in np.linspace(0, 2 * math.pi, 7, endpoint=False)], n=14) for i, p in enumerate((hl, hr))]
              + [ellipsoid(f'{name}_k', k0, (0.009 * s, 0.006 * s, 0.009 * s), None, 4)], f'{name}_hanao')
    hard(th, M_CLOTH, lambda g, n: C(hanao, len(g)) * (0.75 + 0.3 * smooth(-0.5, 0.8, nz(g, 500, 77)))[:, None])
    gg = join([wd, th], name)
    xform(gg, M(T(*at), RY(yaw)))
    return gg
