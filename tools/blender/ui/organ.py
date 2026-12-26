"""
THE ORGAN MACHINE: the player's bars. A black iron rig with the unit's own organs clamped into it: the heart feeds a bar of raw
muscle stretched through steel ribs (health), a windpipe runs to the lungs (stamina), the brain, the stomach and a kidney sit
in cups on their own short lines (mind, food, water), and along the top a rack of shuttered sockets opens on whatever ails it.
Drawn like the item icons (docs/style/ui-style.png): low, faceted models with painted grime, one small palette to a part, the
folds inked, a black outline. ONE UNIT IS ONE PIXEL; the game shows it at whole multiples (src/ui/bars/lifeBars.ts).
  python organ.py          renders everything to $OUT, then organ_pack.py makes public/art/bars
"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from platekit import *
import blkit as B
OUT = os.environ.get('OUT', '/tmp/organ'); os.makedirs(OUT, exist_ok=True); SPP = int(os.environ.get('SPP', 20)); SS = 4
W, H = 304, 130
reset(SPP); studio(SPP, key=0.0, fill=0.0); sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o, do_unlink=True)
bg = sc.world.node_tree; [bg.links.remove(l) for l in list(bg.nodes['Background'].inputs[0].links)]; bg.nodes['Background'].inputs[0].default_value = (0.75, 0.80, 0.92, 1); bg.nodes['Background'].inputs[1].default_value = 0.62
def sun(d, e, c, ang=0.12):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = ang; o = link(bpy.data.objects.new('s', l)); o.rotation_euler = V(*d).to_track_quat('Z', 'Y').to_euler()
sun((-2.2, 3.2, 3.4), 3.5, (1.0, 0.92, 0.80)); sun((3, 0.6, 1.5), 0.8, (0.55, 0.68, 1.0), 0.6); sun((1.2, 3.0, -2.0), 1.4, (1, 1, 1), 0.3)

def X(x, y, z=0.0): return (x - W / 2, y - H / 2, z)
def lit(name, grain=(0.5, 0.12), ao=(5, 0.5), rough=0.5, metal=0.0, **kw):
    """the item kit's painted material, under real light"""
    m = B.material(name, grain=grain, ao=ao, **kw); nt = m.node_tree; em = next(n for n in nt.nodes if n.type == 'EMISSION'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); src = em.inputs['Color'].links[0].from_socket
    p = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(src, p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Specular IOR Level'].default_value = 0.5; nt.links.new(p.outputs[0], out.inputs['Surface']); return m
IRON = lit('iron', (0.35, 0.16), (6, 0.55), 0.6, wear=(0.505, 0.56, 0.9)); STL = lit('stl', (0.6, 0.12), (4, 0.5), 0.4, 0.25, wear=(0.51, 0.56, 0.8)); BRSS = lit('brs', (0.6, 0.14), (4, 0.55), 0.4, 0.2, wear=(0.51, 0.56, 0.8))
MEAT = lit('meat', (0.55, 0.12), (4, 0.6), 0.32, cav=0.12); DRY = lit('dry', (0.6, 0.2), (3, 0.6), 0.8); VOID = lit('void', (0.4, 0.2), (5, 0.4), 0.9)

mix_ = lambda c, h, m: c + (np.array(srgb(h)) - c) * np.clip(np.asarray(m, float), 0, 1)[:, None]
def tnt(h, g, sc_=0.25, amt=0.12, sd=0): return np.clip(C(h, len(g)) * (1 + amt * nz(g, sc_, sd))[:, None], 0, 1)
def put(o, mat, col, i=None, edge=None, sharp=None):
    if sharp is None: B.activate(o); bpy.ops.object.shade_flat()
    else: shade(o, sharp)
    fn = col if callable(col) else (lambda g, n: tnt(col, g)); e = edge if edge is None or callable(edge) else (lambda g, n: C(edge, len(g))); B.paint(o, fn, edge=e); give(o, mat); return num(o, i=i)
def iron(h=0x2e3438, rust=0.5, sd=1):
    """worn steel: an even tone, grime gathering low down, rust only in thin runs"""
    def f(g, n):
        c = tnt(h, g, 0.7, 0.09, sd); q = nz(g * np.array([1, 0.10, 1]), 0.55, sd + 3); c = mix_(c, 0x5a3420, smooth(0.36, 0.52, q) * rust * 0.8); return mix_(c, 0x101214, smooth(0.1, -0.8, n[:, 1]) * 0.35)
    return f
def brs(h=0x9a6c24, sd=3): return lambda g, n: mix_(mix_(tnt(h, g, 0.8, 0.08, sd), 0xe0b860, smooth(0.45, 0.95, n[:, 1] * 0.6 - n[:, 0] * 0.3 + n[:, 2] * 0.35) * 0.55), 0x3c2a14, smooth(0.0, -0.8, n[:, 1]) * 0.6)
EDG = 0x98a2a6
def plate(pts, z0, z1, h=0x2e3438, bevel=1.0, holes=(), rust=0.5, sd=1, mat=None, edge=EDG, i=None, dense=5.0):
    o = slab('pl', [X(*p)[:2] for p in pts], z0, z1, IRON, bevel, [([X(*p)[:2] for p in q], None) for q in holes], 2)
    return put(o, mat or IRON, iron(h, rust, sd), i, edge, 0.5)
def boxp(x0, y0, x1, y1, c=0): return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)] if c else [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def bolt(x, y, z, r=1.7, h=0x8d979b, i=None):
    o = lathe('bo', [(0, 0), (r, 0), (r, 0.7), (r * 0.62, 1.5), (0, 1.7)], 8); xform(o, M(T(*X(x, y, z)), RX(math.pi / 2))); return put(o, STL, h, i, 0xe4ecee, 0.6)
def tub(pts, r, col, mat=MEAT, segs=8, n=None, i=None, edge=None, sharp=None):
    P = [X(*p) for p in pts]; rr = r if isinstance(r, (list, tuple)) else [r, r]; L = sum(np.linalg.norm(np.subtract(P[k + 1], P[k])) for k in range(len(P) - 1)); n = n or max(4, int(L / 2.0))
    o = sweep('t', P, lambda t: [(math.cos(a) * interp(rr, t), math.sin(a) * interp(rr, t)) for a in np.linspace(0, math.tau, segs, endpoint=False)], n=n); return put(o, mat, col, i, edge, sharp)
def turnx(x0, y, z, prof, col, mat=BRSS, segs=12, i=None, edge=0xffe6a0):
    """turned about an axis lying along x: prof [(r, along)]"""
    o = lathe('tx', [(r, a) for r, a in prof], segs); xform(o, M(T(*X(x0, y, z)), RZ(-math.pi / 2))); return put(o, mat, col, i, edge, 0.5)
def ball(c, r, col, mat=MEAT, i=None, n=7, dis=None, edge=None, m=None):
    o = ellipsoid('b', X(*c), r if isinstance(r, (tuple, list)) else (r, r, r), m, n)
    if dis: displace(o, dis)
    return put(o, mat, col, i, edge)
BRASS, DBR = 0xb8822c, 0x7a5218
FULL, EMPTY, HEART, LUNG = [], [], [], []

# ------------------------------------------------------------------------------------------------ the bench
BY = 28.5; COL = dict(mind=(7, 56), hp=(60, 119), st=(123, 172), food=(176, 225), water=(229, 271)); HP = (65, 114, BY, 3.7); ST = (128, 167, BY, 3.2); SM = [(12, 51), (181, 220), (234, 266)]; SY, SRD = BY, 3.0
SOCK = [(22 + 22.5 * k, 11.5) for k in range(6)]; SR = 9.4; DY = 55
def octo(cx, cy, r, c=None): c = r * 0.42 if c is None else c; return boxp(cx - r, cy - r, cx + r, cy + r, c)
def up(x, y, z, prof, col, mat=STL, segs=12, i=None, edge=0xe0e8ea, sharp=0.5, m=None):
    """turned about an upright axis: prof [(r, height)]"""
    o = lathe('up', prof, segs); xform(o, M(T(*X(x, y, z)), m if m is not None else np.eye(4))); return put(o, mat, col, i, edge, sharp)
def block(x0, y0, z0, x1, y1, z1, h=0x2e3438, rust=0.5, sd=1, bevel=0.8, mat=None, edge=EDG, i=None):
    return put(slab('bl', [X(*p)[:2] for p in boxp(x0, y0, x1, y1)], z0, z1, mat or IRON, bevel), mat or IRON, h if callable(h) else iron(h, rust, sd), i, edge, 0.5)
# the console: one steel front, a bay under each organ with a dark plate for its name and number and a slot for its bar
CON = 0x474f52
plate([(4, 23), (300, 23), (300, 52), (4, 52)], -12, -8, 0x16191b, 0.6, rust=0.6, sd=2)
plate([(4, 24.5), (6, 22.5), (298, 22.5), (300, 24.5), (300, 52), (4, 52)], -8, 0.5, CON, 1.0, [boxp(a, 34.4, b, 48.6, 1.5) for a, b in COL.values()] + [boxp(a + 1, BY - 4.6, b - 1, BY + 4.6, 1.5) for a, b in COL.values()], sd=6, rust=0.35)
for a, b in COL.values(): put(slab('nm', [X(*p)[:2] for p in boxp(a - 1, 33, b + 1, 50)], -7, -2.0, VOID, 0), VOID, 0x15181a); put(slab('bk', [X(*p)[:2] for p in boxp(a, BY - 6, b, BY + 6)], -12, -7, VOID, 0), VOID, 0x0b0c0e)
for x in (58, 121, 174, 227): bolt(x, 46.5, 0.4, 1.35); bolt(x, 26, 0.4, 1.35)
# under the pack: a grille, a key switch, the maker's plate
for k in range(5): block(275.5 + k * 4.6, 37, -1, 277.7 + k * 4.6, 48, 0.9, 0x0e1011, 0, 1, 0.2, VOID, 0x0e1011)
put(slab('mk', [X(*p)[:2] for p in boxp(275, 25.4, 297, 33.4, 1)], 0.4, 1.4, BRSS, 0.4), BRSS, brs(sd=3), None, 0xffe6a0, 0.5); [block(278 + 0 * k, 27.2 + k * 2.2, 1.2, 293 - 4 * (k % 2), 28.2 + k * 2.2, 1.6, 0x4a3410, 0, 1, 0.1, VOID, 0x4a3410) for k in range(3)]
# the tray under it: six shuttered hatches, a lamp behind each
plate([(8, 4), (11, 1), (147, 1), (150, 4), (150, 23), (8, 23)], -10, -1.0, 0x3a4144, 1.0, [octo(x, y, SR - 0.6) for x, y in SOCK], sd=4, rust=0.35)
SHUT, WELL = [], []
for k, (x, y) in enumerate(SOCK):
    o = slab('bz', [X(*p)[:2] for p in octo(x, y, SR + 0.4)], -1.0, 2.0, STL, 0.9, [([X(*p)[:2] for p in octo(x, y, SR - 1.4)], None)], 2); put(o, STL, iron(0x747f83, 0.2, k + 20), None, 0xe0e8ea, 0.5)
    WELL.append(put(slab('wl', [X(*p)[:2] for p in octo(x, y, SR - 0.8)], -10, -7.5, VOID, 0), VOID, 0x15181a))
    for s in (-1, 1):
        for q in range(4): y0 = y + s * (0.15 + q * 2.0); a, b = sorted((y0, y0 + s * 1.85)); SHUT.append(put(slab('sh', [X(*p)[:2] for p in boxp(x - SR + 1.2, a, x + SR - 1.2, b)], -5 + q * 0.4, -1.7 + q * 0.5, STL, 0.5), STL, iron(0x4c5559, 0.25, k * 7 + q), 400 + k * 2 + (s > 0), 0xa8b2b4, 0.5))
        SHUT.append(put(slab('gr', [X(*p)[:2] for p in boxp(x - 2.4, y + (0.5 if s > 0 else -1.6), x + 2.4, y + (1.6 if s > 0 else -0.5))], -1.5, 0.2, BRSS, 0.4), BRSS, BRASS, 400 + k * 2 + (s > 0), 0xffe6a0, 0.5))
for x, c, L in ((164, 0x1c1e1e, 15), (170, 0x8a1c14, 9), (246, 0x1c1e1e, 12), (252, 0xa8781c, 7)): tub([(x, 24, -5), (x + 0.6, 23 - L * 0.5, -4), (x - 0.4, 23 - L, -4)], 1.0, c, MEAT, 6, 10); up(x - 0.4, 20.5 - L, -4, [(0, 0), (1.4, 0), (1.4, 3), (0, 3)], BRASS, BRSS, 8, None, 0xffe6a0)
# the deck they stand on: a rolled steel channel, a red line of paint worn to the metal along the lip
def deck_c(g, n):
    c = iron(0x59646a, 0.3, 13)(g, n); f = nz(g * np.array([0.5, 1, 1]), 0.3, 17); return mix_(c, 0x7c1f16, ((n[:, 2] > 0.7) & (np.abs(g[:, 1] + H / 2 - (DY - 2.1)) < 1.0) & (f > -0.18)) * 0.9)
o = slab('dk', [X(*p)[:2] for p in boxp(1, DY - 4.4, 303, DY)], -13, 11, IRON, 0.9); B.cut(o, [(X(0, DY - 1.2), (0, 1, 0)), (X(0, DY - 3.1), (0, 1, 0))] + [(X(k * 7.0, 0), (1, 0, 0)) for k in range(1, 43)]); put(o, IRON, deck_c, None, 0xc4ced0, 0.5)
for k in range(13): bolt(9 + k * 23.8, DY - 2.2, 11, 1.25, 0x98a2a6)
for x in (3.5, 300.5): block(x - 2.6, DY - 8, -13, x + 2.6, DY + 3, 12.5, 0x7c878b, 0.3, int(x), 0.9, STL, 0xe0e8ea); bolt(x, DY - 2.5, 12.5, 1.5)

# ------------------------------------------------------------------------------------------------ the bars: raw muscle through steel ribs, a windpipe, nerve, gut and vein
def strands(x0, x1, y, r, nst, tw, thick, col, mat, bulge, per, grp, i=None, n=70):
    for k in range(nst):
        pts, a0 = [], k / nst * math.tau
        for j in range(n): t = j / (n - 1); x = x0 + (x1 - x0) * t; q = 0.5 - 0.5 * math.cos(((x - x0) / per) * math.tau); a = a0 + tw * t * math.tau; R = r * (0.52 + bulge * q); pts.append(X(x, y + math.sin(a) * R, math.cos(a) * R * 0.8 - 1.5))
        o = sweep('s', pts, lambda t: (lambda R: [(math.cos(b) * R, math.sin(b) * R) for b in np.linspace(0, math.tau, 7, endpoint=False)])(thick * (0.76 + 0.36 * (0.5 - 0.5 * math.cos((t * (x1 - x0) / per) * math.tau)))), n=n * 2); grp.append(put(o, mat, col, i, None, None))
PER = (HP[1] - HP[0]) / 5
def muscle(g, n):
    x = g[:, 0] + W / 2 - HP[0]; q = 0.5 - 0.5 * np.cos(x / PER * math.tau); f = nz(g * np.array([0.2, 1.0, 1.0]), 0.9, 3); c = tnt(0xa81a1a, g, 0.2, 0.15, 5); c = mix_(c, 0x5e0a10, smooth(0.0, 0.42, f)); c = mix_(c, 0xe0584a, smooth(0.35, 0.95, n[:, 1] * 0.7 + n[:, 2] * 0.4) * 0.7); c = mix_(c, 0xe8b8a0, smooth(0.25, 0.04, q) * 0.7); return mix_(c, 0x3a0610, smooth(0.2, -0.8, n[:, 1]) * 0.7)
strands(HP[0], HP[1], HP[2], HP[3], 5, 1.5, 1.85, muscle, MEAT, 0.34, PER, FULL, i=500); strands(HP[0], HP[1], HP[2], 2.2, 3, 2.4, 0.7, lambda g, n: tnt(0x4a3430, g, 0.3, 0.3, 2), DRY, 0.2, PER, EMPTY, i=501)
def rib(x, y, r, z=-1.5, w=1.7, h=0x8a969a, th=1.1):
    q = nid(); pts = [X(x, y + math.cos(a) * r, z + math.sin(a) * r * 0.92) for a in np.linspace(0.1, math.pi - 0.1, 11)]; o = sweep('rb', pts, lambda t: [(-w / 2, -th / 2), (w / 2, -th / 2), (w / 2, th / 2), (-w / 2, th / 2)], n=16, up=(1, 0, 0)); put(o, STL, iron(h, 0.2, int(x)), q, 0xe6eef0, 0.5)
for k in range(1, 5): rib(HP[0] + PER * k, HP[2], HP[3] + 0.5)
NR = 12; pit = (ST[1] - ST[0]) / NR
def pipe(col, ringc, r, grp, i, mat, rr):
    grp.append(turnx(ST[0], ST[2], -1.0, [(0, 0), (r * 0.72, 0), (r * 0.72, ST[1] - ST[0]), (0, ST[1] - ST[0])], col, mat, 10, i, None))
    for k in range(NR): o = B.torus('rg', r - rr * 0.6, rr, 16, 6); xform(o, M(T(*X(ST[0] + (k + 0.5) * pit, ST[2], -1.0)), RZ(math.pi / 2))); grp.append(put(o, mat, ringc, i))
pipe(0x8a3a34, lambda g, n: mix_(mix_(tnt(0xd8a070, g, 0.3, 0.1, 4), 0xffe2bc, smooth(0.2, 0.9, n[:, 1]) * 0.7), 0x7a4030, smooth(0.1, -0.7, n[:, 1]) * 0.8), 3.7, FULL, 510, MEAT, 1.0)
pipe(0x1c1716, lambda g, n: tnt(0x4a443e, g, 0.3, 0.25, 4), 2.9, EMPTY, 511, DRY, 0.7)
top = lambda h, hi, lo: (lambda g, n: mix_(mix_(tnt(h, g, 0.5, 0.12, 3), hi, smooth(0.25, 0.95, n[:, 1]) * 0.7), lo, smooth(0.1, -0.7, n[:, 1]) * 0.85)); dead = lambda g, n: tnt(0x3e3836, g, 0.4, 0.25)
def short(k, x0, x1, liv, i, wob, st):
    n = int((x1 - x0) / st)
    for grp, r, c, m, q in ((FULL, SRD, liv, MEAT, i), (EMPTY, SRD * 0.62, dead, DRY, i + 1)):
        o = lathe('sh', [(0, 0)] + [p for j in range(n) for p in ((r * 0.78, j * (x1 - x0) / n), (r, (j + 0.3) * (x1 - x0) / n), (r, (j + 0.75) * (x1 - x0) / n))] + [(r * 0.7, x1 - x0), (0, x1 - x0)], 10); xform(o, M(T(*X(x0, SY, -1.5)), RZ(-math.pi / 2)))
        if wob: warp(o, lambda g: np.stack([g[:, 0], g[:, 1] + wob * np.sin(g[:, 0] * 0.8), g[:, 2]], 1))
        grp.append(put(o, m, c, q))
short(0, *SM[0], top(0x8c6c88, 0xc8b0c4, 0x3e2844), 550, 0.5, 2.0); short(1, *SM[1], top(0x94683c, 0xd0a878, 0x482a12), 552, 0.0, 4.5); short(2, *SM[2], top(0x3c6c88, 0x94bccc, 0x18324a), 554, 0.0, 8.0)
for x0, x1, r in [(HP[0], HP[1], 4.3), (ST[0], ST[1], 4.2)] + [(a, b, 3.9) for a, b in SM]: turnx(x0 - 3.4, BY, -1.5, [(0, 0), (r * 0.8, 0), (r, 1), (r, 3), (r * 0.8, 3.6), (0, 3.6)], brs(sd=3)); turnx(x1 - 0.2, BY, -1.5, [(0, 0), (r * 0.8, 0), (r, 0.6), (r, 2.6), (r * 0.8, 3.6), (0, 3.6)], brs(sd=4))

# ------------------------------------------------------------------------------------------------ helpers for what stands on it
STO, BRN = [], []
def grain(h, d=0x5a0814, l=0xf08070, sc_=0.4, k=0.8, sd=3): return lambda g, n: mix_(mix_(tnt(h, g, 0.2, 0.12, sd), d, smooth(0.08, 0.45, nz(g, sc_, sd)) * k), l, smooth(0.15, 0.45, nz(g, sc_ * 0.8, sd + 7)) * 0.55)
def flange(x, r=9, z=0, h=0x8a9498):
    """the foot a thing stands on: a turned steel base bolted to the deck, a brass collar on it"""
    q = nid(); up(x, DY, z, [(0, 0), (r, 0), (r, 1.6), (r * 0.8, 2.4), (r * 0.62, 3.2), (0, 3.2)], iron(h, 0.3, int(x)), STL, 16, q); up(x, DY + 3, z, [(0, 0), (r * 0.55, 0), (r * 0.55, 1.6), (0, 1.6)], BRASS, BRSS, 14, None, 0xffe6a0)
def rod(p0, p1, r, h=0x8a9498, mat=STL, i=None, edge=0xe6eef0, segs=8): return tub([p0, p1], r, h if callable(h) else iron(h, 0.25, 3), mat, segs, 2, i, edge, 0.6)
GL = {}; DIAL = []
def glass(x, z, y0, y1, r, liq, hi, key, cap=BRASS):
    """a sight glass, nearly dry in one picture and full in the other: the game cuts between the two at the level"""
    q = nid(); GL[key] = (x, y0 + 1, y1 - 1, r, z)
    for grp, lvl in ((EMPTY, 0.04), (FULL, 0.99)):
        L_ = y0 + (y1 - y0) * lvl; grp.append(up(x, y0, z, [(0, 0), (r, 0), (r, L_ - y0), (0, L_ - y0)], lambda g, n: mix_(tnt(liq, g, 0.2, 0.12, 5), hi, smooth(0.0, 0.8, -n[:, 0]) * (n[:, 1] < 0.5) * 0.45 + (n[:, 1] > 0.5) * 0.8), MEAT, 12, q, None, 0.8))
        grp.append(up(x, L_, z, [(0, 0), (r, 0), (r, y1 - L_), (0, y1 - L_)], lambda g, n: mix_(tnt(0x222a2c, g, 0.2, 0.1), 0x6a8084, smooth(0.2, 0.9, -n[:, 0]) * 0.6), MEAT, 12, q, None, 0.8))
    tub([(x - r * 0.5, y0 + 2, z + r), (x - r * 0.5, y1 - 2, z + r)], 0.5, 0xeaf6f4, STL, 4, 2, q)
    for y in (y0 - 1.2, y1 - 0.8): up(x, y, z, [(0, 0), (r + 1.1, 0), (r + 1.1, 2), (0, 2)], cap, BRSS, 12, None, 0xffe6a0)
def gear(x, y, z, r, n, th=1.6, h=BRASS, i=None):
    pts = []; q = i or nid()
    for k in range(n): 
        for da, R in ((-0.30, 0.76), (-0.20, 1.0), (0.20, 1.0), (0.30, 0.76)): a = (k + da) / n * math.tau; pts.append((x + math.cos(a) * R * r, y + math.sin(a) * R * r))
    o = slab('ge', [X(*p)[:2] for p in pts], z, z + th, MEAT, 0.0, [([X(*p)[:2] for p in circ(r * 0.52, 14, x, y)], None)]); put(o, MEAT, brs(h) if h == BRASS else iron(h, 0.1, 3), q, None, 0.5); L_ = [o]
    for a in (0.3, 0.3 + math.pi / 3, 0.3 + 2 * math.pi / 3): L_.append(put(slab('sp', [X(x + math.cos(a) * u - math.sin(a) * v, y + math.sin(a) * u + math.cos(a) * v)[:2] for u, v in ((-r * .6, -r * .09), (r * .6, -r * .09), (r * .6, r * .09), (-r * .6, r * .09))], z + 0.1, z + th * 0.8, MEAT, 0), MEAT, brs(h) if h == BRASS else iron(h, 0.1, 3), q, None, 0.5))
    o = lathe('hb', [(0, 0), (r * 0.22, 0), (r * 0.18, 1), (0, 1.2)], 8); xform(o, M(T(*X(x, y, z + th * 0.8)), RX(math.pi / 2))); L_.append(put(o, STL, 0xc8d2d4, q, None, 0.5)); return join(L_, 'gear')
def dial(x, y, z, r, a=0.7):
    o = lathe('di', [(0, 0), (r, 0), (r, 1.8), (r * 0.8, 2.4), (r * 0.8, 1.4), (0, 1.4)], 16); xform(o, M(T(*X(x, y, z)), RX(math.pi / 2))); B.cut(o, []); q0 = np.array(X(x, y, z)); put(o, BRSS, lambda g, n: np.where((np.hypot(g[:, 0] - q0[0], g[:, 1] - q0[1]) < r * 0.79)[:, None], C(0xe8dcb8, len(g)), C(BRASS, len(g))), None, 0xffe6a0, 0.5)
    DIAL.append((x, y, z + 2, r * 0.6)); bolt(x, y, z + 1.4, 0.9, 0x2a2018)

# ------------------------------------------------------------------------------------------------ the mind: a brain on a pole, wired
BC = (31, 87); flange(BC[0], 11); up(BC[0], DY + 3, 0, [(0, 0), (4.4, 0), (3.4, 2), (3.0, 9), (4.6, 12), (5.4, 15), (0, 15)], grain(0xd88a86, 0x8a3440, 0xf8c8b8), MEAT, 12, 560, None, None)
def brain(x, y, z):
    under = np.clip(-y, 0, 1); return x * 17.5 * (1 - 0.18 * under) + 1.0 * (y > 0), y * (13.0 - 3.0 * under), z * 11.5
fold = lambda g: np.abs(np.sin(nz(g, 0.085, 4) * 7.5 + g[:, 0] * 0.20 + g[:, 1] * 0.06))
o = blob('br', brain, 22); displace(o, lambda g, n: 1.7 * fold(g) ** 0.6 - 1.2 + 0.0 * n[:, 0]); CB = np.array(X(BC[0], BC[1], 1)); xform(o, T(*CB))
BRN.append(put(o, MEAT, lambda g, n: (lambda h: mix_(mix_(tnt(0xb8787a, g, 0.1, 0.10), 0x4e1c2c, smooth(0.46, 0.10, fold(h))), 0xe8bcae, smooth(0.72, 1.0, fold(h)) * smooth(-0.2, 0.6, n[:, 1] - n[:, 0] * 0.5) * 0.8))(g - CB), 540))
o = blob('cb', lambda x, y, z: (x * 8, y * 5.4, z * 7), 9); xform(o, T(*X(BC[0] + 9, BC[1] - 11, -1))); displace(o, lambda g, n: 0.5 * np.sin(g[:, 1] * 2.6)); BRN.append(put(o, MEAT, lambda g, n: mix_(tnt(0x8e4a56, g, 0.2, 0.1), 0x431626, smooth(0.2, -0.7, np.sin(g[:, 1] * 2.6))), 541))
# a brass crown clamped on it, three valves burning in it
q = nid(); put(slab('cr', [X(*p)[:2] for p in boxp(BC[0] - 14, 99.6, BC[0] + 14, 102.4, 1)], -5, 7, BRSS, 0.6), BRSS, brs(sd=3), q, 0xffe6a0, 0.5); [rod((BC[0] + s * 12.5, 100, 7), (BC[0] + s * 16.6, 89, 9.5), 1.0, 0x9aa4a8, STL, q) for s in (-1, 1)]
for k in range(3):
    x = BC[0] - 9 + k * 9; up(x, 102.2, 1, [(0, 0), (3.0, 0), (3.0, 2), (0, 2)], 0x33383a, STL, 10, None, 0x9aa4a6); up(x, 104, 1, [(0, 0), (2.6, 0), (2.7, 6), (1.8, 8.6), (0.5, 10), (0, 10)], lambda g, n: mix_(mix_(tnt(0xa84a14, g, 0.3, 0.1), 0xffc060, smooth(0.35, 0.95, n[:, 2]) * 0.9), 0x5a2208, smooth(112, 115, g[:, 1] + H / 2) * 0.6), MEAT, 10, 570 + k, None, 0.9); tub([(x - 1.1, 105.5, 3.9), (x - 1.1, 110, 3.9)], 0.4, 0xfff4d8, STL, 4, 2)
# the lens over the part they watch, electrodes, wires down to the deck
q = nid(); o = B.torus('ln', 5.4, 1.15, 18, 7); xform(o, M(T(*X(BC[0] - 4, BC[1] - 2, 14)), RX(math.pi / 2))); put(o, BRSS, BRASS, q, 0xffe6a0, 0.8); o = lathe('lg', [(0, 0), (4.8, 0), (4.0, 1.2), (0, 1.8)], 14); xform(o, M(T(*X(BC[0] - 4, BC[1] - 2, 13)), RX(math.pi / 2))); put(o, MEAT, lambda g, n: mix_(tnt(0xe8b0a0, g, 0.35, 0.1), 0xffffff, ((g[:, 0] - CB[0] < -5) & (g[:, 1] - CB[1] > -1.2)) * 0.8), nid(), None, 0.6); rod((BC[0] - 4, BC[1] - 8, 14), (BC[0] - 4, DY, 9), 0.9, BRASS, BRSS, q, 0xffe6a0)
for x, y, z, c, xx in ((BC[0] + 10, BC[1] + 6, 9.5, 0xa81c18, 47), (BC[0] + 14, BC[1] - 2, 7, 0x2c4a9a, 50.5), (BC[0] - 14, BC[1] + 3, 6.5, 0xa81c18, 12)): up(x, y - 1, z, [(0, 0), (1.8, 0), (1.8, 2.6), (0.9, 3.6), (0, 3.6)], 0xc4ced0, STL, 8, None, 0xffffff); tub([(x, y + 2, z), (x + (xx - x) * 0.7, y + 5, z + 1), (xx, y - 8, z), (xx, DY + 1, 6)], 0.85, c, MEAT, 6, 26, None, None)
glass(52, 5, DY + 2, 77, 2.8, 0x6c5078, 0xb8a0c0, 'mind')

# ------------------------------------------------------------------------------------------------ the heart in its cage
HC = (90, 86); flange(HC[0], 13)
def heart_fn(x, y, z):
    dn = np.clip(-y, 0, 1); u = np.clip(y, 0, 1); w = 1 - 0.62 * dn ** 1.5; bp = lambda cx, cy, cz, r, k: np.where((d := np.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2)) < r, (1 - d / r) ** 2 * k, 0)
    b = 1 + bp(-0.8, 0.5, 0.1, 0.8, 0.30) + bp(0.75, 0.6, 0.0, 0.7, 0.22) + bp(0.1, -0.1, 0.8, 0.9, 0.08); return x * w * 18.0 * b + dn * 3.5, y * (20 + 5 * dn) * b, z * w * 13.0 * b
