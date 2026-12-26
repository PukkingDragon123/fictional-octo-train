"""
THE SMALL OBJECTS (round 44): each icon of the UI as a model, about 40 mm, x right, y up, z to the eyes. ./icons.py renders
them into the icon sheets (set uikit.LIT[0] first); the scene models (./map.py...) stand some of them on their own tables.
"""
import os
from uikit import *
import uikit, blkit as _bk
ROOT_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')

k = dict(blotch=0.12, scratch=0.12, grime=0.45, ao=5, grain=0.02, chip_w=1.4, chips=0.4)
def E(n, c, e=None, **o): return mat(n, c, e, **{**k, **o})
OLIVE = E('olive', 0x74843c, 0xc8c49a); DOLIVE = E('dolive', 0x4c5a2a, 0xa8a478); YEL = E('yel', 0xf2b41c, 0xfff0b0); RED = E('red', 0xd23a22, 0xffb49a); GREEN = E('green', 0x3fb24a, 0xc8ffb0); BLUE = E('blue', 0x3f7fc4, 0xc4e6ff); PURP = E('purp', 0x8a5ab8, 0xe0c0ff)
BLACK = E('black', 0x2c2d2a, 0x8a8c84); DARK = E('dark', 0x45483f, 0xa0a498); BONE = E('bone', 0xe8dcb4, 0xfffbe8, scratch=0); PAPER = E('paper', 0xf2e8c8, None, chips=0, scratch=0, surf='paper'); INK = E('ink', 0x2a2418, None, chips=0, scratch=0)
BRASS = E('brass', 0xd89a34, 0xffe69a, surf='steel'); STEEL = E('steel', 0xb4bec2, 0xffffff, surf='steel'); COPPER = E('copper', 0xc8703a, 0xffc09a, surf='steel'); WOOD = E('wood', 0x9c6a34, 0xd8a868, rib=('y', 4.5, 0.25)); LEATH = E('leath', 0x7a4a26, 0xb8845a, surf='leather'); CLOTH = E('cloth', 0x9a8e54, 0xc8bc84, chips=0.2, surf='cloth'); SKIN = E('skin', 0xe8a888, 0xffd8c0, scratch=0); FLESH = E('flesh', 0xd0404a, 0xff9a90, scratch=0, chips=0.3); MEAT = E('meat', 0x9a2434, 0xe06a6a, scratch=0)
GLASS = E('glassy', 0xbfe8dc, 0xffffff, surf='glass', alpha=0.34, grime=0, chips=0, scratch=0); GLOWG = E('glowg', 0x3fe06a, None, glow=0.42, chips=0, scratch=0, grime=0, blotch=0); GLOWY = E('glowy', 0xffc030, None, glow=0.5, chips=0, scratch=0, grime=0, blotch=0); GLOWR = E('glowr', 0xf03a1c, None, glow=0.35, chips=0, scratch=0, grime=0, blotch=0); GOO = E('goo', 0x3cc050, None, glow=0.18, chips=0, scratch=0, grime=0.2)

def bx(m, x, y, z, w, h, d, b=1.0, r=None): o = box('b', (0, 0, 0), (w, h, d), None, b); shade(o, 0.5); give(o, m); xform(o, M(T(x, y, z), r if r is not None else np.eye(4))); return o
def cy(m, x, y, z, r, h, ax='y', b=0.8, segs=24, r2=None): o = cyl('c', (0, 0, 0), r, h, segs, bevel=b, axis=ax, r2=r2); shade(o, 0.6); give(o, m); xform(o, T(x, y, z)); return o
def sl(m, pts, z0, z1, b=1.0, holes=()): return slab('s', pts, z0, z1, m, b, holes=holes)
def tn(m, prof, segs=28, at=None): return turn('t', prof, m, segs, at)
def lt(m, prof, segs=28, at=None): o = lathe('l', prof, segs, at); shade(o, 0.6); give(o, m); return o
def tb(m, pts, r, n=40, s=10): return tube('w', pts, r, m, n, s)
def bl(m, x, y, z, rx, ry=None, rz=None): o = ellipsoid('e', (x, y, z), (rx, ry or rx, rz or rx), None, 12); shade(o); give(o, m); return o
def tor(m, R, r, x=0, y=0, z=0, face=True, nu=36): o = torus('o', R, r, nu, 10, (0, 0, 0), RX(math.pi / 2) if face else None); shade(o); give(o, m); xform(o, T(x, y, z)); return o
def rot(objs, m): [xform(o, m) for o in objs]; return objs
def star(n, r0, r1, a0=math.pi / 2): return [((r0 if i % 2 == 0 else r1) * math.cos(a0 + i / (2 * n) * 2 * math.pi), (r0 if i % 2 == 0 else r1) * math.sin(a0 + i / (2 * n) * 2 * math.pi)) for i in range(2 * n)]
def gearpts(r, t, d): return [(rr * math.cos((i + f) / t * 2 * math.pi), rr * math.sin((i + f) / t * 2 * math.pi)) for i in range(t) for f, rr in ((0.0, r - d), (0.2, r), (0.5, r), (0.7, r - d))]
def item(name, size=40, rx=0.0, ry=0.0, rz=0.0):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT_, 'public', 'models', 'bl', name + '.glb')); obs = [o for o in bpy.data.objects if o not in b and o.type == 'MESH']
    for o in obs: o.select_set(True)
    for o in obs: bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    g = np.concatenate([get_co(o) for o in obs]); c = (g.min(0) + g.max(0)) / 2; s = size / (g.max(0) - g.min(0)).max(); R = M(RX(rx), RY(ry), RZ(rz), S(s), T(*(-c)))
    for o in obs:
        xform(o, R)
        for m in o.data.materials:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE': n.interpolation = 'Closest'
    return obs

I = {}
def icon(f): I[f.__name__.rstrip('_')] = f; return f
@icon
def gear(): return [sl(BRASS, gearpts(20, 10, 4.6), -4, 4, 1.0, [(circ(7.5), None)]), tor(STEEL, 9, 2.0, z=3.4), tn(DARK, [(0, -3), (6, -3), (6, 3), (0, 3)], 8), tn(STEEL, [(0, 2), (3, 2), (2.4, 4.6), (0, 4.6)], 6)]
@icon
def wrench():
    o = [sl(STEEL, [(-3.4, -12), (3.4, -12), (3.0, 8), (-3.0, 8)], -2.6, 2.6, 1), sl(STEEL, circ(8.6, 26, 0, 13), -3.4, 3.4, 1, [([(-3.6, 11), (3.6, 11), (3.6, 24), (-3.6, 24)], None)]), sl(STEEL, circ(7.4, 24, 0, -15), -3.4, 3.4, 1, [(circ(3.6, 6, 0, -15), None)]), sl(RED, rect(2.6, 15, 0, -2), 1, 3.0, 0.4)]
    return rot(o, RZ(-0.7))
