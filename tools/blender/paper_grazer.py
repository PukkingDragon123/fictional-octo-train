"""
THE WALLPAPER GRAZER (src/creatures/species/paper_grazer.ts): its whole body as one mesh, 'skin', in the kit rig's
body frame at the rest pose (y up, head to +z; the bones run s0 (z -0.2) .. s5 (z 0.175) at y 0.03), which
src/creatures/kit/blSkin.ts skins to the rig's bones so the peristalsis, the rearing and the stalks keep working.

A pale slug as long as a forearm, flat as a tongue, wet. Its mantle has grown the Level 0 wallpaper into its skin:
mono-yellow, faint stripes and chevrons, damp brown water stains; and it is peeling. Strips of the paper-skin curl up
off its back the way old wallpaper lifts at a seam, and under them the flesh is raw and pink. The sole is ribbed and
frilled at the margin; the breathing pore on its right side gapes, wet and dark; two eye stalks end in small, wrong,
almost human eyes; under the front lip a slot of tiny milk teeth rasps the plaster clean.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blkit import *

reset(20)

M_SKIN = material('pg_skin', grain=(220, 0.1), ao=(0.006, 0.6), fleck=(260, 0.74, 0.55, 0xfff6dc), cav=0.06, surf='wet')
M_PAPER = material('pg_paper', grain=(500, 0.12), ao=(0.004, 0.45), cav=0.05, surf='paper')
M_EYE = material('pg_eye', grain=(900, 0.03), ao=(0.002, 0.3), surf='glass')
M_TOOTH = material('pg_tooth', grain=(600, 0.06), ao=(0.002, 0.5), surf='ceramic')

Y0 = 0.03            # the bones' height
Z0, Z1 = -0.275, 0.218

def W(t):
    """half width of the foot along the body (0 tail .. 1 front lip)"""
    return 0.004 + 0.054 * smooth(0.0, 0.62, t) ** 0.75 * (1 - smooth(0.9, 1.0, t) * 0.3)

def Hh(t):
    """height of the back above the sole"""
    return 0.006 + 0.03 * smooth(0.0, 0.55, t) ** 0.8 * (1 - smooth(0.93, 1.0, t) * 0.45)

def ztot(z):
    return np.clip((z - Z0) / (Z1 - Z0), 0, 1)

# ------------------------------------------------------------------ the foot and back: one swept tongue
def build_body():
    K = 28
    def prof(t):
        w, h = W(t), Hh(t)
        out = []
        for j in range(K):
            th = j / K * math.pi * 2
            c, s = math.cos(th), math.sin(th)
            if s >= 0:                                    # the domed back
                a, b = c * w, s * h * (1 - 0.18 * c * c)
            else:                                         # the sole: nearly flat, the margin flared into a frill
                a, b = c * (w * (1 + 0.16 * abs(c) ** 6)), s * 0.006
            out.append((a, b))
        return out
    pts = [(0, 0.0075 + 0.004 * smooth(0.0, 0.3, t), Z0 + (Z1 - Z0) * t) for t in np.linspace(0, 1, 60)]
    body = sweep('body', None, prof, path=pts, up=(0, 1, 0))
    # the mantle: a raised wrinkled saddle over the front half
    mant = blob('mantle', lambda x, y, z: (x * 0.048 * (1 - 0.25 * np.maximum(0, z)), 0.03 + np.maximum(y, -0.4) * 0.016, 0.075 + z * 0.098), 16)
    # the head: a soft lip in front of the mantle; the mouth's hood under it
    head = ellipsoid('head', (0, 0.026, 0.188), (0.036, 0.019, 0.034), None, 10)
    P = [body, mant, head]
    # eye stalks (s5 + eA + eB) and the short lower feelers (tA, tB)
    for k in (1, -1):
        P.append(skin_tube(f'stalk{k}', [(k * 0.018, 0.035, 0.196), (k * 0.024, 0.06, 0.212), (k * 0.03, 0.09, 0.22), (k * 0.031, 0.101, 0.222)], [0.0068, 0.005, 0.0038, 0.0036], sub=1))
        P.append(skin_tube(f'feel{k}', [(k * 0.024, 0.022, 0.214), (k * 0.032, 0.02, 0.228), (k * 0.041, 0.017, 0.248)], [0.0052, 0.0036, 0.0016], sub=1))
    ob = fuse(P, 'skin_body', 0.0026, None, 2)
    g0 = get_co(ob)
    # the pore: a wet hole in the right side of the mantle
    pore = np.array([-0.04, 0.03, 0.045])
    def disp(g, n):
        t = ztot(g[:, 2])
        top = smooth(0.1, 0.7, n[:, 1])
        f1, f2 = cells(g * np.array([1.0, 1.0, 0.7]), 160, 3)
        d = smooth(0.42, 0.12, f1) * 0.0011 * top                                      # tubercles
        d -= smooth(0.06, 0.0, f2 - f1) * 0.0009 * top                                 # the grooves between
        d += np.sin(g[:, 2] * 420 + nz(g, 60, 4) * 2) * 0.0005 * (1 - top)             # the sole's ribs
        side = smooth(0.012, 0.0, np.abs(g[:, 1] - 0.006)) * smooth(0.5, 0.95, t)      # the frill at the margin
        d += np.sin(g[:, 2] * 260) * 0.0016 * side
        inm = smooth(0.012, 0.0, np.linalg.norm((g - [0, 0.03, 0.075]) / [0.05, 0.02, 0.1], axis=1) - 1.0)
        d += (np.abs(nz(g, 90, 6)) * -0.0014 + nz(g, 30, 7) * 0.0012) * inm           # the mantle wrinkled
        pr = np.linalg.norm(g - pore, axis=1)
        d -= smooth(0.009, 0.0, pr) * 0.0055 - smooth(0.014, 0.009, pr) * smooth(0.006, 0.009, pr) * 0.0018 * 0
        d += smooth(0.013, 0.009, pr) * smooth(0.006, 0.009, pr) * 0.0016               # its swollen rim
        return d
    displace(ob, disp)
    relax(ob, 0.25, 1)
    decimate(ob, 3600)
    shade(ob)
    return ob

# flaps of the paper-skin peeling off the back: where each is torn from
FLAPS = [  # (x at the root, z at the root, curl direction (x, z), length, width)
    (0.012, 0.12, (0.35, -1.0), 0.07, 0.03),
    (-0.024, 0.07, (-0.6, -0.8), 0.055, 0.024),
    (0.03, 0.03, (0.9, -0.4), 0.045, 0.02),
    (-0.006, -0.005, (-0.1, -1.0), 0.04, 0.026),
    (0.0, 0.155, (-0.9, 0.3), 0.035, 0.018),
]

def skin_col(g, n):
    t = ztot(g[:, 2])
    top = smooth(-0.1, 0.6, n[:, 1])
    # foot: cream, translucent going grey-yellow at the margin, a darker gut line showing through the back
    c = hexmix(0x8a6458, 0xb88c78, smooth(-0.4, 0.4, nz(g, 40, 11, 2)) * 0.6 + top * 0.4)
    c = c + (C(0x9a4a5a) - c) * (smooth(0.2, 0.7, nz(g, 14, 15, 2)) * 0.55)[:, None]           # bruised pink-grey patches
    c = c + (C(0x9c9068) - c) * (smooth(0.006, 0.0, np.abs(g[:, 1] - 0.006)) * 0.6)[:, None]
    c = c + (C(0x8a7a48) - c) * (smooth(0.01, 0.0, np.abs(g[:, 0])) * top * smooth(0.55, 0.3, t) * 0.55)[:, None]
    c = c + (C(0x6a5a50) - c) * (smooth(-0.3, -0.8, n[:, 1]) * 0.7)[:, None]         # the sole, pale grey
    # the mantle: Level 0 wallpaper grown in skin: mono-yellow, faint stripes, chevrons, damp stains
    inm = smooth(0.15, -0.05, np.linalg.norm((g - [0, 0.03, 0.075]) / [0.05, 0.022, 0.1], axis=1) - 1.0) * smooth(0.1, 0.5, n[:, 1])
    stripe = smooth(0.82, 0.92, np.abs(np.sin(g[:, 0] * 100)))
    chev = smooth(0.9, 0.97, np.abs(np.sin((g[:, 2] * 1.0 + np.abs(g[:, 0]) * 1.2) * 180)))
    wp = hexmix(0xd8b440, 0xe8c858, smooth(-0.5, 0.5, nz(g, 50, 12, 2)))
    wp = wp + (C(0x5a4a1a) - wp) * (stripe * 0.9 + chev * 0.6)[:, None]
    stain = smooth(0.25, 0.55, nz(g, 18, 13, 3))
    wp = wp + (C(0x74602a) - wp) * (stain * 0.65)[:, None]
    wp = wp + (C(0x6a5422) - wp) * (smooth(0.03, 0.0, np.abs(stain - 0.5)) * 0.4 * (stain > 0.3))[:, None]  # tide lines
    c = c + (wp - c) * inm[:, None]
    # raw flesh where the paper has torn away
    raw = np.zeros(len(g))
    for (x, z, d, L, w) in FLAPS:
        dd = np.array([d[0], d[1]]) / np.hypot(*d)
        rel = np.stack([g[:, 0] - x, g[:, 2] - z], 1)
        along = rel @ dd; across = rel @ np.array([-dd[1], dd[0]])
        raw = np.maximum(raw, smooth(0.0015, -0.0005, np.abs(across) - w * 0.55) * smooth(-0.004, 0.0, along) * smooth(L * 0.9, L * 0.6, along))
    raw *= smooth(0.0, 0.5, n[:, 1]) * (1 - smooth(0.0, 0.02, -g[:, 1] + 0.02))
    flesh = hexmix(0xb4505a, 0xe08a84, smooth(-0.5, 0.6, nz(g, 120, 14)))
    c = c + (flesh - c) * (raw * 0.92)[:, None]
    # the pore, dark and wet; the stalks grey-cream darkening up to the eyes; the feelers' tips
    pr = np.linalg.norm(g - [-0.04, 0.03, 0.045], axis=1)
    c = c + (C(0x3a1a14) - c) * smooth(0.008, 0.003, pr)[:, None] + (C(0xc07a6a) - c) * (smooth(0.012, 0.008, pr) * smooth(0.004, 0.008, pr) * 0.6)[:, None]
    st = smooth(0.04, 0.06, g[:, 1]) * smooth(0.19, 0.2, g[:, 2])
    c = c + (hexmix(0xc8b8a4, 0xa88c84, smooth(0.05, 0.1, g[:, 1])) - c) * st[:, None]
    tip = smooth(0.232, 0.25, g[:, 2]) * smooth(0.03, 0.02, g[:, 1])
    c = c + (C(0x7a5a4a) - c) * (tip * 0.7)[:, None]
    # the mouth slot under the lip
    mo = smooth(0.012, 0.004, np.linalg.norm((g - [0, 0.011, 0.214]) / [1.6, 0.6, 1.0], axis=1)) * smooth(0.0, -0.4, n[:, 1] - 0.2)
    c = c + (C(0x3a2010) - c) * (mo * 0.9)[:, None]
    return c

# ------------------------------------------------------------------ the peeling strips: curled paper-skin, thin
def build_flaps(body):
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    out = []
    for i, (x, z, d, L, w) in enumerate(FLAPS):
        hit = bvh.ray_cast(V(x, 0.2, z), V(0, -1, 0))
        y = (0.2 - hit[3]) if hit[0] is not None else 0.04
        dd = np.array([d[0], 0.0, d[1]]); dd /= np.linalg.norm(dd)
        # the path: lying on the back at the root, then lifting and rolling over backwards
        path = []
        for k in range(10):
            u = k / 9
            ang = u * u * 2.6                                      # the curl tightens toward the free end
            r = L / 2.4
            fwd = math.sin(ang) * r * (1.0 + 0.2 * u)
            up = (1 - math.cos(ang)) * r
            path.append(tuple(np.array([x, y + 0.0012, z]) + dd * fwd + np.array([0, up, 0])))
        def prof(t, w=w, i=i):
            # a thin strip, ragged along its torn edges, narrowing to a torn tip
            ww = w * (1 - 0.35 * t) * 0.5
            rag = 1 + 0.18 * math.sin(t * 37 + i * 2) + 0.1 * math.sin(t * 91 + i)
            pts = []
            for j in range(10):
                s = -1 + 2 * j / 9
                pts.append((s * ww * rag, 0.0007 + 0.0006 * math.sin(s * 3.1 + t * 9)))
            for j in range(10):
                s = 1 - 2 * j / 9
                pts.append((s * ww * rag, -0.0007 + 0.0006 * math.sin(s * 3.1 + t * 9)))
            return pts
        f = sweep(f'flap{i}', None, prof, path=path, up=(0, 1, 0))
        recalc(f)
        shade(f)
        def col(g, n, i=i):
            t = np.clip(np.linalg.norm(g - np.array([x, y, z]), axis=1) / L, 0, 1)
            top = n[:, 1] > -0.2
            stripe = smooth(0.82, 0.92, np.abs(np.sin(g[:, 0] * 100)))
            c = hexmix(0xe0bc48, 0xf0d060, smooth(-0.5, 0.5, nz(g, 80, 20 + i)))
            c = c + (C(0x5a4a1a) - c) * (stripe * 0.85)[:, None]
            c = c + (C(0x86702e) - c) * (smooth(0.5, 1.0, t) * 0.5)[:, None]               # the dry curled end browner
            under = hexmix(0xc8a49a, 0xe8c4b4, smooth(-0.5, 0.5, nz(g, 120, 30 + i)))     # the underside: pink pulp
            return np.where(top[:, None], c, under)
        paint(f, col, edge=0xf0e4b8)
        give(f, M_PAPER)
        out.append(f)
    return out

# ------------------------------------------------------------------ the eyes and the teeth
def build_eyes():
    out = []
    for k in (1, -1):
        c = np.array([k * 0.031, 0.109, 0.224])
        e = ellipsoid(f'eye{k}', tuple(c), (0.0082, 0.0078, 0.0082), None, 6)
        shade(e)
        look_dir = np.array([k * 0.35, 0.1, 1.0]); look_dir /= np.linalg.norm(look_dir)
        def col(g, n, c=c, look_dir=look_dir):
            d = (g - c); d /= np.linalg.norm(d, axis=1)[:, None]
            a = d @ look_dir
            sc = hexmix(0xe8e0d0, 0xf4eee2, smooth(-0.5, 0.5, nz(g, 600, 40)))
            vein = smooth(0.08, 0.0, np.abs(nz(g, 900, 41))) * smooth(0.6, 0.2, a)
            sc = sc + (C(0xb04848) - sc) * (vein * 0.6)[:, None]
            iris = hexmix(0x6a7a6a, 0x9aa48a, smooth(0.0, 1.0, nz(g, 1500, 42)))
            ccol = np.where((a > 0.78)[:, None], iris, sc)
            ccol = np.where((a > 0.93)[:, None], C(0x101010, len(g)), ccol)
            ring = smooth(0.74, 0.78, a) * smooth(0.82, 0.78, a)
            return ccol + (C(0x2a2a20) - ccol) * (ring * 0.8)[:, None]
        paint(e, col)
        give(e, M_EYE)
        out.append(e)
    return out

def build_buds(body):
    """a row of small blind eye-buds pushing out along the mantle's left edge, filmed over"""
    bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    out = []
    for i, (x, z, r) in enumerate([(0.043, 0.02, 0.0042), (0.046, 0.05, 0.0052), (0.041, 0.085, 0.0038), (0.033, 0.13, 0.0046), (-0.035, 0.12, 0.0034)]):
        hit = bvh.ray_cast(V(x, 0.2, z), V(0, -1, 0))
        y = (0.2 - hit[3]) if hit[0] is not None else 0.03
        e = ellipsoid(f'bud{i}', (x, y + r * 0.35, z), (r, r * 0.8, r), None, 4)
        shade(e)
        paint(e, lambda g, n, c=np.array([x, y, z]): hexmix(0xd8d4c4, 0x8a8a7a, smooth(0.6, 0.95, n[:, 1]) * 0.6))
        give(e, M_EYE)
        out.append(e)
    return out

