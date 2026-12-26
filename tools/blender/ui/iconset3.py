"""
THE SMALL OBJECTS, THIRD PART (round 51, docs/style/icons.md): no stock pictures. Each is one particular thing somebody at the
Institute or a unit in the levels would hold, modelled after the real one: its proportions first, then its wear, which sits
at edges, folds and grips only (no speckle, check or cloud in any surface). ./icons.py renders these with calmer colours.
"""
from iconset2 import *
import blkit as _bk
REAL = set()
def real(f): I[f.__name__.rstrip('_')] = f; REAL.add(f.__name__.rstrip('_')); return f
_R = dict(paint=dict(rough=0.5, wear=0.62, wear_w=1.1, under=0x9aa0a0, grime=0.7, ao=5.0, mottle=0.0, spec=0.4), metal=dict(metal=1.0, rough=0.36, wear=0.5, wear_w=1.1, under=0xf0f2f0, grime=0.75, ao=5.0, mottle=0.0), bake=dict(rough=0.24, wear=0.3, wear_w=1.0, under=0x686662, under_metal=0.0, grime=0.5, mottle=0.0, coat=0.6),
          rubber=dict(rough=0.62, wear=0.45, wear_w=1.8, under_metal=0.0, grime=0.7, mottle=0.0, spec=0.3), paper=dict(rough=0.92, mottle=0.0, grime=0.45, ao=4.0, grime_c=0x4a3a24, spec=0.1, wear=0.3, wear_w=1.4, under_metal=0.0), cloth=dict(rough=0.95, mottle=0.0, wear=0.5, wear_w=2.2, under_metal=0.0, grime=0.8, spec=0.08),
          wood=dict(rough=0.72, mottle=0.0, wear=0.45, wear_w=1.6, under_metal=0.0, grime=0.6, spec=0.2, grime_c=0x24180c), glow=dict(rough=0.35, mottle=0.0, grime=0.0), food=dict(rough=0.32, coat=0.6, mottle=0.0, grime=0.6, grime_c=0x2a1408))
def R_(n, c, k='paint', **o): m = pm('i_r' + n, c, **{**_R[k], **o}); m['hex'] = c; return m
OD = R_('od', 0x5c6346, under=0xb0b49c); ODK = R_('odk', 0x3a3f2e, under=0x767a6c); GREY = R_('grey', 0x7d8584, under=0x3c4244); LGREY = R_('lgrey', 0xa8aca4, under=0x5c6264); CHAR = R_('char', 0x2c3032, under=0x8a9092)
STL = R_('stl', 0xa2a8aa, 'metal'); DSTL = R_('dstl', 0x5a6063, 'metal', under=0xc0c6c6); ALU = R_('alu', 0x84888a, 'metal', rough=0.34, under=0xc8cccc); BRS = R_('brs', 0x9a7a3c, 'metal', under=0xdcc484, grime_c=0x1c1206); BAKE = R_('bake', 0x1b1a19, 'bake'); RUB = R_('rub', 0x232424, 'rubber', under=0x5c5c58)
LUM = R_('lum', 0xc4e8a4, 'glow', glow=0.6); INKK = R_('inkk', 0x24211e, 'paper', wear=0.0, grime=0.0); PAPR = R_('papr', 0xd6cfb8, 'paper', under=0xf0ecdc); KRAFT = R_('kraft', 0xb08a56, 'paper', under=0xd0b080); REDP = R_('redp', 0xa03426, 'paper', wear=0.0); OX = R_('ox', 0x7a2a1e, 'bake', under=0xb86a54, coat=0.5, rough=0.3)
WEB = R_('web', 0x5c5c3e, 'cloth', under=0x8c8a64); LATH = R_('lath', 0xa88c60, 'wood', wear=0.0, grime=0.35); PLY = R_('ply', 0x9a7a4c, 'wood', under=0xc8aa78); TAPEP = R_('tapep', 0xe0502c, 'rubber', rough=0.4, wear=0.0, under=0xf08860, grime=0.4); LAMPW = R_('lampw', 0xffc45c, 'glow', glow=1.15); HOLO_ = R_('holo', 0x48c4e8, 'glow', glow=0.75); HOLB = R_('holb', 0x2a90b8, 'glow', glow=0.5, alpha=0.34); PAINT = R_('paintp', 0xd84a24, under=0xb99a68); GLSD = R_('glsd', 0x0c1a20, 'bake', coat=1.0, rough=0.08, wear=0.0)
def flat(o): return rot(o, RX(-math.pi / 2))
def ribbon(m, path, w, side=(0, 0, 1), t=0.5, n=0):
    """a strip of cloth or tape along a path, w wide along `side` (a vector, or one for each end)"""
    p = np.array(catmull(path, n)[0] if n else path, float)[:, :3]; k = len(p); s0, s1 = (np.array(side[0], float), np.array(side[1], float)) if hasattr(side[0], '__len__') else (np.array(side, float),) * 2; v = []; f = []; d = np.gradient(p, axis=0)
    for i in range(k):
        s = s0 + (s1 - s0) * i / (k - 1); s = s / np.linalg.norm(s); u = np.cross(d[i], s); u = u / max(1e-6, np.linalg.norm(u))
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): v.append(tuple(p[i] + s * a * w / 2 + u * b * t / 2))
    for i in range(k - 1):
        for j in range(4): a, b = i * 4 + j, i * 4 + (j + 1) % 4; f.append((a, b, b + 4, a + 4))
    o = _bk.obj('rb', v, f + [(3, 2, 1, 0), tuple((k - 1) * 4 + j for j in range(4))]); recalc(o); shade(o, 0.8); give(o, m); return o