@icon
def play(): return [tn(BRASS, [(0, -5), (19, -5), (20, -2), (18, 1), (15.5, 2), (0, 2)], 36), tn(BLACK, [(0, 1.5), (15, 1.5), (15, 2.4), (0, 2.4)], 36), sl(GREEN, [(-6.5, -10), (11.5, 0), (-6.5, 10)], 2, 7.5, 1.6)]
@icon
def tape(): return [sl(BONE, chamfer(42, 27, 2), -4, 4, 1.2), sl(YEL, chamfer(36, 15, 1, 0, 3), 3.6, 4.6, 0.3), sl(BLACK, chamfer(22, 8.6, 2, 0, 2.6), 4.2, 5.0, 0.3), tn(BONE, [(0, 4.4), (3.2, 4.4), (3.2, 5.8), (0, 5.8)], 6, T(-6.6, 2.6, 0)), tn(BONE, [(0, 4.4), (3.2, 4.4), (3.2, 5.8), (0, 5.8)], 6, T(6.6, 2.6, 0)), sl(RED, rect(34, 2.4, 0, 9), 4.3, 5.0, 0.2), sl(DARK, [(-12, -13), (12, -13), (9.5, -7), (-9.5, -7)], 3.4, 5.6, 0.6)]
@icon
def clipboard():
    o = [sl(WOOD, chamfer(30, 38, 2, 0, -2), -2.5, 1.5, 0.9), sl(PAPER, rect(25, 30, 0, -4), 1.2, 2.4, 0.2), sl(STEEL, chamfer(17, 6, 1.6, 0, 15), 1, 5.5, 1.0), tor(STEEL, 3.6, 1.2, 0, 19.5, 2)]
    for i, y in enumerate((5.4, -2, -9.4)): o += [sl(INK, rect(12, 2.0, 4, y), 2.3, 2.8, 0), sl(GREEN if i < 2 else RED, rect(4.4, 4.4, -7.6, y), 2.3, 3.2, 0.3)]
    return o
@icon
def door():
    o = [sl(DARK, chamfer(33, 42, 3), -4, 0, 1.0, [(rect(24, 34, 0, -1), None)]), sl(BLACK, rect(25, 35, 0, -1), -5, -3.4, 0)]
    d = [sl(RED, chamfer(23, 33, 2, 11.5, -1), -1, 2.6, 1.0, [(chamfer(12, 9, 1.4, 11.5, 8), 1.4)]), tor(BRASS, 4.6, 1.2, 12, -5, 4.6), bx(BRASS, 12, -5, 4.0, 9, 1.4, 1.4, 0.3), bx(BRASS, 12, -5, 4.0, 1.4, 9, 1.4, 0.3), sl(YEL, chamfer(9, 6, 0.8, 11.5, 8), 1.3, 2.0, 0.2)]
    return o + rot(d, M(T(-11.5, 0, 0), RY(-0.55)))
@icon
def radio():
    o = [sl(OLIVE, chamfer(38, 25, 3, 0, -5), -7, 5, 1.4), sl(BLACK, chamfer(15, 15, 1.6, -8.6, -5), 4.6, 5.6, 0.4), sl(GLOWY, rect(14, 4.6, 9, 0.6), 4.8, 5.6, 0.2), tn(BRASS, [(0, 4.8), (4.4, 4.8), (4.4, 7.4), (3.6, 8), (0, 8)], 20, T(5.4, -10.5, 0)), tn(RED, [(0, 4.8), (2.4, 4.8), (2.4, 7), (0, 7)], 14, T(14, -10.5, 0)), cy(STEEL, 14, 14, -1, 1.0, 16), bl(RED, 14, 22.4, -1, 2.0), tb(DARK, [(-15, 7, -1), (-14, 12, -1), (0, 13, -1), (6, 12, -1), (7, 7, -1)], 1.5)]
    return o + [sl(OLIVE, rect(12, 1.3, -8.6, -10 + i * 3.2), 5.4, 6.2, 0) for i in range(4)]
@icon
def key(): return rot([sl(BRASS, circ(9.5, 28, 0, 10), -2.6, 2.6, 1.1, [(circ(4.8, 20, 0, 10), None)]), bx(BRASS, 0, -8, 0, 4.4, 28, 4.4, 1.0), bx(BRASS, 5.4, -18, 0, 8, 4, 3.4, 0.6), bx(BRASS, 4.4, -11, 0, 6, 3.4, 3.4, 0.6), sl(RED, chamfer(9, 13, 2, -12, 2), -1.6, 0.2, 0.5, [(circ(1.6, 10, -12, 6), None)]), tb(STEEL, [(-4, 10, 0), (-9, 11, 1), (-12, 6, 0)], 0.7, 20, 6)], RZ(-0.55))
@icon
def lamp(): return [lt(YEL, [(0, -18), (12, -18), (13, -16), (13, -12), (11, -11), (0, -11)], 28), lt(GLOWY, [(0, -11), (8.5, -10), (9.5, -2), (8.5, 6), (0, 7)], 24), lt(YEL, [(0, 7), (12, 6), (13, 8), (7, 13), (4, 14), (0, 14)], 28), tb(STEEL, [(-11, 7, 0), (-12, 18, 0), (0, 23, 0), (12, 18, 0), (11, 7, 0)], 1.3)] + [cy(STEEL, math.cos(a) * 11, -2, math.sin(a) * 11, 0.9, 19, b=0.2, segs=8) for a in (0.4, 2.0, 3.55, 5.1)] + [tor(STEEL, 11, 0.9, 0, -2, 0, False)]
@icon
def map_():
    o = []
    for i, (c, a) in enumerate(((-13.4, 0.42), (0, -0.42), (13.4, 0.42))):
        p = [sl(PAPER, rect(14.2, 32), -0.9, 0.9, 0.3), sl(GREEN if i != 1 else CLOTH, rect(12, 9 + i * 2, 0, -8 + i * 6), 0.7, 1.3, 0.1), sl(OLIVE, rect(12.4, 1.2, 0, 12 - i * 9), 0.7, 1.5, 0)]
        o += rot(p, M(T(c, 0, 0), RY(a)))
    return o + [tb(RED, [(-17, -10, 5), (-9, -4, 1.6), (-3, 2, -1.0), (4, 1, 4), (9, 6, 4.6)], 1.2, 30, 8), lt(RED, [(0, -1), (0.9, 0), (4.8, 9), (4.8, 12), (3, 14.4), (0, 15)], 20, T(10.5, 5, 6)), bl(BONE, 10.5, 16, 10, 2.0)]
@icon
def skull():
    h = ellipsoid('h', (0, 5, 0), (15.5, 14, 16), None, 16); j = box('j', (0, -9, 3.5), (17, 11, 17), None, 3.4)
    b = fuse([h, j], 'sk', 1.1, 5200); 
    for x in (-6.4, 6.4): boolean(b, ellipsoid('q', (x, 3.4, 14.5), (4.8, 4.9, 7), None, 8))
    boolean(b, extrude('n', [(-2.6, 0), (2.6, 0), (0, -5)], 12, M(T(0, -4.6, 8), RX(math.pi / 2))))
    shade(b); give(b, BONE); o = [b] + [bx(INK, x, 3, 9.2, 8, 8, 2, 0.6) for x in (-6.4, 6.4)] + [bx(INK, 0, -4, 9, 6, 6, 2, 0.4)]
    return o + [bx(INK, -6 + i * 4, -12.4, 12.2, 1.0, 6, 1.2, 0) for i in range(4)]
