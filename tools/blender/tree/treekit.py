"""
Limbo Phobia: the objects that hang on the skill tree's web (round 43). Small things about one unit high, seen at about a
hundred pixels, so they are built from few strong shapes and baked at about a texel a pixel in blkit's pixel look.
Each model is a function in objs_*.py that lays parts into a Part list; build(name, fn, out) bakes and writes one GLB of
one mesh and one picture (src/ui/menus/archive/objs.ts loads it). scripts/treeModels.mjs runs them all.
Frame: x right, y up, z to the viewer.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import blkit as bk
from blkit import *

STEEL, DARK, BLACK, BRASS, COPPER, RED, GREEN, OLIVE, CREAM, WOOD, LEATHER, BLUE, YELLOW, BONE, PINK, PURPLE, GLASS, GLOW, PAPER, ORANGE, TEAL, SKIN, WHITE, RUST, BLOOD, CLOTH = (
    0x98a2a8, 0x4a5056, 0x2c2c30, 0xd0a048, 0xc0703e, 0xb03c2c, 0x5e8254, 0x747c48, 0xe2d6b2, 0xa87444, 0x865230, 0x3f7096, 0xe0b034, 0xe6dabc, 0xcc7680, 0x7c5ca8, 0x9cd0c4, 0xffe27a, 0xeee4c8, 0xdc7430, 0x3e8c84, 0xdca888, 0xeeeade, 0x8a4a28, 0x8c1c18, 0xb8a888)
MET = {STEEL, DARK, BRASS, COPPER, RUST}

class K:
    """a part list and the shapes that go in it"""
    def __init__(k): k.p = []; k.n = 0; k.mats = {}
    def mat(k, kind):
        if kind not in k.mats:
            k.mats[kind] = {'m': lambda: material('t_m', grain=(70, 0.10), ao=(0.10, 0.6), wear=(0.53, 0.63, 0.5)), 'p': lambda: material('t_p', grain=(55, 0.10), ao=(0.12, 0.62), wear=(0.52, 0.6, 0.65)),
                            's': lambda: material('t_s', grain=(40, 0.16), ao=(0.14, 0.65)), 'g': lambda: material('t_g', grain=(60, 0.02), ao=(0.02, 0.15))}[kind]()
        return k.mats[kind]
    def put(k, ob, col, kind=None, edge=None, sharp=0.7, dirt=0.35, two=None, band=None):
        """col: its colour; two: a second colour in blotches; band(g) -> 0..1 mixes toward `two` where it says"""
        kind = kind or ('m' if col in MET else 'p'); k.n += 1; sd = k.n * 3 + 1
        shade(ob, sharp); lo, hi = get_co(ob).min(0), get_co(ob).max(0); H = max(1e-3, hi[1] - lo[1])
        def fn(g, n):
            c = hexmix(bk_scale(col, 0.82), bk_scale(col, 1.14), smooth(-0.5, 0.5, nz(g, 7, sd, 2)))
            if two is not None: w = band(g) if band else smooth(0.05, 0.25, nz(g, 6, sd + 5, 2)); c = c + (np.tile(np.array(srgb(two)), (len(g), 1)) - c) * np.asarray(w, float)[:, None]
            d = smooth(0.45, 0.0, (g[:, 1] - lo[1]) / H) * dirt * (0.4 + 0.6 * smooth(-0.3, 0.4, nz(g, 11, sd + 9, 2))); c = c * (1 - d[:, None] * 0.55)
            if kind == 'm': r = smooth(0.28, 0.5, nz(g, 9, sd + 13, 2)) * 0.3; c = c + (np.array(srgb(0x7a4a2a)) - c) * r[:, None]
            return c * (0.93 + 0.12 * np.clip(n[:, 1:2], -1, 1))
        paint(ob, fn, edge=edge if edge is not None else (0xdfe6e8 if col in (STEEL, DARK) else bk_scale(col, 1.42)) if kind in 'mp' else None); give(ob, k.mat(kind)); k.p.append(ob); return ob
    def m(k, at, rot): return M(T(*at), RY(math.radians(rot[1])), RX(math.radians(rot[0])), RZ(math.radians(rot[2])))
    def b(k, c, s, col, rot=(0, 0, 0), bev=None, **o): ob = box('b', (0, 0, 0), s, bevel=min(min(s) * 0.18, 0.02) if bev is None else bev, segs=1); xform(ob, k.m(c, rot)); return k.put(ob, col, **o)
    def y(k, c, r, h, col, axis='y', r2=None, segs=12, rot=(0, 0, 0), bev=None, **o):
        ob = lathe('y', [(0, -h / 2), (r, -h / 2), (r if r2 is None else r2, h / 2), (0, h / 2)], segs)
        bv = min(min(r, h) * 0.16, 0.018) if bev is None else bev
        if bv > 0: bevel_mod(ob, bv, 1, angle=0.6)
        a = np.eye(4) if axis == 'y' else (RZ(-math.pi / 2) if axis == 'x' else RX(math.pi / 2)); xform(ob, M(k.m(c, rot), a)); return k.put(ob, col, **o)
    def l(k, prof, col, at=(0, 0, 0), rot=(0, 0, 0), segs=14, **o): ob = lathe('l', prof, segs); xform(ob, k.m(at, rot)); return k.put(ob, col, **o)
    def t(k, pts, r, col, n=None, sides=7, closed=False, **o):
        P = [np.asarray(p, float) for p in pts]; P = P if n == 0 or len(P) < 3 else catmull(P, n or max(12, len(P) * 5))[0]; rr = r if callable(r) else (lambda u: r)
        return k.put(tube('t', P, rr, sides, closed), col, **o)
    def s(k, c, r, col, rot=(0, 0, 0), n=7, fn=None, **o):
        r = (r, r, r) if np.isscalar(r) else r; ob = ellipsoid('s', (0, 0, 0), r, n=n)
        if fn: set_co(ob, fn(get_co(ob)))
        xform(ob, k.m(c, rot)); return k.put(ob, col, sharp=o.pop('sharp', 1.2), **o)
    def o(k, R, r, c, col, rot=(0, 0, 0), nu=18, nv=6, **q): ob = torus('o', R, r, nu, nv); xform(ob, k.m(c, rot)); return k.put(ob, col, sharp=1.1, **q)
    def e(k, pts, d, col, at=(0, 0, 0), rot=(0, 0, 0), bev=None, **o):
        """an outline in the x, y plane, d deep along z, centred"""
        ob = extrude('e', [(x, -y) for x, y in pts], d, bevel=min(d * 0.18, 0.015) if bev is None else bev, segs=1); xform(ob, M(k.m(at, rot), RX(math.pi / 2), T(0, -d / 2, 0))); recalc(ob); return k.put(ob, col, **o)
    def bolts(k, pts, r=0.018, col=BRASS, axis='z'):
        for c in pts: k.y(c, r, r * 1.2, col, axis=axis, segs=6, bev=0)
def tube(name, P, rr, sides=7, closed=False):
    """a round tube through exact points; the ring's frame is carried along, so it may run any way"""
    n = len(P); D = []
    for i in range(n):
        d = P[(i + 1) % n if closed else min(n - 1, i + 1)] - P[(i - 1) % n if closed else max(0, i - 1)]; D.append(d / max(1e-9, np.linalg.norm(d)))
    a = np.array([0.0, 1, 0]) if abs(D[0][1]) < 0.9 else np.array([1.0, 0, 0]); u = a - D[0] * np.dot(a, D[0]); rows = []
    for i in range(n):
        u = u - D[i] * np.dot(u, D[i]); u /= max(1e-9, np.linalg.norm(u)); w = np.cross(D[i], u); r = rr(i / max(1, n - 1)); rows.append([tuple(P[i] + (u * math.cos(q) + w * math.sin(q)) * r) for q in np.linspace(0, 2 * math.pi, sides + 1)[:-1]])
    ob = grid_mesh(name, rows, close_u=True, close_v=closed, cap=not closed); recalc(ob); return ob