def push(o, c, r, d):
    """a dent: the skin near c pushed along d"""
    g = get_co(o); k = np.exp(-((g - np.array(c, float)) ** 2).sum(1) / (r * r))[:, None]; set_co(o, g + np.array(d, float) * k); return o
def slot(x, y, z, r, m, a=0.6): return [tn(m, [(0, z - 1), (r, z - 1), (r, z + 0.5), (r * 0.7, z + 1.1), (0, z + 1.2)], 16, T(x, y, 0)), rot([bx(INKK, 0, 0, z + 1.15, r * 1.5, r * 0.32, 0.4, 0)], M(T(x, y, 0), RZ(a)))[0]]

@real
def compass():  # a lensatic field compass, its lid up, the lens arm raised, the cord on its thumb loop
    o = flat([sl(OD, chamfer(31, 35, 5), 0, 4.4, 0.8)] + [sl(PAPR, rect(2.4 if i % 2 else 3.8, 0.7, -14.2 if i % 2 else -13.5, -12 + i * 3), 4.3, 4.6) for i in range(9)] + [tn(ODK, [(0, 4), (14.4, 4), (14.4, 7.4), (0, 7.4)], 40), sl(CHAR, gearpts(15.2, 40, 1.0), 6.8, 9.8, 0.3, [(circ(12.2, 40), None)]), tn(BAKE, [(0, 7.2), (12.3, 7.2), (12.3, 8.0), (0, 8.0)], 40)])
    face = [sl(LUM, [(0, 11.2), (-3.0, 5.4), (-0.9, 6.2), (-0.9, -1), (0.9, -1), (0.9, 6.2), (3.0, 5.4)], 8.0, 8.5)] + [rot([sl(LUM, rect(1.2 if i % 3 else 2.2, 2.2 if i % 3 else 3.2, 0, 10.2), 8.0, 8.4)], RZ(i * math.pi / 6))[0] for i in range(1, 12)] + [cy(STL, 0, 0, 8.4, 1.1, 1.2, 'z', 0.3)]
    o += flat(rot(face, RZ(-0.5)) + rot([sl(LUM, rect(1.4, 2.4, 0, 13.6), 9.8, 10.1)], RZ(0.9)))
    lid = [sl(OD, [(-14, 0), (14, 0), (14.6, 24), (9.5, 32), (4.6, 32), (3.6, 35.4), (-3.6, 35.4), (-4.6, 32), (-9.5, 32), (-14.6, 24)], -1.4, 1.4, 0.7, [(rect(4.6, 17, 0, 17), None)]), sl(ODK, circ(13.2, 40, 0, 16.5), 0.8, 3.4, 0.5, [(circ(11.8, 40, 0, 16.5), None)]), rod(STL, (0, 8, 0.6), (0, 26, 0.6), 0.45)] + [cy(LUM, 0, y, 1.6, 1.0, 0.8, 'z', 0.2) for y in (6.2, 28.0)]
    o += rot(lid, M(T(0, 5.4, -17.6), RX(-0.20))) + [cy(DSTL, x, 5.0, -17.6, 1.9, 6, 'x', 0.4) for x in (-9.5, 9.5)] + [bx(OD, x, 3.0, -16.6, 6.6, 4, 3.4, 0.5) for x in (-9.5, 9.5)]
    arm = [sl(ODK, [(-2.8, 0), (2.8, 0), (2.8, 7), (-2.8, 7)], -0.7, 0.7, 0.4), sl(ODK, circ(6.6, 32, 0, 12.6), -0.9, 0.9, 0.5, [(circ(3.2, 24, 0, 12.6), None)]), tn(GLASS, [(0, -0.3), (3.2, -0.3), (3.2, 0.3), (0, 0.5)], 24, T(0, 12.6, 0)), tor(BRS, 3.4, 0.5, 0, 12.6, 0.8)]
    o += rot(arm, M(T(0, 4.6, 18.4), RX(1.12))) + [cy(DSTL, 0, 4.4, 18.4, 1.7, 7, 'x', 0.4)] + rot([tor(BRS, 6.0, 1.0)], M(T(0, 0.6, 22), RX(-1.45)))
    cord = [(0, 1.2, 28.6), (6, 0.6, 31), (12, 0.6, 27), (17, 0.6, 18), (22, 0.6, 8), (25, 0.6, -4)]; o += [tb(WEB, cord, 1.0, 50, 8), tb(WEB, [(-0.6, 1.6, 28.4), (-6, 0.6, 32), (-13, 0.6, 30), (-18, 0.6, 24)], 1.0, 30, 8)]
    return rot(o, M(RX(0.42), RY(1.02)))