@icon
def jar(): return [lt(GLASS, [(0, -17), (12.4, -17), (13.4, -15), (13.4, 8), (11, 11), (11, 12), (0, 12)], 28), lt(GOO, [(0, -15), (11.4, -15), (11.8, -13), (11.8, 5), (0, 5)], 24), bl(FLESH, 1.5, -5, 1, 6.2, 5.4, 6), bl(FLESH, -2.5, -3, 4, 4, 4, 4), tb(FLESH, [(0, -9, 0), (-3, -12, 3), (2, -14, 5)], 1.0, 16, 6), lt(BRASS, [(0, 12), (12.4, 12), (12.4, 17), (11, 18.4), (0, 18.4)], 28), sl(PAPER, rect(11, 6, 0, -11), 13, 13.8, 0.1), sl(RED, rect(8, 1.6, 0, -10), 13.6, 14.2, 0)]
@icon
def bolt(): return [sl(YEL, [(3, 21), (-13, -3), (-3, -3), (-7, -21), (13, 4), (3, 4), (9, 21)], -4, 4, 1.5)]
@icon
def clock(): return rot([tn(BRASS, [(0, -5), (16, -5), (17.6, -3), (17.6, 3), (16, 5), (13.6, 5), (13.2, 3.4), (0, 3.4)], 40, T(0, -3, 0)), tn(PAPER, [(0, 3), (13.4, 3), (13.4, 3.8), (0, 3.8)], 36, T(0, -3, 0)), *[rot([sl(INK, rect(2.0 if a % 3 == 0 else 1.0, 3.6 if a % 3 == 0 else 2.0, 0, 10.6), 3.6, 4.4, 0)], M(T(0, -3, 0), RZ(a * math.pi / 6)))[0] for a in range(12)], rot([sl(RED, [(-1.1, -4), (1.1, -4), (0.7, 9.4), (-0.7, 9.4)], 4.2, 5.2, 0.2)], M(T(0, -3, 0), RZ(0.0)))[0], rot([sl(INK, [(-1.2, -2), (1.2, -2), (0.9, 7), (-0.9, 7)], 4, 4.8, 0.2)], M(T(0, -3, 0), RZ(-1.9)))[0], cy(STEEL, 0, 17.4, 0, 3.2, 6, b=0.8), cy(BRASS, 0, 21, 0, 4.6, 3.6, b=0.8), rot([cy(STEEL, 0, 17, 0, 2.2, 5, b=0.6)], M(T(0, -3, 0), RZ(-0.7)))[0], tn(BRASS, [(0, 4), (2, 4), (2, 5.8), (0, 6)], 14, T(0, -3, 0))], RZ(-0.12))
ARR = [(-3.4, -8), (3.4, -8), (3.4, 0), (9.4, 0), (0, 10.4), (-9.4, 0), (-3.4, 0)]
def _box(arrow, *ms): return rot([bx(WOOD, 0, 0, 0, 27, 20, 20, 0.8), bx(BRASS, -8, 0, 0, 3.6, 21.4, 21.4, 0.5), bx(BRASS, 8, 0, 0, 3.6, 21.4, 21.4, 0.5)], M(T(0, -8, 0), RY(0.35))) + rot([sl(arrow, ARR, -2.4, 2.4, 1.0)], M(*ms))
@icon
def lift(): return _box(GREEN, T(0, 13, 4))
@icon
def putdown(): return _box(YEL, T(0, 13, 4), RZ(math.pi))
@icon
def push(): return _box(YEL, T(16, 11, 6), RZ(-math.pi / 2))
@icon
def toss(): return _box(RED, T(10, 13, 4), RZ(-0.8))
@icon
def vault(): return [bx(WOOD, 0, -10, 0, 16, 13, 16, 0.8), bx(BRASS, 0, -10, 0, 17.4, 3.4, 17.4, 0.5), bx(OLIVE, 0, -18, 0, 40, 4, 18, 0.8), tb(YEL, [(-17, -14, 4), (-15, 4, 4), (0, 12, 4), (12, 6, 4), (14.6, -1, 4)], 2.6), sl(YEL, [(8, -1), (21, -1), (14.8, -11)], 1.6, 6.4, 1.0)]
@icon
def crawl(): return [bx(WOOD, 0, 8, 0, 40, 5, 20, 0.9), bx(BRASS, -17, -5, 0, 3.4, 22, 16, 0.6), bx(BRASS, 17, -5, 0, 3.4, 22, 16, 0.6), bx(OLIVE, 0, -18, 0, 42, 4, 20, 0.8)] + rot([sl(YEL, [(-3, -11), (3, -11), (3, 1), (8, 1), (0, 11), (-8, 1), (-3, 1)], -2.4, 2.4, 1.0)], M(T(0, -6, 6), RZ(-math.pi / 2)))
@icon
def crouch(): return [bx(OLIVE, 0, -18, 0, 38, 4, 20, 0.8), bx(YEL, 0, -15.6, 0, 32, 1.4, 16, 0.4)] + rot([sl(YEL, [(-4, -14), (4, -14), (4, 2), (11, 2), (0, 14), (-11, 2), (-4, 2)], -3, 3, 1.2)], M(T(0, 2, 0), RZ(math.pi)))
@icon
def coin(): return [tn(BRASS, [(0, -3), (18.6, -3), (20, -2), (20, 2), (18.6, 3), (16.4, 3), (16, 1.8), (0, 1.8)], 40), sl(BRASS, [(-2.2, -12), (2.2, -12), (2.2, 12), (-2.2, 12)], 1.5, 3.6, 0.6), tb(BRASS, [(7, 6, 2.6), (3, 9.4, 2.6), (-5, 8, 2.6), (-6, 3, 2.6), (0, 0, 2.6), (6, -3, 2.6), (5, -8, 2.6), (-3, -9.4, 2.6), (-7, -6, 2.6)], 1.9, 50, 8)]
@icon
def crate():
    o = [bx(WOOD, 0, -1, 0, 32, 28, 28, 0.8)] + [bx(BRASS, x, -1, 0, 4, 29.6, 29.6, 0.5) for x in (-10, 10)] + [bx(WOOD, 0, 13, z, 34, 3.4, 8, 0.6) for z in (-10, 0, 10)]
    return rot(o + [sl(RED, [(-2, 1), (2, 1), (2, -8), (-2, -8)], 14, 15.6, 0.3), sl(RED, [(-6, 0), (6, 0), (0, 7)], 14, 15.6, 0.3)], M(RX(0.28), RY(-0.5)))
