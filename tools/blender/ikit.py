"""
Shared pieces for the items built in Blender (tools/blender/item_*.py): their materials and a few shape helpers.
Item frame: lying on the floor as it would rest, y up, the long axis along x with the grip toward -x, real size in
metres; ground() at the end sits it on y = 0 centred.
"""
from blkit import *
import blkit as _bk

# bright albedo washes out under the game's lights (chrome, pale plastic, polished steel): every colour an item
# paints goes through a soft knee, so nothing is brighter than ~0.8 and highlights keep their shape
KNEE = (0.6, 0.5)
def _tame(c):
    c = np.asarray(c, float)
    k, s = KNEE
    return np.where(c > k, k + (c - k) * s, c)
def paint(ob, fn, edge=None, per_face=False):
    f2 = lambda g, n: _tame(fn(g, n))
    if edge is None: e2 = None
    elif callable(edge): e2 = lambda g, n: _tame(edge(g, n))
    else: e2 = lambda g, n, e=edge: _tame(np.tile(np.array(srgb(e)), (len(g), 1)))
    return _bk.paint(ob, f2, edge=e2, per_face=per_face)

def budget(ob, n=7800):
    """keep an item under n triangles (nothing past that shows at game zoom)"""
    return decimate(ob, n)

def imats(ns=None):
    d = dict(
        M_STEEL=material('i_steel', grain=(900, 0.05), ao=(0.003, 0.45), wear=(0.52, 0.58, 0.6), surf='steel'),
        M_CHROME=material('i_chrome', grain=(1200, 0.03), ao=(0.003, 0.4), wear=(0.52, 0.58, 0.4), surf='steel'),
        M_BLACKOX=material('i_blackox', grain=(800, 0.08), ao=(0.003, 0.45), wear=(0.51, 0.56, 0.9), surf='steel'),
        M_PAINT=material('i_paint', grain=(500, 0.06), ao=(0.004, 0.5), wear=(0.515, 0.57, 0.95), surf='paint'),
        M_RUBBER=material('i_rubber', grain=(700, 0.1), ao=(0.003, 0.55), surf='rubber'),
        M_PLASTIC=material('i_plastic', grain=(600, 0.05), ao=(0.003, 0.5), wear=(0.53, 0.6, 0.3), surf='plastic'),
        M_HWOOD=material('i_wood', grain=(400, 0.08), ao=(0.004, 0.5), wear=(0.52, 0.6, 0.35), surf='wood', streak=('x', 18, 900, 0.22)),
        M_ALU=material('i_alu', grain=(900, 0.05), ao=(0.003, 0.45), wear=(0.515, 0.57, 0.85), surf='steel'),
        M_BRASS=material('i_brass', grain=(800, 0.06), ao=(0.003, 0.45), wear=(0.52, 0.58, 0.5), surf='steel'),
        M_GLASSI=material('i_glass', grain=(900, 0.02), ao=(0.003, 0.3), surf='glass'),
        M_LIQ=material('i_liquid', grain=(900, 0.02), ao=(0.003, 0.3), surf='liquid'),
    )
    globals().update(d)
    if ns is not None: ns.update(d)
    return d

def hardi(ob, mat, col_fn, sharp=None, edge=None):
    shade(ob, sharp)
    paint(ob, col_fn, edge=edge)
    give(ob, mat)
    return ob

def loft(name, xs, sec, cap=True):
    """a solid along x: sec(x) gives its cross-section as [(y, z), ...] (the same count every x, counter-clockwise
    seen from +x)"""
    rows = [[(x, p[0], p[1]) for p in sec(x)] for x in xs]
    ob = grid_mesh(name, rows, close_u=True, cap=cap)
    recalc(ob)
    return ob

def ellipse(ry, rz, n=12, cy=0.0, cz=0.0, sq=2.0):
    """a superellipse section (sq 2 an ellipse, higher squarer)"""
    out = []
    for k in range(n):
        a = k / n * 2 * math.pi
        c, s = math.cos(a), math.sin(a)
        out.append((cy + ry * np.sign(c) * abs(c) ** (2 / sq), cz + rz * np.sign(s) * abs(s) ** (2 / sq)))
    return out