@real
def gear():  # settings: a rotary selector on its engraved plate, the screwdriver laid across in front
    o = [sl(R_('plate', 0x868c88, under=0x4c5254), chamfer(37, 37, 3), -2.4, 0, 0.8), sl(DSTL, circ(16.2, 48), -0.2, 0.3, 0, [(circ(15.4, 48), None)])] + [q for x in (-14.8, 14.8) for y in (-14.8, 14.8) for q in slot(x, y, 0, 2.1, STL, 0.5 + x * 0.1 + y * 0.03)]
    for i, a in enumerate(np.linspace(-0.75, 3.89, 7)): o += rot([sl(REDP if i == 0 else INKK, rect(3.0, 1.5 if i % 3 == 0 else 1.0, 14.6, 0), 0, 0.35)], RZ(a))
    k = [tn(BAKE, [(0, 0), (11.6, 0), (12, 0.8), (12, 2.4), (10.6, 3.8), (0, 4.0)], 44), sl(BAKE, [(-4.4, -10.6), (4.4, -10.6), (5.0, -8), (4.8, 5), (1.4, 12.6), (-1.4, 12.6), (-4.8, 5), (-5.0, -8)], 3.0, 13.0, 1.9), sl(PAPR, rect(1.5, 9.5, 0, 6.2), 12.9, 13.3), cy(DSTL, 0, -4.5, 13, 1.9, 0.8, 'z', 0.3)]
    o += rot(k, RZ(0.72))
    d = [tn(OX, [(0, 0), (3.0, 0), (4.4, 1.4), (4.4, 12), (3.6, 14), (4.4, 16), (4.4, 18), (3.0, 20), (0, 20)], 8), tn(STL, [(0, -26), (1.35, -26), (1.35, 1), (0, 1)], 14), sl(STL, [(-1.4, 0), (1.4, 0), (2.4, 4.6), (1.1, 9), (-1.1, 9), (-2.4, 4.6)], -0.5, 0.5, 0.2)]
    d[2] = rot([d[2]], M(T(0, 0, -34), RX(math.pi / 2)))[0]; o += rot(d, M(T(6, -15.6, 9.0), RZ(0.30), RY(math.pi / 2)))
    return o

NOTE = R_('note', 0x767c60, 'paper', under=0xb4b698); NOTE2 = R_('note2', 0x95977a, 'paper', under=0xc8c8ac); NINK = R_('nink', 0x3c5240, 'paper', wear=0.0, grime=0.2); RBAND = R_('rband', 0x8a4c34, 'rubber', wear=0.0, rough=0.45)
def note(z, m=NOTE, w=40, h=18): return [sl(m, chamfer(w, h, 0.6), z, z + 0.7, 0.15)]
@real
def coin():  # a roll of worn notes in a rubber band
    o = []
    for i, r in enumerate((2.2, 3.7, 5.2, 6.7, 8.2, 9.7)): e = 19 + (0.0, 0.9, -0.6, 0.7, -0.3, 0.2)[i]; o.append(rot([lt(NOTE2 if i % 2 else NOTE, [(r - 0.95, -e), (r, -e), (r, e), (r - 0.95, e)], 40)], RZ(math.pi / 2))[0])
    c = [(0, 10.05 * math.cos(a) + (a - 0.5) * 1.1 * (a > 0.5), 10.05 * math.sin(a) + (a - 0.5) * 0.9 * (a > 0.5)) for a in np.linspace(-0.2, 1.5, 14)]; o.append(ribbon(NOTE, c, 38, (1, 0, 0), 0.6))
    on = lambda x, a, w, h, m, r=10.3: rot([bx(m, x, 0, r, w, h, 0.5, 0.1)], RX(-a))[0]
    rr = lambda a: 10.45 + max(0, math.pi / 2 - a - 0.5) * 1.0
    for a in (0.12, 0.42, 0.72, 1.02, 1.32): o += [on(-16.4, a, 0.9, 3.4, NINK, rr(a)), on(16.4, a, 0.9, 3.4, NINK, rr(a))]
    for x, w in ((-10, 7), (10.5, 7)): o += [on(x, 1.16, w, 1.0, NINK, rr(1.16)), on(x, 0.92, w * 0.7, 2.2, NINK, rr(0.92)), on(x, 0.62, w, 0.9, NINK, rr(0.62)), on(x, 0.36, w * 0.5, 1.2, NINK, rr(0.36))]
    o += [rot([tor(RBAND, 10.9, 1.0)], M(T(x, 0, 0), RY(math.pi / 2 + q)))[0] for x, q in ((-0.6, 0.07), (1.4, -0.05))]
    return rot(o, M(RZ(0.18), RY(0.55)))
@real
def coins():  # a strapped bundle, its corners gone soft
    o = []
    for i in range(9): o += rot(note(i * 1.25 - 5, NOTE2 if i % 2 else NOTE), M(T(((i * 37) % 5 - 2) * 0.45, ((i * 23) % 5 - 2) * 0.35, 0), RZ(((i * 13) % 7 - 3) * 0.008)))
    z = 5.75; o += [sl(NINK, chamfer(36.6, 14.8, 0.6), z, z + 0.2, 0, [(chamfer(34.6, 12.8, 0.5), None)]), sl(NINK, [(x * 4.4 - 9.6, y * 5.6) for x, y in circ(1, 24)], z, z + 0.25, 0), sl(NOTE2, [(x * 1.7 - 9.6, y * 2.1 + 1.5) for x, y in circ(1, 18)], z + 0.2, z + 0.4, 0), sl(NOTE2, [(-13, -4), (-6.2, -4), (-6.6, -2), (-8.4, -1), (-10.8, -1), (-12.6, -2)], z + 0.2, z + 0.4, 0)] + [sl(NINK, rect(w, 1.1, x, y), z, z + 0.25, 0) for w, x, y in ((8, 11.4, 3.6), (6, 12, 0.6), (8, 11.4, -3.2))]
    o += [bx(KRAFT, 0.6, 0, 0.9, 8.6, 19.6, 12.8, 0.4), bx(REDP, 0.6, 0, 0.9, 1.4, 19.8, 13.0, 0.4)]
    return rot(o, M(RX(-0.72), RZ(0.22)))

