"""
THE LAMPLIGHTER (src/creatures/species/lamplighter.ts): a night-light from a child's bedroom that learned to float.
One mesh per rig part, each in its bone's own frame (SkinKit.local): 'lamp' (the brass frame, the smoked inner panes,
the dim wax face and the wax that has run out over the base), 'glass' (the three glowing panes: emissive),
'faceA' / 'faceB' (the lit wax face, eyes shut / open a crack: emissive), 'moon', 'star', 'leg0/1', 'shin0/1'.

A small brass lantern gone green in its seams, sooted black under the roof. Its front pane is gone: the candle has
melted into a soft face that fills the frame and bulges out of it, glowing from inside, lids heavy and creased, a
slack little mouth, wax tears down one cheek; the left side has slumped lower than the right. Broken glass is still
caught in two corners. Wax has run out under the frame and hardened in drips off the front of the base. A tin
crescent moon sits on the roof; a star swings from it on a thread. Under it all, two stubby legs in faded star-print
flannel and long striped socks that have sagged round the ankles.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

W2, H = 0.085, 0.17

M_BRASS = material('ll_brass', grain=(700, 0.12), ao=(0.006, 0.7), wear=(0.52, 0.6, 0.45), cav=0.05, surf='steel', gloss=0.4)
M_SMOKE = material('ll_smoke', grain=(500, 0.06), ao=(0.004, 0.4), surf='glass', gloss=0.7)
M_GLOW = material('ll_glow', grain=(400, 0.05), ao=None, surf='glow')
M_WAXL = material('ll_waxlit', grain=(600, 0.06), ao=(0.005, 0.5), cav=0.0, surf='glow')
M_WAX = material('ll_wax', grain=(600, 0.06), ao=(0.004, 0.55), cav=0.1, surf='organic', gloss=0.3)
M_TIN = material('ll_tin', grain=(600, 0.1), ao=(0.004, 0.5), wear=(0.5, 0.56, 0.7), cav=0.08, surf='paint')
M_CLOTH = material('ll_flannel', grain=(900, 0.12), ao=(0.004, 0.6), surf='cloth', weave=(0.0012, 0.12))
M_SHARD = material('ll_shard', grain=(300, 0.04), ao=(0.003, 0.3), surf='glass', gloss=0.8)

def nzs(g, s, seed=0, o=1):
    return nz(g, s, seed, o)

# ------------------------------------------------------------------------------------------------ the brass frame
def brass_col(g, n):
    c = hexmix(0x6a4818, 0xa07428, smooth(-0.6, 0.6, nzs(g, 90, 1, 2)))
    # verdigris in the low places and round the rivets; soot climbing the top from the flame
    vg = smooth(0.2, 0.6, nzs(g, 140, 2, 2)) * smooth(0.6, -0.2, n[:, 1])
    c = c + (hexmix(0x4a7a62, 0x6a9a7a, smooth(-0.5, 0.5, nzs(g, 300, 3))) - c) * (vg * 0.7)[:, None]
    soot = smooth(H - 0.03, H + 0.06, g[:, 1]) * smooth(-0.3, 0.5, nzs(g, 60, 4, 2) + 0.3)
    c = c * (1 - 0.65 * soot)[:, None]
    return c

def build_frame():
    P = []
    # the stepped base, its edges rounded, on four ball feet
    P.append(box('base0', (0, -0.028, 0), (W2 * 2 + 0.04, 0.014, W2 * 2 + 0.04), None, 0.004, 2))
    P.append(box('base1', (0, -0.014, 0), (W2 * 2 + 0.024, 0.014, W2 * 2 + 0.024), None, 0.003, 2))
    for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        P.append(ellipsoid('foot', (sx * (W2 + 0.012), -0.038, sz * (W2 + 0.012)), (0.011, 0.009, 0.011), None, 6))
        # corner posts: square, bevelled, with a bead at top and bottom and rivets down the outside
        P.append(box('post', (sx * W2, H / 2, sz * W2), (0.015, H, 0.015), None, 0.003, 2))
        for y in (0.006, H - 0.006):
            P.append(box('bead', (sx * W2, y, sz * W2), (0.02, 0.008, 0.02), None, 0.003, 2))
        for y in (0.03, H / 2, H - 0.03):
            P.append(ellipsoid('rivet', (sx * (W2 + 0.0075), y, sz * (W2 + 0.0075)), (0.003, 0.003, 0.003), None, 3))
    # rails: a bottom sill and a top rail on each side, so each pane sits in a real frame
    for k in range(4):
        m = RY(k * math.pi / 2)
        for (y, h) in ((0.004, 0.008), (H - 0.003, 0.007)):
            b = box('rail', (0, y, W2), (W2 * 2, h, 0.008), None, 0.002, 2); xform(b, m); P.append(b)
    P.append(box('top', (0, H + 0.008, 0), (W2 * 2 + 0.03, 0.014, W2 * 2 + 0.03), None, 0.004, 2))
    # the roof: four ribbed slopes up to a cap and a ball finial, pierced with little vents
    roof = lathe('roof', [(0.0, H + 0.014), ((W2 + 0.022) * 1.414, H + 0.014), ((W2 + 0.012) * 1.414, H + 0.024),
                          (0.07, H + 0.05), (0.024, H + 0.078), (0.016, H + 0.084), (0.0, H + 0.084)], 4, RY(math.pi / 4))
    bevel_mod(roof, 0.003, 2, 0.4)
    P.append(roof)
    for k in range(4):
        rib = skin_tube('rib', [((W2 + 0.02), H + 0.022, (W2 + 0.02)), (0.05, H + 0.056, 0.05), (0.016, H + 0.08, 0.016)], [0.0035, 0.003, 0.0025], 1)
        xform(rib, RY(k * math.pi / 2)); P.append(rib)
    P.append(ellipsoid('finial', (0, H + 0.09, 0), (0.011, 0.01, 0.011), None, 6))
    ring = sweep('ring', None, lambda t: [(math.cos(a) * 0.0045, math.sin(a) * 0.0045) for a in np.linspace(0, 2 * math.pi, 9)[:-1]],
                 path=[(math.sin(a) * 0.022, H + 0.122 + math.cos(a) * 0.022, 0) for a in np.linspace(0.35, 2 * math.pi - 0.35, 26)])
    P.append(ring)
    f = join(P, 'frame')
    decimate(f, 7000)
    shade(f, 0.6)
    paint(f, brass_col, edge=lambda g, n: hexmix(0xc89848, 0xe0b860, smooth(-0.5, 0.5, nzs(g, 200, 5))))
    give(f, M_BRASS)
    return f

# ------------------------------------------------------------------------------------------------ the panes
def pane(name, z, inset, bulge, th=0.003):
    """one pane in the frame on the +z side (rotated round later): a thick slab of old glass, slightly bellied"""
    w, h = W2 - 0.006, H / 2 - 0.004
    ob = box(name, (0, H / 2, z), (w * 2, h * 2, th), None, 0, 2)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    warp(ob, lambda g: g + np.stack([0 * g[:, 0], 0 * g[:, 0], bulge * (1 - (g[:, 0] / w) ** 2) * (1 - ((g[:, 1] - H / 2) / h) ** 2)], 1))
    return ob

def glow_col(g, n, side):
    # warm candle light, brightest low in the middle where the flame stands behind it, darker up under the soot
    u, v = g[:, 0] if side % 2 == 0 else g[:, 2], g[:, 1]
    d = np.hypot(u / 0.07, (v - 0.07) / 0.09)
    c = hexmix(0xc86a20, 0xffe6a0, smooth(1.2, 0.0, d))
    c = c + (C(0xfff8e0) - c) * (smooth(0.35, 0.0, d) * 0.8)[:, None]
    soot = smooth(H - 0.06, H, v) * smooth(-0.4, 0.4, nzs(g, 70, 10 + side, 2) + 0.2)
    c = c * (1 - 0.7 * soot)[:, None]
    # wax spatter and runs down the inside of the glass: darker, ropy
    run = smooth(0.8, 0.95, np.abs(np.sin(u * 90 + nzs(g * [1, 0.15, 1], 40, 12 + side) * 3))) * smooth(0.3, 0.6, nzs(g, 25, 14 + side))
    c = c * (1 - 0.35 * run)[:, None]
    # the leaded seam of an old repair, and a crack across one pane
    if side == 1:
        cr = np.abs(v - 0.1 - 0.4 * (u - 0.0) - 0.01 * nzs(g, 200, 20)) < 0.0012
        c = np.where(cr[:, None], C(0x5a2a10, len(g)), c)
    return c

def build_glass():
    out = []
    for s in (1, 2, 3):
        p = pane('pane', W2 - 0.001, 0, 0.004)
        xform(p, RY(s * math.pi / 2))
        shade(p)
        paint(p, lambda g, n, s=s: glow_col(g, n, s))
        give(p, M_GLOW)
        out.append(p)
    gl = join(out, 'glass')
    return gl

def build_smoke():
    out = []
    for s in (1, 2, 3):
        p = pane('smoke', W2 - 0.005, 0, 0.0)
        xform(p, RY(s * math.pi / 2))
        out.append(p)
    sm = join(out, 'smoke')
    shade(sm)
    paint(sm, lambda g, n: hexmix(0x2a2218, 0x4a3a28, smooth(-0.5, 0.5, nzs(g, 60, 30, 2))) * (1 - 0.4 * smooth(0.1, H, g[:, 1]))[:, None])
    give(sm, M_SMOKE)
    return sm

# ------------------------------------------------------------------------------------------------ the wax face
EYES = ((0.033, 0.017), (-0.032, 0.007))      # (x, y) of each socket in the face frame; the left one has slumped
ER = (0.025, 0.019)                            # a socket's half width / height

def face_body(name, dim=False):
    """the melted candle filling the front frame, in the face bone's frame (pane centre at the origin, +z out),
    with two deep sockets for the lids, two nose pits, a crooked slack mouth and wax tears"""
    w, h = W2 - 0.003, H / 2 - 0.002
    def fn(x, y, z):
        m = np.maximum(np.maximum(np.abs(x), np.abs(y)), 1e-6)
        k = 0.55
        X = np.clip(x * (1 - k) + x / m * k, -1, 1); Y = np.clip(y * (1 - k) + y / m * k, -1, 1)
        Z = np.where(z > 0, z * 0.024, z * 0.012) - 0.002
        return X * w, Y * h, Z
    ob = blob(name, fn, 16)
    subsurf(ob, 1)
    def slump(g):
        x, y, z = g[:, 0], g[:, 1], g[:, 2]
        lo = smooth(0.02, -h, y)
        y2 = y - lo * (0.006 + 0.01 * smooth(0.08, -0.08, x)) * smooth(0.0, 0.02, z + 0.01)
        z2 = z + lo * 0.008 * smooth(0.0, 0.02, z)
        return np.stack([x, y2, z2], 1)
    warp(ob, slump)
    def disp(g, n):
        x, y = g[:, 0], g[:, 1]
        fr = smooth(0.2, 0.7, n[:, 2])
        d = nzs(g, 160, 40, 2) * 0.0006 + nzs(g, 40, 41) * 0.0012
        for (ex, ey) in EYES:
            r = np.hypot((x - ex) / ER[0], (y - ey) / ER[1])
            d -= smooth(1.15, 0.6, r) * 0.007                               # the socket
            d += smooth(1.7, 1.2, r) * smooth(0.95, 1.2, r) * 0.0016        # its swollen rim
        for sx in (-1, 1):
            d -= smooth(0.0032, 0.0, np.hypot(x - 0.002 - sx * 0.006, y + 0.01)) * 0.003
        mx, my = 0.006, -0.031 - 0.004 * smooth(0.0, -0.05, x)
        rm = np.hypot((x - mx) / 0.017, (y - my - 0.004 * np.sin((x - mx) * 120)) / 0.0062)
        d -= smooth(1.0, 0.2, rm) * 0.007
        d += smooth(1.7, 1.0, rm) * smooth(0.8, 1.0, rm) * 0.0018
        for (ex, ey), L in zip(EYES, (0.05, 0.075)):
            tx = ex + np.sign(ex) * 0.018 + 0.002 * np.sin(y * 300)
            d += smooth(0.0032, 0.0, np.abs(x - tx)) * smooth(ey - 0.006, ey - 0.014, y) * smooth(ey - L - 0.01, ey - L, y) * 0.0024
        return d * fr
    displace(ob, disp)
    decimate(ob, 3500 if dim else 10000)
    shade(ob)
    def col(g, n):
        x, y = g[:, 0], g[:, 1]
        z = g[:, 2] + nzs(g, 60, 51) * 0.0015
        if dim:
            c = hexmix(0x3a2c20, 0x8a7860, smooth(-0.004, 0.02, z))
        else:
            # lit from inside: emissive in the game, so all of its form is in the colour: the rim against the frame
            # deep amber-brown, the bulge pale, every hollow darker
            c = hexmix(0x5a1a04, 0xc8601e, smooth(-0.004, 0.008, z))
            c = c + (hexmix(0xe89848, 0xffd890, smooth(0.016, 0.026, z)) - c) * smooth(0.006, 0.02, z)[:, None]
        for (ex, ey) in EYES:
            r = np.hypot((x - ex) / ER[0], (y - ey) / ER[1])
            c = c * (1 - 0.55 * smooth(1.5, 0.9, r))[:, None]                # dusky sockets
            if not dim: c = c + (C(0xd04a28) - c) * (smooth(0.016, 0.004, np.hypot(x - ex * 1.1, y - ey + 0.026)) * 0.5)[:, None]
        for sx in (-1, 1):
            c = c * (1 - 0.7 * smooth(0.0032, 0.001, np.hypot(x - 0.002 - sx * 0.006, y + 0.01)))[:, None]
        mx, my = 0.006, -0.031 - 0.004 * smooth(0.0, -0.05, x)
        rm = np.hypot((x - mx) / 0.017, (y - my - 0.004 * np.sin((x - mx) * 120)) / 0.0062)
        c = c + (C(0x140402) - c) * (smooth(1.1, 0.5, rm) * 0.97)[:, None]
        c = c + (C(0x6a1a06) - c) * (smooth(1.25, 0.9, rm) * smooth(0.6, 0.9, rm) * 0.5)[:, None]
        return c
    paint(ob, col)
    give(ob, M_WAX if dim else M_WAXL)
    return ob

def socket_z(body, x, y):
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    hit = bvh.ray_cast(V(x, y, 0.2), V(0, 0, -1))
    return 0.2 - hit[3] if hit[0] is not None else 0.01

def lids(name, body, mode, dim=False):
    """the eyes in their sockets: 'shut' (two heavy creased lids), 'crack' (lids drawn back a slit over wet black
    eyes) or 'squeeze' (screwed shut, wrinkled); same frame as the face"""
    P = []
    for i, (ex, ey) in enumerate(EYES):
        z0 = socket_z(body, ex, ey)
        out = np.sign(ex)
        def lash(x, ex=ex, ey=ey, out=out):
            u = (x - ex) / ER[0]
            if mode == 'crack':
                return ey - 0.0015 + 0.004 * u * u - 0.005 * np.maximum(0, u * out)
            return ey - ER[1] * 0.4 + 0.006 * u * u - 0.007 * np.maximum(0, u * out)
        if mode == 'crack':
            ball = ellipsoid(f'ball{i}', (ex, ey - 0.002, z0 + 0.0015), (ER[0] * 0.82, ER[1] * 0.8, 0.008), None, 7)
            shade(ball)
            def bcol(g, n, ex=ex, ey=ey, out=out):
                c = hexmix(0x060202, 0x2a120a, smooth(-0.5, 0.5, nzs(g, 300, 90)))
                c = c + (C(0x5a1808) - c) * (smooth(0.9, 0.4, n[:, 2]) * 0.6)[:, None]
                gl = smooth(0.004, 0.0015, np.hypot(g[:, 0] - ex + 0.007 * out, g[:, 1] - ey + 0.001))
                return c + (C(0xfffaf0) - c) * gl[:, None]
            paint(ball, bcol)
            give(ball, M_SHARD)
            P.append(ball)
            lo = ellipsoid(f'lower{i}', (ex, ey - ER[1] * 0.8, z0 - 0.0005), (ER[0] * 0.95, ER[1] * 0.3, 0.0075), None, 8)
            shade(lo)
            paint(lo, lambda g, n: (hexmix(0x4a3a2a, 0x8a7660, smooth(0.0, 0.02, g[:, 2])) if dim else hexmix(0xc06028, 0xffe0b0, smooth(0.002, 0.018, g[:, 2]))) * (1 - 0.6 * smooth(0.4, 0.95, n[:, 1]))[:, None])
            give(lo, M_WAX if dim else M_WAXL)
            P.append(lo)
        lid = ellipsoid(f'lid{i}', (ex, ey, z0 - 0.002), (ER[0] * 1.04, ER[1] * 1.04, 0.0095 * (1.2 if mode == 'squeeze' else 1.0)), None, 9)
        if mode == 'crack':
            warp(lid, lambda g, lash=lash: np.stack([g[:, 0], np.maximum(g[:, 1], lash(g[:, 0])), g[:, 2]], 1))
        def ld(g, n, ex=ex, ey=ey, lash=lash):
            x, y = g[:, 0], g[:, 1]
            d = nzs(g, 300, 91 + i) * 0.0003
            d += smooth(0.003, 0.0, np.abs(y - ey - ER[1] * 0.5 + 3.0 * (x - ex) ** 2)) * 0.0014       # the fold above
            if mode != 'crack': d -= smooth(0.0018, 0.0, np.abs(y - lash(x))) * 0.0018                  # the shut seam
            if mode == 'squeeze': d -= smooth(0.0012, 0.0, np.abs(np.sin((y - ey) * 700 + (x - ex) * 260))) * 0.0007
            return d * smooth(0.1, 0.6, n[:, 2])
        displace(lid, ld)
        shade(lid)
        def lcol(g, n, ex=ex, ey=ey, lash=lash):
            x, y, z = g[:, 0], g[:, 1], g[:, 2]
            c = hexmix(0x4a3a2a, 0x9a8668, smooth(0.0, 0.02, z)) if dim else hexmix(0xb04e18, 0xffd890, smooth(0.006, 0.024, z))
            ln = smooth(0.003, 0.0007, np.abs(y - lash(x))) * smooth(ER[0] * 1.05, ER[0] * 0.75, np.abs(x - ex))
            c = c + (C(0x240802) - c) * (ln * 0.9)[:, None]
            c = c * (1 - 0.3 * smooth(0.004, 0.0, np.abs(y - ey - ER[1] * 0.5 + 3.0 * (x - ex) ** 2)))[:, None]
            # a bead of wax at the outer corner, about to run
            c = c + (C(0xfff4d8) - c) * (smooth(0.004, 0.0, np.hypot(x - ex - out * ER[0] * 0.8, y - lash(x) + 0.002)) * (0 if dim else 0.8))[:, None]
            return c
        paint(lid, lcol)
        give(lid, M_WAX if dim else M_WAXL)
        P.append(lid)
    ob = join(P, name)
    return ob

def build_drips():
    """wax run out from under the face over the sill and the base, hardened in drips off the front (lamp frame)"""
    P = []
    for i, (x, L, r) in enumerate(((-0.05, 0.03, 0.006), (-0.022, 0.044, 0.0075), (0.012, 0.024, 0.005), (0.046, 0.034, 0.0055), (-0.068, 0.02, 0.0045))):
        z0 = W2 + 0.006
        pts = [(x, 0.006, z0), (x, -0.004, W2 + 0.014), (x + 0.002, -0.012, W2 + 0.016), (x, -0.02, W2 + 0.02 + 0.002), (x + 0.001, -0.032, W2 + 0.023), (x, -0.032 - L * 0.6, W2 + 0.023)]
        P.append(skin_tube(f'drip{i}', pts, [r, r * 1.1, r * 0.9, r, r * 0.8, r * 0.55, r * 0.3], 1))
        P.append(ellipsoid(f'bead{i}', (x, -0.032 - L * 0.6, W2 + 0.023), (r * 0.6, r * 0.8, r * 0.6), None, 5))
    # a puddle sheet across the sill and the step
    P.append(ellipsoid('pool', (-0.01, 0.0, W2 + 0.006), (0.075, 0.004, 0.01), None, 8))
    P.append(ellipsoid('pool2', (-0.016, -0.007, W2 + 0.014), (0.07, 0.003, 0.008), None, 8))
    d = fuse(P, 'drips', 0.0012, 2200, 2)
    shade(d)
    paint(d, lambda g, n: hexmix(0xd8b890, 0xf0dcb4, smooth(-0.3, 0.8, n[:, 1])) * (1 - 0.15 * smooth(-0.04, -0.07, g[:, 1]))[:, None])
    give(d, M_WAX)
    return d

def build_shards():
    """broken glass still caught in the top-left and bottom-right corners of the front frame"""
    out = []
    for (cx, cy, sx, sy, k) in ((-W2 + 0.006, H - 0.006, 1, -1, 0), (W2 - 0.006, 0.008, -1, 1, 1)):
        pts = [(cx, cy), (cx + sx * 0.034, cy), (cx + sx * 0.014, cy + sy * 0.01), (cx + sx * 0.006, cy + sy * 0.028), (cx, cy + sy * 0.022)]
        if k: pts = [(cx, cy), (cx, cy + sy * 0.03), (cx + sx * 0.008, cy + sy * 0.012), (cx + sx * 0.026, cy + sy * 0.004), (cx + sx * 0.03, cy)]
        verts = [(p[0], p[1], W2 + 0.0015) for p in pts] + [(p[0], p[1], W2 - 0.0015) for p in pts]
        n = len(pts)
        faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        s = obj(f'shard{k}', verts, faces); recalc(s)
        out.append(s)
    sh = join(out, 'shards')
    shade(sh, 0.5)
    paint(sh, lambda g, n: hexmix(0x8a7a5a, 0xd8c8a0, smooth(-0.5, 0.5, nzs(g, 300, 60))), edge=0xfff4d8)
    give(sh, M_SHARD)
    return sh

# ------------------------------------------------------------------------------------------------ moon, star, legs
def build_moon():
    """the tin crescent on the roof (moon bone frame: its foot on the roof cap)"""
    pts = []
    for k in range(13):
        a = -0.5 + (k / 12) * 2.9
        pts.append((math.cos(a) * 0.072 - 0.01, 0.03 + math.sin(a) * 0.07, 0))
    rad = [(0.004 + math.sin(t * math.pi) * 0.021, 0.003 + math.sin(t * math.pi) * 0.012) for t in np.linspace(0, 1, 9)]
    m = skin_tube('moon', pts, rad, 2)
    displace(m, lambda g, n: -smooth(0.45, 0.2, cells(g, 120, 3)[0]) * 0.0016 + nzs(g, 200, 4) * 0.0004)
    peg = cyl('peg', (0.0, -0.002, 0), 0.004, 0.03, 8)
    mm = join([m, peg], 'moon')
    decimate(mm, 1600)
    shade(mm)
    def col(g, n):
        f1, _ = cells(g, 120, 3)
        c = hexmix(0xe8d8a0, 0xf8ecc0, smooth(-0.5, 0.5, nzs(g, 60, 5)))
        c = c * (1 - 0.3 * smooth(0.4, 0.15, f1))[:, None]
        c = c + (C(0x8a6a3a) - c) * (smooth(0.3, 0.8, nzs(g, 90, 6, 2)) * 0.5)[:, None]   # the paint gone to rust spots
        return c
    paint(mm, col, edge=0xb0a07a)
    give(mm, M_TIN)
    return mm

def build_star():
    th = skin_tube('thread', [(0, 0.0, 0), (0.0015, -0.03, 0), (0, -0.066, 0)], [0.0009, 0.0009, 0.0009], 1)
    outline = []
    for k in range(10):
        a = k / 10 * math.pi * 2 + math.pi / 2
        r = 0.016 if k % 2 == 0 else 0.0068
        outline.append((math.cos(a) * r, math.sin(a) * r))
    st = extrude('star', outline, 0.005, None, 0.0015, 2)
    xform(st, M(T(0, -0.075, -0.0025), RX(math.pi / 2)))
    s = join([th, st], 'star')
    shade(s, 0.6)
    paint(s, lambda g, n: np.where((g[:, 1] > -0.064)[:, None], C(0x4a4038, len(g)), hexmix(0xd8c070, 0xf0dc90, smooth(-0.5, 0.5, nzs(g, 300, 7)))), edge=0xfff0b8)
    give(s, M_TIN)
    return s

def pj_col(g, n):
    c = hexmix(0x6a82b0, 0x8aa0c8, smooth(-0.6, 0.6, nzs(g, 120, 70, 2)))
    # faded little stars, pilled and washed thin at the knees
    f1, f2 = cells(g * [1, 1, 1], 260, 71)
    c = c + (C(0xf0e0a0) - c) * (smooth(0.18, 0.08, f1) * 0.85)[:, None]
    c = c * (1 - 0.25 * smooth(0.06, 0.0, f2 - f1))[:, None]
    return c

def sock_col(g, n, y0):
    y = g[:, 1] - y0
    c = hexmix(0xe0d4c0, 0xf4ecdc, smooth(-0.5, 0.5, nzs(g, 400, 72)))
    band = (np.mod(y * 130 + 0.3 * nzs(g, 80, 75), 1.0) < 0.45) & (y > -0.03)
    c = np.where(band[:, None], hexmix(0x8a2a26, 0xb03c34, smooth(-0.5, 0.5, nzs(g, 300, 73))), c)
    c = np.where(((y > -0.004) & (y < 0.0))[:, None], C(0x8a2a26, len(g)), c)
    c = c * (1 - 0.18 * smooth(0.0, -0.03, y) * smooth(0.0, 0.6, nzs(g, 50, 74)))[:, None]    # grubby soles
    return c

def build_leg(i):
    s = 1 if i == 0 else -1
    th = skin_tube(f'thigh{i}', [(0, 0.012, 0), (0, -0.01, 0.002), (0, -0.03, 0.003), (0, -0.056, 0)], [0.017, 0.019, 0.0195, 0.0185], 2)
    # folds of the flannel, slack round the knee
    displace(th, lambda g, n: np.sin(g[:, 1] * 380 + nzs(g, 60, 80 + i) * 4) * 0.0011 * smooth(0.0, -0.02, g[:, 1]) + nzs(g, 150, 82 + i) * 0.0006)
    shade(th)
    paint(th, pj_col)
    give(th, M_CLOTH)
    return th

def build_shin(i):
    sh = skin_tube(f'shin{i}', [(0, 0.004, 0), (0, -0.02, 0.001), (0, -0.036, 0)], [0.016, 0.0152, 0.0158], 2)
    displace(sh, lambda g, n: np.sin(g[:, 1] * 420 + 1.5) * 0.0009 + nzs(g, 150, 84 + i) * 0.0005)
    cuff = skin_tube(f'cuff{i}', [(0, -0.031, 0), (0, -0.038, 0)], [0.0175, 0.0172], 1)
    pj = join([sh, cuff], f'pj{i}')
    shade(pj)
    paint(pj, pj_col)
    give(pj, M_CLOTH)
    # the sock: too long, sagged in rings round the ankle, a long foot
    sk = skin_tube(f'sock{i}', [(0, -0.03, 0), (0, -0.045, 0.001), (0, -0.056, 0.003), (0, -0.064, 0.012), (0, -0.066, 0.03), (0, -0.064, 0.042)],
                   [0.0158, 0.0148, 0.0145, 0.0135, 0.0125, 0.008], 2)
    displace(sk, lambda g, n: np.maximum(0, np.sin(g[:, 1] * 700)) * 0.0014 * smooth(-0.036, -0.05, g[:, 1]) * smooth(-0.062, -0.055, g[:, 1]))
    shade(sk)
    paint(sk, lambda g, n: sock_col(g, n, -0.03))
    give(sk, M_CLOTH)
    return join([pj, sk], f'shin{i}')

# ------------------------------------------------------------------------------------------------ assemble
frame = build_frame()
smoke = build_smoke()
dimbody = face_body('dimbody', True)
dimface = join([dimbody, lids('dimlids', dimbody, 'squeeze', True)], 'dimface')
xform(dimface, T(0, H / 2, W2 - 0.008))
drips = build_drips()
shards = build_shards()
lamp = join([frame, smoke, dimface, drips, shards], 'lamp')

litbody = face_body('litbody')
faceA = lids('faceA', litbody, 'shut')
faceB = lids('faceB', litbody, 'crack')
xform(litbody, T(0, H / 2, W2))
glass = join([build_glass(), litbody], 'glass')
moon = build_moon()
star = build_star()
legs = [build_leg(0), build_leg(1)]
legs[0].name, legs[1].name = 'leg0', 'leg1'
shins = [build_shin(0), build_shin(1)]
shins[0].name, shins[1].name = 'shin0', 'shin1'

objs = [lamp, glass, faceA, faceB, moon, star] + legs + shins
for o in objs: o.data.name = o.name
print('[lamplighter] tris', {o.name: tris(o) for o in objs})
finish_pixel(objs, 'lamplighter', tpm=56, poly=4200, polys={'faceA': 420, 'faceB': 520, 'glass': 1100, 'moon': 260, 'star': 120}, spikes=0.95, density={'glass': 1.6, 'faceA': 2.2, 'faceB': 2.2, 'moon': 1.4, 'shin0': 1.3, 'shin1': 1.3})
