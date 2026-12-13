"""
Shared pieces for the items built in Blender (tools/blender/item_*.py): their materials and a few shape helpers.
Item frame: lying on the floor as it would rest, y up, the long axis along x with the grip toward -x, real size in
metres; ground() at the end sits it on y = 0 centred.
"""
from blkit import *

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