def bk_scale(h, f): return (min(255, int(((h >> 16) & 255) * f)) << 16) | (min(255, int(((h >> 8) & 255) * f)) << 8) | min(255, int((h & 255) * f))
def ring(n, r, c=(0, 0), ph=0.0): return [(c[0] + math.cos(ph + i / n * math.pi * 2) * r, c[1] + math.sin(ph + i / n * math.pi * 2) * r) for i in range(n)]
def gear(n, r0, r1): return [q for i in range(n) for q in [(math.cos((i + a) / n * 2 * math.pi) * r, math.sin((i + a) / n * 2 * math.pi) * r) for a, r in ((0.0, r0), (0.14, r1), (0.42, r1), (0.56, r0))]]

def one_final(objs, img, name):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False; nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; tn.interpolation = 'Closest'; nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    for o in objs:
        o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), dtype=np.int32))
        for nm in ('col', 'col2'):
            if nm in o.data.attributes: o.data.attributes.remove(o.data.attributes[nm])
        for uv in [u for u in o.data.uv_layers if u.name != 'UVMap']: o.data.uv_layers.remove(uv)
bk.finalize = one_final

def build(name, fn, out, tpm=112):
    reset(12); k = K(); fn(k); ob = join(k.p, 'main'); g = get_co(ob); lo, hi = g.min(0), g.max(0); s = 1 / max(hi - lo); c = (lo + hi) / 2; xform(ob, M(S(s), T(-c[0], -c[1], -c[2]))); ob.name = 'main'; ob.data.name = 'main'
    a = sys.argv; sys.argv = [a[0], '--', '--out', out]
    try: finish_pixel([ob], name, tpm=tpm, poly=max(1500, min(3200, tris(ob))), fam=8, levels=6, sat=1.18, gain=1.35, spread=0.52, max_size=256, ss=3, spikes=None, sharp=0.7)
    finally: sys.argv = a