hrt = blob('heart', heart_fn, 17)
def groove(g): x, y = g[:, 0], g[:, 1]; return np.abs(x - (4.0 + 3.5 * np.sin((y + 10) * 0.09) - 0.10 * y))
displace(hrt, lambda g, n: 0.45 * nz(g, 0.14, 2) - 1.3 * smooth(2.4, 0.3, groove(g)) * (g[:, 2] > 0) - 1.4 * smooth(1.8, 0.2, np.abs(g[:, 1] - 7.5 - 0.12 * g[:, 0])) * (g[:, 2] > -2)); decimate(hrt, 2200)
def heart_c(g, n):
    fib = np.sin(g[:, 0] * 0.55 - g[:, 1] * 0.75 + 2.0 * nz(g, 0.12, 5)); c = tnt(0x8c1218, g, 0.09, 0.16, 2); c = mix_(c, 0x74081a, smooth(0.35, 1.0, fib) * 0.5); c = mix_(c, 0xb83028, smooth(0.35, 1.0, -fib) * 0.45); c = mix_(c, 0xd86450, smooth(0.50, 0.95, n[:, 1] * 0.55 - n[:, 0] * 0.55 + n[:, 2] * 0.45) * 0.75)
    c = mix_(c, 0x8a1a3c, smooth(7.5, 9.0, g[:, 1]) * 0.6); return mix_(c, 0x4a0612, np.maximum(smooth(1.6, 0.4, groove(g)) * (g[:, 2] > 0), smooth(1.3, 0.3, np.abs(g[:, 1] - 7.5 - 0.12 * g[:, 0]))) * 0.75)