@real
def map_():  # the survey tablet: its lamps, its black glass, and the level standing up out of it in light
    o = [bx(GREY, 0, 0, 0, 44, 4.6, 33, 1.0), bx(CHAR, 0, 1.6, -2.2, 38, 2.4, 24, 0.5), bx(GLSD, 0, 2.7, -2.2, 35.4, 0.8, 21.4, 0.2)]
    for sx in (-1, 1):
        for sz in (-1, 1): o += [bx(RUB, sx * 20.4, -0.1, sz * 14.8, 6.4, 6.0, 6.4, 1.3), cy(DSTL, sx * 19.4, 3.0, sz * 13.6, 2.5, 1.6, 'y', 0.4), cy(HOLO_, sx * 19.4, 3.8, sz * 13.6, 1.7, 1.0, 'y', 0.4)]
    o += [bx(RUB, x, 2.3, 12.9, 3.6, 1.2, 3.0, 0.4) for x in (-10, -5.4, -0.8, 3.8)] + [cy(DSTL, 11, 3.2, 12.9, 2.2, 2.4, 'y', 0.5)]
    w = [(-9, -10, 16, 1), (-16.4, -4, 1, 13), (-5, -4.6, 1, 10), (-10.6, 2.2, 11, 1), (1.4, -4.6, 13, 1), (7.6, 0.6, 1, 10), (0.6, 5.6, 13, 1), (12.4, -10, 9, 1), (16.6, -2.6, 1, 15), (12.8, 5.2, 7, 1)]
    o += [bx(HOLB, x, 6.0, z, a, 5.6, b * 0.5 if b == 1 else b, 0) if b == 1 else bx(HOLB, x, 6.0, z, 0.5, 5.6, b, 0) for x, z, a, b in w] + [bx(HOLO_, x, 9.0, z, a + 0.3 if b == 1 else 0.9, 0.7, 0.9 if b == 1 else b + 0.3, 0) for x, z, a, b in w] + [bx(HOLO_, x, 3.3, z, a if b == 1 else 0.6, 0.3, 0.6 if b == 1 else b, 0) for x, z, a, b in w]
    o += [rod(LAMPW, (1.6, 3.2, 0.6), (1.6, 9.0, 0.6), 1.5, 1.0, 10), bl(LAMPW, 1.6, 11.2, 0.6, 1.9)] + flat([tor(LAMPW, 3.4, 0.45, 1.6, -0.6, 3.3)])
    return rot(o, RX(0.52))
@real
def pin():  # a survey stake, a strip of marking tape knotted round its head
    EARTH = R_('earth', 0x4a3a2a, 'wood', wear=0.0, grime=0.2); o = [sl(LATH, [(-3.6, -18), (1.4, -28), (2.2, -28), (3.6, -21), (3.6, 13.2), (-3.6, 13.2)], -1.0, 1.0, 0.35), sl(PAINT, [(-3.65, 13), (3.65, 13), (3.65, 19), (2.6, 19.6), (-1, 19.2), (-3.65, 19.5)], -1.05, 1.05, 0.35)]
    o += [bl(EARTH, x, y, z, rx, ry, 0.7) for x, y, z, rx, ry in ((0.4, -24, 0.9, 1.5, 1.8), (-1.6, -20.6, 0.9, 1.3, 1.0), (2.0, -21.4, 0.9, 1.1, 1.5), (0.6, -19.4, 0.9, 0.9, 0.7))]
    o += [sl(INKK, r, 0.95, 1.3) for r in (rect(0.95, 5.0, -1.7, 1.4), rect(0.95, 5.0, 1.7, 1.4), rect(4.0, 0.95, 0, 3.6), rect(4.0, 0.95, 0, 0.6), rect(4.2, 0.95, 0, -3.6), rect(0.95, 4.6, 0, -7.4))]
    for y in (7.6, 9.6, 11.2): o += [rot([bx(TAPEP, 0, 0, 0, 8.4, 2.3, 3.0, 0.6)], M(T(0, y, 0), RZ((y - 10.6) * 0.09)))[0]]
    o += [bl(TAPEP, 0.6, 10.4, 2.6, 2.2, 1.9, 1.4), ribbon(TAPEP, [(1.4, 10.6, 2.8), (6, 13.4, 4.4), (11.5, 11.6, 3.4), (16.6, 14.2, 5.0), (21, 11.8, 3.6)], 4.2, ((0, 1, 0.3), (0.15, 1, -0.5)), 0.4, 22), ribbon(TAPEP, [(1.2, 9.8, 2.8), (5.6, 6.6, 4.6), (9.4, 0.6, 3.2), (13.4, -3.2, 5.0), (14.6, -9.4, 3.4)], 4.2, ((0.6, 1, 0.2), (1, 0.5, 0.5)), 0.4, 22)]
    return rot(o, M(RZ(0.16), RY(0.1)))