def knurl(g, axis, pitch, depth, r_axes=(1, 2)):
    """diamond knurl displacement for a round part along axis (0 x): two opposed helices"""
    a = np.arctan2(g[:, r_axes[1]], g[:, r_axes[0]])
    u = g[:, axis] / pitch
    v = a * 6 / math.pi
    k = np.abs(np.sin((u + v) * math.pi)) * np.abs(np.sin((u - v) * math.pi))
    return -depth * (1 - k)

def lay(ob, contacts=None):
    """sit it on the floor: centred, its lowest point on y = 0"""
    ground([ob])
    return ob

def blade_mesh(name, x0, x1, spine, edge, thick, nx=64, us=None, sharp=28):
    """a flat blade lying in the floor plane: spine(x) and edge(x) give its back and its edge (z), thick(u, x) the
    thickness across (u 0 at the spine, 1 at the edge)"""
    if us is None: us = np.r_[np.linspace(0, 0.6, 5), np.linspace(0.66, 1.0, 7)]
    xs = np.linspace(x0, x1, nx)
    rows = []
    for x in xs:
        zs, ze = spine(x), edge(x)
        if abs(ze - zs) < 0.0015: ze = zs + 0.0015 * (1 if ze >= zs else -1)
        top = [(x, thick(u, x) / 2, zs + (ze - zs) * u) for u in us]
        bot = [(x, -thick(u, x) / 2, zs + (ze - zs) * u) for u in us]
        rows.append(top + bot[::-1])
    ob = grid_mesh(name, rows, close_u=True, cap=True)
    shade(ob, sharp=math.radians(sharp))
    return ob

def blade_u(g, spine, edge):
    s = np.array([spine(x) for x in g[:, 0]]); e = np.array([edge(x) for x in g[:, 0]])
    d = e - s; d = np.where(np.abs(d) < 1e-4, 1e-4, d)
    return np.clip((g[:, 2] - s) / d, 0, 1)

def steel_col(g, u, bev=0.62, flats=(0x7e8a96, 0x9ca8b4), bright=(0xc8d4de, 0xeef4f8), rust=0.0, seed=2):
    """a ground blade: brushed flats along x, the bright edge bevel from u > bev, freckles of rust"""
    f = hexmix(flats[0], flats[1], smooth(-0.6, 0.6, nz(g * [0.15, 1, 4], 160, seed)))
    b = hexmix(bright[0], bright[1], smooth(-0.5, 0.5, nz(g, 300, seed + 1)))
    c = f + (b - f) * smooth(bev, bev + 0.06, u)[:, None]
    if rust:
        r = smooth(0.5, 0.66, nz(g, 420, seed + 7, 2)) * smooth(bev - 0.2, 0.05, u) * rust
        c = c + (C(0x7a4424) - c) * r[:, None]
    return c

def blood(c, g, amt, seed=40, scale=90, col=(0x2c0906, 0x4a110c)):
    """dried blood in the given places (amt per point 0..1): dark, uneven, with darker crusted rims"""
    n1 = nz(g, scale, seed, 2)
    m = smooth(0.15, 0.35, n1 + amt - 0.5) * np.clip(amt * 2, 0, 1)
    b = hexmix(col[0], col[1], smooth(-0.4, 0.4, nz(g, scale * 3, seed + 1)))
    return c + (b - c) * (m * 0.9)[:, None]

def rivet(name, x, y, z, r, up=1, h=0.0006, ring=False, segs=14):
    """a flush rivet head on a handle side (up +1 faces +y, -1 faces -y): a low dome, or a ring (a compound rivet)"""
    if ring:
        prof = [(r * 0.45, -0.001), (r * 0.45, h * 0.5), (r * 0.6, h), (r * 0.9, h), (r, h * 0.4), (r, -0.001)]
        ob = lathe(name, prof, segs)
        core = lathe(name + 'c', [(0, -0.001), (r * 0.38, -0.001), (r * 0.38, h * 0.6), (0, h * 0.75)], segs)
        ob = join([ob, core], name)
    else:
        ob = lathe(name, [(0, -0.001), (r, -0.001), (r, h * 0.4), (r * 0.75, h * 0.85), (0, h)], segs)
    xform(ob, M(T(x, y, z), RX(0 if up > 0 else math.pi)))
    return ob