g0 = np.array(X(HC[0], HC[1], 1)); xform(hrt, T(*g0)); put(hrt, MEAT, lambda g, n: heart_c(g - g0, n), 520); HEART.append(hrt)
def on(x, y, up_=0.3):
    P = get_co(hrt); q = X(x, y); d = np.hypot(P[:, 0] - q[0], P[:, 1] - q[1]); k = np.where(d < 2.2)[0]; k = k if len(k) else [int(d.argmin())]; return (x, y, float(P[k, 2].max()) + up_)
for pts, r, c in (([(95, 92), (96, 86), (96.5, 80), (95, 74), (94, 68)], [1.25, 0.6], 0xff9a80), ([(96, 85), (100, 81), (101, 76)], [0.8, 0.4], 0xff9a80), ([(96, 81), (91, 77), (89, 71)], [0.8, 0.4], 0xff9a80), ([(78, 92), (79, 85), (83, 79), (84, 73)], [1.0, 0.4], 0x5a4aa8)): HEART.append(tub([on(*p) for p in pts], r, c, MEAT, 6, None, 525))
# the great vessels: the arch goes over into a brass pipe, the blue one into a steel coupling
HEART.append(tub([(92, 103, 0), (91, 113, 0), (97, 121.5, 0), (107, 121, 0), (113, 113.5, 0)], [6.8, 6.4, 6.0, 5.6, 5.2], grain(0xb04c48, 0x6e1a22, 0xdc8c78, 0.25, 0.75), MEAT, 12, 34, 521))
HEART.append(tub([(81, 101, 3), (78, 109, 3), (72, 113, 2)], [5.4, 4.8, 4.4], grain(0x48507e, 0x24244c, 0x7c86b0, 0.22, 0.6), MEAT, 10, 14, 522)); q = nid(); o = lathe('cu', [(0, 0), (5.6, 0), (5.6, 2), (4.6, 2.4), (4.6, 6), (5.6, 6.4), (5.6, 8), (0, 8)], 12); xform(o, M(T(*X(73.5, 112.2, 2)), RZ(1.15))); put(o, STL, iron(0x8a9498, 0.25, 5), q, 0xf0f8f8, 0.5)
HEART.append(tub([(101, 97, 2), (108, 99, 3), (113, 95, 3)], [4.2, 3.6], grain(0xa03a36, 0x641420, 0xd07864, 0.25, 0.5), MEAT, 10, 12, 523))
up(113.5, DY, 0, [(0, 0), (4.4, 0), (4.4, 3), (2.9, 3.4), (2.9, 52), (4.8, 52.4), (4.8, 55), (3.8, 55.4), (3.8, 58), (0, 58)], brs(sd=8), BRSS, 12, None, 0xffe6a0); q = nid(); o = lathe('c2', [(0, 0), (4.6, 0), (4.6, 1.8), (3.6, 2.2), (3.6, 5), (0, 5)], 12); xform(o, M(T(*X(110, 96, 3)), RZ(-math.pi / 2 - 0.2))); put(o, STL, iron(0x8a9498, 0.25, 6), q, 0xf0f8f8, 0.5)
# the cage: a hoop round the shoulders, five ribs down to the foot
q = nid(); o = B.torus('hp', 19.6, 1.1, 30, 6); xform(o, M(T(*X(HC[0], 91, 0)), RX(0.0), np.diag([1.0, 1.0, 0.80, 1.0]))); put(o, BRSS, brs(sd=3), q, 0xffe6a0, 0.6)
for a in (0.12, 0.72, 1.30, 1.88, 2.46, 3.02): c_, s_ = math.cos(a), math.sin(a); tub([(HC[0] + c_ * 19.4, 95, s_ * 15.6), (HC[0] + c_ * 19.6, 90, s_ * 15.8), (HC[0] + c_ * 16.5, 77, s_ * 14.4), (HC[0] + c_ * 9.5, 65, s_ * 9.5), (HC[0] + c_ * 7.0, DY + 3, s_ * 7)], 1.15, iron(0x3a4246, 0.4, int(a * 9)), STL, 6, 22, None, 0xb8c4c8, 0.7); ball((HC[0] + c_ * 19.6, 91, s_ * 15.9), 1.7, 0xc8d2d4, STL, None, 4, None, 0xffffff)
glass(63, 6, DY + 2, 92, 4.0, 0x5a0a0e, 0xa83830, 'hp'); rod((63, 94, 6), (71, 98, 5), 1.1); GEARS = [gear(70, 98, 11, 7.6, 10, 1.8, BRASS, 580), gear(77.5, 105.5, 12, 4.6, 7, 1.8, 0x9aa4a8, 581)]
rod((113.5, 73, 3), (109, 69, 9), 1.1, BRASS, BRSS); dial(108.5, 68, 10, 6.0, 0.8)