@real
def base():  # home: a caged work lamp burning on its tripod, a transit case beside it
    hd = [sl(CHAR, chamfer(21, 14, 2), -4.2, 2.4, 0.9), sl(STL, chamfer(18, 11, 1.4), 2.2, 2.9, 0.2), sl(LAMPW, chamfer(16.4, 9.4, 1), 2.7, 3.2, 0)] + [rod(DSTL, (x, -6.2, 5.0), (x, 6.2, 5.0), 0.42, None, 8) for x in (-3.2, 3.2)] + [rod(DSTL, (-9.4, y, 5.0), (9.4, y, 5.0), 0.42, None, 8) for y in (-6.2, 6.2)] + [rod(DSTL, (sx * 9.4, sy * 6.2, 2), (sx * 9.4, sy * 6.2, 5.2), 0.6, None, 8) for sx in (-1, 1) for sy in (-1, 1)] + [bx(DSTL, 0, 8.4, -1, 9, 1.2, 1.6, 0.4), bx(DSTL, -4, 7.4, -1, 1.2, 2.4, 1.6, 0.3), bx(DSTL, 4, 7.4, -1, 1.2, 2.4, 1.6, 0.3)]
    o = rot(hd, M(T(-5, 15.5, 0), RY(0.18), RX(0.10))) + [rod(STL, (-5, -8, -1), (-5, 9, -1), 1.1), rod(DSTL, (-5, -9, -1), (-5, 2, -1), 1.6), cy(CHAR, -5, 1.6, -1, 2.3, 2.6, 'y', 0.5), cy(CHAR, -5, 8.4, -1, 2.0, 2.4, 'y', 0.5)]
    for a in (0.5, 2.6, 4.75): e = (-5 + 13 * math.sin(a), -21, -1 + 12 * math.cos(a)); o += [rod(DSTL, (-5, 1.0, -1), e, 1.0, 0.9, 10), cy(RUB, e[0], -20.6, e[2], 1.5, 2.0, 'y', 0.5)]
    c = [bx(PLY, 0, 0, 0, 19, 14, 14, 0.5)] + [bx(DSTL, x, 0, 0, 1.4, 14.6, 14.6, 0.3) for x in (-8.6, 8.6)] + [bx(DSTL, 0, 3.2, 0, 19.6, 0.9, 14.6, 0.2), bx(STL, 0, 2.4, 7.4, 3.4, 3.6, 1.0, 0.3), bx(INKK, -3.6, -2.6, 7.0, 6.4, 1.2, 0.3, 0), bx(INKK, -4.6, -4.4, 7.0, 4.4, 1.0, 0.3, 0), bx(REDP, 5.0, -3.4, 7.0, 3.2, 3.2, 0.3, 0)]
    return o + rot(c, M(T(12.5, -14.2, 1.5), RY(-0.32)))
@real
def letter():  # an inter-office envelope: the string round its two buttons, the routing boxes, all but the last crossed off
    o = [sl(KRAFT, chamfer(42, 29, 0.8), -1.4, 0.8, 0.7), sl(KRAFT, [(-21, 14.5), (21, 14.5), (20.4, 5.4), (17, 3.6), (-17, 3.6), (-20.4, 5.4)], 0.6, 1.5, 0.35)]
    LINE = R_('eline', 0x5a4022, 'paper', wear=0.0, grime=0.0); PEN = R_('epen', 0x24406e, 'paper', wear=0.0, grime=0.0)
    o += [sl(LINE, rect(34, 0.55, 0, y), 0.7, 1.0) for y in (-1.6, -6.4, -11.2)] + [sl(LINE, rect(0.55, 9.6, x, -6.4), 0.7, 1.0) for x in (-17, -5.6, 5.6, 17)]
    for i, (x, y) in enumerate(((-11.3, -4.0), (0, -4.0), (11.3, -4.0), (-11.3, -8.8))): o += [sl(PEN, [(x - 3.8, y - 0.9), (x - 1.6, y + 0.9), (x + 0.4, y - 0.9), (x + 3.6, y + 0.7), (x + 3.6, y + 1.5), (x + 0.4, y - 0.1), (x - 1.6, y + 1.7), (x - 3.8, y - 0.1)], 0.8, 1.05)] + ([rot([sl(INKK, rect(9.6, 0.9), 0.9, 1.15)], M(T(x, y, 0), RZ(0.12)))[0]] if i < 3 else [])
    B = R_('btn', 0x8a3022, 'paper', under=0xc08070); o += [tn(B, [(0, 1.2), (3.3, 1.2), (3.3, 2.2), (0, 2.4)], 28, T(0, y, 0)) for y in (8.6, 2.6)] + [tn(BRS, [(0, 2.2), (0.9, 2.2), (0.7, 2.9), (0, 3.0)], 12, T(0, y, 0)) for y in (8.6, 2.6)]
    st = [(-2.6, 8.6), (0, 11.2), (2.6, 8.6), (0.6, 5.6), (-2.6, 2.6), (0, 0), (2.6, 2.6), (-0.6, 5.6), (-2.7, 8.4), (-1, 10.9), (2.2, 10.0), (6, 8.0), (10.4, 8.8), (13.6, 6.2)]; o += [tb(PAPR, [(x, y, 1.9 + (0.8 if 6 < i < 9 else 0)) for i, (x, y) in enumerate(st)], 0.42, 110, 6)]
    return rot(o, RZ(0.10))
