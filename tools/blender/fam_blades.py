"""Improvised blades (items shiv, bone_knife, scrap_knife), lying flat along x with the grip toward -x: a glass shard
with a rag grip, a split long bone ground to an edge with its knuckle for a pommel and a leather-strip grip, a bar of
sharpened scrap iron with a cloth-bound grip. Rough, used, blood in the cracks."""
from fam_poles import *


def rag_grip(name, x0, x1, hy, hz, col=0x8a7a62, seed=0, cy=0.0, lumps=0.0016):
    """strips of rag bound round a grip: a lumpy oval sleeve with wrap ridges"""
    def sec(x):
        k = 1 + 0.08 * math.sin(x * 220 + seed)
        return ellipse(hy * k, hz * k, 16, cy=cy, sq=2.4)
    ob = loft(name, list(np.linspace(x0, x1, 22)), sec)
    displace(ob, lambda g, n: lumps * nz(g, 180, seed) + 0.0009 * (np.sin(g[:, 0] * 2 * math.pi / 0.016 + np.arctan2(g[:, 2], g[:, 1] - cy) * 1.0) > 0.6))
    shade(ob)
    def c(g, n):
        cc = lit(hexmix(col, hexmix(col, 0xffffff, 0.2) if False else col, 0) * (0.8 + 0.25 * (nz(g, 300, seed + 1) * 0.5 + 0.5))[:, None], n, 0.72, 0.4)
        cc = grime(cc, g, x0, x1, 0.4, seed + 2)
        return blood(cc, g, smooth(0.2, 0.6, nz(g, 60, seed + 3)) * 0.8, seed + 4, 70, col=(0x3a0a06, 0x5a120c))
    paint(ob, c, edge=0xc8b898)
    give(ob, M_(name + '_m', 'cloth', None, grain=(900, 0.14), wear=None))
    return ob


def build_shiv(key):
    setup(globals())
    out = [(-0.055, -0.012), (-0.01, -0.016), (0.03, -0.012), (0.075, -0.004), (0.098, 0.001), (0.07, 0.008), (0.035, 0.016), (0.0, 0.019), (-0.03, 0.015), (-0.058, 0.01)]
    TH = 0.0055
    def tap(x, z):
        edge = 1 - smooth(-0.004, 0.03, z) if z > 0 else 1 - smooth(0.004, -0.03, z)
        return 0.35 + 0.65 * min(1.0, abs(z) < 0.01 and 1.0 or 1 - 0.65 * smooth(0.008, 0.018, abs(z))) * (1 - 0.5 * smooth(0.05, 0.098, x))
    sh = flat_head('shard', out, TH, tap, 0.004, bevel=0.0008)
    displace(sh, lambda g, n: 0.0004 * nz(g, 150, 1) * (np.abs(n[:, 1]) > 0.5))
    shade(sh, sharp=math.radians(30))
    def c(g, n):
        cc = lit(hexmix(0x6a9a7a, 0x8ab89a, smooth(-0.5, 0.5, nz(g, 120, 2))), n, 0.6, 0.6)
        cc = mixc(cc, 0xd8f0e0, smooth(0.65, 0.95, n[:, 1] * 0.5 + 0.5 + 0.3 * nz(g, 200, 3)) * 0.4)
        cc = mixc(cc, 0xe8fff0, (np.abs(n[:, 1]) < 0.6) * 0.6)
        return blood(cc, g, smooth(0.04, 0.09, g[:, 0]) * smooth(0.1, 0.5, nz(g, 50, 4) + 0.3), 5, 60, col=(0x4a0a06, 0x7a1810))
    paint(sh, c, edge=0xf0fff8)
    give(sh, M_GLASSI)
    rg = rag_grip('rag', -0.064, -0.012, 0.0062, 0.0185, 0x9a8a6a, 6, cy=TH / 2)
    tie = loop_ring('tie', -0.016, 0.0, 0.0018, 0.0195, 0.0013, 0.0068, n=20, m=6, y=TH / 2)
    shade(tie)
    paint(tie, lambda g, n: lit(C(0x4a3a2a, len(g)), n))
    give(tie, M_('sh_cord', 'cloth', None, grain=(900, 0.1), wear=None))
    finish_item([sh, rg, tie], key, 384, 128)