@icon
def siren(): return [lt(STEEL, [(0, -18), (16, -18), (17, -16), (17, -11), (14, -9), (0, -9)], 32), lt(GLOWR, [(0, -9), (11.5, -9), (12, 2), (9, 10), (0, 13)], 28), lt(YEL, [(17, -16), (17.5, -15.4), (17.5, -12), (17, -11.4)], 32), tor(STEEL, 12.6, 1.0, 0, -2, 0, False)] + [tb(STEEL, [(math.cos(a) * 13, -9, math.sin(a) * 13), (math.cos(a) * 13, 3, math.sin(a) * 13), (math.cos(a) * 8, 12, math.sin(a) * 8), (0, 15, 0)], 0.8, 20, 6) for a in (0.7, 2.27, 3.84, 5.4)]
@icon
def blueprint():
    o = [bx(BLUE, 2, 1, -1.5, 28, 25, 1.6, 0.3), cy(BLUE, 2, -13, 0, 4.4, 33, 'x'), cy(PAPER, 2, -13, 0, 3.0, 34.6, 'x'), cy(BLUE, 2, 14.6, -1.5, 2.4, 31, 'x')]
    for (a, b, w, h) in ((2, 7, 20, 1.3), (2, -5, 20, 1.3), (-7.4, 1, 1.3, 13), (11.4, 1, 1.3, 13), (1, 1, 1.3, 8), (6, 1, 10, 1.3)): o.append(bx(PAPER, a, b, -0.4, w, h, 1, 0))
    return rot(o, RZ(0.24))
@icon
def ledger(): return rot([bx(GREEN, 0, 0, 0, 28, 36, 9, 1.4), bx(PAPER, 1.4, 0, 0, 27.4, 33, 6.4, 0.4), bx(DOLIVE, -13, 0, 0, 4, 36.4, 9.8, 1.2), sl(BRASS, chamfer(14, 9, 1.4, 2, 7), 4, 5.4, 0.4), sl(RED, [(6, -20), (8.4, -18.4), (10.8, -20), (10.8, 3), (6, 3)], 4.4, 5.2, 0.1)], RY(0.35))
def _phone(up):
    o = [lt(BLACK, [(0, -15), (17, -15), (17.6, -13), (12, -3), (10, 1), (0, 1)], 4, RY(math.pi / 4)), tn(BRASS, [(0, 0), (8.6, 0), (8.6, 1.6), (6, 2.4), (0, 2.4)], 28, M(T(0, -7.4, 10.4), RX(-0.62)))]
    o += [tn(BONE, [(0, 2), (1.3, 2), (1.3, 3), (0, 3)], 8, M(T(0, -7.4, 10.4), RX(-0.62), RZ(i / 8 * 6.283), T(6, 0, 0))) for i in range(8)]
    h = [tb(BLACK, [(-14, 0, 0), (-12, 4.6, 0), (0, 6.6, 0), (12, 4.6, 0), (14, 0, 0)], 2.6, 30, 10), cy(BLACK, -14, -1.6, 0, 5, 5, b=1.2, r2=4), cy(BLACK, 14, -1.6, 0, 5, 5, b=1.2, r2=4), tor(RED, 4.4, 0.8, -14, -3.6, 0, False), tor(RED, 4.4, 0.8, 14, -3.6, 0, False)]
    return o + (rot(h, M(T(3, 13, 2), RZ(0.45))) if up else rot(h, T(0, 5, 0)))
@icon
def phone(): return _phone(False)
@icon
def phoneOff(): return _phone(True)
@icon
def plug(): return rot([cy(YEL, 0, -4, 0, 8.4, 17, b=1.6), cy(BLACK, 0, 6, 0, 9.4, 4, b=0.8), bx(BRASS, -4, 13, 0, 2.2, 12, 5, 0.5), bx(BRASS, 4, 13, 0, 2.2, 12, 5, 0.5), tb(BLACK, [(0, -12, 0), (0, -17, 0), (6, -21, 0), (12, -17, 1), (14, -22, 2)], 2.4, 30, 10), tor(BLACK, 8.5, 0.9, 0, -4, 0, False)], RZ(-0.35))
@icon
def reel(): return [sl(STEEL, circ(20, 40), -4, -2.6, 0.4, [(circ(5.4, 20, 10.4 * math.cos(a), 10.4 * math.sin(a)), None) for a in (math.pi / 2, math.pi / 2 + 2.094, math.pi / 2 + 4.189)]), sl(STEEL, circ(20, 40), 2.6, 4, 0.4, [(circ(5.4, 20, 10.4 * math.cos(a), 10.4 * math.sin(a)), None) for a in (math.pi / 2, math.pi / 2 + 2.094, math.pi / 2 + 4.189)]), tn(LEATH, [(0, -2.6), (15.4, -2.6), (15.4, 2.6), (0, 2.6)], 36), tn(RED, [(0, 3), (4.4, 3), (4.4, 5.6), (0, 5.6)], 6)]
@icon
def walkie(): return rot([sl(YEL, chamfer(19, 32, 2.6, 0, -4), -5.4, 5.4, 1.6), sl(BLACK, chamfer(14, 11, 1.4, 0, -11), 5, 6.2, 0.4), sl(GLOWG, rect(12, 5.4, 0, 5.4), 5.0, 6.0, 0.2), cy(BLACK, -5.6, 17.5, 0, 1.9, 15, b=0.6), cy(BRASS, 4.6, 13.6, 0, 2.6, 4), bx(RED, -10, 0, 0, 2.4, 9, 5, 0.6)] + [sl(YEL, rect(11, 1.1, 0, -14 + i * 2.8), 6, 6.8, 0) for i in range(3)], RZ(0.12))
@icon
def joystick(): return [lt(DARK, [(0, -18), (18, -18), (18.6, -16), (16, -9), (0, -9)], 8, RY(0.39)), lt(BLACK, [(0, -9.4), (9, -9.4), (6, -5), (3, -3), (0, -3)], 24), cy(STEEL, 0, 2, 0, 2.2, 17), bl(RED, 0, 13, 0, 7.4), tn(YEL, [(0, 0), (3, 0), (3, 2), (0, 2)], 16, M(T(11, -11.6, 11), RX(-1.0)))]
@icon
def dossier(): return [sl(CLOTH, chamfer(36, 27, 1.4, 0, -2), -2.6, -1, 0.4), sl(CLOTH, chamfer(13, 6, 1.4, -9, 13), -2.6, -1, 0.4), sl(PAPER, rect(31, 24, 1, 0), -1, 0.6, 0.2), sl(CLOTH, chamfer(36, 23, 1.4, 0, -5), 0.6, 2.4, 0.4), sl(PAPER, rect(12, 13, 8, -4), 2.3, 3.2, 0.2), sl(INK, rect(9, 8, 8, -3), 3.1, 3.6, 0), tb(STEEL, [(6, 5, 3.4), (6, 0, 4), (9, 0, 4), (9, 6, 3.6), (4.6, 6, 3.4), (4.6, -1, 4)], 0.7, 30, 6), sl(RED, rect(11, 3, -9, 0.6), 2.3, 3.0, 0.1), sl(INK, rect(11, 1.5, -9, -5), 2.3, 2.8, 0), sl(INK, rect(11, 1.5, -9, -9), 2.3, 2.8, 0)]
@icon
def pin(): return rot([bl(RED, 0, 12, 0, 8.6), lt(STEEL, [(0, -20), (0.7, -16), (1.2, 4), (0, 6)], 10), tor(BRASS, 3.6, 1.2, 0, 4, 0, False)], RZ(-0.3))
@icon
def compass(): return item('item_compass', 42, rx=1.0)
@icon
def lens(): return rot([tor(BRASS, 12.4, 2.4, 0, 7, 0), tn(GLASS, [(0, -1), (11.4, -0.6), (11.4, 0.6), (0, 1.6)], 32, T(0, 7, 0)), cy(BRASS, 0, -7.6, 0, 2.4, 5), cy(WOOD, 0, -16, 0, 3.4, 14, b=1.4)], RZ(0.7))
@icon
def boot(): return [sl(LEATH, [(-10, -12), (15, -12), (17, -8), (15, -4.6), (4, -1), (3, 17), (-10, 17)], -7, 7, 3.0), sl(BLACK, [(-12, -17), (17, -17), (18, -12), (-12, -12)], -8, 8, 1.2), bx(BLACK, -8, -18.6, 0, 9, 4, 15, 0.8), lt(CLOTH, [(6, 15), (8.4, 15), (8.4, 19), (6, 19)], 20, T(-3.4, 0, 0))] + [bx(YEL, 3.6, 1 + i * 4.4, 0, 2.4, 1.2, 10, 0.3) for i in range(4)]
@icon
def crt(): return [sl(OLIVE, chamfer(38, 30, 3, 0, 1), -10, 6, 1.6, [(chamfer(26, 20, 2.4, -3, 2), 2)]), sl(GLOWG, chamfer(25, 19, 2.4, -3, 2), 1, 3.2, 1.0), sl(DOLIVE, rect(20, 1.6, -4, 6), 3, 3.8, 0), sl(DOLIVE, rect(13, 1.6, -7, 2), 3, 3.8, 0), sl(DOLIVE, rect(17, 1.6, -5, -2), 3, 3.8, 0), tn(BRASS, [(0, 5.6), (2.6, 5.6), (2.6, 8), (0, 8)], 14, T(14.6, 8, 0)), tn(RED, [(0, 5.6), (1.9, 5.6), (1.9, 7.4), (0, 7.4)], 14, T(14.6, 0, 0)), bx(BLACK, -10, -15.6, -2, 6, 4, 14, 0.8), bx(BLACK, 10, -15.6, -2, 6, 4, 14, 0.8)]
@icon
def lattice():  # the skill tree: one small tree in its clay pot, the finished model of ../tree/icon.py (src/ui/menus/treeIcon.data.ts)
    import base64, re
    d = open(os.path.join(ROOT_, 'src', 'ui', 'menus', 'treeIcon.data.ts')).read(); raw = lambda k: base64.b64decode(re.search(r"TREE_%s = '([^']+)'" % k, d).group(1))
    p = np.frombuffer(raw('P'), np.int8).reshape(-1, 3) / 127 * 20.0; f = np.frombuffer(raw('I'), '<u2').reshape(-1, 3); pal = [int(v) for v in re.search(r'TREE_PAL = \[([^\]]+)\]', d).group(1).split(',')]; c = np.array([[(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255] for v in pal])[np.frombuffer(raw('C'), np.uint8)] ** 2.2; g = c @ [.3, .59, .11]; c = np.clip((g[:, None] + (c - g[:, None]) * 1.35) * 0.52, 0, 1)
    me = bpy.data.meshes.new('tree'); me.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).tolist(), [], f.tolist()); a = me.color_attributes.new('Leaf', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.repeat(np.c_[c, np.ones(len(c))], 3, 0).astype(np.float32).ravel()); o = bpy.data.objects.new('tree', me); bpy.context.collection.objects.link(o)
    m = bpy.data.materials.new('leaf'); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.55; v = n.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Leaf'; n.links.new(v.outputs[0], b.inputs['Base Color']); return [give(o, m)]