# ------------------------------------------------------------------------------------------------ the lungs in a press
LC = (147.5, 79); flange(LC[0], 9); [block(LC[0] - 19, y, -8, LC[0] + 19, y + 3, 8, c, 0.15, k, 0.7, m, e) for k, (y, c, m, e) in enumerate(((DY + 1.4, 0x4a5357, STL, 0xc8d2d4), (104, brs(), BRSS, 0xffe6a0)))]
for s in (-1, 1): rod((LC[0] + s * 17.2, DY + 3, 5.5), (LC[0] + s * 17.2, 105, 5.5), 1.35, 0xa4aeb2); rod((LC[0] + s * 17.2, DY + 3, -6), (LC[0] + s * 17.2, 105, -6), 1.2, 0x6a767a); [ball((LC[0] + s * 17.2, y, 5.8), 2.0, 0xc8d2d4, STL, None, 4, None, 0xffffff) for y in (DY + 5, 103)]
for s in (-1, 1):
    def lung(x, y, z, s=s): t = np.clip((1 - y) / 2, 0, 1); w = 0.50 + 0.62 * np.sin(t * 1.75); return x * 8.0 * w * (1 - 0.34 * (x * s < 0)) + s * 0.0, y * 17.5, z * 8.0 * w
    o = blob('lg', lung, 12); displace(o, lambda g, n: 0.4 * nz(g, 0.25, 3 + s) - 1.2 * smooth(0.9, 0.2, np.abs(g[:, 1] - (-2.0 + g[:, 0] * s * 0.8)))); decimate(o, 900); c0 = np.array(X(LC[0] + s * 8.0, LC[1], 0)); xform(o, M(T(*c0), RZ(s * 0.05)))
    LUNG.append(put(o, MEAT, lambda g, n, s=s, c0=c0: (lambda h: mix_(mix_(mix_(tnt(0xb8686a, g, 0.12, 0.10, 4), 0x743038, smooth(0.1, 0.45, nz(h, 0.28, 6)) * 0.7), 0xe0a090, smooth(0.5, 0.95, n[:, 1] * 0.5 - n[:, 0] * 0.5 + n[:, 2] * 0.5) * 0.55), 0x34181e, np.maximum(smooth(1.1, 0.2, np.abs(h[:, 1] - (-2.0 + h[:, 0] * s * 0.8))) * 0.85, smooth(0.24, 0.42, nz(h, 0.6, 12 + s)) * 0.75)))(g - c0), 530 + s))
    LUNG.append(tub([(LC[0], 95, 4), (LC[0] + s * 5, 90, 6), (LC[0] + s * 8, 83, 8.6), (LC[0] + s * 9, 76, 9)], [1.8, 1.1, 0.5], 0xc08474, MEAT, 7, None, 534 + s))