def build_bone_knife(key):
    setup(globals())
    # the knuckle pommel: a lumpy condyle blob at -x
    kn = blob('knuckle', lambda x, y, z: (x * 0.019 - 0.004 * (x > 0) * x, y * 0.0125 * (1 + 0.15 * np.cos(z * 3)), z * 0.021 * (1 - 0.18 * np.exp(-((x + 0.3) ** 2) * 4) * (np.abs(z) < 0.2))), 8)
    xform(kn, T(-0.11, 0.0125, 0))
    sh = rod('shaft', np.linspace(-0.105, -0.02, 12), lambda x: 0.0105 - 0.0018 * math.sin((x + 0.105) / 0.085 * math.pi), 16, ry=lambda x: 0.0085, cy=lambda x: 0.0125)
    bn = join([kn, sh], 'bone')
    displace(bn, lambda g, n: 0.0005 * nz(g, 200, 1))
    shade(bn)
    def bc(g, n):
        cc = lit(hexmix(0xd8ccae, 0xe8e0c8, smooth(-0.5, 0.5, nz(g, 150, 2))), n, 0.75, 0.35)
        cc = mixc(cc, 0x8a7458, smooth(0.5, 0.8, nz(g, 300, 3)) * 0.4)
        return grime(cc, g, -0.13, -0.08, 0.35, 4)
    paint(bn, bc, edge=0xf4ecd8)
    give(bn, M_('bk_bone', 'organic', None, grain=(900, 0.12), wear=(0.52, 0.6, 0.3)))
    # the blade: the split shaft ground to an edge, its marrow channel showing along the flat
    X0, X1 = -0.025, 0.13
    spine = lambda x: 0.0075 - 0.002 * smooth(X0, X1, x) - 0.005 * smooth(X1 - 0.04, X1, x) ** 1.5
    edge = lambda x: -0.012 * (1 - smooth(X0 + 0.04, X1, x) ** 1.8) + 0.001
    th = lambda u, x: 0.0068 * (1 - u) ** 0.7 + 0.0006
    bl = blade_mesh('blade', X0, X1, spine, edge, th, nx=40)
    dense(bl, 0.004)
    displace(bl, lambda g, n: 0.0004 * nz(g, 300, 5))
    paint(bl, lambda g, n: np.zeros((len(g), 3)))
    def blc(g, n):
        u = blade_u(g, spine, edge)
        cc = lit(hexmix(0xd8ccae, 0xece4cc, smooth(-0.5, 0.5, nz(g * [0.2, 1, 1], 200, 6))), n, 0.75, 0.35)
        marrow = (np.abs(u - 0.35) < 0.14) & (n[:, 1] > 0.5) & (g[:, 0] < X1 - 0.03)
        cc = np.where(marrow[:, None], lit(hexmix(0x9a7a5a, 0xb8946a, smooth(-0.5, 0.5, nz(g, 900, 7))), n), cc)
        cc = mixc(cc, 0xf8f4e8, smooth(0.75, 0.95, u) * 0.6)
        return blood(cc, g, smooth(0.6, 0.9, u) * smooth(0.0, 0.5, nz(g, 50, 8) + 0.2), 9, 60, col=(0x3a0a06, 0x5a120c))
    paint(bl, blc, edge=0xfffaf0)
    xform(bl, T(0, 0.0125, 0))
    shade(bl, sharp=math.radians(30))
    give(bl, M_('bk_blade', 'organic', None, grain=(900, 0.12), wear=(0.52, 0.6, 0.3)))
    lw = tape('leather', -0.098, -0.03, lambda x: 0.0105 - 0.0018 * math.sin((x + 0.105) / 0.085 * math.pi), 0x5a3a22, 0.012, seed=10, th=0.0014)
    xform(lw, T(0, 0.0125, 0))
    finish_item([bn, bl, lw], key, 384, 128)


def build_scrap_knife(key):
    setup(globals())
    X0, X1 = -0.03, 0.15
    spine = lambda x: 0.011 - 0.009 * smooth(X1 - 0.05, X1, x) ** 1.3
    edge = lambda x: -0.014 * (1 - smooth(X0 + 0.06, X1, x) ** 2.2) + 0.0005 + 0.0008 * math.sin(x * 260)
    th = lambda u, x: 0.0042 * (1 - smooth(0.55, 1.0, u)) + 0.0004
    bl = blade_mesh('blade', X0, X1, spine, edge, th, nx=44)
    dense(bl, 0.005)
    displace(bl, lambda g, n: 0.0003 * nz(g, 250, 1))
    paint(bl, lambda g, n: np.zeros((len(g), 3)))
    def c(g, n):
        u = blade_u(g, spine, edge)
        cc = lit(hexmix(0x3a3634, 0x5a5450, smooth(-0.5, 0.5, nz(g, 120, 2))), n, 0.7, 0.45)
        cc = rust(cc, g, 0.7, 3, 140)
        grind = smooth(0.62, 0.72, u)
        gc = hexmix(0x9aa0a6, 0xc8ced2, smooth(-0.3, 0.3, np.sin(g[:, 0] * 700 + g[:, 2] * 2200)))
        cc = cc + (lit(gc, n, 0.7, 0.4) - cc) * grind[:, None]
        return blood(cc, g, smooth(0.5, 0.9, u) * smooth(0.0, 0.5, nz(g, 50, 4) + 0.1), 5, 60, col=(0x3a0a06, 0x5a120c))
    paint(bl, c, edge=0xd0d6da)
    shade(bl, sharp=math.radians(30))
    give(bl, M_STEEL)
    tang = slab('tang', 0.05, 0.008, 0.004, r=0.001, sq=10, cx=-0.075, cz=0.0, y0=-0.002, n=24, caps=(0.5,), br=2)
    shade(tang)
    paint(tang, lambda g, n: rust(lit(C(0x3a3634, len(g)), n), g, 0.7, 6))
    give(tang, M_STEEL)
    rg = rag_grip('cloth', -0.128, -0.026, 0.0085, 0.0135, 0x4a5a6a, 7)
    finish_item([bl, tang, rg], key, 384, 128)