@real
def clipboard():  # an Institute form under a steel clip, typed, one line struck out by hand
    HB = R_('hb', 0x4c3524, 'wood', under=0x8a6a4a); o = [sl(HB, chamfer(33, 44, 1.6), -2.2, -0.6, 0.5), rot([sl(PAPR, chamfer(28.6, 37, 0.4), -0.6, 0.1, 0.12)], M(T(0.5, -2.0, 0), RZ(-0.035)))[0], sl(PAPR, chamfer(28.6, 37.4, 0.4, 0, -1.8), 0.1, 0.5, 0.12)]
    o += [sl(INKK, chamfer(5.4, 5.4, 1.2, -10.2, 9.2), 0.45, 0.7), sl(PAPR, circ(1.5, 12, -10.2, 9.2), 0.6, 0.85), sl(INKK, rect(13, 1.6, 1.2, 10.4), 0.45, 0.7), sl(INKK, rect(9, 0.9, -0.8, 7.8), 0.45, 0.7), sl(INKK, rect(25, 0.5, 0, 5.4), 0.45, 0.7)]
    for i, (a, b) in enumerate(((6, 11), (8, 8), (5, 13), (9, 6), (7, 10))): y = 2.6 - i * 3.5; o += [sl(INKK, rect(a, 1.1, -12.4 + a / 2, y), 0.45, 0.7), sl(INKK, rect(b, 1.1, -12.4 + a + 1.4 + b / 2, y), 0.45, 0.7)]
    o += [rot([sl(REDP, rect(23, 1.1), 0.7, 0.95)], M(T(-0.8, -4.3, 0), RZ(0.05)))[0], sl(INKK, rect(11, 0.45, 6.2, -17.6), 0.45, 0.7), tb(R_('sig', 0x24406e, 'paper', wear=0.0, grime=0.0), [(1.4, -16.6, 0.9), (3, -13.4, 0.9), (3.6, -16.8, 0.9), (5.4, -14.4, 0.9), (6.4, -16.8, 0.9), (8.4, -14.8, 0.9), (9.4, -16.4, 0.9), (12, -15.4, 0.9)], 0.38, 50, 6)]
    o += [sl(STL, [(-9.6, 14), (9.6, 14), (9.0, 19.4), (6, 21.4), (-6, 21.4), (-9.0, 19.4)], 0.4, 2.4, 0.8), rot([lt(STL, [(0, -9.4), (2.0, -9.4), (2.0, 9.4), (0, 9.4)], 16)], M(T(0, 15.0, 2.0), RZ(math.pi / 2)))[0], sl(DSTL, [(-3.4, 20), (3.4, 20), (4.2, 25.6), (2.6, 27), (-2.6, 27), (-4.2, 25.6)], 0.6, 1.8, 0.5, [(circ(1.4, 16, 0, 24.2), None)]), cy(DSTL, -6.4, 18.4, 2.4, 1.2, 1.0, 'z', 0.3), cy(DSTL, 6.4, 18.4, 2.4, 1.2, 1.0, 'z', 0.3)]
    return o
@real
def water():  # the canteen: dented aluminium in its web harness, the ribbed cap on a chain
    pr = [(0, -18), (8.6, -18), (11.4, -17), (13.0, -14.6), (14.0, -8), (14.0, -1), (13.2, 4), (11.0, 8.4), (7.4, 11.6), (4.6, 13), (4.0, 14), (4.0, 17), (0, 17)]; q = np.array(catmull([(a, b, 0) for a, b in pr[1:-1]], 46)[0])[:, :2]
    b = lathe('fl', [(0, -18)] + [(max(0.1, a), y) for a, y in q] + [(0, 17)], 56); g = get_co(b); g[:, 2] *= 0.56; set_co(b, g); [push(b, c, r, d) for c, r, d in (((5.4, 3.6, 6.4), 4.2, (-0.6, 0, -2.6)), ((-7.6, -9.6, 6.2), 5.0, (0.4, 0, -2.4)), ((13.4, -4.6, 0), 3.6, (-1.8, 0, 0)), ((-2.6, -14.5, 7), 3.0, (0, 0, -1.4)))]; shade(b, 1.2); give(b, ALU)
    ell = lambda r, k, n=48: [(r * math.cos(i / n * 2 * math.pi), r * k * math.sin(i / n * 2 * math.pi)) for i in range(n + 1)]
    o = [b, ribbon(WEB, [(x, -3.2, z) for x, z in ell(14.9, 0.60)], 3.4, (0, 1, 0), 0.8)]
    o += [ribbon(WEB, [(sx * 6.6, 9.8, 5.0), (sx * 7.4, 5.0, 7.4), (sx * 7.8, -3, 8.6), (sx * 7.4, -11, 8.0), (sx * 6.4, -17.6, 5.4), (sx * 5.6, -18.8, 0)], 3.0, (1, 0, 0), 0.8, 24) for sx in (-1, 1)] + [bx(DSTL, 0, -3.2, 9.5, 5.0, 4.6, 0.9, 0.4), bx(WEB, 0, -3.2, 9.7, 3.0, 3.4, 1.0, 0.3)]
    o += [cy(BAKE, 0, 19.4, 0, 5.6, 6.0, 'y', 0.9)] + [bx(BAKE, 5.6 * math.cos(a), 19.2, 5.6 * math.sin(a), 0.9, 4.8, 0.9, 0.3) for a in np.linspace(0, 2 * math.pi, 27)[:-1]] + [tor(DSTL, 4.6, 0.6, 0, 13.6, 0, False)]
    ch = np.array(catmull([(0, 23.0, 0.6), (5.4, 23.6, 2.4), (9.0, 20.4, 3.4), (9.6, 15.4, 3.6), (7.4, 12.0, 3.2), (4.8, 13.4, 2.2)], 16)[0]); o += [rot([tor(BRS, 0.95, 0.32, 0, 0, 0, True, 12)], M(T(*p[:3]), RY(0.4 + (i % 2) * 1.3)))[0] for i, p in enumerate(ch)]
    return rot(o, RZ(-0.13))