for k in range(6): o = B.torus('tr', 3.5, 1.05, 14, 6); xform(o, M(T(*X(LC[0], 94.5 + k * 2.0, 2)), np.diag([1, 0.95, 1, 1.0]))); put(o, MEAT, 0xc8986a, 533, None, None)
up(LC[0], 106.6, 0, [(0, 0), (6, 0), (6, 2), (4, 2.6), (4, 6), (5.2, 6.4), (5.2, 8), (0, 8)], iron(0x8a9498, 0.25, 9), STL, 14); q = nid(); o = B.torus('wh', 4.6, 0.95, 16, 6); xform(o, T(*X(LC[0], 117, 0))); put(o, MEAT, 0xa01e16, q, 0xff8a70, 0.8); [rod((LC[0] - math.cos(a) * 4.4, 117, math.sin(a) * 4.4), (LC[0] + math.cos(a) * 4.4, 117, -math.sin(a) * 4.4), 0.7, 0x8a1a14, MEAT, q, 0xff8a70) for a in (0.4, 1.97)]; rod((LC[0], 113, 0), (LC[0], 118, 0), 1.1, 0xc0cacc)
tub([(LC[0] + 5, 111, 2), (LC[0] + 14, 112, 3), (LC[0] + 21, 107, 4), (LC[0] + 21.5, 82, 5), (LC[0] + 21.5, DY, 5)], 1.7, iron(0xa8623a, 0.1, 5), BRSS, 8, 40, None, 0xffc0a0, 0.6)