def build_teeth():
    T_ = []
    for row in range(2):
        n = 9 - row * 2
        for i in range(n):
            u = (i / (n - 1) - 0.5) * 2
            x = u * (0.0125 - row * 0.003)
            z = 0.214 + 0.003 - u * u * 0.004 - row * 0.004
            th = cyl(f't{row}_{i}', (x, 0.0105 - row * 0.0005 - 0.0016, z), 0.0005, 0.0032, segs=8, r2=0.0016 - row * 0.0003)
            xform(th, M(T(x, 0.0105, z), RX(0.25 + row * 0.2), T(-x, -0.0105, -z)))
            T_.append(th)
    t = join(T_, 'teeth')
    recalc(t); shade(t)
    paint(t, lambda g, n: hexmix(0xe8dcc0, 0xc8b490, smooth(0.0108, 0.008, g[:, 1])), edge=0xfff8e8)
    give(t, M_TOOTH)
    return t

body = build_body()
paint(body, skin_col, edge=0xf4ecd0)
give(body, M_SKIN)
flaps = build_flaps(body)
eyes = build_eyes()
teeth = build_teeth()
buds = build_buds(body)
skin = join([body] + flaps + eyes + buds + [teeth], 'skin')
skin.data.name = 'skin'
print('[paper_grazer] tris', tris(skin))
finish_pixel([skin], 'paper_grazer', tpm=56, poly=3000, spikes=0.6)
