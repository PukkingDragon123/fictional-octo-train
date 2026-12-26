"""
THE CRAFT ROOM'S KIT (round 47, src/craft/tables): what the tables, their tools and their gauges are made with, on top of
uikit. Table space in mm: x right, y up off the boards, z toward the unit. Realistic colours: worn steel, grey enamel, cast
iron, beech and pine, brass, rubber, paper.
  woody(...)  a mat() whose colour is real grain: rings that wander, pores, knots
  punched(m, ...)  a grid of holes painted into a mat (a perforated steel board)
  bx rod ly tn slabx  shapes; bare(o, axis) drops the faces nobody sees
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from uikit import *
K = dict(ao=9, grain=0.05, light=0.14)
def km(name, base, edge=None, **o): return mat(name, base, edge, **{**K, **o})

def _sub(m, base, fn):
    """swap a mat's base colour for a graph: fn(nodes, links, rgb socket) -> colour socket"""
    nt = m.node_tree; N, L = nt.nodes, nt.links; src = [n for n in N if n.type == 'RGB'][0].outputs[0]; to = [l.to_socket for l in src.links]
    out = fn(N, L, src)
    for s in to: L.new(out, s)
    return m
def _tools(N, L):
    def nd(t, **kw):
        x = N.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def ma(op, a, b=0.0, c=None):
        x = nd('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if hasattr(v, 'links'): L.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def rgb(h): x = nd('ShaderNodeRGB'); r, g, b = srgb(h); x.outputs[0].default_value = (r ** 2.2, g ** 2.2, b ** 2.2, 1); return x.outputs[0]
    def mix(a, b, t): x = nd('ShaderNodeMix', data_type='RGBA'); L.new(t, x.inputs[0]) if hasattr(t, 'links') else None; L.new(a, x.inputs[6]); L.new(b, x.inputs[7]); return x.outputs[2]
    def mr(v, lo, hi, a=0.0, b=1.0):
        x = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(v, x.inputs['Value'])
        for k, q in (('From Min', lo), ('From Max', hi), ('To Min', a), ('To Max', b)): x.inputs[k].default_value = q
        return x.outputs[0]
    return nd, ma, rgb, mix, mr
def _axes(nd, L):
    tc = nd('ShaderNodeTexCoord').outputs['Object']; s = nd('ShaderNodeSeparateXYZ'); L.new(tc, s.inputs[0]); return s.outputs[0], s.outputs[2], s.outputs[1]   # x, y, -z in table axes
def woody(name, base, dark, axis='x', per=9.0, seed=0.0, knots=(), ring=0.6, pores=0.5, edge=None, tilt=0.35, **o):
    """grain along `axis`; per: mm between rings; knots: (along, across, r) on the face, across is z (or x for a z grain)"""
    m = km(name, base, edge, surf='wood', **{**dict(chips=0.35, blotch=0.2, scratch=0.12, grime=0.6), **o})
    def fn(N, L, src):
        nd, ma, rgb, mix, mr = _tools(N, L); x, y, z = _axes(nd, L); z = ma('MULTIPLY', z, -1.0)
        al, a1, a2 = {'x': (x, z, y), 'z': (z, x, y), 'y': (y, x, z)}[axis]
        def nz(sa, sc, det=3, off=0.0):
            c = nd('ShaderNodeCombineXYZ'); L.new(ma('MULTIPLY', al, sa), c.inputs[0]); L.new(ma('ADD', ma('MULTIPLY', a1, sc), off + seed * 7.3), c.inputs[1]); L.new(ma('MULTIPLY', a2, sc), c.inputs[2])
            t = nd('ShaderNodeTexNoise'); L.new(c.outputs[0], t.inputs['Vector']); t.inputs['Scale'].default_value = 1.0; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = 0.6; return t.outputs['Fac']
        warp = ma('MULTIPLY', ma('SUBTRACT', nz(0.0032, 0.011, 2), 0.5), 5.5); u = ma('ADD', ma('ADD', ma('MULTIPLY', a1, 1.0 / per), ma('MULTIPLY', a2, tilt / per)), warp); kd = None
        for ka, kc, kr in knots:
            d = ma('SQRT', ma('ADD', ma('POWER', ma('MULTIPLY', ma('SUBTRACT', al, ka), 0.42), 2.0), ma('POWER', ma('SUBTRACT', a1, kc), 2.0)))
            g = ma('MULTIPLY', mr(d, 0.0, kr * 3.4, 1.0, 0.0), 1.0); u = ma('ADD', u, ma('MULTIPLY', g, kr * 0.5)); s = mr(d, kr * 0.55, kr, 1.0, 0.0); kd = s if kd is None else ma('MAXIMUM', kd, s)
        r = ma('FRACT', ma('ADD', u, 100.0)); r = ma('MULTIPLY', mr(r, 0.35, 0.92), mr(r, 0.92, 1.0, 1.0, 0.0)); r = ma('MULTIPLY', r, mr(nz(0.008, 0.05, 2, 9.0), 0.3, 0.65, 0.35, 1.0))
        c = mix(src, rgb(dark), ma('MULTIPLY', r, ring)); c = mix(c, rgb(dark), ma('MULTIPLY', mr(nz(0.03, 0.85, 3, 31.0), 0.56, 0.68), pores)); c = mix(c, rgb(0xffffff), ma('MULTIPLY', mr(nz(0.012, 0.3, 2, 57.0), 0.55, 0.75), 0.12))
        if kd is not None: c = mix(c, rgb(hexk(dark, 0.55)), ma('MULTIPLY', kd, 0.85))
        return c
    return _sub(m, base, fn)
def woven(name, base, per=2.6, amt=0.42, **o):
    """cloth lying flat: threads over and under, along x and along z, some thicker than others"""
    m = km(name, base, None, surf='cloth', **{**dict(blotch=0.05, scratch=0, grime=0.2, light=0.22), **o})
    def fn(N, L, src):
        nd, ma, rgb, mix, mr = _tools(N, L); x, y, z = _axes(nd, L)
        def bow(v): return ma('ABSOLUTE', ma('SINE', ma('MULTIPLY', v, math.pi / per)))
        def cell(v): return ma('FLOOR', ma('ADD', ma('DIVIDE', v, per), 4000.0))
        def slub(v, w, off):
            c = nd('ShaderNodeCombineXYZ'); L.new(ma('MULTIPLY', v, 0.02), c.inputs[0]); L.new(ma('ADD', ma('MULTIPLY', cell(w), 3.7), off), c.inputs[1]); t = nd('ShaderNodeTexNoise'); L.new(c.outputs[0], t.inputs['Vector']); t.inputs['Scale'].default_value = 1.0; return t.outputs[0]
        over = ma('MODULO', ma('ADD', cell(x), cell(z)), 2.0); un = ma('SUBTRACT', 1.0, over); hgt = ma('ADD', ma('MULTIPLY', over, ma('MULTIPLY', bow(z), ma('ADD', ma('MULTIPLY', bow(x), 0.5), 0.5))), ma('MULTIPLY', un, ma('MULTIPLY', bow(x), ma('ADD', ma('MULTIPLY', bow(z), 0.5), 0.5))))
        c = mix(src, rgb(hexk(base, 0.42)), ma('MULTIPLY', mr(hgt, 0.0, 0.8, 1.0, 0.0), amt * 1.7)); sl_ = ma('ADD', ma('MULTIPLY', over, slub(x, z, 0.3)), ma('MULTIPLY', un, slub(z, x, 9.1)))
        c = mix(c, rgb(0xffffff), mr(sl_, 0.55, 0.75, 0.0, 0.2)); return mix(c, rgb(hexk(base, 0.5)), mr(sl_, 0.25, 0.45, 0.24, 0.0))
    return _sub(m, base, fn)
def hexk(h, k): return (int(min(255, (h >> 16) * k)) << 16) | (int(min(255, ((h >> 8) & 255) * k)) << 8) | int(min(255, (h & 255) * k))
def punched(m, step=25.0, r=3.0, dark=0x0c0b0a, x0=0.0, y0=0.0, lip=0xffffff):
    """a square grid of holes on the faces toward the viewer"""
    nt = m.node_tree; N, L = nt.nodes, nt.links; nd, ma, rgb, mix, mr = _tools(N, L); em = [n for n in N if n.type in ('EMISSION', 'BSDF_PRINCIPLED')][-1]; s = em.inputs[0]; src = s.links[0].from_socket; x, y, z = _axes(nd, L)
    def f(v, o): return ma('SUBTRACT', ma('FRACT', ma('ADD', ma('DIVIDE', ma('SUBTRACT', v, o), step), 100.5)), 0.5)
    def d(dy): return ma('MULTIPLY', ma('SQRT', ma('ADD', ma('POWER', f(x, x0), 2.0), ma('POWER', ma('ADD', f(y, y0), dy / step), 2.0))), step)
    L.new(mix(mix(src, rgb(lip), ma('MULTIPLY', ma('LESS_THAN', d(1.1), r + 0.6), 0.35)), rgb(dark), ma('LESS_THAN', d(0.0), r)), s); return m

_n = [0]
def uid(p='q'): _n[0] += 1; return '%s%d' % (p, _n[0])
def bx(c, s, m, b=1.5, rot=None, segs=2, sharp=0.6): o = box(uid('b'), (0, 0, 0), s, None, min(b, min(s) * 0.45), segs); xform(o, M(T(*c), rot if rot is not None else np.eye(4))); shade(o, sharp); give(o, m); return o
def rod(p0, p1, r, m, segs=12, r2=None, b=0.0):
    a, c = np.asarray(p0, float), np.asarray(p1, float); d = c - a; h = float(np.linalg.norm(d)); o = lathe(uid('r'), [(0, 0), (r, 0), (r if r2 is None else r2, h), (0, h)], segs)
    if b: bevel_mod(o, b, 2, 0.5)
    y = d / h; up = np.array([0, 0, 1.0]) if abs(y[1]) > 0.95 else np.array([0, 1.0, 0]); x = np.cross(y, up); x /= np.linalg.norm(x); z = np.cross(x, y); R = np.eye(4); R[:3, 0], R[:3, 1], R[:3, 2] = x, y, z
    xform(o, M(T(*a), R)); shade(o, 0.6); give(o, m); return o
def ly(prof, m, at=(0, 0, 0), segs=24, rot=None, sharp=0.55, b=0.0):
    """turned round an upright axis: [(r, y), ...]"""
    o = lathe(uid('l'), prof, segs)
    if b: bevel_mod(o, b, 2, 0.5)
    xform(o, M(T(*at), rot if rot is not None else np.eye(4))); shade(o, sharp); give(o, m); return o
def tn(prof, m, at=(0, 0, 0), segs=24, rot=None, b=0.0): return turn(uid('t'), prof, m, segs, M(T(*at), rot if rot is not None else np.eye(4)), bevel=b)
def sl(pts, z0, z1, m, b=1.0, holes=(), at=None, segs=2): return slab(uid('s'), pts, z0, z1, m, b, holes, segs, at)
def scr(p, r, m, a=0.4, rot=None): o = screw(uid('w'), 0, 0, 0, r, m, a); xform(o, M(T(*p), rot if rot is not None else np.eye(4))); return o
def tb(pts, r, m, n=60, sides=10): return tube(uid('u'), pts, r, m, n, sides)
UP = RX(-math.pi / 2)   # a piece that faces the viewer, laid to face up
def helix(c, r, h, turns, w, m, axis='y', n=None): return tb([({'y': (c[0] + math.cos(t) * r, c[1] + h * k, c[2] + math.sin(t) * r), 'x': (c[0] + h * k, c[1] + math.cos(t) * r, c[2] + math.sin(t) * r), 'z': (c[0] + math.cos(t) * r, c[1] + math.sin(t) * r, c[2] + h * k)}[axis]) for k in np.linspace(0, 1, int(turns * 10) + 1) for t in [k * turns * 2 * math.pi]], w, m, n or int(turns * 14), 6)
def bare(o, *dirs):
    """drop the faces that look along these axes ('-y', '-z', ...): nobody sees them, and the texture is better spent"""
    ax = {'x': (1, 0, 0), 'y': (0, 0, 1), 'z': (0, -1, 0)}; bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
    vs = [np.array(ax[d[-1]]) * (-1 if d[0] == '-' else 1) for d in dirs]; f = [q for q in bm.faces if any(np.dot(np.array(q.normal), v) > 0.95 for v in vs)]
    bmesh.ops.delete(bm, geom=f, context='FACES'); bm.to_mesh(o.data); bm.free(); return o
class Model:
    def __init__(s): s.P = {}
    def add(s, part, *os):
        for o in os: s.P.setdefault(part, []).extend(o if isinstance(o, (list, tuple)) else [o])
    def move(s, part, m):
        for o in s.P[part]: xform(o, m)
    def done(s, name, size, **k):
        if os.environ.get('CR_DRY'): print('[crkit] dry', name, {n: sum(len(o.data.polygons) for o in l) for n, l in s.P.items()}); return
        finish_ui([weld(l, n) if len(l) > 1 else _name(l[0], n) for n, l in s.P.items()], name, int(size * float(os.environ.get('CR_K', 1))), **{**dict(fam=22, levels=7, sat=1.05), **k})
def _name(o, n): o.name = n; o.data.name = n; return o