@real
def food():  # a ration tin, its lid bent back, a spoon standing in it
    BEAN = R_('bean', 0x7a3416, 'food'); SAUCE = R_('sauce', 0x5c2410, 'food'); o = [lt(OD, [(0, -17), (13, -17), (13, 7), (12.1, 7), (12.1, -15), (0, -15)], 48), lt(STL, [(12.7, -17.4), (13.7, -17.4), (13.8, -16.4), (12.7, -15.8)], 48), lt(STL, [(12.0, 6.4), (13.7, 6.6), (13.8, 7.8), (12.0, 7.8)], 48), lt(SAUCE, [(0, 3.4), (12.4, 3.4), (12.4, 4.2), (0, 4.8)], 40)]
    o += [rot([bl(BEAN, 0, 0, 0, 1.9, 1.3, 1.3)], M(T(r * math.cos(a), 5.0 + (i % 3) * 0.3, r * math.sin(a)), RY(i * 1.7), RZ(0.3)))[0] for i, (r, a) in enumerate([(2.6 + (i * 5 % 8) * 1.05, i * 2.4) for i in range(26)])]
    lid = [sl(STL, [((11.4 + (0.9 if i % 2 else 0) + 0.4 * math.sin(i * 2.7)) * math.cos(i / 34 * 2 * math.pi), (11.4 + (0.9 if i % 2 else 0) + 0.4 * math.sin(i * 1.9)) * math.sin(i / 34 * 2 * math.pi)) for i in range(34)], -0.4, 0.4, 0.15), tor(STL, 8.4, 0.5, 0, 0, 0.4), tor(STL, 4.6, 0.4, 0, 0, 0.4)]
    o += rot(lid, M(T(-2.4, 7.6, -11.6), RZ(0.16), RX(-0.22), T(0, 11.0, 0))); on = lambda a, y, w, h: rot([bx(PAPR, 0, y, 13.0, w, h, 0.4, 0.05)], RY(a))[0]
    for y, ws in ((-3.0, (2.0, 1.2, 2.0, 2.0, 1.2, 2.0)), (-7.2, (1.6, 1.6, 0.8, 1.6))): o += [on(-0.36 + i * 0.23 + 0.34, y, w, 2.7) for i, w in enumerate(ws)]
    sp = [(5.0, 3.6, 5.4), (8.6, 9, 5.6), (13.0, 15.4, 5.8), (17.4, 20.6, 5.8)]; o += [ribbon(STL, sp, 2.6, (0.75, -0.6, 0.5), 0.9, 16), rot([bl(STL, 0, 0, 0, 2.2, 3.0, 0.8)], M(T(19.2, 22.4, 5.8), RY(-0.35), RZ(-0.85)))[0]]
    return o
@real
def sleep():  # a steel cot: a thin ticked mattress, the dent of a head in the pillow, the blanket thrown back
    TICK = R_('tick', 0xc2bca6, 'cloth', under=0xe0dcc8); STRP = R_('strp', 0x4a5a70, 'cloth', wear=0.0); PIL = R_('pil', 0xd2ccba, 'cloth', under=0xece8da); BLK = R_('blk', 0x59604e, 'cloth', wear=0.0)
    pipe = lambda a, b, r=0.95: rod(GREY, a, b, r, None, 12); o = [pipe((x, -13, z), (x, y1, z)) for x, y1 in ((-23, 13), (23, 5)) for z in (-9.6, 9.6)] + [pipe((-23, 13, -9.6), (-23, 13, 9.6)), pipe((-23, 5.6, -9.6), (-23, 5.6, 9.6), 0.7), pipe((23, 5, -9.6), (23, 5, 9.6))] + [pipe((-23, -3, z), (23, -3, z), 1.1) for z in (-9.6, 9.6)] + [pipe((-23, 5.6, z), (-23, 13, z), 0.55) for z in (-4.8, 0, 4.8)] + [bl(GREY, x, y, z, 1.5) for x, y in ((-23, 13), (23, 5)) for z in (-9.6, 9.6)] + [cy(RUB, x, -13.2, z, 1.5, 1.6, 'y', 0.4) for x in (-23, 23) for z in (-9.6, 9.6)]
    o += [bx(TICK, 0, -0.4, 0, 44, 4.4, 18.6, 1.6)] + [bx(STRP, x, -0.4, 0, 0.7, 4.55, 18.75, 1.6) for x in np.arange(-19.5, 21, 3.0)]
    p = box('pl', (0, 0, 0), (11, 5.6, 16), None, 2.4, 4); _bk.activate(p); m_ = p.modifiers.new('s', 'SUBSURF'); m_.levels = m_.render_levels = 2; _bk.apply_mods(p); push(p, (0.6, 3.2, 1), 4.4, (0, -3.8, 0)); shade(p, 1.4); give(p, PIL); o += rot([p], M(T(-15.4, 4.2, 0), RZ(0.12)))
    n = 26; vs = []; fs = []; prof = [(-11.4, -5.4), (-11.5, -2), (-10.6, 1.4), (-8.9, 2.7), (-4, 2.9), (0, 3.1), (4, 2.9), (8.9, 2.7), (10.9, 1.4), (11.8, -2), (11.9, -6.4)]; prof = [tuple(q[:2]) for q in np.array(catmull([(a, b, 0) for a, b in prof], 40)[0])]; K_ = len(prof)
    for i in range(n + 1):
        x = -2.5 + 24.5 * i / n
        for z, y in prof: w = 0.55 * math.sin(x * 0.9 + z * 0.5) + 0.4 * math.sin(x * 0.4 - z * 0.9); vs.append((x + 0.12 * z, y + w * 0.6 + (1.2 * math.exp(-i * 0.8)), z + (0.5 * w if abs(z) > 9 else 0)))
    for i in range(n):
        for j in range(K_ - 1): a = i * K_ + j; fs.append((a, a + 1, a + K_ + 1, a + K_))
    b = _bk.obj('blk', vs, fs); _bk.activate(b); m_ = b.modifiers.new('t', 'SOLIDIFY'); m_.thickness = 0.0011 if False else 1.1; m_.offset = 0; _bk.apply_mods(b); recalc(b); shade(b, 1.0); give(b, BLK); o.append(b)
    o += [rot([bl(PIL, 0, 0, 0, 1.6, 1.5, 9.6)], M(T(-2.6, 4.4, 0), RY(0.12)))[0]]
    return o