@icon
def scale():
    o = [lt(BRASS, [(0, -20), (10, -20), (9, -17), (3, -15.6), (0, -15.6)], 24), cy(BRASS, 0, -1, 0, 1.7, 32), bl(BRASS, 0, 16, 0, 3), rot([cy(BRASS, 0, 0, 0, 1.4, 34, 'x')], M(T(0, 11, 0), RZ(0.14)))[0]]
    for x, y, m in ((-16.6, 8.6, GLOWG), (16.6, 13.2, RED)): o += [tb(STEEL, [(x, y, 0), (x - 5.4, y - 13, 0)], 0.5, 6, 5), tb(STEEL, [(x, y, 0), (x + 5.4, y - 13, 0)], 0.5, 6, 5), lt(BRASS, [(0, -2.6), (5, -1.6), (6.6, 0.6), (5.8, 0.6), (0, -1.2)], 20, T(x, y - 13, 0)), bl(m, x, y - 11, 0, 3.4)]
    return o
@icon
def flask(): return [lt(GLASS, [(0, -18), (15, -18), (16.4, -15.6), (5, 6), (5, 17), (6.4, 18.6), (0, 18.6)], 28), lt(GOO, [(0, -16), (14, -16), (14.6, -14.6), (8, -2), (0, -2)], 24), bl(GLOWG, 3, -9, 6, 2), bl(GLOWG, -5, -12, 6, 1.5), tor(BRASS, 5.4, 1.1, 0, 7, 0, False), cy(LEATH, 0, 19, 0, 4.6, 5)]
@icon
def spool():  # filament: black flanges, the green wound between them, its loose end
    o = [cy(BLACK, 0, 0, z, 19, 2.2, 'z', 0.6, 36) for z in (-7.4, 7.4)] + [cy(GREEN, 0, 0, 0, 16, 12.8, 'z', 0.4, 36)] + [tor(GREEN, 16, 1.15, z=z) for z in (-5, -2.5, 0, 2.5, 5)] + [tor(YEL, 17.4, 0.7, z=8.4), tor(STEEL, 5.6, 1.6, z=8.4), cy(PAPER, 0, 0, 8.5, 4.4, 0.6, 'z', 0.1, 24)]
    o += [sl(GREEN, [(math.cos(a) * r, math.sin(a) * r) for r, a in ((8.4, q - 0.34), (14.6, q - 0.42), (14.6, q), (14.6, q + 0.42), (8.4, q + 0.34))], 8.3, 8.9, 0.1) for q in (0.5, 2.6, 4.7)] + [tb(GREEN, [(14, 8, 2), (19, 13, 4), (22, 11, 6), (21, 6, 7)], 1.1, 18, 8)]
    return rot(o, RY(-0.62))
@icon
def cabinet():
    o = [sl(OLIVE, chamfer(26, 40, 1.4), -11, 8, 1.0)]
    for i, y in enumerate((12.6, 0, -12.6)): z = 6 if i == 1 else 0; o += [sl(OLIVE, chamfer(22.4, 11, 1, 0, y), 7, 9.4 + z, 0.8), sl(PAPER, rect(8, 3, 0, y + 2.4), 9.2 + z, 10 + z, 0), tb(BRASS, [(-4, y - 2, 9 + z), (-3.6, y - 2.4, 11.6 + z), (3.6, y - 2.4, 11.6 + z), (4, y - 2, 9 + z)], 0.9, 16, 6)]
    return o + [bx(PAPER, 0, 5.4, 11, 18, 4, 3.4, 0.2)]