# ------------------------------------------------------------------------------------------------ the stomach under its hopper
SC_ = (203, 79); flange(SC_[0], 9); [rod((SC_[0] + s * 14, DY, -3), (SC_[0] + s * 14, 103, -3), 1.3, 0x8a9498) for s in (-1, 1)]; block(SC_[0] - 17, 100.5, -6, SC_[0] + 17, 103.5, 7, brs(), 0.15, 3, 0.7, BRSS, 0xffe6a0)
o = lathe('hop', [(0, 0), (4, 0), (12.5, 10), (14, 10.4), (14, 12), (11, 12), (4, 3), (0, 3)], 4); xform(o, M(T(*X(SC_[0], 103.5, 0)), np.diag([1.05, 1, 0.75, 1.0]), RY(math.pi / 4))); put(o, STL, iron(0x5a6468, 0.5, 3), None, 0xd0dadc, 0.5)
for k, (x, z, c, r) in enumerate(((-6, 1, 0xb04a28, 3.4), (0.5, 3, 0xd8a868, 3.8), (6, 0, 0x8a3a2a, 3.2), (2, -4, 0xc87848, 3.4))): ball((SC_[0] + x, 114.2, z), r, grain(c, 0x4a2010, 0xf0d0a0, 0.6, 0.6, k), MEAT, None, 6)
o = fuse([skin_tube('sto', [X(SC_[0] - 2.5, 101, 0), X(SC_[0] - 2, 94, 1), X(SC_[0] + 1.5, 87, 2), X(SC_[0] + 4, 79, 2), X(SC_[0] + 0.5, 71, 2), X(SC_[0] - 6, 69.5, 2), X(SC_[0] - 11, 73.5, 1)], [2.7, 2.9, 7.6, 9.6, 8.6, 5.2, 2.7], 2, n=34), ellipsoid('fu', X(SC_[0] + 6, 89.5, 1), (7.6, 8.4, 7.4), None, 10), ellipsoid('fv', X(SC_[0] + 5, 82, 2), (8.6, 9, 8.4), None, 10)], 'sto', 0.7, None, 5); displace(o, lambda g, n: 0.35 * nz(g, 0.22, 3)); decimate(o, 1300)
STO.append(put(o, MEAT, lambda g, n: mix_(mix_(grain(0xa8664e, 0x6a2c22, 0xd09878, 0.22, 0.7, 6)(g, n), 0xe8bc98, smooth(0.55, 0.95, n[:, 1] * 0.5 - n[:, 0] * 0.5 + n[:, 2] * 0.5) * 0.7), 0x54201a, smooth(0.4, 1.0, np.sin((g[:, 0] * 0.7 - g[:, 1]) * 0.62 + nz(g, 0.1, 3) * 2)) * 0.35), 545)); STO.append(tub([on_ for on_ in ((SC_[0] + 9, 92, 8.5), (SC_[0] + 12, 84, 9.5), (SC_[0] + 9, 75, 10), (SC_[0] + 2, 69, 10))], [0.8, 0.5], 0xa82a2c, MEAT, 6, None, 546))
pts = [(SC_[0] - 11, 73.5, 1), (SC_[0] - 13, 69, 4)] + [(SC_[0] + math.cos(t * 1.0) * (9.5 - t * 0.05), 63.4 - t * 0.16, 4 + math.sin(t) * 5.5) for t in np.linspace(math.pi, math.pi * 5, 26)]; tub(pts, 2.3, grain(0xb87870, 0x7a3036, 0xe0a898, 0.4, 0.6), MEAT, 8, 90, 547)
glass(SC_[0] - 20.5, 5, DY + 2, 91, 3.4, 0x74801c, 0xc8cc6c, 'food'); rod((SC_[0] - 20.5, 92, 5), (SC_[0] - 15, 99, 3), 1.0)