@real
def skull():  # a gas mask nobody is in: one lens cracked, the straps hanging loose
    F = R_('mask', 0x565844, 'rubber', under=0x8a8c74); FC = R_('filt', 0x39423a, under=0x8c948c); h = ellipsoid('h', (0, 2, 0), (13.4, 16, 11.4), None, 24); g = get_co(h); t = np.clip((-g[:, 1]) / 14, 0, 1); g[:, 0] *= 1 - 0.30 * t; g[:, 2] += np.where(g[:, 2] > 0, 2.6 * t, 0); set_co(h, g); shade(h, 1.2); give(h, F)
    o = [h, tor(F, 12.6, 0.9, 0, 3, 0)]
    for sx in (-1, 1):
        L = [tn(F, [(5.0, -3), (6.6, -3), (6.4, 0.6), (5.2, 1.0)], 40), tn(DSTL, [(4.4, -1), (5.7, -1), (5.8, 1.2), (5.0, 1.9), (4.4, 1.4)], 40), tn(GLSD, [(0, -1), (4.6, -1), (4.6, 0.7), (2.5, 1.2), (0, 1.4)], 32)]
        if sx > 0: L += [rod(PAPR, (0.8, 0.8, 1.4), (4.2 * math.cos(a), 4.2 * math.sin(a), 1.1), 0.24, 0.14, 6) for a in (0.4, 1.5, 2.5, 3.6, 4.4, 5.5)] + [rod(PAPR, (2.6 * math.cos(a) + 0.4, 2.6 * math.sin(a) + 0.4, 1.4), (2.6 * math.cos(b) + 0.4, 2.6 * math.sin(b) + 0.4, 1.4), 0.18, None, 6) for a, b in ((0.4, 1.5), (3.6, 4.4), (4.4, 5.5))]
        o += rot(L, M(T(sx * 5.9, 5.0, 10.6), RY(sx * 0.42), RX(-0.10)))
    o += rot([tn(F, [(0, -4), (6.4, -4), (5.4, 2), (0, 2)], 32), tn(DSTL, [(0, 1), (5.4, 1), (5.4, 3.4), (0, 3.4)], 32), tn(FC, [(0, 3.2), (6.2, 3.2), (8.2, 5), (8.2, 13.2), (7.4, 14.2), (0, 14.2)], 40), tn(FC, [(8.0, 8.4), (8.9, 8.8), (8.9, 9.8), (8.0, 10.2)], 40)] + [cy(INKK, 2.5 * k * math.cos(a), 2.5 * k * math.sin(a), 14.2, 0.85, 0.5, 'z', 0.0, 10) for k in (0, 1, 2) for a in np.linspace(0, 2 * math.pi, max(1, 6 * k) + 1)[:-1]], M(T(0, -8.0, 9.6), RX(0.36)))
    S1 = R_('strapw', 0x8a7c58, 'cloth', under=0xb4a884); o += [ribbon(S1, [(0, 10.4, 11.0), (0, 15.8, 7.0), (0, 18.9, 0), (0, 17.0, -6)], 3.0, (1, 0, 0), 0.8, 18)] + [ribbon(S1, [(sx * 11.2, 9.0, 5.4), (sx * 13.6, 12.4, 1.6), (sx * 14.2, 14.2, -3)], 2.8, (0.4 * sx, 1, 0.4), 0.8, 12) for sx in (-1, 1)] + [ribbon(S1, [(sx * 11.6, -3.0, 5.4), (sx * 14.8, -5.0, 3.0), (sx * 17.4, -10.0, 2.4), (sx * 17.0, -16.4, 3.0)], 2.8, ((0.3, 1, 0.2), (1, 0.1, 0.3)), 0.8, 18) for sx in (-1, 1)] + [bx(STL, sx * 11.4, y, 5.8, 3.6, 3.8, 1.2, 0.4) for sx in (-1, 1) for y in (8.6, -3.0)] + [bx(STL, 0, 10.8, 11.0, 4.2, 3.4, 1.2, 0.4)]
    return o