@icon
def credit(): return [tn(BRASS, [(0, -3), (18.6, -3), (20, -2), (20, 2), (18.6, 3), (16.4, 3), (16, 1.8), (0, 1.8)], 40), tor(GLOWG, 9.4, 1.2, z=2.6), tor(GLOWG, 4.4, 1.0, z=2.6), bx(GLOWG, 0, 0, 2.4, 19, 1.8, 1.6, 0.2), bx(GLOWG, 0, 0, 2.4, 1.8, 19, 1.6, 0.2)]
@icon
def club(): return item('item_spiked_club', 46, rz=0.95)
@icon
def medkit(): return [sl(BONE, chamfer(38, 28, 3, 0, -3), -8, 8, 1.8), sl(RED, [(-3.4, -12), (3.4, -12), (3.4, -6.4), (9, -6.4), (9, 0.4), (3.4, 0.4), (3.4, 6), (-3.4, 6), (-3.4, 0.4), (-9, 0.4), (-9, -6.4), (-3.4, -6.4)], 7.6, 9.4, 0.4), tb(BLACK, [(-8, 11, 0), (-7, 17, 0), (7, 17, 0), (8, 11, 0)], 1.8), bx(BRASS, -13, 8, 8, 4, 5, 2.4, 0.4), bx(BRASS, 13, 8, 8, 4, 5, 2.4, 0.4)]
@icon
def pot(): return item('item_pot', 42, rx=0.35)
@icon
def sprout():
    leaf = lambda s: rot([sl(GREEN, [(0, 0), (6, 3), (13, 2), (17, -2), (12, -5), (5, -5)], -1.2, 1.2, 0.9)], M(T(0, 5, 0), S(s, 1, 1), RZ(0.5)))
    return [lt(COPPER, [(0, -20), (8.4, -20), (11.6, -5), (13, -5), (13, -1), (0, -1)], 24), cy(LEATH, 0, -0.6, 0, 10.6, 1.6), tb(GREEN, [(0, -1, 0), (0.6, 3, 0), (0, 7, 0)], 1.5, 12, 8)] + leaf(1) + leaf(-1) + rot([sl(GREEN, [(0, 0), (4, 6), (0, 14), (-4, 6)], -1.2, 1.2, 0.9)], T(0, 6, 0))
@icon
def pail(): return [lt(STEEL, [(0, -18), (11, -18), (15, 8), (16.4, 8), (16.4, 10), (13.6, 10), (13, 6), (0, 6)], 28), lt(BRASS, [(12, -11), (12.8, -11), (13.4, -7), (12.6, -7)], 28), bl(CLOTH, 0, 5, 0, 12.4, 4.4, 12.4), tb(BLACK, [(-15, 8, 0), (-14, 17, 3), (0, 21, 4), (14, 17, 3), (15, 8, 0)], 1.2)]
@icon
def bunk(): return rot([bx(OLIVE, x, 0, z, 2.6, 34, 2.6, 0.5) for x in (-18, 18) for z in (-7, 7)] + [bx(CLOTH, 0, y, 0, 34, 5, 14, 1.6) for y in (7, -9)] + [bx(BONE, -12, y + 3.6, 0, 9, 3.6, 11, 1.4) for y in (7, -9)] + [bx(RED, 5, y + 1.4, 0, 21, 4.4, 14.8, 1.4) for y in (7, -9)] + [bx(OLIVE, 0, y - 3.4, 7, 36, 2.2, 2.2, 0.4) for y in (7, -9)], M(RX(0.25), RY(-0.35)))
@icon
def mug(): return item('item_mug', 40, rx=0.3, ry=0.5)
@icon
def pills(): return item('item_painkillers', 42)
@icon
def skip(): return rot([sl(YEL, [(-20, 10), (-14, -12), (14, -12), (20, 10)], -9, 9, 1.0, [([(-16, 12), (-11, -9), (11, -9), (16, 12)], None)]), sl(YEL, [(-19, 9), (-13.6, -11), (13.6, -11), (19, 9)], -9.4, -7.6, 0.4), sl(YEL, [(-19, 9), (-13.6, -11), (13.6, -11), (19, 9)], 7.6, 9.4, 0.4), bl(LEATH, -4, 6, 0, 9, 6, 7), bl(DARK, 7, 7, 0, 7, 6, 6), bx(BLACK, -9, -14, 0, 4, 4, 16, 0.8), bx(BLACK, 9, -14, 0, 4, 4, 16, 0.8)], RX(0.22))
@icon
def roller(): return rot([cy(YEL, 0, 12, 0, 6.4, 30, 'x', 1.0), cy(STEEL, 0, 12, 0, 2, 34, 'x', 0.3), tb(STEEL, [(17, 12, 0), (21, 11, 0), (21, 3, 0), (0, 1, 0), (0, -6, 0)], 1.3, 40, 8), cy(WOOD, 0, -13, 0, 3.2, 16, b=1.4)], RZ(0.25))
@icon
def mop(): return [lt(YEL, [(0, -19), (11, -19), (14.6, -2), (16, -2), (16, 0), (13, 0), (0, -3)], 28), rot([cy(WOOD, 0, 8, 0, 1.6, 34, b=0.5)], RZ(-0.35))[0], bl(BONE, 1, -3, 0, 10, 4.6, 9), tb(STEEL, [(-14, -1, 0), (-13, 7, 6), (0, 9, 11), (13, 7, 6), (14, -1, 0)], 0.9)]
@icon
def laurel():
    o = [tn(BRASS, [(0, -2), (9, -2), (10, 0), (9, 2), (0, 2)], 28), sl(BRASS, star(5, 6.4, 2.8), 1.6, 3.6, 0.5)]
    for s in (-1, 1):
        for i in range(7): a = -math.pi / 2 + s * (0.42 + i * 0.36); o += rot([sl(GREEN, [(0, -5), (3, 0), (0, 5.4), (-3, 0)], -1.2, 1.2, 0.7)], M(T(15.6 * math.cos(a), 15.6 * math.sin(a), 0), RZ(a + s * 0.45)))
    return o + [sl(RED, [(-5, -12), (5, -12), (6, -21), (2, -18.6), (0, -21), (-2, -18.6), (-6, -21)], -3, -1.4, 0.3)]