# ------------------------------------------------------------------------------------------------ the kidneys on the water tank
WC = (249, 79); flange(WC[0], 15); q = nid(); GL['water'] = (WC[0], DY + 6, DY + 44, 13, -1)
for grp, top_ in ((EMPTY, 5.0), (FULL, 42.0)):
    grp.append(up(WC[0], DY + 3, -1, [(0, 0), (13, 0), (13, top_ - 3), (0, top_ - 3)], lambda g, n: mix_(mix_(mix_(tnt(0x2c6480, g, 0.1, 0.12, 5), 0x84b4c0, smooth(0.45, 0.95, -n[:, 0]) * 0.75), 0x123c54, smooth(0.5, 1.0, n[:, 0]) * 0.8), 0xb8d8dc, (n[:, 1] > 0.5) * 0.8), MEAT, 20, q, None, 0.8))
    grp.append(up(WC[0], DY + top_, -1, [(0, 0), (13, 0), (13, 45 - top_), (9, 49 - top_), (0, 49 - top_)], lambda g, n: mix_(tnt(0x222e34, g, 0.1, 0.1), 0x788c92, smooth(0.45, 0.95, -n[:, 0]) * 0.7), MEAT, 20, q, None, 0.8))
tub([(WC[0] - 7.5, DY + 7, 9.8), (WC[0] - 7.5, DY + 44, 9.8)], 0.8, 0xf0fcff, STL, 5, 2, q)
for y in (DY + 3, DY + 22, DY + 43): up(WC[0], y, -1, [(0, 0), (14, 0), (14, 2.4), (0, 2.4)], iron(0x7a868a, 0.35, y), STL, 20, None, 0xe6eef0)
up(WC[0], DY + 48, -1, [(0, 0), (6, 0), (6, 3), (4.4, 3.4), (4.4, 7), (0, 7)], BRASS, BRSS, 14, None, 0xffe6a0); q = nid(); o = B.torus('w2', 4.0, 0.9, 14, 6); xform(o, T(*X(WC[0], DY + 57.5, -1))); put(o, MEAT, 0x2c5a9a, q, 0xa0d0ff, 0.8); rod((WC[0], DY + 54, -1), (WC[0], DY + 58.5, -1), 1.0, 0xc0cacc)
def kid(x, y, z): return x * 6.2 + 2.6 * y ** 2 - 1.3, y * 8.6, z * 5.2
for s, x in ((-1, WC[0] - 7), (1, WC[0] + 8)):
    o = blob('kd', kid, 10); displace(o, lambda g, n: 0.25 * nz(g, 0.3, 3)); decimate(o, 600); xform(o, M(T(*X(x, 73, 15)), RZ(-s * 0.16), RY(0 if s < 0 else math.pi))); (put(o, MEAT, lambda g, n: mix_(grain(0x742428, 0x3e0e16, 0xa84c44, 0.2, 0.5, 8)(g, n), 0xd88874, smooth(0.6, 0.95, n[:, 1] * 0.5 - n[:, 0] * 0.5 + n[:, 2] * 0.5) * 0.7), 548 + (s > 0)))
    (tub([(x - s * 4, 73, 16), (WC[0] + 0.5 + s * 1.4, 70, 17), (WC[0] + 0.5 + s * 1.0, 63, 15), (WC[0] + 0.5 + s * 1.0, DY + 1, 10)], 1.3, 0xb09450 if s < 0 else 0x4a6c98, MEAT, 7, 16, 550 + (s > 0)))