def handle_loft(name, x0, x1, hz, hy, zc, n=64, nsec=24, sq=2.6, round_end=0.004):
    """a handle along x: half-height hz(x) (in z), half-thickness hy(x), centre zc(x); the end at x0 rounded off"""
    xs = list(np.linspace(x0, x0 + round_end, 6)) + list(np.linspace(x0 + round_end * 1.25, x1, n))
    def sec(x):
        k = 1.0
        if x < x0 + round_end:
            k = math.sqrt(max(0.0, 1 - ((x0 + round_end - x) / round_end) ** 2)) * 0.8 + 0.2
        return ellipse(hy(x) * k, hz(x) * k, nsec, cz=zc(x), sq=sq)
    return loft(name, xs, sec)

def band(name, x0, x1, hz, hy, zc, cy=0.0, n=40, nsec=16, sq=6, round_end=0.003):
    """a thin layer along a handle's outline (a liner, a tang, a spring): like handle_loft, centred at y = cy"""
    xs = list(np.linspace(x0, x0 + round_end, 5)) + list(np.linspace(x0 + round_end * 1.25, x1, n))
    def sec(x):
        k = 1.0
        if x < x0 + round_end:
            k = math.sqrt(max(0.0, 1 - ((x0 + round_end - x) / round_end) ** 2)) * 0.8 + 0.2
        return ellipse(hy(x) if callable(hy) else hy, hz(x) * k, nsec, cy=cy, cz=zc(x), sq=sq)
    return loft(name, xs, sec)

def loop_ring(name, cx, cz, rx, rz, ta, tb, n=40, m=14, y=0.0, sq=2.0):
    """a ring lying in the floor plane (a scissors bow): an elliptical loop (rx, rz) with an oval tube section
    (ta across in the plane, tb up in y)"""
    rows = []
    for i in range(n):
        a = i / n * 2 * math.pi
        px, pz = cx + rx * math.cos(a), cz + rz * math.sin(a)
        nx, nzz = math.cos(a) / rx, math.sin(a) / rz
        L = math.hypot(nx, nzz); nx, nzz = nx / L, nzz / L
        row = []
        for (s, t) in ellipse(ta, tb, m, sq=sq):
            row.append((px + nx * s, y + t, pz + nzz * s))
        rows.append(row)
    ob = grid_mesh(name, rows, close_u=True, close_v=True)
    recalc(ob)
    return ob

def dense(ob, step=0.004, rounds=6):
    """split long edges until none is longer than step: a low-poly box otherwise gets its corners' edge wear (and
    their colour) smeared across whole faces"""
    for _ in range(rounds):
        bm = bmesh.new(); bm.from_mesh(ob.data)
        long_ = [e for e in bm.edges if e.calc_length() > step]
        if not long_:
            bm.free(); break
        bmesh.ops.subdivide_edges(bm, edges=long_, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return ob

def turned(name, prof, segs=24, flutes=0, fdepth=0.0, frange=None):
    """a turned part along +x (prof [(r, x), ...] from -x); flutes: grooves round it over x in frange"""
    ob = lathe(name, [(r, x) for r, x in prof], segs)
    if flutes:
        g = get_co(ob)
        a = np.arctan2(g[:, 2], g[:, 0])
        r = np.hypot(g[:, 0], g[:, 2])
        on = smooth(frange[0], frange[0] + 0.006, g[:, 1]) * smooth(frange[1], frange[1] - 0.006, g[:, 1])
        k = 1 - fdepth * on * smooth(0.55, 0.95, np.cos(a * flutes) * 0.5 + 0.5) / np.maximum(r, 1e-5) * np.maximum(r, 1e-5)
        g[:, 0] *= k; g[:, 2] *= k
        set_co(ob, g)
    xform(ob, RZ(-math.pi / 2))                   # lathe axis y -> x
    recalc(ob)
    return ob

# ---- printed labels: an RGBA image over a 'decal' uv map (only the faces of the labelled material read it)
def canvas(h, w, col, a=1.0):
    im = np.zeros((h, w, 4)); im[..., :3] = srgb(col); im[..., 3] = a
    return im
def rect(im, x0, y0, x1, y1, col, a=1.0):
    H, W = im.shape[:2]
    im[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W), :3] = srgb(col)
    im[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W), 3] = a