@icon
def vitrine(): return [bx(WOOD, 0, -15, 0, 30, 9, 24, 1.0), sl(BRASS, chamfer(12, 4, 0.8, 0, -15), 12, 13, 0.3), bx(GLASS, 0, 4, 0, 26, 29, 20, 0.6), lt(BRASS, [(0, -10), (6, -10), (5, -8), (1.8, -6), (1.8, -4), (6, 2), (6.6, 9), (0, 9)], 24), bl(GLOWY, 0, 10, 0, 4.4)] + [bx(BRASS, x, 4, z, 1.4, 30, 1.4, 0.2) for x in (-13, 13) for z in (-10, 10)] + [bx(BRASS, 0, 19, 0, 28, 1.8, 22, 0.5)]
@icon
def cage(): return [lt(DARK, [(0, -20), (16, -20), (16.6, -18), (16, -15), (0, -15)], 28), lt(DARK, [(0, 14), (15, 13), (15.4, 15), (4, 20), (0, 20.4)], 28), tor(BRASS, 3, 0.9, 0, 23, 0)] + [cy(STEEL, 14 * math.cos(a), -0.6, 14 * math.sin(a), 0.9, 29, b=0.2, segs=8) for a in [i / 10 * 6.283 for i in range(10)]] + [bl(PURP, 0, -9, 0, 8, 6.4, 7.4), bl(PURP, 3, -2, 3, 4.6, 4.4, 4.4), bl(GLOWY, 4, -1.4, 7.2, 1.2), bl(GLOWY, 0.6, -1.4, 7.0, 1.2)]
@icon
def hive(): return [bx(YEL, 0, -9, 0, 30, 14, 22, 1.0), bx(OLIVE, 0, 3.6, 0, 30, 10, 22, 1.0), bx(STEEL, 0, 11, 0, 34, 4, 26, 0.8), sl(BLACK, rect(15, 2.6, 0, -13), 10.6, 11.6, 0), bx(WOOD, 0, -17.4, 2, 34, 3, 28, 0.6), bl(YEL, 6, -2, 14, 3.6, 2.8, 2.8), bl(BLACK, 9.6, -1.6, 14, 2.0), bl(BONE, 5, 1.6, 14, 2.4, 0.7, 3.4)]
@icon
def camp(): return [obj_tent(), bx(GLOWY, 0, -11, 8.6, 7, 13, 4, 0.4), cy(WOOD, 0, 9, -12, 1.0, 18, b=0.2), rot([sl(RED, [(0, 0), (11, -3.4), (0, -7)], -0.6, 0.6, 0.2)], T(0.6, 18, -12))[0], bx(LEATH, 0, -19, 0, 42, 2.6, 30, 0.6)]
def obj_tent():
    o = extrude('tent', [(-19, 0), (19, 0), (0, -28)], 24, M(T(0, -18, -12), RX(math.pi / 2))); bevel_mod(o, 0.8, 2); boolean(o, extrude('cut', [(-5.4, 0), (5.4, 0), (0, -17)], 9, M(T(0, -18.4, 6), RX(math.pi / 2)))); shade(o, 0.5); give(o, OLIVE); return o
# ---- round 44's own
@icon
def heart():
    b = fuse([ellipsoid('a', (-5, 1, 0), (9.4, 11, 8.4), RZ(0.3), 12), ellipsoid('b', (5.4, 0, 1), (9, 11.6, 8.4), RZ(-0.3), 12), ellipsoid('c', (1, -8, 0), (8.4, 11, 7.4), RZ(0.2), 12)], 'ht', 1.0, 5000); shade(b); give(b, FLESH)
    return [b, tb(FLESH, [(-2, 8, 0), (-3, 15, 0), (2, 20, 0), (9, 18, 0), (11, 13, 0)], 3.2, 30, 12), tb(BLUE, [(5, 8, 3), (5, 14, 4), (-3, 16.6, 4), (-10, 15, 3)], 2.5, 30, 12), tb(BLUE, [(-9, 8, 0), (-11, 14, -1), (-10, 19, -1)], 2.4, 20, 12), tb(MEAT, [(-9, 3, 8), (-3, -2, 9.4), (0, -9, 8.6), (3, -15, 5)], 1.0, 24, 8), tb(MEAT, [(9, 3, 9), (6, -4, 9.6), (3, -7, 9)], 0.9, 20, 8), bl(SKIN, -7, 5, 7, 2.2, 3, 1.4)]
@icon
def letter(): return rot([sl(PAPER, chamfer(40, 27, 1), -2, 1.6, 0.6), sl(BONE, [(-19, 12.6), (19, 12.6), (0, -3.4)], 1.4, 3.0, 0.5), tn(RED, [(0, 2.6), (5.4, 2.6), (5.8, 3.6), (5, 5.2), (3.6, 4.4), (0, 4.4)], 18, T(0, -1.6, 0)), sl(BLUE, rect(38, 1.8, 0, -11.4), 1.4, 2.2, 0), sl(RED, rect(9, 1.8, -13, -11.4), 1.6, 2.4, 0), sl(RED, rect(9, 1.8, 7, -11.4), 1.6, 2.4, 0)], RZ(0.1))
@icon
def switches(): return [sl(OLIVE, chamfer(38, 34, 3), -5, 3, 1.4)] + [o for i, (x, y) in enumerate(((-11, 8), (0, -4), (11, 4))) for o in (sl(BLACK, rect(4.4, 27, x, 0), 2.6, 3.4, 0.2), bx(STEEL, x, y, 5, 9, 6, 5.4, 1.0), bx((RED, YEL, GREEN)[i], x, y, 7.8, 9.2, 1.5, 0.8, 0.1))]
@icon
def keycap(): return rot([lt(BONE, [(0, -11), (24, -11), (24.6, -9), (18.4, 8), (17, 9.4), (0, 8.4)], 4, RY(math.pi / 4))] + rot([sl(RED, [(-1.8, -7), (1.8, -7), (1.8, 0), (6, 0), (0, 7.6), (-6, 0), (-1.8, 0)], 0, 1.4, 0.2)], M(T(0, 8.6, 0), RX(-math.pi / 2))), RX(0.85))
@icon
def speaker(): return [sl(DARK, chamfer(28, 38, 3), -7, 5, 1.4), tn(BRASS, [(9.6, 4), (12, 4), (12, 6), (9.6, 6.6)], 28, T(0, -5, 0)), tn(BLACK, [(0, 2), (4, 2.4), (10, 6), (10, 4), (0, 4)], 28, T(0, -5, 0)), bl(RED, 0, -5, 3, 4), tn(BRASS, [(3.4, 4), (5.4, 4), (5.4, 6), (3.4, 6.2)], 20, T(0, 12, 0)), tn(BLACK, [(0, 5), (3.6, 5), (0, 6)], 20, T(0, 12, 0))]
@icon
def tag(): return rot([sl(CLOTH, [(-9, -20), (9, -20), (9, 9), (4, 16), (-4, 16), (-9, 9)], -1.2, 1.2, 0.6, [(circ(2.2, 14, 0, 11), None)]), tor(BRASS, 3.2, 1.0, 0, 11, 1.0), tb(BONE, [(0, 11, 1.6), (3, 17, 2), (-2, 21, 0), (-8, 23, -2)], 0.8, 20, 6), sl(INK, rect(12, 1.8, 0, 3), 1.1, 1.8, 0), sl(INK, rect(12, 1.8, 0, -1.4), 1.1, 1.8, 0), sl(RED, [(-5, -15), (-3, -17), (5, -9), (3, -7)], 1.1, 2.0, 0.1), sl(RED, [(3, -17), (5, -15), (-3, -7), (-5, -9)], 1.1, 2.0, 0.1)], RZ(0.18))
@icon
def pack():
    return [sl(OLIVE, chamfer(27, 32, 5, 0, -2), -7, 6, 2.6), sl(DOLIVE, chamfer(28, 13, 4, 0, 10), -7.6, 7.6, 2.2), sl(DOLIVE, chamfer(18, 13, 2.4, 0, -10), 5.6, 9.4, 1.4), bx(LEATH, -7, 2, 7.6, 2.6, 13, 1.4, 0.4), bx(LEATH, 7, 2, 7.6, 2.6, 13, 1.4, 0.4), bx(BRASS, -7, -2.4, 8.4, 4, 3.4, 1.4, 0.4), bx(BRASS, 7, -2.4, 8.4, 4, 3.4, 1.4, 0.4), cy(RED, 0, 19.6, -1, 4.2, 28, 'x', 1.0), tb(LEATH, [(-5, 16, -4), (0, 24, -7), (5, 16, -4)], 1.1)]