rod((269, DY, 3), (269, 95, 3), 1.5, 0xa8623a, BRSS, None, 0xffc0a0); tub([(269, 94, 3), (268, 100, 3), (262, 101, 1), (256, 101, 0)], 1.5, iron(0xa8623a, 0.1, 5), BRSS, 8, 16, None, 0xffc0a0, 0.6); dial(270, 74, 5, 5.4, 2.2)

# ------------------------------------------------------------------------------------------------ the pack leaning on the end of it: the item itself
def pack(x, y, h):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', '..', '..', 'public', 'models', 'bl', PACK + '.glb')); new = [o for o in bpy.data.objects if o not in b]; ms = [o for o in new if o.type == 'MESH']; bpy.context.view_layer.update(); A = []
    for o in ms: mw = o.matrix_world.copy(); o.parent = None; o.data.transform(mw); o.matrix_world.identity(); A.append(get_co(o))
    A = np.concatenate(A); lo, hi = A.min(0), A.max(0); s_ = h / (hi[1] - lo[1]); q = nid()
    for o in ms: xform(o, M(T(*X(x, y, -1)), RY(-0.35), np.diag([s_, s_, s_, 1.0]), T(-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2))); num(o, i=q)
    [bpy.data.objects.remove(o, do_unlink=True) for o in new if o.type != 'MESH']; print('[pack]', PACK, (hi - lo).round(3))
PACK = os.environ.get('PACK', 'item_backpack_crafted'); pack(286, DY, 37)

# ------------------------------------------------------------------------------------------------ the pictures
def normal_mat():
    m = bpy.data.materials.new('nrm'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    g = nt.nodes.new('ShaderNodeNewGeometry'); vt = nt.nodes.new('ShaderNodeVectorTransform'); vt.vector_type = 'NORMAL'; vt.convert_from = 'WORLD'; vt.convert_to = 'CAMERA'; nt.links.new(g.outputs['Normal'], vt.inputs[0]); ma = nt.nodes.new('ShaderNodeVectorMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = (0.5,) * 3; ma.inputs[2].default_value = (0.5,) * 3; nt.links.new(vt.outputs[0], ma.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(ma.outputs[0], e.inputs[0]); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
def index_mat():
    m = bpy.data.materials.new('idx'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    oi = nt.nodes.new('ShaderNodeObjectInfo'); cb = nt.nodes.new('ShaderNodeCombineColor'); md = nt.nodes.new('ShaderNodeMath'); md.operation = 'MODULO'; md.inputs[1].default_value = 64; fl = nt.nodes.new('ShaderNodeMath'); fl.operation = 'DIVIDE'; fl.inputs[1].default_value = 64; ff = nt.nodes.new('ShaderNodeMath'); ff.operation = 'FLOOR'
    nt.links.new(oi.outputs['Object Index'], md.inputs[0]); nt.links.new(oi.outputs['Object Index'], fl.inputs[0]); nt.links.new(fl.outputs[0], ff.inputs[0])
    for src, sock in ((md, 0), (ff, 1)): dv = nt.nodes.new('ShaderNodeMath'); dv.operation = 'MULTIPLY_ADD'; dv.inputs[1].default_value = 4 / 255; dv.inputs[2].default_value = 1 / 255; nt.links.new(src.outputs[0], dv.inputs[0]); nt.links.new(dv.outputs[0], cb.inputs[sock])
    cd = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 1150; mr.inputs['From Max'].default_value = 1250; nt.links.new(cd.outputs['View Z Depth'], mr.inputs[0]); nt.links.new(mr.outputs[0], cb.inputs[2])
    e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(cb.outputs[0], e.inputs[0]); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
NM, IM = normal_mat(), index_mat(); camera(W, H, SS, el=0.30); vl = bpy.context.view_layer
def shot(tag_, bw=False):
    r = sc.render; a = _render(); keep = (sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform); sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'
    vl.material_override = NM; n = _render(); vl.material_override = IM; i = _render(); vl.material_override = None; sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform = keep; np.savez_compressed(f'{OUT}/{tag_}.npz', a=(a * 255).astype(np.uint8), n=(n * 255).astype(np.uint8), i=(i * 255).round().astype(np.uint8)); print('[shot]', tag_, flush=True)
from platekit import _render
def vis(objs, on_):
    for o in objs: o.hide_render = not on_
ONLY = os.environ.get('ONLY')
vis(FULL, False); vis(EMPTY, True); vis(SHUT, True); shot('empty')
vis(FULL, True); vis(EMPTY, False); vis(SHUT, False); shot('full')
if ONLY != 'base':
    vis(FULL, False); vis(EMPTY, True); vis(SHUT, True); MOV = HEART + LUNG + STO
    base = {o.name: get_co(o).copy() for o in MOV + GEARS}; hc = np.array(X(HC[0] + 2, HC[1], 0)); lc = np.array(X(LC[0], LC[1] + 6, 0)); gc = [np.array(X(69.5, 98.5)), np.array(X(80, 106.3))]
    # each organ has its own place in the picture, so one picture holds a step of every one: the heart clenches up and in and swells back, the lungs fill, the stomach churns, the gears turn a tooth in five
    for f, (sx, sy, tw, lu) in enumerate(((0.95, 0.965, 0.02, 0.25), (0.885, 0.925, 0.05, 0.5), (0.94, 0.955, 0.03, 0.75), (1.035, 1.02, -0.012, 1.0))):
        for o in HEART:
            g = base[o.name] - hc; k = np.clip((30 - g[:, 1]) / 14, 0, 1)[:, None]; q = g * np.array([sx, sy, 1.0 + (1 - sx) * 0.5]); c, s_ = math.cos(tw), math.sin(tw); q = np.stack([q[:, 0] * c - q[:, 1] * s_, q[:, 0] * s_ + q[:, 1] * c, q[:, 2]], 1); set_co(o, hc + g + (q - g) * k)
        for o in LUNG: g = base[o.name] - lc; h = np.clip((14 - g[:, 1]) / 14, 0, 1)[:, None] * lu; set_co(o, lc + g * (1 + np.array([0.13, 0.075, 0.2]) * h))
        for o in STO: g = base[o.name]; a = f / 4 * math.tau; set_co(o, g + np.stack([0.7 * np.sin(g[:, 1] * 0.25 + a), 0 * g[:, 0], 0 * g[:, 0]], 1) * np.clip((40 - g[:, 1]) / 20, 0, 1)[:, None])
        for o, c0, n_, d in zip(GEARS, gc, (9, 6), (1, -1)): a = d * (f + 1) / 5 * math.tau / n_; g = base[o.name] - np.array([c0[0], c0[1], 0]); set_co(o, np.stack([g[:, 0] * math.cos(a) - g[:, 1] * math.sin(a) + c0[0], g[:, 0] * math.sin(a) + g[:, 1] * math.cos(a) + c0[1], g[:, 2]], 1))
        shot(f'move{f}')
json.dump(dict(w=W, h=H, hp=HP, st=ST, sm=SM, sy=SY, srd=SRD, sock=SOCK, sr=SR, col=COL, dy=DY, glass=GL, dial=DIAL, heart=HC, brain=BC, lung=LC, stomach=SC_, tank=WC), open(f'{OUT}/organ.json', 'w')); print('done')