def shape(im, mask_fn, col, soft=0.0):
    """paint where mask_fn(u, v) > 0 (u, v 0..1 across and down the image)"""
    H, W = im.shape[:2]
    v, u = np.mgrid[0:H, 0:W]; u = (u + 0.5) / W; v = (v + 0.5) / H
    m = np.clip(mask_fn(u, v), 0, 1)[..., None]
    im[..., :3] = im[..., :3] * (1 - m) + np.array(srgb(col)) * m
    im[..., 3:] = np.maximum(im[..., 3:], m)
def grunge(im, amt=0.12, seed=0):
    H, W = im.shape[:2]
    rng = np.random.default_rng(seed)
    n = rng.random((H // 8 + 2, W // 8 + 2))
    n = np.kron(n, np.ones((8, 8)))[:H, :W]
    im[..., :3] *= (1 - amt * n)[..., None]
def decal_image(name, im):
    im = im.copy(); im[..., :3] = _tame(im[..., :3]); im[0, :, 3] = 0; im[-1, :, 3] = 0; im[:, 0, 3] = 0; im[:, -1, 3] = 0    # a clear border
    H, W = im.shape[:2]
    img = bpy.data.images.new(name, W, H, alpha=True)
    img.colorspace_settings.name = 'sRGB'
    img.pixels.foreach_set(np.clip(im[::-1], 0, 1).astype(np.float32).ravel())
    img.pack()
    return img
def decal_uv_fn(ob, fn):
    """fn(point, normal) in game space -> (u, v) with v down the image, or None (not printed)"""
    me = ob.data
    uvl = me.uv_layers.get('decal') or me.uv_layers.new(name='decal')
    co = get_co(ob)
    nn = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', nn); nn = nn.reshape(-1, 3)
    for poly in me.polygons:
        n = nn[poly.index]; gn = np.array((n[0], n[2], -n[1]))
        for li in poly.loop_indices:
            r = fn(co[me.loops[li].vertex_index], gn)
            uvl.data[li].uv = (r[0], 1 - r[1]) if r is not None else (-1.0, -1.0)
    me.uv_layers.active = me.uv_layers[0]

def pillow(name, lx, lz, th, nu=40, nv=32, ex=6, ez=8, crinkle=0.0012, seed=0):
    """a sealed pouch puffed with contents, lying flat (seals along x at both ends): its top printable"""
    rows = []
    for i in range(nu):
        u = i / (nu - 1) * 2 - 1
        row = []
        for j in range(nv):
            a = j / nv * 2 * math.pi
            v, w = math.cos(a), math.sin(a)
            puff = (1 - abs(u) ** ex) * (1 - abs(v) ** ez)
            row.append((u * lx, w * th * max(puff, 0.0) ** 0.6, v * lz))
        rows.append(row)
    ob = grid_mesh(name, rows, close_u=True)
    outward(ob)
    if crinkle:
        displace(ob, lambda g, n: (nz(g, 140, seed, 2) * crinkle + nz(g * [1, 1, 3], 400, seed + 1) * crinkle * 0.4) * smooth(0.0, 0.3, np.abs(n[:, 1]) + 0.1))
    xform(ob, T(0, th, 0))
    return ob

def seal_strips(name, lx, lz, th, w=0.012, along='x', pitch=0.0022):
    out = []
    for s_ in (1, -1):
        sl = box(name, (s_ * (lx + w / 2 - 0.001), th, 0.0), (w, 0.0012, lz * 2.0), bevel=0.0004, segs=1)
        dense(sl, 0.004)
        displace(sl, lambda g, n: 0.0007 * np.sign(np.sin(g[:, 0] * 2 * math.pi / pitch)) * smooth(0.3, 0.7, np.abs(n[:, 1])))
        out.append(sl)
    return join(out, name)

def outward(ob):
    """a closed but pinched shell (a pouch's rim) can confuse the normal fix: flip it if it faces inward"""
    me = ob.data
    n = len(me.polygons)
    c = np.empty(n * 3); me.polygons.foreach_get('center', c); c = c.reshape(-1, 3)
    nn = np.empty(n * 3); me.polygons.foreach_get('normal', nn); nn = nn.reshape(-1, 3)
    a = np.empty(n); me.polygons.foreach_get('area', a)
    if (((c - c.mean(0)) * nn).sum(1) * a).sum() < 0: flip(ob)
    return ob

# ---- round 38c: shared pieces for the family scripts (fam_*.py)
def rod(name, xs, r, nsec=20, sq=2.0, ry=None, cy=None, cz=None):
    """a round (or squarish: sq) solid along x: r(x) its radius in z, ry(x) across in y (default r), centre offsets"""
    return loft(name, list(xs), lambda x: ellipse(ry(x) if ry else r(x), r(x), nsec, cy=cy(x) if cy else 0.0, cz=cz(x) if cz else 0.0, sq=sq))

def polyrod(name, xs, r, nsides=6, corner=0.16, per=3, rot=0.0):
    """a faceted bar along x (a pencil's hexagon): r(x) to the flats; the section keeps its count as it shrinks"""
    base = rounded_poly(nsides, 1.0, corner, per, rot)
    return loft(name, list(xs), lambda x: [(a * r(x), b * r(x)) for a, b in base])

def mixc(c, col, m):
    """c (rows) toward hex col by m (per row 0..1)"""
    return c + (C(col) - c) * np.asarray(m, float)[:, None]

def print_rows(im, x0, y0, x1, y1, col, rows=3, seed=0, fill=0.55, a=1.0):
    """small print: rows of word-length dashes (reads as text at any size, says nothing)"""
    rng = np.random.default_rng(seed)
    H = (y1 - y0) / rows
    for r_ in range(rows):
        x = x0
        while x < x1:
            w = rng.uniform(0.03, 0.12) * (x1 - x0) / 0.5
            rect(im, x, y0 + r_ * H, min(x1, x + w), y0 + r_ * H + H * fill, col, a)
            x += w + 0.02 * (x1 - x0) / 0.5
        if rng.random() < 0.35: x1 = x1 - rng.uniform(0, 0.3) * (x1 - x0)

def disc(im, cu, cv, r, col, asp=1.0):
    shape(im, lambda u, v: ((((u - cu) * asp) ** 2 + (v - cv) ** 2) < r * r).astype(float), col)

def wrap_uv(x0, x1, ax=0, lim=0.6):
    """a decal wrapped round a body along axis ax (0 x, 1 y) between x0 and x1: (u round, v along)"""
    def f(p, n):
        if not (x0 < p[ax] < x1) or abs(n[ax]) > lim: return None
        a = math.atan2(p[2], p[1]) if ax == 0 else math.atan2(p[2], p[0])
        return ((a / (2 * math.pi)) % 1.0, (p[ax] - x0) / (x1 - x0))
    return f

# ---- round 38d: rounded-rectangle bodies (boxes, slabs, trays, cases) built ring by ring like a lathe
def _sring(ax, az, sq, n):
    """n points evenly spaced by arc length round a superellipse (half sizes ax, az), from +x counter-clockwise"""
    a = np.linspace(0, 2 * math.pi, 721)
    c, s = np.cos(a), np.sin(a)
    p = np.stack([ax * np.sign(c) * np.abs(c) ** (2 / sq), az * np.sign(s) * np.abs(s) ** (2 / sq)], 1)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, L[-1], n + 1)[:-1]
    return np.stack([np.interp(t, L, p[:, 0]), np.interp(t, L, p[:, 1])], 1)

def slathe(name, hx, hz, prof, sq=6.0, n=64, cx=0.0, cz=0.0):
    """a rounded-rectangle body made like a lathe: prof [(s, d, y), ...] rings from one end to the other, each the
    superellipse outline (hx, hz) inset by d and scaled by s, at height y; the two end rings are fanned shut"""
    rows = []
    for (s, d, y) in prof:
        ring = _sring(max(hx - d, 1e-4) * s, max(hz - d, 1e-4) * s, sq, n)
        rows.append([(cx + px, y, cz + pz) for px, pz in ring])
    ob = grid_mesh(name, rows, close_u=True, cap=True)
    recalc(ob)
    return ob

def slab(name, hx, hz, h, r=0.002, sq=6.0, n=64, y0=0.0, crown=0.0, rb=None, taper=0.0, cx=0.0, cz=0.0, step=0.006, caps=(0.2, 0.45, 0.7, 0.88), br=4):
    """a closed rounded slab (a pad, a case, a body): plan half sizes hx, hz, height h from y0, edge radius r on
    top (rb below), a crowned top, sides tapering in by taper toward the top"""
    rb = r if rb is None else rb
    pr = [(s, rb, y0) for s in caps]
    pr += [(1, rb * (1 - math.sin(a)), y0 + rb * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, br)]
    ns = max(2, int((h - r - rb) / step) + 1)
    pr += [(1, 0.0, y) for y in np.linspace(y0 + rb, y0 + h - r, ns)[1:-1]]
    pr += [(1, r * (1 - math.cos(a)), y0 + h - r + r * math.sin(a)) for a in np.linspace(0, math.pi / 2, br)]
    pr += [(s, r, y0 + h + crown * (1 - s * s)) for s in caps[::-1]]
    pr = [(s * (1 - taper * (y - y0) / max(h, 1e-6)), d, y) for s, d, y in pr]
    return slathe(name, hx, hz, pr, sq, n, cx, cz)

def tray(name, hx, hz, h, wall=0.0015, floor=0.0015, r=0.002, sq=8.0, n=64, y0=0.0, cx=0.0, cz=0.0, step=0.006, caps=(0.2, 0.45, 0.7, 0.88)):
    """an open-topped box or tin (a tray, a drawer, a case bottom): rounded outside, a rolled lip, the inside floor"""
    w = wall
    pr = [(s, r, y0) for s in caps]
    pr += [(1, r * (1 - math.sin(a)), y0 + r * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, 4)]
    ns = max(2, int((h - r - w) / step) + 1)
    pr += [(1, 0.0, y) for y in np.linspace(y0 + r, y0 + h - w / 2, ns)[1:]]
    pr += [(1, w / 2 - w / 2 * math.cos(a), y0 + h - w / 2 + w / 2 * math.sin(a)) for a in np.linspace(0, math.pi, 5)[1:]]
    ri = max(r - w, 0.0006)
    pr += [(1, w, y) for y in np.linspace(y0 + h - w / 2, y0 + floor + ri, ns)[1:]]
    pr += [(1, w + ri * (1 - math.cos(a)), y0 + floor + ri * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, 4)[1:]]
    pr += [(s, w + ri, y0 + floor) for s in caps[::-1]]
    return slathe(name, hx, hz, pr, sq, n, cx, cz)

def top_uv(x0, x1, z0, z1, lim=0.7, ymin=-1.0):
    """a decal laid flat on the faces looking up (u along x, v toward +z)"""
    def f(p, n):
        if n[1] < lim or p[1] < ymin or not (x0 <= p[0] <= x1 and z0 <= p[2] <= z1): return None
        return ((p[0] - x0) / (x1 - x0), (p[2] - z0) / (z1 - z0))
    return f

def side_uv(x0, x1, y0, y1, sz=1, lim=0.7):
    """a decal on the faces looking toward +z (sz 1) or -z (sz -1): u along x (mirrored behind), v down"""
    def f(p, n):
        if n[2] * sz < lim or not (x0 <= p[0] <= x1 and y0 <= p[1] <= y1): return None
        u = (p[0] - x0) / (x1 - x0)
        return (u if sz > 0 else 1 - u, 1 - (p[1] - y0) / (y1 - y0))
    return f

def cable(name, pts, r, sub=1, step=None, nsec=8):
    """a flexible lead or cord through pts (Catmull-Rom): a round section swept along, rings every step"""
    L = sum(np.linalg.norm(np.subtract(pts[i + 1], pts[i])) for i in range(len(pts) - 1))
    n = max(8, int(L / (step or r * 2.5)) + 1)
    return sweep(name, pts, lambda t: ellipse(r, r, nsec), n=n)

def lit(c, n, lo=0.82, hi=0.22):
    """shade painted rows by how much each faces up (a baked top light): keeps forms readable at icon size"""
    return c * (lo + hi * np.clip(n[:, 1], 0, 1))[:, None]

def tint(col, g, scale=300, amt=0.12, seed=0):
    """a flat hex colour with a little mottle"""
    return C(col, len(g)) * (1 - amt + amt * (nz(g, scale, seed) * 0.5 + 0.5))[:, None]