@icon
def camera(): return item('item_camera_polaroid', 42, ry=0.3, rx=0.15)
@icon
def hammer(): return rot([cy(WOOD, 0, -6, 0, 2.4, 32, b=1.0), bx(STEEL, 0, 13, 0, 22, 8, 8, 1.2), cy(STEEL, 12.6, 13, 0, 5.2, 5, 'x', 1.0), sl(STEEL, [(-10, 17), (-20, 12), (-10, 10)], -3.4, 3.4, 0.8), cy(RED, 0, -18, 0, 2.9, 8, b=0.8)], RZ(-0.5))
@icon
def flag(): return [cy(WOOD, -12, -1, 0, 1.5, 42, b=0.4), bl(BRASS, -12, 21, 0, 2.6), sl(YEL, [(-11, 18), (4, 15), (17, 18), (12, 9), (17, 0), (4, -2), (-11, 1)], -1.0, 1.0, 0.7), rot([sl(RED, star(5, 5.6, 2.4), 0.8, 2.2, 0.3)], T(0, 8.4, 0))[0], lt(DARK, [(0, -22), (8, -22), (6, -19), (0, -18.6)], 8, T(-12, 0, 0))]
@icon
def back(): return [sl(YEL, [(-20, 2), (-5, 16), (-5, 7.4), (8, 7.4), (15, 1), (15, -14), (5.4, -14), (5.4, -4), (2, -3), (-5, -3), (-5, -12)], -3.6, 3.6, 1.4)]
@icon
def brain():
    o = ellipsoid('br', (0, 2, 0), (16, 13, 17), None, 26)
    g = get_co(o); n = get_nor(o); f = np.sin(g[:, 0] * 0.9 + 2.6 * np.sin(g[:, 1] * 0.42) + 2.2 * np.sin(g[:, 2] * 0.4)); d = -1.3 * (np.abs(f) < 0.36) - 2.6 * np.exp(-(g[:, 0] / 1.3) ** 2); set_co(o, g + n * d[:, None]); shade(o); give(o, SKIN)
    return [o, tb(SKIN, [(0, -7, -4), (0, -14, -5), (1, -20, -3)], 3.0, 16, 10)]
@icon
def tin(): return item('item_canned_beans', 40, rx=0.25)
@icon
def bottle(): return item('item_almond_water', 44)
@icon
def drop(): return [lt(BLUE, [(0, -17), (7, -15.6), (12, -10), (13, -4), (10, 4), (4, 14), (0, 21)], 24), bl(BONE, -5.4, -4, 9.4, 2.2, 4, 1.6)]
@icon
def blood(): return [lt(RED, [(0, -17), (7, -15.6), (12, -10), (13, -4), (10, 4), (4, 14), (0, 21)], 24), bl(BONE, -5.4, -4, 9.4, 2.2, 4, 1.6)]
@icon
def bone_(): return rot([cy(BONE, 0, 0, 0, 3.4, 26, b=1.0)] + [bl(BONE, x, y, 0, 4.8) for x in (-3.8, 3.8) for y in (-14.6, 14.6)] + [bx(RED, 0, 1, 2.4, 7.4, 1.6, 3, 0.2, RZ(0.5))], RZ(-0.7))
@icon
def lungs(): return [cy(BONE, 0, 14, 0, 2.6, 14, b=0.6), bl(FLESH, -9.4, -3, 0, 7.4, 14, 7), bl(FLESH, 9.4, -3, 0, 7.4, 14, 7), tb(BONE, [(0, 8, 0), (-5, 5, 1), (-8, 0, 3)], 2.0, 14, 8), tb(BONE, [(0, 8, 0), (5, 5, 1), (8, 0, 3)], 2.0, 14, 8)] + [tor(BONE, 2.7, 0.8, 0, 11 + i * 3.4, 0, False) for i in range(3)]
@icon
def cold(): return [o for i in range(3) for o in rot([bx(BLUE, 0, 0, 0, 3.4, 40, 3.4, 0.8)] + [bx(BLUE, sx * 3.6, sy * 13, 0, 2.6, 10, 2.8, 0.6, RZ(sx * sy * 0.8)) for sx in (-1, 1) for sy in (-1, 1)], RZ(i * math.pi / 3))] + [tn(STEEL, [(0, 0), (4.6, 0), (3.6, 3), (0, 3)], 6)]
@icon
def fire(): return [lt(GLOWR, [(0, -18), (9, -17), (13, -9), (10, 0), (5, 9), (3, 19), (0, 21)], 9, M(S(1, 1, 0.8), RY(0.2))), lt(GLOWY, [(0, -17), (6, -16), (8, -9), (4, 0), (1.4, 7), (0, 8)], 9, T(1, 0, 5)), rot([cy(WOOD, 0, -18, 0, 2.6, 30, 'x', 0.6)], RZ(0.12))[0]]
@icon
def bandage_(): return [cy(PAPER, 0, 0, 0, 13, 15, 'z', 1.4), tor(CLOTH, 9, 0.8, z=7.4), tor(CLOTH, 5, 0.8, z=7.4), tn(LEATH, [(0, 7), (2.4, 7), (2.4, 7.8), (0, 7.8)], 12), sl(PAPER, [(0, -13), (20, -13), (20, -10), (4, -10)], -7, 7, 0.4), bx(RED, 12, -9.4, 0, 5, 0.8, 5, 0.1)]
@icon
def moon(): return rot([sl(YEL, circ(18, 40), -3.6, 3.6, 1.2, [(circ(15, 36, 10, 5), None)])], RZ(0.2))
@icon
def hand():  # a stiff leather work glove
    F = [(-7.4, 3, 11, 0.14), (-2.6, 4.6, 13.5, 0.04), (2.4, 4.4, 12.6, -0.05), (7.0, 2.4, 9.4, -0.16)]
    o = [bx(LEATH, 0, -4, 0, 18.6, 14, 7.6, 3), bx(LEATH, 0, 1, 2.6, 15, 1, 3, 0.4)] + [xform(cy(LEATH, 0, L / 2, 0, 2.7, L, 'y', 2.4, 16, 2.3), M(T(x, y - 1, 0), RZ(r))) for x, y, L, r in F]
    return rot(o + [bx(LEATH, 11.6, -3.6, 1.2, 5.2, 13, 5.6, 2.3, RZ(-0.62)), cy(CLOTH, 0, -15, 0, 9.6, 9, 'y', 0.8, 28, 8.2), cy(RED, 0, -11.8, 0, 9.0, 1.8, 'y', 0.4, 28), cy(BLACK, 0, -19.4, 0, 8.4, 0.6, 'y', 0.1, 28)] + [bx(PAPER, x, -5.4, 4.0, 0.7, 6.4, 0.6, 0.1) for x in (-4.6, 0, 4.6)], RZ(0.12))
@icon
def bell(): return [lt(BRASS, [(0, -11), (17, -13), (17.6, -10), (12, -5), (10, 6), (5, 12), (0, 13)], 30), bl(STEEL, 0, -14, 0, 3.6), tor(BRASS, 3, 1.1, 0, 15.6, 0)]
@icon
def tree(): return I['lattice']()
